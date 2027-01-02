/**
 * Start's add mode ends in the file (#5345 step 3), with no DOM: a design.md or a scan, added to the file's own brand as
 * modes, with the fields a mode cannot hold named and a refusal shown in the engine's words.
 *
 *   npx tsx apps/studio/test-start-add.ts
 *
 * Arms (each fails by name under a mutation, listed in the PR):
 *   design.md  a pasted brief lands as `<brand>-light` and `<brand>-dark` beside the file's own modes, the file's own untouched
 *   scan       a scan's reviewed draft lands the same way
 *   dropped    each field the modes can't hold is named, one row each, in the words the owner's answer fixed
 *   refusal    the file's own brand, and a brand the engine refuses to build, come back in the engine's words and the file is unchanged
 *   the file   the store takes the result as an edit: the brand changes, the origin stays
 *
 * INDEPENDENT OF THE SUBJECT (docs/34). Expected mode names, the counts and the row text are typed here from the owner's
 * answers (Q5345.10-.12 A, 2026-12-20) and docs/47 §2.13 (`<brand>-<appearance>`); the file is a real example brand
 * and the incoming brands are a typed brief and a real scan of the engine's fixture.
 */
import type { BrandInput, FileFactsReport } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands, acceptAll } from '@prism3/engine';
import { factsPagesSnapshot, scanFileFacts, sourceFromSnapshot } from '@prism3/engine/harness';
import * as store from './src/state/store';
import { validateDesignMd } from './src/state/start-input';
import { addToFile, droppedLines } from './src/state/start-add';
import { setSurfaceBase } from './src/state/fills-input';
import { renameBrand } from './src/state/file-brands';
import { START_COPY, pressUse, reviewOfReport } from './src/state/start-review';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)?.slice(0, 500)}`}`);
};
const file = (): BrandInput => structuredClone((exampleBrands as Record<string, BrandInput>).prism3);
const BRIEF = '---\nid: lakeside\nname: Lakeside\nprimary: { l: 0.55, c: 0.15, h: 200 }\nneutral: { hue: 200, chroma: 0.01 }\nradiusScale: 1.5\n---\n';

console.log('\n1. design.md: a pasted brief is added as modes beside the file\'s own');
const parsed = validateDesignMd(BRIEF);
if (!('input' in parsed)) { console.error('  ✗ the brief imports'); process.exit(1); }
const before = file();
const d = addToFile(before, parsed.input);
if (!('added' in d)) { console.error(`  ✗ the add is taken (${JSON.stringify(d)})`); process.exit(1); }
const stored = (b: BrandInput, slug: string): string => (b.customModes ?? []).filter((c) => c.brand === slug).map((c) => c.name).join();
ok(stored(d.added.input, 'lakeside') === 'lakeside-light,lakeside-dark', 'design.md: the brand lands as lakeside-light and lakeside-dark', stored(d.added.input, 'lakeside'));
// The result counts what the brand menu counts: the high contrast made for the brand too. MUTATION: `r.generated` left out of `modes` → `#4472 modes`.
{
  const only = addToFile({ ...file(), modes: ['light', 'dark'] } as BrandInput, parsed.input);
  ok(d.added.modes.join() === 'Light,Dark,HC light,HC dark' && 'added' in only && only.added.modes.join() === 'Light,Dark',
    '#4472 modes: the result counts the high contrast made for the brand, and only where the file has it on', [d.added.modes, 'added' in only ? only.added.modes : only]);
}
ok(d.added.name === 'Lakeside', 'design.md: the screen names the brand by its name', d.added.name);
const cm = (d.added.input.customModes ?? []).map((m) => m.name);
ok(cm.includes('lakeside-light') && cm.includes('lakeside-dark'), 'design.md: both are custom modes in the file\'s brand', cm);
ok(JSON.stringify(d.added.input.primary) === JSON.stringify(before.primary) && d.added.input.id === 'prism3', 'design.md: the file\'s own brand is as it was (its primary, its id)');
ok(JSON.stringify(before) === JSON.stringify(file()), 'design.md: the file passed in is not mutated');
ok(d.added.updated.length === 0, 'design.md: a first add updates no mode');
const again = addToFile(d.added.input, parsed.input);
ok('added' in again && again.added.updated.length === 2 && stored(again.added.input, 'lakeside') === 'lakeside-light,lakeside-dark' && again.added.modes.length === 4, 'design.md: adding the same brand again updates its two modes in place, never four', 'added' in again ? again.added : again);

