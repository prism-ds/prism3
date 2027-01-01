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
import { DocsHost, animationsOf, arabicFiles, standInComponents, themedFile, wholeFile } from './docs-shim';
import { ensureDocsParts, headerPart } from './src/docs-parts';
import { behindSections, catalogFor, readCatalog, runStyleGuide, untouchedTables } from './src/style-guide';
import { readPlaced } from './src/style-guide-placed';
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
  return catalogFor(read.catalog, resolveAllModes(brandTheme(f.input)), true, f.host.pages, await behindSections(f.host.pages, undefined, componentSets(f)));
};
/** The file's sets, as the plugin's own read of its components holds them. */
const componentSets = (f: File): unknown[] => f.host.pages.flatMap((p: Any) => p.findAllWithCriteria({ types: ['COMPONENT_SET'] }));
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
  eq([corners.map((x) => x.caption).slice(0, 3), corners.filter((x) => x.caption.includes('/')).length], [['none', 'hairline', 'sm'], 0], '1: the corners of the radius scale, not the control’s names for them');
  const radii = corners.map((x) => Number(Object.values(f.host.vars.find((v) => v.id === x.shape.boundVariables.topLeftRadius.id)!.valuesByMode)[0]));
  eq(radii, [...radii].sort((a, b) => a - b), '1: from square to round, by their values');
  eq(bound(f, corners.find((x) => x.caption === 'md')!.shape, 'topLeftRadius'), 'hds/radius/md', '1: each bound to its variable');
  const depth = shapes(sheet, 'depth');
  eq([depth.map((x) => x.caption), depth[0].shape.effectStyleId === f.host.effects.find((e) => e.name === 'shadow/xs')!.id], [['xs', 'sm', 'md', 'lg', 'xl', '2xl', 'inset'], true], '1: each shadow of the light page, by its style');
  const bars = shapes(sheet, 'motion');
  eq([bars[0].caption, bars.at(-1)!.caption, bars.length], ['instant · 65 ms', 'slowest · 1950 ms', 10], '1: how long each movement lasts, shortest first, no loop and no reduced time');
  eq([bars[1].shape.children[0].width, bars.at(-1)!.shape.children[0].width].map(Math.round), [80, 1200], '1: each bar in proportion to its time');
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

