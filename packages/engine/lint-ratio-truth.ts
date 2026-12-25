/**
 * Prism3 engine — THE REPORTED CONTRAST RATIO IS THE REAL ONE (#956).
 *
 * Every contrast-gated role records three things: its own colour, the role it was measured
 * `against`, and the `ratio` between them. This gate recomputes that ratio from the two FINAL
 * emitted colours and asserts the recorded number matches — then asserts the result clears the
 * role's `min`, or that a warning admits it does not.
 *
 * ── WHY THIS COULD NOT BE A CHECK ON `ratio` ────────────────────────────────────────────────────
 *
 * `test.ts` has asserted "all mode contrast contracts hold" for a long time, in this shape:
 *
 *     roles.filter(([, r]) => r.min > 0 && r.ratio < r.min)
 *
 * It reads `r.ratio` — the number the derivation wrote down. So it asks the reporting path whether
 * the reporting path is correct, and in the one failure mode that matters it agrees with itself.
 * Measured: with an inverse band routed through the override post-pass, `text.on-inverse.primary`
 * recorded 18.10 against a band it was never measured on, where the true ratio was **1.71**. Every
 * contract check passed. 43 of 53 gated roles were in that state and nothing in the tree could see
 * it, because nothing in the tree computed contrast from the final colours.
 *
 * **That is the entire reason this file exists, and the rule it encodes is general: a gate whose
 * EXPECTED comes from the code under test is a tautology wearing an assertion's clothes.** `docs/34`
 * shape 1. The independence here is concrete — `contrast()` over two `hex` strings, never `r.ratio`
 * as an input to anything it concludes.
 *
 * ── WHAT IT SHARES WITH ITS SUBJECT, AND WHAT PINS THAT (#4246) ─────────────────────────────────
 *
 * `contrast()` is imported from `./color`, the same function the solver uses to choose every ink. So
 * the gate is independent of the RECORDED ratio, not of the FORMULA: a wrong WCAG formula would make
 * the solver and this recomputation agree, and arm A would read clean. Arm G holds the formula
 * itself, before any sweep: `contrast()` over literal hex pairs whose WCAG 2.x ratios are typed below
 * (worked out by hand from the spec, not by calling the engine), including the AA and AAA pivots
 * `#767676`/`#777777` and `#595959`, and CR-01's `#007ea1` on black at 4.499. It is the one arm that
 * does not trust `contrast()`. `test.ts` holds literal arms of its own (white on black is 21), but
 * those are another suite's; this gate no longer borrows them (docs/34 shape 18).
 *
 * ── WHY IT SWEEPS DECLARED SURFACES AND NOT JUST THE CORPUS ─────────────────────────────────────
 *
 * The corpus builds every brand at its declared defaults, and at defaults every brand is clean — the
 * defect needs a ground that MOVED. A gate that only ran the corpus would report a confident zero
 * over exactly the inputs that cannot exhibit the bug (`docs/34` shape 14: calibrated below its own
 * motivating defect). So `CASES` below moves each ground deliberately, including to values no sane
 * brand would pick, because the question is whether the bookkeeping survives — not whether the
 * result is pretty.
 *
 * ── THE ARMS ────────────────────────────────────────────────────────────────────────────────────
 *
 *   A. HONESTY   — recomputed ratio == recorded ratio. Catches a ground moving without its
 *                  dependents being re-derived, which is the #956 defect itself. Dispatches on each
 *                  role's DECLARED `model`, so both contrast shapes are recomputed rather than one
 *                  being taken on trust:
 *
 *                    ink-on-surface   truth = contrast(me, against)
 *                    ink-on-composite truth = contrast(legibleFor, composite(against, me, alpha))
 *
 *                  The second branch did not exist until #963, and could not have: an overlay's
 *                  `against` named the INK, and the ground it composited over was recorded nowhere,
 *                  so the middle term was simply missing. All 18 per mode were excluded — 1,296 per
 *                  run taken on trust. Now `against` means the same thing on every role and the
 *                  wash carries `legibleFor`, so they are verified like anything else.
 *   B. CONFESSION— a role below its `min` is named in `warnings`. "Generated output always complies"
 *                  is not achievable against every ground a user may declare (no ink is 4.5:1 on
 *                  mid-grey), so the promise that CAN be kept is: it complies, or it says so.
 *   C. RESOLUTION— every `against` names a role that exists, or a step on one of this theme's ramps.
 *                  This is the arm that would have caught nine `against` strings still pointing at
 *                  the pre-#892 `text.on-inverse` after it became a group: they resolved to nothing,
 *                  fell back to the page surface, and no compiler complained because an `against`
 *                  is data, not a reference.
 *
 *                  A PALETTE-STEP ground is the contrast floor (`cfg.floorName`, e.g. `neutral.050`):
 *                  foreground inks, links and `interactive.<c>.fill.*` are measured on it, and it is a
 *                  ramp primitive, not a role. Until #1986 this arm SKIPPED any `against` shaped like
 *                  a step, so arm A never recomputed those ratios at all: 1,640 corpus ratios and
 *                  7,544 sweep ratios per run taken on trust. The step's colour is read off the
 *                  EMISSION (#2097 item 4): the committed `out/<brand>.tokens.json` for a corpus
 *                  brand that has one, and that case's own `buildTree` output for the rest. Until
 *                  #2097 it was read off `theme.palettes`, the emitter's INPUT — independent of the
 *                  engine's ground lookup, but not of the data, so an emitter writing a step's
 *                  primitive wrong agreed with itself here. `theme.palettes` still says WHICH ramps
 *                  exist; it never supplies a value. A step-shaped `against` that is on no ramp fails
 *                  here rather than being skipped. Turning it on found #2025 on day one: the override pass re-rated every
 *                  overridden floor role on the page, 22 rows in this sweep recording a ratio the
 *                  tree did not contain. That is fixed (#2032); this arm is what holds it.
 *
 *                  NOT covered, and filed as #2026: whether the floor step is the RIGHT step. With a
 *                  declared `surfaces.<mode>.secondary`, the floor follows the tier; a floor left
 *                  behind at `neutral.050` leaves every ratio here honest for the step it names, so
 *                  this gate stays green. Tying the floor to `background.secondary` is another check.
 *   D. REFUSAL   — a ground that HAS a declarative input is rejected by the override layer, and the
 *                  rejection names that input. Added after a mutation showed deleting the refusal
 *                  left arms A-C entirely clean: they build themes through `surfaces`, so they never
 *                  exercise the `overrides` route the refusal guards. A rule nothing holds is a
 *                  comment.
 *   E. LABELLING — the declared `model` and the shape it implies agree, both directions: a wash
 *                  carries `legibleFor` + `alpha` and both resolve; anything else carries no stray
 *                  `legibleFor`. Runs BEFORE arm A uses the model to choose a recomputation, so a
 *                  mislabelled role fails saying it is mislabelled rather than being measured the
 *                  wrong way and reported as a ratio error — two very different debugging sessions.
 *
 *                  It CROSS-CHECKS two independently-declared things; it does not infer the model
 *                  from `alpha`. That distinction is load-bearing rather than pedantic:
 *                  `scrim.default` carries `alpha: 0.4` and is genuinely `ink-on-surface`, so the
 *                  inference would misclassify a real role on day one — which is exactly why the
 *                  model is declared at the `put` site instead of being read off the data.
 *   G. FORMULA   — `contrast()` returns the WCAG ratio for literal pairs (#4246). Runs first, and
 *                  is the only arm whose expected values come from outside the engine.
 *   F. SECOND PAIR — a role's `alsoAgainst` (#1745) names a role that exists, and a pair below its
 *                  bar is named by a warning carrying that partner in `against`. Measured from the
 *                  two hex values; the engine stores no ratio for the pair, so arm A has nothing to
 *                  hold, and B's confession is keyed apart so one pair cannot excuse the other.
 *   H. FLOOR     — every role carries at least the minimum `FLOORS` types for it, against a named ground, and every
 *                  role `NO_FLOOR` lists carries none (#1063). Arms A, B and F choose what to check by reading the
 *                  role's own `min` and `alsoAgainst`, so a family that lost either left every arm at once: `min` set
 *                  to 0 on `inverse.text.*` read clean with 3,192 fewer ratios. EXPECTED here is typed in this file,
 *                  never read off the role. `HELD_PAIRS` does the same for second pairs. A role in neither table
 *                  fails, so a new family is classified the day it is emitted.
 *
 *   I. SEE-THROUGH — a partner that is a see-through surface (`foreground.<status>-subtle` in a standard dark mode,
 *                  #5792) is measured as what is SEEN: its color laid over each ground it sits on, at the alpha that
 *                  ships, the lowest taken. The grounds are typed here (`SEEN_OVER`), not read from the engine's list, and
 *                  the blend is this file's own arithmetic, so an engine that measured the opaque fill, or left out the
 *                  card, disagrees by name. It also holds the surface to the fill role and opacity it names.
 *   J. PRESSED LABEL — an outline or text control's pressed label and icon clear their minimum on the neutral or tinted
 *                  wash pressed paints, over the mode's page or inverse band (#4159, owner A on both), or a warning
 *                  names that wash. Dark and high contrast; light keeps the owner's exemption (#1387), pinned in test.ts.
 *
 * ── `against: 'self'` COVERS TWO CASES, AND THIS GATE CHECKS NEITHER (#1045) ────────────────────
 *
 * Arms A, B, C and E skip a role whose `against` is `'self'` (`ratio: 1`, `min: 0`). Only arm F runs
 * before that skip. The one declaration means two different things, and the skip is right only for
 * the first:
 *
 *   1. NO CONTRAST PAIR. A fill nothing is measured on: the `putSurf` surfaces, `scrim.default`, the
 *      glass fills, and each veil polarity's `clear` end. There is no claim, so the skip loses nothing.
 *   2. A REAL CONTRACT AGAINST A GROUND THE VOCABULARY CANNOT NAME. The media veil's rungs,
 *      `color.veil.<polarity>.<subtle|medium|strong>`: each alpha is the least emitted step clearing
 *      3, 4.5 or 7:1 over the worst pixel of an unknown photograph (sRGB white under a dark veil,
 *      black under a light one). `against` has no name for that pixel, so these roles declare `'self'`
 *      too (`modes.ts`, "WHY THESE ROLES RECORD NO RATIO").
 *
 * Case 2's contract is held in `test.ts` §9c ("THE MEDIA VEIL"), not here. Its arm A re-derives each
 * rung's alpha from WCAG's floors and asserts the step below fails. So a `'self'` role passing this gate
 * means "no claim checked here", not "no claim". A new role in case 2 needs its own arm beside §9c,
 * because this gate will skip it. The owner chose this note over a new `against` vocabulary or a third
 * `model` (#1045, option C).
 *
 * Run: `npx tsx packages/engine/lint-ratio-truth.ts`
 */
