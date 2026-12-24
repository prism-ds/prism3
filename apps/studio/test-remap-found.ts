/**
 * What Remap says a scan found (#5563): the counts of the found list, and the words around them.
 *
 *   npx tsx apps/studio/test-remap-found.ts
 *
 * INDEPENDENCE (docs/34). The scan is written by hand, small enough to count on paper, and every expected number is typed
 * here. The scan's own suite (`apps/plugin/test-layer-scan.ts`) holds that a real one has this shape.
 *
 * Mutations this fails by name (`state/remap.ts`): `toMatch` summed value by value → `layers/…`; an instance's layers let in
 * → `left out/…`; one value counted once per use → `values/…`; `own` ignored → `values/this brand …`;
 * the share only rounded → `share/…`; FINAL layers let in → `left out/a FINAL page …`; `libraries` blind to the ticks → `values/another
 * library's are counted …`.
 */
import { REMAP_COPY, foundIn, matchRows, type Include, type FoundKey, leftOutLine, nothingLine, readingLine, unreadLine, type Found, type LayerScan } from './src/state/remap';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
type Row = LayerScan['values'][number];
const row = (category: Row['category'], use: Row['use'], value: Row['value'], binding: Row['binding'], layers: number[]): Row =>
  ({ category, use, value, binding, layers: layers.length, refs: layers.map((layer) => ({ layer, fields: ['x'] })) });
const raw = { kind: 'raw' } as const;
const variable = (id: string, remote: boolean) => ({ kind: 'variable', id, name: id, collection: 'c', remote }) as const;

// Seven layers: 0 to 2 are plain, then one in an instance, one hidden, one locked, one in an Original copy.
const scan: LayerScan = {
  scope: { from: 'selection', ids: ['f'] }, partial: false,
  coverage: { pages: 1, pagesRead: 1, layers: 7, open: 3, marks: { instance: 1, hidden: 1, locked: 1, original: 1, final: 0 } },
  unreadable: ['z'], unreadPages: [],
  places: [{ page: 'p', modes: {}, marks: [] }, { page: 'p', modes: {}, marks: ['instance'] }, { page: 'p', modes: {}, marks: ['hidden'] }, { page: 'p', modes: {}, marks: ['locked'] }, { page: 'p', modes: {}, marks: ['original'] }],
  layers: [0, 0, 0, 1, 2, 3, 4].map((place, i) => ({ id: `n${i}`, place })),
  values: [
    row('color', 'text', '#111111', raw, [0, 1, 3, 4, 5, 6]),
    row('color', 'frame', '#111111', variable('old', true), [0]),
    row('color', 'frame', '#ffffff', variable('mine', false), [1, 2]),
    row('space', 'padding', 16, raw, [0, 1, 2]),
    row('space', 'gap', 8, raw, [0, 1]),
    row('stroke-width', 'stroke', 1, raw, [0]),
    row('paint', 'shape', 'IMAGE', raw, [2, 3]),
  ],
};
const own = new Set(['mine']);
/** Found, over the rows of the same scan, as the page asks for it. No brand is named, so every row is one value in one group. */
const F = (sc: LayerScan, mine: ReadonlySet<string>, include: Include, off?: ReadonlySet<FoundKey>): Found => foundIn(sc, mine, include, matchRows(sc, mine, null, include), off);
const out = F(scan, own, { hidden: false, locked: false });

