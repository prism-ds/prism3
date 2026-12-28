/**
 * WHAT A PERSON SEES MOVE, RIGHT TO LEFT (#5510): each variant's parts placed across, left to right and mirrored, by a small
 * layout of its own, for `test-component-sheet-rtl.ts` to hold the sheet's rows to. It reads the plans and `mirrorPlan`, and
 * nothing of `rtl-spec.ts`: that file decides from the settings what shows, and this works out where things land.
 *
 * Sizes are made up, one for each name, so two parts can't match by luck. Only the left-to-right axis is laid out.
 */
import { figmaAnatomySet, type ComponentDef, type RtlMove, type RtlNodePlan } from '@prism3/engine/components';
import { mirrorPlan } from '../../packages/engine/rtl-plan';

type Rect = { x: number; w: number };
/** `nest`: a component of its own, opened up. */
type Placed = { node: RtlNodePlan & { nest?: true }; at: Rect; inner: Rect; kids: Placed[] };
const size = (s: string): number => 24 + [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7) % 60;
const token = (v: unknown): number => (typeof v === 'number' ? v : v === undefined || /\/(0|none)$/.test(String(v)) ? 0 : 4 + size(String(v)) % 13);
const lifted = (n: RtlNodePlan): boolean => !!(n.absoluteInset || n.absoluteCenter || n.footPin || n.atNextStart);
const flow = (n: RtlNodePlan): RtlNodePlan[] => n.children.filter((c) => !lifted(c) && !c.cornerInset && !c.pin);
const pad = (n: RtlNodePlan, side: 'Left' | 'Right'): number => token((n.paddingPx as Record<string, number> | undefined)?.[`padding${side}`] ?? n.bound[`padding${side}`]);
type Plan = ReturnType<typeof figmaAnatomySet>[number];
export type Variant = { coord: Record<string, string>; ltr: Placed; rtl: Placed };

