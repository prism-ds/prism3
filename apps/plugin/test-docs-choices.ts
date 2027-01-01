/**
 * DOCS' NONE, ALL OR CHOSEN COMPONENTS, FOR SPECS AND USAGE PANELS, THROUGH THE REAL `main.ts` UNDER THE STRICT HOST (#5410,
 * #5411, #5412, #5416, #4876).
 *
 *   npx tsx apps/plugin/test-docs-choices.ts
 *
 * The panel's messages and the agent's commands (through the dispatcher's own `ROUTES`) are posted to one file, as a person and
 * an agent would, and what is read is what `main.ts` posted and what is on the pages.
 *
 *   1. `none`: a new file keeps no specs. Update file lists none; a draw is refused, for a component and for the file, by the
 *      agent and by the panel, and the words say how to add it. Nothing is drawn or saved.
 *   2. `chosen`: one component picked by an agent is what Update file's Specs step draws, on the panel and for the agent.
 *      With no usage panel in the file the spec takes its place (#5412): `_Doc-block` is built, no usage panel is added, and
 *      a usage panel added later lands on that spot with the spec moved beside it.
 *   3. `all`: every component in the file, one built afterwards included.
 *   4. `none again`: Clean up takes the specs nobody changed and leaves the edited one, with the designer's own layers; back to
 *      Chosen and to All, the picks return, the edited spec is still the same layer, and the removed ones are drawn again.
 *   5. `usage`: the same three choices for usage panels, and None's Clean up, with an edited panel kept.
 *   5c. `outside`: a spec or a usage panel already drawn outside Chosen is kept up to date, and one deleted stays deleted (#5411).
 *   6. `older file`: a record from before the choice, in a file holding a spec, reads as Chosen with that spec's component; opening
 *      writes nothing; the next run settles it, and a spec deleted after that is drawn again.
 *   7. `first run`: All in a file with no template: one run builds it and draws every spec, those of the sets it built too.
 *   8. `together`: the cover, style guides, usage panels and specs in one Update. #5826: before anything is asked for, Set up file
 *      builds none of the parts they are drawn from; that Update builds them.
 *   9. `copy`: a designer's copy of a usage panel and of a spec stays through a redraw and Clean up, tagged with its frame's id
 *      or before it (#5897), and a version is saved before either writes.
 *
 * INDEPENDENCE (docs/34): expected lists, words and counts are literals typed here. The place a spec takes is read off the usage
 * panel drawn there later, not from `panelSpot`.
 *
 * MUTATIONS, each failing by name: `specsRefusal` returning null -> `none: agent, one component`, `chosen: another component`; the
 * template not built (`specTemplate` skipped) -> `chosen: the step draws`; `keeps` reading All as the list -> `all: a set built
 * later`; `specPanelUnedited` answering true -> `none again: the edited spec`; `legacySpecs` left null -> `older file: reads`;
 * `settleSpecs` not saving -> `older file: settled`; Set up file building the cells or `_Doc-block` whatever Docs keeps ->
 * `… set up: no part`; the style-guide run given no `buildCells`, or the update's `templateNow` dropped -> `… everything due`; `tagIsOwn` answering true -> `copy, tagged with an id: …`; `surelyOwn` answering
 * true -> `copy, tagged from before: …`.
 */
import { answerSheets } from './sheet-answer';
import { catalogWith, writtenBy } from './run-builds';
import { parseCommand } from './src/agent-protocol';
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { DOC_PANEL_PRINT, panelPrint, readPanelTag, type PNode } from './src/doc-panel';
import { readSpecTag } from './src/spec-tag';
import { themePlans } from './src/apply-theme';
import { facade } from './src/host-facade';
import { persistInput } from './src/persist-figma';
import { leafForDef } from './src/file-taxonomy';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { defaultTicks, listedTicks, panelSetsOf, specRunOf, stepsOf } from '../studio/src/state/update-file';
import { guidesDrawOptions, guidesRunOf, readSaved, recordAfter, withChoice } from '../studio/src/state/style-guides';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

/* ── the host: the strict shim, a fresh file's one page, and the UI channel ─────────────────────────────────────── */

type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; findAllWithCriteria(c: { types: string[] }): Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown };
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
    // Every layer below the page, as Figma's own search reads it: how a style guide drawn before is found.
    findAllWithCriteria({ types }) { const out: Node[] = []; const walk = (n: Node): void => { if (types.includes(String(n.type))) out.push(n); for (const c of (n.children as Node[] | undefined) ?? []) walk(c); }; for (const c of this.children) walk(c); return out; },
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
// #4892: the variables as a live set (`liveVars`), so one arm can model a file Theme has not run on, then put them back.
const THEME_VARS = [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
const themeVars = new Set(THEME_VARS);
/** Figma refuses to save a named version while this is on (#5897). */
let refuseVersion = false;
const shim = makeShim({
  get refuseVersion() { return refuseVersion; },
  // The sets on the pages themselves, whose parent and place a spec needs (#5412).
  liveSets: true,
  rowGaps: true,
  // The style guides' samples are styled inside an instance of the part.
  instanceLayers: /^_Docs-/,
  liveVars: themeVars,
  // …and every text style the theme makes, which `_Doc-block` takes (`title/…`, `body/…`, `label/…`).
  styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...themePlans(brand).textPlan.map((r) => r.name)])],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
  // The text List.Item sets on the Title it nests (#2456).
  compTexts: { title: { 'title text': 'Title' } },
  page: first, pages: () => pages, liveRoot: true, liveComponents: true, identities: true,
  // #4900: the owner's Mac lists a set's new property on its instances only from the host's next turn (JOB 128).
  propsListedNextTurn: true }) as Record<string, any>;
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
// The style guides' catalog reads the collections too; this file's has none of its own, so its tables are the styles'.
Object.assign(shim.variables, { getLocalVariableCollectionsAsync: empty });
const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-11-02T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

const mainModule = await import('./src/main');
const { ROUTES } = await import('./src/agent-dispatch');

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

/** Every node on the file's pages. */
const onPages = (): Node[] => { const out: Node[] = []; const walk = (n: Node) => { out.push(n); for (const c of (n.children as Node[] | undefined) ?? []) walk(c); }; for (const p of pages) for (const c of p.children) walk(c); return out; };
const setNamed = (name: string): boolean => onPages().some((n) => /^COMPONENT/.test(String(n.type)) && n.name === name);
/** Back to a fresh file: one empty page, no data. The shim keeps its own counters, which no assertion reads. */
const freshFile = (): void => {
  pages.splice(0);
  first.children.splice(0);
  pages.push(first);
  first.parent = root;
  pluginData.clear(); sharedData.clear();
};
const live = (read: (n: unknown) => { state: string; def: string } | null): Record<string, Node> =>
  Object.fromEntries(onPages().flatMap((n) => { const t = read(n); return t?.state === 'live' ? [[t.def, n] as const] : []; }));
const specs = (): Record<string, Node> => live(readSpecTag as never);
const usagePanels = (): Record<string, Node> => live((n) => readPanelTag(n as PNode) as never);
answerSheets(shim.ui);
const names = (o: Record<string, unknown>): string => Object.keys(o).sort().join(',');
const fileRead = async (): Promise<any> => send({ type: 'file-sets-request' }, ['file-sets']);
const build = async (id: string): Promise<void> => { const r = await send({ type: 'build-components', def: id }, ['component-result']); ok(r?.completed === true, `fixture: ${id} is built (${said(r)})`); };
const actions = (mainModule as unknown as { ACTIONS: any }).ACTIONS;
/** An agent's command through the dispatcher's route: its last verdict and what it attached. */
const agent = async (cmd: string, args: Record<string, unknown> = {}): Promise<{ verdict: any; data: any }> => {
  const out: any[] = [], data: any = {};
  await (ROUTES as any)[cmd]({ cmd, args }, actions, { post: (m: unknown) => out.push(m), data: (d: object) => Object.assign(data, d) });
  return { verdict: out.at(-1), data };
};
const record = (): any => JSON.parse(sharedData.get('prism3:prism3:docSettings') ?? 'null');
const groups = async (): Promise<any> => (await agent('update-file')).data?.updateFile?.groups ?? {};
/** Update file's update step over `defs`. */
const update = async (defs: string[]): Promise<any> => { const c = await send({ type: 'update-check-request', defs }, ['update-check']); return send({ type: 'update-sets', defs, previewHash: c?.previewHash, handEdits: 'keep' }, ['component-update-result']); };
/** Update file's Specs step, as the panel posts it. */
const drawDue = async (): Promise<any> => send({ type: 'draw-specs' }, ['component-update-result']);
/** #4882: what each Docs output is in the file; `edits` waits for the second answer, with the hand edits read. */
const state = async (edits = false): Promise<any> => {
  const seq = ++stateSeq, t0 = Date.now(), done = (m: any): boolean => m?.type === 'docs-state' && m.seq === seq && (!edits || !m.state || !!m.state.guides.edited);
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'docs-state-request', seq, ...(edits ? { edits: true } : {}) });
  while (!posted.some(done) && Date.now() - t0 < 60_000) await new Promise((res) => realTimeout(res, 2));
  return posted.find(done) ?? null;
};
let stateSeq = 0;
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
/** Hand-edit a drawn panel: a designer's own note, written into it. */
const editWords = (panel: Node, words: string): void => {
  const note = shim.createText() as Node; (note as { characters?: string }).characters = words; (panel as unknown as { appendChild(c: Node): void }).appendChild(note);
};
const wordsIn = (n: Node, words: string): boolean => (n as { characters?: string }).characters === words || ((n.children as Node[] | undefined) ?? []).some((c) => wordsIn(c, words));

console.log("Docs' None, All or Chosen, for specs and usage panels (#5410, #5411, #5412, #5416)");

/* -- 1. none -- */
freshFile();
{ const r = await send({ type: 'file-setup' }, ['file-setup-result']); ok(r?.ok === true, `fixture: Set up file (${said(r)})`); }
await build('badge');
await build('divider');
{
  const f = await fileRead();
  ok(eq(f?.present, ['badge', 'divider']) && f?.specs === undefined && eq((await groups()).specs, []), `none: a new file's Update file lists no specs, for the panel and an agent (${JSON.stringify({ present: f?.present, panel: f?.specs })})`);
  const one = (await agent('draw-specs', { def: 'badge' })).verdict, all = (await agent('draw-specs')).verdict;
  ok(one?.ok === false && one.lines[0] === "This file doesn't keep specs for badge. Add it with docs-select {\"output\":\"specs\",\"add\":[\"badge\"]}, or in Docs \u203a Specs, then draw specs again.",
    `none: agent, one component: draw-specs is refused, and says how to add it (${one?.summary})`);
  ok(all?.ok === false && all.headline === '\u2717 no specs drawn' && all.summary.startsWith('This file keeps no specs: Docs \u203a Specs is set to None.'), `none: agent, the file: refused too (${all?.summary})`);
  const page = await send({ type: 'draw-specs' }, ['component-update-result']);
  ok(page?.summary === all?.summary, 'none: the panel gets the same answer');
  ok(names(specs()) === '' && !setNamed('_Doc-block') && record()?.specs === undefined, `none: nothing is drawn, built or saved (${JSON.stringify(record())})`);
}

