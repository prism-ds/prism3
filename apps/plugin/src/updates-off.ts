/**
 * "UPDATES OFF" ON A COMPONENT SET (#2956, owner decisions 2026-11-17: the state's name, and its two
 * actions, approved copy).
 *
 * A set whose updates are off is one Update file leaves as it is. Its hand-edit guarantees stay: nothing here writes a
 * member, so every edit on it is where the designer left it, and its as-built records keep their old hashes, so once
 * updates are back on its edits still read as edits and Keep holds them.
 *
 * ONLY A PERSON TURNS IT ON (#6418, Q6418.1 A), with "Turn off updates". An update used to, by itself, where it left a variant whole for the
 * hand edits on it, so one layer added to one variant took the whole set out of updates, again after each time it was turned back on. Such a
 * variant is now left and named, and its set goes on updating. The mark an update wrote (`auto`) reads as on, and the next update of the set
 * clears it.
 *
 * "Turn updates back on" removes the mark only (Q2956.6 A): it writes no member and saves no version. The next Update
 * file reads the set as it reads any other (due, kept edits, hand-edited) and re-plans it normally.
 *
 * ── WHERE IT LIVES ───────────────────────────────────────────────────────────────────────────────────────
 *
 * Shared plugin data on the set node (`NS`/`updatesOff`), so it survives the file being closed and opened again and is
 * read by whoever opens it. `''` (Figma's answer for an unset key) and any value but the one below read as on. A
 * single-component def (the icons) has no set node to carry it, so it is not offered there.
 *
 * Internal identifiers may keep the wireframe's "owned" (owner, 2026-11-17); user-facing copy never says it.
 */
import { NS } from './persist-figma';

export const UPDATES_OFF_KEY = 'updatesOff';
/** Who turned updates off. */
export type UpdatesOff = 'designer';

type DataNode = { getSharedPluginData?(ns: string, key: string): string; setSharedPluginData?(ns: string, key: string, value: string): void };

/** The set's mark, or null while its updates are on. Never throws: an unreadable node reads as on. */
export const readUpdatesOff = (node: unknown): UpdatesOff | null => {
  try {
    const v = (node as DataNode).getSharedPluginData?.(NS, UPDATES_OFF_KEY) ?? '';
    return v === 'designer' ? v : null;
  } catch { return null; }
};

/** Writes the mark (`null` clears it). Throws what the host throws, so the caller can say the write was refused. */
export const writeUpdatesOff = (node: unknown, v: UpdatesOff | null): void => {
  const n = node as DataNode;
  if (typeof n.setSharedPluginData !== 'function') throw new Error('this node cannot hold plugin data');
  n.setSharedPluginData(NS, UPDATES_OFF_KEY, v ?? '');
};

/** Clear the mark an earlier Prism3 wrote by itself. Never throws: it reads as on either way. */
export const clearAutoOff = (node: unknown): void => {
  try { if ((node as DataNode).getSharedPluginData?.(NS, UPDATES_OFF_KEY) === 'auto') writeUpdatesOff(node, null); } catch { /* it reads as on */ }
};

/**
 * THE WORDS. `state`, `turnOff` and `turnOn` are the owner's approved copy (2026-11-17). `left` is the Activity line
 * that uses them: DRAFT, for the owner's wording.
 */
export const UPDATES_OFF_COPY = {
  state: 'Updates off',
  turnOff: 'Turn off updates',
  turnOn: 'Turn updates back on',
  /** DRAFT: a set Update file left because its updates are off. Calm, never ⚠. */
  left: (set: string): string => `${set}: left as it is. Updates off.`,
} as const;
