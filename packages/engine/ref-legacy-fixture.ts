/**
 * ref-legacy-fixture — the I/O shell for the Ref Legacy regression fixture.
 *
 * The engine core (theme.ts) is pure: it takes the *parsed* Ref Legacy measurement data
 * as an argument (refLegacySpecsFrom / refLegacyThemeFrom) and never touches the filesystem, so
 * it can run anywhere the pure core can — a Figma plugin sandbox, the browser, an
 * MCP server, a CLI. This module is the one place that reads ref-legacy-measured.json off
 * disk and adapts it into those pure builders, preserving the historical call-site
 * names (loadSpecs / refLegacyTheme) so downstream (emit-dtcg, ref-legacy-regression) barely change.
 *
 * See docs/07-e2e-journey.md §3 (pure core / I/O shell separation).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { RefLegacyMeasured, RampSpec, Theme, refLegacySpecsFrom, refLegacyThemeFrom } from './theme';

const here = dirname(fileURLToPath(import.meta.url));

/** The reference brand's id: the one shipped brand with no brief and no BrandInput. The MCP's `score_consumption` and
 *  `get_component`, and `cli.ts --component-specs`, take it where a BrandInput or a brief goes (#4637, owner decision B). */
export const REFERENCE_BRAND = 'ref-legacy';

/** Path to the Ref Legacy *measurement* fixture (reverse-engineered Ref Legacy anchors). */
export const REF_LEGACY_MEASURED = resolve(here, './schema/ref-legacy-measured.json');

const readMeasured = (): RefLegacyMeasured => JSON.parse(readFileSync(REF_LEGACY_MEASURED, 'utf8'));

/** Ref Legacy regression specs (reads the fixture, then defers to the pure core). */
export const loadSpecs = (): RampSpec[] => refLegacySpecsFrom(readMeasured());

/** The Ref Legacy regression theme (reads the fixture, then defers to the pure core). */
export const refLegacyTheme = (): Theme => refLegacyThemeFrom(readMeasured());
