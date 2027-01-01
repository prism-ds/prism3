/**
 * A COMPONENT'S SHEET, RIGHT TO LEFT (#5510 PR 10; owner decisions Q-RC17 to Q-RC19 A): the one section a brand with Arabic
 * gets, and that no other brand's sheet changes at all. Expected rows are typed by hand from what each component looks like.
 *
 *   npx tsx apps/plugin/test-component-sheet-rtl.ts
 *
 * Mutations, each failing the line named:
 *   plan the section for every brand                          → `gate/no Arabic`
 *   name the set whatever the brand lists                     → `gate/not listed`
 *   lay a library's component against this file's definition  → `gate/from a library`
 *   plan it without asking whether Prism3 built it            → `gate/only the name`
 *   name only the components the brand's own list has         → `gate/brought by a group`
 *   give every component on its own a side to start at        → `rows/Tooltip`, `seen/all`
 *   list two parts that look the same as trading places       → `rows/Divider`, `seen/all`
 *   count two handles drawn alike as one shape                → `rows/Slider`, `seen/every box`
 *   leave out List item's marker, or Menu group's heading     → `seen/every box`
 *   leave `when` off a row                                    → `rows/Steps`, `seen/all`
 *   leave the swapped sides out                               → `rows/Slider`, `rows/Nav item`, `rows/Toggle button`
 *   list a row that reverses inside another one by itself      → `rows/Text field`
 *   say nothing of a box packed at its end                    → `rows/Button group`
 *   read a nested component at its default variant             → `rows/Dialog`
 *   drop the parts that never flip                            → `rows/Card number field`, `every/70`
 *   read a part that always flips as never flipping           → `rows/Pagination item`
 *   read every text as starting at the left                  → `rows/Progress`
 *   leave the alignment out of what code sets                 → `rows/Text field`
 *   list the right-to-left row in its left-to-right order     → `built/`
 *   look for the set whatever the brand                       → `main/no Arabic`
 *   go by the set's name and not by who built it              → `main/a set of that name`
 *   draw the right-to-left set's own sheet                    → `main/rtl/text-field selected`
 *   go to its component whoever built it, or from a library   → `main/somebody's own set`, `main/a library's`
 *   say it covers both directions whatever the sheet shows    → `main/no Arabic, and an old`
 *   mark typing on several lines, or in a box with no bounds  → `typing/text on three lines`, `typing/a wider box`
 *   lay a set read by itself against the definition           → `main/rtl/text-field with no Text field`
 *   say to use a hidden part                                  → `pair/a hidden part`
 *   pick each side's variant by itself                        → `pair/a set without the default variant`
 *   mark typing at the right end always, or by the box        → `typing/after Arabic`, `typing/textarea`
 *   mark an always left-to-right field by its words           → `typing/a field that is always`
 *   leave the copy out of its script's mode                   → `drawn/the right-to-left copy is in the mode`
 *   leave the words, or the switches, as built                → `drawn/the sample words`, `drawn/the icons`
 *   set the words on the component                            → `drawn/nothing is set on either component`
 *   leave the copy's font refusal unread                      → `drawn/a face Figma stands in` (#6873)
 */
import './fast-yield';
import { DEF_RENAMES, EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput, type DefRename } from '@prism3/engine';
import { RTL_CHOICES, componentDefs, rtlSets, rtlSpec, type RtlMove, type RtlNodePlan } from '@prism3/engine/components';
import { readFileSync } from 'node:fs';
import { buildBoth, copySet } from './both-ways';
import { DocsHost, arabicFiles, wholeFile } from './docs-shim';
import { hostOf } from './read-compare';
import { holds, shows, unsaid, visible, type Variant } from './rtl-visible';
import { foreignChip } from './sheet-fixture';
import { buildSet, plansFor } from './sheet-harness';
import { SWAP_TARGET } from './src/build-deps';
import { readFacts, targetOf } from './src/component-facts';
import { readRecords } from './src/component-records';
import { drawSheet } from './src/component-sheet';
import type { SheetPlan } from './src/component-sheet-model';
import { RTL_WORDS } from './src/component-sheet-plan';
import { persistInput } from './src/persist-figma';
import { outOfDate, type Fingerprint } from './src/component-status';
import { planFor } from './src/ui/component-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #5510 ${label}`); else { failed++; console.error(`  ✗ #5510 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 1200)}`); };

