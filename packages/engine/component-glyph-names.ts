/**
 * THE NAMES OF THE GLYPHS COMPONENTS DRAW THEMSELVES, apart from the drawings (`component-glyphs.ts`), so a reader that
 * only asks "is this one of them" doesn't bundle the drawings and the icon set they borrow from (#4869). `COMPONENT_GLYPHS`
 * is keyed by this list, so a name here with no drawing, or a drawing with no name here, fails typecheck.
 */
export const COMPONENT_GLYPH_NAMES = [
  'spinner',
  'progress-arc-determinate-small',
  'progress-arc-determinate-medium',
  'progress-arc-indeterminate-small',
  'progress-arc-indeterminate-medium',
  'progress-ring-small',
  'progress-ring-medium',
  'progress-stop',
  'image-empty',
  'image-unavailable',
  'tooltip-arrow-down',
  'tooltip-arrow-up',
  'tooltip-arrow-start',
  'tooltip-arrow-end',
] as const;
export type ComponentGlyphName = (typeof COMPONENT_GLYPH_NAMES)[number];

/** Whether a component draws this glyph itself. Read from the list, never as an object's key: a brand glyph or map target
 *  may be named `constructor` (#4727). */
export const isComponentGlyph = (name: string): name is ComponentGlyphName => (COMPONENT_GLYPH_NAMES as readonly string[]).includes(name);
