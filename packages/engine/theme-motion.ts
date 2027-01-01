/** Prism3 engine — Motion: durations, easings, springs, delays and presets, generated from the tempo lever.
 *
 *  Split out of `theme.ts` (#3698 R5), which re-exports its public names unchanged.
 */
// ---------------------------------------------------------------------------
// Motion axis — generated from a single personality lever (`tempo`), the motion
// analog of the density/radius levers. Grounded in 18-motion-foundations + a
// 7-system field survey: a non-linear duration ramp scaled by tempo; the
// convergent easing roles (standard/enter=decelerate/exit=accelerate/emphasized)
// + a `calm` accessibility curve; M3-sourced springs by perceptual outcome;
// presets, each bundling a duration, an easing and a delay into one transition; and
// reduced motion as a DERIVED output (Apple "substitute, don't delete"): each step's
// twin is `min(full, REDUCED_CAP_MS)`, never 0, and the two loops slow instead of
// stopping (Q-MP17 A) — not a hand-maintained second list.
import { springSettleMs } from './spring';
import type { MotionPattern } from './motion-patterns';

export type Bezier = [number, number, number, number];
/** One preset's slots as a brand re-points them (#2857, Q-MS3 A), each a `motion` path. Absent slots keep the default.
 *  - `duration`: `duration.<step>`, or `spring-duration.<spring>` when the easing is that spring (the two go together).
 *  - `easing`: `easing-role.<role>` (the default kind), `easing.<curve>`, a brand curve included, or `spring.<spring>`.
 *  - `delay`: `delay.<step>`. Absent, the preset starts at once.
 *  The reduced duration is derived from the duration slot (Q-MS6 A) and cannot be set. */
export type MotionPresetSlotsInput = { duration?: string; easing?: string; delay?: string };
/** An arriving preset also takes `exit`, its closing half (#2857, Q-PT3 A), written with the same slots. */
export type MotionPresetInput = MotionPresetSlotsInput & { exit?: MotionPresetSlotsInput };
/** What a preset plays on a phone (Q-MH7 A, #1756): another step, and another easing role or curve. */
export type MotionPhoneSlotsInput = { duration?: string; easing?: string };
export type MotionPhoneInput = MotionPhoneSlotsInput & { exit?: MotionPhoneSlotsInput };
export type MotionPersonality = {
  tempo?: 'snappy' | 'standard' | 'relaxed';   // scales the base duration ramp
  // Which CURVE each motion role resolves to, brand-wide (#522 follow-up). The per-mode re-point in
  // `modeLevers.<mode>.easings` deviates from THIS, so without it a mode could override a baseline
  // nobody could set — you could change Dark but not Light, which is backwards. Same shape as the
  // per-mode map; absent entries keep the engine default.
  easingRoles?: Partial<Record<string, string>>;
  // The brand's own named curves (#2857, Q-MP3 D), added beside the six as a brand adds colors. Each is a
  // `cubicBezier` primitive, `motion.easing.<name>`, that a role or a preset may use. Guardrails: a valid curve that
  // does not overshoot, a name that is not one of the six, and a shape that fits a role that uses it
  // (`checkCurveForRole`).
  curves?: Record<string, Bezier>;
  // Each preset's slots, re-pointed brand-wide (#2857, Q-MS1 A, Q-MS3 A). A slot is always a path to a step,
  // role, curve or spring of the shared scale, never a number (Q-MS2 A), so a brand's timing snaps to the scale.
  // Absent entries keep the engine's default (`MOTION_PRESET_DEFAULTS`). An unknown preset, slot or target is
  // refused by name.
  presets?: Partial<Record<string, MotionPresetInput>>;
  // What a preset plays on a phone instead (Q-MH7 A, #1756), by preset name: another step or curve of the shared scale,
  // never a number. It reaches CSS only, under the phone query the type sizes use. Figma has no phone mode for motion.
  phonePresets?: Partial<Record<string, MotionPhoneInput>>;
  // A brand's overrides of the engine's motion patterns (#2857, Q-PT15 A), per track: its preset, distance, start
  // scale and reduced kind, never which tracks exist. Keyed by pattern name, then by track key (`<element>.<property>`).
  // Checked and applied in `motion-patterns.ts`.
  patterns?: Record<string, Record<string, MotionTrackInput>>;
};
/** One track's brand override (#2857, Q-PT15 A). `preset` is a path, `preset.<name>` or `preset.<name>.exit` (Q-P3 A).
 *  `distance` is a token path (`distance.nudge`, `space.<step>`), never a number (#6777). `scale` is the start scale,
 *  above 0 and at most 1 (Q-PT10 A). `reduced` is the reduced-motion kind (Q-PT11 A). */
export type MotionTrackInput = { preset?: string; distance?: string; scale?: number; reduced?: 'fade' | 'keep' | 'off'; after?: string };
/** What a preset's duration slot aliases: a step of the scale, or a spring's settle time. */
export type PresetDuration = { step: string } | { spring: string };
/** What a preset's easing slot aliases: an easing role, a curve (a brand curve included), or a spring. */
export type PresetEasing = { role: string } | { curve: string } | { spring: string };
/** What a preset's reduced duration aliases, derived from its duration (Q-MS6 A, Q-MP17 A): a step's reduced twin,
 *  or, for a spring, the short fade `min(settle, 100ms)` (G3 B) as a millisecond primitive. */
