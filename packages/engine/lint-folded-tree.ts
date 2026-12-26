/**
 * WHAT THE NEXT FOLD WRITES PASSES THE SUITES THAT READ IT.
 *
 *   npx tsx packages/engine/lint-folded-tree.ts
 *
 * A fold is the first tree in which the pending notes are a release page and `packages/engine/changes/` is empty. Nothing
 * built that tree before the release PR did, so the first one the bot opened (#6617, 0.241.0) failed four checks at once:
 * a note's own `*` read as markdown, an item looked for in words the page groups, a replay with nothing to commit because
 * the note it takes out was already folded, and the two contract baselines read as a change the fold doesn't make. This folds what is pending now, in a scratch clone, and runs those
 * suites on the result, so the pull request that brings such a note or such a case is the one that fails.
 *
 * HOW. A `--shared` clone in `$TMPDIR`, holding this working tree as one commit on the `main` it carries, which is where a
 * merge would put it. The real `fold.ts` runs there, regen and all, and its result is committed, as `fold.yml` does. Then
 * each suite in `SUITES` runs in the clone, side by side. The clone's `@prism3/*` links point into the clone, so a suite
 * reads the folded engine and not this checkout's.
 *
 * WHAT IT DOES NOT COVER. Every other gate over a folded tree: the release PR's own CI runs all of them. `lint-push-base.ts`
 * runs here with `--build-only`, because its full run takes over a minute and only the building depends on the fold.
 *
 * With nothing pending (the fold PR itself, or `main` just after one) there is no fold to rehearse: it says so and passes,
 * and the suites' own runs read that tree.
 *
 * WHY IT IS INDEPENDENT (docs/34). It holds no opinion on a folded tree: `fold.ts` writes it, and each suite brings its own
 * oracle. What it adds is that the fold happened: the version line must have moved when a note is pending, and no pending
 * file may be left.
 *
 * Mutations this fails by name (each run over the notes pending for 0.241.0): `test-docs-route.ts`'s leftover-star check put
 * back to any `*` → `test-docs-route.ts fails on the folded tree`, naming the page; its shared-line reading taken out → the
 * same; `lint-push-base.ts`'s `without` note put back in `parent` → `lint-push-base.ts fails on the folded tree`;
 * `lint-progress-order.ts`'s contract baselines taken out → `lint-progress-order.ts fails on the folded tree`; the fold not
 * run → `the fold left N pending file(s)`; `release-notes.ts`'s renamed sets not read → `lint-release-notes.ts fails on the
 * folded tree`, naming each (#6620; the rest are M20 to M29 in that gate's header).
 */
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, realpathSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PENDING = ['packages/engine/changes', 'docs/progress/pending'];
/** What runs on the folded tree: the suites that read what a fold writes, or that need what it takes away. */
const SUITES: readonly (readonly string[])[] = [['apps/studio/test-docs-route.ts'], ['packages/engine/lint-progress-order.ts'], ['packages/engine/lint-release-notes.ts'], ['packages/engine/lint-push-base.ts', '--build-only']];

