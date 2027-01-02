/**
 * START'S THREE STEPS (#5484, Q-FR1 A, the owner, 2026-12-24): brand chosen, file set up, components added. What each says and
 * which one has the button, with no DOM (`shell/start-area.ts` draws it).
 *
 * The writes are Update file's own run (`updateFileLend.run`), so Start's button and the Updates drawer's do the same thing,
 * and a run either one starts shows here. What a finished step says it added is what Figma created, as the host counted it
 * (`added` and `pages` on its results), never what the engine would have made.
 */
import type { Origin } from '../provenance';
import type { StepKey, UpdateRun } from './update-file';
import { STARTER_COPY, STARTER_SET } from './starter-set';
import { elapsed } from './status-strip';

/** The pages Set up file makes in an empty file, its dividers aside. Held to the plugin's taxonomy by `test-start-steps.ts`. */
export const SETUP_PAGES = 9;

/** What this window's runs added to the file, and how the last one went if it didn't finish. */
export type StartDone = {
  readonly pages: number; readonly variables: number; readonly styles: number;
  /** How long the run that set the file up took, or null when this window saw none. */
  readonly setUp: string | null;
  readonly sets: number;
  readonly setsTook: string | null;
  /** #7206: how long the runs that added those sets ran, together. */
  readonly setsMs?: number;
  readonly failed: { readonly step: 'setup' | 'sets'; readonly stopped: boolean; readonly why: string } | null;
};
export const NOTHING_DONE: StartDone = { pages: 0, variables: 0, styles: 0, setUp: null, sets: 0, setsTook: null, failed: null };

/** Which of Start's steps a step of Update file's run belongs to; null for one Start doesn't show. */
export const startStepOf = (k: StepKey | null): 'setup' | 'sets' | null => (k === 'setup' || k === 'theme' ? 'setup' : k === 'sets' ? 'sets' : null);

/** A run ended: what Start says of it. `built` is how many sets its queue built, and `ms` how long it ran. #7206: the sets
 *  are counted over every run, so their time is too. */
export const startEnded = (d: StartDone, run: Pick<UpdateRun, 'steps' | 'results' | 'stopping'>, took: string, built: number, ms = 0): StartDone => {
  const mine = run.steps.filter((k) => startStepOf(k));
  if (!mine.length) return d;
  const did = (k: StepKey): boolean => run.results.some((r) => r.step === k && (r.ok || r.warn));
  // #6761: a step that stopped to ask hasn't failed; its question is on screen.
  const left = run.results.some((r) => r.asked) ? undefined : mine.find((k) => !did(k));
  const ended = (at: 'setup' | 'sets'): boolean => mine.some((k) => startStepOf(k) === at) && mine.every((k) => startStepOf(k) !== at || did(k));
  return {
    ...d,
    setUp: ended('setup') ? took : d.setUp,
    sets: d.sets + built,
    setsTook: ended('sets') && built ? (d.setsMs ? elapsed(d.setsMs + ms) : took) : d.setsTook,
    ...(built ? { setsMs: (d.setsMs ?? 0) + ms } : {}),
    failed: left ? { step: startStepOf(left)!, stopped: run.stopping, why: (run.results.find((r) => !r.ok && !r.warn)?.headline ?? '').replace(/^[^\p{L}\p{N}]+/u, '') } : null,
  };
};

export type StartRead = {
  readonly origin: Origin;
  /** What the brand is called, and its color as a hex. */
  readonly name: string;
  readonly color: string;
  /** The file holds the brand's variables and styles. */
  readonly themed: boolean;
  /** How many components the file holds, or null while it hasn't been read. */
  readonly present: number | null;
  readonly total: number;
  readonly done: StartDone;
  /** The run out now: the step it is on, its words, its clock, how far it has got, and Stop's name. */
  readonly running: { readonly step: 'setup' | 'sets'; readonly line: string; readonly clock: string; readonly at: number; readonly of: number; readonly stopping: boolean; readonly stop: string; /** #7206: Stop can cut nothing: the last set, or setting the file up with no step after it. */ readonly last?: boolean } | null;
  /** Why nothing can be written now, or null. */
  readonly off: string | null;
};
export type StepView = {
  readonly key: 'brand' | 'setup' | 'sets';
  readonly state: 'done' | 'now' | 'running' | 'later';
  readonly title: string;
  readonly line: string;
  /** Why the step's last run didn't finish, over its button. */
  readonly failed: string | null;
};

const n = (x: number, one: string, many: string): string => `${x.toLocaleString('en-US')} ${x === 1 ? one : many}`;
const and = (xs: readonly string[]): string => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** Every string is DRAFT for the owner: the approved drawings' words, less how long a step will take, which waits for a
 *  measured rate. */
