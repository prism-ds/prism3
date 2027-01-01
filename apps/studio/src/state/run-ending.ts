/**
 * HOW A RUN, OR ONE OF ITS STEPS, ENDED (#6615, #6761, #6724, #6729; owner decision A, 2026-12-31: Updates says "Failed"
 * only when something failed).
 *
 * This is the one place that says what counts as a failure. Update file's run (`update-file.ts`, its words in
 * `status-strip.ts`) and History's rows (`shell/activity.ts`) both ask it; neither reads a failure off `ok` or a headline
 * by itself.
 *
 * Only `failed` is a failure. A run that stopped to ask the person something is `asked`. A Stop the person pressed is
 * `stopped`. An agent's command the plugin declined before writing anything is `refused`: the person did nothing and lost
 * nothing. The same refusal of the person's own press is `failed`, since what they asked for didn't happen.
 *
 * Pure: no DOM, no store.
 */
export type Ending = 'done' | 'warned' | 'failed' | 'stopped' | 'asked' | 'refused';

/** What a verdict says of itself. `warn`: not clean, though it did all it was asked. `failed`: how many of the things asked
 *  for failed, where the write says so as data. `asked`: the host wrote nothing and asked the person something. `declined`:
 *  the host declined it before writing anything. `cut`: the person's Stop left it short with nothing failed. */
export type Judged = {
  readonly ok: boolean;
  readonly headline?: string | null;
  readonly warn?: boolean;
  readonly failed?: number;
  readonly asked?: boolean;
  readonly declined?: boolean;
  readonly agent?: boolean;
  readonly cut?: unknown;
};

/** The headline the plugin's writers give a run that stopped where a Stop asked it to. */
const STOPPED = /^⚠\s*stopped\b/iu;

export const endingOf = (v: Judged): Ending => {
  if (v.ok) return 'done';
  if (v.agent && (v.declined || v.asked)) return 'refused';
  if (v.asked) return 'asked';
  if (v.failed) return 'failed';
  if (v.cut || STOPPED.test(v.headline ?? '')) return 'stopped';
  return v.warn ? 'warned' : 'failed';
};
