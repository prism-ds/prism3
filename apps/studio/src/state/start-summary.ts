/**
 * START IN A FILE THAT IS SET UP (#5484, Q-FR4 A, the owner, 2026-12-24): the file's summary, which is what a teammate needs:
 * the brand, how many components, whether it is up to date, and the last update. What each says, with no DOM
 * (`shell/start-area.ts` draws it). Every string is DRAFT, from the approved drawing.
 */
export type SummaryRead = {
  /** What the file's brand is called, and its color as a hex. */
  readonly name: string;
  readonly color: string;
  /** How many components the file holds, of how many Prism3 has. */
  readonly present: number;
  readonly total: number;
  /** What Updates would change, the count on its button; null until the file has been compared. */
  readonly due: number | null;
  /** The last run that changed the file, from its History; null when it holds none. */
  readonly last: { readonly at: string; readonly by: string; readonly you: boolean } | null;
};

export const SUMMARY_COPY = {
  lead: 'This file is set up.',
  brand: 'The brand in this file',
  inFile: 'components in this file',
  upToDate: 'Up to date', checked: 'checked just now',
  checking: 'Checking…', comparing: 'comparing the file',
  toUpdate: (n: number): string => `${n} to update`, inUpdates: 'listed in Updates',
  today: 'Today',
  updatedBy: (who: string): string => `last updated, by ${who}`,
  reach: 'Changes you make in Prism3 reach the file only when you update it.',
  change: 'Change the brand', changeLine: 'Colors, type, shape and motion.', theme: 'Theme',
  another: 'Start another brand', anotherLine: 'From a color, an example, a design.md or this file.', show: 'Show', hide: 'Hide', ways: ' the ways to start another brand',
  add: 'Add components', addLine: (n: number): string => (n === 0 ? 'Every component is in the file.' : `${n} more ${n === 1 ? 'is' : 'are'} ready to add.`), components: 'Components',
} as const;

export type Stat = readonly [value: string, line: string];
const day = (at: Date, now: Date): string => (at.toDateString() === now.toDateString() ? SUMMARY_COPY.today
  : at.toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) }));

/** The summary's figures, left to right. A file with no History has no last update to name, so that figure is left out. */
export const summaryStats = (r: SummaryRead, now: Date): readonly Stat[] => {
  const state: Stat = r.due === null ? [SUMMARY_COPY.checking, SUMMARY_COPY.comparing]
    : r.due === 0 ? [SUMMARY_COPY.upToDate, SUMMARY_COPY.checked] : [SUMMARY_COPY.toUpdate(r.due), SUMMARY_COPY.inUpdates];
  const at = r.last ? new Date(r.last.at) : null;
  const last: Stat[] = r.last && at && !Number.isNaN(at.getTime()) ? [[day(at, now), SUMMARY_COPY.updatedBy(r.last.you ? 'you' : r.last.by)]] : [];
  return [[`${r.present} of ${r.total}`, SUMMARY_COPY.inFile], state, ...last];
};

/** The newest run that changed the file, of those History holds and the one this window ran. A failed run changed nothing
 *  it can vouch for, so it is passed over. */
export const lastChange = (kept: readonly { readonly at: string; readonly by: string; readonly kind: string }[], you: string, here: string | null): SummaryRead['last'] => {
  const all = [...kept.filter((r) => r.kind !== 'bad').map((r) => ({ at: r.at, by: r.by, you: !!you && r.by === you })), ...(here ? [{ at: here, by: you, you: true }] : [])];
  return all.sort((a, b) => b.at.localeCompare(a.at))[0] ?? null;
};
