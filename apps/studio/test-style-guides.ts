/**
 * Build style guides — the page's model (UI redesign S11.2), `src/state/style-guides.ts`, in Node with no DOM.
 *
 *   npx tsx apps/studio/test-style-guides.ts
 *
 * The catalog below is typed here, the shape the plugin's `style-guide-catalog` carries: three collections, a
 * later-phase variable, the text styles. Every expected value is a literal (docs/34): the tree's rows and which carry a
 * box (P3 B, whole tables), what starts open (the mockup's call 2), the boxes' states, the counts and words beside
 * Draw (P12), and what Draw sends: the defaults of H4–H9 (Hex, from each role, REM off, Name cell
 * off), and the selection as table keys only when it is not every table.
 *
 * Mutations that fail here by name (see the S11.2 page PR's progress entry): a leaf boxed below the table level →
 * `tree: below the table level nothing carries a box`; REM on by default → `draw: the defaults (H4–H9) …`; the
 * selection always sent as keys → `draw: every table selected sends no tables filter …`.
 */
import { addOf, changedOf, recordAfter, guidesChoiceOf, withAdded, withChoice, addedWith, addedAfter, guidesQueuedOf, guidesDueOf, guidesRunOf, guidesDrawOptions, savedOf, readSaved, selectionOf, drawnOf, treesOf, defaultOpen, boxOf, countsOf, summaryText, drawLabel, kindsOf, hasLengths, drawOptions, DEFAULT_OPTIONS, keepSelection, tablesInView, type SgNode } from './src/state/style-guides';
import type { StyleGuideCatalog } from '../plugin/src/messages';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const CAT: StyleGuideCatalog = {
  setUp: true,
  collections: [
    { id: 'C:core', name: 'core', modes: ['Default'], items: [
      { name: 'pds3/core/palette/white', table: 0, value: '#FFFFFF' },
      { name: 'pds3/core/palette/black', table: 0, value: '#000000' },
      { name: 'pds3/core/palette/primary/100', table: 1, value: '#E0E0FF' },
      { name: 'pds3/core/palette/primary/200', table: 1, value: '#C0C0FF' },
      { name: 'pds3/core/dimension/4', table: 2, value: '4px' },
      { name: 'pds3/core/dimension/8', table: 2, value: '8px' },
      { name: 'pds3/core/font/style/display', table: -1, value: 'Bold' },
    ] },
    { id: 'C:color', name: 'color', modes: ['light', 'dark'], items: [
      { name: 'pds3/color/text/primary', table: 3, value: '#111111' },
      { name: 'pds3/color/text/secondary', table: 3, value: '#555555' },
      { name: 'pds3/color/interactive/primary/fill/rest', table: 4, value: '#1E1EFF' },
      { name: 'pds3/color/interactive/primary/text/rest', table: 4, value: '#FFFFFF' },
    ] },
    { id: 'C:opacity', name: 'opacity', modes: ['Default'], items: [{ name: 'pds3/opacity/50', table: -1, value: '50' }] },
    { id: 'text-styles', name: 'Text styles', modes: [], textStyles: true, items: [{ name: 'body/md', table: 5, value: '' }, { name: 'body/sm', table: 5, value: '' }] },
  ],
  tables: [
    { key: 'color|C:core|pds3/core/palette', title: 'Core — base', kind: 'color', page: 'Primitive tokens', rows: 2 },
    { key: 'color|C:core|pds3/core/palette/primary', title: 'Primary', kind: 'color', page: 'Primitive tokens', rows: 2 },
    { key: 'dimension|C:core|pds3/core/dimension', title: 'Dimension', kind: 'dimension', page: 'Primitive tokens', rows: 2 },
    { key: 'color|C:color|pds3/color/text', title: 'Text', kind: 'color', page: 'Semantic tokens', rows: 2 },
    { key: 'color|C:color|pds3/color/interactive', title: 'Interactive', kind: 'color', page: 'Semantic tokens', rows: 2 },
    { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', rows: 2 },
  ],
  notes: [],
};

/** A tree as lines: depth, label, tables, box, drawable of leaves. */
const lines = (n: SgNode, d = 0): string[] => [`${'  '.repeat(d)}${n.label} [${n.tables.join(',')}]${n.box ? ' box' : ''} ${n.drawable}/${n.leaves}`, ...n.kids.flatMap((k) => lines(k, d + 1))];
const trees = treesOf(CAT);

console.log('tree');
ok(same(trees.map((t) => lines(t)), [
  ['core [0,1,2] box 6/7',
    '  palette [0,1] box 4/4', '    primary [1] box 2/2', '      100 [1] 1/1', '      200 [1] 1/1', '    white [0] box 1/1', '    black [0] box 1/1',
    '  dimension [2] box 2/2', '    4 [2] 1/1', '    8 [2] 1/1',
    '  font / style [] box 0/1', '    display [] 0/1'],
  ['color [3,4] box 4/4',
    '  text [3] box 2/2', '    primary [3] 1/1', '    secondary [3] 1/1',
    '  interactive / primary [4] box 2/2', '    fill [4] 1/1', '      rest [4] 1/1', '    text [4] 1/1', '      rest [4] 1/1'],
  ['opacity [] box 0/1', '  50 [] 0/1'],
  ['Text styles [5] box 2/2', '  md [5] 1/1', '  sm [5] 1/1'],
]), `tree: each collection folds its single-group chain, a chain of single groups is one row, and a row carries a box at or above the table level (${JSON.stringify(trees.map((t) => lines(t)))})`);
// The rule restated on its own: a row whose parent spans one table or none never carries a box.
const below: string[] = [];
const walk = (n: SgNode): void => { for (const k of n.kids) { if (n.tables.length <= 1 && k.box) below.push(k.label); walk(k); } };
for (const t of trees) walk(t);
ok(below.length === 0, `tree: below the table level nothing carries a box (${below.join(', ')})`);

console.log('\nwhat starts open (the mockup\'s call 2)');
ok(same([...defaultOpen(trees, true)], ['C:core:core/pds3/core/palette']), `open, every collection: only a group spanning more than one table; the collections start closed (${[...defaultOpen(trees, true)]})`);
ok(same([...defaultOpen(trees, false)], ['C:core:core/pds3/core', 'C:core:core/pds3/core/palette', 'C:color:color/pds3/color']),
  `open, one collection: its own row too, when it spans more than one table (${[...defaultOpen(trees, false)]})`);

console.log('\nboxes, counts and words');
const sel1 = new Set([1]);
ok(same([boxOf(trees[0].tables, sel1), boxOf([0, 1], sel1), boxOf([1], sel1), boxOf([2], sel1)], ['mixed', 'mixed', 'on', 'off']), 'box: mixed while part of its tables are selected, on, off');
const every = new Set(CAT.tables.map((_, i) => i));
ok(same(countsOf(CAT, every), { tables: 6, variables: 10, textStyles: 2, effectStyles: 0, gradientStyles: 0, gridStyles: 0, patterns: 0 }), `counts: every table draws 10 variables and 2 text styles, never the later-phase ones (${JSON.stringify(countsOf(CAT, every))})`);
ok(same(summaryText(countsOf(CAT, every)), { lead: '6 tables', rest: '10 variables, 2 text styles' }) && same(summaryText(countsOf(CAT, new Set([5]))), { lead: '1 table', rest: '2 text styles' })
  && same(summaryText(countsOf(CAT, new Set([3]))), { lead: '1 table', rest: '2 variables' }) && summaryText(countsOf(CAT, new Set())) === null,
  'summary: "6 tables · 10 variables, 2 text styles", singular for one, none for nothing selected');
// #2353 batch 2a: the effect and gradient styles, one entry each after the text styles, counted apart from them.
const CAT2A: StyleGuideCatalog = { ...CAT, collections: [...CAT.collections,
  { id: 'effect-styles', name: 'Effect styles', modes: [], effectStyles: true, items: [{ name: 'shadow/xs', table: 6, value: '' }, { name: 'shadow/sm', table: 6, value: '' }, { name: 'shadow/md', table: 6, value: '' }] },
  { id: 'gradient-styles', name: 'Gradient styles', modes: [], gradientStyles: true, items: [{ name: 'gradient/brand', table: 7, value: '' }] }],
  tables: [...CAT.tables, { key: 'shadow|effect-styles|', title: 'Effect styles', kind: 'effect', page: 'Semantic tokens', rows: 3 },
    { key: 'gradient|gradient-styles|gradient', title: 'Gradient styles', kind: 'gradient', page: 'Semantic tokens', rows: 1 }] };
ok(same(countsOf(CAT2A, new Set([5, 6, 7])), { tables: 3, variables: 0, textStyles: 2, effectStyles: 3, gradientStyles: 1, gridStyles: 0, patterns: 0 })
  && same(summaryText(countsOf(CAT2A, new Set([5, 6, 7]))), { lead: '3 tables', rest: '2 text styles, 3 effect styles, 1 gradient style' }),
  `summary: effect and gradient styles are counted as such, never as variables or text styles (${JSON.stringify(summaryText(countsOf(CAT2A, new Set([5, 6, 7]))))})`);
// #4815: the Animation styles entry puts its table in view, so the page counts and picks it; its rows are patterns
// (owner decision, PR #4828 comment 7366607384), so the summary reads "1 table · 3 patterns" and counts no variable.
const CAT4815: StyleGuideCatalog = { ...CAT, collections: [...CAT.collections,
  { id: 'animation-styles', name: 'Animation styles', modes: [], animationStyles: true, items: [{ name: 'Toast/enter', table: 6, value: '' }, { name: 'Toast/exit', table: 6, value: '' }, { name: 'State/hover', table: 6, value: '' }] }],
  tables: [...CAT.tables, { key: 'animation|animation-styles|', title: 'Animation styles', kind: 'animation', page: 'Semantic tokens', rows: 3 }] };
ok(tablesInView(CAT4815, treesOf(CAT4815), null).includes(6) && same(tablesInView(CAT4815, treesOf(CAT4815), 'animation-styles'), [6])
  && same(countsOf(CAT4815, new Set([6])), { tables: 1, variables: 0, textStyles: 0, effectStyles: 0, gradientStyles: 0, gridStyles: 0, patterns: 3 })
  && same(summaryText(countsOf(CAT4815, new Set([6]))), { lead: '1 table', rest: '3 patterns' }),
  `#4815 animation: the Animation styles table is in view and pickable, and its rows count as patterns, never variables (${JSON.stringify(summaryText(countsOf(CAT4815, new Set([6]))))})`);
// One row reads in the singular, as every other count does.
const CAT4815ONE: StyleGuideCatalog = { ...CAT4815, collections: [...CAT.collections,
  { id: 'animation-styles', name: 'Animation styles', modes: [], animationStyles: true, items: [{ name: 'Toast/enter', table: 6, value: '' }] }] };
ok(same(summaryText(countsOf(CAT4815ONE, new Set([6]))), { lead: '1 table', rest: '1 pattern' }),
  `#4815 animation: one animation row reads "1 pattern" (${JSON.stringify(summaryText(countsOf(CAT4815ONE, new Set([6]))))})`);
ok(drawLabel(32) === 'Draw 32 tables' && drawLabel(1) === 'Draw 1 table' && drawLabel(0) === 'Draw',`draw: "Draw 32 tables", "Draw 1 table", "Draw" (${drawLabel(32)})`);
ok(same([...kindsOf(CAT, new Set([0, 3]))], ['color']) && !hasLengths(kindsOf(CAT, new Set([0, 3]))) && hasLengths(kindsOf(CAT, new Set([2]))) && hasLengths(kindsOf(CAT, new Set([5]))),
  'kinds: a color-only selection holds no length kind, so no REM (H1, H6); a dimension or a text style does');
ok(same(tablesInView(CAT, trees, null), [0, 1, 2, 3, 4, 5]) && same(tablesInView(CAT, trees, 'C:color'), [3, 4]) && same(tablesInView(CAT, trees, 'C:opacity'), []),
  'view: every collection, or one collection\'s tables');

console.log('\nwhat Draw sends');
ok(same(DEFAULT_OPTIONS, { header: 'dark', aliases: true, description: true, nameCell: false, rem: false, valueFormat: 'hex', colorSample: 'auto', dimensionDisplay: 'filled', fontSample: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'full' }),
  'draw: the defaults (H4–H9): Hex, from each token\'s role, REM off, Name cell off, full token paths (#2372)');
ok(same(drawOptions(CAT, every, DEFAULT_OPTIONS), { header: 'dark', aliases: true, description: true, titleCell: false, rem: false, valueFormat: 'hex', display: 'auto', dimensionDisplay: 'filled', fontDisplay: 'auto', paragraphSpacing: false, textDecoration: false, tokenNames: 'full' }),
  'draw: every table selected sends no tables filter, so the run judges superseded tables');
ok(same(drawOptions(CAT, new Set([5, 3]), { ...DEFAULT_OPTIONS, rem: true, nameCell: true }).tables, ['color|C:color|pds3/color/text', 'typography|text-styles|body'])
  && drawOptions(CAT, new Set([3]), { ...DEFAULT_OPTIONS, nameCell: true }).titleCell === true,
  'draw: a part selection sends its tables by key, in draw order; the Name cell is the run\'s titleCell');
ok(drawOptions(CAT, every, { ...DEFAULT_OPTIONS, tokenNames: 'short' }).tokenNames === 'short',
  'draw: Token names set to Short sends tokenNames short (#2372)');
const newer: StyleGuideCatalog = { ...CAT, tables: [CAT.tables[3], { ...CAT.tables[0], key: 'color|C:core|gone' }, CAT.tables[5]] };
ok(same([...keepSelection(CAT, new Set([0, 3]), newer)], [0]), 'selection: a newer catalog keeps the selected tables still in the file, by key');

// #2909 (Q2909.23 A): the record Documentation keeps in the file, and what Update file draws from it. Expected values are
// literals: the keys this test's own catalog names, and H4–H9's defaults.
{
  const every = new Set(CAT.tables.map((_, i) => i));
  ok(savedOf(CAT, every, null, DEFAULT_OPTIONS).tables === null, 'saved: every table selected is kept as tables: null, so a table the file gains later is drawn too');
  const two = savedOf(CAT, new Set([3, 0]), null, { ...DEFAULT_OPTIONS, rem: true });
  ok(same(two.tables, [CAT.tables[0].key, CAT.tables[3].key]), 'saved: a part selection is kept by table key, in catalog order');
  const back = readSaved(JSON.parse(JSON.stringify(two)));
  ok(same([...selectionOf(CAT, back)], [0, 3]) && back?.opt.rem === true, 'saved: a record read back selects the same tables and keeps its options');
  ok(readSaved(null) === null && same([...selectionOf(CAT, null)], [...every]), 'saved: no record selects every table');
  const junk = readSaved({ tables: 'all', opt: { header: 'plaid', rem: 'yes', valueFormat: 'hsl' } });
  ok(junk?.tables === null && junk?.opt.header === 'dark' && junk?.opt.rem === false && junk?.opt.valueFormat === 'hsl',
    'saved: a field outside its allowed values reads as its default; an allowed one is kept');
  // #4762: a record written before the queue existed reads as an empty queue, and a queue keeps each key once.
  ok(same(back?.added, []) && same(readSaved({ added: ['a', 7, 'a', 'b'] })?.added, ['a', 'b']), 'saved: no queue reads as empty; a queue keeps each table key once, strings only');
}

// #4480 (owner decisions Q1 A, Q2 A, 2026-11-23): what you see is drawn. A collection in view narrows the selection to its
// own tables; the tables selected elsewhere stay selected but are not drawn. Expected tables typed here by index.
{
  const sel = new Set([0, 1, 3, 4, 5]);
  ok(same([...drawnOf(CAT, sel, 'C:core')], [0, 1]), '#4480 Q1 A: with core in view, only the selected tables in core are drawn (0, 1), not color\'s or the text styles\'');
  ok(same([...drawnOf(CAT, sel, null)], [0, 1, 3, 4, 5]), '#4480 Q1 A: with every collection in view, the whole selection is drawn');
  ok(same([...drawnOf(CAT, sel, 'C:gone')], [0, 1, 3, 4, 5]), '#4480 Q1 A: a view the file no longer holds narrows nothing, as the page reads it');
  // #4762: Docs' add action queues what the page draws, so a collection in view narrows what it queues too.
  ok(same(addedWith(CAT, sel, 'C:core'), [CAT.tables[0].key, CAT.tables[1].key]), '#4480 Q1 A, #4762: adding with core in view queues core\'s selected tables by key, and no other');
  ok(same(addedWith(CAT, new Set(CAT.tables.map((_, i) => i)), 'C:core'), [CAT.tables[0].key, CAT.tables[1].key, CAT.tables[2].key]),
    '#4480 Q1 A, #4762: every table selected with core in view queues core\'s three tables');
}

// ── #4762 (owner decisions, 2026-12-02): Style guides in Update file, as Components ────────────────────────────────
// Each catalog below is CAT with `drawn` typed by hand per table; every expected index and key is a literal. Docs' add
// action replaces the queue with the tables in view (`addedWith`, re-review finding 2 a); Update file lists every queued
// table, drawn or not (`guidesQueuedOf`, finding 1 a: the add means "draw these"), and the tables the file holds that a
// run would redraw (`guidesDueOf`), and the step draws exactly those (`guidesRunOf`).
// Mutations that fail here by name: the add queuing nothing → `#4762 add queues`; a saved setting counting as queued →
// `#4762 first run`; `guidesDueOf` counting `current` tables → `#4762 all current`; `guidesQueuedOf` skipping drawn
// tables (`&& !t.drawn`) → `#4762 draw these` and `#4762 no stale queue`. The add appending to the queue is the shell's
// (`addedWith` takes no queue), so it fails in `test-style-guides-page.mjs` → `#4762 add replaces`.
console.log('#4762 style guides in Update file');
{
  type Drawn = 'current' | 'changed' | undefined;
  const withDrawn = (d: readonly Drawn[]): StyleGuideCatalog => ({ ...CAT, tables: CAT.tables.map((t, i) => (d[i] ? { ...t, drawn: d[i] } : { ...t })) });
  const NONE = withDrawn([undefined, undefined, undefined, undefined, undefined, undefined]);
  const CURRENT = withDrawn(['current', 'current', 'current', 'current', 'current', 'current']);
  const ONE_STALE = withDrawn(['current', 'current', 'current', 'changed', 'current', 'current']);
  const SETTINGS_ONLY = readSaved({ tables: ['color|C:color|pds3/color/text'], view: null, titles: '', opt: { rem: true } })!;
  ok(guidesRunOf(NONE, null).size === 0 && guidesRunOf(NONE, SETTINGS_ONLY).size === 0,
    '#4762 first run: with nothing added, a file with no style guide drawn offers none, a saved Docs setting included');
  const text = addedWith(NONE, new Set([3]), null);
  ok(same(text, ['color|C:color|pds3/color/text']), `#4762 add queues: the add action queues the selected table by key (${JSON.stringify(text)})`);
  const both = addedWith(NONE, new Set([0, 3]), null);
  ok(same(both, ['color|C:core|pds3/core/palette', 'color|C:color|pds3/color/text']), `#4762 add queues: two tables selected queue both, in catalog order (${JSON.stringify(both)})`);
  const queued = { ...SETTINGS_ONLY, added: both };
  ok(same([...guidesQueuedOf(NONE, queued)], [0, 3]) && same([...guidesRunOf(NONE, queued)], [0, 3]),
    `#4762 queued: each queued table the file lacks is listed (${JSON.stringify([...guidesRunOf(NONE, queued)])})`);
  ok(same(guidesDrawOptions(NONE, queued).tables, ['color|C:core|pds3/core/palette', 'color|C:color|pds3/color/text']) && guidesDrawOptions(NONE, queued).rem === true,
    '#4762 queued: the step draws the queued tables by key, in catalog order, with Docs\' saved options');
  // #4815 WITH #4762: the Animation styles entry is added like any other table. With it in view, the add queues its key;
  // Update file lists it until drawn, draws it by key, and lists it again once it is stale.
  const AN = (d?: Drawn): StyleGuideCatalog => ({ ...CAT4815, tables: CAT4815.tables.map((t, i) => (i === 6 && d ? { ...t, drawn: d } : { ...t })) });
  const anAdded = addedWith(AN(), new Set([6]), 'animation-styles');
  const anQueued = { ...SETTINGS_ONLY, added: anAdded };
  ok(same(anAdded, ['animation|animation-styles|']) && same([...guidesRunOf(AN(), anQueued)], [6]) && same(guidesDrawOptions(AN(), anQueued).tables, ['animation|animation-styles|'])
    && same([...guidesRunOf(AN('current'), { ...anQueued, added: addedAfter(anQueued, ['animation|animation-styles|']) })], []) && same([...guidesRunOf(AN('changed'), null)], [6]),
    `#4815 add then update: adding Animation styles queues its key, Update file draws it by key, a drawn current table leaves the run, and a stale one returns (${JSON.stringify(anAdded)})`);
  ok(guidesRunOf(CURRENT, null).size === 0 && guidesRunOf(CURRENT, SETTINGS_ONLY).size === 0, '#4762 all current: every table drawn and current offers none while nothing is queued');
  // Re-review finding 1 a (owner, 2026-12-02): THE ADD MEANS "DRAW THESE". A queued table the file holds, current, runs
  // with Docs' options as they are now, so a changed option reaches tables already drawn.
  const reopt = { ...queued, opt: { ...queued.opt, valueFormat: 'hsl' as const } };
  ok(same([...guidesQueuedOf(CURRENT, reopt)], [0, 3]) && same([...guidesRunOf(CURRENT, reopt)], [0, 3])
    && same(guidesDrawOptions(CURRENT, reopt).tables, ['color|C:core|pds3/core/palette', 'color|C:color|pds3/color/text']) && guidesDrawOptions(CURRENT, reopt).valueFormat === 'hsl',
    `#4762 draw these: two queued tables the file holds, current, are listed and drawn by key with the options saved now (${JSON.stringify([...guidesRunOf(CURRENT, reopt)])})`);
  // ...and no queued key outlives the run that draws it: once the run has drawn them, a later file that lost table 0
  // (deleted by hand) offers nothing to add.
  const afterRun = { ...reopt, added: addedAfter(reopt, guidesDrawOptions(CURRENT, reopt).tables ?? []) };
  const LOST_0 = withDrawn([undefined, 'current', 'current', 'current', 'current', 'current']);
  ok(same(afterRun.added, []) && guidesRunOf(LOST_0, afterRun).size === 0,
    `#4762 no stale queue: a run that drew two queued drawn tables empties the queue, so a table deleted later is not offered to add (${JSON.stringify({ added: afterRun.added, run: [...guidesRunOf(LOST_0, afterRun)] })})`);
  ok(same([...guidesDueOf(ONE_STALE)], [3]) && same([...guidesRunOf(ONE_STALE, null)], [3]) && same([...guidesRunOf(ONE_STALE, queued)], [0, 3]),
    `#4762 due: a drawn table a run would redraw is listed, queued or not, and counted once (${JSON.stringify([...guidesRunOf(ONE_STALE, queued)])})`);
  const SOME = withDrawn(['current', 'changed', 'current', undefined, undefined, undefined]);
  ok(same([...guidesRunOf(SOME, queued)], [0, 1, 3]), `#4762 queued and due: the queued tables, drawn or not, and a due one, in catalog order (${JSON.stringify([...guidesRunOf(SOME, queued)])})`);
  // Re-review finding 2 a (owner, 2026-12-02): THE ADD REPLACES THE QUEUE. A second add with fewer tables in view
  // narrows it to exactly those; one with other tables queues only them.
  const narrowed = addedWith(NONE, new Set([3]), null);
  const elsewhere = addedWith(NONE, new Set([0, 1, 3, 4]), 'C:color');
  ok(same(narrowed, ['color|C:color|pds3/color/text']) && same(elsewhere, ['color|C:color|pds3/color/text', 'color|C:color|pds3/color/interactive']),
    `#4762 add replaces: after queuing two tables, an add with one selected queues that one alone, and an add with color in view queues color's two alone (${JSON.stringify({ narrowed, elsewhere })})`);
  ok(same(guidesDrawOptions(SOME, null).tables, ['color|C:core|pds3/core/palette/primary']), '#4762 due: with nothing saved, the step redraws the due table with the defaults');
  ok(same(addedAfter(queued, ['color|C:color|pds3/color/text', 'color|C:core|pds3/core/palette/primary']), ['color|C:core|pds3/core/palette']),
    '#4762 drawn leaves the queue: a run that drew a queued table takes it out of the queue, and keeps the rest');

  // ── #5410, #5413 (owner decisions 2026-12-04, 2026-12-22): None, All, Chosen ───────────────────────────────────────
  // Keys and indices typed here. Mutations, each failing by name: `guidesMissingOf` empty → `#5413 comes back` and `#5410
  // All covers later`; All reading the list → `#5410 All covers later`; `guidesRunOf` ignoring None → `#5410 None draws
  // none`; the legacy reading answering All → `#5410 older file`; `withAdded` dropping the other collections → `#5410 add
  // keeps the rest`; `withChoice` clearing the list → `#5410 back and forth`.
  const PAL = 'color|C:core|pds3/core/palette', TXT = 'color|C:color|pds3/color/text';
  const recOf = (over: object) => readSaved({ added: [], ...over })!;
  const gone = (i: number) => ({ ...CURRENT, tables: CURRENT.tables.map((t, j) => { const { drawn: _d, ...rest } = t; return j === i ? rest : t; }) });
  const chosen2 = recOf({ choice: 'chosen', list: [PAL, TXT] });
  ok(same([...guidesRunOf(gone(0), chosen2)], [0]) && same([...guidesRunOf(gone(1), chosen2)], []),
    `#5413 comes back: a kept table deleted by hand is drawn again, and one not kept stays gone (${JSON.stringify([[...guidesRunOf(gone(0), chosen2)], [...guidesRunOf(gone(1), chosen2)]])})`);
  const later = { ...CURRENT, tables: [...CURRENT.tables, { ...CURRENT.tables[0], key: 'color|C:color|pds3/color/later', drawn: undefined }] } as typeof CURRENT;
  const N0 = CURRENT.tables.length;
  ok(same([...guidesRunOf(later, recOf({ choice: 'all' }))], [N0]) && same([...guidesRunOf(later, chosen2)], []),
    `#5410 All covers later: a table added to the file later is drawn under All and not under Chosen (${JSON.stringify([[...guidesRunOf(later, recOf({ choice: 'all' }))], [...guidesRunOf(later, chosen2)]])})`);
  ok(guidesRunOf(ONE_STALE, recOf({ choice: 'none', list: [PAL] })).size === 0 && guidesRunOf(NONE, recOf({ choice: 'none', list: [PAL] })).size === 0,
    '#5410 None draws none: with None, neither a stale table nor a missing one is drawn');
  // A file an older version set up: no choice in its record. It keeps the tables it holds and gains none.
  const old = recOf({ tables: null });
  const HOLDS_2 = { ...CURRENT, tables: CURRENT.tables.map((t, i) => (i === 0 || i === 3 ? t : { ...t, drawn: undefined })) } as typeof CURRENT;
  const settled = recordAfter(HOLDS_2, old, []);
  ok(same(guidesChoiceOf(HOLDS_2, old), { choice: 'chosen', list: [PAL, TXT] }) && guidesRunOf(HOLDS_2, old).size === 0 && same(guidesChoiceOf(NONE, null), { choice: 'none', list: [] }) && recordAfter(NONE, null, []) === null,
    `#5410 older file: with no choice recorded, the two tables the file holds read as Chosen and none is added; a file with none reads None and is left as it is (${JSON.stringify(guidesChoiceOf(HOLDS_2, old))})`);
  ok(settled?.choice === 'chosen' && same(settled.list, [PAL, TXT]) && same([...guidesRunOf({ ...HOLDS_2, tables: HOLDS_2.tables.map((t, i) => (i === 3 ? { ...t, drawn: undefined } : t)) } as typeof CURRENT, settled)], [3]) && recordAfter(HOLDS_2, settled, []) === null,
    `#5413 older file: its next run records them, so one deleted after that comes back, and nothing is recorded twice (${JSON.stringify(settled)})`);
  const inCore = withAdded(CURRENT, chosen2, new Set([1]), 'C:core');
  ok(same([...inCore.list!].sort(), [TXT, 'color|C:core|pds3/core/palette/primary'].sort()) && same(inCore.added, ['color|C:core|pds3/core/palette/primary']),
    `#5410 add keeps the rest: adding with core in view replaces core's kept tables, queues them, and keeps color's (${JSON.stringify(inCore.list)})`);
  const round = withChoice(CURRENT, withChoice(CURRENT, withChoice(CURRENT, chosen2, 'all'), 'none'), 'chosen');
  ok(round.choice === 'chosen' && same(round.list, [PAL, TXT]) && same(withChoice(CURRENT, recOf({ choice: 'all', added: [PAL] }), 'none').added, []) && same(withChoice(HOLDS_2, recOf({ choice: 'all' }), 'chosen').list, [PAL, TXT]),
    `#5410 back and forth: Chosen, All, None and Chosen again keeps the list; None empties the queue; Chosen with no list starts from the tables the file holds (${JSON.stringify(round.list)})`);
  const reAll = withAdded(CURRENT, recOf({ choice: 'all', list: [PAL] }), new Set([1]), null);
  ok(reAll.choice === 'all' && reAll.added.length === N0 && same(reAll.list, [PAL]), `#5410 add under All queues every table again and stays All (${reAll.choice}, ${reAll.added.length})`);
}

/* #5817: what a save sends. Expected typed here. (mutation: `changedOf` answering all of `next` → `#5817 one option`) */
{
  const was = readSaved({ tables: ['a'], view: null, opt: { header: 'dark', rem: true }, added: ['a'], choice: 'chosen', list: ['a'] })!;
  const sends = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
  ok(sends(changedOf(was, { ...was, opt: { ...was.opt, header: 'light' } }), { opt: { header: 'light' } }), '#5817 one option: a save sends that option, and nothing of the others, the tables or the choice');
  ok(sends(changedOf(was, { ...was, choice: 'all' }), { choice: 'all' }) && sends(changedOf(was, { ...was, added: ['a', 'b'], list: ['a', 'b'] }), { added: ['a', 'b'], list: ['a', 'b'] }), '#5817 a choice, an add: each sends its own fields');
  ok(sends(changedOf(null, was), was), '#5817 no record yet: the whole of it');
  // #5948 (mutation: `addOf` sending `changedOf` alone → this)
  ok(sends(addOf(was, { ...was, view: 'C:core' }), { sent: { view: 'C:core', choice: 'chosen', added: ['a'], list: ['a'] }, over: { added: ['a'], list: ['a'] } }),
    '#5948 an add: it sends the choice, the queue and the list even when none changed here, and the two it knew');
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
