/**
 * Style guides draw no table from the brand layer of a file with an added brand (#5904).
 *
 *   npx tsx apps/plugin/test-style-guide-brand-layer.ts
 *
 *   plan/…    Prism3's example with its second brand, written by the plugin's own Apply Theme: no table is planned from the
 *             hidden `brand` collection, `core`'s are, though it is hidden too, and every value still resolves.
 *   page/…    Docs' list of what can be drawn leaves the collection out.
 *   own/…     a `brand` collection a designer published is drawn as any other.
 *   file/…    tables an earlier version drew from it: an unedited one goes with the next full run, an edited one stays.
 *
 * INDEPENDENCE (docs/34): what must be drawn is read off the same brand themed alone, never off the rule. Each value is
 * resolved here, alias by alias.
 *
 * Mutations this fails by name, in `src/style-guide.ts`: `isBrandLayer` always false → `plan/…`, `page/…`, `file/…`; its name
 * check gone, so every hidden collection is left out → `plan/core…`; its hidden check gone → `own/…`; the layer dropped from
 * the catalog altogether → `plan/every value…`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { DocsHost } from './docs-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { brandFamilyFaces } from './src/preload-fonts';
import { ensureDocsParts } from './src/docs-parts';
import { catalogFor, planStyleGuide, readCatalog, runStyleGuide } from './src/style-guide';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail = ''): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}${detail ? ` (${detail})` : ''}`);
  else { failed++; console.error(`  ✗ ${label}${detail ? `\n      got: ${detail}` : ''}`); }
};

/** A file themed with `brand` by Apply Theme. */
const themed = async (brand: BrandInput): Promise<FileShim> => {
  const f = new FileShim(), p = themePlans(brand);
  (f as Any).faces = [...p.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(p.brandPlan, p.textPlan)];
  await runApplyTheme(brand, f as Any);
  return f;
};
const two = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3;
/** Prism3's example without its second brand. */
const alone = (): BrandInput => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(two) as Any;
  const without = (o: object | undefined) => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  return { ...rest, overrides: without(rest.overrides), surfaces: without(rest.surfaces) };
};
const PART = 'prism3-style-guide';
const under = (n: Any): Any[] => [n, ...((n._kids ?? []) as Any[]).flatMap(under)];
const read = (n: Any, key: string): string => Object.entries(n._data as Record<string, string>).find(([k]) => k.endsWith(`/${key}`))?.[1] ?? '';

