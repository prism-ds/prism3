/**
 * A CHANGED PLAN REACHES A FILE THE BASE BUILT (#5879).
 *
 * Update file decides what is due from the record the build left (`src/as-built-ledger.ts`), not from the layers. #5672
 * made Badge 2px smaller and said an existing file would pick it up; the change was in the code that makes plans, so no
 * def, version or revision moved, and no file was told. This gate builds the record with the base's own code, reads it
 * with this tree's, and fails for each set:
 *
 *   · whose plans moved and which does not read due;
 *   · which the base recorded and this tree reads as "not checked yet", as a record that moves with no way back would;
 *   · whose plans did not move and which reads due as a Prism3 update, as a print that took in the build would: every
 *     new build would then offer every set. A set the base recorded under an earlier id is due for its rename, so it is
 *     not asked.
 *
 * ── THE TWO SIDES (docs/34) ─────────────────────────────────────────────────────────────────────────────────────────
 *
 * SUBJECT: what this tree's `needsPrint` and `dueOf` say of the base's record. ORACLE: the plans themselves, base against
 * tree, each made by its own tree's engine and defs in its own process and hashed in `built-record.ts`, never by the
 * ledger's print. A print that stopped seeing a field, or a read that stopped asking for one, disagrees with the oracle.
 *
 * On a PR that moves no plan the first arm compares nothing, so every run also plants one: a record of a set drawn by
 * another build from another plan, its def, version and revision unchanged. It must read due.
 *
 * ── WHAT IT CANNOT SEE ──────────────────────────────────────────────────────────────────────────────────────────────
 *
 * A change to the executor alone (`lint-executor-reach.ts` measures that), and a file older than the base: each change
 * is measured once, by the PR that makes it. It reads two brands, the default and one with the levers moved.
 *
 * The base is resolved as `lint-executor-reach.ts` resolves it. Run: `npx tsx apps/plugin/lint-older-file-due.ts`.
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formerDefIds } from '@prism3/engine';
import { comparisonBase, integrationBase, mergeGroupBase } from '@prism3/engine/harness';
import type { Built } from './built-record';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..', '..');
const git = (...args: string[]) => {
  const r = spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr ?? '').trim() };
};
const die = (lines: string[]): never => { console.error(`✗ ${lines.join('\n')}`); process.exit(1); };

console.log('older file due — a changed plan reaches a file the base built (#5879)\n');

const mg = mergeGroupBase(git);
const candidates = mg ? (mg.ref ? [mg.ref] : []) : process.env.GITHUB_BASE_REF ? [`origin/${process.env.GITHUB_BASE_REF}`] : ['origin/main', 'main'];
const baseRef = candidates.find((c) => git('rev-parse', '--verify', '--quiet', `${c}^{commit}`).ok);
if (!baseRef) die([`no base ref — this check CANNOT RUN, which is not the same as finding nothing to check.`, `    tried: ${mg ? mg.tried : candidates.join(', ')}`]);
const mb = git('merge-base', 'HEAD', baseRef!);
if (!mb.ok || !mb.out.trim()) die([`no merge base between HEAD and ${baseRef} — this check CANNOT RUN.`, `    ${mb.err}`]);
const { base, label } = integrationBase(git, baseRef!, mb.out.trim()) ?? comparisonBase(git, mb.out.trim(), die);
console.log(`  base ${base.slice(0, 8)} (${label})`);

const failures: string[] = [];
const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-older-'));
try {
  const tree = join(scratch, 'base');
  mkdirSync(join(tree, 'node_modules', '@prism3'), { recursive: true });
  const archive = spawnSync('git', ['-C', REPO, 'archive', '--format=tar', base, 'apps/plugin/src', 'apps/studio/src', 'packages/engine', 'docs/public', ':!packages/engine/out'], { maxBuffer: 512 * 1024 * 1024 });
  if (archive.status !== 0) die([`could not export the base (git archive) — this check CANNOT RUN.`, `    ${String(archive.stderr).trim()}`]);
  const untar = spawnSync('tar', ['-x', '-C', tree], { input: archive.stdout });
  if (untar.status !== 0) die([`could not unpack the base (tar) — this check CANNOT RUN.`, `    ${String(untar.stderr).trim()}`]);
  symlinkSync(join(tree, 'packages', 'engine'), join(tree, 'node_modules', '@prism3', 'engine'), 'dir');
  const run = (dir: string, out: string, ...more: string[]): Built => {
    const r = spawnSync(process.execPath, [...process.execArgv, join(HERE, 'built-record.ts'), '--tree', dir, '--out', out, ...more], { cwd: REPO, encoding: 'utf8' });
    if (r.status !== 0) die([`could not build the record of ${dir === REPO ? 'this tree' : 'the base'} — this check CANNOT RUN.`, `    ${r.stderr.trim().split('\n').slice(-6).join('\n    ')}`]);
    return JSON.parse(readFileSync(out, 'utf8')) as Built;
  };
  const was = run(tree, join(scratch, 'base.json'));
  const is = run(REPO, join(scratch, 'tree.json'), '--record', join(scratch, 'base.json'));

  if (Object.keys(is.brands).length < 2) die(['fewer than two brands were read — this check CANNOT RUN.']);
  for (const [brand, now] of Object.entries(is.brands)) {
    const then = was.brands[brand];
    const both = Object.keys(now.plans).flatMap((id) => { const at = [id, ...formerDefIds(id)].find((x) => then.plans[x]); return at ? [{ id, at }] : []; });
    if (!both.length) die([`${brand}: no set is in both trees — this check CANNOT RUN.`]);
    const moved = both.filter(({ id, at }) => now.plans[id] !== then.plans[at]);
    console.log(`  ${brand}: ${both.length} sets, ${moved.length} with changed plans${moved.length ? ` (${moved.map((m) => m.id).join(', ')})` : ''}`);
    for (const { id } of moved) if (now.due![id]?.state !== 'due') failures.push(`${brand}/${id}: its plans changed, and a file the base built reads it "${now.due![id]?.state}", not due. Update file would never offer the change`);
    for (const { id } of both) if (now.due![id]?.state === 'unrecorded' && !moved.some((m) => m.id === id)) failures.push(`${brand}/${id}: the base recorded it, and this tree reads it as not checked yet. The record moved, or its format did, with no way to read the old one`);
    for (const { id, at } of both) if (at === id && !moved.some((m) => m.id === id) && now.due![id]?.state === 'due' && now.due![id]?.reason === 'engine')
      failures.push(`${brand}/${id}: its plans did not change, and a file the base built reads it due as a Prism3 update`);
    if (now.planted!.state !== 'due') failures.push(`${brand}/planted: ${now.planted!.set}, drawn by another build from another plan, reads "${now.planted!.state}", not due`);
  }
} finally { rmSync(scratch, { recursive: true, force: true }); }

if (failures.length) {
  console.error(`\n✗ ${failures.length} finding(s):`);
  for (const f of failures) console.error(`  ✗ ${f}`);
  console.error(`\n  What makes a set due is dueOf in apps/plugin/src/as-built-ledger.ts.`);
  process.exit(1);
}
console.log('\n✓ clean — a file the base built is offered every set whose plans changed, and no other as a Prism3 update');
