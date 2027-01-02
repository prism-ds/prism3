/**
 * Color › Surfaces & fills' writes (UI redesign S4c), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-fills-input.ts
 *
 * `src/state/fills-input.ts` holds every edit the page makes to the working brand. S4a moved them there
 * unchanged and proved them by driving the page against the legacy one. S4c adds two things a DOM-free test
 * can hold by name before the browser suites run:
 *   1. THE FIELDS ROWS (owner decision Q29, #1962): one row for every `field.*` role the engine emits, page
 *      and inverse, each drawing on the palette the engine derives it from, each writing a plain override in
 *      the mode it is handed and nowhere else, and the engine resolving the role to the pick.
 *   2. WHICH SURFACES A PREVIEWED MODE SHOWS (Q22): `surfaceSourceOf`, the one place the page decides which
 *      `surfaces` key its single set of controls reads and writes, and whether it may write at all; and the
 *      token each control names, against the engine's own `GROUND_INPUT`.
 *   3. THE SCRIM'S READ-OUT: the primitive and opacity its read-only row prints, per mode.
 * S4d (owner decisions Q44 to Q50) adds:
 *   4. A HOME FOR EVERY ROLE (Q20, Q49): every Surfaces & fills role the emission carries is a row, one of the
 *      grounds the Background fills controls set (six since S4e: the four tiers are levers, #1972), or read-only
 *      by a reason this test declares literally (the washes, the focus rings waiting on #1966). Q49's list is written
 *      out by family, so a dropped row fails by its role.
 *   5. THE NEW ROWS' PALETTES AND WRITES: as (1), for each of them, in light and dark.
 *   6. THE ICON LOCK (Q50): paired, each icon row is locked to its text twin, by the engine's own rule restated
 *      here, and the engine is shown to carry an edit on that twin to the icon (#1968), so "Follows" is true;
 *      Unpair writes `iconContrast: '3:1'` and nothing else, and unlocks every row, the nineteen the engine carries
 *      from their text included (#2588, Q271.1 A); re-pairing clears every
 *      icon override (Q52), and the confirm's body is singular for one override, plural otherwise (Q60).
 *   7. THE PAGE PICKER (Q45): each of its choices writes byte for byte what the select's option wrote.
 * S4e (#1972, the engine's #1987) adds:
 *   8. THE BACKGROUND TIERS: each control writes its `surfaces.<mode>` input (a literal), never an override, and
 *      the engine resolves the tier to the step written (the emission's hex); Auto clears it byte for byte; an
 *      override on a tier is still refused; and a Secondary pick re-derives a floor-gated role against it.
 *   9. THE FLOOR'S AUTO LABEL names the engine's floor (`foreground.brand.against`, resolved here with the
 *      brand's `floorStep` removed), saying it follows `background.secondary` only when the floor IS that tier's
 *      step: literal labels, ladder-end Pages in Light and Dark, and a sweep of every Page choice per brand.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). The role list is read from the COMMITTED EMISSION
 * (`packages/engine/out/prism3.tokens.json`), never from the module, and is also written out here as a
 * literal, so a row dropped from the module and a role dropped from the engine each fail by name. The palette
 * each role draws on is read from the emission's own alias, in light and in dark. An expected write is a
 * literal typed here. "The engine takes it" is the engine's own `brandTheme`, and "it resolves to the pick" is
 * the engine's own `resolveAllModes`, compared with the emitted hex of the step picked. A cleared edit is held
 * against the brand as it was loaded, serialized, so pruning is checked byte for byte. The mode rules in (2)
 * are literals, one per built-in mode and one custom mode.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { addBrandAsModes, brandTheme, type BrandInput, GROUND_INPUT, resolveAllModes, toDesignMd } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as F from './src/state/fills-input';
import { groundHexer, rolePairs } from './src/state/contrast-pairs';
import { groundStepsOf } from './src/state/floor-refusal';
import * as CF from './src/state/contrast-fixes';
import { addBrandCopy } from './src/state/file-brands';
import * as P from './src/state/palette-input';
import { validateDesignMd, importErrorText } from './src/state/start-input';

let executed = 0, failed = 0;
/** Whether a rename was taken (`renameBrandColor` returns why not, #6145). */
const renamed = (i: number, to: string): boolean => P.renameBrandColor(i, to) === null;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const tokens = JSON.parse(readFileSync(join(REPO, 'packages/engine/out/prism3.tokens.json'), 'utf8'));
const ROOT = Object.keys(tokens).find((k) => !k.startsWith('$'))!;
/** The default theme without Brand B (#1729), its custom mode: these fixtures write per-mode levers and compare the
 *  whole per-mode map, and they build every mode they use themselves. Brand B's own cascade is test-brand-input's. */
const withoutBrandB = (b: BrandInput): BrandInput => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(b);
  // Brand B's own surfaces (its snapshot of light's, #1946) go with it: no mode reads them once it is gone.
  const { 'brand-b-light': _s, 'brand-b-dark': _sd, ...surfaces } = (rest.surfaces ?? {}) as Record<string, unknown>;
  // And its own subtle-tint overrides (#4604 Q1 A), which name its ramps.
  const { 'brand-b-light': _o, 'brand-b-dark': _od, ...overrides } = (rest.overrides ?? {}) as Record<string, unknown>;
  return { ...rest, ...(rest.surfaces ? { surfaces: surfaces as BrandInput['surfaces'] } : {}), ...(rest.overrides ? { overrides: overrides as BrandInput['overrides'] } : {}), brandColors: (rest.brandColors ?? []).filter((c) => !c.name.startsWith('brand-b-')) };
};
/** And without the owner's #4604 refinements (its light tint overrides, and Hover fill None), for the same reason:
 *  these fixtures compare the whole override map, so they start from none, on the default wash. */
const withoutRefinements = (b: BrandInput): BrandInput => { const { overrides: _o, outlineInteraction: _i, ...rest } = b; return rest as BrandInput; };
/** And opted in to subtle inks (#5185 slice B): they are off by default, and this file's rows include the twenty subtle-ink
 *  rows, whose writes and icon locks it checks. The shipped Prism3 brand stays off; section 4 asserts that. */
const prism3 = { ...withoutRefinements(withoutBrandB((exampleBrands as Record<string, BrandInput>).prism3)), statusSubtleInks: true } as BrandInput;
const PRISTINE = JSON.stringify(prism3);
const reset = (input: BrandInput = prism3): void => store.initSession(structuredClone(input), { kind: 'example', id: 'prism3' });
const pristine = (): boolean => JSON.stringify(store.brandState) === PRISTINE;
const takes = (): boolean => { try { brandTheme(structuredClone(store.brandState)); return true; } catch { return false; } };
/** The engine's resolution of `role` in `mode`, from the working brand as it stands. */
const resolved = (role: string, mode: string): { path?: string; hex?: string } | undefined =>
  (resolveAllModes(brandTheme(structuredClone(store.brandState))).find((m) => m.mode === mode)?.roles as Record<string, { path?: string; hex?: string } | undefined>)?.[role];

// ── 1. the Fields rows ────────────────────────────────────────────────────────────────────────────────
console.log('\n1. Fields rows (owner decision Q29; oracle: packages/engine/out/prism3.tokens.json)');
/** Every leaf under `node`, as role paths, with its emitted light alias and its dark one. */
const leaves = (node: unknown, path: string[], out: Array<{ role: string; light: string; dark: string }>): void => {
  if (!node || typeof node !== 'object') return;
  const n = node as Record<string, unknown>;
  if ('$value' in n) {
    const ext = (n.$extensions as { prism3?: { modes?: Record<string, { $value?: string }> } } | undefined)?.prism3;
    out.push({ role: path.join('.'), light: String(n.$value), dark: String(ext?.modes?.dark?.$value ?? '') });
    return;
  }
  for (const [k, v] of Object.entries(n)) if (!k.startsWith('$')) leaves(v, [...path, k], out);
};
const emittedFields: Array<{ role: string; light: string; dark: string }> = [];
leaves(tokens[ROOT].color.field, ['field'], emittedFields);
leaves(tokens[ROOT].color.inverse?.field, ['inverse', 'field'], emittedFields);
/** The eight, literally: `field.fill` and the seven that had no editor before Q29. */
const EXPECT_FIELD_ROLES = ['field.fill', 'field.border.rest', 'field.border.hover', 'field.placeholder',
  'inverse.field.fill', 'inverse.field.border.rest', 'inverse.field.border.hover', 'inverse.field.placeholder'];
/** The text caret (#5564) follows `text.primary`, its override included, so it has no row of its own: read-only, below. */
const CARET_ROLES = ['field.caret', 'inverse.field.caret'];
const rowRoles = F.FIELD_ROWS.map((r) => r.role);
ok(emittedFields.length === EXPECT_FIELD_ROLES.length + CARET_ROLES.length && [...EXPECT_FIELD_ROLES, ...CARET_ROLES].every((r) => emittedFields.some((e) => e.role === r)),
  `the emission's field roles are the eight this test names and the two carets (read ${emittedFields.map((e) => e.role).join(', ')})`);
const editable = emittedFields.filter((e) => !CARET_ROLES.includes(e.role));
const noRow = editable.filter((e) => rowRoles.filter((r) => r === e.role).length !== 1).map((e) => e.role);
ok(noRow.length === 0, `every emitted field role but the carets has exactly one Fields row${noRow.length ? ` — no row, or more than one: ${noRow.join(', ')}` : ''}`);
const strays = rowRoles.filter((r) => !emittedFields.some((e) => e.role === r));
ok(strays.length === 0, `every Fields row names an emitted role${strays.length ? ` — not emitted: ${strays.join(', ')}` : ''}`);
const missingLiteral = EXPECT_FIELD_ROLES.filter((r) => !rowRoles.includes(r));
ok(missingLiteral.length === 0, `the Fields rows carry each of the eight${missingLiteral.length ? ` — missing: ${missingLiteral.join(', ')}` : ''}`);
// The palette: each role's emitted alias, in light and dark, is a neutral step or the transparent primitive.
reset();
const nPal = store.theme.roleToPalette.neutral;
for (const e of editable) {
  const row = F.FIELD_ROWS.find((r) => r.role === e.role);
  const fromNeutral = (v: string): boolean => new RegExp(`^\\{${ROOT}\\.core\\.palette\\.(${nPal}\\.[0-9]+|transparent)\\}$`).test(v);
  ok(fromNeutral(e.light) && fromNeutral(e.dark) && !!row && F.paletteOf(row) === nPal,
    `${e.role}: the engine derives it from ${nPal} (light ${e.light}, dark ${e.dark}), and its row picks ${nPal} steps (${row ? F.paletteOf(row) : 'no row'})`);
}
// A transparent fill is marked so: its swatch draws on the checkerboard (#5479), and a step is judged by its ink.
ok(JSON.stringify(F.FIELD_ROWS.filter((r) => r.transparent).map((r) => [r.role, r.transparent])) === JSON.stringify([
  ['field.fill', { ink: 'text.primary', floor: 4.5 }],
  ['inverse.field.fill', { ink: 'inverse.text.primary', floor: 4.5 }],
]), 'the two field fills are the transparent rows: judged by text.primary on the page, and by inverse.text.primary on the band, each at 4.5:1');

// The writes: each row, in light and in dark, to neutral 300 and back to Auto.
const STEP = '300';
const hex300 = String(tokens[ROOT].core.palette[nPal][STEP].$value).toLowerCase();
for (const role of EXPECT_FIELD_ROLES) {
  const row = F.FIELD_ROWS.find((r) => r.role === role);
  if (!row) { ok(false, `${role}: no Fields row to write through`); continue; }
  for (const mode of ['light', 'dark'] as const) {
    const other = mode === 'light' ? 'dark' : 'light';
    reset();
    const before = resolved(role, other);
    F.setRowOverride(mode, row, STEP);
    const want = { [mode]: { [role]: { palette: 'neutral', step: '300' } } };
    ok(JSON.stringify(store.brandState.overrides) === JSON.stringify(want),
      `${role} in ${mode}: the row writes overrides ${JSON.stringify(want)} (wrote ${JSON.stringify(store.brandState.overrides)})`);
    const got = takes() ? resolved(role, mode) : undefined;
    ok(!!got && got.path === `${ROOT}.core.palette.neutral.300` && got.hex?.toLowerCase() === hex300,
      `${role} in ${mode}: the engine takes it and resolves the role to neutral 300, the emitted ${hex300} (resolved ${got?.path} ${got?.hex})`);
    const after = resolved(role, other);
    ok(JSON.stringify(after) === JSON.stringify(before), `${role} in ${mode}: ${other} resolves as before (${before?.path} → ${after?.path})`);
    F.setRowOverride(mode, row, undefined);
    ok(pristine(), `${role} in ${mode}: Auto leaves the brand byte-identical to the one loaded (overrides ${JSON.stringify(store.brandState.overrides)})`);
  }
}
// Two rows at once, in two modes: each lands in its own mode, and clearing one leaves the other.
reset();
F.setRowOverride('light', F.FIELD_ROWS.find((r) => r.role === 'field.border.rest')!, '600');
F.setRowOverride('dark', F.FIELD_ROWS.find((r) => r.role === 'inverse.field.placeholder')!, '200');
ok(JSON.stringify(store.brandState.overrides) === JSON.stringify({ light: { 'field.border.rest': { palette: 'neutral', step: '600' } }, dark: { 'inverse.field.placeholder': { palette: 'neutral', step: '200' } } }),
  `a Light and a Dark field edit each land in their own mode (${JSON.stringify(store.brandState.overrides)})`);
F.setRowOverride('light', F.FIELD_ROWS.find((r) => r.role === 'field.border.rest')!, undefined);
ok(JSON.stringify(store.brandState.overrides) === JSON.stringify({ dark: { 'inverse.field.placeholder': { palette: 'neutral', step: '200' } } }),
  `clearing the Light one prunes Light and keeps Dark's (${JSON.stringify(store.brandState.overrides)})`);

// No link row (owner decision Q28, #1961): links are edited on Interactive only.
const linkRows = [...F.FOREGROUND_ROWS, ...F.FILL_ROWS, ...F.TEXT_ROWS, ...F.BORDER_ROWS, ...F.ICON_ROWS, ...F.FIELD_ROWS].filter((r) => r.role.split('.').includes('link')).map((r) => r.role);
ok(linkRows.length === 0, `no Surfaces & fills row edits a link role${linkRows.length ? ` — link rows: ${linkRows.join(', ')}` : ''}`);

