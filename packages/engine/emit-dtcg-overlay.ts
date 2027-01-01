/**
 * emit-dtcg-overlay.ts — the CONFORMING projection of the canonical tree (#609).
 *
 * The canonical `out/<brand>.tokens.json` stays the source of truth: one tree, the whole alias graph,
 * per-mode values under `$extensions.prism3.modes`. That shape is right for us and **wrong for
 * everyone else** — DTCG defines `$extensions` as *ignorable*, so a conforming consumer reads one
 * value per token and silently gets a light-only system. Measured: a stock Style Dictionary emitted
 * 556 leaves → 556 CSS variables, 1:1, with 133 wrong for dark and no warning.
 *
 * So this emits a second, PROJECTED set that any conforming tool can read with no adapter:
 *
 *     <brand>.base.tokens.json          every DTCG-typed token, default-mode values, NO `$extensions`
 *     <brand>.<mode>.overlay.tokens.json  ONLY the leaves whose value differs from base, NO `$extensions`
 *     <brand>.web.base.tokens.json      the base, each typeface's `$value` its fallback stack (#4155; web only)
 *     <brand>.reduced-motion.media.tokens.json, <brand>.mobile.media.tokens.json
 *                                       overlays a media query applies, not a theme (#4146, #4152)
 *
 * Since #2552 (owner decision Q250 A) this set IS the consumer handoff: no `$extensions` anywhere, so no
 * vendor key, no build data and no internal prose travels to a client — see `buildOverlaySet`.
 *
 * "Every DTCG-typed token" is exact, and the qualifier is the fix in #642: a leaf whose `$type` is not
 * in the spec is omitted here, because a promise of conformance that carries an unresolvable type is
 * false. See `DTCG_TYPES` below.
 *
 * A consumer sources `base + overlay` and its own merge does the rest — verified against Style
 * Dictionary's native multi-source support, which produced output identical to a full per-mode tree
 * with **no preprocessor, no custom transform, no custom format**. That bar is the point: an adapter
 * we ship is an adapter every consumer inherits forever, so the projection has to stand on its own.
 *
 * WHY OVERLAYS RATHER THAN FULL PER-MODE TREES, which is the load-bearing choice:
 *
 *   • Size — a full tree per mode is ~76% redundant (133 of 556 leaves differ for dark). Measured
 *     across the theme axis, overlays cut the artifact set 1,532 KB → 685 KB.
 *   • **Orthogonality** — the real reason. Prism3's system has three independent axes (theme,
 *     breakpoint, viewport). Crossed directories need 4 × 5 × 2 = 40 files; base + per-axis overlays
 *     need 11, and a consumer composes `base + theme-dark + breakpoint-md + viewport-mobile`. A flat
 *     per-mode namespace cannot express that — which is exactly where Token Press's model fails on
 *     our output (`docs/12 §10b`).
 *
 * SCOPE — read this before assuming the file does more than it does. The `modes` extension carries
 * the **theme axis only** (`dark` / `hc-light` / `hc-dark`). Breakpoint and viewport are represented
 * elsewhere in the tree (`$extensions.prism3.responsive`, and the layout token values themselves), so
 * there is nothing here to flatten them from. The overlay FORM generalizes to all three; this
 * implementation covers the one axis the mechanism currently expresses.
 *
 * PURE — no `node:*`, no I/O. The writer lives in `emit-dtcg.ts`.
 */
import { reducedEasingRole, reducedKeepsDelay } from './theme-motion';
import { webFontName } from './font-name';

/** A DTCG node: either a group of children or a leaf carrying `$value`. */
type Node = Record<string, unknown>;

const isLeaf = (n: unknown): n is Node => !!n && typeof n === 'object' && '$value' in (n as Node);

/**
 * The types the DTCG spec defines. A leaf typed outside this set is omitted from the projection (#642).
 *
 * WHY, since "emit less" always looks like a downgrade: these two files exist to make a CONFORMANCE
 * promise, and a type no consumer can resolve makes that promise false while producing a garbage value
 * in the same stroke. Before this, a stock Style Dictionary read the three `spring` tokens, found no
 * transform for an unknown type, fell back to `String(value)` and emitted the literal text
 * `[object Object]` — present, counted, unusable. Omitted, a consumer sees no spring tokens, which is
 * honest and which they can act on.
 *
 * Omitted rather than moved to `$extensions` inside the projection. Both conform, but the canonical
 * tree already holds the data and a second copy in the projection's ignorable corner buys a stock
 * consumer nothing.
 *
 * `spring` REMAINS in the canonical `<brand>.tokens.json`, which is deliberately extension-based and
 * ours (#609), and remains in the token-name contract. Only its presence *here* was wrong. Nothing
 * about this decides springs' future: if the motion vocabulary ever becomes standard, `spring` joins
 * the list below and the projection gains those tokens back with no other change.
 *
 * This list is spelled out from the spec rather than derived from what we emit — a list built by
 * scanning our own output would call every type we ship conforming, including the next non-standard
 * one. `packages/tokens/check-consumability.mjs` deliberately keeps its OWN copy for the same reason;
 * see the note there before consolidating them.
 */
export const DTCG_TYPES: ReadonlySet<string> = new Set([
  // primitives
  'color', 'dimension', 'fontFamily', 'fontWeight', 'duration', 'cubicBezier', 'number',
  // composites
  'strokeStyle', 'border', 'transition', 'shadow', 'gradient', 'typography',
]);

/** Whether a leaf's `$type` is one a conforming consumer is defined to understand. */
export const isConformingLeaf = (n: Node): boolean => typeof n.$type === 'string' && DTCG_TYPES.has(n.$type as string);

/**
 * The custom types whose `$value` is already a CSS value, so a stock Style Dictionary can write it as it stands
 * (#3510). AUTHORED, like `DTCG_TYPES`: a type joins only by a decision that its value is CSS-ready, never by
 * being a string. `spring` is not here: its value is `{ damping, stiffness }`, which no CSS property holds.
 *
 * `linearEasing` is a spring sampled into a CSS `linear()` function (`spring.ts`, owner decision Q-SP1 E). DTCG
 * has no type for it, so it stays out of the conforming projection like any other custom type (#642).
 *
 * `springTransition` is a preset's composite where the preset is eased by a spring (#1756): aliases of its own duration,
 * easing and delay slots. DTCG's `transition` can't hold a `linear()` curve, so the projection leaves it out, and the
 * CSS-only source writes it as a `transition`, whose stock shorthand transform joins the three.
 */
export const CSS_ONLY_TYPES: ReadonlySet<string> = new Set(['linearEasing', 'springTransition']);

/**
 * THE CSS-ONLY SOURCE (#3510): the leaves of a `CSS_ONLY_TYPES` type, with no `$extensions`, as a third Style
 * Dictionary source beside the base and an overlay. Only the shippable CSS build reads it (`sd.ship.mjs`).
 *
 * Why a separate file rather than a leaf in the projection: the projection is a DTCG conformance promise, and a
 * DTCG tool MUST treat a token whose type it cannot determine as invalid. So the leaves a stock Style Dictionary
 * can pass through, but a conforming tool cannot read, sit in a file that makes no such promise. Stock Style
 * Dictionary has no transform for an unknown type and writes its string value unchanged, which is the CSS.
 *
 * A leaf here may not vary by mode: the file is added to every mode's build, so a per-mode value would ship the
 * base value in every block. That throws rather than ship wrong; if a CSS-only leaf ever varies by mode, it needs
 * overlays of its own.
 */
