/**
 * The dev build's `scan-facts` command (#2853): the file facts scan run a step at a time through the agent link, its run
 * kept in the plugin's memory between calls, so an agent driving it over the desktop bridge never pastes the scan.
 *
 *   npx tsx apps/plugin/test-scan-facts.ts
 *
 * WHAT IT HOLDS, each failure named:
 *   · join/<scope>: start, then batch until `next` is `slice`, then every slice, joined, is byte for byte
 *     `JSON.stringify` of the one-pass `scanOpenFile` of the same host. Over the synthetic multi-page fixture
 *     (`packages/engine/fixtures/file-facts-pages.ts`, #4700's), in the whole-file, page-id, layer-id and selection
 *     scopes, through the real dispatcher; and again with a clock that ends every batch after one layer, so pages split
 *     mid-way, as a large file's do.
 *   · slice cap/…: each slice's text costs at most `sliceBytes`, measured here with Node's encoder over the slice as JSON
 *     and as ASCII-escaped JSON, never with the command's own counter (`tools/file-seed-comparison/README.md`, the byte-cap rule); and the
 *     whole envelope, as the bridge sends it (pretty JSON text, `tools/figma-bridge/server.ts` `text()`), stays under the
 *     MCP client's limits: under 25,000 characters at the default slice, under 50,000 at the largest; and, for a
 *     client that also counts the `structuredContent` copy, text and copy together under 50,000 up to the default slice
 *     (at the largest slice the sum is over 50,000 and only reported).
 *   · read-only/…: every op runs against a host behind Proxies that log any property write, any delete, any call that
 *     is not one of the scan's reads, and any reach for `clientStorage` or plugin data. The log stays empty.
 *   · state/…: the run survives between calls and nothing else does; a start drops the run before it; a page whose
 *     top-level layers changed between its batches is refused; a slice before the walk ends is refused.
 *   · bridge-join/…: `scan-script.ts`'s `joinBridge`, over the slice results as an agent saves them (each envelope
 *     through the bridge's pretty JSON and back), returns the one-pass bytes, and refuses a missing slice, a repeated
 *     one, slices of two runs, a failed call and a tampered text, by name.
 *   · args line/…: the hand-typed args line in `docs/public/reference/commands.json` is the shape `parseScanFacts`
 *     reads: the same ops, every listed field read, required and optional as listed, every field it reads listed.
 *   · panel/…: Start's "From this Figma file" (`panel-scan.ts`, #2075 S2) over the same Proxied host: the selection, or
 *     the current page when nothing is selected (#2853 Q1 A), its report byte for byte the one-pass scan of that scope,
 *     its progress readings naming that scope with the layer count never falling, ending at the report's own count,
 *     and the write log empty; again with a clock that ends every batch after one layer. Mutation: `panel-scan.ts`
 *     asking `factsDefs` for `{ from: 'whole-file' }` → `panel/selection: the report is the one-pass scan`.
 *   · args/… and release/…: bad args are `bad-args` by name; with `PRISM3_DEV` false (the release build) the command
 *     still runs, since it ships in every build (#2075 S2, Q-SA11 A), and its join is the same one-pass bytes.
 *
 * The expected values are the one-pass scan's output and Node's byte counts, never anything the command computes.
 */
import { readFileSync } from 'node:fs';
import { factsPagesSnapshot } from '@prism3/engine/harness';
import { scanOpenFile, type FactsHost, type ScopeChoice } from './src/file-facts-figma';
import type { AgentResult } from './src/agent-protocol';
import { joinBridge } from '../../tools/file-seed-comparison/scan-script';

const g = globalThis as Record<string, unknown>;
g.PRISM3_DEV = true;   // the dev build's define (#2530); the release section sets it false
const { createDispatcher } = await import('./src/agent-dispatch');
const { createScanFacts, parseScanFacts, SCAN_DEFAULT_SLICE_BYTES, SCAN_SLICE_BYTES } = await import('./src/scan-facts');
const { scanForPanel } = await import('./src/panel-scan');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)?.slice(0, 600)}`}`); }
};
const section = (s: string): void => console.log(`\n${s}`);

