/**
 * The motion stage's track writes (#4571, the motion editor's PR 5; `docs/superpowers/motion-editor-proposal.md` §4.3).
 *
 * TWO SCOPES, and the caller always says which (Q-ME7 A, behind the "this element or everywhere" choice):
 *   - a TRACK OVERRIDE, one element of one pattern: `motionPersonality.patterns.<pattern>.<element.property>`, with its
 *     `preset` (`preset.<name>` or `preset.<name>.exit`), `distance` (a token path or px), `scale` or `reduced` kind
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
import { MOTION_PRESET_DEFAULTS, exitStepOf, slotPathsOf, type Theme } from '@prism3/engine';
import { brandState, setPath } from './store';
import { setPresetSlot } from './motion-input';

export type TrackField = 'preset' | 'distance' | 'scale' | 'reduced';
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
  for (const f of ['preset', 'distance', 'scale', 'reduced'] as const) setTrackField(pattern, track, f, undefined);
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
