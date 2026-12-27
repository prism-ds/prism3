/**
 * Store test (#896) — imports the REAL `src/state/store.ts` in Node, with no DOM, no jsdom and no
 * browser, and asserts on the studio's session state directly.
 *
 *   npx tsx apps/studio/test-store.ts
 *
 * WHY THIS COULD NOT BE WRITTEN BEFORE. The session state — `brandState`, the resolved `theme`/`rp`,
 * `lastGoodInput`, `lastError` and `rebuild()`'s last-good rule — lived in `main.ts`, which created a
 * canvas, looked up `#app`, installed a stylesheet and rendered while it loaded. Nothing under `tsx`
 * could import it, so the last-good rule (M-15/M-16: a refused edit keeps the previous good theme, and
 * never reaches storage) was checked only by driving a browser.
 *
 * docs/34 (gate independence): every expected value comes from outside the store. The good theme is
 * the engine's own `brandTheme(input)`; the refusal message is what `brandTheme` throws when called
 * here directly; persistence is observed through a recorder this file injects. Nothing is compared
 * against a value the store computed and then read back.
 *
 * Mutations that fail here BY NAME (measured): take the last-good copy in `rebuild` before the
 * resolve can throw → `refused edit leaves lastGoodInput at the previous good input`; persist before
 * the resolve → `refused edit is not persisted`; make `invalidate` notify every topic →
 * `invalidate('mode') notifies mode subscribers only`; point `syncIdentity`'s persist at the live
 * `brandState` instead of `lastGoodInput` → `a refused edit never reaches storage, even through
 * syncIdentity` (#1846).
 */
import { type BrandInput, brandTheme, typefaceSlug } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import { editCount, isDirty, needsOverwriteConfirm } from './src/provenance';
import { BRAND_KEY, ORIGIN_KEY, persistInput, restoreSession, type LocalStore } from './src/persist-local';
import { stashBefore, stillOffered, undoHint } from './src/state/undo-load';
import { canReset, savedFrom } from './src/state/reset-brand';
import { leaveGuard, type LeaveTarget } from './src/state/leave-guard';
import * as D from './src/state/depth-motion-input';
import * as S from './src/state/shape-input';
import * as T from './src/state/type-input';
import { setSurfaceBase, setRoleOverride } from './src/state/fills-input';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

// ---- the premise: there is no DOM here -----------------------------------------------------------------
// If one of these ever reads true, the rest of the file proves nothing about DOM-freedom.
ok(typeof (globalThis as { document?: unknown }).document === 'undefined', 'premise: no `document` in this process');
ok(typeof (globalThis as { window?: unknown }).window === 'undefined', 'premise: no `window` in this process');
ok(typeof (globalThis as { localStorage?: unknown }).localStorage === 'undefined', 'premise: no `localStorage` in this process');

const harbor = structuredClone((exampleBrands as Record<string, BrandInput>)['harbor']);
const persisted: BrandInput[] = [];
store.setPersist((input) => { persisted.push(structuredClone(input)); });

// ---- boot ---------------------------------------------------------------------------------------------
store.initSession(structuredClone(harbor), { kind: 'example', id: 'harbor' });
ok(same(store.theme, brandTheme(harbor)), 'initSession resolves the theme the engine resolves for the same input');
ok(store.currentMode === store.rp.modes[0], `initSession views the first mode (${store.rp.modes[0]})`);
ok(store.lastError === null, 'initSession starts with no error');
ok(store.provenance === store.bootProvenance, 'initSession records the boot provenance by identity');
ok(!store.firstRun(), 'an example origin is not a first run');
ok(persisted.length === 0, 'initSession persists nothing');

// ---- the last-good rule --------------------------------------------------------------------------------
// A good edit first, so "the previous good value" is one the store produced from an edit, not from boot.
store.brandState.modes = ['light', 'dark'];
store.rebuild();
const goodInput = structuredClone(store.brandState);
const goodTheme = store.theme;
const goodRp = store.rp;
ok(store.lastError === null && same(store.theme, brandTheme(goodInput)), 'good edit: the theme is the engine\'s resolve of the edited input');
ok(same(store.lastGoodInput, goodInput) && store.lastGoodInput !== store.brandState, 'good edit: lastGoodInput is a copy of the edited input, not the live object');
ok(persisted.length === 1 && same(persisted[0], goodInput), 'good edit: persisted exactly once, with the edited input');

// The refused edit. The expected message is what the engine throws for this input, asked directly.
store.brandState.actionPalette = 'not-a-palette';
let engineSays = '';
try { brandTheme(store.brandState); } catch (e) { engineSays = (e as Error).message; }
ok(engineSays !== '', `premise: the engine refuses actionPalette 'not-a-palette' (${engineSays})`);
store.rebuild();
ok(store.lastError === engineSays, 'refused edit records the engine\'s message in lastError');
ok(store.theme === goodTheme && store.rp === goodRp, 'refused edit keeps the last-good theme and resolved preview');
ok(same(store.lastGoodInput, goodInput), 'refused edit leaves lastGoodInput at the previous good input');
ok(same(store.brandState, goodInput) && store.brandState !== store.lastGoodInput, '#6053 a refused edit goes back: the live input is the last good one again, as a copy of its own');
ok(persisted.length === 1, 'refused edit is not persisted');

// Recovery: undo the edit and the error clears.
delete store.brandState.actionPalette;
store.rebuild();
ok(store.lastError === null && store.theme !== goodTheme, 'the next edit the engine takes clears the error and resolves again');
ok(persisted.length === 2, 'the recovered input is persisted');

// syncIdentity: identity reaches the last-good input and storage with no re-resolve.
const themeBefore = store.theme;
store.brandState.id = 'renamed';
store.syncIdentity();
ok(store.lastGoodInput.id === 'renamed' && store.theme === themeBefore, 'syncIdentity copies the name into lastGoodInput without re-resolving');
ok(persisted.length === 3 && persisted[2].id === 'renamed', 'syncIdentity persists the renamed last-good input');

// #1846: the docblock's promise, tested. A rename while a refused lever edit is still flagged
// must persist the rename and NOT the refused value — the M-15/M-16 last-good rule, on syncIdentity's path.
// The refused value is the one the engine was shown refusing above (`engineSays`), not one the store rated.
store.brandState.actionPalette = 'not-a-palette';
store.rebuild();
ok(store.lastError === engineSays && persisted.length === 3, 'premise: the refused edit is flagged and not persisted');
store.brandState.id = 'renamed-again';
store.syncIdentity();
const lastBlob = persisted[persisted.length - 1];
ok(persisted.length === 4 && lastBlob.id === 'renamed-again', 'syncIdentity persists a rename made while a refused edit is flagged');
ok(lastBlob.actionPalette !== 'not-a-palette', `a refused edit never reaches storage, even through syncIdentity (persisted actionPalette ${JSON.stringify(lastBlob.actionPalette)})`);
delete store.brandState.actionPalette;
store.rebuild();

// ---- invalidation ----------------------------------------------------------------------------------------
// The brand topics only: the host topics (P2) are invalidated by `main.ts` from `topicsFor`, never by a
// setter here, and `test-host-session.ts` asserts which a message names.
type BrandTopic = 'brand' | 'origin' | 'mode' | 'page';
const heard: Record<BrandTopic, number> = { brand: 0, origin: 0, mode: 0, page: 0 };
const offs = (Object.keys(heard) as BrandTopic[]).map((t) => store.subscribe(t, () => { heard[t]++; }));
const reset = (): void => { for (const t of Object.keys(heard) as BrandTopic[]) heard[t] = 0; };

store.invalidate('mode');
ok(same(heard, { brand: 0, origin: 0, mode: 1, page: 0 }), `invalidate('mode') notifies mode subscribers only (heard ${JSON.stringify(heard)})`);
reset();
store.rebuild();
ok(same(heard, { brand: 1, origin: 0, mode: 0, page: 0 }), `rebuild() invalidates brand only (heard ${JSON.stringify(heard)})`);
reset();
// A refused edit still fires `brand`: the field goes back and the error bar has to repaint.
store.brandState.actionPalette = 'not-a-palette';
store.rebuild();
ok(store.lastError !== null && same(heard, { brand: 1, origin: 0, mode: 0, page: 0 }), `a refused rebuild() still invalidates brand (heard ${JSON.stringify(heard)})`);
delete store.brandState.actionPalette;
store.rebuild();
reset();
store.setCurrentMode('dark');
ok(store.currentMode === 'dark' && same(heard, { brand: 0, origin: 0, mode: 1, page: 0 }), 'setCurrentMode sets the mode and invalidates mode only');
reset();
store.setPage('typography');
ok(store.page === 'typography' && same(heard, { brand: 0, origin: 0, mode: 0, page: 1 }), 'setPage sets the page and invalidates page only');

