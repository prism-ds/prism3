/**
 * Spike for #5534: more than one pin per palette, snapped to the nearest step by CIE L*.
 * Throwaway research tool. Nothing here is shipped; the engine is read, never changed.
 *
 *   npx tsx tools/multi-pin-spike-5534/spike.ts > report.md
 *
 * It answers seven questions on the issue; see README.md.
 */
import {
  rgbToOklch, storedOklch, oklchToRgb, hexToRgb, hex, inGamut, maxChroma, contrast, deltaE2000,
  luminance, dualContrastWindow, type OKLCH, type RGB,
} from '@prism3/engine/color';
import { STEP_NUMS, autoPlaceStep, stepKey, generateRamp, type Step } from '@prism3/engine/ramp';

const out: string[] = [];
const p = (s = '') => out.push(s);
const f1 = (n: number) => n.toFixed(1), f2 = (n: number) => n.toFixed(2), f3 = (n: number) => n.toFixed(3);
const WHITE: RGB = { r: 255, g: 255, b: 255 }, BLACK: RGB = { r: 0, g: 0, b: 0 };
const N = STEP_NUMS.length;

// ---------- CIE L* from sRGB, computed here (sRGB → linear → XYZ D65 → Lab) ----------
const lin = (v: number) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
export const lab = ({ r, g, b }: RGB) => {
  const R = lin(r), G = lin(g), B = lin(b);
  const X = 0.4124564 * R + 0.3575761 * G + 0.1804375 * B;
  const Y = 0.2126729 * R + 0.7151522 * G + 0.072175 * B;
  const Z = 0.0193339 * R + 0.119192 * G + 0.9503041 * B;
  const e = 216 / 24389, k = 24389 / 27;
  const fn = (t: number) => (t > e ? Math.cbrt(t) : (k * t + 16) / 116);
  const fx = fn(X / 0.95047), fy = fn(Y / 1), fz = fn(Z / 1.08883);
  return { L: 116 * fy - 16, a: 500 * (fx - fy), b: 200 * (fy - fz) };
};
const Lstar = (rgb: RGB) => lab(rgb).L;

// ---------- the Univers targets ----------
const TARGETS = [100, 97.5, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 45, 40, 35, 30, 25, 20, 15, 10, 5, 0];
const weightOf = (t: number) => Math.min(999, Math.round((100 - t) * 10));
/** Nearest target by |ΔL*|; a tie goes to the lighter target (first in the list). */
const snapTarget = (L: number) => TARGETS.reduce((best, t) => (Math.abs(L - t) < Math.abs(L - best) ? t : best), TARGETS[0]!);
/** The Prism3 step a Univers weight names, or null for 000 (white) and 999 (black). */
const stepForWeight = (w: number): number | null => (STEP_NUMS.includes(w) ? w : null);

