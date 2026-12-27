/**
 * Color › Contrast's contrast views, as data (#5095 S1): `state/contrast-pairs.ts`.
 *
 *   npx tsx apps/studio/test-contrast-pairs.ts
 *
 * WHAT IT HOLDS, each against something this file computes or types itself (docs/34):
 *   · THE COUNTS ARE THE VERDICT'S. The Roles list's below / near / pass add up to `verdictOf`'s total, below is its
 *     fail count, per mode and in all, on the default theme and on one seeded with a hand-picked step below its floor.
 *     The verdict's own module is the independent side: it counts by its own loop, not through this one.
 *   · ONE PAIR, BY HAND. `foreground.brand` on the contrast floor in Light, the default theme: its two hexes typed here
 *     (#026dfd on #f0f1f1 since #3928, #e9e9e9 before it; #1e1eff before #5185 slice E), its WCAG ratio computed by this file's own formula, against the pair's cell.
 *   · THE ORDER. Rows run lowest margin first: each row's worst margin, recomputed here from its cells, never falls.
 *   · THE SEEDED MISS. Text secondary at neutral 300 in Light: the two roles it moves are below floor, first in the
 *     order, and the engine's own warnings name them.
 *   · WHERE A PAIR IS SET, and the judge's edges, as literals.
 *
 * Mutations this fails by name: `byMargin` sorting highest first → `#5095 the Roles rows run lowest margin first`;
 * `tallyOf` counting the component pairs (or any other source) → `#5095 the tiles add up to the verdict's total`;
 * `judge` without the verdict's 1e-9 → `#5095 judge: a ratio 1e-10 under its floor is the verdict's pass`.
 */
