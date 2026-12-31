/**
 * The web's component catalog (UI redesign S8.1, technical call T1): every component set the engine defines, with
 * whether it builds, its member count and unit, the sets it nests, its category and its one-line summary, written out
 * as DATA for the web build to read.
 *
 *   npx tsx apps/studio/gen-component-catalog.ts --write   # rewrite src/state/component-catalog-data.ts
 *   npx tsx apps/studio/test-component-catalog.ts          # (in `npm test`) fail when the committed data is stale
 *
 * WHY DATA AND NOT AN IMPORT. The web bundle never imports the component definitions: one reference to
 * `componentDefs` puts their prose into `apps/studio/dist` (about 35 KB gzip). `gen-used-by.ts` is the studio's
 * precedent for the same need. The plugin reads this copy too, and adds each definition's Queue tile
 * (`apps/plugin/src/ui/component-catalog.ts`, #6130). It is written with `state/component-catalog.ts`'s `catalogOf`, and `test-component-catalog.ts` holds the copy to the
 * definitions and to the projector, run independently.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RTL_CHOICES, SIZE_PARTS, componentDefs, figmaAnatomySet } from '@prism3/engine/components';
import { catalogOf, CATALOG_SWAP_TARGET, type CatalogEntry } from './src/state/component-catalog';
import type { RtlChoice } from './src/state/languages-input';
// The plugin's page taxonomy, read at generation time only (the web bundle reads the data this writes, #2700).
import { leafForDef } from '../plugin/src/file-taxonomy';
import { rtlEntries } from '../plugin/src/catalog';
import { sourceIdOf } from '../plugin/src/build-deps';

export const OUT = join(dirname(fileURLToPath(import.meta.url)), 'src', 'state', 'component-catalog-data.ts');

export const RTL_OUT = join(dirname(OUT), 'rtl-catalog-data.ts');
export const CHOICES_OUT = join(dirname(OUT), 'rtl-choices-data.ts');
const placeOf = (id: string): { page: string; section: string } | null => {
  const at = leafForDef(sourceIdOf(id));
  return at ? { page: at.leaf.page, section: at.section.header } : null;
};

/** The catalog, computed from the definitions. The web's copy carries no Queue tiles (#5198 slice 3): the Updates drawer
 *  that draws them is the plugin's alone, and the drawings would cost the site bundle about 4 KB gzip for nothing. */
export const computeCatalog = (): CatalogEntry[] =>
  catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf).map((e) => ({ ...e, glyph: null }));
/** Every right-to-left set a brand may list, and the parts they nest (#5510), as the same data. A file of its own, which only
 *  the plugin reads: a brand has the ones it lists (`componentCatalog`). */
export const computeRtlCatalog = (): CatalogEntry[] => {
  const own = rtlEntries(Object.keys(RTL_CHOICES), componentDefs);
  return catalogOf([...componentDefs, ...[...own.values()].map((x) => x.def)], (d) => own.get(d.id)?.plans ?? figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf)
    .filter((e) => own.has(e.id)).map((e) => ({ ...e, glyph: null }));
};

/** The order Brand › Languages lists them in, each row before its group (the approved wireframe, 2026-12-22). One the engine adds
 *  goes last until it's placed here. */
const CHOICE_ORDER = ['text-field', 'textarea', 'select', 'password-field', 'card-number-field', 'number-input', 'checkbox-row', 'checkbox-group', 'radio-row', 'radio-group', 'choice-tile', 'choice-tile-group'];
/** The components a brand may list right to left, as that list draws them on both hosts (#5510 PR 11b): the name, how many variants
 *  the set has, and which others it brings. */
export const computeRtlChoices = (): RtlChoice[] => {
  const place = (id: string): number => (CHOICE_ORDER.includes(id) ? CHOICE_ORDER.indexOf(id) : CHOICE_ORDER.length);
  const own = rtlEntries(Object.keys(RTL_CHOICES), componentDefs);
  return computeRtlCatalog().filter((e) => e.id.startsWith('rtl/')).map((e) => ({ id: sourceIdOf(e.id), name: e.name.replace(' (right to left)', ''), variants: e.members!, ...sizesOfSet(own.get(e.id)!.plans.map((p) => p.size ?? p.coord.size)), sizeLists: sizeListsOf(sourceIdOf(e.id)), brings: e.nests.filter((n) => n.startsWith('rtl/')).map(sourceIdOf) }))
    .sort((a, b) => place(a.id) - place(b.id));
};
/** How many of a set's variants each size holds (#6972), so the list can count what a brand's size lists leave. */
const sizesOfSet = (sizes: readonly (string | undefined)[]): { bySize: Record<string, number> } => {
  const bySize: Record<string, number> = {};
  for (const s of sizes) if (s !== undefined) bySize[s] = (bySize[s] ?? 0) + 1;
  return { bySize };
};
/** Whose `componentSizes` lists keep a size of `id` (#6972), read off the engine's own rules: its own list, or its
 *  parent's for a part, and the list of every component that passes its size down to it. */
const sizeListsOf = (id: string): string[] => {
  const own = SIZE_PARTS[id] ?? id;
  const followers = componentDefs.filter((d) => Object.values(d.anatomy?.parts ?? {}).some((p) => p.kind === 'nest' && p.nests === id && !!p.nesting && 'follow' in p.nesting && !!p.nesting.follow?.includes('size')));
  return [...new Set([own, ...followers.flatMap((d) => sizeListsOf(d.id))])];
};
export const renderChoices = (c: readonly RtlChoice[]): string => `/** GENERATED by \`apps/studio/gen-component-catalog.ts --write\` from the engine's right-to-left sets. Do not edit by hand:
 *  \`test-rtl-panel.ts\` fails while it is stale. */
import type { RtlChoice } from './languages-input';

export const RTL_CHOICES_DATA: readonly RtlChoice[] = [
${c.map((x) => `  ${JSON.stringify(x)},`).join('\n')}
];
`;

/** The module text for a catalog. */
export const render = (c: readonly CatalogEntry[], name = 'COMPONENT_CATALOG_DATA'): string => `/**
 * GENERATED by \`apps/studio/gen-component-catalog.ts\` from the engine's component definitions. Do not edit by hand:
 * run \`npx tsx apps/studio/gen-component-catalog.ts --write\`. \`test-component-catalog.ts\` fails while this file
 * is stale.
 *
 * The component catalog as data, so the web bundle never imports the definitions themselves (UI redesign S8.1, T1;
 * the generator's header says why). The plugin reads it too, and adds the Queue tiles.
 */
import type { Catalog } from './component-catalog';

export const ${name}: Catalog = ${JSON.stringify(c, null, 2)};
`;

if (process.argv.includes('--write')) {
  for (const [out, text] of [[OUT, render(computeCatalog())], [RTL_OUT, render(computeRtlCatalog(), 'RTL_CATALOG_DATA')], [CHOICES_OUT, renderChoices(computeRtlChoices())]] as const) {
    let was = '';
    try { was = readFileSync(out, 'utf8'); } catch { /* first write */ }
    if (was === text) console.log(`${out}: unchanged`);
    else { writeFileSync(out, text); console.log(`${out}: written`); }
  }
}
