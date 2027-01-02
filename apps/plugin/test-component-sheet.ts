/**
 * A COMPONENT'S SHEET (#4365 PR 3): what it says, how it is drawn, and the way from the selection to the canvas through the
 * REAL `main.ts` and the panel's own planner. Expected words and values are typed by hand. The host is `docs-shim.ts`, which
 * refuses what Figma refuses; it lays nothing out, so the measurements' places are not checked here.
 *
 *   npx tsx apps/plugin/test-component-sheet.ts
 *
 * Mutations, each failing the line named:
 *   leave out `add('unread', …)`                             → `plan/nothing left out`
 *   leave out the limit's line                                → `plan/the limit`
 *   drop the rows a later table lacks                         → `plan/a later table`
 *   remove the earlier sheet without asking `printMatches`    → `redraw/an edited sheet`
 *   place the sheet at 0,0                                    → `draw/clear of the page`
 *   leave the made layers on a failure                        → `draw/a draw that fails`
 *   match sheets by id only                                   → `redraw/the same component from another file`
 *   leave the unwritten sections out and not say so           → `option/off`
 *   leave a written section out with the rest                 → `option/one somebody wrote`
 *   read a sheet's print with the author frames in it         → `authors/writing in a frame`
 *   remove an earlier sheet whose writing has no place        → `authors/a section the plan has no place for`
 *   print the frames people write in at the end               → `while/words typed in a new frame`
 *   remove the new frame without asking whether it's written  → `while/words in the new frame and in the old one`
 *   print the sheet without asking `changed`                  → `while/a layer added`, `while/a row reworded`
 *   take a changed sheet back on a failure                    → `while/a draw that fails`
 *   place a moved sheet                                       → `while/a sheet moved`
 *   leave a swatch's plain edge out                           → `draw/a white swatch`
 *   take back every layer that isn't in the sheet             → `out/`, each piece taken out, both ways
 *   take back a sheet somebody moved                          → `out/a sheet moved, and the draw then fails`
 *   leave `foreign` out of `changed`                          → `out/a note in a row while the next one waits`
 *   remove the new frame wherever it is                       → `out/an empty frame taken out`
 *   replace an earlier sheet wherever it is                   → `out/an earlier sheet taken to another page`
 *   replace the earlier sheet when the new one is gone        → `out/the new sheet deleted at the last moment`
 *   move writing to a section that is gone                    → `out/a section deleted from the new sheet`
 *   count two replaced sheets as one                          → `redraw/two untouched sheets`, `main/two untouched sheets`
 *   put a layer in without asking whether the sheet stands    → `wait/`, the sheet deleted
 *   draw on after a part was taken out, and call it drawn     → `wait/`, a section or a row deleted or taken out
 *   place the sheet at the end                                → `place/`
 *   put a row in the sheet before it is whole                 → `unfinished/no half-drawn row`
 *   leave a row's texts loose while they wait                 → `unfinished/no half-drawn row`
 *   read a layer deleted from a waiting row as Figma refusing → `row/the row deleted`, `row/a text in it deleted`
 *   take a waiting row back whatever it holds                 → `row/a shape put in it, and the draw fails`, and the sheet deleted
 *   draw with a text somebody took out of a waiting row       → `row/a text taken out of it`
 *   ask the row for a color's value                           → `row/a color's value`
 *   leave a stray row, or take one somebody changed           → `stray/`
 *   ask a stray row for its layers and words alone            → `stray/`, every touch but those three
 *   read every unfinished sheet as edited                     → `unfinished/left by a closed plugin`
 *   read every unfinished sheet as untouched                  → `unfinished/with a person's`
 *   show a raw color at 0%                                    → `plan/a raw color at 0%`
 *   print what is set inside as Figma names it                 → `#7262 plan/what is set inside`
 *   count an unfinished sheet as drawn                        → `using/a sheet left unfinished`
 *   post a selection's reading after a later one              → `using/a slow answer`
 *   leave the strip unread after a draw                       → `using/the sheet counts`
 *   give `tables` the rows with the odd variants in them      → `odd/`, each edit
 *   leave `stray` empty                                       → `odd/a layer added to one`
 *   let any number of variants be unlike the rest             → `odd/more than a few`
 *   take a variant out whatever it saves                      → `odd/Button as Prism3 builds it`
 *   draw a later table for each mix, alike or not             → `odd/later tables`
 *   show the nearest variant, unlike the rest or not          → `odd/the example`
 *   keep an odd value in the tables and not say it, or move one to another variant → `odd/`, rebuilt from the sheet
 *   name every odd variant, however many                      → `odd/six scattered variants`
 *   count the groups left out, and not their variants          → `odd/six scattered variants`
 *   give the section another name, or a line that points to it → `odd/`, the section is called
 */
import './fast-yield';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { readFileSync } from 'node:fs';
import { DocsHost, brandFile } from './docs-shim';
import { hostOf } from './read-compare';
import { boundPaint, foreignChip, foreignHost, node, solid, varOf, type N } from './sheet-fixture';
import { buildSet, plansFor } from './sheet-harness';
import { readFacts, targetOf } from './src/component-facts';
import { readRecords } from './src/component-records';
import { AUTHOR_KEY, AUTHOR_PRINT, SHEET_KEY, SHEET_OPEN, SHEET_PIECE, UNFINISHED, breakName, drawSheet, sheetsOf, writtenOn, type SheetResult } from './src/component-sheet';
import type { SheetPlan } from './src/component-sheet-model';
import { CELL_LIMIT, planSheet, setInside } from './src/component-sheet-plan';
import { outOfDate, fingerprintOf, STATUS_WORDS } from './src/component-status';
import { specOfFacts } from './src/component-read';
import { planFor } from './src/ui/component-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4365 ${label}`); else { failed++; console.error(`  ✗ #4365 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 900)}`); };
const section = (p: SheetPlan, id: string) => p.sections.find((s) => s.id === id);
const row = (p: SheetPlan, id: string, name: string, table = 0): string[] | undefined => section(p, id)?.tables[table]?.rows.find((r) => r.name === name)?.cells.map((c) => c.text);
const rows = (p: SheetPlan, id: string): string[][] => section(p, id)?.tables.flatMap((t) => t.rows.map((r) => [r.name, r.cells[0].text])) ?? [];

console.log("what a sheet says: a component Prism3 didn’t make\n");
const chip = foreignChip(), facts = await readFacts(chip.set, chip.host), records = await readRecords(chip.set, () => null);
const theirs = planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: [] });
is([theirs.title, theirs.path, theirs.column[0]], ['Chip', 'Components /', { title: 'Status', text: STATUS_WORDS.none }], 'plan/its name, no brand it doesn\'t have, and its status');
is(rows(theirs, 'properties'), [['Size', 'S · L, default S'], ['State', 'Rest · Hover, default Rest'], ['Label', 'Text, default Chip'], ['Icon', 'A component, default Star, 1 preferred'], ['Show icon', 'On or off, default off'], ['Mark', 'A component, default not readable']], 'plan/properties, one of them with a default Figma can’t find');
is([row(theirs, 'spacing', 'Whole component, padding right'), row(theirs, 'spacing', 'Whole component, padding left')], [['10 · raw', '14 · raw'], ['Space 2.5/x · 10', 'Space 2.5/x · 10']], 'plan/sizes as columns, a raw number marked raw and a variable by its own name');
is([row(theirs, 'color', 'Whole component, fill'), row(theirs, 'color', 'Whole component, fill 2'), row(theirs, 'color', 'label, ink')], [['Brand/Main', 'Brand/Hover'], ['#000000 8% · raw', 'None'], ['#FFFFFF · raw', 'Same as Rest']], 'plan/states as columns, both paints of one fill, and a state that changes nothing');
is(row(theirs, 'color', 'a/b, fill'), ['Not readable', 'Not readable'], 'plan/a color Figma can’t name is not readable, never its raw color');
is(rows(theirs, 'missing'), [['Size S, State Hover', 'No variant']], 'plan/the combination with no variant');
const authors = (p: SheetPlan): string[] => p.sections.filter((s) => s.author).map((s) => `${s.author!.id}: ${s.title}, ${s.author!.mark}`);
is([authors(theirs), section(theirs, 'absent')], [['purpose: Purpose, Needs an author', 'use: When to use it, and when not to, Needs an author', 'accessibility: Accessibility, Needs an author', 'writing: Writing, Needs an author'], undefined], 'plan/a section nobody has written shows its heading, marked "Needs an author" (Q4365.4 A)');
const off = planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: [], leaveOut: true });
is([authors(off), section(off, 'absent')?.line, section(off, 'absent')?.tables], [[], '4 sections nobody has written are left out.', []], 'option/off: none of them, and one line says how many');
const someOff = planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: ['use', 'writing', 'purpose'], leaveOut: true });
is([someOff.sections.filter((s) => s.author).map((s) => s.author!.id), section(someOff, 'absent')?.line], [['purpose', 'use', 'writing'], '1 section nobody has written is left out.'], 'option/one somebody wrote stays on the sheet with the option off, and is not counted');
is(rows(theirs, 'unread').map((r) => r[1]), ['label [2], fills: more than one in one text', '1 variable has no name Figma will give'], 'plan/nothing left out: each thing that couldn’t be read is listed');
ok(rows(theirs, 'limits').length === 13, `plan/what a file can’t show is on the sheet (${rows(theirs, 'limits').length} lines)`);
is(outOfDate(theirs.print, fingerprintOf(specOfFacts(facts))), [], 'plan/the sheet keeps the print it was drawn from');
const library = planFor({ type: 'sheet-facts', id: 1, facts: { ...facts, remote: true, whole: false }, records: { ...records, remote: true, def: 'button', stamped: 1 }, brand: null, written: [] });
ok(!section(library, 'missing') && rows(library, 'unread').some((r) => r[1].startsWith('Which variants are missing')) && library.column.some((c) => c.title === 'Where it was read') && library.column[0].text.startsWith(STATUS_WORDS.unknown), 'plan/from a library: missing variants are not claimed, and it says why');

{
  // What #6222's review found the reader leaving out has to reach the sheet too.
  const mark = (p: string): N => node('TEXT', 'mark', { textStyleId: 's1', componentPropertyReferences: { visible: p } }), dot = (): N => node('RECTANGLE', 'dot', {});
  const fade = { type: 'GRADIENT_LINEAR', visible: true, opacity: 0.2, gradientTransform: [[0, 1, 0], [-1, 0, 1]], gradientStops: [{ position: 0, color: { r: 0, g: 0, b: 0, a: 1 } }, { position: 0.4, color: { r: 1, g: 1, b: 1, a: 1 } }] };
  const shade = { type: 'DROP_SHADOW', visible: true, offset: { x: 0, y: 2 }, radius: 4, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.2 }, boundVariables: { color: varOf('v2') } };
  const kinds = node('COMPONENT_SET', 'T', { key: 't', remote: false, componentPropertyDefinitions: { State: { type: 'VARIANT', defaultValue: 'Rest', variantOptions: ['Rest', 'Hover'] } }, children: [
    node('COMPONENT', 'State=Rest', { layoutMode: 'NONE', fills: [{ ...boundPaint('v2'), opacity: 0.1 }], effects: [shade], children: [mark('Show tag#1:1'), dot(), dot()] }),
    node('COMPONENT', 'State=Hover', { layoutMode: 'NONE', fills: [fade], strokes: [solid(0, 0, 0)], children: [mark('Show alert#1:2'), dot()] })] });
  const p = planFor({ type: 'sheet-facts', id: 1, facts: await readFacts(kinds, foreignHost), records: records, brand: null, written: [] });
  const cells = section(p, 'color')!.tables[0].rows.find((r) => r.name === 'Whole component, fill')!.cells;
  is(cells, [{ text: 'Brand/Main at 10%', paint: { var: 'v2', opacity: 0.1 } }, { text: 'Linear gradient, top to bottom at 20%', note: '#000000 · raw (0%) → #FFFFFF · raw (40%)' }], 'plan/a color the layer sees through says by how much, and a gradient its turn, its stops and its opacity');
  is(section(p, 'effects')!.tables[0].rows[0].cells[0], { text: 'drop shadow 0 2 4 0 #000000 20%', note: 'color Brand/Main' }, 'plan/a shadow with a variable names it, and is not called raw');
  is(rows(p, 'anatomy').slice(1), [['mark', 'Text, shown by Show tag (1 of 2 variants) and Show alert (1 of 2 variants)'], ['dot', "Shape, which layer this is in each variant can’t be told"], ['dot [2]', "Shape, when State is Rest, which layer this is in each variant can’t be told"]], 'plan/both properties that show a part, and a part whose layer can’t be told');
}