export const visible = (defs: readonly ComponentDef[]) => {
  const plans = new Map(defs.map((d) => [d.id, figmaAnatomySet(d)]));
  const coordOf = (p: Plan): Record<string, string> => ({ ...(p.coord as Record<string, string>), ...(p.size === undefined ? {} : { size: p.size }), ...Object.fromEntries(p.slotAxes.map((s) => [s, String((p.slots as Record<string, boolean>)[s])])) });
  /** The components another one stretches, read off the plans. */
  const wider = new Set<string>();
  const seek = (n: RtlNodePlan): void => { for (const c of n.children) { if (c.nestTarget && ((n.layoutMode === 'VERTICAL' && c.layoutAlign === 'STRETCH') || (n.layoutMode === 'HORIZONTAL' && c.layoutGrow))) wider.add(c.nestTarget); seek(c); } };
  for (const all of plans.values()) for (const p of all) seek(p.root as RtlNodePlan);
  /** A nested component as its own layers, mirrored with its own definition. */
  const opened = (n: RtlNodePlan, rtl: boolean, deep = 0): Placed['node'] => {
    const all = n.nestTarget && deep < 4 ? plans.get(n.nestTarget) : undefined, p = all?.find((x) => Object.entries(n.nestVariant ?? {}).every(([a, v]) => coordOf(x)[a] === v));
    const from = p ? (rtl ? mirrorPlan(defs.find((d) => d.id === n.nestTarget)!, p as never).root : (p.root as RtlNodePlan)) : null;
    const { nestTarget: _, ...own } = n;
    const as: Placed['node'] = from ? { ...from, name: n.name, nest: true, ...(own.layoutAlign ? { layoutAlign: own.layoutAlign } : {}), ...(own.layoutGrow ? { layoutGrow: own.layoutGrow } : {}) } : n;
    return { ...as, ...(as.type === 'TEXT' && rtl ? { textAlignHorizontal: as.textAlignHorizontal ?? 'RIGHT' } : {}), children: as.children.map((c) => opened(c, rtl, deep + (from ? 1 : 0))) };
  };
  const natural = (n: RtlNodePlan): number => {
    if (n.type === 'TEXT') return size(n.name) + 20;
    if (n.type !== 'FRAME' && !n.layoutMode) return token(n.bound.width) || 20;
    const kids = flow(n), pads = pad(n, 'Left') + pad(n, 'Right'), gaps = token(n.bound.itemSpacing ?? (n.paddingPx as Record<string, number> | undefined)?.itemSpacing) * Math.max(0, kids.length - 1);
    const hug = pads + (n.layoutMode === 'HORIZONTAL' ? kids.reduce((s, c) => s + natural(c), 0) + gaps : Math.max(0, ...kids.map(natural)));
    const fixed = (n.layoutMode === 'HORIZONTAL' ? n.primaryAxisSizingMode : n.counterAxisSizingMode) === 'FIXED';
    return n.bound.width ? hug + (fixed ? 40 + token(n.bound.width) : 0) : fixed || n.placementWidth ? hug + 80 : hug;
  };
  const place = (n: RtlNodePlan, at: Rect): Placed => {
    const inner = { x: at.x + pad(n, 'Left'), w: at.w - pad(n, 'Left') - pad(n, 'Right') }, kids = flow(n), gap = token(n.bound.itemSpacing ?? (n.paddingPx as Record<string, number> | undefined)?.itemSpacing);
    const placed: Placed[] = [];
    if (n.layoutMode === 'HORIZONTAL') {
      const growing = kids.filter((c) => c.layoutGrow).length, spare = inner.w - kids.reduce((s, c) => s + natural(c), 0) - gap * Math.max(0, kids.length - 1);
      const spread = n.primaryAxisAlignItems === 'SPACE_BETWEEN' && kids.length > 1 && !growing ? spare / (kids.length - 1) : 0;
      // Children that share a row equally are one width, as Figma makes them.
      const equal = growing === kids.length && growing ? (inner.w - gap * (growing - 1)) / growing : 0;
      let x = inner.x + (growing || spread ? 0 : n.primaryAxisAlignItems === 'MAX' ? spare : n.primaryAxisAlignItems === 'CENTER' ? spare / 2 : 0);
      for (const c of kids) { const w = equal || natural(c) + (c.layoutGrow ? spare / growing : 0); placed.push(place(c, { x, w })); x += w + gap + spread; }
    } else for (const c of kids) {
      const w = c.layoutAlign === 'STRETCH' && n.layoutMode ? inner.w : natural(c), left = inner.w - w;
      placed.push(place(c, { x: inner.x + (n.counterAxisAlignItems === 'MAX' ? left : n.counterAxisAlignItems === 'CENTER' || !n.layoutMode ? left / 2 : 0), w }));
    }
    for (const c of n.children.filter((k) => k.cornerInset || k.pin)) { const w = natural(c), start = c.cornerEdge === 'MIN' || c.pin?.edge === 'MIN'; placed.push(place(c, { x: start ? at.x : at.x + at.w - w, w })); }
    return { node: n, at, inner, kids: placed };
  };
  /** Every variant of one component, placed both ways. One another component stretches is given room, as it has there. */
  const variants = (def: ComponentDef): Variant[] => plans.get(def.id)!.map((p) => {
    const both = [p.root as RtlNodePlan, mirrorPlan(def, p as never).root].map((r, i) => { const n = opened(r, i === 1); return place(n, { x: 0, w: natural(n) + (wider.has(def.id) ? 90 : 0) }); });
    return { coord: coordOf(p), ltr: both[0]!, rtl: both[1]! };
  });
  return { variants };
};

