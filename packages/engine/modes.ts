/**
 * Prism3 engine — appearance modes (light / dark / high-contrast).
 *
 * Modes do NOT regenerate primitives. The ramps are shared; what changes per
 * mode is which primitive STEP each semantic role resolves to — derived by
 * contrast target against the mode's own surface, not hand-mapped.
 *
 * Semantic model — the surface & content vocabulary (see docs/06):
 *   - background — the CANVAS: thin, page-level inert surfaces. `primary`/
 *                  `secondary`/`tertiary`, tonal in BOTH modes. The page you
 *                  build on.
 *   - foreground — the SURFACES/FILLS placed on the canvas (Prism2's `surface`,
 *                  renamed): a tonal `primary/secondary/tertiary` ladder (cards →
 *                  panels → nested) + bold semantic fills + `-subtle` tints.
 *                  `foreground.primary` sits on `background.primary`, a different
 *                  shade. NOT ink.
 *   - text/icon  — INK on a surface: neutral emphasis + semantic + `-subtle` +
 *                  `on-*` pairs (ink on a solid fill) + `link` (no disabled).
 *                  Split only by contrast floor (text 4.5 / icon optional 3:1).
 *   - interactive — the coherent interactive colour family (docs/20): every
 *                  interactive element's colour, `interactive.<color>.<slot>`.
 *   - disabled   — the one cross-cutting disabled treatment, any intent.
 *   - border     — neutral (`primary`/`secondary`/`tertiary`), semantic, `focus`.
 *   - inverse    — the whole vocabulary again, for the dark hero / inverse band:
 *                  `inverse.<everything above>`. See the two rules below.
 *
 * ── THE TWO NAMING RULES FOR INVERSE AND `on-` (#1140, docs/20 §9.9) ────────────
 *
 * RULE 1 — `inverse/` IS THE SOLE INVERSE MARKER, and it is a TOP-LEVEL GROUP.
 * The inverse form of a role is its name with `inverse.` on the front, with no
 * exceptions: `inverse(X) = inverse. + X`. So `background.inverse.primary` is
 * `inverse.background.primary`, `interactive.primary.inverse.fill.rest` is
 * `inverse.interactive.primary.fill.rest`, and `on-inverse` IS GONE — the prefix
 * already carries "on the inverse surface", so `text.on-inverse.primary` is
 * `inverse.text.primary`. One marker, one position, mechanically derivable in
 * both directions. Before this the marker sat at depth 2, 3 or 4 depending on the
 * family and wore two different spellings, so every consumer that had to
 * recognize an inverse role carried its own three-shape case analysis; three of
 * them (`inverse-roles.ts` — `surface-rows.ts` when #1140 shipped, renamed at
 * #1148 when the tier it was named for went away — `emit-figma-color.ts`, and
 * `test.ts` (a3)) collapsed to a single expression in the same diff, which is the
 * evidence the shape is right.
 *
 * RULE 2 — `on-` TAKES A GROUND, NEVER A ROLE OR A RANK. `on-<x>` means "ink
 * placed on <x>", so `<x>` must name a thing ink sits on: the enclosing role's
 * own fill (`on-fill`) or a status colour (`text.on-brand`, `on-danger`,
 * `on-success`, `on-warning`, `on-info`). `on-primary`, `on-secondary` and
 * `on-disabled` are REFUSED — `primary` is a rank and `disabled` is a state, and
 * neither is a surface. `lint-context-nodes.ts` arm C holds this, so `on-fill`
 * cannot quietly drift to `on-primary` later; that gate is the guardrail, this
 * comment is the reason.
 *
 * Light & dark step surfaces tonally and SYMMETRICALLY (light is no longer all
 * white); shadow is an additive elevation cue, not the sole differentiator. In
 * HIGH CONTRAST the neutral surface ladders flatten to the base — HC separates
 * regions by BORDER (the ≥4.5:1 border target), not by near-invisible tints. One
 * surface steps: high contrast dark's raised panel (`HC_DARK_RAISED_STEP`).
 */
import { LARGE_TEXT_ONLY, BODY_TEXT_FLOOR } from './figma-description';
import { RGB, contrast, floorRatio, formatRatio, hex, hexToRgb, composite, deltaE2000, emittedAlpha, luminance, rgbToOklch } from './color';
import { Step } from './ramp';
import { Theme, InverseSurfaceSpec, SurfacesConfig, Role, RaisedSurface, RAISED_SURFACE_DEFAULT, ScrimStrength, outlineWashSteps, OUTLINE_WASH_STEPS, OUTLINE_WASH_DEFAULTS } from './theme';

// The five built-in appearance modes — the closed set the engine ships with autocomplete.
export type BuiltinModeName = 'light' | 'dark' | 'hc-light' | 'hc-dark' | 'wireframe';
// A mode name is a built-in OR any slug-safe custom-mode name (C1). `(string & {})` keeps the
// built-in literals in autocomplete while allowing arbitrary user-added mode names through.
export type ModeName = BuiltinModeName | (string & {});

const WHITE: RGB = { r: 255, g: 255, b: 255 };
const BLACK: RGB = { r: 0, g: 0, b: 0 };

/**
 * A value the caller has established is present: a list entry inside its bounds, a role this resolve has
 * already put. A miss is a named throw, never the silent `undefined` an unchecked index reads as (#1182,
 * `noUncheckedIndexedAccess`). Every caller below would otherwise have thrown a bare TypeError a line later.
 */
const must = <T>(x: T | undefined, what: string): T => {
  if (x === undefined) throw new Error(`modes: ${what} is missing`);
  return x;
};

type Cand = { path: string; rgb: RGB };
type Rated = Cand & { ratio: number };
type RatedNum = Rated & { num: number };

/** Least-extreme candidate that clears `min` against `surface` (closest to the floor). */
const pickMinPass = (cands: Cand[], surface: RGB, min: number): Rated => {
  const rated = cands.map((c) => ({ ...c, ratio: contrast(c.rgb, surface) }));
  const passing = rated.filter((c) => c.ratio >= min).sort((a, b) => a.ratio - b.ratio);
  return passing[0] ?? must(rated.sort((a, b) => b.ratio - a.ratio)[0], 'pickMinPass: a candidate'); // fallback: most extreme
};

/** Most-extreme candidate against `surface` — for primary text (max legibility). */
const pickMostExtreme = (cands: Cand[], surface: RGB): Rated =>
  must(cands.map((c) => ({ ...c, ratio: contrast(c.rgb, surface) })).sort((a, b) => b.ratio - a.ratio)[0], 'pickMostExtreme: a candidate');

/**
 * Candidate whose contrast is closest to a target (for the border ladders).
 *
 * `min` (#1745) is a FLOOR under the target, for a rung that also carries a contract: only candidates
 * clearing `min` are eligible, and the closest of those wins. With no candidate clearing it, the most
 * extreme one does — the same fallback `pickMinPass` takes — and the contrast sweep at the end of
 * `resolveMode` names the shortfall. `min: 0` (the default) makes every candidate eligible, so an
 * uncontracted rung picks exactly as it always has.
 *
 * `alsoClear` (#2569) names ADDITIONAL grounds a candidate must clear `min` against to be eligible — the
 * `pickBrand` mechanism of the same name, for a rung drawn on more than one surface. The reported `ratio`
 * stays measured against `surface`. Empty by default.
 */
const pickClosest = (cands: Cand[], surface: RGB, target: number, min = 0, alsoClear: RGB[] = []): Rated => {
  const rated = cands.map((c) => ({ ...c, ratio: contrast(c.rgb, surface) }));
  const eligible = rated.filter((c) => c.ratio >= min && alsoClear.every((g) => contrast(c.rgb, g) >= min));
  if (!eligible.length) return must(rated.sort((a, b) => b.ratio - a.ratio)[0], 'pickClosest: a candidate');
  return must(eligible.sort((a, b) => Math.abs(a.ratio - target) - Math.abs(b.ratio - target))[0], 'pickClosest: an eligible candidate');
};

/**
 * Keep the anchor step if it clears `min`; otherwise the nearest step that does.
 *
 * `alsoClear` names ADDITIONAL grounds the step must clear `min` against — for a role placed on more
 * than one surface (semantic ink sits on the page AND on its own subtle tint). The reported `ratio`
 * stays measured against `surface`, which is the ground the role's `against` names; the extra grounds
 * only tighten which step is eligible. Empty by default, so a single-ground role is unaffected.
 *
 * `avoid` names COLOURS the step must not equal — for a role that must stay visibly distinct from another
 * role drawn in the same place (#1782 decision 2: a status field border must never take the focus ring's
 * colour, or an errored field and a focused one share an edge). Compared by emitted hex, not by palette
 * path, so it also holds where two palettes collapse onto one ramp (wireframe) or two steps share a hex. An
 * avoided anchor is treated as a miss, so the pick moves to the nearest step that clears every ground AND
 * is not avoided — at least one ramp step away. `exact` still wins (an authored pin is applied verbatim),
 * and with no eligible step the anchor falls back as before, where the contrast sweep names the miss.
 * Empty by default, so every other role is unaffected.
 *
 * `alsoMin` (#2817) is the bar the `alsoClear` grounds are held to, when it differs from the role's own
 * `min` on `surface`: the primary and link inks keep their mode's own bar on the page (7:1 in HC) and
 * clear the 4.5:1 body floor on every other surface they are placed on. Defaults to `min`.
 */
const pickBrand = (steps: Step[], ns: string, palette: string, anchorNum: number, surface: RGB, min: number, exact = false, alsoClear: RGB[] = [], avoid: RGB[] = [], alsoMin = min): RatedNum => {
  const cands = steps.map((s) => ({ path: `${ns}.${palette}.${s.key}`, rgb: s.rgb, num: s.num }));
  const found = cands.find((c) => c.num === anchorNum);
  // #3873: an authored anchor off the ramp is refused in `brandTheme`; this is the backstop. Falling back to 500 is a
  // derivation aid, so it is only defensible for a derived anchor: an exact one would ship 500 uncorrected.
  if (!found && exact) throw new Error(`An anchor at step ${anchorNum} is not on the ${palette} ramp (${steps.map((s) => s.num).join(', ')}).`);
  const anchor = found ?? cands.find((c) => c.num === 500)!;
  const avoidHex = new Set(avoid.map(hex));
  const clearsExtra = (rgb: RGB) => alsoClear.every((g) => contrast(rgb, g) >= alsoMin) && !avoidHex.has(hex(rgb));
  // `exact` = the anchor was AUTHORED (a pinned step, not the engine's derived default), so it is
  // applied verbatim even when it misses the floor — the app's apply-but-warn policy (#331). The
  // substitution below is a DERIVATION aid for an unpinned role, not an override guard: silently
  // bumping an explicit pick means the author never sees what their own choice looks like, while
  // the same pick authored through `design.md`/`BrandInput` would be honoured. The contrast miss
  // still travels — `ratio` is the raw measurement, so every consumer's gate reports it.
  if (exact || (contrast(anchor.rgb, surface) >= min && clearsExtra(anchor.rgb)))
    return { ...anchor, ratio: contrast(anchor.rgb, surface) };
  const passing = cands
    .map((c) => ({ ...c, ratio: contrast(c.rgb, surface) }))
    .filter((c) => c.ratio >= min && clearsExtra(c.rgb))
    .sort((a, b) => Math.abs(a.num - anchor.num) - Math.abs(b.num - anchor.num));
  return passing[0] ?? { ...anchor, ratio: contrast(anchor.rgb, surface) };
};

// A tonal surface ladder for a mode: primary/secondary/tertiary (3 steps).
type SurfSet = { primary: Cand; secondary: Cand; tertiary: Cand };

export type ModeCfg = {
  surface: Cand;                   // base page surface (background.primary)
  floor: Cand; floorName: string;  // contrast floor (worst-case supported surface)
  floorLabel: string;              // the page ground the floor sits on, named in floor-gated prose (#2227)
  bg: SurfSet; bgInverse: SurfSet; // background canvas ladders
  fg: SurfSet; fgInverse: SurfSet; // foreground surface ladders
  inverseSurface: RGB;             // the primary inverse surface (for the inverse column / inverse.border.*)
  family: 'light' | 'dark';
  // Mode KIND (B — mode identity as data): drives resolveMode's behaviour instead of matching the
  // mode NAME. 'standard' = the plain light/dark derivation; 'hc' = high-contrast (pure black/white
  // extremes + escalated borders); 'wireframe' = chromatic roles redirect to the neutral ramp.
  kind: 'standard' | 'hc' | 'wireframe';
  primaryMin: number; secondaryMin: number; tertiaryMin: number; actionMin: number;
  // The neutral edge ladder's three targets (#2569): `borderTarget` is `border.primary`'s, the other two
  // are the upper rungs'. `border.tertiary` is also floored at `nonTextMin` on the surfaces a field's border is.
  borderTarget: number; borderSecondaryTarget: number; borderTertiaryTarget: number; nonTextMin: number;
  // The step a subtle status tint sits on (#5185 rule 2, owner #5194 2026-12-09): the first ramp step past the
  // family's own page, in its tonal direction. White: 025. A 050 page: 100. A 900 page: 850. High contrast
  // light's page is white, so its step is 025 (#6023); high contrast dark takes its family's, or its panel's. Optional only so a hand-built cfg keeps the old 100 / 900.
  tintNum?: number;
  // The page's own step number (0 white, 1000 black), which dark's gray button and disabled fills follow (#5792).
  baseNum?: number; pageDeclared?: boolean; tintedPage?: boolean;
  // The panel over the page, where it is a step of its own rather than the card (high contrast dark, #5792).
  raised?: Cand;
};

// `ratio` is the RAW WCAG contrast (un-rounded) — compare it directly against `min`; round
// only when serialising (CR-01). `min` of 0 means "not a contrast-gated role" (surfaces).
/**
 * How a role's `ratio` was computed (#963). **Declared at the `put` site, never inferred.**
 *
 * Before this, `against` carried two opposite meanings and nothing in the data said which:
 *
 *   - `ink-on-surface` — the ordinary case, and what `against` means everywhere now. The role is
 *     content sitting on a surface; `against` names that surface; `ratio` is `contrast(me, against)`.
 *   - `ink-on-composite` — a TRANSLUCENT WASH. The role is not ink at all: it is a veil laid over a
 *     ground, and the thing that must stay legible is the ink on TOP of the result. `against` names
 *     the ground it composites over, `legibleFor` names that ink, and
 *     `ratio = contrast(legibleFor, composite(against, me, alpha))`.
 *
 * Under the old shape an overlay's `against` named the INK, so a consumer reading `against` uniformly
 * — as every consumer must — was wrong for 18 roles per mode with no way to detect it. Two have
 * already been bitten: `ai-metadata.ts` described those roles' ground backwards, and
 * `lint-ratio-truth.ts` reported them as catastrophic failures on its first run (1.07 where 14.26 is
 * correct, and the 14.26 was right).
 *
 * ── WHY IT IS A FIELD AND NOT A TEST ON `alpha` ─────────────────────────────────────────────────
 *
 * Inferring the model from "does it have an alpha" is the trap #956 was about, wearing new clothes:
 * the discriminator would come from the same code it is meant to check, and it would agree with
 * itself. It is also plainly WRONG here, which is the useful part — `scrim.default` carries
 * `alpha: 0.4` and is `ink-on-surface` (`against: 'self'`, ungated). One translucent role in the tree
 * is not an overlay, so the inference misclassifies it on day one. Declared, like `axes.ts` classifies
 * a collection and `payload-manifest.json` classifies an artifact: a new role must say which it is.
 *
 * The type makes that unavoidable rather than remembered — `legibleFor` is required exactly when the
 * model is `ink-on-composite`, so there is no way to author a composite role that forgets to name the
 * ink, and no way to author an ordinary one that carries a stray `legibleFor`.
 */
export type ContrastModel = 'ink-on-surface' | 'ink-on-composite';

/** A `solid-tint` subtle fill's provenance (#1614): the EXISTING fill role it is a wash of (`fill`, a role key
 *  in the same mode) and the EXISTING opacity-scale step it is laid at (`opacity`, a key of the `opacity.*`
 *  scale — 20 means `opacity.20`). The role's `alpha` is `opacity / 100`; this names where both came from. */
export type TintSource = { fill: string; opacity: number };
/**
 * A SECOND contracted pair on one role (#1745). `against`/`min` hold the pair a role is placed in; this
 * holds one more it is USED in, where the partner already carries a contract of its own and cannot take
 * a second `against`. The one user today is `inverse.foreground.tertiary`, Badge's bold neutral fill: it
 * sits on the page (its own `against`) and carries `inverse.text.primary` as its label — and that ink is
 * already contracted against `inverse.background.primary`.
 *
 * No ratio is stored, on purpose. A stored number goes stale the moment either colour moves after it was
 * written (#956); the contrast sweep at the end of `resolveMode` measures the pair from the FINAL colours
 * instead, and names a shortfall in `warnings` with the partner in `against`.
 */
export type AlsoAgainst = { against: string; min: number };
export type ResolvedRole = { path: string; description: string; ratio: number; against: string; min: number; hex: string; alpha?: number; tint?: TintSource; alsoAgainst?: AlsoAgainst } & (
  | { model: 'ink-on-surface'; legibleFor?: undefined }
  | { model: 'ink-on-composite'; legibleFor: string; alpha: number }
);
// Per-mode colour override layer (Phase A1). A `PrimitiveRef` repoints a resolved role at an
// EXISTING primitive step in ANY palette (no raw colours); a `ModeOverrides` map is rolePath →
// ref, applied only to the customizable modes (light/dark). An `OverrideWarning` records a
// hand-tuned override that still applies + emits but fails its role's contrast min (WARN, never block).
export type PrimitiveRef = { palette: string; step: string };
export type ModeOverrides = Record<string, PrimitiveRef>;   // rolePath -> primitive step ref
// `staleDependents` was a second warning kind (#956): a ground with no declarative input had moved and
// its dependents were left carrying the old ground's answer. #979 made dependents follow their ground,
// so there is nothing left to report and the field is retired — measured at zero genuinely stale, not
// assumed. Kept out of the type rather than left optional-and-unused, so nothing can quietly start
// emitting a warning whose meaning no longer exists.
// The original note, for the record: the overridden role is a GROUND with no declarative
// input, so the roles measured against it kept the value and ratio they derived from the OLD one.
// Optional rather than a separate union member so every existing reader of `{role, ratio, min}` keeps
// working unchanged — the contrast fields are still the overridden role's own, and still correct.
// `against` is set only when the miss is on a ground OTHER than the role's own `against`: the page fill's
// `background.tertiary` tier (#1773), or a role's SECOND contracted pair (`AlsoAgainst`, #1745), naming that
// pair's partner. A warning without it is about the role's own `against`, as it always was.
// `unresolved` (#2034) marks an override whose own `against` is neither a role in the mode nor a ramp step,
// and NAMES that ground; `ratio` is the pick measured on the page base it fell back to. It is its own field
// rather than `against` (#2097 item 3) because `against` on a warning means a SECOND ground the miss is on,
// and `lint-ratio-truth` keys a warning carrying one as a second-pair confession. An unresolved ground is the
// role's OWN ground, so the warning carries no `against`.
export type OverrideWarning = { role: string; ratio: number; min: number; against?: string; unresolved?: string };
// A contract a role carries beyond its own `against` (#1773): the page interactive fill's second ground,
// `background.tertiary`. `tree.ts` counts each into `modeChecks` / `modePass` beside the per-role checks.
export type TierCheck = { role: string; against: string; ratio: number; min: number };
export type ModeResult = { mode: ModeName; surface: RGB; roles: Record<string, ResolvedRole>; tierChecks?: TierCheck[]; warnings?: OverrideWarning[]; autoRing?: Record<string, string> };
// `autoRing` (#1966): the hex Automatic gives each focus ring the brand picks for itself in this mode, only where it picks one.
// `focusRingGrounds` reads it, so a pick answers for the surfaces the automatic ring clears.

/**
 * Which role family carries an outline/text control's hover fill, for the selected method — and
 * whether that fill is OPAQUE.
 *
 * `outlineInteraction` decides which of two mutually exclusive families gets emitted (see the
 * `overlay-neutral` and `solid-tint` branches in `resolveMode`, which are the authority this
 * mirrors): the wash, the opaque tint, or neither. A consumer that reads the wrong one asks for a
 * role that does not exist, and `undefined` is indistinguishable from "no fill by design" — so it
 * renders the `none` treatment and looks like a *working* system with a boring answer. That is
 * #288, and it shipped twice: once in `renderGlobalBehavior` (fixed) and once in the style guide
 * (#575). A helper exists so that a FOURTH method cannot be added and miss a site — the exhaustive
 * switch below makes an unhandled value a compile error rather than a silently transparent swatch.
 *
 * `opaque` is the second half, and it is not decoration: a consumer painting an opaque fill must
 * measure the band's ink against the FILL, not the band. Since #1614 NO method is opaque — the
 * `solid-tint` subtle fill is the category's existing fill at an opacity-scale step, translucent like
 * the wash, so a hovered control on an inverse band is still on the band. It was a palette step that
 * covered its ground until then. The field stays so a future opaque method cannot be added without
 * every consumer that branches on it being re-read.
 *
 * SINCE 2026-09-29 an `overlay-neutral` brand also emits ONE subtle fill, `interactive.primary.subtle-fill.selected`
 * (the selected tint a selectable control binds; `resolveAllModes`), which this helper does not describe: it
 * names the family that carries HOVER. NO BRAND SETS `solid-tint`, so the rest of the `subtle-fill` row below
 * reaches no committed artifact and every
 * EMISSION-SCOPED gate passes without seeing the family — #1112. `test.ts` reaches it synthetically
 * (it constructs the theme itself), which is what the family has instead of corpus coverage, and the
 * distinction is the finding: the exhaustive switch makes a MISSING method a compile error and does
 * nothing about a method no brand exercises. That is the weaker of the two guarantees, and the one in
 * force for `subtle-fill`.
 */
export const outlineFillFamily = (
  method: Theme['outlineInteraction'],
): { family: 'overlay' | 'subtle-fill' | 'hover-fill' | null; opaque: boolean } => {
  switch (method) {
    case 'overlay-neutral': return { family: 'overlay', opaque: false };
    case 'solid-tint':      return { family: 'subtle-fill', opaque: false };
    // #3071 (owner Q824 A): an opaque palette step per state, measured with an `inverse.` twin of its own, so a
    // band member reads the band's fill and ink like every other method (`outline-roles.ts`).
    case 'opaque-fill':     return { family: 'hover-fill', opaque: true };
    case 'none':            return { family: null, opaque: false };
  }
};

/** The states the opaque hover fill carries (#3071): hover and pressed. A selected control keeps the selected tint. */
export const HOVER_FILL_STATES = ['hover', 'pressed'] as const;

/** The role key holding `color`'s outline hover fill for `state`, or null when the method emits none for it. */
export const outlineFillRole = (method: Theme['outlineInteraction'], color: string, state: string): string | null => {
  // #5483 (owner 2 A): under the tinted wash, a neutral control takes the plain neutral wash.
  const family = method === 'solid-tint' && color === 'neutral' ? 'overlay' : outlineFillFamily(method).family;
  if (family === 'hover-fill' && !(HOVER_FILL_STATES as readonly string[]).includes(state)) return null;
  return family ? `interactive.${color}.${family}.${state}` : null;
};

/**
 * The media veil's rungs, named by their semantic INTENSITY — weakest wash to darkest (#1317).
 *
 * The WCAG floor beside each name is the DEFAULT-PICKER, not a promise: it selects which emitted alpha
 * step a rung derives to (the least step clearing that floor over the worst-case pixel), and the emitted
 * alphas are byte-identical to when the rungs were named for those floors. What changed is the CLAIM the
 * names make — see the design note above the veil-emitting loop below for why a per-image contrast
 * guarantee was illusory and the names now speak to magnitude the designer can see instead.
 *
 * Exported because `ai-metadata.ts` describes these roles and must not carry a second copy of the
 * floors. `test.ts` deliberately does NOT import this — it states the three WCAG floors itself and
 * checks this table against them, which is the independent opinion the derivation is held to
 * (`docs/34`: a gate reading its subject's own numbers cannot disagree with them).
 */
export const VEIL_RUNGS = [['subtle', 3], ['medium', 4.5], ['strong', 7]] as const;

const cand = (path: string, rgb: RGB): Cand => ({ path, rgb });

// B — the appearance modes as DATA. A mode's identity (name + kind + family + contrast mins) lives in
// this registry, so adding a mode is a descriptor, not a new code branch. `kind` drives resolveMode's
// behaviour (hc / wireframe specialisations) in place of matching the mode name. `wireframe` reuses the
// LIGHT family's surfaces (its greyscale redirect happens in resolveMode). Extended by custom modes (C).
export type MinSet = Pick<ModeCfg, 'primaryMin' | 'secondaryMin' | 'tertiaryMin' | 'actionMin' | 'borderTarget' | 'borderSecondaryTarget' | 'borderTertiaryTarget' | 'nonTextMin'>;
export type ModeDescriptor = { name: ModeName; kind: 'standard' | 'hc' | 'wireframe'; family: 'light' | 'dark'; mins: MinSet; surfaces?: string };
export const BUILTIN_MODES: ModeDescriptor[] = [
  { name: 'light',     kind: 'standard',  family: 'light', mins: { primaryMin: 7,  secondaryMin: 4.5, tertiaryMin: 3,   actionMin: 4.5, borderTarget: 1.4, borderSecondaryTarget: 2, borderTertiaryTarget: 3, nonTextMin: 3 } },
  // Dark's `borderSecondaryTarget` is 2.4, not light's 2 (#2569, owner Q270.2): at 2 it landed one half step
  // from `border.primary`, which reads as the same line, and 2.4 put it a full 100 apart, still under 3:1 on every ground.
  // On #5792's lighter page the two are 700 and 650, a half step again, as its approved table shows them.
  { name: 'dark',      kind: 'standard',  family: 'dark',  mins: { primaryMin: 7,  secondaryMin: 4.5, tertiaryMin: 3,   actionMin: 4.5, borderTarget: 1.8, borderSecondaryTarget: 2.4, borderTertiaryTarget: 3, nonTextMin: 3 } },
  { name: 'hc-light',  kind: 'hc',        family: 'light', mins: { primaryMin: 15, secondaryMin: 7,   tertiaryMin: 4.5, actionMin: 7,   borderTarget: 4.5, borderSecondaryTarget: 4.5 * 2.2, borderTertiaryTarget: 4.5 * 2.2 * 2.2, nonTextMin: 4.5 } },
  { name: 'hc-dark',   kind: 'hc',        family: 'dark',  mins: { primaryMin: 15, secondaryMin: 7,   tertiaryMin: 4.5, actionMin: 7,   borderTarget: 4.5, borderSecondaryTarget: 4.5 * 2.2, borderTertiaryTarget: 4.5 * 2.2 * 2.2, nonTextMin: 4.5 } },
  { name: 'wireframe', kind: 'wireframe', family: 'light', mins: { primaryMin: 7,  secondaryMin: 4.5, tertiaryMin: 3,   actionMin: 4.5, borderTarget: 1.4, borderSecondaryTarget: 2, borderTertiaryTarget: 3, nonTextMin: 3 } },
];

/** Where a dark page starts when a brand declares none (#5792, owner Q5792.1 B, 2026-12-22). It was 950; one step lighter
 *  leaves room under the cards and shadows. */
export const DARK_PAGE_STEP = 900;
/** The panel over the page in high contrast dark: a dialog, a menu, a popover (#5792, owner Q5792.6 F). Its page and cards
 *  stay pure black, where a shadow and the scrim cannot show, so the panel is the one surface that steps. */
export const HC_DARK_RAISED_STEP = 850;

const modeConfigs = (ns: string, neutralPalette: string, neutral: Step[], surfaces: SurfacesConfig = {}, descriptors: ModeDescriptor[] = BUILTIN_MODES, palettes: { palette: string; steps: Step[] }[] = [{ palette: neutralPalette, steps: neutral }], ownsPanel: (mode: string) => boolean = () => false): Record<ModeName, ModeCfg> => {
  const stepsByPalette = new Map(palettes.map((p) => [p.palette, p.steps]));
  const nearestIn = (steps: Step[], num: number): Step => steps.reduce((a, b) => (Math.abs(b.num - num) < Math.abs(a.num - num) ? b : a));
  const nNear = (num: number): Step => nearestIn(neutral, num);
  const n = (num: number) => { const s = nNear(num); return cand(`${ns}.${neutralPalette}.${s.key}`, s.rgb); };
  const white = cand(`${ns}.white`, WHITE);
  const black = cand(`${ns}.black`, BLACK);
  const short = (c: Cand) => c.path.replace(`${ns}.`, '');
  // A neutral surface step by number, snapping the extremes to pure white/black.
  const surfAt = (num: number): Cand => (num <= 0 ? white : num >= 1000 ? black : n(num));
  // #898: the same, on a NAMED palette. Neutral delegates to `surfAt` — the white/black snap and the
  // byte-identical neutral path both survive. A non-neutral palette has no pure white/black extreme, so
  // its bands always land on a real ramp step (the `{ palette, step }` object never asks for 0/1000).
  const surfAtP = (paletteName: string, num: number): Cand => {
    if (paletteName === neutralPalette) return surfAt(num);
    // An undeclared palette throws (#1240): neutral's steps under its name would be a wrong value under a right-looking path.
    const s = nearestIn(must(stepsByPalette.get(paletteName), `palette '${paletteName}'`), num);
    return cand(`${ns}.${paletteName}.${s.key}`, s.rgb);
  };
  // A surface anchor → (palette, step number). Neutral for `white`/`black`/`number` (byte-identical to
  // before); the named palette + step for the #898 object form.
  const specToSurf = (spec: InverseSurfaceSpec): { pal: string; num: number } =>
    (typeof spec === 'object') ? { pal: spec.palette, num: spec.step }
      : { pal: neutralPalette, num: spec === 'white' ? 0 : spec === 'black' ? 1000 : spec };
  // Background ladder: base → +1 → +2 steps (50 each), in the mode's tonal direction, on `pal`.
  const bgLadder = (pal: string, baseNum: number, dir: number): SurfSet => ({ primary: surfAtP(pal, baseNum), secondary: surfAtP(pal, baseNum + dir * 50), tertiary: surfAtP(pal, baseNum + dir * 100) });
  // The ramp steps PAST `baseNum` in direction `dir`, nearest first, on `pal`'s own step list.
  const stepsPast = (pal: string, baseNum: number, dir: number): number[] =>
    (stepsByPalette.get(pal) ?? neutral).map((st) => st.num).filter((x) => dir * (x - baseNum) > 0).sort((a, b) => dir * (a - b));
  // Foreground ladder (#5185 rule 1, owner #5194 2026-12-09): surfaces placed on the canvas start from the FIRST ramp
  // step past the page in the mode's tonal direction, then take the next two. On a White page that is 025 / 100 / 150:
  // 050 is passed over (#6691, owner 2B, 2026-12-27), because at the lightness its name says it is too close to 025 for a
  // selected segment to show on its track. On a 950 or 050 page it is a plain 50-step ladder.
  // A ramp end with fewer than three steps left keeps the old arithmetic.
  const fgLadder = (pal: string, baseNum: number, dir: number): SurfSet => {
    const [p1, p2, p3] = stepsPast(pal, baseNum, dir).filter((x) => baseNum > 0 || x !== 50);
    return p1 !== undefined && p2 !== undefined && p3 !== undefined
      ? { primary: surfAtP(pal, p1), secondary: surfAtP(pal, p2), tertiary: surfAtP(pal, p3) }
      : { primary: surfAtP(pal, baseNum + dir * 50), secondary: surfAtP(pal, baseNum + dir * 100), tertiary: surfAtP(pal, baseNum + dir * 150) };
  };

  // A LIGHT PAGE ON A PALETTE OF THE BRAND'S (#5976, owner 2026-12-24). The page is the step it names. Its two quieter tiers are the
  // next steps down that palette a person can tell apart: a brand's pinned grays can sit close together, and a tier the
  // color of the page would be no tier. A ramp has no such step past its end, so the last one repeats there.
  const PAGE_TIER_DE = 1;
  /** The neutral step nearest a color's lightness, or a number between white's and the first step's for one lighter than both. */
  const grayLike = (rgb: RGB): number => {
    const off = (s: Step): number => Math.abs(luminance(s.rgb) - luminance(rgb));
    return luminance(rgb) > luminance(neutral[0]!.rgb) ? 12 : neutral.reduce((a, b) => (off(b) < off(a) ? b : a)).num;
  };
  const pageLadder = (pal: string, num: number): SurfSet => {
    const steps = must(stepsByPalette.get(pal), `palette '${pal}'`), page = nearestIn(steps, num);
    const next = (from: Step): Step => steps.filter((s) => s.num > from.num).sort((a, b) => a.num - b.num).find((s) => deltaE2000(s.rgb, from.rgb) >= PAGE_TIER_DE && luminance(s.rgb) < luminance(from.rgb)) ?? from;
    const second = next(page), at = (s: Step): Cand => cand(`${ns}.${pal}.${s.key}`, s.rgb);
    return { primary: at(page), secondary: at(second), tertiary: at(next(second)) };
  };
  // `mode` names whose `surfaces.<mode>` entry is read: the family's own for light and dark, the custom
  // mode's own for a custom mode (#1946 — a custom mode is a snapshot, so it never reads its base's surfaces).
  const resolve = (family: 'light' | 'dark', defBase: InverseSurfaceSpec, mode: string = family): { tintedPage: boolean; base: Cand; floor: Cand; floorLabel: string; bg: SurfSet; fg: SurfSet; bgInverse: SurfSet; fgInverse: SurfSet; invRgb: RGB; tintNum: number; baseNum: number; pageDeclared: boolean } => {
    const cfg = surfaces[mode] ?? {};
    const baseSpec = cfg.base ?? defBase;
    // The neutral palette by name is the plain step number. Any other palette is a tinted page, read below as the gray nearest
    // its lightness wherever a step NUMBER is compared.
    const own = typeof baseSpec === 'object' && baseSpec.palette !== neutralPalette ? pageLadder(baseSpec.palette, baseSpec.step) : undefined;
    const baseS = own ? { pal: neutralPalette, num: grayLike(own.primary.rgb) } : specToSurf(baseSpec);
    // The contrast FLOOR is always a neutral step. For a numeric/object base it sits one step past the
    // base num; for white/black it is the near-extreme neutral (50 / 950), as before.
    const defFloor = baseSpec === 'white' ? 50 : baseSpec === 'black' ? 950
      : (family === 'light' ? baseS.num + 50 : baseS.num - 50);
    const dir = family === 'light' ? +1 : -1;           // light steps darker; dark steps lighter
    // A declared floor on the far side of a page the brand did NOT declare (`floorStep: 950` from when dark started
    // there) meant "the floor is the page", so it still is: the page this mode starts from (#5792). With a page of the
    // brand's own, a floor off that page is refused below, as before.
    const farSide = cfg.floorStep != null && cfg.base == null && dir * (cfg.floorStep - baseS.num) < 0 && baseS.num > 0 && baseS.num < 1000;
    const floorStep = farSide ? baseS.num : cfg.floorStep ?? defFloor;
    // A declared TIER (#1972) replaces one rung of the ladder below; an unset one keeps the ladder's own
    // step, so a brand that declares none emits exactly what it did before.
    const tier = (spec: InverseSurfaceSpec | undefined, derived: Cand): Cand => {
      if (spec == null) return derived;
      const s = specToSurf(spec);
      return surfAtP(s.pal, s.num);
    };
    const bg = own ?? bgLadder(baseS.pal, baseS.num, dir);
    const bgTiers: SurfSet = { primary: bg.primary, secondary: tier(cfg.secondary, bg.secondary), tertiary: tier(cfg.tertiary, bg.tertiary) };
    // The floor FOLLOWS a declared `secondary` (#1972, owner, option A). 46 roles per mode are gated on the
    // floor and describe themselves as clearing their bar "on background.secondary". With nothing declared
    // the two are the same step, so that was true by coincidence; with `secondary` declared and the floor
    // left behind, every one of those claims would name a surface the tree no longer has. An explicit
    // `floorStep` still wins: it is a declaration too, and may differ from the tier, as it may today.
    const floor = cfg.floorStep == null && (own || cfg.secondary != null) ? bgTiers.secondary : n(floorStep);
    // The floor must BE a page ground (#2227, owner Q57 A): every floor-gated role names, in its
    // description, the ground it clears its bar on, and a floor no ground sits on makes that a claim about
    // a surface the page does not have (#2239 measured fills at 1.2:1 on the real page claiming 3:1). Where
    // two tiers share the step, `secondary` is named first, then `primary`, then `tertiary` — the same
    // order the Figma color lines name it in.
    const tierOrder = ['secondary', 'primary', 'tertiary'] as const;
    // Auto is never refused: at a ladder end (a Black light page, a White or 050 dark page) the derived
    // floor is a step no ground sits on, and refusing it would refuse the page choice itself, which Q57
    // did not decide. That case keeps naming `background.secondary`, as before.
    const onTier = tierOrder.find((t) => bgTiers[t].path === floor.path);
    if (!onTier && cfg.floorStep != null) {
      const offered = new Map<string, string>();
      for (const t of tierOrder) {
        const s = neutral.find((st) => `${ns}.${neutralPalette}.${st.key}` === bgTiers[t].path);
        if (s && !offered.has(String(s.num))) offered.set(String(s.num), `${s.num} (background.${t})`);
      }
      const opts = [...offered.entries()].sort((a, b) => Number(a[0]) - Number(b[0])).map(([, v]) => v);
      const use = opts.length === 0 ? `Remove it — no ${family} page ground sits on a neutral step.`
        : `Use ${opts.length === 1 ? opts[0] : `${opts.slice(0, -1).join(', ')} or ${opts[opts.length - 1]}`}.`;
      throw new Error(`surfaces.${mode}.floorStep: ${cfg.floorStep} is not a step a ${family} page ground sits on — the floor is the ground every floor-gated role is measured against. ${use}`);
    }
    // Inverse anchors NEAR the opposite extreme, not AT it — pure black reads
    // harsh/muddy and pure white halates in dark UIs (KB 31 §halation, §tint-not-
    // black). Light inverse = near-black 950; dark inverse = near-white 25. HC
    // restores the pure extremes (below) for low-vision max contrast.
    // Declarable per mode since #956 (`surfaces.<mode>.inverseBase`), defaulting to the anchors
    // above. It runs through the SAME `surfAtP` + ladder pair as `base` below, so a declared band
    // re-derives `inverse.background.*`, `inverse.foreground.*` and everything gated against them
    // rather than being pasted over one role afterwards. That is the difference between a ground and
    // a value, and it is why this is not an `overrides` entry. Since #898 the band may name a
    // NON-neutral palette (a brand-navy hero) via `{ palette, step }`; the resolution below is
    // palette-generic, so every gated role re-measures against the brand band exactly as it did the
    // neutral one — a brand pick that misses a floor is flagged, not silently absorbed.
    const invSpec = cfg.inverseBase ?? (family === 'light' ? 950 : 25);
    const invS = specToSurf(invSpec);
    const invDir = -dir;
    // The inverse floor needs no such coupling: it IS `inverse.background.secondary` (read off `bgInverse`
    // in `resolveMode`), so a declared `inverseSecondary` moves every role gated on it by construction.
    const bgInv = bgLadder(invS.pal, invS.num, invDir);
    return {
      tintedPage: !!own, base: bg.primary, floor, floorLabel: `background.${onTier ?? 'secondary'}`,
      // Above a tinted page the card is white. The second and third surfaces are both the page's third tier: they fill the tracks of
      // progress, a segmented control and a switch, and a skeleton, which sit on the page as often as on a card and have to show on both.
      bg: bgTiers, fg: own ? { primary: white, secondary: own.tertiary, tertiary: own.tertiary } : fgLadder(baseS.pal, baseS.num, dir),
      bgInverse: { primary: bgInv.primary, secondary: tier(cfg.inverseSecondary, bgInv.secondary), tertiary: tier(cfg.inverseTertiary, bgInv.tertiary) }, baseNum: baseS.num, pageDeclared: cfg.base != null,
      fgInverse: fgLadder(invS.pal, invS.num, invDir),
      invRgb: surfAtP(invS.pal, invS.num).rgb,
      tintNum: stepsPast(neutralPalette, baseS.num, dir)[0] ?? (family === 'light' ? 100 : 900),
    };
  };

  const resolved = { light: resolve('light', 'white'), dark: resolve('dark', DARK_PAGE_STEP) } as const;
  // High contrast flattens the neutral surface ladders to a single base — HC carries
  // elevation by BORDER (escalated to ≥4.5:1), not by near-invisible surface tints.
  const flat = (c: Cand): SurfSet => ({ primary: c, secondary: c, tertiary: c });

  const mk = (r: ReturnType<typeof resolve>, kind: ModeCfg['kind'], family: 'light' | 'dark', mins: MinSet, own: boolean): ModeCfg => {
    // A BLACK DARK PAGE LIFTS ITS PANEL (#5976, owner Q-BL3.3 A, 2026-12-23). Its second tier, card and panel were one step, so a
    // menu or dialog had no edge where no shadow shows. The panel is the step past the card, and the mode's floor, so
    // every color drawn on it clears its limit there, as in high contrast dark. A mode where the brand set its own panel or
    // card is not lifted: its colors were fitted to the page, and the brand's panel can be lighter than the lifted one.
    const raised = !own && family === 'dark' && kind === 'standard' && r.baseNum === 1000 ? r.fg.secondary : undefined;
    const lifts = raised && luminance(raised.rgb) > luminance(r.floor.rgb);
    const floor = lifts ? raised : r.floor;
    return { surface: r.base, floor, floorName: short(floor), floorLabel: lifts ? 'foreground.raised' : r.floorLabel, ...(raised ? { raised } : {}), bg: r.bg, bgInverse: r.bgInverse, fg: r.fg, fgInverse: r.fgInverse, inverseSurface: r.invRgb, family, kind, tintNum: r.tintNum, baseNum: r.baseNum, pageDeclared: r.pageDeclared, ...(r.tintedPage ? { tintedPage: true } : {}),
      // The gray button and disabled fill step from the panel too, or a gray button in a dialog would be the dialog's color.
      ...(raised ? { baseNum: r.baseNum - 50, fg: { primary: r.fg.primary, secondary: r.fg.tertiary, tertiary: surfAt(r.baseNum - 200) } } : {}), ...mins };
  };
  const hcMk = (base: Cand, inv: Cand, floor: Cand, floorLabel: string, family: 'light' | 'dark', mins: MinSet, tintNum: number): ModeCfg => {
    // HIGH CONTRAST DARK'S PANEL IS ITS FLOOR (#5792). Every color it is drawn with has to clear its limit on the panel, so
    // the floor is the panel, or the brand's own dark floor where that is lighter still; the tint and the gray fills
    // step from it too, or they would be the panel's color.
    const raised = family === 'dark' ? n(HC_DARK_RAISED_STEP) : undefined;
    if (raised && luminance(raised.rgb) > luminance(floor.rgb)) { floor = raised; floorLabel = 'foreground.raised'; }
    if (raised) tintNum = Math.min(tintNum, HC_DARK_RAISED_STEP);
    return { surface: base, floor, floorName: short(floor), floorLabel, ...(raised ? { raised, baseNum: HC_DARK_RAISED_STEP + 50 } : {}), bg: flat(base), bgInverse: flat(inv), fg: flat(base), fgInverse: flat(inv), inverseSurface: inv.rgb, family, kind: 'hc', tintNum, ...mins };
  };

  // Build the per-mode config table from the descriptor registry (B). Standard + wireframe modes use
  // their family's resolved surfaces (wireframe = light); HC restores the pure black/white extremes
  // and anchors its floor on the same-family standard floor. Byte-identical to the old literal table.
  const out = {} as Record<ModeName, ModeCfg>;
  // A custom mode (a descriptor no built-in carries) resolves its OWN `surfaces.<name>` against its family's
  // defaults (#1946), so the surfaces it was given at creation hold whatever later happens to its base's.
  const builtinNames = new Set<string>(BUILTIN_MODES.map((b) => b.name));
  for (const d of descriptors) {
    // An added brand's high contrast names its source in `surfaces` (#4472), so it measures against the brand's own page.
    const hc = d.kind === 'hc';
    const r = builtinNames.has(d.name) ? resolved[d.family]
      : resolve(d.family, d.family === 'light' ? 'white' : DARK_PAGE_STEP, d.surfaces ?? d.name);
    out[d.name] = hc
      // High contrast light's page is white whatever the brand's light page is, so its quiet status fills step from white
      // (#6023). From the brand's own page they sat on a step meant for a darker one, vivid on white.
      // Its floor is the white page's too under a tinted page (#5976), whose tiers are lighter than that one and would hold its colors to less.
      ? hcMk(d.family === 'light' ? white : black, d.family === 'light' ? black : white, r.tintedPage ? n(50) : r.floor, r.tintedPage ? 'background.secondary' : r.floorLabel, d.family, d.mins, d.family === 'light' ? stepsPast(neutralPalette, 0, 1)[0] ?? r.tintNum : r.tintNum)
      : mk(r, d.kind, d.family, d.mins, ownsPanel(d.name));
  }
  return out;
};

// Per-property interactive state members (the applicable subset of the vocabulary).
// Links (text.link) carry NO disabled state: a disabled link is an a11y anti-pattern
// (you remove the href / element, not grey it). Disabled uses the cross-cutting disabled.*.
// Interactive fill states (docs/20 §2): rest/hover/pressed + focused/selected. Disabled is
// NOT a per-fill state — it's the one cross-cutting disabled.* family (one treatment, any intent).
const FILL_STATES = ['default', 'hover', 'pressed', 'focused', 'selected'] as const;
// `pressed` is appended (#1486) so the existing four keep their emission order and only the new leaf
// is added. Link DEPTH order is rest → hover → pressed → visited (see `linkStateCand`): hover and
// pressed are the even engagement ladder (like a button's rest → hover → pressed), and visited sits
// beyond as the deepest, most-settled state. `focused` stays a colour no-op (== rest) — the focus
// ring carries focus, not an ink shift.
const LINK_STATES = ['rest', 'hover', 'visited', 'focused', 'pressed'] as const;
// A link role in ANY family — `text.link.*`, `icon.link.*`, and the two inverse twins — all carry the
// `.link.` segment and nothing else does. Used by the per-mode override floor guard (#1510): a link
// override is held to contrast, a non-link override keeps the warn-not-block posture.
const isLinkRole = (rolePath: string): boolean => rolePath.includes('.link.');
export const SEMANTICS = ['brand', 'success', 'warning', 'danger', 'info'] as const;

/**
 * Grounds that HAVE a declarative input, and which `surfaces.<mode>` field it is (#956).
 *
 * Only the surface ladders are here — the two anchors (#956) and their second and third tiers (#1972) —
 * and the gap is the point rather than an omission: the
 * other grounds (`text.primary`, `foreground.<semantic>`, `interactive.<c>.fill.rest`, `field.fill`,
 * `disabled.fill`, …) are DERIVED roles that happen to also serve as grounds, so there is nowhere
 * earlier to declare them — they do not exist until derivation has run. The override refusal names
 * them all; this table only decides whether the message can point somewhere useful or has to say
 * "file one". Adding a row without adding the input behind it would make the error a dead end.
 */
/**
 * The palette family a brand glass role's alpha step lives in (#3073): the source palette color with `-alpha`, the
 * shape of `white-alpha` / `black-alpha`. `<ns>.neutral.050` → `neutral-050-alpha`; `<ns>.white` → `white-alpha`.
 * `tree.ts` mints the leaf under this family, and both read this one function, so the alias always resolves.
 */
export const glassAlphaFamily = (palettePath: string, ns: string): string => {
  if (!palettePath.startsWith(`${ns}.`)) throw new Error(`glassAlphaFamily: '${palettePath}' is not a palette path under '${ns}'`);
  return `${palettePath.slice(ns.length + 1).replace(/\./g, '-')}-alpha`;
};

/**
 * #4604 DECISION A, THE THRESHOLD (set by the build, as the decision asks, and recorded here). Two colors read as one
 * where their OKLCH hues sit within `FOCUS_HUE_GAP` degrees and both carry at least `FOCUS_CHROMA_FLOOR` chroma: a
 * color under the floor reads as gray, whatever its hue says, so a near-neutral action (the reference brand's master
 * file, chroma 0.003) never trips it. 30 degrees is the width of one hue family: every committed brand is either
 * under 1 degree (a red primary on a red destructive) or over 57, so the rule moves exactly the two red-primary brands
 * and the number has room on both sides.
 */
export const FOCUS_HUE_GAP = 30;
export const FOCUS_CHROMA_FLOOR = 0.06;
const hueGap = (a: number, b: number): number => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** Whether two OKLCH colors read as the same hue family (the threshold above). */
export const focusRingTooClose = (a: { c: number; h: number | null }, b: { c: number; h: number | null }): boolean =>
  // A color with no hue (pure gray) reads as gray, so it is never too close.
  a.h !== null && b.h !== null && a.c >= FOCUS_CHROMA_FLOOR && b.c >= FOCUS_CHROMA_FLOOR && hueGap(a.h, b.h) <= FOCUS_HUE_GAP;
/**
 * The palette the focus ring is drawn from (#4604 decision A). The action palette, unless its anchor reads as the
 * destructive one; then the first that does not, in this order: the info palette (a status hue every brand carries,
 * and the web's familiar blue-family ring), then the neutral ramp, which no chromatic destructive can match.
 * `lch` returns a palette's anchor color in OKLCH.
 */
export const focusRingPalette = (
  pal: { action: string; danger: string; info: string; neutral: string },
  lch: (palette: string) => { c: number; h: number | null },
): string => {
  const danger = lch(pal.danger);
  for (const p of [pal.action, pal.info]) if (!focusRingTooClose(lch(p), danger)) return p;
  return pal.neutral;
};

/** The grounds a moved focus ring keeps (#4604 review S2): the page and card ladders `border.focus`'s `sits_on` reads. */
const FOCUS_RING_GROUNDS = ['background.primary', 'background.secondary', 'background.tertiary', 'foreground.primary', 'foreground.secondary', 'foreground.tertiary'];

/**
 * THE SURFACES A FOCUS RING IS DRAWN ON (#1966), its own ground first. The page and card ladders, the raised panel and the
 * quiet status backgrounds take a ring around a control on them. The last two are washes a ring is drawn inside: Menu's
 * highlight (#5483) and the selected item of a vertical nav. No component on the inverse band draws a ring inside a wash.
 */
export const FOCUS_RING_SURFACES: Readonly<Record<'border.focus' | 'inverse.border.focus', readonly string[]>> = {
  'border.focus': [...FOCUS_RING_GROUNDS, 'foreground.raised', ...SEMANTICS.map((r) => `foreground.${r}-subtle`), 'interactive.neutral.overlay.hover', 'interactive.primary.subtle-fill.selected'],
  'inverse.border.focus': [...FOCUS_RING_GROUNDS.map((g) => `inverse.${g}`), ...SEMANTICS.map((r) => `inverse.foreground.${r}-subtle`)],
};
/** The colors a picked ring answers for in a mode, its own ground first, and the ratio it needs on each (#1966): its floor on
 *  every color a surface above shows as. Where the automatic ring is under that too (a tier the brand set to a mid gray), the
 *  ratio Automatic has, so a pick is never fainter than Automatic. On its own ground it is always the floor. The engine's
 *  refusal and Studio's step picker both read this. */
export const focusRingGrounds = (m: Pick<ModeResult, 'roles' | 'autoRing'>, key: keyof typeof FOCUS_RING_SURFACES, format: Theme['colorFormat'] = 'hex'): Array<{ surface: string; rgb: RGB; min: number }> => {
  const ring = m.roles[key];
  if (!ring) return [];
  const auto = hexToRgb(m.autoRing?.[key] ?? ring.hex);
  return FOCUS_RING_SURFACES[key].flatMap((surface) => shownColors(m.roles, surface, format)
    .map((rgb) => ({ surface, rgb, min: surface === ring.against ? ring.min : Math.min(ring.min, contrast(auto, rgb)) })));
};
/** #1966, owner 2026-12-27 (A): A PICKED FOCUS RING UNDER ITS FLOOR IS REFUSED, where any other override is applied and
 *  warned. A ring that can't be seen fails the person using a keyboard, and nothing else on the control says where they are.
 *  Run once every mode is settled, since a wash the ring sits on is put after `resolveMode`. DRAFT words. */
const refuseFaintRing = (theme: Theme, results: ModeResult[], ramps: ReadonlyMap<string, Step[]>): void => {
  for (const m of results) for (const key of Object.keys(m.autoRing ?? {}) as Array<keyof typeof FOCUS_RING_SURFACES>) {
    const ref = theme.overrides?.[m.mode as ModeName]?.[key], ring = m.roles[key];
    if (!ref || !ring) continue;
    const grounds = focusRingGrounds(m, key, theme.colorFormat);
    // The surface it falls furthest short on. Read from the hex, as `focusRingGrounds` reads Automatic's, so its own step is never short.
    const miss = (hx: string) => grounds.map((g) => ({ ...g, ratio: contrast(hexToRgb(hx), g.rgb) })).filter((g) => g.ratio < g.min).sort((a, b) => a.ratio / a.min - b.ratio / b.min)[0];
    const at = miss(ring.hex);
    if (!at) continue;
    const steps = must(ramps.get(ref.palette), ref.palette), i = steps.findIndex((s) => s.key === ref.step);
    const near = steps.map((s, j) => ({ s, off: Math.abs(j - i) })).filter(({ s }) => !miss(hex(s.rgb))).sort((a, b) => a.off - b.off)[0];
    throw new Error(`overrides.${m.mode}.${key}: ${ref.palette}.${ref.step} is ${formatRatio(at.ratio)} on ${at.surface}, and a focus ring needs ${at.min === ring.min ? `${ring.min}:1 on every surface it is drawn on` : `at least the automatic ring's ${formatRatio(at.min)} there`}. `
      + (near ? `The nearest step of ${ref.palette} that works is ${near.s.key}.` : `No step of ${ref.palette} works, so pick another palette, or remove the override to use the automatic ring.`));
  }
};

export const GROUND_INPUT: Record<string, string> = {
  'background.primary': 'base',
  'inverse.background.primary': 'inverseBase',
  // The page and inverse tiers (#1972). Overridden, each left its dependents on the old surface: the S4b
  // probe saw `inverse.background.secondary` leave 12 roles reported stale.
  'background.secondary': 'secondary',
  'background.tertiary': 'tertiary',
  'inverse.background.secondary': 'inverseSecondary',
  'inverse.background.tertiary': 'inverseTertiary',
};

/**
 * THE LABEL → GLYPH OVERRIDE TWIN (#1617, widened #1968). Every `text` role is minted beside an `icon`
 * role at the same path with the `text` segment swapped — `text.brand` / `icon.brand`, `inverse.text.link.hover`
 * / `inverse.icon.link.hover`, `interactive.<c>.text.rest` / `interactive.<c>.icon.rest`. The override layer
 * rewrites exactly one role, so an override on the label ink alone used to move the label and leave the glyph
 * at the derived value: near-black label, grey icon on the owner's Ref Legacy file. So an override on a `text` role is
 * carried to its `icon` twin — unless the icon carries its own explicit override, which wins. `border` is
 * deliberately NOT coupled: a border override is an independent authoring choice.
 *
 * THE TWIN MAP IS READ OFF THE TREE, not listed: a twin is the swapped path IF this mode's tree has it, so a
 * family added later is covered the day it emits both halves, and a role absent in this mode carries nothing.
 *
 * FOUR CASES, split by whether the icon follows its text regardless of the lever (owner, 2026-10-02 and -03):
 *   - `(inverse.)interactive.*` — the control's glyph is minted as the label's value twin (#1471) under BOTH
 *     `iconContrast` values, and #1617's requirement is that it always matches its label. Carried always.
 *   - `(inverse.)text.primary` and `text.on-<status>` (#1982) — the seven inks whose floor the lever does not
 *     set: `primary` is the most extreme neutral at `primaryMin`, and an `on-<status>` ink is `onColor` on its
 *     solid fill at `onMin`, for text and icon alike. Under `'3:1'` the icon keeps its text's floor and value,
 *     so it follows its text there too. Carried always.
 *   - `(inverse.)text.<status>-subtle` (#2024, owner 2026-10-03) — their text is
 *     held to the same 3:1 floor as an icon, so the same rule #1982 applied holds: under `'3:1'` the icon
 *     follows its text. Carried always. (#1982 had left them out because their icon's floor still comes from
 *     the lever; the owner's decision is that the equal floor is what decides.)
 *   - every other pair: `(inverse.)text.secondary` and the bold `(inverse.)text.<status>`. Under
 *     `iconContrast: '3:1'` the icon's floor is the lever's and sits below its text's, and it derives its own
 *     value, so carrying the label there would override that choice. Carried only when icons match text
 *     (`'text'`).
 *
 * Only the post-derivation layer needs this. The pre-derivation `ovRgb` / `asGround` path substitutes
 * overrides only at GROUND reads, and no `icon` role is a ground (nothing is contrast-measured against a
 * glyph ink), so the twin has nothing to feed there. The expanded icon entry is re-rated against its own
 * `against` by the same loop as any explicit override — a carried link meets the same floor clamp (#1510) —
 * and the final contrast sweep warns for it exactly as it does for the label.
 */
const TEXT_SEGMENT = /(^|\.)text\./;
/** A subtle ink role path (#5185 slice B): emitted only under `statusSubtleInks`. */
export const SUBTLE_INK = /^(?:inverse\.)?(?:text|icon)\.(?:brand|success|warning|danger|info)-subtle$/;
const ALWAYS_TWINNED = /^(?:(?:inverse\.)?interactive\.|(?:inverse\.)?text\.(?:primary|(?:brand|success|warning|danger|info)-subtle)$|text\.on-[^.]+$)/;
export function withIconTwins(
  ov: ModeOverrides | undefined, roles: Record<string, unknown>, iconContrast: Theme['iconContrast'],
): ModeOverrides | undefined {
  if (!ov) return ov;
  const out: ModeOverrides = { ...ov };
  for (const [rolePath, ref] of Object.entries(ov)) {
    if (!TEXT_SEGMENT.test(rolePath)) continue;
    // An override on a name this brand has no color for is skipped, so it carries nothing either: `icon.tertiary` has no
    // text beside it (#6693), and a pick saved on the old `text.tertiary` must not color it.
    if (!(rolePath in roles)) continue;
    const iconPath = rolePath.replace(TEXT_SEGMENT, '$1icon.');
    // No twin in this mode's tree. A shortcut only: the override pass skips a role the mode doesn't have, so removing
    // this line changes nothing, and no test can catch its loss (#1973).
    if (!(iconPath in roles)) continue;
    if (iconContrast !== 'text' && !ALWAYS_TWINNED.test(rolePath)) continue;
    if (!(iconPath in ov)) out[iconPath] = ref;         // an explicit icon override wins
  }
  return out;
}

/**
 * THE VALUE INK → CARET OVERRIDE TWIN (#5564). `field.caret` holds `text.primary`'s value, and the override layer
 * rewrites exactly one role, so an override on `text.primary` is carried to the caret, page and inverse, unless the
 * caret carries its own, which wins. Same discipline as `withIconTwins`.
 */
export function withCaretTwin(ov: ModeOverrides | undefined): ModeOverrides | undefined {
  if (!ov) return ov;
  const out: ModeOverrides = { ...ov };
  for (const p of ['', 'inverse.']) {
    const ink = ov[`${p}text.primary`];
    if (ink) out[`${p}field.caret`] ??= ink;
  }
  return out;
}

/**
 * THE LABEL → EDGE AND LABEL → MARK OVERRIDE TWINS (#3346, owner E3 A and Q1 revised A, 2026-11-03). The bold edge
 * and the selection mark are the label's ink as RESOLVED, overrides included. The override layer rewrites exactly one
 * role, so an override on `interactive.<c>.text.<state>` alone used to move the label and leave the edge and the mark
 * on the derived step: on the reference brand a near-black label beside a mid-grey edge whose hover and pressed
 * crossed the label's. So a label override is carried to `.border.<state>` and to `.indicator.<state>`, each unless
 * it carries its own explicit override, which wins. The inverse band is the same rule (`inverse.interactive.*`).
 *
 * The two twins are independent: a BORDER override never reaches the indicator. A brand that quiets its outline
 * edge (a hand override, or the outline-edge setting, `interactiveBorder: 'subtle'`) keeps its selection marks at the
 * label's weight. Under that setting the label override also stays off the page band's `border.rest` (`subtleRest`).
 *
 * Same discipline as `withIconTwins`: the twin is the swapped path IF this mode's tree has it, and only the
 * post-derivation layer needs it (neither twin is a ground).
 */
const INTERACTIVE_TEXT = /^((?:inverse\.)?interactive\.[^.]+\.)text\.([^.]+)$/;
export function withIndicatorTwins(
  ov: ModeOverrides | undefined, roles: Record<string, unknown>, subtleRest = false,
): ModeOverrides | undefined {
  if (!ov) return ov;
  const out: ModeOverrides = { ...ov };
  for (const [rolePath, ref] of Object.entries(ov)) {
    const m = INTERACTIVE_TEXT.exec(rolePath);
    if (!m) continue;
    for (const slot of ['border', 'indicator']) {
      const twin = `${m[1]}${slot}.${m[2]}`;
      if (!(twin in roles)) continue;                  // no twin in this mode's tree
      // Under the subtle outline edge (#3346, owner E2 A) the page band's resting edge is the setting's step, not the
      // label's: a label override still reaches its mark and its hover and pressed edges, never `border.rest`.
      if (subtleRest && slot === 'border' && m[2] === 'rest' && !rolePath.startsWith('inverse.')) continue;
      if (!(twin in ov)) out[twin] = ref;               // an explicit override on the twin wins
    }
  }
  return out;
}

/**
 * THE PURE-EXTREME INK ON A FILL (#1773, widened by #5792, owner Q5792.4 B, 2026-12-22). `onColor`'s last resort (and
 * its whole answer in HC) is pure white or pure black. In a DARK-family mode (dark, hc-dark) it is WHITE whenever white
 * clears `min` on the fill, else whichever contrasts more. In a light-family mode the higher ratio wins, as before.
 *
 * What it costs AT REST is bounded: white and black contrast multiply to 21 on any fill, so where white reaches 4.5:1
 * black leads by at most 0.17. #1773 took white only on a tie of 0.05:1, and Prism3's #026DFD (white 4.557, black 4.608)
 * missed that by 0.001, so its dark button flipped to a black label.
 *
 * ON HOVER AND PRESSED IT GAINS (#5792, owner Q5792.7 B): under a white label dark's fills get darker, so Prism3's main
 * button goes from 4.56:1 at rest to 5.57 on hover and 6.77 pressed. They used to step lighter, down to 2.20:1.
 *
 * EVERY `onColor` CALLER TAKES IT: the interactive `on-fill` (page and inverse) and the semantic `text.on-<status>` /
 * `icon.on-<status>` inks on the solid status fills. Exported so `test.ts` can hold the rule on synthetic fills with
 * literal expectations; `onColor` is its only production caller.
 */
export const pureExtremeInk = (fill: RGB, family: 'light' | 'dark', min: number): 'white' | 'black' => {
  const w = contrast(WHITE, fill);
  if (family === 'dark' && w >= min) return 'white';
  return w >= contrast(BLACK, fill) ? 'white' : 'black';
};

/**
 * THE REST → FOCUSED / SELECTED OVERRIDE TWINS (#1626). On the page, `interactive.<c>.fill.focused` and
 * `.fill.selected` ARE the rest step (owner, 2026-09-29) — `fillStateCand` returns the derived rest for both.
 * The override layer rewrites exactly one role, so an override on `fill.rest` alone moved rest and left the two
 * twins on the derived step, while `on-fill` re-picked against the NEW rest (the pre-derivation `asGround`
 * path). Measured on prism3 dark with rest overridden to `primary.300`: on-fill turned `neutral.950` and read
 * 3.28:1 on the stale selected fill — #1763 again, with no warning. So a `fill.rest` override is carried to its
 * `focused` / `selected` twins, unless a twin carries its own explicit override, which wins. The inverse band
 * is deliberately NOT matched: its focused/selected step off the rest absolute by design (#1456).
 */
const FILL_TWIN_OF_REST = /^(interactive\.[^.]+\.)fill\.rest$/;
/** THE BUTTON → SELECTED CONTROL OVERRIDE TWINS (#5976). Where a button keeps the brand color as entered, a selected control's
 *  hover, press and mark are names of their own, so an override on the button's is carried to them, as it was one name before. */
const SELECTED_TWIN = /^(interactive\.[^.]+\.)(?:(fill\.(?:hover|pressed))|on-fill)$/;
export function withFillStateTwins(ov: ModeOverrides | undefined): ModeOverrides | undefined {
  if (!ov) return ov;
  const out: ModeOverrides = { ...ov };
  for (const [rolePath, ref] of Object.entries(ov)) {
    const own = SELECTED_TWIN.exec(rolePath);
    if (own) { const twin = `${own[1]}${own[2] ? `selected-${own[2]}` : 'on-selected-fill'}`; if (!(twin in ov)) out[twin] = ref; }
    const m = FILL_TWIN_OF_REST.exec(rolePath);
    if (!m) continue;
    for (const st of ['focused', 'selected']) {
      const twin = `${m[1]}fill.${st}`;
      if (!(twin in ov)) out[twin] = ref;               // an explicit twin override wins
    }
  }
  return out;
}

/**
 * THE RAISED SURFACE (#3049, owner Q721 A; Q3049.2 A, Q3049.4). `foreground.raised` is the panel a dialog or sheet
 * draws over the scrim. The `raisedSurface` lever chooses it in the LIGHT family only (light, hc-light, and a custom
 * mode cloned from light): the palette's white (`white`, the default since #3103, owner 2026-12-22), the card surface
 * (`card`) or the page (`page`). Popover and Menu bind the same role.
 * The DARK family always takes the card, whatever the lever says, so a dialog keeps its lift above a dark page. Two
 * exceptions: high contrast dark, whose card is the page's own black, takes `HC_DARK_RAISED_STEP` (#5792), and a dark
 * page the brand set to black takes the step past its card (#5976, Q-BL3.3 A).
 * Under `card` the role aliases the card's own palette step (Q3049.3 A), so a brand that sets it emits a value
 * identical to `foreground.primary` in every mode but that one. Exported so `test.ts` can hold the rule.
 */
export const raisedChoice = (family: 'light' | 'dark', lever: RaisedSurface | undefined): RaisedSurface =>
  family === 'light' ? lever ?? RAISED_SURFACE_DEFAULT : 'card';
/** Whether this brand's own dark page is black, so its panel sits a step past the card there (#5976, Q-BL3.3 A). */
export const liftsInDark = (theme: Pick<Theme, 'surfaces' | 'overrides'>): boolean => theme.surfaces?.dark?.base === 'black' && !ownsPanel(theme, 'dark');
/** Whether the brand set this mode's panel, or the card the panel follows, itself. */
const ownsPanel = (theme: Pick<Theme, 'overrides'>, mode: string): boolean =>
  ['foreground.raised', 'foreground.primary'].some((k) => theme.overrides?.[mode as ModeName]?.[k] !== undefined);

/**
 * THE SCRIM'S STEP (#3050, owner Q825 B). `scrim.default` aliases `black-alpha.<step>`, and the `scrimStrength` lever
 * picks the step per mode from the existing alpha ramp (`OPACITY_STEPS`), so no token name is added or moved:
 *   · `standard` (the default, and unset): 40 light, 60 dark, 60 hc-light, 70 hc-dark — the steps before the lever.
 *   · `strong`: 80 light and dark; 90 hc-light and hc-dark. High contrast stays at least one step heavier than its own
 *     mode, as it is under `standard`, and the ramp tops out at 90, so both high-contrast modes meet there.
 * Under `strong` the page stops competing in either family, so light and dark share a step. Exported so `test.ts`
 * can pin every cell of the table.
 *
 * PROVENANCE OF THE `standard` STEPS (#1043, owner decision B): chosen, not derived — a taste value. A modal backdrop
 * has no contrast pair (`ratio: 1`, `against: 'self'`, `min: 0`), so no floor picks a step, and no gate can move one.
 *   · light 40, dark 60: after Spectrum 2 and Radix Themes (`docs/03` Item 2). Heavier in dark so the bright content
 *     behind a dark UI (photos, colored fills) competes less. It is not equal suppression: measured, the same alpha
 *     suppresses the page about equally in both families (#1043's research note).
 *   · hc-light 60, hc-dark 70: the high-contrast step-up is a deliberate choice of this system. No reference system
 *     escalates its backdrop in high contrast, and no contrast floor asks for it.
 * Deriving the steps from a suppression floor was tried and refused: each floor gives a different "derivation", so
 * the floor is only the taste value moved one level up. Do not unify this with the veil's derivation (#1030), whose
 * contrast target is real. `test.ts` (#1043) pins the steps to this declaration.
 */
export const SCRIM_STEPS: Record<ScrimStrength, Record<'light' | 'dark' | 'hc-light' | 'hc-dark', number>> = {
  standard: { light: 40, dark: 60, 'hc-light': 60, 'hc-dark': 70 },
  strong: { light: 80, dark: 80, 'hc-light': 90, 'hc-dark': 90 },
};
export const scrimStep = (family: 'light' | 'dark', hc: boolean, lever: ScrimStrength | undefined): number =>
  SCRIM_STEPS[lever ?? 'standard'][`${hc ? 'hc-' : ''}${family}`];

/**
 * THE CARD → RAISED OVERRIDE TWIN (#3049). The override layer rewrites one role, so an override on
 * `foreground.primary` alone would move the card and leave `foreground.raised` on the derived step, and a dialog
 * would stop matching the card it is meant to hold. So where the raised surface follows the card in this mode (dark
 * always, light under `raisedSurface: card`), a
 * `foreground.primary` override is carried to it, unless `foreground.raised` carries its own, which wins. Applied
 * before derivation (the `asGround` reads) and in the post-derivation layer, so both see the same value.
 */
export function withRaisedTwin(ov: ModeOverrides | undefined, followsCard: boolean): ModeOverrides | undefined {
  if (!ov || !followsCard || !('foreground.primary' in ov) || 'foreground.raised' in ov) return ov;
  return { ...ov, 'foreground.raised': ov['foreground.primary'] };
}

/** The surface step `foreground.selected` holds (#5483): one step lighter than `foreground.secondary`, the track. */
export const selectedFillFrom = (family: 'light' | 'dark', hc: boolean): 'foreground.primary' | 'foreground.tertiary' =>
  family === 'dark' && !hc ? 'foreground.tertiary' : 'foreground.primary';

/** THE SELECTED FILL FOLLOWS ITS SOURCE'S OVERRIDE (#5483), as the raised surface follows the card: an override on the
 *  source is carried, unless the selected fill carries its own. */
export function withSelectedTwin(ov: ModeOverrides | undefined, family: 'light' | 'dark', hc: boolean): ModeOverrides | undefined {
  if (!ov) return ov;
  const fill = ov[selectedFillFrom(family, hc)];
  return { ...(fill ? { 'foreground.selected': fill } : {}), ...ov };
}

/**
 * THE ENGINE'S DEFINITION OF A GROUND (#985) — every role whose colour some other role's `ratio`
 * depends on. Named and exported so the one definition the override refusal reads has a place to be
 * checked against, rather than living inline where a second reader could quietly diverge from it.
 *
 * TWO EDGES, and the second is the whole reason this exists. `against` is the surface a role sits on.
 * `legibleFor` (#963) is the ink a translucent wash reports the legibility of — move that ink and the
 * wash's ratio is just as stale as if the ground beneath it had moved. This followed `against` only,
 * so `text.primary` and `inverse.text.primary`, which since #963 are grounds EXCLUSIVELY through
 * `legibleFor`, were invisible to the refusal: nine overlay roles depend on each, and the one check
 * that exists to stop a ground being overridden could not see either of them.
 *
 * Latent rather than live — the refusal is `groundRoles.has(r) && GROUND_INPUT[r]`, and neither has a
 * `GROUND_INPUT` entry — but it goes live the moment either gains one, which is precisely the change
 * #956's design invites. Found because #978's mutation P5 simulated exactly that and the gate said
 * `overrides['text.primary'] was ACCEPTED`; the mutation was reported as testing something else, and
 * the real finding sat unread in its output.
 *
 * Palette-step refs (`neutral.050`) come back in this set too — it collects what roles NAME, and some
 * name a primitive. Callers that need role-valued grounds intersect with the role keys; `test.ts`
 * does exactly that when it holds this against the gate's own derivation.
 */
export const engineGrounds = (roles: Record<string, ResolvedRole>): Set<string> => {
  const g = new Set<string>();
  for (const r of Object.values(roles)) {
    for (const ref of [r.against, r.legibleFor])
      if (ref && ref !== 'self') g.add(ref);
  }
  return g;
};

/** The roles whose ratio depends on `g`, by either edge. Kept beside `engineGrounds` so the two
 *  cannot answer different questions — a dependent count that ignored `legibleFor` would understate
 *  the blast radius in the very message that has to justify a refusal. */
export const groundDependentsOf = (roles: Record<string, ResolvedRole>, g: string): string[] =>
  Object.entries(roles).filter(([, r]) => r.against === g || r.legibleFor === g).map(([k]) => k).sort();

/**
 * The ground an OVERRIDE is re-rated against (#2025, #2034): `self`, a role in this mode, a
 * `<palette>.<step>` on this theme's ramps (the contrast floor names one), or plain `white` / `black`, the
 * floor's name when a brand sets the second surface tier to one (#6104). Anything else falls back to
 * the page base, and that fallback is WARNED, naming the role and, in `unresolved`, the ground it could
 * not find. Unreachable from any input today: every `against` the engine writes is a role or
 * a step or an extreme, which `lint-ratio-truth` arm C holds across the corpus and its sweep. Warned rather than
 * thrown because the miss would be the engine's defect, not the brand's, and a throw would refuse a
 * brand for it. Exported so `test.ts` FO-02 can hand it a ground no input can reach.
 */
export const overrideGroundRgb = (
  rolePath: string, against: string, min: number, self: RGB,
  rgbByRole: ReadonlyMap<string, RGB>, ramps: ReadonlyMap<string, Step[]>, page: RGB, warnings: OverrideWarning[],
): RGB => {
  if (against === 'self') return self;
  const role = rgbByRole.get(against);
  if (role) return role;
  if (against === 'white') return WHITE;
  if (against === 'black') return BLACK;
  const dot = against.lastIndexOf('.');
  const step = dot < 0 ? undefined : ramps.get(against.slice(0, dot))?.find((s) => s.key === against.slice(dot + 1))?.rgb;
  if (step) return step;
  warnings.push({ role: rolePath, ratio: contrast(self, page), min, unresolved: against });
  return page;
};

/**
 * THE QUIET STATUS BACKGROUND IN DARK (#5792, owner Q5792.5 B, 2026-12-22). In a standard dark mode
 * `foreground.<status>-subtle` is the solid status fill, `foreground.<status>`, at `opacity.20`: see-through, so it reads
 * as a wash of the status color on the page and on a card. It was a near-black palette step at full chroma, so red read
 * as maroon. Both sources are existing tokens (the `tint` model, #1614), so nothing is minted. Light on a white page, both
 * high contrast modes and the inverse band keep the solid step, and a brand's own override of the role is that solid step.
 */
export const QUIET_STATUS_OPACITY = 20;
/** The same on a LIGHT page the brand moved off white (#5976, owner Q-R10.7 B and Q-BL3.1 A, 2026-12-23): the status fill at
 *  `opacity.10`, however gray the page is. It climbed the status ramp with the page, so a page at 100 gave vivid 150 fills. A
 *  white light page keeps its solid 025 step. */
export const QUIET_STATUS_OPACITY_LIGHT = 10;
/** Whether a light page takes that wash: a gray step lighter than 400. From 400 down no ink reads both on the wash over the page
 *  and on the wash over a white dialog, so the pick would fit neither (1.4:1 on a 400 page); those keep the solid step. */
const lightWashPage = (page: number | undefined): boolean => page !== undefined && page > 0 && page < 400;
/** The grounds a see-through status background sits on: the page, its second tier (the contrast floor by default), a card
 *  and the raised panel. An ink on the background is held to its bar over every one of them. */
export const QUIET_STATUS_GROUNDS = ['background.primary', 'background.secondary', 'foreground.primary', 'foreground.raised'] as const;
/** The same three tiers of the inverse band, which has no raised panel: what an `inverse.*` wash is laid over. */
export const INVERSE_WASH_GROUNDS = ['inverse.background.primary', 'inverse.background.secondary', 'inverse.foreground.primary'] as const;
/** A blend in whole channel values, as a screen paints it, so a ratio measured from it is the one a designer measures. The ink
 *  picks and the contrast check both read it: an exact blend in one let an ink clear 4.5:1 there and read 4.4997 in the other. */
const painted = (c: RGB): RGB => ({ r: Math.round(c.r), g: Math.round(c.g), b: Math.round(c.b) });
/** A see-through color laid over a solid one, at the opacity that ships, as a screen paints it. */
export const paintedOver = (under: RGB, over: RGB, alpha: number, format: Theme['colorFormat'] = 'hex'): RGB =>
  painted(composite(under, over, emittedAlpha(alpha, format)));
/** The color or colors a surface role shows as: its own when solid, or the blend over each ground it sits on when it is
 *  see-through, at the alpha that ships. A quiet status background and a hover, pressed or selected wash sit on
 *  `QUIET_STATUS_GROUNDS`, or on `INVERSE_WASH_GROUNDS` when the role is the inverse band's (#5868). A scrim, veil or glass
 *  is laid over a picture or a whole screen, so it has no ground here and keeps its own color: `scoreContractCompliance`
 *  measures those another way. The one place a surface's `hex` may be read as what is seen. */
export const shownColors = (roles: Readonly<Record<string, { hex: string; alpha?: number; tint?: TintSource; model?: ContrastModel } | undefined>>, key: string, format: Theme['colorFormat'] = 'hex'): RGB[] => {
  const r = roles[key];
  if (!r) return [];
  const own = hexToRgb(r.hex);
  const { alpha } = r;
  if (alpha === undefined || (!r.tint && r.model !== 'ink-on-composite')) return [own];
  const grounds: readonly string[] = key.startsWith('inverse.') ? INVERSE_WASH_GROUNDS : QUIET_STATUS_GROUNDS;
  return grounds.flatMap((g) => { const under = roles[g]; return under ? [paintedOver(hexToRgb(under.hex), own, alpha, format)] : []; });
};
/** An ink's lowest contrast on a surface role, over every color the surface shows as. */
export const contrastOnSurface = (ink: RGB, roles: Parameters<typeof shownColors>[0], key: string, format: Theme['colorFormat'] = 'hex'): number =>
  Math.min(...shownColors(roles, key, format).map((g) => contrast(ink, g)));

const nearest = (steps: Step[], num: number): Step => steps.reduce((a, b) => (Math.abs(b.num - num) < Math.abs(a.num - num) ? b : a));

/** The selected controls' own hover, press and mark (#5976), copied from the button's before anything else moves it. */
const keepSelected = (name: string, copy: (to: string, from: string, description: string) => void): void => {
  for (const st of ['hover', 'pressed'] as const) copy(`selected-fill.${st}`, `fill.${st}`, `${name} interactive fill of a selected control — ${st}`);
  copy('on-selected-fill', 'on-fill', `Mark on the ${name} selected fill (a check, a thumb)`);
};

/** One contrast check a role is held to in a mode: its ratio on `against`, and the floor it must reach. `pair` says which of
 *  the role's checks it is: `own`, the ground the role is placed on; `second`, its `alsoAgainst`; `tier`, a `tierChecks`. */
export type ContrastCheck = { readonly role: string; readonly pair: 'own' | 'second' | 'tier'; readonly against: string; readonly ratio: number; readonly min: number };
/**
 * EVERY CONTRAST CHECK OF A MODE (#6057), the one list of what a mode is held to. `tree.ts` counts it into `modeChecks`
 * and `modePass`, and Studio's verdict and Contrast page draw it, so a screen cannot count fewer checks than the engine.
 * A second pair has no stored ratio (`AlsoAgainst`), so it is measured here from the final colors, as the sweep that ends
 * `resolveMode` does; a partner missing from the mode reads 0, a failure rather than a skip, and so does a ratio that isn't a number (#5805). `format` is the brand's, for
 * a see-through partner (#5792).
 */
export const contrastChecks = (m: Pick<ModeResult, 'roles' | 'tierChecks'>, format: Theme['colorFormat'] = 'hex'): ContrastCheck[] => ([
  ...Object.entries(m.roles).filter(([, r]) => r.min > 0).map(([role, r]) => ({ role, pair: 'own' as const, against: r.against, ratio: r.ratio, min: r.min })),
  ...Object.entries(m.roles).flatMap(([role, r]) => (r.alsoAgainst ? [{ role, pair: 'second' as const, against: r.alsoAgainst.against,
    ratio: m.roles[r.alsoAgainst.against] ? contrastOnSurface(hexToRgb(r.hex), m.roles, r.alsoAgainst.against, format) : 0, min: r.alsoAgainst.min }] : [])),
  ...(m.tierChecks ?? []).map((c) => ({ role: c.role, pair: 'tier' as const, against: c.against, ratio: c.ratio, min: c.min })),
] satisfies ContrastCheck[]).map((c) => (Number.isNaN(c.ratio) ? { ...c, ratio: 0 } : c));

const resolveMode = (mode: ModeName, cfg: ModeCfg, theme: Theme, ramps: Map<string, Step[]>): ModeResult => {
  const ns = theme.namespace;
  const r2p = theme.roleToPalette;
  const neutral = ramps.get(r2p.neutral)!;
  const ramp: Cand[] = neutral.map((s) => cand(`${ns}.${r2p.neutral}.${s.key}`, s.rgb));
  const hc = cfg.kind === 'hc';                              // B — behaviour by kind, not name
  const textCands: Cand[] = hc ? [cand(`${ns}.white`, WHITE), ...ramp, cand(`${ns}.black`, BLACK)] : ramp;
  const baseRgb = cfg.surface.rgb;
  const floorRgb = cfg.floor.rgb;
  const invRgb = cfg.inverseSurface;
  // THE INTERACTIVE GROUND (#3339, owner C, 2026-11-18). A brand may declare the darkest ground its controls sit on.
  // 'floor' (default) is today's: interactive fills, disabled ink, field borders, the destructive outline and the field
  // status borders are measured on the contrast floor (or the tertiary tier, where each already was), so they hold on
  // every page tier. 'page' measures each of them on `background.primary` (and the inverse band's on
  // `inverse.background.primary`), so they run as light as the page allows. It is the brand's commitment, not a
  // contrast setting: nothing is relaxed, only the ground each check names. Light and dark only: high contrast keeps
  // the strictest ground. Each role names the ground it was measured on, so `against` and every gate that recomputes a
  // ratio from it read the declared ground.
  const pageControls = theme.interactiveGround === 'page' && !hc;
  // THE OUTLINE-EDGE SETTING (#3346, owner E2 A, E4 A, E5 A, 2026-11-03). Under 'subtle' the page band's resting
  // outline edge, `interactive.<c>.border.rest`, takes the lightest step on its label's ramp that clears the non-text
  // floor on every surface a control sits on, instead of the label's ink. Light and dark only: high contrast and the
  // inverse band stay bold. `iBorder` picks the step; the override layer below keeps a label override off that one
  // role (`withIndicatorTwins`' `subtleRest`), so the label's weight never undoes the setting.
  const subtleEdge = theme.interactiveBorder === 'subtle' && !hc;
  const pageGroundRgb = (): RGB => asGround('background.primary', baseRgb);
  const ctlFloorRgb = (): RGB => (pageControls ? pageGroundRgb() : floorRgb);
  const ctlFloorName = (): string => (pageControls ? 'background.primary' : cfg.floorName);
  const ctlFloorLabel = (): string => (pageControls ? 'background.primary' : cfg.floorLabel);
  const onMin = 4.5; // text on a saturated fill targets AA (a vivid mid-tone is gamut-bounded)
  // The bar a BOLD FILL clears against the floor surface. A fill carries no text of its own, so the
  // governing criterion is SC 1.4.11 non-text, not 1.4.3 — the label's legibility is `on-fill`'s
  // contract, measured against the fill (#352).
  //
  // HC IS EXEMPT, and deliberately so. Every other mode reads its own `nonTextMin`, but HC exists to
  // EXCEED minimums, not to meet them; deriving its fills from a WCAG-floor rule erases the thing
  // users switch to HC for. Measured, which is what settled it: routing HC through `nonTextMin`
  // (4.5 in HC) made hc-light's `foreground.brand` and `foreground.danger` resolve to `red.550` at
  // 4.62 — byte-identical to STANDARD light. A high-contrast mode whose brand and danger fills are
  // indistinguishable from the standard mode has stopped being high-contrast on that axis. HC keeps
  // its own text bar (7:1) for fills instead.
  const fillFloorMin = cfg.kind === 'hc' ? cfg.actionMin : cfg.nonTextMin;

  const roles: Record<string, ResolvedRole> = {};
  // The resolved rgb behind each role key — the override post-pass (Phase A1) reads it to
  // re-derive an overridden role's contrast against its `against` role's actual colour.
  const rgbByRole = new Map<string, RGB>();
  const rated = (c: Cand, surf: RGB): Rated => ({ ...c, ratio: contrast(c.rgb, surf) });

  /**
   * OVERRIDES, RESOLVED BEFORE DERIVATION RUNS (#979).
   *
   * #978 recomputed an overridden ground's dependents' RATIOS in a post-pass but could not touch
   * their VALUES, because a dependent is picked by a closure that has already returned. 134
   * dependents across the 18 input-less grounds were left carrying the old ground's answer, 98 of
   * them below their bar.
   *
   * ── THE ASSUMPTION, ASSERTED RATHER THAN REASONED ABOUT ─────────────────────────────────────────
   *
   * #979 proposed two passes and warned that an override must not feed back into itself across them.
   * Reading the resolution settles it, and the answer is stronger than the question: an override's
   * value is `ramps.get(palette).find(step).rgb` — **a pure function of (palette, step) and the
   * ramps, with no derived input anywhere**. It cannot depend on a pass, so it cannot feed back.
   *
   * That collapses two passes into one. The overrides are knowable BEFORE derivation starts, so
   * substituting them into the grounds derivation reads makes every dependent derive against the
   * real value the first time. A second pass would compute the identical result at twice the cost —
   * `test.ts` asserts exactly that equivalence rather than this comment claiming it, and asserts the
   * purity directly (the resolved rgb equals the palette step's, for every override).
   *
   * This is #964's lesson applied twice over: *"verify the assumption"* and *"check whether the
   * assumption is the binding one"* are different steps. The binding property here was never
   * ordering — it was that the override value is an INPUT, not a result.
   */
  const raisedAs = raisedChoice(cfg.family, theme.raisedSurface);
  const ovRefs = withRaisedTwin(theme.overrides?.[mode], raisedAs === 'card') ?? {};
  const ovRgb = new Map<string, RGB>();
  for (const [rolePath, ref] of Object.entries(ovRefs)) {
    const steps = ramps.get(ref.palette);
    if (!steps) throw new Error(`overrides[${mode}]: unknown palette '${ref.palette}' (role '${rolePath}')`);
    const step = steps.find((s) => s.key === ref.step);
    if (!step) throw new Error(`overrides[${mode}]: unknown step '${ref.step}' in palette '${ref.palette}' (role '${rolePath}')`);
    ovRgb.set(rolePath, step.rgb);
  }
  /**
   * The colour derivation should treat this role as having, which is the override when there is one.
   * Wrapped at each site where a GROUND's colour is consumed — the ~8 places a role's value becomes
   * an input to somebody else's pick. Not inside `put`: by the time `put` sees a role the dependent's
   * closure has already run, which is precisely why the post-pass could not fix values.
   */
  const asGround = (key: string, computed: RGB): RGB => ovRgb.get(key) ?? computed;
  // HIGH CONTRAST DARK'S PANEL AS A SECOND GROUND (#5792). A color fitted on the page or a card there is black's; it is also
  // drawn on the panel, a step lighter, so each such pick clears its limit on that too. Empty in every other mode.
  const panel: RGB[] = cfg.raised ? [asGround('foreground.raised', cfg.raised.rgb)] : [];
  // ratio is the RAW contrast — every gate/pass check compares it against `min` un-rounded
  // (CR-01). Rounding to 2dp happens only where it's serialised (tree.ts / ai-metadata.ts).
  /** A role this resolve has already `put` — read back to add a field the put does not take. */
  const roleAt = (key: string): ResolvedRole => must(roles[key], `role '${key}'`);
  const put = (key: string, r: Rated, description: string, against: string, min: number) =>
    { roles[key] = { path: r.path, description, ratio: r.ratio, against, min, hex: hex(r.rgb), model: 'ink-on-surface' }; rgbByRole.set(key, r.rgb); };
  const putSurf = (key: string, c: Cand, description: string) =>
    { roles[key] = { path: c.path, description, ratio: 1, against: 'self', min: 0, hex: hex(c.rgb), model: 'ink-on-surface' }; rgbByRole.set(key, c.rgb); };
  /**
   * A TRANSLUCENT WASH (#963). Separate from `put` because its contrast means something else, and a
   * separate function is what makes that undeniable at the call site rather than a convention.
   *
   * `ground` is what the wash composites over and becomes the role's `against` — so `against` now
   * means the same thing here as everywhere else. `legibleFor` is the ink that must survive on the
   * composited result, which is what `min` actually bounds. `hex` stays the OPAQUE wash colour, since
   * that plus `alpha` is what a renderer needs; the composite is derivable and so is not stored.
   *
   * All four of `ground`, `legibleFor`, `alpha` and the model are required, so the shape that caused
   * #963 — a wash whose `against` silently named the ink — is not expressible any more.
   */
  const putWash = (key: string, r: Rated, description: string, ground: string, legibleFor: string, min: number, alpha: number) =>
    { roles[key] = { path: r.path, description, ratio: r.ratio, against: ground, min, hex: hex(r.rgb), model: 'ink-on-composite', legibleFor, alpha }; rgbByRole.set(key, r.rgb); };

  const pStep = (palette: string, num: number): Cand => {
    const steps = ramps.get(palette)!;
    const s = steps.reduce((a, b) => (Math.abs(b.num - num) < Math.abs(a.num - num) ? b : a));
    return cand(`${ns}.${palette}.${s.key}`, s.rgb);
  };
  // Ink on a solid fill. The pure black/white extremes are softened to near-
  // extremes in standard modes (pure black reads harsh; pure white halates on a
  // dark ground) — but only where it applies: pure white survives in LIGHT mode
  // (the light fill isn't a dark ground), while DARK mode softens white → 025.
  // Black always softens → 950. HC keeps the pure extremes (low-vision contrast).
  // A pure-extreme fallback fires only if the softened pick can't clear `onMin`.
  const N025 = (): Cand => pStep(r2p.neutral, 25);
  const N950 = (): Cand => pStep(r2p.neutral, 950);
  // BRAND INK ON THE INVERSE FILL (#1244), and the auto-selection is the decision rather than a
  // convenience. The inverse fill is a uniform crisp absolute (#1384) — pure `white` in light-family modes,
  // pure `black` in dark-family ones — and the owner's policy is a FAMILY-colored label on it (primary →
  // brand, destructive → danger) rather than the neutral ink #1208 shipped. A fixed conservative rung was
  // rejected: it is unnecessarily dark for brands that could carry a more vivid step, and it drifts as the
  // palette engine changes.
  //
  // THE RULE, stated so it does not depend on which extreme the fill is: walk the brand ramp from the
  // end that INCREASES contrast against this fill, and take the FIRST step clearing `onMin`. That is
  // "the most brand-vivid step that is still readable" in both directions — the lightest passing step
  // on a near-white fill, the darkest passing step on a near-black one.
  //
  // WHY DIRECTION-INDEPENDENT rather than the literal "lightest that passes": on the near-black dark-mode
  // fill, lightest-first returns step 025 at ~15:1 — a nearly white tint, which is not brand-colored text
  // and is what #1208 already shipped under a different name. Measured across ref-legacy / aurora / harbor before
  // choosing: the mirrored form lands on 550 in light and 400 in dark for all three, which is the
  // near-identical-index behavior the even-step palette predicts, and the literal form lands on 550 / 025.
  //
  // NO STEP PASSES is an honest failure, not a fallback to neutral: bind the most extreme step and let
  // the mode contrast contract report it. A brand whose ramp cannot carry its own label on its own fill
  // is a fact about that brand, and silently substituting a neutral would hide exactly the thing a
  // designer needs to see. `test.ts` asserts the ratio independently of this function.
  // `alsoClear` (#1626): every fill the ink is painted on besides `fill`. The pick must clear `onMin` on ALL
  // of them — the inverse button's five state fills — and `fill` (the rest fill) stays the ground the ink is
  // rated and contracted against. Omitted, the rule is the rest-only pick it always was.
  const brandOnFill = (palette: string, fill: RGB, alsoClear: RGB[] = []): Rated => {
    // HC KEEPS ITS MAX-EXTREME INK, and this branch is the whole reason the rule below is safe to apply
    // by default. `onColor` in an HC mode returns `pickMostExtreme` — pure black or pure white — which is
    // ~17:1 on this fill. The brand step is ~4.6:1. Substituting it in `hc-light` / `hc-dark` is a 73%
    // contrast drop in the two modes that exist FOR low-vision users, which is the opposite of what HC
    // is for, and it is the trade the brand-ink decision was never asked to make: #1244 is about the
    // DEFAULT appearance, not about relaxing the high-contrast one.
    //
    // It shipped for review without this branch, and the gate ratified it: a flat 4.5 floor passes at
    // 4.62 and at 17.27 alike, so it could not tell the regression from the fix. `test.ts` now carries
    // an HC-specific arm holding these modes to the extreme rather than the floor.
    if (hc) return onColor(fill);
    const steps = [...(ramps.get(palette) ?? [])].sort((a, b) => a.num - b.num);
    if (!steps.length) return onColor(fill);
    // SCAN FROM THE LEAST-CONTRASTING END so the first passing step is the MOST VIVID one that is
    // still legible. On a LIGHT fill that means ascending (lightest first, walking darker until one
    // clears); on a DARK fill, descending. The test is "is the fill light", i.e. does it contrast more
    // against black than against white — and getting this backwards is not a subtle bug: it silently
    // ships the most EXTREME step instead of the most vivid one (red.950 rather than red.550), which
    // clears the floor easily and so looks correct to any check that only asserts the floor. It did
    // exactly that on the first run here; the `mostVivid` pin in `test.ts` is what now catches it.
    const order = contrast(fill, BLACK) >= contrast(fill, WHITE) ? steps : [...steps].reverse();
    // Clearing every state first; if no step does, the rest-only pick, and the per-state gate in `test.ts`
    // reports the miss rather than this function hiding it.
    const clears = (st: Step, grounds: RGB[]) => grounds.every((g) => contrast(st.rgb, g) >= onMin);
    const pick = order.find((st) => clears(st, [fill, ...alsoClear])) ?? order.find((st) => clears(st, [fill])) ?? must(order[order.length - 1], `${palette}: a last step`);
    return rated(cand(`${ns}.${palette}.${pick.key}`, pick.rgb), fill);
  };

  const onColor = (fill: RGB): Rated => {
    const extreme = (): Rated => pureExtremeInk(fill, cfg.family, onMin) === 'white'
      ? rated(cand(`${ns}.white`, WHITE), fill) : rated(cand(`${ns}.black`, BLACK), fill);
    if (hc) return extreme();
    const lightCand = cfg.family === 'light' ? cand(`${ns}.white`, WHITE) : N025();  // light side: pure white in light, soft in dark
    const cL = rated(lightCand, fill), cD = rated(N950(), fill);
    const win = cL.ratio >= cD.ratio ? cL : cD;
    if (win.ratio >= onMin) return win;
    // Escalation re-opens the choice rather than committing to whichever SOFT candidate won — they
    // are different questions. The soft pair can favour one side while the escalated OTHER side is
    // what actually clears `onMin`: on a mid-tone danger fill, N950 measured 4.26 and won the soft
    // round, but pure black (4.60) and pure white (4.56) both clear, and the old line could only
    // reach the winner's side. Filed as latent in #375; reachable now that fills relax.
    //
    // Pure black is permitted HERE and only here. This is ink on a saturated FILL, where black on a
    // bright amber is the legible, conventional answer; the no-pure-black rule is about ink on the
    // page CANVAS, and is scoped to that in test.ts rather than applied to every role blindly.
    // A dark-family mode takes white wherever white clears (owner, #1773 and #5792) — see `pureExtremeInk`.
    return extreme();
  };
  // Wireframe (docs/11 Pillar 1b): a mechanical greyscale. Every CHROMATIC role resolves on
  // the NEUTRAL ramp at the position its colour pick would land — then re-nudged to clear the
  // same min on the neutral ramp, so the greyscale still holds each contrast contract. Roles
  // already neutral (backgrounds, text, borders) + white/black/alpha pass through untouched.
  const wf = cfg.kind === 'wireframe';                       // B — behaviour by kind, not name
  const neutralPal = r2p.neutral;
  const palOf = (palette: string): string => (wf && palette !== neutralPal ? neutralPal : palette);
  const chromatic = (palette: string, anchorNum: number, surf: RGB, min: number, exact = false, alsoClear: RGB[] = [], avoid: RGB[] = [], alsoMin = min): RatedNum => {
    const pick = pickBrand(ramps.get(palette)!, ns, palette, anchorNum, surf, min, exact, alsoClear, avoid, alsoMin);
    return wf && palette !== neutralPal
      ? pickBrand(ramps.get(neutralPal)!, ns, neutralPal, pick.num, surf, min, exact, alsoClear, avoid, alsoMin) // same position, greyscaled
      : pick;
  };
  const paletteRole = (r: Role, surf: RGB, min: number): RatedNum =>
    chromatic(r2p[r], anchorOf(r), surf, min);
  // THE LOWEST STEP THAT CLEARS (#5185, owner 2026-12-08): walk `palette` from the end nearest the page
  // (`dirToContent` +1, a light ground: from 025 up; -1, a dark ground: from 950 down) and take the first step
  // that clears `min` on `surf` and on every `alsoClear` ground: the quietest step that keeps its contract,
  // instead of the anchor whenever the anchor happens to clear. With no step clearing every ground it falls back
  // to `anchorNum`, so `chromatic`'s fallback and the contrast sweep report the miss exactly as before. The pick
  // goes back through `chromatic` as an anchor that clears, so wireframe greyscales it at the same position.
  const lowestStep = (palette: string, surf: RGB, min: number, dirToContent: number, alsoClear: RGB[] = [], alsoMin = min): number | undefined =>
    [...ramps.get(palette)!].sort((a, b) => dirToContent * (a.num - b.num))
      .find((st) => contrast(st.rgb, surf) >= min && alsoClear.every((g) => contrast(st.rgb, g) >= alsoMin))?.num;
  const lowestClearing = (palette: string, anchorNum: number, surf: RGB, min: number, dirToContent: number, alsoClear: RGB[] = [], alsoMin = min): RatedNum =>
    chromatic(palette, lowestStep(palette, surf, min, dirToContent, alsoClear, alsoMin) ?? anchorNum, surf, min, false, alsoClear, [], alsoMin);
  // Interactive-state direction: hover/pressed step the fill toward MORE contrast with the
  // page it sits on — darker in a light mode (dir +1 = higher/darker step), lighter in a dark
  // mode (dir -1). As the user engages (rest → hover → pressed) the control grows more prominent
  // ("comes forward"), and the same move keeps the on-fill label legible (a darker fill lifts a
  // white label's contrast; a lighter fill lifts a dark label's). At a ramp END the forward walk
  // would overshoot and collapse the states onto one step — `walk` reflects inward there (L-01),
  // i.e. an action colour pinned at the far end steps the OTHER way rather than saturating.
  const dir = cfg.family === 'light' ? +1 : -1;
  // A2b — a per-mode interactive anchor (`theme.modeAnchors[mode][col]`) re-anchors the whole
  // column for THIS mode (rest → hover/pressed/on-fill all re-derive from it), still floor-gated;
  // absent → the global anchor, so an unset map is byte-identical. Columns: 'primary'/'destructive'/accent.
  const modeAnchor = (col: string): number | undefined => theme.modeAnchors?.[mode]?.[col];
  const paAnchor = modeAnchor('primary') ?? theme.actionAnchorStep;
  // A HERO WITH NO HUE TAKES THE STRONG END OF GRAY (#5976, owner Q-R10.4 B). Its main button at the usual middle step was one of three
  // gray boxes beside the gray and the disabled button. So the action color rests near-black in light and near-white in dark,
  // or on the hero itself where that is further out (a black hero in light, a white one in dark), and its words follow.
  // The inverse band takes the other end. The focus ring takes the info palette (`ringPalette`, below). 900 and 050 are one step
  // past the bold gray button's 800 and 150 (`neutralEmphasis: strong`), so a brand with both still shows two buttons.
  // A palette the brand itself swaps in for one mode is its choice and stays. An added brand's mode swaps its whole hero in, so it isn't one.
  const ownSwap = !!theme.modePalettes?.[mode]?.swaps.primary && !theme.customModes?.find((c) => c.name === mode)?.brand;
  const hueless = paAnchor === undefined && !ownSwap && !!theme.huelessPalettes?.includes(r2p.action);
  const strongEnd = (d: number, own = theme.roleAnchorStep.action): number => (!hueless ? own : d > 0 ? Math.max(own, 900) : Math.min(own, 50));
  const actionStep = strongEnd(dir);
  // A LIGHT BUTTON TAKES A WHITE LABEL WHERE ONE SHADE DARKER FITS IT (#5976, owner Q-R10.9 B). A mid green or cyan fits near-black
  // by a hair and white not quite, so Save had a black label beside a white-labeled Delete, and it faded to about 2:1 as the
  // fill darkened on hover and press. One ramp step darker gives white its 4.5:1, and every later state adds to it. Only an
  // unpinned rest in standard light: a step the brand pins stays (#331). Darker only adds contrast on a light page, so the
  // fill's own minimums hold.
  const whiteLabelStep = (rest: RatedNum): RatedNum => {
    if (cfg.family !== 'light' || cfg.kind !== 'standard' || onColor(rest.rgb).path === `${ns}.white`) return rest;
    const pal = rest.path.slice(ns.length + 1).split('.')[0]!;
    const next = must(ramps.get(pal), `palette '${pal}'`).filter((x) => x.num > rest.num).sort((a, b) => a.num - b.num)[0];
    return next && contrast(WHITE, next.rgb) >= onMin ? { path: `${ns}.${pal}.${next.key}`, rgb: next.rgb, num: next.num, ratio: contrast(next.rgb, ctlFloorRgb()) } : rest;
  };
  // DELETE STAYS APART FROM SAVE (#5976, owner Q-R10.5 B). A red brand's Delete is the standard red, and it steps darker until
  // it is `DANGER_APART` ΔE (CIEDE2000) from the main button. On a dark ground (`d` -1), where it can't go darker, it steps
  // lighter; where neither side reaches the distance, it takes the furthest color that still holds its minimum. It never
  // stops reading as red: no step under `DELETE_RED_FLOOR`, and none past 750, where the standard red turns near-black. `undefined` where the two are already apart, or where
  // the brand places danger itself (`dangerPlaced`), so nothing moves there. Everything drawn in danger follows the step.
  // `DELETE_RED_FLOOR` lets the standard red's 250 through, as before #3928: on the lighter step its chroma is 0.079, where it was 0.086.
  // Delete can still land elsewhere than it did, since every pale step moved: a few muted reds in dark go from 500 to 250.
  const DANGER_APART = 15, DANGER_DARKEST = 750, DELETE_RED_FLOOR = 0.075;
  const apartFrom = (from: number, other: RGB, holds: (c: RGB) => boolean, d = dir): number | undefined => {
    const ramp = must(ramps.get(r2p.danger), `palette '${r2p.danger}'`);
    const gap = (x: Step): number => deltaE2000(x.rgb, other);
    const now = ramp.find((x) => x.num === from);
    if (!now || gap(now) >= DANGER_APART) return undefined;
    const open = ramp.filter((x) => x.num <= DANGER_DARKEST && holds(x.rgb) && rgbToOklch(x.rgb).c >= DELETE_RED_FLOOR);
    const darker = open.filter((x) => x.num > from).sort((a, b) => a.num - b.num), lighter = open.filter((x) => d < 0 && x.num < from).sort((a, b) => b.num - a.num);
    const far = [...darker, ...lighter].find((x) => gap(x) >= DANGER_APART) ?? [...darker, ...lighter].sort((a, b) => gap(b) - gap(a))[0];
    return far && gap(far) > gap(now) ? far.num : undefined;
  };
  // A mode an added brand owns can bring that brand's own danger color or Delete step, which stand too.
  const dangerSet = !theme.dangerApart || cfg.kind === 'wireframe' || r2p.danger !== 'danger' || theme.modeAnchors?.[mode]?.destructive !== undefined;
  const dangerStep = ((): number | undefined => {
    if (dangerSet) return undefined;
    const tiers = pageControls ? [] : [asGround('background.tertiary', cfg.bg.tertiary.rgb)];
    const main = chromatic(r2p.action, paAnchor ?? actionStep, ctlFloorRgb(), fillFloorMin, paAnchor !== undefined, tiers);
    const rest = whiteLabelStep(chromatic(r2p.danger, theme.roleAnchorStep.danger, ctlFloorRgb(), fillFloorMin, false, tiers));
    return apartFrom(rest.num, asGround('interactive.primary.fill.rest', (paAnchor === undefined ? whiteLabelStep(main) : main).rgb),
      (c) => [ctlFloorRgb(), ...tiers].every((g) => contrast(c, g) >= fillFloorMin));
  })();
  const anchorOf = (r: Role): number => (r === 'danger' ? dangerStep : undefined) ?? theme.roleAnchorStep[r];
  // The same for danger's words and icons, measured from the main color's ink on that ground. An outline or text Delete passes `save`,
  // the ink its Save ends on: that one also clears danger's quiet background, which can take it a step past the plain pick. That pair is
  // judged on its own, since two inks can be close where the two fills are not.
  const dangerInk = (pick: RatedNum, ground: RGB, min: number, also: RGB[] = [], alsoMin = min, save?: RGB, d = dir): RatedNum => {
    if (save ? dangerSet : dangerStep === undefined) return pick;
    const num = apartFrom(pick.num, save ?? chromatic(r2p.action, theme.roleAnchorStep.action, ground, min).rgb, (c) => contrast(c, ground) >= min && also.every((g) => contrast(c, g) >= alsoMin), d);
    return num === undefined ? pick : chromatic(r2p.danger, num, ground, min, false, also, [], alsoMin);
  };
  // MAIN TEXT IN DARK IS NEUTRAL 050 (#5792, owner Q5792.2 B): one step softer than the ramp's lightest, which glows on a
  // near-black page. The strongest neutral everywhere else, and wherever a brand's own dark page is too light for 050 to
  // clear the bar. `text.primary`, `icon.primary` and the neutral button's ink take it, on the page only.
  const standardDark = cfg.family === 'dark' && cfg.kind === 'standard';
  const mainInk = (): Rated => {
    const soft = rated(pStep(r2p.neutral, 50), baseRgb);
    return standardDark && soft.ratio >= cfg.primaryMin ? soft : pickMostExtreme(textCands, baseRgb);
  };
  // SUPPORTING TEXT IN DARK AIMS FOR 6:1 (#5792, owner Q5792.3 B): secondary text, placeholders, and the status and brand
  // words take the first step that reaches it on the ground they are fitted on. An aim, not a bar: `min` stays 4.5:1, so
  // that is what a check holds and what a brand's own pick is measured by. An ink held to 3:1 (icons under
  // `iconContrast: '3:1'`) has no aim, and where no step reaches 6:1 the ink falls back to its bar.
  const SUPPORTING_AIM = 6;
  const aimOf = (min: number): number => (standardDark && min >= BODY_TEXT_FLOOR ? Math.max(min, SUPPORTING_AIM) : min);
  // ---- GENOME RUNGS PER INTERACTIVE STATE (#1281) ------------------------------------------------
  //
  // ONE rule, stated once, for every interactive state progression: fill, outline ink, and the
  // inverse-band twins of both. Each engaged state is `STATE_RUNGS` further along the palette than
  // the one before it — hover is that far from rest, pressed twice that far.
  //
  // TWO rather than one, decided in #1281 on the size of the genome rather than on any single
  // brand's numbers. The ramp is ~20 rungs 50 apart, so a one-rung state moved ref-legacy's primary
  // 550 → 600 → 650: a change a designer has to hunt for, and one that vanishes entirely on a brand
  // whose ramp is flatter through the mid range. At two rungs the same column reads 550 → 650 → 750.
  // Expressed as RUNGS, not as values: the whole point of a genome is that a brand re-derives the
  // colours and the *interval* is what the system promises, so a per-value table would be this rule
  // written down once per brand and wrong for the next one.
  //
  // WHY IT IS A CONSTANT AND NOT A LEVER, which is a real question and this is the answer today
  // rather than forever: no brand has asked to tune it, a lever costs a manifest entry, a studio
  // control and a documented contract, and the derivation has to be right before it is configurable.
  // Filed as the open question in the #1281 progress entry rather than pre-emptively built.
  //
  // THE FOUR SITES THIS REPLACES were four copies of `st === 'hover' ? 1 : 2`, and the file already
  // knew it: the inverse fill loop's own comment read "the step rule below is the page rule verbatim
  // (`fillStateCand`: hover/focused one step, pressed/selected two)". A rule that has to describe its
  // own duplicate is a rule with a drift hazard, and #576's `iBorder` note says the same thing about
  // a different pair — "two derivations of 'the same step' are two things that can drift". This is
  // production code sharing one derivation, NOT a gate sharing one with its subject: `test.ts` must
  // assert the rung delta from the emitted ramp positions and must never import this (`docs/34`).
  const stateRungs = interactiveStateRungs;
  // ---- LINK STATE PERCEPTIBILITY (#1486) ---------------------------------------------------------
  //
  // Interactive FILLS step a FIXED number of genome rungs (`STATE_RUNGS` above), because a fill sits
  // mid-ramp where every rung is a comfortable perceptual interval. A LINK does not: `linkBase` is
  // forced toward the ramp END (a saturated brand red must clear 4.5:1 AS TEXT, which pins it deep),
  // and the ramp COMPRESSES perceptually there — so a fixed 1-/2-rung link step can land two adjacent
  // rungs that look identical (the owner's QA: 950 → 900 → 850 indistinguishable). The floor is *slack*
  // at the extreme (~8–10:1), so the defect is step SIZE vs ramp compression, not the floor or direction.
  //
  // The fix targets a PERCEPTUAL interval instead of a rung count: each engaged link state must be at
  // least `LINK_STATE_DE` (CIEDE2000) from the state before it. `walk` counts the Nth step that clears
  // the floor AND clears this Δ (below), so near an extreme it consumes MORE rungs to reach a visible
  // change while a healthy ramp is unaffected in spirit (mid-ramp two rungs already exceed the Δ). The
  // metric is CIEDE2000 — the engine already owns it (`color.ts`) and it is the same measure the docs/34
  // gate uses to read the emitted colours back; a link state is text, so lightness dominates the ΔE here.
  //
  // TUNED CONSTANT, not a lever yet — the `STATE_RUNGS` precedent exactly: no brand has asked to tune
  // it, a lever costs a manifest entry + a studio control + a documented contract, and the derivation
  // has to be right before it is configurable. Calibrated by rendering the corpus (ref-legacy + a second brand):
  // 7.0 lands every corpus link on a clean two-rung engagement step (ΔE ≈ 7.5–9.5, i.e. ΔL* ≈ 9–11,
  // squarely the issue's ~ΔL* 8–12 target) and, on a synthetic ramp pinned at the 950 extreme, reflects
  // inward and still spreads the states perceptibly while every one clears its contrast floor.
  //
  // This is PRODUCTION code sharing `deltaE2000` with the gate, NOT a gate sharing a derivation with its
  // subject: `test.ts` reads the EMITTED colours and measures their ΔE against its OWN authored floor,
  // and must never import `LINK_STATE_DE` (docs/34).
  const LINK_STATE_DE = 7.0;
  // `d` overrides the walk direction — the page dir by default; the inverse-context text walks the OTHER
  // way (toward MORE contrast with the dark band, i.e. lighter in a light mode) so its ink comes forward.
  const walk = (palette: string, fromNum: number, steps: number, d: number = dir, guard?: { surf: RGB; min: number; seen?: RGB[] }, percept?: number): Cand => {
    const pal = palOf(palette);
    const ramp = ramps.get(pal)!;
    const near = (n: number) => ramp.reduce((a, b) => (Math.abs(b.num - n) < Math.abs(a.num - n) ? b : a));
    const lo = ramp.reduce((m, s) => Math.min(m, s.num), Infinity);
    const hi = ramp.reduce((m, s) => Math.max(m, s.num), -Infinity);
    // Distinctness (L-01): the forward walk is fromNum + dir*50*steps. When that
    // OVERSHOOTS the ramp end, `near` clamps it to the terminal step — so two
    // different step-counts (hover=1, pressed=2) collapse onto the SAME terminal
    // step and the interactive states become visually indistinguishable. Each
    // state's contrast is gated, but their mutual distinctness never was. On
    // overshoot, reflect and walk inward the other way, preserving the step-count
    // separation. Inward is toward mid-ramp, so it stays within the gamut the
    // ramp already vetted; the contract gate still guards each state's contrast.
    //
    // ---- FLOOR RE-VERIFICATION (#557) -------------------------------------------------------
    // `guard` (the state's own ground + min) makes each counted step a step that ACTUALLY clears
    // the floor, instead of trusting that stepping away from `rest` can only add contrast.
    //
    // That trust is what broke. Exact-anchor preservation (ramp.ts, invariant #2) writes the
    // pinned brand step at FULL chroma while its generated neighbours take the ramp curve's lower
    // chroma, and for hues where chroma RAISES relative luminance (green/cyan/orange) the anchor's
    // WCAG Y lands ABOVE its lighter neighbour's. The ramp is then non-monotonic in CONTRAST while
    // still monotonic in LIGHTNESS — so ramp.ts's M-02 monotonicity guard passes, because it checks
    // OKLCH `l`, which is the ordering the pickers need. Nothing checked the ordering the walk
    // needs. A `{ l: .55, c: .30, h: 180 }` primary steps light-mode hover from a gated 3.18:1 onto
    // 2.77:1 — under the floor `rest` was placed to clear, with every gate green.
    //
    // Counting QUALIFYING steps, rather than repairing a failed landing, is what makes this
    // compose with L-01 above. The tempting repair — keep walking until the floor clears — moves
    // hover onto the step pressed already occupies, buying the floor by collapsing exactly the
    // distinctness L-01 exists to defend. "The nth step that clears" keeps hover ≠ pressed AND
    // clears the floor, both by construction.
    //
    // The step arithmetic below is deliberately the SAME `fromNum ± 50·k` walk as the unguarded
    // path, not an index scan over `ramp`. Those two are not equivalent: the ramp's 25↔50 gap is
    // 25, not 50, so an index scan diverges from the shipped formula in 2 of the 80
    // from × steps × direction combos (both near step 25) and would have drifted the corpus for
    // reasons that have nothing to do with this bug. Same arithmetic ⇒ when every step qualifies,
    // the nth qualifying step IS the nth step, so a monotonic ramp is byte-identical and only the
    // non-monotonic region moves.
    // `seen` (#5792): the see-through status backgrounds the ink is also drawn on, each held to at most the body floor. On
    // a ramp that runs out (a yellow brand's link) the walk reflects toward the page, where the floor alone let it land.
    const clears = (r: RGB) => !guard || (contrast(r, guard.surf) >= guard.min && (guard.seen ?? []).every((g) => contrast(r, g) >= Math.min(guard.min, BODY_TEXT_FLOOR)));
    // ---- PERCEPTIBILITY QUALIFIER (#1486) ---------------------------------------------------------
    // `percept` (link states only) tightens "a qualifying step" from "clears the floor" to "clears the
    // floor AND is at least `percept` ΔE (CIEDE2000) from the PREVIOUS qualifying state". `prev` starts
    // at the origin (`default`) and advances to each step as it qualifies, so the Nth qualifying step is
    // guaranteed ≥ `percept` from the (N-1)th — an EVEN perceptual ladder, not a fixed rung count. Where
    // the ramp is healthy this is inert in spirit (the two rungs a link normally steps already exceed the
    // Δ); where it compresses near an extreme it consumes more rungs to reach a visible change. Without
    // `percept` the behaviour is byte-identical to before — the ΔE test short-circuits and `prev` is
    // never read — so every non-link fill/outline walk is unchanged.
    const clearsPercept = (a: RGB, b: RGB) => percept === undefined || deltaE2000(a, b) >= percept;
    const scan = (dd: number): Step | undefined => {
      let seen = 0;
      let prev = near(fromNum).rgb;                       // the previous qualifying state; origin = default
      for (let k = 1; ; k++) {
        const at = fromNum + dd * 50 * k;
        if (at < lo || at > hi) return undefined;         // ran out of ramp this way
        const s = near(at);
        if (!clears(s.rgb)) continue;                     // not a candidate; keep looking
        if (!clearsPercept(s.rgb, prev)) continue;        // clears the floor but not perceptibly distinct yet
        prev = s.rgb;                                     // this step qualifies — it becomes the new reference
        if (++seen === steps) return s;                   // the nth step that actually clears (floor + Δ)
      }
    };
    // Forward first (the affordance direction — the control comes forward as the user engages),
    // then reflect and walk inward, which is what the pre-#557 formula did on overshoot.
    // Last resort (neither direction can supply `steps` qualifying steps): the plain landing.
    // Keep it rather than invent a colour — `put` then reports the miss through the normal
    // contract channel, which is how an over-constrained brand is supposed to surface.
    //
    // For the PERCEPT case (links, #1486) the plain landing is `50·steps` RUNGS from origin, but the
    // found states are counted by PERCEPTUAL step, so a later state that hit the fallback can undershoot
    // an earlier one that walked further (near an extreme: `pressed` finds a floor-clearing step 4 rungs
    // out while `visited`'s fallback lands 3 rungs out — LIGHTER than pressed, reading out of order).
    // When the ramp genuinely cannot supply `steps` perceptual steps (a link base pinned near the
    // extreme under a high floor, e.g. HC), degrade to the DEEPEST floor-clearing step in the forward
    // direction instead: monotonic with the shallower states and as separated as the ramp allows. This
    // path is links-only (guarded on `percept`), so every fill/outline walk keeps the plain landing and
    // is byte-identical.
    const deepestClearing = ((): Step | undefined => {
      if (percept === undefined) return undefined;
      const beyond = ramp.filter((r) => (d > 0 ? r.num > fromNum : r.num < fromNum) && clears(r.rgb));
      return beyond.length ? beyond.reduce((a, b) => ((d > 0 ? b.num > a.num : b.num < a.num) ? b : a)) : undefined;
    })();
    const s = scan(d) ?? scan(-d) ?? deepestClearing ?? near(fromNum + d * 50 * steps);
    return cand(`${ns}.${pal}.${s.key}`, s.rgb);
  };
  // HOVER AND PRESSED GO THE SAME WAY (#5976, owner Q-R10.11 B). Each state's `walk` turns round on its own when the ramp
  // ends, so a near-black button got darker on hover and then much lighter when pressed. Where the two land on opposite
  // sides of rest, or on one color, both take the side that has room for both: away from the page first, then the other.
  // Where neither side has the full steps, they take the side with two distinct colors, however close. A pair already on
  // one side is returned as it was, so no other brand moves. Links space their three states themselves (#1486), and take the same rule in `linkLadder`.
  const statePair = (palette: string, fromNum: number, rungs: (st: string) => number, d: number, guard?: { surf: RGB; min: number; seen?: RGB[] }): { hover: Cand; pressed: Cand } => {
    const own = { hover: walk(palette, fromNum, rungs('hover'), d, guard), pressed: walk(palette, fromNum, rungs('pressed'), d, guard) };
    const pal = palOf(palette), ramp = must(ramps.get(pal), `palette '${pal}'`);
    const numOf = (c: Cand): number => must(ramp.find((x) => `${ns}.${pal}.${x.key}` === c.path), c.path).num;
    const [h, p] = [numOf(own.hover) - fromNum, numOf(own.pressed) - fromNum];
    if (h * p > 0 && h !== p) return own;
    const holds = (c: RGB): boolean => !guard || (contrast(c, guard.surf) >= guard.min && (guard.seen ?? []).every((g) => contrast(c, g) >= Math.min(guard.min, BODY_TEXT_FLOOR)));
    const side = (dd: number): Step[] => ramp.filter((x) => (x.num - fromNum) * dd > 0 && holds(x.rgb)).sort((a, b) => dd * (a.num - b.num));
    const at = (x: Step): Cand => cand(`${ns}.${pal}.${x.key}`, x.rgb);
    for (const dd of [d, -d]) {
      const [h, p] = (['hover', 'pressed'] as const).map((st) => side(dd).find((x) => x.num === fromNum + dd * 50 * rungs(st)));
      if (h && p) return { hover: at(h), pressed: at(p) };
    }
    for (const dd of [d, -d]) {
      const room = side(dd), last = room[room.length - 1];
      if (last && room.length >= 2) return { hover: at(room[Math.floor((room.length - 1) / 2)]!), pressed: at(last) };
    }
    return own;
  };
  // #557 × #331: guard a walk ONLY when its ORIGIN actually cleared the floor.
  //
  // The walk's promise was "a walked state inherits rest's verified floor", and #557 is that the
  // inheritance silently fails on a non-monotonic ramp. Where `rest` never had the floor in the
  // first place there is nothing to inherit, and guarding would not be preserving a contract — it
  // would be inventing one `rest` itself is exempt from. That case is real and deliberate: #331's
  // apply-but-warn means an AUTHORED anchor pin is applied verbatim and its miss REPORTED, so the
  // author sees their own pick. Guarding the states off a failing pin would walk hover/pressed
  // away to wherever the floor is met, burying the pin in exactly the states meant to show it —
  // re-introducing the substitution #331 removed, one level down.
  //
  // So an unmet origin keeps the plain step arithmetic and `put` reports the miss, which is both
  // honest and byte-identical to pre-#557. `min: 0` roles (the subtle neutral fill) degenerate to
  // the same thing for free.
  const guardFrom = (ratio: number, surf: RGB, min: number): { surf: RGB; min: number } | undefined =>
    ratio >= min ? { surf, min } : undefined;
  // DARK'S QUIET GRAY FILLS FOLLOW THE PAGE (#5792). The gray button and the disabled fill sit at 850 and 800 over a 950
  // or black page, and two and three steps past a lighter one, or on the 900 page the button would be the card's own color.
  // High contrast dark steps from its panel, not its black page. Light keeps its literals.
  const darkGray = (past: number): number => Math.min(950 - past, (cfg.baseNum ?? 1000) - past);
  // On a page the brand set at 800 or lighter the button stays at 850: two steps past it is gray enough that the pressed
  // label misses 4.5:1 (about 4.3 on an 800 page, 3.1 on a 700 one).
  const darkGrayButton = (cfg.baseNum ?? 1000) <= 800 ? 850 : darkGray(100);
  // The disabled fill is one step past the gray button at rest, so it is no state of that button (#6025, owner Q6025.1 A). On a page of
  // 800 or lighter, where the button is held at 850, that step would be the button pressed or the page, so it keeps the step after it.
  const neutralLow = (): Cand => pStep(r2p.neutral, cfg.family === 'light' ? 200 : darkGray((cfg.baseNum ?? 1000) <= 800 ? 200 : 150));
  const tintStep = cfg.tintNum ?? (cfg.family === 'light' ? 100 : 900);   // subtle semantic SURFACE tint (#5185 rule 2)
  const mutedStep = cfg.family === 'light' ? 450 : 350;      // muted semantic INK
  const quietOpacity = cfg.family === 'light' ? QUIET_STATUS_OPACITY_LIGHT : QUIET_STATUS_OPACITY;
  // The subtle tint SURFACE for a semantic role, resolved once. `foreground.<r>-subtle` paints it and
  // the semantic ink is gated against it (below), so the two must not be able to drift apart.
  const subtleTint = (r: Role): Cand => pStep(palOf(r2p[r]), tintStep);
  // In a standard dark mode, and in light on a tinted page (`lightWashPage`, #5976), the page's tint is see-through
  // instead (#5792, `QUIET_STATUS_OPACITY`): the solid fill this
  // mode ships, a brand's override of that fill included, since the token aliases the fill role. `undefined` where the
  // tint stays the solid step above.
  const quietFill = (r: Role): Cand | undefined => {
    if (cfg.kind !== 'standard' || (cfg.family === 'light' && !lightWashPage(cfg.baseNum)) || ovRgb.has(`foreground.${r}-subtle`)) return undefined;
    const ov = ovRefs[`foreground.${r}`], solid = paletteRole(r, floorRgb, fillFloorMin);
    return ov ? cand(`${ns}.${ov.palette}.${ov.step}`, ovRgb.get(`foreground.${r}`)!) : solid;
  };
  // Every color the page's tint shows as, for the inks that are placed on it: the solid step (or the brand's own), or the
  // wash over each ground it sits on.
  const subtleTintShown = (r: Role): RGB[] => {
    const fill = quietFill(r);
    if (!fill) return [asGround(`foreground.${r}-subtle`, subtleTint(r).rgb)];
    const a = emittedAlpha(quietOpacity / 100, theme.colorFormat);
    const card = asGround('foreground.primary', cfg.fg.primary.rgb);
    const raised = cfg.raised ? cfg.raised.rgb : raisedAs === 'white' ? WHITE : raisedAs === 'page' ? cfg.bg.primary.rgb : card;
    return [pageGroundRgb(), asGround('background.secondary', cfg.bg.secondary.rgb), card, asGround('foreground.raised', raised)].map((g) => painted(composite(g, fill.rgb, a)));
  };
  // The see-through ones alone, for the walked ink states' guard. Empty in every mode whose tints are solid.
  const quietSeen = SEMANTICS.flatMap((r) => (quietFill(r) ? subtleTintShown(r) : []));
  const withQuiet = <G extends { surf: RGB; min: number }>(g: G | undefined): (G & { seen?: RGB[] }) | undefined => (g && quietSeen.length ? { ...g, seen: quietSeen } : g);
  /**
   * A CONTEXT to derive content ink against (#892). The page and the inverse band differ in exactly
   * these seven things and in nothing else, which is the claim `buildContent` makes by taking one of
   * these instead of branching internally: if the inverse set ever needs a seventh, that is a real
   * divergence and belongs in the open rather than inside an `if`.
   */
  type Ground = {
    base: RGB; baseName: string;      // this context's own primary surface
    floor: RGB; floorName: string;    // its worst-case supported surface
    floorLabel: string;               // the ROLE the prose names for the floor — same in every mode (#1623)
    // The ground the SECONDARY ink is fitted on (owner Q-TXT1 A): the floor above, unless the brand's
    // `secondaryTextGround` is 'page', which fits it on the page's own primary surface instead (light and dark
    // only, owner Q3212.3 B). Only the page context reads the setting; the inverse band always fits on its floor.
    secondary: { rgb: RGB; name: string; label: string };
    dir: number;                      // which way a stronger neutral steps here
    tint: (r: Role) => RGB[];         // the subtle tint a status ink is ALSO gated against, every color it shows as
    tintRole: (r: Role) => string;    // that tint's role name, the ink's second contracted pair (#5185)
    mutedStep: number;                // the muted-ink palette step
    page: boolean;                    // the `on-*` pairs exist only on the page — see the call site
  };
  // Bold semantic ink, gated against BOTH grounds it is placed on, here against an arbitrary ground (#892). `buildContent` runs twice — once for the page
  // and once for the inverse band — and the SECOND ground is the whole reason this is parameterised
  // rather than duplicated: a status ink is gated against the floor AND against its own tint, so an
  // inverse ink derived by a hand-written near-copy would quietly gate on one ground while its page
  // sibling gates on two.
  //
  // STATUS TEXT (#5185, owner 2026-12-08) is the LOWEST step that clears both grounds — the quietest one
  // nearest the page — rather than its anchor whenever the anchor clears. Text only (`lowest`): `brand` keeps
  // its anchor, because its ink is the brand colour itself where that clears, and status ICONS keep theirs,
  // because at the 3:1 icon bar the lowest clearing step is the muted icon's own step (aurora: 450 for both),
  // which erases the bold/muted distinction and drops the icon under 3:1 on `background.tertiary`.
  //
  // THE TINT IS THE ONE THE BRAND SHIPS (#979): a `foreground.<r>-subtle` override is an input, so it is the
  // second ground here, through each ground's `tint`, exactly as `on-<r>` reads `foreground.<r>`. Under "lowest step that
  // clears" the tint decides the value: Prism3 light ships its tints at 050, and its status text is 550 there,
  // not the 600 the derived 100 tint would ask for (#5193 B1).
  const semanticInkOn = (r: Role, min: number, g: Ground, lowest = false): RatedNum => {
    const tintRgbs = g.tint(r);
    const pick = (floorMin: number): RatedNum => (lowest && r !== 'brand'
      ? lowestClearing(r2p[r], theme.roleAnchorStep[r], g.floor, floorMin, g.dir, tintRgbs, min)
      : chromatic(r2p[r], theme.roleAnchorStep[r], g.floor, floorMin, false, tintRgbs, [], min));
    // The aim is for the floor; the tint keeps the bar. A ramp with no step that reaches it keeps the plain pick.
    const aim = g.page ? aimOf(min) : min;
    const aimed = pick(aim);
    const ink = aimed.ratio >= aim ? aimed : pick(min);
    // A see-through background (more than one color seen) can lift the ink onto the muted ink's own step, which would make the
    // two the same color. It then takes the next step that clears (#5792), in every brand: turning the muted inks on
    // (`statusSubtleInks`) adds them and moves nothing else.
    const own = tintRgbs.length > 1 && ink.num === g.mutedStep
      ? chromatic(r2p[r], ink.num, g.floor, min, false, tintRgbs, [ink.rgb]) : ink;
    return r === 'danger' ? dangerInk(own, g.floor, min, tintRgbs, min, undefined, g.dir) : own;
  };

  // Disabled-state contrast (theme-level). BOTH branches gate now: 'full' promises AA text at a
  // fixed 4.5:1, 'reduced' clears the dialable `disabledMin` (3–4.5). The old ungated
  // 'conventional' path — `pickClosest(..., 2)` with `min: 0` — is gone: this system no longer
  // uses the WCAG 1.4.3/1.4.11 inactive-component exemption, so there is no un-contracted disabled
  // ink. (That path also made the two strategies indistinguishable at the bottom of the old 2–4.5
  // dial, while still labeling the result "accessible".) HC escalates BOTH branches to >=4.5 —
  // previously only the gated one escalated, so 'conventional' shipped ~2:1 disabled text even in
  // a high-contrast mode.
  const disabledFloor = theme.disabledStrategy === 'full' ? 4.5 : theme.disabledMin;
  const disabledTarget = hc ? Math.max(disabledFloor, 4.5) : disabledFloor;
  const disabledText = (): { r: Rated; against: string; min: number } =>
    ({ r: pickMinPass(textCands, ctlFloorRgb(), disabledTarget), against: ctlFloorName(), min: disabledTarget });
  // The label/ink on a DISABLED fill (disabled.fill, a muted neutral). A dedicated
  // pair — Carbon's `text-on-color-disabled` — resolved against the disabled FILL (not
  // the page), so it stays muted-but-legible on it rather than landing at the wrong
  // contrast like `disabled.text`. Feeds the cross-cutting `disabled.on-fill`.
  const onDisabled = (): { r: Rated; against: string; min: number } =>
    ({ r: pickMinPass(textCands, asGround('disabled.fill', neutralLow().rgb), disabledTarget), against: 'disabled.fill', min: disabledTarget });

  // -------------------------------------------------------------- backgrounds
  // The canvas: thin, page-level, tonal in both modes. `inverse.background.*` is the
  // opposite-polarity ladder (a dark band on a light page). In HC every tier == the base.
  putSurf('background.primary', cfg.bg.primary, 'Page surface — the base page, behind everything placed on it');
  putSurf('background.secondary', cfg.bg.secondary, 'Page surface, second tier — a band one step off the base (equal to the base in high-contrast modes)');
  putSurf('background.tertiary', cfg.bg.tertiary, 'Page surface, third tier');
  putSurf('inverse.background.primary', cfg.bgInverse.primary, 'Inverse page surface — the opposite-polarity band (dark on a light page, light on a dark page)');
  putSurf('inverse.background.secondary', cfg.bgInverse.secondary, 'Inverse page surface, second tier');
  // The inverse floor as DERIVATION should see it — the override when there is one (#979). Bound
  // once so its five consumers below cannot drift apart on whether they honour it.
  const invFloorRgb = asGround('inverse.background.secondary', cfg.bgInverse.secondary.rgb);
  putSurf('inverse.background.tertiary', cfg.bgInverse.tertiary, 'Inverse page surface, third tier');
  // scrim — semi-transparent backdrop behind modals/drawers (alpha; heavier in dark).
  // Its step follows the `scrimStrength` lever (#3050); `scrimStep` holds the table. The steps are chosen, not
  // derived (#1043, owner B): their provenance is declared at `SCRIM_STEPS`.
  const scrimAt = scrimStep(cfg.family, hc, theme.scrimStrength);
  put('scrim.default', { path: `${ns}.black-alpha.${scrimAt}`, rgb: BLACK, ratio: 1 },
    `Scrim — black backdrop behind modals and drawers; opacity ${scrimAt}%`, 'self', 0);
  // Record the alpha, exactly as the overlay washes below do. `hex` is the opaque BASE (black); the
  // translucency lives only here, so a role view without it reports the scrim as solid black — which
  // is what every consumer of `resolveAllModes` painted. The DTCG emit was always right (it aliases
  // `black-alpha.<step>`, and the alpha is on the primitive), so no artifact ever drifted; the bug
  // could only surface where a UI rendered the RESOLVED role, and until now nothing rendered scrim.
  roleAt('scrim.default').alpha = scrimAt / 100;

  /*
   * GLASS (#2869, Q464 A; values Q2869.3 A) — the translucent fill behind a background blur, for text set over
   * the bottom of a photograph. It pairs with the `glass` Effect Style, whose blur radius binds `blur.glass`.
   *
   * THE ALPHA LIVES IN THE VALUE, because Figma forces a variable-bound color paint to opacity 1: a bound
   * paint plus a paint or layer opacity renders opaque on every instance (#2869, the 10/21 evidence). So this
   * aliases a `white-alpha` / `black-alpha` step, the way `scrim.default` does, and is never "a surface at N%".
   *
   * MODE-VARYING, and that is what separates it from `veil`. The veil is a wash chosen per image and holds
   * still across modes; glass is a SURFACE that follows the page polarity, so `text.primary` reads on it in
   * every mode: white on the light family, black on the dark. 70% is the nearest emitted step to the source
   * comp's 69%; high contrast raises it to 90% so less of the photograph shows through behind text.
   */
  const glassStep = hc ? 90 : 70;
  const glassBase = cfg.family === 'light' ? 'white' : 'black';
  put('glass.surface', { path: `${ns}.${glassBase}-alpha.${glassStep}`, rgb: cfg.family === 'light' ? WHITE : BLACK, ratio: 1 },
    `Glass — the translucent ${glassBase} fill behind the glass background blur; opacity ${glassStep}%`, 'self', 0);
  roleAt('glass.surface').alpha = glassStep / 100;

  /**
   * MEDIA VEIL (#1030) — the wash a designer puts over a photograph so text on top stays legible.
   *
   * ── IT IS NOT THE SCRIM ABOVE, AND THAT IS THE THING TO READ TWICE ──────────────────────────────
   *
   * The two look alike and behave oppositely, so unifying them is the most likely future edit here and
   * the one to refuse:
   *
   *   `scrim.default`        ONE role, dark only, MODE-VARYING (40/60/60/70). Not designer-selectable
   *                          — a modal opening picks it, and which modal it is does not change it.
   *   `veil.<polarity>.<rung>`  SIX roles, both polarities, APPEARANCE-INVARIANT. The designer picks
   *                          one per image, because what decides it is the photograph.
   *
   * They are also deliberately NOT siblings under one group. Side by side in a picker,
   * `scrim.default` and `scrim.dark.medium` would differ in mode behaviour and in whether a designer may
   * touch them, with nothing but folklore saying which is which — membership-by-location, the defect
   * `payload-manifest.json` exists to remove one tier down.
   *
   * ── INVARIANT AS A CONSEQUENCE, NOT AN ASSERTION ────────────────────────────────────────────────
   *
   * Every other colour family here varies by mode, so this one is the unusual case and worth stating
   * why: the derivation's ground is the WORST PIXEL of an unknown image — sRGB white under a dark veil,
   * sRGB black under a light one. That is a constant, not a theme surface. No theme input reaches the
   * derivation, so no mode can move the result. `lint-overlay-completeness.ts` arm B holds it: a veil
   * leaf reaching any mode's overlay means something gave it variance it must not have.
   *
   * BOTH POLARITIES ARE LIVE IN EVERY MODE for the same reason. A photograph has no polarity the theme
   * can read, so a dark image needs a light veil in dark mode exactly as often as in light mode.
   *
   * ── DERIVED, NOT INHERITED ──────────────────────────────────────────────────────────────────────
   *
   * Prism2 ships 40/60/80 per polarity. Measured against the worst pixel, its weakest dark step buys
   * 2.85:1 — below even the 3:1 large-text floor — so inheriting that ladder would ship a token whose
   * whole purpose is buying contrast for text and which buys none for any text. Each rung is instead
   * the LEAST emitted alpha step clearing a WCAG floor, which is also why the same rung is a different
   * alpha per polarity: sRGB gamma lets a white wash lift a black pixel faster than a black wash drops
   * a white one (light 40/50/60 against dark 50/60/70).
   *
   * ── THE FLOOR IS A DEFAULT-PICKER, NOT A USER-FACING PROMISE (#1317) ─────────────────────────────
   *
   * The rungs are named for their INTENSITY — `subtle` / `medium` / `strong`, weakest wash to darkest —
   * and NOT for a contrast floor. The three WCAG floors in `VEIL_RUNGS` (3 / 4.5 / 7) still choose which
   * alpha step each rung derives to, so the emitted values are byte-identical to when the rungs carried
   * the floor names `large` / `body` / `enhanced`; what changed is what the NAME claims.
   *
   * The earlier version of this note argued the rungs should "name the CONTRACT rather than the
   * magnitude" — that `body` meant "whatever alpha clears 4.5:1". The owner reversed it, and the reason
   * is that the contract was one the engine cannot keep. The floor is measured against the worst pixel
   * of an UNKNOWN image; a real photograph's combined contrast under the wash depends on the specific
   * image, so a name that says "clears 4.5:1" over-claims a guarantee that holds only for the pathological
   * worst case and not for the photo the designer actually has. Naming the rung `medium` says the true
   * thing — this is a mid-strength wash — and leaves the contrast judgment where it belongs, with the
   * designer and their image. The asymmetry between the polarities (a light rung lands a step lower than
   * its dark twin) reads as what it is, the derivation responding to sRGB gamma, rather than as an
   * inconsistency a floor-name has to explain away.
   *
   * ── WHY THESE ROLES RECORD NO RATIO ─────────────────────────────────────────────────────────────
   *
   * `against: 'self'`, `min: 0` — the `putSurf` posture, and the scrim's. The ground is a photograph,
   * and the role vocabulary has no name for that, so a `ratio` here would be a number measured against
   * `self`, which describes nothing. The intensity ladder lives in the `$description`, and `test.ts`
   * re-derives every one of these six alphas from the WCAG floors to hold the values steady across the
   * rename.
   */
  // The emitted alpha ramp (`palette.{black,white}-alpha.*`, built in `tree.ts`). Restated rather than
  // imported because importing it would be a cycle; a step that drifts out of the ramp is caught as a
  // dangling alias by the per-brand Figma emission arm in `test.ts`, by name.
  const VEIL_STEPS = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90];
  for (const [polarity, wash] of [['dark', BLACK], ['light', WHITE]] as const) {
    // The worst pixel and the ink are the SAME extreme, and not coincidentally: the pixel that hurts
    // is the one pulling the composite toward the ink. A dark veil's worst case is white on white.
    const extreme = polarity === 'dark' ? WHITE : BLACK;
    const base = polarity === 'dark' ? 'black' : 'white';
    for (const [rung, floor] of VEIL_RUNGS) {
      // At the alpha that ships (#3698 finding 7a), as the overlay and wash paths do: the hex dialect writes 26/255
      // for 10%, so a step chosen at the nominal alpha could clear a floor the emitted wash does not.
      const step = VEIL_STEPS.find((s) => contrast(extreme, composite(extreme, wash, emittedAlpha(s / 100, theme.colorFormat))) >= floor);
      if (step === undefined)
        throw new Error(`veil.${polarity}.${rung}: no emitted alpha step clears ${floor}:1 over the worst-case pixel`);
      put(`veil.${polarity}.${rung}`,
        { path: `${ns}.${base}-alpha.${step}`, rgb: wash, ratio: 1 },
        `Media veil, ${polarity} — a ${rung} ${base} wash (${step}%) over an image, to lift `
        + `${base === 'black' ? 'light' : 'dark'} text off it. Verify contrast against your own photo. `
        + `Identical in every mode; the mode-varying modal backdrop is scrim.default`,
        'self', 0);
      roleAt(`veil.${polarity}.${rung}`).alpha = step / 100;
    }
    /*
     * THE CLEAR END (#1318) — what a DIRECTIONAL veil fades to. The `veil` component's gradient members run
     * from the chosen rung at the named edge to this at the opposite edge, two stops, linear.
     *
     * CLEAR IN THE POLARITY'S OWN HUE, and that is the whole reason these are two roles and not one
     * `transparent`. Figma interpolates a gradient's stops UNPREMULTIPLIED, so a white wash fading to clear
     * BLACK passes through translucent gray on the way — a light veil that darkens the photo in its middle.
     * Fading to clear WHITE keeps every intermediate stop white. The dark end has no such problem with the
     * existing no-paint primitive, because it is 0% black already.
     *
     * THE PRIMITIVES, and the asymmetry is deliberate. `veil.dark.clear` aliases `palette.transparent` —
     * alpha 0 over BLACK, exactly this role's hue, so a second 0%-black primitive would be a duplicate.
     * `veil.light.clear` aliases `palette.white-alpha.0`, the one primitive this adds (`tree.ts`), because no
     * existing leaf is 0% white. Appearance-invariant like the rungs above, for the same reason, and fill-only
     * like them (`emit-figma-color.ts` scopes the `veil` family as a whole).
     */
    put(`veil.${polarity}.clear`,
      { path: polarity === 'dark' ? `${ns}.transparent` : `${ns}.white-alpha.0`, rgb: wash, ratio: 1 },
      `Media veil, ${polarity} — the clear end (0% ${base}) a directional ${polarity} veil fades to. `
      + (polarity === 'light' ? 'Clear white, not clear black, so the fade stays white instead of passing through gray. ' : '')
      + `Identical in every mode`,
      'self', 0);
    roleAt(`veil.${polarity}.clear`).alpha = 0;
  }

  // -------------------------------------------------------------- foregrounds
  // Surfaces & fills placed on the canvas. Neutral tonal ladder + bold semantic
  // fills + `-subtle` tints + the stateful `danger` fill; the inverse ladder is
  // `inverse.foreground.*`. (`action` is top-level, below.) `foreground.primary`
  // sits on `background.primary`.
  putSurf('foreground.primary', cfg.fg.primary, 'Default surface placed on the page — a card');
  putSurf('foreground.secondary', cfg.fg.secondary, 'A second surface — a panel / nested container');
  putSurf('foreground.tertiary', cfg.fg.tertiary, 'A third surface step');
  // #3049 — the panel over the scrim; `raisedChoice` holds the rule. It has no inverse twin: a dialog renders in
  // the top layer, never inside an inverse band.
  putSurf('foreground.raised', raisedAs === 'page' ? cfg.bg.primary : raisedAs === 'white' ? cand(`${ns}.white`, WHITE) : cfg.raised ?? cfg.fg.primary,
    cfg.raised ? `Raised surface — the panel a dialog, menu or popover draws. ${cfg.kind === 'hc' ? 'In high contrast dark it is a gray lighter than the black page and cards' : 'On a black dark page it is one step lighter than the card'}, so it has an edge`
      : `Raised surface — the panel of a dialog, sheet, popover or menu. White unless the brand sets it to the card surface (foreground.primary) or to the page; in dark it is ${liftsInDark(theme) ? 'one step lighter than the card surface' : 'always the card surface'}`);
  // THE SELECTED FILL (#5483, owner 1 A, 2026-12-23): a selected segment's pill, over a track in `foreground.secondary`. In
  // light the card is a step lighter than the track; in dark the card is darker, so the pill takes the step past the track
  // and reads as raised there too. High contrast has one surface color, so the pill is the card there.
  const selectedAs = selectedFillFrom(cfg.family, cfg.kind === 'hc');
  putSurf('foreground.selected', { path: roleAt(selectedAs).path, rgb: rgbByRole.get(selectedAs)! }, 'Selected fill — the selected option on a recessed track, one step lighter than the track in light and dark');
  putSurf('inverse.foreground.primary', cfg.fgInverse.primary, 'Inverse / bold surface — the opposite-polarity fill (dark on a light page, light on a dark page)');
  putSurf('inverse.foreground.secondary', cfg.fgInverse.secondary, 'Inverse surface, second tier');
  // THE BOLD NEUTRAL FILL (#1745). Badge paints its bold neutral member with this surface under
  // `inverse.text.primary`, because no page-polarity neutral separates from the page in the high-contrast
  // modes. So it is contracted as a bold fill as well as a surface: against the page at the mode's
  // non-text bar (the bar `border.<tone>` uses, 3:1 and 4.5:1 in HC), and — its second pair — under its
  // label at `onMin`, the bar every `text.on-<tone>` clears on its own bold fill. The value is the inverse
  // ladder's third step, unchanged: the ladder is DECLARED (`surfaces.<mode>.inverseBase`), so a band too
  // close to the page is the author's choice, and the contrast sweep below names the shortfall rather than
  // moving the band.
  put('inverse.foreground.tertiary', rated(cfg.fgInverse.tertiary, baseRgb), 'Inverse surface, third tier', 'background.primary', cfg.nonTextMin);
  roleAt('inverse.foreground.tertiary').alsoAgainst = { against: 'inverse.text.primary', min: onMin };
  // bold semantic fills (filled badge / banner / button at rest) — static.
  const fills: Partial<Record<Role, RatedNum>> = {};
  for (const r of ['brand', 'success', 'warning', 'info'] as const) {
    const f = paletteRole(r, floorRgb, fillFloorMin);
    fills[r] = f;
    put(`foreground.${r}`, f, `Bold ${r} fill — clears ${fillFloorMin}:1 on ${cfg.floorLabel}`, cfg.floorName, fillFloorMin);
  }
  // subtle semantic tint SURFACES (light banner/badge fills) — pair with text.{r}.
  for (const r of SEMANTICS) {
    const key = `foreground.${r}-subtle`, fill = quietFill(r);
    if (!fill) { putSurf(key, subtleTint(r), `Subtle ${r} tint surface — banners, badges, selected rows`); continue; }
    putSurf(key, fill, `Subtle ${r} tint surface — the solid ${r} fill at opacity.${quietOpacity}, see-through, for banners, badges and selected rows`);
    Object.assign(roleAt(key), { alpha: quietOpacity / 100, tint: { fill: `foreground.${r}`, opacity: quietOpacity } });
    // What it looks like on the page, never the opaque fill: this map holds colors as seen.
    rgbByRole.set(key, subtleTintShown(r)[0]!);
  }
  // The same five for a banner or badge sitting on a dark hero / inverse band (#892).
  //
  // A PREREQUISITE, NOT A CONVENIENCE, and the reason is the load-bearing half of #892's
  // "generated, not authored" argument. `semanticInkOn` gates each status ink against TWO grounds —
  // the floor AND its own tint — because the alert/banner pattern puts the ink on the tint rather
  // than on the page (see its call site in `buildContent`). So the inverse form of `text.danger` is
  // "the same rule against a different ground" only if the inverse tint EXISTS to be the second
  // ground. Without these five, the inverse status inks would gate on one ground while the page ones
  // gate on two — a weaker rule shipping under a description claiming the stronger one, which is the
  // class #891 spent its whole diff retiring.
  //
  // The polarity flips, for the same reason the overlay wash does: `tintStep` is a LIGHT palette step
  // on a light page (100) and a dark one on a dark page (900), so the inverse band takes the opposite
  // end. A light tint is the readable one on a near-black hero.
  //
  // `inverse.foreground` is already a group (`primary`/`secondary`/`tertiary`), so these are plain
  // additions — no leaf-to-group promotion, unlike `border.inverse` in #891.
  // The five bold semantic fills for the inverse band (#892 step 5) — a solid danger badge inside a
  // dark hero. Gated against the INVERSE floor rather than the page floor, which is the whole reason
  // they cannot be the page fills reused: `paletteRole` picks the step that clears the bar on the
  // ground it is given, and the two grounds are at opposite ends of the ramp.
  for (const r of SEMANTICS)
    put(`inverse.foreground.${r}`, paletteRole(r, invFloorRgb, fillFloorMin), `Bold ${r} fill on an inverse surface — clears ${fillFloorMin}:1 on inverse.background.secondary`, 'inverse.background.secondary', fillFloorMin);
  const invTintStep = cfg.family === 'light' ? 900 : 100;
  const subtleTintInverse = (r: Role): Cand => pStep(palOf(r2p[r]), invTintStep);
  for (const r of SEMANTICS)
    putSurf(`inverse.foreground.${r}-subtle`, subtleTintInverse(r), `Subtle ${r} tint surface on an inverse surface — banners, badges and selected rows on the inverse band`);
  // danger — a bold semantic fill like the others (kept out of the loop above only to
  // preserve its position + set fills.danger for the on-danger ink pairing). Its stateful /
  // interactive expression now lives in `interactive.destructive.*` (docs/20), so the fill
  // itself is static — there is no per-state danger fill.
  const dangerRest = paletteRole('danger', floorRgb, fillFloorMin);
  fills.danger = dangerRest;
  put('foreground.danger', dangerRest, `Bold danger fill — clears ${fillFloorMin}:1 on ${cfg.floorLabel}`, cfg.floorName, fillFloorMin);
  // Interactive fill states walk the palette (rest → hover/focused → pressed/selected), by the rung
  // rule below.
  // `fillMin` is the floor the walked step is guarded against (#557) — the SAME floor `put` then
  // measures it by, so the walk can no longer land a state under its own declared contract.
  const fillStateCand = (rest: RatedNum, palette: string, st: typeof FILL_STATES[number], fillMin: number): Cand => {
    // Measure the origin here rather than trusting `rest.ratio` — an `exact` pin carries the ratio
    // it was picked with, and this must be the contrast against the ground `put` will use.
    const g = guardFrom(contrast(rest.rgb, ctlFloorRgb()), ctlFloorRgb(), fillMin);
    // FOCUSED AND SELECTED RIDE REST (#1626 / #1763, owner, 2026-09-29: "rest fill + deeper inverse ink").
    // They used to walk like hover/pressed, and in `dark` that walk goes LIGHTER under a near-white label:
    // the on-fill measured 2.32–2.62:1 on `fill.selected` (the switch's on thumb, the checkbox's checked
    // mark) and 3.21–3.67:1 on `fill.focused`. No re-step fixes it — the steps that clear the fill's floor
    // AND keep that label at 4.5:1 are the rest step alone in most brands — so the persistent states take
    // the rest step itself, in every mode. `on-fill` is gated against that step, so the label clears there
    // by construction. Hover and pressed still walk, in dark by `darkFillStates`, and carry the label floor too (#5792,
    // Q5792.9 B). The focus ring, not a fill shift, marks focus. The role NAMES stay.
    return st === 'hover' || st === 'pressed' ? statePair(palette, rest.num, stateRungs, dir, g)[st] : rest;
  };

  // The action palette's rest colour — the source for interactive.primary, the focus ring,
  // and link states. (The legacy top-level `action.*` fill is retired: components bind
  // `interactive.primary.*`, docs/20 §16.) `actionAnchorStep` overrides the resolved anchor
  // (docs/20 §3) — anchor the action rest at an explicit palette step; unset keeps today's pick.
  // THE PAGE FILL CLEARS THE DARKEST TIER TOO (#1773, owner, 2026-09-29 — the #1352 pattern). A page
  // interactive fill is gated at `fillFloorMin` against the floor (`background.secondary`), and since #1626
  // `fill.focused` / `fill.selected` ARE the rest step, so the radio's checked dot, the checkbox's checked box
  // and the switch's on track read the rest fill. On a `background.tertiary` card in `dark` that measured
  // 2.71–2.86:1 (ref-legacy, harbor, ref-standard, prism3) — under SC 1.4.11. So every page `fill.rest` pick must ALSO
  // clear the same bar against `background.tertiary`: `pickBrand`'s `alsoClear`, the nearest step to the
  // anchor that clears both. The recorded `against` stays the floor; `test.ts` measures the tertiary arm.
  // An authored pin stays `exact` (#331) and is applied verbatim. Its floor miss is the role's own
  // `ratio`, and its TIERED miss is the tier check at the end of `resolveMode` (review of #1773): the pin
  // skips `alsoClear`, so without that check a pin that clears the floor but not the tertiary tier ships
  // silently. `tierGated` records each family whose rest came through here, so the check covers exactly
  // the fills this gate governs.
  const fillTierRgb = asGround('background.tertiary', cfg.bg.tertiary.rgb);
  const tierGated: string[] = [];
  const restFill = (name: string, palette: string, anchor: number, exact: boolean): RatedNum => {
    // Under a 'page' interactive ground the fill clears the page alone: the tertiary arm (#1773) guards a control
    // placed on the tertiary tier, which the brand has excluded.
    if (!pageControls) tierGated.push(name);
    const pick = chromatic(palette, anchor, ctlFloorRgb(), fillFloorMin, exact, pageControls ? [] : [fillTierRgb]);
    return exact ? pick : whiteLabelStep(pick);
  };
  // Authored pin → `exact` (#331): applied as picked, floor miss reported not corrected.
  const actionRest = paAnchor !== undefined
    ? restFill('primary', r2p.action, paAnchor, true)
    : restFill('primary', r2p.action, actionStep, false);

  // THE FOCUS RING, DERIVED AGAINST ITS OWN GROUND (#1336). The keyboard-focus ring is the action
  // colour, but unlike a fill it is DRAWN on a ground whose lightness flips per mode (the page in the
  // default set, the inverse band in the inverse set), and it has to COME FORWARD on THAT ground — a
  // focus indicator that merely scrapes the 3:1 floor is not doing its job. `focusRing` resolves the
  // action ramp against the ACTUAL ground at the ACTION bar (`actionMin`: 4.5), anchored on the brand's
  // action step: `chromatic`/`pickBrand` keeps that anchor where it clears the bar (so a light-mode page
  // ring stays the brand action colour, unchanged) and otherwise takes the nearest step that does —
  // which on a DARK ground is a LIGHTER step and on a LIGHT ground a DARKER one, because those are the
  // steps that clear a raised bar there. So the ring adapts by construction: light on a dark ground, dark
  // on a light ground, on either the page or the inverse band. The bar is `actionMin`, not `nonTextMin`
  // (3:1): the old inverse ring already resolved through `chromatic` against the band but at that low bar
  // the authored anchor cleared in EVERY mode, so it stayed frozen to one brand step across grounds of
  // opposite lightness — the audited symptom (2026-09-08 host-truth audit). `actionMin` is high enough
  // that the anchor cannot satisfy it on the wrong-lightness ground, which is what makes the ring move.
  // The pick is NOT applied `exact` (#331/#573): an authored pin states the brand action colour on the
  // page and cannot answer a ground of the opposite lightness. The declared contract stays `nonTextMin`
  // at the `put` sites (the pick exceeds it), and the reported `ratio` is measured against the ground the
  // role's `against` names, so `lint-ratio-truth` verifies each ring on the surface it is painted on.
  const focusAnchor = hueless ? 500 : paAnchor ?? theme.roleAnchorStep.action;
  // #4604 DECISION A (owner, 2026-11-26): A RING THAT WOULD READ AS DESTRUCTIVE TAKES ANOTHER HUE. Where the action
  // color sits within `FOCUS_HUE_GAP` of the destructive one (`focusRingTooClose`, a red primary beside a red
  // destructive), an action-colored ring on the safe Cancel under a red Delete reads as a second warning. The ring then
  // takes the first palette in `focusRingPalette`'s order that clears the gap, at the same anchor and the same bar,
  // so only its hue moves. Measured on the two anchors in this mode's palettes, so a `modePalettes` swap is honored.
  const ringPalette = focusRingPalette(
    { action: hueless ? r2p.info : r2p.action, danger: r2p.danger, info: r2p.info, neutral: r2p.neutral },
    (pal) => rgbToOklch(pStep(pal, pal === r2p.danger ? theme.destructiveAnchorStep ?? theme.roleAnchorStep.danger : focusAnchor).rgb),
  );
  const focusRing = (ground: RGB, keep: RGB[] = []): Rated => chromatic(ringPalette, focusAnchor, ground, cfg.actionMin, false, keep, [], cfg.nonTextMin);
  // #4604 review S1: A MOVED RING NEVER TAKES A RESTING BORDER'S COLOR. Moved onto the info palette, the ring at the
  // action anchor can land on the very step `border.info` takes (500, where info 500 clears the bar), and then focus
  // reads as an info boundary, against the `border.tertiary` promise that "the ring has its own hue so focus reads apart
  // from every resting border". So a moved ring avoids every resting border on its own palette: each non-field status
  // border is picked here exactly as the semantic loop below picks it (the field status borders avoid the ring
  // themselves, #1782), and so are the neutral edge ladder and any border already put. `keep` holds extra grounds it
  // must still clear at the non-text floor. An unmoved ring never comes through here, so it stays byte for byte.
  const movedRing = (ground: RGB, keep: RGB[] = []): Rated => {
    const resting = [
      // Every non-field status border in the mode, page and inverse, as each is derived below: the page's where rule 4 puts
      // it (#5185, #5212: the lowest step clearing the floor and the page; `brand` on its 500 anchor), the inverse band's on its 500 anchor. Both
      // grounds for either ring, because "a moved ring equals no resting border in its mode" (#4604) spans the band too.
      ...SEMANTICS.filter((r) => !FIELD_STATUS_BORDERS.includes(r) && r2p[r] === ringPalette).flatMap((r) => [
        r === 'brand' ? chromatic(r2p[r], 500, baseRgb, cfg.nonTextMin).rgb
          : chromatic(r2p[r], lowestStep(r2p[r], floorRgb, cfg.nonTextMin, dir, [baseRgb]) ?? 500, floorRgb, cfg.nonTextMin, false, [baseRgb]).rgb,
        chromatic(r2p[r], 500, invRgb, cfg.nonTextMin).rgb,
      ]),
      ...[...rgbByRole].filter(([k]) => /(^|\.)border\./.test(k) && !k.endsWith('.focus')).map(([, c]) => c),
    ];
    return rated(chromatic(ringPalette, focusAnchor, ground, cfg.actionMin, false, keep, resting, cfg.nonTextMin), ground);
  };

  // ------------------------------------------------------- interactive family
  // The coherent, generated, contrast-gated interactive colour family (docs/20) — the ONE
  // home for every interactive element's colour: `interactive.<color>.<slot>`. Colours:
  // primary (the action palette) · neutral · destructive; any number of extra columns are opt-in
  // via `interactivePalettes` (docs/20 §3). Slots: fill (+ its rest/hover/pressed/focused/selected states),
  // on-fill (ink), text (outline/text ink), border. Disabled is NOT per-colour here — it is
  // the cross-cutting disabled.* family below. This is what components bind (docs/20 §16.3).
  // THE EXACT BRAND COLOR (#5976, owner Q-P4.1 A, .5 A, .6 A). In a light mode a fill has to stand 3:1 off the page, so a
  // bright color is walked down its ramp. With `exactBrandColor` on, the fill is the color as entered, under a dark label, and
  // the step it would have taken becomes its edge, which holds the 3:1. It acts only where the walk moved the color, so a color
  // that already clears, a step the brand pinned or set itself, and every other mode are as they are without it. Hover and pressed are one and two steps darker; where
  // that would take the label under its bar they both step lighter, so the two never go opposite ways. The selected controls
  // keep the walked step, with a mark color of their own, because the button's label is no longer their white.
  /** A fill whose EDGE holds the page contrast, over the one `iFill` just wrote: that fill becomes the edge, and stays the
   *  selected controls' own. */
  const edgedFill = (name: string, palette: string, [rest, hover, pressed]: [Step, Step, Step], what: string): void => {
    const at = `interactive.${name}`;
    const copy = (to: string, from: string, description: string): void => {
      roles[`${at}.${to}`] = { ...roleAt(`${at}.${from}`), description };
      rgbByRole.set(`${at}.${to}`, rgbByRole.get(`${at}.${from}`)!);
    };
    copy('fill-edge', 'fill.rest', `Edge of the ${name} interactive fill, where the fill keeps ${what} — clears ${fillFloorMin}:1 on ${ctlFloorLabel()}`);
    keepSelected(name, copy);
    roleAt(`${at}.on-selected-fill`).against = `${at}.fill.selected`;
    for (const [st, s] of [['rest', rest], ['hover', hover], ['pressed', pressed], ['focused', rest]] as const) {
      put(`${at}.fill.${st}`, rated(cand(`${ns}.${palette}.${s.key}`, s.rgb), ctlFloorRgb()), `${name} interactive fill — ${st}, ${what}; its edge (${at}.fill-edge) carries its contrast with the page`, ctlFloorName(), 0);
      const kept = roles[`${at}.selected-fill.${st}`];
      if (!kept) continue;
      if (kept.alsoAgainst) kept.alsoAgainst = { against: `${at}.on-selected-fill`, min: onMin };
      roleAt(`${at}.fill.${st}`).alsoAgainst = { against: `${at}.on-fill`, min: onMin };
    }
    put(`${at}.on-fill`, onColor(asGround(`${at}.fill.rest`, rest.rgb)), `Label, icon or mark on the ${name} interactive fill`, `${at}.fill.rest`, onMin);
  };
  const exactFill = (name: string, palette: string, anchor: number, walked: RatedNum, pinned: boolean): void => {
    if (!theme.exactBrandColor || pinned || ovRefs[`interactive.${name}.fill.rest`] || cfg.kind !== 'standard' || cfg.family !== 'light') return;
    const steps = ramps.get(palette)!, entered = nearest(steps, anchor);
    // A color that already stands 3:1 off the page is not too bright. It may still take one step for a white label (Q-R10.9 B).
    if (entered.num === walked.num || [ctlFloorRgb(), ...(pageControls ? [] : [fillTierRgb])].every((g) => contrast(entered.rgb, g) >= fillFloorMin)) return;
    const label = onColor(asGround(`interactive.${name}.fill.rest`, entered.rgb));
    const three = (d: number): [Step, Step, Step] => [entered, nearest(steps, entered.num + d * 50), nearest(steps, entered.num + d * 100)];
    const reads = (p: Step[]): boolean => p.every((s) => contrast(label.rgb, s.rgb) >= onMin) && new Set(p).size === 3;
    edgedFill(name, palette, [three(+1), three(-1)].find(reads) ?? three(-1), 'the brand color as entered');
  };
  // IN DARK, A SOLID FILL MOVES AWAY FROM ITS LABEL (#5792, owner Q5792.7 B, .8 B, .10 A). Under a lighter label the fill
  // gets darker: hover is the next step a person can see (`FILL_STATE_DE`, since a pinned ramp can hold two near-identical
  // steps), pressed the next after it, and both stay at 2:1 or more on the page, the control floor and a dialog. Under a
  // darker label the fill keeps stepping lighter, by the fixed step. Read from the brand's own rest color and label where it overrides them,
  // or a light rest color would take the generated one's states. Gray buttons, light and high contrast keep the fixed step.
  const FILL_STATE_DE = 4;
  const SOLID_STATE_MIN = 2;
  const darkFillStates = (name: string, rest: RatedNum, palette: string, fillMin: number): { hover: Cand; pressed: Cand; min: number } => {
    const own = theme.overrides?.[mode]?.[`interactive.${name}.fill.rest`];
    const pal = own ? own.palette : palOf(palette);
    const ramp = must(ramps.get(pal), `palette '${pal}'`);
    const ownStep = own && ramp.find((x) => x.key === own.step);
    const from = ownStep ? { num: ownStep.num, rgb: ownStep.rgb } : rest;
    const at = (st: Step): Cand => cand(`${ns}.${pal}.${st.key}`, st.rgb);
    const label = asGround(`interactive.${name}.on-fill`, onColor(from.rgb).rgb);
    const darker = luminance(label) > luminance(from.rgb);
    const grounds = [baseRgb, ctlFloorRgb(), asGround('foreground.raised', rgbByRole.get('foreground.raised') ?? baseRgb)];
    const stands = (c: RGB): boolean => grounds.every((g) => contrast(c, g) >= SOLID_STATE_MIN);
    // The steps away from the label, nearest first. A rest color already under 2:1 (a brand's own pin) has no room to keep,
    // so its states step unguarded and are reported.
    const away = ramp.filter((x) => (darker ? x.num > from.num : x.num < from.num) && (stands(x.rgb) || !stands(from.rgb))).sort((a, b) => Math.abs(a.num - from.num) - Math.abs(b.num - from.num));
    const hover = away.find((x) => deltaE2000(x.rgb, from.rgb) >= FILL_STATE_DE);
    const pressed = hover && away.find((x) => Math.abs(x.num - from.num) > Math.abs(hover.num - from.num) && deltaE2000(x.rgb, hover.rgb) >= FILL_STATE_DE);
    if (darker) {
      if (hover && pressed) return { hover: at(hover), pressed: at(pressed), min: SOLID_STATE_MIN };
      // Where the ramp runs out at 2:1, pressed takes the darkest step that still holds it and hover the one before, or rest.
      const last = away[away.length - 1] ?? must(ramp.find((x) => x.num === from.num), `${pal} step ${from.num}`);
      return { hover: at(away[away.length - 2] ?? last), pressed: at(last), min: SOLID_STATE_MIN };
    }
    // Lighter keeps the fixed step. Near the light end that step runs out and turns pressed back toward the label, so there
    // the states take the next two visible steps instead, where the ramp still has them.
    if (from.num - 50 * stateRungs('pressed') < must(ramp[0], `${pal}: a first step`).num && hover && pressed) return { hover: at(hover), pressed: at(pressed), min: fillMin };
    const g = guardFrom(contrast(from.rgb, ctlFloorRgb()), ctlFloorRgb(), fillMin);
    return { ...statePair(pal, from.num, stateRungs, dir, g), min: fillMin };
  };
  // THE SAME IN LIGHT, UNDER A DARK LABEL (#5976, owner Q5792.13 A). Most light buttons take a white label
  // (`whiteLabelStep`). This is one where a shade darker doesn't fit it, a rest color the brand set itself, or controls held to the page. Hover and pressed are
  // the next two visible lighter steps, and may fall under 3:1 on the page, down to dark's 2:1. Where no two
  // lighter steps hold that, they go darker by smaller steps while the label still clears its minimum. A rest that misses 3:1
  // itself and has neither still goes lighter: never toward the label.
  const lightFillStates = (name: string, rest: RatedNum, palette: string, fillMin: number): { hover: Cand; pressed: Cand; min: number } | undefined => {
    const own = theme.overrides?.[mode]?.[`interactive.${name}.fill.rest`];
    const pal = own ? own.palette : palOf(palette), ramp = must(ramps.get(pal), `palette '${pal}'`);
    const from = ramp.find((x) => (own ? x.key === own.step : x.num === rest.num));
    if (!from) return undefined;
    const label = asGround(`interactive.${name}.on-fill`, onColor(from.rgb).rgb), floor = ctlFloorRgb();
    if (luminance(label) >= luminance(from.rgb)) return undefined;
    // Where the usual darker states keep the label, as on a pastel the brand pinned, they stay as they were (#331, #1281).
    if ((['hover', 'pressed'] as const).every((st) => contrast(label, fillStateCand(rest, palette, st, fillMin).rgb) >= onMin)) return undefined;
    const two = (side: Step[]): { hover: Cand; pressed: Cand } | undefined => {
      const hover = side.find((x) => deltaE2000(x.rgb, from.rgb) >= FILL_STATE_DE), pressed = hover && side.slice(side.indexOf(hover)).find((x) => deltaE2000(x.rgb, hover.rgb) >= FILL_STATE_DE);
      const at = (x: Step): Cand => cand(`${ns}.${pal}.${x.key}`, x.rgb);
      return hover && pressed ? { hover: at(hover), pressed: at(pressed) } : undefined;
    };
    const lighter = ramp.filter((x) => x.num < from.num).sort((a, b) => b.num - a.num);
    const darker = ramp.filter((x) => x.num > from.num && contrast(label, x.rgb) >= onMin && (contrast(x.rgb, floor) >= fillMin || contrast(from.rgb, floor) < fillMin)).sort((a, b) => a.num - b.num);
    // Two visible steps where they fit above the minimum, else the room there is, shared between the two.
    const room = lighter.filter((x) => contrast(x.rgb, floor) >= SOLID_STATE_MIN), end = room[room.length - 1], mid = room[Math.floor((room.length - 1) / 2)];
    const as = (x: Step): Cand => cand(`${ns}.${pal}.${x.key}`, x.rgb);
    const lift = two(room) ?? (end && mid && end !== mid ? { hover: as(mid), pressed: as(end) } : undefined), sink = lift ? undefined : two(darker);
    if (sink) return { ...sink, min: fillMin };
    // One step of room, or none beside a rest that holds: both states stay there, as in dark, rather than fall under the minimum.
    const stop = end ?? (contrast(from.rgb, floor) >= fillMin ? from : undefined);
    const states = lift ?? (stop ? { hover: as(stop), pressed: as(stop) } : two(lighter));
    return states && { ...states, min: Math.min(fillMin, SOLID_STATE_MIN) };
  };
  const iFill = (name: string, rest: RatedNum, palette: string, fillMin: number) => {
    const own = name === 'neutral' || cfg.kind !== 'standard' ? undefined : standardDark ? darkFillStates(name, rest, palette, fillMin) : lightFillStates(name, rest, palette, fillMin);
    for (const st of FILL_STATES) {
      const moved = st === 'hover' || st === 'pressed' ? own : undefined;
      const c = moved ? moved[st as 'hover' | 'pressed'] : fillStateCand(rest, palette, st, fillMin);
      const min = moved?.min ?? fillMin;
      // The interactive family leads with `rest` (docs/20 §2 — rest/hover/pressed);
      // the base-state key `default` is kept only on the non-interactive roles.
      const stKey = st === 'default' ? 'rest' : st;
      // Every fill state — rest included — is measured against the floor at the NON-TEXT bar. A
      // fill carries no text of its own; the label's legibility is `on-fill`'s contract, measured
      // against the fill. #375 split rest (4.5) from the other states (3) only because relaxing
      // rest then broke the Ref Legacy fixture and forced a banned ink; both are handled deliberately here,
      // so the split is degenerate and gone.
      put(`interactive.${name}.fill.${stKey}`, rated(c, ctlFloorRgb()),
        `${name} interactive fill — ${stKey}, clears ${min}:1 on ${ctlFloorLabel()}`, ctlFloorName(), min);
    }
    put(`interactive.${name}.on-fill`, onColor(asGround(`interactive.${name}.fill.rest`, rest.rgb)), `Label, icon or mark on the ${name} interactive fill`, `interactive.${name}.fill.rest`, onMin);
    // THE LABEL'S MINIMUM COVERS HOVER AND PRESSED (#5792, owner Q5792.9 B), which replaces their exemption (#1456, #1626) on
    // the page. Carried as each fill's second pair, so the sweep below reports a miss; no value moves for it.
    // One state keeps the exemption: a hover or pressed color the brand set itself under a dark label in light, applied as set.
    const darkLabel = cfg.family === 'light' && cfg.kind === 'standard' && name !== 'neutral'
      && luminance(rgbByRole.get(`interactive.${name}.on-fill`)!) < luminance(asGround(`interactive.${name}.fill.rest`, rest.rgb));
    for (const st of ['hover', 'pressed'] as const) if (!(darkLabel && ovRgb.has(`interactive.${name}.fill.${st}`)))
      roleAt(`interactive.${name}.fill.${st}`).alsoAgainst = { against: `interactive.${name}.on-fill`, min: onMin };
  };
  // Neutral fill anchor — a subtle grey by default (neutralEmphasis lever, later).
  // Returns a RatedNum so its states can walk the neutral ramp like any palette.
  const neutralStepR = (num: number): RatedNum => {
    const steps = ramps.get(r2p.neutral)!;
    const s = steps.reduce((a, b) => (Math.abs(b.num - num) < Math.abs(a.num - num) ? b : a));
    return { path: `${ns}.${r2p.neutral}.${s.key}`, rgb: s.rgb, num: s.num, ratio: contrast(s.rgb, ctlFloorRgb()) };
  };
  // The outline / text ink, per interactive state (docs/20 §2) — `text.{rest,hover,pressed}`. rest is
  // the gated pick; hover/pressed walk the palette toward MORE contrast (like the fill states), so an
  // outline/text control "comes forward" as the user engages. Neutral's ink is already the strongest neutral, so it
  // has no step toward more contrast: `walk`'s L-01 reflection steps it the other way (950 → 850 → 750), so a Neutral
  // text button still changes on hover and press (#2324, owner: "one consistent rule across all buttons"; the rest
  // ink is unchanged). `walkable` stays a parameter for a family that should not move.
  // `ground` / `against` default to the page surface (`background.primary`) — the ordinary interactive
  // ink ground. `destructive` overrides them to the worst-case page tier (`background.tertiary`) so its
  // label/icon clears the floor on every surface it can sit on, not merely on white (#1352); see the
  // destructive call site. The default keeps every other column byte-identical.
  /** A neutral candidate's step number, so its ink can walk (#2324): its own step, or, for HC's pure black or white
   *  (off the ramp), the ramp step nearest it in luminance, so the reflection starts from the ramp's end. */
  const neutralStepNum = (c: Cand): number => (neutral.find((st) => `${ns}.${r2p.neutral}.${st.key}` === c.path)
    ?? neutral.reduce((a, b) => (Math.abs(luminance(b.rgb) - luminance(c.rgb)) < Math.abs(luminance(a.rgb) - luminance(c.rgb)) ? b : a))).num;
  const iText = (name: string, restCand: Cand, palette: string, walkable: boolean, ground: RGB = baseRgb, against = 'background.primary', rungs: (st: string) => number = stateRungs): Record<string, Cand> => {
    const restNum = (restCand as RatedNum).num;
    // A walk needs the rest's step number; without one the scan below never leaves the loop (#2324 found this
    // with neutral, whose candidates carried none). Refused by name rather than hung.
    if (walkable && !Number.isFinite(restNum)) throw new Error(`modes: interactive.${name}.text walks from a rest candidate with no step number (${restCand.path})`);
    const byState: Record<string, Cand> = {};
    // Hover and pressed hold high contrast dark's panel, as rest does (#5792): a bright ink rests at the ramp's light end, so
    // its states walk back toward the ground, and over the black page alone they stop short of the panel's limit.
    const on = panel[0] ?? ground;
    // Only the primary ink is placed on a status background (`INK_SURFACES`).
    const floorGuard = guardFrom(contrast(restCand.rgb, on), on, cfg.secondaryMin);
    const inkGuard = name === 'primary' ? withQuiet(floorGuard) : floorGuard;
    for (const st of ['default', 'hover', 'pressed'] as const) {
      const stKey = st === 'default' ? 'rest' : st;
      const c: Cand = (st === 'default' || !walkable) ? restCand : statePair(palette, restNum, rungs, dir, inkGuard)[st];
      put(`interactive.${name}.text.${stKey}`, rated(c, ground),
        `${name} interactive ink — ${stKey} (outline / text appearance)`, against, cfg.secondaryMin);
      // #1471 — the GLYPH ink, minted as its own role rather than borrowed from `text.*`. Its VALUE is the
      // very same candidate `c` resolved above (one derivation, shared by value — the border pattern), so
      // this is a NAME add with NO colour change: an outline / ghost / text control's icon now binds
      // `interactive.<family>.icon.*` (docs/20 §16) instead of the outline/text label ink it happens to
      // share a value with. Gated at `secondaryMin` against the same ground, identical to `text`.
      put(`interactive.${name}.icon.${stKey}`, rated(c, ground),
        `${name} interactive icon ink — ${stKey} (the glyph in an outline / ghost / text control)`, against, cfg.secondaryMin);
      byState[stKey] = c;
    }
    return byState;
  };
  /**
   * The outline EDGE, per state — `border.{rest,hover,pressed}`, the same shape as `text.*` and
   * `fill.*` (#576). It used to be ONE value pinned at step 500, which made two promises the engine
   * could not keep: the Interactive page's `outlineInteraction: 'none'` blurb says "the border and
   * ink carry the state on their own" while the border had no states to carry them with, and the
   * common intent "make the outline's edge match its label" was unreachable — measured across the
   * corpus, 16 of 20 brand×mode combinations put the pinned 500 border on a different ramp step
   * from the ink, and EVERY dark mode did.
   *
   * The default is therefore to FOLLOW THE INK, and it does so by consuming the very candidates
   * `iText` resolved rather than re-deriving the step from the palette. That is deliberate: two
   * derivations of "the same step" are two things that can drift, and the whole defect this closes
   * was a second site re-deriving a mapping (#575). One derivation, passed by value.
   *
   * The gate stays at `nonTextMin`, not the ink's `secondaryMin`: a border carries no text, so SC
   * 1.4.11 governs it (the same category correction #352 made for fills). Following the ink can
   * never FAIL that gate — the ink already cleared the stricter text bar — so matching is always
   * contrast-safe, which is a large part of why it is the right default rather than merely a
   * convenient one. The declared minimum is still the border's own, so a future non-matching source
   * is held to the right bar rather than inheriting the ink's.
   */
  // `where` qualifies the description for the ground the edge is drawn on. It is a parameter
  // rather than derived from `keyPrefix`, because the two callers differ in the GROUND they are
  // verified against, and that is the thing a reader of the description needs. Before #891 this
  // was one hardcoded sentence, so the inverse edge shipped prose verbatim identical to the page
  // edge — a description that never mentioned the dark band it exists for.
  //
  // `keyPrefix` is `''` for the page and `'inverse.'` for the dark band (#1140). It used to be a
  // `slot` argument holding `'border.'` or `'inverse.border.'`, i.e. the slot AND the context in one
  // string — which was the only spelling available while the marker sat mid-path. Under Rule 1 the
  // slot is always `border.` and the context is always a front prefix, so the parameter says one
  // thing again.
  //
  // `palette` is the label's own ramp, which the subtle edge (#3346, owner E2 A) walks. Under `interactiveBorder:
  // 'subtle'`, on the page band in light and dark, the REST edge is the lightest step on that ramp that clears
  // `nonTextMin` on the edge's own ground (the page, or the destructive edge's `background.tertiary`, #1352) and on
  // the surfaces a control sits on: the card (`foreground.primary`), the dialog (`foreground.raised`) and
  // `background.secondary`. That is the field border's contract (#1341), so a subtle outline edge reads like a field
  // edge. Under a 'page' interactive ground (#3339) the field is measured on the page alone, and so is this edge. It
  // never lands past the label's own step: an edge heavier than its label is not subtle. Hover and pressed stay on
  // the label, so the edge firms up under the pointer, and the selection mark (`iIndicator`) never moves.
  const edgeSurfaces = (): RGB[] => pageControls ? [] : [
    asGround('foreground.primary', rgbByRole.get('foreground.primary')!),
    asGround('foreground.raised', rgbByRole.get('foreground.raised')!),
    asGround('background.secondary', cfg.bg.secondary.rgb),
  ];
  const subtleRest = (palette: string, ink: Cand, ground: RGB): Cand => {
    const inkNum = (ink as RatedNum).num;
    if (!Number.isFinite(inkNum)) return ink;
    const pick = lowestClearing(palette, inkNum, ground, cfg.nonTextMin, dir, edgeSurfaces());
    // The clamp: no example or corpus brand reaches it today (every label clears 3:1 on all four surfaces, so the pick
    // lands at or before the label's step). It holds the "never heavier than the label" promise for a brand whose label
    // clears its text bar on the page and ink surfaces but not 3:1 on `background.secondary`.
    return dir * (pick.num - inkNum) > 0 ? ink : pick;
  };
  const iBorder = (name: string, inkByState: Record<string, Cand>, ground: RGB, keyPrefix: string, against: string, where = '', palette?: string): void => {
    for (const stKey of ['rest', 'hover', 'pressed'] as const) {
      const ink = must(inkByState[stKey], `${name} ${stKey} ink`);
      const subtle = subtleEdge && stKey === 'rest' && keyPrefix === '' && palette !== undefined;
      put(`${keyPrefix}interactive.${name}.border.${stKey}`, rated(subtle ? subtleRest(palette, ink, ground) : ink, ground),
        subtle
          ? `${name} interactive border${where} — ${stKey} (the outline edge, subtle: the lightest step of the label's color that clears ${cfg.nonTextMin}:1 wherever a control sits)`
          : `${name} interactive border${where} — ${stKey} (the outline edge; follows the ink)`, against, cfg.nonTextMin);
    }
    iIndicator(name, inkByState, ground, keyPrefix, against, where);
  };
  /**
   * THE SELECTION MARK, per state — `indicator.{rest,hover,pressed}` (#3346, owner Q1 revised A and E1 A, 2026-11-03).
   * The shape that marks a control as selected or on: the selected tab's bar, the checked radio's ring, the selected
   * tag's outline, the switch's off thumb and the slider's disc. It is a SHAPE role, so no shape binds a `text` role
   * even where the values match (owner, 2026-11-03), and it is DERIVED, not a setting: it is the bold value, the
   * label's ink as resolved. A label override reaches it through `withIndicatorTwins`; a later outline-edge setting
   * (the `border.*` it sits beside) never does, which is the point of a separate name.
   *
   * One derivation, passed by value, exactly as the border consumes it (#576): the candidates `iText` resolved. The
   * gate is the border's, `nonTextMin` (SC 1.4.11), which the ink already cleared at its stricter text bar.
   */
  const iIndicator = (name: string, inkByState: Record<string, Cand>, ground: RGB, keyPrefix: string, against: string, where = ''): void => {
    for (const stKey of ['rest', 'hover', 'pressed'] as const)
      put(`${keyPrefix}interactive.${name}.indicator.${stKey}`, rated(must(inkByState[stKey], `${name} ${stKey} ink`), ground),
        `${name} interactive indicator${where} — ${stKey} (the selection mark; matches the label)`, against, cfg.nonTextMin);
  };

  // THE PRIMARY AND LINK INKS CLEAR EVERY SURFACE A COMPONENT PLACES THEM ON (#2817, owner Q415 A, narrowed by
  // Q419 A). An outline or text primary Button and a link are drawn on the page, on Dialog's panel
  // (`foreground.raised`, its footer's Button group; it was `foreground.primary` until #3049 gave the panel its own
  // role) and on a status tint (`foreground.<status>-subtle`, Banner's actions, #2786; resolves Q398). Gated on the
  // page alone, the action ink measured 3.76:1 on the card surface and 3.30:1 on a tint in a light mode. So both picks
  // take these seven grounds as `alsoClear` (the semantic-ink
  // and `border.tertiary` mechanism): the anchor stays where it clears them all, otherwise the nearest step on the
  // SAME ramp that does — darker in a light mode, lighter in a dark one, so the hue holds and only the depth
  // moves. The page keeps the mode's own bar (7:1 in HC); every other surface is held to the 4.5:1 body floor
  // (`BODY_TEXT_FLOOR`, the owner's bar; HC's flat grounds already clear it). Only the page sets: the inverse
  // band's twins are not placed on these grounds. Names do not move; values do.
  //
  // NOT every ground (Q419 A): no component places these inks on `background.tertiary` or `foreground.secondary` /
  // `.tertiary`, and holding them on all four then cost ΔE 8–15 in nearly every brand. A def that
  // places them on another ground adds it here; `test.ts` (#2817 block) derives the grounds from the defs and
  // fails by name if one is missing from its own literal list, and measures every ink × surface cell from the
  // emitted hexes against those literals, never this list, so dropping a ground here fails it by name.
  // #3225 (owner Q-BN3.1 A): Banner's neutral tone fills with `background.secondary` and carries the primary action and
  // the inline link, so that ground joins. Measured before it did: every ink cleared 4.5:1 on it in all 20 example
  // cells (lowest 4.56), so no example brand's value moves.
  // #5185 (owner, 2026-12-08): component fills leave the page ladder, so Banner's neutral tone fills with the first
  // surface step, `foreground.primary`, and that ground replaces `background.secondary` here. The two resolve to one
  // value in every example brand and mode today (measured), so no ink moves.
  const INK_SURFACES = [
    'background.primary', 'foreground.raised', 'foreground.primary',
  ];
  const inkSurfaceRgbs = (): RGB[] => [...INK_SURFACES.map((k) => asGround(k, rgbByRole.get(k)!)), ...SEMANTICS.flatMap(subtleTintShown)];
  // On high contrast dark's panel the ink keeps the mode's own 7:1, not the body floor the other surfaces are held to
  // (#5792): the panel is the lightest of them there, so holding it there holds them all.
  const inkSurfaceMin = (min: number): number => (cfg.raised ? min : Math.min(min, BODY_TEXT_FLOOR));

  // primary — the action palette, contrast-verified.
  iFill('primary', actionRest, r2p.action, fillFloorMin);
  exactFill('primary', r2p.action, theme.roleAnchorStep.action, actionRest, paAnchor !== undefined);
  const primaryInk = chromatic(r2p.action, actionStep, baseRgb, cfg.secondaryMin, false, inkSurfaceRgbs(), [], inkSurfaceMin(cfg.secondaryMin));
  iBorder('primary', iText('primary', primaryInk, r2p.action, true), baseRgb, '', 'background.primary', '', r2p.action);

  // destructive — the danger palette (its own interactive column, no scavenging).
  // `destructiveAnchorStep` overrides the resolved anchor (docs/20 §3); unset keeps today's pick.
  const daAnchor = modeAnchor('destructive') ?? theme.destructiveAnchorStep;
  const iDestructiveRest = daAnchor !== undefined
    ? restFill('destructive', r2p.danger, daAnchor, true)
    : restFill('destructive', r2p.danger, anchorOf('danger'), false);
  iFill('destructive', iDestructiveRest, r2p.danger, fillFloorMin);
  // The destructive OUTLINE / TEXT ink (the button label + icon) is gated against the WORST-CASE page
  // tier — `background.tertiary`, the darkest emitted page surface — not merely `background.primary`.
  // Gating on white alone landed the light interactive red (~danger 500, e.g. #c94c44) at 4.56:1 on
  // white but only ~3.3:1 on a slightly-darker card, so a destructive text/outline button failed AA the
  // moment it sat on `background.secondary`/`tertiary`. Owner decision (#1352, 2026-09-08): destructive
  // ink must clear `secondaryMin` on white AND on the darker surfaces it can sit on; the destructive ink
  // should rarely be the brand red. Deriving the darkest-necessary negative is mechanical — the least
  // danger step clearing 4.5 on the worst surface, the ~danger 600 / ~#a13731 neighbourhood, the same
  // status-negative `text.danger` already lands on — so it is done here rather than flagged as a hue
  // choice. The FILL is unchanged; only the outline/text ink and the border that follows it move.
  //
  // `dTextGround` is the ground VALUE; the `against` STRING is declared independently as
  // 'background.tertiary'. They are two expressions, not one — so reverting `dTextGround` to `baseRgb`
  // (the light red) leaves `against` at the strict surface and drops the recomputed ratio below the
  // floor, failing `lint-ratio-truth` BY NAME (docs/34: the gate and its subject stay independent).
  // Under a 'page' interactive ground (#3339) the strictest page ground is the page itself.
  const dTextName = pageControls ? 'background.primary' : 'background.tertiary';
  const dTextGround = pageControls ? pageGroundRgb() : asGround('background.tertiary', cfg.bg.tertiary.rgb);
  iBorder('destructive', iText('destructive', dangerInk(chromatic(r2p.danger, theme.roleAnchorStep.danger, dTextGround, cfg.secondaryMin, false, panel), dTextGround, cfg.secondaryMin, panel, undefined, asGround('interactive.primary.text.rest', primaryInk.rgb)), r2p.danger, true, dTextGround, dTextName), dTextGround, '', dTextName, '', r2p.danger);

  // neutral — the achromatic column that was the historical miss (docs/20 §12). The
  // `neutralEmphasis` lever picks the fill: 'subtle' (default) a light grey (min 0 — a
  // subtle surface); 'strong' a bold near-black (light) / near-white (dark) fill that
  // clears the non-text floor. Either way the LOAD-BEARING contract is the on-fill ink,
  // derived + gated to onMin, so a failing neutral pair can't ship.
  const neutralStrong = theme.neutralEmphasis === 'strong';
  const neutralAnchor = neutralStrong ? (cfg.family === 'light' ? 800 : 150) : (cfg.family === 'light' ? 150 : darkGrayButton);
  iFill('neutral', neutralStepR(neutralAnchor), r2p.neutral, neutralStrong ? cfg.nonTextMin : 0);
  // #576: neutral's border now FOLLOWS THE INK, like every colored family — the former special-case
  // mid-gray edge (`pickMinPass`, 400–550) is retired. The neutral ink is `pickMostExtreme` (near-black
  // in light / near-white in dark) and, since #2324, walks like every family (reflected toward the middle, as
  // it has no step further out), so the border's states follow the ink's. This reads LOUDER than the old grey — a near-black (or near-white) edge
  // matching its label — which is the DECIDED outcome (owner, on #576), not a regression to re-report.
  // Contrast-safe by construction: the ink already cleared `secondaryMin` against the ground, a stricter
  // bar than the border's `nonTextMin`, so a matching edge can never fail its gate. The one thing lost is
  // the border's own state walk (hover/pressed shifting), and that is correct: an edge that MATCHES a
  // stateless ink is itself stateless, the same rule the colored families follow — their border walks
  // only because their ink does.
  // The strongest neutral, given its step number so it can walk (#2324; `neutralStepNum`).
  const nRest = mainInk();
  const nText = iText('neutral', { ...nRest, num: neutralStepNum(nRest) } as RatedNum, r2p.neutral, true, baseRgb, 'background.primary',
    // Its states reflect inward (#2324), so in dark they dim. From neutral 050 (#5792) they take one step each, not two: at two
    // the pressed label read 3.5:1 on a segmented control's track under the pressed wash, and 4.0:1 on a card.
    standardDark ? (st) => stateRungs(st) / 2 : stateRungs);
  iBorder('neutral', nText, baseRgb, '', 'background.primary', '', r2p.neutral);

  // extensible interactive columns (docs/20 §3) — N opt-in `interactive.<name>.*` families, each
  // promoting a declared palette (the generalised accent lever). Same fill+states / text / border
  // generation as the built-ins, anchored at the entry's fill step (default 500). A brand with no
  // extra columns (the common case) runs an empty loop → only primary/neutral/destructive ship.
  // Never falls back to primary — the resolver only lists palettes the brand actually declared.
  for (const entry of theme.interactivePalettes) {
    // Exact only when the anchor was AUTHORED — a per-mode anchor, or `anchorPinned` from the
    // brand input. `entry.anchorStep` alone will not do: brandTheme resolves it for every column,
    // so a derived default is indistinguishable from a pin by the time it arrives here.
    const anchor = modeAnchor(entry.name) ?? entry.anchorStep ?? 500;
    const pinned = modeAnchor(entry.name) !== undefined || !!entry.anchorPinned;
    const rest = restFill(entry.name, entry.palette, anchor, pinned);
    iFill(entry.name, rest, entry.palette, fillFloorMin);
    exactFill(entry.name, entry.palette, anchor, rest, pinned);
    iBorder(entry.name, iText(entry.name, chromatic(entry.palette, anchor, baseRgb, cfg.secondaryMin, false, panel), entry.palette, true), baseRgb, '', 'background.primary', '', entry.palette);
  }

  // inverse surface-context (docs/20 §9): the ink for an OUTLINE / TEXT interactive control
  // placed on a dark hero / inverse section — a light CTA on dark, generated + contrast-verified
  // against the inverse surface (not a hand-mirrored -inverse twin). Independent of light/dark
  // theme; a light-only brand still needs it.
  //
  // UNCONDITIONAL since #895. It used to sit behind an `inverse` toggle — a lever whose off-state
  // deleted 79 contract-GUARANTEED paths, so a consumer's `prism.inverse.text.primary` resolved to
  // nothing with no error anywhere. That is exactly the failure `CONTRACT_VERSION` exists to prevent,
  // and a lever cannot opt out of the guarantee the contract makes on its behalf. #892 grew the blast
  // radius from 30 paths to 79 without anyone re-deciding, which is what made removal the answer
  // rather than a warning in the description. What stays configurable is the inverse surface's own
  // VALUE (the `inverse.background.primary` override) — that moves colours without removing names.
  // The full inverse column (docs/20 §9) — a filled CTA + outline/text control placed on a dark hero /
  // inverse band, generated + contrast-verified against `inverse.background.primary` (not a hand-mirrored
  // twin). `inverse.interactive.<c>.text.{rest,hover,pressed}` = the light outline/text ink (states walk
  // toward MORE contrast on the dark band); `.fill.{rest,hover,pressed}` = a light filled CTA on the dark
  // band (states walk toward the palette like the page fill); `.on-fill` = the dark ink on it.
  //
  // The qualifier is `inverse` and it is the FRONT SEGMENT (#891 dropped `on-`; #1140 moved it to the
  // front). `on-` means exactly one thing in this tree — INK ON the named ground (`on-fill`,
  // `text.on-brand`) — and a context qualifier wearing it put both senses in one path:
  // `primary.on-inverse.on-fill` read as ink-on-ink. `inverse.interactive.primary.fill.rest` is the
  // case that settles it — the token is a FILL, and the pre-#891 name called it ink.
  // `textGround` / `textAgainst` gate the outline/text INK (and the border that follows it) on the
  // inverse band. They default to the primary inverse surface; `destructive` overrides them to the
  // worst-case inverse tier (`inverse.background.tertiary`, the LIGHTEST inverse surface — least
  // contrast for a light ink) so the destructive ink clears the floor on every inverse tier (#1352).
  // The FILL below stays on `invRgb` regardless — a near-white CTA sits on the dark band itself.
  const invColumn = (name: string, palette: string | null, anchor: number, textGround: RGB = invRgb, textAgainst = 'inverse.background.primary'): void => {
    const own = palette ? chromatic(palette, anchor, textGround, cfg.secondaryMin) : undefined;
    const textRest: Rated = own ? rated(name === 'destructive' ? dangerInk(own, textGround, cfg.secondaryMin, [], undefined, rgbByRole.get('inverse.interactive.primary.text.rest'), -dir) : own, textGround) : pickMostExtreme(textCands, textGround);
    // Neutral (no palette here) walks on the neutral ramp too since #2324, from its step number, as on the page.
    const walkPalette = palette ?? r2p.neutral;
    const textNum = palette ? (textRest as RatedNum).num : neutralStepNum(textRest);
    const invInk: Record<string, Cand> = {};
    for (const st of ['default', 'hover', 'pressed'] as const) {
      const stKey = st === 'default' ? 'rest' : st;
      const c: Cand = st === 'default' ? textRest
        : statePair(walkPalette, textNum, stateRungs, -dir, guardFrom(contrast(textRest.rgb, textGround), textGround, cfg.secondaryMin))[st];
      put(`inverse.interactive.${name}.text.${stKey}`, rated(c, textGround),
        `${name} interactive ink on an inverse surface — ${stKey} (outline / text on the inverse band)`, textAgainst, cfg.secondaryMin);
      // #1471 — the inverse GLYPH ink twin, value-identical to the inverse outline/text ink above (the
      // same candidate `c`). A `surface=inverse` component's glyph resolves here through the projector's
      // `color.* → color.inverse.*` rewrite, so the inverse icon column must exist for the rewrite to land;
      // it mirrors `text` exactly — a name add, no colour change.
      put(`inverse.interactive.${name}.icon.${stKey}`, rated(c, textGround),
        `${name} interactive icon ink on an inverse surface — ${stKey} (the glyph in an outline / ghost / text control on the inverse band)`, textAgainst, cfg.secondaryMin);
      invInk[stKey] = c;
    }
    // A light filled CTA on the dark band (a dark fill on the light band in dark mode) — anchored at the
    // light / dark extreme so it reads as an inverted button AND its on-fill ink resolves clean (a mid
    // fill makes onColor fall back to pure black). States walk toward MORE contrast on the inverse band.
    //
    // #1384 — the DEFAULT inverse REST fill is now the CRISP ABSOLUTE `white`/`black` literal-color
    // sentinel (the #1341 mechanism), not the brand-tinted neutral 050/850 step #1208/#1389 shipped. The
    // owner's QA read the tinted near-white as "not white"; the decided answer is a pure white inverse fill
    // for EVERY button family (primary/neutral/destructive), each carrying its OWN family ink below. It stays
    // UNIFORM across the family — primary / neutral / destructive resolve the SAME fill here; the identity is
    // carried by the on-fill ink, not by tinting the surface.
    //
    // MODE-DRIVEN, because the inverse BAND flips per family: a light-family mode places it dark (a white fill
    // pops), a dark-family mode places it near-white — so the crisp absolute there is BLACK, not white (a
    // white fill on the near-white dark-mode band is degenerate and fails the 3:1 non-text contract against
    // the band). "White" is the contrasting absolute the band asks for — white on the dark band, black on the
    // light one — the same mode-mirroring `neutralStepR(50/850)` already carried, promoted from a tinted step
    // to a pure literal. REST keeps this crisp absolute (#1384); only hover/pressed step off it (below).
    const fillRestAbs: Cand = cfg.family === 'light' ? cand(`${ns}.white`, WHITE) : cand(`${ns}.black`, BLACK);
    // `FILL_STATES`, not a hand-written three (#892) — every state (rest / hover / pressed / focused /
    // selected) is emitted, so a keyboard-focused inverse button always resolves a fill.
    //
    // #1456 REVERSES #1384's FLAT fill and RESTORES per-state feedback the SAME way page buttons carry it:
    // each engaged state is `STATE_RUNGS` (a "2-step") further along the NEUTRAL ramp than the one before,
    // stepping AWAY FROM THE EXTREME the resting absolute sits at. REST is unchanged — still the crisp
    // `white`/`black` #1384 established; only hover/pressed (and their focused/selected twins) move into the
    // adjacent neutral rungs:
    //   - LIGHT-family modes (rest = white, the light extreme): step DARKER — hover = neutral.100, pressed
    //     = neutral.200 (the same 2-rungs-per-state interval the page fill walks 050 → 150 → 250).
    //   - DARK-family modes (rest = black, the dark extreme): step LIGHTER — hover = neutral.900, pressed
    //     = neutral.800 (the mirror, away from black).
    // The step ANCHORS at the extreme (white ≈ neutral rung 0, black ≈ rung 1000) and `walk`s `dir` rungs
    // INWARD — `dir` is +1 in a light mode (darker) and −1 in a dark mode (lighter), so a light-mode fill
    // steps toward the dark end and a dark-mode fill toward the light end, exactly "away from the extreme".
    // No contrast GUARD is passed: the step is the pure #1281 interval (so it lands on the clean 100/200 /
    // 900/800 the owner named), and the fill's own non-text contract against the band is trivially met at
    // every step (both stepped rungs stay near the extreme, far from the band). `walk` already REFLECTS
    // inward on overshoot (L-01), which is the issue's edge rule for free: a base too close to one end to
    // step the default direction steps the other way. For the default white/black bases — which sit AT the
    // extremes — inward is always accommodated, so they always step 100/200 (light) / 900/800 (dark).
    //
    // WHY the #1384 flat decision does not apply here. #1384 read the dark-band HOVER ink dropping to
    // ~1.78:1 as a failure and flattened the fill to keep the ink AA at every state. #1456 (owner) makes
    // the on-fill ink pass REST ONLY — hover/pressed are transient states EXEMPT from the ink contract
    // (standard a11y practice; the resting state carries the contract) — so the fill can step freely and a
    // stepped hover/pressed fill whose ink dips below AA is BY DESIGN. The per-family ink below stays
    // derived to pass at REST and rides the stepped states without a per-state gate. See the on-fill note.
    // The ink is resolved BEFORE the fill states (it depends only on the rest fill) so each engaged
    // state's description can state what the ink measures on it — the #1456 exemption said out loud
    // (owner sign-off, #1623 DT/T-6). It is still `put` after the loop, so the emitted order is unchanged.
    const inkGround = asGround(`inverse.interactive.${name}.fill.rest`, fillRestAbs.rgb);
    const inkPalette = name === 'primary' ? (r2p.action ?? r2p.brand) : name === 'destructive' ? r2p.danger : null;
    // The `strictInteractiveContrast` lever swaps EVERY brand-ink family (primary AND destructive, 2026-09-24
    // owner decision) to the neutral extreme, so the setting protects every inverse label that can dip.
    // neutral and the declared interactive palettes already carry `onColor` (inkPalette null), so the rule is
    // by category — "a brand-ink label gives way to the neutral extreme" — and moves nothing else.
    const useBrandInk = inkPalette !== null && !theme.strictInteractiveContrast && !(hueless && name === 'primary');
    const extremeAnchor = cfg.family === 'light' ? 0 : 1000;   // white ≈ rung 0, black ≈ rung 1000
    const stateFill = (st: typeof FILL_STATES[number]): Cand =>
      st === 'default' ? fillRestAbs : walk(r2p.neutral, extremeAnchor, stateRungs(st), dir);
    // THE BRAND INK CLEARS EVERY STATE FILL (#1626, owner, 2026-09-29: "rest fill + deeper inverse ink").
    // It used to be picked against the rest fill alone, so it measured 4.56–5.34:1 at rest and dipped to
    // 3.30–4.36:1 on focused and 2.53–3.55:1 on selected — the stepped #1456 fills, where focused/selected
    // persist. `brandOnFill`'s own rule now runs over all five fills: the first brand step, scanned from
    // the least-contrasting end, that clears `onMin` on EVERY one. It lands a deeper step than before, at
    // rest too (prism3 primary.500 → 650 light, → 350 dark). Hover/pressed remain exempt from the floor by
    // the owner's decision, but the one ink has to clear selected, which is pressed's fill, so they clear too.
    const ink = useBrandInk ? brandOnFill(palOf(inkPalette!), inkGround, FILL_STATES.map((st) => st === 'default' ? inkGround : asGround(`inverse.interactive.${name}.fill.${st}`, stateFill(st).rgb))) : onColor(inkGround);
    // What a state's label does, measured. Silent where the ink clears its floor on this fill. Where it does
    // not: hover / pressed are the #1456 transient states, exempt by the owner's decision, and the strict
    // setting lifts that exemption for every brand-ink family (primary and destructive). Focused / selected
    // are not transient, so no exemption is claimed for them — the ratio and the floor are stated.
    const labelNote = (fill: RGB, st: string): string => {
      const r = contrast(ink.rgb, fill);
      if (r >= onMin) return '';
      const about = `about ${+r.toFixed(1)}:1`;
      if (st === 'hover' || st === 'pressed')
        return ` The label on it drops to ${about} in this brief state (exempt by default; ${inkPalette !== null
          ? `the strict interactive contrast setting keeps it at ${onMin}:1 or more`
          : `the strict interactive contrast setting does not change the ${name} label`}).`;
      return ` The label on it measures ${about}, below its ${onMin}:1 floor.`;
    };
    for (const st of FILL_STATES) {
      const stKey = st === 'default' ? 'rest' : st;
      const c: Cand = stateFill(st);
      put(`inverse.interactive.${name}.fill.${stKey}`, rated(c, invRgb), stKey === 'rest'
        ? `${name} interactive fill on an inverse surface — rest — the white / black default`
        : `${name} interactive fill on an inverse surface — ${stKey} — ${stateRungs(st)} neutral rungs off the white / black rest fill.${labelNote(c.rgb, stKey)}`,
        'inverse.background.primary', cfg.nonTextMin);
    }
    // PRIMARY ONLY (#1244). `destructive` and `neutral` keep the neutral ink until their own decision
    // lands — filed as #1253 and #1254 rather than mirrored here, and they are two different questions.
    // A danger ramp on a near-white fill is not an action ramp on one: red ramps run darker at a given
    // index, so the "same index across brands" property has to be re-measured, and a destructive control
    // pushed toward the legible end can stop reading as danger. The neutral family has no brand ramp to
    // select from at all — its ramp IS the neutral one — so there the answer is probably `onColor`
    // already, which #1254 exists to confirm with a measurement rather than leave as an omission.
    //
    // `palOf` at the CALL SITE, not inside `brandOnFill`: the greyscale redirect is defined below the
    // helper, and routing through it here means wireframe scans the NEUTRAL ramp by the same rule and
    // lands on a grey step — which the wireframe alias contract requires ("every wireframe alias routes
    // to palette/neutral/*"). Caught by that gate on the first run, when the ink resolved to
    // `accent/950` in wireframe.
    // PRIMARY carries the VIVID brand ink (#1244) by DEFAULT; DESTRUCTIVE its danger ink (#1384); every other family
    // (and both of those under the `strictInteractiveContrast` lever) takes the neutral extreme via `onColor`. The lever is the escape
    // hatch B4a conditioned acceptance on: a brand that requires AA on the label in every interactive
    // state — not just `rest` — swaps primary onto the neutral extreme, which clears the floor on the
    // stepped fill at 7.6–16:1 where the brand step dips to ~2.7. The ink is still gated against
    // `fill.rest` (where AA is a HARD requirement); the per-state contract in `test.ts` enforces the rest
    // floor always and the hover/pressed floor only when the lever is ON, so a default-brand dip is an
    // asserted, visible exemption rather than a silent fail.
    // #1384 — PER-FAMILY ink on the crisp white/black fill: each button family keeps its OWN ink, derived to
    // clear AA on the absolute fill via the existing contrast-aware mechanism. primary → the vivid action /
    // brand step (#1244); DESTRUCTIVE → its DANGER step (the #1384 change — #1208/#1389 shipped a NEUTRAL ink
    // here, deferred as #1253; the owner now decides destructive carries danger ink); neutral (and any accent
    // column) → the neutral extreme via `onColor`. The `strictInteractiveContrast` lever swaps PRIMARY (B4a)
    // and DESTRUCTIVE (2026-09-24) to the neutral extreme. Every family's ink resolves ≥AA on white/black across the corpus (measured
    // primary/danger land on a vivid ~step-500 at ~4.5–4.6); a brand whose family ink cannot stay itself AND
    // clear AA on white is a design call, surfaced to the owner — not forced, not allowlisted.
    put(`inverse.interactive.${name}.on-fill`,
      ink,
      // ONE description serves all four modes. A leaf carries a single `$description`; the per-mode entries
      // under `$extensions.prism3.modes.*` carry a value and its rating, and no prose. So the wording has to
      // hold in every mode, and "the most vivid brand step" alone does not: `hc-light` / `hc-dark` take the
      // max-contrast extreme instead (the `hc` branch in `brandOnFill`). Naming both arms is the only phrasing
      // that stays true across the set.
      useBrandInk
        ? `Label, icon or mark on the ${name} inverse fill — the ${name === 'destructive' ? 'danger' : 'most vivid brand'} step clearing ${onMin}:1 on every state of the white / black fill, rest through selected, or the max-contrast extreme in the high-contrast modes`
        : `Label, icon or mark on the ${name} inverse fill — a neutral high-contrast label on the white / black rest fill`,
      `inverse.interactive.${name}.fill.rest`, onMin);
    // The outline EDGE on the dark band, now per state (#576) and following the inverse-context ink,
    // for the same reason the page border does — the intent "the edge matches its label" is no
    // less true on a dark hero, and `invInk` is already resolved and gated against `invRgb`.
    //
    // This REPLACES a step-500 pick nudged against `invRgb`, and #467's finding is why the
    // replacement is safe rather than merely equivalent. That pick was declared against the
    // inverse surface so the contract covers it; before it existed the page border was the only
    // edge emitted and was verified against `background.primary` alone — a mid-tone clears 3:1 on
    // BOTH grounds just inside a window (page-contrast 3.00 … ~6.48 for the emitted inverse
    // surface) and nothing checked the far edge. ref-standard's brand red, never nudged, landed 3.30 on
    // the inverse band — 0.30 from failing with every gate green, and a darker action color fails
    // outright. Following the ink retires that whole margin problem: the ink is gated at
    // `secondaryMin` against `invRgb`, a STRICTER bar than the border's `nonTextMin`, so the edge
    // now inherits a pick that has already cleared 4.5:1 on this exact ground instead of one
    // sitting 0.30 above 3:1. The declared minimum stays the border's own — a future
    // non-matching source must be held to its own bar, not to the ink's.
    //
    // #576: EVERY family's inverse border now follows its inverse ink, neutral included — the former
    // neutral special-case (a mid-gray `pickMinPass` edge on the dark band) is retired to match the page
    // ground. Neutral's inverse ink is `pickMostExtreme` against `invRgb` — WHITE on the dark band — so
    // the neutral inverse outline border is now white, matching its white label (the decided answer to
    // "inverse outline: border matches the white text, or not?" — yes). Its states collapse onto rest
    // because the ink does. Same contrast guarantee as the page ground: `invInk` cleared `secondaryMin`
    // against `invRgb`, stricter than the border's `nonTextMin`.
    iBorder(name, invInk, textGround, 'inverse.', textAgainst, ' on an inverse surface');
  };
  invColumn('primary', r2p.action, paAnchor ?? strongEnd(-dir));
  // Destructive inverse ink: gate against the worst-case inverse tier — `inverse.background.tertiary`,
  // the LIGHTEST inverse surface (least contrast for a light ink) — mirroring the page fix (#1352). The
  // light red (~danger 450, e.g. #d9554c) cleared 4.95 on the darkest band but only ~4.1 on the lighter
  // inverse card; the stricter ground lands it a rung lighter so it clears 4.5 on every inverse tier.
  invColumn('destructive', r2p.danger, modeAnchor('destructive') ?? theme.destructiveAnchorStep ?? theme.roleAnchorStep.danger,
    pageControls ? asGround('inverse.background.primary', invRgb) : asGround('inverse.background.tertiary', cfg.bgInverse.tertiary.rgb),
    pageControls ? 'inverse.background.primary' : 'inverse.background.tertiary');
  invColumn('neutral', null, 0);
  for (const entry of theme.interactivePalettes) invColumn(entry.name, entry.palette, modeAnchor(entry.name) ?? entry.anchorStep ?? 500);

  // interactive overlays (docs/20 §6) — translucent hover/pressed/selected washes that
  // composite over ANY surface (page, dark hero, image), the outline/text-appearance and
  // row/menu/card hover story. `overlay-neutral` (default) uses the mode-adaptive neutral
  // alpha ramp (darken in light, lighten in dark). The composited RESULT is contrast-gated
  // (§13): text.primary must stay ≥ AA on the page once the overlay sits on it — a real
  // contract that fails on too-heavy a wash (notably a lightening overlay in dark mode).
  // `solid-tint` (the category's own fill at an opacity step, `settleSolidTint`) and `none` opt out — no overlay tokens. `none` is
  // exercised by the `minimal-levers` corpus member; `solid-tint` is set by NO brand anywhere (#1112),
  // so this branch is the only one a brand with a committed Figma emission takes.
  // This branch deliberately tests the LEVER, not `outlineFillFamily`. Routing it through the helper
  // was tried and reverted: it makes the emitter and the helper agree by construction, and (10h) —
  // the gate that exists to catch them disagreeing — becomes unfalsifiable. Measured: with the
  // emitter keyed off the helper, corrupting the helper's mapping fired 7 test failures and **not one
  // of them was (10h)**. The gate passed while asserting a tautology.
  //
  // So the duplication here is load-bearing, which is the opposite of the lesson #575 taught about
  // duplication in CONSUMERS. A consumer that re-derives the mapping renders `transparent` and no one
  // hears about it; two independent derivations with a gate between them is how the mapping gets
  // checked at all. Keep them separate, and let (10h) be the thing that binds them.
  // #3071: `opaque-fill` keeps the wash too. Its opaque fill replaces it on Button, Icon button and Flush icon button
  // only; Tag, Segmented control and Pagination keep the neutral wash (owner, Q3071.4 A).
  // #5483 (owner 2 A, 2026-12-23): under `solid-tint` the NEUTRAL column keeps this wash at its default 10% and 20%. Its own
  // fill at an opacity step is a gray on a gray, and in dark it hid the hover (1.00:1 on a segment's track). The brand's
  // `outlineWash` is the tint's there, so it doesn't reach this. `none` is a brand's choice of no hover fill, and stays.
  if (theme.outlineInteraction !== 'none') {
    const tinted = theme.outlineInteraction === 'solid-tint';
    const overlayPal = cfg.family === 'light' ? 'black-alpha' : 'white-alpha';
    const overlayBase = cfg.family === 'light' ? BLACK : WHITE;
    // #3335 (Q3335.3 A): the wash's opacity is the brand's `outlineWash`, else 10 hover and 20 pressed; selected follows
    // pressed, as it always has. Unset, the steps are the constants this held before, so the bytes do not move.
    const wash = tinted ? OUTLINE_WASH_DEFAULTS.neutral : outlineWashSteps(theme.outlineInteraction, theme.outlineWash)!;
    const OVERLAY_ALPHA: [string, number][] = [['hover', wash.hover], ['pressed', wash.pressed], ['selected', wash.pressed]];
    const contentRgb = asGround('text.primary', mainInk().rgb);   // text.primary — the page's main ink
    const overlayColors = tinted ? ['neutral'] : ['primary', 'neutral', 'destructive', ...theme.interactivePalettes.map((p) => p.name)];
    for (const color of overlayColors) {
      for (const [st, step] of OVERLAY_ALPHA) {
        // At the alpha that ships (#3555 F4): the hex dialect emits 10% as 26/255, so the nominal 0.10 overstated the ratio.
        const ratio = contrast(contentRgb, composite(baseRgb, overlayBase, emittedAlpha(step / 100, theme.colorFormat)));
        // `putWash`, not `put` (#963): `against` is the GROUND this composites over — the page — and
        // `legibleFor` is the ink that must survive on the result, which is what `cfg.secondaryMin`
        // bounds. Until #963 those were the same argument, so `against` read `text.primary` and every
        // consumer that took `against` to mean "the surface I sit on" had it exactly backwards.
        // `alpha` is passed rather than patched on afterwards, so the role is never briefly of a
        // shape the type forbids.
        putWash(`interactive.${color}.overlay.${st}`,
          { path: `${ns}.${overlayPal}.${step}`, rgb: overlayBase, ratio },
          `${color} interactive overlay — ${st} (${step}% neutral wash for the page; the inverse-band twin is inverse.interactive.${color}.overlay.${st})`,
          'background.primary', 'text.primary', cfg.secondaryMin, step / 100);
      }
    }
    // The same three washes for a control on a dark hero / inverse band (#892).
    //
    // THE WASH FLIPS, AND THAT IS THE WHOLE REASON THIS CANNOT BE THE PAGE TOKEN REUSED. `overlayPal`
    // is chosen from the PAGE family — light pages darken, dark pages lighten — so in light mode the
    // page wash is `black-alpha`, and the inverse band is near-black. A 10% black wash on a near-black
    // surface is very nearly nothing: the hover state would read as no state at all. The inverse band
    // is the opposite lightness, so it takes the opposite wash.
    //
    // This also corrects prose rather than only adding tokens. The page overlay's own description
    // said it "composites over any surface", and the def and sidecar copies said "over ANY surface
    // (page, dark hero, image)" — true of the MECHANISM (a translucent neutral does composite over
    // anything) and false of the RESULT on the one ground it named explicitly. Both now say which
    // ground they are for.
    const invOverlayPal = cfg.family === 'light' ? 'white-alpha' : 'black-alpha';
    const invOverlayBase = cfg.family === 'light' ? WHITE : BLACK;
    const invContentRgb = asGround('inverse.text.primary', pickMostExtreme(textCands, invRgb).rgb);   // the strongest ink on the band
    for (const color of overlayColors) {
      for (const [st, step] of OVERLAY_ALPHA) {
        const ratio = contrast(invContentRgb, composite(invRgb, invOverlayBase, emittedAlpha(step / 100, theme.colorFormat)));
        // `putWash` since #963 — see the page twin above. `inverse.text.primary` moves from the
        // `against` slot to `legibleFor`, which is the slot it always meant.
        //
        // Worth keeping the history attached to it: that argument read the bare `text.on-inverse`
        // until #956, because #892 promoted that leaf to a GROUP and this reference was never
        // repointed. It named a path the tree no longer had, `rgbByRole.get()` returned undefined,
        // and the lookup fell back to `baseRgb` — the PAGE surface, the one ground these are
        // definitively not measured on. Nothing complained because an `against` is data, not a
        // reference a compiler resolves. Both defects lived in this one argument, and they compounded:
        // the direction confusion is why a dangling reference sat here through a whole rename.
        putWash(`inverse.interactive.${color}.overlay.${st}`,
          { path: `${ns}.${invOverlayPal}.${step}`, rgb: invOverlayBase, ratio },
          `${color} interactive overlay on an inverse surface — ${st} (${step}% wash, the opposite polarity to the page wash)`,
          'inverse.background.primary', 'inverse.text.primary', cfg.secondaryMin, step / 100);
      }
    }
  }

  // `solid-tint` (#288, #1614) is NOT emitted here. It is a role only where every mode carries its fill, so it
  // is settled after every mode has resolved — see `settleSolidTint`, called from `resolveAllModes`.

  // ---- disabled — cross-cutting (docs/20 §7): ONE treatment, not per-colour. A disabled
  // control looks disabled regardless of intent (fill / on-fill / text / icon /
  // border), governed by the `disabledStrategy` lever. This is the SOLE disabled family:
  // the per-colour action.disabled / foreground.danger.disabled / interactive.*.fill.disabled
  // are retired — components bind these five roles for any disabled control (docs/20 §16).
  putSurf('disabled.fill', neutralLow(), 'Disabled control fill — one muted neutral, any intent');
  // Both branches carry a real ratio now, so the description states the number and which promise
  // it comes from — no "sub-AA (WCAG-exempt)" variant remains to describe.
  const dBranch = theme.disabledStrategy === 'full' ? 'full contrast, AA text' : 'reduced contrast, legible';
  { const d = onDisabled(); put('disabled.on-fill', d.r, `Label, icon or mark on a disabled fill — muted but clears ${d.min}:1`, 'disabled.fill', d.min); }
  { const d = disabledText(); put('disabled.text', d.r, `Disabled text — ${dBranch}; clears ${disabledTarget}:1`, d.against, d.min); }
  { const d = disabledText(); put('disabled.icon', d.r, `Disabled icon — ${dBranch}; clears ${disabledTarget}:1`, d.against, d.min); }
  // The disabled EDGE takes the disabled levers' target too (#2750; owner decision lettered A, text = option B): it clears the
  // same floor as the disabled inks, against the same worst-case surface. Before #2750 it was the
  // fixed `neutralLow()` step `disabled.fill` uses, rated `min: 0`, so no lever moved it and a disabled
  // outlined control measured 1.5–1.8:1. It no longer matches `disabled.fill` by construction.
  { const d = disabledText(); put('disabled.border', d.r, `Disabled control border — ${dBranch}; clears ${disabledTarget}:1`, d.against, d.min); }

  // The same five for a disabled control on a dark hero / inverse band (#892 step 5).
  //
  // `disabled` IS ground-dependent, which is not obvious from the family being "cross-cutting". It is
  // cross-cutting across INTENT — one muted skin for any intent, which is what the block above means —
  // and that says nothing about the surface it sits on. A muted neutral picked to read as inert on a
  // white page is nearly invisible on a near-black band, and `disabled.text`'s whole contract is a
  // ratio against the floor, which is a different colour there.
  //
  // Five roles, so this is the GROUP default under the #892 context-node rule with nothing to argue:
  // the node has siblings the day it is born.
  const neutralLowInverse = (): Cand => pStep(r2p.neutral, cfg.family === 'light' ? 800 : 250);
  putSurf('inverse.disabled.fill', neutralLowInverse(), 'Disabled control fill on an inverse surface — one muted neutral, any intent');
  put('inverse.disabled.on-fill', pickMinPass(textCands, asGround('inverse.disabled.fill', neutralLowInverse().rgb), disabledTarget),
    `Label, icon or mark on a disabled fill on an inverse surface — muted but clears ${disabledTarget}:1`, 'inverse.disabled.fill', disabledTarget);
  { const ig = pageControls ? 'inverse.background.primary' : 'inverse.background.secondary';
    const r = pickMinPass(textCands, pageControls ? asGround('inverse.background.primary', invRgb) : invFloorRgb, disabledTarget);
    put('inverse.disabled.text', r, `Disabled text on an inverse surface — ${dBranch}; clears ${disabledTarget}:1`, ig, disabledTarget);
    put('inverse.disabled.icon', r, `Disabled icon on an inverse surface — ${dBranch}; clears ${disabledTarget}:1`, ig, disabledTarget);
    // The inverse edge follows the page's (#2750), on the same declared ground (#3339).
    put('inverse.disabled.border', r, `Disabled control border on an inverse surface — ${dBranch}; clears ${disabledTarget}:1`, ig, disabledTarget); }

  // ---- field — form-element chrome (docs/20 §17). Deliberately MINIMAL + gated: a field
  // surface, a PERCEIVABLE resting border, and a READABLE placeholder. Everything stateful
  // composes from existing families (focus → border.focus, validation → border.<semantic> +
  // foreground.<semantic>-subtle, disabled → disabled.*), so `field.*` is not re-authored per
  // state or hand-mirrored for inverse — the field research (Prism2 surface/border.input.*)
  // showed those are the tokens generic roles already cover better.
  //
  // READ "hand-mirrored" LITERALLY, because it was misreadable as "field has no inverse coverage,
  // deliberately" — the exact gap-versus-decision ambiguity #892 exists to remove. The rejected thing
  // is the TECHNIQUE (copy a page token, flip it by hand, ship it ungated), not the coverage. A
  // generated, contrast-verified inverse set is what the interactive column has always done, and
  // `inverse.field.*` below now does the same.
  // #1341 — the DEFAULT field fill is TRANSPARENT (alpha-0 `core.palette.transparent`), not the inset
  // `background.secondary` surface. A transparent fill frames the field by its BORDER on whatever ground
  // it sits, so it never lands one step out of register against the page it is dropped on (a hard fill
  // is always wrong against SOME ground a white-label engine cannot know). The token is kept for
  // themability — a brand may still point it at a solid surface — only its DEFAULT value moves.
  putSurf('field.fill', cand(`${ns}.transparent`, BLACK), 'Form field fill — transparent by default (no paint): the border is the field boundary, so the field reads the same on any page or surface. Kept themable — point it at a surface step for a filled field. Hover strengthens the border and leaves the fill as it is');
  // #1341 — with a TRANSPARENT fill the border IS the field boundary, so it must clear the non-text floor
  // (SC 1.4.11) against the DARKEST PERMISSIBLE GROUND a field sits on, not just the page. That ground is
  // `background.secondary` — the inset tier the fill used to be, and the engine's own worst-case supported
  // surface (`cfg.floor`, the same ground every gated foreground like `text.secondary` validates against).
  // It is the strictly-worse ground for a neutral border in EVERY mode (a mid neutral is closer in
  // luminance to the tinted tier than to the page), so gating here only ever STRENGTHENS the pick: it is
  // byte-identical in dark/HC (already clears) and one step darker in light, where the old `neutral.400`
  // border measured ~2.7:1 on the off-white surface — below 3:1 (#1341's a11y finding).
  //
  // Border is the one stateful field slot (rest + hover), same shape as interactive.*.fill.<state>.
  // Rest is a perceivable boundary; hover is a subtly STRONGER boundary — never the sole state
  // carrier (KB §4). Focus swaps to border.focus, validation to border.<semantic>, disabled to
  // disabled.border — those compose from generic families, so only rest/hover live in field.*.
  // Under a 'page' interactive ground (#3339) the field is measured on the page itself, so it says so.
  const fieldGroundName = pageControls ? 'background.primary' : 'background.secondary';
  const fieldGroundRgb = pageControls ? pageGroundRgb() : asGround('background.secondary', cfg.bg.secondary.rgb);
  // On every dark page a field's or switch's edge also clears its limit drawn on `foreground.secondary` and `.tertiary` (#6283, owner
  // Q6283.1 A; a black page first, #5976, Q-BL3.6 A), its status edges included (`fieldStatusGrounds`). The grays are the derived
  // ones: a brand's own gray moves no border. Empty in light, and no limit in high contrast dark, whose grays are its black page.
  // Only a step lighter than those grays counts: over a mid gray, black clears 3:1 as well. With none, the page's own pick stands.
  const liftedGrays: RGB[] = cfg.family === 'dark' ? [cfg.fg.secondary.rgb, cfg.fg.tertiary.rgb] : [];
  const fieldGround = panel[0] ?? fieldGroundRgb;
  const fieldSteps = ramp.filter((c) => liftedGrays.every((g) => luminance(c.rgb) > luminance(g) && contrast(c.rgb, g) >= cfg.nonTextMin));
  const fieldRest = rated(pickMinPass(fieldSteps[0] ? fieldSteps : ramp, fieldGround, cfg.nonTextMin), fieldGroundRgb);
  put('field.border.rest', fieldRest, `Form field resting border — the boundary of a transparent-fill field, so a perceivable boundary (SC 1.4.11) at ${cfg.nonTextMin}:1 against \`${fieldGroundName}\`, ${pageControls ? 'the page this brand places its controls on' : 'the page tier it is measured on, not the base page alone'}`, fieldGroundName, cfg.nonTextMin);
  // Hover is a STATE DELTA expressed as a step offset from rest, not a second absolute ratio.
  //
  // It used to target `secondaryMin` — a TEXT constant — which is the same category error the bold
  // fills had (#352): a border carries no text, so SC 1.4.11 governs it, and the hover state's job
  // is to be perceptibly DIFFERENT from rest rather than to clear a higher bar. Chasing an absolute
  // ratio also made the perceptual delta vary by mode, because it depends on wherever `rest` landed:
  // 2 steps in light/dark but 3 in HC. A fixed offset is the same idiom `iFill` already uses for
  // interactive fill states, and it makes the delta uniform.
  //
  // FOUR is the offset since #2926 (owner decision 2026-10-26, Q2′ A). It was TWO — what light and dark
  // had resolved to when the offset was fixed — which measured 1.39–1.47:1 rest→hover, under the 1.79
  // median of the systems surveyed whose border moves on hover, and under the reference brand's
  // hand-built 500 → 700 (2.19, four 50-unit rungs). The same decision removed the field hover wash
  // (Q1′ D), so the border is now the field's only drawn hover cue, and four steps gives about
  // 1.9–2.2:1. Rest does not move. One step was never right: a field border is a hairline, and a single
  // step is a far weaker cue on 1px of chrome than on a filled button.
  const FIELD_HOVER_STEPS = 4;
  // FIVE in dark from a rest lighter than 500 (#5792 in high contrast dark, #6283 on the usual dark page): the ramp's steps sit
  // closer together there, so four give 1.82 to 1.86:1, under #2926's own 1.89. Five give about 2.1:1.
  const fieldRestNum = neutral.find((s) => `${ns}.${r2p.neutral}.${s.key}` === fieldRest.path)!.num;
  const pageHoverSteps = dir < 0 && fieldRestNum < 500 ? 5 : FIELD_HOVER_STEPS;
  put('field.border.hover', rated(walk(r2p.neutral, fieldRestNum, pageHoverSteps, dir, guardFrom(contrast(fieldRest.rgb, fieldGroundRgb), fieldGroundRgb, cfg.nonTextMin)), fieldGroundRgb), `Form field hover border — ${pageHoverSteps === 5 ? 'five' : 'four'} ramp steps stronger than rest, gated at ${cfg.nonTextMin}:1 on \`${fieldGroundName}\`. A field draws no hover fill, so this border is its hover cue, with the pointer`, fieldGroundName, cfg.nonTextMin);
  // `secondaryTextGround: 'page'` (owner Q-TXT1 A) fits the page's secondary ink on `background.primary`, the same
  // ground `text.primary` names, so it is the lightest secondary that still clears its bar on the page. Light and
  // dark only (owner Q3212.3 B): high contrast keeps its floor fit, because HC is for maximum legibility and the
  // floor there is also the hover wash and the subtle tints.
  const pageSecondary = theme.secondaryTextGround === 'page' && cfg.kind !== 'hc'
    ? { rgb: baseRgb, name: 'background.primary', label: 'background.primary' }
    : { rgb: floorRgb, name: cfg.floorName, label: cfg.floorLabel };
  // The placeholder ink sits on the field, whose transparent fill lets the ground behind it through, so it is gated
  // there, not against the (paint-less) fill. It takes `text.secondary`'s own fit: the same candidates, the same bar
  // and the same ground (`pageSecondary`), so the field hosts, which bind `text.secondary` for the placeholder, and
  // this token can never show two placeholder inks (#3220, owner Q3212.5 A). By default that ground is the floor,
  // `background.secondary`, the darkest permissible ground behind the fill; under `secondaryTextGround: 'page'` it is
  // `background.primary`, in light and dark only.
  const placeholderOnPage = pageSecondary.name === 'background.primary';
  put('field.placeholder', pickMinPass(textCands, pageSecondary.rgb, aimOf(cfg.secondaryMin)),
    placeholderOnPage
      ? `Form field placeholder ink — a readable hint, ${cfg.secondaryMin}:1 on background.primary, the same ink as text.secondary (not a sub-AA placeholder)`
      : `Form field placeholder ink — a readable hint, ${cfg.secondaryMin}:1 on \`background.secondary\` behind the transparent fill (not a sub-AA placeholder)`,
    pageSecondary.name, cfg.secondaryMin);

  // ---- track — a control's rail (#5196, owner decision 2026-12-19: family A, one name, Q2 B / Q3 A / Q4). Built like
  // `field`: a small group of control chrome, page polarity, the same leaf shape (`track.fill` beside `field.fill`).
  // One role, the mid-gray fill a slider's rail paints. It was `field.border.rest`, a BORDER token in a FILL slot, gated
  // on `background.secondary` alone, which measured 2.78–2.92:1 on `background.tertiary` in every light and dark mode.
  //
  // THE CONTRACT. A rail is a perceivable shape (SC 1.4.11), so it clears 3:1 against EVERY page surface step it can
  // sit on (`background.primary` / `.secondary` / `.tertiary`), AND the neutral selection ink that rides it (the
  // slider's bar and thumb, `interactive.neutral.indicator.rest`) clears 3:1 against it at rest. The floor is the
  // SC 1.4.11 number in every mode, high contrast included: the owner set it at 3:1, not at HC's `nonTextMin`. Hover
  // and pressed thumbs are momentary and carry no floor on the rail (owner Q3 A, the 12-18 switch ruling extended).
  //
  // THE PICK. Of the neutral steps that clear all four pairs, the one nearest the page, so the rail stays as light as it
  // can and the ink keeps the most room on it. `against` names the surface it measures lowest on;
  // the ink pair is the role's `alsoAgainst`, measured on the final colors by the sweep at the end of this function.
  // With no step clearing all four, the lightest that clears the page ships, the track's contract fails in the sweep and
  // the CLI exits non-zero (it blocks on any failed mode contract).
  //
  // No inverse twin: the slider is the only binder and has no inverse variant (`inverse-coverage.ts`).
  // Short names on purpose: the plugin bundle keeps identifiers, and its size budget is tight (#4233). `pickMinPass` over
  // the steps that clear all four is the lightest of them; with none, the lightest that clears the page, and the sweep fails the contract.
  const tMin = 3, tI = 'interactive.neutral.indicator.rest';   // the owner's 3:1, in every mode
  const tGs = [tI, 'background.primary', 'background.secondary', 'background.tertiary', ...(cfg.raised ? ['foreground.raised'] : [])].map((n) => [n, asGround(n, rgbByRole.get(n)!)] as const);
  const tOk = ramp.filter((c) => tGs.every(([, g]) => contrast(c.rgb, g) >= tMin));
  const tP = pickMinPass(tOk[0] ? tOk : ramp, baseRgb, tMin);
  const [tOn, tG] = tGs.slice(1).reduce((a, b) => (contrast(tP.rgb, b[1]) < contrast(tP.rgb, a[1]) ? b : a));
  put('track.fill', rated(tP, tG), `Control track — ${tMin}:1 on page surfaces and under its ink`, tOn, tMin);
  roleAt('track.fill').alsoAgainst = { against: tI, min: tMin };

  // The same four, for a field sitting on a dark hero / inverse band (#892). GENERATED against the
  // inverse ground and contrast-verified there — NOT a hand-mirrored twin, which is the technique the
  // block above rejects and this keeps rejecting. Every rule below is its page sibling's rule with the
  // ground swapped; nothing new is decided here.
  //
  // WHY FOUR AND NOT THE WHOLE FAMILY: the composition story above is unchanged, only re-pointed.
  // Focus still swaps to a ring — `inverse.border.focus` — validation to
  // `inverse.border.<semantic>`, disabled to `inverse.disabled.*`. What could NOT compose is the part that is
  // field-specific: the fill, the resting/hover boundary and the placeholder are gated against the
  // FIELD's own surface, and on a dark band that surface is a different colour.
  //
  // Tranche 1 is why this is first in #892's order: `checkbox`, `radio`, `switch` and `select` all
  // bind `field.*`, and until now a checkbox on an inverse band had no border, fill or placeholder
  // token to resolve to at all.
  // #1341 — the inverse field mirrors the page field: TRANSPARENT fill, border gated against the darkest
  // permissible inverse ground (`inverse.background.secondary`). Keeping the page/inverse mirror invariant
  // (#892: "every rule below is its page sibling's rule with the ground swapped") is why the inverse fill
  // moves too — a field is paint-less on the page AND on a dark band, framed by its border on either.
  putSurf('inverse.field.fill', cand(`${ns}.transparent`, BLACK), 'Form field fill on an inverse surface — transparent by default (no paint), the same paint-less field the page takes; the border frames it on the inverse band');
  // `-dir` throughout: on the page a stronger neutral steps toward the ink, and on the inverse band
  // that direction reverses. The same idiom the inverse interactive column already uses.
  const fieldInvGroundName = pageControls ? 'inverse.background.primary' : 'inverse.background.secondary';
  const fieldInvGroundRgb = pageControls ? asGround('inverse.background.primary', invRgb) : asGround('inverse.background.secondary', cfg.bgInverse.secondary.rgb);
  const fieldInvRest = pickMinPass(ramp, fieldInvGroundRgb, cfg.nonTextMin);
  put('inverse.field.border.rest', fieldInvRest, `Form field resting border on an inverse surface — the boundary of a transparent-fill field, a perceivable boundary (SC 1.4.11) at ${cfg.nonTextMin}:1 against \`${fieldInvGroundName}\`, the inverse band it is measured on`, fieldInvGroundName, cfg.nonTextMin);
  const fieldInvRestNum = neutral.find((s) => `${ns}.${r2p.neutral}.${s.key}` === fieldInvRest.path)!.num;
  put('inverse.field.border.hover', rated(walk(r2p.neutral, fieldInvRestNum, FIELD_HOVER_STEPS, -dir, guardFrom(contrast(fieldInvRest.rgb, fieldInvGroundRgb), fieldInvGroundRgb, cfg.nonTextMin)), fieldInvGroundRgb), `Form field hover border on an inverse surface — four ramp steps stronger than rest, gated at ${cfg.nonTextMin}:1 on \`${fieldInvGroundName}\`. A field draws no hover fill, so this border is its hover cue, with the pointer`, fieldInvGroundName, cfg.nonTextMin);
  put('inverse.field.placeholder', pickMinPass(textCands, asGround('inverse.background.secondary', cfg.bgInverse.secondary.rgb), cfg.secondaryMin), `Form field placeholder ink on an inverse surface — a readable hint, ${cfg.secondaryMin}:1 on \`inverse.background.secondary\` behind the transparent fill`, 'inverse.background.secondary', cfg.secondaryMin);

  // -------------------------------------------------------------- text (+ icon)
  // Ink. Built from a floor PROFILE so `text` (4.5:1) and `icon` can diverge: with
  // iconContrast '3:1' icons resolve against the WCAG 1.4.11 non-text floor for
  // secondary/tertiary/semantic — `primary` stays strong either way.
  type Spec = { key: string; r: Rated; desc: string; against: string; min: number; also?: AlsoAgainst };
  type Profile = { label: string; secondaryMin: number; tertiaryMin: number; semanticMin: number };
  const buildContent = (p: Profile, g: Ground): Spec[] => {
    const out: Spec[] = [];
    const T = (key: string, r: Rated, desc: string, against: string, min: number) => out.push({ key, r, desc, against, min });
    // `on` names the ground in the prose (#1623 DT/T-5): the inverse rows used to share the page rows'
    // text word for word, so a list of descriptions showed two identical lines for opposite grounds.
    const on = g.page ? '' : ' on an inverse surface';
    // TEXT gated below the body floor says what it may be used for (owner sign-off, #1623 DT/T-7): 3:1
    // is the WCAG floor for LARGE text only, so a 3:1 text role without the limit reads as body-safe.
    // Per mode — a high-contrast mode raises the same role to the body floor, and there the limit is
    // not true, so its sentence does not carry it. Icons are non-text (SC 1.4.11, 3:1) and carry none.
    const largeOnly = (pr: Profile, min: number): string =>
      pr.label === 'text' && min < BODY_TEXT_FLOOR ? `; ${LARGE_TEXT_ONLY}, below the ${BODY_TEXT_FLOOR}:1 body floor` : '';
    T('primary', g.page ? mainInk() : pickMostExtreme(textCands, g.base), `Primary ${p.label}${on} — strongest neutral`, g.baseName, cfg.primaryMin);
    T('secondary', pickMinPass(textCands, g.secondary.rgb, g.page ? aimOf(p.secondaryMin) : p.secondaryMin), `Secondary ${p.label}${on} — ${p.secondaryMin}:1 on ${g.secondary.label}`, g.secondary.name, p.secondaryMin);
    // The third tier is an icon's alone (#6693, owner Q-VB4 C): 3:1 is enough for an icon and too little for body text, and
    // at 4.5:1 a third text tier would be `secondary` again.
    if (p.label === 'icon') T('tertiary', pickMinPass(textCands, g.floor, p.tertiaryMin), `Tertiary icon${on} — ${p.tertiaryMin}:1 on ${g.floorLabel}`, g.floorName, p.tertiaryMin);
    // (disabled ink is the cross-cutting disabled.text / disabled.icon, not a per-family role.)
    // Bold semantic ink. Gated against the WORSE of the two grounds it is actually placed on: the
    // page floor AND its own subtle tint (`foreground.<r>-subtle`), which is where the alert/banner
    // and subtle-badge patterns put it (preview.ts alert + badge/info-subtle bind exactly this pair).
    //
    // WHY BOTH. The floor is the DARKEST supported page, so a light-mode floor bound the ink from
    // below and the tint came along for free — while the page stayed tinted. On a WHITE page the
    // floor drops (neutral.100 -> neutral.050), the ink relaxes a rung to 550, and the tint is
    // suddenly the harder ground: measured 4.01-4.27 against it, an AA text failure in the exact
    // pattern the tint exists for. It was never the floor's job to bound this — the two grounds are
    // independent, and gating on one while shipping on the other is what made the miss silent.
    // Measured across the corpus: 4 of 5 brands failed in light mode (ref-legacy, aurora, ref-standard, minimal —
    // every white-page member, plus the web start screen's own default brand), harbor passed only
    // because its warm off-white canvas held the floor high. Costs exactly one rung (550 -> 600),
    // light mode only; dark modes already cleared both. The ink also gets MORE legible on the page,
    // so nothing regresses. Contract-safe: this moves values, not names.
    // The tint is the ink's SECOND contracted pair (`alsoAgainst`, #5185), not only a constraint on the pick:
    // the sweep at the end of `resolveMode` measures it from the FINAL colours, so an override of the ink, or
    // of its tint, is re-rated on both grounds and warns on either. Before, an override was re-rated against
    // the floor alone, and an ink overridden under its tint shipped with no warning.
    for (const r of SEMANTICS)
      out.push({ key: r, r: semanticInkOn(r, p.semanticMin, g, p.label === 'text'), desc: `${r} ${p.label} — ${p.semanticMin}:1 on ${g.floorLabel} and on its own tint`, against: g.floorName, min: p.semanticMin, also: { against: g.tintRole(r), min: p.semanticMin } });
    // Muted semantic ink (the "quiet" variant) — GATED at the large-text / non-text bar
    // (`tertiaryMin`: 3:1 standard, 4.5:1 in HC), rated against the page it sits on.
    //
    // It used to ship UNGATED at a fixed rung (`min: 0`), which produced the one thing a contrast
    // system must not do: report loudly about a better value while staying silent about a worse one.
    // Pinning `text.danger` to 500 surfaces a FAILURE at 3.76, while muted sat at 3.23 with no badge
    // at all — the UI suppresses badges for ungated roles, so the absence read as "unmeasured" and
    // looked like a pass. Same page, same role family, same kind of text; only one was reporting.
    //
    // 3:1 rather than the 4.5 bold ink clears, and the measurement is the reason. Every light muted
    // in the corpus ALREADY clears 3 (min: harbor 3.16), so this moves no value today — it converts a
    // coincidence into a contract. At 4.5 it moves 24 of 25 light combos and halves muted↔bold
    // separation from **1.45–1.78** to 1.21–1.48, which erases the visual distinction the role exists
    // to provide: a "quiet danger" that reads as loud as the loud one is not worth emitting. So the bar
    // is the one that matches how the role is actually used (large text and non-text accents), and
    // the studio LABELS it as such rather than leaving the promise implicit.
    //
    // That range said "~1.73" until #578 re-measured it. The floor is **ref-standard/brand at 1.45**, not
    // 1.73, so the headroom over the 4.5 option's 1.48 ceiling is a hair rather than the comfortable
    // gap the old number implied — the ordering that decided the bar survives, the margin does not.
    // Two traps for whoever re-checks this, both of which caught a previous pass:
    //   1. Measure bold-against-muted DIRECTLY. The tempting probe — subtracting the two page-contrast
    //      ratios — is a different quantity and reads 2.15–3.05 on the same corpus. Easy to conflate.
    //   2. These are the 25 LIGHT `text` combos, the set the option table compares. Widen to `icon` or
    //      to every mode and the floor drops to 1.16 (aurora/light/icon.danger; hc-dark worst overall),
    //      which is why test.ts (10d) quotes 1.16 — a different scope, not a contradiction. Neither
    //      figure is wrong; a separation number without its scope is unusable.
    //
    // Gating also fixes a second bug the fixed rung hid: muted ignored HC entirely — identical in
    // light and hc-light (ref-legacy: 3.85 in both) — because a fixed step cannot respond to a raised bar.
    // Reading `tertiaryMin` makes HC escalate it to 4.5 like every other gated ink.
    //
    // Enforced only over a see-through background (`semanticInkOn`, #5792), where the two did collide. Elsewhere nothing
    // prevents a flat ramp from floating both onto the same rung; test.ts asserts the separation corpus-wide instead, so
    // a collision surfaces as a failure rather than needing speculative machinery now (cf. the L-01
    // distinctness note on interactive states above, which needed the mechanism because it HAD
    // collided).
    //
    // OPT-IN (#5185 slice B, owner 2026-12-08): no component reads a subtle ink, so a brand that does not set
    // `statusSubtleInks` emits none of them, page or inverse, text or icon. The tints they were measured beside
    // (`foreground.<r>-subtle`) are fills and stay.
    if (theme.statusSubtleInks) for (const r of SEMANTICS)
      T(`${r}-subtle`, rated(chromatic(r2p[r], g.mutedStep, g.base, p.tertiaryMin), g.base), p.label === 'text'
        ? `Muted ${r} text — ${p.tertiaryMin}:1 on ${g.baseName}${largeOnly(p, p.tertiaryMin)}`
        : `Muted ${r} ${p.label} — low-emphasis accent, ${p.tertiaryMin}:1 on ${g.baseName}`, g.baseName, p.tertiaryMin);
    // on-* pairs (ink on a solid fill) — AA on a vivid fill. `on-action` / `on-disabled`
    // are retired: the ink on an interactive fill is interactive.<color>.on-fill, and the
    // ink on a disabled fill is disabled.on-fill (docs/20 §16).
    //
    // PAGE ONLY, and the exclusion is structural rather than a judgment about likelihood (#892):
    // `text.on-brand` is ink on a solid brand FILL, and the fill is its own ground — a brand-filled
    // badge inside a dark hero is still brand-filled, so the ink does not change. The case where a
    // fill DOES change on an inverse ground is already covered one tier over, by
    // `inverse.interactive.<palette>.on-fill`. There is no `on-inverse` to be absent from the inverse
    // pass any more (#1140): the context is the `inverse.` prefix on the pass's whole output, which is
    // the same argument stated by the taxonomy instead of by an exception.
    if (g.page) {
      for (const r of SEMANTICS)
        T(`on-${r}`, onColor(asGround(`foreground.${r}`, fills[r]!.rgb)), `${p.label.charAt(0).toUpperCase()}${p.label.slice(1)} on a solid ${r} fill — ${onMin}:1`, `foreground.${r}`, onMin);
    }
    // link (interactive text) + states — no disabled.
    //
    // Link ink derives its OWN step on the action palette at THIS profile's ink bar. It used to
    // reuse `actionRest` — the literal button-fill object — which made a text role's legibility an
    // accident of how the FILL happened to be gated (#352). Same anchor, so a link still reads as
    // the brand's action colour; different floor, because ink and a fill are different contracts.
    //
    // Two consequences worth naming: relaxing the fill toward its anchor can no longer drag link
    // text below AA, and `icon.link.*` now honours `iconContrast` for its COLOUR and not merely
    // its reported min — previously the lever moved the number while the ink stayed text-gated.
    //
    // Clamped, not `exact`: an authored `actionAnchorStep` pins a FILL step, and inheriting that
    // pin here would let a deliberate fill choice silently push link text below its floor. A link
    // colour is overridable in its own right.
    // The link palette (#1496). Links DEFAULT to following the action palette — `theme.linkPalette`
    // resolves to `roleToPalette.action` (= `r2p.action`, a `roleColors.action` rebase included, #1895)
    // when the `linkPalette` lever is unset, so `linkFollowsAction` is
    // true and the derivation below is byte-identical to pre-#1496 (same `r2p.action` name, same anchor
    // path). A brand that sets `linkPalette` decouples links onto another palette (primary / neutral / a
    // custom accent). When decoupled we use the palette's own baseline anchor (`theme.linkAnchorStep`),
    // NOT the action's per-mode anchor (`paAnchor` folds in `modeAnchors.<mode>.primary`, which is an
    // action-column pin and has no meaning for a decoupled link palette). The floor guard below still
    // rates the link ink up to its contract regardless of palette (the a11y floor always holds).
    const linkPal = theme.linkPalette;
    const linkFollowsAction = linkPal === r2p.action;
    const linkAnchor = linkFollowsAction ? (paAnchor ?? strongEnd(g.dir)) : theme.linkAnchorStep;
    // The page link also clears every surface it is placed on (#2817, `INK_SURFACES` above).
    const linkBase = g.page
      ? chromatic(linkPal, linkAnchor, g.floor, p.semanticMin, false, inkSurfaceRgbs(), [], inkSurfaceMin(p.semanticMin))
      : chromatic(linkPal, linkAnchor, g.floor, p.semanticMin);
    // Guarded (#557) at the profile's OWN semanticMin — so `icon.link.*` under iconContrast '3:1'
    // is verified at 3, and `text.link.*` at the text bar, each against the floor `put` uses.
    const linkFloor = guardFrom(contrast(linkBase.rgb, g.floor), g.floor, p.semanticMin);
    const linkGuard = g.page ? withQuiet(linkFloor) : linkFloor;
    // The engaged link states walk the action ramp by PERCEPTUAL interval, not a fixed rung count
    // (#1486): each is the Nth step that clears the floor AND is ≥ `LINK_STATE_DE` from the one before.
    // Depth order rest → hover → pressed → visited: hover (1st) and pressed (2nd) are the even
    // engagement ladder (a link's rest → hover → pressed, mirroring a button), and visited (3rd) sits
    // beyond as the deepest, most-settled state. `focused` is a colour no-op (the ring carries focus).
    //
    // The perceptual ladder is preferred, but on a link base pinned so near the ramp extreme that the
    // ramp cannot supply three perceptually-separated floor-clearing steps (a near-black brand's action
    // ramp, or an HC mode's high floor), the wider walk can land two states on the SAME rung. There the
    // ladder falls back to the plain floor-clearing walk for ALL THREE — the pre-#1486 behaviour, whose
    // Nth-floor-clearing-step counting is distinct by construction — so the states never collide. The
    // strong perceptual promise is thus kept wherever the ramp affords it and gracefully relaxed to
    // "distinct + floor-clearing" where it does not; the docs/34 gate asserts the strong promise on the
    // shipping corpus (real ramps) and distinct+floor on every stress fixture.
    const linkNum = linkBase.num;
    const perc = {
      hover: walk(linkPal, linkNum, 1, g.dir, linkGuard, LINK_STATE_DE),
      pressed: walk(linkPal, linkNum, 2, g.dir, linkGuard, LINK_STATE_DE),
      visited: walk(linkPal, linkNum, 3, g.dir, linkGuard, LINK_STATE_DE),
    };
    const plainLink = {
      hover: walk(linkPal, linkNum, 1, g.dir, linkGuard),
      pressed: walk(linkPal, linkNum, 2, g.dir, linkGuard),
      visited: walk(linkPal, linkNum, 3, g.dir, linkGuard),
    };
    // Distinctness is compared by PATH (the emitted step key) — a `walk` result is a `Cand` with no
    // `num` field, and the base is a `RatedNum`; the path is the identity both share.
    const allDistinct = (o: { hover: Cand; pressed: Cand; visited: Cand }) =>
      new Set([linkBase.path, o.hover.path, o.pressed.path, o.visited.path]).size === 4;
    const spaced = allDistinct(perc) ? perc : plainLink;
    // HOVER AND PRESSED GO THE SAME WAY (#5976, owner Q-BL2.6 A), as a button's do (`statePair`). Only where the ramp runs out and
    // the two land on opposite sides of the resting link: all three states take the side with room for three, spaced to be seen,
    // away from the page first. Where neither side has that room, the steps furthest apart win on either side, so hover still shows; a
    // side with only two gives them to hover and pressed, and visited comes from the other. A state the brand spaces itself
    // (`linkStateRungs`) leaves the ladder as it was.
    const linkLadder = ((): typeof spaced => {
      const pal = palOf(linkPal), ramp = must(ramps.get(pal), `palette '${pal}'`), numOf = (c: Cand): number => must(ramp.find((x) => `${ns}.${pal}.${x.key}` === c.path), c.path).num;
      if (theme.linkStateRungs || (numOf(spaced.hover) - linkNum) * (numOf(spaced.pressed) - linkNum) > 0) return spaced;
      const guard: { surf: RGB; min: number; seen?: RGB[] } | undefined = linkGuard;
      const holds = (c: RGB): boolean => !guard || (contrast(c, guard.surf) >= guard.min && (guard.seen ?? []).every((x) => contrast(c, x) >= Math.min(guard.min, BODY_TEXT_FLOOR)));
      const at = (x: Step): Cand => cand(`${ns}.${pal}.${x.key}`, x.rgb);
      const sides = [g.dir, -g.dir].map((d) => ramp.filter((x) => (x.num - linkNum) * d > 0 && holds(x.rgb)).sort((a, b) => d * (a.num - b.num)));
      for (const room of sides) {
        const seen: Step[] = [];
        for (const x of room) if (seen.length < 3 && deltaE2000(x.rgb, seen.length ? seen[seen.length - 1]!.rgb : linkBase.rgb) >= LINK_STATE_DE) seen.push(x);
        if (seen.length === 3) return { hover: at(seen[0]!), pressed: at(seen[1]!), visited: at(seen[2]!) };
      }
      // Neither side has three that far apart: of every way to go one way, take the one whose closest two colors are furthest apart.
      let best: { own: Step[]; gap: number } | undefined;
      for (const [i, room] of sides.entries()) for (const [j, h] of room.entries()) for (const [k, p] of room.entries()) if (k > j) for (const v of room.length > 2 ? room.slice(k + 1) : sides[1 - i]!) {
        const own = [h, p, v], all = [linkBase.rgb, ...own.map((x) => x.rgb)];
        const gap = Math.min(...all.flatMap((x, n) => all.slice(n + 1).map((y) => deltaE2000(x, y))));
        if (!best || gap > best.gap) best = { own, gap };
      }
      if (best) return { hover: at(best.own[0]!), pressed: at(best.own[1]!), visited: at(best.own[2]!) };
      return spaced;
    })();
    // Per-state override (#1510). A brand can pin how far an engaged state steps from the resting link: a
    // set `linkStateRungs.<st>` is a RUNG COUNT, walked the SAME way `plainLink` is — the plain
    // floor-clearing walk along the ground's own direction (`g.dir`), so it composes across all four link
    // families and both mode families and reflects inward at a ramp end. It BYPASSES the #1486 ΔE
    // auto-spacing for that state (the brand is spacing it by hand) but keeps the floor clamp (`linkGuard`),
    // so an override can respace a link but never drop it below its 4.5:1 contract. An unset state keeps the
    // tuned ladder; `rest`/`focused` are the resting link, unaffected.
    const linkRungs = theme.linkStateRungs;
    const engaged = (st: 'hover' | 'pressed' | 'visited'): Cand =>
      linkRungs?.[st] !== undefined ? walk(linkPal, linkNum, linkRungs[st]!, g.dir, linkGuard) : linkLadder[st];
    const linkStateCand = (st: typeof LINK_STATES[number]): Cand =>
      st === 'rest' || st === 'focused' ? linkBase : engaged(st);
    for (const st of LINK_STATES)
      T(`link.${st}`, rated(linkStateCand(st), g.floor), `Link ${p.label}${on} — ${st}, ${p.semanticMin}:1 on ${g.floorLabel}`, g.floorName, p.semanticMin);
    return out;
  };

  const textProfile: Profile = { label: 'text', secondaryMin: cfg.secondaryMin, tertiaryMin: cfg.tertiaryMin, semanticMin: cfg.actionMin };
  const iconProfile: Profile = theme.iconContrast === '3:1'
    ? { label: 'icon', secondaryMin: cfg.nonTextMin, tertiaryMin: cfg.nonTextMin, semanticMin: cfg.nonTextMin }
    : { ...textProfile, label: 'icon' };

  // THE TWO GROUNDS (#892). The inverse one is the page one with each field's structural analogue
  // substituted, and nothing else — which is what lets the same 17 roles be GENERATED for the dark
  // band rather than authored, and is the argument for covering all 17 rather than a demonstrated
  // subset. Each substitution, and why it is the analogue and not a guess:
  //
  //   floor  — the page floor is `base + dir*50`, one step off the base in the page's direction. The
  //            inverse ladder's `secondary` is exactly that, one step off the inverse base in the
  //            inverse direction. Same construction, different ladder.
  //   dir    — reversed. A stronger neutral steps darker on a light page and lighter on a dark band.
  //   tint   — `inverse.foreground.<r>-subtle`, added in step 3 precisely so this field has a value.
  //            It is the second ground `semanticInkOn` gates against; without it the inverse status
  //            inks would gate on one ground while the page ones gate on two.
  //   muted  — mirrored across the ramp (`1000 - step`), the same way the tint step is. `chromatic`
  //            still gates the result, so the mirror is a starting point rather than a promise.
  //
  // Both passes run for every brand. The second used to be gated by the `inverse` lever; #895 removed
  // it, so the inverse content set is now as unconditional as the page one.
  // `pageSecondary` (the ground `text.secondary` is fitted on) is defined above `field.placeholder`, which shares it.
  const pageGround: Ground = { base: baseRgb, baseName: 'background.primary', floor: floorRgb, floorName: cfg.floorName, floorLabel: cfg.floorLabel, secondary: pageSecondary, dir, tint: subtleTintShown, tintRole: (r) => `foreground.${r}-subtle`, mutedStep, page: true };
  const inverseGround: Ground = { base: invRgb, baseName: 'inverse.background.primary', floor: invFloorRgb, floorName: 'inverse.background.secondary', floorLabel: 'inverse.background.secondary', secondary: { rgb: invFloorRgb, name: 'inverse.background.secondary', label: 'inverse.background.secondary' }, dir: -dir, tint: (r) => [asGround(`inverse.foreground.${r}-subtle`, subtleTintInverse(r).rgb)], tintRole: (r) => `inverse.foreground.${r}-subtle`, mutedStep: 1000 - mutedStep, page: false };

  for (const s of buildContent(textProfile, pageGround)) { put(`text.${s.key}`, s.r, s.desc, s.against, s.min); if (s.also) roleAt(`text.${s.key}`).alsoAgainst = s.also; }
  for (const s of buildContent(iconProfile, pageGround)) { put(`icon.${s.key}`, s.r, s.desc, s.against, s.min); if (s.also) roleAt(`icon.${s.key}`).alsoAgainst = s.also; }

  // The inverse content set — 17 roles per family, `inverse.` + the page name (Rule 1).
  //
  // THESE TWO FAMILIES ARE WHY `on-inverse` HAD TO GO, and the argument is worth keeping because it
  // reverses one #892 made in good faith. `text.on-inverse.*` kept the `on-` prefix on the grounds
  // that `on-` means "ink on the named ground" and a dark band IS a ground, so these are the sixth
  // member of the `on-brand`/`on-danger`/… family. That reading is defensible in isolation and wrong
  // in the tree: `on-brand` names a FILL that ink sits on and has no non-`on-` twin, whereas the
  // inverse band is a whole CONTEXT with a fill, a border, a field and an interactive column of its
  // own — none of which is ink, and none of which could ever be spelled `on-inverse.*` without
  // calling a fill ink (the exact defect #891 fixed one tier over). One context cannot be marked two
  // ways depending on whether the role beneath it happens to be ink, so the marker is the prefix and
  // `on-` is left meaning ink-on-a-ground exclusively (Rule 2). (#1140)
  //
  // The value does not move — same `pickMostExtreme` against the same ground — only the path.
  for (const s of buildContent(textProfile, inverseGround)) { put(`inverse.text.${s.key}`, s.r, s.desc, s.against, s.min); if (s.also) roleAt(`inverse.text.${s.key}`).alsoAgainst = s.also; }
  for (const s of buildContent(iconProfile, inverseGround)) { put(`inverse.icon.${s.key}`, s.r, s.desc, s.against, s.min); if (s.also) roleAt(`inverse.icon.${s.key}`).alsoAgainst = s.also; }

  // THE FIELD'S CARET (#5564, owner decisions D3 and the name, 2026-12-21): the text insertion point, a filled bar, so it
  // takes a fill-scoped role in the field group rather than a text role. Its value IS the resolved `text.primary`
  // (#3397 A, `caret-color: currentColor`), read off that role so the two cannot part; only its contract is its own,
  // `text.primary`'s bar on the ground the field's border is gated on. An override follows through `withCaretTwin`.
  for (const [p, g, on] of [['', fieldGroundRgb, fieldGroundName], ['inverse.', fieldInvGroundRgb, fieldInvGroundName]] as const)
    put(`${p}field.caret`, rated({ path: roleAt(`${p}text.primary`).path, rgb: rgbByRole.get(`${p}text.primary`)! }, g),
      `Form field caret${p && ' on an inverse surface'} — the text insertion point, the same color as \`${p}text.primary\`, ${cfg.primaryMin}:1 on \`${on}\` behind the transparent fill`, on, cfg.primaryMin);

  // ------------------------------------------------------------------- borders
  // Neutral (primary/secondary/tertiary), semantic, and the focus ring; the inverse
  // set is `inverse.border.*` below. In HC the border targets escalate — borders
  // carry structure when surfaces flatten.
  // On a tinted page (#5976) never under the target: a cyan tint's nearest step was 1.31:1, too faint beside a white card.
  put('border.primary', pickClosest(ramp, baseRgb, cfg.borderTarget, cfg.tintedPage ? cfg.borderTarget : 0), `Default border — decorative, ${cfg.tintedPage ? 'at least ' : '~'}${cfg.borderTarget}:1`, 'background.primary', 0);
  // THE LADDER IS TWO DECORATIVE RUNGS, THEN THE FIRST ACCESSIBLE ONE (#2569, owner decision Q259 C).
  //
  // `secondary` is decorative and UNFLOORED: ~2:1 against the page in light and ~2.4:1 in dark, around step 300 on
  // a typical ramp. It carried a hard `nonTextMin` floor from #1745 (Badge's subtle neutral edge), and that
  // floor is what put a 100 → 400 jump between the first two rungs. The contract moved with the edge: Badge
  // binds `border.tertiary` now, so nothing that needs 3:1 is drawn in `secondary`. HC keeps its escalated
  // target (`borderTarget * 2.2`), clamped to what the ramp offers, and its description drops "decorative"
  // there (owner Q270.6): at ~9.9:1 the word misdescribes the edge.
  put('border.secondary', pickClosest(ramp, baseRgb, cfg.borderSecondaryTarget), `Stronger border / divider — ${cfg.kind === 'hc' ? '' : 'decorative, '}~${+cfg.borderSecondaryTarget.toFixed(2)}:1`, 'background.primary', 0);
  // `tertiary` is the FIRST ACCESSIBLE BORDER: it clears `nonTextMin` (3:1, HC's own 4.5:1) on the surfaces a form
  // field's resting border does (#6691, owner Q-BT1 A), so a boundary that has to be perceived (SC 1.4.11) and a field
  // beside it read as one weight. Those are the page and `background.secondary` (the page alone where a brand measures its
  // controls there), and in dark the second and third card surfaces and a lifted panel too. It cleared all six page
  // and card surfaces before (#2498), and in light the darkest, step 100, made it heavier than a field.
  // In the standard modes the target IS the floor, so the pick is the quietest step that clears it on each; HC keeps its
  // escalated target and clamps to the strongest step, which clears the floor on HC's flat grounds trivially.
  //
  // Contracted twice, because one pair cannot name every surface: against the page (the `against` every border names),
  // and, as `alsoAgainst`, against whichever of the others it measures LOWEST on. A brand whose ramp cannot clear one
  // is named by the contrast sweep there. `test.ts` (#6691) types the surfaces out, never reading this list.
  const edgeGrounds = [fieldGroundName, ...(cfg.family === 'dark' ? ['foreground.secondary', 'foreground.tertiary'] : []), ...(cfg.raised ? ['foreground.raised'] : [])]
    .map((k) => ({ k, rgb: asGround(k, rgbByRole.get(k)!) }));
  const borderTertiary = pickClosest(ramp, baseRgb, cfg.borderTertiaryTarget, cfg.nonTextMin, edgeGrounds.map((g) => g.rgb));
  put('border.tertiary', borderTertiary, `Accessible border — the first edge that clears ${cfg.nonTextMin}:1 (SC 1.4.11) on the surfaces a form field's border does`, 'background.primary', cfg.nonTextMin);
  roleAt('border.tertiary').alsoAgainst = {
    against: must(edgeGrounds.map((g) => ({ k: g.k, r: contrast(borderTertiary.rgb, g.rgb) })).sort((a, b) => a.r - b.r)[0], 'border.tertiary: an edge ground').k,
    min: cfg.nonTextMin,
  };
  // THE TRANSPARENT EDGE (#5637, owner option B and the name, 2026-12-22). A box that draws a border in some variants or
  // states and none in others keeps one size by laying out a transparent border where it draws none (#4599), CSS's
  // `border-color: transparent`. Alpha 0 in every mode, high contrast included: it is a width, never an edge to see. It
  // aliases the alpha-0 primitive `field.fill` does. No inverse twin (`inverse-coverage.ts`), and no override: every
  // palette step is opaque, so an override would draw a border on each box this token leaves without one.
  putSurf('border.transparent', cand(`${ns}.transparent`, BLACK), 'Transparent border — holds the width of a border on a box that draws none in this variant or state, so its size does not change when a border appears. Never visible, in any mode');
  // #1782 — THE THREE FIELD STATUS BORDERS ALSO CLEAR THE FIELD'S OWN GROUND. `text-field`, `textarea` and
  // `select` swap their border to `border.danger` / `border.warning` / `border.success` for a non-default
  // status, so the border is drawn against `background.secondary` (the darkest permissible field ground,
  // `field.border.rest`'s own ground since #1341) as well as the page. The extra ground takes the role's OWN floor
  // (`nonTextMin`: 3 in light/dark, 4.5 in HC), the same bar `field.border.*` holds on its ground; in HC that is an
  // OWNER DECISION (2026-09-29), not a WCAG requirement.
  //
  // THE HOVER WASH IS NOT A GROUND (#5212, owner 2026-12-09). #1782 also composited the field's hover wash
  // (`interactive.neutral.overlay.hover`) over each ground and held the border to 3:1 there. Under SC 1.4.11 a text
  // input's adjacent color is the background outside it, and a wash inside the field does not change that contrast
  // (Understanding 1.4.11); fields have drawn no hover wash since #2926 in any case. So the field statuses are rated
  // on the contrast floor like every other status border (rule 4 below), plus the inset here.
  //
  // `test.ts` (#5212 block) gates the RESULT from literal steps, never from this list.
  const FIELD_STATUS_BORDERS: readonly Role[] = ['danger', 'warning', 'success'];
  const fieldInsetRgb = asGround('background.secondary', cfg.bg.secondary.rgb);
  // Under a 'page' interactive ground (#3339) a field never sits on the inset, so its status borders clear the page
  // only: `ctlFloorRgb()` is the page there.
  const fieldStatusGrounds: RGB[] = [...(pageControls ? [] : [fieldInsetRgb]), ...liftedGrays];
  // #1782 DECISION 2 (owner, 2026-09-29) — A STATUS BORDER NEVER TAKES THE FOCUS RING'S COLOUR. A field swaps
  // its border to `border.focus` when focused and to its status border when validated, on the same edge, so
  // the two must read as different states. Where the danger palette IS the action palette (Ref Legacy: `red` for
  // both), the #1782 move put ref-legacy dark `border.danger` on red.450 — the step `border.focus` already held —
  // and an errored field was indistinguishable from a focused one by its edge. So the focus ring is
  // resolved FIRST and passed to the three field status borders as `avoid`: the pick moves at least one
  // ramp step off it, to the nearest step that still clears every ground above. Applied to all three, not
  // danger alone: warning and success share the focus ring's ramp wherever a brand maps them onto the
  // action palette, and in wireframe EVERY chromatic role collapses onto the neutral ramp. Compared against
  // the value `border.focus` will carry (`asGround`, so a brand override of the ring is honoured).
  // `test.ts` (`a11y(#1782) status ≠ focus`) gates the resolved hexes, not this list.
  // In HC the ring is `actionRest`, unless #4604 moved it off the action palette: then it is that ring at HC's bar.
  // A menu item draws its ring inside its own highlight (#5483): the raised panel under the 10% hover wash. The ring clears
  // 3:1 there too, a ground no surface role names. Left out where the brand has no hover fill, and so no highlight.
  const highlight = theme.outlineInteraction === 'none' ? []
    : [composite(asGround('foreground.raised', rgbByRole.get('foreground.raised')!), cfg.family === 'light' ? BLACK : WHITE, emittedAlpha(OUTLINE_WASH_DEFAULTS.neutral.hover / 100, theme.colorFormat))];
  const actionRing = hc ? rated(actionRest, baseRgb) : focusRing(baseRgb, highlight);
  // Where Delete stepped away from Save, its quiet background moved with it, so the ring on a danger Banner's dismiss clears that too (#5976).
  const steppedQuiet = dangerStep !== undefined && quietFill('danger') ? subtleTintShown('danger') : [];
  const focusBorder = ringPalette === r2p.action ? actionRing : movedRing(baseRgb, [...steppedQuiet, ...FOCUS_RING_GROUNDS.flatMap((g) => {
    // #4604 review S2: the moved ring keeps every ground the action-palette ring cleared at the non-text floor, so moving
    // the hue never costs a ground the ring sat on before (the `sits_on` the sidecar publishes).
    const c = rgbByRole.get(g);
    return c && contrast(actionRing.rgb, asGround(g, c)) >= cfg.nonTextMin ? [asGround(g, c)] : [];
  })]);
  const focusAvoid = [asGround('border.focus', focusBorder.rgb)];
  // STATUS BORDERS (#5185 rule 4, owner #5194 2026-12-09; #5212, owner 2026-12-09) take the LOWEST step that clears
  // `nonTextMin` on the CONTRAST FLOOR, the ground every ink is rated against (`semanticInkOn`), and on the page. #5193
  // rated them on the page alone, which let light `border.info` land on 400: 3.28:1 on the page but 2.70 on
  // `background.secondary`, where banners and badges also sit. A border that clears the floor clears the page and
  // every lighter tier. The three field statuses rate on the control floor (`ctlFloorRgb`: the page under a 'page'
  // interactive ground, #3339) and the field's inset (above). Walked from the end nearest the page (`lowestStep`); the
  // pick then goes through `chromatic` as an anchor that clears, so the focus-ring avoid (#1782) and wireframe's
  // greyscale still apply. `border.brand` keeps its 500 anchor, rated on the page as before.
  for (const r of SEMANTICS) {
    const field = FIELD_STATUS_BORDERS.includes(r);
    if (r === 'brand') {
      put('border.brand', rated(chromatic(r2p[r], 500, baseRgb, cfg.nonTextMin, false, panel), baseRgb), `brand border — SC 1.4.11 non-text contrast, ${cfg.nonTextMin}:1`, 'background.primary', cfg.nonTextMin);
      continue;
    }
    const ground = field ? ctlFloorRgb() : floorRgb;
    const grounds = field ? [baseRgb, ...fieldStatusGrounds] : [baseRgb];
    const anchor = lowestStep(r2p[r], ground, cfg.nonTextMin, dir, grounds) ?? 500;
    // Reported against the page TIER the floor sits on (a border's `against` names a role, which the floor's palette step
    // is not), measured on that role's value. In light and dark the two are the same color; in HC the floor is the
    // family's standard floor and the tier is HC's flat page, so the pick is stricter than the pair it reports.
    const label = field ? ctlFloorLabel() : cfg.floorLabel;
    put(`border.${r}`, rated(chromatic(r2p[r], anchor, ground, cfg.nonTextMin, false, grounds, field ? focusAvoid : []), asGround(label, rgbByRole.get(label)!)),
      `${r} border — SC 1.4.11 non-text contrast, ${cfg.nonTextMin}:1 on ${label}`, label, cfg.nonTextMin);
  }
  // The default ring adapts against the page in the STANDARD modes; in HC it keeps `actionRest` (#1336).
  // HC already made the default ring respond — `actionRest` is gated at the escalated HC fill bar
  // (`actionMin` 7:1) and so already resolves a dark ring on the white HC page and a light one on the
  // black HC page, reproducing real-Ref Legacy's own hand-authored HC focus EXACTLY (no `REF_LEGACY_KNOWN_DIVERGENCES`
  // row for the HC modes, until #4604 took the reference brand's ring off its red: see `ringPalette` above, and the
  // rows it added). What was broken was only the standard modes, where `actionRest` is gated at
  // the 3:1 fill floor the anchor cleared on both the light and the dark page, so it stayed pinned. So
  // the fix is scoped to exactly what was inert: `focusRing` re-derives the standard-mode ring against
  // the page at `actionMin`, leaving the HC ring — already correct, already at max contrast, already
  // Ref Legacy-faithful — untouched. (The inverse ring below has no such Ref Legacy-authored HC pick to preserve and
  // was frozen in HC too, so it takes `focusRing` in every mode.)
  put('border.focus', focusBorder, `Focus ring color (keyboard focus) — SC 1.4.11 non-text contrast, ${cfg.nonTextMin}:1 on background.primary`, 'background.primary', cfg.nonTextMin);

  // The inverse edge set. Same rules, inverse ground: the neutrals keep their decorative targets, the
  // semantics keep the SC 1.4.11 floor (#892 step 5).
  //
  // `border.inverse.default` USED TO SIT HERE AND #1140 DROPPED IT. It was `pickClosest(ramp, invRgb,
  // cfg.borderTarget)` — character for character the derivation of `inverse.border.primary` just
  // below, so the two were byte-identical in every mode of every corpus brand, verified on aurora
  // before removal. It existed because #891 promoted the `border.inverse` LEAF to a group and named the
  // promoted leaf `default` (following `text.link.default`, `rest` since #4165), and then #892 added the seven remaining
  // roles including a `primary` that meant the same thing. Two names for one value is the shape a
  // picker cannot explain, so `primary` survives — it is the name the other three ladders use — and
  // `default` gets a DEPRECATIONS entry pointing at it.
  put('inverse.border.primary', pickClosest(ramp, invRgb, cfg.borderTarget), `Default border on an inverse surface — decorative, ~${cfg.borderTarget}:1`, 'inverse.background.primary', 0);
  put('inverse.border.secondary', pickClosest(ramp, invRgb, cfg.borderTarget * 2.2), 'Stronger border / divider on an inverse surface', 'inverse.background.primary', 0);
  put('inverse.border.tertiary', pickClosest(ramp, invRgb, cfg.borderTarget * 2.2 * 2.2), 'Strongest border / divider on an inverse surface — stronger than inverse.border.secondary', 'inverse.background.primary', 0);
  for (const r of SEMANTICS)
    put(`inverse.border.${r}`, rated(chromatic(r2p[r], 500, invRgb, cfg.nonTextMin), invRgb), `${r} border on an inverse surface — SC 1.4.11 non-text contrast, ${cfg.nonTextMin}:1`, 'inverse.background.primary', cfg.nonTextMin);
  // The same ring as `border.focus`, for when it is drawn on an inverse surface. One ring cannot serve
  // both grounds: measured against `inverse.background.primary`, the page-gated ring scored 3.46
  // (light) / 5.24 (dark) but **2.09 (hc-light) / 2.40 (hc-dark)** — it failed SC 1.4.11 worst in
  // exactly the two modes that exist to serve users who most depend on seeing focus. A ring gated
  // against one ground and painted on another is the same shape of bug as #63 (ink gated on the page,
  // placed on a tint) and #570 (a fixed rung that could not answer a raised bar): the gate measured a
  // contrast the role was never asked to survive.
  //
  // Gated at `cfg.nonTextMin` against the INVERSE surface — deliberately NOT `inverse.border.primary`'s
  // `cfg.borderTarget` above, which is decorative. This is a focus indicator first and an inverse token
  // second, so it keeps the accessibility floor its non-inverse sibling has; copying the neighbouring
  // inverse border wholesale would silently pick the weaker gate. (#573)
  //
  // DERIVED THROUGH `focusRing` AGAINST THE INVERSE BAND, IN EVERY MODE (#1336). The band inverts with
  // the mode (near-black in light, near-white in dark, pure extremes in HC), and the ring now inverts
  // with it: DARK on the light band (dark mode / hc-dark), light on the dark band (light mode / hc-light).
  // Before this it ran through `chromatic` against the band but at `nonTextMin` (3:1), a bar the authored
  // anchor cleared in every mode — so it stayed frozen to the brand action step, HC included (the audited
  // "HC non-response"). `focusRing` raises that bar to `actionMin`, which is what forces the pick to move
  // per band. Unlike the default ring above, the inverse ring takes `focusRing` in HC too: it has no
  // real-Ref Legacy-authored HC value to preserve (the Ref Legacy fixture carries no inverse focus), and its HC response
  // was exactly what the issue asked to fix. The pick is still anchored but not `exact` (#331/#573): a pin
  // describing the brand action colour on the page cannot answer a band of the opposite lightness.
  //
  // THIS IS THE ONE INVERSE ROLE A COMPONENT DEF BINDS BY NAME (`focus-ring`, via the `surface=inverse`
  // rewrite — docs/20 §9.11), so it is the path a rename has to land cleanly on more than any other.
  put('inverse.border.focus', ringPalette === r2p.action ? focusRing(invRgb) : movedRing(invRgb),
      `Focus ring color on inverse surfaces (keyboard focus) — SC 1.4.11 non-text contrast, ${cfg.nonTextMin}:1 on inverse.background.primary`, 'inverse.background.primary', cfg.nonTextMin);

  // ---- per-mode colour override layer (Phase A1) ----
  // A brand may repoint a resolved role at an EXISTING primitive step in ANY palette (no raw
  // colours). Overrides live only on the customizable modes (light/dark) — `theme.overrides`
  // carries none for the generate-only modes. Each override re-derives the role's contrast
  // against its own `against` surface and WARNS (never blocks) when a hand-tuned pick fails the
  // role's contrast min: the generated baseline always passes; a failing tuned override still
  // applies + emits, recorded as a warning. A role absent in this mode is skipped (roles vary by
  // mode). A malformed ref (unknown palette / step) is a hard error, and so is a GROUND — see below.
  //
  // The ground set, read off the tree that was just built — see `engineGrounds`.
  const groundRoles = engineGrounds(roles);
  const groundDependents = (g: string): number => groundDependentsOf(roles, g).length;
  const warnings: OverrideWarning[] = [];
  // Which roles an override actually moved. Tracked rather than read back off `theme.overrides`
  // because a ref naming a role absent in this mode is skipped, so the input and what applied are not
  // the same set.
  const overridden = new Set<string>();
  const autoRing: Record<string, string> = {};
  const ov = withCaretTwin(withFillStateTwins(withIndicatorTwins(withIconTwins(withSelectedTwin(withRaisedTwin(theme.overrides?.[mode], raisedAs === 'card'), cfg.family, cfg.kind === 'hc'), roles, theme.iconContrast), roles, subtleEdge)));
  // A brand glass role (#3073) is put after this layer, from its source's final color, so an override aimed at one
  // would be skipped as "absent in this mode" without a word. Refused instead, pointing at the source.
  for (const key of Object.keys(ov ?? {})) {
    const name = key.startsWith('glass.') ? key.slice('glass.'.length) : undefined;
    const g = name !== undefined ? theme.glassRoles?.[name] : undefined;
    if (g) throw new Error(`overrides[${mode}]: '${key}' is a brand glass role, set by \`glassRoles.${name}\` (#3073), and cannot be overridden on its own. Change its source (${g.role ? `override '${g.role}'` : `\`glassRoles.${name}.palette\``}) and the glass follows it.`);
    // The transparent edge (#5637): a palette step is opaque, so an override would paint every box that draws no border.
    if (key === 'border.transparent')
      throw new Error(`overrides[${mode}]: 'border.transparent' is always fully transparent (#5637), and every palette step is opaque, so an override would draw a border on every box that shows none. Override the border role that is drawn instead, such as 'border.primary'.`);
    // The opaque outline hover fill (#3071) is put after this layer too, from its own setting.
    if (/^(?:inverse\.)?interactive\.[^.]+\.hover-fill\./.test(key))
      throw new Error(`overrides[${mode}]: '${key}' is the opaque outline hover fill (#3071), set by \`outlineHoverFill.${mode}\` on the page; the inverse band takes the default rule. It cannot be overridden on its own.`);
    // A TRANSLUCENT WASH (#3072). Its strength is the alpha step it aliases (`black-alpha.10`), so a palette step
    // emits it OPAQUE (the tree aliases the path and the role's `alpha` never reaches the value), and its ratio is an
    // ink on the composite (#963), which this layer's `contrast(self, against)` does not measure. Refused, as #3071
    // and #3073 refuse the roles this layer cannot write honestly. Read off the model the role was put with, so a
    // wash added later is covered the day it is put.
    const wash = roles[key];
    if (wash?.model === 'ink-on-composite')
      throw new Error(`overrides[${mode}]: '${key}' is a translucent wash (#3072): its strength is the alpha step it aliases, so a palette step would emit it opaque, and its contrast is '${wash.legibleFor}' on the composite. It cannot be overridden on its own.`);
    // A SUBTLE FILL (#3072) is put after every mode resolves (`settleSolidTint`), from its fill at an opacity step, so
    // an override here never reached the output and was dropped without a word. Refused, pointing at its fill.
    // A SUBTLE INK while `statusSubtleInks` is off (#5185 slice B) is not in the tree, so the skip below would drop the
    // override without a word. Refused, pointing at the setting that emits it.
    if (!theme.statusSubtleInks && SUBTLE_INK.test(key))
      throw new Error(`overrides[${mode}]: '${key}' is a subtle ink, and subtle inks are off for this brand (#5185). Set \`statusSubtleInks: true\` to emit them, or remove the override.`);
    const tint = /^((?:inverse\.)?interactive\.[^.]+\.)subtle-fill\./.exec(key);
    if (tint)
      throw new Error(`overrides[${mode}]: '${key}' is a subtle fill (#3072), the category's fill at an opacity step, set after this layer. It cannot be overridden on its own. Override '${tint[1]}fill.rest' and the tint follows it.`);
    // The indicator halo (#5185) is put the same way, after every mode resolves, from the disc's rest ink.
    if (/^interactive\.neutral\.indicator\.halo\./.test(key))
      throw new Error(`overrides[${mode}]: '${key}' is the slider thumb's halo (#5185), the disc's ink at an opacity step, set after this layer. It cannot be overridden on its own. Override 'interactive.neutral.indicator.rest' and the halo follows it.`);
  }
  if (ov) {
    // THREE PASSES, so the order of the keys can't matter (#6098): every picked color goes in, then links are clamped, then
    // each role is rated. Rated as it was applied, an ink written before its fill kept its ratio on the old fill, and a
    // 1.47:1 pair was reported as a 3.72:1 pass.
    const applied: Array<{ rolePath: string; existing: ResolvedRole; palette: string; steps: Step[]; step: Step }> = [];
    for (const [rolePath, ref] of Object.entries(ov)) {
      const existing = roles[rolePath];
      if (!existing) continue;                             // role absent in this mode → skip (no throw)
      // ---- a GROUND may not be overridden here (#956) ----
      // This pass runs AFTER all derivation and rewrites exactly one role. That is correct for a leaf
      // — a fill, an ink — where nothing downstream was measured against it. It is silently wrong for
      // a GROUND: every role derived against it keeps the value AND the ratio it got from the old
      // one, so the tree reports contrast against a surface it no longer contains. Measured on the
      // sparsest brand, an inverse band of `neutral 300` left 53 of 53 gated roles claiming contrast
      // they did not have, worst true ratio 1.00:1, with ZERO warnings — because the warning below is
      // computed from that same stale number. Allow-and-flag became allow-and-silently-lie.
      //
      // REFUSING is the honest answer rather than a limitation. The alternative reads as support and
      // emits a plausible wrong value, which is the #575 shape and the one failure this subsystem
      // exists to prevent. A ground has to be declared where derivation can still see it — that is
      // what `surfaces.<mode>.{base,inverseBase}` are, and why `base` never had this defect.
      //
      // Derived from the tree itself, not a hardcoded list: any role named as somebody's `against` is
      // a ground by definition, so a future role that becomes one is covered the day it does. (The
      // converse trap — a hand-maintained list going stale — is exactly what left nine `against`
      // strings pointing at the pre-#892 `text.on-inverse` until this same PR.)
      //
      // REFUSE only where there is somewhere better to send them. A blanket refusal was written
      // first and was wrong: `interactive.<c>.fill.rest` is a ground too (its `on-fill` ink is
      // measured against it), so refusing every ground removed the ability to retint a button — a
      // real capability, with no declarative alternative to point at, and a fixture in the corpus
      // exercises it. A rule that deletes a working feature to prevent a defect it could instead
      // report is not the honest reading of "flag, do not silently mislead".
      //
      // So the two cases split by whether an input EXISTS, which is exactly the information
      // `GROUND_INPUT` carries:
      //   - has one → THROW naming it. There is a right way to do this and it is one line away.
      //   - has none → apply it, and WARN naming the roles left stale. Same allow-and-flag posture as
      //     a failing contrast pick: the choice stands, the consequence is on the record. Silence is
      //     the only outcome ruled out, because silence is what made this a defect rather than a
      //     limitation. The general re-derivation that would remove the warning is filed separately.
      if (groundRoles.has(rolePath) && GROUND_INPUT[rolePath]) {
        throw new Error(
          `overrides[${mode}]: '${rolePath}' is a GROUND — ${groundDependents(rolePath)} role(s) are contrast-measured against it, and this layer runs after they are derived, so overriding it here would leave every one of them reporting contrast against a surface the tree no longer has (#956). `
          + `Set \`surfaces.${mode}.${GROUND_INPUT[rolePath]}\` instead — it is read during derivation, so the ladder and everything gated on it re-derive and stay honest.`,
        );
      }
      const steps = ramps.get(ref.palette);
      if (!steps) throw new Error(`overrides[${mode}]: unknown palette '${ref.palette}' (role '${rolePath}')`);
      const step = steps.find((s) => s.key === ref.step);
      if (!step) throw new Error(`overrides[${mode}]: unknown step '${ref.step}' in palette '${ref.palette}' (role '${rolePath}')`);
      if (Object.prototype.hasOwnProperty.call(FOCUS_RING_SURFACES, rolePath)) autoRing[rolePath] = existing.hex;
      rgbByRole.set(rolePath, step.rgb);
      overridden.add(rolePath);
      applied.push({ rolePath, existing, palette: ref.palette, steps, step });
    }
    // ---- the LINK floor guard (#1510) ----
    // The general override layer WARNS-not-blocks: a hand-tuned FOREGROUND ink may dip below its bar
    // by the author's choice — applied, emitted, recorded as a warning (the posture just above). A LINK
    // is not the same case. The whole link role is forced deep specifically so it clears its contract
    // (`text.link.*` at 4.5:1, `icon.link.*` at its icon floor), and an ABSOLUTE per-mode link pick that
    // renders below that floor is a path we do not ship — a user's link color must never fall below
    // contrast (#1510 Step 3, the a11y bar). So a sub-floor link override is CLAMPED to its floor:
    // walked along the SAME ramp to the nearest step that clears its own `min`, in the ground-facing
    // direction (toward the ramp end with more contrast against this role's own `against`) — the same
    // floor-clearing move the base link walk makes. The pick is honored as far as contrast allows, never
    // dropped and never emitted below contract. A non-link role is untouched (warn-not-block stands).
    // Removing this block emits the raw sub-floor step and fails L-06's guard arm BY NAME.
    for (const a of applied) {
      const { rolePath, existing, palette, steps } = a;
      if (!isLinkRole(rolePath) || !(existing.min > 0)) continue;
      // The rating pass below names an unresolved ground, so this read's warning is dropped rather than doubled.
      const againstRgb = overrideGroundRgb(rolePath, existing.against, existing.min, a.step.rgb, rgbByRole, ramps, baseRgb, []);
      if (contrast(a.step.rgb, againstRgb) >= existing.min) continue;
      const dir = contrast(must(steps[steps.length - 1], `${palette}: a last step`).rgb, againstRgb) >= contrast(must(steps[0], `${palette}: a first step`).rgb, againstRgb) ? 1 : -1;
      let i = steps.indexOf(a.step);
      // `i` stays in range: it starts at a found index, and moves only while the next index is inside the ramp.
      while (i + dir >= 0 && i + dir < steps.length && contrast(must(steps[i], `${palette} step ${i}`).rgb, againstRgb) < existing.min) i += dir;
      a.step = must(steps[i], `${palette} step ${i}`);
      rgbByRole.set(rolePath, a.step.rgb);
    }
    for (const { rolePath, existing, palette, step } of applied) {
      // A floor-measured role (`foreground.*`, links, `interactive.<c>.fill.*`) names its ground as a
      // PALETTE STEP — the contrast floor, `neutral.050` — not a role, so it is not in `rgbByRole`. Read
      // it off the ramp. Falling through to the page base re-rated every overridden floor role on white:
      // a ratio the tree does not contain, no warning for a floor-only shortfall, and the link clamp
      // just above clearing white instead of the floor (4,810 sub-contract links in the sweep, #2025).
      const againstRgb = overrideGroundRgb(rolePath, existing.against, existing.min, step.rgb, rgbByRole, ramps, baseRgb, warnings);
      roles[rolePath] = { ...existing, path: `${ns}.${palette}.${step.key}`, ratio: contrast(step.rgb, againstRgb), hex: hex(step.rgb) };
    }

    // #978's dependent-ratio re-derivation and its `staleDependents` warning BOTH LIVED HERE, and are
    // gone (#979). They existed because a dependent could not follow its ground: the ratio was patched
    // afterwards and the value was left stale, so the warning had to name what was left behind.
    //
    // Overrides are now substituted into derivation, so a dependent picks against the real ground the
    // first time — value and ratio are both right when `put` writes them, and there is nothing to patch
    // or to confess. #964 offered "removed, or kept for a case that provably remains"; measured across
    // the 18 input-less grounds, 32 dependents move with their ground and 27 are washes with no ladder
    // to move along, leaving ZERO genuinely stale. So it is removed rather than kept.
  }

  /*
   * BRAND GLASS ROLES (#3073, owner Q806, Q807 A). A brand may add glass fills beside `glass.surface`, named
   * `glass.<name>`, each a palette color at an alpha. Put here, after the override layer, so a role sourced from a
   * semantic role (`foreground.primary`, the card ground) reads that role's FINAL palette step in this mode,
   * override included. Like `glass.surface` the alpha lives in the value, aliasing a palette alpha step
   * (`<palette>-<step>-alpha.<n>`, which `tree.ts` mints, or the existing `white-alpha` / `black-alpha` ramp), because
   * Figma renders a bound paint with paint opacity opaque (#3073, the 10/27 finding). Not contrast-gated: the
   * brand chose the color and the alpha, and the role carries no ink of its own.
   */
  for (const [name, g] of Object.entries(theme.glassRoles ?? {})) {
    const key = `glass.${name}`;
    let path: string, rgb: RGB, from: string;
    if (g.role) {
      const named = roles[g.role];
      // A see-through status background (#5792) has no step to take an alpha of, so the glass keeps the solid tint step.
      const quiet = named?.tint && SEMANTICS.find((x) => g.role === `foreground.${x}-subtle`);
      const solid = quiet ? subtleTint(quiet) : undefined;
      const src: { path: string; alpha?: number } | undefined = solid ? { path: solid.path } : named;
      if (!src) throw new Error(`glassRoles.${name}.role: '${g.role}' is not a color role in ${mode}`);
      const rest = src.path.slice(ns.length + 1);
      if (!src.path.startsWith(`${ns}.`) || src.alpha !== undefined || /-alpha(?:\.|$)/.test(rest) || rest === 'transparent')
        throw new Error(`glassRoles.${name}.role: '${g.role}' resolves to '${src.path}' in ${mode}, not an opaque palette color, so it has no alpha step to take`);
      path = src.path; rgb = solid?.rgb ?? rgbByRole.get(g.role)!; from = `${g.role}'s color`;
    } else {
      const [pal = '', step] = g.palette!.split('.');
      if (pal === 'white' || pal === 'black') {
        path = `${ns}.${pal}`; rgb = pal === 'white' ? WHITE : BLACK;
      } else {
        const st = ramps.get(pal)?.find((x) => x.key === step);
        if (!st) throw new Error(`glassRoles.${name}.palette: '${g.palette}' is not a palette step (have: ${[...ramps.keys()].join(', ')})`);
        path = `${ns}.${pal}.${step}`; rgb = st.rgb;
      }
      from = g.palette!;
    }
    const family = glassAlphaFamily(path, ns);
    if ((family === 'white-alpha' || family === 'black-alpha') && !OPACITY_STEPS.includes(g.alpha))
      throw new Error(`glassRoles.${name}: in ${mode} the color is ${family.replace('-alpha', '')}, whose alpha ramp has the steps ${OPACITY_STEPS.filter((x) => x > 0 && x < 100).join(', ')}; ${g.alpha} is not one`);
    put(key, { path: `${ns}.${family}.${g.alpha}`, rgb, ratio: 1 },
      `Glass ${name} — ${from} at ${g.alpha}% behind the glass background blur, a glass fill this brand adds`, 'self', 0);
    roleAt(key).alpha = g.alpha / 100;
  }

  /*
   * THE OPAQUE OUTLINE HOVER FILL (#3071, owner Q824 A; the proposal's option B). Under `outlineInteraction:
   * 'opaque-fill'` an outline or text control's hover and pressed fill is an OPAQUE palette step,
   * `interactive.<c>.hover-fill.{hover,pressed}` plus `inverse.` twins, beside the neutral wash (which Tag, Segmented
   * control and Pagination keep). Put here, after the override layer, so the inks it measures are final.
   *   · THE STEP. A brand may name the page step per mode (`outlineHoverFill.<mode>.hover`, the reference brand's
   *     `neutral.050`); pressed is its own pick or the next step toward the ink. Unnamed (every band, every
   *     generate-only mode, a mode the brand names nothing for) takes the proposal's default rule: the neutral step
   *     nearest 1.15:1 against the ground, on the ink's side of it, and pressed the next step toward the ink.
   *   · THE INK. The control's own label and icon, `interactive.<c>.{text,icon}.<state>`, now sit on the fill, so
   *     each is measured on it and CLAMPED as a link is (#1510): walked along its own ramp toward more contrast
   *     to the nearest step that clears its own `min` on the fill and still on its page. It keeps its page contract and gains the fill as its second
   *     pair (`alsoAgainst`, #1745), which the sweep below measures from the final colors. Both states are gated
   *     (owner, Q3071.6 A), so pressed is not left transient as the tinted wash's is (#1281).
   */
  if (theme.outlineInteraction === 'opaque-fill') {
    const HOVER_RATIO = 1.15;
    const neutralSteps = ramps.get(r2p.neutral)!;
    const towardInk = (steps: Step[], ground: RGB): 1 | -1 =>
      contrast(must(steps[steps.length - 1], 'towardInk: a last step').rgb, ground) >= contrast(must(steps[0], 'towardInk: a first step').rgb, ground) ? 1 : -1;
    const named = (ref: string, what: string): { pal: string; steps: Step[]; i: number } => {
      const [pal = '', step] = ref.split('.');
      const steps = ramps.get(pal);
      const i = steps ? steps.findIndex((x) => x.key === step) : -1;
      if (!steps || i < 0) throw new Error(`outlineHoverFill.${mode}.${what}: '${ref}' is not a palette step (have: ${[...ramps.keys()].join(', ')})`);
      return { pal, steps, i };
    };
    const columns = ['primary', 'neutral', 'destructive', ...theme.interactivePalettes.map((p) => p.name)];
    const modePick = theme.outlineHoverFill?.[mode];
    // #3335 (Q3335.5 A): a set's own pick, else the mode-wide pick, else the default rule. A set the brand does not have is
    // refused by name rather than ignored.
    for (const c of Object.keys(modePick?.sets ?? {}))
      if (!columns.includes(c)) throw new Error(`outlineHoverFill.${mode}.sets.${c}: '${c}' is not one of this brand's button sets (${columns.join(', ')})`);
    const pickFor = (color: string): { hover: string; pressed?: string; at: string } | undefined => {
      const own = modePick?.sets?.[color];
      if (own) return { ...own, at: `sets.${color}.` };
      return modePick?.hover ? { hover: modePick.hover, ...(modePick.pressed ? { pressed: modePick.pressed } : {}), at: '' } : undefined;
    };
    for (const [prefix, groundKey, groundName] of [['', 'background.primary', 'page'], ['inverse.', 'inverse.background.primary', 'inverse band']] as const) {
      const ground = rgbByRole.get(groundKey)!;
      const fillsFor = (color: string): Record<'hover' | 'pressed', { path: string; rgb: RGB; why: string }> => {
      const pick = prefix === '' ? pickFor(color) : undefined;
      if (pick) {
        const h = named(pick.hover, `${pick.at}hover`);
        const dir = towardInk(h.steps, ground);
        const p = pick.pressed ? named(pick.pressed, `${pick.at}pressed`) : { ...h, i: Math.min(Math.max(h.i + dir, 0), h.steps.length - 1) };
        // `named` found both indices; the pressed default is clamped into the ramp.
        const hs = must(h.steps[h.i], `${h.pal} step ${h.i}`), ps = must(p.steps[p.i], `${p.pal} step ${p.i}`);
        return {
          hover: { path: `${ns}.${h.pal}.${hs.key}`, rgb: hs.rgb, why: 'the brand\'s pick' },
          pressed: { path: `${ns}.${p.pal}.${ps.key}`, rgb: ps.rgb, why: pick.pressed ? 'the brand\'s pick' : 'the next step past hover' },
        };
      } else {
        const dir = towardInk(neutralSteps, ground);
        const gl = luminance(ground);
        // The ink's side of the ground only: a step as far from it on the other side reads as a hole, not a fill.
        const side = neutralSteps.map((x, i) => ({ x, i })).filter(({ x }) => (dir > 0 ? luminance(x.rgb) < gl : luminance(x.rgb) > gl));
        if (!side.length) throw new Error(`outlineInteraction opaque-fill: ${mode} has no ${r2p.neutral} step on the ink side of ${groundKey}`);
        const h = side.reduce((a, b) => (Math.abs(contrast(b.x.rgb, ground) - HOVER_RATIO) < Math.abs(contrast(a.x.rgb, ground) - HOVER_RATIO) ? b : a)).i;
        const p = Math.min(Math.max(h + dir, 0), neutralSteps.length - 1);
        const hs = must(neutralSteps[h], `${r2p.neutral} step ${h}`), ps = must(neutralSteps[p], `${r2p.neutral} step ${p}`);
        return {
          hover: { path: `${ns}.${r2p.neutral}.${hs.key}`, rgb: hs.rgb, why: `the default step on the ${groundName}` },
          pressed: { path: `${ns}.${r2p.neutral}.${ps.key}`, rgb: ps.rgb, why: 'the next step past hover' },
        };
      }
      };
      for (const color of columns) {
        if (!roles[`${prefix}interactive.${color}.fill.rest`]) continue;
        const fills = fillsFor(color);
        for (const st of HOVER_FILL_STATES) {
          const f = fills[st];
          const fillKey = `${prefix}interactive.${color}.hover-fill.${st}`;
          put(fillKey, { path: f.path, rgb: f.rgb, ratio: contrast(f.rgb, ground) },
            `${color} outline/text ${st} fill${prefix ? ' on an inverse surface' : ''} — ${f.path.slice(ns.length + 1)}, ${f.why}; opaque, the label and icon are measured on it`,
            groundKey, 0);
          for (const part of ['text', 'icon'] as const) {
            const inkKey = `${prefix}interactive.${color}.${part}.${st}`;
            const ink = roles[inkKey];
            if (!ink || !(ink.min > 0)) continue;
            let inkRgb = rgbByRole.get(inkKey)!;
            const at = ink.path.slice(ns.length + 1).split('.');
            const [atPal = '', atStep] = at;
            const steps = at.length === 2 ? ramps.get(atPal) : undefined;
            if (steps && contrast(inkRgb, f.rgb) < ink.min) {
              // The nearest step that clears BOTH its own contract and the fill. A fill so far toward the ink that no
              // step clears both (a mid-gray pick) leaves the ink where its own contract put it, and the sweep below
              // names the miss on the fill: walking on would trade the page pair, which every other control shares,
              // for this one.
              const own = rgbByRole.get(ink.against) ?? baseRgb;
              const clears = (x: Step) => contrast(x.rgb, f.rgb) >= ink.min && contrast(x.rgb, own) >= ink.min;
              const dir = towardInk(steps, f.rgb);
              let i = steps.findIndex((x) => x.key === atStep);
              // `i` stays in range, as in the link clamp above.
              const stepAt = (j: number) => must(steps[j], `${atPal} step ${j}`);
              while (i >= 0 && i + dir >= 0 && i + dir < steps.length && !clears(stepAt(i))) i += dir;
              if (i >= 0 && clears(stepAt(i))) {
                inkRgb = stepAt(i).rgb;
                roles[inkKey] = { ...ink, path: `${ns}.${atPal}.${stepAt(i).key}`, hex: hex(inkRgb), ratio: contrast(inkRgb, own) };
                rgbByRole.set(inkKey, inkRgb);
              }
            }
            roleAt(inkKey).alsoAgainst = { against: fillKey, min: ink.min };
          }
        }
      }
    }
  }

  // ---- the contrast sweep (#956) ----
  // Every role that carries a `min`, checked once at the end, whatever moved it. This replaces a
  // check that only ever looked at roles the OVERRIDE loop had just touched — which meant the one
  // case it could not see was a GENERATED role failing its own bar.
  //
  // That case is real and was silent. A declared `surfaces.<mode>.base` of neutral 500 leaves 41
  // generated roles unable to reach their minimum, and `inverseBase` 500 leaves 30: no ink is 4.5:1
  // on a mid-gray ground, so the ramp has nowhere left to escalate to. The engine was already doing
  // the right thing with the colours — `chromatic` and `pickMostExtreme` walk as far as the ladder
  // goes — and then said nothing about coming up short.
  //
  // This is the whole of "generated output always complies, and where it physically cannot, it says
  // so". Warn, never block: the surface was the author's declared choice, and refusing it would be
  // the engine overruling a decision it was handed. What is ruled out is silence.
  //
  // No corpus brand gains a warning — every one clears every bar at its declared surfaces — so this
  // moves no committed artifact. It fires exactly when someone picks a ground the ramp cannot serve.
  // `!(ratio >= min)`, here and in every check below, never `ratio < min`: a ratio that isn't a number is a miss (#5805).
  for (const [rolePath, r] of Object.entries(roles))
    if (r.min > 0 && !(r.ratio >= r.min)) warnings.push({ role: rolePath, ratio: r.ratio, min: r.min });
  // A role's SECOND pair (#1745), measured here from the final colours rather than read off a number
  // written earlier — see `AlsoAgainst`. A partner that does not resolve is a wiring error, not a
  // shortfall, so it throws rather than warning.
  for (const [rolePath, r] of Object.entries(roles)) {
    if (!r.alsoAgainst) continue;
    const me = rgbByRole.get(rolePath), partner = rgbByRole.get(r.alsoAgainst.against);
    if (!me || !partner) throw new Error(`${mode}: '${rolePath}' names alsoAgainst '${r.alsoAgainst.against}', which is not a role in this mode`);
    const ratio = contrastOnSurface(me, roles, r.alsoAgainst.against, theme.colorFormat);
    if (!(ratio >= r.alsoAgainst.min)) warnings.push({ role: rolePath, ratio, min: r.alsoAgainst.min, against: r.alsoAgainst.against });
  }

  // ---- the tier check (#1773, review) ----
  // Every page `interactive.<c>.fill.rest` that `restFill` produced is contracted against TWO grounds: its
  // `against` (the floor, `background.secondary`), which the sweep above reads, and `background.tertiary`
  // (owner, 2026-09-29), which the role's single `ratio` cannot carry. The derived pick clears both by
  // construction, but an authored pin is `exact` (#331) and skips `alsoClear`, and a ramp with no step
  // clearing both falls back to the anchor. Measured: `modeAnchors.dark.primary: 550` on the default brand
  // emits a fill at 2.68:1 on tertiary, and before this check nothing said so. The pin stands (author
  // intent); the miss is reported the way an override's miss is. An override that misses its contract is
  // a `warnings` entry AND a failed mode check, since its role's `ratio` falls under `min` and `tree.ts`
  // counts every role with a `min`. So the tier miss is both: a warning naming the tier in `against`, and
  // a `tierChecks` entry that `tree.ts` counts into `modeChecks` / `modePass`. Measured on the FINAL value,
  // after the override pass, so an overridden rest is held to the same second ground.
  const tierChecks: TierCheck[] = [];
  for (const name of tierGated) {
    // Where the fill keeps the brand color as entered, its edge carries the bar (#5976).
    const role = roles[`interactive.${name}.fill-edge`] ? `interactive.${name}.fill-edge` : `interactive.${name}.fill.rest`;
    const r = roles[role], rgb = rgbByRole.get(role);
    if (!r || !rgb || !(r.min > 0)) continue;
    const ratio = contrast(rgb, fillTierRgb);
    tierChecks.push({ role, against: 'background.tertiary', ratio, min: r.min });
    if (!(ratio >= r.min)) warnings.push({ role, ratio, min: r.min, against: 'background.tertiary' });
  }

  return { mode, surface: baseRgb, roles, ...(tierChecks.length ? { tierChecks } : {}), ...(warnings.length ? { warnings } : {}), ...(Object.keys(autoRing).length ? { autoRing } : {}) };
};

/** How many genome rungs past `rest` a given interactive state sits: hover/focused 2, pressed/selected 4.
 *  Module-level so the Figma description (`emit-figma-color.ts`) states the SAME count the walk used,
 *  instead of re-deriving it from the aliases a per-mode override can repoint (a brand that overrides an
 *  inverse fill's rest to its own palette step made that re-derivation throw and abort the apply). */
export const interactiveStateRungs = (st: string): number => {
  const STATE_RUNGS = 2;
  return st === 'default' || st === 'rest' ? 0 : (st === 'hover' || st === 'focused') ? STATE_RUNGS : STATE_RUNGS * 2;
};

/** The theme one mode resolves against (#1729): a mode with a palette swap (`theme.modePalettes[mode]`) reads its
 *  own color routing — roles, link, interactive columns — in place of the brand's; every other mode reads the
 *  theme unchanged. The swap was resolved in `brandTheme`; nothing here re-derives it. */
export const withModePalettes = (theme: Theme, mode: ModeName): Theme => {
  const mp = theme.modePalettes?.[mode];
  return mp ? { ...theme, roleToPalette: mp.roleToPalette, roleAnchorStep: mp.roleAnchorStep, linkPalette: mp.linkPalette, linkAnchorStep: mp.linkAnchorStep, interactivePalettes: mp.interactivePalettes } : theme;
};

export const resolveAllModes = (theme: Theme): ModeResult[] => {
  // Every role's color comes from a palette step, so a step that isn't a color is refused here by name, before a contrast is read of it (#5805).
  for (const p of theme.palettes) for (const s of p.steps)
    if (!/^#[0-9a-f]{6}$/i.test(s.hex)) throw new Error(`modes: palette '${p.palette}' step ${s.key} is not a color (${s.hex})`);
  const ramps = new Map(theme.palettes.map((p) => [p.palette, p.steps] as const));
  const neutral = ramps.get(theme.roleToPalette.neutral)!;
  // Custom modes (C1) — each declared custom mode clones its base built-in DESCRIPTOR (same
  // kind/family/mins: the appearance it derives with) under the new name. It reads only its own
  // overrides[name]/modeAnchors[name]/surfaces[name] (A1/A2b), never the base's, and the base need not
  // be generated (#1946: a custom mode is a snapshot, not a live link). A custom mode with an unknown
  // base was rejected in brandTheme — guard defensively (skip if not found).
  const custom: ModeDescriptor[] = (theme.customModes ?? []).flatMap((cm) => {
    const baseDesc = BUILTIN_MODES.find((d) => d.name === cm.base);
    return baseDesc ? [{ ...baseDesc, name: cm.name, ...(cm.surfaces ? { surfaces: cm.surfaces } : {}) }] : [];
  });
  const descriptors = [...BUILTIN_MODES, ...custom];
  const cfgs = modeConfigs(theme.namespace, theme.roleToPalette.neutral, neutral, theme.surfaces, descriptors, theme.palettes, (m) => ownsPanel(theme, m));
  // A mode with its own grays (an added brand's, #4472) lays its page and tiers on them, so its config reads that ramp.
  for (const d of descriptors) {
    const own = withModePalettes(theme, d.name).roleToPalette.neutral;
    if (own !== theme.roleToPalette.neutral)
      cfgs[d.name] = must(modeConfigs(theme.namespace, own, must(ramps.get(own), `palette '${own}'`), theme.surfaces, [d], theme.palettes, (m) => ownsPanel(theme, m))[d.name], `mode config '${d.name}'`);
  }
  // Only the modes the brand opted into (light always; dark/HC opt-in — docs/11 Pillar 1; customs
  // appended last). Canonical order preserved (Object.keys order: built-ins first, then customs),
  // so `rp.modes` is stable regardless of input order.
  const results = (Object.keys(cfgs) as ModeName[]).filter((m) => theme.modes.includes(m)).map((m) => resolveMode(m, must(cfgs[m], `mode config '${m}'`), withModePalettes(theme, m), ramps));
  // Tests the lever directly, for the reason spelled out at the `overlay-neutral` branch in `resolveMode`.
  if (theme.outlineInteraction === 'solid-tint') settleSolidTint(theme, results);
  // THE SELECTED TINT FOR EVERY BRAND THAT HAS AN OUTLINE FILL (owner, 2026-09-29). A selectable control (Tag's
  // select type) binds `interactive.primary.subtle-fill.selected`. A solid-tint brand already carries it inside the
  // full family; an overlay-neutral brand carries that ONE leaf, on the page ground, derived by the same pass and
  // the same step choice, so a solid-tint brand's value does not move. `none` carries nothing: that lever omits
  // every outline fill, the selected one included, and a selected tag there shows its outline and check only.
  else if (theme.outlineInteraction === 'overlay-neutral' || theme.outlineInteraction === 'opaque-fill') settleSolidTint(theme, results, { color: 'primary', state: 'selected' });
  settleExactFill(theme, results);
  const isHc = (m: ModeResult): boolean => must(cfgs[m.mode as ModeName], `mode config '${m.mode}'`).kind === 'hc';
  const settled = (all: ModeResult[]): ModeResult[] => all.filter((m) => isHc(m) || cfgs[m.mode as ModeName]!.family === 'dark');
  // Each mode's tinted wash is as strong as its own hover label can take (#6671), so a label moved to more contrast could take
  // a stronger wash in that mode. A trial on copies finds those washes, mode by mode, and their hover stays where it is (#6264,
  // whose owner question is open).
  const held = new Set<string>();
  if (theme.outlineInteraction === 'solid-tint') {
    const trial = results.map((m) => ({ ...m, roles: { ...m.roles } }));
    settlePressedLabels(theme, settled(trial), ramps, isHc, held);
    settleSolidTint(theme, trial);
    trial.forEach((m, i) => Object.entries(m.roles).forEach(([k, r]) => { if (k.endsWith('.subtle-fill.hover') && r.alpha !== results[i]!.roles[k]?.alpha) held.add(`${m.mode} ${k}`); }));
  }
  settlePressedLabels(theme, settled(results), ramps, isHc, held);
  // The slider thumb's halo, for every brand whatever its outline method (#5185, owner Option A, 2026-12-09).
  settleIndicatorHalo(theme, results);
  refuseUnreadableWash(theme, results);
  refuseFaintRing(theme, results, ramps);
  return results;
};

/** The roles the exact brand color adds to a button set (#5976), settled in every mode. Where it doesn't act, on a mode or on the
 *  band: no edge, and the selected controls' own fills and mark as they are without it. A name has to hold a value in every mode. A brand it
 *  changes nothing for gets none of them. */
const settleExactFill = (theme: Theme, results: ModeResult[]): void => {
  const sets = new Set(results.flatMap((m) => Object.keys(m.roles)).flatMap((k) => /^interactive\.([^.]+)\.fill-edge$/.exec(k)?.[1] ?? []));
  for (const name of sets) for (const m of results) for (const band of ['', 'inverse.']) {
    const at = `${band}interactive.${name}`, ov = theme.overrides?.[m.mode as ModeName], on = `${at}.fill.selected`;
    const own = ['selected-fill.hover', 'selected-fill.pressed', 'on-selected-fill'].map((k) => `${at}.${k}`);
    const rgbOf = (key: string): RGB => hexToRgb(must(m.roles[key], key).hex);
    const acts = !!m.roles[`${at}.fill-edge`];
    if (!acts) {
      const copy = (to: string, from: string, description: string): void => { m.roles[`${at}.${to}`] = { ...must(m.roles[`${at}.${from}`], `${at}.${from}`), description }; };
      m.roles[`${at}.fill-edge`] = { path: `${theme.namespace}.transparent`, description: `Edge of the ${name} interactive fill — none here, since the fill stands out on its own`, ratio: 1, against: 'self', min: 0, hex: hex(BLACK), alpha: 0, model: 'ink-on-surface' };
      keepSelected(name, copy);
      // The names are new here, so a brand's own color on one goes on now. The override layer ran before they existed.
      for (const key of own) {
        const ref = ov?.[key], r = m.roles[key]!;
        if (!ref) continue;
        const stepOf = (palette: string, step: string) => theme.palettes.find((p) => p.palette === palette)?.steps.find((s) => s.key === step);
        const step = must(stepOf(ref.palette, ref.step), `overrides[${m.mode}] '${key}': ${ref.palette} ${ref.step}`), [pal = '', num = ''] = r.against.split('.');
        const ground = m.roles[r.against] ? rgbOf(r.against) : stepOf(pal, num)?.rgb;
        Object.assign(r, { path: `${theme.namespace}.${ref.palette}.${step.key}`, hex: hex(step.rgb), ...(ground ? { ratio: contrast(step.rgb, ground) } : {}) });
      }
    }
    // The mark is the label's color, measured on the fill it sits on: the band's selected fill is a step off its rest (#1456), and a
    // brand can set its own. Where the label can't be read there, black or white can. A mark the brand set itself stays, and so does the
    // mark beside a button that keeps its color: it is what it was without the setting.
    const mark = m.roles[`${at}.on-selected-fill`]!, ground = rgbOf(on);
    if (!acts && contrast(hexToRgb(mark.hex), ground) < mark.min && !ov?.[`${at}.on-fill`] && !ov?.[`${at}.on-selected-fill`]) {
      const [key, rgb] = contrast(WHITE, ground) > contrast(BLACK, ground) ? ['white', WHITE] as const : ['black', BLACK] as const;
      Object.assign(mark, { path: `${theme.namespace}.${key}`, hex: hex(rgb) });
    }
    Object.assign(mark, { against: on, ratio: contrast(hexToRgb(mark.hex), ground) });
    // Its hover and press answer to that mark, not to the button's label (#5792's second pair). A shortfall is told under each
    // name that carries it, from the colors as they are now.
    if (m.warnings) m.warnings = m.warnings.filter((w) => !own.includes(w.role));
    for (const role of own) {
      const r = m.roles[role]!, min = r.alsoAgainst?.min;
      if (r.min > 0 && r.ratio < r.min) (m.warnings ??= []).push({ role, ratio: r.ratio, min: r.min });
      if (!min) continue;
      r.alsoAgainst = { against: `${at}.on-selected-fill`, min };
      const ratio = contrast(hexToRgb(r.hex), hexToRgb(mark.hex));
      if (ratio < min) (m.warnings ??= []).push({ role, ratio, min, against: `${at}.on-selected-fill` });
    }
  }
};

/** The button sets whose fill keeps the brand color as entered, so whose components draw its edge (`applyExactColor`). Empty
 *  for a brand with the setting off, and for one it changes nothing for. */
const exactSetsOf = new WeakMap<Theme, readonly string[]>();
export const exactColorSets = (theme: Theme | null | undefined): readonly string[] => {
  if (!theme?.exactBrandColor) return [];
  let sets = exactSetsOf.get(theme);
  if (!sets) exactSetsOf.set(theme, sets = Object.keys(resolveAllModes(theme)[0]?.roles ?? {}).flatMap((k) => /^interactive\.([^.]+)\.fill-edge$/.exec(k)?.[1] ?? []));
  return sets;
};

/**
 * A PRESSED LABEL CLEARS ITS MINIMUM ON THE WASH UNDER IT (#4159, owner A on both, 2026-12-22): an outline or text control's
 * pressed label and icon, measured on the neutral or tinted wash over one background per mode, the page's or the inverse
 * band's own. A miss moves the label along its own ramp to the nearest step that clears the wash and its page, never the
 * wash (Q3105.2 A's rule for Solid fill); a border or mark drawn in the label's color goes with it. A brand's own pick
 * stays and is reported, as is a ramp with no such step.
 *
 * Not in light, where the owner kept these labels exempt (#1387, #1281) and no value may move under #5792.
 */
const settlePressedLabels = (theme: Theme, results: ModeResult[], ramps: Map<string, Step[]>, isHc: (m: ModeResult) => boolean, held: ReadonlySet<string>): void => {
  const ns = theme.namespace;
  for (const m of results) for (const prefix of ['', 'inverse.'] as const) {
    const page = m.roles[`${prefix}background.primary`];
    if (!page) continue;
    for (const inkKey of Object.keys(m.roles)) {
      const at = /^(inverse\.)?interactive\.([^.]+)\.(text|icon)\.pressed$/.exec(inkKey);
      if (!at || (at[1] ?? '') !== prefix) continue;
      const column = `${prefix}interactive.${at[2]}`;
      const washKey = [`${column}.overlay.pressed`, `${column}.subtle-fill.pressed`].find((k) => m.roles[k]);
      if (!washKey) continue;
      const wash = must(m.roles[washKey], washKey), ink = must(m.roles[inkKey], inkKey);
      const shown = composite(hexToRgb(page.hex), hexToRgb(wash.hex), emittedAlpha(must(wash.alpha, `${washKey} alpha`), theme.colorFormat));
      if (contrast(hexToRgb(ink.hex), shown) >= ink.min) continue;
      const ground = hexToRgb((m.roles[ink.against] ?? page).hex);
      const [pal = '', key] = ink.path.slice(ns.length + 1).split('.');
      const ramp = ramps.get(pal), i = ramp?.findIndex((x) => x.key === key) ?? -1;
      const own = theme.overrides?.[m.mode as ModeName];
      const authored = own?.[inkKey] ?? own?.[`${column}.text.pressed`];
      const clearing = !ramp || i < 0 || authored ? []
        : ramp.map((x, j) => ({ x, off: Math.abs(j - i) })).sort((a, b) => a.off - b.off).map(({ x }) => x)
          .filter((x) => contrast(x.rgb, shown) >= ink.min && contrast(x.rgb, ground) >= ink.min);
      // Not hover's or rest's own color, where the ramp has another: pressed still has to read as its own state (#2324).
      const taken = ['rest', 'hover'].map((st) => m.roles[`${column}.${at[3]}.${st}`]?.hex);
      const to = clearing.find((x) => !taken.includes(hex(x.rgb))) ?? clearing[0];
      if (!to) {
        m.warnings = [...(m.warnings ?? []), { role: inkKey, ratio: contrast(hexToRgb(ink.hex), shown), min: ink.min, against: washKey }];
        continue;
      }
      const move = (st: 'hover' | 'pressed', step: Step): void => {
        const key = `${column}.${at[3]}.${st}`, was = must(m.roles[key], key).path;
        const twins = at[3] === 'text' ? ['border', 'indicator'].map((x) => `${column}.${x}.${st}`).filter((k) => m.roles[k]?.path === was) : [];
        for (const k of [key, ...twins]) {
          const r = must(m.roles[k], k), under = m.roles[r.against];
          m.roles[k] = { ...r, path: `${ns}.${pal}.${step.key}`, hex: hex(step.rgb), ratio: under ? contrast(step.rgb, hexToRgb(under.hex)) : r.ratio };
        }
        // The tinted wash publishes this label's ratio on it, pressed and selected both.
        for (const w of st === 'pressed' ? ['pressed', 'selected'] : ['hover']) {
          const k = `${column}.subtle-fill.${w}`, r = m.roles[k];
          if (r?.legibleFor === key) m.roles[k] = { ...r, ratio: contrast(step.rgb, composite(hexToRgb(page.hex), hexToRgb(r.hex), emittedAlpha(must(r.alpha, `${k} alpha`), theme.colorFormat))) };
        }
      };
      // HOVER GOES THE SAME WAY, IN HIGH CONTRAST ONLY (#6264, the rule of Q-R10.11 B): where that step is on the far side of
      // rest from hover, both take steps past rest on pressed's side, each clearing its own wash. With one such step or none,
      // contrast wins and the two stay split, as they do where the wash is `held`. Dark and a custom mode keep their hover: the
      // base modes don't move for high contrast. A brand can't set a color in a high contrast mode, so no pick is overridden.
      const hoverKey = `${column}.${at[3]}.hover`, hover = m.roles[hoverKey], hoverWash = m.roles[washKey.replace(/pressed$/, 'hover')];
      const [rest, over] = [m.roles[`${column}.${at[3]}.rest`], hover].map((r) => ramp!.findIndex((x) => `${ns}.${pal}.${x.key}` === r?.path)) as [number, number];
      const side = Math.sign(ramp!.indexOf(to) - rest);
      let pressed = to;
      if (isHc(m) && hover && hoverWash && rest >= 0 && over >= 0 && Math.sign(over - rest) === -side && !held.has(`${m.mode} ${column}.subtle-fill.hover`)) {
        const past = side > 0 ? ramp!.slice(rest + 1) : ramp!.slice(0, rest).reverse();
        const hoverShown = composite(hexToRgb(page.hex), hexToRgb(hoverWash.hex), emittedAlpha(must(hoverWash.alpha, `${washKey} hover alpha`), theme.colorFormat));
        const first = past.findIndex((x) => contrast(x.rgb, hoverShown) >= hover.min && contrast(x.rgb, ground) >= hover.min);
        const second = first < 0 ? undefined : past.slice(first + 1).find((x) => clearing.includes(x));
        if (second) { move('hover', must(past[first], `${hoverKey} step`)); pressed = second; }
      }
      move('pressed', pressed);
    }
  }
};

/**
 * #6028 — A WASH TEXT CAN'T BE READ ON IS REFUSED BY NAME. `outlineWash` offers a pressed step of 40, and under the neutral
 * wash that is too much on most brands: on high contrast light's black band, 40% white leaves even pure white text at
 * 5.74:1 against 7:1, so no label could be moved to fit. In dark it leaves main text (step 050) at 3.87:1 against 4.5:1. The step stays on offer, because it passes under the tinted wash and in a brand with light
 * alone. Where it fails, the brand is refused with the largest step that passes in every mode, measured here.
 *
 * Only a wash the brand made stronger than the default is refused, and never over an ink or ground the brand overrode:
 * those are its own colors, and keep the warning they had.
 */
const refuseUnreadableWash = (theme: Theme, results: ModeResult[]): void => {
  const set = theme.outlineWash, at = outlineWashSteps(theme.outlineInteraction, set);
  if (!set || !at || theme.outlineInteraction === 'solid-tint' || at.pressed <= outlineWashSteps(theme.outlineInteraction, undefined)!.pressed) return;
  const hexRgb = (m: ModeResult, k: string): RGB => hexToRgb(must(m.roles[k], `${m.mode} ${k}`).hex);
  const cells = results.flatMap((m) => Object.entries(m.roles).filter(([k, r]) => /interactive\.[^.]+\.overlay\.pressed$/.test(k) && r.legibleFor
    && !theme.overrides?.[m.mode]?.[r.legibleFor] && !theme.overrides?.[m.mode]?.[r.against])
    .map(([, r]) => ({ mode: m.mode, min: r.min, read: (step: number) => contrast(hexRgb(m, r.legibleFor!), composite(hexRgb(m, r.against), hexToRgb(r.hex), emittedAlpha(step / 100, theme.colorFormat))) })));
  const fits = (step: number): boolean => cells.every((c) => c.read(step) >= c.min);
  const best = [...OUTLINE_WASH_STEPS].reverse().find((x) => x < at.pressed && fits(x));
  // At least one hover step has to sit under it, or there is nothing to offer.
  const under = best === undefined ? undefined : [...OUTLINE_WASH_STEPS].reverse().find((x) => x < best);
  if (fits(at.pressed) || best === undefined || under === undefined) return;
  const worst = cells.reduce((a, b) => (b.read(at.pressed) / b.min < a.read(at.pressed) / a.min ? b : a));
  const why = `leaves text at ${floorRatio(worst.read(at.pressed))}:1 in ${worst.mode}, under the ${worst.min}:1 it needs`;
  throw new Error(set.pressed === undefined
    ? `outlineWash.hover: a hover of ${at.hover} puts pressed at ${at.pressed}, which ${why}. Use a hover of ${under} or less.`
    : `outlineWash.pressed: a pressed wash of ${at.pressed} ${why}. Use ${best} or less${at.hover >= best ? `, with a hover of ${under} or less` : ''}.`);
};

/** The halo's opacity step per state (#5185, owner Option A, 2026-12-09): hover `opacity.10`, pressed `opacity.20`.
 *  Literal steps on the existing scale (`OPACITY_STEPS`), never stepped: the halo is feedback only, with no floor. */
export const HALO_OPACITY: Record<'hover' | 'pressed', number> = { hover: 10, pressed: 20 };

/**
 * THE INDICATOR HALO, `interactive.neutral.indicator.halo.{hover,pressed}` (#5185, owner Option A, 2026-12-09). The
 * slider thumb's halo draws in the disc's own ink as a see-through wash: `interactive.neutral.indicator.rest` at
 * `opacity.10` at hover and `opacity.20` pressed, composited over the page. It is the subtle-fill model (#1614), the
 * existing role at an existing opacity step, carried as `tint`, so nothing is minted.
 *
 * EVERY BRAND, EVERY OUTLINE METHOD. It is put here, after the outline pass, and is not an `overlay.*` or a
 * `subtle-fill.*`, so `none`, which drops every outline wash, keeps it, and no method rewrites it. The thumb was the
 * only part that leaned on an outline wash, and a brand that turns off its button hover fills has not asked its slider
 * to lose its press feedback.
 *
 * No floor. The disc carries the slider's 1.4.11 contrast on its own; the halo is pointer feedback (field research:
 * Material, MUI, Spectrum, Atlassian, Fluent, Carbon, Polaris, Radix, shadcn, Ant). `ratio` publishes the disc's
 * ink in that state on the composite, the pair a reader would check, with `min: 0`.
 */
const settleIndicatorHalo = (theme: Theme, results: ModeResult[]): void => {
  const inkKey = 'interactive.neutral.indicator.rest';
  const groundKey = 'background.primary';
  // Every mode must carry the ink and the page, or the role would be emitted in some modes only.
  if (!results.every((m) => m.roles[inkKey] && m.roles[groundKey])) return;
  for (const m of results) {
    const ink = must(m.roles[inkKey], `${m.mode} ${inkKey}`);
    const ground = hexToRgb(must(m.roles[groundKey], `${m.mode} ${groundKey}`).hex);
    for (const st of ['hover', 'pressed'] as const) {
      const step = HALO_OPACITY[st];
      const discKey = `interactive.neutral.indicator.${st}`;
      const disc = m.roles[discKey];
      const over = composite(ground, hexToRgb(ink.hex), emittedAlpha(step / 100, theme.colorFormat));
      m.roles[`interactive.neutral.indicator.halo.${st}`] = {
        path: ink.path,
        description: `neutral interactive indicator halo — ${st} (the disc's ink, ${inkKey}, at opacity.${step}; translucent, the ${st === 'hover' ? '4px' : '8px'} halo around a slider thumb while it is ${st === 'hover' ? 'hovered' : 'pressed'}. Feedback only, with no contrast floor: the disc carries the contrast)`,
        ratio: disc ? contrast(hexToRgb(disc.hex), over) : 0,
        against: groundKey, legibleFor: discKey, model: 'ink-on-composite',
        min: 0,
        hex: ink.hex, alpha: step / 100,
        tint: { fill: inkKey, opacity: step },
      };
    }
  }
};

/**
 * The opacity scale the `solid-tint` subtle fill steps along (#1614) — the EXISTING `opacity.*` scale
 * (`tree.ts` emits one `opacity.<n>` token per entry, and reads this list to do it), minus 0, which is no
 * fill at all. The tint never lands between two entries: the owner's rule is that both inputs are
 * existing tokens, so a step that clears a bar is always one a consumer can name.
 */
export const OPACITY_STEPS = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
/** Where each state starts on that scale (owner, #1614 amendment): hover `opacity.20`, pressed `opacity.30`. Selected
 *  IS `opacity.10` (owner, 2026-12-08, #5185: the shared selected fill "much subtler, about 10%", a fixed engine
 *  default for every brand). It was pressed's step, and is now set on its own (`settleSolidTint`): the brand's
 *  `outlineWash` moves hover and pressed, never selected, and no visibility guard steps it up (owner, 2026-12-09). */
export const TINT_NOMINAL: Record<'hover' | 'pressed' | 'selected', number> = { hover: 20, pressed: 30, selected: 10 };
/** ΔE00 below which a hover reads as no hover at all — the #305 just-noticeable bar the #288 arms assert. */
const TINT_VISIBLE_DE = 2.3;

/**
 * `solid-tint` — the TINTED WASH (#288; redefined by #1614, owner decision). NO BRAND SETS IT (#1112), so
 * nothing here reaches a committed artifact and no emission-scoped gate sees it; `test.ts` constructs it.
 *
 * WHAT IT IS. An outline/text control's hover/pressed/selected fill is the category's EXISTING fill color,
 * laid over whatever it sits on at an EXISTING opacity step:
 *   page:    `interactive.<c>.fill.rest`          at `opacity.20` hover, `opacity.30` pressed, `opacity.10` selected
 *   inverse: `inverse.interactive.<c>.fill.rest`  (the resolved role — the fill the owner sets per category
 *            in the plugin, so its hue follows that setting with nothing re-derived here)
 * Translucent by design, like the overlay wash: one binding works on any ground, so a destructive outline
 * hovers red-tinted rather than gray. No color primitive and no opacity token is minted — the role is the
 * pair (fill, step), which is what `tint` records and what both the tree and the Figma plan carry.
 *
 * WHAT IT REPLACED, and why twice. Until #1614 the tint was an opaque PALETTE STEP from a nominal table
 * (100/150 light, 900/850 dark), "an actual fill color that only looks like a tint": on ref-legacy-redesign's
 * light-mode `neutral.950` band the hover was `neutral.900`, ΔE00 2.00. PR #1622 then baked the fill
 * composite into generated core primitives (`core.palette.tint.*`); the owner superseded that in favor of
 * this — no new primitives, the existing fill at an existing opacity token.
 *
 * EACH MODE CHOOSES ITS OWN STEP (#6671, owner B, 2026-12-26). The step is chosen per (mode, ground, category, state) from
 * that mode's colors alone, so a color picked in one mode moves only that mode and the modes generated from it, and a high
 * contrast mode takes its own strength without moving light's or dark's. It was one step across every mode while the Figma
 * tint was a PAINT opacity, which cannot vary by mode; since #1646 the tint is a variable with a value per mode.
 *
 * THE TWO GUARDS, both along the scale, never to an in-between value:
 *   · TEXT (hover only): if the hover label fails its bar on the COMPOSITED result, step DOWN
 *     (20 → 10 → 5). ref-legacy-redesign's page primary and ref-legacy-redesign/Aurora's band primary land on `opacity.10`.
 *     At `opacity.5` it stops; a brand that still fails there is left failing, and the contrast sweep below
 *     warns — the rule is not to invent a value.
 *   · VISIBILITY (#1621, "stronger for neutral"): if the composite is not perceptibly different from its
 *     ground (ΔE00 < 2.3 — a light-gray `neutralEmphasis: subtle` fill at 20% is), step UP to
 *     the minimum step that is visible, capped by the hover's text bar. Pressed steps up the same way,
 *     and always sits at least one step above hover so it still reads as coming forward. Selected is exempt:
 *     it is a literal `opacity.10` in every column, never stepped up (#5185, owner 2026-12-09). The tint is
 *     never a selected control's only cue (Tag has an outline and a check, Toggle button an outline, Nav item
 *     an edge and a bold label), so a column where 10% reads faintly, the light-gray neutral page wash, still
 *     shows its selection.
 * PRESSED/SELECTED ARE UNGATED for text (#1281): `min: 0`, the ratio still computed and published.
 *
 * READS THE SETTLED ROLES. Fill, ground and ink are read off each mode's final roles, so an override on the
 * fill or the ink (the per-mode override layer runs inside `resolveMode`) is what the tint follows and is
 * measured against. A subtle fill itself has nothing to override: it is not a color, it is a step, and an
 * `overrides` entry naming one is refused in `resolveMode` (#3072) rather than dropped here.
 */
const settleSolidTint = (theme: Theme, results: ModeResult[], only?: { color: string; state: 'selected' }): void => {
  const steps = OPACITY_STEPS.filter((s) => s > 0);
  // `only` (owner, 2026-09-29): one leaf on the page ground — the overlay-neutral brand's selected tint. The step
  // is still chosen by the rule below (selected is its literal `opacity.10`, #5185 owner 2026-12-09), so the value is
  // the one a solid-tint brand would carry.
  const columns = only ? [only.color] : ['primary', 'neutral', 'destructive', ...theme.interactivePalettes.map((p) => p.name)];
  const grounds = [['', 'background.primary', 'page'], ['inverse.', 'inverse.background.primary', 'band']] as const;
  // #3335 (Q3335.3 A): where the tinted wash starts is the brand's `outlineWash` under `solid-tint`, else 20/30. The
  // overlay brand's one selected leaf (`only`) is not the wash the brand tunes, so it keeps the tinted default.
  // Selected reads neither: it starts at `TINT_NOMINAL.selected` in every brand (#5185, owner 2026-12-09).
  const start = only ? { hover: TINT_NOMINAL.hover, pressed: TINT_NOMINAL.pressed } : outlineWashSteps('solid-tint', theme.outlineWash)!;
  const nominalOf = (st: string): number => (st === 'hover' ? start.hover : st === 'selected' ? TINT_NOMINAL.selected : start.pressed);
  for (const [prefix, groundKey, groundName] of only ? grounds.slice(0, 1) : grounds) {
    for (const color of columns) {
      // A button that keeps the brand color as entered (#5976) leaves the tint where it was: on the step it would have taken, its edge.
      const fillKeyIn = (m: ModeResult): string => `${prefix}interactive.${color}.${prefix === '' && (m.roles[`interactive.${color}.fill-edge`]?.min ?? 0) > 0 ? 'fill-edge' : 'fill.rest'}`;
      // Every mode must carry the fill and the ground, or the role would be emitted in some modes only.
      if (!results.every((m) => m.roles[fillKeyIn(m)] && m.roles[groundKey])) continue;
      for (const m of results) {
        const fillRole = must(m.roles[fillKeyIn(m)], `${m.mode} fill`), fill = hexToRgb(fillRole.hex);
        const ground = hexToRgb(must(m.roles[groundKey], `${m.mode} ${groundKey}`).hex);
        const inkKeyOf = (st: string) => `${prefix}interactive.${color}.text.${st === 'selected' ? 'pressed' : st}`;
        // The wash at the alpha that ships (#3698 finding 7a), so the step the guards pick and the ratio published below
        // measure the same wash.
        const washed = (s: number): RGB => composite(ground, fill, emittedAlpha(s / 100, theme.colorFormat));
        const read = (st: string, s: number): number | undefined => { const ink = m.roles[inkKeyOf(st)]; return ink && contrast(hexToRgb(ink.hex), washed(s)); };
        const legible = (st: string, s: number) => (read(st, s) ?? Infinity) >= (m.roles[inkKeyOf(st)]?.min ?? 0);
        const visible = (s: number) => deltaE2000(washed(s), ground) >= TINT_VISIBLE_DE;

        // hover: the text guard steps down; failing nothing, the visibility guard steps up under the text cap.
        // Both nominals are opacity steps (`OUTLINE_WASH_STEPS` or `TINT_NOMINAL`), so `indexOf` finds them; `stepAt`
        // names the miss if one ever is not, rather than measuring an `undefined` alpha.
        const stepAt = (i: number): number => must(steps[i], `opacity step ${i}`);
        let h = steps.indexOf(nominalOf('hover'));
        if (!legible('hover', stepAt(h))) { while (h > 0 && !legible('hover', stepAt(h))) h--; }
        else while (!visible(stepAt(h)) && h + 1 < steps.length && legible('hover', stepAt(h + 1))) h++;
        // pressed/selected: ungated for text; at least one step above hover, then up until visible. A hover already on
        // the top step leaves no step above it, so pressed stays on the top step (#1182: before this it read past the
        // ladder's end and wrote `alpha: NaN`), the clamp the opaque-fill branch takes for the same case.
        let p = Math.min(Math.max(steps.indexOf(nominalOf('pressed')), h + 1), steps.length - 1);
        while (!visible(stepAt(p)) && p + 1 < steps.length) p++;
        // selected (#5185): a literal `opacity.10` in every column, with no visibility step-up and no 50% exception
        // for the neutral page column (owner, 2026-12-09). Not tied to pressed: a selected control rests in that state, and a
        // resting tint reads quieter than a press (owner, 2026-12-08). The tint is never the only selected cue.
        const sel = steps.indexOf(nominalOf('selected'));

        for (const [st, i] of [['hover', h], ['pressed', p], ['selected', sel]] as const) {
          if (only && st !== only.state) continue;
          const step = stepAt(i);
          const nominal = nominalOf(st);
          const why = step < nominal ? `, stepped down from opacity.${nominal} to keep the ${st} label legible`
            : step > nominal ? `, stepped up from opacity.${nominal} so the ${st} is visible on the ${groundName}` : '';
          const inkKey = inkKeyOf(st);
          m.roles[`${prefix}interactive.${color}.subtle-fill.${st}`] = {
            path: fillRole.path,
            // The SELECTED fill has two users since 2026-09-29 (an outline/text control, and a control the user
            // selects in place, Tag's select type), so its sentence names both rather than one.
            description: `${color} interactive subtle fill${prefix ? ' on a dark / inverse surface' : ''} — ${st} (the ${color} fill at opacity.${step}${why}; translucent, ${st === 'selected' ? 'the selected background of a selectable control or an outline/text control' : `the outline/text control's ${st} background`})`,
            // Measured at the alpha that ships (#3698 finding 7a), as the overlay paths above do (`emittedAlpha`).
            ratio: read(st, step) ?? 0,
            // A WASH (#963): `against` is the ground it composites over, `legibleFor` the ink that must survive
            // on the result — which is what `min` bounds. `hex` is the OPAQUE fill; `alpha` is the step.
            against: groundKey, legibleFor: inkKey, model: 'ink-on-composite',
            min: st === 'hover' ? m.roles[inkKey]?.min ?? 0 : 0,
            hex: fillRole.hex, alpha: step / 100,
            tint: { fill: fillKeyIn(m), opacity: step },
          };
        }
      }
    }
  }
  // The contrast sweep `resolveMode` ends with, for the roles this pass added.
  for (const m of results) {
    const failing = Object.entries(m.roles).filter(([k, r]) => r.tint && r.min > 0 && !(r.ratio >= r.min)).map(([role, r]) => ({ role, ratio: r.ratio, min: r.min }));
    if (failing.length) m.warnings = [...(m.warnings ?? []), ...failing];
  }
};
