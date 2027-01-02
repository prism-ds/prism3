/**
 * A TABLE OF A SET'S VARIANTS (#7135; owner direction 2027-01-01, comment 8282027243): what it holds (`tableOn`), how it's laid out
 * (`arrange`) and how it's drawn (`drawTable`). Every table of examples on a component's Variants sheet is this one.
 *
 * IT FILLS THE COLUMN AND NEVER GETS WIDER. The columns share what the row names leave, equally. What doesn't fit that way goes
 * down instead, as a group of rows around the ones there are, so a large set makes a long table and not a wide one.
 *
 * ONE ROW HEIGHT, the tallest example's and some air, so the eye can run along it. A thin dashed line is between all cells and around
 * them. The names are outside the lines, with a bracket around each group of them. The inverse surface is the cells on the right,
 * on its own ground.
 *
 * A ROW OR COLUMN CAN BE A CASE and not a value: a part switched on, or a value shown where the set has it (`UsageCase`). A part that is
 * off until somebody switches it on has a tinted name, and its example the usual ground (Q2 B).
 *
 * VERY TALL PIECES, a Veil or an Image, are drawn smaller, all of a table at one scale (`scaleOf`), so a sheet stays one to read.
 *
 * ONLY WHAT THE SET HAS. A value it lacks has no row or column, and one missing combination leaves its cell empty.
 *
 * FROM THE BRAND: the line's color and width, the space an example is set in by, the inverse ground, and the names' type and ink.
 * What is counted here is only how wide a column and how tall a row comes out.
 */
import type { PNode } from './doc-panel';
import type { DocsInk, Kit, PartNode } from './docs-parts';
import { contained, fitShows, fitSize, textFor } from './text-fit';
import { words, type UsageAxis, type UsageCase, type UsageTable } from './usage-plan';

/** What one level of row names takes, and the space an example is set in by, which its padding is bound to (`space/200`). */
const NAMES_W = 160, INSET = 16, BRACKET = 6;
/** The least an example has to its right. */
const LEAST_RIGHT = 8;
/** The space a tinted name is set in by, which its padding is bound to (`space/100`). */
const TINT_PAD = 8;
/** The tallest an example is drawn. */
const TALLEST = 320;

type Has = Readonly<Record<string, string>>;
/** One choice per property, outermost first. */
type Place = Readonly<Record<string, string>>;
export interface TableOn { cols: UsageAxis[]; rows: UsageAxis[]; at(place: Place): PNode | undefined; /** What is switched on or off in a place, and whether its name is tinted. */ cases(place: Place): UsageCase[]; /** What is set on the part inside, in a place. */ inside(place: Place): Place; lost: string[]; /** Its examples say how much text fits, and are never drawn smaller. */ fit?: true }

/** Every place along some properties, the last one changing first. One empty place where there are none. */
const places = (axes: readonly UsageAxis[]): Place[] => axes.reduce<Place[]>((all, a) => all.flatMap((p) => a.values.map((v) => ({ ...p, [a.prop]: v }))), [{}]);

/** What a set has of a table: `has`, its default's values, and `member`, which finds the variant with these. `called`: how a property it lacks
 *  is said to be missing. A size the brand turned off is simply left out. `part`: what the part inside its default has, for a property of that one. */
