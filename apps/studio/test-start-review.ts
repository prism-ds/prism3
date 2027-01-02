/**
 * Start's review, with no DOM (#2075 S2, owner decisions Q-SR1 to Q-SR12 A): what `state/start-review.ts` shows and
 * decides around the engine's review model.
 *
 *   npx tsx apps/studio/test-start-review.ts
 *
 * INDEPENDENT OF THE SUBJECT (docs/34). The scope and coverage lines run over reports typed here with hand-chosen counts,
 * and their expected text is typed here too, never built from the functions' own templates. The review runs over a
 * real scan of the engine's multi-page fixture (`factsPagesSnapshot`), and what it must do is stated by the owner's
 * answers: a weak pick starts open and keeps "Use these" off (Q-SR6 A), a refusal is never used (Q-SR11 A).
 *
 * Mutations that fail here by name (each after a `wip:` commit):
 *   · `coverageLine` counting raw usage as bound (`bound += s.variable + s.style + s.raw`) → `#2075 coverage: 3 of 8 bound`;
 *   · `scopeLine` reading `from` backwards → `#2075 scope: the selection` and `#2075 scope: the page`;
 *   · `pressUse` dropping its `canUse` guard → `#2075 use: an open pick keeps the draft unused`;
 *   · `pressUse` using a refused draft on the second press → `#2075 use: a refusal is never used, pressed twice`;
 *   · `pressUse` using a draft whose contrast failed, on the second press (the handoff's first build) →
 *     `#2075 use: a draft that fails contrast is blocked, pressed twice`;
 *   · `checkLines` rounding its ratio (`f.ratio.toFixed(2)`) → `#2075 checks: a failed contract prints its ratio floored`;
 *   · `reviewOfReport` ignoring the file name (`seedFromFacts(r, 'untitled')`) → `#2075 id: a named file's draft takes its name`;
 *   · `candidatesOf` counting a 0 padding (dropping `x.value > 0`) → `#5563 candidates: a padding of 0 is not a density step (50 zero layers do not read Compact)`;
 *   · `candidatesOf` dropping its families (`families: []`) → `#5563 candidates: the file's families with the layers each holds`;
 *   · `reviewOfReport` skipping `requireFactsFormat` → `#2075 import: another format is refused by name`.
 */
import { acceptAll, changePick, type FileFactsReport } from '@prism3/engine';
import { factsPagesSnapshot, scanFileFacts, sourceFromSnapshot } from '@prism3/engine/harness';
import { START_COPY, candidatesOf, checkLines, coverageLine, draftId, fileFonts, leftToConfirm, nameOfScanFile, paletteSwatches, pressUse, previewOf, draftInput, overviewOf, reviewOfReport, saveScanName, scopeLine, scopeOfReport, shareText } from './src/state/start-review';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)?.slice(0, 400)}`}`); }
};

// ── the scope line while the plugin scans (#2853 Q1 A: the selection, or the current page) ──
ok(scopeLine({ from: 'selection', frames: 2, layers: 41 }) === 'Reading the selection: 2 frames, 41 layers', '#2075 scope: the selection', scopeLine({ from: 'selection', frames: 2, layers: 41 }));
ok(scopeLine({ from: 'current-page', frames: 1, layers: 1 }) === 'Reading this page: 1 frame, 1 layer', '#2075 scope: the page, one of each', scopeLine({ from: 'current-page', frames: 1, layers: 1 }));

