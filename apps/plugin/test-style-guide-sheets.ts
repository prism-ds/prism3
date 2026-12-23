/**
 * THE COLOR SHEETS (#4488), drawn by the real `runStyleGuide` into `docs-shim.ts` over two brands' committed emission.
 *
 *   npx tsx apps/plugin/test-style-guide-sheets.ts
 *
 *   1. WHAT IS DRAWN: three sheets side by side, 2200 wide on the brand's own page color; a section per color family with its
 *      path said once; short names; Light and Dark; each swatch bound to its variable and standing on what it is measured on.
 *   2. WHAT A ROW COSTS: one instance, and at most nine host writes; no grid; one layout per section.
 *   3. A RERUN changes nothing but the rows, keeps a designer's words, and refreshes Prism3's.
 *   4. A FILE WITH TODAY'S TABLES: nothing changes until a run; the tables are due; each is replaced where nobody changed it,
 *      and kept whole in Earlier docs where someone did; the group they sat in goes, and the sheets take its place.
 *   5. STOPPED OR REFUSED PARTWAY: what is drawn stays, what is not is due, and the next run finishes it.
 *   6. CHOSEN: a run for one table draws one section, in its place, and touches no other.
 *   7. CLEAN UP offers Earlier docs on every run and removes only what is confirmed; None offers an unchanged section.
 *   8. A file with no theme, one with Light alone, and one with no page for the parts.
 *
 * INDEPENDENCE (docs/34): names, values, ratios and paths are typed here from the approved drawing (its Harbor figures,
 * floored to two places as every ratio is). BY-NAME MUTATIONS, each proven red and restored, are in the PR.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme, parseDesignMd, resolveAllModes } from '@prism3/engine';
import { DocsHost, brandFile } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { catalogFor, fingerprintOf, readCatalog, removeRetiredTables, runStyleGuide, styleGuideSummary, untouchedTables, type StyleGuideRun } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine');
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 600)})`);

const FC = '↳ File Components', PRIM = '↳ Primitive tokens', SEM = '↳ Semantic tokens';
const contracts = new Map<string, Any>();
const contractOf = (b: string): Any => {
  if (!contracts.has(b)) contracts.set(b, resolveAllModes(brandTheme(parseDesignMd(readFileSync(join(ENGINE, 'examples', `${b}.design.md`), 'utf8')).input)));
  return contracts.get(b);
};
interface File { host: DocsHost; fc: Any; sem: Any; brand: string }
const file = (brand = 'harbor', modes?: string[]): File => {
  const host = brandFile((f) => JSON.parse(readFileSync(join(ENGINE, 'out/figma', brand, f), 'utf8')), modes);
  const [fc, , sem] = [FC, PRIM, SEM].map((n) => host.page(n));
  // The header Set up file builds, which Earlier docs' title is an instance of.
  host.loaded.add('Inter|Regular');
  const h = host.api.createComponent(), t = host.api.createText();
  h.name = 'Size=Large'; t.name = 'Title'; h.appendChild(t);
  host.api.combineAsVariants([h], fc).name = '_Section-header';
  return { host, fc, sem, brand };
};
const COLORS = ['Background', 'Foreground', 'Text', 'Border', 'Icon', 'Interactive', 'Disabled', 'Scrim', 'Glass', 'Veil', 'Field', 'Track',
  'Inverse background', 'Inverse foreground', 'Inverse text', 'Inverse border', 'Inverse icon', 'Inverse interactive', 'Inverse disabled', 'Inverse field'];
const run = (f: File, options: StyleGuideOptions = {}, more: StyleGuideRun = {}) =>
  runStyleGuide(f.host.api, contractOf(f.brand), { tables: COLORS, ...options }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want), brand: 'Harbor', ...more });
const named = (p: Any, name: string): Any => p.findOne((n: Any) => n.name === name);
const words = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT' && x.name !== 'Mark').map((x: Any) => x.characters);
const varName = (f: File, id: string): string => f.host.vars.find((v) => v.id === id)?.name ?? '?';
const painted = (f: File, paints: Any): string => varName(f, paints?.[0]?.boundVariables?.color?.id);
const data = (n: Any, k: string): string => n.getSharedPluginData('prism3', k);
const due = async (f: File): Promise<string[]> => {
  const { catalog } = await readCatalog(f.host.api.variables);
  return catalogFor(catalog, contractOf(f.brand), true, f.host.pages).tables.filter((t) => t.drawn === 'changed').map((t) => t.title);
};
/** Everything on a page a person can see, as one string: what "nothing else changed" is read from. */
const print = (n: Any): string => JSON.stringify([n.type, n.name, n.visible, n.characters, n.x, n.y, n.fills, n.strokes, (n.children ?? []).map(print)]);

