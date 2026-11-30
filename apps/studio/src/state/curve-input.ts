/**
 * The Motion page's brand-curve writes (#4571, the motion editor's PR 6; owner decision Q-ME6 A): add, edit and remove
 * the brand's own easing curves, `motionPersonality.curves.<name>` (`[x1, y1, x2, y2]`, Q-MP3 D). Brand-wide only: a
 * curve has no per-mode form, so the page draws the editor read-only in any mode but Light and never calls these there.
 *
 * THE ENGINE'S GUARDRAILS, BEFORE THE WRITE. Every write asks the engine first (`motionRefusal`, the checks
 * `brandTheme` runs on motion), with the curve as it would be, and writes nothing when the engine refuses it. The
 * refusal comes back in the engine's own words: a name of lowercase letters, digits and hyphens that is not one of the
 * six, four finite numbers, x and y in [0, 1] (no overshoot), a curve on `enter` that decelerates and on `exit` that
 * accelerates, in Light and in every mode that re-points a role, and no curve removed while a role or a preset slot
 * still names it. None of those words is here, so the editor can never disagree with the engine.
 *
 * `undefined` removes a curve, and an emptied `curves` and `motionPersonality` are pruned (`setPath`), so a brand that
 * adds a curve and removes it is byte-identical to one never edited. A name the engine takes holds no dot, so the dot
 * split of `setPath` is safe once the engine has said yes.
 */
import { motionRefusal, type BrandInput } from '@prism3/engine';
import { brandState, setPath } from './store';

type Curves = Record<string, number[]>;
/** The brand's own curves, by name, as authored. */
export const brandCurves = (): Curves => ((brandState as BrandInput).motionPersonality?.curves ?? {}) as Curves;

/** The engine's refusal of the brand with curve `name` set to `b` (`undefined`: removed), or null when it takes it. */
export const curveRefusal = (name: string, b: readonly number[] | undefined): string | null => {
  const s = brandState as BrandInput;
  const curves: Curves = { ...brandCurves() };
  if (b === undefined) delete curves[name]; else curves[name] = [...b];
  return motionRefusal({ motionPersonality: { ...s.motionPersonality, curves } as BrandInput['motionPersonality'], modeLevers: s.modeLevers });
};

/** Set curve `name` to `b`, or remove it with `undefined`, when the engine takes it. Returns the engine's refusal, and
 *  then writes nothing. */
export const setCurve = (name: string, b: readonly number[] | undefined): string | null => {
  const no = curveRefusal(name, b);
  if (no === null) setPath(brandState, `motionPersonality.curves.${name}`, b === undefined ? undefined : [...b]);
  return no;
};
