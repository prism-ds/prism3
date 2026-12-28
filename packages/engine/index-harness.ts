/**
 * `@prism3/engine/harness` — node-only helpers for the surfaces' tests and gates (#3698). These modules read the
 * disk or run git, so no bundled file may import this entry (`lint-engine-facade.ts`, the BUNDLED arm). The entry
 * map and the rule are in `index.ts`.
 */
export { exampleBrands } from './emit-brandinput';
// #4472: the brand translator, so a plugin test builds a two- or three-brand file the way the engine does.
export { addBrandAsModes } from './brand-mode';
export { refLegacyTheme } from './ref-legacy-fixture';
export { passPayloads, variablePlans, registerFigmaTree } from './materialise-to-figma';
export { default as REF_LEGACY_MEASURED_JSON } from './schema/ref-legacy-measured.json';
export { SERVER_INFO } from './mcp';
export { HANDSHAKE_PROBES } from './mcp-handshake-probes';
export { validate } from './json-schema-lite';
export { comparisonBase, integrationBase, mergeGroupBase } from './comparison-base';
export { isEntry } from './entry-point';
export { factsPagesSnapshot } from './fixtures/file-facts-pages';
export { scanFileFacts, sourceFromSnapshot } from './file-facts';
// #5685: the read-back's field table, so a plugin test reads each planned value as the check prints it.
export { FIELDS as READBACK_FIELDS } from './anatomy-readback';
// #5047: Banner before its glyph and close button sat in cells, for the plugin's old-file tests.
export { uncelled } from './fixtures/banner-uncelled';
/** A brand's font files as a file holds them, for the plugin's test host (`docs-shim.ts`, #4488). */
export { buildFigmaFont, buildFigmaFontFluid, buildFigmaScript } from './emit-figma-font';
/** One member's plan mirrored, for a component no brand can list yet (#6432): `rtlSets` refuses those. */
export { mirrorPlan } from './rtl-plan';
// The mirror whole, glyphs too, for the check that holds a sheet's right-to-left rows to where things land (#5510).
export { mirrorPlan } from './rtl-plan';
