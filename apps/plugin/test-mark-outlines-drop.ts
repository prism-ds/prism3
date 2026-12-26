/**
 * THE PANEL'S PROVIDER MARKS HAVE NO OUTLINES UNLESS A PICTURE DRAWS THEM (#5787, #5484) — `drop-mark-outlines.mjs`.
 *
 *   npx tsx apps/plugin/test-mark-outlines-drop.ts
 *
 *   cut/…      every mark keeps its name, elements, paints and size; only path data goes, and all of it goes from every
 *              mark but the drawn ones, which stay whole.
 *   drawn/…    the marks in the components' pictures, for each example brand, are the ones kept whole.
 *   readers/…  in the panel's bundle only the picture drawer reads a plan's artwork (`glyphSvg`), and the ones that name
 *              `PROVIDER_LOGO_DOCUMENTS` are listed here.
 *   same/…     the Component specs files are byte-equal with whole and cut marks, for each example brand and for a brand
 *              that turns the component settings, and so is the component catalog.
 *   refused/…  a malformed brand is refused by both, in the same words.
 *
 * INDEPENDENCE (docs/34): the reference side bundles the file on disk; the subject bundles it through the plugin. The
 * reader list is typed here and compared to the files esbuild put in the real panel entry. That `build.mjs` uses the
 * plugin is `build.mjs`'s own check on `ui.html`.
 *
 * BY-NAME MUTATIONS (each proven red, then restored):
 *   - the step removes `fill` too → `cut/only path data`;
 *   - `component-specs.ts` reads `n.glyphSvg` → `readers/artwork`, naming the file;
 *   - `button/apple-pay-black` out of `DRAWN_MARKS` → `drawn/aurora` (and each other brand), naming it;
 *   - `dropMarkOutlinesPlugin` out of `build.mjs` → the build stops: "provider mark outlines reached the panel".
 */
import { build, type Plugin } from 'esbuild';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { brandTheme, leverManifest, type BrandInput } from '@prism3/engine';
import { brandMaterializer, componentDefs, pictureSource, type PictureNode } from '@prism3/engine/components';
import { chromeCss } from '../studio/chrome/esbuild-plugin.mjs';
import { DRAWN_MARKS, dropMarkOutlinesPlugin } from './drop-mark-outlines.mjs';
import { maintainerProsePlugin } from './strip-maintainer-prose.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
/** The generated file, and the two that read a document: a tile's first fill, and a plan's `glyphSvg`. */
const KNOWN = ['packages/engine/anatomy-figma.ts', 'packages/engine/components/provider-logo.ts', 'packages/engine/provider-logo-glyphs.ts'];

let failed = 0; let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (!cond) failed++;
  console.log(`  ${cond ? '✓' : '✗'} ${label}${!cond && detail ? ` — ${detail}` : ''}`);
};
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

type Side = {
  docs: Record<string, string>;
  files: (input: BrandInput, slug: string) => { name: string; text: string }[];
  catalog: unknown;
};
/** The panel's exporter and catalog, bundled as the panel bundles them, with or without the step. */
const side = async (plugins: Plugin[]): Promise<Side> => {
  const res = await build({
    stdin: {
      contents: `import { specsExporter } from './apps/studio/src/component-specs-chunk';
        import './apps/plugin/src/ui/component-catalog';
        import { componentCatalog } from './apps/studio/src/state/component-catalog';
        export { PROVIDER_LOGO_DOCUMENTS as docs } from './packages/engine/provider-logo-glyphs';
        export const files = specsExporter.files; export const catalog = componentCatalog();`,
      resolveDir: REPO, loader: 'ts',
    },
    bundle: true, write: false, format: 'cjs', platform: 'neutral', logLevel: 'silent',
    define: { PRISM3_HOST: '"figma"', PRISM3_DEV: 'false', PRISM3_NETWORK: 'true' }, plugins,
  });
  const m = { exports: {} as Side };
  new Function('module', 'exports', res.outputFiles[0]!.text)(m, m.exports);
  return m.exports;
};
const whole = await side([maintainerProsePlugin]);
const cut = await side([maintainerProsePlugin, dropMarkOutlinesPlugin]);

