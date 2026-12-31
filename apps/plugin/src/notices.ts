/**
 * EVERY LINE THE MAIN THREAD SAYS IN FIGMA'S OWN TOAST, BY ID (#5484, "Messages, round three", step 2). The panel's messages
 * are in `apps/studio/src/state/messages.ts`; these are the ones said over the canvas, where the panel may be minimized or
 * not the place looked at. `tellFigma` is the one way to `figma.notify`, which `apps/studio/lint-messages.ts` holds.
 *
 * Nothing on screen changed with this file: each line, its time and its button are the ones it had, and its words stay with
 * the module that tests them. A line is said by its id, never handed over, so one that isn't here doesn't compile. `level` is what the message is;
 * Figma's toast has one style besides its own, red, and a failure takes it (`error`; Q-MS8 A, owner, 2026-12-24).
 *
 * Pure: no `figma`. `main.ts` passes `figma.notify`.
 */
import { ADD_NOTICE, ADD_NOTICE_ACTION, ADD_NOTICE_AGAIN, ADD_NOTICE_MS } from './add-notice';
import { AGENT_DONE_MS, AGENT_KEPT_ON_LINE, agentStartLine } from './agent-run-notice';
import { busyMessage, type WriteCmd } from './run-guard';
import { RUN_NOTICE_ACTION, RUN_NOTICE_MS } from './run-notice';

/** What a message costs the person if they leave it, in the names Prism3's own Banner has for its tones. Here, and not beside
 *  the panel's list, because the main thread compiles without the page's types. */
export type MessageLevel = 'danger' | 'warning' | 'info' | 'success';
type Notice<A extends unknown[] = never[]> = { readonly level: MessageLevel; readonly say: (...args: A) => string; /** In ms; Figma's own when absent. */ readonly ms?: number; /** Figma's red style. */ readonly error?: true; readonly action?: string };
const line = (s: string): string => s;
const same = (s: string) => (): string => s;

export const NOTICES = {
  /** #4541: a save refused while a run holds the file. */
  'file-held': { level: 'info', say: (held: WriteCmd) => busyMessage(held) },
  /** #6013: a newer build wrote the file. Said for a save, then once as the file is read, then for each write asked for. */
  'file-newer-save': { level: 'danger', say: line },
  'file-newer': { level: 'danger', say: line, ms: 10000 },
  /** #4864: an add kept for the next file update. */
  'add-kept': { level: 'success', say: same(ADD_NOTICE), ms: ADD_NOTICE_MS, action: ADD_NOTICE_ACTION },
  'add-again': { level: 'info', say: same(ADD_NOTICE_AGAIN), ms: ADD_NOTICE_MS, action: ADD_NOTICE_ACTION },
  /** #2368: an agent's write, from its start to its end. */
  'agent-running': { level: 'warning', say: (cmd: string) => agentStartLine(cmd), ms: Infinity },
  'agent-finished': { level: 'success', say: line, ms: AGENT_DONE_MS },
  /** Stopped, or finished with a warning: neither is a failure. */
  'agent-ended': { level: 'info', say: line, ms: AGENT_DONE_MS },
  'agent-unfinished': { level: 'warning', say: line, ms: AGENT_DONE_MS, error: true, action: RUN_NOTICE_ACTION },
  /** #533: a run's end while the panel is minimized, in the panel's own words. */
  'run-ended': { level: 'info', say: line, ms: RUN_NOTICE_MS, action: RUN_NOTICE_ACTION },
  'run-ended-failed': { level: 'warning', say: line, ms: RUN_NOTICE_MS, error: true, action: RUN_NOTICE_ACTION },
} as const satisfies Record<string, Notice>;
/** A development build's alone, so a release carries none of it (`lint-release-bundle.ts`): `say` is written out here, since a call
 *  to make it (`same`) would keep the list, and its words, in a bundle that never reads it. */
export const DEV_NOTICES = {
  'agent-link-kept': { level: 'info', say: () => AGENT_KEPT_ON_LINE, ms: AGENT_DONE_MS },
} as const satisfies Record<string, Notice>;

type Handle = { cancel: () => void };
type Host = (message: string, options?: { timeout?: number; error?: boolean; button?: { text: string; action: () => void } }) => Handle;

const show = <A extends unknown[]>(host: Host, n: Notice<A>, args: A, action?: () => void): Handle | null => {
  const button = n.action !== undefined && action ? { text: n.action, action } : null;
  const o = { ...(n.ms !== undefined ? { timeout: n.ms } : {}), ...(n.error ? { error: true } : {}), ...(button ? { button } : {}) };
  try { return Object.keys(o).length ? host(n.say(...args), o) : host(n.say(...args)); } catch { return null; }
};
export type NoticeId = keyof typeof NOTICES;
type Args<K extends NoticeId> = Parameters<(typeof NOTICES)[K]['say']>;
/** Say the notice `id`; its handle, or null when the host refused it. A notice never fails what it is about. */
export const tellFigma = <K extends NoticeId>(host: Host, id: K, args: Args<K>, action?: () => void): Handle | null => show(host, NOTICES[id] as unknown as Notice<unknown[]>, args, action);
/** The same for a development build's, on its own so a release drops it with its one caller. */
export const tellFigmaDev = (host: Host, id: keyof typeof DEV_NOTICES): Handle | null => show(host, DEV_NOTICES[id], []);
