/**
 * AN AGENT'S RUN, SEEN FROM THE CANVAS (#2368, owner decision A, 2026-11-18). During an agent-link run the owner could
 * not tell whether anything was running, so did not know when it was safe to look at the file, touch the plugin or close
 * it. Closing the plugin mid-run stops the run partway. So a run that writes the file shows:
 *   · a busy mark on the Agent switch in the plugin's bar, from the run's start until its result is written;
 *   · a host notice (`figma.notify`) at the start, which says that closing Prism3 stops the run, and stays up until
 *     the run's result is written;
 *   · a host notice at the finish, with the command's headline.
 *
 * WHY THE WARNING IS IN THE START NOTICE. A Figma plugin cannot hold its window open: the host's close button ends the
 * plugin (`figma.on('close')` runs, and cannot cancel it). So the warning is said before anyone closes: in the notice that
 * stays over the canvas for the run's length, and in the busy mark's tooltip and accessible description.
 *
 * WHICH RUNS. A command that writes the file: every command the run guard holds the file for (`guardFor`), less the
 * previews that write nothing (a prune or a usage-panel clean without `confirm`, a `set-override` preview, an
 * `update-components` dry run, a #5317 layer write without `confirm`). The agent's node writes are announced as one operation, Layer edits (#5329, Q5316.1 A). The read commands, and `status` (which an agent may poll every few seconds), show
 * nothing: closing the plugin during a read loses nothing.
 *
 * "DONE" IS THE RESULT WRITTEN. The run's end is when the agent link publishes the command as its `lastCommand`, which
 * it does after the result is stored in the mailbox (`agent-link.ts` `poll`) or sent over the bridge (`noteCommand`),
 * not when the handler returns (`agent-finished`), which comes first. Before that moment the agent has no answer.
 *
 * All wording here was approved by the owner as built on 2026-11-18 (#2368, on #4063).
 *
 * Pure: no `figma` and no DOM. `main.ts` owns the notices, `agent-link-ui.ts` the busy mark; `test-agent-link.ts` and
 * `test-start-screen.mjs` drive both.
 */
import type { AgentResult } from './agent-protocol';
import type { MainToUi } from './messages';
import { guardFor, NODE_WRITE_COMMANDS } from './run-guard';

/** The command in operation words: the Activity drawer's titles, as `agent-link-ui.ts` `AGENT_CMD_WORDS` has them. A
 *  copy, because the main thread does not bundle the shell; `test-agent-link.ts`'s `#2368 words` keeps them equal. */
export const AGENT_RUN_WORDS: Readonly<Record<string, string>> = {
  'apply-theme': 'Apply theme', 'build-components': 'Build set', 'file-setup': 'Set up file', 'style-guide': 'Style guides',
  prune: 'Clean up', 'draw-specs': 'Specs', 'update-components': 'Update file', 'update-file': 'Update file', 'capture-baseline': 'Record the sets',
  'adopt-members': 'Adopt variants', 'panels-clean': 'Clean up usage', 'set-override': 'Color override',
  // #4994 PR B: approved, the owner's decision B on #5005 (2026-12-06, comment 7457555974).
  'updates-off': 'Updates off',
  // #5329 Q5316.1 A (approved title): every node write is the one Layer edits operation. The notices it
  // fills, "Agent running Layer edits — …" and "Agent finished Layer edits — done", are approved (2026-12-13).
  ...Object.fromEntries(NODE_WRITE_COMMANDS.map((c) => [c, 'Layer edits'])),
};

/** The verdict that says a command's run threw, by the operation History lists it under (Q-MS37a, owner, 2026-12-30), or
 *  `null`: an operation History has no row for, or Layer edits, which posts its own. The headline is Layer edits' own
 *  (approved 2026-12-14) with the operation's name; `why` is its line. */
const VERDICT_OF = {
  'apply-theme': 'apply-result', 'build-components': 'component-result', 'file-setup': 'file-setup-result', 'style-guide': 'style-guide-result',
  'update-components': 'component-update-result', 'update-file': 'component-update-result', 'draw-specs': 'component-update-result',
  'capture-baseline': 'component-update-result', 'adopt-members': 'component-update-result',
} as const;
export const threwVerdict = (cmd: string, why: string): MainToUi | null => {
  const said = { ok: false, headline: `${words(cmd)} did not finish`, summary: why, lines: [why] };
  // `applied`: a prune that only counted is a preview, and History lists none.
  if (cmd === 'prune') return { type: 'prune-result', ok: false, applied: true, count: 0, summary: why };
  if (cmd === 'set-override') return { type: 'override-result', preview: false, applied: false, ...said };
  const type = (VERDICT_OF as Readonly<Record<string, (typeof VERDICT_OF)[keyof typeof VERDICT_OF] | undefined>>)[cmd];
  return type ? { type, ...said } as MainToUi : null;
};

