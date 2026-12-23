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

import { contrastOnSurface, resolveAllModes } from './modes';
import { contrast, floorRatio, hexToRgb } from './color';
import { DTCG_TYPES, CSS_ONLY_TYPES } from './emit-dtcg-overlay';

/**
 * The ONE tier a consumer should not reference directly — the raw primitives the semantic layer is
 * built from. A single segment since #1102: `core.palette.*`, `core.dimension.*`, `core.font.*`.
 *
 * It used to be three top-level names, and the change is what makes `isPrimitiveRef` a one-segment
 * test rather than a membership test. That is deliberately the WEAKER-LOOKING check and the stronger
 * one: a fourth primitive group added under `core` is flagged automatically, where a group list would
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
  /** #4129: each invented ref, keyed as it is listed in `invented`, with the nearest real name in the same spelling
   *  (a CSS name for a CSS ref, a dotted path otherwise), by edit distance. A ref with no real name within
   *  `suggestionBound` has no key. */
  suggestions: Record<string, string>;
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

/** #4129 review: the furthest a suggestion may be from the invented name, in edits: a quarter of the name's length, and
 *  at least 2. A quarter covers a misspelled segment in a long path (`color.text.brand-strong` → `color.text.brand-subtle`,
 *  5 edits in 23 characters) and keeps a short or unrelated name from landing on a real but wrong one (`banana`,
 *  `type.title.md` → `icon.size.md` is 7 edits in 13). Past it there is no suggestion, because an agent that applied a
 *  far one would swap one wrong name for another and then score clean. */
export const suggestionBound = (length: number): number => Math.max(2, Math.floor(length / 4));

/** Levenshtein distance between `a` and `b` when it is at most `max`, else `max + 1`. Only the diagonal band `max` wide is
 *  computed, and a row whose every cell is past `max` stops the walk, so an unrelated pair costs a few rows. */
const boundedDistance = (a: string, b: string, max: number, rows: { prev: Int32Array; cur: Int32Array }): number => {
  const over = max + 1;
  if (Math.abs(a.length - b.length) > max) return over;
  let prev = rows.prev, cur = rows.cur;
  for (let j = 0; j <= b.length; j++) prev[j] = j < over ? j : over;
  for (let i = 1; i <= a.length; i++) {
    const lo = i - max > 1 ? i - max : 1, hi = i + max < b.length ? i + max : b.length, ai = a.charCodeAt(i - 1);
    cur[lo - 1] = lo === 1 ? (i < over ? i : over) : over;
    let rowMin = cur[lo - 1] ?? over;
    for (let j = lo; j <= hi; j++) {
      let v = (prev[j - 1] ?? over) + (ai === b.charCodeAt(j - 1) ? 0 : 1);
      const up = (prev[j] ?? over) + 1, left = (cur[j - 1] ?? over) + 1;
      if (up < v) v = up;
      if (left < v) v = left;
      if (v > over) v = over;
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (hi < b.length) cur[hi + 1] = over;
    if (rowMin > max) return over;
    const t = prev; prev = cur; cur = t;
  }
  const d = prev[b.length] ?? over;
  return d < over ? d : over;
};

/** The candidate nearest to `name` within `suggestionBound`, the alphabetically first on a tie; undefined when none is
 *  that close. `candidates` is built once per call and sorted by length, so a candidate too long or too short to be within
 *  the bound is never compared, and a ref longer than every candidate by more than the bound costs nothing. */
const nearest = (name: string, candidates: readonly string[]): string | undefined => {
  const max = suggestionBound(name.length);
  let best: string | undefined, bestD = max + 1;
  const rows = { prev: new Int32Array(name.length + max + 2), cur: new Int32Array(name.length + max + 2) };
  for (const c of candidates) {
    if (c.length < name.length - max) continue;
    if (c.length > name.length + max) break;
    const d = boundedDistance(name, c, Math.min(max, bestD), rows);
    if (d < bestD || (d === bestD && best !== undefined && c < best)) { best = c; bestD = d; }
  }
  return bestD <= max ? best : undefined;
};

/** Candidates sorted by length, then alphabetically, for `nearest`. */
const byLength = (names: Iterable<string>): string[] => [...names].sort((x, y) => x.length - y.length || (x < y ? -1 : x > y ? 1 : 0));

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
    for (const p of list) { const name = `${prefix}-${p.replace(/\./g, '-')}`; if (!css.has(name)) css.set(name, p); }
  }
  return css;
};

