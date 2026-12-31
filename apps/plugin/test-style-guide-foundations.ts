/**
 * THE FOUNDATION SHEETS (#4488, PR 4), drawn by the real `runStyleGuide` into `docs-shim.ts` over two brands' committed
 * emission: Type, with Arabic beside Latin (#5818); Space and size; Shape and depth; Motion; Palettes, Dimensions and Fonts
 * on Primitive tokens; and Grids and layouts.
 *
 *   npx tsx apps/plugin/test-style-guide-foundations.ts
 *
 *   1. WHAT IS DRAWN: the sheets each page holds and their sections; a row of each kind, its words, and what it is bound to.
 *   2. ARABIC: one row a style, the Arabic sample in the script's mode and font, and the note on it, which goes when
 *      Arabic is turned off.
 *   3. WHAT IT COSTS: the host writes a row of each kind takes, and the layers a whole run makes.
 *   4. A FILE WITH TODAY'S TABLES of every kind: each is due; a run replaces what nobody changed, keeps what someone did in
 *      Earlier docs, moves what now belongs on another page, and leaves no group of the look before.
 *   5. A RERUN changes nothing; a theme's new values are not a hand edit; a hand edit is one.
 *   6. LAYER NAMES take one form (#4318): a group drawn as "Style guides — …" is found and renamed.
 *   7. A font Figma can't load, and a style it won't apply, are named.
 *
 * INDEPENDENCE (docs/34): names, sizes and values are typed here from the approved drawing and the emission. BY-NAME
 * MUTATIONS, each proven red and restored, are in the PR.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme, parseDesignMd, resolveAllModes } from '@prism3/engine';
import { animationsOf, arabicFiles, wholeFile, type DocsHost } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { catalogFor, fingerprintOf, readCatalog, runStyleGuide, styleGuideSummary, untouchedTables, type StyleGuideRun } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine');
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 700)})`);

const PAGES = ['↳ File Components', '↳ Primitive tokens', '↳ Semantic tokens', '↳ Grids & layouts'];
const inputOf = (b: string): Any => parseDesignMd(readFileSync(join(ENGINE, 'examples', `${b}.design.md`), 'utf8')).input;
const contracts = new Map<string, Any>();
const contractOf = (b: string): Any => { if (!contracts.has(b)) contracts.set(b, resolveAllModes(brandTheme(inputOf(b)))); return contracts.get(b); };
interface File { host: DocsHost; fc: Any; prim: Any; sem: Any; grids: Any; brand: string }
const file = (brand = 'harbor', arabic = false): File => {
  const input = inputOf(brand), files = arabic ? arabicFiles(brandTheme({ ...input, typography: { ...input.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } })) : {};
  const host = wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(ENGINE, 'out/figma', brand, f), 'utf8')));
  host.animations = animationsOf(brandTheme(input));
  const [fc, prim, sem, grids] = PAGES.map((n) => host.page(n));
  host.loaded.add('Inter|Regular');
  const h = host.api.createComponent(), t = host.api.createText();
  h.name = 'Size=Large'; t.name = 'Title'; h.appendChild(t);
  host.api.combineAsVariants([h], fc).name = '_Section-header';
  return { host, fc, prim, sem, grids, brand };
};
const run = (f: File, options: StyleGuideOptions = {}, more: StyleGuideRun = {}) =>
  runStyleGuide(f.host.api, contractOf(f.brand), options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want), brand: 'Harbor', ...more });
const named = (p: Any, name: string): Any => p.findOne((n: Any) => n.name === name);
const section = (p: Any, title: string): Any => named(p, `Style guide — ${title}`);
const words = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT' && x.name !== 'Mark' && x.characters !== '').map((x: Any) => x.characters);
const marks = (n: Any): Any[] => n.findAll((x: Any) => x.name === 'Mark');
const varName = (f: File, id: string): string => f.host.vars.find((v) => v.id === id)?.name.replace(/^[^/]+\//, '') ?? '?';
const boundTo = (f: File, n: Any, field: string): string => varName(f, n.boundVariables?.[field]?.id);
const painted = (f: File, paints: Any): string => varName(f, paints?.[0]?.boundVariables?.color?.id);
const data = (n: Any, k: string): string => n.getSharedPluginData('prism3', k);
const row = (s: Any, end: string): Any => s.findOne((n: Any) => n.type === 'INSTANCE' && (n.name === end || n.name.endsWith(`/${end}`)));
const shapes = (s: Any): [string, Any][] => s.findAll((n: Any) => data(n, 'prism3-style-guide-part') === 'example').map((n: Any) => [n.children[1].characters, n.children[0]]);
const catalogOf = async (f: File) => { const a = f.host.api; return (await readCatalog(a.variables, a.getLocalTextStylesAsync, { effect: a.getLocalEffectStylesAsync, paint: a.getLocalPaintStylesAsync, grid: a.getLocalGridStylesAsync, animation: a.getLocalCustomAnimationStylesAsync })).catalog; };
const tablesIn = async (f: File) => catalogFor(await catalogOf(f), contractOf(f.brand), true, f.host.pages).tables;
const due = async (f: File): Promise<string[]> => (await tablesIn(f)).filter((t) => t.drawn === 'changed').map((t) => t.title);
const across = (p: Any): string[] => [...p.children].sort((a: Any, b: Any) => a.x - b.x).map((n: Any) => n.name.replace('Style guide — ', ''));
const sectionsOf = (p: Any, sheet: string): string[] => named(section(p, sheet), 'Sections').children.map((n: Any) => n.name.replace('Style guide — ', ''));
const headings = (s: Any): string[][] => s.children.map((b: Any) => words(b.children[0]));
const columnOf = (p: Any, sheet: string): string[][] => named(section(p, sheet), 'Notes').children.map(words);
const print = (n: Any): string => JSON.stringify([n.type, n.name, n.visible, n.characters, n.x, n.y, n.fills, n.strokes, (n.children ?? []).map(print)]);

// -- 1. what is drawn -----------------------------------------------------------------------------------------------------
{
  const f = file('aurora'), r = await run(f);
  eq([r.misses, r.unbound, r.tables.filter((t) => t.status !== 'created').length], [[], 0, 0], '1: every table is drawn, every specimen bound, nothing missed');
  eq([across(f.prim), across(f.sem), across(f.grids)], [['Palettes', 'Dimensions', 'Fonts'], ['How to read these', 'Overview', 'Color', 'Interactive color', 'Inverse color', 'Overlays', 'Modes', 'Type', 'Space and size', 'Shape and depth', 'Motion'], ['Grids and layouts']], '1: the sheets of each page, in order');
  ok([f.prim, f.sem, f.grids].every((p) => p.children.every((n: Any) => n.type === 'FRAME' && n.y === 0 && (n.name === 'How to read these' ? n.x === 0 && n.width === 560 : n.name === 'Style guide — Overview' ? n.x === 760 && n.width === 2200 : n.width === 1720 && (n.x - (p === f.sem ? 760 + 2400 : 0)) % 1920 === 0))), '1: each 1720 wide but the Overview, 2200, side by side, 200 apart');
  ok([f.prim, f.sem, f.grids].every((p) => p.findAll((n: Any) => n.layoutMode === 'GRID').length === 0), '1: no sheet holds a grid');
  eq(['Type', 'Space and size', 'Shape and depth', 'Motion'].map((s) => sectionsOf(f.sem, s)), [['Text styles', 'Font weight roles', 'Line height roles', 'Letter spacing roles'], ['Space', 'Control height', 'Icon size', 'Control'], ['Radius', 'Border width', 'Effect styles'], ['Animation styles']], '1: the semantic page\'s sections');
  eq([sectionsOf(f.sem, 'Color').slice(-1), sectionsOf(f.prim, 'Dimensions'), sectionsOf(f.prim, 'Fonts'), sectionsOf(f.grids, 'Grids and layouts')], [['Gradient styles'], ['Dimension', 'Opacity'], ['Font family', 'Font size', 'Font weight', 'Line height', 'Letter spacing'], ['Grid styles', 'Container']], '1: gradients close Color; the primitives; the grids over the container widths');

  // Type: a block a family, each row a sample in its style beside its sizes and font.
  const type = section(f.sem, 'Text styles');
  eq(headings(type).slice(0, 3), [['Display', 'display/… · 4 styles'], ['Title', 'title/… · 7 styles'], ['Body', 'body/… · 16 styles']], '1: Type has a block for each family');
  const big = row(type, 'display/xl/strong');
  eq([words(big), marks(big)[0].characters, f.host.styles.find((s) => s.id === marks(big)[0].textStyleId)?.name], [['xl/strong', '112px / 105%, 48px on mobile', 'Clash Display Bold'], 'Harbor lights', 'display/xl/strong'], '1: a style\'s row: its name, a sample in the style itself, its size on desktop and on mobile, and its font');
  eq(words(row(type, 'body/md/default')), ['md/default', '16px / 150%', 'Inter Regular'], '1: a style of one size says it once');
  eq(columnOf(f.sem, 'Type'), [['How to choose', 'Pick by job, then by size. Display and title are for headings, body is for reading, label is for controls, caption is for small supporting text, eyebrow is the short line above a heading and code is for code.'], ['Watch for', 'Use a style whole. A size or weight set by hand stops following the brand.']], '1: the note says what each family this brand has is for');
  eq([words(row(section(f.sem, 'Font weight roles'), 'strong')), boundTo(f, marks(row(section(f.sem, 'Font weight roles'), 'strong'))[0], 'fontWeight')], [['strong', '700 · Bold', 'weight/700'], 'core/font/weight-role/strong'], '1: a weight role\'s sample is bound to it');
  eq([words(row(section(f.sem, 'Line height roles'), 'tight')), words(row(section(f.sem, 'Letter spacing roles'), 'tight')), words(row(section(f.prim, 'Line height'), '150'))], [['tight', '105%'], ['tight', '-2%'], ['150', '150%']], '1: a line height and a letter spacing kept as a share of the size read as one, not as px');

  // Space: a bar at four times its size, of two halves each padded by the variable on both sides.
  const space = section(f.sem, 'Space'), s200 = row(space, '200');
  eq([headings(space), words(s200), marks(s200).map((m) => [boundTo(f, m, 'paddingLeft'), boundTo(f, m, 'paddingRight'), painted(f, m.fills), m.visible])], [[['Space', 'space/… · 19 steps · bars at four times their size']], ['200', '16px', '1rem'], Array(2).fill(['space/200', 'space/200', 'color/foreground/brand', true])], '1: a space is a bar bound to it four times, in the brand\'s color, beside its value');
  ok(marks(row(space, '0')).every((m) => m.visible === false), '1: a 0 draws no bar');
  eq(shapes(section(f.sem, 'Control height')).map(([c, n]) => [c, n.width, boundTo(f, n, 'height')]).slice(0, 2), [['xs · 28', 120, 'size/xs/height'], ['sm · 36', 120, 'size/sm/height']], '1: a control height is a block bound to it');
  eq(headings(section(f.sem, 'Control height')), [['Control height', 'size/… · the height of buttons and fields']], '1: said as the drawing says it');

  // Shape and depth: a stage, each shape bound to its variable or in its style.
  const radius = shapes(section(f.sem, 'Radius'));
  eq([radius.map(([c]) => c), ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'].map((k) => boundTo(f, radius[2][1], k)), painted(f, radius[2][1].fills), painted(f, radius[2][1].strokes)],
    [['none · 0', 'sm · 4', 'md · 8', 'lg · 12', 'xl · 16', '2xl · 24', '3xl · 32', 'round · 128', 'capsule · 999', 'hairline · 1'], Array(4).fill('radius/md'), 'color/foreground/raised', 'color/border/brand'], '1: every radius is a square with its corners bound to it');
  const depth = section(f.sem, 'Effect styles');
  eq(headings(depth), [['Depth', 'shadow/… · 7 styles'], ['Depth, dark', 'shadow-dark/… · 7 styles'], ['Depth, hc-dark', 'shadow-hc-dark/… · 7 styles'], ['Other effects', '1 style']], '1: the shadows, those for a dark page apart');
  const stage = (i: number): Any => named(depth.children[i], 'Stage');
  eq([0, 1, 2].map((i) => Object.values(stage(i).explicitVariableModes)), [[], ['color:1'], ['color:3']], '1: each on a stage in the mode it is for');
  eq([f.host.effects.find((s) => s.id === shapes(depth)[0][1].effectStyleId)?.name, words(row(depth, 'shadow/xs'))], ['shadow/xs', ['xs', 'Drop shadow 0px 1px 3px 0px #171335 · 10%; Drop shadow 0px 1px 4px 0px #171335 · 6%']], '1: a shape in the style itself, and its layers in words');

  eq([painted(f, stage(0).fills), painted(f, stage(1).fills), painted(f, shapes(depth)[7][1].fills)], ['color/foreground/primary', 'color/background/primary', 'color/foreground/raised'], '1: the dark ones on that mode\'s page, which their cards stand out from');
  // The primitives, the grids and motion.
  const strip = section(f.prim, 'Primary').children[0].children[1], shown = strip.children.filter((c: Any) => c.visible !== false);
  eq([strip.children.length, shown.length, shown.slice(0, 2).map((c: Any) => [c.children[1].characters, painted(f, c.children[0].fills)])], [24, 20, [['025', 'core/palette/primary/025'], ['050', 'core/palette/primary/050']]], '1: a palette is one strip, a swatch a step');
  eq(shapes(section(f.prim, 'Opacity')).map(([c, n]) => [c, boundTo(f, n, 'opacity')])[5], ['40%', 'opacity/40'], '1: an opacity is a square at it');
  eq([words(row(section(f.prim, 'Font size'), '144')), boundTo(f, marks(row(section(f.prim, 'Font size'), '144'))[0], 'fontSize'), marks(row(section(f.prim, 'Font size'), '144'))[0].lineHeight], [['144', '144px'], 'core/font/size/144', { unit: 'AUTO' }], '1: #2267: a font size\'s sample is that size, on a line of its own height');
  // #6683: what Figma shows, read off every sample, against the value beside it.
  const samples = (p: Any, title: string): [string, Any, string][] => section(p, title).findAll((n: Any) => n.type === 'INSTANCE' && marks(n).length === 1).map((n: Any) => [words(n)[0], marks(n)[0], words(n)[1]]);
  const sizes = samples(f.prim, 'Font size'), weights = [...samples(f.prim, 'Font weight'), ...samples(f.sem, 'Font weight roles')], families = samples(f.prim, 'Font family');
  eq([sizes.length > 15, sizes.filter(([, m, says]) => `${m.fontSize}px` !== says).map(([n, m]) => [n, m.fontSize])], [true, []], '1: #6683: every size sample is drawn at its own size');
  eq([weights.length > 5, weights.filter(([, m, says]) => !says.startsWith(`${m.fontWeight} `) || !!m.boundVariables.fontStyle).map(([n, m]) => [n, m.fontWeight])], [true, []], '1: #6683: every weight sample is drawn at its own weight, with no style of the part\'s left on it');
  eq([families.length > 3, families.filter(([, m, says]) => m.fontName.family !== says || !m.boundVariables.fontFamily).map(([n, m]) => [n, m.fontName.family])], [true, []], '1: #6683: every font sample is drawn in its own font');
  ok([...sizes, ...weights, ...families].every(([, m]) => m.textStyleId === ''), '1: #6683: and none is in the part\'s text style');
  const said = row(section(f.prim, 'Font size'), '144').findOne((n: Any) => n.name === 'From 1'), role = row(section(f.sem, 'Font weight roles'), 'strong').findOne((n: Any) => n.name === 'From 1');
  eq([said.visible, role.visible], [false, true], '1: #6683: a value with nothing under it has no empty line there, so it stands in the middle of its row');
  // #6685: a shape on a dark stage stood there, in its mode, before it was painted, and so did its caption.
  eq([1, 2].flatMap((i) => stage(i).findAll((n: Any) => n.name === 'Shape' || n.name === 'Caption').filter((n: Any) => n._inked?.['VariableCollectionId:color'] !== ['', 'color:1', 'color:3'][i]).map((n: Any) => n.name)), [], '1: #6685: each shape and caption on a dark stage is painted in that stage\'s mode');
  eq(f.prim.findAll((n: Any) => n.name === 'Mark' && /^Show /.test(n.parent.name) && n.parent.visible !== false).filter((m: Any) => JSON.stringify(m._inked ?? {}) !== JSON.stringify(m.explicitVariableModes)).length, 0, '1: #6685: a palette step is pinned before it is painted');
  const lg = shapes(section(f.grids, 'Grid styles'))[3];
  eq([lg[0], lg[1].width, lg[1].children.filter((n: Any) => /^Column/.test(n.name)).length, words(row(section(f.grids, 'Grid styles'), 'lg'))], ['lg · 1024px', 128, 12, ['lg', 'From 1024px, 12 columns, gutter 24px · 1.5rem (space/300), margin 32px · 2rem (space/400), each column 58px at 1024px, content up to 1280px']], '1: a grid at an eighth of its size, and its numbers');
  eq(words(row(section(f.grids, 'Container'), 'max')), ['max', '1280px · 80rem'], '1: a width past the row\'s own is said, not drawn');
  const motion = section(f.sem, 'Animation styles');
  eq([shapes(motion).length, f.host.animations.find((s) => s.id === shapes(motion)[1][1].animationStyleId)?.name, words(row(motion, 'Dialog/enter/panel')), words(row(motion, 'State/hover'))[1].includes('Style guide only')],
    [31, 'Dialog/enter/panel/default', ['Dialog/enter/panel', 'The panel fades in and scales up from 96%. Plays Opacity · Scale. Reduced motion: The panel fades in quickly, with no scale.'], true], '1: a card for each motion style, playing it, and a row for every pattern');
  const cards = shapes(motion).map(([, n]) => n);
  ok(new Set(cards).size === 31 && new Set(cards.map((n) => n.animationStyleId)).size === 31 && !f.fc.findOne((n: Any) => n.animationStyleId), '1: #4943: each card plays its own style, and the part it is drawn from plays none');
  eq(sectionsOf(f.sem, 'Overlays'), ['Scrim', 'Veil'], '1: Scrim and Veil have a sheet of their own (#2964)');
  // REM off, aliases off: neither is said.
  await run(f, { tables: ['Space', 'Font weight roles'], rem: false, aliases: false });
  eq([words(row(section(f.sem, 'Space'), '200')), words(row(section(f.sem, 'Font weight roles'), 'strong'))], [['200', '16px'], ['strong', '700 · Bold']], '1: REM and aliases off, a row says the value alone');
}

// -- 2. arabic (#5818) ----------------------------------------------------------------------------------------------------
{
  const f = file('aurora', true), r = await run(f, { types: ['typography'] });
  eq([r.misses, r.unbound], [[], 0], '2: nothing missed');
  const type = section(f.sem, 'Text styles'), big = row(type, 'title/lg/strong'), [latin, arabic] = marks(big);
  eq(words(type.children[0].children[1]), ['Latin', 'Arabic'], '2: a head names the two');
  eq(words(big), ['lg/strong', '32px / 37px, 28px / 32px on mobile', '36px / 52px, 32px / 46px on mobile'], '2: one row a style, each script\'s own sizes and line heights under its sample');
  ok(latin.textStyleId === arabic.textStyleId && latin.characters === 'Harbor lights' && /^[\u0600-\u06FF ]+$/.test(arabic.characters), '2: both samples are in the one style');
  eq([Object.entries(arabic.explicitVariableModes).filter(([k]) => /script/.test(k)), Object.keys(latin.explicitVariableModes).filter((k) => /script/.test(k))], [[['VariableCollectionId:script', 'script:1']], []], '2: the Arabic one alone in the script\'s mode');
  ok(f.host.loaded.has('Noto Sans Arabic|Bold') && f.host.loaded.has('Noto Sans Arabic|Regular'), '2: whose fonts are loaded first');
  ok(columnOf(f.sem, 'Type')[1][1].endsWith('Arabic is set in Noto Sans Arabic, with no letter spacing, which would break the joins between letters.'), '2: the note names the Arabic font and says what changes in it');
  ok(!columnOf(f.sem, 'Type')[1][1].includes('JetBrains Mono'), '2: and not the code font, which is the same in both scripts');
  ok(!(await tablesIn(f)).some((t) => /script/i.test(t.title)), '2: the hidden script variables draw no table');
  // Another Arabic size alone makes the table due: it is read for a change as Latin is.
  eq(await due(f), [], '2: drawn, nothing is due');
  const v = f.host.vars.find((x) => /script-fluid\/arabic\/size\/title\/lg$/.test(x.name))!;
  v.valuesByMode['type-sets:0'] = 38;
  eq(await due(f), ['Text styles'], '2: an Arabic size that changes makes it due');
  // Turned off again: the row is Latin alone, and the words on Arabic go with it.
  const off = file('aurora'), was = f.host;
  was.vars.splice(0, was.vars.length, ...off.host.vars); was.cols.splice(0, was.cols.length, ...off.host.cols); was.styles.splice(0, was.styles.length, ...off.host.styles);
  await run(f, { types: ['typography'] });
  eq([columnOf(f.sem, 'Type')[1][1].includes('Arabic'), marks(row(section(f.sem, 'Text styles'), 'title/lg/strong')).length], [false, 1], '2: with Arabic off again, its sample and its text go');
}

// -- 3. what it costs -----------------------------------------------------------------------------------------------------
{
  const f = file(), cost = async (tables: string[]): Promise<number> => { const was = f.host.writes; await run(f, { tables }); return f.host.writes - was; };
  await run(f);
  const per = async (title: string, rows: number): Promise<number> => (await cost([title])) / rows;
  const each = { style: await per('Text styles', 51), bar: await per('Space', 19), step: await per('Primary', 20), shape: await per('Radius', 10) };
  // The old rows' removal and the section's own marks are in these.
  ok(each.style <= 12 && each.bar <= 26 && each.step <= 4 && each.shape <= 33, `3: writes a row, a rerun's: a text style 12, a bar 26, a palette step 4, one on a stage 33 at most (${Object.entries(each).map(([k, n]) => `${k} ${n.toFixed(1)}`).join(', ')})`);
  const layers = [f.prim, f.sem, f.grids].flatMap((p) => p.findAll((n: Any) => n.type === 'INSTANCE'));
  ok(layers.length <= 1030, `3: every sheet and the card together are about 1,000 instances, where the tables were 6,826 cells (${layers.length})`);
  let yields = 0;
  await run(f, { tables: ['Radius'] }, { yieldTo: async () => { yields++; } });
  ok(yields >= 3, `3: a stage of ten hands back to Figma as it goes (${yields} times)`);
}

// -- 4. a file with today's tables ----------------------------------------------------------------------------------------
/** A table of the look before: a frame marked as Prism3's own, in a group's grid. */
const mark = (n: Any, k: string, v: string): void => n.setSharedPluginData('prism3', `prism3-style-guide${k}`, v);
const oldGroup = (f: File, p: Any, id: string, title: string, y: number, form = 'Style guides'): { frame: Any; grid: Any } => {
  const g = f.host.api.createFrame(), grid = f.host.api.createFrame();
  g.name = `${form} — ${title}`; p.appendChild(g); g.x = 100; g.y = y; g.resize(4000, 900);
  grid.name = 'Guides'; grid.layoutMode = 'GRID'; g.appendChild(grid);
  mark(grid, '-part', 'guides'); mark(g, '-group', id); mark(g, '-group-title', title); mark(g, '-group-mark', `${p.id}|${g.id}`); mark(g, '-group-at', `100,${y}`);
  return { frame: g, grid };
};
const oldTable = async (f: File, p: Any, key: string, title: string, g: { frame: Any; grid: Any }, rows: string[] = ['x']): Promise<Any> => {
  const t = f.host.api.createFrame(), cell = f.host.api.createText();
  t.name = `Style guide — ${title}`; cell.characters = `${title} cell`;
  t.appendChild(cell); g.grid.appendChild(t);
  mark(t, '', key); mark(t, '-mark', `${p.id}|${t.id}`); mark(t, '-in-group', g.frame.id); mark(t, '-title', title); mark(t, '-rows', JSON.stringify(Object.fromEntries(rows.map((n) => [n, { name: n, values: {} }]))));
  mark(t, '-print', `2:${await fingerprintOf(t, { bindings: true, overrides: true, measured: true })}`);
  return t;
};
{
  const f = file('aurora'), keys = new Map((await tablesIn(f)).map((t) => [t.title, t.key]));
  // Each of the ten groups the look before had, as Prism3 stacked them, and every table it held.
  const BEFORE: [Any, string, string, string[]][] = [
    [f.prim, 'palettes', 'Palettes', ['Primary', 'Neutral']], [f.prim, 'dimensions', 'Dimensions', ['Dimension', 'Radius', 'Opacity']], [f.prim, 'primitive-fonts', 'Fonts', ['Font family', 'Font size']],
    [f.sem, 'space-size', 'Space & size', ['Space', 'Icon size']], [f.sem, 'borders', 'Borders', ['Border width']], [f.sem, 'semantic-fonts', 'Fonts', ['Font weight roles', 'Text styles']],
    [f.sem, 'effect-styles', 'Effect styles', ['Effect styles']], [f.sem, 'gradient-styles', 'Gradient styles', ['Gradient styles']], [f.grids, 'grids', 'Grids', ['Grid styles']], [f.grids, 'containers', 'Containers', ['Container']]];
  const old = new Map<string, Any>(), groups: Any[] = [];
  for (const [i, [p, id, title, tables]] of BEFORE.entries()) {
    const g = oldGroup(f, p, id, title, i * 1200);
    groups.push(g.frame);
    for (const t of tables) old.set(t, await oldTable(f, p, keys.get(t)!, t, g, t === 'Radius' ? ['ads/radius/sm', 'ads/radius/md'] : ['x']));
  }
  old.get('Space').children[0].characters = 'Our own note';
  const before = [f.prim, f.sem, f.grids].map(print);
  eq((await due(f)).sort(), [...old.keys()].sort(), '4: every table of the look before is due');
  eq([f.prim, f.sem, f.grids].map(print), before, '4: and asking changes nothing');
  const r = await run(f);
  eq([r.swapped, r.relocated?.map((m) => m.table)], [{ removed: old.size - 1, kept: ['Style guide — Space'] }, ['Style guide — Radius']], '4: all are replaced but the one a designer changed, the radii having moved to their page first');
  ok(groups.every((g) => g.removed), `4: no group of the look before is left (${groups.filter((g) => !g.removed).map((g) => g.name).join(', ')})`);
  const kept = named(f.sem, 'Earlier docs');
  ok(!!kept?.findOne((n: Any) => n === old.get('Space')) && old.get('Space').children[0].characters === 'Our own note' && !!section(section(f.sem, 'Space and size'), 'Space'), '4: that one is in Earlier docs, with its note, beside a new Space');
  eq([across(f.prim), across(f.grids), await due(f)], [['Palettes', 'Dimensions', 'Fonts'], ['Grids and layouts'], []], '4: the sheets stand in their place, and nothing is due');
  eq([f.prim.children.map((n: Any) => n.y), Math.min(...f.prim.children.map((n: Any) => n.x))], [[0, 0, 0], 100], '4: where the first group was');
}

