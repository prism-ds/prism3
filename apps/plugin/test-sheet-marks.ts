/**
 * A SPECS SHEET MEASURES ONLY WHAT IT DRAWS (#7220): in every component we build, each measurement is on a layer the drawn variant
 * has. Textarea's default variant has no footer, and its sheet asked for the footer's two, so an untouched component's run ended
 * in a warning. Each component is built by the plugin's own executor in the stand-in and read as a file is; the layers are walked
 * here in what was read of that one variant, and never asked of the plan.
 *
 *   npx tsx apps/plugin/test-sheet-marks.ts
 *
 * Mutations, each failing the line named:
 *   measure every layer a row names                           → `marks/every component`, `marks/Textarea`
 *   ask for the layers of the set's first variant             → `marks/a default that isn't first`
 *   measure none                                              → `marks/Textarea`, `marks/and there is something to hold`
 */
import './fast-yield';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { hostOf } from './read-compare';
import { foreignHost, node, type N } from './sheet-fixture';
import { buildSet, plansFor } from './sheet-harness';
import { readFacts } from './src/component-facts';
import type { FactNode } from './src/component-facts-model';
import { readRecords } from './src/component-records';
import { planFor } from './src/ui/component-sheet';

let failed = 0, count = 0;
const is = (got: unknown, want: unknown, label: string): void => { count++; const g = JSON.stringify(got), w = JSON.stringify(want); if (g === w) console.log(`  ✓ #7220 ${label}`); else { failed++; console.error(`  ✗ #7220 ${label}\n      want ${w}\n      got  ${g.slice(0, 900)}`); } };

const AURORA = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora;
const holds = (root: FactNode, path: readonly string[]): boolean => path.reduce<FactNode | undefined>((at, name) => at?.kids?.find((k) => k.name === name), root) !== undefined;
const wrong: string[] = [], said = new Map<string, string[]>(), none: string[] = [];
let marks = 0, seen = 0;
for (const { id } of componentDefs) {
  const { set, shim } = await buildSet(id, AURORA), facts = await readFacts(set, await hostOf(shim));
  const plan = planFor({ type: 'sheet-facts', id: 1, facts, records: await readRecords(set, (d) => plansFor(d, AURORA)), brand: AURORA, written: [] });
  const example = plan.sections.find((s) => s.example)!.example!, drawn = facts.members.find((m) => m.name === example.member);
  seen++;
  if (!drawn) { none.push(id); continue; }
  marks += example.marks.length;
  said.set(id, example.marks.map((m) => `${m.path.join('/') || 'whole'} ${m.prop}`));
  for (const m of example.marks) if (!holds(drawn.root, m.path)) wrong.push(`${id}: ${m.path.join('/')}, ${m.prop}`);
}
is(wrong, [], `marks/every component: each measurement is on a layer the drawn variant has (${seen} components, ${marks} measurements)`);
is(said.get('textarea'), ['whole gap', 'whole buildWidth', 'body/control paddingLeft', 'body/control paddingRight', 'body/control paddingTop', 'body/control minWidth'], 'marks/Textarea: its frame is measured, and the footer its default variant lacks is not');
// The stand-in leaves a set of one variant with no property in that variant's name, so Scrim's can't be matched by it here.
is(none, ['scrim'], 'marks/the variant a sheet draws is in the set');

{
  // The variant drawn is the default, wherever it stands in the set: here the second, with a footer the first lacks, and no header.
  const part = (name: string, pad: number): N => node('FRAME', name, { layoutMode: 'HORIZONTAL', paddingLeft: pad, children: [] }), open = { type: 'VARIANT', defaultValue: 'Yes', variantOptions: ['No', 'Yes'] };
  const set = node('COMPONENT_SET', 'Panel', { key: 'p', remote: false, componentPropertyDefinitions: { Open: open }, children: [
    node('COMPONENT', 'Open=No', { layoutMode: 'VERTICAL', children: [part('header', 11)] }), node('COMPONENT', 'Open=Yes', { layoutMode: 'VERTICAL', children: [part('footer', 13)] })] });
  const plan = planFor({ type: 'sheet-facts', id: 1, facts: await readFacts(set, foreignHost), records: await readRecords(set, () => null), brand: null, written: [] }), example = plan.sections.find((s) => s.example)!.example!;
  is([example.member, example.marks.map((m) => `${m.path.join('/')} ${m.prop}`)], ['Open=Yes', ['footer paddingLeft']], "marks/a default that isn't first: its own layers are measured, and not the first variant's");
}
is([seen > 70, marks > 200], [true, true], 'marks/and there is something to hold');

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
