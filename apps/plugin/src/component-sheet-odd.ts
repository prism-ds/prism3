/**
 * A VARIANT UNLIKE THE REST, SAID ONCE (#7202). A table's key grows until every value is a function of it (`keyAxes`), so one
 * hand-edited variant brought in every property, and each mix of them became its own table: 170 for one changed gap in Button.
 *
 * So a few variants that hold something else than the variants like them are taken out of a block's rows, and listed with what
 * they hold beside what the rest do. Nothing is dropped: a value is in the tables or in that list. The rows a sheet is
 * checked with (`ReadSpec`) keep every value as it is; only what is drawn is grouped here.
 *
 * It does not say somebody edited them: a file can't tell that from a choice. It acts only where it is clear which is the
 * rest: most of the variants in the same row hold one value, the others are few, and the tables at least halve. A
 * component that really is irregular keeps its tables.
 */
import { keyAxes, rowsOf } from '@prism3/engine/components';
import { coordinate } from './component-facts-model';
import type { ReadAxis, ReadRow, ReadSpec } from './component-read';
import type { SheetCell } from './component-sheet-model';

type At = Record<string, string>;
/** One row's cells, by the name a table lists each under. */
export type CellRow = { where: At; cells: Map<string, SheetCell> };
/** Something a few variants hold, and what the variants like them do. No cell: they hold nothing there. */
export type Odd = { name: string; got?: SheetCell; rest?: SheetCell; at: At[] };

/** The most variants that can be unlike the rest: one in twenty. */
const FEW = 0.05;

/**
 * Variants in as few words as hold them: two that differ in one property are one, with both its values. A property every
 * value of is there isn't named.
 */
export const boxesOf = (ats: readonly At[], axes: readonly ReadAxis[]): { text: string; /** How many variants it holds. */ n: number }[] => {
  let boxes = ats.map((at) => new Map(axes.filter((a) => at[a.name] !== undefined).map((a) => [a.name, [at[a.name]]])));
  for (let was = 0; was !== boxes.length;) {
    was = boxes.length;
    for (const a of axes) {
      const by = new Map<string, Map<string, string[]>>();
      for (const b of boxes) {
        const k = JSON.stringify([b.has(a.name), ...[...b].filter(([n]) => n !== a.name)]), had = by.get(k);
        if (had?.has(a.name)) had.set(a.name, a.values.filter((v) => had.get(a.name)!.includes(v) || b.get(a.name)!.includes(v)));
        else by.set(k, b);
      }
      boxes = [...by.values()];
    }
  }
  return boxes.map((b) => ({ n: [...b.values()].reduce((n, v) => n * v.length, 1), text: axes.flatMap((a) => { const v = b.get(a.name); return v && (v.length < a.values.length || a.values.length === 1) ? [`${a.name} ${v.join(' or ')}`] : []; }).join(', ') }));
};
export const boxed = (ats: readonly At[], axes: readonly ReadAxis[]): string[] => boxesOf(ats, axes).map((b) => b.text);

/**
 * A block's rows with its odd variants taken out, and those. What is left is keyed as the reader keys it, from `base`, so the
 * tables are the ones the component had before. `column`: the property across the top, which costs no table.
 */