// A second subscriber on the same topic hears it too; an unsubscribed one does not.
let second = 0;
const offSecond = store.subscribe('page', () => { second++; });
reset();
store.invalidate('page');
ok(heard.page === 1 && second === 1, 'two subscribers on one topic are both notified');
offSecond();
store.invalidate('page');
ok(heard.page === 2 && second === 1, 'an unsubscribed function is not notified again');

// ---- a wholesale load ----------------------------------------------------------------------------------
reset();
const aurora = (exampleBrands as Record<string, BrandInput>)['aurora'];
store.loadInput(aurora, { kind: 'example', id: 'aurora' });
ok(store.brandState !== aurora && same(store.brandState, aurora), 'loadInput works on a copy of the input it is given');
ok(store.page === 'palettes' && store.currentMode === store.rp.modes[0], 'loadInput resets the view to the first page and mode');
ok(store.provenance !== store.bootProvenance && store.provenance.origin.kind === 'example', 'loadInput assigns a new provenance from its origin');
ok(heard.origin === 1 && heard.brand === 1 && heard.page === 1 && heard.mode === 1, `loadInput invalidates origin, brand, page and mode once each (heard ${JSON.stringify(heard)})`);
// #2487 A13: the load is one batch, told in the order resolve, mode, page, and nobody is told before the new brand is
// resolved. A subscriber on each topic records what it saw; the expected order and theme are typed here.
{
  reset();
  // Start from a different brand, so a subscriber told before the new brand resolves reads the OLD theme.
  store.loadInput(harbor, { kind: 'example', id: 'harbor' });
  const seen: string[] = [];
  const auroraTheme = brandTheme(aurora);
  ok(!same(store.theme, auroraTheme), 'premise: the store holds another brand\'s theme before the load');
  const offs2 = (['origin', 'brand', 'mode', 'page'] as const).map((t) => store.subscribe(t, () => seen.push(`${t}:${same(store.theme, auroraTheme) ? 'new' : 'old'}:${store.page}:${store.currentMode}`)));
  store.loadInput(aurora, { kind: 'example', id: 'aurora' });
  const mode0 = store.rp.modes[0];
  const want = ['origin', 'brand', 'mode', 'page'].map((t) => `${t}:new:palettes:${mode0}`);
  ok(JSON.stringify(seen) === JSON.stringify(want), `#2487 A13 loadInput tells origin, brand, mode and page once each, in that order, each against the new brand already resolved, its first mode and the first page (heard ${JSON.stringify(seen)})`);
  for (const off of offs2) off();
}
store.clearOrigin();
ok(store.firstRun() && same(store.brandState, aurora), 'clearOrigin returns to the start moment and leaves the working brand in place');
for (const off of offs) off();

// ---- #2487 B1: a held persist (a drag) writes once, on release ------------------------------------------
{
  const writes: BrandInput[] = [];
  store.setPersist((input) => { writes.push(structuredClone(input)); });
  store.holdPersist();
  for (const m of [['light'], ['light', 'dark'], ['light', 'dark', 'hc-light']] as const) { store.brandState.modes = [...m]; store.rebuild(); }
  ok(writes.length === 0, `#2487 B1 a held persist writes nothing during the drag's rebuilds (${writes.length} written)`);
  store.releasePersist();
  ok(writes.length === 1 && JSON.stringify(writes[0].modes) === JSON.stringify(['light', 'dark', 'hc-light']), `#2487 B1 the release writes the last-good brand once (${writes.length} written, modes ${JSON.stringify(writes[0]?.modes)})`);
  store.releasePersist();
  store.rebuild();
  ok(writes.length === 2, `#2487 B1 after the release, a rebuild writes at once again, and a second release is a no-op (${writes.length} written)`);
  // #6158 A2: a drag whose last value the engine refuses, released before the page has put it back: the write is the last good
  // brand. BY-NAME MUTATION: `releasePersist` writing the live state.
  writes.length = 0;
  store.holdPersist();
  store.setPath(store.brandState, 'radiusScale', 1.2); store.rebuild();
  store.setPath(store.brandState, 'radiusScale', 9);
  store.releasePersist();
  ok(writes.length === 1 && writes[0]!.radiusScale === 1.2, `#6158 a drag let go on a value not yet taken stores the last good one, 1.2 (${writes.length} written, ${writes[0]?.radiusScale})`);
  store.setPath(store.brandState, 'radiusScale', undefined); store.rebuild();
  store.setPersist(null);
}

// ---- per-mode lever I/O --------------------------------------------------------------------------------
// The prune-to-byte-identical invariant: an all-cleared mode is indistinguishable from never set.
const beforeLevers = JSON.stringify(store.brandState);
store.setModeLever('dark', 'shadow.tint.hue', 200);
ok(store.getModeLever('dark', 'shadow.tint.hue') === 200, 'setModeLever writes a nested per-mode path, getModeLever reads it');
store.setModeLever('dark', 'shadow.tint.hue', undefined);
ok(JSON.stringify(store.brandState) === beforeLevers, 'clearing the only per-mode override leaves the input byte-identical to before');

// ---- paths ----------------------------------------------------------------------------------------------
const o: Record<string, unknown> = {};
store.setPath(o, 'a.b.c', 3);
ok(store.getPath(o, 'a.b.c') === 3 && store.getPath(o, 'a.x.c') === undefined, 'setPath creates intermediate objects; getPath reads through a missing one as undefined');

// ---- Undo load (#1037, owner decision Q319.2): the replaced brand comes back with its edits, still guarded ----------
// EXPECTED from outside the module: the brands are the engine's examples, the edit is a rename typed here, and "still
// guarded" is the provenance module's own `needsOverwriteConfirm` over the restored state, never the stash's flag.
// Mutations that fail here BY NAME: `restoreInput` taking a fresh provenance from the input (`provenanceOf`) →
// `#1037 restoreInput: the edits come back still unsaved`; `stashBefore` keeping a stash with no edits to lose →
// `#1037 stashBefore: a load over an untouched brand keeps nothing`.
{
  const ids = Object.keys(exampleBrands);
  const [mine, other] = [ids[0], ids[1]];
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>)[mine]), { kind: 'example', id: mine });
  ok(stashBefore(store.brandState, store.provenance, 'x', store.lastGoodInput) === null, '#1037 stashBefore: a load over an untouched brand keeps nothing');
  store.brandState.name = 'work in progress';
  const u = stashBefore(store.brandState, store.provenance, 'work in progress', store.lastGoodInput);
  ok(u !== null && u.input.name === 'work in progress' && u.input !== store.brandState, '#1037 stashBefore: a load over edits keeps a copy of the edited brand');
  // #5979: a load that asked keeps the brand it replaces even without edits, and the hint claims none.
  store.loadInput((exampleBrands as Record<string, BrandInput>)[mine], { kind: 'file' });
  const clean = store.stashForLoad('mine', true);
  ok(clean !== null && undoHint(clean) === 'Back to mine' && undoHint(u!) === 'Back to work in progress, with your edits', `#5979 stashForLoad: a load that asked keeps an untouched brand, and its hint names no edits ("${clean && undoHint(clean)}")`);
  store.loadInput((exampleBrands as Record<string, BrandInput>)[other], { kind: 'example', id: other });
  ok(stillOffered(u, store.brandState, store.provenance), '#1037 stillOffered: offered while the loaded example is untouched');
  store.brandState.name = 'edited after the load';
  ok(!stillOffered(u, store.brandState, store.provenance), '#1037 stillOffered: the first edit to the loaded brand ends the offer');
  store.restoreInput(u!.input, u!.provenance, u!.lastGood);
  ok(store.brandState.name === 'work in progress' && store.brandState.id === (exampleBrands as Record<string, BrandInput>)[mine].id,
    `#1037 restoreInput: the replaced brand is back, its edit included (${store.brandState.name})`);
  ok(isDirty(store.brandState, store.provenance) && needsOverwriteConfirm(store.brandState, store.provenance) && store.provenance.origin.kind === 'example',
    '#1037 restoreInput: the edits come back still unsaved, and a next load asks first');
  // The restored brand's root (`pds3`, the first example's) is typed here, and differs from the loaded one's (`ads`), so
  // a restore that skips the resolve leaves the loaded example's theme and fails BY NAME (review of 6e73dba1, item 3).
  ok(store.page === 'palettes' && store.lastError === null && store.theme.root === 'pds3' && store.lastGoodInput.name === 'work in progress',
    `#1037 restoreInput: it resolves the restored brand and resets the view, as a load does (theme root ${store.theme.root}, last good ${store.lastGoodInput.name})`);
}

