/**
 * History (#4992 S4; the owner's direction B of #4932, 2026-12-05): what Activity held, as the Updates drawer's History
 * tab. Until S4 this was the Activity drawer at the frame's foot (UI redesign S1.4 and S11, `docs/superpowers/ui-redesign/
 * implementation-plan.md` §3.9; the owner's F2): a bar row from launch, a drawer that opened by itself, a handle that sized
 * it, a full-pane sheet at 380, and the status strip under its bar row. The owner removed that full-width bar (#4992, so
 * #4933 is superseded): this module now draws only the rows, and the Updates drawer (`update-file.ts`) shows them.
 *
 * WHAT IT HOLDS (concept v6's activity model, S11). One row per operation that has run in this session (Apply Theme, Build
 * set, Set up file, Style guides, Clean up, Read-back, Specs, Color override, Layer edits) and one for Update file's run (#3326 PR 2),
 * each with its verdict, the time it started, a body that says what it is doing or what it found, and its earlier results.
 * An operation an agent ran is tagged Agent, running and after (#1788). The verdicts are the host's own headlines, the
 * bodies its summaries, causes and notes (#3326); a bad result offers its next steps (Q3113.4 A, #3119). Rows rank
 * attention first (Q3113.2 A).
 *
 * WHAT IT NO LONGER DOES (S4). It opens nothing by itself: a run starting, a result landing, a failure. What nobody has
 * seen is a state the Updates button carries instead (`state`, B12): a write running outside Update file's run, or a
 * result that landed while History was not showing. Showing the tab (`shown`) marks every result seen. Update file's own
 * result is the drawer's Done receipt (B4), so it never marks History unseen.
 *
 * HOW IT LEARNS WHAT HAPPENED: store topics, never a legacy repaint tier (plan §3.10). `main.ts` lends a pure reading of
 * its host session (`ActivitySource`). The rows subscribe to `host` and `host:detail`, compare the reading with the last
 * one, and react to the change; the history and the times are the rows' own. `host:progress` rewrites a running build's
 * progress in place. The rows are one node for the session (`history`), kept in the document and moved into the History
 * tab while it shows, so a repaint of the drawer never rebuilds them.
 *
 * The status line (`live`) rides in the top bar and says a write's start and finish (#1956, Q194, #4219), as before.
 *
 * KEPT IN THE FILE (#5176; owner decision A, 2026-12-14). A row's result, once it lands, is also posted to the main thread
 * (`onRunKept`), which keeps the file's last 20 runs in the file with who ran them (`apps/plugin/src/history-record.ts`).
 * At start the main thread hands the kept runs back (`setKeptHistory`), and they are drawn as this session's earlier
 * results would be, each with its runner, so a reopened plugin, or another person in the file, sees the same History.
 */
import { subscribe } from '../state/store';
import type { OpKey } from '../state/host-session';
import type { Cause } from '../../../plugin/src/messages';
import type { ActivityRunning, ActivityStep } from '../../../plugin/src/activity-log';
import type { KeptRun } from '../../../plugin/src/history-record';
import { armEnter, enterMark, glyph, h, hook } from './dom';
import { runTime } from './run-time';
import { worstEnd } from './run-ended';

/** Whether the plugin's agent link is on (the owner's top-bar decision, 2026-10-05: Activity's name says "agent link on"
 *  while it is; kept by the owner for S4, 2026-12-07, on the Updates button that now opens History). The plugin's Agent
 *  switch (`apps/plugin/src/agent-link-ui.ts`) reports each state the main thread publishes; the studio never sets it, so
 *  on the web it stays off. */
let agentLinkOn = false;
const linkOnWatchers = new Set<() => void>();
export const setAgentLinkOn = (on: boolean): void => {
  if (on === agentLinkOn) return;
  agentLinkOn = on;
  for (const f of linkOnWatchers) f();
};

/** The agent link's status (#2213; the owner's N1 A and AS1 A, 2026-10-06), as the plugin words it
 *  (`apps/plugin/src/agent-link-ui.ts`). `full` is the link's whole status line (`agentLinkStatusText`), History's first
 *  line while the plugin reports one; `null` draws none. `short` and `error` are the link's one word and whether it is an
 *  error, which the bar row drew until S4. The plugin's Agent switch reports it with each published state; the studio
 *  never sets it, so on the web there is none. */
export type AgentLinkStatus = { readonly short: string | null; readonly error: boolean; readonly full: string | null };
let agentLinkStatus: AgentLinkStatus = { short: null, error: false, full: null };
const linkWatchers = new Set<() => void>();
export const setAgentLinkStatus = (st: AgentLinkStatus): void => {
  if (st.short === agentLinkStatus.short && st.error === agentLinkStatus.error && st.full === agentLinkStatus.full) return;
  agentLinkStatus = { short: st.short, error: st.error, full: st.full };
  for (const f of linkWatchers) f();
};
/** #4992 S5 (board B7): the link's status as last reported, for the Updates drawer, which heads an otherwise empty Queue
 *  with it; and a watch on it, so the drawer repaints as the line changes. The watch returns its own removal. */
export const agentLinkNow = (): AgentLinkStatus => agentLinkStatus;
export const watchAgentLink = (fn: () => void): (() => void) => { linkWatchers.add(fn); return () => { linkWatchers.delete(fn); }; };

/** #5176: the file's kept History (`history-kept`), handed over by the plugin's UI entry once the main thread reads it;
 *  `you` is the name this session's runs are kept under. The studio never sets it, so on the web History keeps nothing. */
export type KeptHistory = { readonly runs: readonly KeptRun[]; readonly you: string };
let keptHistory: KeptHistory | null = null;
const keptWatchers = new Set<() => void>();
export const setKeptHistory = (k: KeptHistory): void => {
  keptHistory = { runs: Array.isArray(k.runs) ? k.runs : [], you: typeof k.you === 'string' ? k.you : '' };
  for (const f of keptWatchers) f();
};
/** #5176: a run History drew a result for, as the main thread keeps it (`history-keep`), before it is stamped with who
 *  ran it. The plugin's UI entry registers the sink; the web registers none. */
export type RunToKeep = Omit<KeptRun, 'by' | 'engine'>;
let keepSink: ((run: RunToKeep) => void) | null = null;
export const onRunKept = (fn: ((run: RunToKeep) => void) | null): void => { keepSink = fn; };
/** #5176: who ran a kept run, under its row's lines. */
export const runBy = (name: string): string => `Run by ${name}`;

/** Earlier results kept per operation (concept v6). */
export const HISTORY_MAX = 5;

/** Concept v6's operation titles (`OP_TITLE`). The drawer lists operations in the order they first ran. */
export const OP_TITLE: Readonly<Record<OpKey, string>> = {
  // "Style guides" since S11.2 (owner decision P11), matching the Build style guides page.
  'apply': 'Apply theme', components: 'Build set', filesetup: 'Set up file', styleguide: 'Style guides', prune: 'Clean up', readback: 'Read-back',  // #4184 (owner decision 2026-11-19): "Apply theme" and "Clean up", one name per feature (was "Theme", "Prune stale").
  // #2830 Q713 A: Documentation › Specs' Draw specs, a row of its own. DRAFT wording (Q685 A).
  specs: 'Specs',
  // #3394 Q3394.7 A: the agent link's color overrides, their own row.
  override: 'Color override',
  // #5329 Q5316.1 A (approved title): the agent's node writes (`set-properties`, later `swap-instances` and `restyle-text`), one row.
  layeredits: 'Layer edits',
};
/** #3326 PR 2 (Q3326.4 A): each row's title, Update file's run among them (the approved renders' words). */
export const ROW_TITLE: Readonly<Record<RowKey, string>> = { ...OP_TITLE, update: 'Update file' };

/**
 * THE LIBRARY PUBLISH DESCRIPTION (#2858, owner decision Q479): after an Update, the text for Figma's Publish library
 * dialog, with a Copy button. No Plugin API call sets a library's publish description, so the designer pastes it.
 * A Figma plugin's iframe may refuse the async clipboard, so the copy falls back to a selected textarea and
 * `execCommand('copy')`, and when that is refused too it selects the text and says so. DRAFT wording.
 */
