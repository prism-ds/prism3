/**
 * THE OVERVIEW SHEET (#4488, PR 8), drawn by the real `runStyleGuide` into `docs-shim.ts` over brands' committed emission.
 *
 *   npx tsx apps/plugin/test-style-guide-overview.ts
 *
 *   1. WHAT IS DRAWN: first among the sheets, 2200 wide on the brand's page color, its note in a column, seven sections;
 *      every paint a variable; each shape bound to what it shows; a movement's bar in proportion to its time.
 *   2. THE CARD'S COMPONENTS: the file's own button, badge and divider where Prism3 built them, the buttons on the inverse
 *      card on the inverse surface; none where the file has none, or the set is a person's own.
 *   3. CHOSEN, LEFT OUT, OLDER FILES: one section alone; none when not chosen; a file without the sheet lists it as not drawn.
 *   4. KEPT CURRENT AND KEPT: a changed value makes its section due; a rebuilt component is no edit; a person's word is one.
 *   5. OTHER FILES: one mode, dark first, an added brand, Arabic, a font this computer lacks.
 *
 * INDEPENDENCE (docs/34): the section names, their order, the sizes and the variable names are typed here from the approved
 * drawing and Harbor's emission, never read from the planner. BY-NAME MUTATIONS, each proven red and restored, are in the PR.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, brandTheme, parseDesignMd, resolveAllModes, type BrandInput } from '@prism3/engine';
import { DocsHost, arabicFiles, standInComponents, themedFile, wholeFile } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { behindSections, catalogFor, readCatalog, runStyleGuide, untouchedTables } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine');
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 600)})`);

const FC = '↳ File Components', PRIM = '↳ Primitive tokens', SEM = '↳ Semantic tokens';
const inputOf = (b: string): BrandInput => parseDesignMd(readFileSync(join(ENGINE, 'examples', `${b}.design.md`), 'utf8')).input;
const emitted = (brand: string, over: Record<string, Any> = {}) => (f: string): Any => over[f] ?? JSON.parse(readFileSync(join(ENGINE, 'out/figma', brand, f), 'utf8'));
interface File { host: DocsHost; fc: Any; sem: Any; input: BrandInput }
const fileOf = (host: DocsHost, input: BrandInput): File => {
  const [fc, , sem] = [FC, PRIM, SEM, '↳ Grids & layouts'].map((n) => host.page(n));
  return { host, fc, sem, input };
};
const harbor = (modes?: string[], over?: Record<string, Any>): File => fileOf(wholeFile(emitted('harbor', over), modes), inputOf('harbor'));
const PARTS = ['use', 'palette', 'type', 'space', 'shape', 'depth', 'motion'];
const OVERVIEW = PARTS.map((p) => `overview|overview-sheet|${p}`);
const run = (f: File, options: StyleGuideOptions = { tables: OVERVIEW }) =>
  runStyleGuide(f.host.api, resolveAllModes(brandTheme(f.input)), options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want), brand: 'Harbor' });
const catalog = async (f: File) => {
  const a = f.host.api, read = await readCatalog(a.variables, a.getLocalTextStylesAsync, { effect: a.getLocalEffectStylesAsync, paint: a.getLocalPaintStylesAsync, grid: a.getLocalGridStylesAsync });
  return catalogFor(read.catalog, resolveAllModes(brandTheme(f.input)), true, f.host.pages, await behindSections(f.host.pages));
};
const due = async (f: File): Promise<string[]> => (await catalog(f)).tables.filter((t) => t.drawn === 'changed').map((t) => t.title);
const sheetOf = (f: File): Any => f.sem.children.find((n: Any) => n.name === 'Style guide — Overview');
const all = (n: Any): Any[] => (n ? [n, ...(n.findAll(() => true) as Any[])] : []);
const named = (n: Any, name: string): Any[] => all(n).filter((x) => x.name === name);
const sectionsOf = (sheet: Any): Any[] => named(sheet, 'Sections')[0]?.children ?? [];
const texts = (n: Any): string[] => all(n).filter((x) => x.type === 'TEXT' && x.visible !== false).map((x) => x.characters);
const varName = (f: File, id: unknown): string => f.host.vars.find((v) => v.id === id)?.name ?? '?';
const painted = (f: File, paints: Any): string => varName(f, paints?.[0]?.boundVariables?.color?.id);
const bound = (f: File, n: Any, field: string): string => varName(f, n?.boundVariables?.[field]?.id);
/** The shapes of one section: what each example on its stage shows, by its caption. */
const shapes = (sheet: Any, title: string): { caption: string; shape: Any }[] => {
  const s = sectionsOf(sheet).find((x) => x.name === `Style guide — Overview, ${title}`);
  return named(s, 'Stage').flatMap((stage) => stage.children.map((box: Any) => ({ caption: texts(box).at(-1)!, shape: box.children[0] })));
};

