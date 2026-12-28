/**
 * Prism3 engine — THE STYLE-GUIDE GROUPS (#2801, owner decisions Q378).
 *
 * The plugin's style-guide command draws one guide per variable family (`Style guide — <name>`) on
 * `↳ Primitive tokens` and `↳ Semantic tokens`. This table says which titled group each guide sits in when a
 * file is drawn fresh. It lives here, not in the plugin, so every surface reads one definition (decision 1).
 *
 * MAPPED GENERICALLY, NEVER BY A BRAND'S FAMILY NAMES (decision 1). A guide's group comes from three facts the
 * plugin reads off the variables, never from a ramp or role name:
 *   • its TIER: primitive (no variable in the guide aliases another) or semantic;
 *   • its TYPE: `color`, `dimension`, `borderWidth`, `opacity`, a font kind, `typography`, `shadow`, `gradient`;
 *   • for a semantic dimension, whether EVERY row is a radius (a corner, by scope or name).
 * So another brand's `accent` ramp lands in Palettes because it is a primitive color family, and an icon
 * family lands in Color when its variables are colors and in Space and size when they are sizes.
 *
 * A TYPE WITH NO GROUP IS DRAWN NOWHERE until this table gives it one.
 *
 * THE GRIDS & LAYOUTS PAGE HAS ONE SHEET (#4488; #3171, owner decisions Q3171.1–7): the grid styles, then the container
 * widths, in the `layout` tier the plugin draws on `↳ Grids & layouts`. A
 * container guide is one whose every variable is a `container/*` width, a fact the plugin reads off each name segment,
 * as it reads `inverse`.
 *
 * THE OVERVIEW (#4488, Q4488.1 C) is the brand at a glance, and comes first: before every other sheet, on the semantic page.
 * Its sections borrow their rows from the other guides, so it is told apart by its own type, `overview`.
 *
 * EVERY GROUP BUT EARLIER DOCS IS A SHEET (#4488), side by side on its page. On the semantic page Type, Space and size,
 * Shape and depth, and Motion follow the color sheets. A radius table sits with Shape and depth, and gradient styles with Color. Scrim and Veil have a sheet of their own, Overlays, after
 * Inverse color, so Color and Inverse color pair one to one (#2964, Q596 A). "Overlays" is DRAFT.
 * MODES (#4488, Q4488.4 A) shows the color roles in every mode and brand, which the sheets before it stop short of.
 *
 * INVERSE HAS ITS OWN GROUP (owner decision, 2026-10-19, superseding the second row of #2801 and #2818): each inverse
 * family is its own guide (the owner's change on #2801, 2026-10-16), and the inverse guides sit in a group of their
 * own, Inverse color.
 *
 * COLOR, INTERACTIVE COLOR AND INVERSE COLOR ARE SHEETS (#4488, owner decision 2026-12-22): the semantic color roles are
 * drawn on 2200px sheets, side by side, in place of the tables of Semantic colors and Inverse colors. `Earlier docs` holds the tables of the look
 * before that a designer changed by hand, and is always last (Q4488.6 A).
 *
 * PURE — no `node:*`, no I/O, no imports.
 */

export type StyleGuideTier = 'primitive' | 'semantic' | 'layout';

export interface StyleGuideGroup {
  /** Stable across runs: the plugin data a drawn group carries. Never shown. */
  id: string;
  tier: StyleGuideTier;
  /** The group's title as drawn (decision 2: a title, no description). */
  title: string;
}

