/**
 * Brand's writes (UI redesign S3), in Node, against the real store and the real engine.
 *
 *   npx tsx apps/studio/test-brand-input.ts
 *
 * `src/state/brand-input.ts` holds the rules the Brand page edits by: the namespace warning (T2), the name's
 * per-keystroke write without a rebuild (#1196), and the modes (Q3: high contrast dark follows dark). This
 * holds them where no DOM is needed, so a rule can fail here by name before any browser suite runs.
 *
 * INDEPENDENT OF WHAT IT CHECKS (docs/34). The expected warnings are concept v6's words, typed here; the
 * reserved names are the decision's (T2: `prism`, `pds3`); the mode sets are the owner's Q3, typed here; and
 * "the engine takes it" is the engine's own `brandTheme`, never the module's opinion of itself.
 */
import { brandTheme, resolveAllModes, resolvePreview, type BrandInput } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import * as store from './src/state/store';
import * as B from './src/state/brand-input';
import { BLANK_BRAND, seedFromColor } from './src/state/start-input';
import { MODE_REFS, paletteRemovalEffects } from './src/state/name-refs';

let executed = 0, failed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) { console.log(`  ✓ ${label}`); return; }
  failed++;
  console.error(`  ✗ ${label}`);
};
const prism3 = (exampleBrands as Record<string, BrandInput>).prism3;
/** The default theme without Brand B (#1729), its one custom mode: sections 3b and 4 build their custom modes from
 *  none, so their names and counts are the ones typed below. Section 6 works on the default theme as it ships. */
const withoutBrandB = (b: BrandInput): BrandInput => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(b);
  // Brand B's own surfaces (its snapshot of light's, #1946) go with it: no mode reads them once it is gone.
  const { 'brand-b-light': _s, 'brand-b-dark': _sd, ...surfaces } = (rest.surfaces ?? {}) as Record<string, unknown>;
  // And its own subtle-tint overrides (#4604 Q1 A), which name its ramps.
  const { 'brand-b-light': _o, 'brand-b-dark': _od, ...overrides } = (rest.overrides ?? {}) as Record<string, unknown>;
  return { ...rest, ...(rest.surfaces ? { surfaces: surfaces as BrandInput['surfaces'] } : {}), ...(rest.overrides ? { overrides: overrides as BrandInput['overrides'] } : {}), brandColors: (rest.brandColors ?? []).filter((c) => !c.name.startsWith('brand-b-')) };
};
const reset = (): void => store.initSession(withoutBrandB(prism3), { kind: 'example', id: 'prism3' });
const resetShipped = (): void => store.initSession(structuredClone(prism3), { kind: 'example', id: 'prism3' });
const takes = (): boolean => { try { brandTheme(structuredClone(store.brandState)); return true; } catch { return false; } };

console.log('\n1. The namespace (T2)');
reset();
ok(B.namespaceNote('pds3').kind === 'warn' && B.namespaceNote('pds3').text === 'pds3 is the default theme’s placeholder. Set your brand’s namespace before you export.',
  `a reserved namespace warns before export: pds3 — ${JSON.stringify(B.namespaceNote('pds3'))}`);
ok(B.namespaceNote('prism').kind === 'warn' && B.namespaceNote('prism').text === 'prism is reserved for the shipped catalog. Set your brand’s namespace before you export.',
  `a reserved namespace warns before export: prism — ${JSON.stringify(B.namespaceNote('prism'))}`);
ok(B.namespaceNote('acme').kind === 'hint', `any other namespace names its paths (${JSON.stringify(B.namespaceNote('acme'))})`);
ok(B.namespaceNote('Acme').kind === 'bad' && B.namespaceNote('2x').kind === 'bad', 'a namespace the engine would refuse says so');
ok(!B.renameNamespace('Acme') && store.brandState.root === 'pds3', 'a refused rename writes nothing');
ok(B.renameNamespace('acme') && store.brandState.root === 'acme' && takes(), 'a rename writes the namespace, and the engine takes it');

