/**
 * THE CANVAS FURNITURE (#2406 Q171, #2188 Q172/Q173) — labels, the inverse backdrop and the inverse grouping, checked
 * against the in-memory shim.
 *
 *   labels/…      the planner on a hand-laid grid: every column and row label's text and box, as literals worked out
 *                 by hand from the grid below. Mutation: a row label spanning the wrong row → `labels/rows`.
 *   draw/…        the executor on the same grid: each instance's position after its text sets its width, nested
 *                 columns stepping left, the backdrop behind the set, every instance tagged, a redraw replacing
 *                 rather than adding, another def's furniture and a hand-placed `inverse-bg` left alone.
 *   label text/…  the text layer a value goes into (#2558): `text`, `Text`, `TEXT` and a lone layer of another name
 *                 each take the value; with two, the one named text; with two and none so named, or with none, a
 *                 miss by name and the placeholder kept. The `_Label` member by its properties, any case and order.
 *                 Mutations: the exact-name lookup back → `label text/Text`, `label text/another name`; the lone
 *                 fallback guessing among several → `label text/ambiguous`; the variant matched by exact name only →
 *                 `label text/variant spelling`; a miss dropped silently → `label text/no layer`.
 *   group/…       Button built by the real executor: its 288 inverse members sit in one band no default member enters
 *                 (Q173 A). Mutation: `surface` not outermost in `planSetLayout` → `group/contiguous`.
 *                 An earlier-layout Button (Q173: "an in-place update reports it as moves"): the dry run reports 360
 *                 moves and nothing else, the furniture is not drawn on it, the update's apply moves them with every
 *                 id kept, the next dry run reads up to date, and one backdrop and one Inverse bracket are drawn.
 *                 Mutation: the moves not reported → `group/existing dry run`.
 *   panel/…       the grouping moves positions only: the set's children stay in plan order, so every variant
 *                 property's values read in the def's order (#2386).
 *   backdrop/…    on that Button, one backdrop covering exactly the inverse members' box plus `BACKDROP_PAD`, and no
 *                 default member. Mutation: the backdrop not drawn → `backdrop/covers`.
 *   pilot/…       Button, Tag and Text field (the pilot's three): the label texts and counts, literal, and each column label over its
 *                 column as the shim's nodes place it.
 *   columns/…     radio-control, the narrowest set (#2705): every column label at least as wide as its own text, no two
 *                 meeting, each centered over its column; the columns 91 wide (the widest label, 7px a character in the
 *                 fake) with the members centered, worked out by hand; on a set built before the fix, through the
 *                 update as `main.ts` runs it, in place with every id kept; the next dry run up to date and the next
 *                 apply keeping the widened grid; a set laid out by hand not moved. On the Radio page, the widening
 *                 Update, then the one that moves the later sets clear, leave no label on another set. Mutations: the
 *                 label fixed to its column → `columns/full text`; the columns not widened → `columns/clear`,
 *                 `columns/grid`; `gridMoves` blind to the record → `columns/converges`; the executor blind to it →
 *                 `columns/apply keeps`; the off-grid guard dropped → `columns/hand laid`.
 *   rollout/…     every def that builds a set (#2502, Q212 A): the switch covers each one, held to `componentDefs`; on
 *                 an earlier layout its dry run reports the moves worked out by hand here (360 for the three buttons,
 *                 180 for the three icon buttons, none for the rest), the apply moves them, and the next dry run reads
 *                 up to date; its furniture is drawn with nothing skipped, a backdrop only for the six with `surface`
 *                 rows, and no label inside its own set; and every def with a `size` axis of two or more values has
 *                 each of them, read off the def, drawn as a label (#3475). Mutation: `size` cut by `ROW_LABEL_DEPTH`
 *                 again → `rollout/badge sizes`, `rollout/accordion sizes`, `rollout/link sizes`, `rollout/pagination-item sizes`.
 *   clearance/…   every page that holds more than one set, built in page order as `main.ts` builds (the set lands,
 *                 its furniture is drawn, a set the run created is placed again, `seatNewSet`): no label enters another
 *                 set or its labels, and the white space from one set's frame-and-furniture to the next one's is
 *                 exactly 160 (#2723, owner decision Q335 A), Button included. Mutations: `SET_GAP` back to 400 →
 *                 every `clearance/<page>`; the new set placed again without its reach → the same.
 *   respace/…     Buttons and Checkbox in one file, laid out as the #2502 rule built them (400 frame to frame) with
 *                 their labels drawn: the update's dry run moves every later set, the apply and the labels' redraw
 *                 leave exactly 160 between each set's labels and its neighbor's, where a fresh build puts them, every id
 *                 kept, and the next dry run moves nothing (#2723). Mutations: the old rule's spot not recognized →
 *                 `respace/<page> dry run`; the furniture left out of the visible box → `respace/<page> gap`.
 *   templates/missing…  a file without `_Label` or `_inverse-backdrop` (#2598): one line for the run, naming each
 *                 missing template and Set up file, and the update's summary carries it. Mutations: the line dropped →
 *                 `templates/missing build`; one line per set → the same; the summary left out → `templates/update summary`.
 *   #3467 sheets/…  a file with no File Components page (Q2 A, #4488): a note, never a warning, the verdict left ok and ✓;
 *                 with `_Label` missing too, ⚠ for `_Label` alone. Mutations: `withTemplateWarning` flipping on it →
 *                 `#3467 sheets/note`; `docBlockNotes` returning none → the same.
 *   templates/cause…  the same line as data (#3326 PR 1, Q3326.1 A): `withTemplateWarning` adds one cause per set that
 *                 lacked a template, its reason that set's template line, merged with a cause the verdict already holds
 *                 for it. Mutations: the line dropped from `templateCauses`' reasons, its prose left → `templates/cause
 *                 build`, `templates/cause update`, `templates/cause merge`; the merge dropped → `templates/cause merge`.
 *   placement/…   sets deleted and rebuilt on Buttons and Icon button with the header and the third set kept (#2598): each
 *                 lands under the header in the first free slot from its left edge, the first with its labels on that
 *                 edge and its frame where the first build put it (#2735). Mutations: the frame on the header's edge
 *                 → `placement/header edge`, `placement/header edge slot`, `placement/<page> first`; the old rule → every
 *                 `placement/<page> …` arm; a gap or the set's width dropped → `placement/slot …`; the width dropped at
 *                 `applyComponentPlan`'s call → `placement/narrow gap`, a kept set moved into the rebuilt one's slot.
 *                 These arms read the helper's output; `test-build-completed.ts` `templates/… verdict` reads the line
 *                 in the verdicts `main.ts` posts.
 *   update/…      Tag with its labels drawn: the dry run reads all 45 members current with no hand edit and nothing
 *                 unstamped, and the as-built record covers 45 members. Mutations: the labels drawn into a member,
 *                 which the dry run then reads as 19 hand edits, or into the set → `update/ignores furniture`.
 *   moved/…       a set moved to another page, then into a frame (#2485): the next draw leaves none of its furniture
 *                 where it was and redraws all of it beside the set; another set's furniture, of the same def or
 *                 another, and an untagged node stay. Mutations: the moved set's clear dropped → `moved/to another
 *                 page`, `moved/into a frame`; matching by def instead of set id → `moved/others stay`; no clear when
 *                 drawing into a frame → `moved/into a frame` (its fixture is a frame with its own closures, #2485 review).
 *   prune/…       furniture whose set is gone is removed; a live set's furniture and an untagged node stay.
 *   templates/…   `_Label` and `_inverse-backdrop` as file setup builds them, against the spec in #2406's Q171
 *                 comment, transcribed by hand here; each built on its own on a page that already has the other
 *                 file components.
 *
 * INDEPENDENCE (docs/34): every expected number and string is written out here, never read off `canvas-furniture.ts`
 * or `furniture-templates.ts`. The positions on real sets are measured off the shim's nodes by this file. One expected
 * list is read instead of written: which defs build a set, from the authored surface baseline (`rollout/switch`, #4510).
 *
 * Run: `npx tsx apps/plugin/test-canvas-furniture.ts`
 */
import './fast-yield';
import { readFileSync } from 'node:fs';
import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, planSetLayout, type AnatomyPlan, componentDefs } from '@prism3/engine/components';
import { applyComponentPlan, placeNewSet, STAMP_KEY } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { writeBaseline } from './src/member-baseline';
import { figmaInstances, makeShim, type Node } from './component-shim';
import { captureBaselines, furnitureParts, previewUpdate, previewLine, previewVerdict, type UpdateHost } from './src/update-plan';
import { applyUpdate, applyVerdict, applyVerdict as applyVerdictOf, previewHashOf } from './src/update-apply';
import { BASELINE_KEY, BASELINE_V } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { planFurniture, drawFurniture, seatNewSet, furnishUpdate, furnitureDue, drawnPieces, overrideSays, furnitureLayout, furnitureItems, docBlockLine, withFurnitureItems, withTemplateWarning, sentenceCase, pruneFurniture, furniturePruneText, clearFurniture, hasFurniture, SCRIM_BACKDROPS, type GridMember, type FurnitureApi, type XNode } from './src/canvas-furniture';
import { ensureFurnitureTemplates } from './src/furniture-templates';
import type { Cause } from './src/messages';
import { allLeaves } from './src/file-taxonomy';
import type { TemplatesApi } from './src/furniture-templates';
import { startUpdate, stepDone } from '../studio/src/state/update-file';
import { startStripRun, stepEnded, stripVerdict } from '../studio/src/state/status-strip';
import { kindOf } from '../studio/src/shell/activity';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);

/* ── a page and a fake `_Label` / `_inverse-backdrop` the executor can instance ─────────────────────────── */

type FNode = XNode & Record<string, unknown>;
let seq = 0;
/** A page that keeps parent links, as the host's does. */
const makePage = (name = '↳ Test') => {
  const page = {
    id: `PAGE:${name}`,
    name,
    type: 'PAGE',
    children: [] as FNode[],
    appendChild(c: FNode) { detach(c); c.parent = page; page.children.push(c); },
    insertChild(i: number, c: FNode) { detach(c); c.parent = page; page.children.splice(i, 0, c); },
    findOne: (pred: (n: unknown) => boolean) => page.children.find(pred) ?? null,
  };
  return page;
};
const detach = (c: FNode): void => {
  const p = c.parent as { children?: FNode[] } | undefined;
  if (p?.children) { const i = p.children.indexOf(c); if (i >= 0) p.children.splice(i, 1); }
};
/** A label instance that measures like the owner's: Top is 37 high (12px text, 8 gap, 14 bracket) and as wide as its
 *  text; Left is 7px a character plus 8 + 14 wide and 16 high until its height is fixed. */
const labelInstance = (placement: 'Top' | 'Left', textNames: readonly string[] = ['text'], topChar = 7): FNode => {
  const data = new Map<string, string>();
  const texts: FNode[] = textNames.map((name) => ({ type: 'TEXT', name, characters: 'Label', fontName: { family: 'Inter', style: 'Medium' }, get width() { return 7 * String((this as { characters?: unknown }).characters).length; } }) as unknown as FNode);
  const text: FNode = texts[0] ?? ({ characters: 'Label' } as FNode);
  let w: number | null = null;
  let h: number | null = null;
  // The `Show bracket` boolean as Figma keys it on an instance, with its `#id` suffix (#2568).
  const props: Record<string, { type: string; value: boolean | string }> = { Text: { type: 'VARIANT', value: placement }, surface: { type: 'VARIANT', value: 'default' }, 'Show bracket#1:0': { type: 'BOOLEAN', value: true } };
  const n: FNode = {
    id: `I:${++seq}`, type: 'INSTANCE', name: '_Label', x: 0, y: 0,
    get componentProperties() { return props; },
    setProperties(p: Record<string, boolean>) { for (const [k, v] of Object.entries(p)) { if (!props[k]) throw new Error(`no property ${k}`); props[k].value = v; } },
    get width() { return w ?? (placement === 'Top' ? topChar * String(text.characters).length : 7 * String(text.characters).length + 22); },
    get height() { return h ?? (placement === 'Top' ? 37 : 16); },
    // The text layers, then the bracket: a frame with no text in it.
    children: [...texts, { type: 'FRAME', name: 'bracket', children: [] } as unknown as FNode],
    findOne: (p: (x: XNode) => boolean) => texts.find(p) ?? null,
    resize(nw: number, nh: number) {
      if (n.layoutSizingHorizontal === 'FIXED') w = nw;
      if (n.layoutSizingVertical === 'FIXED') h = nh;
    },
    remove() { detach(n); (n as Record<string, unknown>).removed = true; },
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '',
    setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); },
  } as unknown as FNode;
  return n;
};
const backdropInstance = (): FNode => {
  const data = new Map<string, string>();
  let w = 320, h = 160;
  const n = {
    id: `B:${++seq}`, type: 'INSTANCE', name: '_inverse-backdrop', x: 0, y: 0,
    get width() { return w; }, get height() { return h; },
    resize(nw: number, nh: number) { w = nw; h = nh; },
    remove() { detach(n as FNode); (n as Record<string, unknown>).removed = true; },
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}/${k}`) ?? '',
    setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}/${k}`, v); },
  } as unknown as FNode;
  return n;
};
/** `topChar`: a column label's width per character, 7 unless a test draws labels as a plugin before #2705 did, each
 *  fixed to its column's width (0: the label never measures wider than its column). */
const fakeTemplates = (o: { labels?: boolean; backdrop?: boolean; scrim?: boolean; textNames?: readonly string[]; variants?: readonly [string, string]; topChar?: number } = {}) => {
  const [topName, leftName] = o.variants ?? ['Text=Top, surface=default', 'Text=Left, surface=default'];
  const labelSet = {
    type: 'COMPONENT_SET', name: '_Label',
    // As `furniture-templates.ts` builds it: two variant properties and the bracket switch.
    componentPropertyDefinitions: { Text: { type: 'VARIANT' }, surface: { type: 'VARIANT' }, 'Show bracket#1:0': { type: 'BOOLEAN', defaultValue: true } },
    children: [
      { type: 'COMPONENT', name: topName, width: 35, height: 37, children: [{ type: 'TEXT', name: 'text', characters: 'Label', width: 35 }], createInstance: () => labelInstance('Top', o.textNames, o.topChar) },
      { type: 'COMPONENT', name: leftName, width: 57, height: 16, children: [{ type: 'TEXT', name: 'text', characters: 'Label', width: 35 }], createInstance: () => labelInstance('Left', o.textNames) },
    ],
  };
  const backdrop = { type: 'COMPONENT', name: '_inverse-backdrop', fills: [{ type: 'SOLID', color: { r: 0.5, g: 0.5, b: 0.5 }, boundVariables: { color: { id: 'V:bound' } } }], createInstance: backdropInstance };
  // The Scrim component (#5436, in place of the retired `_scrim-backdrop` template), already bound, as a file that built
  // Scrim holds it: a standalone component named for its def, with no set, carrying the member stamp the build writes.
  const scrim = { type: 'COMPONENT', id: 'C:scrim', name: 'scrim', fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 0.4, boundVariables: { color: { id: 'V:scrim' } } }], createInstance: backdropInstance,
    getSharedPluginData: (_ns: string, key: string) => (key === 'memberStamp' ? 'scrim|0123456789abcdef|87' : '') };
  const api: FurnitureApi = {
    root: { findAllWithCriteria: () => [...(o.labels === false ? [] : [labelSet]), ...(o.backdrop === false ? [] : [backdrop]), ...(o.scrim === false ? [] : [scrim])] },
    loadFontAsync: async () => {},
  };
  return api;
};
/** The file as an update reads it, for a page built here: its component sets are the page's, and it holds the furniture
 *  templates `fakeTemplates` draws from, so the dry run's furniture check (#2803) finds them as the draw does. */
const fileRoot = (api: Record<string, unknown>, page: { children: FNode[] }) => {
  const root = api.root as { findAllWithCriteria: (c: unknown) => unknown[] };
  return {
    ...(root as object),
    findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET')
      : [...root.findAllWithCriteria(c), ...(c.types.some((t) => t === 'COMPONENT' || t === 'COMPONENT_SET') ? fakeTemplates().root.findAllWithCriteria(c as never) : [])]),
  };
};
const furnitureOn = (page: { children: FNode[] }): FNode[] => page.children.filter((c) => (c.getSharedPluginData as ((a: string, b: string) => string) | undefined)?.('prism3', 'furniture'));
const tagOf = (n: FNode) => JSON.parse(String((n.getSharedPluginData as (a: string, b: string) => string)('prism3', 'furniture'))) as { def: string; set: string; kind: string };
const textOf = (n: FNode): string => String((n.children as FNode[])?.[0]?.characters ?? '');

/* ── labels: the planner on a hand-laid grid ────────────────────────────────────────────────────────────── */
// 8 rows × 2 columns, laid out as the executor lays a grid: PAD 24, GAP 24, every member 100×40, so row r's top is
// 24 + 64r and column c's left is 24 + 124c. The set sits at (1000, 500). Rows, top to bottom:
//   0 default filled  true   1 default filled  false   2 default outline true   3 default outline false
//   4 inverse filled  true   5 inverse filled  false   6 inverse outline true   7 inverse outline false
// `size` is `medium` everywhere, so it never brackets; `leading icon` is on/off, so it is never labeled.
const ROWS: Record<string, string>[] = [];
for (const surface of ['default', 'inverse']) for (const appearance of ['filled', 'outline']) for (const lead of ['true', 'false'])
  ROWS.push({ surface, appearance, size: 'medium', 'leading icon': lead });
const GRID: GridMember[] = ROWS.flatMap((v, row) => ['rest', 'focus-visible'].map((state, col) => ({
  row, col, values: { ...v, state }, x: 24 + 124 * col, y: 24 + 64 * row, width: 100, height: 40,
})));
const LAYOUT = { rowKeys: ['surface', 'appearance', 'size', 'leading icon'], colKey: 'state', colVals: ['rest', 'focus-visible'] };

section('labels — the planner, on a hand-laid 8 × 2 grid at (1000, 500)');
{
  ok(sentenceCase('focus-visible') === 'Focus visible' && sentenceCase('read-only') === 'Read only' && sentenceCase('focus-visible-filled') === 'Focus visible filled' && sentenceCase('inverse') === 'Inverse',
    `labels/wording: variant values in sentence case ("${sentenceCase('focus-visible')}", "${sentenceCase('read-only')}")`);
  const p = planFurniture({ x: 1000, y: 500 }, GRID, LAYOUT);
  ok(JSON.stringify(p.columns) === JSON.stringify([
    { text: 'Rest', x: 1024, width: 100, bottom: 484 },
    { text: 'Focus visible', x: 1148, width: 100, bottom: 484 },
  ]), `labels/columns: one per state, over its column, bottoms 16 above the set (${JSON.stringify(p.columns)})`);
  ok(JSON.stringify(p.rowAxes) === JSON.stringify(['surface', 'appearance', 'size']), `labels/axes: surface, appearance and size are the labeled row axes; leading icon is on/off and is not (${JSON.stringify(p.rowAxes)})`);
  ok(JSON.stringify(p.rows) === JSON.stringify([
    { text: 'Inverse', axis: 'surface', level: 2, y: 780, height: 232 },
    { text: 'Filled', axis: 'appearance', level: 1, y: 524, height: 104 },
    { text: 'Outline', axis: 'appearance', level: 1, y: 652, height: 104 },
    { text: 'Filled', axis: 'appearance', level: 1, y: 780, height: 104 },
    { text: 'Outline', axis: 'appearance', level: 1, y: 908, height: 104 },
  ]), `labels/rows: one Inverse bracket over rows 4–7 (780, 232 high), Filled and Outline over each pair of rows (104 high), no size bracket where size does not vary (${JSON.stringify(p.rows)})`);
  ok(JSON.stringify(p.backdrops) === JSON.stringify([{ x: 1012, y: 768, width: 248, height: 256 }]),
    `labels/backdrop: one backdrop over the inverse rows' members, 12 past them on every side (${JSON.stringify(p.backdrops)})`);
  // Rows read in canvas order, not index order: the same grid with rows 0 and 7 swapped on the canvas.
  const swapped = GRID.map((m) => (m.row === 0 ? { ...m, y: 24 + 64 * 7 } : m.row === 7 ? { ...m, y: 24 } : m));
  const q = planFurniture({ x: 1000, y: 500 }, swapped, LAYOUT);
  ok(q.backdrops.length === 2, `labels/canvas order: an inverse row moved to the top splits the inverse band, so two backdrops, never one over a default row (${q.backdrops.length})`);
}

/* ── draw: the executor on the same grid ────────────────────────────────────────────────────────────────── */
section('draw — the executor places, tags, redraws and clears');
{
  // A set node holding the hand-laid grid's members, named as coordinates, and the layout naming each one's cell.
  const nameOf = (v: Record<string, string>) => Object.entries(v).map(([k, x]) => `${k}=${x}`).join(', ');
  const handLayout = { ...LAYOUT, cells: GRID.map((m) => ({ name: nameOf(m.values), row: m.row, col: m.col })) };
  const page = makePage();
  const handBg = { id: 'H:1', type: 'RECTANGLE', name: 'inverse-bg', x: 0, y: 0, width: 10, height: 10 } as unknown as FNode;
  page.appendChild(handBg);
  const other = labelInstance('Top');
  page.appendChild(other);
  (other.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'furniture', JSON.stringify({ v: 1, def: 'other-def', set: 'S:x', kind: 'label' }));
  const set = {
    id: 'S:grid', type: 'COMPONENT_SET', name: 'grid', x: 1000, y: 500, width: 272, height: 536,
    children: GRID.map((m) => ({ name: nameOf(m.values), x: m.x, y: m.y, width: m.width, height: m.height })),
  } as unknown as FNode;
  page.appendChild(set);
  const api = fakeTemplates();
  const o = await drawFurniture(api, set, handLayout, 'grid');
  const furn = furnitureOn(page).filter((n) => tagOf(n).def === 'grid');
  const labels = furn.filter((n) => tagOf(n).kind === 'label');
  const at = (text: string, i = 0) => labels.filter((n) => textOf(n) === text)[i];
  ok(o.columns === 2 && o.rows === 5 && o.backdrops === 1 && furn.length === 8, `draw/counts: 2 column labels, 5 row labels, 1 backdrop (${o.columns}, ${o.rows}, ${o.backdrops}; ${furn.length} tagged)`);
  const rest = at('Rest');
  ok(rest?.x === 1024 && rest?.y === 447 && rest?.width === 100, `draw/column: "Rest" at 1024,447, 100 wide (its bottom 16 above the set) (${rest?.x},${rest?.y},${rest?.width})`);
  const filled = at('Filled');
  const outline = at('Outline');
  ok(filled?.x === 920 && filled?.y === 524 && filled?.height === 104 && outline?.x === 913,
    `draw/rows: "Filled" right-aligned 16 left of the set at 920,524, 104 high; "Outline" (wider) at 913 (${filled?.x},${filled?.y},${filled?.height}; ${outline?.x})`);
  const inv = at('Inverse');
  ok(inv?.x === 834 && inv?.y === 780 && inv?.height === 232, `draw/nesting: "Inverse" in the next column out, 8 left of the widest label inside it, at 834,780, 232 high (${inv?.x},${inv?.y},${inv?.height})`);
  const bd = furn.find((n) => tagOf(n).kind === 'backdrop');
  ok(bd?.x === 1012 && bd?.y === 768 && bd?.width === 248 && bd?.height === 256 && page.children.indexOf(bd!) < page.children.indexOf(set),
    `draw/backdrop: 1012,768, 248×256, BEHIND the set (${bd?.x},${bd?.y},${bd?.width}×${bd?.height}; index ${page.children.indexOf(bd!)} vs set ${page.children.indexOf(set)})`);
  ok(furn.every((n) => tagOf(n).set === 'S:grid') && !(set.children as FNode[]).some((c) => c.type === 'INSTANCE'),
    `draw/tagged: every instance names its def and set, and none is inside the set`);
  const again = await drawFurniture(api, set, handLayout, 'grid');
  ok(again.cleared === 8 && furnitureOn(page).filter((n) => tagOf(n).def === 'grid').length === 8, `draw/redraw: a redraw clears the 8 it drew and draws 8 again (${again.cleared}, ${furnitureOn(page).filter((n) => tagOf(n).def === 'grid').length})`);
  ok(page.children.includes(other) && page.children.includes(handBg), `draw/others: another def's label and a hand-placed inverse-bg are untouched`);
  ok(clearFurniture(page, 'grid') === 8 && page.children.includes(other) && furnitureOn(page).length === 1, `draw/clear: clearing the def removes its 8 and nothing else`);
  const none = await drawFurniture(fakeTemplates({ labels: false, backdrop: false }), set, handLayout, 'grid');
  ok(none.columns + none.rows + none.backdrops === 0 && JSON.stringify(none.missing) === JSON.stringify(['_Label', '_inverse-backdrop']) && none.skipped.length === 0,
    `draw/no template: a file without the templates draws nothing and names both as missing (${JSON.stringify(none.missing)}; ${JSON.stringify(none.skipped)})`);

  // #2598 — THE RUN'S ONE LINE. Two sets built in a file with neither template: one line naming both, never one per
  // set, and the action to take. The wording is written out here, never read off the module.
  const none2 = await drawFurniture(fakeTemplates({ labels: false, backdrop: false }), set, handLayout, 'grid');
  const both = 'No canvas labels or inverse backdrops drawn: this file has no _Label or _inverse-backdrop component. Run Set up file, then build again';
  const buildItems = furnitureItems([none, none2], 'build');
  ok(buildItems.length === 1 && buildItems[0] === both,
    `templates/missing build: one line for the run, naming both templates and Set up file (${JSON.stringify(buildItems)})`);
  const updateItems = furnitureItems([none], 'update');
  ok(updateItems.length === 1 && updateItems[0] === both.replace('then build again', 'then run Update file again'),
    `templates/missing update: the update's line asks for an update again (${JSON.stringify(updateItems)})`);
  // Only `_Label` missing: the backdrop is drawn, and the line names the labels alone.
  const noLabel = await drawFurniture(fakeTemplates({ labels: false }), set, handLayout, 'grid');
  const labelOnly = furnitureItems([noLabel], 'build');
  ok(noLabel.backdrops === 1 && labelOnly.length === 1 && labelOnly[0] === 'No canvas labels drawn: this file has no _Label component. Run Set up file, then build again',
    `templates/missing label: the backdrop drawn, one line naming _Label alone (${noLabel.backdrops}; ${JSON.stringify(labelOnly)})`);
  ok(furnitureItems([o, again], 'build').length === 0, `templates/present: a file with both templates gets no line`);
  // The update's verdict: the line reaches its SUMMARY, the text an agent reads, as well as its lines.
  const verdict = { ok: true, headline: '✓ updated 3 in place', summary: 'grid: 3 updated in place.', lines: ['grid: 3 updated in place.'] };
  const withLine = withFurnitureItems(verdict, updateItems);
  ok(withLine.summary === `grid: 3 updated in place.\n${updateItems[0]}.` && withLine.lines[1] === `${updateItems[0]}.` && withLine.ok && withLine.headline === verdict.headline,
    `templates/update summary: the update's summary and lines both carry the line (${JSON.stringify(withLine.summary)})`);

  // #3326 PR 1 (Q3326.1 A) — THE TEMPLATE LINE AS A CAUSE. The verdict the line turns `⚠` names, as data, each set it is
  // about and the line as that set's reason, so the drawer never finds the warning by its words. Read off `causes`
  // only: the prose arms above still pass when the cause is dropped, which is what makes these the cause's own gate.
  // The wording is written out here, never read off the module.
  const otherSet = { ...none2, def: 'other' };
  const built = withTemplateWarning({ ok: true, headline: '✓ built 8', causes: [] as Cause[] }, [none, otherSet, o], 'build');
  const buildReason = `${both}.`;
  ok(!built.ok && built.headline === '⚠ built 8' && JSON.stringify(built.causes) === JSON.stringify([
    { kind: 'warn', subject: 'grid', what: 'built with problems', reasons: [buildReason] },
    { kind: 'warn', subject: 'other', what: 'built with problems', reasons: [buildReason] },
  ]), `templates/cause build: one cause per set that lacked a template, the template line its reason (${JSON.stringify(built.causes)})`);
  const updated = withTemplateWarning({ ok: true, headline: '✓ updated 3 in place', causes: [] as Cause[] }, [noLabel], 'update');
  ok(JSON.stringify(updated.causes) === JSON.stringify([{ kind: 'warn', subject: 'grid', what: 'updated with problems',
    reasons: ['No canvas labels drawn: this file has no _Label component. Run Set up file, then run Update file again.'] }]),
    `templates/cause update: the update's cause names the set and the update's line (${JSON.stringify(updated.causes)})`);
  // A set the verdict already holds a cause for keeps one cause: its reasons first, the template line after.
  const merged = withTemplateWarning({ ok: false, headline: '⚠ 1 set not verified', causes: [{ kind: 'warn', subject: 'grid', what: 'not verified', reasons: ['1 field still differs'] }] as Cause[] }, [none], 'update');
  ok(merged.causes.length === 1 && merged.causes[0].what === 'not verified' && JSON.stringify(merged.causes[0].reasons) === JSON.stringify(['1 field still differs', `${both.replace('then build again', 'then run Update file again')}.`]),
    `templates/cause merge: one cause per set, the template line after the set's own reason (${JSON.stringify(merged.causes)})`);
  const clean = { ok: true, headline: '✓ built 8', causes: [] as Cause[] };
  ok(withTemplateWarning(clean, [o, again], 'build') === clean, `templates/cause none: a file with both templates leaves the verdict and its causes as they were`);
  // #3467 (Q2 A), #4488 — A MISSING File Components PAGE IS A NOTE, WITH THE FIX. Literals throughout: the outcome is a set
  // whose usage sheets found no page for their shared parts.
  const sheets = (missing: string[]) => ({ def: 'badge', drawn: false, sections: [], replaced: 0, kept: [], skipped: [], misses: [], missing });
  const noPage = { ...again, def: 'badge', panel: sheets(['File Components']) };
  const HEAD = 'No usage sheets drawn: this file has no File Components page';
  const notedB = withTemplateWarning({ ok: true, headline: '✓ built 50 variants', causes: [] as Cause[] }, [noPage], 'build');
  ok(notedB.ok === true && notedB.headline === '✓ built 50 variants' && JSON.stringify(notedB.causes) === JSON.stringify([
    { kind: 'note', subject: null, what: `${HEAD}.`, reasons: ['Run Set up file, then build again.'] },
  ]), `#3467 sheets/note: only the page missing, the verdict stays ok and ✓, its one cause a note (${JSON.stringify(notedB)})`);
  const bothB = withTemplateWarning({ ok: true, headline: '✓ built 8', causes: [] as Cause[] }, [{ ...noPage, missing: ['_Label'] }], 'build');
  ok(!bothB.ok && bothB.headline === '⚠ built 8' && JSON.stringify(bothB.causes) === JSON.stringify([
    { kind: 'note', subject: null, what: `${HEAD}.`, reasons: ['Run Set up file, then build again.'] },
    { kind: 'warn', subject: 'badge', what: 'built with problems', reasons: ['No canvas labels drawn: this file has no _Label component. Run Set up file, then build again.'] },
  ]), `#3467 sheets/label still warns: _Label missing too, the run is ⚠ for _Label alone, the sheets a note (${JSON.stringify(bothB.causes)})`);
  ok(docBlockLine([noPage], 'build') === `${HEAD}. Run Set up file, then build again` && docBlockLine([noPage], 'update') === `${HEAD}. Run Set up file, then run Update file again`,
    `#3467 sheets/fix: Set up file, then the run again ("${docBlockLine([noPage], 'update')}")`);
  ok(docBlockLine([o, again], 'build') === '' && furnitureItems([noPage], 'build').length === 0,
    `#3467 sheets/none: no line when the page is there, and the warning items never carry it (${JSON.stringify(furnitureItems([noPage], 'build'))})`);
  clearFurniture(page, 'grid');
}

