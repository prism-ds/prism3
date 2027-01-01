/**
 * THE ICON COLORS PRISM3 USED TO SET INSIDE A PART (#6900), as the rename ledger keeps the names it used to use.
 *
 * A record from before `Baseline.held` can't say whether an icon's color is what Prism3 wrote or a person's. Where the color isn't the
 * plan's now, it may be the plan's from then. Each row is one such color, on the variants that had it (`where`, by today's names; none
 * for all of them), so that same color on any other variant is still somebody's.
 *
 * READ FROM GIT, NOT FROM MEMORY: every plan at each of the 405 commits that touched the definitions or the projector since the record's
 * format (`v` 3, `1c0f445a8`, 2026-10-09) to 2026-12-29, laid against today's by variant, through the rename ledger. Neither a mark's literal
 * color nor the words' ink inside a part changed in that time.
 *
 * A record written since holds the color itself, so a later change of a color needs a row only for a file not updated since before #6900.
 */
import { coordKey, coordPairs } from '@prism3/engine';
import { planComponentName, type AnatomyPlan } from '@prism3/engine/components';

type Row = { def: string; parts: readonly string[]; where?: Readonly<Record<string, string>>; was: string };
export const FORMER_INKS: readonly Row[] = [
  { def: '_breadcrumb-separator', parts: ['chevronGlyph', 'slashGlyph'], was: 'color/icon/secondary' },
  { def: 'breadcrumbs', parts: ['backGlyph'], was: 'color/icon/link/default' },
  { def: 'link', parts: ['trailingVisual'], where: { state: 'rest', surface: 'default', tone: 'interactive' }, was: 'color/icon/link/default' },
  { def: 'link', parts: ['trailingVisual'], where: { state: 'rest', surface: 'inverse', tone: 'interactive' }, was: 'color/inverse/icon/link/default' },
  { def: 'menu-item', parts: ['checkGlyph', 'leadingVisual'], where: { state: 'focus-visible', intent: 'destructive' }, was: 'color/interactive/destructive/icon/rest' },
  { def: 'segmented-control-segment', parts: ['leadingVisual'], where: { state: 'disabled', selection: 'selected' }, was: 'color/disabled/icon' },
  { def: 'step-item', parts: ['checkGlyph'], where: { status: 'complete' }, was: 'color/interactive/primary/on-fill' },
];

/** The colors Prism3 once set on `part` of this variant's plan. */
export const formerInks = (plan: AnatomyPlan, part: string): string[] => {
  const mine = FORMER_INKS.filter((r) => r.def === plan.component && r.parts.includes(part));
  if (!mine.length) return [];
  const at = new Map(coordPairs(coordKey(planComponentName(plan)) ?? ''));
  return mine.filter((r) => Object.entries(r.where ?? {}).every(([a, v]) => at.get(a) === v)).map((r) => r.was);
};

/**
 * THE COLORS A SETTING SETS INSIDE A PART, AND ANOTHER SETTING DOESN'T (#3038). Banner in Bold colors its nested title, link and
 * close button; in the other two styles each keeps its own color, so the plan writes nothing there. A color set on a nested layer
 * stays until something is written over it, so a set that leaves Bold would keep a white title on a light tint. The update gives
 * each its component's own color back, where it holds one of these and nobody changed it. The action isn't here: every style colors it.
 */
const STATUS = ['info', 'success', 'warning', 'danger'];
const SETTING_INKS: readonly { def: string; parts: readonly string[]; inks: readonly string[] }[] = [
  { def: 'banner', parts: ['title', 'link'], inks: STATUS.map((t) => `color/text/on-${t}`) },
  { def: 'banner', parts: ['close'], inks: STATUS.map((t) => `color/icon/on-${t}`) },
];
export const settingInks = (def: string, part: string): readonly string[] => SETTING_INKS.find((r) => r.def === def && r.parts.includes(part))?.inks ?? [];
