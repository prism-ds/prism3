/** Prism3 engine — what changes in a component right to left, as rows a spec sheet can show (#5510, Q-RC17 to Q-RC19 A).
 *
 *  PURE — no `node:*`, no I/O, and no wording: the caller has the words.
 *
 *  READ OFF THE MIRROR ITSELF. Each member is projected and mirrored by `mirrorLayout`, which the right-to-left sets are
 *  built with, and what differs between the two trees is what is listed. So a row can't say a part moves that a set leaves where it is.
 *  A component no brand can list yet is read the same way: its parts state how they mirror, and that is all this needs.
 *
 *  ONLY WHAT SHOWS, AND ONLY WHERE. The mirror swaps start and end on every box that says so, seen or not. A row is here only
 *  where a person can see the difference, and `when` names the variants if it isn't all that have the part:
 *    - order: two shapes drawn the same trade places unseen (Divider's lines). Two components never do (a range Slider's handles).
 *    - side: a box as wide as what's in it has no side to start at. A component on its own is that wide, unless it has a
 *      width of its own or another component stretches it (Checkbox row in its group; never Tooltip).
 *  A row inside a row that both reverse is one row, since that is how it reads: `leadingVisual, entry, trailingVisual`.
 *  `apps/plugin/test-component-sheet-rtl.ts` lays every member out both ways and holds each row to what moved.
 */
import { figmaAnatomySet } from './anatomy-figma';
import type { ComponentDef } from './component-schema';
import { coordOf } from './component-specs';
import { mirrorParts } from './rtl-mirror';
import { type RtlNodePlan, type RtlPlan, mirrorLayout, outOfFlow } from './rtl-layout';

/** Where something is drawn left to right; right to left it is at the other side. */
export type RtlSide = 'left' | 'right';
/** The variants a row is true of: any one of these, each naming the values it needs on some axes. */
export type RtlWhen = Record<string, string[]>[];
/** One thing that moves. `part` is its layer path below the root, joined by `/`, and empty for the component itself. `when` is
 *  absent where it's true of every variant that has the part. */
export type RtlMove = { part: string; when?: RtlWhen } & (
  /** A row's parts, from the left. */
  | { how: 'order'; ltr: string[]; rtl: string[] }
  /** What a box holds, or a text's words, starts at the left; `right` is a box packed at its end. */
  | { how: 'side'; ltr: RtlSide }
  /** Placed in a bottom corner, out of the flow. */
  | { how: 'corner'; ltr: 'right' }
  /** Its left and right values differ, and swap. */
  | { how: 'swap'; what: 'padding' | 'corners' | 'stroke' });
/** What a glyph, or the icon in a slot, does. `reads`: a text whose words keep their own direction, such as a card number. */
export type RtlFlip = { part: string; how: 'flips' | 'per-glyph' | 'never' | 'reads' };
export type RtlSpec = {
  moves: RtlMove[];
  flips: RtlFlip[];
  /** A field somebody types in: whether the text goes by its first letter or is always left to right. */
  typing?: 'auto' | 'ltr';
};
type Coord = Record<string, string>;

const SWAPS = { padding: /^padding(Left|Right)$/, corners: /(Left|Right)Radius$/, stroke: /^stroke(Left|Right)Weight$/ } as const;

/** Whether `a` is `b` with some left out. */
const within = (a: readonly string[], b: readonly string[]): boolean => { let i = 0; for (const x of b) if (x === a[i]) i++; return i === a.length; };

/** The fewest conditions true of every member in `yes` and of none in `no`: one axis where one will do, else one value on each
 *  of a few, else several such. Always found, since a member is its own coordinate. `rest`
 *  is neither: an axis that leaves those out too says more, so it goes first. */
const whenOf = (yes: readonly Coord[], no: readonly Coord[], rest: readonly Coord[] = []): RtlWhen => {
  if (!no.length) return [{}];
  // Size and state are given up first: what a component is says more than how big it is.
  const axes = Object.keys(yes[0]!).sort((a, b) => Number(['size', 'state'].includes(b)) - Number(['size', 'state'].includes(a)));
  const values = (c: readonly Coord[], a: string): string[] => [...new Set(c.map((x) => x[a]!))];
  const holds = (box: Record<string, string[]>, out = no): boolean => !out.some((c) => Object.entries(box).every(([a, v]) => v.includes(c[a]!)));
  const all = Object.fromEntries(axes.map((a) => [a, values(yes, a)]));
  const by = [...axes].reverse(), one = by.find((a) => holds({ [a]: all[a]! }, [...no, ...rest])) ?? by.find((a) => holds({ [a]: all[a]! }));
  if (one) return [{ [one]: all[one]! }];
  if (holds(all)) { for (const a of axes) { const { [a]: _, ...less } = all; if (holds(less)) delete all[a]; } return [all]; }
  const splits = axes.filter((a) => all[a]!.length > 1).map((a) => all[a]!.flatMap((v) => whenOf(yes.filter((c) => c[a] === v), no.filter((c) => c[a] === v))
    .map((box) => ({ [a]: [v], ...box }))));
  return splits.reduce((best, s) => (s.length < best.length ? s : best));
};