section('label text — the text layer a value goes into, whatever the file\'s _Label calls it (#2558)');
{
  // The hand-laid grid again; every label's text is read off its own text layers here, never through the module.
  const nameOf = (v: Record<string, string>) => Object.entries(v).map(([k, x]) => `${k}=${x}`).join(', ');
  const handLayout = { ...LAYOUT, cells: GRID.map((m) => ({ name: nameOf(m.values), row: m.row, col: m.col })) };
  const WANT = ['Rest', 'Focus visible', 'Filled', 'Outline', 'Filled', 'Outline', 'Inverse'].sort();
  const run = async (o: Parameters<typeof fakeTemplates>[0]) => {
    const page = makePage();
    const set = { id: 'S:grid', type: 'COMPONENT_SET', name: 'grid', x: 1000, y: 500, width: 272, height: 536,
      children: GRID.map((m) => ({ name: nameOf(m.values), x: m.x, y: m.y, width: m.width, height: m.height })) } as unknown as FNode;
    page.appendChild(set);
    const out = await drawFurniture(fakeTemplates(o), set, handLayout, 'grid');
    const labels = furnitureOn(page).filter((n) => tagOf(n).kind === 'label');
    const texts = labels.map((n) => (n.children as FNode[]).filter((c) => c.type === 'TEXT').map((c) => String(c.characters)));
    return { out, labels, texts };
  };
  const written = (r: Awaited<ReturnType<typeof run>>) => JSON.stringify(r.texts.map((t) => t.find((x) => x !== 'Label') ?? 'Label').sort());
  for (const [name, layers] of [['lowercase', ['text']], ['Text', ['Text']], ['TEXT', ['TEXT']], ['another name', ['Caption']]] as const) {
    const r = await run({ textNames: layers });
    ok(r.labels.length === 7 && written(r) === JSON.stringify(WANT) && r.out.fontMisses.length === 0,
      `label text/${name}: a _Label whose text layer is ${JSON.stringify(layers[0])} shows each axis value, no placeholder left and no miss (${written(r)}; ${JSON.stringify(r.out.fontMisses)})`);
  }
  // Two text layers, one of them "Text": that one takes the value, the other is left as it was.
  const two = await run({ textNames: ['Note', 'Text'] });
  ok(two.texts.every((t) => t[0] === 'Label' && t[1] !== 'Label') && two.out.fontMisses.length === 0,
    `label text/prefers the named layer: with "Note" and "Text", "Text" takes the value (${JSON.stringify(two.texts[0])})`);
  // Two text layers and none named text: a miss by name, never a guess.
  const amb = await run({ textNames: ['Note', 'Caption'] });
  ok(amb.texts.every((t) => t.every((x) => x === 'Label')) && amb.out.fontMisses.length === 7 && amb.out.fontMisses.every((m) => m === '_Label has 2 text layers and none named "text"'),
    `label text/ambiguous: two text layers and neither named "text" is reported, nothing written (${JSON.stringify([...new Set(amb.out.fontMisses)])})`);
  const none = await run({ textNames: [] });
  ok(none.labels.length === 7 && none.out.fontMisses.length === 7 && none.out.fontMisses.every((m) => m === '_Label has no text layer'),
    `label text/no layer: a _Label with no text layer reports "_Label has no text layer" for each label (${JSON.stringify([...new Set(none.out.fontMisses)])})`);
  // The variant, found by its properties in any case and order.
  const spelled = await run({ textNames: ['Text'], variants: ['surface=Default, Text=Top', 'Surface=default, text=Left'] });
  ok(spelled.out.columns === 2 && spelled.out.rows === 5 && spelled.out.skipped.length === 0 && written(spelled) === JSON.stringify(WANT),
    `label text/variant spelling: "surface=Default, Text=Top" and "Surface=default, text=Left" still select Top and Left (${spelled.out.columns}, ${spelled.out.rows}; ${JSON.stringify(spelled.out.skipped)})`);
  const wrong = await run({ variants: ['Text=Bottom, surface=default', 'Text=Left, surface=inverse'] });
  ok(wrong.out.columns + wrong.out.rows === 0 && wrong.out.skipped.length === 2,
    `label text/variant mismatch: Bottom and inverse members never stand in for Top and Left (${JSON.stringify(wrong.out.skipped)})`);
}

/* ── the pilot defs, built by the real executor ─────────────────────────────────────────────────────────── */
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
// #2666 — and the glyph a nested instance's swap override names (#2645): a real file holds the whole icon set.
const planComps = (n: { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];
const buildOnPage = async (id: string, keep: (p: AnatomyPlan) => boolean = () => true, more: { vars?: string[]; comps?: string[]; host?: (page: { children: Node[] }) => Record<string, unknown> } = {}) => {
  const all = plansOf(id), plans = all.filter(keep);   // the file has what the whole set binds, so an update can add the rest
  const page = makePage(`↳ ${id}`);
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)])), ...more.vars ?? []],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root)), ...more.comps ?? []])],
    page: page as unknown as { children: Node[] },
    ...more.host?.(page as unknown as { children: Node[] }),
    liveRoot: true,
    identities: true,
    // A glyph imports at its 24-unit artboard and its bound size scales it, as on the host (#2379). Progress (#2670) is
    // the first set to draw component-owned glyphs inline; every other set's glyphs are icon instances.
    scaleConstrained: true,
    // Progress sets the nested FieldMessage's caption (#2645 overrides), which needs the TEXT property the real
    // FieldMessage set declares; a catalog stub declares none unless given here.
    componentProps: { 'field-message': { 'message#1:0': { type: 'TEXT', defaultValue: 'This is a status message.' } } },
  }) as Record<string, unknown>;
  const built = await applyComponentPlan(plans, api as never, { targetPage: page as never });
  const set = page.children.find((c) => c.type === 'COMPONENT_SET') as FNode;
  return { plans, page, api, set, built };
};
/** The Button members an old-layout set holds out of the grouped grid's rows, worked out by hand from the two row
 *  orders, never read off `gridMoves`. The earlier order is filled default (12 rows), filled inverse (12), outline
 *  default (12), outline inverse (12), text default (24), text inverse (24). Grouped, filled default (rows 0–11) and
 *  text inverse (rows 72–95) keep their rows, and rows 12–71 move: 60 rows × 6 states. */
const MOVES = 360;
const boxOf = (set: FNode, m: FNode) => ({ x: Number(set.x) + Number(m.x), y: Number(set.y) + Number(m.y), w: Number(m.width), h: Number(m.height) });
const valuesOf = (name: string): Record<string, string> => Object.fromEntries(name.split(', ').map((kv) => [kv.slice(0, kv.indexOf('=')), kv.slice(kv.indexOf('=') + 1)]));

section('group / panel / backdrop — Button, built by the real executor');
{
  const { plans, page, set, api: bApi } = await buildOnPage('button');
  const members = set.children as FNode[];
  const inv = members.filter((m) => valuesOf(String(m.name)).surface === 'inverse');
  const def = members.filter((m) => valuesOf(String(m.name)).surface === 'default');
  const invTop = Math.min(...inv.map((m) => Number(m.y)));
  const invBottom = Math.max(...inv.map((m) => Number(m.y) + Number(m.height)));
  ok(inv.length === 288 && def.length === 288 && def.every((m) => Number(m.y) + Number(m.height) <= invTop || Number(m.y) >= invBottom),
    `group/contiguous: Button's 288 inverse members form one band no default member enters (${inv.length} inverse, ${def.filter((m) => !(Number(m.y) + Number(m.height) <= invTop || Number(m.y) >= invBottom)).length} default inside it)`);
  ok(def.every((m) => Number(m.y) < invTop), `group/outermost: the default block comes first, the inverse block below it`);
  ok(JSON.stringify(members.map((m) => m.name)) === JSON.stringify(plans.map(planComponentName)),
    'panel/order: the set holds its members in plan order — the grouping moved positions, not children');
  const defs = (set as unknown as { componentPropertyDefinitions: Record<string, { variantOptions?: string[] }> }).componentPropertyDefinitions;
  ok(JSON.stringify(defs.surface?.variantOptions) === JSON.stringify(['default', 'inverse'])
    && JSON.stringify(defs.appearance?.variantOptions) === JSON.stringify(['filled', 'outline', 'text'])
    // #2752 (owner decision Q1 B): medium leads, so the inserted Button is medium; Q213 had small first.
    && JSON.stringify(defs.size?.variantOptions) === JSON.stringify(['medium', 'small', 'large'])
    // #2501 (owner decision Q213): Pressed, with Pending after it, before Focus visible.
    && JSON.stringify(defs.state?.variantOptions) === JSON.stringify(['rest', 'hover', 'pressed', 'pending', 'focus-visible', 'disabled']),
    `panel/values: the properties panel reads surface, appearance, size and state in the def's order (#2386) (${JSON.stringify([defs.surface?.variantOptions, defs.appearance?.variantOptions, defs.size?.variantOptions])})`);

  const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'button');
  const furn = furnitureOn(page);
  const bds = furn.filter((n) => tagOf(n).kind === 'backdrop');
  const invLeft = Math.min(...inv.map((m) => boxOf(set, m).x));
  const invRight = Math.max(...inv.map((m) => boxOf(set, m).x + boxOf(set, m).w));
  const want = { x: invLeft - 12, y: Number(set.y) + invTop - 12, w: invRight - invLeft + 24, h: invBottom - invTop + 24 };
  const b = bds[0];
  ok(bds.length === 1 && b.x === want.x && b.y === want.y && b.width === want.w && b.height === want.h,
    `backdrop/covers: one backdrop, exactly the inverse members' box plus 12 (${bds.length}: ${b?.x},${b?.y} ${b?.width}×${b?.height} vs ${want.x},${want.y} ${want.w}×${want.h})`);
  const overlaps = def.filter((m) => { const r = boxOf(set, m); return b && r.y < Number(b.y) + Number(b.height) && r.y + r.h > Number(b.y); });
  ok(!!b && overlaps.length === 0 && page.children.indexOf(b) < page.children.indexOf(set), `backdrop/clear of default: no default member under it, and it sits behind the set (${overlaps.length})`);

  const rows = furn.filter((n) => tagOf(n).kind === 'label' && Number(n.x) < Number(set.x));
  const cols = furn.filter((n) => tagOf(n).kind === 'label' && Number(n.y) < Number(set.y));
  // #2501 (owner decision Q213): Pressed, with Pending after it, before Focus visible.
  ok(JSON.stringify(cols.map(textOf)) === JSON.stringify(['Rest', 'Hover', 'Pressed', 'Pending', 'Focus visible', 'Disabled']),
    `pilot/button columns: Rest, Hover, Pressed, Pending, Focus visible, Disabled (${JSON.stringify(cols.map(textOf))})`);
  const count = (t: string) => rows.filter((n) => textOf(n) === t).length;
  ok(rows.length === 35 && count('Inverse') === 1 && count('Filled') === 2 && count('Outline') === 2 && count('Text') === 2 && count('Default') === 2 && count('Flush') === 2 && count('Small') === 8 && count('Medium') === 8 && count('Large') === 8,
    `pilot/button rows: 35 — Inverse once; Filled, Outline, Text once per surface; Default and Flush inside each Text block only; Small, Medium, Large in each of 8 groups (${rows.length}: ${JSON.stringify(Object.fromEntries([...new Set(rows.map(textOf))].map((t) => [t, count(t)])))})`);
  const invLabel = rows.find((n) => textOf(n) === 'Inverse');
  ok(invLabel?.y === Number(set.y) + invTop && invLabel?.height === invBottom - invTop && Number(invLabel.x) + Number(invLabel.width) < Number(b?.x),
    `labels/inverse: the Inverse bracket spans the inverse band exactly, outside the backdrop (${invLabel?.y} vs ${Number(set.y) + invTop}, ${invLabel?.height} vs ${invBottom - invTop})`);
  ok(o.skipped.length === 0, `pilot/button: nothing skipped (${JSON.stringify(o.skipped)})`);
  // BELOW THE PAGE HEADER: a header already on the page sits with its bottom 80 above the set (`page-header.ts`), so
  // every column label must start below that line. 80 is written here, not imported.
  const topmost = Math.min(...cols.map((n) => Number(n.y)));
  ok(topmost > Number(set.y) - 80 && topmost === Number(set.y) - 16 - 37, `labels/below header: the column labels start ${Number(set.y) - topmost}px above the set, inside the header's 80px gap (${topmost})`);

  // AN EXISTING SET LAID OUT BY AN EARLIER PLUGIN: rows in the old order, appearance outermost. The test lays it
  // out from a plan list the pilot does not cover (`planSetLayout` keyed off a renamed component), then checks the
  // dry run reads nothing to change and a Build over the set moves members only.
  const grouped = new Map(members.map((m) => [String(m.name), Number(m.y)] as const));
  const ids = new Map(members.map((m) => [String(m.name), String(m.id)] as const));
  // Such a set had no labels yet: a label whose row somebody moved is one Prism3 can't tell is its own (#7009).
  clearFurniture(page, 'button');
  const oldLayout = planSetLayout(plans.map((p) => ({ ...p, component: 'button-before-2188' })), 'test');
  const rowY = new Map<number, number>();
  const newLayout = planSetLayout(plans, 'test');
  for (const c of newLayout.cells) rowY.set(c.row, grouped.get(c.name)!);
  for (const c of oldLayout.cells) (members.find((m) => m.name === c.name) as Record<string, unknown>).y = rowY.get(c.row);
  const host = {
    ...bApi,
    root: { ...(bApi.root as object), findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : (bApi.root as { findAllWithCriteria: (c: unknown) => unknown[] }).findAllWithCriteria(c)) },
  } as unknown as UpdateHost;
  const interleaved = (set.children as FNode[]).filter((m) => valuesOf(String(m.name)).surface === 'default' && Number(m.y) > Math.min(...(set.children as FNode[]).filter((x) => valuesOf(String(x.name)).surface === 'inverse').map((x) => Number(x.y)))).length;
  ok(interleaved > 0, `premise: the earlier layout interleaves inverse and default rows (${interleaved} default members below the first inverse one)`);
  const pre = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
  const c0 = pre.counts;
  ok(c0.move === MOVES && c0.current === 576 && c0.update + c0.add + c0.drop + c0.rename + c0.handEdited + c0.noBaseline + c0.unstamped + c0.revisionUnknown === 0 && pre.moves.length === 0 && pre.positions?.length === MOVES,
    `group/existing dry run: an old-layout Button reports ${MOVES} moves and nothing else — no rename, add, drop or hand edit (${JSON.stringify(c0)})`);
  ok(previewLine(pre) === `button: 576 variants. ${MOVES} to move.` && previewVerdict({ sets: [pre], missing: [], refused: [] }).headline === 'Would change 1 of 1',
    `group/existing dry run line: the moves are named (${previewLine(pre)})`);
  // FURNITURE ONLY OVER ONE INVERSE BLOCK: on the ungrouped set nothing is drawn, so no backdrop or bracket per band.
  const un = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'button');
  ok(furnitureOn(page).length === 0 && un.backdrops + un.rows + un.columns === 0 && un.skipped.length === 1 && /inverse rows aren't together yet/.test(un.skipped[0]),
    `furniture/ungrouped: an ungrouped set gets no labels and no backdrop, and says why (${furnitureOn(page).length}, ${JSON.stringify(un.skipped)})`);

  // THE UPDATE'S APPLY moves them: the grid re-laid in place, every id kept, nothing rewritten.
  const res = await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf((await previewUpdate(host, [{ def: 'button', plans }]))));
  const o1 = res.outcomes[0];
  const regrouped = (set.children as FNode[]).filter((m) => Number(m.y) !== grouped.get(String(m.name))).length;
  const keptIds = (set.children as FNode[]).every((m) => ids.get(String(m.name)) === String(m.id)) && page.children.filter((c) => c.type === 'COMPONENT_SET').length === 1;
  ok(!res.refusedAll && res.outcomes.length === 1 && o1.moved === MOVES && o1.updated.length + o1.added + o1.renamed + o1.deprecated.length === 0 && o1.identity.length === 0 && o1.content.length === 0 && regrouped === 0 && keptIds,
    `update/apply regroups: ${MOVES} moved, nothing updated, renamed or replaced, every member in the grouped layout, every id kept (${JSON.stringify({ refused: res.refusedAll, moved: o1?.moved, updated: o1?.updated.length, identity: o1?.identity, content: o1?.content, regrouped, keptIds })})`);
  const v1 = applyVerdict(res);
  ok(v1.ok && v1.headline === `✓ moved ${MOVES}` && v1.lines[0] === `button: ${MOVES} moved.`, `update/apply verdict: ${v1.headline} / ${v1.lines[0]}`);
  const next = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
  ok(next.counts.move === undefined && next.positions === undefined && previewLine(next) === 'button: up to date (576 variants).',
    `update/next dry run: reads current after the apply (${previewLine(next)})`);

  // A MEMBER PRISM3 DIDN'T BUILD, ON A PLANNED COORDINATE AND OFF THE GRID (#2471 review): Prism3 never touches a
  // member it didn't build (#2325, #2464), so the regroup never moves one, adoptable or not. The dry run lists no
  // move for it, the apply leaves it exactly where it is, and no verdict line counts it as moved and as left.
  // Mutation: `gridMoves` reporting unstamped members → `unbuilt/no move`, `unbuilt/left in place`, `unbuilt/verdict`.
  // This is the case where that member is the only thing off the grid; with stamped members moving too, the
  // executor's re-lay moves it as well (#2494).
  {
    const own = (set.children as FNode[])[10] as FNode & { setSharedPluginData(ns: string, k: string, v: string): void; getSharedPluginData(ns: string, k: string): string };
    const stampWas = own.getSharedPluginData(NS, STAMP_KEY);
    const yWas = Number(own.y);
    own.setSharedPluginData(NS, STAMP_KEY, '');
    own.y = yWas + 500;
    const at = JSON.stringify([own.x, own.y]);
    const p2 = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
    ok(p2.counts.unstamped === 1 && p2.adoptable.includes(String(own.name)) && p2.counts.move === undefined && !p2.positions?.includes(String(own.name)),
      `unbuilt/no move: the dry run lists no move for a member Prism3 didn't build, adoptable on a planned coordinate (${JSON.stringify({ move: p2.counts.move, positions: p2.positions, unstamped: p2.counts.unstamped, adoptable: p2.adoptable.length })}; ${previewLine(p2)})`);
    const r2 = await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf(await previewUpdate(host, [{ def: 'button', plans }])));
    const v2 = applyVerdict(r2);
    ok(JSON.stringify([own.x, own.y]) === at && own.getSharedPluginData(NS, STAMP_KEY) === '',
      `unbuilt/left in place: the apply leaves its x and y exactly as they were, and its stamp empty (${at} → ${JSON.stringify([own.x, own.y])})`);
    ok(!r2.outcomes[0]?.moved && !v2.lines.some((l) => /moved/.test(l) && /left as (it is|they are)/.test(l)),
      `unbuilt/verdict: no line counts the member as moved and as left (${v2.headline}; ${v2.lines[0]})`);
    // THE APPLY SAYS WHAT THE DRY RUN SAID (#2495, owner Q205 A): it entered the set with nothing to write, and the dry
    // run calls it "no changes", not up to date, since Adopt could claim a member. So its headline and set line are
    // the dry run's, never "already up to date". Mutation: the old fall-through restored → `unbuilt/apply as previewed`.
    const dry = previewVerdict({ sets: [p2], missing: [], refused: [] });
    ok(v2.headline === dry.headline && v2.lines[0] === previewLine(p2) && v2.headline === '✓ No changes found',
      `unbuilt/apply as previewed: the apply's headline and set line are the dry run's (${v2.headline} | ${v2.lines[0]} — the dry run: ${dry.headline} | ${previewLine(p2)})`);
    own.setSharedPluginData(NS, STAMP_KEY, stampWas);
    own.y = yWas;
    // And a set that IS up to date still reads so, on the dry run and on the apply.
    const p5 = (await previewUpdate(host, [{ def: 'button', plans }]));
    const r5 = applyVerdict(await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf(p5)));
    ok(previewLine(p5.sets[0]) === 'button: up to date (576 variants).' && r5.headline === '✓ already up to date' && r5.lines[0] === 'button: already up to date.',
      `unbuilt/up to date: with the member Prism3's again, the dry run reads up to date and the apply "already up to date" (${previewLine(p5.sets[0])} | ${r5.headline} | ${r5.lines[0]})`);
  }
  // ITS HEIGHT STILL COUNTS (#2471 review, UI lane): a member Prism3 didn't build is never moved, but the executor's
  // layout sizes its row by every member in it, so a taller one pushes every row below it down, and the dry run's row
  // tops must count it too. 558 is every member below its row: Button's grid is 96 rows of 6 states, member 10 sits in
  // row 2, so 93 rows × 6 = 558. It is also off the grid, so the apply's re-lay would move it without the executor's
  // guard (#2494): the apply moves the 558 and leaves it exactly where it is. Mutations: `gridMoves`' row heights
  // skipping unstamped members → `unbuilt/row height` (0 to move); the LAY OUT pass's unstamped guard removed →
  // `unbuilt/relay left` (✓ moved 559).
  {
    const own = (set.children as FNode[])[10] as FNode & { setSharedPluginData(ns: string, k: string, v: string): void; getSharedPluginData(ns: string, k: string): string };
    const [stampWas, hWas] = [own.getSharedPluginData(NS, STAMP_KEY), Number(own.height)];
    // The shim's height is worked out from the node's bindings and content, so the test overrides the accessor itself.
    const hDesc = Object.getOwnPropertyDescriptor(own, 'height')!;
    const yWas = Number(own.y);
    own.setSharedPluginData(NS, STAMP_KEY, '');
    Object.defineProperty(own, 'height', { configurable: true, enumerable: hDesc.enumerable, get: () => hWas + 40 });
    own.y = yWas + 500;
    const grew = Number(own.height);
    const at = JSON.stringify([own.x, own.y]);
    const p3 = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
    ok(grew === hWas + 40 && previewLine(p3) === 'button: 576 variants. 558 to move, 1 not built by Prism3.' && !p3.positions?.includes(String(own.name)),
      `unbuilt/row height: a member Prism3 didn't build, taller than its row, moves every row below it, and is not itself a move (${hWas} → ${grew}px; ${previewLine(p3)})`);
    const r3 = await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf(await previewUpdate(host, [{ def: 'button', plans }])));
    const v3 = applyVerdict(r3);
    ok(v3.headline === '✓ moved 558' && v3.lines[0] === 'button: 558 moved, 1 left as it is.' && JSON.stringify([own.x, own.y]) === at,
      `unbuilt/relay left: the apply moves the 558 and leaves the member Prism3 didn't build exactly where it is (${v3.headline}; ${v3.lines[0]}; ${at} → ${JSON.stringify([own.x, own.y])})`);
    own.setSharedPluginData(NS, STAMP_KEY, stampWas);
    Object.defineProperty(own, 'height', hDesc);
    own.y = yWas;
    // Put the grid back for the arms below: with its height restored, the 558 move back up.
    await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf(await previewUpdate(host, [{ def: 'button', plans }])));
  }
  // ITS WIDTH STILL COUNTS (#2521 review, UI lane; the twin of `unbuilt/row height`): a member Prism3 didn't build, wider
  // than its column, pushes every column to its right across, and the dry run's column lefts must count it too. Read
  // off a member in the REST column, which leads Button's six state columns before #2509's reorder (owner decision
  // Q213) and after it, so 480 holds on both: 5 columns to its right × 96 rows. Mutation: `gridMoves`' column widths
  // skipping unstamped members (`if (m.stamp) colW[…] = …`) → `unbuilt/column width` (0 to move).
  {
    const own = (set.children as FNode[]).find((m) => /(^|, )state=rest(,|$)/.test(String(m.name))) as FNode & { setSharedPluginData(ns: string, k: string, v: string): void; getSharedPluginData(ns: string, k: string): string };
    const [stampWas, wWas] = [own.getSharedPluginData(NS, STAMP_KEY), Number(own.width)];
    const wDesc = Object.getOwnPropertyDescriptor(own, 'width')!;
    own.setSharedPluginData(NS, STAMP_KEY, '');
    Object.defineProperty(own, 'width', { configurable: true, enumerable: wDesc.enumerable, get: () => wWas + 400 });
    const grew = Number(own.width);
    const p4 = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
    ok(grew === wWas + 400 && previewLine(p4) === 'button: 576 variants. 480 to move, 1 not built by Prism3.' && !p4.positions?.includes(String(own.name)),
      `unbuilt/column width: a member Prism3 didn't build, wider than its column, moves every column to its right, and is not itself a move (${wWas} → ${grew}px; ${previewLine(p4)})`);
    own.setSharedPluginData(NS, STAMP_KEY, stampWas);
    Object.defineProperty(own, 'width', wDesc);
  }
  // A STAMP THAT ISN'T PRISM3'S (#2471 review, UI lane): a member whose stamp is malformed is read as not built by
  // Prism3 (`ownedView`), so it is never a move either, however far off the grid it sits. Mutation: `gridMoves` handed
  // the members as read rather than as `ownedView` reads them → `unbuilt/stamp not ours`, `unbuilt/stamp not ours left`.
  {
    const own = (set.children as FNode[])[12] as FNode & { setSharedPluginData(ns: string, k: string, v: string): void; getSharedPluginData(ns: string, k: string): string };
    const [stampWas, yWas] = [own.getSharedPluginData(NS, STAMP_KEY), Number(own.y)];
    own.setSharedPluginData(NS, STAMP_KEY, 'not a prism3 stamp');
    own.y = yWas + 500;
    const at = JSON.stringify([own.x, own.y]);
    const p4 = (await previewUpdate(host, [{ def: 'button', plans }])).sets[0];
    ok(p4.counts.move === undefined && !p4.positions?.includes(String(own.name)) && p4.counts.unstamped === 1,
      `unbuilt/stamp not ours: a member with a malformed stamp, off the grid, is not listed as a move (${JSON.stringify({ move: p4.counts.move, unstamped: p4.counts.unstamped })}; ${previewLine(p4)})`);
    await applyUpdate(host as never, bApi as never, [{ def: 'button', plans }], previewHashOf(await previewUpdate(host, [{ def: 'button', plans }])));
    ok(JSON.stringify([own.x, own.y]) === at && own.getSharedPluginData(NS, STAMP_KEY) === 'not a prism3 stamp',
      `unbuilt/stamp not ours left: the apply leaves it exactly where it is, its stamp as it was (${at} → ${JSON.stringify([own.x, own.y])})`);
    own.setSharedPluginData(NS, STAMP_KEY, stampWas);
    own.y = yWas;
  }
  const drawn = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'button');
  const after1 = furnitureOn(page);
  ok(drawn.backdrops === 1 && after1.filter((n) => tagOf(n).kind === 'backdrop').length === 1 && after1.filter((n) => tagOf(n).kind === 'label' && textOf(n) === 'Inverse').length === 1,
    `update/furniture once: one backdrop and one Inverse bracket after the regroup (${after1.filter((n) => tagOf(n).kind === 'backdrop').length} backdrops, ${after1.filter((n) => textOf(n) === 'Inverse').length} Inverse)`);

  // A BUILD over an old-layout set regroups it the same way.
  for (const c of oldLayout.cells) (members.find((m) => m.name === c.name) as Record<string, unknown>).y = rowY.get(c.row);
  await applyComponentPlan(plans, bApi as never, { targetPage: page as never });
  const after = page.children.find((c) => c.type === 'COMPONENT_SET') as FNode;
  const back = (after.children as FNode[]).filter((m) => Number(m.y) !== grouped.get(String(m.name))).length;
  const sameIds = (after.children as FNode[]).every((m) => ids.get(String(m.name)) === String(m.id)) && after === set;
  ok(back === 0 && sameIds && (after.children as FNode[]).length === 576, `group/existing build: a Build over it moves every member into the grouped layout and keeps every member's id (${back} misplaced, ids kept: ${sameIds})`);
}

