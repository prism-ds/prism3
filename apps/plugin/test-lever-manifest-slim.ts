/**
 * THE MAIN THREAD'S LEVER MANIFEST HOLDS WHAT IT READS, AND NO MORE (#5710) — `slim-lever-manifest.mjs`.
 *
 *   npx tsx apps/plugin/test-lever-manifest-slim.ts
 *
 *   readers/…  the main bundle's modules that name `leverManifest` are the ones listed here, each of which `same/` runs.
 *   cut/…      the bundled manifest has every lever, each with its key and options as authored, and nothing else.
 *   same/…     the notices Apply gives for Field style, Search field style and Tag style read the same, for every pair of
 *              settings, with the whole manifest and with the slim one.
 *
 * INDEPENDENCE (docs/34): the reference is the whole manifest, imported here; the subject is what esbuild writes through
 * the plugin. The reader list is typed here and compared to the files esbuild put in the real main entry's bundle. That
 * `build.mjs` uses the plugin is `lint-bundle-prose.ts` arm D, over the built `dist/main.js`.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `options` dropped from `KEEP` → `cut/keys and options`, and every `same/`;
 *   - `description` added to `KEEP` → `cut/nothing else`;
 *   - a new main-thread module reading `leverManifest` → `readers/listed`, naming it.
 */
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leverManifest, type BrandInput, type Lever } from '@prism3/engine';
import { fieldStyleNote, searchFieldStyleNote } from './src/field-style-note';
import { tagStyleNote } from './src/tag-style-note';
import { slimLeverManifestPlugin } from './slim-lever-manifest.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
/** `levers.ts` defines it and `index.ts` passes it on; the two notes read it. */
const KNOWN = ['apps/plugin/src/field-style-note.ts', 'apps/plugin/src/tag-style-note.ts', 'packages/engine/index.ts', 'packages/engine/levers.ts'];

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const common = {
  absWorkingDir: REPO, bundle: true, write: false, target: 'es2020', logLevel: 'silent', plugins: [slimLeverManifestPlugin],
  define: { PRISM3_BUILD: '"test"', PRISM3_DEV: 'true', PRISM3_NETWORK: 'true' },
} as const;
const [main, notes] = await Promise.all([
  build({ ...common, entryPoints: ['apps/plugin/src/main.ts'], format: 'iife', outfile: 'main.js', metafile: true }),
  build({ ...common, format: 'esm', stdin: { resolveDir: HERE, loader: 'ts', contents: `
    export { leverManifest } from '@prism3/engine';
    export { fieldStyleNote, searchFieldStyleNote } from './src/field-style-note';
    export { tagStyleNote } from './src/tag-style-note';` } }),
]);

console.log('\nreaders: who reads the manifest on the main thread');
const code = (f: string): string => readFileSync(resolve(REPO, f), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
const readers = Object.keys(main.metafile!.inputs).filter((f) => /\.ts$/.test(f) && /\bleverManifest\b/.test(code(f))).sort();
ok(eq(readers, KNOWN), 'readers/listed', `found ${readers.join(', ')}. Add a new reader's output to same/, and any field it reads to KEEP in slim-lever-manifest.mjs`);

type Side = { leverManifest: Lever[]; fieldStyleNote: typeof fieldStyleNote; searchFieldStyleNote: typeof searchFieldStyleNote; tagStyleNote: typeof tagStyleNote };
const slim = await import(`data:text/javascript;base64,${Buffer.from(notes.outputFiles[0].text).toString('base64')}`) as Side;
const full: Side = { leverManifest, fieldStyleNote, searchFieldStyleNote, tagStyleNote };

console.log('\ncut: the slim manifest');
const pick = (l: Lever) => ({ key: l.key, options: l.options });
ok(leverManifest.length > 50 && eq(slim.leverManifest.map(pick), leverManifest.map(pick)), `cut/keys and options, on ${leverManifest.length} levers`);
// `stops` is joined on at load from a table the main thread resolves against, so it costs no text here.
const extra = [...new Set(slim.leverManifest.flatMap((l) => Object.keys(l)))].filter((k) => !['key', 'options', 'stops'].includes(k));
ok(extra.length === 0, 'cut/nothing else', `the slim manifest also holds ${extra.join(', ')}`);

console.log('\nsame: the notices read the same');
for (const [note, key] of [['fieldStyleNote', 'fieldStyle'], ['searchFieldStyleNote', 'searchFieldStyle'], ['tagStyleNote', 'tagStyle']] as const) {
  const values = leverManifest.find((l) => l.key === key)!.options!.map((o) => o.value);
  const brands = [null, {}, ...values.map((v) => ({ [key]: v }))] as (BrandInput | null)[];
  const run = (s: Side): string[] => brands.flatMap((was) => brands.slice(1).map((now) => s[note](was, now!)));
  const [a, b] = [run(full), run(slim)];
  const label = leverManifest.find((l) => l.key === key)!.options!.map((o) => o.label);
  ok(label.some((l) => a.some((t) => t.includes(l))), `same/${key} is not vacuous`);
  ok(eq(a, b), `same/${key}, ${a.length} changes`, b.find((t, i) => t !== a[i]));
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
