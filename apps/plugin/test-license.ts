/**
 * WHOSE WORK IS WHOSE (#6048, owner decision 2026-12-27: all rights reserved, said plainly).
 *
 *   npx tsx apps/plugin/test-license.ts
 *
 * `LICENSE` covers Prism3's own work, and `NOTICE.md` lists what came from others. Either one goes wrong quietly: a new
 * package with no `license` field, or a font, an icon set or an npm package added with nobody saying whose it is, which
 * leaves the repository claiming it. This reads the tracked files and holds the two documents to them.
 *
 * INDEPENDENCE (docs/34): the packages, the license files and the imports are read from the tree. The words they must carry
 * are typed here, and `NOTICE.md` is written by a person.
 *
 * MUTATIONS, each failing by name: a `license` field dropped, or changed to MIT → "package/<path>"; the Tabler row dropped
 * from NOTICE.md → "notice/apps/studio/src/shell/icons/LICENSE-Tabler.txt"; the jszip row dropped → "bundled/jszip"; "All
 * rights reserved" dropped from LICENSE → "license/says so"; an npm import added to `packages/engine/color.ts` → "bundled/" and
 * the package's name; the row for the v6 design page's fonts and icons dropped → "font/" and that page's path.
 *
 * That the built Studio and plugin carry the font and Tabler notices is the build's own check (`[license]`,
 * `apps/studio/chrome/esbuild-plugin.mjs`). Whether an owner's terms are met is for a person: this can't read them.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (f: string): string => readFileSync(join(REPO, f), 'utf8');
let passed = 0, failed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  if (cond) passed++; else failed++;
  console.log(`  ${cond ? '✓' : '✗'} ${label}${cond || !detail ? '' : `\n      ${detail}`}`);
};
const git = spawnSync('git', ['-C', REPO, 'ls-files', '-z'], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
if (git.status !== 0) throw new Error(`git can't list the files, so this test can't run: ${git.stderr}`);
const tracked = git.stdout.split('\0').filter(Boolean);
const notice = read('NOTICE.md');

console.log("Prism3's license, and the work of others (#6048)");
const license = read('LICENSE');
ok(/^All rights reserved\.$/m.test(license), 'license/says so: "All rights reserved."');
ok(license.includes('NOTICE.md') && /claims no rights in them/.test(license), 'license/leaves the work of others to its owners, and points to NOTICE.md');
ok(/^## License$[\s\S]*All rights reserved[\s\S]*\]\(LICENSE\)[\s\S]*\]\(NOTICE\.md\)/m.test(read('README.md')), 'license/the README says it and links both');

/** A test run's own app, made from shadcn/ui and Vite's starter (NOTICE.md, "In the repository only"), so not Prism3's to label. */
const NOT_OURS = 'docs/superpowers/notes/4617-build-screens-rerun/app/package.json';
const packages = tracked.filter((f) => /(^|\/)package\.json$/.test(f));
ok(packages.includes(NOT_OURS) && packages.length >= 12, `package/found them (${packages.length})`);
for (const f of packages.filter((p) => p !== NOT_OURS)) {
  const said = JSON.parse(read(f)).license;
  ok(said === 'UNLICENSED', `package/${f} says "UNLICENSED", npm's word for no license given`, `it says ${JSON.stringify(said)}`);
}

const terms = tracked.filter((f) => /(^|\/)(LICEN[CS]E|NOTICE|COPYING|OFL)([-.][^/]*)?$/i.test(f) && !/\.[mc]?[jt]sx?$/.test(f) && f !== 'LICENSE' && f !== 'NOTICE.md');
ok(terms.length >= 6, `notice/found the license files of others (${terms.length})`);
for (const f of terms) ok(notice.includes(`\`${f}\``), `notice/${f} is listed in NOTICE.md`);
for (const [, f] of notice.matchAll(/`((?:apps|packages|docs|licenses)\/[^`]+)`/g)) ok(existsSync(join(REPO, f)), `notice/NOTICE.md names ${f}, which exists`);

/** A font held whole inside a page: its file name says nothing, so it is found by its bytes. */
const holdsFont = tracked.filter((f) => /\.(html|css|svg)$/.test(f) && /data:(font|application)\/[\w.+-]*(woff2?|ttf|otf|opentype|truetype)[^,]{0,40};base64,[\w+/]{1000}/.test(read(f)));
ok(holdsFont.length >= 2, `font/found the pages with a font inside (${holdsFont.length})`);
for (const f of holdsFont) ok(notice.includes(`\`${f}\``), `font/${f} is listed in NOTICE.md`);

/** npm packages the products bundle: what each one declares, and what its source imports that isn't Prism3's. */
const bundled = new Set<string>();
for (const f of packages.filter((p) => /^(apps|packages)\/[^/]+\/package\.json$/.test(p))) for (const d of Object.keys(JSON.parse(read(f)).dependencies ?? {})) bundled.add(d);
// The engine is in every bundle, so its source is read too: every file the entries the surfaces bundle lead to.
const importsOf = (f: string): string[] => ts.preProcessFile(read(f), true, true).importedFiles.map((i) => i.fileName);
const files = new Set(tracked);
const engine = new Set<string>();
const follow = (f: string): void => {
  if (engine.has(f)) return;
  engine.add(f);
  for (const from of importsOf(f).filter((i) => i.startsWith('.'))) {
    const at = posix.join(posix.dirname(f), from), to = [at, `${at}.ts`, `${at}/index.ts`].find((p) => files.has(p));
    if (to?.endsWith('.ts')) follow(to);
  }
};
for (const entry of ['index.ts', 'index-components.ts', 'index-figma.ts']) follow(`packages/engine/${entry}`);
ok(engine.size >= 100 && engine.has('packages/engine/color.ts') && engine.has('packages/engine/components/button.ts'), `bundled/reads the engine's own source, color.ts and Button's among it (${engine.size} files)`);
for (const f of [...tracked.filter((p) => /^apps\/[^/]+\/src\/.*\.tsx?$/.test(p)), ...engine])
  for (const from of importsOf(f)) if (!/^(\.|@prism3\/|p3:|node:)/.test(from)) bundled.add(from.split('/').slice(0, from.startsWith('@') ? 2 : 1).join('/'));
ok(bundled.has('jszip'), `bundled/found them (${[...bundled].join(', ')})`);
for (const d of bundled) ok(notice.includes(`\`${d}\``), `bundled/${d} is listed in NOTICE.md`);

console.log(`\n${passed}/${passed + failed} passed`);
process.exit(failed ? 1 : 0);