/* -- 2. chosen, and #5412 -- */
{
  const bad = (await agent('docs-select', { output: 'specs', add: ['no-such'] })).verdict;
  ok(bad?.ok === false && /^no component no-such to draw panels for\. Known: /.test(bad.error) && record()?.specs === undefined, `chosen: an unknown component is refused by name, nothing saved (${String(bad?.error).slice(0, 60)})`);
  const v = (await agent('docs-select', { output: 'specs', add: ['badge'] })).verdict;
  ok(eq(v?.settings?.specs, { choice: 'chosen', list: ['badge'] }) && v.settings.panels === false, `chosen: an agent picks Badge (${JSON.stringify(v?.settings)})`);
  const f = await fileRead();
  ok(eq(f?.specs, ['badge']) && eq((await groups()).specs, ['badge']), `chosen: Update file lists Badge's spec, for the panel and an agent (${JSON.stringify(f?.specs)})`);
  const other = (await agent('draw-specs', { def: 'divider' })).verdict;
  ok(other?.ok === false && /^This file doesn't keep specs for divider\. /.test(other.summary), `chosen: another component is refused by name (${other?.summary})`);
  const d = await drawDue();
  // (Its verdict carries notes here: the shim's instances have no layers to write the text on, as in `test-build-completed.ts` 8a.)
  ok(d?.completed === true && names(specs()) === 'badge', `chosen: the step draws Badge's spec, in a file with no usage panels (${said(d)}; ${names(specs())}; ${JSON.stringify(d?.lines).slice(0, 600)})`);
  ok(!setNamed('_Doc-block') && names(usagePanels()) === '' && record()?.panels === false, `chosen: #4488 no template is built for it, and no usage sheet is added (${names(usagePanels())})`);
  const after = await fileRead();
  ok(after?.specs === undefined, 'chosen: with it drawn, Update file lists no specs');
  // `run-builds.ts` tells Updates' random check (Chrome section 6631-any) what this step builds. It has to say what `main.ts` did.
  const says = writtenBy(catalogWith(null), { present: f?.present, panels: false }, [{ type: 'draw-specs' }]).map((x) => x.id);
  ok(!says.length && eq([...(f?.present ?? []), ...says].sort(), [...(after?.present ?? [])].sort()), `chosen: #6631 run-builds.ts says what the step built (${says.join(', ')}; the file held ${f?.present}, and holds ${after?.present})`);
}
const stood = { x: specs().badge?.x, y: specs().badge?.y };

/* -- 3. all -- */
{
  const v = (await agent('docs-select', { output: 'specs', choice: 'all' })).verdict;
  const f = await fileRead();
  ok(eq(v?.settings?.specs, { choice: 'all', list: ['badge'] }) && eq([...(f?.specs ?? [])].sort(), ['divider']), `all: the picks are remembered, and every other component in the file is due (${JSON.stringify(f?.specs)})`);
  await drawDue();
  await build('link');
  const later = (await fileRead())?.specs;
  ok(eq([...(later ?? [])].sort(), ['focus-ring', 'link']), `all: a set built later is due too (${JSON.stringify(later)})`);
  await drawDue();
  ok(names(specs()) === 'badge,divider,focus-ring,link' && (await fileRead())?.specs === undefined, `all: every one is drawn (${names(specs())})`);
}

/* -- 4. none again, and back -- */
{
  const page = pages.find((p) => p.children.includes(specs().badge as Node))!;
  const own = shim.createFrame() as Node; (own as { name?: string }).name = "designer's sketch"; page.appendChild(own);
  const edited = specs().badge, drawn = Object.keys(specs()).length;
  editWords(edited, 'Ask before using this one');
  const early = (await agent('panels-clean', { of: 'specs', confirm: true, previewHash: 'x' })).verdict;
  ok(early?.ok === false && early.error === 'this file keeps specs. Set Docs \u203a Specs to None first' && Object.keys(specs()).length === drawn, `none again: while the file keeps specs, none is removed (${early?.error})`);
  await agent('docs-select', { output: 'specs', choice: 'none' });
  ok(Object.keys(specs()).length === drawn && (await fileRead())?.specs === undefined, 'none again: choosing None removes nothing by itself, and nothing is due');
  const count = await send({ type: 'panels-clean', of: 'specs' }, ['panels-clean-result']), said2 = (await agent('panels-clean', { of: 'specs' })).verdict;
  ok(count?.drawn === drawn && count.removable === drawn - 1 && eq({ ...count }, { ...said2 }), `none again: Clean up counts all but the edited one, for the panel and an agent (${count?.removable} of ${count?.drawn})`);
  const r = await send({ type: 'panels-clean', of: 'specs', confirm: true }, ['panels-clean-result']);
  ok(r?.ok === true && r.removed === drawn - 1 && r.kept === 1 && names(specs()) === 'badge' && specs().badge === edited && wordsIn(edited, 'Ask before using this one'),
    `none again: the edited spec stays, as it was (removed ${r?.removed}, kept ${r?.kept}; ${names(specs())})`);
  ok(onPages().includes(own) && ['badge', 'divider', 'link'].every(setNamed), "none again: the designer's own frame and every set stay");
  const c = (await agent('docs-select', { output: 'specs', choice: 'chosen' })).verdict;
  ok(eq(c?.settings?.specs, { choice: 'chosen', list: ['badge'] }) && (await fileRead())?.specs === undefined, `back to Chosen: the picks return, and the edited spec counts as Badge's (${JSON.stringify(c?.settings?.specs)})`);
  await agent('docs-select', { output: 'specs', choice: 'all' });
  await drawDue();
  ok(['divider', 'link'].every((id) => specs()[id]) && specs().badge === edited && wordsIn(edited, 'Ask before using this one') && onPages().includes(own),
    `back to All: the removed specs are drawn again, and the edited one is the same layer (${names(specs())})`);
}

/* -- 4b. a spec that is behind -- */
{
  // Every spec drawn from an older plan, as after a Prism3 release. (mutations: every drawn spec read as current (`readSpecs`) →
  // `behind: listed`; a behind one drawn over whatever a designer did → `behind: redrawn`)
  const was = specs(), n = Object.keys(was).length;
  for (const p of Object.values(was)) (p as any).setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan');
  ok(eq([...((await fileRead())?.specs ?? [])].sort(), Object.keys(was).sort()), `behind: listed, every spec drawn from an older plan (${names(was)})`);
  await drawDue();
  const now = specs();
  ok(Object.keys(now).length === n && Object.entries(now).every(([id, p]) => p !== was[id]) && (await fileRead())?.specs === undefined, `behind: redrawn, and none is listed after (${names(now)})`);
  ok(onPages().includes(was.badge) && wordsIn(was.badge, 'Ask before using this one') && String(was.badge.name).endsWith(' (edited)') && !onPages().includes(was.link),
    `behind: the edited one is kept beside the new one, named so, and the rest are replaced (${was.badge.name})`);
}

/** A run on a host whose methods in `own` answer in place of its own. */
const on = async <T>(own: Record<string, unknown>, run: () => Promise<T>): Promise<T> => { g.figma = facade(shim, own); try { return await run(); } finally { g.figma = shim; } };
/* -- 5. usage panels -- */
const apart = (a: { x: number; y: number; width: number; height: number }, b: { x: number; y: number; width: number; height: number }): boolean => a.x >= b.x + b.width || b.x >= a.x + a.width || a.y >= b.y + b.height || b.y >= a.y + a.height;
{
  const v = (await agent('docs-select', { output: 'usage-panels', add: ['badge'] })).verdict;
  const f = await fileRead();
  ok(v?.settings?.panels === true && eq(v.settings.usage, { choice: 'chosen', list: ['badge'] }) && eq(v.settings.specs, { choice: 'all', list: ['badge'] }), `usage: Badge is picked, and the specs' choice is untouched (${JSON.stringify(v?.settings)})`);
  ok(eq(f?.unpaneled, ['badge']) && eq((await groups()).panels, ['badge']), `usage: Update file lists Badge's panel alone, for the panel and an agent (${JSON.stringify(f?.unpaneled)})`);
  await update(['badge']);
  const p = usagePanels().badge as { x?: number; y?: number; width?: number } | undefined, s = specs().badge as { x?: number; y?: number };
  ok(names(usagePanels()) === 'badge' && p?.x === stood.x && Number(p?.y) >= Number(stood.y) && onPages().every((n) => n === p as never || n.parent !== (p as any).parent || apart(n as never, p as never)), `#5412 the usage sheets drawn later take the spec's place under the set, on nothing (${p?.x},${p?.y} vs ${stood.x},${stood.y})`);
  ok(s.x === Number(p?.x) + Number(p?.width) + 80 && s.y === p?.y, `#5412 the spec moves beside them (${s.x} vs ${Number(p?.x) + Number(p?.width)} + 80)`);
  await build('avatar');
  await build('tag');
  ok(names(usagePanels()) === 'badge' && !(await fileRead())?.unpaneled?.length, `usage: under Chosen, a set built later gets no panel and none is listed (${names(usagePanels())})`);
  await agent('docs-select', { output: 'usage-panels', choice: 'all' });
  const due = (await fileRead())?.unpaneled ?? [];
  ok(['avatar', 'divider', 'link', 'tag'].every((id) => due.includes(id)) && !due.includes('badge'), `usage: under All every other component is listed (${due.join(', ')})`);
  await update(['divider', 'tag']);
  ok(names(usagePanels()) === 'badge,divider,tag', `usage: and drawn when ticked (${names(usagePanels())})`);
  const edited = usagePanels().tag;
  editWords(edited, 'Our own guidance');
  const none = (await agent('docs-select', { output: 'usage-panels', choice: 'none' })).verdict;
  ok(none?.settings?.panels === false && record()?.panelsAdded === false && names(usagePanels()) === 'badge,divider,tag', `usage: None removes nothing by itself (${JSON.stringify(none?.settings)})`);
  const r = await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
  ok(r?.removed === 2 && r.kept === 1 && usagePanels().tag === edited && wordsIn(edited, 'Our own guidance') && !!specs().badge, `usage: Clean up takes the unchanged two and keeps the edited one, and no spec (${r?.removed}, ${r?.kept}; ${names(usagePanels())})`);
  await agent('docs-select', { output: 'usage-panels', choice: 'chosen' });
  ok(eq((await fileRead())?.unpaneled, ['badge']), 'usage: back to Chosen, Badge is listed again');
  // #6848: Tag's sheet is drawn and Tag is not on the list, so the count the row's words read holds it beside Badge.
  // Counting the chosen alone said no component had a sheet. MUTATION: `withDrawn` dropped in `unpaneledNow` → this arm.
  const counted = (await fileRead())?.panelLeads;
  ok(counted === 2, `#6848 usage count: a sheet drawn outside the Chosen list is counted (${counted} of 2: Badge with none, Tag drawn)`);
  await update(['badge']);
  ok(names(usagePanels()) === 'badge,tag' && usagePanels().tag === edited, `usage: and drawn, with the edited panel still there (${names(usagePanels())})`);
}

/* -- 5a2. a clean-up that fails says so, and never as a count of none (#6015) -- */
{
  // Badge's panel is unchanged and Tag's is edited. Mutations, each failing by name: the catch answering with zero counts and no
  // `uncounted` → `#6015 whole`; `failed` dropped → `#6015 one refused`; the read inside `removeUneditedPanels` not caught
  // → `#6015 one unread`.
  await agent('docs-select', { output: 'usage-panels', choice: 'none' });
  const page = pages.find((p) => p.children.some((c) => (c as { name?: string }).name === (usagePanels().badge as { name?: string }).name))!;
  const search = (page as any).findAllWithCriteria, own = Object.prototype.hasOwnProperty.call(page, 'findAllWithCriteria');
  const failing = async (confirm: boolean): Promise<any> => {
    (page as any).findAllWithCriteria = () => { throw new Error('the page could not be read'); };
    const got = await send({ type: 'panels-clean', confirm }, ['panels-clean-result']);
    if (own) (page as any).findAllWithCriteria = search; else delete (page as any).findAllWithCriteria;
    return got;
  };
  const whole = await failing(true), counting = await failing(false);
  ok(whole?.ok === false && whole.applied === true && whole.uncounted === true && whole.removed === 0 && /could not be read/.test(whole.error) && names(usagePanels()) === 'badge,tag',
    `#6015 whole: a removal that fails says why, and that its counts are no reading (${JSON.stringify(whole)})`);
  ok(counting?.ok === false && counting.applied === false && counting.uncounted === true && /could not be read/.test(counting.error), `#6015 count: so does a count (${JSON.stringify(counting)})`);
  const badge = usagePanels().badge as any, realRemove = badge.remove;
  badge.remove = () => { throw new Error('in remove: refused'); };
  const one = await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
  badge.remove = realRemove;
  ok(one?.ok === false && one.removed === 0 && one.failed === 1 && one.removable === 1 && !one.uncounted && /refused/.test(one.error), `#6015 one refused: a panel Figma won't remove is counted and still listed (${JSON.stringify(one)})`);
  // Badge's panel can be read as the clean-up counts, before and after, and not as it removes: the removal goes on past it, to
  // Tag's edited one, and says why it stayed.
  let prints = 0;
  const readKey = badge.getSharedPluginData;
  badge.getSharedPluginData = (ns: string, k: string) => { if (k === DOC_PANEL_PRINT && ++prints === 2) throw new Error('its record could not be read'); return readKey.call(badge, ns, k); };
  const unread = await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
  badge.getSharedPluginData = readKey;
  ok(unread?.ok === false && unread.removed === 0 && unread.failed === 1 && unread.removable === 1 && unread.kept === 1 && /its record could not be read/.test(unread.error) && names(usagePanels()) === 'badge,tag',
    `#6015 one unread: a panel that can't be read as it is removed is counted as not removed, and the removal goes on (${JSON.stringify(unread)})`);
  // "Turn off updates" asked while a write runs: refused, and answered, since the Queue waits for the answer.
  const run = send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
  const at = posted.length;
  (shim.ui as unknown as { onmessage: (m: unknown) => void }).onmessage({ type: 'updates-off', def: 'badge', off: true });
  await run;   // the refusal; the clean-up answers, then lets go of the file
  while (!posted.some((m: any) => m?.type === 'panels-clean-result')) await new Promise((res) => realTimeout(res, 5));
  await new Promise((res) => realTimeout(res, 20));
  const said6015 = posted.slice(at).filter((m: any) => m?.type === 'refused' || m?.type === 'updates-off') as any[];
  ok(eq(said6015.map((m: any) => m.type), ['refused', 'updates-off']) && said6015[1].ok === false && said6015[1].error === 'Clean up is already running. Try again when it finishes',
    `#6015 updates off: refused behind a write, it still answers with why (${JSON.stringify(said6015)})`);
  await agent('docs-select', { output: 'usage-panels', choice: 'chosen' });
  await update(['badge']);
  ok(names(usagePanels()) === 'badge,tag', `fixture: Badge's panel is drawn again (${names(usagePanels())})`);
  // Badge's panel goes, then Tag's can't be read as the clean-up counts what is left. (mutation: the catch in `panelsClean`
  // sending 0 removed → `#6015 removed, then unread`)
  await agent('docs-select', { output: 'usage-panels', choice: 'none' });
  const left = usagePanels().tag as any, readLeft = left.getSharedPluginData;
  let reads = 0;   // Tag's, once Badge's is gone: the removal's own, then the count's
  left.getSharedPluginData = (ns: string, k: string) => { if (k === DOC_PANEL_PRINT && !usagePanels().badge && ++reads === 2) throw new Error('its record could not be read'); return readLeft.call(left, ns, k); };
  const after = await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
  left.getSharedPluginData = readLeft;
  ok(after?.ok === false && after.uncounted === true && after.removed === 1 && after.kept === 1 && !after.failed && /its record could not be read/.test(after.error) && names(usagePanels()) === 'tag',
    `#6015 removed, then unread: a count that fails after a removal still says how many went (${JSON.stringify(after)})`);
  await agent('docs-select', { output: 'usage-panels', choice: 'chosen' });
  await update(['badge']);
  ok(names(usagePanels()) === 'badge,tag', `fixture: and again (${names(usagePanels())})`);
}

/* -- 5a3. canvas labels Figma refused (#6016) -- */
{
  // Mutations, each failing by name: `refused` left off `furnishSet`'s catch → `#6016 build`; `markUndrawn` not called after a
  // build → `#6016 build, still due`; not called after an update → `#6016 update, still due`; the `labels` reason dropped from `dueOf` → both.
  // The labels are instances put on the set's own parent, which refuses them.
  const set = shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }).find((n: any) => n.name === 'badge') as any, home = set.parent, put = home.appendChild;
  const labelsOf = (): number => onPages().filter((n: any) => n.type === 'INSTANCE' && /"def":"badge"/.test(n.getSharedPluginData?.('prism3', 'furniture') ?? '')).length;
  const refuse = (on: boolean): void => { home.appendChild = on ? (c: Node) => { if (c.type === 'INSTANCE') throw new Error('in appendChild: refused'); return put.call(home, c); } : put; };
  const drawn = labelsOf();
  refuse(true);
  const b = await send({ type: 'build-components', def: 'badge' }, ['component-result']);
  ok(drawn > 0 && b?.ok === false && b.completed === true && String(b.headline).startsWith('⚠') && (b.causes ?? []).some((c: any) => c.subject === 'badge' && /Figma refused the write/.test(c.reasons.join())),
    `#6016 build: a set built with its labels refused is a warning that says why (${drawn} labels before; ${said(b)}, ${JSON.stringify(b?.causes)})`);
  const due1 = (await fileRead())?.due?.badge;
  ok(eq(due1, { state: 'due', reason: 'labels' }), `#6016 build, still due: Update file lists the set again (${JSON.stringify(due1)})`);
  const u1 = await update(['badge']);
  const due2 = (await fileRead())?.due?.badge;
  ok(u1?.ok === false && eq(due2, { state: 'due', reason: 'labels' }), `#6016 update, still due: an update whose labels are refused leaves it due too (${said(u1)}, ${JSON.stringify(due2)})`);
  refuse(false);
  const u2 = await update(['badge']);
  const due3 = (await fileRead())?.due?.badge;
  ok(u2?.ok === true && labelsOf() === drawn && due3?.state === 'current', `#6016 repaired: the next update draws them and the set is current (${said(u2)}, ${labelsOf()} labels, ${JSON.stringify(due3)})`);
}

