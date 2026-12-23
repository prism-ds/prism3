/**
 * Which bindings a remap leaves alone (#5563): the open brand's own variables and styles.
 *
 *   npx tsx apps/plugin/test-own-bindings.ts
 *
 * INDEPENDENCE (docs/34). The style names expected are read from the engine's committed output for the brand
 * (`out/figma/aurora/`), never from the plans the subject builds; everything else is typed here.
 *
 * Mutations this fails by name (`own-bindings.ts`): the root not compared → `variables/…another root`; `b.remote` not read →
 * `…/another library's …`; the effect names left out → `styles/…`.
 */
import { readFileSync } from 'node:fs';
import { EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput } from '@prism3/engine';
import { ownBindings } from './src/own-bindings';
import type { ValueRow } from './src/layer-scan-types';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
const names = (file: string): string[] => (JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/aurora/${file}`, import.meta.url), 'utf8')) as { styles: { name: string }[] }).styles.map((s) => s.name);
const text = names('text-styles.json')[0]!, shadow = names('shadow-styles.json')[0]!;
const brands = (typeof EXAMPLE_BRANDS_JSON === 'string' ? JSON.parse(EXAMPLE_BRANDS_JSON) : EXAMPLE_BRANDS_JSON) as Record<string, BrandInput>;
const theme = brandTheme(brands.aurora!);
const of = (binding: ValueRow['binding']): string[] => ownBindings({ values: [{ category: 'color', use: 'text', value: '#000000', binding, layers: 1, refs: [] }] }, theme);
const v = (name: string | null, remote = false): string[] => of({ kind: 'variable', id: 'x', name, collection: 'c', remote });
const s = (name: string | null, remote = false): string[] => of({ kind: 'style', id: 'x', name, remote });

eq(v(`${theme.root}/color/text/primary`), ['x'], '#5563 variables/a local one under the brand\'s root is its own');
eq(v('legacy/color/text/primary'), [], '#5563 variables/one under another root is not');
eq([v(`${theme.root}/color/text/primary`, true), s(text, true)], [[], []], '#5563 both/another library\'s is not, whatever its name');
eq([v(null), s(null), of({ kind: 'raw' })], [[], [], []], '#5563 both/a binding Figma can\'t name, or none, is not');
eq(s(text), ['x'], `#5563 styles/a text style the brand writes is its own (${text})`);
eq(s(shadow), ['x'], `#5563 styles/a shadow the brand writes is its own (${shadow})`);
eq(s('Marketing/Hero title'), [], '#5563 styles/a local style of a designer\'s is not');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
