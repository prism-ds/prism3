/**
 * What a motion scene is drawn with (#5484): the brand's paints in the previewed mode, its shadows, and how far a distance token
 * reaches. Both panes draw scenes, the stage on the preview and the tiles on the settings, so both take it from here and a
 * tile can never show other tokens than the stage.
 */
import { buildTree, pxOf, subNode, type Theme } from '@prism3/engine';
import { currentMode, rp, theme } from '../state/store';
import { resolvedModes } from '../state/verdict';
import { modeLabel } from '../shell/preview';
import { must } from '../must';
import { oppositeOf, sgContext, type SgCtx, type SgRole } from './sections/kit';
import type { ShadowOf, StageSide } from './sections/index';

/** A distance token's px (`distance.nudge`, `space.<step>`), read from the brand's tree once per theme. Drawing only:
 *  where an element travels, never when. */
const treeOf = new WeakMap<Theme, unknown>();
/** One theme's motion, as a side of the stage draws it. */
export const sideOf = (t: Theme): StageSide => ({
  mo: t.motion,
  distancePx: (token) => {
    let tree = treeOf.get(t);
    if (!tree) { tree = buildTree(t).tree; treeOf.set(t, tree); }
    const n = subNode(tree, `${t.root}.motion.${token}`) ?? subNode(tree, `${t.root}.${token}`);
    return n ? pxOf(tree, n) : 0;
  },
});

export const motionContext = (): { c: SgCtx; cur: string; shadow: ShadowOf } => {
  const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(resolvedModes(theme).map((x) => [x.mode as string, x.roles as Record<string, SgRole | undefined>]));
  const cur: string = rolesByMode.has(currentMode) ? currentMode : must(rp.modes[0], 'the first mode');
  const c = sgContext({
    rolesByMode, cur, opp: oppositeOf(cur, rp.modes, (m) => rolesByMode.has(m)), namespace: theme.namespace, modeLabel, badges: false,
    paletteHex: (p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null,
  });
  return { c, cur, shadow: (token) => rp.shadows[token]?.[cur] ?? 'none' };
};
