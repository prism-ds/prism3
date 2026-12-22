/**
 * THE TOKEN DESCRIPTIONS AND THEME NOTES STAY OUT OF THE MAIN THREAD (#5783).
 *
 * `modes.ts` and `tree.ts` write a `$description` on every token, and `theme-brand.ts` writes a note for each choice it
 * makes. Those are the DTCG export's words and the panel's. The main thread builds the same theme to write it into Figma,
 * and Figma's own descriptions come from `figma-description.ts`, never from a `$description` (#1623 sign-off). So this
 * esbuild step empties them on the way into `main.js`, about 34 KB. The iframe bundles the files whole, and the files on
 * disk are untouched.
 *
 * WHAT IT EMPTIES, and nothing else: in `modes.ts` and `tree.ts`, the argument a call passes to a parameter named
 * `description` and the value of a property named `description` or `$description`; in `theme-brand.ts`, each
 * `notes.push(…)` statement. A name passed along
 * (`$description: description`) stays, since it costs nothing. An error message is none of these, so every one stays.
 *
 * `test-token-prose-drop.ts` holds the plans equal with and without it, and fails by name when a main-thread module starts
 * to read a description or a note. `lint-bundle-prose.ts` arm E reads the built bundle for the text.
 */
import ts from 'typescript';
import { readFile } from 'node:fs/promises';
const PROSE = new Set(['description', '$description']);
/** One engine file with its token prose emptied. Throws when it finds none. */
export const dropTokenProse = (source, fileName) => {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  let dropped = 0;
  // The file's own helpers that take a `description`, and where in the call it goes.
  const params = new Map();
  const notesOnly = /theme-brand\.ts$/.test(fileName);
  const collect = (n) => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer && ts.isArrowFunction(n.initializer)) {
      const at = n.initializer.parameters.findIndex((p) => ts.isIdentifier(p.name) && PROSE.has(p.name.text));
      if (at >= 0) params.set(n.name.text, at);
    }
    ts.forEachChild(n, collect);
  };
  if (!notesOnly) collect(sf);
  const empty = (e) => {
    if (ts.isIdentifier(e) || ts.isPropertyAccessExpression(e) || (ts.isStringLiteral(e) && e.text === '')) return e;
    dropped++;
    return ts.factory.createStringLiteral('');
  };
  const out = ts.transform(sf, [(ctx) => {
    const visit = (n) => {
      if (notesOnly && ts.isExpressionStatement(n) && ts.isCallExpression(n.expression) && ts.isPropertyAccessExpression(n.expression.expression)
        && n.expression.expression.name.text === 'push' && ts.isIdentifier(n.expression.expression.expression) && n.expression.expression.expression.text === 'notes') {
        dropped++;
        return ts.factory.createEmptyStatement();
      }
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && params.has(n.expression.text)) {
        const at = params.get(n.expression.text);
        return ts.visitEachChild(ts.factory.updateCallExpression(n, n.expression, n.typeArguments, n.arguments.map((a, i) => (i === at ? empty(a) : a))), visit, ctx);
      }
      if (!notesOnly && ts.isPropertyAssignment(n) && PROSE.has(n.name.text)) return ts.factory.updatePropertyAssignment(n, n.name, empty(n.initializer));
      return ts.visitEachChild(n, visit, ctx);
    };
    return (root) => ts.visitNode(root, visit);
  }]);
  const code = ts.createPrinter({ removeComments: true }).printFile(out.transformed[0]);
  out.dispose();
  if (!dropped) throw new Error(`${fileName}: no token prose found, so nothing was dropped`);
  return code;
};
/** The esbuild plugin. For the main thread's bundle only. */
export const dropTokenProsePlugin = {
  name: 'drop-token-prose',
  setup(build) {
    build.onLoad({ filter: /[\\/]packages[\\/]engine[\\/](modes|tree|theme-brand)\.ts$/ }, async (args) => ({
      contents: dropTokenProse(await readFile(args.path, 'utf8'), args.path), loader: 'ts',
    }));
  },
};
