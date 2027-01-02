/**
 * `@prism3/engine` — THE ENGINE'S PUBLIC ENTRY FOR THE SURFACES (#3698 F4, R5 item 3).
 *
 * The studio (`apps/studio`) and the plugin (`apps/plugin`) import the engine through five entries and nothing
 * else; `lint-engine-facade.ts` fails a deep path (`@prism3/engine/theme`) or a relative one into this package.
 * A file move or split inside the engine then edits one of these five files and no surface.
 *
 *   `@prism3/engine`             this file — the token core: theme, color, modes, tree, scale, levers, design.md,
 *                                the component rename record, and the file-scan review (#2075 S2). Web-safe: no module here defines a component or
 *                                imports the projector, so the web studio imports it without pulling in a
 *                                definition (`vercel-ignore-check.mjs`). The rename record (`component-renames.ts`,
 *                                data with no imports) sits here, not in `/components`, for two readers that must
 *                                not reach the projector: the plugin's MCP paste steps (`reactions.ts`), which
 *                                `mcp-paste.ts` serves `anatomy-figma` as one lifted function, and the studio's
 *                                typecheck, which reaches `apps/plugin/src/executor-reach.ts`.
 *   `@prism3/engine/components`  `index-components.ts` — the definitions, their schema, the Figma projector and
 *                                its readback. Kept out of the web bundle by name (`test-shell-imports.ts`).
 *   `@prism3/engine/figma`       `index-figma.ts` — the plugin's writers: write plans, Figma emitters, readback,
 *                                file facts, and the variable and style rename records. None is in the web bundle.
 *   `@prism3/engine/harness`     `index-harness.ts` — node-only helpers for the surfaces' tests and gates (fixtures
 *                                read from disk, the MCP server's identity, the comparison base). Never bundled.
 *   `@prism3/engine/paste`       `index-paste.ts` — the CLI and MCP paste shell, a plan turned into plugin JS for
 *                                `figma_execute` (#5000). For `apps/plugin/mcp-paste.ts` and its tests; never under a
 *                                bundled root, so no payload template reaches a plugin bundle.
 *
 * Each entry re-exports, by name, only what a surface uses: no `export *`, so the list is the seam. Adding a
 * name is a one-line edit in its entry's file. The engine's own modules never import an entry; they import each
 * other directly. The deep subpaths stay in `package.json` `exports` for the engine's own tools and `tools/`, which
 * are not surfaces.
 *
 * Re-exports only, no code. With `sideEffects: false` in `package.json`, a bundler drops a re-exported module that
 * a bundle uses nothing from, so a surface bundle holds the same modules as when it imported them by path.
 */