export type PresetReduced = { step: string } | { ms: number };
/** A motion preset resolved through the brand's mapping (#2857, Q-MS1 A): what each of its slots aliases. A `delay`
 *  of null starts at once (0ms). */
export type MotionPresetHalf = { duration: PresetDuration; easing: PresetEasing; delay: string | null; reduced: PresetReduced };
/** An arriving preset's `exit` is its closing half (#2857, Q-PT3 A): by default one step shorter, on the `exit` role. */
export type MotionPreset = { preset: string } & MotionPresetHalf & { exit?: MotionPresetHalf };
export type MotionAxis = {
  tempo: 'snappy' | 'standard' | 'relaxed';
  duration: Record<string, number>;            // ms, semantic roles (tempo-scaled)
  durationReduced: Record<string, number>;     // ms, reduce-motion variants (derived)
  easing: Record<string, Bezier>;
  // The brand's own curves (Q-MP3 D), by name. Each is also in `easing`; this says which ones are the brand's.
  brandCurves: string[];
  spring: Record<string, { damping: number; stiffness: number }>;
  // Each spring's settle time in ms (`spring.ts`), the duration a preset eased by that spring plays for.
  springSettle: Record<string, number>;
  stagger: number;                             // ms between staggered siblings
  // Show and minimum-show delays (G6 B), in ms. Perception thresholds, not pace, so fixed across tempo.
  delay: Record<string, number>;
  // Per-mode tempo (Phase D) — only modes whose `modeLevers.tempo` differs from the baseline tempo. Each
  // carries the RE-DERIVED duration ramp (+ reduce-motion + stagger) at that mode's tempo; easing and springs are
  // tempo-invariant, so they're not duplicated. Presets reference `motion.duration.<step>` by alias, so they
  // inherit per-mode. Absent ⇒ byte-identical.
  motionByMode?: Record<string, { tempo: string; duration: Record<string, number>; durationReduced: Record<string, number>; stagger: number }>;
  // The ROLE tier (#522): which curve each motion intent uses. Exists so a mode has a semantic to re-point WITHOUT
  // redefining `motion.easing.*`, the same job `font.weight-role.*` does for `font.weight.*`.
  easingRoles: { role: string; curve: string }[];
  // Only modes that actually re-point get an entry; absent ⇒ byte-identical emit.
  easingRolesByMode?: Record<string, Record<string, string>>;
  // Every preset (the ten of Q-MP2 A), resolved through the brand's mapping (#2857). Emitted to the tree as the
  // `motion.preset.<name>.*` alias tier (Q-MS1 A, Q-MS8 A), to Figma as published variables, and named in the sidecar.
  presets: MotionPreset[];
  // The presets that play differently on a phone (Q-MH7 A, #1756), resolved as they play there. Absent when none does.
  phonePresets?: MotionPreset[];
  // The motion patterns (#2857 phase 2, Q-PT1 A): what each component's motion moves, as tracks naming presets, with
  // the brand's track overrides applied (`motion-patterns.ts`). Set by the theme builders, beside the presets.
  patterns?: MotionPattern[];
};

// The engine's opinion about which curve each intent starts from. A brand overrides any of them via
// `motionPersonality.easingRoles`; a mode deviates further via `modeLevers.<mode>.easings`.
export const EASING_ROLE_DEFAULTS = [
  { role: 'default', curve: 'standard' },
  { role: 'enter', curve: 'decelerate' },
  { role: 'exit', curve: 'accelerate' },
  { role: 'emphasized', curve: 'expressive' },
] as const;
// The semantic duration scale, shortest to longest. `long`, `longer` and `longest` (#2857, Q-MP7 option 3) extend
// it past `slower` for surface and choreographed moves, near where a reference brand's long motions cluster. Every
// step scales with tempo, and each has a reduced twin at `min(full, 100ms)` (Q-MP17 A). `slowest` (Q-MH3 A, #1756)
// is one step past `longest`, for the moves that are longer than it; no preset defaults to it.
const DURATION_BASE: Record<string, number> = { instant: 50, fast: 100, normal: 200, moderate: 300, slow: 500, slower: 800, long: 900, longer: 1100, longest: 1300, slowest: 1500 };
/** The steps of the semantic duration scale, shortest to longest: what a preset may map to. Loop periods are not steps. */
export const DURATION_STEPS: readonly string[] = Object.keys(DURATION_BASE);
/** Reduced motion (Q-MP17 A, closing #3484 and #3493): every step's reduced twin is `min(full, REDUCED_CAP_MS)`, a
 *  short fade that always shows. Ordered at every tempo, and never 0, so a reduced transition still fires its end. */
