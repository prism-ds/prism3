/**
 * BRAND MATERIALIZATION OF A COMPONENT DEF (#1163, #1605, #1608) — the brand levers a def is resolved
 * against BEFORE projection, so `figmaAnatomySet` itself stays brand-agnostic (`anatomy-figma.ts`'s
 * `applyControlShape`, `applyWeightIntent` and `applyOutlineInteraction` headers).
 *
 * Three levers, all read off the ONE persisted `BrandInput` the caller already restored:
 *
 *   · `icons` (#3076) — the brand icon map: which brand icon stands in for each Prism3 icon, applied first (`icon-map.ts`).
 *   · `controlShape` (#1163) — the corner a pill brand builds its controls with.
 *   · `fieldStyle` (#2695) — the edge every field draws: the outline box, or one line under the value.
 *   · `searchFieldStyle` (#2888) — the search field's own edge, which follows `fieldStyle` unless the brand sets it apart.
 *   · `tagStyle` (#2887) — the shape every tag draws: the pill, or one line under the tag.
 *   · `dialogTitleSize` (#2958) — the title size of every dialog: the large, medium or small label rung.
 *   · `bannerStyle` (#2924) — the surface every banner draws: the tone's tint, or the page color with the tone edge.
 *   · weight availability (#1605, the runtime half of #1602) — which body weight roles the brand
 *     ships. Without it, `field-label` on a Ref Legacy file (`body: [default, emphasis]`) projects
 *     `body/<size>/strong`, a text style Ref Legacy never emits, and every bold member misses its style.
 *   · `outlineInteraction` (#1608) — which family carries an outline/text hover fill. Without it, a
 *     `solid-tint` or `none` brand builds `button` binding `interactive.<c>.overlay.*`, a wash that
 *     brand never emits: 96 misses on `container.fills` in the owner's Ref Legacy file.
 *   · `density` (the spacing model, 2026-09-29) — a def states its padding and gaps at comfortable, and
 *     a compact or spacious brand moves each one step along the space ladder (`applySpacingDensity`). The
 *     same brand heights also give Tag its floor, 1.5 × the height (`applyMinWidthRatio`).
 *
 * The second and third come off the brand's RESOLVED theme, built once: `brandTheme` is where the lever
 * defaults are filled in (`outlineInteraction` → `overlay-neutral`), so reading the raw input would
 * restate a default the engine already owns.
 *
 * WHY A MODULE AND NOT TWO LINES IN `main.ts`: `main.ts` calls `figma.showUI` at module scope, so it
 * cannot be imported by a test, and a gate on its source text can see that a call EXISTS but not what
 * it does. Here the behavior is importable, so `test-write-components.ts` builds `field-label` and
 * `button` through this function against real brands and reads the result back from the host shim.
 *
 * `null` (no persisted brand, or a read the caller caught) is the identity on every lever: `rounded`,
 * `DEFAULT_WEIGHT_AVAILABILITY` and `overlay-neutral`, so a themeless file builds byte-identically to
 * before. A persisted brand whose theme fails to build falls back the same way here, for the readers. What WRITES
 * components asks `brandFault` first and refuses (#6076): the raw settings still come from the brand, so the set would be
 * half the brand's and half the defaults.
 */
import { applyIconMap, applyControlShape, applyFieldStyle, fieldStyleFor, applyTagStyle, applyDialogTitleSize, applyBannerStyle, applyCurrentIndicator, applyWeightIntent, applyOutlineInteraction, applyExactColor, applyButtonLayout, applySpacingDensity, applyMinWidthRatio, DEFAULT_WEIGHT_AVAILABILITY, DEFAULT_BUTTON_LAYOUT, type WeightAvailability, type ButtonLayout, type ComponentDef } from '@prism3/engine/components';
import { componentDefs, resolveComponentSizes, applySizePlan, type SizePlan } from '@prism3/engine/components';
import { componentSizes, sizeRefPx, SPACE_BASE, type SizeStep, type Density, brandTheme, exactColorSets, weightAvailability, type BrandInput, type Theme } from '@prism3/engine';

/** #4237: how many times `brandLevers` has built a brand's theme in this process, so a test can hold "once per run" by a
 *  count, not by how the caller is spelled. Read-only outside this module. */
let leverBuilds = 0;
export const brandLeverBuilds = (): number => leverBuilds;

/** The theme-derived levers, off ONE `brandTheme` call — or the defaults when there is no usable brand. */
const brandLevers = (input: BrandInput | null): { avail: WeightAvailability; outline: Theme['outlineInteraction']; sizes: SizeStep[]; density: Density; exact: readonly string[] } => {
  // THE DEFAULT DENSITY'S HEIGHTS when there is no usable brand (#1667): the button floor applies to every
  // brand at the default multiplier, so a themeless build still gets one, at the default ladder.
  const fallback = { avail: DEFAULT_WEIGHT_AVAILABILITY, outline: 'overlay-neutral' as const, sizes: componentSizes('comfortable', SPACE_BASE), density: 'comfortable' as Density, exact: [] };
  if (!input) return fallback;
  try {
    leverBuilds++;
    const theme = brandTheme(input);
    // `solid-tint` binds the tinted-wash VARIABLE (#1614, #1646): the opacity step the engine chose for this
    // brand lives in that variable's value, so nothing brand-specific rides on the def beyond the lever.
    return { avail: weightAvailability(theme.typography), outline: theme.outlineInteraction, sizes: theme.dims.sizes, density: theme.dims.density, exact: exactColorSets(theme) };
  } catch { return fallback; }
};

