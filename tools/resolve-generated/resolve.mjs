// Settles merge conflicts in generated files by running their generators again (#6151).
//
//   node tools/resolve-generated/resolve.mjs     after `git merge origin/main` stopped on a conflict
//
// A conflict in a generated file has one right answer: what the generator writes from the merged sources. So this
// takes either side, only so the file parses, runs the generators, and stages the result. It stops before it touches
// anything when a conflicted file is not on the list below: a person settles those first. It never commits.
//
// Plain JavaScript that imports nothing from this repo: mid-merge, any module here may hold conflict markers.

import { spawnSync } from 'node:child_process';
import { lstatSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';

const git = (...args) => {
  const r = spawnSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status !== 0) stop(`git ${args.join(' ')} failed: ${r.stderr.trim()}`);
  return r.stdout;
};
const paths = (...args) => git(...args).split('\0').filter(Boolean);
function stop(message) { console.error(`✗ ${message}`); process.exit(1); }
const list = (items) => items.map((p) => `    ${p}`).join('\n');

// The files regen.ts writes whole. `test.ts` holds this list to regen.ts's own. A guide regen writes one number into is
// not here: a person writes the rest of it.
const REGEN = new Set([
  ...['lever-manifest.json', 'preview-spec.json', 'example-brands.json', 'component-maintainer.json'].map((f) => `packages/engine/schema/${f}`),
  ...['modes-report.md', 'ref-legacy-regression-report.md', 'icon-glyphs.ts', 'provider-logo-glyphs.ts'].map((f) => `packages/engine/${f}`),
  ...['index', 'token-usage', 'component-dependencies', 'component-comparison', 'props-vocabulary', 'icon-usage', 'agent-adherence']
    .flatMap((f) => [`docs/public/reports/${f}.md`, `docs/public/reports/${f}.json`]),
  'docs/public/reference/figma-conventions.json',
]);
const OUT = 'packages/engine/out/';
const COMMANDS = 'docs/public/reference/commands.json';
const SURFACE = 'packages/engine/schema/component-surface.json';
const generated = (p) => p.startsWith(OUT) || REGEN.has(p) || p === COMMANDS || p === SURFACE;

process.chdir(git('rev-parse', '--show-toplevel').trim());

const stages = new Map(); // conflicted path → the sides that have it: 2 is this branch, 3 is what is being merged
for (const entry of paths('ls-files', '-u', '-z')) {
  const [, stage, path] = entry.match(/^\S+ \S+ (\d)\t([^]*)$/);
  stages.set(path, [...(stages.get(path) ?? []), stage]);
}
const conflicted = [...stages.keys()];
// A file added with its markers still in it is no longer in conflict to git, so nothing else here would see it (`git grep`
// exits 1 when it finds none). Any of the three marker lines counts, whatever this person's git or `.gitattributes` says.
const grep = spawnSync('git', ['-c', 'grep.patternType=basic', 'grep', '--cached', '-laz', '-e', '^<<<<<<<', '-e', '^=======[[:space:]]*$', '-e', '^>>>>>>>'], { encoding: 'utf8', maxBuffer: 1 << 28 });
if (grep.status !== 0 && grep.status !== 1) stop(`git grep failed: ${grep.stderr.trim()}`);
const marked = grep.stdout.split('\0').filter(Boolean);
if (marked.length) {
  stop(`Conflict markers are staged in ${marked.length === 1 ? 'this file' : 'these files'}, so nothing was changed. \`git checkout -m -- <file>\` opens the conflict again:\n${list(marked)}`);
}
// With every conflict settled by hand the generators still run: the merge may have left a generated file clean and wrong.
const merging = spawnSync('git', ['rev-parse', '-q', '--verify', 'MERGE_HEAD']).status === 0;
if (!conflicted.length && !merging) { console.log('Nothing to do: no file is in conflict and no merge is in progress.'); process.exit(0); }
const byHand = conflicted.filter((p) => !generated(p));
if (byHand.length) {
  stop(`A person writes ${byHand.length === 1 ? 'this file' : 'these files'}, so nothing was changed. Settle by hand, \`git add\`, and run this again:\n${list(byHand)}`);
}