eq([out.read, out.open, out.toMatch], [7, 3, 3], '#5563 layers/each counted once: 3 hold a value to match, though the uses add up to 9');
eq(out.toMatch <= out.open && out.open <= out.read, true, '#5563 layers/never more than the frame has');
eq(out.groups, [{ key: 'color', values: 2, uses: 3 }, { key: 'space', values: 2, uses: 5 }, { key: 'stroke-width', values: 1, uses: 1 }], '#5563 values/by category; one color as text and as a fill is two, because their roles differ, as the match list draws it');
eq([out.other, out.own, out.libraries, out.ownShare], [5, 1, 1, 18], '#5563 values/this brand\'s are apart, and another library\'s are among the ones to match');
eq(F(scan, new Set(), { hidden: false, locked: false }).own, 0, '#5563 values/with no binding known to be this brand\'s, none is');
const all = F(scan, own, { hidden: true, locked: true });
eq([all.toMatch, all.open, all.groups[0]], [5, 5, { key: 'color', values: 2, uses: 5 }], '#5563 left out/hidden and locked join when ticked; an instance and an Original copy never do');
eq([F(scan, own, { hidden: false, locked: false }, new Set(['space', 'color'])).toMatch, F(scan, own, { hidden: false, locked: false }, new Set(['space'])).other], [1, 5], '#5563 layers/an unticked category\'s layers are not counted, and its values stay listed');
eq(leftOutLine(out), 'Left out: 1 layer inside instances, 1 layer in Original copies, images and gradients on 1 layer.', '#5563 left out/said in words');
eq(leftOutLine({ ...out, left: { instance: 0, hidden: 3, locked: 1, original: 0, final: 0 }, paints: 0 } satisfies Found), null, '#5563 left out/nothing to say but the ticks');
eq([unreadLine(scan), unreadLine({ ...scan, unreadable: [], unreadPages: ['a', 'b'] }), unreadLine({ ...scan, unreadable: [] })], ["Figma couldn't open 1 layer.", "Figma couldn't open 2 pages.", null], '#5563 unread/a layer or a page Figma could not open is named');
eq([REMAP_COPY.read(out), REMAP_COPY.toMatch(out), REMAP_COPY.toMatch({ ...out, toMatch: 1 })], ['7 layers read · 18% already on this brand', '3 layers hold a value to match', '1 layer holds a value to match'], '#5563 words/layers and share');
eq([readingLine('selection', null), readingLine('page', { pages: 1, page: 1, layers: 1 }), readingLine('file', { pages: 6, page: 2, layers: 1200 })], ['Reading the selection', 'Reading this page: 1 layer', 'Reading the whole file: page 2 of 6, 1,200 layers'], '#5563 words/the line while it reads');

// The review of #6184: what the list says when little or nothing is open to it.
const none = { hidden: false, locked: false };
type Marks = LayerScan['places'][number]['marks'];
/** One layer for each entry, each with its marks. */
const made = (marks: Marks[], values: Row[]): LayerScan => ({ ...scan, unreadable: [], places: marks.map((m) => ({ page: 'p', modes: {}, marks: m })), layers: marks.map((_, i) => ({ id: `m${i}`, place: i })), values,
  coverage: { pages: 1, pagesRead: 1, layers: marks.length, open: marks.filter((m) => !m.length).length, marks: { instance: 0, hidden: 0, locked: 0, original: 0, final: 0, ...Object.fromEntries((['instance', 'hidden', 'locked', 'original', 'final'] as const).map((k) => [k, marks.filter((m) => m.includes(k)).length])) } } });
const many = Array.from({ length: 300 }, (_, i) => i);
const nearly = (brand: number): number | null => F(made(many.map(() => []), [row('color', 'frame', '#ffffff', variable('mine', false), many.slice(0, brand)), row('color', 'text', '#111111', raw, many.slice(brand))]), own, none).ownShare;
eq([nearly(300), nearly(299), nearly(1), nearly(0)], [100, 99, 1, 0], '#5563 share/100% only when every use is on this brand, and 0% only when none is');
const wrapped = F(made([[], ['instance'], ['instance', 'hidden']], [row('color', 'text', '#111111', raw, [1, 2])]), own, none);
eq([REMAP_COPY.read(wrapped), nothingLine(wrapped)], ['3 layers read', 'Nothing here can be remapped: every value is inside an instance or hidden.'], '#5563 left out/a frame of instances is told why, with no share, and never that it holds no values');
eq((['hidden', 'locked', 'original', 'final'] as const).map((m) => nothingLine(F(made([[m]], [row('color', 'text', '#111111', raw, [0])]), own, none))),
  ['hidden', 'locked', 'in an Original copy', 'on a FINAL page'].map((w) => `Nothing here can be remapped: every value is ${w}.`), '#5563 left out/each reason is named, a FINAL page among them');
const final = F(made([['final'], ['final', 'hidden']], [row('color', 'text', '#111111', raw, [0, 1])]), own, { hidden: true, locked: true });
eq([final.toMatch, final.open, leftOutLine(final)], [0, 0, 'Left out: 2 layers on FINAL pages.'], '#5563 left out/a FINAL page stays out whatever is ticked');
eq([nothingLine(F(made([[], ['instance']], []), own, none)), nothingLine(F(made([[]], [row('color', 'frame', '#ffffff', variable('mine', false), [0])]), own, none))], [REMAP_COPY.empty, REMAP_COPY.none], '#5563 left out/layers with no values, and layers all on the brand, keep their own lines');
eq(F(made([['hidden'], ['hidden', 'instance'], ['hidden', 'locked'], ['locked']], []), own, none).canJoin, { hidden: 2, locked: 2 }, '#5563 left out/a tick counts the layers it can bring in, not hidden ones inside an instance');
eq([F(scan, own, none, new Set(['space'])).libraries, F(scan, own, none, new Set(['color'])).libraries], [1, 0], '#5563 values/another library\'s are counted only while their category is ticked');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
