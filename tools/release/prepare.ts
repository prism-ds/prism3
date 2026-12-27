/**
 * PREPARE A GITHUB RELEASE of "Prism3 Studio", with both plugins attached as ZIPs (#3147, the owner's Q3147.18 A; #5982).
 * Nothing is published, tagged or pushed here: this writes files and prints the commands for the owner, who is the only
 * one who publishes.
 *
 *   npx tsx tools/release/prepare.ts                                # a release of this engine version, to download
 *   npx tsx tools/release/prepare.ts --figma-version <N>            # after publishing version N in Figma
 *   npx tsx tools/release/prepare.ts --out <dir>                    # either one, written somewhere else
 *
 * A release of the engine version is tagged `v<ENGINE_VERSION>`. `<N>` is the version number Figma gave a publish, and
 * that record is tagged `studio-r<N>`.
 *
 * WHAT IT CHECKS FIRST, and refuses on:
 *   · the checkout: clean, at the tip of `origin/main`, by the same `releaseCheck` the release build uses
 *     (`apps/plugin/git-stamp.mjs`, Q3147.16 A);
 *   · both builds: `apps/plugin/release/` and `apps/plugin/release-offline/` hold a manifest and both bundles, and every
 *     bundle's build stamp names this commit, so the zips are what the release was built from. Each was built with
 *     `PRISM3_PUBLISH=1` for a Figma publish, and without it for a download, which locks no one out (#6013);
 *   · the tag: it does not exist yet.
 *
 * WHAT IT WRITES, under `tools/release/out/<tag>/` (ignored by git) or `--out`:
 *   · `prism3-studio-<name>.zip` and `prism3-studio-offline-<name>.zip` (the engine version, or `r<N>`), each folder's three files (system `zip`);
 *   · `release-note.md`, the draft GitHub release note: how to install the ZIPs or Figma's version, the commit, ENGINE_VERSION,
 *     EXECUTOR_REVISION, the privacy note for the publish page, and the PRs merged since the last tag of its kind.
 *
 * WHAT IT PRINTS: the `git tag`, `git push` and `gh release create --draft` commands, for the owner to run, and the one that publishes the draft.
 * Once published, `.github/workflows/release-zips.yml` checks the attached ZIPs and goes red if one is missing or wrong.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENGINE_VERSION } from '../../packages/engine/version';
import { EXECUTOR_REVISION } from '../../apps/plugin/src/executor-revision';
import { behindStamp, commitStamp, PUBLISH_LINE, releaseCheck } from '../../apps/plugin/git-stamp.mjs';
import { BUILDS, FILES, releaseName, stampsIn, zipName } from './zips.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
/** The guide a release sends people to (#5982). */
const GUIDE = 'https://prism3-ds.vercel.app/docs/guides/start-here.html';
/** The privacy note for the publish page (#3147, Q3147.7 A and Q3147.17 A), as the plugin shows it. */
const PRIVACY = 'Prism3 loads Google Fonts families for previews: the family name and your IP address go to Google. When you turn on the agent link and pair a local agent, Prism3 connects to it on this computer only (localhost). Theming itself runs in the plugin; nothing else is sent.';

