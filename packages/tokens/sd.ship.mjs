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
 *   dist/prism3/reduced-motion.css   the reduced-motion block (#4146), below
 *   dist/prism3.css                  those files joined in order (`:root` first, reduced motion last), so one import
 *                                    carries every mode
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
 * Joining finished files is file plumbing after Style Dictionary has run, not a format: no client runs it.
 * Modes are discovered from the engine's `out/`, so a new overlay ships the day it is emitted;
 * `check-package.mjs` asserts the promised ones by name.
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

/** The reduced-motion block (#4146): the stock nested `selector`, and the file it ships as. See the header. */
const REDUCED_SELECTOR = ['@media (prefers-reduced-motion: reduce)', ':root, :root:not([data-theme]), [data-theme]'];
export const REDUCED_FILE = 'reduced-motion';

/** `base` first, then every overlay the engine emits for the brand, sorted. */
export const discoverModes = () => [
  'base',
  ...readdirSync(OUT_ROOT)
    .map((f) => f.match(new RegExp(`^${BRAND}\\.([\\w-]+)\\.overlay\\.tokens\\.json$`))?.[1])
    .filter(Boolean)
    .sort(),
];

/** One stock run of a mode's sources: `css/variables` under `selector`, written to `buildPath/<mode>.css`. */
const runMode = async (mode, buildPath, selector, showFileHeader = true) => {
  const sd = new StyleDictionary({
    source: [
      resolve(OUT_ROOT, `${BRAND}.web.base.tokens.json`),
      ...(mode === 'base' ? [] : [resolve(OUT_ROOT, `${BRAND}.${mode}.overlay.tokens.json`)]),
      // The CSS-only source (#3510): each spring's `linear()` curve, which DTCG has no type for, so the
      // conforming projection above omits it. Stock Style Dictionary has no transform for its type and writes the
      // string as it stands. Every mode reads it, so every block defines the names; none of them varies by mode.
      resolve(OUT_ROOT, `${BRAND}.css-only.json`),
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

const buildMode = async (mode, systemDir) => {
  const file = await runMode(mode, resolve(DIST, BRAND), mode === 'base' ? BASE_SELECTOR : `[data-theme="${mode}"]`);
  const system = SYSTEM_SELECTORS.get(mode);
  if (system) appendFileSync(file, '\n' + readFileSync(await runMode(mode, systemDir, system, false), 'utf8'));
  return file;
};

/** One stock run of the reduced-motion overlay alone, the base as `include` so its aliases resolve (#4146). */
const buildReducedMotion = async () => {
  const sd = new StyleDictionary({
    include: [resolve(OUT_ROOT, `${BRAND}.web.base.tokens.json`)],
    source: [resolve(OUT_ROOT, `${BRAND}.reduced-motion.media.tokens.json`)],
    usesDtcg: true,
    log: { warnings: 'disabled', verbosity: 'silent' },
    platforms: {
      css: {
        transformGroup: 'css',
        buildPath: `${resolve(DIST, BRAND)}/`,
        files: [{
          destination: `${REDUCED_FILE}.css`,
          format: 'css/variables',
          filter: { isSource: true },
          options: { outputReferences: true, selector: REDUCED_SELECTOR, formatting: { commentStyle: 'none' } },
        }],
      },
    },
  });
  await sd.buildAllPlatforms();
  return resolve(DIST, BRAND, `${REDUCED_FILE}.css`);
};

export const buildShip = async () => {
  rmSync(DIST, { recursive: true, force: true });
  const systemDir = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-ship-system-'));
  const files = [];
  try {
    for (const mode of discoverModes()) files.push(await buildMode(mode, systemDir));
    // LAST (#4146): the reduced-motion block wins over every block above it, at equal or higher specificity.
    files.push(await buildReducedMotion());
  } finally {
    rmSync(systemDir, { recursive: true, force: true });
  }
  writeFileSync(resolve(DIST, `${BRAND}.css`), files.map((f) => readFileSync(f, 'utf8')).join('\n'));
  return resolve(DIST, `${BRAND}.css`);
};

if (isEntry()) {
  console.error(`built ${await buildShip()}`);
}
