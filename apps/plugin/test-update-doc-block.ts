/**
 * USAGE SHEETS ON A FIRST RUN, THROUGH THE REAL `main.ts`, UNDER THE STRICT HOST (#3308, #4488): a fresh file, the owner's
 * five families ticked on Components (Button, Checkbox group, Icon, Link, Badge), then Update file.
 *
 *   npx tsx apps/plugin/test-update-doc-block.ts
 *
 * The owner's run once built five sets "with problems": usage was drawn from `_Doc-block`, which four other sets had to be
 * built for. Usage sheets need only the page Set up file makes, so every set gets its usage and nothing is built for it. A
 * specs sheet still needs `_Doc-block`, which its own step builds (`test-docs-choices.ts`, `first run`).
 *
 *   0. `#4809 new file`: no Docs record, so no usage. `0b`: usage added, then an Update file with no other work. `0c`: with no theme.
 *   1. `panels/on`: Set up file, then each queued set posted once, in the queue's order. Each completes clean with its family's usage.
 *   2. `panels/off`: the same with usage off draws none.
 *   3. `#3467 label still warns`: with `_Label` gone the run is ⚠ for it alone, and the sheets are drawn.
 *   5. `agent` (#3467 Q1 A): the agent's `build-components`, through the dispatcher's own route (`ROUTES`), draws the sheets too.
 *   6. `setup incomplete` (#3467 Q3 A, Q4 A): the file's read lists what Set up file would build, by name: everything on
 *      a fresh file (not `_Doc-block`, which cannot be built yet); nothing once set up; `_Doc-block` only where a spec is kept and
 *      its four sets are in; each deleted template and cell set, with `setUp` still true; nothing again after Set up file.
 *   6b. `#4953`, 7. `#4928` (JOB 129, JOB 132): Popover, Menu and Page nav, sets of one member with no canvas furniture, get their
 *      usage from a build and from Update file, named under their own set.
 *   8. `#5898`: Badge's usage, due again, stays when Figma refuses the draw partway, which leaves nothing half-drawn, and is
 *      replaced otherwise, under a designer's note too.
 *
 * THE HOST is #3323's (`test-update-owner-run.ts`): the shared component shim with its strict default (#3215), a fresh
 * file's pages added as properties the host lacks, and the shim's own `liveRoot` search over every page (`pages`), so a
 * set that nests another finds it built. (`test-update-fresh.ts`'s patched search cannot build a nesting set: #3325.)
 *
 * INDEPENDENCE (docs/34): what is read is what `main.ts` posted and what is on the shim's pages; the expected orders,
 * names and lines are literals typed here.
 *
 * MUTATIONS, each failing by name: `drawDocPanel` asking for `_Doc-block` → `panels/on: every queued set's family …`, `agent: …`; the build ignoring the usage switch → `panels/off: no usage …`; `docBlockKept`
 * (`main.ts`) counting usage → `setup incomplete/usage alone`; the read's `_Doc-block` check dropped (`setup-incomplete.ts`) →
 * `setup incomplete/doc block`, `setup incomplete/deleted`; its "once it can be built" condition dropped → `setup
 * incomplete/fresh`; its furniture-template checks dropped → `setup incomplete/deleted`; the read not posted (`main.ts`
 * `fileSets`) → every `setup incomplete/…` arm that lists.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { groupsOf, toggleSets } from '../studio/src/state/component-groups';
import { badgeCount, checkScopeOf, defaultTicks, dueSetsOf, panelSetsOf, queuedOf, seenOf, stepsOf, updateDefsOf, type FileSets } from '../studio/src/state/update-file';
import { panelFamily, readPanelTag, type PNode } from './src/doc-panel';
import { catalogWith, writtenBy } from './run-builds';
import { leafForDef } from './src/file-taxonomy';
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
/** What Figma refuses while an arm asks it to (#5898). */
let refuse: { readonly createFrame?: 'always' } | undefined;
const shim = makeShim({
  get refuse() { return refuse; },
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


const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);
const rows = groupsOf(catalog).flatMap((s) => s.rows);
// The owner's ticks: the Buttons family's box (its four sets), and Checkbox group, Checkbox row, Icon, Link and Badge.
// #3306 (Q3306.2 A): a set a queued set nests is held, and a tick on it writes nothing, so Checkbox row and Icon are
// ticked first, as `test-update-owner-run.ts` does; the same nine sets reach the queue.
const TICKED: readonly (readonly string[])[] = [['icon'], ['checkbox-row'], rows.find((r) => r.label === 'Buttons')?.ids ?? [], ['checkbox-group'], ['link'], ['badge']];
let queue: string[] = [];
for (const ids of TICKED) { const t = toggleSets(catalog, ids, new Set(queue), []); if (t.on) queue = [...queue, ...t.ids]; }
const queued = queuedOf(catalog, { present: [] }, queue);

/** Every node on the file's pages. */
const onPages = (): Node[] => { const out: Node[] = []; const walk = (n: Node) => { out.push(n); for (const c of (n.children as Node[] | undefined) ?? []) walk(c); }; for (const p of pages) for (const c of p.children) walk(c); return out; };
const setNamed = (name: string): boolean => onPages().some((n) => n.type === 'COMPONENT_SET' && n.name === name);
const livePanels = (): string[] => onPages().flatMap((n) => { const t = readPanelTag(n as unknown as PNode); return t?.state === 'live' ? [t.def] : []; });
/** Back to a fresh file: one empty page, no data. The shim keeps its own counters, which no assertion reads. */
const freshFile = (): void => {
  pages.splice(0);
  first.children.splice(0);
  pages.push(first);
  first.parent = root;
  pluginData.clear(); sharedData.clear();
};
const fileRead = async (): Promise<any> => send({ type: 'file-sets-request' }, ['file-sets']);
const setUp = async (arm: string): Promise<void> => {
  const r = await send({ type: 'file-setup' }, ['file-setup-result']);
  ok(r?.type === 'file-setup-result' && r.ok === true, `${arm}: Set up file answers ok (${said(r)})`);
};
const build = async (id: string): Promise<any> => send({ type: 'build-components', def: id }, ['component-result']);

console.log("Usage panels on a first run: the owner's selection, Update file (#3308 Q3308.3 A)");

const fixedOn = (o: object, k: string): boolean => { const d = Object.getOwnPropertyDescriptor(o, k); return !!d && typeof d.value === 'function' && d.writable === false && d.configurable === false; };
ok(fixedOn(shim, 'getNodeByIdAsync') && fixedOn(root, 'findAllWithCriteria'), 'fixture: the strict host: the host\'s and the root\'s methods are fixed');
ok(JSON.stringify(queued) === JSON.stringify(['button', 'button-destructive', 'button-group', 'button-neutral', 'link', 'badge', 'checkbox-group', 'checkbox-row', 'icon']),
  `fixture: the owner's ticks queue nine sets (${queued.join(', ')})`);

/* ── 0. a new file: no usage panels added (#4809, owner decision 2026-12-03, item 1) ──────────────────────────────── */
// No Docs record at all, as a new file has. The panel's build and the agent's `build-components` each build only the set asked for and the sets it nests: no
// Badge, Tag, List item or Divider for `_Doc-block`, no `_Doc-block`, no panel, and no "No usage sheets drawn" note.
// MUTATIONS: no record (or an old one) read as added whatever the file holds (`storedDocSettingsOf`'s `hasPanels` for
// `true`) → every `#4809 new file: …` arm; the build ignoring the added state (`panelsAdded` true in `main.ts`) →
// `#4809 new file: dialog …` and `#4809 new file: agent …`.
{
  await setUp('#4809 new file');
  const r = await build('link');
  const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
  ok(r?.type === 'component-result' && r.completed === true && r.ok === true && !lines.some((l) => l.startsWith('No usage sheets drawn') || l.includes('_Doc-block')),
    `#4809 new file: dialog: Link's build is clean and names no _Doc-block (${said(r)} ${JSON.stringify(lines.filter((l) => l.includes('_Doc-block') || l.startsWith('No usage')))})`);
  ok(!['badge', 'tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block') && livePanels().length === 0,
    `#4809 new file: dialog: no Badge, Tag, List item, Divider or _Doc-block, and no usage panel (${['badge', 'tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'}; ${livePanels().length} panels)`);
  const f = await fileRead();
  ok(f?.type === 'file-sets' && !('unpaneled' in f) && f.addablePanels === 2,
    `#4809 new file: the read lists no panel to draw, and counts the two sets the add would give a panel, Link and the Focus Ring it nests (${JSON.stringify({ unpaneled: f?.unpaneled, addablePanels: f?.addablePanels })})`);
  const posts: any[] = [];
  const sink = { post: (m: unknown) => { posts.push(m); }, data: () => undefined };
  await ROUTES['build-components']({ v: 1, id: 'agent-4809', cmd: 'build-components', args: { def: 'badge' }, issuedAt: new Date().toISOString() } as never, mainModule.ACTIONS, sink, {} as never);
  const a = posts.find((m) => m?.type === 'component-result');
  ok(a?.completed === true && a?.ok === true && setNamed('badge') && !['tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block') && livePanels().length === 0,
    `#4809 new file: agent: build-components badge builds Badge alone: no Tag, List item, Divider or _Doc-block, and no panel (${said(a)}; ${['tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'}; ${livePanels().length} panels)`);
  ok(JSON.parse(sharedData.get('prism3:prism3:docSettings') ?? 'null')?.panelsAdded === false,
    `#4809 new file: the build keeps "not added" in the file's record, so the next build reads it there (${sharedData.get('prism3:prism3:docSettings')})`);
}

/* ── 0b. the owner's Mac check, step 4–5: Add, then a panels-only Update file (#4809, JOB 124) ─────────────────────── */
// A new file, Link built with no panel, then Docs' add. The Mac run listed Link and Focus Ring as Due (reason panel) and
// the badge rose by two, then Update file drew nothing: "this file has no _Doc-block", on every run after it, since
// the panels were drawn from a template the file didn't have. Usage sheets need only the page Set up file makes (#4488). Here
// the run is Update file's own, from the panel's functions over the plugin's answers: the Usage panels group lists the two,
// the badge rises by one, and the run is one update, which draws both and adds no other set.
// MUTATIONS: `dueOf`'s format credit reading a set with no panel again (its `unpaneled` skip, `as-built-ledger.ts`) →
// `#4809 panels-only: after the add …` and `… the badge …`; the draw asking for a set the file lacks → `#4809 panels-only: the
// update draws …`.
{
  freshFile();
  await setUp('#4809 panels-only');
  const b = await build('link');
  ok(b?.completed === true && b?.ok === true && livePanels().length === 0 && !setNamed('_Doc-block'),
    `#4809 panels-only: Link built before the add: no panel, no _Doc-block (${said(b)}; ${livePanels().length} panels)`);
  const saved = await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  ok(saved?.settings?.panels === true, `#4809 panels-only: the add saves panels added (${JSON.stringify(saved?.settings)})`);
  const f = await fileRead();
  const live = await send({ type: 'due-request', seq: 4809 }, ['file-due']);
  ok(JSON.stringify(f?.unpaneled) === '["focus-ring","link"]' && f?.due?.link?.state === 'current' && f?.due?.['focus-ring']?.state === 'current'
    && JSON.stringify(live?.due?.link) === '{"state":"current"}' && JSON.stringify(live?.due?.['focus-ring']) === '{"state":"current"}',
    `#4809 panels-only: after the add, Link and Focus Ring have no panel and read current, not Due for their panel, in the read and the badge's recount (${JSON.stringify({ unpaneled: f?.unpaneled, link: f?.due?.link, focus: f?.due?.['focus-ring'], liveLink: live?.due?.link, liveFocus: live?.due?.['focus-ring'] })})`);
  const view: FileSets = { present: f?.present ?? [], setUp: f?.setUp === true, error: null, due: f?.due ?? {}, ...(f?.unpaneled ? { unpaneled: f.unpaneled, panelLeads: f.panelLeads } : {}) };
  const liveView = { present: live?.present ?? [], theme: false, error: null, due: live?.due ?? {}, ...(live?.unpaneled ? { unpaneled: live.unpaneled, panelLeads: live.panelLeads } : {}) };
  const panelSets = panelSetsOf(catalog, view, []);
  ok(JSON.stringify(panelSets) === '["focus-ring","link"]' && dueSetsOf(catalog, view).length === 0,
    `#4809 panels-only: after the add, the Usage panels group lists Link and Focus Ring, and Due lists nothing (${JSON.stringify({ panels: panelSets, due: dueSetsOf(catalog, view) })})`);
  ok(badgeCount(catalog, view, null, []) === 1 && badgeCount(catalog, view, liveView, []) === 1,
    `#4809 panels-only: after the add, the badge counts one item, from the read and the recount (${badgeCount(catalog, view, null, [])}, ${badgeCount(catalog, view, liveView, [])})`);
  // Update file opens: the group ticked, the check reads its sets, and the run is planned from the answer.
  const t = defaultTicks(catalog, view, []);
  const scope = checkScopeOf(dueSetsOf(catalog, view), t, panelSets);
  const answered = await send({ type: 'update-check-request', defs: scope }, ['update-check']);
  const updatable = updateDefsOf(t, answered ?? { sets: [] }, panelSets);
  const steps = stepsOf({ ...t, update: new Set(updatable) }, view, []);
  ok(t.panels && JSON.stringify(updatable) === '["focus-ring","link"]' && JSON.stringify(steps) === '["update"]',
    `#4809 panels-only: the run is one update of Link and Focus Ring (${JSON.stringify({ ticked: t.panels, updatable, steps })})`);
  // The update step: checked again, held against what was reviewed, then applied. This host reads the sets it built as another's, so
  // what the update draws is `#4928 drawn`'s to hold.
  const again = await send({ type: 'update-check-request', defs: updatable }, ['update-check']);
  const seen = seenOf(updatable, answered?.sets ?? [], again?.sets ?? []);
  ok(!!again && updatable.length > 0 && updatable.every((d) => seen[d]?.[0] === again.sets.find((c: any) => c.def === d)?.hash),
    `#4809 panels-only: the update's check again reads Link and Focus Ring as reviewed (${JSON.stringify((again?.sets ?? []).map((c: any) => [c.def, c.hash, (answered?.sets ?? []).find((x: any) => x.def === c.def)?.hash]))})`);
  const u = await send({ type: 'update-sets', defs: updatable, previewHash: again?.previewHash, handEdits: 'keep', seen }, ['component-update-result']);
  const lines: string[] = Array.isArray(u?.lines) ? u.lines : [];
  ok(u?.type === 'component-update-result' && u.ok === true && !lines.some((l) => l.startsWith('No usage sheets drawn'))
    && !['badge', 'tag', 'list-item', 'divider', '_Doc-block'].some(setNamed), `#4809 panels-only: the update runs, says nothing of a page or set the sheets lack, and adds no set and no _Doc-block (${said(u)})`);
}

/* ── 0c. an unthemed file, panels added, no Theme step (#4892) ─────────────────── */
// In a file with no variables and no text styles, the scoped check reads Link and Focus Ring as blocked by the theme, and
// `updateDefsOf` keeps only the panel sets the check does not block, so the run has no step. Once Theme has run (the
// variables and styles put back), the same plan is one update. Expected values typed by hand.
// MUTATION: `updateDefsOf` keeping a panel set the check blocks (its `!c.blocked` dropped, `update-file.ts`) →
// `#4892 unthemed: the run …`.
{
  freshFile();
  const textStyles = (await shim.getLocalTextStylesAsync()) as unknown[];
  const keptStyles = textStyles.splice(0);
  themeVars.clear();
  try {
    await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
    await setUp('#4892 unthemed');
    const b = await build('link');
    for (const n of onPages().filter((x) => readPanelTag(x as unknown as PNode))) detach(n);
    ok(b?.completed === true && setNamed('link') && !setNamed('_Doc-block'),
      `#4892 unthemed: fixture: Link built in a file with no theme, with no _Doc-block (${said(b)})`);
    const f = await fileRead();
    const view: FileSets = { present: f?.present ?? [], setUp: f?.setUp === true, error: null, due: f?.due ?? {}, ...(f?.unpaneled ? { unpaneled: f.unpaneled, panelLeads: f.panelLeads } : {}) };
    const panelSets = panelSetsOf(catalog, view, []);
    const t = defaultTicks(catalog, view, []);
    const answered = await send({ type: 'update-check-request', defs: checkScopeOf(dueSetsOf(catalog, view), t, panelSets) }, ['update-check']);
    const blocked = (answered?.sets ?? []).filter((c: any) => c.blocked && c.themeBlocked).map((c: any) => c.def).sort();
    const updatable = updateDefsOf(t, answered ?? { sets: [] }, panelSets);
    const steps = stepsOf({ ...t, update: new Set(updatable) }, view, []);
    ok(t.panels && !t.theme && JSON.stringify(panelSets) === '["focus-ring","link"]' 
      && JSON.stringify(blocked) === '["focus-ring","link"]' && JSON.stringify(updatable) === '[]' && !steps.length,
      `#4892 unthemed: the run, Theme unticked, updates no panel set the check blocks on the theme (${JSON.stringify({ panels: t.panels, theme: t.theme, panelSets, blocked, updatable, steps })})`);
  } finally {
    for (const v of THEME_VARS) themeVars.add(v);
    textStyles.push(...keptStyles);
  }
  // Theme has run: the next Update file's plan is the update.
  const f2 = await fileRead();
  const view2: FileSets = { present: f2?.present ?? [], setUp: f2?.setUp === true, error: null, due: f2?.due ?? {}, ...(f2?.unpaneled ? { unpaneled: f2.unpaneled, panelLeads: f2.panelLeads } : {}) };
  const panelSets2 = panelSetsOf(catalog, view2, []);
  const t2 = defaultTicks(catalog, view2, []);
  const answered2 = await send({ type: 'update-check-request', defs: checkScopeOf(dueSetsOf(catalog, view2), t2, panelSets2) }, ['update-check']);
  const updatable2 = updateDefsOf(t2, answered2 ?? { sets: [] }, panelSets2);
  const steps2 = stepsOf({ ...t2, update: new Set(updatable2) }, view2, []);
  ok(JSON.stringify(updatable2) === '["focus-ring","link"]' && JSON.stringify(steps2) === '["update"]', `#4892 unthemed: once Theme has run, the next run updates both (${JSON.stringify({ updatable: updatable2, steps: steps2 })})`);
}

/** #6631: `run-builds.ts` names the sets the real `main.ts` just built for this message, in its order. */
const heldTo = (at: string, file: Parameters<typeof writtenBy>[1], def: string, r: any): void => {
  const said6631 = writtenBy(catalogWith(brand), file, [{ type: 'build-components', def }]).map((x) => x.id);
  ok(JSON.stringify(said6631) === JSON.stringify([...(r?.alsoBuilt ?? []), def]), `#6631 ${at}: run-builds.ts says what main.ts built for ${def} (${said6631.join(', ')}; built ${[...(r?.alsoBuilt ?? []), def].join(', ')})`);
};
/* ── 1. panels on ─────────────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  // #4809: added in Docs, as the add saves it.
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('panels/on');
  for (const [i, id] of queued.entries()) {
    const r = await build(id);
    const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
    ok(r?.type === 'component-result' && r.completed === true && r.ok === true && !lines.some((l) => l.startsWith('No usage')),
      `panels/on: sets/${id}: completed, clean, with its sheets (${said(r)}; ${JSON.stringify(lines.filter((l) => l.startsWith('No usage')))})`);
    // #3359: what it built first is sent as data, the ids the panel's run skips. Literal: what Button nests, and nothing for its
    // sheets. (mutation: `main.ts` not sending `alsoBuilt` → this arm)
    if (i === 0) ok(lines.includes('Also built: icon, spinner, focus-ring') && JSON.stringify(r?.alsoBuilt) === JSON.stringify(['icon', 'spinner', 'focus-ring']),
      `panels/on: sets/${id}: names what it built first, as a line and as data (${JSON.stringify(r?.alsoBuilt ?? null)})`);
    // #6631: `run-builds.ts` tells Updates' random check (Chrome section 6631-any) what a run builds. It has to say what `main.ts` did.
    if (i === 0) heldTo('panels/on', { present: [], template: false }, id, r);
  }
  ok(!['tag', 'list-item', '_Doc-block'].some(setNamed), `panels/on: nothing is built for the sheets: no Tag, List item or _Doc-block (${['tag', 'list-item', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  const panels = livePanels();
  const leads = [...new Set(queued.flatMap((id) => { const fam = panelFamily(id); return fam ? [fam.lead] : []; }))];
  ok(JSON.stringify(leads) === JSON.stringify(['button', 'link', 'badge', 'checkbox-row']) && leads.every((l) => panels.includes(l)),
    `panels/on: every queued set's family has its usage: ${leads.join(', ')} (live: ${panels.join(', ')})`);
}

/* ── 2. panels off ────────────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  const saved = await send({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  ok(saved?.settings?.panels === false, `panels/off: Documentation's usage panels are off (${JSON.stringify(saved?.settings)})`);
  await setUp('panels/off');
  for (const id of queued) {
    const r = await build(id);
    ok(r?.type === 'component-result' && r.completed === true, `panels/off: sets/${id}: completed (${said(r)})`);
  }
  ok(!['tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block'),
    `panels/off: nothing extra: no Tag, List item, Divider or _Doc-block (${['tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  ok(livePanels().length === 0, `panels/off: no usage panel drawn (${livePanels().length})`);
}

/* ── 3. a file with no `_Label` ─────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('no label');
  // `_Label` keeps Q284.3 A's warning: a build with the label template gone is ⚠, not ok, for `_Label` alone.
  const fc = pages.find((p) => p.name === '↳ File Components');
  const label = fc?.children.find((n) => n.type === 'COMPONENT_SET' && n.name === '_Label');
  if (label) detach(label);
  const w = await build('link');
  ok(!!label && w?.ok === false && String(w?.headline).startsWith('⚠') && livePanels().includes('link')
    && JSON.stringify((w?.causes ?? []).filter((c: any) => c.subject === 'link').map((c: any) => [c.kind, c.reasons])) === JSON.stringify([['warn', ['No canvas labels drawn: this file has no _Label component. Run Set up file, then build again.']]]),
    `#3467 label still warns: with no _Label, the build is ⚠ and not ok, Link's cause the label line, and its sheets are drawn (${said(w)} ${JSON.stringify(w?.causes)})`);
}

/* ── 5. the agent's build draws the sheets too (#3467 Q1 A) ─────────────────────────────────────────────────── */
{
  freshFile();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('agent');
  // The bridge's and the mailbox's route, as the dispatcher runs it, into the plugin's own action table.
  const posts: any[] = [];
  const sink = { post: (m: unknown) => { posts.push(m); }, data: () => undefined };
  const command = { v: 1, id: 'agent-1', cmd: 'build-components', args: { def: 'link' }, issuedAt: new Date().toISOString() };
  await ROUTES['build-components'](command as never, mainModule.ACTIONS, sink, {} as never);
  const r = posts.find((m) => m?.type === 'component-result');
  const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
  ok(r?.completed === true && r?.ok === true && String(r?.headline).startsWith('✓'), `agent: build-components link: completed, clean (${said(r)})`);
  ok(lines.includes('Also built: icon, focus-ring') && !setNamed('_Doc-block') && JSON.stringify(livePanels().sort()) === '["focus-ring","link"]',
    `agent: build-components link: builds what Link nests and nothing for its sheets, which it draws (${JSON.stringify(lines.filter((l) => l.startsWith('Also built')))}; ${livePanels().sort().join(', ')})`);
}

/* ── 5b. old Docs records (#4809, owner decision 2026-12-03, item 2) ───────────────────────────────────────────── */
// A record as a plugin from before #4809 wrote it (the old switch, `panels: true`) in a file with no panel counts as not
// added. (An old record in a file WITH panels counts as added: that arm is in `test-build-completed.ts`, whose shim's
// census sees panel frames; this shim's search finds none.) MUTATION: a legacy record read as added whatever the file
// holds (`hasPanels` ignored, true) → `#4809 old record, no panels: …`.
{
  freshFile();
  sharedData.set('prism3:prism3:docSettings', JSON.stringify({ panels: true, cover: true, styleGuide: null }));
  await setUp('#4809 old record, no panels');
  const r = await build('badge');
  ok(r?.completed === true && livePanels().length === 0 && !setNamed('_Doc-block') && JSON.parse(sharedData.get('prism3:prism3:docSettings') ?? 'null')?.panelsAdded === false,
    `#4809 old record, no panels: an old record in a file with no panel counts as not added: no panel, no _Doc-block, and "not added" kept (${said(r)}; ${sharedData.get('prism3:prism3:docSettings')})`);
}

/* ── 6. the setup-incomplete read (#3467 Q3 A, Q4 A) ─────────────────────────────────────────────────────────── */
{
  freshFile();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  const before = await fileRead();
  ok(before?.setUp === false && JSON.stringify(before?.setupIncomplete) === JSON.stringify(['↳ File Components', '_Section-header', '_Headings', '_Label', '_inverse-backdrop']),
    `setup incomplete/fresh: a fresh file is not set up, and the read lists every piece setup builds, _Doc-block not yet buildable (${JSON.stringify(before?.setupIncomplete)})`);
  await setUp('setup incomplete');
  const done = await fileRead();
  ok(done?.setUp === true && !('setupIncomplete' in done), `setup incomplete/set up: after Set up file, nothing is listed (${JSON.stringify(done?.setupIncomplete)})`);
  // The four sets, and specs kept, which are drawn from `_Doc-block`: it can now be built, so it is listed; the file is still set
  // up. With usage sheets kept and no spec, nothing needs it.
  for (const id of ['badge', 'tag', 'list-item', 'divider']) await build(id);
  const usageOnly = await fileRead();
  ok(!('setupIncomplete' in usageOnly), `setup incomplete/usage alone: usage sheets need no _Doc-block, so it isn't listed (${JSON.stringify(usageOnly?.setupIncomplete)})`);
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: null, styleGuide: null, specs: { choice: 'all', list: [] } } }, ['doc-settings']);
  const ready = await fileRead();
  ok(ready?.setUp === true && JSON.stringify(ready?.setupIncomplete) === JSON.stringify(['_Doc-block']),
    `setup incomplete/doc block: with Badge, Tag, List Item, Divider and the theme in the file, _Doc-block is listed, and isSetUp is unchanged (${JSON.stringify({ setUp: ready?.setUp, list: ready?.setupIncomplete })})`);
  // #5826: with usage and specs set to None, no part of the file needs `_Doc-block`, so it is not listed; back to All, it is.
  // (mutation: `docBlockKept` answering true → `setup incomplete/none kept`)
  await send({ type: 'doc-settings-save', settings: { panels: false, usage: { choice: 'none', list: [] }, cover: null, styleGuide: null, specs: { choice: 'none', list: [] } } }, ['doc-settings']);
  const noneKept = await fileRead();
  ok(noneKept?.setUp === true && !('setupIncomplete' in noneKept), `setup incomplete/none kept: with no usage panel and no spec kept, _Doc-block is not listed (${JSON.stringify(noneKept?.setupIncomplete)})`);
  await send({ type: 'doc-settings-save', settings: { panels: true, usage: { choice: 'all', list: [] }, cover: null, styleGuide: null, specs: { choice: 'all', list: [] } } }, ['doc-settings']);
  // Two of setup's pieces deleted: each is listed by name, and the file still counts as set up (P8).
  const fc = pages.find((p) => p.name === '↳ File Components');
  for (const name of ['_Label', '_inverse-backdrop']) { const n = fc?.children.find((c) => c.name === name); if (n) detach(n); }
  const gone = await fileRead();
  ok(gone?.setUp === true && JSON.stringify(gone?.setupIncomplete) === JSON.stringify(['_Label', '_inverse-backdrop', '_Doc-block']),
    `setup incomplete/deleted: deleted templates are listed in setup's order, and the file still counts as set up (${JSON.stringify({ setUp: gone?.setUp, list: gone?.setupIncomplete })})`);
  // Set up file puts them all back, and the read lists nothing again.
  await setUp('setup incomplete/again');
  const back = await fileRead();
  ok(back?.setUp === true && !('setupIncomplete' in back) && ['_Label', '_inverse-backdrop', '_Doc-block'].every((n) => onPages().some((x) => x.name === n)),
    `setup incomplete/repaired: Set up file builds what was listed, and the read lists nothing (${JSON.stringify(back?.setupIncomplete)})`);
}