const main = async (): Promise<void> => {
  console.log('\na file with an added brand');
  const planOf = async (f: FileShim) => { const { catalog } = await readCatalog(f as Any); return { catalog, plan: planStyleGuide(catalog, null, {}) }; };
  const file = await themed(two);
  const { catalog, plan } = await planOf(file), before = (await planOf(await themed(alone()))).plan;
  const nameOf = (id: string): string => file.collections.find((c: Any) => c.id === id)?.name ?? id;
  const layer = file.collections.find((c: Any) => c.name === 'brand');
  ok(!!layer && file.vars.filter((v: Any) => v.variableCollectionId === layer.id).length > 1000 && file.vars.filter((v: Any) => nameOf(v.variableCollectionId) === 'core').every((v: Any) => v.hiddenFromPublishing),
    'plan/control: the file holds a hidden `brand` collection, and all of `core` is hidden too');
  const fromLayer = plan.tables.filter((t) => t.collectionId === layer.id);
  ok(!fromLayer.length, 'plan/no table is drawn from the `brand` collection', fromLayer.map((t) => t.title).join(', '));
  const but = (p: typeof plan): string => p.tables.filter((t) => !t.columns).map((t) => t.title).join(', '), titles = but(plan), want = but(before);
  ok(before.tables.length > 40 && titles === want, 'plan/core and the rest draw the tables they do for one brand', titles === want ? `${plan.tables.length} tables` : `${titles}\n      for: ${want}`);
  const byId = new Map<string, Any>(file.vars.map((v: Any) => [v.id, v]));
  const hex = (id: string, mode: string): string => {
    for (let v = byId.get(id), m = mode, hop = 0; v && hop < 12; hop++) {
      const x = v.valuesByMode[m];
      // A tint held as a step at an opacity is no plain color here, and is skipped.
      if (x?.type !== 'VARIABLE_ALIAS') return x?.r === undefined ? '' : `#${[x.r, x.g, x.b].map((n: number) => Math.round(n * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
      v = byId.get(x.id);
      m = file.collections.find((c: Any) => c.id === v.variableCollectionId)!.defaultModeId ?? file.collections.find((c: Any) => c.id === v.variableCollectionId)!.modes[0].modeId;
    }
    return '';
  };
  const colors = plan.tables.filter((t) => nameOf(t.collectionId) === 'color').flatMap((t) => t.rows.flatMap((r) => r.cells.map((c) => ({ name: r.name, got: c.value.split(' ')[0].toUpperCase(), want: hex(r.variableId, c.modeId) })))).filter((c) => c.want);
  const wrong = colors.filter((c) => c.got !== c.want);
  // Light and Dark of every color role: the sheets show those two (#4488).
  ok(colors.length > 450 && !wrong.length, 'plan/every value is still read through the layer', `${colors.length} colors${wrong.length ? `; ${wrong.slice(0, 3).map((c) => `${c.name} ${c.got} for ${c.want}`).join('; ')}` : ''}`);
  const first = plan.tables.find((t) => t.title === 'Text' && nameOf(t.collectionId) === 'color')!.rows.slice(0, 3).map((r) => (r.cells[0] as Any).from).join();
  ok(first === 'neutral/950,neutral/550,neutral/450', 'plan/a row names the palette step past the layer, not the layer', first);
  const listed = catalogFor(catalog, null, true).collections.map((c) => c.name);
  ok(listed.includes('core') && listed.includes('color') && !listed.includes('brand'), 'page/Docs lists core and color, and not the brand layer', listed.slice(0, 3).join(', '));

  console.log('\na collection named brand');
  /** A `brand` collection and a `palette` one, two ramps in each, on a file's canvas. */
  const host: Any = new DocsHost(['brand', 'palette'].map((id) => ({ id: `C:${id}`, name: id, modes: [{ modeId: `${id}:0`, name: 'Default' }], defaultModeId: `${id}:0` })),
    ['brand', 'palette'].flatMap((id) => ['coral', 'teal'].flatMap((ramp) => [1, 2].map((n): Any => ({ id: `V:${id}/${ramp}/${n}`, name: `acme/${id}/${ramp}/${n}`, variableCollectionId: `C:${id}`, resolvedType: 'COLOR', description: '', scopes: [], hiddenFromPublishing: false, valuesByMode: { [`${id}:0`]: { r: n / 5, g: 0, b: 0, a: 1 } } })))));
  const parts = host.page('↳ File Components');
  host.page('↳ Primitive tokens'); host.page('↳ Semantic tokens');
  const run = (): Promise<Any> => runStyleGuide(host.api, null, {}, { yieldTo: async () => undefined, parts: (want: Any) => ensureDocsParts(host.api, parts, want) } as Any);
  const drawn = (): string[] => host.pages.flatMap(under).map((n: Any) => read(n, PART)).filter(Boolean).map((k: string) => k.split('|').slice(1).join('|')).sort();
  await run();
  const all = ['C:brand|acme/brand/coral', 'C:brand|acme/brand/teal', 'C:palette|acme/palette/coral', 'C:palette|acme/palette/teal'];
  ok(drawn().join() === all.join(), 'own/a published `brand` collection is a designer\'s, and is drawn', drawn().join(', '));

  // Now it is the hidden layer, as a file that was drawn by an earlier version holds it.
  for (const v of host.vars) if (v.variableCollectionId === 'C:brand') v.hiddenFromPublishing = true;
  const edited = host.pages.flatMap(under).find((n: Any) => read(n, PART).endsWith('acme/brand/teal'));
  const word = under(edited).find((n: Any) => n.type === 'TEXT' && n.characters === '2');
  word.characters = 'Seafoam';
  await run();
  ok(drawn().join() === all.slice(1).join(), 'file/an unedited table drawn from the layer goes with the next full run, and an edited one stays', drawn().join(', '));
  ok(word.removed === false && word.characters === 'Seafoam', 'file/with the edit in it');

  if (failed) { console.error(`\n${failed} brand layer check(s) failed`); process.exit(1); }
  console.log(`\nstyle guides and the brand layer: all checks pass — ${executed} assertions executed`);
};
void main();
