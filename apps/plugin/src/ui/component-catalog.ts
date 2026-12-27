/**
 * The plugin's component catalog (UI redesign S8.1): provided to the shared studio UI here, in the iframe entry, before it
 * boots (`entry.ts` imports this module first).
 *
 * THE GENERATED CATALOG, NOT A COMPUTED ONE (#6130). It used to be computed here, which projected every variant of every
 * set before the panel could draw, about half of the wait for its first paint and more with each component added. It is the
 * data the web reads (`apps/studio/gen-component-catalog.ts`), which `test-component-catalog.ts` holds to the definitions,
 * with the one field that copy leaves out: each definition's Queue tile (`tileGlyph`).
 *
 * WHAT A DEFINITION SAYS IS READ FROM THE DEFINITION (#5041). The panel holds them all, so its build leaves their names,
 * categories, summaries and spacing out of that data (`apps/plugin/slim-catalog.mjs`), and they are put back here.
 *
 * WHY HERE AND NOT IN THE STUDIO'S `main.ts`. The tiles come from the definitions, and a reference to `componentDefs` in
 * `main.ts`, even behind `PRISM3_HOST === 'figma'`, left definition modules in the web bundle: three of them (Button,
 * IconButton and Icon) survived into `apps/studio/dist`, because their top-level code is not provably side-effect-free.
 * Imported from this entry, which only the plugin build reads, they cannot reach the web bundle at all.
 */
import { componentDefs } from '@prism3/engine/components';
import { provideCatalog, provideRtlCatalog, spacingOf } from '../../../studio/src/state/component-catalog';
import { COMPONENT_CATALOG_DATA } from '../../../studio/src/state/component-catalog-data';
import { RTL_CATALOG_DATA } from '../../../studio/src/state/rtl-catalog-data';
import { sourceIdOf } from '../build-deps';

const defs = new Map(componentDefs.map((d) => [d.id, d]));
/** What the definition `id` says of itself in the catalog. */
const said = (id: string) => {
  const d = defs.get(id);
  if (!d) throw new Error(`The component catalog lists ${id}, which has no definition`);
  return { name: d.name, category: d.category, summary: d.summary, spacing: spacingOf(d), glyph: d.tileGlyph ?? null };
};
provideCatalog(COMPONENT_CATALOG_DATA.map((e) => ({ ...e, ...said(e.id) })));
// A right-to-left set says what its component does, and wears its tile (#5510), under its own name.
provideRtlCatalog(RTL_CATALOG_DATA.map((e) => ({ ...e, ...said(sourceIdOf(e.id)), name: e.name })));
