/**
 * THE PLUGIN ZIPS ON A GITHUB RELEASE (#5982, owner decision 2026-12-27: each release has them attached).
 *
 *   TAG=<tag> GITHUB_REPOSITORY=<owner/name> node tools/release/zips.mjs     # .github/workflows/release-zips.yml runs it
 *
 * It reads a published release and exits 1, naming each problem, unless both ZIPs are there and are that release's:
 *   · the two files `zipName` names, under the version the tag's own source holds, and no other plugin ZIP;
 *   · in each, `manifest.json`, `main.js` and `ui.html` at the top, and nothing else, as Figma imports them;
 *   · the right plugin in the right file, by the manifest's name;
 *   · a build stamp in both bundles that names the tag's commit, clean: the ZIP is what the release was built from;
 *   · the publish mark (#6013) only on a record of a Figma publish, `studio-r<N>`.
 *
 * IT ONLY READS. The person making the release attaches the ZIPs, with the command `prepare.ts` prints, so no workflow
 * here can write to a release. `prepare.ts` takes the names and the stamp's shape from this file. Its test is
 * `apps/plugin/test-release-zips.ts`.
 *
 * WORDING IS DRAFT for the owner: the file names, the tag `v<version>` and every printed line.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISH_LINE } from '../../apps/plugin/git-stamp.mjs';

export const BUILDS = [
  { dir: 'apps/plugin/release', zip: 'prism3-studio', label: 'Prism3 Studio' },
  { dir: 'apps/plugin/release-offline', zip: 'prism3-studio-offline', label: 'Prism3 Studio Offline' },
];
export const FILES = ['manifest.json', 'main.js', 'ui.html'];
/** A build stamp as `build.mjs` writes it (#836, #3239): `<ISO seconds> tree-<8 hex> <commit field>`. */
const STAMP = /\b\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ tree-[0-9a-f]{8} ([0-9a-f]{7,40}(?:-dirty)?|git-unavailable)\b/g;
/** The commit field of every build stamp in a bundle. */
export const stampsIn = (text) => [...text.matchAll(STAMP)].map((m) => m[1]);
/** `r<N>` for the record of a Figma publish, and the engine version for every other release. */
export const releaseName = (tag, version) => /^studio-(r\d+)$/.exec(tag)?.[1] ?? version;
export const zipName = (build, name) => `${build.zip}-${name}.zip`;

const run = (cmd, args) => spawnSync(cmd, args, { maxBuffer: 256 * 1024 * 1024 });

/** What is wrong with one downloaded ZIP. */
const zipProblems = (path, name, build, sha, marked) => {
  const list = run('unzip', ['-Z1', path]);
  if (list.status !== 0) return [`${name} doesn't open as a ZIP`];
  const held = list.stdout.toString().split('\n').filter(Boolean).sort().join(', ');
  const want = [...FILES].sort().join(', ');
  if (held !== want) return [`${name} holds ${held || 'nothing'}, not ${want}`];
  const read = (f) => run('unzip', ['-p', path, f]).stdout.toString();
  const problems = [];
  let plugin;
  try { plugin = JSON.parse(read('manifest.json')).name; } catch { /* named below */ }
  if (plugin !== build.label) problems.push(`${name} holds the plugin "${plugin ?? 'unreadable'}", not "${build.label}"`);
  for (const f of ['main.js', 'ui.html']) {
    const stamps = [...new Set(stampsIn(read(f)))];
    if (!stamps.length) problems.push(`${f} in ${name} carries no build stamp, so nothing says which commit it is from`);
    for (const s of stamps) if (!sha.startsWith(s)) problems.push(`${f} in ${name} was built from ${s}, and the release is ${sha.slice(0, 8)}`);
  }
  if (read('main.js').startsWith(PUBLISH_LINE) !== marked) problems.push(marked
    ? `${name} isn't the build published in Figma: it has no publish mark`
    : `${name} was built with PRISM3_PUBLISH=1, so a file it writes would refuse everyone on another version`);
  return problems;
};

/** Every problem with the release `tag` of `repo`. Throws when GitHub can't be read. */
export const releaseProblems = (repo, tag) => {
  const gh = (path, ...more) => {
    const r = run('gh', ['api', `repos/${repo}/${path}`, ...more]);
    if (r.status !== 0) throw new Error(`GitHub didn't answer for ${path}: ${`${r.stderr ?? ''}`.trim() || r.error?.message || `exit ${r.status}`}`);
    return r.stdout;
  };
  const raw = ['-H', 'accept: application/vnd.github.raw+json'];
  const sha = JSON.parse(gh(`commits/tags/${encodeURIComponent(tag)}`)).sha;
  const version = /export const ENGINE_VERSION = '([^']+)'/.exec(gh(`contents/packages/engine/version.ts?ref=${sha}`, ...raw).toString())?.[1];
  if (!version) throw new Error(`packages/engine/version.ts at ${tag} names no ENGINE_VERSION`);
  const problems = [];
  const inTag = /\d+\.\d+\.\d+/.exec(tag)?.[0];
  if (inTag && inTag !== version) problems.push(`the tag says ${inTag}, and its source is ${version}`);

  const name = releaseName(tag, version);
  const { assets } = JSON.parse(gh(`releases/tags/${encodeURIComponent(tag)}`));
  const names = BUILDS.map((b) => zipName(b, name));
  for (const a of assets) if (/^prism3-studio.*\.zip$/.test(a.name) && !names.includes(a.name)) problems.push(`${a.name} isn't one of this release's files (${names.join(' and ')})`);
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-release-zips-'));
  try {
    BUILDS.forEach((b, i) => {
      const asset = assets.find((a) => a.name === names[i]);
      if (!asset) { problems.push(`${names[i]} isn't attached`); return; }
      if (asset.state !== 'uploaded') { problems.push(`${names[i]} didn't finish uploading`); return; }
      const path = join(dir, names[i]);
      writeFileSync(path, gh(`releases/assets/${asset.id}`, '-H', 'accept: application/octet-stream'));
      problems.push(...zipProblems(path, names[i], b, sha, name !== version));
    });
  } finally { rmSync(dir, { recursive: true, force: true }); }
  return problems;
};

if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) {
  const { TAG: tag = '', GITHUB_REPOSITORY: repo = '' } = process.env;
  let problems;
  if (!tag || !repo) problems = ['TAG and GITHUB_REPOSITORY must both be set'];
  else try { problems = releaseProblems(repo, tag); } catch (e) { problems = [e.message]; }
  // One line each: a problem can quote what is inside a ZIP, and a line break there would start a workflow command of its own.
  for (const p of problems) console.log(`::error title=The plugin ZIPs on ${tag || 'this release'}::${p}`.replace(/[\r\n]+/g, ' '));
  if (problems.length) console.log('To put this right: tools/release/README.md, "Add the ZIPs to a release". Then run this check again: Actions, release zips, Run workflow.');
  else console.log(`✓ ${tag}: both plugin ZIPs are attached and were built from its commit.`);
  process.exitCode = problems.length ? 1 : 0;
}
