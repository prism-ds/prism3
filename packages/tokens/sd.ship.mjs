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
 *   dist/prism3.css                  those files joined in order (`:root` first, the two media blocks last, then every
 *                                    `data-brand` rule), so one import carries every mode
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
 * that mode's own selectors, after the shared one it ties with. In such a file the shared rule names the file's themes
 * rather than any `[data-theme]`, so an unknown name inside a brand keeps that brand's type (#5953). It is joined after every theme block, because it ties
 * with them too, and before reduced motion. A brand that points a motion preset elsewhere on phones (#1756) has that in
 * the same file. Reduced motion still wins in either order: it re-points the steps themselves, which the phone's alias reads.
 * It also takes a preset off its spring, and where phones have a curve of their own for that preset the engine writes
 * `<brand>.reduced-motion.mobile.media.tokens.json`, a last rule in `reduced-motion.css` under both queries.
 *
 * A BRAND WITH A THEME OF THE SAME NAME. A theme called `mobile` or `reduced-motion` keeps `<mode>.css`, and the media
 * block ships beside it as `mobile.media.css` or `reduced-motion.media.css` (`mediaFile`). The joined file holds both.
 * `base.css` is always the light defaults, so a theme called `base` ships as `base.theme.css` (`fileOf`, #5806).
 *
 * BRAND AND COLOR MODE, PICKED SEPARATELY (#4472, docs/47 §3 step 8). A file with an added brand also answers
 * `data-brand="<brand>"` beside `data-theme="light|dark|hc-light|hc-dark"`, each on any element, at any depth. An element
 * that sets either one takes the values of its nearest brand in its nearest mode. The engine says which mode of the file
 * is which brand's which appearance (`<brand>.brands.json`) and what can differ between them
 * (`<brand>.brand-scope.json`). With one brand neither file is written and nothing here runs, so that CSS is the same
 * bytes as before.
 *   - NEAREST needs `@scope`. A plain descendant selector can't say it: in light inside dark, `[data-theme="dark"] X` and
 *     `[data-theme="light"] X` both match, and the later rule wins at any depth. In scopes, the rule whose root is closer
 *     to the element wins, before order is read. Each rule's scope roots are its brand and its mode (`brandSelectors`), so
 *     one rule per brand and appearance covers a mode set inside a brand and a brand set inside a mode.
 *   - TODAY'S RULES DON'T MOVE. Every one keeps its text and its order, and a brand's rule is added after the rules of the
 *     mode it carries, in that mode's file. A browser without `@scope` drops the new rules alone, so
 *     `data-theme="brand-b-dark"` works there as it did.
 *   - A PAGE WITHOUT `data-brand` matches none of them, so a client's own override there still wins as it did.
 *   - ORDER DOESN'T DECIDE between a brand rule and one of today's. They tie on specificity, and a rule in a scope beats
 *     one in none before order is read. That is why the media blocks need brand rules too: today's would lose. The mobile
 *     ones take each theme rule's own selectors, and the reduced-motion one outranks them all.
 *   - A mode's old name (`brand-b-dark`) still picks both on its own element. Below it, `data-brand` takes its appearance.
 *   - A `data-brand` or `data-theme` this file doesn't know is ignored, as today: both names are common on a page.
 *
 * TYPE IN ANOTHER SCRIPT (#5510 PR 8, owner decision Q-RC12 A of 2026-12-24). A brand with Arabic type takes it from the
 * page's language: `lang="ar"`, regional forms such as `ar-EG` included. The engine writes a `scripts.` twin of each file read
 * here, holding the type styles for both scripts under names of this build's own, so every block above sets both. `arabic.css`
 * then has two rules of aliases, which point the real names at one or the other:
 *   - ON, on each element that sets a language, a theme or a brand, where the language is Arabic. Those are the elements that
 *     restate the type; everything under them inherits.
 *   - BACK, on an element in another language inside an Arabic one. Without it that text would inherit Arabic's type.
 * They hold aliases, so the nearest theme, brand and screen size decide the values, and none of them needs a rule here. ON
 * outranks every block that sets the type. With no such brand none of these files exists and nothing here runs.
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
import { existsSync, readdirSync, readFileSync, writeFileSync, appendFileSync, rmSync, mkdtempSync, realpathSync } from 'node:fs';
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
/** The light defaults, where a mode's name goes. No mode can take it, since a mode's name is a slug: `base` stood here,
 *  and a brand with a theme named `base` lost that theme and got the defaults twice (#5806). */
const DEFAULTS = ':root';
/** The file a mode ships as. `base.css` is the defaults', so a theme named `base` takes a dotted name of its own. */
const fileOf = (mode) => (mode === DEFAULTS ? 'base' : mode === 'base' ? 'base.theme' : mode);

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
/** The light defaults first, then every overlay the engine emits for the brand, sorted. */
export const discoverModes = ([brand, inDir] = HOUSE) => [DEFAULTS, ...modesNamed(inDir, `${brand}.`, '.overlay.tokens.json')];

/** The file's brands, `[{ name, modes }]`, its own first (#4472). None for a file with one brand. */
const brandsOf = ([brand, inDir]) => {
  try { return JSON.parse(readFileSync(resolve(inDir, `${brand}.brands.json`), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return []; throw e; }
};
/** Each file's own path, then its `scripts.` twin's where the brand has one (#5510). A mode whose phone sizes differ in a script
 *  alone has only the twin. */
const withScripts = ([brand, inDir], names) => names.flatMap((n) => [`${brand}.${n}`, `${brand}.scripts.${n}`]).map((n) => resolve(inDir, n)).filter((f) => existsSync(f));
/** The brand's scripts, `[{ name, lang }]` (#5510). None for a brand with Latin type alone. */
const scriptsOf = ([brand, inDir]) => { const f = resolve(inDir, `${brand}.scripts.json`); return existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : []; };
const isTheme = (mode) => `[data-theme="${mode}"]`;
const isBrand = (b) => `[data-brand="${b.name}"]`;
/**
 * Every rule a mode's file adds for `data-brand`, as `[brand, appearance, selectors]` with `selectors` the stock nested
 * `selector` each is written under (#4472). See BRAND AND COLOR MODE above. `:where()` keeps the first three at one
 * attribute's specificity, today's theme rules' own.
 */
const brandSelectors = (at, mode) => {
  const brands = brandsOf(at);
  const known = ['light', ...discoverModes(at).slice(1), ...brands.flatMap((b) => Object.keys(b.modes))];
  const anyTheme = [...new Set(known)].map(isTheme).join(', ');
  const appearances = [...new Set(brands.flatMap((b) => Object.keys(b.modes)))];
  return brands.flatMap((b) => Object.keys(b.modes).filter((a) => b.modes[a] === (mode === DEFAULTS ? 'light' : mode)).flatMap((a) => {
    // A brand without one of the file's appearances shows its light there, as a page does for a mode the file hasn't.
    const mine = [a, ...(a === 'light' ? appearances.filter((x) => !(x in b.modes)) : [])];
    const themed = `:is(${[...new Set(mine.flatMap((x) => [x, ...brands.flatMap((o) => o.modes[x] ?? [])]))].map(isTheme).join(', ')})`;
    const picks = mine.map(isTheme).join(', ');
    const notThemed = `:where(:not(${anyTheme}, :is(${anyTheme}) *))`;
    const selectors = [
      // The mode set here, its brand above or on the same element.
      `:where(:scope${isBrand(b)}) :is(${picks})`,
      `:scope:is(${picks}):where(${isBrand(b)})`,
      // The brand set here, its mode above. Not beside a mode of its own, where the two lines above or an old name decide.
      `:where(:scope${themed}) ${isBrand(b)}:not(:where(${anyTheme}))`,
      // The brand set here, and no mode at all: the light default. Two attributes strong, as today's phone rule for a page
      // with no mode is (`:root:not([data-theme])`), so on the page itself the brand's phone sizes win.
      ...(a === 'light' ? [`:scope${isBrand(b)}${notThemed}`] : []),
    ];
    const rules = [[b, a, [`@scope (${isBrand(b)}, ${themed})`, selectors.join(', ')]]];
    // The dark a page takes from the system (#4140), one stronger than the light default it replaces.
    const system = SYSTEM_SELECTORS.get(a);
    if (system && discoverModes(at).includes(a)) rules.push([b, a, [system[0], `@scope (${isBrand(b)})`, `:scope:scope${isBrand(b)}:where(${system[1]}, ${system[1]} *)${notThemed}`]]);
    return rules;
  }));
};

/** One stock run of a mode's sources: `css/variables` under `selector`, written to `buildPath`, as `fileOf` names it. */
const runMode = async (at, mode, buildPath, selector, showFileHeader = true) => {
  const [brand, inDir] = at;
  const sd = new StyleDictionary({
    source: [
      ...withScripts(at, ['web.base.tokens.json', ...(mode === DEFAULTS ? [] : [`${mode}.overlay.tokens.json`])]),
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
        files: [{ destination: `${fileOf(mode)}.css`, format: 'css/variables', options: { outputReferences: true, selector, showFileHeader } }],
      },
    },
  });
  await sd.buildAllPlatforms();
  return resolve(buildPath, `${fileOf(mode)}.css`);
};

const buildMode = async (at, mode, systemDir) => {
  const file = await runMode(at, mode, resolve(at[2], at[0]), mode === DEFAULTS ? BASE_SELECTOR : `[data-theme="${mode}"]`);
  const system = SYSTEM_SELECTORS.get(mode);
  if (system) appendFileSync(file, '\n' + readFileSync(await runMode(at, mode, systemDir, system, false), 'utf8'));
  // The brand rules (#4472): what can differ between brands and appearances, as this mode has it.
  for (const [, , selector] of brandSelectors(at, mode)) {
    const overlays = ['brand-scope.json', ...(mode === DEFAULTS ? [] : [`${mode}.overlay.tokens.json`])];
    appendFileSync(file, '\n' + readFileSync(await runMedia(at, overlays, systemDir, selector, false, `${fileOf(mode)}.brand`), 'utf8'));
  }
  return file;
};

/** One stock run of some overlays alone, each a file's name after the brand, the last to set a name winning. The base
 *  rides as `include` so their aliases resolve (#4146). */
const runMedia = async (at, overlays, buildPath, selector, showFileHeader, file) => {
  const [brand, inDir] = at;
  const sd = new StyleDictionary({
    include: [...withScripts(at, ['web.base.tokens.json']), resolve(inDir, `${brand}.css-only.json`)],
    source: withScripts(at, overlays),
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
  // Where a mode has phone values of its own, an element inside it whose `data-theme` the file doesn't know has to keep
  // them, so the shared rule names the file's themes instead of matching any (#5953). Elsewhere the values are the same.
  // A mode has them when its values differ in any of the brand's scripts (#5510).
  const own = [...new Set([brand, `${brand}.scripts`].flatMap((b) => modesNamed(inDir, `${b}.${MOBILE_FILE}.`, '.media.tokens.json')))].sort();
  const shared = own.length ? [':root', ':root:not([data-theme])', ...['light', ...discoverModes(at).slice(1)].map(isTheme)].join(', ') : EVERY_BLOCK;
  if (Object.keys(JSON.parse(readFileSync(resolve(inDir, `${brand}.${MOBILE_FILE}.media.tokens.json`), 'utf8'))).length)
    rules.push([MOBILE_FILE, [MOBILE_QUERY, shared]]);
  for (const mode of own) {
    rules.push([`${MOBILE_FILE}.${mode}`, [MOBILE_QUERY, `[data-theme="${mode}"]`]]);
    const system = SYSTEM_SELECTORS.get(mode);
    if (system) rules.push([`${MOBILE_FILE}.${mode}`, [`${MOBILE_QUERY} and ${system[0].slice('@media '.length)}`, system[1]]]);
  }
  if (!rules.length) return [];
  const parts = [];
  const file = (overlay) => `${overlay}.media.tokens.json`;
  const add = async (overlays, selector) => { parts.push(readFileSync(await runMedia(at, overlays, partsDir, selector, !parts.length, MOBILE_FILE), 'utf8')); };
  for (const [overlay, selector] of rules) await add([file(overlay)], selector);
  // The brand rules (#4472): a brand's whole phone set in each of its modes, under the selectors its theme rule takes.
  for (const mode of discoverModes(at)) for (const [, , selector] of brandSelectors(at, mode)) {
    const [query, ...rest] = selector[0].startsWith('@media ') ? selector : ['', ...selector];
    await add([file(MOBILE_FILE), ...(own.includes(mode) ? [file(`${MOBILE_FILE}.${mode}`)] : [])],
      [query ? `${MOBILE_QUERY} and ${query.slice('@media '.length)}` : MOBILE_QUERY, ...rest]);
  }
  const out = resolve(dist, brand, `${mediaFile(at, MOBILE_FILE)}.css`);
  writeFileSync(out, parts.join('\n'));
  return [out];
};

/**
 * `reduced-motion.css` (#4146), and in a file with an added brand a second rule for its `data-brand` rules (#4472). It
 * matches every element that sets a brand, and every one inside it that sets a mode, at the specificity of the brands'
 * system-dark rules, the highest of them, so coming last it wins over all of them.
 */
const buildReduced = async (at, partsDir) => {
  const overlay = `${REDUCED_FILE}.media.tokens.json`;
  const file = await runMedia(at, [overlay], resolve(at[2], at[0]), REDUCED_SELECTOR, true, mediaFile(at, REDUCED_FILE));
  const brands = brandsOf(at);
  if (brands.length) {
    const roots = brands.map(isBrand).join(', ');
    const selector = [REDUCED_SELECTOR[0], `@scope (${roots})`, `:scope:scope:scope, :scope:scope [data-theme]`];
    appendFileSync(file, '\n' + readFileSync(await runMedia(at, [overlay], partsDir, selector, false, REDUCED_FILE), 'utf8'));
  }
  // A phone under reduced motion (#1756), in a brand that needs it: the same rules again, under both queries.
  const both = `${REDUCED_FILE}.${MOBILE_FILE}.media.tokens.json`;
  if (existsSync(resolve(at[1], `${at[0]}.${both}`))) {
    const query = `${MOBILE_QUERY} and ${REDUCED_SELECTOR[0].slice('@media '.length)}`;
    for (const rest of [[EVERY_BLOCK], ...(brands.length ? [[`@scope (${brands.map(isBrand).join(', ')})`, `:scope:scope:scope, :scope:scope [data-theme]`]] : [])])
      appendFileSync(file, '\n' + readFileSync(await runMedia(at, [both], partsDir, [query, ...rest], false, REDUCED_FILE), 'utf8'));
  }
  return file;
};

/** `<script>.css` (#5510): the two rules that pick a script's type by the page's language. See the header. */
const buildScripts = async (at, partsDir) => {
  const brands = brandsOf(at).length > 0, files = [];
  for (const { name, lang } of scriptsOf(at)) {
    // As strong as the strongest block that sets the type, `:root:not([data-theme])`, and after it; and on an element that sets a
    // brand, one stronger than its system-dark rule's three attributes. Only there, so an app's own `:root:lang(ar)` wins elsewhere.
    const is = `:lang(${lang})`;
    const on = [`:is(:root, [data-theme], [lang])${is}`, ...(brands ? [`[data-brand]${is.repeat(3)}`] : [])].join(', '), back = `:lang(${lang}) [lang]:not(:lang(${lang}))`;
    const file = await runMedia(at, [`scripts.${name}.tokens.json`], resolve(at[2], at[0]), on, true, mediaFile(at, name));
    appendFileSync(file, '\n' + readFileSync(await runMedia(at, ['scripts.latin.tokens.json'], partsDir, back, false, name), 'utf8'));
    files.push(file);
  }
  return files;
};

/** Where each brand rule starts in a finished file, a media query around it included. */
const BRAND_RULE = /\n(?=(?:@media [^{]*\{\s*)?@scope )/;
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
    files.push(...await buildScripts(at, systemDir));
    files.push(await buildReduced(at, systemDir));
  } finally {
    rmSync(systemDir, { recursive: true, force: true });
  }
  // The brand rules go together after everything else, in the order they had: each is nearly the last one again, which gzip
  // only sees when they are close (about 6 KB for the house brand).
  const parts = files.map((f) => readFileSync(f, 'utf8').split(BRAND_RULE));
  writeFileSync(resolve(dist, `${brand}.css`), [...parts.map(([own]) => own), ...parts.flatMap(([, ...rules]) => rules)].join('\n'));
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
