/**
 * THE ACTIVITY LOG (#3309): what the Activity drawer was told this session, kept in the main thread so the agent link's
 * read-only `activity` command can answer it.
 *
 * WHY THE MAIN THREAD KEEPS A COPY. The drawer lives in the panel (`apps/studio/src/shell/activity.ts`, fed by
 * `state/host-session.ts`), and an agent command runs here, in the main thread. Everything the drawer shows reaches it
 * one of two ways, and both pass through this thread:
 *   · a write's verdict, which the main thread posts to the panel (`apply-result`, `component-result`, …), whoever ran
 *     the write: the panel's own buttons and an agent's commands, forwarded, alike. `main.ts` records each as it posts it;
 *   · the panel's own summary of a run of several writes, which only the panel computes: a build of several sets (the
 *     queue's `runVerdict`) and Update file's run (its status-strip verdict line). The panel posts each as an
 *     `activity-note` when the run ends, and `main.ts` records it.
 * So the log holds the drawer's results without reading the panel's DOM, and persists nothing: it is memory, gone when
 * the plugin closes. Nothing here writes to the file. The drawer's History is kept in the file since #5176, by its own
 * record (`history-record.ts`); the `activity` command reads that record beside this log, as `kept` (#5343, in `main.ts`).
 *
 * PER-SET PROBLEMS. A build's verdict says "built with problems" and names its misses only in prose. The build knows
 * them as data, so `buildComponents` attaches them to its run (`annotate`): one entry per set that was not clean, with
 * the reasons that made it so, the same rule its verdict's `ok` reads (a miss that is not a skipped member, a missing
 * canvas template).
 *
 * WHAT THE DRAWER SHOWS, AN AGENT READS (#4875, owner decision 2026-12-03 A and B). A run's row carries what the drawer
 * draws for it, from the same source the drawer draws it from:
 *   · `causes` and `publish`: the verdict message's own, the one the panel's host session reduces into the drawer's row,
 *     kept whole. #3326 strips `causes` from a write's verdict (`forAgent`); the owner reversed that for this command only;
 *   · `steps`: Update file's steps, posted by the panel from the very reading its drawer draws the run from
 *     (`runReading` in `apps/studio/src/main.ts`), each with its state, words, lines, causes and publish description;
 *   · `running` (beside `runs`, not in it: a run in progress has no seq and no verdict yet): what the drawer shows
 *     running now, each with its phase and progress, posted by the panel from the drawer's own reading (`runningRows` in
 *     `apps/studio/src/shell/activity.ts`) each time it changes (`activity-running`).
 *
 * Pure: no `figma`, no clock of its own. `test-agent-link.ts` and `test-agent-bridge.ts` drive it through `main.ts`.
 */

import type { Cause } from './messages';

/** The operations, by the drawer's own keys (`OpKey` in `host-session.ts`), plus `update`: Update file's run. */
export type ActivityOp = 'apply' | 'components' | 'filesetup' | 'styleguide' | 'prune' | 'readback' | 'specs' | 'update' | 'override' | 'layeredits' | 'remap';

/** One set that was not clean, and why. */
export type ActivityProblem = { readonly set: string; readonly reasons: readonly string[] };
/** The same as it is attached: `all` are reasons said once and never again (#4421), so they go first and none is cut. */
export type ProblemIn = ActivityProblem & { readonly all?: readonly string[] };

/** A cause, as the writer sent it (`Cause` in `messages.ts`): why the result is not clean, what stays, what to do. */
export type ActivityCause = Cause;

/** #4875: one of Update file's steps, as the drawer draws it (`UpdateStepReading`, without its `ref`). `state`: `wait`
 *  before its turn, `running`, then `ok`, `warn` or `bad`; `skip` for a step the run never reached. */
export type ActivityStep = { readonly title: string; readonly op: ActivityOp; readonly state: 'wait' | 'running' | 'ok' | 'warn' | 'bad' | 'skip';
  readonly words: string; readonly lines: readonly string[]; readonly causes: readonly Cause[]; readonly publish: string | null };

/** #4875: a run the drawer shows running now: its row, who started it, its phase (`null`: none named yet) and progress. */
export type ActivityRunning = { readonly op: ActivityOp; readonly by: 'panel' | 'agent'; readonly phase: string | null;
  readonly progress: { readonly done: number; readonly total: number } | null };