ok(scopeLine({ from: 'selection', frames: 1, layers: 1 }) === 'Reading the selection: 1 frame, 1 layer', '#2075 scope: the selection, one of each', scopeLine({ from: 'selection', frames: 1, layers: 1 }));
ok(scopeLine({ from: 'current-page', frames: 2, layers: 2 }) === 'Reading this page: 2 frames, 2 layers', '#2075 scope: the page, two of each', scopeLine({ from: 'current-page', frames: 2, layers: 2 }));
ok(scopeLine({ from: 'whole-file', frames: 3, layers: 1, page: 2, pages: 6 }) === 'Reading the whole file: page 2 of 6, 1 layer', '#5563 scope: a whole file names the page', scopeLine({ from: 'whole-file', frames: 3, layers: 1, page: 2, pages: 6 }));
ok(START_COPY.openLeft(1) === '1 pick to confirm' && START_COPY.openLeft(2) === '2 picks to confirm', '#2075 count: one pick, two picks, never "pick(s)"', [START_COPY.openLeft(1), START_COPY.openLeft(2)]);
const aliasLine = (n: number): string[] => checkLines({ refused: null, brokenAliases: n, failures: [] } as unknown as Parameters<typeof checkLines>[0]);
ok(aliasLine(1)[0] === '1 variable points to a value that doesn’t exist' && aliasLine(2)[0] === '2 variables point to a value that doesn’t exist', '#2075 checks: one alias does, two aliases do, never "alias(es)"', [aliasLine(1), aliasLine(2)]);
ok(START_COPY.openScanHint === 'A scan the Prism3 plugin saved, or an agent captured, as a scan file (.json).', '#2075 copy: the import hint, owner 2026-12-12');
ok(START_COPY.defaults === 'Not in the file: using the default', '#2075 copy: the defaults section, owner 2026-12-12');

// ── the coverage line, from the report's own scope and coverage (S1's PR: the sidecar holds neither) ──
const typed = (scope: unknown, layers: number, bindingSummary: unknown): FileFactsReport =>
  ({ scope, coverage: { layers }, bindingSummary } as unknown as FileFactsReport);
const r8 = typed({ kind: 'file', from: 'whole-file', ids: [], pages: [] }, 120, {
  paints: { variable: 2, style: 0, raw: 3 }, typography: { variable: 0, style: 1, raw: 2 }, spacing: { variable: 0, style: 0, raw: 0 }, radius: { variable: 0, style: 0, raw: 0 },
});
ok(coverageLine(r8) === '120 layers read · 38% bound to styles or variables', '#2075 coverage: 3 of 8 bound', coverageLine(r8));
const r0 = typed({ kind: 'file', from: 'whole-file', ids: [], pages: [] }, 1, { paints: { variable: 0, style: 0, raw: 0 } });
ok(coverageLine(r0) === '1 layer read · 0% bound to styles or variables', '#2075 coverage: nothing to bind reads 0%, not NaN', coverageLine(r0));
ok(scopeOfReport(typed({ kind: 'page', from: 'selection', ids: ['1:2'], pages: [{ id: 'p', name: 'Checkout', index: 0 }] }, 0, {})) === 'The selection on Checkout', '#2075 scope of a report: the selection names its page');
ok(scopeOfReport(typed({ kind: 'page', from: 'selection', ids: ['1:2'], pages: [] }, 0, {})) === 'The selection', '#2075 scope of a report: a selection with no page name reads "The selection"');
ok(scopeOfReport(typed({ kind: 'page', from: 'current-page', ids: [], pages: [{ id: 'p', name: 'Checkout', index: 0 }] }, 0, {})) === 'The page Checkout', '#2075 scope of a report: the page names itself');
ok(scopeOfReport(typed({ kind: 'file', from: 'whole-file', ids: [], pages: [] }, 0, {})) === 'The whole file', '#2075 scope of a report: the whole file');

