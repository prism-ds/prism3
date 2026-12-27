/**
 * #6675 — DIALOG AND SCRIM QUEUED TOGETHER ON AN EMPTY FILE: one run draws Dialog's scrims, in either queue order.
 *
 * The canvas draws a Scrim instance behind each Dialog example without Dialog nesting Scrim, so the plugin's dependency
 * pre-build (#1633) makes no Scrim, and a Dialog built first had none. The run is the panel's own (`startRun`), each set
 * posted to the real main thread as the panel posts it, on a file that holds the theme's variables and styles and no
 * component, then Set up file. Then Update file's check on Dialog, which must find nothing to do.
 *
 * EXPECTED IS TYPED (docs/34): the order, Scrim's place ahead of Dialog; and 48, the scrims a Dialog set holds (16 each
 * behind its center, bottom and end members, none behind the 16 full-screen ones; `test-canvas-furniture.ts`).
 *
 * Mutation this fails by name: `depsFirst` without the scrim entries (`build-queue.ts`) → `#6675 dialog-first/order`,
 * `#6675 dialog-first/scrims` and `#6675 dialog-first/update`.
 *
 * #6744: Dialog queued with NO Scrim, in a file that has none, builds Scrim first (`missingDependencies`' `drawnOver`):
 * alone, with others, by an agent, beside a designer's own `Scrim`, and for every set the canvas draws a scrim behind.
 * Mutations: `drawnOver` out of `missingDependencies` → `#6744 alone/scrims` and the others; its earlier-name test out →
 * `#6744 earlier name`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { AGENT_PROTOCOL_VERSION } from './src/agent-protocol';
import { EARLIER_SCRIM, SCRIM_BACKDROPS, SCRIM_DEF } from './src/scrim-backdrops';
import { earlierLoneName } from './src/member-baseline';
import { materializeForBrand } from './src/brand-def';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { startRun, record, currentOf } from '../studio/src/state/build-queue';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the host: the strict shim, a fresh file's one page, and the UI channel ─────────────────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
const pages: ShimPage[] = [];
let pageSeq = 0;
/** Take `c` out of whatever holds it now, as Figma does when a node is appended elsewhere. */
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (divider: boolean): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${++pageSeq}`, name: divider ? '---' : '', type: 'PAGE', isPageDivider: divider, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
  };
  pages.push(p);
  return p;
};
const first = mkPage(false);
first.name = 'Page 1';
const posted: any[] = [];
// The file after the run's Theme step: every variable and style a set binds under the example brand (the owner's) is in
// it, so a miss is a real one, not a theme the shim never applied.
const brand = Object.values(exampleBrands as Record<string, unknown>)[0] as BrandInput;
const plans = componentDefs.flatMap((d) => [d, materializeForBrand(d, brand)]).flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
// No opt-out: the strict host (#3215). `page` is the current page, where the shim's own `currentPage` appends.
const shim = makeShim({
  vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
  styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, liveSets: true, identities: true, nestedItems: true }) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
// What a document has and the shim's root does not: its pages and its data. Each is a property the root lacks.
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'fresh file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...sharedData].flatMap(([k, v]) => (v && k.startsWith(`${ns}:`) ? [k.slice(ns.length + 1)] : [])),
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
const empty = async () => [];
// What the host has and the shim does not. Each is a property the host lacks, so none is a patch.
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => { const p = mkPage(false); p.parent = root; return p; },
  createPageDivider: () => { const p = mkPage(true); p.parent = root; return p; },
  // Figma's `createComponent`, as the shim makes a component: Set up file builds the file's templates.
  createComponent: () => shim.createComponentFromNode(shim.createFrame()),
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-11-02T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
/** Post `msg` ONCE, as the panel does, and return its first answer: a message of one of `kinds`, or `refused`. */
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const said = (r: any): string => (r ? JSON.stringify({ type: r.type, ok: r.ok, completed: r.completed, headline: r.headline ?? r.message }) : 'no answer in 120 s');

// 0. The catalog the panel orders a run by.
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }));
/** The scrims drawn in the file: the furniture instances a set's page holds (Dialog's, unless named) that were made from Scrim. */
const scrimsDrawn = (def = 'dialog'): number => pages.flatMap((p) => p.children).filter((n: any) => !n.removed
  && String(n.getSharedPluginData?.('prism3', 'furniture') ?? '').includes(`"def":"${def}"`) && String(n.getSharedPluginData?.('prism3', 'furniture') ?? '').includes('"kind":"backdrop"')).length;
/** An empty file again: its one page, with nothing on it, and no stored data. The theme's variables and styles stay. */
const empty_file = (): void => { pages.splice(0, pages.length, first); first.children.length = 0; first.name = 'Page 1'; pluginData.clear(); sharedData.clear(); };

console.log('Dialog and Scrim queued on an empty file (#6675)');
for (const [name, queued] of [['dialog-first', ['dialog', 'scrim']], ['scrim-first', ['scrim', 'dialog']]] as const) {
  empty_file();
  ok(scrimsDrawn() === 0 && pages.every((p) => !p.children.length), `#6675 ${name}/fixture: the file holds no layer`);
  let run = startRun('selection', queued, catalog);
  ok(JSON.stringify(run.ids) === JSON.stringify(['scrim', 'dialog']), `#6675 ${name}/order: Scrim is built before Dialog (${run.ids.join(', ')})`);
  // Set up file first, as Update file's run does, for the canvas-label templates.
  const setup = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(setup?.ok === true, `#6675 ${name}/setup (${said(setup)})`);
  const lines: string[] = [];
  for (const id of run.ids) {
    const r = await send({ type: 'build-components', def: id }, ['component-result'], 600_000);
    ok(r?.type === 'component-result' && r.completed === true, `#6675 ${name}/built ${id} (${said(r)})`);
    lines.push(...(r?.lines ?? []));
    run = record(run, { id, result: r?.ok ? 'ok' : 'issues', headline: String(r?.headline ?? ''), causes: r?.causes });
  }
  ok(scrimsDrawn() === 48 && !lines.some((l) => l.includes('No scrims drawn')),
    `#6675 ${name}/scrims: one run draws Dialog's 48 scrims (${scrimsDrawn()}; ${JSON.stringify(lines.filter((l) => l.includes('scrim')))})`);
  // Update file's own check of Dialog: no member to write and no furniture due.
  const check = await send({ type: 'update-check-request', defs: ['dialog'] }, ['update-check'], 600_000);
  const set = check?.sets?.find((s: any) => s.def === 'dialog');
  ok(set?.upToDate === true && set.update === 0 && set.add === 0 && set.drop === 0, `#6675 ${name}/update: a second Update file finds nothing to do on Dialog (${JSON.stringify(set)})`);
}