/* -- 5b. a panel that has not heard the last change saves something else (#5799 review, the same fault here) -- */
{
  // Another panel opened while nothing was kept, or while panels were added, and then changes the cover: its save names no
  // choice. The file's stay. (mutations: `saveDocSettings` taking a stale "added" over None → `stale save: usage panels`;
  // `keepChoices` keeping nothing → `stale save: specs`)
  await agent('docs-select', { output: 'usage-panels', choice: 'none' });
  const was = record();
  const r = await send({ type: 'doc-settings-save', settings: { panels: true, cover: false, styleGuide: null } }, ['doc-settings']);
  ok(record()?.panelsAdded === false && r?.settings?.panels === false && eq(record()?.usage, was.usage), `stale save: usage panels set to None stay so (${JSON.stringify(record())})`);
  ok(eq(record()?.specs, { choice: 'all', list: ['badge'] }) && record()?.cover === false, `stale save: specs keep the file's choice, and the save's own change is kept (${JSON.stringify(record()?.specs)})`);
  // #5817: and the style guides'. The file's own None is another panel's; this one still holds the Chosen it opened with. (mutations:
  // `keepChoices` taking a save's null over the file's → `cover`; the save's record whole → `an option`; `guidesDrawn` not read → `a run`)
  const mine = { tables: null, view: null, opt: { valueFormat: 'hex', rem: true }, added: [], choice: 'none', list: ['a', 'b'] };
  const guide = (): any => record()?.styleGuide, post = async (settings: object): Promise<any> => send({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null, ...settings } }, ['doc-settings']);
  await post({ styleGuide: mine });
  const c = await post({ cover: true });
  ok(eq(guide(), mine) && eq(c?.settings?.styleGuide, mine), `stale save: the cover: style guides set to None stay so (${JSON.stringify(guide())})`);
  await post({ styleGuide: { tables: ['a'], opt: { valueFormat: 'hsl' } } });
  ok(guide().choice === 'none' && eq(guide().list, ['a', 'b']) && eq(guide().opt, { valueFormat: 'hsl', rem: true }) && eq(guide().tables, ['a']), `stale save: an option: it is kept, with the file's other options and its choice (${JSON.stringify(guide())})`);
  await post({ styleGuide: { ...mine, choice: 'chosen', added: ['a', 'b', 'c'], list: ['a', 'b', 'c'] } });
  await post({ styleGuide: { ...mine, added: [] }, guidesDrawn: ['a'] });
  ok(guide().choice === 'chosen' && eq(guide().added, ['b', 'c']) && eq(guide().list, ['a', 'b', 'c']), `stale save: a run: the file's queue loses the table it drew, and nothing else changes (${JSON.stringify(guide())})`);
  // #5948: B added `b`; A, opened before that, knew only `a`, and adds `c`. Both stay chosen and queued, and B's stays ticked.
  // (mutations: `guidesOver` not read → `an add keeps`; the add sent as a whole list → `an add narrows`; the ticks left as sent →
  // `an add ticks`; the file's None or All not read → `an add over None`, `an add over All`)
  const file = async (over: object): Promise<void> => { await post({ styleGuide: { ...mine, choice: 'chosen', added: ['b'], list: ['a', 'b'], tables: ['a', 'b'], ...over } }); };
  const adds = (over: { added: string[]; list: string[] }, sent: object) => post({ styleGuide: { choice: 'chosen', ...sent }, guidesOver: over });
  await file({});
  const kept = await adds({ added: [], list: ['a'] }, { tables: ['a', 'c'], added: ['a', 'c'], list: ['a', 'c'] });
  ok(eq(guide().added, ['b', 'a', 'c']) && eq(guide().list, ['b', 'a', 'c']) && guide().choice === 'chosen' && eq(kept?.settings?.styleGuide, guide()), `stale save: an add keeps the table another panel added, chosen and queued (${JSON.stringify(guide())})`);
  ok(eq(guide().tables, ['a', 'c', 'b']), `stale save: an add ticks the other panel's table too, so the next add keeps it (${JSON.stringify(guide().tables)})`);
  await adds({ added: ['b', 'a', 'c'], list: ['b', 'a', 'c'] }, { tables: ['a'], added: ['a'], list: ['a'] });
  ok(eq(guide().added, ['a']) && eq(guide().list, ['a']) && eq(guide().tables, ['a']), `stale save: an add narrows the queue and the list this panel knew, as before (${JSON.stringify(guide())})`);
  await file({ choice: 'none', added: [] });
  await adds({ added: [], list: ['a', 'b'] }, { tables: ['c'], added: ['c'], list: ['a', 'b', 'c'] });
  ok(guide().choice === 'chosen' && eq(guide().list, ['c']) && eq(guide().added, ['c']), `stale save: an add over None, set in another panel, keeps the tables added and no other (${JSON.stringify(guide())})`);
  await file({ choice: 'all', added: ['b'] });
  await adds({ added: [], list: ['a'] }, { tables: ['c'], added: ['c'], list: ['a', 'c'] });
  ok(guide().choice === 'all' && eq(guide().added, ['b', 'c']) && eq(guide().list, ['a', 'b']), `stale save: an add over All, set in another panel, leaves the file on All (${JSON.stringify(guide())})`);
  // #4882: a sheet picked in Docs queues nothing, so the file reads what the list gained off the list. A panel that knew only
  // `a` picks `c`, then unpicks `a`; `b`, picked in another panel, stays both times. (mutation: the gained keys not read off
  // the list → `a pick adds`)
  await file({ added: [] });
  await adds({ added: [], list: ['a'] }, { added: [], list: ['a', 'c'] });
  ok(eq(guide().list, ['a', 'b', 'c']) && eq(guide().added, []), `stale save: a pick adds its table and keeps another panel's, queueing nothing (${JSON.stringify(guide())})`);
  await file({ added: [] });
  await adds({ added: [], list: ['a'] }, { added: [], list: [] });
  ok(eq(guide().list, ['b']) && guide().choice === 'chosen', `stale save: a pick removes only what this panel unpicked (${JSON.stringify(guide())})`);
  const add = (await agent('panels-add')).verdict;
  ok(add?.settings?.panels === true && add.settings.usage?.choice === 'all', `stale save: an add brings usage panels back (${JSON.stringify(add?.settings?.usage)})`);
}

/* -- 5c. drawings outside Chosen stay up to date (#5411, owner decision 2026-12-22, A) -- */
{
  // Specs, then usage panels: every component drawn under All, then narrowed to Badge. One outside the list that falls behind is
  // listed and drawn again; one deleted is not; under None nothing is. (mutations: `withDrawn` answering the list alone →
  // `outside: specs behind` and `outside: usage panel behind`; the update's own census dropped (`updateTargets`) → `outside:
  // usage panel drawn again`; the ledger read without the drawn panels → `outside: usage panel behind`; a deleted one counted as
  // drawn → `outside: a deleted`)
  const old = (n: Node, key: string): void => (n as any).setSharedPluginData('prism3', key, 'an-older-plan');
  await agent('docs-select', { output: 'usage-panels', choice: 'none' });
  await agent('docs-select', { output: 'specs', choice: 'all' });
  await drawDue();
  await agent('docs-select', { output: 'specs', choice: 'none' });
  await agent('docs-select', { output: 'specs', add: ['badge'] });
  const f0 = await fileRead(), before = specs();
  ok(['badge', 'divider', 'link', 'tag'].every((id) => before[id]) && f0?.specs === undefined, `outside: narrowing to Badge leaves every spec, and none is due (${names(before)}; ${JSON.stringify(f0?.specs)})`);
  old(before.divider, 'specPanelPlan');
  (before.tag as any).remove();
  const f1 = await fileRead();
  ok(eq(f1?.specs, ['divider']) && eq((await groups()).specs, ['divider']), `outside: specs behind: Divider's is listed, for the panel and an agent, and Tag's, deleted, is not (${JSON.stringify(f1?.specs)})`);
  await drawDue();
  ok(!!specs().divider && specs().divider !== before.divider && specs().link === before.link && !specs().tag && (await fileRead())?.specs === undefined, `outside: specs drawn again: Divider's alone (${names(specs())})`);
  old(specs().link, 'specPanelPlan');
  await agent('docs-select', { output: 'specs', choice: 'none' });
  ok((await fileRead())?.specs === undefined, 'outside: specs under None: one that is behind is not listed');

  await agent('docs-select', { output: 'usage-panels', choice: 'all' });
  await update(['divider', 'link', 'tag']);
  await agent('docs-select', { output: 'usage-panels', choice: 'none' });
  await agent('docs-select', { output: 'usage-panels', add: ['badge'] });
  const panels = usagePanels(), due = async (): Promise<string[]> => { const d = (await fileRead())?.due ?? {}; return Object.keys(d).filter((id) => d[id].reason === 'panel').sort(); };
  ok(['badge', 'divider', 'link', 'tag'].every((id) => panels[id]) && eq(await due(), []), `outside: narrowing to Badge leaves every usage panel, and none is due (${names(panels)}; ${JSON.stringify(await due())})`);
  // An older Prism3 drew Divider's and Tag's panels, as the file's own record of them says; then Tag's was deleted.
  const key = 'prism3:prism3:asBuilt', ledger = JSON.parse(sharedData.get(key)!), had = JSON.stringify(ledger);
  const aged = (o: any): void => { for (const [k, v] of Object.entries(o ?? {})) if (v && typeof v === 'object') { if ((k === 'divider' || k === 'tag') && 'panel' in v) (v as any).panel = 1; else aged(v); } };
  aged(ledger);
  ok(JSON.stringify(ledger) !== had, 'fixture: outside: the record names both usage panels');
  sharedData.set(key, JSON.stringify(ledger));
  old(panels.divider, 'docPanelPlan');
  (panels.tag as any).remove();
  const listed = await due();
  // The Updates button's own count reads the same. (mutation: `withDrawn` taken out of `fileDue` → this)
  const live = (await send({ type: 'due-request', seq: 1, input: undefined }, ['file-due']))?.due ?? {}, counted = Object.keys(live).filter((id) => live[id].reason === 'panel');
  ok(eq(counted, ['divider']), `outside: usage panel counted: the button counts Divider's too (${JSON.stringify(counted)})`);
  ok(eq(listed, ['divider']), `outside: usage panel behind: Divider is due for its panel, and Tag, whose panel was deleted, is not (${JSON.stringify(listed)})`);
  const u = await update(['divider', 'tag']), now = usagePanels();
  ok(!!now.divider && now.divider !== panels.divider && now.link === panels.link && !now.tag && eq(await due(), []), `outside: usage panel drawn again: Divider's, and a deleted one stays deleted (${names(now)}; ${said(u)})`);
  // A release: Divider's entry names an older engine, and the next write records it again. The record of its panel stays (`recordSets`).
  const entry = (): any => { let hit: any; const walk = (o: any): void => { for (const [k, v] of Object.entries(o ?? {})) if (v && typeof v === 'object') { if (k === 'divider' && 'engine' in v) hit = v; else walk(v); } }; const all = JSON.parse(sharedData.get(key)!); walk(all); return { all, hit }; };
  const e = entry(), was = e.hit.panel; e.hit.engine = '0.0.1'; sharedData.set(key, JSON.stringify(e.all));
  // The file is read as it opens, and only what a read has printed is recorded again (#5879).
  await due();
  await build('spinner');
  const settled = await due(), after = entry().hit;
  ok(after.engine !== '0.0.1' && was !== undefined && after.panel === was && eq(settled, []), `outside: recorded again: a release leaves Divider's usage panel up to date (${JSON.stringify({ engine: after.engine, was, panel: after.panel })})`);
  // #5918: A DEFINITION WHOSE WORDS MOVED, as another build leaves it: another build and definition, the same plan. Link's
  // panel showed other words, or its entry doesn't say which; Badge's and Divider's showed today's. (mutations: `dueOf` without
  // `wordsMoved` → `words: other words`, `words: none recorded`; `quietOf` without its empty `text` → `words: none recorded,
  // after a write`; `panelFormatOf` recording no `text` → `words: recorded`; a moved definition always due → `words: … alone`)
  const sets = (): any => JSON.parse(sharedData.get(key)!).sets, all5918 = async (): Promise<Record<string, any>> => { const d = (await fileRead())?.due ?? {}; return Object.fromEntries(['badge', 'divider', 'link'].filter((id) => d[id]?.state !== 'current').map((id) => [id, d[id]])); };
  const text = sets().link.text;
  ok(typeof text === 'string' && text !== '' && text !== sets().badge.text, `words: recorded: each entry names the words its usage panel shows (${text}, ${sets().badge.text})`);
  for (const [label, edit] of [['other words', (x: any) => { x.text = 'another'; }], ['none recorded', (x: any) => { delete x.text; }]] as const) {
    const o = JSON.parse(sharedData.get(key)!);
    for (const id of ['badge', 'divider', 'link']) Object.assign(o.sets[id], { build: 'another', def: 'f'.repeat(16) });
    edit(o.sets.link);
    sharedData.set(key, JSON.stringify(o));
    const only = { link: { state: 'due', reason: 'panel' } }, open = await all5918();
    ok(eq(open, only), `words: ${label}: Link alone is due, for its usage panel (${JSON.stringify(open)})`);
    await build('spinner');
    const later = await all5918();
    ok(sets().link.build !== 'another' && eq(later, only), `words: ${label}, after a write: Link is recorded under this build and still due (${sets().link.build}, ${JSON.stringify(later)})`);
    const run5918 = await update(['link']), done = await all5918();
    ok(eq(done, {}) && sets().link.text === text, `words: ${label}, updated: none is due (${JSON.stringify(done)}; ${said(run5918)})`);
  }
  // A component deleted and built again: its old panel, edited so the build leaves it, stands for no set, so an update draws no
  // new one. (mutation: the update's census counting every live panel → this)
  const edited = usagePanels().divider;
  editWords(edited, 'Our divider rules');
  (onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'divider') as any).remove();
  await build('divider');
  const made = await update(['divider']), left = onPages().filter((n) => readPanelTag(n as PNode)?.def === 'divider');
  ok(left.length === 1 && left[0] === edited && wordsIn(edited, 'Our divider rules'), `outside: built again: no new usage panel, and the edited one stays (${left.length}; ${said(made)})`);
}

