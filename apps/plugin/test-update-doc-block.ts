/**
 * #3308 (Q3308.3 A) — USAGE PANELS ON A FIRST RUN, THROUGH THE REAL `main.ts`, UNDER THE STRICT HOST: a fresh file, the
 * owner's five families ticked on Components (Button, Checkbox group, Icon, Link, Badge), then Update file.
 *
 *   npx tsx apps/plugin/test-update-doc-block.ts
 *
 * The owner's run built five sets "with problems", each for one reason: "No usage sheets drawn: this file has no
 * _Doc-block component". Set up file, the run's first step, cannot build `_Doc-block` until Badge, Tag, List item and
 * Divider exist. The owner chose A: with Documentation's usage panels on and no `_Doc-block`, Update file's run also
 * builds those four first (listed as "Also builds"), then `_Doc-block`, before the queued sets, so every queued set gets
 * its usage panel in one run. With the panels off nothing changes (#3311).
 *
 *   1. `panels/on`: Set up file, then the file's read (`file-sets`) names the four the file lacks. The panel's own
 *      functions list the three the queue does not hold as "Also builds" (`docBlockAlsoOf`) and put the queued Badge
 *      first (`runOrderOf`). Each set is posted once, as Update file's sets step posts it (`docBlock: true`), straight
 *      after the last answer. Every queued set completes clean, no answer carries a "No usage panel" line, the first
 *      names the sets it built first and `_Doc-block`, and each queued set's family has a live usage panel.
 *   2. `panels/off`: the same file shape, fresh, with Documentation's usage panels off: the same posts build none of
 *      Tag, List item and Divider, and no `_Doc-block`; the panel lists nothing as "Also builds" and keeps the queue's
 *      order.
 *   3. `no ask`: panels on, a build posted without the ask (the Components page's) builds none of them. Since #3467
 *      (Q2 A, Q5 A) that build is ok and ✓, its one cause a note naming this file's fix (`#3467 note`); with `_Label`
 *      gone too it is ⚠ for `_Label` alone (`#3467 label still warns`).
 *   4. `some held` (review S1): a file that already holds Badge, built with the panels off, then the panels on and Link
 *      queued. The file's read names only the three it lacks, "Also builds" lists them and not Badge, and Link's build
 *      builds them and `_Doc-block`, leaving the file's one Badge set as it was. The file's next read, now that it
 *      holds `_Doc-block`, posts no `docBlockLacks` at all.
 *
 *   5. `agent` (#3467 Q1 A): the agent's `build-components`, through the dispatcher's own route (`ROUTES`) into the
 *      plugin's action table, makes Update file's ask: Link's build builds Badge, Tag, List Item and Divider, then
 *      `_Doc-block`, and Link gets its usage panel.
 *   6. `setup incomplete` (#3467 Q3 A, Q4 A): the file's read lists what Set up file would build, by name: everything on
 *      a fresh file (not `_Doc-block`, which cannot be built yet); nothing once set up; `_Doc-block` once the four sets
 *      are in; each deleted template and cell set, with `setUp` still true; nothing again after Set up file.
 *
 *   7. `#4928` (JOB 129, JOB 132): an existing file holding Popover and Menu with no panel, and Veil with its own; then
 *      Update file over the three. Popover and Menu are sets of one member, with no canvas furniture, and the check and
 *      the apply reached a usage panel only through the furniture, so the census listed both panels and the run drew
 *      neither. Each is now read due, drawn beside its own set, and named under its own set in the run's lines.
 *
 * #4900 (JOB 128): the owner's Mac drew Tag's panel, the first one waiting, straight after building `_Doc-block`, and its
 * anatomy specimen kept the swap's Badge default: a new instance listed the template's Specimen property only from the
 * host's next turn. The host here does the same (`propsListedNextTurn`), and `0b` and `1` read each waiting panel's
 * specimen off the canvas (`specimensIn`). With that switch off, the build that drew them without waiting passes both.
 *
 * THE HOST is #3323's (`test-update-owner-run.ts`): the shared component shim with its strict default (#3215), a fresh
 * file's pages added as properties the host lacks, and the shim's own `liveRoot` search over every page (`pages`), so a
 * set that nests another finds it built. (`test-update-fresh.ts`'s patched search cannot build a nesting set: #3325.)
 *
 *   8. `#5898`: Badge's panel, due again, stays when a designer's note is over it or Figma refuses the draw partway, which
 *      leaves nothing half-drawn, and is replaced when nothing is in the way.
 *
 * INDEPENDENCE (docs/34): what is read is what `main.ts` posted and what is on the shim's pages; the expected orders,
 * names and lines are literals typed here.
 *
 * MUTATIONS, each failing by name: the build ignoring the ask (`blockFirst` false in `main.ts`) → `panels/on: sets/…`
 * and `panels/on: _Doc-block`; the ask ignoring the panels switch → `panels/off: nothing extra`; the panel's sets step
 * not asking (`postCurrent`) is held by the chrome arm, not here; `runOrderOf` keeping the queue's order → `panels/on:
 * run order`; `docBlockAlsoOf` ignoring the switch → `panels/off: also builds`; the file's read ignoring presence
 * (`fileSets`' `docBlockLacks` filter) → `some held: the file's read …` and `some held: also builds`; the block-first
 * loop ignoring presence (its `presentNames` skip) → `some held: sets/link: builds …` (its "Also built" names Badge;
 * the rebuild is in place, so the Badge set's id alone would not show it); the file's read ignoring whether the file
 * holds `_Doc-block` (its `findDocBlock` check) → `some held: once the file holds _Doc-block …`.
 * #3467: the agent route without `{ docBlock: true }` (`agent-dispatch.ts`) → `agent: build-components link: builds …`
 * and `agent: _Doc-block …`; `withTemplateWarning` warning on `_Doc-block` again → `#3467 note: … ok and ✓`; the read's
 * `_Doc-block` check dropped (`setup-incomplete.ts`) → `setup incomplete/doc block`, `setup incomplete/deleted`; its
 * "once it can be built" condition dropped → `setup incomplete/fresh`; its furniture-template checks dropped →
 * `setup incomplete/deleted`; the read not posted (`main.ts` `fileSets`) → every `setup incomplete/…` arm that lists.
 * #4900: `docBlockNow` drawing the waiting panels without `docBlockListed`'s wait (`main.ts`), its probe answering true
 * at once, or its wait not handing the thread back (`async () => {}`) → `#4900 panels-only: …` and `#4900 panels/on: …`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { displayNameOf, groupsOf, toggleSets } from '../studio/src/state/component-groups';
import { badgeCount, checkScopeOf, defaultTicks, docBlockAlsoOf, dueSetsOf, panelSetsOf, panelsFirstOf, queuedOf, seenOf, runOrderOf, stepsOf, updateDefsOf, type FileSets } from '../studio/src/state/update-file';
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


const DOC_BLOCK_LINE = 'No usage sheets drawn: this file has no _Doc-block component. Run Set up file, then build again';
// #3467 (Q5 A): the line names the fix for the file as the build left it. Link nests Icon and Focus Ring, none of the four.
const LINK_NOTE_LINE = 'No usage sheets drawn: this file has no _Doc-block component. Build badge, tag, list-item, divider, then run Set up file and build again';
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
/**
 * #4900: EACH SPECIMEN IN `def`'s LIVE USAGE PANEL, as what its block's `Specimen` property shows: `def` when it names a
 * member of `def`'s set, the swap's default (a Badge member) otherwise, `none` with no property listed. Read off the
 * panel's `Type=Specimen` block instances, in the order drawn, and the sets' members by id: the shim's instances carry
 * none of their main's layers, so the swapped-in member is read from the property, as the panel wrote it.
 */