console.log('\ncut: only the path data goes');
{
  const names = Object.keys(whole.docs);
  ok(names.length > 80 && eq(names, Object.keys(cut.docs)), `cut/every mark, ${names.length}`);
  const gone = names.filter((n) => !DRAWN_MARKS.includes(n));
  const off = gone.filter((n) => cut.docs[n] !== whole.docs[n]!.replace(/ d="[^"]*"/g, ''));
  ok(off.length === 0, 'cut/only path data', off[0]);
  const left = gone.filter((n) => / d="/.test(cut.docs[n]!));
  ok(names.every((n) => / d="/.test(whole.docs[n]!)) && left.length === 0, 'cut/all path data', left[0]);
  const changed = DRAWN_MARKS.filter((n) => cut.docs[n] !== whole.docs[n]);
  ok(changed.length === 0, `cut/a drawn mark stays whole, ${DRAWN_MARKS.length}`, changed.join(', '));
}

console.log('\nreaders: only the picture drawer reads the artwork');
{
  const res = await build({
    entryPoints: [resolve(HERE, 'src/ui/entry.ts')], absWorkingDir: REPO, bundle: true, write: false, metafile: true, format: 'iife', logLevel: 'silent',
    loader: { '.css': 'text' }, plugins: [maintainerProsePlugin, chromeCss()],
    define: { PRISM3_HOST: '"figma"', PRISM3_BUILD: '"t"', PRISM3_TEST_HOOKS: 'false', PRISM3_DEV: 'true', PRISM3_NETWORK: 'true' },
  });
  // The modules with code in the bundle, so an engine file the bundler drops whole isn't counted as a reader.
  const files = Object.entries(Object.values(res.metafile.outputs)[0]!.inputs).filter(([p, v]) => v.bytesInOutput > 0 && /\.ts$/.test(p)).map(([p]) => p);
  const artwork: string[] = []; const documents: string[] = [];
  for (const p of files) {
    const text = readFileSync(resolve(REPO, p), 'utf8');
    if (text.includes('PROVIDER_LOGO_DOCUMENTS')) documents.push(p);
    if (!text.includes('glyphSvg')) continue;
    const sf = ts.createSourceFile(p, text, ts.ScriptTarget.Latest, true);
    const visit = (n: ts.Node): void => {
      const read = (ts.isPropertyAccessExpression(n) && n.name.text === 'glyphSvg')
        || (ts.isElementAccessExpression(n) && ts.isStringLiteralLike(n.argumentExpression) && n.argumentExpression.text === 'glyphSvg')
        || (ts.isBindingElement(n) && (n.propertyName ?? n.name).getText(sf) === 'glyphSvg');
      if (read) artwork.push(`${p}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1}`);
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  ok(files.includes('packages/engine/anatomy-figma.ts') && files.length > 200, `readers/the panel's modules, ${files.length}`);
  const others = artwork.filter((a) => !a.startsWith('packages/engine/picture-draw.ts:'));
  ok(others.length === 0, 'readers/artwork', others.join(', '));
  ok(eq(documents.sort(), KNOWN), 'readers/documents', documents.join(', '));
}

console.log('\ndrawn: the marks the pictures draw are the ones kept whole');
for (const [id, input] of Object.entries(JSON.parse(readFileSync(resolve(REPO, 'packages/engine/schema/example-brands.json'), 'utf8')) as Record<string, BrandInput>)) {
  const source = pictureSource(brandMaterializer(input, brandTheme(input)));
  const drawn = new Set<string>();
  const walk = (n: PictureNode): void => {
    if (n.glyphSvg) for (const [name, doc] of Object.entries(whole.docs)) if (doc === n.glyphSvg) drawn.add(name);
    n.children.forEach(walk);
  };
  // Each set's sample, and each state a component's details draw beside it.
  for (const d of componentDefs) if (d.figmaProperties) {
    walk(source.member(d.id)!);
    for (const state of source.axes(d.id).state ?? []) { const m = source.member(d.id, { state }); if (m) walk(m); }
  }
  ok(eq([...drawn].sort(), [...DRAWN_MARKS].sort()), `drawn/${id}`, `drawn ${[...drawn].sort().join(', ')}; kept ${DRAWN_MARKS.join(', ')}`);
}

console.log('\nsame: the export and the catalog read the same');
const examples = JSON.parse(readFileSync(resolve(REPO, 'packages/engine/schema/example-brands.json'), 'utf8')) as Record<string, BrandInput>;
/** What an export gives: its files, or the words it's refused in. */
const outcome = (s: Side, input: BrandInput): string => {
  try { return JSON.stringify(s.files(input, 'x')); } catch (e) { return `refused: ${(e as Error).message}`; }
};
{
  ok((whole.catalog as unknown[]).length > 50 && eq(whole.catalog, cut.catalog), `same/catalog, ${(whole.catalog as unknown[]).length} components`);
  let base = '';   // the first brand's export, which turning its settings must change
  for (const [id, input] of Object.entries(examples)) {
    const a = outcome(whole, input);
    base ||= a;
    ok(a.length > 1e6 && a === outcome(cut, input), `same/${id}, ${a.length} characters`);
  }
  // Each top-level setting that is a choice, at its last option: the component settings an export resolves.
  const first = Object.values(examples)[0]!;
  const turned = leverManifest.filter((l) => l.options?.length && !l.key.includes('.')).map((l) => [l.key, l.options!.at(-1)!.value] as const);
  const settings = { ...first, ...Object.fromEntries(turned) } as BrandInput;
  const a = outcome(whole, settings);
  ok(turned.length > 5 && a.length > 1e6 && a !== base && a === outcome(cut, settings), `same/${turned.length} settings turned`, a.slice(0, 120));
}

console.log('\nrefused: a malformed brand is refused in the same words');
{
  const first = Object.values(examples)[0]!;
  const bad = { 'a hue as text': { primary: { ...first.primary, h: '195' } }, 'a null hue': { primary: { ...first.primary, h: null } }, 'no primary': { primary: undefined } };
  for (const [what, change] of Object.entries(bad)) {
    const input = { ...first, ...change } as unknown as BrandInput;
    const a = outcome(whole, input);
    ok(a === outcome(cut, input) && a.startsWith('refused: '), `refused/${what}`, a.slice(0, 120));
  }
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
