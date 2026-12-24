/**
 * Prism3 engine — consumption-eval scoring core (docs/17, roadmap C follow-on).
 *
 * Measures whether an agent handed the MCP surface (`theme_brand` / `list_levers`, `mcp.ts`)
 * produced COMPLIANT output — turning "MCP-first > screenshot-first" (docs/07 §15) from an
 * assertion into a number. This is the **pure, deterministic** scoring half: given the token
 * refs an agent's output uses + the generated token tree, compute three mechanical metrics that
 * need no LLM judge (cheap because the name contract is locked — docs/11 names-are-the-API):
 *
 *   • invented-token rate — refs to token paths that DON'T exist in the tree (the hallucination
 *                           metric; ds-brain's "invented-component rate" adapted to tokens, docs/13).
 *   • primitive-leak rate — valid refs that reach PAST the semantic layer into a raw primitive
 *                           tier (`core.palette` / `core.dimension` / `core.font` — exactly the Figma `core` collection's groups).
 *                           A consumer should reach for `color.interactive.primary.fill.rest`, not `core.palette.primary.600`.
 *   • contract-compliance — for the fg/bg colour PAIRS an agent's output pairs, resolve both per
 *                           mode and check the contrast clears the pair's floor (text 4.5 / ui + large
 *                           text 3). Reuses `resolveAllModes` + `contrast` — the docs/04 differentiator
 *                           applied to *consumption*: did the agent pair legible colours, in every mode?
 *
 * PURE — no `node:*`, no I/O. The agent-in-the-loop harness (run a model on sample tasks against
 * the MCP server, extract its token refs, score them here) is a separate edge shell (docs/17 §3);
 * this module is the gate it scores against. All three metrics — including contract-compliance,
 * scored by `scoreContractCompliance` below — are implemented here, wired into `runEval`
 * (`eval-run.ts`) and shipped over MCP (`mcp.ts`), not deferred.
 */

import { paintedOver, resolveAllModes, shownColors, type ModeResult } from './modes';
import { contrast, floorRatio, hexToRgb, luminance, type RGB } from './color';
import { DTCG_TYPES, CSS_ONLY_TYPES } from './emit-dtcg-overlay';
import { cssNameOf } from './css-name';
import { suggester, type Suggestion } from './suggest';

/**
 * The ONE tier a consumer should not reference directly — the raw primitives the semantic layer is
 * built from. A single segment since #1102: `core.palette.*`, `core.dimension.*`, `core.font.*`.
 *
 * It used to be three top-level names, and the change is what makes `isPrimitiveRef` read one segment
 * rather than a membership list. The font roles that also sit under `core` are set aside by name
 * (`CORE_ROLES`, #5994). That is deliberately the WEAKER-LOOKING check and the stronger one: a fourth primitive group added under `core` is flagged automatically, where a group list would
 * have had to be remembered and would have failed silently — scoring a raw primitive as a clean
 * semantic ref, which is the one answer this metric exists to prevent.
 */
export const PRIMITIVE_TIER = 'core';

/** The groups the primitive tier holds, DECLARED. Not what `isPrimitiveRef` dispatches on (see
 *  above) — it is the claim `test.ts` checks against the built tree's actual `core` children, so
 *  "palette/dimension/font are the primitives" is verified rather than remembered. `opacity` is
 *  pointedly not among them: it is directly consumable (#79), with no semantic layer to reach for. */
export const PRIMITIVE_GROUPS = new Set(['palette', 'dimension', 'font']);

export type ConsumptionScore = {
  total: number;              // token refs examined
  valid: number;              // refs that resolve to a real leaf in the tree
  invented: string[];         // refs that resolve to nothing (hallucinated) — sorted, unique
  inventedRate: number;       // invented.length / total  (0 when total is 0)
  primitiveLeaks: string[];   // valid refs that point into a primitive tier — sorted, unique
  primitiveLeakRate: number;  // primitiveLeaks.length / valid  (0 when valid is 0)
  /** #4129: each CSS custom property ref that resolved, keyed as `--name` (the spelling `invented` and `suggestions`
   *  use, with any `var()` wrapper dropped), with the tree path it names. */
  canonical: Record<string, string>;
  /** #4129, #5995: each invented ref whose meaning points at one real token, keyed as it is listed in `invented`, with that
   *  token in the same spelling (a CSS name for a CSS ref, a dotted path otherwise). Read by meaning, never by spelling
   *  alone (`suggest.ts`). A ref with no key has several (`alternatives`) or none. */
  suggestions: Record<string, string>;
  /** #5995: each invented ref that fits several real tokens equally, with all of them, two to eight. None is picked. */
  alternatives: Record<string, string[]>;
};