section('pilot — Tag and Text field: label texts and column positions');
for (const [id, wantCols, wantRows] of [
  ['tag', ['Rest', 'Hover', 'Pressed', 'Focus visible', 'Disabled'],
    // #2752 (owner decision Q1 B): each size ladder reads medium, small, large, the field family's order.
    ['Select', 'Dismissible', 'Unselected', 'Selected', 'Medium', 'Small', 'Large', 'Medium', 'Small', 'Large', 'Medium', 'Small', 'Large']],
  ['text-field', ['Rest', 'Hover', 'Filled', 'Focus visible', 'Focus visible filled', 'Disabled', 'Read only'],
    ['Default', 'Error', 'Warning', 'Success', ...Array.from({ length: 4 }, () => ['Medium', 'Small', 'Large']).flat()]],
  // #2317: the Password field is TextField's grid, from the shared field factory.
  ['password-field', ['Rest', 'Hover', 'Filled', 'Focus visible', 'Focus visible filled', 'Disabled', 'Read only'],
    ['Default', 'Error', 'Warning', 'Success', ...Array.from({ length: 4 }, () => ['Medium', 'Small', 'Large']).flat()]],
  // #2888: the Search field is TextField's grid too.
  ['search-field', ['Rest', 'Hover', 'Filled', 'Focus visible', 'Focus visible filled', 'Disabled', 'Read only'],
    ['Default', 'Error', 'Warning', 'Success', ...Array.from({ length: 4 }, () => ['Medium', 'Small', 'Large']).flat()]],
  // #2343 PR 4: the Card number field is TextField's grid too.
  ['card-number-field', ['Rest', 'Hover', 'Filled', 'Focus visible', 'Focus visible filled', 'Disabled', 'Read only'],
    ['Default', 'Error', 'Warning', 'Success', ...Array.from({ length: 4 }, () => ['Medium', 'Small', 'Large']).flat()]],
  // #2606: the Number input is TextField's grid too.
  ['number-input', ['Rest', 'Hover', 'Filled', 'Focus visible', 'Focus visible filled', 'Disabled', 'Read only'],
    ['Default', 'Error', 'Warning', 'Success', ...Array.from({ length: 4 }, () => ['Medium', 'Small', 'Large']).flat()]],
] as const) {
  const { plans, page, set } = await buildOnPage(id);
  const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), id);
  const furn = furnitureOn(page);
  const cols = furn.filter((n) => Number(n.y) < Number(set.y));
  const rows = furn.filter((n) => Number(n.x) < Number(set.x));
  ok(JSON.stringify(cols.map(textOf)) === JSON.stringify(wantCols), `pilot/${id} columns: ${JSON.stringify(cols.map(textOf))}`);
  // Rows grouped by column, outermost first, top to bottom — the order the executor draws them, innermost first, is
  // reversed here so the literal reads outer to inner.
  const byLevel = [...new Set(rows.map((n) => Number(n.x) + Number(n.width)))].sort((a, b) => a - b);
  const ordered = byLevel.flatMap((right) => rows.filter((n) => Number(n.x) + Number(n.width) === right).sort((a, b) => Number(a.y) - Number(b.y)).map(textOf));
  ok(JSON.stringify(ordered) === JSON.stringify(wantRows), `pilot/${id} rows: ${JSON.stringify(ordered)}`);
  // Each column label over its own column, measured off the shim's members.
  const members = set.children as FNode[];
  const colKey = 'state';
  const placed = cols.every((c, i) => {
    const ms = members.filter((m) => valuesOf(String(m.name))[colKey] === ['rest', 'hover', 'pressed', 'focus-visible', 'disabled', 'filled', 'focus-visible-filled', 'read-only'].find((v) => sentenceCase(v) === textOf(c)));
    const left = Math.min(...ms.map((m) => boxOf(set, m).x));
    const right = Math.max(...ms.map((m) => boxOf(set, m).x + boxOf(set, m).w));
    // A label wider than its column is centered on it (#4599 made Tag's columns 84 wide at the shim's real space px, under
    // the 91px "Focus visible"); every other label spans its column exactly.
    const spansCol = (c.x === left && c.width === right - left) || (Number(c.width) > right - left && Number(c.x) + Number(c.width) / 2 === (left + right) / 2);
    return ms.length > 0 && spansCol && Number(c.y) + Number(c.height) === Number(set.y) - 16 && i >= 0;
  });
  ok(placed, `pilot/${id} column boxes: every column label spans its column's members (or, wider than the column, is centered on it) and ends 16 above the set`);
  // Each innermost row label spans its row's members exactly.
  const inner = rows.filter((n) => Number(n.x) + Number(n.width) === Number(set.x) - 16);
  // The shim sizes members from their bindings, not their values, so most rows here are thinner than the label's 16px
  // and take the thin-row rule (#2568): the label keeps its height, centered on one row's members.
  const spans = inner.every((n) => (members.some((m) => boxOf(set, m).y === n.y) && members.some((m) => boxOf(set, m).y + boxOf(set, m).h === Number(n.y) + Number(n.height)))
    || members.some((m) => boxOf(set, m).h < 16 && boxOf(set, m).y + boxOf(set, m).h / 2 === Number(n.y) + Number(n.height) / 2));
  ok(inner.length === (id === 'tag' ? 9 : 12) && spans, `labels/rows ${id}: each innermost bracket starts on a member's top and ends on a member's bottom, or is centered on a row thinner than itself (${inner.length})`);
  ok(o.backdrops === 0 && !o.skipped.length, `pilot/${id}: no inverse rows, so no backdrop, and nothing skipped (${o.backdrops})`);
}

/* ── a row thinner than its label (#2568, owner decision Q258 A) ─────────────────────────────────────────── */
section('thin row — Divider: a 1px row draws its label centered, with no bracket');
{
  // Divider's PLAIN members (#3051): since the labeled member (16px, one label line box) joined the horizontal row, no
  // row of the real set is thinner than its label, so the rule is held on the five plain members, the set as it stood.
  // #3382: at one strength (bold), so the emphasis axis adds no outer row band around them.
  const { plans, page, set } = await buildOnPage('divider', (p) => (p.coord as Record<string, string>).labeled !== 'true' && (p.coord as Record<string, string>).emphasis !== 'subtle');
  // The shim sizes a member from its bindings, not their values, so the live sizes are written here: the horizontal
  // rule is `border-width.hairline` (1px) tall, the vertical one its nominal length, and the labeled rule (#3051) one
  // label line box, `type.label.md.line-box` (16px). Literals, as measured live.
  const members = set.children as FNode[];
  for (const m of members) {
    const v = valuesOf(String(m.name));
    const h = v.orientation === 'vertical' ? 48 : v.labeled === 'true' ? 16 : 1;
    Object.defineProperty(m, 'height', { configurable: true, enumerable: true, get: () => h });
  }
  await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'divider');
  const rows = furnitureOn(page).filter((n) => Number(n.x) < Number(set.x));
  const bracketOn = (n: FNode): boolean => (n.componentProperties as Record<string, { value: boolean }>)['Show bracket#1:0'].value;
  // The oracle is the members' boxes, never the plan: a row is thin where its members are shorter than the label's
  // own 16px (the shim's hug height, `labelInstance`).
  const rowOf = (n: FNode) => members.filter((m) => boxOf(set, m).y < Number(n.y) + Number(n.height) && boxOf(set, m).y + boxOf(set, m).h > Number(n.y));
  const thin = rows.filter((n) => rowOf(n).every((m) => Number(m.height) < 16));
  const tall = rows.filter((n) => !thin.includes(n));
  ok(thin.length === 1 && textOf(thin[0]) === 'Horizontal' && thin.every((n) => !bracketOn(n)),
    `thin row/no bracket: every label on a row thinner than itself has its bracket off (${thin.length} thin: ${thin.map((n) => `${textOf(n)} ${bracketOn(n) ? 'on' : 'off'}`).join(', ')})`);
  ok(thin.every((n) => Number(n.height) === 16),
    `thin row/not clipped: each keeps its own 16px height, never the row's (${thin.map((n) => n.height).join(', ')})`);
  const centered = thin.every((n) => { const ms = rowOf(n); const top = Math.min(...ms.map((m) => boxOf(set, m).y)); const bottom = Math.max(...ms.map((m) => boxOf(set, m).y + boxOf(set, m).h)); return Number(n.y) + Number(n.height) / 2 === (top + bottom) / 2; });
  ok(centered, `thin row/centered: each label's middle sits on its row's middle (${thin.map((n) => `${n.y}+${n.height}`).join(', ')})`);
  ok(tall.length > 0 && tall.every((n) => bracketOn(n) && rowOf(n).some((m) => boxOf(set, m).y === Number(n.y))),
    `thin row/others unchanged: a row as tall as its label keeps its bracket and spans its row (${tall.length}: ${tall.map(textOf).join(', ')})`);
}

/* ── column labels read in full on a narrow set (#2705) ─────────────────────────────────────────────────── */
section('columns — radio-control: every column label reads in full, the columns widen to the widest, and Update keeps it');
{
  // The narrowest set: radio-control's members are at most 32px wide in the shim (every size, every column), so a label
  // fixed to its column was 32px and "Focus visible" read as "is vis" (the owner's QA, 2026-10-15). The fake `_Label`
  // measures 7px a character (`labelInstance`), so the widest, "Focus visible", is 91px: each column widens to 91, its
  // 32px members centered in it, 30px in (59 spare, rounded), and the columns sit 91 + 24 apart from 24 in. All by hand.
  const STATES = ['Rest', 'Hover', 'Pressed', 'Focus visible', 'Disabled'];
  const TEXT_W = (t: string) => 7 * t.length;
  const MEMBER_X = [54, 169, 284, 399, 514];
  const SET_W = 5 * 91 + 4 * 24 + 2 * 24;
  const { plans, page, api, set } = await buildOnPage('radio-control');
  const members = set.children as FNode[];
  const ids = new Map(members.map((m) => [String(m.name), String(m.id)] as const));
  const host = {
    ...api,
    root: fileRoot(api, page),
  } as unknown as UpdateHost;
  const targets = [{ def: 'radio-control', plans }];
  const colOf = (m: FNode) => STATES.indexOf(sentenceCase(valuesOf(String(m.name)).state));
  // Its labels as a plugin before the fix drew them: each fixed to its 32px column.
  await drawFurniture(fakeTemplates({ topChar: 0 }), set, furnitureLayout(plans), 'radio-control');
  ok(members.every((m) => Number(m.width) <= 32) && members.every((m) => colOf(m) >= 0),
    `premise: radio-control's members are 32px wide or less, one state column each (${Math.max(...members.map((m) => Number(m.width)))})`);
  // AN EXISTING FILE: the set as a build before this fix left it, its grid unwidened. The update corrects it in place:
  // the apply (nothing to write) then the furniture, as `main.ts` runs an update.
  const pre = (await previewUpdate(host, targets)).sets[0];
  ok(!!pre && previewLine(pre) === `radio-control: up to date (${members.length} variants).`, `premise: a set built before the fix reads up to date (${pre ? previewLine(pre) : 'no set read'})`);
  await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)));
  const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'radio-control');
  const cols = furnitureOn(page).filter((n) => Number(n.y) < Number(set.y));
  ok(JSON.stringify(cols.map(textOf)) === JSON.stringify(STATES) && o.columns === 5, `columns/texts: ${JSON.stringify(cols.map(textOf))}`);
  // THE ISSUE'S CHECK: each label at least as wide as its own text, measured off the label against the text.
  ok(cols.every((c) => Number(c.width) >= TEXT_W(textOf(c))),
    `columns/full text: every column label is at least as wide as its text (${cols.map((c) => `${textOf(c)} ${c.width}/${TEXT_W(textOf(c))}`).join(', ')})`);
  const sorted = [...cols].sort((a, b) => Number(a.x) - Number(b.x));
  const gaps = sorted.slice(1).map((c, i) => Number(c.x) - (Number(sorted[i].x) + Number(sorted[i].width)));
  ok(gaps.every((g) => g >= 24), `columns/clear: no two column labels meet, each 24px or more from the next (${gaps.join(', ')})`);
  // Each label centered over its own column's members.
  const centered = cols.every((c) => {
    const ms = members.filter((m) => STATES[colOf(m)] === textOf(c));
    const left = Math.min(...ms.map((m) => boxOf(set, m).x));
    const right = Math.max(...ms.map((m) => boxOf(set, m).x + boxOf(set, m).w));
    return ms.length > 0 && Number(c.x) + Number(c.width) / 2 === (left + right) / 2;
  });
  ok(centered, `columns/centered: each label is centered over its column's members`);
  ok(members.every((m) => Number(m.x) === MEMBER_X[colOf(m)]) && Number(set.width) === SET_W,
    `columns/grid: each column 91 wide, its members 30 in, the set ${SET_W} wide (${[...new Set(members.map((m) => Number(m.x)))].join(', ')}; ${set.width})`);
  ok(members.every((m) => ids.get(String(m.name)) === String(m.id)), `columns/in place: every member keeps its id`);
  // THE NEXT DRY RUN READS THE WIDENED GRID AS UP TO DATE: no member to move back.
  const next = (await previewUpdate(host, targets)).sets[0];
  ok(!!next && previewLine(next) === `radio-control: up to date (${members.length} variants).` && !next.counts.move,
    `columns/converges: the next dry run reads up to date, nothing to move (${next ? previewLine(next) : 'no set read'})`);
  // AND THE NEXT UPDATE'S LAY OUT PASS KEEPS IT: the executor reads the recorded width, before any furniture redraw.
  // An update with nothing to write never lays the grid out, so one member is stamped by an earlier executor revision:
  // the update writes it again, and its lay out pass re-lays the whole set.
  const stamp = String((members[0].getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY));
  (members[0].setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, `${stamp.split('|').slice(0, 2).join('|')}|1`);
  const again = (await previewUpdate(host, targets)).sets[0];
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)));
  ok(again?.counts.update === 1 && res.outcomes[0]?.updated.length === 1 && members.every((m) => Number(m.x) === MEMBER_X[colOf(m)]) && Number(set.width) === SET_W,
    `columns/apply keeps: an update that writes a member lays the widened grid (${again?.counts.update} to update, ${res.outcomes[0]?.updated.length} updated; ${[...new Set(members.map((m) => Number(m.x)))].join(', ')}; ${set.width})`);

  // A SET LAID OUT BY HAND: one member off the grid, so nothing moves; the labels still read in full.
  const hand = await buildOnPage('radio-control');
  const hm = hand.set.children as FNode[];
  hm[0].x = Number(hm[0].x) + 5;
  const handX = hm.map((m) => Number(m.x));
  await drawFurniture(fakeTemplates(), hand.set, furnitureLayout(hand.plans), 'radio-control');
  const handCols = furnitureOn(hand.page).filter((n) => Number(n.y) < Number(hand.set.y));
  ok(hm.every((m, i) => Number(m.x) === handX[i]) && handCols.every((c) => Number(c.width) >= TEXT_W(textOf(c))),
    `columns/hand laid: a member off the grid, so no member moves, and every label still reads in full`);
}

// The Radio page, its three sets built before the fix, side by side: a fresh page for each arm below.
const radioPage = async () => {
  const IDS = ['radio-control', 'radio-row', 'radio-group'];
  const plansBy = new Map(IDS.map((id) => [id, plansOf(id)] as const));
  const all = [...plansBy.values()].flat();
  const page = makePage('↳ Radio');
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page: page as unknown as { children: Node[] },
    liveRoot: true,
    identities: true,
  }) as Record<string, unknown>;
  // Their labels as a plugin before the fix drew them: each column label fixed to its column. Each set is placed again
  // once its labels are drawn, as `main.ts` builds (#2723): radio-row and radio-group draw row labels left of their
  // frames (their status axis, #2751), so a set placed by its frame alone would start short of `SET_GAP`.
  const sets: FNode[] = [];
  for (const id of IDS) {
    const built = await applyComponentPlan(plansBy.get(id)!, api as never, { targetPage: page as never });
    const set = page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id) as FNode;
    await drawFurniture(fakeTemplates({ topChar: 0 }), set, furnitureLayout(plansBy.get(id)!), id);
    if (built.placed) seatNewSet(set as never, id);
    sets.push(set);
  }
  const host = {
    ...api,
    root: fileRoot(api, page),
  } as unknown as UpdateHost;
  const targets = IDS.map((id) => ({ def: id, plans: plansBy.get(id)! }));
  // ONE UPDATE, as `main.ts` runs it: the apply redraws each set's furniture (`furnish`) and re-spaces from it (Q358 A).
  const furnish = async (def: string, set: { id?: unknown }) => [await drawFurniture(fakeTemplates(), sets.find((x) => x.id === set.id)!, furnitureLayout(plansBy.get(def)!), def)];
  const box = (n: FNode) => ({ x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
  const meets = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const hitsOf = (): string[] => {
    const furn = furnitureOn(page);
    const out: string[] = [];
    for (const f of furn) {
      for (const st of sets) if (st.name !== tagOf(f).def && meets(box(f), box(st))) out.push(`"${textOf(f)}" of ${tagOf(f).def} on ${String(st.name)}`);
      for (const g of furn) if (tagOf(g).def !== tagOf(f).def && meets(box(f), box(g))) out.push(`"${textOf(f)}" of ${tagOf(f).def} on "${textOf(g)}" of ${tagOf(g).def}`);
    }
    return out;
  };
  // The visible gap between each set (with its furniture) and the next, left to right.
  const gaps = (): number[] => {
    const seen = IDS.map((id, i) => {
      const all2 = [sets[i], ...furnitureOn(page).filter((f) => tagOf(f).def === id)];
      return { left: Math.min(...all2.map((n) => Number(n.x))), right: Math.max(...all2.map((n) => Number(n.x) + Number(n.width))) };
    });
    return seen.slice(1).map((v, i) => Math.round((v.left - seen[i].right) * 100) / 100);
  };
  return { page, api, sets, host, targets, furnish, hitsOf, gaps };
};

section('columns — the Radio page, built before the fix: Update widens each set in place and keeps the page clear');
{
  const { page, api, sets, host, targets, furnish, hitsOf, gaps } = await radioPage();
  const IDS = sets.map((x) => String(x.name));
  const widthWas = Number(sets[0].width);
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
  const between = hitsOf();
  const settled = res.outcomes.filter((o) => o.setMoved).map((o) => o.set);
  const next = await previewUpdate(host, targets);
  // Every set read up to date, so nothing else wrote: the moves save the named version themselves (Q7).
  ok(res.version === 'Saved before Prism3 updated 2 sets',
    `columns/shared page version: the settling moves are the update's first write, so they save the named version first, naming the sets that move (${res.version})`);
  ok(Number(sets[0].width) > widthWas && between.length === 0 && JSON.stringify(settled) === JSON.stringify(['radio-row', 'radio-group']) && gaps().every((g) => g >= 160)
    && next.sets.every((p) => !p.setMove) && previewVerdict(next).headline === '✓ All sets up to date',
    `columns/shared page: ONE Update widens radio-control (${widthWas} → ${Number(sets[0].width)}) and moves ${JSON.stringify(settled)} clear in the same apply; no label meets another set or its labels (${between.length}: ${between.slice(0, 3).join('; ')}), the gaps read ${JSON.stringify(gaps())}, and the next dry run moves nothing (${previewVerdict(next).headline})`);

  // LABELS THAT SHRINK IN THE UPDATE (#2734). The page as an older plugin left it: radio-row's leftmost label wider than
  // it draws now, reaching 50px past the set's left edge, and radio-row and radio-group each 160 clear of the set to their left, measured from those wider
  // labels. The dry run sees exactly 160 and lists nothing. The Update redraws the labels at their width, which leaves
  // 210; the two sets sat at Prism3's spacing just before, so the same Update puts them back at exactly 160, where they
  // stood before the stretch. Mutation: the snug sets not passed to the second pass → 210 here.
  const settledAt = sets.map((x) => Number(x.x));
  const shift = (i: number, dx: number) => { sets[i].x = Number(sets[i].x) + dx; for (const f of furnitureOn(page).filter((g) => tagOf(g).def === IDS[i])) f.x = Number(f.x) + dx; };
  const rowFurn = furnitureOn(page).filter((g) => tagOf(g).def === IDS[1]);
  // An older plugin kept no record of its draw (#7009).
  for (const n of rowFurn) (n.setSharedPluginData as (a: string, b: string, v: string) => void)('prism3', 'furniture', JSON.stringify({ ...tagOf(n), as: undefined }));
  const leftmost = rowFurn.reduce((a, b) => (Number(b.x) < Number(a.x) ? b : a));
  // Stretched left until it hangs 50px past radio-row's visible left edge (its frame, or a label already past it).
  const edge = Math.min(Number(sets[1].x), Number(leftmost.x)) - 50;
  const grow = Number(leftmost.x) - edge;
  (leftmost as Record<string, unknown>).layoutSizingHorizontal = 'FIXED';
  (leftmost as unknown as { resize: (w: number, h: number) => void }).resize(Number(leftmost.width) + grow, Number(leftmost.height));
  leftmost.x = edge;
  shift(1, 50);
  shift(2, 50);
  const stretched = gaps();
  const pre = await previewUpdate(host, targets);
  const res2 = await applyUpdate(host as never, api as never, targets, previewHashOf(pre), { furnish });
  const after = await previewUpdate(host, targets);
  ok(JSON.stringify(stretched) === JSON.stringify([160, 160]) && pre.sets.every((p) => !p.setMove)
    && JSON.stringify(gaps()) === JSON.stringify([160, 160]) && JSON.stringify(sets.map((x) => Number(x.x))) === JSON.stringify(settledAt)
    && JSON.stringify(res2.outcomes.filter((o) => o.setMoved).map((o) => o.set)) === JSON.stringify(['radio-row', 'radio-group'])
    && hitsOf().length === 0 && after.sets.every((p) => !p.setMove) && previewVerdict(after).headline === '✓ All sets up to date',
    `columns/labels shrink: 160 from a label reaching 50px further than it draws (${JSON.stringify(stretched)}, the dry run lists ${pre.sets.filter((p) => p.setMove).length} moves); ONE Update redraws them and puts radio-row and radio-group back at 160 (${JSON.stringify(gaps())}; at ${JSON.stringify(sets.map((x) => Number(x.x)))}, before the stretch ${JSON.stringify(settledAt)}), and the next dry run moves nothing (${previewVerdict(after).headline})`);
}

// THE SAME AFTER THE UPDATE'S OWN RE-SPACING (#7014 review), run for real: it moves radio-row and radio-group clear of the
// widened set. Each piece's record holds where its set is now. radio-row is then moved with one caption, and every piece of
// radio-group dragged off it.
section('columns — pieces after an update re-spaced their sets (#7009)');
{
  const { page, api, sets, host, targets, furnish } = await radioPage();
  const run = async () => applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
  const res = await run(), of = (i: number): FNode[] => furnitureOn(page).filter((g) => tagOf(g).def === sets[i].name);
  const at = (n: FNode) => (tagOf(n) as unknown as { as: { at: { on: string; x: number; y: number } } }).as.at;
  const behind = [0, 1, 2].flatMap((i) => of(i).filter((n) => at(n).x !== Number(sets[i].x) || at(n).y !== Number(sets[i].y) || at(n).on !== page.id));
  const moved = res.outcomes.filter((o) => o.setMoved).map((o) => o.set), counts = [0, 1, 2].map((i) => of(i).length);
  ok(JSON.stringify(moved) === JSON.stringify(['radio-row', 'radio-group']) && behind.length === 0, `kept/re-spaced: ${JSON.stringify(moved)} moved, and all ${counts.reduce((a, b) => a + b, 0)} records hold where their set is (${behind.length} out of date)`);
  const one = of(1)[0], dragged = of(2);
  for (const n of [sets[1], one]) n.y = Number(n.y) + 3000;
  for (const n of dragged) n.y = Number(n.y) - 2000;
  await run();
  ok(of(1).length === counts[1] && dragged.every((n) => !n.removed) && of(2).length === 2 * counts[2],
    `kept/re-spaced, then moved with a caption, or all dragged: radio-row has its ${counts[1]} and none left behind (${of(1).length}), radio-group's ${counts[2]} dragged ones stay beside as many new (${of(2).length})`);
}

section('columns — the Radio page with a stale member: the update writes it, then settles, under ONE named version');
{
  // THE NORMAL CASE once the columns widen (Q358 A with Q7): the update rewrites a set, its redrawn labels widen it,
  // and the sets to its right settle. The apply saved the named version before its first write, so the settling moves
  // must not save a second. One radio-control member is stamped by an earlier executor revision, so the update
  // rewrites it. The shim records each version saved; the wrapper also records, at the save, whether anything had
  // been written yet: that member's stamp and every set's position.
  const { api, sets, host, targets, furnish, hitsOf } = await radioPage();
  const m0 = (sets[0].children as FNode[])[0];
  const stampOf = () => String((m0.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY));
  const stale = `${stampOf().split('|').slice(0, 2).join('|')}|1`;
  (m0.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, STAMP_KEY, stale);
  const xs = () => sets.map((s) => Number(s.x)).join(',');
  const xsWas = xs();
  const atSave: string[] = [];
  const save = api.saveVersionHistoryAsync as (t: string) => Promise<unknown>;
  (host as unknown as { saveVersionHistoryAsync: (t: string) => Promise<unknown> }).saveVersionHistoryAsync = async (t: string) => {
    atSave.push(`${stampOf() === stale ? 'unwritten' : 'written'} ${xs() === xsWas ? 'unmoved' : 'moved'}`);
    return save(t);
  };
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
  const settled = res.outcomes.filter((o) => o.setMoved).map((o) => o.set);
  const versions = api._versions as string[];
  ok(res.outcomes.find((o) => o.set === 'radio-control')?.updated.length === 1 && JSON.stringify(settled) === JSON.stringify(['radio-row', 'radio-group']) && hitsOf().length === 0,
    `columns/stale settle: the update rewrites radio-control's stale member, then moves ${JSON.stringify(settled)} clear of its widened labels (${hitsOf().length} overlaps)`);
  ok(versions.length === 1 && JSON.stringify(atSave) === JSON.stringify(['unwritten unmoved']) && res.version === 'Saved before Prism3 updated radio-control' && versions[0] === res.version,
    `columns/stale settle version: ONE named version, saved before the member's rewrite and before any move, the one the result names (${JSON.stringify(versions)}; at each save ${JSON.stringify(atSave)}; ${res.version})`);
}

section('columns — the Radio page, one set settles: the version names it by its display name (#2828, Q442 A)');
{
  // A ONE-SET RE-SPACE reads the set's display name, as the main Update's one-set title does, never its id: `settle`
  // passes `nameOf` to the builder. radio-group starts far clear of radio-row, so only radio-row moves.
  // Mutation: `settle` drops `nameOf` → "updated radio-row" here.
  const { page, api, sets, host, targets, furnish } = await radioPage();
  sets[2].x = Number(sets[2].x) + 4000;
  for (const f of furnitureOn(page).filter((g) => tagOf(g).def === 'radio-group')) f.x = Number(f.x) + 4000;
  const nameOf = (def: string) => ({ 'radio-control': 'Radio', 'radio-row': 'Radio row', 'radio-group': 'Radio group' } as Record<string, string>)[def];
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish, nameOf });
  const settled = res.outcomes.filter((o) => o.setMoved).map((o) => o.set);
  ok(JSON.stringify(settled) === JSON.stringify(['radio-row']) && res.version === 'Saved before Prism3 updated Radio row' && JSON.stringify(api._versions) === JSON.stringify([res.version]),
    `columns/one-set settle name: the re-space saves ONE version titled with the moved set's display name (${JSON.stringify(settled)}; ${JSON.stringify(api._versions)}; ${res.version})`);
}

section('columns — the Radio page, the version refused: no set settles, and the next check lists the moves (#2845)');
{
  // THE RE-SPACE IS THE RUN'S FIRST WRITE (Q7): every set is current, so the named version is saved just before the first
  // move. The host refuses it, so nothing moves, and the next check lists the two moves for a later run.
  // Mutation: `settle`'s `catch { return false; }` → `return true` moves them with no version → `/refused`.
  const { api, sets, host, targets, furnish } = await radioPage();
  (host as unknown as { saveVersionHistoryAsync: () => Promise<unknown> }).saveVersionHistoryAsync = async () => { throw new Error('in saveVersionHistoryAsync: refused'); };
  const xs = () => JSON.stringify(sets.map((s) => Number(s.x)));
  const xsWas = xs();
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
  const next = await previewUpdate(host, targets);
  ok(!res.version && !res.outcomes.some((o) => o.setMoved) && xs() === xsWas,
    `#2845 columns/refused: with the named version refused, no set moves (${JSON.stringify(res.outcomes.filter((o) => o.setMoved).map((o) => o.set))}; ${xsWas} → ${xs()}; version ${res.version ?? 'none'})`);
  ok(JSON.stringify(next.sets.filter((p) => p.setMove).map((p) => p.set)) === JSON.stringify(['radio-row', 'radio-group']),
    `#2845 columns/refused next check: the moves are listed for a later run (${JSON.stringify(next.sets.filter((p) => p.setMove).map((p) => p.set))})`);
}