export const STEPS_COPY = {
  list: 'Three steps to set up this file',
  soFar: 'Your brand so far', yours: 'Your brand',
  brand: 'Brand chosen', change: 'Change it in Theme',
  kept: 'It is kept in this window until the file is set up.',
  setUp: 'Set up this file', settingUp: 'Setting up this file', isSetUp: 'File set up',
  adds: `Adds ${SETUP_PAGES} pages and the brand’s variables and styles.`,
  holds: 'The file has the brand’s variables and styles.',
  add: 'Add components', adding: 'Adding components', added: 'Components added',
  later: (total: number): string => `A starter set of ${STARTER_SET.length}, or any of the ${total}.`,
  choose: 'Choose them myself', see: 'See them in Components',
  has: (k: number): string => `The file has ${n(k, 'component', 'components')}.`,
  running: (line: string, clock: string): string => `${line.replace(/[….]+$/u, '')} · ${clock}. Keep this window open until it finishes.`,
  progress: 'Progress of this step',
  again: 'Try again', updates: 'Open Updates',
  stopped: 'You stopped this. What it had already added is still in the file.',
  failed: (why: string): string => `This didn’t finish${why ? `: ${why}` : ''}. Updates has the details.`,
  another: 'Start another brand', anotherHint: 'From a color, an example, a design.md or this file.',
  show: 'Show', hide: 'Hide', ways: ' the ways to start another brand',
} as const;

const fromOf = ({ origin: o, name, color }: StartRead): string =>
  o.kind === 'example' ? `From the ${name} example.` : o.kind === 'import' ? `From ${o.label}.` : o.kind === 'file' ? 'From this file.' : `From ${color}.`;
const tookOf = (t: string | null): string => (t ? ` Took ${t}.` : '');
/** What setting the file up added, in the file's terms. */
export const addedLine = (d: StartDone): string => {
  const parts = [d.pages ? n(d.pages, 'page', 'pages') : '', d.variables ? n(d.variables, 'variable', 'variables') : '', d.styles ? n(d.styles, 'style', 'styles') : ''].filter(Boolean);
  return `${parts.length ? `${and(parts)} added.` : STEPS_COPY.holds}${tookOf(d.setUp)}`;
};
export const setsLine = (r: Pick<StartRead, 'done' | 'present'>): string =>
  (r.done.sets ? `${n(r.done.sets, 'component', 'components')} added.${tookOf(r.done.setsTook)}` : STEPS_COPY.has(r.present ?? 0));

/** Whether Start draws the steps: the file isn't finished, or was finished in this window. A themed file waits for the read of
 *  what it holds. */
export const stepsShown = (r: Pick<StartRead, 'themed' | 'present' | 'done'>): boolean => !r.themed || r.present === 0 || r.done !== NOTHING_DONE;

export const startSteps = (r: StartRead): { readonly lead: string; readonly steps: readonly StepView[] } => {
  const busy = r.running?.step ?? null;
  const setUp = r.themed && busy !== 'setup' && r.done.failed?.step !== 'setup';
  const added = setUp && !busy && r.done.failed?.step !== 'sets' && (r.done.sets > 0 || (r.present ?? 0) > 0);
  const failed = (k: 'setup' | 'sets'): string | null => (!busy && r.done.failed?.step === k ? (r.done.failed.stopped ? STEPS_COPY.stopped : STEPS_COPY.failed(r.done.failed.why)) : null);
  // #7206: a Stop that was pressed says what it waits for, in place of the set being built.
  const words = r.running ? STEPS_COPY.running(r.running.stopping ? r.running.stop : r.running.line, r.running.clock) : '';
  const count = 1 + Number(setUp) + Number(added);
  return {
    lead: added ? 'This file is set up.' : `${count} of 3 done.${busy ? '' : setUp ? ' The file has your brand.' : r.done.failed ? '' : ' Nothing is in the Figma file yet.'}`,
    steps: [
      { key: 'brand', state: 'done', title: STEPS_COPY.brand, line: `${fromOf(r)}${setUp || busy || r.done.failed ? '' : ` ${STEPS_COPY.kept}`}`, failed: null },
      busy === 'setup' ? { key: 'setup', state: 'running', title: STEPS_COPY.settingUp, line: words, failed: null }
        : setUp ? { key: 'setup', state: 'done', title: STEPS_COPY.isSetUp, line: addedLine(r.done), failed: null }
          : { key: 'setup', state: busy ? 'later' : 'now', title: STEPS_COPY.setUp, line: STEPS_COPY.adds, failed: failed('setup') },
      busy === 'sets' ? { key: 'sets', state: 'running', title: STEPS_COPY.adding, line: words, failed: null }
        : added ? { key: 'sets', state: 'done', title: STEPS_COPY.added, line: setsLine(r), failed: null }
          : { key: 'sets', state: setUp ? 'now' : 'later', title: STEPS_COPY.add, line: setUp ? STARTER_COPY.holds : STEPS_COPY.later(r.total), failed: failed('sets') },
    ],
  };
};

/** The words for a run of Start's that ended well: the finished step and what it added, said once by the panel's own line (and
 *  by Figma's notice when the window is minimized). Null for a run that did more, or less, than Start's steps. */
export const startSaid = (d: StartDone, run: Pick<UpdateRun, 'steps'>, built: number): string | null => {
  if (d.failed || !run.steps.every((k) => startStepOf(k))) return null;
  const setUp = run.steps.includes('theme') && run.steps.includes('setup') ? `${STEPS_COPY.isSetUp}. ${addedLine(d)}` : null;
  const sets = run.steps.includes('sets') && built ? `${n(built, 'component', 'components')} added.${run.steps.length > 1 ? '' : tookOf(d.setsTook)}` : null;
  return setUp || sets ? [setUp, sets].filter(Boolean).join(' ') : null;
};