/** One run, as the `activity` command returns it. Field order is the envelope's, held by literals in the tests. */
export type ActivityRun = {
  /** This session's sequence number, from 1. `activity { since }` returns the runs after it. */
  readonly seq: number;
  readonly op: ActivityOp;
  /** Who started it: the panel, or an agent command (named in `cmd`). */
  readonly by: 'panel' | 'agent';
  readonly cmd: string | null;
  /** When the main thread recorded it, ISO 8601. */
  readonly at: string;
  /** The message kind it came from (`component-result`, or `activity-note` for a panel summary), and its `ok`. */
  readonly verdict: { readonly type: string; readonly ok: boolean };
  readonly headline: string;
  readonly summary: string;
  readonly lines: readonly string[];
  readonly problems: readonly ActivityProblem[];
  /** #4875: why the result is not clean, as the writer sent it: the drawer's causes and notes. */
  readonly causes: readonly Cause[];
  /** #4875: an Update's library publish description, which the drawer offers with a Copy button; `null`: none. */
  readonly publish: string | null;
  /** #4875: Update file's steps, in run order; empty for every other run. */
  readonly steps: readonly ActivityStep[];
  /** The build the run was made with: the stamp `build.mjs` wrote, and the commit in it (`null` when the stamp has none). */
  readonly built: { readonly commit: string | null; readonly build: string };
};

/** The kinds that carry a verdict the drawer shows, and the operation each is (`VERDICT_OP` in `host-session.ts`). One
 *  kind is two rows: Draw specs posts its verdict as a `component-update-result`, and the drawer shows it under Specs
 *  (#2830 Q713 A), so a verdict posted inside `asSpecs` is logged as `specs` (#4893). */
export const VERDICT_KINDS: Readonly<Record<string, ActivityOp>> = {
  'apply-result': 'apply', 'component-result': 'components', 'component-update-result': 'components', 'file-setup-result': 'filesetup',
  'style-guide-result': 'styleguide', 'prune-result': 'prune', 'seed-info': 'readback',
  // #3394 Q3394.7 A: the agent link's color overrides, a row of their own.
  'override-result': 'override',
  // #5329 Q5316.1 A: the agent's node writes, one operation, "Layer edits", a row of its own.
  'layer-edits-result': 'layeredits',
  // #5563: Remap's run.
  'remap-result': 'remap',
};

/** How many runs the log keeps; the oldest goes first. */
export const ACTIVITY_KEEP = 50;
/** How many reasons one problem lists before it counts the rest. */
export const REASONS_MAX = 20;

/** A list of reasons, capped: the first `REASONS_MAX`, then how many more. */
export const capReasons = (rs: readonly string[]): string[] =>
  rs.length > REASONS_MAX ? [...rs.slice(0, REASONS_MAX), `…and ${rs.length - REASONS_MAX} more`] : [...rs];

type Msg = { readonly type: string; readonly ok?: boolean; readonly headline?: string; readonly summary?: string; readonly lines?: readonly string[];
  readonly applied?: boolean; readonly preview?: boolean; readonly pillOnly?: boolean; readonly causes?: unknown; readonly publish?: unknown };

const str = (x: unknown): x is string => typeof x === 'string';
const strs = (x: unknown): string[] => (Array.isArray(x) ? x.filter(str) : []);
const CAUSE_KINDS: readonly string[] = ['warn', 'bad', 'note'];
/** The causes in `x`, each as `Cause` types it; anything else is dropped. The panel posts them, so this only guards. */
export const causesIn = (x: unknown): Cause[] => (Array.isArray(x) ? x : []).flatMap((c): Cause[] => {
  if (!c || typeof c !== 'object') return [];
  const o = c as Record<string, unknown>;
  if (!str(o.kind) || !CAUSE_KINDS.includes(o.kind) || !str(o.what) || !(o.subject === null || str(o.subject))) return [];
  return [{ kind: o.kind as Cause['kind'], subject: o.subject as string | null, what: o.what, reasons: strs(o.reasons),
    ...(str(o.step) ? { step: o.step } : {}), ...(str(o.why) ? { why: o.why } : {}), ...(str(o.stays) ? { stays: o.stays } : {}), ...(str(o.todo) ? { todo: o.todo } : {}) }];
});
const OPS: readonly string[] = ['apply', 'components', 'filesetup', 'styleguide', 'prune', 'readback', 'specs', 'update', 'override', 'layeredits', 'remap'];
const STEP_STATES: readonly string[] = ['wait', 'running', 'ok', 'warn', 'bad', 'skip'];
/** Update file's steps in `x`, as the panel posts them (`activity-note`); anything else is dropped. */
export const stepsIn = (x: unknown): ActivityStep[] => (Array.isArray(x) ? x : []).flatMap((s): ActivityStep[] => {
  if (!s || typeof s !== 'object') return [];
  const o = s as Record<string, unknown>;
  if (!str(o.title) || !str(o.op) || !OPS.includes(o.op) || !str(o.state) || !STEP_STATES.includes(o.state)) return [];
  return [{ title: o.title, op: o.op as ActivityOp, state: o.state as ActivityStep['state'], words: str(o.words) ? o.words : '', lines: strs(o.lines),
    causes: causesIn(o.causes), publish: str(o.publish) ? o.publish : null }];
});
const count = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0;
/** The running rows in `x`, as the panel posts them (`activity-running`); anything else is dropped. */
export const runningIn = (x: unknown): ActivityRunning[] => (Array.isArray(x) ? x : []).flatMap((r): ActivityRunning[] => {
  if (!r || typeof r !== 'object') return [];
  const o = r as Record<string, unknown>;
  if (!str(o.op) || !OPS.includes(o.op) || (o.by !== 'panel' && o.by !== 'agent')) return [];
  const p = o.progress as Record<string, unknown> | null | undefined;
  return [{ op: o.op as ActivityOp, by: o.by, phase: str(o.phase) ? o.phase : null, progress: p && typeof p === 'object' && count(p.done) && count(p.total) ? { done: p.done, total: p.total } : null }];
});

