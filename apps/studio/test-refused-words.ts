/**
 * What the card says of a change the engine refused (#5484 step 7; Q-MS2 A), no browser.
 *
 *   npx tsx apps/studio/test-refused-words.ts
 *
 * WHAT IT HOLDS: each common refusal reads in plain words, and the engine's own are in Details, whole. `PLAIN`
 * (`src/state/messages.ts`) tells one from another by the engine's wording, so the engine is made to refuse here, one brand
 * a reason: reworded there, its row stops matching and the card says "Details says why.".
 * INDEPENDENCE (docs/34): the sentences are typed here, and the refusals come from the engine, never from the list.
 * Mutations, each failing by name: a pattern of `PLAIN` that no longer matches → its row; `detail` dropped → `in Details`;
 * the refusal back in the sentence → `another`.
 */
import { brandTheme, resolveAllModes, EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { message } from './src/state/messages';
import { studioMessage } from './src/state/floor-refusal';
import { oklchOf } from './src/state/palette-input';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const base = (exampleBrands as Record<string, BrandInput>).prism3;
/** The engine's refusal of the example with `change` made to it, as the store hands it to the card. */
const refusal = (change: (b: any) => void): string => {
  const b = structuredClone(base);
  change(b);
  try { resolveAllModes(brandTheme(b)); return ''; } catch (e) { return studioMessage((e as Error).message, b); }
};
/** The example's primary as `main`, with these colors added to its palette. */
const pins = (main: string, ...add: string[]) => (b: any): void => { b.primary = oklchOf(main); b.primaryPins = add.map(oklchOf); };
const END = ' You’re seeing your last working theme.';
const CASES: readonly (readonly [string, (b: any) => void, string])[] = [
  ['a color of another hue', pins('#0057B8', '#00A3A1'), 'That color is too different from the palette it was added to. Add it as a brand color instead.'],
  ['two colors on one step', pins('#0057B8', '#6FA8DC', '#73A5E0'), 'Two colors in one palette are too close in lightness. Keep one, or make one lighter or darker.'],
  ['almost black', pins('#767676', '#050505'), 'That color is too close to black or white for a palette.'],
  ['outside sRGB', (b) => { b.primary = oklchOf('#0057B8'); b.primaryPins = [{ l: 0.6, c: 0.3, h: 255 }]; }, 'That color is too vivid for a screen to show. Make it less vivid.'],
  ['a fourth added color', pins('#0057B8', '#D6E6F7', '#5B9BE0', '#003B7A', '#1A2F5A'), 'One palette can’t take that many added colors. Remove one, or add one as its own brand color.'],
  ['one that lands on 500', pins('#0057B8', '#4B7BBE'), 'That color can’t be read on both white and black, as the palette’s middle shade has to be. Make it lighter or darker.'],
  ['one out of order', pins('#D6002A', '#DC1030'), 'That color breaks the palette’s order from light to dark. Make it lighter or darker.'],
  ['a font with no such weight', (b) => { b.typography = { ...b.typography, families: { ...b.typography?.families, display: 'Instrument Serif' } }; }, 'That font doesn’t come in a weight this brand uses. Choose another font or weight.'],
  ['eight breakpoints', (b) => { b.layout = { ...b.layout, breakpoints: [0, 320, 480, 768, 1024, 1440, 1920, 2560] }; }, 'A brand can have seven breakpoints at most. Remove one.'],
  ['a first breakpoint above 0', (b) => { b.layout = { ...b.layout, breakpoints: [320, 768] }; }, 'The first breakpoint has to be 0px.'],
  ['another', (b) => { b.layout = { ...b.layout, columns: 99 }; }, 'Details says why.'],
];
console.log('\nWhat a refused change says');
for (const [what, change, words] of CASES) {
  const why = refusal(change), m = message('change-refused', [why]);
  ok(why !== '' && m.title === 'That change wasn’t applied' && m.body === words + END, `${what}: "${m.body}" (${why.slice(0, 110) || 'the engine took it'})`);
  ok(m.detail === why, `${what}: the engine's own words are in Details`);
}
const floor = refusal((b) => { b.surfaces = { ...b.surfaces, light: { base: 'white', floorStep: 400 } }; });
ok(/^The contrast floor has to match a page background in Light\. Choose [\d, or]+ or return to Automatic\.$/.test(floor) && message('change-refused', [floor]).body === floor + END, `the contrast floor: Studio's own sentence, which is plain already (${floor})`);

console.log(`\n${executed - failed}/${executed} refused-words assertions passed.`);
if (failed) process.exit(1);
