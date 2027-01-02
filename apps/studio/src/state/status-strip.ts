/**
 * THE STATUS STRIP (#3170 part 2; the owner's decisions Q3170.1–6, all A, 2026-10-30): one line at the panel's foot that
 * says what a long run is doing while the main thread writes.
 *
 * WHAT IT CAN HONESTLY SAY. The panel hears something new only when the main thread posts to it, and the main thread posts
 * only at the boundaries its writes hand the thread back at (`run-progress`, `apps/plugin/src/main.ts`). So the strip
 * shows the write's own count and nothing it would have to guess:
 *   - the read after open: "Reading this file…", indeterminate until the first page, then page n of N (Q3170.1 A);
 *   - Update file's run: the step running, and for the in-place update the set being written and n of N, for Apply
 *     Theme the stage and n of 7, a bar filled by sets (or stages) done, never by time, and the elapsed time from the
 *     panel's own clock (Q3170.2 A). While the update checks the file before its first write (#3177: whole-file searches
 *     that do not yet yield), it says it is checking, with no count and no fill;
 *   - "Still working on <set>" after `SILENCE_MS` with no reading. It claims only that the panel has not heard from the
 *     run since;
 *   - "Stop after <set>" (Q3170.4 A): the run finishes the set it is on and stops at the boundary;
 *   - nothing once the run ends (#4859, option C, which replaced Q3170.6 A's verdict line): the run's result, its words
 *     and its elapsed time, is Activity's bar row, the one line that already said it. `stripVerdict` still words it, for
 *     that row and for the agent link;
 *   - #3189: an agent's Capture baseline or Adopt, which the panel never starts: the command's own Activity words, the
 *     def it has reached and n of N, a bar by defs done, indeterminate while it reads the file. No Stop and no clock:
 *     the panel holds no run of its own to stop or time. Cleared when the agent's command ends (`agent-finished`).
 * No time remaining and no percent inside a set: set costs vary by 10× and more, and a set's member writes are not counted.
 *
 * Pure: `main.ts` holds the run and the readings and calls `stripView` with the clock. #4992 S4: the strip at the panel's
 * foot is gone with the bar it sat under; the Updates drawer draws a run (`shell/update-file.ts`), and the read after open
 * and an agent's Capture baseline or Adopt (`reading`) head its Queue and History tabs.
 * Every string is a DRAFT under the voice standard (`docs/voice-standard.md`), in `STRIP_COPY`.
 */
import { toastLine } from './messages';
import { endingOf } from './run-ending';
import { docsMissed, type StepKey } from './update-file';

/** How long the panel waits, hearing nothing from the run, before it says it is still working (Q3170.5 A). */
export const SILENCE_MS = 3000;
/** #5621 (owner decision A, 2026-12-23): how long a run says nothing before it says how long ago it last moved. A run pauses
 *  while the screen is locked, and nothing else on screen tells that from one still working. */
