/**
 * WHAT A PERSON SEES MOVE, RIGHT TO LEFT (#5510): each variant's parts placed across, left to right and mirrored, by a small
 * layout of its own, for `test-component-sheet-rtl.ts` to hold the sheet's rows to. It reads the plans and `mirrorPlan`, and
 * nothing of `rtl-spec.ts`: that file decides from the settings what shows, and this works out where things land.
 *
 * Sizes are made up, one for each name, so two parts can't match by luck. Only the left-to-right axis is laid out.
 */
import { figmaAnatomySet, type ComponentDef, type RtlMove, type RtlNodePlan } from '@prism3/engine/components';
import { mirrorPlan } from '@prism3/engine/harness';

type Rect = { x: number; w: number };
/** `nest`: a component of its own, opened up. `says`: a text that states its side, so it wraps when it's long. */
type Placed = { node: RtlNodePlan & { nest?: true; says?: true }; at: Rect; inner: Rect; kids: Placed[]; /** Wider here than it is by itself. */ roomy: boolean };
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
    const as: Placed['node'] = from ? { ...from, name: n.name, nest: true, ...Object.fromEntries((['absoluteInset', 'absoluteCenter', 'footPin', 'atNextStart', 'cornerInset', 'cornerEdge', 'pin'] as const).flatMap((k) => (own[k] === undefined ? [] : [[k, own[k]]]))), ...(own.layoutAlign ? { layoutAlign: own.layoutAlign } : {}), ...(own.layoutGrow ? { layoutGrow: own.layoutGrow } : {}) } : n;
    return { ...as, ...(as.type === 'TEXT' && rtl ? { textAlignHorizontal: as.textAlignHorizontal ?? 'RIGHT' } : {}), ...(as.type === 'TEXT' && as.textAlignHorizontal ? { says: true as const } : {}), children: as.children.map((c) => opened(c, rtl, deep + (from ? 1 : 0))) };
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
    return { node: n, at, inner, kids: placed, roomy: at.w > natural(n) + 0.01 };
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
  if (n.type === 'TEXT') {
    // Words in a box wider than they need, and words that wrap, keep to a side of it. Any others fill it.
    const loose = p.at.w > size(n.name) + 21 || n.textAutoResize === 'HEIGHT' || !!p.node.says, w = loose ? Math.min(size(n.name) + 20, p.at.w * 0.6) : p.at.w;
    return [{ as: n.name, at: { x: n.textAlignHorizontal === 'RIGHT' ? p.at.x + p.at.w - w : p.at.x, w } }];
  }
  // Two components drawn alike are still two: a Slider's handles each have a value.
  if (p.kids.length) return p.kids.flatMap(ink).map((i) => (p.node.nest ? { ...i, as: `${n.name}/${i.as}` } : i));
  return [{ as: !p.node.nest && (n.type === 'FRAME' || n.type === 'GLYPH') ? paint : n.name, at: p.at }];
};
/** What shows in a part and where, measured from the part's own left edge. */
const picture = (p: Placed): string => ink(p).map((i) => `${i.as}@${(i.at.x - p.at.x).toFixed(1)}+${i.at.w.toFixed(1)}`).sort().join(' ');
const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.01;
/**
 * The side a part's content starts at: it touches that edge and leaves room at the other. A column is asked of each part that
 * doesn't fill it. A nested component is asked only where it has more room than it takes by itself, or fills this one at a width it sets, and then of whatever fills it, down to its words.
 */