/* -- 6. a file set up by an older version -- */
{
  const key = 'prism3:prism3:docSettings', old = JSON.stringify({ panels: true, cover: true, styleGuide: null, panelsAdded: true });
  for (const id of ['divider', 'link', 'tag']) (specs()[id] as { remove?: () => void } | undefined)?.remove?.();
  const kept = names(specs());
  sharedData.set(key, old);
  posted.length = 0;
  const f = await fileRead();
  const told = posted.filter((m) => m?.type === 'doc-settings').at(-1)?.settings;
  ok(told?.specs?.choice === 'chosen' && [...told.specs.list].sort().join(',') === kept && kept.includes('badge'), `older file: reads as Chosen, with the specs it holds (${JSON.stringify(told?.specs)}; drawn ${kept})`);
  ok(told?.panels === true && f?.unpaneled?.length > 0 && f?.specs === undefined, `older file: its usage panels are still for every component, and it gains no spec (${JSON.stringify({ specs: f?.specs, unpaneled: f?.unpaneled })})`);
  ok(sharedData.get(key) === old, 'older file: opening it writes nothing');
  const other = (await agent('panels-add')).verdict;
  ok(record()?.specs === undefined && eq(other?.settings?.specs, told?.specs), `older file: a save of something else decides nothing about its specs, and Docs still shows them (${JSON.stringify(record()?.specs)}, ${JSON.stringify(other?.settings?.specs)})`);
  // An update of the sets settles it too, with no spec to draw. (mutation: `settleSpecs` dropped from `updateComponents`)
  await update(['badge']);
  ok(record()?.specs?.choice === 'chosen' && record().specs.list.includes('badge'), `older file: an update saves its specs as chosen (${JSON.stringify(record()?.specs)})`);
  sharedData.set(key, old);
  await fileRead();
  await drawDue();
  ok(record()?.specs?.choice === 'chosen' && record().specs.list.includes('badge') && record().panelsAdded === true && names(specs()) === kept, `older file: settled by its next run, with nothing drawn or lost (${JSON.stringify(record()?.specs)})`);
  (specs().badge as { remove?: () => void }).remove?.();
  ok(eq((await fileRead())?.specs, ['badge']), 'older file: a spec deleted after that is listed');
  const seen = (await agent('update-file')).data?.updateFile, applied = (await agent('update-file', { confirm: true, previewHash: seen?.previewHash })).verdict;
  ok(!!specs().badge, `older file: and an agent's Update file draws it again (${names(specs())}; ${said(applied)})`);
}

/* -- 7. All components, in a new file's first run -- */
{
  // A specs sheet adds no set to the file. (mutation: `buildComponents` called from `drawSpecs` → `first run: nothing is left`)
  freshFile();
  await send({ type: 'file-setup' }, ['file-setup-result']);
  await build('badge');
  await build('divider');
  await agent('docs-select', { output: 'specs', choice: 'all' });
  ok(eq((await fileRead())?.specs, ['badge', 'divider']) && !setNamed('_Doc-block'), 'first run: Badge and Divider are listed, with no template in the file');
  await drawDue();
  ok(names(specs()) === 'badge,divider' && (await fileRead())?.specs === undefined, `first run: nothing is left to draw after it (${names(specs())})`);
  // One component taken out under All leaves every other chosen, those not in the file yet included. (mutation: `withPicked`
  // starting from an empty list under All → `All less one`)
  const less = (await agent('docs-select', { output: 'specs', remove: ['badge'] })).verdict?.settings?.specs;
  ok(less?.choice === 'chosen' && !less.list.includes('badge') && ['avatar', 'divider', 'focus-ring', 'link', 'tag'].every((id) => less.list.includes(id)), `All less one: every other component stays chosen (${less?.list?.length} of them)`);
  // A spec Figma refuses: the command's last answer says it wasn't drawn. (mutation: the update's own verdict posted last
  // whatever the specs did → `not drawn: …`)
  (specs().divider as any).remove();
  const seen = (await agent('update-file')).data?.updateFile, v = await on({ createFrame: () => { throw new Error('in createFrame: refused'); } }, async () => (await agent('update-file', { confirm: true, previewHash: seen?.previewHash })).verdict);
  ok(eq(seen?.groups?.specs, ['divider']) && v?.ok === false && !specs().divider && /No specs sheet for divider: Figma refused the write/.test(String(v?.summary)), `not drawn: an agent's Update file ends on the spec it couldn't draw (${said(v)})`);
}

