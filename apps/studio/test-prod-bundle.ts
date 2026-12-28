/**
 * The deployed web bundle carries no test hook (#2098, item 3; found in the review of #2074).
 *
 *   npx tsx apps/studio/test-prod-bundle.ts
 *
 * `entry.ts` step 8 defines `window.__prism3TestEdit` when the page is opened with `?p3-test-hooks`, so the smoke
 * suite can make an edit no control makes any more. Until #2098 that block shipped in the production bundle too,
 * where anyone could turn it on with a URL. It is now gated on the `PRISM3_TEST_HOOKS` define: `true` in
 * `build.mjs` (the local `dist/` the smoke suite drives), `false` in `build-site.mjs` (what Vercel deploys), and
 * esbuild drops the gated block from a `false` bundle.
 *
 * WHAT THIS RUNS. The real `build-site.mjs`, as a child process, the same file `vercel.json` names as the deploy's
 * build command, and then reads the `public/dist/main.js` it wrote. It never restates the build's options, so a
 * define dropped or flipped in `build-site.mjs` is a define dropped or flipped here.
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The subject is esbuild's output for the deploy; the oracle is two
 * literal strings typed here, the URL parameter and the hook's name. An absence check passes vacuously if the
 * strings it looks for were renamed, so it first asserts both literals still appear in `src/entry.ts`'s code: a
 * rename fails here by name rather than reporting a clean bundle. The smoke suite (§2d) separately holds the local
 * `dist/` to HAVING the hook, so the gate cannot have been satisfied by deleting the hook everywhere.
 *
 * WHAT "LACKS IT" MEANS HERE. Neither string, anywhere. The deploy is minified since #4231, and esbuild's syntax
 * minifier drops the `if (false) { … }` the gate folds to, text and all. Before #4231 the deploy was unminified,
 * the dead branch's text survived, and this allowed the hook's name once, directly under `if (false) {`; a minified
 * deploy has no such branch, so any occurrence now fails.
 *
 * Mutations this fails by name: `PRISM3_TEST_HOOKS: 'false'` → `'true'` in `build-site.mjs`, or the
 * `PRISM3_TEST_HOOKS &&` clause removed from `entry.ts` → `the deployed bundle (build-site.mjs) carries no
 * "p3-test-hooks"` and `the deployed bundle (build-site.mjs) carries no reachable "__prism3TestEdit"`.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const MARKERS = ['p3-test-hooks', '__prism3TestEdit', '__prism3Messages'];

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      ${detail}` : ''}`); }
};

// 1. The markers exist in the source the bundle comes from, outside comments, so their absence below means something.
const entryCode = readFileSync(join(HERE, 'src/entry.ts'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
for (const m of MARKERS) ok(entryCode.includes(m), `src/entry.ts still names "${m}" in its code (so its absence from a bundle is not vacuous)`);

// 2. The real deploy build.
const run = spawnSync(process.execPath, [join(HERE, 'build-site.mjs')], { cwd: HERE, encoding: 'utf8', env: { ...process.env, VERCEL_GIT_COMMIT_SHA: '' } });
ok(run.status === 0, `build-site.mjs exits 0`, `exit ${run.status}\n${(run.stderr || run.stdout || '').slice(-800)}`);
const out = join(HERE, 'public/dist/main.js');
ok(existsSync(out), `build-site.mjs wrote public/dist/main.js`);
// #2637: the deploy serves `docs/public/` at `/docs`; the two files an agent is pointed at land byte for byte, and
// so does the guides' index the studio's Docs item opens (#2662).
for (const f of ['llms.txt', 'reference/commands.json', 'guides/index.md']) {
  const copy = join(HERE, 'public/docs', f);
  ok(existsSync(copy) && readFileSync(copy).equals(readFileSync(join(HERE, '../../docs/public', f))), `build-site.mjs wrote public/docs/${f}, byte for byte (served at /docs/${f})`);
}
const bundle = existsSync(out) ? readFileSync(out, 'utf8') : '';
ok(bundle.length > 100_000, `the deployed bundle is a real bundle (${bundle.length} bytes), not an empty file`);
// The switch: the URL parameter the hook listens for must not be in the deployed bundle at all. Without it nothing a
// visitor sends can turn the hook on.
{
  const at = bundle.indexOf('p3-test-hooks');
  ok(bundle.length > 0 && at === -1, `the deployed bundle (build-site.mjs) carries no "p3-test-hooks"`,
    at >= 0 ? `found at byte ${at}: …${bundle.slice(Math.max(0, at - 80), at + 60).replace(/\s+/g, ' ')}…` : '');
}
// The hook itself. The minified deploy (#4231) drops the folded `if (false)` branch whole, so the hook's name appears
// nowhere: any occurrence (the gate kept as a runtime test, the minifier dropped, a second assignment) fails.
{
  const all = [...bundle.matchAll(/__prism3TestEdit/g)].map((m) => m.index ?? -1);
  ok(bundle.length > 0 && all.length === 0,
    `the deployed bundle (build-site.mjs) carries no reachable "__prism3TestEdit"`,
    all.length ? `${all.length} occurrence(s); first …${bundle.slice(Math.max(0, all[0] - 120), all[0] + 40).replace(/\s+/g, ' ')}…` : '');
}

// #5484: the message cards' hook, held the same way.
ok(bundle.length > 0 && !bundle.includes('__prism3Messages'), `the deployed bundle (build-site.mjs) carries no "__prism3Messages"`);

// #5565 S1: the plugin-only views never reach the web page. `commit.isFigma` is a run-time flag esbuild cannot prune, so
// the lends and mounts that reach these modules are gated on the `PRISM3_HOST` define (`main.ts`, `shell/frame.ts`), and
// the web build drops each module whole (about 43 KB gzip). The oracle is the source map's `sources`, the files esbuild
// kept, against three paths typed here; each path must still exist, so a rename fails here, not as a clean bundle.
const PLUGIN_ONLY = ['src/shell/update-file.ts', 'src/shell/collisions.ts', 'src/shell/brand-moved.ts', 'src/shell/documentation.ts'];
{
  const mapFile = join(HERE, 'public/dist/main.js.map');
  const kept: string[] = existsSync(mapFile) ? (JSON.parse(readFileSync(mapFile, 'utf8')).sources as string[]) : [];
  for (const f of PLUGIN_ONLY) {
    ok(existsSync(join(HERE, f)), `${f} still exists (so its absence from the web bundle is not vacuous)`);
    ok(kept.length > 0 && !kept.some((k) => k.endsWith(f)), `the deployed bundle (build-site.mjs) carries no ${f}, a plugin-only view`);
  }
}

// #5484: the plugin's checklist words (`UPDATE_COPY`, about 6 KB gzip) ride whole wherever one reference to them stays live, so
// the web page draws the few it shares from constants of their own. The oracle is a sentence of the checklist typed here, which
// must still be in the source, and a tag Components draws on both hosts, which must still ship. MUTATION: `main.ts` reading the
// run without its `PRISM3_HOST` gate → the first check, by name.
{
  const built = join(HERE, 'public/dist/main.js');
  const js = existsSync(built) ? readFileSync(built, 'utf8') : '';
  const words = readFileSync(join(HERE, 'src/state/update-file.ts'), 'utf8');
  ok(words.includes('Saves a version first.') && js.length > 0 && !js.includes('Saves a version first.'), "the deployed bundle carries none of the plugin's checklist words (\"Saves a version first.\")");
  ok(js.includes('Hand-edited'), 'the deployed bundle still carries the tags Components draws on both hosts ("Hand-edited")');
}

// The engine's token rename history (`DEPRECATIONS`, `packages/engine/version.ts`) never reaches the web page, which reads
// none of it: 2.4 KB gzip. The list is built with calls, so esbuild drops it only while the function that builds it is
// marked pure. The oracle is an old token path typed here, which must still be in the source.
// MUTATION this fails by name: `/* @__PURE__ */` removed from `DEPRECATIONS` → `carries no token rename history`.
{
  const OLD_PATH = 'color.appearance.';
  ok(readFileSync(join(HERE, '../../packages/engine/version.ts'), 'utf8').includes(OLD_PATH), `version.ts still records "${OLD_PATH}" names (so their absence from the bundle is not vacuous)`);
  ok(bundle.length > 0 && !bundle.includes(OLD_PATH), 'the deployed bundle (build-site.mjs) carries no token rename history');
}

// #4869: what the page leaves for later, or never reads. Each oracle is a sentence typed here, which its source must still hold.
//   · Start's review and the engine's review model are in `dist/start-review.js`, fetched once the page is idle. MUTATION:
//     `start-area.ts` importing `./start-review-view` → `carries none of Start's review`.
//   · Theme's Motion page is in `dist/motion.js`, the same way. MUTATION: `frame.ts` importing `../domains/motion` → the
//     build stops (`build-site.mjs exits 0`), naming each module both files would hold.
//   · The handler for the plugin's host messages is in neither file: the web gets none. MUTATION: `entry.ts` passing
//     `handleHostMessage` without its `PRISM3_HOST` gate → `carries no host message handler`.
{
  let later = '';
  for (const [file, what, words] of [
    ['start-review.js', "Start's review", ['prism3-file-seed/', 'review-overview-tiles']],
    ['motion.js', "Theme's Motion page", ['motion-wall-live', 'motion-style-guide', 'motion-stage']],
  ] as const) {
    const at = join(HERE, 'public/dist', file);
    const part = existsSync(at) ? readFileSync(at, 'utf8') : '';
    ok(words.every((w) => part.includes(w)), `dist/${file} holds ${what}`);
    ok(bundle.length > 0 && !words.some((w) => bundle.includes(w)), `the deployed bundle carries none of ${what}`);
    ok(part.length > 0 && !/\bfrom\s*["'](?!\.\/main\.js["'])/.test(part) && !part.includes('p3-lent:'), `dist/${file} imports from main.js alone, so it brings no second copy of the page`);
    later += part;
  }
  const HANDLED = 'restore-input-library';
  ok(readFileSync(join(HERE, 'src/state/host-session.ts'), 'utf8').includes(HANDLED), `host-session.ts still handles "${HANDLED}" (so its absence from the bundle is not vacuous)`);
  ok(bundle.length > 0 && !bundle.includes(HANDLED) && !later.includes(HANDLED), 'the deployed bundle carries no host message handler');
}

// #4869: the web page reads the icon set's names (`icon-map.ts` refuses a brand icon that isn't one) and draws none of its
// glyphs, so the 63 drawings stay out: 9.6 KB gzip. The oracle is the SVG files, and the component specs chunk, which plans
// them, must hold the same ones. MUTATION this fails by name: `icon-map.ts` importing `./component-glyphs` again.
{
  const icons = join(HERE, '../../packages/engine/icons');
  const drawings = readdirSync(icons).filter((f) => f.endsWith('.svg')).map((f) => /<path\b[^>]*\bd="([^"]*)"/.exec(readFileSync(join(icons, f), 'utf8'))?.[1] ?? '');
  const specs = join(HERE, 'public/dist/component-specs.js');
  const chunk = existsSync(specs) ? readFileSync(specs, 'utf8') : '';
  ok(drawings.length >= 60 && drawings.every((d) => d.length > 10 && chunk.includes(d)), `the component specs chunk carries every icon's drawing (${drawings.length}), so their absence from the page is not vacuous`);
  // #5484: but the Banner's four level icons, which a message card draws, typed here (`shell/message-cards.ts`).
  const LEVELS = ['alert-fill.svg', 'checkbox-circle-fill.svg', 'error-warning-fill.svg', 'information-fill.svg'];
  const carried = readdirSync(icons).filter((f) => f.endsWith('.svg')).filter((_, i) => bundle.includes(drawings[i])).sort();
  ok(bundle.length > 0 && JSON.stringify(carried) === JSON.stringify(LEVELS) && bundle.includes('chevron-double-left'), `the deployed bundle (build-site.mjs) carries the icon set's names and none of its drawings but a message card's four`, carried.join(', '));
}

const EXPECTED = MARKERS.length + 5 + 3 + PLUGIN_ONLY.length * 2 + 2 + 2 + 2 + 8 + 1; // + the cards' hook (#5484), + the three /docs files (#2637, #2662), + the plugin-only views (#5565), + the checklist words (#5484), + the rename history, + the icon drawings (#4869), + what the page leaves for later or never reads (#4869)
if (executed !== EXPECTED) { failed++; console.error(`  ✗ ran ${executed} checks, expected ${EXPECTED}`); }
console.log(failed ? `\n${failed} of ${executed} failed` : `\nprod bundle: ${executed}/${executed} pass`);
process.exit(failed ? 1 : 0);