export const REDUCED_CAP_MS = 100;
/** The six curves, named for their shape. A brand adds its own beside them (`motionPersonality.curves`). */
export const BUILTIN_CURVES: Readonly<Record<string, Bezier>> = {
  // Curves are named for their SHAPE, roles for their USE. They used to share names — `easing.enter`
  // and `easing-role.enter` — which made the role table read `enter → enter` and gave a reader no way
  // to tell which axis they were on (#527).
  linear: [0, 0, 1, 1],
  standard: [0.2, 0, 0, 1],           // symmetric in-place (M3 standard)
  decelerate: [0, 0, 0.2, 1],         // ease-out — fast, then settles into place
  accelerate: [0.4, 0, 1, 1],         // ease-in — eases off, then leaves
  expressive: [0.4, 0.14, 0.3, 1],    // the S-curve (Carbon expressive-standard)
  calm: [0.4, 0, 0.6, 1],             // a11y: soft onset for long/involuntary motion
};
/** The springs, by perceptual outcome. `effects` (Q-MP4 A, G1 A) moves opacity and color and never overshoots:
 *  critically damped, the M3 effects-default pair. Its Figma bounce is 0. `soft` (Q-MH4 A, #1756) is the slow one
 *  that never bounces: critically damped too, and much less stiff. The owner chose 200 for now (2026-12-31); a
 *  frequency given later converts as stiffness = (2π × Hz)², at mass 1. */
export const SPRINGS: Readonly<Record<string, { damping: number; stiffness: number }>> = {
  snappy: { damping: 0.9, stiffness: 700 },   // M3 standard spatial — fast settle, no overshoot
  gentle: { damping: 0.8, stiffness: 380 },   // M3 expressive spatial — natural settle
  bouncy: { damping: 0.6, stiffness: 800 },   // M3 expressive fast — overshoot (expressive layer)
  effects: { damping: 1, stiffness: 1600 },   // M3 effects default — opacity and color, no overshoot (G1 A)
  soft: { damping: 1, stiffness: 200 },       // no bounce, slow settle (Q-MH4 A); about 2.25 Hz
};
/** The delay steps (G6 B): how long a tooltip or a busy indicator waits before it shows, and the least time a shown
 *  one stays, so a fast result flashes nothing. Perception thresholds, not pace: the same at every tempo. */
export const MOTION_DELAYS: Readonly<Record<string, number>> = { show: 400, 'min-show': 500, hide: 300, skip: 300, hold: 2000 };
// `hide` (Q-PT13 A): how long a tooltip stays after the pointer leaves, so the pointer can move onto it (WCAG 1.4.13).
// `skip` (Q-PT14 A): after one tooltip closes, how long the next shows at once, with no delay and no animation.
// `hold` (Q-MH10 A, #1756): how long a swapped label, such as a confirmation, stays before the first one returns.
/** The eleventh preset's name (#2857, Q-PT4 A). The preset is approved; its NAME is still the owner's (the field
 *  offers the KB's "pop", `popup` and `contextual`), so it lives in this one constant: renaming it is mechanical. */
export const QUICK_ARRIVAL_PRESET = 'pop';
/** The `motion.distance.*` names the tree emits (Q-MP6 A): a pattern track's distance names one of these, a space step,
 *  or a number of px (#4601 review). `tree.ts` writes the tokens; the phase 1 test holds `nudge` at `space.100`. */
export const MOTION_DISTANCE_NAMES: readonly string[] = ['nudge'];
/**
 * The default preset slots (#2857): the ten presets of Q-MP2 A on the rows approved in Q-MP8 A, and phase 2's `pop`
 * (Q-PT4 A) and `press` (Q-PT7 A), with `move` on normal (Q-PT5 A), each slot aliasing
 * the role it plays on (Q-MS1 A). A brand re-points any slot with `motionPersonality.presets`. Every preset starts at
 * once (no delay), and its reduced duration follows its duration slot (Q-MS6 A).
 * - state: a micro state change or press → `fast`, in place.
 * - fade: an opacity change → `normal`, arriving.
 * - crossfade: one thing replaced by another in place → `normal`.
 * - move: a change of position within the layout → `normal`, in place (Q-PT5 A: the in-place travels, the tab underline,
 *   the switch thumb, the segmented pill, the accordion indicator, and Studio's eased scroll, Q-PT6 A).
 * - reveal: content arriving on view → `slow`, arriving.
 * - draw: a line drawn on → `slow`, in place; it has an exit half, the line leaving by its other end (Q-MH2 A). Under
 *   reduced motion it fades (owner decision, 2026-11-20).
 * - surface: a dialog, sheet or drawer arriving → `moderate`, arriving.
 * - expand: a height change → `normal`, in place (owner decision, 2026-11-20). Its exit half is timed the same
 *   until a brand sets it (Q-MH3 A).
 * - step: a carousel advancing one item → `moderate`, in place.
 * - settle: a moved thing coming to rest → `slow`, arriving.
 * - pop (the name is a placeholder, `QUICK_ARRIVAL_PRESET`; Q-PT4 A): a small surface or element arriving quickly, such
 *   as a tooltip, popover or menu → `fast`, arriving.
 * - press: a control pressed down → `instant`, in place (Q-PT7 A). Its release is `state`.
 */
