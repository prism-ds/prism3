/**
 * RESET TO LAST SAVE (#4808; owner decision 2026-12-02).
 *
 * The bar's Reset (a boxed button, by Updates in the plugin and by the brand switcher on the web, #5866) returns the levers to the last save, at once, with one Undo and no confirm:
 *   - in the plugin, the last Apply Theme: the brand the file holds (`apps/plugin/src/persist-figma.ts`), read when Reset
 *     is chosen (`saved-input-request`), not the copy read at boot, which an Apply since then has replaced;
 *   - on the web, the last load or import: the baseline the provenance holds (`provenance.ts`).
 * A plugin file that holds no brand, or one this build cannot read or resolve, has no last Apply to return to, so Reset
 * returns to the last load there too.
 *
 * ONE MEANING OF "NOTHING DIFFERS": `needsOverwriteConfirm`, the rule the replace confirm and the leave guard ask
 * (`state/leave-guard.ts`, #3982). Reset is offered exactly when they would ask, and after it they are quiet: the
 * reset brand IS the baseline, its provenance the one it returned to.
 *
 * Pure: `store.resetToSaved` does the reset, `main.ts` asks the host, `shell/bar.ts` draws the tile.
 */
import { type BrandInput } from '@prism3/engine';
import { needsOverwriteConfirm, provenanceOf, type Provenance } from '../provenance';
import { assertEngineTakes } from './engine-takes';
import { migrateStoredInput } from './legacy-input';
import { storedInput } from './start-input';

/** APPROVED copy (#4808, owner decision 2026-12-03, https://github.com/prism-ds/prism3/pull/4836#issuecomment-7368632907): the bar button's accessible name and tooltip, and
 *  the Undo it becomes. */
export const RESET_COPY = {
  item: 'Reset to last save',
  undo: 'Undo reset',
} as const;

/** Whether Reset is offered: the brand differs from what it would return to, by the replace confirm's own rule. In the
 *  plugin that is the last save (`applied`): the brand the file stored at boot (the boot read, loaded or held), then the
 *  input of each successful Apply, which an Apply does not make the provenance (#3081), and the brand a reset read. With
 *  no last save (the web, or a file with no brand this build takes) it is the provenance's baseline, the last load or
 *  import. */
export const canReset = (current: BrandInput, p: Provenance, applied: BrandInput | null = null): boolean =>
  needsOverwriteConfirm(current, resetProvenance(p, applied));

/** The brand a `saved-input` answer holds, taken as a boot restore takes the file's brand: migrated to today's shape
 *  (`migrateStoredInput`, #4206), hex anchors read (`storedInput`), and accepted only when the engine resolves it, since
 *  the blob is public shared data. Null for no brand, or one refused: Reset then returns to the last load. */
export const savedFrom = (raw: unknown): BrandInput | null => {
  if (raw === null || typeof raw !== 'object') return null;
  try {
    const input = storedInput(migrateStoredInput(raw).input);
    assertEngineTakes(input);   // as the store's rebuild asks it (#5509)
    return input;
  } catch { return null; }
};

/** What Reset returns to: the file's brand as a fresh `file` origin, when there is one; else the provenance as it is,
 *  whose baseline is the last load or import. */
export const resetProvenance = (p: Provenance, saved: BrandInput | null): Provenance =>
  saved ? provenanceOf({ kind: 'file' }, saved) : p;
