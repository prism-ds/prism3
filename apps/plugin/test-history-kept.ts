/**
 * HISTORY IS KEPT IN THE FILE (#5176; owner decision A, 2026-12-14).
 *
 *   npx tsx apps/plugin/test-history-kept.ts
 *
 * History keeps the file's last 20 runs in the file (shared plugin data on the document, namespace `prism3`), each with
 * who ran it, so a reopened plugin, and another person in the file, see the same History. The panel posts each run as
 * History drew it (`history-keep`); the main thread stamps the runner and keeps it; at the next `ui-ready` it hands the
 * kept runs back (`history-kept`).
 *
 * Each LAUNCH is a fresh import of the real `main.ts` (a new module instance, by a query on its URL) under a host model
 * whose document plugin data is one Map carried across launches, as a file's is. Who is signed in is the launch's own.
 * ACTUAL is the `history-kept` the panel is told and the value in that Map; EXPECTED is typed here by hand (the key, the
 * namespace, the cap of 20, the "Someone" fallback, the runs' words), never read from `history-record.ts` (docs/34).
 *
 * Arms, each failing by name (tag #5176):
 *   reopen        a run kept in one session is handed back, whole, at the next launch's start.
 *   second-user   another person opening the file sees the same run, named for who ran it, and is told their own name.
 *   cap           25 runs kept leave the newest 20, newest first.
 *   corrupt       a record that does not parse reads as no History, without a crash, and the next run starts it afresh.
 *   old-format    a record of another format is dropped the same way.
 *   bad-run       one run that does not read as one is dropped, the rest kept.
 *   runner        a session with no signed-in name, or whose read throws, keeps its runs as "Someone".
 *   readback      a Read-back is not kept (question (a), as recommended).
 *   agent         an agent's run is kept with its Agent mark (question (b), as recommended).
 *   bounded       a run's long text is clipped, and 20 very long runs stay under the record's size bound.
 *   layeredits    a Layer edits run (the agent link's node writes) is kept like any other write.
 *   receipt       a run's brand and receipt rows are kept and handed back whole (#5198 slice 5).
 *   lenient       a run kept before slice 5, with neither, still reads: no brand, no rows.
 *   bad-row       a blank brand reads as none, a row that does not read as one is dropped, and the rows stop at 60.
 *   bytes         20 runs of non-Latin and emoji layer names stay under Figma's 100 kB entry limit counted in UTF-8 BYTES, and
 *                 the newest runs are kept, not dropped to nothing (a character count lets the record pass at up to three times the limit).
 *
 * BY-NAME MUTATIONS (each proven red on a committed tree, then `git reset --hard`; listed in the PR):
 *   `sendHistory()` dropped from `ui-ready` → reopen, second-user, cap, corrupt, old-format, bad-run, runner;
 *   the `history-keep` case's `keepHistory` dropped → reopen, second-user, cap, corrupt, runner, agent, bounded;
 *   `runnerName`'s fallback `SOMEONE` → '' → runner, agent; `HISTORY_KEEP` 20 → 25 → cap;
 *   `readHistory`'s format check dropped → old-format; its `JSON.parse` unguarded → corrupt;
 *   `'readback'` added to `KEPT_OPS` → readback; `TEXT_MAX` 400 → 400 000 → bounded;
 *   `layeredits` set false in `KEEPS` → layeredits;
 *   `historyValue` counting `value.length` for `bytesOf(value)` → bytes.
 */
import { pathToFileURL } from 'node:url';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);

/** Typed by hand: the record's namespace and key, on the document. */
const SLOT = 'prism3 run-history';
/** Typed by hand: the owner's cap (decision A, 2026-12-14). */
const CAP = 20;
/** Typed by hand: the fallback name (#5176). */
const SOMEONE = 'Someone';