const PLAIN = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora;
const arabic = (rtlComponents?: string[]): BrandInput => ({ ...PLAIN, typography: { ...PLAIN.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, ...(rtlComponents ? { rtlComponents } : {}) }) as BrandInput;
const LISTS = arabic(['text-field']);
const read = async (id: string, brand: BrandInput) => { const { set, shim } = await buildSet(id, brand); return { facts: await readFacts(set, await hostOf(shim)), records: await readRecords(set, (d) => plansFor(d, brand)) }; };
type Read = Awaited<ReturnType<typeof read>>;
const plan = (r: Read, brand: BrandInput | null): SheetPlan => planFor({ type: 'sheet-facts', id: 1, ...r, brand, written: [] });
const rtl = (p: SheetPlan) => p.sections.find((s) => s.id === 'rtl');
const table = (p: SheetPlan, title: string): string[][] | undefined => { const t = rtl(p)?.tables.find((x) => x.title === title); return t && [['', ...t.head], ...t.rows.map((r) => [r.name, ...r.cells.map((c) => c.text)])]; };
const LAST = ['Sizes, spacing and colors', 'As on the rest of the sheet', 'The same'], HEAD = ['', 'Left to right', 'Right to left'];
const LEFT = ['Starts at the left', 'Starts at the right'], EITHER = 'An arrow or chevron flips. Any other icon stays as drawn';

console.log('who gets the section\n');
const field = await read('text-field', LISTS), shown = plan(field, LISTS), without = plan(field, PLAIN);
is(shown.sections.map((s) => s.title).slice(5, 9), ['Color', 'Built from', 'Right to left', 'From the definition'], 'gate/one section, "Right to left", after what the component is built from (Q-RC17 A)');
is(rtl(shown)!.line, 'In Figma, use rtl/text-field. In code, use the same component on a dir="rtl" page.', 'gate/listed: it names the set to use in Figma');
is(rtl(plan(field, arabic()))!.line, 'In code, use the same component on a dir="rtl" page.', 'gate/not listed: it names no set the file doesn\'t have');
for (const [group, row] of [['checkbox-group', 'checkbox-row'], ['radio-group', 'radio-row'], ['choice-tile-group', 'choice-tile']]) {
  const got = await read(row, arabic([group]));
  is([rtl(plan(got, arabic([group])))!.line, rtlSets([group], componentDefs, { swapTarget: SWAP_TARGET }).some((s) => s.name === `rtl/${row}`)], [`In Figma, use rtl/${row}. In code, use the same component on a dir="rtl" page.`, true], `gate/brought by a group: with only ${group} ticked, ${row}'s set is named, and the engine builds it`);
}
ok(!JSON.stringify(without).includes('ight to left'), 'gate/no Arabic: nothing on the sheet says right to left');
// The section for agents names the right-to-left set, and `test-agent-facts.ts` holds the rest of it.
const rest = (p: SheetPlan): string => JSON.stringify({ ...p, sections: p.sections.filter((s) => s.id !== 'rtl' && s.id !== 'agents') });
is(rest(shown), rest(without), 'gate/no Arabic: the rest of the sheet is the same, to the byte');
const now = JSON.parse(without.print) as Fingerprint;
is([outOfDate(shown.print, now), shown.print === without.print], [[], true], 'gate/what a sheet was drawn from has no part of this, so none reads as out of date');
ok(!rtl(plan({ facts: { ...field.facts, remote: true, whole: false }, records: { ...field.records, remote: true, plan: null } }, LISTS)), 'gate/from a library: the brand it was built with isn\'t this file\'s, so it has no section');
ok(!rtl(plan({ facts: field.facts, records: { ...field.records, stamped: 0, recorded: 0 } }, LISTS)), 'gate/only the name of one of ours, and no record that Prism3 built it: no section');
const chip = foreignChip();
ok(!rtl(plan({ facts: await readFacts(chip.set, chip.host), records: await readRecords(chip.set, () => null) }, LISTS)), 'gate/a component Prism3 didn\'t make has none');

// #6653: a brand saved before a component was renamed lists its old id, and its sheet is the same. The rename is put in here.
{
  const rows = DEF_RENAMES as DefRename[];
  rows.push({ def: 'old-text-field', kind: 'def', to: 'text-field', issue: 6653 });
  is(JSON.stringify(plan(field, arabic(['old-text-field']))), JSON.stringify(shown), 'gate/listed by an older id: the same sheet');
  rows.pop();
}

console.log('\nwhat it says\n');
is(table(shown, 'What moves'), [HEAD, ['label, message', ...LEFT], ['control, from the left', 'leadingVisual, entry, trailingVisual', 'trailingVisual, entry, leadingVisual'], ['control / content', ...LEFT], LAST], 'rows/Text field: what moves');
is(table(shown, 'What flips'), [['', 'Right to left'], ['control / content / leadingVisual', EITHER], ['control / trailingVisual', EITHER]], 'rows/Text field: what flips');
is(table(shown, 'Typing'), [['', 'Right to left', 'In code'], ['Empty', 'Right edge', 'dir="auto", and text-align: match-parent, with -webkit-match-parent before it'], ['After Arabic', 'Left end of the text', 'The same'], ['After Latin or a number', 'Right end of the text', 'The same']], 'rows/Text field: where typing goes on, and what puts it there');
const card = plan(await read('card-number-field', LISTS), LISTS);
is(table(card, 'What moves')?.[2], ['control, from the left', 'leadingVisual, entry, cardMark', 'cardMark, entry, leadingVisual'], 'rows/Card number field: the tile changes sides');
is(table(card, 'What flips')?.slice(2), [['control / content / entry / value', 'Never. It reads left to right'], ['control / cardMark', 'Never']], 'rows/Card number field: the digits and the tile never flip');
is(table(card, 'Typing')?.slice(1), [['Empty', 'Right edge', 'dir="ltr", and text-align: match-parent, with -webkit-match-parent before it'], ['After any digits', 'Right end of the number', 'The same']], 'rows/Card number field: typing goes on at the right end of the number');
const group = plan(await read('button-group', LISTS), LISTS);
is(table(group, 'What moves'), [HEAD, ['items, from the left, layout inline', 'cancel, save', 'save, cancel'], ['items, from the left, layout fill', 'cancelFill, saveFill', 'saveFill, cancelFill'], ['items, layout inline', 'Ends at the right', 'Ends at the left'], LAST], 'rows/Button group: a row for each layout, and only the inline one has a side to end at');
ok(!table(group, 'What flips') && !table(group, 'Typing'), 'rows/Button group: no table where there is nothing to say');
const dialog = plan(await read('dialog', LISTS), LISTS);
is(table(dialog, 'What moves')?.slice(1), [['header, from the left', 'titleBox, close', 'close, titleBox'], ['header, title none', 'Ends at the right', 'Ends at the left'], ['header / titleBox / title, description', ...LEFT], ['body / placeholder', ...LEFT], ['footer / actionsInline', 'Ends at the right', 'Ends at the left'], LAST], 'rows/Dialog: parts beside each other share a row, and a divider or a button that fills its row has none');
const avatar = plan(await read('avatar', LISTS), LISTS);
is(table(avatar, 'What moves')?.[1], ['presenceRing', 'Bottom right', 'Bottom left'], 'rows/Avatar: the presence dot changes corners');

const bar = rtlSpec(componentDefs.find((d) => d.id === 'progress')!, componentDefs)!.moves.filter((m) => m.part.startsWith('header/'));
is(bar, [{ part: 'header/label', how: 'side', ltr: 'left' }, { part: 'header/value', how: 'side', ltr: 'right' }, { part: 'header/valueComplete', how: 'side', ltr: 'right' }], 'rows/Progress: a value whose lines keep to the end changes sides, and the label beside it does too');

const moves = (id: string): string[] => rtlSpec(componentDefs.find((d) => d.id === id)!, componentDefs)!.moves.map((m) => `${m.part || '.'} ${m.how === 'order' ? m.ltr.join(', ') : m.how === 'swap' ? m.what : m.ltr}${m.when ? ` when ${m.when.map((b) => Object.entries(b).map(([a, v]) => `${a}=${v.join('/')}`).join(' and ')).join(' or ')}` : ''}`);
is(moves('tooltip'), ['. bubble, startGlyph when placement=start', '. endGlyph, bubble when placement=end'], 'rows/Tooltip: it is as wide as its words, so it starts at no side; only the arrow changes sides');
is(moves('divider'), ['. padding when inset=inset'], 'rows/Divider: its two lines look the same, so trading places is no row; the inset swaps');
is(moves('checkbox-row')[1], '. left', 'rows/Checkbox row: a group stretches it, so it has a side to start at');
is(moves('steps'), ['. step1, step2, step3 when orientation=horizontal', ...['step1', 'step2', 'step3'].map((x) => `items/${x} left when orientation=vertical`)], 'rows/Steps: in order across, and each step starting at a side down, where it fills the list');
is(moves('slider').filter((m) => m.includes('/track')), ['field/control/track spaceStart, thumbMin, bar, thumb, spaceEnd', 'field/control/track/bar corners when type=single'], 'rows/Slider: the handles trade sides in every state, a range at rest and disabled too, and the bar\'s round corners swap');
is(moves('nav-item').find((m) => m.includes('stroke')), '. stroke when orientation=vertical and selection=selected', 'rows/Nav item: its line changes sides, only down a list and selected');
is(table(plan(await read('toggle-button', LISTS), LISTS), 'What moves')?.[2], ['Whole component, padding, leading icon true', 'Left and right differ', 'Left and right swap'], 'rows/Toggle button: a swapped padding, by the name its property has in Figma');

is(table(plan(await read('pagination-item', LISTS), LISTS), 'What flips')?.slice(1), [['previousGlyph', 'Flips'], ['gapGlyph', 'Never'], ['nextGlyph', 'Flips']], 'rows/Pagination item: its two arrows always flip, and the dots between never do (#6791)');

console.log('\nevery component\n');
const defOf = (id: string) => componentDefs.find((d) => d.id === id), specs = componentDefs.map((d) => [d.id, rtlSpec(d, componentDefs)] as const);
is(specs.filter(([, s]) => !s).map(([id]) => id).sort(), ['_slider-thumb', 'code-input-cell', 'focus-ring', 'provider-logo', 'scrim', 'title', 'veil'], 'every/the seven with nothing to say have no section');
const has = specs.filter(([, s]) => s && s.moves.length + s.flips.length > 0);
ok(has.length === 71, `every/71 of 78 have one, each with at least one row (${has.length} of ${specs.length}, Q-RC18 A)`);
is(specs.filter(([, s]) => s?.typing).map(([id, s]) => `${id} ${s!.typing}`).sort(), ['card-number-field ltr', 'number-input ltr', 'password-field auto', 'search-field auto', 'text-field auto', 'textarea auto'], 'every/the six fields people type in say where typing goes on');

console.log('\nevery row, against where things land\n');
{
  const { variants } = visible(componentDefs), wrong: string[] = [], missing = new Map<string, number>();
  let all = 0, checked = 0;
  const of = (m: RtlMove, v: Variant): boolean => !m.when || m.when.some((b) => Object.entries(b).every(([a, x]) => x.includes(v.coord[a]!)));
  for (const [id, spec] of specs) {
    if (!spec) continue;
    const vs = variants(defOf(id)!);
    for (const m of spec.moves) {
      all++;
      const inside = vs.filter((v) => of(m, v));
      const seen = inside.map((v) => shows(v, m)), out = vs.filter((v) => !inside.includes(v) && (m.how !== 'order' || holds(v, m.ltr)) && shows(v, m));
      checked += vs.length;
      if (seen.includes(false) || !seen.includes(true) || out.length) wrong.push(`${id}: ${m.part || '.'} ${m.how} (${seen.filter((x) => x === false).length} of ${inside.length} don't show it, and ${out.length} it leaves out do)`);
    }
    for (const v of vs) for (const part of unsaid(v, spec.moves.filter((m) => of(m, v)))) { const k = `${id}: ${part || '.'}`; missing.set(k, (missing.get(k) ?? 0) + 1); }
  }
  // The check itself: with any one row left out, it has to say so.
  const quiet = specs.flatMap(([id, spec]) => { if (!spec) return []; const vs = variants(defOf(id)!); return spec.moves.filter((m) => !vs.some((v) => unsaid(v, spec.moves.filter((x) => x !== m && of(x, v))).length)).map((m) => `${id}: ${m.part || '.'} ${m.how}`); });
  is(quiet, [], `seen/each row left out by itself is missed (${all})`);
  is(wrong, [], `seen/all ${all} rows are something that moves, in every variant they name and in no other (${checked} looked at)`);
  is([...missing].map(([part, n]) => `${part} in ${n}`), [], 'seen/every box: nothing moves in any variant without a row that says so');
}

console.log('\nagainst the sets the engine builds\n');
const names = (n: RtlNodePlan): string[] => [n.name, ...n.children.flatMap(names)];
const inOrder = (want: string[], all: string[]): boolean => { let i = 0; for (const x of all) if (x === want[i]) i++; return i === want.length; };
for (const id of ['text-field', 'select', 'textarea', 'password-field', 'card-number-field', 'number-input', 'checkbox-row', 'radio-row', 'choice-tile', 'choice-tile-group']) {
  const members = rtlSets([id], componentDefs, { swapTarget: SWAP_TARGET }).find((s) => s.name === `rtl/${id}`)!.plans.map((p) => names(p.root as RtlNodePlan));
  const orders = rtlSpec(defOf(id)!, componentDefs)!.moves.flatMap((m) => (m.how === 'order' ? [m.rtl] : []));
  ok(orders.length > 0 && orders.every((o) => members.some((m) => inOrder(o, m))), `built/rtl/${id} has its parts in the order the sheet lists`);
}

console.log('\ndrawing it\n');
{
  const host = new DocsHost(), page = host.page('Specs'), parts = host.page('↳ File Components');
  const draw = (p: SheetPlan) => drawSheet(host.api, page, parts, p, { member: () => host.node('COMPONENT') as Any, variable: async () => null, pause: async () => undefined });
  const text = (n: Any): string[] => [...(n.type === 'TEXT' && n.visible !== false ? [String(n.characters)] : []), ...(n.visible === false || n.type === 'TEXT' ? [] : n.children.flatMap(text))];
  await draw(without);
  const r = await draw(shown), said = text(r.sheet).join('\n').replace(/\/\n/g, '/'), s = rtl(shown)!;
  ok(r.drawn && r.replaced === 1 && page.children.length === 1, 'draw/with Arabic turned on, a redraw takes the place of the sheet drawn before');
  is([s.title, s.line, ...s.tables.flatMap((t) => [t.title!, ...t.head, ...t.rows.flatMap((x) => [x.name, ...x.cells.map((c) => c.text)])])].filter((w) => !said.includes(w)), [], 'draw/every word of the section is on the canvas');
  ok(said.includes(RTL_WORDS.title), 'draw/under its heading');
}

console.log('\nboth directions, side by side\n');
const inFile = (id: string) => ({ turned: { name: `rtl/${id}`, members: rtlSets([id], componentDefs, { swapTarget: SWAP_TARGET }).find((s) => s.name === `rtl/${id}`)!.plans.map((p) => Object.entries(p.coord).map(([a, v]) => `${a}=${v}`).join(', ')) } });
const PX = Object.fromEntries(['core.dimension', 'space', 'radius', 'size', 'border-width', 'icon', 'control'].flatMap((f) => (JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/aurora/${f}.json`, import.meta.url), 'utf8')).variables as Any[]).map((v): [string, number] => [String(v.name).split('/').slice(1).join('/'), Number(v.value)])));
/** A docs file with a component built both ways in it. */
const bothIn = async (id: string, brand = arabic([id])) => {
  const files = arabicFiles(brandTheme(brand)), f = await buildBoth(id, brand, PX), host = wholeFile((x) => files[x] ?? JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/aurora/${x}`, import.meta.url), 'utf8')));
  const tails = new Map<string, string>((await f.shim.variables.getLocalVariablesAsync()).map((v: Any) => [v.id, String(v.name).split('/').slice(1).join('/')])), how = { tail: (x: string) => tails.get(x), px: new Map(Object.entries(PX)) };
  const script = host.cols.find((c) => c.name === 'script')!, pin = { collection: script, modeId: script.modes.find((m) => m.name === 'arabic')!.modeId }, names = await hostOf(f.shim);
  const own = f.set(id), rtl = f.set(`rtl/${id}`), facts = await readFacts(own, names), records = await readRecords(own, (d) => plansFor(d, brand));
  const turned = { name: String(rtl.name), members: (rtl.children as Any[]).map((c) => String(c.name)) }, plan = planFor({ type: 'sheet-facts', id: 1, facts, records, brand, written: [], turned });
  return { host, script, pin, plan, turned, facts, records, brand, ltr: copySet(host, own, how), rtl: copySet(host, rtl, how, pin), page: host.page('Specs'), parts: host.page('↳ File Components') };
};
type Both = Awaited<ReturnType<typeof bothIn>>;
/** Boxes for the layers a line is placed from, since the stand-in lays nothing out: every text 100 wide at 500, 24 tall. `ink`: where the
 *  words of one that fills its row are drawn, as Figma gives it. */
