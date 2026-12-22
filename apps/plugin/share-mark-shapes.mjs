/**
 * THE PROVIDER MARKS' SHAPES ARE BUNDLED ONCE, AND PACKED (#5783) — for the main thread's bundle.
 *
 * `packages/engine/provider-logo-glyphs.ts` holds one SVG document per mark, most of it path data. This esbuild step
 * makes it smaller in `main.js` in two ways, and both are undone exactly when a mark is read, so every document is the
 * string it was and what is drawn can't move. The file on disk is untouched.
 *
 *   · SHARED. A mark and its one-color twin draw the same shapes in other paints, and many documents repeat the same markup
 *     around them. Each repeated piece is one constant.
 *   · PACKED. Path data uses about 20 characters. The rest of printable ASCII is free, so each free character stands for
 *     a run of path data the marks repeat (`PACKED_RUNS`), and `unpackShape` puts the runs back.
 *
 * NOTHING IS UNPACKED AT LAUNCH BUT WHAT LAUNCH READS. Each document is a getter, so a mark's shapes are unpacked when
 * something reads that mark, not when Figma starts the plugin.
 *
 * `test-share-mark-shapes.ts` holds every document equal, and reads the built bundle for a shape left whole or written twice.
 */
import ts from 'typescript';
import { readFile } from 'node:fs/promises';

/** The end of the `<svg …>` line, or a `<path>`'s shape. The capture keeps each piece in what `split` returns. A shape of 40
 *  characters or fewer costs more to share or pack than it saves, so it stays in the markup around it. */
const PIECE = /( fill="none" xmlns="[^"]+">|(?<= d=")[^"]{41,})/;
const LONG = 40;
/** Never used as a code: what a string literal escapes, `/`, which could spell a path, a URL or a closing tag, and `!`,
 *  which `lint-voice.ts` reads as shouting in the built file. */
const NOT_CODES = '"\'`\\$/!';

/** The shapes with their most repeated pairs written as free characters, and what each character stands for. */
export const packShapes = (shapes) => {
  let text = shapes.join('\n');
  const used = new Set(text + NOT_CODES);
  const runs = new Map();
  for (let i = 33; i < 127; i++) {
    const code = String.fromCharCode(i);
    if (used.has(code)) continue;
    const pairs = new Map();
    for (let at = 0; at < text.length - 1; at++) {
      const pair = text.slice(at, at + 2);
      if (!pair.includes('\n')) pairs.set(pair, (pairs.get(pair) ?? 0) + 1);
    }
    const [pair, n] = [...pairs].reduce((a, b) => (b[1] > a[1] ? b : a), ['', 0]);
    if (n < 10) break;
    text = text.split(pair).join(code);
    // Spelled out in full, so unpacking is one pass whatever a run is built from.
    runs.set(code, [...pair].map((c) => runs.get(c) ?? c).join(''));
  }
  return { packed: text.split('\n'), runs };
};

const UNPACK = `const unpackShape = (packed: string): string => {
  let shape = '';
  for (const c of packed) shape += PACKED_RUNS[c] ?? c;
  return shape;
};\n`;

/** The glyph module with each repeated piece written once and every long shape packed. Throws when it finds neither. */
export const shareMarkShapes = (source, fileName = 'provider-logo-glyphs.ts') => {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const isDoc = (n) => ts.isStringLiteral(n) && n.text.startsWith('<svg ');
  const uses = new Map();
  const count = (n) => {
    if (isDoc(n)) for (const t of n.text.split(PIECE)) uses.set(t, (uses.get(t) ?? 0) + 1);
    ts.forEachChild(n, count);
  };
  count(sf);
  const ids = new Map([...uses].filter(([t, n]) => n > 1 && t.length > LONG).map(([t], i) => [t, `MARK_PIECE_${i + 1}`]));
  if (!ids.size) throw new Error(`${fileName}: no shape is repeated, so there is nothing to share`);
  const shapes = [...uses.keys()].filter((t) => t.length > LONG && /^[Mm]/.test(t));
  const { packed, runs } = packShapes(shapes);
  if (!runs.size) throw new Error(`${fileName}: no character is free to pack a shape with`);
  const packedOf = new Map(shapes.map((t, i) => [t, packed[i]]));

  const f = ts.factory;
  /** One document, joined from its pieces: plain text, a shared constant, and each shape unpacked. */
  const joined = (doc) => {
    const parts = [];
    for (const t of doc.split(PIECE)) {
      const piece = ids.has(t) ? f.createIdentifier(ids.get(t)) : packedOf.has(t) ? f.createStringLiteral(packedOf.get(t)) : undefined;
      if (piece) parts.push(packedOf.has(t) ? f.createCallExpression(f.createIdentifier('unpackShape'), undefined, [piece]) : piece);
      else if (typeof parts[parts.length - 1] === 'string') parts[parts.length - 1] += t;
      else if (t) parts.push(t);
    }
    return parts.map((p) => (typeof p === 'string' ? f.createStringLiteral(p) : p)).reduce((a, b) => f.createAdd(a, b));
  };
  // A document several marks draw is a constant in the file. It becomes a function, so it too waits to be read.
  const docNames = new Set();
  for (const st of sf.statements) {
    if (ts.isVariableStatement(st)) for (const d of st.declarationList.declarations) if (d.initializer && isDoc(d.initializer)) docNames.add(d.name.text);
  }
  const lazy = (e) => (isDoc(e) ? joined(e.text)
    : ts.isIdentifier(e) && docNames.has(e.text) ? f.createCallExpression(e, undefined, []) : undefined);
  const out = ts.transform(sf, [(ctx) => {
    const visit = (n) => {
      if (ts.isVariableDeclaration(n) && docNames.has(n.name.text)) {
        return f.updateVariableDeclaration(n, n.name, undefined, undefined, f.createArrowFunction(undefined, undefined, [], undefined, undefined, joined(n.initializer.text)));
      }
      const doc = ts.isPropertyAssignment(n) ? lazy(n.initializer) : undefined;
      if (doc) return f.createGetAccessorDeclaration(undefined, n.name, [], undefined, f.createBlock([f.createReturnStatement(doc)]));
      return ts.visitEachChild(n, visit, ctx);
    };
    return (root) => ts.visitNode(root, visit);
  }]);
  const code = ts.createPrinter({ removeComments: true }).printFile(out.transformed[0]);
  out.dispose();
  return [...ids].map(([t, id]) => `const ${id} = ${JSON.stringify(packedOf.get(t) ?? t)};\n`).join('')
    + `const PACKED_RUNS: Record<string, string> = ${JSON.stringify(Object.fromEntries(runs))};\n${UNPACK}${code}`;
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