{
  // A radius table a designer had dragged out of its group: Prism3 moves it to its page, and it is still theirs.
  const f = file('aurora'), key = (await tablesIn(f)).find((t) => t.title === 'Radius')!.key, g = oldGroup(f, f.prim, 'dimensions', 'Dimensions', 0);
  const theirs = await oldTable(f, f.prim, key, 'Radius', g, ['ads/radius/sm']);
  f.prim.appendChild(theirs); theirs.x = 6000; theirs.y = 300;
  const r = await run(f, { tables: [key] });
  eq([r.relocated?.length, r.swapped, theirs.removed, named(f.sem, 'Earlier docs')?.findAll((n: Any) => n === theirs).length], [1, { removed: 0, kept: ['Style guide — Radius'] }, false, 1], '4: a radius table a designer had moved is kept when its page changes');
}

{
  // An old group goes with its last table only while it is as Prism3 left it. Each change below is made alone.
  const spaceKey = (await tablesIn(file())).find((t) => t.title === 'Space')!.key;
  /** Whether a run removed the group, with `change` made to it before: its frame, its header and its title's text. */
  const after = async (change: (g: Any, head: Any, title: Any) => void): Promise<boolean> => {
    const f = file(), g = oldGroup(f, f.sem, 'space-size', 'Space & size', 0), head = f.host.api.createFrame(), title = f.host.api.createText();
    f.host.loaded.add('Inter|Regular');
    title.name = 'Title'; title.characters = 'Space & size'; head.appendChild(title); mark(head, '-part', 'group-header'); g.frame.insertChild(0, head);
    await oldTable(f, f.sem, spaceKey, 'Space', g);
    change(g.frame, head, title);
    await run(f, { tables: [spaceKey] });
    if (!section(f.sem, 'Space') || g.grid.removed !== g.frame.removed || (!g.grid.removed && g.grid.children.length)) throw new Error('the old table was not replaced');
    return g.frame.removed;
  };
  ok(await after(() => undefined), '4: a group as Prism3 left it goes with its last table');
  const HANDS: [string, (g: Any, head: Any, title: Any) => void][] = [
    ['its title retyped', (_g, _h, t) => { t.characters = 'Our spacing'; }], ['its layer renamed', (g) => { g.name = 'Our spacing'; }], ['a note on it', (g) => { g.annotations = [{ label: 'Ask first' }]; }],
    ['a link on it', (g) => { g.reactions = [{}]; }], ['locked', (g) => { g.locked = true; }], ['a dev status', (g) => { g.devStatus = { type: 'READY_FOR_DEV' }; }],
    ['a note on its header', (_g, h) => { h.annotations = [{ label: 'Ask first' }]; }], ['a web link on its title', (_g, _h, t) => { t.hyperlink = { type: 'URL', value: 'https://example.com' }; }],
  ];
  for (const [what, change] of HANDS) ok(!(await after(change)), `4: a group with ${what} is kept`);
}