export const settled = <P extends { part: string }>(r: ReadSpec, rows: ReadRow<P>[], key: string[], base: readonly ReadAxis['kind'][], lines: (parts: P[]) => Map<string, SheetCell>, column?: string): { rows: CellRow[]; key: string[]; odd: Odd[] } => {
  const as = rows.map((x) => ({ where: x.where, cells: lines(x.parts) })), most = Math.floor(r.members * FEW), axisNames = r.axes.map((a) => a.name);
  if (r.kind !== 'set' || !most) return { rows: as, key, odd: [] };
  const names = new Map<string, string>(rows.flatMap((x) => x.parts.flatMap((p) => [...lines([p]).keys()].map((n): [string, string] => [n, p.part]))));
  const whereOf = (at: At, axes: readonly string[]): string => JSON.stringify(axes.map((a) => at[a] ?? null)), rowAt = new Map(as.map((x) => [whereOf(x.where, key), [...x.cells].map(([n, cell]) => [n, { cell, text: JSON.stringify(cell) }] as const)]));
  // Each variant's own cells. A row speaks for several variants, and not all of them hold every part it names.
  const all = r.variants.map((v) => { const at = coordinate(v.name), has = new Set(v.parts); return { at, has, cells: new Map((rowAt.get(whereOf(at, key)) ?? []).filter(([n]) => has.has(names.get(n)!))) }; });

  // A LAYER ONLY A FEW HAVE, with no rule for which: the rest have nothing there. One that comes with two values is no such layer.
  const stray = new Set(r.anatomy.filter((p) => p.members <= most && !p.when).flatMap((p) => {
    const why = keyAxes(all.map((v) => ({ coord: v.at, nodes: new Map([['', v.has.has(p.part)]]) })), (on) => new Map([['in', String(on)]]), [], axisNames);
    return p.members < r.axes.filter((a) => why.includes(a.name)).reduce((n, a) => n * a.values.length, 1) ? [p.part] : [];
  }));
  const extra = [...names].filter(([, part]) => stray.has(part)).map(([n]) => n), shared = [...names].filter(([, part]) => !stray.has(part));

  type Found = { name: string; got?: SheetCell; rest?: SheetCell; at: At };
  const tablesBy = (axes: readonly string[]): number => new Set(all.map((v) => whereOf(v.at, axes.filter((a) => a !== column)))).size;
  /** Who is unlike the rest when rows are told apart by `axes` alone. `clear`: they are few, and most of each row's variants are the rest. */
  const under = (axes: string[]): { key: string[]; found: Found[]; who: number; clear: boolean } => {
    const groups = new Map<string, typeof all>(), found: Found[] = [], who = new Set<At>();
    let clear = true;
    for (const v of all) { const k = whereOf(v.at, axes), g = groups.get(k); if (g) g.push(v); else groups.set(k, [v]); }
    for (const g of groups.values()) {
      for (const [name, part] of shared) {
        const held = g.filter((v) => v.has.has(part)), count = new Map<string, number>(), text = (v: (typeof all)[number]): string => v.cells.get(name)?.text ?? '';
        if (!held.length) continue;
        for (const v of held) count.set(text(v), (count.get(text(v)) ?? 0) + 1);
        const [is, n] = [...count].reduce((a, b) => (b[1] > a[1] ? b : a)), rest = held.find((v) => text(v) === is)!.cells.get(name)?.cell;
        if (n * 2 <= held.length) clear = false;
        for (const v of held) if (text(v) !== is) { who.add(v.at); found.push({ name, got: v.cells.get(name)?.cell, rest, at: v.at }); }
      }
    }
    return { key: axes, found, who: who.size, clear: clear && who.size <= most };
  };
  // The key is grown as the reader grows it, by the property that leaves the fewest unlike the rest, and the cheapest one on the way
  // is kept: what it costs is its tables and a line for each variant named apart.
  // Fewer than four tables can't halve.
  const were = tablesBy(key);
  let at = under(column ? [column] : []), best: { key: string[]; found: Found[]; cost: number } | null = null;
  for (; were > 3;) {
    const cost = tablesBy(at.key) + at.who;
    if (at.clear && at.who && cost * 2 <= were && (!best || cost < best.cost)) best = { ...at, cost };
    const rest = at.who ? key.filter((a) => !at.key.includes(a)) : [];
    if (!rest.length) break;
    at = rest.map((a) => under([...at.key, a])).reduce((x, y) => (y.who < x.who ? y : x));
  }
  const found: Found[] = [...best?.found ?? [], ...extra.flatMap((name) => all.flatMap((v) => (v.cells.has(name) ? [{ name, got: v.cells.get(name)!.cell, at: v.at }] : [])))];
  if (!found.length) return { rows: as, key, odd: [] };
  const odd = new Map<string, Odd>();
  for (const f of found) { const k = JSON.stringify([f.name, f.got, f.rest]), o = odd.get(k); if (o) o.at.push(f.at); else odd.set(k, { ...f, at: [f.at] }); }

  // What the rest hold, in each variant's place, by part. A layer with nothing to say here is still one it has.
  const swap = new Map<string, SheetCell | undefined>(found.map((f) => [`${whereOf(f.at, axisNames)}|${f.name}`, f.rest])), nodes = all.map((v) => {
    const at = `${whereOf(v.at, axisNames)}|`, by = new Map<string, Map<string, SheetCell>>();
    for (const [name, part] of shared) if (v.has.has(part)) { const c = swap.has(at + name) ? swap.get(at + name) : v.cells.get(name)?.cell; by.set(part, by.get(part) ?? new Map()); if (c) by.get(part)!.set(name, c); }
    return { coord: v.at, nodes: by };
  });
  const cellsOf = (n: Map<string, SheetCell>): Map<string, string> => new Map([...n].map(([name, c]) => [name, JSON.stringify(c)]));
  const grown = keyAxes(nodes, cellsOf, r.axes.filter((a) => base.includes(a.kind)).map((a) => a.name), axisNames), left = axisNames.filter((a) => grown.includes(a));
  return { key: left, odd: [...odd.values()], rows: rowsOf(nodes, left, cellsOf, (_, m) => [...m]).map((x) => ({ where: x.where, cells: new Map(x.parts.flat().map(([name, c]) => [name, JSON.parse(c) as SheetCell])) })) };
};