/** #4129: the prefix the shipped token CSS writes (`packages/tokens/sd.ship.mjs`, stock Style Dictionary's root prefix,
 *  Q98 A): `--pds3-color-text-primary`. A ref in that spelling resolves against any brand, as the brand's own
 *  `--<root>-…` does. Literal on purpose: the ship build is the house brand's, and the prefix is a published name. */
export const SHIPPED_CSS_PREFIX = 'pds3';

/** #4129: the custom property a ref names, without its `--`, when the ref is written as CSS (`--a-b` or `var(--a-b)`).
 *  A fallback after the first comma is ignored, a nested `var(…)` among them, since the match runs to the closing `)`.
 *  Undefined for any other spelling. */
export const cssRefName = (ref: string): string | undefined =>
  ref.trim().match(/^(?:var\(\s*--([A-Za-z0-9_-]+)\s*(?:,.*)?\)|--([A-Za-z0-9_-]+))$/s)?.slice(1).find((x) => x !== undefined);

/** Normalise a token ref to a root-relative dotted path. Accepts brace syntax (`{...}`),
 *  a root-qualified path (`prism.color.interactive.primary.fill.rest`), or an already-relative path;
 *  strips a `$value`-style trailing segment nobody writes. `root` is the brand namespace. */
export const normalizeRef = (ref: string, root: string): string => {
  let r = ref.trim().replace(/^\{|\}$/g, '');            // drop brace wrapper
  if (r.startsWith(`${root}.`)) r = r.slice(root.length + 1); // drop the namespace prefix
  return r;
};

/** Every root-relative leaf path in a built tree (nodes carrying `$value`/`$type`). */
export const tokenPaths = (tree: any, root: string): Set<string> => {
  const paths = new Set<string>();
  const node = tree?.[root];
  const walk = (n: any, p: string[]): void => {
    if (!n || typeof n !== 'object') return;
    if (n.$value !== undefined || n.$type !== undefined) { paths.add(p.join('.')); return; }
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) walk(v, [...p, k]);
  };
  if (node) for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [k]);
  return paths;
};

/** #5091: the root-relative leaf paths a CSS build defines a custom property for: a DTCG type, which the conforming
 *  projection carries (#642), or a CSS-only type, which the shipped build adds from `<brand>.css-only.json` (#3510). A
 *  `spring` leaf is in the tree and the token-name contract, but no CSS build writes it, because no CSS property holds its
 *  damping and stiffness. The type lists are the projection's own (`emit-dtcg-overlay.ts`), the ones the builds filter by. */
export const cssPaths = (tree: any, root: string): Set<string> => {
  const paths = new Set<string>();
  const walk = (n: any, p: string[]): void => {
    if (!n || typeof n !== 'object') return;
    if (n.$value !== undefined || n.$type !== undefined) {
      if (typeof n.$type === 'string' && (DTCG_TYPES.has(n.$type) || CSS_ONLY_TYPES.has(n.$type))) paths.add(p.join('.'));
      return;
    }
    for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) walk(v, [...p, k]);
  };
  const node = tree?.[root];
  if (node) for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v, [k]);
  return paths;
};

/** #4129: each CSS custom property name (no `--`) a CSS build writes for `paths`, in the brand's `--<root>-…` and the
 *  shipped `--pds3-…` spelling, with the tree path it names. No two leaves of a built tree share a name once `.` reads as
 *  `-` (every committed brand checked, #4129); were two to, the first in tree order would win, as in a stock CSS build.
 *  #5088: shared by `scoreConsumption` and `scoreContractCompliance`, so a ref and a pair side read the same spellings. */
export const cssNames = (paths: Iterable<string>, root: string): Map<string, string> => {
  const css = new Map<string, string>();
  const list = [...paths];
  for (const prefix of new Set([root, SHIPPED_CSS_PREFIX])) {
    for (const p of list) { const name = cssNameOf([prefix, ...p.split('.')]); if (!css.has(name)) css.set(name, p); }
  }
  return css;
};