const HERE = dirname(fileURLToPath(import.meta.url));
const MAIN = pathToFileURL(resolve(HERE, 'src/main.ts')).href;
const settle = () => new Promise<void>((r) => setImmediate(r));
const g = globalThis as Record<string, unknown>;
g.__html__ = '';
g.PRISM3_BUILD = '2026-12-14T00:00:00Z tree-test0000';
g.PRISM3_DEV = false;
g.setTimeout = ((fn: () => void, ms?: number) => { if (!ms) setImmediate(fn); return 1; }) as unknown as typeof setTimeout;
g.clearTimeout = (() => undefined) as unknown as typeof clearTimeout;

type Kept = { op: string; kind: string; verdict: string; at: string; by: string; agent: boolean; steps: { title: string; lines: string[] }[]; lines: string[]; engine: string | null };
type Launch = { posted: any[]; send: (m: unknown) => Promise<void>; close: () => void; kept: () => { runs: Kept[]; you: string } | undefined };
let launches = 0;
/** One plugin launch on the file whose plugin data is `shared`, with `user` signed in (`'throw'`: the read throws). */
const launch = async (shared: Map<string, string>, user: { name: string } | null | 'throw'): Promise<Launch> => {
  const posted: any[] = [];
  const handlers: Record<string, () => void> = {};
  const root = {
    name: 'history test file', type: 'DOCUMENT', children: [] as unknown[], findAllWithCriteria: () => [],
    getSharedPluginData: (ns: string, k: string) => shared.get(`${ns} ${k}`) ?? '',
    getSharedPluginDataKeys: (ns: string) => [...shared.keys()].filter((x) => x.startsWith(`${ns} `)).map((x) => x.slice(ns.length + 1)),
    setSharedPluginData: (ns: string, k: string, v: string) => { if (v === '') shared.delete(`${ns} ${k}`); else shared.set(`${ns} ${k}`, v); },
    getPluginData: () => '', setPluginData: () => undefined,
  };
  const empty = async () => [];
  const host = {
    showUI: () => undefined,
    ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined, deleteAsync: async () => undefined },
    on: (ev: string, fn: () => void) => { handlers[ev] = fn; },
    notify: () => ({ cancel: () => undefined }),
    root,
    get currentUser() { if (user === 'throw') throw new Error('in order to use figma.currentUser, add "currentuser" to permissions'); return user; },
    currentPage: { name: 'Page 1', children: [] },
    variables: { getLocalVariableCollectionsAsync: empty, getLocalVariablesAsync: empty },
    getLocalTextStylesAsync: empty, getLocalEffectStylesAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
    listAvailableFontsAsync: empty,
    loadAllPagesAsync: async () => undefined,
  };
  g.figma = host;
  await import(`${MAIN}?launch=${++launches}`);
  const send = async (m: unknown) => { host.ui.onmessage!(m); for (let i = 0; i < 40; i++) await settle(); };
  const kept = () => posted.filter((m) => m.type === 'history-kept').pop();
  return { posted, send, close: () => handlers.close?.(), kept };
};

/** A run as History's row posts it (`history-keep`), typed by hand. */
const UPDATE_RUN = {
  op: 'update', kind: 'warn', verdict: 'File updated with a warning', at: '2026-12-14T15:10:00.000Z', took: '1:04', agent: false, summary: null, lines: [], causes: [],
  steps: [
    { title: 'Theme', op: 'apply', state: 'ok', words: '✓ applied', lines: ['12 variables'], causes: [], publish: null },
    { title: 'Style guides', op: 'styleguide', state: 'warn', words: '⚠ drew 3 of 4 tables', lines: ['Color: drawn', 'Type: drawn', 'Spacing: drawn', 'Radius: not drawn'],
      causes: [{ kind: 'warn', subject: null, what: 'A table was not drawn', reasons: ['Radius: no collection'] }], publish: null },
  ],
  publish: null, failed: 0,
};
const run = (n: number, extra: Record<string, unknown> = {}) => ({ op: 'apply', kind: 'ok', verdict: `applied ${n}`, at: new Date(Date.UTC(2026, 11, 14, 9, n)).toISOString(),
  took: null, agent: false, summary: null, lines: [`line ${n}`], causes: [], steps: [], publish: null, failed: 0, ...extra });
