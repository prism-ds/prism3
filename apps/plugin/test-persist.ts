/**
 * Plugin persistence round-trip test (#131, #480) — drives the REAL persist/restore adapter against
 * an in-memory shared-data shim, so the whole knob-rehydration path is verified with no live Figma.
 *
 *   npx tsx apps/plugin/test-persist.ts
 *
 * The shim implements the minimal `SharedDataPort` (`getSharedPluginData`/`setSharedPluginData`) as
 * a Map keyed by `namespace\x00key`, modelling Figma's contract that an unset key reads back as ''.
 * Then: restore before any persist → null (unthemed file → defaults); persist a brand then restore →
 * the EXACT input back (the round-trip that closes #110's informational-only seed); the blob lands
 * under the documented `prism3`/`brandInput` namespace/key; and (#480) a NON-EMPTY blob that can't be
 * trusted — corrupt JSON, or a recognizable-but-wrong/missing schema version, the pre-#341/#415 shape
 * being the real-world case that motivated this — THROWS `UnrecognizedPersistedInputError` rather
 * than quietly returning `null`, so a designer re-opening an old file is told instead of silently
 * landing on defaults. Mirrors test-write.ts's `ok(...)` style; exits non-zero on any failure.
 */
import { holdsInput, persistInput, restoreInput, savedInputReply, storedInput, NS, KEY, type SharedDataPort } from './src/persist-figma';
import { brandTheme, serializeBrandInput, PERSIST_VERSION, UnrecognizedPersistedInputError, type BrandInput } from '@prism3/engine';
import { applyIconMap, componentDefs } from '@prism3/engine/components';
import { exampleBrands } from '@prism3/engine/harness';

/** Assert `fn` throws an `UnrecognizedPersistedInputError`; returns its message for further checks. */
const throwsUnrecognized = (fn: () => unknown): string | null => {
  try {
    fn();
    return null;
  } catch (e) {
    return e instanceof UnrecognizedPersistedInputError ? e.message : null;
  }
};

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

// ---- the in-memory shared-data shim ---------------------------------------------------------
class SharedDataShim implements SharedDataPort {
  private store = new Map<string, string>();
  private k(ns: string, key: string): string { return `${ns}\x00${key}`; }
  getSharedPluginData(ns: string, key: string): string { return this.store.get(this.k(ns, key)) ?? ''; }
  setSharedPluginData(ns: string, key: string, value: string): void { this.store.set(this.k(ns, key), value); }
}

const brand = exampleBrands()['aurora'] as BrandInput;

// (1) restore before any persist — an unthemed file reads back null (→ UI keeps its defaults).
const fresh = new SharedDataShim();
ok(restoreInput(fresh) === null, 'persist: restore on a fresh file → null (start from defaults)');

// (2) persist → restore round-trips the exact brand (the knob rehydration #110 couldn't do).
persistInput(fresh, brand);
const back = restoreInput(fresh);
ok(back !== null && JSON.stringify(back) === JSON.stringify(brand), 'persist: persist→restore returns the exact BrandInput (round-trip closed)');

// (3) the blob is stored under the documented namespace/key, as the serialised version-tagged JSON.
ok(fresh.getSharedPluginData(NS, KEY) === serializeBrandInput(brand), `persist: blob stored under ${NS}/${KEY} as the versioned serialisation`);

// (4) #480: a corrupt (non-empty) blob at the key REFUSES LOUDLY — it must not be treated the same
// as "nothing was ever stored" (test 1), which is what let a real drift case pass silently before.
const dirty = new SharedDataShim();
dirty.setSharedPluginData(NS, KEY, '{ broken');
ok(throwsUnrecognized(() => restoreInput(dirty)) !== null, 'persist: corrupt stored blob → throws UnrecognizedPersistedInputError, not null (#480)');