/** The commands whose call writes only with `confirm: true`; without it each is a preview. */
const PREVIEWS: ReadonlySet<string> = new Set(['prune', 'panels-clean', 'set-override', 'update-components', 'update-file',
  // #5317: the layer writes that preview first.
  'rename-layers', 'set-layout', 'annotate', 'set-text']);

/** Whether a call of `cmd` is announced: it writes the file. */
export const announces = (cmd: string, confirm: boolean): boolean =>
  guardFor(cmd) !== null && (!PREVIEWS.has(cmd) || confirm);

const words = (cmd: string): string => AGENT_RUN_WORDS[cmd] ?? cmd;

/** How long the finish notice stays up, in ms: the run notice's (#533). The start notice stays until the finish. */
export const AGENT_DONE_MS = 6000;

/** The notice when a DEVELOPMENT build switches the link on by itself at launch, because the owner left it on (#4994,
 *  owner decision C, 2026-12-06). A manual switch-on shows nothing: the owner just did it. Shown only from `main.ts`'s
 *  dev-only restore, so a release build drops it (`lint-release-bundle.ts` `[dev-agent-link-kept-notice]`). Wording is a
 *  DRAFT for the owner, not covered by the 2026-11-18 approval above. */
export const AGENT_KEPT_ON_LINE = 'Agent link on — left on last time.';

/** The start notice and the busy mark's description. */
export const agentStartLine = (cmd: string): string => `Agent running ${words(cmd)} — closing Prism3 now stops it partway.`;

/** The finish notice for the run `announced` from its result `r` and that result's `headline`, or `null` when `r` is not that
 *  run's. The headline loses its leading mark ("✓ ", "⚠ "), as the drawer's status line does.
 *
 *  FAILED ONLY WHEN IT FAILED (Q-MS8 A). A result is not `ok` when a run was stopped, or ended with a warning, too: neither is
 *  a failure, and the panel's own (`kindOf`) says neither is. Their headlines are Prism3's words, so they stay.
 *
 *  A FAILURE'S HEADLINE IS LEFT OUT, as it can be Figma's own error. `where`: History has a row for a run that posted a
 *  verdict of a kind it lists, and for one that threw and left a row (`announced.row`, Q-MS37a), so the notice may send the
 *  person there. One that was refused left none, nor does Clean up usage, and only the agent is told why.
 *  `minimized`: the window is the strip, so it has to be opened. DRAFT. */
export type AgentDone = { readonly end: 'finished' | 'other' | 'failed'; readonly line: string; /** The panel has something to show for it. */ readonly where: boolean };
export const agentDoneNotice = (
  announced: { readonly id: string; readonly cmd: string; readonly row?: boolean } | null,
  r: Pick<AgentResult, 'id' | 'ok' | 'error' | 'stopped' | 'result'>,
  headline: string,
  /** The verdicts History has a row for (`VERDICT_KINDS`), handed in: Studio's site bundles this file, and not that list. */
  listed: Readonly<Record<string, unknown>>,
  minimized = false,
): AgentDone | null => {
  if (!announced || r.id !== announced.id) return null;
  const run = words(announced.cmd), posted = r.error ? null : r.result?.verdict, where = posted ? listed[(posted as { type: string }).type] !== undefined : announced.row === true;
  const warned = !!posted && headline.startsWith('⚠');
  if (!r.ok && !r.stopped && !warned) return { end: 'failed', where, line: `Agent’s ${run} didn’t finish.${where ? minimized ? ' Open Prism3 to see why.' : ' History says why.' : ''}` };
  const h = headline.replace(/^[^\p{L}\p{N}]+/u, '').trim();
  const head = r.stopped ? `Agent’s ${run} didn’t finish` : `Agent finished ${run}`;
  return { end: r.ok ? 'finished' : 'other', where, line: h ? `${head} — ${h}` : `${head}.` };
};

/** The busy mark's state: the announced run the panel was told started, until the link publishes its result. Starts on
 *  an `agent-started` that carries `busy`; ends on an `agent-link-state` whose `lastCommand` is that run. Pure. */
export type AgentBusy = { readonly id: string; readonly cmd: string } | null;
export const nextAgentBusy = (busy: AgentBusy, m: unknown): AgentBusy => {
  const x = m as { type?: unknown; id?: unknown; cmd?: unknown; busy?: unknown; state?: { lastCommand?: { id?: unknown } | null } } | null;
  if (!x || typeof x.type !== 'string') return busy;
  if (x.type === 'agent-started') return x.busy === true ? { id: String(x.id ?? ''), cmd: String(x.cmd ?? '') } : busy;
  if (x.type === 'agent-link-state' && busy && x.state?.lastCommand?.id === busy.id) return null;
  return busy;
};
