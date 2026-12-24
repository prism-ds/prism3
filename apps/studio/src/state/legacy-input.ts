/**
 * #4206 (owner decision A, 2026-11-19): a brand stored in a Figma file before a validation tightened still loads.
 *
 * WHY. Two validations refuse inputs the engine used to accept: an empty `typography.links` (#3707, written by the
 * Studio itself when every link box was unticked) and an interactive anchor the engine never read (#3873: a `modeAnchors`
 * column that is no interactive column, which was ignored, and an anchor step off its ramp, which fell back to 500). A
 * file holding one opened with its brand refused and its writes off, with no way out in the UI. So the restore migrates
 * the stored brand to the shape the engine takes now, and says what it changed. New edits stay strictly validated:
 * this runs on a stored brand only, at load, in `main.ts`'s `handleHostMessage`, before `reduce` checks it.
 *
 * WHAT IT CHANGES is the engine's list (`stored-brand.ts`, `repairStoredBrand`), which the plugin's main thread reads the
 * file's brand through too (#5985). This module only words each repair for the designer.
 *
 * Pure, no DOM: `test-legacy-input.ts` runs it in Node against the real engine.
 */
import { repairStoredBrand, type StoredRepair } from '@prism3/engine';

/** `icons`: an icon name moved (#5729). The web leaves such a brand unsaved until the next edit (`entry.ts`). */
export type Migrated = { readonly input: unknown; readonly notes: readonly string[]; readonly icons?: true };

/** #5068's note, approved by the owner on 2026-12-07 (#5087). It follows the #4040 sentence the owner approved. */
export const LINKS_NOTE = 'Body and caption link styles now cover every size, because inline links use them.';

/** #5729's notes, DRAFT wording for the owner: one line for every name that moved, then one for each setting left out. */
const iconNotes = ({ renamed, dropped }: Extract<StoredRepair, { kind: 'icons' }>): string[] => [
  `Icons use their new names: ${renamed.map(({ from, to }) => `'${from}' is now '${to}'`).join(', ')}.`,
  ...dropped.map(({ from, to, kept }) => kept === to
    ? `'${to}' keeps its own setting, so the one saved for '${from}' is gone.`
    : `'${to}' takes the setting saved for '${kept}', so the one saved for '${from}' is gone.`),
];

/** One repair's lines. #4206's anchor and empty-list notes and #4538's are still DRAFT; #5068's links note is approved. */
const notesOf = (r: StoredRepair): string[] => {
  switch (r.kind) {
    // Q-HC2: one line per custom mode renamed.
    case 'mode': return [`The custom mode '${r.from}' is now named '${r.to}', because '${r.from}' is the name of ${r.brand}'s generated high contrast mode.`];
    case 'icons': return iconNotes(r);
    case 'links-empty': return ['Link styles use the default text types again.'];
    case 'links-required': return [LINKS_NOTE];
    case 'min-viewport': return [`The minimum viewport moved from ${r.from}px to ${r.to}px, because it must be above 0px.`];
    case 'anchor-column': return [`The ${r.mode} anchor for '${r.column}' is gone: no button set has that name.`];
    case 'anchor-step': {
      const label = r.mode !== undefined ? `The ${r.mode} anchor for '${r.column}'` : r.builtIn ? `The ${r.column} anchor` : `The anchor for '${r.column}'`;
      return [`${label} moved from ${String(r.from)} to ${r.to}, the nearest step on its ramp.`];
    }
    // Q6102.1 A: one line per name. DRAFT wording for the owner.
    case 'name': return [`The ${{ color: 'color', column: 'button set', gradient: 'gradient', curve: 'curve' }[r.what]} '${r.from}' is now named '${r.to}', because two tokens had the same name in the stylesheet. Update any code that uses the old name.`];
    // DRAFT wording for the owner (#6028).
    case 'wash': return [`The ${r.state} wash moved from ${String(r.from)}% to ${r.to}%, because text was too faint on it.`];
  }
};

/** The stored brand `raw` in the shape the engine takes now, and a line or more per repair (none for a current brand). */
export const migrateStoredInput = (raw: unknown): Migrated => {
  const { input, repairs } = repairStoredBrand(raw);
  return { input, notes: repairs.flatMap(notesOf), ...(repairs.some((r) => r.kind === 'icons') ? { icons: true as const } : {}) };
};

/** The strip's line for a migrated restore (#4206). Approved by the owner on 2026-12-07 (#5087). */
export const migratedLine = (notes: readonly string[]): string =>
  `This file's saved brand was updated to load in this version: ${notes.join(' ')} Update file saves the change to the file.`;

/** #5729: added to the web's line when the migrated brand is not saved back at boot. DRAFT wording for the owner. */
const WEB_UNSAVED = ' Your next edit saves the change in this browser.';

/** #5068: the web's line for a brand migrated from the browser's storage. The web saves the migrated brand back at once
 *  (`entry.ts`), so it names no save step, and the next reload loads it with no note. Approved by the owner on 2026-12-07 (#5087).
 *  `saved` false (#5729, an icon name moved): nothing was written, so the line says what saves it. */
export const migratedWebLine = (notes: readonly string[], saved = true): string =>
  `The saved brand was updated to load in this version: ${notes.join(' ')}${saved ? '' : WEB_UNSAVED}`;