// ---- Undo load over a brand whose live edit fails (review of 6e73dba1, item 2) --------------------------------------
// The replaced brand ARRIVED holding a value the engine refuses (since #6053 an edit cannot leave one), so its last-good
// input was an earlier state, not the live one. Undo puts it back as it arrived AND the last-good brand behind it: the theme, `lastGoodInput` (what Apply
// posts) and the persisted copy (what a web reload opens) are the user's brand, never the example the load brought in.
// Expected values typed here: the name `mine`, the root `pds3`, the error the engine gives for the refused edit.
// Mutations that fail here BY NAME: `restoreInput` ignoring the stashed last-good → `#1037 restoreInput over a failing
// edit: …`; `stashForLoad` passing the live input as the last-good → `#1037 stashForLoad: …`.
{
  const ids = Object.keys(exampleBrands);
  const [mine, other] = [ids[0], ids[1]];
  const persisted: BrandInput[] = [];
  store.setPersist((input) => { persisted.push(structuredClone(input)); });
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>)[mine]), { kind: 'example', id: mine });
  store.brandState.name = 'mine';
  store.rebuild();
  store.brandState.actionPalette = 'not-a-palette';
  let engineSays = '';
  try { brandTheme(store.brandState); } catch (e) { engineSays = (e as Error).message; }
  store.restoreInput(store.brandState, store.provenance, store.lastGoodInput);   // arrives, as a file's brand does
  ok(store.lastError === engineSays && store.lastGoodInput.name === 'mine', `#1037 premise: the live edit is refused and the last good brand is the named one (${store.lastError})`);
  // The stash `main.ts` keeps before a load (`loadReplacing` calls `stashForLoad`), so the argument choice is held here
  // too (review of f3cca512): a stash whose last-good is the live, refused input fails `#1037 stashForLoad: …` BY NAME.
  const u = store.stashForLoad('mine');
  ok(u !== null && u.input.actionPalette === 'not-a-palette' && u.lastGood.name === 'mine' && u.lastGood.actionPalette === undefined,
    `#1037 stashForLoad: the stash keeps the live brand with its refused edit, and the last good brand behind it (last good ${u?.lastGood.actionPalette ?? 'without the edit'})`);
  store.loadInput((exampleBrands as Record<string, BrandInput>)[other], { kind: 'example', id: other });
  ok(store.theme.root === 'ads' && persisted[persisted.length - 1]?.name === 'Aurora', `#1037 premise: the load brought in the other example and persisted it (${store.theme.root})`);
  store.restoreInput(u!.input, u!.provenance, u!.lastGood);
  ok(store.brandState.name === 'mine' && store.brandState.actionPalette === 'not-a-palette' && store.lastError === engineSays,
    `#1037 restoreInput over a failing edit: the refused edit is back in the live brand, flagged as before (${store.lastError})`);
  ok(store.lastGoodInput.name === 'mine' && store.lastGoodInput.actionPalette === undefined && store.theme.root === 'pds3',
    `#1037 restoreInput over a failing edit: the theme and the last good brand are the user's, not the loaded example's (theme root ${store.theme.root}, last good ${store.lastGoodInput.name})`);
  ok(persisted[persisted.length - 1]?.name === 'mine' && persisted[persisted.length - 1]?.actionPalette === undefined,
    `#1037 restoreInput over a failing edit: the persisted copy is the user's last good brand, so a reload opens it (${persisted[persisted.length - 1]?.name})`);
  store.setPersist(null);
}

// ---- #6053: one refused edit does not stop the ones after it --------------------------------------------------------
// The review's own steps, through the pages' own writers: a font with no 700 weight, then a color, a brand color and
// Wireframe. EXPECTED is typed here. Mutations that fail here BY NAME: `resolve` leaving the refused edit in
// (`if (took) …` dropped) → `#6053 every edit after the refused one is stored`; `rebuild` telling no one it went back →
// `#6053 the page is told …`; `releasePersist` not telling → `#6053 a drag let go …`.
{
  const persisted: BrandInput[] = [];
  store.setPersist((input) => { persisted.push(structuredClone(input)); });
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).prism3), { kind: 'example', id: 'prism3' });
  const before = JSON.stringify(store.brandState);
  let told: boolean[] = [];
  const off = store.subscribe('brand', () => { told.push(store.wentBack); });
  store.setPath(store.brandState, 'typography.families.display', 'Instrument Serif'); store.rebuild();
  ok(/Instrument Serif has no 700 weight/.test(store.lastError ?? '') && JSON.stringify(store.brandState) === before && persisted.length === 0,
    `#6053 the refused font goes back and the reason stays (${store.lastError})`);
  ok(same(told, [true]) && !store.wentBack, `#6053 the page is told once that the edit went back (${JSON.stringify(told)})`);
  store.setPath(store.brandState, 'primary', { l: 0.52, c: 0.14, h: 151 }); store.rebuild();
  store.brandState.modes = ['light', 'dark', 'wireframe']; store.rebuild();
  const last = persisted[persisted.length - 1];
  ok(store.lastError === null && last?.primary.h === 151 && same(last?.modes, ['light', 'dark', 'wireframe']) && same(store.postedInput(), last),
    `#6053 every edit after the refused one is stored, and is what a write to Figma posts (${JSON.stringify([last?.primary, last?.modes])})`);
  // A drag: refused values say nothing until the release, so the control is not moved under the pointer.
  told = [];
  store.holdPersist();
  store.setPath(store.brandState, 'radiusScale', 1.2); store.rebuild();
  store.setPath(store.brandState, 'radiusScale', 9); store.rebuild();
  ok(same(told, [false, false]), `#6053 while a drag is held, no control is told to go back (${JSON.stringify(told)})`);
  store.releasePersist();
  ok(same(told, [false, false, true]) && store.brandState.radiusScale === 1.2 && persisted[persisted.length - 1]?.radiusScale === 1.2,
    `#6053 a drag let go on a refused value goes back to the last one taken, and that is stored (${JSON.stringify(told)}, ${store.brandState.radiusScale})`);
  off();
  store.setPersist(null);
}

// ---- #3878: a clear is a clear — set, then back to Auto, leaves the brand byte-identical ----------------
// Each writer below clears with `undefined` (or an emptied list or map). Before #3878, `setPath` materialized
// every parent on the way down, so the clear left `typography: {}` (or `shadow: {}`, `surfaces: { light: {} }`,
// `layout: {}`, `typefaceLibrary: []`), and `isDirty` read the untouched brand as edited. EXPECTED is the brand
// as loaded (the provenance baseline, a clone taken before any write); ACTUAL is the live `brandState`.
{
  const { isDirty, editCount } = await import('./src/provenance');
  const { BLANK_BRAND } = await import('./src/state/start-input');
  const type = await import('./src/state/type-input');
  const depth = await import('./src/state/depth-motion-input');
  const fills = await import('./src/state/fills-input');
  const layout = await import('./src/state/layout-input');
  const track = await import('./src/state/track-input');   // #4571 PR 5: the track editor's override, through its own writer
  const curve = await import('./src/state/curve-input');   // #4571 PR 6: a brand curve, through the curve editor's writer
  const blank = (): void => store.initSession(BLANK_BRAND(), { kind: 'new' });
  const example = (): void => store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).prism3), { kind: 'example', id: 'prism3' });
  const cases: Array<[string, () => void, () => void, () => void]> = [
    ['setTitleFloor on, then off', blank, () => type.setTitleFloor(true), () => type.setTitleFloor(false)],
    ['setCaptionFloor 10, then 11', blank, () => type.setCaptionFloor(10), () => type.setCaptionFloor(11)],
    ["setShadowSoftness('light') 0.5, then Auto", blank, () => depth.setShadowSoftness('light', 0.5), () => depth.setShadowSoftness('light', undefined)],
    ["setTempo('light') snappy, then Auto", blank, () => depth.setTempo('light', 'snappy'), () => depth.setTempo('light', undefined)],
    ["setSurfaceFloor('light') a step, then Auto", blank, () => fills.setSurfaceFloor('light', '100'), () => fills.setSurfaceFloor('light', '')],
    ["setBandPalette('dark') primary, then neutral (prism3 example)", example,
      () => fills.setBandPalette('dark', fills.bandPalettes()[1] ?? 'NO-SECOND-BAND-PALETTE'),
      () => fills.setBandPalette('dark', store.theme.roleToPalette.neutral)],
    ['addLibraryFace, then removeLibraryFace (prism3 example)', example, () => { type.addLibraryFace('Lora'); }, () => type.removeLibraryFace(typefaceSlug('Lora'))],
    ['setColumnOverride 2, then Auto', blank, () => layout.setColumnOverride('md', 2), () => layout.setColumnOverride('md', undefined)],
    // #4571 PR 5: a track key holds a dot ('toast.transform'), so the writer cannot use setPath's dot split.
    ["setTrackField toast/enter toast.transform preset, then reset (prism3 example)", example,
      () => track.setTrackField('toast/enter', 'toast.transform', 'preset', 'preset.pop'), () => track.resetTrack('toast/enter', 'toast.transform')],
    // #4571 PR 6: a brand curve added, then removed, through the writer that asks the engine first.
    ["setCurve brisk, then removed (prism3 example)", example, () => { curve.setCurve('brisk', [0.2, 0, 0, 1]); }, () => { curve.setCurve('brisk', undefined); }],
  ];
  for (const [name, init, set, clear] of cases) {
    init();
    const before = JSON.stringify(store.brandState);
    set();
    const moved = JSON.stringify(store.brandState) !== before;
    clear();
    ok(moved && same(store.brandState, store.provenance.baseline) && !isDirty(store.brandState, store.provenance)
      && editCount(store.brandState, store.provenance.baseline) === 0,
      `#3878: ${name} leaves the brand byte-identical and not dirty${moved ? '' : ' (FIXTURE: the set wrote nothing)'}`);
  }
  const o: any = { keep: { arr: [1] }, a: { b: { c: 1 } } };
  store.setPath(o, 'a.b.c', undefined);
  store.setPath(o, 'x.y', undefined);
  ok(same(o, { keep: { arr: [1] } }), '#3878: setPath(undefined) prunes every parent it empties and creates none');
  store.setPath(o, 'keep.arr.0', undefined);
  ok(Array.isArray(o.keep.arr) && 'keep' in o, '#3878: setPath(undefined) never prunes an array, nor its owner through it');
}