// ── 1. What is drawn ──────────────────────────────────────────────────────────────────────────────────────────────
{
  const f = harbor(), r = await run(f, { tables: [...OVERVIEW, 'Text', 'Background'] });
  eq([r.tables.filter((t) => t.status !== 'created'), r.misses], [[], []], '1: every section and both color tables are created, nothing missed');
  const row = f.sem.children.filter((n: Any) => n.visible !== false).sort((a: Any, b: Any) => a.x - b.x).map((n: Any) => n.name);
  eq(row, ['How to read these', 'Style guide — Overview', 'Style guide — Color'], '1: the Overview is first among the sheets, after the card');
  const sheet = sheetOf(f);
  eq(sheet.width, 2200, '1: the sheet is 2200 wide');
  eq(painted(f, sheet.fills), 'hds/color/background/primary', '1: on the brand’s own page color');
  const body = named(sheet, 'Body')[0];
  eq(body.children.map((n: Any) => [n.name, n.width]), [['Notes', 400], ['Sections', 1560]], '1: its note in a column beside the sections');
  ok(texts(sheet).includes('Harbor at a glance. The other sheets hold the names and values.'), '1: the header names the brand');
  eq(sectionsOf(sheet).map((s: Any) => s.name.replace('Style guide — Overview, ', '')), ['in use', 'palette', 'type', 'space', 'shape', 'depth', 'motion'], '1: seven sections, in the drawing’s order');
  const literal = all(sheet).flatMap((n) => [...(Array.isArray(n.fills) ? n.fills : []), ...(Array.isArray(n.strokes) ? n.strokes : [])].filter((p: Any) => p.visible !== false && !p.boundVariables?.color).map(() => n.name));
  eq(literal, [], '1: every paint on the sheet is a variable');

  const ramps = shapes(sheet, 'palette');
  eq(ramps.map((x) => x.caption), ['Primary', 'Neutral', 'Sand', 'Success', 'Warning', 'Info', 'Danger'], '1: a ramp a solid color family, the see-through ones and black and white left out');
  eq([ramps[0].shape.children.length, painted(f, ramps[0].shape.children[0].fills), painted(f, ramps[0].shape.children.at(-1).fills)], [20, 'hds/core/palette/primary/025', 'hds/core/palette/primary/950'], '1: each step bound to its variable, light to dark');
  eq([ramps[0].shape.children[0].height, ramps[1].shape.children[0].height], [160, 80], '1: a brand color taller');
  const spaces = shapes(sheet, 'space');
  eq([spaces[0].caption, spaces.at(-1)!.caption], ['2', '96'], '1: space from 2 to 96, the steps under 2 left out');
  eq([bound(f, spaces[0].shape, 'width'), bound(f, spaces[0].shape, 'height')], ['hds/space/025', 'hds/space/025'], '1: a space is a square bound to its step');
  const corners = shapes(sheet, 'shape');
  eq([corners.map((x) => x.caption).slice(0, 3), corners.filter((x) => x.caption.includes('/')).length], [['none', 'sm', 'md'], 0], '1: the corners of the radius scale, not the control’s names for them');
  eq(bound(f, corners[2].shape, 'topLeftRadius'), 'hds/radius/md', '1: each bound to its variable');
  const depth = shapes(sheet, 'depth');
  eq([depth.map((x) => x.caption), depth[0].shape.effectStyleId === f.host.effects.find((e) => e.name === 'shadow/xs')!.id], [['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'inset'], true], '1: each shadow of the light page, by its style');
  const bars = shapes(sheet, 'motion');
  eq([bars[0].caption, bars.at(-1)!.caption, bars.length], ['instant · 65 ms', 'longest · 1690 ms', 9], '1: how long each movement lasts, shortest first, no loop and no reduced time');
  eq([bars[1].shape.children[0].width, bars.at(-1)!.shape.children[0].width].map(Math.round), [92, 1200], '1: each bar in proportion to its time');
  const type = sectionsOf(sheet)[2];
  eq(texts(type).filter((t) => ['Display', 'Title', 'Body'].includes(t)), ['Display', 'Title', 'Body'], '1: three voices of type');
  const styleOf = new Map(f.host.styles.map((s) => [s.id, s.name]));
  eq(all(type).filter((n) => n.type === 'TEXT' && n.characters === 'Harbor lights').map((n) => styleOf.get(n.textStyleId)), ['display/2xl/strong', 'title/xl/strong', 'body/lg/default'], '1: each in its text style');
  eq(texts(sectionsOf(sheet)[0]).filter((t) => t === 'Evening ferry').length, 2, '1: the card, on the page and on the inverse surface');
}

// ── 2. The card's components ──────────────────────────────────────────────────────────────────────────────────────
{
  const f = harbor();
  const sets = standInComponents(f.host, f.fc);
  eq((await run(f)).misses, [], '2: nothing missed');
  const [light, inverse] = shapes(sheetOf(f), 'in use').map((x) => x.shape);
  const live = (card: Any): string[] => all(card).filter((n) => n.type === 'INSTANCE' && n.mainComponent?.parent && ['button', 'badge', 'divider'].includes(n.mainComponent.parent.name)).map((n) => `${n.mainComponent.parent.name}: ${n.mainComponent.name}`);
  eq(live(light), ['badge: type=status, style=contained', 'divider: orientation=horizontal, inset=none', 'button: appearance=filled, size=medium, surface=default, state=rest', 'button: appearance=outline, size=medium, surface=default, state=rest'],
    '2: the file’s own badge, divider and buttons');
  eq(live(inverse), ['button: appearance=filled, size=medium, surface=inverse, state=rest', 'button: appearance=outline, size=medium, surface=inverse, state=rest'], '2: the inverse card’s buttons on the inverse surface, and no badge or divider');
  eq(texts(light).filter((t) => ['New', 'Book a seat', 'Timetable'].includes(t)), ['New', 'Book a seat', 'Timetable'], '2: with their own words');
  eq([bound(f, light, 'topLeftRadius'), painted(f, light.fills), painted(f, inverse.fills)], ['hds/radius/lg', 'hds/color/foreground/raised', 'hds/color/inverse/background/secondary'], '2: the card’s corners and grounds are the brand’s');

  // A component rebuilt at another size, or a layer in it locked by its builder, is no edit to the sheet.
  const inUse = async (): Promise<boolean> => (await untouchedTables(f.host.pages)).some((t) => t.name === 'Style guide — Overview, in use');
  ok(await inUse(), '4: a section just drawn is as Prism3 left it');
  const button = all(light).find((n) => n.type === 'INSTANCE' && n.mainComponent?.parent === sets.button);
  button.resize(200, 60); button.children[0].locked = true;
  light.resize(440, 500);
  ok(await inUse(), '4: a component that grew, and what hugs it, is no edit');
  button.children[0].locked = false;
  const title = all(light).find((n) => n.type === 'TEXT' && n.characters === 'Evening ferry');
  title.characters = 'Morning ferry';
  ok(!(await inUse()), '4: a word a person retyped is one');
}
{
  const f = harbor();
  standInComponents(f.host, f.fc);
  // A person's own set under the name: no stamp of Prism3's.
  for (const n of f.host.pages[0].findAll((x: Any) => x.type === 'COMPONENT') as Any[]) n.setSharedPluginData('prism3', 'memberStamp', '');
  await run(f);
  const cards = shapes(sheetOf(f), 'in use').map((x) => x.shape);
  eq([all(cards[0]).filter((n) => n.name === 'Buttons').length, texts(cards[0])], [0, ['Evening ferry', 'Leaves the north pier at 18:40, every day until March.']], '2: a set Prism3 didn’t build stays out, and the card stands without one');
}

// ── 3. Chosen, left out, an older file ────────────────────────────────────────────────────────────────────────────
{
  const f = harbor();
  await run(f, { tables: ['overview|overview-sheet|palette'] });
  eq(sectionsOf(sheetOf(f)).map((s: Any) => s.name), ['Style guide — Overview, palette'], '3: one section chosen draws one section');
  const g = harbor();
  await run(g, { tables: ['Text'] });
  eq(sheetOf(g), undefined, '3: not chosen, no Overview');
  const c = await catalog(g);
  eq([c.collections[0].name, c.collections[0].items.map((i) => i.name)], ['Overview', ['In use', 'Palette', 'Type', 'Space', 'Shape', 'Depth', 'Motion']], '3: Docs lists its sections first');
  eq(c.tables.filter((t) => t.group === 'overview').map((t) => t.drawn ?? 'not drawn'), Array(7).fill('not drawn'), '3: in a file without it, each section is listed as not drawn, as a new sheet’s are');
  ok(c.collections.slice(1).flatMap((x) => x.items).every((i) => c.tables[i.table]?.group !== 'overview'), '3: and no variable is listed under it in place of its own sheet');
}

{
  // A file whose sheets were drawn before there was an Overview, and Update file draws only its sections. The sheets there
  // make room beside it: none moves down.
  const f = harbor();
  await run(f, { tables: ['Text', 'Background'] });
  const where = (): Record<string, [number, number]> => Object.fromEntries(f.sem.children.map((n: Any): [string, [number, number]] => [n.name.replace('Style guide — ', ''), [n.x, n.y]]).sort((a: [string, unknown], b: [string, unknown]) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  // Heights as Figma would lay them out; this host has no layout.
  for (const n of f.sem.children) n.resize(n.width, 3000);
  eq(where(), { Color: [760, 0], 'How to read these': [0, 0] }, '3: an older file holds the card and its sheets');
  await run(f);
  eq(where(), { Color: [3160, 0], 'How to read these': [0, 0], Overview: [760, 0] }, '3: the Overview takes the first place, and no sheet moves down');
}

// ── 4. Kept current ───────────────────────────────────────────────────────────────────────────────────────────────
{
  const f = harbor();
  await run(f);
  eq(await due(f), [], '4: a fresh sheet is current');
  const v = f.host.vars.find((x) => x.name === 'hds/core/palette/sand/500')!;
  v.valuesByMode = { [Object.keys(v.valuesByMode)[0]]: { r: 1, g: 0, b: 0, a: 1 } };
  eq(await due(f), ['Overview, palette'], '4: a changed color makes the palette due, and nothing else');
  const t = f.host.vars.find((x) => x.name === 'hds/motion/duration-ms/130')!;
  t.valuesByMode = { [Object.keys(t.valuesByMode)[0]]: 0.2 };
  eq(await due(f), ['Overview, palette', 'Overview, motion'], '4: a changed duration makes motion due');
  await run(f);
  eq([await due(f), shapes(sheetOf(f), 'motion')[1].caption], [[], 'fast · 200 ms'], '4: and the run draws it');
  eq(sheetOf(f).width, 2200, '4: a second run leaves the sheet at its width');
  eq(named(sheetOf(f), 'Notes').length, 1, '4: with one column');
}

{
  // The Overview's type rows show styles the Type sheet shows too. A note on one stays its own when it leaves the Overview.
  const f = harbor(), both: StyleGuideOptions = { tables: [...OVERVIEW, 'Text styles'] };
  await run(f, both);
  const display = (): Any => named(sectionsOf(sheetOf(f))[2], 'display/2xl/strong').find((n) => n.type === 'INSTANCE');
  display().annotations = [{ label: 'Ours' }];
  await run(f, both);
  eq(display().annotations.map((n: Any) => n.label), ['Ours'], '4: a note on a type row is carried to its redrawn row');
  // The display voice moves to the next size down, so this style is on the Type sheet alone.
  const style = f.host.styles.find((s) => s.name === 'display/2xl/strong')!, size = f.host.vars.find((v) => v.id === (style.boundVariables as Any).fontSize.id)!;
  size.valuesByMode = Object.fromEntries(Object.keys(size.valuesByMode).map((m) => [m, 200]));
  const r = await run(f, both);
  eq([f.sem.findAll((n: Any) => (n.annotations ?? []).length).length, (r.notKept ?? []).map((n) => [n.row, n.why])], [0, [['display/2xl/strong', 'its row is gone']]],
    '4: and when its style leaves the Overview, the note is named and not moved to the Type sheet');
}

// ── 5. Other files ────────────────────────────────────────────────────────────────────────────────────────────────
for (const [what, modes] of [['one mode', ['light']], ['dark first', ['dark', 'light']]] as const) {
  const f = harbor([...modes]), r = await run(f);
  eq([r.tables.map((t) => t.status), r.misses, r.unbound], [Array(7).fill('created'), [], 0], `5: ${what}: every section drawn, everything bound`);
}
{
  const input = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3, f = fileOf(await themedFile(input), input), r = await run(f);
  eq([r.tables.filter((t) => t.status !== 'created'), r.unbound], [[], 0], '5: an added brand: drawn, everything bound');
  const layer = new Set(f.host.vars.filter((v) => (v as Any).hiddenFromPublishing && f.host.cols.find((c) => c.id === v.variableCollectionId)?.name === 'brand').map((v) => v.id));
  eq(all(sheetOf(f)).filter((n) => (n.fills ?? []).some?.((p: Any) => layer.has(p.boundVariables?.color?.id))).length, 0, '5: an added brand: nothing is bound to a brand’s own copy');
}
{
  const input = inputOf('aurora'), arabic = arabicFiles(brandTheme({ ...input, typography: { ...input.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } }));
  const f = fileOf(wholeFile(emitted('aurora', arabic)), input), r = await run(f);
  eq([r.misses, texts(sectionsOf(sheetOf(f))[2]).filter((t) => t === 'أضواء الميناء').length], [[], 3], '5: Arabic: each voice in both scripts');
}
{
  const f = harbor();
  f.host.refuse.add('Inter|Bold');
  const r = await run(f);
  eq([r.tables.map((t) => t.status), r.misses.some((m) => m.includes('Inter Bold unavailable'))], [Array(7).fill('created'), true], '5: a font this computer lacks: the sheet draws, and the font is named');
}

console.log(`${ran - failed}/${ran} passed`);
if (failed) process.exit(1);