export const MOTION_PRESET_DEFAULTS: readonly { preset: string; step: string; role: string }[] = [
  { preset: 'state', step: 'fast', role: 'default' },
  { preset: 'fade', step: 'normal', role: 'enter' },
  { preset: 'crossfade', step: 'normal', role: 'default' },
  { preset: 'move', step: 'normal', role: 'default' },
  { preset: 'reveal', step: 'slow', role: 'enter' },
  { preset: 'draw', step: 'slow', role: 'default' },
  { preset: 'surface', step: 'moderate', role: 'enter' },
  { preset: 'expand', step: 'normal', role: 'default' },
  { preset: 'step', step: 'moderate', role: 'default' },
  { preset: 'settle', step: 'slow', role: 'enter' },
  { preset: QUICK_ARRIVAL_PRESET, step: 'fast', role: 'enter' },
  { preset: 'press', step: 'instant', role: 'default' },
];
/** The presets that bring something in, each with an exit half (#2857, Q-PT3 A). An in-place preset has none: it
 *  plays the same both ways. `expand` has one since Q-MH3 A (#1756): an accordion collapses on it. */
export const ARRIVING_PRESETS: readonly string[] = ['fade', 'reveal', 'draw', 'surface', 'settle', QUICK_ARRIVAL_PRESET, 'expand'];
/** The presets whose exit half defaults to the opening's own step and role, not one step shorter on `exit`: a brand
 *  can set the closing apart, and until it does the closing is timed as it was before it had a half of its own. */
export const EVEN_EXIT_PRESETS: readonly string[] = ['expand'];
/** An exit half's default step: one shorter than its entrance (rule R3), never below the first step. */
export const exitStepOf = (step: string): string => DURATION_STEPS[Math.max(0, DURATION_STEPS.indexOf(step) - 1)]!;
/** REDUCED OUTPUT DROPS SPRINGS (Q-MH6 A, #1756): the curve role a spring-eased half takes under reduced motion in
 *  place of its spring: the preset's own default role, and `exit` for an exit half. */
export const reducedEasingRole = (preset: string, exit: boolean): string =>
  // `expand` closes on its own role, not `exit`: its closing is timed as it opens (Q-MH3 A).
  (exit && preset !== 'expand' ? 'exit' : MOTION_PRESET_DEFAULTS.find((d) => d.preset === preset)?.role ?? 'default');
/** REDUCED OUTPUT DROPS DELAYS (Q-MH6 A), all but `hold`: how long a swapped label stays is time to read it, not
 *  movement, so it keeps under reduced motion (the plan on #1756, section 2). */
export const reducedKeepsDelay = (delay: string): boolean => delay === 'hold';
/** The slots a brand may set on a preset. The reduced duration is derived, never set (Q-MS6 A). */
export const PRESET_SLOTS = ['duration', 'easing', 'delay'] as const;
const TEMPO_FACTOR = { snappy: 0.8, standard: 1, relaxed: 1.3 } as const;
/** The spinner's turn (#1670): `motion.duration.spin` / `motion.duration-reduced.spin`. Fixed, not tempo-scaled. */
export const SPIN_ROLE = 'spin';
export const SPIN_MS = 800;
export const SPIN_REDUCED_MS = 2600;
/** The progress bar's indeterminate sweep (#2670, owner call 6 A): `motion.duration.sweep` / `motion.duration-reduced.sweep`.
 *  A loop period like the spin, so fixed, not tempo-scaled: one pass of the segment across the track every 1.6s, and
 *  under reduced motion the same sweep, slower (2.6s, the spin's reduced period; owner call 7 A). */
export const SWEEP_ROLE = 'sweep';
export const SWEEP_MS = 1600;
export const SWEEP_REDUCED_MS = 2600;
/** The duration roles that are loop periods rather than steps of the tempo-scaled ramp. */
export const LOOP_ROLES: readonly string[] = [SPIN_ROLE, SWEEP_ROLE];
const round5 = (n: number) => Math.round(n / 5) * 5;

/** A curve's progress at half its time: `y` where the curve's `x` is 0.5, found by bisection on the curve's own
 *  parameter. Above 0.5 the curve has done most of its travel early (it decelerates); below, late (it accelerates). */
export const curveProgressAtHalf = (b: readonly number[]): number => {
  const [x1 = 0, y1 = 0, x2 = 1, y2 = 1] = b;
  const at = (p1: number, p2: number, t: number): number => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
  let lo = 0, hi = 1;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (at(x1, x2, mid) < 0.5) lo = mid; else hi = mid; }
  return at(y1, y2, (lo + hi) / 2);
};
/** A name the brand wrote is one of `o`'s own keys, never one it inherits: `in` also finds `constructor` and every
 *  other `Object.prototype` name, which a brand may author (#4727). `hasOwnProperty`, not `Object.hasOwn`, because
 *  the plugin UI compiles this file against ES2020. */
const hasOwnKey = (o: object, k: string): boolean => Object.prototype.hasOwnProperty.call(o, k);
/** The brand's own curves, checked (Q-MP3 D's guardrails): a token-key name that is not one of the six, four finite
 *  numbers, both x in [0, 1] (CSS refuses any other), and both y in [0, 1]. A curve that overshoots is refused:
 *  overshoot is a spring's job, and a reduced-motion substitute removes it from springs only (G3 B). */