// ── 2. which surfaces the previewed mode shows (Q22) ─────────────────────────────────────────────────
console.log('\n2. Surfaces: the previewed mode\'s key, editable in Light, Dark and a custom mode, never in a derived one (owner decisions Q22, O3 C)');
reset({ ...structuredClone(prism3), customModes: [{ name: 'night', base: 'dark' }, { name: 'paper', base: 'light' }] } as BrandInput);
// `source` is the `surfaces.<key>` the controls read and the mode whose roles they show; `family` the unset page's
// fallback. A custom mode reads its own key (#1946: it is a snapshot, rendered from `surfaces.<name>`, never its base's).
const MODE_RULE: Array<[string, { source: string; family: string; editable: boolean }]> = [
  ['light', { source: 'light', family: 'light', editable: true }], ['dark', { source: 'dark', family: 'dark', editable: true }],
  ['hc-light', { source: 'light', family: 'light', editable: false }], ['hc-dark', { source: 'dark', family: 'dark', editable: false }],
  ['wireframe', { source: 'light', family: 'light', editable: false }],
  ['night', { source: 'night', family: 'dark', editable: true }], ['paper', { source: 'paper', family: 'light', editable: true }],   // #4274, O3 C
];
for (const [mode, want] of MODE_RULE) {
  const got = F.surfaceSourceOf(mode);
  ok(JSON.stringify(got) === JSON.stringify(want), `previewing ${mode}, the surface controls show ${want.source}'s surfaces, ${want.editable ? 'editable' : 'read-only'} (got ${JSON.stringify(got)})`);
}
// #4472 phase 3: an added brand's high contrast shows the surfaces of that brand's own light or dark, read-only; a brand
// with no dark has none to show, so its HC dark shows the appearance's defaults. Mutation: the generated branch dropped
// from `surfaceSourceOf` → `previewing two-hc-dark …` shows light's surfaces.
{
  reset({ ...structuredClone(prism3), customModes: [{ name: 'two-light', base: 'light', brand: 'two' }, { name: 'two-dark', base: 'dark', brand: 'two' }, { name: 'one-light', base: 'light', brand: 'one' }] } as BrandInput);
  store.rebuild();
  const RULE: Array<[string, { source: string; family: string; editable: boolean }]> = [
    ['two-hc-light', { source: 'two-light', family: 'light', editable: false }], ['two-hc-dark', { source: 'two-dark', family: 'dark', editable: false }],
    ['one-hc-light', { source: 'one-light', family: 'light', editable: false }], ['one-hc-dark', { source: 'one-hc-dark', family: 'dark', editable: false }],
  ];
  for (const [mode, want] of RULE) ok(JSON.stringify(F.surfaceSourceOf(mode)) === JSON.stringify(want), `#4472 previewing ${mode}, the surface controls show ${want.source}'s surfaces, read-only (got ${JSON.stringify(F.surfaceSourceOf(mode))})`);
}
// #5792: high contrast dark is drawn from dark and measured on its own step, the raised panel's, so the contrast floor's
// row names that step. It is dark's step too until a brand moves its dark page, as here; high contrast light shares
// light's and reads as light does. Oracle: the steps as literals. Mutation: `floorModeOf` returning `source` → the hc-dark
// line fails by name.
{
  reset({ ...structuredClone(prism3), surfaces: { dark: { base: 950 } } } as BrandInput); store.rebuild();
  for (const [mode, from, floor] of [['dark', 'dark', '900'], ['hc-dark', 'hc-dark', '850'], ['hc-light', 'light', '050']] as const) {
    const got = [F.floorModeOf(mode), F.floorAutoShortLabel(F.floorModeOf(mode))];
    ok(got[0] === from && got[1] === `Automatic · neutral ${floor}`, `#5792 previewing ${mode}, the contrast floor reads "Automatic · neutral ${floor}" (got ${JSON.stringify(got)})`);
  }
}
// #1946: a custom mode's controls show what the engine renders for it, its own copied surfaces, not its source's live
// ones. Oracle: the engine's resolution of the custom mode, and the copied input, both read before light moves.
{
  reset({ ...structuredClone(prism3), surfaces: { light: { base: 50 } } } as BrandInput);
  const name = `${addBrandCopy('Prism3')}-light`;
  store.rebuild();
  const copied = JSON.stringify(store.brandState.surfaces?.[name]);
  const engineBg = resolved('background.primary', name)?.hex;
  F.setSurfaceBase('light', '200');
  store.rebuild();
  const lightBg = resolved('background.primary', 'light')?.hex;
  const { source } = F.surfaceSourceOf(name);
  const shownInput = JSON.stringify(store.brandState.surfaces?.[source]);
  const shownBg = F.rolesIn(source)['background.primary']?.hex;
  ok(lightBg !== engineBg && resolved('background.primary', name)?.hex === engineBg, `#1946: light's new page (${lightBg}) is not the custom mode's (${engineBg}) after the edit (the edit is real)`);
  ok(shownInput === copied && shownBg === engineBg,
    `#1946: after light's page moves, the fills panel for ${name} shows ${name}'s copied page, not light's new one (input ${shownInput}, want ${copied}; swatch ${shownBg}, want ${engineBg})`);
}
// #4274 (owner decision O3 C): a custom mode's surfaces are edited where they are shown. Every surface write, made for the
// mode the controls say they show, lands on that mode's own key and moves only its grounds. Oracle: the values typed
// here, and the engine's own resolution of each mode before and after.
{
  reset({ ...structuredClone(prism3), customModes: [{ name: 'night', base: 'dark' }] } as BrandInput);
  const others = (): string => JSON.stringify(['light', 'dark'].map((m) => [store.brandState.surfaces?.[m] ?? null, resolved('background.primary', m)?.hex, resolved('inverse.background.primary', m)?.hex]));
  const before = others();
  const nightWas = resolved('background.primary', 'night')?.hex;
  const { source } = F.surfaceSourceOf('night');
  F.setSurfaceBase(source, '850');
  F.setSurfaceTier(source, 'secondary', '900');
  F.setSurfaceFloor(source, '900');
  F.setBandStep(source, '100');
  F.setInverseTier(source, 'inverseSecondary', store.theme.roleToPalette.neutral, '200');
  store.rebuild();
  ok(store.lastError === null && JSON.stringify(store.brandState.surfaces?.night) === JSON.stringify({ base: 850, secondary: 900, floorStep: 900, inverseBase: 100, inverseSecondary: 200 }),
    `#4274: a custom mode's page, tier, floor and inverse edits are written to its own surfaces, and the engine takes them (${store.lastError ?? JSON.stringify(store.brandState.surfaces?.night)})`);
  const stepHexOf = (k: string): string | undefined => store.theme.palettes.find((p) => p.palette === store.theme.roleToPalette.neutral)?.steps.find((s) => s.key === k)?.hex;
  ok(resolved('background.primary', 'night')?.hex === stepHexOf('850') && resolved('background.primary', 'night')?.hex !== nightWas && resolved('inverse.background.primary', 'night')?.hex === stepHexOf('100'),
    `#4274: the custom mode draws the page and the inverse that were picked (page ${nightWas} -> ${resolved('background.primary', 'night')?.hex}, inverse ${resolved('inverse.background.primary', 'night')?.hex})`);
  ok(others() === before, `#4274: and Light and Dark keep their surfaces and their colors (${others()})`);
}
// #1946: a refused floor on a custom mode's own surfaces reads in the studio's words, naming the mode.
{
  reset();
  Object.assign(store.brandState, { customModes: [{ name: 'paper', base: 'light' }], surfaces: { light: { base: 'white' }, paper: { floorStep: 400 } } });
  store.rebuild();
  ok(store.lastError === 'The contrast floor has to match a page background in paper. Choose 050 or 100, or return to Automatic.',
    `#1946: a floor refusal on surfaces.<custom>.floorStep reads in the studio's words (read ${JSON.stringify(store.lastError)})`);
}
// The writes the controls make for the mode they are handed: that mode's key, nothing else.
reset();
F.setSurfaceBase('dark', '100');
F.setSurfaceFloor('dark', '050');
F.setBandStep('dark', '800');
ok(JSON.stringify(store.brandState.surfaces?.dark) === JSON.stringify({ base: 100, floorStep: 50, inverseBase: 800 })
  && JSON.stringify(store.brandState.surfaces?.light) === JSON.stringify(prism3.surfaces?.light),
  `Dark's Page, Contrast floor and Inverse band step write surfaces.dark, and surfaces.light stays as loaded (${JSON.stringify(store.brandState.surfaces)})`);
F.setSurfaceBase('light', 'white');
F.setBandPalette('light', 'primary');
ok(JSON.stringify(store.brandState.surfaces?.light) === JSON.stringify({ base: 'white', inverseBase: { palette: 'primary', step: Number(F.stepsOf('primary').at(-1)) } }),
  `Light's Page and Inverse band palette write surfaces.light, the band seeded at primary's darkest step (${JSON.stringify(store.brandState.surfaces?.light)})`);
ok(JSON.stringify(store.brandState.surfaces?.dark) === JSON.stringify({ base: 100, floorStep: 50, inverseBase: 800 }), 'and leave surfaces.dark as it was');
ok(takes(), 'the engine takes the brand with both modes\' surfaces set');

// The token each surface control names (the owner's direction for S4c: the lever names what it sets).
// Oracle: the engine's own `GROUND_INPUT` (which `surfaces.<mode>` field declares which ground), and the
// engine's resolution: a written page or band moves exactly the role the control names.
const fieldOf = Object.fromEntries(Object.entries(GROUND_INPUT).map(([role, field]) => [field, role]));
ok(F.SURFACE_TOKENS.base === fieldOf.base && F.SURFACE_TOKENS.inverseBase === fieldOf.inverseBase,
  `the Page control names ${fieldOf.base} and the Inverse band ${fieldOf.inverseBase}, the grounds the engine declares for surfaces.<mode>.base and .inverseBase (named ${F.SURFACE_TOKENS.base}, ${F.SURFACE_TOKENS.inverseBase})`);
reset();
const pageBefore = resolved(F.SURFACE_TOKENS.base, 'dark')?.path, bandBefore = resolved(F.SURFACE_TOKENS.inverseBase, 'dark')?.path;
F.setSurfaceBase('dark', '850');
F.setBandStep('dark', '100');
const pageAfter = resolved(F.SURFACE_TOKENS.base, 'dark')?.path, bandAfter = resolved(F.SURFACE_TOKENS.inverseBase, 'dark')?.path;
ok(pageAfter === `${ROOT}.core.palette.neutral.850` && pageBefore !== pageAfter, `writing Dark's Page to neutral 850 moves ${F.SURFACE_TOKENS.base} in Dark to it (${pageBefore} → ${pageAfter})`);
ok(bandAfter === `${ROOT}.core.palette.neutral.100` && bandBefore !== bandAfter, `writing Dark's Inverse band to neutral 100 moves ${F.SURFACE_TOKENS.inverseBase} in Dark to it (${bandBefore} → ${bandAfter})`);

// ── 3. the scrim's read-out ───────────────────────────────────────────────────────────────────────────
console.log('\n3. The scrim row: read-only, its primitive and opacity per mode (oracle: the emission)');
reset();
const scrimLeaf = tokens[ROOT].color.scrim.default;
for (const mode of ['light', 'dark', 'hc-light', 'hc-dark']) {
  // The emission's alias for the mode, and that primitive's own `alpha`, as the expectation.
  const alias = String(mode === 'light' ? scrimLeaf.$value : scrimLeaf.$extensions.prism3.modes[mode].$value).slice(1, -1).replace(`${ROOT}.`, '');
  const [, , pal, step] = alias.split('.');
  const alpha = tokens[ROOT].core.palette[pal]?.[step]?.$extensions?.prism3?.alpha;
  const want = { primitive: `${pal} ${step}`, opacity: Math.round(alpha * 100) };
  const r = F.rolesIn(mode)[F.SCRIM_ROLE];
  const got = r ? F.washReadOf(r) : null;
  ok(typeof alpha === 'number' && JSON.stringify(got) === JSON.stringify(want), `${mode}: the scrim reads out ${want.primitive} at ${want.opacity}%, the emission's ${alias} (read ${JSON.stringify(got)})`);
}


// #3050 (owner Q825 B): Scrim strength. Strong writes `scrimStrength: 'strong'` and nothing else, and the row reads out
// the step it gives each mode; Standard writes 'standard' and reads out today's steps. The steps are literals typed
// from the decision, not read off the engine's table.
reset();
F.setScrimStrength('strong');
store.rebuild();
ok(JSON.stringify(store.brandState) === JSON.stringify({ ...prism3, scrimStrength: 'strong' }) && F.brandScrimStrength() === 'strong',
  `#3050: Strong writes scrimStrength "strong" and nothing else (${JSON.stringify(store.brandState.scrimStrength)})`);
const scrimReads = (): string => ['light', 'dark', 'hc-light', 'hc-dark'].map((m) => { const r = F.rolesIn(m)[F.SCRIM_ROLE]; const w = r ? F.washReadOf(r) : null; return w ? `${w.primitive} ${w.opacity}` : 'none'; }).join(' / ');
ok(scrimReads() === 'black-alpha 80 80 / black-alpha 80 80 / black-alpha 90 90 / black-alpha 90 90',
  `#3050: under Strong the scrim row reads out black-alpha 80 / 80 / 90 / 90 (read ${scrimReads()})`);
F.setScrimStrength('standard');
store.rebuild();
ok(store.brandState.scrimStrength === 'standard' && scrimReads() === 'black-alpha 40 40 / black-alpha 60 60 / black-alpha 60 60 / black-alpha 70 70',
  `#3050: Standard writes "standard" and the row reads out black-alpha 40 / 60 / 60 / 70 (read ${scrimReads()})`);
reset();
ok(F.brandScrimStrength() === 'standard', `#3050: a brand without the lever reads as Standard (${F.brandScrimStrength()})`);

// #3339 (owner C): Controls sit on. "The page only" writes `interactiveGround: 'page'` and nothing else, and the light
// field border reads one step lighter, measured on the page (neutral.450 → neutral.400 for this brand, the step the
// build PR measured, typed here); "Every surface" writes 'floor' and reads today's step; an unset brand reads as floor.
const fieldStep = (m: string): string => String(F.rolesIn(m)['field.border.rest']?.path ?? 'none').split('.').slice(-2).join('.');
reset();
F.setInteractiveGround('page');
store.rebuild();
ok(JSON.stringify(store.brandState) === JSON.stringify({ ...prism3, interactiveGround: 'page' }) && F.brandInteractiveGround() === 'page',
  `#3339: The page only writes interactiveGround "page" and nothing else (${JSON.stringify(store.brandState.interactiveGround)})`);
const hcPage = `${fieldStep('hc-light')} ${fieldStep('hc-dark')}`;
ok(fieldStep('light') === 'neutral.400', `#3339: under The page only the light field border reads neutral.400 (read ${fieldStep('light')})`);
F.setInteractiveGround('floor');
store.rebuild();
ok(store.brandState.interactiveGround === 'floor' && fieldStep('light') === 'neutral.450',
  `#3339: Every surface writes "floor" and the light field border reads neutral.450 (read ${fieldStep('light')})`);
ok(`${fieldStep('hc-light')} ${fieldStep('hc-dark')}` === hcPage, `#3339: high contrast reads the same field border under either setting (page ${hcPage}, floor ${fieldStep('hc-light')} ${fieldStep('hc-dark')})`);
reset();
ok(F.brandInteractiveGround() === 'floor', `#3339: a brand without the setting reads as Every surface (${F.brandInteractiveGround()})`);


// ── 4. S4d: every Surfaces & fills role has a home (owner decisions Q20, Q49, Q50) ─────────────────────
console.log('\n4. Every Surfaces & fills role is a row, a lever, or read-only by a declared reason (oracle: the emission)');
/** Every row the page draws, as the module lists them. */
const ALL_ROWS = [...F.FOREGROUND_ROWS, ...F.FILL_ROWS, ...F.TEXT_ROWS, ...F.BORDER_ROWS, ...F.ICON_ROWS, ...F.FIELD_ROWS];
/** The page's families, literally (Surfaces & fills' share of the emitted color tree), and the link families
 *  that are Interactive's, not this page's (Q28). */
const FILLS_FAMILIES = ['text', 'icon', 'background', 'foreground', 'border', 'scrim', 'veil', 'field'];
const INTERACTIVES = /^(inverse\.)?(text|icon)\.link\./;
const emittedFills: Array<{ role: string; light: string; dark: string }> = [];
for (const fam of FILLS_FAMILIES) {
  leaves(tokens[ROOT].color[fam], [fam], emittedFills);
  leaves(tokens[ROOT].color.inverse?.[fam], ['inverse', fam], emittedFills);
}
/** The twenty subtle inks (#5185 slice B), literal: opt-in, so the shipped Prism3 emission carries none of them. Their
 *  rows are drawn only for a brand that opts in (`row` returns null for a role the mode lacks), so their oracle is the
 *  engine's own build of this file's opted-in fixture, read the same way, with the alias the DTCG tree would write. */
const SUBTLE_INKS = ['', 'inverse.'].flatMap((g) => ['text', 'icon'].flatMap((f) => ['brand', 'success', 'warning', 'danger', 'info'].map((st) => `${g}${f}.${st}-subtle`)));
const shippedSubtle = emittedFills.filter((e) => SUBTLE_INKS.includes(e.role)).map((e) => e.role);
ok(SUBTLE_INKS.length === 20 && shippedSubtle.length === 0, `#5185 B: the shipped Prism3 emission carries no subtle ink (carries ${shippedSubtle.join(', ') || 'none'})`);
{
  const on = resolveAllModes(brandTheme(structuredClone(prism3)));
  const at = (mode: string, role: string): string | undefined => (on.find((m) => m.mode === mode)?.roles as Record<string, { path?: string } | undefined>)?.[role]?.path;
  const missing = SUBTLE_INKS.filter((r) => !at('light', r) || !at('dark', r));
  ok(missing.length === 0, `#5185 B: opted in, the engine emits all twenty subtle inks in light and dark${missing.length ? ` — MISSING: ${missing.join(', ')}` : ''}`);
  for (const role of SUBTLE_INKS) if (!missing.includes(role)) emittedFills.push({ role, light: `{${at('light', role)}}`, dark: `{${at('dark', role)}}` });
}
const fillsRoles = emittedFills.filter((e) => !INTERACTIVES.test(e.role));
/** The six grounds, set by the Background fills controls, not by an override (the engine refuses one). The four
 *  tiers became levers in S4e, when the engine's #1987 gave them inputs (#1972). Literal. */