// ── 2b. Edit by edit: what a person does to a component or a box that holds it counts; what the component brings doesn't ──
{
  /** A drawn In use section, and whether Clean up would offer it as unchanged once `edit` has been done. */
  const offered = async (edit: (c: { light: Any; button: Any; layer: Any; section: Any; sets: Record<string, Any>; main: Any; f: File }) => void): Promise<boolean> => {
    const f = harbor(), sets = standInComponents(f.host, f.fc);
    await run(f);
    const light = shapes(sheetOf(f), 'in use')[0].shape;
    const button = all(light).find((n) => n.type === 'INSTANCE' && n.mainComponent?.parent === sets.button);
    const section = sectionsOf(sheetOf(f))[0];
    edit({ light, button, layer: button.children[0], section, sets, main: button.mainComponent, f });
    return (await untouchedTables(f.host.pages)).some((t) => t.name === 'Style guide — Overview, in use');
  };
  ok(await offered(() => undefined), '6: a section just drawn is as Prism3 left it');
  const red = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  const mine: [string, Parameters<typeof offered>[0]][] = [
    ['the card resized', ({ light }) => light.resize(700, light.height)],
    ['the section resized', ({ section }) => section.resize(900, section.height)],
    ['a placed button filled red', ({ button }) => { button.fills = red; }],
    ['a placed button at 30% opacity', ({ button }) => { button.opacity = 0.3; }],
    ['a note on a layer inside a button', ({ layer }) => { layer.annotations = [{ label: 'Ours' }]; }],
    ['a note on a placed button', ({ button }) => { button.annotations = [{ label: 'Ours' }]; }],
    ['a layer inside a button locked', ({ layer }) => { layer.locked = true; }],
    ['a layer inside a button filled red', ({ layer }) => { layer.fills = red; }],
    ['a layer inside a button hidden', ({ layer }) => { layer.visible = false; }],
    ['a layer inside a button set to another mode', ({ layer, f }) => { const c = f.host.cols.find((x) => x.name === 'color')!; layer.setExplicitVariableModeForCollection(c, c.modes[1].modeId); }],
    ['a button given a width of its own', ({ button }) => { button.layoutSizingHorizontal = 'FIXED'; button.resize(240, button.height); }],
    ['a button’s words retyped', ({ layer }) => { layer.characters = 'Pay now'; }],
    // As Figma swaps one: the layers follow the new variant, so only the variant tells.
    ['a button swapped to another variant', ({ button, sets }) => {
      const other = sets.button.children.find((m: Any) => m.name === 'appearance=outline, size=medium, surface=default, state=rest').createInstance();
      other.name = button.name;
      for (const k of ['prism3-style-guide-part']) other.setSharedPluginData('prism3', k, button.getSharedPluginData('prism3', k));
      other.setProperties(Object.fromEntries(Object.entries(button.componentProperties).map(([k, p]: [string, Any]) => [k, p.value])));
      button.parent.insertChild(button.parent.children.indexOf(button), other);
      button.remove();
    }],
    // An icon swapped for one that looks the same: only the property tells.
    ['a button’s icon swapped', ({ button }) => button._asInstance(button.mainComponent, { ...button.componentProperties, 'icon#9:9': { type: 'INSTANCE_SWAP', value: 'other' } })],
    // Figma lists these as changed on the instance, and no print of a table reads them.
    ['a button label’s text case', ({ layer }) => { layer.textCase = 'UPPER'; }],
    ['a button label’s letter spacing', ({ layer }) => { layer.letterSpacing = { unit: 'PIXELS', value: 2 }; }],
    ['a button label’s line height', ({ layer }) => { layer.lineHeight = { unit: 'PIXELS', value: 40 }; }],
    ['a button label’s text alignment', ({ layer }) => { layer.textAlignHorizontal = 'RIGHT'; }],
    ['a button’s label alignment', ({ button }) => { button.primaryAxisAlignItems = 'MAX'; }],
    ['a button’s clip content', ({ button }) => { button.clipsContent = !button.clipsContent; }],
    ['one side of a button’s stroke', ({ button }) => { button.strokeBottomWeight = 4; }],
    ['a field on no list, on a button', ({ button }) => { button.somethingFigmaAdds = 'on'; }],
    ['a field on no list, on a layer inside one', ({ layer }) => { layer.somethingFigmaAdds = 'on'; }],
    ['a button moved out of the line', ({ button }) => button.remove()],
    ['a button whose component can’t be read', ({ button }) => button._asInstance(null, button.componentProperties)],
  ];
  for (const [what, edit] of mine) ok(!(await offered(edit)), `6: ${what} is kept`);
  /** The same change to the component's layer and to the placed one, as a rebuild of the component reaches both. */
  const rebuilt = (n: Any, field: string, v: unknown): void => { n[field] = v; n._over.delete(field); };
  const theirs: [string, Parameters<typeof offered>[0]][] = [
    ['a rebuilt label color', ({ layer, main }) => { main.children[0].fills = red; rebuilt(layer, 'fills', red); }],
    ['a rebuilt letter spacing', ({ layer, main }) => { main.children[0].letterSpacing = { unit: 'PIXELS', value: 1 }; rebuilt(layer, 'letterSpacing', { unit: 'PIXELS', value: 1 }); }],
    ['a layer its builder locked', ({ layer, main }) => { main.children[0].locked = true; rebuilt(layer, 'locked', true); }],
    ['a note its builder left', ({ layer, main }) => { main.children[0].annotations = [{ label: 'Theirs' }]; layer.annotations = [{ label: 'Theirs' }]; }],
    ['a rebuilt height, and what hugs it', ({ button, main, light, section }) => { main.layoutSizingVertical = 'HUG'; button.resize(button.width, 60); light.resize(light.width, 500); light.parent.resize(light.parent.width, 600); section.resize(section.width, 900); }],
    ['a new variant axis', ({ sets }) => { for (const m of sets.button.children) m.name = `${m.name}, tone=plain`; }],
    ['a new property, at its default', ({ sets, button }) => {
      const id = sets.button.addComponentProperty('badge', 'BOOLEAN', false);
      button._asInstance(button.mainComponent, { ...button.componentProperties, [id]: { type: 'BOOLEAN', value: false } });
    }],
  ];
  for (const [what, edit] of theirs) ok(await offered(edit), `6: ${what} is no edit`);
  {
    // A component the host can't read, while the sheet is drawn and after: nothing can be told, so the section is kept.
    const g = harbor(), sets = standInComponents(g.host, g.fc);
    g.host.unreadable = (main) => main?.parent === sets.button;
    await run(g);
    ok(!(await untouchedTables(g.host.pages)).some((t) => t.name === 'Style guide — Overview, in use'), '6: a section whose component was never readable is kept');
  }
  const f = harbor();
  standInComponents(f.host, f.fc);
  await run(f);
  const light = shapes(sheetOf(f), 'in use')[0].shape;
  eq(light.effectStyleId, f.host.effects.find((e) => e.name === 'shadow/md')!.id, '6: the card casts the brand’s shadow');
  eq(f.host.styles.find((s) => s.id === all(light).find((n) => n.type === 'TEXT' && n.characters === 'Evening ferry').textStyleId)?.name, 'title/xl/strong', '6: its title is in the title style');
}
{
  // Components built after the sheet: the section is due, and the run places them.
  const f = harbor();
  await run(f);
  eq(await due(f), [], '7: without components the sheet is current');
  standInComponents(f.host, f.fc);
  eq(await due(f), ['Overview, in use'], '7: once they are built, In use is due');
  // It searches no page itself, and hands back between the sets it asks about.
  let searches = 0, turns = 0;
  const held = componentSets(f);
  for (const p of f.host.pages as Any[]) { const find = p.findAllWithCriteria; Object.defineProperty(p, 'findAllWithCriteria', { value: (c: Any) => { if (c.types.includes('COMPONENT_SET')) searches++; return find(c); }, configurable: true }); }
  await behindSections(f.host.pages, async () => { turns++; }, held.filter((s: Any) => s.name !== 'button'));
  const some = turns;
  turns = 0;
  await behindSections(f.host.pages, async () => { turns++; }, []);
  eq([searches, some >= 1, turns >= 3], [0, true, true], '7: with no search of its own, handing back set by set');
  await run(f);
  eq([await due(f), all(sheetOf(f)).filter((n) => n.name === 'Buttons').length], [[], 2], '7: and the run places them');
}
{
  // A sheet a person dragged away stays where it is, and nothing else moves down for the Overview.
  const f = harbor();
  await run(f, { tables: ['Text', 'Text styles'] });
  for (const n of f.sem.children) n.resize(n.width, 3000);
  const color = f.sem.children.find((n: Any) => n.name === 'Style guide — Color');
  color.x = 5000; color.y = 900;
  await run(f);
  const at = (name: string): [number, number] => { const n = f.sem.children.find((x: Any) => x.name === name); return [n.x, n.y]; };
  eq([at('How to read these'), at('Style guide — Overview'), at('Style guide — Type'), at('Style guide — Color')], [[0, 0], [760, 0], [3160, 0], [5000, 900]], '7: with a sheet moved by hand, no sheet moves down, and that one stays where it was put');
}
{
  // Ten tabs fit one line of a 1720 sheet: the gap between them closes up, by what the tabs themselves measure.
  const f = harbor();
  await ensureDocsParts(f.host.api, f.fc, [headerPart]);
  const main = f.fc.children.find((n: Any) => n.name === '_Docs-header');
  // Widths as Figma would measure them; this host has no layout.
  for (const t of all(main).filter((n) => /^Tab \d+$/.test(n.name))) t.resize(130, 27);
  f.host.animations = animationsOf(brandTheme(f.input));
  await run(f, {});
  const gapOn = (name: string): number => named(f.sem.children.find((n: Any) => n.name === name), 'Tabs')[0].itemSpacing;
  eq([gapOn('Style guide — Color'), gapOn('Style guide — Motion'), gapOn('Style guide — Overview')], [28, 28, 72], '8: ten tabs of 130 on a 1720 sheet close up to 28, and keep the part’s 72 where they fit');
  eq(named(f.host.pages.find((p: Any) => p.name === PRIM).children.find((n: Any) => n.name === 'Style guide — Palettes'), 'Tabs')[0].itemSpacing, 72, '8: and a page of three keeps it');
}