// ---------- a multi-pin ramp (copy of generateRamp's math, with N pins) ----------
type Pin = { name: string; hex: string; oklch: OKLCH; L: number; stepNum: number };
const chromaForL = (L: number, hue: number, plateau: number, peakL: number, lMax: number, lMin: number) => {
  let shape: number;
  if (L >= peakL) { const span = lMax - peakL; const t = span > 1e-9 ? Math.min(1, (L - peakL) / span) : 0; shape = 0.05 + 0.95 * (1 - t) ** 1.3; }
  else { const span = peakL - lMin; const t = span > 1e-9 ? Math.min(1, (peakL - L) / span) : 0; shape = 0.45 + 0.55 * (1 - t); }
  return Math.min(plateau * shape, maxChroma(L, hue, 0.4));
};
const lCurve = (knots: { i: number; L: number }[]) => {
  const ks = [...knots].sort((a, b) => a.i - b.i);
  return STEP_NUMS.map((_, x) => {
    for (let k = 0; k < ks.length - 1; k++) {
      const a = ks[k]!, b = ks[k + 1]!;
      if (x >= a.i && x <= b.i) return a.i === b.i ? a.L : a.L + (b.L - a.L) * ((x - a.i) / (b.i - a.i));
    }
    return ks[ks.length - 1]!.L;
  });
};
/** Reading A: every pin exact at its step; the base sets hue, chroma and the arc's peak. */
const multiRamp = (pins: Pin[], lMax = 0.975, lMin = 0.16) => {
  const base = pins[0]!;
  const hue = base.oklch.h, plateau = base.oklch.c, peakL = base.oklch.l;
  const cFor = (L: number) => chromaForL(L, hue, plateau, peakL, lMax, lMin);
  const byIdx = new Map(pins.map((pn) => [STEP_NUMS.indexOf(pn.stepNum), pn]));
  const knots: { i: number; L: number }[] = [];
  if (!byIdx.has(0)) knots.push({ i: 0, L: lMax });
  if (!byIdx.has(N - 1)) knots.push({ i: N - 1, L: lMin });
  for (const [i, pn] of byIdx) knots.push({ i, L: pn.oklch.l });
  const i500 = STEP_NUMS.indexOf(500);
  if (!byIdx.has(i500)) {
    const [ylo, yhi] = dualContrastWindow(4.5);
    let lo = lMin, hi = lMax;
    for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2; if (luminance(oklchToRgb({ l: mid, c: cFor(mid), h: hue })) < (ylo + yhi) / 2) lo = mid; else hi = mid; }
    knots.push({ i: i500, L: (lo + hi) / 2 });
  }
  const sorted = [...knots].sort((a, b) => a.i - b.i);
  for (let k = 1; k < sorted.length; k++) if (sorted[k]!.L > sorted[k - 1]!.L) sorted[k]!.L = sorted[k - 1]!.L;
  const Ls = lCurve(sorted);
  return STEP_NUMS.map((num, i) => {
    const pn = byIdx.get(i);
    const o: OKLCH = pn ? pn.oklch : { l: Ls[i]!, c: cFor(Ls[i]!), h: hue };
    const rgb = oklchToRgb(o);
    return { num, key: stepKey(num), oklch: o, rgb, hex: hex(rgb), pinned: pn?.name };
  });
};
type RStep = ReturnType<typeof multiRamp>[number];

// ---------- the contracts the ramp carries ----------
const at = (r: RStep[] | Step[], n: number) => r.find((s) => s.num === n)!;
const contracts = (r: RStep[]) => {
  const fails: string[] = [];
  for (let i = 1; i < r.length; i++) if (r[i]!.oklch.l > r[i - 1]!.oklch.l + 1e-9) fails.push(`monotonic: ${r[i]!.key} lighter than ${r[i - 1]!.key}`);
  const s500 = at(r, 500).rgb;
  if (contrast(s500, WHITE) < 4.5 || contrast(s500, BLACK) < 4.5) fails.push(`500 pivot: ${f2(contrast(s500, WHITE))} on white, ${f2(contrast(s500, BLACK))} on black (needs 4.5 on both)`);
  const s550 = at(r, 550).rgb;
  for (const [lbl, g] of [['white', WHITE], ['025', at(r, 25).rgb], ['050', at(r, 50).rgb]] as const)
    if (contrast(s550, g) < 4.5) fails.push(`550 on ${lbl}: ${f2(contrast(s550, g))} (needs 4.5)`);
  for (const q of [100, 250, 350]) if (contrast(at(r, q).rgb, WHITE) >= 4.5) fails.push(`${stepKey(q)} quarter-tone is text-safe on white (${f2(contrast(at(r, q).rgb, WHITE))})`);
  for (const t of [650, 800, 950]) if (contrast(at(r, t).rgb, WHITE) < 4.5) fails.push(`${stepKey(t)} not text-safe on white (${f2(contrast(at(r, t).rgb, WHITE))})`);
  for (const s of r) if (!inGamut(s.oklch)) fails.push(`gamut: ${s.key} out of sRGB`);
  return fails;
};
const minAdjDE = (r: RStep[]) => {
  let m = Infinity, where = '';
  for (let i = 1; i < r.length; i++) { const d = deltaE2000(r[i]!.rgb, r[i - 1]!.rgb); if (d < m) { m = d; where = `${r[i - 1]!.key}/${r[i]!.key}`; } }
  return { m, where };
};

// ---------- the hue-distance measures ----------
const dh = (a: number, b: number) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
/** OKLab hue difference ΔH = 2√(C1C2)·sin(Δh/2): chroma-weighted, so a grey's noise hue counts for nothing. */
const dHok = (a: OKLCH, b: OKLCH) => 2 * Math.sqrt(a.c * b.c) * Math.sin((dh(a.h, b.h) * Math.PI) / 360);
/** ΔE00 between the pin and the base palette's own color at the pin's lightness: hue + chroma off-family, lightness removed. */
const offFamily = (pin: OKLCH, base: OKLCH) => {
  const c = chromaForL(pin.l, base.h, base.c, base.l, 0.975, 0.16);
  return deltaE2000(oklchToRgb(pin), oklchToRgb({ l: pin.l, c, h: base.h }));
};