export const buildCssOnly = (tree: unknown): unknown => {
  const walk = (n: unknown, path: string): unknown => {
    if (!n || typeof n !== 'object') return undefined;
    if (isLeaf(n)) {
      if (typeof n.$type !== 'string' || !CSS_ONLY_TYPES.has(n.$type)) return undefined;
      const composite = n.$type === 'springTransition';
      if (!composite && typeof n.$value !== 'string') throw new Error(`emit-dtcg-overlay: CSS-only leaf ${path} (\`${n.$type}\`) must hold a CSS string, got ${typeof n.$value}`);
      if (((n.$extensions as Node | undefined)?.prism3 as Node | undefined)?.modes)
        throw new Error(`emit-dtcg-overlay: CSS-only leaf ${path} varies by mode, which the CSS-only source cannot carry (#3510)`);
      const leaf = stripExtensions(n) as Node;
      return composite ? { ...leaf, $type: 'transition' } : leaf;
    }
    const out: Node = {};
    for (const [k, v] of Object.entries(n as Node)) {
      if (k.startsWith('$')) continue;
      const child = walk(v, path ? `${path}.${k}` : k);
      if (child !== undefined) out[k] = child;
    }
    return Object.keys(out).length ? out : undefined;
  };
  return walk(tree, '') ?? {};
};

/** Every mode named by any leaf's `modes` extension, sorted. Walks the tree rather than taking a
 *  caller's list — a mode present on one leaf and absent from the argument would vanish silently. */
export const overlayModes = (tree: unknown): string[] => {
  const found = new Set<string>();
  const walk = (n: unknown): void => {
    if (!n || typeof n !== 'object') return;
    if (isLeaf(n)) {
      const modes = (n.$extensions as Node | undefined)?.prism3 as Node | undefined;
      for (const m of Object.keys((modes?.modes as Node | undefined) ?? {})) found.add(m);
      return;
    }
    for (const [k, v] of Object.entries(n as Node)) if (!k.startsWith('$')) walk(v);
  };
  walk(tree);
  return [...found].sort();
};

/**
 * One leaf as the projection carries it: the `modes` extension removed.
 *
 * Removing it is not tidying — it is the whole contract. A consumer that reads this file must not be
 * able to find a second value it is silently ignoring; if `modes` rode along, the base would be the
 * canonical tree again and the projection would buy nothing. Everything else under `$extensions`
 * stays HERE: it is descriptive (contrast ratings, provenance, Figma binding), not a hidden value, and
 * the internal metadata export keeps it. The handoff drops all of it one step later (`buildOverlaySet`,
 * #2552).
 */
const projectLeaf = (n: Node): Node => {
  const out = { ...n };
  const ext = out.$extensions as Node | undefined;
  const p3 = ext?.prism3 as Node | undefined;
  if (p3 && ('modes' in p3 || 'scripts' in p3)) {
    const { modes: _drop, scripts: _scripts, ...rest } = p3;
    out.$extensions = { ...ext, prism3: rest };
  }
  return out;
};

/**
 * The BASE tree: default-mode values, `modes` removed, non-DTCG types omitted (#642).
 *
 * Groups left empty by the omission are pruned — `motion.spring` with all three leaves gone would
 * otherwise ship as `"spring": {}`, which conforms but advertises a vocabulary the file does not carry.
 */
export const buildBase = (tree: unknown): unknown => {
  const strip = (n: unknown): unknown => {
    if (!n || typeof n !== 'object') return n;
    if (isLeaf(n)) return isConformingLeaf(n) ? projectLeaf(n) : undefined;
    const out: Node = {};
    let kept = 0;
    for (const [k, v] of Object.entries(n as Node)) {
      if (k.startsWith('$')) { out[k] = v; continue; }
      const child = strip(v);
      if (child !== undefined) { out[k] = child; kept++; }
    }
    return kept ? out : undefined;
  };
  return strip(tree) ?? {};
};

/**
 * The descriptive fields that describe ONE MODE'S VALUE rather than the leaf (#1257).
 *
 * AUTHORED, and the list is the whole rule: a base field named here is DROPPED when the mode entry
 * does not restate it, because for these fields a mode's silence is a claim rather than an
 * inheritance. `min` is the sharp case — a role gated at 4.5 in light and ungated in `hc-light`
 * emits no `min` in that mode entry, and carrying the base's forward would print a floor the mode
 * does not promise. Everything NOT named here (`role`, `figma`, `generated`, `layers`) describes the
 * leaf and survives untouched.
 *
 * The list is short because the producer is narrow: `tree.ts`'s color writer emits exactly these,
 * and shadow mode entries carry none of them (a shadow's `layers` is a COUNT and is mode-invariant —
 * measured, both modes carry 2). A new per-mode field must be added here or the overlay will print
 * the base's copy of it beside a different value, which is #1257 exactly.
 */
const MODE_SCOPED = ['aliasOf', 'contrast', 'against', 'min', 'contrastModel', 'legibleFor'] as const;

/**
 * One leaf as ONE MODE sees it: the mode's value, and the mode's OWN provenance (#1257).
 *
 * THE DEFECT THIS REPLACES, because the shape is worth more than the fix. The line was
 * `{ ...projectLeaf(n), ...m, $value: m.$value }` — the mode entry spread over the leaf's TOP level.
 * Its fields are `contrast`/`against`/`min`, which on a leaf live under `$extensions.prism3`, so the
 * spread landed the mode's correct rating OUTSIDE `$extensions` as a stray sibling of `$type` that no
 * consumer reads, and left the BASE's `aliasOf` and `contrast` sitting under `$extensions` beside a
 * value they do not describe. Measured on `main` before the fix: **2369 aliased color leaves across
 * all twelve overlays, every single one** naming a path its own `$value` does not resolve to —
 * `$value: {…palette.white}` beside `aliasOf: …palette.neutral.050` — and 2057 carrying a stale
 * contrast. The correct rating was present the whole time, at the top level, 163/163 right in
 * `ref-legacy.hc-light`. Nothing was computed wrongly; it was filed in the wrong place, which is why every
 * gate stayed green: `regen --check` compares bytes of what the engine writes, and the engine wrote
 * the wrong thing consistently.
 *
 * The merge is therefore INTO `$extensions.prism3`, not over the leaf, and it REPLACES rather than
 * overlays the `MODE_SCOPED` fields — see that list for why silence has to mean absence.
 */
const modeLeaf = (n: Node, m: Node): Node => {
  const { $value: modeValue, description: modeDescription, ...modeFields } = m;
  const projected = projectLeaf(n);
  const ext = (projected.$extensions as Node | undefined) ?? {};
  const p3: Node = { ...((ext.prism3 as Node | undefined) ?? {}) };
  for (const f of MODE_SCOPED) delete p3[f];
  // The mode's own prose replaces the base's (#1623 DT/T-1). An overlay is a separate DTCG document, so
  // its leaf can carry the `$description` true for ITS value; copying the base's is how every dark and
  // high-contrast overlay came to describe a light-mode value.
  return {
    ...projected, $value: modeValue,
    ...(typeof modeDescription === 'string' ? { $description: modeDescription } : {}),
    $extensions: { ...ext, prism3: { ...p3, ...modeFields } },
  };
};

