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
 *   list a row that reverses inside another one by itself      → `rows/Text field`
 *   say nothing of a box packed at its end                    → `rows/Button group`
 *   read a nested component at its default variant             → `rows/Dialog`
 *   drop the parts that never flip                            → `rows/Card number field`, `every/70`
 *   read every text as starting at the left                  → `rows/Progress`
 *   leave the alignment out of what code sets                 → `rows/Text field`
 *   list the right-to-left row in its left-to-right order     → `built/`
 */
import './fast-yield';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs, rtlSets, rtlSpec, type RtlNodePlan } from '@prism3/engine/components';
import { DocsHost } from './docs-shim';
import { hostOf } from './read-compare';
import { foreignChip } from './sheet-fixture';
import { buildSet, plansFor } from './sheet-harness';
import { SWAP_TARGET } from './src/build-deps';
import { readFacts } from './src/component-facts';
import { readRecords } from './src/component-records';
import { drawSheet } from './src/component-sheet';
import type { SheetPlan } from './src/component-sheet-model';
import { RTL_WORDS } from './src/component-sheet-plan';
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
ok(!JSON.stringify(without).includes('ight to left'), 'gate/no Arabic: nothing on the sheet says right to left');
is(JSON.stringify({ ...shown, sections: shown.sections.filter((s) => s.id !== 'rtl') }), JSON.stringify(without), 'gate/no Arabic: the rest of the sheet is the same, to the byte');
const now = JSON.parse(without.print) as Fingerprint;
is([outOfDate(shown.print, now), shown.print === without.print], [[], true], 'gate/what a sheet was drawn from has no part of this, so none reads as out of date');
ok(!rtl(plan({ facts: { ...field.facts, remote: true, whole: false }, records: { ...field.records, remote: true, plan: null } }, LISTS)), 'gate/from a library: the brand it was built with isn\'t this file\'s, so it has no section');
ok(!rtl(plan({ facts: field.facts, records: { ...field.records, stamped: 0, recorded: 0 } }, LISTS)), 'gate/only the name of one of ours, and no record that Prism3 built it: no section');
const chip = foreignChip();
ok(!rtl(plan({ facts: await readFacts(chip.set, chip.host), records: await readRecords(chip.set, () => null) }, LISTS)), 'gate/a component Prism3 didn\'t make has none');

console.log('\nwhat it says\n');
is(table(shown, 'What moves'), [HEAD, ['label, message', ...LEFT], ['control, from the left', 'leadingVisual, entry, trailingVisual', 'trailingVisual, entry, leadingVisual'], ['control / content', ...LEFT], LAST], 'rows/Text field: what moves');
is(table(shown, 'What flips'), [['', 'Right to left'], ['control / content / leadingVisual', EITHER], ['control / trailingVisual', EITHER]], 'rows/Text field: what flips');
is(table(shown, 'Typing'), [['', 'Right to left', 'In code'], ['Empty', 'Right edge', 'dir="auto", and text-align: match-parent, with -webkit-match-parent before it'], ['After Arabic', 'Left end of the text', 'The same'], ['After Latin or a number', 'Right end of the text', 'The same']], 'rows/Text field: where typing goes on, and what puts it there');
const card = plan(await read('card-number-field', LISTS), LISTS);
is(table(card, 'What moves')?.[2], ['control, from the left', 'leadingVisual, entry, cardMark', 'cardMark, entry, leadingVisual'], 'rows/Card number field: the tile changes sides');
is(table(card, 'What flips')?.slice(2), [['control / content / entry / value', 'Never. It reads left to right'], ['control / cardMark', 'Never']], 'rows/Card number field: the digits and the tile never flip');
is(table(card, 'Typing')?.slice(1), [['Empty', 'Right edge', 'dir="ltr", and text-align: match-parent, with -webkit-match-parent before it'], ['After any digits', 'Right end of the number', 'The same']], 'rows/Card number field: typing goes on at the right end of the number');
const group = plan(await read('button-group', LISTS), LISTS);
is(table(group, 'What moves'), [HEAD, ['items, from the left, layout inline', 'cancel, save', 'save, cancel'], ['items, from the left, layout fill', 'cancelFill, saveFill', 'saveFill, cancelFill'], ['items', 'Ends at the right', 'Ends at the left'], LAST], 'rows/Button group: a row for each layout, and it ends at the other side');
ok(!table(group, 'What flips') && !table(group, 'Typing'), 'rows/Button group: no table where there is nothing to say');
const dialog = plan(await read('dialog', LISTS), LISTS);
is(table(dialog, 'What moves')?.slice(1), [['header, from the left', 'titleBox, close', 'close, titleBox'], ['header', 'Ends at the right', 'Ends at the left'], ['header / titleBox / title, description', ...LEFT], ['body / placeholder', ...LEFT], ['footer / actionsInline', 'Ends at the right', 'Ends at the left'], LAST], 'rows/Dialog: parts beside each other share a row, and a divider or a button that fills its row has none');
const avatar = plan(await read('avatar', LISTS), LISTS);
is(table(avatar, 'What moves')?.[1], ['presenceRing', 'Bottom right', 'Bottom left'], 'rows/Avatar: the presence dot changes corners');

const bar = rtlSpec(componentDefs.find((d) => d.id === 'progress')!)!.moves.filter((m) => m.part.startsWith('header/'));
is(bar, [{ part: 'header/label', how: 'side', ltr: 'left' }, { part: 'header/value', how: 'side', ltr: 'right' }, { part: 'header/valueComplete', how: 'side', ltr: 'right' }], 'rows/Progress: a value whose lines keep to the end changes sides, and the label beside it does too');

console.log('\nevery component\n');
const defOf = (id: string) => componentDefs.find((d) => d.id === id), specs = componentDefs.map((d) => [d.id, rtlSpec(d, defOf)] as const);
is(specs.filter(([, s]) => !s).map(([id]) => id).sort(), ['_slider-thumb', 'code-input-cell', 'focus-ring', 'provider-logo', 'scrim', 'title', 'veil'], 'every/the seven with nothing to say have no section');
const has = specs.filter(([, s]) => s && s.moves.length + s.flips.length > 0);
ok(has.length === 70, `every/70 of 77 have one, each with at least one row (${has.length} of ${specs.length}, Q-RC18 A)`);
is(specs.filter(([, s]) => s?.typing).map(([id, s]) => `${id} ${s!.typing}`).sort(), ['card-number-field ltr', 'number-input ltr', 'password-field auto', 'search-field auto', 'text-field auto', 'textarea auto'], 'every/the six fields people type in say where typing goes on');

console.log('\nagainst the sets the engine builds\n');
const names = (n: RtlNodePlan): string[] => [n.name, ...n.children.flatMap(names)];
const inOrder = (want: string[], all: string[]): boolean => { let i = 0; for (const x of all) if (x === want[i]) i++; return i === want.length; };
for (const id of ['text-field', 'select', 'textarea', 'password-field', 'card-number-field', 'number-input', 'checkbox-row', 'radio-row', 'choice-tile', 'choice-tile-group']) {
  const members = rtlSets([id], componentDefs, { swapTarget: SWAP_TARGET }).find((s) => s.name === `rtl/${id}`)!.plans.map((p) => names(p.root as RtlNodePlan));
  const orders = rtlSpec(defOf(id)!, defOf)!.moves.flatMap((m) => (m.how === 'order' ? [m.rtl] : []));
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

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
