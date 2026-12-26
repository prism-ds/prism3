/**
 * The plugin's component catalog (UI redesign S8.1): provided to the shared studio UI here, in the iframe entry, before it
 * boots (`entry.ts` imports this module first).
 *
 * THE GENERATED CATALOG, NOT A COMPUTED ONE (#6130). It used to be computed here, which projected every variant of every
 * set before the panel could draw, about half of the wait for its first paint and more with each component added. It is the
 * data the web reads (`apps/studio/gen-component-catalog.ts`), which `test-component-catalog.ts` holds to the definitions,
 * with the one field that copy leaves out: each definition's Queue tile (`tileGlyph`).
 *
 * WHY HERE AND NOT IN THE STUDIO'S `main.ts`. The tiles come from the definitions, and a reference to `componentDefs` in
 * `main.ts`, even behind `PRISM3_HOST === 'figma'`, left definition modules in the web bundle: three of them (Button,
 * IconButton and Icon) survived into `apps/studio/dist`, because their top-level code is not provably side-effect-free.
 * Imported from this entry, which only the plugin build reads, they cannot reach the web bundle at all.
 */
import { componentDefs } from '@prism3/engine/components';
import { provideCatalog, provideRtlCatalog } from '../../../studio/src/state/component-catalog';
import { COMPONENT_CATALOG_DATA } from '../../../studio/src/state/component-catalog-data';
import { RTL_CATALOG_DATA } from '../../../studio/src/state/rtl-catalog-data';
import { sourceIdOf } from '../build-deps';

const tiles = new Map(componentDefs.map((d) => [d.id, d.tileGlyph ?? null]));
provideCatalog(COMPONENT_CATALOG_DATA.map((e) => ({ ...e, glyph: tiles.get(e.id) ?? null })));
// A right-to-left set wears its component's tile (#5510).
provideRtlCatalog(RTL_CATALOG_DATA.map((e) => ({ ...e, glyph: tiles.get(sourceIdOf(e.id)) ?? null })));
