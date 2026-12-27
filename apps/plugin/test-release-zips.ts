/**
 * THE CHECK THAT A GITHUB RELEASE HAS THE PLUGIN ZIPS (#5982) — `tools/release/zips.mjs` and the workflow that runs it.
 *
 *   npx tsx apps/plugin/test-release-zips.ts
 *
 * The script runs as the workflow runs it, `node tools/release/zips.mjs`, with a stand-in `gh` first on `PATH` that answers
 * from files. The ZIPs are real ones, made here by the system `zip`. Nothing reaches GitHub.
 *
 * INDEPENDENCE (docs/34): the file names, the stamps, the plugins' names and the error lines are typed here, never read from
 * `zips.mjs`. The publish mark is typed too, and held to the one the build writes.
 *
 * MUTATIONS, each failing by name: the `isn't attached` line dropped from `zips.mjs` → "missing/one" and "missing/both";
 * its stamp check dropped → "stamp/another-commit"; its exit code fixed at 0 → every case that must be red; `contents: read`
 * raised to `write` in the workflow → "workflow/permissions"; `persist-credentials: true` → "workflow/the checkout leaves no
 * credentials behind"; `--latest=false` dropped from `prepare.ts` → "prepare/a Figma publish never becomes GitHub's latest
 * release"; the line breaks printed as they are → "plugin/a name with line breaks stays one line".
 */
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLISH_LINE } from './git-stamp.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
let passed = 0, failed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  if (cond) passed++; else failed++;
  console.log(`  ${cond ? '✓' : '✗'} ${label}${cond ? '' : `\n      ${detail}`}`);
};

const SHA = '1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d';
const STAMP = (field = '1a2b3c4d') => `2026-12-27T10:00:00Z tree-0a1b2c3d ${field}`;
const MARK = '/* prism3: built to be published */';
const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-release-zips-test-'));

type Files = Record<string, string>;
const plugin = (name: string, field?: string): Files => ({ 'manifest.json': JSON.stringify({ name }), 'main.js': `var b="${STAMP(field)}";`, 'ui.html': `<script>var b="${STAMP(field)}"</script>` });
const STUDIO = plugin('Prism3 Studio'), OFFLINE = plugin('Prism3 Studio Offline');
const marked = (f: Files): Files => ({ ...f, 'main.js': `${MARK}\n${f['main.js']}` });
type Asset = [name: string, files: Files | string, state?: string];
const BOTH: Asset[] = [['prism3-studio-9.8.7.zip', STUDIO], ['prism3-studio-offline-9.8.7.zip', OFFLINE]];