/** A table as the look before the sheets left it: a frame with a header and a grid, marked as Prism3's own. */
const oldTable = async (f: File, key: string, title: string, into: Any, group: Any, edit?: (t: Any) => void): Promise<Any> => {
  const t = f.host.api.createFrame();
  t.name = `Style guide — ${title}`;
  const grid = f.host.api.createFrame();
  grid.name = 'Table'; grid.setSharedPluginData('prism3', 'prism3-style-guide-part', 'table');
  const cell = f.host.api.createText();
  await f.host.api.loadFontAsync({ family: 'Inter', style: 'Regular' });
  cell.characters = `${title} cell`;
  grid.appendChild(cell); t.appendChild(grid); into.appendChild(t);
  const mark = (k: string, v: string): void => t.setSharedPluginData('prism3', `prism3-style-guide${k}`, v);
  mark('', key); mark('-mark', `${f.sem.id}|${t.id}`); mark('-in-group', group.id); mark('-title', title);
  mark('-rows', JSON.stringify({ 'VariableID:color:0': { name: 'hds/color/background/primary', values: { 'color:0': 'x' } } }));
  mark('-print', `2:${await fingerprintOf(t, { bindings: true, overrides: true, measured: true })}`);
  edit?.(t);
  return t;
};
const oldGroup = (f: File, id: string, title: string, x: number, y: number, w: number, h: number): { frame: Any; grid: Any } => {
  const g = f.host.api.createFrame();
  g.name = `Style guides — ${title}`; f.sem.appendChild(g); g.x = x; g.y = y; g.resize(w, h);
  const grid = f.host.api.createFrame();
  grid.name = 'Guides'; grid.layoutMode = 'GRID'; g.appendChild(grid);
  const mark = (n: Any, k: string, v: string): void => n.setSharedPluginData('prism3', `prism3-style-guide-${k}`, v);
  mark(grid, 'part', 'guides'); mark(g, 'group', id); mark(g, 'group-title', title); mark(g, 'group-mark', `${f.sem.id}|${g.id}`); mark(g, 'group-at', `${x},${y}`);
  return { frame: g, grid };
};
const KEY = (t: string): string => `color|VariableCollectionId:color|hds/color/${t}`;