/* ── 6b. a build draws the panel of a set with no furniture (#4953) ───────────────────────────────────────────────── */
// Popover, Menu and Page nav are each a set of one member that leads its family, with no canvas furniture, and `buildOne`
// drew a panel only beside the furniture it drew: each built ✓ with no panel, listed as missing until the next Update
// file. Popover comes first, in a file with no other set for its sheets. The
// defs, and the one drawing each under its set, are literals typed here. The census, a second build and a deleted set are
// in `test-build-completed.ts` (`#4953 …`): this host's search finds no panel frame.
// MUTATION: the build drawing a panel only beside furniture again (`beside` = `drawn`, `main.ts`) → `#4953 built: …` for
// each set.
{
  freshFile();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('#4953');
  const setOf = (def: string): Node | undefined => onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === def);
  const panelsOf = (def: string): Node[] => onPages().filter((n) => { const t = readPanelTag(n as unknown as PNode); return t?.state === 'live' && t.def === def; });
  const beside = (def: string): boolean => {
    const set = setOf(def), ps = panelsOf(def);
    return !!set && ps.length === 1 && readPanelTag(ps[0] as unknown as PNode)?.set === set.id && ps[0].parent === set.parent
      && Number(ps[0].x) === Number(set.x) && Number(ps[0].y) === Number(set.y) + Number(set.height) + 160;
  };
  for (const id of ['popover', 'menu', 'page-nav']) {
    const r = await build(id);
    const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
    ok(r?.completed === true && r?.ok === true && beside(id) && !lines.some((l) => l.startsWith('No usage sheet')),
      `#4953 built: ${id}'s build draws its usage once, 160 under its set and left in line (${said(r)}; ${panelsOf(id).length} panels)`);
  }
}

