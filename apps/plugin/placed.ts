/**
 * A PLACED COMPONENT, LAID OUT (#6199): what Figma draws when a designer puts a built component on a page, types in it and
 * resizes it. The stand-in (`component-shim.ts`) measures a component as built; an instance there has no layers of its own to
 * type in. `placed` reads a built node into plain boxes, each instance opened into its main's layers with the sizing its host
 * set on them, and `lay` gives every box a width and a height.
 *
 * THE RULES are Figma's auto layout, across and then down: a layer that hugs is as wide as what is in it and never narrower,
 * whatever it sits in; one that fills takes what its parent has left; a text wraps where it fills, or at a max width of its
 * own. Down, a layer is as tall as what is in it, unless its height is set: then it stays that tall and what is in it runs out
 * of its foot (#6828). `test-long-text.ts` holds them to the numbers a script read in real Figma on 2026-12-27 (#6199), so
 * this isn't the only word on them. The wrap at a max width was not in that script.
 *
 * LIMITS: lines are counted by width, not broken at words. A fill inside a hug throws, since Figma never holds one. A layer
 * that fills down is read as one that hugs. A text with a set height stays one line tall.
 */
import type { Node } from './component-shim';

export type Box = {
  name: string; kind: 'box' | 'text' | 'leaf'; dir: 'row' | 'column'; x: 'hug' | 'fill' | 'fixed'; hidden: boolean;
  /** The width of a fixed box, or a text on one line. */ w: number;
  /** A text's one line, a leaf's height, or the height a box is set at. */ h: number;
  /** Its height is set, not its content's. */ tall?: boolean; /** What runs out of it isn't seen. */ clips?: boolean; /** Where a text that hugs wraps. */ maxW?: number;
  padX: number; padY: number; padL: number; padT: number; gap: number; minW: number; minH: number; align: string; justify: string; kids: Box[];
};
export type Laid = { box: Box; x: number; y: number; w: number; h: number; kids: Laid[] };

const num = (v: unknown): number => (typeof v === 'number' ? v : 0);
const bound = (n: Node, k: string): number => (n.boundVariables as Record<string, { value?: number }> | undefined)?.[k]?.value ?? num(n[k]);
const horizontal = (n: Node): boolean => n.layoutMode === 'HORIZONTAL';
const fixedAcross = (n: Node, as: Node = n): boolean => (n.type === 'TEXT' ? n.textAutoResize === 'HEIGHT' : (horizontal(as) ? n.primaryAxisSizingMode : n.counterAxisSizingMode) === 'FIXED');

/** A height of its own: fixed down, or bound to one, and not stretched down its row. */
const fixedDown = (n: Node, as: Node, up?: Node): boolean => !(up && horizontal(up) ? n.layoutAlign === 'STRETCH' : up?.layoutMode === 'VERTICAL' && n.layoutGrow === 1)
  && (horizontal(as) ? n.counterAxisSizingMode : n.primaryAxisSizingMode) === 'FIXED';

/** The boxes of a built node. `sized`: the sizing its host set on its layers, when it is inside an instance. */
export const placed = (n: Node, sized: Record<string, string> = {}, up?: Node): Box => {
  const main = n.type === 'INSTANCE' ? (n._liveMain as Node | undefined) : undefined, from = main ?? n;
  const fills = !!up && fixedAcross(n, from) && (up.layoutMode === 'VERTICAL' ? n.layoutAlign === 'STRETCH' : n.layoutGrow === 1);
  const set = sized[String(n.name)];
  const x = set ? (set.toLowerCase() as Box['x']) : fills ? 'fill' : fixedAcross(n, from) ? 'fixed' : 'hug';
  const base = { name: String(n.name), x, hidden: n.visible === false, w: num(n.width), h: num(n.height), minW: bound(from, 'minWidth'), minH: bound(from, 'minHeight') };
  const flat = { dir: 'row' as const, padX: 0, padY: 0, padL: 0, padT: 0, gap: 0, align: 'MIN', justify: 'MIN', kids: [] };
  if (n.type === 'TEXT') return { ...base, ...flat, kind: 'text', w: num(n.width), ...(sized[`${String(n.name)}/h`] === 'FIXED' ? { tall: true } : {}), ...(typeof n.maxWidth === 'number' ? { maxW: n.maxWidth } : {}) };
  // Pinned to a size of its own, or with nothing laid out in it: a leaf.
  const pinned = (n.boundVariables as Record<string, unknown> | undefined)?.height || (n.boundVariables as Record<string, unknown> | undefined)?.width;
  if ((n.type === 'INSTANCE' && (!main || pinned)) || !from.layoutMode) return { ...base, ...flat, kind: 'leaf', x: x === 'fill' ? 'fill' : 'fixed' };
  const inside = n.type === 'INSTANCE' ? ((n._sized ?? {}) as Record<string, string>) : sized;
  return { ...base, kind: 'box', tall: fixedDown(n, from, up), clips: from.clipsContent === true, dir: horizontal(from) ? 'row' : 'column', padX: bound(from, 'paddingLeft') + bound(from, 'paddingRight'), padY: bound(from, 'paddingTop') + bound(from, 'paddingBottom'), padL: bound(from, 'paddingLeft'), padT: bound(from, 'paddingTop'),
    gap: bound(from, 'itemSpacing'), align: String(from.counterAxisAlignItems ?? 'MIN'), justify: String(from.primaryAxisAlignItems ?? 'MIN'),
    kids: ((from.children as Node[] | undefined) ?? []).filter((c) => c.layoutPositioning !== 'ABSOLUTE').map((c) => placed(c, inside, from)) };
};
/**
 * A COPY OF `m` ON A PAGE, WHICH FIGMA GIVES ROWS OF ITS OWN ONCE SOMEBODY TYPES IN ONE (#6855, real Figma, 2026-12-28). Until
 * then the copy reads the set's layers as they are now. From then its slot holds its own rows: the set's sizing inside them is
 * what it was at that moment, and nothing the set changes there later arrives. A change to the row's own component still does.
 */
