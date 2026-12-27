/**
 * Prism3 engine — ramp generation.
 *
 * Implements the architecture spec's color rules (§5.1–5.2):
 *  - exact anchor preservation (the brand value is a pinned step, never shifted)
 *  - ~20-step scale
 *  - gamut-aware chroma (vivid hues taper naturally at the extremes)
 *  - chroma arc (tints desaturate)
 *  - 5 tonal bands over the steps
 *  - contrast-role-targeted placement: role-critical steps are PLACED at the
 *    luminance their contrast role requires, not wherever even spacing lands
 *    them. The Mid-Tone 500 is the dual-side AA pivot (4.5:1 on white & black).
 */
import { OKLCH, RGB, maxChroma, oklchToRgb, rgbToOklch, storedOklch, hex, hexToRgb, luminance, dualContrastWindow, fitSrgb, inGamut, lstar, contrast, deltaE2000 } from './color';

/** The 20-step scale (Univers/Ref Legacy density), excluding pure white(000)/black(999). */
export const STEP_NUMS = [
  25, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650, 700, 750, 800, 850, 900, 950,
];

export const stepKey = (n: number): string => String(n).padStart(3, '0');

/** A list entry the caller has established is in range; a named throw, not a silent `undefined` (#1182). */
const must = <T>(x: T | undefined, what: string): T => {
  if (x === undefined) throw new Error(`ramp: ${what} is missing`);
  return x;
};

export type Band = 'Highlights' | 'Quarter' | 'Mid' | 'ThreeQuarter' | 'Shadows';
export const bandOf = (n: number): Band => {
  if (n <= 50) return 'Highlights';
  if (n <= 350) return 'Quarter';
  if (n <= 600) return 'Mid';
  if (n <= 900) return 'ThreeQuarter';
  return 'Shadows';
};

export type Step = {
  num: number; key: string; oklch: OKLCH; rgb: RGB; hex: string; band: Band;
  /** The chroma the brand wrote for this pinned color, when sRGB can't show it and it was toned down (#6106). */
  tonedFrom?: number;
};

export type Anchor = { oklch: OKLCH; stepNum: number };

export type RampOpts = {
  hue: number;
  /** Constant target chroma (the plateau); shaped into an arc then gamut-clamped. */
  chroma: number;
  chromaCeiling?: number;
  /** Lightest/darkest OKLCH L targets (engine defaults). */
  lMax?: number;
  lMin?: number;
  /** Optional exact anchor, pinned verbatim at its step. */
  anchor?: Anchor;
  /** Chroma-peak lightness for an UNanchored vivid ramp (status colors). When
   *  set (and no anchor), the ramp uses the asymmetric arc instead of the
   *  neutral bell. Ignored if `anchor` is given. */
  peakL?: number;
  /** Place role-critical steps at their required luminance. Default true. */
  roleTargets?: boolean;
  /** Additional pinned colors beside `anchor` (#5534), in any order, at most `PIN_CAP`. Each snaps to
   *  the step nearest its CIE L* (the Univers targets, `snapStep`) and is pinned there verbatim; the
   *  ramp bends through it. `placePins` refuses a list that cannot be placed, and `generateRamp`
   *  throws `PinRefusalError` for one. Absent or empty, the ramp is exactly what it was before. */
  pins?: OKLCH[];
  /** The palette's name, for pin refusal messages only (`primary: …`). */
  palette?: string;
  /** A brand palette holds its anchor's color strength away from the anchor (#5976, Q-BL1 C). Read only with
   *  `anchor`. Unset, the ramp is exactly what it was before: gray, status and reference ramps never set it. */
  hold?: boolean;
};

/** Where an even-L engine would auto-place a color of lightness `l`. */
export const autoPlaceStep = (l: number, lMax = 0.975, lMin = 0.16): number => {
  const n = STEP_NUMS.length;
  let best = must(STEP_NUMS[0], 'the first step'), bestD = Infinity;
  STEP_NUMS.forEach((num, i) => {
    const target = lMax + (lMin - lMax) * (i / (n - 1));
    const d = Math.abs(target - l);
    if (d < bestD) { bestD = d; best = num; }
  });
  return best;
};

/** The lightness at which a hue reaches its widest in-gamut chroma (yellows peak
 *  light, blues peak dark). Used to center an unanchored vivid ramp. */
export const peakChromaL = (hue: number, ceiling = 0.4): number => {
  let bestL = 0.5, best = 0;
  for (let L = 0.05; L <= 0.97; L += 0.01) {
    const c = maxChroma(L, hue, ceiling);
    if (c > best) { best = c; bestL = L; }
  }
  return bestL;
};

