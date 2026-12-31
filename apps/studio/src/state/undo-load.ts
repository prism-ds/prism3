/**
 * UNDO LOAD (#1037; owner decision Q319.2, 2026-10-18: "add an Undo load that restores the previous input until the
 * next edit").
 *
 * Before this, a load that replaced unsaved edits (the overwrite confirm's Replace brand, or a start-window path past
 * its guard) was a one-way door: someone partway through a brand who opened an example to look at it lost their work.
 * Now the brand it replaced is kept, with its provenance, and offered back once.
 *
 * WHEN IT IS KEPT: exactly when the confirm asked (`replaceAsks`): the load replaced edits, or, since #5979, a brand that
 * is somebody's work without them. A load over an untouched example loses nothing, so there is nothing to undo.
 *
 * HOW LONG IT LASTS: until the next edit, read as the loaded brand no longer matching its own baseline (`isDirty`), or
 * until the next load, which replaces or drops it. One step back, not a slot. Kept in memory only,
 * except one that began as a removal (below), so on the web the browser asks before leaving while one is on offer
 * (#6141, `main.ts` `syncLeaving`).
 *
 * UNDO REMOVE (#4472, Q-AM1): removing a brand from the file is an edit, not a load, so it is always kept (`stashEdit`) and
 * the offer is measured from the brand as the removal left it (`after`), not from the load's baseline. On the web the
 * browser keeps it across a reload, through the saver (`saving.ts`, `keepUndo`).
 *
 * Pure: `main.ts` holds the stash and draws the offer; `store.restoreInput` puts the brand back.
 */
import type { BrandInput } from '@prism3/engine';
import { isDirty, needsOverwriteConfirm, type Provenance } from '../provenance';

/** The brand a load replaced: its input and provenance as they were, its last-good input (the live input when that
 *  resolves; an earlier one when the live brand arrived refused), and its name for the offer's hint. */
export type UndoLoad = { readonly input: BrandInput; readonly provenance: Provenance; readonly lastGood: BrandInput; readonly name: string;
  /** The brand as an edit left it, where an edit made the offer. */
  readonly after?: BrandInput;
  /** The offer began as a brand removed from the file (#4472), so the browser keeps it across a reload until it ends. */
  readonly removed?: true;
  /** The load took the file's brand the host had sent under this number (#6009), so its Undo says it is off again. */
  readonly taken?: number;
  /** The gradients kept aside that a Reset put on primary, by name, where the saved brand hasn't a color they used (#4472). */
  readonly fell?: readonly string[] };

/** What to keep before a load replaces `current`: a copy, when the load `asked` first (`replaceAsks`; by default, when it
 *  would lose edits); else null. */
export const stashBefore = (current: BrandInput, prov: Provenance, name: string, lastGood: BrandInput, asked = needsOverwriteConfirm(current, prov)): UndoLoad | null =>
  asked ? { input: structuredClone(current), provenance: prov, lastGood: structuredClone(lastGood), name } : null;

/** The offer's hint: "Back to ‹brand›, with your edits" (APPROVED, Q-BK2 A), or DRAFT "Back to ‹brand›" with none. */
export const undoHint = (u: UndoLoad): string => `Back to ${u.name}${isDirty(u.input, u.provenance) ? ', with your edits' : ''}`;

/** What to keep before an edit that has its own Undo: a copy, always. The caller adds `after` once the edit is in. */
export const stashEdit = (current: BrandInput, prov: Provenance, name: string, lastGood: BrandInput): UndoLoad =>
  ({ input: structuredClone(current), provenance: prov, lastGood: structuredClone(lastGood), name });

/** Whether the offer still stands: the loaded brand is untouched since it loaded. The first edit ends it. */
export const stillOffered = (u: UndoLoad | null, current: BrandInput, prov: Provenance): u is UndoLoad =>
  u !== null && !isDirty(current, u.after ? { ...prov, baseline: u.after } : prov);
