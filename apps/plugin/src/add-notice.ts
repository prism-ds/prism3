/**
 * THE ADD NOTICE (#4864, the owner's decision of 2026-12-03): Docs' adds work like "Add to cart". After the person adds
 * to Update file's queue from Docs (Style guides' "Add N tables to file", Usage panels' "Add N panels to file"), the
 * main thread confirms it with the host's own toast, `figma.notify`, whose one button opens Update file.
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
 * the notice once the file has kept the save, never for a refused one. Open restores the window if it was minimized
 * since, then asks the panel to open Update file (`open-update-file`, read by the plugin's UI entry).
 *
 * Pure: no `figma`. `main.ts` passes `figma.notify`; `test-agent-link.ts` drives it through the main thread.
 */
import { RUN_NOTICE_MS } from './run-notice';

/** The notice's line and its button. DRAFT, the decision's wording, listed in the PR for the owner. */
export const ADD_NOTICE = 'Added to Update file.';
export const ADD_NOTICE_ACTION = 'Open';

type Handle = { cancel: () => void };
type Notify = (message: string, options: { timeout: number; button: { text: string; action: () => void } }) => Handle;

/** Cancel `prev`, the last add's notice, and show this add's; returns its handle, or null when the host refused it. A
 *  notice never fails the save it confirms. The same timeout as the run notice, so the button can be reached. */
export const showAddNotice = (notify: Notify, prev: Handle | null, open: () => void): Handle | null => {
  try { prev?.cancel(); } catch { /* already gone */ }
  try { return notify(ADD_NOTICE, { timeout: RUN_NOTICE_MS, button: { text: ADD_NOTICE_ACTION, action: open } }); } catch { return null; }
};