import { brandTheme, BrandInput } from './theme';
import { resolveAllModes, GROUND_INPUT } from './modes';
import { contrast, hexToRgb, composite, luminance } from './color';
import { corpus, MINIMAL_BRAND } from './token-contract';
import { buildTree } from './tree';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
// `groundsOf` lives in `grounds.ts` since #988 — a module other files can import without running
// this gate. See that file's header for why a gate script cannot also be a library.
import { groundsOf } from './grounds';

/** A ratio is a float; equality is "the same number", not "close enough to pass". */
const EPS = 0.02;

const HERE = dirname(fileURLToPath(import.meta.url));
/**
 * The corpus brands with a COMMITTED tree (#2097 item 4), named literally: each one's step colours are
 * read from `out/<id>.tokens.json`, which a regen wrote and this run did not. Literal rather than "any
 * corpus id with a file", so a file that moves or a corpus id that is renamed fails by name below instead
 * of quietly falling back to the in-memory emission (docs/34 shape 9).
 */
const COMMITTED_TREES = ['ref-legacy', 'aurora', 'harbor', 'ref-standard'];
/** An emitted colour `$value` as `#rrggbb`. The corpus emits two formats: hex, and `rgb(r, g, b)` (ref-legacy's
 *  `colorFormat`). Anything else is `undefined`, and the caller fails the step by name. */
const emittedHex = (v: unknown): string | undefined => {
  if (typeof v !== 'string') return undefined;
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  const m = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/.exec(v);
  return m ? `#${m.slice(1, 4).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}` : undefined;
};

/**
 * Ground moves worth proving the bookkeeping against. Deliberately includes grounds the ramp cannot
 * serve (mid-grey) — arm B's whole subject is what the engine says when it comes up short, so a case
 * list of only workable surfaces would never exercise it.
 */
const CASES: Array<{ label: string; input: BrandInput }> = [
  { label: 'defaults', input: MINIMAL_BRAND },
  ...([950, 700, 500, 300, 100] as const).flatMap((n) => [
    { label: `surfaces.light.inverseBase=${n}`, input: { ...MINIMAL_BRAND, surfaces: { light: { inverseBase: n } } } as BrandInput },
    { label: `surfaces.light.base=${n}`, input: { ...MINIMAL_BRAND, surfaces: { light: { base: n } } } as BrandInput },
  ]),
  // A bright brand whose button keeps its color as entered (#5976): the edge carries the fill's bar.
  { label: 'exactBrandColor, bright primary', input: { ...MINIMAL_BRAND, primary: { l: 0.95, c: 0.19, h: 108 }, exactBrandColor: true } as BrandInput },
  { label: 'surfaces.dark.inverseBase=25', input: { ...MINIMAL_BRAND, surfaces: { dark: { inverseBase: 25 } } } as BrandInput },
  { label: 'surfaces.light.inverseBase=black', input: { ...MINIMAL_BRAND, surfaces: { light: { inverseBase: 'black' } } } as BrandInput },
  // AN INK WRITTEN BEFORE ITS FILL (#6098), a pair short of its minimum in each: the engine rated the ink on the fill the
  // override was about to replace, and called it a pass. The override sweep below moves one role a case, so it can't see order.
  { label: 'overrides.light[disabled.on-fill, disabled.fill], ink first', input: { ...MINIMAL_BRAND, overrides: { light: { 'disabled.on-fill': { palette: 'neutral', step: '600' }, 'disabled.fill': { palette: 'neutral', step: '500' } } } } as BrandInput },
  { label: 'overrides.light[inverse.interactive.primary.on-fill, .fill.rest], ink first', input: { ...MINIMAL_BRAND, overrides: { light: { 'inverse.interactive.primary.on-fill': { palette: 'primary', step: '600' }, 'inverse.interactive.primary.fill.rest': { palette: 'primary', step: '500' } } } } as BrandInput },
  // A PLAIN WHITE OR BLACK SECOND TIER (#6104): the floor is then named `white` or `black`, a ground no other case has, and
  // the override layer measured the pick on the page instead.
  { label: 'surfaces.light.secondary=white, overrides.light[text.tertiary]', input: { ...MINIMAL_BRAND, surfaces: { light: { base: 100, secondary: 'white' } }, overrides: { light: { 'text.tertiary': { palette: 'neutral', step: '400' } } } } as BrandInput },
  { label: 'surfaces.dark.secondary=black, overrides.dark[text.secondary]', input: { ...MINIMAL_BRAND, surfaces: { dark: { base: 900, secondary: 'black' } }, overrides: { dark: { 'text.secondary': { palette: 'neutral', step: '100' } } } } as BrandInput },
  // A second-pair shortfall reached through `surfaces`, the route a client brand takes (#1745): a band where
  // `inverse.text.primary` still clears its OWN 7:1 on the band (7.56) but only 4.25 on the band's third
  // step, `inverse.foreground.tertiary`. None of the steps above lands there — 700 clears the second pair
  // and 500 flips the ink to the dark end. The override sweep reaches one too (overriding the ink to
  // `neutral.500`), so arm F is exercised by both routes rather than by an override alone.
  { label: 'surfaces.light.inverseBase=650', input: { ...MINIMAL_BRAND, surfaces: { light: { inverseBase: 650 } } } as BrandInput },
  // Arm I's shortfalls (#5792): in dark, `danger.400` clears 4.5:1 on the floor and on the see-through danger background over
  // the page (4.9), and misses it over a card (4.4), so only a check that sees through the background, and looks past the
  // page, asks for the warning. The second case sets a lighter card, so the card alone is what `danger.350` misses on.
  // A black label on the button in light, where no corpus brand has one.
  { label: 'a hot pink primary', input: { ...MINIMAL_BRAND, primary: { l: 0.62, c: 0.27, h: 350 } } as BrandInput },
  { label: 'overrides.dark[text.danger]=danger.400', input: { ...MINIMAL_BRAND, overrides: { dark: { 'text.danger': { palette: 'danger', step: '400' } } } } as BrandInput },
  { label: 'overrides.dark[foreground.primary]=neutral.750, [text.danger]=danger.350', input: { ...MINIMAL_BRAND, overrides: { dark: { 'foreground.primary': { palette: 'neutral', step: '750' }, 'text.danger': { palette: 'danger', step: '350' } } } } as BrandInput },
];


