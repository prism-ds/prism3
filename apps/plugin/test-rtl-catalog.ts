/**
 * THE CATALOG WITH A BRAND'S RIGHT-TO-LEFT SETS (#5510 PR 7).
 *
 *   npx tsx apps/plugin/test-rtl-catalog.ts
 *
 * EXPECTED is typed: the entries, their names (owner decision L7 A), their pages' components and the build order. The
 * read-off is checked against a file's own state, given as the names it holds.
 *
 * Mutations, each by its arm: the registry copied when the setting is off → `A`; `project` always projecting the
 * definition → `B plans`; `sourceIdOf` returning the id → `B source`; dependencies looked up in the registry only → `C`; a
 * blocker's set cut at the first `/` → `D`; `reaches` reading the set's own id → `F`.
 */
import { componentDefs, figmaAnatomySet, type ComponentDef } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { catalogFor } from './src/catalog';
import { SWAP_TARGET, missingDependencies, setNameOf, sourceIdOf } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { planDocPanel } from './src/doc-panel';
import { reaches } from './src/executor-reach';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const base = structuredClone((exampleBrands as Record<string, BrandInput>).prism3!);
const withRtl = (rtlComponents: unknown): BrandInput => ({ ...base, typography: { ...base.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents }) as BrandInput;

console.log('A. a brand that lists none');
for (const [what, b] of [['no brand', null], ['no setting', base], ['an empty list', withRtl([])], ['a list that can\'t be built', withRtl(['button'])]] as const)
  ok(catalogFor(b).defs === componentDefs, `A ${what}: the catalog is the registry itself`);

console.log('\nB. a brand that lists two');
const two = catalogFor(withRtl(['textarea', 'checkbox-group']));
const added = two.defs.slice(componentDefs.length);
ok(two.defs.slice(0, componentDefs.length).every((d, i) => d === componentDefs[i]), 'B every left-to-right component is there, unchanged and first');
ok(added.map((d) => `${d.id} ${two.project(d).length}`).join(', ') === '_rtl/field-label 24, _rtl/icon 1, _rtl/field-message 4, rtl/textarea 72, rtl/checkbox-row 6, rtl/checkbox-group 6', `B entries: the two, with what they nest first (${added.map((d) => `${d.id} ${two.project(d).length}`).join(', ')})`);
const names = ['rtl/textarea', 'rtl/checkbox-group', '_rtl/field-label'].map((id) => added.find((d) => d.id === id)?.name).join();
ok(names === 'Textarea (right to left),Checkbox group (right to left),Field label (right to left)', `B name: a list calls it what the owner chose (${names})`);
ok(added.map((d) => sourceIdOf(d.id)).join() === 'field-label,icon,field-message,textarea,checkbox-row,checkbox-group' && sourceIdOf('button') === 'button', `B source: each sits with the component it comes from (${added.map((d) => sourceIdOf(d.id)).join()})`);
const area = two.defs.find((d) => d.id === 'rtl/textarea')!;
ok(two.project(area).every((p) => p.component === 'rtl/textarea'), 'B plans: an entry gives the right-to-left plans, not its source\'s');
const button = componentDefs.find((d) => d.id === 'button')!;
ok(JSON.stringify(two.project(button)) === JSON.stringify(figmaAnatomySet(materializeForBrand(button, base), { swapTarget: SWAP_TARGET })), 'B plans: a left-to-right component\'s are the ones it had');
ok(added.every((d) => JSON.stringify(two.scriptMode(d.id)) === '{"collection":"script","mode":"arabic"}') && !two.scriptMode('textarea') && !two.scriptMode('rtl/select'), 'B script: this brand\'s right-to-left sets are measured in Arabic, and no other name');

console.log('\nC. what a set nests is built first');
const order = (id: string, have: readonly string[] = []): string => missingDependencies(two.defs.find((d) => d.id === id) as ComponentDef, { defs: two.defs, project: two.project, present: (n) => have.includes(n) }).map((x) => x.def.id).join();
const group = order('rtl/checkbox-group').split(',');
const before = (a: string, b: string): boolean => group.includes(a) && group.includes(b) && group.indexOf(a) < group.indexOf(b);
ok(before('checkbox-control', 'rtl/checkbox-row') && group.includes('_rtl/field-label') && !group.includes('checkbox-row') && !group.includes('field-label'), `C in an empty file: the right-to-left row and label, and the shared checkbox before the row (${group.join()})`);
const parts = order('rtl/textarea').split(',');
ok(parts.includes('_rtl/icon') && parts.includes('_rtl/field-message'), `C the mirrored grip and the message come with Textarea (${parts.join()})`);
ok(!order('rtl/checkbox-group', ['rtl/checkbox-row', '_rtl/field-label', '_rtl/field-message']).includes('rtl/'), 'C one the file has isn\'t built again');

console.log('\nD. what a blocker line tells somebody to build');
const named = ['icon/close', 'checkbox-control', 'rtl/text-field', '_rtl/field-label', '_rtl/icon/resize-grip'].map(setNameOf).join();
ok(named === 'icon,checkbox-control,rtl/text-field,_rtl/field-label,_rtl/icon', `D the whole set name, never "rtl" alone (${named})`);

console.log('\nE. what the usage panel says (owner decision Q-RC10 A)');
const line = (id: string, b: BrandInput | null): string | undefined => {
  const cat = catalogFor(b);
  const texts = planDocPanel(componentDefs.find((d) => d.id === id)!, { rtl: (x) => !!cat.find(`rtl/${x}`) }).sections.find((x) => x.id === 'usage')!.blocks.flatMap((x) => (x.type === 'Paragraph' ? [x.text] : []));
  return texts.find((t) => t.startsWith('In RTL') || t.startsWith('Use `rtl/'));
};
const [off, on, family] = [line('textarea', base), line('textarea', withRtl(['textarea'])), line('checkbox-row', withRtl(['checkbox-group']))];
ok(!!off?.startsWith('In RTL: ') && !off.includes('rtl/') && line('textarea', null) === off, 'E a brand without it: the panel says what it said');
ok(on === `${off} Use \`rtl/textarea\` on right-to-left pages.`, `E a brand with it: one sentence more, naming the set (${on?.slice(-60)})`);
ok(!!family?.endsWith('Use `rtl/checkbox-row` and `rtl/checkbox-group` on right-to-left pages.'), `E a family's one panel names both (${family?.slice(-90)})`);

console.log('\nF. a revision that redraws a component');
const table = { floor: 1, reach: { '2': ['text-field'] } };
ok(reaches('rtl/text-field', 1, 2, table) && !reaches('rtl/textarea', 1, 2, table), 'F its right-to-left set is due with it, and no other is');

console.log(failed ? `\nright-to-left catalog: ${failed} FAILED — ${executed} assertions executed` : `\nright-to-left catalog: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
