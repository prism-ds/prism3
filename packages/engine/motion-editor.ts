/** Prism3 engine — the motion editor's read model (#4571, `docs/superpowers/motion-editor-proposal.md` §5 PR 1).
 *
 * Pure helpers a motion editor reads, in Studio and (on the same UI, Q-ME4 A) in the plugin. None decides anything the
 * engine doesn't: each one reads the lists the engine checks a brand's input against, or the motion the engine
 * resolved, so the editor offers exactly what `buildMotion` and `resolvePatterns` accept.
 *
 *   - `presetSlotTargets`: every target each preset slot accepts (Q-ME1 A: anything the engine accepts), grouped the
 *     way a picker lists them, roles first, then curves, then springs. The lists are `presetTargets`, the same
 *     function the engine's refusals name, so the two cannot disagree.
 *   - `durationTargetsFor`: the spring rule, as a picker needs it. A preset eased by a spring plays for that spring's
 *     settle time, so its duration slot offers only that; any other easing offers the steps.
 *   - `slotPathsOf`: a resolved half's slots back as the paths a brand writes, for a picker's current value.
 *   - `easingSourceOf`: whether an easing slot follows a role (so a role re-point reaches it) or is fixed to a curve
 *     or a spring (so it doesn't). The proposal's §2.1 behavior 1.
 *   - `presetSlotsSet`: which slots the brand set on a preset and on its exit half, for a "changed" mark and a reset.
 *     An unset exit slot follows the entrance (`exitStepOf`): the proposal's §2.1 behavior 2.
 *   - `presetUsedBy`, `patternsReachedBy`: each preset path's tracks, in pattern order, read from the patterns the engine resolved, so a
 *     brand's track override that moves a track to another preset moves it here too.
 *   - `trackTargets`: what a track override may set: a preset path, a distance and a reduced kind.
 *   - `presetAdvisories`: where a preset's slots would draw an objection, as codes (Q-ME1 A: warn, never block).
 *   - `motionRefusal`: the engine's refusal of a brand's motion, in its own words, or null: the checks `brandTheme`
 *     runs on `motionPersonality` and the modes' easing re-points, so the curve editor (PR 6) refuses an edit before
 *     it writes it, with the message the engine would give, and never a restatement of it.
 *   - `MOTION_FEELS`, `feelOf`, `withFeel`: the named sets a brand's motion can take in one choice (#5484, Q-MO2 A), the set
 *     a brand's motion matches, and that motion with a set applied. A set writes only inputs the engine already takes.
 *
 * Copy is not here: a label or a sentence the editor shows is the surface's, and the owner's (#4571).
 *
 * PURE: no `node:*`, no I/O. It is bundled into the Studio and the plugin.
 */
import { MOTION_DISTANCE_NAMES, phoneTargets, presetTargets, PRESET_SLOTS, ARRIVING_PRESETS, EASING_ROLE_DEFAULTS, buildMotion, modeEasings, EVEN_EXIT_PRESETS } from './theme-motion';
import type { MotionAxis, MotionPersonality, MotionPresetHalf } from './theme-motion';
import { presetPaths, trackKey, REDUCED_KINDS, START_SCALES, resolvePatterns, trackAfterTargets } from './motion-patterns';
import type { MotionPattern, ReducedKind } from './motion-patterns';
import { spaceScale } from './scale';

/** A target's group, the heading a picker lists it under. */
export type SlotTargetGroup = 'step' | 'spring-duration' | 'role' | 'curve' | 'spring' | 'delay';
export type SlotTarget = { path: string; group: SlotTargetGroup };
/** The slice of the resolved motion the read model needs. */
export type MotionTargets = Pick<MotionAxis, 'easing' | 'spring' | 'easingRoles'>;

const GROUP_OF: Record<string, SlotTargetGroup> = {
  duration: 'step', 'spring-duration': 'spring-duration', 'easing-role': 'role', easing: 'curve', spring: 'spring', delay: 'delay',
};
const grouped = (paths: readonly string[]): SlotTarget[] =>
  paths.map((path) => ({ path, group: GROUP_OF[path.slice(0, path.indexOf('.'))]! }));

