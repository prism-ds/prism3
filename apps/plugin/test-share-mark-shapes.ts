/**
 * THE PROVIDER MARKS ARE THE SAME DOCUMENTS WITH THEIR SHARED SHAPES WRITTEN ONCE (#5783) — `share-mark-shapes.mjs`.
 *
 *   npx tsx apps/plugin/test-share-mark-shapes.ts
 *
 *   same/…    every export of the glyph module, bundled through the step, is what the engine's own module exports.
 *   once/…    in the main thread's bundle, no shape that two marks draw is written twice.
 *
 * INDEPENDENCE (docs/34): the reference is the engine's module bundled without the step; the subject is the same module with it. `once/`
 * builds with the plugin list `build.mjs` names, read from its text, so the step left out of the build fails here.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `shareMarkShapesPlugin` dropped from `build.mjs` → `once/shapes`;
 *   - a piece joined in the wrong order or dropped → `same/PROVIDER_LOGO_DOCUMENTS`.
 */
import { build, type Plugin } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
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

const mainPlugins = /plugins: \[([^\]]*slimLeverManifestPlugin[^\]]*)\]/.exec(readFileSync(resolve(HERE, 'build.mjs'), 'utf8'))?.[1] ?? '';
const js = await bundle('src/main.ts', mainPlugins.includes('shareMarkShapesPlugin') ? [step] : []);
const drawn = new Map<string, number>();
for (const doc of new Set(Object.values(whole.PROVIDER_LOGO_DOCUMENTS))) for (const [, d] of doc.matchAll(/ d="([^"]{41,})"/g)) drawn.set(d, (drawn.get(d) ?? 0) + 1);
const twice = [...drawn].filter(([, n]) => n > 1).map(([d]) => d);
const times = (d: string): number => js.split(d).length - 1;
ok(twice.length > 10 && twice.every((d) => times(d) > 0), `once/${twice.length} shapes are drawn by two marks or more, and main.js holds each`);
const again = twice.filter((d) => times(d) > 1);
ok(again.length === 0, 'once/shapes', `${again.length} shapes are in main.js more than once, the first "${again[0]?.slice(0, 40)}…". Is shareMarkShapesPlugin in build.mjs's main entry?`);

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
