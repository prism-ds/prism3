/**
 * WHAT UPDATE FILE'S UPDATE STEP ACTS ON (#4994 PR A): the rules the checklist opens with, moved here out of
 * `update-file.ts` unchanged so the plugin's main thread runs the SAME functions for the agent's `update-file` command
 * (`apps/plugin/src/main.ts` `updateFile`) as the panel runs for its Update file: which sets are due, kept, off or not
 * checked yet, the Usage panels group, the default ticks, the scoped check's sets, which of them the update acts on, and
 * whether it must check again first. One planner, two callers, so a bridge run and a panel run cannot diverge (JOB 129:
 * the panel listed nothing while `update-components` listed 74).
 *
 * Kept apart from `update-file.ts` for the main thread's size: that file's copy (`UPDATE_COPY`) and the component groups
 * it reads would ride along with any import of it (about 20 KB), and `release/main.js` has a ceiling (`size-budget.json`).
 * So this file imports nothing at run time, and reads a catalog only for its ORDER (`CatalogOrder`): the plugin's catalog
 * is `catalogOf(componentDefs)`, in `componentDefs`' order, which is what the main thread passes. `update-file.ts`
 * re-exports every function here, so the shell, `main.ts` and the tests import them as before.
 *
 * Pure: no DOM, no `figma`.
 */

/** #3713 (3 of 4): names as a list: "A", "A and B", "A, B and C", then "A, B and 2 more". Here, not in `update-file.ts`
 *  where Update file uses it, so the plugin's main thread can import it with no DOM type behind it (#4437: its verdict
 *  lines cap their lists with it too). */
export const andList = (names: readonly string[]): string =>
  names.length <= 3 ? names.join(', ').replace(/, ([^,]*)$/, ' and $1') : `${names.slice(0, 2).join(', ')} and ${names.length - 2} more`;

/** #4100: icons left in the file, one entry a reason, each naming its icons, so a brand that maps many published icons
 *  reads as one line. Here, beside `andList`, because the panel's list and the main thread's verdict both read it. */
export const byWhy = (kept: readonly { readonly name: string; readonly why: string }[]): { readonly names: string[]; readonly why: string }[] => {
  const at = new Map<string, string[]>();
  for (const x of kept) at.set(x.why, [...(at.get(x.why) ?? []), x.name]);
  return [...at].map(([why, names]) => ({ names, why }));
};

/** A catalog as these rules read it: its entries' ids, in catalog order. A `Catalog` is one. */
export type CatalogOrder = readonly { readonly id: string }[];
/** The file's reading as these rules read it, structurally: `update-file.ts`'s `FileSets` is one, and so is the plugin's
 *  `file-sets` answer. Written here, not imported, so the main thread's typecheck never reaches the panel's DOM files. */
type ScopeFile = { readonly present: readonly string[]; readonly setUp: boolean; readonly due: Readonly<Record<string, { readonly state: string }>>; readonly unpaneled?: readonly string[]; readonly cover?: 'missing' | 'stale'; readonly setupIncomplete?: readonly string[] };
/** A set as the scoped check reads it, structurally (`CheckedSetView`, the plugin's `CheckedSet`). */
type ScopeCheck = { readonly sets: readonly { readonly def: string; readonly blocked: boolean; readonly themeBlocked?: true }[] };
/** The live recount, as `themeDueOf` reads it (`LiveDue`). */
type ScopeLive = { readonly theme: boolean; readonly error: string | null };

export type HandEditChoice = 'keep' | 'overwrite' | 'accept';
/** The checklist's ticks: each item, each due set, and what the update does with hand edits. The add queue has no tick
 *  (Q3129.7 A): a queued set runs. */
export type Ticks = {
  readonly setup: boolean; readonly theme: boolean; readonly guides: boolean;
  /** #3137 Q3137.1 A: the Usage panels group's one tick. */
  readonly panels: boolean;
  /** #4876: the Specs row's tick, listed while a kept spec is to draw or behind (`specRunOf`); on until held. */
  readonly specs: boolean;
  /** #5415: the Cover row's tick, listed once a cover is added in Docs and while it is to draw or behind. */
  readonly cover: boolean;
  readonly update: ReadonlySet<string>; readonly handEdits: HandEditChoice;
  /** #3421 (Q39 A): each Kept edits set's own choice, by def; a set not named keeps its edits (`keep`) and is not run.
   *  #5252 (the owner, 2026-12-10): a due set with hand edits keeps its own choice here too, its row's select; a due set
   *  runs by its tick in `update`, whatever its choice. `handEdits` is then the choice for every set not named. */
  readonly kept: ReadonlyMap<string, HandEditChoice>;
};