const checkBrandCurves = (curves: Record<string, Bezier>): Record<string, Bezier> => {
  for (const [name, b] of Object.entries(curves)) {
    const at = `motionPersonality.curves.${name}`;
    if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Error(`${at}: a curve name is lowercase letters, digits and hyphens`);
    if (hasOwnKey(BUILTIN_CURVES, name)) throw new Error(`${at}: '${name}' is one of Prism3's own curves; a brand curve takes a name of its own (have: ${Object.keys(BUILTIN_CURVES).join(', ')})`);
    if (!Array.isArray(b) || b.length !== 4 || !b.every((n) => Number.isFinite(n))) throw new Error(`${at}: a curve is four numbers, [x1, y1, x2, y2]`);
    if (b[0] < 0 || b[0] > 1 || b[2] < 0 || b[2] > 1) throw new Error(`${at}: x1 and x2 must be between 0 and 1`);
    if (b[1] < 0 || b[1] > 1 || b[3] < 0 || b[3] > 1) throw new Error(`${at}: y1 and y2 must be between 0 and 1; a curve that overshoots is a spring's job`);
  }
  return curves;
};
/** The roles a curve's shape has to fit (Q-MP3 D's role guardrail): `enter` decelerates and `exit` accelerates, so a
 *  brand curve on `enter` may not do less than half its travel by half its time, and one on `exit` no more. `default`
 *  and `emphasized` take any shape. Prism3's six are not held to it, so a role can still be re-pointed at `calm`. */
export const checkCurveForRole = (role: string, curve: string, easing: Record<string, readonly number[]>, brandCurves: readonly string[], at: string): void => {
  if (!brandCurves.includes(curve)) return;
  const b = easing[curve];
  if (!b) return;
  const half = curveProgressAtHalf(b);
  if (role === 'enter' && half < 0.5) throw new Error(`${at}: the brand curve '${curve}' accelerates (it is ${Math.round(half * 100)}% of the way at half its time), and the enter role decelerates`);
  if (role === 'exit' && half > 0.5) throw new Error(`${at}: the brand curve '${curve}' decelerates (it is ${Math.round(half * 100)}% of the way at half its time), and the exit role accelerates`);
};
/** Each mode's easing re-points (#522, `modeLevers.<mode>.easings`): role → another curve, checked against what exists
 *  so a typo cannot resolve to nothing, and a brand curve against the role it is put on. Self-maps are dropped, the
 *  same no-diff suppression every other axis uses, so an inert declaration cannot mint a mode entry or a spurious
 *  override. Returns each mode whose curves differ, by role. */
export const modeEasings = (motion: MotionAxis, modeLevers: Record<string, { easings?: Partial<Record<string, string>> } | undefined>): Record<string, Record<string, string>> => {
  const CURVES = Object.keys(motion.easing);
  const ROLES = motion.easingRoles.map((r) => r.role);
  const out: Record<string, Record<string, string>> = {};
  for (const [m, lev] of Object.entries(modeLevers)) {
    const pairs = Object.entries(lev?.easings ?? {}).filter(([, v]) => v) as [string, string][];
    for (const [role, curve] of pairs) {
      if (!ROLES.includes(role)) throw new Error(`modeLevers.${m}.easings: unknown motion role '${role}' (have: ${ROLES.join(', ')})`);
      if (!CURVES.includes(curve)) throw new Error(`modeLevers.${m}.easings.${role}: unknown easing curve '${curve}' (have: ${CURVES.join(', ')})`);
      checkCurveForRole(role, curve, motion.easing, motion.brandCurves, `modeLevers.${m}.easings.${role}`);
    }
    const base = Object.fromEntries(motion.easingRoles.map((r) => [r.role, r.curve]));
    const diff = pairs.filter(([role, curve]) => curve !== base[role]);
    if (diff.length) out[m] = Object.fromEntries(diff);
  }
  return out;
};
/** Every target each preset slot accepts, as the paths a brand writes (#4571): the lists `resolveHalf` checks a slot
 *  against and names in its refusal, so the Studio editor's pickers and the engine's messages read one source. The
 *  spring rule narrows a pair, not a list: `spring-duration.<spring>` goes only with `spring.<spring>`. */
export const presetTargets = (easing: Record<string, unknown>, springs: Record<string, unknown>, roles: readonly string[]): { duration: string[]; easing: string[]; delay: string[] } => ({
  duration: [...DURATION_STEPS.map((x) => `duration.${x}`), ...Object.keys(springs).map((n) => `spring-duration.${n}`)],
  easing: [...roles.map((r) => `easing-role.${r}`), ...Object.keys(easing).map((c) => `easing.${c}`), ...Object.keys(springs).map((n) => `spring.${n}`)],
  delay: Object.keys(MOTION_DELAYS).map((k) => `delay.${k}`),
});
/** One half's slots, resolved: the defaults, then the brand's re-points, each checked by name (Q-MS3 A), and the
 *  spring rule held: a half eased by a spring plays for that spring's settle time, so the two slots go together. */