const box = (n: Any, lines = 1, ink = true): void => { for (const t of n.findAll((x: Any) => x.type === 'TEXT')) { /* a box with reserved lines is as tall as those */ const high = Math.max(24 * lines, t.minHeight ?? 0); t._own.absoluteBoundingBox = { x: 500, y: 200, width: 100, height: high }; t._own.width = 100; t._own.height = high; if (t.textAutoResize !== 'WIDTH_AND_HEIGHT' && ink) t._own.absoluteRenderBounds = { x: 520, y: 200, width: 60, height: 24 * lines - 4 }; } };
const drawBoth = async (b: Both, more: { lines?: number; ink?: boolean; plan?: SheetPlan; rtl?: boolean; pause?: () => void } = {}) => {
  const at = (set: Any) => (name: string) => set.children.find((c: Any) => c.name === name);
  return drawSheet(b.host.api, b.page, b.parts, more.plan ?? b.plan, { member: at(b.ltr), variable: async (id) => ({ id, name: id, resolveForConsumer: () => ({ value: { r: 0, g: 0, b: 0, a: 1 } }) }) as Any, ...(more.rtl === false ? {} : { turned: { member: at(b.rtl), pin: b.pin } }), pause: async () => { more.pause?.(); const s = b.page.children.at(-1); if (s) { s._own.absoluteBoundingBox = { x: 0, y: 0, width: 2000, height: 5000 }; box(s, more.lines, more.ink); } } });
};
const stageOf = (sheet: Any): Any => sheet?.findAll((n: Any) => n.name === 'Left to right' && n.type === 'FRAME')[0]?.parent;
const sides = (sheet: Any): Any[] => stageOf(sheet)?.children ?? [];
const copyOf = (side: Any): Any => side.children.find((k: Any) => k.type === 'INSTANCE'), lineOf = (sheet: Any): Any => sheet.children.find((n: Any) => n.name === 'Typing goes on here');
const wordsIn = (n: Any): string[] => n.findAll((x: Any) => { if (x.type !== 'TEXT') return false; for (let p = x; p && p !== n; p = p.parent) if (p.visible === false) return false; return true; }).map((x: Any) => x.characters);

