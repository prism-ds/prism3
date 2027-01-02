/**
 * THE COLOR SHEETS (#4488), drawn by the real `runStyleGuide` into `docs-shim.ts` over two brands' committed emission.
 *
 *   npx tsx apps/plugin/test-style-guide-sheets.ts
 *
 *   1. WHAT IS DRAWN: three sheets side by side, 1720 wide on the brand's own page color, after the card that says how to read them; two notes on each; a section per color family with its
 *      path said once; short names; Light and Dark; each swatch bound to its variable and standing on what it is measured on.
 *   2. WHAT A ROW COSTS: one instance, and at most ten host writes; no grid; one layout per section.
 *   3. A RERUN changes nothing but the rows, keeps a designer's words, and refreshes Prism3's.
 *   4. A FILE WITH TODAY'S TABLES: nothing changes until a run; the tables are due; each is replaced where nobody changed it,
 *      and kept whole in Earlier docs where someone did; the group they sat in goes, and the sheets take its place.
 *   5. STOPPED OR REFUSED PARTWAY: what is drawn stays, what is not is due, and the next run finishes it.
 *   6. CHOSEN: a run for one table draws one section, in its place, and touches no other.
 *   7a. A DEV MODE LINK (#6542) alone keeps a section or an old table: through a run, Clean up and the removal. Mutation: `linkedInDev` always
 *      false → every `7a`; dropped from `touchedOf` → `7a run/…`, `7a clean up/…`, `7a removal/…`; can't be read taken for none → `7a unread`.
 *   7. CLEAN UP offers Earlier docs on every run and removes only what is confirmed; None offers an unchanged section.
 *   7c. DRAWN BY THE BUILD BEFORE #6683 AND #6685: an untouched section is due and drawn again; one changed by hand is neither.
 *      One closed at any wait of that redraw is due again and finished next time, unless somebody has changed it.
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
import { behindSections, catalogFor, editedTables, fingerprintOf, readCatalog, removeRetiredTables, runStyleGuide, styleGuideSummary, untouchedTables, type StyleGuideRun } from './src/style-guide';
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
/** The sheets on a page, without the card before them. */
const CARD = 'How to read these';
const sheetsIn = (p: Any): Any[] => p.children.filter((n: Any) => n.name !== CARD);
const titlesIn = (n: Any): string[] => n.children.map((k: Any) => words(k)[0]);
const words = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT' && x.name !== 'Mark').map((x: Any) => x.characters);
const varName = (f: File, id: string): string => f.host.vars.find((v) => v.id === id)?.name ?? '?';
const painted = (f: File, paints: Any): string => varName(f, paints?.[0]?.boundVariables?.color?.id);
const data = (n: Any, k: string): string => n.getSharedPluginData('prism3', k);
const due = async (f: File): Promise<string[]> => {
  const { catalog } = await readCatalog(f.host.api.variables);
  return catalogFor(catalog, contractOf(f.brand), true, f.host.pages, await behindSections(f.host.pages)).tables.filter((t) => t.drawn === 'changed').map((t) => t.title);
};
/** A variable's color where the mode is `i`, and the WCAG ratio of two, floored to two places. */
const colorOf = (f: File, id: string, i: number): Any => {
  const v = f.host.vars.find((x) => x.id === id)!, raw = (v.valuesByMode[`color:${i}`] ?? Object.values(v.valuesByMode)[0]) as Any;
  return raw.type === 'VARIABLE_ALIAS' ? colorOf(f, raw.id, i) : raw;
};
const ratioOf = (a: Any, b: Any): string => {
  const lum = (c: Any): number => { const l = [c.r, c.g, c.b].map((x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)); return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2]; };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (Math.floor(((hi + 0.05) / (lo + 0.05)) * 100 + 1e-9) / 100).toFixed(2);
};
const setWord = (i: Any, name: string, v: string): void => i.setProperties({ [Object.keys(i.componentProperties).find((k) => k.startsWith(`${name}#`))!]: v });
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
  const inOrder = [...sheetsIn(f.sem)].sort((a: Any, b: Any) => a.x - b.x);
  eq(inOrder.map((n: Any) => n.name), ['Style guide — Color', 'Style guide — Interactive color', 'Style guide — Inverse color', 'Style guide — Overlays'], '1: four color sheets, Overlays after Inverse color (#2964)');
  eq(inOrder.map(at), [[760, 0, 1720], [2680, 0, 1720], [4600, 0, 1720], [6520, 0, 1720]], '1: side by side, 200 apart, 1720 wide');
  ok(f.sem.children.every((n: Any) => painted(f, n.fills) === 'hds/color/background/primary'), '1: on the brand\'s own page color');
  eq(r.misses, [], '1: nothing is missed');
  const color = f.sem.children[0], header = color.children[0];
  eq(words(header).slice(0, 5), ['Harbor / Style guides /', 'Color', 'Harbor', 'Color', 'The color roles for pages, surfaces, text, icons and borders.'], '1: the header says the brand, the path and what the sheet shows');
  const tabs = [1, 2, 3, 4, 5].map((i) => named(header, `Tab ${i}`));
  eq(tabs.map((t) => t.visible && [t.children[1].characters, t.children[0].visible, painted(f, t.children[1].fills)]),
    [['Color', true, 'hds/color/text/primary'], ['Interactive color', false, 'hds/color/text/secondary'], ['Inverse color', false, 'hds/color/text/secondary'], ['Overlays', false, 'hds/color/text/secondary'], false], '1: a tab for each sheet there is, its own marked');
  eq([color.children.map((n: Any) => n.name), sheetsIn(f.sem).map((s) => titlesIn(named(s, 'Notes')))], [['_Docs-header', 'Notes', 'Body'], Array(4).fill(['How to choose', 'Watch for'])], '1: two notes under each header, and nothing beside the sections');
  eq(new Set(sheetsIn(f.sem).map((s) => words(named(s, 'Notes')).join())).size, 4, '1: each sheet\'s its own');
  const card = named(f.sem, CARD);
  eq([at(card), titlesIn(card), words(card)[3], words(card)[9]], [[0, 0, 560], ['How to read these', 'Names', 'Swatches', 'Contrast', 'Modes', 'Which sheets to use'],
    'The gray line under a heading is the start of the name, and each row is the end. color/text/… with the row secondary is hds/color/text/secondary.', 'The color sheets show Light and Dark. A color’s values in every other mode are on its variable.'], '1: the card, first on the page');
  const sections = named(color, 'Sections').children;
  eq(sections.map((s: Any) => s.name.replace('Style guide — ', '')), ['Background', 'Foreground', 'Text', 'Border', 'Icon', 'Disabled', 'Glass', 'Field', 'Track'], '1: a section per family, in the file\'s order');
  eq(named(named(f.sem, 'Style guide — Overlays'), 'Sections').children.map((s: Any) => s.name), ['Style guide — Scrim', 'Style guide — Veil'], '1: Scrim and Veil are a sheet of their own (#2964)');
  const [heading, head, ...rows] = sections[2].children[0].children;
  eq(words(heading), ['Text', 'color/text/… · 17 roles'], '1: a section says its path once');
  eq(words(head), ['', 'Light', 'Dark'], '1: over Light and Dark');
  eq(rows.slice(0, 2).concat(rows[7]).map(words), [['primary', '#0E0D0C', 'neutral/950', '18.22:1, needs 7', '#F1F0F0', 'neutral/050', '15.73:1, needs 7'],
    ['secondary', '#6B6865', 'neutral/550', '4.87:1, needs 4.5', '#ACAAA8', 'neutral/300', '6.92:1, needs 4.5'],
    ['on-brand', '#FFFFFF', 'white', '6.79:1, needs 4.5', '#FFFFFF', 'white', '4.58:1, needs 4.5']], '1: a row: its short name, and each value with its step and contrast');
  const marks = rows[7].findAll((n: Any) => n.name === 'Mark');
  eq([rows[7].name, marks.map((m: Any) => painted(f, m.fills)), marks.map((m: Any) => painted(f, m.parent.fills)), marks.map((m: Any) => Object.values(m.parent.explicitVariableModes))],
    ['hds/color/text/on-brand', ['hds/color/text/on-brand', 'hds/color/text/on-brand'], ['hds/color/foreground/brand', 'hds/color/foreground/brand'], [['color:0'], ['color:1']]], '1: on-brand is drawn on the brand fill it is measured on, in Light and in Dark');
  // #6685: a mark holds its own column's mode, and held it when it was painted, so its color is never another mode's.
  const own = f.sem.findAll((n: Any) => n.name === 'Mark' && n.parent.name === 'Swatch').filter((m: Any) => { const mode = m.parent.parent.name === 'First' ? 'color:0' : 'color:1'; return m.explicitVariableModes['VariableCollectionId:color'] !== mode || m._inked?.['VariableCollectionId:color'] !== mode; });
  eq(own.slice(0, 3).map((m: Any) => [m.parent.parent.parent.name, m.explicitVariableModes, m._inked]), [], '1: #6685: every text, icon, border and fill mark is pinned to its mode before it is painted');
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
  for (const b of [f, loud]) {
    // Every text, icon and border swatch beside a ratio: the ratio of the two colors drawn is the one written.
    const off: string[] = [];
    let n = 0;
    for (const row of b.sem.findAll((x: Any) => x.type === 'INSTANCE' && /\/color\//.test(x.name))) for (const [i, m] of row.findAll((x: Any) => x.name === 'Mark').entries()) {
      const note = row.findOne((x: Any) => x.name === `Note ${i + 1}`)?.characters ?? '', stroke = m.strokes?.length > 0;
      if (!/^[\d.]+:1/.test(note) || (m.type !== 'TEXT' && !stroke && !m.rotation)) continue;
      n++;
      const [mark, ground] = [(stroke ? m.strokes : m.fills), m.parent.fills].map((p: Any) => colorOf(b, p[0].boundVariables.color.id, i));
      if ((mark.a ?? 1) === 1 && (ground.a ?? 1) === 1 && ratioOf(mark, ground) !== note.split(':')[0]) off.push(`${row.name} ${i}: ${note}, drawn at ${ratioOf(mark, ground)}`);
    }
    eq([off, n > 150], [[], true], `1: ${b.brand}: each Aa, diamond and outline sits on the background its contrast is measured against (${n})`);
  }
  ok(painted(loud, loud.sem.children[0].fills) === 'ads/color/background/primary' && loud.sem.findAll((n: Any) => n.name === 'Mark').every((n: Any) => (n.fills[0] ?? n.strokes[0])?.boundVariables), '1: a loud brand: the same sheets, every swatch bound');
}

