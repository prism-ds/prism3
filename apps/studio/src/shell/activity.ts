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
 *
 * ONE ROW PER RUN (#5198 slice 5; the owner's decisions of 2026-12-09 on the Q5 boards). History is read-only: one row
 * per run, newest first, under a day label, every operation's runs in the one list (an agent's keep their Agent tag).
 * A row reads its tile, what ran and what it did, its time, a plain verdict word and a chevron. The chevron slides to
 * that run's receipt, in the list's place: its head is brand · when it ran · engine version ("Prism3 · Dec 8, 4:10 PM ·
 * engine 0.240.0"), then what the run's row held before slice 5 (its runner, causes, notes, steps, lines, publish
 * description and next steps), and, for Update file's run, its rows in the Queue's groups, each with how it went, Held
 * and Can't update among them (the drawer hands them over as the run ends, `attachRows`). Back, or Escape, returns to
 * the list with focus on the row. A row no longer opens by itself: a result landing, a failure or a run starting opens
 * nothing; a page asking to show a result, and the Done receipt's "Show in History", open that run's receipt.
 */
import { subscribe } from '../state/store';
import type { OpKey } from '../state/host-session';
import type { Cause, SetResult } from '../../../plugin/src/messages';
import type { ActivityRunning, ActivityStep } from '../../../plugin/src/activity-log';
import type { KeptRow, KeptRun } from '../../../plugin/src/history-record';
import { ENGINE_VERSION, ROW_TILES, type TileGlyph } from '@prism3/engine';
import { ROW_STATE_WORD, ROW_TONE_WORD, TAB_HISTORY, backToWords, receiptSubWords, versionWords } from '../state/update-file';
import { armEnter, enterMark, glyph, h, hook, isGlyph, marked, nameMark, tileGlyph, unmarked, type Glyph } from './dom';
import { dayLabel, runClock, runStamp } from './run-time';
import { worstEnd } from './run-ended';
import { toastLine } from '../state/messages';
import { endingOf, runStoppedClean, stoppedClean, type Ending } from '../state/run-ending';
import { copyText } from '../ui/copy-text';

/** The agent link's status (#2213; the owner's N1 A and AS1 A, 2026-10-06), as the plugin words it
 *  (`apps/plugin/src/agent-link-ui.ts`). `full` is the link's whole status line (`agentLinkStatusText`), History's first
 *  line while the plugin reports one; `null` draws none. `short` and `error` are the link's one word and whether it is an
 *  error, which the bar row drew until S4. The plugin's Agent toggle reports it with each published state; the studio
 *  never sets it, so on the web there is none. */
export type AgentLinkStatus = { readonly short: string | null; readonly error: boolean; readonly full: string | null };
let agentLinkStatus: AgentLinkStatus = { short: null, error: false, full: null };
const linkWatchers = new Set<() => void>();
export const setAgentLinkStatus = (st: AgentLinkStatus): void => {
  if (st.short === agentLinkStatus.short && st.error === agentLinkStatus.error && st.full === agentLinkStatus.full) return;
  agentLinkStatus = { short: st.short, error: st.error, full: st.full };
  for (const f of linkWatchers) f();
};

/** #5176: the file's kept History (`history-kept`), handed over by the plugin's UI entry once the main thread reads it;
 *  `you` is the name this session's runs are kept under. The studio never sets it, so on the web History keeps nothing. */
export type KeptHistory = { readonly runs: readonly KeptRun[]; readonly you: string };
let keptHistory: KeptHistory | null = null;
const keptWatchers = new Set<() => void>();
/** #5484 (Q-FR4 A): the file's History as it was handed over, for Start's summary; null before it arrives. */
export const fileHistory = (): KeptHistory | null => keptHistory;
export const setKeptHistory = (k: KeptHistory): void => {
  keptHistory = { runs: Array.isArray(k.runs) ? k.runs : [], you: typeof k.you === 'string' ? k.you : '' };
  for (const f of keptWatchers) f();
};
/** #5176: a run History drew a result for, as the main thread keeps it (`history-keep`), before it is stamped with who
 *  ran it. The plugin's UI entry registers the sink; the web registers none. */
export type RunToKeep = Omit<KeptRun, 'by' | 'engine'>;
/** #5484: the runs this window has had the file keep, and who hears of one: Start's "last updated". */
const keptHere: { at: string; by: string; kind: KeptRun['kind'] }[] = [];
let keptHereHeard: (() => void) | null = null;
export const runsKeptHere = (): readonly { readonly at: string; readonly by: string; readonly kind: KeptRun['kind'] }[] => keptHere;
export const onRunsKeptHere = (fn: () => void): void => { keptHereHeard = fn; };
let keepSink: ((run: RunToKeep) => void) | null = null;
export const onRunKept = (fn: ((run: RunToKeep) => void) | null): void => { keepSink = fn; };
/** #5176: who ran a kept run, under its row's lines. */
export const runBy = (name: string): string => `Run by ${name}`;

/** #5198 slice 5: the newest finished runs History lists, every operation's together; a run going now is listed too. The
 *  number the file keeps (`HISTORY_KEEP` in `apps/plugin/src/history-record.ts`, #5176), written here rather than
 *  imported: a value import would put the plugin's record code into the website's bundle, outside the site's deploy
 *  triggers (`vercel-ignore.sh`). */
const RUNS_SHOWN = 20;
/** Earlier results kept per operation (concept v6). #5198 slice 5: each is a row of its own now, so an operation keeps
 *  as many as History lists. */
const HISTORY_MAX = RUNS_SHOWN - 1;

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
  // #5563 R2 A: the rail area's name.
  remap: 'Remap',
};
/** #3326 PR 2 (Q3326.4 A): each row's title, Update file's run among them (the approved renders' words). */
export const ROW_TITLE: Readonly<Record<RowKey, string>> = { ...OP_TITLE, update: 'Update file' };

/**
 * THE LIBRARY PUBLISH DESCRIPTION (#2858, owner decision Q479): after an Update, the text for Figma's Publish library
 * dialog, with a Copy button. No Plugin API call sets a library's publish description, so the designer pastes it.
 * A Figma plugin's iframe may refuse the async clipboard, so the copy falls back to a selected textarea and
 * `execCommand('copy')`, and when that is refused too it selects the text and says so. DRAFT wording.
 */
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
  /** #5866: the result only read the file (a Clean up check), or the page on screen shows it (Remap's, #5563; a sheet's dialog, #7131), so no toast says it. */
  readonly quiet?: true;
  /** #6615, #6761: what the verdict says of itself beside its headline, for `endingOf` (`state/run-ending.ts`). */
  readonly asked?: true;
  readonly declined?: true;
  readonly cut?: true;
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
  readonly lines: readonly string[]; readonly causes: readonly Cause[]; readonly publish: string | null; readonly ref: unknown;
  /** #6761: the step asked the person something and wrote nothing. */ readonly asked?: true };
/** `n` counts the runs this session, so a new run is a change. `kind` and `verdict` are the run's once `done`: its tone
 *  and words as `stripVerdict` gives them (#3170). `took` is its elapsed time, m:ss, from the panel's own clock: since
 *  #4859 (option C) the status strip draws no result line, and the bar row carries the result with this time. */
