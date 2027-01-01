/**
 * Brand › Modes' "Brands in this file" (#4472, owner decision Q-AM1 A, 2026-12-23), in Node, against the real store and
 * the real engine.
 *
 *   npx tsx apps/studio/test-file-brands.ts
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). Names, colors and lines are typed here. "Same as Light", "same as the generated
 * dark" and "the engine takes it" are the engine's own resolution of a brand this file writes by hand, never the module's.
 *
 * Mutations, each failing by name:
 *   - `takeOut` leaving the brand's colors → `#4472 remove: Brand B goes whole`
 *   - the PALETTE_REFS loop dropped from `addBrandCopy` → `#4472 copy: its picks name its own colors`
 *   - `storeDark` dropped from `addBrandCopy` → `#4472 copy: its Dark is stored`
 *   - `stillOffered` ignoring `after` → `#4472 undo: offered right after the removal`
 *   - `modeRenamed` dropped from `renameBrand` → `#5828 follow: a renamed brand`; the entries not put back by Undo remove
 *     → `#5828 follow: Undo remove`
 *   - the `main` name dropped from `isFree` → `#4472 name: the main brand's shown name is taken`
 */
import { brandTheme, resolveAllModes, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as FB from './src/state/file-brands';
import { modeGroups } from './src/state/mode-label';
import { setGradientsOn, setSurfaceBase } from './src/state/fills-input';
import { setModeOff, setModeOn, setName, shownName, takeIdFromName } from './src/state/brand-input';
import { BLANK_BRAND } from './src/state/start-input';
import { addToFile } from './src/state/start-add';
import { stillOffered } from './src/state/undo-load';
import { createSaver } from './src/saving';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const J = (x: unknown): string => JSON.stringify(x);
const ex = exampleBrands as Record<string, BrandInput>;
const load = (b: BrandInput): void => store.initSession(structuredClone(b), { kind: 'example', id: 'prism3' });
/** Prism3 with Brand B taken out by hand. */
const alone = (): BrandInput => {
  const b = structuredClone(ex.prism3) as BrandInput & Record<string, any>;
  delete b.customModes; delete b.modePalettes; delete b.modeLevers;
  for (const k of ['overrides', 'surfaces']) if (b[k]) for (const m of ['brand-b-light', 'brand-b-dark']) delete b[k][m];
  b.brandColors = b.brandColors!.filter((c: { name: string }) => !c.name.startsWith('brand-b-'));
  return b;
};
const colors = (b: BrandInput, mode: string): string =>
  J(Object.entries(resolveAllModes(brandTheme(structuredClone(b))).find((m) => m.mode === mode)?.roles ?? {}).map(([k, r]) => [k, (r as { hex: string }).hex]));
const names = (): string[] => (store.brandState.brandColors ?? []).map((c) => c.name);

console.log('\n1. Add a brand: a copy of the main brand\'s Light');
{
  load(alone());
  const own = names();
  ok(J(FB.addedBrands()) === '[]', '#4472 list: a file with one brand has no added brand');
  // Light holds a pick by palette name, so the copy has something to re-point.
  const step = store.theme.palettes.find((p) => p.palette === 'primary')!.steps[7]!.key;
  store.brandState.overrides = { ...(store.brandState.overrides ?? {}), light: { ...(store.brandState.overrides?.light ?? {}), 'text.link.rest': { palette: 'primary', step } } } as never;
  store.brandState.surfaces = { ...(store.brandState.surfaces ?? {}), dark: { base: 800 } } as never;
  store.rebuild();
  const slug = FB.addBrandCopy('Prism3');
  store.rebuild();
  ok(slug === 'brand-2' && J(FB.addedBrands()) === '["brand-2"]' && store.lastError === null, `#4472 copy: added as brand-2, and the engine takes it (${slug}, ${store.lastError})`);
  ok(J(names()) === J([...own, 'brand-2-primary', ...own.map((n) => `brand-2-${n}`)]), `#4472 copy: it has its own copy of each of the main brand's colors (${names()})`);
  ok(colors(store.brandState, 'brand-2-light') === colors(store.brandState, 'light'), '#4472 copy: its Light shows the main brand\'s Light, role for role');
  const pick = (store.brandState.overrides as Record<string, Record<string, { palette: string }>>)['brand-2-light']!['text.link.rest']!.palette;
  ok(pick === 'brand-2-primary' && (store.brandState.overrides as Record<string, Record<string, { palette: string }>>).light!['text.link.rest']!.palette === 'primary',
    `#4472 copy: its picks name its own colors, and Light's stay Light's (${pick})`);
  // The dark: stored, so it can be edited, and the very one the engine generates for a brand with only a light.
  const lightOnly = structuredClone(store.brandState) as BrandInput & Record<string, any>;
  lightOnly.customModes = lightOnly.customModes!.filter((c: { base: string }) => c.base === 'light');
  for (const k of ['modePalettes', 'modeLevers', 'surfaces']) delete lightOnly[k]?.['brand-2-dark'];
  const stored = store.theme.customModes?.find((c) => c.name === 'brand-2-dark');
  ok(!!stored && !stored.generated, '#4472 copy: its Dark is stored, so it can be edited, as Brand B\'s can');
  ok(colors(store.brandState, 'brand-2-dark') === colors(lightOnly, 'brand-2-dark') && colors(lightOnly, 'brand-2-dark') !== '[]',
    '#4472 copy: its Dark is the one the engine generates, on Dark\'s default page');
  ok(colors(store.brandState, 'brand-2-dark') !== colors(store.brandState, 'dark'), '#4472 copy: the main brand\'s own Dark settings don\'t come with it');
  // Its own colors: recoloring either never reaches the other.
  const mainWas = colors(store.brandState, 'light'), copyWas = colors(store.brandState, 'brand-2-light');
  store.brandState.brandColors!.find((c) => c.name === 'brand-2-primary')!.oklch = { l: 0.5, c: 0.2, h: 20 };
  store.rebuild();
  const copyNow = colors(store.brandState, 'brand-2-light');
  ok(colors(store.brandState, 'light') === mainWas && copyNow !== copyWas, '#4472 copy: recoloring it leaves the main brand as it was');
  store.brandState.primary = { l: 0.5, c: 0.15, h: 150 };
  store.rebuild();
  ok(colors(store.brandState, 'light') !== mainWas && colors(store.brandState, 'brand-2-light') === copyNow, '#4472 copy: recoloring the main brand leaves the copy as it was');
  ok(FB.addBrandCopy('Prism3') === 'brand-3' && !names().some((n) => n.startsWith('brand-3-brand-2-')), `#4472 copy: a second copy takes the main brand's colors, never the first copy's (${names().filter((n) => n.startsWith('brand-3-'))})`);
}
{
  load(alone());
  const was = J(store.brandState);
  const slug = FB.addBrandCopy('Prism3')!;
  ok(FB.removeBrand(slug) === null && J(store.brandState) === was, '#4472 add, then remove: the brand is byte for byte what it was');
  setModeOff('dark');
  FB.addBrandCopy('Prism3');
  ok(J(store.brandState.customModes) === '[{"name":"brand-2-light","base":"light","brand":"brand-2"}]', `#4472 Dark off: a new brand gets no Dark (${J(store.brandState.customModes)})`);
  setModeOn('dark');
  store.rebuild();
  ok(J(store.brandState.customModes) === '[{"name":"brand-2-light","base":"light","brand":"brand-2"},{"name":"brand-2-dark","base":"dark","brand":"brand-2"}]' && store.lastError === null,
    `#4472 Dark on: the brand gets its own Dark, to edit (${J(store.brandState.customModes)}, ${store.lastError})`);
}

console.log('\n2. Remove a brand, whole');
{
  load(ex.prism3);
  ok(J(FB.addedBrands()) === '["brand-b"]', `#4472 list: Brand B's two modes are one row (${FB.addedBrands()})`);
  const lines = FB.brandRemovalLines('brand-b');
  ok(lines.length === 2 && /^Light and Dark, with \d+ settings$/.test(lines[0]!) && lines[1] === 'Colors: brand-b-primary, brand-b-accent', `#4472 question: it names what goes (${J(lines)})`);
  ok(FB.removeBrand('brand-b') === null && J(store.brandState) === J(alone()), '#4472 remove: Brand B goes whole, colors and settings with it, and nothing else moves');
  ok(!J(store.brandState).includes('brand-b'), '#4472 remove: nothing in the brand still names it');
}
{
  // The main brand uses one of Brand B's colors: that color stays, and the question says so.
  load(ex.prism3);
  store.brandState.linkPalette = 'brand-b-accent';
  store.rebuild();
  ok(store.lastError === null, 'premise: the main brand\'s links can use brand-b-accent');
  const lines = FB.brandRemovalLines('brand-b');
  ok(lines[1] === 'Color: brand-b-primary' && lines[2] === 'brand-b-accent stays, because something else uses it.', `#4472 question: a color something else uses is said to stay (${J(lines)})`);
  ok(FB.removeBrand('brand-b') === null && names().includes('brand-b-accent') && !names().includes('brand-b-primary') && store.brandState.linkPalette === 'brand-b-accent',
    `#4472 remove: a color the main brand uses stays, and its link keeps it (${names()})`);
}
{
  // An older custom mode is a brand of its own: one row, renamed and removed like the rest.
  load({ ...alone(), customModes: [{ name: 'custom-1', base: 'light' }, { name: 'night', base: 'dark' }] } as BrandInput);
  ok(J(FB.addedBrands()) === '["custom-1","night"]', `#4472 older custom modes: one row each (${FB.addedBrands()})`);
  const r = FB.renameBrand('custom-1', 'Summer Sale', 'Prism3');
  ok(r.slug === 'summer-sale' && J(store.brandState.customModes) === '[{"name":"summer-sale","base":"light"},{"name":"night","base":"dark"}]', `#4472 older custom modes: renamed in place (${J(store.brandState.customModes)})`);
  ok(FB.removeBrand('night') === null && J(FB.addedBrands()) === '["summer-sale"]', '#4472 older custom modes: removed on their own');
}

console.log('\n3. Undo remove');
{
  load(ex.prism3);
  store.brandState.radiusScale = 1.5;   // an unsaved edit, which Remove keeps and Undo keeps
  store.rebuild();
  const before = J(store.brandState), prov = store.provenance;
  store.setCurrentMode('brand-b-dark');
  const u = store.editWithUndo('Brand B', () => FB.removeBrand('brand-b'));
  ok(!!u && store.brandState.radiusScale === 1.5 && store.lastError === null, '#4472 remove: other unsaved edits stay');
  ok(stillOffered(u, store.brandState, store.provenance), '#4472 undo: offered right after the removal');
  store.restoreInput(u!.input, u!.provenance, u!.lastGood, true);
  ok(J(store.brandState) === before && J(store.provenance) === J(prov), '#4472 undo: Brand B is back, with its settings and the other unsaved edits');
  const u2 = store.editWithUndo('Brand B', () => FB.removeBrand('brand-b'));
  store.brandState.radiusScale = 0.5;
  store.rebuild();
  ok(!stillOffered(u2, store.brandState, store.provenance), '#4472 undo: the next edit ends the offer');
  ok(store.editWithUndo('x', () => 'refused') === null, '#4472 undo: a refused removal offers none');
}

console.log('\n3b. Undo remove after a reload');
{
  // A Map stands in for the browser's storage; what comes back is measured by `stillOffered`, as the entry measures it.
  const m = new Map<string, string>();
  const store2 = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } };
  load(ex.prism3);
  const was = J(store.brandState);
  const u = store.editWithUndo('Brand B', () => FB.removeBrand('brand-b'))!;
  const saver = createSaver(store2, () => {});
  saver.keepUndo({ ...u, after: u.after!, by: 'remove' });
  const r = createSaver(store2, () => {}).takeUndo();
  ok(!!r && r.name === 'Brand B' && J(r.input) === was && stillOffered({ ...r, provenance: store.provenance }, store.brandState, store.provenance),
    '#4472 reload: the removed brand is kept, and still offered');
  ok(r?.by === 'remove' && J(r.provenance) === J(store.provenance), '#4472 reload: it keeps the origin and baseline it is measured against');
  store.brandState.radiusScale = 0.5;
  ok(!stillOffered({ ...r!, provenance: store.provenance }, store.brandState, store.provenance), '#4472 reload: not offered over a brand edited since');
  saver.keepUndo(null);
  ok(m.size === 0, '#4472 reload: an ended offer leaves nothing stored');
  m.set('prism3:undoRemove', '{"name":"x","input":"{"}');
  ok(createSaver(store2, () => {}).takeUndo() === null, '#4472 reload: a damaged copy is no offer');
}