const resolveHalf = (at: string, d: { step: string; role: string }, g: Record<string, unknown>, easing: Record<string, Bezier>,
  springs: Record<string, { damping: number; stiffness: number }>, roles: readonly string[]): MotionPresetHalf => {
  const path = (slot: string): string | undefined => {
    const v = g[slot];
    if (v === undefined) return undefined;
    if (typeof v !== 'string') throw new Error(`${at}.${slot}: a slot names a motion path, never a number (got ${JSON.stringify(v)})`);
    return v;
  };
  const e = path('easing');
  let ease: PresetEasing = { role: d.role };
  if (e !== undefined) {
    const [kind, name] = [e.slice(0, e.indexOf('.')), e.slice(e.indexOf('.') + 1)];
    if (kind === 'easing-role' && roles.includes(name)) ease = { role: name };
    else if (kind === 'easing' && hasOwnKey(easing, name)) ease = { curve: name };
    else if (kind === 'spring' && hasOwnKey(springs, name)) ease = { spring: name };
    else throw new Error(`${at}.easing: unknown easing '${e}' (have: ${presetTargets(easing, springs, roles).easing.join(', ')})`);
  }
  const du = path('duration');
  let duration: PresetDuration = { step: d.step };
  if (du !== undefined) {
    const [kind, name] = [du.slice(0, du.indexOf('.')), du.slice(du.indexOf('.') + 1)];
    if (kind === 'duration' && DURATION_STEPS.includes(name)) duration = { step: name };
    else if (kind === 'spring-duration' && hasOwnKey(springs, name)) duration = { spring: name };
    else throw new Error(`${at}.duration: unknown duration '${du}' (have: ${presetTargets(easing, springs, roles).duration.join(', ')})`);
  }
  // THE SPRING RULE: a spring has no duration of its own to scale; it lasts as long as it takes to settle.
  if ('spring' in ease) {
    if (du === undefined) duration = { spring: ease.spring };
    else if (!('spring' in duration) || duration.spring !== ease.spring)
      throw new Error(`${at}.duration: a preset eased by the spring '${ease.spring}' plays for its settle time, so its duration is 'spring-duration.${ease.spring}' (got '${du}')`);
  } else if ('spring' in duration)
    throw new Error(`${at}.duration: 'spring-duration.${duration.spring}' is the settle time of the spring '${duration.spring}', and goes with easing 'spring.${duration.spring}'`);
  const de = path('delay');
  if (de !== undefined && !(de.startsWith('delay.') && hasOwnKey(MOTION_DELAYS, de.slice(6))))
    throw new Error(`${at}.delay: unknown delay '${de}' (have: ${presetTargets(easing, springs, roles).delay.join(', ')}; absent, the preset starts at once)`);
  // The reduced duration follows the duration slot (Q-MS6 A): a step's own reduced twin, or for a spring the short
  // fade it becomes under reduced motion (G3 B), `min(settle, 100ms)`.
  const reduced: PresetReduced = 'step' in duration ? { step: duration.step } : { ms: Math.min(springSettleMs(springs[duration.spring]!), REDUCED_CAP_MS) };
  return { duration, easing: ease, delay: de === undefined ? null : de.slice(6), reduced };
};
/** A preset, resolved: its own half, and for an arriving preset its exit half (Q-PT3 A), whose default is one step
 *  shorter than the entrance as resolved (so a brand that lengthens the entrance lengthens the exit with it), on the
 *  `exit` role. A brand re-points the exit half's slots under `exit`, checked the same way. */
const resolvePreset = (d: { preset: string; step: string; role: string }, given: unknown, easing: Record<string, Bezier>,
  springs: Record<string, { damping: number; stiffness: number }>, roles: readonly string[]): MotionPreset => {
  const at = `motionPersonality.presets.${d.preset}`;
  const arriving = ARRIVING_PRESETS.includes(d.preset);
  const slots = arriving ? [...PRESET_SLOTS, 'exit'] : [...PRESET_SLOTS];
  if (given !== undefined && (typeof given !== 'object' || given === null || Array.isArray(given)))
    throw new Error(`${at}: a preset is an object of slots, { ${slots.join(', ')} }, each a motion path (got ${JSON.stringify(given)})`);
  const g = (given ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(g)) if (!slots.includes(k))
    throw new Error(k === 'exit'
      ? `${at}.exit: only a preset that brings something in has an exit half (${ARRIVING_PRESETS.join(', ')}); '${d.preset}' plays the same both ways`
      : `${at}: unknown slot '${k}' (have: ${slots.join(', ')}; the reduced duration follows the duration)`);
  const own = resolveHalf(at, d, g, easing, springs, roles);
  if (!arriving) return { preset: d.preset, ...own };
  const ge = g.exit;
  if (ge !== undefined && (typeof ge !== 'object' || ge === null || Array.isArray(ge)))
    throw new Error(`${at}.exit: an exit half is an object of slots, { ${PRESET_SLOTS.join(', ')} }, each a motion path (got ${JSON.stringify(ge)})`);
  const gx = (ge ?? {}) as Record<string, unknown>;
  for (const k of Object.keys(gx)) if (!(PRESET_SLOTS as readonly string[]).includes(k))
    throw new Error(`${at}.exit: unknown slot '${k}' (have: ${PRESET_SLOTS.join(', ')}; the reduced duration follows the duration)`);
  const opening = 'step' in own.duration ? own.duration.step : d.step;
  if (!EVEN_EXIT_PRESETS.includes(d.preset))
    return { preset: d.preset, ...own, exit: resolveHalf(`${at}.exit`, { step: exitStepOf(opening), role: 'exit' }, gx, easing, springs, roles) };
  // An even exit starts as the opening resolved, a brand's re-points included, and the exit half's own slots win. A
  // spring's settle time goes with its spring (the spring rule), so a re-pointed exit easing drops the opening's.
  const inherited = { ...g, exit: undefined } as Record<string, unknown>;
  delete inherited.exit;
  // Both ways, so no pick the editor offers is refused: an exit easing set here brings its own duration (a spring's
  // settle time, or a step in place of an inherited one), and an exit step set here drops an inherited spring.
  const isSpring = (v: unknown, prefix: string): boolean => typeof v === 'string' && v.startsWith(prefix);
  if (gx.easing !== undefined && (isSpring(gx.easing, 'spring.') || isSpring(inherited.duration, 'spring-duration.'))) delete inherited.duration;
  if (gx.easing === undefined && isSpring(gx.duration, 'duration.') && isSpring(inherited.easing, 'spring.')) delete inherited.easing;
  return { preset: d.preset, ...own, exit: resolveHalf(`${at}.exit`, { step: opening, role: d.role }, { ...inherited, ...gx }, easing, springs, roles) };
};

