import { fontNameError } from './font-name';
import { scanSource } from './score-consumption';
import { rgbToOklch, oklchToRgb, hex, hexToRgb, contrast, luminance, maxChroma, inGamut, deltaE2000, dualContrastWindow, composite, RGB, storedOklch, formatRatio, floorRatio, lstar } from './color';
import { generateRamp, autoPlaceStep, STEP_NUMS, placePins, snapStep, PinRefusalError } from './ramp';
import { radiusScale, ICON_SIZES, ICON_PAIRED, sizeRefPx, componentSizes, controlSizes, dimensionGrid, spaceScale, densitySpace, SPACE_BASE, GRID_BASE, MIN_TARGET_PX, AAA_TARGET_PX, STROKE_WEIGHT_PX } from './scale';
import { codeOnlyText } from './code-only-register';
import { codeSyntaxFor, shippedPaths } from './code-syntax';
import { at, deref, pxOf, buildTree, familyOf, aliasFaults, type AliasFault } from './tree';
import { knownCutsOf, nearestCut, nearestWeight } from './face-weights';
import { brandTheme, buildDims, RESERVED_ROOTS, BrandInput, inRedTerritory, normalizeDisabledStrategy, normalizeDisabledMin, derivedRungFor, LINE_HEIGHT_KEYS, LETTER_SPACING_KEYS, TRACKING_SHIFT_KEYS, LINE_HEIGHT_LADDER, LETTER_SPACING_LADDER, lineHeightStepKey, letterSpacingStepKey, weightAvailability, defaultTypeMode, type Theme } from './theme';
import { shadowColorIn } from './theme-shadow';
import { refLegacyTheme } from './ref-legacy-fixture';
import { resolveAllModes, contrastChecks, overrideGroundRgb, outlineFillFamily, outlineFillRole, engineGrounds, groundDependentsOf, GROUND_INPUT, VEIL_RUNGS, pureExtremeInk } from './modes';
import { groundsOf } from './grounds';
import { INVERSE_GAPS, INVERSE_GAP_PATHS } from './inverse-coverage';
import { isInverseRole } from './inverse-roles';
import { parseDesignMd, parseYamlSubset, toDesignMd, DesignMdError } from './design-md';
import { componentSizesErrors, resolveComponentSizes, applySizePlan, narrowSizes, sizeNests, SIZE_CHOICES, SIZE_PARTS, SIZE_DERIVED } from './component-sizes';
import { readFailure, writeFailure } from './fs-errors';
import { addBrandAsModes, brandLayerModeName, brandModeName, brandModeSlug, brandPaletteName, UNSET_AS, TYPOGRAPHY_UNSET_AS } from './brand-mode';
import { renameClashingModes } from './mode-clash';
import { migrateIconNames, applyIconMap, iconCoverage, mappedIcon, type BrandIcons } from './icon-map';
import { componentDescription, standaloneComponentDescription } from './figma-description';
import { componentGlyph } from './component-glyphs';
import { iconArtDuplicates } from './icon-art';
import { idFromName, parseStandardDesignMd, standardToBrandInput, applyXPrism3, isStandardDesignMd, xPrism3Warnings } from './standard-design-md';
import { classifyColors } from './classify-colors';
import { SLIDER_STOPS, TRAITS, TRAIT_OPPOSITES, resolveVocabulary } from './vocabulary';
import { leverManifest, leverGroups, buildLeverManifest, identityFields } from './levers';
import { previewSpec, previewTokenRefs, buildPreviewSpec } from './preview';
import { resolvePreview, previewSpecFor } from './resolve-preview';
import { exampleBrands, exampleBrandsJson, EXAMPLE_DESCRIPTIONS, EXAMPLE_IDS } from './emit-brandinput';
import { brandMaterializer, exportComponentDefs, toSpecsComponents } from './component-defs-export';
import { getComponent } from './mcp-components';
import { buildIdentity } from './build-identity';
import { buildFigmaColor, buildFigmaFont, buildFigmaFontFluid, buildFigmaTextStyles, buildFigmaDims, buildFigmaLayout, buildFigmaMotion, buildFigmaShadow, buildFigmaGradient, buildFigmaGridStyles, fontStyleName, darkHasOwnType, figName, parseColor, figmaArtifacts, COLOR_MODES, FONT_FLUID_MODES, LAYOUT_MODES } from './emit-figma';
import { applyBrandLayer } from './emit-figma-brand';
import type { FigmaCollectionFile } from './emit-figma';
import { buildAnimationStylesPlan, formerAnimationStyleName } from './figma-animation-styles';
import { MOTION_FIGMA_COVERAGE, springBounce } from './emit-figma-dims';
import { judgeBelowFloor, KNOWN_PENDING, parseFloors } from './lint-shadcn-contrast';
import { handoffBrands, readHandoff } from './emit-shadcn';
import { buildBase, buildOverlay, overlayModes, buildOverlaySet, leafCount, DTCG_TYPES, buildCssOnly, buildWebBase, buildMobileMedia, brandFiles, scriptOverlayFiles, scriptWebFiles } from './emit-dtcg-overlay';
import { presetSlotTargets, durationTargetsFor, slotPathsOf, easingSourceOf, presetSlotsSet, presetUsedBy, patternsReachedBy, trackTargets, presetAdvisories, MOTION_FEELS, feelOf, feelOwnsMove, withFeel } from './motion-editor';
import { Spring, springPosition, springSettleMs, springLinearEasing, springEasingStops, SPRING_EASING_ERROR_BOUND, SPRING_SETTLE_EPSILON, SPRING_SAMPLE_MS, SPRING_MAX_STIFFNESS } from './spring';
import { callTool as mcpCallTool, unsafeOutDir, EXPORT_SECTIONS } from './mcp';
import { buildTree, validateBrandInput, validateSchemaNode, readExampleBrand, contractReportRow, emitTheme, windowsInvalidName } from './emit-dtcg';
import { buildAiMetadata } from './ai-metadata';
import { validate as validateJsonSchema } from './json-schema-lite';
import { handleRpc, callTool, toolDefs, manifestRootKeys, summarizeDescription, LATEST_PROTOCOL_VERSION, SERVER_INFO } from './mcp';
import { ENGINE_VERSION, CONTRACT_VERSION, COMPONENT_CONTRACT_VERSION, COMPONENT_SCHEMA_VERSION, classify, contractVersionDrift, satisfiesBump, DEPRECATIONS, REASSIGNED_PATHS } from './version';
import { deriveVariableRenames, renameMap, validateRenameMap, planVariableRenames, planCollectionRenames, composeVariableRenames, projectionsOf, PROJECTED_ROOTS, isRefusal, COLLECTION_RENAMES, type RenameMap } from './rename-map';
import {
  MATERIALIZATION_RENAMES, MATERIALIZATION_DELETIONS, accountFor, accountForDiffDriven, isTotal, keysFromEmittedFile, parseVarKey, varKey,
  recollect, recollectAll, ACCOUNTING_COLLECTION_MOVES,
  STYLE_COLLECTIONS, STYLE_RENAMES, STYLE_DELETIONS, styleKeysFromEmittedFile, planStyleRenames, type StyleRule,
  type MaterializationRule, type VarKey,
} from './materialization-renames';
import { buildContract, corpus as contractCorpus, pathsOf, MINIMAL_BRAND, MINIMAL_COMPACT_BRAND, readBaseline } from './token-contract';
import { scoreConsumption, scoreContractCompliance, tokenPaths, normalizeRef, isPrimitiveRef, PRIMITIVE_TIER, PRIMITIVE_GROUPS } from './eval';
import { runEval, buildPrompt, extractRefs, extractPairs, SAMPLE_TASKS } from './eval-run';
import { aliasRows, colorAliasesJs, colorAliasesChunks, verifyJs, floatCollections, fontCollections, motionCollections, passJs, passOrder, passPayloads, colorCreateChunks, colorIndivisibleUnit, pruneReport, registerFigmaTree } from './materialise-to-figma';
import { figmaLayered, buildWritePlan, buildFloatWritePlan, buildStylesPlan, gradientTransformFor, buildFontVarPlan, buildMotionVarPlan, buildTextStylePlan, fontVarPlanFrom, stylesPlanFromFiles, textStylePlanFromFiles } from './write-plan';
import { verifyReadback, verifyFloatReadback, verifyTypographyReadback, ReadbackSnapshot } from './read-back';
import { tailOf } from './figma-names';
import { serializeBrandInput, deserializeBrandInput, PERSIST_VERSION, UnrecognizedPersistedInputError } from './persist-input';
import { rtlNote, withMirrors } from './rtl-mirror';
import { glyphInkBox } from './icon-map';
import { standaloneComponentNames } from './anatomy-figma';
import { mirrorPath, mirrorPlan, rtlSets, unstatedParts, type RtlNodePlan, type RtlPlan, type RtlSet } from './rtl-plan';
import { RTL_CHOICES, rtlComponentsErrors } from './rtl-components';
import { RTL_MIRRORED_GLYPHS, ICON_SOURCES, REMOVED_ICON_NAMES, iconSuccessor } from './icon-set';
import { docSections } from './component-doc-sections';
import { projectDef as projectDefForTest } from './project-def';
import { WCAG_TITLES, validateComponentDef, VARIANT_AXES, axisKindOf, figmaPropertyErrors, figmaAxisNames, figmaVariantCount, variantAxisFigmaName, isExcludedCoordinate, fillPaintKey, replacesCandidates, statesOf, PAINT_SLOTS, ComponentDef, AnatomyDef, type PartDef } from './component-schema';
import { renderMarkdown } from './emit-component-docs';
import { titleRow } from './title-row';
import { fillsAxis, figmaAnatomyPlan, figmaAnatomySet, planBindingErrors, planSetProperties, planSetLayout, planPartNames, planBoundVars, planPaintVars, planEffectStyles, planTextStyles, planComponentName, figmaVarName, figmaTextStyleName, figmaEffectStyleName, nestVariantMatch, standaloneComponentName, swapMissAdvice, SWAP_TARGET_SLOT, SWAP_PLACEHOLDER, SWAP_NO_PROPERTY, applyControlShape, applyFieldStyle, applyTagStyle, applyDialogTitleSize, applyBannerStyle, applyCurrentIndicator, fieldStyleFor, applyWeightIntent, applyOutlineInteraction, applyButtonLayout, applySpacingDensity, applyMinWidthRatio, DEFAULT_BUTTON_LAYOUT, isButtonFamily, resolveWeightIntent, DEFAULT_WEIGHT_AVAILABILITY, PILL_RADIUS_RUNG, BOXED_RADIUS_RUNG, HAIRLINE_RADIUS_RUNG, CONTROL_SHAPE_RUNG, ROUNDED_RADIUS_RUNG, variantSetErrors, variantNameErrors, glyphLayerOpacities, applyNestOverrides, ICON_PLACEHOLDER, STROKE_OUTSIDE_LAYOUT, EDGE_ADDS_NO_SIZE, type AnatomyPlan, type SwapFound, type FigmaPropertyPlan } from './anatomy-figma';
import type { ControlShape } from './scale';
import { COMPONENT_RENAMES, coordKey, currentDefId, formerDefIds, partRenames, renameCoordinate, renameProperty, isDeclaredDrop, unaccounted as renamesUnaccounted, danglingTargets as renamesDangling, slotTextUnclaimed, slotTextMigrationOf, type ComponentRename, type AxesBaseline } from './component-renames';
import { applyComponentPlan } from '../../apps/plugin/src/write-components';
import { planOverride, overrideVerdict } from '../../apps/plugin/src/set-override';
import { fmtRatio as stepPickerRatio } from '../../apps/studio/src/ui/step-picker';
import { FileShim } from '../../apps/plugin/file-shim';
import { readStamps, auditStamps, onlyFilledStamps } from './rename-stamp-audit';
import { readReaderSummary } from './reader-summary-audit';
import { readerSummary } from './release-notes';
import { fillContractStamps, fillStamps, STAMP_FILES } from '../../fold-stamps';
import type { AnatomyPlan, ButtonLayout } from './anatomy-figma';
import { planToPluginJs, planSetToPluginJs, planSetChunks, settleChunks, stripPayloadComments, SET_CHUNK_BYTES } from './anatomy-paste';
import { heightExclusions } from './branded-button';
import { makeSignInButton } from './components/sign-in-button';
import { PROVIDER_LOGO_NAMES as SIGN_IN_MARK_NAMES } from './provider-logo-glyphs';
import { MOTION_PATTERNS, patternProblems, motionProse, reducedKindOf, trackKey, type MotionPattern } from './motion-patterns';
import { componentDefs, button, buttonDestructive, buttonNeutral, iconButton, iconButtonDestructive, iconButtonNeutral, flushIconButton, flushIconButtonDestructive, flushIconButtonNeutral, icon, focusRing, fieldLabel, fieldMessage, textField, checkboxControl, checkboxRow, checkboxGroup, radioGroup, textarea, radioControl, radioRow, switchControl, switchRow, select, spinner, tag, tab, divider, counter, searchField, cardNumberField, progress } from './components/index';
import { uncelled } from './fixtures/banner-uncelled';
import { ICON_NAMES, ICON_PATHS, ICON_FILL_RULES, ICON_VIEWBOX } from './icon-glyphs';
import { PROVIDER_LOGO_BOXES, PROVIDER_LOGO_DOCUMENTS } from './provider-logo-glyphs';
import { makeTextField } from './components/text-field';
import { canonicalShape, GlyphPathError } from './glyph-shape';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { hexToAnchor, formatAnchor, HEX_ANCHOR } from './hex-anchors';
import { spawnSync } from 'node:child_process';
import { readListing } from './files-listing';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isEntry } from './entry-point';
import { resolve, dirname, join, relative } from 'node:path';
import { Session as InspectorSession } from 'node:inspector/promises';
import { componentSpec, partsBuiltHidden, specMaterialize } from './component-specs';
import { renderUncommitted } from './regen'; import * as regenModule from './regen'; // the namespace: #2029 reads restoreTree off it, so main (without it) fails an arm by name, not the import
import { localeFreeCompare } from './locale-free-order';
import { buildComponentContract, classifyContract, classifySchema, formatFor, readComponentContract, schemaShape } from './component-contract';
import type { ContractEntry, ContractProp } from './component-contract';
import { seedFromFacts, seedDesignMd } from './file-seed';
import { BAND_LABEL, NO_EVIDENCE, PICK_ORDER, acceptAll, canUse, changePick, checkDraft, confirmPick, confirmedInput, openPicks, reviewDesignMd, reviewFromSeed, reviewSidecar } from './file-review';
import { FILE_FACTS_FORMAT, type FileFactsReport } from './file-facts';
import { assertBrandSettings } from './brand-shape';
import { resolveHexAnchors } from './hex-anchors';
import { assembleFacts, mergeFactsParts, scanFactsPart, scanFileFacts, scopePages, sourceFromSnapshot, type FactsPage, type FactsSource } from './file-facts';
import { factsPagesSnapshot } from './fixtures/file-facts-pages';
import {fileURLToPath as __f} from 'node:url';import {dirname as __d} from 'node:path';const HERE=__d(__f(import.meta.url));
let pass=0;const fails:string[]=[];const ok=(c:boolean,m:string)=>{if(c)pass++;else fails.push(m);};
{
  type N = Record<string, any>;
  const house = readExampleBrand('./examples/prism3.design.md');
  const on = { ...house, typography: { ...house.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput;
  const theme = brandTheme(on), tree = buildTree(theme).tree as N, set = buildOverlaySet(tree);
  const files = new Map([...scriptOverlayFiles(tree, 'p')].map((f) => [f.name, f.tree as N])), web = scriptWebFiles(tree, 'p');
  const offTree = buildTree(brandTheme(house)).tree;
  ok(!scriptOverlayFiles(offTree, 'p').length && !scriptWebFiles(offTree, 'p').length && !JSON.stringify(offTree).includes('"scripts"'), '[#5510] Arabic tokens (a): a brand with no scripts gets no file and an unchanged tree');
  const plain = JSON.stringify([buildOverlaySet(offTree).base, buildOverlaySet(offTree).overlays]);
  ok(JSON.stringify([buildOverlaySet(tree).base, buildOverlaySet(tree).overlays]).replace(/,"noto-sans-arabic":\{[^}]*\}/, '') === plain && !JSON.stringify([set.base, buildOverlaySet(tree, { metadata: true }).base]).includes('"scripts"') && ![...files.values(), ...web.map((f) => f.tree)].some((t) => JSON.stringify(t).includes('$extensions')),
    '[#5510] Arabic tokens (b): turning Arabic on adds its typeface to the Latin files and changes nothing else in them, and no file carries build data');
  const at = (t: N | undefined, path: string): N => path.split('.').reduce((n: N, k) => n?.[k], t?.pds3 as N)?.$value ?? {};
  const says = (file: string, path: string): string => { const v = at(files.get(file), path); return [v.fontFamily, v.fontSize, v.lineHeight, v.fontWeight, v.fontStyle ?? 'upright', JSON.stringify(v.letterSpacing)].join(' ').replaceAll('pds3.core.font.', ''); };
  const AR = '{typeface.noto-sans-arabic}', NONE = '{"value":0,"unit":"px"}';
  const want: [string, string, string][] = [
    ['p.arabic.script.tokens.json', 'type.title.lg.max', `${AR} {size.32} 1.45 {weight.700} upright ${NONE}`], ['p.mobile.arabic.script.tokens.json', 'type.title.lg.max', `${AR} {size.28} 1.45 {weight.700} upright ${NONE}`],
    ['p.arabic.script.tokens.json', 'type.title.2xl.max', `${AR} {size.40} 1.45 {weight.700} upright ${NONE}`], ['p.arabic.script.tokens.json', 'type.body.md.default-italic', `${AR} {size.18} 1.45 {weight.400} upright ${NONE}`],
    // One of each other group, typed by hand: (e) can't see a wrong number that both emitters read from `script-type.ts`.
    ['p.arabic.script.tokens.json', 'type.label.md.emphasis', `${AR} {size.16} 1.45 {weight.500} upright ${NONE}`], ['p.arabic.script.tokens.json', 'type.eyebrow.sm.emphasis', `${AR} {size.14} 1.45 {weight.500} upright ${NONE}`],
    ['p.arabic.script.tokens.json', 'type.display.sm.max', `${AR} {size.48} 1.45 {weight.700} upright ${NONE}`],
    ['p.arabic.script.tokens.json', 'type.caption.md.default', `${AR} {size.12} 1.55 {weight.400} upright ${NONE}`], ['p.arabic.brand-b-light.script.tokens.json', 'type.title.lg.max', `${AR} {size.32} 1.45 {weight.400} upright ${NONE}`],
  ];
  const wrong = want.filter(([f, p, w]) => says(f, p) !== w).map(([f, p, w]) => `${f} ${p}: ${says(f, p)}, expected ${w}`);
  const code = at(files.get('p.arabic.script.tokens.json'), 'type.code.inline.default');
  ok(!wrong.length && code.fontFamily === '{pds3.core.font.family.code}' && code.fontSize === '{pds3.core.font.size.14}' && code.lineHeight === 1.55, `[#5510] Arabic tokens (c): each style takes the approved size, line, weight and font, and code keeps its font and size${wrong.length ? ` — ${wrong.slice(0, 2).join('; ')}` : ''} (code ${JSON.stringify(code)})`);
  const roles = files.get('p.arabic.script.tokens.json')!.pds3.core?.font?.['letter-spacing-role'] as N | undefined, latinRoles = Object.keys((set.base as N).pds3.core.font['letter-spacing-role']).filter((k) => !k.startsWith('$'));
  ok(latinRoles.length > 2 && latinRoles.every((k) => roles?.[k]?.$value === 0), `[#5510] Arabic tokens (d): every letter spacing role is 0 (${JSON.stringify(roles)})`);
  // (e) and (f): the other emitter.
  const figma = figmaArtifacts(theme).artifacts, json = (p: string): N => JSON.parse(figma.find((a) => a.path === p)!.content);
  const script = new Map((json('script.arabic.json').variables as N[]).map((v) => [v.name, v])), sets = ['desktop', 'mobile'].map((m) => new Map((json(`type-sets.${m}.json`).variables as N[]).map((v) => [v.name, v.value])));
  const px = (name: string, i: number): number => { const v = script.get(name)!; return (v.alias && sets[i]!.get(v.alias.name) as number) ?? v.value; };
  const num = (ref: string): number => Number(/\.size\.(\d+)\}$/.exec(ref)![1]);
  const apart: string[] = []; let seen = 0;
  for (const s of json('text-styles.json').styles as N[]) {
    const path = `type.${s.name.replaceAll('/', '.')}`, desk = at(files.get('p.arabic.script.tokens.json'), path), phone = at(files.get('p.mobile.arabic.script.tokens.json'), path);
    for (const [i, v] of [desk, phone.fontSize ? phone : desk].entries()) {
      if (!v.fontSize) { apart.push(`${path} has no Arabic value`); continue; }
      seen++;
      const size = px(s.properties.fontSize.variable, i), line = px(s.properties.lineHeight.variable, i);
      if (num(v.fontSize) !== size || Math.round(num(v.fontSize) * v.lineHeight) !== line) apart.push(`${path} ${i ? 'phone' : 'desktop'}: ${num(v.fontSize)}/${num(v.fontSize) * v.lineHeight}, Figma ${size}/${line}`);
    }
  }
  ok(seen === 136 && !apart.length, `[#5510] Arabic tokens (e): all 68 styles have Figma's Arabic size and line, at both sizes (${seen} read${apart.length ? `; ${apart.slice(0, 3).join('; ')}` : ''})`);
  // A mode that raises a role doesn't raise Arabic (#5888 is open on that), so the base number has to survive the role's move.
  const raised = scriptOverlayFiles(buildTree(brandTheme({ id: 'r', primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 }, modes: ['light', 'dark'], modeLevers: { dark: { weights: { strong: 700 } } }, typography: { weightRoles: { strong: 600 }, scripts: { arabic: { font: 'Cairo' } } } } as unknown as BrandInput)).tree, 'r');
  const strong = (raised[0]!.tree as N)[Object.keys(raised[0]!.tree as N)[0]!].type.body.md.strong.$value.fontWeight as string;
  ok(/\.weight\.600\}$/.test(strong) && !raised.some((f) => f.name === 'r.arabic.dark.script.tokens.json'), `[#5510] Arabic tokens (f): a mode that makes a weight role heavier leaves Arabic at the brand's number (${strong}; ${raised.map((f) => f.name).join(', ')})`);
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'p3-5510-'));
  try {
    writeFileSync(join(dir, 'notes.script.txt'), 'mine');
    emitTheme(theme, dir);
    const had = readdirSync(dir).filter((f) => /script/.test(f)).length;
    emitTheme(brandTheme(house), dir);
    const left = readdirSync(dir).filter((f) => /script/.test(f));
    ok(had > 20 && left.join() === 'notes.script.txt', `[#5510] Arabic tokens (g): turning Arabic off clears its files and nothing else (${had} before; left ${left.join(', ')})`);
    // A mode called `scripts` in a brand with no Arabic, and files Prism3 never wrote, beside every file Arabic did.
    const own = { id: 'own', primary: { l: 0.55, c: 0.18, h: 285 }, neutral: { hue: 285, chroma: 0.01 }, modes: ['light', 'dark'], customModes: [{ name: 'scripts', base: 'light' }] };
    const mine = ['own.scripts.md', 'own.scripts.notes.json', 'own.greek.script.tokens.json'];
    for (const f of mine) writeFileSync(join(dir, f), 'mine');
    emitTheme(brandTheme({ ...own, typography: { scripts: { arabic: { font: 'Cairo' } } } } as unknown as BrandInput), dir);
    const twins = readdirSync(dir).filter((f) => f.startsWith('own.scripts.') && !mine.includes(f)).length;
    emitTheme(brandTheme(own as unknown as BrandInput), dir);
    const kept = readdirSync(dir).filter((f) => /^own\..*script/.test(f)).sort();
    const want = [...mine, 'own.scripts.overlay.tokens.json'].sort();
    ok(twins > 5 && JSON.stringify(kept) === JSON.stringify(want), `[#5510] Arabic tokens (g): a mode called scripts keeps its file, and so does a file Prism3 didn't write (${twins} before; left ${kept.join(', ')})`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

console.log(pass,'passed',fails.length,'failed');for(const f of fails)console.log('❌',f.slice(0,700));process.exit(fails.length?1:0);