{
  // What is set inside a nested component, in words a reader can use (#7262). The names on the left are Figma's.
  const say = (inside: string[]): string | undefined => { const f = JSON.parse(JSON.stringify(facts)) as typeof facts; for (const m of f.members) { const b = m.root.kids!.find((k) => k.name === 'badge')!; if (inside.length) b.inside = inside; else delete b.inside; } return rows(planFor({ type: 'sheet-facts', id: 1, facts: f, records, brand: null, written: [] }), 'nesting').find((r) => r[0] === 'badge')?.[1].split('Sets inside it: ')[1]; };
  is([say(['icon: fills variable, name']), say(['icon: strokes variable, width variable, layoutSizingHorizontal']), say(['a: b: characters, visible', 'icon: topLeftRadius, topRightRadius, itemSpacing']), say(['icon: name', 'icon: autoRename']), say(['dot: name', 'number: opacity'])],
    ['icon: color variable', 'icon: stroke variable, width variable, how it resizes', 'a: b: words, visibility; icon: radius, gap', undefined, 'number: opacity'], '#7262 plan/what is set inside is said in plain words, and a layer’s name alone is left out');
  // Every field Figma can list, off its own typings: each has a word, or is one of these, which no layer inside a copy has or no reader can use.
  const LEFT = 'authorName authorVisible autoRename code codeLanguage connectorEnd connectorEndStrokeCap connectorLineType connectorStart connectorStartStrokeCap description embedData expanded flowStartingPoints linkUnfurlData mediaData name parent pluginData prototypeBackgrounds prototypeStartNode shapeType text textBackground type widgetSyncedState'.split(' ');
  const typed = /type NodeChangeProperty =([^;]*?)\n(?:type|interface|declare|\/\*\*)/.exec(readFileSync(new URL('../../node_modules/@figma/plugin-typings/plugin-api.d.ts', import.meta.url), 'utf8'))?.[1].match(/'\w+'/g)?.map((x) => x.slice(1, -1)) ?? [];
  const wordless = typed.filter((f) => ['x: something else', ''].includes(setInside(`x: ${f}`)));
  is([typed.length > 120, wordless.filter((f) => !LEFT.includes(f)), LEFT.filter((f) => !wordless.includes(f))], [true, [], []], `#7262 plan/each of Figma’s ${typed.length} fields has a word, or is known to have none`);
  // No word is Figma's own name with its capitals taken apart, but where that is plain already.
  const PLAIN = 'blend mode, corner smoothing, effects, export settings, font size, font weight, height, letter spacing, line height, max height, max width, min height, min width, opacity, padding bottom, padding left, padding right, padding top, paragraph spacing, rotation, width'.split(', ');
  is(typed.filter((f) => !LEFT.includes(f)).map((f) => [f, setInside(`x: ${f}`).slice(3)]).filter(([f, say]) => say === f.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() && !PLAIN.includes(say)), [], '#7262 plan/and none of them is Figma’s own name');
  is([setInside('x: visible variable'), setInside('x: textRangeFills variable'), setInside('x: strokes, strokes variable'), setInside('x: somethingNew')], ['x: visibility variable', 'x: color variable', 'x: stroke variable', 'x: something else'], '#7262 plan/a bound field, one Figma lists twice, and one Figma adds later');
  const unlike = (got: string): string[] | undefined => row(planSheet(specOfFacts(facts), undefined, { status: [{ is: 'older', members: 1, values: [{ part: 'badge', what: 'inside it', want: 'as its own component has it', got, members: 1 }] }], print: '', ours: true, written: [] }), 'differs', 'badge, inside it');
  is([unlike('icon: fills variable, name')?.[1], unlike('icon: name')?.[1]], ['icon: color variable', 'icon: its layer’s name'], '#7262 plan/so is what differs inside, where a name alone is still a difference');
}

{
  // A stroke that draws nothing (#5434 B): no row where every variant's is one, and None beside one that shows.
  const v = (state: string, k: N): N => node('COMPONENT', `State=${state}`, { layoutMode: 'NONE', ...k }), clear = solid(0, 0, 0, { opacity: 0 });
  const read = async (rest: N, hover: N): Promise<SheetPlan> => planFor({ type: 'sheet-facts', id: 1, records, brand: null, written: [], facts: await readFacts(node('COMPONENT_SET', 'Z', { key: 'z', remote: false, componentPropertyDefinitions: { State: { type: 'VARIANT', defaultValue: 'Rest', variantOptions: ['Rest', 'Hover'] } }, children: [v('Rest', rest), v('Hover', hover)] }), foreignHost) });
  const fills = [solid(1, 0, 0)], none = await read({ fills, strokes: [clear] }, { fills, strokes: [clear] }), some = await read({ fills, strokes: [clear] }, { fills, strokes: [solid(0, 0, 0)] }), named = await read({ fills, strokes: [boundPaint('v2')] }, { fills, strokes: [{ ...boundPaint('v2'), opacity: 0 }] });
  is([row(none, 'color', 'Whole component, stroke'), row(some, 'color', 'Whole component, stroke'), row(named, 'color', 'Whole component, stroke')], [undefined, ['None', '#000000 · raw'], ['Brand/Main', 'Brand/Main at 0%']], 'plan/a raw color at 0% draws nothing, so it has no row; one bound to a variable keeps its own');
  ok(rows(none, 'limits').some((x) => x[1] === 'A color at 0% opacity with no variable'), 'plan/and the sheet says it leaves those out');
}

console.log('\none of ours, under its brand\n');
const AURORA = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora;
const btn = await buildSet('button', AURORA), bf = await readFacts(btn.set, await hostOf(btn.shim)), br = await readRecords(btn.set, (d) => plansFor(d, AURORA));
const ours = planFor({ type: 'sheet-facts', id: 1, facts: bf, records: br, brand: AURORA, written: [] });
is([ours.title, ours.path, ours.column[0].text, ours.column[2].title], ['Button', 'Aurora / Components /', `${STATUS_WORDS.matches}\n${STATUS_WORDS.under.matches}`, 'Names'], 'plan/Button, its brand, that it matches, and the root its names leave off');
is(row(ours, 'spacing', 'Whole component, min width'), ['104 · derived', '88 · derived', '128 · derived'], 'plan/a number Prism3 calculates says derived, not raw');
is(section(ours, 'measure')!.example!.marks.filter((m) => m.prop === 'minHeight' || m.prop === 'height').map((m) => m.label), ['min height size/md/height'], '#1758 plan/a minimum height is labeled as one on the drawing, never as a set height');
const spacing = section(ours, 'spacing')!.tables;
is([spacing[0].rows.length > 8, spacing[1].title, spacing[1].rows.map((r) => r.name)], [true, 'Inset default, leading icon true, trailing icon false', ['Whole component, padding left', 'leadingVisual, height', 'leadingVisual, width']], 'plan/a later table lists only the rows that differ from the first');
const flush = spacing.find((t) => t.title === 'Inset flush, leading icon false, trailing icon false')!;
is(flush.rows.find((r) => r.name.endsWith('min width'))?.cells.map((c) => c.text), ['None', 'None', 'None'], 'plan/a later table says None for a row the first has and it lacks');
is(rows(ours, 'missing'), [['appearance filled, inset flush', 'None of these 144 combinations'], ['appearance outline, inset flush', 'None of these 144 combinations']], 'plan/288 missing combinations are two rules');
ok(rows(ours, 'definition').some((r) => r[0] === 'States in code only' && r[1] === 'inactive') && rows(ours, 'absent').length === 4 && rows(ours, 'absent').every((r) => r[1] === 'On its usage sheet') && !authors(ours).length, 'plan/what only the definition knows is there, and nothing asks for an author');
{
  // Ours, read from its library: the brand here isn't the one it was built with, so nothing of this file's definition is on it.
  const far = planFor({ type: 'sheet-facts', id: 2, facts: { ...bf, remote: true, whole: false }, records: { ...br, remote: true, plan: null, edits: [], edited: 0 }, brand: AURORA, written: [] });
  is([far.path, section(far, 'definition'), section(far, 'differs'), far.column[0].text.split('\n')[0], row(far, 'spacing', 'Whole component, min width')?.[0]], ['Components /', undefined, undefined, STATUS_WORDS.unknown, '104 · raw'], 'plan/ours from a library: no brand, no definition and no rule of this file’s');
}