section('columns — the Radio page, an update that stops: no set settles after the stop');
{
  // A STOP HOLDS THE PAGE STILL (as `respaceLive` does): the stale member's stamp write is refused once, so the run
  // stops in radio-control. Its furniture is still redrawn, but no set to its right moves; the next Update finishes it.
  const { api, sets, host, targets, furnish } = await radioPage();
  const m0 = (sets[0].children as FNode[])[0];
  const get = m0.getSharedPluginData as (a: string, b: string) => string;
  const real = m0.setSharedPluginData as (a: string, b: string, c: string) => void;
  real.call(m0, NS, STAMP_KEY, `${String(get.call(m0, NS, STAMP_KEY)).split('|').slice(0, 2).join('|')}|1`);
  let armed = true;
  m0.setSharedPluginData = (a: string, b: string, c: string) => { if (armed && b === STAMP_KEY) { armed = false; throw new Error('in setSharedPluginData: the host stopped'); } real.call(m0, a, b, c); };
  const xs = () => sets.slice(1).map((s) => Number(s.x));
  const xsWas = JSON.stringify(xs());
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
  ok(!!res.outcomes.find((o) => o.set === 'radio-control')?.stopped, `premise: the run stopped in radio-control (${res.outcomes.map((o) => `${o.set}: ${o.stopped ?? 'ran'}`).join('; ')})`);
  ok(!res.outcomes.some((o) => o.setMoved) && JSON.stringify(xs()) === xsWas,
    `columns/stop holds: after a stop no set settles, radio-row and radio-group stay put (${JSON.stringify(res.outcomes.filter((o) => o.setMoved).map((o) => o.set))}; ${xsWas} → ${JSON.stringify(xs())})`);
}

/* ── the scrim behind each Dialog example (#2609, owner decisions Q303.2 A and Q303.3 A) ───────────────────── */
section('scrim — Dialog: the backdrop is furniture behind each center, bottom and end member, never in the set');
{
  // THE REACH, literal: 12px all round a centered panel, 12px above a bottom sheet and flush on its other three sides,
  // 12px on the start side of an end panel (#2877) and flush on its other three, and no entry for full screen, which
  // has no visible backdrop (Q303.8). Typed here, never read off the engine.
  ok(JSON.stringify(SCRIM_BACKDROPS) === JSON.stringify({ dialog: { axis: 'placement', reach: { center: [12, 12, 12, 12], bottom: [12, 0, 0, 0], end: [0, 0, 0, 12] } } }),
    `scrim/reach: center 12 all round, bottom 12 above only, end 12 on its start side only, full none, and Dialog the only def (${JSON.stringify(SCRIM_BACKDROPS)})`);
  // THE PLANNER on a hand-laid three-member grid at (1000, 500): a 560×200 center panel at (24, 24), a 360×180 bottom
  // sheet at (24, 248) and a 360×640 full panel at (408, 248). Expected rectangles worked out by hand.
  const DIALOG_GRID: GridMember[] = [
    { row: 0, col: 0, values: { placement: 'center', footer: 'inline', size: 'medium' }, x: 24, y: 24, width: 560, height: 200 },
    { row: 1, col: 0, values: { placement: 'bottom', footer: 'inline', size: 'medium' }, x: 24, y: 248, width: 360, height: 180 },
    { row: 1, col: 1, values: { placement: 'full', footer: 'stacked', size: 'medium' }, x: 408, y: 248, width: 360, height: 640 },
  ];
  const dl = { rowKeys: ['placement', 'size'], colKey: 'footer', colVals: ['inline', 'stacked', 'none'] };
  const sp = planFurniture({ x: 1000, y: 500 }, DIALOG_GRID, dl, 'dialog');
  ok(JSON.stringify(sp.scrims) === JSON.stringify([{ x: 1012, y: 512, width: 584, height: 224 }, { x: 1024, y: 736, width: 360, height: 192 }]),
    `scrim/planner: one scrim round the center panel, one above the bottom sheet flush with its sides and bottom, none for full (${JSON.stringify(sp.scrims)})`);
  ok(planFurniture({ x: 1000, y: 500 }, DIALOG_GRID, dl).scrims.length === 0 && planFurniture({ x: 1000, y: 500 }, GRID, LAYOUT, 'button').scrims.length === 0,
    'scrim/only dialog: the same grid with no def, and Button\'s grid, plan no scrim');

  // THE EXECUTOR: the real Dialog set, built by the executor, its furniture drawn from fake templates.
  const { plans, page, set } = await buildOnPage('dialog');
  const members = set.children as FNode[];
  const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'dialog');
  const scrims = furnitureOn(page).filter((n) => tagOf(n).kind === 'backdrop');
  const spanned = members.filter((m) => valuesOf(String(m.name)).placement !== 'full').every((m) => {
    const b = boxOf(set, m);
    const p = valuesOf(String(m.name)).placement;
    const want = p === 'center' ? { x: b.x - 12, y: b.y - 12, w: b.w + 24, h: b.h + 24 } : p === 'end' ? { x: b.x - 12, y: b.y, w: b.w + 12, h: b.h } : { x: b.x, y: b.y - 12, w: b.w, h: b.h + 12 };
    return scrims.some((n) => Number(n.x) === want.x && Number(n.y) === want.y && Number(n.width) === want.w && Number(n.height) === want.h);
  });
  ok(o.scrims === 48 && scrims.length === 48 && spanned,
    `scrim/drawn: 48 scrims, one fitted to each of the 16 center (one per footer since #3392 A, by the four titles since #5475), 16 bottom and 16 end members, none for the 16 full ones (${o.scrims}, ${scrims.length})`);
  ok(scrims.every((n) => page.children.indexOf(n) < page.children.indexOf(set)) && !members.some((m) => /scrim/.test(String(m.name))),
    'scrim/behind and outside: every scrim is under the set on the page, and no member of the set is a scrim');
  const fullBoxes = members.filter((m) => valuesOf(String(m.name)).placement === 'full').map((m) => boxOf(set, m));
  ok(fullBoxes.length === 16 && !scrims.some((n) => fullBoxes.some((b) => Number(n.x) < b.x + b.w && Number(n.x) + Number(n.width) > b.x && Number(n.y) < b.y + b.h && Number(n.y) + Number(n.height) > b.y)),
    'scrim/full: no scrim reaches a full-screen member');
  // A FILE WITHOUT SCRIM (#5436): nothing drawn, and the line names Scrim as a component to build, not Set up file.
  const { plans: p2, set: s2 } = await buildOnPage('dialog');
  const miss = await drawFurniture(fakeTemplates({ scrim: false }), s2, furnitureLayout(p2), 'dialog');
  ok(miss.scrims === 0 && JSON.stringify(miss.missing) === JSON.stringify(['scrim'])
    && furnitureItems([miss], 'build')[0] === 'No scrims drawn: this file has no Scrim component. Build Scrim, then build again',
    `scrim/missing: no Scrim, no scrim drawn, and the run says so once (${JSON.stringify(miss.missing)}, "${furnitureItems([miss], 'build')[0]}")`);
  // A FILE THAT KEEPS ONLY THE RETIRED TEMPLATE (#5436): `_scrim-backdrop` is not Scrim, so nothing is drawn from it.
  const legacy = fakeTemplates({ scrim: false });
  const legacyRoot = legacy.root as { findAllWithCriteria: (c: unknown) => unknown[] };
  const old = { type: 'COMPONENT', name: '_scrim-backdrop', fills: [], createInstance: backdropInstance };
  const withOld: FurnitureApi = { ...legacy, root: { findAllWithCriteria: (c: unknown) => [...legacyRoot.findAllWithCriteria(c), old] } };
  const { plans: p3, set: s3 } = await buildOnPage('dialog');
  const kept = await drawFurniture(withOld, s3, furnitureLayout(p3), 'dialog');
  ok(kept.scrims === 0 && JSON.stringify(kept.missing) === JSON.stringify(['scrim']),
    `scrim/retired: a file holding only _scrim-backdrop draws no scrim from it and asks for Scrim (${kept.scrims}, ${JSON.stringify(kept.missing)})`);
  // A FILE WITH A DESIGNER'S OWN SCRIM (#5489 review): a `Scrim` and an unstamped `scrim` that no Scrim build made are not
  // Prism3's, so neither is drawn behind Dialog's examples, and the run still asks for Scrim.
  const foreign = [
    { type: 'COMPONENT', id: 'C:theirs', name: 'Scrim', fills: [], createInstance: backdropInstance },
    { type: 'COMPONENT', id: 'C:theirs2', name: 'scrim', fills: [], createInstance: backdropInstance, getSharedPluginData: () => '' },
  ];
  const withForeign: FurnitureApi = { ...legacy, root: { findAllWithCriteria: (c: unknown) => [...legacyRoot.findAllWithCriteria(c), ...foreign] } };
  const { plans: p4, set: s4 } = await buildOnPage('dialog');
  const theirs = await drawFurniture(withForeign, s4, furnitureLayout(p4), 'dialog');
  ok(theirs.scrims === 0 && JSON.stringify(theirs.missing) === JSON.stringify(['scrim'])
    && furnitureItems([theirs], 'build')[0] === 'No scrims drawn: this file has no Scrim component. Build Scrim, then build again',
    `scrim/foreign: a designer's Scrim and an unstamped scrim draw no scrim, and the run asks for Scrim (${theirs.scrims}, ${JSON.stringify(theirs.missing)})`);
  // A SCRIM AN EARLIER BUILD LEFT AS `scrim/Component` (#6201): Prism3's by its stamp, so Dialog draws from it before any
  // rebuild, and the dry run counts the same 48. Without a stamp it is a designer's. Mutation: the fallback dropped from
  // `prism3Scrim` → `scrim/old name`.
  const under = (stamp: string): FurnitureApi => ({ ...legacy, root: { findAllWithCriteria: (c: unknown) => [...legacyRoot.findAllWithCriteria(c),
    { type: 'COMPONENT', id: 'C:old', name: 'scrim/Component', fills: [], createInstance: backdropInstance, getSharedPluginData: (_ns: string, key: string) => (key === 'memberStamp' ? stamp : '') }] } } as unknown as FurnitureApi);
  const { plans: pOld, set: sOld } = await buildOnPage('dialog');
  const dueOld = furnitureDue(under('scrim|0123456789abcdef|95'), sOld, furnitureLayout(pOld), 'dialog');
  const older = await drawFurniture(under('scrim|0123456789abcdef|95'), sOld, furnitureLayout(pOld), 'dialog');
  ok(older.scrims === 48 && !older.missing?.includes('scrim') && dueOld.backdrops === 48, `scrim/old name: a Scrim left as scrim/Component is drawn behind all 48 (${older.scrims}, due ${dueOld.backdrops}, ${JSON.stringify(older.missing)})`);
  const { plans: pTheirs, set: sTheirs } = await buildOnPage('dialog');
  const theirOld = await drawFurniture(under(''), sTheirs, furnitureLayout(pTheirs), 'dialog');
  ok(theirOld.scrims === 0 && JSON.stringify(theirOld.missing) === JSON.stringify(['scrim']), `scrim/old name theirs: an unstamped scrim/Component is not Prism3's (${theirOld.scrims})`);
  // THE DRY RUN READS THE SAME SCRIM (#5489 second review): on the same foreign-only file, Update file's dry run counts no
  // scrim as due, or every Update file would offer scrims the draw never places. The stamped Scrim on the same set
  // counts all 48, so the arm is not met by a dry run that counts no scrims at all. (48 since Dialog's `title` axis,
  // #5475: four values over the 12 members that draw one.)
  const dueForeign = furnitureDue(withForeign, s4, furnitureLayout(p4), 'dialog');
  const dueOurs = furnitureDue(fakeTemplates(), s4, furnitureLayout(p4), 'dialog');
  ok(dueForeign.backdrops === 0 && dueOurs.backdrops === 48,
    `scrim/foreign due: with only a designer's Scrim the dry run counts no scrim due; with Prism3's, all 48 (${dueForeign.backdrops}, ${dueOurs.backdrops})`);
  // A DUPLICATE OF PRISM3'S SCRIM (#5489 second review): a Figma Duplicate copies the stamp and the as-built record, which
  // names the original. Listed first, it is still not the one drawn from.
  const record = (id: string) => JSON.stringify({ v: BASELINE_V, id, nodes: {} });
  let dupDrawn = 0;
  const original = { type: 'COMPONENT', id: 'C:ours', name: 'scrim', fills: [], createInstance: backdropInstance,
    getSharedPluginData: (_ns: string, key: string) => (key === STAMP_KEY ? 'scrim|0123456789abcdef|87' : key === BASELINE_KEY ? record('C:ours') : '') };
  const dup = { ...original, id: 'C:copy', createInstance: () => { dupDrawn++; return backdropInstance(); } };
  const withDup: FurnitureApi = { ...legacy, root: { findAllWithCriteria: (c: unknown) => [...legacyRoot.findAllWithCriteria(c), dup, original] } };
  const { plans: p5, set: s5 } = await buildOnPage('dialog');
  const drawnDup = await drawFurniture(withDup, s5, furnitureLayout(p5), 'dialog');
  ok(drawnDup.scrims === 48 && dupDrawn === 0,
    `scrim/duplicate: a duplicate of Prism3's Scrim listed first is not drawn from; the original is (${drawnDup.scrims} drawn, ${dupDrawn} from the copy)`);
}

/* ── rollout: furniture on every def that builds a set (#2502, owner decision Q212 A) ──────────────────────── */
section('rollout — every def that builds a set: drawn, converged, and clear of its neighbors');
{
  // THE SWITCH COVERS EVERY SET. The oracle is the def registry, never the engine's list: every def with Figma
  // properties builds a set, except the four that build single components (`emitAsComponents`), which have no grid:
  // Icon, Provider logo (#2343), Spinner and Scrim (#5436, one component with no axes).
  // A SET OF ONE MEMBER HAS NO GRID (#4008): Popover, Menu and Menu.Group each build one member, so there is no row or column to label and each
  // takes no furniture. Named here, never derived, so a second one-member set fails by name: the baseline records it with one
  // member, and `rollout/switch` names it as a one-member set missing from this list (#4510).
  // PageNav joins (#4981): its size went with Link's bar, so it builds one member at its one-value `orientation`.
  const ONE_MEMBER = ['popover', 'menu', 'menu-group', 'page-nav', 'card-row'];
  const SINGLE = ['icon', 'provider-logo', 'scrim', 'spinner'];
  const withSet = componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents && !ONE_MEMBER.includes(d.id)).map((d) => d.id);
  const single = componentDefs.filter((d) => d.figmaProperties?.emitAsComponents).map((d) => d.id).sort();
  // WHICH SETS, BY NAME, NOT HOW MANY (#4510). This held `withSet.length === <n>`, a count every new set raised by
  // hand. Two PRs that each added a set each wrote n+1, git merged the identical lines, and the merged tree held n+2:
  // #4260 went 60 → 61 on both sides when 62 was true, and only the merge queue's full run caught it. The expected
  // list is now the authored surface baseline's: each default projection (a key with no `@`) of more than one member,
  // less the three single components. Only `lint-component-surface.ts --accept` writes that file, so it is not derived
  // from the registry filter above (docs/34), and two PRs that each add a set each add their own key, which merges
  // to both. A def that leaves `withSet`, or a set the baseline does not hold, fails here by id.
  const surface = JSON.parse(readFileSync(new URL('../../packages/engine/schema/component-surface.json', import.meta.url), 'utf8')).defs as Record<string, { members: number } | null>;
  const recorded = Object.entries(surface).filter(([id, s]) => !id.includes('@') && s !== null && s.members > 1 && !SINGLE.includes(id)).map(([id]) => id);
  const missing = recorded.filter((id) => !withSet.includes(id));
  const oneMember = withSet.filter((id) => surface[id]?.members === 1);
  const extra = withSet.filter((id) => !recorded.includes(id) && !oneMember.includes(id));
  ok(recorded.length > 0 && !missing.length && !extra.length && !oneMember.length && withSet.every(hasFurniture) && JSON.stringify(single) === JSON.stringify(SINGLE) && !single.some(hasFurniture),
    `rollout/switch: all ${withSet.length} defs that build a set of more than one member have furniture, the ${recorded.length} the surface baseline records; Icon, Provider logo and Spinner, single components, do not (not built: ${JSON.stringify(missing)}; not in the baseline: ${JSON.stringify(extra)}; one member in the baseline, not in ONE_MEMBER: ${JSON.stringify(oneMember)}; off: ${JSON.stringify(withSet.filter((id) => !hasFurniture(id)))})`);
  ok(ONE_MEMBER.every((id) => componentDefs.some((d) => d.id === id) && !hasFurniture(id)),
    `rollout/one member: ${ONE_MEMBER.join(', ')} builds a set of one member and has no furniture (${JSON.stringify(ONE_MEMBER.filter(hasFurniture))})`);

  // THE MEMBERS AN EARLIER LAYOUT HOLDS OFF THEIR GROUPED ROW, per def, worked out by hand. Only a def with a `surface`
  // ROW axis regroups. Button and its two siblings: 360, as `MOVES` above. The three icon buttons: 36 rows of 6
  // states; the earlier row order is appearance (3) × shape (2) × surface (2) × size (3), the grouped one surface ×
  // appearance × shape × size, so a row keeps its place only where 12a + 6s + 3u = 18u + 6a + 3s, that is 2a + s =
  // 5u: (filled, square?, default) — a = 0, s = 0, u = 0 — and a = 2, s = 1, u = 1. Six rows stay, 30 rows × 6 = 180
  // move. Link (#2580): 24 rows of 4 states; the earlier row order is style (2) × weight (2) × surface (2) × size (3),
  // the grouped one surface × style × weight × size, so a row stays only where 12s + 6w + 3u = 12u + 6s + 3w, that is
  // 2s + w = 3u: (standalone, emphasis, default) and (inline, default, inverse). Six rows stayed, 18 rows × 4 = 72 moved.
  // Since #2872 (Q507) `selection` sits between surface and size and the grid is sparse (no inline × selected): 36 rows,
  // 24 standalone and 12 inline. Enumerated by hand in both orders, a row keeps its place only in the six standalone
  // emphasis default rows (both selections, three sizes) and the three inline default inverse rows: 9 stay, 27 rows ×
  // 4 = 108 moved. Since #3179 (D-A5 A) size has four values, so 48 rows: the same rows keep their place at every size,
  // 8 standalone and 4 inline, 12 stay, 36 rows × 4 = 144 move. Since #4981 (D3) `selection` is gone and `tone` [2] is
  // the last row axis: 64 rows (style × weight × surface × tone × size), of which 16 keep their place (the rows where
  // the earlier and the grouped order agree, now at both tones), 48 rows × 4 = 192 move — read off this run, not derived.
  // The three flush icon buttons (#2668, Q386): 12 rows of 5 states, shape (2) × surface (2) × size (3). The earlier row
  // order is shape × surface × size, the grouped one surface × shape × size, so a row stays only where 6h + 3u = 6u + 3h,
  // that is h = u: (flush, default) and (round, inverse). Six rows stay, 6 rows × 5 = 30 move.
  // Title (#2456): 8 rows, sizes across. The earlier row order is ramp (2) × weight (2) × surface (2), the grouped one
  // surface × ramp × weight, so a row stays only where 4r + 2w + s = 4s + 2r + w, that is 2r + w = 3s: (body, regular,
  // default) and (label, bold, inverse). Of the 6 rows that move, 3 are body's (4 members) and 3 label's (3, no x-small): 21.
  // Counter (#3038): 12 rows of 3 states, appearance (2) × surface (2) × size (3) earlier and surface × appearance × size grouped,
  // so a row stays only where the two sit alike: (outline, default) and (ghost, inverse). Six rows stay, 6 × 3 = 18 move.
  // Every other def: none, its layout is the one it had.
  const MOVES_BY_DEF: Record<string, number> = {
    button: 360, 'button-destructive': 360, 'button-neutral': 360,
    'icon-button': 180, 'icon-button-destructive': 180, 'icon-button-neutral': 180,
    link: 192,
    'flush-icon-button': 60,
    title: 21,
    counter: 18,
  };
  // THE DEFS WITH A BACKDROP: the ones above, the only ones whose rows split by `surface`. Focus ring has `surface`
  // too, but as its grid axis (two columns), so it gets two column labels and no backdrop (held for the owner, #2502).
  const BACKDROP = new Set(Object.keys(MOVES_BY_DEF));
  for (const id of withSet) {
    const { plans, page, api, set } = await buildOnPage(id);
    const members = set.children as FNode[];
    const host = {
      ...api,
      root: { ...(api.root as object), findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : (api.root as { findAllWithCriteria: (c: unknown) => unknown[] }).findAllWithCriteria(c)) },
    } as unknown as UpdateHost;
    const targets = [{ def: id, plans }];
    // An earlier layout, as the Button arm above lays one: each member on the row the old order gave it.
    const built = new Map(members.map((m) => [String(m.name), { x: Number(m.x), y: Number(m.y) }] as const));
    const rowY = new Map(planSetLayout(plans, 'test').cells.map((c) => [c.row, built.get(c.name)!.y] as const));
    for (const c of planSetLayout(plans.map((p) => ({ ...p, component: `${id}-before-2502` })), 'test').cells)
      (members.find((m) => m.name === c.name) as Record<string, unknown>).y = rowY.get(c.row);
    const want = MOVES_BY_DEF[id] ?? 0;
    const pre = (await previewUpdate(host, targets)).sets[0];
    const others = pre ? pre.counts.update + pre.counts.add + pre.counts.drop + pre.counts.rename + pre.counts.handEdited + pre.counts.noBaseline + pre.counts.unstamped + pre.counts.revisionUnknown : -1;
    ok(!!pre && (pre.counts.move ?? 0) === want && others === 0,
      `rollout/${id} dry run: ${want} to move on an earlier layout, and nothing else (${pre ? previewLine(pre) : 'no set read'})`);
    if (want) {
      const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)));
      ok(res.outcomes[0]?.moved === want, `rollout/${id} apply: ${want} moved (${applyVerdict(res).lines[0]})`);
    }
    const next = (await previewUpdate(host, targets)).sets[0];
    ok(!!next && previewLine(next) === `${id}: up to date (${members.length} variants).` && members.every((m) => Number(m.x) === built.get(String(m.name))!.x && Number(m.y) === built.get(String(m.name))!.y),
      `rollout/${id} converges: the next dry run reads up to date, every member back where a fresh build puts it (${next ? previewLine(next) : 'no set read'})`);

    const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), id);
    const furn = furnitureOn(page);
    // THE DRY RUN'S CHECK READS THE DRAW AS DRAWN (#2803): right after a draw, nothing is due, on every def. A check
    // that matched a part the draw places differently would list it on every run, and "No changes found" would never come.
    const due = furnitureDue(fakeTemplates(), set, furnitureLayout(plans), id);
    ok(due.labels + due.backdrops === 0 && due.clear === 0, `rollout/${id} due: nothing due right after the draw (${JSON.stringify(due)})`);
    const surfaces = new Set(members.map((m) => valuesOf(String(m.name)).surface).filter(Boolean));
    // THE SCRIMS (#2609, #2877, #2880): Dialog alone, one behind each of its 12 center, 4 bottom and 4 end members; every other def none.
    ok(o.scrims === (id === 'dialog' ? 48 : 0), `rollout/${id} scrims: ${id === 'dialog' ? '48, behind the center, bottom and end members (#5475)' : 'none'} (${o.scrims})`);
    ok(o.columns + o.rows > 0 && o.skipped.length === 0 && furn.length === o.columns + o.rows + o.backdrops + o.scrims,
      `rollout/${id} drawn: ${o.columns} column and ${o.rows} row labels, nothing skipped (${JSON.stringify(o.skipped)})`);
    ok(BACKDROP.has(id) ? o.backdrops === 1 && surfaces.has('inverse') : o.backdrops === 0,
      `rollout/${id} backdrop: ${BACKDROP.has(id) ? 'one, behind the inverse block' : surfaces.size ? 'none: surface is its grid axis' : 'none: no surface axis'} (${o.backdrops})`);
    // INSIDE THE SET'S BOX, NOTHING: every label sits outside it.
    const sb = { x: Number(set.x), y: Number(set.y), w: Number(set.width), h: Number(set.height) };
    const inside = furn.filter((n) => tagOf(n).kind === 'label' && Number(n.x) < sb.x + sb.w && Number(n.x) + Number(n.width) > sb.x && Number(n.y) < sb.y + sb.h && Number(n.y) + Number(n.height) > sb.y);
    ok(inside.length === 0, `rollout/${id} outside: no label overlaps its own set (${inside.map(textOf).join(', ')})`);
    // EVERY SIZE IS NAMED ON THE CANVAS (#3475). The oracle is the def's own axes, never the furniture: a def that
    // declares `size` as a variant axis with two or more values has each value drawn as a label, row or column, in the
    // label wording written out here (hyphens to spaces, first letter up), not `sentenceCase`. Badge, Accordion, Link
    // and Pagination item lost theirs to the row-depth cap.
    const def = componentDefs.find((d) => d.id === id)!;
    const sizes = def.figmaProperties?.variantAxes?.includes('size') ? ((def.variants as Record<string, string[]> | undefined)?.size ?? []) : [];
    if (sizes.length > 1) {
      const drawn = new Set(furn.filter((n) => tagOf(n).kind === 'label').map(textOf));
      const word = (v: string): string => v.charAt(0).toUpperCase() + v.slice(1).replace(/-/g, ' ');
      const unnamed = sizes.filter((v) => !drawn.has(word(v)));
      ok(unnamed.length === 0, `rollout/${id} sizes: every size the def declares is labeled, ${sizes.map(word).join(', ')} (missing: ${JSON.stringify(unnamed)})`);
    }
  }

  // SIDE BY SIDE (#2471 item 10): the pages that hold more than one set, built in page order by the real executor so
  // each later set is placed by `placeNewSet`, with its furniture drawn after it lands, as a build does. No label or
  // backdrop may enter another set's box or another set's labels, and each set's row labels keep at least 40px
  // (2.5 × the 16px `LABEL_GAP`, written here) from the set to their left, so they read as their own set's.
  // The pages, by hand; held to the taxonomy so a new shared page is not skipped.
  const SHARED: Record<string, string[]> = {
    // #2661: Button.Group joins the Button family's page.
    Buttons: ['button', 'button-destructive', 'button-neutral', 'button-group'],
    // #5391 (owner decision 2026-12-14): the flush icon button's three families follow IconButton's on its page; they
    // had a page of their own under Subcomponents (#2457 Q295.2 B).
    'Icon button': ['icon-button', 'icon-button-destructive', 'icon-button-neutral', 'flush-icon-button'],
    // #4112: the toggle pair on its own page.
    'Toggle button': ['toggle-button', 'toggle-icon-button'],
    Checkbox: ['checkbox-control', 'checkbox-row', 'checkbox-group'],
    Radio: ['radio-control', 'radio-row', 'radio-group'],
    // #3102: the tile builds first, so the group's slot holds it.
    'Choice tile': ['choice-tile', 'choice-tile-group'],
    Switch: ['switch-control', 'switch-row'],
    // #2989 Q656 A: the Code cell joins the Code input page, first.
    'Code input': ['code-input-cell', 'code-input'],
    // #1739: Tag.Group builds after Tag on the Tag page, so its nested tags resolve there.
    Tag: ['tag', 'tag-group'],
    Tabs: ['tab-item', 'tabs'],
    'Segmented control': ['segmented-control-segment', 'segmented-control'],
    Accordion: ['_accordion-indicator', 'accordion'],
    List: ['list-item', 'list'],
    // #4007: Menu.Item builds first, then the group and the menu, whose slots hold it.
    Menu: ['menu-item', 'menu-group', 'menu'],
    // #2666 Q382 A, #2989 Q656 A: the breadcrumb separator and step join the Breadcrumbs page, first, as the Accordion
    // indicator joins the Accordion's.
    Breadcrumbs: ['_breadcrumb-separator', 'breadcrumb-item', 'breadcrumbs'],
    // #3345, #4981: NavItem builds first on the Page navigation page, as Breadcrumbs' item does.
    'Page navigation': ['nav-item', 'page-nav'],
    // #3055: StepItem builds first on the Steps page, as Breadcrumbs' item does.
    Steps: ['step-item', 'steps'],
    // #2665: Pagination.Item and the row.
    Pagination: ['pagination-item', 'pagination'],
    // #2669: the Slider's thumb builds first on its page.
    Slider: ['_slider-thumb', 'slider'],
  };
  // Sets only: Icons & assets holds two defs since #3148, Icon and Provider logo, and both build single components.
  const buildsSet = (id: string): boolean => !componentDefs.find((d) => d.id === id)?.figmaProperties?.emitAsComponents;
  const fromTaxonomy = Object.fromEntries(allLeaves().filter(({ leaf }) => leaf.defs.filter(buildsSet).length > 1).map(({ leaf }) => [leaf.page, [...leaf.defs]]));
  ok(JSON.stringify(fromTaxonomy) === JSON.stringify(SHARED), `clearance/pages: the eighteen pages that hold more than one set (${JSON.stringify(Object.keys(fromTaxonomy))})`);
  const box = (n: FNode) => ({ x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
  const meets = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  const unread: string[] = [];
  for (const [name, ids] of Object.entries(SHARED)) {
    const page = makePage(`↳ ${name}`);
    for (const id of ids) {
      const plans = plansOf(id);
      const api = makeShim({
        vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
        styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
        effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
        comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
        page: page as unknown as { children: Node[] },
        liveRoot: true,
        identities: true,
        keyPrefix: id,
      }) as Record<string, unknown>;
      const built = await applyComponentPlan(plans, api as never, { targetPage: page as never });
      // By name: each def's shim numbers its own node ids, so two sets on this page can share one.
      const set = page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id) as FNode;
      await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), id);
      // As `main.ts` builds: a set the run created is placed again once its labels are drawn (#2723).
      if (built.placed) seatNewSet(set as never, id);
      // #7009: every piece just drawn reads as drawn, so an update leaves none behind. Mutation: a rule of `drawnPieces`
      // stricter than the draw → this.
      const all = furnitureOn(page).filter((n) => tagOf(n).def === id).length, read = drawnPieces(fakeTemplates(), set, furnitureLayout(plans), id).length;
      // The grown reading below is an earlier file's: with the record, no size is worked out.
      const tags = furnitureOn(page).filter((n) => tagOf(n).def === id).map((n) => [n, JSON.stringify(tagOf(n))] as const), put = (n: FNode, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'furniture', v);
      if (read !== all) unread.push(`${id} ${read} of ${all}`);
      // And with its variants grown since, by an amount of their own for each size.
      const kids = set.children as FNode[], sizes = kids.map((m) => [Number(m.width), Number(m.height)]);
      const size = (m: FNode, w: number, h: number): void => { for (const [k, v] of [['width', w], ['height', h]] as const) Object.defineProperty(m, k, { value: v, writable: true, configurable: true, enumerable: true }); };
      kids.forEach((m, i) => { const by = String(m.name).includes('size=large') ? 9 : 3; size(m, sizes[i][0] + by, sizes[i][1] + by - 1); });
      for (const [n, t] of tags) put(n, JSON.stringify({ ...JSON.parse(t), as: undefined }));
      const grown = drawnPieces(fakeTemplates(), set, furnitureLayout(plans), id).length;
      kids.forEach((m, i) => size(m, sizes[i][0], sizes[i][1]));
      for (const [n, t] of tags) put(n, t);
      if (grown !== all) unread.push(`${id} grown ${grown} of ${all}`);
    }
    const sets = page.children.filter((c) => c.type === 'COMPONENT_SET').sort((a, b) => Number(a.x) - Number(b.x));
    const furn = furnitureOn(page);
    const hits: string[] = [];
    for (const f of furn) {
      for (const s of sets) if (s.name !== tagOf(f).def && meets(box(f), box(s))) hits.push(`"${textOf(f) || 'backdrop'}" of ${tagOf(f).def} on ${String(s.name)}`);
      for (const g of furn) if (tagOf(g).def !== tagOf(f).def && meets(box(f), box(g))) hits.push(`"${textOf(f) || 'backdrop'}" of ${tagOf(f).def} on "${textOf(g) || 'backdrop'}" of ${tagOf(g).def}`);
    }
    // THE VISIBLE GAP (#2723, owner decision Q335 A): from the right edge of one set's frame and furniture together to
    // the left edge of the next one's, 160 on every page, measured here off the shim's nodes.
    const seen = (s: FNode) => {
      const all = [s, ...furn.filter((f) => tagOf(f).def === s.name)];
      return { left: Math.min(...all.map((n) => Number(n.x))), right: Math.max(...all.map((n) => Number(n.x) + Number(n.width))) };
    };
    const gaps = sets.slice(1).map((s, i) => seen(s).left - seen(sets[i]).right);
    ok(sets.length === ids.length && hits.length === 0 && gaps.every((g) => g === 160),
      `clearance/${name}: ${sets.length} sets, no label on a neighboring set or its labels, and 160px of white space between each set's labels and the set to their left (${gaps.join(', ')}; ${hits.slice(0, 3).join('; ')})`);
  }
  ok(unread.length === 0, `kept/every set reads as drawn: each label and backdrop on the pages above (${unread.join('; ') || 'all read'})`);
}

