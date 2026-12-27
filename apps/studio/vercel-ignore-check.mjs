/**
 * Gate for `apps/studio/vercel-ignore.sh` (#474 follow-on).
 *
 * That script skips the Vercel build when a commit touches no file the deployed bundle depends on.
 * Its exclusion list — the engine files the bundle does NOT import — is the one part that can rot:
 * the day someone imports `ai-metadata.ts` into `apps/studio/src`, that file becomes a real bundle input
 * while still sitting on the skip list, and every change to it would quietly ship nothing. The site
 * would go stale with all gates green, which is the exact failure #474 cost a rebuild to diagnose.
 *
 * So the list is not trusted, it is CHECKED: esbuild reports the bundle's true inputs via its
 * metafile, and this asserts the intersection with the exclusion list is empty. The list is read
 * out of the shell script itself rather than duplicated here — two copies of a list is just a
 * slower way to have a stale one.
 *
 * Run: `node apps/studio/vercel-ignore-check.mjs`   (exits non-zero on drift; wired into CI)
 *
 * A SECOND QUESTION OF THE SAME METAFILE (UI redesign S8.1): the web bundle carries no component definition. The
 * definitions (`packages/engine/components/*.ts`) are kept out of the web build on purpose: their prose is about
 * 35 KB gzip, and the web reads a generated catalog instead (`gen-component-catalog.ts`). Being imported is not
 * the test, because a module the bundler resolves can still be eliminated; what counts is a definition module that
 * contributes BYTES to the output (`bytesInOutput`), which is what the web downloads. Until S8.1 three did (Button,
 * IconButton and Icon, about 76 KB gzip), through an import gated on `PRISM3_HOST` that removed the reference but not
 * the modules, whose top-level code is not provably side-effect-free. Independent of its subject (docs/34): the
 * subject is esbuild's output for the web entry; the detector is held to a planted bundle that imports the
 * definitions, which it must find, so a detector that stopped matching fails by name instead of reporting a clean
 * web bundle.
 *
 * A THIRD QUESTION (#3407): every input of the web bundle, wherever it lives, sits under one of the script's trigger
 * paths (`PATHS`). The first question covers engine files only, so a file Studio began importing from elsewhere
 * (`apps/plugin/src/causes.ts`, #3389) could change the site while a change to it skipped the deploy. Its operands and
 * its planted bundle are described where it runs.
 *
 * #4921 widened that third question from the web bundle to everything the site build reads: the build's own code and
 * the files it copies (`index.html`, `docs/public/`, the hosted registry items, `skills/`), and the configs it reads without
 * importing them (the manifests, the lockfile, `vercel.json`, each tsconfig esbuild applies). That is what makes the script's
 * `EXCLUDED_PATHS` safe to grow: an entry that comes to cover any site input fails here, naming the file. Each entry is
 * also held live (it matches tracked files, all of them left out of the trigger paths).
 */
import { build } from 'esbuild';
import { chromeCss } from './chrome/esbuild-plugin.mjs';
import { webEntryPoints, webOnly, maintainerProsePlugin, SPECS_CHUNK_FILE } from './component-specs-build.mjs';
import { SOURCE_ROOTS as GLYPH_SOURCE_ROOTS } from './chrome/glyphs.mjs';
import { DOCS_DIR, docsFonts, engineDocs } from './docs-route.mjs';
import { PICTURE_BRAND, pictureBundle } from './docs-pictures.mjs';
import { HOSTED, registrySource } from './registry-hosted.mjs';
import { skillFiles } from './skills-hosted.mjs';
import { readFileSync, readdirSync, mkdtempSync, mkdirSync, writeFileSync, rmSync, copyFileSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, resolve, basename, join, matchesGlob } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(root, 'vercel-ignore.sh');