/* ── #6744: Dialog queued in a file with no Scrim brings Scrim ──────────────────────────────────────────────────────
   Owner decision, 2026-12-27, A. The plugin's own build makes it, so a panel run and an agent's build both get it. */
const comps = (name: string): any[] => pages.flatMap((p) => p.children).filter((n: any) => !n.removed && n.type === 'COMPONENT' && n.name === name);
const setUp = async (label: string): Promise<void> => { empty_file(); const r = await send({ type: 'file-setup' }, ['file-setup-result']); ok(r?.ok === true, `#6744 ${label}/setup (${said(r)})`); };
/** The run Update file makes of `queued`: each set posted in order, less the ones an earlier build in it made. */
const runOf = async (queued: readonly string[]): Promise<{ ids: readonly string[]; results: any[]; run: any }> => {
  let run = startRun('selection', queued, catalog);
  const results: any[] = [];
  for (let id = currentOf(run); id; id = currentOf(run)) {
    const r = await send({ type: 'build-components', def: id }, ['component-result'], 600_000);
    results.push(r);
    run = record(run, { id, result: r?.ok ? 'ok' : 'issues', headline: String(r?.headline ?? ''), causes: r?.causes, alsoBuilt: r?.alsoBuilt });
  }
  return { ids: run.ids, results, run };
};
/** `id` drawn whole on its scrims: one Scrim, no missing-Scrim line, and nothing left for a second Update file. */
const whole = async (label: string, results: any[], scrims = 48): Promise<void> => {
  ok(comps('scrim').length === 1, `#6744 ${label}/one: the file holds one Scrim (${comps('scrim').length})`);
  ok(scrimsDrawn() === scrims && results.every((r) => r?.ok === true) && !results.some((r) => (r?.lines ?? []).some((l: string) => l.includes('No scrims drawn'))), `#6744 ${label}/scrims: Dialog has its ${scrims} scrims after one clean run (${scrimsDrawn()}; ${results.map(said).join(' ')})`);
  const check = await send({ type: 'update-check-request', defs: ['scrim', 'dialog'] }, ['update-check'], 600_000);
  const sets = (check?.sets ?? []).filter((s: any) => ['scrim', 'dialog'].includes(s.def));
  ok(sets.length === 2 && sets.every((s: any) => s.upToDate === true && s.update === 0 && s.add === 0 && s.drop === 0), `#6744 ${label}/again: a second Update file finds nothing to do (${JSON.stringify(sets.map((s: any) => [s.def, s.upToDate]))})`);
};