const git = (args: string[], timeout = 20000) => {
  const r = spawnSync('git', ['-C', REPO, ...args], { encoding: 'utf8', timeout });
  return { status: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', error: r.error };
};
const refuse = (lines: string[]): never => {
  for (const l of lines) console.error(l);
  process.exit(1);
};

const argv = process.argv.slice(2);
const at = (flag: string): string | undefined => { const i = argv.indexOf(flag); return i >= 0 ? argv[i + 1] : undefined; };
const figma = argv.includes('--figma-version');
const n = Number(at('--figma-version'));
if (figma && (!Number.isInteger(n) || n < 1)) refuse(['usage: npx tsx tools/release/prepare.ts [--figma-version <N>] [--out <dir>]', '  <N> is the version number Figma gave this publish. Leave it out for a release to download.']);
const tag = figma ? `studio-r${n}` : `v${ENGINE_VERSION}`;
const name = releaseName(tag, ENGINE_VERSION);
const outDir = resolve(at('--out') ?? join(REPO, 'tools/release/out'), tag);

// 1. The checkout: clean and current, as a release build requires.
const commit = commitStamp(git);
const check = releaseCheck(commit.field, behindStamp(git).behind, true);
if (check.refuse) refuse(check.lines.map((l) => l.replace('Release build refused', 'Release record refused')));
const sha = commit.field;
const full = git(['rev-parse', 'HEAD']).stdout.trim();

// 2. Both builds exist, whole, and were built from this commit.
for (const b of BUILDS) {
  for (const f of FILES) if (!existsSync(join(REPO, b.dir, f))) refuse([`✗ ${b.dir}/${f} is missing. Run npm run -w @prism3/plugin build:release first.`]);
  for (const f of ['main.js', 'ui.html']) {
    const stamps = stampsIn(readFileSync(join(REPO, b.dir, f), 'utf8'));
    if (!stamps.length) refuse([`✗ ${b.dir}/${f} carries no build stamp, so it cannot be tied to a commit.`]);
    const other = stamps.find((s) => s !== sha);
    if (other) refuse([`✗ ${b.dir}/${f} was built from ${other}, and this checkout is ${sha}. Rebuild with npm run -w @prism3/plugin build:release.`]);
  }
  // #6013: a published build without the mark locks no older version out. DRAFT wording.
  const marked = readFileSync(join(REPO, b.dir, 'main.js'), 'utf8').startsWith(PUBLISH_LINE);
  if (!figma && marked) refuse([`✗ ${b.dir}/main.js was built with PRISM3_PUBLISH=1, for publishing in Figma. A file it writes refuses everyone on another version. Rebuild with npm run -w @prism3/plugin build:release.`]);
  if (figma && !marked) refuse([`✗ ${b.dir}/main.js was not built to be published. Rebuild with PRISM3_PUBLISH=1 npm run -w @prism3/plugin build:release, then publish that build.`]);
}

// 3. The tag is new.
if (git(['rev-parse', '-q', '--verify', `refs/tags/${tag}`]).status === 0) refuse([`✗ The tag ${tag} exists already. ${figma ? 'Each publish gets its own Figma version number.' : 'To add ZIPs to that release, see tools/release/README.md, "Add the ZIPs to a release".'}`]);

// The PRs merged since the last record: first-parent subjects on main, each ending in its (#N).
const order = (t: string): number => t.replace(/^\D+/, '').split('.').reduce((sum, part) => sum * 10000 + Number(part), 0);
const previous = git(['tag', '-l']).stdout.split('\n').map((t) => t.trim()).filter((t) => (figma ? /^studio-r\d+$/ : /^v\d+\.\d+\.\d+$/).test(t))
  .sort((a, b) => order(a) - order(b)).pop() ?? null;
const log = previous ? git(['log', '--first-parent', '--format=%s', `${previous}..HEAD`]).stdout.split('\n').filter(Boolean) : [];

// 4. Write the record.
const zip = spawnSync('zip', ['-v'], { encoding: 'utf8' });
if (zip.status !== 0) refuse(['✗ The zip command is not available, so the builds cannot be archived.']);
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const zips: string[] = [];
for (const b of BUILDS) {
  const file = join(outDir, zipName(b, name));
  // -X: no extra file attributes, -j: the three files at the archive's root, as Figma imports them.
  const r = spawnSync('zip', ['-X', '-j', '-q', file, ...FILES.map((f) => join(REPO, b.dir, f))], { encoding: 'utf8' });
  if (r.status !== 0) refuse([`✗ zip failed for ${b.dir}: ${r.stderr.trim()}`]);
  zips.push(file);
}
const note = [
  `# Prism3 Studio ${name}`,
  '',
  ...(figma ? [`Figma version ${n} of "Prism3 Studio" and "Prism3 Studio Offline", published to the organization.`] : [
    `To use Prism3 in Figma, download one of these under **Assets**, unzip it, and follow [Start here](${GUIDE}):`,
    '',
    `- \`${zipName(BUILDS[0], name)}\`: ${BUILDS[0].label}, which loads a brand's fonts from Google Fonts for the preview.`,
    `- \`${zipName(BUILDS[1], name)}\`: ${BUILDS[1].label}, which makes no network calls.`,
    '',
    '"Source code" is the repository, not the plugin.',
  ]),
  '',
  `- Commit: ${full} (build stamp ${sha})`,
  `- ENGINE_VERSION: ${ENGINE_VERSION}`,
  `- EXECUTOR_REVISION: ${EXECUTOR_REVISION} (Update file redraws sets built under an earlier revision)`,
  `- Builds: ${BUILDS.map((b, i) => `${b.label}, ${relative(outDir, zips[i])}`).join('; ')}`,
  '',
  figma ? '## Privacy note (for the publish page)' : '## Privacy note',
  '',
  PRIVACY,
  '',
  `## Merged since ${previous ?? 'the first release'}`,
  '',
  ...(previous ? (log.length ? log.map((s) => `- ${s}`) : ['- Nothing merged since the last release.']) : ['- This is the first release record, so there is no earlier tag to compare with.']),
  '',
  ...(!figma ? [] : ['## Rollback', '',
  `Check out this record's tag, run PRISM3_ROLLBACK=1 npm run -w @prism3/plugin build:release, and publish that build as a new version, with a note that says "rollback to r${n}". Don't publish the zip as it is: it would refuse every file a later release wrote.`, '']),
].join('\n');
const notePath = join(outDir, 'release-note.md');
writeFileSync(notePath, note);

// 5. The commands, for the owner. None of them is run here.
/** A path as the owner types it: relative to the repository when it is inside it, absolute when not. */
const show = (p: string) => { const r = relative(REPO, p); return r && !r.startsWith('..') ? r : p; };
const q = (p: string) => (/\s/.test(show(p)) ? `"${show(p)}"` : show(p));
console.log(`✓ Release record for ${tag} written to ${show(outDir)}`);
for (const f of [...zips, notePath]) console.log(`  ${show(f)}`);
console.log('\nNothing has been tagged, pushed or published. To record the release, run:\n');
console.log(`  git tag -a ${tag} ${full} -m "Prism3 Studio ${name}"`);
console.log(`  git push origin ${tag}`);
console.log(`  gh release create ${tag} --draft --title "Prism3 Studio ${name}" --notes-file ${q(notePath)} ${zips.map((z) => q(z)).join(' ')}`);
console.log('\nThat makes a draft. Read it on GitHub, see both ZIPs under Assets, then publish it:\n');
// The guide sends people to the latest release, which GitHub makes of each one published. A Figma publish's ZIPs carry the
// publish mark (#6013), so they must never be the ones it hands out.
console.log(`  gh release edit ${tag} --draft=false${figma ? ' --latest=false' : ''}`);
console.log('\nPublishing starts the "release zips" check (Actions), which goes red if a ZIP is missing or from another commit.');