// (5) #480 — the actual reported case: a pre-#341/#415 shape (old `families.display/text/mono` role
// names, numeric `displayCeiling`) stamped `v: 1` (the version in force before those PRs, and before
// this fix). It must be REFUSED, not silently accepted as if it were the current v${PERSIST_VERSION}
// shape — accepting it is exactly how a numeric `displayCeiling` would parse as SOMETHING wrong.
const oldShapeFile = new SharedDataShim();
const oldShapeBlob = JSON.stringify({
  v: 1,
  input: {
    primary: { l: 0.6, c: 0.15, h: 250 },
    typography: {
      families: { display: 'Inter', text: 'Inter', mono: 'IBM Plex Mono' }, // pre-#415 role names
      displayCeiling: 128, // pre-#341: a px number, not a rung name
    },
  },
});
oldShapeFile.setSharedPluginData(NS, KEY, oldShapeBlob);
const oldShapeMsg = throwsUnrecognized(() => restoreInput(oldShapeFile));
ok(oldShapeMsg !== null, 'persist: pre-#341/#415 shape (v:1) → throws UnrecognizedPersistedInputError, not silently mis-parsed');
ok(!!oldShapeMsg && /schema v1/.test(oldShapeMsg) && /re-theme|re-import/.test(oldShapeMsg), 'persist: refusal message names the mismatched version and tells the designer to re-theme/re-import');

// (6) current-version blob (what `persistInput` writes today) restores cleanly — the guard only
// refuses UNRECOGNIZED versions, not the one this build actually writes.
ok(JSON.parse(serializeBrandInput(brand)).v === PERSIST_VERSION, `persist: serializeBrandInput stamps the current PERSIST_VERSION (${PERSIST_VERSION})`);

// (7) #4571 PR 7 (Q-ME4 A): the motion editor's edits survive the file. Apply Theme stores the brand with them
// (`persistInput`), and the next open restores it, so a preset slot, a brand curve and a track override (its key, which
// holds a dot, kept whole) must come back as typed here. MUTATION: `persistInput` storing the brand without
// `motionPersonality` → this arm, by name.
{
  const motion = { presets: { surface: { duration: 'duration.slow' } }, curves: { brisk: [0.3, 0, 0.1, 1] },
    patterns: { 'toast/enter': { 'toast.transform': { preset: 'preset.pop', distance: 'space.400' } } } };
  const file = new SharedDataShim();
  persistInput(file, { ...brand, motionPersonality: { ...(brand.motionPersonality ?? {}), ...motion } } as BrandInput);
  const got = (restoreInput(file) as BrandInput & { motionPersonality?: Record<string, unknown> }).motionPersonality ?? {};
  ok(JSON.stringify({ presets: got.presets, curves: got.curves, patterns: got.patterns }) === JSON.stringify(motion),
    `#4571 PR 7 persist: a preset slot, a brand curve and a track override come back from the file as stored (${JSON.stringify(got)})`);
}

// ---- #4808: Reset's read, `saved-input-request` -------------------------------------------------------------------------
// The brand the file holds NOW, read when Reset is chosen: a later Apply's brand, not the one stored when the plugin opened.
// Expected values are typed here: the example, and the same example at compact density as a later Apply stores it.
// Mutations that fail here BY NAME: `savedInputReply` reading anything but the file now (a value captured earlier) →
// `#4808 saved-input: the last Apply`; it throwing on an unreadable blob → `#4808 saved-input: unreadable`.
{
  const file = new SharedDataShim();
  ok(JSON.stringify(savedInputReply(file)) === JSON.stringify({ type: 'saved-input', input: null }), '#4808 saved-input: a file that holds no brand answers none');
  persistInput(file, brand);
  const later: BrandInput = { ...brand, density: 'compact' };
  persistInput(file, later);
  const r = savedInputReply(file);
  ok(r.input !== null && r.input.density === 'compact' && JSON.stringify(r.input) === JSON.stringify(restoreInput(file)) && r.error === undefined,
    `#4808 saved-input: the last Apply, read from the file now (density ${r.input?.density})`);
  file.setSharedPluginData(NS, KEY, '{not json');
  let bad: ReturnType<typeof savedInputReply> | null = null;
  try { bad = savedInputReply(file); } catch { bad = null; }
  ok(bad !== null && bad.input === null && typeof bad.error === 'string' && bad.error.length > 0, `#4808 saved-input: unreadable is no brand with its reason, never a throw (${bad?.error})`);
}

