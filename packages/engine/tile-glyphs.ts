/**
 * Prism3 engine — THE QUEUE TILES (#5198 slice 3, part of #4992): one hand-drawn monochrome glyph per component, the
 * tile a row in the plugin's Updates drawer draws beside the component's name, plus the drawer's three rows that are no
 * component (Theme, Usage panels, Style guides).
 *
 * THE DRAWINGS ARE THE OWNER'S (approved 2026-12-14 on #5198): drawn on branch `claude/5198-glyph-drawings`
 * (`docs/superpowers/5198-glyphs/build.mjs`, at 7ef32086a, which carries the owner's fix to Image's landscape line),
 * with the owner's picks among the second versions: Page nav, Field message and Accordion indicator take their second
 * version; Nav item, Veil and Focus ring keep their first. Every path below is that file's, ported by its own helpers
 * (`rect`, `circle`, `line`, `poly`, `plus`, `chevronRight`, `chevronDown` are its `R`, `C`, `L`, `P`, `plus`, `chevR`,
 * `chevD`, number for number), so the strings are byte-identical to what the owner reviewed. A drawing changes only
 * with the owner's approval: `lint-tile-glyphs.ts` holds each to a digest of the approved drawing and fails by name
 * when one moves.
 *
 * THE DRAWING LANGUAGE is the drawer's own (`glyph()` in `apps/studio/src/shell/dom.ts`): a 24-unit grid, a 1.5 stroke,
 * round caps and joins, `currentColor`. Each layer is one path and one ink:
 *   · `stroke`        the outline, full ink (the component itself);
 *   · `fill`          a solid shape in `currentColor`, no stroke;
 *   · `faint`         an outline at 40%: the context the component sits in (its row, its group, its page);
 *   · `faint-dashed`  a dashed faint outline, at 50% as drawn (Flush icon button's hit area, which has no fill);
 *   · `faint-fill`    a solid shape at 40% (Skeleton, and a dialog's scrim);
 *   · `cut`           an outline cut out of everything drawn (the check in a filled box);
 *   · `cut-fill`      a shape cut out of everything drawn (the label in Badge, Dialog and Veil).
 * A cut is a mask over the glyph, so it reads in either theme: what shows through is the tile behind it.
 *
 * WHY A TABLE HERE AND A FIELD ON EACH DEF. Each def names its tile (`ComponentDef.tileGlyph`, set from this table), so
 * the def carries its glyph as #5198 decided; the drawings stay together in the order the owner reviewed them, one
 * place to compare against the approved file. The table has no import, so the web studio can read it through
 * `@prism3/engine` without pulling in a definition.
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
const rect = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${n(x + r)} ${y}H${n(x + w - r)}A${r} ${r} 0 0 1 ${n(x + w)} ${n(y + r)}V${n(y + h - r)}A${r} ${r} 0 0 1 ${n(x + w - r)} ${n(y + h)}H${n(x + r)}A${r} ${r} 0 0 1 ${x} ${n(y + h - r)}V${n(y + r)}A${r} ${r} 0 0 1 ${n(x + r)} ${y}Z`;
/** A circle, as two half-arcs. */
const circle = (cx: number, cy: number, r: number): string => `M${n(cx - r)} ${cy}A${r} ${r} 0 1 0 ${n(cx + r)} ${cy}A${r} ${r} 0 1 0 ${n(cx - r)} ${cy}Z`;
/** A line. */
const line = (x1: number, y1: number, x2: number, y2: number): string => `M${x1} ${y1}L${x2} ${y2}`;
/** An open polyline through x, y pairs. */
const poly = (...p: number[]): string => 'M' + p.reduce((a: string, v, i) => a + (i % 2 ? ` ${v}` : (i ? 'L' : '') + v), '');
const plus = (cx: number, cy: number, h: number): string => line(cx, cy - h, cx, cy + h) + line(cx - h, cy, cx + h, cy);
const chevronRight = (x: number, cy: number, h = 2.5): string => poly(x, cy - h, x + h, cy, x, cy + h);
const chevronDown = (cx: number, y: number, h = 2.5): string => poly(cx - h, y, cx, y + h, cx + h, y);

