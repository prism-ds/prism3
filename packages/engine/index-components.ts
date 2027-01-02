/**
 * `@prism3/engine/components` — the definitions, their schema and the Figma projector, for the surfaces (#3698).
 * Not for the web studio's run time: `test-shell-imports.ts` refuses this entry there, and `vercel-ignore-check.mjs`
 * measures that no definition reaches the web bundle. The entry map and the rule are in `index.ts`.
 */
export { componentDefs } from './components/index';
export { button } from './components/button';
export { fieldLabel } from './components/field-label';
export { fieldMessage } from './components/field-message';
export { densitySpacingKeys, validateComponentDef } from './component-schema';
export { componentDescription, standaloneComponentDescription } from './figma-description';
export type { ComponentDef, PartDef, PartOfKind } from './component-schema';
export {
  CANVAS_FURNITURE, DEFAULT_BUTTON_LAYOUT, DEFAULT_WEIGHT_AVAILABILITY, ICON_PLACEHOLDER,
  SWAP_NO_PROPERTY, SWAP_PLACEHOLDER, applyBannerStyle,
  applyButtonLayout, applyControlShape, applyCurrentIndicator, applyDialogTitleSize, applyFieldStyle,
  applyMinWidthRatio, applyInnerOverrides, applyNestItemPrefers, applyNestOverrides, applyExactColor, applyOutlineInteraction, applySpacingDensity,
  applyTagStyle, applyWeightIntent, checkAnatomySet, fieldStyleFor, figmaAnatomyMembers, figmaAnatomyPlan,
  figmaAnatomySet, figmaTextStyleName, figmaVarName, glyphLayerOpacities, nestMissAdvice, nestVariantMatch,
  nestVariantMissAdvice, planBoundVars, planComponentName, planEffectStyles, planPaintVars,
  planSetLayout, planSetProperties, planStamp, planTextStyles, resolveNestMember, keepsMainsLock, resolveWeightIntent, scriptModeMiss, swapMissAdvice,
  isStandaloneComponentOf, standaloneComponentName,
} from './anatomy-figma';
export type { AnatomyPlan, ButtonLayout, FigmaNodePlan, ScriptModeRef, SwapFound, WeightAvailability } from './anatomy-figma';
export { applyIconMap, brandIconNames, glyphInkBox, iconCoverage, iconMapErrors, mappedIcon, withIconFallbacks } from './icon-map';
export { ICON_BRIEFS, ICON_FALLBACKS, iconComponentDescription, iconSlotManifest } from './icon-slots';
export { iconArtDuplicates } from './icon-art';
export type { BrandGlyph, BrandIcons, IconCoverage, IconCoverageEntry } from './icon-map';
export type { IconBrief, IconManifestEntry, IconSlotEntry, IconSlotManifest } from './icon-slots';
export { diffAnatomy, layerPart, fieldCoverage, unclassifiedFields } from './anatomy-readback';
export type { Divergence, HostNode, ReadPorts } from './anatomy-readback';
export { componentSpec, keyAxes, partsBuiltHidden, rowsOf, specMaterialize } from './component-specs';
export type { ComponentSpec, SpecMember, SpecValue } from './component-specs';
export {
  brandMaterializer, componentDefsFileNames, exportComponentDefs, toSpecsComponents,
} from './component-defs-export';
export { MAINTAINER_REGISTER, NAMES_A_TOOL, docSections, partName } from './component-doc-sections';
export type { DocSection, DocSectionId } from './component-doc-sections';
// The Sizes setting (#5556): validate, resolve over the catalog, narrow a def.
export { componentSizesErrors, resolveComponentSizes, narrowSizes, applySizePlan, sizeNests, SIZE_CHOICES, SIZE_PARTS, SIZE_DERIVED, type SizePlan, type ComponentSizesInput } from './component-sizes';
// The right-to-left components setting (#5510): what a brand may list, and the sets it gets. Both executors draw them; no surface offers them yet.
export { RTL_CHOICES } from './rtl-components';
export { RTL_STATES, rtlSets, type RtlNodePlan, type RtlPlan, type RtlSet } from './rtl-plan';
export { rtlSpec, type RtlFlip, type RtlMove, type RtlSide, type RtlSpec, type RtlWhen } from './rtl-spec';
export { PICTURE_ICON, PICTURE_SAMPLE, pictureSource, type PictureCoord, type PictureSource } from './picture-plan';