/**
 * ONE CASE PER GROUND, ROUTED THROUGH `overrides` (#964).
 *
 * These exist because of a hole this gate had and could not see. Every case above builds through
 * `surfaces`, so arms A–C never exercised the `overrides` route at all — the same blindness that let
 * #962's ground refusal go unheld until arm D was written for it. A re-derivation could have landed
 * and left this gate green without ever having checked it.
 *
 * **Written and confirmed FAILING before the fix that makes them pass.** Against the pre-#964 engine
 * they report 700+ stale ratios across the 18 grounds that have no declarative input. A gate authored
 * after the fix cannot tell you the fix was needed, and this one is the whole evidence that it was.
 *
 * DISCOVERED, not hardcoded: the ground set comes from the tree, so a role that becomes a ground is
 * covered the day it does rather than the day someone remembers. That is discovery of WHAT TO TEST —
 * the EXPECTED is still `contrast()` over final colours and never the engine's own bookkeeping. The
 * floor below guards the one risk this takes on, which is the discovery silently returning few.
 *
 * Two steps per ground rather than one: a ground already sitting near `500` barely moves when pushed
 * there, and a case that does not move the colour cannot detect a stale dependent no matter how
 * broken the engine is.
 */
const OVERRIDE_CASES = (): Array<{ label: string; ground: string; input: BrandInput }> =>
  groundsOf(brandTheme(MINIMAL_BRAND)).flatMap((ground) =>
    (GROUND_INPUT[ground] ? [] : ['500', '100']).map((step) => ({
      // A ground WITH a declarative input is excluded here because the engine refuses it outright —
      // that refusal is arm D's subject, and routing it through this sweep would only re-assert the
      // throw under a second name.
      label: `overrides.light[${ground}]=neutral.${step}`,
      ground,
      input: { ...MINIMAL_BRAND, overrides: { light: { [ground]: { palette: 'neutral', step } } } } as BrandInput,
    })));

/**
 * ARM H's EXPECTED (#1063): the least each role's `min` may be, in the standard modes and in high contrast. Typed by hand,
 * never derived from `modes.ts`: a table built from the role's own `min` would shrink with it (docs/34 shape 15). A new
 * role joins a row here or in `NO_FLOOR`. Lowering a number or moving a row to `NO_FLOOR` gives up a contrast promise,
 * which is the owner's call and never the way to make this arm pass.
 *
 * `icon: true` marks the icons that follow their text unless the brand declares `iconContrast: '3:1'`, WCAG 1.4.11's bar
 * for non-text. That is the brand's input, not something the derivation writes on the role.
 */
/** `dark` is dark's own number where the owner set one below `standard`. */
type Floor = { what: string; roles: RegExp; standard: number; hc: number; icon?: true; dark?: number };
const FLOORS: readonly Floor[] = [
  { what: 'the strongest ink', roles: /^(inverse\.)?((text|icon)\.primary|field\.caret)$/, standard: 7, hc: 15 },
  { what: 'body text', roles: /^(inverse\.)?text\.(secondary|brand|success|warning|danger|info|link\.\w+)$/, standard: 4.5, hc: 7 },
  { what: 'icons beside body text', roles: /^(inverse\.)?icon\.(secondary|brand|success|warning|danger|info|link\.\w+)$/, standard: 4.5, hc: 7, icon: true },
  { what: 'large text and quiet icons', roles: /^(inverse\.)?(text|icon)\.(tertiary|\w+-subtle)$/, standard: 3, hc: 4.5 },
  { what: 'ink on a status fill', roles: /^(text|icon)\.on-\w+$/, standard: 4.5, hc: 4.5 },
  { what: 'ink on a control fill', roles: /^(inverse\.)?interactive\.\w+\.on-(fill|selected-fill)$/, standard: 4.5, hc: 4.5 },
  { what: 'control text and icons', roles: /^(inverse\.)?interactive\.\w+\.(text|icon)\.\w+$/, standard: 4.5, hc: 7 },
  { what: 'ink over a control wash', roles: /^(inverse\.)?interactive\.\w+\.(overlay\.\w+|subtle-fill\.hover)$/, standard: 4.5, hc: 7 },
  { what: 'control edges and marks', roles: /^(inverse\.)?interactive\.\w+\.(border|indicator)\.\w+$/, standard: 3, hc: 4.5 },
  { what: 'a selected control on the page', roles: /^interactive\.\w+\.selected-fill\.\w+$/, standard: 3, dark: 2, hc: 7 },
  { what: 'a selected control on the inverse surface', roles: /^inverse\.interactive\.\w+\.selected-fill\.\w+$/, standard: 3, hc: 4.5 },
  { what: 'a solid control fill on the page', roles: /^interactive\.(primary|destructive)\.fill\.(rest|focused|selected)$/, standard: 3, hc: 7 },
  // 2:1 in dark alone (#5792, owner Q5792.8 B): the fill gets darker under a white label, and the label carries the control.
  { what: 'a hovered or pressed solid control fill on the page', roles: /^interactive\.(primary|destructive)\.fill\.(hover|pressed)$/, standard: 3, dark: 2, hc: 7 },
  { what: 'a solid control fill on the inverse surface', roles: /^inverse\.interactive\.\w+\.fill\.\w+$/, standard: 3, hc: 4.5 },
  { what: 'a solid status fill', roles: /^(inverse\.)?foreground\.(brand|success|warning|danger|info)$/, standard: 3, hc: 7 },
  { what: 'disabled ink and edges', roles: /^(inverse\.)?disabled\.(on-fill|text|icon|border)$/, standard: 3, hc: 4.5 },
  { what: 'field edges', roles: /^(inverse\.)?field\.border\.\w+$/, standard: 3, hc: 4.5 },
  { what: 'placeholder text', roles: /^(inverse\.)?field\.placeholder$/, standard: 4.5, hc: 7 },
  { what: 'a meaningful edge', roles: /^(border\.tertiary|(inverse\.)?border\.(brand|success|warning|danger|info|focus))$/, standard: 3, hc: 4.5 },
  // Drawn in high contrast alone (#6032): transparent in light and dark, where the fill tells the option apart.
  { what: 'the selected segment\'s edge', roles: /^border\.selected$/, standard: 0, hc: 4.5 },
  { what: 'the raised inverse surface', roles: /^inverse\.foreground\.tertiary$/, standard: 3, hc: 4.5 },
  { what: 'the track under a value mark', roles: /^track\.fill$/, standard: 3, hc: 3 },
];
/** A fill that keeps the brand color as entered (#5976) hands its bar to its edge, so the two are judged together: the edge
 *  carries the bar the fill would, and the fill none. An edge with no bar is transparent, and its fill keeps it. */