{
  // A field already listed when the sheet was drawn: its value is what tells. Asked of the reader itself.
  const f = harbor(), sets = standInComponents(f.host, f.fc);
  await run(f);
  const button = all(shapes(sheetOf(f), 'in use')[0].shape).find((n) => n.type === 'INSTANCE' && n.mainComponent?.parent === sets.button), label = button.children[0];
  const how = { look: () => [], stable: (v: unknown) => JSON.stringify(v) ?? '', fixed: () => false };
  const read = async (): Promise<string> => (await readPlaced(button, how)).edits.join();
  label.somethingFigmaAdds = 'one';
  const one = await read();
  label.somethingFigmaAdds = 'two';
  ok(one !== await read(), '6: a listed field on no list, changed again, reads differently');
  // Part of a label set in another case: Figma lists the text's runs, and no field of the layer's own.
  label._over.add('styledTextSegments');
  let cut = 'ORIGINAL', style = 'S:1', height = 20;
  const fake = { ...button, getMainComponentAsync: () => button.getMainComponentAsync(), id: button.id, name: button.name, type: 'INSTANCE', componentProperties: button.componentProperties, overrides: button.overrides,
    children: [Object.assign(Object.create(null), { id: label.id, type: 'TEXT', name: label.name, getStyledTextSegments: () => [{ start: 0, end: 4, characters: 'Book', textCase: cut, textStyleId: style, lineHeight: height }] })] };
  const runsOf = async (): Promise<string> => (await readPlaced(fake as never, how)).edits.find((e) => e.includes('~styledTextSegments'))!;
  const as = await runsOf();
  cut = 'UPPER';
  ok(as !== await runsOf(), '6: a run of a label set in another case reads differently');
  const styled = await runsOf();
  height = 40;
  eq(await runsOf(), styled, '6: a styled run’s line height is its style’s, which a theme moves');
  style = '';
  const bare = await runsOf();
  height = 60;
  ok(bare !== await runsOf(), '6: a run in no style has its line height read');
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
  const ramps = shapes(sheetOf(f), 'palette');
  const palettes = await (async () => { await run(f, { types: ['color'] }); return all(f.host.pages.find((p: Any) => p.name === PRIM)).filter((n) => /^Style guide — Brand/.test(n.name)).map((n) => n.name.replace('Style guide — ', '')); })();
  eq([ramps.filter((x) => /brand b/i.test(x.caption)).map((x) => x.caption).filter((c) => !palettes.includes(c)), ramps.filter((x) => /brand b (primary|accent)/i.test(x.caption)).map((x) => x.shape.children[0].height)], [[], [160, 160]], '5: an added brand: each ramp named as its palette is, its brand colors as tall as the first brand’s');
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

// ── 6. Color sample (#7027) ──
{
  // It changes how a color sheet's swatches are drawn, and nothing here. (mutation: see-through asked of `display` again → all five)
  for (const display of ['default', 'text', 'border', 'icon', 'transparency'] as const) {
    const f = harbor(), r = await run(f, { tables: OVERVIEW, display });
    eq([shapes(sheetOf(f), 'palette').map((x) => x.caption), r.misses, (await due(f)).filter((t) => /^Overview/.test(t))], [['Primary', 'Neutral', 'Sand', 'Success', 'Warning', 'Info', 'Danger'], [], []], `6: #7027 Color sample ${display}: the same palettes as by default, and nothing due after`);
  }
}

// ── 9. A component in a sample gains a layer, as an update gives one: every copy has it, and nobody put it there (#7050) ──
// (mutation: the layers in an instance counted → this)
for (const id of ['button', 'badge', 'divider']) {
  const f = harbor(), sets = standInComponents(f.host, f.fc) as Record<string, Any>;
  await run(f);
  const copies = all(sheetOf(f)).filter((n) => n.type === 'INSTANCE' && n.mainComponent?.parent === sets[id]);
  for (const n of [...sets[id].children, ...copies]) { const k = f.host.api.createFrame(); k.parent?._kids.splice(k.parent._kids.indexOf(k), 1); k.name = 'New layer'; n._kids.push(k); k._setParent(n); }
  await run(f);
  eq([copies.length > 0, all(f.sem).filter((n) => /\((edited|kept)\)$/.test(String(n.name))).map((n) => n.name)], [true, []], `9: #7050 a ${id} that gains a layer keeps no section aside`);
}

console.log(`${ran - failed}/${ran} passed`);
if (failed) process.exit(1);