const LEVER_ROLES: Record<string, string> = {
  'background.primary': 'Page, surfaces.<mode>.base',
  'inverse.background.primary': 'Inverse band, surfaces.<mode>.inverseBase',
  'background.secondary': 'Secondary, surfaces.<mode>.secondary',
  'background.tertiary': 'Tertiary, surfaces.<mode>.tertiary',
  'inverse.background.secondary': 'Inverse secondary, surfaces.<mode>.inverseSecondary',
  'inverse.background.tertiary': 'Inverse tertiary, surfaces.<mode>.inverseTertiary',
};
/** Read-only, each with its declared reason. Literal. */
const VEILS = ['dark.subtle', 'dark.medium', 'dark.strong', 'dark.clear', 'light.subtle', 'light.medium', 'light.strong', 'light.clear'].map((v) => `veil.${v}`);
const READ_ONLY: Record<string, string> = {
  'field.caret': 'the text insertion point, which follows text.primary and its override (#5564)',
  'inverse.field.caret': 'the same on the band, following inverse.text.primary (#5564)',
  'scrim.default': 'a wash: no ramp step to swap in (a read-only row)',
  ...Object.fromEntries(VEILS.map((v) => [v, 'a wash: no ramp step to swap in'])),
  // #5637: always fully transparent, and the engine refuses an override on it, so there is nothing to edit and no row.
  // #5483: the selected segment's fill follows a role that has a row, override included.
  'foreground.selected': 'follows foreground.primary in light and high contrast, and foreground.tertiary in dark (no row)',
  'border.transparent': 'always fully transparent: it holds a border\'s width (no row, no override)',
  // #3049: the panel over the scrim. Its control is Dialog surface (`raisedSurface`), whose one home is Components ›
  // Dialog, so this page draws no picker for it: since #3093 a read-only row in Scrim whose link opens that lever.
  'foreground.raised': 'set by Dialog surface, in Components › Dialog (a read-only row whose link opens it)',
};
ok(fillsRoles.length > 100 && fillsRoles.some((e) => e.role === 'icon.on-brand') && fillsRoles.some((e) => e.role === 'inverse.border.info'),
  `the emission gives Surfaces & fills' roles to classify (read ${fillsRoles.length})`);
const rowCount = (role: string): number => ALL_ROWS.filter((r) => r.role === role).length;
const homes = (role: string): number => rowCount(role) + (role in LEVER_ROLES ? 1 : 0) + (role in READ_ONLY ? 1 : 0);
const homeless = fillsRoles.filter((e) => homes(e.role) === 0).map((e) => e.role);
const twoHomes = fillsRoles.filter((e) => homes(e.role) > 1).map((e) => e.role);
ok(homeless.length === 0, `every Surfaces & fills role the engine emits is a row, a lever or read-only by a declared reason${homeless.length ? ` — no home: ${homeless.join(', ')}` : ''}`);
ok(twoHomes.length === 0, `no Surfaces & fills role has two homes (a row and a lever, two rows, a row and a read-only reason)${twoHomes.length ? ` — two homes: ${twoHomes.join(', ')}` : ''}`);
const unemitted = ALL_ROWS.filter((r) => !fillsRoles.some((e) => e.role === r.role)).map((r) => r.role);
ok(unemitted.length === 0, `every row names an emitted Surfaces & fills role${unemitted.length ? ` — not emitted: ${unemitted.join(', ')}` : ''}`);
// A lever role is a control's token: the engine declares an input for it (`GROUND_INPUT`) and the page has a
// control naming it (`SURFACE_TOKENS`). Two sources, neither the other: a tier dropped from either fails by name.
for (const role of Object.keys(LEVER_ROLES)) {
  const field = LEVER_ROLES[role].split('surfaces.<mode>.')[1];
  ok(GROUND_INPUT[role] === field && (F.SURFACE_TOKENS as Record<string, string>)[field] === role,
    `${role} is a lever: the engine's input is surfaces.<mode>.${field} (GROUND_INPUT says ${GROUND_INPUT[role]}), and a Background fills control names it (SURFACE_TOKENS.${field} is ${(F.SURFACE_TOKENS as Record<string, string>)[field]})`);
}
const declaredGone = [...Object.keys(LEVER_ROLES), ...Object.keys(READ_ONLY)].filter((r) => !fillsRoles.some((e) => e.role === r));
ok(declaredGone.length === 0, `every declared lever and read-only role is still emitted${declaredGone.length ? ` — gone: ${declaredGone.join(', ')}` : ''}`);
ok(JSON.stringify(F.BORDER_ROWS.filter((r) => r.ring).map((r) => [r.role, r.ring])) === JSON.stringify([['border.focus', 'border.focus'], ['inverse.border.focus', 'inverse.border.focus']]), '#1966 the focus rings are two rows of the Border section, page and inverse');
/** Q49's list, literally: the roles S4d gives rows (the focus rings are section 5b), by family. */
const SEM5 = ['brand', 'success', 'warning', 'danger', 'info'];
const T3 = ['primary', 'secondary', 'tertiary'];
const Q49: Record<string, string[]> = {
  'foreground.*-subtle': SEM5.map((s) => `foreground.${s}-subtle`),
  'text.on-*': SEM5.map((s) => `text.on-${s}`),
  'border.*': [...T3, ...SEM5].map((s) => `border.${s}`),
  'inverse.foreground.*': [...T3, ...SEM5, ...SEM5.map((s) => `${s}-subtle`)].map((s) => `inverse.foreground.${s}`),
  // Text has no third tier (#6693).
  'inverse.text.*': [...T3.slice(0, 2), ...SEM5, ...SEM5.map((s) => `${s}-subtle`)].map((s) => `inverse.text.${s}`),
  'inverse.border.*': [...T3, ...SEM5].map((s) => `inverse.border.${s}`),
  'icon.*': [...T3, ...SEM5, ...SEM5.map((s) => `${s}-subtle`), ...SEM5.map((s) => `on-${s}`)].map((s) => `icon.${s}`),
  'inverse.icon.*': [...T3, ...SEM5, ...SEM5.map((s) => `${s}-subtle`)].map((s) => `inverse.icon.${s}`),
};
const COUNTS: Record<string, number> = { 'foreground.*-subtle': 5, 'text.on-*': 5, 'border.*': 8, 'inverse.foreground.*': 13, 'inverse.text.*': 12, 'inverse.border.*': 8, 'icon.*': 18, 'inverse.icon.*': 13 };
for (const [fam, roles] of Object.entries(Q49)) {
  const missing = roles.filter((r) => rowCount(r) !== 1);
  ok(roles.length === COUNTS[fam] && missing.length === 0, `${fam}: each of its ${COUNTS[fam]} roles has exactly one row${missing.length ? ` — no row, or more than one: ${missing.join(', ')}` : ''}`);
}

// ── 5. S4d: each new row picks the palette the engine derives its role from, and writes a plain override ──
console.log('\n5. The new rows: their palette (the emission\'s alias) and their writes (literal), in light and dark');
reset();
/** The rows S4d adds or moves (the Foreground section, Q44, and the Q49 roles). */
const S4D_ROLES = new Set([...Object.values(Q49).flat(), 'foreground.primary', 'foreground.secondary', 'foreground.tertiary']);
const s4dRows = ALL_ROWS.filter((r) => S4D_ROLES.has(r.role));
ok(s4dRows.length === S4D_ROLES.size, `every S4d role has its row (${s4dRows.length} of ${S4D_ROLES.size})`);
/** A role on a fixed primitive: the on-color inks resolve to white or black where the engine finds them
 *  legible, so the palette their steps come from is declared: neutral (literal). */
const FIXED_PALETTE = 'neutral';
const aliasPalette = (alias: string): string | null => {
  const m = new RegExp(`^\\{${ROOT}\\.core\\.palette\\.([a-z-]+)\\.[0-9]+\\}$`).exec(alias);
  return m ? m[1] : null;
};
const allModes = (): ReturnType<typeof resolveAllModes> => resolveAllModes(brandTheme(structuredClone(store.brandState)));
const roleIn = (all: ReturnType<typeof resolveAllModes>, role: string, mode: string): { path?: string; hex?: string } | undefined =>
  (all.find((m) => m.mode === mode)?.roles as Record<string, { path?: string; hex?: string } | undefined>)?.[role];
const base = allModes();
for (const row of s4dRows) {
  const e = fillsRoles.find((x) => x.role === row.role)!;
  // A quiet status background in dark is the solid fill at an opacity (#5792): its palette is that fill's, read through its tint.
  const quiet = /^foreground\.(\w+)-subtle$/.exec(row.role)?.[1];
  const tintOf = quiet ? tokens[ROOT].color.foreground[`${quiet}-subtle`].$extensions.prism3.modes.dark.tint : undefined;
  const darkAlias = tintOf?.color === `{${ROOT}.color.foreground.${quiet}}` && tintOf.opacity === `{${ROOT}.opacity.20}`
    ? tokens[ROOT].color.foreground[quiet!].$extensions.prism3.modes.dark.$value : e.dark;
  const pals = [aliasPalette(e.light), aliasPalette(darkAlias)];
  const onColor = /\.on-/.test(row.role);
  const want = onColor ? FIXED_PALETTE : pals[0];
  const consistent = onColor ? pals.every((p) => p === null || p === FIXED_PALETTE) : pals[0] !== null && pals[0] === pals[1];
  ok(consistent && F.paletteOf(row) === want,
    `${row.role}: the engine derives it from ${want}${onColor ? ' (or a fixed white or black)' : ''} (light ${e.light}, dark ${e.dark}), and its row picks ${F.paletteOf(row)} steps`);
  for (const mode of ['light', 'dark'] as const) {
    const other = mode === 'light' ? 'dark' : 'light';
    reset();
    F.setRowOverride(mode, row, '300');
    const wantOv = { [mode]: { [row.role]: { palette: want, step: '300' } } };
    ok(JSON.stringify(store.brandState.overrides) === JSON.stringify(wantOv), `${row.role} in ${mode}: the row writes overrides ${JSON.stringify(wantOv)} (wrote ${JSON.stringify(store.brandState.overrides)})`);
    const hex = String(tokens[ROOT].core.palette[want!]?.['300']?.$value ?? '').toLowerCase();
    let all: ReturnType<typeof resolveAllModes> | null = null;
    try { all = allModes(); } catch { /* reported below */ }
    const got = all ? roleIn(all, row.role, mode) : undefined;
    ok(!!got && got.path === `${ROOT}.core.palette.${want}.300` && got.hex?.toLowerCase() === hex,
      `${row.role} in ${mode}: the engine takes it and resolves the role to ${want} 300, the emitted ${hex} (resolved ${got?.path} ${got?.hex})`);
    const b0 = roleIn(base, row.role, other), b1 = all ? roleIn(all, row.role, other) : undefined;
    ok(JSON.stringify(b0) === JSON.stringify(b1), `${row.role} in ${mode}: ${other} resolves as before (${b0?.path} → ${b1?.path})`);
    F.setRowOverride(mode, row, undefined);
    ok(pristine(), `${row.role} in ${mode}: Auto leaves the brand byte-identical to the one loaded`);
  }
}

// ── 5b. #1966: the focus rings pick any palette's step at 3:1 or more ────────────────────────────────────
// ORACLE: the engine. A step the picker blocks (`rateRing`) is one the engine refuses, and no other. The last case has a tier the
// automatic ring misses too, where a pick needs Automatic's ratio.
// MUTATIONS → by name: `ringGroundsOf` returning the page alone, or 3:1 asked everywhere → `offers exactly`; `resetStrandedRings` returning at once → `goes back to Automatic`.
/** The brand with a light ring on `palette` `step`, resolved by the engine, which throws when it refuses it. */
const brandAfter = (palette: string, step: string): unknown => resolveAllModes(brandTheme({ ...structuredClone(store.brandState), overrides: { light: { 'border.focus': { palette, step } } } }));
console.log('\n5b. The focus rings: the picker blocks what the engine refuses, and a moved background puts a stranded ring back');
for (const [mode, role, surfaces] of [['light', 'border.focus'], ['dark', 'border.focus'], ['light', 'inverse.border.focus'], ['brand-b-dark', 'inverse.border.focus'], ['light', 'inverse.border.focus', { light: { inverseTertiary: 600 } }]] as const) {
  // Brand B's modes are the added brand's own, so its case runs on the whole default theme.
  const on = mode === 'brand-b-dark' ? (exampleBrands as Record<string, BrandInput>).prism3! : { ...prism3, ...(surfaces ? { surfaces } : {}) } as BrandInput;
  const where = `${mode}${surfaces ? ', a mid-gray tier' : ''}`;
  reset(on);
  const pals = F.ringPalettes(mode, role), off: string[] = [];
  let open = 0, shut = 0;
  for (const p of [pals[0]!, 'neutral']) for (const s of store.theme.palettes.find((x) => x.palette === p)!.steps) {
    reset(on);
    const blocked = F.rateRing(mode, role, s.hex).refused;
    F.setRoleOverride(mode, role, p, s.key);
    let refused = false;
    try { allModes(); } catch { refused = true; }
    if (blocked) shut++; else open++;
    if (refused !== blocked) off.push(`${p} ${s.key}`);
  }
  ok(open > 5 && shut > 5 && off.length === 0, `#1966 ${role} in ${where}: the picker offers exactly the steps the engine takes (${open} open, ${shut} blocked; differ: ${off.slice(0, 4).join(', ') || 'none'})`);
  ok(pals.includes('neutral') && pals.includes('info') && !['success', 'warning', 'danger'].some((p) => pals.includes(p)), `#1966 ${role} in ${where}: it picks from the brand's palettes, neutral and info, and no other status (${pals.join(', ')})`);
}
reset();
F.setRoleOverride('light', 'border.focus', 'primary', '450');
F.setRoleOverride('dark', 'border.focus', 'primary', '400');
store.rebuild();
ok(store.lastError === null && F.ringResetNotice('light', 'border.focus') === null, '#1966 premise: a light and a dark ring are taken');
F.setSurfaceBase('light', '200');
F.resetStrandedRings();
store.rebuild();
ok(store.lastError === null && JSON.stringify(store.brandState.overrides) === JSON.stringify({ dark: { 'border.focus': { palette: 'primary', step: '400' } } }),
  `#1966 a background moved under the light ring: that ring goes back to Automatic, dark keeps its own, and the background is taken (${JSON.stringify(store.brandState.overrides)}, ${store.lastError})`);
ok(F.ringResetNotice('light', 'border.focus') === 'This ring is back on Automatic: primary 450 is under 3:1 on a background in Light.' && F.ringResetNotice('dark', 'border.focus') === null, `#1966 and its row says so (${JSON.stringify(F.ringResetNotice('light', 'border.focus'))})`);
F.clearRingResets();
// An added brand's line names its mode as the page does, not by its raw name.
reset((exampleBrands as Record<string, BrandInput>).prism3!);
F.setRoleOverride('brand-b-dark', 'border.focus', 'neutral', '400');
store.rebuild();
const taken = store.lastError;
F.setSurfaceBase('brand-b-dark', '750');
F.resetStrandedRings();
ok(taken === null && F.ringResetNotice('brand-b-dark', 'border.focus') === 'This ring is back on Automatic: neutral 400 is under 3:1 on a background in Brand B Dark.', `#1966 an added brand's reset line says the mode's name (${taken}, ${JSON.stringify(F.ringResetNotice('brand-b-dark', 'border.focus'))})`);
// Contrast offers another shade for a ring that is below its floor, by the row's own palettes and rule: a page at a mid gray.
reset({ ...prism3, surfaces: { light: { base: 500 } } } as BrandInput);
{
  const fix = CF.fixesIn('light').find((f) => f.set?.role === 'border.focus');
  const off = !fix?.set ? ['no fix'] : fix.set.palettes.flatMap((p) => store.theme.palettes.find((x) => x.palette === p)!.steps.map((s) => [p, s.key] as const)).filter(([palette, step]) => {
    const r = CF.rateShade(fix, 'light', { palette, step });
    let refused = false;
    try { brandAfter(palette, step); } catch { refused = true; }
    return !r || r.below !== refused;
  }).map((x) => x.join(' '));
  ok(!!fix?.set?.blockBelow && JSON.stringify(fix.set.palettes) === JSON.stringify(F.ringPalettes('light', 'border.focus')) && off.length === 0, `#1966 Contrast offers the ring the row's palettes and blocks what the engine refuses (${fix?.set?.palettes.join(', ')}; differ: ${off.slice(0, 4).join(', ') || 'none'})`);
  fix?.set?.write({ palette: 'neutral', step: '950' });
  ok(JSON.stringify(store.brandState.overrides?.light) === JSON.stringify({ 'border.focus': { palette: 'neutral', step: '950' } }), `#1966 and it writes the palette picked (${JSON.stringify(store.brandState.overrides?.light)})`);
}

