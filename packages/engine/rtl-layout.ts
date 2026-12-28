/** Prism3 engine — the layout half of the right-to-left mirror (#5510): which way a box's row runs, what its start and end
 *  become, and what moves with it. `rtl-plan.ts` has the rules in words, and adds the glyphs.
 *
 *  PURE, and it reads NO ARTWORK. The plugin's panel mirrors a component to say what changes (`rtl-spec.ts`), and the panel
 *  carries most provider marks without their outlines (`drop-mark-outlines.mjs`), so nothing it runs may read one.
 */
import type { AnatomyPlan, FigmaNodePlan } from './anatomy-figma';
import type { ComponentDef, PartDef } from './component-schema';

/** What a mirrored node says that NO EXECUTOR READS. `cornerEdge` and `textAlignHorizontal` are read, so they are fields
 *  of the shared plan (`FigmaNodePlan`). */
export type RtlFields = {
  /** With `atNextStart`: the child sits at its next sibling's RIGHT edge, where that sibling's text starts. Only a focused
   *  member carries a caret, and no right-to-left set is built at focus (`RTL_STATES`), so both executors still place it at
   *  the left. */
  nextEdge?: 'MAX';
  /** The row was `SPACE_BETWEEN` with one child, which Figma packs at the left. It is `MAX` here; mirroring back restores it. */
  loneSpaceBetween?: true;
};
export type RtlNodePlan = Omit<FigmaNodePlan, 'children'> & RtlFields & { children: RtlNodePlan[] };
export type RtlPlan = Omit<AnatomyPlan, 'root'> & { root: RtlNodePlan };

const swapEdge = <T extends string | undefined>(v: T): T => (v === 'MIN' ? 'MAX' : v === 'MAX' ? 'MIN' : v) as T;

/** A record with the values of each `…Left…` and `…Right…` key swapped, in the same key order. */
const swapSides = <V>(r: Record<string, V>): Record<string, V> =>
  Object.fromEntries(Object.entries(r).map(([k, v]) => {
    const twin = k.replace(/Left|Right/, (s) => (s === 'Left' ? 'Right' : 'Left'));
    const both = r[twin];
    return both === undefined ? [twin, v] : [k, both];
  }));

/** Lifted out of the auto-layout flow, so it holds no place in the row. `atNextStart` is lifted too, and `reverseFlow`
 *  keeps it with the sibling it is placed at. */
export const outOfFlow = (n: RtlNodePlan): boolean => !!(n.pin || n.absoluteInset || n.absoluteCenter || n.cornerInset || n.footPin);

/** A row's in-flow children in reverse. A child out of the flow keeps its index, because its order is only what it is
 *  drawn over; an `atNextStart` child moves with the sibling after it. */
const reverseFlow = (children: RtlNodePlan[]): RtlNodePlan[] => {
  const slots: { flow: boolean; nodes: RtlNodePlan[] }[] = [];
  let held: RtlNodePlan[] = [];
  for (const c of children) {
    if (c.atNextStart) held.push(c);
    else if (outOfFlow(c) && !held.length) slots.push({ flow: false, nodes: [c] });
    else { held.push(c); if (!outOfFlow(c)) { slots.push({ flow: true, nodes: held }); held = []; } }
  }
  if (held.length) slots.push({ flow: false, nodes: held });
  const flow = slots.filter((s) => s.flow);
  return slots.flatMap((s) => (s.flow ? flow.pop()! : s).nodes);
};

/** One member's plan with its layout mirrored. `draw` gives what else a node changes, which is how a set flips its glyphs. */
export const mirrorLayout = (def: ComponentDef, plan: RtlPlan, draw?: (n: RtlNodePlan, part: PartDef | undefined) => Partial<RtlNodePlan>): RtlPlan => {
  const mirrored = (n: RtlNodePlan): RtlNodePlan => {
    const part = def.anatomy?.parts[n.name];
    const out: RtlNodePlan = { ...n, ...draw?.(n, part), children: n.children.map(mirrored) };
    // A text whose lines keep the end edge (#6432) keeps the other side.
    if (n.type === 'TEXT' && n.textAlignHorizontal) out.textAlignHorizontal = n.textAlignHorizontal === 'RIGHT' ? 'LEFT' : 'RIGHT';
    if (part?.mirror !== 'reverses') return out;

    out.bound = swapSides(n.bound);
    if (n.paddingPx) out.paddingPx = swapSides(n.paddingPx);
    if (n.layoutMode === 'VERTICAL') { if (n.counterAxisAlignItems) out.counterAxisAlignItems = swapEdge(n.counterAxisAlignItems); }
    else if (n.layoutMode === 'HORIZONTAL') {
      const flow = n.children.filter((c) => !outOfFlow(c) && !c.atNextStart);
      if (n.loneSpaceBetween) { out.primaryAxisAlignItems = 'SPACE_BETWEEN'; delete out.loneSpaceBetween; }
      else if (n.primaryAxisAlignItems === 'SPACE_BETWEEN' && flow.length === 1) { out.primaryAxisAlignItems = 'MAX'; out.loneSpaceBetween = true; }
      else if (n.primaryAxisAlignItems) out.primaryAxisAlignItems = swapEdge(n.primaryAxisAlignItems);
      out.children = reverseFlow(out.children);
    }
    // A child placed out of the flow is placed by this box, so it moves with it.
    for (const c of out.children) {
      if (c.pin) c.pin = { ...c.pin, edge: swapEdge(c.pin.edge) };
      if (c.cornerInset) { if (c.cornerEdge) delete c.cornerEdge; else c.cornerEdge = 'MIN'; }
      if (c.atNextStart) { if (c.nextEdge) delete c.nextEdge; else c.nextEdge = 'MAX'; }
    }
    return out;
  };
  return { ...plan, root: mirrored(plan.root) };
};