const specimensIn = (def: string): string[] => {
  const ofSet = (id: unknown): string | undefined => onPages().find((n) => n.type === 'COMPONENT_SET' && (n.children as Node[] | undefined ?? []).some((m) => m.id === id))?.name as string | undefined;
  const panel = onPages().find((n) => { const t = readPanelTag(n as unknown as PNode); return t?.state === 'live' && t.def === def; });
  const out: string[] = [];
  const walk = (n: Node): void => {
    const main = (n as { mainComponent?: { name?: string } }).mainComponent;
    if (n.type === 'INSTANCE' && main?.name === 'Type=Specimen, Size=sm') {
      const props = ((n as { componentProperties?: Record<string, { value: unknown }> }).componentProperties) ?? {};
      const key = Object.keys(props).find((k) => k.startsWith('Specimen#'));
      out.push(key ? ofSet(props[key].value) ?? `? ${String(props[key].value)}` : 'none');
    }
    for (const c of (n.children as Node[] | undefined) ?? []) walk(c);
  };
  if (panel) walk(panel);
  return out;
};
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
const build = async (id: string, ask: boolean): Promise<any> => send(ask ? { type: 'build-components', def: id, docBlock: true } : { type: 'build-components', def: id }, ['component-result']);

console.log("Usage panels on a first run: the owner's selection, Update file (#3308 Q3308.3 A)");

const fixedOn = (o: object, k: string): boolean => { const d = Object.getOwnPropertyDescriptor(o, k); return !!d && typeof d.value === 'function' && d.writable === false && d.configurable === false; };
ok(fixedOn(shim, 'getNodeByIdAsync') && fixedOn(root, 'findAllWithCriteria'), 'fixture: the strict host: the host\'s and the root\'s methods are fixed');
ok(JSON.stringify(queued) === JSON.stringify(['button', 'button-destructive', 'button-group', 'button-neutral', 'link', 'badge', 'checkbox-group', 'checkbox-row', 'icon']),
  `fixture: the owner's ticks queue nine sets (${queued.join(', ')})`);