console.log('\n4. Names');
{
  // #6041 gives an unnamed main brand its id from its name. MUTATION: `takeIdFromName` without the added brands' check →
  // this arm, by name: the engine refuses the file.
  for (const [name, id] of [['Summer', 'untitled'], ['Autumn', 'autumn']] as const) {
    load(BLANK_BRAND());
    FB.renameBrand(FB.addBrandCopy(shownName())!, 'Summer', shownName());
    setName(name); takeIdFromName(); store.rebuild();
    ok(store.lastError === null && store.brandState.id === id && shownName() === name, `#4472 name: an unnamed main brand called ${name}, beside an added Summer, keeps a file the engine takes (id ${store.brandState.id}, ${store.lastError})`);
  }
  load(ex.prism3);
  const added = addToFile(store.brandState, structuredClone(ex.harbor) as BrandInput);
  if ('refused' in added) throw new Error(added.refused);
  store.putInput(added.added.input);
  const bytes = J(store.brandState);
  const no = (typed: string, want: string, why: string, main = 'Prism3'): void => {
    const r = FB.renameBrand('brand-b', typed, main);
    ok(r.slug === 'brand-b' && r.line === want && J(store.brandState) === bytes, `#4472 name: ${why} (${J(r)})`);
  };
  const taken = (t: string): string => `“${t}” is already used in this file, so this brand is still Brand B.`;
  no('Harbor', taken('Harbor'), 'another brand\'s name is taken, whatever its capitals');
  no('Prism3', taken('Prism3'), 'the main brand\'s own name is taken');
  no('Acme', taken('Acme'), 'the main brand\'s shown name is taken', 'Acme');
  no('Dark', taken('Dark'), 'a mode\'s name is taken');
  no('Harbor HC Light', taken('Harbor HC Light'), 'a name another brand\'s high contrast takes is taken (Q-HC2)');
  no('1st Line', 'Start the name with a letter, A to Z.', 'a name that starts with a digit is refused, and says so');
  no('   ', 'Use at least one letter or number, A to Z or 0 to 9.', 'an empty name is refused');
  no('日本', 'Use at least one letter or number, A to Z or 0 to 9.', 'a name with no letter or digit to code with is refused');
  // Q-AM2 A: the same name in Figma and code, typed another way, is kept to show and changes nothing else.
  const kept = (): string => J((store.brandState.customModes ?? []).map((c) => (c as { brandName?: string }).brandName ?? null));
  ok(FB.renameBrand('brand-b', 'BRAND b', 'Prism3').line === null && kept() === '["BRAND b","BRAND b",null,null]' && FB.brandNameOf('brand-b') === 'BRAND b'
    && J(store.brandState).replaceAll(',"brandName":"BRAND b"', '') === bytes, `#4472 Q-AM2 name: the same name in other capitals is kept as typed, and nothing else changes (${kept()})`);
  ok(FB.renameBrand('brand-b', 'Brand B', 'Prism3').line === null && J(store.brandState) === bytes, '#4472 Q-AM2 name: typed as the slug reads, nothing is kept');
  const roles = colors(store.brandState, 'brand-b-dark');
  const r = FB.renameBrand('brand-b', 'Summer Sale & Co', 'Prism3');
  store.rebuild();
  ok(r.slug === 'summer-sale-co' && store.lastError === null && !J(store.brandState).includes('brand-b') && names().includes('summer-sale-co-primary'),
    `#4472 name: a rename moves its modes, its settings and its colors (${J(FB.addedBrands())}, ${names()})`);
  ok(colors(store.brandState, 'summer-sale-co-dark') === roles, '#4472 name: and it looks as it did');
}

