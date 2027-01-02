/**
 * `@prism3/engine/figma` — the plugin's writers: write plans, Figma emitters, readback, file facts, and the variable
 * and style rename records an update applies (#3698).
 * Every module here is plugin-side; none is in the web bundle. The entry map and the rule are in `index.ts`.
 */
export {
  buildBrandVarPlan, buildFloatWritePlan, buildFontVarPlan, buildGridStylePlan, buildMotionVarPlan, buildStylesPlan, buildTextStylePlan,
  buildWritePlan, figmaLayered,
} from './write-plan';
export type {
  FigmaLayered, FloatCollectionPlan, GradientTransform, GridStylePlan, Rgba, StylesPlan, TextStylePlan, VarCollectionPlan,
  WritePlan,
} from './write-plan';
export { BRAND_COLLECTION, brandInternalModes } from './emit-figma-brand';
export { CORE_COLLECTION, UNSCOPED_TYPES, buildFigmaColor } from './emit-figma-color';
export { ANIMATION_STYLE_SEPARATOR, ANIMATION_STYLE_SWITCHES, FORMER_ANIMATION_STYLE_SEPARATOR, STATE_PATTERNS, TRAVEL_GUIDE_ONLY_WHY, DRAW_GUIDE_ONLY_WHY, animationGuideOnlyRows, animationReducedWords, animationStyleName, buildAnimationStylesPlan, formerAnimationStyleName, presetVariable } from './figma-animation-styles';
export type { AnimationEntryKind, AnimationEntryRow, AnimationStyleRow, AnimationStylesPlan } from './figma-animation-styles';
export type { FigmaEasing } from './emit-figma-color';
export { buildFigmaScript, buildFigmaTextStyles, darkHasOwnType, typeLeftBehind, SCRIPT_COLLECTION } from './emit-figma-font';
export type { FigmaEffect } from './emit-figma-styles';
export { verifyFloatReadback, verifyMotionReadback, verifyReadback, verifyStylesReadback, verifyTypographyReadback } from './read-back';
export { treeBuilds, withSharedTree } from './tree';
export type { DeclaredModesInput, ReadValue, ReadbackSnapshot, ReadbackVerdict } from './read-back';
export {
  COLLECTION_RENAMES, composeVariableRenames, deriveVariableRenames, isRefusal, openMigration, planCollectionRenames,
  floatOf, renameCollections, renameMap, renameVariables, sliceGroupOf, validateRenameMap,
} from './rename-map';
export type { MaterializationStep, Migration, Named, RenameMap } from './rename-map';
export { MATERIALIZATION_RENAMES, STYLE_RENAMES, planStyleRenames } from './materialization-renames';
export type { StyleRenameStep, StyleRule } from './materialization-renames';
export { axisSource, coreGroupOf, inAxis, ownedCoreGroup, rootOf, tailOf } from './figma-names';
export { STYLE_GUIDE_GROUPS, styleGuideGroup, styleGuideGroupOf } from './style-guide-groups';
export { FACTS_FORMATS_READ, FILE_FACTS_FORMAT, ScopeError, assembleFacts, boundIn, colorHex, effectOf, letterSpacingOf, lineHeightOf, mergeFactsParts, nameRole, requireFactsFormat, scanFactsPart, scanFileFacts, scopePages, sourceFromSnapshot } from './file-facts';
export type {
  Binding, FactsComponent, FactsNode, FactsPage, FactsPart, FactsScope, FactsSource, FactsStyle, FileFactsReport, InventoryRow, ScanTick, ScopeRequest, TextRun,
} from './file-facts';