/** The slots a brand may set for a phone (Q-MH7 A, #1756). */
export const PHONE_SLOTS = ['duration', 'easing'] as const;
/** What each phone slot accepts: a step, and a role or a curve. No spring: a DTCG overlay can't hold one (#642). */
export const phoneTargets = (easing: Record<string, unknown>, roles: readonly string[]): { duration: string[]; easing: string[] } => {
  const all = presetTargets(easing, {}, roles);
  return { duration: all.duration, easing: all.easing };
};
/**
 * THE PRESETS AS A PHONE PLAYS THEM (Q-MH7 A, #1756): only those that end up different. The phone's slots are laid over
 * the brand's own and the preset is resolved again, so what follows the opening on desktop follows it on a phone: the
 * reduced twin, and a closing half the brand hasn't set. A spring and its settle time go together, so a phone slot that
 * replaces one drops the other, and the preset's default takes its place.
 */
const resolvePhonePresets = (p: MotionPersonality, presets: readonly MotionPreset[], easing: Record<string, Bezier>,
  springs: Record<string, { damping: number; stiffness: number }>, roles: readonly string[]): MotionPreset[] => {
  const targets = phoneTargets(easing, roles);
  const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
  const checked = (at: string, v: unknown, arriving: boolean): Record<string, unknown> => {
    const slots = [...PHONE_SLOTS, ...(arriving ? ['exit'] : [])];
    if (!isObj(v)) throw new Error(`${at}: what a preset plays on a phone is an object of slots, { ${slots.join(', ')} } (got ${JSON.stringify(v)})`);
    for (const k of Object.keys(v)) if (!slots.includes(k)) throw new Error(`${at}: unknown slot '${k}' (have: ${slots.join(', ')})`);
    for (const k of PHONE_SLOTS) if (v[k] !== undefined && !targets[k].includes(v[k] as string))
      throw new Error(`${at}.${k}: a phone takes one of ${targets[k].join(', ')} (got ${JSON.stringify(v[k])})`);
    return v;
  };
  const over = (own: Record<string, unknown>, phone: Record<string, unknown>): Record<string, unknown> => {
    const out = { ...own };
    const starts = (k: string, lead: string): boolean => typeof out[k] === 'string' && (out[k] as string).startsWith(lead);
    if (phone.duration !== undefined && starts('easing', 'spring.')) delete out.easing;
    if ((phone.easing !== undefined || phone.duration !== undefined) && starts('duration', 'spring-duration.')) delete out.duration;
    for (const k of PHONE_SLOTS) if (phone[k] !== undefined) out[k] = phone[k];
    return out;
  };
  return Object.entries(p.phonePresets ?? {}).flatMap(([name, given]) => {
    const at = `motionPersonality.phonePresets.${name}`;
    const d = MOTION_PRESET_DEFAULTS.find((x) => x.preset === name);
    if (!d) throw new Error(`motionPersonality.phonePresets: unknown preset '${name}' (have: ${MOTION_PRESET_DEFAULTS.map((x) => x.preset).join(', ')})`);
    const phone = checked(at, given, ARRIVING_PRESETS.includes(name));
    const exit = phone.exit === undefined ? {} : checked(`${at}.exit`, phone.exit, false);
    const own = (p.presets?.[name] ?? {}) as Record<string, unknown>;
    const ownExit = (own.exit ?? {}) as Record<string, unknown>;
    const onPhone = resolvePreset(d, { ...over(own, phone), ...(ARRIVING_PRESETS.includes(name) ? { exit: over(ownExit, exit) } : {}) }, easing, springs, roles);
    return JSON.stringify(onPhone) === JSON.stringify(presets.find((x) => x.preset === name)) ? [] : [onPhone];
  });
};

