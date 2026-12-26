/**
 * The neutral's writes and the Palettes preview's neutral line, under a gray primary (#2241), in Node, against the
 * real store and the real engine.
 *
 *   npx tsx apps/studio/test-palette-input.ts
 *
 * A gray primary is stored with hue 0 (the stored form), and nothing may read that 0 as a hue (the orchestrator's rule
 * on #2280). Under Follow primary the engine builds a gray neutral (owner Q87 A). Leaving Follow for a Custom tint, or
 * pinning from Follow, must start from that gray, with no jump: before #2241's review they seeded from the stored hue 0
 * and kept the chroma Q87 A had overridden, which brought back a red cast. The preview's neutral line names a gray ramp
 * "Gray" (owner Q96 A), not "Hue 0°".
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Every expected write and every expected string is a literal typed here, from
 * the owner's decisions; "gray" is checked on the engine's built ramp as r = g = b at every step, and "untinted" as
 * the engine's resolved shadow hue being null. "No jump" compares the engine's ramp before and after the write.
 */
import { addBrandAsModes, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as P from './src/state/palette-input';
import * as S from './src/state/shape-input';
import { stopNumber } from './src/state/named-stop';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const brands = exampleBrands as Record<string, BrandInput>;
const Q96_FOLLOW = 'Gray, following primary. Text, borders and surfaces draw from it.';

/** harbor, with its primary replaced: a pure gray picked through the studio's own `oklchOf`, or harbor's own. The
 *  neutral follows the primary and keeps its usual chroma, the case the review measured. */
const load = (gray: boolean): void => {
  const b = structuredClone(brands.harbor);
  if (gray) b.primary = P.oklchOf('#808080');
  b.neutral = { hue: 40, chroma: 0.006, auto: true };
  store.initSession(b, { kind: 'example', id: 'harbor' });
  store.rebuild();
};
const neutralHexes = (): string[] => store.theme.palettes.find((p) => p.palette === 'neutral')!.steps.map((s) => s.hex);
const allGray = (): boolean => store.theme.palettes.find((p) => p.palette === 'neutral')!.steps.every((s) => s.rgb.r === s.rgb.g && s.rgb.g === s.rgb.b);
const fmt = (h: number): string => `${h}°`;   // a stand-in for the lever's own hue words
const readout = (): string => P.neutralHueReadout(fmt);
const line = (): string => P.neutralBoardText(store.theme.palettes.find((p) => p.palette === 'neutral')?.steps[10]?.oklch, !!store.lastGoodInput.neutral.auto);

console.log('\n0. The starting point: a gray primary under Follow primary builds a gray, untinted neutral (Q87 A)');
load(true);
const autoHexes = neutralHexes();
ok(store.brandState.primary.h === 0 && store.brandState.primary.c < 1e-4, `the gray primary is stored with hue 0 and no chroma (got h ${store.brandState.primary.h}, c ${store.brandState.primary.c})`);
ok(allGray() && store.theme.shadow.tint.hue === null, `under Follow primary the neutral is gray at every step and the shadow untinted (shadow hue ${store.theme.shadow.tint.hue})`);
ok(readout() === 'None', `under Follow primary the hue readout reads None (Q88 A) (got "${readout()}")`);

console.log('\n1. The preview line (owner Q96 A)');
ok(line() === Q96_FOLLOW, `a gray ramp under Follow primary reads "${Q96_FOLLOW}" (got "${line()}")`);

console.log('\n2. Custom tint from Follow, under a gray primary: it starts gray, with no jump');
load(true);
P.setNeutralFollow(false);
store.rebuild();
ok(JSON.stringify(store.brandState.neutral) === '{"hue":0,"chroma":0}', `setNeutralFollow(false) writes {"hue":0,"chroma":0} (got ${JSON.stringify(store.brandState.neutral)})`);
ok(allGray() && store.theme.shadow.tint.hue === null, `the custom tint is still gray at every step and the shadow untinted (shadow hue ${store.theme.shadow.tint.hue})`);
ok(JSON.stringify(neutralHexes()) === JSON.stringify(autoHexes), `no jump: the neutral ramp is byte-identical to what Follow primary showed (500: ${neutralHexes()[10]} vs ${autoHexes[10]})`);
ok(line() === 'Gray. Text, borders and surfaces draw from it.', `the preview line reads "Gray." without "following primary" (got "${line()}")`);
ok(readout() === 'None', `owner Q102 A: after the switch to Custom tint the hue readout reads None, not the stored hue (got "${readout()}")`);
P.setNeutralChroma(0.006);
ok(readout() === '0°', `Custom tint given a real chroma reads its hue again (got "${readout()}")`);

console.log('\n3. Pinned from Follow, under a gray primary: the pin is seeded gray');
load(true);
P.setNeutralPinned(true);
store.rebuild();
ok(JSON.stringify(store.brandState.neutral.anchor) === '{"l":0.5,"c":0,"h":0}', `setNeutralPinned(true) seeds the anchor {"l":0.5,"c":0,"h":0} (got ${JSON.stringify(store.brandState.neutral.anchor)})`);
ok(allGray() && store.theme.shadow.tint.hue === null, `the pinned neutral is gray at every step and the shadow untinted (shadow hue ${store.theme.shadow.tint.hue})`);
ok(readout() === 'None', `the pinned gray's hue readout reads None (got "${readout()}")`);

console.log('\n4. The other side: a primary with a hue keeps both writes as they were');
load(false);
const ph = store.brandState.primary.h;
ok(ph > 0 && store.brandState.primary.c >= 1e-4, `harbor's primary has a hue (h ${ph})`);
ok(/^Hue \d+°, following primary\. Text, borders and surfaces draw from it\.$/.test(line()), `a hued ramp under Follow primary still names its hue (got "${line()}")`);
ok(readout() === '195° · follows primary', `the hue readout under Follow primary names the primary's hue (got "${readout()}")`);
P.setNeutralFollow(false);
// Harbor states #006666 itself, whose hue is 194.77 (#6353).
ok(readout() === '194.77°', `after the switch to Custom tint, a hued neutral's readout is its hue (got "${readout()}")`);
ok(JSON.stringify(store.brandState.neutral) === JSON.stringify({ hue: ph, chroma: 0.006 }), `setNeutralFollow(false) snapshots the primary's hue and keeps the chroma (got ${JSON.stringify(store.brandState.neutral)})`);
load(false);
P.setNeutralPinned(true);
ok(JSON.stringify(store.brandState.neutral.anchor) === JSON.stringify({ l: 0.5, c: 0.006, h: ph }), `setNeutralPinned(true) seeds at the primary's hue and the neutral's chroma (got ${JSON.stringify(store.brandState.neutral.anchor)})`);

// #4472: a mark on a ramp's step says "your color is here". Only a ramp pinned at the stored color holds it: the anchor
// step's hex is the color's own. Harbor's grays and status colors are built from hue and chroma, so they get no mark.
// Mutation: `anchorStepFor` reading every brand color as pinned.
console.log('\n5. The anchor mark on an added brand\'s colors (#4472)');
{
  const added = (over: Partial<BrandInput> = {}): void => {
    store.initSession(addBrandAsModes(structuredClone(brands.prism3!), { ...structuredClone(brands.harbor!), ...over }).input, { kind: 'example', id: 'prism3' });
    store.rebuild();
  };
  const marked = (name: string): { step: number | null; own: boolean } => {
    const step = P.anchorStepFor(name), c = store.brandState.brandColors!.find((b) => b.name === name)!;
    return { step, own: store.theme.palettes.find((p) => p.palette === name)!.steps.find((s) => s.num === step)?.hex === P.hexOf(c.oklch) };
  };
  added();
  for (const name of ['harbor-neutral', 'harbor-success', 'harbor-warning', 'harbor-danger'])
    ok(marked(name).step === null, `#4472 ${name} has no anchor mark: its ramp doesn't hold the stored color (step ${marked(name).step})`);
  ok(marked('harbor-primary').own, `#4472 harbor-primary's mark is on its own color (step ${marked('harbor-primary').step})`);
  // #6106: a color sRGB can't show reads as the hex its ramp ships, never the cut one. Typed by hand. MUTATION: `fitSrgb`
  // dropped from `hexOf` → this, and the mark above.
  ok(P.hexOf({ l: 0.46, c: 0.08, h: 195 }) === '#006566' && P.hexOf({ l: 0.277, c: 0.2633, h: 268.87 }) === '#100080',
    `#6106 the color field shows a too-strong color as it ships (${P.hexOf({ l: 0.46, c: 0.08, h: 195 })}, ${P.hexOf({ l: 0.277, c: 0.2633, h: 268.87 })})`);
  added({ neutral: { hue: 0, chroma: 0, anchor: { l: 0.6, c: 0.02, h: 40 } } });
  ok(marked('harbor-neutral').own, `#4472 a pinned gray's mark is on its own color (step ${marked('harbor-neutral').step})`);
}

// #5996: a brief may write a slider lever as a word, and the brand keeps the word until someone moves the slider. The
// numbers are typed here from the design.md guidance (warm 60, cool 250), and the words are read off the brand itself.
// BY-NAME MUTATION: read `n.hue` in place of `neutralHue()` in `neutralHueReadout` → the first arm fails, showing NaN.
console.log('\nA lever the brief wrote as a word reads as its number (#5996)');
{
  const deg = (h: number): string => `${Math.round(h)}°`;
  const word = (neutral: Record<string, unknown>, more: Record<string, unknown> = {}): void => {
    store.initSession({ ...structuredClone(brands.harbor), ...more, neutral } as unknown as BrandInput, { kind: 'example', id: 'harbor' });
    store.rebuild();
  };
  for (const [w, want] of [['warm', 60], ['cool', 250]] as const) {
    word({ hue: w, chroma: 0.008 });
    ok(P.neutralHueReadout(deg) === `${want}°` && P.neutralHue() === want && store.brandState.neutral.hue as unknown === w,
      `#5996 hue: ${w} reads ${want}° on the readout and the slider, and the brief keeps the word (got ${P.neutralHueReadout(deg)}, ${P.neutralHue()}, ${store.brandState.neutral.hue})`);
    P.setNeutralPinned(true);
    ok(JSON.stringify(store.brandState.neutral.anchor) === `{"l":0.5,"c":0.008,"h":${want}}`, `#5996 pinning from hue: ${w} starts at ${want}° (got ${JSON.stringify(store.brandState.neutral.anchor)})`);
  }
  word({ hue: 'cool', chroma: 'subtle' });
  P.setNeutralPinned(true);
  ok(P.neutralChroma() === 0.006 && store.brandState.neutral.anchor?.c === 0.006, `#5996 chroma: subtle reads 0.006, and a pin starts there (got ${P.neutralChroma()}, ${store.brandState.neutral.anchor?.c})`);
  word({ hue: 'cool', chroma: 'pure' });
  ok(P.neutralHueReadout(deg) === P.NO_HUE, `#5996 chroma: pure is a gray, so the hue reads None (got ${P.neutralHueReadout(deg)})`);
  word({ hue: 40, chroma: 0.006 }, { radiusScale: 'soft' });
  ok(S.brandRadiusScale() === 1.5, `#5996 radiusScale: soft reads 1.5 (got ${S.brandRadiusScale()})`);
  // the levers whose controls read the word where they draw (Depth, Layout), through the same function
  const read = [['shadow.softness', 'diffuse', 2], ['layout.containerMax', 'wide', 1680], ['layout.containerNarrow', 'tight', 600], ['layout.containerMax', 1500, 1500]] as const;
  const off = read.filter(([key, v, want]) => stopNumber(key, v) !== want).map(([key, v]) => `${key} ${v}: ${stopNumber(key, v)}`);
  ok(off.length === 0, `#5996 shadow softness and the two container widths read their words as numbers, and a number as itself (off: ${off.join(', ') || 'none'})`);
}

// #6145: a refused rename returns why, in words typed here (DRAFT), and the brand stays as it was. BY-NAME MUTATION: the
// engine's reason dropped in `renameBrandColor` (`return ''`) → the engine arm.
console.log('\nA refused brand color name says why (#6145)');
{
  store.initSession({ ...structuredClone(brands.harbor), brandColors: [{ name: 'sky', oklch: { l: 0.55, c: 0.15, h: 235 } }, { name: 'rose', oklch: { l: 0.55, c: 0.15, h: 10 } }],
    interactivePalettes: [{ palette: 'sky' }, { name: 'promo', palette: 'rose' }], surfaces: undefined, overrides: undefined, modeAnchors: undefined, gradients: undefined, roleColors: undefined } as unknown as BrandInput, { kind: 'example', id: 'harbor' });
  store.rebuild();
  const was = JSON.stringify(store.brandState);
  const said = (to: string): string | null => P.renameBrandColor(0, to);
  const all = { reserved: said('success'), color: said('rose'), buttonSet: said('promo'), engine: said('2026 launch'), empty: said('  '), same: said('sky') };
  ok(all.reserved === "'success' is a name Prism3 keeps for its own colors." && all.color === "The brand already has a color named 'rose'."
    && all.buttonSet === "The brand already has a button set named 'promo'.", `#6145 Studio's refusals each say why (${JSON.stringify(all)})`);
  ok(!!all.engine?.includes('must be a single lowercase slug'), `#6145 the engine's refusal keeps its reason (${JSON.stringify(all.engine)})`);
  ok(all.empty === '' && all.same === '' && JSON.stringify(store.brandState) === was, `#6145 an empty or unchanged name needs no reason, and none of them moves the brand (${JSON.stringify([all.empty, all.same])})`);
  ok(said('coral') === null && store.brandState.brandColors![0]!.name === 'coral', '#6145 a free name is taken, with nothing to say');
}

console.log(`\n${executed - failed}/${executed} passed.`);
if (failed) process.exit(1);