// -- 2. what a row costs --------------------------------------------------------------------------------------------------
{
  const f = file();
  await run(f, { tables: ['Background'] });
  let read = 0;
  const cost = async (t: string): Promise<number> => { const before = f.host.writes, had = f.host.reads; await run(f, { tables: [t] }); read = f.host.reads - had; return f.host.writes - before; };
  await cost('Border'); await cost('Text'); await cost('Track');
  // The same table again, so what is counted is its rows: 18 text roles against Track's one.
  const text = await cost('Text'), textRead = read, track = await cost('Track'), perRow = (text - track) / 17, readRow = (textRead - read) / 17;
  // Recording a row layer by layer read about 1,430 properties of it, against 26 to draw it (#6119).
  // About 65 of them are its words, read as it is drawn and again before it goes, so typed ones aren't lost (#6896). The host here
  // counts each layer its own search passes over, about 40 of the 65; in Figma that is one call.
  ok(readRow <= 225, `2: a row costs at most 225 reads, drawing it and recording it (${readRow.toFixed(0)})`);
  ok(perRow <= 10, `2: a row costs at most ten host writes, two of them its marks' modes and two the old row's removal (${perRow.toFixed(1)})`);
  ok(f.sem.findAll((n: Any) => n.layoutMode === 'GRID').length === 0, '2: no sheet holds a grid');
  const block = named(f.sem, 'Style guide — Text').children[0];
  ok(block.children.every((n: Any) => n.type === 'INSTANCE'), '2: a row is one instance');
  const spent: Any[] = [];
  await run(f, { tables: ['Text'] }, { onProgress: (p) => { if (p.done) spent.push(Object.keys(p.spent ?? {}).sort()); } });
  eq(spent, [['old table', 'paint', 'record', 'rows', 'wait', 'words']], '2: and the console\'s line can say where the time went');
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
  ok(r.tables.every((t) => t.status === 'updated') && !r.swapped && f.sem.children.length === 5 && f.fc.children.length === 5, '3: in place, with no second sheet or part');
  eq(await due(f), [], '3: and nothing is due after it');
  const text = named(f.sem, 'Style guide — Text'), heading = (): Any => text.children[0].children[0];
  setWord(heading(), 'Title', 'Ink');
  const column = named(f.sem.children[0], 'Notes').children[1];
  setWord(column, 'Description', 'Ask the brand team.');
  f.host.vars.splice(f.host.vars.findIndex((v) => v.name === 'hds/color/text/link/visited'), 1);
  eq(await due(f), ['Text'], '3: a role removed from the file makes its table due');
  await run(f);
  eq(words(heading()), ['Ink', 'color/text/… · 16 roles'], '3: a title a designer typed stays, and Prism3\'s count beside it is refreshed');
  ok(words(column)[1] === 'Ask the brand team.', '3: and so does a note');

  // A heading someone retitled stays with its own rows when a group before it goes, and when a group comes back before it.
  const g = file(), blocks = (): Any[] => named(g.sem, 'Style guide — Interactive').children, first = (b: Any): string => b.children[2].name;
  await run(g, { tables: ['Interactive'] });
  setWord(blocks()[1].children[0], 'Title', 'Danger actions');
  const kept = [...g.host.vars];
  g.host.vars.splice(0, g.host.vars.length, ...kept.filter((v) => !/\/color\/interactive\/primary\//.test(v.name)));
  await run(g, { tables: ['Interactive'] });
  eq(blocks().map((b) => [words(b.children[0])[0], first(b)]), [['Danger actions', 'hds/color/interactive/destructive/fill/rest'], ['Interactive, neutral', 'hds/color/interactive/neutral/fill/rest']], '3: a retitled heading stays over its own rows when the group before it goes');
  g.host.vars.splice(0, g.host.vars.length, ...kept);
  await run(g, { tables: ['Interactive'] });
  eq(blocks().map((b) => words(b.children[0])[0]), ['Interactive, primary', 'Danger actions', 'Interactive, neutral'], '3: and when that group comes back');

  // A mode added after a sheet was drawn: the text it never needed is added, once, and a deleted one is not put back.
  const h = file('harbor', ['light', 'dark']), titles = (): string[] => titlesIn(named(h.sem, CARD));
  await run(h, { tables: ['Text'] });
  const two = titles(), hc = h.host.cols.find((c) => c.name === 'color')!;
  hc.modes.push({ modeId: 'color:2', name: 'hc-light' });
  for (const v of h.host.vars) if (v.variableCollectionId === hc.id) v.valuesByMode['color:2'] = v.valuesByMode['color:0'];
  await run(h, { tables: ['Text'] });
  const three = titles();
  named(h.sem, CARD).children[1].remove();
  await run(h, { tables: ['Text'] });
  eq([two, three, titles()], [['How to read these', 'Names', 'Swatches', 'Contrast', 'Which sheets to use'], ['How to read these', 'Names', 'Swatches', 'Contrast', 'Which sheets to use', 'Modes'], ['How to read these', 'Swatches', 'Contrast', 'Which sheets to use', 'Modes']], '3: a mode added later brings the card\'s text on modes, and a deleted text stays deleted');

  // #7110: a topic that no longer applies takes its text with it, but not one somebody put a note or a link on, or restyled. Mutation: `asWritten` asked in place of `isTheirs` (`texts`) → all but `untouched` and `reworded`.
  const last = async (edit: (t: Any) => unknown): Promise<string[]> => {
    const f = file('harbor', ['light', 'dark', 'hc-light']), card = (): Any => named(f.sem, CARD), c = f.host.cols.find((x) => x.name === 'color')!;
    await run(f, { tables: ['Text'] });
    await edit(card().children.find((t: Any) => words(t)[0] === 'Modes'));
    c.modes.pop();
    for (const v of f.host.vars) if (v.variableCollectionId === c.id) delete v.valuesByMode['color:2'];
    await run(f, { tables: ['Text'] }); await run(f, { tables: ['Text'] });
    return titlesIn(card()).filter((t) => t === 'Modes');
  };
  const inst = (t: Any, field: string, v: unknown): void => { t[field] = v; };
  for (const [what, edit, stays] of [
    ['untouched', () => undefined, []], ['reworded', (t) => setWord(t, 'Description', 'Ask the brand team.'), ['Modes']], ['a note', (t) => inst(t, 'annotations', [{ label: 'Check with legal' }]), ['Modes']],
    ['a prototype link', (t) => inst(t, 'reactions', [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'URL', url: 'https://example.com' }] }]), ['Modes']],
    ['a Dev Mode link', (t) => t.addDevResourceAsync('https://example.com/code'), ['Modes']],   // `carries` out of `isTheirs` → this
    ['restyled', (t) => { t.findAll((n: Any) => n.type === 'TEXT')[1].fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]; }, ['Modes']],   // `restyled` out of it → this
  ] as [string, (t: Any) => unknown, string[]][]) eq(await last(edit), stays, `3: #7110 a topic dropped, its text ${what}`);

  // Light and Dark renamed after a run: the text names what the sheet shows.
  const color = g.host.cols.find((c) => c.name === 'color')!;
  color.modes[0].name = 'day'; color.modes[1].name = 'night';
  await run(g, { tables: ['Interactive'] });
  eq([words(blocks()[0].children[1]), words(named(g.sem, CARD).children[4])[1]], [['', 'Day', 'Night'], 'The color sheets show Day and Night. A color’s values in every other mode are on its variable.'], '3: modes renamed: the columns and the text both say so');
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
  eq(sheets.map((n: Any) => [n.name, n.x, n.y]), [['Style guide — Color', 1060, 700], ['Style guide — Inverse color', 2980, 700]], '4: and the card and the sheets take their place');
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

  // Only a row's name was changed: the print doesn't cover it, so it is looked for by itself.
  const n = file();
  const renamed = await oldTable(n, KEY('text'), 'Text', n.sem, n.sem, (t) => t.setSharedPluginData('prism3', 'prism3-style-guide-names', JSON.stringify({ 'VariableID:color:0': { auto: 'Text Primary', text: 'Ink' } })));
  renamed.setSharedPluginData('prism3', 'prism3-style-guide-in-group', ''); renamed.setSharedPluginData('prism3', 'prism3-style-guide-at', `${renamed.x},${renamed.y}`);
  const plain = await oldTable(n, KEY('icon'), 'Icon', n.sem, n.sem);
  plain.setSharedPluginData('prism3', 'prism3-style-guide-in-group', ''); plain.setSharedPluginData('prism3', 'prism3-style-guide-at', `${plain.x},${plain.y}`);
  // Nor does it cover a note on the table (#6316).
  const annotated = await oldTable(n, KEY('border'), 'Border', n.sem, n.sem, (t) => { t.children[0].annotations = [{ label: 'Check with legal' }]; });
  annotated.setSharedPluginData('prism3', 'prism3-style-guide-in-group', ''); annotated.setSharedPluginData('prism3', 'prism3-style-guide-at', `${annotated.x},${annotated.y}`);
  const r3 = await run(n, { tables: ['Text', 'Icon', 'Border'] });
  eq([r3.swapped?.removed, [...(r3.swapped?.kept ?? [])].sort(), renamed.removed ?? false, annotated.removed ?? false], [1, ['Style guide — Border', 'Style guide — Text'], false, false], '4: a table where only a row was renamed, or with a note on it, is kept too');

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