console.log('\na few variants unlike the rest (#7202)\n');
{
  // One set, each edit made by hand and taken back. What a sheet should say is typed here, and its tables held to the untouched ones.
  const bt = await buildSet('button', AURORA), vs = (bt.set as Any).children as Any[], host = await hostOf(bt.shim), DATA = ['spacing', 'type', 'color', 'effects'];
  const label = (v: Any): Any => v.findAll((n: Any) => n.type === 'TEXT' && n.name === 'label')[0], red = [solid(0.8, 0.1, 0.1)];
  const plan = async (): Promise<SheetPlan> => planFor({ type: 'sheet-facts', id: 1, facts: await readFacts(bt.set, host), records: br, brand: AURORA, written: [] });
  const tablesOf = (p: SheetPlan): string => JSON.stringify(DATA.map((id) => section(p, id)?.tables.map(({ shows: _s, ...t }) => t))), total = (p: SheetPlan): number => p.sections.reduce((n, x) => n + x.tables.length, 0);
  const odd = (p: SheetPlan): string[][] => section(p, 'odd')?.tables.flatMap((t) => t.rows.map((r) => [r.name, ...r.cells.map((c) => c.text)])) ?? [];
  const at = (name: string): Any => vs.find((v) => v.name === name);
  const A = 'appearance=filled, surface=default, inset=default, size=medium, state=hover, leading icon=true, trailing icon=true', B = 'appearance=filled, surface=default, inset=default, size=small, state=hover, leading icon=true, trailing icon=true';
  const IN = 'appearance filled, surface default, inset default, size medium, state hover, leading icon true, trailing icon true';
  const clean = await plan(), base = tablesOf(clean);
  is([odd(clean), total(clean) < 35], [[], true], `odd/Button as Prism3 builds it has none, and few tables (${total(clean)})`);
  const edits: [string, () => () => void, string[][], string][] = [
    ['a label color on two', () => { const ls = [A, B].map((n) => label(at(n))), was = ls.map((l) => l.fills); ls.forEach((l) => { l.fills = red; }); return () => ls.forEach((l, i) => { l.fills = was[i]; }); },
      [['label, ink', '#CC1A1A · raw', 'color/interactive/primary/on-fill', `2 of 576: ${IN.replace('size medium', 'size medium or small')}`]], 'color'],
    ['a gap on one', () => { const v = at(A), was = v.boundVariables.itemSpacing.id, px = v.itemSpacing; v.setBoundVariable('itemSpacing', null); v.itemSpacing = 31; return () => { v.itemSpacing = px; v.setBoundVariable('itemSpacing', { id: was }); }; },
      [['Whole component, gap', '31 · raw', 'space/100', `1 of 576: ${IN}`]], 'spacing'],
    ['a layer added to one', () => { const t = (bt.shim as Any).createFrame(); t.name = 'My badge'; t.resize(8, 9); t.fills = red; at(A).appendChild(t); return () => t.remove(); },
      [['My badge, fill', '#CC1A1A · raw', 'None', `1 of 576: ${IN}`]], 'color'],
  ];
  for (const [name, make, want, where] of edits) {
    const undo = make(), p = await plan(); undo();
    is(odd(p).filter((r) => want.some((w) => w[0] === r[0])), want, `odd/${name}: said once, with what the rest hold`);
    ok(tablesOf(p) === base && total(p) <= total(clean) + 2, `odd/${name}: the tables are the untouched ones (${total(clean)}, then ${total(p)} with what differs)`);
    is([section(p, 'odd')?.title, / (1 variant is|2 variants are) unlike the rest, and listed above under “(.+)”\.$/.exec(section(p, where)!.line)?.[2]], ['Other variants', 'Other variants'], `odd/${name}: the section is called “Other variants”, and the ${where} section says some are listed there`);
  }
  {
    // Each variant's own values, said by a sheet of it alone, against what the whole sheet's printed words say of it.
    const whole = async (label: string): Promise<void> => {
      const f = await readFacts(bt.set, host), p = await plan(), axes = specOfFacts(f).axes.map((a) => a.name), bare = (t: string): string => t.replace(/ · (raw|derived)$/, ''), names = (x: SheetPlan): string[] => rows(x, 'anatomy').map((r) => r[0]);
      // `Inset flush, leading icon true or false; …` holds a variant when one of its parts does. A property it leaves out can be any value.
      const holds = (words: string, at: Record<string, string>): boolean => words.split('; ').some((box) => box.split(', ').every((w) => { const a = axes.find((x) => w.toLowerCase().startsWith(`${x} `))!; return w.slice(a.length + 1).split(' or ').includes(at[a]); }));
      const wrong: string[] = [];
      let seen = 0;
      for (const m of f.members) {
        const at = Object.fromEntries(m.name.split(', ').map((x) => x.split('='))) as Record<string, string>, one = planSheet(specOfFacts({ ...f, members: [m] }), undefined, { status: [], print: '', ours: true, written: [] }), parts = names(one);
        for (const id of DATA) {
          const ts = section(p, id)?.tables ?? [], last = ts.filter((t) => t.head.length), same = ts.find((t) => !t.head.length && t.rows[0]?.cells[0].text === 'The same as the first table.'), says = new Map<string, string>();
          const mine = last.filter((t) => !t.title || holds(t.title, at)), like = same?.rows.filter((r) => holds(r.name, at)).length ?? 0;
          if (mine.length + like !== (ts.length ? 1 : 0)) wrong.push(`${m.name}: in ${mine.length + like} ${id} tables`);
          for (const t of [last[0], ...mine]) for (const r of t?.rows ?? []) { const i = t.head.findIndex((h) => Object.values(at).some((v) => h.toLowerCase() === v)), c = r.cells[i].text; says.set(r.name, c.startsWith('Same as ') ? r.cells[0].text : c); }
          for (const [name, got, , who] of odd(p)) if (holds(who.replace(/^\d+ of \d+: /, ''), at) && (says.has(name) || section(one, id)?.tables.some((t) => t.rows.some((r) => r.name === name)))) says.set(name, got);
          const own = new Map((section(one, id)?.tables ?? []).flatMap((t) => t.rows.map((r) => [r.name, r.cells[0].text] as const)));
          // A row can name a layer this variant doesn't have, which the sheet's parts say.
          for (const name of new Set([...own.keys(), ...says.keys()])) if (own.has(name) || parts.some((x) => name === x || name.startsWith(`${x}, `))) { seen++; if (bare(says.get(name) ?? 'None') !== bare(own.get(name) ?? 'None')) wrong.push(`${m.name}: ${name} says ${says.get(name)}, holds ${own.get(name)}`); }
        }
      }
      is([wrong.slice(0, 3), wrong.length, f.members.length, seen > 9000], [[], 0, 576, true], `odd/${label}: every variant's values, rebuilt from the sheet, are its own (${seen} values)`);
    };
    await whole('untouched');
    const undo = edits.map(([, make]) => make()); await whole('all of them at once'); undo.reverse().forEach((u) => u());
  }
  {
    // Six variants in five groups, the last of two: three groups named, and the three variants in the other two counted.
    const ls = ['medium, state=rest, leading icon=false, trailing icon=false', 'small, state=hover, leading icon=true, trailing icon=false', 'large, state=pressed, leading icon=false, trailing icon=true', 'medium, state=focus-visible, leading icon=true, trailing icon=true', 'small, state=pressed, leading icon=false, trailing icon=false', 'large, state=focus-visible, leading icon=true, trailing icon=true'].map((n) => label(at(`appearance=filled, surface=default, inset=default, size=${n}`))), was = ls.map((l) => l.fills);
    ls.forEach((l) => { l.fills = red; }); const who = odd(await plan()).map((r) => r[3].split('; ')); ls.forEach((l, i) => { l.fills = was[i]; });
    is([who.length, who[0]?.length, who[0]?.[0].startsWith('6 of 576: appearance filled, '), who[0]?.[3]], [1, 4, true, 'and 3 more'], 'odd/six scattered variants: three groups are named, and the count is of variants, not groups');
  }
  {
    const undo = edits.map(([, make]) => make()), p = await plan(); undo.reverse().forEach((u) => u());
    ok(tablesOf(p) === base && total(p) <= total(clean) + 2, `odd/all of them at once: a few edits never multiply the tables (${total(clean)}, then ${total(p)})`);
  }
  {
    // The example over a table is one of the variants the table describes.
    const dflt = section(clean, 'color')!.tables[0].shows!.of[0].member, l = label(at(dflt)), was = l.fills;
    l.fills = red; const p = await plan(); l.fills = was;
    ok(odd(p).length === 1 && section(p, 'color')!.tables[0].shows!.of[0].member !== dflt && section(p, 'measure')!.example!.member === section(clean, 'measure')!.example!.member, 'odd/the example over a table is never the odd one, and the measurements stay on the default variant');
  }
  is(await plan(), clean, 'odd/each edit was taken back');
}
{
  // Forty variants: two can be unlike the rest. `hue` gives each its fill.
  const TONE = ['a', 'b', 'c', 'd', 'e'], STATE = ['Rest', 'Hover'], SIDE = ['x', 'y'], SIZE = ['S', 'L'], opt = (v: string[]): Any => ({ type: 'VARIANT', defaultValue: v[0], variantOptions: v });
  const read = async (hue: (tone: string, state: string, side: string, size: string) => number): Promise<SheetPlan> => planFor({ type: 'sheet-facts', id: 1, records, brand: null, written: [], facts: await readFacts(node('COMPONENT_SET', 'F', { key: 'f', remote: false, componentPropertyDefinitions: { Tone: opt(TONE), State: opt(STATE), Side: opt(SIDE), Size: opt(SIZE) },
    children: TONE.flatMap((t) => STATE.flatMap((s) => SIDE.flatMap((d) => SIZE.map((z) => node('COMPONENT', `Tone=${t}, State=${s}, Side=${d}, Size=${z}`, { layoutMode: 'NONE', fills: [solid(hue(t, s, d, z), 0, 0)] }))))) }), foreignHost) });
  const own = (t: string): number => TONE.indexOf(t) / 5, hexes = (p: SheetPlan): number => p.sections.find((s) => s.id === 'color')!.tables.flatMap((t) => t.rows).flatMap((r) => r.cells).filter((c) => c.text.startsWith('#FF0000')).length;
  const two = await read((t, s, d, z) => (t === 'b' && s === 'Hover' && d !== 'x' && z === 'S') || (t === 'd' && s === 'Rest' && d === 'x' && z === 'L') ? 1 : own(t));
  const three = await read((t, s, d, z) => (t === 'b' && s === 'Hover' && d !== 'x' && z === 'S') || (t === 'd' && s === 'Rest' && d === 'x' && z === 'L') || (t === 'e' && s === 'Rest' && d === 'y' && z === 'S') ? 1 : own(t));
  const rule = await read((t, s, d) => (t === 'b' && s === 'Hover' && d === 'y' ? 1 : own(t)));
  is([section(two, 'odd')?.tables[0].rows.map((r) => r.cells[2].text), hexes(two)], [['1 of 40: Tone b, State Hover, Side y, Size S', '1 of 40: Tone d, State Rest, Side x, Size L'], 0], 'odd/two of forty are named apart');
  is([section(three, 'odd'), hexes(three)], [undefined, 3], 'odd/more than a few are no exception: every one is in the tables');
  is([section(rule, 'odd'), hexes(rule)], [undefined, 1], 'odd/a rule for one corner that costs few tables stays in them');
  // Two later tables that say the same are one.
  const alike = await read((t, s, d) => (d === 'x' ? 0 : t === 'a' ? 0.2 : 0.4)), titles = section(alike, 'color')!.tables.map((t) => t.title);
  is(titles, ['Tone a, Side x', 'Tone a, Side y', 'Tone b or c or d or e, Side y', undefined], 'odd/later tables that list the same differences are one, which names them all');
}
{
  const f = JSON.parse(JSON.stringify(facts)) as typeof facts, kid = f.members[0].root.kids![1];
  for (const m of f.members) m.root.kids = Array.from({ length: 4500 }, (_, i) => ({ ...kid, name: `t${i}`, n: undefined, fills: [{ raw: '#111111' }] }));
  const big = planFor({ type: 'sheet-facts', id: 1, facts: f, records: records, brand: null, written: [] });
  const all = big.sections.flatMap((s) => s.tables), cells = all.reduce((n, t) => n + t.rows.length * Math.max(1, t.head.length), 0);
  const cut = all.flatMap((t) => t.rows).filter((r) => r.name === 'Not drawn').map((r) => r.cells[0].text);
  ok(cells <= CELL_LIMIT + 100 && cut.length > 0 && /^\d+ more rows not drawn/.test(cut[0]) && rows(big, 'limits').length === 13, `plan/the limit: a sheet stops at about ${CELL_LIMIT} cells and counts what it left (${cells} cells; ${cut[0]})`);
}
is(breakName('color/inverse/interactive/primary/fill/rest', 177), 'color/inverse/\ninteractive/primary/\nfill/rest', 'draw/a long name breaks after a slash');

{
  // THE STATES, ON A STAGE OVER EACH COLOR TABLE (#4488 PR 7): the variant each column describes. Names typed from Button's own set.
  const colors = section(ours, 'color')!.tables.filter((t) => t.head.length), at = (t: string) => colors.find((x) => x.title === t)!, M = (appearance: string, surface: string, state: string): string => `appearance=${appearance}, surface=${surface}, inset=default, size=medium, state=${state}, leading icon=false, trailing icon=false`;
  is(at('Appearance filled, surface default, inset default').shows, { of: ['rest', 'hover', 'pressed', 'pending', 'focus-visible', 'disabled'].map((x) => ({ member: M('filled', 'default', x), caption: x })) }, 'states/each column’s own variant, at the default of every property the table doesn’t name');
  is([at('Appearance outline, surface inverse, inset default').shows?.inverse, at('Appearance outline, surface inverse, inset default').shows?.of[1].member], [true, M('outline', 'inverse', 'hover')], 'states/the ones made for an inverse surface stand on one');
  ok(colors.every((t) => t.shows?.of.length === t.head.length), 'states/every color table has its states over it');
  ok(ours.sections.filter((s) => s.id !== 'color').every((s) => s.tables.every((t) => !t.shows)), 'states/and no other table has');
  is(section(theirs, 'color')!.tables[0].shows, { of: [{ member: 'Size=S, State=Rest', caption: 'Rest' }, { member: 'Size=L, State=Hover', caption: 'Hover' }] }, 'states/somebody else’s component: Hover is shown in the size that has it, and no variant is made up');
  ok(section(ours, 'color')!.line.includes('color/border/transparent holds the width of a border that isn’t shown') && !section(theirs, 'color')!.line.includes('transparent'), 'plan/a border that only holds its width is named once in words, where there is one (#5637)');
}