// Q-AM2 A (owner, 2026-12-26): a brand keeps the name it was typed with. MUTATIONS: `setBrandName` dropped from the rename →
// `#4472 Q-AM2 rename`; `brandNameOf` in `brandChangeLines` made `customModeLabel` → `#4472 Q-AM2 update`; `saved` not read
// for a brand that is gone → `#4472 Q-AM2 update: one it stops writing`; `brandName` not copied by `storeDark` →
// `#4472 Q-AM2 dark`; `withTypedName` dropped from `addToFile` → `#4472 Q-AM2 design.md`.
console.log('\n4b. The name as typed');
{
  const stored = (): (string | null)[] => (store.brandState.customModes ?? []).map((c) => (c as { brandName?: string }).brandName ?? null);
  load(ex.prism3);
  const r = FB.renameBrand('brand-b', 'BrightCo & Sons', 'Prism3'); store.rebuild();
  ok(r.slug === 'brightco-sons' && r.line === null && J(stored()) === J(['BrightCo & Sons', 'BrightCo & Sons']) && FB.brandNameOf('brightco-sons') === 'BrightCo & Sons' && store.lastError === null,
    `#4472 Q-AM2 rename: the name is kept as typed, on each mode, under the short name (${r.slug}, ${J(stored())}, ${store.lastError})`);
  const groups = modeGroups(store.rp.modes as readonly string[], store.theme.customModes, 'Prism3');
  ok(groups?.map((g) => g.brand).join('|') === 'Prism3|BrightCo & Sons', `#4472 Q-AM2 menu: the brand menu names it as typed (${groups?.map((g) => g.brand).join('|')})`);
  const saved = structuredClone(store.brandState);
  ok(J(FB.brandChangeLines([], 'Prism3')) === '["Adds BrightCo & Sons."]', `#4472 Q-AM2 update: one it adds is named as typed (${J(FB.brandChangeLines([], 'Prism3'))})`);
  FB.removeBrand('brightco-sons');
  const gone = FB.brandChangeLines(['brightco-sons'], 'Prism3', [], {}, saved)[0] ?? '';
  ok(gone.startsWith('Stops writing BrightCo & Sons.'), `#4472 Q-AM2 update: one it stops writing is named from the saved brand (${gone})`);
  load(ex.prism3);
  FB.renameBrand('brand-b', 'Été', 'Prism3'); store.rebuild();
  ok(J(FB.addedBrands()) === '["t"]' && FB.brandNameOf('t') === 'Été', `#4472 Q-AM2 rename: accented letters show as typed, and Figma and code keep the short name (${J(FB.addedBrands())}, ${FB.brandNameOf(FB.addedBrands()[0]!)})`);
  const light = { ...alone(), modes: ['light'] as BrandInput['modes'] };
  load(light);
  FB.renameBrand(FB.addBrandCopy('Prism3')!, 'Ab & Co', 'Prism3'); store.rebuild();
  setModeOn('dark'); store.rebuild();
  ok(J(stored()) === J(['Ab & Co', 'Ab & Co']), `#4472 Q-AM2 dark: the dark stored as Dark turns on holds the name too (${J(stored())})`);
  load(alone());
  const added = addToFile(structuredClone(store.brandState), { ...structuredClone(ex.harbor!), name: 'Harbor & Co.' });
  if ('refused' in added) throw new Error(`premise: ${added.refused}`);
  const names = (added.added.input.customModes ?? []).map((c) => (c as { brandName?: string }).brandName ?? null);
  ok(names.length > 0 && names.every((n) => n === 'Harbor & Co.'), `#4472 Q-AM2 design.md: an added design.md's name is kept as written (${J(names)})`);
  const plain = addToFile(structuredClone(store.brandState), structuredClone(ex.harbor!));
  ok(!('refused' in plain) && !J(plain.added.input).includes('brandName'), '#4472 Q-AM2 design.md: a name the short one already reads as adds no field');
  // Review of #7063. MUTATIONS: `|| incoming.id` back to `?? incoming.id` → the first; `inSentence` returning its name → the second.
  const blank = addToFile(structuredClone(store.brandState), { ...structuredClone(ex.harbor!), name: '   ' });
  ok(!('refused' in blank) && !J(blank.added.input).includes('brandName'), `#4472 Q-AM2 design.md: a name of only spaces adds no field`);
  load(ex.prism3);
  FB.renameBrand('brand-b', 'Ab\u202e Co', 'Prism3'); store.rebuild();
  const line = FB.brandChangeLines([], 'Prism3')[0] ?? '';
  ok(line === 'Adds Ab Co.' && FB.brandNameOf(FB.addedBrands()[0]!) === 'Ab\u202e Co', `#4472 Q-AM2 sentence: a name that reorders text can't in a line, and is kept as typed (${J(line)})`);
}