console.log('\n2. The name (#1196, #2915)');
reset();
let identity = 0;
const off = store.subscribe('identity', () => { identity++; });
let brand = 0;
const offB = store.subscribe('brand', () => { brand++; });
// #2915: the Brand name field is the display name (`BrandInput.name`, which the library cover shows); the id is the
// export slug and never moves with it. Mutation: `setName` writing `id` again → this check, by name.
B.setName('Acme Brand');
ok(store.brandState.name === 'Acme Brand' && store.lastGoodInput.name === 'Acme Brand' && store.brandState.id === 'prism3' && store.lastGoodInput.id === 'prism3',
  `the Brand name field writes name, not id (name "${store.brandState.name}", id "${store.brandState.id}"; last-good "${store.lastGoodInput.name}", "${store.lastGoodInput.id}")`);
ok(identity === 1 && brand === 0, `the name tells \`identity\` and never rebuilds (identity ${identity}, brand ${brand})`);
ok(B.shownName() === 'Acme Brand', `the field and the bar show the display name (${B.shownName()})`);
B.setName('   ');
ok(store.brandState.name === undefined && !('name' in store.lastGoodInput) && store.brandState.id === 'prism3', `an empty name clears it, and the id stays (${JSON.stringify(store.brandState.name)}, ${store.brandState.id})`);
ok(B.shownName() === 'prism3', `with no display name the field and the bar show the id as written (${B.shownName()})`);
off(); offB();

console.log('\n3. The modes (Q3)');
reset();
ok(JSON.stringify(B.modesOn()) === '["light","dark","hc-light","hc-dark"]', `the default theme ships four modes (${B.modesOn()})`);
const plan = B.planModeOff('dark');
ok(JSON.stringify(plan.off) === '["dark","hc-dark"]' && plan.confirm, `turning dark off takes high contrast dark with it, after a confirm (${JSON.stringify(plan)})`);
ok(B.setModeOff('dark') === null, 'the engine takes dark off');
ok(JSON.stringify(store.brandState.modes) === '["light","hc-light"]' && takes(), `dark off leaves light and high contrast light (${store.brandState.modes})`);
ok(B.hcDarkLocked(), 'high contrast dark is locked while dark is off');
B.setModeOn('hc-dark');
ok(JSON.stringify(store.brandState.modes) === '["light","hc-light"]', `a locked high contrast dark cannot be turned on (${store.brandState.modes})`);
B.setModeOn('dark');
ok(JSON.stringify(store.brandState.modes) === '["light","dark","hc-light"]' && !B.hcDarkLocked(), `dark back on leaves high contrast dark off, and unlocked (${store.brandState.modes})`);
ok(!B.planModeOff('wireframe').confirm, 'a mode with nothing to drop and nothing to take turns off at once');
// A dark override is listed before it goes, and goes with dark.
reset();
(store.brandState as unknown as { modeLevers: Record<string, unknown> }).modeLevers = { dark: { density: 'compact' } };
const withDrop = B.planModeOff('dark');
ok(withDrop.drops.includes('Setting: density = compact'), `turning dark off lists the dark setting it drops (${JSON.stringify(withDrop.drops)})`);
ok(B.setModeOff('dark') === null && store.brandState.modeLevers === undefined && takes(), 'and drops it, so the engine takes the result');


/** The first variant of the engine's authored `previewSpec`, reached without a deep import: `resolvePreview(...).spec`
 *  hands a variant that has no `weights` back by reference, so this is the shared object itself. */
const sharedPreviewVariant = (): { weights?: Record<string, string> } =>
  resolvePreview(brandTheme(structuredClone(prism3))).spec.components[0].variants[0] as { weights?: Record<string, string> };
/** #4548: no brand input reaches the one refusal only `resolvePreview` makes (an engine bug, by design), so the engine's
 *  own exported `previewSpec` is made unreadable to it: `resolveAllModes` never reads it, the store's rebuild does. It
 *  refuses only the first resolve (the candidate's: `commitAtomic` asks it first; one `resolvePreview` reads `weights`
 *  twice, so the getter refuses the first two reads and nothing after), so the brand being changed still
 *  resolves, as a brand the store holds does. Restored after `fn`. */
const whileOnlyPreviewRefusesTheCandidate = <T>(fn: () => T): T => {
  const v = sharedPreviewVariant();
  const saved = v.weights;
  let reads = 0;
  Object.defineProperty(v, 'weights', { configurable: true, enumerable: true, get: () => (reads++ < 2 ? { bogus: 'regular' } : saved) });
  try { return fn(); } finally { delete v.weights; if (saved) v.weights = saved; }
};

