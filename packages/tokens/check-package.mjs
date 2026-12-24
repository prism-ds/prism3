/**
 * PACKAGE GATE — does the shippable `@prism3/tokens` install, and does what installs define the
 * guaranteed token names in every mode? (#3408 S1, `docs/35` §9.3.)
 *
 * It tests the package the way a client gets it, not the build directory: `npm pack` (which runs the
 * `prepack` build), then `npm install <tarball>` into a temp folder OUTSIDE the repo (Q84 A: a local
 * tarball, no registry), then resolve the CSS through the installed package's `exports`.
 *
 * THE ORACLE IS INDEPENDENT OF THE BUILD (`docs/34`). The names come from
 * `packages/engine/schema/token-contract.json` — the guaranteed name surface, which only
 * `token-contract.ts --accept` rewrites and the build never reads. The prefix `--pds3-` and the promised
 * mode blocks are written down here, as the owner decided them (Q98 A; the `[data-theme]` modes), not
 * read off the build. So renaming the prefix or dropping a mode in `sd.ship.mjs` fails here by name.
 *
 * Which contract names: every guaranteed name with a DTCG `$type`, by this gate's own copy of the spec
 * list, plus every guaranteed name of a type the package promises as CSS though DTCG has no type for it
 * (`CSS_TYPES`: today `linearEasing`, each spring's `linear()` curve, #3510). Any other non-DTCG type (today
 * `spring`, whose damping and stiffness no CSS property holds) is not in the package by design (#642); the
 * exclusion is printed, not hidden.
 *
 * Mapping a contract key to a CSS name is stock Style Dictionary's `name/kebab` over the `pds3` root:
 * `color.text.primary` → `--pds3-color-text-primary`. Written out here as `.` → `-`, not by calling
 * Style Dictionary, so the build's naming is checked rather than repeated.
 *
 * [VALUE] (#3563): every guaranteed name's declaration in each block equals the engine's value for that
 * mode. Names alone passed a dark block built from the hc-dark overlay, and every color rewritten to red.
 * The expected values come from `packages/engine/out/prism3.tokens.json`, the full tree with each leaf's
 * per-mode values under `$extensions.prism3.modes`. The build reads the base and overlay projections and
 * never this file, so the two are separate emissions of the same engine run. A mode the leaf does not
 * list takes its base `$value`, which is what an overlay that omits the leaf leaves in place.
 * The comparison ignores spelling, not content or order. Both sides are cut into atoms (a `{a.b}` alias is
 * `var(--pds3-a-b)`, a color is its RGBA however it is written, 8-bit channels and alpha to three decimals,
 * a time is its length in ms whether written `200ms` or `0.2s`, quotes and `cubic-bezier( )` are
 * dropped, and the CSS is split on space, `,` and `/`), and the two lists must be equal IN ORDER. So the
 * engine's side is laid out in the order CSS writes each composite, written down here (`CSS_ORDER`):
 * a cubic-bezier's four numbers as they stand, each shadow layer in turn as `[inset] offsetX offsetY blur
 * spread color`, a transition as `duration timingFunction delay`, a border as `width style color`, and a
 * typography value as the `font` shorthand, `fontStyle fontWeight fontSize/lineHeight fontFamily`
 * (`FONT_SHORTHAND`; `letterSpacing` and `textDecoration` cannot ride in it). A composite type with no
 * order written down, or a field the order does not name, fails rather than being compared loosely.
 * What the split still loses: the separators themselves (`,` between shadow layers, `/` in the shorthand).
 *
 * [FALLBACK] (#4155): every typeface primitive (`--pds3-core-font-typeface-*`) in every block ends in a CSS
 * generic family, so a face that does not load falls back to its kind (sans-serif, monospace, …), not to the
 * browser default. The generic list is this gate's own transcription of CSS Fonts 4 §4.1.1. For [VALUE], a
 * `fontFamily` leaf's engine value is its `$value` followed by its `fallbackStack`, the stack the engine
 * curates in the tree and the web base (`<brand>.web.base.tokens.json`, the one `sd.ship.mjs` builds from)
 * carries as the DTCG array form. The platform-neutral base stays single-family; `test.ts` holds that side.
 *
 * [OWN FILE] (#3877): each block also ships alone at `@prism3/tokens/prism3/<mode>.css`, and each of those
 * files runs the same [NAMES], [PREFIX], [VALUE] and [MODE] arms against the contract and the tree, not
 * against the joined file. Only the selector was checked before, so an empty `[data-theme="dark"] {}` passed.
 *
 * [BLOCK] `[data-theme="light"]` (#4135): the light defaults are reachable by attribute too, not only on
 * `:root`, so `<section data-theme="light">` inside `<html data-theme="dark">` switches back. It is the
 * base rule's second selector, so it is held to the base values, and `base.css` holds that one rule.
 *
 * [REDUCED] (#4146, owner decisions A): the package follows `prefers-reduced-motion`. The installed CSS holds one rule
 * under `@media (prefers-reduced-motion: reduce)` on the selectors written below (`REDUCED_SELECTORS`), and it:
 *   - re-points EXACTLY the expected names, each to its reduced twin: every guaranteed `motion.duration.<role>`
 *     except `spin` and `sweep` (`REDUCED_KEPT`, the owner's carve-out) → `var(--pds3-motion-duration-reduced-<role>)`,
 *     and every guaranteed `motion.preset.….duration` with a guaranteed `duration-reduced` beside it → that twin.
 *     The names come from the contract, not the build, so a dropped role or an extra name fails;
 *   - points at twins the base defines, at least one of them shorter than its full duration in the engine's tree (so
 *     the block reduces something and is not a copy);
 *   - is the LAST rule in `prism3.css`, at a specificity no other rule beats, so it wins wherever a block restates
 *     the durations (the cascade rule: equal specificity, later wins);
 *   - ships alone at `@prism3/tokens/prism3/reduced-motion.css`, holding that one rule.
 *
 * [MOBILE] (#4152, owner decisions of 2026-11-19 and 2026-12-22): on a phone each fluid type style takes its phone size.
 * The installed CSS holds the rules written below (`MOBILE_BLOCKS`), all under the owner's `@media (max-width: 767.98px)`:
 * one for every block, and one for each mode whose type styles differ from the light ones. The value each promised
 * block ends up with on a phone (its own mobile rule's, or the shared one's) is the engine's for that mode with its
 * `fontSize` at `responsive.min.ref`, read from the full tree's `$extensions`, which the build never reads. The rules
 * set those styles and nothing else, come after every theme block, and no theme block outranks them. `mobile.css` holds
 * the same rules alone. What Chromium does with them, at the edge and at a zoomed width, is `lint-mobile-type.ts`'s.
 *
 * [SECOND BRAND] (#5117, owner decision A on #4180): the same stock build makes the full token CSS for any brand
 * (`sd.ship.mjs --brand <id> --in <dir> --out <dir>`, which `cli.ts --css` and `export_theme` `include: ["css"]` run).
 * So it is run here for `harbor`, a committed example brand that is not the house brand, from the engine's committed
 * `out/`, and its joined file is held to the same [NAMES], [PREFIX], [VALUE], [FALLBACK] and [MODE] arms in every
 * block, and to the [REDUCED] rule. Its oracle is written down here, as the house brand's is (`SECOND_BRAND`): the
 * prefix its root gives (`--hds-`), its promised blocks (its modes are the three it declares, no Brand B), and its own
 * tree for the values. The names are the same contract, because the guaranteed surface is brand-neutral. So a build
 * that drops a mode, renames the root or loses a contract name fails here by name, for a brand nobody ships as a
 * package.
 *
 * [BRAND] (#4472, docs/47 §3 step 8): a file with an added brand also answers `data-brand`. The rules that do it sit in
 * `@scope`, one per brand and appearance (`BRANDS`, written here). They are cut out before any arm above reads the CSS,
 * so those arms hold today's rules exactly as before. Then each brand rule is held to the engine's tree: it sets every
 * guaranteed name whose value the tree varies by mode, and each name it sets has that mode's value. The file with one
 * brand, harbor, has none of them. Which rule an element gets, nested and in every medium, is `lint-brand-css.ts`'s.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync, realpathSync, symlinkSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { resolve, dirname, join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(here, '../..');
const CONTRACT = resolve(REPO, 'packages/engine/schema/token-contract.json');
/** The [VALUE] oracle: the engine's full tree, per-mode values included. The build never reads it. */
const TREE = resolve(REPO, 'packages/engine/out/prism3.tokens.json');
/** The fields the CSS `font` shorthand carries (CSS Fonts 4 §2.8), in the shorthand's order, so a typography value is compared on these. */
const FONT_SHORTHAND = ['fontStyle', 'fontWeight', 'fontSize', 'lineHeight', 'fontFamily'];
/** Each composite DTCG type's fields in the order its CSS value writes them. A shadow's `inset` is a keyword, not a value. */
const CSS_ORDER = {
  shadow: ['inset', 'offsetX', 'offsetY', 'blur', 'spread', 'color'],
  transition: ['duration', 'timingFunction', 'delay'],
  border: ['width', 'style', 'color'],
  typography: FONT_SHORTHAND,
};

