/**
 * Prism3 — THE GUIDES' COMPONENT-SET COUNT, COMPUTED (#4517, owner decision 2026-12-09, option B).
 *
 *   npx tsx packages/engine/emit-guide-counts.ts    # a regen.ts step; rewrites the count in each GUIDE_ARTIFACTS guide
 *
 * The designer guides are hand-written, but the number in each "<n> component sets" they state is the engine's. A
 * typed number had to be raised by every PR that added a def, and two open PRs that raised it alike merged cleanly to
 * a number neither had checked (#4260: 60 to 61 on both sides; 62 was true). This step writes `componentDefs.length`
 * into every such phrase in the guides `GUIDE_ARTIFACTS` (in `regen.ts`) names and leaves every other byte alone, so
 * the documented path (regen, then commit) keeps the count exact, and `regen.ts --check` fails a def that lands
 * without a regenerate.
 *
 * It writes each guide on every run, changed or not, because `regen.ts --check` holds every artifact to having been
 * written (#1059). A listed guide that states no count fails here by name: a step that finds nothing to write must
 * not pass as one that wrote the same bytes.
 *
 * INDEPENDENCE (docs/34). This file is the WRITER. The gate is `lint-guide-claims.ts` COUNT, which reads the count
 * from `componentDefs` itself and never imports this file, so a hand-edited number, or a def added without a regen,
 * fails there by name whatever this step would have written.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { componentDefs } from './components/index';
import { GUIDES_DIR, GUIDE_ARTIFACTS } from './regen';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const n = componentDefs.length;
const missing: string[] = [];
for (const f of GUIDE_ARTIFACTS) {
  const path = join(repo, GUIDES_DIR, f);
  const before = readFileSync(path, 'utf8');
  let found = 0;
  const after = before.replace(/\b\d+ component sets\b/g, () => { found++; return `${n} component sets`; });
  if (!found) missing.push(`${GUIDES_DIR}/${f}`);
  writeFileSync(path, after);
}
if (missing.length) {
  console.error(`✗ emit-guide-counts: ${missing.join(', ')} states no "<n> component sets". Write the count sentence, or take the guide out of GUIDE_ARTIFACTS in regen.ts.`);
  process.exit(1);
}
console.log(`wrote ${n} component sets into ${GUIDE_ARTIFACTS.length} guide(s)`);
