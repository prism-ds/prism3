/**
 * THE SHARED DOCS PARTS (#4488), built by the real `docs-parts.ts` into `docs-shim.ts` over two brands' committed emission.
 *
 *   npx tsx apps/plugin/test-docs-parts.ts
 *
 *   1. ONLY WHAT IS ASKED FOR: a run that needs the row builds the row, and nothing else; a second run builds nothing, and a
 *      part someone restyled, moved or renamed in another case is kept.
 *   2. BOUND: every fill and line of every part is a variable, by name; every text is in a text style, by name, in a quiet
 *      brand and a loud one. A new brand then repaints them.
 *   3. THE ROW: one `setProperties` writes its seven words, its widths are fixed, no layer of any part is a grid, and its
 *      two swatches are pinned to the two modes in the component, once, which an instance takes.
 *   4. A FILE WITHOUT A THEME, and a font that won't load: the parts are still built and each miss is named.
 *
 * INDEPENDENCE (docs/34): the names, styles and widths expected are typed here, from the approved drawing and the brands'
 * emission, and each color role's variable and text role's size and weight are typed in `apps/studio/docs-look.ts`, the
 * table the docs site is held to as well (#5983). None is read off `docs-parts.ts`, and the table imports nothing. BY-NAME MUTATIONS, each proven red and restored:
 *   - build every part whatever is asked → "1: a run that needs the row builds the row alone";
 *   - paint a line with a literal → "2: harbor: every fill and line of every part is one of these variables";
 *   - `faceStyle` ignoring the size → "2: harbor: the title's text style";
 *   - `pinRows` pinning both columns to the first mode → "3: the second swatch is pinned to dark";
 *   - the two stages', captions' or badges' colors swapped → "2: harbor: each variant has its own colors";
 *   - the title in the quiet color → "2: harbor: the header's words, by color";
 *   - the header's padding cut to 20 → "3: the header's words start 80 in";
 *   - a text resized after its height is set to follow its words → "3: every text with a width of its own is as tall as its words";
 *   - no read before a pin → "3: pinning again writes nothing";
 *   - a role's size or weight changed in `FACES`, or in the table alone → "4: the title is the look's 72 at 700".
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DocsHost, brandFile } from './docs-shim';
import { badgePart, ensureDocsParts, examplePart, headerPart, pinRows, rowPart, sectionPart, stagePart, textPart, type DocsPart } from './src/docs-parts';

import { COLOR, TYPE, type ColorRole } from '../studio/docs-look';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma');
let run = 0, failed = 0;
const ok = (c: boolean, what: string): void => { run++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)})`);

const fileOf = (b: string): DocsHost => brandFile((f) => JSON.parse(readFileSync(join(OUT, b, f), 'utf8')));
const ALL: DocsPart[] = ['header', 'section', 'stage', 'example', 'row', 'badge', 'text'];
const DEFS = [headerPart, sectionPart, stagePart, examplePart, rowPart, badgePart, textPart];
const NAMES = ['_Docs-header', '_Docs-section', '_Docs-stage', '_Docs-example', '_Docs-row', '_Docs-badge', '_Docs-text'];
const names = (p: Any): string[] => p.children.map((n: Any) => n.name);
const layers = (n: Any): Any[] => [n, ...n.findAll(() => true)];

// -- 1. only what is asked for --------------------------------------------------------------------------------------------
{
  const host = fileOf('harbor'), page = host.page('↳ File Components');
  const one = await ensureDocsParts(host.api, page, [rowPart]);
  eq([one.built, names(page)], [['_Docs-row'], ['_Docs-row']], '1: a run that needs the row builds the row alone');
  const rest = await ensureDocsParts(host.api, page, DEFS);
  eq(rest.built, NAMES.filter((n) => n !== '_Docs-row'), '1: a run that needs them all builds the other six');
  ok(rest.parts.row === one.parts.row && Object.keys(rest.parts).length === 7, '1: and hands back the row that was there');
  const xs = page.children.map((n: Any) => [n.x, n.x + n.width]);
  ok(xs.every(([x]: number[], i: number) => i === 0 || x >= xs[i - 1][1] + 160), '1: each sits 160 clear of the one before it');
  const row = one.parts.row as Any;
  row.name = '_docs-ROW'; row.x = 9000; row.cornerRadius = 3;
  const before = host.writes;
  const again = await ensureDocsParts(host.api, page, DEFS);
  ok(again.built.length === 0 && again.parts.row === row && row.x === 9000 && host.writes === before, '1: a second run builds nothing and leaves a restyled, moved, renamed row as it is');
}

// -- 2. bound to the brand ------------------------------------------------------------------------------------------------
const STYLES: Record<string, Record<string, string>> = {
  harbor: { Title: 'display/lg/strong', Brand: 'title/lg/strong', heading: 'title/md/strong', section: 'body/md/strong' },
  aurora: { Title: 'display/md/strong', Brand: 'title/sm/strong', heading: 'title/md/strong', section: 'body/md/strong' },
};
/** A color role's variable, below `<root>/color/`, from the look both the sheets and the docs site are held to. */
const of = (...roles: ColorRole[]): string[] => roles.map((r) => COLOR[r].token.replace(/^color\./, '').replaceAll('.', '/'));
/** Every variable each part paints with. */
const PAINTS: Record<DocsPart, string[]> = {
  header: of('line', 'ink', 'quiet'), section: of('ink', 'quiet'), stage: of('stage', 'inversePage'), example: of('inverseQuiet', 'quiet'),
  row: of('page', 'line', 'ink', 'quiet'), badge: of('bad', 'ok', 'badInk', 'okInk'), text: of('ink', 'quiet'),
};
/** What tells one version of a part from another: its own fill, then its text's. */
const VERSIONS: Partial<Record<DocsPart, Record<string, string[]>>> = {
  stage: { 'Surface=default': of('stage'), 'Surface=inverse': of('inversePage') },
  example: { 'Surface=default': of('quiet'), 'Surface=inverse': of('inverseQuiet') },
  badge: { 'Type=do': of('ok', 'okInk'), 'Type=dont': of('bad', 'badInk') },
};
for (const brand of ['harbor', 'aurora']) {
  const host = fileOf(brand), page = host.page('↳ File Components');
  const got = await ensureDocsParts(host.api, page, DEFS);
  eq(got.misses, [], `2: ${brand}: nothing is missing`);
  const nameOf = (id: string): string => host.vars.find((v) => v.id === id)!.name.replace(/^[^/]+\/color\//, '');
  const paints = Object.fromEntries(ALL.map((k) => [k, [...new Set(layers(got.parts[k]).flatMap((n) => [...n.fills, ...n.strokes]).map((p: Any) => (p.boundVariables ? nameOf(p.boundVariables.color.id) : 'a literal color')))].sort()]));
  eq(paints, Object.fromEntries(Object.entries(PAINTS).map(([k, v]) => [k, [...v].sort()])), `2: ${brand}: every fill and line of every part is one of these variables`);
  const inkOf = (n: Any): string[] => n.fills.map((p: Any) => nameOf(p.boundVariables.color.id));
  const versions = Object.fromEntries(Object.keys(VERSIONS).map((k) => [k, Object.fromEntries((got.parts[k as DocsPart] as Any).children.map((v: Any) => [v.name, layers(v).flatMap(inkOf)]))]));
  eq(versions, VERSIONS, `2: ${brand}: each variant has its own colors`);
  const headed = layers(got.parts.header);
  eq(['Title', 'Description', 'Brand', 'Here', 'Path'].map((l) => inkOf(headed.find((n) => n.name === l))[0]), of('ink', 'quiet', 'ink', 'ink', 'quiet'), `2: ${brand}: the header's words, by color`);
  const styleOf = (part: DocsPart, layer: string): string | undefined => host.styles.find((s) => s.id === layers(got.parts[part]).find((n) => n.name === layer)!.textStyleId)?.name;
  for (const l of ['Title', 'Brand']) eq(styleOf('header', l), STYLES[brand][l], `2: ${brand}: the ${l.toLowerCase()}'s text style`);
  eq([styleOf('text', 'Title'), styleOf('section', 'Title')], [STYLES[brand].heading, STYLES[brand].section], `2: ${brand}: the column's and the sections' headings`);
  eq(['Name', 'Value 1', 'From 2', 'Note 2'].map((l) => styleOf('row', l)), ['body/md/default', 'body/sm/default', 'body/sm/default', 'body/xs/default'], `2: ${brand}: a row's words`);
  ok(ALL.every((k) => layers(got.parts[k]).every((n) => n.type !== 'TEXT' || n.textStyleId)), `2: ${brand}: every text is in a text style`);
  const stage = (got.parts.stage as Any).children[0];
  eq(host.vars.find((v) => v.id === stage.boundVariables.topLeftRadius?.id)?.name.replace(/^[^/]+\//, ''), 'radius/md', `2: ${brand}: the stage's corners are the brand's`);
}

// -- 3. the row -----------------------------------------------------------------------------------------------------------
{
  const host = fileOf('harbor'), page = host.page('↳ File Components');
  const { parts } = await ensureDocsParts(host.api, page, DEFS);
  const rows = parts.row as Any;
  eq(rows.children.map((c: Any) => c.name), ['Type=plain', 'Type=head', 'Type=fill', 'Type=text', 'Type=icon', 'Type=border'], '3: the row comes in six types');
  ok(rows.children.every((c: Any) => c.width === 1560 && c.layoutSizingHorizontal === 'FIXED'), '3: each is 1560 wide, fixed');
  ok((parts.header as Any).width === 2200 && (parts.text as Any).width === 400, '3: the header is the sheet\'s 2200, the text column 400');
  const head = layers(parts.header).find((n) => n.name === 'Head');
  eq([head.paddingLeft, head.paddingRight, head.paddingTop], [80, 80, 80], '3: the header\'s words start 80 in');
  // A text given a width keeps the height its words need, so nothing under it is drawn over it.
  const wrapped = ALL.flatMap((k) => layers(parts[k]).filter((n) => n.type === 'TEXT' && n.textAutoResize !== 'WIDTH_AND_HEIGHT').map((n) => [k, n.name, n.width, n.textAutoResize, n.height > 1]));
  eq(wrapped.filter(([k]) => k !== 'row').concat(wrapped.filter(([k]) => k === 'row').slice(0, 2)), [['header', 'Title', 2040, 'HEIGHT', true], ['header', 'Description', 880, 'HEIGHT', true], ['section', 'Title', 1560, 'HEIGHT', true], ['section', 'Description', 1560, 'HEIGHT', true],
    ['text', 'Title', 400, 'HEIGHT', true], ['text', 'Description', 400, 'HEIGHT', true], ['row', 'Name', 280, 'HEIGHT', true], ['row', 'Value 1', 1260, 'HEIGHT', true]], '3: every text with a width of its own is as tall as its words');
  ok(ALL.every((k) => layers(parts[k]).every((n) => n.layoutMode !== 'GRID')), '3: no layer of any part is a grid');
  const fill = rows.children[2];
  ok(['First', 'Second'].every((n) => fill.findOne((x: Any) => x.name === n).width === 630), '3: its two columns are 630 each');
  const keys = Object.keys(rows.componentPropertyDefinitions);
  eq(keys.map((k) => k.split('#')[0]), ['Name', 'Value 1', 'From 1', 'Note 1', 'Value 2', 'From 2', 'Note 2', 'Second'], '3: its words are properties');
  const color = host.cols.find((c) => c.name === 'color')!;
  pinRows(rows, [{ collection: color, modes: ['color:0', 'color:1'] }]);
  const inst = fill.createInstance();
  const swatches = inst.findAll((n: Any) => n.name === 'Swatch');
  eq(swatches[0]?.explicitVariableModes, { 'VariableCollectionId:color': 'color:0' }, '3: the first swatch is pinned to light');
  eq(swatches[1]?.explicitVariableModes, { 'VariableCollectionId:color': 'color:1' }, '3: the second swatch is pinned to dark');
  let before = host.writes;
  pinRows(rows, [{ collection: color, modes: ['color:0', 'color:1'] }]);
  ok(host.writes === before, '3: pinning again writes nothing');
  pinRows(rows, [{ collection: color, modes: ['color:2', 'color:3'] }]);
  ok(fill.findAll((n: Any) => n.name === 'Swatch')[1].explicitVariableModes['VariableCollectionId:color'] === 'color:3', '3: a file whose modes were made again has its pins corrected');
  before = host.writes;
  const at = (n: string): string => keys.find((k) => k.startsWith(`${n}#`))!;
  inst.setProperties(Object.fromEntries([['Name', 'on-brand'], ['Value 1', '#FFFFFF'], ['From 1', 'white'], ['Note 1', '6.79:1, needs 4.5'], ['Value 2', '#F7F7F6'], ['From 2', 'neutral/025'], ['Note 2', '5.23:1, needs 4.5']].map(([n, v]) => [at(n), v])));
  eq([host.writes - before, inst.findAll((n: Any) => n.type === 'TEXT').map((n: Any) => n.characters)], [1, ['on-brand', '#FFFFFF', 'white', '6.79:1, needs 4.5', '#F7F7F6', 'neutral/025', '5.23:1, needs 4.5']], '3: one call writes a row\'s seven words');
}

// -- 4. a file without a theme, and a font that won't load ----------------------------------------------------------------
{
  const bare = new DocsHost(), page = bare.page('↳ File Components');
  const got = await ensureDocsParts(bare.api, page, DEFS);
  ok(got.built.length === 7 && layers(got.parts.header).some((n) => n.characters === 'Title'), '4: with no theme every part is still built, with its words');
  // With no text style to take, each text is drawn at its role's own size and weight, so this is where the look shows bare.
  const drawnAt = (part: DocsPart, layer: string): [number, number] => { const t = layers(got.parts[part]).find((n) => n.name === layer); return [t?.fontSize, t?.fontName?.style === 'Bold' ? 700 : 400]; };
  for (const [role, part, layer] of [['title', 'header', 'Title'], ['brand', 'header', 'Brand'], ['lede', 'header', 'Description'], ['small', 'header', 'Path'], ['section', 'section', 'Title'], ['heading', 'text', 'Title'], ['body', 'row', 'Name'], ['note', 'row', 'Note 2'], ['badge', 'badge', 'Label']] as const)
    eq(drawnAt(part, layer), [TYPE[role].px, TYPE[role].weight], `4: the ${role} is the look's ${TYPE[role].px} at ${TYPE[role].weight}`);
  ok(got.misses.includes('color/text/primary') && got.misses.includes('a display text style'), `4: and what the file lacks is named (${got.misses.join('; ')})`);
  const host = fileOf('aurora'), p2 = host.page('↳ File Components');
  host.refuse.add('Clash Display|Bold');
  const part = await ensureDocsParts(host.api, p2, [headerPart]);
  eq([part.built, part.misses], [['_Docs-header'], ['Clash Display Bold']], '4: a font that won\'t load is named and the header is built');
}

console.log(failed ? `${failed} of ${run} FAILED` : `all passed — ${run} assertions executed`);
if (failed) process.exit(1);
