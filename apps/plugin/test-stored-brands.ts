/**
 * #5985: A FILE'S STORED BRAND READS THE SAME IN THE PANEL AND ON THE MAIN THREAD, whatever build stored it.
 *
 *   npx tsx apps/plugin/test-stored-brands.ts
 *
 * Two readers repair a brand stored in an older shape: the panel (`migrateStoredInput`, `apps/studio/src/state/legacy-input.ts`)
 * and the main thread (`restoreInput`, `src/persist-figma.ts`). They kept two lists, and four shapes only the panel repaired
 * opened cleanly and then failed in Clean up, the style guide, overrides and component builds. Each blob below goes
 * through both, as `main.ts` runs them: the panel is sent `storedInput`, the main thread builds from `restoreInput`.
 *
 * WHERE THE BLOBS COME FROM. `stored-brands.json` holds every distinct version of the example brands git history has, with
 * the version stamp of its day. Section 2 plants each shape a later build refused, on the oldest and the newest of them. The
 * dates are the commits that began refusing the shape.
 *
 * INDEPENDENCE (docs/34). That a shape is refused as stored is the engine's own answer. What each becomes is typed here,
 * read off the ramps and the default lists, never off `stored-brand.ts`; that the two readers agree is the last check, not
 * the only one, since they now share the function.
 *
 * Mutations that fail here BY NAME: `restoreInput` back to the three repairs it had → `links-empty …`, `links-title …`,
 * `anchor-column …`, `anchor-action …` (`main thread: …`); `renameColumn` not called for a renamed color → `name-color …`;
 * `easings` left out of `renameCurve` → `name-curve …`; any one step dropped from `repairStoredBrand` → that shape's two arms.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { brandTheme, buildTree, UnrecognizedPersistedInputError, type BrandInput } from '@prism3/engine';
import { restoreInput, storedInput, canon, NS, KEY, type SharedDataPort } from './src/persist-figma';
import { migrateStoredInput } from '../studio/src/state/legacy-input';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

type Loose = Record<string, any>;
type Stored = { day: string; commit: string; v: number; input: Loose };
const history = (JSON.parse(readFileSync(fileURLToPath(new URL('./stored-brands.json', import.meta.url)), 'utf8')) as { stored: Stored[] }).stored;

/** A file whose brand entry is `raw`. It counts writes: no read may make one. */
let writes = 0;
const fileOf = (v: number, input: unknown): SharedDataPort => {
  const raw = JSON.stringify({ v, input });
  return { getSharedPluginData: (ns, key) => (ns === NS && key === KEY ? raw : ''), setSharedPluginData: () => { writes++; } };
};
/** Null when the engine builds every mode of it, else its refusal. */
const refusal = (b: unknown): string | null => { try { buildTree(brandTheme(b as BrandInput)); return null; } catch (e) { return (e as Error).message; } };
/** Both readers over one file: the panel is sent the brand as stored, and the main thread builds from its own read. */
const read = (v: number, input: unknown) => {
  const file = fileOf(v, input);
  const panel = migrateStoredInput(storedInput(file));
  return { panel: panel.input as Loose, notes: panel.notes, main: restoreInput(file) as unknown as Loose };
};

console.log('\n1. Every example brand git history holds, as a file themed that day stored it');
{
  ok(history.length === 18 && [1, 2, 3].every((v) => history.some((s) => s.v === v)), `history: 18 stored brands, across all three version stamps (${history.length})`);
  for (const s of history) {
    const at = `history ${s.input.id} ${s.day}`;
    if (s.v === 1) {
      let err: unknown = null;
      try { restoreInput(fileOf(1, s.input)); } catch (e) { err = e; }
      ok(err instanceof UnrecognizedPersistedInputError, `${at}: a v1 blob is refused by its stamp (#480), never repaired`);
      continue;
    }
    const r = read(s.v, s.input);
    ok(refusal(r.panel) === null && refusal(r.main) === null && canon(r.main) === canon(r.panel) && r.notes.length === 0,
      `${at}: opens with no repair, the same on both sides (${refusal(r.main)}, ${r.notes.length} notes)`);
  }
}

