/**
 * A BRAND'S RIGHT-TO-LEFT SETS IN THE PANEL (#5510 PR 7b): the generated list, which of it a brand has, where each is
 * listed, and the Queue's two rules for one.
 *
 *   npx tsx apps/studio/test-rtl-panel.ts
 *
 * EXPECTED is typed: the names (owner decision L7 A), the sections, what each needs, and the owner's waiting line (Q-RC11 A).
 * The generated copy is held to a fresh computation, as `test-component-catalog.ts` holds the web's.
 *
 * Mutations, each by its arm: a committed entry edited → `A`; `withRtl` copying the catalog for a brand with none, or not
 * following what a set nests → `B`; `ltrIdOf` returning the id → `C`; `waitsForTheme` ignoring Theme, the file, the list or the kind → `D`;
 * `offRowsOf` naming a part, reading only what the file calls off, or listing one set twice → `E`; `rtlEntry` unread by the plugin's drawer → `F none`; `groupsOf`
 * sorting by a set's own name → `C after` and `F opens`.
 */
import '../plugin/src/ui/component-catalog';
import '../plugin/src/ui/component-pictures';
import { brandTheme, type BrandInput } from '@prism3/engine';
import { CHOICES_OUT, computeRtlCatalog, computeRtlChoices, renderChoices } from './gen-component-catalog';
import { readFileSync } from 'node:fs';
import { RTL_CHOICES } from '@prism3/engine/components';
import { RTL_CHOICES_DATA } from './src/state/rtl-choices-data';
import { RTL_CATALOG_DATA } from './src/state/rtl-catalog-data';
import { providedCatalog, rtlEntry, withRtl } from './src/state/component-catalog';
import { boxOfSets, displayNameOf, groupsOf, listNameOf, neededOf, splitsOf, toggleSets } from './src/state/component-groups';
import { componentPictures, pictureStates } from './src/state/component-pictures';
import { leadOf } from './src/preview/component-preview';
import { BRANDS, brandState, initSession, setPath } from './src/state/store';
import { rtlVariants } from './src/state/languages-input';
import { catalogFor } from '../plugin/src/catalog';
import { dueSetsOf, offRowsOf, queuedOf, UPDATE_COPY, waitsForTheme, type FileSets } from './src/state/update-file';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('A. the generated list');
const live = computeRtlCatalog();
const stale = live.filter((e) => JSON.stringify(e) !== JSON.stringify(RTL_CATALOG_DATA.find((x) => x.id === e.id))).map((e) => e.id);
ok(!stale.length && live.length === RTL_CATALOG_DATA.length, `A it matches the engine's sets${stale.length ? ` — stale: ${stale.join(', ')}; run npx tsx apps/studio/gen-component-catalog.ts --write` : ''}`);
ok(RTL_CATALOG_DATA.length === 17 && RTL_CATALOG_DATA.reduce((n, e) => n + (e.members ?? 0), 0) === 421 && RTL_CATALOG_DATA.every((e) => e.buildable), `A seventeen sets, 421 variants (${RTL_CATALOG_DATA.length}, ${RTL_CATALOG_DATA.reduce((n, e) => n + (e.members ?? 0), 0)})`);
ok(rtlEntry('rtl/textarea')?.glyph === providedCatalog()!.find((e) => e.id === 'textarea')!.glyph && !!rtlEntry('rtl/textarea')?.glyph, 'A each wears its component\'s tile');

console.log('\nB. what a brand lists');
const base = providedCatalog()!;
ok(withRtl(base, []) === base, 'B a brand with none has the catalog it had, the same list');
const cat = withRtl(base, ['textarea', 'checkbox-group']);
const added = cat.slice(base.length).map((e) => e.id);
ok(added.join() === '_rtl/field-label,_rtl/field-message,_rtl/icon,rtl/textarea,rtl/checkbox-row,rtl/checkbox-group' && cat.slice(0, base.length).every((e, i) => e === base[i]), `B one with two has them and what they nest, after the rest (${added.join()})`);
ok(withRtl(base, ['textarea', 'checkbox-group']) === cat, 'B asked again, the same list');