console.log('\n3a. Turning a mode off is asked as the store asks (#4548)');
reset();
const modesBefore = JSON.stringify(store.brandState);
const refused = whileOnlyPreviewRefusesTheCandidate(() => B.setModeOff('wireframe'));
ok(typeof refused === 'string' && JSON.stringify(store.brandState) === modesBefore, `a mode off that only the preview resolution refuses is refused, and the brand stays byte for byte (${refused})`);

console.log('\n3b. Dark off with a custom mode based on dark (#1946: a custom mode is a snapshot)');
// Before #1946 the engine refused this whole change. A custom mode now carries its own copy of its source's per-mode
// input, so Dark off is taken, dark's own data goes with it, and the custom mode keeps its copy and resolves as before.
reset();
const b0 = store.brandState as unknown as Record<string, unknown>;
b0.customModes = [{ name: 'promo', base: 'dark' }];
b0.modeLevers = { dark: { density: 'compact' }, promo: { density: 'spacious' } };
// A step the engine's own primary ramp carries, read from the resolved theme rather than guessed.
const pstep = store.theme.palettes.find((p) => p.palette === 'primary')!.steps[4];
b0.overrides = { dark: { 'text.link.default': { palette: 'primary', step: pstep.key } }, promo: { 'text.link.default': { palette: 'primary', step: pstep.key } } };
b0.modeAnchors = { dark: { primary: 400 } };
b0.surfaces = { light: { base: 100 }, dark: { base: 950 }, promo: { base: 900 } };
store.rebuild();
ok(store.lastError === null, `the setup resolves (${store.lastError ?? 'no error'})`);
const promoOf = (): string => JSON.stringify(resolveAllModes(brandTheme(structuredClone(store.brandState))).find((r) => r.mode === 'promo')?.roles ?? null);
const promoBefore = promoOf();
const promoInput = JSON.stringify(['overrides', 'modeLevers', 'modeAnchors', 'surfaces'].map((k) => (b0[k] as Record<string, unknown> | undefined)?.promo ?? null));
ok(B.setModeOff('dark') === null, 'turning dark off is taken while a custom mode is based on dark');
const b1 = store.brandState as unknown as Record<string, Record<string, unknown> | undefined>;
ok(JSON.stringify(store.brandState.modes) === '["light","hc-light"]' && ['overrides', 'modeLevers', 'modeAnchors', 'surfaces'].every((k) => !b1[k] || !('dark' in b1[k]!)),
  `dark and its own data are gone (modes ${JSON.stringify(store.brandState.modes)})`);
ok(JSON.stringify(store.brandState.customModes) === '[{"name":"promo","base":"dark"}]'
  && JSON.stringify(['overrides', 'modeLevers', 'modeAnchors', 'surfaces'].map((k) => b1[k]?.promo ?? null)) === promoInput,
  'the custom mode stays, with the record of where it started and its own per-mode input untouched');
store.rebuild();
ok(store.lastError === null && promoOf() === promoBefore, `the custom mode resolves exactly as before dark went (${store.lastError ?? 'same roles'})`);

