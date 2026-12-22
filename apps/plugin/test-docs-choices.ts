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
 *   6. `older file`: a record from before the choice, in a file holding a spec, reads as Chosen with that spec's component; opening
 *      writes nothing; the next run settles it, and a spec deleted after that is drawn again.
 *   7. `first run`: All in a file with no template: one run builds it and draws every spec, those of the sets it built too.
 *
 * INDEPENDENCE (docs/34): expected lists, words and counts are literals typed here. The place a spec takes is read off the usage
 * panel drawn there later, not from `panelSpot`.
 *
 * MUTATIONS, each failing by name: `specsRefusal` returning null -> `none: agent, one component`, `chosen: another component`; the
 * template not built (`specTemplate` skipped) -> `chosen: the step draws`; `keeps` reading All as the list -> `all: a set built
 * later`; `specPanelUnedited` answering true -> `none again: the edited spec`; `legacySpecs` left null -> `older file: reads`;
 * `settleSpecs` not saving -> `older file: settled`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { readPanelTag, type PNode } from './src/doc-panel';
import { readSpecTag } from './src/spec-tag';
import { themePlans } from './src/apply-theme';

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
// #4892: the variables as a live set (`liveVars`), so one arm can model a file Theme has not run on, then put them back.
const THEME_VARS = [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
const themeVars = new Set(THEME_VARS);
const shim = makeShim({
  // The sets on the pages themselves, whose parent and place a spec needs (#5412).
  liveSets: true,
  liveVars: themeVars,
  // …and every text style the theme makes, which `_Doc-block` takes (`title/…`, `body/…`, `label/…`).
  styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root)), ...themePlans(brand).textPlan.map((r) => r.name)])],
  effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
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
const setNamed = (name: string): boolean => onPages().some((n) => n.type === 'COMPONENT_SET' && n.name === name);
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
const drawDue = async (): Promise<any> => send({ type: 'draw-specs', due: true }, ['component-update-result']);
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
  ok(setNamed('_Doc-block') && names(usagePanels()) === '' && record()?.panels === false, `chosen: #5412 the template is built and no usage panel is added (${names(usagePanels())})`);
  ok((await fileRead())?.specs === undefined, 'chosen: with it drawn, Update file lists no specs');
}
const stood = { x: specs().badge?.x, y: specs().badge?.y };

/* -- 3. all -- */
{
  const v = (await agent('docs-select', { output: 'specs', choice: 'all' })).verdict;
  const f = await fileRead();
  ok(eq(v?.settings?.specs, { choice: 'all', list: ['badge'] }) && eq([...(f?.specs ?? [])].sort(), ['divider', 'focus-ring', 'tag']), `all: the picks are remembered, and every other component in the file is due (${JSON.stringify(f?.specs)})`);
  await drawDue();
  await build('link');
  const later = (await fileRead())?.specs;
  ok(eq(later, ['link']), `all: a set built later is due too (${JSON.stringify(later)})`);
  await drawDue();
  ok(names(specs()) === 'badge,divider,focus-ring,link,tag' && (await fileRead())?.specs === undefined, `all: every one is drawn (${names(specs())})`);
}

/* -- 4. none again, and back -- */
{
  const page = pages.find((p) => p.children.includes(specs().badge as Node))!;
  const own = shim.createFrame() as Node; (own as { name?: string }).name = "designer's sketch"; page.appendChild(own);
  const edited = specs().badge, drawn = Object.keys(specs()).length;
  editWords(edited, 'Ask before using this one');
  const early = (await agent('panels-clean', { of: 'specs', confirm: true })).verdict;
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
  ok(['divider', 'link', 'tag'].every((id) => specs()[id]) && specs().badge === edited && wordsIn(edited, 'Ask before using this one') && onPages().includes(own),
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

/* -- 5. usage panels -- */
{
  const v = (await agent('docs-select', { output: 'usage-panels', add: ['badge'] })).verdict;
  const f = await fileRead();
  ok(v?.settings?.panels === true && eq(v.settings.usage, { choice: 'chosen', list: ['badge'] }) && eq(v.settings.specs, { choice: 'all', list: ['badge'] }), `usage: Badge is picked, and the specs' choice is untouched (${JSON.stringify(v?.settings)})`);
  ok(eq(f?.unpaneled, ['badge']) && eq((await groups()).panels, ['badge']), `usage: Update file lists Badge's panel alone, for the panel and an agent (${JSON.stringify(f?.unpaneled)})`);
  await update(['badge']);
  const p = usagePanels().badge as { x?: number; y?: number; width?: number } | undefined, s = specs().badge as { x?: number; y?: number };
  ok(names(usagePanels()) === 'badge' && p?.x === stood.x && p?.y === stood.y, `#5412 the usage panel drawn later lands where the spec stood (${p?.x},${p?.y} vs ${stood.x},${stood.y})`);
  ok(s.x === Number(p?.x) + Number(p?.width) + 40 && s.y === p?.y, `#5412 the spec moves beside it (${s.x} vs ${Number(p?.x) + Number(p?.width)} + 40)`);
  await build('avatar');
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
  await update(['badge']);
  ok(names(usagePanels()) === 'badge,tag' && usagePanels().tag === edited, `usage: and drawn, with the edited panel still there (${names(usagePanels())})`);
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
  const add = (await agent('panels-add')).verdict;
  ok(add?.settings?.panels === true && add.settings.usage?.choice === 'all', `stale save: an add brings usage panels back (${JSON.stringify(add?.settings?.usage)})`);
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
  // The template and the sets it is made from are built by the same run, and All keeps them too. (mutation: the targets not
  // picked again after `specTemplate` → `first run: nothing is left`)
  freshFile();
  await send({ type: 'file-setup' }, ['file-setup-result']);
  await build('badge');
  await build('divider');
  await agent('docs-select', { output: 'specs', choice: 'all' });
  ok(eq((await fileRead())?.specs, ['badge', 'divider']) && !setNamed('_Doc-block'), 'first run: Badge and Divider are listed, with no template in the file');
  await drawDue();
  ok(names(specs()) === 'badge,divider,focus-ring,tag' && (await fileRead())?.specs === undefined, `first run: nothing is left to draw after it (${names(specs())})`);
  // A layer where a spec goes: the command's last answer says it wasn't drawn. (mutation: the update's own verdict posted
  // last whatever the specs did → `not drawn: …`)
  const set = onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'tag')! as any, at = specs().tag as any;
  const own = shim.createFrame() as any; own.name = 'Notes'; own.resize(200, 80); set.parent.appendChild(own); own.x = at.x; own.y = at.y;
  at.remove();
  const seen = (await agent('update-file')).data?.updateFile, v = (await agent('update-file', { confirm: true, previewHash: seen?.previewHash })).verdict;
  ok(eq(seen?.groups?.specs, ['tag']) && v?.ok === false && !specs().tag && /"Notes" sits where the panel goes/.test(String(v?.summary)), `not drawn: an agent's Update file ends on the spec it couldn't draw (${said(v)})`);
}

console.log(failed ? `\n\u274c ${failed} FAILED \u2014 ${executed} assertions executed` : `\n\u2705 ALL PASS \u2014 ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