const EDGED_FILL = /^(interactive\.\w+)\.fill\.(rest|hover|pressed|focused)$/, FILL_EDGE = /^(?:inverse\.)?interactive\.\w+\.fill-edge$/;
/** ARM H: the roles that carry no minimum of their own, and why. One that gains a minimum moves to `FLOORS`. */
const NO_FLOOR: ReadonlyArray<{ roles: RegExp; why: string }> = [
  { roles: /^(inverse\.)?background\.\w+$|^foreground\.(primary|secondary|tertiary|raised|selected)$|^inverse\.foreground\.(primary|secondary)$/, why: 'a surface: the inks on it carry the minimum' },
  { roles: /^(inverse\.)?(foreground\.\w+-subtle|disabled\.fill|field\.fill)$/, why: 'a quiet fill: the ink or the edge on it carries the minimum' },
  { roles: /^interactive\.neutral\.fill\.\w+$/, why: 'the quiet neutral fill: `interactive.neutral.on-fill` carries the minimum' },
  { roles: /^(inverse\.)?interactive\.\w+\.hover-fill\.\w+$/, why: 'a quiet fill: the ink on it carries the pair, held by HELD_PAIRS' },
  { roles: /^(inverse\.)?interactive\.\w+\.subtle-fill\.(pressed|selected)$/, why: 'measured and published, with no minimum (#1281)' },
  { roles: /^interactive\.\w+\.indicator\.halo\.\w+$/, why: 'a decorative ring around a mark that carries its own minimum' },
  { roles: /^(inverse\.)?border\.(primary|secondary)$|^inverse\.border\.tertiary$|^border\.transparent$/, why: 'a decorative edge' },
  { roles: /^(scrim|glass)\.\w+$/, why: 'a cover with no ink of its own' },
  { roles: /^veil\.\w+\.\w+$/, why: 'its contract is against a photograph, held in test.ts §9c (see the header)' },
];
/** ARM H, second pairs: the partner each role must also be measured against, wherever the mode emits that partner. */
const HELD_PAIRS: ReadonlyArray<{ roles: RegExp; partner?: string; standard: number; hc: number; icon?: true }> = [
  { roles: /^(inverse\.)?text\.(brand|success|warning|danger|info)$/, partner: '$1foreground.$2-subtle', standard: 4.5, hc: 7 },
  { roles: /^(inverse\.)?icon\.(brand|success|warning|danger|info)$/, partner: '$1foreground.$2-subtle', standard: 4.5, hc: 7, icon: true },
  { roles: /^((?:inverse\.)?interactive\.\w+)\.(?:text|icon)\.(hover|pressed)$/, partner: '$1.hover-fill.$2', standard: 4.5, hc: 7 },
  { roles: /^inverse\.foreground\.tertiary$/, partner: 'inverse.text.primary', standard: 4.5, hc: 4.5 },
  // The label's minimum covers hover and pressed on the page (#5792, owner Q5792.9 B).
  { roles: /^(interactive\.\w+)\.fill\.(?:hover|pressed)$/, partner: '$1.on-fill', standard: 4.5, hc: 4.5 },
  { roles: /^track\.fill$/, partner: 'interactive.neutral.indicator.rest', standard: 3, hc: 3 },
  // No partner named: the engine picks the lowest of five grounds, and which one that is moves with the brand.
  { roles: /^border\.tertiary$/, standard: 3, hc: 4.5 },
];
type FloorRole = { hex?: string; against?: string; ratio?: number; min?: number; alsoAgainst?: { against: string; min: number } };
const STANDARD_MODES = ['light', 'dark'], HC_MODES = ['hc-light', 'hc-dark'];
/** ARM H's judgment, over roles it is handed, so the self-check below drives the code the sweep does. `used` collects
 *  each table row that classified a role, so a row nothing matches is reported as stale. */
const judgeFloors = (mode: string, roles: Record<string, FloorRole>, iconAtNonText: boolean, used: Set<object>): string[] => {
  const hc = HC_MODES.includes(mode);
  if (!hc && !STANDARD_MODES.includes(mode)) return [`FLOOR: mode '${mode}' is neither a standard nor a high contrast mode this arm knows, so no minimum was checked in it`];
  const least = (f: { standard: number; hc: number; icon?: true; dark?: number }): number => f.icon && iconAtNonText ? (hc ? 4.5 : 3) : hc ? f.hc : mode === 'dark' && f.dark !== undefined ? f.dark : f.standard;
  const out: string[] = [];
  for (const [key, r] of Object.entries(roles)) {
    const fill = EDGED_FILL.exec(key), edge = fill ? roles[`${fill[1]}.fill-edge`] : undefined;
    if (FILL_EDGE.test(key)) {
      const none = !r.min && r.against === 'self';   // transparent: its fill keeps the bar
      if (!none && !((r.min ?? 0) >= (hc ? 7 : 3))) out.push(`FLOOR: '${key}' carries a minimum of ${r.min ?? 'nothing'}, and a fill's edge needs ${hc ? 7 : 3}:1, the bar its fill gave up`);
      continue;
    }
    if (edge?.min) { if (r.min) out.push(`FLOOR: '${key}' and its edge both carry a minimum, and the edge is the one that holds it`); continue; }
    const floors = FLOORS.filter((f) => f.roles.test(key)), none = NO_FLOOR.filter((f) => f.roles.test(key));
    for (const f of [...floors, ...none]) used.add(f);
    if (floors.length + none.length !== 1) out.push(`FLOOR: '${key}' matches ${floors.length + none.length} rows of FLOORS and NO_FLOOR, and needs exactly one: say what minimum the role carries, or why it carries none`);
    else if (none.length) {
      if (r.min) out.push(`FLOOR: '${key}' carries a ${r.min}:1 minimum, and NO_FLOOR says it has none (${none[0].why}): move it to FLOORS, so losing the minimum fails here`);
    } else {
      // In light, a colored button with a dark label gets lighter on hover and press, and may stand at 2:1 (Q5792.13 A, #5976).
      const st = /^(interactive\.(?!neutral\.)\w+)\.fill\.(?:hover|pressed)$/.exec(key), hexAt = (k: string): number => luminance(hexToRgb(roles[k]?.hex ?? '#000000'));
      const lifted = !!st && mode === 'light' && hexAt(`${st[1]}.on-fill`) < hexAt(`${st[1]}.fill.rest`) && hexAt(key) > hexAt(`${st[1]}.fill.rest`);
      const want = lifted ? 2 : least(floors[0]);
      if (!((r.min ?? 0) >= want)) out.push(`FLOOR: '${key}' carries a minimum of ${r.min ?? 'nothing'}, and ${floors[0].what} needs ${want}:1: without it no arm checks this role's contrast (#1063)`);
      else if (want > 0 && (!r.against || r.against === 'self' || r.ratio == null)) out.push(`FLOOR: '${key}' has a ${r.min}:1 minimum and ${r.ratio == null ? 'no recorded ratio' : `is measured against ${r.against ? "'self'" : 'nothing'}`}, so arm A skips it: name the ground it sits on (#1063)`);
    }
    for (const h of HELD_PAIRS) if (h.roles.test(key)) {
      const partner = h.partner && key.replace(h.roles, h.partner);
      if (partner && !(partner in roles)) continue;
      used.add(h);
      const got = r.alsoAgainst, want = least(h);
      if (!got || (partner && got.against !== partner) || !(got.min >= want))
        out.push(`FLOOR: '${key}' must also clear ${want}:1 against ${partner ? `'${partner}'` : 'its second ground'}, and carries ${got ? `${got.min}:1 against '${got.against}'` : 'no second pair'}: arm F reads only what the role carries, so this pair would go unchecked (#1063)`);
    }
  }
  return out;
};
/** ARM I — the grounds a see-through status background sits on, typed here from the decision (#5792): the page, its second
 *  tier (the contrast floor), a card and the raised panel. */
const SEEN_OVER = ['background.primary', 'background.secondary', 'foreground.primary', 'foreground.raised'];
/** ARM J's minimums, typed from the decision: 4.5:1 in dark, 7:1 in high contrast, an icon at its brand's own bar. */
const PRESSED = { standard: 4.5, hc: 7 } as const;
let pressedOnWash = 0;
let seenThrough = 0, shortPastPage = 0, shortOnCard = 0;

const failures: string[] = [];
const floorRowsUsed = new Set<object>();
let floorRoles = 0;
let checked = 0, confessions = 0, alsoChecked = 0, alsoConfessions = 0;

