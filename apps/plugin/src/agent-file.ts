/**
 * WHICH FILE A BRIDGE COMMAND IS FOR (#3299). The desktop bridge follows whichever Prism3 window connected last, so when
 * one closes the link moves to another file and a write meant for the first would land in the second.
 *
 * THE RULE: a command that isn't on the read list below names its file, every time. Not "once two files have been seen":
 * that count starts again with the bridge, and an agent that never looked would still write in whatever file is there. The
 * list is of reads, so a command nobody classified has to name its file too.
 *
 * Checked twice. The bridge compares the name just before it sends (`tools/figma-bridge/server.ts`), and puts the window it
 * chose on the command. The plugin's relay compares that with its own window (`agent-bridge-relay.ts`), so a bridge from
 * before this, which names no window, can't write through a plugin that has it.
 *
 * Pure and import-free: the bridge, the relay and `context` (`agent-reads.ts`) read one list.
 */

/** Every command that writes nothing whatever its args. `test-agent-bridge.ts` holds it against its own copy. */
const READS: readonly string[] = ['activity', 'audit-frames', 'component-keys', 'context', 'inspect', 'readback', 'scan-facts', 'size-usage', 'snapshot', 'status', 'stop-run'];
export const readsOnly = (cmd: string): boolean => READS.includes(cmd);

/** The plugin's half: why this window (`session`) doesn't run a command the bridge delivered, or null. DRAFT (#3299): the words. */
export const notThisWindow = (command: { cmd?: unknown; window?: unknown }, session: string | undefined): string | null => {
  const cmd = String(command.cmd);
  if (command.window === undefined) {
    return readsOnly(cmd) ? null
      : `${cmd} didn't run and nothing was written: this bridge doesn't say which Prism3 window a command is for, so it is older than the plugin. Update the repository the bridge runs from, then start the bridge again.`;
  }
  return session !== undefined && command.window === session ? null
    : `${cmd} didn't run and nothing was written: it is for another Prism3 window. Run figma_status to see which file is connected.`;
};