// ---------- pin intake ----------
/** Rule R: the nearest step of the base-only ramp by L* (white 100 and black 0 count as candidates, as -0 / -999). */
const snapRamp = (L: number, ramp: { num: number; rgb: RGB }[]) => {
  const cands = [{ n: -0.5, L: 100 }, ...ramp.map((s) => ({ n: s.num, L: Lstar(s.rgb) })), { n: -999, L: 0 }];
  const best = cands.reduce((b, c) => (Math.abs(L - c.L) < Math.abs(L - b.L) ? c : b));
  return best.n;
};
const mkPin = (name: string, h: string, stepRule: 'auto' | 'lstar' | 'ramp', ramp?: { num: number; rgb: RGB }[]): Pin => {
  const rgb = hexToRgb(h), oklch = storedOklch(rgbToOklch(rgb)), L = Lstar(rgb);
  const w = weightOf(snapTarget(L));
  const stepNum = stepRule === 'auto' ? autoPlaceStep(oklch.l) : stepRule === 'ramp' ? snapRamp(L, ramp!) : (stepForWeight(w) ?? (w === 0 ? -0.5 : -999));
  return { name, hex: h, oklch, L, stepNum };
};

const CAP = 3;
// Proposed too-far thresholds (justified in the report from the numbers below).
const HUE_OFF_FAMILY_DE = 10; // ΔE00 at equal lightness
type Verdict = { pin: string; code: string; msg: string };
/** Validate a palette's pins; returns refusals. Message wording is DRAFT (#5534). */
const validate = (palette: string, pins: Pin[]): Verdict[] => {
  const v: Verdict[] = [];
  const [base, ...extra] = pins;
  if (extra.length > CAP) v.push({ pin: extra.slice(CAP).map((x) => x.hex).join(', '), code: 'cap', msg: `${palette}: ${extra.length} additional colors, and a palette takes at most ${CAP} beside its base. Remove ${extra.length - CAP}, or make one its own palette.` });
  for (const x of extra.slice(0, CAP)) {
    if (x.stepNum < 0) v.push({ pin: x.hex, code: 'no-step', msg: `${palette}: ${x.hex} (L* ${f1(x.L)}) is closest to ${x.stepNum === -999 ? 'black (999)' : 'white (000)'}, which is not a palette step. Use the palette's ${x.stepNum === -999 ? '950' : '025'} or pick a ${x.stepNum === -999 ? 'lighter' : 'darker'} color.` });
    const de = offFamily(x.oklch, base!.oklch);
    if (de > HUE_OFF_FAMILY_DE) v.push({ pin: x.hex, code: 'hue', msg: `${palette}: ${x.hex} is too far from the palette's hue to place (ΔE ${f1(de)} from the palette's own color at that lightness; the limit is ${HUE_OFF_FAMILY_DE}). Add it as its own palette instead.` });
    if (!inGamut(x.oklch)) v.push({ pin: x.hex, code: 'gamut', msg: `${palette}: oklch(${f3(x.oklch.l)} ${f3(x.oklch.c)} ${f1(x.oklch.h)}) is outside sRGB; at most ${f3(maxChroma(x.oklch.l, x.oklch.h))} chroma shows at that lightness and hue. Lower the chroma to pin it exactly.` });
  }
  const seen = new Map<number, Pin>();
  for (const x of pins.slice(0, CAP + 1)) {
    if (x.stepNum < 0) continue;
    const other = seen.get(x.stepNum);
    if (other) v.push({ pin: x.hex, code: 'same-step', msg: `${palette}: ${other.hex} and ${x.hex} both land on step ${stepKey(x.stepNum)} (L* ${f1(other.L)} and ${f1(x.L)}). Keep one, or move one to a lighter or darker color.` });
    else seen.set(x.stepNum, x);
  }
  // order: pins sorted by step must have decreasing OKLCH L
  const placed = [...seen.values()].sort((a, b) => a.stepNum - b.stepNum);
  for (let i = 1; i < placed.length; i++) if (placed[i]!.oklch.l >= placed[i - 1]!.oklch.l) v.push({ pin: placed[i]!.hex, code: 'order', msg: `${palette}: ${placed[i]!.hex} at step ${stepKey(placed[i]!.stepNum)} is not darker than ${placed[i - 1]!.hex} at step ${stepKey(placed[i - 1]!.stepNum)}, so the steps would run out of order.` });
  const on500 = extra.slice(0, CAP).find((x) => x.stepNum === 500);
  if (on500) {
    const w = contrast(oklchToRgb(on500.oklch), WHITE), b = contrast(oklchToRgb(on500.oklch), BLACK);
    if (w < 4.5 || b < 4.5) v.push({ pin: on500.hex, code: 'role-500', msg: `${palette}: ${on500.hex} lands on step 500, which must read at 4.5:1 on both white and black; it reads ${f2(w)} on white and ${f2(b)} on black. Use a color between L* 48.9 and 49.9 for 500, or one that lands on 450 or 550.` });
  }
  return v;
};

