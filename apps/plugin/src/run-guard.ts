/**
 * ONE WRITE AT A TIME, FILE-WIDE (#3697 R7, owner decision 2026-11-12; was one run per operation, #1957).
 *
 * MAIN THREAD. The panel's busy controls (owner decision #4 on #1956) stop the designer re-firing a write
 * the panel can see running, but the main thread is where both callers meet: the panel's buttons and the
 * agent link reach the same `ACTIONS` entries, and an agent's command can arrive while a panel write is still
 * going, or the other way round. So the main thread holds ONE write at a time for the whole file, whoever
 * started it, and refuses any other write while it runs.
 *
 * THE RECORDED DECISION THIS REPLACES. #1957 held each operation on its own and left different operations
 * unserialized ("that is not what was asked"). #3697's review (M2) showed what that let through: Apply Theme
 * yields between its seven stages, so an agent's `build-components` or prune confirm arriving mid-apply ran
 * against a half-written variable layer. The owner chose R7: Apply Theme, prune, build, update, setup, style
 * guides and the agent's writes all share this one hold. A refusal still names the operation that was asked
 * for (`cmd`), so the panel clears that operation's own pending state, and now also the one that holds the
 * file (`held`), which can differ.
 *
 * THE AGENT'S NODE WRITES (#5329, owner decision Q5316.1 A, 2026-12-13). `set-properties`, and every node write that joins
 * it (`NODE_WRITE_COMMANDS`), is ONE operation, "Layer edits", held as `set-properties`: while one runs, a panel write is
 * refused, and while a panel write runs, it is refused, as every other write is. One operation, not one per command.
 *
 * A prune PREVIEW reads and writes nothing, so it is never refused and never holds the file; only the
 * delete (`confirm: true`) does. The read-back writes nothing and is not guarded.
 */

/** #5316 (#3147 Phase 2b): the agent commands that write listed nodes through the shared write guard
 *  (`agent-write-guard.ts`), re-exported by `agent-protocol.ts`. Defined here, not there, because the studio's web bundle
 *  reads this file (through `agent-run-notice.ts`) and must not carry the protocol (`apps/studio/vercel-ignore.sh`).
 *  #5329 (Q5316.1 A): every one runs as ONE operation, "Layer edits": it holds the file (`guardFor`), is announced on the
 *  canvas (`agent-run-notice.ts`) and has its own Activity row. A new node write joins by being added here, and to the
 *  studio's `AGENT_OP` (`test-agent-link.ts` `layer-edits/ops` fails until it is). */
export const NODE_WRITE_COMMANDS = ['set-properties', 'swap-instances', 'restyle-text', 'rename-layers', 'set-layout', 'annotate', 'set-text'] as const;
export type NodeWriteCmd = typeof NODE_WRITE_COMMANDS[number];

/** The operations that write, by the agent command's name (the wire's names for them). */
export type WriteCmd = 'apply-theme' | 'build-components' | 'file-setup' | 'style-guide' | 'prune' | 'set-properties' | 'remap';

/** Each operation's title, as the Activity drawer shows it (`apps/studio/src/shell/activity.ts` `OP_TITLE`). Two copies, because the
 *  plugin's main thread does not bundle the shell; `test-agent-link.ts`'s `busy/titles` keeps them equal (#1995). */
export const TITLE: Readonly<Record<WriteCmd, string>> = {
  'apply-theme': 'Apply theme', 'build-components': 'Build set', 'file-setup': 'Set up file', 'style-guide': 'Style guides', prune: 'Clean up',
  // #5329 Q5316.1 A (approved title): the agent's node writes, one operation. The refusal `busyMessage`
  // fills with it, "Layer edits is already running. Try again when it finishes.", is approved (2026-12-13).
  'set-properties': 'Layer edits',
  // #5563: the panel's Remap run. No agent command has the name.
  remap: 'Remap',
};

export const isWriteCmd = (cmd: string): cmd is WriteCmd => Object.prototype.hasOwnProperty.call(TITLE, cmd);

