/**
 * What the verdict counts (UI redesign S1.3, `docs/superpowers/ui-redesign/implementation-plan.md` §3.5).
 *
 *   npx tsx apps/studio/test-verdict-count.ts
 *
 * The owner decided what the verdict counts (v4 review Q2): every role with a floor, in every mode, and since #6057 every
 * other ground a role is held on as a pair of its own, 2060 for prism3. Before #5185 slice B's change it
 * was 1045 for prism3 (1145 before #5185 slice B made the subtle inks opt-in, 1115 before #5185 slice E, 1205 before #4604), 209 per mode. This holds `state/verdict.ts` to those numbers. (It was 884 and 221
 * until #3346 added 18 gated selection-mark roles per mode: the rule is the owner's, the count follows it.)
 *
 * WHY IT IS INDEPENDENT OF WHAT IT CHECKS (docs/34). The oracle is the decision's literal numbers, typed
 * here: 1045 (1145 before #5185 slice B's opt-in subtle inks, 1115 before #5185's solid-tint wash, 1205 before #4604's Hover fill None, 964 before #1729's Brand B), 209 and the five mode names. They are never computed from the engine or the module. An
 * engine change that adds or drops gated roles fails this BY NAME, which is the point: the decision named
 * a number, and a moved number is the owner's to re-decide, not this file's to follow.
 *
 * Also checked: a failing role is counted (an override below its floor moves `fail` off zero), which
 * proves the counter is not a constant; the derived-mode set against the literal list the owner's mode
 * model names (v6 hatches high contrast and wireframe); and the copy against concept v6, verbatim.
 *
 * A FAILING COUNT, EXACTLY. A fixture that fails one role in Light and one in Dark must read
 * "2 of 964 below floor, 2 modes", with both numbers derived by hand in the comment beside it, so a loosened
 * threshold, a capped `modesFailing` or a count that only looks at Light each move the line.
 *
 * A FAILURE JUST UNDER ITS FLOOR (#1930). The two-mode fixture's failures sit far below 4.5:1, so a verdict
 * that compares leniently (`r.ratio < r.min - 0.5`) still counts them. A third fixture puts one role a
 * fraction under its floor, and must be counted.
 *
 * Mutations this fails by name: count each role's own ground alone (`contrastChecks` without `second`) → `#6057 text.success at
 * 400: the bar reads "2 of 2060 below floor, 1 mode"`; count roles with no floor (drop the `r.min > 0` clause) →
 * `prism3 gates 964 roles across its modes (the v4 review's rule) — counted 1008`; the threshold
 * TIGHTENED by 0.5, `modesFailing` capped at 1, or failures counted in Light only →
 * `two-mode fixture: the bar reads "2 of 964 below floor, 2 modes" — read "…"`; the threshold LOOSENED by
 * 0.5 (`r.ratio + 1e-9 < r.min - 0.5`) → `near-floor fixture: the bar reads "1 of 964 below floor, 1 mode" — read "All 964 pairs at or above floor"`. (Dropping only the
 * `against === 'self'` clause changes nothing for prism3, whose self-measured roles carry no minimum; the
 * clause stays as concept v6 wrote it.)
 */