// -- 1. what is drawn -----------------------------------------------------------------------------------------------------
{
  const f = file(), r = await run(f), at = (n: Any): number[] => [n.x, n.y, n.width];
  eq(f.sem.children.map((n: Any) => n.name), ['Style guide — Color', 'Style guide — Interactive color', 'Style guide — Inverse color'], '1: three sheets');
  eq(f.sem.children.map(at), [[0, 0, 2200], [2400, 0, 2200], [4800, 0, 2200]], '1: side by side, 200 apart, 2200 wide');
  ok(f.sem.children.every((n: Any) => painted(f, n.fills) === 'hds/color/background/primary'), '1: on the brand\'s own page color');
  eq(r.misses, [], '1: nothing is missed');
  const color = f.sem.children[0], header = color.children[0];
  eq(words(header).slice(0, 5), ['Harbor / Style guides /', 'Color', 'Harbor', 'Color', 'The color roles that surfaces, text, icons and borders use. Each swatch is bound to its variable, so a new brand repaints it.'], '1: the header says the brand, the path and what the sheet shows');
  const tabs = [1, 2, 3, 4].map((i) => named(header, `Tab ${i}`));
  eq(tabs.map((t) => t.visible && [t.children[1].characters, t.children[0].visible, painted(f, t.children[1].fills)]),
    [['Color', true, 'hds/color/text/primary'], ['Interactive color', false, 'hds/color/text/secondary'], ['Inverse color', false, 'hds/color/text/secondary'], false], '1: a tab for each sheet there is, its own marked');
  eq(words(named(color, 'Text')).filter((_, i) => i % 2 === 0), ['How to read it', 'Names', 'Other modes'], '1: the narrow text column');
  const sections = named(color, 'Sections').children;
  eq(sections.map((s: Any) => s.name.replace('Style guide — ', '')), ['Background', 'Foreground', 'Text', 'Border', 'Icon', 'Disabled', 'Scrim', 'Glass', 'Veil', 'Field', 'Track'], '1: a section per family, in the file\'s order');
  const [heading, head, ...rows] = sections[2].children[0].children;
  eq(words(heading), ['Text', 'color/text/… · 18 roles'], '1: a section says its path once');
  eq(words(head), ['', 'Light', 'Dark'], '1: over Light and Dark');
  eq(rows.slice(0, 2).concat(rows[8]).map(words), [['primary', '#0E0D0C', 'neutral/950', '15.98:1, needs 7', '#E9E9E8', 'neutral/050', '14.73:1, needs 7'],
    ['secondary', '#5E5B58', 'neutral/600', '4.88:1, needs 4.5', '#A8A6A5', 'neutral/300', '6.61:1, needs 4.5'],
    ['on-brand', '#FFFFFF', 'white', '6.79:1, needs 4.5', '#FFFFFF', 'white', '4.58:1, needs 4.5']], '1: a row: its short name, and each value with its step and contrast');
  const marks = rows[8].findAll((n: Any) => n.name === 'Mark');
  eq([rows[8].name, marks.map((m: Any) => painted(f, m.fills)), marks.map((m: Any) => painted(f, m.parent.fills)), marks.map((m: Any) => Object.values(m.parent.explicitVariableModes))],
    ['hds/color/text/on-brand', ['hds/color/text/on-brand', 'hds/color/text/on-brand'], ['hds/color/foreground/brand', 'hds/color/foreground/brand'], [['color:0'], ['color:1']]], '1: on-brand is drawn on the brand fill it is measured on, in Light and in Dark');
  const border = sections[3].children[0].children[2], m0 = named(border, 'Mark');
  ok(painted(f, m0.strokes) === 'hds/color/border/primary', '1: a border role paints an outline');
  eq(words(sections[0].children[0].children[2]).slice(3, 4), ['No contrast rule'], '1: a role with no floor says so');
  const inter = named(f.sem.children[1], 'Sections').children[0];
  eq(inter.children.map((b: Any) => words(b.children[0])), [['Interactive, primary', 'color/interactive/primary/… · 22 roles'], ['Interactive, destructive', 'color/interactive/destructive/… · 21 roles'], ['Interactive, neutral', 'color/interactive/neutral/… · 23 roles']], '1: Interactive is split by what it is for');
  eq(words(inter.children[0].children[2])[0], 'fill/rest', '1: under the end of its name');
  const inv = named(f.sem, 'Style guide — Inverse text').children[0].children[2];
  ok(inv.findAll((n: Any) => n.name === 'Mark').every((n: Any) => painted(f, n.parent.fills) === 'hds/color/inverse/background/primary'), '1: inverse text stands on the inverse background');
  const loud = file('aurora');
  await run(loud);
  ok(painted(loud, loud.sem.children[0].fills) === 'ads/color/background/primary' && loud.sem.findAll((n: Any) => n.name === 'Mark').every((n: Any) => (n.fills[0] ?? n.strokes[0])?.boundVariables), '1: a loud brand: the same sheets, every swatch bound');
}