/** The diagnostic for a mode entry the projector cannot read. Its own function so the message is one
 *  string rather than assembled at a throw site, and so a test can assert on it. */
const unreadableMode = (mode: string, m: unknown): string =>
  `emit-dtcg-overlay: mode entry '${mode}' exists but carries no $value ` +
  `(got ${Array.isArray(m) ? 'a bare array — this is the #708 shape' : m === null ? 'null' : typeof m}). ` +
  `Every mode entry must wrap its value: { $value: … }. An unreadable entry is a DEFECT, never an ` +
  `absence — returning undefined here is what silently dropped every mode-varying shadow from every ` +
  `overlay in all four brands. Normalize the producer (see tree.ts shadowLeaf); do not widen this guard.`;

/**
 * One mode's OVERLAY: only the leaves whose value differs from base, with empty groups pruned.
 *
 * A leaf that carries a `modes` entry EQUAL to its default is deliberately excluded — the engine
 * emits those (a mode can re-derive a value and land on the same one), and including them would make
 * every overlay look larger than the change it represents. Comparing values rather than trusting the
 * extension's presence is what keeps the overlay honest about what actually moves.
 *
 * THE #708 DIAGNOSIS, because it is the part a diff cannot show. This walk used to begin
 * `if (!m || !('$value' in m)) return undefined;` — a guard that was **correct about its own condition
 * and wrong about its assumption.** It really did test whether the entry wraps a `$value`; what it
 * assumed was that every entry does. Color entries wrap (`{ $value, contrast, … }`); shadow entries
 * were the bare layer array, so every mode-varying shadow failed the test and returned "no override."
 * All four brands shipped light-mode shadows in dark mode, and nothing anywhere reported it, because
 * `undefined` conflated two states needing opposite handling: "does not vary" (normal) and "cannot be
 * read" (a defect). The producer is normalized now, so the throw below should be unreachable — it stays
 * because unreachable-by-construction is exactly what this guard believed about itself before.
 */
export const buildOverlay = (tree: unknown, mode: string): unknown => {
  const walk = (n: unknown): unknown => {
    if (!n || typeof n !== 'object') return undefined;
    if (isLeaf(n)) {
      // Non-DTCG types are omitted here too (#642), not merely in the base. No `spring` leaf carries a
      // mode entry today, so this changes no committed byte — it is stated so the rule lives with BOTH
      // writers of the projection. A future non-standard type that did vary by mode would otherwise
      // reach a conforming consumer through the overlay while being correctly absent from the base.
      if (!isConformingLeaf(n)) return undefined;
      const p3 = ((n.$extensions as Node | undefined)?.prism3) as Node | undefined;
      const modes = p3?.modes as Node | undefined;
      // ABSENT means "this leaf does not vary in this mode" — the normal case, and the ONLY thing that
      // may return undefined here. Everything below is a shape question, and a shape we cannot read is
      // a defect rather than an absence (#708).
      if (!modes || !(mode in modes)) return undefined;
      const m = modes[mode] as Node | undefined;
      if (!m || typeof m !== 'object' || !('$value' in m)) throw new Error(unreadableMode(mode, m));
      // A leaf whose VALUE is unchanged still belongs here when its DESCRIPTION is not (#1623): a
      // consumer merging base + overlay would otherwise read the base's prose for this mode, which is
      // exactly the light-mode claim the per-mode description exists to replace.
      const sameProse = !('description' in m) || m.description === (n as Node).$description;
      if (JSON.stringify(m.$value) === JSON.stringify((n as Node).$value) && sameProse) return undefined;
      return modeLeaf(n, m);
    }
    const out: Node = {};
    for (const [k, v] of Object.entries(n as Node)) {
      if (k.startsWith('$')) continue;
      const child = walk(v);
      if (child !== undefined) out[k] = child;
    }
    return Object.keys(out).length ? out : undefined;
  };
  return walk(tree) ?? {};
};

/** Count of `$value` leaves — used by callers to report and gate overlay size. */
export const leafCount = (n: unknown): number => {
  if (!n || typeof n !== 'object') return 0;
  if (isLeaf(n)) return 1;
  let c = 0;
  for (const [k, v] of Object.entries(n as Node)) if (!k.startsWith('$')) c += leafCount(v);
  return c;
};

/** The tree with every `$extensions` key removed, at any depth. Key order is otherwise kept. */
export const stripExtensions = (n: unknown): unknown => {
  if (Array.isArray(n)) return n.map(stripExtensions);
  if (!n || typeof n !== 'object') return n;
  const out: Node = {};
  for (const [k, v] of Object.entries(n as Node)) if (k !== '$extensions') out[k] = stripExtensions(v);
  return out;
};

/**
 * The WEB base (#4155, owner decision B, 2026-11-19): the conforming base with each typeface's curated fallback
 * stack folded into its `$value`, as DTCG 2025.10 §8.3's array form, primary family first. Stripped like the base.
 *
 * WHY A SEPARATE FILE and not the base itself: the base is the platform-NEUTRAL handoff (#609), and a stack such
 * as `system-ui, -apple-system, Segoe UI, …` means nothing to an Android `fontFamily` — stock Style Dictionary's
 * android group writes the whole list as one `<string>`, which no platform resolves. The web reads it as written,
 * so only the web build (`packages/tokens/sd.ship.mjs`) sources this file in place of the base. The canonical tree
 * keeps one family under `$value` and the stack under `$extensions.prism3.fallbackStack` (#105.3), so the Figma and
 * TokenPress round trip doesn't move. Typefaces don't vary by mode, so the overlays need no web flavor.
 *
 * Every other leaf is the base's, byte for byte; a `fontFamily` leaf with no stack keeps its single family.
 */
export const buildWebBase = (tree: unknown): unknown => {
  const stack = (n: unknown): unknown => {
    if (!n || typeof n !== 'object') return n;
    if (isLeaf(n)) {
      const fallback = ((n.$extensions as Node | undefined)?.prism3 as Node | undefined)?.fallbackStack;
      if (n.$type !== 'fontFamily' || typeof n.$value !== 'string') return n;
      const own = /^\{.*\}$/.test(n.$value) ? n.$value : webFontName(n.$value);   // an alias stays one
      return { ...n, $value: Array.isArray(fallback) && fallback.length ? [own, ...fallback.map((f) => webFontName(String(f)))] : own };
    }
    const out: Node = {};
    for (const [k, v] of Object.entries(n as Node)) out[k] = k.startsWith('$') ? v : stack(v);
    return out;
  };
  // The same projection as the base in `buildOverlaySet` (tracking in px, #4128; DTCG 2025.10 value forms, #4123),
  // so the web base still differs from the base only in its typefaces.
  return conformValues(stripExtensions(stack(buildBase(trackingInPx(tree)))));
};

/**
 * The whole projected set for one brand: the base plus one overlay per mode — THE CONSUMER SET (#2552, owner
 * decision Q250 A).
 *
 * By default every `$extensions` is removed, so a token carries only `$value`, `$type` and `$description` and the
 * files carry no generator stamp, no `decisions` log and no per-token build data. DTCG says a tool MUST preserve
 * what it does not understand, so anything left here travels into every client pipeline. The strip is safe HERE
 * and nowhere upstream: the canonical tree keeps each non-default mode inside `$extensions.prism3.modes`, and this
 * projection has already moved those values into their own overlays, so removing the extensions costs no value.
 * That is why the single-file tree stays internal and this set is the handoff.
 *
 * `metadata: true` keeps the build metadata — the studio's internal "Include build metadata" export. `buildBase` and
 * `buildOverlay` below are the metadata-keeping primitives; the strip is the one step after them.
 */
