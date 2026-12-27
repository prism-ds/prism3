/**
 * THE PANEL'S COMPONENT CATALOG LEAVES OUT WHAT ITS DEFINITIONS ALREADY SAY (#5041).
 *
 * `component-catalog-data.ts` is generated for the web, which has no component definitions, so it repeats each one's name,
 * category, summary and spacing. The panel holds the definitions, and `src/ui/component-catalog.ts` reads those four from them.
 * So this esbuild step drops the copies on the way into the panel, about 26 KB, with the tile that is always null there. The
 * files on disk and the web are untouched.
 *
 * A DROP LIST, so a field added to the catalog reaches the panel without anyone editing this file. `test-pack-def-text.ts`
 * (`catalog/…`) holds the panel's catalog to the generated one, field by field, and looks for the copies in the bundle.
 *
 * A right-to-left set (`rtl-catalog-data.ts`) says what the component it is made from says, but for its name, which stays.
 */
import { readFile } from 'node:fs/promises';

const DROP = {
  COMPONENT_CATALOG_DATA: ['name', 'category', 'summary', 'spacing', 'glyph'],
  RTL_CATALOG_DATA: ['category', 'summary', 'spacing', 'glyph'],
};

/** A catalog's module without `DROP`'s fields. Throws when it is not a list the generator writes. */
export const slimCatalog = (source, fileName) => {
  const [, name, list] = /export const (\w+): Catalog = (\[[\s\S]*\]);/.exec(source) ?? [];
  if (!DROP[name]) throw new Error(`${fileName}: no catalog list found, so nothing was left out`);
  const rows = JSON.parse(list).map((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !DROP[name].includes(k))));
  return `export const ${name} = ${JSON.stringify(rows)};`;
};

/** The esbuild plugin. For the panel's bundle only. */
export const slimCatalogPlugin = {
  name: 'slim-catalog',
  setup(build) {
    build.onLoad({ filter: /[\\/]studio[\\/]src[\\/]state[\\/](component|rtl)-catalog-data\.ts$/ }, async ({ path }) => ({
      contents: slimCatalog(await readFile(path, 'utf8'), path),
      loader: 'ts',
    }));
  },
};
