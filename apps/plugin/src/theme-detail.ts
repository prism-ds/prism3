/**
 * #5198 slice 2 — what Theme would change, as the main thread posts it on `file-due` (`theme-record.ts` works it out).
 * Its own module with no imports, so the panel's code can name these types without pulling the plugin's writers into its
 * build or its typecheck.
 */
/** A value's kind: a color (`#rrggbb` or `#rrggbbaa`), a number, or a string (a font family, a cut, an easing curve). */
export type ValueKind = 'c' | 'n' | 's';
/** The style kinds Theme writes, in the order the slide-over lists them (Figma's own: Text, Color, Effect, Grid). */
export const STYLE_KINDS = ['text', 'paint', 'effect', 'grid', 'animation'] as const;
export type StyleKind = (typeof STYLE_KINDS)[number];
/** One changed or added value in a collection. `mode`: the first mode in which it changed (Q5198.1), the pair shown;
 *  `others`: the other modes in which it changed, in the collection's order. `from` is null when it was Added. */
export type DetailRow = { readonly name: string; readonly status: 'changed' | 'added'; readonly kind: ValueKind;
  readonly mode: string; readonly others: readonly string[]; readonly from: string | null; readonly to: string };
export type DetailStyle = { readonly name: string; readonly status: 'changed' | 'added' };
/** What Theme would change, by collection and by style kind, each listing only what moved; `total` is how many variables
 *  (or styles) it holds now. Empty lists are left out. */
export type ThemeDetail = {
  readonly collections: readonly { readonly name: string; readonly total: number; readonly rows: readonly DetailRow[] }[];
  readonly styles: readonly { readonly kind: StyleKind; readonly total: number; readonly rows: readonly DetailStyle[] }[];
};