/**
 * DTCG 2025.10 VALUE FORMS (#4123, owner decision A). The canonical tree writes literals in the older drafts' string
 * forms (`"16px"`, `"#0a12281a"`, `"rgb(…)"`), and every reader in this repo reads them that way, so the conversion
 * happens here, at the handoff, and nowhere upstream:
 *
 *   color      Color module §4.1: `{ colorSpace: 'srgb', components: [r, g, b], alpha?, hex }`. `components` are 0–1,
 *              `hex` is the six-digit sRGB fallback, and `alpha` is written only when it is below 1.
 *   dimension  Format §8.2: `{ value, unit }`, the unit `px` or `rem`.
 *
 * The same rules apply inside composites: a shadow layer's `color`, `offsetX`, `offsetY`, `blur` and `spread`. An
 * alias (`{a.b}`) is a reference, not a literal, and stays as it is.
 *
 * DURATION STAYS A STRING (`"200ms"`), on purpose. Option A kept string forms where stock Style Dictionary can't read
 * the objects, and measured on 5.5 it can't: a `{ value: 200, unit: 'ms' }` duration, alone or as a transition's
 * `delay`, comes out as `[object Object]` in CSS, Swift, Kotlin and Android, where the string comes out as `200ms`.
 * Color and dimension objects come out byte-identical to their strings on every platform. So durations depart from
 * Format §8.5 until Style Dictionary reads them (its #1590), and `packages/tokens/README.md` says so.
 */
const HEX = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i;
const RGB = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i;
const DIM = /^(-?\d+(?:\.\d+)?)(px|rem)$/;
const round4 = (x: number): number => Math.round(x * 10000) / 10000;
const hex2 = (n: number): string => Math.round(n).toString(16).padStart(2, '0');
export const conformColor = (v: unknown): unknown => {
  if (typeof v !== 'string') return v;
  let rgb: number[], alpha: number;
  const h = HEX.exec(v);
  const r = h ? null : RGB.exec(v);
  if (h) {
    rgb = [0, 2, 4].map((i) => parseInt(h[1]!.slice(i, i + 2), 16));
    alpha = h[2] ? parseInt(h[2], 16) / 255 : 1;
  } else if (r) {
    rgb = [r[1], r[2], r[3]].map(Number);
    alpha = r[4] === undefined ? 1 : Number(r[4]);
  } else return v;
  return {
    colorSpace: 'srgb',
    components: rgb.map((c) => round4(c / 255)),
    ...(alpha < 1 ? { alpha: round4(alpha) } : {}),
    hex: `#${rgb.map(hex2).join('')}`,
  };
};
export const conformDimension = (v: unknown): unknown => {
  const m = typeof v === 'string' ? DIM.exec(v) : null;
  return m ? { value: Number(m[1]), unit: m[2] } : v;
};
const SHADOW_DIMS = ['offsetX', 'offsetY', 'blur', 'spread'];
const conformLayer = (l: unknown): unknown => {
  if (!l || typeof l !== 'object') return l;
  const out: Node = { ...(l as Node) };
  if ('color' in out) out.color = conformColor(out.color);
  for (const k of SHADOW_DIMS) if (k in out) out[k] = conformDimension(out[k]);
  return out;
};
/** A copy of `n` with every literal color and dimension, at any depth, in its DTCG 2025.10 object form. */
export const conformValues = (n: unknown): unknown => {
  if (!n || typeof n !== 'object' || Array.isArray(n)) return n;
  const node = n as Node;
  if (isLeaf(node)) {
    const t = node.$type;
    const v = node.$value;
    const $value = t === 'color' ? conformColor(v)
      : t === 'dimension' ? conformDimension(v)
      : t === 'shadow' ? (Array.isArray(v) ? v.map(conformLayer) : conformLayer(v))
      : v;
    return { ...node, $value };
  }
  return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, k.startsWith('$') ? v : conformValues(v)]));
};

/**
 * TRACKING IN PX INSIDE A TYPE STYLE (#4128, owner decision A). DTCG Format §9.8 types a typography value's
 * `letterSpacing` as a dimension, and the canonical composite aliases `core.font.letter-spacing-role.*`, a `number`
 * multiplier of the font size (Q175 A). So the projection writes each style's tracking resolved: the multiplier times
 * that style's font size in px, rounded to 0.01px, as `{ value, unit: 'px' }`. The standalone `number` ladder is
 * unchanged. Per mode: where a mode's multiplier or font size differs, the resolved value differs too, so the style
 * gets a mode entry and lands in that mode's overlay. Works on a copy of the canonical tree; the tree itself keeps
 * the alias, which the Figma emitter and every other reader still use.
 */
const trackingInPx = (tree: unknown): unknown => {
  const copy = JSON.parse(JSON.stringify(tree)) as Node;
  const modes = overlayModes(tree);
  const leafAt = (ref: string): Node | undefined => {
    let cur: unknown = copy;
    for (const k of ref.split('.')) cur = cur && typeof cur === 'object' ? (cur as Node)[k] : undefined;
    return isLeaf(cur) ? cur : undefined;
  };
  const valueIn = (leaf: Node, mode?: string): unknown => {
    const m = mode ? ((leaf.$extensions as any)?.prism3?.modes?.[mode] as Node | undefined) : undefined;
    return m && '$value' in m ? m.$value : leaf.$value;
  };
  /** Follow aliases to a literal, in `mode` where a leaf carries one. */
  const resolve = (v: unknown, mode: string | undefined, depth = 0): { v: unknown; leaf?: Node } => {
    const ref = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v)?.[1] : undefined;
    if (!ref || depth > 20) return { v };
    const leaf = leafAt(ref);
    if (!leaf) return { v: undefined };
    const next = valueIn(leaf, mode);
    const out = resolve(next, mode, depth + 1);
    return { v: out.v, leaf: out.leaf ?? leaf };
  };
  const px = (v: unknown, leaf?: Node): number | undefined => {
    const known = (leaf?.$extensions as any)?.prism3?.px;
    if (typeof known === 'number' && typeof v === 'string' && v === leaf?.$value) return known;
    const m = typeof v === 'string' ? /^(-?\d+(?:\.\d+)?)(px|rem)$/.exec(v) : null;
    return m ? Number(m[1]) * (m[2] === 'rem' ? 16 : 1) : undefined;
  };
  const tracking = (value: Node, mode: string | undefined): unknown => {
    const mult = resolve(value.letterSpacing, mode).v;
    const size = resolve(value.fontSize, mode);
    const sizePx = px(size.v, size.leaf);
    if (typeof mult !== 'number' || sizePx === undefined) return value.letterSpacing;
    const r = Math.round(mult * sizePx * 100) / 100;
    return { value: r === 0 ? 0 : r, unit: 'px' };
  };
  const walk = (n: unknown): void => {
    if (!n || typeof n !== 'object') return;
    const node = n as Node;
    if (isLeaf(node)) {
      if (node.$type !== 'typography' || !node.$value || typeof node.$value !== 'object') return;
      const base = node.$value as Node;
      if (!('letterSpacing' in base)) return;
      const baseLs = tracking(base, undefined);
      for (const mode of modes) {
        const ext = ((node.$extensions ??= {}) as any);
        const entry = ext.prism3?.modes?.[mode] as Node | undefined;
        const modeValue = (entry && typeof entry.$value === 'object' ? entry.$value : base) as Node;
        const ls = tracking(modeValue, mode);
        if (entry) entry.$value = { ...modeValue, letterSpacing: ls };
        else if (JSON.stringify(ls) !== JSON.stringify(baseLs)) ((ext.prism3 ??= {}).modes ??= {})[mode] = { $value: { ...base, letterSpacing: ls } };
      }
      node.$value = { ...base, letterSpacing: baseLs };
      return;
    }
    for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) walk(v);
  };
  walk(copy);
  return copy;
};