const env: NodeJS.ProcessEnv = {};
// The clone is a repository of its own: neither a git setting nor the CI run's event or base is about it.
for (const [k, v] of Object.entries(process.env)) if (!k.startsWith('GIT_') && !k.startsWith('GITHUB_') && k !== 'MERGE_GROUP_BASE_SHA') env[k] = v;
Object.assign(env, { GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' });

class Stop extends Error {}
const git = (dir: string, args: string[], input?: string): string => {
  const r = spawnSync('git', ['-C', dir, ...args], { encoding: 'utf8', env, input, maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0) throw new Stop(`could not build the scratch tree, so this check CANNOT RUN: git ${args.join(' ')}\n${(r.stderr ?? '').trim()}`);
  return r.stdout;
};
const pendingIn = (dir: string): string[] => PENDING.flatMap((d) => readdirSync(join(dir, d)).filter((f) => f.endsWith('.md') && f !== 'README.md').map((f) => `${d}/${f}`));
const versionIn = (dir: string): string => /^export const ENGINE_VERSION = '([^']+)';/m.exec(readFileSync(join(dir, 'packages/engine/version.ts'), 'utf8'))?.[1] ?? '(none)';
const run = (dir: string, [file, ...args]: readonly string[]): Promise<{ status: number | null; out: string }> => new Promise((done) => {
  // Each suite is run from its own app's folder, as `run-suites.ts` runs it.
  const c = spawn(process.execPath, [...process.execArgv, join(dir, file), ...args], { cwd: file.startsWith('apps/') ? join(dir, dirname(file)) : dir, env });
  let out = '';
  c.stdout.on('data', (d) => { out += d; });
  c.stderr.on('data', (d) => { out += d; });
  c.on('close', (status) => done({ status, out }));
});

/** This checkout's install, linked name by name, with the workspace's own packages linked into the clone. */
const linkInstall = (clone: string): void => {
  const from = join(REPO, 'node_modules'), to = join(clone, 'node_modules');
  mkdirSync(join(to, '@prism3'), { recursive: true });
  for (const n of readdirSync(from)) if (n !== '@prism3') symlinkSync(join(from, n), join(to, n));
  for (const n of readdirSync(join(from, '@prism3'))) symlinkSync(readlinkSync(join(from, '@prism3', n)), join(to, '@prism3', n));
};

const main = async (work: string): Promise<void> => {
  const pending = pendingIn(REPO), notes = pending.filter((p) => p.startsWith(PENDING[0]));
  if (!pending.length) { console.log('✓ nothing is pending, so there is no fold to rehearse: this tree is already folded'); return; }
  if (git(REPO, ['rev-parse', '--is-shallow-repository']).trim() !== 'false') throw new Stop('this clone is shallow, so merge order can\'t be read and this check CANNOT RUN: `git fetch --unshallow`');
  const clone = join(work, 'r');
  const base = git(REPO, ['merge-base', 'HEAD', 'origin/main']).trim();
  git(work, ['clone', '-q', '--shared', '--no-checkout', REPO, clone]);
  git(clone, ['checkout', '-q', '-B', 'main', base]);
  const patch = git(REPO, ['diff', '--binary', base]);
  if (patch) git(clone, ['apply', '--binary', '-'], patch);
  for (const p of git(REPO, ['ls-files', '--others', '--exclude-standard', '-z']).split('\0').filter(Boolean)) {
    mkdirSync(dirname(join(clone, p)), { recursive: true });
    copyFileSync(join(REPO, p), join(clone, p));
  }
  git(clone, ['add', '-A']);
  git(clone, ['commit', '-q', '--allow-empty', '-m', 'the working tree']);
  git(clone, ['update-ref', 'refs/remotes/origin/main', 'HEAD']);
  linkInstall(clone);

  const before = versionIn(clone);
  const fold = await run(clone, ['fold.ts']);
  if (fold.status !== 0) throw new Stop(`fold.ts fails on what is pending, so the next release can't be cut:\n${fold.out.trim().split('\n').slice(-30).join('\n')}`);
  const left = pendingIn(clone), after = versionIn(clone);
  if (left.length) throw new Stop(`the fold left ${left.length} pending file(s): ${left.slice(0, 5).join(', ')}`);
  if (notes.length && after === before) throw new Stop(`the fold took ${notes.length} change note(s) and ENGINE_VERSION is still ${before}`);
  git(clone, ['add', '-A']);
  git(clone, ['commit', '-q', '-m', `Fold: ENGINE_VERSION ${after}`]);

  const results = await Promise.all(SUITES.map(async (s) => ({ name: s.join(' '), ...await run(clone, s) })));
  for (const r of results) {
    if (r.status === 0) { console.log(`  ✓ ${r.name}`); continue; }
    process.exitCode = 1;
    const said = r.out.split('\n'), named = said.flatMap((l, i) => (/✗|❌/.test(l) ? [l, said[i + 1] ?? ''] : []));
    console.error(`  ✗ ${r.name.split(' ')[0].split('/').at(-1)} fails on the folded tree (exit ${r.status}):\n${(named.length ? named : said.slice(-20)).slice(0, 40).join('\n')}`);
  }
  if (process.exitCode) console.error(`\n❌ the next release PR (${after}) would fail its checks. Fix the note or the suite here: a merged note is not edited, and the fold PR is too late.`);
  else console.log(`✓ the ${pending.length} pending files fold to ${after}, and the ${SUITES.length} suites that read a folded tree pass on it`);
};

const work = mkdtempSync(join(realpathSync(tmpdir()), 'p3-folded-tree-'));
try { await main(work); } catch (e) {
  if (!(e instanceof Stop)) throw e;
  console.error(`\n❌ ${e.message}`);
  process.exitCode = 1;
} finally { rmSync(work, { recursive: true, force: true }); }