const stored = (shared: Map<string, string>): { v?: unknown; runs?: Kept[] } | null => { try { return JSON.parse(shared.get(SLOT) ?? ''); } catch { return null; } };

section('reopen and a second user — the run outlives the session, and another person sees it');
{
  const file = new Map<string, string>();
  const a = await launch(file, { name: 'Ana Lopez' });
  await a.send({ type: 'ui-ready' });
  ok(JSON.stringify(a.kept()) === JSON.stringify({ type: 'history-kept', runs: [], you: 'Ana Lopez' }),
    `#5176 reopen/first: a file with no History starts with none, and the session is told its runner (${JSON.stringify(a.kept())})`);
  await a.send({ type: 'history-keep', run: UPDATE_RUN });
  a.close();
  for (let i = 0; i < 10; i++) await settle();

  const b = await launch(file, { name: 'Ana Lopez' });
  await b.send({ type: 'ui-ready' });
  const r = b.kept()?.runs ?? [];
  ok(r.length === 1 && r[0].op === 'update' && r[0].kind === 'warn' && r[0].verdict === 'File updated with a warning' && r[0].at === '2026-12-14T15:10:00.000Z'
    && JSON.stringify(r[0].steps.map((s) => [s.title, s.lines])) === JSON.stringify([['Theme', ['12 variables']], ['Style guides', ['Color: drawn', 'Type: drawn', 'Spacing: drawn', 'Radius: not drawn']]]),
    `#5176 reopen: an Update file run kept in one session is handed back at the next launch's start, with its verdict, time and steps (${JSON.stringify(r).slice(0, 300)})`);
  ok(r[0]?.by === 'Ana Lopez' && typeof r[0]?.engine === 'string' && /^\d+\.\d+\.\d+/.test(r[0]?.engine ?? ''),
    `#5176 reopen: the kept run names who ran it and the engine that ran it (${JSON.stringify([r[0]?.by, r[0]?.engine])})`);

  const c = await launch(file, { name: 'Ben Okafor' });
  await c.send({ type: 'ui-ready' });
  const k = c.kept();
  ok(k?.runs.length === 1 && k.runs[0].verdict === 'File updated with a warning' && k.runs[0].by === 'Ana Lopez' && k.you === 'Ben Okafor',
    `#5176 second-user: another person who opens the file sees the same run, named for Ana, who ran it, and is told their own name (${JSON.stringify([k?.runs.map((x) => [x.verdict, x.by]), k?.you])})`);
  await c.send({ type: 'history-keep', run: run(1) });
  const s = stored(file);
  ok(JSON.stringify(s?.runs?.map((x) => [x.verdict, x.by])) === JSON.stringify([['applied 1', 'Ben Okafor'], ['File updated with a warning', 'Ana Lopez']]),
    `#5176 second-user: Ben's run is kept above Ana's, each under its own runner (${JSON.stringify(s?.runs?.map((x) => [x.verdict, x.by]))})`);
  // #6156 M45: a run that arrives naming somebody else is still kept under the person Figma says is here.
  // BY-NAME MUTATION: `keptRunIn` taking the message's `by` over the stamp's.
  await c.send({ type: 'history-keep', run: run(5, { by: 'Ana Lopez' }) });
  const named = stored(file)?.runs?.find((x) => x.verdict === 'applied 5');
  ok(named?.by === 'Ben Okafor', `#6156 runner/not-from-the-panel: a run posted under another name is kept as Ben's, who ran it (${named?.by})`);
}