/* ── 0. a new file: no usage panels added (#4809, owner decision 2026-12-03, item 1) ──────────────────────────────── */
// No Docs record at all, as a new file has. The dialog's ask (`docBlock: true`, Update file's sets step) and the agent's
// `build-components` (which makes the same ask, #3467 Q1 A) each build only the set asked for and the sets it nests: no
// Badge, Tag, List item or Divider for `_Doc-block`, no `_Doc-block`, no panel, and no "No usage sheets drawn" note.
// MUTATIONS: no record (or an old one) read as added whatever the file holds (`storedDocSettingsOf`'s `hasPanels` for
// `true`) → every `#4809 new file: …` arm; the build ignoring the added state (`panelsAdded` true in `main.ts`) →
// `#4809 new file: dialog …` and `#4809 new file: agent …`.
{
  await setUp('#4809 new file');
  const r = await build('link', true);
  const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
  ok(r?.type === 'component-result' && r.completed === true && r.ok === true && !lines.some((l) => l.startsWith('No usage sheets drawn') || l.includes('_Doc-block')),
    `#4809 new file: dialog: Link's build, asked as Update file asks, is clean and names no _Doc-block (${said(r)} ${JSON.stringify(lines.filter((l) => l.includes('_Doc-block') || l.startsWith('No usage')))})`);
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
// #3308's prerequisite rode only a queued build and this run queued none. Here the run is Update file's own, from the
// panel's functions over the plugin's answers: the Usage panels group lists the two, the badge rises by one, and the run
// builds `_Doc-block`'s four sets and `_Doc-block` before its update draws the panels. The update's apply over sets this
// host built reads them as another's (a host limit: the same lines with the sets step left out), so the panel it then
// draws is the Mac check's step 5; here, the template is in the file before the update, and the update names none missing.
// MUTATIONS: `dueOf`'s format credit reading a set with no panel again (its `unpaneled` skip, `as-built-ledger.ts`) →
// `#4809 panels-only: after the add …` and `… the badge …`; the prerequisite gated on a queue again (`panelsFirstOf`
// returning null with nothing queued, `apps/studio/src/state/update-file.ts`) → `#4809 panels-only: the run …` and
// every arm after it that reads the run's work.
{
  freshFile();
  await setUp('#4809 panels-only');
  const b = await build('link', true);
  ok(b?.completed === true && b?.ok === true && livePanels().length === 0 && !setNamed('_Doc-block'),
    `#4809 panels-only: Link built before the add: no panel, no _Doc-block (${said(b)}; ${livePanels().length} panels)`);
  const saved = await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  ok(saved?.settings?.panels === true, `#4809 panels-only: the add saves panels added (${JSON.stringify(saved?.settings)})`);
  const f = await fileRead();
  const live = await send({ type: 'due-request', seq: 4809 }, ['file-due']);
  ok(JSON.stringify(f?.unpaneled) === '["focus-ring","link"]' && f?.due?.link?.state === 'current' && f?.due?.['focus-ring']?.state === 'current'
    && JSON.stringify(live?.due?.link) === '{"state":"current"}' && JSON.stringify(live?.due?.['focus-ring']) === '{"state":"current"}',
    `#4809 panels-only: after the add, Link and Focus Ring have no panel and read current, not Due for their panel, in the read and the badge's recount (${JSON.stringify({ unpaneled: f?.unpaneled, link: f?.due?.link, focus: f?.due?.['focus-ring'], liveLink: live?.due?.link, liveFocus: live?.due?.['focus-ring'] })})`);
  const view: FileSets = { present: f?.present ?? [], setUp: f?.setUp === true, error: null, due: f?.due ?? {}, ...(f?.docBlockLacks ? { docBlockLacks: f.docBlockLacks } : {}), ...(f?.unpaneled ? { unpaneled: f.unpaneled, panelLeads: f.panelLeads } : {}) };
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
  const first = panelsFirstOf(catalog, view, [], true, updatable.filter((id) => panelSets.includes(id)));
  const steps = stepsOf({ ...t, update: new Set(updatable) }, view, first ?? [], first !== null);
  ok(t.panels && JSON.stringify(updatable) === '["focus-ring","link"]' && JSON.stringify(first) === '["badge","tag","divider","list-item"]' && JSON.stringify(steps) === '["sets","update"]',
    `#4809 panels-only: the run builds _Doc-block's four sets first, then updates Link and Focus Ring (${JSON.stringify({ ticked: t.panels, updatable, sets: first, steps })})`);
  // The sets step, as the panel's build queue posts it: each set once, asking for `_Doc-block` first, a set an earlier
  // build already made recorded, not posted (#3359).
  const made = new Set<string>();
  for (const id of first ?? []) {
    if (made.has(id)) continue;
    const r = await build(id, true);
    for (const x of Array.isArray(r?.alsoBuilt) ? r.alsoBuilt : []) made.add(x);
    ok(r?.completed === true && r?.ok === true, `#4809 panels-only: sets/${id}: completed, clean (${said(r)})`);
  }
  ok(setNamed('_Doc-block') && ['badge', 'tag', 'list-item', 'divider'].every(setNamed),
    `#4809 panels-only: the run built _Doc-block and its four sets (${['badge', 'tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  // JOB 126 (B): the sets step drew one panel each beside Badge, Tag and Divider, once the template was in. List item
  // gets none: it is not its family's lead, and its family's one panel goes beside List (#2927), which this file lacks.
  // Literal, sorted. (mutation: `docBlockNow` no longer drawing the waiting panels → this arm, `(none)`)
  ok(JSON.stringify([...livePanels()].sort()) === '["badge","divider","tag","title"]' && panelFamily('list-item')?.lead === 'list',
    `#4809 panels-only: the sets step draws one panel each beside Badge, Divider, Tag and the Title List item nests, and none beside List item, whose family's panel is List's (${livePanels().sort().join(', ') || 'none'})`);
  // #4900 (JOB 128): each waiting panel was drawn once `_Doc-block`'s instances list its Specimen property, so each one's
  // specimen is its own set. On the Mac, Tag's (drawn first) showed the swap's Badge default. Literal: one Specimen block
  // each here, since the shim's instances carry no layers to mark more parts on. (mutation: `docBlockNow` drawing the
  // waiting panels without `docBlockListed`'s wait, or that wait not handing the thread back → this arm, `none` each)
  const shown = JSON.stringify(Object.fromEntries(['tag', 'divider', 'badge'].map((d) => [d, specimensIn(d)])));
  ok(shown === '{"tag":["tag"],"divider":["divider"],"badge":["badge"]}',
    `#4900 panels-only: each waiting panel's specimen is its own set: Tag's shows Tag, not the swap's Badge default (${shown})`);
  // The update step: checked again (the sets step moved the file), held against what was reviewed, then applied.
  const again = await send({ type: 'update-check-request', defs: updatable }, ['update-check']);
  const seen = seenOf(updatable, answered?.sets ?? [], again?.sets ?? []);
  ok(!!again && updatable.length > 0 && updatable.every((d) => seen[d]?.[0] === again.sets.find((c: any) => c.def === d)?.hash),
    `#4809 panels-only: the update's check again reads Link and Focus Ring as reviewed (${JSON.stringify((again?.sets ?? []).map((c: any) => [c.def, c.hash, (answered?.sets ?? []).find((x: any) => x.def === c.def)?.hash]))})`);
  const u = await send({ type: 'update-sets', defs: updatable, previewHash: again?.previewHash, handEdits: 'keep', seen }, ['component-update-result']);
  const lines: string[] = Array.isArray(u?.lines) ? u.lines : [];
  ok(u?.type === 'component-update-result' && u.ok === true && !lines.some((l) => l.startsWith('No usage sheets drawn')),
    `#4809 panels-only: the update draws the panels, with no "No usage sheets drawn" line (${said(u)} ${JSON.stringify(lines.filter((l) => l.startsWith('No usage')))})`);
}

/* ── 0c. an unthemed file, panels added, no Theme step (#4892, the review nit on `panelsFirstOf`) ─────────────────── */
// `panelsFirstOf` does not ask whether the file holds the theme `_Doc-block` binds. Measured here, it need not: in a
// file with no variables and no text styles, the scoped check reads Link and Focus Ring as blocked by the theme, and
// `updateDefsOf` keeps only the panel sets the check does not block, so `panelsFirstOf` is handed none, answers null, and
// the run has no sets step. A build asked as that step asks (`docBlock: true`) builds the set alone: the build's own ask
// reads the theme (`docBlockThemed`). Once Theme has run (the variables and styles put back), the same plan builds the
// template's sets first, then `_Doc-block`, so the file converges on the next Update file. Expected values typed by hand.
// MUTATIONS: `updateDefsOf` keeping a panel set the check blocks (its `!c.blocked` dropped, `update-file.ts`) →
// `#4892 unthemed: the run …`; the build's ask not reading the theme (`docBlockThemed` dropped from `blockFirst`,
// `main.ts`) → `#4892 unthemed: asked …`.
{
  freshFile();
  const textStyles = (await shim.getLocalTextStylesAsync()) as unknown[];
  const keptStyles = textStyles.splice(0);
  themeVars.clear();
  try {
    await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
    await setUp('#4892 unthemed');
    const b = await build('link', false);
    ok(b?.completed === true && setNamed('link') && livePanels().length === 0 && !setNamed('_Doc-block'),
      `#4892 unthemed: fixture: Link built in a file with no theme, with no panel and no _Doc-block (${said(b)})`);
    const f = await fileRead();
    const view: FileSets = { present: f?.present ?? [], setUp: f?.setUp === true, error: null, due: f?.due ?? {}, ...(f?.docBlockLacks ? { docBlockLacks: f.docBlockLacks } : {}), ...(f?.unpaneled ? { unpaneled: f.unpaneled, panelLeads: f.panelLeads } : {}) };
    const panelSets = panelSetsOf(catalog, view, []);
    const t = defaultTicks(catalog, view, []);
    const answered = await send({ type: 'update-check-request', defs: checkScopeOf(dueSetsOf(catalog, view), t, panelSets) }, ['update-check']);
    const blocked = (answered?.sets ?? []).filter((c: any) => c.blocked && c.themeBlocked).map((c: any) => c.def).sort();
    const updatable = updateDefsOf(t, answered ?? { sets: [] }, panelSets);
    const firstSets = panelsFirstOf(catalog, view, [], t.panels, updatable.filter((id) => panelSets.includes(id)));
    const steps = stepsOf({ ...t, update: new Set(updatable) }, view, firstSets ?? [], firstSets !== null);
    ok(t.panels && !t.theme && JSON.stringify(panelSets) === '["focus-ring","link"]' && JSON.stringify(f?.docBlockLacks) === '["badge","tag","list-item","divider"]'
      && JSON.stringify(blocked) === '["focus-ring","link"]' && JSON.stringify(updatable) === '[]' && firstSets === null && !steps.includes('sets'),
      `#4892 unthemed: the run, Theme unticked, updates no panel set the check blocks on the theme, so it builds none of _Doc-block's sets (${JSON.stringify({ panels: t.panels, theme: t.theme, panelSets, lacks: f?.docBlockLacks, blocked, updatable, first: firstSets, steps })})`);
    const a = await build('badge', true);
    ok(a?.completed === true && setNamed('badge') && !['tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block'),
      `#4892 unthemed: asked as the sets step asks, Badge's build builds Badge alone: no Tag, List item, Divider or _Doc-block (${said(a)}; ${['tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  } finally {
    for (const v of THEME_VARS) themeVars.add(v);
    textStyles.push(...keptStyles);
  }
  // Theme has run: the next Update file's plan builds the three sets the file lacks, then the update.
  const f2 = await fileRead();
  const view2: FileSets = { present: f2?.present ?? [], setUp: f2?.setUp === true, error: null, due: f2?.due ?? {}, ...(f2?.docBlockLacks ? { docBlockLacks: f2.docBlockLacks } : {}), ...(f2?.unpaneled ? { unpaneled: f2.unpaneled, panelLeads: f2.panelLeads } : {}) };
  const panelSets2 = panelSetsOf(catalog, view2, []);
  const t2 = defaultTicks(catalog, view2, []);
  const answered2 = await send({ type: 'update-check-request', defs: checkScopeOf(dueSetsOf(catalog, view2), t2, panelSets2) }, ['update-check']);
  const updatable2 = updateDefsOf(t2, answered2 ?? { sets: [] }, panelSets2);
  const first2 = panelsFirstOf(catalog, view2, [], t2.panels, updatable2.filter((id) => panelSets2.includes(id)));
  const steps2 = stepsOf({ ...t2, update: new Set(updatable2) }, view2, first2 ?? [], first2 !== null);
  ok(JSON.stringify(first2) === '["tag","divider","list-item"]' && JSON.stringify(steps2) === '["sets","update"]',
    `#4892 unthemed: once Theme has run, the next run builds the three sets _Doc-block lacks first, then updates (${JSON.stringify({ updatable: updatable2, first: first2, steps: steps2 })})`);
  const made = new Set<string>();
  for (const id of first2 ?? []) { if (made.has(id)) continue; const r = await build(id, true); for (const x of Array.isArray(r?.alsoBuilt) ? r.alsoBuilt : []) made.add(x); }
  ok(setNamed('_Doc-block') && ['badge', 'tag', 'list-item', 'divider'].every(setNamed),
    `#4892 unthemed: and that sets step builds _Doc-block (${['badge', 'tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
}

/** #6631: `run-builds.ts` names the sets the real `main.ts` just built for this message, in its order. */
const heldTo = (at: string, file: Parameters<typeof writtenBy>[1], def: string, r: any): void => {
  const said6631 = writtenBy(catalogWith(brand), file, [{ type: 'build-components', def, docBlock: true }]).map((x) => x.id);
  ok(JSON.stringify(said6631) === JSON.stringify([...(r?.alsoBuilt ?? []), def]), `#6631 ${at}: run-builds.ts says what main.ts built for ${def} (${said6631.join(', ')}; built ${[...(r?.alsoBuilt ?? []), def].join(', ')})`);
};
/* ── 1. panels on ─────────────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  // #4809: added in Docs, as the add saves it.
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('panels/on');
  const f = await fileRead();
  ok(JSON.stringify(f?.docBlockLacks) === JSON.stringify(['badge', 'tag', 'list-item', 'divider']),
    `panels/on: the file's read names the four sets _Doc-block is built from, all lacking (${JSON.stringify(f?.docBlockLacks)})`);
  const fileSets = { present: (f?.present ?? []) as string[], docBlockLacks: f?.docBlockLacks as string[] | undefined };
  const also = docBlockAlsoOf(catalog, fileSets, queued, true);
  ok(JSON.stringify(also) === JSON.stringify(['tag', 'divider', 'list-item', 'title']) && JSON.stringify(also.map((id) => displayNameOf(catalog, id))) === JSON.stringify(['Tag', 'Divider', 'List Item', 'Title']),
    `panels/on: also builds: Tag, Divider and List Item, the three the queue does not hold, and the Title List Item nests, in Components' order (${JSON.stringify(also)} → ${also.map((id) => displayNameOf(catalog, id)).join(', ')})`);
  const order = runOrderOf(fileSets, queued, true);
  ok(JSON.stringify(order) === JSON.stringify(['badge', 'button', 'button-destructive', 'button-group', 'button-neutral', 'link', 'checkbox-group', 'checkbox-row', 'icon']),
    `panels/on: run order: the queued Badge first, then the queue's order (${order.join(', ')})`);
  for (const [i, id] of order.entries()) {
    const r = await build(id, true);
    const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
    ok(r?.type === 'component-result' && r.completed === true && r.ok === true,
      `panels/on: sets/${id}: completed, clean (${said(r)})`);
    // The reason the owner's five sets had: the file had no template. (Checkbox.Row, built again after Checkbox group
    // built it first, the double build #3320 removes, redraws its family's panel; the shim's search finds no frame, so
    // that redraw cannot find the panel it replaces and reads it as in the way. That is the shim's, not this decision's.)
    ok(!lines.includes(DOC_BLOCK_LINE) && !lines.some((l) => l.startsWith('No usage sheets drawn')),
      `panels/on: sets/${id}: no "No usage sheets drawn" problem (${JSON.stringify(lines.filter((l) => l.startsWith('No usage')))})`);
    if (i === 0) ok(lines.includes('Also built: icon, focus-ring, tag, title, list-item, divider') && lines.includes('Built _Doc-block'),
      `panels/on: sets/${id}: names what it built first, then _Doc-block (${JSON.stringify(lines.filter((l) => l.startsWith('Also built') || l.includes('_Doc-block')))})`);
    // #3359: and sends them as data, the ids the panel's run skips. Literal. (mutation: `main.ts` not sending
    // `alsoBuilt` → `panels/on: sets/badge: also built as data`)
    if (i === 0) ok(JSON.stringify(r?.alsoBuilt) === JSON.stringify(['icon', 'focus-ring', 'tag', 'title', 'list-item', 'divider']),
      `panels/on: sets/${id}: also built as data: the result carries the ids it built first (${JSON.stringify(r?.alsoBuilt ?? null)})`);
    // #6631: `run-builds.ts` tells Updates' random check (Chrome section 6631-any) what a run builds. It has to say what `main.ts` did.
    if (i === 0) heldTo('panels/on', { present: [], template: false, panels: true }, id, r);
    // #4900: main's queued path draws the same waiting panels, Tag's first, so the same holds. Literal, as in `0b`.
    // (mutation: as `#4900 panels-only` → this arm)
    if (i === 0) {
      const shown = JSON.stringify(Object.fromEntries(['tag', 'divider', 'badge'].map((d) => [d, specimensIn(d)])));
      ok(shown === '{"tag":["tag"],"divider":["divider"],"badge":["badge"]}',
        `#4900 panels/on: sets/${id}: each waiting panel's specimen is its own set: Tag's shows Tag, not the swap's Badge default (${shown})`);
    }
  }
  ok(setNamed('_Doc-block'), 'panels/on: _Doc-block: the template is in the file');
  ok(['badge', 'tag', 'list-item', 'divider'].every(setNamed), `panels/on: the four sets _Doc-block is built from are in the file`);
  const panels = livePanels();
  const leads = [...new Set(queued.flatMap((id) => { const fam = panelFamily(id); return fam ? [fam.lead] : []; }))];
  ok(JSON.stringify(leads) === JSON.stringify(['button', 'link', 'badge', 'checkbox-row']) && leads.every((l) => panels.includes(l)),
    `panels/on: every queued set's family has its usage panel: ${leads.join(', ')} (live panels: ${[...new Set(panels)].join(', ')})`);
  ok(['tag', 'divider'].every((l) => panels.includes(l)), `panels/on: the sets built first have theirs too: tag, divider (${[...new Set(panels)].join(', ')})`);
}

/* ── 2. panels off ────────────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  const saved = await send({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  ok(saved?.settings?.panels === false, `panels/off: Documentation's usage panels are off (${JSON.stringify(saved?.settings)})`);
  await setUp('panels/off');
  const f = await fileRead();
  const fileSets = { docBlockLacks: f?.docBlockLacks as string[] | undefined };
  ok(docBlockAlsoOf(catalog, fileSets, queued, false).length === 0, `panels/off: also builds: nothing (${JSON.stringify(docBlockAlsoOf(catalog, fileSets, queued, false))})`);
  const order = runOrderOf(fileSets, queued, false);
  ok(JSON.stringify(order) === JSON.stringify(queued), `panels/off: run order: the queue's own (${order.join(', ')})`);
  for (const id of order) {
    const r = await build(id, true);
    ok(r?.type === 'component-result' && r.completed === true, `panels/off: sets/${id}: completed (${said(r)})`);
  }
  ok(!['tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block'),
    `panels/off: nothing extra: no Tag, List item, Divider or _Doc-block (${['tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  ok(livePanels().length === 0, `panels/off: no usage panel drawn (${livePanels().length})`);
}

/* ── 3. panels on, no ask ─────────────────────────────────────────────────────────────────────────────────────── */
{
  freshFile();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('no ask');
  const r = await build('link', false);
  const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
  ok(r?.type === 'component-result' && lines.includes(LINK_NOTE_LINE) && !lines.includes(DOC_BLOCK_LINE),
    `no ask: a build without the ask (the Components page's) builds no template: its panel waits for _Doc-block, and the line names this file's fix (${JSON.stringify(lines.filter((l) => l.startsWith('No usage')))})`);
  ok(!['badge', 'tag', 'list-item', 'divider'].some(setNamed) && !setNamed('_Doc-block'),
    `no ask: nothing extra: no Badge, Tag, List item, Divider or _Doc-block (${['badge', 'tag', 'list-item', 'divider', '_Doc-block'].filter(setNamed).join(', ') || 'none'})`);
  // #3467 (Q2 A): that is a note. The set was built correctly, so the run stays ok and ✓, and says it once as a note.
  ok(r?.ok === true && r?.completed === true && String(r?.headline).startsWith('✓'),
    `#3467 note: a missing _Doc-block leaves the build ok and ✓ (${said(r)})`);
  ok(JSON.stringify(r?.causes) === JSON.stringify([{ kind: 'note', subject: null, what: 'No usage sheets drawn: this file has no _Doc-block component.', reasons: ['Build badge, tag, list-item, divider, then run Set up file and build again.'] }]),
    `#3467 note: its one cause is the note, with this file's fix (${JSON.stringify(r?.causes)})`);
  // `_Label` keeps Q284.3 A's warning: the same build with the label template gone is ⚠, not ok, for `_Label`.
  const fc = pages.find((p) => p.name === '↳ File Components');
  const label = fc?.children.find((n) => n.type === 'COMPONENT_SET' && n.name === '_Label');
  if (label) detach(label);
  const w = await build('link', false);
  ok(!!label && w?.ok === false && String(w?.headline).startsWith('⚠')
    && (w?.causes ?? []).some((c: any) => c.kind === 'warn' && c.subject === 'link' && JSON.stringify(c.reasons) === JSON.stringify(['No canvas labels drawn: this file has no _Label component. Run Set up file, then build again.'])),
    `#3467 label still warns: with no _Label, the build is ⚠ and not ok, Link's cause the label line (${said(w)} ${JSON.stringify(w?.causes)})`);
}

/* ── 4. a file that already holds one of the four (review S1) ──────────────────────────────────────────────────── */
{
  freshFile();
  // Badge built with the panels off: the file holds it, with no `_Doc-block`.
  await send({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } }, ['doc-settings']);
  await setUp('some held');
  const b = await build('badge', true);
  ok(b?.type === 'component-result' && b.completed === true && setNamed('badge') && !setNamed('_Doc-block'),
    `some held: Badge built with the panels off, and no _Doc-block (${said(b)})`);
  const badgeSets = (): string[] => onPages().filter((n) => n.type === 'COMPONENT_SET' && n.name === 'badge').map((n) => n.id);
  const badgeBefore = badgeSets();
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  const f = await fileRead();
  ok(JSON.stringify(f?.docBlockLacks) === JSON.stringify(['tag', 'list-item', 'divider']),
    `some held: the file's read names only the three the file lacks, not the Badge it holds (${JSON.stringify(f?.docBlockLacks)})`);
  const fileSets = { present: (f?.present ?? []) as string[], docBlockLacks: f?.docBlockLacks as string[] | undefined };
  const also = docBlockAlsoOf(catalog, fileSets, ['link'], true);
  ok(JSON.stringify(also.map((id) => displayNameOf(catalog, id))) === JSON.stringify(['Tag', 'Divider', 'List Item', 'Title']),
    `some held: also builds: Tag, Divider, List Item and its Title, not Badge (${also.map((id) => displayNameOf(catalog, id)).join(', ')})`);
  const r = await build('link', true);
  const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
  ok(r?.type === 'component-result' && r.completed === true && r.ok === true, `some held: sets/link: completed, clean (${said(r)})`);
  ok(lines.includes('Also built: icon, focus-ring, tag, title, list-item, divider') && lines.includes('Built _Doc-block'),
    `some held: sets/link: builds the three the file lacks (with the sets they nest), then _Doc-block, and not Badge (${JSON.stringify(lines.filter((l) => l.startsWith('Also built') || l.includes('_Doc-block')))})`);
  heldTo('some held', { present: ['badge'], template: false, panels: true }, 'link', r);
  ok(badgeBefore.length === 1 && JSON.stringify(badgeSets()) === JSON.stringify(badgeBefore),
    `some held: Badge is not rebuilt: the file's one Badge set is the one it held (${JSON.stringify(badgeBefore)} → ${JSON.stringify(badgeSets())})`);
  ok(setNamed('_Doc-block') && livePanels().includes('link'), `some held: _Doc-block is in the file and Link has its usage panel (${[...new Set(livePanels())].join(', ')})`);
  // Once the file holds `_Doc-block` (#3311), its read names nothing to build first, so To add lists no "Also builds".
  // The key itself is absent: an empty list would still be posted under a read that ignored the template.
  const held = await fileRead();
  ok(held?.type === 'file-sets' && !('docBlockLacks' in held),
    `some held: once the file holds _Doc-block, its read names nothing to build first (${JSON.stringify(held?.docBlockLacks)})`);
}

/* ── 5. the agent's build makes Update file's ask (#3467 Q1 A) ─────────────────────────────────────────────────── */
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
  ok(lines.includes('Also built: badge, icon, focus-ring, tag, title, list-item, divider') && lines.includes('Built _Doc-block'),
    `agent: build-components link: builds Badge, Tag, List Item and Divider with what Link nests, then _Doc-block, as Update file's ask does (${JSON.stringify(lines.filter((l) => l.startsWith('Also built') || l.includes('_Doc-block')))})`);
  ok(setNamed('_Doc-block') && livePanels().includes('link'), `agent: _Doc-block is in the file and Link has its usage panel (${[...new Set(livePanels())].join(', ')})`);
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
  const r = await build('badge', true);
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
  // The four sets, built without the ask: `_Doc-block` can now be built, so it is listed; the file is still set up.
  for (const id of ['badge', 'tag', 'list-item', 'divider']) await build(id, false);
  const ready = await fileRead();
  ok(ready?.setUp === true && JSON.stringify(ready?.setupIncomplete) === JSON.stringify(['_Doc-block']),
    `setup incomplete/doc block: with Badge, Tag, List Item, Divider and the theme in the file, _Doc-block is listed, and isSetUp is unchanged (${JSON.stringify({ setUp: ready?.setUp, list: ready?.setupIncomplete })})`);
  // #5826: with usage panels set to None, no part of the file needs `_Doc-block`, so it is not listed; back to All, it is.
  // (mutation: `docBlockKept` answering true → `setup incomplete/none kept`)
  await send({ type: 'doc-settings-save', settings: { panels: false, usage: { choice: 'none', list: [] }, cover: null, styleGuide: null } }, ['doc-settings']);
  const noneKept = await fileRead();
  ok(noneKept?.setUp === true && !('setupIncomplete' in noneKept), `setup incomplete/none kept: with no usage panel and no spec kept, _Doc-block is not listed (${JSON.stringify(noneKept?.setupIncomplete)})`);
  await send({ type: 'doc-settings-save', settings: { panels: true, usage: { choice: 'all', list: [] }, cover: null, styleGuide: null } }, ['doc-settings']);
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
// file. Popover comes first, in a file with no `_Doc-block`: its build makes the template, then draws its panel. The
// defs, and the one panel each beside its set, are literals typed here. The census, a second build and a deleted set are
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
      && Number(ps[0].x) === Number(set.x) + Number(set.width) + 40 && Number(ps[0].y) === Number(set.y);
  };
  for (const id of ['popover', 'menu', 'page-nav']) {
    const r = await build(id, true);
    const lines: string[] = Array.isArray(r?.lines) ? r.lines : [];
    ok(r?.completed === true && r?.ok === true && beside(id) && !lines.some((l) => l.startsWith('No usage sheet')),
      `#4953 built: ${id}'s build draws its one usage panel, 40 right of its set and top in line (${said(r)}; ${panelsOf(id).length} panels)`);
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
  // Badge first, so its build makes `_Doc-block`. Then every set Popover and Menu nest, each in its own build, before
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
    const r = await build(id, true);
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
// Badge's panel, drawn from an older plan, redrawn three ways through Update file: with a designer's note over it, with
// Figma refusing a frame partway, and with nothing in the way. Expected values are literals.
// MUTATIONS: the earlier panels removed before the draw again → `#5898 blocked: …` and `#5898 refused: …`; the earlier ones
// left out of what the overlap check ignores → `#5898 clear: …`; the clean-up of a refused draw dropped → `#5898 refused, nothing left`.
{
  freshFile();
  await setUp('#5898');
  await send({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, ['doc-settings']);
  const b = await build('badge', true);
  const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
  for (const pg of pages) Object.assign(pg, { findAllWithCriteria(c: { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } }) {
    return below(pg).filter((n) => (!c.types || c.types.includes(String(n.type)))
      && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as { getSharedPluginData?(ns: string, k: string): string }).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
  } });
  // A page keeps shared plugin data, as Figma's does: the draw records there what blocked it (`docPanelBlockers`).
  for (const pg of pages) { const data = new Map<string, string>(); Object.assign(pg, { getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); } }); }
  const set = onPages().find((n) => n.type === 'COMPONENT_SET' && n.name === 'badge') as any;
  const mine = (): any[] => set.parent.children.filter((n: any) => { const t = readPanelTag(n as PNode); return t?.state === 'live' && t.def === 'badge'; });
  const old = mine()[0];
  ok(b?.completed === true && mine().length === 1, `#5898 fixture: Badge is built with its panel (${said(b)})`);
  // The Cover page is left out: each run redraws "About this library" there.
  const ids = (): string => pages.filter((p) => p.name !== 'Cover').flatMap((p) => p.children.map((n) => String(n.id))).sort().join();
  const update = async (): Promise<any> => {
    mine()[0].setSharedPluginData('prism3', 'docPanelPlan', 'an-older-plan');
    const c = await send({ type: 'update-check-request', defs: ['badge'] }, ['update-check']);
    return send({ type: 'update-sets', defs: ['badge'], previewHash: c?.previewHash, handEdits: 'keep' }, ['component-update-result']);
  };
  const note = shim.createFrame() as any; note.name = 'Review note'; note.resize(200, 80); set.parent.appendChild(note); note.x = old.x; note.y = old.y;
  const u1 = await update();
  ok(mine().length === 1 && mine()[0] === old && set.parent.children.includes(note), `#5898 blocked: with a note over it, the panel stays (${mine().length} live, the same one: ${mine()[0] === old})`);
  ok((u1?.lines ?? []).some((l: string) => l.includes('The usage sheet for badge stays as it was: "Review note" sits right of the set, where the sheet goes. Move it, then build again or run Update file')), `#5898 blocked, said: the run says the panel stays and what to move (${JSON.stringify(u1?.lines)})`);
  // The panel is behind, so the file goes on listing the set, on a run that finds the note still there too.
  // Mutations (`main.ts`): `owed` always false → `#5898 blocked, listed` and `#5898 refused, listed`; `panelBeside`'s
  // record dropped → `#5898 built, listed`.
  const dueNow = async (): Promise<string> => JSON.stringify((await fileRead())?.due?.badge);
  const d1 = await dueNow();
  const c1 = await send({ type: 'update-check-request', defs: ['badge'] }, ['update-check']);
  await send({ type: 'update-sets', defs: ['badge'], previewHash: c1?.previewHash, handEdits: 'keep' }, ['component-update-result']);
  const d2 = await dueNow();
  ok(d1 === '{"state":"due","reason":"panel"}' && d2 === d1 && mine()[0] === old, `#5898 blocked, listed: the set stays listed for its panel, after the run and after another with the note still there (${d1}, ${d2})`);
  note.remove();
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
  // Build draws the panel too, and records the set before it does.
  const again = mine()[0];
  set.parent.appendChild(note); note.x = again.x; note.y = again.y;
  const b2 = await build('badge', true);
  const d5 = await dueNow();
  ok(mine()[0] === again && d5 === '{"state":"due","reason":"panel"}', `#5898 built, listed: Badge built again with a note over its panel keeps the panel, and is listed (${d5}; ${said(b2)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