/** Copy text from a Figma plugin's iframe, which may refuse the async clipboard: then a selected textarea and
 *  `execCommand('copy')`. Whether it was copied. */
export const copyText = async (text: string): Promise<boolean> => {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the iframe refused it: try the textarea */ }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.append(ta);
  ta.select();
  let done = false;
  try { done = document.execCommand('copy'); } catch { done = false; }
  ta.remove();
  return done;
};

export const publishBlock = (text: string): HTMLElement => {
  const box = hook(h('div', 'p3-op-publish'), 'op-publish');
  const head = h('div', 'p3-op-publish-head');
  const copy = hook(h('button', 'p3-btn', 'Copy'), 'op-publish-copy');
  copy.type = 'button';
  head.append(h('b', undefined, 'Publish description'), copy);
  const body = hook(h('pre', 'p3-op-publish-text', text), 'op-publish-text');
  const state = hook(h('p', 'p3-note', "Paste it into Publish library in Figma's Assets panel."), 'op-publish-state');
  state.setAttribute('aria-live', 'polite');
  const select = (): void => {
    const r = document.createRange();
    r.selectNodeContents(body);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(r);
  };
  copy.onclick = async () => {
    const done = await copyText(text);
    if (done) state.textContent = 'Copied.';
    else { select(); state.textContent = 'Selected. Copy it with your keyboard.'; }
  };
  box.append(head, body, state);
  return box;
};

/** One operation, as the drawer reads it. `ref` is the state's own value, so a new verdict that replaces
 *  an equal one is still a change. `verdict` and `summary` are the host's, once it has answered; `phase`
 *  and `progress` say how far it has got while it runs. */
export type OpState = 'idle' | 'running' | 'ok' | 'bad';
export type OpReading = {
  readonly state: OpState;
  readonly ref: unknown;
  readonly verdict: string | null;
  readonly summary: string | null;
  /** The summary's items, one line each (#2177), when the host sent them; otherwise the summary is one line. */
  readonly lines?: readonly string[] | null;
  /** #2858: an Update's library publish description, offered with a Copy button under the result's lines. */
  readonly publish?: string | null;
  /** #3326 (Q3326.1 A): why the result is not clean, as the writer sent it. Drawn first, one disclosure per cause; the
   *  drawer never finds a cause in `lines`. */
  readonly causes?: readonly Cause[] | null;
  readonly phase: string | null;
  readonly progress: { readonly done: number; readonly total: number } | null;
  readonly agent: boolean;
  /** How far a style guide has got, for the closed strip at 380 only (S11.2); its row says it in words. */
  readonly strip?: { readonly done: number; readonly total: number } | null;
  /** How many of the things the run was asked to make failed, when the write reports it as data (the style guide's
   *  tables, S11.2). Above 0, a result is a failure whatever its headline's mark (D-RED A, decision (a)). */
  readonly failed?: number;
};
/**
 * #3326 PR 2 (Q3326.4 A, Q3390.1 A): UPDATE FILE'S RUN IS ONE ROW, ITS STEPS INSIDE IT. `main.ts` lends the latest run it
 * started: each step's name, the operation that runs it, and, once the step ended, its verdict, lines and causes. The
 * drawer files a step's operation under the run, never on that operation's own row; every other writer (an agent's
 * command, Check, the boot Read-back, Clean up, Draw specs, a build from Components) keeps its own row as before.
 * - `state`: `wait` before the step's turn, `running` while it is out, then its kind; `skip` for a step the run never
 *   reached (Q3326.8 A: listed, with a dash and "Not run").
 * - `words`: the step's verdict, as its writer headlined it (the drawer drops the mark).
 * - `ref`: the operation's verdict the step ended on, so the drawer knows that verdict is the run's; `null` when the
 *   step ended with no verdict of the operation's own (a refusal, a check that moved).
 * - `causes`: the step's causes, each with its `step` filled with the step's name (the panel's words, `Cause.step`).
 */
export type UpdateStepState = 'wait' | 'running' | Kind | 'skip';
export type UpdateStepReading = { readonly title: string; readonly op: OpKey; readonly state: UpdateStepState; readonly words: string;
  readonly lines: readonly string[]; readonly causes: readonly Cause[]; readonly publish: string | null; readonly ref: unknown };
/** `n` counts the runs this session, so a new run is a change. `kind` and `verdict` are the run's once `done`: its tone
 *  and words as `stripVerdict` gives them (#3170). `took` is its elapsed time, m:ss, from the panel's own clock: since
 *  #4859 (option C) the status strip draws no result line, and the bar row carries the result with this time. */
export type UpdateReading = { readonly n: number; readonly steps: readonly UpdateStepReading[]; readonly done: boolean; readonly kind: Kind | null; readonly verdict: string | null;
  readonly took?: string | null };
/** A write the main thread declined while another write held the file (#1957). `op`: the one asked for; `held`: the one
 *  holding it, when the host named it (#3760). `n` counts them, so each is a change. */
export type Refusal = { readonly op: OpKey; readonly held?: OpKey; readonly message: string; readonly agent: boolean; readonly n: number };
/** What `main.ts` lends: every operation by key, the result a page asked to show (a page's verdict
 *  pill clicked, or a bad verdict landing), `null` when none is, and the last refusal. Pure; no DOM. */
export type ActivityReading = { readonly ops: Readonly<Record<OpKey, OpReading>>; readonly detail: OpKey | null; readonly refused: Refusal | null;
  /** #3326 PR 2: Update file's latest run, or none yet (the web, or a session that has not run one). */
  readonly update?: UpdateReading | null };
/** A drawer row: an operation's own, or Update file's run (`update`). */
export type RowKey = OpKey | 'update';
export type ActivitySource = () => ActivityReading;

/** Update file's step that is out now, if any. */
export const runningStepOf = (r: ActivityReading): UpdateStepReading | null =>
  (r.update && !r.update.done ? r.update.steps.find((s) => s.state === 'running') ?? null : null);
/** #3326 PR 2: what a row reads as while it runs. Update file's run reads its running step: that step's operation, its
 *  phase and progress while the operation is out, else the step's name (the step is checking or waiting on a read).
 *  #4875: pure and exported, so the agent link's `activity` reads a running row through the function the drawer draws it
 *  with (`runningRows`). */
export const liveReading = (r: ActivityReading, k: RowKey): OpReading => {
  if (k !== 'update') return r.ops[k];
  const st = runningStepOf(r);
  const u = r.update;
  if (!st || !u) return { ...EMPTY, state: u && !u.done ? 'running' : 'idle' };
  const o = r.ops[st.op];
  return o.state === 'running' ? { ...o, agent: false } : { ...EMPTY, state: 'running', phase: st.title };
};
/** A row's phase as the bar row words it while the row runs: its own, or, for Update file's run, its running step's
 *  phase, else the step's name. */
export const phaseReading = (r: ActivityReading, k: RowKey): string | null => {
  if (k !== 'update') return r.ops[k].phase;
  const st = runningStepOf(r);
  return st ? (r.ops[st.op].state === 'running' ? r.ops[st.op].phase ?? st.title : st.title) : null;
};
/** Whether operation `k` runs now as Update file's running step (the panel's own write, never an agent's): the run's row
 *  shows it, so it has no row of its own. */
const ownedRunning = (r: ActivityReading, k: OpKey): boolean => {
  const o = r.ops[k];
  return o.state === 'running' && !o.agent && !!r.update && !r.update.done && r.update.steps.some((s) => s.state === 'running' && s.op === k);
};
/** #4875: Update file's steps as the agent link's `activity` returns them: the reading the drawer draws the run from,
 *  without the `ref` it matches a verdict by. The panel posts them with the run's `activity-note`. */
export const activitySteps = (u: UpdateReading | null | undefined): ActivityStep[] =>
  (u?.steps ?? []).map((st) => ({ title: st.title, op: st.op, state: st.state, words: st.words, lines: [...st.lines], causes: [...st.causes], publish: st.publish }));