import { brandTheme, resolveAllModes, resolvePreview, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as examples } from '@prism3/engine';
import { editableInstead, isDerived, verdictLine, verdictOf } from './src/state/verdict';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// 1205 since #1729: Brand B, the default theme's fifth mode, gates the same 241 (964 over the four built-in modes).
// 1115 since #4604: Hover fill None drops the 18 gated wash roles from every mode (the overlay hover, pressed and
// selected of three columns, on the page and the band), so each mode gates 223.
// 1145 since #5185 slice E: the solid-tint wash (owner, 2026-12-08) adds the gated hover fill of three columns, on the
// page and the band (`subtle-fill.hover`, 4.5:1 for the control's ink on it), so each mode gates 229.
// 1045 since #5185 slice B: subtle inks are off by default, so the twenty gated `(inverse.)text|icon.<status>-subtle`
// roles leave every mode: 229 − 20 = 209 per mode, 5 × 209 = 1045. 1254 since #4472: Brand B is a brand, with a light
// and a dark mode, so six modes, 6 × 209 = 1254. 1260 since #5196: the control track `track.fill` is one more gated
// role in every mode, 210 per mode, 6 × 210 = 1260.
// 1272 since #5564: the text caret and its inverse twin, 212 per mode, 6 × 212 = 1272.
// 1696 since #4472 phase 3: Brand B has its own generated HC light and HC dark, so eight modes, 8 × 212 = 1696.
// 1896 since #6057: each other ground a role is also held on is a pair of its own. Per mode, by hand: 20 status and brand
// inks on their tints (text and icon, five families, page and inverse), the control track under its indicator, the
// inverse neutral badge fill under its label, the tertiary border on its second ground, and the primary and destructive
// fills on the third page tier: 20 + 1 + 1 + 1 + 2 = 25, so 212 + 25 = 237 per mode, 8 × 237 = 1896.
// 1944 since #5792 (Q5792.9 B): the hover and pressed fills of the three button colors are each also held under their
// label, 3 × 2 = 6 more a mode: 243 per mode, 8 × 243 = 1944.
// 2060 since #5976 (Q-P4.11 B): a selected control has its own hover, press and mark on two buttons, on the page and the band,
// 2 × 2 × 3 = 12, and the page's hover and press are held to their mark too, 2 × 2 = 4: 243 + 16 = 259. In high contrast dark
// the edge holds the page contrast, so four fills of each of the two buttons leave and one edge joins: 259 − 8 + 2 = 253.
// 6 × 259 + 2 × 253 = 2060.
const PRISM3_TOTAL = 2060;
const PRISM3_PER_MODE = 259, PRISM3_HC_DARK = 253;
const PRISM3_MODES = ['light', 'dark', 'hc-light', 'hc-dark', 'brand-b-light', 'brand-b-dark', 'brand-b-hc-light', 'brand-b-hc-dark'];

const input = (examples as Record<string, BrandInput>).prism3;
const theme = brandTheme(structuredClone(input));
const modes = resolvePreview(theme).modes;
ok(JSON.stringify(modes) === JSON.stringify(PRISM3_MODES), `prism3 ships ${PRISM3_MODES.join(', ')} (read ${modes.join(', ')})`);
const v = verdictOf(theme, modes);
ok(v.total === PRISM3_TOTAL, `prism3 gates ${PRISM3_TOTAL} pairs across its modes (the v4 review's rule, #6057) — counted ${v.total}`);
for (const m of v.per) { const want = m.mode.endsWith('hc-dark') ? PRISM3_HC_DARK : PRISM3_PER_MODE; ok(m.n === want, `prism3 gates ${want} pairs in ${m.mode} — counted ${m.n}`); }
ok(v.fail === 0 && v.modesFailing === 0, `prism3 has no role below its floor (fail ${v.fail}, modes failing ${v.modesFailing})`);
ok(verdictOf(theme, modes) === v, 'the verdict is cached per theme (one resolve per edit)');

// The copy, verbatim from concept v6.
ok(verdictLine(v) === 'All 2060 pairs at or above floor', `the bar reads "All 2060 pairs at or above floor" — read "${verdictLine(v)}"`);

// A failing role is counted. The default theme's own override seam: point a text role at a pale step.
const bad = structuredClone(input) as BrandInput;
bad.overrides = { light: { 'text.secondary': { palette: 'neutral', step: '100' } } } as BrandInput['overrides'];
let badTheme;
try { badTheme = brandTheme(bad); } catch (e) { badTheme = null; ok(false, `a below-floor override resolves (warned, not blocked) — threw ${(e as Error).message}`); }
if (badTheme) {
  const bv = verdictOf(badTheme, resolvePreview(badTheme).modes);
  const light = bv.per.find((m) => m.mode === 'light')!;
  ok(light.f >= 1 && bv.fail >= 1 && bv.modesFailing >= 1, `an override below its floor is counted as a failure (light fails ${light.f}, total fail ${bv.fail})`);
  ok(/^\d+ of 2060 below floor, \d+ modes?$/.test(verdictLine(bv)), `the failing bar line reads "<n> of 2060 below floor, <m> mode(s)" — read "${verdictLine(bv)}"`);
}