// -- 5b. refused at any write (#5940) --------------------------------------------------------------------------------------
{
  // A few roles in two groups, so a heading moves; the parts are there already, as they are after any first run.
  const small = async (redraw: boolean): Promise<File> => {
    const f = file();
    const keep = /\/color\/(background\/primary|foreground\/primary|text\/(primary|secondary)|border\/primary|inverse\/|interactive\/(primary|destructive)\/fill\/(rest|hover))/;
    f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !/\/color\//.test(v.name) || keep.test(v.name)));
    await run(f, { tables: ['Interactive'] });
    if (!redraw) { for (const n of [...f.sem.children]) n.remove(); return f; }
    setWord(named(f.sem, 'Style guide — Interactive').children[1].children[0], 'Title', 'Danger actions');
    f.host.vars.find((v) => v.name.endsWith('/interactive/primary/fill/rest'))!.valuesByMode['color:0'] = { r: 1, g: 0, b: 0, a: 1 };
    return f;
  };
  const look = (n: Any): unknown => [n.id, n.type, n._own, n._data, n.explicitVariableModes, n._kids.map(look)];
  const canvas = (f: File): string => JSON.stringify(f.sem._kids.map(look));
  const refuseAt = (f: File, at: number): { count(): number; stop(): void } => {
    let n = 0, w = f.host.writes;
    Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v: number) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
    return { count: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
  };
  const blocks = (f: File): Any[] => named(f.sem, 'Style guide — Interactive')?.children ?? [];
  const whole = (f: File, redraw: boolean): boolean => sheetsIn(f.sem).length === 1 && f.sem.children.length === 2 && blocks(f).length === 2 && blocks(f).every((b) => b.visible !== false && b.children.length === 4)
    && words(blocks(f)[1].children[0])[0] === (redraw ? 'Danger actions' : 'Interactive, destructive');
  for (const redraw of [true, false]) {
    const all = await small(redraw), counted = refuseAt(all, -1);
    await run(all, { tables: ['Interactive'] });
    const writes = counted.count();
    counted.stop();
    ok(whole(all, redraw), `5b: ${redraw ? 'a redraw' : 'a first draw'}, control: nothing refused, one whole section`);
    const left: number[] = [], next: number[] = [];
    let refused = 0;
    for (let at = 1; at <= writes; at++) {
      const f = await small(redraw), before = canvas(f), r = refuseAt(f, at), out = await run(f, { tables: ['Interactive'] }).catch(() => null);
      r.stop();
      if (!out || out.tables[0]?.status === 'failed') {
        refused++;
        // Once the new rows show they are the section, and a refusal after that leaves them.
        const swapped = blocks(f).some((b) => b.children[2] && b.visible !== false && words(b.children[2])[1] === '#FF0000');
        if (redraw ? !swapped && canvas(f) !== before : !blocks(f).length && f.sem.children.length > 0) left.push(at);
      }
      await run(f, { tables: ['Interactive'] });
      if (!whole(f, redraw)) next.push(at);
    }
    eq([refused > writes / 3, left], [true, []], `5b: ${redraw ? 'a redraw' : 'a first draw'} refused at any of ${writes} writes: ${redraw ? 'the page is as it was, or has the new rows whole' : 'nothing half-made is left on the page'}`);
    eq(next, [], `5b: ${redraw ? 'a redraw' : 'a first draw'}: and the next run leaves one whole section, a retitled heading with it`);
  }
}

