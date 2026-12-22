/**
 * THE PANEL BUNDLES EACH PROVIDER MARK WITHOUT ITS OUTLINES (#5787).
 *
 * `packages/engine/provider-logo-glyphs.ts` holds 86 SVG documents, 166 KB, for the main thread to import into Figma. The
 * panel never draws one. The component definitions it bundles read each mark's name, its size and the first path's
 * `fill` (`components/provider-logo.ts`), and the Component specs export plans the marks without reading their artwork.
 * So this esbuild step empties the path data, and only that, on the way into `ui.html`: every document keeps its name, its
 * size, its elements and its paints. `main.js` and the web's specs chunk bundle the file whole.
 *
 * `test-mark-outlines-drop.ts` holds the panel to the same exports, and fails by name when a panel module starts to read
 * a plan's artwork. `build.mjs` fails the build when an outline reaches `ui.html` (`markOutlinesIn`).
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const MARKS_FILE = fileURLToPath(new URL('../../packages/engine/provider-logo-glyphs.ts', import.meta.url));

/** A path's data as the generated file spells it, inside a JSON string: ` d=\"M…\"`. */
const OUTLINE = / d=\\"([^"\\]*)\\"/g;

/** `provider-logo-glyphs.ts` with every path's data removed. Throws when there is none to remove. */
export const dropMarkOutlines = (source) => {
  const code = source.replace(OUTLINE, '');
  if (code === source) throw new Error('provider-logo-glyphs.ts: no path data found, so nothing was removed');
  return code;
};

/** How many of the marks' outlines, read from the file on disk, a built bundle holds. */
export const markOutlinesIn = async (bundle) => {
  const outlines = new Set([...(await readFile(MARKS_FILE, 'utf8')).matchAll(OUTLINE)].map((m) => m[1]).filter((d) => d.length > 60));
  if (outlines.size < 50) throw new Error(`provider-logo-glyphs.ts: read only ${outlines.size} outlines, so a bundle can't be checked against them`);
  return [...outlines].filter((d) => bundle.includes(d)).length;
};

/** The esbuild plugin. For the panel's bundle only. */
export const dropMarkOutlinesPlugin = {
  name: 'drop-mark-outlines',
  setup(build) {
    build.onLoad({ filter: /[\\/]packages[\\/]engine[\\/]provider-logo-glyphs\.ts$/ }, async (args) => ({
      contents: dropMarkOutlines(await readFile(args.path, 'utf8')),
      loader: 'ts',
    }));
  },
};
