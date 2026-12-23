/**
 * THE COMMIT A PLUGIN BUILD CAME FROM (#3239, owner decision Q-SI1 A).
 *
 * On 2026-10-31 the owner rebuilt the plugin after #3214 merged, and the rebuilt plugin still had the bug. A
 * license prompt from the host's developer tools had silently blocked `git pull`, so the checkout was stale.
 * The build stamp (`tree-<8 hex>`, `build.mjs`) hashes the folder path, so it read the same on every build
 * and could not show that. So every build also stamps the short commit and whether the tree is dirty, warns
 * when the checkout is behind `origin/main`, and says so plainly when `git` cannot run at all.
 *
 * WHY A COMMIT NOW, when #836 chose the tree over a commit: #836's argument still holds (two worktrees on one
 * commit are a normal state, so a commit cannot say which tree Figma loaded). The commit is ADDED, not
 * swapped in: the tree says which checkout, the commit says how current that checkout is. #836 never
 * weighed the second question, and it is the one 2026-10-31 asked.
 *
 * Every git call goes through `run`, so the test (`test-git-stamp.ts`) stubs git and depends on nothing
 * about the machine it runs on. `run(args)` returns `{ status, stdout, stderr }`, with `status` null and
 * `error` set when the process could not start.
 *
 * WORDING IS DRAFT for the owner (#3239): the stamp's `git-unavailable` field and every printed line.
 */

/** The field that stands in for a commit when git cannot answer. A literal, so the test can name it. */
export const NO_GIT = 'git-unavailable';

/** The first non-empty line of git's own complaint, so the warning carries what git said. */
const firstLine = (r) => `${r.stderr ?? ''}\n${r.stdout ?? ''}`.split('\n').map((l) => l.trim()).find(Boolean)
  ?? (r.error ? String(r.error.message ?? r.error) : `exit ${r.status}`);

/**
 * The commit field: `<short sha>`, `<short sha>-dirty`, or `NO_GIT`, plus the lines to print. `dirty` counts
 * untracked files too, because an untracked source file can be in the bundle.
 */
export const commitStamp = (run) => {
  const head = run(['rev-parse', '--short=8', 'HEAD']);
  const sha = head.status === 0 ? head.stdout.trim() : '';
  if (!/^[0-9a-f]{7,40}$/.test(sha)) {
    return {
      field: NO_GIT,
      warnings: [
        `⚠ git did not run, so this build cannot say which commit it came from: ${firstLine(head)}`,
        '  The plugin will show "git-unavailable" in place of a commit. Fix git, then pull and rebuild.',
      ],
    };
  }
  const status = run(['status', '--porcelain']);
  if (status.status !== 0) {
    return {
      field: NO_GIT,
      warnings: [
        `⚠ git found commit ${sha} but could not read the working tree: ${firstLine(status)}`,
        '  The plugin will show "git-unavailable" in place of a commit. Fix git, then rebuild.',
      ],
    };
  }
  return { field: status.stdout.trim() ? `${sha}-dirty` : sha, warnings: [] };
};

/**
 * Whether the checkout is behind `origin/main`. Never fails the build: a fetch that cannot run (offline, no
 * remote) is one plain note, and a checkout that is current prints nothing.
 */
export const behindStamp = (run) => {
  const fetched = run(['fetch', '--quiet', 'origin', 'main']);
  if (fetched.status !== 0) {
    return { behind: null, warnings: [`  Could not fetch origin/main, so this build cannot say whether the checkout is behind: ${firstLine(fetched)}`] };
  }
  const count = run(['rev-list', '--count', 'HEAD..origin/main']);
  const n = count.status === 0 ? Number(count.stdout.trim()) : NaN;
  if (!Number.isInteger(n)) {
    return { behind: null, warnings: [`  Could not count commits against origin/main: ${firstLine(count)}`] };
  }
  if (n === 0) return { behind: 0, warnings: [] };
  return {
    behind: n,
    warnings: [`⚠ This checkout is ${n} commit${n === 1 ? '' : 's'} behind origin/main. Pull, then rebuild, to get the latest fixes.`],
  };
};

/**
 * THE BEHIND CHECK, AS THE BUILD RUNS IT (#3261): `behindStamp`, except where it cannot help.
 *
 *   · The stamp's commit field is `NO_GIT`: git could not run, and the warning pair already said so. A fetch fails for
 *     the same reason, so it would only add a second note, and where git hangs it would add the fetch's 20 s timeout.
 *   · `--watch`: a watcher is a working loop, and the fetch would block it for up to 20 s after `watching …`. Only a
 *     build that runs once and exits fetches.
 *
 * `buildId` is the stamp the build wrote (`composeBuildId`); its last field is the commit field.
 */
export const behindCheck = (buildId, { watch = false } = {}, run) => {
  if (watch || String(buildId).split(' ').pop() === NO_GIT) return { behind: null, warnings: [] };
  return behindStamp(run);
};

