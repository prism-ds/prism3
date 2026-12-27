/**
 * WHERE A PRISM3 WRITE'S UNDO STEP ENDS (#6717). Figma keeps a plugin's writes in one open undo step until `commitUndo`,
 * and a person's next edit joins whatever is still open: one undo then takes back their edit and the whole write with it.
 * A write used to close only the step before it, as it started (#4158). It now closes its own as well.
 *
 * NOT AT ONCE. The run's last write lands after its result is posted: the panel answers a result with the run's History
 * row (`history-keep`), and the agent link stores the command's result. Closing before those would leave each in a step of its
 * own, whose undo shows nothing on the canvas. So a step closes `CLOSE_MS` after its last write, and each later write
 * inside that time starts the wait again. A write that starts closes what is open at once, so Update file's steps, posted one
 * straight after another, take one commit between them, as before.
 *
 * THE COST: an edit a person finishes within `CLOSE_MS` of the last write still joins it, as an edit made during a run does.
 * That one also splits the run: Figma closes the step with the edit, so the rest of the run is a second step.
 *
 * Not in Figma's docs (`commitUndo`, read 2026-12-27): whether a commit with nothing to close makes an empty step, and
 * whether plugin data is undone. So an end commits only what Prism3 has written since its last commit, and a write of plugin data is closed as any other is.
 * A START always commits, even with nothing of ours open: the agent link's records, which nothing closes, may be.
 */
export const CLOSE_MS = 300;

export const createUndoStep = (commit: () => void, held: () => boolean) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** Whether Prism3 has written, or started to, since its last commit. */
  let open = false;
  const stop = (): void => { if (timer !== null) clearTimeout(timer); timer = null; };
  const close = (): void => { stop(); open = false; commit(); };
  /** A run is over with the file. While another holds it (a build lets go early, #3128), that one's end closes for both:
   *  a commit here would split it. */
  const end = (): void => {
    if (!open || held()) return;
    stop();
    timer = setTimeout(close, CLOSE_MS);
  };
  return {
    /** A run starts: what came before it is its own step (#4158). */
    start: (): void => { close(); open = true; },
    end,
    /** Something was written outside a run, or after one. */
    wrote: (): void => { open = true; end(); },
    /** The plugin is closing: what is open closes now, a run still going included, since nothing can close it later. */
    flush: (): void => { if (open) close(); },
  };
};