// -- 2. what a row costs --------------------------------------------------------------------------------------------------
{
  const f = file();
  await run(f, { tables: ['Background'] });
  const cost = async (t: string): Promise<number> => { const before = f.host.writes; await run(f, { tables: [t] }); return f.host.writes - before; };
  await cost('Border'); await cost('Text'); await cost('Track');
  // The same table again, so what is counted is its rows: 18 text roles against Track's one.
  const [text, track] = [await cost('Text'), await cost('Track')], perRow = (text - track) / 17;
  ok(perRow <= 9, `2: a row costs at most nine host writes, two of them the old row's removal (${perRow.toFixed(1)})`);
  ok(f.sem.findAll((n: Any) => n.layoutMode === 'GRID').length === 0, '2: no sheet holds a grid');
  const block = named(f.sem, 'Style guide — Text').children[0];
  ok(block.children.every((n: Any) => n.type === 'INSTANCE'), '2: a row is one instance');
  let yields = 0;
  await run(f, { tables: ['Interactive'] }, { yieldTo: async () => { yields++; } });
  ok(yields >= 8, `2: a 66-row table hands back to Figma as it goes (${yields} times)`);
}

// -- 3. a rerun -----------------------------------------------------------------------------------------------------------
{
  const f = file();
  await run(f);
  const before = print(f.sem);
  const r = await run(f);
  ok(print(f.sem) === before, '3: a rerun of an unchanged file draws the same sheets');
  ok(r.tables.every((t) => t.status === 'updated') && !r.swapped && f.sem.children.length === 3 && f.fc.children.length === 5, '3: in place, with no second sheet or part');
  eq(await due(f), [], '3: and nothing is due after it');
  const text = named(f.sem, 'Style guide — Text'), heading = (): Any => text.children[0].children[0];
  const set = (i: Any, name: string, v: string): void => i.setProperties({ [Object.keys(i.componentProperties).find((k) => k.startsWith(`${name}#`))!]: v });
  set(heading(), 'Title', 'Ink');
  const column = named(f.sem.children[0], 'Text').children[1];
  set(column, 'Description', 'Ask the brand team.');
  f.host.vars.splice(f.host.vars.findIndex((v) => v.name === 'hds/color/text/link/visited'), 1);
  eq(await due(f), ['Text'], '3: a role removed from the file makes its table due');
  await run(f);
  eq(words(heading()), ['Ink', 'color/text/… · 17 roles'], '3: a title a designer typed stays, and Prism3\'s count beside it is refreshed');
  ok(words(column)[1] === 'Ask the brand team.', '3: and so does a text in the narrow column');
}