export type UpdateReading = { readonly n: number; readonly steps: readonly UpdateStepReading[]; readonly done: boolean; readonly kind: Kind | null; readonly verdict: string | null;
  readonly took?: string | null;
  /** #5866 (Q5866.10 A): a toast's words for it, or null when the button keeps its state; `stopped`: the person stopped it;
   *  `look`: it left something to look at. */
  readonly say?: string | null; readonly stopped?: boolean; readonly look?: boolean;
  /** #6761: the run stopped to ask the person something. */
  readonly asked?: true;
  /** #6419: how each set the update reached went, the edits kept over them, and the run's first saved version. */
  readonly results?: readonly SetResult[] | null; readonly edits?: number; readonly version?: string | null; /** #6883: the pages whose canvas color it set. */ readonly canvas?: number };
/** A write the main thread declined while another write held the file (#1957). `op`: the one asked for; `held`: the one
 *  holding it, when the host named it (#3760). `n` counts them, so each is a change. */
export type Refusal = { readonly op: OpKey; readonly held?: OpKey; /** #6013: a newer Prism3 wrote the file. */ readonly newer?: true; readonly message: string; readonly agent: boolean; readonly n: number };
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
  readonly ended?: (line: string, failed: boolean) => void;
  /** #5198 slice 5: the brand the panel writes for, as the brand switcher names it, read as a result lands, for its
   *  receipt's head. Absent, the head names no brand. */
  readonly brand?: () => string | null;
  /** #5198 slice 5: a component's drawn glyph (its def's `tileGlyph`, as the catalog carries it), for a receipt row's
   *  tile. Absent, or for an id the catalog lacks, the row draws the stand-in. */
  readonly compGlyph?: (id: string) => TileGlyph | null };

/** #5198 slice 5: History's words. The verdict words a row ends on are the Queue's own (`UPDATE_COPY`: Done, Running,
 *  With problems, Failed) and the refusal's (#1957). `held` is the receipt's word for a row the run held
 *  (the owner, 2026-12-15, Q5198.22–.24 A, accepted as built). */
export const HISTORY_COPY = {
  // `refused`: a refusal's row word (the owner, 2026-12-15, Q5198.22–.24 A).
  word: { ok: ROW_STATE_WORD.done, warn: ROW_TONE_WORD.warn, bad: ROW_TONE_WORD.bad, run: ROW_STATE_WORD.running, refused: 'Refused' },
  held: 'Held',
  back: backToWords(TAB_HISTORY),
  /** The receipt's head: brand · when it ran · engine version (owner, 2026-12-09), each part only when known. */
  head: (brand: string | null, when: string, engine: string | null): string => [brand, when, engine && `engine ${engine}`].filter(Boolean).join(' · '),
} as const;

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
  KIND_OF_ENDING[endingOf({ ok, headline: verdict, failed, warn: (verdict ?? '').startsWith('\u26a0') })];
/** #6615: the mark each ending draws (`endingOf`). Only a failure is `bad`. */
const KIND_OF_ENDING: Readonly<Record<Ending, Kind>> = { done: 'ok', warned: 'warn', stopped: 'warn', asked: 'warn', refused: 'ok', failed: 'bad' };
/** #6615: the mark of an operation's settled reading, by how it ended. */
export const readingKind = (o: OpReading): Kind => KIND_OF_ENDING[endOf(o)];
/** #6615: what History's result says of an operation's reading beyond its verdict, by how it ended. An agent's refused
 *  command is "Refused", as a declined request is (#1957). A question is no failure (#6761). And a run of sets a Stop cut
 *  short has no mark in its headline to say it isn't one (#6724). */
export const endedAs = (o: OpReading): { ok?: true; kind?: Kind; verdict?: string; causes?: null; refused?: true } => {
  const how = endOf(o);
  return how === 'refused' ? { ok: true, verdict: ENDING_COPY.refused, causes: null, refused: true }
    : how === 'asked' ? { kind: 'warn', verdict: ENDING_COPY.asked, causes: null }
      : how === 'stopped' ? { kind: 'warn' } : {};
};
/** #6615: how an operation's settled reading ended. */
const endOf = (o: OpReading): Ending => endingOf({ ok: o.state === 'ok', headline: o.verdict, failed: o.failed, warn: (o.verdict ?? '').startsWith('\u26a0'), asked: o.asked, declined: o.declined, agent: o.agent, cut: o.cut });
/** A verdict's words without its leading mark (Q3113.2 A): the glyph says what the mark said. */
export const verdictWords = (verdict: string | null): string => (verdict ?? '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
/** Q3113.3 A: the split counts (DRAFT wording). */
export const failedWords = (n: number): string => `${n} failed`;
export const warningWords = (n: number): string => `${n} ${n === 1 ? 'warning' : 'warnings'}`;
const KIND_GLYPH = { ok: 'check', warn: 'warn', bad: 'error' } as const;
/** #7203 (owner, 2027-01-01): a run a person stopped, with nothing else wrong, wears a plain gray stop mark, not a warning. */
const STOP_GLYPH = 'stop' as const;


/** #4992 S4 (B12): what History holds until it is seen. `running`: writes out now other than Update file's run, which the
 *  button's name says itself (an agent's, Draw specs); `unseen`: the worst result that landed while History was not showing,
 *  or null, for its tab's mark; `look`: the worst of them a card says (#5866, Q5866.10 A): a failure, or a run with
 *  problems. A clean one and a stopped one are a toast's, or, an agent's, Figma's own. */
export type HistoryState = { readonly running: number; readonly unseen: Kind | null; readonly look: UnseenWrite | null };
/** `at`: a new number for each result, so the same write failing again is a new one. */
export type UnseenWrite = { readonly k: RowKey; readonly kind: Kind; readonly agent: boolean; readonly at: number };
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
  /** #5866: `fn` hears each clean or stopped end of a run the panel started, with the words its toast says. */
  readonly onEnd: (fn: (k: RowKey, words: string) => void) => void;
  /** Open row `k`'s body (the receipt's "Show in History"). #5198 slice 5: the receipt of `k`'s newest run. */
  readonly expand: (k: RowKey) => void;
  /** #5198 slice 5: a run's receipt shows in the list's place. */
  readonly receiptOpen: () => boolean;
  /** #5198 slice 5: back from a receipt to the list, focus on its row (the back control, and Escape in the drawer). */
  readonly back: () => void;
  /** #5198 slice 5: Update file's run `n` ended with these receipt rows, the Queue's groups as its rows stood (the drawer
   *  hands them over as the run ends), so its receipt draws them and the file keeps them. */
  readonly attachRows: (n: number, rows: readonly KeptRow[]) => void;
};

/** The words the Updates button's name adds for History (concept v6's, Q3113.3 A's split). "agent link on" is not one of
 *  them: it is the Agent toggle's (the owner, 2026-12-07; #5149, `apps/plugin/src/agent-link-ui.ts`). */
export const historyWords = (s: HistoryState): string =>
  [s.running && `${s.running} running`, s.unseen === 'bad' ? 'a new failure' : s.unseen === 'warn' ? 'a new warning' : s.unseen && 'new result']
    .filter(Boolean).join(', ');

/** What a bad result names as its reason, on the status line and on its History row (#5867). */
export const reasonOf = (o: Pick<OpReading, 'verdict' | 'summary' | 'lines' | 'causes'>): string =>
  // #3326: the first cause's first reason, when the writer named one; else, as before, the first line. A note is never
  // the reason (Q3326.7 A).
  unmarked(o.causes?.find((c) => c.kind !== 'note' && c.reasons.length)?.reasons[0] ?? o.lines?.find((l) => l.trim()) ?? o.summary?.split('\n').find((l) => l.trim())
    ?? verdictWords(o.verdict)).replace(/[.\s]+$/, '');