console.log('\n2. Every shape a later build refused, on the oldest and the newest stored brand that can hold it');
{
  const ART = { path: 'M4 4h16v16H4z' };
  /** `since`: when the engine began refusing it. `want`: what the repaired brand holds, typed here. `notes`: how many lines. */
  type Shape = { id: string; refused: string; since: string; plant: (b: Loose) => Loose; got: (b: Loose) => unknown; want: (b: Loose) => unknown; notes: number };
  const typo = (b: Loose, patch: Loose): Loose => ({ ...b, typography: { ...b.typography, ...patch } });
  const anchorsOf = (b: Loose): unknown => b.modeAnchors ?? null;
  const HC = 'brand-b-hc-light';
  const TEAL = { l: 0.6, c: 0.1, h: 190 };
  /** The stored brand down to its colors and type, so a plant's own names are the only ones in it. */
  const PLAIN = (b: Loose): Loose => ({ id: b.id, root: b.root, primary: b.primary, neutral: b.neutral, typography: b.typography });
  const shapes: Shape[] = [
    { id: 'links-empty', since: '2026-11-18, #3707', refused: 'typography.links is empty', plant: (b) => typo(b, { links: [] }), got: (b) => 'links' in b.typography, want: () => false, notes: 1 },
    { id: 'links-title', since: '2026-12-07, #4040', refused: 'Body and caption link styles always', plant: (b) => typo(b, { links: ['title'] }), got: (b) => b.typography.links, want: () => ['body', 'caption', 'title'], notes: 1 },
    { id: 'links-sized-body', since: '2026-12-07, #4040', refused: 'Body and caption link styles always', plant: (b) => typo(b, { links: ['body.lg', 'caption', 'title'] }), got: (b) => b.typography.links, want: () => ['body', 'caption', 'title'], notes: 1 },
    { id: 'anchor-column', since: '2026-11-18, #3873', refused: "'accent' is not an interactive column", plant: (b) => ({ ...b, modeAnchors: { dark: { accent: 400, primary: 300 } } }), got: anchorsOf, want: () => ({ dark: { primary: 300 } }), notes: 1 },
    { id: 'anchor-column-only', since: '2026-11-18, #3873', refused: "'accent' is not an interactive column", plant: (b) => ({ ...b, modeAnchors: { dark: { accent: 400 } } }), got: anchorsOf, want: () => null, notes: 1 },
    { id: 'anchor-action', since: '2026-11-18, #3873', refused: 'actionAnchorStep: 333', plant: (b) => ({ ...b, actionAnchorStep: 333 }), got: (b) => b.actionAnchorStep, want: () => 350, notes: 1 },
    { id: 'anchor-destructive', since: '2026-11-18, #3873', refused: 'destructiveAnchorStep: 333', plant: (b) => ({ ...b, destructiveAnchorStep: 333 }), got: (b) => b.destructiveAnchorStep, want: () => 350, notes: 1 },
    { id: 'anchor-mode', since: '2026-11-18, #3873', refused: 'modeAnchors.dark.primary: 333', plant: (b) => ({ ...b, modeAnchors: { dark: { primary: 333 } } }), got: anchorsOf, want: () => ({ dark: { primary: 350 } }), notes: 1 },
    { id: 'anchor-set', since: '2026-11-18, #3873', refused: 'interactivePalettes[0].anchorStep: 333', plant: (b) => ({ ...b, interactivePalettes: [{ name: 'quiet', palette: 'neutral', anchorStep: 333 }] }), got: (b) => b.interactivePalettes[0].anchorStep, want: () => 350, notes: 1 },
    { id: 'icon-name', since: '2026-12-22, #5131', refused: "'eye' is no longer a Prism3 icon name", plant: (b) => ({ ...b, icons: { map: { eye: 'mine' }, glyphs: { mine: ART } } }), got: (b) => b.icons, want: () => ({ map: { show: 'mine' }, glyphs: { mine: ART } }), notes: 1 },
    { id: 'radio-dot', since: '2026-12-27, #6677', refused: 'radioDot: 80 is invalid', plant: (b) => ({ ...b, radioDot: 80 }), got: (b) => b.radioDot, want: () => 70, notes: 1 },
    { id: 'radio-dot-and-anchor', since: '2026-12-27, #6677', refused: 'radioDot: 80 is invalid', plant: (b) => ({ ...b, radioDot: 80, actionAnchorStep: 333 }), got: (b) => [b.radioDot, b.actionAnchorStep], want: () => [70, 350], notes: 2 },
    { id: 'viewport-zero', since: '2026-12-22, #4538', refused: 'minimum viewport (0px)', plant: (b) => typo(b, { responsive: { ...b.typography?.responsive, minViewport: 0 } }), got: (b) => b.typography.responsive.minViewport, want: () => 1, notes: 1 },
    { id: 'viewport-negative', since: '2026-12-22, #4538', refused: 'minimum viewport (-100px)', plant: (b) => typo(b, { responsive: { ...b.typography?.responsive, minViewport: -100 } }), got: (b) => b.typography.responsive.minViewport, want: () => 1, notes: 1 },
    { id: 'mode-name', since: '2026-12-22, #5779', refused: HC, plant: (b) => ({ ...b, overrides: undefined, surfaces: undefined, modeLevers: undefined, modePalettes: undefined, modes: ['light', 'dark', 'hc-light', 'hc-dark'], customModes: [{ name: 'brand-b', base: 'light', brand: 'brand-b' }, { name: HC, base: 'dark' }] }), got: (b) => b.customModes.at(-1).name, want: () => `${HC}-2`, notes: 1 },
    { id: 'brand-only', since: '2026-12-31, #1756', refused: 'motionPersonality.brandOnly', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, brandOnly: { coast: { kind: 'gesture', coastTauMs: 325 } } } }), got: (b) => 'brandOnly' in (b.motionPersonality ?? {}), want: () => false, notes: 1 },
    { id: 'brand-only-empty', since: '2026-12-31, #1756', refused: 'motionPersonality.brandOnly', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, brandOnly: {} } }), got: (b) => 'brandOnly' in (b.motionPersonality ?? {}), want: () => false, notes: 0 },
    { id: 'expand-exit', since: '2027-01-01, #1756', refused: 'an exit plays on an exit half', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, patterns: { 'dialog/exit': { 'panel.opacity': { preset: 'preset.expand' } } } } }), got: (b) => b.motionPersonality.patterns['dialog/exit']['panel.opacity'].preset, want: () => 'preset.expand.exit', notes: 0 },
    { id: 'draw-exit', since: '2027-01-01, #1756', refused: 'an exit plays on an exit half', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, patterns: { 'dialog/exit': { 'panel.opacity': { preset: 'preset.draw' } } } } }), got: (b) => b.motionPersonality.patterns['dialog/exit']['panel.opacity'].preset, want: () => 'preset.draw.exit', notes: 1 },
    { id: 'distance-exact', since: '2026-12-31, #6777', refused: 'a distance is a token path, not a number', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, patterns: { 'toast/enter': { 'toast.transform': { distance: 24 } } } } }), got: (b) => b.motionPersonality.patterns['toast/enter']['toast.transform'].distance, want: () => 'space.300', notes: 1 },
    { id: 'distance-moved', since: '2026-12-31, #6777', refused: 'a distance is a token path, not a number', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, patterns: { 'toast/enter': { 'toast.transform': { distance: '25px' } } } } }), got: (b) => b.motionPersonality.patterns['toast/enter']['toast.transform'].distance, want: () => 'space.300', notes: 1 },
    { id: 'start-scale', since: '2027-01-01, #6777', refused: 'a start scale', plant: (b) => ({ ...b, motionPersonality: { ...b.motionPersonality, patterns: { 'dialog/enter': { 'panel.transform': { scale: 0.92 } } } } }), got: (b) => b.motionPersonality.patterns['dialog/enter']['panel.transform'].scale, want: () => 0.9, notes: 1 },
    { id: 'wash', since: '2026-12-23, #6028', refused: 'outlineWash.pressed: a pressed wash of 40', plant: (b) => ({ ...b, outlineInteraction: 'overlay-neutral', outlineWash: { hover: 30, pressed: 40 }, overrides: undefined }), got: (b) => b.outlineWash, want: () => ({ hover: 20, pressed: 30 }), notes: 2 },
    // Q6102.1 A. Each plant uses the clashing name everywhere a brand can hold it, and `want` reads each place back.
    { id: 'name-button-set', since: '2026-12-24, #6102', refused: 'two tokens would share one CSS name', plant: (b) => ({ ...PLAIN(b), brandColors: [{ name: 'primary-subtle', oklch: TEAL }], interactivePalettes: [{ palette: 'primary-subtle' }],
      modeAnchors: { dark: { 'primary-subtle': 400 } }, outlineHoverFill: { light: { sets: { 'primary-subtle': { hover: 'primary-subtle.200' } } } }, overrides: { light: { 'interactive.primary-subtle.border.rest': { palette: 'primary-subtle', step: '700' } } }, glassRoles: { card: { role: 'interactive.primary-subtle.fill.rest', alpha: 60 }, tile: { palette: 'primary-subtle.200', alpha: 60 } } }),
      got: (b) => [b.glassRoles, b.brandColors[0].name, b.interactivePalettes, b.modeAnchors, b.outlineHoverFill, b.overrides],
      want: () => [{ card: { role: 'interactive.primary-subtle-2.fill.rest', alpha: 60 }, tile: { palette: 'primary-subtle.200', alpha: 60 } }, 'primary-subtle', [{ palette: 'primary-subtle', name: 'primary-subtle-2' }], { dark: { 'primary-subtle-2': 400 } }, { light: { sets: { 'primary-subtle-2': { hover: 'primary-subtle.200' } } } }, { light: { 'interactive.primary-subtle-2.border.rest': { palette: 'primary-subtle', step: '700' } } }], notes: 1 },
    { id: 'name-curve', since: '2026-12-24, #6102', refused: 'two tokens would share one CSS name', plant: (b) => ({ ...PLAIN(b), modes: ['light', 'dark'], modeLevers: { dark: { easings: { default: 'role-enter' } } },
      motionPersonality: { curves: { 'role-enter': [0, 0, 0.2, 1], 'role-enter-2': [0, 0, 0.3, 1] }, easingRoles: { enter: 'role-enter' }, presets: { fade: { easing: 'easing.role-enter' } } } }),
      got: (b) => [b.motionPersonality, b.modeLevers.dark.easings],
      want: () => [{ curves: { 'role-enter-3': [0, 0, 0.2, 1], 'role-enter-2': [0, 0, 0.3, 1] }, easingRoles: { enter: 'role-enter-3' }, presets: { fade: { easing: 'easing.role-enter-3' } } }, { default: 'role-enter-3' }], notes: 1 },
    { id: 'name-color', since: '2026-12-24, #6102', refused: 'two tokens would share one CSS name', plant: (b) => ({ ...PLAIN(b), modes: ['light', 'dark'], brandColors: [{ name: 'a--b', oklch: TEAL }, { name: 'a-b', oklch: { ...TEAL, h: 30 } }], actionPalette: 'a--b', linkPalette: 'a--b', roleColors: { info: 'a--b' },
      modePalettes: { dark: { 'a--b': 'a-b' } }, interactivePalettes: [{ palette: 'a--b' }], modeAnchors: { light: { 'a--b': 400 } }, gradients: [{ name: 'glow', stops: [{ palette: 'a--b', step: 600, position: 0 }, { palette: 'a-b', step: 300, position: 1 }] }], glassRoles: { card: { palette: 'a--b.200', alpha: 60 } } }),
      got: (b) => [b.brandColors.map((c: Loose) => c.name), b.actionPalette, b.linkPalette, b.roleColors, b.modePalettes, b.interactivePalettes, b.modeAnchors, b.gradients[0].stops.map((s: Loose) => s.palette), b.glassRoles.card.palette, JSON.stringify(b).includes('a--b')],
      want: () => [['a-b-2', 'a-b'], 'a-b-2', 'a-b-2', { info: 'a-b-2' }, { dark: { 'a-b-2': 'a-b' } }, [{ palette: 'a-b-2' }], { light: { 'a-b-2': 400 } }, ['a-b-2', 'a-b'], 'a-b-2.200', false], notes: 1 },
    { id: 'name-gradients', since: '2026-12-24, #6102', refused: 'two tokens would share one CSS name', plant: (b) => ({ ...PLAIN(b), gradients: ['glow', 'glow-'].map((name) => ({ name, stops: [{ palette: 'primary', step: 600, position: 0 }, { palette: 'primary', step: 300, position: 1 }] })) }),
      got: (b) => b.gradients.map((g: Loose) => g.name), want: () => ['glow', 'glow-2'], notes: 1 },
    { id: 'several-at-once', since: 'each of those days', refused: "'eye' is no longer a Prism3 icon name", plant: (b) => ({ ...typo(b, { links: [], responsive: { ...b.typography?.responsive, minViewport: 0 } }), modeAnchors: { dark: { accent: 400 } }, actionAnchorStep: 333, icons: { map: { eye: 'mine' }, glyphs: { mine: ART } } }),
      got: (b) => ['links' in b.typography, b.typography.responsive.minViewport, b.modeAnchors ?? null, b.actionAnchorStep, Object.keys(b.icons.map)], want: () => [false, 1, null, 350, ['show']], notes: 5 },
  ];
  const readable = history.filter((s) => s.v !== 1);
  for (const x of shapes) {
    for (const s of [readable[0]!, readable.at(-1)!]) {
      const at = `${x.id} (refused since ${x.since}) on ${s.input.id} ${s.day}`;
      const stored = x.plant(s.input), before = refusal(stored) ?? '';
      const r = read(s.v, stored);
      ok(before.includes(x.refused), `${at}: premise, the engine refuses it as stored (${before})`);
      const J = JSON.stringify, want = J(x.want(stored));
      ok(refusal(r.panel) === null && J(x.got(r.panel)) === want && r.notes.length === x.notes, `${at}: panel: loads, repaired to ${want}, ${x.notes} notes (${refusal(r.panel)}, ${J(x.got(r.panel))}, ${r.notes.length})`);
      ok(refusal(r.main) === null && J(x.got(r.main)) === want, `${at}: main thread: loads, repaired to ${want} (${refusal(r.main)}, ${J(x.got(r.main))})`);
      ok(canon(r.main) === canon(r.panel), `${at}: the panel and the main thread hold the same brand`);
    }
  }
}

