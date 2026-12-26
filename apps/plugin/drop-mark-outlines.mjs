/**
 * THE PANEL BUNDLES A PROVIDER MARK WITHOUT ITS OUTLINES, UNLESS A PICTURE DRAWS IT (#5787, #5484).
 *
 * `packages/engine/provider-logo-glyphs.ts` holds 86 SVG documents, 166 KB, for the main thread to import into Figma. The
 * panel draws only the few in `DRAWN_MARKS`, in the components' pictures on Components, and those stay whole: without
 * their outlines Wallet button was a black box. The component definitions it bundles read each mark's name, its size and the first path's
 * `fill` (`components/provider-logo.ts`), and the Component specs export plans the marks without reading their artwork.
 * So this esbuild step empties the path data, and only that, on the way into `ui.html`: every document keeps its name, its
 * size, its elements and its paints. `main.js` and the web's specs chunk bundle the file whole.
 *
 * `test-mark-outlines-drop.ts` holds the panel to the same exports, holds `DRAWN_MARKS` to the marks the pictures draw,
 * and fails by name when another panel module starts to read a plan's artwork. `build.mjs` fails the build when an outline reaches `ui.html` (`markOutlinesIn`).
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const MARKS_FILE = fileURLToPath(new URL('../../packages/engine/provider-logo-glyphs.ts', import.meta.url));

/** A path's data as the generated file spells it, inside a JSON string: ` d=\"M…\"`. */
const OUTLINE = / d=\\"([^"\\]*)\\"/g;

/** The marks the components' pictures draw, so the panel keeps them whole. */
export const DRAWN_MARKS = ['button/apple-pay-black', 'logo/apple-pay', 'payment/generic', 'provider/apple'];

/** A drawn mark's own line in the generated file: its name, then its document written out. */
const lineOf = (name) => new RegExp(`^  '${name}': ".*$`, 'm');
const drawnLines = (source) => DRAWN_MARKS.map((name) => {
  const line = source.match(lineOf(name))?.[0];
  if (!line) throw new Error(`provider-logo-glyphs.ts: no document written out for '${name}', which a picture draws`);
  return line;
});

/** `provider-logo-glyphs.ts` with the path data removed from every mark no picture draws. Throws when there is none to
 *  remove. */
export const dropMarkOutlines = (source) => {
  const kept = new Set(drawnLines(source));
  const code = source.split('\n').map((line) => (kept.has(line) ? line : line.replace(OUTLINE, ''))).join('\n');
  if (code === source) throw new Error('provider-logo-glyphs.ts: no path data found, so nothing was removed');
  return code;
};

/** How many of the outlines no picture draws, read from the file on disk, a built bundle holds. */
export const markOutlinesIn = async (bundle) => {
  const source = await readFile(MARKS_FILE, 'utf8');
  const drawn = new Set([...drawnLines(source).join('\n').matchAll(OUTLINE)].map((m) => m[1]));
  const outlines = new Set([...source.matchAll(OUTLINE)].map((m) => m[1]).filter((d) => d.length > 60 && !drawn.has(d)));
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