/** The status line's words when a run finishes (Q194, #2487; DRAFT wording). A clean run is "finished"; a bad one names
 *  its reason, the first line of the host's detail (or its headline, without the leading mark, when it sent none). A
 *  warning reads "finished with a warning", since the run did finish; a failure reads "failed", told apart as the Activity
 *  button counts them (a "⚠" verdict is a warning unless the run reports something it was asked to make failed). */
export const finishLine = (k: RowKey, o: Pick<OpReading, 'state' | 'verdict' | 'summary' | 'lines' | 'failed' | 'causes'>, kind?: Kind): string => {
  if (o.state !== 'bad') return `${ROW_TITLE[k]} finished.`;
  const said = reasonOf(o);
  // #3326 PR 2: Update file's run says its kind itself (`UpdateReading.kind`); its verdict carries no mark to read.
  const warning = (kind ?? kindOf(false, o.verdict, o.failed)) === 'warn';
  return `${ROW_TITLE[k]} ${warning ? 'finished with a warning' : 'failed'}${said ? `: ${said}` : ''}.`;
};

/** The status line's words when a request is declined (#1957, the owner's sentence, 2026-10-02). #3760: since #3697 R7
 *  one write holds the whole file, so the write asked for and the one holding it can differ. The line names the one
 *  holding it, as the row's own words do (`busyMessage(held)`, whose titles `test-agent-link.ts` keeps equal to
 *  `OP_TITLE`), so a screen-reader user hears what a sighted one reads; the asked one when the host names no holder. */
export const refusedLine = (r: Pick<Refusal, 'op' | 'held'> & Partial<Pick<Refusal, 'newer' | 'message'>>): string => r.newer && r.message ? r.message : `${OP_TITLE[r.held ?? r.op]} already running; the second request was declined.`;

/** #533 (Q110 A): a run's short line, for the completion notice shown while the panel is minimized: the status line's
 *  words (`finishLine`) without the reason, which stays in Activity. DRAFT, listed in the PR for the owner. */
export const noticeLine = (k: RowKey, kind: Kind): string =>
  (kind === 'ok' ? toastLine('write-finished', ROW_TITLE[k]) : `${ROW_TITLE[k]} ${kind === 'warn' ? 'finished with a warning' : 'failed'}.`);

/** Whether a verdict says the run was stopped as asked: the writers head it "⚠ stopped …", and Remap, whose stopped run is a
 *  result like any other, "Stopped · …" (#5563). */
const isStop = (o: Pick<OpReading, 'state' | 'verdict'>): boolean => (o.state === 'bad' && /^⚠\s*stopped\b/iu.test(o.verdict ?? '')) || (o.state === 'ok' && (o.verdict ?? '').startsWith('Stopped · '));

/** One result, as the drawer recorded it. `refused` marks a declined request (#1957), which is only ever
 *  history: it is not the operation's result, so a run that ends with no verdict skips it. */
type Result = { readonly ok: boolean; readonly verdict: string; readonly summary: string | null; readonly lines?: readonly string[] | null; readonly publish?: string | null;
  readonly causes?: readonly Cause[] | null; readonly agent: boolean; readonly t: Date; readonly ref: unknown; readonly refused?: true;
  /** #3326 PR 2: Update file's run says its own kind, and holds its steps (`UpdateReading`). */
  readonly kind?: Kind; readonly steps?: readonly UpdateStepReading[];
  /** #7203: a person stopped it and nothing else went wrong. */
  readonly halted?: true;
  /** What the run reported as failed, as data (`OpReading.failed`), so a "⚠" result with a failed item is a failure. */
  readonly failed?: number;
  /** #4859: how long Update file's run took, m:ss, which the bar row draws after its time. */
  readonly took?: string | null;
  /** #5176: who ran it, when known: a kept run's runner, or this session's (`KeptHistory.you`). */
  readonly by?: string | null;
  /** #5198 slice 5: the receipt's head: the brand it wrote for and the engine that ran it, when known. */
  readonly brand?: string | null; readonly engine?: string | null;
  /** #5198 slice 5: Update file's receipt rows, once the drawer hands them over (`attachRows`), or as the file kept them. */
  rows?: readonly KeptRow[];
  /** #6419: Update file's edits kept, and the first version it saved. */
  readonly edits?: number; readonly version?: string | null; /** #6883 */ readonly canvas?: number };
/** A recorded result's kind. A declined request (#1957) is not a failure: the running write goes on. */
const kindOfResult = (r: Result): Kind => (r.refused ? 'ok' : r.kind ?? kindOf(r.ok, r.verdict, r.failed));
/** The state's mark (Q3113.2 A): a glyph in its status ink, or the running ring, the run's own (#5867).
 *  `words` (#5827): the words beside it, for a mark that heads lines whose own marks are dropped; it is named when they
 *  don't say the state. */