// Q-AM3 A (owner, 2026-12-31): one name, one brand. MUTATIONS → by name: `brandLabel` showing every typed name → the first
// three; the rename's shown-name check dropped → `#4472 Q-AM3 rename`; `addBrandCopy` not skipping a shown name's number →
// `#4472 Q-AM3 copy`; `inSentence` dropped from the "already used" line → `#4472 Q-AM2 sentence: the line that refuses`.
console.log('\n4c. Two brands that would show one name');
{
  const groups = (): string => modeGroups(store.rp.modes as readonly string[], store.theme.customModes, shownName())?.map((g) => g.brand).join('|') ?? '';
  const addNamed = (id: string, name: string): string => {
    const r = addToFile(structuredClone(store.brandState), { ...structuredClone(ex.harbor!), id, name });
    if ('refused' in r) throw new Error(`premise: ${r.refused}`);
    store.putInput(r.added.input); store.rebuild();
    return r.added.name;
  };
  load(alone());
  const first = addNamed('harbor', 'Harbor & Co.'), second = addNamed('harbor-two', 'harbor & co.');
  ok(first === 'Harbor & Co.' && second === 'Harbor Two' && FB.brandNameOf('harbor') === 'Harbor & Co.' && FB.brandNameOf('harbor-two') === 'Harbor Two' && groups() === 'Prism3|Harbor & Co.|Harbor Two',
    `#4472 Q-AM3 added: a second brand typed like the first shows its short name's words (${first}, ${second}, ${groups()})`);
  const third = addNamed('third', 'prism3');
  ok(third === 'Third' && FB.brandNameOf('third') === 'Third', `#4472 Q-AM3 design.md: a brand typed like the main brand shows its short name's words (${third})`);
  const saved = structuredClone(store.brandState);
  load(saved); store.rebuild();
  ok(store.lastError === null && groups() === 'Prism3|Harbor & Co.|Harbor Two|Third', `#4472 Q-AM3 saved file: one that holds two brands typed alike opens, and shows one name each (${store.lastError}, ${groups()})`);
  const bytes = J(store.brandState);
  const no = FB.renameBrand('third', 'HARBOR & CO.', 'Prism3');
  ok(no.slug === 'third' && no.line === '“HARBOR & CO.” is already used in this file, so this brand is still Third.' && J(store.brandState) === bytes,
    `#4472 Q-AM3 rename: a name another brand shows is refused, and nothing is written (${J(no)})`);
  FB.renameBrand('harbor', 'Coast', 'Prism3'); store.rebuild();
  ok(FB.brandNameOf('harbor-two') === 'harbor & co.', `#4472 Q-AM3 rename: once no other brand shows it, the typed name is back (${FB.brandNameOf('harbor-two')})`);
  load(alone());
  addNamed('harbor', 'Brand 3');   // the number Add a brand would take next
  const copy = FB.addBrandCopy('Prism3'); store.rebuild();
  ok(copy === 'brand-4' && FB.brandNameOf('harbor') === 'Brand 3', `#4472 Q-AM3 copy: Add a brand takes a number no brand shows as its name (${copy}, ${FB.brandNameOf('harbor')})`);
  load(ex.prism3);
  FB.renameBrand(FB.addBrandCopy('Prism3')!, 'Coast', 'Prism3'); store.rebuild();
  const refused = FB.renameBrand('coast', 'Brand B\u202e', 'Prism3').line;
  ok(refused === '“Brand B” is already used in this file, so this brand is still Coast.', `#4472 Q-AM2 sentence: the line that refuses a name leaves its reordering characters out (${J(refused)})`);
}