/** CSS Fonts 4 §4.1.1's generic family names — the [FALLBACK] arm's own list (#4155). */
const GENERIC_FAMILIES = new Set(['serif', 'sans-serif', 'monospace', 'cursive', 'fantasy', 'system-ui', 'ui-serif',
  'ui-sans-serif', 'ui-monospace', 'ui-rounded', 'math', 'emoji', 'fangsong']);
/** The system-preference query the dark values also apply under (#4140), written here, not read off the build. */
const SYSTEM_DARK = '@media (prefers-color-scheme: dark)';
/** The reduced-motion block (#4146), written here, not read off the build: the query, its selectors, its own file. */
const REDUCED_QUERY = '@media (prefers-reduced-motion: reduce)';
const REDUCED_SELECTORS = [':root', ':root:not([data-theme])', '[data-theme]'];
const REDUCED_FILE = '@prism3/tokens/prism3/reduced-motion.css';
/** The duration roles the reduced block leaves alone (owner, #4146): looping indicators keep their own twins. */
const REDUCED_KEPT = new Set(['spin', 'sweep']);
/** The mobile rules (#4152), written here, not read off the build: the query, and per brand each rule's selectors with the
 *  mode it is for (null: every block). Brand B is italic where the light default is upright, so it has rules of its own. */
const MOBILE_QUERY = '@media (max-width: 767.98px)';
const MOBILE_SHARED = [[':root', null], [':root:not([data-theme])', null], ['[data-theme]', null]];
const MOBILE_BLOCKS = {
  // Named, not any `[data-theme]`: an unknown name inside Brand B keeps Brand B's italic (#5953).
  prism3: [...MOBILE_SHARED.slice(0, 2), ...['light', 'dark', 'hc-dark', 'hc-light'].map((m) => [`[data-theme="${m}"]`, null]), ['[data-theme="brand-b-dark"]', 'brand-b-dark'], ['[data-theme="brand-b-hc-dark"]', 'brand-b-hc-dark'],
    ['[data-theme="brand-b-hc-light"]', 'brand-b-hc-light'], ['[data-theme="brand-b-light"]', 'brand-b-light']],
  harbor: MOBILE_SHARED,
};
const MOBILE_FILE = '@prism3/tokens/prism3/mobile.css';
/** The house brand's `data-brand` names (#4472), written here: each appearance's mode in the tree ('base' is light). */
const BRANDS = {
  prism3: { light: 'base', dark: 'dark', 'hc-light': 'hc-light', 'hc-dark': 'hc-dark' },
  'brand-b': { light: 'brand-b-light', dark: 'brand-b-dark', 'hc-light': 'brand-b-hc-light', 'hc-dark': 'brand-b-hc-dark' },
};
/** The decided prefix (Q98 A): stock Style Dictionary's root-prefixed names. */
const PREFIX = '--pds3-';
/**
 * The second brand (#5117), written down here, not read off the build: the id, the prefix its DTCG root gives under
 * stock Style Dictionary (`hds`, from `examples/harbor.design.md`), its tree for [VALUE], and the selectors its CSS
 * promises, each with its mode. Harbor declares dark, hc-dark and hc-light, and no Brand B.
 */
const SECOND_BRAND = {
  id: 'harbor',
  prefix: '--hds-',
  root: 'hds',
  tree: resolve(REPO, 'packages/engine/out/harbor.tokens.json'),
  blocks: [
    [':root', 'base'], ['[data-theme="light"]', 'base'],
    ['[data-theme="dark"]', 'dark'], ['[data-theme="hc-dark"]', 'hc-dark'], ['[data-theme="hc-light"]', 'hc-light'],
    ['@media (prefers-color-scheme: dark) :root:not([data-theme])', 'dark'],
  ],
};
/**
 * The selectors the package promises, by name, each with the mode whose values it must hold: the light
 * defaults on `:root` AND on `[data-theme="light"]` (#4135 — without the second, a light section inside a
 * `data-theme="dark"` page matched no rule and kept the dark values), then each theme mode.
 */
