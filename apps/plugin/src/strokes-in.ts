/**
 * "STROKES INCLUDED IN LAYOUT", SET BY HAND (#6921). The as-built record never held it: in the hashes it would move every built layer's, and any
 * new field on every record makes every set in every file due. So whose it is, is worked out.
 *
 *   · TODAY'S VALUE is never asked about: an update writes the same, so nothing is lost.
 *   · THE PLAN THE VARIANT WAS BUILT FROM is today's: Prism3 has drawn the setting as its plan says since `SINCE`, so another value is somebody's.
 *   · THE PLAN HAS MOVED, by a version or a brand's lever (Tag's pill has it on, and its underline off): the layer's other fields say what Prism3 drew
 *     (`drawnWith`), since the engine works the setting out from them. A value neither they nor today's plan give is somebody's. Where they
 *     can't say, nobody can, and it isn't claimed: every variant of a rebranded set would read as edited. The update writes it, and names the variant.
 *
 * RECORDED ONLY ON A LAYER AN UPDATE KEPT (`Baseline.strokesIn`), so no untouched variant's record moves: Prism3's value where a person's is still an
 * edit, which then differs from it whatever later plans say, and the value itself where they accepted the layer, or where it is an earlier drawing left
 * on a layer kept for something else.
 *
 * A VARIANT'S OWN BOX WITH NO STROKE SAYS NOTHING BEFORE `OWN_BOX`. Until then an update wrote the setting there only beside a stroke, so a Badge that
 * lost its border has it on still, and reads like one somebody turned on. It shows nothing with no stroke, and the update turns it off.
 *
 * Not asked of a grid, where Prism3 doesn't write it, a slot, where it doesn't always, or a nested instance, whose component holds it.
 */
import { nodesByPath, type Baseline, type SnapNode } from './member-baseline';
import type { AnatomyPlan } from '@prism3/engine/components';

type Part = AnatomyPlan['root'];
/** The `EXECUTOR_REVISION` that first counted a border in the layout (#4599). */
const SINCE = 76;
/** The one that first wrote it on a variant's own box with no stroke (#6921). It moves with that PR's number, should another take this one. */
const OWN_BOX = 133;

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

/** The boxes whose setting is somebody's (`theirs`), and the ones whose value isn't today's where nobody can say whose it is (`unsure`), which an
 *  update writes and names (owner decision A on #7022). `stamp` is the variant's, `built` the stamp today's plan gives it, and `snap` the variant. */
export const strokesRead = (stored: Baseline, now: Baseline, stamp: string, built: string, snap: SnapNode, partAt: (p: string) => Part | undefined): { theirs: string[]; unsure: string[] } => {
  const theirs: string[] = [], unsure: string[] = [], [, plan, rev] = stamp.split('|'), since = Number(rev) >= SINCE;
  if (!plan || plan === 'adopted') return { theirs, unsure };
  let layers: Map<string, SnapNode> | undefined;
  for (const [p, v] of Object.entries(now.strokesIn ?? {})) {
    // One accepted before the record held this was kept from every update since, so what it shows is no newer than that.
    if (stored.nodes[p] === undefined || stored.strokesIn?.[p] !== undefined || stored.accepted?.includes(p)) { if (stored.strokesIn?.[p] !== undefined && stored.strokesIn[p] !== v) theirs.push(p); continue; }
    const at = partAt(p);
    if (at?.type !== 'FRAME' || !at.layoutMode || at.layoutMode === 'GRID' || v === (at.strokeInLayout === true ? '1' : '0')) continue;
    layers ??= nodesByPath(snap);
    const n = layers.get(p)!;
    if (p === '.' && v === '1' && Number(rev) < OWN_BOX && !(n.strokes as unknown[] | undefined)?.length) continue;
    if (since && plan === built.split('|')[1]) { theirs.push(p); continue; }
    if (!since && v === '0') continue;   // off on every box then
    const drew = drawnWith(n);
    if (drew === null) unsure.push(p); else if (drew !== v) theirs.push(p);
  }
  return { theirs, unsure };
};
export const strokesByHand = (...a: Parameters<typeof strokesRead>): string[] => strokesRead(...a).theirs;

/** For the record of a variant an update has just finished: which of the layers it kept hold a person's setting, and what to record of each kept one
 *  whose value isn't today's plan's. `stamp` is the one it had before. */
export const strokesKept = (prior: Baseline | null, now: Baseline, entry: { keep: ReadonlySet<string>; accept?: boolean }, stamp: string, built: string, snap: SnapNode, partAt?: (p: string) => Part | undefined): { theirs: Set<string>; record: Record<string, string> } => {
  const theirs = new Set(prior && partAt ? strokesByHand(prior, now, stamp, built, snap, partAt).filter((p) => entry.keep.has(p)) : []);
  const record = Object.fromEntries(Object.entries(now.strokesIn ?? {}).flatMap(([p, v]) => {
    const today = partAt?.(p)?.strokeInLayout === true ? '1' : '0';
    // On a layer once accepted, today's value too: with nothing recorded there, `strokesByHand` couldn't tell a later change.
    const accepted = entry.accept || prior?.accepted?.includes(p);
    return !entry.keep.has(p) || (v === today && !accepted) || !partAt?.(p) ? [] : [[p, theirs.has(p) && !entry.accept ? today : v]];
  }));
  return { theirs, record };
};
