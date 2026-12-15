/**
 * Prism3 engine — HOW A QUEUE TILE IS DRAWN (#5198 slice 3): the inks, the drawing file's path helpers, and the
 * Updates drawer's three rows that are no component (Theme, Usage panels, Style guides). The components' own drawings
 * are in `tile-glyphs.ts`, whose header holds the approval and the drawing language.
 *
 * WHY A MODULE OF ITS OWN. The web studio imports this through `@prism3/engine` (the drawer's renderer and its row
 * tiles), and nothing here calls a helper but `ROW_TILES`. The component table builds 61 drawings by calling the
 * helpers at load, which a bundler must keep once the module is in, so it lives apart and reaches only the bundles
 * that carry the definitions.
 */

/** One layer's ink. The order of a glyph's layers is the order they paint. */
export type TileInk = 'stroke' | 'fill' | 'faint' | 'faint-dashed' | 'faint-fill' | 'cut' | 'cut-fill';
/** One layer: its ink and its path, in absolute commands on the 24-unit grid. */
export type TileLayer = readonly [ink: TileInk, d: string];
/** A tile glyph: its layers, painted in order, with the cuts applied over all of them. */
export type TileGlyph = readonly TileLayer[];

/** Every ink, for a gate and a renderer to hold their sets to. */
export const TILE_INKS: readonly TileInk[] = ['stroke', 'fill', 'faint', 'faint-dashed', 'faint-fill', 'cut', 'cut-fill'];
/** The faint inks' opacities, as drawn: the context ink at 40%, the dashed hit area at 50%. */
export const TILE_FAINT: Readonly<Record<'faint' | 'faint-dashed' | 'faint-fill', number>> = { faint: 0.4, 'faint-dashed': 0.5, 'faint-fill': 0.4 };
/** The dashed outline's dash and gap, as drawn. */
export const TILE_DASH = '2 2.5';

// ── the drawing file's helpers, number for number ────────────────────────────────────────────────────────────────
const n = (v: number): number => +v.toFixed(3);
/** A rounded rectangle, drawn clockwise from its top edge. */
export const rect = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${n(x + r)} ${y}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${x} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${y}Z`;
/** A circle, as two half-arcs. */
export const circle = (cx: number, cy: number, r: number): string => `M${n(cx - r)} ${cy}A${r} ${r} 0 1 0 ${n(cx + r)} ${cy}A${r} ${r} 0 1 0 ${n(cx - r)} ${cy}Z`;
/** A line. */
export const line = (x1: number, y1: number, x2: number, y2: number): string => `M${x1} ${y1}L${x2} ${y2}`;
/** An open polyline through x, y pairs. */
export const poly = (...p: number[]): string => 'M' + p.reduce((a: string, v, i) => a + (i % 2 ? ` ${v}` : (i ? 'L' : '') + v), '');
export const plus = (cx: number, cy: number, h: number): string => line(cx, cy - h, cx, cy + h) + line(cx - h, cy, cx + h, cy);
export const chevronRight = (x: number, cy: number, h = 2.5): string => poly(x, cy - h, x + h, cy, x, cy + h);
export const chevronDown = (cx: number, y: number, h = 2.5): string => poly(cx - h, y, cx, y + h, cx + h, y);

/** THE DRAWER'S ROWS THAT ARE NO COMPONENT, from the same approved file: the Queue's Theme row (a split disc, the mode
 *  pair), and its Docs rows, Usage panels (a frame showing a component, then its notes) and Style guides (swatches over
 *  type lines). */
export const ROW_TILES = {
  theme: [['stroke', circle(12, 12, 8)], ['fill', 'M12 4A8 8 0 0 1 12 20Z']],
  'usage-panels': [['stroke', rect(3, 4, 18, 16, 2)], ['stroke', rect(6, 7.5, 7, 4, 1.5)], ['stroke', line(6, 15, 18, 15)], ['stroke', line(6, 17.5, 13, 17.5)]],
  'style-guides': [['stroke', rect(4, 3, 16, 18, 2)], ['fill', rect(7, 6, 3, 3, 0.75)], ['fill', rect(10.5, 6, 3, 3, 0.75)], ['faint-fill', rect(14, 6, 3, 3, 0.75)], ['stroke', line(7, 13, 17, 13)], ['stroke', line(7, 16.5, 13, 16.5)]],
} as const satisfies Record<string, TileGlyph>;
export type RowTileName = keyof typeof ROW_TILES;
