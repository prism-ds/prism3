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
import { repairStoredBrand, type StoredRepair, motionRepairWords } from '@prism3/engine';

/** `held`: a repair takes something a person typed out of the brand's own words, an icon name (#5729) or a stored motion
 *  value (#1756). The web leaves such a brand unsaved until the next edit (`entry.ts`), so opening it alone never
 *  writes over what they typed. */
export type Migrated = { readonly input: unknown; readonly notes: readonly string[]; readonly held?: true;
  /** #5484: a setting is gone, or a name is another one now, which code or a file may use. */ readonly look?: true };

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
    // DRAFT wording for the owner (#6677).
    case 'radio-dot': return [`The radio dot size moved from ${String(r.from)}% to ${r.to}%, because ${String(r.from)}% is no longer a choice.`];
    // DRAFT wording for the owner (#1756). An empty group held nothing, so nothing is said.
    case 'brand-only': return r.names.length ? [`Stored motion values are gone: ${r.names.map((n) => `'${n}'`).join(', ')}. A brand holds no spring, distance or gesture numbers of its own, and no motion changes.`] : [];
    // The words are the engine's, which a design.md's import says too (#7066, #6777).
    case 'distance':
    case 'start-scale': return [motionRepairWords(r)];
    // #4165: the same color on the same links, so nothing is said.
    case 'link-rest': return [];
    case 'expand-exit': return []; // The closing is timed the same, so there is nothing to tell (#1756).
    // DRAFT wording for the owner (#1756).
    case 'draw-exit': return ['A saved exit on draw now plays the closing half of draw, which is shorter.'];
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

const looksDifferent = (r: StoredRepair): boolean => r.kind === 'start-scale' || r.kind === 'draw-exit' || r.kind === 'mode' || r.kind === 'name' || r.kind === 'anchor-column' || (r.kind === 'icons' && r.dropped.length > 0) || (r.kind === 'brand-only' && r.names.length > 0) || (r.kind === 'distance' && r.px !== r.typed);

/** The stored brand `raw` in the shape the engine takes now, and a line or more per repair (none for a current brand). */
export const migrateStoredInput = (raw: unknown): Migrated => {
  const { input, repairs } = repairStoredBrand(raw);
  const held = repairs.some((r) => r.kind === 'start-scale' || r.kind === 'icons' || (r.kind === 'brand-only' && r.names.length > 0) || (r.kind === 'distance' && r.px !== r.typed));
  return { input, notes: repairs.flatMap(notesOf), ...(held ? { held: true as const } : {}), ...(repairs.some(looksDifferent) ? { look: true as const } : {}) };
};