/** Its sheet with only the right-to-left section, so what else a sheet can't draw isn't counted. */
const onlyRtl = (p: SheetPlan): SheetPlan => ({ ...p, sections: p.sections.filter((s) => s.id === 'rtl') });
const text = await bothIn('text-field'), pair = rtl(text.plan)!.pair!;
is(pair.map((s) => [s.member, !!s.turned, s.caption, s.show]), [['status=default, size=medium, state=filled', false, 'Left to right', ['leading icon', 'trailing icon']], ['status=default, size=medium, state=filled', true, 'Right to left. The line is where typing goes on', ['leading icon', 'trailing icon']]], 'pair/Text field: one variant both ways, holding a value, with each icon its row names switched on');
is(pair.map((s) => s.marks.map((m) => `${m.path.join('/')} ${m.prop} ${m.label}`)), [['control paddingLeft start space/200', 'control paddingRight end space/200'], ['control paddingRight start space/200', 'control paddingLeft end space/200']], 'pair/Text field: the start of its padding is at the left, then at the right');
is(rtl(planFor({ type: 'sheet-facts', id: 1, ...field, brand: LISTS, written: [] }))!.pair, undefined, 'pair/listed, and the file has no right-to-left set yet: tables only');
is(JSON.stringify(planFor({ type: 'sheet-facts', id: 1, ...field, brand: PLAIN, written: [], turned: text.turned })), JSON.stringify(without), 'pair/no Arabic: nothing is drawn, to the byte, even with an old right-to-left set in the file');
is(rtl(planFor({ type: 'sheet-facts', id: 1, ...field, brand: arabic(), written: [], ...inFile('text-field') }))!.line, 'In Figma, use rtl/text-field. In code, use the same component on a dir="rtl" page.', 'pair/a set the brand no longer lists and the file has is named');
const label = await read('field-label', LISTS), hidden = planFor({ type: 'sheet-facts', id: 1, ...label, brand: LISTS, written: [], turned: { name: '_rtl/field-label', members: label.facts.members.map((m) => m.name) } });
is([rtl(hidden)!.line, rtl(hidden)!.pair?.length], ['In code, use the same component on a dir="rtl" page.', 2], 'pair/a hidden part is drawn, and is never one to use');
const few = planFor({ type: 'sheet-facts', id: 1, ...field, brand: LISTS, written: [], turned: { name: 'rtl/text-field', members: ['status=error, size=large, state=rest', 'status=gone, size=large, state=rest'] } });
is(rtl(few)!.pair!.map((s) => s.member), ['status=error, size=large, state=rest', 'status=error, size=large, state=rest'], 'pair/a set without the default variant: the first both sets have, and never two different ones');
is(rtl(planFor({ type: 'sheet-facts', id: 1, ...field, brand: LISTS, written: [], turned: { name: 'rtl/text-field', members: ['Kind=other'] } }))!.pair, undefined, 'pair/no variant in common: tables only');
is(rtl(plan(await read('slider', LISTS), LISTS))!.pair, undefined, 'pair/Slider has no right-to-left set: tables only');

