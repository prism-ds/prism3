/**
 * Compare's two baselines (#5484, Q-MO5 A, which replaces Q-ME5 A).
 *
 * BEFORE (`motionBeforeInput`), the first choice: the brand with its motion as it was when Motion opened, so a change of
 * tempo, the commonest change, shows. Every other lever is the brand's as it is now, so the two sides differ in their
 * motion alone.
 *
 * PRISM3'S DEFAULT (`motionDefaultInput`, #4571 PR 4), the second: Prism3's default motion at
 * this brand's tempo. The brand input with every motion lever dropped except tempo, so the stage's "Default" side
 * shows what the editor changed beyond tempo.
 *
 * WHAT IS KEPT: `motionPersonality.tempo`, and each mode's own `modeLevers.<mode>.tempo` (a mode's tempo is still the
 * brand's tempo). WHAT IS DROPPED: the easing roles, the brand's curves, the presets, the track overrides, the
 * brand-only group, and each mode's `easings`. Everything else is the brand's, untouched: `buildMotion` reads only
 * `motionPersonality` and no color rule reads motion (the motion-isolation gate, PR 1), so the two sides differ in their
 * motion alone.
 *
 * Pure: it returns a new input and never changes the one it is given. It is view state's source, never written back.
 */
import type { BrandInput } from '@prism3/engine';

export const motionDefaultInput = (input: BrandInput): BrandInput => {
  const out = { ...input } as BrandInput;
  const tempo = input.motionPersonality?.tempo;
  if (tempo) out.motionPersonality = { tempo };
  else delete out.motionPersonality;
  if (input.modeLevers) {
    out.modeLevers = Object.fromEntries(Object.entries(input.modeLevers).map(([m, lev]) => {
      if (!lev || typeof lev !== 'object' || !('easings' in lev)) return [m, lev];
      const { easings: _dropped, ...rest } = lev as Record<string, unknown>;
      return [m, rest];
    })) as BrandInput['modeLevers'];
  }
  return out;
};

/** A mode's two motion levers, `modeLevers.<mode>`. */
const MODE_MOTION = ['tempo', 'easings'] as const;

/** `now` with the motion `opened` had: `motionPersonality`, and each mode's tempo and easings. A mode `now` doesn't hold
 *  levers for takes only those. */
export const motionBeforeInput = (now: BrandInput, opened: BrandInput): BrandInput => {
  const out = { ...now } as BrandInput;
  if (opened.motionPersonality) out.motionPersonality = opened.motionPersonality; else delete out.motionPersonality;
  type Levers = Record<string, Record<string, unknown> | undefined>;
  const was = (opened.modeLevers ?? {}) as Levers, is = (now.modeLevers ?? {}) as Levers;
  const levers: Levers = {};
  for (const m of new Set([...Object.keys(is), ...Object.keys(was)])) {
    const lev: Record<string, unknown> = { ...is[m] };
    for (const k of MODE_MOTION) { if (was[m]?.[k] === undefined) delete lev[k]; else lev[k] = was[m]![k]; }
    if (Object.keys(lev).length) levers[m] = lev;
  }
  if (Object.keys(levers).length) out.modeLevers = levers as BrandInput['modeLevers']; else delete out.modeLevers;
  return out;
};