// Review of #7063 at 2da04d1c. MUTATIONS → by name: `mainNameTaken` returning false → `#4472 Q-AM3 main`; the short-name
// words guard dropped from `brandLabel` → `#4472 Q-AM3 words`; the spaces folding dropped from `folded` → `#4472 Q-AM3 alike:
// runs of spaces`; `NFKC` dropped → `an accent`; the ignorable characters not dropped → `a zero-width space`.
console.log('\n4d. The main brand\'s name, and names that look alike');
{
  const addNamed = (id: string, name: string): void => {
    const r = addToFile(structuredClone(store.brandState), { ...structuredClone(ex.harbor!), id, name });
    if ('refused' in r) throw new Error(`premise: ${r.refused}`);
    store.putInput(r.added.input); store.rebuild();
  };
  load(ex.prism3);
  const was = store.brandState.name;
  ok(FB.mainNameTaken('brand  B', was) && !FB.mainNameTaken('Brand Berlin', was) && !FB.mainNameTaken(shownName(), was) && !FB.mainNameTaken('', was),
    '#4472 Q-AM3 main: the main brand may not take a name an added brand shows, and may take any other or keep its own');
  FB.renameBrand('brand-b', 'Coast & Co', 'Prism3'); store.rebuild();
  ok(FB.mainNameTaken('Coast & Co', was), '#4472 Q-AM3 main: an added brand\'s typed name is taken too');
  load(alone());
  addNamed('harbor-two', 'Harbor & Co.'); addNamed('x', 'harbor two');
  ok(FB.brandNameOf('harbor-two') === 'Harbor & Co.' && FB.brandNameOf('x') === 'X', `#4472 Q-AM3 words: a typed name that is another brand's short-name words is that brand's (${FB.brandNameOf('x')})`);
  for (const [what, one, other] of [['runs of spaces', 'Harbor & Co.', 'Harbor   &  Co.'], ['a zero-width space', 'Harbor & Co.', 'Har\u200bbor & Co.'], ['an accent', 'Caf\u00e9 Co', 'Cafe\u0301 Co']] as const) {
    load(alone());
    addNamed('one', one); addNamed('two', other);
    ok(FB.brandNameOf('one') === one && FB.brandNameOf('two') === 'Two', `#4472 Q-AM3 alike: ${what} doesn't make a second name (${J(FB.brandNameOf('two'))})`);
  }
}

// Q-AM4 A (owner, 2026-12-31): the words taken too, so the short name as Figma writes it. MUTATIONS → by name: `plain` made
// the words in `brandLabel` → `#4472 Q-AM4`; the slug half of the typed guard dropped → `#4472 Q-AM4 typed`.
console.log('\n4e. The short name\'s words are the main brand\'s name');
{
  const add = (id: string, name: string): string => {
    const r = addToFile(structuredClone(store.brandState), { ...structuredClone(ex.harbor!), id, name });
    if ('refused' in r) throw new Error(`premise: ${r.refused}`);
    store.putInput(r.added.input); store.rebuild();
    return r.added.name;
  };
  const groups = (): string => modeGroups(store.rp.modes as readonly string[], store.theme.customModes, shownName())?.map((g) => g.brand).join('|') ?? '';
  load(alone()); setName('Northwind'); store.rebuild();
  const said = add('northwind', 'Northwind');
  ok(said === 'northwind' && FB.brandNameOf('northwind') === 'northwind' && groups() === 'Northwind|northwind',
    `#4472 Q-AM4 added: the brand shows its short name as Figma writes it (${said}, ${groups()})`);
  const saved = structuredClone(store.brandState);
  load(saved); store.rebuild();
  ok(store.lastError === null && groups() === 'Northwind|northwind' && J(store.brandState) === J(saved), `#4472 Q-AM4 saved file: one that has it opens, unchanged, and reads the same (${store.lastError}, ${groups()})`);
  load(alone()); setName('North Wind'); store.rebuild();
  add('north-wind', 'North Wind'); add('x', 'north-wind');
  ok(groups() === 'North Wind|north-wind|X', `#4472 Q-AM4 typed: a typed name that is another brand's short name is that brand's (${groups()})`);
}

console.log('\n5. What Update file says');
{
  const say = (held: string[] | null, now: string[]) => FB.brandChangeLines(held, 'Prism3', now);
  ok(J(say(null, ['brand-b'])) === '[]' && J(say(['brand-b'], ['brand-b'])) === '[]', '#4472 update: nothing to say when the file\'s brands aren\'t known, or don\'t change');
  ok(J(say(['brand-b'], ['brand-b', 'brand-3', 'harbor'])) === '["Adds Brand 3, Harbor."]', `#4472 update: the brands it adds (${J(say(['brand-b'], ['brand-b', 'brand-3', 'harbor']))})`);
  ok(J(say(['brand-b'], [])) === '["Stops writing Brand B. Frames set to it change to Prism3."]', `#4472 update: the last added brand goes (${J(say(['brand-b'], []))})`);
  ok(J(say(['brand-b', 'harbor'], ['harbor'])) === '["Stops writing Brand B. Frames set to it keep its colors and fonts, but can take Prism3’s weights, corners, control heights and motion. Move them to another brand, then remove its mode in Clean up."]',
    `#4472 update: one of several goes (${J(say(['brand-b', 'harbor'], ['harbor']))})`);
  ok(say(['brand-b'], ['acme']).length === 2 && say(['brand-b'], ['acme'])[0] === 'Adds Acme.', '#4472 update: a brand the file has under a name this panel never saw change is one added and one no longer written');
  // #5828 (owner decision A): a rename is followed, so it is neither. One removed and another added under its name are two.
  ok(J(FB.brandChangeLines(['brand-b'], 'Prism3', ['acme'], { acme: ['brand-b'] })) === '[]', '#5828 update: a brand renamed here is neither added nor gone');
  ok(J(FB.brandChangeLines(['brand-b', 'acme'], 'Prism3', ['acme', 'brand-b'], { acme: ['brand-b'], 'brand-b': ['acme'] })) === '[]', '#5828 update: nor are two that swapped names');
  const two = FB.brandChangeLines(['brand-b'], 'Prism3', ['brand-b'], { 'brand-b': [] });
  ok(two.length === 2 && two[0] === 'Adds Brand B.' && two[1]!.startsWith('Stops writing Brand B. Frames set to it keep'), `#5828 update: one removed and another added under its name are two (${J(two)})`);
}

console.log('\n6. A renamed brand keeps its Figma mode (#5828)');
{
  load(structuredClone(ex.prism3));
  const were = (): string => J(store.earlierModeNames() ?? null);
  const before = were();
  FB.renameBrand('brand-b', 'Summer', 'Prism3'); store.rebuild();
  ok(before === 'null' && were() === '{"summer":["brand-b"]}', `#5828 follow: a renamed brand is looked for under the one name its Light and Dark share in Figma (${before}, ${were()})`);
  ok(J(FB.brandChangeLines(['brand-b'], 'Prism3')) === '[]' && FB.fileHasBrand(['brand-b'], 'summer') && !FB.fileHasBrand(['harbor'], 'summer'), '#5828 follow: and Update file and Remove both know the file has it');
  const keep = store.editWithUndo('Summer', () => FB.removeBrand('summer'))!;
  const gone = were();
  store.restoreInput(keep.input, keep.provenance, keep.lastGood, true);
  ok(gone === 'null' && were() === '{"summer":["brand-b"]}', `#5828 follow: Undo remove brings back the name the file has for it (${gone}, ${were()})`);
}