/* ── 7. Popover's and Menu's usage panels on an existing file (#4928, JOB 129 and JOB 132) ────────────────────────── */
// The owner's Mac, on a duplicate of the template: Update file listed usage panels for Popover and Menu, and the run drew
// neither; its only panel line was Veil's. Popover and Menu are each a set of one member, so they have no canvas
// furniture (#4008, #4007), and both the check and the apply reached a usage panel only through the furniture. So the
// census listed the two panels, the check read both sets up to date, and the run drew nothing for them.
// Here: the file holds Popover and Menu with no panel, and Veil with its own. Then Update file over the three, as the Mac
// ran it. Popover and Menu are due, each gets its panel beside its own set, and the run names each under its own set.
// Veil's line is its own panel's (on the Mac Veil was due for its settings), never one credited for another set.
// Expected values are literals.
// THE HOST: the run's read searches a page at a time when each page has its own search (`run-read.ts`), as
// `test-update-kept-main.ts`'s pages do. These pages get one here, after the builds, so the update reads the sets the
// builds made and not the shim's stand-ins. This arm runs last, so no arm above reads a page with it.
// MUTATIONS: the check reading a panel only for a set with furniture again (`update-plan.ts`, its `|| t.doc`) →
// `#4928 check: …` and `#4928 run: …`; the apply drawing a panel only beside furniture again (`furnishUpdate`'s
// `labeled` skip, `canvas-furniture.ts`) → `#4928 drawn: …` and `#4928 after: …`.
{
  freshFile();
  await setUp('#4928');
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  // Every set Popover and Menu nest, each in its own build, before
  // them: the Mac's file had them all long before this run. Built as Popover's and Menu's own "Also built", a nested set
  // gains its properties in the same run its parent's instances are made, and this host (`propsListedNextTurn`, #4900)
  // lists them on those instances only once the thread has been handed back. Whether it has, inside one build, rests on
  // the wall clock (`PACE_MS`), so the parent's as-built record could miss them and the check read every nested item as
  // edited by hand: green here, red on a slower or faster runner (the merge group of #4963). Each build its own message,
  // a turn passes between them. Checked both ways: `PACE_MS` set to 1e9 (never hands back) and to 5.
  // #4953: Popover and Menu are built with the panels off, so the file holds them with no panel, as one built before
  // #4953 does: their build now draws it.
  const panelsSet = (on: boolean) => send({ type: 'doc-settings-save', settings: { panels: on, cover: true, styleGuide: null, usage: { choice: on ? 'all' : 'none', list: [] } } }, ['doc-settings']);
  for (const id of ['badge', 'spinner', 'button', 'flush-icon-button', 'button-group', 'menu-item', 'popover', 'menu', 'veil']) {
    if (id === 'popover') await panelsSet(false);
    if (id === 'veil') await panelsSet(true);
    const r = await build(id);
    ok(r?.completed === true && r?.ok === true, `#4928 fixture: ${id} built, clean (${said(r)})`);
  }
  const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
  for (const pg of pages) Object.assign(pg, { findAllWithCriteria(c: { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) {
    return below(pg).filter((n) => (!c.types || c.types.includes(String(n.type)))
      && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as { getSharedPluginData?(ns: string, k: string): string }).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
  } });
  const f = await fileRead();
  ok(livePanels().includes('veil') && !livePanels().includes('popover') && !livePanels().includes('menu') && JSON.stringify(f?.unpaneled) === '["popover","menu"]',
    `#4928 fixture: the Mac's file: Veil has its panel, Popover and Menu have none, and the census lists those two (${JSON.stringify({ live: livePanels(), unpaneled: f?.unpaneled })})`);
  const defs = ['veil', 'popover', 'menu'];
  const c = await send({ type: 'update-check-request', defs }, ['update-check']);
  const upToDate = JSON.stringify(Object.fromEntries((c?.sets ?? []).map((x: any) => [x.def, x.upToDate])));
  // Veil's own state is not asserted: in this host every set reads due straight after its build (Badge and Tag too).
  ok((c?.sets ?? []).length === 3 && (c?.sets ?? []).every((x: any) => !x.blocked) && /"popover":false,"menu":false/.test(upToDate),
    `#4928 check: Update file's check reads Popover and Menu due for their panels, not up to date (${upToDate})`);
  const u = await send({ type: 'update-sets', defs, previewHash: c?.previewHash, handEdits: 'keep' }, ['component-update-result']);
  const lines: string[] = Array.isArray(u?.lines) ? u.lines : [];
  const said3 = JSON.stringify(lines.filter((l) => /^(popover|menu):/.test(l)));
  ok(u?.ok === true && said3 === '["popover: 1 usage sheet drawn.","menu: 1 usage sheet drawn."]',
    `#4928 run: the run names Popover's and Menu's panels, each under its own set (${said(u)} ${said3})`);
  // Each panel beside its own set: tagged with that set's id, and on that set's page.
  const beside = (def: string): boolean => {
    const set = onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === def);
    const ps = onPages().filter((n) => { const t = readPanelTag(n as unknown as PNode); return t?.state === 'live' && t.def === def; });
    return !!set && ps.length === 1 && readPanelTag(ps[0] as unknown as PNode)?.set === set.id && ps[0].parent === set.parent;
  };
  ok(beside('popover') && beside('menu') && beside('veil'),
    `#4928 drawn: Popover, Menu and Veil each have one live panel, tagged with its own set and on that set's page (${JSON.stringify({ popover: beside('popover'), menu: beside('menu'), veil: beside('veil') })})`);
  const c2 = await send({ type: 'update-check-request', defs }, ['update-check']);
  const f2 = await fileRead();
  const again = JSON.stringify(Object.fromEntries((c2?.sets ?? []).map((x: any) => [x.def, x.upToDate])));
  ok(again === '{"veil":true,"popover":true,"menu":true}' && Array.isArray(f2?.unpaneled ?? []) && (f2?.unpaneled ?? []).length === 0,
    `#4928 after: the next check reads all three up to date, and the census lists no panel to draw (${again}; ${JSON.stringify(f2?.unpaneled)})`);
}