/* ── placement: a rebuilt set goes back under the page's header (#2598) ─────────────────────────────────── */
section('placement — sets deleted and rebuilt on a page that keeps its header and a sibling set (#2598)');
{
  // LIVE (#2598): on Buttons the owner deleted `button` and `button-destructive`, kept `button-neutral`, and rebuilt
  // the two. The rebuilt `button` landed right of `button-neutral`, past the header's right edge. Replayed here on
  // both families' pages: the three sets built in page order with their labels, a header placed over the content as
  // `page-header.ts` places one (the content's left edge, its bottom 80 above the content's top, the content's
  // width), the first two sets deleted with their labels left behind (deleting a set does not delete them), then
  // each rebuilt as `main.ts` builds: its own old labels cleared, the set built, its labels drawn.
  // THE SLOT, on literal boxes: a header at 0,-300 (3000 × 220) and a set the designer left at 1000,0 (500 × 200). A
  // slot is free when the new set, with 160 on each side (#2723), meets nothing. A 500-wide set fits left of it
  // (0 + 500 + 160 = 660, short of 1000); a 900-wide one does not (1060), and goes 160 past it, to 1500 + 160 = 1660.
  // An 800-wide one fits at 0 (960), but with a node at -300..-100 in its row it starts 160 past that node, at 60,
  // where 60 + 800 + 160 = 1020 passes 1000, so it goes to 1660 too.
  const hdr = { type: 'INSTANCE', x: 0, y: -300, width: 3000, height: 220, header: true };
  const kept = { type: 'COMPONENT_SET', x: 1000, y: 0, width: 500, height: 200 };
  const at = (p: { x: number; y: number } | null) => (p ? `${p.x},${p.y}` : 'null');
  ok(at(placeNewSet([hdr, kept], 200, 500)) === '0,0', `placement/slot fits: a 500-wide set takes the gap left of the kept set, at 0,0 (got ${at(placeNewSet([hdr, kept], 200, 500))})`);
  ok(at(placeNewSet([hdr, kept], 200, 900)) === '1660,0', `placement/slot too narrow: a 900-wide set leaves less than 160 before the kept set, so it goes past it, at 1660,0 (got ${at(placeNewSet([hdr, kept], 200, 900))})`);
  const stray = { type: 'FRAME', x: -300, y: 50, width: 200, height: 50 };
  ok(at(placeNewSet([hdr, kept], 200, 800)) === '0,0' && at(placeNewSet([hdr, kept, stray], 200, 800)) === '1660,0',
    `placement/slot left gap: an 800-wide set fits at 0,0, but a node at -300..-100 pushes the slot to 60, where it no longer fits before the kept set, so 1660,0 (got ${at(placeNewSet([hdr, kept], 200, 800))}, then ${at(placeNewSet([hdr, kept, stray], 200, 800))})`);
  // THE NEW SET'S OWN REACH (#2723): its labels hang `left` past its frame, a backdrop `right`. Under the header, a
  // 500-wide set reaching 400 right needs 0 + 500 + 400 + 160 = 1060, past the kept set at 1000, so its labels start
  // 160 past it: 1660, plus a 300 left reach puts the frame at 1960. With no header, the frame goes 160 + its left
  // reach past the furthest node in the row, here a neighbor's label ending at 500: 500 + 160 + 120 = 780.
  ok(at(placeNewSet([hdr, kept], 200, 500, { left: 300, right: 400 })) === '1960,0',
    `placement/reach under a header: a set whose furniture reaches 300 left and 400 right goes past the kept set, its labels 160 clear, frame at 1960,0 (got ${at(placeNewSet([hdr, kept], 200, 500, { left: 300, right: 400 }))})`);
  // THE FURNITURE EDGE ON THE HEADER'S EDGE (#2735): under a header at x 0, a set whose labels reach 300 left puts its
  // labels at 0 and its frame at 300. A 400-wide one reaching 100 left still fits before the kept set at 1000
  // (0 + 100 + 400 + 160 = 660), so its frame goes at 100. With no reach, the frame is the edge, at 0 (above).
  ok(at(placeNewSet([hdr], 200, 500, { left: 300, right: 0 })) === '300,0',
    `placement/header edge: under a header at 0, a set whose labels reach 300 left lands with its labels on the header's left edge, frame at 300,0 (got ${at(placeNewSet([hdr], 200, 500, { left: 300, right: 0 }))})`);
  ok(at(placeNewSet([hdr, kept], 200, 400, { left: 100, right: 0 })) === '100,0',
    `placement/header edge slot: a 400-wide set reaching 100 left takes the slot before the kept set, labels at 0, frame at 100,0 (got ${at(placeNewSet([hdr, kept], 200, 400, { left: 100, right: 0 }))})`);
  const nbr = { type: 'COMPONENT_SET', x: 0, y: 0, width: 400, height: 200 };
  const nbrLabel = { type: 'INSTANCE', x: 320, y: 20, width: 180, height: 40 };
  ok(at(placeNewSet([nbr, nbrLabel], 200, 300, { left: 120, right: 0 })) === '780,0',
    `placement/reach in a row: the frame lands 160 + 120 past the neighbor's furthest node, at 780,0 (got ${at(placeNewSet([nbr, nbrLabel], 200, 300, { left: 120, right: 0 }))})`);

  const buildOne = async (page: ReturnType<typeof makePage>, id: string): Promise<FNode> => {
    const plans = plansOf(id);
    clearFurniture(page, id);
    const api = makeShim({
      vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
      styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
      effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
      comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
      page: page as unknown as { children: Node[] },
      liveRoot: true,
      identities: true,
      keyPrefix: id,
    }) as Record<string, unknown>;
    const built = await applyComponentPlan(plans, api as never, { targetPage: page as never });
    const set = page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id) as FNode;
    await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), id);
    if (built.placed) seatNewSet(set as never, id);
    return set;
  };
  const box = (n: FNode) => ({ x: Number(n.x), y: Number(n.y), w: Number(n.width), h: Number(n.height) });
  const meets = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  // A set's frame and its own furniture together, as a designer sees them, measured off the page's nodes.
  const seenOf = (page: { children: FNode[] }, id: string) => {
    const all = [page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id)!, ...furnitureOn(page).filter((f) => tagOf(f).def === id)];
    return { left: Math.min(...all.map((n) => Number(n.x))), right: Math.max(...all.map((n) => Number(n.x) + Number(n.width))) };
  };
  for (const [name, ids] of [['Buttons', ['button', 'button-destructive', 'button-neutral']], ['Icon button', ['icon-button', 'icon-button-destructive', 'icon-button-neutral']]] as const) {
    const page = makePage(`↳ ${name}`);
    const first: Record<string, ReturnType<typeof box>> = {};
    for (const id of ids) first[id] = box(await buildOne(page, id));
    const content = page.children.map(box);
    const left = Math.min(...content.map((b) => b.x));
    const top = Math.min(...content.map((b) => b.y));
    const right = Math.max(...content.map((b) => b.x + b.w));
    const header = { id: `HDR:${name}`, type: 'INSTANCE', name: '_Section-header', x: left, y: top - 80 - 220, width: right - left, height: 220 } as unknown as FNode;
    page.appendChild(header);
    for (const id of ids.slice(0, 2)) detach(page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id)!);
    const hb = box(header);
    const a = box(await buildOne(page, ids[0]));
    // #2735: its furniture edge, not its frame, on the header's left edge, which puts it back where the first build did.
    const aSeen = seenOf(page, ids[0]);
    ok(aSeen.left === hb.x && a.x === first[ids[0]].x && a.x > hb.x && a.y === first[ids[2]].y && aSeen.right <= hb.x + hb.w,
      `placement/${name} first: the rebuilt ${ids[0]} lands under the header with its labels on the header's left edge, its frame where the first build put it (${first[ids[0]].x}), top-aligned with ${ids[2]}, at ${first[ids[0]].x},${first[ids[2]].y} (got frame ${a.x},${a.y}, labels from ${aSeen.left}; the header spans ${hb.x}..${hb.x + hb.w})`);
    const b = box(await buildOne(page, ids[1]));
    const gap = seenOf(page, ids[1]).left - seenOf(page, ids[0]).right;
    ok(gap === 160 && b.y === a.y && b.x + b.w <= hb.x + hb.w,
      `placement/${name} second: the rebuilt ${ids[1]} lands with 160 of white space between its labels and ${ids[0]}'s, top-aligned, still under the header (got ${gap}; at ${b.x},${b.y})`);
    // NOTHING MEETS ANYTHING ELSE'S: no set on another set or on another set's labels, the header on nothing.
    const sets = page.children.filter((c) => c.type === 'COMPONENT_SET');
    const furn = furnitureOn(page);
    const hits: string[] = [];
    for (const s1 of sets) {
      if (meets(box(s1), hb)) hits.push(`${String(s1.name)} on the header`);
      for (const s2 of sets) if (s2 !== s1 && meets(box(s1), box(s2))) hits.push(`${String(s1.name)} on ${String(s2.name)}`);
      for (const f of furn) if (tagOf(f).def !== s1.name && meets(box(s1), box(f))) hits.push(`${String(s1.name)} on a label of ${tagOf(f).def}`);
    }
    const order = sets.slice().sort((p, q) => Number(p.x) - Number(q.x)).map((c) => String(c.name));
    ok(hits.length === 0 && JSON.stringify(order) === JSON.stringify(ids),
      `placement/${name} clear: the sets read ${order.join(', ')} left to right, and none meets the header, another set or another set's labels (${hits.slice(0, 3).join('; ') || 'none'})`);
  }
  // THE WIDTH AT THE CALL SITE (#2598 review): the replay above always leaves a label column of slack, so a rebuilt set
  // placed as if it had no width lands in the same spot. Here the kept set is moved left, with its labels, until its
  // leftmost node sits half the rebuilt set's width short of `width + 160` past the header's left edge: a slot
  // that holds a zero-width set and not the real one. The rebuilt set must go past the kept set, as the slot rule
  // says, not under its labels. Mutation: `applyComponentPlan` passing width 0 → `placement/narrow gap`.
  {
    const page = makePage('↳ Narrow gap');
    const w = box(await buildOne(page, 'button')).w;
    await buildOne(page, 'button-neutral');
    const content = page.children.map(box);
    const left = Math.min(...content.map((b) => b.x));
    const top = Math.min(...content.map((b) => b.y));
    const right = Math.max(...content.map((b) => b.x + b.w));
    const header = { id: 'HDR:narrow', type: 'INSTANCE', name: '_Section-header', x: left, y: top - 80 - 220, width: right - left, height: 220 } as unknown as FNode;
    page.appendChild(header);
    detach(page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === 'button')!);
    const keptSet = page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === 'button-neutral')!;
    const keptNodes = [keptSet, ...furnitureOn(page).filter((f) => tagOf(f).def === 'button-neutral')];
    const dx = left + 160 + Math.round(w / 2) - Math.min(...keptNodes.map((n) => Number(n.x)));
    for (const n of keptNodes) n.x = Number(n.x) + dx;
    const keptLeft = Math.min(...keptNodes.map((n) => Number(n.x)));
    const keptRight = Math.max(...keptNodes.map((n) => Number(n.x) + Number(n.width)));
    const ok1 = keptLeft >= left + 160 && keptLeft < left + w + 160;
    const a = box(await buildOne(page, 'button'));
    const hitsKept = keptNodes.filter((n) => meets(a, box(n))).length;
    const aLeft = seenOf(page, 'button').left;
    ok(ok1 && aLeft === keptRight + 160 && hitsKept === 0,
      `placement/narrow gap: the kept set's nodes start at ${keptLeft}, ${keptLeft - left} past the header's left edge, short of the rebuilt set's ${w} + 160, so it lands past them, its labels at ${keptRight + 160} (got ${aLeft}; ${hitsKept} kept node(s) met)`);
  }
}

/* ── respace: Update re-spaces a page laid out under the #2502 rule (#2723) ─────────────────────────────────── */
section('respace — an update moves sets laid out 400 apart, frame to frame, to 160 of white space between their labels (#2723)');
for (const [name, ids] of [['Buttons', ['button', 'button-destructive', 'button-neutral']], ['Checkbox', ['checkbox-control', 'checkbox-row', 'checkbox-group']]] as const) {
  // One file, one shim, the page's sets built in page order as `main.ts` builds them (set, labels, placed again), so
  // the fresh layout is measured first. Then each later set is put where the #2502 rule built it, 400 right of the one
  // before frame to frame, and its labels redrawn there, as that build drew them. The update's dry run and apply run
  // over that page, then the labels are redrawn for every set the apply acted on, as `main.ts` does after an update.
  // Mutations: the old rule's spot not recognized in `respaceSets` → `respace/<page> dry run`; the furniture left out
  // of the visible box → `respace/<page> gap`.
  const page = makePage(`↳ ${name} (respace)`);
  const plansBy = new Map(ids.map((id) => [id, plansOf(id)] as const));
  const all = [...plansBy.values()].flat();
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page: page as unknown as { children: Node[] },
    liveRoot: true,
    identities: true,
  }) as Record<string, unknown>;
  const setOf = (id: string) => page.children.find((c) => c.type === 'COMPONENT_SET' && c.name === id) as FNode;
  const draw = async (id: string) => drawFurniture(fakeTemplates(), setOf(id), furnitureLayout(plansBy.get(id)!), id);
  for (const id of ids) {
    const built = await applyComponentPlan(plansBy.get(id)!, api as never, { targetPage: page as never });
    await draw(id);
    if (built.placed) seatNewSet(setOf(id) as never, id);
  }
  const seen = (id: string) => {
    const all2 = [setOf(id), ...furnitureOn(page).filter((f) => tagOf(f).def === id)];
    return { left: Math.min(...all2.map((n) => Number(n.x))), right: Math.max(...all2.map((n) => Number(n.x) + Number(n.width))) };
  };
  const gaps = () => ids.slice(1).map((id, i) => seen(id).left - seen(ids[i]).right);
  const fresh = ids.map((id) => Number(setOf(id).x));
  // The #2502 layout.
  for (let k = 1; k < ids.length; k++) { setOf(ids[k]).x = Number(setOf(ids[k - 1]).x) + Number(setOf(ids[k - 1]).width) + 400; await draw(ids[k]); }
  const oldGaps = gaps();
  const host = { ...api, root: fileRoot(api, page) } as unknown as UpdateHost;
  const targets = ids.map((id) => ({ def: id, plans: plansBy.get(id)! }));
  const idsOf = () => JSON.stringify(ids.map((id) => [setOf(id).id, ...((setOf(id).children ?? []) as FNode[]).map((m) => m.id)]));
  const idsWas = idsOf();
  const pre = await previewUpdate(host, targets);
  const moving = pre.sets.filter((x) => x.setMove).map((x) => x.set);
  ok(JSON.stringify(moving) === JSON.stringify(ids.slice(1)) && pre.sets.every((x) => !x.blockers.length),
    `respace/${name} dry run: with ${oldGaps.join(', ')}px between their labels, the ${ids.length - 1} later sets move (${JSON.stringify(moving)})`);
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(pre));
  for (const o of res.outcomes) await draw(o.def);
  const after = gaps();
  ok(after.every((g) => g === 160) && JSON.stringify(ids.map((id) => Number(setOf(id).x))) === JSON.stringify(fresh),
    `respace/${name} gap: after the apply and the labels' redraw, 160 between each set's labels and the set to their left, every set where a fresh build put it (${after.join(', ')}; at ${JSON.stringify(ids.map((id) => Number(setOf(id).x)))}, fresh ${JSON.stringify(fresh)})`);
  const next = await previewUpdate(host, targets);
  ok(idsOf() === idsWas && next.sets.every((x) => !x.setMove) && previewVerdict(next).headline === '✓ All sets up to date',
    `respace/${name} converges: every set and member id kept, and the next dry run moves nothing (${previewVerdict(next).headline})`);
}

/* ── update: furniture is invisible to the dry run and the as-built record ──────────────────────────────── */
section('update — the dry run and the as-built record ignore the labels');
{
  const { plans, page, api, set } = await buildOnPage('tag');
  const host = {
    ...api,
    root: { ...(api.root as object), findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : (api.root as { findAllWithCriteria: (c: unknown) => unknown[] }).findAllWithCriteria(c)) },
  } as unknown as UpdateHost;
  const targets = [{ def: 'tag', plans }];
  const o = await drawFurniture(fakeTemplates(), set, furnitureLayout(plans), 'tag');
  ok(o.columns === 5 && o.rows === 13, `premise: Tag's labels are drawn (${o.columns} + ${o.rows})`);
  const cap = await captureBaselines(host, targets);
  const capRead = (cap.sets[0]?.recorded ?? 0) + (cap.sets[0]?.skipped.length ?? 0);
  const furnRecorded = furnitureOn(page).filter((n) => (n.getSharedPluginData as (a: string, b: string) => string)(NS, BASELINE_KEY)).length;
  ok(capRead === 45 && (cap.sets[0]?.skipped ?? []).every((x) => x.reason === 'already has a baseline') && furnRecorded === 0,
    `update/record: the as-built record reads Tag's 45 members (each recorded at build) and no label carries one (${capRead} read, ${furnRecorded} labels recorded)`);
  const pre = (await previewUpdate(host, targets)).sets[0];
  const inside = (set.children as FNode[]).filter((c) => c.type !== 'COMPONENT').length;
  const inMembers = (set.children as FNode[]).flatMap((m) => (m.children as FNode[] ?? [])).filter((c) => (c.getSharedPluginData as ((a: string, b: string) => string) | undefined)?.('prism3', 'furniture')).length;
  ok(pre.counts.members === 45 && pre.counts.current === 45 && pre.counts.unstamped === 0 && pre.handEdits.length === 0 && inside === 0 && inMembers === 0,
    `update/ignores furniture: the dry run reads 45 members, all current, none unstamped, no hand edit, and no label sits in the set or a member (${JSON.stringify(pre.counts)}, ${pre.handEdits.length} hand edits, ${inside} in the set, ${inMembers} in members)`);
}

/* ── update: furniture the page lacks is a change (#2803, owner decision Q379 A) ──────────────────────────── */
// LIVE (#2803): an Update ran on a file with no `_inverse-backdrop`, said "Run Set up file, then update again", and once
// Set up file added the template the next dry run read "No changes found", so the backdrops behind Button's inverse rows
// were never drawn. Here: Button built and its furniture drawn while the template was absent, then the template added.
// The dry run lists the backdrop, the apply draws it and touches no member, and the next dry run reads current. The
// expected lines are literals. Mutation: the furniture check dropped from `previewUpdate` → `due/dry run lists`,
// `due/apply draws`, `due/stale`.
section('due — furniture the page lacks is listed by the dry run, drawn by the apply, and then reads current (#2803)');
{
  const { plans, page, api, set } = await buildOnPage('button');
  let withBackdrop = false;
  const templates = (): readonly unknown[] => fakeTemplates({ backdrop: withBackdrop }).root.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] });
  const root = {
    ...(api.root as object),
    findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET')
      : [...(api.root as { findAllWithCriteria: (c: unknown) => unknown[] }).findAllWithCriteria(c), ...(c.types.some((t) => t === 'COMPONENT' || t === 'COMPONENT_SET') ? templates() : [])]),
  };
  const host = { ...api, root } as unknown as UpdateHost;
  const fApi: FurnitureApi = { root: root as FurnitureApi['root'], loadFontAsync: async () => {} };
  const targets = [{ def: 'button', plans }];
  // Built while the template was absent: the labels drawn, the backdrop named missing.
  const [first] = await furnishUpdate(fApi, { outcomes: [{ def: 'button' }] }, targets);
  ok(first.rows === 35 && first.columns === 6 && first.backdrops === 0 && JSON.stringify(first.missing) === JSON.stringify(['_inverse-backdrop']),
    `premise: Button's labels are drawn and its backdrop is not, for want of the template (${first.columns} + ${first.rows}, ${first.backdrops}; missing ${JSON.stringify(first.missing)})`);
  // A template the file still lacks is not a change: the apply could not draw it.
  const absent = await previewUpdate(host, targets);
  ok(!absent.sets[0].furniture && previewLine(absent.sets[0]) === 'button: up to date (576 variants).',
    `due/template absent: a backdrop with no template to draw it from is not listed (${previewLine(absent.sets[0])})`);
  withBackdrop = true;
  const members = (): string => JSON.stringify((set.children as FNode[]).map((m) => [m.id, m.x, m.y, (m.getSharedPluginData as (a: string, b: string) => string)(NS, STAMP_KEY)]));
  const membersWas = members();
  const pre = await previewUpdate(host, targets);
  const v = previewVerdict(pre);
  ok(JSON.stringify(pre.sets[0].furniture) === JSON.stringify({ labels: 0, backdrops: 1, clear: 0 }) && previewLine(pre.sets[0]) === 'button: 576 variants. 1 backdrop to draw.' && v.headline === 'Would change 1 of 1',
    `due/dry run lists: with the template added, the dry run lists the one backdrop to draw and nothing else (${JSON.stringify(pre.sets[0].furniture)}; ${previewLine(pre.sets[0])}; ${v.headline})`);
  // #4954: THE LINE NAMES WHAT THE DRAW DREW, NOT WHAT THE CHECK LISTED. Each apply below draws nothing, so the page and
  // the check's hash are as they were and the real apply after them still runs. Expected lines typed here. Mutations:
  // `settle` leaving the check's list in place (`creditDrawn` not called) → `#4954 not found`,
  // `#4954 empty` (and `#4954 refused`, below); `drawnOfDue` crediting every outcome, not the set's own (its `def`
  // filter dropped) → `#4954 wrong set`; `drawnOfDue` crediting nothing → `#4954 drawn`.
  {
    const lineOf = async (furnish: (def: string) => Promise<Awaited<ReturnType<typeof furnishUpdate>>>): Promise<{ line: string; headline: string }> => {
      const v = applyVerdict(await applyUpdate(host as never, api as never, targets, previewHashOf(pre), { furnish }));
      return { line: v.lines[0], headline: v.headline };
    };
    // No single set by that name: `furnishUpdate` skips it and draws nothing.
    const twice: FurnitureApi = { ...fApi, root: { ...(root as object), findAllWithCriteria: (c: { types: string[] }) => { const r = root.findAllWithCriteria(c) as unknown[]; return c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? [...r, ...r] : r; } } as FurnitureApi['root'] };
    const notFound = await lineOf((def) => furnishUpdate(twice, { outcomes: [{ def }] }, targets));
    ok(notFound.line === 'button: 1 backdrop to draw.' && notFound.headline === '⚠ 1 to draw',
      `#4954 not found: a set the draw could not find is not reported as drawn (${notFound.line}; ${notFound.headline})`);
    // A draw that returned nothing for the set at all.
    const empty = await lineOf(async () => []);
    ok(empty.line === 'button: 1 backdrop to draw.', `#4954 empty: a draw with no outcome for the set is not reported as drawn (${empty.line})`);
    // An outcome that drew a backdrop, credited to another set's id.
    const other = { def: 'tag', parent: '', columns: 0, rows: 0, backdrops: 1, scrims: 0, cleared: 0, skipped: [], fontMisses: [] };
    const wrong = await lineOf(async () => [other]);
    ok(wrong.line === 'button: 1 backdrop to draw.', `#4954 wrong set: a backdrop drawn for another set is not credited to this one (${wrong.line})`);
    ok(furnitureOn(page).filter((n) => tagOf(n).kind === 'backdrop').length === 0, `#4954 premise: none of the applies above drew a backdrop`);
    // #4954 (owner decision Q2 A): sets written beside a set still to draw. The headline appends the count to the sets
    // written, as "· N to check" is, and is never a bare ✓. Outcomes written out by hand; the headlines are typed here.
    // Mutation: the headline counting every set `wroteTo` counts, furniture alone included → `#4954 headline alone`
    // (and `#4954 not found`, `#4954 refused`); the to-draw clause left out → `#4954 headline written`.
    const base = { updated: ['a=1'], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: 'keep' as const, identity: [], content: [], misses: [] };
    const left = { ...base, def: 'button', set: 'button', updated: [], furniture: { labels: 0, backdrops: 0, clear: 0 }, undrawn: { labels: 0, backdrops: 1, clear: 0 } };
    const both = applyVerdict({ outcomes: [{ ...base, def: 'tag', set: 'tag' }, { ...base, def: 'badge', set: 'badge' }, { ...left, updated: ['a=2'] }], refused: [], missing: [] } as never);
    ok(both.headline === '⚠ Updated 3 sets · 1 to draw' && both.lines[2] === 'button: 1 updated in place, 1 backdrop to draw.',
      `#4954 headline written: sets written and one still to draw reads "⚠ Updated 3 sets · 1 to draw" (${both.headline}; ${both.lines[2]})`);
    const alone = applyVerdict({ outcomes: [{ ...base, def: 'tag', set: 'tag', updated: [] }, left], refused: [], missing: [] } as never);
    ok(alone.headline === '⚠ 1 to draw' && alone.lines[1] === 'button: 1 backdrop to draw.',
      `#4954 headline alone: nothing written and one set still to draw reads "⚠ 1 to draw", never up to date (${alone.headline}; ${alone.lines[1]})`);
    // #6801 (review of #6816): A RUN WHOSE ONLY SET WORK WAS USAGE SHEETS counts the sheets drawn and names what was missed,
    // and only that run does. Outcomes written out by hand. Mutations, each failing by name: an undrawn sheet counted as
    // drawn → `#6801 sheets one missed`; a halted run counted as sheets → `#6801 sheets halted`.
    const sheet = { ...base, updated: [] as string[], furniture: { labels: 0, backdrops: 0, clear: 0, panels: 1 } };
    const none = { ...base, updated: [] as string[], furniture: { labels: 0, backdrops: 0, clear: 0 }, undrawn: { labels: 0, backdrops: 0, clear: 0, panels: 1 } };
    const usageOfRun = (r: object): unknown => { const v = applyVerdict({ refused: [], missing: [], ...r } as never); return [v.ok, v.completed, v.usage ?? null, v.missed ?? null, v.headline]; };
    const says = (got: unknown, want: unknown, label: string): void => ok(JSON.stringify(got) === JSON.stringify(want), `${label} (${JSON.stringify(got)})`);
    says(usageOfRun({ outcomes: [{ ...sheet, def: 'tag', set: 'tag' }, { ...sheet, def: 'badge', set: 'badge' }] }), [true, true, 2, null, '✓ usage drawn for 2 components'], '#6801 sheets all drawn: two drawn, none missed');
    says(usageOfRun({ outcomes: [{ ...sheet, def: 'tag', set: 'tag' }, { ...none, def: 'badge', set: 'badge' }] }), [false, true, 1, ['usage'], '⚠ 1 to draw'], '#6801 sheets one missed: one drawn, usage named as missed');
    says(usageOfRun({ outcomes: [{ ...none, def: 'badge', set: 'badge' }] }), [false, true, 0, ['usage'], '⚠ 1 to draw'], '#6801 sheets none drawn: still a sheets run, none drawn');
    says((usageOfRun({ outcomes: [{ ...sheet, def: 'tag', set: 'tag' }], halted: { after: 'tag', done: 1, total: 2, left: ['badge'], leftDefs: ['badge'] } }) as unknown[]).slice(2, 4), [null, null], '#6801 sheets halted: a run stopped inside the update is not a sheets run');
    says((usageOfRun({ outcomes: [{ ...sheet, def: 'tag', set: 'tag', updated: ['a=1'] }] }) as unknown[]).slice(2, 4), [null, null], '#6801 sheets beside a write: a set updated is not a sheets run');
    says((usageOfRun({ outcomes: [], cover: { did: 'none', skipped: 'not updated, Figma refused the write (locked)', fontMisses: [], refused: true } }) as unknown[]).slice(0, 4), [false, true, null, ['cover']], '#6801 cover refused: the cover is named as missed');
    // #4954 review B2: the tone the panel gives these verdicts, through the studio's own functions, fed as `main.ts`'s
    // `endStep(m.ok, m.headline, m.completed, true, m.sets)` feeds them. A run with a set left to draw is a warning that
    // goes on (`completed`), as a run with a set to check is, never a check mark. Expected values typed here. Mutation:
    // `ok` without its `!toDraw` term → `#4954 tone written`, `#4954 tone alone`.
    const toneOf = (v: ReturnType<typeof applyVerdict>): string => {
      // The run goes on to the step after the update; the run row reads the update's result.
      const goesOn = !stepDone(startUpdate(['update', 'guides'], []), v.ok, v.headline, v.completed, v.sets).done;
      const run = stepDone(startUpdate(['update'], []), v.ok, v.headline, v.completed, v.sets);
      const row = stripVerdict({ results: run.results, steps: ['update'], stopped: false, run: stepEnded(startStripRun(0), 0), now: 0, nameOf: (id) => id });
      return JSON.stringify({ ok: v.ok, completed: v.completed, goesOn, step: kindOf(v.ok, v.headline), tone: row.tone, sub: row.sub, causes: v.causes });
    };
    const drawCause = [{ kind: 'warn', subject: 'button', what: 'updated with problems', reasons: ['1 backdrop to draw.'] }];
    const toneBoth = toneOf(both);
    ok(toneBoth === JSON.stringify({ ok: false, completed: true, goesOn: true, step: 'warn', tone: 'warn', sub: 'Updated 3 sets · 1 to draw. Details in History.', causes: drawCause }),
      `#4954 tone written: "⚠ Updated 3 sets · 1 to draw" is a warning in Activity and the run goes on, never a check (${toneBoth})`);
    const toneAlone = toneOf(alone);
    ok(toneAlone === JSON.stringify({ ok: false, completed: true, goesOn: true, step: 'warn', tone: 'warn', sub: '1 to draw. Details in History.', causes: drawCause }),
      `#4954 tone alone: "⚠ 1 to draw" is a warning in Activity and the run goes on, never a check (${toneAlone})`);
  }
  const versions = (api as { _versions?: string[] })._versions;
  // #4954: the draw runs as `main.ts` runs it, through the apply's `furnish` hook, so the line names what it drew.
  const drawn: Awaited<ReturnType<typeof furnishUpdate>> = [];
  const furnish = async (def: string) => { const got = await furnishUpdate(fApi, { outcomes: [{ def }] }, targets); drawn.push(...got); return got; };
  const res = await applyUpdate(host as never, api as never, targets, previewHashOf(pre), { furnish });
  const av = applyVerdict(res);
  const bds = furnitureOn(page).filter((n) => tagOf(n).kind === 'backdrop');
  ok(!res.refusedAll && drawn[0]?.backdrops === 1 && bds.length === 1 && members() === membersWas
    && av.headline === '✓ labels and usage drawn for 1 set' && av.lines[0] === 'button: 1 backdrop drawn.' && (versions ?? []).at(-1) === 'Saved before Prism3 updated button',
    `due/apply draws: the apply saves a version and draws the backdrop, and every member keeps its id, place and stamp (${res.refusedAll ?? 'applied'}; ${bds.length} backdrop(s); ${av.headline} / ${av.lines[0]}; ${JSON.stringify((versions ?? []).at(-1))})`);
  // #4954: the real draw, credited to its own set.
  ok(av.lines[0] === 'button: 1 backdrop drawn.' && drawn.length === 1 && drawn[0].def === 'button', `#4954 drawn: a backdrop the draw drew is reported as drawn (${av.lines[0]})`);
  const next = await previewUpdate(host, targets);
  ok(!next.sets[0].furniture && previewVerdict(next).headline === '✓ All sets up to date',
    `due/current: the next dry run reads the furniture current, and the set up to date (${previewLine(next.sets[0])}; ${previewVerdict(next).headline})`);
  // STALE: the designer moves the set; its furniture stays behind, so every part is listed again, and one apply converges.
  set.x = Number(set.x) + 500;
  const moved = await previewUpdate(host, targets);
  ok(JSON.stringify(moved.sets[0].furniture) === JSON.stringify({ labels: 41, backdrops: 1, clear: 42 }) && previewLine(moved.sets[0]) === 'button: 576 variants. 41 canvas labels to draw, 1 backdrop to draw.',
    `due/stale: furniture left where the set was is listed to draw again (${JSON.stringify(moved.sets[0].furniture)}; ${previewLine(moved.sets[0])})`);
  const res2 = await applyUpdate(host as never, api as never, targets, previewHashOf(moved), { furnish });
  const again = await previewUpdate(host, targets);
  ok(!again.sets[0].furniture && furnitureOn(page).length === 42 && applyVerdict(res2).lines[0] === 'button: 41 canvas labels drawn, 1 backdrop drawn.',
    `due/stale converges: the apply redraws it beside the set, and the next dry run reads current (${furnitureOn(page).length} instances; ${applyVerdict(res2).lines[0]}; ${previewLine(again.sets[0])})`);
  // A REFUSED CONFIRM DRAWS NOTHING: the version was not saved, so nothing may be written.
  for (const f of furnitureOn(page).filter((n) => tagOf(n).kind === 'backdrop')) (f.remove as () => void)();
  const pre3 = await previewUpdate(host, targets);
  set.x = Number(set.x) + 1;
  const res3 = await applyUpdate(host as never, api as never, targets, previewHashOf(pre3));
  const none = await furnishUpdate(fApi, res3, targets);
  ok(!!res3.refusedAll && none.length === 0 && furnitureOn(page).filter((n) => tagOf(n).kind === 'backdrop').length === 0,
    `due/refused: a confirm refused because the set moved since the check draws nothing (${res3.refusedAll ?? 'applied'}; ${none.length} drawn)`);
}