// ---- #3880: a web reload keeps the origin and baseline, so edits still count -----------------------------------------
// Owner decision A (2026-11-18). The web entry wires `persistInput` to `localStorage` and boots on `restoreSession`; here
// the same two calls run over a `Map`-backed store, and a "reload" is a fresh `initSession` from what the store holds,
// which is what `entry.ts`'s `bootBrand` does. Before #3880 the restored brand was its own baseline (origin `file`), so
// the reload made the edit stop counting and the next load went through unguarded.
// Expected values come from outside the store: the example as the engine ships it, and the edit this test makes.
// Mutations that fail here BY NAME: `persistInput` not writing `ORIGIN_KEY` → `#3880 reload: the edit still counts`;
// `initSession` ignoring the restored baseline → `#3880 reload: the edit still counts`; `restoreSession` skipping the
// fingerprint check → `#3880 reload: an origin entry written beside another brand is not read`.
{
  const map = new Map<string, string>();
  const local: LocalStore = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); } };
  const aurora = (exampleBrands as Record<string, BrandInput>).aurora;
  store.setPersist((input, prov) => persistInput(local, input, prov));
  store.loadInput(structuredClone(aurora), { kind: 'example', id: 'aurora' });
  const h = (aurora.primary.h + 40) % 360;
  store.brandState.primary.h = h;
  store.rebuild();
  ok(store.lastError === null && needsOverwriteConfirm(store.brandState, store.provenance),
    `#3880 premise: an edit to the aurora example asks before a load replaces it (h ${h})`);
  store.setPersist(null);

  // The reload: what `bootBrand` restores, booted as `entry.ts` boots it.
  const reload = (): void => {
    const r = restoreSession(local);
    if (!r) throw new Error('premise: the store holds no brand after a persisted edit');
    store.initSession(r.input, r.origin, r.baseline);
  };
  reload();
  ok(store.brandState.primary.h === h && same(store.provenance.origin, { kind: 'example', id: 'aurora' })
    && isDirty(store.brandState, store.provenance) && editCount(store.brandState, store.provenance.baseline) === 1,
    `#3880 reload: the edit still counts — the aurora example is the origin, its baseline is the example's, 1 edit (origin ${JSON.stringify(store.provenance.origin)}, edits ${editCount(store.brandState, store.provenance.baseline)})`);
  ok(needsOverwriteConfirm(store.brandState, store.provenance),
    '#3880 reload: the next load is guarded — replacing the brand asks first, as before the reload');
  ok(same(store.provenance.baseline, aurora), '#3880 reload: the restored baseline is the example as shipped, not the edited brand');

  // A slider drag stores its edit once, on release (`holdPersist` … `releasePersist`, #2487 B1): that write must pair the
  // brand with the provenance of the load it edits, not the boot's (#4049 review). The session boots on a file first, so
  // the boot's provenance and the example's differ, then loads the example and drags.
  // Mutation that fails here BY NAME: `releasePersist` writing `bootProvenance` → `#3880 reload: a dragged edit still counts`.
  map.clear();
  store.initSession(structuredClone(aurora), { kind: 'file' });
  store.setPersist((input, prov) => persistInput(local, input, prov));
  store.loadInput(structuredClone(aurora), { kind: 'example', id: 'aurora' });
  const dragH = (aurora.primary.h + 80) % 360;
  store.holdPersist();
  store.brandState.primary.h = dragH;
  store.rebuild();
  const held = JSON.parse(map.get(BRAND_KEY) ?? 'null')?.input?.primary?.h;
  store.releasePersist();
  const released = JSON.parse(map.get(BRAND_KEY) ?? 'null')?.input?.primary?.h;
  store.setPersist(null);
  ok(store.lastError === null && held === aurora.primary.h && released === dragH,
    `#3880 premise: a held drag stores nothing until its release, then stores the dragged brand (held h ${held}, released h ${released}, dragged h ${dragH})`);
  reload();
  ok(store.brandState.primary.h === dragH && same(store.provenance.origin, { kind: 'example', id: 'aurora' })
    && same(store.provenance.baseline, aurora) && editCount(store.brandState, store.provenance.baseline) === 1
    && needsOverwriteConfirm(store.brandState, store.provenance),
    `#3880 reload: a dragged edit still counts — stored on release beside the example's origin and baseline, 1 edit, the next load guarded (origin ${JSON.stringify(store.provenance.origin)}, edits ${editCount(store.brandState, store.provenance.baseline)})`);
  // Put back the stored state the arms below start from: the aurora example with the one edit above.
  map.clear();
  store.setPersist((input, prov) => persistInput(local, input, prov));
  store.loadInput(structuredClone(aurora), { kind: 'example', id: 'aurora' });
  store.brandState.primary.h = h;
  store.rebuild();
  store.setPersist(null);

  // Storage written before #3880 holds the brand alone: it restores as it always did.
  map.delete(ORIGIN_KEY);
  reload();
  ok(store.brandState.primary.h === h && same(store.provenance.origin, { kind: 'file' }) && !isDirty(store.brandState, store.provenance),
    `#3880 reload: storage with no origin entry restores as before — the brand is its own baseline, origin file (${JSON.stringify(store.provenance.origin)})`);

  // An origin entry that was not written beside this brand (a write that failed, or another brand stored over it).
  store.setPersist((input, prov) => persistInput(local, input, prov));
  store.loadInput(structuredClone(aurora), { kind: 'example', id: 'aurora' });
  store.brandState.primary.h = h;
  store.rebuild();
  store.setPersist(null);
  const other = structuredClone(aurora);
  other.primary.h = (h + 40) % 360;
  map.set(BRAND_KEY, JSON.stringify({ ...JSON.parse(map.get(BRAND_KEY)!), input: other }));
  reload();
  ok(store.brandState.primary.h === other.primary.h && same(store.provenance.origin, { kind: 'file' }) && !isDirty(store.brandState, store.provenance),
    `#3880 reload: an origin entry written beside another brand is not read — the brand restores as before (${JSON.stringify(store.provenance.origin)})`);

  // The empty state keeps no origin entry, and a junk entry restores as before.
  map.set(ORIGIN_KEY, '{not json');
  reload();
  ok(same(store.provenance.origin, { kind: 'file' }), '#3880 reload: a junk origin entry restores the brand as before, never refuses it');
  persistInput(local, store.brandState, { origin: { kind: 'none' }, baseline: store.brandState });
  ok(!map.has(ORIGIN_KEY) && map.has(BRAND_KEY), '#3880 persist: the empty state keeps no origin entry, and the brand is still kept');
}

