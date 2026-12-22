/**
 * THE SHIPPABLE BUILD — the token CSS a client installs as `@prism3/tokens` (#3408 S1, `docs/35` §9.3).
 *
 * `packages/tokens` is still the consumability gate (`sd.consumer.mjs`); since Q99 A it ALSO builds this
 * output, and the two stay separate files so the gate's configuration stays naive and is never bent to
 * suit a deliverable (`docs/35` §2).
 *
 * The same rule binds this file, and `check-consumability.mjs` asserts it against this source too:
 *
 *   NO CUSTOM CODE. No preprocessors, no custom transforms, no custom formats. Stock Style Dictionary v5,
 *   standard config options only.
 *
 * What it builds: the house brand, `prism3`, from the projection the engine emits for the web
 * (`prism3.web.base.tokens.json` plus one `prism3.<mode>.overlay.tokens.json` per theme mode), one stock
 * Style Dictionary run per mode — the shape the consumer build already proves. The base run (the light
 * defaults) writes under `:root, [data-theme="light"]`; each mode writes under `[data-theme="<mode>"]`. Names keep stock Style
 * Dictionary's root prefix, `--pds3-…` (Q98 A): no `prefix` option, no rename.
 *
 * A third source rides in every run: `prism3.css-only.json`, the custom-typed leaves whose value is already CSS
 * (each spring's `linear()` curve, #3510). DTCG has no type for them, so the projection leaves them out (#642);
 * this build is the one reader that can use them, and it does so with no transform.
 *
 *   dist/prism3/<mode>.css           one file per mode, straight out of Style Dictionary
 *   dist/prism3/mobile.css           the phone type sizes (#4152), below
 *   dist/prism3/reduced-motion.css   the reduced-motion block (#4146), below
 *   dist/prism3.css                  those files joined in order (`:root` first, the two media blocks last), so one
 *                                    import carries every mode
 *
 * The base is the WEB flavor (#4155, owner decision B): the conforming base with each typeface's fallback stack
 * as its DTCG array `$value`, so `--pds3-core-font-typeface-inter` reads `Inter, system-ui, …, sans-serif` and a
 * face that fails to load falls back to its kind rather than the browser default. Stock Style Dictionary writes
 * the array as a comma list. The platform-neutral base (`prism3.base.tokens.json`) stays single-family for every
 * other platform, and typefaces don't vary by mode, so the overlays are the shared ones.
 *
 * THE SYSTEM-PREFERENCE BLOCK (#4140, owner decision A). `dark.css` carries a second rule: the dark values again,
 * nested by stock `css/variables` under `@media (prefers-color-scheme: dark)` on `:root:not([data-theme])`, so a page
 * that sets no `data-theme` follows the OS with no script and no flash. It is a second stock run of the same dark
 * sources, written outside `dist/` and appended to `dark.css`: the same file plumbing as the join, no format. A page
 * or subtree that sets `data-theme` keeps the theme it asked for, because the selector excludes it.
 *
 * THE REDUCED-MOTION BLOCK (#4146, owner decisions A of 2026-11-19 and 2026-12-04). `reduced-motion.css` is the
 * engine's `prism3.reduced-motion.media.tokens.json` (each duration and preset duration re-pointed at its reduced
 * twin), written by stock `css/variables` nested under `@media (prefers-reduced-motion: reduce)`. It is joined LAST
 * into `prism3.css`, because it has to win over every block before it. Three stock options make it hold only the
 * overlay's names:
 *   - the web base rides as `include`, so the overlay's aliases resolve, and the overlay is the one `source`;
 *   - `filter: { isSource: true }`, Style Dictionary's object form of a file filter (a token is written when it
 *     matches the object), keeps only the leaves from `source`. It is data, not a hook: nothing is registered or run;
 *   - `formatting: { commentStyle: 'none' }` drops the comment each leaf would inherit from the base, which states
 *     the full-length duration.
 * Writing the whole base under the media query would put the light colors back on every themed subtree.
 * The selector (`REDUCED_SELECTOR`) reaches every block that restates the durations: `:root`, any `[data-theme]`,
 * and `:root:not([data-theme])`, which the system-dark rule uses and which outranks `:root` on specificity.
 *
 * THE MOBILE BLOCK (#4152, owner decisions of 2026-11-19 and 2026-12-22). `mobile.css` is the engine's
 * `prism3.mobile.media.tokens.json` (each fluid type style at its phone size), built the same way as the reduced-motion
 * block, under `@media (max-width: 767.98px)`. That is just under 768px, so a width between 767 and 768, which browser
 * zoom gives, is a phone and never neither. The query is the owner's literal, the same for every brand.
 * A type style is one value, so restating its size restates its slant and weight. A mode that sets those itself would
 * lose them, so the engine writes `prism3.mobile.<mode>.media.tokens.json` for it, and that becomes a second rule, on
 * that mode's own selectors, after the shared one it ties with. It is joined after every theme block, because it ties
 * with them too, and before reduced motion, with which it shares no name.
 *
 * A BRAND WITH A THEME OF THE SAME NAME. A theme called `mobile` or `reduced-motion` keeps `<mode>.css`, and the media
 * block ships beside it as `mobile.media.css` or `reduced-motion.media.css` (`mediaFile`). The joined file holds both.
 *
 * Joining finished files is file plumbing after Style Dictionary has run, not a format: no client runs it.
 * Modes are discovered from the input folder, so a new overlay ships the day it is emitted;
 * `check-package.mjs` asserts the promised ones by name.
 *
 * ANY BRAND (#5117, owner decision A on #4180). The same stock runs build any brand the engine emits:
 *
 *   node sd.ship.mjs --brand <id> --in <dir> [--out <dir>]
 *
 * reads `<dir>/<id>.web.base.tokens.json`, its overlays, `<id>.css-only.json` and its `.media.` overlays
 * (the files `cli.ts` writes), and writes `<out>/<id>.css` and `<out>/<id>/<mode>.css`. With no arguments it builds the
 * house brand from the engine's `out/` into `dist/`, which is the package. The names keep the brand's own root as stock
 * Style Dictionary writes it, `--<root>-…`: nothing in this file knows a brand. The engine reaches this file, rather than
 * a copy of it, for `cli.ts --css` and `export_theme` `include: ["css"]` (`packages/engine/brand-css.ts`).
 * A build clears only its own brand's files from `--out`, never the folder.
 */