console.log('\n7. A gradient kept aside while the switch is off (#6058)');
{
  // The gradient and its color are typed here. Mutations: `moveColors` dropped from `renameBrand` → `#6058 renamed`; `used`
  // dropped from `takeOut` → `#6058 removed`.
  const drawn = (): string => J(Array.isArray(store.brandState.gradients) ? store.brandState.gradients.map((g) => g.stops.map((s) => s.palette)) : store.brandState.gradients);
  const setAside = (): void => {
    load(structuredClone(ex.prism3));
    const step = Number(store.theme.palettes.find((p) => p.palette === 'brand-b-primary')!.steps[7]!.key);
    store.brandState.gradients = [{ name: 'dawn', stops: [{ palette: 'brand-b-primary', step, position: 0 }, { palette: 'primary', step, position: 1 }] }] as never;
    store.rebuild();
    if (store.lastError !== null) throw new Error(`premise: ${store.lastError}`);
    setGradientsOn(false); store.rebuild();
  };
  setAside();
  FB.renameBrand('brand-b', 'Summer', 'Prism3'); store.rebuild();
  setGradientsOn(true); store.rebuild();
  ok(drawn() === '[["summer-primary","primary"]]' && store.lastError === null, `#6058 renamed: it comes back in the brand's color, under its new name (${drawn()}, ${store.lastError})`);
  setAside();
  const says = FB.brandRemovalLines('brand-b');
  FB.removeBrand('brand-b'); store.rebuild();
  setGradientsOn(true); store.rebuild();
  ok(drawn() === '[["brand-b-primary","primary"]]' && names().includes('brand-b-primary') && says.some((l) => l.startsWith('brand-b-primary stays')), `#6058 removed: the color it uses stays, as one a shown gradient uses does, and the question says so (${drawn()}, ${J(says)})`);
}