/** In the order the groups stack down each page (Q378 Q2 A). */
export const STYLE_GUIDE_GROUPS: readonly StyleGuideGroup[] = [
  { id: 'overview', tier: 'semantic', title: 'Overview' },
  { id: 'palettes', tier: 'primitive', title: 'Palettes' },
  { id: 'dimensions', tier: 'primitive', title: 'Dimensions' },
  { id: 'primitive-fonts', tier: 'primitive', title: 'Fonts' },
  { id: 'semantic-colors', tier: 'semantic', title: 'Color' },
  { id: 'interactive-colors', tier: 'semantic', title: 'Interactive color' },
  { id: 'inverse-colors', tier: 'semantic', title: 'Inverse color' },
  { id: 'overlays', tier: 'semantic', title: 'Overlays' },
  { id: 'modes', tier: 'semantic', title: 'Modes' },
  { id: 'semantic-fonts', tier: 'semantic', title: 'Type' },
  { id: 'space-size', tier: 'semantic', title: 'Space and size' },
  { id: 'shape-depth', tier: 'semantic', title: 'Shape and depth' },
  { id: 'motion', tier: 'semantic', title: 'Motion' },
  { id: 'grids', tier: 'layout', title: 'Grids and layouts' },
  { id: 'earlier', tier: 'semantic', title: 'Earlier docs' },
];

/** The font-variable kinds, each its own guide, all in the tier's Fonts group. */
const FONT_TYPES = new Set(['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing']);

/** What a guide is, as the group rule reads it. */
export interface StyleGuideGuideFacts {
  type: string;
  tier: StyleGuideTier;
  /** Every row is a radius. Read for a semantic `dimension` guide only. */
  allRadius?: boolean;
  /** The guide's path has an `inverse` segment. Read for a semantic `color` guide only. */
  inverse?: boolean;
  /** The guide is the `interactive` family. Read for a semantic `color` guide only. */
  interactive?: boolean;
  /** The guide is the `scrim` or `veil` family (#2964). Read for a semantic `color` guide only. */
  overlay?: boolean;
  /** The guide shows the color roles in every mode and brand (#4488, #2807). Read for a semantic `color` guide only. */
  modes?: boolean;
  /** Every row is a `container/*` width (#3171). Read for a `dimension` guide only. */
  container?: boolean;
}

/**
 * The group a guide is drawn in on a fresh file, by type and tier, or null for a type with no group.
 *   • the overview's own sections: Overview;
 *   • color: Palettes (primitive) · Color (semantic) · Interactive color (semantic, the interactive family) · Inverse
 *     color (semantic, an inverse family) · Overlays (semantic, scrim and veil) · Modes (semantic, every mode and brand);
 *   • dimension, border width, opacity: Dimensions (primitive); semantic: Shape and depth for a border width or a guide
 *     of radii, Space and size for the rest (space, size, icon size, control, opacity);
 *   • a font kind: Fonts (primitive), Type (semantic); text styles: Type;
 *   • effect styles (`shadow`): Shape and depth; gradient styles (`gradient`): Color;
 *   • grid styles (`grid`) and a dimension guide of container widths, whatever its tier: Grids and layouts (#3171);
 *   • animation styles: Motion;
 *   • anything else (a later type): null.
 */
export const styleGuideGroupOf = (g: StyleGuideGuideFacts): string | null => {
  const primitive = g.tier === 'primitive';
  if (g.type === 'overview') return 'overview';
  if (g.type === 'grid' || (g.type === 'dimension' && g.container)) return 'grids';
  if (g.type === 'color') return primitive ? 'palettes' : g.modes ? 'modes' : g.inverse ? 'inverse-colors' : g.interactive ? 'interactive-colors' : g.overlay ? 'overlays' : 'semantic-colors';
  if (g.type === 'dimension' || g.type === 'borderWidth' || g.type === 'opacity') {
    if (primitive) return 'dimensions';
    return g.type === 'borderWidth' || (g.type === 'dimension' && g.allRadius) ? 'shape-depth' : 'space-size';
  }
  if (FONT_TYPES.has(g.type)) return primitive ? 'primitive-fonts' : 'semantic-fonts';
  if (g.type === 'typography') return 'semantic-fonts';
  if (g.type === 'shadow') return 'shape-depth';
  if (g.type === 'gradient') return 'semantic-colors';
  if (g.type === 'animation') return 'motion';
  return null;
};

export const styleGuideGroup = (id: string): StyleGuideGroup | undefined => STYLE_GUIDE_GROUPS.find((g) => g.id === id);