// -- 5. a rerun, a theme, and a hand ---------------------------------------------------------------------------------------
{
  const f = file();
  await run(f);
  const all = [f.prim, f.sem, f.grids], before = all.map(print);
  const r = await run(f);
  eq([all.map(print).map((x, i) => x === before[i]), r.tables.every((t) => t.status === 'updated'), await due(f)], [[true, true, true], true, []], '5: a rerun of an unchanged file draws the same sheets');
  const free = async (): Promise<string[]> => { const names = new Set((await untouchedTables(f.host.pages)).map((t) => t.name.replace('Style guide — ', ''))); return (await tablesIn(f)).map((t) => t.title).filter((t) => !names.has(t)); };
  eq(await free(), [], '5: nothing reads as changed by hand');
  // A theme moves the values the shapes are bound to: Figma redraws them, and no one edited them.
  for (const [title, field, to] of [['Control height', 'height', 60], ['Icon size', 'width', 99], ['Border width', 'strokeWeight', 9], ['Opacity', 'opacity', 0.5]] as const) {
    const [, n] = shapes(section(title === 'Opacity' ? f.prim : f.sem, title))[1];
    n._own[field] = to;
  }
  for (const k of ['topLeftRadius', 'cornerRadius']) shapes(section(f.sem, 'Radius'))[1][1]._own[k] = 30;
  eq(await free(), [], '5: a value a theme moved is not a hand edit');
  // A designer's own: a shape given a fixed size, a caption, a sample in another style, a bar in another color.
  shapes(section(f.sem, 'Icon size'))[0][1].cornerRadius = 12;
  section(f.sem, 'Radius').findOne((n: Any) => n.name === 'Caption').characters = 'square';
  marks(row(section(f.sem, 'Text styles'), 'body/md/default'))[0].textStyleId = f.host.styles[0].id;
  marks(row(section(f.sem, 'Space'), '200'))[0].fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  eq((await free()).sort(), ['Icon size', 'Radius', 'Space', 'Text styles'], '5: a corner, a caption, a sample and a bar changed by hand each are');
}