// ARM G — the formula (#4246). Every other arm recomputes ratios with the engine's own `contrast()`, so a wrong WCAG
// formula (an offset other than 0.05, a swapped coefficient, a wrong linearization threshold) would leave them all
// clean. These ratios are WCAG 2.x's, worked out from the spec for each pair and typed here, never computed by the
// engine. The pairs straddle the floors the engine solves to: 4.5 (`#767676` passes, `#777777` fails), 7 (`#595959`),
// and CR-01's `#007ea1` on black, which a rounding contrast() once lifted to 4.50.
const FORMULA_PINS: ReadonlyArray<readonly [string, string, number]> = [
  ['#ffffff', '#000000', 21],
  ['#000000', '#ffffff', 21],
  ['#ffffff', '#ffffff', 1],
  ['#767676', '#ffffff', 4.5422],
  ['#777777', '#ffffff', 4.4781],
  ['#595959', '#ffffff', 7.0047],
  ['#007ea1', '#000000', 4.4990],
];
for (const [a, b, want] of FORMULA_PINS) {
  const got = contrast(hexToRgb(a), hexToRgb(b));
  if (!(Math.abs(got - want) < 0.0001)) failures.push(`FORMULA: contrast(${a}, ${b}) = ${got.toFixed(4)}, but WCAG 2.x gives ${want.toFixed(4)} — the engine's contrast formula is wrong, so every ratio below would agree with it`);
}
// Of `checked`, the rows whose ground is a palette STEP (#1986), and of those, the corpus's. Counted apart
// so the floor below can hold the resolution itself, not just the total it is folded into.
let checkedOnStep = 0, corpusOnStep = 0;
// Of `checkedOnStep`, the rows whose step colour came from a COMMITTED tree (#2097 item 4), and which of
// `COMMITTED_TREES` were read. The floor below holds both, so the out/ read cannot quietly stop happening.
let committedOnStep = 0;
const committedRead = new Set<string>();

/** A ground that is a palette STEP (`neutral.050`), or plain `white` / `black` (#6104), rather than a role — a real,
 *  intentional form. */
const isPaletteStep = (s: string): boolean => s === 'white' || s === 'black' || /^[a-z][a-z0-9-]*\.\d+$/.test(s);

/**
 * For an OVERRIDE case: the ground that was overridden, and the roles as they stood WITHOUT it.
 * Arm B needs both to tell a shortfall that re-derived from one that did not (#979).
 */
type OverrideCtx = { ground: string; baseline: Record<string, { hex: string }> };