/** Every target each preset slot accepts, in the order a picker lists them. `delay` omits "no delay", which is the
 *  slot left unset. */
export const presetSlotTargets = (m: MotionTargets): { duration: SlotTarget[]; easing: SlotTarget[]; delay: SlotTarget[] } => {
  const t = presetTargets(m.easing, m.spring, m.easingRoles.map((r) => r.role));
  return { duration: grouped(t.duration), easing: grouped(t.easing), delay: grouped(t.delay) };
};

/** What a phone slot accepts (Q-MH7 A, #1756), the same way: steps, then roles and curves. */
export const phoneSlotTargets = (m: MotionTargets): { duration: SlotTarget[]; easing: SlotTarget[] } => {
  const t = phoneTargets(m.easing, m.easingRoles.map((r) => r.role));
  return { duration: grouped(t.duration), easing: grouped(t.easing) };
};
/** The brand's motion as a phone plays it: each preset it times differently there in its phone form. Under reduced motion
 *  (`reduced`) a half on a spring elsewhere stays on it, since every stylesheet then gives it the preset's default curve at every
 *  width, not the phone's own (#7186). */
export const motionOnPhone = (m: MotionAxis, reduced = false): MotionAxis => {
  const half = <H extends MotionPresetHalf>(own: MotionPresetHalf, phone: H): H => (reduced && 'spring' in own.easing ? { ...phone, easing: own.easing } : phone);
  return m.phonePresets ? { ...m, presets: m.presets.map((p) => {
    const x = m.phonePresets!.find((y) => y.preset === p.preset);
    return x ? { ...half(p, x), ...(x.exit ? { exit: half(p.exit!, x.exit) } : {}) } : p;
  }) } : m;
};

/** The duration targets that go with an easing target (the spring rule): `spring.<s>` takes only
 *  `spring-duration.<s>`; any other easing takes the steps of the scale. */
export const durationTargetsFor = (m: MotionTargets, easingPath: string): SlotTarget[] => {
  const all = presetSlotTargets(m).duration;
  if (easingPath.startsWith('spring.')) return all.filter((t) => t.path === `spring-duration.${easingPath.slice('spring.'.length)}`);
  return all.filter((t) => t.group === 'step');
};

/** A resolved half's slots, as the paths a brand writes. A `delay` of null is the slot unset: the preset starts at once. */
export const slotPathsOf = (h: MotionPresetHalf): { duration: string; easing: string; delay: string | null } => ({
  duration: 'step' in h.duration ? `duration.${h.duration.step}` : `spring-duration.${h.duration.spring}`,
  easing: 'role' in h.easing ? `easing-role.${h.easing.role}` : 'curve' in h.easing ? `easing.${h.easing.curve}` : `spring.${h.easing.spring}`,
  delay: h.delay === null ? null : `delay.${h.delay}`,
});

/** Where an easing slot's curve comes from: a role it follows, or a curve or spring it is fixed to. */
export type EasingSource = { follows: string } | { fixed: 'curve' | 'spring'; name: string };
export const easingSourceOf = (h: MotionPresetHalf): EasingSource =>
  'role' in h.easing ? { follows: h.easing.role } : 'curve' in h.easing ? { fixed: 'curve', name: h.easing.curve } : { fixed: 'spring', name: h.easing.spring };

/** Which slots a brand set on a preset (`own`) and on its exit half (`exit`, arriving presets only). A slot it didn't
 *  set keeps the default; an unset exit slot follows the entrance as resolved. */
export const presetSlotsSet = (p: MotionPersonality | undefined, preset: string): { own: string[]; exit?: string[] } => {
  const g = p?.presets?.[preset] ?? {};
  const own = PRESET_SLOTS.filter((s) => g[s] !== undefined);
  if (!ARRIVING_PRESETS.includes(preset)) return { own };
  return { own, exit: PRESET_SLOTS.filter((s) => g.exit?.[s] !== undefined) };
};

