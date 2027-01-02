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
 *   - `listed` always true → "6: a part whose instances don't list its properties yet is waited for";
 *   - a probe left on the page → "6: and nothing it looked at is left on the page";
 *   - `pinScript` pinning every sample → "5: only the Arabic sample is pinned to Arabic".
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DocsHost, brandFile } from './docs-shim';
import { badgePart, ensureDocsParts, examplePart, followWidth, headerPart, modesPart, pinModes, pinRows, pinScript, rowPart, sectionPart, specimenPart, stagePart, stripPart, textPart, type DocsPart } from './src/docs-parts';

import { COLOR, TYPE, type ColorRole } from '../studio/docs-look';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma');
let run = 0, failed = 0;
const ok = (c: boolean, what: string): void => { run++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)})`);

const fileOf = (b: string): DocsHost => brandFile((f) => JSON.parse(readFileSync(join(OUT, b, f), 'utf8')));
const ALL: DocsPart[] = ['header', 'section', 'stage', 'example', 'row', 'badge', 'text', 'specimen', 'strip', 'modes'];
const DEFS = [headerPart, sectionPart, stagePart, examplePart, rowPart, badgePart, textPart, specimenPart, stripPart, modesPart];
const NAMES = ['_Docs-header', '_Docs-section', '_Docs-stage', '_Docs-example', '_Docs-row', '_Docs-badge', '_Docs-text', '_Docs-specimen', '_Docs-strip', '_Docs-modes'];
const names = (p: Any): string[] => p.children.map((n: Any) => n.name);
const layers = (n: Any): Any[] => [n, ...n.findAll(() => true)];

// -- 1. only what is asked for --------------------------------------------------------------------------------------------
{
  const host = fileOf('harbor'), page = host.page('↳ File Components');
  const one = await ensureDocsParts(host.api, page, [rowPart]);
  eq([one.built, names(page)], [['_Docs-row'], ['_Docs-row']], '1: a run that needs the row builds the row alone');
  const rest = await ensureDocsParts(host.api, page, DEFS);
  eq(rest.built, NAMES.filter((n) => n !== '_Docs-row'), '1: a run that needs them all builds the other nine');
  ok(rest.parts.row === one.parts.row && Object.keys(rest.parts).length === 10, '1: and hands back the row that was there');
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
  specimen: ['foreground/brand', ...of('line', 'ink', 'quiet')], strip: of('line', 'ink', 'quiet'), modes: ['core/palette/black', 'core/palette/white', ...of('page', 'line', 'ink', 'quiet')],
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
  const nameOf = (id: string): string => host.vars.find((v) => v.id === id)!.name.replace(/^[^/]+\/(color\/)?/, '');
  const paints = Object.fromEntries(ALL.map((k) => [k, [...new Set(layers(got.parts[k]).flatMap((n) => [...n.fills, ...n.strokes]).map((p: Any) => (p.boundVariables ? nameOf(p.boundVariables.color.id) : 'a literal color')))].sort()]));
  eq(paints, Object.fromEntries(Object.entries(PAINTS).map(([k, v]) => [k, [...v].sort()])), `2: ${brand}: every fill and line of every part is one of these variables`);
  const inkOf = (n: Any): string[] => n.fills.map((p: Any) => nameOf(p.boundVariables.color.id));
  const versions = Object.fromEntries(Object.keys(VERSIONS).map((k) => [k, Object.fromEntries((got.parts[k as DocsPart] as Any).children.map((v: Any) => [v.name, layers(v).flatMap(inkOf)]))]));
  eq(versions, VERSIONS, `2: ${brand}: each variant has its own colors`);
  const headed = layers(got.parts.header);
  eq(['Title', 'Description', 'Brand', 'Here', 'Path'].map((l) => inkOf(headed.find((n) => n.name === l))[0]), of('ink', 'quiet', 'ink', 'ink', 'quiet'), `2: ${brand}: the header's words, by color`);
  const styleOf = (part: DocsPart, layer: string): string | undefined => host.styles.find((s) => s.id === layers(got.parts[part]).find((n) => n.name === layer)!.textStyleId)?.name;
  for (const l of ['Title', 'Brand']) eq(styleOf('header', l), STYLES[brand][l], `2: ${brand}: the ${l.toLowerCase()}'s text style`);
  eq([styleOf('text', 'Title'), styleOf('section', 'Title')], [STYLES[brand].heading, STYLES[brand].section], `2: ${brand}: the notes' and the sections' headings`);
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
  ok((parts.header as Any).width === 1720 && (parts.text as Any).width === 740, '3: the header is the sheet\'s 1720, a note 740');
  const head = layers(parts.header).find((n) => n.name === 'Head');
  eq([head.paddingLeft, head.paddingRight, head.paddingTop], [80, 80, 80], '3: the header\'s words start 80 in');
  // A text given a width keeps the height its words need, so nothing under it is drawn over it.
  const wrapped = ALL.flatMap((k) => layers(parts[k]).filter((n) => n.type === 'TEXT' && n.textAutoResize !== 'WIDTH_AND_HEIGHT').map((n) => [k, n.name, n.width, n.textAutoResize, n.height > 1]));
  eq(wrapped.filter(([k]) => k !== 'row' && k !== 'specimen' && k !== 'modes').concat(wrapped.filter(([k]) => k === 'row').slice(0, 2)), [['header', 'Title', 1560, 'HEIGHT', true], ['header', 'Description', 880, 'HEIGHT', true], ['section', 'Title', 1560, 'HEIGHT', true], ['section', 'Description', 1560, 'HEIGHT', true],
    ['text', 'Title', 740, 'HEIGHT', true], ['text', 'Description', 740, 'HEIGHT', true], ['row', 'Name', 280, 'HEIGHT', true], ['row', 'Value 1', 1260, 'HEIGHT', true]], '3: every text with a width of its own is as tall as its words');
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

