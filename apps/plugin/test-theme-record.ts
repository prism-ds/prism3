/**
 * #5198 slice 2 — THE VALUE RECORD Apply Theme stamps, and what it says Theme would change (`src/theme-record.ts`).
 *
 * The owner's decisions (2026-12-10): old is what the record says Prism3 last wrote (Q5198.4 A); a row shows the first
 * mode that changed and names the other changed modes (Q5198.1); a value the new emission adds is Added (Q5198.3 A); a
 * file with no record yet shows no chevron, so it has no detail (Q5198.5 A).
 *
 * Expectations are typed by hand from the fixtures below (docs/34): a tiny two-collection plan pair whose every changed
 * value is known, then the committed brands run through the real Apply Theme on the file shim, where only properties
 * are asserted (the record reads back, the brand A → B detail is non-empty, A → A is empty), never values copied from
 * the code under test.
 *
 * Mutations, each failing by name:
 *   · `detailOf` showing the first mode rather than the first changed one → `detail/first changed mode`;
 *   · `others` keeping the shown mode → `detail/other modes`;
 *   · an added variable skipped → `detail/added`;
 *   · `readRecord` not checking the print → `read/another print`;
 *   · `clearRecord` dropped from Apply Theme's start → `apply/interrupted`;
 *   · `stampRecord` dropped from Apply Theme's end → `apply/stamped`.
 */
import type { BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans, type ThemePace } from './src/apply-theme';
import { EMISSION_KEY, emissionOf } from './src/theme-emission';
import { NS } from './src/persist-figma';
import { detailOf, hexOf, readRecord, recordOf, recordParts, RECORD_KEY, RECORD_PART, stampRecord, type ThemeRecord } from './src/theme-record';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};

console.log('\nhex — a color as the swatch draws it');
ok(hexOf({ r: 1, g: 0, b: 0.5, a: 1 }) === '#ff0080', `hex/opaque: no alpha pair (${hexOf({ r: 1, g: 0, b: 0.5, a: 1 })})`);
ok(hexOf({ r: 0, g: 0, b: 0, a: 0.5 }) === '#00000080', `hex/alpha: a fourth pair (${hexOf({ r: 0, g: 0, b: 0, a: 0.5 })})`);

// A hand-built pair: `color` in three modes, `space` in one, one text style. Brand "was" → brand "now":
//   fill/rest   light #000000 → #000000, dark #111111 → #222222, hc #333333 → #444444  (changed in dark and hc)
//   fill/hover  every mode the same                                                     (unchanged, not listed)
//   fill/new    only in now                                                              (added)
//   space/4     4 → 6                                                                    (changed, one mode)
//   label/md    text style moved; label/sm the same; label/lg only in now               (changed, added)
const C = (h: string) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255, a: 1 });
const plansOf = (o: { rest: [string, string, string]; hover: string; newVar: boolean; space: number; md: number; lg: boolean }) => ({
  colorPlan: { palette: [], color: { modes: ['light', 'dark', 'hc'], aliases: [], create: [
    { name: 'p/color/fill/rest', valuesByMode: o.rest.map(C) },
    { name: 'p/color/fill/hover', valuesByMode: [C(o.hover), C(o.hover), C(o.hover)] },
    ...(o.newVar ? [{ name: 'p/color/fill/new', valuesByMode: [C('#abcdef'), C('#abcdef'), C('#abcdef')] }] : []),
  ] } },
  floatPlan: [{ name: 'space', modes: ['Default'], aliases: [], create: [{ name: 'p/space/4', valuesByMode: [o.space] }] }],
  fontPlan: [], motionPlan: [], gridPlan: [], animationPlan: { styles: [], guideOnly: [] },
  stylesPlan: { effects: [], paints: [] },
  textPlan: [{ name: 'label/sm', description: 'one', size: 12 }, { name: 'label/md', description: 'two', size: o.md }, ...(o.lg ? [{ name: 'label/lg', size: 18 }] : [])],
}) as unknown as Parameters<typeof recordOf>[0];
const WAS = recordOf(plansOf({ rest: ['#000000', '#111111', '#333333'], hover: '#555555', newVar: false, space: 4, md: 14, lg: false }));
const NOW = recordOf(plansOf({ rest: ['#000000', '#222222', '#444444'], hover: '#555555', newVar: true, space: 6, md: 15, lg: true }));
const d = detailOf(WAS, NOW);
const col = d.collections.find((c) => c.name === 'color');
const rest = col?.rows.find((r) => r.name === 'p/color/fill/rest');
console.log('\ndetail — what Theme would change');
ok(d.collections.map((c) => c.name).join() === 'color,space', `detail/collections: only the collections with a change, in the plan's order (${d.collections.map((c) => c.name)})`);
ok(rest?.status === 'changed' && rest.mode === 'dark' && rest.from === '#111111' && rest.to === '#222222',
  `detail/first changed mode: the pair is dark's, the first mode that changed, light being the same (${JSON.stringify(rest)})`);
