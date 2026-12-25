/**
 * The starter set (#5484, Q-FR3 A): the owner's twelve, and each a set the engine builds.
 *
 *   npx tsx apps/studio/test-starter-set.ts
 *
 * INDEPENDENCE (docs/34). The names are typed here from the owner's decision (#5484, 2026-12-24), and the sets from the
 * generated catalog. Where it is offered is held by `test:chrome` section `5484-starter`.
 *
 * Mutations this fails by name (`state/starter-set.ts`): Tabs dropped from the list → `the owner's twelve`; `checkbox-group`
 * swapped for `checkbox-control` → `each stands for its whole family`; the `present` test dropped from `starterToAdd` → `a set
 * the file holds …`.
 */
import { COMPONENT_CATALOG_DATA as CATALOG } from './src/state/component-catalog-data';
import { neededOf } from './src/state/component-groups';
import { STARTER_COPY, STARTER_SET, starterToAdd } from './src/state/starter-set';

let failed = 0, executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
const OWNER = ['Button', 'Text field', 'Select', 'Checkbox', 'Radio', 'Switch', 'Link', 'Tag', 'Banner', 'Dialog', 'Tabs', 'Toast'];
eq(STARTER_SET.map(([, name]) => name), OWNER, "#5484 starter: the owner's twelve, in their order");
eq(starterToAdd(CATALOG, []).length, 12, '#5484 starter: every one is a set the engine builds');
// Checkbox, Radio and Switch are pages of several sets: the one chosen brings the rest, as ticking the family does.
for (const [id, family] of [['checkbox-group', ['checkbox-control', 'checkbox-row']], ['radio-group', ['radio-control', 'radio-row']], ['switch-row', ['switch-control']]] as const) {
  const comes = [...neededOf(CATALOG, [id], []).keys()];
  eq([STARTER_SET.some(([x]) => x === id), family.every((x) => comes.includes(x))], [true, true], `#5484 starter: ${id} stands for its whole family`);
}
eq(starterToAdd(CATALOG, ['button', 'toast']).length, 10, '#5484 starter: a set the file holds is not added again');
eq(starterToAdd(CATALOG.filter((e) => e.id !== 'tabs'), []).includes('tabs'), false, '#5484 starter: a set the catalog lacks is not offered');
eq(STARTER_COPY.holds, 'The starter set is 12 that most screens use: Button, Text field, Select, Checkbox, Radio, Switch, Link, Tag, Banner, Dialog, Tabs and Toast.', '#5484 starter: Updates names them');
if (failed) { console.error(`\n❌ ${failed} FAILED`); process.exit(1); }
console.log(`\n${executed}/${executed} passed`);
