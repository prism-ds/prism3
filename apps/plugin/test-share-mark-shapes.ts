/**
 * THE PROVIDER MARKS ARE THE SAME DOCUMENTS WITH THEIR SHAPES SHARED AND PACKED (#5783) — `share-mark-shapes.mjs`.
 *
 *   npx tsx apps/plugin/test-share-mark-shapes.ts
 *
 *   same/…    every export of the glyph module, bundled through the step, is what the engine's own module exports.
 *   lazy/…    every document is unpacked when it's read, not when the plugin starts.
 *   packed/…  the main thread's bundle holds no long shape as the engine writes it.
 *   once/…    and holds no long piece of a mark twice.
 *
 * INDEPENDENCE (docs/34): the reference is the engine's module bundled without the step; the subject is the same module with it. `packed/`
 * and `once/` build with the plugin list `build.mjs` names, read from its text, so the step left out of the build fails here.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `shareMarkShapesPlugin` dropped from `build.mjs` → `packed/shapes`;
 *   - shapes shared but not packed → `packed/shapes`;
 *   - shapes packed but not shared → `once/pieces`;
 *   - a run spelled wrong, or a piece joined in the wrong order → `same/PROVIDER_LOGO_DOCUMENTS`;
 *   - a document written as a value, not a getter → `lazy/documents`.
 */
import { build, type Plugin } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { shareMarkShapesPlugin } from './share-mark-shapes.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};
const bundle = async (entry: string, plugins: Plugin[]): Promise<string> => (await build({
  absWorkingDir: HERE, entryPoints: [entry], bundle: true, write: false, format: 'esm', target: 'es2020', logLevel: 'silent', plugins,
  minifySyntax: true, minifyWhitespace: true, define: { PRISM3_BUILD: '"test"', PRISM3_DEV: 'false', PRISM3_NETWORK: 'true' },
})).outputFiles[0].text;

const step = shareMarkShapesPlugin as Plugin;
const glyphs = async (plugins: Plugin[]): Promise<Record<string, Record<string, string>>> =>
  import(`data:text/javascript;base64,${Buffer.from(await bundle('../../packages/engine/provider-logo-glyphs.ts', plugins)).toString('base64')}`);
const [whole, shared] = await Promise.all([glyphs([]), glyphs([step])]);
ok(Object.keys(whole.PROVIDER_LOGO_DOCUMENTS).length > 80, 'same/premise: the engine module holds the marks');
for (const name of Object.keys(whole)) {
  ok(JSON.stringify(shared[name]) === JSON.stringify(whole[name]), `same/${name}`);
}

const eager = Object.entries(Object.getOwnPropertyDescriptors(shared.PROVIDER_LOGO_DOCUMENTS)).filter(([, d]) => !d.get).map(([n]) => n);
ok(eager.length === 0, 'lazy/documents', `${eager.length} are built at launch, the first ${eager[0]}`);

const mainPlugins = /plugins: \[([^\]]*slimLeverManifestPlugin[^\]]*)\]/.exec(readFileSync(resolve(HERE, 'build.mjs'), 'utf8'))?.[1] ?? '';
const used = mainPlugins.includes('shareMarkShapesPlugin') ? [step] : [];
const long = [...new Set(Object.values(whole.PROVIDER_LOGO_DOCUMENTS).flatMap((doc) => [...doc.matchAll(/ d="([^"]{41,})"/g)].map((m) => m[1])))];
const js = await bundle('src/main.ts', used);
const left = long.filter((d) => js.includes(d));
ok(long.length > 100 && js.includes('payment/klarna'), `packed/premise: ${long.length} shapes to look for, in a bundle that names the marks`);
ok(left.length === 0, 'packed/shapes', `${left.length} shapes are in main.js whole, the first "${left[0]?.slice(0, 40)}…". Is shareMarkShapesPlugin in build.mjs's main entry?`);

const pieces = new Map<string, number>();
const file = ts.createSourceFile('glyphs.js', await bundle('../../packages/engine/provider-logo-glyphs.ts', used), ts.ScriptTarget.Latest, true);
const visit = (n: ts.Node): void => {
  if (ts.isStringLiteralLike(n) && n.text.length > 40) pieces.set(n.text, (pieces.get(n.text) ?? 0) + 1);
  ts.forEachChild(n, visit);
};
visit(file);
const again = [...pieces].filter(([, n]) => n > 1).map(([t]) => t);
ok(pieces.size > 60, `once/premise: ${pieces.size} long pieces in the glyph module`);
ok(again.length === 0, 'once/pieces', `${again.length} are written more than once, the first "${again[0]?.slice(0, 40)}…"`);

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