section('cap — the file keeps its last 20 runs');
{
  const file = new Map<string, string>();
  const a = await launch(file, { name: 'Ana Lopez' });
  await a.send({ type: 'ui-ready' });
  for (let n = 1; n <= 25; n++) await a.send({ type: 'history-keep', run: run(n) });
  const s = stored(file);
  const want = Array.from({ length: CAP }, (_, i) => `applied ${25 - i}`);
  ok(JSON.stringify(s?.runs?.map((x) => x.verdict)) === JSON.stringify(want),
    `#5176 cap: 25 runs kept leave the newest ${CAP}, newest first (${JSON.stringify(s?.runs?.map((x) => x.verdict))})`);
  const b = await launch(file, { name: 'Ana Lopez' });
  await b.send({ type: 'ui-ready' });
  ok(b.kept()?.runs.length === CAP && b.kept()?.runs[0].verdict === 'applied 25' && b.kept()?.runs[CAP - 1].verdict === 'applied 6',
    `#5176 cap: the next launch is handed the same ${CAP} (${JSON.stringify([b.kept()?.runs.length, b.kept()?.runs[0]?.verdict, b.kept()?.runs.at(-1)?.verdict])})`);
}

section('corrupt and old records — dropped, and History starts fresh');
{
  const file = new Map<string, string>([[SLOT, '{"v":1,"runs":[{"op":"apply"']]);
  const a = await launch(file, { name: 'Ana Lopez' });
  let threw = '';
  try { await a.send({ type: 'ui-ready' }); } catch (e) { threw = String(e); }
  ok(!threw && JSON.stringify(a.kept()?.runs) === '[]',
    `#5176 corrupt: a record that does not parse reads as no History, without a crash (${threw || JSON.stringify(a.kept())})`);
  await a.send({ type: 'history-keep', run: run(7) });
  ok(JSON.stringify(stored(file)?.runs?.map((x) => x.verdict)) === '["applied 7"]',
    `#5176 corrupt: the next run kept replaces it with a record that reads (${file.get(SLOT)?.slice(0, 120)})`);

  const old = new Map<string, string>([[SLOT, JSON.stringify({ runs: [{ ...run(2), by: 'Ana Lopez' }] })]]);
  const b = await launch(old, { name: 'Ana Lopez' });
  await b.send({ type: 'ui-ready' });
  ok(JSON.stringify(b.kept()?.runs) === '[]', `#5176 old-format: a record of another format is dropped (${JSON.stringify(b.kept())})`);

  const mixed = new Map<string, string>([[SLOT, JSON.stringify({ v: 1, runs: [{ ...run(3), by: 'Ana Lopez' }, { op: 'apply', verdict: 42 }, 'not a run', { ...run(4), by: 'Ben Okafor' }] })]]);
  const c = await launch(mixed, { name: 'Ana Lopez' });
  await c.send({ type: 'ui-ready' });
  ok(JSON.stringify(c.kept()?.runs.map((x) => [x.verdict, x.by])) === JSON.stringify([['applied 3', 'Ana Lopez'], ['applied 4', 'Ben Okafor']]),
    `#5176 bad-run: a run that does not read as one is dropped, the rest kept (${JSON.stringify(c.kept()?.runs.map((x) => [x.verdict, x.by]))})`);
}