// ---- #5729: a brand saved with an icon name #5131 removed ----------------------------------------------------------------
// What the main thread builds from has the new name; what the panel is sent, and what Theme-due compares, is what the file
// stores; and no read writes. Mutations that fail here BY NAME: `restoreInput` returning the stored brand → `#5729 build`;
// `holdsInput` reading `restoreInput` → `#5729 due`; `savedInputReply` reading `restoreInput` → `#5729 as stored`.
{
  const file = new SharedDataShim();
  const icons = (name: string) => ({ map: { [name]: 'mine' }, glyphs: { mine: { path: 'M4 4h16v16H4z' } } });
  const old = { ...brand, icons: icons('eye') } as BrandInput, moved = { ...brand, icons: icons('show') } as BrandInput;
  persistInput(file, old);
  const blob = file.getSharedPluginData(NS, KEY);
  let writes = 0;
  file.setSharedPluginData = () => { writes++; };
  const built = restoreInput(file);
  const def = componentDefs.find((d) => d.id === 'icon')!;
  let threw = '';
  try { applyIconMap(def, built?.icons); } catch (e) { threw = (e as Error).message; }
  ok(JSON.stringify(built?.icons) === JSON.stringify(moved.icons) && threw === '' && JSON.stringify({ ...built, icons: 0 }) === JSON.stringify({ ...brand, icons: 0 }),
    `#5729 build: the main thread reads eye as show, everything else as stored, and the icon set builds from it (${JSON.stringify(built?.icons)}, ${threw})`);
  ok(JSON.stringify(storedInput(file)) === JSON.stringify(old) && JSON.stringify(savedInputReply(file).input) === JSON.stringify(old), '#5729 as stored: the panel is sent the stored names, which it migrates with a note');
  ok(!holdsInput(file, moved) && holdsInput(file, old), '#5729 due: the file does not hold the migrated brand until Theme writes it');
  ok(writes === 0 && file.getSharedPluginData(NS, KEY) === blob, `#5729 no read writes to the file (${writes} writes)`);
}

// ---- #4538: a file saved with a minimum viewport of 0 -------------------------------------------------------------------
// The engine refuses it now, so every main-thread read of the file's brand (a build, a prune, an agent's command) gets it
// raised to 1, while the panel's boot read and `holdsInput` see the 0: the panel says what changed, and Update file still
// has a write to offer, whose save stores the 1. Mutations that fail here BY NAME: `raiseMinViewport` dropped from
// `restoreInput` → `#4538 file: read as 1`; `storedInput` raising it too → `#4538 file: the panel's read`; `holdsInput`
// reading `restoreInput` → `#4538 file: Theme is still due`.
{
  const file = new SharedDataShim();
  const vpOf = (b: BrandInput | null): number | undefined => b?.typography?.responsive?.minViewport;
  const at = (minViewport: number): BrandInput => ({ ...brand, typography: { ...(brand.typography ?? {}), responsive: { minViewport } } });
  persistInput(file, at(0));
  const read = restoreInput(file);
  let builds = true;
  try { brandTheme(read as BrandInput); } catch { builds = false; }
  ok(vpOf(read) === 1 && builds, `#4538 file: read as 1, and it builds (${vpOf(read)}, builds ${builds})`);
  ok(vpOf(storedInput(file)) === 0, `#4538 file: the panel's read sees the stored 0, so it can say what changed (${vpOf(storedInput(file))})`);
  ok(!holdsInput(file, at(1)), '#4538 file: Theme is still due while the file holds the 0');
  persistInput(file, at(1));
  ok(vpOf(storedInput(file)) === 1 && holdsInput(file, at(1)), `#4538 file: the next save stores 1, and nothing is due (${vpOf(storedInput(file))})`);
}

console.log(`\nPlugin persist test: ${failed === 0 ? 'all passed' : failed + ' FAILED'} — ${executed} assertions executed`);
if (failed) process.exitCode = 1;