// ======================= (1) Univers targets against Prism3 steps =======================
p('# Spike #5534: more than one pin per palette');
p('');
p('## 1. L* check and the Univers targets against Prism3 steps');
const c1 = hexToRgb('#C1C1C1');
p(`- #C1C1C1: L* ${f2(Lstar(c1))} → target ${snapTarget(Lstar(c1))} → weight ${stepKey(weightOf(snapTarget(Lstar(c1))))} (article: 78.07, 80, 200).`);
p(`- Today's base placement, autoPlaceStep (even OKLCH L 0.975→0.16): #C1C1C1 (OKLCH L ${f3(storedOklch(rgbToOklch(c1)).l)}) → step ${stepKey(autoPlaceStep(storedOklch(rgbToOklch(c1)).l))}.`);
p('');
const neutralRamp = generateRamp({ hue: 250, chroma: 0.008 });
const blueRamp = generateRamp({ hue: 255, chroma: 0.17, anchor: { oklch: storedOklch(rgbToOklch(hexToRgb('#0057B8'))), stepNum: autoPlaceStep(storedOklch(rgbToOklch(hexToRgb('#0057B8'))).l) } });
const yellowRamp = generateRamp({ hue: 95, chroma: 0.17, anchor: { oklch: storedOklch(rgbToOklch(hexToRgb('#F2C500'))), stepNum: autoPlaceStep(storedOklch(rgbToOklch(hexToRgb('#F2C500'))).l) } });
p('| Univers target L* | weight | Prism3 step | generated L*: neutral | blue #0057B8 | yellow #F2C500 | even-L autoPlace window (L*, grey) |');
p('|---|---|---|---|---|---|---|');
// autoPlaceStep window per step for a grey, in L*: sweep grey levels
const autoWin = new Map<number, number[]>();
for (let g = 0; g <= 255; g++) { const rgb = { r: g, g, b: g }; const s = autoPlaceStep(rgbToOklch(rgb).l); (autoWin.get(s) ?? autoWin.set(s, []).get(s)!).push(Lstar(rgb)); }
for (const t of TARGETS) {
  const w = weightOf(t), s = stepForWeight(w);
  const gen = (r: Step[]) => (s === null ? '—' : f1(Lstar(at(r, s).rgb)));
  const win = s === null ? '—' : (() => { const a = autoWin.get(s) ?? []; return a.length ? `${f1(Math.min(...a))}–${f1(Math.max(...a))}` : 'none'; })();
  p(`| ${t} | ${stepKey(w)} | ${s === null ? (w === 0 ? 'none (palette.white)' : 'none (palette.black)') : stepKey(s)} | ${gen(neutralRamp)} | ${gen(blueRamp)} | ${gen(yellowRamp)} | ${win} |`);
}
p('');
// how often does the L* snap disagree with autoPlaceStep (today's base rule)?
let agree = 0, total = 0, off1 = 0, off2 = 0, toWhite = 0, toBlack = 0;
for (let r = 0; r <= 255; r += 15) for (let g = 0; g <= 255; g += 15) for (let b = 0; b <= 255; b += 15) {
  const rgb = { r, g, b }; total++;
  const a = autoPlaceStep(rgbToOklch(rgb).l), w = weightOf(snapTarget(Lstar(rgb))), s = stepForWeight(w);
  if (s === null) { if (w === 0) toWhite++; else toBlack++; continue; }
  const d = Math.abs(STEP_NUMS.indexOf(a) - STEP_NUMS.indexOf(s));
  if (d === 0) agree++; else if (d === 1) off1++; else off2++;
}
p(`Over an 18×18×18 sRGB grid (${total} colors): the L* snap and today's autoPlaceStep pick the same step for ${agree} (${f1((100 * agree) / total)}%), one step apart for ${off1}, two or more for ${off2}; ${toWhite} snap to white (000) and ${toBlack} to black (999).`);
p('');