import StyleDictionary from 'style-dictionary';
import { readdirSync, readFileSync, writeFileSync, appendFileSync, rmSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** #4583: is this file the one node was started with? Real paths on both sides, so a symlinked path (macOS's /var
 *  and /tmp) cannot make a direct run skip its check. The engine's `isEntry` (entry-point.ts), inline for plain node. */
function isEntry() {
  try { return !!process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url)); } catch { return false; }
}

const here = dirname(fileURLToPath(import.meta.url));
const OUT_ROOT = resolve(here, '../engine/out');
export const DIST = resolve(here, 'dist');
export const BRAND = 'prism3';
/**
 * What a build reads and writes, as `[brand, inDir, dist]`: the brand, the folder its emitted files are in, and the
 * folder the CSS goes to. An array, not an object: `check-consumability.mjs` holds every object key in this file to the
 * stock Style Dictionary options (#3879), and these are not options.
 */
const HOUSE = [BRAND, OUT_ROOT, DIST];
/**
 * The light defaults' selector. `:root` makes them the page default; `[data-theme="light"]` makes them
 * reachable on a subtree, as every other mode is, so a light section inside a `data-theme="dark"` page
 * switches back (#4135). One stock `selector` option, one rule.
 */
const BASE_SELECTOR = ':root, [data-theme="light"]';

/**
 * Modes that also apply by system preference when no `data-theme` is set (#4140): the mode, and the stock nested
 * `selector` its second rule is written under. hc-dark and hc-light stay opt-in, by attribute only.
 */
const SYSTEM_SELECTORS = new Map([['dark', ['@media (prefers-color-scheme: dark)', ':root:not([data-theme])']]]);