/** True if a root-relative token path reaches into the raw primitive tier (`core.palette.*` etc.). */
export const isPrimitiveRef = (path: string): boolean => path.split('.')[0] === PRIMITIVE_TIER;

/**
 * Score the token refs an agent's output uses against the generated tree. `refs` are token
 * references however the agent wrote them (brace / root-qualified / relative — normalised here).
 * Invented = doesn't resolve; primitive-leak = resolves but into a raw primitive tier.
 *
 * #4129: a CSS custom property (`--<root>-…`, the shipped `--pds3-…`, either inside `var(…)`) resolves by matching
 * the tree's own leaf paths with each `.` written as `-`, the mapping stock Style Dictionary's `name/kebab` makes.
 * Matching real leaves, rather than splitting the name back into segments, keeps a hyphen inside a segment
 * (`on-brand`) apart from one between segments. Each invented ref gets the nearest real name in its own spelling.
 */
export const scoreConsumption = (refs: string[], tree: any, root: string): ConsumptionScore => {
  const valid = tokenPaths(tree, root);
  // #5091: a CSS ref resolves only to a leaf a CSS build writes, so `--pds3-motion-spring-snappy` (a `spring`) is
  // invented: the tree has it, a browser does not. Its suggestions are drawn from the same leaves.
  const inCss = cssPaths(tree, root);
  const css = cssNames(inCss, root);
  const inventedSet = new Set<string>(), leakSet = new Set<string>();
  const canonical: Record<string, string> = {}, suggestions: Record<string, string> = {};
  // Suggestion candidates, built at most once per call (#4129 review): the dotted paths, and the same paths with `.` as
  // `-`, which a CSS ref is compared against once its prefix is set aside.
  let dotted: string[] | undefined, folded: string[] | undefined;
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
        if (cssName === undefined) {
          const hit = nearest(listed, dotted ??= byLength(valid));
          if (hit !== undefined) suggestions[listed] = hit;
        } else {
          // Matched without its prefix, and answered with it, so the suggestion is in the spelling written. A name with
          // neither prefix is read as a missing one, and answered with the brand's.
          const prefix = [SHIPPED_CSS_PREFIX, root].find((x) => cssName.startsWith(`${x}-`));
          const hit = nearest(prefix ? cssName.slice(prefix.length + 1) : cssName, folded ??= byLength([...inCss].map((x) => x.replace(/\./g, '-'))));
          if (hit !== undefined) suggestions[listed] = `--${prefix ?? root}-${hit}`;
        }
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
  unresolved: string[];   // pairs naming a role that isn't a resolvable colour role (unique, sorted)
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
  return [...(theme.palettes ?? []), ...Object.values(theme.offWhite ?? {})].map((x) => x as { palette: string; steps: { key: string; hex: string }[] })
    .find((x) => x.palette === palette)?.steps.find((x) => x.key === step)?.hex;
};
const minForKind = (kind?: string): number => (kind === 'ui' || kind === 'large-text' ? 3 : 4.5);

/**
 * Score the contrast compliance of the fg/bg colour pairs an agent used, across every mode the
 * theme generates. A pair fails if, in any mode where both roles resolve, the RAW contrast is
 * below the kind's floor. A quiet status background that is see-through in dark is measured as the color it makes over
 * each surface it sits on, and the lowest ratio counts (`contrastOnSurface`, #5792). `theme` is a `brandTheme(...)` result (resolved via `resolveAllModes`).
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
      anyResolved = true; checked++;
      // CR-01: decide on the RAW ratio, floor only to display. A see-through status background is measured as it shows (#5792).
      const raw = bgPrim ? contrast(hexToRgb(fg), hexToRgb(bgPrim)) : contrastOnSurface(hexToRgb(fg), m.roles, bgK, theme.colorFormat);
      if (raw >= min) pass++;
      else failures.push({ pair: label, mode: m.mode, ratio: floorRatio(raw), min });    // #3759: never rounds up onto `min`
    }
    if (!anyResolved) unresolved.add(label);
  }
  const combinations = pairs.length * modes.length;
  return { checked, pass, rate: checked ? pass / checked : 1, vacuous: checked === 0, coverage: combinations ? checked / combinations : 0,
    failures, unresolved: [...unresolved].sort(), leaks: [...leaks].sort() };
};