const PROMISED_BLOCKS = [
  [':root', 'base'], ['[data-theme="light"]', 'base'],
  ['[data-theme="dark"]', 'dark'], ['[data-theme="hc-dark"]', 'hc-dark'], ['[data-theme="hc-light"]', 'hc-light'],
  // #1729: the default theme's Brand B, a second brand in the same file: since #4472 a brand, its light and dark modes.
  ['[data-theme="brand-b-light"]', 'brand-b-light'], ['[data-theme="brand-b-dark"]', 'brand-b-dark'],
  ['[data-theme="brand-b-hc-light"]', 'brand-b-hc-light'], ['[data-theme="brand-b-hc-dark"]', 'brand-b-hc-dark'],
  // #4140 (owner decision A): a page that sets no `data-theme` follows the OS into dark, and `dark.css` carries it.
  [`${SYSTEM_DARK} :root:not([data-theme])`, 'dark'],
];
/** The rule a promised selector belongs to: a nested `@media` block is a rule of its own; the rest share one per mode. */
const ruleOf = ([sel, mode]) => (sel.startsWith('@media') ? sel : mode);
/** How many rules the CSS holds: one per mode, since the two light selectors share one rule, plus each `@media` block. */
const PROMISED_RULES = new Set(PROMISED_BLOCKS.map(ruleOf)).size;
/** What `npm pack` may put in the tarball: the shippable CSS, the README, and the manifest npm always adds. */
const ALLOWED_FILE = /^(package\.json|README\.md|dist\/prism3\.css|dist\/prism3\/[\w-]+\.css)$/;
/** The DTCG spec's types — this gate's own transcription, as in `check-consumability.mjs` (docs/34). */
const DTCG_TYPES = new Set([
  'color', 'dimension', 'fontFamily', 'fontWeight', 'duration', 'cubicBezier', 'number',
  'strokeStyle', 'border', 'transition', 'shadow', 'gradient', 'typography',
]);
/**
 * The custom types the package promises as CSS (#3510, owner Q-SP1 E: each spring ships as a `linear()` curve and
 * its settle time). Written here, not imported from the engine's `CSS_ONLY_TYPES`: taken from the build's side, a
 * type the engine stopped emitting would leave this list too, and its names would drop out of the check unseen.
 */
const CSS_TYPES = new Set(['linearEasing']);
/** Whether the package promises a guaranteed name of this type. */
const shipped = (t) => DTCG_TYPES.has(t) || CSS_TYPES.has(t);

const fail = [];
const ok = (cond, label) => { console.log(`  ${cond ? '✓' : '✗'} ${label}`); if (!cond) fail.push(label); };

/**
 * The `data-brand` rules cut out of a CSS file (#4472): `plain` is the file without them, `scoped` each one as its
 * `@media` query (or ''), its `@scope` prelude, its selector and its declarations. Read by brace depth, comments first.
 */