// A failing count, exactly (orchestrator review of #1923: `>= 1` let a loosened threshold, a capped
// `modesFailing` and a Light-only count all pass). The fixture re-points `text.secondary` at a pale step in
// Light and at a dark step in Dark. Derived by hand, not by the module: each override makes that one role
// fail its 4.5 floor in that one mode (neutral.100 on the Light page, neutral.900 on the Dark page), and no
// role in the committed `out/prism3.tokens.json` is measured against `text.secondary`, so nothing else moves.
// Its icon twin is pinned: since #1968 a text override carries to `icon.secondary` when icons match text (prism3's
// default), which would fail that role too. Each pin is the icon's own derived step (neutral.550 in Light at
// 4.54:1, neutral.300 in Dark at 6.62:1 since #5792, read once off the engine's resolved record), so it passes as it does
// with no override, and the explicit icon override wins over the carry.
// High contrast light and dark are resolved on their own and carry no override. So: 2 failures, 1 in Light
// and 1 in Dark, 2 modes failing, out of the same 2060.
const TWO_MODES_LINE = '2 of 2060 below floor, 2 modes';
// Per mode, [mode, failing, gated]: the count Health's per-mode lines read until #5095 S2 removed Health.
const TWO_MODES_PER = [['light', 1, 259], ['dark', 1, 259], ['hc-light', 0, 259], ['hc-dark', 0, 253], ['brand-b-light', 0, 259], ['brand-b-dark', 0, 259], ['brand-b-hc-light', 0, 259], ['brand-b-hc-dark', 0, 253]];
const two = structuredClone(input) as BrandInput;
two.overrides = {
  light: { 'text.secondary': { palette: 'neutral', step: '100' }, 'icon.secondary': { palette: 'neutral', step: '550' } },
  dark: { 'text.secondary': { palette: 'neutral', step: '900' }, 'icon.secondary': { palette: 'neutral', step: '300' } },
} as BrandInput['overrides'];
let twoTheme;
try { twoTheme = brandTheme(two); } catch (e) { twoTheme = null; ok(false, `a two-mode below-floor fixture resolves — threw ${(e as Error).message}`); }
if (twoTheme) {
  const tv = verdictOf(twoTheme, resolvePreview(twoTheme).modes);
  ok(verdictLine(tv) === TWO_MODES_LINE, `two-mode fixture: the bar reads "${TWO_MODES_LINE}" — read "${verdictLine(tv)}"`);
  const per = tv.per.map((m) => [m.mode, m.f, m.n]);
  ok(JSON.stringify(per) === JSON.stringify(TWO_MODES_PER), `two-mode fixture: each mode's count — read ${JSON.stringify(per)}`);
}

// A failure just under its floor (#1930). `text.tertiary` re-pointed at neutral.400 in Light: its floor is
// 3:1 against neutral.050, and it lands a fraction under (about 2.70:1, measured once by hand and checked
// below from the engine's own resolved record, never from the verdict module). Nothing else is measured
// against `text.tertiary`, and no other mode carries an override. Its icon twin is pinned at its own derived step,
// neutral.450 (3.18:1), for the same reason as above (#1968). So: 1 failure, in Light, 1 mode.
const NEAR_LINE = '1 of 2060 below floor, 1 mode';
const near = structuredClone(input) as BrandInput;
near.overrides = { light: { 'text.tertiary': { palette: 'neutral', step: '400' }, 'icon.tertiary': { palette: 'neutral', step: '450' } } } as BrandInput['overrides'];
let nearTheme;
try { nearTheme = brandTheme(near); } catch (e) { nearTheme = null; ok(false, `a near-floor fixture resolves — threw ${(e as Error).message}`); }
if (nearTheme) {
  // The premise, from the engine: the role sits under its floor by less than the 0.5 a lenient compare drops.
  const role = resolveAllModes(nearTheme).find((m) => m.mode === 'light')?.roles['text.tertiary'];
  ok(!!role && role.min > 0 && role.ratio < role.min && role.ratio > role.min - 0.5,
    `near-floor fixture: text.tertiary sits under its floor by less than 0.5 (ratio ${role?.ratio.toFixed(3)}, floor ${role?.min})`);
  const nv = verdictOf(nearTheme, resolvePreview(nearTheme).modes);
  ok(verdictLine(nv) === NEAR_LINE, `near-floor fixture: the bar reads "${NEAR_LINE}" — read "${verdictLine(nv)}"`);
}

