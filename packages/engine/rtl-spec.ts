/** Prism3 engine — what changes in a component right to left, as rows a spec sheet can show (#5510, Q-RC17 to Q-RC19 A).
 *
 *  PURE — no `node:*`, no I/O, and no wording: the caller has the words.
 *
 *  READ OFF THE MIRROR ITSELF. Each member is projected and mirrored by `mirrorLayout`, which the right-to-left sets are built with,
 *  and what differs between the two trees is what is listed. So a row can't say a part moves that a set leaves where it is.
 *  A component no brand can list yet is read the same way: its parts state how they mirror, and that is all this needs.
 *
 *  ONLY WHAT SHOWS. A box that swaps its start for its end while a child fills it looks the same, so it has no row. A row
 *  inside a row that both reverse is one row, since that is how it reads: `leadingVisual, entry, trailingVisual`.
 */
import { figmaAnatomySet } from './anatomy-figma';
import type { ComponentDef } from './component-schema';
import { mirrorParts } from './rtl-mirror';
import { type RtlNodePlan, type RtlPlan, mirrorLayout, outOfFlow } from './rtl-layout';

/** Where something is drawn left to right; right to left it is at the other side. `both`: it depends on the variant. */
export type RtlSide = 'left' | 'right' | 'both';
/** One thing that moves. `part` is its layer path below the root, joined by `/`, and empty for the component itself. */
export type RtlMove =
  /** A row's parts, from the left. `when`: the variants it's true of, where one axis tells the rows of one box apart. */
  | { part: string; how: 'order'; ltr: string[]; rtl: string[]; when?: { axis: string; values: string[] } }
  /** What a box holds, or a text's words, starts at the left; `right` is a box packed at its end. */
  | { part: string; how: 'side'; ltr: RtlSide }
  /** Placed in a bottom corner, out of the flow. */
  | { part: string; how: 'corner'; ltr: 'right' }
  /** Its left and right values differ, and swap. */
  | { part: string; how: 'swap'; what: 'padding' | 'corners' | 'stroke' };
/** What a glyph, or the icon in a slot, does. `reads`: a text whose words keep their own direction, such as a card number. */
export type RtlFlip = { part: string; how: 'flips' | 'per-glyph' | 'never' | 'reads' };
export type RtlSpec = {
  moves: RtlMove[];
  flips: RtlFlip[];
  /** A field somebody types in: whether the text goes by its first letter or is always left to right. */
  typing?: 'auto' | 'ltr';
};

const SWAPS = { padding: /^padding(Left|Right)$/, corners: /(Left|Right)Radius$/, stroke: /^stroke(Left|Right)Weight$/ } as const;

/** Whether `a` is `b` with some left out. */
const within = (a: readonly string[], b: readonly string[]): boolean => { let i = 0; for (const x of b) if (x === a[i]) i++; return i === a.length; };

/**
 * What changes in `def` right to left, or null when none of its parts says. `def` has the brand's settings applied, and
 * `nested` finds a component one of its parts holds, so a part that fills a row can say which side its own content starts.
 */