/**
 * #4875 (owner decision 2026-12-03 B): every row the drawer shows running now, with its phase (the bar row's words) and
 * progress (the row's bar), and who started it (the row's Agent tag). The panel posts this list to the main thread each
 * time it changes (`activity-running`), and the agent link's `activity` returns it as `running`, so the drawer and an
 * agent read a run in progress from one reading.
 */
export const runningRows = (r: ActivityReading): ActivityRunning[] => {
  const out: ActivityRunning[] = (Object.keys(r.ops) as OpKey[])
    .filter((k) => r.ops[k].state === 'running' && !ownedRunning(r, k))
    .map((k) => ({ op: k, by: r.ops[k].agent ? 'agent' : 'panel', phase: phaseReading(r, k), progress: r.ops[k].progress ? { done: r.ops[k].progress!.done, total: r.ops[k].progress!.total } : null }));
  if (r.update && !r.update.done) {
    const o = liveReading(r, 'update');
    out.push({ op: 'update', by: 'panel', phase: phaseReading(r, 'update'), progress: o.progress ? { done: o.progress.done, total: o.progress.total } : null });
  }
  return out;
};
/** What `main.ts` lends the drawer: the reading, and how to say a requested result has been shown. `again` (#3113,
 *  Q3113.4 A) runs an operation again through the write call Update file, Components or Documentation already makes, with
 *  no new message: `can` says whether it may start now (nothing else in its way), `run` starts it. Absent, no
 *  operation offers to run again. */
export type ActivityLend = { readonly read: ActivitySource; readonly closeDetail: () => void;
  /** #3326: a cause's subject (a def id) in the panel's words, the set's name. Absent, the id is shown. */
  readonly nameOf?: (id: string) => string;
  readonly again?: { readonly can: (k: RowKey) => boolean; readonly run: (k: RowKey) => void };
  /** #3119 (owner decision 2026-11-18 A): "Show the set in Figma" on a Build set result that is not clean. `def` is the set
   *  to offer, or null to offer none: no set named, or the file does not hold it. `can` says whether it may run now
   *  (nothing else running), `show` asks the host. Absent (the web), never offered. */
  readonly showSet?: { readonly def: () => string | null; readonly can: () => boolean; readonly show: (def: string) => void };
  /** #533 (Q110 A): a run the panel started has ended and nothing else runs; `line` is its short line (`noticeLine`). Read
   *  once per run, as the drawer reads one result per run. Absent (the web), nothing is told. */
  readonly ended?: (line: string) => void };

/** Q3113.4 A: a bad result's next step that runs it again, by operation (DRAFT wording). The boot read-back has none:
 *  nothing in the panel asks for it. */
export const AGAIN: Readonly<Partial<Record<RowKey, string>>> = {
  'apply': 'Apply again', components: 'Build again', filesetup: 'Set up again', styleguide: 'Run again', prune: 'Run again', specs: 'Run again',
  // #3326 PR 2 (Q3390.2 A): the run's one next step, which runs Update file again; its steps offer none.
  update: 'Update again',
};
/** Q3113.4 A: every bad result's last next step (DRAFT wording). */
export const COPY_DETAILS = 'Copy details';
/** #3119 (owner decision 2026-11-18 A): a Build set result's next step that shows its set (wording approved
 *  by the owner 2026-11-18, on the PR). Offered only while the file holds the set. */
export const SHOW_SET = 'Show the set in Figma';

/** How a result reads (Q3113.2 A): clean, a warning or a failure. A write's verdict is `ok: false` for a failure and a
 *  warning alike. A bad result is a warning when its headline leads with "⚠" and it reports nothing it was asked to make as
 *  failed; any other bad result is a failure (the owner's D-RED A). */
export type Kind = 'ok' | 'warn' | 'bad';
export const kindOf = (ok: boolean, verdict: string | null, failed?: number): Kind =>
  ok ? 'ok' : (verdict ?? '').startsWith('\u26a0') && !((failed ?? 0) > 0) ? 'warn' : 'bad';