/** Each path's length in px, time in ms or font weight, at the end of its alias chain: what a number in an invented name is read against (#5995). */
const pathNumbers = (tree: any, root: string, paths: Iterable<string>): Map<string, number> => {
  const out = new Map<string, number>();
  const read = (path: string): unknown => path.split('.').reduce((n: any, k) => n?.[k], tree)?.$value;
  for (const p of paths) {
    let v = read(`${root}.${p}`);
    for (let hop = 0; hop < 16 && typeof v === 'string' && /^\{.+\}$/.test(v); hop++) v = read(v.slice(1, -1));
    if (typeof v === 'number') { out.set(p, v); continue; }      // a font weight
    const m = typeof v === 'string' ? /^(\d+(?:\.\d+)?)(px|rem|ms|s)$/.exec(v) : null;
    if (m) out.set(p, Number(m[1]) * (m[2] === 'rem' ? 16 : m[2] === 's' ? 1000 : 1));
  }
  return out;
};

/** #5994: the groups under `core` an agent references by name, not raw primitives: the font roles, which the brand's
 *  metadata describes as roles, and the underline, whose entry says "Consumable". Named here and not imported, because the
 *  component schema reads this file and can't pull the whole metadata builder in with it. `test.ts` holds this to every
 *  example brand's committed `.ai.json`, token by token, so the check can't flag a name the metadata says to use. */
const CORE_ROLES = ['family', 'weight-role', 'line-height-role', 'letter-spacing-role', 'underline'].map((g) => `${PRIMITIVE_TIER}.font.${g}.`);
const isCoreRole = (path: string): boolean => CORE_ROLES.some((g) => path.startsWith(g));

/** True if a root-relative token path is a raw primitive (`core.palette.*` etc.). The roles that sit under `core` are not:
 *  `core.font.weight-role.emphasis` is the name the metadata and the skill tell an agent to use (#5994). */
export const isPrimitiveRef = (path: string): boolean => path.split('.')[0] === PRIMITIVE_TIER && !isCoreRole(path);

/**
 * Score the token refs an agent's output uses against the generated tree. `refs` are token
 * references however the agent wrote them (brace / root-qualified / relative — normalised here).
 * Invented = doesn't resolve; primitive-leak = resolves but into a raw primitive tier.
 *
 * #4129: a CSS custom property (`--<root>-…`, the shipped `--pds3-…`, either inside `var(…)`) resolves by matching
 * the tree's own leaf paths with each `.` written as `-`, the mapping stock Style Dictionary's `name/kebab` makes.
 * Matching real leaves, rather than splitting the name back into segments, keeps a hyphen inside a segment
 * (`on-brand`) apart from one between segments. Each invented ref gets the real name it stands for, in its own spelling,
 * or the few it could stand for (#5995, `suggest.ts`).
 */
export const scoreConsumption = (refs: string[], tree: any, root: string): ConsumptionScore => {
  const valid = tokenPaths(tree, root);
  // #5091: a CSS ref resolves only to a leaf a CSS build writes, so `--pds3-motion-spring-snappy` (a `spring`) is
  // invented: the tree has it, a browser does not. Its suggestions are drawn from the same leaves.
  const inCss = cssPaths(tree, root);
  const css = cssNames(inCss, root);
  const inventedSet = new Set<string>(), leakSet = new Set<string>();
  const canonical: Record<string, string> = {}, suggestions: Record<string, string> = {};
  const alternatives: Record<string, string[]> = {};
  // Each suggester is built at most once per call: over the whole tree for a dotted ref, over what a CSS build writes for a CSS one.
  let dotted: ((name: string) => Suggestion) | undefined, inCssOnly: typeof dotted;
  let validCount = 0, inventedCount = 0, leakCount = 0;    // occurrence counts drive the rates
  for (const raw of refs) {
    const cssName = cssRefName(raw);
    const ref = cssName === undefined ? normalizeRef(raw, root) : css.get(cssName);
    if (ref !== undefined && valid.has(ref)) {
      validCount++;
      if (cssName !== undefined) canonical[`--${cssName}`] = ref;
      if (isPrimitiveRef(ref)) { leakCount++; leakSet.add(ref); }
    } else {
      const listed = cssName === undefined ? normalizeRef(raw, root) : `--${cssName}`;
      inventedCount++;
      if (!inventedSet.has(listed)) {
        inventedSet.add(listed);
        // A CSS name is read without its prefix and answered with it. A name with neither prefix is read as a missing one,
        // and answered with the brand's.
        const prefix = cssName === undefined ? undefined : [SHIPPED_CSS_PREFIX, cssNameOf([root])].find((x) => cssName.startsWith(`${x}-`));
        const hit = cssName === undefined ? (dotted ??= suggester(valid, pathNumbers(tree, root, valid)))(listed)
          : (inCssOnly ??= suggester(inCss, pathNumbers(tree, root, inCss)))(prefix ? cssName.slice(prefix.length + 1) : cssName);
        const spell = (p: string): string => (cssName === undefined ? p : `--${cssNameOf([prefix ?? root, ...p.split('.')])}`);
        if (hit.suggestion !== undefined) suggestions[listed] = spell(hit.suggestion);
        if (hit.alternatives) alternatives[listed] = hit.alternatives.map(spell);
      }
    }
  }
  return {
    total: refs.length,
    valid: validCount,
    invented: [...inventedSet].sort(),                     // unique for reporting; rate is occurrence-based
    inventedRate: refs.length ? inventedCount / refs.length : 0,
    primitiveLeaks: [...leakSet].sort(),
    primitiveLeakRate: validCount ? leakCount / validCount : 0,
    canonical,
    suggestions,
    alternatives,
  };
};