export const tableOn = (has: Has, t: UsageTable, member: (where: Place) => PNode | undefined, called = 'the set', part: Has = {}): TableOn => {
  const lost: string[] = [];
  const there = (axes: readonly UsageAxis[]): UsageAxis[] => axes.flatMap((a) => {
    if (a.cases) { const values = a.values.filter((v) => member({ ...t.where, ...a.cases![v].where })); return values.length ? [{ ...a, values }] : []; }
    if (a.inside) { if (a.prop in part) return [a]; lost.push(`${called} has no part inside with a ${a.prop} property`); return []; }
    if (!(a.prop in has)) { lost.push(`${called} has no ${a.prop} property`); return []; }
    const values = a.values.filter((v) => { const m = !!member({ ...t.where, [a.prop]: v }); if (!m && !a.sizes) lost.push(`${called} has no variant with ${words(a.prop)} ${words(v)}`); return m; });
    return values.length ? [{ ...a, values }] : [];
  });
  const cols = there(t.cols), rows = there(t.rows), found = new Map<string, PNode | undefined>();
  const key = (p: Place): string => JSON.stringify([...cols, ...rows].map((a) => p[a.prop]));
  const axes = [...cols, ...rows], cases = (p: Place): UsageCase[] => axes.flatMap((a) => a.cases?.[p[a.prop]] ?? []);
  /** Where a text is measured, only a variant that has it, and where the words set the width. */
  const says = (m: PNode | undefined, p: Place): PNode | undefined => { const prop = t.fit && cases(p).find((c) => c.says)?.says; if (!m || !prop) return m; const x = textFor(m, prop); return x && contained(m, x) ? m : undefined; };
  const where = (p: Place): Place => ({ ...t.where, ...Object.fromEntries(axes.filter((a) => !a.cases && !a.inside).map((a) => [a.prop, p[a.prop]])), ...Object.assign({}, ...cases(p).map((c) => c.where ?? {})) });
  for (const p of places(axes)) found.set(key(p), says(member(where(p)), p));
  if (t.fit) for (const a of axes) a.values = a.values.filter((v) => places(axes).some((p) => p[a.prop] === v && found.get(key(p))));
  return { cols, rows, lost, cases, ...(t.fit ? { fit: t.fit } : {}), inside: (p) => Object.fromEntries(axes.filter((a) => a.inside).map((a) => [a.prop, p[a.prop]])), at: (p) => found.get(key(p)) };
};

export interface Arranged { cols: UsageAxis[]; rows: UsageAxis[]; names: number; /** Each column's width: equal, but for what is left over, which the last one has. */ widths: number[] }
/** Columns and rows in `width`, for examples at most `widest` wide: the innermost property of the columns goes down first, and what then
 *  doesn't fit follows it. */
export const arrange = (t: Pick<TableOn, 'cols' | 'rows'>, widest: number, width: number): Arranged => {
  let cols = [...t.cols], rows = [...t.rows];
  const count = (): number => places(cols).length, names = (): number => rows.length * NAMES_W;
  while (cols.length && (width - names()) / count() < widest + INSET + LEAST_RIGHT) { rows = [cols[cols.length - 1], ...rows]; cols = cols.slice(0, -1); }
  const n = count(), each = Math.floor((width - names()) / n);
  return { cols, rows, names: names(), widths: Array.from({ length: n }, (_, i) => (i < n - 1 ? each : width - names() - each * (n - 1))) };
};
/** Each variant a table shows. */
export const tableMembers = (t: TableOn): PNode[] => places([...t.cols, ...t.rows]).flatMap((p) => t.at(p) ?? []);
/** How wide each example of a table that says how much text fits is measured, and how many items share it, in the order of `tableMembers`. */
export const fitsOn = (t: TableOn): { wide: number; items: number }[] => places([...t.cols, ...t.rows]).flatMap((p) => { const m = t.at(p), prop = t.cases(p).find((c) => c.says)?.says; return m && prop ? fitSize(m, prop) : []; });
/** How much smaller a table's examples are drawn: 1, unless one is taller than `TALLEST`. */
export const scaleOf = (t: TableOn): number => { const tall = Math.max(0, ...tableMembers(t).map((m) => Number(m.height ?? 0))); return tall > TALLEST && !t.fit ? TALLEST / tall : 1; };
const sizeOf = (t: TableOn): { widest: number; tallest: number; scale: number } => {
  const all = tableMembers(t), at = t.fit ? fitsOn(t) : [], scale = scaleOf(t);
  return { scale, widest: scale * Math.max(0, ...all.map((m, i) => at[i]?.wide ?? Number(m.width ?? 0))), tallest: Math.ceil(scale * Math.max(0, ...all.map((m) => Number(m.height ?? 0)))) };
};
/** A name as the component has it. One that is on or off says what is: `message: on`. `group`: it's around others, so it says which property it is. */
const nameOf = (t: TableOn, a: UsageAxis, v: string, group: boolean): string => {
  if (a.cases) return a.cases[v].name;
  if (a.sizes) { const m = t.at({ ...Object.fromEntries([...t.cols, ...t.rows].map((x) => [x.prop, x.values[0]])), [a.prop]: v }); return [words(v), String(Math.round(Number(m?.height ?? 0))), ...(v === a.sizes.default ? ['default'] : [])].join(' · '); }
  return group || /^(true|false|on|off)$/i.test(v) ? `${words(a.prop)}: ${words(v)}` : words(v);
};
/** Each example by its place, and how the table is laid out: what moves when the set does. */
export const tableShows = (t: TableOn, width: number): string[] => {
  const { widest, tallest } = sizeOf(t), a = arrange(t, widest, width);
  return [`${a.cols.map((x) => x.prop).join('/')} by ${a.rows.map((x) => x.prop).join('/')}, ${tallest}`, ...[...t.cols, ...t.rows].flatMap((x) => x.values.map((v) => nameOf(t, x, v, false))), ...places([...t.cols, ...t.rows]).map((p) => `${t.at(p)?.id ?? ''} ${Object.values(p).join(' ')}${t.cases(p).flatMap((c) => Object.entries(c.on ?? {})).map(([n, on]) => ` ${n} ${on}`).join('')}${t.cases(p).map((c) => { const m = c.says && t.at(p); return m ? ` ${fitShows(m, c.says!)}` : ''; }).join('')}`)];
};