// ---- #4209: Undo load saves the restored brand, so a reload opens it with its origin and baseline ------------------
// `restoreInput` saves only through `resolve()`'s write. The #1037 arms above cover the refused-edit branch, not this
// one. Expected values come from outside the store: the example as the engine ships it, and the rename typed here.
// Mutation that fails here BY NAME: `restoreInput` resolving without the write → `#4209 Undo load, then reload: …`.
{
  const map = new Map<string, string>();
  const local: LocalStore = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); } };
  const ids = Object.keys(exampleBrands);
  const [mine, other] = [ids[0], ids[1]];
  const shipped = (exampleBrands as Record<string, BrandInput>)[mine];
  store.setPersist((input, prov) => persistInput(local, input, prov));
  store.initSession(structuredClone(shipped), { kind: 'example', id: mine });
  store.brandState.name = 'renamed before the load';
  store.rebuild();
  const u = store.stashForLoad('renamed before the load');
  store.loadInput(structuredClone((exampleBrands as Record<string, BrandInput>)[other]), { kind: 'example', id: other });
  store.restoreInput(u!.input, u!.provenance, u!.lastGood);
  store.setPersist(null);
  const r = restoreSession(local);
  ok(r !== null && r.input.name === 'renamed before the load' && same(r.origin, { kind: 'example', id: mine }) && same(r.baseline, shipped),
    `#4209 Undo load, then reload: the saved copy is the restored brand, with its origin and baseline (name ${r?.input.name}, origin ${JSON.stringify(r?.origin)})`);
}

// ---- #1946 O2 A: a brand saved before snapshots reloads looking as it did --------------------------------------------
// Owner decision O2 A (2026-11-19). Before #1946 a custom mode followed its base's surfaces live; now it reads its own.
// The saved storage here is typed as a pre-#1946 web session wrote it: a v2 blob, and its origin entry beside it, with
// no surfaces.<custom>. EXPECTED: each custom mode's page is its base's, as the old engine drew it, read off the engine
// for the base mode. ACTUAL: what the web boot restores, started as a session.
// Mutation that fails here BY NAME: `deserializeBrandInput` returning a v2 input unmigrated → `#1946 O2 A reload: …`.
{
  const map = new Map<string, string>();
  const local: LocalStore = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => { map.set(k, v); }, removeItem: (k) => { map.delete(k); } };
  const shipped = (exampleBrands as Record<string, BrandInput>).harbor;
  const old = { ...structuredClone(shipped), customModes: [{ name: 'promo', base: 'dark' }, { name: 'paper', base: 'light' }], surfaces: { light: { base: 50 }, dark: { base: 900 } } };
  const blob = JSON.stringify({ v: 2, input: old });
  map.set(BRAND_KEY, blob);
  const r = restoreSession(local);
  ok(r !== null && same((r.input.surfaces as Record<string, unknown>)?.promo, { base: 900 }) && same((r.input.surfaces as Record<string, unknown>)?.paper, { base: 50 }),
    `#1946 O2 A reload: a brand saved before snapshots restores with its base's surfaces copied to each custom mode (${JSON.stringify(r?.input.surfaces)})`);
  if (r) {
    store.initSession(r.input, r.origin, r.baseline);
    const { resolveAllModes } = await import('@prism3/engine');
    const bg = (m: string): string | null => resolveAllModes(store.theme).find((x) => x.mode === m)?.roles['background.primary']?.path ?? null;
    ok(bg('promo') === bg('dark') && bg('paper') === bg('light') && bg('promo') !== bg('paper'),
      `#1946 O2 A reload: each saved custom mode keeps the page it showed (promo ${bg('promo')} = dark ${bg('dark')}, paper ${bg('paper')} = light ${bg('light')})`);
    // Once: the next save is v3, and its custom modes hold their own surfaces.
    store.setPersist((input, prov) => persistInput(local, input, prov));
    store.rebuild();
    store.setPersist(null);
    const saved = JSON.parse(map.get(BRAND_KEY) ?? 'null');
    ok(saved?.v === 3 && same(saved?.input?.surfaces?.promo, { base: 900 }), `#1946 O2 A reload: the next save is v3 and keeps the copy, so the migration runs once (v ${saved?.v})`);
  }
}

// ---- #4234: one edit resolves every mode once — the store's resolve fills the cache the verdict reads -------------
// Before #4234, `resolvePreview` ran `resolveAllModes` itself and the verdict ran it again on the same theme. Two
// readings, neither derived from the subject: the cache's own run count across a rebuild and a verdict read, and a
// preview resolved over a hand-altered copy of the modes (a hex typed here), which only shows if the modes are used.
// Mutations that fail here BY NAME: the store calling `resolvePreview(t)` without the cached modes → `#4234 one resolve
// per edit: …`; `resolvePreview` ignoring its `modes` → `#4234 resolvePreview reads the modes it is given`.
{
  const verdict = await import('./src/state/verdict');
  // Read through `?.` so a build without the counter fails the arm by name rather than throwing.
  const runs = (): number => (verdict as { resolveRuns?: () => number }).resolveRuns?.() ?? NaN;
  const { resolvePreview, resolveAllModes } = await import('@prism3/engine');
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).aurora), { kind: 'example', id: 'aurora' });
  store.brandState.primary.h = (store.brandState.primary.h + 30) % 360;
  const before = runs();
  store.rebuild();
  const byRebuild = runs() - before;
  verdict.verdictOf(store.theme, store.rp.modes);
  const total = runs() - before;
  ok(store.lastError === null && byRebuild === 1 && total === 1,
    `#4234 one resolve per edit: the rebuild resolves the modes once and the verdict reads that copy (rebuild ${byRebuild}, after the verdict ${total})`);
  const modes = structuredClone(resolveAllModes(store.theme));
  const ref = Object.keys(store.rp.colors)[0]!;
  const role = modes[0]!.roles[ref.replace(/^color\./, '')]!;
  role.hex = '#123456'; role.alpha = undefined;
  const rp = (resolvePreview as (...a: unknown[]) => typeof store.rp)(store.theme, undefined, modes);
  ok(rp.colors[ref]?.[modes[0]!.mode] === '#123456', `#4234 resolvePreview reads the modes it is given (${ref}: ${rp.colors[ref]?.[modes[0]!.mode]})`);
  // #6132: the token tree the preview reads its sizes from takes the same modes, so an edit doesn't resolve them again.
  // Held by identity: inside `withSharedTree` the preview's own tree is handed back. MUTATION: `buildTree(theme)` in `resolvePreview`.
  const { buildTree } = await import('@prism3/engine');
  const { withSharedTree } = await import('@prism3/engine/figma');
  const given = resolveAllModes(store.theme);
  const used = withSharedTree(() => { resolvePreview(store.theme, undefined, given); return buildTree(store.theme).modes; });
  ok(used === given, '#6132 resolvePreview hands the modes it was given to the token tree');
  ok(JSON.stringify(buildTree(store.theme, given)) === JSON.stringify(buildTree(store.theme)), '#6132 a token tree built from modes already resolved is the same tree');
  // #6132: a reload with an edited brand. The check's own result is what opens: nothing is resolved between the two, and the
  // page starts on what a fresh resolve gives. MUTATION: `initSession` resolving again though it was handed `made`.
  const { readSaved, createSaver } = await import('./src/saving');
  const map = new Map<string, string>();
  const box = { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
  const start = structuredClone((exampleBrands as Record<string, BrandInput>).aurora!);
  store.initSession(structuredClone(start), { kind: 'example', id: 'aurora' });
  createSaver(box, () => {}).save({ ...start, name: 'Edited', radiusScale: 1.2 }, store.provenance);
  const saved = readSaved(box);
  const checked = runs();
  if (saved.kind === 'brand') store.initSession(saved.input, saved.origin, saved.baseline, saved.made);
  verdict.verdictOf(store.theme, store.rp.modes);
  ok(saved.kind === 'brand' && store.theme === saved.made.theme && store.rp === saved.made.rp && runs() === checked,
    `#6132 a reload opens the brand its check worked out, and resolves nothing more (${runs() - checked} more)`);
  ok(store.brandState.name === 'Edited' && JSON.stringify(store.theme) === JSON.stringify(brandTheme(store.brandState)) && JSON.stringify(store.rp) === JSON.stringify(resolvePreview(brandTheme(store.brandState))),
    '#6132 and it is what resolving the saved brand gives');
}