// #4954: A DRAW THE HOST REFUSED IS NOT REPORTED AS DRAWN. Its own set, since the refusal comes after the draw has
// cleared the set's old furniture. Button built with no furniture drawn, every template present; the draw's template
// lookup refused, which `furnishUpdate` catches as a skip. Expected line typed here. Mutation: `settle` leaving the
// check's list in place (`creditDrawn` not called) → `#4954 refused`.
{
  const { plans, page, api } = await buildOnPage('button');
  const templates = (): readonly unknown[] => fakeTemplates().root.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] });
  const root = {
    ...(api.root as object),
    findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET')
      : [...(api.root as { findAllWithCriteria: (c: unknown) => unknown[] }).findAllWithCriteria(c), ...(c.types.some((t) => t === 'COMPONENT' || t === 'COMPONENT_SET') ? templates() : [])]),
  };
  const host = { ...api, root } as unknown as UpdateHost;
  const targets = [{ def: 'button', plans }];
  const pre = await previewUpdate(host, targets);
  let calls = 0;
  const refusing: FurnitureApi = { loadFontAsync: async () => {}, root: { ...root, findAllWithCriteria: (c: { types: string[] }) => { if (++calls > 1) throw new Error('refused'); return root.findAllWithCriteria(c); } } as unknown as FurnitureApi['root'] };
  const got: Awaited<ReturnType<typeof furnishUpdate>> = [];
  const furnish = async (def: string) => { const g = await furnishUpdate(refusing, { outcomes: [{ def }] }, targets); got.push(...g); return g; };
  const v = applyVerdict(await applyUpdate(host as never, api as never, targets, previewHashOf(pre), { furnish }));
  ok(previewLine(pre.sets[0]) === 'button: 576 variants. 41 canvas labels to draw, 1 backdrop to draw.'
    && got.length === 1 && got[0].skipped[0] === 'No canvas labels for button: Figma refused the write (Error: refused)'
    && v.lines[0] === 'button: 41 canvas labels to draw, 1 backdrop to draw.' && v.headline === '⚠ 1 to draw',
    `#4954 refused: a draw the host refused is not reported as drawn (${previewLine(pre.sets[0])}; ${JSON.stringify(got.map((f) => f.skipped))}; ${v.lines[0]}; ${v.headline})`);
}

/* ── kept: what somebody copied, moved or changed stays (#7009) ─────────────────────────────────────────── */
// Button built without its large size and furnished, then updated to the whole set, so every row below the first moves and
// all of its furniture is drawn again: 27 row labels, 6 column labels and a backdrop become 35, 6 and 1. Beside it sits
// what a person made of those pieces. Figma keeps the hidden tag on a copy, so each here carries it, as `copyOf` copies it.
// Every expected word and count is typed here. Mutations, each failing by name: the clear by tag alone → `${kept}/copies`;
// the word not read → `${kept}/retyped`; the place not read → `${kept}/moved`; the size not read → `${kept}/resized`; the overrides
// not read → `${kept}/restyled`; the type not read → `${kept}/detached`; the pieces read after the write, not before →
// `${kept}/drawn ones go`; the kept count not said → `${kept}/said`; a piece drawn over a changed one → `${kept}/holds its place`.
//
// EACH TWICE (#7014 review): on pieces that hold the record of their draw, and on ones from before it, whose record is taken
// off here. Mutation: the record not read → `${kept}/recorded only`; not written → the same.
for (const old of [false, true]) {
  section(`kept — a copied, moved, retyped, resized or restyled label or backdrop stays when its set updates (#7009), ${old ? 'drawn before the record' : 'recorded'}`);
  const kept = old ? 'kept (earlier)' : 'kept';
  const set1 = (n: FNode, o: Record<string, unknown>): FNode => { for (const [k, v] of Object.entries(o)) Object.defineProperty(n, k, { value: v, writable: true, configurable: true, enumerable: true }); return n; };
  const copyOf = (n: FNode, on: { appendChild(c: FNode): void }, at: { x: number; y: number }): FNode => {
    const c = tagOf(n).kind === 'backdrop' ? backdropInstance() : labelInstance(Number(n.height) === 37 ? 'Top' : 'Left');
    if (c.children) (c.children as FNode[])[0].characters = textOf(n);
    (c.setSharedPluginData as (a: string, b: string, v: string) => void)('prism3', 'furniture', (n.getSharedPluginData as (a: string, b: string) => string)('prism3', 'furniture'));
    on.appendChild(c);
    return set1(c, { x: at.x, y: at.y, width: Number(n.width), height: Number(n.height) });
  };
  /** Take the record off every piece on the pages: a file last drawn before it. */
  const age = (...on: { children: FNode[] }[]): void => { if (old) for (const n of on.flatMap(furnitureOn)) { const { as: _as, ...t } = tagOf(n) as Record<string, unknown>; (n.setSharedPluginData as (a: string, b: string, v: string) => void)('prism3', 'furniture', JSON.stringify(t)); } };
  const world = async (keep?: (p: AnatomyPlan) => boolean, id = 'button') => {
    const { page, api, set } = await buildOnPage(id, keep);
    const plans = plansOf(id);
    const samples = makePage('↳ Samples');
    const frame = Object.assign(makePage('My frame'), { type: 'FRAME' });
    samples.appendChild(frame as unknown as FNode);
    const base = fileRoot(api, page);
    const root = { ...(base as object), findAllWithCriteria: (c: { types: string[]; sharedPluginData?: unknown }) => (c.sharedPluginData ? [page, samples, frame].flatMap((p) => furnitureOn(p).filter((n) => n.type === 'INSTANCE')) : base.findAllWithCriteria(c)) };
    const host = { ...api, root } as unknown as UpdateHost;
    const fApi: FurnitureApi = { root: root as FurnitureApi['root'], loadFontAsync: async () => {} };
    const targets = [{ def: id, plans }];
    const update = async () => {
      const drawn: Awaited<ReturnType<typeof furnishUpdate>> = [];
      const furnish = async (def: string, _s: unknown, _f: unknown, ours?: ReadonlySet<string>) => { const got = await furnishUpdate(fApi, { outcomes: [{ def }] }, targets, undefined, ours); drawn.push(...got); return got; };
      const res = await applyUpdate(host as never, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish });
      return { res, drawn };
    };
    await drawFurniture(fApi, set, furnitureLayout(plans), id);
    age(page);
    return { page, set, samples, frame, host, fApi, targets, update, plans };
  };
  const small = (p: AnatomyPlan): boolean => !planComponentName(p).includes('size=large');
  const byText = (w: { page: { children: FNode[] } }, t: string, i = 0): FNode => furnitureOn(w.page).filter((n) => tagOf(n).kind === 'label' && textOf(n) === t)[i];
  const backdropOf = (w: { page: { children: FNode[] } }): FNode => furnitureOn(w.page).find((n) => tagOf(n).kind === 'backdrop')!;
  const there = (n: FNode): boolean => !n.removed && !!(n.parent as { children: FNode[] }).children.includes(n);

  // COPIES, on another page, in a frame and further down the set's own page.
  const w = await world(small);
  const before = [...furnitureOn(w.page)];
  ok(before.length === 34, `${kept}/premise: the smaller Button has 27 row labels, 6 column labels and a backdrop (${before.length})`);
  const bd = backdropOf(w);
  const copies = {
    'a label on a sample page': copyOf(byText(w, 'Rest'), w.samples, { x: 40, y: 40 }),
    'one retyped there': copyOf(byText(w, 'Hover'), w.samples, { x: 140, y: 40 }),
    'one in a frame': copyOf(byText(w, 'Filled'), w.frame as never, { x: 10, y: 10 }),
    'a backdrop on a sample page': copyOf(bd, w.samples, { x: 40, y: 400 }),
    'a backdrop straight below the set': copyOf(bd, w.page, { x: Number(bd.x), y: Number(bd.y) + 9000 }),
    'a label beside the set': copyOf(byText(w, 'Rest'), w.page, { x: Number(byText(w, 'Rest').x), y: -4000 }),
  };
  (copies['one retyped there'].children as FNode[])[0].characters = 'My note';
  const at = JSON.stringify(Object.values(copies).map((n) => [n.x, n.y, n.width, textOf(n)]));
  const { res, drawn } = await w.update();
  const lost = Object.entries(copies).filter(([, n]) => !there(n)).map(([k]) => k);
  ok(!res.refusedAll && lost.length === 0 && JSON.stringify(Object.values(copies).map((n) => [n.x, n.y, n.width, textOf(n)])) === at,
    `${kept}/copies: all six copies stay, as they were (removed: ${JSON.stringify(lost)}; ${res.refusedAll ?? 'applied'})`);
  const mine = furnitureOn(w.page).filter((n) => !Object.values(copies).includes(n));
  ok(before.every((n) => n.removed) && mine.length === 42 && drawn[0]?.cleared === 34,
    `${kept}/drawn ones go: the 34 Prism3 drew around the smaller set go, and 42 stand in their place (${before.filter((n) => !n.removed).length} left over, ${mine.length} drawn, ${drawn[0]?.cleared} cleared)`);
  ok(furnitureItems(drawn, 'update').includes('Kept 6 canvas labels or backdrops for button that may have been copied, moved or changed') && drawn[0]?.kept === 6,
    `${kept}/said: the run says it kept six (${JSON.stringify(furnitureItems(drawn, 'update'))})`);
  const next = await previewUpdate(w.host, w.targets);
  ok(!next.sets[0].furniture && previewVerdict(next).headline === '✓ All sets up to date', `${kept}/not due: the kept copies are no work for the next check (${previewLine(next.sets[0])})`);

  // THE PIECES THEMSELVES, each changed one way. One world each, so none leaves another in doubt.
  const changed = async (name: string, change: (w: Awaited<ReturnType<typeof world>>) => FNode, what: string): Promise<void> => {
    const v = await world(small), n = change(v);
    const r = await v.update();
    ok(!r.res.refusedAll && Number(r.drawn[0]?.cleared) > 0 && there(n), `${kept}/${name}: ${what} stays (${there(n) ? 'kept' : 'removed'}; ${r.drawn[0]?.cleared} cleared, ${r.drawn[0]?.kept ?? 0} kept)`);
  };
  await changed('retyped', (v) => { const n = byText(v, 'Rest'); (n.children as FNode[])[0].characters = 'Hover'; return n; }, 'a column label retyped to another state');
  await changed('moved', (v) => set1(byText(v, 'Rest'), { x: Number(byText(v, 'Rest').x) + 30 }), 'a column label nudged along its row');
  await changed('moved row', (v) => set1(byText(v, 'Inverse'), { y: Number(byText(v, 'Inverse').y) + 40 }), 'a row label slid down its column');
  await changed('moved backdrop', (v) => set1(backdropOf(v), { y: Number(backdropOf(v).y) + 2000 }), 'the backdrop moved straight down');
  await changed('resized', (v) => set1(backdropOf(v), { width: 900, height: 700 }), 'the backdrop at another size');
  await changed('taller', (v) => { const n = byText(v, 'Inverse'); return set1(n, { y: Number(n.y) - 50, height: Number(n.height) + 100 }); }, 'a row label made taller');
  await changed('restyled', (v) => set1(byText(v, 'Rest'), { overrides: [{ id: 'I;1', overriddenFields: ['characters', 'fills'] }] }), 'a label given another color');
  await changed('detached', (v) => set1(byText(v, 'Rest'), { type: 'FRAME' }), 'a detached label');
  await changed('swapped', (v) => set1(byText(v, 'Rest'), { componentProperties: { Text: { type: 'VARIANT', value: 'Top' }, surface: { type: 'VARIANT', value: 'inverse' } } }), 'a label switched to its inverse variant');

  await changed('locked', (v) => set1(byText(v, 'Rest'), { locked: true }), 'a locked label');
  if (!old) await changed('wider', (v) => set1(byText(v, 'Inverse'), { width: Number(byText(v, 'Inverse').width) + 30 }), 'a row label made longer from its right edge');
  await changed('hidden', (v) => set1(byText(v, 'Rest'), { visible: false }), 'a hidden label');
  // Every other field Figma lists for a change by hand (#7014 review), read off its type and typed here.
  const f = await world(small);
  const fields = ['name', 'locked', 'hyperlink', 'reactions', 'strokeAlign', 'dashPattern'];
  const others = furnitureOn(f.page).filter((n) => tagOf(n).kind === 'label').slice(0, fields.length).map((n, i) => set1(n, { overrides: [{ id: 'I;1', overriddenFields: ['characters', fields[i]] }] }));
  await f.update();
  ok(others.every(there), `${kept}/set by hand: a label with a new name, a lock, a link, a prototype link or another stroke stays (removed: ${JSON.stringify(fields.filter((_, i) => !there(others[i])))})`);
  // Every label given another color, name, lock, link or stroke at once is still somebody's work. Mutation: those fields left
  // to the rule below → this.
  for (const field of ['fills', 'name', 'locked', 'hyperlink', 'strokeAlign']) {
    const c = await world(small), all = furnitureOn(c.page).filter((n) => tagOf(n).kind === 'label').map((n) => set1(n, { overrides: [{ id: 'I;1', overriddenFields: [field] }] }));
    await c.update();
    ok(all.length === 33 && all.every(there), `${kept}/all ${field}: 33 labels given the same ${field} together all stay (${all.filter((n) => !there(n)).length} removed)`);
  }
  // A field Figma lists on every piece says nothing about one of them, so it holds none back.
  const e = await world(small), all = [...furnitureOn(e.page)];
  for (const n of all.filter((x) => tagOf(x).kind === 'label')) set1(n, { overrides: [{ id: 'I;1', overriddenFields: ['characters', 'aFieldOnAll'] }] });
  await e.update();
  ok(all.every((n) => n.removed) && furnitureOn(e.page).length === 42, `${kept}/listed on every piece: a field all 33 labels list is the draw's own, so all are drawn again (${furnitureOn(e.page).length} on the page)`);

  // THE VARIANTS CHANGED SIZE where they stand, as a theme changes them (#7014 review), and the pieces are drawn around the
  // sizes before. By one amount, by an amount of its own for each value of one property, and by one of its own for each
  // variant. On Button (column labels, row labels, a backdrop) and on Dialog (labels and a scrim behind each variant), whose
  // footers grow by the button rows they hold. Every kind of piece keeps its count over two updates, and a copy of each stays.
  // Mutations: the laid-out sizes not read (`asLaid`) → these, on an earlier file; a scrim held to its worked-back size →
  // `grown by footer`.
  const by = (m: FNode, k: string): string => valuesOf(String(m.name))[k];
  const ways: [string, string, (m: FNode, i: number) => [number, number]][] = [
    ['button', 'taller', () => [0, 4]], ['button', 'wider', () => [2, 0]], ['button', 'both ways', () => [4, 4]], ['button', 'smaller', () => [-3, -3]],
    ['button', 'by size', (m) => [{ small: 2, medium: 5, large: 9 }[by(m, 'size')]!, { small: 1, medium: 4, large: 7 }[by(m, 'size')]!]],
    ['button', 'by state', (m) => [by(m, 'state') === 'pending' ? 11 : 3, by(m, 'state') === 'focus-visible' ? 6 : 2]],
    // The default rows more than the inverse ones, so the last column's width says nothing exact of the backdrop's.
    ['button', 'by surface', (m) => [by(m, 'surface') === 'inverse' ? 2 : 14, 2]],
    ['button', 'each its own', (_, i) => [(i * 7) % 13, (i * 5) % 11]],
    ['dialog', 'taller', () => [0, 4]],
    ['dialog', 'by footer', (m) => [0, { inline: 4, stacked: 8, fill: 4, none: 0 }[by(m, 'footer')]!]],
    ['dialog', 'each its own', (_, i) => [(i * 7) % 13, (i * 5) % 11]],
  ];
  for (const [id, how, grow] of ways) {
    const g = await world(undefined, id), size = (m: FNode, i: number): void => { const [dx, dy] = grow(m, i); set1(m, { width: Number(m.width) + dx, height: Number(m.height) + dy }); };
    const kinds = (): string => { const f = furnitureOn(g.page), top = f.filter((n) => tagOf(n).kind === 'label' && Number(n.y) + Number(n.height) <= Number(g.set.y)).length, box = f.filter((n) => tagOf(n).kind === 'backdrop').length; return `${top} column, ${f.length - top - box} row, ${box} behind`; };
    const notes = [furnitureOn(g.page).find((n) => tagOf(n).kind === 'label')!, furnitureOn(g.page).find((n) => tagOf(n).kind === 'backdrop')!].map((n) => copyOf(n, g.samples, { x: 40, y: 40 }));
    const counts: string[] = [];
    for (let i = 0; i < 2; i++) {
      (g.set.children as FNode[]).forEach(size);
      age(g.page, g.samples);
      const r = await g.update();
      counts.push(r.res.refusedAll ?? `${kinds()}, ${r.drawn[0]?.cleared} cleared`);
    }
    const want = id === 'button' ? '6 column, 35 row, 1 behind, 42 cleared' : '4 column, 20 row, 48 behind, 72 cleared';
    ok(JSON.stringify(counts) === JSON.stringify([want, want]) && notes.every(there), `${kept}/${id} grown ${how}: two updates in a row, each after the variants changed size, leave the same pieces (${JSON.stringify(counts)}; ${notes.filter(there).length} of 2 copies)`);
  }

  // SOME OF THE PIECES DRAGGED TOGETHER (#7014 review), more than half of them, from a set that never moved. The dragged stay,
  // the others are drawn again, and the count is right the first time. Mutation: where most pieces agree taken for where the
  // set was → these.
  const isRow = (g: Awaited<ReturnType<typeof world>>) => (n: FNode): boolean => tagOf(n).kind === 'label' && Number(n.x) < Number(g.set.x);
  for (const [id, what, how, keep, grow, many, total] of [
    ['button', 'row labels', 'nothing else changed', undefined, null, 35, 77], ['button', 'row labels', 'a size added', small, null, 27, 69],
    ['button', 'row labels', 'variants taller', undefined, () => 4, 35, 77],
    ['dialog', 'scrims', 'nothing else changed', undefined, null, 48, 120], ['dialog', 'scrims', 'footers grown', undefined, (m: FNode) => ({ inline: 4, stacked: 8, fill: 4, none: 0 }[by(m, 'footer')]!), 48, 120],
  ] as const) {
    const g = await world(keep, id), dragged = furnitureOn(g.page).filter(what === 'scrims' ? (n) => tagOf(n).kind === 'backdrop' : isRow(g)).map((n) => set1(n, { x: Number(n.x) - 30 }));
    if (grow) for (const c of g.set.children as FNode[]) set1(c, { height: Number(c.height) + grow(c) });
    const r = await g.update();
    ok(!r.res.refusedAll && dragged.length === many && dragged.every(there) && furnitureOn(g.page).length === total,
      `${kept}/${id} ${what} dragged, ${how}: all ${many} stay beside a full new draw (${dragged.filter(there).length} kept, ${furnitureOn(g.page).length} in all)`);
  }

  // IN PLACE: nothing about the set moved, and one label is missing, so it is drawn again. A piece changed where it stands
  // holds its place; a copy lying on its original stays with one original under it.
  const p = await world();
  const restyled = set1(byText(p, 'Rest'), { overrides: [{ id: 'I;1', overriddenFields: ['fills'] }] });
  const hover = byText(p, 'Hover');
  const onTop = copyOf(hover, p.page, { x: Number(hover.x), y: Number(hover.y) });
  (byText(p, 'Disabled').remove as () => void)();
  const again = await p.update();
  const words = furnitureOn(p.page).filter((n) => tagOf(n).kind === 'label' && Number(n.y) < Number(p.set.y)).map(textOf).sort();
  ok(there(restyled) && there(onTop) && hover.removed === true && JSON.stringify(words) === JSON.stringify(['Disabled', 'Focus visible', 'Hover', 'Hover', 'Pending', 'Pressed', 'Rest']),
    `${kept}/holds its place: the restyled Rest has no second one over it, and the copy on Hover stays above a fresh Hover (${JSON.stringify(words)}; ${again.drawn[0]?.kept} kept)`);
  ok(!(await previewUpdate(p.host, p.targets)).sets[0].furniture, `${kept}/in place settles: the next check has nothing to draw`);
  (byText(p, 'Disabled').remove as () => void)();
  await p.update();
  ok(there(onTop) && there(restyled), `${kept}/on top, later: the copy lying on a label Prism3 has drawn again since is still there after the next update`);

  if (old) {
    // READ UNDER THE NAMES THE MEMBERS STILL HAVE: an update renames a value, and the label says the old one until it is redrawn.
    // Mutation: `moves` not read → `${kept}/renamed`.
    const q = await world();
    const moves = (q.set.children as FNode[]).filter((n) => String(n.name).includes('state=rest')).map((n) => { const to = String(n.name); n.name = to.replace('state=rest', 'state=idle'); return { from: String(n.name), to }; });
    (byText(q, 'Rest').children as FNode[])[0].characters = 'Idle';
    const named = drawnPieces(q.fApi, q.set, furnitureLayout(q.plans), 'button', moves).length;
    ok(moves.length === 96 && named === 42, `${kept}/renamed: all 42 pieces read as drawn with the Rest variants still under an earlier name (${moves.length} renamed, ${named} read)`);
  }

  // THE PLUGIN'S OWN CALLS hand those reads on: the update's draw the ids its check read, the build's clear the set it found.
  const mainTs = readFileSync(new URL('./src/main.ts', import.meta.url), 'utf8');
  ok(/furnishUpdate\(file as FurnitureApi.*: undefined, ours\);/.test(mainTs) && /if \(there\) clearDrawn\(/.test(mainTs), 'kept/main: the update passes on what its check read, and a build over a standing set clears only what reads as drawn');

  // WHAT ONLY THE RECORD CAN SAY, each a loss on an earlier file: a label made longer on its free side, one with its bracket
  // turned off, a scrim made smaller at its corner, and pieces whose variants somebody moved about. A copy lying exactly where
  // its original was drawn, that original gone from the file, stands for it and is drawn again.
  if (!old) {
    const v = await world(undefined, 'dialog');
    const label = furnitureOn(v.page).filter((n) => tagOf(n).kind === 'label' && Number(n.x) < Number(v.set.x));
    const scrims = furnitureOn(v.page).filter((n) => tagOf(n).kind === 'backdrop');
    const longer = set1(label[0], { x: Number(label[0].x) - 50, width: Number(label[0].width) + 50 });
    const bare = set1(label.slice(1).find((n) => Object.values(n.componentProperties as Record<string, { value: unknown }>).every((x) => x.value !== false))!, { componentProperties: { 'Show bracket#9:9': { type: 'BOOLEAN', value: false } } });
    const smaller = set1(scrims[0], { height: Number(scrims[0].height) - 20 });
    const top = copyOf(scrims[1], v.page, { x: Number(scrims[1].x), y: Number(scrims[1].y) });
    (scrims[1].remove as () => void)();
    for (const c of v.set.children as FNode[]) c.y = Number(c.y) + 300;
    await v.update();
    const [a, b] = [furnitureOn(v.page).length, (await v.update(), furnitureOn(v.page).length)];
    ok([longer, bare, smaller].every(there) && !there(top) && a === 73 && b === 73,
      `kept/recorded only: the three changed pieces stay, two of them holding their place, and the copy in a lost one's place is drawn again, so 73 in all, then the same (${[longer, bare, smaller, top].map(there)}; ${a}, ${b})`);
    // A restyled `_Label` widens every label that hugs its words, from its left edge, and nobody touched one; a label somebody
    // fixed at that width is theirs. Mutation: a hugging side held to its record → this.
    const z = await world(), row = furnitureOn(z.page).filter((n) => tagOf(n).kind === 'label' && Number(n.x) < Number(z.set.x));
    for (const n of row) {
      const t = tagOf(n) as unknown as { as: { hug: string } };
      t.as.hug = 'w';
      (n.setSharedPluginData as (a: string, b: string, v: string) => void)('prism3', 'furniture', JSON.stringify(t));
      set1(n, { width: Number(n.width) + 6, layoutSizingHorizontal: 'HUG' });
    }
    set1(row[3], { layoutSizingHorizontal: 'FIXED' });
    const still = drawnPieces(z.fApi, z.set, furnitureLayout(z.plans), 'button');
    ok(row.length === 35 && still.length === 41 && !still.includes(row[3]), `kept/hugging labels: 41 of 42 read as drawn after \`_Label\` widens them, all but the one fixed by hand (${still.length})`);
    // Cut and pasted with a set that keeps its id, the pieces have new ones and their originals are gone.
    const cut = await world(), before2 = [...furnitureOn(cut.page)], again2 = before2.map((n) => copyOf(n, cut.page, { x: Number(n.x), y: Number(n.y) }));
    const twice = copyOf(before2[5], cut.page, { x: Number(before2[5].x), y: Number(before2[5].y) });
    for (const n of before2) (n.remove as () => void)();
    for (const c of cut.set.children as FNode[]) set1(c, { height: Number(c.height) + 4 });
    await cut.update();
    ok(again2.every((n) => n.removed) && there(twice) && furnitureOn(cut.page).length === 43, `kept/cut and pasted: 42 pieces with new ids are the set's own, once each, and a second copy in one's place stays (${again2.filter(there).length} left over, ${furnitureOn(cut.page).length} in all)`);
    // A copy in the place of an original somebody dragged off is a copy still: the original is in the file. Mutation: whether
    // it is not asked → this.
    const off = await world(), orig = byText(off, 'Rest'), stand = copyOf(orig, off.page, { x: Number(orig.x), y: Number(orig.y) });
    set1(orig, { x: Number(orig.x) - 900 });
    for (const c of off.set.children as FNode[]) set1(c, { height: Number(c.height) + 4 });
    await off.update();
    ok(there(stand) && there(orig), `kept/original dragged off: it and the copy left in its place both stay (${there(orig)}, ${there(stand)})`);
    // Swapped to a component with other properties, or none: by the property it lacks, or by its name.
    const sw = await world(), lab = set1(byText(sw, 'Rest'), { componentProperties: {} }), bg = set1(backdropOf(sw), { name: 'My panel' });
    for (const c of sw.set.children as FNode[]) set1(c, { height: Number(c.height) + 4 });
    await sw.update();
    ok(there(lab) && there(bg), `kept/swapped component: a label and a backdrop swapped to another component stay (${there(lab)}, ${there(bg)})`);
    // THE SET MOVED, piece by piece: what it left where it was drawn, and what somebody brought along, are both its own.
    const move = (n: FNode, dx: number): FNode => set1(n, { x: Number(n.x) + dx });
    const tops = (w0: Awaited<ReturnType<typeof world>>): FNode[] => furnitureOn(w0.page).filter((n) => tagOf(n).kind === 'label' && Number(n.y) < Number(w0.set.y));
    const part = await world(), along = tops(part);
    for (const n of [...along, part.set]) move(n, 3000);
    const lone = move(byText(part, 'Outline'), -200);
    await part.update();
    ok(furnitureOn(part.page).length === 43 && there(lone), `kept/moved with some: the 6 column labels moved with the set and the 35 left behind are drawn again, and one dragged on its own stays (${furnitureOn(part.page).length} in all)`);
    // PRISM3 MOVED THE SET FIRST (#7014 review), with the real functions: `seatNewSet`, for a set a build has just placed over
    // something. Its pieces' records follow, so what somebody does next reads as on a set that never moved. Mutation: the
    // record not moved with the piece (`moveOwn`) → these, and `kept/re-spaced …`.
    const seated = async () => {
      const w0 = await world();
      w0.page.appendChild({ id: 'F:near', type: 'FRAME', name: 'near', x: Number(w0.set.x) - 400, y: Number(w0.set.y), width: 1200, height: 300 } as unknown as FNode);
      return { ...w0, by: seatNewSet(w0.set as never, 'button') };
    };
    for (const [what, pick] of [['its backdrop', (w0: Awaited<ReturnType<typeof world>>) => [backdropOf(w0)]], ['one caption', (w0: Awaited<ReturnType<typeof world>>) => [byText(w0, 'Rest')]], ['nothing', () => []]] as const) {
      const v2 = await seated();
      for (const n of [...pick(v2), v2.set]) move(n, 4000);
      await v2.update();
      ok(v2.by !== 0 && furnitureOn(v2.page).length === 42, `kept/seated, then moved with ${what}: 42 pieces, none left behind (seated by ${v2.by}, ${furnitureOn(v2.page).length} in all)`);
    }
    const sat = await seated(), off2 = furnitureOn(sat.page).map((n) => set1(n, { y: Number(n.y) - 700 }));
    await sat.update();
    ok(sat.by !== 0 && off2.every(there) && furnitureOn(sat.page).length === 84, `kept/seated, then all dragged: 42 pieces dragged off the set stay (${off2.filter(there).length} of 42, ${furnitureOn(sat.page).length} in all)`);
    // A CHANGE TO THE TEMPLATE (#7014 review) reaches every label, and is nobody's edit: `_Label` renamed, its bracket switch
    // taken out, or off by default. The same on one label alone is somebody's. Mutation: the template as it is now not read → these.
    for (const [what, edit, hand] of [
      ['renamed', (l: Record<string, unknown>) => { l.name = '_label'; }, { name: '_label', kept: { name: 'My label' } }],
      ['without its bracket switch', (l: Record<string, unknown>) => { l.componentPropertyDefinitions = { Text: { type: 'VARIANT' }, surface: { type: 'VARIANT' } }; }, { props: { 'Show bracket#1:0': null } as Record<string, unknown>, kept: { props: { surface: null } as Record<string, unknown> } }],
      ['with its bracket off', (l: Record<string, unknown>) => { l.componentPropertyDefinitions = { Text: { type: 'VARIANT' }, surface: { type: 'VARIANT' }, 'Show bracket#1:0': { type: 'BOOLEAN', defaultValue: false } }; }, { props: { 'Show bracket#1:0': { type: 'BOOLEAN', value: false } } as Record<string, unknown>, kept: { props: { surface: { type: 'VARIANT', value: 'inverse' } } as Record<string, unknown> } }],
    ] as [string, (l: Record<string, unknown>) => void, { name?: string; props?: Record<string, unknown>; kept: { name?: string; props?: Record<string, unknown> } }][]) {
      const t = await world(), find = t.fApi.root.findAllWithCriteria, all = furnitureOn(t.page).filter((n) => tagOf(n).kind === 'label');
      const put = (n: FNode, o: { name?: string; props?: Record<string, unknown> }): void => { if (o.name) set1(n, { name: o.name }); if (o.props) set1(n, { componentProperties: Object.fromEntries(Object.entries({ ...(n.componentProperties as object), ...o.props }).filter(([, v]) => v !== null)) }); };
      t.fApi.root.findAllWithCriteria = (c) => { const got = find(c) as Record<string, unknown>[]; for (const l of got) if (l.name === '_Label') edit(l); return got; };
      for (const n of all) put(n, hand);
      put(all[0], hand.kept);
      const still = drawnPieces(t.fApi, t.set, furnitureLayout(t.plans), 'button');
      ok(all.length === 41 && still.length === 41 && !still.includes(all[0]), `kept/template ${what}: 41 of 42 read as drawn, all but the one somebody changed (${still.length})`);
    }
    // EVERY PIECE DRAGGED, the set where it was drawn: it is the pieces that moved, and they stay.
    const drag = await world(), group = furnitureOn(drag.page).map((n) => set1(n, { y: Number(n.y) - 700 }));
    await drag.update();
    ok(group.every(there) && furnitureOn(drag.page).length === 84, `kept/all dragged: 42 pieces dragged together off a set that never moved stay (${group.filter(there).length} of 42, ${furnitureOn(drag.page).length} in all)`);
    // EACH TAG READ ONCE: a check reads every piece of every set. Mutation: the tag read again for each other piece → this.
    let reads = 0;
    const r = await world(undefined, 'link'), linked = furnitureOn(r.page);
    for (const n of linked) { const get = n.getSharedPluginData as (a: string, b: string) => string; n.getSharedPluginData = (a: string, b: string) => { reads++; return get(a, b); }; }
    drawnPieces(r.fApi, r.set, furnitureLayout(r.plans), 'link');
    ok(linked.length === 98 && reads <= 98 * 2, `kept/tag reads: Link's 98 pieces are read in ${reads} tag reads, at most two each`);
    // Pasted with its set, a piece has a new id and so has the set: it is that set's own.
    const q = await world(), was = [...furnitureOn(q.page)];
    const pasted = was.map((n) => copyOf(n, q.page, { x: Number(n.x), y: Number(n.y) }));
    for (const n of was) (n.remove as () => void)();
    set1(q.set, { id: 'S:pasted' });
    await q.update();
    ok(pasted.every((n) => n.removed) && furnitureOn(q.page).length === 42, `kept/pasted with its set: the 42 pieces beside a pasted set are its own (${pasted.filter(there).length} left over, ${furnitureOn(q.page).length} in all)`);
  } else {
    // One row label nearest the set dragged, on a file drawn before the record, its variants grown since: the columns outside
    // it are found from another label with its words. Mutation: its width not looked up → this.
    const inner = await world(), one = furnitureOn(inner.page).filter((n) => textOf(n) === 'Medium').map((n) => set1(n, { x: Number(n.x) }))[0];
    set1(one, { x: Number(one.x) - 300 });
    for (const c of inner.set.children as FNode[]) set1(c, { height: Number(c.height) + 4 });
    await inner.update();
    ok(there(one) && furnitureOn(inner.page).length === 43, `${kept}/one row label dragged: it stays, and the 41 others are drawn again (${furnitureOn(inner.page).length} in all)`);
    // A kept row below the grid makes the frame wider than the grid, so the last column's width comes from the pitch of the
    // others. Mutation: that reading dropped → this.
    const v = await world();
    const low = Number(v.set.height);
    (v.set.children as FNode[]).push({ id: 'K:old', type: 'COMPONENT', name: 'state=retired', x: 24, y: low, width: 3000, height: 40 } as unknown as FNode);
    set1(v.set, { width: 3048, height: low + 64 });
    for (const c of v.set.children as FNode[]) set1(c, { width: Number(c.width) + 4, height: Number(c.height) + 4 });
    const read = drawnPieces(v.fApi, v.set, furnitureLayout(v.plans), 'button').length;
    ok(read === 42, `${kept}/wider frame: all 42 pieces read as drawn over a kept row that made the frame wider (${read})`);
  }

  // A SET SOMEBODY MOVED takes its own pieces along, and still leaves the copies on the page it came from.
  const m = await world();
  const own = [...furnitureOn(m.page)], left = copyOf(byText(m, 'Rest'), m.page, { x: -900, y: -900 });
  // Another set's label under one of them, at the bottom of the page: not this set's to take.
  const others2 = copyOf(byText(m, 'Hover'), m.page, { x: Number(byText(m, 'Hover').x), y: Number(byText(m, 'Hover').y) });
  (others2.setSharedPluginData as (a: string, b: string, v: string) => void)('prism3', 'furniture', JSON.stringify({ v: 1, def: 'button', set: 'S:another', kind: 'label' }));
  m.page.children.unshift(...m.page.children.splice(m.page.children.indexOf(others2), 1));
  m.samples.appendChild(m.set);
  const toSamples = await drawFurniture(m.fApi, m.set, furnitureLayout(m.plans), 'button');
  ok(own.every((n) => n.removed) && there(left) && there(others2) && toSamples.cleared === 42 && toSamples.kept === 1 && furnitureOn(m.samples).length === 42,
    `${kept}/moved set: its 42 pieces leave the old page and a copy there stays (${own.filter((n) => !n.removed).length} left over, copy ${there(left) ? 'kept' : 'removed'}, ${toSamples.cleared} cleared)`);
}