{
  const before = JSON.stringify([text.ltr, text.rtl].map((s) => s.findAll(() => true).map((n: Any) => [n.name, n._own, n._data, n.explicitVariableModes])));
  const r = await drawBoth(text), sheet = r.sheet as Any, [left, right] = sides(sheet), line = lineOf(sheet);
  is([r.drawn, r.undrawn, sides(sheet).length], [true, 0, 2], 'drawn/Text field: both, and nothing left out');
  ok(copyOf(left).mainComponent.parent === text.ltr && copyOf(right).mainComponent.parent === text.rtl && copyOf(left).mainComponent.name === copyOf(right).mainComponent.name, 'drawn/each is a copy from its own set, of the same variant');
  is([wordsIn(copyOf(left)), wordsIn(copyOf(right))], [['Label', 'Entered text'], ['التسمية', 'نص مُدخل']], 'drawn/the sample words are Arabic on the right-to-left copy only');
  is([copyOf(left), copyOf(right)].map((c) => ['leadingVisual', 'trailingVisual'].map((name) => c.findAll((n: Any) => n.name === name)[0].visible)), [[true, true], [true, true]], 'drawn/the icons its row names are shown on both');
  is([copyOf(left), copyOf(right)].map((c) => c.explicitVariableModes[text.script.id] ?? null), [null, text.pin.modeId], 'drawn/the right-to-left copy is in the mode its set is shown in, and the other is left alone');
  is([line.x, line.y, line.width, line.height, line.layoutPositioning], [497, 198, 2, 28, 'ABSOLUTE'], 'typing/after Arabic: the line is at the left end of the text');
  is(JSON.stringify([text.ltr, text.rtl].map((s) => s.findAll(() => true).map((n: Any) => [n.name, n._own, n._data, n.explicitVariableModes]))), before, 'drawn/nothing is set on either component');
  // What somebody does to the drawing is theirs, as anywhere on a sheet.
  text.host.standIn = { mode: text.pin.modeId, face: 'Noto Sans|SemiBold' };
  const stood = await drawBoth(text).catch((e: Error) => ({ drawn: e.message, undrawn: -1, sheet: null }));
  text.host.standIn = null;
  is([stood.drawn, stood.undrawn, text.host.loaded.has('Noto Sans|SemiBold')], [true, 0, true], 'drawn/a face Figma stands in for the Arabic font is loaded, and the copy is still in Arabic (#6873)');
  const again = await drawBoth(text);
  is([again.replaced, again.kept, text.page.children.length], [1, 0, 1], 'redraw/an untouched sheet is replaced where it stands');
  sides(again.sheet)[1].children[0].characters = 'My own words';
  const kept = await drawBoth(text);
  is([kept.replaced, kept.kept, text.page.children.length], [0, 1, 2], 'redraw/a caption somebody reworded keeps its sheet');
}
for (const [id, at, why] of [['card-number-field', 601, 'after digits'], ['password-field', 601, 'after a password\'s dots'], ['number-input', 601, 'after a number'], ['textarea', 517, 'after Arabic, in a box wider than its words']] as const) {
  const b = await bothIn(id), r = await drawBoth(b, { plan: onlyRtl(b.plan) });
  is([r.undrawn, lineOf(r.sheet)?.x], [0, at], `typing/${id}, ${why}: the line is at the ${at > 600 ? 'right' : 'left'} end`);
  if (id === 'textarea') {
    const value = copyOf(sides(r.sheet)[1]).findAll((n: Any) => n.name === 'value')[0];
    ok(value.height > 2.5 * value.fontSize, `typing/textarea: its box reserves several lines (${value.height} at ${value.fontSize}px)`);
    is([lineOf(r.sheet)?.y, lineOf(r.sheet)?.height], [198, Math.min(value.height, value.lineHeight.unit === 'PIXELS' ? value.lineHeight.value : (value.lineHeight.value / 100) * value.fontSize) + 4], 'typing/textarea: the line is one line of text tall, at the top of the box (#6877)');
  }
  if (id === 'password-field') is(wordsIn(copyOf(sides(r.sheet)[1])), ['إظهار', 'التسمية', '••••••••'], 'drawn/Password field: its button is in Arabic too, and its dots stay');
}
{
  const reworded = async (words: string) => { const b = await bothIn('text-field'); for (const t of b.rtl.findAll((n: Any) => n.name === 'value')) t._own.characters = words; return drawBoth(b); };
  is([lineOf((await reworded('Harbor')).sheet).x, lineOf((await reworded('24 ميناء')).sheet).x, lineOf((await reworded('١٢٣')).sheet).x], [601, 497, 601], 'typing/words somebody put in the set: the line follows their own first letter, and a number has none');
  const n = await bothIn('card-number-field'); for (const t of n.rtl.findAll((x: Any) => x.name === 'value')) t._own.characters = 'رقم';
  is(lineOf((await drawBoth(n)).sheet).x, 601, 'typing/a field that is always left to right: at the right end, whatever its words');
  const b = await bothIn('text-field'), r = await drawBoth(b, { lines: 3 });
  is([!!lineOf(r.sheet), r.undrawn, sides(r.sheet)[1].children[0].characters], [false, 1, 'Right to left'], 'typing/text on three lines: no line where the end can\'t be told, no caption that says there is one, and it\'s counted');
  const wide = await bothIn('textarea'), w = await drawBoth(wide, { ink: false, plan: onlyRtl(wide.plan) });
  is([!!lineOf(w.sheet), w.undrawn], [false, 1], 'typing/a wider box, and Figma won\'t say where its words are: no line');
  const c = await bothIn('text-field'); c.host.refuse.add('Noto Sans Arabic|Regular');
  const f = await drawBoth(c);
  is([f.drawn, f.undrawn > 0, wordsIn(copyOf(sides(f.sheet)[1])).includes('Entered text'), lineOf(f.sheet).x], [true, true, true, 601], 'drawn/no Arabic font here: its own words stay, the line is at their end, and it\'s counted');
  const g = await bothIn('text-field'), out = await drawBoth(g, { rtl: false });
  is([out.drawn, out.undrawn, sides(out.sheet).map((x) => x.name)], [true, 1, ['Left to right']], 'drawn/a set deleted meanwhile: the rest is drawn, and it\'s counted');
}
is(rtl((await bothIn('select')).plan)!.pair!.map((s) => s.member), ['status=default, size=medium, state=filled', 'status=default, size=medium, state=filled'], 'pair/Select: with a choice made, so both have words of their own');
{
  // Every one a brand can list, and what each adds to its sheet.
  const adds: string[] = [], wrong: string[] = [];
  for (const id of Object.keys(RTL_CHOICES)) {
    const b = await bothIn(id), full = onlyRtl(b.plan), bare = { ...full, sections: full.sections.map(({ pair: _, ...s }) => s) } as SheetPlan;
    const t0 = performance.now(), a = await drawBoth(b, { plan: full }), ms = performance.now() - t0, all = a.sheet!.findAll!(() => true).length, n = sides(a.sheet).length;
    a.sheet!.remove!();
    const t1 = performance.now(), c = await drawBoth(b, { plan: bare }), was = performance.now() - t1;
    if (n !== 2 || !rtl(b.plan)!.pair || a.undrawn || !a.drawn) wrong.push(`${id}: ${a.undrawn} undrawn, ${a.misses.join()}`);
    adds.push(`${id} ${all - c.sheet!.findAll!(() => true).length} layers (${b.ltr.children.length} variants, ${Math.round(ms - was)} ms)`);
  }
  is(wrong, [], 'every/twelve: each one a brand can list is drawn both ways, with nothing left out');
  console.log(`    adds: ${adds.join(', ')}`);
}