/** The chroma arc as a function of L — peaks at the anchor/peakL (arc), or mid (bell). */
const chromaForL = (
  L: number, plateau: number, peakL: number, arc: boolean,
  lMax: number, lMin: number, room: number
): number => {
  let shape: number;
  if (arc) {
    if (L >= peakL) {
      // Guard the degenerate span: an anchor at (or beyond) lMax makes lMax−peakL ≤ 0, so
      // 0/0 → NaN → `#NaNNaNNaN` (M-01). At the peak the ratio is 0 anyway (full chroma).
      const span = lMax - peakL;
      const t = span > 1e-9 ? Math.min(1, (L - peakL) / span) : 0;
      shape = 0.05 + 0.95 * (1 - t) ** 1.3; // tints desaturate toward white
    } else {
      const span = peakL - lMin;
      const t = span > 1e-9 ? Math.min(1, (peakL - L) / span) : 0;
      shape = 0.45 + 0.55 * (1 - t); // shades keep more chroma than tints
    }
  } else {
    shape = 1 - Math.min(1, Math.abs(L - peakL) / 0.5); // symmetric bell (neutral)
  }
  return Math.min(plateau * shape, room);
};

/** Solve for the L whose rendered luminance hits `targetY` (Y rises with L). */
const solveLForLuminance = (
  targetY: number, hue: number,
  cFor: (L: number) => number, lMax: number, lMin: number
): number => {
  let lo = lMin, hi = lMax;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    const y = luminance(oklchToRgb({ l: mid, c: cFor(mid), h: hue }));
    if (y < targetY) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
};

/** Piecewise-linear L over step indices through the given knots (sorted, monotonic). */
const lCurve = (knots: { i: number; L: number }[], n: number): number[] => {
  const ks = [...knots].sort((a, b) => a.i - b.i);
  const L: number[] = [];
  for (let x = 0; x < n; x++) {
    let a = must(ks[0], 'a first knot'), b = must(ks[ks.length - 1], 'a last knot');
    for (const [k, lo] of ks.entries()) {
      const hi = ks[k + 1];
      if (!hi) break; // `lo` is the last knot: no segment starts here
      if (x >= lo.i && x <= hi.i) { a = lo; b = hi; break; }
    }
    L[x] = a.i === b.i ? a.L : a.L + (b.L - a.L) * ((x - a.i) / (b.i - a.i));
  }
  return L;
};

type Knot = { i: number; L: number; pin?: { label: string; extra: boolean } };

/** Keep knots non-increasing in L (a lighter step must not end up darker), in place, over knots
 *  sorted by step index. Returns each knot it lowered with `by`, the knot whose lightness bound it,
 *  which `placePins` reads to name an order break (#5534). */
const clampKnots = (sorted: Knot[]): { knot: Knot; by: Knot }[] => {
  const lowered: { knot: Knot; by: Knot }[] = [];
  let bound = must(sorted[0], 'knot 0');
  for (let k = 1; k < sorted.length; k++) {
    const cur = must(sorted[k], `knot ${k}`), prev = must(sorted[k - 1], `knot ${k - 1}`);
    if (cur.L > prev.L) { cur.L = prev.L; lowered.push({ knot: cur, by: bound }); } // clamp non-increasing
    else bound = cur;
  }
  return lowered;
};

/** `opts` with its base color as sRGB can show it (#6106). Only that step moves: the ramp's own `chroma` is as written. */
const fitBase = (opts: RampOpts): RampOpts =>
  (opts.anchor ? { ...opts, anchor: { ...opts.anchor, oklch: fitSrgb(opts.anchor.oklch) } } : opts);