console.log('\n3c. Adding a custom mode takes a snapshot of light (#1946)');
reset();
const b2 = store.brandState as unknown as Record<string, Record<string, unknown> | undefined>;
const lstep = store.theme.palettes.find((p) => p.palette === 'primary')!.steps[5];
b2.overrides = { light: { 'text.link.default': { palette: 'primary', step: lstep.key } } };
// No modeLevers.light: light's non-color levers are the brand-wide ones, which every mode shares (the engine refuses
// modeLevers.light), so there is nothing per-mode of light's to copy there.
b2.modeAnchors = { light: { primary: 600 } };
b2.surfaces = { light: { base: 50 } };
// outlineHoverFill is read only under opaque-fill, so the pick is live and its loss would show.
store.brandState.outlineInteraction = 'opaque-fill';
b2.outlineHoverFill = { light: { hover: 'neutral.100', sets: { primary: { hover: 'neutral.200' } } } };
store.rebuild();
ok(store.lastError === null, `light carries per-mode input of its own (${store.lastError ?? 'no error'})`);
// The five fields the schema's customModes description promises a snapshot of, typed here (docs/34). Every mode row
// of name-refs joins them, so a sixth row is checked too; and each typed field must be a mode row, so none is
// promised and silently left out of the table that copies it.
const PROMISED = ['overrides', 'modeLevers', 'modeAnchors', 'surfaces', 'outlineHoverFill'];
const rows = MODE_REFS.map((r) => r.field.replace(/\.<mode>$/, ''));
ok(PROMISED.every((k) => rows.includes(k)), `#1946: each promised snapshot field is a mode row of name-refs (rows: ${rows.join(', ')})`);
const SNAPSHOT = [...new Set([...PROMISED, ...rows])];
// modeLevers.light and modePalettes.light are the entries light cannot hold (the engine refuses both: light's levers are
// the brand-wide ones, and light is the baseline a palette swap moves away from, #1729), so they alone may stay unset.
// modePalettes' copy is held in 3d instead, from dark.
const unset = SNAPSHOT.filter((k) => b2[k]?.light === undefined && k !== 'modeLevers' && k !== 'modePalettes');
ok(unset.length === 0, `#1946: light carries an entry in every snapshot field but modeLevers and modePalettes, so a dropped copy would show (unset: ${unset.join(', ') || 'none'})`);
const lightInput = JSON.stringify(SNAPSHOT.map((k) => b2[k]?.light ?? null));
const added = B.addCustomMode();
const copied = (): string => JSON.stringify(SNAPSHOT.map((k) => b2[k]?.[added] ?? null));
ok(copied() === lightInput, `the new custom mode holds a copy of light's per-mode input (${copied()})`);
ok(JSON.stringify(store.brandState.customModes) === `[{"name":"${added}","base":"light"}]`, 'and keeps the record of the mode it started from');
store.rebuild();
const modeRoles = (m: string): string => JSON.stringify(resolveAllModes(brandTheme(structuredClone(store.brandState))).find((r) => r.mode === m)?.roles ?? null);
const addedBefore = modeRoles(added);
ok(store.lastError === null && addedBefore === modeRoles('light'), 'at creation it resolves exactly as light does');
// Edit light afterward, every per-mode field it has: the copy is deep, so none of it reaches the custom mode.
(b2.overrides!.light as Record<string, unknown>)['text.link.default'] = { palette: 'primary', step: lstep.key === pstep.key ? store.theme.palettes.find((p) => p.palette === 'primary')!.steps[6].key : pstep.key };
(b2.modeAnchors!.light as Record<string, unknown>).primary = 300;
(b2.surfaces!.light as Record<string, unknown>).base = 150;
(b2.outlineHoverFill!.light as Record<string, unknown>).hover = 'neutral.200';
store.rebuild();
ok(store.lastError === null && modeRoles('light') !== addedBefore, `light's edits are real: light moved (${store.lastError ?? 'resolved'})`);
ok(copied() === lightInput && modeRoles(added) === addedBefore, 'a later edit to light leaves the custom mode, and what it resolves to, as they were');

console.log('\n3d. The source is chosen at creation, then only recorded (#1946, owner decision O1 B, 2026-11-19)');
// EXPECTED: the owner's O1 B, typed here: creation asks Light or Dark and copies that mode's per-mode input; afterward
// `base` is a record nothing sets. ACTUAL: the store, and the engine's own resolution of the result.
reset();
const b3 = store.brandState as unknown as Record<string, Record<string, unknown> | undefined>;
const dstep = store.theme.palettes.find((p) => p.palette === 'primary')!.steps[3];
b3.overrides = { dark: { 'text.link.default': { palette: 'primary', step: dstep.key } } };
b3.modeLevers = { dark: { density: 'compact' } };
// A palette swap in dark (#1729's modePalettes, a mode row since the merge with #1946): light cannot hold one, so dark's
// is where its copy is checked.
b3.modePalettes = { dark: { primary: 'accent' } };
b3.surfaces = { light: { base: 50 }, dark: { base: 900 } };
store.rebuild();
ok(store.lastError === null, `dark carries per-mode input of its own (${store.lastError ?? 'no error'})`);
const DARK_FIELDS = ['overrides', 'modeLevers', 'modePalettes', 'surfaces'];
const darkInput = JSON.stringify(DARK_FIELDS.map((k) => b3[k]?.dark ?? null));
const fromDark = B.addCustomMode('dark');
ok(fromDark === 'custom-1' && JSON.stringify(store.brandState.customModes) === '[{"name":"custom-1","base":"dark"}]',
  `#1946 O1 B: a custom mode created from Dark records dark as where it started (${JSON.stringify(store.brandState.customModes)})`);
