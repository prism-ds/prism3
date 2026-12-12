/**
 * #5114 — A SET'S FIGMA NAME IS ITS DEF ID, so one per-set key serves the apply, the checklist and the bridge.
 *
 *   npx tsx apps/plugin/test-update-set-names.ts
 *
 * `update-components` / `update-file` per-set `choices.sets` are resolved by the apply under the set's Figma name
 * (`SetPreview.set`), by the checklist's Kept edits ticks under the def id, and by the bridge's update question under the
 * `def` its check names (`checkedSetOf`). They are one key because the executor names a set for its plan's component
 * (`set.name = plan.component`), and the update finds a set only under that name (`s.set === plan.component`). This holds
 * the premise for every def the update reads: if a def's plan named its component anything but its id, a per-set choice
 * could be honored by one reader and not the others, and the bridge would ask about the wrong sets.
 *
 * INDEPENDENCE (docs/34): the names read are the engine's plans; the expected ones are the defs' ids.
 */
import { componentDefs, figmaAnatomySet } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';

let failed = 0, executed = 0;
const ok = (c: boolean, m: string): void => { executed++; if (c) console.log(`  ✓ ${m}`); else { failed++; console.log(`  ✗ ${m}`); } };

const read = componentDefs.filter((d) => d.figmaProperties);
const odd: string[] = [];
for (const d of read) {
  const plans = figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
  if (plans[0]?.component !== d.id) odd.push(`${d.id} → ${plans[0]?.component}`);
}
ok(read.length > 50, `names/premise: the update reads ${read.length} defs`);
ok(odd.length === 0, `names/set-is-def-id: every def's set is named for its id, so a per-set choice keyed by def id is keyed by set name (${odd.length ? odd.join('; ') : 'none differ'})`);

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