const cutScoped = (css) => {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const scoped = [];
  let plain = '', start = 0, depth = 0, open = 0;
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '{' && depth++ === 0) open = start;
    if (src[i] !== '}' || --depth !== 0) continue;
    const rule = src.slice(open, i + 1);
    const m = /^\s*(@media[^{]*)?\{?\s*(@scope[^{]*)\{([^{}]*)\{([^{}]*)\}/.exec(rule);
    if (m) scoped.push({ query: (m[1] ?? '').trim(), scope: m[2].trim(), sel: m[3].trim(), vars: Object.fromEntries([...m[4].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)].map((d) => [d[1], d[2].trim()])) });
    else plain += rule;
    start = i + 1;
  }
  return { plain, scoped };
};

/**
 * Blocks in a CSS file: selector → { name → value }, with a selector list (`a, b { … }`) read as each of
 * its selectors holding the rule's declarations (#4135). Also the number of rules. Comments and the `data-brand` rules
 * are cut first.
 */
const readBlocks = (css) => {
  const blocks = new Map();
  let rules = 0;
  // A nested `@media (…) { sel { … } }` block (#4140) is read as the selector `@media (…) sel`, then cut out, so the
  // flat pass below never sees its braces.
  const src = cutScoped(css).plain.replace(/(@media[^{]+)\{\s*([^{}]+)\{([^}]*)\}\s*\}/g, (_, q, sel, body) => {
    rules++;
    const vars = {};
    for (const d of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
    for (const one of sel.split(',').map((x) => x.trim()).filter(Boolean)) blocks.set(`${q.trim()} ${one}`, vars);
    return '';
  });
  for (const m of src.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    rules++;
    for (const sel of m[1].split(',').map((x) => x.trim()).filter(Boolean)) {
      const vars = blocks.get(sel) ?? {};
      for (const d of m[2].matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) vars[d[1]] = d[2].trim();
      blocks.set(sel, vars);
    }
  }
  blocks.rules = rules;
  return blocks;
};

/**
 * The top-level rules of a CSS file in source order (#4146): each `{ query, sels }`, where `query` is the `@media`
 * prelude of a nested rule (or '') and `sels` the selector list of the rule inside. A depth count over the braces,
 * comments and the `data-brand` rules cut first; declarations hold no braces in this package.
 */
const ruleOrder = (css) => {
  const src = cutScoped(css).plain;
  const out = [];
  let depth = 0, start = 0, query = '';
  for (let i = 0; i < src.length; i++) {
    if (src[i] === '{') {
      const prelude = src.slice(start, i).trim();
      if (depth === 0 && prelude.startsWith('@media')) query = prelude;
      else if (depth === 0 || (depth === 1 && query)) out.push({ query: depth === 0 ? '' : query, sels: prelude.split(',').map((x) => x.trim()).filter(Boolean) });
      depth++; start = i + 1;
    } else if (src[i] === '}') {
      depth--; start = i + 1;
      if (depth === 0) query = '';
    } else if (src[i] === ';' ) start = i + 1;
  }
  return out;
};
/** A selector's specificity as [ids, classes/attributes/pseudo-classes, types], `:not(x)` counting as `x` (Selectors 4
 *  §17). Enough for the selectors this package writes (`:root`, attribute selectors, `:not`); not a general parser. */
const specificity = (sel) => {
  let s = sel, a = 0, b = 0, c = 0;
  s = s.replace(/:not\(([^()]*)\)/g, (_, x) => { const [xa, xb, xc] = specificity(x); a += xa; b += xb; c += xc; return ' '; });
  a += (s.match(/#[\w-]+/g) ?? []).length;
  b += (s.match(/\[[^\]]*\]|\.[\w-]+|:(?!:)[\w-]+/g) ?? []).length;
  c += (s.replace(/\[[^\]]*\]/g, ' ').match(/(^|[\s>+~])[a-z][\w-]*/gi) ?? []).length;
  return [a, b, c];
};
const cmpSpec = (x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];

/** A value as an ordered list of atoms, so spelling differences fall away and content and order differences stay. */
// Alpha to three decimals, the precision an 8-bit alpha needs: 0x1a is 0.102. Two decimals read 0.1 as equal to it, so
// Style Dictionary 5.5.0's rounded alphas passed.
const rgba = (r, g, b, a) => `rgba:${[r, g, b].map((x) => Math.round(Number(x))).join('_')}_${Math.round(Number(a) * 1000) / 1000}`;
const atom = (x) => {
  const t = x.replace(/^['"]|['"]$/g, '');
  // A time, in ms: the engine writes `200ms` and stock Style Dictionary 5.7.0 and later writes `0.2s` (owner decision C1).
  const time = /^(\d*\.?\d+)(ms|s)$/i.exec(t);
  if (time) return `time:${Math.round(Number(time[1]) * (time[2].toLowerCase() === 's' ? 1000 : 1) * 1e6) / 1e6}ms`;
  const h = /^#([0-9a-f]{3,8})$/i.exec(t)?.[1];
  if (!h || ![3, 4, 6, 8].includes(h.length)) return t.toLowerCase();
  const full = h.length <= 4 ? [...h].map((c) => c + c).join('') : h;
  const n = (i) => parseInt(full.slice(i, i + 2), 16);
  return rgba(n(0), n(2), n(4), full.length === 8 ? n(6) / 255 : 1);
};
/**
 * The engine's side, in CSS order: a `{a.b}` alias is `var(--pds3-a-b)`, a number its digits, a list its
 * items in turn (cubic-bezier numbers, shadow layers, a font stack), a composite its fields in `CSS_ORDER`.
 */
const expectedAtoms = (v, type) => {
  if (typeof v === 'number') return [String(v)];
  if (type === 'linearEasing' && typeof v === 'string') {
    const stops = /^linear\((.*)\)$/.exec(v);
    return stops ? ['linear', ...stops[1].split(/[\s,]+/).filter(Boolean)] : [`<not a linear() curve: ${v}>`];
  }
  if (typeof v === 'string') {
    const alias = /^\{([^}]+)\}$/.exec(v);
    return alias ? [`var(--${alias[1].replaceAll('.', '-')})`] : v.split(/\s+/).filter(Boolean);
  }
  if (Array.isArray(v)) return v.flatMap((x) => expectedAtoms(x, type));
  if (v && typeof v === 'object') {
    const order = CSS_ORDER[type];
    const unnamed = Object.keys(v).filter((f) => !order?.includes(f));
    if (!order || unnamed.length) return [`<no CSS order for ${type} field(s) ${unnamed.join(', ')}>`];
    return order.filter((f) => f in v).flatMap((f) => (f === 'inset' ? (v.inset ? ['inset'] : []) : expectedAtoms(v[f])));
  }
  return [String(v)];
};
/** The CSS side: `rgb[a]( )` read as one color, `cubic-bezier( )` as its numbers, `linear( )` as `linear` and its
 *  stops, split on space, `,` and `/`. */
// A channel may be a percentage, the CSS Color 4 form stock Style Dictionary writes for an object color inside a
// shadow layer (#4123): `rgb(3.92% 7.06% 15.69% / 0.102)`.
const channel = (x) => (String(x).endsWith('%') ? parseFloat(x) * 2.55 : x);
const cssAtoms = (s) => s
  .replace(/rgba?\(([^)]*)\)/g, (_, a) => { const [r, g, b, al = '1'] = a.split(/[\s,/]+/).filter(Boolean); return rgba(channel(r), channel(g), channel(b), String(al).endsWith('%') ? parseFloat(al) / 100 : al); })
  .replace(/cubic-bezier\(([^)]*)\)/g, '$1')
  .replace(/linear\(([^)]*)\)/g, 'linear $1')
  .split(/[\s,/]+/).filter(Boolean);
/** Equal atom for atom, in order: a reversed curve, a swapped size and line-height, or reordered layers differ. */
const sameValue = (want, got, type) => {
  const a = expectedAtoms(want, type).map(atom).join(' '), b = cssAtoms(got).map(atom).join(' ');
  return a === b;
};

console.log('\nPackage gate — pack @prism3/tokens, install the tarball outside the repo, read the CSS\n');

// #4586: the install folder is reached THROUGH A SYMLINK on every OS, then resolved. macOS's temp root sits behind
// one (/var → /private/var), and the resolved CSS is a real path, so a folder kept as the link's path never contained
// it. Making the link here means Linux CI holds the resolve too.
const tmpReal = mkdtempSync(join(realpathSync(tmpdir()), 'prism3-tokens-pack-'));
const tmpLink = `${tmpReal}-link`;
symlinkSync(tmpReal, tmpLink, 'dir');
const tmp = realpathSync(tmpLink);
const outside = relative(REPO, tmp);
ok(outside.startsWith('..') || isAbsolute(outside), `the install folder is outside the repo (${tmp})`);