ok(JSON.stringify(DARK_FIELDS.map((k) => b3[k]?.['custom-1'] ?? null)) === darkInput,
  `#1946 O1 B: it holds a copy of dark's per-mode input, not light's (${JSON.stringify(DARK_FIELDS.map((k) => b3[k]?.['custom-1'] ?? null))})`);
store.rebuild();
const pageOf = (m: string): string | null => resolveAllModes(brandTheme(structuredClone(store.brandState))).find((r) => r.mode === m)?.roles['background.primary']?.path ?? null;
ok(store.lastError === null && pageOf('custom-1') === pageOf('dark') && pageOf('custom-1') !== pageOf('light'),
  `#1946 O1 B: a mode created from Dark resolves dark surfaces (custom-1 ${pageOf('custom-1')}, dark ${pageOf('dark')}, light ${pageOf('light')})`);
ok(modeRoles('custom-1') === modeRoles('dark'), '#1946 O1 B: at creation it resolves exactly as dark does');
// Nothing the Brand page writes through can move `base` after creation: no export of the module sets it.
const baseWriters = Object.entries(B).filter(([k, v]) => typeof v === 'function' && /base/i.test(k)).map(([k]) => k);
ok(baseWriters.length === 0, `#1946 O1 B: the base can't be changed after creation: no writer for it (${baseWriters.join(', ') || 'none'})`);
B.renameCustomMode(0, 'night');
ok(JSON.stringify(store.brandState.customModes) === '[{"name":"night","base":"dark"}]', '#1946 O1 B: a rename keeps the record of where it started');
// Dark off: dark has nothing of its own to copy, so it is not a source.
ok(B.setModeOff('dark') === null, 'dark turns off');
const before3d = JSON.stringify(store.brandState);
ok(B.addCustomMode('dark') === null && JSON.stringify(store.brandState) === before3d, '#1946 O1 B: with dark off, a custom mode cannot be created from dark, and nothing is written');
ok(B.addCustomMode() === 'custom-2' && store.brandState.customModes?.at(-1)?.base === 'light', '#1946 O1 B: Light stays the default source');

console.log('\n4. Custom modes and personality');
reset();
const name = B.addCustomMode();
ok(name === 'custom-1' && takes(), `a custom mode is added as custom-1, and the engine takes it (${name})`);
ok(!B.renameCustomMode(0, 'dark') && !B.renameCustomMode(0, 'Bad Name'), 'a custom mode cannot take a built-in name or a name that is not a slug');
ok(B.renameCustomMode(0, 'promo') && B.customModes()[0].name === 'promo' && takes(), 'a custom mode renames');
B.removeCustomMode(0);
ok(store.brandState.customModes === undefined, 'removing the last custom mode leaves none');
// D4 (#2487): a removed custom mode takes its per-mode data with it. The removal above is of a mode that never had any,
// so it could not tell. Here custom-1 carries all four per-mode keys, and dark and light keep their own entries in two of them, so
// the removal must take custom-1's entry out of each and leave theirs. The keys and values are typed here; "gone" is
// read off the brand, and "the engine still builds" is the engine's own `brandTheme`.
reset();
B.addCustomMode();
const pm = store.brandState as unknown as Record<string, Record<string, unknown> | undefined>;
const cstep = store.theme.palettes.find((p) => p.palette === 'primary')!.steps[4];
pm.overrides = { 'custom-1': { 'text.link.default': { palette: 'primary', step: cstep.key } } };
pm.modeLevers = { dark: { density: 'compact' }, 'custom-1': { density: 'spacious' } };
pm.modeAnchors = { 'custom-1': { primary: 400 } };
pm.surfaces = { light: { base: 'white' }, 'custom-1': { base: 100 } };
store.rebuild();
ok(store.lastError === null && takes(), `D4: custom-1 with overrides, modeLevers, modeAnchors and surfaces of its own resolves (${store.lastError ?? 'no error'})`);
B.removeCustomMode(0);
const left = ['overrides', 'modeLevers', 'modeAnchors', 'surfaces'].filter((k) => pm[k] && 'custom-1' in pm[k]!);
ok(left.length === 0 && store.brandState.customModes === undefined,
  `D4: removing custom-1 takes its entry out of overrides, modeLevers, modeAnchors and surfaces (still there: ${left.join(', ') || 'none'})`);