// #6781 (owner, Q-PG.3 A): a brand added again says which colors in the file it changed. The names are typed here.
// MUTATION: `recolored` left empty in `start-add.ts` → `#6781 one` and `#6781 several`.
{
  const two = validateDesignMd('---\nid: quay\nname: Quay\nprimary: { l: 0.55, c: 0.12, h: 30 }\nneutral: { hue: 30, chroma: 0.01 }\nbrandColors:\n  - { name: accent, oklch: { l: 0.6, c: 0.1, h: 100 } }\n---\n');
  if (!('input' in two)) { console.error(`  ✗ the two-color brief imports (${JSON.stringify(two)})`); process.exit(1); }
  const run = (f: BrandInput): { recolored: readonly string[]; input: BrandInput } => {
    const r = addToFile(f, two.input);
    if (!('added' in r)) { console.error(`  ✗ Quay is added (${JSON.stringify(r)})`); process.exit(1); }
    return r.added;
  };
  const byHand = (f: BrandInput, ...names: string[]): BrandInput => {
    const out = structuredClone(f);
    for (const n of names) { const c = out.brandColors!.find((b) => b.name === n); if (!c) { console.error(`  ✗ the file holds ${n}`); process.exit(1); } c.oklch.h += 40; }
    return out;
  };
  const first = run(file());
  ok(first.recolored.length === 0, '#6781 first: a brand added for the first time changes no color', first.recolored);
  ok(run(first.input).recolored.length === 0, '#6781 same: the same brand added again, nothing changed by hand, changes no color', run(first.input).recolored);
  const one = run(byHand(first.input, 'quay-primary'));
  ok(JSON.stringify(one.recolored) === '["quay-primary"]', '#6781 one: a color changed by hand is named', one.recolored);
  const several = run(byHand(first.input, 'quay-accent', 'quay-primary'));
  ok(JSON.stringify(several.recolored) === '["quay-primary","quay-accent"]', '#6781 several: each is named, in the file\'s order', several.recolored);
  ok(run(byHand(first.input, 'accent')).recolored.length === 0, '#6781 own: the file\'s own color, changed by hand, is left and not named');
  ok(START_COPY.recoloredLine('Quay', ['quay-primary']) === 'This color in the file changed to match Quay: quay-primary.'
    && START_COPY.recoloredLine('Quay', ['quay-primary', 'quay-accent']) === 'These colors in the file changed to match Quay: quay-primary, quay-accent.', '#6781 words: one color and several');
}

// #6876: what somebody set on a brand's modes stays when it is added again, its name included, and the screen names it. The rows are typed here.
// MUTATIONS: `kept` left empty in `start-add.ts` → `kept`; `theirs` alone in `withTypedName` → `name`.
{
  const lake = parsed.input, one = d.added.input as any;
  const edit = structuredClone(one);
  edit.overrides = { 'lakeside-dark': { 'text.primary': { palette: 'neutral', step: '050' } } };
  edit.modeAnchors = { 'lakeside-light': { primary: 700 } };
  delete edit.modePalettes['lakeside-light'].neutral;
  for (const m of ['lakeside-light', 'lakeside-dark']) { delete edit.modeLevers[m].radius; edit.modeLevers[m].density = 'compact'; }
  const r = addToFile(edit, lake);
  ok('added' in r && JSON.stringify(r.added.kept) === JSON.stringify(['Light · Palette swap: neutral, turned off', 'Light · Anchor: primary at 700', 'Dark · Role override: text.primary', 'Setting: density = compact', 'Setting: radius, turned off']) && r.added.notKept.length === 0,
    '#6876 kept: each setting changed by hand is named in words, one it turned off included', 'added' in r ? r.added.kept : r);
  const bare = { ...edit, customModes: edit.customModes.map(({ imported: _, ...c }: any) => c) }, unsure = addToFile(bare, lake);
  ok('added' in unsure && JSON.stringify(unsure.added.brought) === JSON.stringify(['Light · Palette swap: neutral → lakeside-neutral', 'Setting: radius = 1.5']) && d.added.brought.length === 0 && 'added' in r && r.added.brought.length === 0,
    '#6876 brought: with no record of the last add, a setting that was off comes back and is named', 'added' in unsure ? unsure.added.brought : unsure);
  const nameOf = (x: unknown): unknown => (x as { added?: { input: BrandInput } }).added?.input.customModes?.find((c) => c.brand === 'lakeside')?.brandName;
  const typed = (f: any, brandName: string | undefined): any => ({ ...f, customModes: f.customModes.map(({ brandName: _, ...c }: any) => (c.brand === 'lakeside' && brandName ? { ...c, brandName } : c)) });
  const hand = addToFile(typed(one, 'LAKEside'), lake), newName = { ...lake, name: 'Lakeside & Co' }, followed = addToFile(one, newName), then = addToFile((followed as any).added.input, { ...lake, name: 'Lakeside Inc' });
  ok(nameOf(hand) === 'LAKEside' && JSON.stringify((hand as any).added.kept) === '["Name: LAKEside"]' && nameOf(followed) === 'Lakeside & Co' && (followed as any).added.kept.length === 0 && nameOf(then) === 'Lakeside Inc',
    '#6876 name: a name typed in the file stays, and a name nobody changed follows the design.md', [nameOf(hand), (hand as any).added?.kept, nameOf(followed), nameOf(then)]);
  ok(d.added.kept.length === 0 && 'added' in again && again.added.kept.length === 0, '#6876 none: a first add, and a second with nothing changed, keep nothing and say nothing');
}