// #6057: a pair on a role's OTHER ground is counted. Each fixture moves one ink by hand, passes on the ink's own ground and
// fails on another, so a verdict that reads each role's own ratio alone says "All … pairs". The ratio is worked out here
// from the two colors with this file's own WCAG formula, never read off the module.
// Neutral text at step 500 in Light: the slider's bar (`indicator.rest`, which follows the text) lands on its track's
// color, #747678 on #747678, 1.00:1 where 3:1 is needed. One pair.
// Success ink at step 400 in Dark: 3.99:1 on its own tint where 4.5:1 is needed, for the text and for the icon that
// matches it. Two pairs. The tint is see-through (the solid fill at 20%), so its worst ground is composited here.
{
  const ch = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const lum = (c: number[]): number => { const [r, g, b] = c.map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!; };
  const wcag = (a: number[], b: number[]): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
  const CASES = [
    { mode: 'light', set: 'interactive.neutral.text.rest', ref: { palette: 'neutral', step: '500' }, ink: 'track.fill', on: 'interactive.neutral.indicator.rest', wash: null, want: 1.00, line: '1 of 2060 below floor, 1 mode' },
    { mode: 'dark', set: 'text.success', ref: { palette: 'success', step: '400' }, ink: 'text.success', on: 'foreground.success-subtle', wash: 0.2, want: 3.99, line: '2 of 2060 below floor, 1 mode' },
  ] as const;
  for (const c of CASES) {
    const b = structuredClone(input) as BrandInput;
    b.overrides = { ...b.overrides, [c.mode]: { ...b.overrides?.[c.mode as 'light'], [c.set]: c.ref } } as BrandInput['overrides'];
    const t = brandTheme(b), roles = resolveAllModes(t).find((m) => m.mode === c.mode)!.roles;
    const ink = ch(roles[c.ink]!.hex), top = ch(roles[c.on]!.hex);
    const grounds = c.wash === null ? [top] : ['background.primary', 'background.secondary', 'foreground.primary', 'foreground.raised'].map((g) => ch(roles[g]!.hex).map((u, i) => Math.round(u + (top[i]! - u) * c.wash!)));
    const hand = Math.floor(Math.min(...grounds.map((g) => wcag(ink, g))) * 100) / 100;
    ok(hand === c.want && roles[c.ink]!.ratio >= roles[c.ink]!.min, `#6057 ${c.set} at ${c.ref.step}: ${c.ink} passes on its own ground and reads ${c.want}:1 on ${c.on}, by hand (${hand})`);
    const got = verdictOf(t, resolvePreview(t).modes);
    ok(verdictLine(got) === c.line, `#6057 ${c.set} at ${c.ref.step}: the bar reads "${c.line}" — read "${verdictLine(got)}"`);
    ok(got.per.find((m) => m.mode === c.mode)!.f > 0 && got.modesFailing === 1, `#6057 ${c.set} at ${c.ref.step}: ${c.mode}, and no other mode, reads as failing`);
  }
}

// Derived modes: the owner's mode model (Q1, model B) hatches the generated ones.
const DERIVED = ['hc-light', 'hc-dark', 'wireframe'];
const EDITED = ['light', 'dark', 'promo'];
for (const m of DERIVED) ok(isDerived(m), `${m} is a derived mode`);
for (const m of EDITED) ok(!isDerived(m), `${m} is not a derived mode`);
// #4472 phase 3: an added brand's high contrast is generated too, its light and dark are edited, and so is a custom mode
// that only ends like one. Read off the theme last resolved. Mutation: `isDerived` reading the built-in names alone →
// `brand-b-hc-light is a derived mode`.
{
  const named = { ...structuredClone(input), customModes: [...input.customModes!, { name: 'late-hc-dark', base: 'dark' }] } as BrandInput;
  const t = brandTheme(named);
  verdictOf(t, resolvePreview(t).modes);
  for (const m of ['brand-b-hc-light', 'brand-b-hc-dark', 'hc-light', 'wireframe']) ok(isDerived(m), `#4472 ${m} is a derived mode`);
  for (const m of ['brand-b-light', 'brand-b-dark', 'late-hc-dark', 'light']) ok(!isDerived(m), `#4472 ${m} is not a derived mode`);
  // #5642: a mode with no record is a brand, and what is generated for it is derived. The note names the one it was given.
  // Mutation: `isDerived` reading high contrast alone → `#5642 late-hc-dark-light is a derived mode`.
  for (const m of ['late-hc-dark-light', 'late-hc-dark-hc-dark']) ok(isDerived(m) && editableInstead(m) === 'Dark', `#5642 ${m} is a derived mode, edited in its brand's Dark (${editableInstead(m)})`);
  for (const m of ['brand-b-hc-light', 'hc-light']) ok(editableInstead(m) === 'Light or Dark', `#5642 ${m} is edited in Light or Dark (${editableInstead(m)})`);
}

console.log(`\n${executed - failed}/${executed} verdict assertions passed.`);
if (failed) process.exit(1);