/**
 * A MODE'S NOTE NAMES WHAT ITS ALIASES LAND ON THERE (#6112). A type style's note names its face, and a preset's the curve
 * its easing role is on. A mode moves the font category or the role, never the style or the preset (#415), so those have no
 * entry of their own and kept the first brand's words. Here such a leaf gets one: the same value, with the name changed.
 * An entry that already carries words (#6026) keeps them. Edits the copy `trackingInPx` made.
 */
const notesInMode = (tree: Node): Node => {
  const at = (v: unknown): { path: string; leaf: Node } | undefined => {
    const path = typeof v === 'string' ? /^\{([^}]+)\}$/.exec(v)?.[1] : undefined;
    const leaf = path?.split('.').reduce<unknown>((n, k) => (n as Node | undefined)?.[k], tree);
    return path && isLeaf(leaf) ? { path, leaf } : undefined;
  };
  const modesIn = (leaf: Node): Record<string, Node> => (leaf.$extensions as any)?.prism3?.modes ?? {};
  /** How a note writes a typeface (" Inter,") or a curve ("(decelerate)"). */
  const said = (v: unknown): string | undefined => {
    const hit = at(v);
    if (hit?.leaf.$type === 'fontFamily') return ` ${[hit.leaf.$value].flat()[0]},`;
    return hit?.leaf.$type === 'cubicBezier' ? `(${hit.path.split('.').pop()})` : undefined;
  };
  /** The first link of `v`'s chain that `mode` moves: what it lands on in the base, and there. */
  const moved = (v: unknown, mode: string): [unknown, unknown] | undefined => {
    for (let hit = at(v), hops = 0; hit && hops < 10; hit = at(hit.leaf.$value), hops++) {
      const own = modesIn(hit.leaf)[mode]?.$value;
      if (own !== undefined && own !== hit.leaf.$value) return [hit.leaf.$value, own];
    }
    return undefined;
  };
  const modes = overlayModes(tree);
  const walk = (n: unknown): void => {
    if (!n || typeof n !== 'object') return;
    if (!isLeaf(n)) { for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) walk(v); return; }
    const v = n.$value, note = n.$description;
    if (typeof note !== 'string') return;
    for (const mode of modes) {
      const entry = modesIn(n)[mode];
      if (entry?.description !== undefined) continue;
      let own: string = note;
      for (const ref of v && typeof v === 'object' && !Array.isArray(v) ? Object.values(v) : [v]) {
        const [from, to] = (moved(ref, mode) ?? []).map(said);
        if (from && to) own = own.replace(from, () => to);
      }
      if (own !== note) (((n.$extensions ??= {}) as any).prism3 ??= {}).modes = { ...modesIn(n), [mode]: { $value: v, ...entry, description: own } };
    }
  };
  walk(tree);
  return tree;
};

export const buildOverlaySet = (tree: unknown, opts: { metadata?: boolean } = {}): { base: unknown; overlays: Array<{ mode: string; tree: unknown }> } => {
  const keep = (t: unknown): unknown => conformValues(opts.metadata ? t : stripExtensions(t));
  const projected = notesInMode(trackingInPx(tree) as Node);
  return {
    base: keep(buildBase(projected)),
    overlays: overlayModes(projected).map((mode) => ({ mode, tree: keep(buildOverlay(projected, mode)) })),
  };
};

/**
 * THE REDUCED-MOTION MEDIA OVERLAY (#4146, owner decisions A of 2026-11-19 and 2026-12-04):
 * `out/<brand>.reduced-motion.media.tokens.json`.
 *
 * A theme overlay is applied by `data-theme`; this one is applied by a media query, `prefers-reduced-motion: reduce`.
 * It is named `.media.` rather than `.overlay.` so that no theme-mode reader picks it up: every reader of `out/`
 * finds modes by the `.overlay.` suffix, and this is not a mode of the canonical tree.
 *
 * What it holds, and nothing else: each duration role re-pointed at its reduced twin
 * (`motion.duration.<role>` → `{motion.duration-reduced.<role>}`), and each preset's `duration` re-pointed at the
 * same preset's `duration-reduced`. For a brand that sets them, also a preset's `delay` re-pointed at
 * `duration-ms.0` and a spring `easing` at a curve role (Q-MH6 A, #1756). Composed after the base (`base + this`), every `duration.*` and every
 * `motion.preset.<name>.transition` that is built on one follows the user's setting. The twins already exist; this adds no token and
 * moves no name.
 *
 * `spin` and `sweep` are left alone (`REDUCED_MOTION_KEPT`): a spinner and a progress sweep loop, and their reduced
 * twins are slower loops a component picks on purpose (`prism3-motion` R7), not a shorter transition.
 *
 * Aliases, not values, so a consumer that overrides a reduced twin is followed. Built from the CONFORMING base (no
 * `$extensions`, no `$description`): each leaf carries `$type` and `$value` only.
 *
 * PURE — no I/O. The writer is `emit-dtcg.ts`.
 */
export const REDUCED_MOTION_KEPT: ReadonlySet<string> = new Set(['spin', 'sweep']);

/** The `motion` group of a tree and its alias prefix: `{ path: ['pds3', 'motion'], node }`, or undefined. */
const findMotion = (n: unknown, path: string[] = []): { path: string[]; node: Node } | undefined => {
  if (!n || typeof n !== 'object' || isLeaf(n)) return undefined;
  for (const [k, v] of Object.entries(n as Node)) {
    if (k.startsWith('$')) continue;
    if (k === 'motion' && v && typeof v === 'object' && (v as Node).duration && (v as Node)['duration-reduced']) return { path: [...path, k], node: v as Node };
    const hit = findMotion(v, [...path, k]);
    if (hit) return hit;
  }
  return undefined;
};