/* ── 8. a panel whose new draw can't land stays (#5898) ───────────────────────────────────────────────────────────── */
// Badge's panel, drawn from an older plan, redrawn three ways through Update file: with a designer's note on it, with
// Figma refusing a frame partway, and with nothing in the way. Expected values are literals.
// MUTATIONS: the earlier panels removed before the draw again → `#5898 refused: …`; what already lay on them read as in their way
// (`sheetSpot`'s `was`) → `#5898 note: …`; the clean-up of a refused draw dropped → `#5898 refused, nothing left`.
{
  freshFile();
  await setUp('#5898');
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  const b = await build('badge');
  const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
  for (const pg of pages) Object.assign(pg, { findAllWithCriteria(c: { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) {
    return below(pg).filter((n) => (!c.types || c.types.includes(String(n.type)))
      && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as { getSharedPluginData?(ns: string, k: string): string }).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
  } });
  // A page keeps shared plugin data, as Figma's does: the draw records there what blocked it (`docPanelBlockers`).
  for (const pg of pages) { const data = new Map<string, string>(); Object.assign(pg, { getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); } }); }
  const set = onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'badge') as any;
  const mine = (): any[] => set.parent.children.filter((n: any) => { const t = readPanelTag(n as PNode); return t?.state === 'live' && t.def === 'badge'; });
  const first = mine()[0];
  ok(b?.completed === true && mine().length === 1, `#5898 fixture: Badge is built with its panel (${said(b)})`);
  // The Cover page is left out: each run redraws "About this library" there.
  const ids = (): string => pages.filter((p) => p.name !== 'Cover').flatMap((p) => p.children.map((n) => String(n.id))).sort().join();
  const update = async (): Promise<any> => {
    mine()[0].setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
    const c = await send({ type: 'update-check-request', defs: ['badge'] }, ['update-check']);
    return send({ type: 'update-sets', defs: ['badge'], previewHash: c?.previewHash, handEdits: 'keep' }, ['component-update-result']);
  };
  const dueNow = async (): Promise<string> => JSON.stringify((await fileRead())?.due?.badge);
  // Under a designer's note, the sheets are drawn again where they were, and the note stays on them (#4488, Q4488.3 A).
  const note = shim.createFrame() as any; note.name = 'Review note'; note.resize(200, 80); set.parent.appendChild(note); note.x = first.x; note.y = first.y;
  await update();
  ok(mine().length === 1 && mine()[0] !== first && mine()[0].x === first.x && mine()[0].y === first.y && note.x === first.x && note.y === first.y && await dueNow() === '{"state":"current"}',
    `#5898 note: with a note on them, the sheets are drawn again under it, and neither moves (${mine().length} live, ${mine()[0].x},${mine()[0].y})`);
  const old = mine()[0];
  const before = ids();
  // Refused from the first frame made after the panel's own, so a half-drawn "Badge usage" is on the open page.
  refuse = { get createFrame() { return onPages().some((n) => n.name === old.name && !readPanelTag(n as unknown as PNode)) ? 'always' as const : undefined; } };
  const u2 = await update();
  refuse = undefined;
  ok(mine().length === 1 && mine()[0] === old && (u2?.lines ?? []).some((l: string) => l.includes('The usage sheet for badge stays as it was: Figma refused the write (')), `#5898 refused: with the draw refused partway, the panel stays (${mine()[0] === old}; ${JSON.stringify(u2?.lines)})`);
  ok(ids() === before, `#5898 refused, nothing left: no half-drawn layer is on any page (${before.split(',').length} then ${ids().split(',').length} layers on the pages)`);
  const d3 = await dueNow();
  ok(d3 === '{"state":"due","reason":"panel"}', `#5898 refused, listed: the set stays listed for its panel (${d3})`);
  const u3 = await update();
  ok(mine().length === 1 && mine()[0] !== old && !set.parent.children.includes(old) && mine()[0].x === old.x && mine()[0].y === old.y, `#5898 clear: with nothing in the way, the new panel takes the old one's place (${mine().length} live; ${said(u3)})`);
  const d4 = await dueNow();
  ok(d4 === '{"state":"current"}', `#5898 clear, listed: once drawn, the set reads up to date (${d4})`);
  // Build draws the sheets too, and records the set before it does.
  const again = mine()[0];
  refuse = { get createFrame() { return onPages().some((n) => n.name === again.name && !readPanelTag(n as unknown as PNode)) ? 'always' as const : undefined; } };
  const b2 = await build('badge');
  refuse = undefined;
  const d5 = await dueNow();
  ok(mine()[0] === again && d5 === '{"state":"due","reason":"panel"}', `#5898 built, listed: Badge built again with its sheets refused keeps the ones it had, and is listed (${d5}; ${said(b2)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