ok(JSON.stringify(rest?.others) === '["hc"]', `detail/other modes: the other changed mode is named, and only it (${JSON.stringify(rest?.others)})`);
ok(!col?.rows.some((r) => r.name === 'p/color/fill/hover'), 'detail/unchanged: a variable the same in every mode is not listed');
const added = col?.rows.find((r) => r.name === 'p/color/fill/new');
ok(added?.status === 'added' && added.from === null && added.to === '#abcdef', `detail/added: a variable only the new emission writes is Added, with its new value alone (${JSON.stringify(added)})`);
ok(col?.total === 3, `detail/total: the collection's count is the variables it holds now (${col?.total})`);
const sp = d.collections.find((c) => c.name === 'space')?.rows[0];
ok(sp?.kind === 'n' && sp.from === '4' && sp.to === '6' && sp.others.length === 0, `detail/number: 4 → 6, its one mode (${JSON.stringify(sp)})`);
const text = d.styles.find((s) => s.kind === 'text');
ok(JSON.stringify(text?.rows) === '[{"name":"label/md","status":"changed"},{"name":"label/lg","status":"added"}]' && text?.total === 3,
  `detail/styles: label/md Changed, label/lg Added, label/sm left out; 3 text styles now (${JSON.stringify(text)})`);
const same = detailOf(NOW, NOW);
ok(same.collections.length === 0 && same.styles.length === 0, 'detail/none: a record against itself lists nothing');
const descOnly = recordOf(plansOf({ rest: ['#000000', '#222222', '#444444'], hover: '#555555', newVar: true, space: 6, md: 15, lg: true }));
(descOnly as unknown as { s: { text: Record<string, string> } }).s.text = { ...NOW.s.text };
ok(detailOf(NOW, descOnly).styles.length === 0, 'detail/description: a style whose description alone moved is not Changed');

console.log('\nread — the record as stored');
const shim = new FileShim();
const root = shim.root as unknown as { getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
ok(readRecord(root) === null, 'read/none: a file with no record reads as none');
root.setSharedPluginData(NS, EMISSION_KEY, 'print-1');
stampRecord(root, NOW, 'print-1');
ok(JSON.stringify(readRecord(root)) === JSON.stringify(NOW), 'read/whole: a stamped record reads back as stamped');
root.setSharedPluginData(NS, EMISSION_KEY, 'print-2');
ok(readRecord(root) === null, 'read/another print: a record taken with another print than the file\'s reads as none');

console.log('\napply — Apply Theme stamps the record with the print, on the file shim');
const brands = exampleBrands as Record<string, BrandInput>;
// Brand B is brand A with another primary hue, so the two write the same variables under one root and differ in value.
const A = brands.harbor, B = { ...brands.harbor, primary: { ...(brands.harbor as unknown as { primary: object }).primary, h: 30 } } as unknown as BrandInput;
const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const b of [A, B]) for (const r of themePlans(b).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];
const froot = file.root as unknown as typeof root;
const a = await runApplyTheme(A, file as never);
const recA = readRecord(froot);
ok(a.guarded.ok === true && !!recA && JSON.stringify(recA) === JSON.stringify(recordOf(themePlans(A))), 'apply/stamped: a whole Apply Theme leaves the record of brand A\'s plans');
const parts = recordParts(recordOf(themePlans(A)));
ok(parts.length >= 2 && parts.every((p) => p.length <= RECORD_PART), `apply/parts: the record is stored in parts of at most ${RECORD_PART} characters (${parts.map((p) => p.length)})`);
const ab = detailOf(recA as ThemeRecord, recordOf(themePlans(B)));
ok(ab.collections.some((c) => c.name === 'color' && c.rows.length > 0 && c.rows.every((r) => r.status === 'changed' && r.kind === 'c' && r.from !== r.to)),
  `apply/detail: brand A → brand B (the hue moved) lists its colors Changed, each with an old and a new swatch that differ (${ab.collections.map((c) => `${c.name} ${c.rows.length}`)})`);
ok(detailOf(recA as ThemeRecord, recordOf(themePlans(A))).collections.length === 0, 'apply/same brand: brand A → brand A lists nothing');
// Q5198.4 A: old is what the record says Prism3 wrote, never the file's value now. A color variable edited by hand after the
// apply still reads, as its old value, brand A's (`hexOf` of A's own plan row), not the edit.
{
  const rowA = themePlans(A).colorPlan.color.create.find((r) => ab.collections.find((c) => c.name === 'color')?.rows.some((x) => x.name === r.name))!;
  const v = (file as unknown as { vars: { name: string; valuesByMode: Record<string, unknown> }[] }).vars.find((x) => x.name === rowA.name)!;
  for (const k of Object.keys(v.valuesByMode)) v.valuesByMode[k] = { r: 1, g: 0, b: 1, a: 1 };
  const row = detailOf(readRecord(froot) as ThemeRecord, recordOf(themePlans(B))).collections.find((c) => c.name === 'color')?.rows.find((x) => x.name === rowA.name);
  const want = hexOf(rowA.valuesByMode[themePlans(A).colorPlan.color.modes.indexOf(row?.mode ?? '')] as { r: number; g: number; b: number; a: number });
  ok(!!row && row.from === want && row.from !== '#ff00ff', `apply/old from the record: a variable hand-edited to #ff00ff still shows brand A's ${want} as its old value (${JSON.stringify(row)})`);
}
const stop: ThemePace = { check: () => {}, stage: async (_s, done) => { if (done === 2) throw new Error('the plugin was closed'); }, tick: async () => {} };
try { await runApplyTheme(B, file as never, undefined, stop); } catch { /* stopped on purpose */ }
ok(readRecord(froot) === null && froot.getSharedPluginData(NS, RECORD_KEY) === '', 'apply/interrupted: an apply that stops part-way leaves no record, so the drawer draws no chevron');
await runApplyTheme(B, file as never);
ok(JSON.stringify(readRecord(froot)) === JSON.stringify(recordOf(themePlans(B))) && froot.getSharedPluginData(NS, EMISSION_KEY) === emissionOf(themePlans(B)), 'apply/rerun: a whole apply of brand B stamps its record with its print');

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
