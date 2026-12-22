/**
 * A SHAPE SEVERAL PROVIDER MARKS SHARE IS BUNDLED ONCE (#5783).
 *
 * `packages/engine/provider-logo-glyphs.ts` holds one SVG document per mark. A mark and its one-color twin draw the same
 * shapes in other paints, and every document opens with the same words, so about 20 KB of `main.js` was text it already
 * held. This esbuild step writes each repeated piece as one constant and joins the documents from them. Joined, every
 * document is the string it was, so what is drawn can't move; the file on disk is untouched.
 *
 * `test-share-mark-shapes.ts` holds the documents equal, and reads the built `main.js` for a shape written twice.
 */
import ts from 'typescript';
import { readFile } from 'node:fs/promises';

/** The end of the `<svg …>` line, or a `<path>`'s shape. The capture keeps each piece in what `split` returns. */
const PIECE = /( fill="none" xmlns="[^"]+">|(?<= d=")[^"]+)/;

/** The glyph module with each repeated piece written once. Throws when nothing repeats. */
export const shareMarkShapes = (source, fileName = 'provider-logo-glyphs.ts') => {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const isDoc = (n) => ts.isStringLiteral(n) && n.text.startsWith('<svg ');
  const uses = new Map();
  const count = (n) => {
    if (isDoc(n)) n.text.split(PIECE).forEach((t, i) => { if (i % 2) uses.set(t, (uses.get(t) ?? 0) + 1); });
    ts.forEachChild(n, count);
  };
  count(sf);
  const ids = new Map([...uses].filter(([t, n]) => n > 1 && t.length > 40).map(([t], i) => [t, `MARK_PIECE_${i + 1}`]));
  if (!ids.size) throw new Error(`${fileName}: no shape is repeated, so there is nothing to share`);
  const f = ts.factory;
  const out = ts.transform(sf, [(ctx) => {
    const visit = (n) => {
      if (!isDoc(n)) return ts.visitEachChild(n, visit, ctx);
      const parts = [];
      for (const t of n.text.split(PIECE)) {
        if (ids.has(t)) parts.push(f.createIdentifier(ids.get(t)));
        else if (typeof parts[parts.length - 1] === 'string') parts[parts.length - 1] += t;
        else if (t) parts.push(t);
      }
      return parts.map((p) => (typeof p === 'string' ? f.createStringLiteral(p) : p)).reduce((a, b) => f.createAdd(a, b));
    };
    return (root) => ts.visitNode(root, visit);
  }]);
  const code = ts.createPrinter({ removeComments: true }).printFile(out.transformed[0]);
  out.dispose();
  return [...ids].map(([t, id]) => `const ${id} = ${JSON.stringify(t)};\n`).join('') + code;
};

/** The esbuild plugin. For the main thread's bundle. */
export const shareMarkShapesPlugin = {
  name: 'share-mark-shapes',
  setup(build) {
    build.onLoad({ filter: /[\\/]packages[\\/]engine[\\/]provider-logo-glyphs\.ts$/ }, async (args) => ({
      contents: shareMarkShapes(await readFile(args.path, 'utf8'), args.path), loader: 'ts',
    }));
  },
};