// -- 6. chosen ------------------------------------------------------------------------------------------------------------
{
  const f = file();
  await run(f, { tables: ['Background', 'Icon'] });
  const icon = named(f.sem, 'Style guide — Icon'), was = print(icon);
  await run(f, { tables: ['Text'] });
  eq(named(f.sem, 'Sections').children.map((s: Any) => s.name.replace('Style guide — ', '')), ['Background', 'Text', 'Icon'], '6: a table added later takes its place between the others');
  ok(print(icon) === was && sheetsIn(f.sem).length === 1, '6: the others are left, and no other sheet is made');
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
  await removeRetiredTables(f.host.api, contractOf('harbor'), none.map((t) => t.id), none.map((t) => t.id));
  eq(f.sem.children.length, 0, '7: and the emptied sheet and the card go with them');

  // What a designer added to the sheet, or typed on it, keeps the sheet.
  for (const [what, edit] of [
    ['a note\'s words made larger', (_h: File, sheet: Any) => { named(sheet, 'Notes').children[0].children[1].fontSize = 24; }],
    ['a layer added beside the notes', (h: File, sheet: Any) => { const t = h.host.api.createText(); t.name = 'My note'; named(sheet, 'Notes').appendChild(t); }],
    ['a text retyped in it', (_: File, sheet: Any) => setWord(named(sheet, 'Notes').children[1], 'Description', 'Ask the brand team.')],
    ['a retyped header', (_: File, sheet: Any) => setWord(sheet.children[0], 'Description', 'Our colors.')],
  ] as [string, (h: File, sheet: Any) => void][]) {
    const h = file();
    await run(h, { tables: ['Text'] });
    const sheet = h.sem.children[0];
    edit(h, sheet);
    const all = await untouchedTables(h.host.pages);
    const res = await removeRetiredTables(h.host.api, contractOf('harbor'), all.map((t) => t.id), all.map((t) => t.id));
    eq([res.removed, !!sheet.removed, sheet.removed ? null : named(sheet, 'Sections').children.length], [['Style guide — Text'], false, 0], `7: ${what} keeps the sheet when its last section goes`);
  }
}