/** A verdict's words without its leading mark (Q3113.2 A): the glyph says what the mark said. */
export const verdictWords = (verdict: string | null): string => (verdict ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
/** Q3113.3 A: the split counts (DRAFT wording). */
export const failedWords = (n: number): string => `${n} failed`;
export const warningWords = (n: number): string => `${n} ${n === 1 ? 'warning' : 'warnings'}`;
const KIND_GLYPH = { ok: 'check', warn: 'warn', bad: 'error' } as const;


/** #4992 S4 (B12): what History holds that the Updates button says until it is seen. `running`: writes out now other than
 *  Update file's run, which the button says itself (an agent's, Draw specs); `unseen`: the worst result that landed while
 *  History was not showing, or null. */
export type HistoryState = { readonly running: number; readonly unseen: Kind | null; readonly linkOn: boolean };
export type Activity = {
  /** History's rows, one node for the session: the agent link's line, the rows and the note. The Updates drawer moves it
   *  into its History tab while that shows. */
  readonly history: HTMLElement;
  /** The status line a write's start and finish are announced on, for the top bar. */
  readonly live: HTMLElement;
  /** What the Updates button carries for History (B12). */
  readonly state: () => HistoryState;
  /** Call `fn` whenever `state` may have moved. */
  readonly watch: (fn: () => void) => void;
  /** The History tab shows (true) or not. While it shows, every result is seen. */
  readonly shown: (on: boolean) => void;
  /** Open row `k`'s body (the receipt's "Show in History"). */
  readonly expand: (k: RowKey) => void;
};

/** The words the Updates button's name adds for History (concept v6's, Q3113.3 A's split). */
export const historyWords = (s: HistoryState): string =>
  [s.linkOn && 'agent link on', s.running && `${s.running} running`, s.unseen === 'bad' ? 'a new failure' : s.unseen === 'warn' ? 'a new warning' : s.unseen && 'new result']
    .filter(Boolean).join(', ');

/** The status line's words when a run finishes (Q194, #2487; DRAFT wording). A clean run is "finished"; a bad one names
 *  its reason, the first line of the host's detail (or its headline, without the leading mark, when it sent none). A
 *  warning reads "finished with a warning", since the run did finish; a failure reads "failed", told apart as the Activity
 *  button counts them (a "⚠" verdict is a warning unless the run reports something it was asked to make failed). */
export const finishLine = (k: RowKey, o: Pick<OpReading, 'state' | 'verdict' | 'summary' | 'lines' | 'failed' | 'causes'>, kind?: Kind): string => {
  if (o.state !== 'bad') return `${ROW_TITLE[k]} finished.`;
  const bare = (o.verdict ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
  // #3326: the first cause's first reason, when the writer named one; else, as before, the first line. A note is never
  // the reason (Q3326.7 A).
  const reason = (o.causes?.find((c) => c.kind !== 'note' && c.reasons.length)?.reasons[0] ?? o.lines?.find((l) => l.trim()) ?? o.summary?.split('\n').find((l) => l.trim()) ?? bare).trim().replace(/[.\s]+$/, '');
  // #3326 PR 2: Update file's run says its kind itself (`UpdateReading.kind`); its verdict carries no mark to read.
  const warning = (kind ?? kindOf(false, o.verdict, o.failed)) === 'warn';
  return `${ROW_TITLE[k]} ${warning ? 'finished with a warning' : 'failed'}${reason ? `: ${reason}` : ''}.`;
};

/** The status line's words when a request is declined (#1957, the owner's sentence, 2026-10-02). #3760: since #3697 R7
 *  one write holds the whole file, so the write asked for and the one holding it can differ. The line names the one
 *  holding it, as the row's own words do (`busyMessage(held)`, whose titles `test-agent-link.ts` keeps equal to
 *  `OP_TITLE`), so a screen-reader user hears what a sighted one reads; the asked one when the host names no holder. */
export const refusedLine = (r: Pick<Refusal, 'op' | 'held'>): string => `${OP_TITLE[r.held ?? r.op]} already running; the second request was declined.`;

/** #533 (Q110 A): a run's short line, for the completion notice shown while the panel is minimized: the status line's
 *  words (`finishLine`) without the reason, which stays in Activity. DRAFT, listed in the PR for the owner. */
export const noticeLine = (k: RowKey, kind: Kind): string =>
  `${ROW_TITLE[k]} ${kind === 'ok' ? 'finished' : kind === 'warn' ? 'finished with a warning' : 'failed'}.`;

/** One result, as the drawer recorded it. `refused` marks a declined request (#1957), which is only ever
 *  history: it is not the operation's result, so a run that ends with no verdict skips it. */
type Result = { readonly ok: boolean; readonly verdict: string; readonly summary: string | null; readonly lines?: readonly string[] | null; readonly publish?: string | null;
  readonly causes?: readonly Cause[] | null; readonly agent: boolean; readonly t: Date; readonly ref: unknown; readonly refused?: true;
  /** #3326 PR 2: Update file's run says its own kind, and holds its steps (`UpdateReading`). */
  readonly kind?: Kind; readonly steps?: readonly UpdateStepReading[];
  /** What the run reported as failed, as data (`OpReading.failed`), so a "⚠" result with a failed item is a failure. */
  readonly failed?: number;
  /** #4859: how long Update file's run took, m:ss, which the bar row draws after its time. */
  readonly took?: string | null;
  /** #5176: who ran it, when known: a kept run's runner, or this session's (`KeptHistory.you`). */
  readonly by?: string | null };
/** A recorded result's kind. A declined request (#1957) is not a failure: the running write goes on. */
const kindOfResult = (r: Result): Kind => (r.refused ? 'ok' : r.kind ?? kindOf(r.ok, r.verdict, r.failed));
/** The state's mark (Q3113.2 A): a glyph in its status ink, or the running ring, which says what the bar's dot said. */
const markOf = (state: Kind | 'run' | 'note' | 'skip'): HTMLElement => {
  const m = h('span', state === 'run' ? 'p3-dot p3-status-dot p3-op-mark' : 'p3-op-mark');
  m.dataset.state = state;
  m.setAttribute('aria-hidden', 'true');
  // #3326 PR 2: a note draws the info mark (Q3326.7 A), a step that never ran a dash (Q3326.8 A).
  if (state !== 'run') m.append(glyph(state === 'note' ? 'info' : state === 'skip' ? 'dash' : KIND_GLYPH[state]));
  return m;
};
/** A result's lines, in the writer's order (#2177): the summary as one line when the host sent none. #3326 (Q3326.1 A):
 *  no line is picked out as the reason by its place any more. The reason is a cause the writer names (`causesEl`). */
const allLines = (r: Pick<Result, 'summary' | 'lines'>): readonly string[] =>
  (r.lines?.length ? r.lines : r.summary ? [r.summary] : []).filter((l) => l.trim());
/** A result's causes: its own, or, for Update file's run, every step's in run order (#3326 PR 2). */
const causesOf = (r: Pick<Result, 'causes' | 'steps'>): readonly Cause[] => (r.steps ? r.steps.flatMap((s) => s.causes) : r.causes ?? []);
/** #3326: the labels before a cause's what-stays and what-to-do (owner-approved wording, Q3326 copy). */
export const CAUSE_COPY = { stays: 'What stays:', todo: 'What to do:', step: (s: string): string => `Step: ${s}` } as const;
/** #3326 PR 2: the section labels and a step's words the approved renders draw (Q3326.4 A, Q3326.8 A, the copy as drafted). */
export const RUN_COPY = { notes: (n: number): string => (n === 1 ? 'Note' : 'Notes'), steps: 'Steps', notRun: 'Not run' } as const;
/** A step's words in sentence case, as the renders draw them ("Applied", "File set up"): the writer's headline, its mark
 *  dropped, its first letter raised. */
const stepWords = (s: UpdateStepReading): string => {
  const w = s.state === 'skip' ? RUN_COPY.notRun : verdictWords(s.words);
  return w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
};
/** One operation's record: what the drawer has seen of it this session. `at` orders the records by what happened last,
 *  finer than `t`'s minute (#3326 PR 2: a run row and an operation's row can share one). */
type Rec = { t: Date | null; at: number; result: Result | null; history: Result[] };

const EMPTY: OpReading = { state: 'idle', ref: null, verdict: null, summary: null, phase: null, progress: null, agent: false };

/** Mount History's rows. `cleanups` takes the subscriptions. `now` is the clock the times are read from. */
export const mountActivity = (opts: { readonly lend: ActivityLend; readonly now?: () => Date }, cleanups: (() => void)[]): Activity => {
  const now = opts.now ?? (() => new Date());
  /** A run's time as drawn (#3471): `runTime`, read against the clock now, so a run from an earlier day shows its date. */
  const when = (t: Date | null): string => (t ? runTime(t, now()) : '');
  const { read, closeDetail } = opts.lend;
  const nameOf = opts.lend.nameOf ?? ((id: string) => id);

  // ── History's rows ─────────────────────────────────────────────────────────────────────────────
  // One node for the session, kept in the document (hidden while the tab is not shown), so the rows' open bodies, their
  // focus and their entrance marks outlive a repaint of the drawer.
  const body = hook(h('div', 'p3-drawer-body p3-upd-history'), 'activity-drawer');
  body.id = 'p3-activity-body';
  const rows = h('div', 'p3-ops');
  // Shown while nothing has run: concept v6's line.
  const note = hook(h('p', 'p3-note p3-drawer-note', 'Each Update file run, and the steps it takes, appear here.'), 'activity-note');
  // The agent link's full status line (#2213, AS1 A): History's first line, above the runs, while the plugin reports one.
  const linkDetail = hook(h('p', 'p3-note p3-drawer-note p3-drawer-linkline'), 'activity-agent-detail');
  const linkDot = h('span', 'p3-dot p3-drawer-link-dot');
  linkDot.setAttribute('aria-hidden', 'true');
  const linkText = h('span', 'p3-drawer-link-line');
  linkDetail.append(glyph('agent'), linkDot, linkText);
  body.append(linkDetail, rows, note);
  // A write's start and finish, once each, politely (owner decision #4 on #1956; Q194, #2487: `finishLine`). One line for
  // every write, because History is what hears an agent's run start. The words are the row's: its title and its phase.
  const live = hook(h('p', 'p3-sr p3-live'), 'activity-status');
  live.setAttribute('role', 'status');

  // ── state ──────────────────────────────────────────────────────────────────────────────────────
  /** #4992 S4: the History tab shows; a result landing while it does is seen. */
  let showing = false;
  /** #4992 S4 (B12): each row's newest result that landed while History was not showing; a newer result on the row
   *  replaces its older one, which is history by then. */
  const unseenBy = new Map<RowKey, Kind>();
  const unseenNow = (): Kind | null => [...unseenBy.values()].reduce<Kind | null>((a, k) => worse(a, k), null);
  const watchers = new Set<() => void>();
  let last = read();
  /** Whether the status line holds a run's words (its start, or a declined request) rather than a finish (Q194). */
  let liveRunning = false;
  /** Every operation seen this session, and Update file's run (#3326 PR 2), in the order it first ran (v6). */
  const recs = new Map<RowKey, Rec>();
  /** The rows whose bodies are expanded. */
  const expanded = new Set<RowKey>();
  /** #3326 PR 2: every verdict an Update file step ended on this session. An operation that holds one shows it under the
   *  run, so it draws no row of its own and is not counted twice. */
  const runRefs = new Set<unknown>();
  /** Whether operation `k`'s state in `r` is Update file's: its running step's (the panel's own write, never an agent's),
   *  or a verdict a step ended on. */
  const owned = (r: ActivityReading, k: OpKey): boolean => {
    const o = r.ops[k];
    if (o.state === 'running') return ownedRunning(r, k);
    return o.state !== 'idle' && (runRefs.has(o.ref) || !!r.update?.steps.some((s) => s.ref !== null && s.ref === o.ref));
  };
  /** The run's step that is out now, if any. */
  const runningStep = runningStepOf;
  /** A row as the ranking reads it: running or not. */
  const runningOf = (k: RowKey): boolean => (k === 'update' ? !!last.update && !last.update.done : last.ops[k].state === 'running');
  /** The rendered rows, keyed, so a repaint keeps the header that holds focus. */
  const rowEls = new Map<RowKey, { root: HTMLElement; head: HTMLButtonElement; mark: HTMLElement; tag: HTMLElement; words: HTMLElement; when: HTMLElement; body: HTMLElement; progress: HTMLElement | null }>();
  /** The earlier result each drawn history entry shows, so an open one is found again by its result (#3113 review). */
  const entryOf = new WeakMap<HTMLDetailsElement, Result>();
  /** #4992 S4: the writes out now that are not Update file's run (that run's own step is counted by its button). */
  const runningNow = (r: ActivityReading): number => (Object.keys(r.ops) as OpKey[]).filter((k) => r.ops[k].state === 'running' && !owned(r, k)).length;
  const worse = (a: Kind | null, b: Kind): Kind => (a === 'bad' || b === 'bad' ? 'bad' : a === 'warn' || b === 'warn' ? 'warn' : 'ok');
  const tell = (): void => { for (const f of watchers) f(); };


  // ── painting ───────────────────────────────────────────────────────────────────────────────────
  /** The running operation's phase line and progress bar (v6 `progressHtml`). */
  const progressEl = (title: string, o: OpReading): HTMLElement => {
    const wrap = hook(h('div', 'p3-op-phase'), 'op-progress');
    const line = h('span');
    line.append(h('b', undefined, o.phase ?? 'Running'));
    if (o.progress && o.progress.total > 1) line.append(` ${o.progress.done} of ${o.progress.total}`);
    wrap.append(line);
    if (o.progress) {
      // A native `progress`, where v6 sized an `<i>` with an inline width: the chrome sets no inline value
      // and its stylesheet reads only its own variables, and the element carries the progressbar role itself.
      const bar = h('progress', 'p3-op-prog') as HTMLProgressElement;
      bar.max = o.progress.total;
      bar.value = o.progress.done;
      bar.setAttribute('aria-label', o.phase ?? title);
      wrap.append(bar);
    }
    return wrap;
  };

  /** Q3113.4 A: a bad result's next steps: run it again (a panel result only: an agent's ran with the agent's input, not
   *  the panel's), then Copy details. Available only while nothing is in the run's way (`again.can`). */
  const nextSteps = (k: RowKey, res: Result): HTMLElement => {
    const box = hook(h('div', 'p3-op-next'), 'op-next');
    const label = AGAIN[k];
    const again = opts.lend.again;
    if (label && again && !res.agent) {
      const b = hook(h('button', 'p3-btn', label), 'op-again');
      b.type = 'button';
      const can = again.can(k);
      if (!can) b.setAttribute('aria-disabled', 'true');
      b.onclick = () => { if (again.can(k)) again.run(k); };
      box.append(b);
    }
    // #3119: a Build set result shows its set, after running it again and before Copy details, and only while the file
    // holds it (`showSet.def`). An agent's build too: showing the set does not depend on whose input built it.
    const showSet = opts.lend.showSet;
    const setDef = k === 'components' ? showSet?.def() ?? null : null;
    if (showSet && setDef !== null) {
      const b = hook(h('button', 'p3-btn', SHOW_SET), 'op-show-set');
      b.type = 'button';
      if (!showSet.can()) b.setAttribute('aria-disabled', 'true');
      b.onclick = () => { if (showSet.can()) showSet.show(setDef); };
      box.append(b);
    }
    const copy = hook(h('button', 'p3-btn p3-btn-ghost', COPY_DETAILS), 'op-copy');
    copy.type = 'button';
    const said = hook(h('span', 'p3-note p3-op-copied'), 'op-copied');
    said.setAttribute('aria-live', 'polite');
    // #3326 PR 2: Update file's run copies each step's words and its lines, in run order.
    const text = [`${ROW_TITLE[k]}: ${res.verdict}`, ...(res.steps ? res.steps.flatMap((st) => [`${st.title}: ${stepWords(st)}`, ...st.lines]) : res.lines?.length ? res.lines : res.summary ? [res.summary] : [])].join('\n');
    copy.onclick = async () => { said.textContent = (await copyText(text)) ? 'Copied.' : 'Not copied. Select the lines and copy them with your keyboard.'; };
    box.append(copy, said);
    return box;
  };

  /**
   * #3326 (Q3326.1 A, Q3326.5 A; #3308 Q3308.1 A): a result's causes, first, one disclosure each, the first open. Closed,
   * a cause reads its mark, the set in emphasis, what happened, then `· <first reason>` clipped to one line; open, every
   * reason one per line, wrapping, then its why, what stays and what to do. Drawn from the writer's `causes` only.
   */
  const causesEl = (res: Result, hookOf: string): HTMLElement | null => {
    // #3326 PR 2: a note is not a cause (Q3326.7 A; `notesEl`), and Update file's run draws every step's causes, in run
    // order (Q3326.4 A).
    const causes = kindOfResult(res) === 'ok' ? [] : causesOf(res).filter((c) => c.kind !== 'note');
    if (!causes.length) return null;
    const ul = hook(h('ul', 'p3-op-causes'), hookOf);
    causes.forEach((c, i) => {
      const d = hook(h('details', 'p3-op-cause'), 'op-cause') as HTMLDetailsElement;
      d.dataset.kind = c.kind;
      if (i === 0) d.open = true;
      const sum = h('summary');
      const subj = hook(h('span', 'p3-op-cause-subj', c.subject === null ? '' : `${nameOf(c.subject)}:`), 'op-cause-subject');
      subj.hidden = c.subject === null;
      sum.append(glyph('chevr'), markOf(c.kind === 'bad' ? 'bad' : 'warn'), subj, hook(h('span', 'p3-op-cause-what', c.what), 'op-cause-what'));
      if (c.reasons.length) sum.append(h('span', 'p3-op-cause-first', `· ${c.reasons[0]}`));
      if (c.step) sum.append(h('span', 'p3-op-cause-step', c.step));
      const body = h('div', 'p3-op-cause-body');
      if (c.step) body.append(h('p', 'p3-op-cause-say p3-op-cause-steptext', CAUSE_COPY.step(c.step)));
      if (c.reasons.length) {
        const rs = hook(h('ul', 'p3-op-cause-reasons'), 'op-cause-reasons');
        for (const r of c.reasons) rs.append(hook(h('li', undefined, r), 'op-cause-reason'));
        body.append(rs);
      }
      if (c.why) body.append(h('p', 'p3-op-cause-say p3-op-cause-why', c.why));
      for (const [label, text] of [[CAUSE_COPY.stays, c.stays], [CAUSE_COPY.todo, c.todo]] as const) {
        if (!text) continue;
        const p = h('p', 'p3-op-cause-say');
        p.append(h('b', undefined, `${label} `), text);
        body.append(p);
      }
      d.append(sum, body);
      const li = h('li');
      li.append(d);
      ul.append(li);
    });
    return ul;
  };

  /**
   * #3326 PR 2 (Q3390.3 A, Q3326.7 A): a result's notes, after its causes, whenever a writer sends one: a section labeled
   * "Note" or "Notes", each note one line, the info mark, its step in emphasis, then what it says. A note counts nothing and
   * keeps the run clean.
   */
  const notesEl = (res: Result, hookOf: string): HTMLElement[] => {
    const notes = causesOf(res).filter((c) => c.kind === 'note');
    if (!notes.length) return [];
    const ul = hook(h('ul', 'p3-op-notes'), hookOf);
    for (const c of notes) {
      const li = hook(h('li', 'p3-op-note'), 'op-note');
      const say = h('span', 'p3-op-note-say');
      const lead = c.step ?? (c.subject === null ? null : nameOf(c.subject));
      if (lead) say.append(hook(h('span', 'p3-op-note-step', `${lead}: `), 'op-note-step'));
      say.append([c.what, ...c.reasons].join(' '));
      li.append(markOf('note'), say);
      ul.append(li);
    }
    return [hook(h('p', 'p3-op-sec', RUN_COPY.notes(notes.length)), 'op-notes-label'), ul];
  };

  /**
   * #3326 PR 2 (Q3326.4 A, Q3326.6 A, Q3326.8 A): Update file's steps, after its causes and notes, in run order. Each step
   * reads its mark, its name in emphasis and its verdict's words; its lines (the writer's mono list) sit behind its own
   * disclosure, closed. A step the run never reached is listed with a dash and "Not run", and a step with no lines draws no
   * disclosure. No step offers a button (Q3390.2 A): the run's "Update again" is the one next step.
   */
  const stepsEl = (res: Result, hookOf: string): HTMLElement[] => {
    if (!res.steps?.length) return [];
    const ul = hook(h('ul', 'p3-op-steps'), hookOf);
    for (const st of res.steps) {
      const li = h('li');
      const words = hook(h('span', 'p3-op-step-words', stepWords(st)), 'op-step-words');
      const name = hook(h('b', 'p3-op-step-name', st.title), 'op-step-name');
      const mark = markOf(st.state === 'wait' || st.state === 'running' ? 'skip' : st.state);
      if (st.lines.length) {
        const d = hook(h('details', 'p3-op-step'), 'op-step') as HTMLDetailsElement;
        d.dataset.state = st.state;
        const sum = h('summary');
        sum.append(glyph('chevr'), mark, name, words);
        const list = hook(h('ul', 'p3-op-summary'), 'op-step-lines');
        for (const line of st.lines) list.append(hook(h('li', 'p3-op-line', line), 'op-step-line'));
        d.append(sum, list);
        li.append(d);
      } else {
        const row = hook(h('div', 'p3-op-step p3-op-step-flat'), 'op-step');
        row.dataset.state = st.state;
        row.append(h('span', 'p3-op-step-gap'), mark, name, words);
        li.append(row);
      }
      ul.append(li);
    }
    return [hook(h('p', 'p3-op-sec', RUN_COPY.steps), 'op-steps-label'), ul];
  };

  /** A result's lines (#2177): one per item, each in the chrome's mono font, a long one wrapping inside the drawer. A
   *  list, so a screen reader reads them in order and says how many. #3326: a bad result's causes come first
   *  (`causesEl`); no line is set apart as the reason by its place. #3326 PR 2: then its notes, then, for Update file's
   *  run, its steps, which hold the lines (Q3326.6 A). */
  const linesOf = (res: Result, hookOf: { list: string; line: string; causes: string; notes: string; steps: string; by: string }): HTMLElement[] => {
    const rest = res.steps ? [] : allLines(res);
    const out: HTMLElement[] = [];
    // #5176: who ran it, first, when known.
    if (res.by) out.push(hook(h('p', 'p3-note p3-op-by', runBy(res.by)), hookOf.by));
    const causes = causesEl(res, hookOf.causes);
    if (causes) out.push(causes);
    out.push(...notesEl(res, hookOf.notes), ...stepsEl(res, hookOf.steps));
    if (rest.length) {
      const list = hook(h('ul', 'p3-op-summary'), hookOf.list);
      for (const line of rest) list.append(hook(h('li', 'p3-op-line', line), hookOf.line));
      out.push(list);
    }
    return out;
  };

  /** What a row reads as while it runs (`liveReading`). */
  const liveOf = (k: RowKey): OpReading => liveReading(last, k);
  const paintRow = (k: RowKey, rec: Rec, o: OpReading): void => {
    let el = rowEls.get(k);
    if (!el) {
      const root = hook(h('div', 'p3-op'), 'activity-op');
      root.dataset.op = k;
      const head = hook(h('button', 'p3-op-head'), 'op-head');
      head.type = 'button';
      head.id = `p3-op-${k}-h`;
      head.setAttribute('aria-controls', `p3-op-${k}-b`);
      const tag = h('span', 'p3-op-agent');
      tag.append(glyph('agent'), 'Agent');
      // Q3113.2 A: the verdict's words, after the mark, where the pill was.
      const words = hook(h('span', 'p3-op-verdict'), 'op-verdict');
      const mark = h('span', 'p3-op-markslot');
      const when = h('span', 'p3-op-when');
      head.append(glyph('chevr'), mark, h('b', undefined, ROW_TITLE[k]), words, tag, when);
      const b = hook(h('div', 'p3-op-body'), 'op-body');
      b.id = `p3-op-${k}-b`;
      head.onclick = () => { if (expanded.has(k)) expanded.delete(k); else { expanded.add(k); armEnter(b.id); } paint(); };
      root.append(head, b);
      el = { root, head, mark, tag, words, when, body: b, progress: null };
      rowEls.set(k, el);
    }
    const running = o.state === 'running';
    const res = rec.result;
    const kind: Kind | 'run' | null = running ? 'run' : res ? kindOfResult(res) : null;
    el.tag.hidden = !(running ? o.agent : res?.agent);
    if (el.mark.firstElementChild?.getAttribute('data-state') !== kind) el.mark.replaceChildren(...(kind ? [markOf(kind)] : []));
    el.words.dataset.state = kind ?? 'idle';
    const words = running ? 'Running' : res ? verdictWords(res.verdict) : '';
    if (el.words.textContent !== words) el.words.textContent = words;
    el.words.hidden = !running && !res;
    el.root.dataset.state = running ? 'running' : res ? (res.ok ? 'ok' : 'bad') : 'idle';
    el.root.dataset.kind = kind ?? 'idle';
    const t = when(rec.t);
    if (el.when.textContent !== t) el.when.textContent = t;
    const isOpen = expanded.has(k);
    el.head.setAttribute('aria-expanded', String(isOpen));
    el.body.hidden = !isOpen;
    enterMark(el.body, el.body.id);
    const parts: Node[] = [];
    el.progress = null;
    if (running) {
      el.progress = progressEl(ROW_TITLE[k], o);
      parts.push(el.progress);
      // True of this plugin: the build lands each set on its own page and shows it (v6's line).
      if (k === 'components') parts.push(h('p', 'p3-note', "Build set switches Figma to the set's page."));
    } else if (res) {
      parts.push(...linesOf(res, { list: 'op-summary', line: 'op-line', causes: 'op-causes', notes: 'op-notes', steps: 'op-steps', by: 'op-by' }));
      if (res.publish) parts.push(publishBlock(res.publish));
      // #2858 inside Update file's run: the update step's publish description, under the steps.
      for (const st of res.steps ?? []) if (st.publish) parts.push(publishBlock(st.publish));
      if (!res.ok) parts.push(nextSteps(k, res));
    }
    if (rec.history.length) {
      const d = hook(h('details', 'p3-op-history'), 'op-history');
      const dSum = h('summary', undefined, `Earlier results (${rec.history.length})`);
      d.append(dSum);
      const ul = enterMark(h('ul'), `p3-op-${k}-history`);
      dSum.addEventListener('click', () => { if (!d.open) { armEnter(`p3-op-${k}-history`); ul.dataset.enter = 'true'; } });
      // Q3113.6 A: each earlier result is one line, its time, its mark and its words (and Agent), that opens its own
      // lines (#2281's mono list). Never in the live region, so nothing here is announced.
      // An open entry stays open across a repaint by the result it shows, not by its place: a new result moves every entry
      // down one, and an entry with no lines draws no `details`.
      const wasOpen = new Set([...el.body.querySelectorAll<HTMLDetailsElement>('details.p3-op-entry')].filter((x) => x.open).map((x) => entryOf.get(x)));
      rec.history.forEach((x) => {
        const entry = hook(h('li', 'p3-op-entry-row'), 'op-history-entry');
        const head = hook(h('span', 'p3-op-entry-head'), 'op-history-head');
        head.append(markOf(kindOfResult(x)), h('span', 'p3-op-when', when(x.t)), h('span', undefined, x.refused ? x.verdict : verdictWords(x.verdict)));
        if (x.agent) { const tag = h('span', 'p3-op-agent'); tag.append(glyph('agent'), 'Agent'); head.append(tag); }
        const lines = x.summary || x.steps?.length || x.by ? linesOf(x, { list: 'op-history-lines', line: 'op-history-line', causes: 'op-history-causes', notes: 'op-history-notes', steps: 'op-history-steps', by: 'op-history-by' }) : [];
        if (lines.length) {
          head.prepend(glyph('chevr'));
          const one = h('details', 'p3-op-entry') as HTMLDetailsElement;
          const sum = h('summary');
          sum.append(head);
          sum.addEventListener('click', () => { if (!one.open) for (const n of lines) n.dataset.enter = 'true'; });
          one.append(sum, ...lines);
          entryOf.set(one, x);
          if (wasOpen.has(x)) one.open = true;
          entry.append(one);
        } else entry.append(head);
        ul.append(entry);
      });
      d.append(ul);
      // A repaint keeps an open history open.
      const was = el.body.querySelector('details.p3-op-history');
      if ((was as HTMLDetailsElement | null)?.open) d.open = true;
      parts.push(d);
    }
    el.body.replaceChildren(...parts);
  };

  /** Q3113.2 A: attention first (failures, then warnings), then what runs, then the rest, each in the order it first ran. */
  const rank = (k: RowKey): number => {
    if (runningOf(k)) return 2;
    const r = recs.get(k)?.result;
    const kind = r ? kindOfResult(r) : 'ok';
    return kind === 'bad' ? 0 : kind === 'warn' ? 1 : 3;
  };

  const paint = (): void => {
    const had = document.activeElement;
    /** The row that holds focus, if one does, so a repaint that rebuilds its body (a next step that started a run) puts
     *  focus back on the row's header rather than on BODY. */
    const focusRow = [...rowEls.values()].find((r) => had instanceof Node && r.root.contains(had)) ?? null;
    for (const [k, rec] of recs) paintRow(k, rec, liveOf(k));
    const keys = [...recs.keys()];
    const order = keys.map((k, i) => [k, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([k]) => rowEls.get(k)!.root);
    if (order.length !== rows.children.length || order.some((n, i) => rows.children[i] !== n)) {
      rows.replaceChildren(...order);
      // A row that moves keeps the focus it held (its header, or a control in it).
      if (had instanceof HTMLElement && had.isConnected && document.activeElement !== had && rows.contains(had)) had.focus({ preventScroll: true });
    }
    // A next step that started its run is gone with the body it sat in: focus goes to its row's header.
    if (focusRow && had instanceof HTMLElement && !had.isConnected && focusRow.root.isConnected) focusRow.head.focus({ preventScroll: true });
    note.hidden = recs.size > 0;
    // The agent link's full line heads History (Q3113.7 A), after the link's glyph and dot.
    if (linkText.textContent !== (agentLinkStatus.full ?? '')) linkText.textContent = agentLinkStatus.full ?? '';
    linkDetail.dataset.error = String(agentLinkStatus.error);
    linkDetail.hidden = !agentLinkStatus.full;
  };


  /** What happened last, in order (`Rec.at`). */
  let stamp = 0;
  const recOf = (k: RowKey): Rec => {
    let r = recs.get(k);
    if (!r) { r = { t: null, at: 0, result: null, history: [] }; recs.set(k, r); }
    return r;
  };
  const resultOf = (o: OpReading, t: Date): Result => ({ ok: o.state === 'ok', verdict: o.verdict ?? '', summary: o.summary, lines: o.lines ?? null, publish: o.publish ?? null, causes: o.causes ?? null, agent: o.agent, t, ref: o.ref, failed: o.failed ?? 0, by: keptHistory?.you || null });
  /** #5176: a landed result, posted to be kept in the file's History. Plain data: a step's `ref` stays here. */
  const keep = (k: RowKey, r: Result): void => {
    if (!keepSink) return;
    try {
      keepSink({ op: k, kind: kindOfResult(r), verdict: r.verdict, at: r.t.toISOString(), took: r.took ?? null, agent: r.agent, summary: r.summary,
        lines: [...(r.lines ?? [])], causes: [...(r.causes ?? [])], steps: (r.steps ?? []).map((st) => ({ title: st.title, op: st.op, state: st.state, words: st.words, lines: [...st.lines], causes: [...st.causes], publish: st.publish })),
        publish: r.publish ?? null, failed: r.failed ?? 0 });
    } catch { /* History keeps it for this session */ }
  };
  /** #5176: a kept run as a result History draws: its runner named, its steps (Update file's) with no verdict to match. */
  const keptResult = (run: KeptRun): Result => ({ ok: run.kind === 'ok', kind: run.kind, verdict: run.verdict, summary: run.summary, lines: run.lines, publish: run.publish,
    causes: run.op === 'update' ? null : run.causes, agent: run.agent, t: new Date(run.at), ref: run, failed: run.failed, took: run.took, by: run.by,
    // A step's operation is never Update file itself; one that reads as it is dropped.
    ...(run.op === 'update' ? { steps: run.steps.flatMap((st): UpdateStepReading[] => (st.op === 'update' ? [] : [{ ...st, op: st.op, ref: null }])) } : {}) });
  /** #5176: the file's kept runs, drawn once, when the main thread hands them over: oldest first, as this session's own
   *  runs would have landed, so each operation's newest kept run is its row's result and the rest its earlier results.
   *  A row this session already drew keeps its own results first, the kept ones after. */
  let seeded = false;
  const seed = (): void => {
    if (seeded || !keptHistory) return;
    seeded = true;
    const drawn = new Set(recs.keys());
    for (const run of keptHistory.runs) {
      const k = run.op as RowKey;
      if (!drawn.has(k) || !ROW_TITLE[k]) continue;
      const rec = recOf(k);
      rec.history = [...rec.history, keptResult(run)].slice(0, HISTORY_MAX);
    }
    for (const run of [...keptHistory.runs].reverse()) {
      const k = run.op as RowKey;
      if (drawn.has(k) || !ROW_TITLE[k]) continue;
      const rec = recOf(k);
      retire(rec);
      rec.result = keptResult(run);
      rec.t = rec.result.t;
      rec.at = ++stamp;
    }
    paint();
  };
  /** The previous result moves to the history, newest first, at most `HISTORY_MAX`. */
  const retire = (rec: Rec): void => {
    if (rec.result) rec.history = [rec.result, ...rec.history].slice(0, HISTORY_MAX);
    rec.result = null;
  };

  /** #533 (Q110 A): the runs the panel started that ended since the last notice. An agent's command answers the agent, so
   *  it is not one. Kept across readings: a run that ends while another still runs (an agent's command beside a panel
   *  write) is told once nothing runs, not lost with the reading it ended in. */
  const pendingEnds: { readonly k: RowKey; readonly kind: Kind }[] = [];
  /** Compare the host's reading with the last one, and act on what moved (F2). */
  const onHost = (): void => {
    const cur = read();
    /** #4992 S4: each row's result that landed in this reading, Update file's run aside (its receipt is the drawer's). */
    const landed = new Map<RowKey, Kind>();
    /** What this reading says on the status line when a run finishes (Q194), in the order the runs are read. */
    const said: string[] = [];
    // #3326 PR 2: the verdicts Update file's steps ended on are the run's, from now on.
    for (const st of cur.update?.steps ?? []) if (st.ref !== null && st.ref !== undefined) runRefs.add(st.ref);
    for (const k of Object.keys(cur.ops) as OpKey[]) {
      const n = cur.ops[k];
      const p = last.ops[k] ?? EMPTY;
      // #3326 PR 2 (Q3326.4 A, Q3390.1 A): a step of Update file's run is drawn under the run (below), not on its
      // operation's own row.
      if (owned(cur, k)) continue;
      if (n.state === 'running') {
        if (p.state !== 'running') {
          // v6 `startOp`: the last result becomes history, and the row opens on the run.
          const rec = recOf(k);
          retire(rec);
          rec.t = now();
      rec.at = ++stamp;
          expanded.add(k);
          live.textContent = `${OP_TITLE[k]}, ${n.phase ?? 'Running'}`;
          liveRunning = true;
        }
        continue;
      }
      if (p.state === 'running') {
        const rec = recOf(k);
        // A run that ended with no verdict of its own (an agent command whose handler threw) leaves the
        // operation where it was: its last result comes back from the history, and nothing is announced.
        const at = rec.history.findIndex((x) => !x.refused);
        const back = at < 0 ? undefined : rec.history[at];
        if (n.state === 'idle' || n.ref === back?.ref) {
          rec.result = back && n.state !== 'idle' ? back : null;
          if (rec.result) rec.history = rec.history.filter((_, i) => i !== at);
          if (!rec.result && !rec.history.length) { recs.delete(k); rowEls.delete(k); expanded.delete(k); }
          continue;
        }
        rec.result = resultOf(n, rec.t ?? now());
        keep(k, rec.result);
        // A clean result collapses its row (#483, owner decision #1 on #1956); a bad one opens it.
        if (n.state === 'bad') expanded.add(k); else expanded.delete(k);
        landed.set(k, n.state === 'bad' ? kindOf(false, n.verdict, n.failed) : 'ok');
        said.push(finishLine(k, n));
        if (!n.agent) pendingEnds.push({ k, kind: n.state === 'bad' ? kindOf(false, n.verdict, n.failed) : 'ok' });
        continue;
      }
      if (n.state === 'idle' || (n.state === p.state && n.ref === p.ref)) continue;
      // A result that arrived without a run the drawer saw: the boot read-back, or a prune preview.
      const rec = recOf(k);
      retire(rec);
      rec.t = now();
      rec.at = ++stamp;
      rec.result = resultOf(n, rec.t ?? now());
      if (n.state === 'bad') expanded.add(k); else expanded.delete(k);
      landed.set(k, n.state === 'bad' ? kindOf(false, n.verdict, n.failed) : 'ok');
    }
    // #3326 PR 2 (Q3326.4 A): Update file's run, one row. It starts when a new run is lent (the last result becomes history,
    // the row opens on the run) and settles when the run is done, as an operation's run does: a clean run collapses its row,
    // a warning or a failure opens it and the drawer.
    const u = cur.update ?? null;
    const pu = last.update ?? null;
    if (u && (u.n !== pu?.n || (u.done && !pu?.done))) {
      const rec = recOf('update');
      if (u.n !== pu?.n) {
        retire(rec);
        rec.t = now();
      rec.at = ++stamp;
        expanded.add('update');
        if (!u.done) {
          live.textContent = `${ROW_TITLE.update}, ${runningStep(cur)?.title ?? 'Running'}`;
          liveRunning = true;
        }
      }
      if (u.done) {
        const kind = u.kind ?? 'ok';
        const causes = u.steps.flatMap((st) => st.causes);
        rec.result = { ok: kind === 'ok', kind, verdict: u.verdict ?? ROW_TITLE.update, summary: null, lines: null, causes: null, steps: u.steps, agent: false, t: rec.t ?? now(), ref: u, took: u.took ?? null, by: keptHistory?.you || null };
        keep('update', rec.result);
        if (kind !== 'ok') expanded.add('update'); else expanded.delete('update');
        const firstBad = u.steps.find((st) => st.state === 'bad' || st.state === 'warn');
        // #4219: the step's own lines first, so a failure is announced with the host's reason, not the step's headline.
        said.push(finishLine('update', { state: kind === 'ok' ? 'ok' : 'bad', verdict: u.verdict, summary: null, lines: firstBad ? [...firstBad.lines, firstBad.words] : null, causes }, kind));
        pendingEnds.push({ k: 'update', kind });
      }
    }
    // A request the main thread declined (#1957, the owner's call): straight into the row's earlier results,
    // "Refused", with the reason as its details. The file is fine and the running write goes on, so it is
    // not a failure: the row keeps showing the run, nothing counts it, and the drawer does not open for it.
    const r = cur.refused;
    // #3326 PR 2: a refusal that ended a step of Update file's run is the run's: that step already carries the host's words.
    const runs = !!r && !r.agent && !!cur.update?.steps.some((st) => st.op === r.op && st.lines.includes(r.message));
    if (r && r.n !== last.refused?.n && !runs) {
      const rec = recOf(r.op);
      const t = now();
      if (!rec.t) { rec.t = t; rec.at = ++stamp; }
      rec.history = [{ ok: true, verdict: 'Refused', summary: r.message, agent: r.agent, t, ref: r, refused: true } as Result, ...rec.history].slice(0, HISTORY_MAX);
      live.textContent = refusedLine(r);
      liveRunning = true;
    }
    // A result a page asked to show (a bad verdict landing) opens its row; History opens nothing by itself (#4992 S4).
    const reveal = cur.detail !== null && cur.detail !== last.detail ? cur.detail : null;
    if (reveal && recs.has(reveal)) expanded.add(reveal);
    const ran = runningNow(last);
    last = cur;
    const stillRunning = runningNow(cur) > 0 || (!!cur.update && !cur.update.done);
    // #533 (Q110 A): one notice once nothing runs, the worst of what ended since the last one (`worstEnd`).
    const worst = stillRunning ? null : worstEnd(pendingEnds);
    if (worst) { pendingEnds.length = 0; opts.lend.ended?.(noticeLine(worst.k, worst.kind)); }
    // Q194 (#2487, amending decision #4 on #1956): a run's finish is announced too, so a reader knows the file is safe
    // to use again: a success briefly, a failure with its reason. The line then stands until the next start, whose
    // words differ from it; a later reading with nothing to say (`closeDetail` brings one at once) leaves it. A run that
    // ended with no verdict says nothing: its start's words are emptied once nothing runs, so the next start is a change
    // even when its words are the same.
    if (said.length) { live.textContent = said.join(' '); liveRunning = false; }
    else if (!stillRunning && liveRunning) { live.textContent = ''; liveRunning = false; }
    // #4992 S4 (B12): a result that lands while History is not showing is unseen until it shows.
    const was = unseenNow();
    if (!showing) for (const [k, kind] of landed) unseenBy.set(k, kind);
    paint();
    if (unseenNow() !== was || runningNow(cur) !== ran) tell();
    // The request is answered: clear it, so the same pill asks again next time. `closeDetail` tells `host`
    // and `host:detail`, so `onHost` runs inside it and finds nothing to act on.
    if (cur.detail !== null) closeDetail();
  };

  /** A chunk boundary of the running build: rewrite its progress in place, not the row (focus, open details). */
  const onProgress = (): void => {
    const cur = read();
    last = { ...last, ops: { ...last.ops, ...Object.fromEntries((Object.keys(cur.ops) as OpKey[]).filter((k) => cur.ops[k].state === 'running' && last.ops[k]?.state === 'running').map((k) => [k, cur.ops[k]])) } };
    for (const [k, el] of rowEls) {
      // #3326 PR 2: Update file's row carries its running step's progress.
      const o = liveOf(k);
      if (o.state !== 'running' || !el.progress || !el.progress.isConnected) continue;
      const next = progressEl(ROW_TITLE[k], o);
      el.progress.replaceWith(next);
      el.progress = next;
    }
  };

  cleanups.push(subscribe('host', onHost), subscribe('host:detail', onHost), subscribe('host:progress', onProgress));
  linkWatchers.add(paint);
  cleanups.push(() => linkWatchers.delete(paint));
  keptWatchers.add(seed);
  cleanups.push(() => keptWatchers.delete(seed));
  // The Updates button's name says "agent link on" (2026-10-05, kept 2026-12-07): it reads `state()` when told.
  linkOnWatchers.add(tell);
  cleanups.push(() => linkOnWatchers.delete(tell));
  paint();
  seed();
  return {
    history: body, live,
    state: () => ({ running: runningNow(last), unseen: unseenNow(), linkOn: agentLinkOn }),
    watch: (fn) => { watchers.add(fn); cleanups.push(() => watchers.delete(fn)); },
    // A row opened by its toggle keeps its enter mark until its next repaint; History shown again draws it as it was, so
    // the mark goes as the tab shows (#3150: a redraw does not replay an expand).
    shown: (on) => { if (on && !showing) for (const n of body.querySelectorAll<HTMLElement>('[data-enter]')) delete n.dataset.enter; showing = on; body.hidden = !on; body.dataset.open = String(on); if (on && unseenBy.size) { unseenBy.clear(); queueMicrotask(tell); } },
    expand: (k) => { if (!recs.has(k) || expanded.has(k)) return; expanded.add(k); paint(); },
  };
};