export const buildReducedMotionMedia = (base: unknown, tree: unknown): unknown => {
  const motion = findMotion(base);
  if (!motion) throw new Error('buildReducedMotionMedia: the base has no motion group with `duration` and `duration-reduced`');
  const ref = (...p: string[]): string => `{${[...motion.path, ...p].join('.')}}`;
  const out: Node = {};
  const durations = motion.node.duration as Node;
  const reduced = motion.node['duration-reduced'] as Node;
  const roles: Node = {};
  for (const [role, leaf] of Object.entries(durations)) {
    if (role.startsWith('$') || !isLeaf(leaf) || REDUCED_MOTION_KEPT.has(role)) continue;
    if (!isLeaf(reduced[role])) throw new Error(`buildReducedMotionMedia: duration role '${role}' has no reduced twin`);
    roles[role] = { $type: 'duration', $value: ref('duration-reduced', role) };
  }
  out.duration = roles;
  // Each preset (and each preset's exit) that carries both a `duration` and a `duration-reduced`.
  const presets = (n: unknown, p: string[]): Node | undefined => {
    if (!n || typeof n !== 'object' || isLeaf(n)) return undefined;
    const g = n as Node;
    const own: Node = {};
    if (isLeaf(g.duration) && isLeaf(g['duration-reduced'])) own.duration = { $type: 'duration', $value: ref(...p, 'duration-reduced') };
    for (const [k, v] of Object.entries(g)) {
      if (k.startsWith('$') || k === 'duration' || k === 'duration-reduced') continue;
      const sub = presets(v, [...p, k]);
      if (sub) own[k] = sub;
    }
    return Object.keys(own).length ? own : undefined;
  };
  const preset = presets(motion.node.preset, ['preset']) ?? {};
  // DELAYS AND SPRINGS GO TOO (Q-MH6 A, #1756). Read off the TREE: the conforming base leaves a spring's `linear()`
  // easing out (#642), so only the tree says which halves play one. A half that names a delay starts at once, and a
  // half on a spring takes its own default curve role. A brand with neither adds nothing here.
  const own = (findMotion(tree)?.node.preset ?? {}) as Node;
  const halfAt = (name: string, exit: boolean): Node => {
    const at = (preset[name] ??= {}) as Node;
    return (exit ? (at.exit ??= {}) : at) as Node;
  };
  for (const [name, p] of Object.entries(own)) {
    for (const exit of [false, true]) {
      const h = (exit ? (p as Node).exit : p) as Node | undefined;
      if (!h) continue;
      const aliasOf = (slot: string): string => String((h[slot] as Node | undefined)?.$value ?? '');
      const delayName = /\.motion\.delay\.([a-z-]+)\}$/.exec(aliasOf('delay'))?.[1];
      if (delayName && !reducedKeepsDelay(delayName)) halfAt(name, exit).delay = { $type: 'duration', $value: ref('duration-ms', '0') };
      if (aliasOf('easing').includes('.motion.spring-easing.')) halfAt(name, exit).easing = { $type: 'cubicBezier', $value: ref('easing-role', reducedEasingRole(name, exit)) };
    }
  }
  if (Object.keys(preset).length) out.preset = preset;
  // Rebuild the path down to `motion`, so the overlay merges onto the base at the same place.
  return motion.path.reduceRight<Node>((acc, k) => ({ [k]: acc }), out);
};

/**
 * THE MOBILE MEDIA OVERLAYS (#4152, owner decisions of 2026-11-19 and 2026-12-22): `out/<brand>.mobile.media.tokens.json`,
 * and `out/<brand>.mobile.<mode>.media.tokens.json` for a mode that needs its own.
 *
 * The base and each theme overlay hold a fluid style at its desktop size; its phone size is only in the canonical tree's
 * `$extensions.prism3.responsive`, which the projection drops. These files carry it: every fluid type style with its
 * `fontSize` at the responsive minimum. `.media.`, like the reduced-motion overlay, because a media query applies it.
 *
 * TRACKING IS RESOLVED AGAIN. The projection writes `letterSpacing` in px at the style's font size (#4128), so moving
 * `fontSize` alone would keep the desktop tracking on a phone. The sizes move first and `trackingInPx` runs after.
 * `lineHeight` is an alias of a unitless role, so it follows the size as it stands.
 *
 * WHY A MODE CAN NEED ITS OWN FILE. A typography value is one composite: restating it restates the slant, the weight and
 * the size with it. So the base's phone values, applied under every theme, would undo a mode that sets any of those
 * itself (the house brand's Brand B is italic where the base is upright). A mode's file holds only the styles whose
 * phone value differs from the base's; most modes have none, and then there is no file.
 *
 * MOTION ON A PHONE (Q-MH7 A, #1756). A preset the brand points elsewhere on phones is here too, in the base's file: its
 * `duration`, `duration-reduced` and `easing`, each an alias. An alias follows the theme it is read in, so no mode needs
 * its own. It restates the reduced twin because the reduced-motion overlay reads it.
 *
 * The base's tree is `{}` when the brand's type is static (`responsive.fluid: false`) and its motion is the same on a phone.
 * PURE — no I/O. The writers are `emit-dtcg.ts` and `brand-css.ts`.
 */
export const buildMobileMedia = (tree: unknown): { base: unknown; modes: Array<{ mode: string; tree: unknown }> } => {
  type Responsive = { fluid?: boolean; min?: { ref: string } };
  const modes = overlayModes(tree);
  const prism3 = (n: Node): Node => ((n.$extensions as Node | undefined)?.prism3 ?? {}) as Node;
  const entryOf = (n: Node, mode: string): Node | undefined => (prism3(n).modes as Record<string, Node> | undefined)?.[mode];
  // A mode that re-sizes a style carries its own pair; one that doesn't shares the base's.
  const responsive = (n: Node, mode?: string): Responsive =>
    ((mode ? entryOf(n, mode)?.responsive : undefined) ?? prism3(n).responsive ?? {}) as Responsive;
  const isType = (n: Node): boolean => n.$type === 'typography' && !!n.$value && typeof n.$value === 'object';
  const atMin = (value: unknown, r: Responsive): unknown => (r.fluid && r.min ? { ...(value as Node), fontSize: r.min.ref } : value);

  const copy = JSON.parse(JSON.stringify(tree)) as unknown;
  const shrink = (n: unknown): void => {
    if (!n || typeof n !== 'object') return;
    if (isLeaf(n)) {
      if (!isType(n)) return;
      for (const mode of modes) {
        const entry = entryOf(n, mode);
        if (entry) entry.$value = atMin(entry.$value, responsive(n, mode));
      }
      n.$value = atMin(n.$value, responsive(n));
      return;
    }
    for (const [k, v] of Object.entries(n as Node)) if (!k.startsWith('$')) shrink(v);
  };
  shrink(copy);
  const phone = trackingInPx(copy);

  const pick = (valueOf: (n: Node) => unknown, withMotion = false): unknown => {
    const walk = (n: unknown): unknown => {
      if (!n || typeof n !== 'object') return undefined;
      if (isLeaf(n)) {
        const motion = withMotion ? (prism3(n).phone as { $type: string; aliasOf: string } | undefined) : undefined;
        if (motion) return { $type: motion.$type, $value: `{${motion.aliasOf}}` };
        const $value = isType(n) ? valueOf(n) : undefined;
        return $value === undefined ? undefined : { $type: 'typography', $value };
      }
      const out: Node = {};
      for (const [k, v] of Object.entries(n as Node)) {
        const child = k.startsWith('$') ? undefined : walk(v);
        if (child !== undefined) out[k] = child;
      }
      return Object.keys(out).length ? out : undefined;
    };
    return walk(phone);
  };
  return {
    base: pick((n) => (responsive(n).fluid ? n.$value : undefined), true) ?? {},
    modes: modes.flatMap((mode) => {
      const own = pick((n) => {
        const entry = entryOf(n, mode);
        if (!entry) return undefined;
        // Where the base is fluid its phone value reaches this theme too, so any difference has to be restated.
        // Where it isn't, the theme's own block still stands, unless the style is fluid in this mode alone.
        return (responsive(n).fluid ? JSON.stringify(entry.$value) !== JSON.stringify(n.$value) : responsive(n, mode).fluid)
          ? entry.$value : undefined;
      });
      return own === undefined ? [] : [{ mode, tree: own }];
    }),
  };
};