/* ── the host: a snapshot dressed as `figma`, and the same behind write-logging Proxies ──────────────────────────────── */

type Snap = ReturnType<typeof factsPagesSnapshot>;
const hostOf = (snap: Snap, selection: string[] = []): FactsHost => {
  const comps = new Map((snap.components ?? []).map((c) => [c.id, c]));
  const live = (n: any): any => ({
    ...n, ...(n.children ? { children: n.children.map(live) } : {}),
    ...(n.type === 'INSTANCE' ? { getMainComponentAsync: async () => { const c = comps.get(n.mainComponentId); return c ? { ...c, parent: c.setName ? { type: 'COMPONENT_SET', name: c.setName, key: c.setKey } : null } : null; } } : {}),
  });
  const pages = snap.pages.map((p) => ({ ...live(p), loadAsync: async () => undefined }));
  const lib = { v: new Map([...snap.variables, ...(snap.library?.variables ?? [])].map((x) => [x.id, x])), c: new Map([...snap.collections, ...(snap.library?.collections ?? [])].map((x) => [x.id, x])) };
  const styles = new Map([...snap.styles.paint, ...snap.styles.text, ...snap.styles.effect, ...snap.styles.grid, ...(snap.library?.styles ?? [])].map((x) => [x.id, x]));
  return {
    variables: {
      getLocalVariableCollectionsAsync: async () => snap.collections, getLocalVariablesAsync: async () => snap.variables,
      getVariableByIdAsync: async (id: string) => lib.v.get(id) ?? null, getVariableCollectionByIdAsync: async (id: string) => lib.c.get(id) ?? null,
    },
    getLocalPaintStylesAsync: async () => snap.styles.paint, getLocalTextStylesAsync: async () => snap.styles.text,
    getLocalEffectStylesAsync: async () => snap.styles.effect, getLocalGridStylesAsync: async () => snap.styles.grid,
    getStyleByIdAsync: async (id: string) => styles.get(id) ?? null,
    root: { children: pages },
    currentPage: Object.assign(pages[0], { selection: selection.map((id) => ({ id })) }),
  } as unknown as FactsHost;
};

/** The calls the scan may make, written here from what a read is; anything else is logged as a write. */
const READS = new Set(['getLocalVariableCollectionsAsync', 'getLocalVariablesAsync', 'getVariableByIdAsync', 'getVariableCollectionByIdAsync',
  'getLocalPaintStylesAsync', 'getLocalTextStylesAsync', 'getLocalEffectStylesAsync', 'getLocalGridStylesAsync', 'getStyleByIdAsync',
  'loadAsync', 'getMainComponentAsync', 'getStyledTextSegments', 'hasOwnProperty', 'toString', 'valueOf']);
const FORBIDDEN = /^(clientStorage|setPluginData|setSharedPluginData|setCurrentPageAsync|setRelaunchData)$/;
const watched = (o: object, log: string[]): any => {
  const seen = new WeakMap<object, unknown>();
  const made = new WeakSet<object>();
  const wrap = (x: unknown, at: string): unknown => {
    if (x === null || (typeof x !== 'object' && typeof x !== 'function')) return x;
    if (x instanceof Promise) return x.then((v) => wrap(v, at));
    // One proxy per object, never a proxy of a proxy, so identity (`indexOf`, `===`) holds as it does on the host.
    if (made.has(x as object)) return x;
    if (seen.has(x as object)) return seen.get(x as object);
    const p = new Proxy(x as object, {
      get(t, k, r) {
        if (typeof k === 'string' && FORBIDDEN.test(k)) log.push(`${at}.${k} reached`);
        const v = Reflect.get(t, k, r);
        if (typeof v !== 'function' || typeof k === 'symbol') return wrap(v, `${at}.${String(k)}`);
        return (...args: unknown[]) => {
          if (!Array.isArray(t) && !READS.has(k)) log.push(`${at}.${k}() called`);
          return wrap(v.apply(Array.isArray(t) ? p : t, args), `${at}.${k}()`);
        };
      },
      set(t, k, v) { log.push(`${at}.${String(k)} set`); return Reflect.set(t, k, v); },
      deleteProperty(t, k) { log.push(`${at}.${String(k)} deleted`); return Reflect.deleteProperty(t, k); },
      defineProperty(t, k, d) { log.push(`${at}.${String(k)} defined`); return Reflect.defineProperty(t, k, d); },
    });
    seen.set(x as object, p);
    made.add(p);
    return p;
  };
  return wrap(o, 'figma');
};