// --------------------------------------------------------------- contract compliance (docs/17 §4)
/** A colour pairing an agent's output puts on screen: `fg` ink on `bg` surface (root-relative
 *  `color.*` paths, brace/qualified forms tolerated). `kind` sets the floor — text needs 4.5:1,
 *  UI components + large text need 3:1 (WCAG 1.4.11 / 1.4.3 large). Default is the strict text floor. */
export type UsedPair = { fg: string; bg: string; kind?: 'text' | 'large-text' | 'ui' };
export type ContractCompliance = {
  checked: number;        // (pair, mode) combinations where BOTH roles resolved to a colour
  pass: number;           // combinations that cleared the floor (on the RAW ratio — CR-01)
  rate: number;           // pass / checked  (1 when nothing resolved — vacuous; see `unresolved`)
  /** #4200 owner decision 3 (b), 2026-11-19: true when no pair resolved in any mode, so `rate: 1` measured nothing.
   *  Additive: `rate` keeps its value, and a reader that knew to check `checked` keeps working. */
  vacuous: boolean;
  /** #4125 owner decision A, 2026-11-20: the share of (pair, mode) combinations that resolved, 0 to 1:
   *  `checked / (pairs × modes)`. `rate` says how many of the checked combinations passed; this says how many were
   *  checked at all, so 12 checked and one pair unresolved in all four modes reads `rate: 1, coverage: 0.75`. It is 0
   *  exactly when `vacuous` is true. Additive. */
  coverage: number;
  failures: { pair: string; mode: string; ratio: number; min: number }[];
  /** Pairs this cannot measure (unique, sorted): a side is not a color role, or (#5868) the background is a scrim, veil or
   *  glass and the pair passes over some pictures and not others. The second kind says so after the pair. */
  unresolved: string[];
  /** #4125 owner decision A, 2026-11-20: pairs with a side that names a raw palette primitive (`core.palette.*`) rather
   *  than a color role. The pair is measured like any other, so the UI that leaks a primitive still gets its contrast
   *  checked, and is listed here as a leak (unique, sorted). Additive. */
  leaks: string[];
};

const roleKey = (path: string): string => path.replace(/^\{|\}$/g, '').replace(/^[a-z][a-z0-9-]*\.color\.|^color\./, '');
/** #4125: a palette primitive (`core.palette.<palette>.<step>`, `core.palette.white` / `black`; brace or root-qualified)
 *  resolves to the hex the tree emits for it, which no mode changes (a mode swaps which palette a role reads, never a
 *  palette's steps). The alpha ramps and `transparent` stay unresolved: a translucent color has no contrast of its own. */
const primitiveHex = (path: string, theme: any): string | undefined => {
  const p = path.trim().replace(/^\{|\}$/g, '').split('.');
  const at = p.indexOf('core');
  if (at < 0 || at > 1 || p[at + 1] !== 'palette') return undefined;
  const [palette, step, extra] = p.slice(at + 2);
  if (extra !== undefined) return undefined;
  if (step === undefined) return palette === 'white' ? '#ffffff' : palette === 'black' ? '#000000' : undefined;
  return (theme.palettes as { palette: string; steps: { key: string; hex: string }[] }[] | undefined)
    ?.find((x) => x.palette === palette)?.steps.find((x) => x.key === step)?.hex;
};
const minForKind = (kind?: string): number => (kind === 'ui' || kind === 'large-text' ? 3 : 4.5);

/** Said after a pair whose background has no ground of its own (#5868). DRAFT wording. */
const DEPENDS = ': see-through over content this check can\'t see, so measure it on the real content';