/** One track that names a preset: the pattern it is in, and its key (`<element>.<property>`). */
export type PresetUse = { pattern: string; track: string };
/** Each preset path's uses, read from resolved patterns (`theme.motion.patterns`). Every path a track may name is a
 *  key, so a preset no pattern names maps to an empty list (the proposal's §3.1: it plays on a plain specimen). */
export const presetUsedBy = (patterns: readonly MotionPattern[], presets?: readonly string[]): Record<string, PresetUse[]> => {
  const out: Record<string, PresetUse[]> = Object.fromEntries(presetPaths(presets).map((p) => [p, [] as PresetUse[]]));
  for (const p of patterns) for (const tr of p.tracks) (out[tr.preset] ??= []).push({ pattern: p.name, track: trackKey(tr) });
  return out;
};
/** The patterns a preset plays in, both halves together, each once, in pattern order: where the preset plays, as a
 *  "Used by" row lists it. Not what one edit to it re-times: an exit half follows its entrance only for its duration,
 *  so an edit that leaves the entrance's duration alone re-times none of its exits (#4705). */
export const patternsReachedBy = (patterns: readonly MotionPattern[], preset: string): string[] =>
  patterns.filter((p) => p.tracks.some((tr) => tr.preset === preset || tr.preset === `${preset}.exit`)).map((p) => p.name);

/** What a track override may set (Q-PT15 A): a preset path (`preset.<name>` or `preset.<name>.exit`), a distance (a
 *  `distance.*` name or a space step), a start size (from the list) and a reduced
 *  kind. The lists `resolvePatterns` checks. */
export const trackTargets = (presets?: readonly string[]): { preset: string[]; distance: string[]; reduced: readonly ReducedKind[]; scale: readonly number[]; after: readonly string[] } => ({
  preset: presetPaths(presets).map((p) => `preset.${p}`),
  distance: [...MOTION_DISTANCE_NAMES.map((n) => `distance.${n}`), ...spaceScale().map((s) => `space.${s.key}`)],
  reduced: REDUCED_KINDS,
  scale: START_SCALES,
  after: trackAfterTargets(),
});


/** One advisory: a preset half whose slots a motion rule objects to. A code, never copy (the surface words it). */
export type PresetAdvisory = { preset: string; half: 'own' | 'exit'; code: 'exit-not-shorter' | 'delay' };
/** Where a preset's slots would draw an objection (#4571, Q-ME1 A: warn, never block), in the mode in view, since a
 *  mode's tempo moves the milliseconds. The two the owner named:
 *  - `exit-not-shorter` (the motion skill's R3): an exit half that plays as long as its entrance, or longer, unless
 *    no duration step is shorter than the entrance (an `instant` entrance): there is nothing shorter to point it at.
 *    For `expand`, only a longer one;
 *  - `delay` (G6 B, the proposal's section 2.1 behavior 3): a delay step on a half, so every pattern on it waits.
 *  The engine's defaults raise none. */
export const presetAdvisories = (m: MotionAxis, mode?: string): PresetAdvisory[] => {
  const dur = (mode !== undefined ? m.motionByMode?.[mode]?.duration : undefined) ?? m.duration;
  const ms = (h: MotionPresetHalf): number => ('step' in h.duration ? dur[h.duration.step] ?? 0 : m.springSettle[h.duration.spring] ?? 0);
  const out: PresetAdvisory[] = [];
  for (const p of m.presets) {
    if (p.delay !== null) out.push({ preset: p.preset, half: 'own', code: 'delay' });
    if (!p.exit) continue;
    const shorterStep = Object.values(dur).some((v) => v < ms(p));
    // `expand`'s exit is timed like its opening until a brand sets it (Q-MH3 A), so only a longer one is objected to.
    const slow = EVEN_EXIT_PRESETS.includes(p.preset) ? ms(p.exit) > ms(p) : ms(p.exit) >= ms(p);
    if (shorterStep && slow) out.push({ preset: p.preset, half: 'exit', code: 'exit-not-shorter' });
    if (p.exit.delay !== null) out.push({ preset: p.preset, half: 'exit', code: 'delay' });
  }
  return out;
};