/* ── driving the command ────────────────────────────────────────────────────────────────────────────────────────────── */

let seq = 0;
const envelope = (args: unknown, cmd = 'scan-facts') => ({ v: 1, id: `t${++seq}`, cmd, args, issuedAt: new Date(0).toISOString() });
const dispatcherOver = (host: () => FactsHost) => createDispatcher({
  actions: {} as never, status: async () => ({}), census: async () => [], factsHost: host,
});
type Send = (args: Record<string, unknown>) => Promise<AgentResult>;
const sender = (d: ReturnType<typeof dispatcherOver>): Send => (args) => d(envelope(args), 'bridge');

/** One whole capture: start, every batch, every slice. Returns the joined text and every result on the way. */
const capture = async (send: Send, start: Record<string, unknown>) => {
  const results: AgentResult[] = [];
  const data = (r: AgentResult) => (r.result?.data ?? {}) as Record<string, any>;
  const s = await send({ op: 'start', ...start });
  results.push(s);
  if (!s.ok) return { text: null as string | null, results, error: s.error };
  const run = data(s).run as string;
  let next = data(s).next as string;
  for (let n = 0; next === 'batch' && n < 500; n++) {
    const b = await send({ op: 'batch', run });
    results.push(b);
    if (!b.ok) return { text: null, results, error: b.error };
    next = data(b).next;
  }
  const first = await send({ op: 'slice', run, k: 0 });
  results.push(first);
  if (!first.ok) return { text: null, results, error: first.error };
  const parts = [data(first).text as string];
  for (let k = 1; k < data(first).slices; k++) {
    const r = await send({ op: 'slice', run, k });
    results.push(r);
    parts.push(data(r).text);
  }
  const text = parts.join('');
  const whole = text.length === data(first).length;
  return { text: whole ? text : null, results, run, error: whole ? undefined : 'the slices do not add up to the stated length' };
};
const onePass = async (snap: Snap, scope: ScopeChoice, selection?: string[]) => JSON.stringify(await scanOpenFile(hostOf(snap, selection), scope));

/* ── join ───────────────────────────────────────────────────────────────────────────────────────────────────────────── */

section('join — the slices joined are the one-pass report, byte for byte');
const fixture = factsPagesSnapshot();
const SCOPES: Array<{ label: string; arg: unknown; choice: ScopeChoice; selection?: string[] }> = [
  { label: 'file', arg: 'file', choice: { from: 'whole-file' } },
  { label: 'page ids', arg: ['p:3', 'p:1'], choice: { from: 'ids', ids: ['p:3', 'p:1'] } },
  { label: 'layer ids', arg: ['p2:dark', 'p1:sec'], choice: { from: 'ids', ids: ['p2:dark', 'p1:sec'] } },
  { label: 'selection', arg: 'selection', choice: { from: 'selection' }, selection: ['p1:cta', 'p1:card1'] },
];
const writes: string[] = [];
for (const sc of SCOPES) {
  const send = sender(dispatcherOver(() => watched(hostOf(fixture, sc.selection), writes)));
  const got = await capture(send, { scope: sc.arg, sliceBytes: SCAN_SLICE_BYTES.min });
  const want = await onePass(fixture, sc.choice, sc.selection);
  ok(got.text === want, `join/${sc.label}: the joined slices equal the one-pass scan, byte for byte (${got.results.length} calls)`, got.error ?? got.text?.slice(0, 200));
  ok(got.results.every((r) => r.ok && r.result?.verdict === null && r.transport === 'bridge'), `join/${sc.label}: every op is ok, posts no verdict, and comes back on the bridge`,
    got.results.filter((r) => !r.ok).map((r) => r.error));
}