ok(pm.overrides === undefined && pm.modeAnchors === undefined
  && JSON.stringify(pm.modeLevers) === '{"dark":{"density":"compact"}}' && JSON.stringify(pm.surfaces) === '{"light":{"base":"white"}}',
  `D4: a key custom-1 emptied is gone, and the other modes' own entries stay (${JSON.stringify({ overrides: pm.overrides, modeLevers: pm.modeLevers, modeAnchors: pm.modeAnchors, surfaces: pm.surfaces })})`);
store.rebuild();
ok(store.lastError === null && takes(), `D4: after the removal the engine still builds the brand (${store.lastError ?? 'no error'})`);
B.setPersonality('soft', true);
ok(JSON.stringify(B.personality()) === '["soft"]' && takes(), 'a personality word is set, and the engine takes it');
B.setPersonality('soft', false);
ok(B.personality().length === 0 && !('personality' in store.brandState), 'unsetting the last word clears the field');

// #3976 (owner decision Q-PW1 A): the stored order is the pick order, and a word turns its opposite off. The engine
// reads the list first-listed-wins, so the order is what decides a setting two words share; the evidence of that is the
// engine's own note (`brandTheme`'s `notes`), not this module's. premium and bold are NOT opposites and both set the
// neutral fill (bold → strong, premium → subtle), which the prism3 example leaves unset. Bold is picked first, against
// the engine's own word order (premium before bold), so a list stored in that order fails here: bold's fill must stay.
console.log('\n5. Personality: pick order and opposites (#3976)');
const authoredOrder = (): string => JSON.stringify((store.brandState as unknown as { personality?: string[] }).personality ?? null);
reset();
B.setPersonality('bold', true);
B.setPersonality('premium', true);
ok(authoredOrder() === '["bold","premium"]', `#3976 the stored personality is the pick order: bold, then premium (stored ${authoredOrder()})`);
ok(JSON.stringify(B.personality()) === '["bold","premium"]', `#3976 the words on read back in the pick order (${JSON.stringify(B.personality())})`);
const notes = takes() ? brandTheme(structuredClone(store.brandState)).notes : [];
ok(notes.some((n) => n.startsWith("personality 'premium'") && n.includes("neutralEmphasis (already set by 'bold')")),
  `#3976 the engine gives the shared setting to the first word picked: premium keeps bold's neutral fill (${notes.filter((n) => n.startsWith('personality')).join(' | ')})`);
B.setPersonality('calm', true);
B.setPersonality('premium', false);
ok(authoredOrder() === '["bold","calm"]', `#3976 turning a word off keeps the others in their pick order (stored ${authoredOrder()})`);
// The owner's four pairs, typed here, never read from the engine's TRAIT_OPPOSITES: each way round, the second pick
// turns the first off, and a word outside the pair stays on.
for (const [a, b] of [['soft', 'sharp'], ['dense', 'generous'], ['calm', 'energetic'], ['bold', 'restrained']]) {
  for (const [first, second] of [[a, b], [b, a]]) {
    reset();
    B.setPersonality('premium', true);
    B.setPersonality(first, true);
    B.setPersonality(second, true);
    ok(authoredOrder() === JSON.stringify(['premium', second]) && takes(),
      `#3976 picking ${second} turns its opposite ${first} off, and premium stays on (stored ${authoredOrder()})`);
  }
}
ok(B.PERSONALITY_ORDER_LINE.length > 0 && B.PERSONALITY_ORDER_LINE.length <= 90, `#3976 the order line is one line of at most 90 characters (${B.PERSONALITY_ORDER_LINE.length})`);