export const createActivityLog = (o: { readonly now: () => Date; readonly commit: string | null; readonly build: string; readonly keep?: number }) => {
  const keep = o.keep ?? ACTIVITY_KEEP;
  const runs: ActivityRun[] = [];
  let running: ActivityRunning[] = [];
  let seq = 0;
  /** #4893: true while Draw specs posts (`asSpecs`). */
  let specs = false;
  const push = (r: Omit<ActivityRun, 'seq' | 'at' | 'built'>): void => {
    runs.push({ seq: ++seq, op: r.op, by: r.by, cmd: r.cmd, at: o.now().toISOString(), verdict: r.verdict, headline: r.headline, summary: r.summary,
      lines: r.lines, problems: r.problems, causes: r.causes, publish: r.publish, steps: r.steps, built: { commit: o.commit, build: o.build } });
    if (runs.length > keep) runs.splice(0, runs.length - keep);
  };
  return {
    /** Record `m` if it is a verdict the drawer shows. A prune preview is not one: it opens the confirm, or is a pill. Nor
     *  is a `set-override` preview (#3394): it writes nothing. A refused write is recorded. */
    post(m: Msg, by: 'panel' | 'agent', cmd: string | null): void {
      const kind = VERDICT_KINDS[m.type];
      // #4893: Draw specs' verdict is Specs', as the drawer files it (`host-session.ts`, `specsState`); every other
      // `component-update-result` (an update, a baseline, an adopt) stays the components row's.
      const op: ActivityOp | undefined = specs && m.type === 'component-update-result' ? 'specs' : kind;
      if (!op || (m.type === 'prune-result' && !m.applied) || (m.type === 'override-result' && m.preview)) return;
      const summary = typeof m.summary === 'string' ? m.summary : '';
      push({ op, by, cmd, verdict: { type: m.type, ok: !!m.ok }, headline: typeof m.headline === 'string' ? m.headline : '', summary,
        lines: Array.isArray(m.lines) ? [...m.lines] : summary ? [summary] : [], problems: [], causes: causesIn(m.causes), publish: str(m.publish) ? m.publish : null, steps: [] });
    },
    /** #4893: run `f`, which posts synchronously, with any `component-update-result` it posts logged as Draw specs' run.
     *  Draw specs wraps its sink in this (`main.ts`, `drawSpecs`), so its verdict is `specs` whoever ran it: the panel's
     *  (`cmd: null`) and an agent's (`draw-specs`) alike. Scoped to one synchronous post, never across an `await`, so no
     *  other run's verdict can land inside it. */
    asSpecs<T>(f: () => T): T {
      const was = specs;
      specs = true;
      try { return f(); } finally { specs = was; }
    },
    /** Record the panel's own summary of a run of several writes (`activity-note`), with the causes and, for Update
     *  file's run, the steps its drawer draws (#4875). */
    note(n: { readonly op: 'components' | 'update'; readonly ok: boolean; readonly headline: string; readonly lines: readonly string[];
      readonly causes?: unknown; readonly steps?: unknown }): void {
      push({ op: n.op, by: 'panel', cmd: null, verdict: { type: 'activity-note', ok: n.ok }, headline: n.headline, summary: n.lines.join(' '), lines: [...n.lines], problems: [],
        causes: causesIn(n.causes), publish: null, steps: stepsIn(n.steps) });
    },
    /** #4875: what the drawer shows running now (`activity-running`), replacing the last list. */
    setRunning(rows: unknown): void { running = runningIn(rows); },
    /** Attach a build's per-set problems to the newest run of `op`. */
    annotate(op: ActivityOp, problems: readonly ProblemIn[]): void {
      for (let i = runs.length - 1; i >= 0; i--) if (runs[i].op === op) { runs[i] = { ...runs[i], problems: problems.map((p) => ({ set: p.set, reasons: [...(p.all ?? []), ...capReasons(p.reasons)] })) }; return; }
    },
    /** The runs after `since` (a `seq`), newest first, at most `limit`. */
    list(a: { readonly since?: number; readonly limit?: number } = {}): { runs: ActivityRun[]; total: number; latest: number; running: ActivityRunning[] } {
      const after = runs.filter((r) => r.seq > (a.since ?? 0)).reverse();
      return { runs: after.slice(0, a.limit ?? keep), total: runs.length, latest: seq, running: [...running] };
    },
  };
};
