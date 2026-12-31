/**
 * EVERY OPTION IN DOCS CHANGES A SHEET, AND IS OFFERED WHERE IT DOES (#4882, Q-DX6 A). Each option's other value is drawn by the real
 * `runStyleGuide` over a brand's committed emission, and what differs from a draw with the defaults is compared with the kinds
 * Docs offers it for (`READ_BY`).
 *
 *   npx tsx apps/plugin/test-style-guide-options.ts
 *
 * INDEPENDENCE (docs/34): what an option changes is read off the drawn layers, never from the code that offers it.
 *
 * MUTATIONS, each failing by name: an option no sheet reads added to `PageOptions` → `<option>: changes a sheet`; `rem` offered for
 * `font` again → `rem: offered for the sheets it changes`; the planner no longer reading `aliases` → `aliases: changes a sheet`.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme, parseDesignMd, resolveAllModes } from '@prism3/engine';
import { DEFAULT_OPTIONS, READ_BY, drawOptions, type PageOptions } from '../studio/src/state/style-guides';
import { animationsOf, wholeFile } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { catalogFor, readCatalog, runStyleGuide } from './src/style-guide';
import type { StyleGuideKind } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine'), BRAND = 'aurora';
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (c) console.log(`  ✓ ${what}`); else { failed++; console.error(`  ✗ ${what}`); } };

const input = (parseDesignMd(readFileSync(join(ENGINE, 'examples', `${BRAND}.design.md`), 'utf8')) as Any).input, contract = resolveAllModes(brandTheme(input)) as Any;
const SHOWN = ['visible', 'characters', 'width', 'height', 'fills', 'strokes', 'effects', 'opacity', 'textStyleId', 'fillStyleId', 'effectStyleId', 'fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textDecoration', 'boundVariables', 'componentProperties'];
/** On a section: which table it shows (`style-guide.ts`). */
const TABLE = 'prism3-style-guide';
const NOTHING_KEPT = { setUp: true, collections: [], tables: [], notes: [] };
/** What each section shows, by its title, and each section's kind. */
const draw = async (opt: PageOptions): Promise<{ shows: Map<string, string>; kinds: Map<string, StyleGuideKind> }> => {
  const host: Any = wholeFile((f: string) => JSON.parse(readFileSync(join(ENGINE, 'out/figma', BRAND, f), 'utf8')));
  host.animations = animationsOf(brandTheme(input));
  const [fc, ...pages] = ['↳ File Components', '↳ Primitive tokens', '↳ Semantic tokens', '↳ Grids & layouts'].map((n) => host.page(n)), a = host.api;
  host.loaded.add('Inter|Regular');
  const h = a.createComponent(), t = a.createText();
  h.name = 'Size=Large'; t.name = 'Title'; h.appendChild(t);
  a.combineAsVariants([h], fc).name = '_Section-header';
  const options = drawOptions(NOTHING_KEPT as Any, new Set(), opt);
  delete (options as { tables?: unknown }).tables;
  await runStyleGuide(a, contract, options, { yieldTo: async () => undefined, parts: (want: Any) => ensureDocsParts(a, fc, want), brand: 'Aurora' } as Any);
  const { catalog } = await readCatalog(a.variables, a.getLocalTextStylesAsync, { effect: a.getLocalEffectStylesAsync, paint: a.getLocalPaintStylesAsync, grid: a.getLocalGridStylesAsync, animation: a.getLocalCustomAnimationStylesAsync });
  const kinds = new Map(catalogFor(catalog as Any, contract, true, host.pages).tables.map((x) => [x.key, x.kind]));
  const shown = (n: Any): unknown => [n.type, n.name, ...SHOWN.map((k) => n[k]), (n.children ?? []).map(shown)];
  const shows = new Map<string, string>();
  for (const p of pages) for (const s of p.findAll((n: Any) => !!n.getSharedPluginData?.('prism3', TABLE))) shows.set(s.getSharedPluginData('prism3', TABLE), JSON.stringify(shown(s)));
  return { shows, kinds };
};

const OTHER: { [K in keyof PageOptions]: PageOptions[K] } = { aliases: false, rem: true, valueFormat: 'rgba', colorSample: 'text', fontSample: 'generic' };
const was = await draw(DEFAULT_OPTIONS);
ok(was.shows.size > 30 && [...was.shows.keys()].every((k) => was.kinds.has(k)), `the whole file is drawn, each section of a known kind (${was.shows.size})`);
for (const key of Object.keys(DEFAULT_OPTIONS) as (keyof PageOptions)[]) {
  const now = await draw({ ...DEFAULT_OPTIONS, [key]: OTHER[key] });
  const changed = [...was.shows].filter(([k, v]) => now.shows.get(k) !== v).map(([k]) => k);
  ok(changed.length > 0, `${key}: changes a sheet (${changed.length} sections)`);
  const kinds = [...new Set(changed.map((k) => was.kinds.get(k)!))].sort();
  ok(JSON.stringify(kinds) === JSON.stringify([...READ_BY[key]].sort()), `${key}: offered for the sheets it changes (${kinds.join(', ')})`);
}
console.log(failed ? `\n❌ ${failed} FAILED — ${ran} assertions executed` : `\n✅ ALL PASS — ${ran} assertions executed`);
process.exit(failed ? 1 : 0);