section('runner, Read-back, an agent, and the size bound');
{
  const file = new Map<string, string>();
  const a = await launch(file, null);
  await a.send({ type: 'ui-ready' });
  await a.send({ type: 'history-keep', run: run(1) });
  const t = await launch(file, 'throw');
  await t.send({ type: 'ui-ready' });
  await t.send({ type: 'history-keep', run: run(2) });
  const e = await launch(file, { name: '   ' });
  await e.send({ type: 'ui-ready' });
  await e.send({ type: 'history-keep', run: run(3) });
  ok(JSON.stringify(stored(file)?.runs?.map((x) => x.by)) === JSON.stringify([SOMEONE, SOMEONE, SOMEONE]) && a.kept()?.you === SOMEONE && t.kept()?.you === SOMEONE,
    `#5176 runner: with no signed-in user, a read that throws, or a blank name, the run is kept as "${SOMEONE}" (${JSON.stringify([stored(file)?.runs?.map((x) => x.by), a.kept()?.you, t.kept()?.you])})`);

  await e.send({ type: 'history-keep', run: run(4, { op: 'readback', verdict: 'read back' }) });
  ok(!stored(file)?.runs?.some((x) => x.op === 'readback'), `#5176 readback: a Read-back is not kept (${JSON.stringify(stored(file)?.runs?.map((x) => x.op))})`);
  await e.send({ type: 'history-keep', run: run(5, { op: 'components', agent: true, verdict: 'built Button' }) });
  ok(stored(file)?.runs?.[0]?.verdict === 'built Button' && stored(file)?.runs?.[0]?.agent === true,
    `#5176 agent: an agent's run is kept with its Agent mark (${JSON.stringify(stored(file)?.runs?.[0])})`);

  await e.send({ type: 'history-keep', run: run(6, { op: 'layeredits', agent: true, verdict: 'Edited 3 layers' }) });
  ok(stored(file)?.runs?.[0]?.op === 'layeredits' && stored(file)?.runs?.[0]?.verdict === 'Edited 3 layers',
    `#5176 layeredits: a Layer edits run is kept (${JSON.stringify(stored(file)?.runs?.[0]?.op)})`);
  await e.send({ type: 'history-keep', run: run(7, { op: 'update', verdict: 'Cover page drawn', canvas: 38 }) });
  ok((stored(file)?.runs?.[0] as { canvas?: number } | undefined)?.canvas === 38, `#6883 canvas: how many pages an update recolored is kept with it (${JSON.stringify(stored(file)?.runs?.[0])})`);

  // #7203: a clean stop is kept as one, so its row still reads Stopped in the next window. MUTATION: `halted` dropped by `history-record.ts` → this.
  await e.send({ type: 'history-keep', run: run(8, { op: 'update', kind: 'warn', verdict: 'stopped after button', halted: true }) });
  ok((stored(file)?.runs?.[0] as { halted?: boolean } | undefined)?.halted === true, `#7203 halted: a run a person stopped is kept as one (${JSON.stringify(stored(file)?.runs?.[0])})`);

  const big = new Map<string, string>();
  const f = await launch(big, { name: 'Ana Lopez' });
  await f.send({ type: 'ui-ready' });
  const long = 'x'.repeat(5000);
  for (let n = 1; n <= 20; n++) await f.send({ type: 'history-keep', run: run(n, { verdict: long, lines: Array.from({ length: 200 }, () => long), summary: long }) });
  const value = big.get(SLOT) ?? '';
  const first = stored(big)?.runs?.[0];
  ok(first !== undefined && first.verdict.length <= 400 && first.lines.length <= 31 && value.length <= 100_000,
    `#5176 bounded: a run's long text is clipped, and 20 very long runs keep the record under 100 KB (${JSON.stringify([first?.verdict.length, first?.lines.length, value.length])})`);

  // Figma's limit is in UTF-8 bytes. Typed by hand: 100 kB is 100 000 bytes; Buffer.byteLength is node's own count.
  const wide = new Map<string, string>();
  const w = await launch(wide, { name: 'Ana Lopez' });
  await w.send({ type: 'ui-ready' });
  const cjk = 'ボタン'.repeat(70);
  const emoji = '🙂'.repeat(100);
  for (let n = 1; n <= 20; n++) await w.send({ type: 'history-keep', run: run(n, { verdict: `applied ${n}`, lines: Array.from({ length: 30 }, (_, i) => (i % 2 ? cjk : emoji)) }) });
  const wideValue = wide.get(SLOT) ?? '';
  const bytes = Buffer.byteLength(wideValue, 'utf8');
  ok(bytes > 0 && bytes <= 100_000 && stored(wide)?.runs?.[0]?.verdict === 'applied 20' && (stored(wide)?.runs?.length ?? 0) >= 4,
    `#5176 bytes: 20 runs of non-Latin and emoji layer names keep the record under 100 000 UTF-8 bytes, the newest 4 or more kept (${JSON.stringify([wideValue.length, bytes, stored(wide)?.runs?.length, stored(wide)?.runs?.[0]?.verdict])})`);
}