// -- 6. layer names (#4318) -----------------------------------------------------------------------------------------------
{
  const f = file(), g = oldGroup(f, f.sem, 'earlier', 'Earlier docs', 0), mine = oldGroup(f, f.prim, 'dimensions', 'Dimensions', 0), theirs = oldGroup(f, f.prim, 'palettes', 'Palettes', 2000);
  // Each holds something of a designer's, so a run leaves it.
  for (const x of [g, mine, theirs]) { const n = f.host.api.createFrame(); n.name = 'A note'; x.frame.appendChild(n); }
  theirs.frame.name = 'Our palettes';
  await run(f, { tables: ['Space', 'Dimension'] });
  eq([mine.frame.name, theirs.frame.name], ['Style guide — Dimensions', 'Our palettes'], '6: a group named the old way takes the one form, and one a designer named keeps its name');
  ok([f.prim, f.sem].every((p) => p.findAll((n: Any) => /^Style guides — /.test(n.name)).every((n: Any) => n === g.frame)), '6: no layer is left in the other form');
}

// -- 7. what Figma won't do ------------------------------------------------------------------------------------------------
{
  // #6683: a sample Figma binds and then shows at another size or weight is named, by its row.
  const s = file(), idOf = (end: string): string => s.host.vars.find((v) => v.name.endsWith(end))!.id, size = idOf('core/font/size/144'), weight = idOf('core/font/weight/700');
  s.host.holds = (own) => { if (own.boundVariables?.fontSize?.id === size) own.fontSize = 18; if (own.boundVariables?.fontWeight?.id === weight) own.fontName = { family: 'Inter', style: 'Regular' }; };
  const kept = await run(s, { tables: ['Font size', 'Font weight'] });
  eq([kept.unbound, kept.misses.filter((m) => /144|700/.test(m)).length, styleGuideSummary(kept).ok], [2, 2, false], `7: #6683: a sample that isn't at its row's size or weight is a miss, by name (${kept.misses.join(' / ')})`);
}
{
  const f = file('aurora', true);
  f.host.refuse.add('Noto Sans Arabic|Bold');
  const r = await run(f, { types: ['typography'] });
  ok(r.misses.includes('Noto Sans Arabic Bold unavailable') && r.unbound > 0 && !styleGuideSummary(r).ok, `7: an Arabic font this Figma lacks is named, and the run is not a pass (${r.unbound}; ${r.misses.join(' / ').slice(0, 200)})`);
  // #6865: drawn with specimens unbound for a font this Figma lacks: the reason is one sentence, naming the font, apart from
  // `ok`. MUTATIONS, each failing by name here: the font not kept (`lacked`) → `7: #6865 why`; `short` set with a table failed
  // or skipped → `7: #6865 a skipped table`.
  const v = styleGuideSummary(r), n = r.noFont?.specimens ?? 0;
  ok(n > 0 && n === r.unbound && v.short === `The sheets are drawn, but ${n} specimens aren’t bound to their tokens because Figma can’t load Noto Sans Arabic Bold` && v.lines[0] === v.short,
    `7: #6865 why: the result says first, in a sentence, how many specimens are unbound and which font is missing (${v.short})`);
  eq([styleGuideSummary({ ...r, stopped: { done: 1, total: 9 } }).short, styleGuideSummary({ ...r, unmatched: ['Nowhere'] }).short], [undefined, undefined],
    '7: #6865 a stopped run, or a named table not found, is not said to have drawn its sheets');
  eq([styleGuideSummary({ ...r, tables: [...r.tables, { key: 'k', title: 't', page: 'p', status: 'skipped', reason: 'no-page' }] }).short, styleGuideSummary({ ...r, tables: [...r.tables, { key: 'k', title: 't', page: 'p', status: 'failed', reason: 'x' }] }).short, styleGuideSummary({ ...r, tables: [] }).short],
    [undefined, undefined, undefined], '7: #6865 a skipped table, a failed one, or none drawn is still a failure');

  // #6873: a face Figma stands in for the Arabic font is loaded once Figma names it. Mutation: `pinScript` called with no `withFaces`.
  const h = file('aurora', true);
  h.host.standIn = { mode: 'script:1', face: 'Noto Sans|SemiBold' };
  const drew = await run(h, { types: ['typography'] }).then((x) => x.misses.join(), (e: Error) => e.message);
  eq([drew, h.host.loaded.has('Noto Sans|SemiBold')], ['', true], '7: #6873: the Arabic sample is drawn with the face Figma asks for');
  const g = file();
  g.host.effects.push({ id: 'S:gone', name: 'shadow/gone', description: '', effects: g.host.effects[0].effects });
  const real = g.host.api;
  const r2 = await runStyleGuide({ ...real, root: real.root, getLocalEffectStylesAsync: async () => [...g.host.effects, { id: 'S:nowhere', name: 'shadow/nowhere', effects: [] }] } as Any, null, { types: ['shadow'] }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(real, g.fc, want) });
  ok(r2.unbound === 1 && r2.misses.some((m) => m === '1 effect style is not bound to its style (Effect styles: shadow/nowhere)'), `7: a style Figma won't apply is named by where it is (${r2.misses.join(' / ')})`);
}

