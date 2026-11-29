/**
 * Compare's baseline (#4571, the motion editor's PR 4; proposal §3.4, owner decision Q-ME5 A): Prism3's default motion at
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