/**
 * What changes in `def` right to left, or null when none of its parts says. `def` has the brand's settings applied, and so
 * does `catalog`: a part that fills a row can then say which side its own content starts at, and a component whether another
 * one stretches it.
 */
export const rtlSpec = (def: ComponentDef, catalog: readonly ComponentDef[]): RtlSpec | null => {
  const parts = def.anatomy?.parts ?? {}, by = mirrorParts(def);
  if (!Object.values(by).some((ids) => ids.length)) return null;
  const reverses = (n: RtlNodePlan): boolean => parts[n.name]?.mirror === 'reverses';
  const flowOf = (n: RtlNodePlan): RtlNodePlan[] => n.children.filter((c) => !outOfFlow(c) && !c.atNextStart);
  const packs = (n: RtlNodePlan): RtlSide | null => {
    const at = n.layoutMode === 'VERTICAL' ? n.counterAxisAlignItems : n.layoutMode === 'HORIZONTAL' ? n.primaryAxisAlignItems : undefined;
    return at === 'MIN' || (at === 'SPACE_BETWEEN' && flowOf(n).length === 1) ? 'left' : at === 'MAX' ? 'right' : null;
  };
  /** Which side a text's own lines keep to. */
  const words = (n: RtlNodePlan): RtlSide => (n.textAlignHorizontal === 'RIGHT' ? 'right' : 'left');
  /** Which side a nested component's own content starts at, where it can be told: a line that fills its box has none. */
  const memo = new Map<string, RtlSide | null>();
  const nestSide = (n: RtlNodePlan): RtlSide | null => {
    const id = n.nestTarget ?? '', key = JSON.stringify([id, n.nestVariant]);
    if (!memo.has(key)) {
      const d = catalog.find((x) => x.id === id), all = d?.anatomy ? (figmaAnatomySet(d) as RtlPlan[]) : [];
      const root = (all.find((p) => Object.entries(n.nestVariant ?? {}).every(([a, v]) => coordOf(p)[a] === v)) ?? all[0])?.root;
      const start = (n: RtlNodePlan): RtlSide | null => {
        if (n.type === 'TEXT') return words(n);
        if (n.type === 'NESTED_INSTANCE') return nestSide(n);
        // A box its one child fills starts where that child does, and so does a column every child of which fills it.
        const flow = flowOf(n), fills = n.layoutMode === 'VERTICAL' ? flow[0]?.layoutAlign === 'STRETCH' : !!flow[0]?.layoutGrow;
        if (flow.length && fills && (flow.length === 1 || (n.layoutMode === 'VERTICAL' && flow.every((c) => c.layoutAlign === 'STRETCH')))) return start(flow[0]!);
        if (d!.anatomy!.parts[n.name]?.mirror !== 'reverses') return null;
        // Beside a child that takes the rest of the row, only one before it sits at a side.
        return n.layoutMode === 'HORIZONTAL' && flow.some((c) => c.layoutGrow) ? (packs(n) === 'left' && !fills ? 'left' : null) : packs(n);
      };
      memo.set(key, root ? start(root) : null);
    }
    return memo.get(key)!;
  };
  /** Whether another component stretches this one across a column of its own, or along a row. */
  const stretched = catalog.some((d) => Object.values(d.anatomy?.parts ?? {}).some((p) => p.nests === def.id && (p.crossAxisFill || p.grow)));
  /** A row's parts in order, a row inside it that reverses too read as its own parts. */
  const read = (n: RtlNodePlan): RtlNodePlan[] => flowOf(n).flatMap((c) => (c.layoutMode === 'HORIZONTAL' && reverses(c) && flowOf(c).length ? read(c) : [c]));
  /** What a part looks like: its own drawing where it is only lines and shapes, else its name. A nested component is always its
   *  name: a Slider's two handles are drawn alike, and each has a value of its own. */
  const plain = (n: RtlNodePlan): boolean => (n.type === 'FRAME' || n.type === 'GLYPH') && n.children.every(plain);
  const looks = (n: RtlNodePlan): string => (plain(n) ? JSON.stringify(n, (k, v: unknown) => (k === 'name' ? undefined : v)) : n.name);

  // Each row by its part and what it says, with the members it's true of; and for each part, every member that has it.
  const rows = new Map<string, { move: RtlMove; yes: Coord[] }>(), order = new Map<string, { ltr: string[]; rtl: string[]; coord: Coord }[]>();
  const seen = new Map<string, Coord[]>(), where = new Map<string, string>();
  const say = (move: RtlMove, coord: Coord): void => { const k = JSON.stringify(move), r = rows.get(k) ?? { move, yes: [] }; r.yes.push(coord); rows.set(k, r); };
  const walk = (n: RtlNodePlan, m: RtlNodePlan, part: string, up: RtlNodePlan | null, coord: Coord): void => {
    seen.set(part, [...seen.get(part) ?? [], coord]);
    if (!where.has(n.name)) where.set(n.name, part);
    const fills = up?.layoutMode === 'VERTICAL' ? n.layoutAlign === 'STRETCH' : up?.layoutMode === 'HORIZONTAL' && !!n.layoutGrow;
    if (n.type === 'TEXT') { if ((fills || n.textAlignHorizontal) && parts[n.name]?.mirror !== 'never') say({ part, how: 'side', ltr: words(n) }, coord); }
    else if (n.type === 'NESTED_INSTANCE') { const at = fills ? nestSide(n) : null; if (at) say({ part, how: 'side', ltr: at }, coord); }
    if (reverses(n)) {
      const flow = flowOf(n), row = n.layoutMode === 'HORIZONTAL', at = packs(n);
      // A row inside a row that reverses is in that one's list.
      if (row && !(up?.layoutMode === 'HORIZONTAL' && reverses(up) && !outOfFlow(n))) {
        const ltr = read(n), rtl = read(m).map((x) => ltr.find((y) => y.name === x.name)!);
        const same = ltr.map(looks).join() === rtl.map(looks).join();
        // One part alone fits any order it's in, so it says nothing against one.
        if (!same || ltr.length < 2) order.set(part, [...order.get(part) ?? [], { ltr: ltr.map((x) => x.name), rtl: rtl.map((x) => x.name), coord }]);
      }
      const room = (row ? n.primaryAxisSizingMode : n.counterAxisSizingMode) === 'FIXED' || !!n.placementWidth || fills || (!up && stretched);
      const free = row ? !flow.some((c) => c.layoutGrow) && room : flow.some((c) => c.layoutAlign !== 'STRETCH') && (room || flow.length > 1);
      if (at && flow.length && free) say({ part, how: 'side', ltr: at }, coord);
      for (const [what, key] of Object.entries(SWAPS) as [keyof typeof SWAPS, RegExp][])
        if (([n.bound, n.paddingPx ?? {}] as Record<string, unknown>[]).some((r) => Object.keys(r).some((k) => key.test(k) && k.includes('Left') && r[k] !== r[k.replace('Left', 'Right')]))) say({ part, how: 'swap', what }, coord);
    }
    // Matched by name: a layer's is its part's, and no box holds one part twice.
    for (const c of n.children) {
      const twin = m.children.find((x) => x.name === c.name)!, p = part ? `${part}/${c.name}` : c.name;
      if (c.cornerInset && c.cornerEdge !== twin.cornerEdge) say({ part: p, how: 'corner', ltr: 'right' }, coord);
      if (c.pin && c.pin.edge !== twin.pin?.edge) say({ part: p, how: 'side', ltr: c.pin.edge === 'MIN' ? 'left' : 'right' }, coord);
      walk(c, twin, p, n, coord);
    }
  };
  for (const p of figmaAnatomySet(def) as RtlPlan[]) walk(p.root, mirrorLayout(def, p).root, '', null, coordOf(p));

  const when = (yes: readonly Coord[], no: readonly Coord[], rest?: readonly Coord[]): { when?: RtlWhen } => (no.length ? { when: whenOf(yes, no, rest) } : {});
  const moves = [...seen].flatMap(([part, has]): RtlMove[] => {
    const all = order.get(part) ?? [], lists = [...new Map(all.filter((x) => x.ltr.length > 1).map((x) => [x.ltr.join(), x])).values()];
    // A list that is a longer one with parts left out is that one's row, the first it fits. A part alone fits any, and says nothing.
    const longest = lists.filter((x) => !lists.some((y) => y !== x && within(x.ltr, y.ltr))), rowOf = (y: { ltr: string[] }): unknown => (y.ltr.length > 1 ? longest.find((x) => within(y.ltr, x.ltr)) : undefined);
    return [
      ...longest.map((x): RtlMove => {
        const yes = all.filter((y) => rowOf(y) === x).map((y) => y.coord), rest = all.filter((y) => within(y.ltr, x.ltr)).map((y) => y.coord).filter((c) => !yes.includes(c));
        return { part, how: 'order', ltr: x.ltr, rtl: x.rtl, ...when(yes, has.filter((c) => !yes.includes(c) && !rest.includes(c)), rest) };
      }),
      ...[...rows.values()].filter((r) => r.move.part === part).map((r) => ({ ...r.move, ...when(r.yes, has.filter((c) => !r.yes.includes(c))) })),
    ];
  });
  const flips = Object.entries(parts).flatMap(([id, p]): RtlFlip[] => (!p.mirror || p.mirror === 'reverses' ? []
    : [{ part: where.get(id) ?? id, how: p.mirror === 'mirrors' ? 'flips' : p.mirror === 'never' && p.kind === 'text' ? 'reads' : p.mirror }]));
  return { moves, flips, ...(parts.caret ? { typing: parts.value?.mirror === 'never' ? 'ltr' as const : 'auto' as const } : {}) };
};
