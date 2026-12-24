/**
 * #5894 — TWO PRISM3 WINDOWS ON ONE FILE, THROUGH THE REAL `main.ts`, loaded twice over one shared document, each copy with
 * its own run guard, as two people's plugins have. And the file such a race already damaged.
 *
 *   npx tsx apps/plugin/test-two-windows.ts
 *
 * The clock the runs pace themselves by (`Date.now`) is sped up, so a long run hands the thread back often and the two
 * interleave, as they do in Figma. The claim's own clock (`new Date()`) is the real one. The stand-in shows each write to
 * both windows at once; the sync delay is modeled where an arm says so.
 *
 * INDEPENDENCE (docs/34): counts, names and words are typed here; what is read is the document and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · `claimed` running `fn` without the claim → `update/one runs`, `build/one runs`, as on `main`;
 *   · the read-back after `SETTLE_MS` dropped → `at once/one runs`;
 *   · the claim never cleared → `update/cleared`;
 *   · a next step not reading that its claim is still in the file → `claim/gone`;
 *   · the claim cleared as a step ends → `claim/between steps`;
 *   · `updateStopAsked` reset as the update starts, after the wait → `stop/while waiting`;
 *   · `LEASE_MS` or `DEAD_MS` not read → `claim/closed window`, `claim/yesterday`;
 *   · `elsewhere` not passed to the apply → `late/stops`;
 *   · the sink read by position again → `build/answered`;
 *   · `height` left out of `REST` → `damaged/beyond the record`;
 *   · `twinsIn` always null → every `damaged/…` arm;
 *   · `isTwin` without the as-built comparison → `damaged/both edited`, `damaged/renamed`;
 *   · a set that holds a variant twice not left out of the size removal → `damaged/sizes wait`;
 *   · the read before the removal dropped → `damaged/edited since`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { persistInput } from './src/persist-figma';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { createRunClaim, CLAIM_KEY, LEASE_MS, DEAD_MS, QUIET_MS, SETTLE_MS, type Claim } from './src/run-claim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

console.log('Two Prism3 windows on one file (#5894)');

const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
const tag = plansOf('tag'), badge = plansOf('badge');
const all = [...tag, ...badge];
/** A brand that turned Tag's large size off, and Tag group's, which nests it, for `damaged/sizes wait`; the file holds the variables its Tag binds too. */
const SIZED = { ...Object.values(exampleBrands)[0], componentSizes: { tag: ['small', 'medium'], 'tag-group': ['small', 'medium'] } } as unknown as BrandInput;
const sized = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'tag')!, SIZED), { swapTarget: SWAP_TARGET });