// #5976: Harbor's page is on a color of its own, `harbor-sand` in the file. Changing the page in Studio left that color with nothing
// naming it, and the next add took it for a stranger's. The page set by hand stays, and is named (#6876).
const harbor = structuredClone((exampleBrands as Record<string, BrandInput>).harbor!);
const pageOf = (b: BrandInput): string => JSON.stringify((b.surfaces as Record<string, { base?: unknown }>)['harbor-light']?.base);
const first = addToFile(file(), harbor);
if (!('added' in first)) { console.error(`  ✗ Harbor is added (${JSON.stringify(first)})`); process.exit(1); }
for (const page of ['white', '50']) {
  store.initSession(structuredClone(first.added.input), { kind: 'example', id: 'prism3' });
  store.rebuild();
  setSurfaceBase('harbor-light', page);
  const edited = structuredClone(store.brandState) as BrandInput, r = addToFile(edited, harbor);
  ok(!pageOf(edited).includes('harbor-sand') && 'added' in r && r.added.updated.length === 2 && pageOf(r.added.input) === pageOf(edited) && JSON.stringify(r.added.kept) === `["Light · Surface: base = ${page}"]`, `#5976 #6876 a brand is added again after its page is set to ${page} in Studio, and keeps that page`, 'added' in r ? [pageOf(r.added.input), r.added.kept] : r);
}
// #6876: a renamed brand's record follows the rename, its colors' names included, so a new version under the new id lands. MUTATION: the
// `customModes[].imported` row left out of `PALETTE_REFS` → here.
{
  store.initSession(structuredClone(first.added.input), { kind: 'example', id: 'prism3' });
  store.rebuild();
  const line = renameBrand('harbor', 'Port', 'Prism3').line, v2 = { ...structuredClone(harbor), id: 'port', name: 'Port', surfaces: { light: { base: { palette: 'sand', step: 50 } } } } as BrandInput;
  const r = addToFile(structuredClone(store.brandState) as BrandInput, v2), base = 'added' in r && (r.added.input.surfaces as any)['port-light'].base;
  ok(line === null && 'added' in r && JSON.stringify(base) === '{"palette":"port-sand","step":50}' && !r.added.kept.some((k) => /Surface|Palette/.test(k)), '#6876 rename: a renamed brand added again takes its new page, and no color reads as changed by hand', 'added' in r ? [base, r.added.kept] : [line, r]);
}
const { brandColors: _c, surfaces: _s, ...noPage } = harbor;
const mid = addToFile(first.added.input, noPage as BrandInput), back = 'added' in mid ? addToFile(mid.added.input, harbor) : mid;
ok('added' in back && pageOf(back.added.input) === '{"palette":"harbor-sand","step":25}', '#5976 a brand is added again after a version of it with no page', back);
const bare = addToFile(file(), noPage as BrandInput);
const hand = 'added' in bare ? addToFile({ ...bare.added.input, brandColors: [...(bare.added.input.brandColors ?? []), { name: 'harbor-sand', oklch: { l: 0.6, c: 0.1, h: 20 } }] }, harbor) : bare;
ok('refused' in hand && hand.refused.startsWith("the file already has a color named 'harbor-sand'"), '#5976 a color made by hand under that name is refused, not taken over', hand);

console.log('\n2. scan: a scan\'s reviewed draft is added the same way');
const report = JSON.parse(JSON.stringify(await scanFileFacts(sourceFromSnapshot(factsPagesSnapshot())))) as FileFactsReport;
const rv = reviewOfReport(report, 'Checkout Redesign');
if ('error' in rv) { console.error(`  ✗ the scan is reviewed (${rv.error})`); process.exit(1); }
const used = pressUse(acceptAll(rv.review));
if (used.act !== 'use') { console.error(`  ✗ the draft is used (${used.act})`); process.exit(1); }
const s = addToFile(file(), used.input);
ok('added' in s && stored(s.added.input, 'checkout-redesign') === 'checkout-redesign-light,checkout-redesign-dark', 'scan: the draft lands as checkout-redesign-light and -dark', 'added' in s ? s.added.modes : s);
const had = (file().customModes ?? []).map((m) => m.name);
ok('added' in s && had.length > 0 && JSON.stringify((s.added.input.customModes ?? []).map((m) => m.name).slice(0, had.length)) === JSON.stringify(had) && (s.added.input.customModes ?? []).length === had.length + 2 && s.added.input.id === 'prism3', 'scan: two modes join the file\'s existing ones, which keep their place', 'added' in s ? s.added.input.customModes : s);