/** Every block that restates the base's names: what a media block has to reach. See THE REDUCED-MOTION BLOCK above. */
const EVERY_BLOCK = ':root, :root:not([data-theme]), [data-theme]';
/** The reduced-motion block (#4146): the stock nested `selector`, and the file it ships as. See the header. */
const REDUCED_SELECTOR = ['@media (prefers-reduced-motion: reduce)', EVERY_BLOCK];
export const REDUCED_FILE = 'reduced-motion';
/** The mobile block (#4152): the owner's query (2026-12-22), and the file it ships as. See the header. */
const MOBILE_QUERY = '@media (max-width: 767.98px)';
export const MOBILE_FILE = 'mobile';
/**
 * The file a media block ships as: its own name, or `<name>.media` in a brand that has a theme of that name, whose
 * `<mode>.css` it would otherwise overwrite (#5791). A mode name is a slug, so no theme can take the dotted one.
 */
const mediaFile = (at, name) => (discoverModes(at).includes(name) ? `${name}.media` : name);

/** The modes with a file `<prefix><mode><suffix>` in `inDir`, sorted. The prefix is matched as a literal. */
const modesNamed = (inDir, prefix, suffix) => readdirSync(inDir)
  .filter((f) => f.startsWith(prefix) && f.endsWith(suffix))
  .map((f) => f.slice(prefix.length, -suffix.length))
  .filter((m) => /^[\w-]+$/.test(m))
  .sort();
/** `base` first, then every overlay the engine emits for the brand, sorted. */
export const discoverModes = ([brand, inDir] = HOUSE) => ['base', ...modesNamed(inDir, `${brand}.`, '.overlay.tokens.json')];

/** One stock run of a mode's sources: `css/variables` under `selector`, written to `buildPath/<mode>.css`. */
const runMode = async ([brand, inDir], mode, buildPath, selector, showFileHeader = true) => {
  const sd = new StyleDictionary({
    source: [
      resolve(inDir, `${brand}.web.base.tokens.json`),
      ...(mode === 'base' ? [] : [resolve(inDir, `${brand}.${mode}.overlay.tokens.json`)]),
      // The CSS-only source (#3510): each spring's `linear()` curve, which DTCG has no type for, so the
      // conforming projection above omits it. Stock Style Dictionary has no transform for its type and writes the
      // string as it stands. Every mode reads it, so every block defines the names; none of them varies by mode.
      resolve(inDir, `${brand}.css-only.json`),
    ],
    usesDtcg: true,
    // The overlay overriding the base is the mechanism working; SD reports each override as a collision.
    log: { warnings: 'disabled', verbosity: 'silent' },
    platforms: {
      css: {
        transformGroup: 'css',
        buildPath: `${buildPath}/`,
        files: [{ destination: `${mode}.css`, format: 'css/variables', options: { outputReferences: true, selector, showFileHeader } }],
      },
    },
  });
  await sd.buildAllPlatforms();
  return resolve(buildPath, `${mode}.css`);
};

const buildMode = async (at, mode, systemDir) => {
  const file = await runMode(at, mode, resolve(at[2], at[0]), mode === 'base' ? BASE_SELECTOR : `[data-theme="${mode}"]`);
  const system = SYSTEM_SELECTORS.get(mode);
  if (system) appendFileSync(file, '\n' + readFileSync(await runMode(at, mode, systemDir, system, false), 'utf8'));
  return file;
};

/** One stock run of a `.media.` overlay alone, the base as `include` so its aliases resolve (#4146). */
const runMedia = async ([brand, inDir], overlay, buildPath, selector, showFileHeader = true, file = overlay) => {
  const sd = new StyleDictionary({
    include: [resolve(inDir, `${brand}.web.base.tokens.json`)],
    source: [resolve(inDir, `${brand}.${overlay}.media.tokens.json`)],
    usesDtcg: true,
    log: { warnings: 'disabled', verbosity: 'silent' },
    platforms: {
      css: {
        transformGroup: 'css',
        buildPath: `${buildPath}/`,
        files: [{
          destination: `${file}.css`,
          format: 'css/variables',
          filter: { isSource: true },
          options: { outputReferences: true, selector, showFileHeader, formatting: { commentStyle: 'none' } },
        }],
      },
    },
  });
  await sd.buildAllPlatforms();
  return resolve(buildPath, `${file}.css`);
};

/**
 * `mobile.css` (#4152): the shared rule, then one per mode that has its own phone values. A mode that also applies by
 * system preference (`SYSTEM_SELECTORS`) gets a third, under both queries. Static type has no phone sizes: no file.
 */