/**
 * The whole stamp, `<ISO seconds> <tree token> <commit field>`, as `build.mjs` writes it into both bundles. Here
 * rather than inline in `build.mjs` so the test drives the real composition with a stubbed git, and a stamp that
 * drops the commit fails `stamp/commit` by name. `warn` receives each line the build prints.
 */
export const composeBuildId = (builtAt, treeToken, run, warn = console.warn) => {
  const commit = commitStamp(run);
  for (const w of commit.warnings) warn(w);
  return `${builtAt} ${treeToken} ${commit.field}`;
};

/**
 * WHEN THE SOURCE IS FROM (#6013), in seconds: the last commit that touched what Prism3 writes with. The plugin stamps it
 * on what it writes, and an older build doesn't write over a newer one's (`src/build-stamp.ts`). It is the commit's time,
 * not the build's: an old checkout rebuilt today is still old. Null when git can't say, and then nothing is stamped or
 * compared. The same goes for the last commit a shallow clone holds: git says it touched every file, so its time says
 * nothing, and a full clone of the same commit would read an earlier one. Commits that touch only tests, change notes or docs don't move it, so they don't lock anyone out.
 *
 * A ROLLBACK (`rollback`) is old source meant to replace newer source, so it takes the build's own time.
 */
const WRITES_WITH = ['apps/plugin/src', 'apps/studio/src', 'packages/engine', ':(exclude)packages/engine/changes', ':(exclude)packages/engine/test-arms', ':(exclude)packages/engine/test.ts'];
export const sourceTime = (run, { rollback = false, now = Date.now() } = {}) => {
  if (rollback) return Math.floor(now / 1000);
  const r = run(['log', '-1', '--format=%ct %p', '--', ...WRITES_WITH]);
  const [time, parent] = r.status === 0 ? r.stdout.trim().split(' ') : [];
  if (time && !parent && run(['rev-parse', '--is-shallow-repository']).stdout.trim() !== 'false') return null;
  const at = time ? Number(time) : NaN;
  return Number.isInteger(at) && at > 0 ? at : null;
};

/**
 * WHETHER A RELEASE BUILD IS THE ONE BEING PUBLISHED (#6013, owner decision 2026-12-23: only published releases lock older
 * versions out). `--release` can't say so: its folders are also shared and imported without being published. So the
 * publish steps ask for it by name, `PRISM3_PUBLISH=1` (a rollback, `PRISM3_ROLLBACK=1`, is a publish too), and it is
 * given only to a build `releaseCheck` finds nothing wrong with, from a commit that is on `origin/main`. Never under `CI`,
 * which publishes nothing. `asked` and not `marked` means the build must stop, rather than publish without its lock.
 */
export const publishMark = (run, { publish, ci, problems }) => {
  const asked = publish && !ci;
  return { asked, marked: asked && problems.length === 0 && run(['merge-base', '--is-ancestor', 'HEAD', 'origin/main']).status === 0 };
};
/** The first line of a main bundle built to be published, which `tools/release/prepare.ts` looks for. */
export const PUBLISH_LINE = '/* prism3: built to be published */';

/**
 * A RELEASE IS BUILT ONLY FROM A CLEAN, CURRENT COMMIT (#3147, the owner's Q3147.16 A). A dev build keeps #3239's
 * warnings; `--release` refuses to build when the commit field is `-dirty` or `NO_GIT`, or when the checkout is behind
 * `origin/main`, or when it cannot tell whether it is behind (`behind` null: no fetch, no count). A warning in a
 * terminal is easy to miss when publishing to an org, and on 2026-10-31 a stale checkout shipped a fixed bug back.
 *
 * `strict` is false only under `CI` (GitHub Actions sets it, and `verify.ts` sets it for every gate). There the release
 * build is a gate, never published, and `main` moving under a running check would turn it red for nothing; so it warns
 * with the same reasons and builds. The owner's own `npm run -w @prism3/plugin build:release` runs without `CI`, so a
 * build made for publishing is always held to this.
 *
 * Returns the problems, the lines to print, and whether to stop before writing anything.
 */
export const releaseCheck = (commitField, behind, strict) => {
  const problems = [];
  if (commitField === NO_GIT) problems.push('git could not say which commit this is');
  else if (commitField.endsWith('-dirty')) problems.push(`the working tree has changes not committed (${commitField})`);
  if (behind === null) problems.push('it cannot tell whether the checkout is behind origin/main');
  else if (behind > 0) problems.push(`the checkout is ${behind} commit${behind === 1 ? '' : 's'} behind origin/main`);
  if (!problems.length) return { problems, refuse: false, lines: [] };
  if (!strict) {
    return { problems, refuse: false, lines: [`⚠ This release build is not one to publish (CI, so it builds anyway): ${problems.join('; ')}.`] };
  }
  return {
    problems,
    refuse: true,
    lines: [
      `✗ Release build refused: ${problems.join('; ')}.`,
      '  A release is built only from a clean checkout at the tip of origin/main. Commit or stash, pull, then rebuild.',
    ],
  };
};