// -- #7109: what somebody set on a part a file has ------------------------------------------------------------------------
{
  // Mutation: `settingsOn` writing whenever the two differ (`docs-parts.ts`) → every `theirs/…`; `gone` not asked → `a mode deleted`; the record not left → every `theirs/…`.
  const host = fileOf('harbor'), { parts } = await ensureDocsParts(host.api, host.page('↳ File Components'), DEFS), color = host.cols.find((c) => c.name === 'color')! as Any, id = color.id;
  const rows = parts.row as Any, sw = rows.children[2].findAll((n: Any) => n.name === 'Swatch'), pin = (n: Any): string => n.explicitVariableModes?.[id], pins = (a: string, b: string): void => pinRows(rows, [{ collection: color, modes: [a, b] }]);
  pins('color:0', 'color:1');
  sw[0].setExplicitVariableModeForCollection(color, 'color:3');
  pins('color:0', 'color:1');
  const before = host.writes;
  pins('color:0', 'color:1');
  eq([pin(sw[0]), pin(sw[1]), host.writes - before], ['color:3', 'color:1', 0], '#7109 theirs/a mode somebody set on a swatch stays, and a second draw writes nothing');
  pins('color:0', 'color:2');
  eq([pin(sw[0]), pin(sw[1])], ['color:3', 'color:2'], '#7109 theirs/and the other one follows the file');
  // The mode Prism3 pinned is deleted, and the swatch is left on another: that is nobody's choice.
  sw[1].setExplicitVariableModeForCollection(color, 'color:3');
  color.modes = color.modes.filter((m: Any) => m.modeId !== 'color:2');
  pins('color:0', 'color:1');
  eq(pin(sw[1]), 'color:1', '#7109 a mode deleted: its swatch is pinned again');

  // Kept once, it stays theirs (the review of #7218). Mutations: a kept setting not recorded as theirs → the first two; `gone` asked of Prism3's value alone → the third; `done` outside the `finally` → the last.
  color.modes = ['0', '1', '2', '3', '4'].map((i) => ({ modeId: `color:${i}`, name: `m${i}` }));
  pins('color:0', 'color:1'); sw[1].setExplicitVariableModeForCollection(color, 'color:3'); pins('color:0', 'color:1');
  color.modes = color.modes.filter((m: Any) => m.modeId !== 'color:1');
  pins('color:0', 'color:2');
  eq(pin(sw[1]), 'color:3', '#7109 theirs/still, once the mode Prism3 had there is deleted');
  pins('color:0', 'color:3'); pins('color:0', 'color:2');
  eq(pin(sw[1]), 'color:3', '#7109 theirs/still, once the file has come to the same mode and moved on');
  color.modes = color.modes.filter((m: Any) => m.modeId !== 'color:3');
  sw[1].clearExplicitVariableModeForCollection?.(color); if (pin(sw[1])) sw[1].setExplicitVariableModeForCollection(color, 'color:4');
  pins('color:0', 'color:2');
  eq(pin(sw[1]), 'color:2', '#7109 nobody\'s/a swatch whose own mode was deleted is pinned again');
  sw[1].setExplicitVariableModeForCollection(color, 'color:4'); pins('color:0', 'color:2');
  sw[1].setExplicitVariableModeForCollection(color, 'color:2'); pins('color:0', 'color:2'); pins('color:0', 'color:0');
  eq(pin(sw[1]), 'color:0', '#7109 set back/to what Prism3 would, it follows the file again');
  // Figma refuses one part-way: what was written is on the record, so it isn't read as a person's.
  pins('color:0', 'color:0');
  const plain = sw[1].setExplicitVariableModeForCollection;
  Object.defineProperty(sw[1], 'setExplicitVariableModeForCollection', { configurable: true, value: () => { throw new Error('refused'); } });
  let threw = false;
  try { pins('color:4', 'color:2'); } catch { threw = true; }
  Object.defineProperty(sw[1], 'setExplicitVariableModeForCollection', { configurable: true, value: plain });
  pins('color:2', 'color:4');
  eq([threw, pin(sw[0]), pin(sw[1])], [true, 'color:2', 'color:4'], '#7109 stopped halfway/the next draw goes on as if it had not been');

  const wide = parts.modes as Any, row = wide.children.find((c: Any) => c.name === 'Type=row'), cell = (i: number): Any => row.children.find((n: Any) => n.name === `Column ${i}`);
  const columns = (n: number): Any => [Array.from({ length: n }, (_, i) => ({ name: `M${i}`, starts: i === 2, pins: [{ collectionId: id, modeId: 'color:0' }] }))], draw = (n: number): void => pinModes(wide, columns(n), () => color);
  draw(4);
  const was = [cell(1).width, cell(2).width, cell(3).paddingLeft];
  cell(1).resize(420, 57); cell(3).paddingLeft = 30;
  draw(4);
  eq([was, cell(1).width, cell(2).width, cell(3).paddingLeft], [[300, 300, 8], 420, 300, 30], '#7109 theirs/a width and a space somebody set stay');
  draw(3);
  eq([cell(1).width, cell(2).width], [420, 400], '#7109 theirs/and the others take the width fewer modes leave');

  const header = parts.header as Any, tabs = layers(header).find((n) => n.name === 'Tabs');
  tabs.layoutWrap = 'NO_WRAP';   // as an earlier build drew it, with no record
  header.setSharedPluginData('prism3', 'partSettings', '');
  followWidth(header);
  const wraps = tabs.layoutWrap; tabs.layoutWrap = 'NO_WRAP'; followWidth(header);
  eq([wraps, tabs.layoutWrap], ['WRAP', 'NO_WRAP'], '#7109 theirs/tabs somebody set to one line stay so, where an earlier build\'s are set to wrap once');
}

