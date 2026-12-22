/**
 * THE MAIN THREAD WRITES THE SAME THEME WITHOUT THE TOKEN PROSE (#5783) — `drop-token-prose.mjs`.
 *
 *   npx tsx apps/plugin/test-token-prose-drop.ts
 *
 *   readers/…  no module `main.js` bundles reads a token's description or a theme's notes, except the ones that write them.
 *   same/…     every plan Apply projects is byte-equal with the whole engine and the slim one, for each example brand and
 *              for settings that reach the other branches; and a refused brand is refused in the same words.
 *   cut/…      the slim theme differs from the whole one in its notes alone, and the slim tree in its descriptions alone.
 *
 * INDEPENDENCE (docs/34): the reference is the engine imported here; the subject is what esbuild writes through the plugin.
 * `readers/` asks the type checker where each name is declared, over the files esbuild put in the real main entry's bundle.
 * That `build.mjs` uses the plugin is `lint-bundle-prose.ts` arm E, over the built `dist/main.js`.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - `rr.description` or `theme.notes` read in a main-thread module → `readers/none`, naming the file and line;
 *   - `$value` added to the emptied names → `same/plans`;
 *   - every `.push(…)` dropped, not only `notes` → `same/plans` or `cut/theme`.
 */
import { build } from 'esbuild';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { EXAMPLE_BRANDS_JSON, brandTheme, buildTree, type BrandInput } from '@prism3/engine';
import { themePlans } from './src/apply-theme';
import { dropTokenProsePlugin } from './drop-token-prose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`); }
};

const common = {
  absWorkingDir: REPO, bundle: true, write: false, target: 'es2020', logLevel: 'silent', plugins: [dropTokenProsePlugin],
  define: { PRISM3_BUILD: '"test"', PRISM3_DEV: 'true', PRISM3_NETWORK: 'true' },
} as const;
const [main, engine] = await Promise.all([
  build({ ...common, entryPoints: ['apps/plugin/src/main.ts'], format: 'iife', outfile: 'main.js', metafile: true }),
  build({ ...common, format: 'esm', stdin: { resolveDir: HERE, loader: 'ts', contents: `
    export { brandTheme, buildTree } from '@prism3/engine';
    export { themePlans } from './src/apply-theme';` } }),
]);