// -- 4. a file with today's tables ----------------------------------------------------------------------------------------
{
  const f = file();
  const sem = oldGroup(f, 'semantic-colors', 'Semantic colors', 300, 700, 9000, 3000), inv = oldGroup(f, 'inverse-colors', 'Inverse colors', 300, 4020, 9000, 2000);
  await oldTable(f, KEY('text'), 'Text', sem.grid, sem.frame);
  const edited = await oldTable(f, KEY('border'), 'Border', sem.grid, sem.frame, (t) => { t.children[0].children[0].characters = 'My note'; });
  const moved = await oldTable(f, KEY('icon'), 'Icon', f.sem, sem.frame);
  await oldTable(f, KEY('inverse/text'), 'Inverse text', inv.grid, inv.frame);
  const borders = oldGroup(f, 'borders', 'Borders', 300, 6340, 2000, 1000).frame;
  const before = print(f.sem);
  eq(await due(f), ['Text', 'Border', 'Icon', 'Inverse text'], '4: every table of the earlier look is due');
  ok(print(f.sem) === before, '4: and asking changes nothing');
  let saved = '';
  const r = await run(f, { tables: ['Text', 'Border', 'Icon', 'Inverse text'] }, { beforeWrite: async () => { saved = print(f.sem); } });
  ok(saved === before, '4: the version is saved before anything changes');
  eq(r.swapped, { removed: 2, kept: ['Style guide — Border', 'Style guide — Icon'] }, '4: two are replaced, and the two a designer touched are kept');
  const earlier = named(f.sem, 'Earlier docs');
  ok(!!earlier && [edited, moved].every((t) => !t.removed && earlier.findOne((n: Any) => n === t)) && words(edited)[0] === 'My note', '4: in Earlier docs, with the edit');
  ok(sem.frame.removed && inv.frame.removed, '4: the groups the tables sat in are gone');
  const sheets = f.sem.children.filter((n: Any) => /^Style guide — /.test(n.name));
  eq(sheets.map((n: Any) => [n.name, n.x, n.y]), [['Style guide — Color', 300, 700], ['Style guide — Inverse color', 2700, 700]], '4: and the sheets take their place');
  ok(!borders.removed && borders.children.length === 1, '4: the other groups are left');
  ok(earlier.y >= Math.max(...f.sem.children.filter((n: Any) => n !== earlier).map((n: Any) => n.y)), '4: Earlier docs is at the bottom');
  eq(await due(f), [], '4: nothing is left due');
  ok([edited, moved].every((t) => data(t, 'prism3-style-guide') === ''), '4: a kept table is no longer taken for the table');
  const v = styleGuideSummary(r);
  ok(v.ok && v.lines.includes('2 tables in the earlier look replaced') && v.lines.includes('2 tables you changed by hand are kept in Earlier docs, at the bottom of the page: Style guide — Border, Style guide — Icon'), `4: the result says both (${v.lines.join(' | ')})`);

  // An old table whose recorded rows are the very ones the sheet draws is due all the same: its look is what is old.
  const same = file(), drawn = file();
  await run(drawn, { tables: ['Text'] });
  const rows = data(named(drawn.sem, 'Style guide — Text'), 'prism3-style-guide-rows');
  await oldTable(same, KEY('text'), 'Text', same.sem, same.sem, (t) => t.setSharedPluginData('prism3', 'prism3-style-guide-rows', rows));
  eq(await due(same), ['Text'], '4: an old table with the same rows is due too, so no file keeps two looks behind an "up to date"');

  // A copy a designer made of an old table, and a frame of their own around old tables.
  const g = file(), mine = g.host.api.createFrame();
  mine.name = 'My colors'; g.sem.appendChild(mine);
  const own = g.host.api.createText(); mine.appendChild(own);
  await oldTable(g, KEY('text'), 'Text', mine, mine);
  const copy = await oldTable(g, KEY('text'), 'Text', g.sem, mine, (t) => t.setSharedPluginData('prism3', 'prism3-style-guide-mark', `${g.sem.id}|0:0`));
  const r2 = await run(g, { tables: ['Text'] });
  ok(!mine.removed && !own.removed && !copy.removed && r2.swapped?.removed === 1, '4: a frame a designer made, and a copy they made of a table, stay');
}

// -- 5. stopped or refused partway ----------------------------------------------------------------------------------------
{
  const f = file(), g = oldGroup(f, 'semantic-colors', 'Semantic colors', 0, 0, 9000, 3000);
  for (const t of ['background', 'text', 'border']) await oldTable(f, KEY(t), t[0].toUpperCase() + t.slice(1), g.grid, g.frame);
  let n = 0;
  const three = { tables: ['Background', 'Text', 'Border'] };
  const r = await run(f, three, { stop: () => ++n >= 1 });
  eq([r.stopped, g.grid.children.length, named(f.sem, 'Style guide — Background') !== null], [{ done: 1, total: 3 }, 2, true], '5: stopped after one: its section is drawn and the other two tables stay');
  eq(await due(f), ['Text', 'Border'], '5: and only those are still due');
  // Figma refuses an instance partway through the next.
  f.host.failInstance = 6;
  const r2 = await run(f, { tables: ['Text'] });
  f.host.failInstance = Infinity;
  ok(r2.tables[0].status === 'failed' && !g.frame.removed && g.grid.children.length === 2, '5: refused partway: the old table is still there');
  ok(f.sem.findAll((x: Any) => x.name === 'Text' && x.visible === false).length === 0, '5: with no half-drawn rows beside it');
  eq(await due(f), ['Text', 'Border'], '5: and it is still due');
  await run(f, three);
  eq([await due(f), g.frame.removed, named(f.sem, 'Sections').children.map((s: Any) => s.name)], [[], true, ['Style guide — Background', 'Style guide — Text', 'Style guide — Border']], '5: the next run finishes it, once each');
}