/** #6076: why this brand can't be built from, in the engine's words, or null. No brand is no fault: a file with none builds
 *  from the defaults. */
export const brandFault = (input: BrandInput | null): string | null => {
  if (!input) return null;
  try { brandTheme(input); return null; } catch (e) { return (e as Error)?.message || String(e); }
};
/** DRAFT, for the owner (#6076). `unread`: a brand saved in a form this plugin doesn't know, in the words Clean up uses. */
export const BRAND_COPY = {
  unread: "Nothing was changed, because this file's brand was saved by a Prism3 build this plugin can't read. Update the plugin, then try again.",
fault: "Nothing was changed, because Prism3 can't use the brand saved in this file. Open Start, choose a brand and run Update file with Theme checked, then try again.",
} as const;

/** The weight roles a brand ships per type category, or the defaults when there is no usable brand. */
export const brandWeightAvailability = (input: BrandInput | null): WeightAvailability => brandLevers(input).avail;

/** The brand's button settings (#1667, and #1752's label weight), off the raw input like `controlShape`, defaults filled in. */
export const brandButtonLayout = (input: BrandInput | null): ButtonLayout => ({
  icons: input?.buttonIcons ?? DEFAULT_BUTTON_LAYOUT.icons,
  content: input?.buttonContentSize ?? DEFAULT_BUTTON_LAYOUT.content,
  minWidthMultiplier: input?.buttonMinWidthMultiplier ?? DEFAULT_BUTTON_LAYOUT.minWidthMultiplier,
  labelWeight: input?.buttonLabelWeight ?? DEFAULT_BUTTON_LAYOUT.labelWeight,
  textHover: input?.buttonTextHover ?? DEFAULT_BUTTON_LAYOUT.textHover,
  borderWeight: input?.buttonBorderWeight ?? DEFAULT_BUTTON_LAYOUT.borderWeight,
});

/** `def` resolved against the brand: corner shape, then the field style (#2695 — after the corner, which it squares
 *  on a field; the search field's own, #2888, through `fieldStyleFor`), then the tag style (#2887 — after the corner too, which it squares on a tag), then the dialog title size (#2958 — one
 *  text-style ref on Dialog, before weight intent so its role is resolved like any other), then the banner style (#2924 —
 *  Banner's four fill refs; before the outline hover family, which leaves those refs alone), then weight intent (#1605's owner-locked order), then
 *  the outline hover family (#1608 — independent of the other two: it touches only `color.*` refs), then
 *  the exact brand color (#5976 — the filled button's edge and the selected controls' own fills, `color.*` refs too), then
 *  the spacing density (the spacing model — it touches only the `space.*` refs `densitySpacing` names), then
 *  the button layout (#1667 — it touches the button family's geometry, its label type refs (#1752) and its two
 *  medium content refs, and reads the visual padding and gap AFTER density has moved them), then the ratio
 *  floor (Tag's minimum width, from the brand's heights). */
export const materializeForBrand = (def: ComponentDef, input: BrandInput | null): ComponentDef => materializerFor(input)(def);

/** `materializeForBrand` for many defs over one brand (#2909's due check materializes every def the file holds): the
 *  brand's theme is built once, not once a def. */
export const materializerFor = (input: BrandInput | null): ((def: ComponentDef) => ComponentDef) => {
  const { avail, outline, sizes, density, exact } = brandLevers(input);
  const plan = sizePlanFor(input);
  return (def) => applyMinWidthRatio(applyButtonLayout(
    applySpacingDensity(applyExactColor(applyOutlineInteraction(applyWeightIntent(applyCurrentIndicator(applyBannerStyle(applyDialogTitleSize(applyTagStyle(applyFieldStyle(applyControlShape(applyIconMap(applySizePlan(def, plan), input?.icons), input?.controlShape ?? 'rounded'), fieldStyleFor(def, input)), input?.tagStyle ?? 'pill'), input?.dialogTitleSize ?? 'large'), input?.bannerStyle ?? 'tinted'), input?.currentIndicator ?? 'full'), avail), outline), exact), density),
    brandButtonLayout(input), sizeRefPx(sizes)), sizeRefPx(sizes));
};

/** The Sizes setting (#5556) resolved over the catalog, or `null` (every size) with no setting or an invalid one, which
 *  falls back like an untrusted theme read above. */
export const sizePlanFor = (input: BrandInput | null): SizePlan | null => {
  if (!input?.componentSizes) return null;
  try { return resolveComponentSizes(input.componentSizes, componentDefs); } catch { return null; }
};