// ── 6. S4d: the icon rows' lock (owner decision Q50; the engine's #1968) ─────────────────────────────────
console.log('\n6. Icon rows: locked to their text role while icons match text, unlocked by Unpair (oracle: the engine)');
/** The engine's twin rule, restated here: `text` swapped for `icon` in the role path (`withIconTwins`). */
const twinOf = (iconRole: string): string => iconRole.replace(/(^|\.)icon\./, '$1text.');
/** Text has no third tier (#6693), so these two follow nothing and their rows always edit. */
const NO_TEXT_TWIN = ['icon.tertiary', 'inverse.icon.tertiary'];
const ICON_ROLES = [...Q49['icon.*'], ...Q49['inverse.icon.*']];
ok(JSON.stringify(F.ICON_ROWS.map((r) => r.role).sort()) === JSON.stringify([...ICON_ROLES].sort()), `the Icon section's rows are the 31 icon roles, page and inverse (${F.ICON_ROWS.length})`);
reset();
ok(prism3.iconContrast === 'text' && F.iconsPaired(), `prism3 loads with icons matching text, so the rows are paired (iconContrast ${JSON.stringify(prism3.iconContrast)})`);
for (const mode of ['light', 'dark']) {
  const wrong = F.ICON_ROWS.filter((r) => F.lockedTo(mode, r) !== (NO_TEXT_TWIN.includes(r.role) ? null : twinOf(r.role))).map((r) => `${r.role} → ${F.lockedTo(mode, r)}`);
  ok(wrong.length === 0, `paired, in ${mode}: every icon row but the two tertiary ones is locked and names its text twin ("Follows text.X")${wrong.length ? ` — ${wrong.slice(0, 4).join(', ')}` : ''}`);
}
const nonIcon = ALL_ROWS.filter((r) => !ICON_ROLES.includes(r.role) && F.lockedTo('light', r) !== null).map((r) => r.role);
ok(nonIcon.length === 0, `no other row is ever locked${nonIcon.length ? ` — locked: ${nonIcon.join(', ')}` : ''}`);
// "Follows" is the engine's behavior, not the page's word for it: paired, an override on the text twin moves the icon to it.
const notFollowing: string[] = [];
for (const r of F.ICON_ROWS.filter((x) => !NO_TEXT_TWIN.includes(x.role))) {
  reset();
  const textRow = F.TEXT_ROWS.find((x) => x.role === twinOf(r.role)) ?? F.FILL_ROWS.find((x) => x.role === twinOf(r.role));
  if (!textRow) { notFollowing.push(`${r.role}: no row for ${twinOf(r.role)}`); continue; }
  F.setRowOverride('light', textRow, '250');
  const all = allModes();
  const ic = roleIn(all, r.role, 'light'), tx = roleIn(all, textRow.role, 'light');
  if (!ic || !tx || ic.path !== tx.path || !tx.path?.endsWith('.250')) notFollowing.push(`${r.role} at ${ic?.path} while ${textRow.role} is at ${tx?.path}`);
}
ok(notFollowing.length === 0, `paired, an edit on each icon row's text twin moves the icon with it (29 checked)${notFollowing.length ? ` — ${notFollowing.slice(0, 3).join(' | ')}` : ''}`);
// Unpair: the lever's other value, nothing else.
reset();
F.unpairIcons();
ok(JSON.stringify(store.brandState) === JSON.stringify({ ...prism3, iconContrast: '3:1' }), `Unpair writes iconContrast "3:1" and nothing else (iconContrast ${JSON.stringify(store.brandState.iconContrast)})`);
store.rebuild();
// The seventeen icon roles the engine carries from their text under both lever values, so their rows were locked
// while unpaired until #2588 (Q271.1 A): the seven that keep their text's 4.5:1 floor (#1982), and the ten whose
// text is held to the same 3:1 floor as an icon, the -subtle inks, page and inverse (#2024). A literal
// typed here, never the module's own set. Unpaired, all 31 icon rows edit, these seventeen with the other fourteen.
const FOLLOW_ALWAYS = [
  'icon.primary', 'inverse.icon.primary', 'icon.on-brand', 'icon.on-success', 'icon.on-warning', 'icon.on-danger', 'icon.on-info',
  'icon.brand-subtle', 'icon.success-subtle', 'icon.warning-subtle', 'icon.danger-subtle', 'icon.info-subtle',
  'inverse.icon.brand-subtle', 'inverse.icon.success-subtle', 'inverse.icon.warning-subtle', 'inverse.icon.danger-subtle', 'inverse.icon.info-subtle',
];
const stillLocked = F.ICON_ROWS.filter((r) => F.lockedTo('light', r) !== null || F.lockedTo('dark', r) !== null).map((r) => r.role);
ok(!F.iconsPaired() && FOLLOW_ALWAYS.length === 17 && F.ICON_ROWS.length === 31 && FOLLOW_ALWAYS.every((r) => F.ICON_ROWS.some((x) => x.role === r)) && stillLocked.length === 0,
  `unpaired, all ${F.ICON_ROWS.length} icon rows edit (#2588)${stillLocked.length ? ` — still locked: ${stillLocked.join(', ')}` : ''}`);
for (const role of FOLLOW_ALWAYS) {
  const r = F.ICON_ROWS.find((x) => x.role === role);
  ok(!!r && F.lockedTo('light', r) === null && F.lockedTo('dark', r) === null,
    `after unpairing, ${role} is editable in Light and Dark (#2588) (${r && F.lockedTo('light', r)}, ${r && F.lockedTo('dark', r)})`);
}
// And the engine keeps what each row writes: an explicit icon override wins over the text the engine would carry
// (`withIconTwins`, #2020), for all 31 rows in Light and Dark. The steps are literals, typed here (light 700, dark 300).
{
  const AT: Record<string, string> = { light: '700', dark: '300' };
  const notHonored: string[] = [];
  for (const row of F.ICON_ROWS) for (const mode of ['light', 'dark']) {
    reset();
    F.unpairIcons();
    store.rebuild();
    F.setRowOverride(mode, row, AT[mode]);
    const got = roleIn(allModes(), row.role, mode)?.path ?? 'none';
    if (!got.endsWith(`.core.palette.${F.paletteOf(row)}.${AT[mode]}`)) notHonored.push(`${row.role} in ${mode} (${got})`);
  }
  ok(notHonored.length === 0, `#2588 unpaired, the engine resolves each of the 31 icon rows to the step written, in Light and Dark${notHonored.length ? ` — not honored: ${notHonored.join(', ')}` : ''}`);
  // The carry still applies to a row with no icon override of its own: a text edit moves the icon (#1982).
  reset();
  F.unpairIcons();
  store.rebuild();
  F.setRowOverride('light', F.TEXT_ROWS.find((r) => r.role === 'text.primary')!, '250');
  const all0 = allModes(), ic0 = roleIn(all0, 'icon.primary', 'light'), tx0 = roleIn(all0, 'text.primary', 'light');
  ok(!!tx0?.path?.endsWith('.250') && ic0?.path === tx0.path, `#1982 unpaired, a text.primary edit still moves icon.primary while it has no override of its own (icon ${ic0?.path}, text ${tx0?.path})`);
  F.setRowOverride('light', F.ICON_ROWS.find((r) => r.role === 'icon.primary')!, '700');
  ok(roleIn(allModes(), 'icon.primary', 'light')?.path === `${ROOT}.core.palette.neutral.700`, '#2588 and once icon.primary has its own override, that wins over the text edit');
}
reset();
F.unpairIcons();
store.rebuild();
const iconBrand = F.ICON_ROWS.find((r) => r.role === 'icon.brand')!;
F.setRowOverride('light', iconBrand, '700');
ok(JSON.stringify(store.brandState.overrides) === JSON.stringify({ light: { 'icon.brand': { palette: 'primary', step: '700' } } }),
  `unpaired, an icon edit writes its own override (${JSON.stringify(store.brandState.overrides)})`);
ok(roleIn(allModes(), 'icon.brand', 'light')?.path === `${ROOT}.core.palette.primary.700`, 'and the engine resolves icon.brand to primary 700');
// An explicit icon override while paired (left from before a re-pair): the engine applies it over the carried text
// (#1968), so that row shows its override, and only in that mode.
reset();
F.setRowOverride('light', iconBrand, '700');
ok(F.lockedTo('light', iconBrand) === null && F.lockedTo('dark', iconBrand) === 'text.brand',
  `paired, an icon row with its own override in Light edits there and stays locked in Dark (${F.lockedTo('light', iconBrand)}, ${F.lockedTo('dark', iconBrand)})`);
F.setRowOverride('light', F.TEXT_ROWS.find((r) => r.role === 'text.brand')!, '300');
ok(roleIn(allModes(), 'icon.brand', 'light')?.path === `${ROOT}.core.palette.primary.700`, 'and the engine keeps the explicit icon override over the carried text one');
// A brand that loads unpaired (aurora, iconContrast "3:1"): no icon row is locked (#2588).
const aurora = (exampleBrands as Record<string, BrandInput>).aurora;
reset(aurora);
ok(aurora.iconContrast === '3:1' && !F.iconsPaired() && F.ICON_ROWS.every((r) => F.lockedTo('light', r) === null),
  `aurora loads unpaired (iconContrast ${JSON.stringify(aurora.iconContrast)}): every icon row edits, the seventeen included`);

// Re-pair (owner decision Q52): iconContrast back to "text", and every icon override gone, page and inverse, in
// every mode; every other override kept. The expected brands are literals typed here, never `pairIcons`' own output.
reset();
F.pairIcons();
ok(F.iconOverrideCount() === 0 && JSON.stringify(store.brandState) === JSON.stringify(prism3),
  `re-pair with no icon overrides: iconContrast "text", nothing else written (${JSON.stringify(store.brandState.iconContrast)}, ${JSON.stringify(store.brandState.overrides)})`);
reset();
F.unpairIcons();
const invIconPrimary = F.ICON_ROWS.find((r) => r.role === 'inverse.icon.primary')!;
const iconOnBrand = F.ICON_ROWS.find((r) => r.role === 'icon.on-brand')!;
F.setRowOverride('light', iconBrand, '700');
F.setRowOverride('dark', invIconPrimary, '200');
F.setRowOverride('dark', iconOnBrand, '100');
F.setRowOverride('light', F.TEXT_ROWS.find((r) => r.role === 'text.brand')!, '300');
F.setRowOverride('dark', F.FILL_ROWS.find((r) => r.role === 'foreground.brand')!, '500');
ok(F.iconOverrideCount() === 3, `iconOverrideCount counts the icon overrides in every mode, page and inverse, and nothing else: 3 (read ${F.iconOverrideCount()})`);
F.pairIcons();
const KEPT = { light: { 'text.brand': { palette: 'primary', step: '300' } }, dark: { 'foreground.brand': { palette: 'primary', step: '500' } } };
ok(store.brandState.iconContrast === 'text' && JSON.stringify(store.brandState.overrides) === JSON.stringify(KEPT),
  `re-pair: iconContrast "text", icon.brand (light), inverse.icon.primary and icon.on-brand (dark) cleared, the text and fill overrides kept (iconContrast ${JSON.stringify(store.brandState.iconContrast)}, overrides ${JSON.stringify(store.brandState.overrides)})`);
// Only icon overrides: the emptied modes and the emptied map are pruned, so the brand is byte-identical to the one loaded.
reset();
F.unpairIcons();
F.setRowOverride('light', iconBrand, '700');
F.setRowOverride('dark', invIconPrimary, '200');
F.pairIcons();
ok(JSON.stringify(store.brandState) === JSON.stringify(prism3), `re-pair clearing the only overrides leaves the brand byte-identical to the one loaded (overrides ${JSON.stringify(store.brandState.overrides)})`);
// #6693: a color picked for the tertiary icon stays, and isn't counted: pairing gives it no text to follow. Mutation: count every
// icon role in `isPairedIconRole` → this arm.
reset();
F.unpairIcons();
F.setRowOverride('light', F.ICON_ROWS.find((r) => r.role === 'icon.tertiary')!, '700');
F.setRowOverride('light', iconBrand, '700');
ok(F.iconOverrideCount() === 1, `#6693 the re-pair count leaves out the tertiary icon (read ${F.iconOverrideCount()})`);
F.pairIcons();
ok(JSON.stringify(store.brandState.overrides) === JSON.stringify({ light: { 'icon.tertiary': { palette: 'neutral', step: '700' } } }), `#6693 re-pair keeps the color picked for the tertiary icon (${JSON.stringify(store.brandState.overrides)})`);
// The confirm's words, APPROVED verbatim (owner decision Q52, 2026-10-02). Literal.
ok(F.PAIR_ICONS_CONFIRM.title === 'Pair icons with text?' && F.PAIR_ICONS_CONFIRM.body(3) === 'This removes 3 custom icon colors. Icons will follow their text color again.'
  && F.PAIR_ICONS_CONFIRM.action(3) === 'Remove 3 icon colors', `the re-pair confirm's title, body and action are the approved copy (${JSON.stringify([F.PAIR_ICONS_CONFIRM.title, F.PAIR_ICONS_CONFIRM.body(3), F.PAIR_ICONS_CONFIRM.action])})`);
// The singular for one override (owner decision Q60, APPROVED 2026-10-02), the plural for two. Literal.
ok(F.PAIR_ICONS_CONFIRM.body(1) === 'This removes 1 custom icon color. Icons will follow their text color again.',
  `the re-pair confirm's body for 1 override is the approved singular (Q60) — read ${JSON.stringify(F.PAIR_ICONS_CONFIRM.body(1))}`);
ok(F.PAIR_ICONS_CONFIRM.body(2) === 'This removes 2 custom icon colors. Icons will follow their text color again.',
  `the re-pair confirm's body for 2 overrides is the approved plural (Q52) — read ${JSON.stringify(F.PAIR_ICONS_CONFIRM.body(2))}`);
// "subtle", the token's own word, never "muted" (owner decision Q57): every row label, and two by name. Literal.
const mutedLabels = ALL_ROWS.filter((r) => /muted/i.test(r.label)).map((r) => `${r.role} "${r.label}"`);
ok(mutedLabels.length === 0, `no Surfaces & fills row says "muted" (Q57)${mutedLabels.length ? ` — ${mutedLabels.slice(0, 4).join(', ')}` : ''}`);
const labelOf = (role: string): string | undefined => ALL_ROWS.find((r) => r.role === role)?.label;
ok(labelOf('icon.brand-subtle') === 'Brand, subtle' && labelOf('text.brand-subtle') === 'Brand text, subtle' && labelOf('inverse.icon.danger-subtle') === 'Danger, subtle',
  `the subtle rows say "subtle" (Q57): ${JSON.stringify([labelOf('icon.brand-subtle'), labelOf('text.brand-subtle'), labelOf('inverse.icon.danger-subtle')])}`);

// ── 6b. #2020, #2588: unpaired, no icon row is locked, though the engine still carries these icons from their text ───
// Until #2588 Studio kept a fixed set of nineteen rows locked while unpaired, matching the engine's pattern
// (`ALWAYS_TWINNED`, open-ended over `text.on-*`). Now no row is locked while unpaired, so the lock can no longer
// drift from the engine, but the carry is still real and still ships: a text edit moves these icons unless they hold
// an override of their own, which is why an unpaired row can show a value it did not write. This block keeps that
// fact held by name. EXPECTED comes from neither Studio nor the engine's pattern: prism3 under '3:1' with an
// override on EVERY text role in light and dark, each landing off its icon twin's own derived value, then every page
// or inverse icon whose resolved value equals its overridden text, compared with the nineteen typed in `FOLLOW_ALWAYS`.
// The scope is the `icon.` and `inverse.icon.` families by prefix, not the rows, so an engine icon with no row still
// counts. The interactive glyphs are carried too, but they belong to Color › Interactive, not to this page.
console.log('\n6b. Unpaired, no icon row is locked, and the icons the engine carries under "3:1" are the nineteen (oracle: the engine, #2020, #2588)');
{
  const OV_MODES = ['light', 'dark'];
  const input31 = { ...structuredClone(prism3), iconContrast: '3:1' } as BrandInput;
  const theme31 = brandTheme(structuredClone(input31));
  const neutralPal = theme31.roleToPalette.neutral;
  const steps = (theme31.palettes.find((p) => p.palette === neutralPal)?.steps ?? []) as Array<{ key: string }>;
  const base31 = resolveAllModes(theme31);
  const rolesOf = (all: ReturnType<typeof resolveAllModes>, m: string) => (all.find((x) => x.mode === m)?.roles ?? {}) as Record<string, { hex?: string } | undefined>;
  const lc = (h?: string) => (h ?? '').toLowerCase();
  const isText = (r: string) => /(^|\.)text(\.|$)/.test(r);
  // A neutral step per text role, cycled so neighbors differ.
  const overrides: Record<string, Record<string, { palette: string; step: string }>> = {};
  let probe = base31;
  for (const m of OV_MODES) {
    const B = rolesOf(base31, m);
    const texts = Object.keys(B).filter(isText);
    overrides[m] = {};
    texts.forEach((t, k) => { overrides[m][t] = { palette: neutralPal, step: steps[(k % (steps.length - 2)) + 1].key }; });
  }
  // Resolve, then move any text whose override landed on its twin's derived hex one step along, and resolve
  // again; the precondition below fails by name if a pass leaves one there.
  for (let pass = 0; pass < 3; pass++) {
    probe = resolveAllModes(brandTheme({ ...structuredClone(input31), overrides: structuredClone(overrides) } as BrandInput));
    let moved = 0;
    for (const m of OV_MODES) {
      const B = rolesOf(base31, m), P = rolesOf(probe, m);
      for (const t of Object.keys(overrides[m])) {
        const i = t.replace(/(^|\.)text(\.|$)/, '$1icon$2');
        if (!B[i] || lc(P[t]?.hex) !== lc(B[i]?.hex)) continue;
        const at = steps.findIndex((x) => x.key === overrides[m][t].step);
        overrides[m][t] = { palette: neutralPal, step: steps[(at + 1) % steps.length].key };
        moved++;
      }
    }
    if (!moved) break;
  }
  const carried: Record<string, string[]> = {};
  const vacuous: string[] = [];
  for (const m of OV_MODES) {
    const B = rolesOf(base31, m), P = rolesOf(probe, m);
    carried[m] = [];
    for (const i of Object.keys(P).filter((r) => /^(inverse\.)?icon\./.test(r))) {
      const t = i.replace(/(^|\.)icon\./, '$1text.');
      if (!(t in overrides[m])) continue;
      if (lc(P[t]?.hex) === lc(B[i]?.hex)) { vacuous.push(`${i} in ${m}`); continue; }
      if (lc(P[i]?.hex) === lc(P[t]?.hex)) carried[m].push(i);
    }
    carried[m].sort();
  }
  ok(vacuous.length === 0 && OV_MODES.every((m) => Object.keys(overrides[m]).length > 20),
    `#2020 precondition: every text role is overridden in light and dark, each off its icon twin's own derived value, so an uncarried icon cannot match by chance (${OV_MODES.map((m) => `${m} ${Object.keys(overrides[m]).length}`).join(', ')})${vacuous.length ? ` — vacuous: ${vacuous.join(', ')}` : ''}`);
  reset(input31);
  for (const m of OV_MODES) {
    const locked = F.ICON_ROWS.filter((r) => F.lockedTo(m, r) !== null).map((r) => r.role).sort();
    const want = [...FOLLOW_ALWAYS].sort();
    const extra = carried[m].filter((r) => !want.includes(r)), absent = want.filter((r) => !carried[m].includes(r));
    ok(!F.iconsPaired() && locked.length === 0 && extra.length === 0 && absent.length === 0,
      `#2020, #2588: under '3:1' in ${m}, no icon row is locked, and the engine carries exactly the nineteen (${carried[m].length} carried, ${locked.length} locked)${extra.length ? ` — carried, not in the nineteen: ${extra.join(', ')}` : ''}${absent.length ? ` — in the nineteen, not carried: ${absent.join(', ')}` : ''}${locked.length ? ` — locked: ${locked.join(', ')}` : ''}`);
  }
}