// -- 7a. a link added in Dev Mode, alone (#6542) ----------------------------------------------------------------------------
{
  const URL6542 = 'https://example.com/code', offered = async (h: File): Promise<string[]> => (await untouchedTables(h.host.pages)).map((t) => t.name.replace('Style guide — ', ''));
  const clean = async (h: File, ids: string[]): Promise<string[]> => (await removeRetiredTables(h.host.api, contractOf('harbor'), ids, ids)).removed;
  for (const [what, on] of [['on the section', (s: Any) => s], ['on a row', (s: Any) => s.children[0].children[3]], ['on a layer in a row', (s: Any) => named(s.children[0].children[3], 'Mark')]] as [string, (s: Any) => Any][]) {
    const h = file();
    await run(h, { tables: ['Text', 'Border'] });
    const all = await untouchedTables(h.host.pages), text = named(h.sem, 'Style guide — Text'), reads = h.host.devReads;
    eq(all.length, 2, `7a: with no link, both sections are offered (${what})`);
    // Added after the list was read, so the removal has to see it itself.
    await on(text).addDevResourceAsync(URL6542);
    eq([await clean(h, all.map((t) => t.id)), !!text.removed], [['Style guide — Border'], false], `7a removal/${what}: a section linked in Dev Mode since it was listed stays, and the other goes`);
    eq(await offered(h), [], `7a clean up/${what}: and Clean up doesn't offer it`);
    eq((await editedTables(h.host.pages, async () => undefined)).map((t) => t.name), ['Style guide — Text'], `7a edited/${what}: and it is listed as changed by hand`);
    ok(h.host.devReads > reads, '7a: the links were asked for');
    h.host.dev.splice(0);
    eq(await offered(h), ['Text'], `7a clean up/${what}: and it is offered again once the link is taken off`);
  }
  {
    // A component's own link shows on each copy of it, and is the component's.
    const h = file();
    await run(h, { tables: ['Text'] });
    const at = named(h.sem, 'Style guide — Text').children[0].children[3];
    h.host.dev.push({ url: URL6542, name: 'The part', nodeId: at.id, inheritedNodeId: at.mainComponent.id });
    eq(await offered(h), ['Text'], '7a component/a link a row has from its component is nobody\'s edit');
    // One call a page however many sections it has, and none where every section is kept for another reason.
    h.host.devReads = 0;
    await offered(h);
    const one = h.host.devReads;
    for (const n of named(h.sem, 'Sections').children) n.children[0].children[3].annotations = [{ label: 'Mine' }];
    await offered(h);
    eq([one, h.host.devReads], [1, 1], '7a calls/the links are read once, and not for a section a note already keeps');
  }
  {
    const h = file();
    await run(h, { tables: ['Text'] });
    const all = await untouchedTables(h.host.pages);
    h.host.noDev = true;
    eq([await offered(h), await clean(h, all.map((t) => t.id)), (await editedTables(h.host.pages, async () => undefined)).length], [[], [], 0], '7a unread/where the links can\'t be read nothing is offered or removed, and no section is called changed');
  }
  // A run: a section Prism3 no longer draws, and a table of the look before that it draws again as a section.
  for (const [what, link, noDev] of [['a link', true, false], ['no link', false, false], ['links that can\'t be read', false, true]] as [string, boolean, boolean][]) {
    const h = file(), kept = link || noDev;
    await run(h, { tables: ['Text', 'Border'] });
    const gone = named(h.sem, 'Style guide — Text'), linked = gone.children[0].children[3];
    if (link) await linked.addDevResourceAsync(URL6542);
    h.host.noDev = noDev;
    for (let i = h.host.vars.length; i--;) if (/color\/text\//.test(h.host.vars[i].name)) h.host.vars.splice(i, 1);
    const r = await run(h, { tables: undefined, types: ['color'] });
    eq([!!gone.removed, r.deleted, r.kept], [!kept, kept ? [] : ['Style guide — Text'], kept ? [{ name: 'Style guide — Text', reason: 'edited' }] : []], `7a run/no longer drawn, ${what}: the section is ${kept ? 'kept, and said to be' : 'removed'}`);
    ok(!link || h.host.dev.some((d: Any) => d.url === URL6542 && d.nodeId === linked.id && !linked.removed), `7a run/no longer drawn, ${what}: and its link is still on it`);
    const g = file(), at = oldGroup(g, 'semantic-colors', 'Semantic colors', 0, 0, 9000, 3000), old = await oldTable(g, KEY('text'), 'Text', at.grid, at.frame);
    if (link) await old.children[0].addDevResourceAsync(URL6542);
    g.host.noDev = noDev;
    const v = await run(g, { tables: ['Text'] });
    eq([!!old.removed, !kept || !!named(g.sem, 'Earlier docs')?.findOne((n: Any) => n === old), v.tables[0].status], [!kept, true, 'created'], `7a run/the look before, ${what}: the old table is ${kept ? 'kept in Earlier docs' : 'removed'}`);
  }
  for (const [what, on] of [['the sheet', (h: File) => h.sem.children.find((n: Any) => named(n, 'Sections'))], ['its header', (h: File) => h.sem.children.find((n: Any) => named(n, 'Sections')).children[0]]] as [string, (h: File) => Any][]) {
    const h = file();
    await run(h, { tables: ['Text'] });
    const sheet = h.sem.children.find((n: Any) => named(n, 'Sections'));
    await on(h).addDevResourceAsync(URL6542);
    eq([await clean(h, (await untouchedTables(h.host.pages)).map((t) => t.id)), !!sheet.removed], [['Style guide — Text'], false], `7a sheet/a link on ${what} keeps the sheet when its last section goes`);
  }
  // The three other places a link can go with the last section, each with a link and without (from the review of #7023).
  for (const linked of [true, false]) {
    const what = linked ? 'a link' : 'no link';
    {
      const h = file();
      await run(h, { tables: ['Text'] });
      const card = named(h.sem, CARD);
      if (linked) await card.children[0].addDevResourceAsync(URL6542);
      await clean(h, (await untouchedTables(h.host.pages)).map((t) => t.id));
      eq([!!card.removed, sheetsIn(h.sem).length], [!linked, 0], `7a card/${what}: with the last sheet gone, the card before it ${linked ? 'stays' : 'goes too'}`);
    }
    {
      const h = file(), at = oldGroup(h, 'semantic-colors', 'Semantic colors', 0, 0, 9000, 3000), old = await oldTable(h, KEY('text'), 'Text', at.grid, at.frame);
      if (linked) await at.frame.addDevResourceAsync(URL6542);
      await run(h, { tables: ['Text'] });
      eq([!!old.removed || !at.frame.findOne((n: Any) => n === old), !!at.frame.removed], [true, !linked], `7a older group/${what}: once a sheet replaces its table, the group of the look before ${linked ? 'stays' : 'goes'}`);
    }
    {
      const h = file();
      await run(h, { tables: ['Text', 'Scrim', 'Glass', 'Veil'] });
      const sheet = named(h.sem, 'Style guide — Overlays');
      if (linked) await sheet.children[0].addDevResourceAsync(URL6542);
      for (let k = h.host.vars.length; k--;) if (/color\/(scrim|glass|veil|overlay)/.test(h.host.vars[k].name)) h.host.vars.splice(k, 1);
      await run(h, { tables: undefined, types: ['color'] });
      eq([!!sheet.removed, sheet.removed ? 0 : named(sheet, 'Sections').children.length], [!linked, 0], `7a sheet a run empties/${what}: it ${linked ? 'stays' : 'goes'}`);
    }
  }
}

// -- 7a2. a table of the look before the sheets, changed where its print doesn't read (#5961) --------------------------------
// (mutations: `touchedOf` not asking `rearranged` → every one somebody changed; clipping taken for somebody's, or `STYLED` not asked → `as Prism3 drew it`)
for (const [what, edit, drawn] of [
  ['nothing', () => undefined],
  // What the earlier generator itself set: clipping off on an Effect styles cell, and spacing by a variable or a text style on a sample.
  ['as Prism3 drew it, unclipped', () => undefined, (t: Any) => { t.children[0].clipsContent = false; }],
  ['as Prism3 drew it, spaced by a variable', () => undefined, (t: Any, g: File) => { const n = named(t, 'Value 1'); n.textStyleId = ''; n.letterSpacing = { unit: 'PIXELS', value: 4 }; n.setBoundVariable('letterSpacing', g.host.vars[0]); }],
  ['as Prism3 drew it, spaced by a text style', () => undefined, (t: Any) => { const n = named(t, 'Value 1'); n.letterSpacing = { unit: 'PIXELS', value: 4 }; n.textStyleId = 'S:1'; }],
  ['capitals in a cell', (t: Any) => { const n = named(t, 'Value 1'); n.textStyleId = ''; n.textCase = 'UPPER'; }], ['letter spacing in a cell', (t: Any) => { const n = named(t, 'Value 1'); n.textStyleId = ''; n.letterSpacing = { unit: 'PIXELS', value: 4 }; }],
  ['a word aligned', (t: Any) => { named(t, 'Value 1').textAlignHorizontal = 'RIGHT'; }], ['its grid aligned', (t: Any) => { t.children[0].counterAxisAlignItems = 'CENTER'; }],
] as [string, (t: Any) => void, ((t: Any, g: File) => void)?][]) {
  const g = file(), at = oldGroup(g, 'semantic-colors', 'Semantic colors', 0, 0, 9000, 3000);
  await run(g, { tables: ['Border'] });
  const cell = named(g.sem, 'Style guide — Border').children[0].children[3].mainComponent.createInstance(), old = await oldTable(g, KEY('text'), 'Text', at.grid, at.frame);
  old.children[0].appendChild(cell);
  drawn?.(old, g);
  old.setSharedPluginData('prism3', 'prism3-style-guide-print', `2:${await fingerprintOf(old, { bindings: true, overrides: true, measured: true })}`);
  edit(old);
  const free = (await untouchedTables(g.host.pages)).some((t) => t.id === String(old.id));
  await run(g, { tables: ['Text'] });
  const ours = what === 'nothing' || !!drawn;
  eq([free, !!old.removed, !!named(g.sem, 'Earlier docs')], [ours, ours, !ours], `7a2 #5961/${what}: an older table is ${ours ? 'replaced' : 'kept in Earlier docs'}`);
}

// -- 7b. what a designer changed in a section is told from Prism3's own ------------------------------------------------------
{
  const f = file();
  await run(f, { tables: ['Text', 'Border', 'Interactive'] });
  const offered = async (): Promise<string[]> => (await untouchedTables(f.host.pages)).map((t) => t.name.replace('Style guide — ', ''));
  eq(await offered(), ['Text', 'Border', 'Interactive'], '7b: untouched, each section reads as Prism3\'s own');
  const noted = named(f.sem, 'Style guide — Border'), row0 = noted.children[0].children[3];
  row0.annotations = [{ label: 'Check with legal' }];
  eq(await offered(), ['Text', 'Interactive'], '7b: a note on a row: its section is not offered');
  row0.annotations = [];
  await run(f, { tables: ['Border'] });
  f.host.vars.find((v) => v.name === 'hds/color/text/primary')!.valuesByMode['color:0'] = { r: 1, g: 0, b: 0, a: 1 };
  eq(await offered(), ['Text', 'Border', 'Interactive'], '7b: and still does when the brand\'s colors move');
  const literal = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  for (const [what, edit] of [
    ['a swatch recolored', (row: Any) => { named(row, 'Mark').fills = literal; }],
    ['a word recolored', (row: Any) => { named(row, 'Name').fills = literal; }],
    ['a word retyped', (row: Any) => setWord(row, 'Value 1', '#123456')],
    ['a layer hidden', (row: Any) => { named(row, 'Note 2').visible = false; }],
    ['a swatch pinned to another mode', (row: Any) => named(row, 'Swatch').setExplicitVariableModeForCollection(f.host.cols.find((c) => c.name === 'color'), 'color:1')],
    ['a row pinned to a mode', (row: Any) => row.setExplicitVariableModeForCollection(f.host.cols.find((c) => c.name === 'color'), 'color:1')],
    ['a layer bound to a variable', (row: Any) => named(row, 'Swatch').setBoundVariable('opacity', f.host.vars[0])],
    ['a row renamed as a layer', (row: Any) => { row.name = 'mine'; }],
    ['a row hidden', (row: Any) => { row.visible = false; }],
    ['a row deleted', (row: Any) => row.remove()],
    ['a row moved', (row: Any) => row.parent.appendChild(row)],
    ['a note added between rows', (row: Any) => row.parent.appendChild(f.host.api.createFrame())],
  ] as [string, (row: Any) => void][]) {
    await run(f, { tables: ['Text'] });
    edit(named(f.sem, 'Style guide — Text').children[0].children[3]);
    eq(await offered(), ['Border', 'Interactive'], `7b: ${what}: the section reads as edited, and only it`);
    for (const x of named(f.sem, 'Style guide — Text').children[0].children.filter((k: Any) => k.type === 'FRAME')) x.remove();
  }
}

// -- 7c. a file whose sheets an earlier build drew (#6683, #6685) ------------------------------------------------------------
{
  const f = file(), sections = (): Any[] => f.sem.findAll((n: Any) => data(n, 'prism3-style-guide') !== '');
  await run(f, { tables: ['Text', 'Border', 'Icon', 'Field'] });
  eq([await due(f), sections().map((s) => data(s, 'prism3-style-guide-look'))], [[], ['2', '2', '2', '2']], '7c: a section says which build drew its samples, and nothing drawn by this one is due');
  // As the build before left them: the same rows and prints, and its own mark.
  for (const s of sections()) s.setSharedPluginData('prism3', 'prism3-style-guide-look', 'sheet');
  const at = (t: string): Any => named(f.sem, `Style guide — ${t}`);
  named(at('Border').children[0].children[3], 'Mark').strokes = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  at('Icon').children[0].children[3].annotations = [{ label: 'Check with legal' }];
  const mine = print(at('Border'));
  eq(await due(f), ['Text', 'Icon', 'Field'], '7c: each it drew is due, one with a note on it too, and one somebody recolored is not');
  await run(f, { tables: await due(f) });
  eq([await due(f), print(at('Border')) === mine, at('Icon').children[0].children[3].annotations.length], [[], true, 1], '7c: one update draws them, keeps the note, and leaves the recolored one as it was');
}
// Closed at each wait of that redraw, for Figma or for a font: the section is due again, and the next run finishes it.
for (const title of ['Text', 'Interactive']) for (const byHand of [false, true]) {
  const start = async (): Promise<File> => {
    const f = file();
    await run(f, { tables: [title] });
    const s = named(f.sem, `Style guide — ${title}`);
    s.setSharedPluginData('prism3', 'prism3-style-guide-look', 'sheet');
    if (title === 'Interactive') s.children[1].children[0].remove(); // a group with no heading takes a new one, after others have moved theirs
    if (title === 'Interactive') s.setSharedPluginData('prism3', 'prism3-style-guide-print', `3:${await fingerprintOf(s, { bindings: true, overrides: true, measured: true, instances: true })}`);
    return f;
  };
  const recolor = (f: File): void => { named(named(f.sem, `Style guide — ${title}`).children[0].children[3], 'Mark').strokes = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }]; };
  /** Run until the `at`th wait and end there. Gives the number of waits when it gets to the end. */
  const closeAt = async (f: File, at: number): Promise<number | null> => {
    let n = 0, closed!: (v: null) => void;
    const over = new Promise<null>((r) => { closed = r; });
    const wait = (): Promise<void> => { if (++n !== at) return Promise.resolve(); closed(null); return new Promise(() => undefined); };
    const load = f.host.api.loadFontAsync, api = Object.create(f.host.api, { loadFontAsync: { value: async (x: Any) => { await wait(); return load.call(f.host.api, x); } } });
    return Promise.race([over, runStyleGuide(api, contractOf(f.brand), { tables: [title] }, { yieldTo: wait, parts: (want) => ensureDocsParts(f.host.api, f.fc, want), brand: 'Harbor' }).then(() => n)]);
  };
  const waits = (await closeAt(await start(), -1))!, halfDrawn: number[] = [], wrong: string[] = [];
  for (let at = 1; at <= waits; at++) {
    const f = await start(), s = named(f.sem, `Style guide — ${title}`), filling = (): Any[] => s.children.filter((k: Any) => data(k, 'prism3-style-guide-part') === 'filling');
    await closeAt(f, at);
    if (filling().length) halfDrawn.push(at);
    const drawn = data(s, 'prism3-style-guide-look') === '2';
    if (byHand && !drawn) recolor(f);
    const mine = print(s), now = await due(f);
    if (JSON.stringify(now) !== JSON.stringify(byHand || drawn ? [] : [title])) { wrong.push(`${at}: due ${now.join()}`); continue; }
    if (now.length) await run(f, { tables: now });
    if (byHand && !drawn ? print(s) !== mine : (await due(f)).length || filling().length || data(s, 'prism3-style-guide-look') !== '2') wrong.push(`${at}: after`);
  }
  ok(halfDrawn.length > 0 && !wrong.length, `7c: ${title} closed at any of ${waits} waits of its redraw ${byHand ? 'and then recolored by hand is not due, and stays' : 'is due, and the next run finishes it'} (half-drawn at ${halfDrawn.length}; not at: ${wrong.join('; ') || 'none'})`);
}