/** The ramp's hue and chroma shape, shared by the builder and the pin validator. */
const shapeOf = (opts: RampOpts) => {
  const { hue, chroma, chromaCeiling = 0.4, lMax = 0.975, lMin = 0.16, anchor } = opts;
  const arc = !!anchor || opts.peakL != null; // arc for brand/status, bell for neutral
  const peakL = anchor ? anchor.oklch.l : (opts.peakL ?? 0.5);
  // ---- held color strength (#5976, owner Q-BL1 C, 2026-12-23) ----
  // The arc above peaks at the anchor and falls away from it, so the step a button needs is dull: a pastel's dark
  // step is gray, a navy's mid step is slate. A held ramp keeps the anchor's chroma through the middle of the ramp and
  // lifts it halfway (the square root) toward the share of the sRGB range the anchor uses at its own lightness. The
  // target is blended in by lightness, so the lightest and darkest steps stay the arc's, and it is never below the arc.
  const held = !!(opts.hold && anchor);
  /** Smoothstep from 0 at `a` to 1 at `b`. */
  const fade = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const most = (L: number): number => maxChroma(L, hue, chromaCeiling);
  const top = most(peakL) || 1e-6;   // the most chroma sRGB shows at the anchor's lightness
  const cFor = (L: number) => {
    // The one search for the gamut's edge at L, for the arc and the hold both: it is nearly all a held ramp costs.
    const room = most(L);
    const c = chromaForL(L, chroma, peakL, arc, lMax, lMin, room);
    if (!held) return c;
    // How much of the held target applies at L: 1 through the middle, fading out toward white between OKLCH L 0.60
    // and 0.93 and toward black between 0.32 and 0.16. The lift is capped at three times the anchor's chroma.
    const weight = Math.min(1 - fade(0.60, 0.93, L), fade(0.16, 0.32, L));
    // The held target: the anchor's chroma, lifted by the square root of the gamut ratio, at most three times.
    return Math.min(c + weight * Math.max(0, chroma * Math.min(Math.sqrt(Math.max(1, room / top)), 3) - c), room);
  };
  return { hue, lMax, lMin, cFor, held };
};

/** The L-curve knots: endpoints + brand anchor + extra pins + role anchors, sorted by step index. */
const knotsOf = (opts: RampOpts, extras: Anchor[], labelOf: (o: OKLCH) => string): Knot[] => {
  const { anchor, roleTargets = true } = opts;
  const { hue, lMax, lMin, cFor } = shapeOf(opts);
  const n = STEP_NUMS.length;
  const ai = anchor ? STEP_NUMS.indexOf(anchor.stepNum) : -1;
  const pinned = new Set(extras.map((x) => STEP_NUMS.indexOf(x.stepNum)));
  const knots: Knot[] = [];
  // An extra pin on an end step takes the endpoint's place (#5534); the base keeps today's knots.
  if (!pinned.has(0)) knots.push({ i: 0, L: lMax });
  if (!pinned.has(n - 1)) knots.push({ i: n - 1, L: lMin });
  if (anchor) knots.push({ i: ai, L: anchor.oklch.l, pin: { label: labelOf(anchor.oklch), extra: false } });
  for (const x of extras) knots.push({ i: STEP_NUMS.indexOf(x.stepNum), L: x.oklch.l, pin: { label: labelOf(x.oklch), extra: true } });
  if (roleTargets) {
    // Mid-Tone 500 = the dual-side AA pivot: place it at the center of the
    // luminance window where it clears 4.5:1 on BOTH white and black.
    const i500 = STEP_NUMS.indexOf(500);
    if (i500 !== ai && !pinned.has(i500)) {
      const [ylo, yhi] = dualContrastWindow(4.5);
      const L500 = solveLForLuminance((ylo + yhi) / 2, hue, cFor, lMax, lMin);
      knots.push({ i: i500, L: L500 });
    }
    // 050 sits at the lightness its name says, CIE L* 95 (#3928, owner Q-VB2 B), and the steps after it space out evenly to
    // the next knot. It gives way to a base color it would not fit beside: one on 025 that is itself nearer 050's lightness,
    // which would make the two steps one color, or one on a later step that is lighter than 050.
    const i050 = STEP_NUMS.indexOf(50);
    if (i050 !== ai && !pinned.has(i050)) {
      const L050 = solveLForLuminance(yOfLstar(targetOf(50)), hue, cFor, lMax, lMin);
      if (!anchor || (ai === 0 ? snapStep(lstar(oklchToRgb(anchor.oklch))) !== 50 : anchor.oklch.l < L050)) knots.push({ i: i050, L: L050 });
    }
  }
  return [...knots].sort((a, b) => a.i - b.i);
};

// ---- extra pins (#5534) ----

/** At most this many pins beside a palette's base color (owner decision, 2026-12-18). */
export const PIN_CAP = 3;
/** The off-family limit: ΔE00 between a pin and the palette's own color at the pin's lightness. */
export const PIN_HUE_LIMIT = 10;

/** The Univers targets in CIE L*. Weight = (100 − target) × 10; 100 is white (000) and 0 is black
 *  (999), neither a palette step. The 20 between are this scale's steps, 025 to 950. */
const UNIVERS_TARGETS = [100, 97.5, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 0];

