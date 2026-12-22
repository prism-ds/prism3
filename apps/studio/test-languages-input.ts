/**
 * The Languages writes (#5510, PR 11a), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-languages-input.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected write is a JSON literal typed here from the owner's decisions
 * (L2 A: Noto Sans Arabic; L4 A: Studio keeps what design.md sets; L9 A: nothing is remembered). "The same brand" is the
 * loaded brand serialized before any edit, and "the same output" is the engine's own `buildTree` over it.
 *
 * Mutations this fails by name: `setArabicFont` writing `{ font }` over the whole setting → `changing the font keeps the
 * sizes, line heights and weights`; `setArabicOff` leaving `scripts: {}` → `off again is the same brand, byte for byte`;
 * `setArabicOn` writing a size → `on writes the font and nothing else`.
 */
import { brandTheme, buildTree, EXAMPLE_BRANDS_JSON as exampleBrands, toDesignMd, type BrandInput } from '@prism3/engine';
import * as store from './src/state/store';
import * as L from './src/state/languages-input';
import { LANGUAGES_COPY, ownWords } from './src/domains/languages';
import { validateDesignMd } from './src/state/start-input';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const brands = exampleBrands as Record<string, BrandInput>;
const now = (): string => JSON.stringify(store.brandState);
const scripts = (): string => JSON.stringify(store.brandState.typography?.scripts ?? null);
const load = (b: BrandInput, id = 'prism3'): string => { store.initSession(structuredClone(b), { kind: 'example', id }); return now(); };
const tree = (): string => JSON.stringify(buildTree(brandTheme(structuredClone(store.brandState))));

console.log('\n1. Off, on and off again, on every example');
const ids = Object.keys(brands);
ok(ids.length >= 3, `the examples are represented (${ids.length})`);
for (const id of ids) {
  const was = load(brands[id], id), out = tree();
  ok(L.arabic() === undefined && now() === was, `${id}: reading the setting writes nothing`);
  ok(L.setArabicOn() === null && scripts() === '{"arabic":{"font":"Noto Sans Arabic"}}', `${id}: on writes the font and nothing else (${scripts()})`);
  ok(L.setArabicOff() === null && now() === was, `${id}: off again is the same brand, byte for byte`);
  ok(tree() === out, `${id}: and it emits the same tokens`);
}
{
  const { typography: _t, ...bare } = structuredClone(brands.prism3);
  const was = load(bare as BrandInput);
  L.setArabicOn();
  L.setArabicOff();
  ok(now() === was, 'a brand with no typography gets none back');
}

console.log('\n2. The font');
const OWN = { font: 'Noto Kufi Arabic', sizes: { body: { md: 18 }, title: { md: 28 } }, lineHeights: { body: 1.55 }, weights: { strong: 700 } };
const withOwn = { ...structuredClone(brands.prism3), typography: { ...structuredClone(brands.prism3.typography), scripts: { arabic: OWN } } } as BrandInput;
load(withOwn);
ok(L.setArabicOn() === null && scripts() === JSON.stringify({ arabic: OWN }), 'on, while it is on already, writes nothing');
ok(ownWords() === '2 sizes, 1 line height, 1 weight', `what design.md sets is counted in words (${ownWords()})`);
ok(L.setArabicFont(' Noto Sans Arabic ') === null && scripts() === JSON.stringify({ arabic: { ...OWN, font: 'Noto Sans Arabic' } }),
  `changing the font keeps the sizes, line heights and weights (${scripts()})`);
{
  const was = now();
  L.setArabicFont('  ');
  ok(now() === was, 'an empty name writes nothing');
}
{
  const was = now();
  // The engine refuses two typefaces that share a slug and differ by a hyphen.
  const why = L.setArabicFont('DM-Sans');
  ok(typeof why === 'string' && now() === was, `a name the engine refuses returns its reason and leaves the brand as it was (${why})`);
}
load(brands.prism3);
{
  const was = now();
  L.setArabicFont('Noto Sans Arabic');
  ok(now() === was, 'a font set while Arabic is off writes nothing');
}

console.log('\n3. Saved as design.md and opened again');
load(withOwn);
{
  const r = validateDesignMd(toDesignMd(store.brandState));
  const got = 'input' in r && r.input ? JSON.stringify((r.input as BrandInput).typography?.scripts) : JSON.stringify(r);
  ok(got === JSON.stringify({ arabic: OWN }), `the Arabic settings come back whole (${got})`);
}

console.log('\n4. The typeface library');
load(withOwn);
{
  const ty = brandTheme(structuredClone(store.brandState)).typography;
  ok(JSON.stringify(L.languagesUsing(ty, 'Noto Kufi Arabic')) === '["Arabic"]', 'the Arabic font is used by Arabic');
  ok(L.languagesUsing(ty, 'Inter').length === 0, 'a font no language names is not');
}

console.log('\n5. The approved words');
ok(LANGUAGES_COPY.missingFigma('X') === 'Not in this Figma: X. Arabic text can’t show until it’s installed.'
  && LANGUAGES_COPY.missingWeb('X') === 'Not installed on this device: X. The brand still saves it.', 'the two missing-font warnings');
ok(LANGUAGES_COPY.sizes === 'Sizes, line heights and weights come from Prism3. To change one, edit the brand’s design.md.'
  && LANGUAGES_COPY.fontTip === 'Every text style uses it for Arabic, except code.', 'the font’s line and its tip');

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