// -- the sample row and the palette's line (#4488) ------------------------------------------------------------------------
{
  const host = brandFile((f) => JSON.parse(readFileSync(join(OUT, 'harbor', f), 'utf8'))), page = host.page('↳ File Components');
  host.cols.push({ id: 'C:script', name: 'script', modes: [{ modeId: 's:0', name: 'latin' }, { modeId: 's:1', name: 'arabic' }], defaultModeId: 's:0' });
  const { parts } = await ensureDocsParts(host.api, page, [specimenPart, stripPart]);
  const set = parts.specimen as Any, of = (t: string): Any => set.children.find((c: Any) => c.name === `Type=${t}`);
  eq(set.children.map((c: Any) => c.name), ['Type=style', 'Type=bar', 'Type=scripts', 'Type=scripts-head'], '5: the sample row comes in four types');
  ok(set.children.every((c: Any) => c.width === 1560 && c.layoutSizingHorizontal === 'FIXED'), '5: each is 1560 wide, fixed');
  eq(Object.keys(set.componentPropertyDefinitions).map((k) => k.split('#')[0]), ['Name', 'Value 1', 'From 1', 'Value 2'], '5: its words are properties');
  const marks = (v: Any): Any[] => v.findAll((n: Any) => n.name === 'Mark');
  eq([marks(of('style')).length, marks(of('scripts')).map((n) => n.parent.name), marks(of('scripts-head')).length], [1, ['Latin', 'Arabic'], 0], '5: one sample in a style row, a Latin and an Arabic one side by side, none in their heads');
  ok(/[\u0600-\u06ff]/.test(marks(of('scripts'))[1].characters) && of('scripts').findOne((n: Any) => n.name === 'Arabic').counterAxisAlignItems === 'MAX', '5: the Arabic sample is Arabic, and sits against the right edge');
  const halves = marks(of('bar'));
  ok(halves.length === 2 && halves.every((n) => n.primaryAxisSizingMode === 'AUTO' && n.counterAxisSizingMode === 'FIXED' && n.paddingLeft === 0 && n.paddingRight === 0), '5: a bar is two halves that hug their own padding, the width a variable can set in an instance');
  pinScript(set, host.cols.at(-1)!, 's:1');
  eq(of('scripts').findAll((n: Any) => Object.keys(n.explicitVariableModes).length).map((n: Any) => [n.name, n.parent.name, n.explicitVariableModes]), [['Mark', 'Arabic', { 'C:script': 's:1' }]], '5: only the Arabic sample is pinned to Arabic');
  const before = host.writes;
  pinScript(set, host.cols.at(-1)!, 's:1');
  ok(host.writes === before, '5: pinning it again writes nothing');
  const strip = parts.strip as Any;
  ok(strip.children.length === 24 && strip.width === 1560 && strip.children.every((c: Any) => c.layoutSizingHorizontal === 'FILL' && marks(c).length === 1), '5: a palette\'s line has 24 places that share it, each with one swatch');
  const line = strip.createInstance(), key = (n: string): string => Object.keys(strip.componentPropertyDefinitions).find((k) => k.startsWith(`${n}#`))!;
  line.setProperties({ [key('Step 1')]: '050', [key('Show 24')]: false });
  eq([line.findOne((n: Any) => n.name === 'Step 1').characters, line.children.filter((n: Any) => !n.visible).map((n: Any) => n.name)], ['050', ['Show 24']], '5: a place takes a step\'s name, or is left out');
}