// ── 7. S4d: the Page step picker's choices are the select's (owner decision Q45) ─────────────────────
console.log('\n7. The Page and band step pickers write what the selects wrote');
reset();
const selectValues = ['white', 'black', ...F.neutralStepOptions().map((o) => String(o.value))];
const keys = F.pageSteps().map((s) => s.key);
ok(keys[0] === 'white' && keys[keys.length - 1] === 'black' && keys.length === selectValues.length,
  `the Page picker lists White, every neutral step, then Black: ${keys.length} choices, the select's ${selectValues.length}`);
const viaSelect: string[] = [], viaPicker: string[] = [];
for (const v of selectValues) { reset(); F.setSurfaceBase('light', v); viaSelect.push(JSON.stringify(store.brandState)); }
for (const v of selectValues) {
  reset();
  const key = v === 'white' || v === 'black' ? v : keys.find((k) => k !== 'white' && k !== 'black' && Number(k) === Number(v))!;
  F.setSurfaceBase('light', key);
  viaPicker.push(JSON.stringify(store.brandState));
  ok(F.pageOf('light')?.step === key, `the Page picker reads ${v} back as its key ${key}`);
}
const differs = selectValues.filter((_, i) => viaSelect[i] !== viaPicker[i]);
ok(differs.length === 0, `every Page choice writes byte for byte what its select option wrote (${selectValues.length}/${selectValues.length})${differs.length ? ` — differs: ${differs.join(', ')}` : ''}`);

// ── 7b. #5976: a light page picks any palette the brand has but a status one, on a step the engine takes as a page ─────
console.log('\n7b. The page picks a palette and a step (oracle: the engine, asked for every step of every palette)');
{
  store.initSession(structuredClone((exampleBrands as Record<string, BrandInput>).harbor), { kind: 'example', id: 'harbor' });
  store.rebuild();
  const takes = (palette: string, step: string): boolean => {
    const b = structuredClone(store.brandState) as unknown as { surfaces: Record<string, unknown> };
    b.surfaces = { light: { base: { palette, step: Number(step) } } };
    try { brandTheme(b as unknown as BrandInput); return true; } catch { return false; }
  };
  const offered = F.pagePalettes('light', true);
  ok(JSON.stringify(offered.map((p) => p.palette)) === '["neutral","primary","sand"]', `#5976 the page offers the grays, the brand color and sand, and no status palette (${offered.map((p) => p.palette).join(', ')})`);
  const wrong = ['primary', 'sand', 'success', 'warning', 'danger', 'info'].flatMap((p) => F.stepsOf(p)
    .filter((k) => takes(p, k) !== !!offered.find((x) => x.palette === p)?.steps.some((s) => s.key === k)).map((k) => `${p} ${k}`));
  ok(wrong.length === 0, `#5976 the page offers exactly the steps the engine takes as one (${offered.slice(1).map((p) => `${p.palette} ${p.steps.map((s) => s.key).join(' ')}`).join('; ')}; differs: ${wrong.join(', ') || 'none'})`);
  F.setSurfaceBase('light', '050', 'primary');
  F.setSurfaceTier('light', 'secondary', '100', 'sand');
  F.setSurfaceTier('light', 'tertiary', '200', 'neutral');
  ok(JSON.stringify(store.brandState.surfaces!.light) === '{"base":{"palette":"primary","step":50},"secondary":{"palette":"sand","step":100},"tertiary":200}', `#5976 a pick on another palette writes its name and step, and one on the grays the plain number (${JSON.stringify(store.brandState.surfaces!.light)})`);
  store.rebuild();
  ok(store.lastError === null && JSON.stringify(F.pageOf('light')) === '{"palette":"primary","step":"050"}', `#5976 the page reads back as primary 050 (${JSON.stringify(F.pageOf('light'))}; ${store.lastError ?? 'no refusal'})`);
  ok(F.pagePalettes('dark', true).length === 1 && F.pagePalettes('dark', false).length === 1, '#5976 a dark page and its tiers offer the grays alone, as the engine does');
}
reset();

// ── 8. S4e: the background tiers are controls writing their engine inputs (#1972, the engine's #1987) ───
console.log('\n8. The background tiers: each writes its surfaces input, never an override; Auto clears it (oracle: literals, the engine)');
/** Each case: the write, the persisted `surfaces.<mode>` it must leave (LITERAL, typed here), and the role the
 *  engine must then resolve to the step written, read against the committed emission's hex for that step. */
type TierCase = { name: string; mode: 'light' | 'dark'; write: () => void; clear: () => void; want: Record<string, unknown>; role: string; palette: string; step: string };
const TIER_CASES: TierCase[] = [
  { name: 'Secondary, neutral 200, Light', mode: 'light', write: () => F.setSurfaceTier('light', 'secondary', '200'), clear: () => F.setSurfaceTier('light', 'secondary', undefined),
    want: { base: 'white', secondary: 200 }, role: 'background.secondary', palette: 'neutral', step: '200' },
  { name: 'Tertiary, neutral 050, Light', mode: 'light', write: () => F.setSurfaceTier('light', 'tertiary', '050'), clear: () => F.setSurfaceTier('light', 'tertiary', undefined),
    want: { base: 'white', tertiary: 50 }, role: 'background.tertiary', palette: 'neutral', step: '050' },
  { name: 'Secondary, neutral 800, Dark', mode: 'dark', write: () => F.setSurfaceTier('dark', 'secondary', '800'), clear: () => F.setSurfaceTier('dark', 'secondary', undefined),
    want: { secondary: 800 }, role: 'background.secondary', palette: 'neutral', step: '800' },
  { name: 'Inverse secondary, neutral 100, Dark', mode: 'dark', write: () => F.setInverseTier('dark', 'inverseSecondary', 'neutral', '100'), clear: () => F.setInverseTier('dark', 'inverseSecondary', 'neutral', undefined),
    want: { inverseSecondary: 100 }, role: 'inverse.background.secondary', palette: 'neutral', step: '100' },
  { name: 'Inverse tertiary, primary 300, Dark', mode: 'dark', write: () => F.setInverseTier('dark', 'inverseTertiary', 'primary', '300'), clear: () => F.setInverseTier('dark', 'inverseTertiary', 'primary', undefined),
    want: { inverseTertiary: { palette: 'primary', step: 300 } }, role: 'inverse.background.tertiary', palette: 'primary', step: '300' },
  { name: 'Inverse tertiary, primary 800, Light', mode: 'light', write: () => F.setInverseTier('light', 'inverseTertiary', 'primary', '800'), clear: () => F.setInverseTier('light', 'inverseTertiary', 'primary', undefined),
    want: { base: 'white', inverseTertiary: { palette: 'primary', step: 800 } }, role: 'inverse.background.tertiary', palette: 'primary', step: '800' },
];
for (const c of TIER_CASES) {
  const other = c.mode === 'light' ? 'dark' : 'light';
  reset();
  const base0 = allModes();
  c.write();
  ok(JSON.stringify(store.brandState.surfaces?.[c.mode]) === JSON.stringify(c.want) && JSON.stringify(store.brandState.surfaces?.[other]) === JSON.stringify(prism3.surfaces?.[other]),
    `${c.name}: writes surfaces.${c.mode} = ${JSON.stringify(c.want)}, surfaces.${other} as loaded (wrote ${JSON.stringify(store.brandState.surfaces)})`);
  ok(store.brandState.overrides === undefined, `${c.name}: writes no override (overrides ${JSON.stringify(store.brandState.overrides)})`);
  const hex = String(tokens[ROOT].core.palette[c.palette]?.[c.step]?.$value ?? '').toLowerCase();
  let all: ReturnType<typeof resolveAllModes> | null = null;
  try { all = allModes(); } catch { /* reported below */ }
  const got = all ? roleIn(all, c.role, c.mode) : undefined;
  ok(!!got && got.path === `${ROOT}.core.palette.${c.palette}.${c.step}` && got.hex?.toLowerCase() === hex,
    `${c.name}: the engine takes it and resolves ${c.role} in ${c.mode} to ${c.palette} ${c.step}, the emitted ${hex} (resolved ${got?.path} ${got?.hex})`);
  // The tier written is the only tier moved: its page/inverse twin and its sibling stay where they were.
  const twins = ['background.secondary', 'background.tertiary', 'inverse.background.secondary', 'inverse.background.tertiary'].filter((r) => r !== c.role);
  const moved = all ? twins.filter((r) => roleIn(all!, r, c.mode)?.path !== roleIn(base0, r, c.mode)?.path) : twins;
  ok(moved.length === 0, `${c.name}: no other tier moves in ${c.mode}${moved.length ? ` — moved: ${moved.join(', ')}` : ''}`);
  store.rebuild();
  const read = F.tierOf(c.mode, (Object.keys(c.want).find((k) => k !== 'base')) as F.PageTier | F.InverseTier);
  ok(JSON.stringify(read) === JSON.stringify({ palette: c.palette, step: c.step }), `${c.name}: the control reads it back as ${c.palette} ${c.step} (read ${JSON.stringify(read)})`);
  c.clear();
  ok(pristine(), `${c.name}: Auto clears the input, the brand byte-identical to the one loaded (surfaces ${JSON.stringify(store.brandState.surfaces)})`);
}
// White and Black are the page tiers' fixed choices, written as words, as the Page writes them.
reset();
F.setSurfaceTier('dark', 'tertiary', 'black');
F.setSurfaceTier('light', 'secondary', 'white');
ok(JSON.stringify(store.brandState.surfaces) === JSON.stringify({ light: { base: 'white', secondary: 'white' }, dark: { tertiary: 'black' } }) && takes(),
  `White and Black write as words, and the engine takes them (${JSON.stringify(store.brandState.surfaces)})`);
// The override on a tier stays refused (the engine's #1987, untouched here): an override written straight into the
// brand, the way no control on this page writes one, is refused naming the input.
for (const [role, field] of [['background.secondary', 'secondary'], ['inverse.background.tertiary', 'inverseTertiary']]) {
  let msg = '';
  try { const b = structuredClone(prism3); b.overrides = { light: { [role]: { palette: 'neutral', step: '100' } } }; resolveAllModes(brandTheme(b)); } catch (e) { msg = (e as Error).message; }
  ok(msg.includes(`'${role}' is a GROUND`) && msg.includes(field), `an override on ${role} is still refused, naming surfaces.<mode>.${field} — ${msg ? msg.slice(0, 90) : 'it was ACCEPTED'}`);
}

// ── 9. The contrast floor's Auto label names the ENGINE's floor (S4e review) ─────────────────────────
console.log("\n9. The contrast floor's Auto label: the engine's floor, and the tier only when the floor is the tier's step (oracle: literals, the engine's foreground.brand.against)");
/** The engine's Auto floor in `mode`, read here, never through the module: `foreground.brand`'s `against` and
 *  `background.secondary`'s step, resolved by the engine from the working brand with `floorStep` removed (the
 *  brand Auto would leave). */
const engineFloor = (mode: 'light' | 'dark'): { against?: string; secondary?: string } => {
  const b = structuredClone(store.brandState);
  delete (b.surfaces?.[mode] as { floorStep?: number } | undefined)?.floorStep;
  const roles = resolveAllModes(brandTheme(b)).find((m) => m.mode === mode)?.roles as Record<string, { path?: string; against?: string } | undefined>;
  return { against: roles['foreground.brand']?.against, secondary: roles['background.secondary']?.path?.replace(/^[^.]+\.core\.(palette\.)?/, '') };
};
/** Each case: a brand, a mode, the surfaces edit, the label (LITERAL), and the engine floor and tier it must name
 *  (LITERAL, checked against the engine). A ladder-end Page in each scheme: Light's Black and 950, whose second
 *  tier snaps to black while the floor stays neutral 950; Dark's White and 050, whose tier snaps to white while
 *  the floor stays neutral 050 or 025. */