/** The sets the ledger reads as due (Q2909.8 A), in catalog order. */
export const dueSetsOf = (catalog: CatalogOrder, f: ScopeFile): string[] => catalog.filter((e) => f.present.includes(e.id) && f.due[e.id]?.state === 'due').map((e) => e.id);
/** #3421 (Q39 A): the sets whose last update kept hand edits over changes the plan makes, in catalog order. Listed under
 *  Kept edits until an update overwrites those edits or accepts them as the baseline. */
export const keptSetsOf = (catalog: CatalogOrder, f: Pick<ScopeFile, 'present' | 'due'>): string[] => catalog.filter((e) => f.present.includes(e.id) && f.due[e.id]?.state === 'kept').map((e) => e.id);
/** #2956 (owner decisions 2026-11-17): the sets whose updates are off, in catalog order. Update file leaves them as they
 *  are, so they are never due and never counted; each is listed under Updates off with "Turn updates back on". */
export const offSetsOf = (catalog: CatalogOrder, f: Pick<ScopeFile, 'present' | 'due'>): string[] => catalog.filter((e) => f.present.includes(e.id) && f.due[e.id]?.state === 'off').map((e) => e.id);

/** #3421: the Kept edits sets a choice other than Keep sends to the update step, in catalog order of `kept`. */
export const keptRunOf = (t: Pick<Ticks, 'kept'>, kept: readonly string[]): string[] => kept.filter((id) => (t.kept.get(id) ?? 'keep') !== 'keep');

/** The sets the file holds that the ledger has no entry for, in catalog order: only the full check can tell. */
export const unrecordedOf = (catalog: CatalogOrder, f: ScopeFile): string[] => catalog.filter((e) => f.present.includes(e.id) && (f.due[e.id]?.state ?? 'unrecorded') === 'unrecorded').map((e) => e.id);

/** #3137 Q3137.1 A: the sets the Usage panels group lists, in catalog order: the file's sets with no usage panel, less
 *  the Due sets (`furnishUpdate` draws a Due set's panel) and the queue (its build draws the panel). Empty while
 *  Documentation has panels off, which the host says by sending no list. */
export const panelSetsOf = (catalog: CatalogOrder, f: (Pick<ScopeFile, 'present' | 'unpaneled'> & Partial<Pick<ScopeFile, 'due'>>) | null, queue: readonly string[] | null = null): string[] => {
  if (!f?.unpaneled?.length) return [];
  const due = new Set(Object.entries(f.due ?? {}).filter(([, d]) => d.state === 'due').map(([id]) => id));
  return catalog.filter((e) => f.unpaneled!.includes(e.id) && f.present.includes(e.id) && !due.has(e.id) && !queue?.includes(e.id)).map((e) => e.id);
};

/** #3467 (Q3 A): the Set up file row, while it is listed: `missing` on a file that is not set up (Q668 A), `incomplete` on
 *  a set-up one that lacks something setup owns. */
export const setupRowOf = (f: Pick<ScopeFile, 'setUp' | 'setupIncomplete'>): 'missing' | 'incomplete' | null =>
  !f.setUp ? 'missing' : f.setupIncomplete?.length ? 'incomplete' : null;

/** #5402: THE QUEUE'S ROWS THAT COME FROM THE FILE'S READ, LISTED IN ONE PLACE. The drawer draws its groups from this and
 *  the agent's `update-file` answers its `groups` from it, so a row added here reaches both. Beside it, each also lists the
 *  add queue as the file holds it, Theme (`themeDue`), and the style guides (`guidesRunOf`). `due` still holds the sets the
 *  check then reads as blocked (`blockedDueOf`). */
export const queueListOf = (catalog: CatalogOrder, f: ScopeFile, queue: readonly string[] | null) => ({
  setup: setupRowOf(f), due: dueSetsOf(catalog, f), kept: keptSetsOf(catalog, f), off: offSetsOf(catalog, f),
  notChecked: unrecordedOf(catalog, f), panels: panelSetsOf(catalog, f, queue), cover: f.cover ?? null,
});

/** #3422 Q44 A: whether the file's variables differ from the brand the panel holds, as the live recount last said. False
 *  before its first answer and when it could not read the file. The badge counts Theme on it, and Theme opens ticked on it,
 *  so the two agree. */
export const themeDueOf = (live: ScopeLive | null): boolean => !!live && !live.error && live.theme;

/** #4762 (owner decisions, 2026-12-02): the Style guides row opens ticked whenever it is listed, that is while the step
 *  would draw a table (`guides`, `guidesRunOf`'s count): a queued table runs as a queued set does, and a stale one opens
 *  ticked as a Due set does. Not listed, never ticked, so a first run with nothing added draws none. */
export const guidesTickedOf = (guides: number | null): boolean => guides !== null && guides > 0;