// -- a role in every mode (#4488, PR 5) -----------------------------------------------------------------------------------
{
  const host = fileOf('harbor'), page = host.page('↳ File Components'), { parts } = await ensureDocsParts(host.api, page, [modesPart]);
  const set = parts.modes as Any, [row, brands, head] = set.children;
  eq([row.name, brands.name, head.name, row.width], ['Type=row', 'Type=brands', 'Type=head', 1560], '7: a row, a line of brands and a line of modes, 1560 wide');
  ok([row, brands, head].every((v) => v.children.filter((c: Any) => /^Column /.test(c.name)).length === 10), '7: each with ten places');
  const inst = row.createInstance(), key = (n: string): string => Object.keys(set.componentPropertyDefinitions).find((k) => k.startsWith(`${n}#`))!, words = (i: number): Any[] => inst.children.find((c: Any) => c.name === `Column ${i}`).children[0].children;
  eq(words(1).map((t: Any) => t.visible), [true, false], '7: a value starts in black');
  inst.setProperties({ [key('Value 1')]: '#123456', [key('Black 1')]: false, [key('White 1')]: true, [key('Column 10')]: false });
  eq([words(1).map((t: Any) => [t.characters, t.visible]), inst.children.at(-1).visible], [[['#123456', false], ['#123456', true]], false], '7: one call writes it, turns it white and leaves a place out');
}

// -- a new part is drawn from once its instances list its properties (#4900, JOB 128) -------------------------------------
{
  const host = fileOf('harbor'), page = host.page('↳ File Components'), keysOf = (p: Any): number => Object.keys(p.children[0].createInstance().componentProperties).length;
  host.lateProps = true;
  let turns = 0;
  const { parts } = await ensureDocsParts(host.api, page, [rowPart, headerPart], async () => { if (++turns === 3) host.lateProps = false; });
  ok(turns === 3 && keysOf(parts.row) === 8, `6: a part whose instances don't list its properties yet is waited for, a turn at a time (${turns} turns)`);
  const left = host.pages.flatMap((p) => p.children).filter((n: Any) => n.type === 'INSTANCE').length;
  ok(left === 1, `6: and nothing it looked at is left on the page (${left}, the one this check made)`);
  host.lateProps = true;
  let never = 0;
  const slow = await ensureDocsParts(host.api, page, [sectionPart], async () => { never++; });
  ok(slow.built.length === 1 && never === 30, `6: a host that never lists them is waited for half a second, no more (${never} turns)`);
  let none = 0;
  await ensureDocsParts(host.api, page, [rowPart], async () => { none++; });
  ok(none === 0, '6: a part the file had is not waited for');
}

// -- 4. a file without a theme, and a font that won't load ----------------------------------------------------------------
{
  const bare = new DocsHost(), page = bare.page('↳ File Components');
  const got = await ensureDocsParts(bare.api, page, DEFS);
  ok(got.built.length === 10 && layers(got.parts.header).some((n) => n.characters === 'Title'), '4: with no theme every part is still built, with its words');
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