/**
 * THE APPROVED DRAWINGS, by the name they were reviewed under, in the review page's order. A def names one with its
 * `tileGlyph`; where a def's id differs from the drawing's name, or two defs share one, `lint-tile-glyphs.ts` records
 * which and why.
 */
export const TILE_GLYPHS = {
  // Form controls: actions
  'button': [['stroke', rect(3, 8, 18, 8, 2)], ['stroke', line(9, 12, 15, 12)]],
  'icon-button': [['stroke', rect(5, 5, 14, 14, 3)], ['stroke', plus(12, 12, 3)]],
  'flush-icon-button': [['faint-dashed', rect(4, 4, 16, 16, 3)], ['stroke', plus(12, 12, 4.5)]],
  'toggle-button': [['fill', rect(3, 8, 18, 8, 2)], ['cut', poly(9.5, 12, 11.25, 13.75, 14.5, 10.25)]],
  'button-group': [['stroke', rect(2, 8, 9, 8, 2)], ['fill', rect(13, 8, 9, 8, 2)]],
  'segmented-control': [['stroke', rect(2, 7, 20, 10, 5)], ['fill', rect(4.5, 9.5, 8, 5, 2.5)]],
  'sign-in-button': [['stroke', 'M14 4H18A2 2 0 0 1 20 6V18A2 2 0 0 1 18 20H14'], ['stroke', line(4, 12, 14, 12)], ['stroke', poly(10, 8, 14, 12, 10, 16)]],
  'wallet-button': [['stroke', rect(3, 6, 18, 13, 2)], ['stroke', rect(15, 10, 6, 5, 1.5)], ['fill', circle(17.5, 12.5, 0.75)]],
  // Form controls: choice
  'checkbox-control': [['stroke', rect(5, 5, 14, 14, 2.5)], ['stroke', poly(8.5, 12, 11, 14.5, 15.5, 9.5)]],
  'checkbox-row': [['fill', rect(3, 8, 8, 8, 2)], ['cut', poly(5, 12, 6.5, 13.5, 9, 10.5)], ['stroke', line(14, 12, 21, 12)]],
  'checkbox-group': [['fill', rect(3, 4.5, 6, 6, 1.5)], ['stroke', line(12, 7.5, 21, 7.5)], ['stroke', rect(3, 13.5, 6, 6, 1.5)], ['stroke', line(12, 16.5, 19, 16.5)]],
  'radio-control': [['stroke', circle(12, 12, 7)], ['fill', circle(12, 12, 3)]],
  'radio-row': [['stroke', circle(7, 12, 4)], ['fill', circle(7, 12, 1.75)], ['stroke', line(14, 12, 21, 12)]],
  'radio-group': [['stroke', circle(6, 7.5, 3)], ['fill', circle(6, 7.5, 1.25)], ['stroke', line(12, 7.5, 21, 7.5)], ['stroke', circle(6, 16.5, 3)], ['stroke', line(12, 16.5, 19, 16.5)]],
  'switch-control': [['stroke', rect(3, 7, 18, 10, 5)], ['fill', circle(16, 12, 3)]],
  'switch-row': [['stroke', line(3, 12, 9, 12)], ['stroke', rect(12, 8, 10, 8, 4)], ['fill', circle(18, 12, 2)]],
  'tag': [['stroke', rect(3, 8, 18, 8, 4)], ['stroke', line(7, 12, 12, 12)], ['stroke', line(15, 10.5, 18, 13.5) + line(18, 10.5, 15, 13.5)]],
  'tag-group': [['stroke', rect(2, 4.5, 11, 6, 3)], ['stroke', rect(15, 4.5, 7, 6, 3)], ['stroke', rect(2, 13.5, 8, 6, 3)], ['stroke', rect(12, 13.5, 10, 6, 3)]],
  // Form controls: text entry
  'text-field': [['stroke', rect(3, 7, 18, 10, 2)], ['stroke', line(7, 10, 7, 14)]],
  'textarea': [['stroke', rect(3, 4, 18, 16, 2)], ['stroke', line(7, 8.5, 17, 8.5)], ['stroke', line(7, 12.5, 13, 12.5)], ['stroke', line(14.5, 17.5, 17.5, 14.5)]],
  'password-field': [['stroke', rect(3, 7, 18, 10, 2)], ['fill', circle(8, 12, 1.25)], ['fill', circle(12, 12, 1.25)], ['fill', circle(16, 12, 1.25)]],
  'search-field': [['stroke', rect(2, 7, 20, 10, 5)], ['stroke', circle(8.5, 11.5, 2.25)], ['stroke', line(10.2, 13.2, 12, 15)]],
  'card-number-field': [['stroke', rect(3, 5, 18, 14, 2)], ['stroke', line(3, 9.5, 21, 9.5)], ['stroke', line(7, 15, 10, 15)]],
  'code-input': [['faint', rect(2, 6, 5, 12, 1.5)], ['stroke', rect(9.5, 6, 5, 12, 1.5)], ['fill', circle(12, 12, 1.25)], ['faint', rect(17, 6, 5, 12, 1.5)]],
  'select': [['stroke', rect(3, 7, 18, 10, 2)], ['stroke', chevronDown(16, 11, 2)]],
  'slider': [['faint', line(3, 12, 21, 12)], ['stroke', line(3, 12, 7, 12)], ['fill', circle(11, 12, 3.5)]],
  'counter': [['stroke', circle(5.5, 12, 3.5)], ['stroke', line(4, 12, 7, 12)], ['stroke', line(12, 9.5, 12, 14.5)], ['stroke', circle(18.5, 12, 3.5)], ['stroke', plus(18.5, 12, 1.5)]],
  'field-label': [['stroke', line(3, 9, 12, 9)], ['stroke', line(16, 7, 16, 11) + line(14.27, 8, 17.73, 10) + line(14.27, 10, 17.73, 8)], ['faint', rect(3, 14, 18, 6, 2)]],
  // Field message: the second version (the owner's pick).
  'field-message': [['faint', rect(3, 3, 18, 7, 2)], ['stroke', circle(6, 16.5, 3)], ['stroke', line(6, 15, 6, 16.5)], ['fill', circle(6, 18.25, 0.6)], ['stroke', line(11.5, 16.5, 20, 16.5)]],

  // Navigation
  'link': [['stroke', line(9, 15, 15, 9)], ['stroke', 'M11 6L11.463 5.464A5 5 0 0 1 18.534 12.536L18 13'], ['stroke', 'M13 18L12.603 18.534A5.068 5.068 0 0 1 5.476 18.534A4.972 4.972 0 0 1 5.476 11.463L6 11']],
  'breadcrumbs': [['stroke', line(3, 12, 8, 12)], ['stroke', chevronRight(10.5, 12, 3)], ['stroke', line(16, 12, 21, 12)]],
  'breadcrumb-item': [['faint', chevronRight(2.5, 12, 2.5)], ['stroke', line(8, 12, 16, 12)], ['faint', chevronRight(19.5, 12, 2.5)]],
  'breadcrumb-separator': [['faint', line(2, 12, 7, 12)], ['stroke', chevronRight(10.5, 12, 3.5)], ['faint', line(17, 12, 22, 12)]],
  // Nav item: the first version (the owner's pick).
  'nav-item': [['fill', rect(6, 8.5, 12, 2.5, 1.25)], ['fill', rect(5, 16, 14, 2, 1)]],
  // Page nav: the second version (the owner's pick).
  'page-nav': [['faint', rect(2, 2.5, 20, 19, 2)], ['stroke', line(5, 7, 8, 7)], ['stroke', line(10.5, 7, 13.5, 7)], ['stroke', line(16, 7, 19, 7)], ['fill', rect(10, 9.5, 4, 2, 1)], ['faint', line(5, 15, 19, 15)], ['faint', line(5, 18.5, 14, 18.5)]],
  'tab': [['faint', line(2, 10, 5, 10)], ['stroke', line(9, 10, 15, 10)], ['fill', rect(8.5, 13.5, 7, 2, 1)], ['faint', line(19, 10, 22, 10)]],
  'tabs': [['stroke', line(3, 5.5, 7, 5.5)], ['stroke', line(10, 5.5, 14, 5.5)], ['stroke', line(17, 5.5, 21, 5.5)], ['fill', rect(2.5, 8, 5, 2, 1)], ['stroke', rect(3, 13, 18, 8, 2)]],
  'pagination': [['faint', poly(5, 9, 2.5, 12, 5, 15)], ['stroke', rect(8, 6, 8, 12, 2)], ['stroke', line(12, 9.5, 12, 14.5)], ['faint', poly(19, 9, 21.5, 12, 19, 15)]],
  'steps': [['fill', circle(4.5, 12, 2.5)], ['stroke', line(7.5, 12, 9, 12)], ['stroke', circle(12, 12, 2.5)], ['stroke', line(15, 12, 16.5, 12)], ['stroke', circle(19.5, 12, 2.5)]],
  'step-item': [['fill', circle(6, 9, 3)], ['stroke', line(11, 9, 21, 9)], ['stroke', line(3, 16.5, 10, 16.5)]],
  'menu': [['faint', rect(2, 3, 20, 18, 2)], ['faint', line(5.5, 7.5, 14, 7.5)], ['stroke', poly(5, 12, 6.5, 13.5, 9, 10.5)], ['stroke', line(11.5, 12, 15.5, 12)], ['stroke', chevronRight(17.75, 12, 2)], ['faint', line(5.5, 16.5, 12, 16.5)]],
  'accordion': [['stroke', line(3, 6, 13, 6)], ['stroke', chevronDown(18, 5, 2)], ['stroke', line(3, 10.5, 21, 10.5)], ['stroke', line(3, 15, 18, 15)], ['stroke', line(3, 19, 12, 19)]],
  // Accordion indicator: the second version (the owner's pick).
  'accordion-indicator': [['faint', rect(2, 7, 20, 10, 2)], ['faint', line(5, 12, 11, 12)], ['stroke', chevronDown(16.5, 10.5, 2.5)]],

  // Feedback
  'badge': [['fill', rect(5, 9, 14, 6, 3)], ['cut-fill', rect(8.25, 11.25, 7.5, 1.5, 0.75)]],
  'banner': [['faint', line(2, 3.5, 14, 3.5)], ['stroke', rect(2, 7, 20, 10, 2)], ['fill', circle(6, 12, 1.5)], ['stroke', line(9.5, 12, 18, 12)], ['faint', line(2, 20.5, 17, 20.5)]],
  'toast': [['faint', line(4, 5, 20, 5)], ['faint', line(4, 9, 15, 9)], ['stroke', rect(4, 13, 16, 7, 2)], ['fill', circle(7.5, 16.5, 1.25)], ['stroke', line(10.5, 16.5, 16.5, 16.5)]],
  'progress': [['stroke', rect(3, 10.5, 18, 3, 1.5)], ['fill', rect(3, 10.5, 10, 3, 1.5)]],
  'spinner': [['faint', circle(12, 12, 8)], ['stroke', 'M12 4A8 8 0 0 1 20 12']],
  'skeleton': [['faint-fill', circle(6.5, 8, 3.5)], ['faint-fill', rect(12, 5.5, 9, 2.5, 1.25)], ['faint-fill', rect(12, 9.5, 6, 2.5, 1.25)], ['faint-fill', rect(3, 14.5, 18, 2.5, 1.25)], ['faint-fill', rect(3, 18.5, 12, 2.5, 1.25)]],

  // Overlays
  'dialog': [['faint-fill', rect(2, 3, 20, 18, 2)], ['fill', rect(5.5, 6.5, 13, 11, 2)], ['cut-fill', rect(8, 9, 6, 1.5, 0.75)], ['cut-fill', rect(12.5, 13, 3.5, 2, 1)]],
  'popover': [['faint', rect(2, 16, 8, 5, 1.5)], ['stroke', rect(6, 3, 16, 10, 2)], ['stroke', line(9, 6.5, 18, 6.5)], ['stroke', line(9, 9.5, 15, 9.5)]],
  'tooltip': [['stroke', 'M6 3H18A2 2 0 0 1 20 5V9A2 2 0 0 1 18 11H13.5L12 13L10.5 11H6A2 2 0 0 1 4 9V5A2 2 0 0 1 6 3Z'], ['stroke', line(8, 7, 16, 7)], ['faint', rect(8, 16, 8, 5, 1.5)]],

  // Media
  'avatar': [['stroke', circle(12, 12, 9)], ['stroke', circle(12, 10, 3)], ['stroke', 'M6.5 18.2A6.5 6.5 0 0 1 17.5 18.2']],
  // Image: the landscape line ends on the frame (the owner's fix, 2026-12-14).
  'image': [['stroke', rect(3, 4, 18, 16, 2)], ['stroke', poly(3, 16, 8, 11, 13, 16, 15, 14, 20.414, 19.414)], ['stroke', circle(15.5, 8.5, 1.5)]],
  'icon': [['stroke', 'M12 17.75L5.828 20.995L7.007 14.122L2.007 9.255L8.907 8.255L11.993 2.002L15.079 8.255L21.979 9.255L16.979 14.122L18.158 20.995Z']],
  'provider-logo': [['stroke', circle(9.5, 12, 5)], ['stroke', circle(14.5, 12, 5)]],
  // Veil: the first version (the owner's pick), a solid lower half, so no fade.
  'veil': [['stroke', rect(3, 4, 18, 16, 2)], ['faint', poly(3, 13, 8, 8.5, 13, 13)], ['fill', 'M3 13H21V18A2 2 0 0 1 19 20H5A2 2 0 0 1 3 18Z'], ['cut-fill', rect(6, 15.75, 9, 1.5, 0.75)]],

  // Layout
  'divider': [['faint', line(3, 6, 15, 6)], ['stroke', line(2, 12, 22, 12)], ['faint', line(3, 18, 17, 18)]],
  'list': [['fill', circle(4.5, 6, 1.25)], ['stroke', line(8.5, 6, 20, 6)], ['fill', circle(4.5, 12, 1.25)], ['stroke', line(8.5, 12, 18, 12)], ['fill', circle(4.5, 18, 1.25)], ['stroke', line(8.5, 18, 20, 18)]],
  'list-item': [['fill', circle(4.5, 7, 1.25)], ['stroke', line(8.5, 7, 20, 7)], ['stroke', line(8.5, 11.5, 16, 11.5)], ['faint', circle(4.5, 17.5, 1.25)], ['faint', line(8.5, 17.5, 19, 17.5)]],
  // Focus ring: the first version (the owner's pick).
  'focus-ring': [['stroke', rect(2.5, 6, 19, 12, 4)], ['faint', rect(5.5, 9, 13, 6, 2)]],
} as const satisfies Record<string, TileGlyph>;
export type TileGlyphName = keyof typeof TILE_GLYPHS;

/** THE DRAWER'S ROWS THAT ARE NO COMPONENT, from the same approved file: the Queue's Theme row (a split disc, the mode
 *  pair), and its Docs rows, Usage panels (a frame showing a component, then its notes) and Style guides (swatches over
 *  type lines). */
export const ROW_TILES = {
  theme: [['stroke', circle(12, 12, 8)], ['fill', 'M12 4A8 8 0 0 1 12 20Z']],
  'usage-panels': [['stroke', rect(3, 4, 18, 16, 2)], ['stroke', rect(6, 7.5, 7, 4, 1.5)], ['stroke', line(6, 15, 18, 15)], ['stroke', line(6, 17.5, 13, 17.5)]],
  'style-guides': [['stroke', rect(4, 3, 16, 18, 2)], ['fill', rect(7, 6, 3, 3, 0.75)], ['fill', rect(10.5, 6, 3, 3, 0.75)], ['faint-fill', rect(14, 6, 3, 3, 0.75)], ['stroke', line(7, 13, 17, 13)], ['stroke', line(7, 16.5, 13, 16.5)]],
} as const satisfies Record<string, TileGlyph>;
export type RowTileName = keyof typeof ROW_TILES;