console.log('\n8. A rename where one color\'s new name is another\'s old one (#4472, the review of 2026-12-25)');
{
  // Colors, names and the order they were added in are typed here. Mutation: the colors renamed one at a time → `#4472 rename
  // adds the word` or `… drops it`, the brand's own arm and the set-aside gradient's; longest first passes one and fails the other.
  const HUES: Record<string, number> = { blue: 255, 'light-blue': 200 };
  const made = (order: string[], slug: string, aside: boolean): void => {
    load({ ...alone(), brandColors: [...alone().brandColors!, ...order.map((name) => ({ name, oklch: { l: 0.65, c: 0.12, h: HUES[name]! } }))] } as BrandInput);
    FB.addBrandCopy('Prism3'); store.rebuild();
    if (slug !== 'brand-2' && FB.renameBrand('brand-2', slug, 'Prism3').slug !== slug) throw new Error(`premise: ${slug} refused`);
    store.rebuild();
    const step = Number(store.theme.palettes.find((x) => x.palette === `${slug}-blue`)!.steps[7]!.key);
    store.brandState.gradients = [{ name: 'dawn', stops: [{ palette: `${slug}-blue`, step, position: 0 }, { palette: `${slug}-light-blue`, step, position: 1 }] }] as never;
    if (aside) setGradientsOn(false);
    store.rebuild();
    if (store.lastError !== null) throw new Error(`premise: ${store.lastError}`);
  };
  /** The hue each of the brand's swaps draws, in light and dark. */
  const hues = (slug: string): string => J(['light', 'dark'].map((a) => Object.entries(store.brandState.modePalettes?.[`${slug}-${a}`] ?? {}).filter(([k]) => k in HUES).sort()
    .map(([k, v]) => `${k}:${(store.brandState.brandColors ?? []).filter((c) => c.name === v).map((c) => (c.oklch as { h: number }).h).join('+')}`)));
  const WANT = '[["blue:255","light-blue:200"],["blue:255","light-blue:200"]]';
  for (const [what, order, from, to] of [
    ['adds the word', ['blue', 'light-blue'], 'brand-2', 'brand-2-light'], ['adds the word, listed the other way', ['light-blue', 'blue'], 'brand-2', 'brand-2-light'],
    ['drops it', ['light-blue', 'blue'], 'brand-2-light', 'brand-2'], ['drops it, listed the other way', ['blue', 'light-blue'], 'brand-2-light', 'brand-2'],
  ] as const) for (const aside of [false, true]) {
    made([...order], from, aside);
    const before = hues(from), all = names().length, r = FB.renameBrand(from, to, 'Prism3');
    store.rebuild();
    if (aside) { setGradientsOn(true); store.rebuild(); }
    const stops = Array.isArray(store.brandState.gradients) ? store.brandState.gradients[0]!.stops.map((s) => s.palette) : [];
    ok(r.slug === to && before === WANT && hues(to) === WANT && new Set(names()).size === all && J(stops) === J([`${to}-blue`, `${to}-light-blue`]) && store.lastError === null,
      `#4472 rename ${what}${aside ? ', a gradient set aside' : ''}: each color stays its own (${before} → ${hues(to)}, stops ${stops.join(' ')}, ${store.lastError})`);
  }

  // Reset after it (the review of 2026-12-26): the gradient set aside comes back in its own colors. The hues are typed here.
  // MUTATIONS: `resetToSaved` giving a stop the newest name it has had that the saved brand holds → `… adds the word …` and
  // `… drops it …`; the removed brand's names left in the record (`colorsNow`, `removeBrand`) → `#4472 Reset takes back …`.
  const drawn = (): string => { setGradientsOn(true); store.rebuild();
    return store.lastError ?? (Array.isArray(store.brandState.gradients) ? store.brandState.gradients[0]!.stops.map((s) => (store.brandState.brandColors ?? []).find((c) => c.name === s.palette)).map((c) => (c ? (c.oklch as { h: number }).h : 'primary')).join(' ') : 'none'); };
  const save = (): BrandInput => { store.modesPosted()('written'); return structuredClone(store.brandState); };
  const to = (from: string, next: string): void => { if (FB.renameBrand(from, next, 'Prism3').slug !== next) throw new Error(`premise: ${next} refused`); store.rebuild(); };
  for (const [what, order, names] of [
    ['adds the word', ['blue', 'light-blue'], ['brand-2', 'brand-2-light']], ['drops it', ['light-blue', 'blue'], ['brand-2-light', 'brand-2']],
    ['twice, adding it each time', ['blue', 'light-blue'], ['brand-2', 'brand-2-light', 'brand-2-light-light']], ['twice, dropping it each time', ['light-blue', 'blue'], ['brand-2-light-light', 'brand-2-light', 'brand-2']],
    ['and back', ['blue', 'light-blue'], ['brand-2', 'brand-2-light', 'brand-2']],
  ] as const) {
    made([...order], names[0], true);
    const saved = save();
    names.slice(1).forEach((n, i) => to(names[i]!, n));
    const undo = store.resetToSaved(saved, 'x'), reset = drawn();
    ok(reset === '255 200', `#4472 rename ${what}, then Reset: the gradient set aside has its own colors (${reset}, want 255 200)`);
    if (undo) { store.restoreInput(undo.input, undo.provenance, undo.lastGood); const back = drawn(); ok(back === '255 200', `#4472 rename ${what}, Reset, Undo reset: and still does (${back})`); }
  }
  // On the web Reset goes back to the brand as opened.
  made(['blue', 'light-blue'], 'brand-2', true); load(structuredClone(store.brandState));
  store.brandState.gradients = [{ name: 'dawn', stops: [{ palette: 'brand-2-blue', step: 600, position: 0 }, { palette: 'brand-2-light-blue', step: 600, position: 1 }] }] as never; store.rebuild();
  // The gradient is made and shown when the brand is renamed, and set aside only after.
  to('brand-2', 'brand-2-light'); setGradientsOn(false); store.rebuild(); store.resetToSaved(null, 'x');
  { const r = drawn(); ok(r === '255 200', `#4472 rename, then the switch, then Reset to the brand as opened: its own colors (${r}, want 255 200)`); }
  // Removed with the save holding it, and another brand added under its name: that one's colors are new.
  made(['blue', 'light-blue'], 'brand-2', false); store.brandState.gradients = false; store.rebuild();
  { const saved = save(); FB.removeBrand('brand-2'); store.rebuild(); const again = FB.addBrandCopy('Prism3'); store.rebuild();
    setGradientsOn(true); store.brandState.gradients = [{ name: 'dusk', stops: [{ palette: 'brand-2-blue', step: 600, position: 0 }, { palette: 'primary', step: 600, position: 1 }] }] as never; store.rebuild();
    setGradientsOn(false); store.rebuild(); store.resetToSaved(saved, 'x');
    const r = drawn(); ok(again === 'brand-2' && r === 'primary primary', `#4472 Reset takes back a brand added under a removed one's name: a gradient made with its color falls to primary (${again}, ${r})`); }
  // The review of 1718270d4: a brand removed and another renamed to its name; a Reset while Update file runs; another window that
  // renamed and saved. MUTATION: `resetToSaved` placing a stop by name alone → `… another window …`; the record not carried over a Reset
  // (`r.file = had.file` dropped) → `… Reset while Update file runs …`. The rest of the orders are `test-reset-orders.ts`.
  const says = (u: { fell?: readonly string[] } | null): string => (u?.fell ?? []).join(' ') || 'nothing';
  for (const again of [false, true]) {
    made(['blue', 'light-blue'], 'brand-2', false); store.brandState.gradients = false; store.rebuild();
    const s = FB.addBrandCopy('Prism3')!; to(s, 'summer');
    for (const [n, h] of [['summer-blue', 30], ['summer-light-blue', 60]] as const) store.brandState.brandColors!.find((c) => c.name === n)!.oklch.h = h;
    store.brandState.gradients = [{ name: 'dusk', stops: [{ palette: 'summer-blue', step: 600, position: 0 }, { palette: 'summer-light-blue', step: 600, position: 1 }] }] as never;
    store.rebuild(); setGradientsOn(false); store.rebuild();
    const saved = save(); setGradientsOn(true); store.rebuild();
    FB.removeBrand('brand-2'); store.rebuild(); to('summer', 'brand-2'); if (again) to('brand-2', 'winter');
    setGradientsOn(false); store.rebuild(); const u = store.resetToSaved(saved, 'x'), r = drawn();
    ok(r === '30 60' && says(u) === 'nothing', `#4472 a brand removed and another renamed to its name${again ? ', then renamed again' : ''}, then Reset: its own colors (${r}, said ${says(u)})`);
  }
  made(['blue', 'light-blue'], 'brand-2', true);
  { const first = save(); to('brand-2', 'brand-2-light'); const landed = store.modesPosted(), posted = structuredClone(store.brandState);
    store.resetToSaved(first, 'x'); landed('written'); const u = store.resetToSaved(posted, 'x'), r = drawn();
    ok(r === '255 200' && says(u) === 'nothing', `#4472 Reset while Update file runs, then Reset to what it wrote: its own colors (${r}, said ${says(u)})`); }
  made(['blue', 'light-blue'], 'brand-2', true);
  { const first = save(); to('brand-2', 'brand-2-light'); const theirs = structuredClone(store.brandState); store.resetToSaved(first, 'x');
    const u = store.resetToSaved(theirs, 'x'), r = drawn();
    ok(r === 'primary primary' && says(u) === 'dawn', `#4472 another window renames the brand and saves, then Reset: primary, and it says so (${r}, said ${says(u)})`);
    store.restoreInput(u!.input, u!.provenance, u!.lastGood, true); const back = drawn(); ok(back === '255 200', `#4472 and Undo reset has the colors again (${back})`); }
}