const buildMobile = async (at, partsDir) => {
  const [brand, inDir, dist] = at;
  const rules = [];
  if (Object.keys(JSON.parse(readFileSync(resolve(inDir, `${brand}.${MOBILE_FILE}.media.tokens.json`), 'utf8'))).length)
    rules.push([MOBILE_FILE, [MOBILE_QUERY, EVERY_BLOCK]]);
  for (const mode of modesNamed(inDir, `${brand}.${MOBILE_FILE}.`, '.media.tokens.json')) {
    rules.push([`${MOBILE_FILE}.${mode}`, [MOBILE_QUERY, `[data-theme="${mode}"]`]]);
    const system = SYSTEM_SELECTORS.get(mode);
    if (system) rules.push([`${MOBILE_FILE}.${mode}`, [`${MOBILE_QUERY} and ${system[0].slice('@media '.length)}`, system[1]]]);
  }
  if (!rules.length) return [];
  const parts = [];
  for (const [overlay, selector] of rules) parts.push(readFileSync(await runMedia(at, overlay, partsDir, selector, !parts.length), 'utf8'));
  const file = resolve(dist, brand, `${mediaFile(at, MOBILE_FILE)}.css`);
  writeFileSync(file, parts.join('\n'));
  return [file];
};

/** Builds one brand, `[brand, inDir, dist]`, the house brand by default. Returns the joined file's path. */
export const buildShip = async (at = HOUSE) => {
  const [brand, , dist] = at;
  // Only this brand's files: `--out` may be a folder that holds other things.
  rmSync(resolve(dist, brand), { recursive: true, force: true });
  rmSync(resolve(dist, `${brand}.css`), { force: true });
  const systemDir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-ship-system-'));
  const files = [];
  try {
    for (const mode of discoverModes(at)) files.push(await buildMode(at, mode, systemDir));
    // After every theme block, which they tie with on specificity: the phone sizes (#4152), then reduced motion (#4146).
    files.push(...await buildMobile(at, systemDir));
    files.push(await runMedia(at, REDUCED_FILE, resolve(dist, brand), REDUCED_SELECTOR, true, mediaFile(at, REDUCED_FILE)));
  } finally {
    rmSync(systemDir, { recursive: true, force: true });
  }
  writeFileSync(resolve(dist, `${brand}.css`), files.map((f) => readFileSync(f, 'utf8')).join('\n'));
  return resolve(dist, `${brand}.css`);
};

/** `--brand <id> --in <dir> [--out <dir>]`, all optional; `--out` defaults to `dist/`. A brand needs its folder. */
const parseArgs = (argv) => {
  let [brand, inDir, dist] = HOUSE;
  const given = new Map();
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i], value = argv[i + 1];
    if (!['--brand', '--in', '--out'].includes(flag)) throw new Error(`unknown argument ${flag}; it takes --brand <id>, --in <dir> and --out <dir>`);
    if (!value || value.startsWith('--')) throw new Error(`${flag} needs a value`);
    given.set(flag, value);
    i++;
  }
  if (given.has('--brand') && !given.has('--in')) throw new Error('--brand needs --in, the folder that holds that brand\'s emitted files');
  // Not all dots: `.` or `..` would make `buildShip`'s `rmSync(resolve(dist, brand), { recursive: true })` clear
  // `--out` itself or its parent.
  if (given.has('--brand') && !/^(?!\.+$)[\w.-]+$/.test(given.get('--brand'))) throw new Error(`--brand is ${JSON.stringify(given.get('--brand'))}; it takes a brand id, such as harbor`);
  if (given.has('--brand')) brand = given.get('--brand');
  if (given.has('--in')) inDir = resolve(given.get('--in'));
  if (given.has('--out')) dist = resolve(given.get('--out'));
  try { readFileSync(resolve(inDir, `${brand}.web.base.tokens.json`)); }
  catch { throw new Error(`no ${brand}.web.base.tokens.json in ${inDir}; run the engine's cli.ts for the brand first`); }
  return [brand, inDir, dist];
};

if (isEntry()) {
  let at;
  try { at = parseArgs(process.argv.slice(2)); }
  catch (e) { console.error(`sd.ship.mjs: ${e.message}`); process.exit(2); }
  console.error(`built ${await buildShip(at)}`);
}