/** The operation a command runs as while it holds the file, or `null` for one that holds none. It names the run in a
 *  refusal and in the Activity row; since #3697 R7 every one of them takes the same file-wide hold.
 *  The in-place update's two commands (#2265) hold the BUILD: a dry run read while a build writes the same
 *  set would describe a set half built, and a baseline capture writes the members a build writes. While
 *  either runs, a build is refused with the build's own words, which name the build rather than the check;
 *  a known imprecision, kept so the panel and the guard share one operation per Activity row. `draw-specs` (#2830)
 *  holds it too: its specimens read the members a build or an update writes. `panels-clean` (#3137) holds the prune's:
 *  it only removes, and its count, like a prune preview, writes nothing. `set-override` (#3394) holds Theme's. Every node
 *  write (`NODE_WRITE_COMMANDS`, #5329) holds Layer edits', as `set-properties`. */
export const guardFor = (cmd: string): WriteCmd | null =>
  isWriteCmd(cmd) ? cmd : cmd === 'update-components' || cmd === 'update-file' || cmd === 'updates-off' || cmd === 'capture-baseline' || cmd === 'adopt-members' || cmd === 'draw-specs' ? 'build-components' : cmd === 'panels-clean' ? 'prune'
    // #3394: a confirmed `set-override` is a Theme write, through `applyTheme`'s own guarded entry; its preview writes nothing.
    : cmd === 'set-override' ? 'apply-theme'
    // #5329 Q5316.1 A: every node write is the one Layer edits operation.
    : (NODE_WRITE_COMMANDS as readonly string[]).includes(cmd) ? 'set-properties' : null;

/** Whether this call of `cmd` writes: every call does, except a prune preview. */
export const writes = (cmd: WriteCmd, confirm?: boolean): boolean => cmd !== 'prune' || confirm === true;

/** The refusal's words: they name the write that holds the file, by its title (#3718 D3718.1 B, owner decision
 *  2026-11-12; was "Update file" whatever held it, #3264 decision 2). Called with the refusal's `held`, never its `cmd`:
 *  since #3697 R7 the two can differ, and the `cmd` field alone names the operation asked for, for its Activity row. */
export const busyMessage = (held: WriteCmd): string => `${TITLE[held]} is already running. Try again when it finishes.`;

export const createRunGuard = () => {
  /** The one write holding the file, with the hold object of its run, so a run's own end never releases a later run's
   *  hold. One slot, not one per operation: that is the whole of #3697 R7. */
  let running: { cmd: WriteCmd; hold: object } | null = null;
  /** #4720: whether any write has held the file this session, whatever its outcome. */
  let runs = 0;
  return {
    /** Whether ANY write holds the file: the check every write makes before it starts. */
    busy: (): boolean => running !== null,
    /** The write holding the file, or `null`: what a refusal names, and what a Stop asks about. */
    held: (): WriteCmd | null => running?.cmd ?? null,
    /** Whether `cmd` is the write holding the file — for a Stop or a stale read that belongs to one operation. */
    holding: (cmd: WriteCmd): boolean => running?.cmd === cmd,
    /** #4720: whether this session has started a write. A session that never has is read-only, and writes nothing to
     *  the file of its own accord (the strip's file id, `main.ts`). */
    ran: (): boolean => runs > 0,
    /** #4882: how many writes have started: a read across turns that finds it moved was overtaken by one, even one already over. */
    runs: (): number => runs,
    /** Run `fn` holding the file as `cmd`, released however it ends. The caller checks `busy` first, with no await
     *  between, so the check and the hold are one step on the main thread. */
    async run(cmd: WriteCmd, fn: () => Promise<void>): Promise<void> {
      const hold = {};
      running = { cmd, hold };
      runs++;
      try { await fn(); } finally { if (running?.hold === hold) running = null; }
    },
    /** #3128: release the file before `cmd`'s run returns, once the run has written its last and posted its verdict.
     *  Called only by the run that holds it. A build's settle probe (#908) runs after its verdict and writes nothing, and
     *  the panel posts its next set the moment that verdict lands: held through the probe, the next set was refused and
     *  the panel waited on a verdict that had already been sent. */
    release(cmd: WriteCmd): void { if (running?.cmd === cmd) running = null; },
  };
};