// ======================= (2)(3)(4) the three sets =======================
type SetDef = { name: string; palette: string; base: string; extras: string[] };
const SETS: SetDef[] = [
  { name: 'Greys, warm and cool undertones (neutral palette)', palette: 'neutral', base: '#767676', extras: ['#EDEAE4', '#B5B9BF', '#3E3A35', '#1F2328'] },
  { name: 'Five blues', palette: 'primary', base: '#0057B8', extras: ['#D6E6F7', '#5B9BE0', '#003B7A', '#1A2F5A'] },
  { name: 'Genome-style example: a base plus three similar-hue extras', palette: 'primary', base: '#D6002A', extras: ['#FAD2D8', '#F0687D', '#8A0019', '#5C0011'] },
];

for (const set of SETS) {
  p(`## ${set.name}`);
  p('');
  const all = [set.base, ...set.extras].map((h, i) => mkPin(i === 0 ? 'base' : `extra${i}`, h, i === 0 ? 'auto' : 'lstar'));
  const base0 = multiRamp([all[0]!]);
  const allR = [all[0]!, ...set.extras.map((h, i) => mkPin(`extra${i + 1}`, h, 'ramp', base0))];
  const allBT = all.map((x, i) => (i === 0 ? mkPin('base', x.hex, 'lstar') : x));
  p('| pin | hex | OKLCH L, C, h | L* | rule T: Univers target → step | rule R: nearest ramp step | today autoPlace | Δh° vs base | ΔH (OKLab) | off-family ΔE00 |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  for (const x of all) {
    const t = snapTarget(x.L);
    const rr = snapRamp(x.L, base0);
    p(`| ${x.name} | ${x.hex} | ${f3(x.oklch.l)}, ${f3(x.oklch.c)}, ${f1(x.oklch.h)} | ${f2(x.L)} | ${t} → ${stepKey(weightOf(t))} | ${rr < 0 ? (rr === -999 ? 'black' : 'white') : stepKey(rr)} | ${stepKey(autoPlaceStep(x.oklch.l))} | ${x.name === 'base' ? '—' : f1(dh(x.oklch.h, all[0]!.oklch.h))} | ${x.name === 'base' ? '—' : f3(dHok(x.oklch, all[0]!.oklch))} | ${x.name === 'base' ? '—' : f1(offFamily(x.oklch, all[0]!.oklch))} |`);
  }
  p('');
  const unpinned = multiRamp([all[0]!]);
  const baseFails = contracts(unpinned);
  p(`Base only: contracts ${baseFails.length ? baseFails.join('; ') : 'all pass'}; min adjacent ΔE00 ${f2(minAdjDE(unpinned).m)} (${minAdjDE(unpinned).where}). Matches the engine's own generateRamp: ${unpinned.every((s, i) => s.hex === generateRamp({ hue: all[0]!.oklch.h, chroma: all[0]!.oklch.c, anchor: { oklch: all[0]!.oklch, stepNum: all[0]!.stepNum } })[i]!.hex) ? 'yes, byte-identical' : 'NO'}.`);
  p('');
  for (let k = 1; k <= 4; k++) {
    const pins = all.slice(0, k + 1);
    p(`### ${k} extra pin${k > 1 ? 's' : ''}`);
    const v = validate(set.palette, pins);
    if (v.length) { p('Refused (DRAFT messages):'); for (const x of v) p(`- \`${x.code}\` ${x.msg}`); }
    if (pins.length - 1 > CAP) { p(''); continue; }
    const placeable = pins.filter((x) => x.stepNum > 0);
    // drop a second pin on the same step so the ramp still builds for the numbers
    const uniq = placeable.filter((x, i) => placeable.findIndex((y) => y.stepNum === x.stepNum) === i);
    const ramp = multiRamp(uniq);
    p('');
    p('| pin | step | reading A: ΔL* vs unpinned step | ΔE00 pin vs unpinned step (reading B error) | neighbours ΔL* (−1 / +1) |');
    p('|---|---|---|---|---|');
    for (const x of pins.slice(1)) {
      if (x.stepNum < 0) { p(`| ${x.hex} | none | — | — | — |`); continue; }
      const i = STEP_NUMS.indexOf(x.stepNum), u = unpinned[i]!;
      const nb = [i - 1, i + 1].map((j) => (j < 0 || j >= N ? '—' : f2(Lstar(ramp[j]!.rgb) - Lstar(unpinned[j]!.rgb)))).join(' / ');
      p(`| ${x.hex} | ${stepKey(x.stepNum)} | ${f2(x.L - Lstar(u.rgb))} | ${f2(deltaE2000(hexToRgb(x.hex), u.rgb))} | ${nb} |`);
    }
    const moved = ramp.map((s, i) => ({ k: s.key, d: Lstar(s.rgb) - Lstar(unpinned[i]!.rgb), pin: !!s.pinned })).filter((x) => !x.pin && Math.abs(x.d) >= 0.05);
    const fails = contracts(ramp).filter((x) => !baseFails.includes(x));
    p('');
    p(`Steps moved (not pinned): ${moved.length ? moved.map((x) => `${x.k} ${x.d > 0 ? '+' : ''}${f1(x.d)}`).join(', ') : 'none'}. Min adjacent ΔE00 ${f2(minAdjDE(ramp).m)} (${minAdjDE(ramp).where}). New contract failures: ${fails.length ? fails.join('; ') : 'none'}.`);
    p('');
    p(`Ramp: ${ramp.map((s) => (s.pinned ? `**${s.key} ${s.hex}**` : `${s.key} ${s.hex}`)).join(' · ')}`);
    p('');
    // rule R and rule T-for-the-base-too, summarised
    for (const [lbl, src] of [['rule R (nearest ramp step)', allR], ['rule T for base and extras (base re-placed by L*)', allBT]] as const) {
      const ps = src.slice(0, k + 1), vv = validate(set.palette, ps);
      const pl = ps.filter((x) => x.stepNum > 0), un = pl.filter((x, i) => pl.findIndex((y) => y.stepNum === x.stepNum) === i);
      const r2 = multiRamp(un), u2 = multiRamp([ps[0]!]);
      const mv = r2.map((s, i) => (s.pinned ? 0 : Math.abs(Lstar(s.rgb) - Lstar(u2[i]!.rgb))));
      const nf = contracts(r2).filter((x) => !contracts(u2).includes(x));
      p(`- ${lbl}: steps ${ps.map((x) => (x.stepNum > 0 ? stepKey(x.stepNum) : 'none')).join(', ')}; pin ΔL* vs its unpinned step ${ps.slice(1).map((x) => (x.stepNum > 0 ? f2(x.L - Lstar(at(u2, x.stepNum).rgb)) : '—')).join(', ')}; largest unpinned-step shift ${f2(Math.max(...mv))} L*; ${vv.length ? 'refused: ' + vv.map((x) => x.code).join(', ') : 'accepted'}; new contract failures: ${nf.length ? nf.join('; ') : 'none'}.`);
    }
    p('');
  }
}