const sweep = (label: string, theme: ReturnType<typeof brandTheme>, ctx?: OverrideCtx, committed?: string): void => {
  // A palette-step ground's colour, read off the EMISSION by name (#1986, #2097 item 4): `<palette>.<key>`
  // → that step's primitive as the tree states it. Never the floor the engine measured against — the
  // lookup is by the name the role REPORTS, so a role whose recorded ground and real ground came apart
  // is measured against the one it names, which is the claim this gate holds. And never `theme.palettes`'
  // hex, which is the emitter's input: a step the emitter writes wrong must disagree with the ratio the
  // engine computed off its own ramp, not agree with it. A committed tree for a corpus brand, else this
  // case's own build (a sweep case has no committed tree).
  //
  // A COMMITTED_TREES file that is MISSING fails here, by name (#2136). Before, `readFileSync` threw ENOENT
  // and the gate died on a stack trace naming neither itself nor the tree, though the comment on
  // COMMITTED_TREES already promised a named failure (docs/34 shape 20). The brand is then swept from its
  // in-memory build, so the rest of the run still reports; FLOOR 6 below fails it too, since it was not read.
  const file = committed ? resolve(HERE, 'out', `${committed}.tokens.json`) : undefined;
  if (committed && !existsSync(file!)) {
    failures.push(`COMMITTED_TREES names '${committed}', but out/${committed}.tokens.json is missing`);
    committed = undefined;
  }
  const tree = committed ? JSON.parse(readFileSync(file!, 'utf8')) : buildTree(theme).tree;
  const emittedPalette = tree?.[theme.root]?.core?.palette;
  const stepHex = new Map<string, string>();
  for (const p of theme.palettes) for (const s of p.steps) {
    const v = emittedHex(emittedPalette?.[p.palette]?.[s.key]?.$value);
    if (v) stepHex.set(`${p.palette}.${s.key}`, v);
    else failures.push(`${label}: the ${committed ? `committed out/${committed}.tokens.json` : 'emitted tree'} has no readable color at ${theme.root}.core.palette.${p.palette}.${s.key} (got ${JSON.stringify(emittedPalette?.[p.palette]?.[s.key]?.$value)}), so ratios on that step cannot be checked against what ships.`);
  }
  for (const x of ['white', 'black']) { const v = emittedHex(emittedPalette?.[x]?.$value); if (v) stepHex.set(x, v); }
  if (committed && stepHex.size) committedRead.add(committed);
  for (const m of resolveAllModes(theme)) {
    const roles = m.roles as Record<string, { hex: string; against?: string; ratio?: number; min?: number; alpha?: number; model: string; legibleFor?: string; alsoAgainst?: { against: string; min: number }; tint?: { fill: string; opacity: number } }>;
    // A warning that carries `against` is about a role's SECOND pair (arm F), so it does not confess the
    // role's own pair — keyed apart, or a shortfall on one pair would silently excuse the other.
    // An override's UNRESOLVED-ground warning (#2034) names that ground in `unresolved`, never in `against`
    // (#2097 item 3), so it is keyed with the role's own pair, which is the ground it is about. Before that
    // it carried the ground in `against` and was read here as a second-pair confession for a pair that
    // does not exist. Arm C still reports the row itself, since its `against` resolves to nothing.
    // ARM H first: whether each role still carries what makes the arms below look at it.
    floorRoles += Object.keys(roles).length;
    for (const f of judgeFloors(m.mode, roles, theme.iconContrast === '3:1', floorRowsUsed)) failures.push(`${label}/${m.mode}: ${f}`);
    const warned = new Set((m.warnings ?? []).filter((w) => w.against == null).map((w) => w.role));
    const warnedAlso = new Set((m.warnings ?? []).filter((w) => w.against != null).map((w) => `${w.role} @ ${w.against}`));
    // ARM J — see the header. The blend is written out here, at the alpha that ships.
    if (m.mode !== 'light') for (const [key, r] of Object.entries(roles)) {
      const at = /^(inverse\.)?(interactive\.[\w-]+)\.(text|icon)\.pressed$/.exec(key);
      if (!at) continue;
      const column = `${at[1] ?? ''}${at[2]}`, page = roles[`${at[1] ?? ''}background.primary`];
      // Where the neutral column has the plain wash, its own tint is drawn under no label (#5483, owner 2 A).
      const tintUnused = /(^|\.)interactive\.neutral$/.test(column) && roles[`${column}.overlay.pressed`] !== undefined;
      for (const washKey of [`${column}.overlay.pressed`, ...(tintUnused ? [] : [`${column}.subtle-fill.pressed`])]) {
        const wash = roles[washKey];
        if (!wash) continue;
        pressedOnWash++;
        const a = theme.colorFormat === 'hex' ? Math.round(wash.alpha! * 255) / 255 : Math.round(wash.alpha! * 100) / 100;
        const u = hexToRgb(page.hex), t = hexToRgb(wash.hex);
        const got = contrast(hexToRgb(r.hex), { r: u.r + (t.r - u.r) * a, g: u.g + (t.g - u.g) * a, b: u.b + (t.b - u.b) * a });
        const hc = m.mode.includes('hc'), quietIcon = at[3] === 'icon' && theme.iconContrast === '3:1';
        const want = quietIcon ? (hc ? 4.5 : 3) : hc ? PRESSED.hc : PRESSED.standard;
        if (got < want && !warnedAlso.has(`${key} @ ${washKey}`))
          failures.push(`${label}/${m.mode}: PRESSED: '${key}' measures ${got.toFixed(2)} on '${washKey}', below ${want}:1, and no warning names that wash (#4159)`);
      }
    }
    for (const [key, r] of Object.entries(roles)) {
      // ARM F — a role's SECOND contracted pair (`alsoAgainst`, #1745): the partner resolves, and a pair
      // below its bar is confessed by a warning naming that partner. Measured from the two emitted hex
      // values here; the engine stores no ratio for this pair, so there is no recorded number to agree with.
      // Runs before the `self` skip below, because the role carrying it may be a surface.
      if (r.alsoAgainst) {
        const partner = r.alsoAgainst.against;
        // UNREACHABLE TODAY, and kept as a backstop rather than as coverage: `resolveMode` THROWS on an
        // `alsoAgainst` partner that is not a role in the mode, so no tree reaching this sweep can carry
        // one. This branch fires only if that throw is ever removed — a dangling partner would otherwise
        // reach the `roles[partner].hex` read below and crash the gate without naming it.
        if (!(partner in roles)) {
          failures.push(`${label}/${m.mode}: '${key}' names alsoAgainst '${partner}', which is not a role in this mode — the second pair measures against nothing.`);
        } else {
          alsoChecked++;
          // ARM I — a see-through partner is measured as it is seen, over every ground it sits on.
          const p = roles[partner], see = p.alpha !== undefined && p.alpha < 1;
          const shippedAlpha = see ? (theme.colorFormat === 'hex' ? Math.round(p.alpha! * 255) / 255 : Math.round(p.alpha! * 100) / 100) : 1;
          const seen = see ? SEEN_OVER.map((g) => {
            const under = hexToRgb(roles[g].hex), top = hexToRgb(p.hex), mix = (u: number, t: number) => Math.round(u + (t - u) * shippedAlpha);
            return { r: mix(under.r, top.r), g: mix(under.g, top.g), b: mix(under.b, top.b) };
          }) : [hexToRgb(p.hex)];
          if (see) {
            seenThrough++;
            const fill = p.tint && roles[p.tint.fill];
            if (!p.tint || !fill || fill.hex !== p.hex || p.tint.opacity !== Math.round(p.alpha! * 100))
              failures.push(`SEE-THROUGH: ${label}/${m.mode}: '${partner}' is ${p.hex} at ${p.alpha}, but names ${p.tint ? `'${p.tint.fill}' (${fill?.hex ?? 'no such role'}) at ${p.tint.opacity}%` : 'no fill'} — what it says it is made of is not what it is.`);
          }
          const truth = Math.min(...seen.map((g) => contrast(hexToRgb(r.hex), g)));
          // Short, though it clears over the page alone; and short though it clears over everything but the card and its panel.
          if (see && truth < r.alsoAgainst.min) {
            const [page, tier] = seen.map((g) => contrast(hexToRgb(r.hex), g));
            if (page >= r.alsoAgainst.min) shortPastPage++;
            if (page >= r.alsoAgainst.min && tier >= r.alsoAgainst.min) shortOnCard++;
          }
          if (truth < r.alsoAgainst.min) {
            alsoConfessions++;
            if (!warnedAlso.has(`${key} @ ${partner}`))
              failures.push(`${label}/${m.mode}: '${key}' measures ${truth.toFixed(2)} against its second pair '${partner}', below its ${r.alsoAgainst.min}:1 minimum, and NO warning names that pair. Generated output must comply or say so (#1745).`);
          }
        }
      }
      const against = r.against;
      if (!against || against === 'self') continue;

      // ARM C — the `against` resolves. Checked before the others because a dangling ground makes
      // every number downstream of it meaningless rather than merely wrong. A palette STEP is a real,
      // intentional form (the page contrast floor names one), and it resolves to that step on the
      // theme's ramps. Until #1986 the form was accepted and the row then `continue`d here, so arm A
      // never recomputed it: 1,640 contrast-gated corpus ratios on the floor were taken on trust.
      let groundHex: string;
      if (against in roles) groundHex = roles[against].hex;
      else if (!isPaletteStep(against)) {
        failures.push(`${label}/${m.mode}: '${key}' is measured against '${against}', which is not a role in this mode — the lookup falls back to the page surface, so its ratio describes a ground it was never on.`);
        continue;
      } else if (!stepHex.has(against)) {
        failures.push(`${label}/${m.mode}: '${key}' is measured against the palette step '${against}', which is not a step on any of this theme's ramps — its ratio describes a ground the tree does not emit.`);
        continue;
      } else groundHex = stepHex.get(against)!;
      // ARM E — the DECLARED model and the shape it implies agree (#963). Checked here, before the
      // model is used to pick a recomputation, so a mislabelled role fails loudly instead of being
      // measured the wrong way and reported as a ratio error. Both directions.
      //
      // Note this does NOT infer the model from `alpha` — it cross-checks two independently-set
      // things. The distinction is the point: `scrim.default` carries `alpha: 0.4` and is genuinely
      // `ink-on-surface`, so an inference would have misclassified it on day one, which is why the
      // model is declared at the `put` site at all.
      //
      // A shape failure `continue`s. It is not enough for this arm to run FIRST — it has to STOP the
      // row, because arm A below dereferences `roles[legibleFor]` and a missing one throws. Mutating
      // `legibleFor` away proved it: the failure was recorded and then the process died on the very
      // next statement, printing a stack trace and no summary. **A crash names no gate**, and the
      // one assertion written for that mutation was the one silenced — the same shape #951 hit, where
      // a value check downstream of a shape check touched the missing shape first. Ordering an arm
      // ahead of another is only half of it; the other half is not falling through.
      if (r.model === 'ink-on-composite') {
        if (r.legibleFor == null || r.alpha == null) {
          failures.push(`${label}/${m.mode}: '${key}' declares model 'ink-on-composite' but is missing ${r.legibleFor == null ? 'legibleFor' : 'alpha'} — its ratio cannot be recomputed, so the role would be unverifiable by construction.`);
          continue;
        }
        if (!(r.legibleFor in roles)) {
          failures.push(`${label}/${m.mode}: '${key}' names legibleFor '${r.legibleFor}', which is not a role in this mode — the same dangling-reference failure arm C catches on \`against\`, one field over.`);
          continue;
        }
      } else if (r.legibleFor != null) {
        failures.push(`${label}/${m.mode}: '${key}' is model '${r.model}' but carries a legibleFor ('${r.legibleFor}') — that field belongs only to a translucent wash, and a stray one means the two models have started blurring again (#963).`);
        continue;
      }

      if (!(r.min && r.min > 0) || r.ratio == null) continue;

      // ARM A — recomputed from the FINAL emitted colours, dispatched on the DECLARED model. Never
      // reads `r.ratio` to decide the truth in either branch.
      //
      // `ink-on-composite` was excluded outright until #963, because with `against` naming the ink
      // there was no way to recompute it — the ground it composited over was recorded nowhere. Now
      // `against` is that ground on every role, `legibleFor` is the ink, and the wash is verifiable:
      // 1,296 ratios per run that used to be taken on trust.
      let truth: number;
      if (r.model === 'ink-on-composite') {
        // The alpha a renderer applies, not the nominal one (#3555 F4): the hex dialect writes 8-digit hex, so 10% ships
        // as 26/255; the rgb dialect writes two decimals. Rounded here, not by the engine's `emittedAlpha`, so a ratio the
        // derivation took at the nominal alpha disagrees with this one instead of sharing its arithmetic.
        const shipped = theme.colorFormat === 'hex' ? Math.round(r.alpha! * 255) / 255 : Math.round(r.alpha! * 100) / 100;
        const washed = composite(hexToRgb(groundHex), hexToRgb(r.hex), shipped);
        truth = contrast(hexToRgb(roles[r.legibleFor!].hex), washed);
      } else {
        truth = contrast(hexToRgb(r.hex), hexToRgb(groundHex));
      }
      checked++;
      if (!(against in roles)) { checkedOnStep++; if (label.startsWith('corpus:')) corpusOnStep++; if (committed) committedOnStep++; }
      // How the failure READS has to differ, because the two models fail differently and a reader
      // debugging one should not be handed the other's sentence.
      const how = r.model === 'ink-on-composite'
        ? `'${r.legibleFor}' on this wash composited over '${against}'`
        : `against '${against}'`;
      if (Math.abs(truth - r.ratio) > EPS)
        failures.push(`${label}/${m.mode}: '${key}' records ratio ${r.ratio.toFixed(2)} ${how}, but the emitted colors measure ${truth.toFixed(2)} — the recorded number describes something the tree no longer contains (#956).`);

      // ARM B — comply, or confess. And, on an override case, confess for the RIGHT REASON.
      //
      // Until #979 this arm accepted any shortfall provided a warning named it, because a dependent
      // could not re-derive and "warned" was the best available promise. Now that it can, the two
      // reasons a dependent can sit below its bar have to be told apart, and only one of them is
      // still legitimate:
      //
      //   LEGITIMATE — the derivation followed the ground and the ladder ran out. Either the value
      //     MOVED from where it sat without the override (proof it followed), or the role is a WASH,
      //     whose colour is white or black by polarity and has no ladder to move along at all. A wash
      //     that stays put is not stale; there was never a second option.
      //   A FAILURE  — the value is unchanged, is not a wash, and its ground moved. That is a
      //     dependent whose derivation did not follow: #964's defect, which #979 exists to end.
      //
      // Measured on the sparsest brand across the 18 input-less grounds: 32 moved, 27 washes, **0**
      // in the failing class. The arm is calibrated to fire on a class that is currently empty, which
      // is what makes it a regression guard rather than a description.
      if (truth < r.min) {
        confessions++;
        if (!warned.has(key)) {
          failures.push(`${label}/${m.mode}: '${key}' measures ${truth.toFixed(2)} ${how}, below its ${r.min}:1 minimum, and NO warning names it. Generated output must comply or say so — silence is the one outcome ruled out.`);
        } else if (ctx && (r.against === ctx.ground || r.legibleFor === ctx.ground)) {
          const isWash = r.model === 'ink-on-composite';
          const movedWithGround = ctx.baseline[key] !== undefined && ctx.baseline[key].hex !== r.hex;
          if (!isWash && !movedWithGround)
            failures.push(`${label}/${m.mode}: '${key}' is below its ${r.min}:1 minimum at ${truth.toFixed(2)} AND its color is unchanged (${r.hex}) even though '${ctx.ground}' moved. It is not a wash, so it had a ladder to move along — the value did not re-derive against the new ground (#979).`);
        }
      }
    }
  }
};

