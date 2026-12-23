/**
 * Prism3 Figma plugin — the MAIN-THREAD persistence adapter (docs/22 / #131).
 *
 * The knob-rehydration half of the round-trip: on every apply the controller stores the live
 * `BrandInput` in the file's shared plugin-data; on boot it reads it back so the shared UI opens on
 * the persisted brand instead of the default. This is the thin port over `figma.root` around the
 * pure `persist-input.ts` core (serialise + version guard) — the same pure-core / thin-port split as
 * `write-plan.ts` behind `write-figma.ts`.
 *
 * Shared-data (not private plugin-data) so a companion tool could read the brand too; the payload is
 * public by design (no secrets — it's the same knobs the UI shows). Stored on `figma.root` (one blob
 * per file, document-scoped), keyed by a fixed namespace/key.
 *
 * Compiled under `tsconfig.main.json` — has `figma.*`, NO `document`. `SharedDataPort` is the minimal
 * slice of the node API the adapter touches, so it's unit-testable against an in-memory shim
 * (`apps/plugin/test-persist.ts`) with no live Figma; `figma.root` structurally satisfies it.
 */
import { type BrandInput, type ModeRename, serializeBrandInput, deserializeBrandInput, migrateIconNames, renameClashingModes, raiseMinViewport, UnrecognizedPersistedInputError } from '@prism3/engine';
import { failureDetail } from './host-detail';

/** The minimal shared-plugin-data surface the adapter needs — the slice of Figma's `PluginDataMixin`
 *  that `figma.root` exposes. Declaring it as a port is what lets the Node harness drive persist/
 *  restore with a `Map`-backed shim. `getSharedPluginData` returns `''` for an unset key. */
export interface SharedDataPort {
  getSharedPluginData(namespace: string, key: string): string;
  setSharedPluginData(namespace: string, key: string, value: string): void;
}

/** Shared-data namespace — must be ≥3 alphanumerics (Figma requirement). Key holds the brand blob. */
export const NS = 'prism3';
export const KEY = 'brandInput';

/** Persist the live brand into the file's shared-data (called after a successful apply). */
export const persistInput = (root: SharedDataPort, input: BrandInput): void =>
  root.setSharedPluginData(NS, KEY, serializeBrandInput(input));

/**
 * Read the persisted brand back, or `null` if none is stored — `getSharedPluginData` returns `''`
 * when unset, which is the "start from defaults" signal (a genuinely fresh file).
 *
 * #480: a NON-EMPTY blob that can't be trusted (old/foreign/corrupt shape, or a schema version this
 * build doesn't recognize) THROWS `UnrecognizedPersistedInputError` from the pure guard rather than
 * collapsing to `null` — absence and drift are no longer the same signal. The caller (`main.ts`'s
 * `restoreToUi`) must catch it and surface a loud, user-visible refusal instead of silently keeping
 * the UI on defaults, which is what let a pre-#341/#415 blob's numeric `displayCeiling` risk a silent
 * mis-parse.
 */
export const restoreInput = (root: SharedDataPort): BrandInput | null => {
  const stored = storedInput(root);
  if (!stored) return stored;
  const { input } = renameClashingModes(stored);
  raiseMinViewport(input);   // #4538: 0 or below, which the engine now refuses; `input` is this read's own copy
  const { icons, renamed } = migrateIconNames(input.icons);
  if (!renamed.length) return input;
  const { icons: _old, ...rest } = input;
  return icons ? { ...rest, icons } : rest;
};

/**
 * Q-HC2 (owner decision A, 2026-12-22): the custom modes `restoreInput` renames that the file still holds under their old
 * names, because no Theme write has stored the change yet. What reads the file's own modes by name needs them until then
 * (`rename-modes.ts`). None for a file with no brand, or one this build can't read.
 */
export const pendingModeRenames = (root: SharedDataPort): readonly ModeRename[] => {
  try { const stored = storedInput(root); return stored ? renameClashingModes(stored).renamed : []; } catch { return []; }
};

/**
 * The brand exactly as the file stores it. `restoreInput` above is what the main thread builds from: since #5729 it moves
 * an icon name #5131 removed to its successor (and since Q-HC2 a custom mode off a generated high-contrast name), in memory only, so a build, a Clean up or a style guide run on a file saved
 * with one works before the next Theme write stores the change. A minimum viewport of 0 or below is raised the same way
 * (#4538). The two readers that need the stored names take this one:
 * what goes to the panel, which migrates it and says what changed (`legacy-input.ts`), and `holdsInput`, for which the
 * migrated brand is not the stored one, so Update file has Theme due and saves it.
 */
export const storedInput = (root: SharedDataPort): BrandInput | null => deserializeBrandInput(root.getSharedPluginData(NS, KEY));

/** Recursively key-sorted JSON: two brands are the same when these match, whatever order their keys were set in. */
export const canon = (v: unknown): string => JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.keys(x as object).sort().map((k) => [k, (x as Record<string, unknown>)[k]])) : x));

/** A brand as `brandMark` reads it back from a file: through the same serialize and parse, keys sorted. */
export const markOf = (input: BrandInput): string => canon(deserializeBrandInput(serializeBrandInput(input)));
/** #6009: which brand the file holds, to tell whether it changed: '' for none, and the stored text itself for one this
 *  build can't read. `loadable`: whether it can. */
export const brandMark = (root: SharedDataPort): { mark: string; loadable: boolean } => {
  try { const held = storedInput(root); return { mark: held ? canon(held) : '', loadable: !!held }; } catch { /* the text itself, below */ }
  try { return { mark: root.getSharedPluginData(NS, KEY), loadable: false }; } catch { return { mark: '', loadable: false }; }
};

/**
 * #3081 Q810 A: whether the file holds `input` as its brand, as Apply Theme stores it (`persistInput`). Update file's
 * badge counts unapplied Theme changes as one item from this. It does not use the panel's `isDirty`: that baseline is
 * the brand as it was loaded, and Apply Theme does not reset it. Both sides go through the same serialize and parse and
 * are compared with keys sorted. False when the file holds no brand, or one this build can't read: Theme would write it.
 */
export const holdsInput = (root: SharedDataPort, input: BrandInput): boolean => {
  try {
    const held = storedInput(root);
    return !!held && canon(held) === markOf(input);
  } catch { return false; }
};

/**
 * #4808 (owner decision 2026-12-02): the answer to the bar's Reset, `saved-input-request`. The brand the file
 * holds, read when Reset is chosen rather than at boot, because an Apply Theme since boot stored a newer one: Reset
 * returns to the last Apply. `null` when the file holds none; a blob this build cannot read is `null` with its `error`,
 * never a throw, so the panel always hears back. The error is the engine's refusal sentence, or a host throw as its class
 * (`failureDetail`, #4253), as `restoreToUi` posts it.
 */
export const savedInputReply = (root: SharedDataPort): { type: 'saved-input'; input: BrandInput | null; error?: string } => {
  try { return { type: 'saved-input', input: storedInput(root) }; }
  catch (e) { return { type: 'saved-input', input: null, error: e instanceof UnrecognizedPersistedInputError ? e.message : failureDetail(e) }; }   // #4253: a host throw as its class
};