// ── an imported file (Q-SR2 A): refused in the engine's words, or reviewed ──
const notObj = reviewOfReport(null);
ok('error' in notObj && notObj.error === 'it holds no JSON object', '#2075 import: no JSON object is refused', notObj);
const other = reviewOfReport({ format: 'prism3-inference/0.1' });
ok('error' in other && /prism3-inference\/0\.1/.test(other.error) && /prism3-file-facts\//.test(other.error), '#2075 import: another format is refused by name', other);

const report = JSON.parse(JSON.stringify(await scanFileFacts(sourceFromSnapshot(factsPagesSnapshot())))) as FileFactsReport;
const got = reviewOfReport(report);
if ('error' in got) { console.error(`  ✗ #2075 import: the fixture's scan is reviewed (${got.error})`); process.exit(1); }
ok(true, '#2075 import: the fixture\'s scan is reviewed');
const rv = got.review;
// The fixture's text layers set Inter and Noto Sans JP (file-facts-pages.ts); Inter on more layers.
ok(JSON.stringify(fileFonts(report)) === JSON.stringify(['Inter', 'Noto Sans JP']), '#2075 fonts: the file\'s families, most used first', fileFonts(report));

// ── "Use these" (Q-SR6 A, Q-SR11 A) ──
ok(leftToConfirm(rv) > 0 && pressUse(rv).act === 'none', '#2075 use: an open pick keeps the draft unused', { left: leftToConfirm(rv), act: pressUse(rv).act });
const all = acceptAll(rv);
const used = pressUse(all);
ok(leftToConfirm(all) === 0 && used.act === 'use', '#2075 use: every pick confirmed, a clean draft is used at once', used.act);
const bad = changePick(all, 'radiusScale', -5);
const first = pressUse(bad);
ok(first.act === 'show' && !!first.check.refused && /radiusScale/.test(first.check.refused), '#2075 use: a refused draft is shown first, naming the value', first);
const second = first.act === 'show' ? pressUse(bad) : first;
ok(second.act === 'show', '#2075 use: a refusal is never used, pressed twice', second.act);
// A draft whose contrast fails (owner answer, 2026-12-11: blocked; the picks must change first). The engine solves contrast
// for every pick the screen offers, so the failing check is typed here and handed in through `pressUse`'s seam.
const failing = (): { ok: false; refused: null; brokenAliases: 0; modeChecks: 4; modePass: 3; failures: [] } =>
  ({ ok: false, refused: null, brokenAliases: 0, modeChecks: 4, modePass: 3, failures: [] });
const c1 = pressUse(all, failing), c2 = pressUse(all, failing);
ok(c1.act === 'show' && c2.act === 'show', '#2075 use: a draft that fails contrast is blocked, pressed twice', [c1.act, c2.act]);
// A failed contract's line prints its ratio floored (#3697 L3): 4.496 reads 4.49, never 4.50 beside a 4.5 minimum.
const line = checkLines({ ok: false, refused: null, brokenAliases: 0, modeChecks: 4, modePass: 3,
  failures: [{ mode: 'light', role: 'text.secondary', ratio: 4.496, against: 'background.primary', min: 4.5 }] } as unknown as Parameters<typeof checkLines>[0]);
ok(JSON.stringify(line) === JSON.stringify(['light · text.secondary · 4.49:1 on background.primary, needs 4.5:1']), '#2075 checks: a failed contract prints its ratio floored', line);

// ── the draft's id: the scanned file's name (owner answer, 2026-12-11), `untitled` when there is none ──
const named = reviewOfReport(report, 'Checkout — Redesign 2');
ok(!('error' in named) && named.review.id === 'checkout-redesign-2', '#2075 id: a named file\'s draft takes its name', 'error' in named ? named : named.review.id);
ok(!('error' in got) && got.review.id === 'untitled', '#2075 id: no name reads untitled', 'error' in got ? got : got.review.id);
ok(draftId('  —  ') === 'untitled', '#2075 id: a name with no letter or digit reads untitled', draftId('  —  '));
// "Save the scan" names its file for the scanned file, and an opened scan reads that name back.
ok(saveScanName('Checkout Redesign') === 'checkout-redesign.file-facts.json' && saveScanName(null) === 'file-facts.json', '#2075 id: the saved scan is named for its file', [saveScanName('Checkout Redesign'), saveScanName(null)]);
ok(nameOfScanFile('checkout-redesign.file-facts.json') === 'checkout-redesign' && nameOfScanFile('file-facts.json') === null && nameOfScanFile('Marketing site.json') === 'Marketing site',
  '#2075 id: an opened scan is named by its file name', [nameOfScanFile('checkout-redesign.file-facts.json'), nameOfScanFile('file-facts.json'), nameOfScanFile('Marketing site.json')]);

// ── the preview and the palette choices (Q-SR3 A, Q-SR8 A) ──
const pv = previewOf(draftInput(rv));
ok(!!pv && /^#[0-9a-f]{6}$/.test(pv.fill) && pv.fill !== pv.surface && pv.font === 'Inter', '#2075 preview: the draft\'s button, page and body face', pv);
ok(previewOf(draftInput(bad)) === null, '#2075 preview: a draft the engine refuses draws no preview');
const sw = paletteSwatches(rv);
ok(!!sw.primary && !!sw.neutral && sw.primary.fill !== sw.neutral.fill, '#2075 palette: primary and neutral each draw their own button', sw);
const noAccent = paletteSwatches(changePick(rv, 'accent', null));
ok(noAccent.accent === null && !!noAccent.primary, '#2075 palette: with no accent, the accent choice cannot be drawn', noAccent);

// ── the overview of what the scan found (#5563 Track 1, part 1) ──
// A typed report with hand-counted rows: 3 raw colors, each a distinct hex (5 + 3 + 2 uses) and 1 bound color (4); 2 raw radii (10 + 5); 1 raw
// size (1 use, under 1%); a bound family only. Expected counts are typed here, never built from `overviewOf`.
const raw = { kind: 'raw' }, bound = { kind: 'variable' };
const ov = overviewOf({
  coverage: { pages: 3 },
  usage: {
    paints: [{ paint: 'SOLID', color: '#111111', layers: 5, binding: raw }, { paint: 'SOLID', color: '#222222', layers: 3, binding: raw }, { paint: 'SOLID', color: '#33333380', layers: 2, binding: raw }, { paint: 'SOLID', color: '#444444', layers: 4, binding: bound }],
    spacing: [], radii: [{ value: 4, layers: 10, binding: raw }, { value: 8, layers: 5, binding: raw }],
    typography: { fontFamilies: [{ layers: 9, binding: bound }], fontStyles: [], fontWeights: [], fontSizes: [{ value: 12, layers: 1, binding: raw }], lineHeights: [] },
  },
} as unknown as FileFactsReport);
ok(ov.raw === 26 && ov.distinct === 6 && ov.pages === 3, '#5563 overview: raw uses, distinct values and pages', [ov.raw, ov.distinct, ov.pages]);
ok(JSON.stringify(ov.groups.map((g) => g.key)) === JSON.stringify(['colors', 'radius', 'size']), '#5563 overview: only the categories with a raw value, in the owner\'s order', ov.groups.map((g) => g.key));
const colors = ov.groups[0], radius = ov.groups[1], size = ov.groups[2];
ok(colors.distinct === 3 && colors.uses === 10 && colors.bound === 4, '#5563 overview: a category counts its distinct raw values, their uses and what is already bound', colors);
ok(colors.share === 38 && radius.share === 58 && size.share === 4, '#5563 overview: each share is a whole percent of all raw uses', [colors.share, radius.share, size.share]);
// Q5484.8's fixes: seven categories whose shares, each rounded by itself, add up to 99 (37, 15, 11, 9, 9, 9, 9). The point left
// over goes to the largest remainder, Spacing's. MUTATION: each share rounded by itself (`overviewOf`) → this arm, by name.
const seven = overviewOf({
  coverage: { pages: 1 },
  usage: { paints: [{ paint: 'SOLID', color: '#111111', layers: 24, binding: raw }], spacing: [{ value: 8, layers: 10, binding: raw }], radii: [{ value: 4, layers: 7, binding: raw }],
    typography: { fontFamilies: [{ value: 'Inter', layers: 6, binding: raw }], fontStyles: [], fontWeights: [{ value: 400, layers: 6, binding: raw }], fontSizes: [{ value: 12, layers: 6, binding: raw }], lineHeights: [{ value: 16, layers: 6, binding: raw }] } },
} as unknown as FileFactsReport).groups.map((g) => g.share);
ok(JSON.stringify(seven) === '[37,16,11,9,9,9,9]' && seven.reduce((a, b) => a + b, 0) === 100, '#5484 overview: the shares add up to 100, the points left over given to the largest remainders', seven);
ok(START_COPY.overviewRow(3, 10) === '3 values · 10 uses' && START_COPY.overviewRow(1, 1) === '1 value · 1 use', '#5563 overview: one value, two values, never "value(s)"', [START_COPY.overviewRow(3, 10), START_COPY.overviewRow(1, 1)]);
ok(shareText({ ...size, uses: 1, share: 0 }) === '<1%' && shareText(colors) === '38%', '#5563 overview: a share that rounds to nothing reads <1%', [shareText({ ...size, uses: 1, share: 0 }), shareText(colors)]);
// One value under several rows: the scan keys paint rows by property, role, paint and color, spacing rows by property and
// value. Hand-counted: #ffffff as a background (4), an icon (3) and a text fill (2), plus #000000 (1) is 2 colors, 10 uses;
// 8 as a gap (6) and as padding (2) plus 16 as padding (1) is 2 spacing values, 9 uses. The same hex with another alpha is its own color.
const multi = overviewOf({
  coverage: { pages: 1 },
  usage: {
    paints: [
      { property: 'fill', role: 'background', paint: 'SOLID', color: '#ffffff', layers: 4, binding: raw }, { property: 'fill', role: 'icon', paint: 'SOLID', color: '#ffffff', layers: 3, binding: raw },
      { property: 'fill', role: 'text', paint: 'SOLID', color: '#ffffff', layers: 2, binding: raw }, { property: 'stroke', role: 'icon', paint: 'SOLID', color: '#000000', layers: 1, binding: raw },
    ],
    spacing: [{ property: 'gap', value: 8, layers: 6, binding: raw }, { property: 'padding', value: 8, layers: 2, binding: raw }, { property: 'padding', value: 16, layers: 1, binding: raw }],
    radii: [], typography: { fontFamilies: [], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] },
  },
} as unknown as FileFactsReport);
ok(multi.groups[0].distinct === 2 && multi.groups[0].uses === 10 && multi.groups[1].distinct === 2 && multi.groups[1].uses === 9 && multi.distinct === 4,
  '#5563 overview: a value used under several roles or properties counts once, not once per row', multi.groups.map((g) => [g.key, g.distinct, g.uses]));
const alpha = overviewOf({ coverage: { pages: 1 }, usage: { paints: [{ paint: 'SOLID', color: '#ffffff', layers: 1, binding: raw }, { paint: 'SOLID', color: '#ffffff80', layers: 1, binding: raw }], spacing: [], radii: [], typography: { fontFamilies: [], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] } } } as unknown as FileFactsReport);
ok(alpha.groups[0].distinct === 2, '#5563 overview: the same hex at another alpha is a different color', alpha.groups[0]);
const none = overviewOf({ coverage: { pages: 1 }, usage: { paints: [{ layers: 4, binding: bound }], spacing: [], radii: [], typography: { fontFamilies: [], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] } } } as unknown as FileFactsReport);
ok(none.raw === 0 && none.groups.length === 0, '#5563 overview: a file with nothing raw has no categories', none);
const real = overviewOf(report);
ok(real.groups.every((g) => g.uses > 0 && g.distinct > 0) && real.raw === real.groups.reduce((n, g) => n + g.uses, 0), '#5563 overview: over a real scan, the categories sum to the raw total', real);