for (const { id, theme } of corpus()) {
  const short = id.split(' ')[0];
  sweep(`corpus:${id}`, theme, undefined, COMMITTED_TREES.includes(short) ? short : undefined);
}
for (const c of CASES) sweep(c.label, brandTheme(c.input));
const overrideCases = OVERRIDE_CASES();
// The unoverridden baseline arm B compares against. Built once — it is the same tree for every case.
const BASELINE_ROLES = (() => {
  const light = resolveAllModes(brandTheme(MINIMAL_BRAND)).find((m) => m.mode === 'light');
  return (light?.roles ?? {}) as Record<string, { hex: string }>;
})();
// The override route is the one this sweep did not previously exercise, and it is also the one that
// can make `brandTheme`/`resolveMode` THROW — the refusal layer rejects a ground with a declarative
// input (#956), and `OVERRIDE_CASES` filters those out by checking the same `GROUND_INPUT` table. If
// that filter and the refusal ever come apart, an unwrapped throw here is a stack trace and no
// summary — a crash names no gate. Caught and reported by case instead, same shape as arm D below.
for (const c of overrideCases) {
  try { sweep(c.label, brandTheme(c.input), { ground: c.ground, baseline: BASELINE_ROLES }); }
  catch (e) { failures.push(`${c.label}: threw instead of resolving — "${(e as Error).message.slice(0, 160)}" — OVERRIDE_CASES' exclusion and the engine's own refusal have come apart.`); }
}

// FLOOR 3 — the override sweep is DISCOVERED, so it is the one arm that can quietly shrink to nothing
// without any code changing: a rename in `against`/`legibleFor` would empty `groundsOf` and every case
// with it, and the run would go green over an empty set. `docs/34` shape 9. The count is the tree's,
// not a target — 18 grounds without a declarative input at the time of writing, and the floor sits
// below that rather than at it so adding an input to one is not a failure.
if (overrideCases.length < 24)
  failures.push(`only ${overrideCases.length} override case(s) generated from ${groundsOf(brandTheme(MINIMAL_BRAND)).length} discovered ground(s) — \`groundsOf\` is finding far fewer than the tree holds, so this sweep is asserting over almost nothing. Check whether \`against\`/\`legibleFor\` moved.`);

// ARM D — the refusal itself is held here, and it is here because a mutation proved it had to be.
// Deleting the ground refusal from `modes.ts` left every arm above CLEAN: the sweep builds themes
// through `surfaces`, so it never exercises the `overrides` route at all, and the one thing standing
// between a user and the original defect was unheld by anything. The `staleDependents` warning still
// fired, so the outcome was not silent — but "not silent" is a weaker promise than the refusal, and a
// gate that cannot tell the two apart is not holding the stronger one.
//
// Driven off the engine's own `GROUND_INPUT` rather than a copy of it, so a ground gaining an input
// is covered the day it does, and a ground losing one cannot leave a rule here asserting over nothing.
for (const [ground, field] of Object.entries(GROUND_INPUT)) {
  const input = { ...MINIMAL_BRAND, overrides: { light: { [ground]: { palette: 'neutral', step: '300' } } } } as BrandInput;
  let threw: string | undefined;
  try { resolveAllModes(brandTheme(input)); } catch (e) { threw = (e as Error).message; }
  if (!threw)
    failures.push(`overrides['${ground}'] was ACCEPTED. It is a ground with a declarative input (\`surfaces.<mode>.${field}\`), so the override layer must refuse it — applying it there rewrites one role after everything gated on it has already derived (#956).`);
  else if (!threw.includes(field))
    failures.push(`overrides['${ground}'] was refused, but the message does not name \`${field}\` — a refusal that does not say where to go instead is a dead end, which is the half of this rule that makes it usable: "${threw.slice(0, 120)}…"`);
}

// ARM H — a row no role matched is a rename or a removed family, and it holds nothing.
for (const f of [...FLOORS, ...NO_FLOOR, ...HELD_PAIRS])
  if (!floorRowsUsed.has(f)) failures.push(`FLOOR: no emitted role matches ${f.roles}, so its row checks nothing: a family was renamed or removed`);
// ARM H SELF-CHECK, through the same judge, on roles written here: each way out of the arms above is named.
{
  const sound = { against: 'background.primary', ratio: 5, min: 4.5 };
  const planted: ReadonlyArray<readonly [string, string, Record<string, FloorRole>, boolean, string | null]> = [
    ['a sound role', 'light', { 'text.secondary': sound }, false, null],
    ['a minimum of 0', 'light', { 'inverse.text.secondary': { ...sound, min: 0 } }, false, 'carries a minimum of 0'],
    ['no minimum', 'light', { 'text.secondary': { ...sound, min: undefined } }, false, 'carries a minimum of nothing'],
    ['a minimum below the row', 'light', { 'text.secondary': { ...sound, min: 3 } }, false, 'carries a minimum of 3'],
    ['the standard minimum in high contrast', 'hc-dark', { 'text.secondary': sound }, false, 'needs 7:1'],
    ['a minimum against itself', 'light', { 'text.secondary': { ...sound, against: 'self' } }, false, "measured against 'self'"],
    ['no recorded ratio', 'light', { 'text.secondary': { ...sound, ratio: undefined } }, false, 'no recorded ratio'],
    ['a role in no row', 'light', { 'text.planted': sound }, false, 'matches 0 rows'],
    ['a NO_FLOOR role with a minimum', 'light', { 'border.primary': { ...sound, min: 3 } }, false, 'NO_FLOOR says it has none'],
    ['a lost second pair', 'light', { 'text.danger': sound, 'foreground.danger-subtle': { against: 'self', ratio: 1, min: 0 } }, false, 'no second pair'],
    ['an icon at 3:1 with no brand setting', 'light', { 'icon.secondary': { ...sound, min: 3 } }, false, 'needs 4.5:1'],
    ["an icon at 3:1 under iconContrast '3:1'", 'light', { 'icon.secondary': { ...sound, min: 3 } }, true, null],
    ['a mode this arm does not know', 'planted', { 'text.secondary': sound }, false, 'neither a standard nor'],
  ];
  for (const [what, mode, roles, iconAtNonText, want] of planted) {
    const got = judgeFloors(mode, roles, iconAtNonText, new Set());
    if (want === null ? got.length > 0 : !got.some((g) => g.includes(want)))
      failures.push(`FLOOR self-check: ${what} should ${want === null ? 'pass' : `fail with "${want}"`}, and gave ${got.length ? `"${got[0]}"` : 'nothing'}`);
  }
}