// One layer per batch: a clock that moves past any budget at every reading, so each batch walks exactly one layer and
// every page with more than one top-level layer is split mid-way.
{
  let t = 0;
  const run = createScanFacts({ now: () => (t += 100000) });
  const host = watched(hostOf(fixture), writes);
  const send: Send = async (args) => {
    const data: Record<string, unknown> = {};
    const { parseScanFacts } = await import('./src/scan-facts');
    const a = parseScanFacts(args);
    if (typeof a === 'string') return { ok: false, error: { code: 'bad-args', message: a } } as AgentResult;
    try { await run(host, a, (d) => Object.assign(data, d)); } catch (e) { return { ok: false, error: { code: 'bad-args', message: (e as Error).message } } as AgentResult; }
    return { ok: true, result: { verdict: null, data, logs: [] } } as unknown as AgentResult;
  };
  const got = await capture(send, { scope: 'file', budgetMs: 100 });
  const batches = got.results.filter((r) => r.result?.data?.op === 'batch').map((r) => r.result!.data as { to: number; from: number; total: number });
  const total = fixture.pages.reduce((n, p) => n + Math.max(1, p.children.length), 0);
  ok(batches.length === total && batches.every((b) => b.to - b.from === Math.min(1, b.total)), `join/one layer a batch: each batch walks one layer (${batches.length} batches for ${total})`, batches);
  ok(batches.some((b) => b.from > 0), 'join/one layer a batch: a page is split mid-way', batches);
  ok(got.text === await onePass(fixture, { from: 'whole-file' }), 'join/one layer a batch: the joined slices still equal the one-pass scan, byte for byte', got.error);
}