/* ── the host: the shared shim, plus what a document has ── */
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown; findAllWithCriteria(c: Criteria): Node[] };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const pages: ShimPage[] = [];
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (name: string): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
    findAllWithCriteria(c) {
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
  };
  pages.push(p);
  return p;
};
const page = mkPage('Components'), screens = mkPage('Screens'), deps = mkPage('Dependencies');
const planComps = (n: AnatomyPlan['root']): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as AnatomyPlan['root'][]).flatMap(planComps),
];
const shim = makeShim({
  liveVars: new Set([...[...all, ...sized].flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>(), sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'two windows', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(index, 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
const posted: any[] = [];
const empty = async () => [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
});
for (const name of [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])]) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}


/* ── two windows: `main.ts` twice, each with its own panel ── */
let onSave = (): void => undefined;
const host = new Proxy({}, {
  get: (_t, k) => (k === 'saveVersionHistoryAsync' ? async () => { onSave(); return { id: 'v' }; } : shim[k as string]),
  set: (_t, k, v) => { shim[k as string] = v; return true; }, has: (_t, k) => k in shim,
});
const g = globalThis as Record<string, unknown>;
g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
shim.currentUser = { name: 'Sam' };
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
const realTimeout = globalThis.setTimeout;
const realNow = Date.now;
let skew = 0;
/** Every read of the pacing clock moves it on, so a run hands back at nearly every chance it has. */
const fast = (on: boolean): void => { Date.now = on ? () => realNow() + (skew += 60) : () => realNow() + skew; };
const windows: ((m: unknown) => void)[] = [];
const closers: (() => void)[] = [], tables: any[] = [];
shim.on = (type: string, fn: () => void) => { if (type === 'close') closers.push(fn); };
for (const copy of ['./src/main', './src/main?second']) { tables.push((await import(copy)).ACTIONS); windows.push((shim.ui as { onmessage: (m: unknown) => void }).onmessage); }
ok(windows.length === 2 && windows[0] !== windows[1], 'fixture: two copies of main.ts, each with its own panel');

process.on('unhandledRejection', () => undefined); // the same, thrown later
/** Post to a window. A throw there answers nobody, which is what the arms read. */
const send = (w: number, m: unknown): void => { try { windows[w](m); } catch { /* no answer */ } };
const until = async (cond: () => boolean, ms = 20_000): Promise<void> => { for (const t0 = realNow(); !cond() && realNow() - t0 < ms;) await new Promise((r) => realTimeout(r, 2)); };
const answers = (kind: string): any[] => posted.filter((m) => m?.type === 'refused' || m?.type === kind);
const ask = async (w: number, msg: unknown, kind: string): Promise<any> => { posted.length = 0; send(w, msg); await until(() => answers(kind).length > 0); return answers(kind)[0]; };
const rootClaim = (): string => sharedData.get(`prism3:${CLAIM_KEY}`) ?? '';
const setsOf = (id: string): any[] => pages.flatMap((p) => p.children).filter((n) => n.type === 'COMPONENT_SET' && n.name === id);
const variants = (id: string): any[] => setsOf(id)[0].children;
const build = async (plans: AnatomyPlan[]): Promise<void> => {
  const r = await applyComponentPlan(plans, shim as never);
  if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
  for (const s of page.children) if (s.type === 'COMPONENT_SET') s.parent = page as never;
};
const fresh = async (plans: AnatomyPlan[] | null): Promise<void> => {
  fast(false); onSave = () => undefined;
  for (const p of pages) if (p !== deps) p.children.splice(0);
  sharedData.clear(); pluginData.clear();
  if (plans) await build(plans);
};
const check = (w = 0): Promise<any> => ask(w, { type: 'update-check-request', defs: ['tag'] }, 'update-check');
const update = (hash: string, handEdits = 'keep') => ({ type: 'update-sets', defs: ['tag'], previewHash: hash, handEdits });
const WORDS = 'Sam is running Build set on this file in another Prism3 window. Try again when it finishes. If that window has closed, keep Prism3 open and try again in 3 minutes.';
const lines = (r: any): string => (r?.lines ?? []).join(' | ');

console.log('two updates, one variant missing');
{
  await fresh(tag.filter((_, i) => i !== 7));
  const c = await check();
  const before = variants('tag').length;
  posted.length = 0; fast(true);
  send(0, update(c.previewHash)); send(1, update(c.previewHash));
  await until(() => answers('component-update-result').length >= 2);
  const got = answers('component-update-result'), refused = got.filter((m) => m.type === 'refused');
  ok(before === 44 && variants('tag').length === 45 && new Set(variants('tag').map((m: Node) => m.name)).size === 45, `update/one runs: the missing variant is added once (${before} → ${variants('tag').length})`);
  ok(refused.length === 1 && refused[0].message === WORDS && refused[0].elsewhere === true, `update/named: the second is refused and told who has the file (${refused[0]?.message})`);
  await until(() => rootClaim() === '', 5_000);
  ok(rootClaim() === '', `update/cleared: the claim goes soon after the run ends (${rootClaim()})`);
  fast(false);
  const again = await check(1);
  ok(again?.sets?.[0]?.upToDate === true && again.sets[0].blocked === false, `update/readable: the other window's next check reads the set up to date (${JSON.stringify(again?.sets?.[0])})`);
}

console.log('two builds of one component, started together');
{
  await fresh(null);
  posted.length = 0; fast(true);
  send(0, { type: 'build-components', def: 'badge' }); send(1, { type: 'build-components', def: 'badge' });
  await until(() => answers('component-result').length >= 2);
  const got = answers('component-result');
  ok(setsOf('badge').length === 1, `build/one runs: one set is built (${setsOf('badge').length}; ${got.map((m) => m.headline ?? m.message).join(' | ')}; ${lines(got.at(-1))})`);
  ok(got.length === 2 && got.filter((m) => m.type === 'refused').length === 1, `build/answered: the other panel gets an answer (${got.map((m) => m.type).join(', ')})`);
}

console.log('the claim, on its own clock');
const file = new Map<string, string>();
const clock = { t: 1_000_000_000 };
/** A window's claim over `store`: `wait` advances the clock and runs `during`, as another window may write meanwhile. */
const win = (session: string, by: string, during: () => void = () => undefined) => createRunClaim({
  root: { getSharedPluginData: (_n, k) => file.get(k) ?? '', setSharedPluginData: (_n, k, v) => { file.set(k, v); } },
  by: () => by, session, now: () => clock.t, wait: async (ms) => { clock.t += ms; during(); }, every: (fn) => { beats.set(session, fn); return () => { beats.delete(session); }; },
  after: (fn) => { ends.set(session, fn); return () => { ends.delete(session); }; },
});
/** Each window's owed clearing of its claim; `end` lets it fall due. */
const ends = new Map<string, () => void>();
const end = (session: string): void => { clock.t += QUIET_MS; ends.get(session)?.(); };
const beats = new Map<string, () => void>();
const has = (): Claim | null => (file.get(CLAIM_KEY) ? JSON.parse(file.get(CLAIM_KEY)!) : null);
{
  // Both start before either sees the other: b's claim lands last, on both.
  let b: any; let bGot: any;
  const a = win('a', 'Ana', () => { b = win('b', 'Bo'); bGot = b.take('build-components'); });
  const aGot = await a.take('build-components');
  bGot = await bGot;
  ok('held' in aGot && aGot.held.by === 'Bo' && 'token' in bGot && has()?.session === 'b', `at once/one runs: the claim that landed last runs, and the other gives way (${JSON.stringify(aGot)})`);
  b.drop(bGot.token); end('b');
  ok(has() === null, 'at once/cleared: it is cleared after');
}
{
  file.clear();
  const a = win('a', 'Ana'), b = win('b', 'Bo');
  const got: any = await a.take('apply-theme');
  for (let i = 0; i < 40; i++) { clock.t += 5_000; beats.get('a')!(); if (!b.other()) break; }
  ok(b.other()?.by === 'Ana', 'claim/long run: a run of over three minutes keeps the file, by its beat');
  beats.delete('a');   // its window closes: nothing rewrites the claim or clears it
  const still = b.other();
  clock.t += LEASE_MS;
  ok(LEASE_MS === 150_000 && still?.by === 'Ana' && b.other() === null, 'claim/closed window: one that stops beating gives the file up after two and a half minutes');
  clock.t += DEAD_MS;
  ok(DEAD_MS === 600_000 && win('c', 'Cy').other() === null, 'claim/yesterday: a window that never saw it before passes over one ten minutes old');
  void got;
}
{
  file.clear();
  const a = win('a', 'Ana'), b = win('b', 'Bo');
  const got: any = await a.take('build-components');
  a.drop(got.token);
  const t = clock.t;
  const next: any = await a.take('build-components');
  ok(clock.t === t && 'token' in next, 'claim/steps: the next step of one run does not wait again');
  a.drop(next.token); file.clear();   // an undo takes the claim out of the file
  await a.take('build-components');
  ok(clock.t - t === SETTLE_MS, `claim/gone: a next step whose claim is no longer in the file waits again, as a new run does (${clock.t - t})`);
  await b.take('prune');   // a slow connection: b never saw a's claim
  beats.get('a')!();
  ok(a.lost()?.by === 'Bo' && has()?.session === 'b', 'claim/lost: a claim that lands later takes the file, and the first window reads that it lost it');
}

{
  // Both have just finished a run when both press again.
  file.clear();
  let b: any; let bGot: any; let again = false;
  const a = win('a', 'Ana', () => { if (again) bGot = b.take('build-components'); });
  b = win('b', 'Bo');
  for (const w of [a, b]) { const got: any = await w.take('build-components'); w.drop(got.token); end(w === a ? 'a' : 'b'); }
  clock.t += 300; again = true;
  const aGot: any = await a.take('build-components');
  ok('held' in aGot && 'token' in await bGot, 'claim/both just ran: two people who both just ran and press again together do not both run');
}
{
  // A delay between the windows: each write reaches the other `d` later, and the last one written wins in both.
  // `gap`: a's run is two steps, `gap` apart, each 200 ms, and b presses `apart` after the first ends.
  const race = async (d: number, apart: number, gap?: number): Promise<number> => {
    let t = 0;
    const log: { at: number; by: string; v: string }[] = [], waits: { at: number; go: () => void }[] = [];
    const mk = (me: string) => createRunClaim({
      root: { getSharedPluginData: () => log.filter((w) => w.by === me || w.at + d <= t).sort((x, y) => x.at - y.at).at(-1)?.v ?? '', setSharedPluginData: (_n, _k, v) => { log.push({ at: t, by: me, v }); } },
      by: () => me, session: me, now: () => t, wait: (ms) => new Promise((r) => { waits.push({ at: t + ms, go: r }); }), every: () => () => undefined,
      after: (fn, ms) => { const w = { at: t + ms, go: fn }; waits.push(w); return () => { w.go = () => undefined; }; },
    });
    const a = mk('a'), b = mk('b');
    let ran = 0;
    const start = (w: ReturnType<typeof mk>): void => { if (!w.other()) void w.take('build-components').then((got) => { if ('token' in got) ran++; }); };
    const sleep = (ms: number): Promise<void> => new Promise((r) => { waits.push({ at: t + ms, go: r }); });
    let pressAt = gap === undefined ? apart : Infinity;
    const steps = async (): Promise<void> => {
      for (const last of [false, true]) {
        const got = await a.take('build-components');
        if ('held' in got) return;
        await sleep(200);
        if (last) { ran++; if (a.lost()) ran = 9; return; } // it stays at work: b must not have the file
        a.drop(got.token); pressAt = t + apart;
        await sleep(gap!);
      }
    };
    for (; t < 5_000; t += 10) {
      if (t === 0) { if (gap === undefined) start(a); else void steps(); }
      if (t === pressAt) start(b);
      for (const w of waits.splice(0)) if (w.at <= t) w.go(); else waits.push(w);
      await new Promise((r) => setImmediate(r));
    }
    return ran;
  };
  const cases: [number, number][] = [[100, 0], [100, 60], [300, 200], [390, 100], [450, 440]];
  const ran = await Promise.all(cases.map(([d, apart]) => race(d, apart)));
  ok(ran.every((n) => n === 1), `claim/delay: with up to 450 ms between them, exactly one runs however far apart they start (${cases.map((c, i) => `${c.join('/')}: ${ran[i]}`).join('; ')})`);
  const gaps: [number, number, number][] = [[100, 40, 50], [100, 120, 50], [100, 200, 50], [300, 350, 100]];
  const both = await Promise.all(gaps.map(([d, apart, gap]) => race(d, apart, gap)));
  ok(both.every((n) => n === 1), `claim/between steps: someone who presses between two steps of a run doesn't run beside it (${gaps.map((c, i) => `${c.join('/')}: ${both[i]}`).join('; ')})`);
}

console.log('a Stop pressed before the claim is settled');
{
  await fresh(tag.filter((_, i) => i !== 7));
  const c = await check();
  posted.length = 0;
  send(0, update(c.previewHash));
  await until(() => rootClaim() !== '');
  await new Promise((r) => realTimeout(r, 300));
  const waiting = !posted.some((m) => /progress/.test(String(m?.type)));
  send(0, { type: 'update-stop' });
  await until(() => answers('component-update-result').length > 0);
  const r = answers('component-update-result')[0];
  ok(waiting && variants('tag').length === 44 && lines(r).includes('Nothing was written.'), `stop/while waiting: a Stop pressed while the file is being claimed stops the update before it writes (${variants('tag').length}; ${lines(r)})`);
}

console.log('what writes no claim, and what clears it');
{
  await fresh(tag);
  const wrote: string[] = [];
  const set = sharedData.set.bind(sharedData);
  sharedData.set = (k, v) => { if (k.includes(CLAIM_KEY)) wrote.push(v); return set(k, v); };
  const heard: any[] = [];
  await tables[0].updateComponents(['tag'], null, undefined, undefined, { post: (m: unknown) => heard.push(m), data: () => undefined });
  ok(heard.some((m) => m?.type === 'component-update-result') && !wrote.length, `agent check/no claim: an agent's check answers and writes no claim (${wrote.length})`);
  const run = tables[0].updateComponents(['tag'], '00000000', undefined, undefined, { post: (m: unknown) => heard.push(m), data: () => undefined });
  await until(() => rootClaim() !== '');
  const during = rootClaim() !== '';
  closers[0]();
  ok(during && rootClaim() === '', 'close/cleared: closing the plugin part-way through a write clears its claim');
  await run;
  sharedData.set = set;
}

console.log('a claim that lands while an update checks the file');
{
  await fresh(tag.filter((_, i) => i !== 7));
  const c = await check();
  const other = JSON.stringify({ session: 'far', by: 'Kim', cmd: 'build-components', at: new Date().getTime() });
  posted.length = 0;
  send(0, update(c.previewHash));
  // It lands once the run has its own claim and is checking the file: after the read-back, before the first write.
  await until(() => posted.some((m) => /progress/.test(String(m?.type)) && m.phase === 'check'));
  sharedData.set(`prism3:${CLAIM_KEY}`, other);
  await until(() => answers('component-update-result').length > 0);
  const r = answers('component-update-result')[0];
  ok(variants('tag').length === 44 && lines(r).includes('Stopped before the first write, because Kim is running Build set on this file in another Prism3 window. Nothing was written.') && rootClaim() === other,
    `late/stops: the update stops before it writes, says why, and leaves the other claim (${variants('tag').length}; ${r?.type === 'refused' ? r.message : lines(r)})`);
}

console.log('a file a race already damaged');
/** The set as two updates left it: one variant added twice. */
const damaged = async (): Promise<{ first: any; extra: any }> => {
  await fresh(tag);
  const set = setsOf('tag')[0];
  const name = String(set.children[7].name), first = set.children[7];
  // The second window's own build of the same variant, moved in beside the first.
  const others = page.children.splice(0);
  await build(tag);
  const extra = (page.children.find((n) => n.type === 'COMPONENT_SET') as any).children.find((m: Node) => m.name === name);
  page.children.splice(0); page.children.push(...others);
  set.appendChild(extra);
  return { first, extra };
};
const placed = (main: any): any => {
  const i = Object.assign(shim.createFrame(), { type: 'INSTANCE', mainComponent: main, getMainComponentAsync: async function (this: any) { return this.mainComponent; }, swapComponent(this: any, c: Node) { this.mainComponent = c; } });
  screens.appendChild(i);
  main.getInstancesAsync = async () => (i.mainComponent === main ? [i] : []);
  return i;
};
{
  const { first, extra } = await damaged();
  const i = placed(extra), name = String(first.name);
  const c = await check();
  ok(c?.sets?.[0]?.blocked === false && String(c.sets[0].rebuilds).startsWith('1 variant is in this set twice') && String(c.sets[0].rebuilds).includes(name), `damaged/check: the check offers to remove the extra one, by name (${JSON.stringify(c?.sets?.[0])})`);
  const r = await ask(0, update(c.previewHash), 'component-update-result');
  ok(extra.removed === true && !first.removed && variants('tag').length === 45 && i.mainComponent === first, `damaged/removed: the extra one goes, the first stays, and the instance moves to it (${variants('tag').length}; ${r?.headline})`);
  ok(lines(r).includes('tag: 1 duplicate variant removed') && lines(r).includes('1 instance moved to the one that stays'), `damaged/said: the result says so (${lines(r)})`);
  const next = await check();
  ok(next?.sets?.[0]?.upToDate === true && !next.sets[0].blocked, `damaged/recovered: the next check reads the set, up to date (${JSON.stringify(next?.sets?.[0])})`);
}
{
  // The brand turns Tag's large size off, and the removal is ticked, on a set that also holds a variant twice.
  const { extra } = await damaged();
  const large = (): number => variants('tag').filter((m: Node) => String(m.name).includes('size=large')).length;
  persistInput(root as never, SIZED);
  const c = await check();
  const r = await ask(0, { ...update(c.previewHash), dropSizes: ['tag'] }, 'component-update-result');
  const marked = variants('tag').filter((m: any) => m.description).length;
  ok(large() === 15 && marked === 0 && [extra.removed, variants('tag').length].join() === 'true,45' && lines(r).includes('Run Update file again'), `damaged/sizes wait: that run takes out the extra one and nothing else, and says to run again (${large()}, ${marked} marked; ${lines(r)})`);
}
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
{
  const { first, extra } = await damaged();
  extra.fills = RED;
  const c = await check();
  await ask(0, update(c.previewHash), 'component-update-result');
  ok(!extra.removed && first.removed === true && JSON.stringify(extra.fills).includes('0.8') && variants('tag').length === 45, 'damaged/edited kept: where one was edited, that one stays and the untouched one goes');
}
{
  const { first, extra } = await damaged();
  first.fills = RED; extra.description = 'Ours';
  const c = await check();
  await ask(0, update(c.previewHash, 'overwrite'), 'component-update-result');
  ok(c?.sets?.[0]?.blocked === true && !extra.removed && !first.removed, 'damaged/both edited: where both hold a person\'s work, the set is refused and both stay, Overwrite or not');
}
{
  // One recolored, the other given a new opacity on a color bound to a variable, which no record shows.
  const { first, extra } = await damaged();
  const text = below(first).find((n) => n.type === 'TEXT') as any;
  text.fills = text.fills.map((p: any) => ({ ...p, opacity: 0.4 }));
  extra.fills = RED;
  const c = await check();
  await ask(0, update(c.previewHash, 'overwrite'), 'component-update-result');
  ok(!!text.fills[0]?.boundVariables?.color && c?.sets?.[0]?.blocked === true && !extra.removed && !first.removed, 'damaged/one of each: a recolor on one and a bound color\'s opacity on the other keep both');
}
{
  // What the record doesn't hold, one at a time.
  const EDITS: [string, (m: any, t: any) => void][] = [
    ['an annotation', (m) => { m.annotations = [{ label: 'Ask first' }]; }], ['an export setting', (m) => { m.exportSettings = [{ format: 'PNG' }]; }],
    ['a rotated layer', (_m, t) => { t.rotation = 45; }], ['a locked layer', (_m, t) => { t.locked = true; }], ['a mask', (_m, t) => { t.isMask = true; }],
    ['a layer\'s blend mode', (_m, t) => { t.blendMode = 'MULTIPLY'; }], ['a blend mode', (m) => { m.blendMode = 'MULTIPLY'; }], ['dashes', (m) => { m.dashPattern = [4, 4]; }],
    ['corner smoothing', (m) => { m.cornerSmoothing = 0.6; }], ['a layout guide', (m) => { m.layoutGrids = [{ pattern: 'GRID' }]; }], ['a pinned mode', (m) => { m.explicitVariableModes = { 'C:1': '1:0' }; }],
    ['underlined text', (_m, t) => { t.textDecoration = 'UNDERLINE'; }], ['uppercase text', (_m, t) => { t.textCase = 'UPPER'; }], ['a new opacity on a bound color', (_m, t) => { t.fills = t.fills.map((p: any) => ({ ...p, opacity: 0.4 })); }], ['a description', (m) => { m.description = 'Ours'; }], ['a color style', (m) => { m.fillStyleId = 'S:1'; }],
    ['a new width', (m) => { m.resize(m.width + 12, m.height); }], ['a new height', (_m, t) => { t.resize(t.width, t.height + 3); }],
    // Every measured value is held as it reads, then one height changed: otherwise its neighbors' positions move with it.
    ['a new height alone', (m, t) => {
      const held = [m, ...below(m)].flatMap((n) => ['x', 'y', 'width', 'height'].map((k) => ({ n, k, value: Number(n[k as 'x']) })));
      for (const { n, k, value } of held) Object.defineProperty(n, k, { value: value + (n === t && k === 'height' ? 3 : 0), configurable: true, enumerable: true, writable: true });
    }],
    ['the first item in front', (m) => { m.itemReverseZIndex = true; }], ['a fixed layer', (m) => { m.numberOfFixedChildren = 1; }],
    ['locked proportions', (m) => { m.constrainProportions = true; }], ['hanging quotes', (_m, t) => { t.hangingPunctuation = true; }], ['hanging bullets', (_m, t) => { t.hangingList = true; }],
    ['bold over the style', (_m, t) => { t.getStyledTextSegments = () => [{ textStyleOverrides: [{ type: 'SEMANTIC_WEIGHT' }] }]; }], ['a link', (_m, t) => { t.hyperlink = { type: 'URL', value: 'https://example.com' }; }],
  ];
  const lost: string[] = [];
  for (const [name, edit] of EDITS) {
    const { first, extra } = await damaged();
    edit(extra, below(extra).find((n) => n.type === 'TEXT'));
    const c = await check();
    await ask(0, update(c.previewHash, 'overwrite'), 'component-update-result');
    if (extra.removed || (name !== 'a new opacity on a bound color' && first.removed)) lost.push(name);
  }
  ok(EDITS.length === 26 && !lost.length, `damaged/beyond the record: each of ${EDITS.length} other edits keeps both, and the set is refused (lost: ${lost.join(', ') || 'none'})`);
}
{
  await fresh(tag);
  const [a, b] = [variants('tag')[7], variants('tag')[8]];
  b.name = a.name;
  const c = await check();
  await ask(0, update(c.previewHash), 'component-update-result');
  ok(c?.sets?.[0]?.blocked === true && !a.removed && !b.removed, 'damaged/renamed: a variant renamed by hand onto another\'s name is refused as before, and both stay');
}
{
  const { first, extra } = await damaged();
  const c = await check();
  onSave = () => { extra.fills = RED; };
  const r = await ask(0, update(c.previewHash), 'component-update-result');
  ok(!extra.removed && !first.removed && lines(r).includes('1 duplicate variant left, because it changed since the check'), `damaged/edited since: one edited as the run begins is left and named (${lines(r)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