console.log('\ndrawing it, in a file with no component in it\n');
const text = (n: Any): string[] => [...(n.type === 'TEXT' && n.visible !== false ? [String(n.characters)] : []), ...(n.visible === false ? [] : n.type === 'TEXT' ? [] : n.children.flatMap(text))];
const file = (): { host: DocsHost; specs: Any; parts: Any; draw: (p?: SheetPlan, pause?: () => Promise<void>, left?: () => void) => Promise<SheetResult> } => {
  const host = new DocsHost(), specs = host.page('Specs'), parts = host.page('↳ File Components');
  return { host, specs, parts, draw: (p = theirs, pause = async () => undefined, left = () => undefined) => drawSheet(host.api, specs, parts, p, { member: () => { const c = host.node('COMPONENT'); c.name = 'x'; return c; }, variable: async () => null, pause, left }) };
};
const f = file(), note = f.host.node('FRAME');
note.name = "a designer’s note"; note.x = 100; note.y = 40; note.resize(500, 300); f.specs.appendChild(note);
const r = await f.draw(), sheet = r.sheet as Any;
ok(r.drawn && !r.replaced && f.specs.children.length === 2 && sheet.width === 2200, `draw/one frame, 2200 wide, on a page with no component set (${f.specs.children.map((n: Any) => n.name).join(', ')})`);
{
  // #3928: the header and Text parts are built at a style guide's widths; here each fills this sheet's.
  // The stand-in works out no filled width, so the sizing that gets it there is read.
  const notes = sheet.findAll((n: Any) => n.name === 'Notes')[0].children, made = f.host.pages[1].children;
  const part = (name: string): Any => made.find((n: Any) => n.name === name);
  const at = (n: Any): unknown => n.layoutSizingHorizontal;
  is([at(sheet.children[0]), notes.map(at), ['_Docs-header', '_Docs-text'].map((p) => part(p).findAll((n: Any) => n.name === 'Title').map(at))],
    ['FILL', theirs.column.map(() => 'FILL'), [['FILL'], ['FILL']]], 'draw/the header and each note in the column are set to fill this sheet');
}
ok(sheet.x >= 600 && sheet.y === 40, `draw/clear of the page: right of what is there (${sheet.x}, ${sheet.y})`);
const said = text(sheet).join('\n');
const every = [theirs.title, ...theirs.column.flatMap((c) => [c.title, c.text]), ...theirs.sections.flatMap((s) => [s.title, s.line, ...(s.author ? [s.author.mark] : []), ...s.tables.flatMap((t) => [...t.head, ...t.rows.flatMap((x) => [x.name, ...x.cells.map((c) => c.text)])])])];
const unsaid = every.filter((w) => !said.replace(/\/\n/g, '/').includes(w));
is(unsaid, [], `draw/every word of the plan is on the canvas (${every.length})`);
ok(f.host.pages[1].children.length === 5, `draw/the parts go on their own page (${f.host.pages[1].children.map((n: Any) => n.name).join(', ')})`);
is(JSON.parse(sheet.getSharedPluginData('prism3', SHEET_KEY)), { id: 'COMPONENT_SET:Chip', name: 'Chip', key: 'k', at: String(sheet.id) }, 'draw/it keeps the component by key and id, never by place, and its own id beside them');
{
  const raw = sheet.findAll((n: Any) => n.name === 'Swatch' && JSON.stringify(n.fills[0]?.color) === '{"r":1,"g":1,"b":1}');
  ok(raw.length > 0 && raw.every((n: Any) => n.strokes.length === 1 && n.strokes[0].color.r > 0.8 && n.strokes[0].color.r < 0.9 && n.strokeWeight === 1), `draw/a white swatch has a gray edge in a file with no brand (${raw.length})`);
}

console.log('\ndrawing it again\n');
sheet.x = 5000; sheet.y = 700;
const second = await f.draw();
ok(second.replaced && !second.kept && f.specs.children.length === 2 && (second.sheet as Any).x === 5000 && (second.sheet as Any).y === 700, 'redraw/an unedited sheet is replaced where it was moved to');
const away = await f.draw({ ...theirs, component: { id: 'another:id', name: 'Chip', key: 'k' } });
ok(away.replaced && f.specs.children.length === 2, 'redraw/the same component from another file is the same sheet: its key says so');
const mine = (away.sheet as Any).findAll((n: Any) => n.type === 'TEXT' && n.characters === 'Star' || n.characters === 'Raised')[0] ?? (away.sheet as Any).findAll((n: Any) => n.type === 'TEXT')[3];
f.host.loaded.add('Inter|Regular'); mine.characters = 'my own words';
const third = await f.draw();
ok(!third.replaced && third.kept === 1 && f.specs.children.length === 3 && text(f.specs).includes('my own words'), 'redraw/an edited sheet is kept as it is, and named');
const other = await f.draw({ ...theirs, component: { id: 'z', name: 'Other', key: 'z' } });
ok(!other.replaced && f.specs.children.length === 4, 'redraw/another component\'s sheet touches none of them');
{
  const g = file(); await g.draw(); const before = g.specs.children.map((n: Any) => n.id);
  g.host.failInstance = 9;
  let threw = false; try { await g.draw(); } catch { threw = true; }
  is([threw, g.specs.children.map((n: Any) => n.id)], [true, before], 'draw/a draw that fails leaves the sheet that was there, and nothing else');
}

console.log('\nwhat people write on it\n');
const frameOf = (s: Any, id: string): Any => s.findAll((n: Any) => n.getSharedPluginData('prism3', AUTHOR_KEY) === id)[0];
const write = (g: ReturnType<typeof file>, s: Any, id: string, words: string): Any => { const at = frameOf(s, id); g.host.loaded.add('Inter|Regular'); at.children[0].characters = words; return at; };
const tag = { id: theirs.component.id, name: 'Chip', key: 'k' };
{
  const g = file(), a = (await g.draw()).sheet as Any;
  is([frameOf(a, 'purpose').parent.name, text(frameOf(a, 'purpose')), await writtenOn(sheetsOf(g.specs.children, tag))], ['Purpose', ['Needs an author'], []], 'authors/each section has one frame of its own, and a new one is not written');
  const wrote = write(g, a, 'purpose', 'A small label people can pick.'), id = wrote.id;
  const more = g.host.node('TEXT'); more.characters = 'And a second layer.'; wrote.appendChild(more);
  is(await writtenOn(sheetsOf(g.specs.children, tag)), ['purpose'], 'authors/writing is found by the component, from its id or its key');
  const b = await g.draw(planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: ['purpose'], leaveOut: true })), now = frameOf(b.sheet, 'purpose');
  ok(b.replaced && !b.kept && b.written === 1 && g.specs.children.length === 1 && now.id === id && now.children.length === 2 && text(now)[0] === 'A small label people can pick.', 'authors/writing in a frame is no edit of the sheet: a redraw replaces the sheet and moves the very same frame, with the option off');
  ok(now.parent.children.length === 2 && !frameOf(b.sheet, 'use') && text(b.sheet).includes('3 sections nobody has written are left out.'), 'authors/it is in the place of the empty one, and the other three are counted');
  const c = await g.draw(planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: ['purpose'] }));
  ok(c.written === 1 && frameOf(c.sheet, 'purpose').id === id && text(frameOf(c.sheet, 'use'))[0] === 'Needs an author', 'authors/turned on again, the empty ones are back and the written one never left');
  // Written after the plan was made, with the option off: the plan has no place for it.
  write(g, c.sheet as Any, 'use', 'Use it in a filter bar.');
  const d = await g.draw(planFor({ type: 'sheet-facts', id: 1, facts: facts, records: records, brand: null, written: ['purpose'], leaveOut: true })).catch(() => null);
  ok(d?.replaced === 0 && d.kept === 1 && !(c.sheet as Any).removed && text(c.sheet).includes('Use it in a filter bar.'), 'authors/a section the plan has no place for keeps its whole sheet');
}
{
  const g = file(), a = (await g.draw()).sheet as Any;
  const from = write(g, a, 'writing', 'Two words at most.');
  a.fills = [];
  const b = await g.draw(), copy = frameOf(b.sheet, 'writing');
  ok(b.kept === 1 && b.written === 1 && !from.removed && from.parent.parent === a.children[1].children[1] && copy.id !== from.id && text(copy)[0] === 'Two words at most.', 'authors/from an edited sheet that is kept, the writing is copied and the original stays');
  const c = await g.draw();
  ok(c.replaced && c.kept === 1 && frameOf(c.sheet, 'writing').id === copy.id && (c.sheet as Any).findAll((n: Any) => n.characters === 'Two words at most.').length === 1, 'authors/drawn again, it is there once and not once for each redraw');
}