console.log('Dialog queued in a file with no Scrim (#6744)');
await setUp('alone');
const alone = await runOf(['dialog']);
ok(JSON.stringify(alone.ids) === '["dialog"]' && alone.results[0]?.alsoBuilt?.includes('scrim'), `#6744 alone/queue: the queue holds Dialog alone, and its build says it made Scrim first (${JSON.stringify(alone.results[0]?.alsoBuilt)})`);
await whole('alone', alone.results);

await setUp('with others');
const others = await runOf(['dialog', 'divider', 'badge']);
ok(others.run.done && others.run.results.length === 3, `#6744 with others/run: three queued sets, three results (${JSON.stringify(others.run.results.map((r: any) => [r.id, r.result]))})`);
await whole('with others', others.results);

await setUp('has Scrim');
const before = await runOf(['scrim']);
const mine = comps('scrim')[0]?.id;
const held = await runOf(['dialog']);
ok(before.results[0]?.ok === true && !held.results[0]?.alsoBuilt?.includes('scrim') && comps('scrim')[0]?.id === mine, `#6744 has Scrim/kept: the file's own Scrim is used and not built again (${JSON.stringify(held.results[0]?.alsoBuilt)})`);
await whole('has Scrim', held.results);

// A Scrim an earlier build named `scrim/Component` (#6201) is the file's Scrim: the canvas draws from it.
await setUp('earlier name');
await runOf(['scrim']);
comps('scrim')[0].name = 'scrim/Component';
ok(EARLIER_SCRIM === 'scrim/Component' && earlierLoneName(SCRIM_DEF) === EARLIER_SCRIM, `#6744 earlier name/same: the build's walk and the draw look for one name (${EARLIER_SCRIM}, ${earlierLoneName(SCRIM_DEF)})`);
const earlier = await runOf(['dialog']);
ok(!earlier.results[0]?.alsoBuilt?.includes('scrim') && comps('scrim').length === 0 && comps('scrim/Component').length === 1 && scrimsDrawn() === 48, `#6744 earlier name: no second Scrim beside one an earlier build named, and Dialog has its scrims (${scrimsDrawn()}; ${JSON.stringify(earlier.results[0]?.alsoBuilt)})`);

// A designer's own `Scrim` isn't Prism3's (#5489), so Prism3's is still built, and theirs is left as it is.
await setUp('their own');
const theirs = shim.createComponent(); theirs.name = 'Scrim'; first.appendChild(theirs);
await whole('their own', (await runOf(['dialog'])).results);
ok(comps('Scrim').length === 1 && comps('Scrim')[0].id === theirs.id, `#6744 their own/kept: a designer's own Scrim is left as it is (${comps('Scrim').length})`);

// An agent: `add-queue` holds Dialog alone, as a tick does, and a direct `build-components` brings Scrim with no queue at all.
await setUp('agent');
await send({ type: 'agent-link', on: true }, ['agent-link-state']);
const agent = (cmd: string, args: unknown): Promise<any> => send({ type: 'agent-command', command: { v: AGENT_PROTOCOL_VERSION, id: `a-${cmd}`, cmd, args, issuedAt: new Date().toISOString() } }, ['agent-result'], 600_000);
const queuedBy = await agent('add-queue', { ids: ['dialog'], on: true });
ok(queuedBy?.result?.ok === true && JSON.stringify(queuedBy.result.result?.verdict?.queued) === '["dialog"]', `#6744 agent/add-queue: the queue holds Dialog, and Scrim is worked out from it (${JSON.stringify(queuedBy?.result?.result?.verdict ?? queuedBy?.result?.error)})`);
const builtBy = await agent('build-components', { def: 'dialog' });
await whole('agent', [builtBy?.result?.result?.verdict]);

// Every set the canvas draws a scrim behind, Dialog among them: one added to the draw's entries is held to the same rule.
const drawnSets = Object.keys(SCRIM_BACKDROPS);
ok(drawnSets.includes('dialog'), `#6744 every set/fixture: Dialog is one (${drawnSets.join(', ')})`);
for (const id of drawnSets) {
  await setUp(`every set, ${id}`);
  const r = await send({ type: 'build-components', def: id }, ['component-result'], 600_000);
  ok(comps('scrim').length === 1 && r?.alsoBuilt?.includes('scrim') && scrimsDrawn(id) > 0, `#6744 every set/${id}: built alone, it brings Scrim and has its scrims (${scrimsDrawn(id)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