/** The ticks the checklist opens with (Q2909.2 A, Q2909.8 A, Q3129.10 A): every due set, keeping hand edits; the theme
 *  only when the file's variables differ from the brand (#3422 Q44 A, `themeDueOf`, which supersedes Q2909.2 A's
 *  always-ticked theme); on a file that is not set up, the setup and the theme; the style guides while listed
 *  (`guidesTickedOf`, #4762), a file not set up included. No set is queued for it:
 *  the queue is the file's (#3129), so a fresh file starts with nothing to add until Add all or Components. */
export const defaultTicks = (catalog: CatalogOrder, f: ScopeFile, queue: readonly string[] | null = null, live: ScopeLive | null = null, guides: number | null = null): Ticks => {
  const fresh = !f.setUp;
  return { setup: fresh, theme: fresh || themeDueOf(live), guides: guidesTickedOf(guides), panels: panelSetsOf(catalog, f, queue).length > 0, specs: true, cover: !!f.cover, update: new Set(dueSetsOf(catalog, f)), handEdits: 'keep', kept: new Map() };
};

/** Whether the scoped check's reading of a set lets the run update it: not blocked; or (#3421) blocked only by variables
 *  or styles the brand's Theme writes, in a run whose Theme step goes first. */
const runnable = (c: ScopeCheck['sets'][number], theme: boolean): boolean => !c.blocked || (theme && !!c.themeBlocked);
/** #3713 (2 of 4): the Due sets the check's answer reads as blocked for this run, in the order given: listed apart under
 *  Can't update yet, with no tick, since the run would leave them anyway. A set only Theme blocks is not among them while
 *  Theme is ticked (#3421). Empty before the answer: until then every Due set is listed, ticked. */
export const blockedDueOf = (ids: readonly string[], check: ScopeCheck | null, theme: boolean): string[] =>
  check ? ids.filter((id) => { const c = check.sets.find((x) => x.def === id); return !!c && !runnable(c, theme); }) : [];
/** What the scoped check says of the ticked sets the update would act on: the ones it read and did not block, and
 *  (#3421) with Theme ticked, the ones only Theme's variables and styles block. The run checks those again after Theme. */
export const updatableOf = (t: Ticks, check: ScopeCheck): string[] =>
  [...t.update].filter((id) => check.sets.some((c) => c.def === id && runnable(c, t.theme)));
/** #3421: whether the update step must check its sets again before it applies: it covers other sets than the check read,
 *  or a set the check read as blocked only until Theme writes what it needs. */
export const recheckFirst = (defs: readonly string[], checkedFor: readonly string[] | null, check: ScopeCheck): boolean =>
  checkedFor === null || defs.length !== checkedFor.length || !defs.every((id) => checkedFor.includes(id))
    || defs.some((id) => check.sets.some((c) => c.def === id && c.blocked));

/** #3137 Q3137.2 A: the update step's defs: the ticked Due sets and, while the Usage panels tick is on, the panel sets,
 *  each one the scoped check read and did not block. */
export const updateDefsOf = (t: Ticks, check: ScopeCheck, panelSets: readonly string[], kept: readonly string[] = []): string[] =>
  [...new Set([...updatableOf(t, check), ...(t.panels ? panelSets.filter((id) => check.sets.some((c) => c.def === id && !c.blocked)) : []),
    // #3421 (Q39 A): a Kept edits set given Overwrite or Accept as baseline, as the check read it.
    ...keptRunOf(t, kept).filter((id) => check.sets.some((c) => c.def === id && runnable(c, t.theme)))])];

/** #4809, #5006: whether the update's Usage panels wait on the template: usage panels are added (`panels`), the file has
 *  no `_Doc-block` and lacks some of the sets it is made from (`docBlockLacks`), and the update would draw the Usage
 *  panels group's sets (`panelDefs`). The panel's Update file then builds those sets first (`panelsFirstOf`); the
 *  agent's `update-file` runs no sets step, so it leaves the group out and names `build-components` (owner decision,
 *  2026-12-17). One rule, so the two cannot disagree on when. */
export const panelsWaitOf = (f: { readonly docBlockLacks?: readonly string[] } | null, panels: boolean, panelDefs: readonly string[]): boolean =>
  panels && panelDefs.length > 0 && !!f?.docBlockLacks?.length;

/** #3137: the sets the scoped check reads as the checklist opens: the Due sets and, while ticked, the panel sets. */
export const checkScopeOf = (due: readonly string[], t: Pick<Ticks, 'panels'> & Partial<Pick<Ticks, 'kept'>>, panelSets: readonly string[], kept: readonly string[] = []): string[] =>
  [...new Set([...due, ...(t.panels ? panelSets : []), ...(t.kept ? keptRunOf({ kept: t.kept }, kept) : [])])];