// ---- Undo load back to the boot brand (#4215) ---------------------------------------------------------------------------
// `provenance === bootProvenance` reads "nothing chosen in this session" (#1197), and `main.ts` guards a late host read
// with it. An Undo load back to the brand boot put there restored the boot OBJECT, so a slow boot read arriving after a
// load and its undo behaved as if nothing had been chosen. Restored, the provenance is equal by value and a new object.
// Mutation that fails here BY NAME: `restoreInput` assigning `prov` as given → `#4215 restoreInput: …`.
{
  const ids = Object.keys(exampleBrands);
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>)[ids[0]]), { kind: 'example', id: ids[0] });
  ok(store.provenance === store.bootProvenance, '#4215 premise: the session starts on the boot provenance');
  store.brandState.name = 'edited at boot';
  const u = stashBefore(store.brandState, store.provenance, 'edited at boot', store.lastGoodInput);
  store.loadInput((exampleBrands as Record<string, BrandInput>)[ids[1]], { kind: 'example', id: ids[1] });
  store.restoreInput(u!.input, u!.provenance, u!.lastGood);
  ok(store.provenance !== store.bootProvenance, '#4215 restoreInput: an Undo load back to the boot brand is a choice, never the boot provenance by identity');
  ok(JSON.stringify(store.provenance) === JSON.stringify(store.bootProvenance) && Object.isFrozen(store.provenance) && Object.isFrozen(store.provenance.baseline),
    '#4215 restoreInput: the restored provenance is the boot one by value, and frozen as every provenance is');
  ok(isDirty(store.brandState, store.provenance), '#4215 restoreInput: the boot brand\'s edit comes back still unsaved');
}

// ---- #4808: Reset to last save (owner decision 2026-12-02) ------------------------------------------------------------
// The levers go back to the last save at once, with one Undo: on the web the last load or import (the brand the session
// loaded), in the plugin the last Apply (the brand the file holds, which the host reads when Reset is chosen). EXPECTED
// from outside the store: the brands are the engine's examples, the edits are typed here, the file's brand is a copy
// typed here, "quiet" is the leave guard's own `armed()` after a `sync` with the replace confirm's rule, and "Undo
// returns the edits" is the edited values typed here.
// Mutations that fail here BY NAME: `resetToSaved` ignoring `saved` (`resetProvenance` returning `p`) → `#4808 plugin
// reset: …`; it putting back the live brand instead of the baseline → `#4808 web reset: …`; it rebasing on the live brand
// (`provenanceOf(origin, brandState)`) → `#4808 web reset: …` and `#4808 plugin reset: …`; it keeping no stash →
// `#4808 Undo reset: …`; `canReset` true whatever differs → `#4808 canReset: …`; `savedFrom` taking a blob the engine
// refuses → `#4808 savedFrom: …`.
{
  const recorder = (): { target: LeaveTarget } => ({ target: { addEventListener: () => {}, removeEventListener: () => {} } });
  const shipped = structuredClone((exampleBrands as Record<string, BrandInput>)['aurora']);
  store.setPersist(null);

  // The web: back to the last load.
  store.initSession(structuredClone(shipped), { kind: 'example', id: 'aurora' });
  ok(!canReset(store.brandState, store.provenance), '#4808 canReset: nothing to reset on an untouched brand');
  store.brandState.density = 'compact';
  store.brandState.name = 'Aurora, edited';
  store.rebuild();
  ok(canReset(store.brandState, store.provenance), '#4808 canReset: offered once a lever moved');
  const web = leaveGuard(recorder().target);
  web.sync(needsOverwriteConfirm(store.brandState, store.provenance));
  ok(web.armed(), '#4808 premise: the leave guard is armed over the edits');
  const u = store.resetToSaved(null, 'Aurora, edited');
  ok(store.brandState.density === 'comfortable' && store.brandState.name === 'Aurora' && same(store.brandState, shipped),
    `#4808 web reset: the levers are the brand as last loaded (density ${store.brandState.density}, name ${store.brandState.name})`);
  web.sync(needsOverwriteConfirm(store.brandState, store.provenance));
  ok(!isDirty(store.brandState, store.provenance) && !canReset(store.brandState, store.provenance) && !web.armed(),
    '#4808 web reset: nothing differs after it, so Reset is off and the leave guard is quiet');
  ok(same(store.theme, brandTheme(shipped)) && store.lastError === null, '#4808 web reset: it resolves the brand it put back');
  // Undo: the edits come back, still unsaved, so Reset and the guard come back with them.
  ok(u !== null && stillOffered(u, store.brandState, store.provenance), '#4808 Undo reset: offered until the next edit');
  store.restoreInput(u!.input, u!.provenance, u!.lastGood);
  web.sync(needsOverwriteConfirm(store.brandState, store.provenance));
  ok(store.brandState.density === 'compact' && store.brandState.name === 'Aurora, edited' && isDirty(store.brandState, store.provenance) && web.armed(),
    `#4808 Undo reset: the edits are back, still unsaved (density ${store.brandState.density}, name ${store.brandState.name})`);

  // The plugin: back to the last Apply, which is not the brand the panel loaded.
  store.initSession(structuredClone(shipped), { kind: 'file' });
  const applied: BrandInput = { ...structuredClone(shipped), density: 'compact' };   // what Apply Theme stored
  store.brandState.density = 'compact';
  store.rebuild();
  store.brandState.name = 'edited after Apply';
  store.rebuild();
  const saved = savedFrom(JSON.parse(JSON.stringify(applied)));
  const p = store.resetToSaved(saved, 'edited after Apply');
  ok(store.brandState.density === 'compact' && store.brandState.name === 'Aurora' && same(store.brandState, applied),
    `#4808 plugin reset: the levers are the brand the file holds, its last Apply, not the brand loaded at boot (density ${store.brandState.density}, name ${store.brandState.name})`);
  ok(store.provenance.origin.kind === 'file' && !isDirty(store.brandState, store.provenance) && !canReset(store.brandState, store.provenance),
    '#4808 plugin reset: the file\'s brand is the baseline after it, so nothing differs');
  store.restoreInput(p!.input, p!.provenance, p!.lastGood);
  ok(store.brandState.name === 'edited after Apply' && store.brandState.density === 'compact' && isDirty(store.brandState, store.provenance),
    `#4808 Undo reset (plugin): the edit made after Apply is back, still unsaved (name ${store.brandState.name})`);

  // Right after an Apply the brand differs from the one loaded, not from the file's: the reset changes no value, makes the
  // file's brand the baseline, and offers no Undo of nothing.
  store.initSession(structuredClone(shipped), { kind: 'file' });
  store.brandState.density = 'compact';
  store.rebuild();
  const none = store.resetToSaved(savedFrom(JSON.parse(JSON.stringify(applied))), 'Aurora');
  ok(none === null && same(store.brandState, applied) && !isDirty(store.brandState, store.provenance),
    '#4808 plugin reset over a just-applied brand: no value moves, the file\'s brand becomes the baseline, and no Undo');

  // #5936: applied, then edited back to the values it opened with. The reset moves the brand, so Undo is kept, though the brand
  // matches the one that was loaded. MUTATION: `resetToSaved` leaving `asked` to `stashBefore`'s default → `#5936 …`.
  store.initSession(structuredClone(shipped), { kind: 'file' });
  const back = store.resetToSaved(savedFrom(JSON.parse(JSON.stringify(applied))), 'Aurora');
  ok(back !== null && store.brandState.density === 'compact' && stillOffered(back, store.brandState, store.provenance), '#5936 a reset from the loaded values to the last Apply keeps an Undo');
  if (back) store.restoreInput(back.input, back.provenance, back.lastGood);
  ok(same(store.brandState, shipped) && canReset(store.brandState, store.provenance, applied), '#5936 its Undo puts those values back, and Reset is on again');

  // The review of #4808 (must-fix 1): in the plugin, Reset is measured against the last successful Apply (`applied`), not
  // the provenance, which an Apply does not move (#3081). Typed: a brand loaded from the file, then applied with compact
  // density.
  store.initSession(structuredClone(shipped), { kind: 'file' });
  store.brandState.density = 'compact';
  store.rebuild();
  ok(!canReset(store.brandState, store.provenance, applied), '#4808 canReset after an Apply: the brand just applied differs from nothing, so Reset is off');
  store.brandState.density = 'comfortable';
  store.rebuild();
  ok(canReset(store.brandState, store.provenance, applied), '#4808 canReset after an Apply: an edit back to the loaded values differs from the Apply, so Reset is on');
  ok(!canReset(store.brandState, store.provenance, null), '#4808 canReset with no Apply: measured against the provenance, as the web is');

  // The owner's decision (2026-12-03): after a reset the page and mode in view stay; only the values change back. Undo
  // reset keeps them too (`keepView`), while a load and Undo load still return to the first page and mode. Typed: the
  // Typography page and the dark mode, chosen before the reset. Mutation that fails here BY NAME: `resetToSaved` calling
  // `restoreInput` without `keepView` → `#4808 reset keeps the view`.
  store.initSession(structuredClone(shipped), { kind: 'example', id: 'aurora' });
  store.setPage('typography');
  store.setCurrentMode('dark');
  store.brandState.density = 'compact';
  store.rebuild();
  const kept = store.resetToSaved(null, 'Aurora');
  ok(store.page === 'typography' && store.currentMode === 'dark' && store.brandState.density === 'comfortable',
    `#4808 reset keeps the view: the page and mode stay, only the values change back (page ${store.page}, mode ${store.currentMode}, density ${store.brandState.density})`);
  store.restoreInput(kept!.input, kept!.provenance, kept!.lastGood, true);
  ok(store.page === 'typography' && store.currentMode === 'dark' && store.brandState.density === 'compact',
    `#4808 Undo reset keeps the view (page ${store.page}, mode ${store.currentMode}, density ${store.brandState.density})`);
  store.restoreInput(kept!.input, kept!.provenance, kept!.lastGood);
  ok(store.page === 'palettes' && store.currentMode === store.rp.modes[0],
    `#4808 Undo load still returns to the first page and mode (page ${store.page}, mode ${store.currentMode})`);

  // A file that holds no brand this build takes: back to the last load, as the web.
  ok(savedFrom(null) === null && savedFrom('{}') === null, '#4808 savedFrom: no brand, or not an object, is none');
  ok(savedFrom({ ...structuredClone(shipped), primary: { l: 'not a number' } }) === null, '#4808 savedFrom: a blob the engine refuses is none');
  ok(same(savedFrom(JSON.parse(JSON.stringify(applied))), applied), '#4808 savedFrom: a stored brand comes back as stored');
  // #5509: a file's brand `brandTheme` takes and the resolution refuses (an override on a ground, `test-build-verdict.mjs`'s
  // refused brand). Taken by `brandTheme` alone, Reset put it in and the store kept the brand before it on screen.
  // MUTATION: `savedFrom` back on `brandTheme` alone → `#5509 …`, by name.
  const halfTaken = { ...structuredClone(shipped), overrides: { light: { 'background.secondary': { palette: 'neutral', step: '200' } } } } as BrandInput;
  let themeTakes = true;
  try { brandTheme(structuredClone(halfTaken)); } catch { themeTakes = false; }
  store.loadInput(structuredClone(halfTaken), { kind: 'file' });
  ok(themeTakes && store.lastError !== null, `#5509 premise: the theme takes this brand and the store refuses it (${store.lastError})`);
  ok(savedFrom(halfTaken) === null, '#5509 a stored brand the store would refuse is no last save, so Reset returns to the last load');
  // And when that refused brand is also the last load (the file opened on it), Reset still returns to it: the levers as
  // the file holds them, the refusal still said, the screen on the last brand that resolved, and Undo offered.
  // MUTATION: `resetToSaved` handing `restoreInput` the baseline as its last good → `#5509 the file opened on …`, by name.
  store.initSession(structuredClone(shipped), { kind: 'example', id: 'aurora' });
  store.loadInput(structuredClone(halfTaken), { kind: 'file' });
  store.brandState.density = 'compact';
  store.rebuild();
  let threw: string | null = null;
  let undo: ReturnType<typeof store.resetToSaved> = null;
  try { undo = store.resetToSaved(savedFrom(halfTaken), 'Aurora'); } catch (e) { threw = (e as Error).message; }
  ok(threw === null && same(store.brandState, halfTaken) && store.lastError !== null && same(store.theme, brandTheme(structuredClone(shipped))) && undo !== null,
    `#5509 the file opened on a brand the store refuses: Reset puts its levers back without a throw, keeps the refusal and the last good theme, and offers Undo (threw ${threw?.slice(0, 60) ?? 'nothing'}, undo ${undo !== null})`);
  if (undo) store.restoreInput(undo.input, undo.provenance, undo.lastGood, true);
  ok(threw === null && store.brandState.density === 'compact', `#5509 and Undo reset brings the edit back (density ${store.brandState.density})`);
}

