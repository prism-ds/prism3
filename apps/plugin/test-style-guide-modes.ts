/**
 * THE MODES SHEET (#4488, PR 5; #2807), drawn by the real `runStyleGuide` into `docs-shim.ts`: every color role in every mode
 * and brand a file has.
 *
 *   npx tsx apps/plugin/test-style-guide-modes.ts
 *
 *   1. ONE BRAND in four modes: one section, a block for each family, each swatch bound and pinned, its value in an ink that reads.
 *   2. TWO BRANDS, in a file Apply Theme wrote: the roles that differ in eight columns, the others in four, each column pinned
 *      to its mode and its brand. The sheet's notes, and the card that names it.
 *   3. MORE THAN FITS: three brands, and one brand in twelve modes, go on in rows below, pinned one by one.
 *   4. NOT NEEDED: a file in Light and Dark alone has no Modes sheet.
 *   5. RUNNING IT AGAIN: nothing is due, a brand that changes makes it due, a hand edit is one; Docs lists each section once.
 *   6. A TINT held as a step at an opacity is read as the color it makes, here and on the color sheets.
 *   7. WHAT IT COSTS: the host writes a row takes.
 *
 * INDEPENDENCE (docs/34): what each cell should read is resolved here, alias by alias, from the file's variables and never by
 * the planner; the counts for Harbor are typed. BY-NAME MUTATIONS, each proven red and restored, are in the PR.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, contrast, type BrandInput } from '@prism3/engine';
import { themedFile, wholeFile, type DocsHost } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { catalogFor, planStyleGuide, readCatalog, runStyleGuide, untouchedTables, type StyleGuideOptions } from './src/style-guide';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const OUT = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma');
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 700)})`);

interface File { host: DocsHost; fc: Any; sem: Any }
const paged = (host: DocsHost): File => { const fc = host.page('↳ File Components'); host.page('↳ Primitive tokens'); return { host, fc, sem: host.page('↳ Semantic tokens') }; };
const committed = (brand: string, modes?: string[]): File => paged(wholeFile((f) => JSON.parse(readFileSync(join(OUT, brand, f), 'utf8')), modes));
const run = (f: File, options: StyleGuideOptions = {}) => runStyleGuide(f.host.api, null, options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want, async () => undefined), brand: 'Harbor' });
const catalogOf = async (f: File) => (await readCatalog(f.host.api.variables, f.host.api.getLocalTextStylesAsync)).catalog;
const dueIn = async (f: File) => catalogFor(await catalogOf(f), null, true, f.host.pages as Any).tables.filter((t) => t.drawn !== 'current' && /^Colors /.test(t.title)).map((t) => t.title);
const named = (p: Any, name: string): Any => p.findOne((n: Any) => n.name === name);
const section = (f: File, title: string): Any => named(f.sem, `Style guide — ${title}`);
const blocks = (s: Any): Any[] => s.children;
const shownText = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT').filter((t: Any) => { for (let p = t; p && p !== n; p = p.parent) if (!p.visible) return false; return t.characters !== ''; }).map((t: Any) => t.characters);
const heading = (b: Any): string[] => shownText(b.children[0]);
const rowOf = (s: Any, tail: string): Any => s.findOne((n: Any) => n.type === 'INSTANCE' && n.name.endsWith(tail));
const cells = (r: Any): Any[] => r.children.filter((c: Any) => /^Column/.test(c.name) && c.visible);
const markOf = (cell: Any): Any => cell.children[0];
const variable = (f: File, id: string): Any => f.host.vars.find((v) => v.id === id);
const boundTo = (f: File, p: Any): string => variable(f, p.boundVariables.color.id).name;

/** What a variable reads in `modes` (by collection id), worked out here: its color and how much of it shows. */
const readsAs = (f: File, id: string, modes: Record<string, string>): { hex: string; share: number } => {
  let v = variable(f, id), share = 1;
  for (let hop = 0; hop < 16; hop++) {
    const col = f.host.cols.find((c) => c.id === v.variableCollectionId)!;
    let x = v.valuesByMode[modes[col.id] ?? col.defaultModeId];
    if (x.color) { share *= (typeof x.opacity === 'number' ? x.opacity : Object.values(variable(f, x.opacity.id).valuesByMode)[0] as number) / 100; x = x.color; }
    if (x.type !== 'VARIABLE_ALIAS') return { hex: `#${[x.r, x.g, x.b].map((n: number) => Math.round(n * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase(), share: share * (x.a ?? 1) };
    v = variable(f, x.id);
  }
  throw new Error(`no end to ${id}`);
};
const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16), g: parseInt(hex.slice(3, 5), 16), b: parseInt(hex.slice(5, 7), 16) });
/** Every cell of a section that reads other than it should, or is painted, pinned or inked wrong. */
const wrongIn = (f: File, s: Any): string[] => {
  const page = f.host.vars.find((v) => /[^e]\/background\/primary$/.test(v.name) && !/inverse|\/brand\//.test(v.name))!;
  return s.findAll((n: Any) => n.type === 'INSTANCE' && f.host.vars.some((v) => v.name === n.name)).flatMap((r: Any) => cells(r).flatMap((c, i) => {
    const id = f.host.vars.find((v) => v.name === r.name)!.id, mark = markOf(c), pins = c.explicitVariableModes, { hex, share } = readsAs(f, id, pins), where = `${r.name} ${i + 1}`;
    const text = mark.children.filter((t: Any) => t.visible), over = share < 1 ? [page.id, id] : [id], out: string[] = [];
    const seen = rgb(hex), under = rgb(readsAs(f, page.id, pins).hex), mix = (k: 'r' | 'g' | 'b'): number => under[k] + (seen[k] - under[k]) * share, drawn = { r: mix('r'), g: mix('g'), b: mix('b') };
    if (text.length !== 1 || text[0].characters !== (share < 1 ? `${hex} · ${Math.round(share * 100)}%` : hex)) out.push(`${where} says ${text.map((t: Any) => t.characters).join('/')} for ${hex} ${share}`);
    if (JSON.stringify(mark.fills.map((p: Any) => p.boundVariables?.color.id)) !== JSON.stringify(over)) out.push(`${where} is painted ${mark.fills.length}`);
    const ink = rgb(readsAs(f, text[0].fills[0].boundVariables.color.id, {}).hex), white = contrast({ r: 255, g: 255, b: 255 }, drawn);
    if (contrast(ink, drawn) < 4.49 || (white > 4.51 && !ink.r)) out.push(`${where} is inked ${ink.r} on ${hex}`);
    return out;
  }));
};

// -- 1. one brand ----------------------------------------------------------------------------------------------------------
{
  const f = committed('harbor'), r = await run(f, { types: ['color'] }), s = section(f, 'Colors in every mode');
  eq([r.misses, r.unbound], [[], 0], '1: nothing is missed');
  eq(named(f.sem, 'Style guide — Modes').children[2].children[0].children.map((n: Any) => n.name), ['Style guide — Colors in every mode'], '1: one section on its sheet');
  eq(heading(blocks(s)[1]), ['Foreground', '15 roles'], '1: a block for each family');   // #5483 added the selected segment's fill
  eq([shownText(blocks(s)[0].children[1]), blocks(s)[0].children[2].name], [['Light', 'Dark', 'HC light', 'HC dark'], 'hds/color/background/primary'], '1: under a head that names the modes, with no line of brands');
  const row = rowOf(s, 'color/text/brand');
  eq(f.sem.findAll((n: Any) => n.name === 'Mark' && /^Column/.test(n.parent.name) && n.parent.visible !== false).filter((m: Any) => JSON.stringify(m.explicitVariableModes) !== JSON.stringify(m.parent.explicitVariableModes) || JSON.stringify(m._inked) !== JSON.stringify(m.explicitVariableModes)).slice(0, 2).map((m: Any) => [m.explicitVariableModes, m.parent.explicitVariableModes, m._inked]), [], '1: #6685: every swatch is pinned to its column\'s mode before it is painted');
  eq([shownText(row)[0], cells(row).map((c) => c.explicitVariableModes['VariableCollectionId:color']), cells(row).map((c) => [c.width, c.paddingLeft])], ['text/brand', ['color:0', 'color:1', 'color:2', 'color:3'], [[300, 0], [300, 0], [300, 0], [300, 0]]], '1: a role is a row of four swatches, each pinned to its mode, across the section');
  ok(cells(row).every((c) => markOf(c).fills.length === 1 && boundTo(f, markOf(c).fills[0]) === 'hds/color/text/brand'), '1: each bound to the role');
  eq(wrongIn(f, s), [], '1: every swatch reads the role\'s value in its mode, in the ink that reads on it');
  const n = f.host.vars.filter((v) => v.variableCollectionId === 'VariableCollectionId:color').length;
  eq(s.findAll((x: Any) => x.type === 'INSTANCE' && f.host.vars.some((v) => v.name === x.name)).length, n, '1: and every role is there');
  const modesText = (x: File): Any => named(x.sem, 'How to read these').children.map((t: Any) => shownText(t)).find(([title]: string[]) => title === 'Modes')?.[1];
  eq(shownText(named(f.sem, 'Style guide — Modes').children[1].children[0]), ['How to choose', 'There is nothing to choose here. Set the mode on a frame, and every role inside it follows. Use this sheet to see what a color becomes before you switch.'], '1: its note says what it is for, and no word of a brand');
  eq(modesText(f), 'The color sheets show Light and Dark. The Modes sheet shows the rest.', '1: the card points at it');
  const g = committed('harbor');
  await run(g, { tables: ['Text'] });
  eq(modesText(g), 'The color sheets show Light and Dark. A color’s values in every other mode are on its variable.', '1: but not where the file has no Modes sheet');
}

{
  // #7104: somebody renamed `dark`. The sheets still have it, under its own heading and with its values, and Figma is given its own collection to pin. Mutations in `style-guide.ts`: the collections as
  // Figma has them → `renamed/…`; the stand-in pinned → the same, by the host's refusal.
  const f = committed('harbor'), c = f.host.cols.find((x) => x.name === 'color') as Any, kept = JSON.stringify(c.modes.flatMap((m: Any) => [m.modeId, m.name]));
  c.getSharedPluginData = (_: string, k: string) => (k === 'modes:names' ? kept : '');
  c.modes[1].name = 'Night';
  const r = await run(f, { types: ['color'] }), s = section(f, 'Colors in every mode');
  eq([r.misses, r.unbound, shownText(blocks(s)[0].children[1]), cells(rowOf(s, 'color/text/brand')).map((x) => x.explicitVariableModes['VariableCollectionId:color']), wrongIn(f, s)], [[], 0, ['Light', 'Dark', 'HC light', 'HC dark'], ['color:0', 'color:1', 'color:2', 'color:3'], []], 'renamed/a mode somebody renamed: drawn as Dark, pinned to theirs');
}

// -- 2. two brands ---------------------------------------------------------------------------------------------------------
const TWO = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3;
{
  const f = paged(await themedFile(TWO)), layer = f.host.cols.find((c) => c.name === 'brand')!, color = f.host.cols.find((c) => c.name === 'color')!;
  const r = await run(f, { types: ['color'] }), apart = section(f, 'Colors that change with the brand'), same = section(f, 'Colors every brand shares');
  eq(named(f.sem, 'Style guide — Modes')?.children[2].children[0].children.map((n: Any) => n.name), ['Style guide — Colors that change with the brand', 'Style guide — Colors every brand shares'], '2: two sections, the roles that differ first');
  eq([r.misses, r.unbound], [[], 0], '2: nothing is missed');
  // Worked out here: a role differs where either brand reads another color in any one mode.
  const roles = f.host.vars.filter((v) => v.variableCollectionId === color.id), at = (id: string, m: string, b: string): string => JSON.stringify(readsAs(f, id, { [color.id]: m, [layer.id]: b }));
  const differ = roles.filter((v) => color.modes.some((m) => at(v.id, m.modeId, layer.modes[0].modeId) !== at(v.id, m.modeId, layer.modes[1].modeId))).map((v) => v.name);
  const rows = (s: Any): string[] => s.findAll((x: Any) => x.type === 'INSTANCE' && roles.some((v) => v.name === x.name)).map((x: Any) => x.name);
  ok(differ.length > 40 && JSON.stringify(rows(apart).sort()) === JSON.stringify([...differ].sort()), `2: the roles that differ between the brands are a section of their own (${rows(apart).length} of ${differ.length})`);
  eq(rows(same).length, roles.length - differ.length, '2: and the others are the second');
  const top = blocks(apart)[0];
  eq([heading(top), shownText(top.children[1]), shownText(top.children[2])], [['Foreground', '2 roles that change with the brand'], ['Prism3', 'Brand B'], ['Light', 'Dark', 'HC light', 'HC dark', 'Light', 'Dark', 'HC light', 'HC dark']], '2: a line of brands over a line of modes');
  const row = cells(rowOf(apart, 'color/foreground/brand'));
  eq(row.map((c) => [color.modes.findIndex((m) => m.modeId === c.explicitVariableModes[color.id]), layer.modes.findIndex((m) => m.modeId === c.explicitVariableModes[layer.id])]), [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]], '2: each swatch is pinned to its mode and its brand');
  eq([row.map((c) => c.width), row.map((c) => c.paddingLeft)], [Array(8).fill(150), [0, 0, 0, 0, 8, 0, 0, 0]], '2: eight share the width, with a space before the second brand');
  eq([...wrongIn(f, apart), ...wrongIn(f, same)], [], '2: every swatch reads the role\'s value in its mode and brand');
  eq([cells(rowOf(same, 'color/background/primary')).length, heading(blocks(same)[0])[1]], [4, '3 roles the same in every brand'], '2: a shared role has the first brand\'s four alone');
  const twins = [f.fc, f.sem].flatMap((p) => p.findAll(() => true)).filter((n: Any) => [...(n.fills ?? []), ...(n.strokes ?? [])].some((q: Any) => q.boundVariables?.color && variable(f, q.boundVariables.color.id).variableCollectionId === layer.id));
  eq(twins.map((n: Any) => n.name).slice(0, 5), [], '2: no layer of a sheet or a part is bound to a brand\'s own variable, which would not follow the mode');
  ok(shownText(named(f.sem, 'Style guide — Modes').children[1].children[0])[1].includes('Set the mode or the brand on a frame'), '2: its note names the brand too');

  // -- 5. running it again ---
  eq(await dueIn(f), [], '5: just drawn, nothing is due');
  const all = f.host.pages.slice(1), print = (n: Any): string => `${n.type}|${n.name}|${n.characters ?? ''}|${JSON.stringify(n.fills ?? null)}|${JSON.stringify(n.explicitVariableModes)}|${n.visible}(${(n.children ?? []).map(print).join(',')})`, before = all.map(print);
  await run(f, { types: ['color'] });
  eq(all.map(print).map((x, i) => x === before[i]), all.map(() => true), '5: a rerun draws the same sheet');
  const free = async (): Promise<string[]> => { const left = new Set((await untouchedTables(f.host.pages as Any)).map((t) => t.name)); return ['Colors that change with the brand', 'Colors every brand shares'].filter((t) => !left.has(`Style guide — ${t}`)); };
  eq(await free(), [], '5: and neither section reads as changed by hand');
  rowOf(apart, 'color/foreground/brand').findOne((n: Any) => n.name === 'Name').characters = 'our blue';
  eq(await free(), ['Colors that change with the brand'], '5: a word typed on a row does');
  const twin = f.host.vars.find((v) => v.variableCollectionId === layer.id && /brand\/hc-dark\/color\/foreground\/success$/.test(v.name))!;
  twin.valuesByMode[layer.modes[1].modeId] = { r: 0.1, g: 0.2, b: 0.3, a: 1 };
  eq(await dueIn(f), ['Colors that change with the brand', 'Colors every brand shares'], '5: a color one brand changes in one mode makes both due: it moves from one to the other');
  const cat = catalogFor(await catalogOf(f), null, true), entry = cat.collections.find((c) => c.name === 'Modes')!;
  eq([entry.items.map((i) => cat.tables[i.table].title), entry.modesSheet], [['Colors that change with the brand', 'Colors every brand shares'], true], '5: Docs lists each section as one thing to pick');
  ok(cat.collections.filter((c) => c !== entry).every((c) => c.items.every((i) => i.table < 0 || !/^Colors /.test(cat.tables[i.table].title))), '5: and each role under the color sheet that draws it');
}

// -- 3. more than fits -----------------------------------------------------------------------------------------------------
/** A small file: one collection of two roles in `modes`, read through a hidden layer of `brands`. */
const small = (modes: number, brands: number): File => {
  const cols: Any[] = [{ id: 'C:color', name: 'color', modes: Array.from({ length: modes }, (_, i) => ({ modeId: `m${i}`, name: i < 2 ? ['light', 'dark'][i] : `mode-${i + 1}` })), defaultModeId: 'm0' }];
  const value = (k: number) => ({ r: (k * 37 % 256) / 255, g: (k * 91 % 256) / 255, b: (k * 13 % 256) / 255, a: 1 }), vars: Any[] = [
    { id: 'V:w', name: 'x/palette/white', variableCollectionId: 'C:core', resolvedType: 'COLOR', description: '', valuesByMode: { c: { r: 1, g: 1, b: 1, a: 1 } } }, { id: 'V:k', name: 'x/palette/black', variableCollectionId: 'C:core', resolvedType: 'COLOR', description: '', valuesByMode: { c: { r: 0, g: 0, b: 0, a: 1 } } }];
  cols.push({ id: 'C:core', name: 'core', modes: [{ modeId: 'c', name: 'Default' }], defaultModeId: 'c' });
  const roles = ['background/primary', 'text/brand'];
  if (brands > 1) {
    cols.push({ id: 'C:brand', name: 'brand', modes: Array.from({ length: brands }, (_, b) => ({ modeId: `b${b}`, name: `brand-${b + 1}` })), defaultModeId: 'b0' });
    for (const [r, role] of roles.entries()) for (const m of cols[0].modes) vars.push({ id: `V:${role}:${m.modeId}`, name: `x/brand/${m.name}/color/${role}`, variableCollectionId: 'C:brand', resolvedType: 'COLOR', description: '', hiddenFromPublishing: true,
      valuesByMode: Object.fromEntries(Array.from({ length: brands }, (_, b) => [`b${b}`, value(1 + r * 100 + Number(m.modeId.slice(1)) * 10 + (r ? b : 0))])) });
  } else for (const [r, role] of roles.entries()) for (const [i] of cols[0].modes.entries()) vars.push({ id: `V:${role}:step${i}`, name: `x/palette/${role.split('/')[0]}/${i}`, variableCollectionId: 'C:core', resolvedType: 'COLOR', description: '', valuesByMode: { c: value(1 + r * 100 + i * 10) } });
  for (const role of roles) vars.push({ id: `V:${role}`, name: `x/color/${role}`, variableCollectionId: 'C:color', resolvedType: 'COLOR', description: '',
    valuesByMode: Object.fromEntries(cols[0].modes.map((m: Any, i: number) => [m.modeId, brands > 1 ? { type: 'VARIABLE_ALIAS', id: `V:${role}:${m.modeId}` } : { type: 'VARIABLE_ALIAS', id: `V:${role}:step${i}` }])) });
  return paged(wholeSmall(cols, vars));
};
const wholeSmall = (cols: Any[], vars: Any[]): DocsHost => { const h = committed('harbor').host; h.pages = []; h.current = null; h.cols.splice(0, Infinity, ...cols); h.vars.splice(0, Infinity, ...vars); h.effects = []; h.paints = []; h.grids = []; return h; };
{
  const f = small(4, 3);
  await run(f, { types: ['color'] });
  const s = section(f, 'Colors that change with the brand'), [a, b] = blocks(s);
  eq(blocks(s).map((x) => heading(x)[0]), ['Text', 'Text, Brand 3'], '3: whole brands share a row while ten places hold them');
  eq([blocks(s).length, heading(a)[0], shownText(a.children[1]), heading(b)[0], shownText(b.children[1])], [2, 'Text', ['Brand 1', 'Brand 2'], 'Text, Brand 3', ['Brand 3']], '3: a third brand of four modes goes on in rows below, named');
  eq([cells(a.children[3]).length, cells(b.children[3]).map((c) => [c.explicitVariableModes['C:color'], c.explicitVariableModes['C:brand']])], [8, [['m0', 'b2'], ['m1', 'b2'], ['m2', 'b2'], ['m3', 'b2']]], '3: whose swatches are pinned to it');
  eq(wrongIn(f, s), [], '3: and read its values');
  const g = small(12, 1);
  await run(g, { types: ['color'] });
  const t = section(g, 'Colors in every mode');
  eq(blocks(t).map((x) => [heading(x)[0], cells(x.children[2]).length]), [['Background', 10], ['Text', 10], ['Background, more modes', 2], ['Text, more modes', 2]], '3: twelve modes are rows of ten, then the other two');
  eq(wrongIn(g, t), [], '3: each reading its own mode');
  const ten = small(10, 1);
  await run(ten, { types: ['color'] });
  eq([blocks(section(ten, 'Colors in every mode')).length, cells(blocks(section(ten, 'Colors in every mode'))[0].children[2]).map((c) => c.width)], [2, Array(10).fill(120)], '3: ten fit in one');
}

// -- 4. not needed ---------------------------------------------------------------------------------------------------------
{
  const f = committed('harbor', ['light', 'dark']);
  await run(f, { types: ['color'] });
  eq([!!named(f.sem, 'Style guide — Modes'), f.fc.children.some((n: Any) => n.name === '_Docs-modes'), named(f.sem, 'How to read these').children.map((t: Any) => shownText(t)[0]).includes('Modes')], [false, false, false], '4: Light and Dark alone need no Modes sheet, no part for one and no text about it');
  const two = small(2, 2);
  await run(two, { types: ['color'] });
  eq(cells(rowOf(section(two, 'Colors that change with the brand'), 'text/brand')).length, 4, '4: two brands in Light and Dark do');
}

// -- 6. a tint, and 7. what a row costs ------------------------------------------------------------------------------------
{
  const f = paged(await themedFile(TWO)), color = f.host.cols.find((c) => c.name === 'color')!, subtle = f.host.vars.find((v) => v.variableCollectionId === color.id && v.name.endsWith('color/foreground/success-subtle'))!;
  ok('color' in (subtle.valuesByMode[color.modes[1].modeId] as object), '6: the fixture holds a tint as a step at an opacity');
  const plan = planStyleGuide(await catalogOf(f), null, { types: ['color'] }), { hex, share } = readsAs(f, subtle.id, { [color.id]: color.modes[1].modeId });
  const cell = plan.tables.find((t) => t.title === 'Foreground')!.rows.find((r) => r.variableId === subtle.id)!.cells[1];
  eq([cell.value, cell.from], [`${hex} · ${Math.round(share * 100)}%`, 'success/500'], '6: which a color sheet says, with its step');
  eq(plan.tables.flatMap((t) => t.rows.flatMap((r) => r.cells.filter((c) => c.value === '—').map(() => r.name))), [], '6: and no role in the file reads as nothing');
  await run(f, { tables: ['Colors every brand shares'] });
  const before = f.host.writes, rows = plan.tables.find((t) => t.title === 'Colors every brand shares')!.rows.length;
  await run(f, { tables: ['Colors every brand shares'] });
  const each = (f.host.writes - before) / rows;
  ok(each < 18, `7: a role in four modes takes at most 18 writes, four of them its swatches' modes (${each.toFixed(1)})`);
}

if (failed) { console.error(`${failed} of ${ran} FAILED`); process.exit(1); }
console.log(`all passed — ${ran} assertions executed`);
