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
 *  type lines).
 *
 *  #5381: the rows slice 3's drawings did not cover (Q5198.13, owner 2026-12-14: "#5381 draws them later, for owner
 *  approval"), drawn in the same language in `docs/superpowers/5381-glyphs/build-5381.mjs` on `claude/5381-glyph-drawings`:
 *  Set up file (a page with its corner turned, and a plus), a color collection (a frame of rows, a swatch and a name in
 *  each), any other collection (a name over a ruler), and the style kinds the slide-over lists: Color (a drop of paint),
 *  Effect (a card and its faint shadow), Grid (a frame and three faint columns) and Animation (an ease-in-out curve over
 *  faint axes). Text styles keep the board's T. Each line marked DRAFT waits for the owner's approval.
 *
 *  #5381 follow-up (owner answers 2026-12-15 on #5381): the collections redrawn to read as their value type first and
 *  collection second (Q5381.1), with drawings of their own for string and boolean collections (Q5381.3 B), in
 *  `docs/superpowers/5381-glyphs-2/build-5381b.mjs` on `claude/5381-collection-glyph-drawings`. Each is its type's mark
 *  in full ink, two swatches, a number sign, opening quotes, a check over a cross, with one faint card corner behind it,
 *  the set. And a Clean up mode (Q5381.5, for comparison with the `layers` stand-in): one column of a faint collection
 *  in full ink. */
/** The collection's faint card corner, behind each collection's mark: the same path in all four. */
const COLLECTION_CARD: TileLayer = ['faint', 'M9 3H19A2 2 0 0 1 21 5V15'];
export const ROW_TILES = {
  theme: [['stroke', circle(12, 12, 8)], ['fill', 'M12 4A8 8 0 0 1 12 20Z']],
  'usage-panels': [['stroke', rect(3, 4, 18, 16, 2)], ['stroke', rect(6, 7.5, 7, 4, 1.5)], ['stroke', line(6, 15, 18, 15)], ['stroke', line(6, 17.5, 13, 17.5)]],
  'style-guides': [['stroke', rect(4, 3, 16, 18, 2)], ['fill', rect(7, 6, 3, 3, 0.75)], ['fill', rect(10.5, 6, 3, 3, 0.75)], ['faint-fill', rect(14, 6, 3, 3, 0.75)], ['stroke', line(7, 13, 17, 13)], ['stroke', line(7, 16.5, 13, 16.5)]],
  setup: [['stroke', 'M14 3H7A2 2 0 0 0 5 5V19A2 2 0 0 0 7 21H17A2 2 0 0 0 19 19V8Z'], ['stroke', poly(14, 3, 14, 8, 19, 8)], ['stroke', plus(12, 14.5, 3)]], // DRAFT (#5381)
  'color-collection': [COLLECTION_CARD, ['fill', rect(3, 10, 7.5, 9, 2)], ['stroke', rect(11.5, 10, 6, 9, 2)]], // DRAFT (#5381)
  'number-collection': [COLLECTION_CARD, ['stroke', line(9, 7, 7, 21) + line(14.5, 7, 12.5, 21) + line(4, 11.5, 16.5, 11.5) + line(3.5, 16.5, 16, 16.5)]], // DRAFT (#5381)
  'string-collection': [COLLECTION_CARD, ['fill', circle(6.5, 16, 2.5)], ['stroke', 'M4 16A6 6 0 0 1 8.5 9'], ['fill', circle(13.5, 16, 2.5)], ['stroke', 'M11 16A6 6 0 0 1 15.5 9']], // DRAFT (#5381)
  'boolean-collection': [COLLECTION_CARD, ['stroke', poly(3.5, 10.5, 6.5, 13.5, 12, 7.5)], ['stroke', line(4, 15.5, 9.5, 21) + line(9.5, 15.5, 4, 21)]], // DRAFT (#5381)
  'paint-style': [['fill', 'M12 3L17.5 10.5A6.8 6.8 0 1 1 6.5 10.5Z']], // DRAFT (#5381)
  'effect-style': [['faint-fill', rect(7, 7, 14, 14, 3)], ['fill', rect(3, 3, 14, 14, 3)]], // DRAFT (#5381)
  'grid-style': [['stroke', rect(3, 3, 18, 18, 2)], ['faint-fill', rect(6, 6, 3, 12, 1)], ['faint-fill', rect(10.5, 6, 3, 12, 1)], ['faint-fill', rect(15, 6, 3, 12, 1)]], // DRAFT (#5381)
  'animation-style': [['faint', poly(4, 4, 4, 20, 20, 20)], ['stroke', 'M4 20A8 8 0 0 0 12 12A8 8 0 0 1 20 4']], // DRAFT (#5381)
  mode: [['faint', rect(3, 4, 18, 16, 2)], ['stroke', rect(9, 4, 6, 16, 1.5)]], // DRAFT (#5381)
} as const satisfies Record<string, TileGlyph>;
export type RowTileName = keyof typeof ROW_TILES;