// Edits not yet staged, kept so a generator that writes into one of these files can be undone exactly.
const unstaged = () => paths('diff', '--name-only', '-z', '--diff-filter=ACMRT').filter((p) => !stages.has(p));
const edited = new Map(unstaged().map((p) => [p, readFileSync(p)]));

// A file no generator writes again keeps this time stamp, which is how one that is no longer generated is found.
const EPOCH = 0;
for (const [path, sides] of stages) {
  if (!sides.includes('2') && !sides.includes('3')) continue; // both sides deleted it
  git('checkout', sides.includes('3') ? '--theirs' : '--ours', '--', path);
  utimesSync(path, EPOCH, EPOCH);
}

// regen and the command list always run: a merge can also leave a generated file clean and wrong (#4459). The surface
// baseline is a record someone accepts, so it is accepted only when it is in conflict.
const commands = [['packages/engine/regen.ts'], ['packages/engine/emit-agent-reference.ts']];
if (stages.has(SURFACE)) commands.push(['packages/engine/lint-component-surface.ts', '--accept']);
for (const args of commands) {
  console.log(`\n$ npx tsx ${args.join(' ')}`);
  if (spawnSync('npx', ['tsx', ...args], { stdio: 'inherit' }).status !== 0) {
    stop(`${args[0]} failed, so nothing was staged and the conflicts are still open. Fix what it names and run this again.`);
  }
}

const mtime = (p) => lstatSync(p, { throwIfNoEntry: false })?.mtimeMs;
const removed = conflicted.filter((p) => { const t = mtime(p); return t === undefined || t === EPOCH; });
const settled = conflicted.filter((p) => !removed.includes(p));
const moved = [...unstaged(), ...paths('ls-files', '-z', '--others', '--exclude-standard', '--', OUT)];
const alsoWritten = moved.filter((p) => generated(p));
const putBack = moved.filter((p) => !generated(p) && !edited.get(p)?.equals(readFileSync(p)));
for (const p of putBack) {
  if (edited.has(p)) writeFileSync(p, edited.get(p));
  else git('checkout-index', '-f', '--', p);
}
// regen writes a few files git must not track; an old branch may still carry one.
const ignored = settled.length ? spawnSync('git', ['check-ignore', '--no-index', '-z', '--stdin'], { input: settled.join('\0'), encoding: 'utf8' }).stdout.split('\0') : [];
const untracked = settled.filter((p) => ignored.includes(p));
const staged = settled.filter((p) => !untracked.includes(p));
if (staged.length + alsoWritten.length) git('add', '--', ...staged, ...alsoWritten);
if (removed.length + untracked.length) git('rm', '-q', '-f', '--cached', '--', ...removed, ...untracked);
for (const p of removed) rmSync(p, { force: true });

const say = (title, items) => { if (items.length) console.log(`\n${title}\n${list(items)}`); };
console.log('\n── For the PR body ──');
say('Conflicts settled by generating the file again:', staged);
say('Also generated again, because the merged sources changed it:', alsoWritten);
say('Conflicts settled by removing the file, because nothing generates it any more:', removed);
say('Conflicts settled by no longer tracking the file, because git ignores it:', untracked);
if (putBack.length) {
  say('NOT DONE. A generator also writes into these files, but a person writes them, so they were put back:', putBack);
  stop('Run `npx tsx packages/engine/regen.ts`, read the diff of those files, and `git add` them.');
}
if (!conflicted.length && !alsoWritten.length) console.log('\nNothing to add: every generated file already matched the merged sources.');
console.log('\n✓ Staged, not committed. Read `git diff --cached`, then commit the merge.');