console.log('\n6. Brand B, the default theme\'s second brand (#1729, a brand since #4472)');
// The default theme ships Brand B as two custom modes with a brand record, light and dark, each with a palette swap and
// a per-mode font. Renaming one carries its per-mode keys to the new name; removing one takes its keys out, and the
// engine still builds. Names and keys typed here.
resetShipped();
ok(JSON.stringify(B.customModes()) === '[{"name":"brand-b-light","base":"light","brand":"brand-b"},{"name":"brand-b-dark","base":"dark","brand":"brand-b"}]' && takes(), `#4472 the default theme ships Brand B's light and dark, each marked brand-b (${JSON.stringify(B.customModes())})`);
ok(B.renameCustomMode(0, 'second') && takes()
  && JSON.stringify(Object.keys(store.brandState.modePalettes ?? {}).sort()) === '["brand-b-dark","second"]' && JSON.stringify(Object.keys(store.brandState.modeLevers ?? {}).sort()) === '["brand-b-dark","second"]',
  `#1729 renaming brand-b-light carries its palette swap and its font to the new name (${JSON.stringify({ modePalettes: Object.keys(store.brandState.modePalettes ?? {}), modeLevers: Object.keys(store.brandState.modeLevers ?? {}) })})`);
resetShipped();
B.removeCustomMode(0);
ok(JSON.stringify(Object.keys(store.brandState.modePalettes ?? {})) === '["brand-b-dark"]' && JSON.stringify(Object.keys(store.brandState.modeLevers ?? {})) === '["brand-b-dark"]' && takes(),
  `#1729 removing brand-b-light takes its palette swap and its font with it, and the engine still builds (${JSON.stringify({ modePalettes: store.brandState.modePalettes, modeLevers: store.brandState.modeLevers })})`);

// Q-HC2: a custom mode can't take a name Brand B's high contrast uses, on or off, so no file is saved with the clash.
// Mutation: the check dropped from `renameCustomMode` → `#4472 … off`.
for (const hc of [true, false]) {
  resetShipped();
  if (!hc) store.brandState.modes = ['light', 'dark'];
  B.addCustomMode();
  const bytes = JSON.stringify(store.brandState);
  ok(!B.renameCustomMode(2, 'brand-b-hc-light') && !B.renameCustomMode(2, 'brand-b-hc-dark') && JSON.stringify(store.brandState) === bytes && B.renameCustomMode(2, 'brand-b-hc'),
    `#4472 a custom mode can't be named brand-b-hc-light or brand-b-hc-dark with high contrast ${hc ? 'on' : 'off'}, and nothing is written`);
}

// The removal confirm names each mode as the mode control shows it, "Brand B Light" and "Brand B Dark", never the slug
// (owner decision 2026-11-19 on #4269). The lines are typed here, not read from `name-refs.ts` or the label rule.
resetShipped();
const swapLines = paletteRemovalEffects(structuredClone(store.brandState), 'brand-b-accent').filter((l) => l.includes('swapped'));
ok(JSON.stringify(swapLines) === JSON.stringify(['In Brand B Light, accent is no longer swapped for brand-b-accent.', 'In Brand B Dark, accent is no longer swapped for brand-b-accent.']),
  `#1729 removing brand-b-accent confirms it for each of Brand B's modes (${JSON.stringify(swapLines)})`);

