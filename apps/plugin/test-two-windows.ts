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
 *   · `LEASE_MS` or `DEAD_MS` not read → `claim/closed window`, `claim/yesterday`;
 *   · `elsewhere` not passed to the apply → `late/stops`;
 *   · the sink read by position again → `build/answered`;
 *   · `twinsIn` always null → every `damaged/…` arm;
 *   · `isTwin` without the as-built comparison → `damaged/both edited`, `damaged/renamed`;
 *   · the read before the removal dropped → `damaged/edited since`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { createRunClaim, CLAIM_KEY, LEASE_MS, DEAD_MS, type Claim } from './src/run-claim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

console.log('Two Prism3 windows on one file (#5894)');

const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
const tag = plansOf('tag'), badge = plansOf('badge');
const all = [...tag, ...badge];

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
  liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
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
for (const copy of ['./src/main', './src/main?second']) { await import(copy); windows.push((shim.ui as { onmessage: (m: unknown) => void }).onmessage); }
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
const WORDS = 'Sam is running Build set on this file in another Prism3 window. Try again when it finishes. If that window has closed, try again in 3 minutes.';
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
  ok(rootClaim() === '', `update/cleared: the claim goes when the run ends (${rootClaim()})`);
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
});
const beats = new Map<string, () => void>();
const has = (): Claim | null => (file.get(CLAIM_KEY) ? JSON.parse(file.get(CLAIM_KEY)!) : null);
{
  // Both start before either sees the other: b's claim lands last, on both.
  let b: any; let bGot: any;
  const a = win('a', 'Ana', () => { b = win('b', 'Bo'); bGot = b.take('build-components'); });
  const aGot = await a.take('build-components');
  bGot = await bGot;
  ok('held' in aGot && aGot.held.by === 'Bo' && 'token' in bGot && has()?.session === 'b', `at once/one runs: the claim that landed last runs, and the other gives way (${JSON.stringify(aGot)})`);
  b.drop(bGot.token);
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
  await b.take('prune');   // a slow connection: b never saw a's claim
  beats.get('a')!();
  ok(a.lost()?.by === 'Bo' && has()?.session === 'b', 'claim/lost: a claim that lands later takes the file, and the first window reads that it lost it');
}

console.log('a claim that lands while an update checks the file');
{
  await fresh(tag.filter((_, i) => i !== 7));
  const c = await check();
  const other = JSON.stringify({ session: 'far', by: 'Kim', cmd: 'build-components', at: new Date().getTime() });
  posted.length = 0;
  send(0, update(c.previewHash));
  // This window ran a moment ago, so it doesn't wait again: the claim is read before the first write.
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