section('receipt — a run keeps its brand and its receipt rows (#5198 slice 5)');
{
  const ROWS = [
    { group: 'Can’t update', name: 'Popover', word: 'Can’t update', tone: 'blocked', tile: { stand: 'lock' } },
    { group: 'Components · out of date', name: 'Button', word: 'Updated', tone: 'ok', tile: { comp: 'button' } },
    { group: 'Components · out of date', name: 'Tag', word: 'Held', tone: 'held', tile: { comp: 'tag' } },
  ];
  const file = new Map<string, string>();
  const a = await launch(file, { name: 'Ana Lopez' });
  await a.send({ type: 'ui-ready' });
  await a.send({ type: 'history-keep', run: { ...UPDATE_RUN, brand: 'Prism3', rows: ROWS } });
  const b = await launch(file, { name: 'Ana Lopez' });
  await b.send({ type: 'ui-ready' });
  const r = (b.kept()?.runs[0] ?? {}) as Record<string, unknown>;
  ok(r.brand === 'Prism3' && JSON.stringify(r.rows) === JSON.stringify(ROWS),
    `#5198 s5 receipt: a run kept with its brand and its rows is handed back with both, so its receipt reads the same after a reopen (${JSON.stringify([r.brand, r.rows])})`);

  // A record kept before slice 5 has neither field; it still reads, with no brand and no rows.
  const before = new Map<string, string>([[SLOT, JSON.stringify({ v: 1, runs: [{ ...run(1), by: 'Ana Lopez', engine: '0.239.0' }] })]]);
  const c = await launch(before, { name: 'Ana Lopez' });
  await c.send({ type: 'ui-ready' });
  const o = (c.kept()?.runs[0] ?? {}) as Record<string, unknown>;
  ok(c.kept()?.runs.length === 1 && o.verdict === 'applied 1' && o.brand === null && JSON.stringify(o.rows) === '[]',
    `#5198 s5 lenient: a run kept before the receipt rows still reads, with no brand and no rows (${JSON.stringify([c.kept()?.runs.length, o.verdict, o.brand, o.rows])})`);

  // A row that does not read as one is dropped, the rest kept; a run's rows stop at 60 (typed by hand).
  const rowsFile = new Map<string, string>();
  const d = await launch(rowsFile, { name: 'Ana Lopez' });
  await d.send({ type: 'ui-ready' });
  const many = Array.from({ length: 80 }, (_, i) => ({ group: 'Components · out of date', name: `Set ${i}`, word: 'Updated', tone: 'ok', tile: { stand: 'layers' } }));
  await d.send({ type: 'history-keep', run: { ...UPDATE_RUN, brand: '  ', rows: [{ group: 'x', name: 'Bad', word: 'Updated', tone: 'nope' }, 42, ...many] } });
  const kr = (stored(rowsFile)?.runs?.[0] ?? {}) as Record<string, unknown>;
  const kRows = (kr.rows ?? []) as { name: string }[];
  ok(kr.brand === null && kRows.length === 60 && kRows[0]?.name === 'Set 0' && kRows[59]?.name === 'Set 59',
    `#5198 s5 bad-row: a blank brand reads as none, a row that does not read as one is dropped, and a run keeps at most 60 rows (${JSON.stringify([kr.brand, kRows.length, kRows[0]?.name, kRows.at(-1)?.name])})`);
}

console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