// ── the candidates for each pick (#5563 Track 1, part 2): hand-counted from the typed rows below ──
// Families: Inter 7 + 2 (a variable-bound row) = 9 layers and Lora 3 + 2 (a text style) = 5. Padding: 4 px 6 layers is compact; 8 px 3 and
// 20 px 2 are comfortable (5); 24 px 1 is spacious; a gap (9) and an `auto` padding are not padding values. Corners: 8 px 4 + 2 = 6 layers, 16 px 3,
// 6 px 1, and 0 px and 9999 px are outside 1 to 32 px; 8 px is scale 2, 16 px is 4 and held to 2, 6 px is 1.5. Main-action fills with the primary anchor at 260° and the
// accent at 30°: #2563eb (263°) 5 and #ea580c (41°) 2 and a gray 4 (neutral); white is skipped as ink, a green (149°) votes for none, a text fill and a stroke are not
// the main action.
const cr = (property: string, role: string, color: string, layers: number) => ({ property, role, paint: 'SOLID', color, layers, binding: raw });
const cand = candidatesOf({
  usage: {
    paints: [cr('fill', 'button-like', '#2563eb', 5), cr('fill', 'button-like', '#ea580c', 2), cr('fill', 'button-like', '#808080', 4), cr('fill', 'button-like', '#ffffff', 8),
      cr('fill', 'button-like', '#16a34a', 3), cr('fill', 'text', '#2563eb', 9), cr('stroke', 'button-like', '#2563eb', 6)],
    spacing: [{ property: 'padding', value: 4, layers: 6, binding: raw }, { property: 'padding', value: 8, layers: 3, binding: raw }, { property: 'padding', value: 20, layers: 2, binding: raw },
      { property: 'padding', value: 24, layers: 1, binding: raw }, { property: 'gap', value: 12, layers: 9, binding: raw }, { property: 'padding', value: 'auto', layers: 4, binding: raw }],
    radii: [{ value: 8, layers: 4, binding: raw }, { value: 8, layers: 2, binding: bound }, { value: 16, layers: 3, binding: raw }, { value: 6, layers: 1, binding: raw }, { value: 0, layers: 5, binding: raw }, { value: 9999, layers: 7, binding: raw }],
    typography: { fontFamilies: [{ value: 'Inter', layers: 7, binding: raw }, { value: 'Inter', layers: 2, binding: bound }, { value: 'Lora', layers: 3, binding: raw }], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] },
  },
  styles: { text: [{ fontFamily: 'Lora', layers: 2 }] },
} as unknown as FileFactsReport, { picks: { primary: { value: { l: 0.55, c: 0.2, h: 260 } }, accent: { value: { l: 0.65, c: 0.19, h: 30 } } } } as unknown as Parameters<typeof candidatesOf>[1]);
const flat = (cs: { label: string; layers: number }[]): string => cs.map((c) => `${c.label}:${c.layers}`).join('|');
ok(flat(cand.families) === 'Inter:9|Lora:5', '#5563 candidates: the file\'s families with the layers each holds', flat(cand.families));
ok(flat(cand.density) === 'Compact:6|Comfortable:5|Spacious:1', '#5563 candidates: padding layers under each density step, a gap and auto left out', flat(cand.density));
ok(flat(cand.radiusScale) === '8 px · scale 2:6|16 px · scale 2:3|6 px · scale 1.5:1', '#5563 candidates: each corner from 1 to 32 px with the scale it would give', flat(cand.radiusScale));
ok(flat(cand.actionPalette) === 'Primary:5|Neutral:4|Accent:2', '#5563 candidates: main-action fill layers in each palette\'s hue, ink and strays left out', flat(cand.actionPalette));
// A 0 padding is no density step (the seed's median skips it, `s.value > 0`): 50 layers of padding 0 and 1 layer of padding 12 leave one comfortable layer and no compact one.
const zero = candidatesOf({ usage: { paints: [], spacing: [{ property: 'padding', value: 0, layers: 50, binding: raw }, { property: 'padding', value: 12, layers: 1, binding: raw }], radii: [], typography: { fontFamilies: [], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] } }, styles: { text: [] } } as unknown as FileFactsReport,
  { picks: { primary: { value: null }, accent: { value: null } } } as unknown as Parameters<typeof candidatesOf>[1]);