type FloorCase = { brand: string; mode: 'light' | 'dark'; edit: () => void; label: string; floor: string; secondary: string; what: string };
const FLOOR_CASES: FloorCase[] = [
  { brand: 'prism3', mode: 'light', edit: () => {}, label: 'Automatic · follows background.secondary (neutral 050)', floor: 'neutral.050', secondary: 'neutral.050', what: 'Page White (as loaded)' },
  { brand: 'prism3', mode: 'light', edit: () => F.setSurfaceBase('light', '200'), label: 'Automatic · follows background.secondary (neutral 250)', floor: 'neutral.250', secondary: 'neutral.250', what: 'Page neutral 200' },
  { brand: 'prism3', mode: 'light', edit: () => F.setSurfaceBase('light', 'black'), label: 'Automatic · neutral 950', floor: 'neutral.950', secondary: 'black', what: 'Page Black (a ladder end)' },
  { brand: 'prism3', mode: 'light', edit: () => F.setSurfaceBase('light', '950'), label: 'Automatic · neutral 950', floor: 'neutral.950', secondary: 'black', what: 'Page neutral 950 (a ladder end)' },
  { brand: 'prism3', mode: 'dark', edit: () => {}, label: 'Automatic · follows background.secondary (neutral 850)', floor: 'neutral.850', secondary: 'neutral.850', what: 'Page neutral 900 (as loaded: the engine resolves the Dark page to neutral.900, not black)' },
  { brand: 'prism3', mode: 'dark', edit: () => F.setSurfaceBase('dark', '300'), label: 'Automatic · follows background.secondary (neutral 250)', floor: 'neutral.250', secondary: 'neutral.250', what: 'Page neutral 300' },
  { brand: 'prism3', mode: 'dark', edit: () => F.setSurfaceBase('dark', 'white'), label: 'Automatic · neutral 050', floor: 'neutral.050', secondary: 'white', what: 'Page White (a ladder end)' },
  { brand: 'prism3', mode: 'dark', edit: () => F.setSurfaceBase('dark', '050'), label: 'Automatic · neutral 025', floor: 'neutral.025', secondary: 'white', what: 'Page neutral 050 (a ladder end)' },
  { brand: 'harbor', mode: 'light', edit: () => F.setSurfaceBase('light', 'black'), label: 'Automatic · neutral 950', floor: 'neutral.950', secondary: 'black', what: 'Page Black (a ladder end)' },
  { brand: 'harbor', mode: 'dark', edit: () => F.setSurfaceBase('dark', 'white'), label: 'Automatic · neutral 050', floor: 'neutral.050', secondary: 'white', what: 'Page White (a ladder end)' },
  { brand: 'prism3', mode: 'light', edit: () => F.setSurfaceTier('light', 'secondary', '200'), label: 'Automatic · follows background.secondary (neutral 200)', floor: 'neutral.200', secondary: 'neutral.200', what: 'Secondary at neutral 200' },
  // With a `floorStep` set the engine's floor is that step; the Auto option names the floor Auto would restore.
  { brand: 'prism3', mode: 'light', edit: () => { F.setSurfaceTier('light', 'secondary', '200'); F.setSurfaceFloor('light', '100'); }, label: 'Automatic · follows background.secondary (neutral 200)', floor: 'neutral.200', secondary: 'neutral.200', what: 'Secondary at neutral 200, floorStep 100 set' },
];
for (const c of FLOOR_CASES) {
  reset((exampleBrands as Record<string, BrandInput>)[c.brand]);
  c.edit();
  store.rebuild();
  const eng = engineFloor(c.mode);
  const label = F.floorAutoLabel(c.mode);
  ok(eng.against === c.floor && eng.secondary === c.secondary && label === c.label,
    `${c.brand} ${c.mode === 'light' ? 'Light' : 'Dark'}, ${c.what}: the engine's Auto floor is ${c.floor} (foreground.brand.against ${eng.against}), background.secondary ${c.secondary} (${eng.secondary}), and the floor's Auto reads ${JSON.stringify(c.label)} (read ${JSON.stringify(label)})`);
}
// The last case still has floorStep 100 set: the engine measures against neutral.100, which the Auto option does not name.
const fbSet = roleIn(allModes(), 'foreground.brand', 'light') as { against?: string } | undefined;
ok(fbSet?.against === 'neutral.100', `with floorStep 100 set, the engine's live floor is neutral.100 (${fbSet?.against}), not what the Auto option names`);
// Every Page choice, both modes, every corpus brand: the label names the engine's floor, in the form the engine's
// own two reads imply (the floor IS the tier → "follows"; otherwise the floor alone). The plain form's Page choices
// are written out, so a choice that moves between forms fails by name.
const PLAIN_FORM: Record<'light' | 'dark', string[]> = { light: ['950', 'black'], dark: ['white', '025', '050', 'black'] };   // black since #5976: its floor is the lifted menu's step, 900
for (const brand of ['prism3', 'aurora', 'harbor']) {
  for (const mode of ['light', 'dark'] as const) {
    const wrong: string[] = [], plain: string[] = [];
    let n = 0;
    reset((exampleBrands as Record<string, BrandInput>)[brand]);
    for (const { key } of F.pageSteps()) {
      reset((exampleBrands as Record<string, BrandInput>)[brand]);
      F.setSurfaceBase(mode, key);
      store.rebuild();
      n++;
      const eng = engineFloor(mode);
      const shown = (eng.against ?? '').split('.').join(' ');
      const want = eng.against === eng.secondary ? `Automatic · follows background.secondary (${shown})` : `Automatic · ${shown}`;
      if (eng.against !== eng.secondary) plain.push(key);
      const got = F.floorAutoLabel(mode);
      if (got !== want) wrong.push(`${key}: ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    }
    ok(n > 20 && wrong.length === 0 && JSON.stringify(plain) === JSON.stringify(PLAIN_FORM[mode]),
      `${brand} ${mode}: each of the ${n} Page choices names the engine's floor; the floor is not the tier for ${JSON.stringify(plain)} (want ${JSON.stringify(PLAIN_FORM[mode])})${wrong.length ? ` — wrong: ${wrong.join('; ')}` : ''}`);
  }
}

// A Secondary pick re-derives a floor-gated role against it (option A).
reset();
const textSecBefore = roleIn(allModes(), 'text.secondary', 'light') as { path?: string; against?: string } | undefined;
F.setSurfaceTier('light', 'secondary', '200');
store.rebuild();
const textSec = roleIn(allModes(), 'text.secondary', 'light') as { path?: string; against?: string } | undefined;
ok(textSecBefore?.against === 'neutral.050' && textSec?.against === 'neutral.200' && textSec.path !== textSecBefore.path,
  `Secondary at neutral 200: the engine re-derives the floor-gated text.secondary against neutral.200 (against ${textSecBefore?.against} → ${textSec?.against}, ${textSecBefore?.path} → ${textSec?.path})`);
ok(F.floorAutoLabel('dark') === 'Automatic · follows background.secondary (neutral 850)', `and Dark's floor Auto is untouched (read ${JSON.stringify(F.floorAutoLabel('dark'))})`);

// ── 10. the contrast floor offers only a page ground's step ───────────────────────────────────────────
console.log('\n10. The contrast floor picker offers only a step a page ground sits on (owner decision Q57 A, #2227; oracle: literals, the engine)');
// The steps are typed per case. The engine is the second witness: every neutral step in the mode builds as the
// floor exactly when it is offered, and is refused by its sentence otherwise.
const FLOOR_OFFER_CASES: Array<{ mode: 'light' | 'dark'; edit: () => void; want: string[]; what: string }> = [
  { mode: 'light', edit: () => {}, want: ['050', '100'], what: 'as loaded (Page White, a fixed primitive, not a step)' },
  { mode: 'dark', edit: () => {}, want: ['800', '850', '900'], what: 'as loaded' },
  { mode: 'light', edit: () => F.setSurfaceBase('light', '200'), want: ['200', '250', '300'], what: 'Page neutral 200' },
  { mode: 'light', edit: () => F.setSurfaceTier('light', 'secondary', '200'), want: ['100', '200'], what: 'Secondary at neutral 200' },
  { mode: 'light', edit: () => F.setSurfaceBase('light', 'black'), want: [], what: 'Page Black (no ground sits on a neutral step)' },
];
for (const c of FLOOR_OFFER_CASES) {
  reset();
  c.edit();
  store.rebuild();
  const got = F.floorGroundSteps(c.mode).map((s) => s.key);
  const hexOk = F.floorGroundSteps(c.mode).every((s) => s.hex === F.stepHex(nPal, s.key));
  ok(JSON.stringify(got) === JSON.stringify(c.want) && hexOk,
    `${c.mode === 'light' ? 'Light' : 'Dark'}, ${c.what}: the floor picker offers ${c.want.length ? c.want.join(', ') : 'no step'} (offered ${got.join(', ') || 'none'})`);
  const disagree: string[] = [];
  for (const step of F.stepsOf(nPal)) {
    const b = structuredClone(store.brandState);
    (b.surfaces ??= {})[c.mode] = { ...(b.surfaces[c.mode] ?? {}), floorStep: Number(step) };
    let refused: string | null = null;
    try { resolveAllModes(brandTheme(b)); } catch (e) { refused = (e as Error).message; }
    const offered = got.includes(step);
    const sentence = refused?.startsWith(`surfaces.${c.mode}.floorStep: ${Number(step)} is not a step a ${c.mode} page ground sits on`) ?? false;
    // 950 on a dark brand with no page of its own means "the floor is the page", so a brief from before #5792 still builds.
    // The picker doesn't offer it: the page is 900 there.
    if (step === '950' && c.mode === 'dark' && c.what === 'as loaded') { if (refused != null) disagree.push(`950 on a page the brand never declared, engine refused: ${refused}`); continue; }
    if (offered ? refused != null : !sentence) disagree.push(`${step} ${offered ? `offered, engine refused: ${refused}` : `not offered, engine ${refused == null ? 'built it' : `threw: ${refused}`}`}`);
  }
  ok(disagree.length === 0, `and the engine builds each offered step as the floor and refuses every other by sentence${disagree.length ? ` — ${disagree.join('; ')}` : ''}`);
}

// ── 11. the studio's floor sentences (owner decisions Q67 B, Q69 A, Q70 A, Q74 B, Q75 A, Q76 A on #2250) ─────────────────────
console.log('\n11. A floor refusal reads in the studio\'s words; a background that moves off the floor resets it to Auto (Q67 B, Q69 A, Q70 A; oracle: literals)');
// Every sentence is typed here, never read from the module. The engine's own sentence opens with the key it refuses,
// so "never shown verbatim" is that it appears nowhere the studio shows a message. An import names the
// file's own key, `floorStep`, bare (Q76 A), so the pattern is the engine's phrasing, not that word.
const ENGINE_WORDS = /surfaces\.(light|dark)\.floorStep|is not a step a|page ground sits on/;
const withFloor = (mode: 'light' | 'dark', floorStep: number, base?: string | number): BrandInput => {
  const b = structuredClone(prism3);
  (b.surfaces ??= {})[mode] = { ...(b.surfaces[mode] ?? {}), ...(base !== undefined ? { base } : {}), floorStep } as never;
  return b;
};
const REFUSAL_CASES: Array<{ input: BrandInput; want: string; wantImport: string; what: string }> = [
  { input: withFloor('light', 400), want: 'The contrast floor has to match a page background in Light. Choose 050 or 100, or return to Automatic.',
    wantImport: 'The contrast floor has to match a page background in Light. Choose 050 or 100, or remove floorStep to use Automatic.', what: 'Light, floor 400 on a White page (two steps)' },
  { input: withFloor('dark', 400), want: 'The contrast floor has to match a page background in Dark. Choose 800, 850 or 900, or return to Automatic.',
    wantImport: 'The contrast floor has to match a page background in Dark. Choose 800, 850 or 900, or remove floorStep to use Automatic.', what: 'Dark, floor 400 (three steps)' },
  { input: withFloor('light', 400, 950), want: 'The contrast floor has to match a page background in Light. Choose 950, or return to Automatic.',
    wantImport: 'The contrast floor has to match a page background in Light. Choose 950, or remove floorStep to use Automatic.', what: 'Light, floor 400 on a neutral 950 page (one step)' },
  { input: withFloor('light', 400, 'black'), want: 'No page background in Light sits on a neutral step, so the contrast floor stays on Automatic.',
    wantImport: 'No page background in Light sits on a neutral step, so the contrast floor stays on Automatic.', what: 'Light, floor 400 on a Black page (no step)' },
  // Both modes off-ground at once: the mode being reworded must be read with the OTHER mode's floor removed too, or
  // that floor throws and the engine's sentence passes through verbatim (#2250 review). The engine refuses Light first.
  { input: (() => { const b = withFloor('light', 400); (b.surfaces ??= {}).dark = { ...(b.surfaces.dark ?? {}), floorStep: 400 } as never; return b; })(),
    want: 'The contrast floor has to match a page background in Light. Choose 050 or 100, or return to Automatic.',
    wantImport: 'The contrast floor has to match a page background in Light. Choose 050 or 100, or remove floorStep to use Automatic.', what: 'Light and Dark both floor 400 (both off-ground)' },
];
for (const c of REFUSAL_CASES) {
  let engine: string | null = null;
  try { resolveAllModes(brandTheme(structuredClone(c.input))); } catch (e) { engine = (e as Error).message; }
  ok(!!engine && ENGINE_WORDS.test(engine), `#2250 ${c.what}: the engine refuses it in its own words, for agents (threw ${JSON.stringify(engine)})`);
  reset();
  Object.assign(store.brandState, structuredClone(c.input));
  store.rebuild();
  ok(store.lastError === c.want, `#2250 ${c.what}: the error bar's message is the studio sentence (read ${JSON.stringify(store.lastError)})`);
  ok(!ENGINE_WORDS.test(store.lastError ?? '') && !/floorStep/.test(store.lastError ?? ''), `#2250 ${c.what}: the error bar's message carries none of the engine's sentence, nor its key`);
  const imp = validateDesignMd(toDesignMd(c.input));
  const text = 'error' in imp ? importErrorText(imp.error) : null;
  ok(!!text && text.includes(`This design.md couldn’t be loaded. ${c.wantImport}`) && 'error' in imp && imp.error.line != null,
    `#2250 ${c.what}: a design.md import is refused with the studio sentence, on its line (read ${JSON.stringify(text)})`);
  ok(!ENGINE_WORDS.test(text ?? ''), `#2250 ${c.what}: the import's message carries none of the engine's sentence`);
}
// Another refusal keeps the engine's words: only the floor's is reworded.
reset();
Object.assign(store.brandState, { surfaces: { light: { base: 12345 } } });
store.rebuild();
ok(!!store.lastError && store.lastError.startsWith('surfaces.light.base'), `#2250 a refusal that is not the floor's keeps the engine's words (read ${JSON.stringify(store.lastError)})`);

// Q69 A: a background that moves off a set floor resets it to Auto, with the notice; one that keeps it does not.
const RESET_CASES: Array<{ floor: string; edit: () => void; reset: boolean; notice: string | null; what: string }> = [
  { floor: '050', edit: () => F.setSurfaceTier('light', 'secondary', '200'), reset: true,
    notice: 'The contrast floor is back on Automatic — neutral 050 is no longer a page background in Light.', what: 'floor 050, Secondary moves to neutral 200' },
  { floor: '100', edit: () => F.setSurfaceBase('light', '200'), reset: true,
    notice: 'The contrast floor is back on Automatic — neutral 100 is no longer a page background in Light.', what: 'floor 100, Primary moves to neutral 200' },
  { floor: '100', edit: () => F.setSurfaceTier('light', 'secondary', '200'), reset: false, notice: null, what: 'floor 100, Secondary moves to neutral 200 (Tertiary keeps 100)' },
];
for (const c of RESET_CASES) {
  reset();
  F.setSurfaceFloor('light', c.floor);
  store.rebuild();
  F.clearFloorReset();
  c.edit();
  store.rebuild();
  const fs = store.brandState.surfaces?.light?.floorStep;
  ok(c.reset ? fs === undefined : fs === Number(c.floor), `#2250 ${c.what}: the floor ${c.reset ? 'resets to Auto' : `stays ${c.floor}`} (floorStep ${fs})`);
  ok(store.lastError === null, `#2250 ${c.what}: the brand resolves, so the error bar stays quiet (read ${JSON.stringify(store.lastError)})`);
  ok(F.floorResetNotice('light') === c.notice, `#2250 ${c.what}: the notice reads ${JSON.stringify(c.notice)} (read ${JSON.stringify(F.floorResetNotice('light'))})`);
}
// Return to Auto on a tier moves the grounds too.
reset();
F.setSurfaceTier('light', 'secondary', '200');
F.setSurfaceFloor('light', '200');
store.rebuild();
F.clearFloorReset();
F.setSurfaceTier('light', 'secondary', undefined);
store.rebuild();
ok(store.brandState.surfaces?.light?.floorStep === undefined && store.lastError === null
  && F.floorResetNotice('light') === 'The contrast floor is back on Automatic — neutral 200 is no longer a page background in Light.',
  `#2250 floor 200 on Secondary 200, Secondary back to Auto: the floor resets, with the notice (floorStep ${store.brandState.surfaces?.light?.floorStep}, notice ${JSON.stringify(F.floorResetNotice('light'))})`);
ok(F.floorResetNotice('dark') === null, '#2250 and the notice is Light\'s alone');

// ── 12. #3366: what the contrast floor checks, read from the engine, held to a literal list ───────────────
// Owner decision Q3366.4 A. EXPECTED is typed here, group by group, from the issue's measured table: never derived
// from `FLOOR_GROUPS` or from `floorGroups`, so a group dropped from the module, a rule that stops matching, and a
// role the engine stops measuring on the floor each fail, by the group's name (docs/34 shape 1). ACTUAL is
// `floorGroups` over the engine's own `resolveAllModes`, for every mode of every example brand, so the count the
// page prints ("The background 47 …") is the one asserted. A role the engine starts measuring on the floor fails
// too, through `other` and the total. Then the "not checked" line (Q3366.5 A, redrafted in #5185) is held to the engine:
// primary and subtle text and icons, button text and every border but the disabled one are measured on a page background in every one of
// those modes, and text and icons on a fill on that fill.
// Mutations (each fails here by name): drop `disabled` from FLOOR_GROUPS → `… the "disabled" group (Disabled text, icon and
// border) holds exactly …`; another border measured on the floor → `… the only borders the floor governs are …`.
// #5185 B: the subtle class checked regardless of `hasSubtleInks` → `prism3 light: the "not checked" line holds for subtle text
// and icons: each of 0 …` (13 modes); the opted-in fixture dropped → `#5185 B: the "not checked" line's subtle class was
// held, non-empty, in the opted-in fixture's 5 modes — held in 0`.
console.log('\n12. The contrast floor\'s groups: every role the engine measures on the floor, in six groups (#3366, Q3366.4 A; oracle: literals)');
const FLOOR_EXPECTED: Record<string, { label: string; roles: string[] }> = {
  links: { label: 'Links', roles: ['text.link.rest', 'text.link.hover', 'text.link.visited', 'text.link.focused', 'text.link.pressed',
    'icon.link.rest', 'icon.link.hover', 'icon.link.visited', 'icon.link.focused', 'icon.link.pressed'] },
  status: { label: 'Brand and status text, icons', roles: ['text.brand', 'text.success', 'text.warning', 'text.danger', 'text.info',
    'icon.brand', 'icon.success', 'icon.warning', 'icon.danger', 'icon.info'] },
  secondary: { label: 'Secondary text, placeholder', roles: ['text.secondary', 'icon.secondary', 'icon.tertiary', 'field.placeholder'] },
  disabled: { label: 'Disabled text, icon and border', roles: ['disabled.text', 'disabled.icon', 'disabled.border'] },  // the border since #2750
  bold: { label: 'Bold fills', roles: ['foreground.brand', 'foreground.success', 'foreground.warning', 'foreground.info', 'foreground.danger'] },
  buttons: { label: 'Button fills', roles: ['primary', 'destructive', 'neutral'].flatMap((c) => ['rest', 'hover', 'pressed', 'focused', 'selected'].map((st) => `interactive.${c}.fill.${st}`)) },
};
const FLOOR_ORDER = ['links', 'status', 'secondary', 'disabled', 'bold', 'buttons'];
const FLOOR_TOTAL = 47;  // 48 until #6693 removed text.tertiary; 47 until #2750 measured disabled.border on the floor
const sortJ = (xs: readonly string[]): string => JSON.stringify([...xs].sort());
let floorModes = 0;
// #5185 B: no example brand opts in to the subtle inks, so one opted-in fixture joins the sweep, or the "not checked"
// line's subtle class would be checked only for its absence (docs/34: a claim held nowhere is vacuous).
let subtleModes = 0;
const FLOOR_BRANDS: Array<[string, BrandInput]> = [
  ...['prism3', 'aurora', 'harbor'].map((b): [string, BrandInput] => [b, structuredClone((exampleBrands as Record<string, BrandInput>)[b])]),
  ['prism3 (statusSubtleInks)', { ...structuredClone((exampleBrands as Record<string, BrandInput>).prism3), statusSubtleInks: true } as BrandInput],
];
for (const [brand, input] of FLOOR_BRANDS) {
  for (const md of resolveAllModes(brandTheme(input))) {
    floorModes++;
    const at = `${brand} ${md.mode}`;
    const g = F.floorGroups(md.roles as Record<string, F.FillRole | undefined>);
    ok(JSON.stringify(g.groups.map((x) => x.id)) === JSON.stringify(FLOOR_ORDER), `${at}: the floor's groups are the six, in order — read ${JSON.stringify(g.groups.map((x) => x.id))}`);
    for (const id of FLOOR_ORDER) {
      const want = FLOOR_EXPECTED[id];
      const got = g.groups.find((x) => x.id === id);
      ok(!!got && got.label === want.label && sortJ(got.roles) === sortJ(want.roles) && want.roles.includes(got.sample),
        `${at}: the "${id}" group (${want.label}) holds exactly its ${want.roles.length} roles — read ${JSON.stringify(got ? { label: got.label, roles: got.roles, sample: got.sample } : null)}`);
    }
    ok(g.other.length === 0 && g.total === FLOOR_TOTAL, `${at}: every role measured on the floor is in a group, ${FLOOR_TOTAL} in all — read total ${g.total}, ungrouped ${JSON.stringify(g.other)}`);
    // #5185: the "not checked" line (`FLOOR_COPY.notChecked`, DRAFT) says primary and subtle text and icons, button text
    // and every border are measured on a page background, and text and icons on a fill on that fill. Each claim is held
    // here against the engine's own grounds, by role name, and each class is required to be present, so an empty
    // match cannot pass.
    const rs = md.roles as Record<string, { against?: string; min?: number } | undefined>;
    const floor = rs['foreground.brand']?.against;
    // A page background is a page tier, or its inverse twin for an inverse role (the inverse band's page).
    const PAGE_GROUNDS = ['primary', 'secondary', 'tertiary'].flatMap((t) => [`background.${t}`, `inverse.background.${t}`]);
    // "Every other border": every role with a `border` segment but those the floor governs, which are typed here, so a
    // border that moves onto the floor fails by name rather than leaving the class quietly (#5185 review B2).
    const FLOOR_BORDERS = ['disabled.border'];
    // The transparent border (#5637) is on no ground and has no contrast, so no line about contrast speaks of it.
    const isBorder = (k: string): boolean => /(^|\.)border(\.|$)/.test(k) && k !== 'border.transparent';
    const governedBorders = g.groups.flatMap((x) => x.roles).filter(isBorder);
    ok(sortJ(governedBorders) === sortJ(FLOOR_BORDERS), `${at}: the only borders the floor governs are ${JSON.stringify(FLOOR_BORDERS)}, drawn in its Disabled group — read ${JSON.stringify(governedBorders)}`);
    const classes: Array<[string, (k: string) => boolean]> = [
      ['primary text and icons', (k) => /^(text|icon)\.primary$/.test(k)],
      ['subtle text and icons', (k) => /^(text|icon)\.[^.]+-subtle$/.test(k)],
      ['button text', (k) => /^interactive\.[^.]+\.text\.[^.]+$/.test(k)],
      ['every other border', (k) => isBorder(k) && !FLOOR_BORDERS.includes(k)],
    ];
    // The subtle class is opt-in (#5185 B): present exactly when the mode has subtle inks, and then held like the rest;
    // absent otherwise, which is what `FLOOR_COPY.notChecked(hasSubtleInks)` drops from the line.
    const subtle = F.hasSubtleInks(rs);
    if (subtle) subtleModes++;
    for (const [name, takes] of classes) {
      const ks = Object.keys(rs).filter(takes);
      const off = ks.filter((k) => !PAGE_GROUNDS.includes(rs[k]?.against ?? '') || rs[k]?.against === floor);
      if (name === 'subtle text and icons' && !subtle) {
        ok(ks.length === 0, `${at}: without subtle inks the "not checked" line names none, and the mode has none — read ${JSON.stringify(ks)}`);
        continue;
      }
      ok(ks.length > 0 && off.length === 0, `${at}: the "not checked" line holds for ${name}: each of ${ks.length} is measured on a page background, never the floor (${floor}) — off it: ${JSON.stringify(off.map((k) => [k, rs[k]?.against]))}`);
    }
    const onFill = Object.keys(rs).filter((k) => /^(text|icon)\.on-/.test(k));
    const onFillOff = onFill.filter((k) => !/^(foreground|interactive)\./.test(rs[k]?.against ?? ''));
    ok(onFill.length > 0 && onFillOff.length === 0, `${at}: the "not checked" line holds for text and icons on a fill: each of ${onFill.length} is measured on its fill — off it: ${JSON.stringify(onFillOff.map((k) => [k, rs[k]?.against]))}`);
    ok(F.hasSubtleInks(rs) === Object.keys(rs).some((k) => /^text\.[^.]+-subtle$/.test(k)), `${at}: hasSubtleInks reads whether the mode has subtle inks`);
    // #5185: border.tertiary's fill-row picker carries the extra ground the engine holds it to at its own floor, and
    // inverse.foreground.tertiary's only where that ground's bar is its own (HC, 4.5:1 both): in light and dark it is
    // held to 3:1 and its ink to 4.5:1, a bar the picker does not draw, so it is left out.
    const btAlso = F.alsoGroundsOf(rs['border.tertiary'] as F.FillRole, rs as Record<string, F.FillRole | undefined>);
    const btGround = (rs['border.tertiary'] as F.FillRole).alsoAgainst?.against;
    ok(!!btGround && btAlso.length === 1 && btAlso[0] === (rs[btGround] as F.FillRole | undefined)?.hex,
      `${at}: border.tertiary's picker is also rated on ${btGround} (${(rs[btGround ?? ''] as F.FillRole | undefined)?.hex}) — read ${JSON.stringify(btAlso)}`);
    // #5792: status text's picker is rated on the quiet background as it SHOWS: laid over the page, its second tier, a card
    // and the raised panel, at 20% in a dark mode and at 10% (a hex alpha of 1a) in light on a gray page (#5976), its own solid
    // step elsewhere. The blend is this file's own arithmetic over the
    // resolved hexes. MUTATION: `alsoGroundsOf` returning the partner's bare hex → every dark mode fails here.
    const tn = rs['text.danger'] as F.FillRole, wash = rs['foreground.danger-subtle'] as F.FillRole;
    const over = /dark/.test(at) ? 0.2 : 26 / 255;
    const shows = (under: string): string => `#${[1, 3, 5].map((k) => Math.round(parseInt(under.slice(k, k + 2), 16) * (1 - over) + parseInt(wash.hex.slice(k, k + 2), 16) * over).toString(16).padStart(2, '0')).join('')}`;
    const wantGrounds = wash.alpha === undefined ? [wash.hex] : ['background.primary', 'background.secondary', 'foreground.primary', 'foreground.raised'].map((g) => shows((rs[g] as F.FillRole).hex));
    const gotGrounds = F.alsoGroundsOf(tn, rs as Record<string, F.FillRole | undefined>);
    ok(JSON.stringify(gotGrounds.map((h) => h.toLowerCase())) === JSON.stringify(wantGrounds.map((h) => h.toLowerCase())),
      `#5792 ${at}: text.danger's picker is rated on its quiet background as it shows (${wantGrounds.join(', ')}) — read ${JSON.stringify(gotGrounds)}`);
    const ift = rs['inverse.foreground.tertiary'] as F.FillRole | undefined;
    const iftSame = ift?.alsoAgainst?.min === ift?.min;
    ok(!!ift?.alsoAgainst && F.alsoGroundsOf(ift, rs as Record<string, F.FillRole | undefined>).length === (iftSame ? 1 : 0),
      `${at}: inverse.foreground.tertiary's second ground (${ift?.alsoAgainst?.against} at ${ift?.alsoAgainst?.min}:1, its own floor ${ift?.min}:1) is in its picker ${iftSame ? 'as the bars match' : 'not at all, as the bars differ'}`);
  }
}
// Floor (docs/34 shape 9): the sweep ran over every mode it claims to, three brands with four modes each, plus prism3's
// Brand B (#1729).
// Plus the opted-in Prism3 fixture's five (#5185 B), the only modes where the subtle class is non-empty.
// 20 since #4472: prism3's Brand B is two modes, light and dark.
// 24 since #4472 phase 3: Brand B's HC light and HC dark, in prism3 and in the opted-in fixture.
ok(floorModes === 24, `the floor's groups were checked in 24 brand modes — checked ${floorModes}`);
ok(subtleModes === 8, `#5185 B: the "not checked" line's subtle class was held, non-empty, in the opted-in fixture's 8 modes — held in ${subtleModes}`);

// ── an added brand's own grays and colors (#4472 phase 3) ───────────────────────────────────────────────
// With an added brand's mode shown, every picker reads and writes the brand's own ramps. Harbor's pages sit on its own
// grays, typed here by name; the file's `neutral` ramp is the wrong answer. Mutation: `inMode` returning its argument.
console.log('\nAn added brand\'s grays (#4472)');
{
  const own = exampleBrands as Record<string, BrandInput>;
  // Harbor on a gray page: its own is on its sand palette since #5976, and these rows are about the gray steps.
  const ex = { ...own, harbor: { ...own.harbor, surfaces: { light: { base: 50 } } } as BrandInput };
  reset(addBrandAsModes(ex.prism3, ex.harbor).input);
  const ramp = (p: string): string => JSON.stringify(brandTheme(structuredClone(store.brandState)).palettes.find((x) => x.palette === p)?.steps.map((s) => s.hex));
  const field = F.FIELD_ROWS.find((r) => r.role === 'field.placeholder')!;
  store.setCurrentMode('harbor-light');
  const shown = JSON.stringify(F.pageSteps().slice(1, -1).map((s) => s.hex));
  ok(shown === ramp('harbor-neutral') && shown !== ramp('neutral'), '#4472 the page picker shows harbor\'s own grays in harbor\'s light');
  ok(F.floorGroundSteps('harbor-light').length > 0, `#4472 the contrast floor offers the steps harbor's page sits on (${F.floorGroundSteps('harbor-light').map((s) => s.key).join(', ')})`);
  F.setRowOverride('harbor-light', field, '600');
  ok(store.brandState.overrides?.['harbor-light']?.['field.placeholder']?.palette === 'harbor-neutral' && takes(),
    `#4472 an override in harbor's light is written on harbor's grays (${JSON.stringify(store.brandState.overrides?.['harbor-light']?.['field.placeholder'])})`);
  F.setSurfaceBase('harbor-light', '100'); F.setSurfaceFloor('harbor-light', F.floorGroundSteps('harbor-light')[0]!.key);
  ok(store.brandState.surfaces?.['harbor-light']?.floorStep !== undefined && takes(), '#4472 a floor set in harbor\'s light holds');
  // The floor's refusal and reset read the grounds off the brand's own grays. The steps are typed: harbor's light page, card
  // and band. Mutation: `groundStepsOf` reading the file's `neutral`.
  reset(addBrandAsModes(ex.prism3, ex.harbor).input);
  const grounds = groundStepsOf(store.brandState, 'harbor-light');
  ok(JSON.stringify(grounds) === '{"palette":"harbor-neutral","steps":["050","100","150"]}', `#4472 a floor in harbor's light can be on harbor's own 050, 100 or 150 (${JSON.stringify(grounds)})`);
  store.setCurrentMode('light');
  ok(F.paletteOf(field) === 'neutral', '#4472 the file\'s own light still draws from neutral');
  reset();
}

// ── #5976: every ground Color › Contrast and the pickers name has a color, on a page of its own palette too ─────
// The three hexes are the emission's, read from the committed file. MUTATION: `stepHex` reading the neutral ramp alone → both.
console.log('\n#5976 a ground on a palette page has its color');
for (const id of Object.keys(exampleBrands)) {
  store.loadInput((exampleBrands as Record<string, BrandInput>)[id]!, { kind: 'example', id });
  const all = resolveAllModes(store.theme), empty = rolePairs(all, all.map((m) => m.mode), groundHexer(F.stepHex), store.theme.colorFormat)
    .flatMap((p) => Object.entries(p.byMode).filter(([, c]) => c && !c.groundHex).map(([m, c]) => `${m} ${p.role} on ${c!.against}`));
  ok(empty.length === 0, `#5976 ${id}: every contrast pair has a ground color (${empty.length} without: ${empty.slice(0, 3).join('; ') || 'none'})`);
}
{
  store.loadInput((exampleBrands as Record<string, BrandInput>).harbor, { kind: 'example', id: 'harbor' });
  const tree = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/harbor.tokens.json'), 'utf8'));
  const steps = tree[Object.keys(tree).find((k) => !k.startsWith('$'))!].core.palette['sand'] as Record<string, { $value: string }>;
  const got = ['025', '050', '100'].map((k) => F.stepHex('sand', k)), want = ['025', '050', '100'].map((k) => steps[k]!.$value);
  ok(got.every((h, i) => !!h && h === want[i]), `#5976 harbor: the pickers find the page's three colors (${got.join(', ')}; emitted ${want.join(', ')})`);
}

// ── #6058: the Gradients switch keeps the brand's own gradients ─────────────────────────────────────────
// EXPECTED is typed here. Mutations that fail BY NAME: `setGradientsOn` writing `on` alone → `#6058 off then on …`;
// `keptGradients` keyed on anything but the load → `#6058 another brand …`.
console.log('\n#6058 the Gradients switch');
{
  reset();
  store.brandState.gradients = undefined;
  F.addGradient(); F.renameGradient(0, 'sunrise'); F.setStopStep(0, 0, 700); store.rebuild();
  const mine = JSON.stringify(store.brandState);
  ok(F.ownGradients().length === 1 && F.gradientLine(F.ownGradients()[0]!) === 'sunrise · linear, primary 700 → primary 350',
    `#6058 the brand's own gradient is named in one line (${F.ownGradients().map(F.gradientLine).join('; ')})`);
  F.setGradientsOn(false); store.rebuild();
  ok(store.brandState.gradients === false && F.ownGradients().length === 0, '#6058 off takes it out of the brand');
  F.setGradientsOn(true); store.rebuild();
  ok(JSON.stringify(store.brandState) === mine && takes(), `#6058 off then on leaves the gradients as they were (${JSON.stringify(store.brandState.gradients)})`);
  F.setGradientsOn(false); store.rebuild();
  const was = store.stashForLoad('mine')!;
  store.loadInput((exampleBrands as Record<string, BrandInput>).harbor, { kind: 'example', id: 'harbor' });
  F.setGradientsOn(false); F.setGradientsOn(true);
  ok(store.brandState.gradients === true || !JSON.stringify(store.brandState.gradients).includes('sunrise'), '#6058 another brand never gets them');
  store.restoreInput(was.input, was.provenance, was.lastGood);
  F.setGradientsOn(true); store.rebuild();
  ok(JSON.stringify(store.brandState) === mine, '#6058 Undo load, then on, brings them back');
  // A color renamed or removed while the switch is off, and the plugin's Reset (review of #6127). MUTATIONS: the kept
  // list not renamed in `renameBrandColor` → the first; `resetToSaved` not carrying it → the third and fourth.
  const palettes = (): string => F.readGradients()[0]!.stops.map((s) => s.palette).join(' ');
  const offWith = (name: string): void => { F.setGradientsOn(true); F.setStopPalette(0, 0, name); store.rebuild(); F.setGradientsOn(false); store.rebuild(); };
  const color = P.addBrandColor(); store.rebuild();
  const at = store.brandState.brandColors!.findIndex((c) => c.name === color);
  offWith(color);
  renamed(at, 'sky'); store.rebuild(); F.setGradientsOn(true); store.rebuild();
  ok(palettes() === 'sky primary' && store.lastError === null, `#6058 a color renamed while off is followed when the gradients come back (${palettes()}, ${store.lastError})`);
  F.setGradientsOn(false); store.rebuild();
  const says = P.removalEffects('sky');
  const beforeRemoval = structuredClone(store.brandState);
  P.removeBrandColor(at); store.rebuild(); F.setGradientsOn(true); store.rebuild();
  ok(palettes() === 'primary primary' && store.lastError === null && says.some((x) => /sunrise gradient/.test(x)), `#6058 a color removed while off falls to primary, and its confirm says so (${palettes()}, ${store.lastError}, ${JSON.stringify(says)})`);
  // Reset to the file's brand, saved with the gradients off: a new provenance, the same brand.
  store.putInput(beforeRemoval); F.setGradientsOn(true); F.setGradientsOn(false); offWith('sky');
  store.modesPosted()('written');   // Update file, which is where the plugin's saved brand comes from
  const saved = structuredClone(store.brandState);
  store.brandState.radiusScale = 1.5; store.rebuild();
  store.resetToSaved(saved, 'x'); F.setGradientsOn(true); store.rebuild();
  ok(palettes() === 'sky primary', `#6058 the plugin's Reset keeps them (${JSON.stringify(store.brandState.gradients).slice(0, 120)})`);
  F.setGradientsOn(false); store.rebuild();
  renamed(at, 'sea'); store.rebuild();
  store.resetToSaved(saved, 'x'); F.setGradientsOn(true); store.rebuild();
  ok(palettes() === 'sky primary' && store.lastError === null, `#6058 a rename that Reset undoes is undone in them too (${palettes()}, ${store.lastError})`);
  // #6183, each from the brand `saved`, its gradient on `sky`. MUTATIONS: `resetToSaved` carrying the kept list as it was → the
  // first; `removeBrandColor` leaving it alone → the third.
  const fromSaved = (): void => { store.initSession(structuredClone(beforeRemoval), { kind: 'file' }); F.setGradientsOn(true); offWith('sky'); };
  /** Update file, as `main.ts` does it: the brand is posted, and the run says it wrote. */
  const asSaved = (): BrandInput => { store.modesPosted()('written'); return structuredClone(store.brandState); };
  fromSaved(); { const s = asSaved(); P.renameBrandColor(at, 'sea'); store.rebuild(); const undo = store.resetToSaved(s, 'x')!;
    P.renameBrandColor(at, 'rose'); store.rebuild(); F.setGradientsOn(true); store.rebuild();
    ok(palettes() === 'rose primary' && store.lastError === null, `#6183 renamed, Reset, renamed again: the gradient follows the last name (${palettes()}, ${store.lastError})`);
    store.restoreInput(undo.input, undo.provenance, undo.lastGood); F.setGradientsOn(true); store.rebuild();
    ok(palettes() === 'sea primary', `#6183 and Undo reset still has the name from before the Reset (${palettes()})`); }
  // #6605: a brand loaded over the file's, and never written to it, keeps its set-aside gradients to itself. MUTATION: `same`
  // made `true` in `resetToSaved` → the first fails; `inFile.add` dropped from `modesPosted` → the third.
  const dusk = (): void => {
    store.loadInput(structuredClone((exampleBrands as Record<string, BrandInput>).harbor), { kind: 'example', id: 'harbor' });
    store.brandState.gradients = undefined;
    F.addGradient(); F.renameGradient(0, 'dusk'); store.rebuild(); F.setGradientsOn(false); store.rebuild();
  };
  const names = (): string => F.readGradients().map((g) => g.name).join(' ');
  fromSaved(); { F.setGradientsOn(false); store.rebuild(); const s = structuredClone(store.brandState); dusk();
    const undo = store.resetToSaved(s, 'x')!; F.setGradientsOn(true); store.rebuild();
    ok(!names().includes('dusk') && store.lastError === null, `#6605 Reset over another brand leaves that brand's gradient behind (${names()}, ${store.lastError})`);
    store.restoreInput(undo.input, undo.provenance, undo.lastGood); F.setGradientsOn(true); store.rebuild();
    ok(names() === 'dusk', `#6605 and Undo reset still has it (${names()})`); }
  fromSaved(); { dusk(); const s = asSaved(); store.brandState.radiusScale = 1.5; store.rebuild(); store.resetToSaved(s, 'x'); F.setGradientsOn(true); store.rebuild();
    ok(names() === 'dusk', `#6605 once Update file has written the loaded brand, it is the file's, and Reset keeps its gradient (${names()})`); }
  // #7031: the run's result marks the brand that was posted, not the one on screen when it lands. MUTATION: `modesPosted`
  // doing `inFile.add(provenance)` in place of `inFile.add(at)` → this arm, by name.
  fromSaved(); { F.setGradientsOn(false); store.rebuild(); const landed = store.modesPosted(), s = structuredClone(store.brandState); dusk(); landed('written');
    store.resetToSaved(s, 'x'); F.setGradientsOn(true); store.rebuild();
    ok(!names().includes('dusk') && store.lastError === null, `#7031 a brand loaded while Update file runs isn't the file's: Reset leaves its gradient behind (${names()}, ${store.lastError})`); }
  fromSaved(); P.removeBrandColor(at); P.addBrandColor(); store.brandState.brandColors![store.brandState.brandColors!.length - 1]!.name = 'sky'; store.rebuild();
  F.setGradientsOn(true); store.rebuild();
  ok(palettes() === 'primary primary' && store.lastError === null, `#6183 removed, then another color takes the name: the stop stays on primary (${palettes()}, ${store.lastError})`);
  fromSaved(); { const s = asSaved(); P.removeBrandColor(at); store.rebuild(); store.resetToSaved(s, 'x'); F.setGradientsOn(true); store.rebuild();
    ok(palettes() === 'sky primary', `#6183 removed, then Reset puts the color back: the gradient has it again (${palettes()})`); }
  // The orders the review of #6527 found, each put back in its own color, never primary or another's. MUTATIONS: `modesPosted`
  // not recording the colors → the first and the last; `resetToSaved` reusing the provenance → the third.
  const back = (want: string, says: string): void => { F.setGradientsOn(true); store.rebuild(); ok(palettes() === want && store.lastError === null, `#6183 ${says} (${palettes()}, want ${want}, ${store.lastError})`); };
  fromSaved(); P.renameBrandColor(at, 'sea'); store.rebuild(); { const s = asSaved(); P.removeBrandColor(at); store.rebuild(); store.resetToSaved(s, 'x');
    back('sea primary', 'renamed, Update file, removed, Reset: the gradient has the saved color again'); }
  fromSaved(); { const s = asSaved(); P.renameBrandColor(at, 'sea'); store.rebuild(); store.resetToSaved(s, 'x'); P.removeBrandColor(at); store.rebuild(); store.resetToSaved(s, 'x');
    back('sky primary', 'renamed, Reset, removed, Reset: the gradient has its color again'); }
  // As on the web: no saved brand, so Reset goes back to the brand as opened, with its gradients off.
  store.initSession({ ...structuredClone(beforeRemoval), gradients: false }, { kind: 'file' }); offWith('sky');
  P.renameBrandColor(at, 'sea'); P.addBrandColor(); P.renameBrandColor(store.brandState.brandColors!.length - 1, 'sky'); store.rebuild();
  { const undo = store.resetToSaved(null, 'x')!; store.restoreInput(undo.input, undo.provenance, undo.lastGood);
    back('sea primary', 'renamed, another color takes the name, Reset, Undo reset: the gradient is on its own color'); }
  fromSaved(); P.renameBrandColor(at, 'sea'); store.rebuild(); { const s = asSaved(); P.renameBrandColor(at, 'rose'); store.rebuild(); store.resetToSaved(s, 'x');
    back('sea primary', 'renamed, Update file, renamed again, Reset: the gradient has the saved name'); }
  // The review of 2026-12-26: single colors that take each other's names. `sky` and `sea` are two colors in the save, a stop on
  // each. MUTATION: `resetToSaved` giving a stop the newest name it has had that the saved brand holds → the first three.
  const two = (): void => { store.initSession(structuredClone(beforeRemoval), { kind: 'file' }); P.addBrandColor(); P.renameBrandColor(store.brandState.brandColors!.length - 1, 'sea');
    F.setGradientsOn(true); F.setStopPalette(0, 0, 'sky'); F.setStopPalette(0, 1, 'sea'); store.rebuild(); F.setGradientsOn(false); store.rebuild(); };
  const name = (from: string, to: string): void => { const why = P.renameBrandColor(store.brandState.brandColors!.findIndex((c) => c.name === from), to); if (why !== null) throw new Error(`premise: ${to} refused: ${why}`); store.rebuild(); };
  two(); { const s = asSaved(); name('sea', 'rose'); name('sky', 'sea'); store.resetToSaved(s, 'x'); back('sky sea', 'one color renamed to another\'s old name, Reset: each stop has its own color'); }
  two(); { const s = asSaved(); name('sky', 'rose'); name('sea', 'sky'); store.resetToSaved(s, 'x'); back('sky sea', 'and the other way round'); }
  two(); { const s = asSaved(); name('sky', 'rose'); name('sea', 'sky'); name('rose', 'sea'); store.resetToSaved(s, 'x'); back('sky sea', 'two colors swap names, Reset: each stop has its own color'); }
  two(); { const s = asSaved(); name('sky', 'rose'); name('rose', 'sky'); store.resetToSaved(s, 'x'); back('sky sea', 'renamed and renamed back, Reset: nothing moved'); }
  // Removed and saved, then a new color takes the name and is saved too: the stop was on neither. A color
  // added since the save isn't in it.
  two(); P.removeBrandColor(store.brandState.brandColors!.findIndex((c) => c.name === 'sky')); P.addBrandColor(); name(store.brandState.brandColors!.at(-1)!.name, 'sky');
  { const s = asSaved(); store.brandState.radiusScale = 1.5; store.rebuild(); store.resetToSaved(s, 'x'); back('primary sea', 'removed, another color takes the name, Update file, Reset: the stop stays on primary'); }
  two(); { const auto = P.addBrandColor(); store.rebuild(); const s = asSaved(); name(auto, 'rose'); P.removeBrandColor(store.brandState.brandColors!.findIndex((c) => c.name === 'sea')); store.rebuild();
    F.setGradientsOn(true); store.rebuild(); const fresh = P.addBrandColor(); store.rebuild(); F.setStopPalette(0, 0, fresh); store.rebuild(); F.setGradientsOn(false); store.rebuild();
    if (fresh !== auto) throw new Error(`premise: ${fresh} is not ${auto}`);
    store.resetToSaved(s, 'x'); back('primary primary', 'a color added since the save takes a saved name, Reset: the stop falls to primary'); }
  // A run that is still going when a color is renamed, and one that stopped part-way: the save is what was posted, or the one before.
  two(); { const landed = store.modesPosted(), s = structuredClone(store.brandState); name('sea', 'rose'); name('sky', 'sea'); landed('written'); store.resetToSaved(s, 'x');
    back('sky sea', 'renamed while Update file ran, Reset: each stop has the posted name'); }
  two(); { const s = asSaved(); name('sea', 'rose'); name('sky', 'sea'); store.modesPosted()('part'); store.resetToSaved(s, 'x'); back('sky sea', 'an update that stopped part-way is no save'); }
  F.removeGradient(0); F.setGradientsOn(true);
  ok(store.brandState.gradients === true, '#6058 removed one by one, on ships the default gradient');
  reset();
}

// ── #5484 (Q-CT5 A): what is below contrast, traced to the color a person set, and fixed there ──────────────────────
// The ratios and shades are typed; the brand after a fix is held against the brand as it was loaded. MUTATIONS → by name:
// `causeOf` returning the failing role always → `traces every failure to the one color set by hand`; `drawnFrom` returning
// its role → the same, on a button's text; `auto` reading the held shade → `says what was chosen and what Automatic is`.
{
  const held = (role: string, palette: string, step: string): void => {
    const b = structuredClone(prism3) as { overrides?: Record<string, Record<string, unknown>> };
    b.overrides = { ...b.overrides, light: { ...b.overrides?.light, [role]: { palette, step } } };
    reset(b as BrandInput);
  };
  reset();
  ok(CF.fixesIn('light').length === 0 && CF.fixesIn('dark').length === 0, '#5484 the example brand needs no fix in Light or Dark');
  held('text.secondary', 'neutral', '300');
  const [f, ...more] = CF.fixesIn('light');
  ok(more.length === 0 && f?.lead.role === 'text.secondary' && f.lead.check.ratio.toFixed(2) === '2.05' && f.lead.check.min === 4.5 && f.also.map((x) => x.role).join() === 'icon.secondary',
    `#5484 a text color set too light is one fix, and the icon that matches it goes with it (${JSON.stringify([f?.lead.role, f?.lead.check.ratio, f?.also.map((x) => x.role), more.length])})`);
  const auto = f!.set!.auto()!;
  ok(JSON.stringify([f?.set?.held, auto.path?.split('.').slice(-2)]) === '[{"palette":"neutral","step":"300"},["neutral","550"]]' && CF.autoRatio(f!, 'light')!.toFixed(2) === '4.87',
    `#5484 the fix says what was chosen and what Automatic is (${JSON.stringify([f?.set?.held, auto.path])})`);
  ok(CF.fixesIn('dark').length === 0, '#5484 a color set in Light needs no fix in Dark');
  // Trying a shade is not making it: the brand, the theme and what is kept stay as they were.
  const mine = JSON.stringify(store.brandState), live = store.brandState, was = store.theme, good = JSON.stringify(store.lastGoodInput);
  const at550 = CF.rateShade(f!, 'light', { palette: 'neutral', step: '550' }), at300 = CF.rateShade(f!, 'light', { palette: 'neutral', step: '300' });
  ok(at550?.ratio.toFixed(2) === '4.87' && at550.below === false && at300?.ratio.toFixed(2) === '2.05' && at300.below === true,
    `#5484 a shade is rated by what the color would measure after it (${JSON.stringify([at550, at300])})`);
  ok(store.brandState === live && JSON.stringify(store.brandState) === mine && store.theme === was && JSON.stringify(store.lastGoodInput) === good, '#5484 rating a shade leaves the brand and the theme as they were');
  f!.set!.write(undefined); store.rebuild();
  ok(pristine() && CF.fixesIn('light').length === 0, '#5484 Use automatic leaves the brand as it was before the color was set');
  // One color set by hand at a time, on each kind of row: every failure it makes is one fix, on that color.
  for (const [role, palette, step, also] of [
    ['foreground.brand-subtle', 'primary', '800', 'text.link.rest'], ['interactive.primary.fill.hover', 'primary', '300', ''], ['interactive.primary.text.rest', 'primary', '300', 'interactive.primary.border.rest'],
    ['border.brand', 'primary', '200', ''], ['field.border.rest', 'neutral', '100', ''], ['inverse.text.secondary', 'neutral', '800', 'inverse.icon.secondary'],
  ] as const) {
    held(role, palette, step);
    const fixes = CF.fixesIn('light');
    ok(fixes.length === 1 && fixes[0]!.set?.role === role && fixes[0]!.set.held?.step === step && (!also || fixes[0]!.also.some((x) => x.role === also)),
      `#5484 traces every failure to the one color set by hand, ${role} (${JSON.stringify(fixes.map((x) => [x.lead.role, x.set?.role, x.also.map((y) => y.role)]))})`);
  }
  ok(JSON.stringify(['text.secondary', 'border.primary', 'interactive.primary.fill.hover', 'inverse.interactive.neutral.icon.rest', 'text.link.visited', 'disabled.text'].map(CF.plainName))
    === JSON.stringify(['Secondary text', 'Primary border', 'Primary buttons: fill, hover', 'Neutral buttons: icon, inverse', 'Text link, visited', 'Disabled text']), '#5484 a color is named in plain words, away from its section');
  reset();
}

console.log(`\n${executed - failed}/${executed} Surfaces & fills write assertions passed.`);
if (failed) process.exit(1);
