/**
 * THE LEVER MANIFEST THE MAIN THREAD BUNDLES HOLDS ONLY WHAT IT READS (#5710).
 *
 * `packages/engine/levers.ts` describes every brand setting for the surfaces that draw them: labels, tips, help text,
 * ranges and defaults. The main thread draws none of them. It reads one thing, an option's label, for the notices Apply
 * gives when Field style, Search field style or Tag style changes (`field-style-note.ts`, `tag-style-note.ts`). So this
 * esbuild step keeps each lever's `key` and `options` on the way into `main.js` and drops the rest, about 26 KB. The
 * iframe draws the settings and bundles the file whole; the file on disk, `lever-manifest.json` and MCP are untouched.
 *
 * A KEEP LIST, not a drop list: a field added to a lever stays out of the main thread without anyone editing this file.
 * A main-thread reader of any other field needs it added to `KEEP`; `test-lever-manifest-slim.ts` fails on a new reader
 * by name until it is covered. `lint-bundle-prose.ts` arm D reads the built bundle for the dropped text.
 */
import ts from 'typescript';
import { readFile } from 'node:fs/promises';

const KEEP = new Set(['key', 'options']);

/** `levers.ts` with each entry of `leverManifest` cut to `KEEP`. Throws when the list is not a literal it can cut. */
export const slimLeverManifest = (source, fileName = 'levers.ts') => {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let cut = 0;
  const entry = (e) => {
    if (!ts.isObjectLiteralExpression(e)) throw new Error(`${fileName}: a leverManifest entry is not an object literal, so it cannot be slimmed`);
    cut++;
    return ts.factory.updateObjectLiteralExpression(e, e.properties.filter((p) => p.name && KEEP.has(p.name.text)));
  };
  const out = ts.transform(sf, [(ctx) => {
    const visit = (n) => (ts.isVariableDeclaration(n) && n.name.text === 'leverManifest' && n.initializer && ts.isArrayLiteralExpression(n.initializer)
      ? ts.factory.updateVariableDeclaration(n, n.name, n.exclamationToken, n.type, ts.factory.updateArrayLiteralExpression(n.initializer, n.initializer.elements.map(entry)))
      : ts.visitEachChild(n, visit, ctx));
    return (root) => ts.visitNode(root, visit);
  }]);
  const code = ts.createPrinter({ removeComments: true }).printFile(out.transformed[0]);
  out.dispose();
  if (!cut) throw new Error(`${fileName}: no leverManifest array literal found, so nothing was slimmed`);
  return code;
};

/** The esbuild plugin: the lever manifest, slimmed. For the main thread's bundle only. */
export const slimLeverManifestPlugin = {
  name: 'slim-lever-manifest',
  setup(build) {
    build.onLoad({ filter: /[\\/]packages[\\/]engine[\\/]levers\.ts$/ }, async (args) => ({
      contents: slimLeverManifest(await readFile(args.path, 'utf8'), args.path),
      loader: 'ts',
    }));
  },
};
