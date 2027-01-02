/**
 * WHERE A PRISM3 WRITE'S UNDO STEP ENDS (#6717). Figma keeps a plugin's writes in one open undo step until `commitUndo`,
 * and a person's next edit joins whatever is still open: one undo then takes back their edit and the whole write with it.
 * A write used to close only the step before it, as it started (#4158). It now closes its own as well.
 *
 * NOT AT ONCE. The run's last write lands after its result is posted: the panel answers a result with the run's History
 * row (`history-keep`), and the agent link stores the command's result. Closing before those would leave each in a step of its
 * own, whose undo shows nothing on the canvas. So a step closes `CLOSE_MS` after its last write, and each later write
 * inside that time starts the wait again. A write that starts closes what is open at once.
 *
 * A LATE ROW IS HELD (#7256). The History row is the panel's to send, and can arrive after its run's step has closed.
 * Written then, it would be that step of its own. So it waits, and goes in with Prism3's next write, or as the plugin
 * closes. The step is not kept open for it: a person's edit made while it waited would be undone with the run.
 * THE COST: until then the file lacks the row (the panel still lists it), and a plugin Figma ends without `close` loses it.
 * The run's own writes are already saved.
 *
 * THE COST: an edit a person finishes within `CLOSE_MS` of the last write still joins it, as an edit made during a run does.
 * That one also splits the run: Figma closes the step with the edit, so the rest of the run is a second step.
 *
 * ONE PRESS OF UPDATE FILE IS ONE STEP (#6722, owner decision A). The panel posts the run's parts one by one, so it also
 * says where the run starts and ends (`begin`, `finish`). The first part closes what came before the run, each later part
 * joins it, and the end closes it as any write's. An agent's write between two parts is its own step, so the parts after it
 * are another. The panel's word is not trusted to come: a run with nothing written or read for `QUIET_MS` closes by itself,
 * and an end that is late, or about another run, does nothing. A part that comes after that opens a step of its own.
 *
 * Not in Figma's docs (`commitUndo`, read 2026-12-27): whether a commit with nothing to close makes an empty step, and
 * whether plugin data is undone. So an end commits only what Prism3 has written since its last commit, and a write of plugin data is closed as any other is.
 * A START always commits, even with nothing of ours open: the agent link's records, which nothing closes, may be.
 */
export const CLOSE_MS = 300;
/** How long a run may go with no word from the panel. Between two parts the panel only repaints and posts the next. */
export const QUIET_MS = 10_000;

export const createUndoStep = <T = never>(commit: () => void, held: () => boolean) => {
  let timer: ReturnType<typeof setTimeout> | null = null;
  /** Whether Prism3 has written, or started to, since its last commit. */
  let open = false;
  /** Update file's run, by the panel's number, and whether the open step is its own. */
  let run: number | null = null, mine = false;
  /** What the run is, as the panel said at its start, and what its open step keeps for it (#6801: its one saved version). */
  let about: T | null = null, memo: T | null = null;
  /** The run's reads out now: a check between two parts can take longer than `QUIET_MS`, and is no silence. */
  let reads = 0;
  /** Writes started whose History row may still be coming (`moved` says none is), and the rows held back, oldest first. */
  let owed = 0;
  const rows: (() => boolean)[] = [];
  const drain = (): void => { for (const write of rows.splice(0)) if (write()) open = true; };
  const stop = (): void => { if (timer !== null) clearTimeout(timer); timer = null; };
  const wait = (ms: number, then: () => void): void => { stop(); timer = setTimeout(then, ms); };
  const close = (): void => { stop(); open = mine = false; commit(); };
  /** A run is over with the file. While another holds it (a build lets go early, #3128), that one's end closes for both:
   *  a commit here would split it. */
  const end = (): void => {
    if (!open || held()) return;
    if (!mine) wait(CLOSE_MS, close);
    // Twice: a thread Figma held past `QUIET_MS` hears the panel's waiting messages before the second.
    else if (!reads) wait(QUIET_MS, () => wait(CLOSE_MS, () => { run = null; close(); }));
  };
  return {
    /** A write starts: what came before it is its own step (#4158), unless both are parts of one run (`part`: the panel's). */
    start: (part = false): void => {
      if (part && mine) { stop(); drain(); return; }
      close();
      open = true;
      owed++;
      mine = part && run !== null;
      memo = mine && about ? { ...about } : null;
      drain();
    },
    end,
    /** The panel sent a preview, or an agent's command: both follow any result it has handled, so no run's row is still to
     *  come, a write that has none (a queue's box) included. */
    moved: (): void => { owed = 0; },
    /** Something was written outside a run, or after one. */
    wrote: (): void => { open = true; drain(); end(); },
    /** A run's History row, as `write` puts it in the file (false: it wrote nothing). Held where its run's step has
     *  closed, and behind any row already held, so they stay in order. */
    row: (write: () => boolean): void => {
      const late = !open && (owed > 0 || rows.length > 0);
      if (owed > 0) owed--;
      if (late) { rows.push(write); return; }
      if (write()) { open = true; end(); }
    },
    /** Update file's run `n` starts. One whose end never came closes first. */
    begin: (n: number, what: T | null = null): void => { if (mine) close(); run = n; about = what; },
    /** Run `n` ended, its last record written. */
    finish: (n: number): void => { if (n !== run) return; run = null; if (mine) { mine = false; end(); } },
    /** What the open step keeps for the run it is part of; null outside one. */
    kept: (): T | null => (mine ? memo : null),
    /** A read the run waits for. */
    during: (read: Promise<unknown>): void => {
      reads++;
      if (mine) stop();
      const over = (): void => { reads--; if (mine) end(); };
      read.then(over, over);
    },
    /** The plugin is closing: what is open closes now, a run still going included, since nothing can close it later. */
    flush: (): void => { drain(); if (open) close(); },
  };
};