/** THE FILE'S DURATION STEPS (#4472, docs/47 §4.3, owner Q-BL3 A, 2026-12-11): every millisecond value a file's own
 *  motion emits as a `motion.duration-ms.<n>` primitive (its durations, reduced durations, stagger, delays, and what a
 *  preset aliases directly), ascending. An added brand's durations snap onto these, so adding a brand adds no step. */
export const fileDurationSteps = (m: MotionAxis): number[] => {
  const steps = new Set<number>([...Object.values(m.duration), ...Object.values(m.durationReduced), m.stagger, ...Object.values(m.delay)]);
  for (const pr of m.presets) for (const h of pr.exit ? [pr, pr.exit] : [pr]) {
    if (h.delay === null) steps.add(0);
    if ('ms' in h.reduced) steps.add(h.reduced.ms);
  }
  return [...steps].sort((a, b) => a - b);
};
/** The step nearest `ms`; on a tie, the shorter one. */
export const snapToStep = (ms: number, steps: readonly number[]): number =>
  steps.reduce((best, s) => (Math.abs(s - ms) < Math.abs(best - ms) ? s : best), steps[0] ?? ms);

export const buildMotion = (p: MotionPersonality = {}): MotionAxis => {
  const known = new Set(MOTION_PRESET_DEFAULTS.map((d) => d.preset));
  for (const name of Object.keys(p.presets ?? {}))
    if (!known.has(name)) throw new Error(`motionPersonality.presets: unknown preset '${name}' (have: ${[...known].join(', ')})`);
  const tempo = p.tempo ?? 'standard';
  const f = TEMPO_FACTOR[tempo];
  const duration: Record<string, number> = {};
  for (const [k, v] of Object.entries(DURATION_BASE)) duration[k] = round5(v * f);
  // Reduced motion (Q-MP17 A): every step plays a short fade of at most 100ms, never 0. What moves is substituted
  // downstream (a movement becomes a fade, Apple's "substitute, don't delete"); only the length is set here.
  const durationReduced: Record<string, number> = {};
  for (const [k, v] of Object.entries(duration)) durationReduced[k] = Math.min(v, REDUCED_CAP_MS);
  // ONE TURN OF A SPINNER (#1670, owner spec 2026-09-26) — a loop PERIOD, not a transition, so it sits
  // outside the tempo-scaled ramp and outside the reduce-motion rule above: 0.8s per turn at every tempo,
  // and under reduced motion a SLOW turn (2.6s) rather than a shorter or eliminated one. The spinner is
  // functional — it is how a sighted user knows work is still happening — so reduced motion slows it
  // instead of removing it. Written after the ramp loops so neither formula touches it.
  duration[SPIN_ROLE] = SPIN_MS;
  durationReduced[SPIN_ROLE] = SPIN_REDUCED_MS;
  // THE PROGRESS BAR'S SWEEP (#2670) — the same kind of thing as the turn above: a loop period, kept and slowed
  // under reduced motion, never removed, because the moving segment is the only busy cue an indeterminate bar has.
  duration[SWEEP_ROLE] = SWEEP_MS;
  durationReduced[SWEEP_ROLE] = SWEEP_REDUCED_MS;
  // Q-MH13 A (#1756): a brand holds no motion numbers of its own beyond its curves. A file that still holds the group
  // is refused by name, so nothing a person typed is dropped without a word.
  if ('brandOnly' in p)
    throw new Error(`motionPersonality.brandOnly: a brand holds no motion values of its own here; remove it. Spring, distance and gesture numbers belong in product code`);
  const brand = checkBrandCurves(p.curves ?? {});
  const easing: Record<string, Bezier> = { ...BUILTIN_CURVES, ...brand } as Record<string, Bezier>;
  const brandCurves = Object.keys(brand);
  const spring = { ...SPRINGS };
  const easingRoles = EASING_ROLE_DEFAULTS.map((r) => {
    const picked = p.easingRoles?.[r.role];
    if (picked !== undefined && !hasOwnKey(easing, picked))
      throw new Error(`motionPersonality.easingRoles.${r.role}: unknown easing curve '${picked}' (have: ${Object.keys(easing).join(', ')})`);
    if (picked !== undefined) checkCurveForRole(r.role, picked, easing, brandCurves, `motionPersonality.easingRoles.${r.role}`);
    return { role: r.role, curve: picked ?? r.curve };
  });
  const roles = EASING_ROLE_DEFAULTS.map((r) => r.role);
  const presets = MOTION_PRESET_DEFAULTS.map((d) => resolvePreset(d, p.presets?.[d.preset], easing, spring, roles));
  const phonePresets = resolvePhonePresets(p, presets, easing, spring, roles);
  return {
    tempo, duration, durationReduced, easing, brandCurves, spring,
    springSettle: Object.fromEntries(Object.entries(spring).map(([k, v]) => [k, springSettleMs(v)])), stagger: round5(40 * f), delay: { ...MOTION_DELAYS },
    easingRoles,
    presets, ...(phonePresets.length ? { phonePresets } : {}),
  };
};