// EVERY FIELD FIGMA DOCUMENTS says one of two things on a piece, so none falls to the rule for an unknown one. Read off Figma's
// own type; the fields of other kinds of layer are typed here. Mutation: a field dropped from its list → this.
section('kept — every field Figma documents is a person\'s or the draw\'s (#7009)');
{
  const typings = readFileSync(new URL('../../node_modules/@figma/plugin-typings/plugin-api.d.ts', import.meta.url), 'utf8');
  const all = [...(typings.split('type NodeChangeProperty =')[1] ?? '').split(/\n(?:interface|type) /)[0].matchAll(/'(\w+)'/g)].map((m) => m[1]);
  const elsewhere = new Set('pointCount vectorNetwork arcData innerRadius booleanOperation handleMirroring type overlayPositionType overlayBackgroundInteraction overlayBackground prototypeStartNode prototypeBackgrounds description mediaData shapeType connectorStart connectorEnd connectorLineType connectorStartStrokeCap connectorEndStrokeCap codeLanguage widgetSyncedState componentPropertyDefinitions embedData linkUnfurlData text authorVisible authorName code textBackground gridAutoTracks gridItemsPositioning animationStyles animations manualKeyframeTracks'.split(' '));
  const lost = all.filter((f) => !elsewhere.has(f) && overrideSays(f) === 'unknown');
  ok(all.length > 100 && lost.length === 0, `kept/known fields: each of the ${all.length} is in a list or another kind of layer's (${JSON.stringify(lost)})`);
  ok(['name', 'locked', 'fills', 'rotation'].every((f) => overrideSays(f) === 'hand') && ['characters', 'width', 'x', 'pluginData', 'visible'].every((f) => overrideSays(f) === 'draw'), 'kept/known fields: a name, a lock, a fill and a turn are a person\'s; words, size, place and the tag are the draw\'s');
}

/* ── furniture under an earlier name (#6971) ────────────────────────────────────────────────────────────── */
section('renamed — the neutral Flush icon button set is combined into flush-icon-button, and its old labels and backdrop go (#6971, #5629)');
{
  // THE FILE: the neutral set as a build before #5629 drew it (today's neutral plans without the tone, under the old
  // id), furnished under that id. THE UPDATE: today's plans, then the furniture draw. EXPECTED: the only furniture left
  // is tagged `flush-icon-button`, but for what somebody changed, which stays. Mutations: `hideFormer` dropped from the
  // draw → `renamed/old gone`; the word test dropped → `renamed/edited kept`; a place test dropped → `renamed/moved
  // kept` or `renamed/copy kept`; `formerFurniture` out of `furnitureDue` → `renamed/due`.
  const NEW = plansOf('flush-icon-button');
  const oldPlans = NEW.filter((p) => p.coord.tone === 'neutral').map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    delete (q.coord as Record<string, string>).tone;
    q.gridAxisOrder = q.gridAxisOrder.filter((a) => a !== 'tone');
    q.component = 'flush-icon-button-neutral';
    return q;
  });
  const furnished = async (recorded = false) => {
    const page = makePage('↳ Icon button');
    const api = makeShim({
      vars: [...new Set([...oldPlans, ...NEW].flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))],
      styles: [...new Set(NEW.flatMap((p) => planTextStyles(p.root)))],
      effects: [...new Set(NEW.flatMap((p) => planEffectStyles(p.root)))],
      comps: [...new Set([SWAP_TARGET, 'focus-ring', ...NEW.flatMap((p) => planComps(p.root))])],
      page: page as unknown as { children: Node[] }, liveRoot: true, identities: true, scaleConstrained: true,
    }) as Record<string, unknown>;
    await applyComponentPlan(oldPlans, api as never, { targetPage: page as never });
    const set = page.children.find((c) => c.type === 'COMPONENT_SET') as FNode;
    const drawn = await drawFurniture(fakeTemplates(), set, furnitureLayout(oldPlans), 'flush-icon-button-neutral');
    // As a file holds them that was drawn before #7009: the tag, and no record of the draw.
    if (!recorded) for (const piece of furnitureOn(page)) {
      const t = tagOf(piece) as unknown as Record<string, unknown>;
      delete t.as;
      piece.setSharedPluginData!('prism3', 'furniture', JSON.stringify(t));
    }
    return { page, api, set, drawn };
  };
  const update = async (w: Awaited<ReturnType<typeof furnished>>) => {
    const root = fileRoot(w.api, w.page);
    const fApi: FurnitureApi = { root: root as FurnitureApi['root'], loadFontAsync: async () => {} };
    const host = { ...w.api, root } as unknown as UpdateHost;
    const targets = [{ def: 'flush-icon-button', plans: NEW }];
    return applyUpdate(host as never, w.api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish: (def, _set, _file, ours) => furnishUpdate(fApi, { outcomes: [{ def }] }, targets, undefined, ours) });
  };
  const oldOn = (page: { children: FNode[] }) => furnitureOn(page).filter((n) => tagOf(n).def === 'flush-icon-button-neutral');

  const w = await furnished();
  const n = w.drawn.columns + w.drawn.rows + w.drawn.backdrops;
  ok(w.drawn.columns > 1 && w.drawn.rows > 1 && w.drawn.backdrops === 1 && oldOn(w.page).length === n, `renamed/premise: the old set carries ${w.drawn.columns} + ${w.drawn.rows} labels and ${w.drawn.backdrops} backdrop under its old id`);
  const oldPieces = oldOn(w.page);
  // THE DRY RUN LISTS THEM, though the set's variants don't have their new names yet. Mutation: the count dropped on the
  // early return → `renamed/listed`.
  const listedFirst = previewLine((await previewUpdate({ ...w.api, root: fileRoot(w.api, w.page) } as unknown as UpdateHost, [{ def: 'flush-icon-button', plans: NEW }])).sets[0]!);
  ok(listedFirst.includes(`${n} old canvas labels or backdrops to hide`), `renamed/listed: the dry run says how many it will hide (${listedFirst.slice(0, 300)})`);
  const ran = await update(w);
  ok(w.set.name === 'flush-icon-button' && oldOn(w.page).length === 0 && furnitureOn(w.page).some((x) => tagOf(x).def === 'flush-icon-button'),
    `renamed/old gone: the set is flush-icon-button, its new furniture is drawn and none of the ${n} old pieces keeps its tag (${oldOn(w.page).map(textOf).join(', ') || 'none'})`);
  // HIDDEN, NEVER DESTROYED (Q-6971 B). Mutations: the piece removed instead → `renamed/hidden`; its tag left →
  // `renamed/old gone`; the result line dropped → `renamed/said`; counted as cleared → `renamed/said`.
  const tagData = (x: FNode): string => (x.getSharedPluginData as (a: string, b: string) => string)('prism3', 'furniture');
  ok(oldPieces.length === n && oldPieces.every((x) => w.page.children.includes(x) && x.visible === false && !tagData(x)),
    `renamed/hidden: all ${n} old pieces are still on the page, hidden and untagged (${oldPieces.filter((x) => w.page.children.includes(x)).length} there, ${oldPieces.filter((x) => x.visible === false).length} hidden)`);
  const said = applyVerdict(ran).lines.join(' | ');
  ok(said.includes(`${n} old canvas labels or backdrops hidden`) && !/canvas labels or backdrops cleared/.test(said), `renamed/said: the result says how many it hid (${said.slice(0, 300)})`);
  // A SECOND UPDATE finds nothing: no piece is found again, hidden again, or drawn a second time.
  const shown = (): number => furnitureOn(w.page).length, before = shown(), all = w.page.children.length;
  const again = applyVerdict(await update(w)).lines.join(' | ');
  ok(shown() === before && w.page.children.length === all && !/to hide|hidden/.test(again), `renamed/twice: a second update finds no old piece and draws nothing over one (${before} → ${shown()} drawn, ${all} → ${w.page.children.length} layers; ${again.slice(0, 200)})`);

  const e = await furnished();
  const old = oldOn(e.page);
  const columns = old.filter((x) => tagOf(x).kind === 'label' && Number(x.y) + Number(x.height) === Number(e.set.y) - 16);
  const edited = columns[0], moved = columns[1];
  ((edited.children as FNode[])[0] as Record<string, unknown>).characters = 'My note';
  moved.y = Number(moved.y) - 200;
  const rowLabel = old.find((x) => tagOf(x).kind === 'label' && !columns.includes(x))!;
  const copy = labelInstance('Left');
  ((copy.children as FNode[])[0] as Record<string, unknown>).characters = textOf(rowLabel);
  copy.setSharedPluginData!('prism3', 'furniture', (rowLabel.getSharedPluginData as (a: string, b: string) => string)('prism3', 'furniture'));
  copy.x = Number(e.set.x) + 2000; copy.y = rowLabel.y; e.page.appendChild(copy);
  await update(e);
  const left = oldOn(e.page);
  ok(left.includes(edited), `renamed/edited kept: a label somebody retyped stays ("${textOf(edited)}")`);
  ok(left.includes(moved), 'renamed/moved kept: a label somebody moved stays');
  ok(left.includes(copy) && left.length === 3, `renamed/copy kept: a copy set elsewhere stays, and nothing else under the old id does (${left.length}: ${left.map(textOf).join(', ')})`);

  // ONE CHANGE AT A TIME, counted by the dry run over the old set renamed: every piece is listed but the one somebody
  // changed, and a copy adds nothing to the list. EXPECTED is the premise's count, less one for a changed piece.
  // One changed label is the only one kept: #7014's rule finds where the outer columns end from another label with the
  // same words. Mutations, each naming its row: the set-id, `INSTANCE`,
  // layer-order, word, position, size, restyle or hidden test dropped, or a place taking two pieces.
  const n0 = n;
  const clearOf = (x: Awaited<ReturnType<typeof furnished>>): number => { x.set.name = 'flush-icon-button'; return furnitureDue(fakeTemplates() as never, x.set, furnitureLayout(oldPlans), 'flush-icon-button').hide ?? 0; };
  ok(clearOf(await furnished()) === n0, `renamed/due: an untouched old draw is listed whole (${n0})`);
  type Piece = Record<string, unknown> & FNode;
  const pieces = (x: Awaited<ReturnType<typeof furnished>>) => {
    const all = oldOn(x.page) as Piece[];
    const box = all.find((c) => tagOf(c).kind === 'backdrop')!;
    const column = all.find((c) => textOf(c) === 'Hover')!;
    const row = all.find((c) => textOf(c) === 'Medium')!;
    return { box, column, row };
  };
  const copyOf = (x: Awaited<ReturnType<typeof furnished>>, of: Piece, dy: number): void => {
    const c = (tagOf(of).kind === 'backdrop' ? backdropInstance() : labelInstance('Left')) as Piece;
    if (tagOf(of).kind !== 'backdrop') { (c.children as FNode[])[0]!.characters = textOf(of); c.layoutSizingVertical = 'FIXED'; }
    c.resize!(Number(of.width), Number(of.height));
    c.x = of.x; c.y = Number(of.y) + dy;
    c.setSharedPluginData!('prism3', 'furniture', (of.getSharedPluginData as (a: string, b: string) => string)('prism3', 'furniture'));
    x.page.insertChild(x.page.children.indexOf(of) + 1, c);
  };
  const retype = (c: Piece, to: string): void => { (c.children as FNode[])[0]!.characters = to; };
  const labelsOf = (x: Awaited<ReturnType<typeof furnished>>): Piece[] => (oldOn(x.page) as Piece[]).filter((c) => tagOf(c).kind === 'label');
  /** The `_Label` variant a piece reads as, as Figma lists an instance's properties. */
  const variant = (c: Piece, side: 'Top' | 'Left'): void => { Object.defineProperty(c, 'componentProperties', { configurable: true, get: () => ({ Text: { type: 'VARIANT', value: side }, surface: { type: 'VARIANT', value: 'default' } }) }); };
  const CASES: [string, number, (x: Awaited<ReturnType<typeof furnished>>) => void][] = [
    ['the backdrop moved down', 1, (x) => { pieces(x).box.y = Number(pieces(x).box.y) + 2000; }],
    ['the backdrop moved up', 1, (x) => { pieces(x).box.y = Number(pieces(x).box.y) - 900; }],
    ['the backdrop resized', 1, (x) => { pieces(x).box.resize!(900, 700); }],
    ['the backdrop brought above the set', 1, (x) => { const b = pieces(x).box; x.page.appendChild(b); }],
    ['a copy of the backdrop set below', 0, (x) => copyOf(x, pieces(x).box, 2000)],
    ['a copy of the backdrop left on top of it', 0, (x) => copyOf(x, pieces(x).box, 0)],
    ['a column label retyped to another value', 1, (x) => retype(pieces(x).column, 'Rest')],
    ['a row label retyped to another value', 1, (x) => retype(pieces(x).row, 'Small')],
    ['a row label slid down its column', 1, (x) => { const r = pieces(x).row; r.y = Number(r.y) + 30; }],
    ['a copy of a row label below the set', 0, (x) => copyOf(x, pieces(x).row, 2000)],
    ['a copy of a row label left on top of it', 0, (x) => copyOf(x, pieces(x).row, 0)],
    ['a label tagged for another set', 1, (x) => { const r = pieces(x).row; r.setSharedPluginData!('prism3', 'furniture', JSON.stringify({ ...tagOf(r), set: 'N:other' })); }],
    ['a detached label', 1, (x) => { (pieces(x).row as Record<string, unknown>).type = 'FRAME'; }],
    ['a column label slid along its row', 1, (x) => { const c = pieces(x).column; c.x = Number(c.x) + 40; }],
    ['a row label moved sideways', 1, (x) => { const r = pieces(x).row; r.x = Number(r.x) - 40; }],
    ['a row label made taller', 1, (x) => { const r = pieces(x).row; r.layoutSizingVertical = 'FIXED'; r.resize!(Number(r.width), 120); r.y = Number(r.y) - (120 - 20) / 2; }],
    ['a row label widened', 1, (x) => { const r = pieces(x).row; const end = Number(r.x) + Number(r.width); r.layoutSizingHorizontal = 'FIXED'; r.resize!(200, Number(r.height)); r.x = end - 200; }],
    ['a column label widened', 1, (x) => { const c = pieces(x).column; const mid = Number(c.x) + Number(c.width) / 2; c.layoutSizingHorizontal = 'FIXED'; c.resize!(300, Number(c.height)); c.x = mid - 150; }],
    ['a column label made taller', 1, (x) => { const c = pieces(x).column; const end = Number(c.y) + Number(c.height); c.layoutSizingVertical = 'FIXED'; c.resize!(Number(c.width), 120); c.y = end - 120; }],
    ['a column label widened a little', 1, (x) => { const c = pieces(x).column; const mid = Number(c.x) + Number(c.width) / 2; c.layoutSizingHorizontal = 'FIXED'; c.resize!(80, Number(c.height)); c.x = mid - 40; }],
    ['a label switched to another variant', 1, (x) => variant(pieces(x).row, 'Top')],
    ['a label on the variant it was drawn with', 0, (x) => variant(pieces(x).row, 'Left')],
    ['a field Figma lists on every label', 0, (x) => { for (const c of labelsOf(x)) c.overrides = [{ id: 'l', overriddenFields: ['somethingFigmaLists'] }]; }],
    ['every label renamed at once', 22, (x) => { for (const c of labelsOf(x)) c.overrides = [{ id: 'l', overriddenFields: ['name'] }]; }],
    ['every label locked at once', 22, (x) => { for (const c of labelsOf(x)) c.locked = true; }],
    ['a restyled label', 1, (x) => { (pieces(x).row as Record<string, unknown>).overrides = [{ id: 't', overriddenFields: ['fills'] }]; }],
    ['a hidden label', 1, (x) => { (pieces(x).row as Record<string, unknown>).visible = false; }],
  ];
  for (const [name, kept, change] of CASES) {
    const x = await furnished();
    change(x);
    const got = clearOf(x);
    ok(got === n0 - kept, `renamed/kept, ${name}: ${n0 - kept} listed to hide (${got})`);
  }
  // THE VARIANTS CHANGED SIZE (#6984 review), as a theme does: in place, so the labels around them no longer fit. The check
  // reads the old sizes back off the places, and the update, which lays the set again, takes what the check read.
  // Mutations: `asLaid` not tried → `renamed/grown`; the ids not handed to the draw → `renamed/grown gone`.
  const grow = (x: Awaited<ReturnType<typeof furnished>>, dw: number, dh: number): void => {
    for (const m of x.set.children as FNode[]) {
      // The shim works a member's size out and ignores a resize, so the grown size is held here until something sets it.
      let w = Number(m.width) + dw, h = Number(m.height) + dh;
      Object.defineProperty(m, 'width', { configurable: true, get: () => w });
      Object.defineProperty(m, 'height', { configurable: true, get: () => h });
      for (const k of ['resize', 'resizeWithoutConstraints']) if (typeof (m as Record<string, unknown>)[k] === 'function') (m as Record<string, unknown>)[k] = (a: number, b: number) => { w = a; h = b; };
    }
    ok(Number((x.set.children as FNode[])[0]!.height) === 20 + dh && Number((x.set.children as FNode[])[0]!.width) === 20 + dw, `renamed/grown premise: the members read ${dw}×${dh} larger`);
  };
  for (const [dw, dh] of [[0, 2], [0, 4], [2, 0], [4, 4]] as const) {
    const x = await furnished();
    grow(x, dw, dh);
    const got = clearOf(x);
    ok(got === n0, `renamed/grown by ${dw}×${dh}: every old piece is still listed (${got} of ${n0})`);
  }
  {
    const x = await furnished();
    grow(x, 4, 4);
    await update(x);
    ok(oldOn(x.page).length === 0, `renamed/grown gone: the update takes all ${n0}, though it lays the set again (${oldOn(x.page).map(textOf).join(', ') || 'none left'})`);
  }

  // DRAWN AFTER #7009, then renamed: the pieces carry a record, and the same rule reads it.
  {
    const x = await furnished(true);
    const old = oldOn(x.page);
    await update(x);
    ok(old.length === n0 && old.every((o) => x.page.children.includes(o) && o.visible === false), `renamed/recorded: with a record on each, all ${n0} are hidden too (${old.filter((o) => o.visible === false).length})`);
  }

  // AN EARLIER UPDATE COMBINED THE SETS AND LEFT THE OLD PIECES: the set is laid again, and its old members are those
  // holding one value of the axis it gained. Mutation: the packed grids not tried → `renamed/left over`.
  {
    const x = await furnished();
    const old = oldOn(x.page);
    // The update as a build before this one ran it: the members written and combined, the old furniture untouched.
    const root = fileRoot(x.api, x.page), host = { ...x.api, root } as unknown as UpdateHost, targets = [{ def: 'flush-icon-button', plans: NEW }];
    await applyUpdate(host as never, x.api as never, targets, previewHashOf(await previewUpdate(host, targets)), {});
    const due = furnitureDue(fakeTemplates() as never, x.set, furnitureLayout(NEW), 'flush-icon-button');
    const out = await drawFurniture(fakeTemplates(), x.set, furnitureLayout(NEW), 'flush-icon-button');
    ok(x.set.name === 'flush-icon-button' && due.hide === n0 && out.hidden === n0 && old.every((o) => o.visible === false), `renamed/left over: a set combined before still has its ${n0} old pieces read and hidden (${due.hide ?? 0} listed, ${out.hidden ?? 0} hidden)`);
  }

  // NEVER DESTROYED, WHEREVER SOMEBODY PUT THEM (#6984 review). The file's search here looks inside containers, as Figma's
  // does. Mutation: an earlier name's piece removed for being elsewhere → `renamed/grouped` or `renamed/section`.
  type Box = FNode & { children: FNode[] };
  const deep = (nodes: readonly FNode[]): FNode[] => nodes.flatMap((c) => [c, ...deep(((c as Box).children ?? []).filter((k) => k.type !== 'TEXT'))]);
  const inside = (x: Awaited<ReturnType<typeof furnished>>) => {
    const flat = fileRoot(x.api, x.page);
    return { ...flat, findAllWithCriteria: (c: { types: string[]; sharedPluginData?: unknown }) => (c.sharedPluginData
      ? deep(x.page.children).filter((k) => c.types.includes(String(k.type)) && !!(k.getSharedPluginData as ((a: string, b: string) => string) | undefined)?.('prism3', 'furniture'))
      : flat.findAllWithCriteria(c)) };
  };
  const container = (x: Awaited<ReturnType<typeof furnished>>, type: string): Box => {
    const box = makePage(`a ${type}`) as unknown as Box;
    Object.assign(box as Record<string, unknown>, { type, id: `${type}:1`, x: 0, y: 0 });
    x.page.appendChild(box);
    return box;
  };
  const updateDeep = async (x: Awaited<ReturnType<typeof furnished>>) => {
    const root = inside(x);
    const fApi: FurnitureApi = { root: root as unknown as FurnitureApi['root'], loadFontAsync: async () => {} };
    const host = { ...x.api, root } as unknown as UpdateHost;
    const targets = [{ def: 'flush-icon-button', plans: NEW }];
    return applyUpdate(host as never, x.api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish: (def, _set, _file, ours) => furnishUpdate(fApi, { outcomes: [{ def }] }, targets, undefined, ours) });
  };
  const stands = (old: readonly FNode[]): number => old.filter((o) => !(o as Record<string, unknown>).removed).length;
  {
    const x = await furnished();
    const old = oldOn(x.page), group = container(x, 'GROUP');
    for (const o of old) group.appendChild(o);
    await updateDeep(x);
    ok(deep(x.page.children).filter((c) => old.includes(c)).length === n0 && stands(old) === n0, `renamed/grouped: old captions somebody grouped are all still there (${stands(old)} of ${n0})`);
  }
  {
    // The set moved into a section, its captions left behind, then the draw.
    const x = await furnished();
    const old = oldOn(x.page), section = container(x, 'SECTION');
    x.set.name = 'flush-icon-button';
    section.appendChild(x.set);
    const out = await drawFurniture({ root: inside(x) as unknown as FurnitureApi['root'], loadFontAsync: async () => {} }, x.set, furnitureLayout(oldPlans), 'flush-icon-button');
    ok(stands(old) === n0 && out.hidden === n0 && old.every((o) => o.visible === false && x.page.children.includes(o)), `renamed/section: the set moved away, its old captions are hidden where they were left, none removed (${stands(old)} there, ${out.hidden ?? 0} hidden)`);
  }

  // WHAT THE RUN SAYS. Mutations: the hide count said only with nothing to draw → `renamed/beside a draw`; `hide` left out
  // of what makes a run more than usage sheets → `renamed/headline`.
  const beside = furnitureParts({ labels: 3, backdrops: 0, clear: 0, hide: 2 }, 'to draw', 'to clear').join(', ');
  ok(beside === '3 canvas labels to draw, 2 old canvas labels or backdrops to hide', `renamed/beside a draw: what is hidden is said beside what is drawn (${beside})`);
  const headline = (furniture: Record<string, number>): string => applyVerdictOf({ outcomes: [{ def: 'button', set: 'button', updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: 'keep', identity: [], content: [], misses: [], furniture }], off: [], missing: [], refused: [], carried: [], identity: [], content: [], misses: [], rode: [] } as never).headline;
  const sheets = headline({ labels: 0, backdrops: 0, clear: 0, panels: 1 }), withHidden = headline({ labels: 0, backdrops: 0, clear: 0, panels: 1, hide: 2 });
  ok(sheets === '✓ usage drawn for 1 component' && withHidden !== sheets, `renamed/headline: a run that also hid pieces is not said as usage sheets alone (${sheets} · ${withHidden})`);
}