// #5828: the names each custom mode can have in the file, which Update file finds its Figma mode by. Never in the brand itself.
// Mutations: `modeAdded` dropped from Add → `#5828 added` and `#5828 replaced`; an entry not moved with its mode → `#5828 renamed`;
// a stopped run read as refused → `#5828 stopped`; as written → the same; kept in one place for every brand → `#5828 loads`.
{
  const names = (): string => JSON.stringify(store.earlierModeNames() ?? null);
  const last = (): number => B.customModes().length - 1;
  const rename = (...to: string[]): void => { for (const t of to) if (!B.renameCustomMode(last(), t)) throw new Error(`premise: ${t} refused`); };
  resetShipped();
  B.addCustomMode();
  const first = B.customModes()[last()]!.name, added = names();
  rename('promo', 'sale');
  ok(added === `{"${first}":[]}` && names() === '{"sale":[]}', `#5828 added: a mode added here has no Figma mode, whatever it is called since (${added}, ${names()})`);
  store.modesPosted()('written');
  const written = names();
  rename('deal', 'offer');
  ok(written === 'null' && names() === '{"offer":["sale"]}' && !JSON.stringify(store.brandState).includes('sale'),
    `#5828 renamed: once written, a mode renamed twice is looked for under the name the file has, which the brand doesn't hold (${written}, ${names()})`);
  ok(!B.renameCustomMode(last(), 'dark') && names() === '{"offer":["sale"]}', '#5828 renamed: a refused rename changes nothing');
  rename('sale');
  const back = names();
  rename('offer');
  ok(back === 'null', `#5828 renamed: renamed back, there is nothing to do (${back})`);
  // Refused, nothing was written; stopped part-way, the mode may have the name that run gave it.
  store.modesPosted()(null);
  const refused = names();
  const stopped = store.modesPosted(); rename('summer'); stopped('part');
  ok(refused === '{"offer":["sale"]}' && names() === '{"summer":["offer","sale"]}', `#5828 stopped: a run that stopped part-way may have renamed it, one that was refused did not (${refused}, ${names()})`);
  const mine = store.brandState, prov = store.provenance;
  resetShipped();
  const other = names();
  store.restoreInput(mine, prov, mine);
  ok(other === 'null' && names() === '{"summer":["offer","sale"]}', `#5828 loads: another brand has none of it, and Undo load brings it back (${other}, ${names()})`);
  // On the web, or in a file that holds no brand, Reset goes back to the brand as loaded. MUTATION: `resetToSaved` not carrying
  // `modeEntries` to the provenance it makes → this.
  resetShipped();
  store.bringModeNames({ [B.customModes()[last()]!.name]: ['promo'] });
  const held = names();
  store.brandState.radiusScale = 1.5; store.rebuild(); store.resetToSaved(null, 'x');
  ok(held !== 'null' && names() === held, `#5828 Reset with no saved brand keeps the names a mode may have in the file (${held}, ${names()})`);
  // The review's case: a mode the file holds under its first name, removed, and another added, which is given the same one.
  resetShipped();
  B.addCustomMode(); store.modesPosted()('written');
  const free = B.customModes()[last()]!.name;
  B.removeCustomMode(last()); B.addCustomMode();
  const again = [B.customModes()[last()]!.name, names()];
  rename('sale');
  ok(again[0] === free && again[1] === `{"${free}":[]}` && names() === '{"sale":[]}', `#5828 replaced: another mode given a removed one's name is never taken for it (${again.join(' ')}, ${names()})`);
  // Two swap names through a third.
  resetShipped();
  B.addCustomMode(); rename('promo'); B.addCustomMode(); rename('sale'); store.modesPosted()('written');
  B.renameCustomMode(last() - 1, 'spare'); rename('promo'); B.renameCustomMode(last() - 1, 'sale');
  ok(names() === '{"sale":["promo"],"promo":["sale"]}', `#5828 swapped: two modes that swap names are each followed (${names()})`);
  store.bringModeNames({ sale: ['promo'], promo: ['sale'] });
  ok(names() === '{"sale":["promo"],"promo":["sale"]}', '#5828 kept: work brought back says the same');
}

console.log('\n7. A new brand takes its id from its first name (#6041)');
// Every exported file is named by the id. The ids are typed here. Mutation: `takeIdFromName` never moving the id →
// `#6041 a brand started from a color, named Acme Co, is acme-co`; moving any id → `#6041 a brand with an id keeps it`.
for (const [how, start] of [['a color', () => seedFromColor('#1e6b52')], ['blank', BLANK_BRAND]] as const) {
  store.initSession(start(), { kind: 'none' });
  B.setName('Acme Co');
  ok(store.brandState.id === 'untitled', `#6041 ${how}: a name still being typed leaves the id (${store.brandState.id})`);
  ok(B.takeIdFromName() && store.brandState.id === 'acme-co' && store.lastGoodInput.id === 'acme-co' && takes(), `#6041 a brand started from ${how}, named Acme Co, is acme-co, in the brand the exports read too (${store.brandState.id}, ${store.lastGoodInput.id})`);
  B.setName('Bolt');
  ok(!B.takeIdFromName() && store.brandState.id === 'acme-co', `#6041 ${how}: a later rename leaves the id (${store.brandState.id})`);
}
store.initSession(BLANK_BRAND(), { kind: 'none' });
for (const name of ['', '株式会社']) { B.setName(name); ok(!B.takeIdFromName() && store.brandState.id === 'untitled', `#6041 the name "${name}" has no letter or digit a file name can use, so the id waits`); }
resetShipped();
B.setName('Renamed');
ok(!B.takeIdFromName() && store.brandState.id === 'prism3', `#6041 a brand with an id keeps it (${store.brandState.id})`);

console.log(`\n${executed - failed}/${executed} brand-input assertions passed.`);
if (failed) process.exit(1);