let n = 0;
/** Run the check on a release `tag` holding `assets`; GitHub is a folder of answers, one file per path. */
const check = (assets: Asset[] | null, tag = 'v9.8.7', env: Record<string, string> = {}): { status: number | null; out: string } => {
  const at = join(dir, `case-${++n}`);
  const answer = (path: string, body: string | Buffer): void => { const f = join(at, 'api', path); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, body); };
  answer(`repos/o/r/commits/tags/${tag}`, JSON.stringify({ sha: SHA }));
  answer(`repos/o/r/contents/packages/engine/version.ts?ref=${SHA}`, "export const ENGINE_VERSION = '9.8.7';\n");
  if (assets) answer(`repos/o/r/releases/tags/${tag}`, JSON.stringify({ assets: assets.map(([name, , state = 'uploaded'], id) => ({ id, name, state })) }));
  assets?.forEach(([, files], id) => {
    if (typeof files === 'string') { answer(`repos/o/r/releases/assets/${id}`, files); return; }
    const from = join(at, `files-${id}`);
    for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(from, f)), { recursive: true }); writeFileSync(join(from, f), text); }
    const z = spawnSync('zip', ['-X', '-q', '-r', '-D', 'a.zip', ...Object.keys(files)], { cwd: from, encoding: 'utf8' });
    if (z.status !== 0) throw new Error(`zip can't run, so this test can't: ${z.stderr || z.error?.message}`);
    answer(`repos/o/r/releases/assets/${id}`, readFileSync(join(from, 'a.zip')));
  });
  writeFileSync(join(at, 'gh'), `#!/bin/bash\n[ "$1" = api ] && [ -f "${at}/api/$2" ] && exec cat "${at}/api/$2"\necho "HTTP 404: $2" >&2; exit 1\n`, { mode: 0o755 });
  const r = spawnSync('node', ['tools/release/zips.mjs'], { cwd: REPO, encoding: 'utf8', env: { PATH: `${at}:${process.env.PATH}`, GITHUB_REPOSITORY: 'o/r', TAG: tag, ...env } });
  return { status: r.status, out: `${r.stdout}${r.stderr}` };
};
/** Red, with exactly these problems, each as a GitHub error line. */
const red = (label: string, r: { status: number | null; out: string }, ...says: string[]): void => {
  const errors = r.out.split('\n').filter((l) => l.startsWith('::error')).map((l) => l.replace(/^::error title=[^:]*::/, ''));
  ok(r.status === 1 && JSON.stringify(errors) === JSON.stringify(says), label, `exit ${r.status}, wanted 1 and ${JSON.stringify(says)}\n      ${r.out.trim()}`);
};
const green = (label: string, r: { status: number | null; out: string }): void => ok(r.status === 0 && !r.out.includes('::error') && r.out.includes('both plugin ZIPs are attached'), label, `exit ${r.status}\n      ${r.out.trim()}`);