/* ── slice cap ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

section('slice cap — every slice within its bytes, every envelope within the MCP client\'s limits (measured with Node)');
// A report far bigger than one slice, made of the text that costs most: quotes, backslashes, control characters, CJK,
// emoji pairs. It rides in page names, which the report's scope carries.
const heavy = factsPagesSnapshot();
const nasty = (n: number) => Array.from({ length: n }, (_, i) => ['"', '\\', '表', '\u{1F600}', '\n', '\u0001', 'a', '紙'][i % 8]).join('');
heavy.pages = heavy.pages.map((p, i) => ({ ...p, name: `${p.name} ${nasty(9000 + i * 1000)}` }));
const asciiEscaped = (s: string) => s.replace(/[\u0080-￿]/g, (ch) => `\\u${ch.charCodeAt(0).toString(16).padStart(4, '0')}`);
for (const sliceBytes of [SCAN_SLICE_BYTES.min, SCAN_DEFAULT_SLICE_BYTES, SCAN_SLICE_BYTES.max]) {
  const send = sender(dispatcherOver(() => watched(hostOf(heavy), writes)));
  const got = await capture(send, { scope: 'file', ...(sliceBytes === SCAN_DEFAULT_SLICE_BYTES ? {} : { sliceBytes }) });
  const slices = got.results.filter((r) => r.result?.data?.op === 'slice');
  const asJson = slices.map((r) => Buffer.byteLength(JSON.stringify(r.result!.data.text), 'utf8') - 2);
  const asAscii = slices.map((r) => Buffer.byteLength(asciiEscaped(JSON.stringify(r.result!.data.text)), 'utf8') - 2);
  const sent = got.results.map((r) => JSON.stringify(r, null, 2).length);
  const label = sliceBytes === SCAN_DEFAULT_SLICE_BYTES ? `default ${sliceBytes}` : `${sliceBytes}`;
  ok(slices.length > 2, `slice cap/${label}: the report needs several slices (${slices.length})`);
  ok(Math.max(...asJson) <= sliceBytes, `slice cap/${label}: each slice is at most ${sliceBytes} bytes as UTF-8 JSON (largest ${Math.max(...asJson)})`, asJson);
  ok(Math.max(...asAscii) <= sliceBytes, `slice cap/${label}: each slice is at most ${sliceBytes} bytes as ASCII-escaped JSON (largest ${Math.max(...asAscii)})`, asAscii);
  const limit = sliceBytes === SCAN_SLICE_BYTES.max ? 50000 : 25000;
  ok(Math.max(...sent) < limit, `slice cap/${label}: each envelope, as the bridge sends it, is under ${limit} characters (largest ${Math.max(...sent)})`, sent);
  // The bridge's `text()` (`tools/figma-bridge/server.ts`) also returns the envelope as `structuredContent`. A client
  // that counts both sees the pretty text plus the compact JSON. Up to the default slice that sum is held under the
  // client's 50,000-character limit; at the largest slice it is over it, so it is only reported, and the README says
  // so (Mac check 3 reads which the client counts).
  const both = got.results.map((r) => JSON.stringify(r, null, 2).length + JSON.stringify(r).length);
  if (sliceBytes <= SCAN_DEFAULT_SLICE_BYTES) ok(Math.max(...both) < 50000, `slice cap/${label}: each envelope's text and structuredContent together are under 50000 characters (largest ${Math.max(...both)})`, both);
  else console.log(`  · slice cap/${label}: text and structuredContent together reach ${Math.max(...both)} characters (reported, not held: over 50000 if a client counts both)`);
  ok(got.text === await onePass(heavy, { from: 'whole-file' }), `slice cap/${label}: the joined slices equal the one-pass scan, no surrogate pair split`, got.error);
}

/* ── read-only ──────────────────────────────────────────────────────────────────────────────────────────────────────── */

section('read-only — no op writes, deletes, calls a write or reaches for clientStorage or plugin data');
ok(writes.length === 0, `read-only/every op of every capture above logged no write (${writes.length})`, writes.slice(0, 10));
// The logger itself: a planted write and a planted clientStorage reach are caught, so an empty log means something.
{
  const log: string[] = [];
  const h = watched({ ...hostOf(fixture), clientStorage: { setAsync: async () => undefined } }, log);
  h.currentPage.selection = [];
  await h.clientStorage.setAsync('k', 'v');
  h.root.children[0].setPluginData?.('a', 'b');
  ok(log.some((l) => /currentPage\.selection set/.test(l)) && log.some((l) => /clientStorage reached/.test(l)), `read-only/the logger catches a planted write and a clientStorage reach (${log.join('; ')})`);
}

/* ── state ──────────────────────────────────────────────────────────────────────────────────────────────────────────── */