{
  // #2261: one table is "1 table".
  const f = file();
  f.sem.remove?.(); f.host.pages.splice(f.host.pages.indexOf(f.sem), 1);
  const one = styleGuideSummary(await run(f, { tables: ['Space'] })).summary;
  ok(one.includes('1 table skipped'), `7: #2261: one table skipped for a missing page reads "1 table skipped" (${one})`);
  const g = file(), none = styleGuideSummary(await run(g, { tables: ['Space'] }, { parts: async () => null })).summary;
  ok(none.includes('1 table skipped') && !g.sem.children.length, `7: #2261: and so does one skipped for want of the parts, which leaves no sheet (${none})`);
}

// -- 8. a run of chosen tables ---------------------------------------------------------------------------------------------
{
  // #2269: sheets started by a run of a few tables stand clear of what the page holds, and of each other.
  const f = file(), note = f.host.api.createFrame();
  note.name = 'A designer\'s frame'; f.sem.appendChild(note); note.x = 0; note.y = 0; note.resize(3000, 1200);
  await run(f, { tables: ['Space', 'Radius', 'Text styles'] });
  const box = f.sem.children.map((n: Any) => [n.x, n.y, n.x + n.width, n.y + n.height]);
  const hit = box.some((a: number[], i: number) => box.some((b: number[], j: number) => j > i && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]));
  ok(box.length === 5 && !hit, `8: #2269: three sheets and the card started by one filtered run overlap nothing (${JSON.stringify(box)})`);
}

if (failed) { console.error(`${failed} of ${ran} FAILED`); process.exit(1); }
console.log(`all passed — ${ran} assertions executed`);