ok(flat(zero.density) === 'Comfortable:1', '#5563 candidates: a padding of 0 is not a density step (50 zero layers do not read Compact)', flat(zero.density));
const empty = candidatesOf({ usage: { paints: [], spacing: [], radii: [], typography: { fontFamilies: [], fontStyles: [], fontWeights: [], fontSizes: [], lineHeights: [] } }, styles: { text: [] } } as unknown as FileFactsReport,
  { picks: { primary: { value: null }, accent: { value: null } } } as unknown as Parameters<typeof candidatesOf>[1]);
ok(Object.values(empty).every((c) => c.length === 0), '#5563 candidates: a file with none of them lists none', empty);
const realCand = candidatesOf(report, rv);
ok(realCand.families.map((c) => c.label).join() === 'Inter,Noto Sans JP', '#5563 candidates: over a real scan, the families match the file\'s', realCand.families);

// #6061: a scan with the right format that lacks a part, or holds a row in the wrong form, is refused before the screen
// draws it. MUTATION: the `PARTS` check dropped → the first arm, by name; the readings after it dropped → the second.
const without = structuredClone(report) as unknown as { coverage?: unknown; usage: { radii?: unknown; spacing: unknown[] } };
delete without.coverage; delete without.usage.radii;
const lacking = reviewOfReport(without);
ok('error' in lacking && lacking.error === 'it has no coverage or usage.radii', '#6061 an incomplete scan is refused, naming what it lacks', lacking);
const counts = reviewOfReport({ ...structuredClone(report), coverage: {} });
ok('error' in counts && counts.error === 'it has no coverage.layers or coverage.pages', '#6061 a coverage with no counts in it is refused by name', counts);
const odd = structuredClone(report) as unknown as { usage: { spacing: unknown[] } };
odd.usage.spacing.push(null);
const oddly = reviewOfReport(odd);
ok('error' in oddly && !/undefined|null|TypeError/.test(oddly.error), '#6061 a scan with a malformed row is refused in plain words', oddly);

console.log(`\n${executed - failed}/${executed} passed`);
if (executed !== 55) { console.error(`expected 55 arms, ran ${executed}`); process.exit(1); }
if (failed) process.exit(1);