console.log('\nfrom the selection, through main.ts\n');
{
  const b = await bothIn('text-field'), h = b.host, posts: Any[] = [], store: Record<string, string> = { 'prism3/brandInput': '' };
  const data = { getSharedPluginData: (n: string, k: string) => store[`${n}/${k}`] ?? '', setSharedPluginData: (n: string, k: string, v: string) => { store[`${n}/${k}`] = v; }, getPluginData: () => '', setPluginData: () => undefined };
  const home = h.page('Text field'), page = b.page, api = h.api;
  home.appendChild(b.ltr); home.appendChild(b.rtl);
  let sel: Any[] = [];
  const cur = new Proxy(page, { get: (t, k) => (k === 'selection' ? sel : t[k]), set: (t, k, v) => { if (k === 'selection') sel = v; else t[k] = v; return true; } });
  const fig: Any = { ...api, currentPage: cur, viewport: { scrollAndZoomIntoView: () => undefined }, showUI: () => undefined, on: () => undefined, off: () => undefined, notify: () => undefined,
    root: { ...data, name: 'f', get children() { return h.pages; }, appendChild: () => undefined, insertChild: () => undefined, findAllWithCriteria: api.root.findAllWithCriteria }, createPage: () => h.page('Page'),
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, saveVersionHistoryAsync: async () => ({ id: 'v' }), getStyleByIdAsync: async () => null, getNodeByIdAsync: async () => null,
    variables: { ...api.variables, getVariableByIdAsync: async (id: string) => h.vars.find((v) => v.id === id) ?? null, getVariableCollectionByIdAsync: async (id: string) => h.cols.find((c) => c.id === id) ?? null },
    ui: { postMessage: (m: Any) => { posts.push(m); if (m.type === 'sheet-facts') queueMicrotask(() => { let p: SheetPlan | null = null; try { p = planFor(m); } catch (e) { console.error(e); } fig.ui.onmessage({ type: 'sheet-plan', id: m.id, plan: p }); }); }, resize: () => undefined, on: () => undefined } };
  (globalThis as Any).figma = fig; (globalThis as Any).__html__ = ''; (globalThis as Any).PRISM3_BUILD = 'test'; (globalThis as Any).PRISM3_DEV = false; (globalThis as Any).PRISM3_NETWORK = false;
  await import('./src/main');
  const run = async (at: Any, brand: BrandInput): Promise<{ v: Any; asked: Any; sheet: Any; said: string }> => {
    persistInput(fig.root, brand); posts.length = 0; sel = [at];
    // A component of this file has its sheet under it, whichever page is open; any other's is drawn on the open page.
    const all = (): Any[] => [page, ...h.pages.filter((p) => p !== page && p.name !== '↳ File Components')].flatMap((p) => p.children), sheets = (): Any[] => all().filter((n: Any) => / specs/.test(n.name));
    for (const n of [...page.children, ...sheets()]) if (!n.removed) n.remove();
    const t = await targetOf(at); fig.getNodeByIdAsync = async (id: string) => [at, typeof t === 'string' ? null : t.target as Any].find((n) => n && String(n.id) === id) ?? null;
    fig.ui.onmessage({ type: 'draw-sheet', of: { layer: String(at.id), id: typeof t === 'string' ? '' : String((t.target as Any).id), join: false } });
    for (let i = 0; i < 8000 && !posts.some((p) => p.type === 'component-update-result'); i++) await new Promise((x) => setImmediate(x));
    const sheet = sheets()[0];
    return { v: posts.find((p) => p.type === 'component-update-result'), asked: posts.find((p) => p.type === 'sheet-facts'), sheet, said: sheet ? wordsIn(sheet).join('\n') : '' };
  };
  const own = await run(b.ltr, b.brand);
  const BOTH = 'It covers both directions.';
  is([own.sheet?.name, own.asked.turned, sides(own.sheet).length, own.v.lines.includes(BOTH)], ['TextField specs', b.turned, 2, false], 'main/Text field selected: its set right to left is found beside it, and both are drawn');
  const plain = await run(b.ltr, PLAIN);
  is(['turned' in plain.asked, sides(plain.sheet).length, plain.said.includes('ight to left')], [false, 0, false], 'main/no Arabic: the set isn\'t looked for, and the sheet says nothing of it');
  const picked = await run(b.rtl, b.brand);
  is([picked.sheet?.name, picked.asked.facts.name, sides(picked.sheet).length, picked.v.lines.includes(BOTH)], ['TextField specs', 'text-field', 2, true], 'main/rtl/text-field selected: Text field\'s own sheet, with both directions, and the result says so');
  const off = await run(b.rtl, PLAIN);
  is([off.sheet?.name, off.v.lines.includes(BOTH), off.said.includes('ight to left')], ['TextField specs', false, false], 'main/no Arabic, and an old right-to-left set selected: nothing says there are two directions, since the sheet has none');
  b.rtl.remote = true;
  const lib = await run(b.rtl, b.brand);
  is([lib.sheet?.name, lib.asked.facts.name, lib.v.lines.includes(BOTH)], ['rtl/text-field specs', 'rtl/text-field', false], 'main/a library\'s right-to-left set selected: a sheet of its own, never this file\'s Text field');
  b.rtl.remote = false;
  h.page('Elsewhere').appendChild(b.rtl);
  is(sides((await run(b.ltr, b.brand)).sheet).length, 2, 'main/its set moved to another page is still found');
  is((await run(b.rtl, b.brand)).sheet?.name, 'TextField specs', 'main/and so is the component, from the set');
  const wasData = b.rtl.children.map((c: Any) => ({ ...c._data }));
  for (const c of b.rtl.children) for (const k of Object.keys(c._data)) delete c._data[k];
  is((await run(b.ltr, b.brand)).asked.turned, undefined, 'main/a set of that name Prism3 didn\'t build is somebody\'s own, and isn\'t drawn');
  const theirs = await run(b.rtl, b.brand);
  is([theirs.sheet?.name, theirs.asked.facts.name, theirs.v.lines.includes(BOTH)], ['rtl/text-field specs', 'rtl/text-field', false], 'main/somebody\'s own set of that name selected: a sheet of its own, never our Text field');
  b.rtl.children.forEach((c: Any, i: number) => Object.assign(c._data, wasData[i]));
  for (const p of h.pages) if (p._kids.includes(b.ltr)) b.ltr.remove();
  for (const brand of [b.brand, arabic()]) {
    const alone = await run(b.rtl, brand);
    is([alone.sheet?.name, alone.asked.records.def, !!alone.asked.records.plan, /No definition|no definition/.test(alone.said), alone.said.includes('What moves'), alone.said.includes('What differs')], ['TextField (right to left) specs', 'rtl/text-field', true, false, true, false], `main/rtl/text-field with no Text field in the file${brand === b.brand ? '' : ', and off the brand\'s list'}: a sheet of its own, and it never says no definition has its name`);
  }
}

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