console.log('The plugin ZIPs on a GitHub release (#5982)');
try {
  green('good/both attached, from this commit', check(BOTH));
  green('good/another file beside them is left alone', check([...BOTH, ['checksums.txt', 'x']]));
  green('good/a tag with no version in it', check(BOTH, 'december'));
  green("good/a Figma publish's record, marked and named r3", check([['prism3-studio-r3.zip', marked(STUDIO)], ['prism3-studio-offline-r3.zip', marked(OFFLINE)]], 'studio-r3'));

  red('missing/both', check([]), "prism3-studio-9.8.7.zip isn't attached", "prism3-studio-offline-9.8.7.zip isn't attached");
  red('missing/one', check([BOTH[0]]), "prism3-studio-offline-9.8.7.zip isn't attached");
  red("upload/one that didn't finish", check([BOTH[0], ['prism3-studio-offline-9.8.7.zip', OFFLINE, 'starter']]), "prism3-studio-offline-9.8.7.zip didn't finish uploading");
  red("version/ZIPs named for another version", check([['prism3-studio-9.8.6.zip', STUDIO], BOTH[1]]),
    "prism3-studio-9.8.6.zip isn't one of this release's files (prism3-studio-9.8.7.zip and prism3-studio-offline-9.8.7.zip)", "prism3-studio-9.8.7.zip isn't attached");
  red('version/a tag that names another version', check(BOTH, 'v9.9.0'), 'the tag says 9.9.0, and its source is 9.8.7');
  red('stamp/another-commit', check([['prism3-studio-9.8.7.zip', plugin('Prism3 Studio', 'deadbeef')], BOTH[1]]),
    'main.js in prism3-studio-9.8.7.zip was built from deadbeef, and the release is 1a2b3c4d', 'ui.html in prism3-studio-9.8.7.zip was built from deadbeef, and the release is 1a2b3c4d');
  red('stamp/changes not committed', check([['prism3-studio-9.8.7.zip', { ...STUDIO, 'ui.html': STAMP('1a2b3c4d-dirty') }], BOTH[1]]), 'ui.html in prism3-studio-9.8.7.zip was built from 1a2b3c4d-dirty, and the release is 1a2b3c4d');
  red('stamp/none', check([['prism3-studio-9.8.7.zip', { ...STUDIO, 'main.js': 'x' }], BOTH[1]]), 'main.js in prism3-studio-9.8.7.zip carries no build stamp, so nothing says which commit it is from');
  red('plugin/the two swapped', check([['prism3-studio-9.8.7.zip', OFFLINE], ['prism3-studio-offline-9.8.7.zip', STUDIO]]),
    'prism3-studio-9.8.7.zip holds the plugin "Prism3 Studio Offline", not "Prism3 Studio"', 'prism3-studio-offline-9.8.7.zip holds the plugin "Prism3 Studio", not "Prism3 Studio Offline"');
  red('plugin/a name with line breaks stays one line, so it starts no workflow command', check([['prism3-studio-9.8.7.zip', { ...STUDIO, 'manifest.json': JSON.stringify({ name: 'x\r\n::warning::injected' }) }], BOTH[1]]),
    'prism3-studio-9.8.7.zip holds the plugin "x ::warning::injected", not "Prism3 Studio"');
  red('files/in a folder, where the guide looks for them at the top', check([['prism3-studio-9.8.7.zip', Object.fromEntries(Object.entries(STUDIO).map(([f, t]) => [`release/${f}`, t]))], BOTH[1]]),
    'prism3-studio-9.8.7.zip holds release/main.js, release/manifest.json, release/ui.html, not main.js, manifest.json, ui.html');
  red('files/not a ZIP', check([['prism3-studio-9.8.7.zip', 'not a zip'], BOTH[1]]), "prism3-studio-9.8.7.zip doesn't open as a ZIP");
  red('mark/a download built to be published', check([['prism3-studio-9.8.7.zip', marked(STUDIO)], BOTH[1]]), 'prism3-studio-9.8.7.zip was built with PRISM3_PUBLISH=1, so a file it writes would refuse everyone on another version');
  red("mark/a publish's record without it", check([['prism3-studio-r3.zip', STUDIO], ['prism3-studio-offline-r3.zip', marked(OFFLINE)]], 'studio-r3'), "prism3-studio-r3.zip isn't the build published in Figma: it has no publish mark");
  red('github/no such release', check(null), "GitHub didn't answer for releases/tags/v9.8.7: HTTP 404: repos/o/r/releases/tags/v9.8.7");
  red('github/no tag given', check(BOTH, 'v9.8.7', { TAG: '' }), 'TAG and GITHUB_REPOSITORY must both be set');
  ok(PUBLISH_LINE === MARK, 'mark/the mark typed here is the one the build writes', PUBLISH_LINE);

  // THE COMMANDS `prepare.ts` PRINTS. It runs for real, in a small repository of its own: the files it reads, copied, two
  // stand-in builds stamped with the commit, and an `origin` beside it. Nothing here reaches GitHub.
  const own = join(dir, 'repo'), origin = join(dir, 'origin.git');
  const git = (...args: string[]): string => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { cwd: own, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args[0]} failed, so this test can't run: ${r.stderr}`);
    return r.stdout.trim();
  };
  for (const f of ['tools/release/prepare.ts', 'tools/release/zips.mjs', 'apps/plugin/git-stamp.mjs', 'apps/plugin/src/executor-revision.ts', 'packages/engine/version.ts']) cpSync(join(REPO, f), join(own, f));
  writeFileSync(join(own, 'package.json'), '{"type":"module"}');
  writeFileSync(join(own, '.gitignore'), 'apps/plugin/release*/\ntools/release/out/\n');
  git('init', '-q', '-b', 'main'); git('add', '-A'); git('commit', '-q', '-m', 'x');
  git('init', '-q', '--bare', origin); git('remote', 'add', 'origin', origin); git('push', '-q', 'origin', 'main');
  const at = git('rev-parse', '--short=8', 'HEAD');
  /** What `prepare.ts` prints as commands, from two builds with or without the publish mark. */
  const printed = (withMark: boolean, ...args: string[]): string[] => {
    for (const [folder, name] of [['release', 'Prism3 Studio'], ['release-offline', 'Prism3 Studio Offline']]) {
      mkdirSync(join(own, 'apps/plugin', folder), { recursive: true });
      for (const [f, text] of Object.entries(withMark ? marked(plugin(name, at)) : plugin(name, at))) writeFileSync(join(own, 'apps/plugin', folder, f), text);
    }
    const r = spawnSync('node', [join(REPO, 'node_modules/tsx/dist/cli.mjs'), 'tools/release/prepare.ts', ...args], { cwd: own, encoding: 'utf8' });
    if (r.status !== 0) return [`exit ${r.status}: ${r.stderr.trim()}`];
    return r.stdout.split('\n').filter((l) => /^ {2}(git|gh) /.test(l)).map((l) => l.trim());
  };
  const published = (lines: string[]): string => lines.filter((l) => l.includes('--draft=false')).join(' · ');
  const publish = printed(true, '--figma-version', '3'), download = printed(false);
  ok(published(publish) === 'gh release edit studio-r3 --draft=false --latest=false', "prepare/a Figma publish never becomes GitHub's latest release, where the guide sends people", publish.join('\n      '));
  ok(/^gh release edit v\d+\.\d+\.\d+ --draft=false$/.test(published(download)), 'prepare/a release to download does', download.join('\n      '));
  ok([publish, download].every((l) => l.length === 4 && /^gh release create \S+ --draft .*prism3-studio-\S+\.zip \S*prism3-studio-offline-\S+\.zip$/.test(l[2])), 'prepare/each is made as a draft, with both ZIPs in the same command', [...publish, ...download].join('\n      '));

  // The workflow, its comments and blank lines aside: each part is held to the text typed here, so nothing can be added.
  const code = readFileSync(join(REPO, '.github/workflows/release-zips.yml'), 'utf8').split('\n').filter((l) => l.trim() && !/^\s*#/.test(l)).map((l) => l.replace(/\s+#.*$/, ''));
  /** A top-level key's own lines, with the key. */
  const part = (key: string): string => { const at = code.indexOf(`${key}:`); const end = code.findIndex((l, i) => i > at && /^\S/.test(l)); return at < 0 ? '' : code.slice(at, end < 0 ? undefined : end).join('\n'); };
  const all = code.join('\n');
  ok(part('permissions') === 'permissions:\n  contents: read' && all.split('permissions:').length === 2, 'workflow/permissions: contents: read, and no job asks for more', part('permissions'));
  ok(!/\bsecrets\b/.test(all), 'workflow/no secret');
  const uses = [...all.matchAll(/\buses:\s*(\S+)/g)].map((m) => m[1]);
  ok(uses.length === 2 && uses.every((u) => /^actions\/(checkout|setup-node)@[0-9a-f]{40}$/.test(u)), "workflow/only GitHub's own actions, each pinned", uses.join(', '));
  ok(/uses: actions\/checkout@[0-9a-f]{40}\n {8}with:\n {10}persist-credentials: false\n/.test(all), 'workflow/the checkout leaves no credentials behind', all);
  ok(part('on') === 'on:\n  release:\n    types: [published]\n  workflow_dispatch:\n    inputs:\n      tag:\n        description: The release\'s tag\n        required: true\n        type: string', 'workflow/starts when a release is published, and by hand', part('on'));
  const runs = [...all.matchAll(/\brun:\s*(.*)$/gm)].map((m) => m[1]);
  ok(runs.join() === 'node tools/release/zips.mjs' && !/^\s*(- )?(if|continue-on-error):/m.test(all), "workflow/runs the check, always, and its result is the run's", runs.join(' · '));
} finally { rmSync(dir, { recursive: true, force: true }); }

console.log(`\n${passed}/${passed + failed} passed`);
process.exit(failed ? 1 : 0);