// The single source of truth is the shell array, parsed between its delimiters.
const sh = readFileSync(SCRIPT, 'utf8');
const block = /# --- begin excluded[\s\S]*?EXCLUDED=\(([\s\S]*?)\)\n/.exec(sh);
if (!block) {
  console.error('✗ could not find the EXCLUDED=( ... ) block in apps/studio/vercel-ignore.sh — did its shape change?');
  process.exit(1);
}
const excluded = new Set(block[1].split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')));

// WHAT A PLUGIN READS FROM DISK (#3407). The chrome CSS arrives as a virtual module (`p3-chrome:chrome-css`), so the
// files it is built from (the token JSON, the fonts, the icon license) never appear in the metafile. The plugin
// already declares them to esbuild as `watchFiles`, so each `onLoad` result is recorded here, and the scope check
// below treats them as bundle inputs. This wraps the plugin and changes nothing it returns.
const pluginReads = new Set();
const recordReads = (plugin) => ({
  name: plugin.name,
  setup: (b) => plugin.setup({
    ...b,
    onLoad: (opts, cb) => b.onLoad(opts, async (args) => {
      const r = await cb(args);
      for (const f of r?.watchFiles ?? []) pluginReads.add(f);
      return r;
    }),
  }),
});

// `loader` mirrors the real build (#769 — `src/styles.css` arrives as TEXT). Its absence would not
// misreport here, it would fail outright: esbuild refuses to import CSS into JS with no output path
// configured, and `write: false` gives this build none. Kept in step with `build.mjs`
// so the metafile below describes the bundle that actually ships.
const res = await build({
  // The outputs the real builds write: `main` from `src/web-entry.ts`, the component specs chunk (#3429) and Start's review (#4869).
  entryPoints: webEntryPoints(root),
  outdir: 'dist',   // several outputs need a directory; with `write: false` nothing lands there
  bundle: true,
  format: 'esm',
  loader: { '.css': 'text' },
  // `src/entry.ts` imports the virtual `p3:chrome-css` (UI redesign S1.1). Without the plugin this build
  // stops at `Could not resolve "p3:chrome-css"`. The plugin reads `packages/engine/out/*.tokens.json`
  // from disk, so those files never appear in the metafile; they are not on the skip list either, and
  // `vercel-ignore.sh` triggers on all of `packages/engine` apart from that list.
  plugins: [recordReads(chromeCss()), ...webOnly(), recordReads(maintainerProsePlugin)],
  absWorkingDir: root,   // metafile paths are relative to this; the scope check below resolves them against it
  write: false,
  metafile: true,
  logLevel: 'silent',
  define: { PRISM3_HOST: "'web'", PRISM3_BUILD: "'check'", PRISM3_TEST_HOOKS: 'false', PRISM3_NETWORK: 'true' },   // as the deployed bundle (#2098)
});

// The engine's location, as a LITERAL — which is the one thing here that can go stale without
// anything saying so, and the reason for the two floors below. See the `bundled.size` check.
const ENGINE_PREFIX = 'packages/engine/';

const bundled = new Set(
  Object.keys(res.metafile.inputs)
    .filter((p) => p.includes(ENGINE_PREFIX))
    .map((p) => basename(p)),
);

const leaked = [...bundled].filter((f) => excluded.has(f)).sort();

console.log(`Vercel ignore gate — ${bundled.size} engine files in the bundle, ${excluded.size} on the skip list.`);

// ---- BOTH OPERANDS MUST BE NON-EMPTY, or the intersection below is vacuous ------------------------
// This gate compares two sets and reports their intersection is empty. That sentence is TRUE, and
// says nothing, whenever either set is empty — and until #659 nothing here noticed. Measured, with
// only the prefix above repointed to `packages/engine/` and nothing else changed:
//
//     Vercel ignore gate — 0 engine files in the bundle, 29 on the skip list.
//       ✓ no bundled engine file is on the skip list.
//
// Zero files recognized, reported as a pass. Not a wrong answer — a **true statement about an empty
// set** (docs/34 shape 9). It matters more here than in most gates because of what this one guards:
// `vercel-ignore.sh` exits 0 to SKIP, so a stale path on that side does not fail a build, it silently
// stops deploying. A blind gate over a fail-quiet subject is two silences in series.
//
// The floors are deliberately loose — they ask "did anything match at all", not "did 16 match". A
// count pinned to an exact number would fail on every legitimate import change and get raised
// without thought, which is how a floor becomes a number nobody reads. What must never be allowed
// is zero. #650 PR 1 is the case in point: the headline went 15 → 16 the moment the engine moved,
// because `schema/example-brands.json` used to sit at `Prism3/schema/` — OUTSIDE the old
// `Prism3/engine/` prefix — and now lives inside `packages/engine/`. Same 15 `.ts` files, one more
// input newly inside the prefix. An exact pin would have read that as a regression.
if (bundled.size === 0) {
  console.error(`\n✗ no bundle input matched '${ENGINE_PREFIX}' — this gate is looking somewhere the engine no longer is.`);
  console.error('  It would report ✓ over an empty set: "no bundled engine file is on the skip list" is');
  console.error('  unfalsifiable once no file is recognized as bundled. Repoint ENGINE_PREFIX above.');
  process.exit(1);
}
if (excluded.size === 0) {
  console.error('\n✗ the EXCLUDED list in apps/studio/vercel-ignore.sh is empty — there is nothing to check.');
  console.error('  If it was emptied deliberately, delete this floor in the same PR so the choice is visible.');
  process.exit(1);
}
if (leaked.length) {
  console.error(`\n✗ ${leaked.length} file(s) are BOTH bundled and excluded — changes to them would skip the deploy and ship nothing:`);
  for (const f of leaked) console.error(`    packages/engine/${f}`);
  console.error('\n  Remove them from EXCLUDED in apps/studio/vercel-ignore.sh.');
  process.exit(1);
}
console.log('  ✓ no bundled engine file is on the skip list.');

// ---- THE WEB BUNDLE CARRIES NO COMPONENT DEFINITION (UI redesign S8.1; the header's second question) ---------------
// A definition module counts when it puts bytes in the output, not when it is merely resolved. The detector is first
// run on a planted bundle that does import the definitions (the stdin entry below, built the same way), and must find
// Button there: a pattern or a metafile shape that stopped matching would otherwise read as a clean web bundle.
const DEF_DIR = /packages\/engine\/components\/[^/]+\.ts$/;
const defBytes = (meta) => Object.values(meta.outputs).flatMap((o) => Object.entries(o.inputs))
  .filter(([p, v]) => DEF_DIR.test(p.split('\\').join('/')) && v.bytesInOutput > 0)
  .map(([p, v]) => [p.slice(p.indexOf('packages/engine/')), v.bytesInOutput]);
const planted = await build({
  stdin: { contents: "import { componentDefs } from '@prism3/engine/components'; console.log(componentDefs.length);", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', write: false, metafile: true, logLevel: 'silent', outfile: 'planted.js',
});
const plantedDefs = defBytes(planted.metafile);
if (!plantedDefs.some(([p]) => p === 'packages/engine/components/button.ts')) {
  console.error(`\n✗ the definition detector does not find packages/engine/components/button.ts in a planted bundle that imports componentDefs (found ${plantedDefs.length} definition module(s)) — it would report the web bundle clean while watching nothing.`);
  process.exit(1);
}
// #3429 (owner decision C): the build writes two outputs, and the component specs chunk is the ONE allowed carrier.
// Each output is read on its own: `main.js` carries no definition, the chunk carries them (represented, not assumed),
// no third output exists, and `main.js` reaches the chunk only as a run-time `import()` of the sibling file.
const outputs = Object.keys(res.metafile.outputs).map((o) => o.split('\\').join('/')).filter((o) => o.endsWith('.js'));
const MAIN_OUT = 'dist/main.js', CHUNK_OUT = `dist/${SPECS_CHUNK_FILE}`;
const PART_OUTS = ['dist/start-review.js', 'dist/motion.js'];   // fetched on demand (#4869)
const extra = outputs.filter((o) => o !== MAIN_OUT && o !== CHUNK_OUT && !PART_OUTS.includes(o));
if (!outputs.includes(MAIN_OUT) || !outputs.includes(CHUNK_OUT) || !PART_OUTS.every((o) => outputs.includes(o)) || extra.length) {
  console.error(`\n✗ the web build writes exactly ${MAIN_OUT}, ${CHUNK_OUT}, ${PART_OUTS.join(' and ')} — it wrote ${outputs.join(', ') || 'nothing'}.`);
  process.exit(1);
}
const outputOf = (name) => ({ outputs: { [name]: res.metafile.outputs[Object.keys(res.metafile.outputs).find((o) => o.split('\\').join('/') === name)] } });
const webDefs = defBytes(outputOf(MAIN_OUT));
if (webDefs.length) {
  console.error(`\n✗ web bundle carries no component definition module — found ${webDefs.map(([p, n]) => `${p} (${n} bytes)`).join(', ')}.`);
  console.error('  The web reads the generated catalog (apps/studio/gen-component-catalog.ts); a definition belongs in the plugin\'s');
  console.error(`  own entry (apps/plugin/src/ui/), or in the component specs chunk (${CHUNK_OUT}, #3429), never in main.`);
  process.exit(1);
}
const chunkDefs = defBytes(outputOf(CHUNK_OUT));
if (!chunkDefs.some(([p]) => p === 'packages/engine/components/button.ts')) {
  console.error(`\n✗ the component specs chunk carries the definitions — ${CHUNK_OUT} holds ${chunkDefs.length} definition module(s) and not Button (#3429). The web's Download component specs would have nothing to export.`);
  process.exit(1);
}
const mainText = res.outputFiles.find((f) => f.path.split('\\').join('/').endsWith(`/${MAIN_OUT}`))?.text ?? '';
if (!mainText.includes(`import("./${SPECS_CHUNK_FILE}")`)) {
  console.error(`\n✗ ${MAIN_OUT} loads the chunk at run time — it holds no \`import("./${SPECS_CHUNK_FILE}")\` (#3429).`);
  process.exit(1);
}
console.log(`  ✓ web bundle carries no component definition module (the detector finds ${plantedDefs.length} in a planted bundle that imports them).`);
console.log(`  ✓ the component specs chunk is the one carrier: ${chunkDefs.length} definition module(s) in ${CHUNK_OUT}, loaded by main.js at run time (#3429).`);

// ---- EVERY BUNDLE INPUT SITS UNDER A TRIGGER PATH (#3407) --------------------------------------------------------------
// The skip-list check above asks one question of ENGINE files only. This one asks it of every input: the script skips
// the build when `git diff` over its trigger pathspecs is empty, so an input no pathspec covers is a file whose change
// ships nothing. #3389 was the case: Studio began importing `apps/plugin/src/causes.ts`, and a change to that file
// alone exited 0 (SKIP) with every gate green.
//
// Both operands are read, neither is written here. The bundle's inputs are esbuild's metafile, plus the files the
// chrome plugin reports reading (recorded above). The trigger pathspecs are the script's own: its array code is run
// by bash, so the `:(exclude)` entries it builds from EXCLUDED arrive exactly as `git diff` gets them. Which files
// those pathspecs cover is answered by git (`git ls-files`), with git's pathspec rules, not a reimplementation of them.
// A dependency under `node_modules/` is not tracked; it moves only when `package-lock.json` does, so it counts as
// that file.
const REPO = resolve(root, '../..');
const repoRel = (abs) => abs.slice(REPO.length + 1).split('\\').join('/');
const arrays = sh.slice(0, sh.indexOf('\nBASE='));
if (!/\nPATHS=\(/.test(arrays)) {
  console.error('✗ could not find PATHS=( ... ) before BASE= in apps/studio/vercel-ignore.sh — did its shape change?');
  process.exit(1);
}
const pathspecs = (() => {
  const r = spawnSync('bash', ['-c', `${arrays}\nprintf '%s\\0' "\${PATHS[@]}"`], { encoding: 'utf8' });
  if (r.status !== 0) { console.error(`✗ running the PATHS code of vercel-ignore.sh failed: ${r.stderr}`); process.exit(1); }
  return r.stdout.split('\0').filter(Boolean);
})();
const covered = (() => {
  const r = spawnSync('git', ['ls-files', '-z', '--', ...pathspecs], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) { console.error(`✗ git ls-files over the trigger pathspecs failed: ${r.stderr}`); process.exit(1); }
  return new Set(r.stdout.split('\0').filter(Boolean));
})();
const tracked = (() => {
  const r = spawnSync('git', ['ls-files', '-z'], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) { console.error(`✗ git ls-files failed: ${r.stderr}`); process.exit(1); }
  return new Set(r.stdout.split('\0').filter(Boolean));
})();
// READ BY A CHECK, NOT BUILT FROM, BY LITERAL. The chrome plugin also watches every source file under
// `apps/plugin/src/`: its `[glyphs]` check reads their string literals to prove the embedded face can draw them
// (`chrome/glyphs.mjs`). That check can fail the build; it never changes the CSS, so those files are not inputs of the
// deployed bundle. (`apps/studio/src/` is the check's other root, and is a trigger path anyway.) The entry is stale,
// and fails, once the glyph check stops reading that root, so the exemption cannot outlive its reason.
const CHECK_ONLY = ['apps/plugin/src/'];
for (const d of CHECK_ONLY) {
  if (!GLYPH_SOURCE_ROOTS.map((r) => `${repoRel(r)}/`).includes(d)) {
    console.error(`✗ CHECK_ONLY names ${d}, which the [glyphs] check no longer reads (chrome/glyphs.mjs SOURCE_ROOTS) — remove it, so the chrome plugin's reads there are checked as bundle inputs.`);
    process.exit(1);
  }
}
// A namespaced input (`p3-chrome:chrome-css`) is virtual: it has no file of its own, and is checked through the reads
// its plugin recorded. One with no recorded reads fails, because nothing would stand behind it.
const VIRTUAL = /^[a-z0-9-]+:/i;
const inputsOf = (meta, reads) => {
  const files = [], virtual = [];
  for (const p of Object.keys(meta.inputs)) (VIRTUAL.test(p) ? virtual : files).push(p);
  const read = [...reads].map(repoRel).filter((f) => !CHECK_ONLY.some((d) => f.startsWith(d)));
  return { virtual, read, files: [...files.map((p) => repoRel(resolve(root, p))), ...read] };
};
const uncovered = ({ files }) => files
  .map((f) => (f.split('/').includes('node_modules') ? { f, as: 'package-lock.json' } : { f, as: f }))
  .filter(({ as }) => !covered.has(as))
  .map(({ f, as }) => `${f}${tracked.has(as) ? '' : ' (not tracked by git, so no commit can change it: generate it from a covered file)'}`)
  .sort();

// The detector, held to a planted bundle first (docs/34): it imports a plugin file that is under no trigger path, and
// the check must name that file. A path mapping or pathspec reading that stopped matching would otherwise report every
// input covered.
const PLANT = 'apps/plugin/src/pace.ts';
const plantedOut = await build({
  stdin: { contents: "import { PACE_MS } from '../plugin/src/pace'; console.log(PACE_MS);", resolveDir: root, loader: 'ts' },
  bundle: true, format: 'esm', write: false, metafile: true, logLevel: 'silent', outfile: 'planted.js', absWorkingDir: root,
});
const plantedMiss = uncovered(inputsOf(plantedOut.metafile, new Set()));
if (!plantedMiss.includes(PLANT)) {
  console.error(`\n✗ the scope detector does not report ${PLANT} in a planted bundle that imports it (it reported: ${plantedMiss.join(', ') || 'nothing'}) — it would call every web input covered while checking nothing.`);
  process.exit(1);
}
const web = inputsOf(res.metafile, pluginReads);
// THE SCOPE IS REPRESENTED, not counted: each kind of input the walk promises to check is present in it, so a walk
// that silently lost one (the plugin's reads, everything outside the app) cannot pass by checking less.
const represented = [
  ['an input under apps/studio/', web.files.some((f) => f.startsWith('apps/studio/'))],
  ['an input outside apps/studio/', web.files.some((f) => !f.startsWith('apps/studio/'))],
  ['a file the chrome plugin builds the CSS from', web.read.length > 0],
];
const absent = represented.filter(([, ok]) => !ok).map(([what]) => what);
const unbacked = web.virtual.length && !web.read.length ? web.virtual : [];
if (absent.length || unbacked.length) {
  if (absent.length) console.error(`\n✗ the web-input walk is missing ${absent.join('; ')} — it would pass by checking less than the bundle reads.`);
  if (unbacked.length) console.error(`\n✗ virtual input(s) ${unbacked.join(', ')} with no file recorded behind them.`);
  process.exit(1);
}
// WHAT THE SITE BUILD READS BESIDE THE BUNDLE (#4921). The web bundle is not all the site is made from. `build-site.mjs`
// runs its own code and the esbuild plugins it passes (`strip-maintainer-prose.mjs` rewrites the specs chunk), and it
// copies files no bundle imports: `index.html`, all of `docs/public/` (guide pages drawn from its markdown), each
// hosted registry item, and all of `skills/` (#5168). A change to any of them can change the site, so each is held to a trigger path the same way.
// The build's code is what esbuild resolves from `build-site.mjs` as an entry, packages left out (they move with
// `package-lock.json`). The copied files are listed from the same modules the build takes them from, and `docs/public/`
// is listed whole, `_`-named templates included, because a guide page is rendered through one.
const siteCode = await build({
  entryPoints: [resolve(root, 'build-site.mjs')], bundle: true, platform: 'node', format: 'esm', packages: 'external',
  write: false, metafile: true, logLevel: 'silent', outfile: 'site-build.js', absWorkingDir: root,
});
// The component pictures (#5983) are drawn by engine code the build bundles as it runs, so its files are read off that bundle.
const pictures = await build({ ...pictureBundle, write: false, metafile: true, absWorkingDir: root });
const buildCode = [...Object.keys(siteCode.metafile.inputs), ...Object.keys(pictures.metafile.inputs)].map((p) => repoRel(resolve(root, p)));
const docsTree = readdirSync(DOCS_DIR, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => repoRel(join(e.parentPath, e.name)));
const copied = ['apps/studio/index.html', ...docsTree, ...HOSTED.map(registrySource), ...skillFiles().map((f) => `skills/${f}`), ...[...engineDocs(), ...docsFonts()].map((e) => repoRel(e.file)), 'packages/engine/out/components/components.ai.json', repoRel(PICTURE_BRAND), ...['prism3', 'aurora', 'harbor'].flatMap((b) => [`packages/engine/out/${b}.tokens.json`, `packages/engine/out/${b}.ai.json`])];
// WHAT CONFIGURES THE BUILD WITHOUT BEING IMPORTED (#4925 review). No metafile lists these, yet each can change the
// site: the command Vercel runs, the workspace and dependency resolution, and the compiler options esbuild applies.
// Two independent sources, neither read from the skip list (docs/34). CONFIG is typed by hand from what the build
// runs: `vercel.json`'s `buildCommand` is `npm run build:site --workspace @prism3/studio`, so the root manifest and
// lockfile (workspaces, dependencies), Studio's manifest (it defines `build:site`) and the engine's (it decides how
// `@prism3/engine` resolves). `nearestConfigs` is derived from the walked inputs: esbuild reads, for every file it
// loads, the nearest `package.json` (`sideEffects`, `exports`, `type`) and the nearest `tsconfig.json` (and what it
// `extends`), looking up the directory tree. So a config a future input brings in is walked without an edit here.
const CONFIG = [
  'vercel.json', 'package.json', 'package-lock.json',
  'apps/studio/package.json', 'apps/studio/tsconfig.json',
  'packages/engine/package.json', 'packages/engine/tsconfig.json',
];
const nearestConfigs = (files) => {
  const found = new Set();
  const addTsconfig = (rel) => {
    if (found.has(rel) || !tracked.has(rel)) return;
    found.add(rel);
    // `extends` follows a relative path to another tracked config; a package name moves with `package-lock.json`.
    const ext = /"extends"\s*:\s*"([^"]+)"/.exec(readFileSync(join(REPO, rel), 'utf8'))?.[1];
    if (ext?.startsWith('.')) addTsconfig(repoRel(resolve(REPO, dirname(rel), ext.endsWith('.json') ? ext : `${ext}.json`)));
  };
  for (const f of files) {
    if (f.split('/').includes('node_modules')) continue;
    for (const name of ['package.json', 'tsconfig.json']) {
      for (let d = dirname(f); ; d = dirname(d)) {
        const rel = d === '.' ? name : `${d}/${name}`;
        if (tracked.has(rel)) { name === 'tsconfig.json' ? addTsconfig(rel) : found.add(rel); break; }
        if (d === '.') break;
      }
    }
  }
  return [...found];
};
const lookedUp = nearestConfigs([...web.files, ...buildCode]);
const configs = [...new Set([...CONFIG, ...lookedUp])].sort();
const siteInputs = [...new Set([...web.files, ...buildCode, ...copied, ...configs])];
// Asked of the set the check below walks, not of its parts, so a walk that dropped a part fails here by name.
const siteRepresented = [
  ['the site build script itself (apps/studio/build-site.mjs)', siteInputs.includes('apps/studio/build-site.mjs')],
  ['build code outside apps/studio/ (an .mjs build plugin)', siteInputs.some((f) => f.endsWith('.mjs') && !f.startsWith('apps/studio/') && !f.includes('node_modules'))],
  ['the page the site build copies (apps/studio/index.html)', siteInputs.includes('apps/studio/index.html')],
  ['a docs/public/ file the site build copies', siteInputs.some((f) => f.startsWith('docs/public/'))],
  ['a hosted registry item the site build copies', siteInputs.some((f) => f.startsWith('packages/engine/out/shadcn/'))],
  ['a component page the site build draws from the engine (#5983)', siteInputs.some((f) => f.startsWith('packages/engine/out/components/') && f.endsWith('.md'))],
  ['a skills/ file the site build copies', siteInputs.some((f) => f.startsWith('skills/'))],
  // Each hand-typed config is checked by name, and must exist: a renamed manifest fails here rather than walking less.
  ...CONFIG.map((c) => [`the build config ${c}`, siteInputs.includes(c) && tracked.has(c)]),
  // The derived lookup is held on its own: it must find Studio's tsconfig and the engine's manifest from the inputs,
  // and every config it finds must be in the walked set, so a walk that dropped the lookup fails by name.
  ['a tsconfig.json esbuild reads for a walked input (apps/studio/tsconfig.json, by lookup)', lookedUp.includes('apps/studio/tsconfig.json')],
  ['a package.json esbuild reads for a walked input (packages/engine/package.json, by lookup)', lookedUp.includes('packages/engine/package.json')],
  ...lookedUp.filter((c) => !siteInputs.includes(c)).map((c) => [`the looked-up config ${c}`, false]),
];
const siteAbsent = siteRepresented.filter(([, ok]) => !ok).map(([what]) => what);
if (siteAbsent.length) {
  console.error(`\n✗ the site-input walk is missing ${siteAbsent.join('; ')} — it would pass by checking less than the build reads.`);
  process.exit(1);
}
const siteMiss = uncovered({ files: siteInputs });
if (siteMiss.length) {
  console.error(`\n✗ ${siteMiss.length} site build input(s) sit under no trigger path in apps/studio/vercel-ignore.sh — a change to one alone would SKIP the deploy:`);
  for (const f of siteMiss) console.error(`    ${f}`);
  console.error('\n  Take each off EXCLUDED or EXCLUDED_PATHS, or add it to PATHS, in apps/studio/vercel-ignore.sh.');
  process.exit(1);
}
console.log(`  ✓ every site build input sits under a trigger path: ${web.files.length} web bundle files (${web.read.length} read by the chrome plugin), ${buildCode.length} files of build code, ${copied.length} copied files, ${configs.length} config files (${configs.join(', ')}) (the detector reports ${PLANT} in a planted bundle).`);

// EACH EXCLUDED PATH IS LIVE (#4921): it matches a tracked file, and the trigger pathspecs leave every one of its matches
// out. An entry that matches nothing is a stale line no reader can check; one whose matches are still covered is a
// pathspec git did not read as written (a lost `glob` magic, a typo), so the list above would claim a skip that the
// script never makes. Read from the script by bash, as PATHS is.
const excludedPaths = (() => {
  const r = spawnSync('bash', ['-c', `${arrays}\nprintf '%s\\0' "\${EXCLUDED_PATHS[@]}"`], { encoding: 'utf8' });
  if (r.status !== 0) { console.error(`✗ running the EXCLUDED_PATHS code of vercel-ignore.sh failed: ${r.stderr}`); process.exit(1); }
  return r.stdout.split('\0').filter(Boolean);
})();
if (!excludedPaths.length) {
  console.error('\n✗ EXCLUDED_PATHS in apps/studio/vercel-ignore.sh is empty or unreadable — if it was emptied deliberately, delete this check in the same PR.');
  process.exit(1);
}
const deadPaths = [];
for (const p of excludedPaths) {
  const r = spawnSync('git', ['ls-files', '-z', '--', `:(glob)${p}`], { cwd: REPO, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const hits = r.stdout.split('\0').filter(Boolean);
  if (!hits.length) deadPaths.push(`${p} matches no tracked file`);
  else if (hits.some((f) => covered.has(f))) deadPaths.push(`${p} is still a trigger: ${hits.find((f) => covered.has(f))} is covered`);
}
if (deadPaths.length) {
  console.error(`\n✗ ${deadPaths.length} EXCLUDED_PATHS entr${deadPaths.length === 1 ? 'y is' : 'ies are'} not live:`);
  for (const d of deadPaths) console.error(`    ${d}`);
  process.exit(1);
}
console.log(`  ✓ each of the ${excludedPaths.length} EXCLUDED_PATHS entries matches tracked files and leaves all of them out of the trigger paths.`);

// ---- WHAT THE SCRIPT DECIDES, run for real ---------------------------------------------------------
// The list above can be right while the decision is wrong: a production path that skips an engine change
// ships a stale site (#474). So the script itself runs against throwaway commits in a temp repo, with each
// expected exit code written here as a literal (0 = SKIP, 1 = BUILD). Nothing is derived from the script.
// The scratch repo's git runs with a scrubbed environment: an inherited GIT_DIR or GIT_INDEX_FILE (set by
// git hooks) would otherwise point these commits at the real repository, and a global signing or hooks
// config would make the gate depend on the developer's machine.
const scratch = mkdtempSync(join(realpathSync(tmpdir()), 'p3-ignore-'));
const cleanEnv = (extra = {}) => ({
  PATH: process.env.PATH, HOME: scratch, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', ...extra,
});
const git = (...args) => {
  const r = spawnSync('git', ['-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args], { cwd: scratch, encoding: 'utf8', env: cleanEnv() });
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed in the scratch repo: ${r.stderr}`);
  return r.stdout.trim();
};
const touch = (path, text) => { mkdirSync(dirname(join(scratch, path)), { recursive: true }); writeFileSync(join(scratch, path), text); };
const decide = (env) => spawnSync('bash', [join(scratch, 'ignore.sh')], { cwd: scratch, env: cleanEnv(env) }).status;
const fails = [];
const expect = (name, got, want) => {
  if (got === want) console.log(`  ✓ ${name}`);
  else fails.push(`${name} (exit ${got}, want ${want} — ${want === 0 ? 'SKIP' : 'BUILD'})`);
};
try {
  copyFileSync(SCRIPT, join(scratch, 'ignore.sh'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'gate@example.invalid'); git('config', 'user.name', 'gate');
  // Each step commits, then decides against the commit before it as the previously deployed one, the
  // steady state of a branch deployed on every push.
  const step = (path, msg) => { const prev = git('rev-parse', 'HEAD'); touch(path, 'a\n'); git('add', '-A'); git('commit', '-qm', msg); return { VERCEL_ENV: 'production', VERCEL_GIT_PREVIOUS_SHA: prev }; };
  touch('README.md', 'seed\n'); git('add', '-A'); git('commit', '-qm', 'seed');
  expect('no previous deployment on the branch BUILDS (uncertainty builds)', decide({}), 1);
  expect('a previous SHA this clone does not have BUILDS', decide({ VERCEL_GIT_PREVIOUS_SHA: '0123456789abcdef0123456789abcdef01234567' }), 1);
  expect('a bundled engine change BUILDS', decide(step('packages/engine/theme.ts', 'engine')), 1);
  expect('a change to an excluded engine file only is SKIPPED', decide(step('packages/engine/regen.ts', 'excluded')), 0);
  // #4921: one arm per EXCLUDED_PATHS class, and one beside each glob that sits just outside it, which must still build.
  expect('a change note only is SKIPPED (#4921)', decide(step('packages/engine/changes/claude-1-x.md', 'change note')), 0);
  expect('a test arm only is SKIPPED (#4921)', decide(step('packages/engine/test-arms/apps__studio__test-x.ts__1', 'test arm')), 0);
  expect('an engine gate only is SKIPPED (#4921)', decide(step('packages/engine/lint-x.ts', 'engine gate')), 0);
  // A plain `:(exclude)` reads `*` across a `/`, so without the `glob` magic these two would be skipped.
  expect('a file in a directory named lint-* BUILDS — the glob stops at a / (#4921)', decide(step('packages/engine/lint-fixtures/x.ts', 'lint-named dir')), 1);
  expect('a file in a Studio directory named test-* BUILDS — the glob stops at a / (#4921)', decide(step('apps/studio/test-fixtures/x.ts', 'test-named dir')), 1);
  expect('a Studio test file only is SKIPPED (#4921)', decide(step('apps/studio/test-x.mjs', 'studio test')), 0);
  expect('Studio\'s suite list only is SKIPPED (#4921)', decide(step('apps/studio/suites.json', 'suites')), 0);
  expect('a Studio suite\'s own file only is SKIPPED (#6148)', decide(step('apps/studio/suites/test-x.json', 'suite file')), 0);
  expect('Studio\'s README only is SKIPPED (#4921)', decide(step('apps/studio/README.md', 'readme')), 0);
  expect('a Studio source file named test-* BUILDS — the glob reaches the top level only (#4921)', decide(step('apps/studio/src/test-x.ts', 'src test-named')), 1);
  expect('the engine\'s README only is SKIPPED (#660)', decide(step('packages/engine/README.md', 'engine readme')), 0);
  expect('an engine example brand\'s markdown BUILDS — the glob reaches the engine\'s top level only (#660)', decide(step('packages/engine/examples/x.design.md', 'example brand')), 1);
  expect('a studio change BUILDS', decide(step('apps/studio/src/main.ts', 'studio')), 1);
  expect('a plugin-only change is SKIPPED', decide(step('apps/plugin/src/x.ts', 'plugin')), 0);
  expect('a change to apps/plugin/src/causes.ts, which the web bundle reads, BUILDS (#3407)', decide(step('apps/plugin/src/causes.ts', 'causes')), 1);
  expect('a change to apps/plugin/strip-maintainer-prose.mjs, which builds the web specs chunk, BUILDS (#3429)', decide(step('apps/plugin/strip-maintainer-prose.mjs', 'strip')), 1);
  expect('a change to apps/plugin/package.json, the manifest esbuild reads for those two files, BUILDS (#4925)', decide(step('apps/plugin/package.json', 'plugin manifest')), 1);
  expect('a vercel.json change BUILDS', decide(step('vercel.json', 'vercel')), 1);
  expect('a docs/public change BUILDS — the site serves it at /docs (#2637)', decide(step('docs/public/llms.txt', 'served docs')), 1);
  expect('a skills change BUILDS — the site serves them at /.well-known/skills/ (#5168)', decide(step('skills/x/SKILL.md', 'served skill')), 1);
  // #1953: the branch's newest commit is docs-only, but a commit since the last deployment changed the app.
  const deployed = git('rev-parse', 'HEAD');
  touch('apps/studio/src/main.ts', 'b\n'); git('add', '-A'); git('commit', '-qm', 'studio again');
  touch('docs/progress/pending/x.md', 'a\n'); git('add', '-A'); git('commit', '-qm', 'fragment');
  expect('a docs-only newest commit BUILDS when an earlier commit since the last deployment changed the app (#1953)', decide({ VERCEL_ENV: 'preview', VERCEL_GIT_PREVIOUS_SHA: deployed }), 1);
  expect('a docs-only push on top of the deployed commit is SKIPPED', decide(step('docs/progress/pending/y.md', 'fragment 2')), 0);
  // #1959: the newest commit is docs only, and there is history behind it. The first case above runs on the root commit, where
  // `HEAD^` doesn't exist, so a script falling back to it passed. Mutation: `${VERCEL_GIT_PREVIOUS_SHA:-HEAD^}` → this case.
  expect('no previous deployment BUILDS when only the newest commit is docs (#1959)', decide({}), 1);
  // As the script does today. Whether Vercel runs it on a dashboard Redeploy, which would then be skipped, isn't known.
  expect('the deployed commit itself is SKIPPED (#1959)', decide({ VERCEL_GIT_PREVIOUS_SHA: git('rev-parse', 'HEAD') }), 0);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}

// ---- WHICH BRANCHES DEPLOY AT ALL (owner decision, 2026-10-01) ------------------------------------------
// The Hobby plan allows 100 deployments a day, and on 2026-09-30 the lanes hit it. A build the Ignored Build
// Step skips STILL counts as a deployment (Vercel's docs), so the ignore step cannot save quota; only
// `git.deploymentEnabled` stops a deployment being created. Previews are kept for the branches that edit the
// studio (the UI redesign lane's `ui/*`, during the studio freeze) and for `main`. `poc/*` is off since the
// owner's decision of 2026-12-04 (#4921, #4925 §5): the POC lane does not review on this site. Checked as literals here:
// a typo that disabled `main` would stop production deploys silently.
const vcfg = JSON.parse(readFileSync(resolve(root, '../../vercel.json'), 'utf8'));
const rules = Object.entries(vcfg.git?.deploymentEnabled ?? {});
// Vercel's rule, from its Git Configuration docs: keys are minimatch globs; an unmatched branch deploys; a
// branch matching several rules deploys if ANY matching rule is true. Evaluated here per sample branch,
// never by reading one literal key, so a glob such as "*" or "m*" that would also switch off main fails.
const deploys = (branch) => {
  const hits = rules.filter(([glob]) => matchesGlob(branch, glob));
  return hits.length === 0 || hits.some(([, on]) => on === true);
};
for (const [branch, want] of [
  ['main', true], ['ui/p1-test-hardening', true],
  ['lane/radius-large-rungs', false], ['fold/2026-10-01', false], ['docs/mcp-connect-readme', false],
  ['claude/prism3-tokens-rename-etcjdz', false],
  ['poc/arm-1', false], // the POC lane's integration branch: its product is not this site (#4921, #4925 §5)
]) {
  expect(`branch ${branch} ${want ? 'deploys' : 'does not deploy'}`, deploys(branch) ? 1 : 0, want ? 1 : 0);
}
if (!rules.length) fails.push('vercel.json has no git.deploymentEnabled rules — every branch would deploy (the 2026-09-30 quota failure)');

if (fails.length) {
  console.error(`\n✗ ${fails.length} deploy decision(s) wrong:`);
  for (const f of fails) console.error(`    ${f}`);
  process.exit(1);
}