// FLOOR — `docs/34` shape 9. A scan that finds nothing to check reports a clean zero that is
// indistinguishable from a clean tree. The corpus alone contributes thousands of gated roles; if this
// drops off the vocabulary moved and the gate is asserting over an empty set.
if (checked < 2000)
  failures.push(`only ${checked} ratio(s) checked — the scan is looking for the wrong thing. Every contrast-gated role in every mode of every corpus brand plus ${CASES.length} declared-surface cases should qualify; far fewer means \`against\`/\`ratio\`/\`min\` moved and this gate is measuring an empty set.`);

// FLOOR 2 — arm B must actually be exercised. Every case complying would mean the sweep never reaches
// a ground the ramp cannot serve, so the confession arm would be unproven rather than satisfied.
// FLOOR 4 — arm F must see a pair and see one fail (#1745). Zero checked means `alsoAgainst` moved off
// the role and the arm is asserting over nothing; zero confessions means no case reaches a second-pair
// shortfall any more, so "complies or confesses" is untested for second pairs.
if (alsoChecked === 0 || alsoConfessions === 0)
  failures.push(`arm F saw ${alsoChecked} second pair(s) and ${alsoConfessions} below its minimum — it needs at least one of each, or the \`alsoAgainst\` confession is unproven. Check that a role still carries \`alsoAgainst\` and that CASES still holds a band its second pair cannot clear.`);

// FLOOR 5 — arm A must recompute palette-step grounds, in the corpus AND in the sweep (#1986). Zero
// means the floor moved off a ramp step (or the step lookup broke) and the 9,184 floor-grounded ratios
// per run are back to being taken on trust — the exact state this arm was skipping before #1986.
if (corpusOnStep < 1000 || checkedOnStep === corpusOnStep)
  failures.push(`only ${checkedOnStep} ratio(s) recomputed on a palette-step ground (${corpusOnStep} in the corpus, ${checkedOnStep - corpusOnStep} in the sweep) — about 1,640 and 7,544 are expected. The floor-measured roles' \`against\` no longer resolves to a ramp step, so their ratios are not being checked.`);

// FLOOR 6 — the step colours must come from the committed trees where they exist (#2097 item 4). Every name
// in COMMITTED_TREES must have been read, with steps in it, and the rows checked on them must be non-zero;
// otherwise a corpus id renamed or a file moved has sent every corpus row back to an in-memory build.
for (const id of COMMITTED_TREES)
  if (!committedRead.has(id))
    failures.push(`COMMITTED_TREES names '${id}', but no corpus brand read out/${id}.tokens.json — the corpus id or the file moved, so that brand's step colors are not being read from what ships.`);
if (committedOnStep === 0)
  failures.push(`no ratio on a palette-step ground was checked against a committed tree — the out/ read in sweep() is not happening.`);

// FLOOR 7 — arm I must see a see-through partner, and see two kinds come up short, or it is asserting over nothing: one that
// clears over the page alone, and one that only the card misses. Without them an engine that measured fewer grounds would
// agree with this arm. Five statuses, text and icon, in every corpus brand's dark mode.
if (seenThrough < 10 * corpus().length || !shortPastPage || !shortOnCard)
  failures.push(`SEE-THROUGH: arm I measured ${seenThrough} pair(s) on a see-through background (at least ${10 * corpus().length} are expected), ${shortPastPage} short though they clear over the page (at least one is) and ${shortOnCard} short on the card alone (at least one is) — either the dark status backgrounds stopped being see-through, or a CASES row that comes up short stopped doing so: pick its step again.`);

// FLOOR 8 — arm J must see both kinds of wash: three columns, label and icon, page and band, in dark and both high contrasts.
if (pressedOnWash < 36 * 8) failures.push(`PRESSED: arm J measured only ${pressedOnWash} label(s) on a pressed wash (at least ${36 * 8} are expected), so the washes moved or were renamed`);

if (confessions === 0)
  failures.push(`arm B never fired: no case produced a role below its minimum, so "complies or confesses" was never tested. CASES needs a ground the ramp genuinely cannot serve (a mid-grey base is the reliable one).`);

console.log(`Prism3 reported-ratio truth — ${checked} gated ratio(s) recomputed from final colors across ${corpus().length} corpus brand(s) + ${CASES.length} declared-surface case(s), ${checkedOnStep} of them on a palette-step ground (${corpusOnStep} in the corpus, ${committedOnStep} read from ${committedRead.size} committed tree(s)); ${confessions} below-minimum role(s), all confessed; ${alsoChecked} second pair(s), ${alsoConfessions} below minimum and confessed; ${floorRoles} role(s) held to ${FLOORS.length} authored minimum(s), ${NO_FLOOR.length} no-minimum row(s) and ${HELD_PAIRS.length} second-pair row(s)`);

if (failures.length) {
  console.error(`\n❌ ${failures.length} ratio-truth failure(s):\n`);
  for (const f of failures.slice(0, 25)) console.error(`    ${f}`);
  if (failures.length > 25) {
    console.error(`    … and ${failures.length - 25} more`);
    // WHICH CASES, not just how many. The 25-line cap prints failures in sweep order, so a large
    // run shows only the cases swept first — and the ones swept last look like they passed. That is
    // not hypothetical: measuring whether arm B still bites the re-derived rows, this cap reported a
    // confident **0** for the override cases when the real answer was **98**, because all 25 printed
    // lines came from the corpus and `surfaces` sweeps ahead of them. A truncated list read as a
    // finding for several minutes.
    //
    // Same class #954 recorded for `lint-us-english` (a planted regression invisible behind a
    // backlog). The cap stays — a 200-line dump helps nobody — but the tally below it is written so
    // its rows always ADD UP to the total, which the failure list cannot.
    const byCase = new Map<string, number>();
    for (const f of failures) {
      const label = f.split(':')[0] ?? '?';
      byCase.set(label, (byCase.get(label) ?? 0) + 1);
    }
    console.error(`\n    failures by case (${byCase.size} affected):`);
    const ranked = [...byCase].sort((a, b) => b[1] - a[1]);
    for (const [label, n] of ranked.slice(0, 12)) console.error(`      ${String(n).padStart(4)}  ${label}`);
    // The elided rows carry their SUM, not merely their count, so the printed numbers always add up
    // to the total. Capping the tally at 12 had reintroduced a weaker form of the very thing the
    // tally was added to fix: a reader reconciling the rows against the total was left with an
    // unexplained remainder and no way to tell whether it sat in one large case or forty small ones.
    //
    // Caught reviewing #978, whose body claimed "a tally cannot be truncated into a wrong answer".
    // True of every printed number and false of the block as a whole — the #968 shape, a
    // true-sounding claim in a document people trust. The reviewer had to instrument this file to sum
    // the tally by hand; that is the work these lines remove.
    if (ranked.length > 12) {
      const rest = ranked.slice(12);
      const restFailures = rest.reduce((sum, [, n]) => sum + n, 0);
      console.error(`      ${String(restFailures).padStart(4)}  … across ${rest.length} more case(s), largest ${rest[0][1]}`);
    }
  }
  process.exit(1);
}
console.log('✓ clean — every recorded ratio matches the color it was measured against, and every shortfall is warned.');