/** The CIE L* a step's own name gives it. */
const targetOf = (num: number): number => 100 - num / 10;

/** The step a color of CIE L* `L` snaps to: the nearest Univers target (a tie goes to the lighter
 *  one), or 'white' / 'black' when that target has no step. */
export const snapStep = (L: number): number | 'white' | 'black' => {
  let best = must(UNIVERS_TARGETS[0], 'the first target');
  for (const t of UNIVERS_TARGETS) if (Math.abs(L - t) < Math.abs(L - best)) best = t;
  if (best === 100) return 'white';
  if (best === 0) return 'black';
  return Math.round((100 - best) * 10);
};

export type PinCode = 'cap' | 'hue' | 'same-step' | 'role-500' | 'order' | 'no-step' | 'gamut';
export type PinRefusal = { code: PinCode; pin: string; message: string };

/** `generateRamp`'s throw for a pin list `placePins` refuses; `refusals` carries every reason. */
export class PinRefusalError extends Error {
  constructor(readonly refusals: PinRefusal[]) {
    super(`ramp: ${refusals.map((r) => r.message).join(' ')}`);
    this.name = 'PinRefusalError';
  }
}

const WHITE: RGB = { r: 255, g: 255, b: 255 }, BLACK: RGB = { r: 0, g: 0, b: 0 };
const f1 = (x: number) => x.toFixed(1), f2 = (x: number) => x.toFixed(2), f3 = (x: number) => x.toFixed(3);
/** A pin as the person wrote it: its hex when sRGB can show it, else its OKLCH. */
const pinLabel = (o: OKLCH): string =>
  inGamut(o) ? hex(oklchToRgb(o)).toUpperCase() : `oklch(${f3(o.l)} ${f3(o.c)} ${f1(o.h)})`;
/** CIE L* of a relative luminance. */
const lstarOfY = (y: number) => 116 * Math.cbrt(y) - 16;
/** And back, for the lightnesses a palette step can have (above L* 8). */
const yOfLstar = (L: number) => ((L + 16) / 116) ** 3;

/**
 * Snap each extra pin to its step and check it can be placed (#5534). Refuses rather than nudges.
 * Every message is DRAFT (#5534) until the owner has seen it on screen.
 *   cap       more than PIN_CAP extras
 *   no-step   the pin snaps to white (000) or black (999)
 *   hue       off-family ΔE00 above PIN_HUE_LIMIT
 *   gamut     an OKLCH pin sRGB cannot show
 *   same-step two pins, or a pin and the base, on one step
 *   order     a pin not darker than a lighter step's pin (found by the knot clamp)
 *   role-500  a pin on 500 outside the dual 4.5:1 pivot
 */
