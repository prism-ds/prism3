/**
 * MAIN, BUILT AGAIN (#5041): what `test-size-budget.ts` and `test-open-speed.ts` compare this tree with. Both ask "what
 * did this PR do by itself?", so both need the tree the PR started from, and both must fail when they can't have it.
 *
 * WHY MAIN IS BUILT AND NOT READ FROM A RECORDED NUMBER. A number in the repo is stale from the next merge on: every PR
 * after it would be blamed for the growth of the ones before, or two PRs that each update it would conflict. A number
 * kept in a CI cache can be evicted, or come from another commit. A build of the base commit is neither, and costs the
 * seconds this PR's progress entry gives (#5041).
 *
 * WHICH COMMIT, the ladder every git-history gate reads (`packages/engine/comparison-base.ts`):
 *   · a pull request: its merge base with the branch it goes into, so what main gained since isn't counted;
 *   · a merge-queue run: the group's parent, so the PRs ahead in the queue aren't counted (each entry holds one PR);
 *   · a run on main itself: HEAD's first parent, never HEAD compared with itself;
 *   · a shallow clone, or a base that doesn't resolve: `CannotRun`, which each caller reports by name and fails.
 *
 * The tree is `git archive` into a new temporary folder with its own `npm ci`. Its own, because a folder that borrowed
 * this checkout's `node_modules` would find `@prism3/engine` there, this PR's engine, and read the PR's growth as main's.
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { comparisonBase, integrationBase, mergeGroupBase } from '@prism3/engine/harness';

type Git = Parameters<typeof mergeGroupBase>[0];
/** The comparison has no main to read. Never a pass: the caller prints it and exits 1. */
export class CannotRun extends Error {}
const cannot = (why: string): never => { throw new CannotRun(`cannot run: ${why}`); };

export const gitIn = (repo: string): Git => (...args) => {
  const r = spawnSync('git', args, { cwd: repo, encoding: 'utf8', maxBuffer: 1 << 28 });
  return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr || r.error?.message || '').trim() };
};

/** The commit to compare with, and how it was chosen. */
export const mainCommit = (git: Git, env: NodeJS.ProcessEnv = process.env): { sha: string; label: string } => {
  if (git('rev-parse', '--is-shallow-repository').out.trim() !== 'false') cannot('this clone is shallow, so the commit this PR started from may be missing. Run `git fetch --unshallow origin main`; in CI, `fetch-depth: 0`');
  const group = mergeGroupBase(git, env);
  if (group) return group.ref ? { sha: group.ref, label: 'the merge group\'s parent' } : cannot(group.tried);
  const named = env.GITHUB_BASE_REF ? [`origin/${env.GITHUB_BASE_REF}`] : ['origin/main', 'main'];
  const ref = named.find((r) => git('rev-parse', '--verify', '--quiet', `${r}^{commit}`).ok)
    ?? cannot(`no main to compare with (${named.join(' and ')} not found). Run \`git fetch origin main\``);
  const mb = git('merge-base', 'HEAD', ref);
  if (!mb.ok || !mb.out.trim()) cannot(`HEAD and ${ref} share no commit`);
  const point = integrationBase(git, ref, mb.out.trim()) ?? comparisonBase(git, mb.out.trim(), (lines) => cannot(lines[0]!));
  return { sha: point.base, label: `${ref}, ${point.label}` };
};

/** Run a command and wait, so two builds can run side by side. `code` is null when it couldn't start. */
export const run = (cmd: string, args: string[], cwd: string, env: NodeJS.ProcessEnv = {}): Promise<{ code: number | null; out: string; err: string }> =>
  new Promise((done) => {
    const p = spawn(cmd, args, { cwd, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { err += d; });
    p.on('error', (e) => done({ code: null, out, err: err + e.message }));
    p.on('close', (code) => done({ code, out, err }));
  });

/** `sha`'s tree in a new folder, installed and ready to build. Removed when this process exits, however it exits. */
export const treeAt = async (repo: string, sha: string): Promise<string> => {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-main-'));
  process.on('exit', () => rmSync(dir, { recursive: true, force: true }));
  const tree = join(dir, 'tree'), tar = join(dir, 'main.tar');
  mkdirSync(tree);
  const step = async (cmd: string, args: string[], cwd: string): Promise<void> => {
    const r = await run(cmd, args, cwd);
    if (r.code !== 0) cannot(`\`${cmd} ${args[0]}\` for main at ${sha.slice(0, 8)} failed: ${(r.err || r.out).trim().slice(-600)}`);
  };
  await step('git', ['archive', '--output', tar, sha], repo);
  await step('tar', ['-xf', tar, '-C', tree], repo);
  rmSync(tar);
  await step('npm', ['ci', '--ignore-scripts', '--prefer-offline', '--no-audit', '--no-fund'], tree);
  return tree;
};