// ---- #5734 (owner option B): a setting edited in an added brand's mode is written to all of that brand's modes ---------
// docs/47 §2.16: a brand's modes hold the same non-color settings, and the engine refuses a brand whose modes differ.
// EXPECTED is typed here: the two mode names, each setting's path and value, and "the engine takes it" is `brandTheme`
// called directly. Every setting a page can set per mode is listed, through the page's own writer. Mutations that fail
// here BY NAME: `setModeLever` writing `mode` alone → `#5734 tempo: …`; `resolve` keeping the refused setting →
// `#5734 a refused setting leaves the working brand`; `resolve` putting an arrived brand's edits back too →
// `#5734 in a brand that arrived refused, a good setting stays`.
{
  const shipped = (exampleBrands as Record<string, BrandInput>).prism3;
  const [L, K] = ['brand-b-light', 'brand-b-dark'];
  const boot = (): void => store.initSession(structuredClone(shipped), { kind: 'example', id: 'prism3' });
  const takes = (): boolean => { try { brandTheme(structuredClone(store.brandState)); return true; } catch { return false; } };
  const levers = (m: string): unknown => (store.brandState.modeLevers as Record<string, unknown> | undefined)?.[m];
  /** Brand B's own settings as shipped, with `add` laid over them. */
  const SHIPPED = { families: { display: 'Instrument Serif', title: 'Instrument Serif' }, italicDefault: ['display', 'title'], weights: { max: 400 } };
  const over = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])]
    .map((k) => [k, b[k] === undefined ? a[k] : typeof b[k] === 'object' ? over((a[k] ?? {}) as Record<string, unknown>, b[k] as Record<string, unknown>) : b[k]]));
  const both = (add: Record<string, unknown>): boolean => same(levers(L), over(SHIPPED, add)) && same(levers(K), over(SHIPPED, add));
  boot();
  ok(both({}), `#5734 premise: Brand B's modes hold the settings restated here (${JSON.stringify([levers(L), levers(K)])})`);
  ok(same((store.brandState.customModes ?? []).map((m) => [m.name, m.brand]), [[L, 'brand-b'], [K, 'brand-b']]), '#5734 premise: Prism3 holds one added brand with two modes');
  // #5761 (owner: A): Italic styles in an added brand's mode is that brand's, in both its modes, and never the main brand's.
  // MUTATION: `setAddedBrandItalic` writing `typography.italicDefault` → every arm.
  {
    const main = JSON.stringify(store.brandState.typography ?? null);
    const list = (): unknown => [L, K].map((m) => (levers(m) as { italicDefault?: string[] } | undefined)?.italicDefault ?? null);
    const kept = (): boolean => JSON.stringify(store.brandState.typography ?? null) === main && takes();
    ok(T.addedBrandItalics('light') === null && T.addedBrandItalics('dark') === null && same([...T.addedBrandItalics(K)!], ['display', 'title']), '#5761 only an added brand has its own italics; Brand B reads its own');
    T.setAddedBrandItalic(K, 'label', true); store.rebuild();
    ok(same(list(), [['display', 'title', 'label'], ['display', 'title', 'label']]) && kept(), `#5761 Italic only on Label, from brand-b-dark: both its modes hold it, the main brand doesn't (${JSON.stringify(list())})`);
    for (const g of ['display', 'title', 'label']) T.setAddedBrandItalic(L, g, false);
    store.rebuild();
    ok(same(list(), [[], []]) && kept(), `#5761 all upright, as the main brand is: Brand B keeps a list of its own (${JSON.stringify(list())})`);
    T.setItalicStyle('display', 'only', new Set(), new Set()); store.rebuild();
    ok(same(list(), [[], []]) && takes() && same(store.brandState.typography!.italicDefault, ['display']), `#5761 the main brand then sets Display italic: Brand B stays upright (${JSON.stringify(list())})`);
    boot();
    for (const m of [L, K]) delete (levers(m) as { italicDefault?: string[] }).italicDefault;
    store.brandState.typography = { ...store.brandState.typography, italicDefault: ['display'] } as BrandInput['typography'];
    T.setAddedBrandItalic(L, 'label', false); store.rebuild();
    ok(same(list(), [null, null]), `#5761 a chip already on writes nothing: with no list of its own, Brand B keeps following (${JSON.stringify(list())})`);
    T.setAddedBrandItalic(L, 'display', false); store.rebuild();
    ok(same(list(), [[], []]) && takes() && same(store.brandState.typography!.italicDefault, ['display']), `#5761 upright where the main brand is italic: an empty list of its own (${JSON.stringify(list())})`);
    boot();
  }
  // A custom mode with no `brand` record is a brand of its own too (#5642): Add a mode wrote none, before Add a brand (#4472).
  // MUTATION: `addedBrandItalics` asking for `m.brand !== undefined` → both arms of each.
  {
    const older = structuredClone(shipped) as BrandInput;
    older.customModes = [...(older.customModes ?? []), { name: 'promo', base: 'light' }];
    const plain = structuredClone(older);
    older.modeLevers = { ...older.modeLevers, promo: { italicDefault: ['display'] } };
    const CASES: [string, () => string, string[]][] = [
      ['an older file’s custom mode with no settings', () => { store.initSession(structuredClone(plain), { kind: 'example', id: 'prism3' }); return 'promo'; }, []],
      ['an older file’s custom mode', () => { store.initSession(structuredClone(older), { kind: 'example', id: 'prism3' }); return 'promo'; }, ['display']],
    ];
    for (const [what, start, had] of CASES) {
      const m = start(), main = JSON.stringify(store.brandState.typography ?? null), b = JSON.stringify([levers(L), levers(K)]);
      const shown = [...(T.addedBrandItalics(m) ?? [])];
      ok(store.brandState.customModes!.find((c) => c.name === m)!.brand === undefined && T.addedBrandItalics(m) !== null && same(shown, had),
        `#5761 ${what}, with no brand record, reads its own italics (${JSON.stringify(T.addedBrandItalics(m) && shown)})`);
      T.setAddedBrandItalic(m, 'label', true); store.rebuild();
      const got = (levers(m) as { italicDefault?: string[] } | undefined)?.italicDefault ?? null;
      ok(same(got, [...had, 'label']) && JSON.stringify(store.brandState.typography ?? null) === main && JSON.stringify([levers(L), levers(K)]) === b && takes(),
        `#5761 ${what}: Italic only on Label is that brand’s alone (${JSON.stringify(got)})`);
    }
    boot();
  }
  const SETTINGS: [string, Record<string, unknown>, (m: string, on: boolean) => void][] = [
    ['tempo', { tempo: 'relaxed' }, (m, on) => D.setTempo(m, on ? 'relaxed' : undefined)],
    ['easing', { easings: { exit: 'linear' } }, (m, on) => D.setEasingRole(m, 'exit', on ? 'linear' : undefined)],
    ['shadow softness', { shadow: { softness: 1.7 } }, (m, on) => { D.setShadowSoftness(m, on ? 1.7 : undefined); }],
    ['shadow tint', { shadow: { tint: { hue: 12 } } }, (m, on) => { D.setShadowTint(m, 'hue', on ? 12 : undefined); }],
    ['density', { density: 'compact' }, (m, on) => S.setDensity(m, on ? 'compact' : undefined)],
    ['radius', { radius: 1.6 }, (m, on) => S.setRadiusScale(m, on ? 1.6 : undefined)],
    ['font family', { families: { body: 'Georgia' } }, (m, on) => T.setFamily(m, 'body', on ? 'Georgia' : undefined)],
    ['font weight', { weights: { strong: 800 } }, (m, on) => T.setWeightRole(m, 'strong', on ? 800 : undefined)],
    ['line height', { lineHeights: { normal: 'relaxed' } }, (m, on) => T.setRepoint(m, 'lineHeights', 'normal', on ? 'relaxed' : undefined)],
    ['letter spacing', { letterSpacings: { normal: 'wide' } }, (m, on) => T.setRepoint(m, 'letterSpacings', 'normal', on ? 'wide' : undefined)],
    ['heading size', { typeSizes: { title: { xl: 36 } } }, (m, on) => T.setSizePin(m, 'title', 'xl', on ? 36 : undefined)],
  ];
  for (const [name, want, set] of SETTINGS) for (const mode of [L, K]) {
    boot();
    const loaded = JSON.stringify(store.brandState);
    set(mode, true);
    store.rebuild();
    ok(both(want) && takes() && store.lastError === null && levers('dark') === undefined,
      `#5734 ${name}: set in ${mode}, both of the brand's modes hold it, the engine takes it, and Dark is untouched (${JSON.stringify([levers(L), levers(K)])}; ${store.lastError ?? 'no error'})`);
    set(mode, false);
    store.rebuild();
    ok(JSON.stringify(store.brandState) === loaded, `#5734 ${name}: Auto in ${mode} clears both, byte-identical to the brand as loaded`);
  }
  // Color differs per appearance, so it stays in the mode edited; and the file's own Dark is its own mode.
  boot();
  const twinColor = JSON.stringify([store.brandState.surfaces?.[K], store.brandState.overrides?.[K]]);
  const ownColor = JSON.stringify([store.brandState.surfaces?.[L], store.brandState.overrides?.[L]]);
  setSurfaceBase(L, '100');
  setRoleOverride(L, 'border.primary', 'neutral', '500');
  ok(JSON.stringify([store.brandState.surfaces?.[L], store.brandState.overrides?.[L]]) !== ownColor && JSON.stringify([store.brandState.surfaces?.[K], store.brandState.overrides?.[K]]) === twinColor,
    '#5734 color: a surface and a role set in brand-b-light leave brand-b-dark as it was');
  boot();
  D.setTempo('dark', 'relaxed');
  ok(same(levers('dark'), { tempo: 'relaxed' }) && both({}), "#5734 a setting in the main brand's Dark stays in Dark");

  // A setting the engine still refuses (radius 5, over its limit of 2) says so and leaves the working brand.
  boot();
  D.setTempo(L, 'snappy'); store.rebuild();
  const good = JSON.stringify(store.brandState);
  S.setRadiusScale(K, 5); store.rebuild();
  ok(/radius 5 is out of range/.test(store.lastError ?? '') && JSON.stringify(store.brandState) === good, `#5734 a refused setting leaves the working brand, and the refusal is still said (${store.lastError})`);
  D.setTempo('light', 'relaxed'); store.rebuild();
  ok(store.lastError === null && store.lastGoodInput.motionPersonality?.tempo === 'relaxed', '#5734 after a refusal in the added brand, the main brand\'s next edit lands');

  // In a brand that arrived holding a refused value, which stays as it arrived, a good setting is kept beside it.
  boot();
  store.setPath(store.brandState, 'radiusScale', 9); store.restoreInput(store.brandState, store.provenance, store.lastGoodInput);
  D.setTempo(L, 'snappy'); store.rebuild();
  ok(store.lastError !== null && both({ tempo: 'snappy' }), '#5734 in a brand that arrived refused, a good setting stays');
  store.setPath(store.brandState, 'radiusScale', 1); store.rebuild();
  ok(store.lastError === null && both({ tempo: 'snappy' }) && same(store.lastGoodInput, store.brandState), '#5734 once the other edit is fixed, the setting lands with it');

  // Two added brands: a setting reaches the brand it is made in and no other. Brand C is Brand B's modes under new names,
  // so the engine takes it. Mutation that fails here BY NAME: `setModeLever` writing every added brand's modes
  // (`m.brand !== undefined`) → `#5734 two added brands, …`.
  const [CL, CK] = ['brand-c-light', 'brand-c-dark'];
  const twoBrands = structuredClone(shipped) as BrandInput & Record<string, unknown>;
  twoBrands.customModes = [...twoBrands.customModes!, { name: CL, base: 'light', brand: 'brand-c' }, { name: CK, base: 'dark', brand: 'brand-c' }];
  for (const per of Object.values(twoBrands) as Record<string, unknown>[])
    if (per && typeof per === 'object' && !Array.isArray(per)) for (const [b, c] of [[L, CL], [K, CK]]) if (b in per) per[c] = structuredClone(per[b]);
  const bootTwo = (): void => store.initSession(structuredClone(twoBrands), { kind: 'file' });
  bootTwo();
  ok(both({}) && [CL, CK].every((m) => same(levers(m), SHIPPED) && store.rp.modes.includes(m)), '#5734 premise: a second added brand resolves beside Brand B, with the same settings');
  for (const [name, want, set] of SETTINGS) for (const [mode, own, other] of [[K, [L, K], [CL, CK]], [CL, [CL, CK], [L, K]]] as const) {
    bootTwo();
    set(mode, true);
    store.rebuild();
    ok(own.every((m) => same(levers(m), over(SHIPPED, want))) && other.every((m) => same(levers(m), SHIPPED)) && store.lastError === null,
      `#5734 two added brands, ${name}: set in ${mode}, it reaches that brand's modes and leaves the other brand as it was (${JSON.stringify([...own, ...other].map(levers))}; ${store.lastError ?? 'no error'})`);
  }

  // Reset and its Undo each move both modes in one step.
  boot();
  D.setTempo(L, 'snappy'); store.rebuild();
  const undo = store.resetToSaved(null, 'Prism3');
  ok(undo !== null && both({}), '#5734 one Reset takes the setting out of both modes');
  store.restoreInput(undo!.input, undo!.provenance, undo!.lastGood, true);
  ok(both({ tempo: 'snappy' }), '#5734 one Undo reset puts it back in both');
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