console.log('\nC. where they are listed, and by what name');
const sections = groupsOf(cat);
const at = (id: string): string => { const s = sections.find((x) => x.rows.some((r) => r.ids.includes(id))); return `${s?.title} ${s?.rows.find((r) => r.ids.includes(id))?.label}`; };
ok(at('rtl/textarea') === 'Fields Textarea' && at('textarea') === 'Fields Textarea' && at('rtl/checkbox-group') === 'Other components Checkbox' && at('_rtl/field-label') === 'Subcomponents Field label', `C each beside its component (${['rtl/textarea', 'rtl/checkbox-group', '_rtl/field-label'].map(at).join('; ')})`);
const names = ['rtl/textarea', 'textarea', 'rtl/checkbox-group', 'checkbox-group'].map((id) => displayNameOf(cat, id)).join('; ');
ok(names === 'Textarea (right to left); Textarea; Checkbox group (right to left); Checkbox Group', `C the names (${names})`);
ok(listNameOf(rtlEntry('rtl/checkbox-group')!.name) === 'Checkbox group (right to left)', `C and in the Components list (${listNameOf(rtlEntry('rtl/checkbox-group')!.name)})`);
const order = ['rtl/text-field', 'rtl/checkbox-group'].map((id) => groupsOf(withRtl(base, [id.slice(4)])).flatMap((s) => s.rows).find((r) => r.ids.includes(id))!.ids.join());
ok(order[0] === 'text-field,rtl/text-field' && order[1] === 'checkbox-control,checkbox-group,rtl/checkbox-group,checkbox-row,rtl/checkbox-row', `C after the set each is made from (${order.join('; ')})`);
const checkbox = sections.flatMap((s) => s.rows).find((r) => r.ids.includes('rtl/checkbox-group'))!;
ok(splitsOf(cat, checkbox) && toggleSets(cat, ['rtl/checkbox-group'], new Set(), []).ids.join() === 'rtl/checkbox-group', 'C it has a box of its own, so it can be added without the other');
const needs = [...neededOf(cat, ['rtl/checkbox-group'], ['checkbox-control', 'icon', 'focus-ring']).keys()].sort().join();
ok(needs === '_rtl/field-label,_rtl/field-message,rtl/checkbox-row' && boxOfSets(cat, ['rtl/checkbox-row'], new Set(['rtl/checkbox-group']), []) === 'on', `C ticking the group brings what it nests (${needs})`);

console.log('\nD. a set that waits for Theme');
const file = (o: Partial<FileSets>): FileSets => ({ present: [], setUp: true, error: null, due: {}, ...o }) as FileSets;
const NO_TYPE = 'Waits for Theme: this file has no Arabic type yet.', NO_LIST = 'Waits for Theme: this file’s brand doesn’t list it yet.';
const lists = { rtlSets: ['rtl/textarea'] };
ok(waitsForTheme(file({ noArabicType: true, ...lists }), 'rtl/textarea', false) === NO_TYPE && waitsForTheme(file({ noArabicType: true }), 'rtl/textarea', false) === NO_TYPE, 'D no Arabic type in the file and Theme left out: it waits, in the owner\'s words, listed by the file\'s brand or not');
ok(waitsForTheme(file({}), 'rtl/textarea', false) === NO_LIST && waitsForTheme(file({ rtlSets: ['rtl/select'] }), 'rtl/textarea', false) === NO_LIST, 'D Arabic type in the file, and its brand doesn\'t list the set: it waits, and says that instead');
ok([waitsForTheme(file({ noArabicType: true }), 'rtl/textarea', true), waitsForTheme(file(lists), 'rtl/textarea', false), waitsForTheme(file({ noArabicType: true }), 'textarea', false)].every((x) => x === null), 'D not with Theme in, nor once the file has both, nor a left-to-right set');
ok(queuedOf(cat, file({}), ['rtl/textarea', 'rtl/select']).join() === 'rtl/textarea', 'D the queue shows the ones this brand lists');

console.log('\nE. one taken off the list');
const off = (f: FileSets): string => JSON.stringify(offRowsOf(cat, f).map((x) => [x.id, x.line, x.turnOn]));
const GONE = 'Not in this brand’s right-to-left list any more, so it isn’t updated.';
const kept = file({ present: ['rtl/select', '_rtl/field-label', 'button', 'tag'], due: { 'rtl/select': { state: 'off', by: 'list' }, '_rtl/field-label': { state: 'off', by: 'list' }, button: { state: 'off', by: 'designer' }, tag: { state: 'current' } } });
ok(off(kept) === JSON.stringify([['button', null, true], ['rtl/select', GONE, false]]), `E it is named and says why, its parts aren't, and only a set somebody turned off can be turned on (${off(kept)})`);
const due = file({ present: ['rtl/select', 'tag'], due: { 'rtl/select': { state: 'due', reason: 'definition' }, tag: { state: 'due', reason: 'definition' } }, rtlSets: ['rtl/select'] });
ok(off(due) === JSON.stringify([['rtl/select', GONE, false]]) && dueSetsOf(cat, due).join() === 'tag', `E with Theme out, one the file's brand still lists and reads as due is named the same, and isn't updated (${off(due)}, ${dueSetsOf(cat, due).join()})`);
const back = file({ present: ['rtl/textarea', '_rtl/field-label'], due: { 'rtl/textarea': { state: 'off', by: 'list' }, '_rtl/field-label': { state: 'off', by: 'list' } } });
ok(off(back) === JSON.stringify([['rtl/textarea', NO_LIST, false]]), `E one put back on the list waits for Theme, listed once, with none of its parts (${off(back)})`);