/** The engine's refusal of a brand's motion, in its own words, or null when it takes it (#4571 PR 6). The same checks,
 *  in the same order, that `brandTheme` runs on motion: `buildMotion` (the brand curves' guardrails, the roles, every
 *  preset slot), `resolvePatterns` (every track override) and `modeEasings` (each mode's role re-points, a brand curve
 *  held to its role). Nothing else of the theme is built, so an editor can ask it on every move of a handle. */
export const motionRefusal = (input: { motionPersonality?: MotionPersonality; modeLevers?: Record<string, { easings?: Partial<Record<string, string>> } | undefined> }): string | null => {
  try {
    const m = buildMotion(input.motionPersonality);
    resolvePatterns(input.motionPersonality?.patterns, m.presets.map((p) => p.preset));
    modeEasings(m, input.modeLevers ?? {});
    return null;
  } catch (e) { return (e as Error).message; }
};

/** One named set (#5484, Q-MO2 A): the curve each motion role follows, and `move`'s easing where the set gives it one. */
export type MotionFeel = { feel: string; easingRoles: Readonly<Record<string, string>>; move: string | null };
/** The named sets, calmest first: the one table Studio's Feel and the `prism3-theme` skill read. Not a lever: a brand holds the
 *  roles and the preset a set wrote, never the set's name, so it exports and reads back as any other motion input. */
export const MOTION_FEELS: readonly MotionFeel[] = [
  { feel: 'calm', easingRoles: { default: 'calm', enter: 'decelerate', exit: 'accelerate', emphasized: 'standard' }, move: null },
  { feel: 'balanced', easingRoles: { default: 'standard', enter: 'decelerate', exit: 'accelerate', emphasized: 'expressive' }, move: null },
  { feel: 'lively', easingRoles: { default: 'expressive', enter: 'decelerate', exit: 'accelerate', emphasized: 'expressive' }, move: 'spring.bouncy' },
];
/** Whether `move` is a set's to write: the brand set nothing on it, or only an easing a set writes. One the brand set itself
 *  is never changed by a feel, and never decides which feel it has. */
export const feelOwnsMove = (p: MotionPersonality | undefined): boolean => {
  const slots = Object.entries(p?.presets?.move ?? {}).filter(([, v]) => v !== undefined);
  return slots.every(([k, v]) => k === 'easing' && MOTION_FEELS.some((f) => f.move === v));
};
/** The set a brand's motion matches, or null for a mix of its own: the four role curves, and `move` where it is a set's. */
export const feelOf = (p: MotionPersonality | undefined): string | null => {
  const curve = (role: string): string => p?.easingRoles?.[role] ?? EASING_ROLE_DEFAULTS.find((d) => d.role === role)!.curve;
  const own = feelOwnsMove(p);
  return MOTION_FEELS.find((f) => Object.entries(f.easingRoles).every(([role, c]) => curve(role) === c)
    && (!own || (p?.presets?.move?.easing ?? null) === f.move))?.feel ?? null;
};
/** A brand's motion with set `feel` applied: its four role curves, each left out where it is the engine's default, and `move`
 *  where it is a set's to write. Everything else is as it was, and the input is never changed. Undefined when nothing is
 *  left to say, so a brand taken to the default set and back is the brand it was. */
export const withFeel = (p: MotionPersonality | undefined, feel: string): MotionPersonality | undefined => {
  const f = MOTION_FEELS.find((x) => x.feel === feel);
  if (!f) throw new Error(`motion: unknown feel '${feel}' (have: ${MOTION_FEELS.map((x) => x.feel).join(', ')})`);
  const out: MotionPersonality = { ...p };
  const roles = Object.fromEntries(EASING_ROLE_DEFAULTS.filter((d) => f.easingRoles[d.role] !== d.curve).map((d) => [d.role, f.easingRoles[d.role]!]));
  if (Object.keys(roles).length) out.easingRoles = roles; else delete out.easingRoles;
  if (feelOwnsMove(p)) {
    const { move: _was, ...presets } = p?.presets ?? {};
    const next = f.move === null ? presets : { ...presets, move: { easing: f.move } };
    if (Object.keys(next).length) out.presets = next; else delete out.presets;
  }
  return Object.keys(out).length ? out : undefined;
};