console.log('\n3. dropped: each field the modes can\'t hold is named, with what the file kept');
const rows = droppedLines(d.added);
ok(rows.length === 0, 'dropped: a brief with nothing a brand can\'t hold has no list', rows);
// Only what the design.md set is listed. Prism3's file sets `outlineInteraction`, and the brief says nothing of it; then it does.
// MUTATION: the `unset` filter (`droppedSet`) taken out of `start-add.ts` → `#4472 set`.
{
  const says = addToFile(file(), { ...parsed.input, outlineInteraction: 'overlay-neutral' } as BrandInput);
  ok(!rows.some((r) => r.startsWith('outlineInteraction')) && 'added' in says && droppedLines(says.added).includes("outlineInteraction · the file's value"),
    '#4472 set: a setting the design.md leaves out is not listed as kept, and one it sets is, at its default too', [rows, 'added' in says ? droppedLines(says.added) : says]);
}
// Its name is on its modes, so it isn't lost. MUTATION: the `name` filter taken out of `start-add.ts` → here.
ok(!rows.some((r) => r.startsWith('name')) && d.added.name === 'Lakeside', '#4472 name: the brand\'s name came with it, so it is not listed', rows);
// A brand whose grays have no hue: its shadow has none to follow, which a mode can't say (#4472).
const grayBrief = validateDesignMd(BRIEF.replace('chroma: 0.01', 'chroma: 0'));
const grayAdd = 'input' in grayBrief ? addToFile(file(), grayBrief.input) : grayBrief;
const grayRows = 'added' in grayAdd ? droppedLines(grayAdd.added) : [];
ok(grayRows.some((r) => r.startsWith('shadow.tint · the file\'s tint')), 'dropped: the engine\'s own words for what was kept are shown, not shortened', grayRows);
ok(START_COPY.droppedRow('x', 'the file\'s default') === 'x · the file\'s default', 'dropped: a field with no file value reads "the file\'s default"');
ok(START_COPY.droppedTitle === "A brand’s modes can’t hold these, so the file kept its own:", 'dropped: the section\'s title');
ok(!rows.some((r) => /not added|high-contrast/i.test(r)), 'dropped: only dropped fields are named; notAdded is not shown (Q5345.12 A)', rows);
ok(START_COPY.addedLine('Lakeside', d.added.modes) === 'Added Lakeside to this file as 4 modes: Light, Dark, HC light, HC dark.', 'the result line, four modes');
ok(START_COPY.addedLine('Lakeside', ['Light']) === 'Added Lakeside to this file as 1 mode: Light.', 'the result line, one mode, never "mode(s)"');

console.log('\n4. refusal: the engine\'s own words, and the file as it was');
const keep = file();
const own = addToFile(keep, file());
ok(JSON.stringify(keep) === JSON.stringify(file()), 'refusal: the file is as it was after a refusal');
ok('refused' in own && own.refused === "'prism3' is the file's own brand, so it can't be added to it as a second brand.", 'refusal: the file\'s own brand is refused in the engine\'s words', own);
ok(JSON.stringify(START_COPY.addRefused('why')) === '{"text":"This brand couldn’t be added.","why":"why"}', 'refusal: a plain line, with the reason behind Details');
const bad = { ...parsed.input, radiusScale: -5 } as BrandInput;
const nb = addToFile(file(), bad);
ok('refused' in nb && nb.refused.length > 0, 'refusal: a brand the engine will not build is refused, in words', nb);
const thrown = addToFile(file(), parsed.input, () => { throw new Error('the engine said no'); });
ok('refused' in thrown && thrown.refused === 'the engine said no', 'refusal: a throw comes back verbatim', thrown);

console.log('\n5. the file: the store takes the result as an edit');
store.initSession(file(), { kind: 'example', id: 'prism3' });
store.rebuild();
const originBefore = JSON.stringify(store.provenance.origin);
store.putInput(d.added.input);
ok((store.brandState.customModes ?? []).some((m) => m.name === 'lakeside-light'), 'the file: the working brand now holds the new modes');
ok(store.lastError === null, 'the file: the engine builds it, no refusal', store.lastError);
ok(JSON.stringify(store.provenance.origin) === originBefore, 'the file: the origin stays (an edit, not a new project)');
store.initSession(file(), { kind: 'example', id: 'prism3' });
store.rebuild();
ok(!(store.brandState.customModes ?? []).some((m) => m.name === 'lakeside-light'), 'the file: a refused add put nothing in (the store is untouched until put)');

if (failed) { console.error(`\n❌ ${failed} of ${executed} failed`); process.exit(1); }
console.log(`\n✅ ALL PASS — ${executed} assertions executed`);