export const placePins = (written: RampOpts): { placed: Anchor[]; refusals: PinRefusal[] } => {
  const opts = fitBase(written);
  const extras = opts.pins ?? [];
  const refusals: PinRefusal[] = [];
  if (extras.length === 0) return { placed: [], refusals };
  const palette = opts.palette ?? 'palette';
  // The off-family check measures a pin against the ramp's arc, held or not (#5976), so the hold moves no refusal.
  const { hue, cFor } = shapeOf({ ...opts, hold: false });
  const refuse = (code: PinCode, pin: string, message: string) => refusals.push({ code, pin, message: `${palette}: ${message}` });

  if (extras.length > PIN_CAP) {
    refuse('cap', extras.slice(PIN_CAP).map(pinLabel).join(', '),
      `${extras.length} additional colors, and a palette takes at most ${PIN_CAP} beside its base. Remove ${extras.length - PIN_CAP}, or make one its own palette.`);
  }
  const considered = extras.slice(0, PIN_CAP).map((o) => {
    const rgb = oklchToRgb(o);
    return { oklch: o, label: pinLabel(o), L: lstar(rgb), rgb, snap: snapStep(lstar(rgb)) };
  });
  const refusedOne = new Set<OKLCH>(); // a pin refused on its own is left out of the checks between pins
  for (const x of considered) {
    const before = refusals.length;
    if (x.snap === 'white' || x.snap === 'black') {
      const black = x.snap === 'black';
      refuse('no-step', x.label, `${x.label} (L* ${f1(x.L)}) is closest to ${black ? 'black (999)' : 'white (000)'}, which is not a palette step. Use the palette's ${black ? '950' : '025'} or pick a ${black ? 'lighter' : 'darker'} color.`);
    }
    // Off-family: the pin against the palette's own color at the pin's lightness, so only hue and chroma count.
    const de = deltaE2000(x.rgb, oklchToRgb({ l: x.oklch.l, c: cFor(x.oklch.l), h: hue }));
    if (de > PIN_HUE_LIMIT)
      refuse('hue', x.label, `${x.label} is too far from the palette's hue to place (ΔE ${f1(de)} from the palette's own color at that lightness; the limit is ${PIN_HUE_LIMIT}). Add it as its own palette instead.`);
    if (!inGamut(x.oklch))
      refuse('gamut', x.label, `${x.label} is outside sRGB; at most ${f3(maxChroma(x.oklch.l, x.oklch.h))} chroma shows at that lightness and hue. Lower the chroma to pin it exactly.`);
    if (refusals.length > before) refusedOne.add(x.oklch);
  }

  const base = opts.anchor;
  const seen = new Map<number, { label: string; L: number }>();
  if (base) seen.set(base.stepNum, { label: pinLabel(base.oklch), L: lstar(oklchToRgb(base.oklch)) });
  const placed: Anchor[] = [];
  for (const x of considered) {
    if (typeof x.snap !== 'number' || refusedOne.has(x.oklch)) continue;
    const other = seen.get(x.snap);
    if (other) {
      refuse('same-step', x.label, `${other.label} and ${x.label} both land on step ${stepKey(x.snap)} (L* ${f1(other.L)} and ${f1(x.L)}). Keep one, or move one to a lighter or darker color.`);
      continue;
    }
    seen.set(x.snap, { label: x.label, L: x.L });
    placed.push({ oklch: x.oklch, stepNum: x.snap });
  }

  // Order: the knot clamp itself finds a pin it would have to lower. A refusal names the knot that
  // bound it, when that is a pin; an order break against the base alone is today's M-02 throw.
  for (const { knot, by } of clampKnots(knotsOf(opts, placed, pinLabel))) {
    if (!knot.pin || !(knot.pin.extra || by.pin?.extra)) continue;
    const at = stepKey(must(STEP_NUMS[knot.i], `step ${knot.i}`)), above = stepKey(must(STEP_NUMS[by.i], `step ${by.i}`));
    refuse('order', knot.pin.label, by.pin
      ? `${knot.pin.label} at step ${at} is not darker than ${by.pin.label} at step ${above}, so the steps would run out of order.`
      : `${knot.pin.label} at step ${at} is not darker than the palette's step ${above}, so the steps would run out of order.`);
  }

  const on500 = opts.roleTargets === false ? undefined : placed.find((x) => x.stepNum === 500);
  if (on500) {
    const rgb = oklchToRgb(on500.oklch);
    const w = contrast(rgb, WHITE), b = contrast(rgb, BLACK);
    if (w < 4.5 || b < 4.5) {
      const [ylo, yhi] = dualContrastWindow(4.5);
      refuse('role-500', pinLabel(on500.oklch), `${pinLabel(on500.oklch)} lands on step 500, which must read at 4.5:1 on both white and black; it reads ${f2(w)} on white and ${f2(b)} on black. Use a color between L* ${f1(lstarOfY(ylo))} and ${f1(lstarOfY(yhi))} for 500, or one that lands on 450 or 550.`);
    }
  }
  return { placed: refusals.length ? [] : placed, refusals };
};