console.log('\n2b. Odd hyphens that clash with nothing are left as saved (Q6102.1), and new input is still refused');
{
  const b = history.at(-1)!.input;
  for (const [id, stored] of Object.entries({
    'a namespace ending in a hyphen': { ...b, root: 'acme-' }, 'a color with a doubled one': { ...b, brandColors: [...(b.brandColors ?? []), { name: 'a--b', oklch: { l: 0.6, c: 0.1, h: 190 } }] },
  })) {
    const r = read(3, stored);
    ok(refusal(r.main) === null && canon(r.main) === canon(stored) && canon(r.panel) === canon(stored) && r.notes.length === 0, `${id}: opens as saved, with no note (${refusal(r.main)}, ${r.notes.length} notes)`);
  }
}

console.log('\n3. A stored brand no repair covers is refused by both, in the engine\'s words, and nothing is ever written');
{
  const b = history.at(-1)!.input;
  for (const [id, stored] of Object.entries({
    'one breakpoint (#3698 R2)': { ...b, layout: { breakpoints: [0] } },
    'an empty weight list (#1639)': { ...b, typography: { ...b.typography, weights: { title: [] } } },
    'a blank font (#4032)': { ...b, typography: { ...b.typography, families: { ...b.typography?.families, display: '' } } },
  })) {
    const r = read(3, stored), said = refusal(stored);
    ok(said !== null && refusal(r.panel) === said && refusal(r.main) === said && canon(r.main) === canon(stored) && r.notes.length === 0, `${id}: refused the same on both sides, as stored (${said})`);
  }
  ok(writes === 0, `no read wrote to the file (${writes})`);
}

console.log(`\nStored brands test: ${failed === 0 ? 'all passed' : failed + ' FAILED'} — ${executed} assertions executed`);
if (failed) process.exitCode = 1;