export const STALL_MS = 60_000;
/** #5621: a run's own words for that, whole minutes, then hours; null under `STALL_MS`. DRAFT for the owner. */
export const lastMoved = (ms: number): string | null => {
  if (ms < STALL_MS) return null;
  const m = Math.floor(ms / 60_000), h = Math.floor(m / 60);
  return STRIP_COPY.lastMoved(h ? `${h} hr${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
};

/** One reading of the run, as `run-progress` carries it (`write-adapter.ts`). */
export type RunReading = {
  readonly run: 'update' | 'apply-theme' | 'specs';
  /** #6801: `draw`, the update's usage sheets being drawn, after its `finish`. */
  readonly phase: 'check' | 'work' | 'finish' | 'draw';
  readonly item: string | null;
  readonly done: number;
  readonly total: number;
  /** #4476: the host read its hand-backs as throttled by a hidden Figma window. */
  readonly throttled?: boolean;
};

/** The run as the strip follows it: when it started, when the panel last heard from it, the step's last reading, the
 *  update's sets in the order it wrote them, and its count once its step has ended. */
export type StripRun = {
  readonly startedAt: number;
  readonly heardAt: number;
  readonly reading: RunReading | null;
  readonly seen: readonly string[];
  readonly updated: { readonly done: number; readonly total: number; readonly finished: boolean } | null;
  /** #6801: the usage sheet being drawn and how many are done, kept apart from the update's own count. */
  readonly drawing?: RunReading | null;
  /** #6714: the cover step's apply has said it is finishing, past its last Stop read. */
  readonly coverPast?: boolean;
  /** #4476: some reading of this run said the host is throttling it. Kept to the run's end, so the note explains a slow
   *  run to a designer who comes back to the window. */
  readonly throttled?: boolean;
};

export const startStripRun = (now: number): StripRun => ({ startedAt: now, heardAt: now, reading: null, seen: [], updated: null });

/** The run after a reading from it. An update's `work` reading names the set it starts, so the set before it is done. */
export const withReading = (r: StripRun, m: RunReading, now: number): StripRun => (m.phase === 'draw' ? { ...r, heardAt: now, drawing: m, throttled: !!r.throttled || !!m.throttled } : {
  ...r, heardAt: now, reading: m, throttled: !!r.throttled || !!m.throttled,
  seen: m.run === 'update' && m.phase === 'work' && m.item && !r.seen.includes(m.item) ? [...r.seen, m.item] : leftAnnounced(r, m) ? r.seen.slice(0, -1) : r.seen,
});

/** #7242: a Stop that reaches the host once it has announced a set leaves that set unwritten, and its `finish` counts the
 *  same sets done as the announcement did. So that set, the last one seen, was never written. */
const leftAnnounced = (r: StripRun, m: RunReading): boolean =>
  m.run === 'update' && m.phase === 'finish' && r.reading?.run === 'update' && r.reading.phase === 'work' && r.reading.done === m.done && r.reading.item === r.seen[r.seen.length - 1];

/** #4476: the Build set and Style guides progress line, with the throttling note after it once the host reads the run as
 *  throttled (`STRIP_COPY.throttled`, the one copy of the words). */
export const withThrottleNote = (line: string, throttled: boolean | undefined): string => (throttled ? `${line} · ${STRIP_COPY.throttled}` : line);

/** The run after it was heard from without a reading of its own (a build's or a style guide's progress, a step's start). */
export const heard = (r: StripRun, now: number, throttled = false): StripRun => ({ ...r, heardAt: now, throttled: !!r.throttled || throttled });

/** #3308: a reading from the cover step's apply. It is heard, never kept: its count is not the update's, which `stepEnded`
 *  would take it for. #6714: only that it is finishing is. */
export const coverHeard = (r: StripRun, phase: RunReading['phase'], now: number, throttled = false): StripRun =>
  ({ ...heard(r, now, throttled), ...(phase === 'finish' ? { coverPast: true } : {}) });

/** The run as a step ends and the next starts: the update's count is kept for the verdict, the step's reading goes. */
export const stepEnded = (r: StripRun, now: number): StripRun => ({
  ...r, heardAt: now, reading: null, drawing: null, coverPast: false,
  updated: r.reading?.run === 'update' ? { done: r.reading.done, total: r.reading.total, finished: r.reading.phase === 'finish' } : r.updated,
});

/** A checklist row's state during the run (Q3170.2 A): Updating while its set is the one being written, Updated once
 *  the update has moved past it or finished; null for a set it has not reached (it stays Due). */
export const rowState = (r: StripRun | null, id: string): 'updating' | 'updated' | null => {
  if (!r || !r.seen.includes(id)) return null;
  const now = r.reading?.run === 'update' ? r.reading : null;
  return now && now.phase === 'work' && now.item === id ? 'updating' : 'updated';
};

/** #3189: an agent's Capture baseline (`capture`) or Adopt (`adopt`), its last reading, or null when none runs. */
export type StripAgent = { readonly run: 'capture' | 'adopt'; readonly phase: 'check' | 'work' | 'finish'; readonly done: number; readonly total: number } | null;

/** What `agentHeard` reads of a message from the host: its kind, and a reading's fields when it carries one. */
export type StripAgentHears = { readonly kind: string; readonly run?: unknown; readonly phase?: unknown; readonly done?: unknown; readonly total?: unknown };

/**
 * #3189: the agent's run after `m`. A `capture` or `adopt` reading becomes the run; `agent-finished`, posted once each
 * agent command ends, failed ones included (`agent-dispatch.ts`), clears it, so the strip never sits on a run that ended.
 * Anything else leaves it as it was (the same object, so the caller can tell nothing moved).
 */
export const agentHeard = (agent: StripAgent, m: StripAgentHears): StripAgent => {
  if (m.kind === 'run-progress' && (m.run === 'capture' || m.run === 'adopt') && (m.phase === 'check' || m.phase === 'work' || m.phase === 'finish') && typeof m.done === 'number' && typeof m.total === 'number')
    return { run: m.run, phase: m.phase, done: m.done, total: m.total };
  if (m.kind === 'agent-finished') return null;
  return agent;
};

/** The read after open (Q3170.1 A): `done` of `total` pages, or null when no read is going. */
export type StripRead = { readonly done: number; readonly total: number } | null;
/** #5190: the read after open after a `run-progress` reading of it: page `done` of `total` while the scan goes (page 0 is
 *  indeterminate: before the first page, and through the hand-edit pass), and gone with its `finish`, which the host posts
 *  as the scan ends however it ends, a failed read included. */
export const readHeard = (m: { readonly phase: 'check' | 'work' | 'finish'; readonly done: number; readonly total: number }): StripRead =>
  (m.phase === 'finish' ? null : { done: m.done, total: m.total });

/** The run's result once it ends (#3170; since #4859 drawn by Activity's bar row and the run's row, never by the strip). */
export type StripVerdict = { readonly tone: 'ok' | 'warn' | 'bad'; readonly what: string; readonly n: string; readonly sub: string;
  /** #5866: the words a toast says for the run, and whether the person stopped it. */
  readonly say: string; readonly stopped: boolean };

/** What the strip draws. `fill` is 0–1, or null for an indeterminate bar. */
export type StripView =
  | { readonly kind: 'idle' }
  | { readonly kind: 'reading'; readonly what: string; readonly n: string | null; readonly fill: number | null; readonly sub: string;
      /** #5190: the read after open's pages (not an agent's run), which the rail and the minimized strip show too. */
      readonly read?: { readonly done: number; readonly total: number } }
  | { readonly kind: 'running'; readonly what: string; readonly n: string; readonly fill: number | null; readonly still: string | null;
      /** `last` (#6714): the run is on its last item, so Stop is unavailable, and this line says why. */
      readonly stop: { readonly label: string; readonly disabled: boolean; readonly last: string | null } };

/** Apply Theme's seven write stages, by the key the host sends (`APPLY_STAGES` in `apps/plugin/src/apply-theme.ts`). */
export type ApplyStageKey = 'float' | 'color' | 'styles' | 'grid' | 'type-vars' | 'text-styles' | 'motion';

const sets = (n: number): string => `${n} set${n === 1 ? '' : 's'}`;

/** The strip's words, DRAFT placeholders until the owner words them (the voice standard: the system as subject, numbers
 *  inline, no figure of speech). */
export const STRIP_COPY = {
  reading: 'Reading this file…',
  pages: (n: number, of: number): string => `page ${n} of ${of}`,
  readingSub: 'The panel works meanwhile. Counts may still change.',
  /** The update's dry run before its first write, which does not report a count yet (#3177). */
  checking: (n: number): string => `Checking ${sets(n)} before writing`,
  updating: (name: string): string => `Updating ${name}`,
  finishing: 'Finishing the update',
  themeChecking: 'Checking the file before writing the theme',
  stage: {
    float: 'Writing size and layout variables', color: 'Writing color variables', styles: 'Writing effect and gradient styles',
    grid: 'Writing grid styles', 'type-vars': 'Writing type variables', 'text-styles': 'Writing text styles', motion: 'Writing motion variables',
  } as Record<ApplyStageKey, string>,
  /** The short name of a stage, for "Still working on" and "Stop after". */
  stageName: {
    float: 'size and layout variables', color: 'color variables', styles: 'effect and gradient styles', grid: 'grid styles',
    'type-vars': 'type variables', 'text-styles': 'text styles', motion: 'motion variables',
  } as Record<ApplyStageKey, string>,
  /** #6801, DRAFT: Docs' own run, which changes no component, and what it is drawing. */
  usage: 'Usage',
  drawingUsage: (name: string): string => `Drawing usage for ${name}`,
  drawingSpecs: (name: string): string => `Drawing specs for ${name}`,
  usageDrawn: (n: number): string => `Usage drawn for ${n} component${n === 1 ? '' : 's'}`,
  docsDrawn: 'Docs drawn',
  /** #6801, DRAFT: a Docs run that went through every row and left something undrawn. */
  docsShort: 'Some docs weren’t drawn',
  /** #4882 (Q-DX7 A), DRAFT: how a Docs run that ended short went, row by row. */
  docsCounts: (drawn: number, failed: number, notRun: number): string => `${drawn} drawn, ${failed} failed, ${notRun} not run`,
  step: { setup: 'Setting up the file', theme: 'Applying the theme', update: 'Updating components', sets: 'Adding components', guides: 'Style guides', specs: 'Specs',
    // #3308 (Q3308.4 A), DRAFT.
    cover: 'Cover' } as Record<StepKey, string>,
  adding: (name: string): string => `Adding ${name}`,
  /** Each step's name after "Stop after", "Stopped after" and "Stopped at". */
  stopName: { setup: 'Set up file', theme: 'Theme', update: 'the update', sets: 'To add', guides: 'Style guides', specs: 'Specs', cover: 'Cover' } as Record<StepKey, string>,
  theCheck: 'the check',
  of: (n: number, of: number): string => `${n} of ${of}`,
  still: (what: string): string => `Still working on ${what}`,
  /** #5621, DRAFT: after either line above or below it. */
  lastMoved: (ago: string): string => `Last moved ${ago} ago`,
  /** #4476 DRAFT (OWNER DECISION pending): a run's progress line once the host throttles its hand-backs, because Figma's
   *  window is hidden. The Build set and Style guides lines carry it too (`withThrottleNote`). */
  throttled: 'Figma slows plugins while its window is hidden — keep it visible to finish sooner.',
  stopAfter: (what: string): string => `Stop after ${what}`,
  stopping: (what: string): string => `Stopping after ${what}…`,
  /** #6714 (owner decision B, 2026-12-27), DRAFT: why Stop is unavailable on a run's last item. Then the same once the
   *  last set is written and the update is finishing, and, for a style guide that names no table, its last one. */
  lastItem: (what: string): string => `${what} is the last item`,
  lastFinishing: 'The last item is finishing',
  lastTable: 'This table is the last item',
  /** Each step's words once it is done, for the run's result. */
  done: { setup: 'File set up', theme: 'Theme applied', sets: 'Components added', guides: 'Style guides drawn', specs: 'Specs drawn', cover: 'Cover page drawn' } as Record<Exclude<StepKey, 'update'>, string>,
  updated: (n: number): string => `${sets(n)} updated`,
  /** #6823, approved by the owner, 2027-01-01: said with the run's result, not only in the step's lines. */
  changedOutside: (names: readonly string[]): string => `${names.length === 1 ? '1 component' : `${names.length} components`} moved out of a set also changed: ${names.slice(0, 3).map((x) => `“${x}”`).join(', ')}${names.length > 3 ? ` and ${names.length - 3} more` : ''}.`,
  fileUpdated: 'File updated',
  /** #6761, DRAFT: a run that stopped to ask the person something. */
  waiting: 'Waiting for your answer',
  stoppedAfter: (what: string): string => `Stopped after ${what}`,
  stoppedAt: (what: string): string => `Stopped at ${what}`,
  /** #6873, DRAFT: To add tried every set and some failed, so it stopped at none of them; then the steps that didn't run after it. */
  setsFailed: (n: number): string => `${sets(n)} ${n === 1 ? 'wasn’t' : 'weren’t'} added`,
  notRun: (steps: readonly string[]): string => `Not run: ${steps.join(', ')}. `,
  updatedOf: (n: number, of: number): string => `${n} of ${of} updated`,
  kept: (n: number, rest: number): string => `${n === 1 ? 'The 1 set updated keeps its changes' : `The ${n} sets updated keep their changes`}; the other ${rest} ${rest === 1 ? 'is' : 'are'} unchanged.`,
  /** #4992 S4: Activity is the Updates drawer's History tab, so the line names it (approved by the owner, 2026-12-07). */
  details: 'Details in History.',
  /** #3189: an agent's Capture baseline and Adopt, in the words Activity already gives them (Q114 A). These two and
   *  `agentSub` are the owner's, approved as worded (Q3210.2 A), not DRAFT, except `agentSub`'s "History" (was
   *  "Activity"), which #4992 S4 changed, approved by the owner, 2026-12-07. */
  agentRun: { capture: 'Saving what was built…', adopt: 'Updating variants…' } as Record<'capture' | 'adopt', string>,
  /** #3189: the line under an agent's run. */
  agentSub: 'An agent runs this. Details in History.',
  /** The writing controls' reason while a run is out (Q3170.3 A), on hover. */
  busy: 'Update file is running',
} as const;

/** The panel's clock, m:ss. */
export const elapsed = (ms: number): string => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

const stageKey = (x: string | null): ApplyStageKey | null => (x && Object.prototype.hasOwnProperty.call(STRIP_COPY.stage, x) ? x as ApplyStageKey : null);

/** What the run is on, as Update file's run and the build queue hold it. */
export type StripStep = {
  readonly step: StepKey;
  /** The run is stopping after this step (or, in the update, after this set). */
  readonly stopping: boolean;
  /** The build queue's set being added and its place, for the `sets` step. */
  readonly queue: { readonly id: string; readonly at: number; readonly of: number } | null;
  /** #6801: Docs' own Update file, whose update step only draws usage sheets. */
  readonly docs?: boolean;
  /** #6714: nothing follows this step, so on its last item Stop has nothing left to skip. */
  readonly ends?: true;
};

/** The strip, from what the panel holds now. Running wins over an agent's run (#3189), which wins over the read after
 *  open. With none of them the strip is idle (hidden): a run that ended leaves no line (#4859). */
export const stripView = (x: {
  readonly read: StripRead;
  /** #3189: an agent's Capture baseline or Adopt. Absent is none. */
  readonly agent?: StripAgent;
  readonly run: StripRun | null;
  readonly step: StripStep | null;
  readonly now: number;
  /** A set's name as Components names it. */
  readonly nameOf: (id: string) => string;
}): StripView => {
  const { run, step } = x;
  if (run && step) {
    const r = run.reading;
    const clock = elapsed(x.now - run.startedAt);
    let what: string = STRIP_COPY.step[step.step];
    let count: string | null = null;
    let fill: number | null = null;
    let on: string = step.docs && step.step === 'update' ? STRIP_COPY.usage : STRIP_COPY.stopName[step.step];
    // What Stop finishes first: the set in the update and the build queue, which stop at a set boundary; else the whole
    // step (Apply Theme is never stopped between its stages: a theme half written is not one the file can use).
    let stopOn: string = on;
    if (step.docs && step.step === 'update') { what = r?.phase === 'check' ? STRIP_COPY.reading : STRIP_COPY.usage; stopOn = on; }
    if (step.step === 'update' && run.drawing) {
      const d = run.drawing;
      if (d.item) what = STRIP_COPY.drawingUsage(x.nameOf(d.item));
      on = stopOn = STRIP_COPY.usage;
      count = STRIP_COPY.of(d.done + 1, d.total);
      fill = d.total ? d.done / d.total : null;
    } else if (step.step === 'specs' && r?.run === 'specs' && r.item) {
      what = STRIP_COPY.drawingSpecs(x.nameOf(r.item));
      count = STRIP_COPY.of(r.done + 1, r.total);
      fill = r.total ? r.done / r.total : null;
    } else if (step.step === 'update' && r?.run === 'update' && !step.docs) {
      if (r.phase === 'check') { what = STRIP_COPY.checking(r.total); on = STRIP_COPY.theCheck; stopOn = on; }
      else if (r.phase === 'work' && r.item) {
        const name = x.nameOf(r.item);
        what = STRIP_COPY.updating(name);
        on = name;
        stopOn = name;
        count = STRIP_COPY.of(r.done + 1, r.total);
        fill = r.total ? r.done / r.total : null;
      } else if (r.phase === 'finish') { what = STRIP_COPY.finishing; count = STRIP_COPY.of(r.done, r.total); fill = 1; }
    } else if (step.step === 'theme' && r?.run === 'apply-theme') {
      const k = stageKey(r.item);
      if (r.phase === 'check' || !k) what = STRIP_COPY.themeChecking;
      else { what = STRIP_COPY.stage[k]; on = STRIP_COPY.stageName[k]; count = STRIP_COPY.of(r.done + 1, r.total); fill = r.total ? r.done / r.total : null; }
    } else if (step.step === 'sets' && step.queue) {
      const name = x.nameOf(step.queue.id);
      what = STRIP_COPY.adding(name);
      on = name;
      stopOn = name;
      count = STRIP_COPY.of(step.queue.at, step.queue.of);
      fill = step.queue.of ? (step.queue.at - 1) / step.queue.of : null;
    }
    // #6714: whether Stop would still skip anything. It is read between steps, between sets and before the update's first
    // write. The update and the cover are both the host's in-place apply, so they are out of work only once its readings
    // say so: the update on its last set, finishing, or drawing usage sheets, which reads no Stop; the cover once it is
    // finishing. Every other step is never interrupted, and the build queue is out of work on its last set.
    let last: string | null = null;
    if (step.ends && !step.stopping) {
      if (step.step === 'update') {
        if (run.drawing) last = STRIP_COPY.lastItem(stopOn);
        else if (r?.run === 'update' && r.phase === 'work' && r.done + 1 >= r.total) last = STRIP_COPY.lastItem(stopOn);
        else if (r?.run === 'update' && r.phase === 'finish') last = STRIP_COPY.lastFinishing;
      } else if (step.step === 'cover' ? run.coverPast : step.step !== 'sets' || (step.queue && step.queue.at >= step.queue.of)) last = STRIP_COPY.lastItem(stopOn);
    }
    // #4476: a throttled run says why it is slow, in place of "Still working on…", which it explains.
    // #5621: and once it has said nothing for a minute, how long ago it last moved.
    const quiet = x.now - run.heardAt, moved = lastMoved(quiet);
    const said = run.throttled ? STRIP_COPY.throttled : quiet >= SILENCE_MS ? STRIP_COPY.still(on) : null;
    const still = said && moved ? `${said}${said.endsWith('.') ? ' ' : ' · '}${moved}` : said;
    return { kind: 'running', what, n: count ? `${count} · ${clock}` : clock, fill, still,
      stop: { label: step.stopping ? STRIP_COPY.stopping(stopOn) : STRIP_COPY.stopAfter(stopOn), disabled: step.stopping || !!last, last } };
  }
  if (x.agent) {
    const { run: kind, phase, done, total } = x.agent;
    const n = phase === 'work' ? STRIP_COPY.of(Math.min(done + 1, total), total) : phase === 'finish' ? STRIP_COPY.of(done, total) : null;
    const fill = phase === 'finish' ? 1 : phase === 'work' && total ? done / total : null;
    return { kind: 'reading', what: STRIP_COPY.agentRun[kind], n, fill, sub: STRIP_COPY.agentSub };
  }
  if (x.read) {
    const { done, total } = x.read;
    return { kind: 'reading', what: STRIP_COPY.reading, n: done > 0 ? STRIP_COPY.pages(done, total) : null, fill: done > 0 && total ? done / total : null, sub: STRIP_COPY.readingSub, read: { done, total } };
  }
  return { kind: 'idle' };
};

/** One step's result, as Update file's run records it (`StepResult`). */
type Result = { readonly step: StepKey; readonly ok: boolean; readonly headline: string; readonly warn?: true; readonly sets?: number; readonly usage?: number; readonly missed?: readonly ('usage' | 'cover')[]; readonly failed?: number; readonly asked?: true; readonly cut?: { readonly after: string | null } };

/** Update file's run's result once it has ended (#3170; Activity draws it since #4859). `stopped`: the person asked it to stop. The update's
 *  count is the run's (`StripRun.updated`): a reading of `finish` with fewer sets done than ticked is the host's stop at a
 *  set boundary, never an error, which posts no `finish`. */
export const stripVerdict = (x: {
  readonly results: readonly Result[];
  readonly steps: readonly StepKey[];
  readonly stopped: boolean;
  readonly run: StripRun;
  readonly now: number;
  readonly nameOf: (id: string) => string;
  /** #4100: icons were ticked for removal, so an update step that wrote no set says what it did in its own headline. */
  readonly icons?: boolean;
  /** #6419: how many of a person's edits the run kept: it is then the file that was updated, never only a count of sets. */
  readonly edits?: number;
  /** #6823: the components moved out of a set that the update changed, by name. */
  readonly loose?: readonly string[];
  /** #6801: Docs' own run, said in Docs' words. */
  readonly docs?: boolean;
}): StripVerdict => {
  const clock = elapsed(x.now - x.run.startedAt);
  // #3308: a step that did all it was asked with problems (`warn`) did not stop the run, so it is not where it stopped.
  const failed = x.results.find((r) => !r.ok && !r.warn);
  const u = !x.docs && x.results.some((r) => r.step === 'update') ? x.run.updated : null;
  // #4882 (Q-DX7 A): a Docs run that ended short counts its rows drawn, failed and not run apart. A row is failed where its
  // step failed, or (#6801) where a step that went on said it left that row's drawing undone.
  const missed = x.docs ? docsMissed(x.results) : new Set<string>();
  const tally = STRIP_COPY.docsCounts(x.results.length - missed.size, missed.size, x.steps.length - x.results.length);
  const halted = !!u && u.finished && u.done < u.total;
  const last = x.results[x.results.length - 1];
  const stepName = (k: StepKey): string => (x.docs && k === 'update' ? STRIP_COPY.usage : STRIP_COPY.stopName[k]);
  const kept = (n: number, of: number): string => (n ? `${STRIP_COPY.kept(n, of - n)} ` : '');
  // #6761: a run that asked something neither failed nor stopped.
  if (x.results.some((r) => endingOf(r) === 'asked')) return { tone: 'warn', what: STRIP_COPY.waiting, n: clock, say: '', stopped: false, sub: STRIP_COPY.details };
  // The stop the person asked for: after the set the update finished last, or after the step that ran last. #6724: or inside
  // To add, after the set it added last.
  const cut = x.results.find((r) => r.cut)?.cut;
  const short = x.results.length < x.steps.length || halted || !!cut;
  const early = x.stopped && !!failed && /^⚠\s*stopped before\b/iu.test(failed.headline);
  if (x.stopped && short && !early && (!failed || endingOf(failed) === 'stopped' || (failed.step === 'update' && halted))) {
    // Inside the update when it stopped short of its last set; else after the step that ran last.
    const inside = u && last?.step === 'update' && halted;
    const prior = x.results[x.results.length - 2];
    const after = inside ? (u.done ? x.nameOf(x.run.seen[u.done - 1]) : STRIP_COPY.theCheck)
      : cut ? (cut.after ? x.nameOf(cut.after) : prior ? stepName(prior.step) : STRIP_COPY.theCheck)
        : last ? stepName(last.step) : STRIP_COPY.theCheck;
    const count = u ? STRIP_COPY.updatedOf(u.done, u.total) : x.docs ? tally : clock;
    return { tone: 'warn', what: STRIP_COPY.stoppedAfter(after), n: count, say: toastLine('run-stopped', after, count), stopped: true, sub: `${inside ? kept(u.done, u.total) : ''}${STRIP_COPY.details}` };
  }
  if (failed) {
    // #6014: a stop heard before anything was written ends the step, and is the person's stop, never a failure of the run.
    const earlyStop = x.stopped && endingOf(failed) === 'stopped';
    // #6758: and one heard during the check, before any set, reads as every other stop does: a warning, by what it came after.
    if (early) return { tone: 'warn', what: STRIP_COPY.stoppedAfter(STRIP_COPY.theCheck), n: clock, say: toastLine('run-stopped', STRIP_COPY.theCheck, clock), stopped: true, sub: `${failed.headline.replace(/^⚠\s*(.)/u, (_m, c: string) => c.toUpperCase())}. ${STRIP_COPY.details}` };
    // #6873: a set that failed didn't stop the ones after it, so the run says how many weren't added.
    if (failed.failed) return { tone: 'bad', what: STRIP_COPY.setsFailed(failed.failed), n: clock, say: '', stopped: false,
      sub: `${u ? `${STRIP_COPY.updated(x.results.find((r) => r.step === 'update')?.sets ?? u.done)}. ` : ''}${failed.headline.replace(/^[✓✗⚠]\s*/, '')}. ${short ? STRIP_COPY.notRun(x.steps.slice(x.results.length).map(stepName)) : ''}${STRIP_COPY.details}` };
    // Where it stopped: the set the update was writing, else the step.
    const at = failed.step === 'update' && u && x.run.seen[u.done] ? x.nameOf(x.run.seen[u.done]) : stepName(failed.step);
    return { tone: 'bad', what: STRIP_COPY.stoppedAt(at), n: u ? STRIP_COPY.updatedOf(u.done, u.total) : x.docs ? tally : clock, say: earlyStop ? toastLine('run-stopped', STRIP_COPY.theCheck, clock) : '', stopped: earlyStop,
      sub: `${failed.headline.replace(/^[✓✗⚠]\s*/, '')}. ${u ? kept(u.done, u.total) : ''}${STRIP_COPY.details}` };
  }
  // #4067: the update's count is its own verdict's sets written to (`wroteTo`), the number its headline gives, never
  // the in-place pass's progress, which counts only the sets whose members it writes (a run of 6 sets so counted wrote to 37).
  // #6016: these two are warned when part or all of what their word names was refused, so their own headline stands for it.
  const partly = (r: Result): boolean => !!r.warn && (r.step === 'setup' || r.step === 'cover');
  const said = (h: string): string => h.replace(/^[✓✗⚠]\s*(.)/u, (_m, c: string) => c.toUpperCase());
  const words = x.results.map((r) => (partly(r) ? said(r.headline) : r.step === 'update' && r.usage !== undefined ? STRIP_COPY.usageDrawn(r.usage) : r.step === 'update' ? ((x.icons || x.edits) && !(r.sets ?? u?.done) ? said(r.headline) : STRIP_COPY.updated(r.sets ?? u?.done ?? 0)) : STRIP_COPY.done[r.step]));
  // #3308: each step that had problems says so in its own headline, after the steps; the line is then a warning.
  const problems = x.results.some((r) => r.warn);
  const warned = x.results.filter((r) => r.warn && !partly(r)).map((r) => `${r.headline.replace(/^[✓✗⚠]\s*/, '')}. `).join('');
  // #6801: a set that only got its usage sheet was not updated.
  const wrote = x.results.reduce((k, r) => k + (r.step === 'update' && r.usage === undefined ? r.sets ?? u?.done ?? 0 : 0), 0);
  const whole = x.docs ? STRIP_COPY.docsDrawn : STRIP_COPY.fileUpdated;
  if (missed.size) return { tone: 'warn', what: STRIP_COPY.docsShort, say: toastLine('run-finished', STRIP_COPY.docsShort, 0, clock), stopped: false, n: tally, sub: `${warned}${STRIP_COPY.details}` };
  const what = words.length === 1 && !(x.edits && wrote) ? words[0] : whole;
  const moved = x.loose?.length ? `${STRIP_COPY.changedOutside(x.loose)} ` : '';
  return { tone: problems ? 'warn' : 'ok', what, say: toastLine('run-finished', wrote ? whole : what, wrote, clock, wrote ? x.edits : 0), stopped: false, n: clock, sub: `${words.length > 1 ? `${words.join(', ')}. ` : ''}${warned}${moved}${STRIP_COPY.details}` };
};

/** What `main.ts` lends the Updates drawer of the strip (#3170 part 2; #4992 S4): the strip now, from the run and the clock
 *  (`stripView`), and the run's Stop, "Stop after <set>" (Q3170.4 A). */
export type StatusLend = {
  readonly read: () => StripView;
  readonly stop: () => void;
};