section('state — the run lives between calls, one at a time');
{
  const send = sender(dispatcherOver(() => hostOf(fixture)));
  const a = await send({ op: 'start', scope: 'file' });
  const runA = a.result!.data.run as string;
  const early = await send({ op: 'slice', run: runA, k: 0 });
  ok(early.ok === false && early.error?.code === 'bad-args' && /page\(s\) left to walk/.test(early.error.message), `state/a slice before the walk ends is refused by name (${early.error?.message})`);
  const b = await send({ op: 'start', scope: 'file' });
  ok(b.result?.data.replaced === runA && b.result?.data.run !== runA, 'state/a second start drops the first run and says which', b.result?.data);
  const stale = await send({ op: 'batch', run: runA });
  ok(stale.ok === false && stale.error?.code === 'bad-args' && new RegExp(`no run ${runA}`).test(stale.error.message), `state/the dropped run's batch is refused by name (${stale.error?.message})`);
  const cleared = await send({ op: 'clear' });
  const after = await send({ op: 'batch', run: b.result!.data.run as string });
  ok(cleared.result?.data.cleared === true && after.ok === false && /may have been closed or reloaded/.test(after.error?.message ?? ''), `state/clear drops the run, and the next op is refused saying a reload loses it (${after.error?.message})`);
  const c = await send({ op: 'start', scope: 'file' });
  const bad = await send({ op: 'start', scope: ['no:such'] });
  const orphan = await send({ op: 'batch', run: c.result!.data.run as string });
  ok(bad.ok === false && orphan.ok === false && orphan.error?.code === 'bad-args', `state/a start that fails still drops the run before it, so no later op mixes two (${bad.error?.message}; ${orphan.error?.message})`);
  const fresh = sender(dispatcherOver(() => hostOf(fixture)));
  const lost = await fresh({ op: 'batch', run: runA });
  ok(lost.ok === false && lost.error?.code === 'bad-args', 'state/a new plugin session (a new dispatcher) holds no run from the last one', lost.error);
}
{
  // A page whose top-level layers change between two of its batches.
  let t = 0;
  const run = createScanFacts({ now: () => (t += 100000) });
  const snap = factsPagesSnapshot();
  const host = hostOf(snap);
  const out: Record<string, any> = {};
  await run(host, { op: 'start', scope: { from: 'ids', ids: ['p:1'] }, budgetMs: 100, sliceBytes: 24000 }, (d) => Object.assign(out, d));
  await run(host, { op: 'batch', run: out.run }, (d) => Object.assign(out, d));
  (host.root.children[0].children as unknown[]).pop();
  let msg = '';
  try { await run(host, { op: 'batch', run: out.run }, () => undefined); } catch (e) { msg = (e as Error).message; }
  ok(/changed its top-level layers between batches/.test(msg), `state/a page whose layers changed between batches is refused by name (${msg})`);
}

/* ── bridge-join ────────────────────────────────────────────────────────────────────────────────────────────────────── */

section('bridge-join — the Mac-side join of the saved slices');
const saved = (rs: AgentResult[]) => rs.filter((r) => r.result?.data?.op === 'slice').map((r) => JSON.parse(JSON.stringify(r, null, 2)) as AgentResult);
const refusal = (f: () => unknown): string => { try { f(); return 'accepted'; } catch (e) { return (e as Error).message; } };
for (const sc of SCOPES) {
  const send = sender(dispatcherOver(() => hostOf(fixture, sc.selection)));
  const got = await capture(send, { scope: sc.arg, sliceBytes: SCAN_SLICE_BYTES.min });
  const files = saved(got.results).reverse();   // in any order, as a directory listing may give them
  ok(refusal(() => joinBridge(files)) === 'accepted' && joinBridge(files) === await onePass(fixture, sc.choice, sc.selection),
    `bridge-join/${sc.label}: the saved slices, in any order, join to the one-pass scan, byte for byte (${files.length} slices)`);
}
{
  const send = sender(dispatcherOver(() => hostOf(heavy)));
  const a = saved((await capture(send, { scope: 'file', sliceBytes: 4000 })).results);
  const b = saved((await capture(send, { scope: 'file', sliceBytes: 4000 })).results);
  const tampered = a.map((r, i) => (i === 1 ? { ...r, result: { ...r.result!, data: { ...r.result!.data, text: `${(r.result!.data.text as string).slice(0, -1)}x` } } } : r));
  const cases: Array<[string, unknown[], RegExp]> = [
    ['a missing slice', a.slice(0, -1), /missing slice\(s\) \d+ of \d+/],
    ['a slice saved twice', [...a, a[0]], /slice 0 is saved twice/],
    ['slices of two runs', [...a.slice(0, 1), ...b.slice(1)], /come from two runs/],
    ['a failed call', [...a, { ok: false, error: { code: 'bad-args', message: 'no run' } }], /is a failed call/],
    ['a tampered text', tampered, /do not match their stated length and hash/],
    ['nothing', [], /no slice results/],
  ];
  for (const [label, files, re] of cases) {
    const m = refusal(() => joinBridge(files));
    ok(re.test(m), `bridge-join/refuses ${label}: ${m}`);
  }
}