export const rtlSpec = (def: ComponentDef, nested: (id: string) => ComponentDef | undefined = () => undefined): RtlSpec | null => {
  const parts = def.anatomy?.parts ?? {}, by = mirrorParts(def);
  if (!Object.values(by).some((ids) => ids.length)) return null;
  const reverses = (n: RtlNodePlan): boolean => parts[n.name]?.mirror === 'reverses';
  const flowOf = (n: RtlNodePlan): RtlNodePlan[] => n.children.filter((c) => !outOfFlow(c) && !c.atNextStart);
  const packs = (n: RtlNodePlan): 'left' | 'right' | null => {
    const at = n.layoutMode === 'VERTICAL' ? n.counterAxisAlignItems : n.layoutMode === 'HORIZONTAL' ? n.primaryAxisAlignItems : undefined;
    return at === 'MIN' || (at === 'SPACE_BETWEEN' && flowOf(n).length === 1) ? 'left' : at === 'MAX' ? 'right' : null;
  };
  /** Which side a text's own lines keep to. */
  const words = (n: RtlNodePlan): 'left' | 'right' => (n.textAlignHorizontal === 'RIGHT' ? 'right' : 'left');
  /** Which side a nested component's own content starts at, where it can be told: a line that fills its box has none. */
  const memo = new Map<string, 'left' | 'right' | null>();
  const nestSide = (n: RtlNodePlan): 'left' | 'right' | null => {
    const id = n.nestTarget ?? '', key = JSON.stringify([id, n.nestVariant]);
    if (!memo.has(key)) {
      const d = nested(id), all = d?.anatomy ? (figmaAnatomySet(d) as RtlPlan[]) : [];
      const root = (all.find((p) => Object.entries(n.nestVariant ?? {}).every(([a, v]) => p.coord[a] === v)) ?? all[0])?.root;
      const start = (n: RtlNodePlan): 'left' | 'right' | null => {
        if (n.type === 'TEXT') return words(n);
        // A box its one child fills starts where that child does.
        const flow = flowOf(n), fills = n.layoutMode === 'VERTICAL' ? flow[0]?.layoutAlign === 'STRETCH' : !!flow[0]?.layoutGrow;
        if (flow.length === 1 && fills) return start(flow[0]!);
        if (d!.anatomy!.parts[n.name]?.mirror !== 'reverses') return null;
        // Beside a child that takes the rest of the row, only one before it sits at a side.
        return n.layoutMode === 'HORIZONTAL' && flow.some((c) => c.layoutGrow) ? (packs(n) === 'left' && !fills ? 'left' : null) : packs(n);
      };
      memo.set(key, root ? start(root) : null);
    }
    return memo.get(key)!;
  };
  /** A row's parts in order, a row inside it that reverses too read as its own parts. */
  const read = (n: RtlNodePlan): string[] => flowOf(n).flatMap((c) => (c.layoutMode === 'HORIZONTAL' && reverses(c) && flowOf(c).length ? read(c) : [c.name]));

  const order = new Map<string, { ltr: string[]; rtl: string[]; coords: RtlPlan['coord'][] }[]>();
  const side = new Map<string, Set<'left' | 'right'>>(), corner = new Set<string>(), swap = new Map<string, Set<'padding' | 'corners' | 'stroke'>>();
  const seen: string[] = [], where = new Map<string, string>();
  const note = <T>(m: Map<string, Set<T>>, path: string, v: T): void => { m.set(path, (m.get(path) ?? new Set<T>()).add(v)); };
  const walk = (n: RtlNodePlan, m: RtlNodePlan, path: string, up: RtlNodePlan | null, coord: RtlPlan['coord']): void => {
    if (!seen.includes(path)) seen.push(path);
    if (!where.has(n.name)) where.set(n.name, path);
    const fills = up?.layoutMode === 'VERTICAL' ? n.layoutAlign === 'STRETCH' : up?.layoutMode === 'HORIZONTAL' && !!n.layoutGrow;
    if (n.type === 'TEXT') { if ((fills || n.textAlignHorizontal) && parts[n.name]?.mirror !== 'never') note(side, path, words(n)); }
    else if (n.type === 'NESTED_INSTANCE') { const at = fills ? nestSide(n) : null; if (at) note(side, path, at); }
    if (reverses(n)) {
      const flow = flowOf(n), row = n.layoutMode === 'HORIZONTAL', at = packs(n);
      // A row inside a row that reverses is in that one's list.
      if (row && !(up?.layoutMode === 'HORIZONTAL' && reverses(up) && !outOfFlow(n))) {
        const ltr = read(n), rtl = read(m);
        if (ltr.join() !== rtl.join()) {
          const all = order.get(path) ?? [], had = all.find((x) => x.ltr.join() === ltr.join());
          if (had) had.coords.push(coord); else order.set(path, [...all, { ltr, rtl, coords: [coord] }]);
        }
      }
      const free = row ? !flow.some((c) => c.layoutGrow) && (n.primaryAxisSizingMode === 'FIXED' || fills || !up) : flow.some((c) => c.layoutAlign !== 'STRETCH');
      if (at && flow.length && free) note(side, path, at);
      for (const r of [n.bound, n.paddingPx ?? {}] as Record<string, unknown>[]) for (const [what, key] of Object.entries(SWAPS) as [keyof typeof SWAPS, RegExp][])
        if (Object.keys(r).some((k) => key.test(k) && k.includes('Left') && r[k] !== r[k.replace('Left', 'Right')])) note(swap, path, what);
    }
    // Matched by name: a layer's is its part's, and no box holds one part twice.
    for (const c of n.children) {
      const twin = m.children.find((x) => x.name === c.name)!, p = path ? `${path}/${c.name}` : c.name;
      if (c.cornerInset && c.cornerEdge !== twin.cornerEdge) corner.add(p);
      if (c.pin && c.pin.edge !== twin.pin?.edge) note(side, p, c.pin.edge === 'MIN' ? 'left' : 'right');
      walk(c, twin, p, n, coord);
    }
  };
  for (const p of figmaAnatomySet(def) as RtlPlan[]) walk(p.root, mirrorLayout(def, p).root, '', null, p.coord);

  const moves: RtlMove[] = seen.flatMap((part): RtlMove[] => {
    // A shorter list that is a longer one with parts left out says nothing more.
    const all = order.get(part) ?? [], whole = all.filter((x) => !all.some((y) => y !== x && within(x.ltr, y.ltr)));
    const values = (x: (typeof whole)[number], axis: string): string[] => [...new Set(x.coords.map((c) => c[axis]!))];
    const axis = whole.length > 1 ? Object.keys(whole[0]!.coords[0]!).find((a) => whole.every((x) => whole.every((y) => x === y || !values(x, a).some((v) => values(y, a).includes(v))))) : undefined;
    const at = side.get(part);
    return [
      ...whole.map((x) => ({ part, how: 'order' as const, ltr: x.ltr, rtl: x.rtl, ...(axis ? { when: { axis, values: values(x, axis) } } : {}) })),
      ...(at ? [{ part, how: 'side' as const, ltr: at.size > 1 ? 'both' as const : [...at][0]! }] : []),
      ...(corner.has(part) ? [{ part, how: 'corner' as const, ltr: 'right' as const }] : []),
      ...[...swap.get(part) ?? []].map((what) => ({ part, how: 'swap' as const, what })),
    ];
  });
  const flips = Object.entries(parts).flatMap(([id, p]): RtlFlip[] => (!p.mirror || p.mirror === 'reverses' ? []
    : [{ part: where.get(id) ?? id, how: p.mirror === 'mirrors' ? 'flips' : p.mirror === 'never' && p.kind === 'text' ? 'reads' : p.mirror }]));
  return { moves, flips, ...(parts.caret ? { typing: parts.value?.mirror === 'never' ? 'ltr' as const : 'auto' as const } : {}) };
};