/**
 * A PHONE UNDER REDUCED MOTION (Q-MH7 A, #1756): the one thing neither overlay can say alone. The reduced-motion overlay takes
 * a preset off its spring and onto its default curve, at every width. Where the brand gave that preset a curve of its own on
 * phones, a phone keeps it: this overlay, composed last and applied where both queries match, points `easing` back at it.
 * Undefined, and no file, for a brand with no such preset.
 */
export const buildPhoneReducedMedia = (tree: unknown): unknown => {
  const motion = findMotion(tree);
  if (!motion) return undefined;
  const out: Node = {};
  for (const [name, p] of Object.entries((motion.node.preset ?? {}) as Node)) for (const exit of [false, true]) {
    const easing = ((exit ? (p as Node).exit : p) as Node | undefined)?.easing as Node | undefined;
    const phone = ((easing?.$extensions as Node | undefined)?.prism3 as Node | undefined)?.phone as { aliasOf: string } | undefined;
    if (easing?.$type !== 'linearEasing' || !phone || phone.aliasOf === [...motion.path, 'easing-role', reducedEasingRole(name, exit)].join('.')) continue;
    const at = (out[name] ??= {}) as Node;
    (exit ? ((at.exit ??= {}) as Node) : at).easing = { $type: 'cubicBezier', $value: `{${phone.aliasOf}}` };
  }
  return Object.keys(out).length ? [...motion.path, 'preset'].reduceRight<Node>((acc, k) => ({ [k]: acc }), out) : undefined;
};
/** That overlay's file. Not `<id>.mobile.reduced-motion…`, which is the phone file of a theme named `reduced-motion`. */
export const phoneReducedFile = (id: string): string => `${id}.reduced-motion.mobile.media.tokens.json`;

/** Every mobile media overlay of a brand, by file name: the base's always, then each mode's that has one (#4152). */
export const mobileMediaFiles = (tree: unknown, id: string): Array<{ name: string; tree: unknown }> => {
  const { base, modes } = buildMobileMedia(tree);
  return [{ name: `${id}.mobile.media.tokens.json`, tree: base },
    ...modes.map((m) => ({ name: `${id}.mobile.${m.mode}.media.tokens.json`, tree: m.tree }))];
};

/** One brand as code picks it (docs/47 §3 step 8): its `data-brand` name, which is its mode in Figma's `brand`, and the
 *  mode of the token files that holds each of its appearances. The file's own brand holds the plain names. */
export type CodeBrand = { name: string; modes: Partial<Record<'light' | 'dark' | 'hc-light' | 'hc-dark', string>> };
/** The brands a canonical tree holds (`codeBrandsOf`), the file's own first. Empty for a file with one brand. */
export const treeBrands = (tree: unknown): CodeBrand[] =>
  ((((tree as Node | undefined)?.$extensions as Node | undefined)?.prism3 as Node | undefined)?.brands as CodeBrand[] | undefined) ?? [];

/**
 * WHAT `data-brand` HAS TO SET (#4472, docs/47 §3 step 8): `out/<brand>.brand-scope.json`, every leaf whose value can
 * differ between two of the file's brands or appearances, at its web-base value. The CSS build adds a mode's overlay to it
 * and gets that mode's whole difference from every other. Every other name holds one value in every block, so an element
 * inherits it, and the brand rules can leave it out.
 *
 * AN ALIAS COUNTS. A CSS custom property resolves its `var()` where it is declared, so a name that never varies itself but
 * points at one that does has to be declared again beside it. So the set is closed over aliases, in every mode, and over
 * the ones a phone takes instead (`phone`, #1756): a preset can hold one time in every brand and another on a phone.
 */
export const buildBrandScope = (webBase: unknown, overlays: ReadonlyArray<{ tree: unknown }>, phone: unknown = {}): unknown => {
  const varies = new Set<string>();
  const refs = new Map<string, Set<string>>();
  const read = (n: unknown, path: string, overlay: boolean): void => {
    if (!n || typeof n !== 'object') return;
    if (isLeaf(n)) {
      if (overlay) varies.add(path);
      const to = refs.get(path) ?? new Set<string>();
      for (const m of JSON.stringify(n.$value).matchAll(/"\{([^}"]+)\}"/g)) to.add(m[1]!);
      refs.set(path, to);
      return;
    }
    for (const [k, v] of Object.entries(n as Node)) if (!k.startsWith('$')) read(v, path ? `${path}.${k}` : k, overlay);
  };
  read(webBase, '', false);
  read(phone, '', false);
  for (const o of overlays) read(o.tree, '', true);
  for (let grew = true; grew;) {
    grew = false;
    for (const [path, to] of refs) if (!varies.has(path) && [...to].some((t) => varies.has(t))) { varies.add(path); grew = true; }
  }
  const pick = (n: unknown, path: string): unknown => {
    if (!n || typeof n !== 'object') return undefined;
    if (isLeaf(n)) return varies.has(path) ? { $type: n.$type, $value: n.$value } : undefined;
    const out: Node = {};
    for (const [k, v] of Object.entries(n as Node)) {
      const child = k.startsWith('$') ? undefined : pick(v, path ? `${path}.${k}` : k);
      if (child !== undefined) out[k] = child;
    }
    return Object.keys(out).length ? out : undefined;
  };
  return pick(webBase, '') ?? {};
};

/** The two files the CSS build reads to write `data-brand` rules, by file name: which mode is which brand's which
 *  appearance, and what those rules set. None for a file with one brand, so its CSS doesn't change. */
export const brandFiles = (tree: unknown, id: string): Array<{ name: string; tree: unknown }> => {
  const brands = treeBrands(tree);
  return brands.length ? [
    { name: `${id}.brands.json`, tree: brands },
    { name: `${id}.brand-scope.json`, tree: buildBrandScope(buildWebBase(tree), buildOverlaySet(tree).overlays, buildMobileMedia(tree).base) },
  ] : [];
};

/**
 * TYPE IN ANOTHER SCRIPT (#5510 PR 8). A style's value in each of the brand's scripts is in the canonical tree
 * (`$extensions.prism3.scripts`, `tree.ts`), which the projection drops. Two sets of files carry it out, and a brand with no
 * `scripts` gets neither. A type style's value in a script is `tree.ts`'s `scriptValues`.
 *
 * `scriptOverlayFiles`, FOR ANY TOOL: every type style at its Arabic value, and every letter spacing role at 0, composed after the
 * base like a theme overlay. The roles are there because CSS sets letter spacing beside a style's `font`, from its role, and
 * any letter spacing breaks Arabic's joined letters.
 *   `<brand>.arabic.script.tokens.json`                 the styles in Arabic
 *   `<brand>.arabic.<mode>.script.tokens.json`          the ones a theme mode makes different, composed after that
 *   `<brand>.mobile.arabic[.<mode>].script.tokens.json` the same two at phone size
 * They're `.script.` and not `.overlay.`, so no reader of theme modes picks one up. No token is added or renamed.
 *
 * `scriptWebFiles`, FOR THE CSS BUILD ALONE. A custom property is inherited, so a language and a theme set on different
 * elements would each undo the other's type, and every pairing of the two would need a rule. Instead each block that sets
 * the type sets it for both scripts, under names of the build's own (`<root>.script.latin.…`, `<root>.script.arabic.…`),
 * and one rule each way points the real names at one of them (`packages/tokens/sd.ship.mjs`). Whatever theme, brand or
 * screen size is nearest then decides both. Each file is the twin of one the build already reads, named `scripts.` for it.
 */