// -- 6. chosen ------------------------------------------------------------------------------------------------------------
{
  const f = file();
  await run(f, { tables: ['Background', 'Icon'] });
  const icon = named(f.sem, 'Style guide — Icon'), was = print(icon);
  await run(f, { tables: ['Text'] });
  eq(named(f.sem, 'Sections').children.map((s: Any) => s.name.replace('Style guide — ', '')), ['Background', 'Text', 'Icon'], '6: a table added later takes its place between the others');
  ok(print(icon) === was && f.sem.children.length === 1, '6: the others are left, and no other sheet is made');
}

// -- 7. clean up ----------------------------------------------------------------------------------------------------------
{
  const f = file(), g = oldGroup(f, 'semantic-colors', 'Semantic colors', 0, 0, 9000, 3000);
  const old = await oldTable(f, KEY('text'), 'Text', g.grid, g.frame, (t) => { t.children[0].children[0].characters = 'Mine'; });
  await run(f, { tables: ['Text'] });
  const again = await run(f, { tables: ['Background'] });
  eq(again.retired, [{ id: old.id, name: 'Style guide — Text' }], '7: a later run still offers what Earlier docs holds');
  ok(!old.removed, '7: and removes nothing itself');
  const text = named(f.sem, 'Sections').children[1];
  const gone = await removeRetiredTables(f.host.api, contractOf('harbor'), [old.id, text.id]);
  eq([gone.removed, gone.left, old.removed, text.removed, !!named(f.sem, 'Earlier docs')], [['Style guide — Text'], [text.id], true, false, false], '7: Clean up removes it, its emptied frame too, and not the section the file still draws');
  const none = await untouchedTables(f.host.pages);
  eq(none.map((t) => t.name), ['Style guide — Background', 'Style guide — Text'], '7: with style guides on None, both sections are offered');
  await removeRetiredTables(f.host.api, contractOf('harbor'), none.map((t) => t.id), true);
  eq(f.sem.children.length, 0, '7: and the emptied sheet goes with them');
}

// -- 8. files that lack something -----------------------------------------------------------------------------------------
{
  const one = file('harbor', ['light']);
  await run(one, { tables: ['Text'] });
  const row = named(one.sem, 'Style guide — Text').children[0].children[2];
  ok(named(row, 'Second').visible === false && words(named(one.sem, 'Text')).filter((_, i) => i % 2 === 0).length === 2, '8: a file with Light alone draws one column, and says nothing of other modes');
  const bare = file(), r = await runStyleGuide(bare.host.api, null, { tables: ['Text'] }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(bare.host.api, bare.fc, want) });
  eq(words(named(bare.sem, 'Style guide — Text').children[0].children[2])[3], '—', '8: with no saved brand a contrast reads "—", never "No contrast rule"');
  ok(words(bare.sem.children[0].children[0])[0] === 'Style guides /' && r.notes.length === 1, '8: and the header leaves the brand out');
  const lost = file();
  const none = await run(lost, { tables: ['Text'] }, { parts: async () => null });
  ok(none.tables[0].status === 'skipped' && lost.sem.children.length === 0 && !styleGuideSummary(none).ok, '8: a file with no page for the parts draws nothing and says so');
}

console.log(failed ? `${failed} of ${ran} FAILED` : `all passed — ${ran} assertions executed`);
if (failed) process.exit(1);
