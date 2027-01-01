/**
 * FOR AGENTS, AT THE END OF A SPECS SHEET (#7135 step 6, Q7135.6 A): a short table of facts, then the component's data cut to its first
 * lines, and no word on the sheet that names Prism3 (#7134). Facts are typed by hand from the definitions. The host is `docs-shim.ts`,
 * which lays nothing out.
 *
 *   npx tsx apps/plugin/test-agent-facts.ts
 *
 * Mutations, each failing the line named:
 *   leave out a fact, or list Used in from nothing               → `facts/Button`
 *   name a text by its prop and not its property                 → `facts/every set’s properties…`
 *   show the right-to-left rows to a brand with no Arabic        → `facts/no Arabic`
 *   hold only the lines that show                                → `data/the layer holds all of it`
 *   leave the cut off                                            → `data/twelve lines show`
 *   put the sections before the rest                             → `order/last`
 *   leave the data out of the sheet's own print                  → `kept/words changed in the data`
 *   leave the definition's facts out of `specKey`                → `due/…`
 *   name Prism3 in a line of the sheet                           → `words/…`
 */
import './fast-yield';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs, type ComponentDef } from '@prism3/engine/components';
import { DocsHost, wholeFile } from './docs-shim';
import { hostOf } from './read-compare';
import { foreignChip } from './sheet-fixture';
import { buildSet, plansFor } from './sheet-harness';
import { agentFacts } from './src/agent-facts';
import { readFacts } from './src/component-facts';
import { readRecords } from './src/component-records';
import { drawSheet, sheetRead } from './src/component-sheet';
import type { SheetPlan } from './src/component-sheet-model';
import { AUTHORED, DATA_LINES } from './src/component-sheet-plan';
import { STATUS_WORDS } from './src/component-status';
import { specKey } from './src/spec-panel';
import { planFor } from './src/ui/component-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #7135 ${label}`); else { failed++; console.error(`  ✗ #7135 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 1200)}`); };
const BRAND = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora;
const ARABIC = { ...BRAND, typography: { ...BRAND.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: ['text-field'] } as BrandInput;
const def = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const read = async (id: string) => { const { set, shim } = await buildSet(id, BRAND); return { facts: await readFacts(set, await hostOf(shim)), records: await readRecords(set, (d) => plansFor(d, BRAND)) }; };
type Read = Awaited<ReturnType<typeof read>>;
const plan = (r: Read, brand: BrandInput | null, turned?: { name: string; members: string[] }): SheetPlan => planFor({ type: 'sheet-facts', id: 1, ...r, brand, written: [], ...(turned ? { turned } : {}) });
const facts = (p: SheetPlan): string[][] | undefined => p.sections.find((s) => s.id === 'agents')?.tables.flatMap((t) => t.rows.map((r) => [r.name, r.cells[0].text]));
const data = (p: SheetPlan) => p.sections.find((s) => s.id === 'data');

const [button, field] = [await read('button'), await read('text-field')];
const B = plan(button, BRAND), T = plan(field, BRAND), A = plan(field, ARABIC, { name: 'rtl/text-field', members: Array.from({ length: 36 }, (_, i) => `status=x${i}`) });

console.log('the facts\n');
is(facts(B), [
  ['Component', 'button, 576 variants'], ['appearance', 'filled · outline · text'], ['surface', 'default · inverse'], ['inset', 'default · flush'], ['size', 'small · medium · large'],
  ['state', 'rest · hover · pressed · pending · focus-visible · disabled'], ['leading icon', 'false · true'], ['trailing icon', 'false · true'],
  ['Swaps', '↳ swap leading icon, icon/placeholder · ↳ swap trailing icon, icon/placeholder'], ['States in code only', 'inactive'], ['Text', 'label, 3 words or fewer, wraps'], ['Built from', 'focus-ring · spinner'], ['Used in', 'button-group · password-field · toast · banner'],
], 'facts/Button: each name and value as the file spells it, then what only its definition knows');
is(facts(T), [
  ['Component', 'text-field, 84 variants'], ['status', 'default · error · warning · success'], ['size', 'small · medium · large'], ['state', 'rest · hover · filled · focus-visible · focus-visible-filled · disabled · read-only'],
  ['Switches', 'leading icon, false · trailing icon, false · message, false'], ['Swaps', '↳ swap leading icon, icon/placeholder · ↳ swap trailing icon, icon/placeholder'], ['States in code only', 'pending · empty'], ['Text', 'placeholder, scrolls · entered text, scrolls'], ['Built from', 'field-label · field-message'], ['Used in', 'slider'],
], 'facts/no Arabic: Text field says nothing of right to left');
is([facts(A)![0], facts(A)!.at(-1)], [['Component', 'text-field, 84 variants. Right to left: rtl/text-field, 36 variants'], ['On a right-to-left page', 'leadingVisual, entry, trailingVisual becomes trailingVisual, entry, leadingVisual']], 'facts/with Arabic: the set to use, and which parts change order');
is(facts(A)!.slice(1, -1), facts(T)!.slice(1), 'facts/with Arabic: and the rest is the same');
is([agentFacts(def('tag')).text, agentFacts(def('divider')).text, agentFacts(def('dialog')).text], [{ label: 'about 1 word and at most 3, wraps' }, { label: 'about 1 word and at most 2, wraps' }, { '↳ title text': 'wraps', '↳ description text': '2 sentences or fewer, wraps' }], 'facts/a length with a most, and one in sentences');
is(componentDefs.flatMap((d) => Object.values(agentFacts(d).text)).filter((t) => /undefined|null/.test(t)), [], 'facts/every text in the library reads as words');

{
  // EVERY SET, AGAINST THE SET ITSELF: each of its properties is in the table once, by the name and the value it has there, and the table
  // names no other. Read off `componentPropertyDefinitions`, never off the definition.
  const ROWS: Record<string, string> = { TEXT: 'Text', BOOLEAN: 'Switches', INSTANCE_SWAP: 'Swaps', SLOT: 'Slots' }, off: string[] = [];
  let sets = 0;
  for (const d of componentDefs) {
    if (!d.figmaProperties || d.figmaProperties.emitAsComponents) continue;
    const { set, shim } = await buildSet(d.id, BRAND);
    if (!set) continue;
    sets++;
    const got = facts(plan({ facts: await readFacts(set, await hostOf(shim)), records: await readRecords(set, (x) => plansFor(x, BRAND)) }, BRAND))!;
    const defs = Object.entries((set as Any).componentPropertyDefinitions as Record<string, { type: string; defaultValue: unknown; variantOptions?: string[] }>).map(([k, v]) => ({ name: k.replace(/#[^#]*$/, ''), ...v }));
    for (const [type, row] of Object.entries(ROWS)) {
      const want = defs.filter((x) => x.type === type), has = (got.find(([n]) => n === row)?.[1] ?? '').split(' · ').filter(Boolean);
      const says = (x: (typeof defs)[number]): string => (type === 'BOOLEAN' ? `${x.name}, ${x.defaultValue}` : x.name);
      if (has.length !== want.length || !want.every((x) => has.some((h) => h === says(x) || h.startsWith(`${says(x)}, `)))) off.push(`${d.id} ${row}: ${has} for ${want.map(says)}`);
    }
    for (const x of defs.filter((v) => v.type === 'VARIANT')) if (got.find(([n]) => n === x.name)?.[1].split(' · ').sort().join() !== [...x.variantOptions ?? []].sort().join()) off.push(`${d.id} ${x.name}`);
  }
  // At least the 74 there were when this was written.
  ok(sets >= 74, `facts/every set is asked (${sets})`);
  is(off, [], 'facts/every set’s properties are named and valued as the set has them, and no other is');
  const states = async (id: string): Promise<string | undefined> => facts(plan(await read(id), BRAND))!.find(([n]) => n === 'States in code only')?.[1];
  is([await states('checkbox-row'), await states('switch-row')], ['rest · hover · pressed · focus-visible · disabled · read-only', 'rest · hover · pressed · pending · focus-visible · disabled · read-only'], 'facts/a set with no property for its states has them all in code only');
}

console.log('\nthe data\n');
const parsed = (s: string): Any => { try { return JSON.parse(s); } catch { return {}; } };
const spec = parsed(data(B)!.code!.text);
is([spec.id, spec.name, spec.members, data(B)!.code!.lines], ['button', 'Button', 576, 12], 'data/it is the whole spec, as JSON, and twelve lines of it show');
is(data(B)!.line, `This set’s spec as data, for developers and AI agents. ${data(B)!.code!.text.split('\n').length.toLocaleString('en-US')} lines; the first ${DATA_LINES} show.`, 'data/its line says how many lines there are');
is([B, T, A].map((p) => p.sections.slice(-2).map((s) => s.id)), [['agents', 'data'], ['agents', 'data'], ['agents', 'data']], 'order/last on the sheet');

console.log('\nwho has none\n');
const chip = foreignChip(), foreign: Read = { facts: await readFacts(chip.set, chip.host), records: await readRecords(chip.set, () => null) };
ok(!facts(plan(foreign, null)) && !data(plan(foreign, null)), 'none/a component Prism3 didn’t make: no definition, so no section');
ok(!facts(plan({ facts: { ...button.facts, remote: true, whole: false }, records: { ...button.records, remote: true, plan: null } }, BRAND)), 'none/one of a library: its definition is that file’s');
{
  const r = await buildSet('text-field', BRAND);
  const records = await readRecords(r.set, (d) => plansFor(d, BRAND));
  const own = plan({ facts: field.facts, records: { ...records, def: 'rtl/text-field' } as Read['records'] }, ARABIC);
  ok(own.title === 'TextField (right to left)' && !facts(own) && !data(own), 'none/a right-to-left set by itself: its data is on the sheet of the component it comes from');
}

console.log('\nno word names Prism3 (#7134)\n');
{
  const words = (p: SheetPlan): string[] => [p.title, p.path, p.lede, ...p.column.flatMap((c) => [c.title, c.text]), ...p.sections.flatMap((s) => [s.title, s.line, s.author?.mark ?? '', s.code?.text ?? '', ...s.tables.flatMap((t) => [t.title ?? '', ...t.head, ...t.rows.flatMap((r) => [r.name, ...r.cells.flatMap((c) => [c.text, c.note ?? ''])])])])];
  const named = (xs: readonly string[]): string[] => xs.filter((x) => /prism/i.test(x));
  is(named([B, T, A, plan(foreign, null)].flatMap(words)), [], 'words/none on a sheet of ours, with Arabic or without, or of somebody else’s');
  is(named(JSON.stringify([STATUS_WORDS, AUTHORED], (_, v: unknown) => (typeof v === 'function' ? String((v as (n: number) => string)(2)) : v)).split('"')), [], 'words/none in any status a sheet can say');
  is(B.sections.find((s) => s.id === 'absent')?.line, 'Where to find the rest.', 'words/the line over what is on the usage sheet');
}

console.log('\ndrawn, and drawn again\n');
const inFile = (host: DocsHost): { host: DocsHost; page: Any; draw: (p?: SheetPlan) => ReturnType<typeof drawSheet> } => {
  const page = host.page('Specs'), parts = host.page('↳ File Components'); host.current = page;
  return { host, page, draw: (p = T) => drawSheet(host.api, page, parts, p, { member: () => { const c = host.node('COMPONENT'); c.name = 'x'; return c; }, variable: async () => null, pause: async () => undefined }) };
};
const emitted = (b: string) => wholeFile((f) => JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma', b, f), 'utf8')) as Any);
const json = (s: Any): Any => s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'JSON')[0];
{
  const g = inFile(emitted('aurora')), first = (await g.draw()).sheet as Any, t = json(first), box = t.parent;
  is([t.characters === data(T)!.code!.text, parsed(t.characters).id, parsed(t.characters).members], [true, 'text-field', 84], 'data/the layer holds all of it');
  is([t.textTruncation, t.maxLines, t.textAutoResize], ['ENDING', 12, 'HEIGHT'], 'data/twelve lines show');
  const nameOf = (id: string): string | undefined => g.host.vars.find((v) => v.id === id)?.name.split('/').slice(1).join('/');
  is([nameOf(box.fills[0].boundVariables.color.id), nameOf(t.fills[0].boundVariables.color.id), nameOf(box.boundVariables.topLeftRadius.id)], ['color/foreground/primary', 'color/text/primary', 'radius/md'], 'data/its ground, its words and its corners are bound to the brand’s own');
  const main = first.findAll((n: Any) => n.name === 'Sections')[0].children.map((n: Any) => n.name);
  is(main.slice(-2), ['For agents', 'Spec data (JSON)'], 'order/and last as drawn');
  const again = await g.draw();
  ok(again.replaced === 1 && !again.kept && g.page.children.length === 1, 'kept/one nobody touched is replaced by the next');
  const now = json(again.sheet); g.host.loaded.add(`${now.fontName.family}|${now.fontName.style}`);
  now.characters = `${now.characters}\nour own note`;
  ok(await sheetRead(again.sheet as Any) === 'edited', 'kept/words changed in the data read as somebody’s');
  const third = await g.draw();
  ok(!third.replaced && third.kept === 1 && !(again.sheet as Any).removed && json(again.sheet).characters.endsWith('our own note'), 'kept/and that sheet is kept whole');
  const row = (third.sheet as Any).findAll((n: Any) => n.type === 'TEXT' && n.characters === 'slider').at(-1); g.host.loaded.add(`${row.fontName.family}|${row.fontName.style}`);
  row.characters = 'slider, and our own range field';
  const fourth = await g.draw();
  ok(!(third.sheet as Any).removed && !fourth.replaced, 'kept/words changed in the facts keep their sheet too');
}
{
  const g = inFile(new DocsHost()), t = json((await g.draw()).sheet);
  ok(t.characters === data(T)!.code!.text && /Menlo|Consolas|Roboto Mono/.test(t.fontName.family), `data/in a file with no code style, the tool’s own mono (${t.fontName.family})`);
}

console.log('\nwhen it is due\n');
{
  const set = { name: 'button', children: [] } as Any, key = (d: ComponentDef): string => specKey(set, d, { materialize: () => def('button') });
  const d = def('button');
  ok(key(d) !== key({ ...d, contentModel: { label: { kind: 'text', overflow: 'scroll' } } } as ComponentDef), 'due/a change to what its text does, which no variant shows');
  ok(key(d) === key({ ...d, summary: 'Other words.' }), 'due/and not for words the sheet doesn’t have');
}
console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