console.log('\nwhat people do to it while it is still being drawn\n');
{
  /** The sheet being drawn, handed to `act` once, at the first pause where `act` finds what it needs. */
  const during = (g: ReturnType<typeof file>, act: (s: Any) => boolean): (() => Promise<void>) => {
    const had = new Set(g.specs.children.map((n: Any) => n.id)); let done = false;
    return async () => { const s = done ? null : g.specs.children.find((n: Any) => n.type === 'FRAME' && !had.has(n.id)); if (s) done = act(s); };
  };
  const type = (g: ReturnType<typeof file>, id: string, words: string) => (s: Any): boolean => { if (!frameOf(s, id)?.children.length) return false; write(g, s, id, words); return true; };
  const reword = (g: ReturnType<typeof file>) => (s: Any): boolean => { const t = s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Text' && n.characters.startsWith('Brand/Main'))[0]; if (!t) return false; g.host.loaded.add('Inter|Regular'); t.characters = 'my own value'; return true; };
  const jot = (g: ReturnType<typeof file>) => (s: Any): boolean => { const t = g.host.node('TEXT'); g.host.loaded.add('Inter|Regular'); t.characters = 'a note to self'; s.appendChild(t); return true; };
  {
    const g = file(), a = await g.draw(theirs, during(g, type(g, 'purpose', 'Typed while it drew.')));
    is([await writtenOn(sheetsOf(g.specs.children, tag)), text(frameOf(a.sheet, 'purpose'))], [['purpose'], ['Typed while it drew.']], 'while/words typed in a new frame are found as written');
    const b = await g.draw();
    ok(b.replaced && !b.kept && b.written === 1 && text(frameOf(b.sheet, 'purpose'))[0] === 'Typed while it drew.', 'while/words typed in a new frame are carried by the next draw, which replaces the sheet');
  }
  {
    const g = file(); write(g, (await g.draw()).sheet, 'purpose', 'From the old sheet.');
    const b = await g.draw(theirs, during(g, type(g, 'purpose', 'Typed in the new one.'))), all = text(b.sheet);
    ok(b.replaced && all.includes('From the old sheet.') && all.includes('Typed in the new one.'), 'while/words in the new frame and in the old one are both on the sheet');
    const c = await g.draw(), then = text(c.sheet);
    ok(c.replaced && g.specs.children.length === 1 && then.filter((t) => t === 'From the old sheet.' || t === 'Typed in the new one.').length === 2, 'while/and both are still there, once each, after the next draw');
  }
  {
    const g = file(), old = (await g.draw()).sheet as Any; write(g, old, 'purpose', 'From the kept sheet.'); old.fills = [];
    const b = await g.draw(theirs, during(g, type(g, 'purpose', 'Typed in the new one.')));
    ok(b.kept === 1 && text(old).includes('From the kept sheet.') && text(b.sheet).includes('Typed in the new one.'), 'while/words in the new frame stay when the old sheet is kept');
  }
  for (const [what, act, words] of [['a layer added', jot, 'a note to self'], ['a row reworded', reword, 'my own value']] as const) {
    const g = file(), a = (await g.draw(theirs, during(g, act(g)))).sheet as Any, b = await g.draw();
    ok(!b.replaced && b.kept === 1 && !a.removed && text(a).includes(words), `while/${what} is an edit: the next draw keeps that sheet`);
  }
  {
    const g = file(), a = (await g.draw(theirs, during(g, (s) => { const r = s.findAll((n: Any) => n.name === 'Whole component, fill')[0]; if (!r) return false; r.remove(); return true; }))).sheet as Any, b = await g.draw();
    ok(b.kept === 1 && !a.removed, 'while/a row taken out is an edit too');
  }
  {
    const g = file(), a = (await g.draw(theirs, during(g, (s) => { s.x = 9000; s.y = 80; return true; }))).sheet as Any;
    is([a.x, a.y], [9000, 80], 'while/a sheet moved while it draws stays where it was put');
  }
  {
    const g = file(), typed = during(g, type(g, 'purpose', 'Typed before it failed.')); let said = '';
    const stop = async (): Promise<void> => { await typed(); if (text(g.specs).includes('Typed before it failed.')) throw new TypeError('Figma stopped.'); };
    let left = 0; await g.draw(theirs, stop, () => { left++; }).catch((e: Error) => { said = `${e.name}: ${e.message}`; });
    ok(g.specs.children.length === 1 && text(g.specs).includes('Typed before it failed.') && left === 1 && said === 'TypeError: Figma stopped.', `while/a draw that fails leaves a sheet somebody wrote in, and tells its caller (${said})`);
    const b = await g.draw();
    ok(b.kept === 1 && b.written === 1 && text(frameOf(b.sheet, 'purpose'))[0] === 'Typed before it failed.', 'while/and the next draw carries those words');
  }
  {
    const g = file(); let n = 0, left = 0; await g.draw(theirs, async () => { if (++n === 5) throw new Error('Figma stopped.'); }, () => { left++; }).catch(() => undefined);
    is([n, left, g.specs.children.length], [5, 0, 0], 'while/a draw that fails part way with nobody at it leaves nothing');
  }
  // WHAT SOMEBODY TAKES OUT OF A SHEET THAT IS STILL BEING DRAWN, and both ways the draw can then stop.
  const rowOf = (s: Any): Any => s.findAll((n: Any) => n.name === 'Whole component, fill')[0];
  const written = (g: ReturnType<typeof file>, s: Any): Any => (frameOf(s, 'purpose')?.children.length ? write(g, s, 'purpose', 'Mine.') : null);
  const alive = (g: ReturnType<typeof file>, x: Any): boolean => { for (let p = x; p && !p.removed; p = p.parent) if (g.host.pages.includes(p)) return true; return false; };
  const WHAT: [string, (g: ReturnType<typeof file>, s: Any) => Any][] = [
    ['a written frame', written], ['a finished row', (_g, s) => rowOf(s)], ['a cell of a finished row', (_g, s) => rowOf(s)?.children[1]], ['a whole section', (g, s) => written(g, s)?.parent],
  ];
  const WHERE: [string, (g: ReturnType<typeof file>, x: Any) => void][] = [
    ['onto the page', (g, x) => g.specs.appendChild(x)], ['to another page', (g, x) => g.host.page('Mine').appendChild(x)], ['into a group', (g, x) => { const o = g.host.node('GROUP'); g.specs.appendChild(o); o.appendChild(x); }],
  ];
  for (const [what, pick] of WHAT) for (const [where, take] of WHERE) for (const how of ['the sheet deleted', 'the draw failing'] as const) {
    const g = file(); let x: Any = null, was = '', left = 0, threw = false;
    const act = during(g, (s) => { x = pick(g, s) ?? null; if (!x) return false; was = text(x).join(); take(g, x); if (how === 'the sheet deleted') s.remove(); return true; });
    await g.draw(theirs, async () => { await act(); if (x && how === 'the draw failing') throw new Error('Figma stopped.'); }, () => { left++; }).catch(() => { threw = true; });
    const sheets = g.specs.children.filter((n: Any) => n.name === 'Chip specs (unfinished)').length, stands = how === 'the draw failing' ? 1 : 0;
    ok(threw && !!x && alive(g, x) && was !== '' && text(x).join() === was && left === stands && sheets === stands && g.specs.children.length === stands + (where === 'to another page' ? 0 : 1), `out/${what} taken ${where}, then ${how}: it stays as it was, and nothing of the draw’s is left loose`);
  }
  for (const how of ['the sheet deleted', 'the draw failing'] as const) {
    // While the next row's colors are looked up.
    const g = file(); let row: Any = null, copy: Any = null;
    const variable = async (): Promise<null> => { const s = g.specs.children[0]; if (row) return null; row = rowOf(s); if (!row) return null; copy = s.children[0].clone(); g.specs.appendChild(copy); g.specs.appendChild(row); if (how === 'the draw failing') throw new Error('Figma stopped.'); s.remove(); return null; };
    await drawSheet(g.host.api, g.specs, g.parts, theirs, { member: () => undefined, variable, pause: async () => undefined }).catch(() => undefined);
    ok(!!row && alive(g, row) && alive(g, copy), `out/a row, and a copy of a piece, while the next row waits, then ${how}: both stay`);
  }
  for (const end of ['fails', 'finishes'] as const) {
    const g = file(); let note: Any = null, left = 0;
    const variable = async (): Promise<null> => { const at = note ? null : rowOf(g.specs.children[0]); if (!at) return null; note = g.host.node('TEXT'); g.host.loaded.add('Inter|Regular'); note.characters = 'a note in a row'; at.appendChild(note); if (end === 'fails') throw new Error('Figma stopped.'); return null; };
    await drawSheet(g.host.api, g.specs, g.parts, theirs, { member: () => undefined, variable, pause: async () => undefined, left: () => { left++; } }).catch(() => undefined);
    const b = await g.draw();
    ok(!!note && alive(g, note) && b.kept === 1 && left === (end === 'fails' ? 1 : 0), `out/a note in a row while the next one waits, and the draw ${end}: the sheet stays with it, at the next draw too`);
  }
  for (const [where, go] of [['on the page', (_g: Any, s: Any) => { s.x = 9000; }], ['to another page', WHERE[1][1]], ['into a group', WHERE[2][1]]] as const) {
    const g = file(); let s: Any = null, left = 0;
    const act = during(g, (x) => { s = x; go(g, x); return true; });
    await g.draw(theirs, async () => { await act(); throw new Error('Figma stopped.'); }, () => { left++; }).catch(() => undefined);
    ok(alive(g, s) && left === 1 && s.x === (where === 'on the page' ? 9000 : 0), `out/a sheet moved ${where}, and the draw then fails: it stays there, and the caller is told`);
  }
  {
    const g = file(); write(g, (await g.draw()).sheet, 'purpose', 'From the old sheet.');
    let empty: Any = null;
    const b = await g.draw(theirs, during(g, (s) => { empty = frameOf(s, 'purpose'); if (!empty?.children.length) return false; g.specs.appendChild(empty); return true; }));
    ok(alive(g, empty) && text(b.sheet).includes('From the old sheet.'), 'out/an empty frame taken out stays where it was put when older writing arrives');
  }
  {
    const g = file(), old = (await g.draw()).sheet as Any, b = await g.draw(theirs, during(g, () => { g.host.page('Kept').appendChild(old); return true; }));
    ok(alive(g, old) && b.replaced === 0 && b.drawn, 'out/an earlier sheet taken to another page while the new one draws stays there');
    const c = await g.draw(theirs, during(g, () => { (b.sheet as Any).remove(); return true; }));
    ok(c.drawn && c.replaced === 0 && g.specs.children.length === 1, 'out/an earlier sheet deleted while the new one draws is no failure');
  }
  {
    const g = file(), bare = { ...theirs, sections: theirs.sections.map((s) => ({ ...s, example: undefined })) }; let n = 0, last = 0;
    const old = (await g.draw(bare, async () => { last++; })).sheet as Any;
    const threw = await g.draw(bare, async () => { if (++n === last) g.specs.children.find((x: Any) => x.id !== old.id).remove(); }).then(() => false, () => true);
    ok(threw && n === last && alive(g, old) && g.specs.children.length === 1, 'out/the new sheet deleted at the last moment: the earlier one stays');
  }
  {
    const g = file(), old = (await g.draw()).sheet as Any; write(g, old, 'purpose', 'From the old sheet.');
    const b = await g.draw(theirs, during(g, (s) => { const at = frameOf(s, 'purpose'); if (!at?.children.length) return false; at.parent.remove(); return true; })).catch(() => null);
    ok(b?.cut === true && !b.drawn && b.replaced === 0 && alive(g, old) && text(old).includes('From the old sheet.'), 'out/a section deleted from the new sheet: the earlier one stays, with what somebody wrote there');
  }
}

console.log('\na sheet, a section or a row deleted or moved, at every point the draw waits\n');
{
  const read = (f: string): Any => JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/aurora/${f}`, import.meta.url), 'utf8'));
  // Every kind of piece, few of each: a plain row, a table with swatches bound, raw and styled, an example and two frames to write in.
  const cell = (text: string, paint?: Any): Any => ({ text, ...(paint ? { paint } : {}) });
  const small: SheetPlan = { ...theirs, column: theirs.column.slice(0, 2), sections: [
    { id: 'properties', title: 'Properties', line: 'l', tables: [{ head: [], rows: [{ name: 'Size', cells: [cell('S')] }, { name: 'State', cells: [cell('Rest')] }] }] },
    { id: 'measure', title: 'Measurements', line: 'l', tables: [], example: { member: 'x', caption: 'x', marks: [] } },
    { id: 'color', title: 'Color', line: 'l', tables: [{ title: 'First', head: ['Rest', 'Hover'], rows: [{ name: 'fill', cells: [cell('Brand/Main', { var: 'v2' }), cell('#FF0000 · raw', { hex: '#FF0000' })] }, { name: 'ink', cells: [cell('Style', { style: 'nope' }), cell('None')] }] }] },
    ...theirs.sections.filter((s) => s.author).slice(0, 2)] };
  const world = async (): Promise<{ host: DocsHost; specs: Any; old: Any; set: Any; draw: (onWait?: (call: string) => void | Promise<void>) => Promise<SheetResult> }> => {
    const host = brandFile(read), specs = host.page('Specs'), parts = host.page('↳ File Components'), set = host.node('COMPONENT_SET');
    set.name = 'Chip'; set.x = 0; set.y = 0; set.resize(900, 700); specs.appendChild(set);
    const draw = async (onWait?: (call: string) => void | Promise<void>): Promise<SheetResult> => {
      const told = async (call: string): Promise<void> => { await null; await onWait?.(call); };
      host.wait = onWait ?? null;
      try { return await drawSheet(host.api, specs, parts, small, { member: () => { const c = host.node('COMPONENT'); c.name = 'x'; return c; }, variable: async () => { await told('variable'); return { ...host.vars.find((v) => v.resolvedType === 'COLOR')!, resolveForConsumer: () => ({ value: { r: 1, g: 0, b: 0, a: 1 } }) } as Any; }, pause: () => told('pause') }); } finally { host.wait = null; }
    };
    const old = (await draw()).sheet as Any;
    for (const f of host.styles) host.loaded.add(`${f.fontName.family}|${f.fontName.style}`);
    host.loaded.add('Inter|Regular'); frameOf(old, 'purpose').children[0].characters = 'From before.';
    return { host, specs, old, set, draw };
  };
  const newest = (w: { specs: Any; old: Any; set: Any }): Any => w.specs.children.find((n: Any) => n !== w.old && n.type === 'FRAME' && n.getSharedPluginData('prism3', SHEET_KEY));
  const lastSection = (s: Any): Any => s.findAll((n: Any) => n.name === 'Sections')[0]?.children.slice(-1)[0], lastRow = (s: Any): Any => { const x = lastSection(s), y = x && x.children.length > 1 ? x.children.slice(-1)[0] : undefined; return y?.getSharedPluginData('prism3', AUTHOR_PRINT) ? undefined : y; }; // a finished frame to write in is somebody's to take (`out/an empty frame`)
  /** Everything a layer holds, so one can be compared with itself later. */
  const shape = (n: Any): Any => [n.type, n.name, n.id, n.type === 'TEXT' ? n.characters : '', n.type === 'TEXT' ? [] : n.children.map(shape)];
  const PIECES: [string, (s: Any) => Any][] = [['the sheet', (s) => s], ['a section', lastSection], ['a row', lastRow]];
  const gone = async (of: (s: Any) => Any, act: 'deleted' | 'taken out' | 'taken out, then the sheet deleted'): Promise<{ points: number; bad: string[] }> => {
    const bad: string[] = [], calls = new Set<string>(); let points = 0;
    for (let i = 0; i < 400; i++) {
      const w = await world(); let n = -1, x: Any = null, was = '', live = false, at = '', whole = false;
      const res = await w.draw((call) => {
        n++; if (n !== i) return;
        at = call; const s = newest(w), hit = s && of(s); if (!hit) return;
        live = s.getSharedPluginData('prism3', SHEET_OPEN) === '1' || s.name.endsWith(UNFINISHED); x = hit; whole = hit === s;
        if (act === 'deleted') { x.remove(); return; }
        if (whole) { x.x = 7000; x.y = 90; return; }
        w.specs.appendChild(x); was = JSON.stringify(shape(x)); if (act !== 'taken out') s.remove();
      }).then((r) => ({ r, e: null as Any }), (e: Any) => ({ r: null as SheetResult | null, e }));
      if (n < i) break;
      if (!x) continue;
      points++; calls.add(at);
      const say = (why: string): void => { bad.push(`wait ${i}, ${at}: ${why}${res.e ? ` (${res.e.message})` : ''}`); }, page = w.specs.children.map((c: Any) => c.name).join(', ');
      const sheetGone = act !== 'taken out' && (whole || act !== 'deleted'), movedOnly = whole && act === 'taken out';
      if (act !== 'deleted' && !movedOnly && (x.removed || JSON.stringify(shape(x)) !== was)) say('what was taken out changed');
      if (sheetGone) { if (res.e?.name !== 'SheetStopped' || res.e.how !== 'deleted') say('it did not end by saying the sheet was deleted'); if (live && (w.old.removed || !text(w.old).includes('From before.'))) say('the earlier sheet changed'); if (w.specs.children.length !== (act === 'deleted' ? 2 : 3)) say(`left on the page: ${page}`); }
      else if (movedOnly) { const s = res.r?.sheet as Any; if (!res.r?.drawn || s.x !== 7000 || s.y !== 90 || s.name !== 'Chip specs' || !w.old.removed) say('a moved sheet did not finish where it was put'); }
      else if (live) { const s = res.r?.sheet as Any; if (!res.r?.cut || res.r.drawn) say('a sheet with a part gone was called drawn'); else if (!s.name.endsWith(UNFINISHED) || w.old.removed || !text(w.old).includes('From before.')) say('the earlier sheet, or the unfinished one’s name, changed'); if (w.specs.children.length !== (act === 'deleted' ? 3 : 4)) say(`left on the page: ${page}`); }
      else if (!res.r?.drawn) say('a finished sheet was not called drawn');
    }
    for (const c of of === lastRow ? ['pause', 'variable'] : ['pause', 'variable', 'setTextStyleIdAsync', 'setFillStyleIdAsync', 'loadFontAsync']) if (!calls.has(c)) bad.push(`never tried at ${c}`);
    return { points, bad };
  };
  for (const [what, of] of PIECES) for (const act of ['deleted', 'taken out', 'taken out, then the sheet deleted'] as const) {
    if (what === 'the sheet' && act.includes('then')) continue;
    const { points, bad } = await gone(of, act);
    ok(points > 10 && !bad.length, `wait/${what} ${what === 'the sheet' && act === 'taken out' ? 'moved' : act}, at each of ${points} points${bad.length ? `: ${bad.length} wrong, first ${bad.slice(0, 2).join('; ')}` : ''}`);
  }
  // THE ROW STILL WAITING, which isn't in the sheet yet: a loose layer of the page, where a person can reach it too.
  const waitingRow = (w: Awaited<ReturnType<typeof world>>): Any => w.specs.children.find((c: Any) => c.type === 'FRAME' && c !== w.old && c !== newest(w));
  const loose = (w: Awaited<ReturnType<typeof world>>, sheet: Any): Any[] => w.specs.children.filter((c: Any) => c.type !== 'COMPONENT' && ![w.old, w.set, sheet].includes(c));
  const meddle = async (act: (w: Awaited<ReturnType<typeof world>>, row: Any) => Any, then: 'finishes' | 'fails' | 'sheet deleted', right: (w: Awaited<ReturnType<typeof world>>, x: Any, r: SheetResult | Error) => boolean): Promise<[number, string[]]> => {
    let points = 0; const bad: string[] = [];
    for (let i = 0; i < 400; i++) {
      const w = await world(); let n = -1, x: Any = null;
      const r = await w.draw(async () => {
        // Nobody can reach the page until the code that made the row has handed back.
        if (++n !== i) return; await null; const row = waitingRow(w); if (!row?.children.length) return;
        x = act(w, row); if (then === 'fails') throw new TypeError('Figma stopped.'); if (then === 'sheet deleted') newest(w).remove();
      }).catch((e: Error) => e);
      if (n < i) break;
      // A font or a style Figma refuses is named and drawn without, so that refusal fails nothing.
      if (!x || (then === 'fails' && !(r instanceof Error) && r.drawn)) continue;
      points++;
      if (w.old.removed !== (then === 'finishes' && !(r instanceof Error) && r.drawn) || !right(w, x, r)) bad.push(`wait ${i}: ${r instanceof Error ? r.message : JSON.stringify({ cut: r.cut, drawn: r.drawn })}, left ${loose(w, newest(w)).map((c) => c.name)}`);
    }
    return [points, bad];
  };
  const onPage = (w: Awaited<ReturnType<typeof world>>, x: Any): boolean => { for (let p = x; p && !p.removed; p = p.parent) if (p === w.specs) return true; return false; };
  const putShape = (w: Awaited<ReturnType<typeof world>>, row: Any): Any => { const x = w.host.node('RECTANGLE'); row.appendChild(x); return x; };
  const aText = (row: Any): Any => row.children.find((c: Any) => c.type === 'TEXT');
  const cutShort = (r: SheetResult | Error): boolean => !(r instanceof Error) && r.cut === true && !r.drawn;
  const MEDDLE: [string, (w: Any, row: Any) => Any, 'finishes' | 'fails' | 'sheet deleted', (w: Any, x: Any, r: SheetResult | Error) => boolean][] = [
    ['the row deleted: the rest is drawn, it isn\'t called drawn, and nothing is left loose', (_w, row) => { row.remove(); return row; }, 'finishes', (w, _x, r) => cutShort(r) && !loose(w, newest(w)).length],
    ['a text in it deleted: the same', (_w, row) => { const t = aText(row); t?.remove(); return t; }, 'finishes', (w, _x, r) => cutShort(r) && !loose(w, newest(w)).length],
    ['a text taken out of it: it stays where it was put', (w, row) => { const t = aText(row); if (t) w.specs.appendChild(t); return t; }, 'finishes', (w, x, r) => cutShort(r) && x.parent === w.specs && loose(w, newest(w)).length === 1],
    ['a text taken out of it, and the draw fails: it stays where it was put', (w, row) => { const t = aText(row); if (t) w.specs.appendChild(t); return t; }, 'fails', (w, x) => x.parent === w.specs && loose(w, newest(w)).length === 1],
    ['a shape put in it: it is in the sheet', putShape, 'finishes', (w, x, r) => !(r instanceof Error) && r.drawn && onPage(w, x) && !loose(w, r.sheet).length],
    ['a shape put in it, and the draw fails: the row stays with it', putShape, 'fails', (w, x, r) => r instanceof Error && onPage(w, x) && x.parent.children.length > 1],
    ['a shape put in it, and the sheet deleted: the row stays with it', putShape, 'sheet deleted', (w, x, r) => r instanceof Error && onPage(w, x) && loose(w, newest(w)).length === 1],
  ];
  for (const [what, act, then, right] of MEDDLE) {
    const [points, bad] = await meddle(act, then, right);
    ok(points > 2 && !bad.length, `#7202 row/${what} (${points} points${bad.length ? `, ${bad.length} wrong: ${bad.slice(0, 2).join('; ')}` : ''})`);
  }
  {
    // The hex beside a swatch is the one the sheet's own modes give: a row that isn't in the sheet yet may show others.
    const g = file(), from: boolean[] = [], inSheet = (x: Any): boolean => { for (let p = x; p; p = p.parent) if (p.type === 'FRAME' && p.getSharedPluginData('prism3', SHEET_KEY)) return true; return false; };
    await drawSheet(g.host.api, g.specs, g.parts, theirs, { member: () => undefined, pause: async () => undefined, variable: async () => ({ resolveForConsumer: (x: Any) => { from.push(inSheet(x)); return { value: { r: 1, g: 0, b: 0, a: 1 } }; } }) as Any });
    ok(from.length > 2 && from.every(Boolean), `#7202 row/a color's value is asked of a layer in the sheet, each of ${from.length} times`);
  }
  {
    // Nowhere near the component or the sheet before it, at any point, and named so a person can tell it from that one.
    const w = await world(), seen = new Set<string>(); let wrong = 0;
    const r = await w.draw(() => { const s = newest(w); if (!s) return; const first = s.x >= w.set.x + w.set.width && s.x >= w.old.x + w.old.width; if (!first) wrong++; seen.add(s.name); });
    ok(wrong === 0 && [...seen].join() === 'Chip specs (unfinished)' && (r.sheet as Any).name === 'Chip specs', `place/the sheet is drawn clear of the component and of the earlier sheet from its first layer, and is named unfinished until it ends (${wrong} times over something; ${[...seen].join()})`);
  }

  // A sheet left unfinished: the plugin is closed at each point, so the draw never answers again.
  const abandon = async (i: number): Promise<{ w: Awaited<ReturnType<typeof world>>; left: Any; reached: boolean }> => {
    const w = await world(); let n = -1, stop: () => void = () => undefined; const closed = new Promise<void>((x) => { stop = x; });
    // Closed: that call is never answered, so the draw goes no further and cleans nothing up.
    await Promise.race([closed, w.draw(() => { if (++n !== i) return; stop(); return new Promise<void>(() => undefined); })]);
    // A row's texts wait together: the others are answered before anybody looks.
    await new Promise((done) => { setTimeout(done, 0); });
    w.host.wait = null;
    return { w, left: newest(w), reached: n >= i };
  };
  {
    let points = 0, strays = 0, half = 0; const bad: string[] = [];
    for (let i = 0; i < 400; i++) {
      const { w, left, reached } = await abandon(i);
      if (!reached) break;
      if (!left || w.old.removed) continue;
      points++;
      // Everything in a section has its print, or is a frame to write in: a row is in the sheet whole, or not at all.
      for (const x of left.findAll((n: Any) => n.name === 'Sections')[0]?.children.flatMap((c: Any) => c.children) ?? []) if (!x.getSharedPluginData('prism3', SHEET_PIECE) && !x.getSharedPluginData('prism3', AUTHOR_PRINT)) half++;
      strays = Math.max(strays, loose(w, left).length);
      const r = await w.draw();
      if (!left.removed || r.replaced !== 2 || r.kept || w.specs.children.filter((c: Any) => c.type === 'FRAME').length !== 1 || loose(w, r.sheet).length > 1 || !text(r.sheet).includes('From before.')) bad.push(`wait ${i}: replaced ${r.replaced}, kept ${r.kept}`);
    }
    ok(points > 10 && !bad.length, `unfinished/left by a closed plugin at each of ${points} points: the next draw replaces it, and says nobody edited it${bad.length ? `: ${bad.length} wrong, first ${bad.slice(0, 2).join('; ')}` : ''}`);
    is([half, strays], [0, 1], '#7202 unfinished/no half-drawn row is ever in a sheet, and a plugin closed part way leaves one loose layer at most');
    // A row left waiting goes with the next draw, unless somebody has changed it.
    const note = (x: Any): Any => { x.annotations = [{ label: 'Ask about this' }]; return x; }, set = (k: string, v: unknown, of: (row: Any) => Any = (row) => row) => (_w: Any, row: Any): Any => { const x = of(row); if (x) x[k] = v; return x && row; };
    const link = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }], red = [solid(1, 0, 0)], aSwatch = (row: Any): Any => row.children.find((c: Any) => c.type === 'FRAME');
    const TOUCHES: [string, ((w: Any, row: Any) => Any) | null][] = [
      ['as it was left', null], ['with a shape in it', putShape], ['copied', (_w, row) => row.clone()],
      ['with its words changed', (w, row) => { const t = aText(row); if (t) { w.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Mine.'; } return t; }],
      ['with a note on it', (_w, row) => note(row)], ['with a note on a text in it', (_w, row) => aText(row) && note(aText(row)) && row], ['with a link', set('reactions', link)], ['with a link on a text in it', set('reactions', link, aText)],
      ['moved across', set('x', 400)], ['moved down', set('y', 30)], ['renamed', set('name', 'Mine')], ['with a text in it renamed', set('name', 'Mine', aText)],
      ['made wider', (_w, row) => { row.resize(row.width + 40, row.height); return row; }], ['made taller, which fixes its height', set('layoutSizingVertical', 'FIXED')], ['with a text in it resized', (_w, row) => { const t = aText(row); t?.resize(300, 40); return t && row; }],
      ['recolored', set('fills', red)], ['with a text in it recolored', set('fills', red, aText)], ['with a swatch in it recolored', set('fills', red, aSwatch)], ['locked', set('locked', true)], ['hidden', set('visible', false)], ['with a text in it hidden', set('visible', false, aText)], ['faded', set('opacity', 0.5)], ['with an export setting', set('exportSettings', [{ format: 'PNG' }])],
      ['with its texts in another order', (_w, row) => { const ts = row.children.filter((c: Any) => c.type === 'TEXT'); if (ts.length < 2) return null; row.insertChild(row.children.length, ts[0]); return row; }],
    ];
    // The points where a row waits, found by the first case, which tries them all.
    const waits: number[] = [];
    for (const [what, change] of TOUCHES) {
      let tried = 0, wrong = 0;
      for (const i of change ? waits : Array.from({ length: 400 }, (_, x) => x)) {
        const { w, left, reached } = await abandon(i);
        if (!reached) break;
        const row = left && !w.old.removed ? loose(w, left).find((c) => c.type === 'FRAME') : null; if (!row) continue; if (!change) waits.push(i);
        const x = change ? change(w, row) : row; if (!x) continue;
        if (what === 'copied') w.specs.appendChild(x);
        tried++;
        const r = await w.draw(), stays = loose(w, r.sheet);
        if (change ? !stays.length || x.removed || stays.length !== 1 : stays.length) wrong++;
      }
      ok(tried > 2 && !wrong, `#7202 stray/a row a closed plugin left, ${what}: the next draw ${change ? 'leaves it' : 'takes it away'} (${tried} points${wrong ? `, ${wrong} wrong` : ''})`);
    }
  }
  const THEIRS: [string, (w: Any, s: Any) => Any][] = [
    ['words in a frame to write in', (_w, s) => { const at = frameOf(s, 'purpose'); at.children[0].characters = 'Mine.'; return at; }],
    ['a row reworded', (w, s) => { const t = s.findAll((x: Any) => x.type === 'TEXT' && x.characters === 'None')[0]; w.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Mine.'; return t; }],
    ['a note', (w, s) => { const t = w.host.node('TEXT'); t.characters = 'Mine.'; s.appendChild(t); return t; }],
    ['a shape in the last row it drew', (w, s) => { const at = lastRow(s); if (!at) return null; const x = w.host.node('RECTANGLE'); at.appendChild(x); return x; }],
  ];
  for (const [what, act] of THEIRS) {
    let tried = 0, bad = 0;
    for (let i = 0; i < 400; i++) {
      const { w, left, reached } = await abandon(i);
      if (!reached) break;
      if (!left || w.old.removed) continue;
      let x: Any = null; try { x = act(w, left); } catch { /* not drawn that far */ }
      if (!x) continue;
      tried++;
      const r = await w.draw();
      if (left.removed || x.removed || r.kept !== 1 || r.replaced !== 1) bad++;
    }
    ok(tried > 0 && !bad, `unfinished/with a person's own on it, ${what}: the next draw keeps it whole (${tried} points${bad ? `, ${bad} wrong` : ''})`);
  }
}
{
  // Two untouched sheets for one component come to be when one is moved to another page, and back after a second is drawn.
  const g = file(), one = (await g.draw()).sheet as Any; one.x = 300; write(g, one, 'purpose', 'In the first.');
  g.host.page('Away').appendChild(one);
  const two = (await g.draw()).sheet as Any; two.x = 4000; write(g, two, 'purpose', 'In the second.'); g.specs.insertChild(0, one);
  const b = await g.draw(), all = text(b.sheet);
  ok(b.replaced === 2 && b.kept === 0 && g.specs.children.length === 1 && all.includes('In the first.') && all.includes('In the second.') && (b.sheet as Any).x === 300, `redraw/two untouched sheets are counted as two, and what is written on both is kept (${b.replaced})`);
}

console.log('\nfrom the selection, through main.ts\n');
{
  const h = new DocsHost(), page = h.page('Specs'), posts: Any[] = [], versions: string[] = [];
  const mk = (name: string): Any => { const c = h.api.createComponent(); c.name = name; Object.assign(c._own, { layoutMode: 'HORIZONTAL', paddingLeft: 12, layoutSizingHorizontal: 'HUG', layoutSizingVertical: 'HUG' }); return c; };
  const set = h.api.combineAsVariants([mk('Size=S'), mk('Size=L')], page); set.name = 'Card';
  const store: Record<string, string> = {}, data = { getSharedPluginData: (n: string, k: string) => store[`${n}/${k}`] ?? '', setSharedPluginData: (n: string, k: string, v: string) => { store[`${n}/${k}`] = v; }, getPluginData: () => '', setPluginData: () => undefined };
  const api = h.api;
  const cur = new Proxy(page, { get: (t, k) => (k === 'selection' ? sel : t[k]), set: (t, k, v) => { if (k === 'selection') sel = v; else t[k] = v; return true; } });
  let sel: Any[] = [];
  const fig: Any = { ...api, currentPage: cur, viewport: { scrollAndZoomIntoView: () => undefined }, showUI: () => undefined, on: () => undefined, off: () => undefined, notify: () => undefined,
    root: { ...data, name: 'f', get children() { return h.pages; }, appendChild: () => undefined, insertChild: (i: number, p: Any) => { h.pages.splice(h.pages.indexOf(p), 1); h.pages.splice(i, 0, p); }, findAllWithCriteria: api.root.findAllWithCriteria },
    createPage: () => h.page('Page'), clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
    saveVersionHistoryAsync: async (t: string) => { versions.push(t); return { id: 'v' }; }, getStyleByIdAsync: async () => null, getNodeByIdAsync: async (id: string) => sel.find((n) => String(n.id) === id) ?? page.children.find((n: Any) => String(n.id) === id) ?? null,
    variables: { ...api.variables, getVariableByIdAsync: async () => null, getVariableCollectionByIdAsync: async () => null },
    ui: { postMessage: (m: Any) => { posts.push(m); if (m.type === 'sheet-facts') queueMicrotask(() => fig.ui.onmessage({ type: 'sheet-plan', id: m.id, plan: planFor(m) })); }, resize: () => undefined, on: () => undefined } };
  (globalThis as Any).figma = fig; (globalThis as Any).__html__ = ''; (globalThis as Any).PRISM3_BUILD = 'test'; (globalThis as Any).PRISM3_DEV = false; (globalThis as Any).PRISM3_NETWORK = false;
  await import('./src/main');
  const asks = async (): Promise<Any> => { const t = await targetOf(sel[0]); return { layer: String(sel[0]?.id), id: typeof t === 'string' ? '' : String((t.target as Any).id) }; };
  const run = async (): Promise<Any> => { const of = await asks(); posts.length = 0; fig.ui.onmessage({ type: 'draw-sheet', of }); for (let i = 0; i < 4000 && !posts.some((p) => p.type === 'component-update-result'); i++) await new Promise((x) => setImmediate(x)); return posts.find((p) => p.type === 'component-update-result'); };
  const none = await run();
  is([none?.ok, none?.summary, versions.length], [false, 'That component is no longer in this file.', 0], 'main/a component that isn\'t there: it says so, and writes nothing');
  sel = [set.children[0].createInstance()];
  const v = await run(), drawn = page.children.find((n: Any) => n.name === 'Card specs');
  ok(v?.completed === true && !!drawn && versions.length === 1, `main/a copy of a component selected: its sheet is drawn after a version is saved (${v?.headline}: ${String(v?.summary).slice(0, 160)})`);
  ok(!JSON.stringify(posts.filter((p) => p.type === 'component-update-result')).includes('Card'), 'main/the result never names someone\'s component');
  ok(posts.find((p) => p.type === 'sheet-facts')?.facts.members.length === 2 && text(drawn).includes('S · L'), 'main/both variants were read through the copy');
  ok(posts.find((p) => p.type === 'component-update-result')?.sheet === String(drawn.id), 'main/the result names the sheet’s layer, for Show on canvas');
  ok(String(v?.summary).includes('Added the page "↳ File Components"'), 'main/a page made for the parts is said');
  is([posts.find((p) => p.type === 'sheet-facts')?.leaveOut, posts.find((p) => p.type === 'sheet-facts')?.written, text(drawn).filter((t) => t === 'Needs an author').length], [undefined, [], 4], 'main/the unwritten sections show unless the file says otherwise');
  fig.ui.onmessage({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null, sheetLeaveOut: true } });
  write({ host: h } as Any, drawn, 'accessibility', 'Reads its own name.');
  sel = [set];
  const quiet = await run(), again = page.children.filter((n: Any) => n.name === 'Card specs');
  ok(again.length === 1 && posts.find((p) => p.type === 'sheet-facts')?.leaveOut === true && text(again[0]).includes('Reads its own name.') && text(again[0]).includes('3 sections nobody has written are left out.') && String(quiet?.summary).includes('1 section somebody wrote is on it as written.'), `main/turned off in Docs: the empty ones go, the written one stays, and the result says so (${String(quiet?.summary).slice(0, 200)})`);
  fig.ui.onmessage({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null } });
  sel = [set];
  await run();
  ok(posts.find((p) => p.type === 'sheet-facts')?.leaveOut === true, 'main/a save of another Docs setting leaves the option as it was');
  const first = page.children.find((n: Any) => n.name === 'Card specs'); h.page('Away').appendChild(first);
  sel = [set]; await run(); page.appendChild(first); sel = [set];
  // Figma refuses to select a layer that is on another page, which a sheet can be by the time it's done.
  const show = fig.viewport.scrollAndZoomIntoView; fig.viewport.scrollAndZoomIntoView = () => { throw new Error('in scrollAndZoomIntoView: not on this page'); };
  const both = await run(); fig.viewport.scrollAndZoomIntoView = show;
  ok(both?.completed === true && String(both.lines[0]) === 'Replaced 2 sheets for the selected component with one.' && page.children.filter((n: Any) => n.name === 'Card specs').length === 1, `main/two untouched sheets replaced by one: the result says two, even if Figma won’t show the new one (${both?.lines[0]})`);
  sel = [set];
  ok((await run())?.lines[0] === 'Replaced the sheet for the selected component.', 'main/one sheet replaced says so as before');
  {
    // PEOPLE'S OWN WORK, AND THE WAY TO IT (#4882, PR 9). The sheet has the words written above. (mutations: `onlyWritten` dropped from
    // `SPEC_EDITS` → `edits/written`; `readLooseSheet` not asked → `edits/written`; `layers-gone` not posted → `edits/deleted`)
    const own = page.children.find((n: Any) => n.name === 'Card specs'), byId = fig.getNodeByIdAsync, zoomed: string[][] = [];
    let seq = 0;
    const edits = async (): Promise<Any> => { const n = ++seq, done = (p: Any): boolean => p.type === 'docs-state' && p.seq === n && (!!p.error || !!p.state?.specs.edited); fig.ui.onmessage({ type: 'docs-state-request', seq: n, edits: true }); for (let i = 0; i < 4000 && !posts.some(done); i++) await new Promise((x) => setTimeout(x, 1)); const a = posts.find(done); return a?.error ?? a?.state?.specs.edited; };
    const it = { layer: String(own.id), name: 'Card specs', id: 'Card' }, before = JSON.stringify(store), layers = page.findAll(() => true).length;
    is(await edits(), [{ ...it, written: true }], 'edits/written: a sheet drawn from a selection, with only the words somebody wrote in its frame, is listed as that');
    const t = own.findAll((x: Any) => x.type === 'TEXT' && String(x.characters).includes('S · L'))[0], was = t.characters; h.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Mine.';
    is(await edits(), [it], 'edits/edited: one with a word of ours reworded is an edit, whatever is written on it');
    t.characters = was;
    // Changed while it was drawn, a sheet is left with no record, and the next draw keeps it. (mutation: `recorded` asking `specRecorded` alone → this)
    const record = own.getSharedPluginData('prism3', 'componentSheetPrint'); own.setSharedPluginData('prism3', 'componentSheetPrint', '');
    is(await edits(), [it], 'edits/no record: a sheet somebody changed while it was drawn is listed as edited');
    own.setSharedPluginData('prism3', 'componentSheetPrint', record);
    fig.getNodeByIdAsync = async (id: string) => (id === String(own.id) ? own : null); fig.setCurrentPageAsync = async () => undefined;
    fig.viewport.scrollAndZoomIntoView = (ns: Any[]) => { zoomed.push(ns.map((n) => String(n.id))); };
    const go = async (): Promise<Any[]> => { posts.length = 0; page.selection = []; fig.ui.onmessage({ type: 'select-layers', ids: [String(own.id)] }); for (let i = 0; i < 20; i++) await new Promise((x) => setImmediate(x)); return posts.filter((p) => p.type === 'layers-gone'); };
    is([await go(), page.selection.map((n: Any) => String(n.id)), zoomed], [[], [String(own.id)], [[String(own.id)]]], 'edits/shown: it is selected and in view, and nothing is said to be gone');
    is(posts.filter((p) => p.type === 'layers-shown').map((p) => p.ids), [[String(own.id)]], '#7131 edits/shown: and the panel is told that it is in view');
    is([JSON.stringify(store) === before, page.findAll(() => true).length === layers], [true, true], 'edits/read only: reading and showing write nothing');
    fig.getNodeByIdAsync = async () => null;
    is([await go(), page.selection.length, zoomed.length], [[{ type: 'layers-gone', ids: [String(own.id)] }], 0, 1], 'edits/deleted: one deleted since is named as gone, and the view stays');
    fig.getNodeByIdAsync = byId; fig.viewport.scrollAndZoomIntoView = show; sel = [set];
  }
  {
    // A FILE THAT ONLY USES THE LIBRARY (#4882, PR 11): one placed copy, whose set is in another file. A write to it, or an import, is caught.
    const wrote: string[] = [], heard: (() => void)[] = [], stamp = '0.240.0|0123456789abcdef|3';
    const shut = (of: Any, more: Record<string, unknown>): Any => new Proxy(of, { get: (t, k) => (k in more ? more[k as string] : k === 'remote' ? true : /^(set|remove|append|insert)/.test(String(k)) ? () => { wrote.push(String(k)); } : t[k]), set: (_, k) => { wrote.push(String(k)); return true; } });
    const kids: Any[] = [], far = shut(set, { key: 'far-card', id: 'far:1', name: 'Card', children: kids });
    for (const c of set.children) kids.push(shut(c, { parent: far, getSharedPluginData: (_: string, k: string) => (k === 'memberStamp' ? stamp : '') }));
    let wait: Promise<void> | null = null;
    const copy = (): Any => ({ type: 'INSTANCE', id: 'copy', name: 'Card', getMainComponentAsync: async () => { const w = wait; wait = null; await w; return kids[0]; } });
    fig.importComponentSetByKeyAsync = fig.importComponentByKeyAsync = async () => { wrote.push('import'); throw new Error('no published component'); };
    fig.on = (t: string, f: () => void) => { if (t === 'selectionchange') heard.push(f); }; fig.off = (_: string, f: () => void) => { heard.splice(heard.indexOf(f), 1); };
    const settle = (): Promise<void> => new Promise((x) => setTimeout(x, 130)), picks = (): Any[] => posts.filter((p) => p.type === 'sheet-pick').map((p) => p.pick);
    const before = page.children.length;
    posts.length = 0; sel = [copy()];
    fig.ui.onmessage({ type: 'sheet-watch', on: true }); await settle();
    is(picks(), [{ picked: { layer: 'copy', id: 'far:1', name: 'Card', ours: true, library: true, copy: true, drawn: false } }], 'using/Docs is told the component by its set, that Prism3 built it for a library, and that this page has no sheet of it');
    const u = await run(), sheet = page.children.at(-1), sent = posts.find((p) => p.type === 'sheet-facts'); await settle();
    ok(u?.completed === true && page.children.length === before + 1 && sent.facts.remote && sent.facts.members.length === set.children.length && text(sheet).includes('S · L'), `using/its sheet is drawn here from the whole set, published on an earlier engine (${u?.summary})`);
    is(wrote, [], 'using/nothing is written to the library, and nothing is imported');
    ok(text(sheet).join('\n').includes(STATUS_WORDS.unknown) && !text(sheet).join('\n').includes(STATUS_WORDS.edited), 'using/its status never says somebody edited it');
    is(picks().at(-1)?.picked?.drawn, true, 'using/the sheet counts once it is drawn, and the copy is still what is selected');
    sel = []; heard.forEach((f) => f()); await settle(); posts.length = 0; sel = [copy()]; heard.forEach((f) => f()); await settle();
    is(picks().at(-1)?.picked?.drawn, true, 'using/the copy selected again: its sheet is on this page');
    sheet.setSharedPluginData('prism3', 'componentSheetFrom', ''); heard.forEach((f) => f()); await settle();
    is(picks().at(-1)?.picked?.drawn, false, 'using/a sheet left unfinished isn’t counted as drawn');
    let free = (): void => undefined; wait = new Promise((x) => { free = x; });
    posts.length = 0; sel = [copy()]; heard.forEach((f) => f()); await settle(); sel = [set]; heard.forEach((f) => f()); await settle(); free(); await settle();
    is(picks().map((p) => p.picked?.library), [false], 'using/a slow answer about an earlier selection is never the last word');
    fig.ui.onmessage({ type: 'sheet-watch', on: false }); posts.length = 0; sel = []; await settle();
    is([heard.length, picks().length], [0, 0], 'using/off screen, the selection is not followed');
    sheet.remove();
  }
}
{
  // Somebody writes in the new sheet, and Figma then refuses a layer: through main.ts, the run says why and what it left.
  const h = (globalThis as Any).figma, was = h.createText, page = h.currentPage, had = new Set(page.children.map((n: Any) => n.id)), said: Any[] = [], post = h.ui.postMessage;
  h.ui.postMessage = (m: Any) => { said.push(m); post(m); };
  h.createText = () => {
    const s = page.children.find((n: Any) => n.type === 'FRAME' && !had.has(n.id)), at = s && s.findAll((n: Any) => n.getSharedPluginData('prism3', AUTHOR_KEY) === 'accessibility' && n.getSharedPluginData('prism3', AUTHOR_PRINT))[0];
    if (at) { at.children[0].characters = 'Typed as it failed.'; throw new TypeError('in createText: refused'); }
    return was();
  };
  h.ui.onmessage({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null, sheetLeaveOut: false } });
  page.selection = [page.children.find((n: Any) => n.type === 'COMPONENT_SET')];
  h.ui.onmessage({ type: 'draw-sheet', of: { layer: String(page.selection[0].id), id: String(page.selection[0].id) } });
  for (let i = 0; i < 4000 && !said.some((p) => p.type === 'component-update-result'); i++) await new Promise((x) => setImmediate(x));
  h.createText = was; h.ui.postMessage = post;
  is([said.find((p) => p.type === 'component-update-result')?.lines, text(page).includes('Typed as it failed.')], [['TypeError: in createText: refused', 'Somebody changed the unfinished sheet, so it stays on the page.'], true], 'main/a draw that fails after somebody wrote in the sheet says it left it there');
}