console.log('\nreaders: who reads a description or a note on the main thread');
const PROSE = ['notes', 'description', '$description'];
/** The DTCG tree and its overlay pass the prose along. Of the overlay, the main bundle holds only what names the CSS variables. */
const WRITERS = ['packages/engine/tree.ts', 'packages/engine/emit-dtcg-overlay.ts'];
/** Where the prose is declared. */
const DECLARED = /^packages\/engine\/(modes|tree|theme-types|theme-brand)\.ts$/;
const inBundle = Object.entries(Object.values(main.metafile!.outputs)[0].inputs).filter(([f, x]) => /\.ts$/.test(f) && x.bytesInOutput > 0).map(([f]) => resolve(REPO, f));
const config = ts.getParsedCommandLineOfConfigFile(resolve(HERE, 'tsconfig.main.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(String(d.messageText)); } })!;
const program = ts.createProgram([...inBundle, ...config.fileNames.filter((f) => f.endsWith('.d.ts'))], config.options);
const checker = program.getTypeChecker();
const rel = (f: string): string => relative(REPO, f);
const reads: string[] = [];
let writers = 0;
for (const file of inBundle) {
  const sf = program.getSourceFile(file)!;
  const visit = (n: ts.Node): void => {
    const name = ts.isPropertyAccessExpression(n) ? n.name
      : ts.isBindingElement(n) && ts.isObjectBindingPattern(n.parent) ? (n.propertyName ?? n.name) : undefined;
    if (name && PROSE.includes(name.getText(sf))) {
      const symbol = ts.isPropertyAccessExpression(n) ? checker.getSymbolAtLocation(name) : checker.getTypeAtLocation(n.parent).getProperty(name.getText(sf));
      const from = symbol?.declarations?.map((d) => rel(d.getSourceFile().fileName)) ?? [];
      // The token tree is untyped, so `$description` counts wherever it is read.
      if (name.getText(sf) === '$description' || from.some((f) => DECLARED.test(f))) {
        if (WRITERS.includes(rel(file))) writers++;
        else reads.push(`${rel(file)}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${n.getText(sf)}`);
      }
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
}
ok(writers >= 5 && inBundle.length > 100, `readers/the token tree is seen passing them along (${writers} times), so a read can be seen`);
ok(reads.length === 0, 'readers/none', `${reads.join('; ')}. main.js holds these empty: read figma-description.ts, or keep the text in drop-token-prose.mjs`);

type Side = { brandTheme: typeof brandTheme; buildTree: typeof buildTree; themePlans: typeof themePlans };
const slim = await import(`data:text/javascript;base64,${Buffer.from(engine.outputFiles[0].text).toString('base64')}`) as Side;
const full: Side = { brandTheme, buildTree, themePlans };

const examples = Object.entries(EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>);
const base = examples[0][1];
/** Settings that take the branches the example brands leave alone. */
const settings: [string, Partial<BrandInput>][] = [
  ['wireframe', { modes: ['light', 'dark', 'wireframe'] } as Partial<BrandInput>],
  ['compact', { density: 'compact' } as Partial<BrandInput>],
  ['no wash', { outlineInteraction: 'none' } as Partial<BrandInput>],
  ['neutral wash', { outlineInteraction: 'overlay-neutral' } as Partial<BrandInput>],
  ['opaque fill', { outlineInteraction: 'opaque-fill' } as Partial<BrandInput>],
  ['strict contrast', { strictInteractiveContrast: true } as Partial<BrandInput>],
  ['subtle inks', { statusSubtleInks: true } as Partial<BrandInput>],
];
const brands: [string, BrandInput][] = [...examples, ...settings.map(([n, s]): [string, BrandInput] => [n, { ...base, ...s }])];
/** The plans it projects, or the words it refuses in. The theme they were built from is `cut/theme`'s. */
const outcome = (f: () => object): string => { try { return JSON.stringify({ ...f(), theme: undefined }); } catch (e) { return `refused: ${(e as Error).message}`; } };
const firstDiff = (a: string, b: string): string => { let i = 0; while (i < a.length && a[i] === b[i]) i++; return `…${a.slice(Math.max(0, i - 60), i + 60)}… became …${b.slice(Math.max(0, i - 60), i + 60)}…`; };

console.log('\nsame: what Apply writes');
const seen = new Set<string>();
const repeats: string[] = [];
for (const [name, input] of brands) {
  const [a, b] = [outcome(() => full.themePlans(input)), outcome(() => slim.themePlans(input))];
  if (seen.has(a)) repeats.push(name);
  seen.add(a);
  ok(!a.startsWith('refused') && a.length > 100_000, `same/${name} projects`, a.slice(0, 200));
  ok(a === b, `same/plans, ${name}, ${a.length} characters`, a === b ? '' : firstDiff(a, b));
}
ok(seen.size === brands.length, 'same/each brand and setting projects differently, so each is its own case', `${repeats.join(', ')} repeats another`);
const refused: [string, unknown][] = [
  ['an unknown surface palette', { ...base, surfaces: { light: { base: { palette: 'no-such-palette', step: 100 } } } }],
  ['an override of an unknown role', { ...base, overrides: { light: { 'no.such.role': { palette: 'neutral', step: 500 } } } }],
  ['no brand color', { ...base, primary: undefined }],
];
for (const [name, input] of refused) {
  const [a, b] = [outcome(() => full.themePlans(input as BrandInput)), outcome(() => slim.themePlans(input as BrandInput))];
  ok(a.startsWith('refused') && a === b, `same/refused, ${name}`, `${a.slice(0, 200)} | ${b.slice(0, 200)}`);
}

console.log('\ncut: what is gone');
const without = (drop: readonly string[]) => (k: string, v: unknown): unknown => (drop.includes(k) ? undefined : v);
for (const [name, input] of examples) {
  const [ft, st] = [full.brandTheme(input), slim.brandTheme(input)];
  ok(ft.notes.length > 5 && st.notes.length < ft.notes.length, `cut/${name}'s notes, ${ft.notes.length} to ${st.notes.length}`);
  ok(JSON.stringify(ft, without(['notes'])) === JSON.stringify(st, without(['notes'])), `cut/theme, ${name}: the notes and nothing else`);
  const tree = (s: Side, t: typeof ft): string => JSON.stringify(s.buildTree(t).tree, without(['$description', 'description', 'decisions']));
  ok(tree(full, ft) === tree(slim, st), `cut/tree, ${name}: the descriptions and nothing else`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