// -- 8. files that lack something -----------------------------------------------------------------------------------------
{
  const dark = file('harbor', ['hc-dark', 'dark', 'hc-light', 'light']);
  await run(dark, { tables: ['Text'] });
  const lead = named(dark.sem, 'Style guide — Text').children[0];
  eq([words(lead.children[1]), words(lead.children[2]).slice(1, 2), words(lead.children[2]).slice(4, 5)], [['', 'Light', 'Dark'], ['#0E0D0C'], ['#F1F0F0']], '8: Light and Dark are found by name, wherever they stand among the modes');
  const one = file('harbor', ['light']);
  await run(one, { tables: ['Text'] });
  const row = named(one.sem, 'Style guide — Text').children[0].children[2];
  ok(named(row, 'Second').visible === false && !titlesIn(named(one.sem, CARD)).includes('Modes'), '8: a file with Light alone draws one column, and says nothing of other modes');
  const bare = file(), r = await runStyleGuide(bare.host.api, null, { tables: ['Text'] }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(bare.host.api, bare.fc, want) });
  eq(words(named(bare.sem, 'Style guide — Text').children[0].children[2])[3], '—', '8: with no saved brand a contrast reads "—", never "No contrast rule"');
  ok(words(bare.sem.children[0].children[0])[0] === 'Style guides /' && r.notes.length === 1, '8: and the header leaves the brand out');
  const lost = file();
  const none = await run(lost, { tables: ['Text'] }, { parts: async () => null });
  ok(none.tables[0].status === 'skipped' && lost.sem.children.length === 0 && !styleGuideSummary(none).ok, '8: a file with no page for the parts draws nothing and says so');
}

console.log(failed ? `${failed} of ${ran} FAILED` : `all passed — ${ran} assertions executed`);
if (failed) process.exit(1);