export const generateRamp = (written: RampOpts): Step[] => {
  const opts = fitBase(written);
  const { anchor } = opts;
  const n = STEP_NUMS.length;
  const ai = anchor ? STEP_NUMS.indexOf(anchor.stepNum) : -1;
  const { hue, cFor, held } = shapeOf(opts);
  const { placed, refusals } = placePins(opts);
  if (refusals.length) throw new PinRefusalError(refusals);
  const extraAt = new Map(placed.map((x) => [STEP_NUMS.indexOf(x.stepNum), x.oklch]));

  // ---- build the L curve from knots: endpoints + brand anchor + extra pins + role anchors ----
  const sorted = knotsOf(opts, placed, () => '');
  clampKnots(sorted);
  const Ls = lCurve(sorted, n);

  // A held ramp keeps each step's LUMINANCE where the unheld ramp has it (#5976): contrast reads luminance, so every
  // ratio a mode measures on this ramp holds, and the modes pick the steps they pick today. More chroma at one OKLCH
  // L is a different luminance, so each unpinned step's L is solved back to the unheld step's.
  /** The held step for the unheld step `was` (#5976), from the lightness `L` the luminance solve gave it. Rounding
   *  to 8 bits can move a contrast ratio by a few hundredths, enough to cross a floor a pair cleared by a hair. So the
   *  step is the hex within one unit a channel of the solved color whose luminance is closest to the unheld HEX's; a
   *  tie keeps the one nearest the solved color. One unit of blue moves luminance by about a twentieth of a percent.
   *  What is left over goes the safe way: a step lighter than 500 is read against something darker than itself (a dark
   *  page, a dark label), so it is never darker than the unheld step; a step darker than 500 is read against something
   *  lighter, so it is never lighter. `side` is +1, -1 or 0 for those; 500, the pivot, takes the closest either way. */
  const matchStep = (was: Step, L: number, side: number): Step => {
    const y = luminance(hexToRgb(was.hex));
    const at = hexToRgb(hex(oklchToRgb({ l: L, c: cFor(L), h: hue })));
    const ch = (v: number) => Math.min(255, Math.max(0, v));
    const D = [0, 1, -1];
    let best: RGB | null = null, err = Infinity;
    // Candidates run nearest first (0 before ±1 in each channel), so a strict `<` keeps the nearer on a tie.
    for (const dr of D) for (const dg of D) for (const db of D) {
      const rgb: RGB = { r: ch(at.r + dr), g: ch(at.g + dg), b: ch(at.b + db) };
      const dy = luminance(rgb) - y;
      if (dy * side >= 0 && Math.abs(dy) < err - 1e-12) { best = rgb; err = Math.abs(dy); }
    }
    // No neighbor on the safe side (a channel at 0 or 255): the unheld step itself, which is on both sides.
    return best ? { ...was, oklch: storedOklch(rgbToOklch(best)), rgb: best, hex: hex(best) } : was;
  };
  const unheld = held ? generateRamp({ ...opts, hold: false }) : null;
  const steps = STEP_NUMS.map((num, i) => {
    let L = must(Ls[i], `curve L at step ${i}`), C: number, H: number;
    const pin = i === ai ? anchor!.oklch : extraAt.get(i);
    if (pin) {
      L = pin.l; C = pin.c; H = pin.h; // anchor and pins exact
    } else {
      // A step the hold does not raise is the unheld step itself, not a re-solved copy of it: a color already at the
      // edge of sRGB has no strength left to hold, and solving it again would only move its hex by rounding.
      const was = unheld?.[i];
      if (was) return cFor(was.oklch.l) - was.oklch.c < 1e-4 ? was : matchStep(was, solveLForLuminance(luminance(was.rgb), hue, cFor, 1, 0), Math.sign(500 - num));
      // A step held at the base's own lightness is the base's color: at the edge of sRGB, the two round apart by a unit.
      const same = anchor && L === anchor.oklch.l;
      H = same ? anchor.oklch.h : hue; C = same ? anchor.oklch.c : cFor(L);
    }
    const o: OKLCH = { l: L, c: C, h: H };
    const rgb = oklchToRgb(o);
    // A missing or endless hue or chroma makes every channel NaN, and NaN passes any `<` check made of it (#5805).
    if (![rgb.r, rgb.g, rgb.b].every(Number.isFinite)) throw new Error(`ramp: step ${stepKey(num)} is not a color — lightness ${L}, chroma ${C}, hue ${H}`);
    const tonedFrom = i === ai && written.anchor!.oklch.c !== C ? written.anchor!.oklch.c : undefined;
    return { num, key: stepKey(num), oklch: o, rgb, hex: hex(rgb), band: bandOf(num), ...(tonedFrom === undefined ? {} : { tonedFrom }) };
  });
  // M-02: the anchor L is written verbatim AFTER the knot monotonic-clamp, so an anchor whose
  // lightness disagrees with its step position leaves the ramp non-monotonic (a later step
  // lighter than an earlier one). The mode pickers assume number↔lightness ordering and would
  // silently misread it — fail loud instead. (A consistent anchor, e.g. from autoPlaceStep as
  // brandTheme uses, never trips this.)
  for (let i = 1; i < steps.length; i++) {
    const cur = must(steps[i], `step ${i}`), prev = must(steps[i - 1], `step ${i - 1}`);
    if (cur.oklch.l > prev.oklch.l + 1e-9)
      throw new Error(`ramp: non-monotonic lightness — step ${cur.key} (L ${cur.oklch.l.toFixed(3)}) is lighter than ${prev.key} (L ${prev.oklch.l.toFixed(3)}). A pinned anchor's lightness disagrees with its step position; place the anchor at the step matching its L (autoPlaceStep).`);
  }
  return steps;
};