// ======================= (4) the failure cases, provoked =======================
p('## 4. Failure cases, provoked');
const probe = (label: string, palette: string, hexes: string[]) => {
  const pins = hexes.map((h, i) => mkPin(i ? `x${i}` : 'base', h, i ? 'lstar' : 'auto'));
  const v = validate(palette, pins);
  let built = '';
  try {
    const placeable = pins.filter((x) => x.stepNum > 0);
    const r = multiRamp(placeable.filter((x, i) => placeable.findIndex((y) => y.stepNum === x.stepNum) === i));
    const base = multiRamp([pins[0]!]);
    const bf = contracts(base);
    const nf = contracts(r).filter((x) => !bf.includes(x));
    built = nf.length ? nf.join('; ') : 'no new contract failure';
  } catch (e) { built = `threw: ${(e as Error).message}`; }
  p(`- **${label}** (${hexes.join(', ')}): ${v.length ? v.map((x) => `\`${x.code}\``).join(', ') : 'accepted'}; built ramp: ${built}.`);
  for (const x of v) p(`  - ${x.msg}`);
};
probe('hue too far: an orange in a blue palette', 'primary', ['#0057B8', '#F28C28']);
probe('hue too far: a teal in a blue palette', 'primary', ['#0057B8', '#00A3A1']);
probe('two pins want the same step', 'primary', ['#0057B8', '#6FA8DC', '#73A5E0']);
probe('a pin collides with the base', 'primary', ['#0057B8', '#0A5BB5']);
probe('a pin on 500 that breaks the pivot', 'primary', ['#0057B8', '#4B7BBE']);
probe('base placed by today\'s rule, extra by L*: order break', 'primary', ['#D6002A', '#DC1030']);
probe('a pin on 500 inside the pivot window', 'primary', ['#0057B8', '#5577A8']);
probe('a pin that snaps to white', 'neutral', ['#767676', '#FEFEFE']);
probe('a pin that snaps to black', 'neutral', ['#767676', '#050505']);
probe('more than the cap', 'primary', ['#0057B8', '#D6E6F7', '#5B9BE0', '#003B7A', '#1A2F5A']);
// gamut: only an OKLCH-authored pin can be out of gamut
{
  const o: OKLCH = { l: 0.6, c: 0.3, h: 255 };
  p(`- **out-of-gamut chroma** (oklch 0.600 0.300 255, authored in OKLCH): inGamut ${inGamut(o)}; sRGB shows at most ${f3(maxChroma(0.6, 255))}. A hex pin is always in gamut, so this case exists only for OKLCH input.`);
}
// order: a pin whose L* snap and OKLCH L disagree with its neighbour. Search for one.
{
  let found = '';
  outer: for (let g = 40; g < 230; g += 1) for (let dB = -60; dB <= 60; dB += 4) {
    const a = { r: g, g, b: Math.max(0, Math.min(255, g + dB)) }, b = { r: Math.min(255, g + 8), g: g + 2, b: Math.max(0, g - 40) };
    const pa = mkPin('a', hex(a), 'lstar'), pb = mkPin('b', hex(b), 'lstar');
    if (pa.stepNum > 0 && pb.stepNum > 0 && pa.stepNum !== pb.stepNum && ((pa.stepNum < pb.stepNum) !== (pa.oklch.l > pb.oklch.l))) { found = `${pa.hex} (L* ${f2(pa.L)}, OKLCH L ${f3(pa.oklch.l)}, step ${stepKey(pa.stepNum)}) and ${pb.hex} (L* ${f2(pb.L)}, OKLCH L ${f3(pb.oklch.l)}, step ${stepKey(pb.stepNum)})`; break outer; }
  }
  p(`- **order break between two pins** (L* and OKLCH L disagree near a target boundary): ${found || 'none found in the sweep'}.`);
}
// 500 window in L*
{
  const [ylo, yhi] = dualContrastWindow(4.5);
  const Lof = (Y: number) => 116 * Math.cbrt(Y) - 16;
  p(`- The 500 pivot window is luminance ${f3(ylo)}–${f3(yhi)}, which is L* ${f2(Lof(ylo))}–${f2(Lof(yhi))}. A pin snaps to 500 for L* 47.5–52.5, so ${f1((100 * (Lof(yhi) - Lof(ylo))) / 5)}% of the 500 snap band keeps the pivot.`);
}
p('');

// ======================= hue-threshold sweep =======================
p('## Hue threshold data: off-family ΔE00 as a pin (the palette\'s own color at OKLCH L +0.08) rotates away from the base hue');
p('| base | Δh 5° | 10° | 15° | 20° | 30° | 45° | 60° |');
p('|---|---|---|---|---|---|---|---|');
for (const b of ['#0057B8', '#D6002A', '#2E7D32', '#F2C500', '#767676', '#8A8178']) {
  const o = storedOklch(rgbToOklch(hexToRgb(b)));
  const row = [5, 10, 15, 20, 30, 45, 60].map((d) => {
    // the pin: the base's own color one step lighter (L* −10), rotated d°, chroma clamped to gamut
    const l = o.l + 0.08, h = (o.h + d) % 360, c = Math.min(chromaForL(l, o.h, o.c, o.l, 0.975, 0.16), maxChroma(l, h));
    return f1(offFamily({ l, c, h }, o));
  });
  p(`| ${b} (C ${f3(o.c)}) | ${row.join(' | ')} |`);
}
p('');

console.log(out.join('\n'));