const markOf = (state: Kind | 'run' | 'note' | 'skip' | 'stopped', words?: string): HTMLElement => {
  const m = h('span', state === 'run' ? 'p3-spin p3-op-mark' : 'p3-op-mark');
  m.dataset.state = state;
  m.setAttribute('aria-hidden', 'true');
  // #3326 PR 2: a note draws the info mark (Q3326.7 A), a step that never ran a dash (Q3326.8 A).
  if (state !== 'run') m.append(glyph(state === 'note' ? 'info' : state === 'skip' ? 'dash' : state === 'stopped' ? STOP_GLYPH : KIND_GLYPH[state]));
  if (words !== undefined && (state === 'warn' || state === 'bad')) nameMark(m, state, words);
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
export const ENDING_COPY = {
  /** #1957's word for a declined request, which an agent's refused command reads as too (#6615). */
  refused: 'Refused',
  /** #7203 (owner, 2027-01-01): History's word for a run a person stopped, with nothing else wrong. */
  stopped: 'Stopped',
  /** #6761, DRAFT: History's record of a run that stopped to ask. */
  asked: 'Stopped to ask you',
  /** DRAFT: what is said aloud of each. */
  askedSaid: (what: string): string => `${what} is waiting for your answer.`,
  refusedSaid: (what: string): string => `${what} was refused.`,
} as const;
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
/** #5198 slice 5: one row of History: a run, finished (`res`), or going now (`res` null), its operation and its time. */
type Entry = { readonly key: string; readonly k: RowKey; readonly res: Result | null; readonly t: Date };
/** #5198 slice 5: a drawn row: its head (the row the list shows) and its body (the run's receipt, shown in the list's
 *  place while it is open). */
type RunEl = { readonly root: HTMLElement; readonly head: HTMLButtonElement; readonly mark: HTMLElement; readonly line: HTMLElement; readonly tag: HTMLElement;
  readonly seps: readonly [HTMLElement, HTMLElement]; readonly when: HTMLElement; readonly word: HTMLElement; readonly body: HTMLElement; progress: HTMLElement | null };
/** #5198 slice 5: how long Update file's ended run waits for its receipt rows before it is kept without them. */
const ROWS_WAIT_MS = 2000;
/** #5198 slice 5: a receipt row's mark, by how it went. A held row and one never reached draw the dash; a set the run
 *  could not update, the Queue's warning (#5867), its tile the lock (#3712 Q-UD2). */
const ROW_MARK: Readonly<Record<KeptRow['tone'], Glyph>> = { ok: 'check', warn: 'warn', bad: 'error', skip: 'dash', held: 'dash', blocked: 'warn' };

const EMPTY: OpReading = { state: 'idle', ref: null, verdict: null, summary: null, phase: null, progress: null, agent: false };

/** Mount History's rows. `cleanups` takes the subscriptions. `now` is the clock the times are read from. */
export const mountActivity = (opts: { readonly lend: ActivityLend; readonly now?: () => Date }, cleanups: (() => void)[]): Activity => {
  const now = opts.now ?? (() => new Date());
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
  const unseenBy = new Map<RowKey, UnseenWrite & { /** #5866: stopped as asked. */ readonly stop: boolean }>();
  let landings = 0;
  const unseenNow = (): Kind | null => [...unseenBy.values()].reduce<Kind | null>((a, x) => worse(a, x.kind), null);
  /** The worst, and of two alike the newest. */
  const lookNow = (): UnseenWrite | null => [...unseenBy.values()].filter((x) => x.kind !== 'ok' && !x.stop).reduce<UnseenWrite | null>((a, x) => (!a || (x.kind === a.kind ? x.at > a.at : worse(a.kind, x.kind) === x.kind) ? x : a), null);
  const watchers = new Set<() => void>();
  let last = read();
  /** Whether the status line holds a run's words (its start, or a declined request) rather than a finish (Q194). */
  let liveRunning = false;
  /** Every operation seen this session, and Update file's run (#3326 PR 2), in the order it first ran (v6). */
  const recs = new Map<RowKey, Rec>();
  /** #5198 slice 5: the run whose receipt shows in the list's place (its row's key, `Entry.key`), or null for the list. */
  let openKey: string | null = null;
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
  /** #5198 slice 5: the rendered rows, one per run, keyed by `Entry.key`, so a repaint keeps the row that holds focus. */
  const rowEls = new Map<string, RunEl>();
  /** #5198 slice 5: the day groups, by label, kept across repaints. */
  const dayEls = new Map<string, { readonly root: HTMLElement; readonly list: HTMLElement }>();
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
      const kind = c.kind === 'bad' ? 'bad' : 'warn';
      const say = (el: HTMLElement, text: string): HTMLElement => { el.append(...marked(text, kind)); return el; };   // #5827: its mark is the summary's
      if (i === 0) d.open = true;
      const sum = h('summary');
      const subj = hook(h('span', 'p3-op-cause-subj', c.subject === null ? '' : `${nameOf(c.subject)}:`), 'op-cause-subject');
      subj.hidden = c.subject === null;
      // #7203: in a clean stop every cause is the stop's own.
      sum.append(glyph('chevr'), markOf(res.halted ? 'stopped' : kind, c.what), subj, hook(say(h('span', 'p3-op-cause-what'), c.what), 'op-cause-what'));
      const first = c.reasons[0];
      if (first !== undefined) sum.append(say(h('span', 'p3-op-cause-first', '· '), first));
      if (c.step) sum.append(h('span', 'p3-op-cause-step', c.step));
      const body = h('div', 'p3-op-cause-body');
      if (c.step) body.append(h('p', 'p3-op-cause-say p3-op-cause-steptext', CAUSE_COPY.step(c.step)));
      if (c.reasons.length) {
        const rs = hook(h('ul', 'p3-op-cause-reasons'), 'op-cause-reasons');
        for (const r of c.reasons) rs.append(hook(say(h('li'), r), 'op-cause-reason'));
        body.append(rs);
      }
      if (c.why) body.append(say(h('p', 'p3-op-cause-say p3-op-cause-why'), c.why));
      for (const [label, text] of [[CAUSE_COPY.stays, c.stays], [CAUSE_COPY.todo, c.todo]] as const) {
        if (!text) continue;
        const p = h('p', 'p3-op-cause-say');
        p.append(h('b', undefined, `${label} `));
        say(p, text);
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
      say.append(...marked([c.what, ...c.reasons].join(' ')));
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
      const state = st.state === 'wait' || st.state === 'running' ? 'skip' : st.state;
      const mark = markOf(res.halted && state === 'warn' ? 'stopped' : state, stepWords(st));
      if (st.lines.length) {
        const d = hook(h('details', 'p3-op-step'), 'op-step') as HTMLDetailsElement;
        d.dataset.state = st.state;
        const sum = h('summary');
        sum.append(glyph('chevr'), mark, name, words);
        const list = hook(h('ul', 'p3-op-summary'), 'op-step-lines');
        for (const line of st.lines) {
          const item = hook(h('li', 'p3-op-line'), 'op-step-line');
          item.append(...marked(line, state === 'skip' ? undefined : state));
          list.append(item);
        }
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
  const linesOf = (res: Result, hookOf: { list: string; line: string; causes: string; notes: string; steps: string }): HTMLElement[] => {
    const rest = res.steps ? [] : allLines(res);
    const out: HTMLElement[] = [];
    const causes = causesEl(res, hookOf.causes);
    if (causes) out.push(causes);
    out.push(...notesEl(res, hookOf.notes), ...stepsEl(res, hookOf.steps));
    if (rest.length) {
      const list = hook(h('ul', 'p3-op-summary'), hookOf.list);
      for (const line of rest) {
        const item = hook(h('li', 'p3-op-line'), hookOf.line);
        item.append(...marked(line));
        list.append(item);
      }
      out.push(list);
    }
    return out;
  };

  /** What a row reads as while it runs (`liveReading`). */
  const liveOf = (k: RowKey): OpReading => liveReading(last, k);
  /** #5198 slice 5: a finished run's key, kept with its result, so its row and its open receipt are found again. */
  const seqOf = new WeakMap<Result, number>();
  let seqN = 0;
  const keyOf = (x: Result): string => {
    let n = seqOf.get(x);
    if (n === undefined) { n = ++seqN; seqOf.set(x, n); }
    return `run-${n}`;
  };
  /** #5198 slice 5: whether row `k` has a run going now. A step Update file's run owns is that run's, never its own row. */
  const goingOf = (k: RowKey): boolean => (k === 'update' ? !!last.update && !last.update.done : last.ops[k].state === 'running' && !ownedRunning(last, k));
  /** #5198 slice 5 (owner, 2026-12-09): every run History lists, newest first, every operation's together: each run going
   *  now, each result and its earlier results, the newest `RUNS_SHOWN` finished ones. */
  const entries = (): Entry[] => {
    const out: Entry[] = [];
    for (const [k, rec] of recs) {
      if (goingOf(k)) out.push({ key: `live-${k}`, k, res: null, t: rec.t ?? now() });
      if (rec.result) out.push({ key: keyOf(rec.result), k, res: rec.result, t: rec.result.t });
      for (const x of rec.history) out.push({ key: keyOf(x), k, res: x, t: x.t });
    }
    // Newest first; a run going now before a result of the same moment.
    out.sort((a, b) => b.t.getTime() - a.t.getTime() || (a.res ? 1 : 0) - (b.res ? 1 : 0));
    let finished = 0;
    return out.filter((e) => !e.res || ++finished <= RUNS_SHOWN);
  };
  /** A row's verdict word: the Queue's (Done, With problems, Failed, Running), or Refused for a declined request. */
  const wordOf = (e: Entry): string => (!e.res ? HISTORY_COPY.word.run : e.res.refused ? HISTORY_COPY.word.refused : e.res.halted ? ENDING_COPY.stopped : HISTORY_COPY.word[kindOfResult(e.res)]);
  /** What a row's second line says after its time and who ran it (#5867): how long Update file took, a failure's or a
   *  refusal's reason, or the verdict's words (the host's headline, its mark dropped); while it runs, its phase and how far
   *  it has got. */
  const lineOf = (e: Entry): string => {
    const x = e.res;
    if (x) return x.refused ? x.summary ?? '' : kindOfResult(x) === 'bad' ? reasonOf({ ...x, causes: causesOf(x) }) : x.took ? `took\u00a0${x.took}` : verdictWords(x.verdict);
    const o = liveOf(e.k);
    return `${phaseReading(last, e.k) ?? HISTORY_COPY.word.run}${o.progress && o.progress.total > 1 ? ` ${o.progress.done} of ${o.progress.total}` : ''}`;
  };
  /** #5198 slice 5: a tile, as the Queue draws one (`tileOf` in `update-file.ts`): a row's own drawing, a component's, or
   *  a chrome glyph standing in. A kept row names its tile by strings the file holds, so only a name drawn here is drawn. */
  const tileEl = (t: KeptRow['tile']): HTMLElement => {
    const tile = h('span', 'p3-upd-tile');
    tile.setAttribute('aria-hidden', 'true');
    const comp = 'comp' in t ? opts.lend.compGlyph?.(t.comp) ?? null : null;
    tile.append('row' in t && Object.prototype.hasOwnProperty.call(ROW_TILES, t.row) ? tileGlyph(ROW_TILES[t.row as keyof typeof ROW_TILES], t.row)
      : comp && 'comp' in t ? tileGlyph(comp, t.comp) : glyph('stand' in t && isGlyph(t.stand) ? t.stand : 'diamonds'));
    return tile;
  };
  /** #5198 slice 5: Update file's receipt rows, in the Queue's groups, each with its mark, tile, name and how it went. */
  const receiptRowsEl = (rows: readonly KeptRow[]): HTMLElement[] => [...new Set(rows.map((r) => r.group))].map((title) => {
    const grp = hook(h('div', 'p3-upd-qgroup'), 'history-receipt-group');
    const head = h('div', 'p3-upd-grouphead');
    head.append(hook(h('h3', 'p3-card-title p3-upd-subtitle', title), 'update-group-title'));
    const list = h('div', 'p3-upd-qlist');
    for (const r of rows.filter((x) => x.group === title)) {
      const el = hook(h('div', 'p3-upd-qrow p3-upd-pick p3-upd-runpick'), 'history-receipt-row');
      el.dataset.tone = r.tone;
      el.dataset.state = r.tone === 'ok' || r.tone === 'warn' || r.tone === 'bad' ? 'done' : 'skip';
      if (r.tone === 'held') el.dataset.held = 'true';
      const lead = h('span', 'p3-upd-boxgap p3-upd-lead-mark');
      lead.setAttribute('aria-hidden', 'true');
      lead.append(glyph(ROW_MARK[r.tone]));
      const text = h('div', 'p3-upd-qtext');
      text.append(h('span', 'p3-upd-setname', r.name));
      if (r.note) text.append(h('span', 'p3-sub p3-upd-setline', r.note));
      el.append(lead, tileEl(r.tile), text, hook(h('span', 'p3-upd-word', r.word), 'history-receipt-word'));
      list.append(el);
    }
    grp.append(head, list);
    return grp;
  });
  /** #5198 slice 5 (owner, 2026-12-09): a run's receipt, in the list's place: back to History, the run's name and its
   *  verdict word, its head (brand · when it ran · engine version), then what its row held. */
  const receiptParts = (e: Entry, word: string): Node[] => {
    const head = hook(h('div', 'p3-upd-slidehead'), 'history-receipt-top');
    const back = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-upd-slideback'), 'history-back');
    back.type = 'button';
    back.dataset.key = 'history-back';
    back.setAttribute('aria-label', HISTORY_COPY.back);
    back.append(glyph('chevl'));
    back.onclick = () => backToList();
    head.append(back, hook(h('h3', 'p3-upd-slidetitle', ROW_TITLE[e.k]), 'history-receipt-title'), hook(h('span', 'p3-upd-slidesum', word), 'history-receipt-word-top'));
    const res = e.res;
    // A run going now heads with this session's brand and engine; a finished one with its own, when it was kept with them.
    const brand = res ? res.brand ?? null : opts.lend.brand?.() ?? null;
    const engine = res ? res.engine ?? null : ENGINE_VERSION;
    const when = hook(h('p', 'p3-sub', HISTORY_COPY.head(brand, runStamp(e.t, now()), engine)), 'history-receipt-head');
    // #5867: the receipt reads as the Queue's Done receipt does: a card with the run's verdict, its mark and its facts, each
    // group a card, then a card for what the run said.
    const top = hook(h('section', 'p3-upd-runcard p3-upd-receipt'), 'history-receipt-card');
    const parts: Node[] = [head, top];
    if (!res) {
      const o = liveOf(e.k);
      const el = rowEls.get(e.key);
      const prog = progressEl(ROW_TITLE[e.k], o);
      if (el) el.progress = prog;
      top.append(prog, when);
      // True of this plugin: the build lands each set on its own page and shows it (v6's line).
      if (e.k === 'components') top.append(h('p', 'p3-note', "Build set switches Figma to the set's page."));
      return parts;
    }
    const kind = kindOfResult(res);
    top.dataset.kind = res.halted ? 'stopped' : kind;
    const verdict = res.refused ? res.summary ?? '' : verdictWords(res.verdict);
    if (verdict) {
      const title = h('p', 'p3-upd-receipt-title');
      // #6615: a refused command did nothing, so it draws no check.
      const mark = glyph(res.refused ? 'info' : res.halted ? STOP_GLYPH : KIND_GLYPH[kind]);
      mark.setAttribute('aria-hidden', 'true');
      title.append(mark, hook(h('span', undefined, verdict), 'op-verdict'));
      top.append(title);
    }
    if (res.rows?.length) {
      const done = res.rows.filter((r) => r.tone === 'ok' || r.tone === 'warn').length;
      const ran = res.rows.filter((r) => r.tone !== 'held' && r.tone !== 'blocked').length;
      top.append(hook(h('p', 'p3-sub', receiptSubWords(done, ran, res.took ?? null, res.edits, res.canvas)), 'history-receipt-sub'));
      parts.push(...receiptRowsEl(res.rows));
    }
    if (res.version) top.append(hook(h('p', 'p3-sub', versionWords(res.version)), 'history-receipt-version'));
    top.append(when);
    if (res.by) top.append(hook(h('p', 'p3-sub p3-op-by', runBy(res.by)), 'op-by'));
    const said = linesOf(res, { list: 'op-summary', line: 'op-line', causes: 'op-causes', notes: 'op-notes', steps: 'op-steps' });
    if (res.publish) said.push(publishBlock(res.publish));
    // #2858 inside Update file's run: the update step's publish description, under the steps.
    for (const st of res.steps ?? []) if (st.publish) said.push(publishBlock(st.publish));
    if (said.length) {
      const card = hook(h('section', 'p3-upd-runcard'), 'history-receipt-said');
      card.append(...said);
      parts.push(card);
    }
    if (!res.ok && !res.refused) parts.push(nextSteps(e.k, res));
    return parts;
  };
  /** #5198 slice 5: one run's row and its receipt. */
  const paintRow = (e: Entry): RunEl => {
    let el = rowEls.get(e.key);
    if (!el) {
      const root = hook(h('div', 'p3-op p3-hist-run'), 'activity-op');
      const head = hook(h('button', 'p3-op-head p3-upd-pick p3-hist-row'), 'op-head') as HTMLButtonElement;
      head.type = 'button';
      head.dataset.key = e.key;
      head.id = `p3-hist-${e.key}-h`;
      head.setAttribute('aria-controls', `p3-hist-${e.key}-b`);
      // #5867 (owner decision Q5867.1 A): one mark, in the checkboxes' column, and one word; the time, who ran it and what it
      // did share the second line. The mark is hidden from a reader, as the word says it.
      const mark = h('span', 'p3-upd-boxgap p3-upd-lead-mark');
      const text = h('span', 'p3-upd-qtext');
      const when = hook(h('span', 'p3-hist-when'), 'history-run-when');
      const tag = h('span', 'p3-op-agent', 'Agent');
      const seps = [h('span', undefined, ' · '), h('span', undefined, ' · ')] as const;
      const line = hook(h('span'), 'history-run-did');
      const under = hook(h('span', 'p3-sub p3-upd-setline'), 'history-run-line');
      under.append(when, seps[0], tag, seps[1], line);
      text.append(hook(h('span', 'p3-upd-setname', ROW_TITLE[e.k]), 'history-run-name'), under);
      const word = hook(h('span', 'p3-upd-word'), 'history-run-word');
      const chev = glyph('chevr');
      chev.classList.add('p3-hist-chev');
      head.append(mark, text, word, chev);
      const b = hook(h('div', 'p3-op-body p3-hist-receipt'), 'op-body');
      b.id = `p3-hist-${e.key}-b`;
      head.onclick = () => openRun(e.key);
      root.append(head, b);
      el = { root, head, mark, line, tag, seps, when, word, body: b, progress: null };
      rowEls.set(e.key, el);
    }
    const res = e.res;
    const kind: Kind | 'run' | 'note' = !res ? 'run' : res.refused ? 'note' : kindOfResult(res);
    el.root.dataset.op = e.k;
    el.root.dataset.state = !res ? 'running' : res.ok ? 'ok' : 'bad';
    el.root.dataset.kind = kind;
    if (res?.refused) el.root.dataset.refused = 'true'; else delete el.root.dataset.refused;
    el.seps[0].hidden = el.tag.hidden = !(res ? res.agent : liveOf(e.k).agent);
    const drawn = res?.halted ? 'stopped' : kind;
    if (el.mark.firstElementChild?.getAttribute('data-state') !== drawn) el.mark.replaceChildren(markOf(drawn));
    el.head.dataset.tone = kind;
    const line = lineOf(e);
    if (el.line.textContent !== line) el.line.textContent = line;
    el.seps[1].hidden = el.line.hidden = !line;
    const t = runClock(e.t);
    if (el.when.textContent !== t) el.when.textContent = t;
    const word = wordOf(e);
    if (el.word.textContent !== word) el.word.textContent = word;
    const isOpen = openKey === e.key;
    el.head.setAttribute('aria-expanded', String(isOpen));
    el.body.hidden = !isOpen;
    enterMark(el.body, el.body.id);
    el.progress = null;
    el.body.replaceChildren(...receiptParts(e, word));
    return el;
  };

  /** #5198 slice 5: History's day label for the runs of `t`'s day, as a group kept across repaints. */
  const dayOf = (label: string): { readonly root: HTMLElement; readonly list: HTMLElement } => {
    let g = dayEls.get(label);
    if (!g) {
      const root = hook(h('section', 'p3-upd-qgroup p3-hist-day'), 'history-day');
      const head = h('div', 'p3-upd-grouphead p3-hist-dayhead');
      head.append(hook(h('h3', 'p3-card-title p3-upd-subtitle', label), 'history-day-label'));
      const list = h('div', 'p3-upd-qlist p3-hist-list');
      root.append(head, list);
      g = { root, list };
      dayEls.set(label, g);
    }
    return g;
  };

  const paint = (): void => {
    const had = document.activeElement;
    /** The row that holds focus, if one does, so a repaint that rebuilds its receipt (a next step that started a run) puts
     *  focus back on the receipt's back control, or the row, rather than on BODY. */
    const focusAt = [...rowEls].find(([, r]) => had instanceof Node && r.root.contains(had)) ?? null;
    const list = entries();
    // A receipt open on a run going now follows the run to its result; one whose run left the list closes.
    const follow = (key: string | null): string | null => {
      if (key === null || list.some((e) => e.key === key)) return key;
      const m = /^live-(.+)$/.exec(key);
      const res = m ? recs.get(m[1] as RowKey)?.result ?? null : null;
      return res && list.some((e) => e.res === res) ? keyOf(res) : null;
    };
    openKey = follow(openKey);
    const open = openKey !== null;
    const keys = new Set(list.map((e) => e.key));
    for (const [key, el] of rowEls) if (!keys.has(key)) { el.root.remove(); rowEls.delete(key); }
    const days = new Map<string, HTMLElement[]>();
    for (const e of list) {
      const el = paintRow(e);
      el.root.hidden = open && e.key !== openKey;
      el.head.hidden = open;
      const label = dayLabel(e.t, now());
      const at = days.get(label);
      if (at) at.push(el.root); else days.set(label, [el.root]);
    }
    for (const label of [...dayEls.keys()]) if (!days.has(label)) dayEls.delete(label);
    const groups = [...days].map(([label, roots]) => {
      const g = dayOf(label);
      if (roots.length !== g.list.children.length || roots.some((n, i) => g.list.children[i] !== n)) g.list.replaceChildren(...roots);
      (g.root.firstElementChild as HTMLElement).hidden = open;
      // A receipt stands on the drawer's gray, its own cards on it: its day's card, and every other day's, is not drawn.
      g.root.dataset.receipt = String(open);
      g.root.hidden = open && roots.every((n) => n.hidden);
      return g.root;
    });
    if (groups.length !== rows.children.length || groups.some((n, i) => rows.children[i] !== n)) rows.replaceChildren(...groups);
    // A row that moves keeps the focus it held (its row, or a control in its receipt).
    if (had instanceof HTMLElement && had.isConnected && document.activeElement !== had && rows.contains(had) && !had.closest('[hidden]')) had.focus({ preventScroll: true });
    // A control gone with the receipt it sat in (rebuilt on each repaint): focus goes to the receipt's back control while
    // it is open, else to the row; a run going now that ended takes focus to its result's row.
    if (focusAt && had instanceof HTMLElement && !had.isConnected) {
      const key = follow(focusAt[0]);
      const el = key ? rowEls.get(key) : null;
      const to = el ? (openKey === key ? el.body.querySelector<HTMLElement>('[data-p3="history-back"]') : el.head) : null;
      to?.focus({ preventScroll: true });
    }
    note.hidden = list.length > 0;
    body.dataset.receipt = String(open);
    // The agent link's full line heads History (Q3113.7 A), after the link's glyph and dot; a receipt shows alone.
    if (linkText.textContent !== (agentLinkStatus.full ?? '')) linkText.textContent = agentLinkStatus.full ?? '';
    linkDetail.dataset.error = String(agentLinkStatus.error);
    linkDetail.hidden = !agentLinkStatus.full || open;
  };
  /** #5198 slice 5: slide to a run's receipt; focus goes to its back control, the receipt's first control. */
  const openRun = (key: string): void => {
    openKey = key;
    const el = rowEls.get(key);
    if (el) armEnter(el.body.id);
    paint();
    const back = rowEls.get(openKey ?? '')?.body.querySelector<HTMLElement>('[data-p3="history-back"]');
    back?.focus({ preventScroll: true });
    // The receipt starts at its top, however far down the list its row was.
    const pane = back?.closest('.p3-upd-body');
    if (pane) pane.scrollTop = 0;
  };
  /** #5198 slice 5: back from a receipt to the list, focus on the run's row. */
  const backToList = (): void => {
    const key = openKey;
    if (key === null) return;
    openKey = null;
    paint();
    const el = rowEls.get(key);
    el?.head.focus({ preventScroll: true });
    el?.head.scrollIntoView?.({ block: 'nearest' });
  };
  /** #5198 slice 5: the newest run of row `k`, if History lists one. */
  const newestOf = (k: RowKey): Entry | null => entries().find((e) => e.k === k) ?? null;

  /** What happened last, in order (`Rec.at`). */
  let stamp = 0;
  /** #5198 slice 5: each Update file run's receipt rows, by its `n`, as the drawer handed them over; and the run that ended
   *  before its rows came, kept once they do (`attachRows`). */
  const rowsFor = new Map<number, readonly KeptRow[]>();
  let keepLater: { readonly n: number; readonly res: Result } | null = null;
  const recOf = (k: RowKey): Rec => {
    let r = recs.get(k);
    if (!r) { r = { t: null, at: 0, result: null, history: [] }; recs.set(k, r); }
    return r;
  };
  /** #5198 slice 5: what a result's receipt heads with, read as it lands: the brand the panel writes for, and this engine. */
  const headOf = (): { readonly brand: string | null; readonly engine: string } => ({ brand: opts.lend.brand?.() ?? null, engine: ENGINE_VERSION });
  const cleanStopOf = (o: OpReading): boolean => stoppedClean(isStop(o) || endOf(o) === 'stopped', o.failed, o.causes);
  const resultOf = (o: OpReading, t: Date): Result => {
    const r: Result = { ok: o.state === 'ok', verdict: o.verdict ?? '', summary: o.summary, lines: o.lines ?? null, publish: o.publish ?? null, causes: o.causes ?? null, agent: o.agent, t, ref: o.ref, failed: o.failed ?? 0, by: keptHistory?.you || null, ...headOf() };
    return { ...r, ...endedAs(o), ...(cleanStopOf(o) ? { halted: true as const } : {}) };
  };
  /** Whether a landed result is reported only where it was asked for, so nothing else marks, counts or notes it; and what is
   *  still said aloud. #6615: an agent's refused command. #6761: a run that asked, whose dialog is on screen. #6729: a docs
   *  sheet the person pressed for and that wasn't drawn, whose reason is under the button. */
  const inPlaceOnly = (k: OpKey, o: OpReading): string | null => {
    const how = endOf(o);
    return how === 'refused' ? ENDING_COPY.refusedSaid(ROW_TITLE[k]) : how === 'asked' ? ENDING_COPY.askedSaid(ROW_TITLE[k])
      : k === 'specs' && !o.agent && how === 'failed' ? finishLine(k, o) : null;
  };
  /** #5176: a landed result, posted to be kept in the file's History. Plain data: a step's `ref` stays here. */
  const keep = (k: RowKey, r: Result): void => {
    if (!keepSink) return;
    try {
      keepSink({ op: k, kind: kindOfResult(r), verdict: r.verdict, at: r.t.toISOString(), took: r.took ?? null, agent: r.agent, summary: r.summary,
        lines: [...(r.lines ?? [])], causes: [...(r.causes ?? [])], steps: (r.steps ?? []).map((st) => ({ title: st.title, op: st.op, state: st.state, words: st.words, lines: [...st.lines], causes: [...st.causes], publish: st.publish })),
        publish: r.publish ?? null, failed: r.failed ?? 0, ...(r.halted ? { halted: true as const } : {}), brand: r.brand ?? null, rows: [...(r.rows ?? [])],
        ...(r.version ? { version: r.version } : {}), ...(r.edits ? { edits: r.edits } : {}), ...(r.canvas ? { canvas: r.canvas } : {}) });
      keptHere.push({ at: r.t.toISOString(), by: keptHistory?.you ?? '', kind: kindOfResult(r) });
      keptHereHeard?.();
    } catch { /* History keeps it for this session */ }
  };
  /** #5176: a kept run as a result History draws: its runner named, its steps (Update file's) with no verdict to match. */
  const keptResult = (run: KeptRun): Result => ({ ok: run.kind === 'ok', kind: run.kind, verdict: run.verdict, summary: run.summary, lines: run.lines, publish: run.publish,
    causes: run.op === 'update' ? null : run.causes, agent: run.agent, t: new Date(run.at), ref: run, failed: run.failed, ...(run.halted ? { halted: true as const } : {}), took: run.took, by: run.by,
    brand: run.brand, engine: run.engine, rows: run.rows, edits: run.edits, canvas: run.canvas, version: run.version, ...(run.verdict === ENDING_COPY.refused ? { refused: true as const } : {}),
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
  const pendingEnds: { readonly k: RowKey; readonly kind: Kind; readonly say: string | null }[] = [];
  /** #5866: who hears an end a toast says (`onEnd`). */
  let ended: ((k: RowKey, words: string) => void) | null = null;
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
          // v6 `startOp`: the last result becomes history. #5198 slice 5: the run is a row of its own, which opens nothing.
          const rec = recOf(k);
          retire(rec);
          rec.t = now();
          rec.at = ++stamp;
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
          if (!rec.result && !rec.history.length) recs.delete(k);
          continue;
        }
        rec.result = resultOf(n, rec.t ?? now());
        keep(k, rec.result);
        const there = inPlaceOnly(k, n);
        // It adds no mark, and takes none away: a failure still waiting on this row is still waiting.
        if (there !== null) { said.push(there); continue; }
        // #5198 slice 5: a result opens nothing, a failure neither (History is a read-only list; its row says it).
        // #5563: Remap's page shows its own result, so the Updates button says nothing of it.
        // #7203: a clean stop is a new result, never a new warning.
        if (k !== 'remap') landed.set(k, cleanStopOf(n) ? 'ok' : readingKind(n));
        // #5866: a stop is not a warning: it did what was asked.
        const halted = isStop(n) || endOf(n) === 'stopped', say = n.agent || n.quiet ? null : halted ? toastLine('write-stopped', ROW_TITLE[k]) : n.state === 'ok' ? noticeLine(k, 'ok') : null;
        said.push(say ?? finishLine(k, n, readingKind(n)));
        if (!n.agent) pendingEnds.push({ k, say, kind: n.state === 'bad' && !halted ? readingKind(n) : 'ok' });
        continue;
      }
      if (n.state === 'idle' || (n.state === p.state && n.ref === p.ref)) continue;
      // A result that arrived without a run the drawer saw: the boot read-back, or a prune preview.
      const rec = recOf(k);
      retire(rec);
      rec.t = now();
      rec.at = ++stamp;
      rec.result = resultOf(n, rec.t ?? now());
      // #6352: the plugin's own clean read as it opens is not a result to look at: nobody ran it. A failed one is.
      if (k === 'readback' && n.state !== 'bad') { unseenBy.delete(k); continue; }
      if (inPlaceOnly(k, n) !== null) continue;
      landed.set(k, readingKind(n));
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
        if (!u.done) {
          live.textContent = `${ROW_TITLE.update}, ${runningStep(cur)?.title ?? 'Running'}`;
          liveRunning = true;
        }
      }
      if (u.done) {
        const kind = u.kind ?? 'ok';
        const causes = u.steps.flatMap((st) => st.causes);
        rec.result = { ok: kind === 'ok', kind, verdict: (u.asked ? ENDING_COPY.asked : u.verdict) ?? ROW_TITLE.update, summary: null, lines: null, causes: null, steps: u.steps, ...(runStoppedClean(u) ? { halted: true as const } : {}), agent: false, t: rec.t ?? now(), ref: u, took: u.took ?? null, edits: u.edits, canvas: u.canvas, version: u.version, by: keptHistory?.you || null,
          ...headOf(), ...(rowsFor.has(u.n) ? { rows: rowsFor.get(u.n) } : {}) };
        // #5198 slice 5: kept once its receipt rows are in (the drawer hands them over as the run ends, `attachRows`).
        if (rowsFor.has(u.n)) keep('update', rec.result);
        else {
          const res = rec.result;
          keepLater = { n: u.n, res };
          // A run whose rows never come (no drawer drew it) is kept without them.
          setTimeout(() => { if (keepLater?.res === res) { keepLater = null; keep('update', res); } }, ROWS_WAIT_MS);
        }
        const firstBad = u.steps.find((st) => st.state === 'bad' || st.state === 'warn');
        // #4219: the step's own lines first, so a failure is announced with the host's reason, not the step's headline.
        const say = u.say ?? null;
        if (u.asked) said.push(ENDING_COPY.askedSaid(ROW_TITLE.update));
        else {
          said.push(say ?? finishLine('update', { state: kind === 'ok' ? 'ok' : 'bad', verdict: u.verdict, summary: null, lines: firstBad ? [...firstBad.lines, firstBad.words] : null, causes }, kind));
          pendingEnds.push({ k: 'update', say, kind: u.stopped ? 'ok' : kind });
        }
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
    // A result a page asked to show (a bad verdict landing) opens its run's receipt; History opens nothing by itself (#4992
    // S4). #5198 slice 5: the receipt of that row's newest run.
    const reveal = cur.detail !== null && cur.detail !== last.detail ? cur.detail : null;
    const ran = runningNow(last);
    last = cur;
    const stillRunning = runningNow(cur) > 0 || (!!cur.update && !cur.update.done);
    // #533 (Q110 A): one notice once nothing runs, the worst of what ended since the last one (`worstEnd`).
    const worst = stillRunning ? null : worstEnd(pendingEnds);
    if (worst) {
      // #5866: the last end a toast says, beside a failure or not; minimized, Figma's own notice says the worst one.
      const toast = pendingEnds.filter((e) => e.say !== null).pop();
      pendingEnds.length = 0;
      opts.lend.ended?.(worst.say ?? noticeLine(worst.k, worst.kind), worst.kind === 'bad');
      if (toast) ended?.(toast.k, toast.say!);
    }
    // Q194 (#2487, amending decision #4 on #1956): a run's finish is announced too, so a reader knows the file is safe
    // to use again: a success briefly, a failure with its reason. The line then stands until the next start, whose
    // words differ from it; a later reading with nothing to say (`closeDetail` brings one at once) leaves it. A run that
    // ended with no verdict says nothing: its start's words are emptied once nothing runs, so the next start is a change
    // even when its words are the same.
    if (said.length) { live.textContent = said.join(' '); liveRunning = false; }
    else if (!stillRunning && liveRunning) { live.textContent = ''; liveRunning = false; }
    // #4992 S4 (B12): a result that lands while History is not showing is unseen until it shows.
    const was = unseenNow(), wasLook = lookNow();
    if (!showing) for (const [k, kind] of landed) { const o = cur.ops[k as OpKey]; unseenBy.set(k, { k, kind, agent: o.agent, at: ++landings, stop: isStop(o) || endOf(o) === 'stopped' }); }
    if (reveal && recs.has(reveal)) { const at = newestOf(reveal); if (at) openKey = at.key; }
    paint();
    if (unseenNow() !== was || lookNow() !== wasLook || runningNow(cur) !== ran) tell();
    // The request is answered: clear it, so the same pill asks again next time. `closeDetail` tells `host`
    // and `host:detail`, so `onHost` runs inside it and finds nothing to act on.
    if (cur.detail !== null) closeDetail();
  };

  /** A chunk boundary of the running build: rewrite its progress in place, not the row (focus, open details). */
  const onProgress = (): void => {
    const cur = read();
    last = { ...last, ops: { ...last.ops, ...Object.fromEntries((Object.keys(cur.ops) as OpKey[]).filter((k) => cur.ops[k].state === 'running' && last.ops[k]?.state === 'running').map((k) => [k, cur.ops[k]])) } };
    for (const e of entries()) {
      // #3326 PR 2: Update file's row carries its running step's progress. #5198 slice 5: a run going now, its line too.
      const el = rowEls.get(e.key);
      if (e.res || !el) continue;
      const o = liveOf(e.k);
      if (o.state !== 'running') continue;
      const line = lineOf(e);
      if (el.line.textContent !== line) el.line.textContent = line;
      if (!el.progress || !el.progress.isConnected) continue;
      const next = progressEl(ROW_TITLE[e.k], o);
      el.progress.replaceWith(next);
      el.progress = next;
    }
  };

  cleanups.push(subscribe('host', onHost), subscribe('host:detail', onHost), subscribe('host:progress', onProgress));
  linkWatchers.add(paint);
  cleanups.push(() => linkWatchers.delete(paint));
  keptWatchers.add(seed);
  cleanups.push(() => keptWatchers.delete(seed));
  paint();
  seed();
  return {
    history: body, live,
    state: () => ({ running: runningNow(last) - (last.ops.remap.state === 'running' ? 1 : 0), unseen: unseenNow(), look: lookNow() }),
    onEnd: (fn) => { ended = fn; cleanups.push(() => { if (ended === fn) ended = null; }); },
    watch: (fn) => { watchers.add(fn); cleanups.push(() => watchers.delete(fn)); },
    // A row opened by its toggle keeps its enter mark until its next repaint; History shown again draws it as it was, so
    // the mark goes as the tab shows (#3150: a redraw does not replay an expand).
    // #5198 slice 5: an open receipt stays open the same way, so History shown again is where it was left.
    shown: (on) => {
      if (on && !showing) {
        for (const n of body.querySelectorAll<HTMLElement>('[data-enter]')) delete n.dataset.enter;
        paint();   // #4560: a run's day label is read against now, and the day can have changed since the last paint
      }
      showing = on; body.hidden = !on; body.dataset.open = String(on);
      if (on && unseenBy.size) { unseenBy.clear(); queueMicrotask(tell); }
    },
    expand: (k) => { const at = newestOf(k); if (!at || openKey === at.key) return; openKey = at.key; paint(); },
    receiptOpen: () => openKey !== null,
    back: backToList,
    attachRows: (n, rows) => {
      rowsFor.set(n, [...rows]);
      const res = recs.get('update')?.result;
      if (res && (res.ref as UpdateReading | null)?.n === n) { res.rows = rowsFor.get(n); if (keepLater?.res === res) { keepLater = null; keep('update', res); } paint(); }
    },
  };
};
