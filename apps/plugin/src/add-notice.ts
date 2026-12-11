/**
 * THE ADD NOTICE (#4864, the owner's decision of 2026-12-03): Docs' adds work like "Add to cart". After the person adds
 * to Update file's queue from Docs (Style guides' "Add N tables to file", Usage panels' "Add N panels to file"), the
 * main thread confirms it with the host's own toast, `figma.notify`, whose one button opens Update file.
 *
 * COMPONENTS' ADDS TOO (#4940, the owner's decision B of 2026-12-05). A Components box turned on ("Add {set} to file",
 * "Add all of {family} to file") and a tier's Select all are adds (`add-queue` with `add: true`); a box turned off,
 * Deselect all and Update file's Add all, Remove and Remove all are not. The main thread picks the line from the file's
 * queue before the write: "Already in…" when it held every set named, else "Added…" (new means the queue changed).
 *
 * THE WORDS (the owner's decisions on #4926, 2026-12-04). The add is treated like a bag: a designer does not yet know
 * that an "Update file" queue exists, so the notice does not name it. A new add says "Added for the next file update.";
 * a re-add of what is already queued says "Already in the next file update." Both buttons are "View updates", and both
 * open Update file. The panel knows which it is from what the save changes (`add: 'new' | 'again'`).
 *
 * AN EXCEPTION TO #533, FOR ADDS ONLY. #533 (Q110 A) shows no host notice while the full window is up, since Activity
 * already says what a run did. An add is not a run and Activity records none, so without the notice nothing confirms it
 * but the queue's count; the owner approved the exception for adds.
 *
 * ONE AT A TIME. The host queues notices: a second `notify` while one shows waits behind it. So each add cancels the
 * previous add's notice before it shows its own, and several adds in a row show one current notice, not a pile. Only
 * an add's own handle is cancelled: the agent-run notice (#2368) and the run notice (#533) keep theirs.
 *
 * WHO DECIDES WHAT. The panel knows which save is an add (`doc-settings-save` with `add: true`); the main thread shows
 * the notice once the file has kept the save, never for a refused one. View updates restores the window if it was minimized
 * since, then asks the panel to open Update file (`open-update-file`, read by the plugin's UI entry).
 *
 * Pure: no `figma`. `main.ts` passes `figma.notify`; `test-agent-link.ts` drives it through the main thread.
 */
/** The notice's lines and its button, approved verbatim (the owner's decisions on #4926, 2026-12-04). */
export const ADD_NOTICE = 'Added for the next file update.';
export const ADD_NOTICE_AGAIN = 'Already in the next file update.';
export const ADD_NOTICE_ACTION = 'View updates';
/** How long the notice stays up, in ms (the owner's decision, 2026-12-04). Its own: the run notice's is apart. */
export const ADD_NOTICE_MS = 5000;

/** Which add a save is: `new` changes the queue; `again` re-adds what it already holds. */
export type AddKind = 'new' | 'again';

type Handle = { cancel: () => void };
type Notify = (message: string, options: { timeout: number; button: { text: string; action: () => void } }) => Handle;

/** Cancel `prev`, the last add's notice, and show this add's; returns its handle, or null when the host refused it. A
 *  notice never fails the save it confirms. */
export const showAddNotice = (notify: Notify, prev: Handle | null, kind: AddKind, open: () => void): Handle | null => {
  try { prev?.cancel(); } catch { /* already gone */ }
  const line = kind === 'again' ? ADD_NOTICE_AGAIN : ADD_NOTICE;
  try { return notify(line, { timeout: ADD_NOTICE_MS, button: { text: ADD_NOTICE_ACTION, action: open } }); } catch { return null; }
};