export const copyOf = (m: Node, slot: string) => {
  let own: Node[] | undefined;
  const words = new Map<string, string>();
  const at = (n: Node): Node | undefined => (n.name === slot ? n : ((n.type === 'INSTANCE' ? [] : n.children) as Node[] | undefined)?.map(at).find(Boolean));
  return {
    type(row: string, text: string): void {
      own ??= (at(m)!.children as Node[]).map((r) => Object.create(r, { _sized: { value: { ...(r._sized as object) } } }) as Node);
      words.set(row, text);
    },
    box(): Box {
      const b = placed(m);
      if (own) find(b, slot).kids = own.map((r) => placed(r, {}, at(m)));
      for (const [row, text] of words) find(find(b, row), 'label').w = text.length * 6;
      return b;
    },
  };
};
export const find = (b: Box, name: string): Box => { const f = (x: Box): Box | undefined => (x.name === name ? x : x.kids.map(f).find(Boolean)); const r = f(b); if (!r) throw new Error(`no '${name}' in ${b.name}`); return r; };
export const at = (l: Laid, name: string): Laid => { const f = (x: Laid): Laid | undefined => (x.box.name === name ? x : x.kids.map(f).find(Boolean)); const r = f(l); if (!r) throw new Error(`no '${name}' laid out in ${l.box.name}`); return r; };

const shown = (b: Box): Box[] => b.kids.filter((k) => !k.hidden);
const gaps = (b: Box): number => Math.max(0, shown(b).length - 1) * b.gap;
/** How wide a box is when nothing gives it a width. */
export const hugs = (b: Box): number => {
  if (b.kind !== 'box' || b.x === 'fixed') return Math.max(b.minW, Math.min(b.w, b.maxW ?? Infinity));
  const kids = shown(b);
  if (kids.some((k) => k.x === 'fill')) throw new Error(`'${b.name}' hugs, and '${kids.find((k) => k.x === 'fill')!.name}' inside it fills: Figma never holds that`);
  return Math.max(b.minW, b.padX + (b.dir === 'column' ? Math.max(0, ...kids.map(hugs)) : kids.reduce((a, k) => a + hugs(k), 0) + gaps(b)));
};
/** A box at `width`, or at the width it hugs: everything in it, placed from its own top left. */
export const lay = (b: Box, width?: number): Laid => {
  const w = width ?? hugs(b);
  if (b.kind === 'text') return { box: b, x: 0, y: 0, w, h: (b.tall || (width === undefined && b.maxW === undefined) || w <= 0 ? 1 : Math.max(1, Math.ceil(b.w / w))) * b.h, kids: [] };
  if (b.kind === 'leaf') return { box: b, x: 0, y: 0, w, h: b.h, kids: [] };
  const kids = shown(b), inner = w - b.padX, fillers = kids.filter((k) => k.x === 'fill').length;
  const left = inner - gaps(b) - kids.filter((k) => k.x !== 'fill').reduce((a, k) => a + hugs(k), 0);
  const laid = kids.map((k) => (k.x === 'fill' ? lay(k, Math.max(k.minW, b.dir === 'column' ? inner : left / fillers)) : lay(k)));
  const row = b.dir === 'row', used = laid.reduce((a, k) => a + (row ? k.w : k.h), 0) + gaps(b);
  const h = b.tall ? b.h : Math.max(b.minH, b.padY + (row ? Math.max(0, ...laid.map((k) => k.h)) : used));
  const part = (how: string, slack: number): number => (how === 'CENTER' ? slack / 2 : how === 'MAX' ? slack : 0);
  const spread = row && b.justify === 'SPACE_BETWEEN' && laid.length > 1 ? Math.max(0, inner - used) / (laid.length - 1) : 0;
  let along = part(b.justify, (row ? inner : h - b.padY) - used);
  for (const k of laid) {
    const across = part(b.align, row ? h - b.padY - k.h : inner - k.w);
    k.x = b.padL + (row ? along : across); k.y = b.padT + (row ? across : along);
    along += (row ? k.w : k.h) + b.gap + spread;
  }
  return { box: b, x: 0, y: 0, w, h, kids: laid };
};
/** Every text whose edge is outside the root, by path, with how far: past a side, or past the foot. A text a box clips is not seen. */
export const spills = (l: Laid): string[] => {
  const out: string[] = [];
  const walk = (x: Laid, ox: number, oy: number, path: string): void => {
    if (x.box.clips) return;
    for (const k of x.kids) {
      const left = ox + k.x, right = left + k.w, over = Math.max(right - l.w, -left), here = `${path}/${k.box.name}`, top = oy + k.y, under = top + k.h - l.h;
      if (k.box.kind === 'text' && over > 0.5) out.push(`${here} by ${Math.round(over)}`);
      if (k.box.kind === 'text' && under > 0.5) out.push(`${here} by ${Math.round(under)} down`);
      walk(k, left, top, here);
    }
  };
  walk(l, 0, 0, l.box.name);
  return out;
};