try {
  // ---- PACK ----
  const packed = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', tmp], { cwd: here, encoding: 'utf8' }));
  const { filename, files, name, version } = packed[0];
  const paths = files.map((f) => f.path).sort();
  console.log(`  packed ${name}@${version}: ${paths.join(', ')}\n`);
  ok(name === '@prism3/tokens', `the package is named @prism3/tokens (got ${name})`);
  const stray = paths.filter((p) => !ALLOWED_FILE.test(p));
  ok(stray.length === 0, `the tarball carries only the shippable CSS and the README${stray.length ? ` — also: ${stray.join(', ')}` : ''}`);
  ok(paths.includes('README.md'), 'the tarball carries the README');
  ok(paths.includes('dist/prism3.css'), 'the tarball carries dist/prism3.css');

  // ---- INSTALL, outside the repo, from the tarball alone ----
  const consumer = join(tmp, 'consumer');
  execFileSync('mkdir', ['-p', consumer]);
  writeFileSync(join(consumer, 'package.json'), JSON.stringify({ name: 'consumer', private: true }, null, 2));
  // --offline: the package declares no dependencies, so the install must need nothing but the tarball.
  execFileSync('npm', ['install', join(tmp, filename), '--offline', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: consumer, stdio: 'pipe' });
  const req = createRequire(join(consumer, 'package.json'));
  const installed = JSON.parse(readFileSync(req.resolve('@prism3/tokens/package.json'), 'utf8'));
  ok(installed.version === version, `the tarball installs (@prism3/tokens@${installed.version} in node_modules)`);
  ok(!installed.dependencies, 'the installed package declares no runtime dependencies');

  // ---- RESOLVE through the installed package's exports ----
  const main = req.resolve('@prism3/tokens');
  ok(main.startsWith(consumer) && main.endsWith('prism3.css'), `\`@prism3/tokens\` resolves to the installed CSS (${relative(consumer, main)})`);
  ok(req.resolve('@prism3/tokens/prism3.css') === main, '`@prism3/tokens/prism3.css` resolves to the same file');

  // ---- THE ORACLE: contract names in every promised block ----
  const contract = JSON.parse(readFileSync(CONTRACT, 'utf8')).guaranteed;
  const expected = Object.entries(contract).filter(([, t]) => shipped(t)).map(([k]) => PREFIX + k.replaceAll('.', '-'));
  const asCss = Object.entries(contract).filter(([, t]) => CSS_TYPES.has(t)).length;
  const excluded = Object.entries(contract).filter(([, t]) => !shipped(t)).map(([k, t]) => `${k} (\`${t}\`)`);
  console.log(`\n  contract: ${expected.length} guaranteed names the package carries (${asCss} of them CSS-only, #3510); not in the package (#642): ${excluded.join(', ') || 'none'}\n`);
  ok(asCss > 0, `the contract names the CSS-only types the package promises (${[...CSS_TYPES].join(', ')}) — that arm is not vacuous`);
  ok(expected.length > 0, 'the contract names a non-empty guaranteed surface — the check is not vacuous');

  const tree = JSON.parse(readFileSync(TREE, 'utf8'));
  ok(Boolean(tree.pds3), 'the [VALUE] oracle, out/prism3.tokens.json, has the pds3 root');
  /** The house brand's oracle, as `checkBlock` reads it; the second brand passes its own (#5117). */
  const house = { prefix: PREFIX, expected, tree: tree.pds3 };
  const blocks = readBlocks(readFileSync(main, 'utf8'));
  console.log(`  blocks: ${[...blocks.keys()].join(' · ')}\n`);
  // The reduced-motion rule (#4146) is checked on its own below; every other selector is a promised theme block.
  const isReduced = (k) => k.startsWith(`${REDUCED_QUERY} `);
  const isMobile = (k) => k.startsWith(`${MOBILE_QUERY} `);
  const themed = [...blocks.keys()].filter((k) => !isReduced(k) && !isMobile(k));
  /** The media rules beside the theme ones: reduced motion, and the mobile rules (the shared one, then one per mode). */
  const mediaRules = (id) => 1 + new Set(MOBILE_BLOCKS[id].map(([, m]) => m)).size;
  ok(themed.length === PROMISED_BLOCKS.length && blocks.rules === PROMISED_RULES + mediaRules('prism3'),
    `the CSS holds exactly the ${PROMISED_BLOCKS.length} promised selectors in ${PROMISED_RULES} rules, plus ${mediaRules('prism3')} media rules (got ${themed.length} in ${blocks.rules} rules in all)`);
  /**
   * [NAMES], [PREFIX], [VALUE] and [MODE] over one block, read from `where`. Each file is held against the
   * contract and the engine's tree directly, never against another file of the build (#3877): a per-mode
   * file compared to the joined file would only prove the build agrees with itself.
   */
  /** What the engine's tree holds for a guaranteed name in a mode, as its CSS value is compared: null is the base. */
  const engineValue = (brandTree, key, type, mode) => {
    const leaf = key.split('.').reduce((n, k) => n?.[k], brandTree);
    const own = mode ? leaf?.$extensions?.prism3?.modes?.[mode]?.$value ?? leaf?.$value : leaf?.$value;
    const stack = leaf?.$extensions?.prism3?.fallbackStack;
    const base = type === 'fontFamily' && typeof own === 'string' && Array.isArray(stack) ? [own, ...stack] : own;
    return type === 'typography' && base && typeof base === 'object'
      ? Object.fromEntries(FONT_SHORTHAND.filter((f) => f in base).map((f) => [f, base[f]])) : base;
  };
  const checkBlock = (where, sel, mode, vars, root, brand = house) => {
    const { prefix: PREFIX, expected, tree: brandTree } = brand;
    const missing = expected.filter((n) => !(n in vars));
    ok(missing.length === 0,
      `[NAMES] \`${sel}\`${where} defines every guaranteed name under \`${PREFIX}\` (${expected.length - missing.length}/${expected.length})${missing.length ? ` — missing e.g. ${missing.slice(0, 5).join(', ')}` : ''}`);
    const off = Object.keys(vars).filter((n) => !n.startsWith(PREFIX));
    ok(off.length === 0, `[PREFIX] every name in \`${sel}\`${where} starts \`${PREFIX}\`${off.length ? ` — e.g. ${off.slice(0, 3).join(', ')}` : ''}`);
    // [VALUE] (#3563): each guaranteed declaration holds the engine's value for this block's mode.
    if (mode === 'base') mode = null;
    const wrong = [];
    let compared = 0;
    for (const [key, type] of Object.entries(contract)) {
      if (!shipped(type)) continue;
      const name = PREFIX + key.replaceAll('.', '-');
      if (!(name in vars)) continue;
      const want = engineValue(brandTree, key, type, mode);
      compared++;
      if (want === undefined || !sameValue(want, vars[name], type)) wrong.push(`${name}: ${vars[name]} (the engine's ${mode ?? 'base'} value is ${JSON.stringify(want)})`);
    }
    ok(compared === expected.length - missing.length && wrong.length === 0,
      `[VALUE] \`${sel}\`${where} holds the engine's ${mode ?? 'base'} value for every guaranteed name (${compared - wrong.length}/${compared})${wrong.length ? ` — e.g. ${wrong.slice(0, 3).join('; ')}` : ''}`);
    // [FALLBACK] (#4155): each typeface primitive ends in a generic family.
    const faces = Object.entries(vars).filter(([n]) => n.startsWith(`${PREFIX}core-font-typeface-`));
    const bare = faces.filter(([, v]) => !GENERIC_FAMILIES.has(v.split(',').at(-1).trim().replace(/^['"]|['"]$/g, '')));
    ok(faces.length > 0 && bare.length === 0,
      `[FALLBACK] every typeface in \`${sel}\`${where} ends in a CSS generic family (${faces.length - bare.length}/${faces.length})${bare.length ? ` — e.g. ${bare.slice(0, 3).map(([n, v]) => `${n}: ${v}`).join('; ')}` : ''}`);
    if (mode) {
      const differs = expected.some((n) => n in vars && vars[n] !== root[n]);
      ok(differs, `[MODE] \`${sel}\`${where} changes at least one guaranteed value from \`:root\` — it is a theme, not a copy`);
    }
  };

  const root = blocks.get(':root') ?? {};
  for (const [sel, mode] of PROMISED_BLOCKS) {
    const vars = blocks.get(sel);
    ok(Boolean(vars), `[BLOCK] \`${sel}\` is in the installed CSS`);
    if (vars) checkBlock('', sel, mode, vars, root);
  }

  // ---- each block also ships on its own, at @prism3/tokens/prism3/<mode>.css (#3877) ----
  // The same arms, run over the file itself. Checking only that the selector is there passed a
  // `[data-theme="dark"] {}` with no declarations, and would pass one carrying another mode's values.
  let ownRoot = {};
  for (const mode of new Set(PROMISED_BLOCKS.map(([, m]) => m))) {
    const mine = PROMISED_BLOCKS.filter(([, m]) => m === mode);
    const sels = mine.map(([s]) => s);
    const nRules = new Set(mine.map(ruleOf)).size;
    const spec = `@prism3/tokens/prism3/${mode}.css`;
    let file;
    try { file = req.resolve(spec); } catch { file = null; }
    const own = file ? readBlocks(readFileSync(file, 'utf8')) : new Map();
    ok(Boolean(file) && own.rules === nRules && own.size === sels.length && sels.every((s) => own.has(s)),
      `[OWN FILE] \`${spec}\` resolves and holds exactly ${nRules === 1 ? 'one rule' : `${nRules} rules`}, \`${sels.join(', ')}\`${file ? ` (got ${[...own.keys()].join(' · ') || 'none'})` : ''}`);
    for (const sel of sels) {
      const vars = own.get(sel);
      if (!vars) continue;
      if (sel === ':root') ownRoot = vars;
      checkBlock(` in ${mode}.css`, sel, mode, vars, ownRoot);
    }
  }

  // ---- [REDUCED] the reduced-motion rule (#4146) ----
  // The expected declarations, from the contract alone: each name → the twin it must point at.
  const reducedWant = (prefix) => {
    const m = new Map();
    for (const key of Object.keys(contract)) {
      const role = /^motion\.duration\.([\w-]+)$/.exec(key)?.[1];
      if (role && !REDUCED_KEPT.has(role)) m.set(prefix + key.replaceAll('.', '-'), `${prefix}motion-duration-reduced-${role}`);
      if (/^motion\.preset\..+\.duration$/.test(key) && `${key}-reduced` in contract) m.set(prefix + key.replaceAll('.', '-'), `${prefix}${key.replaceAll('.', '-')}-reduced`);
    }
    return m;
  };
  const want = reducedWant(PREFIX);
  ok(want.size > REDUCED_KEPT.size, `[REDUCED] the contract names the duration roles and preset durations the block re-points (${want.size}) — the arm is not vacuous`);
  /** The [REDUCED] arms over one CSS file's blocks, read from `where`. */
  const checkReduced = (where, own, want = reducedWant(PREFIX)) => {
    const reducedVars = REDUCED_SELECTORS.map((sel) => own.get(`${REDUCED_QUERY} ${sel}`));
    ok(reducedVars.every(Boolean),
      `[REDUCED] ${where} holds \`${REDUCED_QUERY}\` on \`${REDUCED_SELECTORS.join(', ')}\`${reducedVars.every(Boolean) ? '' : ` — missing: ${REDUCED_SELECTORS.filter((_, i) => !reducedVars[i]).join(', ') || 'all'}`}`);
    const vars = reducedVars.find(Boolean) ?? {};
    const wrong = [...want].filter(([n, twin]) => vars[n] !== `var(${twin})`).map(([n, twin]) => `${n}: ${vars[n] ?? '(absent)'}, expected var(${twin})`);
    const extra = Object.keys(vars).filter((n) => !want.has(n));
    ok(wrong.length === 0 && extra.length === 0,
      `[REDUCED] the reduced-motion rule in ${where} sets each duration role (but ${[...REDUCED_KEPT].join(', ')}) and each preset duration to its reduced twin, and nothing else (${want.size - wrong.length}/${want.size})${wrong.length ? ` — e.g. ${wrong.slice(0, 3).join('; ')}` : ''}${extra.length ? ` — also sets ${extra.slice(0, 5).join(', ')}` : ''}`);
  };
  checkReduced('the installed CSS', blocks);
  // Each twin is defined in the base, and the block reduces something: at least one twin's engine value is shorter.
  const unresolved = [...want.values()].filter((twin) => !(twin in root));
  ok(unresolved.length === 0, `[REDUCED] every twin the block points at is defined on \`:root\`${unresolved.length ? ` — not: ${unresolved.slice(0, 5).join(', ')}` : ''}`);
  const ms = (path) => {
    let v = path.split('.').reduce((n, k) => n?.[k], tree.pds3)?.$value;
    for (let hop = 0; typeof v === 'string' && /^\{.+\}$/.test(v) && hop < 10; hop++) v = v.slice(1, -1).split('.').slice(1).reduce((n, k) => n?.[k], tree.pds3)?.$value;
    return typeof v === 'string' ? parseFloat(v) : NaN;
  };
  const shorter = [...want.keys()].filter((n) => /^--pds3-motion-duration-/.test(n)).map((n) => n.slice('--pds3-motion-duration-'.length))
    .filter((role) => ms(`motion.duration-reduced.${role}`) < ms(`motion.duration.${role}`));
  ok(shorter.length > 0, `[REDUCED] the block reduces motion: at least one role's reduced twin is shorter than its full duration in the engine's tree (${shorter.join(', ') || 'none'})`);
  // LAST, at a specificity no other rule beats: equal specificity resolves by order, so the block must come after all.
  const order = ruleOrder(readFileSync(main, 'utf8'));
  const last = order.at(-1);
  ok(last?.query === REDUCED_QUERY, `[REDUCED] the reduced-motion rule is the LAST rule in prism3.css, so it wins over every block above it (last: ${last ? `${last.query} ${last.sels.join(', ')}`.trim() : 'none'})`);
  const top = (sels) => sels.map(specificity).sort(cmpSpec).at(-1) ?? [0, 0, 0];
  const mine = top(order.filter((r) => r.query === REDUCED_QUERY).flatMap((r) => r.sels));
  const beats = order.filter((r) => r.query !== REDUCED_QUERY).filter((r) => cmpSpec(top(r.sels), mine) > 0);
  ok(beats.length === 0, `[REDUCED] no rule outranks the reduced-motion rule on specificity (its top: ${mine.join(',')})${beats.length ? ` — outranked by ${beats.map((r) => `${r.query} ${r.sels.join(', ')}`.trim()).join('; ')}` : ''}`);
  // Its own file (#3877's posture): the one rule, checked against the contract, not against the joined file.
  let reducedFile;
  try { reducedFile = req.resolve(REDUCED_FILE); } catch { reducedFile = null; }
  const ownReduced = reducedFile ? readBlocks(readFileSync(reducedFile, 'utf8')) : new Map();
  ok(Boolean(reducedFile) && ownReduced.rules === 1 && ownReduced.size === REDUCED_SELECTORS.length,
    `[OWN FILE] \`${REDUCED_FILE}\` resolves and holds exactly one rule, the reduced-motion rule${reducedFile ? ` (got ${[...ownReduced.keys()].join(' · ') || 'none'})` : ''}`);
  if (reducedFile) checkReduced('reduced-motion.css', ownReduced);

  // ---- [MOBILE] the phone type sizes (#4152) ----
  const typeLeaves = (n, path = []) => (!n || typeof n !== 'object' ? [] : n.$type === 'typography' ? [[path.join('-'), n]]
    : Object.entries(n).filter(([k]) => !k.startsWith('$')).flatMap(([k, v]) => typeLeaves(v, [...path, k])));
  /** The [MOBILE] arms over one CSS file's blocks: `promised` is the brand's theme blocks, `own` the file's. */
  const checkMobile = (where, id, own, promised, brand) => {
    const rules = MOBILE_BLOCKS[id];
    const got = [...own.keys()].filter(isMobile).map((k) => k.slice(MOBILE_QUERY.length + 1));
    ok(got.length === rules.length && rules.every(([sel]) => got.includes(sel)),
      `[MOBILE] ${where} holds \`${MOBILE_QUERY}\` on \`${rules.map(([s]) => s).join(', ')}\`${got.length === rules.length ? '' : ` — got ${got.join(', ') || 'none'}`}`);
    const shared = own.get(`${MOBILE_QUERY} :root`) ?? {};
    const wrong = [], named = new Set();
    let compared = 0;
    for (const [sel, mode] of promised) {
      const vars = { ...shared, ...(own.get(`${MOBILE_QUERY} ${sel}`) ?? {}) };
      for (const [path, leaf] of typeLeaves(brand.tree)) {
        const p3 = leaf.$extensions?.prism3 ?? {}, entry = p3.modes?.[mode], r = entry?.responsive ?? p3.responsive;
        if (!r?.fluid) continue;
        const name = `${brand.prefix}${path}`, value = { ...(entry?.$value ?? leaf.$value), fontSize: r.min.ref };
        const want = Object.fromEntries(FONT_SHORTHAND.filter((f) => f in value).map((f) => [f, value[f]]));
        named.add(name);
        compared++;
        if (!(name in vars) || !sameValue(want, vars[name], 'typography')) wrong.push(`${sel} ${name}: ${vars[name] ?? '(absent)'}, expected ${JSON.stringify(want)}`);
      }
    }
    ok(compared > 0 && wrong.length === 0,
      `[MOBILE] on a phone, every fluid type style in ${where} takes the engine's phone size in every block, with its own slant, weight and line height (${compared - wrong.length}/${compared})${wrong.length ? ` — e.g. ${wrong.slice(0, 3).join('; ')}` : ''}`);
    const extra = [...own].filter(([k]) => isMobile(k)).flatMap(([, v]) => Object.keys(v)).filter((n) => !named.has(n));
    ok(extra.length === 0, `[MOBILE] the mobile rules in ${where} set nothing else${extra.length ? ` — also ${[...new Set(extra)].slice(0, 5).join(', ')}` : ''}`);
  };
  /** Equal specificity resolves by order, so the mobile rules come after every theme rule, and none outranks them. */
  const checkMobileOrder = (where, rules) => {
    const at = rules.flatMap((r, i) => (r.query === MOBILE_QUERY ? [i] : []));
    const themes = rules.flatMap((r, i) => (r.query !== MOBILE_QUERY && r.query !== REDUCED_QUERY ? [i] : []));
    ok(at.length > 0 && Math.min(...at) > Math.max(...themes), `[MOBILE] every mobile rule in ${where} comes after every theme rule, so it wins the tie`);
    const lead = top(rules.filter((r) => r.query === MOBILE_QUERY).flatMap((r) => r.sels));
    const over = themes.map((i) => rules[i]).filter((r) => cmpSpec(top(r.sels), lead) > 0);
    ok(over.length === 0, `[MOBILE] no theme rule in ${where} outranks the mobile rules on specificity (their top: ${lead.join(',')})`);
  };
  checkMobile('the installed CSS', 'prism3', blocks, PROMISED_BLOCKS, house);
  checkMobileOrder('prism3.css', order);
  let mobileFile;
  try { mobileFile = req.resolve(MOBILE_FILE); } catch { mobileFile = null; }
  const ownMobile = mobileFile ? readBlocks(readFileSync(mobileFile, 'utf8')) : new Map();
  ok(Boolean(mobileFile) && ownMobile.size === MOBILE_BLOCKS.prism3.length, `[OWN FILE] \`${MOBILE_FILE}\` resolves and holds only the mobile rules${mobileFile ? ` (${ownMobile.size} selectors)` : ''}`);
  if (mobileFile) checkMobile('mobile.css', 'prism3', ownMobile, PROMISED_BLOCKS, house);

  // ---- [BRAND] the `data-brand` rules (#4472) ----
  const { scoped } = cutScoped(readFileSync(main, 'utf8'));
  const themeRules = scoped.filter((r) => r.query === '' || r.query === SYSTEM_DARK);
  const modes = Object.values(BRANDS).flatMap((b) => Object.values(b));
  const vary = Object.entries(contract).filter(([k, t]) => shipped(t)
    && new Set(modes.map((m) => JSON.stringify(engineValue(tree.pds3, k, t, m === 'base' ? null : m)))).size > 1).map(([k]) => k);
  ok(vary.length > 100, `[BRAND] the engine's tree varies ${vary.length} guaranteed names between the brands and modes — the arm is not vacuous`);
  for (const [brand, held] of Object.entries(BRANDS)) for (const [appearance, mode] of Object.entries(held)) {
    // Its rule, and the one the system's dark applies: found by the brand and the appearance the scope starts from.
    const mineOf = (query, scope) => themeRules.filter((r) => r.query === query && r.scope.startsWith(scope));
    const rules = [['', mineOf('', `@scope ([data-brand="${brand}"], :is([data-theme="${appearance}"]`)],
      ...(appearance === 'dark' ? [[SYSTEM_DARK, mineOf(SYSTEM_DARK, `@scope ([data-brand="${brand}"])`)]] : [])];
    for (const [query, found] of rules) {
      const what = `\`data-brand="${brand}"\` ${query ? `under \`${query}\`` : `with \`data-theme="${appearance}"\``}`;
      ok(found.length === 1, `[BRAND] ${what} has one rule (got ${found.length})`);
      const vars = found[0]?.vars ?? {};
      const missing = vary.filter((k) => !(PREFIX + k.replaceAll('.', '-') in vars));
      const wrong = Object.entries(contract).filter(([k, t]) => shipped(t) && PREFIX + k.replaceAll('.', '-') in vars
        && !sameValue(engineValue(tree.pds3, k, t, mode === 'base' ? null : mode), vars[PREFIX + k.replaceAll('.', '-')], t)).map(([k]) => k);
      ok(missing.length === 0 && wrong.length === 0,
        `[BRAND] ${what} sets every guaranteed name that varies to the engine's ${mode} value (${vary.length - missing.length}/${vary.length})${missing.length ? ` — missing e.g. ${missing.slice(0, 3).join(', ')}` : ''}${wrong.length ? ` — wrong e.g. ${wrong.slice(0, 3).join(', ')}` : ''}`);
    }
  }
  const pairs = modes.length + Object.keys(BRANDS).length;
  ok(themeRules.length === pairs && scoped.length === 2 * pairs + 1 && scoped.at(-1)?.query === REDUCED_QUERY,
    `[BRAND] the CSS holds one brand rule per pair and system dark (${pairs}), its phone sizes (${pairs}), and one for reduced motion, last (got ${scoped.length})`);

  // Compatibility: a page that never sets `data-brand` matches no brand rule, so a client's override there still wins.
  const roots = Object.keys(BRANDS).map((b) => `[data-brand="${b}"]`);
  const loose = scoped.filter((r) => {
    if (r.scope === `@scope (${roots.join(', ')})` || roots.some((b) => r.scope === `@scope (${b})`)) return false;
    // Scoped on a mode too: then every selector, its `:not()`s aside, names the brand it is for.
    let sel = r.sel;
    for (let was = ''; was !== sel;) { was = sel; sel = sel.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, ''); }
    const each = sel.replace(/\((?:[^()]|\([^()]*\))*\)/g, (x) => x.replaceAll(',', ' ')).split(',');
    return !roots.some((b) => r.scope.startsWith(`@scope (${b}, `) && each.every((x) => x.includes(b)));
  });
  ok(loose.length === 0, `[BRAND] every brand rule needs a \`data-brand\` on the page${loose.length ? ` — not: ${loose.slice(0, 2).map((r) => `${r.scope} { ${r.sel} }`.slice(0, 160)).join('; ')}` : ''}`);

  // ---- [SECOND BRAND] the same stock build for a brand that is not the house brand (#5117) ----
  console.log(`\n  second brand: ${SECOND_BRAND.id}, built by \`sd.ship.mjs --brand ${SECOND_BRAND.id}\` from the engine's committed out/\n`);
  const secondOut = join(tmp, 'second-brand');
  execFileSync(process.execPath, [resolve(here, 'sd.ship.mjs'), '--brand', SECOND_BRAND.id, '--in', resolve(REPO, 'packages/engine/out'), '--out', secondOut], { stdio: 'pipe' });
  const secondTree = JSON.parse(readFileSync(SECOND_BRAND.tree, 'utf8'))[SECOND_BRAND.root];
  ok(Boolean(secondTree), `[SECOND BRAND] the [VALUE] oracle, out/${SECOND_BRAND.id}.tokens.json, has the ${SECOND_BRAND.root} root`);
  const second = {
    prefix: SECOND_BRAND.prefix,
    expected: Object.entries(contract).filter(([, t]) => shipped(t)).map(([k]) => SECOND_BRAND.prefix + k.replaceAll('.', '-')),
    tree: secondTree,
  };
  const secondFile = join(secondOut, `${SECOND_BRAND.id}.css`);
  let secondCss = '';
  try { secondCss = readFileSync(secondFile, 'utf8'); } catch { /* reported below */ }
  ok(secondCss.length > 0, `[SECOND BRAND] the build writes ${SECOND_BRAND.id}.css`);
  ok(!/@scope|data-brand/.test(secondCss), `[SECOND BRAND] [BRAND] ${SECOND_BRAND.id}.css, a file with one brand, has no \`data-brand\` rule`);
  const secondBlocks = readBlocks(secondCss);
  console.log(`  blocks: ${[...secondBlocks.keys()].join(' · ')}\n`);
  const secondThemed = [...secondBlocks.keys()].filter((k) => !isReduced(k) && !isMobile(k));
  const secondRules = new Set(SECOND_BRAND.blocks.map(ruleOf)).size;
  ok(secondThemed.length === SECOND_BRAND.blocks.length && secondBlocks.rules === secondRules + mediaRules(SECOND_BRAND.id),
    `[SECOND BRAND] ${SECOND_BRAND.id}.css holds exactly the ${SECOND_BRAND.blocks.length} promised selectors in ${secondRules} rules, plus ${mediaRules(SECOND_BRAND.id)} media rules (got ${secondThemed.length} in ${secondBlocks.rules} rules in all)`);
  const secondRoot = secondBlocks.get(':root') ?? {};
  for (const [sel, mode] of SECOND_BRAND.blocks) {
    const vars = secondBlocks.get(sel);
    ok(Boolean(vars), `[SECOND BRAND] [BLOCK] \`${sel}\` is in ${SECOND_BRAND.id}.css`);
    if (vars) checkBlock(` in ${SECOND_BRAND.id}.css`, sel, mode, vars, secondRoot, second);
  }
  checkReduced(`${SECOND_BRAND.id}.css`, secondBlocks, reducedWant(SECOND_BRAND.prefix));
  checkMobile(`${SECOND_BRAND.id}.css`, SECOND_BRAND.id, secondBlocks, SECOND_BRAND.blocks, second);
  checkMobileOrder(`${SECOND_BRAND.id}.css`, ruleOrder(secondCss));
  const secondLast = ruleOrder(secondCss).at(-1);
  ok(secondLast?.query === REDUCED_QUERY, `[SECOND BRAND] [REDUCED] the reduced-motion rule is the LAST rule in ${SECOND_BRAND.id}.css`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
  rmSync(tmpLink, { force: true });
}

if (fail.length) {
  console.log(`\n✗ ${fail.length} check(s) failed:\n${fail.map((f) => `    - ${f}`).join('\n')}\n`);
  process.exit(1);
}
console.log('\n✓ the packed @prism3/tokens installs and defines every guaranteed name, with the engine\'s value, in every mode block, takes the phone type sizes on a phone, and follows reduced motion\n');