/* -- 7b. a spec draw Figma refuses partway (#5821) -- */
{
  // Badge's spec is behind, and one frame after another is refused while it is drawn again: early, halfway and later. Every page then holds exactly the layers it held, the earlier spec included, and the run
  // names the refusal. (mutations: `drawSheet`'s catch removing nothing → every `refused:` check; the replaced spec removed
  // before the new one is tagged → `refused: as it is tagged`)
  freshFile();
  await send({ type: 'file-setup' }, ['file-setup-result']);
  for (const id of ['focus-ring', 'tag', 'list-item', 'badge', 'divider']) await build(id);
  await agent('docs-select', { output: 'specs', add: ['badge'] });
  await drawDue();
  const was = specs().badge as any, ids = (): string => onPages().map((n) => n.id).join(' '), behind = (): void => was.setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan');
  behind();
  const before = ids();
  /** Draw it with the host refusing frame number `at` (0: none), and how many frames were asked for. */
  const refusing = async (at: number): Promise<{ r: any; n: number }> => {
    let n = 0;
    // The host's own methods are read-only, as Figma's are, so the plugin is handed a stand-in for it.
    g.figma = facade(shim, { createFrame: () => { if (++n === at) throw new Error('in createFrame: refused'); return shim.createFrame(); } });
    try { return { r: await drawDue(), n }; } finally { g.figma = shim; }
  };
  const FRAMES = 12;
  for (const at of [1, 2, FRAMES / 2, FRAMES]) {
    const { r } = await refusing(at);
    ok(/Figma refused the write \(.*in createFrame: refused/.test(String(r?.summary)) && ids() === before && specs().badge === was, `refused: at frame ${at}, every page is as it was (${said(r)}; ${onPages().filter((n) => !before.split(' ').includes(String(n.id))).map((n) => n.name).slice(0, 4).join(', ') || 'nothing left'})`);
  }
  {
    // The tag is written before the spec it replaces goes.
    let tagged = 0;
    const refuse = (key: string): void => { tagged = 0; g.figma = facade(shim, { createFrame: () => {
      const f = shim.createFrame(), set = f.setSharedPluginData.bind(f);
      f.setSharedPluginData = (ns: string, k: string, v: string) => { if (k === key) { tagged++; throw new Error('in setSharedPluginData: refused'); } set(ns, k, v); };
      return f;
    } }); };
    refuse('specPanel');
    let r: any; try { r = await drawDue(); } finally { g.figma = shim; }
    ok(tagged === 1 && ids() === before && specs().badge === was, `refused: as it is tagged, every page is as it was (${said(r)}; ${names(specs())})`);
    // And what it was drawn from last of all: the new one stands, and is still due.
    refuse('specPanelPlan');
    try { r = await drawDue(); } finally { g.figma = shim; }
    ok(tagged === 1 && specs().badge !== was && names(specs()) === 'badge' && eq((await fileRead())?.specs, ['badge']) && String(r?.summary).includes('The new specs sheet for badge is drawn, but Figma refused the last step. Run Update file again'), `refused: at the last write, one sheet stands, still due, and the run says so (${said(r)}; ${names(specs())})`);
  }
  const { r, n } = await refusing(0);
  ok(n > FRAMES && (r?.ok || r?.completed) && specs().badge !== was && !onPages().includes(was) && (await fileRead())?.specs === undefined, `refused: the next run draws it, and nothing is due after (${said(r)}; ${n} frames)`);
}

/* -- 7c. the parts only Docs uses, the first time they are needed (#5826 and its review) -- */
{
  const setup = async (): Promise<any> => send({ type: 'file-setup' }, ['file-setup-result']), ids = (): string => onPages().map((n) => n.id).join(' ');
  /** `run` on a host with `own` in place of its methods: the host's own are read-only, as Figma's are. */
  freshFile();
  // SETUP STOPPED once its pages are made. (mutation: `isSetUp` reading the pages alone → `setup stopped`)
  const bad = await on({ createComponent: () => { throw new Error('in createComponent: refused'); } }, setup);
  const half = await fileRead();
  ok(bad?.ok === false && pages.some((p) => p.name === '\u21b3 Primitive tokens') && half?.setUp === false, `setup stopped: with the pages made and nothing else, the file is not set up (${said(bad)}; ${half?.setUp})`);
  await setup();
  ok((await fileRead())?.setUp === true, 'setup stopped: run again, it is');

  // THE FIRST USAGE PANELS, with Tag.Group beside Tag: the sheets go under the sets, and no set is moved for them.
  // (mutation: `docPanelDue` answering 0 for a set with none → `first panels: the check` and `… one run`)
  persistInput(root as never, brand);
  const SETS = ['badge', 'divider', 'tag', 'tag-group'];
  for (const id of ['focus-ring', 'list-item', ...SETS]) await build(id);
  await update(SETS); await update(SETS);
  /** Where the update's check would move Tag.Group, or null: its whole answer, which the panel's own message leaves out. */
  const beside = async (): Promise<any> => { const d: any = {}; await actions.updateComponents(SETS, null, undefined, undefined, { post: () => undefined, data: (x: object) => Object.assign(d, x) }); return d.update?.sets?.find((x: any) => x.set === 'tag-group')?.setMove ?? null; };
  const still = await beside();
  await agent('docs-select', { output: 'usage-panels', choice: 'all' });
  const check = await agent('update-file'), before = ids();
  ok(!setNamed('_Doc-block') && check.verdict?.headline !== '\u2713 all sets up to date' && check.data?.updateFile?.sets?.filter((x: any) => SETS.includes(x.def)).every((x: any) => !x.upToDate), `first panels: the check says each set changes (${said(check.verdict)})`);
  const planned = await beside();
  ok(still === null && planned === null, `first panels: room: the check moves no set to make room for Tag's sheets (${JSON.stringify(still)}, then ${JSON.stringify(planned)})`);
  const refused = await on({ saveVersionHistoryAsync: async () => { throw new Error('refused'); } }, () => update(SETS));
  ok(refused?.ok === false && ids() === before, `first panels: refused a version, the update writes nothing (${said(refused)})`);
  const saved: boolean[] = [];
  const first = await on({ saveVersionHistoryAsync: async (...a: unknown[]) => { saved.push(names(usagePanels()) !== ''); return shim.saveVersionHistoryAsync(...a); } }, () => update(SETS));
  ok(eq(saved, [false]) && !/already up to date/.test(String(first?.headline)) && first?.completed === true, `first panels: one version, saved before anything is drawn, and the run says what it drew (${JSON.stringify(saved)}; ${said(first)})`);
  ok(!setNamed('_Doc-block') && names(usagePanels()) === 'badge,divider,tag' && !(await fileRead())?.unpaneled?.some((id: string) => SETS.includes(id)), `first panels: one run draws every one, Tag's being Tag.Group's too, with no template (${names(usagePanels())})`);

  // UPDATES OFF on every set, in a file with no template: the update leaves them, and builds and draws nothing. (mutation: `settle`
  // drawing beside a set that is off → `updates off`)
  freshFile();
  await setup();
  persistInput(root as never, brand);
  const OFF = ['badge', 'divider', 'tag'];
  for (const id of ['focus-ring', 'list-item', ...OFF]) await build(id);
  await update(OFF); await update(OFF);
  for (const id of OFF) await agent('updates-off', { def: id, off: true });
  await agent('docs-select', { output: 'usage-panels', choice: 'all' });
  const was = ids(), versions: unknown[] = [];
  const left = await on({ saveVersionHistoryAsync: async (...a: unknown[]) => { versions.push(a); return shim.saveVersionHistoryAsync(...a); } }, () => update(OFF));
  ok(ids() === was && !setNamed('_Doc-block') && names(usagePanels()) === '' && !versions.length, `updates off: the update leaves every layer as it was, with no template, no panel and no version (${said(left)}; ${names(usagePanels()) || 'no panels'}; ${versions.length} versions)`);
  for (const id of OFF) await agent('updates-off', { def: id, off: false });
  await update(OFF);
  ok(names(usagePanels()) === 'badge,divider,tag', `updates off: turned back on, the next update draws them (${names(usagePanels())})`);

  // SET UP FILE BUILDS NO `_Doc-block`, whatever Docs keeps (#4488). (mutation: `ensureDocBlock` called again → this)
  freshFile();
  await setup();
  for (const id of ['focus-ring', 'list-item', 'badge', 'divider', 'tag']) await build(id);
  await agent('docs-select', { output: 'specs', add: ['badge'] });
  await setup();
  ok(!setNamed('_Doc-block'), 'setup, specs kept: Set up file builds no _Doc-block');
}

/* -- 8. the cover, style guides, usage panels and specs in one Update, by a person and by an agent -- */
/**
 * Each driver, on a new file and on one an older version set up: with everything due, one run draws all four and leaves nothing
 * listed; with nothing due, a run draws nothing; and a designer's edits to each of the four, and a frame of their own, are the
 * same layers after both. A person's run is the panel's steps in the panel's order (`stepsOf`); an agent's is `update-file`.
 * EXPECTED typed here. MUTATIONS, each failing by name: `docsBase` or `settleSpecs` sending the cover it last read →
 * `together: specs saved`; the agent's confirm skipping the cover with no set due → `agent, … everything due`; `stepsOf` with
 * no `specs` or no `cover` → `person, … steps`.
 */
{
  const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), (id) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; });
  const GUIDES = ['typography|text-styles|', 'shadow|effect-styles|shadow'];
  const cat = async (): Promise<any> => (await send({ type: 'style-guide-catalog-request' }, ['style-guide-catalog'])).catalog;
  const guides = (): Record<string, Node> => Object.fromEntries(pages.flatMap((p) => p.findAllWithCriteria({ types: ['FRAME'] })).flatMap((n: any) => { const k = n.getSharedPluginData('prism3', 'prism3-style-guide'); return k ? [[k, n] as const] : []; }));
  const covers = (): Node[] => pages.find((p) => p.name === 'Cover')?.children.filter((n) => n.name === 'Cover') ?? [];
  const save = async (settings: object): Promise<any> => send({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null, ...settings } }, ['doc-settings']);
  /** Update file as the panel lists it and opens it. */
  const listed = async (): Promise<{ f: any; steps: string[]; rows: any }> => {
    const f = { ...await fileRead(), error: null }, c = await cat(), rec = readSaved(record()?.styleGuide), run = [...guidesRunOf(c, rec)];
    // #4882: Docs' own state, asked at every moment this section reads the rows, owes exactly what they list. (mutations: a row's
    // owed read from another rule → `… state owes what is listed`)
    const s = (await state()).state, owes = (o: any): string[] => [...o.toDraw, ...o.stale.map((x: any) => x.id)].sort();
    const panelDue = Object.keys(f.due ?? {}).filter((id) => f.due[id].reason === 'panel');
    ok(eq([owes(s.guides), owes(s.usage), owes(s.specs), owes(s.cover)], [run.map((i) => c.tables[i].key).sort(), [...(f.unpaneled ?? []), ...panelDue].sort(), [...(f.specs ?? [])].sort(), f.cover ? ['cover'] : []]),
      `state owes what is listed (${JSON.stringify([s.guides, s.usage, s.specs, s.cover].map(owes))})`);
    const specRun = specRunOf(f, f.specs ? { choice: 'all', list: [] } : null, [], []);
    const t = listedTicks(defaultTicks(catalog, f, [], null, run.length), run.length), panels = panelSetsOf(catalog, f, []);
    // Theme and any set due are not this test's subject: only what Docs lists.
    const steps = stepsOf({ ...t, theme: false, update: new Set(panels) }, f, [], false, specRun.length > 0);
    return { f, steps, rows: { cover: f.cover ?? null, guides: run.map((i) => c.tables[i].key), panels: [...panels].sort(), specs: [...specRun].sort() } };
  };
  const person = async (): Promise<string[]> => {
    const { steps, rows } = await listed(), bad: string[] = [];
    const inPlace = async (defs: string[]): Promise<any> => { const c = await send({ type: 'update-check-request', defs, input: brand }, ['update-check']); return send({ type: 'update-sets', defs, previewHash: c?.previewHash, handEdits: 'keep', input: brand }, ['component-update-result']); };
    for (const step of steps) {
      const r = step === 'update' ? await inPlace(rows.panels) : step === 'cover' ? await inPlace([]) : step === 'specs' ? await drawDue()
        : step === 'guides' ? await send({ type: 'style-guide', options: guidesDrawOptions(await cat(), readSaved(record()?.styleGuide)) }, ['style-guide-result']) : null;
      if (!r?.ok && !r?.completed) bad.push(`${step}: ${said(r)}`);
      if (step === 'guides') { const kept = recordAfter(await cat(), readSaved(record()?.styleGuide), rows.guides); if (kept) await save({ panels: record().panels, styleGuide: kept }); }
    }
    // A run with no Style guides step settles an older file's record too (#5413), as the panel's `keepGuides([])` does.
    if (!steps.includes('guides')) { const kept = recordAfter(await cat(), readSaved(record()?.styleGuide), []); if (kept) await save({ panels: record().panels, styleGuide: kept }); }
    return bad;
  };
  const byAgent = async (): Promise<string[]> => {
    const seen = (await agent('update-file')).data?.updateFile, v = (await agent('update-file', { confirm: true, previewHash: seen?.previewHash })).verdict;
    return v?.ok || v?.completed ? [] : [said(v)];
  };
  const SET_IDS = ['badge', 'divider', 'focus-ring', 'tag', 'title'];   // Title comes with List item, which nests it (#2456)
  // A specs sheet is for a set, and is listed under its family's lead (#4488 PR 7): List item's under List, whose own set isn't here.
  const SPEC_LEADS = ['badge', 'divider', 'focus-ring', 'list', 'tag', 'title'], SPEC_SETS = ['badge', 'divider', 'focus-ring', 'list-item', 'tag', 'title'];
  /** The parts only Docs' drawings use: the panels' and specs' blocks, and the parts their sheets are drawn from (#5826, #4488). */
  const DOCS_PARTS = ['_Docs-header', '_Docs-section', '_Docs-text', '_Docs-specimen', '_Docs-row', '_Docs-stage', '_Docs-example'];
  for (const [who, run] of [['person', person], ['agent', byAgent]] as const) for (const age of ['new', 'older'] as const) {
    const at = `together, ${who}, ${age} file`;
    freshFile();
    await send({ type: 'file-setup' }, ['file-setup-result']);
    persistInput(root as never, brand);
    for (const id of ['focus-ring', 'tag', 'list-item', 'badge', 'divider']) await build(id);
    // #5826: with every set the template is made from in the file and nothing asked for in Docs, Set up file builds no part only
    // Docs uses, says nothing of one, and the drawer lists nothing missing.
    const again0 = await send({ type: 'file-setup' }, ['file-setup-result']), read0 = await fileRead();
    ok(again0?.ok === true && !DOCS_PARTS.some(setNamed) && !/_Doc-block|style-guide/.test(again0.summary) && read0?.setUp === true && !('setupIncomplete' in read0),
      `${at}: set up: no part only Docs uses is built or asked for (${DOCS_PARTS.filter(setNamed).join(', ') || 'none'}; ${JSON.stringify(read0?.setupIncomplete ?? null)}; ${again0?.summary})`);
    const empty4 = (await listed()).rows;
    ok(eq(empty4, { cover: null, guides: [], panels: [], specs: [] }) && await run().then((b) => !b.length) && !covers().length && names(specs()) === '' && names(usagePanels()) === '' && !Object.keys(guides()).length,
      `${at}: nothing added: nothing is listed, and a run draws none of the four (${JSON.stringify(empty4)})`);
    ok(!DOCS_PARTS.some(setNamed), `${at}: nothing added: and the run builds no part only Docs uses (${DOCS_PARTS.filter(setNamed).join(', ') || 'none'})`);
    // Everything chosen: the cover in the panel, the rest by whoever drives.
    await save({ cover: true });
    if (who === 'person') { await save({ usage: { choice: 'all', list: [] } }); await save({ panels: true, specs: { choice: 'all', list: [] } }); await save({ panels: true, styleGuide: withChoice(await cat(), readSaved(record()?.styleGuide) ?? readSaved({})!, 'all') }); }
    else { await agent('docs-select', { output: 'usage-panels', choice: 'all' }); await agent('docs-select', { output: 'specs', choice: 'all' }); await agent('style-guide-select', { choice: 'all' }); }
    const r0 = record();
    ok(r0.coverAdded === true && r0.panelsAdded === true && r0.usage?.choice === 'all' && r0.specs?.choice === 'all' && r0.styleGuide?.choice === 'all', `${at}: other saves: each choice is kept through the saves after it (${JSON.stringify({ ...r0, styleGuide: r0.styleGuide?.choice })})`);
    const all4 = await listed(), g = await groups();
    ok(eq(all4.rows, { cover: 'missing', guides: GUIDES, panels: SET_IDS, specs: SPEC_LEADS }) && eq({ cover: g.cover, guides: g.guides, panels: [...g.panels].sort(), specs: [...g.specs].sort() }, all4.rows),
      `${at}: everything due: all four are listed, the panel's and an agent's lists the same (${JSON.stringify(all4.rows)})`);
    ok(eq(all4.steps, ['update', 'guides', 'specs', 'cover']), `${at}: steps: the run goes panels, style guides, specs, cover (${all4.steps.join(', ')})`);
    const bad = await run(), left = (await listed()).rows;
    ok(DOCS_PARTS.every((n) => onPages().filter((x) => /^COMPONENT/.test(String(x.type)) && x.name === n).length === 1), `${at}: everything due: the run builds each part it draws from, once (${DOCS_PARTS.filter((n) => !setNamed(n)).join(', ') || 'none missing'})`);
    ok(!bad.length && covers().length === 1 && eq(Object.keys(guides()).sort(), [...GUIDES].sort()) && names(usagePanels()) === SET_IDS.join(',') && names(specs()) === SPEC_SETS.join(',') && eq(left, { cover: null, guides: [], panels: [], specs: [] }),
      `${at}: everything due: one run draws all four and leaves nothing listed (${JSON.stringify({ bad, left, covers: covers().length, guides: Object.keys(guides()), panels: names(usagePanels()), specs: names(specs()) })})`);

    // A designer's work on each, and a frame of their own.
    const cover = covers()[0], guide = guides()[GUIDES[0]], panel = usagePanels().badge, spec = specs().badge;
    for (const n of [cover, guide, panel, spec]) editWords(n, 'A designer wrote this');
    const own = shim.createFrame() as Node; (own as { name?: string }).name = "designer's sketch"; pages.find((p) => p.name === 'Cover')!.appendChild(own);
    const held = (): boolean => [cover, guide, panel, spec].every((n) => onPages().includes(n) && wordsIn(n, 'A designer wrote this')) && onPages().includes(own);
    if (age === 'older') {
      // The record an older version left: panels added, a cover switch, no specs and no list.
      const older = JSON.stringify({ panels: true, cover: true, styleGuide: null, panelsAdded: true });
      sharedData.set('prism3:prism3:docSettings', older);
      const read = await listed();
      ok(eq(read.rows, { cover: null, guides: [], panels: [], specs: [] }) && sharedData.get('prism3:prism3:docSettings') === older, `${at}: opened: nothing is due, and opening writes nothing (${JSON.stringify(read.rows)})`);
      // Its next in-place update keeps both of the file's own answers, neither at the other's cost.
      // (Not Badge: an update of a set draws its edited usage panel again beside the edited one, as it did before #5804.)
      await update(['divider']);
      const rec = record();
      ok(rec.coverAdded === true && rec.specs?.choice === 'chosen' && [...rec.specs.list].sort().join(',') === SPEC_LEADS.join(',') && rec.panelsAdded === true, `${at}: settled: one update keeps the cover, the specs and the usage panels it had (${JSON.stringify(rec)})`);
    }
    const before = onPages().length, idle = await run();
    ok(!idle.length && held() && onPages().length === before && covers().length === 1, `${at}: nothing due: a run draws nothing, and every edited drawing is the same layer (${JSON.stringify(idle)}; ${before} then ${onPages().length} layers)`);
    // Everything due again: a drawing of each deleted, and every spec left behind by a release.
    (usagePanels().divider as any).remove(); (guides()[GUIDES[1]] as any).remove(); (specs().divider as any).remove();
    for (const p of [spec, specs().tag] as any[]) p.setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan');
    const again = (await listed()).rows, bad2 = await run(), left2 = (await listed()).rows;
    ok(eq(again.panels, ['divider']) && eq(again.specs, ['badge', 'divider', 'tag']) && eq(again.guides, [GUIDES[1]]), `${at}: due again: what was deleted and what is behind are listed (${JSON.stringify(again)})`);
    ok(!bad2.length && held() && specs().badge !== spec && String(spec.name).endsWith(' (edited)') && usagePanels().badge === panel && covers().length === 1 && covers()[0] === cover && names(specs()) === SPEC_SETS.join(',') && names(usagePanels()) === SET_IDS.join(',') && !left2.specs.length && !left2.panels.length && !left2.guides.length,
      `${at}: due again: one run draws them, and a designer's edited drawings are kept (${JSON.stringify({ bad2, left2, spec: spec.name, panel: panel.name })})`);
    // A cover deleted by hand is drawn again beside the rest's saved choices.
    (cover as any).remove();
    const gone = (await listed()).rows.cover;
    await run();
    ok(gone === 'missing' && covers().length === 1 && record().coverAdded === true && record().specs?.choice === (age === 'new' ? 'all' : 'chosen'), `${at}: a cover deleted later is drawn again, the specs' choice untouched (${gone}, ${covers().length})`);
  }
  // An older file read while its cover was gone: the update that saves its specs says nothing of the cover (#5799 review), so a
  // cover brought back is found.
  const cover = covers()[0] as any;
  cover.remove();
  sharedData.set('prism3:prism3:docSettings', JSON.stringify({ panels: true, cover: true, styleGuide: null, panelsAdded: true }));
  await fileRead();
  await update(['divider']);
  const rec = record();
  pages.find((p) => p.name === 'Cover')!.appendChild(cover);
  posted.length = 0;
  await fileRead();
  const told = posted.filter((m) => m?.type === 'doc-settings').at(-1)?.settings;
  ok(rec.specs?.choice === 'chosen' && !('coverAdded' in rec) && told?.cover === true, `together: specs saved: an older file's specs are saved with no word on its cover (${JSON.stringify(rec)}, then ${told?.cover})`);
}