/**
 * A pair's lowest contrast as a person sees it in one mode (#5868), or `undefined` when no single answer exists.
 *  - The background is every color it shows as: `shownColors`, which lays a see-through fill over each ground it sits on.
 *  - A see-through foreground is laid over each of those, at the opacity that ships.
 *  - A scrim, veil or glass sits over a picture nobody has named. Every blend with it falls between the blend with black and
 *    the blend with white, so a pair whose worst picture passes always passes, and one whose best picture falls short always
 *    fails. In between it depends on the picture, and saying "fails" would change a correct screen: no answer here.
 */
const seenContrast = (fg: string, bg: string, roles: ModeResult['roles'], fgPrim: string | undefined, bgPrim: string | undefined, format: 'rgb' | 'hex', min: number): number | undefined => {
  const inkRole = fgPrim ? undefined : roles[fg];
  const ink = hexToRgb(fgPrim ?? inkRole!.hex), inkAlpha = inkRole?.alpha;
  const fill = bgPrim ? undefined : roles[bg];
  const veil = fill?.alpha;
  if (fill && veil !== undefined && !fill.tint && fill.model !== 'ink-on-composite') {
    if (inkAlpha !== undefined) return undefined;
    const onto = (v: number): RGB => paintedOver({ r: v, g: v, b: v }, hexToRgb(fill.hex), veil, format);
    const dark = onto(0), light = onto(255);
    const between = luminance(ink) > luminance(dark) && luminance(ink) < luminance(light);
    const ends = [contrast(ink, dark), contrast(ink, light)], worst = between ? 1 : Math.min(...ends);
    return worst >= min || Math.max(...ends) < min ? worst : undefined;
  }
  const over = (g: RGB): RGB => (inkAlpha === undefined ? ink : paintedOver(g, ink, inkAlpha, format));
  return Math.min(...(bgPrim ? [hexToRgb(bgPrim)] : shownColors(roles, bg, format)).map((g) => contrast(over(g), g)));
};

/**
 * Score the contrast compliance of the fg/bg colour pairs an agent used, across every mode the
 * theme generates. A pair fails if, in any mode where both roles resolve, the RAW contrast is
 * below the kind's floor. A see-through color is measured as it shows, at its lowest over the surfaces it sits on
 * (`seenContrast`, #5792, #5868). `theme` is a `brandTheme(...)` result (resolved via `resolveAllModes`).
 */
export const scoreContractCompliance = (pairs: UsedPair[], theme: any, tree?: any): ContractCompliance => {
  const modes = resolveAllModes(theme);
  let checked = 0, pass = 0;
  const failures: ContractCompliance['failures'] = [];
  const unresolved = new Set<string>(), leaks = new Set<string>();
  // #5088: a side written as a CSS custom property (`--<root>-…`, `--pds3-…`, either inside `var()`) reads as the tree
  // path it names, through the lookup `scoreConsumption` uses for refs, and then exactly as that path would. A property
  // no CSS build writes names nothing, so its pair is unresolved. Built only when a pair is CSS and the tree was given.
  let css: Map<string, string> | undefined;
  const side = (s: string): string => {
    const name = cssRefName(s);
    if (name === undefined || tree === undefined) return s;
    return (css ??= cssNames(cssPaths(tree, theme.root), theme.root)).get(name) ?? s;
  };
  for (const pair of pairs) {
    const fgP = side(pair.fg), bgP = side(pair.bg);
    const fgK = roleKey(fgP), bgK = roleKey(bgP), min = minForKind(pair.kind);
    const label = `${pair.fg} on ${pair.bg}`;
    const fgPrim = primitiveHex(fgP, theme), bgPrim = primitiveHex(bgP, theme);
    let anyResolved = false;
    for (const m of modes) {
      const fg = fgPrim ?? m.roles[fgK]?.hex, bg = bgPrim ?? m.roles[bgK]?.hex;
      if (!fg || !bg) continue;
      if (fgPrim || bgPrim) leaks.add(label);
      anyResolved = true;
      // CR-01: decide on the RAW ratio, floor only to display.
      const raw = seenContrast(fgK, bgK, m.roles, fgPrim, bgPrim, theme.colorFormat, min);
      if (raw === undefined) { unresolved.add(label + DEPENDS); continue; }
      checked++;
      if (raw >= min) pass++;
      else failures.push({ pair: label, mode: m.mode, ratio: floorRatio(raw), min });    // #3759: never rounds up onto `min`
    }
    if (!anyResolved) unresolved.add(label);
  }
  const combinations = pairs.length * modes.length;
  return { checked, pass, rate: checked ? pass / checked : 1, vacuous: checked === 0, coverage: combinations ? checked / combinations : 0,
    failures, unresolved: [...unresolved].sort(), leaks: [...leaks].sort() };
};