console.log('\n9. A page on a brand\'s own palette (#5976)');
{
  // Harbor ships its light page on `sand`, so added it is `harbor-sand`, typed here. MUTATIONS: `takeOut` leaving the mode's
  // settings (`removeMode`) → `#5976 remove`; the question and removal not asking what else uses a color → `#5976 stays`;
  // the PALETTE_REFS loop dropped from `addBrandCopy` → `#5976 copy`.
  const page = (mode: string): string => J(store.brandState.surfaces?.[mode]?.base ?? null);
  const shown = (mode: string): string => { store.rebuild(); return store.lastError ?? (resolveAllModes(brandTheme(structuredClone(store.brandState))).find((m) => m.mode === mode)?.roles['background.primary'] as { hex: string } | undefined)?.hex ?? 'none'; };
  const add = (): void => { load(alone()); const r = addToFile(structuredClone(store.brandState), structuredClone(ex.harbor!)); if ('refused' in r) throw new Error(`premise: ${r.refused}`); load(r.added.input); store.rebuild(); };
  add();
  const was = J(store.brandState), main = shown('light'), harbor = shown('harbor-light'), on = page('harbor-light');
  const undo = store.editWithUndo('Harbor', () => FB.removeBrand('harbor'));
  ok(on === '{"palette":"harbor-sand","step":25}' && !J(store.brandState).includes('harbor') && shown('light') === main, `#5976 remove: the page and its palette go with the brand, and the main brand's page stays (${on}, ${shown('light')}, ${store.lastError})`);
  store.restoreInput(undo!.input, undo!.provenance, undo!.lastGood, true);
  ok(J(store.brandState) === was && shown('harbor-light') === harbor && harbor !== main, `#5976 undo: the brand comes back byte for byte, its page on its own palette (${shown('harbor-light')})`);
  // Mutation: `colorsOf` reading the swaps alone → `#5976 remove`, `#5976 rename` and `#5976 a third brand`.
  const third = FB.addBrandCopy('Prism3')!, its = names().filter((n) => n.startsWith(`${third}-`));
  ok(!its.some((n) => n.includes('sand')), `#5976 a third brand takes the main brand's colors, never the page color Harbor brought (${its})`);
  FB.removeBrand(third);
  FB.renameBrand('harbor', 'Coast', 'Prism3');
  ok(page('coast-light') === '{"palette":"coast-sand","step":25}' && shown('coast-light') === harbor && !names().some((n) => n.startsWith('harbor')), `#5976 rename: its page color takes the new name too (${page('coast-light')}, ${names()})`);
  FB.renameBrand('coast', 'Harbor', 'Prism3');
  setSurfaceBase('light', '025', 'harbor-sand');
  const moved = shown('light'), says = FB.brandRemovalLines('harbor');
  FB.removeBrand('harbor');
  ok(page('light') === on && shown('light') === moved && moved === harbor && names().includes('harbor-sand') && says.some((l) => l.startsWith('harbor-sand stays')),
    `#5976 stays: a color the main brand's page is on stays, and the question says so (${page('light')}, ${shown('light')}, ${J(says)})`);
  load({ ...alone(), brandColors: [...alone().brandColors!, { name: 'sand', oklch: { l: 0.8, c: 0.04, h: 80 } }] } as BrandInput);
  setSurfaceBase('light', '025', 'sand');
  const own = shown('light'), slug = FB.addBrandCopy('Prism3')!;
  ok(page(`${slug}-light`) === `{"palette":"${slug}-sand","step":25}` && shown(`${slug}-light`) === own, `#5976 copy: its page is on its own copy of the color (${page(`${slug}-light`)}, ${own})`);
  FB.removeBrand(slug);
  ok(page('light') === '{"palette":"sand","step":25}' && shown('light') === own && !names().includes(`${slug}-sand`), `#5976 copy removed: the main brand's page is as it was (${page('light')}, ${names()})`);
  // AN OLDER CUSTOM MODE has no brand record, so no color is its own, however the main brand's are named. Its page is on one of
  // them, and its swap has the key of another. MUTATION: `colorsOf` reading every mode, not the recorded ones → `an older mode`.
  const color = (name: string, h: number) => ({ name, oklch: { l: 0.8, c: 0.04, h } });
  const older = (): void => {
    load({ ...alone(), brandColors: [...alone().brandColors!, color('clay', 40), color('warm-sand', 80), color('warm-clay', 30)], customModes: [{ name: 'warm', base: 'light' }],
      modePalettes: { warm: { clay: 'warm-sand' } }, surfaces: { warm: { base: { palette: 'warm-sand', step: 25 } } } } as BrandInput);
    store.rebuild();
    if (store.lastError) throw new Error(`premise: ${store.lastError}`);
  };
  const mains = '["accent","clay","warm-sand","warm-clay"]';
  older();
  const asks = FB.brandRemovalLines('warm');
  ok(FB.removeBrand('warm') === null && J(names()) === mains && !J(FB.addedBrands()).includes('warm') && !asks.some((l) => l.includes('warm-')),
    `#5976 an older mode removed: the main brand keeps its colors, and the question names none (${names()}, ${J(asks)})`);
  older();
  const wore = shown('warm');
  ok(FB.renameBrand('warm', 'Cozy', 'Prism3').slug === 'cozy' && J(names()) === mains && page('cozy') === '{"palette":"warm-sand","step":25}' && shown('cozy') === wore,
    `#5976 an older mode renamed: the main brand's colors keep their names (${names()}, ${page('cozy')})`);
  older();
  const next = FB.addBrandCopy('Prism3')!, took = names().filter((n) => n.startsWith(`${next}-`));
  ok(J(took) === J(['primary', 'accent', 'clay', 'warm-sand', 'warm-clay'].map((n) => `${next}-${n}`)), `#5976 beside an older mode, a new brand copies every color of the main brand (${took})`);
  // Two brands whose names both start a color's: it is the longer one's. MUTATION: that guard dropped from `colorsOf` →
  // `the longer name`; the guard counting an older mode, which has no color of its own → `not an older mode's`.
  const two = (second: string | undefined): void => {
    load({ ...alone(), brandColors: [...alone().brandColors!, ...['harbor-primary', 'harbor-two-primary', 'harbor-two-sand'].map((n, i) => color(n, 40 * i))],
      customModes: [{ name: 'harbor-light', base: 'light', brand: 'harbor' }, { name: second ? 'harbor-two-light' : 'harbor-two', base: 'light', ...(second ? { brand: second } : {}) }],
      modePalettes: { 'harbor-light': { primary: 'harbor-primary' }, ...(second ? { 'harbor-two-light': { primary: 'harbor-two-primary' } } : {}) },
      surfaces: { 'harbor-light': { base: { palette: 'harbor-two-sand', step: 25 } }, ...(second ? { 'harbor-two-light': { base: { palette: 'harbor-two-sand', step: 25 } } } : {}) } } as BrandInput);
    store.rebuild();
    if (store.lastError) throw new Error(`premise: ${store.lastError}`);
  };
  two('harbor-two');
  FB.renameBrand('harbor', 'Coast', 'Prism3');
  ok(J(names()) === '["accent","coast-primary","harbor-two-primary","harbor-two-sand"]' && page('harbor-two-light') === '{"palette":"harbor-two-sand","step":25}',
    `#5976 the longer name: renaming Harbor leaves Harbor Two's page color its own (${names()})`);
  two(undefined);
  FB.removeBrand('harbor');
  ok(J(names()) === '["accent","harbor-two-primary"]', `#5976 not an older mode's: Harbor's own page color goes with Harbor beside an older mode with a longer name (${names()})`);
}

console.log(`\n${executed - failed}/${executed} file-brands assertions passed.`);
if (failed) process.exit(1);