/* -- 9. a designer's copy of a panel (#5897) -- */
/**
 * A copy of Badge's usage panel and of its spec on a handbook page, each with the original's data and an id of its own, as Figma
 * copies them. `tags` is how the originals and copies are tagged: as drawn now, or as before #5897, with no frame id.
 * The copy's print is taken off the copy, so it reads as unedited: only its place and id say it is a copy.
 */
for (const tags of ['with an id', 'from before'] as const) {
  const at = `copy, tagged ${tags}`, DATA = { docPanel: ['docPanel', 'docPanelPrint', 'docPanelPlan'], specPanel: ['specPanel', 'specPanelPrint', 'specPanelPlan'] } as const;
  freshFile();
  await send({ type: 'file-setup' }, ['file-setup-result']);
  for (const id of ['focus-ring', 'tag', 'list-item', 'badge', 'divider']) await build(id);
  await send({ type: 'file-setup' }, ['file-setup-result']);
  await agent('docs-select', { output: 'usage-panels', add: ['badge'] });
  await agent('docs-select', { output: 'specs', add: ['badge'] });
  await update(['badge']);
  await drawDue();
  const handbook = shim.createPage() as ShimPage; handbook.name = 'Handbook';
  const copyOf = async (from: any, kind: keyof typeof DATA, to: { appendChild(c: Node): void } = handbook, x = 0): Promise<any> => {
    const c = shim.createFrame() as any; c.name = from.name; c.resize(400, 300); to.appendChild(c); c.x = x; c.y = 0;
    for (const k of DATA[kind]) c.setSharedPluginData('prism3', k, from.getSharedPluginData('prism3', k));
    c.setSharedPluginData('prism3', DATA[kind][1], await panelPrint(c));
    return c;
  };
  const drop = (n: any, kind: keyof typeof DATA): void => { const { id: _id, ...t } = JSON.parse(n.getSharedPluginData('prism3', kind)); n.setSharedPluginData('prism3', kind, JSON.stringify(t)); };
  /** The panels on Badge's own page: Prism3's. */
  const mine = (read: (n: any) => { state: string; def: string } | null): any[] => (onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'badge') as any).parent.children.filter((n: any) => read(n)?.state === 'live' && read(n)?.def === 'badge');
  const usage = mine(readPanelTag as never)[0], spec = mine(readSpecTag as never)[0];
  ok(!!usage && !!spec && JSON.parse(usage.getSharedPluginData('prism3', 'docPanel')).id === usage.id && JSON.parse(spec.getSharedPluginData('prism3', 'specPanel')).id === spec.id, `${at}: premise: both are drawn, each tag naming its own frame`);
  if (tags === 'from before') { drop(usage, 'docPanel'); drop(spec, 'specPanel'); }
  const usageCopy = await copyOf(usage, 'docPanel'), specCopy = await copyOf(spec, 'specPanel');
  const there = (): boolean => [usageCopy, specCopy].every((c) => handbook.children.includes(c)) && usageCopy.name === usage.name && specCopy.name === spec.name;

  usage.setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan'); spec.setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan');
  await update(['badge']);
  ok(!onPages().includes(usage) && mine(readPanelTag as never).length === 1 && there(), `${at}: a usage panel redrawn replaces Prism3's own and leaves the copy (own ${mine(readPanelTag as never).length}, copy there ${handbook.children.includes(usageCopy)})`);
  const v0 = shim._versions.length;
  await drawDue();
  ok(!onPages().includes(spec) && mine(readSpecTag as never).length === 1 && there(), `${at}: a spec redrawn replaces Prism3's own and leaves the copy (own ${mine(readSpecTag as never).length}, copy there ${handbook.children.includes(specCopy)})`);
  ok(eq(shim._versions.slice(v0), ['Saved before Prism3 drew specs']), `${at}: drawing specs saves one named version (${JSON.stringify(shim._versions.slice(v0))})`);

  // Clean up, with the originals tagged as this pass tags them.
  if (tags === 'from before') { drop(mine(readPanelTag as never)[0], 'docPanel'); drop(mine(readSpecTag as never)[0], 'specPanel'); }
  for (const [output, of, read, title] of [['usage-panels', {}, readPanelTag, 'Saved before Prism3 removed usage sheets'], ['specs', { of: 'specs' }, readSpecTag, 'Saved before Prism3 removed specs']] as const) {
    await agent('docs-select', { output, choice: 'none' });
    const n = await send({ type: 'panels-clean', ...of }, ['panels-clean-result']);
    ok(n?.drawn === 1 && n.removable === 1, `${at}: Clean up counts Prism3's own alone (${output}: ${n?.removable} of ${n?.drawn})`);
    // Figma refuses the save: nothing goes. (mutation: the save dropped from `panelsClean` → both lines below)
    refuseVersion = true;
    const no = await send({ type: 'panels-clean', ...of, confirm: true }, ['panels-clean-result']);
    refuseVersion = false;
    ok(no?.ok === false && mine(read as never).length === 1, `${at}: with no version saved, Clean up removes nothing (${output}: ${no?.error})`);
    const v1 = shim._versions.length, r = await send({ type: 'panels-clean', ...of, confirm: true }, ['panels-clean-result']);
    ok(r?.removed === 1 && !mine(read as never).length && there() && eq(shim._versions.slice(v1), [title]), `${at}: Clean up saves a version, removes Prism3's own and leaves the copy (${output}: removed ${r?.removed}, copy there ${there()}, ${JSON.stringify(shim._versions.slice(v1))})`);
    const v2 = shim._versions.length, again = await send({ type: 'panels-clean', ...of, confirm: true }, ['panels-clean-result']);
    ok(again?.ok === true && again.removed === 0 && shim._versions.length === v2, `${at}: with nothing to remove, Clean up saves no version (${output})`);
  }

  // A copy beside the original, both from before: the one where Prism3 puts it is Prism3's.
  if (tags === 'from before') {
    await agent('docs-select', { output: 'usage-panels', choice: 'chosen' });
    await update(['badge']);
    const first = mine(readPanelTag as never)[0];
    drop(first, 'docPanel');
    const beside = await copyOf(first, 'docPanel', first.parent, 9000);
    first.setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
    await update(['badge']);
    ok(!onPages().includes(first) && onPages().includes(beside) && beside.name === first.name, `${at}: beside the original, the copy stays and the original is replaced (${beside.name})`);
    const drawn = mine(readPanelTag as never).find((n) => n !== beside);
    // Dragged onto Prism3's place, with Prism3's own dragged away: the id still tells them apart. (mutation: a sibling's id ignored)
    beside.x = drawn.x; beside.y = drawn.y; drawn.x = 20000;
    drawn.setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
    await update(['badge']);
    ok(!onPages().includes(drawn) && onPages().includes(beside), `${at}: and it stays at the next redraw, dragged to where Prism3's own was, which is replaced`);
  }
}