/** Draw it in `into`, `width` wide. Returns what makes every row as tall as the tallest example came out, for once Figma has laid them out: a part
 *  switched on can make one taller than its variant. `example` puts a copy of a variant in a cell, its parts switched and the one inside set. `made` is told of a layer copied here, and `drop` takes one out. */
export const drawTable = async (k: Kit, into: PartNode, t: TableOn, width: number, { example, made, drop }: { example(into: PartNode, of: PNode, set: { on: Record<string, boolean>; inside: Place; says?: string }, scale: number): Promise<PNode | undefined>; made(n: PartNode): void; drop(n: PartNode): void }): Promise<() => void> => {
  const copies: PNode[] = [], tall: { n: PartNode; rows: number; less: number }[] = [];
  const { widest, tallest, scale } = sizeOf(t), a = arrange(t, widest, width), high = tallest + 2 * INSET, across = places(a.cols);
  const box = (name: string, dir: 'HORIZONTAL' | 'VERTICAL', at: PartNode, w: number, h?: number): PartNode => {
    const f = k.frame(name, dir, { counterAlign: dir === 'HORIZONTAL' ? 'CENTER' : 'MIN' });
    f.clipsContent = false;   // a focus ring is outside its example
    at.appendChild?.(f);
    k.wide(f, w);
    if (h !== undefined) { f.layoutSizingVertical = 'FIXED'; f.resize?.(w, h); }
    return f;
  };
  /** The line, on the sides named. */
  const lined = (f: PartNode, sides: readonly string[], dash: boolean): void => {
    k.paint(f, 'line', 'strokes');
    f.strokeAlign = 'INSIDE';
    if (dash) f.dashPattern = [4, 4];
    for (const s of ['Top', 'Right', 'Bottom', 'Left']) {
      const at = `stroke${s}Weight` as const, on = sides.includes(s);
      (f as unknown as Record<string, number>)[at] = on ? 1 : 0;
      if (on) k.bind(f, at, 'border-width/hairline');
    }
  };
  const label = async (at: PartNode, text: string, w: number, ink: DocsInk = 'quiet'): Promise<void> => { const n = await k.text('Caption', text, 'note', ink); at.appendChild?.(n); k.wide(n, w); };

  const all = box('Table', 'VERTICAL', into, width);
  // THE NAMES OVER THE COLUMNS, a line for each property, the innermost next to the cells.
  for (const [i, x] of a.cols.entries()) {
    const head = box('Head', 'HORIZONTAL', all, width), group = i < a.cols.length - 1, span = across.length / places(a.cols.slice(0, i + 1)).length;
    head.counterAxisAlignItems = 'MAX';
    if (a.names) box('Space', 'VERTICAL', head, a.names);
    for (let c = 0; c < across.length; c += span) {
      const w = a.widths.slice(c, c + span).reduce((s, n) => s + n, 0), cell = box('Name', 'VERTICAL', head, w);
      cell.paddingLeft = group ? 0 : INSET; if (!group) k.bind(cell, 'paddingLeft', 'space/200');
      cell.paddingBottom = group ? 0 : 8; if (!group) k.bind(cell, 'paddingBottom', 'space/100');
      await label(cell, nameOf(t, x, across[c][x.prop], group), w - (group ? 0 : INSET));
      if (group) { cell.itemSpacing = 4; k.bind(cell, 'itemSpacing', 'space/050'); cell.paddingBottom = 8; k.bind(cell, 'paddingBottom', 'space/100'); lined(box('Bracket', 'VERTICAL', cell, w - 8, BRACKET), ['Top', 'Left', 'Right'], false); }
    }
  }
  /** AN EMPTY CELL OF EACH KIND IS BUILT ONCE AND COPIED: its lines, ground and bindings are a dozen writes, and a large set has hundreds. */
  const blank = new Map<string, PartNode & { clone?(): PartNode }>();
  const cellIn = (row: PartNode, first: boolean, c: number, ground: DocsInk): PartNode => {
    const build = (): PartNode => {
      const b = k.frame('Example', 'HORIZONTAL', { counterAlign: 'CENTER' });
      b.clipsContent = false;   // a focus ring is outside its example
      b.layoutSizingHorizontal = 'FIXED'; b.layoutSizingVertical = 'FIXED';
      b.resize?.(a.widths[c], high);
      b.paddingLeft = INSET; k.bind(b, 'paddingLeft', 'space/200');
      k.paint(b, ground);
      lined(b, [...(first ? ['Top'] : []), 'Right', 'Bottom', ...(c ? [] : ['Left'])], true);
      return b;
    };
    const key = JSON.stringify([first, !c, a.widths[c], ground]);
    if (!blank.has(key)) blank.set(key, build());
    const copied = blank.get(key)!.clone?.(), cell = copied ?? build();
    if (copied) made(copied);
    row.appendChild?.(cell);
    return cell;
  };
  let down = 0;
  /** The rows under one place, each further property a group of them, with its name and a bracket to the left. */
  const rows = async (at: PartNode, left: readonly UsageAxis[], p: Place, w: number): Promise<void> => {
    const [x, ...rest] = left;
    if (!x || !rest.length) {
      for (const v of x ? x.values : [null]) {
        const row = box('Row', 'HORIZONTAL', at, w), here = v === null ? p : { ...p, [x.prop]: v }, first = down++ === 0;
        if (v !== null) {
          const name = box('Name', 'HORIZONTAL', row, NAMES_W, high), tinted = !!x.cases?.[v].tint, pad = Object.values(x.cases ?? {}).some((c) => c.tint) ? TINT_PAD : 0;
          tall.push({ n: name, rows: 1, less: 0 });
          // The names of one table line up, tinted or not.
          if (pad) { name.paddingLeft = pad; k.bind(name, 'paddingLeft', 'space/100'); }
          if (tinted) k.paint(name, 'tint');
          await label(name, nameOf(t, x, v, false), NAMES_W - INSET - pad, tinted ? 'ink' : 'quiet');
        }
        for (const [c, col] of across.entries()) {
          const place = { ...col, ...here }, cases = t.cases(place), of = t.at(place);
          const cell = cellIn(row, first, c, Object.values(place).includes('inverse') ? 'inversePage' : 'stage');
          tall.push({ n: cell, rows: 1, less: 0 });
          const copy = of && await example(cell, of, { on: Object.assign({}, ...cases.map((x) => x.on ?? {})), inside: t.inside(place), says: cases.find((x) => x.says)?.says }, scale);
          if (copy) copies.push(copy);
        }
      }
      return;
    }
    const each = places(rest).length;
    for (const v of x.values) {
      const group = box('Group', 'HORIZONTAL', at, w), side = box('Name', 'HORIZONTAL', group, NAMES_W, each * high);
      await label(side, nameOf(t, x, v, true), NAMES_W - INSET - BRACKET);
      const bracket = box('Bracket', 'VERTICAL', side, BRACKET, each * high - 8);
      lined(bracket, ['Top', 'Left', 'Bottom'], false);
      tall.push({ n: side, rows: each, less: 0 }, { n: bracket, rows: each, less: 8 });
      await rows(box('Rows', 'VERTICAL', group, w - NAMES_W), rest, { ...p, [x.prop]: v }, w - NAMES_W);
    }
  };
  await rows(all, a.rows, {}, width);
  for (const b of blank.values()) drop(b);
  return () => {
    const real = Math.ceil(Math.max(0, ...copies.filter((n) => !n.removed).map((n) => Number(n.height ?? 0)))) + 2 * INSET;
    if (real > high) for (const { n, rows: many, less } of tall) n.resize?.(Number(n.width), many * real - less);
  };
};