/* ── prune: stale furniture goes, live furniture stays ──────────────────────────────────────────────────── */
section('moved — a set moved to another page or into a frame takes its furniture with it on the next draw (#2485)');
{
  // Button built and furnished on `↳ A`, then moved by a designer: first to `↳ B`, then into a frame on `↳ B`. Each
  // redraw is the build's and the Update's (`furnishSet` → `drawFurniture`). The host's search for tagged instances
  // is file-wide and deep, as Figma's is: it reads both pages and the frame. Beside the set on `↳ A` sit three nodes
  // that must stay: another Button set's label (same def, another set id), Tag's label, and an untagged label.
  // Mutations: the moved set's clear dropped from `drawFurniture` → `moved/to another page`, `moved/into a frame`;
  // the clear matching by def instead of set id → `moved/others stay`.
  const { plans, page: a, set } = await buildOnPage('button');
  const b = makePage('↳ B');
  // Its own closures, not a spread of a page's: a spread copies `appendChild`, which parents the child to the page it
  // was made for, so the set would land on a third page and the frame case would go untested (#2485 review).
  const frame = makePage('frame') as ReturnType<typeof makePage> & { type: string };
  frame.type = 'FRAME';
  const tagged = (p: { children: FNode[] }) => p.children.filter((c) => (c.getSharedPluginData as ((x: string, y: string) => string) | undefined)?.('prism3', 'furniture'));
  const api = fakeTemplates();
  const templates = api.root.findAllWithCriteria;
  api.root.findAllWithCriteria = (c) => (c.sharedPluginData ? [...tagged(a), ...tagged(b), ...tagged(frame)] : templates(c));
  const first = await drawFurniture(api, set, furnitureLayout(plans), 'button');
  const n = first.columns + first.rows + first.backdrops;
  const stray = (def: string, setId: string) => {
    const x = labelInstance('Top');
    a.appendChild(x);
    if (setId) (x.setSharedPluginData as (p: string, q: string, r: string) => void)('prism3', 'furniture', JSON.stringify({ v: 1, def, set: setId, kind: 'label' }));
    return x;
  };
  const others = [stray('button', 'S:another-button'), stray('tag', 'S:tag'), stray('', '')];
  const ofSet = (p: { children: FNode[] }) => tagged(p).filter((f) => tagOf(f).set === String(set.id));
  ok(n > 0 && first.backdrops === 1 && ofSet(a).length === n, `moved/drawn: Button furnished on ↳ A, ${n} instances with its one backdrop (${ofSet(a).length})`);

  b.appendChild(set);
  const toB = await drawFurniture(api, set, furnitureLayout(plans), 'button');
  ok(ofSet(a).length === 0 && ofSet(b).length === n && toB.cleared === n,
    `moved/to another page: nothing of the set left on ↳ A, its ${n} instances on ↳ B, ${n} cleared (↳ A ${ofSet(a).length}, ↳ B ${ofSet(b).length}, cleared ${toB.cleared})`);
  ok(others.every((o) => a.children.includes(o) && !o.removed),
    `moved/others stay: another Button set's label, Tag's label and an untagged label stay on ↳ A (${others.filter((o) => a.children.includes(o)).length} of 3)`);

  frame.appendChild(set);
  b.appendChild(frame as unknown as FNode);
  const toFrame = await drawFurniture(api, set, furnitureLayout(plans), 'button');
  ok(set.parent === (frame as unknown) && ofSet(b).length === 0 && ofSet(frame).length === n && toFrame.cleared === n,
    `moved/into a frame: the set sits in the frame, nothing of it left on ↳ B, its ${n} instances in the frame beside it, ${n} cleared (in the frame: ${set.parent === (frame as unknown)}; ↳ B ${ofSet(b).length}, frame ${ofSet(frame).length}, cleared ${toFrame.cleared})`);
}

section('prune — furniture whose set is gone');
{
  const page = makePage();
  const make = (def: string, set: string) => {
    const n = labelInstance('Top');
    page.appendChild(n);
    (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'furniture', JSON.stringify({ v: 1, def, set, kind: 'label' }));
    return n;
  };
  const live = make('button', 'S:live');
  const gone = make('button', 'S:gone');
  const unpiloted = make('icon', 'S:live2');
  const untagged = labelInstance('Top');
  page.appendChild(untagged);
  // The live sets sit on this same page: `setParent` answers a live set's parent id, null for a set not in the file.
  const n = pruneFurniture(page.children, (id) => (id === 'S:live' || id === 'S:live2' ? page.id : null));
  ok(n === 2 && page.children.includes(live) && !page.children.includes(gone) && !page.children.includes(unpiloted) && page.children.includes(untagged),
    `prune/stale: the label of a deleted set and one for a def with no furniture (Icon, single components) go; a live set's label and an untagged node stay (${n})`);
}

// #2485 (Q294 A): furniture whose set is alive but on ANOTHER parent is stale too. A designer moved the set; the next
// Build or Update of it clears the old copy (`clearMovedFurniture`), and prune now does as well, for a moved set nobody
// rebuilds. Still tag-only: an untagged node on the old page stays, and the moved set's copy beside it stays.
// Mutation: `staleFurniture` back to "set alive" only → `prune/moved`.
section('prune — furniture a moved set left on its old page (#2485)');
{
  const a = makePage('↳ A');
  const b = makePage('↳ B');
  const make = (on: ReturnType<typeof makePage>, def: string, set: string) => {
    const n = labelInstance('Top');
    on.appendChild(n);
    (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'furniture', JSON.stringify({ v: 1, def, set, kind: 'label' }));
    return n;
  };
  const leftBehind = make(a, 'button', 'S:moved');
  const besideIt = make(b, 'button', 'S:moved');
  const stayed = make(a, 'button', 'S:stayed');
  const untagged = labelInstance('Top');
  a.appendChild(untagged);
  const home: Record<string, string> = { 'S:moved': b.id, 'S:stayed': a.id };
  const n = pruneFurniture([...a.children, ...b.children], (id) => home[id] ?? null);
  ok(n === 1 && !a.children.includes(leftBehind) && b.children.includes(besideIt) && a.children.includes(stayed) && a.children.includes(untagged),
    `prune/moved: the label a moved set left on ↳ A goes; its copy beside it on ↳ B, a set's label still beside its set, and an untagged node stay (${n} removed; left behind ${a.children.includes(leftBehind) ? 'kept' : 'gone'}, beside ${b.children.includes(besideIt) ? 'kept' : 'gone'}, stayed ${a.children.includes(stayed) ? 'kept' : 'gone'}, untagged ${a.children.includes(untagged) ? 'kept' : 'gone'})`);
  ok(furniturePruneText(1, false) === '1 canvas label or backdrop belongs to a set that was deleted or moved. Deleting it touches no component.'
    && furniturePruneText(3, false) === '3 canvas labels or backdrops belong to a set that was deleted or moved. Deleting them touches no component.'
    && furniturePruneText(3, true) === 'Removed 3 canvas labels or backdrops left from a set that was deleted or moved.'
    && furniturePruneText(0, true) === '',
    `prune/moved copy: one sentence family for both causes, as Q294 A wrote it (${JSON.stringify([furniturePruneText(1, false), furniturePruneText(3, true)])})`);
}

/* ── templates: `_Label` and `_inverse-backdrop` as file setup builds them ──────────────────────────────── */
section('templates — the three file components, against the Q171 spec and #2609');
{
  type Rec = Record<string, unknown> & { children: Rec[]; kind: string };
  const made = (kind: string): Rec => {
    const n = { kind, type: kind, children: [] as Rec[] } as Rec;
    n.resize = (w: number, h: number) => { n.width = w; n.height = h; };
    n.appendChild = (c: Rec) => { n.children.push(c); };
    return n;
  };
  const page = { children: [] as Rec[], appendChild(c: Rec) { page.children.push(c); }, findOne: (p: (n: unknown) => boolean) => page.children.find(p) ?? null };
  page.appendChild({ ...made('COMPONENT_SET'), name: '_section-header', x: 0, width: 2600 } as Rec);
  const bindings: { field: string; id: string }[] = [];
  const api = {
    createComponent: () => made('COMPONENT'),
    createText: () => made('TEXT'),
    createFrame: () => made('FRAME'),
    loadFontAsync: async () => {},
    combineAsVariants: (nodes: Rec[]) => {
      const set = made('COMPONENT_SET');
      set.children = [...nodes];
      set.props = [] as unknown[];
      set.addComponentProperty = (name: string, type: string, def: unknown) => { (set.props as unknown[]).push({ name, type, def }); return `${name}#1`; };
      page.children.push(set);
      return set;
    },
    variables: {
      getLocalVariablesAsync: async () => [{ id: 'V:9', name: 'zz/color/inverse/background/primary' }, { id: 'V:8', name: 'zz/color/background/primary' }, { id: 'V:7', name: 'zz/color/scrim/default' }],
      setBoundVariableForPaint: (p: object, field: string, v: { id: string }) => { bindings.push({ field, id: v.id }); return { ...p, boundVariables: { [field]: { type: 'VARIABLE_ALIAS', id: v.id } } }; },
    },
  } as unknown as TemplatesApi;
  const r = await ensureFurnitureTemplates(api, page);
  ok(JSON.stringify(r.built) === JSON.stringify(['_Label', '_inverse-backdrop']) && r.present.length === 0,
    `templates/built: a page holding only _section-header gets both, and no _scrim-backdrop, which Scrim replaced (#5436) (${JSON.stringify(r)})`);
  const set = page.children.find((n) => n.name === '_Label')!;
  ok(JSON.stringify(set.children.map((c) => c.name)) === JSON.stringify([
    'Text=Top, surface=default', 'Text=Top, surface=inverse', 'Text=Left, surface=default', 'Text=Left, surface=inverse',
    'Text=Right, surface=default', 'Text=Right, surface=inverse', 'Text=Bottom, surface=default', 'Text=Bottom, surface=inverse',
  ]), `templates/variants: Text = Top | Left | Right | Bottom × surface = default | inverse, Top first (${JSON.stringify(set.children.map((c) => c.name))})`);
  ok(JSON.stringify(set.props) === JSON.stringify([{ name: 'Show bracket', type: 'BOOLEAN', def: true }]) && set.children.every((m) => JSON.stringify((m.children.find((c) => c.name === 'bracket') as Rec).componentPropertyReferences) === JSON.stringify({ visible: 'Show bracket#1' })),
    'templates/bracket boolean: "Show bracket", default on, drives every bracket\'s visibility');
  const hex = (n: Rec, key: 'fills' | 'strokes') => { const c = (n[key] as { color: { r: number; g: number; b: number } }[])[0].color; return '#' + [c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('').toUpperCase(); };
  const top = set.children[0], topInv = set.children[1], left = set.children[2], right = set.children[4], bottom = set.children[6];
  const part = (m: Rec, name: string) => m.children.find((c) => c.name === name) as Rec;
  ok(top.layoutMode === 'VERTICAL' && top.counterAxisAlignItems === 'CENTER' && top.itemSpacing === 8 && top.clipsContent === true && top.primaryAxisSizingMode === 'AUTO' && top.counterAxisSizingMode === 'AUTO',
    'templates/root: VERTICAL, center-aligned, hug, gap 8, clips');
  const tt = part(top, 'text');
  ok(JSON.stringify(tt.fontName) === JSON.stringify({ family: 'Inter', style: 'Medium' }) && tt.fontSize === 12 && tt.characters === 'Label' && hex(tt, 'fills') === '#9747FF',
    'templates/text: Inter Medium 12, "Label", #9747FF');
  const tb = part(top, 'bracket');
  ok(tb.height === 14 && tb.layoutAlign === 'STRETCH' && tb.topLeftRadius === 5 && tb.topRightRadius === 5 && tb.bottomLeftRadius === 0
    && tb.strokeTopWeight === 1 && tb.strokeLeftWeight === 1 && tb.strokeRightWeight === 1 && tb.strokeBottomWeight === 0 && tb.clipsContent === true && hex(tb, 'strokes') === '#9747FF',
    'templates/top bracket: fill width, 14 high, top corners 5, 1px stroke top/start/end, clips');
  ok(top.children.map((c) => c.name).join() === 'text,bracket' && bottom.children.map((c) => c.name).join() === 'bracket,text' && right.children.map((c) => c.name).join() === 'bracket,text',
    'templates/order: text then bracket on Top and Left; bracket then text on Right and Bottom');
  const lb = part(left, 'bracket');
  ok(left.layoutMode === 'HORIZONTAL' && lb.width === 14 && lb.layoutAlign === 'STRETCH' && lb.topLeftRadius === 5 && lb.bottomLeftRadius === 5 && lb.topRightRadius === 0
    && lb.strokeTopWeight === 1 && lb.strokeBottomWeight === 1 && lb.strokeLeftWeight === 1 && lb.strokeRightWeight === 0,
    'templates/left bracket: HORIZONTAL root; 14 wide, fills the height, corners topStart/bottomStart 5, stroke top/bottom/start');
  ok(right.layoutMode === 'HORIZONTAL' && right.primaryAxisAlignItems === 'MAX' && part(right, 'bracket').rotation === 180 && part(bottom, 'text').characters === 'Enabled' && bottom.primaryAxisAlignItems === 'MAX',
    'templates/right and bottom: end-aligned, Right\'s bracket rotated 180°, Bottom\'s sample text "Enabled"');
  ok(hex(part(topInv, 'text'), 'fills') === '#E0C7FF' && hex(part(topInv, 'bracket'), 'strokes') === '#E0C7FF', 'templates/inverse: text and stroke #E0C7FF');
  const bd = page.children.find((n) => n.name === '_inverse-backdrop')!;
  const fill = (bd.fills as { boundVariables?: { color?: { id: string } } }[])[0];
  ok(bd.type === 'COMPONENT' && fill.boundVariables?.color?.id === 'V:9' && r.backdropBinding === 'bound' && bd.cornerRadius === 8,
    `templates/backdrop: a component, its fill bound to color/inverse/background/primary, radius 8 (${JSON.stringify(fill.boundVariables)}, ${r.backdropBinding})`);
  ok(Number(set.x) === 2760 && Number(bd.x) > Number(set.x), `templates/placed: right of what the page held, 160 clear (${set.x}, ${bd.x})`);
  // THE SCRIM TEMPLATE IS RETIRED (#5436): Set up file builds no `_scrim-backdrop`, and nothing on the page is named so.
  ok(!page.children.some((n) => n.name === '_scrim-backdrop') && !('scrimBinding' in r),
    `templates/no scrim: Set up file builds no _scrim-backdrop and reports no scrim binding (${JSON.stringify(page.children.map((n) => n.name))})`);
  const again = await ensureFurnitureTemplates(api, page);
  ok(again.built.length === 0 && JSON.stringify(again.present) === JSON.stringify(['_Label', '_inverse-backdrop']), `templates/idempotent: a second run builds nothing (${JSON.stringify(again)})`);
}

/* ── five people's edits, one update ───────────────────────────────────────────────────────────────────── */
// Search field without its large size, furnished. On one file somebody retyped a label beside it (#7009), and on a variant each: colored its icon,
// a combined shape (#5636); chose another clear icon where the update moves the one it starts on (#6953); turned off the label's exposed properties (#7025); and turned off "Strokes included
// in layout" on the field (#6921). One update then writes every variant and redraws the labels. #6825 changes a component's description and
// protects no edit. What was set is typed here and read off the nodes. Mutation: any one of the five fixes undone → its own line.
section('together — an edit each of six fixes protects, in one file (#7009, #5636, #6953, #7025, #6921, #7100)');
{
  type Any = any;
  const solid = (r: number): unknown[] => [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r, g: 0, b: 0 } }];
  const MINE = 'icon/mine', WAS = 'icon/clear-old', small = (p: AnatomyPlan): boolean => !planComponentName(p).includes('size=large');
  const { page, api, set } = await buildOnPage('search-field', small, { vars: ['space/999'], comps: [MINE, WAS], host: (pg) => ({ wrapNode: figmaInstances(pg), combinedShapes: (name: string) => (name.startsWith('icon/') ? solid(0) : undefined) }) });
  const next = plansOf('search-field').map((p) => { const q = JSON.parse(JSON.stringify(p)) as Any; q.root.bound.itemSpacing = 'space/999'; return q as AnatomyPlan; });
  const root = fileRoot(api, page), host = { ...api, root } as Any, targets = [{ def: 'search-field', plans: next }], fApi = { root, loadFontAsync: async () => {} } as Any;
  await drawFurniture(fApi, set, furnitureLayout(plansOf('search-field').filter(small)), 'search-field');
  const part = (m: Any, name: string): Any => (m.children ?? []).map((c: Any) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : part(c, name))).find(Boolean);
  const [iconed, chosen, exposed] = (set.children as Any[]).filter((m) => /status=default, size=medium/.test(m.name)), stroked = (set.children as Any[]).find((m) => /status=default, size=small, state=rest/.test(m.name)), union = (m: Any): Any => part(m, 'leadingVisual').findAll((x: Any) => x.type === 'BOOLEAN_OPERATION')[0];
  const label = furnitureOn(page).find((n) => tagOf(n).kind === 'label')!, spacing = (m: Any): unknown => m.boundVariables?.itemSpacing?.id;
  // The clear icon was another one when the set was built, so the update has its default to move, and Figma switches every layer the property
  // drives with it (`follow`, as `test-icon-switch.ts` reads it).
  const icons = (root.findAllWithCriteria({ types: ['COMPONENT'] }) as Any[]), clear = Object.keys((set as Any).componentPropertyDefinitions).find((k) => k.startsWith('↳ swap trailing icon'))!, real = (set as Any).editComponentProperty;
  Object.defineProperty(set, 'editComponentProperty', { configurable: true, value: (k: string, e: Any) => {
    const out = real.call(set, k, e), to = k === clear && icons.find((c) => c.id === e.defaultValue);
    if (to) for (const m of set.children as Any[]) part(m, 'trailingVisual').swapComponent(to);
    return out;
  } });
  (set as Any).editComponentProperty(clear, { defaultValue: icons.find((c) => c.name === WAS).id });
  for (const m of set.children as Any[]) await writeBaseline(m);
  ok(part(exposed, 'label').isExposedInstance === true && part(stroked, 'control').strokesIncludedInLayout === true, 'together/premise: the label is exposed and the field counts its border, before anybody turns them off');
  (label.children as FNode[])[0].characters = 'My note';
  union(iconed).fills = solid(1);
  part(chosen, 'trailingVisual').swapComponent(icons.find((c) => c.name === MINE));
  part(exposed, 'label').isExposedInstance = false;
  part(stroked, 'control').strokesIncludedInLayout = false;
  const edits: [string, () => unknown, unknown][] = [
    ['a retyped label beside the set (#7009)', () => [!label.removed && page.children.includes(label), textOf(label)].join(), 'true,My note'],
    ['a color on an icon drawn as a combined shape (#5636)', () => union(iconed).fills[0].color.r, 1],
    ['an icon somebody chose (#6953)', () => part(chosen, 'trailingVisual').mainComponent.name, MINE],
    ['exposed properties turned off (#7025)', () => part(exposed, 'label').isExposedInstance, false],
    ['strokes left out of the layout (#6921)', () => part(stroked, 'control').strokesIncludedInLayout, false],
  ];
  const update = async () => applyUpdate(host, api as never, targets, previewHashOf(await previewUpdate(host, targets)), { furnish: async (def: string, _s: unknown, _f: unknown, ours?: ReadonlySet<string>) => furnishUpdate(fApi, { outcomes: [{ def }] }, targets, undefined, ours) });
  const pre = (await previewUpdate(host, targets)).sets[0], named = [...new Set(pre.handEdits.map((h) => h.member))].sort();
  ok(named.join('; ') === [iconed, chosen, exposed, stroked].map((m) => String(m.name)).sort().join('; '), `together/named: the check names the four variants, and no other (${JSON.stringify(pre.handEdits.map((h) => `${h.member}: ${h.path}`))})`);
  {
    // #7098: and while a sixth variant has no record, the set waits, with all five as they were.
    const bare = (set.children as Any[]).find((m) => /status=error, size=small, state=rest/.test(m.name)), rec = bare.getSharedPluginData('prism3', BASELINE_KEY), before = spacing(bare);
    bare.setSharedPluginData('prism3', BASELINE_KEY, '');
    const o = (await update()).outcomes[0];
    ok(o.waits === true && String(o.refused).includes(bare.name) && spacing(bare) === before && edits.every(([, read, want]) => read() === want), `together/a variant with no record (#7098): the set waits, names it, and every edit beside it is as it was (${String(o.refused).slice(0, 90)})`);
    bare.setSharedPluginData('prism3', BASELINE_KEY, rec);
  }
  for (const turn of ['one update', 'a second']) {
    const res = await update();
    for (const [what, read, want] of edits) ok(!res.refusedAll && read() === want, `together/${what}: is still there after ${turn} (${String(read())}; ${res.refusedAll ?? 'applied'})`);
  }
  ok((set.children as Any[]).length === next.length && (set.children as Any[]).every((m) => spacing(m) === 'V:space/999'), `together/written: and every variant, those four included, took the update (${(set.children as Any[]).filter((m) => spacing(m) !== 'V:space/999').length} of ${next.length} didn't)`);
  // #7100: then a version that drops the message, on a variant where somebody put a note on it, and on one of the others.
  const noted = (set.children as Any[]).find((m) => /status=default, size=small, state=hover/.test(m.name)), msg = part(noted, 'message'), plain = (set.children as Any[]).find((m) => /status=error, size=small, state=hover/.test(m.name));
  msg.annotations = [{ label: 'Ask first' }];
  const fewer = next.map((p) => { const q = JSON.parse(JSON.stringify(p)) as Any; q.root.children = q.root.children.filter((c: Any) => c.name !== 'message'); return q as AnatomyPlan; }), last = [{ def: 'search-field', plans: fewer }];
  const check = await previewUpdate(host, last), held = [...new Set(check.sets[0].handEdits.map((h) => h.member))].sort(), drop = await applyUpdate(host, api as never, last, previewHashOf(check), {});
  ok(!drop.refusedAll && !msg.removed && part(noted, 'message') === msg && msg.annotations[0].label === 'Ask first' && held.join('; ') === [iconed, chosen, exposed, stroked, noted].map((m) => String(m.name)).sort().join('; ') && part(plain, 'message') === undefined,
    `together/a note on a layer a version drops (#7100): the layer stays with it, the check names that variant beside the four, and an unmarked variant loses its message (${JSON.stringify(held)}; ${drop.refusedAll ?? 'applied'})`);
  for (const [what, read, want] of edits) ok(read() === want, `together/${what}: is still there after the version that drops a layer (${String(read())})`);
}

console.log(`${failed ? `\n❌ ${failed} failed` : '\n✅ canvas furniture: all checks passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