/** Each script's language, which is what turns it on in CSS (owner decision 2026-12-24, Q-RC12 A). */
const SCRIPT_LANG: Readonly<Record<string, string>> = { arabic: 'ar' };
/** The tree's own group, `pds3`: its one key that isn't metadata. */
const rootKey = (tree: unknown): string => Object.keys(tree as Node).find((k) => !k.startsWith('$'))!;
type InScript = { $value: unknown; responsive?: Node; modes?: Record<string, Node> };
const inScripts = (leaf: Node): Record<string, InScript> | undefined => ((leaf.$extensions as Node | undefined)?.prism3 as Node | undefined)?.scripts as Record<string, InScript> | undefined;
/** The leaves a script changes, below the tree's own group: each type style, and each letter spacing role. */
const scriptLeaves = (tree: unknown, pick: (leaf: Node, path: string[]) => Node): Node => {
  const walk = (n: unknown, path: string[]): Node | undefined => {
    if (!n || typeof n !== 'object') return undefined;
    if (isLeaf(n)) return inScripts(n) ? pick(n, path) : undefined;
    const kept = Object.entries(n as Node).flatMap(([k, v]) => { const c = k.startsWith('$') ? undefined : walk(v, [...path, k]); return c ? [[k, c] as const] : []; });
    return kept.length ? Object.fromEntries(kept) : undefined;
  };
  return walk((tree as Node)[rootKey(tree)], []) ?? {};
};
/** The scripts a tree sets type for. */
export const treeScripts = (tree: unknown): string[] => {
  const found = new Set<string>();
  scriptLeaves(tree, (leaf) => { for (const s of Object.keys(inScripts(leaf)!)) found.add(s); return leaf; });
  return [...found];
};
const leavesIn = (tree: unknown, script: string): Node => scriptLeaves(tree, (leaf) => {
  const { $value, ...rest } = inScripts(leaf)![script]!;
  return { $type: leaf.$type, $value, $extensions: { prism3: rest } };
});

export const scriptOverlayFiles = (tree: unknown, id: string): Array<{ name: string; tree: unknown }> => treeScripts(tree).flatMap((script) => {
  const own = { [rootKey(tree)]: leavesIn(tree, script) };
  const set = buildOverlaySet(own), phone = buildMobileMedia(own);
  return [
    { name: `${id}.${script}.script.tokens.json`, tree: set.base },
    ...set.overlays.map((o) => ({ name: `${id}.${script}.${o.mode}.script.tokens.json`, tree: o.tree })),
    { name: `${id}.mobile.${script}.script.tokens.json`, tree: phone.base },
    ...phone.modes.map((m) => ({ name: `${id}.mobile.${script}.${m.mode}.script.tokens.json`, tree: m.tree })),
  ];
});

export const scriptWebFiles = (tree: unknown, id: string): Array<{ name: string; tree: unknown }> => {
  const scripts = treeScripts(tree), root = rootKey(tree);
  if (!scripts.length) return [];
  const all = ['latin', ...scripts], own = (tree as Node)[root] as Node;
  const latin = scriptLeaves(tree, (leaf) => { const { scripts: _s, ...rest } = (leaf.$extensions as Node).prism3 as Node; return { ...leaf, $extensions: { prism3: rest } }; });
  // Beside the real tokens, so every alias and every letter spacing resolves as it does for them.
  const whole = { ...(tree as Node), [root]: { ...own, script: Object.fromEntries(all.map((s) => [s, s === 'latin' ? latin : leavesIn(tree, s)])) } };
  const only = (t: unknown): unknown => { const s = ((t as Node)[root] as Node | undefined)?.script; return s ? { [root]: { script: s } } : {}; };
  const web = buildWebBase(whole), overlays = buildOverlaySet(whole).overlays;
  const file = (name: string, t: unknown): Array<{ name: string; tree: unknown }> => (Object.keys(only(t) as Node).length ? [{ name: `${id}.scripts.${name}`, tree: only(t) }] : []);
  return [
    { name: `${id}.scripts.json`, tree: scripts.map((s) => ({ name: s, lang: SCRIPT_LANG[s] })) },
    ...file('web.base.tokens.json', web),
    ...overlays.flatMap((o) => file(`${o.mode}.overlay.tokens.json`, o.tree)),
    ...mobileMediaFiles(whole, '').flatMap((f) => file(f.name.slice(1), f.tree)),
    ...(treeBrands(tree).length ? file('brand-scope.json', buildBrandScope(web, overlays)) : []),
    ...all.map((s) => ({ name: `${id}.scripts.${s}.tokens.json`, tree: { [root]: scriptLeaves(tree, (leaf, path) => ({ $type: leaf.$type, $value: `{${[root, 'script', s, ...path].join('.')}}` })) } })),
  ];
};

/** Is `name` a file the two lists above write for `id`? So one left by an earlier run can be cleared once the brand stops
 *  setting a script, or a mode stops differing in it. Only the names they can write: a mode may itself be called `scripts`
 *  (`<id>.scripts.overlay.tokens.json`, one part short of the twin of a mode's overlay), and a folder holds other files. */
export const isScriptFile = (name: string, id: string): boolean => name.startsWith(`${id}.`) && SCRIPT_FILE.test(name.slice(id.length + 1));
const SCRIPT_FILE = ((s: string, mode: string) => new RegExp(`^(?:(?:mobile\\.)?(?:${s})(?:\\.${mode})?\\.script\\.tokens\\.json|scripts\\.(?:json|brand-scope\\.json|web\\.base\\.tokens\\.json|(?:latin|${s})\\.tokens\\.json|${mode}\\.overlay\\.tokens\\.json|mobile(?:\\.${mode})?\\.media\\.tokens\\.json))$`))(Object.keys(SCRIPT_LANG).join('|'), '[\\w-]+');

/**
 * Every overlay a media query applies, by file name: reduced motion, then the phone's (#5790), then both at once where a brand needs it (#1756),
 * then the type in each of the brand's scripts (#5510). THE ONE LIST:
 * the CLI, `export_theme`, the Studio and plugin download and the token CSS build all write it, so an overlay added here
 * reaches each of them. `base` is `buildOverlaySet(tree).base`, which every caller already holds.
 */
export const mediaOverlayFiles = (tree: unknown, base: unknown, id: string): Array<{ name: string; tree: unknown }> => [
  { name: `${id}.reduced-motion.media.tokens.json`, tree: buildReducedMotionMedia(base, tree) },
  ...mobileMediaFiles(tree, id),
  ...[buildPhoneReducedMedia(tree)].flatMap((t) => (t ? [{ name: phoneReducedFile(id), tree: t }] : [])),
  ...scriptOverlayFiles(tree, id),
];