/* -- 9b. copies from before #5897, through a second pass and the file's reads (#5923 review) -- */
/**
 * Each case starts from Badge's usage panel and spec, drawn, their tags put back to before #5897, with a copy of each also with
 * no id. EXPECTED typed here: the copy is the same layer, still named as it was. MUTATIONS, each failing by name: `removeOwn`
 * writing no id → `second pass, …` and `rebuilt, …`; `clearOrphanPanels` or `clearOrphanSpecPanels` not asking `ownPanel` /
 * `ownSpec` → `rebuilt, …`; `readSpecs` not filtered → `another page, older plan` and `another page, chosen again`;
 * `panelCensus` not filtered → `another page, chosen again`; `liveUsagePanel` not filtered → `spec beside its set`; an edited
 * panel set aside without naming its copies → `set aside, …`; the
 * moved-set read not asking `ownPanel` → `a copy beside the set: …`; Clean up not naming an edited panel's copies → `left by
 * Clean up, …`.
 */
{
  const KEYS = { docPanel: ['docPanel', 'docPanelPrint', 'docPanelPlan'], specPanel: ['specPanel', 'specPanelPrint', 'specPanelPlan'] } as const;
  type Kind = keyof typeof KEYS;
  const set = (): any => onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'badge');
  const tagIn = (n: any, kind: Kind): any => JSON.parse(n.getSharedPluginData('prism3', kind) || 'null');
  const untag = (n: any, kind: Kind): void => { const { id: _id, ...t } = tagIn(n, kind); n.setSharedPluginData('prism3', kind, JSON.stringify(t)); };
  /** Prism3's own on Badge's page: every live one there that is not a copy this test made. */
  const copies = new Set<any>();
  const own = (kind: Kind): any[] => set().parent.children.filter((n: any) => !copies.has(n) && tagIn(n, kind)?.state === 'live' && tagIn(n, kind).def === 'badge');
  const copy = async (kind: Kind, to: { children: Node[]; appendChild(c: Node): void }, x: number): Promise<any> => {
    const from = own(kind)[0], c = shim.createFrame() as any; c.name = from.name; c.resize(400, 300); to.appendChild(c); c.x = x; c.y = 0;
    for (const k of KEYS[kind]) c.setSharedPluginData('prism3', k, from.getSharedPluginData('prism3', k));
    c.setSharedPluginData('prism3', KEYS[kind][1], await panelPrint(c));
    copies.add(c);
    return c;
  };
  const start = async (): Promise<void> => {
    freshFile(); copies.clear();
    await send({ type: 'file-setup' }, ['file-setup-result']);
    for (const id of ['focus-ring', 'tag', 'list-item', 'badge', 'divider']) await build(id);
    await send({ type: 'file-setup' }, ['file-setup-result']);
    for (const output of ['usage-panels', 'specs']) await agent('docs-select', { output, add: ['badge'] });
    await update(['badge']); await drawDue();
    untag(own('docPanel')[0], 'docPanel'); untag(own('specPanel')[0], 'specPanel');
  };
  const stale = (): void => { own('docPanel')[0].setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan'); own('specPanel')[0].setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan'); };
  const stays = (c: any, name: string): boolean => onPages().includes(c) && c.name === name;
  const none = async (): Promise<void> => { for (const output of ['usage-panels', 'specs']) await agent('docs-select', { output, choice: 'none' }); };
  const clean = async (): Promise<number[]> => { const a = await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']), b = await send({ type: 'panels-clean', of: 'specs', confirm: true }, ['panels-clean-result']); return [a?.removed, b?.removed, a?.removable, b?.removable]; };
  const beside = async (): Promise<() => boolean> => { const u = await copy('docPanel', set().parent, 9000), p = await copy('specPanel', set().parent, 9500), [un, pn] = [u.name, p.name]; return () => stays(u, un) && stays(p, pn); };

  await start();
  let there = await beside();
  await none();
  const c1 = await clean(), c2 = await clean();
  ok(eq(c1, [1, 1, 0, 0]) && eq(c2, [0, 0, 0, 0]) && there(), `second pass, cleaned twice: the copies beside the set stay, and are never offered (${JSON.stringify([c1, c2])}, ${there()})`);

  await start();
  there = await beside(); stale();
  await update(['badge']); await drawDue();
  await none();
  const d1 = await clean(), d2 = await clean();
  ok(eq(d1, [1, 1, 0, 0]) && eq(d2, [0, 0, 0, 0]) && there(), `second pass, redrawn then cleaned twice: the copies stay (${JSON.stringify([d1, d2])}, ${there()})`);

  // The set deleted and built again: its own panels go, and the copies stay, whether or not a redraw came first.
  for (const redrawn of [false, true]) {
    await start();
    there = await beside();
    if (redrawn) { stale(); await update(['badge']); await drawDue(); }
    const was = [...own('docPanel'), ...own('specPanel')], page = set().parent;
    set().remove();
    await build('badge');
    ok(there() && set().parent === page, `rebuilt, ${redrawn ? 'after a redraw' : 'panels from before'}: the copies stay when the set is deleted and built again (${there()})`);
    ok(!redrawn || was.every((n) => !onPages().includes(n)), `rebuilt, ${redrawn ? 'after a redraw' : 'panels from before'}: ${redrawn ? "Prism3's own are taken off" : 'nothing unsure is'}`);
  }

  // A copy on a page before the set's, drawn from an older plan.
  await start();
  const early = shim.createPage() as ShimPage; early.name = 'Handbook';
  pages.splice(pages.indexOf(early), 1); pages.unshift(early);
  const uc = await copy('docPanel', early, 0), pc = await copy('specPanel', early, 600);
  pc.setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan'); uc.setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
  const f0 = await fileRead();
  ok(f0?.specs === undefined && !f0?.unpaneled?.length, `another page, older plan: a copy that is behind makes nothing due (${JSON.stringify({ specs: f0?.specs, unpaneled: f0?.unpaneled })})`);
  // None, cleaned up, then chosen again: the copies don't stand in for Badge's own.
  await none(); await clean();
  for (const output of ['usage-panels', 'specs']) await agent('docs-select', { output, choice: 'chosen' });
  const f1 = await fileRead();
  ok(eq(f1?.unpaneled, ['badge']) && eq(f1?.specs, ['badge']), `another page, chosen again: Badge's panel and spec are both listed (${JSON.stringify({ specs: f1?.specs, unpaneled: f1?.unpaneled })})`);
  await update(['badge']); await drawDue();
  const f2 = await fileRead();
  ok(own('docPanel').length === 1 && own('specPanel').length === 1 && !f2?.unpaneled?.length && f2?.specs === undefined && early.children.includes(uc) && early.children.includes(pc), `another page, chosen again: both are drawn, nothing is left due, and the copies stay (${JSON.stringify({ specs: f2?.specs, unpaneled: f2?.unpaneled })})`);

  // A copy of the usage panel first on the set's page: the spec still goes beside the set's own panel.
  await start();
  const mine = own('docPanel')[0], far = await copy('docPanel', set().parent, 9000), kids = set().parent.children as Node[];
  kids.splice(kids.indexOf(far), 1); kids.unshift(far);
  own('specPanel')[0].setSharedPluginData('prism3', 'specPanelPlan', 'an-older-plan');
  await drawDue();
  const at = own('specPanel')[0]?.x, want = Number(mine.x) + Number(mine.width) + 80;
  ok(at === want, `spec beside its set: drawn 80 right of the set's own usage sheets, not of the copy's (${at}, not ${9000 + 400 + 80})`);

  // A set drawn before the mark is compared with its live panels' places (#5012), and a copy beside it is not one of them.
  await start();
  await beside();
  set().setSharedPluginData('prism3', 'furniture-at', '');
  const f3 = await fileRead(), before = JSON.stringify(f3?.due ?? []);
  ok(f3?.due?.badge?.state === 'current', `a copy beside the set: the set does not read as moved (${before})`);

  // The panel a copy was taken from is edited, so a redraw sets it aside and draws a new one. The copy is then named, and
  // still stays when the new one is gone from beside the set.
  const setAside = async (): Promise<{ stay: () => boolean; fresh: Record<Kind, any> }> => {
    await start();
    const stay = await beside();
    for (const kind of ['docPanel', 'specPanel'] as const) { const e = own(kind)[0]; editWords(e, `Our own ${kind} words`); e.setSharedPluginData('prism3', KEYS[kind][2], 'an-older-plan'); }
    await update(['badge']); await drawDue();
    return { stay, fresh: { docPanel: own('docPanel')[0], specPanel: own('specPanel')[0] } };
  };
  const away = (...ns: any[]): void => { const to = shim.createPage() as ShimPage; to.name = 'Handbook'; for (const n of ns) to.appendChild(n); };

  let s = await setAside();
  const named = [...copies].map((c) => tagIn(c, c.getSharedPluginData('prism3', 'docPanel') ? 'docPanel' : 'specPanel')?.id);
  const kept = onPages().filter((n) => String(n.name).endsWith(' (edited)'));
  ok(kept.length === 2 && named.length === 2 && named.every((id) => kept.some((k) => String(k.id) === id)) && s.stay(), `set aside, redrawn: each copy takes the id of the panel it copies, which is kept as "(edited)" (${JSON.stringify(named)}, ${kept.length} kept)`);
  {
    // #4488 (Q4488.6 A): the edited usage is in the page's one Earlier docs, whole, and Clean up counts it whatever Docs keeps. It
    // goes only when asked for, once a version is saved, and the frame goes with the last one. EXPECTED typed here. (mutations:
    // `keepEarlier` not called → `earlier: kept`; `dropEarlier` not called → `earlier: removed`; every drawing taken, whatever `take` names → `earlier: held` and `earlier: since`)
    const mine = kept.find((n) => tagIn(n, 'docPanel'))! as any, spec = kept.find((n) => tagIn(n, 'specPanel'))! as any, frames = (): any[] => onPages().filter((n) => n.name === 'Earlier docs');
    const ask = async (more: object = {}): Promise<any> => send({ type: 'panels-clean', of: 'earlier', confirm: false, ...more }, ['panels-clean-result']);
    const count = await ask();
    ok(frames().length === 1 && mine.parent === frames()[0] && wordsIn(mine, 'Our own docPanel words') && spec.parent === frames()[0] && eq(count?.sets, [{ set: mine.id, name: 'Badge usage (edited)', n: 1 }, { set: spec.id, name: 'Badge specs (edited)', n: 1 }]), `earlier: kept: the edited usage and specs are in one Earlier docs frame, the words in it, and Clean up counts it (${JSON.stringify(count?.sets)})`);
    // Asked for by name alone: one the list never held, set aside by a run since, is left whoever asks for the others.
    const held = await ask({ confirm: true, hold: [] });
    ok(held?.removed === 0 && onPages().includes(mine) && onPages().includes(spec) && held?.sets?.length === 2, `earlier: held: one that isn't asked for by name stays, and is still listed (${held?.removed})`);
    const later = shim.createFrame() as any; later.name = 'Badge usage (edited) 2'; frames()[0].appendChild(later);
    later.setSharedPluginData('prism3', 'docPanel', JSON.stringify({ v: 1, def: 'badge', set: set().id, state: 'kept', id: String(later.id) }));
    const first = await ask({ confirm: true, take: [later.id] });
    ok(first?.removed === 1 && onPages().includes(mine) && !onPages().includes(later) && eq(first?.sets?.map((x: any) => x.set), [mine.id, spec.id]), `earlier: since: of three, only the one ticked goes, and the others are listed (${JSON.stringify([first?.removed, first?.sets])})`);
    const usage = await ask({ confirm: true, take: [mine.id] });
    ok(usage?.removed === 1 && !onPages().includes(mine) && spec.parent === frames()[0], `earlier: specs: the edited specs stay when only the usage is ticked (${usage?.removed})`);
    const before = shim._versions.length, sheets = own('docPanel')[0], gone = await ask({ confirm: true, take: [spec.id] });
    ok(gone?.removed === 1 && !onPages().includes(spec) && !frames().length && shim._versions.length === before + 1 && onPages().includes(sheets) && s.stay(), `earlier: removed: once ticked, it goes with its frame, after a version is saved; the sheets in use and the copies stay (${gone?.removed}, ${frames().length})`);
    // An agent's Clean up never lists or takes one.
    const asked = parseCommand({ v: 1, id: 'a1', cmd: 'panels-clean', args: { of: 'earlier' }, issuedAt: new Date().toISOString() });
    ok(!asked.ok && /panels-clean takes args\.of/.test(JSON.stringify(asked)), `earlier: an agent is refused it (${JSON.stringify(asked).slice(0, 200)})`);
  }
  s.fresh.docPanel.remove();
  await update(['badge']);
  ok(s.stay() && own('docPanel').length === 1, `set aside, new panel deleted: Update file draws another and the copy stays (${s.stay()}, ${own('docPanel').length})`);

  s = await setAside();
  away(s.fresh.docPanel);
  await update(['badge']);
  ok(s.stay() && own('docPanel').length === 1, `set aside, new panel moved away: Update file draws another and the copy stays (${s.stay()}, ${own('docPanel').length})`);

  s = await setAside();
  away(s.fresh.docPanel, s.fresh.specPanel);
  await none();
  const e1 = await clean();
  ok(eq(e1, [1, 1, 0, 0]) && s.stay(), `set aside, new panel and spec moved away: Clean up takes Prism3's two and the copies stay (${JSON.stringify(e1)}, ${s.stay()})`);

  // Clean up leaves the edited panels where they are: their copies are named then too.
  await start();
  const stay = await beside(), edited = [own('docPanel')[0], own('specPanel')[0]];
  for (const e of edited) editWords(e, 'Our own words');
  await none();
  const g1 = await clean();
  away(...edited);
  const g2 = await clean();
  ok(eq(g1, [0, 0, 0, 0]) && eq(g2, [0, 0, 0, 0]) && stay(), `left by Clean up, then moved away: the edited ones' copies stay (${JSON.stringify([g1, g2])}, ${stay()})`);

  // #5977: the original goes where nobody can compare it with the copy. EXPECTED typed here: the copy is the same layer, still
  // named as it was, and so is the original.
  // 1. Moved to another page with no run since the copy was made. (mutations: `ownPanel` not reading the set's mark, and
  // `ownSpec` not reading the file's other specs → their `#5977 1, …` lines)
  for (const then of ['Update file', 'Clean up'] as const) {
    await start();
    const u = await copy('docPanel', set().parent, 9000), p = await copy('specPanel', set().parent, 9500), [un, pn] = [u.name, p.name];
    const were = [own('docPanel')[0], own('specPanel')[0]];
    if (then === 'Update file') stale();
    for (const c of [u, p]) for (const k of ['docPanelPlan', 'specPanelPlan']) if (then === 'Update file' && c.getSharedPluginData('prism3', k)) c.setSharedPluginData('prism3', k, 'an-older-plan');
    away(...were);
    if (then === 'Update file') { await update(['badge']); await drawDue(); } else { await none(); await clean(); }
    ok(stays(u, un) && onPages().includes(were[0]), `#5977 1, usage panel, original on another page, then ${then}: the copy and the original stay (${stays(u, un)}, ${onPages().includes(were[0])})`);
    ok(stays(p, pn) && onPages().includes(were[1]), `#5977 1, spec, original on another page, then ${then}: the copy and the original stay (${stays(p, pn)}, ${onPages().includes(were[1])})`);
  }
  // 2. Dragged off its place, so Prism3 draws a new one; then the original goes to another page and the new one is deleted.
  await start();
  const u2 = await copy('docPanel', set().parent, 9000), p2 = await copy('specPanel', set().parent, 9500), [un2, pn2] = [u2.name, p2.name];
  const olds = [own('docPanel')[0], own('specPanel')[0]];
  olds[0].x = 20000; olds[1].x = 21000; stale();
  await update(['badge']); await drawDue();
  const fresh = [...own('docPanel'), ...own('specPanel')].filter((n) => !olds.includes(n));
  ok(fresh.length === 2, `#5977 2, premise: Prism3 draws a new panel and a new spec (${fresh.length})`);
  away(...olds.filter((n) => onPages().includes(n)));
  for (const n of fresh) n.remove();
  await update(['badge']); await drawDue();
  ok(stays(u2, un2) && onPages().includes(olds[0]), `#5977 2, usage panel, original dragged then moved, new one deleted: the copy and the original stay (${stays(u2, un2)}, ${onPages().includes(olds[0])})`);
  ok(stays(p2, pn2) && onPages().includes(olds[1]), `#5977 2, spec, original dragged then moved, new one deleted: the copy and the original stay (${stays(p2, pn2)}, ${onPages().includes(olds[1])})`);
  // 2b. As 2, with the original deleted instead, and then the set: nothing else in the file has no id, and no set's mark is left to
  // ask. (mutation: a draw naming nothing after it, `nameCopies(panel, …)` in either draw → its `#5977 2b, …` line)
  await start();
  const u4 = await copy('docPanel', set().parent, 9000), p4 = await copy('specPanel', set().parent, 9500), [un4, pn4] = [u4.name, p4.name];
  const dragged = [own('docPanel')[0], own('specPanel')[0]];
  dragged[0].x = 20000; dragged[1].x = 21000; stale();
  await update(['badge']); await drawDue();
  for (const n of [...own('docPanel'), ...own('specPanel')]) n.remove();
  set().remove(); await build('badge');
  ok(stays(u4, un4), `#5977 2b, usage panel, original, new one and set all deleted, then built again: the copy stays (${stays(u4, un4)})`);
  ok(stays(p4, pn4), `#5977 2b, spec, original, new one and set all deleted, then built again: the copy stays (${stays(p4, pn4)})`);
  // 3. Edited, and the set deleted and built again, twice, the original moved to another page between. (mutation: `nameLeft`
  // naming nothing → `#5977 3, …`)
  await start();
  const u3 = await copy('docPanel', set().parent, 9000), p3 = await copy('specPanel', set().parent, 9500), [un3, pn3] = [u3.name, p3.name];
  const theirs = [own('docPanel')[0], own('specPanel')[0]];
  for (const n of theirs) editWords(n, 'Our own words');
  set().remove(); await build('badge');
  away(...theirs);
  set().remove(); await build('badge');
  ok(stays(u3, un3) && onPages().includes(theirs[0]), `#5977 3, usage panel, set built again twice: the copy and the edited original stay (${stays(u3, un3)}, ${onPages().includes(theirs[0])})`);
  ok(stays(p3, pn3) && onPages().includes(theirs[1]), `#5977 3, spec, set built again twice: the copy and the edited original stay (${stays(p3, pn3)}, ${onPages().includes(theirs[1])})`);
}