export {
  ALL_MODES, CAPTION_SIZE_FLOOR, DISPLAY_VARIANTS, EASING_ROLE_DEFAULTS, GLASS_ROLE_NAME, HEADING_SIZE_FLOOR,
  LETTER_SPACING_KEYS, LETTER_SPACING_LADDER, LINE_HEIGHT_KEYS, LINE_HEIGHT_LADDER, LOOP_ROLES,
  OUTLINE_WASH_DEFAULTS, OUTLINE_WASH_STEPS, PAGE_MIN_L, PER_MODE_SIZE_GROUPS, REQUIRED_WEIGHT_ROLES, SHIPPED_GLASS_ROLE,
  SPIN_ROLE, SWEEP_ROLE, TRACKING_SHIFT_KEYS, TYPE_LINK_ALWAYS, TYPE_LINK_DEFAULT, TYPE_LINK_REQUIRED, UNDERLINE_BOUNDS, UNDERLINE_ON_DEFAULT,
  brandTheme, defaultTypeMode, derivedRungFor, isReservedPalette, refLegacyThemeFrom, normalizeDisabledStrategy, shiftRung, typefaceSlug, followedGroup,
  weightAvailability,
} from './theme';
export type {
  BrandInput, FacePin, GlassRoleInput, GradientInput, LayoutAxis, OutlineHoverFill, OutlineWash, PerModeSizeGroup,
  RaisedSurface, ResolvedGradient, ScrimStrength, InteractiveGround, InteractiveBorder, Theme, TypeComposite, TypographyInput,
} from './theme';
export {
  ACHROMATIC_C, composite, contrast, fitSrgb, floorRatio, formatRatio, hex, hexToRgb, oklchToRgb, rgbToOklch, storedOklch,
} from './color';
export type { RGB } from './color';
export { addBrand, addBrandAsModes, brandHighContrastModes, brandModeName, brandModeSlug, brandPaletteName, droppedSet, fileBrandSlug, modesAsBrands } from './brand-mode';
export type { BrandModes, DroppedField, ModeSetting } from './brand-mode';
export { shadowColorIn } from './theme-shadow';
export { scriptSizesOf, scriptWeightIn, scriptsOf } from './script-type';
export { BUILTIN_MODES, GROUND_INPUT, focusRingGrounds, contrastChecks, contrastOnSurface, exactColorSets, shownColors, outlineFillRole, resolveAllModes, withIconTwins } from './modes';
export type { ContrastCheck, ModeResult, PrimitiveRef } from './modes';
export { buildTree, deref, familyOf, numOf, pxOf, remPxOf, subNode } from './tree';
export type { TreeNode } from './tree';
export { drawPicture, pictureVarNames, pictureVars } from './picture-draw';
export type { PictureNode } from './picture-draw';
export {
  DEFAULT_MIN_WIDTH_MULTIPLIER, ICON_SIZES, SPACE_BASE, buttonMinWidth, componentSizes, controlRadius,
  densitySpacingStep, sizeRefPx,
} from './scale';
export type {
  BannerStyle, ButtonBorderWeight, ButtonContentSize, ButtonIcons, ButtonLabelWeight, ButtonTextHover, ControlShape, CurrentIndicator,
  Density, DialogTitleSize, FieldStyle, RadioDotShare, SearchFieldStyle, SizeStep, TagStyle,
} from './scale';
export { CONTRACT_VERSION, ENGINE_VERSION } from './version';
export { KNOWN_WEIGHTS, faceLacks, knownCutsOf, knownWeightsOf, nearestCut, nearestWeight } from './face-weights';
export type { FaceCut } from './face-weights';
export { leverManifest } from './levers';
// The motion editor's read model (#4571): the Studio Motion page's pickers, "used by" lists and advisories.
export { EVEN_EXIT_PRESETS } from './theme-motion';
export { reducedEasingRole, reducedKeepsDelay } from './theme-motion';
export { durationTargetsFor, easingSourceOf, patternsReachedBy, presetAdvisories, presetSlotTargets, slotPathsOf } from './motion-editor';
export type { EasingSource, PresetAdvisory, SlotTarget } from './motion-editor';
// The motion previews (#4571 PR 3): a spring as the CSS `linear()` curve a preview plays it on, the patterns' track key.
export { springLinearEasing } from './spring';
export { MOTION_PATTERNS, PATTERNS_WITHOUT_COMPONENT, reducedKindOf, trackKey, motionRepairWords, motionRepairLooks } from './motion-patterns';
// The track editor (#4571 PR 5): what a track override may set, from the lists `resolvePatterns` checks.
export { trackTargets } from './motion-editor';
export { motionOnPhone, phoneSlotTargets } from './motion-editor';
// The curve editor (#4571 PR 6): the engine's motion checks, run before a write.
export { motionRefusal } from './motion-editor';
// Motion's named feels (#5484): the one table of them, the one a brand matches, and a brand with one applied.
export { MOTION_FEELS, feelOf, feelOwnsMove, withFeel } from './motion-editor';
// The "everywhere" write (#4571 PR 5): each preset half's default slots, so a lever change writes only what moves.
export { MOTION_PRESET_DEFAULTS, exitStepOf } from './theme-motion';
export type { MotionPattern, MotionTrack } from './motion-patterns';
export type { Lever } from './levers';
// #5985: a stored brand in an older shape, repaired at load by every surface that reads one. New input never passes through it.
export { repairStoredBrand } from './stored-brand';
export type { StoredRepair } from './stored-brand';
// Q-HC2: a stored brand's custom mode moved off a generated high-contrast name, at load. New input never passes through it.
export { renameClashingModes } from './mode-clash';
export type { ModeRename } from './mode-clash';
export { parseDesignMd, toDesignMd } from './design-md';
export { idFromName, isStandardDesignMd, parseStandardDesignMd, standardToBrandInput } from './standard-design-md';
export { resolveHexAnchors } from './hex-anchors';
export { assertBrandSettings, withoutBlanks } from './brand-shape';
export { assertOverrideNames } from './override-names';
export {
  PERSIST_VERSION, UnrecognizedPersistedInputError, deserializeBrandInput, serializeBrandInput,
} from './persist-input';
export { resolvePreview } from './resolve-preview';
export type { ResolvedPreview } from './resolve-preview';
export { autoPlaceStep } from './ramp';
export { isInverseRole } from './inverse-roles';
export { TRAITS, TRAIT_OPPOSITES, resolveVocabulary } from './vocabulary';
export { colorVariablesOutOfOrder } from './color-order';
export { buildBase, buildOverlaySet, mediaOverlayFiles, stripExtensions, treeBrands } from './emit-dtcg-overlay';
// The shadcn/ui and Tailwind themes for a brand in view: one pure projector, the one regen runs too (`web-themes.ts`).
export { webThemeHandoff, shadcnFiles, tailwindFiles, lightOnlyNote, brandSlug, type WebThemeFile } from './web-themes';
export { BUTTON_SPACING } from './button-spacing';
export { default as EXAMPLE_BRANDS_JSON } from './schema/example-brands.json';
export { EXAMPLE_DESCRIPTIONS } from './example-registry';
export {
  combineOf, COMPONENT_RENAMES, coordKey, coordPairs, currentDefId, formerDefIds, ledgerForMember, partRenames, renameCoordinate, renameProperty,
  slotMigrationOf, slotTextMigrationOf, nestTextCarriesOf, keptSwitch, keptAxisValue,
} from './component-renames';
export { sourceIdOf } from './rtl-source-id';
export { currentRtlComponents } from './rtl-components';
export { DEF_RENAMES, type DefRename } from './def-renames';
export type { ComponentRename } from './component-renames';
// The component-defs export's file names (#3429): no imports, so the web lists them before it loads the definitions.
export { componentDefsFileNames } from './component-defs-names';
// The file-scan review (#2075 S2): a facts report read into the seed, then the review model a designer confirms or
// corrects (`file-review.ts`, S1). Pure and node-free, so the web studio reviews an imported report the plugin saved.
export { FACTS_FORMATS_READ, FILE_FACTS_FORMAT, requireFactsFormat } from './file-facts';
export type { FileFactsReport, FactsScope } from './file-facts';
export { seedFromFacts } from './file-seed';
export type { ActionPalette, ColorCandidate, Families, FileColor, FileSeed } from './file-seed';
export {
  BAND_CAPS, BAND_LABEL, EVIDENCE_SOURCE, FILE_REVIEW_FORMAT, NO_EVIDENCE, PICK_ORDER, acceptAll, canUse, changePick, checkDraft,
  confirmPick, confirmedInput, layersLabel, openPicks, reviewDesignMd, reviewFromSeed, reviewSidecar,
} from './file-review';
export type { Band, DraftCheck, EvidenceLine, PickClass, PickKey, PickState, Review, ReviewPick, Section } from './file-review';
// The Updates drawer's row tiles (#5198 slice 3): the drawer's rows that are no component, and the inks the renderer
// draws. Data with no imports, so the web-safe entry carries it; each def's own tile comes through the catalog.
export { ROW_TILES, TILE_DASH, TILE_FAINT } from './tile-draw';
export type { RowTileName, TileGlyph, TileInk, TileLayer } from './tile-draw';
export { MATCH_SETTINGS, matchPlaces, matchValue, roleGives } from './remap-match';
export type { Candidate, EffectSetting, FoundValue, Match, MatchSettings, MatchTargets, MatchUse, Modes, Split, TargetCollection, TargetEffectStyle, TargetTextStyle, TargetVariable, TextSetting } from './remap-match';
// Docs' list of style guide sheets, by their titles (#4882).
export { STYLE_GUIDE_GROUPS } from './style-guide-groups';
