/**
 * The split mode control's model (#5291, owner decision Q5291.1 B2): a brand, then an appearance. In Node, with no DOM.
 *
 *   npx tsx apps/studio/test-mode-split.ts
 *
 * Every expected value is a literal, typed from the decision and the default theme's brand file (Prism3 with light,
 * dark and the two derived high-contrast modes; Brand B with light and dark), never read off `modeSplit` itself.
 * Mutations: an added brand's mode slotted by its own name, not its base → `split/slots`, `split/brand b`; a held
 * segment dropped from `brandSegments` → `split/held`; `modeForBrand` without its high-contrast fallback →
 * `split/from hc`.
 */
import { brandSegments, lacksHighContrast, modeForBrand, modeSplit } from './src/state/mode-label';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

ok(typeof (globalThis as { document?: unknown }).document === 'undefined', 'premise: no document in this process');

const MODES = ['light', 'dark', 'hc-light', 'hc-dark', 'brand-b-light', 'brand-b-dark'];
const CUSTOM = [{ name: 'brand-b-light', base: 'light', brand: 'brand-b' }, { name: 'brand-b-dark', base: 'dark', brand: 'brand-b' }];
const s = modeSplit(MODES, CUSTOM, 'Prism3');

ok(modeSplit(['light', 'dark', 'hc-light', 'hc-dark'], undefined, 'Prism3') === null, 'split/one brand: a one-brand file has no split, and keeps its radios');
ok(!!s && eq(s.brands.map((b) => [b.key, b.label]), [['', 'Prism3'], ['+brand-b', 'Brand B']]), `split/brands: Prism3, then Brand B (${JSON.stringify(s?.brands.map((b) => b.label))})`);
ok(!!s && eq(s.slots, ['light', 'dark', 'hc-light', 'hc-dark']), `split/slots: the four appearances, Brand B's under Light and Dark (${JSON.stringify(s?.slots)})`);
ok(!!s && eq(s.brands[1]!.slots, { light: 'brand-b-light', dark: 'brand-b-dark' }), `split/brand b: Brand B's modes sit under Light and Dark (${JSON.stringify(s?.brands[1]?.slots)})`);
ok(!!s && eq(brandSegments(s, s.brands[0]!), [{ slot: 'light', mode: 'light' }, { slot: 'dark', mode: 'dark' }, { slot: 'hc-light', mode: 'hc-light' }, { slot: 'hc-dark', mode: 'hc-dark' }]),
  'split/prism3: Prism3 shows its four modes, none held');
ok(!!s && eq(brandSegments(s, s.brands[1]!), [{ slot: 'light', mode: 'brand-b-light' }, { slot: 'dark', mode: 'brand-b-dark' }, { slot: 'hc-light', mode: null }, { slot: 'hc-dark', mode: null }]),
  `split/held: Brand B shows Light and Dark, and HC light and HC dark held (${JSON.stringify(s && brandSegments(s, s.brands[1]!))})`);
ok(!!s && lacksHighContrast(s, s.brands[1]!) && !lacksHighContrast(s, s.brands[0]!), 'split/line: the held line is for Brand B, not Prism3');
ok(!!s && modeForBrand(s.brands[1]!, 'light') === 'brand-b-light' && modeForBrand(s.brands[0]!, 'dark') === 'dark', 'split/same: a brand picked from Light opens on its Light, from Dark on its Dark');
ok(!!s && modeForBrand(s.brands[1]!, 'hc-dark') === 'brand-b-dark' && modeForBrand(s.brands[1]!, 'hc-light') === 'brand-b-light', 'split/from hc: Brand B picked from HC dark opens on Dark, from HC light on Light');

// A file-brand mode no other brand has (wireframe) is Prism3's own segment, never held for Brand B, and says no line.
const w = modeSplit([...MODES, 'wireframe'], CUSTOM, 'Prism3');
ok(!!w && eq(brandSegments(w, w.brands[1]!).map((x) => x.slot), ['light', 'dark', 'hc-light', 'hc-dark']) && eq(brandSegments(w, w.brands[0]!).map((x) => x.slot), ['light', 'dark', 'hc-light', 'hc-dark', 'wireframe']),
  'split/extra: wireframe is a Prism3 segment, not one Brand B shows held');

console.log(`\n${executed - failed}/${executed} mode-split assertions passed.`);
if (failed) process.exit(1);