/* -- 9c. a designer's copy, for the sets a build draws a panel for with no canvas labels (#4953, #5897) -- */
/**
 * Popover, Menu and Page nav: their builds now draw, and on a deleted set clear, a usage panel. #5923's rule for a copy must
 * hold there: an unedited copy beside the panel or on a handbook page stays, the panel tagged as drawn now or as before #5897.
 * EXPECTED typed here: the copy is the same layer, still named as it was, and Prism3 keeps one panel of its own.
 * MUTATIONS, each failing by name: `clearOrphanPanels` not asking `ownPanel` → `… deleted at once: set deleted before any
 * redraw …`; `removeOwn` writing no id → `#4953 copies, …`. The build clearing a deleted set's panel is `test-build-completed.ts`'s
 * (`q4953/set deleted`).
 */
for (const def of ['popover', 'menu', 'page-nav']) {
  for (const [tags, deletedAtOnce] of [['with an id', false], ['from before', false], ['from before', true]] as const) {
    const at = `#4953 copies, ${def}, tagged ${tags}${deletedAtOnce ? ', deleted at once' : ''}`;
    freshFile();
    await send({ type: 'file-setup' }, ['file-setup-result']);
    await agent('docs-select', { output: 'usage-panels', add: [def] });
    const rebuild = async (): Promise<void> => { const r = await send({ type: 'build-components', def }, ['component-result']); ok(r?.completed === true, `${at}: fixture: ${def} is built (${said(r)})`); };
    await rebuild();
    const set = (): any => onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === def);
    const copies = new Set<any>();
    const live = (n: any): boolean => { const t = readPanelTag(n); return t?.state === 'live' && t.def === def; };
    const own = (): any[] => set().parent.children.filter((n: any) => !copies.has(n) && live(n));
    const untag = (): void => { if (tags !== 'from before') return; for (const n of own()) { const { id: _id, ...t } = JSON.parse(n.getSharedPluginData('prism3', 'docPanel')); n.setSharedPluginData('prism3', 'docPanel', JSON.stringify(t)); } };
    ok(own().length === 1, `${at}: premise: the build draws one panel (${own().length})`);
    untag();
    const handbook = shim.createPage() as ShimPage; handbook.name = 'Handbook';
    const copy = async (to: { appendChild(c: Node): void }, x: number): Promise<any> => {
      const from = own()[0], c = shim.createFrame() as any; c.name = from.name; c.resize(400, 300); to.appendChild(c); c.x = x; c.y = 0;
      for (const k of ['docPanel', 'docPanelPrint', 'docPanelPlan']) c.setSharedPluginData('prism3', k, from.getSharedPluginData('prism3', k));
      c.setSharedPluginData('prism3', 'docPanelPrint', await panelPrint(c));
      copies.add(c);
      return c;
    };
    const near = await copy(set().parent, 9000), far = await copy(handbook, 0), name = near.name;
    const stay = (): boolean => [near, far].every((c) => onPages().includes(c) && c.name === name);
    const state = (): string => `own ${own().length}, copy beside ${onPages().includes(near)}, copy on a page ${onPages().includes(far)}`;

    if (deletedAtOnce) {
      // Nothing has drawn or removed a panel since the copies were made, so none of the three says which is Prism3's.
      const first = own()[0], home = set().parent;
      set().remove();
      await rebuild();
      ok(stay() && onPages().includes(first) && set().parent === home, `${at}: set deleted before any redraw: both copies and the unsure panel stay (${state()}, unsure there ${onPages().includes(first)})`);
      continue;
    }
    await rebuild();
    ok(stay() && own().length === 1, `${at}: built again: both copies stay, one panel of Prism3's own (${state()})`);
    untag();
    own()[0].setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
    await update([def]);
    ok(stay() && own().length === 1, `${at}: redrawn by Update file: both copies stay (${state()})`);
    untag();
    const was = own()[0], page = set().parent;
    set().remove();
    await rebuild();
    ok(stay() && set().parent === page, `${at}: set deleted, built again: both copies stay (${state()})`);
    // Under either tagging, the redraw above named the copies, so the old panel is known to be Prism3's.
    ok(!onPages().includes(was), `${at}: set deleted, built again: Prism3's own old panel is taken off (${onPages().includes(was)})`);
    await agent('docs-select', { output: 'usage-panels', choice: 'none' });
    await send({ type: 'panels-clean', confirm: true }, ['panels-clean-result']);
    ok(stay(), `${at}: Clean up leaves both copies (${state()})`);
  }
}

/* -- 10. what each output is in the file, as Docs' rows read it (#4882) -- */
{
  // Section 8 asks for it at every step and holds it to Update file's rows; here each answer is typed. (mutations: `docsState`
  // answering while a write runs → `state: during a run`; `docsFailed.note` dropped from a draw → `state: a spec`/`a usage panel
  // that could not be drawn`; the kept frames left out of the read → `state: set aside`)
  freshFile();
  await send({ type: 'file-setup' }, ['file-setup-result']);
  persistInput(root as never, brand);
  for (const id of ['focus-ring', 'tag', 'list-item', 'badge', 'divider']) await build(id);
  const NONE = { drawn: [], toDraw: [], stale: [], choice: 'none' }, was = JSON.stringify([...sharedData]), layers = onPages().length;
  const s0 = await state(true);
  ok(eq(s0?.state?.usage, { ...NONE, edited: [] }) && eq(s0.state.specs, { ...NONE, of: s0.state.specs.of, edited: [] }) && s0.state.specs.of > 0 && eq(s0.state.cover, { ...NONE, edited: [] }) && eq(s0.state.guides, { ...NONE, edited: [] }), `state: a new file: nothing drawn, nothing due (${JSON.stringify(s0?.state)})`);
  ok(JSON.stringify([...sharedData]) === was && onPages().length === layers, 'state: reading it writes nothing');
  await agent('docs-select', { output: 'usage-panels', choice: 'all' });
  await agent('docs-select', { output: 'specs', add: ['badge', 'tag'] });
  const s1 = (await state()).state;
  ok(eq(s1.usage.toDraw.sort(), ['badge', 'divider', 'focus-ring', 'tag', 'title']) && eq(s1.specs.toDraw.sort(), ['badge', 'tag']) && s1.usage.edited === undefined, `state: chosen: each is to draw, and hand edits are said only when asked (${JSON.stringify([s1.usage, s1.specs])})`);
  await update(['badge', 'divider', 'focus-ring', 'tag', 'title']);
  await drawDue();
  const s2 = (await state()).state;
  ok(eq([...s2.usage.drawn].sort(), ['badge', 'divider', 'focus-ring', 'tag', 'title']) && !s2.usage.toDraw.length && !s2.usage.stale.length && eq([...s2.specs.drawn].sort(), ['badge', 'tag']) && !s2.specs.stale.length, `state: drawn: all up to date (${JSON.stringify([s2.usage, s2.specs])})`);
  // Why: a spec from an older format, one whose component changed, and a usage panel of an earlier drawing.
  const now = String((specs().tag as any).getSharedPluginData('prism3', 'specPanelPlan')), key = 'prism3:prism3:asBuilt';
  (specs().badge as any).setSharedPluginData('prism3', 'specPanelPlan', `1:${now.split(':')[1]}`);
  (specs().tag as any).setSharedPluginData('prism3', 'specPanelPlan', `${now.split(':')[0]}:0`);
  const l = JSON.parse(sharedData.get(key)!); l.sets.divider.panel = 1; l.sets.tag.text = 'other'; delete l.sets['focus-ring']; sharedData.set(key, JSON.stringify(l));
  await fileRead();
  const s3 = (await state()).state;
  ok(eq([...s3.specs.stale].sort((a: any, b: any) => (a.id < b.id ? -1 : 1)), [{ id: 'badge', why: ['look'] }, { id: 'tag', why: ['component'] }]), `state: why: a spec drawn another way, and one whose component changed (${JSON.stringify(s3.specs.stale)})`);
  ok(eq([...s3.usage.stale].sort((a: any, b: any) => (a.id < b.id ? -1 : 1)), [{ id: 'divider', why: ['look'] }, { id: 'tag', why: ['words'] }]) && eq(s3.usage.unknown, ['focus-ring']) && eq([...s3.usage.drawn].sort(), ['badge', 'title']), `state: why: a usage panel drawn another way, and one whose words changed (${JSON.stringify(s3.usage)})`);
  // Hand edits: what somebody wrote in, by name, then set aside by the next draw.
  const mine = specs().badge, panel = usagePanels().divider;
  editWords(mine, 'Mine'); editWords(panel, 'Mine too');
  const s4 = (await state(true)).state;
  ok(eq(s4.specs.edited, [{ layer: String(mine.id), name: String(mine.name), id: 'badge' }]) && eq(s4.usage.edited, [{ layer: String(panel.id), name: String(panel.name), id: 'divider' }]), `state: edited: the two somebody wrote in (${JSON.stringify([s4.specs.edited, s4.usage.edited])})`);
  await drawDue();
  await update(['divider']);
  const s5 = (await state(true)).state;
  ok(eq(s5.specs.edited, [{ layer: String(mine.id), name: String(mine.name), id: 'badge', aside: true }]) && String(mine.name).endsWith(' (edited)') && eq(s5.usage.edited.map((x: any) => [x.layer, x.aside]), [[String(panel.id), true]]) && !s5.specs.stale.length,
    `state: set aside: kept beside the new drawing, and still said (${JSON.stringify([s5.specs.edited, s5.usage.edited])})`);
  {
    // PR 9: one kept because nobody could tell says that and never "edited", and one moved out of Earlier docs isn't said to be in it.
    // (mutations: the name not read → `state: kept, unsure`; `elsewhere` not set → `state: kept, moved`)
    const was = String(panel.name), home = (panel as any).parent, page = home.parent, guide = shim.createFrame() as any;
    (panel as any).name = 'divider usage (kept)'; guide.name = 'Color (kept)'; guide.setSharedPluginData('prism3', 'prism3-style-guide-earlier', 'k'); page.appendChild(guide);
    const a = (await state(true)).state;
    ok(a.usage.edited[0]?.unsure === true && !a.usage.edited[0].elsewhere && eq(a.guides.edited, [{ layer: String(guide.id), name: 'Color (kept)', id: 'k', aside: true, unsure: true }]), `state: kept, unsure (${JSON.stringify([a.usage.edited, a.guides.edited])})`);
    (panel as any).name = was; page.appendChild(panel);
    const b = (await state(true)).state.usage.edited[0];
    ok(b?.elsewhere === true && b.aside === true && !b.unsure, `state: kept, moved (${JSON.stringify(b)})`);
    home.appendChild(panel); guide.remove();
  }
  // A draw that failed says why until it lands.
  (specs().tag as any).remove(); (usagePanels().tag as any).remove();
  await on({ createFrame: () => { throw new Error('in createFrame: refused'); } }, async () => { await update(['tag']); await drawDue(); });
  const s6 = (await state()).state, why = /^Figma refused the write/;
  ok(s6.usage.failed?.length === 1 && s6.usage.failed[0].id === 'tag' && why.test(s6.usage.failed[0].reason) && s6.usage.toDraw.includes('tag'), `state: usage that could not be drawn says why (${JSON.stringify(s6.usage.failed)})`);
  ok(!specs().tag && s6.specs.failed?.[0]?.id === 'tag' && why.test(s6.specs.failed[0].reason), `state: a spec that could not be drawn says why (${JSON.stringify(s6.specs.failed)})`);
  await update(['tag']);
  await drawDue();
  const s7 = (await state()).state;
  ok(!s7.usage.failed && !s7.specs.failed && s7.usage.drawn.includes('tag') && s7.specs.drawn.includes('tag'), `state: drawn since, the reasons are gone (${JSON.stringify([s7.usage, s7.specs])})`);
  // While a write holds the file it reads nothing, so the panel keeps the last answer.
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'build-components', def: 'spinner' });
  const during = await state();
  ok(during?.busy === true && during.state === null, `state: during a run: it says the file is held, and reads nothing (${JSON.stringify(during)})`);
  // The run posts nothing that has the panel ask again on its own, so the host sends the answer it owes. (mutation:
  // `docsAgain` dropped from `guarded` → `state: after a run`)
  const t0 = Date.now(), owed = (m: any): boolean => m?.type === 'docs-state' && m.seq === stateSeq && !!m.state;
  while (!posted.some(owed) && Date.now() - t0 < 60_000) await new Promise((res) => realTimeout(res, 2));
  ok(posted.some(owed), 'state: after a run: the answer it put off is sent, with nothing asked again');
}

/* ── #4882 (Q-DX3 A): the offer's one save ───────────────────────────────────────────────────────────────── */
{
  // Back to a record with no choices: then the save "Add recommended docs" posts, typed here.
  await send({ type: 'doc-settings-save', settings: { panels: false, cover: false, styleGuide: { choice: 'none', list: [], added: [] }, usage: { choice: 'none', list: [] }, specs: { choice: 'none', list: [] } } }, ['doc-settings']);
  const layers = (): string => onPages().map((n) => String(n.id)).join(), was = layers(), versions = shim._versions.length, wrote: string[] = [];
  const set = (root as any).setSharedPluginData;
  (root as any).setSharedPluginData = (ns: string, k: string, v: string) => { wrote.push(k); set(ns, k, v); };
  const r = await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: { choice: 'all' }, usage: { choice: 'all', list: [] } }, add: 'new' }, ['doc-settings']);
  (root as any).setSharedPluginData = set;
  const got = record();
  ok(got.usage?.choice === 'all' && got.panelsAdded === true && got.coverAdded === true && got.styleGuide?.choice === 'all' && eq(got.specs, { choice: 'none', list: [] }) && r?.settings?.cover === true,
    `offer: the file keeps All style guides, All usage and the cover, and specs stay on None (${JSON.stringify(got)})`);
  ok(layers() === was && shim._versions.length === versions && wrote.filter((k) => /docSettings/.test(k)).length === 1, `offer: one write of the settings, no layer drawn or removed, and no version saved (${JSON.stringify(wrote)})`);
}

console.log(failed ? `\n\u274c ${failed} FAILED \u2014 ${executed} assertions executed` : `\n\u2705 ALL PASS \u2014 ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