const find = (p: Placed, path: string): Placed | undefined => path.split('/').filter(Boolean).reduce<Placed | undefined>((at, name) => at?.kids.find((k) => k.node.name === name), p);
const named = (p: Placed, name: string): Placed | undefined => { for (const k of p.kids) { const x = k.node.name === name ? k : k.node.nest ? undefined : named(k, name); if (x) return x; } return undefined; };
/** What shows in a part: its words where they sit, and each glyph, icon and slot. */
const ink = (p: Placed): { as: string; at: Rect }[] => {
  const n = p.node, paint = JSON.stringify([n.type, n.paints, n.bound.height]);
  if (n.type === 'TEXT') { const w = Math.min(size(n.name) + 20, p.at.w * 0.6), end = n.textAlignHorizontal === 'RIGHT'; return [{ as: n.name, at: { x: p.at.w > size(n.name) + 21 || n.textAutoResize === 'HEIGHT' || n.textAlignHorizontal === 'LEFT' || end ? (end ? p.at.x + p.at.w - w : p.at.x) : p.at.x, w } }]; }
  return p.kids.length ? p.kids.flatMap(ink) : [{ as: n.type === 'FRAME' || n.type === 'GLYPH' ? paint : n.name, at: p.at }];
};
/** What shows in a part and where, measured from the part's own left edge. */
const picture = (p: Placed): string => ink(p).map((i) => `${i.as}@${(i.at.x - p.at.x).toFixed(1)}+${i.at.w.toFixed(1)}`).sort().join(' ');
/** The empty room at each side of some of what a part holds. */
const room = (p: Placed, held = ink(p)): { l: number; r: number } => { const all = held.map((i) => i.at); return { l: Math.min(...all.map((a) => a.x)) - p.inner.x, r: p.inner.x + p.inner.w - Math.max(...all.map((a) => a.x + a.w)) }; };
/** What to ask a side of: a row's parts as one, a column's that don't fill it one at a time, and a nested component's words. */
const asked = (p: Placed): ReturnType<typeof room>[] => {
  const texts = (q: Placed): Placed[] => (q.node.type === 'TEXT' ? [q] : q.kids.flatMap(texts));
  return p.node.nest && texts(p).length ? texts(p).map((t) => room(p, ink(t))) : p.node.layoutMode === 'VERTICAL' && !p.node.nest ? p.kids.filter((k) => k.at.w < p.inner.w - 0.01).map((k) => room(p, ink(k))) : [room(p)];
};

/** Whether a row is what a person sees in one variant. Null where that variant hasn't got what the row is about. */
export const shows = (v: Variant, m: RtlMove): boolean | null => {
  const l = find(v.ltr, m.part), r = find(v.rtl, m.part);
  if (!l || !r) return null;
  if (m.how === 'order') {
    const here = m.ltr.filter((n) => named(l, n));
    if (here.length < 2) return null;
    const run = (p: Placed, names: string[]): boolean => names.map((n) => named(p, n)!.at.x).every((x, i, all) => !i || x > all[i - 1]!);
    return run(l, here) && run(r, m.rtl.filter((n) => here.includes(n))) && picture(l) !== picture(r);
  }
  if (m.how === 'corner') return l.at.x > r.at.x + 1;
  if (m.how === 'swap') {
    const key = { padding: 'paddingLeft', corners: 'topLeftRadius', stroke: 'strokeLeftWeight' }[m.what], twin = key.replace('Left', 'Right');
    const of = (n: RtlNodePlan, k: string): unknown => (n.paddingPx as Record<string, unknown> | undefined)?.[k] ?? n.bound[k];
    return of(l.node, key) !== of(l.node, twin) && of(l.node, key) === of(r.node, twin) && of(l.node, twin) === of(r.node, key);
  }
  const a = asked(l), b = asked(r), start = m.ltr === 'left', holds = (x: { l: number; r: number }, left: boolean): boolean => (left ? x.l < x.r - 0.01 : x.r < x.l - 0.01);
  return a.some((x) => holds(x, start)) && b.some((x) => holds(x, !start)) && picture(l) !== picture(r);
};
/** Whether anything in a variant is somewhere else right to left. */
export const moved = (v: Variant): boolean => picture(v.ltr) !== picture(v.rtl);
/** Whether a variant has every part named. */
export const holds = (v: Variant, names: string[]): boolean => names.every((n) => named(v.ltr, n));
