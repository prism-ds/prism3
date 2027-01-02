/**
 * The motion stage's track writes (#4571, the motion editor's PR 5; `docs/superpowers/motion-editor-proposal.md` §4.3).
 *
 * TWO SCOPES, and the caller always says which (Q-ME7 A, behind the "this element or everywhere" choice):
 *   - a TRACK OVERRIDE, one element of one pattern: `motionPersonality.patterns.<pattern>.<element.property>`, with its
 *     `preset` (`preset.<name>` or `preset.<name>.exit`), `distance` (a token path), `scale` or `reduced` kind
 *     (Q-PT15 A). The track key holds a dot, so these writes never go through `setPath`'s dot split;
 *   - a LEVER CHANGE, the preset everywhere it plays: the track's own preset half is pointed at the slots another
 *     preset half resolves to (`presetEverywhere`), through `motion-input.ts`, so the spring rule holds as it does on
 *     the preset rows. Every track on that half moves with it, in every pattern.
 *
 * Brand-wide only, as preset slots are (§4.1): the stage offers these in Light alone. `undefined` is a reset, and an
 * emptied track, pattern, `patterns` and `motionPersonality` are pruned, so a reset brand is byte-identical to one
 * never edited. A value the engine refuses (R7: every track of a pattern off) comes back as the engine's own message,
 * through Studio's last-good rule.
 */
import { MOTION_PRESET_DEFAULTS, brandTheme, exitStepOf, patternsReachedBy, slotPathsOf, type BrandInput, type MotionPattern, type Theme } from '@prism3/engine';
import { brandState, setPath } from './store';
import { setPresetSlot } from './motion-input';

export type TrackField = 'preset' | 'distance' | 'scale' | 'reduced' | 'after';
type Overrides = Record<string, Record<string, Partial<Record<TrackField, string | number>>>>;
const overrides = (): Overrides | undefined => (brandState.motionPersonality as { patterns?: Overrides } | undefined)?.patterns;

/** What the brand set on one track, or `undefined` when it plays the engine's. */
export const trackSet = (pattern: string, track: string): Partial<Record<TrackField, string | number>> | undefined => overrides()?.[pattern]?.[track];

/** Set one field of one track's override, or reset it with `undefined`. */
export const setTrackField = (pattern: string, track: string, field: TrackField, v: string | number | undefined): void => {
  const all: Overrides = { ...overrides() };
  const p = { ...all[pattern] };
  const t = { ...p[track] };
  if (v === undefined) delete t[field]; else t[field] = v;
  if (Object.keys(t).length) p[track] = t; else delete p[track];
  if (Object.keys(p).length) all[pattern] = p; else delete all[pattern];
  setPath(brandState, 'motionPersonality.patterns', Object.keys(all).length ? all : undefined);
};

/** Every field of one track back to the engine's. */
export const resetTrack = (pattern: string, track: string): void => {
  for (const f of ['preset', 'distance', 'scale', 'reduced', 'after'] as const) setTrackField(pattern, track, f, undefined);
};

/** The lever change: point preset half `from` (`fade`, `fade.exit`) at the slots half `to` resolves to in `mo`, the
 *  brand's resolved motion. A spring easing leaves the duration to the engine (the spring rule); no delay is a reset.
 *  Only real changes are written: a slot whose target is the half's own default (the engine's step and role, and for
 *  an exit half the step under its entrance as resolved) is reset, never written, so "fade everywhere as pop" stores
 *  pop's duration and not the enter role fade already plays. */
export const presetEverywhere = (mo: Theme['motion'], from: string, to: string): void => {
  const exit = to.endsWith('.exit');
  const p = mo.presets.find((x) => x.preset === (exit ? to.slice(0, -5) : to));
  const src = exit ? p?.exit : p;
  if (!src) throw new Error(`track editor: no preset '${to}'`);
  const s = slotPathsOf(src);
  const name = from.replace(/\.exit$/, '');
  const half = from.endsWith('.exit') ? 'exit' : 'own';
  const d = MOTION_PRESET_DEFAULTS.find((x) => x.preset === name)!;
  const own = mo.presets.find((x) => x.preset === name)!;
  const dflt = half === 'own' ? { duration: `duration.${d.step}`, easing: `easing-role.${d.role}` }
    : { duration: `duration.${exitStepOf('step' in own.duration ? own.duration.step : d.step)}`, easing: 'easing-role.exit' };
  setPresetSlot(name, half, 'easing', s.easing === dflt.easing ? undefined : s.easing);
  if (!s.duration.startsWith('spring-duration.')) setPresetSlot(name, half, 'duration', s.duration === dflt.duration ? undefined : s.duration);
  setPresetSlot(name, half, 'delay', s.delay ?? undefined);
};

/** One pattern's timeline as the engine resolved it: each track, with the preset half it plays (its duration, easing,
 *  delay and reduced duration). An entering half is read without its exit half, so an exit's change is not its own. */
const timelineOf = (mo: Theme['motion'], p: MotionPattern): string => JSON.stringify(p.tracks.map((t) => {
  const exit = t.preset.endsWith('.exit');
  const pr = mo.presets.find((x) => x.preset === (exit ? t.preset.slice(0, -5) : t.preset));
  const { exit: x, ...own } = pr ?? { exit: undefined };
  return [t, exit ? x : own];
}));

/** The patterns the lever change `presetEverywhere(mo, from, to)` actually re-times (#4705, owner decision A), for the
 *  "everywhere" button's count. The engine resolves the brand without the edit and with it, and a pattern counts when
 *  its timeline differs, so an exit that follows its entrance (only its duration does, `exitStepOf`) counts only when
 *  the edit moves what it follows. The follow rule is the engine's, never restated here. The brand is put back as it
 *  was, byte for byte, and nothing is rebuilt. A brand the engine refuses either way counts where the preset plays
 *  (`patternsReachedBy`), the safe side. */
export const everywhereReach = (mo: Theme['motion'], from: string, to: string): string[] => {
  const b = brandState as BrandInput & Record<string, unknown>;
  const had = 'motionPersonality' in b, saved = structuredClone(b.motionPersonality);
  try {
    const before = brandTheme(structuredClone(b) as BrandInput).motion;
    presetEverywhere(mo, from, to);
    const after = brandTheme(structuredClone(b) as BrandInput).motion;
    const was = new Map((before.patterns ?? []).map((p) => [p.name, timelineOf(before, p)]));
    return (after.patterns ?? []).filter((p) => was.get(p.name) !== timelineOf(after, p)).map((p) => p.name);
  } catch {
    return patternsReachedBy(mo.patterns ?? [], from);
  } finally {
    if (had) b.motionPersonality = saved; else delete b.motionPersonality;
  }
};