for (const how of ['deleted', 'part'] as const) {
  // The live check's step 5, through main.ts: a section of the new sheet is taken onto the page, and the sheet is deleted, or not.
  const h = (globalThis as Any).figma, was = h.createText, page = h.currentPage, said: Any[] = [], post = h.ui.postMessage, had = new Set(page.children.map((n: Any) => n.id));
  h.ui.postMessage = (m: Any) => { said.push(m); post(m); };
  let out: Any = null;
  h.createText = () => {
    const s = out ? null : page.children.find((n: Any) => n.type === 'FRAME' && !had.has(n.id) && n.getSharedPluginData('prism3', SHEET_KEY)), sec = s?.findAll((n: Any) => n.name === 'Properties')[0];
    if (sec && sec.parent.children.length > 1) { out = sec; page.appendChild(sec); if (how === 'deleted') s.remove(); }
    return was();
  };
  page.selection = [page.children.find((n: Any) => n.type === 'COMPONENT_SET')];
  h.ui.onmessage({ type: 'draw-sheet', of: { layer: String(page.selection[0].id), id: String(page.selection[0].id) } });
  for (let i = 0; i < 4000 && !said.some((p) => p.type === 'component-update-result'); i++) await new Promise((x) => setImmediate(x));
  h.createText = was; h.ui.postMessage = post;
  const v = said.find((p) => p.type === 'component-update-result');
  is([v?.ok, v?.completed, v?.headline, v?.lines, !!out && !out.removed], how === 'deleted'
    ? [false, undefined, '✗ no sheet drawn', ['The new sheet was deleted while it was being drawn, so no sheet was drawn. An earlier sheet, and anything taken out of the new one, stay as they are.'], true]
    : [false, undefined, '✗ sheet not finished', ['Part of the new sheet was deleted or taken out while it was being drawn, so it isn’t finished.', 'It stays on the page, marked “(unfinished)”. An earlier sheet stays too.'], true],
  how === 'deleted' ? 'main/a section taken out and the new sheet deleted: it says so in plain words, and never as an error' : 'main/a section taken out of the new sheet: it is never reported as drawn');
}

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
