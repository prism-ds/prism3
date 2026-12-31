/**
 * "STROKES INCLUDED IN LAYOUT", SET BY HAND (#6921). The as-built record never held it: in the hashes it would move every built layer's, and any
 * new field on every record makes every set in every file due. So whose it is, is worked out.
 *
 *   · TODAY'S VALUE is never asked about: an update writes the same, so nothing is lost.
 *   · THE PLAN THE VARIANT WAS BUILT FROM is today's: Prism3 has drawn the setting as its plan says since `SINCE`, so another value is somebody's.
 *   · THE PLAN HAS MOVED, by a version or a brand's lever (Tag's pill has it on, and its underline off): the layer's other fields say what Prism3 drew
 *     (`drawnWith`), since the engine works the setting out from them. A value neither they nor today's plan give is somebody's. Where they
 *     can't say, nobody can, and it isn't claimed: every variant of a rebranded set would read as edited.
 *
 * ONE THING IS RECORDED: a value somebody accepted as baseline (`Baseline.strokesIn`), which is then as built.
 *
 * Not asked of a grid, where Prism3 doesn't write it, a slot, where it doesn't always, or a nested instance, whose component holds it.
 */
import { nodesByPath, type Baseline, type SnapNode } from './member-baseline';
import type { AnatomyPlan } from '@prism3/engine/components';

type Part = AnatomyPlan['root'];
/** The `EXECUTOR_REVISION` that first counted a border in the layout (#4599). */
const SINCE = 76;

/** The plan's part at a path of the file, `layers` the ledger's renames. #6968: a part the plan has since put in another box is still the plan's, so
 *  where nothing is planned at its path, the one part of its name is asked. Two of a name can't say which. */
export const partsOf = (plan: AnatomyPlan, layers: ReadonlyMap<string, string> = new Map()): ((p: string) => Part | undefined) => {
  let planned: Map<string, Part> | undefined;
  return (p) => {
    planned ??= nodesByPath(plan.root as unknown as SnapNode) as unknown as Map<string, Part>;
    const names = p.split('/').map((x) => layers.get(x) ?? x), same = planned.get(names.join('/'));
    if (same) return same;
    const moved = [...planned.values()].filter((n) => n.name === names[names.length - 1]);
    return moved.length === 1 ? moved[0] : undefined;
  };
};

const SIDES = ['Top', 'Right', 'Bottom', 'Left'];
/** The setting the engine gives a box that looks like this one (#4599, `anatomy-figma.ts`): on for a border of one weight, off with none, and off
 *  where the weight is reserved in the padding as a plain number. `null` for sides that differ, which an underline has both ways. */
export const drawnWith = (n: SnapNode): string | null => {
  if (!Array.isArray(n.strokes) || !n.strokes.length) return '0';
  const bound = (n.boundVariables ?? {}) as Record<string, unknown>, sides = SIDES.map((s) => n[`stroke${s}Weight`]);
  if (typeof n.strokeWeight !== 'number' || sides.some((w) => w !== undefined && w !== sides[0]) || new Set(SIDES.map((s) => (bound[`stroke${s}Weight`] as { id?: string } | undefined)?.id)).size > 1) return null;
  return SIDES.some((s) => Number(n[`padding${s}`]) > 0 && !bound[`padding${s}`]) ? '0' : '1';
};

/** The boxes whose setting is somebody's. `stamp` is the variant's, `built` the stamp today's plan gives it, and `snap` the variant. */
export const strokesByHand = (stored: Baseline, now: Baseline, stamp: string, built: string, snap: SnapNode, partAt: (p: string) => Part | undefined): string[] => {
  const [, plan, rev] = stamp.split('|'), since = Number(rev) >= SINCE;
  if (!plan || plan === 'adopted') return [];
  let layers: Map<string, SnapNode> | undefined;
  return Object.entries(now.strokesIn ?? {}).flatMap(([p, v]) => {
    if (stored.nodes[p] === undefined || stored.strokesIn?.[p] === v) return [];
    const at = partAt(p);
    if (at?.type !== 'FRAME' || !at.layoutMode || at.layoutMode === 'GRID' || v === (at.strokeInLayout === true ? '1' : '0')) return [];
    if (since && plan === built.split('|')[1]) return [p];
    if (!since && v === '0') return [];   // off on every box then
    layers ??= nodesByPath(snap);
    const drew = drawnWith(layers.get(p)!);
    return drew === null || drew === v ? [] : [p];
  });
};