import { brandTheme, contrastOnSurface, hexToRgb, resolveAllModes, resolvePreview, EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { verdictOf } from './src/state/verdict';
import { NEAR_FLOOR_MARGIN, bandsOf, byMargin, contractRows, groundHexer, homeOfRole, judge, kindOf, rolePairs, tallyOf } from './src/state/contrast-pairs';

let executed = 0, failed = 0;
const ok = (c: boolean, label: string): void => { executed++; if (!c) { failed++; console.error(`  ✗ ${label}`); } };

/** WCAG 2 contrast, written here from the definition, not imported. */
const lum = (hex: string): number => {
  const ch = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};
const wcag = (a: string, b: string): number => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const build = (input: BrandInput) => {
  const theme = brandTheme(input);
  const all = resolveAllModes(theme);
  const modes = resolvePreview(theme).modes as string[];
  const hexOf = groundHexer((p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null);
  return { theme, all, modes, hexOf, pairs: rolePairs(all, modes, hexOf), v: verdictOf(theme, modes) };
};

// #6236: a second surface of plain white or black is a ground too. The hexes are typed here. MUTATION: `groundHexer` without its
// white and black line → both arms.
for (const [mode, tier, hex] of [['dark', 'black', '#000000'], ['light', 'white', '#ffffff']] as const) {
  const { all, hexOf, pairs } = build({ id: 'second-tier', name: 'Second tier', primary: { l: 0.55, c: 0.2, h: 260 }, neutral: { hue: 260, chroma: 0.01 }, surfaces: { [mode]: { secondary: tier } } } as unknown as BrandInput);
  const link = all.find((m) => m.mode === mode)!.roles['text.link.default']!, cell = pairs.find((p) => p.key === 'text.link.default')?.byMode[mode];
  ok(link.against === tier && hexOf(all.find((m) => m.mode === mode)!, tier) === hex && cell?.groundHex === hex && Math.abs(wcag(link.hex, hex) - link.ratio) < 0.01,
    `#6236 ${mode}: a role measured on plain ${tier} has ${hex} as its ground (on ${link.against}, ${JSON.stringify(cell)})`);
}

const base = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3;
const seeded: BrandInput = structuredClone(base);
(seeded as { overrides: Record<string, Record<string, unknown>> }).overrides.light['text.secondary'] = { palette: 'neutral', step: '300' };

for (const [name, input, wantFail] of [['default theme', base, 0], ['text secondary at neutral 300 in Light', seeded, 2]] as const) {
  const { all, modes, pairs, v } = build(input);
  const t = tallyOf(pairs, modes);
  ok(t.below + t.near + t.pass === v.total && t.total === v.total, `#5095 the tiles add up to the verdict's total, ${name} (${t.below} + ${t.near} + ${t.pass}, verdict ${v.total})`);
  ok(t.below === v.fail && v.fail === wantFail, `#5095 below floor is the verdict's fail count, ${name} (${t.below}, verdict ${v.fail}, typed ${wantFail})`);
  for (const m of v.per) {
    const tm = tallyOf(pairs, [m.mode]);
    ok(tm.total === m.n && tm.below === m.f, `#5095 ${name}, ${m.mode}: ${tm.total} checks, ${tm.below} below, as the verdict counts (${m.n}, ${m.f})`);
  }
  // The order, recomputed from the cells.
  const rows = byMargin(pairs, (p) => p.role);
  const worst = rows.map((p) => Math.min(...modes.map((m) => p.byMode[m]).filter((c) => !!c).map((c) => c!.ratio - c!.min)));
  ok(worst.every((w, i) => i === 0 || w >= worst[i - 1]), `#5095 the Roles rows run lowest margin first, ${name}`);
  // Every band of every mode holds each counted pair once, on the ground it is measured against.
  for (const pm of all.filter((x) => modes.includes(x.mode))) {
    const bands = bandsOf(pairs, pm);
    const placed = bands.flatMap((b) => b.pairs.map((p) => `${p.role}@${b.ground}`));
    const want = pairs.filter((p) => p.byMode[pm.mode]).map((p) => `${p.role}@${p.byMode[pm.mode]!.against}`);
    ok(placed.length === want.length && new Set(placed).size === placed.length && want.every((w) => placed.includes(w)),
      `#5095 ${name}, ${pm.mode}: each counted pair sits once, on its own ground (${placed.length} placed, ${want.length} counted)`);
  }
  if (wantFail) {
    ok(JSON.stringify(rows.slice(0, 2).map((p) => p.role).sort()) === '["icon.secondary","text.secondary"]',
      `#5095 the seeded miss: the two roles it moves lead the order (${rows.slice(0, 3).map((p) => p.role).join(', ')})`);
    const w = all.find((m) => m.mode === 'light')!.warnings ?? [];
    ok(w.some((x) => x.role === 'text.secondary' && !x.against), `#5095 the seeded miss: the engine warns of the hand-picked step (${JSON.stringify(w.map((x) => x.role))})`);
  }
}

{
  // One pair by hand: foreground.brand on neutral.050 in Light, the default theme.
  const { pairs, all } = build(base);
  const p = pairs.find((x) => x.role === 'foreground.brand')!;
  const c = p.byMode.light!;
  const hand = wcag('#026dfd', '#f0f1f1');
  ok(c.against === 'neutral.050' && c.inkHex === '#026dfd' && c.groundHex === '#f0f1f1', `#5095 by hand: foreground.brand is #026dfd on the floor neutral.050, #f0f1f1 (${c.inkHex} on ${c.against} ${c.groundHex})`);
  ok(Math.abs(c.ratio - hand) < 0.01 && Math.floor(hand * 100) / 100 === 4.02, `#5095 by hand: foreground.brand on neutral.050 is ${hand.toFixed(3)}:1, 4.02 shown (cell ${c.ratio.toFixed(3)})`);
  ok(c.min === 3 && c.state === 'pass' && p.kind === 'non-text', `#5095 by hand: a non-text fill, floor 3, a pass (${c.min}, ${c.state}, ${p.kind})`);
  const light = all.find((m) => m.mode === 'light')!;
  const bands = bandsOf(pairs, light);
  ok(bands[0].kind === 'floor' && bands[0].ground === 'neutral.050' && bands[0].hex === '#f0f1f1' && bands[1].ground === 'background.primary',
    `#5095 the bands open on the contrast floor, then the page (${bands.slice(0, 3).map((b) => `${b.kind} ${b.ground}`).join(', ')})`);
  // The component pairs, by margin, with no floor last.
  const rows = byMargin(contractRows(resolvePreview(build(base).theme).contracts as never, ['light', 'dark']), (r) => r.key);
  ok(rows.length > 0 && rows.every((r, i) => i === 0 || r.worst >= rows[i - 1].worst) && rows.filter((r) => r.min === 0).every((r) => r.worst === Infinity),
    `#5095 the component pairs run lowest margin first, the ones with no floor last (${rows.length})`);
}

// #6057: a role held on a second ground is a row and a tile there too, below floor when only that one fails. The neutral
// text at 500 in Light puts the slider's bar on its track's color, #747678 both.
{
  const b = structuredClone(base) as BrandInput;
  (b as { overrides: Record<string, Record<string, unknown>> }).overrides.light['interactive.neutral.text.rest'] = { palette: 'neutral', step: '500' };
  const { all, modes, pairs } = build(b);
  const own = pairs.find((p) => p.key === 'track.fill'), second = pairs.find((p) => p.key === 'track.fill@second'), c = second?.byMode.light;
  ok(own?.byMode.light?.state === 'pass' && c?.state === 'below' && c.against === 'interactive.neutral.indicator.rest' && c.inkHex === '#747678' && c.groundHex === '#747678',
    `#6057 the slider's track passes on the page and is below floor under its bar, #747678 on #747678 (${own?.byMode.light?.state}, ${c?.state}, ${c?.inkHex} on ${c?.groundHex})`);
  ok(byMargin(pairs, (p) => p.key)[0]?.key === 'track.fill@second', `#6057 that pair leads All pairs (${byMargin(pairs, (p) => p.key)[0]?.key})`);
  const band = bandsOf(pairs, all.find((m) => m.mode === 'light')!).find((x) => x.ground === 'interactive.neutral.indicator.rest');
  ok(band?.pairs.map((p) => p.key).join() === 'track.fill@second' && tallyOf(pairs, modes).below === 1, `#6057 By ground draws it on the bar's color, and one pair is below floor (${band?.pairs.map((p) => p.key).join()}, ${tallyOf(pairs, modes).below})`);
  // A see-through tint is drawn as it shows, never as its solid color (#5792): Dark's success tint.
  const dark = pairs.find((p) => p.key === 'text.success@second')?.byMode.dark, solid = all.find((m) => m.mode === 'dark')!.roles['foreground.success-subtle']!.hex;
  const tint = bandsOf(pairs, all.find((m) => m.mode === 'dark')!).find((x) => x.ground === 'foreground.success-subtle');
  ok(tint?.pairs.length === 2 && !!tint.hex && tint.hex !== solid && tint.pairs.every((p) => wcag(p.byMode.dark!.inkHex, tint.hex!) >= 4.5), `#6057 By ground draws that band in the color it shows as, so its inks read on it (${tint?.hex}, solid ${solid})`);
  ok(!!dark?.groundHex && dark.groundHex !== solid && Math.abs(wcag(dark.inkHex, dark.groundHex) - dark.ratio) < 0.01, `#6057 a see-through ground is drawn as the color its ratio is measured on (${dark?.groundHex}, solid ${solid}, ${dark?.ratio.toFixed(2)})`);
}

// The judge, at its edges (the verdict's 1e-9).
ok(judge(4.5 - 1e-10, 4.5) === 'near', '#5095 judge: a ratio 1e-10 under its floor is the verdict\'s pass, near floor');
ok(judge(4.49, 4.5) === 'below', '#5095 judge: 4.49 on 4.5 is below floor');
ok(judge(4.5 + NEAR_FLOOR_MARGIN - 0.01, 4.5) === 'near' && judge(4.5 + NEAR_FLOOR_MARGIN, 4.5) === 'pass', '#5095 judge: the near band is under the margin above the floor');
ok(NEAR_FLOOR_MARGIN === 0.25, `#5095 the near band is 0.25 above the floor, the owner's call of 2026-12-07 (${NEAR_FLOOR_MARGIN})`);
{
  // The near band, counted by hand: the default theme's counted roles, each its ratio less its floor under 0.25 (typed
  // here, not the module's constant), at or above the floor; 180 of 1115, measured when the owner set it (238 at 0.5).
  // 196 since #5185 slice A (#5193), measured on that tree: the default theme's light and Brand B status text and icons
  // moved 600 → 550 (4.52–4.57 on 4.5), which put those 16 roles in the band. 197 since #5212, measured on that tree: the
  // status borders rate on the floor, so light and Brand B `border.<status>` (3.16–3.22 on 3) and dark `border.danger`
  // (3.23) enter the band, and the eight high-contrast status borders (4.55–4.62 on 4.5, now about 5.4) leave it.
  // 200 of 1145 since #5185 slice E, measured on that tree with #5212 in: the new primary, the derived status colors
  // and the solid-tint wash's 30 gated hover fills.
  // 178 of 1045 since #5185 slice B, measured on that tree: subtle inks are off by default, so the twenty gated subtle
  // inks leave each of the five modes (100 pairs), 22 of them in the band.
  // 221 of 1254 since #4472, measured on that tree: Brand B is a brand, its dark a sixth mode of 209 pairs, 43 in the band.
  // 222 of 1260 since #5196, measured on that tree: the control track `track.fill` is one gated role in each of the six
  // modes, and high contrast dark's (3.13 on 3) is in the band.
  // 222 of 1272 since #5564: the text caret and its inverse twin join every mode, neither near its floor.
  // 259 of 1696 since #4472 phase 3, measured on that tree: Brand B's generated HC light and HC dark are two more modes of
  // 212 pairs, 37 of them in the band.
  // 237 of 1696 since #5792's see-through status backgrounds, measured on that tree: in Dark and Brand B's dark, status
  // and link inks step lighter, clear of their floors.
  // 227 of 1696: on #5792's lighter dark page, where supporting text aims past its floor.
  // 221 of 1696: with high contrast dark's colors held to its raised surface.
  // 222 of 1696: in Brand B's dark, the pressed button's fill sits near its 2:1 on the floor (#5792, Q5792.8 B).
  // 262 of 1944 since #6057: the 248 pairs on a role's other ground are counted, 40 of them in the band. 48 of the 248 are
  // #5792's button labels on hover and pressed, none in the band.
  // 262 of 1992 since #5483, measured on that tree: the neutral column's six washes join every mode, none near its floor.
  // 252 of 1976 since #6693, measured on that tree: text.tertiary and its inverse twin left the 8 modes, 10 of those 16 pairs in the band.
  // 192 of 1976 since #3928, measured on that tree by this loop: the pale steps are lighter, so what is read on them has more room.
  const { all, modes, pairs, theme } = build(base);
  let near = 0;
  const band = (ratio: number, min: number): void => { if (ratio + 1e-9 >= min && ratio - min < 0.25) near++; };
  for (const m of all) if (modes.includes(m.mode)) {
    for (const r of Object.values(m.roles)) {
      if (r.min > 0 && r.against !== 'self') band(r.ratio, r.min);
      if (r.alsoAgainst) band(contrastOnSurface(hexToRgb(r.hex), m.roles, r.alsoAgainst.against, theme.colorFormat), r.alsoAgainst.min);
    }
    for (const c of m.tierChecks ?? []) band(c.ratio, c.min);
  }
  const t = tallyOf(pairs, modes);
  ok(near === 192 && t.near === 192 && t.total === 1976, `#5095 near floor on the default theme is 192 of 1976, counted by hand (${near}; tiles ${t.near} of ${t.total})`);
}
// Where a pair is set, and its kind.
for (const [role, isRole, page] of [['text.primary', true, 'fills'], ['inverse.interactive.primary.fill.rest', true, 'interactive'], ['text.link.default', true, 'interactive'],
  ['disabled.text', true, 'contrast'], ['inverse.disabled.fill', true, 'contrast'], ['neutral.050', false, 'contrast'], ['background.primary', true, 'fills']] as const)
  ok(homeOfRole(role, isRole) === page, `#5095 ${role} is set on ${page} (${homeOfRole(role, isRole)})`);
for (const [role, kind] of [['text.primary', 'text'], ['interactive.primary.on-fill', 'text'], ['field.placeholder', 'text'], ['icon.primary', 'non-text'], ['border.focus', 'non-text'], ['foreground.brand', 'non-text']] as const)
  ok(kindOf(role) === kind, `#5095 ${role} is ${kind} (${kindOf(role)})`);

console.log(`\n${executed - failed}/${executed} contrast-pairs assertions passed.`);
if (failed) process.exit(1);