/* ── args and release ───────────────────────────────────────────────────────────────────────────────────────────────── */

section('args — bad args are bad-args, by name');
{
  const send = sender(dispatcherOver(() => hostOf(fixture)));
  const cases: Array<[Record<string, unknown>, RegExp]> = [
    [{}, /needs args\.op/],
    [{ op: 'start' }, /needs args\.scope/],
    [{ op: 'start', scope: [] }, /needs args\.scope/],
    [{ op: 'start', scope: 'file', budgetMs: 50 }, /budgetMs: a whole number from 100 to 20000/],
    [{ op: 'start', scope: 'file', sliceBytes: 40001 }, /sliceBytes: a whole number from 1000 to 40000/],
    [{ op: 'batch' }, /needs args\.run/],
    [{ op: 'slice', run: '0000000a' }, /needs args\.k/],
  ];
  for (const [args, re] of cases) {
    const r = await send(args);
    ok(r.ok === false && r.error?.code === 'bad-args' && re.test(r.error.message), `args/${JSON.stringify(args)} is bad-args: ${r.error?.message}`);
  }
}

section('args line — the agent reference\'s args for scan-facts is the shape parseScanFacts reads');
// The args line in `docs/public/reference/commands.json` is hand-typed in `emit-agent-reference.ts`, not read from the
// parser, so the two could drift. The expected side here is the committed reference an agent reads; the parser is the
// subject. Every variant's op is accepted, every field it lists is read (a wrong-typed value is refused), every
// required field is needed, every optional one is not, every listed scope form is accepted, and every field the
// parser reads is listed.
{
  const ref = JSON.parse(readFileSync(new URL('../../docs/public/reference/commands.json', import.meta.url), 'utf8')) as { agentLink: { commands: Array<{ name: string; args: string }> } };
  const line = ref.agentLink.commands.find((c) => c.name === 'scan-facts')?.args ?? '';
  type Field = { name: string; optional: boolean; type: string };
  const variants = line.split(/\}\s*\|\s*\{/).map((v) => v.replace(/^\s*\{\s*|\s*\}\s*$/g, '').split(';').map((f) => f.trim()).filter(Boolean).map((f): Field => {
    const m = /^(\w+)(\??):\s*(.+)$/.exec(f);
    return m ? { name: m[1], optional: m[2] === '?', type: m[3] } : { name: f, optional: false, type: '?' };
  }));
  const members = (type: string): unknown[] => type.split('|').map((t) => t.trim()).map((t) =>
    /^'[^']*'$/.test(t) ? t.slice(1, -1) : t === 'string[]' ? ['1:2'] : t === 'string' ? '0000000a' : t === 'number' ? 3000 : Symbol(t));
  const parse = (a: Record<string, unknown>) => parseScanFacts(a);
  ok(variants.length >= 2 && variants.every((v) => v[0]?.name === 'op' && /^'\w+'$/.test(v[0].type)), `args line/each variant opens with a literal op (${variants.length} variants)`, line);
  const listedOps = variants.map((v) => v[0]?.type.slice(1, -1));
  const src = readFileSync(new URL('./src/scan-facts.ts', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('export const parseScanFacts'), src.indexOf('\n};\n', src.indexOf('export const parseScanFacts')));
  const parserOps = [...body.matchAll(/case '(\w+)'/g)].map((m) => m[1]);
  ok(parserOps.length > 0 && parserOps.every((o) => listedOps.includes(o)) && listedOps.every((o) => parserOps.includes(o!)), `args line/its ops are the parser's (${listedOps.join(', ')} vs ${parserOps.join(', ')})`);
  const parserFields = [...new Set([...body.matchAll(/\ba\.(\w+)/g)].map((m) => m[1]))];
  const listedFields = new Set(variants.flat().map((f) => f.name));
  ok(parserFields.every((f) => listedFields.has(f)), `args line/every field the parser reads is listed (${parserFields.join(', ')})`, [...listedFields]);
  for (const v of variants) {
    const op = v[0].type.slice(1, -1);
    const fields = v.slice(1);
    const valid = Object.fromEntries([['op', op], ...fields.filter((f) => !f.optional).map((f) => [f.name, members(f.type)[0]])]);
    const got = parse(valid);
    ok(typeof got === 'object' && got.op === op, `args line/${op}: its required fields alone are accepted`, got);
    for (const f of fields) {
      for (const m of members(f.type)) {
        const r = parse({ ...valid, [f.name]: m });
        ok(typeof r === 'object' && r.op === op, `args line/${op}.${f.name}: ${JSON.stringify(m) ?? String(m)} (from ${f.type}) is accepted`, r);
      }
      const wrong = parse({ ...valid, [f.name]: { not: 'a listed type' } });
      ok(typeof wrong === 'string', `args line/${op}.${f.name}: a wrong-typed value is refused, so the parser reads it`, wrong);
      const without = { ...valid }; delete without[f.name];
      const r = parse(without);
      ok(f.optional ? typeof r === 'object' : typeof r === 'string', `args line/${op}.${f.name}: ${f.optional ? 'optional, so leaving it out is accepted' : 'required, so leaving it out is refused'}`, r);
    }
  }
}

section('panel — Start\'s "From this Figma file": the selection or the current page, read-only, the one-pass bytes (#2075 S2)');
for (const [label, sel, choice, from] of [
  ['selection', ['p1:cta', 'p1:card1'], { from: 'selection' }, 'selection'],
  ['current-page', [], { from: 'selection' }, 'current-page'],
] as const) {
  for (const clock of ['real', 'one layer a batch'] as const) {
    const log: string[] = [];
    const seen: { from: string; frames: number; layers: number }[] = [];
    let t = 0;
    const { report } = await scanForPanel(watched(hostOf(fixture, [...sel]), log), (p) => seen.push(p),
      { yieldToHost: async () => undefined, ...(clock === 'real' ? {} : { now: () => (t += 100000) }) });
    const tag = clock === 'real' ? label : `${label}, ${clock}`;
    ok(JSON.stringify(report) === await onePass(fixture, choice as ScopeChoice, [...sel]), `panel/${tag}: the report is the one-pass scan of that scope, byte for byte`);
    ok(log.length === 0, `panel/${tag}: nothing in the file is written, called or reached`, log);
    ok(seen.length >= 2 && seen.every((p) => p.from === from) && seen.every((p, i) => i === 0 || p.layers >= seen[i - 1].layers)
      && seen[seen.length - 1].layers === report.coverage.layers,
      `panel/${tag}: each reading names the ${from}, the layer count never falls, and the last is the report's ${report.coverage.layers}`, seen);
  }
}

section('release — with PRISM3_DEV false, scan-facts still runs: it ships in every build (#2075 S2, Q-SA11 A)');
{
  g.PRISM3_DEV = false;
  const log: string[] = [];
  const send = sender(dispatcherOver(() => watched(hostOf(fixture), log)));
  const got = await capture(send, { scope: 'file', sliceBytes: SCAN_SLICE_BYTES.min });
  ok(got.text === await onePass(fixture, { from: 'whole-file' }) && log.length === 0,
    `release/scan-facts: a release build runs the scan, its joined slices are the one-pass bytes, and it writes nothing (${got.error ?? 'joined'}, ${log.length} writes)`, got.error);
  g.PRISM3_DEV = true;
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