const sidesOf = (p: Placed): ('left' | 'right')[] => {
  const of = (rects: Rect[], within: Rect): ('left' | 'right')[] => {
    const l = Math.min(...rects.map((r) => r.x)) - within.x, r = within.x + within.w - Math.max(...rects.map((x) => x.x + x.w));
    return near(l, 0) && r > 0.01 ? ['left'] : near(r, 0) && l > 0.01 ? ['right'] : [];
  };
  if (p.node.type === 'TEXT') return of([ink(p)[0]!.at], p.at);
  const kids = p.kids.filter((k) => !k.node.cornerInset && !k.node.pin);
  if (!kids.length || (p.node.nest && !p.roomy && !((p.node.layoutAlign === 'STRETCH' || p.node.layoutGrow) && p.node.primaryAxisSizingMode === 'FIXED'))) return [];
  const down = (q: Placed): ('left' | 'right')[] => {
    const inside = q.kids.filter((k) => !k.node.cornerInset && !k.node.pin);
    if (q.node.type === 'TEXT') return of([ink(q)[0]!.at], q.at);
    if (!inside.length) return [];
    const whole = of(inside.map((k) => k.at), q.inner), full = inside.find((k) => near(k.at.w, q.inner.w));
    if (whole.length) return whole;
    if (full) return down(full);
    // Its parts reach both edges. One beside the part that takes up the room sits at a side; with one at each, that part's words say.
    const grown = inside.filter((k) => k.node.layoutGrow), g = grown[0];
    if (!g || grown.length > 1) return [];
    const before = g.at.x > q.inner.x + 0.01, after = g.at.x + g.at.w < q.inner.x + q.inner.w - 0.01;
    return before && after ? down(g) : before ? ['left'] : ['right'];
  };
  if (p.node.nest) return down(p);
  return p.node.layoutMode === 'VERTICAL' ? [...new Set(kids.filter((k) => k.at.w < p.inner.w - 0.01).flatMap((k) => of([k.at], p.inner)))] : of(kids.map((k) => k.at), p.inner);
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
  if (m.how === 'corner') return !!(l.node.cornerInset || l.node.pin) && l.at.x > r.at.x + 1;
  if (m.how === 'swap') {
    const key = { padding: 'paddingLeft', corners: 'topLeftRadius', stroke: 'strokeLeftWeight' }[m.what], twin = key.replace('Left', 'Right');
    const of = (n: RtlNodePlan, k: string): unknown => (n.paddingPx as Record<string, unknown> | undefined)?.[k] ?? n.bound[k];
    return of(l.node, key) !== of(l.node, twin) && of(l.node, key) === of(r.node, twin) && of(l.node, twin) === of(r.node, key);
  }
  return sidesOf(l).includes(m.ltr) && sidesOf(r).includes(m.ltr === 'left' ? 'right' : 'left');
};
/**
 * What moves in one variant and no row says so. Each part is asked about by itself, and for each kind of change by itself: a side it
 * starts or ends at, a corner, each pair of values that swaps, and the order of the parts in it. A row of another kind on the
 * same part is no answer. `rows` are the ones true of the variant. What a nested component does inside itself is its own
 * sheet's; which side it starts at in the room it has here is this one's.
 */
export const unsaid = (v: Variant, rows: readonly RtlMove[]): string[] => {
  const out: string[] = [];
  const said = (m: RtlMove): boolean => rows.some((r) => r.part === m.part && r.how === m.how && (m.how === 'order' || m.how === 'corner' || (r as { ltr?: unknown }).ltr === (m as { ltr?: unknown }).ltr) && (m.how !== 'swap' || (r as { what?: unknown }).what === m.what));
  const look = (p: Placed): string => (p.node.children.length || p.node.nest || (p.node.type !== 'FRAME' && p.node.type !== 'GLYPH') ? p.node.name : JSON.stringify([p.node.type, p.node.paints]));
  const walk = (p: Placed, part: string): void => {
    const asks: RtlMove[] = [{ part, how: 'side', ltr: 'left' }, { part, how: 'side', ltr: 'right' }, { part, how: 'corner', ltr: 'right' },
      ...(['padding', 'corners', 'stroke'] as const).map((what) => ({ part, how: 'swap' as const, what }))];
    for (const m of asks) if (shows(v, m) && !said(m)) out.push(`${part || '.'} ${m.how}`);
    if (p.node.nest && part) return;
    // The parts in it, across: read in one row with the parts of the box it's in, where that is how the row lists them.
    const across = (q: Placed): Placed[] => q.kids.filter((k) => !k.node.cornerInset && !k.node.pin).sort((x, y) => x.at.x - y.at.x), l = across(p), r = across(find(v.rtl, part)!);
    if (p.node.layoutMode === 'HORIZONTAL' && l.map(look).join() !== r.map(look).join()) {
      const names = l.map((k) => k.node.name), first = (n: string, q: Placed): string[] => { const k = q.kids.find((x) => x.node.name === n)!; return [n, ...k.kids.map((x) => x.node.name)]; };
      if (!rows.some((m) => m.how === 'order' && (m.part === '' || part === m.part || part.startsWith(`${m.part}/`)) && names.every((n) => first(n, p).some((x) => m.ltr.includes(x))))) out.push(`${part || '.'} order`);
    }
    for (const k of p.kids) walk(k, part ? `${part}/${k.node.name}` : k.node.name);
  };
  walk(v.ltr, '');
  return out;
};
/** Whether a variant has every part named. */
export const holds = (v: Variant, names: string[]): boolean => names.every((n) => named(v.ltr, n));
