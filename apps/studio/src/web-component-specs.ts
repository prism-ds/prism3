/**
 * THE WEB'S COMPONENT SPECS LOADER (#3429, owner decision C).
 *
 * The web bundle carries no component definition (`test-shell-imports.ts`, `vercel-ignore-check.mjs`), so the web
 * Studio loads the exporter as a separate chunk, `dist/component-specs.js`, only when Download component specs is
 * clicked. The file names come now, from the engine's import-free `componentDefsFileNames`, so the dialog can list them
 * before anything loads.
 *
 * `./component-specs-chunk.js` is NOT bundled into `main.js`: the web builds resolve this one specifier to the sibling
 * chunk file and leave it to load at run time (`component-specs-build.mjs`). Typecheck resolves it to the `.ts` source.
 * Only the web entry (`web-entry.ts`) imports this module; the plugin, which bundles one offline file, never does.
 */
import { componentDefsFileNames } from '@prism3/engine';
import { provideComponentSpecsLoader, type ComponentSpecsExporter } from './state/component-specs-export';

/** #5913: a browser may keep a failed `import()` for the life of the page and fail it again without asking the network
 *  (Chromium does), so "Try again" could never work. Each load after a failure asks at an address of its own. In a
 *  variable, so esbuild leaves it to run time, as the chunk's own specifier is left. */
let failed = 0;
const load = async (): Promise<ComponentSpecsExporter> => {
  const again = `./component-specs.js?again=${failed}`;
  try {
    const chunk = (failed ? await import(again) : await import('./component-specs-chunk.js')) as { specsExporter: ComponentSpecsExporter };
    return chunk.specsExporter;
  } catch (e) { failed++; throw e; }
};

provideComponentSpecsLoader({
  // The chunk's own order (#1325): the contracts, their compatibility copy, then the Specs projection.
  fileNames: (slug) => { const n = componentDefsFileNames(slug); return [n.contracts, n.defs, n.specs]; },
  load,
});