console.log('\nF. their pictures and states');
const input = { ...BRANDS.aurora, typography: { ...BRANDS.aurora.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: ['textarea'] } as BrandInput;
const pictures = componentPictures(input, brandTheme(input))!;
const readOf = (id: string): string => { try { return `${pictures.html(id) === null ? 'no picture' : 'a picture'}, ${pictureStates(pictures, id).length} states`; } catch (e) { return `threw: ${(e as Error).message}`; } };
const thrown = RTL_CATALOG_DATA.map((e) => `${e.id}: ${readOf(e.id)}`).filter((x) => !x.endsWith(': no picture, 0 states'));
ok(!thrown.length, `F none has a picture or states, and asking doesn't throw${thrown.length ? ` — ${thrown[0]}` : ''}`);
ok(readOf('textarea') === 'a picture, 4 states', `F the set beside it still has both (${readOf('textarea')})`);
const all = withRtl(base, ['text-field', 'select', 'textarea', 'password-field', 'card-number-field', 'number-input', 'checkbox-group', 'radio-group', 'choice-tile-group', 'switch-row']);
const leads = groupsOf(all).flatMap((s) => s.rows).filter((r) => r.ids.some((id) => rtlEntry(id))).map((r) => leadOf(all, r)).join();
ok(leads === 'card-number-field,number-input,password-field,select,text-field,textarea,radio-group,checkbox-group,choice-tile,switch-row,field-label,field-message,icon', `F a family opens on a left-to-right set (${leads})`);

// G. Brand › Languages' list (PR 11b). The names and the order are typed from the approved wireframe and the components added since.
ok(readFileSync(CHOICES_OUT, 'utf8') === renderChoices(computeRtlChoices()), "G the list's data matches the engine; if not, run npx tsx apps/studio/gen-component-catalog.ts --write");
const said = RTL_CHOICES_DATA.map((c) => `${c.name} ${c.variants}${c.brings.length ? ` +${c.brings.join()}` : ''}`).join('; ');
ok(said === 'Text field 36; Textarea 72; Select 36; Password field 36; Card number field 36; Number input 36; Checkbox row 6; Checkbox group 6 +checkbox-row; Radio row 6; Radio group 6 +radio-row; Choice tile 48; Choice tile group 48 +choice-tile; Switch row 4',
  `G the list draws the thirteen, each group after the row it brings (${said})`);
const missing = Object.keys(RTL_CHOICES).filter((id) => !RTL_CHOICES_DATA.some((c) => c.id === id));
ok(!missing.length && RTL_CHOICES_DATA.length === Object.keys(RTL_CHOICES).length, `G every component the engine takes is on the list${missing.length ? ` — missing ${missing.join()}` : ''}`);

// H. #6972: each row counts what the brand builds. EXPECTED is what the plugin's own catalog builds for that brand's size
// lists, member for member; the rehearsal's two numbers are typed. Mutations: the row drawing `c.variants` → `H`;
// `sizeLists` naming only the row's own id → `H the group's sizes`.
const LISTS: [string, Record<string, string[]>][] = [
  ['no lists', {}],
  ['large off everywhere', Object.fromEntries(['text-field', 'slider', 'textarea', 'select', 'password-field', 'card-number-field', 'number-input', 'checkbox-row', 'checkbox-group', 'radio-row', 'radio-group', 'choice-tile-group'].map((id) => [id, ['small', 'medium']]))],
  ['small off the rows only', { 'checkbox-row': ['medium', 'large'], 'radio-row': ['medium', 'large'], 'text-field': ['medium', 'large'] }],
  ['small off the groups only', { 'checkbox-group': ['medium', 'large'], 'radio-group': ['medium', 'large'], 'choice-tile-group': ['medium'], 'switch-row': ['medium'] }],
];
const counts: Record<string, string> = {};
initSession(structuredClone(BRANDS.prism3!), 'example' as Parameters<typeof initSession>[1]);
for (const [name, componentSizes] of LISTS) {
  setPath(brandState, 'componentSizes', componentSizes);
  const built = catalogFor({ ...structuredClone(brandState), componentSizes, rtlComponents: Object.keys(RTL_CHOICES) } as BrandInput);
  const off = RTL_CHOICES_DATA.filter((c) => rtlVariants(c) !== built.project(built.find(`rtl/${c.id}`)!).length).map((c) => `${c.name} says ${rtlVariants(c)}, builds ${built.project(built.find(`rtl/${c.id}`)!).length}`);
  ok(!off.length, `H ${name}: every row counts the variants the brand builds${off.length ? ` — ${off.join('; ')}` : ''}`);
  counts[name] = RTL_CHOICES_DATA.filter((c) => c.id === 'text-field' || c.id === 'radio-group' || c.id === 'checkbox-row').map((c) => rtlVariants(c)).join();
}
ok(counts['large off everywhere'] === '24,4,4', `H with large off, Text field says 24, Checkbox row 4 and Radio group 4 (${counts['large off everywhere']})`);
ok(counts['small off the rows only'] === '36,6,6', `H the group's sizes keep its row's, so the row counts them (${counts['small off the rows only']})`);
setPath(brandState, 'componentSizes', undefined);

console.log(failed ? `\nright-to-left panel: ${failed} FAILED — ${executed} assertions executed` : `\nright-to-left panel: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
