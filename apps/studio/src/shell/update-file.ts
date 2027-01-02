/**
 * Updates (#4992 S1, the owner's direction B of #4932; plugin only): the top bar's Updates button and the drawer it opens
 * on the window's right edge, beside the page, with two tabs, Queue and Clean up. Until S1 this was Update file's dialog
 * (#2909 IA v2 phase 1, Q668 A, Q2909.2 A, Q2909.5 A); its data, its checks and its run are unchanged: only where it is
 * drawn and how an item leaves the run changed.
 *
 * THE BUTTON (#5866, owner decisions, 2026-12-22). The bar's one black button: "Updates", then N in a solid circle while N
 * items are counted (the badge's live recount, below). It opens and closes the drawer, and says so (`aria-expanded`). It
 * says what waits for the person and nothing else: a run, theirs or an agent's, changes nothing it draws (the rail shows
 * the run); only its name follows the run. A run that finished, or that the person stopped, is said by a toast
 * (Q5866.10 A, 2026-12-24). A failure, or a run that left something to look at, takes the count's place until it is seen.
 *
 * THE DRAWER (#5198 slice 1, owner 2026-12-09: reverses S1's "beside the page"). An overlay about 540 wide on the window's
 * right edge, over a scrim that dims the page; the page is no longer pushed. Below 604px it is the window less the left
 * rail, so it still covers the page at the narrow tier. The page under the scrim takes no pointer and no focus (it is
 * `inert` while the drawer is open), so the drawer is a modal dialog named "Updates": Tab stays in it, and Escape, a press on the scrim, Cancel and the head's
 * sidebar control close it. Focus moves into it as it opens (to the selected tab) and back to the button as it closes.
 * A repaint keeps focus on the same control (`data-key`) and the body's scroll position on the same tab (#3082).
 *
 * QUEUE (#5198 slice 1: Figma's Publish dialog). A master checkbox, "In this update (12 of 15)", mixed between; then
 * small group labels and 40px rows, each a checkbox, its tile (slice 3: the component's own drawn glyph, `tileOf`), the name, one
 * muted line and a plain status word on the right. "Can't update (n)" heads the list, above the master (the sets the check blocks, #3713,
 * #5011, each with its reason); then File (Set up file), Theme (its chevron a placeholder for slice 2's slide-over),
 * Components (the add queue, #3129; the due sets, Q2909.8 A; Kept edits with their choice, #3421; the sets not checked
 * yet) and Docs (the Usage panels group, #3137; the Style guides row, #4762). "Unchanged (n)" and "Updates off (n)"
 * (#2956) are closed disclosures at the end. Unchecking a row holds it: it stays in its group, dimmed, as "Held · stays
 * for a later update", and this run leaves it. A queued set held stays in the file's queue; Remove from queue, in a
 * component row's ⋯, writes the queue without it, as Components' boxes do. A due row's ⋯ holds Turn off updates (#2956).
 * Theme and Docs rows have no ⋯. Every rule the checklist had holds (`state/update-file.ts`): the first read and the
 * scoped check as the drawer opens, a Theme check reading the file again in place (#3023 Q701 B, #3713), the hand-edit
 * choice (#3083) and the library callout (#3711, #4481). The foot is sticky: "Updating 12 of 15 changes", then Cancel
 * and Update file.
 *
 * EMPTY (board B6): "Nothing queued", where items come from, then the last check: Theme's state, the sets up to date or
 * out of date, anything left out, and Check again, which reads the file again. Update file is disabled; the button keeps
 * its place with no count.
 *
 * A RUN (#4992 S2, board B2): Update file starts the steps (`main.ts`) and the drawer stays open: the Queue becomes the
 * list it checked out, each row done, running or waiting, the running row with its own progress where its step counts
 * its work, and a head that counts the rows done and the run's clock. Stop (the run's own, `lend.stop`) takes Update
 * file's place, and focus moves to it. The top bar's button is named "Updates, updating, 3 of 7 done". A polite line names
 * each row as it starts, while the drawer is open (Activity says the run's start and end, #4219). When the run ends the
 * Queue is read afresh; History says how it went (S4).
 *
 * THE RAIL (#4992 S3, boards B3 and B11): while a run goes, the head's sidebar control (#5198 slice 1; the foot's Collapse
 * is gone, Stop is alone there) folds the drawer into a narrow rail
 * on the same edge, the left rail's width, and the page takes back the rest. The rail is a region named "Updates": Expand
 * (the collapse control's mirror) at its top, a ring filled by the rows done with the count inside it, the row running
 * now and the run's clock written down the rail, and Stop (the run's own, as in the foot) at its foot. Its own polite line
 * names each row as it starts, never the row already said in the drawer; only one of the two lines exists at a time.
 * Focus goes to Expand as the drawer collapses, and to the head's sidebar control as Expand opens it again. The run's end takes the rail
 * away, after a moment (#5823, below; the receipt is S4), and focus in it goes to the Updates button. The button opens the drawer from the rail.
 *
 * ANY RUN, WHENEVER THE DRAWER IS CLOSED (#5823, owner decision, 2026-12-22). It replaces S3's and #5198 slice 1's rule that
 * only the sidebar control brings the rail, and S5's (B8) that an agent's run moves the button alone. A run that starts
 * with the drawer closed brings the rail by itself once it has gone `RAIL_WAIT_MS`, so a short one never flashes it, and
 * focus stays where it is; closing the drawer during a run, however it is closed, leaves the rail at once. A run is Update
 * file's, an agent's write (`agent`) or a person's other write (`own`): the rail shows each the same way, a ring by its
 * count, or its track alone where it sends none, and Stop where it has a safe place to stop. The full drawer never opens
 * by itself. The rail stays `RAIL_LINGER_MS` after the run ends, as it last read, its clock still and its Stop unavailable,
 * and a run that starts in that time takes it over with no wait, so runs one after another show one rail: the page keeps
 * its width and focus in the rail stays (owner decision, 2026-12-22). Only then does the rail go, and focus in it goes to
 * the Updates button. The read after open (#5190) is not a run: it still takes the rail only from the sidebar control.
 * The minimized strip (#2949, `agent-link-ui.ts`)
 * shows how many rows are done and the row running now (`watchUpdateRun`).
 *
 * WHAT IS COUNTED (Q2909.8 A, #3081 Q810 A): the button's count is the badge's live recount (`badgeParts`), which never
 * runs the full check; its name splits it (Q3129.11 A). The Queue tab and Update file count the opening's own rows
 * (`queueItemsOf`).
 *
 * CLEAN UP: as it was (Q668 A, #3137 Q3137.7 A, #4878, #4927): the preview runs as the tab opens and writes nothing; one
 * Remove runs every removal one after another (`advance`). Its tab counts what Remove would remove once the preview is in.
 *
 * THE DONE RECEIPT (#4992 S4, board B4): when the run ends, the rows it checked out stay in the Queue tab as its receipt,
 * each with how it went (Added, Updated, Applied, Set up, Drawn; Failed, With problems; Not run), under the run's verdict,
 * the rows done and how long it took. "Show in History" opens the run's row in History; Done takes the receipt away and
 * shows the Queue, read afresh. Closing the drawer after the receipt was seen takes it away too.
 *
 * UNSEEN (#4992 S4, board B12; #5866): a run that ends while the receipt is not in view (the drawer closed, in the rail, or
 * on another tab) is said by a toast (`toast.ts`), or, when it failed or left something to look at, by the top bar's
 * button, in the count's place, until the drawer is opened on it. A result History holds that nobody has seen (an agent's,
 * Draw specs) does the same (`Activity.state`), until History shows it; of two, the worse is drawn. It also marks the History tab (#5824, owner decision, 2026-12-22, which replaced
 * S4's opening on History: every opening shows the Queue).
 *
 * HISTORY (#4992 S4): Activity, as the drawer's third tab (`activity.ts` draws its rows). The full-width bar at the
 * frame's foot, and the status strip in it, are gone; the read after open and an agent's Capture baseline or Adopt head
 * the Queue instead (`reading`; History too until #5824), and the strip's polite line stays beside the top bar (`status`).
 *
 * It names no legacy repaint tier (`test-shell-imports.ts`): it reads through `lend.read` and repaints on the host topics.
 * Every string is a DRAFT placeholder (Q2909.10 A), in `UPDATE_COPY`.
 */
import { runStoppedClean } from '../state/run-ending';
import { subscribe } from '../state/store';
import { rtlEntry, type Catalog } from '../state/component-catalog';
import { displayNameOf, groupsOf, GROUPS_COPY, inListOrder, isPrivate, neededOf, sentenceCase } from '../state/component-groups';
import { themeChoiceOf, sizesKey, sizesOfferFor, offRowsOf, waitsForTheme, awaitingRead, badgeParts, badgeSum, notesAfter, choicesOf, chosenOf, replaceOnly, waitsUnchecked, blockedDueOf, blockedReason, goWhyOf, checkScopeOf, editsByVariant, EDITS_INLINE, unlistOf, defaultTicks, dueSetsOf, guidesTickedOf, listedTicks, specRunOf, themeDueOf, themeFontsLine, themeMatchesOf, newSetsOf, keptChoicesOf, DOCS_PICKS, NO_PICKS, cleared, pickedOf, picksAfter, picksOver, ticksUsed, ticksWith, unrecordedOf, withPick, type Picks, libraryChangesOf, queuedOf, queueItemsOf, queueListOf, recheckFirst, setupOfferedOf, stepOf, stepsOf, updateDefsOf, cleanItemsOf, cleanCountsOf, cleanRemovalOf, cleanConsequenceOf, CLEAN_GROUPS, PANELS_INLINE, STEP_TITLE, UPDATE_COPY, byWhy, retireKey, masterOf, statusWordOf, themeDetailShown, themeSummaryOf, type ThemeStyleKind, type CleanItem, type CleanTile, type CollectionKind, type RowRunState, type RunNow, type FileSets, type DroppedChoice, type HandEditChoice, type BadgeParts, type LiveDue, type StepKey, type Ticks, type UpdateRun, SET_STATUS_WORD, versionWords } from '../state/update-file';
import { brandChangeLines } from '../state/file-brands';
import { shownName } from '../state/brand-input';
import { fromAgent } from '../state/agent-setup';
import { STARTER_COPY, starterToAdd } from '../state/starter-set';
import type { CheckedSetView, IconOfferView, MovesView, SizesOfferView, ThemeEditChoice, ThemeEditsView } from '../write-adapter';
import type { StripView } from '../state/status-strip';
import { HISTORY_COPY, RUN_COPY, type Activity, type HistoryState, type Kind, type UnseenWrite, type UpdateReading, historyWords } from './activity';
import { mountToast } from './toast';
import { segment } from './style-guides';
import type { KeptRow } from '../../../plugin/src/history-record';
import type { HostSession, UpdateProgress } from '../state/host-session';
import type { OutputChoice } from '../../../plugin/src/output-choice';
import type { PruneGroups, PruneHold, SetResult } from '../../../plugin/src/messages';
import type { ThemeDetail, ValueKind } from '../../../plugin/src/theme-detail';
import { armEnter, entering, glyph, h, holdInert, holdPressed, hook, keepSpins, marked, drawInto, tileGlyph, trapTab, unmarked, type Glyph } from './dom';
import { ROW_TILES, type BrandInput, type RowTileName } from '@prism3/engine';

export type UpdateFileLend = {
  /** #5484: whether the page on screen is Start, drawing its steps. */
  readonly onStart?: () => boolean;
  readonly read: () => {
    /** The file's sets and setup state, as the host last answered; `null` before the first answer. */
    readonly fileSets: FileSets | null;
    /** #3081 Q810 A: the badge's live recount against the panel's brand, or null before its first answer (and on the
     *  web, and after a failed restore, where nothing is asked). */
    readonly liveDue: LiveDue | null;
    /** #6065: the brand changed since `liveDue` was counted, and the count that covers it hasn't answered yet. */
    readonly counting: boolean;
    /** #6738: a number that changes each time the brand or the file's theme moves, so a count taken before is out of date. */
    readonly moves: number;
    readonly catalog: Catalog;
    /** The run that is out, or null. */
    readonly run: UpdateRun | null;
    /** The last run that ended on a failed step, with the step and its words, until the next run; else null. */
    readonly stopped: { readonly step: StepKey; readonly headline: string; /** #6873: To add tried every set, and this many failed. */ readonly failed?: number } | null;
    /** #6615: the run that ended on a question still waits for its answer. */
    readonly waits: boolean;
    /** Why Update file cannot run now (the file's brand did not restore), or null. */
    readonly off: string | null;
    /** #6646: no brand is chosen (`none`), or the host hasn't said yet (`reading`): the Queue lists and runs nothing. */
    readonly noBrand: 'none' | 'reading' | null;
    /** #6631: how many brands have been loaded over the working one; a change forgets what the person chose here. */
    readonly brandLoads: number;
    /** The file's saved brand, where the panel holds it: a brand Update file stops writing is named from it (Q-AM2 A). */
    readonly savedBrand?: BrandInput | null;
    /** #6310 (Q-AG7 A): the brand on screen, when an agent put it there. */
    readonly agentBrand?: { readonly name: string; readonly color: string } | null;
    readonly prune: {
      readonly busy: false | 'preview' | 'delete';
      readonly preview: { readonly count: number; readonly summary: string; readonly groups?: PruneGroups } | null;
      readonly verdict: { readonly ok: boolean; readonly applied: boolean; readonly count: number; readonly summary: string; readonly kept?: readonly string[] } | null;
    };
    /** The style guide's retired tables (Q412 A), and whether their removal is out. */
    readonly retired: readonly { readonly id: string; readonly name: string; readonly unrecorded?: true }[];
    /** #5411: with Docs' style guides on None, the drawn tables nobody has changed. */
    readonly guidesOff?: readonly { readonly id: string; readonly name: string; readonly why?: 'edited' | 'unchecked' }[];
    readonly cleanupBusy: boolean;
    /** #6015: why the last removal of tables left some or all of them, or null. */
    readonly cleanupFailed?: string | null;
    /** #4480 (Q2 A), #4762: how many tables the Style guides step will draw (`guidesRunOf`: the tables Docs' add action
     *  queued that the file lacks, and the drawn tables a run would redraw), over the file's tables as the host last listed
     *  them; null until the host has listed them. The row is listed, and ticked, while it is above zero. */
    readonly guides: number | null;
    /** #4882: the style guides' tables as last listed: another object once the host has listed them again. */
    readonly guidesRead?: object | null;
    /** #7203: what the run's step kept of somebody's own, said on its finished row. */
    readonly keptOf: (step: StepKey) => string | null;
    /** #4882: the components whose usage sheet alone is behind (`usageSheetsOf`), which Docs' Update file updates. */
    readonly usageSheets?: readonly string[];
    /** Q2909.8 A: the background pass's hand edits by set, and the scoped check's last answer (`pending` while out). */
    readonly handEdits: ReadonlyMap<string, { readonly members: number; readonly edited: number; readonly edits: string }>;
    /** #6631: the hand-edit choices the last run dropped, by def. */
    readonly dropped: ReadonlyMap<string, DroppedChoice>;
    readonly updateCheck: { readonly previewHash: string; readonly sets: readonly CheckedSetView[]; readonly error: string | null;
      /** #5011: the defs the check refused (two or more sets of a name), and why. */
      readonly refused?: readonly { readonly def: string; readonly reason: string }[];
      /** #4100: the icons nothing builds any more. */
      readonly retire?: IconOfferView; readonly sizes?: SizesOfferView;
      /** #6636: the sets an update also moves to their pages. */
      readonly moves?: MovesView } | 'pending' | null;
    /** #3302 Q3302.1–.3 A: while the check is pending, how far it has got; null until every set is found. */
    readonly updateProgress: UpdateProgress | null;
    /** #3129 Q833 A: the file's add queue, as the host last read it or the panel last wrote it; null before the host has
     *  said. */
    readonly queue: readonly string[] | null;
    /** #3308 (Q3308.3 A): whether Documentation has the usage panels on for this file. */
    readonly panels: boolean;
    /** #3170 Q3170.2 A: a due set's state in the run out (`rowState`): Updating, Updated, or null while not reached. */
    readonly rowState: (id: string) => 'updating' | 'updated' | null;
    /** #3170 Q3170.4 A: the run's Stop, "Stop after <set>", as the status strip words it; null with no run. */
    readonly stopLabel: () => string | null;
    /** #6714: on the run's last item, why Stop is unavailable; null while it still has something to skip. */
    readonly stopLast: () => string | null;
    /** #4992 S2: what the run out is doing now (`RunNow`), or null with no run. */
    readonly runNow: () => RunNow | null;
    /** #3137 Q3137.7 A: Documentation has the usage panels off, as the host last said; and Clean up's panels item. */
    readonly panelsOff: boolean;
    /** #4876: Docs' choice of components for specs (null until the host says), and every component it can name. #5411:
     *  on None, the drawn specs, as `panelsClean`. */
    readonly specsKept?: OutputChoice | null; readonly leads?: readonly string[]; readonly specsClean?: HostSession['specsClean']; readonly earlierClean?: HostSession['earlierClean'];
    /** #4882: Docs › Cover as kept, and, on None, the drawn cover, as `panelsClean`. */
    readonly coverKept?: boolean | null; readonly coverClean?: HostSession['coverClean'];
    readonly panelsClean: { readonly busy: false | 'count' | 'remove'; readonly count: { readonly drawn: number; readonly removable: number;
      readonly sets?: readonly { readonly set: string; readonly name: string; readonly n: number }[] } | null;
      /** #6015: the last removal, with why it failed; and why the last count did. */
      readonly verdict?: { readonly removed: number; readonly error: string | null; readonly failed?: number } | null; readonly unread?: string | null };
    /** #2956: the last "Turn off updates" / "Turn updates back on" the host could not write, and why; null otherwise. */
    readonly updatesOffError: { readonly def: string; readonly off: boolean; readonly error: string } | null;
    /** #4992 S4 (B4): the last run, once it has ended, as History draws it (each step's state), and each added set's
     *  build result: null until a run has ended. */
    readonly ended?: RunEnd | null;
    /** #6801: what Docs' Update file is about to draw, by row, and (#4882, Q-DX7 A) why a row of the last one did not. */
    readonly docs?: { readonly due: () => readonly { readonly output: 'guides' | 'usage' | 'specs' | 'cover'; readonly name: string; readonly what: string }[];
      readonly why: (output: 'guides' | 'usage' | 'specs' | 'cover') => string | null;
      /** #6801: the last run was to draw this row and didn't, whatever its step's verdict let it go on. */
      readonly missed: (output: 'guides' | 'usage' | 'specs' | 'cover') => boolean;
      /** #6865: what the run said a row it did draw is short of, or null. */
      readonly noted: (output: 'guides' | 'usage' | 'specs' | 'cover') => string | null };
    /** #4992 S5 (boards B8–B10): the agent's write out now, or null (and on the web). */
    readonly agent?: AgentRunView | null;
    /** #5484: the layers a Show in Figma found no longer in the file. */
    readonly layersGone: readonly string[];
    /** #678: the variables and styles somebody changed: null where the host can't tell, absent before it has read them. */
    readonly themeEdits?: ThemeEditsView | null;
    /** #5823: a person's write out now that is not Update file's run, or null. */
    readonly own?: AgentRunView | null;
  };
  /** #2956 (owner decisions 2026-11-17): turn the set's updates off (`off`) or back on (`updates-off`); `theme` is Theme's
   *  tick, which picks the brand the read that follows measures against. */
  readonly setUpdatesOff: (def: string, off: boolean, theme: boolean) => void;
  /** #5484: select a layer in Figma and bring it into view (`select-layers`). */
  readonly showLayer: (id: string) => void;
  /** #5866 (Q5866.10 A): the endings nobody has seen yet, for their cards, and what their buttons open. Null once seen. */
  readonly unseen: (run: { readonly kind: Kind; readonly stopped: boolean; readonly docs: boolean; readonly verdict: string; readonly edits: number } | null, write: UnseenWrite | null,
    open: { readonly result: () => void; readonly history: () => void }) => void;
  /** #3137 Q3137.7 A: count the drawn usage panels (`confirm` false), or remove the unedited ones (`panels-clean`). */
  readonly panelsClean: (confirm: boolean, hold?: readonly string[], of?: 'specs' | 'earlier' | 'cover', /** #4488: the drawings in Earlier docs to remove. */ take?: readonly string[]) => void;
  /** #3129: queue `ids` in the file (`on`), or take them out (`add-queue`). `add`: Components' own add (#4940); Update
   *  file's writes never pass it, so they show no add notice. */
  readonly queueSets: (ids: readonly string[], on: boolean, add?: boolean) => void;
  /** Ask the host which sets the file holds (`file-sets-request`). `theme`: whether Theme is ticked, which decides the
   *  brand what is due is measured against (#3023 Q701 B: the panel's, else the file's stored one). */
  readonly check: (theme: boolean) => void;
  /** Q2909.8 A: the full check, scoped to `defs` (`update-check-request`), against the brand `theme` picks, as `check`. */
  readonly checkSets: (defs: readonly string[], theme: boolean) => void;
  /** `update`: the due sets to update in place, the check's hash for exactly those sets (empty when they are fewer than
   *  the check read, and the run checks them again first), and the hand-edit choice. */
  readonly run: (steps: readonly StepKey[], sets: readonly string[], update: { readonly defs: readonly string[]; readonly previewHash: string; readonly checked: readonly CheckedSetView[]; readonly refused: readonly string[]; readonly handEdits: Ticks['handEdits'];
    /** #3421 (Q39 A): each Kept edits set's own choice, when any is run. */
    readonly sets?: Readonly<Record<string, HandEditChoice>>;
    /** #4100: the icons ticked for removal, by node id. */
    readonly retire?: readonly string[]; readonly dropSizes?: readonly string[] } | null, /** #5415: the Cover row is held. */ holdCover?: boolean, /** #6801: Docs' own run. */ docs?: boolean, /** #678: what Theme does with the variables somebody changed. */ edits?: ThemeEditChoice) => void;
  readonly stop: () => void;
  /** #4992 S5 (board B9): a person's Stop on the agent's run `id` (`agent-stop`). Absent, no Stop is offered. */
  readonly stopAgent?: (id: string) => void;
  readonly pruneCheck: () => void;
  /** #5198 slice 4: `hold`, the rows Clean up held, which the delete leaves. */
  readonly pruneDelete: (hold?: PruneHold) => void;
  readonly cleanUp: (ids: readonly string[]) => void;
  /** #4480 (Q2 A): ask the host to list the file's style-guide tables (`style-guide-catalog-request`), so the Style guides
   *  row can count them. */
  readonly countGuides: () => void;
  /** #6646: open Start, focus on its place in the rail. */
  readonly goToStart: () => void;
};

/** #4864: the mounted drawer's open, for the plugin's add notice (its View updates, `open-update-file`, read by the plugin's
 *  UI entry), and since #4992 S4 for History's "Update again" too. Nothing while no Updates drawer is mounted. */
let opener: ((docs?: boolean) => void) | null = null;
/** How many times the drawer has been opened, by anybody: a wait to open it by itself ends once somebody has (#6310). */
let shows = 0;
export const updatesShown = (): number => shows;
/** `docs` (#4882, Q-DX2 A): Docs' own Update file. The drawer opens, checks, and starts a run of the Docs rows alone. */
export const openUpdateFile = (docs = false): void => { opener?.(docs); };
/** #4992 S3 (board B11): the minimized strip's line while a run goes, "Updating · 4 of 7 · Veil", or null with no run.
 *  The plugin's strip (`agent-link-ui.ts`) watches it; the drawer tells it on each change. */
let runSink: ((line: string | null) => void) | null = null;
let runLine: string | null = null;
export const watchUpdateRun = (fn: (line: string | null) => void): (() => void) => {
  runSink = fn;
  fn(runLine);
  return () => { if (runSink === fn) runSink = null; };
};

/** #4992 S5 (board B8): an agent's run that writes the file, as its tagged row draws it: its id (what Stop names), its
 *  operation in words, how far it has got when its operation counts its work, and, when it has a safe place to stop
 *  (B9), what it stops after: an update after the set it is on, a style guide after the table it is drawing. */
export type AgentRunView = { readonly id: string; readonly title: string; readonly progress: { readonly done: number; readonly total: number } | null;
  readonly stopsAfter: 'set' | 'table' | 'layer' | null;
  /** #5823: the set it is on, by name, when it says; how long it has run; and a person's own write, never an agent's. */
  readonly item: string | null; readonly clock: string; readonly own?: true;
  /** #6714: on its last item, why Stop is unavailable. */
  readonly last?: string;
  /** #5563 (R5 A): the page on screen shows this run itself, so the rail holds off until that page is left. */
  readonly onPage?: true;
  /** #5621: how long ago it last moved, once it has counted some work and then said nothing for a minute. */
  readonly moved?: string | null };

/** #4992 S4: the last run as it ended: its reading (History's), and how each set the build queue added went. */
export type RunEnd = { readonly reading: UpdateReading; readonly built: (id: string) => 'ok' | 'warn' | 'bad' | null };

/** #4992 S2: a row Update file checked out: its key, its name, the step that writes it and the sets it covers. #5207 (the
 *  q4-running board): the row as the Queue drew it at the press, its tile, its second line and whether it had a ⋯; and
 *  `out`, a row the run leaves as it is but still draws in its place: one this opening held, or one it can't update. */
type PlanRow = { readonly key: string; readonly name: string; readonly step: StepKey; readonly ids: readonly string[];
  readonly tile: QueueTile; readonly line: string | null; readonly more: boolean; readonly out?: 'held' | 'blocked' };
/** A Queue row's tile (#5198 slice 3, the drawings approved by the owner, 2026-12-14): a component's own glyph (`comp`, its
 *  def's `tileGlyph` as the catalog carries it), a row that is no component's (`row`: Theme, Usage panels, Style guides;
 *  since #5381, approved by the owner, Set up file, the slide-over's collections and style kinds, and a Clean up mode), or
 *  a chrome glyph standing in where no drawing covers the row (`stand`: Can't update's lock, #3712 Q-UD2; text styles'
 *  T, the board's). */
type QueueTile = { readonly comp: string } | { readonly row: RowTileName } | { readonly stand: Glyph };
/** A slide-over row's tile: a row drawing, or `letter`, the board's T for text styles. */
type SlideTile = RowTileName | 'letter';
/** A list row's parts (`listRow`, #5198 slice 1), the Queue's and Clean up's. */
type ListRow = { readonly role: string; readonly id: string; readonly tile: QueueTile;
  readonly name: string; readonly line: HTMLElement | null; readonly word: HTMLElement | null; readonly box: HTMLElement | null;
  readonly held?: boolean; readonly heldLine?: string; readonly end?: HTMLElement | null; readonly extra?: readonly HTMLElement[];
  readonly badge?: HTMLElement | null; readonly choice?: HTMLElement | null; readonly mark?: Element };
/** #5411: whether Docs › Specs is None, as the host last said. */
const specsOff = (r: { readonly specsKept?: OutputChoice | null }): boolean => r.specsKept?.choice === 'none';
/** #4882: and whether Docs › Cover is. */
const coverOff = (r: { readonly coverKept?: boolean | null }): boolean => r.coverKept === false;
/** #4992 S2 (owner call 12): how a finished row went: ok, with problems, or failed. */
type RowTone = 'ok' | 'warn' | 'bad';
/** #4992 S2: the run's rows as they stand now, in their groups, how many are done, and the row running, if one is. */
type RunRows = { readonly groups: readonly { readonly title: string; readonly rows: readonly { readonly row: PlanRow; readonly state: RowRunState; readonly tone: RowTone }[] }[]; readonly done: number; readonly total: number; readonly running: PlanRow | null;
  /** #6891: the count said: the rows, or the sheets where Specs is the run's only row. `part` is how far the running row is, 0 to 1, for the bar. */
  readonly count: { readonly done: number; readonly total: number; readonly part: number };
  /** #5207: the rows held and the sets that can't update, for the foot. */
  readonly held: number; readonly blocked: number };
/** #4992 S4 (board B4): the Done receipt: the rows the run checked out, each with how it went (`skip`: never reached),
 *  the run's tone, its verdict's words and how long it took. `seen` once the Queue tab showed it in an open drawer. */
type Receipt = { readonly groups: readonly { readonly title: string; readonly rows: readonly { readonly row: PlanRow; readonly tone: RowTone | 'skip'; readonly word: string;
  /** #6419: the row's line, its kept edits. */
  readonly note: string | null }[] }[];
  /** #6419: the edits the run kept, and the version it saved first. */
  readonly edits: number; readonly version: string | null; /** #6883: the pages whose canvas color it set. */ readonly canvas: number;
  readonly kind: Kind; readonly verdict: string; readonly took: string | null; readonly done: number; readonly total: number; seen: boolean;
  /** #5866 (Q5866.10 A): a toast says this run's end, so no card does; and whether the person stopped it. */
  readonly toast: boolean; readonly stopped: boolean; /** #7203: stopped with nothing else wrong, so its mark is the gray stop. */ readonly halted?: true; /** #4882: Docs' own run, counted drawn, failed and not run. */ readonly docs: boolean;
  /** #6761: it stopped to ask; it goes once the question is answered. */ readonly asked?: true };
/** #6801: the tile and the output of each row of a Docs run. */
const DOCS_TILE = { guides: 'style-guides', usage: 'usage-panels', specs: 'usage-panels', cover: 'setup' } as const;
const outputOf = (key: string): keyof typeof DOCS_TILE | null => (key === 'panels' ? 'usage' : key === 'guides' || key === 'specs' || key === 'cover' ? key : null);
/** #5867: whether a group says how many rows it holds; Theme, File and Unused icons are always one row. A function, not a
 *  set: a module-level call would keep this plugin-only view in the web bundle (`test-prod-bundle.ts`). */
const isCounted = (title: string): boolean => title === UPDATE_COPY.components || title === UPDATE_COPY.groupDocsOnly || title === UPDATE_COPY.cantUpdate;
const KIND_MARK = { ok: 'check', warn: 'warn', bad: 'error' } as const;

/** #4992 S2: the run's clock ticks once a second, as the status strip's does. */
const TICK_MS = 1000;
/** #5823: how long a run goes with the drawer closed before the rail shows by itself, so a run too short to read never
 *  flashes it. */
const RAIL_WAIT_MS = 1000;
/** #5823: how long the rail stays after its run ends, so a run that follows keeps it up. */
const RAIL_LINGER_MS = 1000;

/** Mount the button and the drawer. The bar places `button`; the frame places `layer`, whose drawer is fixed to the
 *  window's right edge and takes its width from the frame while open (`chrome.css`). */
export const mountUpdateFile = (lend: UpdateFileLend, cleanups: (() => void)[], activity: Activity | null = null, strip: (() => StripView) | null = null):
  { readonly button: HTMLButtonElement; readonly layer: HTMLElement; readonly status: HTMLElement; readonly toast: HTMLElement; /** #5563: open the drawer on History, for a page that asks for it. */ readonly openHistory: () => void } => {
  const button = hook(h('button', 'p3-btn p3-btn-primary p3-upd-btn'), 'update-file');
  button.type = 'button';
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-controls', 'p3-upd-drawer');
  // Q2909.8 A, #3081 Q810 A, #5866: N, the number of things Update file would change, in a solid circle after the label;
  // its words ride the button's name, so the name says the same count.
  const badge = hook(h('span', 'p3-upd-badge'), 'update-badge');
  badge.setAttribute('aria-hidden', 'true');
  // How a run ended is never the button's: a toast says it, or, a failure or something to look at, a card (Q5866.10 A).
  button.append(hook(h('span', 'p3-btn-label', UPDATE_COPY.button), 'update-label'), badge);
  const layer = hook(h('div', 'p3-upd-layer'), 'update-layer');
  // #4992 S4: the status strip's polite line, kept since the strip went (#4219: only what Activity's line doesn't say,
  // "Still working on …" during a run, and the read after open), beside the top bar where the frame places it.
  const status = hook(h('span', 'p3-sr p3-live'), 'status-live');
  status.setAttribute('role', 'status');
  // #5866 (Q5866.10 A): a finished or stopped run, said at the window's foot. Not over the Queue, whose receipt says it, nor
  // over History or a Clean up that show it, nor in the strip, where Figma's own notice says it (#533).
  const toast = mountToast('run-toast', cleanups);
  activity?.onEnd((k, words) => {
    // #5484: nor over Start's steps, which say what the run added.
    if (k === 'update' && lend.onStart?.()) return;
    if (open && (tab === 'history' || (k === 'update' ? tab === 'queue' : k === 'prune' && tab === 'clean'))) return;
    if (!document.documentElement.hasAttribute('data-strip')) toast.say(words);
  });
  // #4992 S4: History's rows wait in the layer, hidden, while their tab is not shown, so they stay in the document.
  const history = activity?.history ?? null;
  const park = (): void => { if (history && history.parentElement !== layer) { activity!.shown(false); layer.append(history); } };

  let open = false;
  let tab: 'queue' | 'clean' | 'history' = 'queue';
  /** #4992 S4 (B4): the Done receipt of the run that ended last, until Done, or a close after it was seen. */
  let receipt: Receipt | null = null;
  /** #4992 S4: the run's steps and whether it was stopping, at the last repaint while it ran, for its receipt. */
  let lastSteps: readonly StepKey[] = [];
  let lastStopping = false;
  let lastDocs = false;
  /** The answer the drawer waits for: the `fileSets` reading from before it asked. */
  let asked: FileSets | null | undefined;
  let ticks: Ticks | null = null;
  /** #6631: the person's own ticks, unticks and hand-edit choices. They last through every reading of the file and through
   *  closing the drawer (owner decision Q-UT1 A), until the plugin closes or another brand is loaded (`forgetOnLoad`). */
  let picks: Picks = NO_PICKS;
  /** #4882 (Q-DX2 A): opened by Docs' Update file: the run starts by itself once the file and the check have answered. `held`:
   *  the person's own choices, `retire` and `sizes` among them, which come back as it starts, or once the drawer is closed or
   *  shows something else, with whatever they changed here (`choose`). `guides`: the tables as listed before the press.
   *  `asked`: it has been told to start, or is left for the person to start. `wide`: the person changed the list, so it is
   *  Updates' own from there: every due set is checked, and only the button starts it. */
  let docsRun: { readonly held: Picks; readonly retire: string | null; readonly sizes: string | null; readonly guides: object | null | undefined; readonly asked: boolean; readonly wide: boolean } | null = null;
  /** The person's choices as they change them: kept for Updates too while Docs' list shows. */
  const choose = (next: Picks): void => { if (docsRun) docsRun = { ...docsRun, held: picksOver(docsRun.held, picks, next) }; picks = next; };
  const chooseRemovals = (retire: string | null, sizes: string | null): void => { retireFor = retire; sizesFor = sizes; if (docsRun) docsRun = { ...docsRun, retire, sizes }; };
  /** The person presses a control on the Queue's list: a run Docs asked for no longer starts by itself. Heard on the list as a
   *  whole (`repaint`), before the control's own answer to the press, so no control has to say it and none can be missed. One
   *  that only shows or hides more of the list (`aria-expanded`) changes nothing. */
  const listPressed = (e: Event): void => {
    const c = e.target instanceof Element ? e.target.closest(e.type === 'change' ? 'select, input' : 'button, [role="menuitem"]') : null;
    if (!docsRun || docsRun.wide || !c || c.hasAttribute('aria-expanded')) return;
    docsRun = { ...docsRun, asked: true, wide: true };
    checkedFor = null;
  };
  /** #6631: the hand edits each choice was made over (`CheckedSetView.edits`), by def; null where they hadn't been read. A
   *  choice holds for those edits alone: once a check reads others, it is dropped and the row says so (`dropMoved`). */
  const over = new Map<string, string | null>();
  /** The rows' notes, by def, until a new choice or a run that wrote the set; and what the check that dropped it read. */
  const dropped = new Map<string, string>();
  const seenEdits = new Map<string, string>();
  /** #6631: the Queue checkbox just pressed, by key: the next draw reads whether that press left the list clear. */
  let pressed: string | null = null;
  /** #4100: the icon offer the person ticked (`retireKey`), or null: off until ticked, and again once the offer changes. */
  let retireFor: string | null = null;
  /** #5556: the size removal the person ticked (`sizesKey`), or null, as `retireFor` is. */
  let sizesFor: string | null = null;
  /** Clean up's preview was asked for in this opening. */
  let pruneAsked = false;
  /** #3137: Clean up's panel count was asked for in this opening; the Usage panels group's names are shown. */
  let panelsAsked = false;
  /** #5411: the drawn specs' count, asked once an opening while Docs › Specs is None. */
  let specsAsked = false, earlierAsked = false;
  let coverAsked = false;
  let panelsOpen = false;
  /** #4481: the library callout's full list is shown in this opening. */
  let libOpen = false;
  /** #5198 slice 1: the component row whose ⋯ menu is open; and whether the Unchanged and Updates off disclosures are open. */
  let menuFor: string | null = null;
  /** The Components label's own ⋯ (Remove all, owner 2026-12-09): its `menuFor`, which no set id can be (ids are kebab-case). */
  const COMPONENTS_MENU = 'group:components';
  let unchangedOpen = false;
  let offOpen = false;
  /** #5198 slice 2 (the q4-theme-slide board): the Theme row's slide-over, the level shown in the Queue's place, or null
   *  for the Queue: Variables and styles, then a collection, or a style kind. `queueScroll`: where the Queue was scrolled
   *  as it slid over, so stepping back finds the Theme row where it was. */
  let slide: { readonly at: 'top' } | { readonly at: 'collection'; readonly name: string } | { readonly at: 'styles'; readonly kind: ThemeStyleKind } | null = null;
  let queueScroll = 0;
  /** #6631: a new opening has yet to drop what it no longer lists, from the Queue and from Clean up; and the file's
   *  answer from before it opened, which is not the one to judge by. */
  let settle = false;
  let cleanSettle = false;
  let staleCheck: unknown = null;
  /** #6631: the add queue at the last repaint, to tell what was added or removed while the drawer was closed. */
  let seenQueue: readonly string[] | null = null;
  let loadsSeen = 0;
  /** #5198 slice 4: Clean up's rows held, by key (`CleanItem.key`); and the collection whose slide-over
   *  shows, with where the list was scrolled for the way back. */
  const cleanHeld = new Set<string>();
  /** #6140: the rows with a reason already started unticked, so a tick on one stays. */
  const cleanAsked = new Set<string>();
  let cleanSlide: string | null = null;
  let cleanScroll = 0;
  /** #5198 slice 4: what Remove's removals leave, as its press read the rows: the prune's held rows, the usage panels'
   *  held sets, and the retired tables to remove. */
  let removal: { prune: PruneHold; panels: readonly string[]; specs: readonly string[]; earlier: readonly string[]; tables: readonly string[] } = { prune: {}, panels: [], specs: [], earlier: [], tables: [] };
  /** #4878 (#4882 Q9): the removals Clean up's one Remove still has to run, in order, and whether the first is out. Each
   *  is a write the host holds the file for (#3697 R7), so they go one at a time: the next starts once the one out has
   *  answered (`advance`, on every repaint). A prune that fails stops the rest. */
  let removing: ('prune' | 'panels' | 'specs' | 'earlier' | 'cover' | 'tables')[] = [];
  let removeOut = false;
  /** The sets this opening asked the scoped check for, or null before it has (Q2909.8 A). */
  let checkedFor: readonly string[] | null = null;
  /** #5484: the sets whose edits are open, and the ones whose every variant is shown. */
  const THEME = 'theme';   // the Theme row's own, among them (#678)
  let themeHeld: ThemeEditChoice | null = null;   // #678: the choice made there, and the list it was made over
  const editsOpen = new Set<string>(), editsAll = new Set<string>();
  /** #3422 Q44 A: the live recount as this opening found it. Theme's default and its state read it, and the first read
   *  asks against the brand it picks, so the button's count, the Queue and the counts agree for the whole opening. */
  let liveAtOpen: LiveDue | null = null;
  /** #6065: `liveAtOpen` was counted before the brand's last change, so the next answer replaces it (`takeCount`). */
  let countOut = false;
  /** #6738: `moves` as this drawer last saw it. A move it did not see being counted still leaves `liveAtOpen` out of date:
   *  no repaint need come between the move and its answer. */
  let movesSeen = 0;
  /** #6172: the failed count Check again was pressed over, until another lands: the next one is then taken (`takeCount`). */
  let failedCount: LiveDue | null = null;
  /** #6065: a checkbox or a hand-edit choice was changed in this opening, so an answer that lands leaves them alone. */
  let touched = false;
  /** A Theme removal or Add asked the file again (#3023): its answer lists the due sets afresh. */
  let rechecking = false;
  /** The not-yet-recorded sets a check found an update would change: listed as due sets are, ticked or not, for the opening. */
  const found = new Set<string>();
  /** #6788: the rows a run carried out. A set among them leaves the queue because it was built, not taken out. */
  const builtByRun = new Set<string>();
  /** The control the next repaint focuses, set by a removal or Add whose own button the repaint drops. */
  let refocus: string | null = null;
  /** #4217: a control an answer still out will draw (Clean up's result line, after Remove). Until it lands, focus waits
   *  on the drawer rather than falling to its first control. */
  let awaitKey: string | null = null;
  /** #6814: Remove was pressed and its removals have not all answered. Focus waits on the drawer until they have. */
  let removePressed = false;
  /** #4218: the refusal last announced (its def, direction and words), so a repaint draws the line without saying it
   *  again. Cleared by the next turn off or on, so the same refusal a second time is said again. */
  let announcedOff: string | null = null;
  /** #3150: the last repaint was still reading the file; the sets whose check line was still pending. What lands after a
   *  wait is armed for a frame (`armEnter`) and marked `data-land`, and fades in. */
  let waited = false;
  let pendingLines = new Set<string>();
  /** #3713 (4 of 4): the file's reading the Queue last drew, so a Theme removal's re-read draws it again, in place, with
   *  the foot's progress, rather than blanking the drawer to "Checking the file…". Cleared as the drawer opens. */
  let shownFile: FileSets | null = null;
  /** #6631: the catalog the ticks were drawn over. The brand's right-to-left list changes it with no new reading (#5510). */
  let shownCat: Catalog | null = null;
  /** #4992 S2: the rows Update file checked out, in their groups, each with the step that writes it and the sets it
   *  covers, kept from the press until the run ends, so the list the person checked out is the list they watch run. */
  let plan: readonly { readonly title: string; readonly rows: readonly PlanRow[] }[] | null = null;
  /** #4992 S2: a run was out at the last repaint (whether it wrote Theme), and the row last named in the polite line. */
  let runWas = false;
  /** #5190: the read after open was showing at the last repaint, so its end takes a rail holding it away. */
  let readWas = false;
  let runTheme = false;
  let said: string | null = null;
  /** #4992 S2: the polite line, kept beside the drawer (not inside its repaint), so it is announced as it changes. */
  const live = hook(h('p', 'p3-sr'), 'update-run-live');
  live.setAttribute('role', 'status');
  /** #4992 S2: while a run goes and the drawer is open, the head's clock ticks once a second, in place. */
  let clock: ReturnType<typeof setInterval> | null = null;
  cleanups.push(() => { if (clock !== null) clearInterval(clock); });
  /** #4992 S3: the run sits in the right rail, until Expand, the button, or the run's end. #5823: so does any write out
   *  (`jobOf`) while the drawer is closed. */
  let railed = false;
  /** #5823: the write out at the last repaint, and the wait before its rail shows by itself. */
  let jobWas: string | null = null;
  let railWait: ReturnType<typeof setTimeout> | null = null;
  const jobOf = (r: ReturnType<UpdateFileLend['read']>): string | null => (r.run ? 'run' : r.agent?.id ?? r.own?.id ?? null);
  /** The write the rail shows: the one out now, unless the page on screen shows it. The drawer's own card shows either. */
  const railJobOf = (r: ReturnType<UpdateFileLend['read']>): string | null => (!r.run && !r.agent && r.own?.onPage ? null : jobOf(r));
  const endWait = (): void => { if (railWait !== null) { clearTimeout(railWait); railWait = null; } };
  cleanups.push(endWait);
  /** #5823: the rail's run has ended and the rail stays a moment (`RAIL_LINGER_MS`): the wait that then takes it, or null. */
  let railLinger: ReturnType<typeof setTimeout> | null = null;
  const endLinger = (): void => { if (railLinger !== null) { clearTimeout(railLinger); railLinger = null; } };
  cleanups.push(endLinger);
  /** #4992 S3: the rail's own polite line, kept beside the rail through its repaints, and the row it last named. */
  const railLive = hook(h('p', 'p3-sr'), 'update-rail-live');
  railLive.setAttribute('role', 'status');
  let railSaid: string | null = null;
  /** #5484 (Q-FR1 A): Start's steps draw the run themselves, its Stop beside it, so the rail waits until Start is left. */
  const startHas = (): boolean => !!lend.onStart?.() && !!lend.read().run;
  cleanups.push(subscribe('page', () => {
    if (open || jobWas === null || railWait !== null || railed !== startHas()) return;
    railed = !railed;
    paint();
  }));
  /** #4992 S5 (B9): the agent's run a person pressed Stop on, by id, until that run ends. */
  let agentStopping: string | null = null;
  /** #6646: no brand was chosen at the last repaint (`noBrand`). */
  let brandless = false;
  /** #4992 S5 (B10): the agent's run out at the last repaint, by id, so its end reads the file again in place. */
  let agentWas: string | null = null;

  /** #6631: Theme's tick for a file: the person's, else on while Theme is due (#3422 Q44 A) or the file is not set up. */
  const themeWanted = (setUp: boolean | undefined): boolean => pickedOf(picks, 'item=theme', themeDueOf(liveAtOpen) || setUp === false);
  /** Read the file afresh, as the drawer opening does and as Check again does: the ticks start from their defaults, under
   *  the person's own (`picks`, #6631).
   *  #4992 S2: `ask` false as a run ends with the drawer open, since the run's end asks the file itself (`main.ts`). */
  const readAfresh = (ask = true): void => {
    checkedFor = null;
    rechecking = false;
    shownFile = null;
    menuFor = null;
    slide = null;
    if (lend.read().run) return;
    const r = lend.read();
    asked = r.fileSets;
    ticks = null;
    liveAtOpen = r.liveDue;
    countOut = r.counting;
    movesSeen = r.moves;
    failedCount = null;
    touched = false;
    if (!ask) return;
    // #3422 Q44 A: the brand Theme's default picks (#3023 Q701 B); a file not set up writes Theme always.
    if (!r.noBrand) lend.check(themeWanted(r.fileSets?.setUp));
    lend.countGuides();
  };
  /** #5198 slice 1: the page under the scrim, inert while the drawer is open, so a screen reader's virtual cursor cannot
   *  reach it either (Tab is kept in by `trapTab`). It is what the frame draws before the layer; what it draws after (the
   *  report and collisions windows, and the start window's layer, which open over the drawer) stays live. It is a hold
   *  (`holdInert`), so a start window that closes while the drawer is open leaves the page inert, and each node's own
   *  inert state comes back with the last hold (#5210). */
  let release: (() => void) | null = null;
  const setBehind = (on: boolean): void => {
    if (on && !release) {
      const behind: HTMLElement[] = [];
      for (let n = layer.previousElementSibling; n; n = n.previousElementSibling) if (n instanceof HTMLElement) behind.push(n);
      release = holdInert(behind);
    } else if (!on && release) {
      release();
      release = null;
    }
  };
  cleanups.push(() => setBehind(false));
  const focusTab = (): void => { layer.querySelector<HTMLElement>(`[data-key="tab=${tab}"]`)?.focus({ preventScroll: true }); };
  /** #5824 (owner decision, 2026-12-22): every opening shows the Queue. It replaces #4992 S4's rule, which opened History
   *  while it held a result nobody had seen: the History tab carries a mark for that instead (`tabMark`). */
  /** #6631: another brand has been loaded: nothing chosen over the last one is held. */
  const forgetOnLoad = (loads: number): boolean => {
    if (loads === loadsSeen) return false;
    loadsSeen = loads;
    forget();
    return true;
  };
  const forget = (): void => {
    docsRun = null;
    picks = NO_PICKS;
    over.clear(); dropped.clear(); seenEdits.clear();
    themeHeld = null;
    found.clear(); builtByRun.clear();
    retireFor = sizesFor = null;
    cleanHeld.clear(); cleanAsked.clear();
    ticks = null;
  };
  /** #6631: drop each choice the check read other hand edits for than it was made over, Keep's with the rest. True if any. */
  const dropMoved = (sets: readonly CheckedSetView[]): boolean => {
    const gone = [...picks.kept].filter(([id]) => { const c = sets.find((x) => x.def === id); return !!c && c.edits !== over.get(id); });
    for (const [id, choice] of gone) {
      noteDropped(id, over.get(id) == null ? UPDATE_COPY.choiceAgain : UPDATE_COPY.choiceDropped(choice), sets.find((x) => x.def === id)!.edits);
      over.delete(id);
    }
    if (!gone.length) return false;
    const left = (m: Ticks['kept']): Ticks['kept'] => new Map([...m].filter(([id]) => !gone.some(([x]) => x === id)));
    picks = { ...picks, kept: left(picks.kept) };
    if (ticks) ticks = { ...ticks, kept: left(ticks.kept) };
    return true;
  };
  const noteDropped = (id: string, note: string, edits: string | null): void => {
    dropped.set(id, note);
    if (edits !== null) seenEdits.set(id, edits);
  };
  const show = (): void => {
    if (open) { tab = 'queue'; paint(); focusTab(); return; }
    railed = false;
    endLinger();
    toast.hide();
    open = true;
    shows++;
    tab = 'queue';
    pruneAsked = false;
    panelsAsked = false; specsAsked = false; earlierAsked = false; coverAsked = false;
    panelsOpen = false;
    libOpen = false;
    unchangedOpen = false;
    offOpen = false;
    forgetOnLoad(lend.read().brandLoads);
    settle = cleanSettle = true;
    staleCheck = lend.read().updateCheck;
    cleanSlide = null;
    readAfresh();
    paint();
    focusTab();
  };
  const openHistory = (): void => { show(); if (activity) { tab = 'history'; paint(); focusTab(); } };
  const close = (): void => {
    if (!open) return;
    open = false;
    // #5823: closed during a run, the drawer leaves the rail, which does not say again the row the drawer said.
    railed = railJobOf(lend.read()) !== null;
    if (railed) railSaid = said;
    // #6631 (Q-UT1 A): the person's choices stay. A set a check found is found again by the next one.
    found.clear();
    // #4992 S4: a receipt seen goes with the close; the next opening shows the Queue.
    if (receipt?.seen) receipt = null;
    paint();
    button.focus({ preventScroll: true });
  };
  /** #4992 S3: the run folds into the rail and focus moves to its Expand. #5198 slice 1 (owner, 2026-12-09): the head's
   *  sidebar control does this while a run goes; the foot's Collapse is gone. The row the drawer has already said is not
   *  said again by the rail. #5823: an agent's run, and a person's other write, fold the same way. */
  const collapse = (): void => {
    if (!open || !(jobOf(lend.read()) || openRead())) return;
    if (!railJobOf(lend.read()) && !openRead()) { close(); return; }
    open = false;
    railed = true;
    railSaid = said;
    paint();
    layer.querySelector<HTMLElement>('[data-key="expand"]')?.focus({ preventScroll: true });
  };
  /** #4992 S3: Expand: the drawer opens again, as the button opens it, and focus moves to the head's sidebar control,
   *  the control that brought the rail (#5198 slice 1). */
  const expand = (): void => {
    show();
    layer.querySelector<HTMLElement>('[data-key="collapse"]')?.focus({ preventScroll: true });
  };
  // Busy, it still opens: the drawer then shows the step running and Stop.
  button.onclick = () => { if (open) close(); else show(); };
  // #4864: View updates opens the drawer on its Queue, or brings an open one to it. #4992 S4: so does History's "Update
  // again" (Q3390.2 A), and both ask for the Queue itself, so a receipt still showing gives way to it.
  const toQueue = (forDocs = false): void => {
    receipt = null;
    if (forDocs) {
      if (open) close();   // #4882 (Q-DX7 A): Try again, pressed on the run's own receipt
      const r = lend.read();
      forgetOnLoad(r.brandLoads);   // before the choices are put aside, or the opening would clear Docs' own
      docsRun = { held: picks, retire: retireFor, sizes: sizesFor, guides: r.guidesRead, asked: false, wide: false };
      picks = DOCS_PICKS;
      retireFor = sizesFor = null;
    }
    show();
  };
  opener = toQueue;
  cleanups.push(() => { if (opener === toQueue) opener = null; });
  const onResize = (): void => { if (open) paint(); };
  window.addEventListener('resize', onResize);
  cleanups.push(() => window.removeEventListener('resize', onResize));
  /** #5867: the frame's width tier, watched from the first paint: the drawer's head is drawn for it. */
  let tier: MutationObserver | null = null;
  const frameOf = (): HTMLElement | null => layer.closest<HTMLElement>('[data-w]');
  const narrow = (): boolean => frameOf()?.dataset.w === 'narrow';
  cleanups.push(() => tier?.disconnect());

  const btn = (cls: string, role: string, key: string, label: string, onClick: () => void): HTMLButtonElement => {
    const b = hook(h('button', cls as 'p3-btn'), role);
    b.type = 'button';
    b.dataset.key = key;
    b.textContent = label;
    b.onclick = onClick;
    return b;
  };
  /** #4992 S1: where focus goes after Remove from queue takes its row out of the drawer (an added set's, #5198 slice 1):
   *  the next row's checkbox, else the one before, else Update file. Read from the drawer as drawn, so every group's rows
   *  count as one list. */
  const afterRemove = (key: string): string => {
    const keys = [...layer.querySelectorAll<HTMLElement>('[data-pick]')].map((n) => n.dataset.key!);
    const i = keys.indexOf(key);
    return keys[i + 1] ?? keys[i - 1] ?? 'go';
  };
  /** #5867: a title and the count beside it, muted ("Components 6"); no count, or none to say, the title alone. */
  const withCount = <T extends HTMLElement>(el: T, count: number | string | null): T => {
    if (count) el.append(' ', h('span', 'p3-upd-count', String(count)));
    return el;
  };
  /** #4992 S1: a Queue group: its title (a heading, so a screen reader can move by group) and its rows. #5867: a white card,
   *  `count`, where the group can hold more than one row, muted after its title. */
  const group = (role: string, title: string, count: number | null = null): { readonly grp: HTMLElement; readonly head: HTMLElement; readonly list: HTMLElement } => {
    const grp = hook(h('div', 'p3-upd-qgroup'), role);
    const head = h('div', 'p3-upd-grouphead');
    head.append(withCount(hook(h('h3', 'p3-card-title p3-upd-subtitle', title), 'update-group-title'), count));
    const list = h('div', 'p3-upd-qlist');
    grp.append(head, list);
    return { grp, head, list };
  };
  /** A row's checkbox (#5198 slice 1), in the chrome's pattern (a button with `role="checkbox"`), named for its row. `key`
   *  is the key it carries; `to` the key focus follows to on the repaint its press makes (the same box under its other
   *  key). The Queue's and, since slice 4, Clean up's. */
  const pick = (role: string, key: string, name: string, on: boolean, onToggle: () => void, to: string): HTMLButtonElement => {
    const b = hook(h('button', 'p3-btn p3-btn-page p3-check p3-upd-box'), role);
    b.type = 'button';
    b.dataset.key = key;
    b.dataset.pick = 'true';
    b.setAttribute('role', 'checkbox');
    b.setAttribute('aria-checked', String(on));
    b.setAttribute('aria-label', name);
    const bx = h('span', 'p3-check-box');
    bx.setAttribute('aria-hidden', 'true');
    bx.append(glyph('check'));
    b.append(bx);
    b.onclick = () => { refocus = to; touched = true; pressed = tab === 'queue' ? key : null; onToggle(); paint(); };
    return b;
  };
  /** A list's master checkbox (#5198 slice 1): checked while every row is in, mixed while some are, clear while none is,
   *  over `text`, on its own row above every group (the owner, 2026-12-09, #5200). `key` is its data key. The Queue's
   *  "In this update (12 of 15)" and, since slice 4, Clean up's "Remove (18 of 20)". */
  const masterBox = (role: string, key: string, state: 'on' | 'mixed' | 'off', text: HTMLElement): { readonly m: HTMLButtonElement; readonly row: HTMLElement } => {
    const m = hook(h('button', 'p3-btn p3-btn-page p3-check p3-upd-master'), role);
    m.type = 'button';
    m.dataset.key = key;
    m.setAttribute('role', 'checkbox');
    m.setAttribute('aria-checked', state === 'on' ? 'true' : state === 'mixed' ? 'mixed' : 'false');
    const bx = h('span', 'p3-check-box');
    bx.setAttribute('aria-hidden', 'true');
    bx.append(glyph(state === 'mixed' ? 'dash' : 'check'));
    m.append(bx, text);
    const row = hook(h('div', 'p3-upd-masterrow'), `${role}-row`);
    row.append(m);
    return { m, row };
  };
  /** A list row (#5198 slice 1): its checkbox, tile, name, second line and status word. `box` null: a row with nothing to
   *  choose (Can't update, Unchanged, Updates off) keeps the box's room, so every name starts on one line, and Can't update
   *  draws its warning there (`mark`, #5867). `held`: its name in the muted ink, nothing faded (#5770), and the held line (`heldLine`, the Queue's "Held · stays for a later update" unless given) replaces its own. The
   *  Queue's rows and, since slice 4, Clean up's. */
  const listRow = (catalog: Catalog, o: ListRow): HTMLElement => {
    // A row whose box is unchecked is out of this run, held or not (Theme with no change measured): its hook says so.
    const out = o.held || o.box?.getAttribute('aria-checked') === 'false';
    const row = hook(h('div', 'p3-upd-qrow p3-upd-pick'), out ? 'update-left-row' : o.role);
    row.dataset.id = o.id;
    if (o.held) row.dataset.held = 'true';
    const lead = o.box ?? h('span', 'p3-upd-boxgap');
    if (!o.box && o.mark) lead.append(o.mark);
    const tile = tileOf(catalog, o.tile);
    const text = h('div', 'p3-upd-qtext');
    // A badge ("Hand-edited", owner 2026-12-09; on a due row too since #5252) sits right after the name, on its line.
    if (o.badge) {
      const nl = h('span', 'p3-upd-nameline');
      nl.append(h('span', 'p3-upd-setname', o.name), o.badge);
      text.append(nl);
    } else text.append(h('span', 'p3-upd-setname', o.name));
    const second = o.held ? hook(h('p', 'p3-sub p3-upd-setline p3-upd-heldline', o.heldLine ?? UPDATE_COPY.held), 'update-held-line') : o.line;
    if (second) text.append(second);
    // #5867: a row centers its box, tile and ⋯ on its text. One with more under it than a line keeps them at its top.
    if (!o.held && o.extra?.length) { text.append(...o.extra); row.dataset.tall = 'true'; }
    row.append(lead, tile, text);
    if (o.word) row.append(o.word);
    // #5252: a row's own hand-edits choice stands in the status column, before its ⋯.
    if (o.choice) row.append(o.choice);
    if (o.end) row.append(o.end);
    return row;
  };
  const line = (role: string, text: string): HTMLElement => hook(h('p', 'p3-sub p3-upd-setline', text), role);
  const agentBrandLine = (): HTMLElement[] => {
    const b = lend.read().agentBrand;
    if (!b) return [];
    const dot = h('span', 'p3-dot p3-upd-agentdot');
    dot.setAttribute('data-content', '');
    dot.setAttribute('aria-hidden', 'true');
    dot.style.background = b.color;
    const p = line('update-theme-agent', '');
    p.classList.add('p3-upd-agentline');
    // The name keeps its own writing direction.
    const text = h('span'), name = h('bdi', undefined, b.name);
    const [before, after] = fromAgent('\u0000').split('\u0000');
    text.append(before, name, after);
    p.append(dot, text);
    return [p];
  };

  /** #3712 (the owner's Q-UD2 change to the foot): the foot looks the same in every state. Each message (why the action
   *  is off, the library changes) takes a full-width row above the buttons, and the buttons keep one row, never stacked. `lead` is a control that sits before the buttons (the hand-edits choice). */
  const footOf = (messages: readonly HTMLElement[], buttons: readonly HTMLElement[]): HTMLElement[] => {
    const rows = messages.map((m) => { const row = hook(h('div', 'p3-upd-msg'), 'update-foot-msg'); row.append(m); return row; });
    const actions = hook(h('div', 'p3-upd-actions'), 'update-foot-actions');
    const btns = hook(h('div', 'p3-upd-btns'), 'update-foot-buttons');
    btns.append(...buttons);
    actions.append(btns);
    return [...rows, actions];
  };
  /** The Queue's item count as last drawn, for its tab. */
  let queueN = 0;

  /** #5198 slice 3 (the drawings approved by the owner, 2026-12-14): a row's tile. A component draws its own glyph, the
   *  def's `tileGlyph` as the catalog carries it; Theme, Usage panels and Style guides draw theirs (`ROW_TILES`), and so
   *  does Set up file (#5381, approved by the owner). A set the catalog has no glyph for keeps a stand-in. A Can't update row
   *  keeps its lock where a due row has its box (#3712, Q-UD2): an owner decision this slice does not reopen. */
  const tileOf = (catalog: Catalog, src: QueueTile): HTMLElement => {
    const tile = h('span', 'p3-upd-tile');
    tile.setAttribute('aria-hidden', 'true');
    const comp = 'comp' in src ? catalog.find((e) => e.id === src.comp)?.glyph ?? null : null;
    tile.append('row' in src ? tileGlyph(ROW_TILES[src.row], src.row) : comp && 'comp' in src ? tileGlyph(comp, src.comp) : glyph('stand' in src ? src.stand : 'diamonds'));
    return tile;
  };

  /** #4992 S2: the run's rows now. The rows checked out (`plan`), or, for a run this drawer did not start, one row per step
   *  and per set the run names. A step's rows are done once it has ended and waiting until it starts. In the step running,
   *  a set the update reaches reads its own state (Q3170.2 A, `rowState`), the Usage panels row is done once every set it
   *  covers is; an added set is done once the build queue has its result, and running while it is building, or while a
   *  set it nests is (the first in the run's order not built yet); every other row is its step. */
  const runRowsOf = (r: ReturnType<UpdateFileLend['read']>, run: UpdateRun, now: RunNow | null): RunRows => {
    const nameOf = (id: string): string => displayNameOf(r.catalog, id);
    // #5207: a run this drawer did not start draws in the Queue's own groups too, each row with its group's tile.
    const has = (step: StepKey): boolean => run.steps.includes(step);
    const pr = (key: string, name: string, step: StepKey, tile: QueueTile, ids: readonly string[] = []): PlanRow => ({ key, name, step, ids, tile, line: null, more: false });
    const groups = plan ?? [
      { title: UPDATE_COPY.groupFile, rows: has('setup') ? [pr('setup', UPDATE_COPY.setup, 'setup', { row: 'setup' })] : [] },
      { title: UPDATE_COPY.groupTheme, rows: has('theme') ? [pr('theme', UPDATE_COPY.themeRow, 'theme', { row: 'theme' })] : [] },
      { title: UPDATE_COPY.components, rows: [...(has('sets') ? run.sets.map((id) => pr(`add=${id}`, nameOf(id), 'sets', { comp: id }, [id])) : []),
        ...(has('update') ? (run.update?.defs ?? []).map((id) => pr(`due=${id}`, nameOf(id), 'update', { comp: id }, [id])) : [])] },
      { title: UPDATE_COPY.groupDocsOnly, rows: has('guides') ? [pr('guides', UPDATE_COPY.guides, 'guides', { row: 'style-guides' })] : [] },
    ].filter((g) => g.rows.length);
    const at = run.results.length;
    const built = now?.built ?? [];
    const isBuilt = (x: PlanRow): boolean => x.ids.every((id) => built.includes(id));
    const added = groups.flatMap((g) => g.rows).filter((x) => x.step === 'sets' && !x.out);
    const order = (x: PlanRow): number => { const i = run.sets.indexOf(x.ids[0]); return i < 0 ? Infinity : i; };
    const building = stepOf(run) === 'sets'
      ? added.find((x) => !!now?.building && x.ids.includes(now.building)) ?? [...added].sort((a, b) => order(a) - order(b)).find((x) => !isBuilt(x)) ?? null : null;
    const stateOf = (x: PlanRow): RowRunState => {
      const i = run.steps.indexOf(x.step);
      if (i < at) return 'done';
      if (i > at) return 'waiting';
      if (x.step === 'sets') return isBuilt(x) ? 'done' : x === building ? 'running' : 'waiting';
      // #6801: Docs' usage sheets are drawn after the update's own pass, which names no set it is on: the row is running.
      if (x.step === 'update' && run.docs) return 'running';
      if (x.step === 'update') { const st = x.ids.map((id) => r.rowState(id)); return st.length && st.every((v) => v === 'updated') ? 'done' : st.includes('updating') ? 'running' : 'waiting'; }
      return 'running';
    };
    // Owner call 12 (2026-12-06): a finished row that failed, or was built with problems, says so; it still counts as finished.
    // Only an added set can read so while the run goes: it reads its own build's result, and the queue goes on past it. Every
    // Style guides does too (#6865: sheets drawn with specimens unbound). Every other row is ok once done: Set up file and
    // Theme end their step with no "with problems", and any step's failure ends the run, so its rows go.
    const toneOf = (x: PlanRow): RowTone =>
      x.step === 'guides' && lend.read().docs?.noted('guides') ? 'warn' : x.step !== 'sets' ? 'ok' : x.ids.some((id) => now?.failed.includes(id)) ? 'bad' : x.ids.some((id) => now?.issues.includes(id)) ? 'warn' : 'ok';
    // #5207: a held row and a set that can't update are drawn in place and never run: neither counts toward the run.
    const drawn = groups.map((g) => ({ title: g.title, rows: g.rows.map((row) => { const state = row.out ? 'waiting' : stateOf(row); return { row, state, tone: state === 'done' ? toneOf(row) : 'ok' as RowTone }; }) }));
    const every = drawn.flatMap((g) => g.rows);
    const all = every.filter((x) => !x.row.out);
    const done = all.filter((x) => x.state === 'done').length, running = all.find((x) => x.state === 'running')?.row ?? null;
    // #6891: Specs is one row for every sheet it draws, so a run of nothing else counts the sheets, and any other run moves
    // its bar through the row. #6801: Docs' rows are few and long too, so its bar moves through each.
    const specs = running?.step === 'specs', sub = running && (specs || run.docs) && now?.fill && now.fill.total > 0 ? { done: Math.min(now.fill.done, now.fill.total), total: now.fill.total } : null;
    const count = sub && specs && all.length === 1 ? { ...sub, part: 0 } : { done, total: all.length, part: sub ? sub.done / sub.total : 0 };
    return { groups: drawn, done, total: all.length, running, count,
      held: every.filter((x) => x.row.out === 'held').length, blocked: every.filter((x) => x.row.out === 'blocked').length };
  };
  /** #4992 S2: the run's rows, as the last repaint read them (the button and the drawer read the same). */
  let rows: RunRows | null = null;

  /** #5867 (owner decision Q5867.1 A): a run's card at the head of the Queue, this drawer's or an agent's: what is running, a
   *  bar filled by its rows, a line counting them with its clock, and Stop beside them, so nothing waits in a foot. */
  const runCard = (o: { readonly role: string; readonly title: HTMLElement; readonly mark?: Element; readonly bar: HTMLElement; readonly lines: readonly HTMLElement[]; readonly stop: HTMLElement | null }): HTMLElement => {
    const card = hook(h('section', 'p3-upd-runcard'), o.role);
    const top = h('div', 'p3-upd-runtop');
    top.append(...(o.mark ? [o.mark] : []), o.title, ...(o.stop ? [o.stop] : []));
    card.append(top, o.bar, ...o.lines);
    return card;
  };
  /** #6714: a run card's line under an unavailable Stop, which Stop is described by. */
  const lastLine = (text: string, id: string, role: string): HTMLElement => { const p = hook(h('p', 'p3-sub p3-upd-runtext', text), role); p.id = id; return p; };
  /** #5867: a row's status in the checkbox's place: the check, the warning or the error once done, the spinner while it
   *  runs, a dot while it waits, a dash where the run never got to it. Its word at the row's end says it, so it is hidden. */
  const statusLead = (state: RowRunState | 'skip', tone: RowTone, key = ''): HTMLElement => {
    const lead = h('span', 'p3-upd-boxgap p3-upd-lead-mark');
    lead.setAttribute('aria-hidden', 'true');
    const ring = h('span', state === 'running' ? 'p3-spin p3-upd-runmark' : 'p3-upd-wait');
    if (state === 'running') ring.dataset.spin = key;
    lead.append(state === 'done' ? glyph(KIND_MARK[tone]) : state === 'skip' ? glyph('dash') : ring);
    return lead;
  };
  /** #4992 S2 (board B2): the Queue while a run goes: its card (`runCard`), then each group's rows, done, running or waiting. */
  const runBody = (r: ReturnType<UpdateFileLend['read']>, run: UpdateRun): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const now = r.runNow();
    const rr = rows ?? runRowsOf(r, run, now);
    const bar = hook(h('progress', 'p3-op-prog p3-upd-runbar'), 'update-run-bar') as HTMLProgressElement;
    bar.max = Math.max(rr.count.total, 1);
    bar.value = rr.count.done + rr.count.part;
    bar.setAttribute('aria-label', UPDATE_COPY.runDone(rr.count.done, rr.count.total));
    const count = hook(h('p', 'p3-sub p3-upd-runtext'), 'update-run-done');
    count.append(UPDATE_COPY.runDone(rr.count.done, rr.count.total), ' · ', hook(h('span', undefined, now?.clock ?? ''), 'update-run-clock'));
    // What the step says (the update's check before its first write, Apply Theme's stage, a build's phase, the table), on the
    // same line, so nothing under it moves as it changes; but not a set the update is on, which its row already says.
    // The throttling note rides a build's phase too; it has its own line under this one, so it is said once.
    const what = now?.line && now.still ? now.line.replace(` · ${now.still}`, '') : now?.line;
    if (what && !((run.docs || stepOf(run) === 'update') && rr.running)) count.append(' · ', hook(h('span', undefined, what), 'update-run-line'));
    // Stopping, it is unavailable but keeps focus (`aria-disabled`, not `disabled`), so a keyboard press never drops it. At
    // the narrow tier it reads Stop, its full words its name.
    const stopWords = r.stopLabel() ?? UPDATE_COPY.stop;
    const short = narrow() && !run.stopping;
    const stop = btn('p3-btn p3-btn-page p3-upd-stop', 'update-stop', 'stop', short ? UPDATE_COPY.agentStop : stopWords, () => { if (!lend.read().run?.stopping && !lend.read().stopLast()) lend.stop(); });
    if (short) stop.setAttribute('aria-label', stopWords);
    // #6714 (owner decision B): on the last item too, with a line that says why.
    const last = lend.read().stopLast();
    if (run.stopping || last) stop.setAttribute('aria-disabled', 'true');
    if (last) stop.setAttribute('aria-describedby', 'p3-upd-run-last');
    // "Still working on …" or the throttling note, as the strip says them.
    const body: HTMLElement[] = [runCard({ role: 'update-run-head', title: h('h3', 'p3-upd-runtitle', UPDATE_COPY.go), bar, stop,
      lines: [count, ...(now?.still ? [hook(h('p', 'p3-sub p3-upd-runtext', now.still), 'update-run-still')] : []), ...(last ? [lastLine(last, 'p3-upd-run-last', 'update-run-last')] : [])] })];
    // #5207 (the q4-running board): the run on the Queue's own rows, in the groups and the order the person checked out: each
    // its tile, its name and second line as the Queue drew them. #5867: its status is in the checkbox's place, its word at
    // the row's end. A held row stays in its place as "Held · stays for a later update"; a set that can't update keeps its
    // group and its warning.
    for (const g of rr.groups) {
      const { grp, list } = group('update-run-group', g.title, isCounted(g.title) ? g.rows.length : null);
      for (const { row: x, state, tone } of g.rows) {
        const el = hook(h('div', 'p3-upd-qrow p3-upd-pick p3-upd-runpick'), x.out === 'held' ? 'update-run-held' : x.out === 'blocked' ? 'update-run-blocked' : 'update-run-row');
        el.dataset.id = x.ids.length === 1 ? x.ids[0] : x.key;
        if (x.out === 'held') el.dataset.held = 'true';
        if (!x.out) { el.dataset.state = state; el.dataset.tone = tone; }
        const lead = x.out ? h('span', 'p3-upd-boxgap') : statusLead(state, tone, x.key);
        if (x.out === 'blocked') lead.append(hook(glyph('warn'), 'update-blocked-mark'));
        const tile = tileOf(r.catalog, x.tile);
        const text = h('div', 'p3-upd-qtext');
        text.append(h('span', 'p3-upd-setname', x.name));
        if (x.out === 'held') text.append(hook(h('p', 'p3-sub p3-upd-setline p3-upd-heldline', x.line ?? UPDATE_COPY.held), 'update-held-line'));
        else if (x.line) text.append(hook(h('p', 'p3-sub p3-upd-setline', x.line), x.out === 'blocked' ? 'update-blocked-why' : 'update-run-setline'));
        // #6349: the name and its state share a line, or the state goes under the name, whose words stay whole.
        const main = h('div', 'p3-upd-runmain');
        main.append(text);
        el.append(lead, tile, main);
        if (!x.out) {
          const word = state === 'done' ? (tone !== 'ok' ? UPDATE_COPY.rowTone[tone] : UPDATE_COPY.rowState.done)
            : state === 'running' ? (run.docs || x.step === 'specs' ? UPDATE_COPY.drawing(now?.fill ?? null) : x.step === 'sets' && now?.fill && now.fill.total > 0 ? UPDATE_COPY.runVariants(Math.min(now.fill.done, now.fill.total), now.fill.total) : UPDATE_COPY.runState.updating)
              : UPDATE_COPY.rowState.waiting;
          const tag = hook(h('span', 'p3-upd-word', word), 'update-run-state');
          tag.dataset.state = state;
          main.append(tag);
        }
        list.append(el);
      }
      body.push(grp);
    }
    // A row as it starts, said once, politely (Activity says the run's start and its end, #4219).
    if (rr.running && said !== rr.running.key) { said = rr.running.key; live.textContent = UPDATE_COPY.runSay(rr.running.name, rr.done + 1, rr.total); }
    return { body, foot: [] };
  };

  /** #4992 S4 (board B4): the receipt of the run that just ended, from its rows as the last repaint drew them and the run as
   *  History reads it. A row reads how its step went; an added set reads its own build (S2 call 12); a set the update
   *  reached reads Updated, and one it never reached, Not run, as does every row of a step the run never got to. */
  const receiptOf = (rr: RunRows, end: RunEnd | null | undefined): Receipt => {
    const stepOfRow = (x: PlanRow): Kind | 'skip' => {
      const st = end?.reading.steps[lastSteps.indexOf(x.step)]?.state;
      return st === 'ok' || st === 'warn' || st === 'bad' ? st : 'skip';
    };
    // #6419: a due set reads its own result, as the host gave it, and one it gave none for was never reached.
    const setOf = (x: PlanRow): SetResult | null => (x.key.startsWith('due=') ? end?.reading.results?.find((r) => x.ids.includes(r.def)) ?? null : null);
    // #6761: the step that asked wrote nothing, so its rows are neither done nor failed.
    const waits = (x: PlanRow): boolean => !!end?.reading.steps[lastSteps.indexOf(x.step)]?.asked;
    const toneOf = (x: PlanRow, was: RowRunState): RowTone | 'skip' => {
      if (waits(x)) return 'skip';
      const own = setOf(x);
      // #6801: a Docs row left undrawn is failed, though its step went on.
      const out = lastDocs ? outputOf(x.key) : null;
      if (out && lend.read().docs?.missed(out)) return 'bad';
      if (own) return own.did === 'failed' ? 'bad' : own.did === 'check' ? 'warn' : 'ok';
      if (x.step === 'sets') { const b = x.ids.map((id) => end?.built(id) ?? null); return b.includes('bad') ? 'bad' : b.includes('warn') ? 'warn' : b.length && b.every((v) => v === 'ok') ? 'ok' : 'skip'; }
      const st = stepOfRow(x);
      if (x.step !== 'update') return st;
      // The update writes set by set: a set it finished is updated whatever came after; a stop leaves the rest unreached.
      if (was === 'done' || st === 'ok') return 'ok';
      if (st === 'warn' && !lastStopping) return 'warn';
      return st === 'bad' && was === 'running' ? 'bad' : 'skip';
    };
    const wordOf = (x: PlanRow, tone: RowTone | 'skip'): string => {
      if (waits(x)) return UPDATE_COPY.rowState.waiting;
      const did = setOf(x)?.did;
      if (did === 'left' || did === 'off') return UPDATE_COPY.notUpdated;
      if (did === 'current') return SET_STATUS_WORD.current;
      return tone === 'skip' ? RUN_COPY.notRun : tone !== 'ok' ? UPDATE_COPY.rowTone[tone]
        // #4100: Done, never Removed: the verdict says which icons went and which stayed.
        : x.key === 'retire' || x.key === 'sizes' ? UPDATE_COPY.rowState.done
        : x.step === 'sets' ? UPDATE_COPY.receiptWord.added : x.step === 'update' && x.key.startsWith('due=') ? UPDATE_COPY.runState.updated
          : x.step === 'theme' ? UPDATE_COPY.receiptWord.theme : x.step === 'setup' ? UPDATE_COPY.receiptWord.setup : UPDATE_COPY.receiptWord.drawn;
    };
    // #6418: a set this run turned off says so on its own row; #6631: and one whose hand-edit choice it dropped.
    const unused = lend.read().dropped;
    const noteOf = (x: PlanRow): string | null => {
      const own = setOf(x);
      const lost = x.key.startsWith('due=') ? unused.get(x.ids[0]) : undefined;
      const short = x.step === 'guides' ? lend.read().docs?.noted('guides') : null;
      const kept = lend.read().keptOf(x.step);   // #7203
      return [short ? `${short}.` : '', kept ? `${kept}.` : '', lost ? UPDATE_COPY.choiceUnused(lost.choice) : '', own?.edits ? UPDATE_COPY.editsKept(own.edits) : '', own?.turnedOff || own?.did === 'off' ? SET_STATUS_WORD.off : ''].filter(Boolean).join(' · ') || null;
    };
    // #5207: the run now draws in the Queue's groups, with its held rows and the sets it can't update; the receipt keeps
    // its own (S4's, until #5198 slice 5 redraws it): the rows the run touched, grouped by the step that wrote them.
    const titleOf = (x: PlanRow): string => (x.step === 'setup' ? UPDATE_COPY.groupFile : x.step === 'theme' ? UPDATE_COPY.groupTheme
      : x.step === 'sets' ? UPDATE_COPY.groupAdded : x.key.startsWith('due=') ? UPDATE_COPY.groupDue : x.key === 'retire' ? UPDATE_COPY.groupIcons : x.key === 'sizes' ? UPDATE_COPY.groupSizes : UPDATE_COPY.groupDocs);
    const ran = rr.groups.flatMap((g) => g.rows).filter((x) => !x.row.out);
    const groups = [UPDATE_COPY.groupFile, UPDATE_COPY.groupTheme, UPDATE_COPY.groupAdded, UPDATE_COPY.groupDue, UPDATE_COPY.groupDocs, UPDATE_COPY.groupSizes, UPDATE_COPY.groupIcons]
      .map((title) => ({ title, rows: ran.filter((x) => titleOf(x.row) === title).map(({ row, state }) => { const tone = toneOf(row, state); return { row, tone, word: wordOf(row, tone), note: noteOf(row) }; }) }))
      .filter((g) => g.rows.length);
    const all = groups.flatMap((g) => g.rows);
    const worst: Kind = all.some((x) => x.tone === 'bad') ? 'bad' : all.some((x) => x.tone === 'warn' || x.tone === 'skip') ? 'warn' : 'ok';
    const u = end?.reading;
    return { groups, kind: u?.kind ?? worst, verdict: u?.verdict ?? UPDATE_COPY.go, took: u?.took ?? null, edits: u?.edits ?? 0, canvas: u?.canvas ?? 0, version: u?.version ?? null,
      done: all.filter((x) => x.tone === 'ok' || x.tone === 'warn').length, total: all.length, seen: false,
      // A stopped run that also left something to look at is said twice: by the toast, and by a card.
      toast: !!u?.say && !(u.stopped && u.look), stopped: !!u?.stopped, ...(u && runStoppedClean(u) ? { halted: true as const } : {}), docs: lastDocs, ...(u?.asked ? { asked: true as const } : {}) };
  };
  /** #5198 slice 5 (owner, 2026-12-09: "Held and Can't update are new results on it"): the run's rows for its receipt in
   *  History, in the Queue's groups as the run drew them, each with how it went as the Done receipt reads it, a row this
   *  opening held reading Held, and a set the run could not update, Can't update. */
  const historyRowsOf = (rr: RunRows, end: RunEnd): KeptRow[] => {
    const rc = receiptOf(rr, end);
    const how = new Map(rc.groups.flatMap((g) => g.rows).map((x) => [x.row.key, x] as const));
    return rr.groups.flatMap((g) => g.rows.map(({ row }): KeptRow => {
      const tile = row.tile;
      if (row.out === 'held') return { group: g.title, name: row.name, word: HISTORY_COPY.held, tone: 'held', tile };
      if (row.out === 'blocked') return { group: g.title, name: row.name, word: UPDATE_COPY.word.blocked, tone: 'blocked', tile };
      const x = how.get(row.key);
      return { group: g.title, name: row.name, word: x?.word ?? RUN_COPY.notRun, tone: x?.tone ?? 'skip', tile, ...(x?.note ? { note: x.note } : {}) };
    }));
  };
  /** #4992 S4 (board B4): the Done receipt in the Queue tab: the run's verdict with its mark, the rows done and how long it
   *  took, each row with how it went, "Show in History", and Done in the foot. */
  const receiptBody = (rc: Receipt): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const head = hook(h('section', 'p3-upd-runcard p3-upd-receipt'), 'update-receipt');
    head.dataset.kind = rc.halted ? 'stopped' : rc.kind;
    const mark = glyph(rc.halted ? 'stop' : KIND_MARK[rc.kind]);
    mark.setAttribute('aria-hidden', 'true');
    const title = hook(h('h3', 'p3-upd-receipt-title'), 'update-receipt-verdict');
    title.append(mark, h('span', undefined, rc.verdict));
    const tones = rc.groups.flatMap((g) => g.rows).map((x) => x.tone);
    head.append(title, hook(h('p', 'p3-sub', rc.docs ? UPDATE_COPY.docsSub(rc.done, tones.filter((x) => x === 'bad').length, tones.filter((x) => x === 'skip').length, rc.took, rc.canvas) : UPDATE_COPY.receiptSub(rc.done, rc.total, rc.took, rc.edits, rc.canvas)), 'update-receipt-sub'));
    if (rc.version) head.append(hook(h('p', 'p3-sub', versionWords(rc.version)), 'update-receipt-version'));
    const body: HTMLElement[] = [head];
    // #5867: the receipt's rows are the run's: the status in the checkbox's place, the tile, the name, the word at the end.
    for (const g of rc.groups) {
      const { grp, list } = group('update-receipt-group', g.title);
      for (const { row: x, tone, word, note } of g.rows) {
        const el = hook(h('div', 'p3-upd-qrow p3-upd-pick p3-upd-runpick'), 'update-receipt-row');
        el.dataset.id = x.ids.length === 1 ? x.ids[0] : x.key;
        el.dataset.state = tone === 'skip' ? 'skip' : 'done';
        el.dataset.tone = tone;
        const text = h('div', 'p3-upd-qtext');
        text.append(h('span', 'p3-upd-setname', x.name));
        if (note) text.append(hook(h('span', 'p3-sub p3-upd-setline', note), 'update-receipt-note'));
        // #4882 (Q-DX7 A): a Docs row that failed or never ran says why, and what stayed.
        const out = rc.docs && (tone === 'bad' || tone === 'skip') ? outputOf(x.key) : null;
        const why = out ? lend.read().docs?.why(out) : null;
        if (why) { text.append(hook(h('span', 'p3-sub p3-upd-setline', why), 'update-receipt-why')); el.dataset.tall = 'true'; }
        el.append(tone === 'skip' ? statusLead('skip', 'ok') : statusLead('done', tone), tileOf(lend.read().catalog, x.tile), text, hook(h('span', 'p3-upd-word', word), 'update-receipt-word'));
        list.append(el);
      }
      body.push(grp);
    }
    if (rc.docs && tones.some((x) => x === 'bad' || x === 'skip')) {
      const again = btn('p3-btn p3-btn-page p3-upd-again', 'update-receipt-retry', 'receipt-retry', UPDATE_COPY.retry, () => { opener?.(true); });
      // Off while another write holds the file, as Docs' own button is.
      const now = lend.read();
      again.disabled = !!now.off || !!now.agent || !!now.own;
      body.push(again);
    }
    if (activity) body.push(btn('p3-btn p3-btn-ghost p3-upd-again', 'update-receipt-history', 'receipt-history', UPDATE_COPY.receiptHistory, () => { activity.expand('update'); tab = 'history'; paint(); focusTab(); }));
    const done = btn('p3-btn p3-btn-primary p3-upd-go', 'update-receipt-done', 'receipt-done', UPDATE_COPY.receiptDone, () => { receipt = null; refocus = 'tab=queue'; paint(); });
    return { body, foot: footOf([], [done]) };
  };
  /** #4992 S4: the read after open, or an agent's Capture baseline or Adopt, as the strip said it (Q3170.1 A, #3189): its
   *  words and count, its bar, and its line, at the head of the Queue while it goes (of History too until #5824). */
  /** #5190 (owner decision, 2026-12-14): the read after open, as the strip says it, or null: the rail and the minimized
   *  strip show it as they show a run. Not an agent's run, which the strip already says in its own words. */
  const openRead = (): Extract<StripView, { kind: 'reading' }> | null => { const v = strip?.(); return v?.kind === 'reading' && v.read ? v : null; };
  const readingEl = (): HTMLElement | null => {
    const v = strip?.();
    if (!v || v.kind !== 'reading') return null;
    const box = hook(h('div', 'p3-upd-reading'), 'update-reading');
    const top = h('p', 'p3-sub p3-upd-runtext');
    top.append(h('b', undefined, v.what), ...(v.n ? [` · ${v.n}`] : []));
    const bar = hook(h('progress', 'p3-op-prog'), 'update-reading-bar') as HTMLProgressElement;
    bar.max = 1;
    if (v.fill !== null) bar.value = v.fill;
    bar.setAttribute('aria-label', v.what);
    box.append(top, bar, h('p', 'p3-sub', v.sub));
    return box;
  };
  /** #4992 S4: History, Activity's rows (`activity.ts`). */
  const historyBody = (): { body: HTMLElement[]; foot: HTMLElement[] } => ({ body: history ? [history] : [], foot: [] });
  /** #5824: the History tab's mark while it holds a result nobody has seen: a green dot, or, for a failure,
   *  the failure glyph, so it is told apart by more than its color. The tab's name says it too. */
  const tabMark = (unseen: Kind): Element => {
    const m = unseen === 'bad' ? glyph('error') : h('span', 'p3-dot p3-status-dot');
    m.classList.add('p3-upd-tabmark');
    m.setAttribute('data-state', unseen === 'bad' ? 'bad' : 'unread');
    m.setAttribute('aria-hidden', 'true');
    return hook(m, 'update-history-mark');
  };

  /** #4992 S5 (boards B8, B9), #5867: an agent's run that writes the file, or a person's own write outside Update file, in the
   *  run's card at the head of the Queue: "Agent · " and its operation after the agent's icon, its bar (filled where the
   *  operation counts its work), its rows done, its clock and the set it is on, and Stop where it has a safe place to stop;
   *  else a line saying it runs to its end. It never opens the drawer by itself (B8). */
  const stopName = (a: AgentRunView): string => (a.own ? `${UPDATE_COPY.agentStop} ${a.title}` : UPDATE_COPY.agentStopName(a.title));
  const stopSolo = (id: string): void => {
    const at = lend.read().agent ?? lend.read().own;
    if (agentStopping === id || at?.last) return;
    agentStopping = id;
    lend.stopAgent!(id);
    paint();
  };
  const agentGroup = (a: AgentRunView): HTMLElement => {
    const stopping = agentStopping === a.id;
    const bar = hook(h('progress', 'p3-op-prog p3-upd-runbar'), 'update-agent-bar') as HTMLProgressElement;
    const p = a.progress && a.progress.total > 0 ? { done: Math.min(a.progress.done, a.progress.total), total: a.progress.total } : null;
    if (p) { bar.max = p.total; bar.value = p.done; }
    bar.setAttribute('aria-label', a.title);
    const count = hook(h('p', 'p3-sub p3-upd-runtext'), 'update-agent-count');
    count.append(...(p ? [UPDATE_COPY.runDone(p.done, p.total), ' · '] : []), hook(h('span', undefined, a.clock), 'update-agent-clock'), ...(a.item ? [` · ${a.item}`] : []));
    const say = a.stopsAfter ? (stopping ? UPDATE_COPY.agentStopping(a.stopsAfter) : null) : UPDATE_COPY.agentNoStop;
    let stop: HTMLButtonElement | null = null;
    if (a.stopsAfter && lend.stopAgent) {
      // Stopping, it is unavailable but keeps focus, as the run's own Stop does (`aria-disabled`, not `disabled`).
      stop = btn('p3-btn p3-btn-page p3-upd-stop', 'update-agent-stop', 'agent-stop', UPDATE_COPY.agentStop, () => stopSolo(a.id));
      stop.setAttribute('aria-label', stopName(a));
      if (stopping || a.last) stop.setAttribute('aria-disabled', 'true');
      if (!stopping && a.last) stop.setAttribute('aria-describedby', 'p3-upd-agent-last');
    }
    const mark = glyph('agent');
    mark.setAttribute('aria-hidden', 'true');
    const card = runCard({ role: 'update-agent-row', title: h('h3', 'p3-upd-runtitle', a.own ? a.title : UPDATE_COPY.agentRun(a.title)), bar, stop, ...(a.own ? {} : { mark }),
      lines: [count, ...(a.moved ? [hook(h('p', 'p3-sub p3-upd-runtext', a.moved), 'update-agent-moved')] : []), ...(say ? [hook(h('p', 'p3-sub p3-upd-runtext', say), 'update-agent-line')] : []), ...(stop && !stopping && a.last ? [lastLine(a.last, 'p3-upd-agent-last', 'update-agent-last')] : [])] });
    card.dataset.id = a.id;
    return card;
  };
  /** The Queue tab: the run, its receipt, or the Queue; since #4992 S5 headed by an agent's run (B8). The agent
   *  link's status is History's alone (#5867). */
  const updateBody = (): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const r = lend.read();
    const out = queueBody();
    const at = r.agent ?? r.own;
    const a = !r.run && at ? agentGroup(at) : null;
    return { body: [...(a ? [a] : []), ...out.body], foot: out.foot };
  };
  /** #6801: while Docs' Update file reads the file it says so, and lists only what it will draw: no component, and nothing
   *  to tick. The whole Queue comes back where the run can't start by itself. */
  const docsReading = (r: ReturnType<UpdateFileLend['read']>): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const prog = r.updateProgress;
    const text = prog ? UPDATE_COPY.checkedOf(prog.done, prog.total) : UPDATE_COPY.checkReading;
    const bar = hook(h('progress', 'p3-op-prog p3-upd-runbar'), 'update-docs-bar') as HTMLProgressElement;
    bar.max = prog && prog.total > 0 ? prog.total : 1;
    if (prog) bar.value = prog.done;
    bar.setAttribute('aria-label', text);
    const body: HTMLElement[] = [runCard({ role: 'update-docs-reading', title: h('h3', 'p3-upd-runtitle', UPDATE_COPY.checkReading), bar, stop: null,
      lines: prog ? [hook(h('p', 'p3-sub p3-upd-runtext', text), 'update-docs-count')] : [] })];
    const due = r.docs?.due() ?? [];
    queueN = 0;   // the tab counts no Queue while none is listed
    if (due.length) {
      const { grp, list } = group('update-docs-due', UPDATE_COPY.groupDocsOnly);
      for (const x of due) list.append(listRow(r.catalog, { role: 'update-docs-row', id: x.output, tile: { row: DOCS_TILE[x.output] }, name: x.name, box: null, word: null, line: x.what ? line('update-row-line', x.what) : null }));
      body.push(grp);
    }
    return { body, foot: footOf([], [btn('p3-btn p3-btn-page p3-upd-cancel', 'update-cancel', 'cancel', UPDATE_COPY.cancel, close)]) };
  };
  const queueBody = (): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const r = lend.read();
    const run = r.run;
    if (run) {
      queueN = 0;
      return runBody(r, run);
    }
    if (receipt) { queueN = 0; return receiptBody(receipt); }
    // #6646 (owner decision A, 2026-12-26): with no brand chosen it lists nothing and runs nothing, a queue left from before
    // included, and says where to choose one. Until the host has said which, it is still checking.
    if (r.noBrand) {
      queueN = 0;
      dropDocs();
      const rd0 = readingEl();
      if (r.noBrand === 'reading') return { body: [...(rd0 ? [rd0] : []), hook(h('p', 'p3-upd-line', UPDATE_COPY.checking), 'update-checking')], foot: [] };
      const card = hook(h('section', 'p3-upd-runcard'), 'update-no-brand');
      const act = h('div', 'p3-upd-offers');
      act.append(btn('p3-btn p3-btn-primary', 'update-go-start', 'go-start', UPDATE_COPY.goToStart, () => { close(); lend.goToStart(); }));
      card.append(hook(h('p', 'p3-sub', UPDATE_COPY.chooseBrand), 'update-choose-brand'), act);
      return { body: [...(rd0 ? [rd0] : []), card], foot: [] };
    }
    // #3713 (4 of 4): a Theme removal's re-read keeps the Queue as last drawn, its rows as the person left them, and says
    // in the foot that it is reading; only the first read of an opening shows "Checking the file…".
    const rereading = awaitingRead(r.fileSets, asked) && rechecking && !!ticks && !!shownFile;
    const f = rereading ? shownFile : r.fileSets;
    if (!rereading && awaitingRead(f, asked)) { queueN = 0; if (docsRun && !docsRun.asked) return docsReading(r); const rd0 = readingEl(); return { body: [...(rd0 ? [rd0] : []), hook(h('p', 'p3-upd-line', UPDATE_COPY.checking), 'update-checking')], foot: [] }; }
    if (!f || f.error) { queueN = 0; dropDocs(); return { body: [hook(h('p', 'p3-sg-error', f?.newer && f.error ? f.error : UPDATE_COPY.readError), 'update-read-error')], foot: [] }; }
    // #4882: Docs' run also takes the sets due for their usage sheet alone, and leaves every set due for a change of its own.
    const forDocs = docsRun !== null && !docsRun.asked, docsList = docsRun !== null && !docsRun.wide;
    if (forDocs && !rereading) picks = withPick(picks, (r.usageSheets ?? []).filter((id) => { const d = f.due[id]; return d?.state === 'due' && (d.reason === 'panel' || d.reason === 'moved'); }), true);
    // #6631: each new reading draws its own defaults under the person's choices. Theme's tick is the one the file was read for.
    // A set a check found is listed only while nothing records it: not once it's updated, turned off or off the brand's list.
    if (!rereading && (!ticks || f !== shownFile || r.catalog !== shownCat)) {
      const now = ticksWith(defaultTicks(r.catalog, f, r.queue, liveAtOpen, r.guides), picks, [...dueSetsOf(r.catalog, f), ...unrecordedOf(r.catalog, f).filter((id) => found.has(id))]);
      ticks = ticks ? { ...now, theme: ticks.theme } : now;
    }
    if (!rereading) { asked = undefined; shownFile = f; shownCat = r.catalog; rechecking = false; }
    if (!ticks) return { body: [], foot: [] };
    // #4762: until it is pressed, the Style guides row follows whether it is listed: a listing can land after the Queue.
    const guidesOn = pickedOf(picks, 'item=guides', guidesTickedOf(r.guides));
    if (ticks.guides !== guidesOn) ticks = { ...ticks, guides: guidesOn };
    const t = ticks;
    const fresh = !f.setUp;
    const rd = readingEl();
    const body: HTMLElement[] = rd ? [rd] : [];
    // A run that stopped on a failed step says so here, so a step that refused to start is never silent.
    // #3712 (Q-UD2): in the boxed warning, with its glyph, not in danger ink.
    if (r.stopped) {
      const warn = hook(h('div', 'p3-sg-note p3-sg-warn p3-upd-warn'), 'update-stopped');
      warn.append(glyph('warn'), h('span', 'p3-sg-warn-text', r.stopped.failed ? UPDATE_COPY.setsFailed(r.stopped.failed, unmarked(r.stopped.headline)) : UPDATE_COPY.stopped(STEP_TITLE[r.stopped.step], unmarked(r.stopped.headline))));
      body.push(warn);
    }
    if (fresh) body.push(h('p', 'p3-sub p3-upd-lead', UPDATE_COPY.leadFresh));
    // #3129: the add queue, then the due sets (Q2909.8 A).
    const queue = queuedOf(r.catalog, f, r.queue);
    const addable = newSetsOf(r.catalog, f);
    // #5402: the rows an agent's `update-file` lists, from the one list. `panels` (#3137): the sets with no usage panel, less
    // Due and the queue. `kept` (#3421, Q39 A): the sets whose last update kept hand edits over changes the plan makes.
    // `off` (#2956): the sets whose updates are off; never due, never in the check.
    const listed0 = queueListOf(r.catalog, f, r.queue);
    const { notChecked: unrec, kept: keptSets, off: offSets } = listed0;
    // #6631: a set the check found has a row of its own, and its update draws its panel. Unticked there, it leaves Usage panels
    // too, which has no update of a panel alone.
    const panelSets = listed0.panels.filter((id) => !found.has(id) || t.update.has(id));
    const due = [...listed0.due, ...unrec.filter((id) => found.has(id))];
    const own = (id: string, on: boolean): void => choose(withPick(picks, [id], on));
    /** #2956: turn a set's updates off or back on. The file is read again, as a Theme removal reads it (#3713 4 of 4):
     *  the Queue stays as drawn meanwhile, and the answer lists the due sets afresh, so a set turned off leaves Components
     *  · out of date and one turned back on that is due joins it. */
    const setOff = (id: string, off: boolean): void => {
      announcedOff = null;
      // #5198 slice 1: a set turned off lands in Updates off, so the disclosure opens for focus to follow it there (#4217).
      if (off) offOpen = true;
      rechecking = true;
      asked = f;
      checkedFor = null;
      lend.setUpdatesOff(id, off, t.theme);
      paint();
    };
    /** #2956: Turn off updates, in a row's ⋯: a due row's, and an up-to-date row's (#5404, owner decision Q2 A). Not offered
     *  on a single-component def, which has no set node to carry the mark. */
    const turnOffMenu = (id: string): HTMLElement | null => r.catalog.find((e) => e.id === id)?.unit !== 'components'
      ? more(id, nameOf(id), [{ role: 'update-turn-off', key: `turn-off=${id}`, label: UPDATE_COPY.turnOff, desc: UPDATE_COPY.turnOffSub, act: () => setOff(id, true) }]) : null;
    /** Theme leaves the run or comes back. Theme decides the brand the sets are measured against (#3023 Q701 B), so the
     *  file is read again, in place, and its answer lists the due sets afresh. */
    const toggleTheme = (): void => {
      own('item=theme', !t.theme);
      ticks = { ...t, theme: !t.theme };
      rechecking = true;
      asked = f;
      checkedFor = null;
      lend.check(!t.theme);
    };
    // The full check, over the due sets (and, #3137 Q3137.2 A, the panel sets while listed in), once per opening, as soon
    // as the ledger's answer is in.
    // #5484: and a Kept edits set whose edits are open, which the check reads to list them.
    const scope = [...new Set([...checkScopeOf(forDocs ? due.filter((id) => t.update.has(id)) : due, t, panelSets, keptSets), ...(forDocs ? [] : keptSets.filter((id) => editsOpen.has(id)))])];
    // #4100: with no set due, the check still runs while the file holds an icon nothing builds any more, to say which can go.
    // The answer held from before is not this check's, so nothing is read from it (`r` was taken before the ask).
    const asks0 = !rereading && (scope.length > 0 || (!!f.retired && !forDocs)) && checkedFor === null;
    if (asks0) { checkedFor = scope; lend.checkSets(scope, t.theme); }
    const chk = asks0 ? 'pending' as const : r.updateCheck;
    const answered = chk && chk !== 'pending' && checkedFor !== null ? chk : null;
    const checkOf = (id: string): CheckedSetView | undefined => answered?.sets.find((c) => c.def === id);
    // #6631: before anything is drawn or sent, whichever reading this is: an opening's, or one with the drawer open.
    if (answered && !answered.error && dropMoved(answered.sets)) return queueBody();
    // #3302 Q3302.2 A: while the check is out, each set's line as its own check landed, the set being checked now, and
    // nothing for a set not reached yet. The answer's line replaces it.
    const prog = chk === 'pending' ? r.updateProgress : null;
    const lineOf = (id: string): CheckedSetView | undefined => checkOf(id) ?? prog?.sets.find((c) => c.def === id);
    // #6823: a set counts as overwritten where Overwrite is chosen for it and it is in this run.
    const notesOf = (c: CheckedSetView): string => notesAfter(c, (id) => t.kept.get(id) === 'overwrite' && (t.update.has(id) || keptSets.includes(id)) && !lineOf(id)?.blocked, t.kept.get(c.def));
    // Q392 A on #2812: a set named as Components names it.
    const nameOf = (id: string): string => displayNameOf(r.catalog, id);
    // A check that read the not-yet-recorded sets lists each one an update would change, once, before anything is drawn.
    const add = unrec.filter((id) => { const c = answered && checkedFor?.includes(id) && !found.has(id) ? checkOf(id) : undefined; return !!c && !c.blocked && !c.upToDate; });
    if (add.length) {
      for (const id of add) found.add(id);
      ticks = { ...t, update: new Set([...t.update, ...add.filter((id) => pickedOf(picks, id))]) };
      return queueBody();
    }
    // #7098: a set only its usage sheet put in the check is listed too where it has variants Prism3 has no record of, or nobody could choose for it.
    const sheetOnly = panelSets.filter((id) => { const c = checkOf(id); return !!c && !c.blocked && c.noBaseline > 0; });
    const listed = [...new Set([...due, ...t.update, ...sheetOnly])];
    // #5011: a set the check refused (two or more sets of its name) is one the run cannot act on: a due set or, while the
    // Usage panels row is in, a panel set. It joins Can't update yet with its reason, and leaves the Usage panels row.
    // #6848: and so does a panel set the check blocks: kept there, its tick was counted while nothing ran for it.
    const refusedBy = new Map((answered?.refused ?? []).map((x) => [x.def, x.reason] as const));
    const panelOut = new Set([...refusedBy.keys(), ...(t.panels ? blockedDueOf(panelSets, answered, t.theme) : [])]);
    const panelRun = panelSets.filter((id) => !panelOut.has(id) && !sheetOnly.includes(id));
    // #3713 (2 of 4): a set the check's answer blocks for this run leaves the out-of-date rows for Can't update yet, with
    // no Remove. The rows, the hand-edit count and the saves line count only the sets that can run.
    const blocked = [...new Set([...blockedDueOf(listed, answered, t.theme), ...listed.filter((id) => refusedBy.has(id)), ...(t.panels ? panelSets.filter((id) => panelOut.has(id)) : [])])];
    const updating = listed.filter((id) => !blocked.includes(id));
    // #6758: after a check that failed, this run writes no set. Each ticked one keeps its tick and says it is left out, and the
    // line at the top says why.
    const unchecked = !!answered?.error;
    /** #7098: the sets that wait for a choice. Each is out of this run, whatever its tick, until one is made. */
    const toChoose = updating.filter((id) => waitsUnchecked(checkOf(id), t.kept.get(id)));
    const ticked = [...t.update].filter((id) => !blocked.includes(id) && !toChoose.includes(id));
    // Theme's state words (#3422 Q44 A): "Up to date" only when the recount measured the file and found it matching
    // (Q44.2 A); "Differs from the brand" when it found it differing; nothing when nothing was compared.
    const themeState = fresh || countOut ? null : themeFontsLine(liveAtOpen) ?? (themeMatchesOf(liveAtOpen) ? UPDATE_COPY.themeCurrent : themeDueOf(liveAtOpen) ? UPDATE_COPY.themeChanged : null);
    // #5198 slice 1: the queued sets this run builds: the queue less the ones held for a later update.
    // #5510 (Q-RC11 A): and less the right-to-left ones that wait for Theme, each with its tick kept (#6631).
    const waits = (id: string): string | null => waitsForTheme(f, id, t.theme);
    const runQueue = queue.filter((id) => pickedOf(picks, id) && !waits(id));
    const catalogHas = (id: string): boolean => r.catalog.some((e) => e.id === id);
    /** #5198 slice 1 (owner, 2026-12-09): the Queue as Figma's Publish dialog. Small group labels, then 40px rows: a
     *  checkbox, the group's tile, the name, one muted line and a plain status word on the right. Unchecking a row holds
     *  it: it stays in its group, dimmed, as "Held · stays for a later update". The rows that carry changes are counted
     *  for the master checkbox and the foot (`counted`, the row's own checkbox state each). */
    const counted: boolean[] = [];
    /** #5207: every row the Queue draws that the run may draw too, in order, under the group it sits in (`inGroup`), as
     *  drawn: so Update file checks out the list the person sees, held rows and the sets it can't update included. */
    const drawnRows: { readonly group: string; readonly role: string; readonly id: string; readonly tile: QueueTile; readonly name: string;
      readonly line: string | null; readonly held: boolean; readonly more: boolean }[] = [];
    const lateRows: (typeof drawnRows)[number][] = [];
    let inGroup = '';
    let themeWaits = false;   // #678
    const RUN_ROLES = new Set(['update-blocked-row', 'update-row-setup', 'update-row-theme', 'update-add-row', 'update-due-row', 'update-kept-row', 'update-row-panels', 'update-row-guides', 'update-row-specs', 'update-row-cover', 'update-row-retire', 'update-row-sizes']);
    /** A Queue row (`listRow`), and the run's record of it: a row the run checks out is listed there in its group. */
    const pickRow = (o: ListRow & { readonly late?: boolean }): HTMLElement => {
      const row = listRow(r.catalog, o);
      // `late`: a row the Queue draws after its group's main list and Kept edits (#5252's after-Theme subgroup), so the run
      // lists it there too.
      if (RUN_ROLES.has(o.role)) (o.late ? lateRows : drawnRows).push({ group: inGroup, role: o.role, id: o.id, tile: o.tile, name: o.name, line: (o.held ? o.heldLine : o.line?.textContent) || null,
        held: !!o.held, more: !!o.end?.classList.contains('p3-upd-more') });
      return row;
    };
    /** A set's "Hand-edited" badge, after its name (the owner, 2026-12-09, #5200; on a due row too, #5252), on its own
     *  class (#5251): the top bar's count is `.p3-upd-badge`. */
    const handBadge = (text = UPDATE_COPY.word.hand): HTMLElement => hook(h('span', 'p3-upd-handbadge', text), 'update-hand-badge');
    /** #6631: the sets whose row shows a choice in this draw. A choice held for any other is never sent. */
    const offered = new Set<string>();
    /** A choice made for each of `ids`, over the edits its row was drawn from: the check's, else the last one that dropped a choice here, else the pass after load. */
    const chooseFor = (ids: readonly string[], pick: HandEditChoice | ((id: string) => HandEditChoice), onPick?: (c: HandEditChoice) => void): void => {
      const c = (id: string): HandEditChoice => (typeof pick === 'function' ? pick(id) : pick);
      touched = true;
      choose({ ...picks, kept: new Map([...picks.kept, ...ids.map((id) => [id, c(id)] as const)]) });
      for (const id of ids) {
        over.set(id, lineOf(id)?.edits ?? seenEdits.get(id) ?? r.handEdits.get(id)?.edits ?? null);
        dropped.delete(id);
      }
      ticks = { ...t, kept: new Map([...t.kept, ...ids.map((id) => [id, c(id)] as const)]) };
      // #7098: for a set that waits for one, the choice is what puts it in the run.
      const into = ids.filter((id) => c(id) !== 'keep' && toChoose.includes(id));
      if (into.length) { choose(withPick(picks, into, true)); ticks = { ...ticks, update: new Set([...ticks.update, ...into]) }; }
      for (const id of ids) onPick?.(c(id));
      paint();
    };
    /** A set's choices, one group named for the set, kept in `ticks.kept` by def: Keep mine and Use Prism3's (#5484, owner decision Q-HE2 A), or those of a set that
     *  waits for one (#7098, `choicesOf`), where none is chosen until somebody picks. `onPick` runs after the choice is stored. `key` is the chosen one's,
     *  so focus finds it whichever it is, and the first one's where none is. */
    const handChoice = (role: string, key: string, id: string, onPick: (c: HandEditChoice) => void): HTMLElement => {
      offered.add(id);
      const its = choicesOf(checkOf(id)), now = chosenOf(its, t.kept.get(id));
      const g = segment(role, UPDATE_COPY.keptChoice(nameOf(id)), its.map((k) => [k, UPDATE_COPY.handChoice[k]] as const), now, (c) => { refocus = key; chooseFor([id], c, onPick); });
      g.paint(now, null);
      g.el.querySelectorAll<HTMLElement>('[role="radio"]').forEach((b, i) => { b.dataset.key = b.getAttribute('aria-checked') === 'true' || (now === null && i === 0) ? key : `${key}/other`; });
      g.el.classList.add('p3-upd-choice');
      // #7098: what a waiting set's row has to say is long, and it can have three choices, so they go under it at every width, chosen or not.
      if (its.includes('accept')) g.el.classList.add('p3-upd-choice-under');
      return g.el;
    };
    /** What Use Prism3's replaces, once it is chosen and the check has listed the edits. A variant with no record is no edit it knows of (#7098). */
    const useLine = (id: string, c: CheckedSetView | undefined): HTMLElement[] => {
      const all = (t.kept.get(id) === 'overwrite' ? c?.list ?? [] : []).filter((e) => !e.unchecked), left = all.filter((e) => e.left).length;
      const over = t.kept.get(id) === 'overwrite' ? c : undefined;
      return [...(all.length ? [line('update-use-why', UPDATE_COPY.useWhy(all.length - left, left))] : []), ...(over?.defaults?.length ? [line('update-use-stays', UPDATE_COPY.useStays(over.defaults))] : []),
        ...(over?.unrecordedDefaults?.length ? [line('update-use-stays-unrecorded', UPDATE_COPY.useStaysUnrecorded(over.unrecordedDefaults))] : [])];
    };
    const droppedLine = (id: string): HTMLElement[] => (dropped.has(id) ? [line('update-choice-dropped', dropped.get(id)!)] : []);
    /** #5484 (Q-HE3 A): what a set's row says of its edits: the press that opens them, and, open, the list drawn under the row. Each edit is
     *  the check's own (`CheckedSetView.list`). `c` undefined: a Kept edits set the check hasn't read, which the press asks for. */
    const editsOf = (id: string, c: Pick<CheckedSetView, 'list' | 'noBaseline'> | undefined, onPick: (c: HandEditChoice) => void, name = nameOf(id), allWords = UPDATE_COPY.editsAll): { readonly press: HTMLElement[]; readonly list: HTMLElement | null } => {
      const busy = !!r.agent || !!r.own || !!r.run;
      const all = c?.list ?? [], isOpen = editsOpen.has(id), key = `edits=${id}`, box = `p3-upd-edits-${id}`;
      if (c && !all.length && !isOpen) return { press: [], list: null };
      const bare = all.filter((e) => e.unchecked).length;
      const words = bare ? UPDATE_COPY.uncheckedShow(all.length - bare, bare, isOpen) : UPDATE_COPY.editsShow(c && all.length ? all.length : null, isOpen);
      const press = btn('p3-btn p3-btn-ghost p3-upd-editlink', 'update-edits-show', key, words, () => {
        if (!editsOpen.delete(id)) { editsOpen.add(id); if (!c) checkedFor = null; } else editsAll.delete(id);
        refocus = key;
        paint();
      });
      press.setAttribute('aria-label', `${words}: ${name}`);
      // Its words say which way it goes, so it carries no `aria-expanded` to say it twice.
      if (!isOpen) return { press: [press], list: null };
      press.setAttribute('aria-controls', box);
      const by = editsByVariant(all), some = editsAll.has(id) || by.length <= EDITS_INLINE ? by : by.slice(0, EDITS_INLINE);
      const wrap = hook(h('div', 'p3-upd-edits'), 'update-edits');
      wrap.id = box;
      wrap.dataset.id = id;
      if (!all.length) { wrap.append(line('update-edits-none', c ? UPDATE_COPY.editsNone : UPDATE_COPY.editsReading)); return { press: [press], list: wrap }; }
      const ul = h('ul', 'p3-upd-editlist');
      ul.setAttribute('role', 'list');
      ul.setAttribute('aria-label', `${(bare ? UPDATE_COPY.uncheckedShow(all.length - bare, bare, false) : UPDATE_COPY.editsShow(all.length, false)).replace(/^\S+ /, '')}: ${name}`);
      const value = (whose: string, text: string, color: string | undefined): HTMLElement => {
        const v = h('span', 'p3-upd-editval', `${whose} `);
        if (color) { const sw = h('span', 'p3-upd-editsw'); sw.setAttribute('aria-hidden', 'true'); sw.style.background = color; v.append(sw); }
        v.append(h('span', 'p3-upd-editword', text));
        return v;
      };
      const mine = t.kept.get(id), off = unlistOf(mine);
      some.forEach(({ variant, member, edits }, i) => {
        const li = hook(h('li', 'p3-upd-edit'), 'update-edit');
        li.append(h('p', 'p3-upd-editname', variant));
        edits.forEach((e, j) => {
          const row = h('div', 'p3-upd-editrow'), what = h('div', 'p3-upd-editwhat');
          const said = (t: string): HTMLElement => { const p = h('p', 'p3-upd-editline'); p.append(h('span', undefined, t)); return p; };
          if (e.did) what.append(said(`${UPDATE_COPY.editsDid[e.did]}: ${e.layer}`));
          if (e.unchecked) what.append(said(UPDATE_COPY.editsUnchecked));
          for (const f of e.fields) {
            const p = said(e.layer ? `${e.layer} · ${f.what}` : f.what);
            if (f.yours !== undefined) p.append(value(UPDATE_COPY.editsMine, f.yours, f.yoursColor));
            if (f.prism3 !== undefined && !e.left) p.append(value(UPDATE_COPY.editsPrism3, f.prism3, f.prism3Color));
            what.append(p);
          }
          row.append(what);
          if (e.id && r.layersGone.includes(e.id)) {
            // It takes the focus of the button it replaces, so the words are read, as Docs' does.
            const gone = hook(h('span', 'p3-upd-editline', UPDATE_COPY.editGone), 'update-edit-gone');
            gone.dataset.key = `edit=${id}/${i}/${j}`;
            gone.tabIndex = -1;
            row.append(gone);
          } else if (e.id) {
            const show = btn('p3-btn p3-btn-ghost p3-upd-editlink', 'update-edit-show', `edit=${id}/${i}/${j}`, UPDATE_COPY.editShow, () => { if (!busy) lend.showLayer(e.id); });
            // The host doesn't move the view while a write holds the file. It keeps its focus, and says it is off.
            if (busy) show.setAttribute('aria-disabled', 'true');
            show.setAttribute('aria-label', `${UPDATE_COPY.editShow}: ${[variant, e.layer].filter(Boolean).join(', ')}`);
            row.append(show);
          }
          li.append(row);
        });
        const stays = edits.some((e) => e.left) ? UPDATE_COPY.editsLeft : mine !== 'overwrite' && edits.some((e) => e.whole) ? UPDATE_COPY.keptWhole : null;
        if (stays) li.append(hook(h('p', 'p3-upd-editline', stays), 'update-edit-left'));
        // Accept as baseline's place now (Q-HE2 A): on one variant, beside Keep mine. Not where the update doesn't write the variant, so can't record it.
        // Nor in a set that holds one with no record (#7098): its own choice says what becomes of them all.
        else if (member !== undefined && mine !== 'overwrite' && !c?.noBaseline) {
          const on = off.includes(member), ekey = `unlist=${id}/${i}`, words = on ? UPDATE_COPY.relist(edits.length) : UPDATE_COPY.unlist(edits.length);
          const b = btn('p3-btn p3-btn-ghost p3-upd-editlink p3-upd-unlist', 'update-edit-unlist', ekey, words, () => {
            const next = on ? off.filter((m) => m !== member) : [...off, member];
            refocus = ekey;
            chooseFor([id], next.length ? { unlist: next } : 'keep', onPick);
          });
          b.setAttribute('aria-label', `${words}: ${variant}`);
          // The press first, so it stays where it was pressed.
          const foot = h('div', 'p3-upd-editfoot');
          foot.append(b);
          if (on) foot.append(hook(h('p', 'p3-upd-editline', UPDATE_COPY.unlisted(edits.length)), 'update-edit-unlisted'));
          li.append(foot);
        }
        ul.append(li);
      });
      wrap.append(ul);
      if (some.length < by.length) wrap.append(btn('p3-btn p3-btn-ghost p3-upd-editlink', 'update-edits-all', `edits-all=${id}`, allWords(by.length), () => { editsAll.add(id); refocus = id === THEME ? `edits=${id}` : `edit=${id}/${EDITS_INLINE}/0`; paint(); }));
      return { press: [press], list: wrap };
    };
    const word = (role: string, text: string): HTMLElement => hook(h('span', 'p3-upd-word', text), role);
    /** A component row's ⋯ (#5198 slice 1): a menu of the row's own actions, drawn while open, each item its words over its
     *  second line (the Q4 board's). Escape closes it, focus back on ⋯; ArrowDown, ArrowUp, Home and End move along its
     *  items, wrapping; a press outside it closes it (the drawer's `mousedown`). */
    const more = (id: string, name: string, items: readonly { readonly role: string; readonly key: string; readonly label: string; readonly desc?: string; readonly act: () => void }[]): HTMLElement => {
      const wrap = h('div', 'p3-popwrap p3-upd-more');
      const b = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-upd-morebtn'), 'update-more');
      b.type = 'button';
      b.dataset.key = `more=${id}`;
      b.setAttribute('aria-label', UPDATE_COPY.moreName(name));
      b.setAttribute('aria-haspopup', 'menu');
      b.setAttribute('aria-expanded', String(menuFor === id));
      b.append(glyph('more'));
      b.onclick = () => { menuFor = menuFor === id ? null : id; refocus = menuFor ? items[0].key : `more=${id}`; paint(); };
      wrap.append(b);
      if (menuFor === id) {
        const m = hook(h('div', 'p3-menu p3-upd-menu'), 'update-more-menu');
        m.setAttribute('role', 'menu');
        m.setAttribute('aria-label', name);
        for (const it of items) {
          const mi = hook(h('button', 'p3-menu-item'), it.role);
          mi.type = 'button';
          mi.dataset.key = it.key;
          mi.setAttribute('role', 'menuitem');
          // Named by its words, described by its second line, so a screen reader says the two apart. An item with no
          // second line (Components' Remove all) is its words alone.
          const lab = h('span', 'p3-menu-label', it.label);
          lab.id = `p3-upd-mi-${it.key}`;
          const two = h('span', 'p3-menu-twoline');
          two.append(lab);
          if (it.desc) {
            const desc = hook(h('span', 'p3-menu-desc', it.desc), 'update-more-desc');
            desc.id = `p3-upd-mid-${it.key}`;
            two.append(desc);
            mi.setAttribute('aria-describedby', desc.id);
          }
          mi.append(two);
          mi.setAttribute('aria-labelledby', lab.id);
          // Focus waits on ⋯ while the action's answer is out (an act that moves focus itself sets its own).
          mi.onclick = () => { menuFor = null; refocus = `more=${id}`; it.act(); paint(); };
          m.append(mi);
        }
        m.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            menuFor = null;
            refocus = `more=${id}`;
            paint();
            return;
          }
          // As the chrome's other menus move (`menuButton`): along the items, wrapping.
          const l = [...m.querySelectorAll<HTMLElement>('[role="menuitem"]')];
          const i = l.indexOf(document.activeElement as HTMLElement);
          const to = e.key === 'ArrowDown' ? l[(i + 1) % l.length] : e.key === 'ArrowUp' ? l[(i - 1 + l.length) % l.length]
            : e.key === 'Home' ? l[0] : e.key === 'End' ? l[l.length - 1] : null;
          if (to) { e.preventDefault(); to.focus(); }
        });
        wrap.append(m);
      }
      return wrap;
    };
    /** A closed disclosure at the Queue's end (#5198 slice 1): its label and count as the control, its rows under it. */
    const disclosure = (role: string, key: string, label: string, rowsIn: readonly HTMLElement[], isOpen: boolean, flip: () => void): HTMLElement => {
      const grp = hook(h('div', 'p3-upd-qgroup p3-upd-qend'), role);
      const t = hook(h('button', 'p3-btn p3-btn-ghost p3-upd-disclose p3-upd-endhead'), `${role}-show`);
      t.type = 'button';
      t.dataset.key = key;
      t.setAttribute('aria-expanded', String(isOpen));
      t.setAttribute('aria-controls', `p3-upd-${key}`);
      t.append(glyph('chevr'), h('span', 'p3-upd-endlabel', UPDATE_COPY.groupCount(label, rowsIn.length)));
      t.onclick = () => { flip(); paint(); };
      const list = h('div', 'p3-upd-qlist');
      list.id = `p3-upd-${key}`;
      list.hidden = !isOpen;
      list.append(...rowsIn);
      grp.append(t, list);
      return grp;
    };

    // File: Set up file (#3467 Q3 A: offered too on a set-up file that lacks something setup owns, unchecked by default).
    if (listed0.setup) {
      const sub = line('update-setup-line', fresh ? UPDATE_COPY.setupSub : UPDATE_COPY.setupMissing(f.setupIncomplete ?? []));
      inGroup = UPDATE_COPY.groupFile;
      const { grp, list } = group('update-item-setup', UPDATE_COPY.groupFile);
      const on = t.setup;
      counted.push(on);
      // Unchecked, it keeps its own line, which names what setup would build (#3467 Q3 A), rather than the held line.
      list.append(pickRow({ role: 'update-row-setup', id: 'setup', tile: { row: 'setup' }, name: UPDATE_COPY.setup, line: sub, word: null,
        box: pick('update-pick', on ? 'remove-item=setup' : 'add-item=setup', UPDATE_COPY.setup, on, () => { own('item=setup', !on); ticks = { ...t, setup: !on }; }, on ? 'add-item=setup' : 'remove-item=setup') }));
      body.push(grp);
    }
    // Theme (#3422 Q44 A): checked only when the file's variables differ from the brand. Else unchecked: "Up to date" when
    // the recount measured the file and found it matching (Q44.2 A), and still checkable to write it again. Its state
    // words stay today's. #5198 slice 2: its chevron slides over to what Theme would change, drawn only while there is a
    // record to say it (Q5198.5 A) and something to change (Q5198.7 A), held or not.
    {
      const themeChanges = fresh || themeDueOf(liveAtOpen);
      inGroup = UPDATE_COPY.groupTheme;
      const { grp, list } = group('update-item-theme', UPDATE_COPY.groupTheme);
      const on = t.theme;
      if (themeChanges || on) counted.push(on);
      const state = themeState === UPDATE_COPY.themeCurrent ? hook(h('span', 'p3-upd-word', themeState), 'update-theme-current')
        : countOut && !fresh ? hook(h('span', 'p3-upd-word', UPDATE_COPY.checkingSet), 'update-theme-counting') : null;
      const det = themeDetailShown(liveAtOpen);
      const chev = det ? btn('p3-btn p3-btn-ghost p3-btn-icon p3-upd-chev p3-upd-slidebtn', 'update-theme-open', 'theme-open', '', () => openSlide({ at: 'top' })) : null;
      if (chev) {
        chev.setAttribute('aria-label', UPDATE_COPY.themeRow);
        chev.append(glyph('chevr'));
      }
      // #4472 (Q-AM1 A): the brands this Theme step adds or stops writing, by name, and what becomes of frames set to one
      // that goes. A row left out of this update draws no lines, since nothing then changes; nor while the count is out, since
      // the brands in the one held may be from before a write.
      const brandLines = themeChanges && !countOut && !liveAtOpen?.error ? brandChangeLines(liveAtOpen?.brands ?? null, shownName(), undefined, undefined, lend.read().savedBrand).map((l) => line('update-theme-brand', l)) : [];
      // #678 (Q-HE4 A): what somebody changed here, wherever the file holds a theme, "Up to date" included, since that word can't cover an edit.
      // The host can't tell only where the file holds one, set up or not.
      const its = r.themeEdits === null || !fresh || themeMatchesOf(liveAtOpen) || liveAtOpen?.themeDetail || r.themeEdits?.unsure ? r.themeEdits : undefined, found = its && its.list;
      const choice = themeChoiceOf(its, themeHeld), lost = !!its && !!themeHeld && themeHeld.print !== its.print && themeHeld.choice === 'overwrite' && choice !== null;
      themeWaits = on && choice === null;
      const seg = found?.length ? segment('update-theme-choice', UPDATE_COPY.keptChoice(UPDATE_COPY.themeRow), (['keep', 'overwrite'] as const).map((c) => [c, UPDATE_COPY.handChoice[c]] as const), choice, (c) => {
        refocus = 'theme-choice';
        touched = true;
        themeHeld = { choice: c, print: its!.print };
        // Prism3's is written by this step, so choosing it puts Theme in, up to date or not.
        if (c === 'overwrite' && !t.theme) toggleTheme();
        paint();
      }) : null;
      seg?.paint(choice, null);
      seg?.el.querySelectorAll<HTMLElement>('[role="radio"]').forEach((b, i) => { b.dataset.key = b.getAttribute('aria-checked') === 'true' || (choice === null && i === 0) ? 'theme-choice' : 'theme-choice/other'; });
      seg?.el.classList.add('p3-upd-choice', 'p3-upd-choice-under');
      const row = pickRow({ role: 'update-row-theme', id: 'theme', tile: { row: 'theme' }, name: UPDATE_COPY.themeRow,
        line: themeState !== null && themeState !== UPDATE_COPY.themeCurrent ? hook(h('p', 'p3-sub p3-upd-setline', themeState), 'update-theme-state') : null,
        word: state, held: !on && !!themeChanges, end: chev, extra: [...agentBrandLine(), ...brandLines], badge: found?.length ? handBadge(its!.unsure ? UPDATE_COPY.notCheckedBadge : undefined) : null, choice: seg?.el ?? null,
        box: pick('update-pick', on ? 'remove-item=theme' : 'add-item=theme', UPDATE_COPY.groupTheme, on, toggleTheme, on ? 'add-item=theme' : 'remove-item=theme') });
      // #678 (Q-HE4 A): what the update does with what somebody changed, as chosen. After the row is recorded for the run, whose own row doesn't carry it; the checkbox is described by it.
      const words = its === null ? [UPDATE_COPY.themeUnsure, ...(on ? [UPDATE_COPY.themeWritesAll] : [])].join(' ') : !found?.length ? null
        : [lost ? UPDATE_COPY.themeDropped(themeHeld!.choice) : '', choice === null ? UPDATE_COPY.themeChoose(found.length) : choice === 'overwrite' ? (on ? UPDATE_COPY.useWhy(found.length, 0) : '') : on && its!.styles ? UPDATE_COPY.themeStyles(its!.styles) : ''].filter(Boolean).join(' ') || null;
      const text = row.querySelector('.p3-upd-qtext');
      if (words) {
        const note = line('update-theme-edits', words);
        note.id = 'p3-upd-theme-edits';
        row.dataset.tall = 'true';
        text?.append(note);
        row.querySelector('[role="checkbox"]')?.setAttribute('aria-describedby', note.id);
      }
      if (found?.length && choice === 'keep' && its!.contrast) { text?.append(line('update-theme-contrast', its!.contrast)); row.dataset.tall = 'true'; }
      const edits = found?.length ? editsOf(THEME, { list: found, noBaseline: 0 }, () => {}, UPDATE_COPY.themeRow, UPDATE_COPY.themeEditsAll) : null;
      if (edits) text?.append(...edits.press);
      list.append(row);
      if (edits?.list) list.append(edits.list);
      body.push(grp);
    }

    // Components: the add queue (#3129), then the due sets (Q2909.8 A), then Kept edits (#3421) and the sets not checked yet.
    inGroup = UPDATE_COPY.components;
    const comps = group('update-group-components', UPDATE_COPY.components, queue.length + updating.length + keptSets.length);
    if (queue.length) {
      // Q3129.8 A, from two rows up; since the owner's decision of 2026-12-09 (#5200), Remove all is in a ⋯ menu on the
      // Components label, as each added row's Remove from queue is: holds stay in checkboxes, removals in menus.
      if (queue.length >= 2) comps.head.append(more(COMPONENTS_MENU, UPDATE_COPY.components, [{ role: 'update-remove-all', key: 'remove-all', label: UPDATE_COPY.removeAll, act: () => {
        refocus = afterRemove(`pick-add=${queue[queue.length - 1]}`);
        choose(withPick(picks, queue, null));
        lend.queueSets(queue, false);
      } }]));
      const rowsAll = groupsOf(r.catalog).flatMap((sec) => sec.rows);
      for (const id of queue) {
        const name = nameOf(id);
        const wait = waits(id), on = !wait && pickedOf(picks, id);
        if (!wait) counted.push(on);
        // Where it lands, when its name is not its page's (a part set, or a set on a shared page).
        const page = rowsAll.find((x) => x.ids.includes(id))?.page ?? null;
        const where = page && sentenceCase(page) !== name ? hook(h('span', 'p3-cp-where p3-upd-where', GROUPS_COPY.page(page)), 'update-add-page') : null;
        // #3306 Q3306.5 A, board B1: the sets this one nests that the file lacks and no ticked row adds, "+ Badge". #6631: one
        // whose own row is unticked is built with this one all the same, so it's named, a private part with a row included.
        const needs = inListOrder(r.catalog, [...neededOf(r.catalog, [id], f.present).keys()].filter((n) => queue.includes(n) ? !runQueue.includes(n) : !isPrivate(n))).map(nameOf);
        const key = `pick-add=${id}`;
        // The ⋯ menu's Remove from queue is a queue write, as Components' boxes are, so a teammate sees it.
        const menu = more(id, name, [{ role: 'update-remove', key: `remove=${id}`, label: UPDATE_COPY.removeFromQueue, desc: UPDATE_COPY.removeFromQueueSub, act: () => {
          refocus = afterRemove(key);
          choose(withPick(picks, [id], null));
          lend.queueSets([id], false);
        } }]);
        comps.list.append(pickRow({ role: 'update-add-row', id, tile: { comp: id }, name, held: !on, end: menu, ...(wait ? { heldLine: wait } : {}),
          line: needs.length ? line('update-add-needs', UPDATE_COPY.needs(needs)) : null,
          word: word('update-row-word', wait ? SET_STATUS_WORD.queued : UPDATE_COPY.added), extra: where ? [where] : [],
          box: Object.assign(pick('update-pick', key, name, on, () => own(id, !on), key), { disabled: !!wait }) }));
      }
    } else if (fresh && addable.length) {
      // Q3129.9 A, Q3129.10 A: a file that is not set up starts with nothing queued; Add all writes every set it lacks
      // into the queue, as Components' Select all does.
      comps.grp.append(hook(h('p', 'p3-sub p3-upd-sub', UPDATE_COPY.queueFresh(addable.length)), 'update-add-line'),
        hook(h('p', 'p3-sub p3-upd-sub', STARTER_COPY.holds), 'update-starter-line'));
      // Q-FR3 A: the starter set, or all of them.
      const starter = starterToAdd(r.catalog, f.present), offers = h('div', 'p3-upd-offers');
      const offer = (role: string, key: string, label: string, ids: readonly string[]): HTMLButtonElement =>
        btn('p3-btn p3-btn-page', role, key, label, () => { refocus = `pick-add=${inListOrder(r.catalog, [...ids])[0]}`; choose(withPick(picks, ids, true)); lend.queueSets(ids, true); });
      offers.append(offer('update-add-starter', 'add-starter', STARTER_COPY.add, starter), offer('update-add-all', 'add-all', UPDATE_COPY.addAll(addable.length), addable));
      comps.grp.append(offers);
    }
    // #7098: one choice for every set that waits, in a file where many do. Each row keeps its own.
    if (toChoose.length > 1) {
      const row = hook(h('div', 'p3-upd-handrow'), 'update-unchecked-all'), all = [...toChoose], can = all.filter((id) => checkOf(id)?.overwriteEnds?.accept);
      const press = (role: string, c: Parameters<typeof chooseFor>[1], label: string, ids = all): HTMLButtonElement => btn('p3-btn p3-btn-page', role, role, label, () => { refocus = `hand=${ids[0]}`; chooseFor(ids, c); });
      row.append(h('span', 'p3-sub', UPDATE_COPY.uncheckedAll(all.length, all.reduce((n, id) => n + (checkOf(id)?.handEdited ?? 0), 0), can.length)), press('update-overwrite-all', (id) => replaceOnly(checkOf(id)), UPDATE_COPY.overwriteAll(all.length)), ...(can.length ? [press('update-accept-all', 'accept', UPDATE_COPY.acceptAll(can.length, all.length), can)] : []));
      comps.list.before(row);
    }
    const pending = new Set<string>();
    // #5252 (the owner, 2026-12-11, option D): the due sets Theme unblocks, those the check found held only by variables
    // and styles Theme writes first, sit in their own subgroup under Components, the reason said once under its heading,
    // never on each row. Every other set stays in the main list.
    const afterTheme = h('div', 'p3-upd-qlist');
    for (const id of updating) {
      const d = f.due[id];
      const shown = lineOf(id);
      const waits = toChoose.includes(id), on = t.update.has(id) && !waits;
      if (!unchecked && !waits) counted.push(on);
      const name = nameOf(id);
      // The second line: the check's ("4 of 30 variants change") once it has read the set; while it reads, "Checking…";
      // before it, nothing (#3302 Q3302.2 A). #5867: why it is due heads the line, unless that is the brand's settings, the
      // usual reason, which goes unsaid.
      const held = !!shown?.blocked && t.theme && !!shown.themeBlocked;
      const text = shown ? UPDATE_COPY.checked(shown, t.theme, nameOf) : prog?.next === id ? UPDATE_COPY.checkingSet : '';
      const sw = statusWordOf(d, shown?.handEdited ?? r.handEdits.get(id)?.edited ?? 0);
      const why = sw && sw !== 'hand' && sw !== 'settings' && !text.startsWith(UPDATE_COPY.word[sw]) ? hook(h('span', undefined, UPDATE_COPY.word[sw]), 'update-set-due') : null;
      const check = hook(h('p', 'p3-sub p3-upd-setline'), 'update-set-check');
      check.append(...(why ? [why] : []), ...(why && text && !held ? [' · '] : []), ...(text && !held ? [text] : []));
      check.dataset.state = shown ? 'checked' : prog?.next === id ? 'checking' : chk === 'pending' ? 'waiting' : 'none';
      if (shown && pendingLines.has(id)) armEnter(`update-line=${id}`);
      if (entering(`update-line=${id}`)) check.dataset.land = 'true';
      if (!shown && chk === 'pending') pending.add(id);
      const extra: HTMLElement[] = [];
      // #5016 (owner decision 2026-12-06): its update also draws the set's usage panel, which the Usage panels row leaves
      // out because this row covers it (`panelSetsOf`): the set has none while Docs has the usage panels on. #6631: with that
      // row out, in a file that lacks the template's sets, the run doesn't build the template, so no panel is drawn.
      if (r.panels && f.unpaneled?.includes(id)) extra.push(line('update-due-panel', UPDATE_COPY.duePanel));
      // #2831: on a published set, what the update breaks for library consumers, under the set.
      if (shown?.breaks && (!shown.blocked || shown.themeBlocked)) extra.push(hook(h('p', 'p3-sub p3-upd-setline p3-upd-breaks', shown.breaks), 'update-set-breaks'));
      // #5466 (owner decision C): the layers its update rebuilds with a new id, on any set.
      // #7098: one that waits only for its variants with no record says it shortly, since its list names them.
      const notes = !shown?.rebuilds || (shown.blocked && !shown.themeBlocked) ? '' : waits && (shown.overwriteEnds?.accept || shown.overwriteEnds?.stuck) ? [UPDATE_COPY.uncheckedWhy(shown), notesAfter(shown, () => true)].filter(Boolean).join(' ') : notesOf(shown);
      if (notes) extra.push(line('update-set-rebuilds', notes));
      const menu = turnOffMenu(id);
      // #5252 (the owner, 2026-12-10): a due set with hand edits reads as a Kept edits row does: the "Hand-edited" badge
      // after its name and its own two choices in the status column, before its ⋯. The
      // foot's one "Hand edits" select is gone; each set carries its own choice, which the update sends by def (`sets`).
      const hand = sw === 'hand';
      // #7098: one with variants Prism3 has no record of takes its choice on the same control, and waits, unticked, until it is made.
      const bare = !!shown && !shown.blocked && shown.noBaseline > 0;
      if (hand || bare) extra.unshift(...droppedLine(id));
      // An unticked set waits as it is, so its edits are not in question.
      const edits = (hand || bare) && shown && (on || waits) && !unchecked && !held ? editsOf(id, shown, () => {}) : null;
      if (edits) extra.push(...useLine(id, shown), ...edits.press);
      (held ? afterTheme : comps.list).append(pickRow({ role: 'update-due-row', id, tile: { comp: id }, name, line: held && !why ? null : check, held: (!on && !waits) || unchecked, end: menu, extra, late: held,
        // #5867: a held row still says why it is due: the reason, then that it is held.
        ...(unchecked && on ? { heldLine: UPDATE_COPY.notChecked } : why ? { heldLine: `${why.textContent} · ${UPDATE_COPY.held}` } : {}),
        badge: hand ? handBadge() : bare ? handBadge(UPDATE_COPY.notCheckedBadge) : null, choice: hand || bare ? handChoice('update-hand-choice', `hand=${id}`, id, () => {}) : null,
        word: null,
        box: Object.assign(pick(on ? 'update-remove-due' : 'update-add-back', on ? `remove-due=${id}` : `add-due=${id}`, name, on, () => {
          own(id, !on);
          const next = new Set(t.update);
          if (on) next.delete(id); else next.add(id);
          ticks = { ...t, update: next };
        }, on ? `add-due=${id}` : `remove-due=${id}`), { disabled: waits }) }));
      if (edits?.list) comps.list.append(edits.list);
    }
    pendingLines = pending;
    if (afterTheme.children.length) {
      const n = afterTheme.children.length;
      const sub = hook(h('div', 'p3-upd-qgroup p3-upd-subgroup'), 'update-group-after-theme');
      const head = h('div', 'p3-upd-grouphead');
      head.append(withCount(hook(h('h4', 'p3-card-title p3-upd-subtitle', UPDATE_COPY.afterThemeTitle), 'update-subgroup-title'), n));
      sub.append(head, hook(h('p', 'p3-sub p3-upd-sub', UPDATE_COPY.afterThemeWhy(n)), 'update-after-theme-why'), afterTheme);
      comps.list.after(sub);
    }
    // #3421 (Q39 A): each set whose last update kept hand edits over changes the plan makes, what they hold back, and its
    // own choice in the status word's place: Keep mine (it stays listed) or Use Prism3's.
    for (const id of keptSets) {
      const d = f.due[id];
      // The scoped check reads a Kept edits set only once it is to run, so a choice asks it again over the new scope.
      const picked = (c: HandEditChoice): void => { own(id, c !== 'keep'); checkedFor = null; };
      const sw = handChoice('update-kept-choice', `kept=${id}`, id, picked);
      // #5198 slice 1: a Kept edits row has no checkbox; its choice is its in or out. Use Prism3's, or an edit no longer to list, runs
      // it, so it counts for the master and the foot, as the tab counts it (`keptRun`); Keep leaves it as it is, uncounted.
      // #6631: so the choice is kept as its tick or untick too, for when Theme makes it a row with a checkbox.
      if (!unchecked && (t.kept.get(id) ?? 'keep') !== 'keep') counted.push(true);
      const shownK = (t.kept.get(id) ?? 'keep') !== 'keep' ? lineOf(id) : undefined;
      const edits = unchecked ? null : editsOf(id, lineOf(id), picked);
      // The owner (2026-12-09, #5200): "Hand-edited" is a quiet badge right after the name; the choice stands alone in the
      // status column, named by its old label (`keptChoice`), so the second line keeps the row's full width. The badge is
      // a hairline pill of its own (`.p3-upd-handbadge`, the owner's option B; #5251: not the top bar count's class): the Style guide's tag fills with `fill-1`, the
      // drawer body's own ground, so it would draw no edge there.
      comps.list.append(pickRow({ role: 'update-kept-row', id, tile: { comp: id }, name: nameOf(id), box: null, choice: sw,
        ...(unchecked && (t.kept.get(id) ?? 'keep') !== 'keep' ? { held: true, heldLine: UPDATE_COPY.notChecked } : {}),
        line: d?.state === 'kept' ? hook(h('p', 'p3-sub p3-upd-setline', UPDATE_COPY.keptLine(d.held)), 'update-kept-held') : null,
        word: null, badge: handBadge(),
        extra: [...droppedLine(id), ...(shownK ? [hook(h('p', 'p3-sub p3-upd-setline p3-upd-will', UPDATE_COPY.checked(shownK, t.theme, nameOf)), 'update-set-check'),
          // #5466: overwriting a hand edit is where a layer kept from moving is rebuilt.
          ...(shownK.rebuilds && (!shownK.blocked || shownK.themeBlocked) && notesOf(shownK) ? [line('update-set-rebuilds', notesOf(shownK))] : [])] : []), ...(edits ? [...useLine(id, lineOf(id)), ...edits.press] : [])] }));
      if (edits?.list) comps.list.append(edits.list);
    }
    // #5207: the after-Theme rows follow Kept edits in the run, as the Queue draws them.
    drawnRows.push(...lateRows);
    if (unrec.length && !unrec.every((id) => found.has(id) || checkOf(id))) {
      // Built before the ledger: only the full check can say. Checked, each one with changes joins the run.
      const row = hook(h('div', 'p3-upd-handrow'), 'update-unrecorded');
      row.append(h('span', 'p3-sub', UPDATE_COPY.unrecorded(unrec.length)),
        btn('p3-btn p3-btn-page', 'update-check-unrecorded', 'unrecorded', UPDATE_COPY.checkUnrecorded(unrec.length), () => {
          checkedFor = [...due, ...unrec];
          lend.checkSets(checkedFor, t.theme);
        }));
      comps.grp.append(row);
    }
    // #2956: a turn off or back on the host could not write says so, in the check's own error ink. DRAFT.
    let offErr: HTMLElement | null = null;
    if (r.updatesOffError) {
      const e = r.updatesOffError;
      offErr = hook(h('p', 'p3-sg-error', `${e.off ? UPDATE_COPY.turnOff : UPDATE_COPY.turnOn}: ${e.error}.`), 'update-off-error');
      offErr.id = 'p3-upd-off-error';
      // #4218: said once as it lands (an alert), and kept as the description of the button that was refused.
      const said = JSON.stringify([e.def, e.off, e.error]);
      if (announcedOff !== said) { announcedOff = said; offErr.setAttribute('role', 'alert'); }
      comps.grp.append(offErr);
    }
    if (comps.list.children.length || comps.grp.children.length > 2) body.push(comps.grp);

    // Docs: the Usage panels group (#3137 Q3137.1 A, Q3137.5 A) and the Style guides row (#4762, #4480 Q2 A).
    inGroup = UPDATE_COPY.groupDocsOnly;
    const docs = group('update-group-docs', UPDATE_COPY.groupDocsOnly);
    if (panelRun.length) {
      const names = hook(h('div', 'p3-upd-sets'), 'update-panels-sets');
      for (const id of panelRun) {
        const row = hook(h('div', 'p3-upd-addrow'), 'update-panels-row');
        row.dataset.id = id;
        row.append(h('span', 'p3-upd-setname', nameOf(id)));
        names.append(row);
      }
      const all = (f.unpaneled?.length ?? 0) >= (f.panelLeads ?? Infinity);
      const extra: HTMLElement[] = [hook(h('p', 'p3-sub p3-upd-setline', all ? UPDATE_COPY.panelsAll : UPDATE_COPY.panelsSome(panelRun.length)), 'update-panels-line')];
      if (panelRun.length > PANELS_INLINE) {
        // Past six, the names sit under a disclosure, closed as the drawer opens.
        const show = hook(h('button', 'p3-btn p3-btn-ghost p3-upd-disclose'), 'update-panels-show');
        show.type = 'button';
        show.dataset.key = 'panels-show';
        show.setAttribute('aria-expanded', String(panelsOpen));
        show.setAttribute('aria-controls', 'p3-upd-panels-sets');
        show.append(glyph('chev'), document.createTextNode(UPDATE_COPY.panelsShow(panelRun.length)));
        show.onclick = () => { panelsOpen = !panelsOpen; paint(); };
        names.id = 'p3-upd-panels-sets';
        names.hidden = !panelsOpen;
        extra.push(show);
      }
      extra.push(names);
      // The scoped check reads the panel sets only while they are in, so a hold or a check asks it again over the new scope.
      const on = t.panels;
      if (!unchecked) counted.push(on);
      const flip = (): void => { own('item=panels', !on); ticks = { ...t, panels: !on }; checkedFor = null; };
      docs.list.append(pickRow({ role: 'update-row-panels', id: 'panels', tile: { row: 'usage-panels' }, name: UPDATE_COPY.panels, held: !on || unchecked, ...(unchecked && on ? { heldLine: UPDATE_COPY.notChecked } : {}), extra,
        line: line('update-panels-count', UPDATE_COPY.panelsCount(panelRun.length)), word: null,
        box: pick('update-pick', on ? 'remove-item=panels' : 'add-item=panels', UPDATE_COPY.panels, on, flip, on ? 'add-item=panels' : 'remove-item=panels') }));
    }
    const guides = r.guides;
    if (guidesTickedOf(guides)) {
      const on = t.guides;
      counted.push(on);
      const flip = (): void => { own('item=guides', !on); ticks = { ...t, guides: !on }; };
      docs.list.append(pickRow({ role: 'update-row-guides', id: 'guides', tile: { row: 'style-guides' }, name: UPDATE_COPY.guides, held: !on,
        line: guides === null ? null : line('update-guides-count', UPDATE_COPY.guidesCount(guides)), word: null,
        extra: [line('update-guides-line', UPDATE_COPY.guidesSub)],
        box: pick('update-pick', on ? 'remove-item=guides' : 'add-item=guides', UPDATE_COPY.guides, on, flip, on ? 'add-item=guides' : 'remove-item=guides') }));
    }
    // #4876: the Specs row, while a component Docs keeps a spec for has none drawn, or one behind.
    const specRun = specRunOf(f, r.specsKept ?? null, r.leads ?? [], runQueue);
    if (specRun.length) {
      const on = t.specs;
      counted.push(on);
      docs.list.append(pickRow({ role: 'update-row-specs', id: 'specs', tile: { row: 'usage-panels' }, name: UPDATE_COPY.specs, held: !on, word: null,
        line: line('update-specs-count', UPDATE_COPY.specsCount(specRun.length)),
        box: pick('update-pick', on ? 'remove-item=specs' : 'add-item=specs', UPDATE_COPY.specs, on, () => { own('item=specs', !on); ticks = { ...t, specs: !on }; }, on ? 'add-item=specs' : 'remove-item=specs') }));
    }
    // #5415 (owner decision 2026-12-22): the Cover row, only once a cover is added in Docs, while it is to draw or behind.
    if (listed0.cover) {
      const on = t.cover;
      counted.push(on);
      docs.list.append(pickRow({ role: 'update-row-cover', id: 'cover', tile: { row: 'setup' }, name: UPDATE_COPY.cover, held: !on, word: null,
        line: line('update-cover-line', UPDATE_COPY.coverLine[listed0.cover]),
        box: pick('update-pick', on ? 'remove-item=cover' : 'add-item=cover', UPDATE_COPY.cover, on, () => { own('item=cover', !on); ticks = { ...t, cover: !on }; }, on ? 'add-item=cover' : 'remove-item=cover') }));
    }
    if (docs.list.children.length) { withCount(docs.head.firstElementChild as HTMLElement, docs.list.children.length); body.push(docs.grp); }
    // #5556: THE SIZES THE BRAND TURNED OFF, opt-in as the icons below are: unticked as the drawer opens, never ticked by the
    // master, and only for the sets this run updates. What stays is listed whether or not anything can go.
    const sizes = answered?.sizes;
    const sizeOffer = sizesOfferFor(sizes, ticked);
    const sizeKey = sizesKey(sizeOffer);
    const sizesOn = sizeKey !== null && sizesFor === sizeKey;
    if (sizes && (sizeKey || sizes.kept.length)) {
      inGroup = UPDATE_COPY.groupSizes;
      const { grp, list } = group('update-group-sizes', UPDATE_COPY.groupSizes);
      if (sizesOn) counted.push(true);
      list.append(pickRow({ role: 'update-row-sizes', id: 'sizes', tile: { comp: sizeOffer[0]?.def ?? 'button' }, name: UPDATE_COPY.dropSizes, word: null,
        line: null,
        extra: [...sizeOffer.map((x) => line('update-sizes-set', UPDATE_COPY.dropSizesLine(nameOf(x.def), x.sizes, x.variants))),
          ...(sizeKey ? [line('update-sizes-rule', UPDATE_COPY.dropSizesRule), line('update-sizes-unseen', UPDATE_COPY.dropSizesUnseen), line('update-sizes-limit', UPDATE_COPY.dropSizesLimit)] : []), ...sizes.kept.map((x) => line('update-sizes-kept', x))],
        box: sizeKey ? pick('update-pick', 'sizes', UPDATE_COPY.dropSizes, sizesOn, () => chooseRemovals(retireFor, sizesOn ? null : sizeKey), 'sizes') : null }));
      body.push(grp);
    }
    // #4100: THE OPT-IN ICON DELETE. Unticked as the drawer opens, and never ticked by the master: a delete is chosen on
    // its own row, with the icons named. An offer of none lists only what stays, with nothing to tick.
    const icons = answered?.retire;
    const iconKey = retireKey(icons);
    const retireOn = iconKey !== null && retireFor === iconKey;
    if (icons) {
      inGroup = UPDATE_COPY.groupIcons;
      const { grp, list } = group('update-group-icons', UPDATE_COPY.groupIcons);
      if (retireOn) counted.push(true);
      list.append(pickRow({ role: 'update-row-retire', id: 'retire', tile: { comp: 'icon' }, name: UPDATE_COPY.retire, word: null,
        line: iconKey ? line('update-retire-names', UPDATE_COPY.retireLine(icons.offer.map((x) => x.name))) : null,
        extra: [...(iconKey ? [line('update-retire-rule', UPDATE_COPY.retireRule)] : []), ...byWhy(icons.kept).map((x) => line('update-retire-kept', UPDATE_COPY.retireKept(x)))],
        box: iconKey ? pick('update-pick', 'retire', UPDATE_COPY.retire, retireOn, () => chooseRemovals(retireOn ? null : iconKey, sizesFor), 'retire') : null }));
      body.push(grp);
    }
    // #6631: the first full answer of an opening. A tick on a row that is gone, and a choice no row offers, are dropped, so
    // neither comes back with the row later. Unticks stay. A set the check blocks keeps its choice for when it can run.
    if (settle && !docsRun && !rereading && (checkedFor === null || (answered && !answered.error && chk !== staleCheck))) {
      settle = false;
      const there = new Set([...drawnRows.map((x) => x.id), ...lateRows.map((x) => x.id), ...unrec, ...blocked]);
      picks = { ...picks, own: ticksUsed(picks.own, [...picks.own.keys()].filter((k) => !there.has(k.replace(/^item=/, '')))),
        kept: new Map([...picks.kept].filter(([id]) => offered.has(id) || blocked.includes(id))) };
      if (retireFor !== retireKey(answered?.retire)) retireFor = null;
      if (sizesFor !== sizesKey(sizesOfferFor(answered?.sizes, ticked))) sizesFor = null;
    }
    // Can't update (#3713, #5011): each set the check blocks, its reason under its name, nothing to choose. #5867 (owner
    // decision Q5867.1 A): below the work, each row's warning in the checkbox's place; the foot counts them.
    if (blocked.length) {
      inGroup = UPDATE_COPY.cantUpdate;
      const { grp, list } = group('update-group-blocked', UPDATE_COPY.cantUpdate, blocked.length);
      for (const id of blocked) {
        const why = checkOf(id)?.reasons ?? (refusedBy.has(id) ? [refusedBy.get(id)!] : undefined);
        list.append(pickRow({ role: 'update-blocked-row', id, tile: { stand: 'lock' }, name: nameOf(id), box: null, mark: hook(glyph('warn'), 'update-blocked-mark'),
          line: hook(h('p', 'p3-sub p3-upd-setline', blockedReason(why, t.theme, nameOf)), 'update-blocked-why'), word: null }));
      }
      body.push(grp);
    }
    // A version is saved before the update, the out-of-date sets and the panels alike (#3137): said on the foot's line, by the
    // button it is about (#5867).
    const saves = !unchecked && (retireOn || ticked.length > 0 || (t.panels && panelRun.length > 0) || keptSets.some((id) => (t.kept.get(id) ?? 'keep') !== 'keep'));

    // A tick left on from when the row was listed never runs a step the Queue no longer shows.
    const t2 = listedTicks(ticks ?? t, guides);
    const keptRun = keptSets.filter((id) => (t2.kept.get(id) ?? 'keep') !== 'keep').length;
    const items = queueItemsOf({ setup: t2.setup && setupOfferedOf(f), theme: t2.theme, added: runQueue.length, due: ticked.length, kept: keptRun, panels: t2.panels && panelRun.length > 0, guides: t2.guides && guidesTickedOf(guides), icons: retireOn, sizes: sizesOn, specs: t2.specs && specRun.length > 0, cover: t2.cover && !!f.cover });
    queueN = items;
    // #5198 slice 1: the master checkbox, "In this update (12 of 15)", over the rows that carry changes: checked while every
    // one is in, mixed while some are, and a press puts every one in, or, all in, holds every one.
    const k = counted.filter(Boolean).length;
    const n = counted.length;
    // #6631: the last tick unticked by hand clears the list, as the master does. A set that waits for Theme keeps its own tick
    // through that, and unticking Theme itself over one is no clear, since the set is still to come.
    const coming = queue.filter((id) => waits(id) && pickedOf(picks, id));
    if (pressed && n > 0 && k === 0 && !(coming.length && pressed.endsWith('item=theme'))) choose(cleared(withPick(picks, coming, true)));
    pressed = null;
    if (n > 0) {
      const state = masterOf(k, n);
      // The owner (2026-12-09, #5200): the master is its own row above every group, ruled off from them, so it reads as
      // covering Theme, Components and Docs, not as Theme's checkbox. Groups have no checkbox of their own.
      const { m, row: mrow } = masterBox('update-master', 'master', state, withCount(hook(h('span', 'p3-upd-mastertext', UPDATE_COPY.inUpdate), 'update-master-text'), UPDATE_COPY.countOf(k, n)));
      m.onclick = () => {
        touched = true;
        const on = state !== 'on';
        const themeChanges = fresh || themeDueOf(liveAtOpen);
        const theme = on ? t.theme || !!themeChanges : false;
        // Holding every row puts every set back on Keep, a Kept edits row's own way out of this update; checking every row
        // leaves their choices as they are (a Kept row on Keep is not counted, so the master still reads all in).
        const next: Ticks = { ...t, setup: setupOfferedOf(f) ? on : t.setup, update: on ? new Set([...t.update, ...updating]) : new Set(), panels: on && (panelRun.length > 0 || t.panels), guides: on && (guidesTickedOf(guides) || t.guides), specs: on && (specRun.length > 0 || t.specs), cover: on && (!!f.cover || t.cover), theme,
          kept: on ? t.kept : new Map() };
        // #6631: every row in, or every row out, a row that arrives later included. Set up file and Theme can be ticked by hand
        // while their defaults are off, so those two are kept as pressed.
        picks = { cleared: !on, kept: next.kept, own: new Map([...(on && next.setup ? [['item=setup', true] as const] : []), ...(theme ? [['item=theme', true] as const] : [])]) };
        // Every row in or out is the whole of what they chose, on Docs' list too.
        if (docsRun) docsRun = { ...docsRun, held: picks };
        if (!on) chooseRemovals(null, null);
        checkedFor = null;
        refocus = 'master';
        if (theme !== t.theme) {
          // Theme decides the brand the sets are measured against (#3023 Q701 B), so the file is read again, in place.
          ticks = next;
          rechecking = true;
          asked = f;
          lend.check(theme);
        } else ticks = next;
        paint();
      };
      // At the head of the list, after the read's progress, a stopped run's warning and the first-run line.
      const at = body.findIndex((b) => !['update-stopped', 'update-reading'].includes(b.dataset.p3 ?? '') && !b.classList.contains('p3-upd-lead'));
      body.splice(at < 0 ? body.length : at, 0, mrow);
    }
    const empty = n === 0 && items === 0 && !countOut && !toChoose.length;
    if (empty) {
      // Board B6: the empty Queue says so, says where items come from, then shows the last check. #5867: each a card, the
      // last check with its mark and Check again on its row, above Theme, which can still be written again.
      const at = body.indexOf(body.find((x) => x.dataset.p3 !== 'update-stopped' && x.dataset.p3 !== 'update-reading') ?? body[body.length - 1]);
      const none = h('section', 'p3-upd-runcard');
      none.append(hook(h('h3', 'p3-upd-runtitle', UPDATE_COPY.empty), 'update-empty'), hook(h('p', 'p3-sub', UPDATE_COPY.emptyLead), 'update-empty-lead'));
      const last = hook(h('section', 'p3-upd-lastcheck'), 'update-group-left');
      // #6848: a set blocked only for its usage panel is not out of date: its drawing is current.
      const out = updating.length + blocked.filter((id) => listed.includes(id)).length;
      last.dataset.tone = out ? 'warn' : 'ok';
      const text = h('div', 'p3-upd-qtext');
      text.append(hook(h('h3', 'p3-upd-runtitle', UPDATE_COPY.lastCheck), 'update-group-title'));
      if (f.present.length) text.append(hook(h('p', 'p3-sub', out ? UPDATE_COPY.setsOutOfDate(out) : UPDATE_COPY.setsUpToDate(f.present.filter(catalogHas).length - unrec.length - offSets.length)), 'update-last-sets'));
      last.append(statusLead('done', out ? 'warn' : 'ok'), text, btn('p3-btn p3-btn-page p3-upd-again', 'update-check-again', 'check-again', UPDATE_COPY.checkAgain, () => { refocus = 'check-again'; readAfresh(); if (liveAtOpen?.error) failedCount = liveAtOpen; paint(); }));
      body.splice(at < 0 ? body.length : at, 0, none, last);
    }
    // #5198 slice 1: the closed disclosures at the end: the sets with nothing to update, and the sets whose updates are off.
    const same = f.present.filter((id) => (f.due[id]?.state ?? 'unrecorded') === 'current' && !blocked.includes(id) && !updating.includes(id) && !keptSets.includes(id) && catalogHas(id));
    if (same.length) body.push(disclosure('update-unchanged', 'unchanged', UPDATE_COPY.unchanged, inListOrder(r.catalog, same).map((id) =>
      pickRow({ role: 'update-unchanged-row', id, tile: { comp: id }, name: nameOf(id), box: null, line: null, word: word('update-row-word', UPDATE_COPY.themeCurrent), end: turnOffMenu(id) })), unchangedOpen, () => { unchangedOpen = !unchangedOpen; }));
    // #2956 (owner decisions 2026-11-17): each set Update file leaves as it is, the quiet reason line only when the update
    // turned it off by itself, and "Turn updates back on".
    // #5510 (L8 A): then each right-to-left set a brand doesn't list, which only its list and Theme bring back (`offRowsOf`).
    const offRows = offRowsOf(r.catalog, f);
    if (offRows.length) body.push(disclosure('update-group-off', 'updates-off', UPDATE_COPY.off, offRows.map(({ id, line: why, turnOn }) => {
      const name = rtlEntry(id)?.name ?? nameOf(id);
      const on = turnOn ? btn('p3-btn p3-btn-page p3-upd-turnon', 'update-turn-on', `turn-on=${id}`, UPDATE_COPY.turnOn, () => setOff(id, false)) : null;
      on?.setAttribute('aria-label', UPDATE_COPY.turnOnName(name));
      return pickRow({ role: 'update-off-row', id, tile: { comp: id }, name, box: null, ...(on ? { end: on } : {}),
        line: why ? hook(h('p', 'p3-sub p3-upd-setline', why), 'update-off-reason') : null, word: null });
    }), offOpen, () => { offOpen = !offOpen; }));
    if (offErr && r.updatesOffError) {
      const e = r.updatesOffError;
      body.find((b) => b.dataset.p3 === 'update-group-off')?.querySelector(`[data-key="${CSS.escape(`turn-${e.off ? 'off' : 'on'}=${e.def}`)}"]`)?.setAttribute('aria-describedby', offErr.id);
    }

    // #6758: why the check failed and what is left out of this update, at the top, where the list opens.
    const failedNote = unchecked && checkedFor?.length ? hook(h('div', 'p3-sg-note p3-sg-warn p3-upd-warn'), 'update-check-error') : null;
    if (failedNote) {
      const left = [...ticked.map(nameOf), ...keptSets.filter((id) => (t.kept.get(id) ?? 'keep') !== 'keep').map(nameOf), ...(t.panels && panelRun.length ? [UPDATE_COPY.panels] : [])];
      failedNote.id = 'p3-upd-checkerror';
      failedNote.append(glyph('warn'), h('span', 'p3-sg-warn-text', UPDATE_COPY.checkError(answered!.error!, left)));
      body.splice(rd ? 1 : 0, 0, failedNote);
    }

    // The update waits on the check's answer: its counts are what the person reviews, and its hash what the update echoes.
    const updatable = answered ? updateDefsOf({ ...t2, update: new Set([...t2.update].filter((id) => !toChoose.includes(id))) }, answered, panelRun, keptSets) : [];
    const steps = stepsOf({ ...t2, update: new Set(updatable) }, f, runQueue, retireOn, specRun.length > 0);
    const asks = [...t2.update].some((id) => !toChoose.includes(id)) || (t2.panels && panelRun.length > 0) || keptSets.some((id) => (t2.kept.get(id) ?? 'keep') !== 'keep');
    const waiting = asks && !answered;
    // #3711 (Q-UF2 A): the changes this update passes on to files that use the library, named above the button, which
    // carries their count, so the click is the acknowledgement.
    const lib = libraryChangesOf(updatable, answered);
    const go = hook(h('button', 'p3-btn p3-btn-primary p3-upd-go'), 'update-go');
    go.type = 'button';
    go.dataset.key = 'go';
    // #6297: it names the setup only where this run does one, so it follows Set up file's checkbox.
    go.textContent = fresh && steps.includes('setup') ? UPDATE_COPY.goFresh : lib.count ? UPDATE_COPY.goLibrary(lib.count) : UPDATE_COPY.go;
    // #4992 S5 (board B10): the queue waits behind an agent's write, and nothing starts by itself when it ends (A).
    go.disabled = steps.length === 0 || !!r.off || waiting || rereading || !!r.agent || themeWaits;
    if (r.off) go.title = r.off;
    go.onclick = () => {
      if (go.disabled || !answered && asks) return;
      // #3421: a set only Theme's variables and styles block is checked again after Theme, so its hash is not echoed.
      const exact = !!answered && !recheckFirst(updatable, checkedFor, answered);
      // #4992 S2: the rows this press checks out, as the Queue draws them, each with the step that writes it.
      const has = (s: StepKey): boolean => steps.includes(s);
      // #5207 (the q4-running board): each row as the Queue drew it, in its group and place. A row the run writes takes
      // the step that writes it; a held row and a set that can't update stay, out of the run, so the foot counts them; a
      // row that is neither (Theme up to date, Set up file or a Kept edits set left on Keep) leaves the list.
      const keptOn = (id: string): boolean => (t2.kept.get(id) ?? 'keep') !== 'keep';
      const planOf = (x: (typeof drawnRows)[number]): PlanRow | null => {
        const at = (key: string, step: StepKey, ids: readonly string[] = [], out?: 'held' | 'blocked'): PlanRow => ({ key, name: x.name, step, ids, tile: x.tile, line: x.line, more: x.more, ...(out ? { out } : {}) });
        if (x.role === 'update-blocked-row') return at(`blocked=${x.id}`, 'update', [x.id], 'blocked');
        if (x.held && docsList) return null;   // #4882: a run Docs started lists what it draws, not the rest of the Queue
        if (x.held) return at(`held=${x.id}`, x.role === 'update-add-row' ? 'sets' : x.role === 'update-row-theme' ? 'theme' : x.role === 'update-row-guides' ? 'guides' : x.role === 'update-row-specs' ? 'specs' : x.role === 'update-row-cover' ? 'cover' : 'update', [x.id], 'held');
        switch (x.role) {
          case 'update-row-setup': return has('setup') ? at('setup', 'setup') : null;
          case 'update-row-theme': return has('theme') ? at('theme', 'theme') : null;
          case 'update-add-row': return has('sets') && runQueue.includes(x.id) ? at(`add=${x.id}`, 'sets', [x.id]) : null;
          case 'update-due-row': return has('update') && ticked.includes(x.id) ? at(`due=${x.id}`, 'update', [x.id]) : null;
          case 'update-kept-row': return has('update') && keptOn(x.id) ? at(`due=${x.id}`, 'update', [x.id]) : null;
          case 'update-row-panels': return has('update') && t2.panels && panelRun.length ? at('panels', 'update', panelRun) : null;
          case 'update-row-guides': return has('guides') ? at('guides', 'guides') : null;
          case 'update-row-specs': return has('specs') ? at('specs', 'specs') : null;
          case 'update-row-cover': return has('cover') ? at('cover', 'cover') : null;
          case 'update-row-sizes': return sizesOn ? at('sizes', 'update') : null;
          case 'update-row-retire': return retireOn ? at('retire', 'update') : null;
          default: return null;
        }
      };
      const planned: { title: string; rows: PlanRow[] }[] = [];
      for (const x of drawnRows) {
        const p = planOf(x);
        if (!p) continue;
        const g = planned.find((y) => y.title === x.group);
        if (g) g.rows.push(p); else planned.push({ title: x.group, rows: [p] });
      }
      // #4882: Docs' run lists its usage sheets as one row, whether a component's sheet is new or behind.
      // Only the ones the run sends: none after a check that failed.
      const sheets = docsList && has('update') ? updatable : [];
      if (docsList) {
        const docRows = planned.flatMap((g) => g.rows).filter((x) => x.step !== 'update' && !x.out), cant = planned.filter((g) => g.title === UPDATE_COPY.cantUpdate);
        // #6801: the run's rows count as Docs counts them, sheets and components, not tables.
        const due = new Map((r.docs?.due() ?? []).map((x) => [x.output as string, x.what]));
        for (const [i, x] of docRows.entries()) if (x.step !== 'cover' && due.get(x.step)) docRows[i] = { ...x, line: due.get(x.step)! };
        planned.splice(0, planned.length, { title: UPDATE_COPY.groupDocsOnly, rows: [
          ...(sheets.length ? [{ key: 'panels', name: UPDATE_COPY.panels, step: 'update' as const, ids: sheets, tile: { row: 'usage-panels' as const }, line: UPDATE_COPY.panelsCount(sheets.length), more: false }] : []), ...docRows] }, ...cant);
      }
      plan = planned;
      // #4992 S2 (board B2): the drawer stays open, the Queue becomes the run, and focus moves to Stop, which takes Update
      // file's place in the foot.
      refocus = 'stop';
      // #6631: a hand-edit choice goes only with a set whose own row shows it, never with one sent for its usage panel alone.
      const stood = themeChoiceOf(r.themeEdits, themeHeld), themeEditsSent = has('theme') && r.themeEdits?.print && stood ? { choice: stood, print: r.themeEdits.print } : undefined;
      lend.run(steps, steps.includes('sets') ? runQueue : [],
        (updatable.length || retireOn) && answered ? { defs: updatable, previewHash: exact ? answered.previewHash : '', checked: answered.sets, refused: (answered.refused ?? []).map((x) => x.def), handEdits: t2.handEdits, sets: keptChoicesOf(t2, updatable.filter((id) => offered.has(id) && (t2.update.has(id) || keptSets.includes(id)))), ...(retireOn ? { retire: icons!.offer.map((x) => x.id) } : {}), ...(sizesOn ? { dropSizes: sizeOffer.map((x) => x.def) } : {}) } : null, !!f.cover && !t2.cover, docsList, themeEditsSent);
      themeHeld = null;   // this run has it
      paint();
    };
    // #4882 (Q-DX2 A): everything Docs' run waits for has answered: it starts, once. It is left on this list for the person to
    // start where the check failed, which the list says, or where files that use the library would change, which is
    // acknowledged on the button (#3711). With nothing it can run, the Queue opens as it always does.
    let starting = false;
    if (docsRun && forDocs && !rereading && !waiting && r.guidesRead !== docsRun.guides) {
      docsRun = { ...docsRun, asked: true };
      const failed = !!answered?.error, idle = fresh || (go.disabled && !failed);
      if (idle) queueMicrotask(() => { dropDocs(); readAfresh(); paint(); });
      else if (!failed && !lib.count) { starting = true; queueMicrotask(() => go.click()); }
    }
    // #5198 slice 1: Cancel closes the drawer, as its sidebar control and Escape do; the holds stay (#6631).
    const cancel = btn('p3-btn p3-btn-page p3-upd-cancel', 'update-cancel', 'cancel', UPDATE_COPY.cancel, close);
    const messages: HTMLElement[] = [];
    const after: HTMLElement[] = [];
    // #3713 (3 of 4): a disabled Update file says why, and names it as its description. A set that can run but was held
    // makes it "the queue is empty", not the blocked sets' fault. The empty Queue says it in its own words above.
    const why = goWhyOf({ off: r.off, waiting: waiting || rereading, steps: steps.length, blocked: updating.length ? [] : blocked.map(nameOf), agent: r.agent?.title ?? null, counting: countOut, toChoose: toChoose.length, themeWaits });
    // #6758: with only sets ticked, the check's own line is the reason, not an empty queue.
    if (failedNote && !steps.length && !r.off) go.setAttribute('aria-describedby', failedNote.id);
    else if (why) {
      const p = hook(h('p', 'p3-sub p3-upd-gowhy', why), 'update-go-why');
      p.id = 'p3-upd-gowhy';
      go.setAttribute('aria-describedby', p.id);
      messages.push(p);
    }
    // #3713 (4 of 4): a Theme check's re-read of the file shows here too, as "Reading this file…", before the check.
    if (rereading || (chk === 'pending' && checkedFor !== null && updating.length)) {
      // #3302 Q3302.1 A, Q3302.3 A: the check's progress above Update file: "Reading this file…" with the bar empty until
      // every set is found, then "Checked n of N sets", the chrome's own bar filled by sets. It moves only as a set is
      // checked, never by time (#3150).
      const text = prog && !rereading ? UPDATE_COPY.checkedOf(prog.done, prog.total) : UPDATE_COPY.checkReading;
      const wrap = hook(h('div', 'p3-upd-progress'), 'update-check-progress');
      const bar = hook(h('progress', 'p3-op-prog p3-upd-prog'), 'update-check-bar') as HTMLProgressElement;
      bar.max = prog && !rereading && prog.total > 0 ? prog.total : 1;
      bar.value = prog && !rereading ? prog.done : 0;
      bar.setAttribute('aria-label', text);
      wrap.append(bar, hook(h('span', 'p3-sub p3-upd-progtext', text), 'update-check-count'));
      after.push(wrap);
    } else if (n > 0 && !r.agent) {
      // #5198 slice 1 (owner, 2026-12-09): the foot counts what this update writes over every change listed. #5867: on one
      // line, with the sets it can't update and the version it saves first.
      const count = hook(h('p', 'p3-sub p3-upd-summaryline', UPDATE_COPY.updatingOf(k, n, blocked.length)), 'update-count-line');
      if (saves) count.append('. ', hook(h('span', undefined, UPDATE_COPY.saves), 'update-saves'));
      after.push(count);
    }
    // #6636 (owner decision A, 2026-12-27): what else this run does, said above the button, only while sets will move: with a
    // step that moves them (the in-place update, the cover's, or Set up file). "About this library" is redrawn only by the
    // in-place update and the cover's step, never by Set up file alone. After Set up file has made the Cover page there is one
    // to draw it on; after Set up file the cover's step alone has nothing else to write, so on a file already set up it may
    // leave a current frame as it is, and the line doesn't promise it.
    const moves = answered?.moves;
    if (moves && !r.agent && steps.some((s) => s === 'update' || s === 'cover' || s === 'setup')) {
      const setup = steps.includes('setup');
      const about = steps.includes('update') ? moves.about || setup : steps.includes('cover') && (setup ? !f.setUp : moves.about);
      after.push(hook(h('p', 'p3-sub p3-upd-summaryline', UPDATE_COPY.alsoMoves(moves.sets, about)), 'update-also-moves'));
    }
    // #3711 (Q-UF2 A): the callout directly above the button it qualifies; #3712 (Q-UD2): the foot's last message row,
    // a boxed warning with its glyph.
    // #4481 (owner decision A): one line counting the changes by what they do, then "Show the changes", which opens the
    // full list in a short box that scrolls inside itself, so a long list never pushes the steps out of view.
    if (lib.count) {
      const call = hook(h('div', 'p3-sg-note p3-sg-warn p3-upd-libcall'), 'update-library');
      const text = h('div', 'p3-sg-warn-text');
      text.append(hook(h('p', 'p3-sub', UPDATE_COPY.librarySummary(lib, nameOf)), 'update-library-summary'));
      const show = hook(h('button', 'p3-btn p3-btn-ghost p3-upd-disclose'), 'update-library-show');
      show.type = 'button';
      show.dataset.key = 'library-show';
      show.setAttribute('aria-expanded', String(libOpen));
      show.setAttribute('aria-controls', 'p3-upd-library-list');
      show.append(glyph('chev'), document.createTextNode(libOpen ? UPDATE_COPY.libraryHide : UPDATE_COPY.libraryShow));
      show.onclick = () => { libOpen = !libOpen; paint(); };
      const list = hook(h('div', 'p3-upd-liblist'), 'update-library-list');
      list.id = 'p3-upd-library-list';
      list.hidden = !libOpen;
      // A box that scrolls is reached by keyboard, so its lines can be read without a pointer.
      list.tabIndex = 0;
      list.setAttribute('role', 'region');
      list.setAttribute('aria-label', UPDATE_COPY.libraryList);
      for (const l of lib.lines) list.append(hook(h('p', 'p3-sub', unmarked(l)), 'update-library-line'));
      text.append(show, list);
      call.append(glyph('warn'), text);
      messages.push(call);
    }
    // The check's progress, or the count of changes, heads the foot, above every other message, Cancel and Update file.
    // #5198 slice 2: the Theme slide-over takes the Queue's place, under the same tabs and over the same foot (the board).
    const det = slide ? themeDetailShown(liveAtOpen) : null;
    if (slide && !det) slide = null;
    // #5867: with nothing to write there is no foot, so no button that can't be pressed. Sets that can't update, or icons
    // offered for removal, keep it: it says why nothing runs, or waits for the tick.
    // #6801: everything above is worked out, so the run starts from it; what is drawn meanwhile is Docs' own short list.
    if (docsRun && (starting || !docsRun.asked)) return docsReading(r);
    return { body: slide && det ? slideBody(det, slide) : body, foot: empty && !blocked.length && iconKey === null && !r.off && !after.length ? [] : footOf([...after, ...messages], [cancel, go]) };
  };
  /** #5198 slice 2: open a level of the slide-over; focus goes to its back control, the level's first control. The Queue's
   *  scroll is kept for the way back. */
  const openSlide = (to: NonNullable<typeof slide>): void => {
    if (!slide) queueScroll = layer.querySelector<HTMLElement>('[data-p3="update-body"]')?.scrollTop ?? 0;
    slide = to;
    refocus = 'theme-back';
    paint();
  };
  /** #5198 slice 2 (Q5198.6 A): back one level, by the back control or Escape: from a collection to Variables and styles,
   *  then to the Queue. Focus returns to the control that opened the level. */
  const slideBack = (): void => {
    if (!slide) return;
    if (slide.at === 'top') { slide = null; refocus = 'theme-open'; }
    else { refocus = slide.at === 'collection' ? `theme-col=${slide.name}` : `theme-styles=${slide.kind}`; slide = { at: 'top' }; }
    paint();
  };
  /** #5198 slice 2: a slide-over level's head: back, its title, and its counts on the right (the board's). */
  const slideHead = (title: string, summary: string, backTo: string, onBack: () => void = slideBack): HTMLElement => {
    const head = hook(h('div', 'p3-upd-slidehead'), 'update-slide-head');
    const back = btn('p3-btn p3-btn-ghost p3-btn-icon p3-upd-slideback', 'update-slide-back', 'theme-back', '', onBack);
    back.setAttribute('aria-label', UPDATE_COPY.backTo(backTo));
    back.append(glyph('chevl'));
    head.append(back, hook(h('h3', 'p3-upd-slidetitle', title), 'update-slide-title'), hook(h('span', 'p3-upd-slidesum', summary), 'update-slide-summary'));
    return head;
  };
  /** A slide-over row's tile: a row drawing (`ROW_TILES`), or the board's T for text styles. */
  const slideTile = (g: SlideTile): HTMLElement => {
    const tile = h('span', 'p3-upd-tile');
    tile.setAttribute('aria-hidden', 'true');
    tile.append(g === 'letter' ? glyph('letter') : tileGlyph(ROW_TILES[g], g));
    return tile;
  };
  /** A style kind's tile: text styles a T (the board's); the other four their #5381 drawings, approved by the owner
   *  (2026-12-15). A collection's tile is its kind's drawing (#5381, owner Q5381.3 B: color, number, string and boolean each
   *  their own). In Variables and styles a collection is a color one when it holds a color, a string one when every
   *  value is a string, else a number one (Theme writes no booleans); each value takes its own kind's tile. */
  const STYLE_TILE: Record<ThemeStyleKind, SlideTile> = { text: 'letter', paint: 'paint-style', effect: 'effect-style', grid: 'grid-style', animation: 'animation-style' };
  const COLLECTION_TILE: Record<CollectionKind, RowTileName> = { color: 'color-collection', number: 'number-collection', string: 'string-collection', boolean: 'boolean-collection' };
  const collectionTile = (k: CollectionKind): RowTileName => COLLECTION_TILE[k];
  const VALUE_KIND: Record<ValueKind, CollectionKind> = { c: 'color', n: 'number', s: 'string' };
  const detailKind = (rows: readonly { readonly kind: ValueKind }[]): CollectionKind =>
    rows.some((r) => r.kind === 'c') ? 'color' : rows.length && rows.every((r) => r.kind === 's') ? 'string' : 'number';
  /** A color swatch, its value as its fill. */
  const swatch = (hex: string): HTMLElement => {
    const sw = h('span', 'p3-swatch p3-upd-swatch');
    const fill = h('span');
    fill.style.background = hex;
    sw.append(fill);
    return sw;
  };
  /** #5198 slice 2 (the q4-theme-slide board; owner decisions 2026-12-10): the slide-over. Variables and styles lists each
   *  collection and style kind with a change, its count and a chevron, then the board's note. A collection lists its
   *  changed values: the first mode that changed as old → new (swatches for a color, "16 → 18" for a number or a string,
   *  Q5198.1, .2), the other changed modes named under it, then "Changed"; an added value shows its new value alone and
   *  "Added" (Q5198.3). A style kind lists its styles with "Changed" or "Added" alone. No checkboxes: Theme is in or out
   *  as a whole. */
  const slideBody = (d: ThemeDetail, at: NonNullable<typeof slide>): HTMLElement[] => {
    const wrap = hook(h('div', 'p3-upd-slide'), 'update-slide');
    wrap.dataset.level = at.at;
    const list = h('div', 'p3-upd-slidelist');
    if (at.at === 'top') {
      wrap.append(slideHead(UPDATE_COPY.themeRow, themeSummaryOf(d), UPDATE_COPY.tabQueue));
      const row = (key: string, role: string, tile: SlideTile, name: string, count: string, go: () => void): HTMLElement => {
        const b = btn('p3-btn p3-btn-ghost p3-upd-slidelink', role, key, '', go);
        const chev = h('span', 'p3-upd-chev');
        chev.setAttribute('aria-hidden', 'true');
        chev.append(glyph('chevr'));
        b.append(slideTile(tile), h('span', 'p3-upd-setname', name), hook(h('span', 'p3-upd-word', count), 'update-slide-count'), chev);
        return b;
      };
      for (const c of d.collections) list.append(row(`theme-col=${c.name}`, 'update-slide-collection', collectionTile(detailKind(c.rows)), c.name, UPDATE_COPY.values(c.rows.length), () => openSlide({ at: 'collection', name: c.name })));
      for (const k of d.styles) list.append(row(`theme-styles=${k.kind}`, 'update-slide-collection', STYLE_TILE[k.kind], UPDATE_COPY.themeStyleKind[k.kind], UPDATE_COPY.styles(k.rows.length), () => openSlide({ at: 'styles', kind: k.kind })));
      wrap.append(list, hook(h('p', 'p3-sub p3-upd-slidenote', UPDATE_COPY.themeNote), 'update-theme-note'));
      return [wrap];
    }
    if (at.at === 'collection') {
      const c = d.collections.find((x) => x.name === at.name);
      if (!c) { slide = { at: 'top' }; return slideBody(d, slide); }
      wrap.append(slideHead(c.name, UPDATE_COPY.changedValues(c.rows.length, c.total), UPDATE_COPY.themeRow));
      for (const r of c.rows) {
        const row = hook(h('div', 'p3-upd-qrow p3-upd-sliderow'), 'update-slide-value');
        row.dataset.name = r.name;
        const text = h('div', 'p3-upd-qtext');
        text.append(h('span', 'p3-upd-setname', r.name));
        if (r.others.length) text.append(hook(h('p', 'p3-sub p3-upd-setline', r.others.join(' · ')), 'update-slide-modes'));
        // The pair as drawn is hidden from a screen reader, which hears it in words, with the mode it shows.
        const pair = hook(h('span', 'p3-upd-pair'), 'update-slide-pair');
        pair.dataset.kind = r.kind === 'c' ? 'color' : 'text';
        const seen = h('span', 'p3-upd-pairdrawn');
        seen.setAttribute('aria-hidden', 'true');
        if (r.kind === 'c') {
          if (r.from !== null) seen.append(swatch(r.from), h('span', 'p3-upd-arrow', '→'));
          seen.append(swatch(r.to));
        } else seen.textContent = r.from === null ? r.to : UPDATE_COPY.valuePair(r.from, r.to);
        pair.append(seen, h('span', 'p3-sr', UPDATE_COPY.pairName(r.mode, r.from, r.to)));
        row.append(slideTile(collectionTile(VALUE_KIND[r.kind])), text, pair, hook(h('span', 'p3-upd-word', r.status === 'added' ? UPDATE_COPY.added : UPDATE_COPY.changed), 'update-slide-word'));
        list.append(row);
      }
      wrap.append(list);
      return [wrap];
    }
    const k = d.styles.find((x) => x.kind === at.kind);
    if (!k) { slide = { at: 'top' }; return slideBody(d, slide); }
    wrap.append(slideHead(UPDATE_COPY.themeStyleKind[k.kind], UPDATE_COPY.changedStyles(k.rows.length, k.total), UPDATE_COPY.themeRow));
    for (const r of k.rows) {
      const row = hook(h('div', 'p3-upd-qrow p3-upd-sliderow'), 'update-slide-value');
      row.dataset.name = r.name;
      const text = h('div', 'p3-upd-qtext');
      text.append(h('span', 'p3-upd-setname', r.name));
      row.append(slideTile(STYLE_TILE[k.kind]), text, hook(h('span', 'p3-upd-word', r.status === 'added' ? UPDATE_COPY.added : UPDATE_COPY.changed), 'update-slide-word'));
      list.append(row);
    }
    wrap.append(list);
    return [wrap];
  };
  /** #5198 slice 4: Clean up's rows as the host last answered. */
  const cleanItemsNow = (): CleanItem[] => {
    const r = lend.read();
    return cleanItemsOf({ groups: r.prune.preview?.groups ?? null, panels: r.panelsOff ? r.panelsClean.count : null, specs: specsOff(r) ? r.specsClean?.count ?? null : null, earlier: r.earlierClean?.count ?? null, cover: coverOff(r) ? r.coverClean?.count ?? null : null, tables: r.retired, offTables: r.guidesOff ?? [], setName: (id: string) => displayNameOf(r.catalog, id) });
  };
  /** #5198 slice 4: a Clean up row's tile. Canvas labels draw the set's own glyph and the Docs rows theirs (slice 3's); a
   *  style kind and a collection draw the slide-over's tiles (#5381's drafts, and text styles' T); a mode draws #5381's
   *  mode drawing, a draft for the owner to compare with the `layers` stand-in it replaces (Q5381.5). */
  const slideQueueTile = (g: SlideTile): QueueTile => (g === 'letter' ? { stand: 'letter' } : { row: g });
  const cleanTileOf = (t: CleanTile): QueueTile =>
    'comp' in t ? { comp: t.comp } : 'row' in t ? { row: t.row } : 'style' in t ? (STYLE_TILE[t.style as ThemeStyleKind] ? slideQueueTile(STYLE_TILE[t.style as ThemeStyleKind]) : { stand: 'layers' })
      : 'collection' in t ? { row: collectionTile(t.collection) } : { row: 'mode' };
  /** What Clean up's foot says and its Remove takes while the preview is in hand: the old one-line summary from a host
   *  that sends no groups, and nothing else, counts as the preview's own count. */
  const cleanCountNow = (items: readonly CleanItem[]): { readonly k: number; readonly n: number } => {
    const c = cleanCountsOf(items, cleanHeld);
    const p = lend.read().prune.preview;
    return p && !p.groups ? { k: c.k + p.count, n: c.n + p.count } : c;
  };

  /** #5198 slice 4 (the q5-cleanup-drill board): a collection's slide-over: back, the collection and its count, then its
   *  stale variables, each its full path and "Stale", and the board's note. Read-only: a collection is kept or removed
   *  as a whole, with its own checkbox. */
  const cleanSlideBody = (c: CleanItem): HTMLElement[] => {
    const wrap = hook(h('div', 'p3-upd-slide'), 'clean-slide');
    wrap.dataset.level = 'collection';
    wrap.append(slideHead(c.name, UPDATE_COPY.cleanSlideSum(c.vars?.length ?? 0), UPDATE_COPY.tabClean, cleanSlideBack));
    const list = h('div', 'p3-upd-slidelist');
    for (const name of c.vars ?? []) {
      const row = hook(h('div', 'p3-upd-qrow p3-upd-sliderow'), 'clean-slide-value');
      row.dataset.name = name;
      const text = h('div', 'p3-upd-qtext');
      text.append(h('span', 'p3-upd-setname', name));
      row.append(slideTile(collectionTile('collection' in c.tile ? c.tile.collection : 'number')), text, hook(h('span', 'p3-upd-word', UPDATE_COPY.cleanWord.stale), 'clean-slide-word'));
      list.append(row);
    }
    wrap.append(list, hook(h('p', 'p3-sub p3-upd-slidenote', UPDATE_COPY.cleanSlideNote), 'clean-slide-note'));
    return [wrap];
  };
  /** #5198 slice 4: back from a collection's slide-over to Clean up, by its back control or Escape; focus returns to the
   *  collection's chevron. */
  const cleanSlideBack = (): void => {
    if (cleanSlide === null) return;
    refocus = `clean-open=${cleanSlide}`;
    cleanSlide = null;
    paint();
  };

  const cleanBody = (): { body: HTMLElement[]; foot: HTMLElement[] } => {
    const r0 = lend.read();
    // Never after a failed restore: the brand on screen is then the demo's, and its preview would not be the file's.
    // #4878: a preview already out or in hand is this opening's, as the panels' count below; asked once, so the end of
    // Remove's delete never asks again while its next removal runs.
    // #4927: nor while Remove's removals run, in an opening that began mid-chain: a dry run would run beside them.
    if (!pruneAsked && !r0.off) { pruneAsked = true; if (!r0.prune.busy && !r0.prune.preview && !removing.length) lend.pruneCheck(); }
    // #4488: what somebody edited is offered whatever Docs keeps.
    if (!r0.off && !earlierAsked) { earlierAsked = true; if (!r0.earlierClean?.busy) lend.panelsClean(false, undefined, 'earlier'); }
    // #3137 Q3137.7 A: while Documentation has panels off, the panels drawn while it had them on; edited ones stay.
    // A count already out (Documentation asks when panels turn off) is this opening's: its answer is the one drawn.
    if (r0.panelsOff && !panelsAsked) { panelsAsked = true; if (!r0.panelsClean.busy) lend.panelsClean(false); }
    if (specsOff(r0) && !specsAsked) { specsAsked = true; if (!r0.specsClean?.busy) lend.panelsClean(false, undefined, 'specs'); }
    if (coverOff(r0) && !coverAsked) { coverAsked = true; if (!r0.coverClean?.busy) lend.panelsClean(false, undefined, 'cover'); }
    // Read again after asking: the dry run is out now, and the tab says so rather than drawing the reading from before.
    const r = lend.read();
    const p = r.prune;
    const pc = r.panelsClean;
    const items = cleanItemsNow();
    // #6631: and Clean up's, once its counts are in: a tick on a row with a reason goes with the row.
    if (cleanSettle && p.preview && !p.busy && !pc.busy && !r.specsClean?.busy && !r.earlierClean?.busy && !r.coverClean?.busy && !r.cleanupBusy && !removing.length) {
      cleanSettle = false;
      for (const key of cleanAsked) if (!items.some((x) => x.key === key)) cleanAsked.delete(key);
    }
    for (const x of items) if ((x.why || x.unticked) && !cleanAsked.has(x.key)) { cleanAsked.add(x.key); cleanHeld.add(x.key); }
    // #5198 slice 4: a collection's slide-over takes the list's place, under the same tabs and over the same foot.
    const at = cleanSlide === null ? null : items.find((x) => x.key === `col=${cleanSlide}`) ?? null;
    if (cleanSlide !== null && !at) cleanSlide = null;
    const body: HTMLElement[] = [h('p', 'p3-sub p3-upd-lead', UPDATE_COPY.cleanLead)];
    if (r.off) body.push(hook(h('p', 'p3-sg-error', r.off), 'clean-off'));
    // #3712 (Q-UD2): a line Clean up says alone (checking, an older host's summary, Remove's answer) is a card.
    const card = (...nodes: HTMLElement[]): HTMLElement => { const c = h('section', 'p3-upd-card'); c.append(...nodes); return c; };
    // #6015: a count or a removal that failed says so, and the tab then never reads "Nothing stale" over it.
    const what = UPDATE_COPY.cleanWhat;
    const lineOf = (name: string, c: typeof pc | undefined): string[] => !c || c.busy ? [] : c.verdict?.error ? [UPDATE_COPY.cleanFailed(name, { ...c.verdict, failed: c.verdict.failed ?? 0, error: c.verdict.error })] : c.unread ? [UPDATE_COPY.cleanUncounted(name, c.unread)] : [];
    const failures = [...(r.panelsOff ? lineOf(what.panels, pc) : []), ...(specsOff(r) ? lineOf(what.specs, r.specsClean) : []), ...lineOf(what.earlier, r.earlierClean), ...(coverOff(r) ? lineOf(what.cover, r.coverClean) : []), ...(r.cleanupFailed && !r.cleanupBusy ? [r.cleanupFailed] : [])];
    for (const line of failures) { const e = hook(h('p', 'p3-sg-error', line), 'clean-failed'); e.setAttribute('role', 'alert'); body.push(e); }
    if (p.busy) body.push(card(hook(h('p', 'p3-upd-line', UPDATE_COPY.cleanChecking), 'clean-checking')));
    else if (p.preview && !p.preview.groups) {
      const sum = hook(h('p', 'p3-upd-summary'), 'clean-prune-summary');
      sum.append(...marked(p.preview.summary));
      body.push(card(sum));
    }
    // #6176: nor over rows it offers to remove, which the check of styles and variables didn't count.
    else if (p.verdict && !((failures.length || items.length) && p.verdict.ok && p.verdict.count === 0 && !p.verdict.applied)) {
      // #4217: focusable from script only, so Remove's answer can take focus where Remove was.
      // #5262 review F2: "Nothing stale" only for a check that ran and found nothing. A check or a Remove the plugin refused
      // (no brand in the file, one this build can't read, a file that moved, no version saved) says the plugin's reason.
      const res = hook(h('p', 'p3-upd-summary'), 'clean-prune-result');
      res.append(...marked(p.verdict.ok && p.verdict.count === 0 && !p.verdict.applied ? (p.verdict.kept?.length ? UPDATE_COPY.cleanNothing : UPDATE_COPY.cleanNone) : p.verdict.summary));
      res.dataset.key = 'prune-result';
      res.tabIndex = -1;
      body.push(card(res));
    }
    const running = removing.length > 0;
    const { k, n } = cleanCountNow(items);
    if (items.length) {
      // #5198 slice 4 (the q5-cleanup board): the master, "Remove (18 of 20)", over every row: checked while none is held,
      // mixed while some are, clear while all are. A press holds every row, or, any held, puts every one back.
      // #6140: it stands for the rows with no reason to ask. The others are ticked one at a time.
      const plain = items.filter((x) => !x.why && !x.unticked), mc = cleanCountsOf(plain, cleanHeld);
      const state = masterOf(mc.k, mc.n);
      const text = hook(h('span', 'p3-upd-mastertext', UPDATE_COPY.cleanMaster), 'clean-master-text');
      withCount(text, UPDATE_COPY.countOf(k, n));
      const { m, row: mrow } = masterBox('clean-master', 'clean-master', state, text);
      m.disabled = running || !plain.length;
      m.onclick = () => {
        for (const x of plain) if (state === 'on') cleanHeld.add(x.key); else cleanHeld.delete(x.key);
        refocus = 'clean-master';
        paint();
      };
      body.push(mrow);
      // The groups, in the board's order, each a heading and its rows. A row's checkbox holds it, in place, its name muted,
      // as "Kept · stays for a later clean-up", its status word kept.
      for (const g of CLEAN_GROUPS) {
        const rows = items.filter((x) => x.group === g);
        if (!rows.length) continue;
        const { grp, list } = group(`clean-group-${g}`, UPDATE_COPY.cleanKind[g], rows.length);
        for (const x of rows) {
          const on = !cleanHeld.has(x.key);
          const box = pick('clean-pick', `clean-pick=${x.key}`, x.name, on, () => { if (on) cleanHeld.add(x.key); else cleanHeld.delete(x.key); }, `clean-pick=${x.key}`);
          box.disabled = running;
          // A collection's chevron opens its slide-over (q5-cleanup-drill), held or not.
          const name = x.hold.kind === 'collection' ? x.hold.name : null;
          const chev = name !== null && x.vars?.length ? btn('p3-btn p3-btn-ghost p3-btn-icon p3-upd-chev p3-upd-slidebtn', 'clean-open', `clean-open=${name}`, '', () => openCleanSlide(name)) : null;
          if (chev) {
            chev.setAttribute('aria-label', UPDATE_COPY.cleanSlideOpen(name!));
            chev.append(glyph('chevr'));
          }
          const row = listRow(r.catalog, { role: `clean-row-${g}`, id: x.key, tile: cleanTileOf(x.tile), name: x.name,
            line: hook(h('p', 'p3-sub p3-upd-setline', x.line), 'clean-row-line'), word: x.why ? null : hook(h('span', 'p3-upd-word', x.word), 'clean-row-word'), box,
            badge: x.why ? hook(h('span', 'p3-upd-handbadge', UPDATE_COPY.cleanWhy[x.why]), 'clean-row-why') : null,
            held: !on && !x.why && !x.unticked, heldLine: UPDATE_COPY.cleanHeld, end: chev });
          list.append(row);
        }
        // The board's footnote under Usage panels.
        if (g === 'panels') grp.append(hook(h('p', 'p3-sub p3-upd-groupnote', UPDATE_COPY.cleanPanelsKeep), 'clean-panels-keep'));
        if (g === 'specs') grp.append(hook(h('p', 'p3-sub p3-upd-groupnote', UPDATE_COPY.cleanSpecsKeep), 'clean-specs-keep'));
        // #5392: what keeps a page on the list, and off the canvas, under Pages.
        if (g === 'pages') grp.append(hook(h('p', 'p3-sub p3-upd-groupnote', UPDATE_COPY.cleanPagesNote), 'clean-pages-note'));
        body.push(grp);
      }
      // #4927 (owner decision (b)): the line speaks of styles and variables, so only their rows bring it. At the list's end.
      if (cleanConsequenceOf(items)) body.push(hook(h('p', 'p3-sub p3-upd-slidenote', UPDATE_COPY.cleanConsequence), 'clean-consequence'));
    }
    // #6010: what is stale and stays because layers use it, named.
    for (const line of p.busy ? [] : p.preview?.groups?.kept ?? p.verdict?.kept ?? []) body.push(hook(h('p', 'p3-sub p3-upd-slidenote', line), 'clean-kept'));
    const foot: HTMLElement[] = [];
    if (n > 0) {
      // Keyed and hooked as Remove was, before the rows (`clean-prune-confirm`). The board's foot: "Removing 18 of 20 items",
      // Cancel and "Remove 18 items".
      const del = btn('p3-btn p3-btn-primary p3-upd-go', 'clean-prune-confirm', 'prune', UPDATE_COPY.remove(k), () => {
        const plan = cleanRemovalOf(items, cleanHeld);
        const pruneLeft = !!p.preview && (!p.preview.groups || plan.prune !== null);
        removal = { prune: plan.prune ?? {}, panels: plan.panels ?? [], specs: plan.specs ?? [], earlier: plan.earlier ?? [], tables: plan.tables ?? [] };
        removing = [...(pruneLeft ? ['prune' as const] : []), ...(plan.panels ? ['panels' as const] : []), ...(plan.specs ? ['specs' as const] : []), ...(plan.earlier ? ['earlier' as const] : []), ...(plan.cover ? ['cover' as const] : []), ...(plan.tables ? ['tables' as const] : [])];
        if (pruneLeft) awaitKey = 'prune-result';
        removePressed = true;
        advance();
      });
      // #6015: nor while any other write runs, an agent's or the person's own (owner decision 4 on #1956). The count of Earlier docs
      // holds nothing back: its rows start unticked.
      del.disabled = !!r.off || running || !!r.agent || !!r.own || !!pc.busy || (specsOff(r) && !!r.specsClean?.busy) || (coverOff(r) && !!r.coverClean?.busy) || r.earlierClean?.busy === 'remove' || r.cleanupBusy || k === 0;
      if (r.off) del.title = r.off;
      const cancel = btn('p3-btn p3-btn-page p3-upd-cancel', 'clean-cancel', 'clean-cancel', UPDATE_COPY.cancel, close);
      // The line counts as the Queue's does ("Updating 12 of 15 changes"), on the foot's message row.
      foot.push(...footOf([hook(h('p', 'p3-sub p3-upd-summaryline', `${UPDATE_COPY.cleanFoot(k, n)}. ${UPDATE_COPY.saves}`), 'clean-count-line')], [cancel, del]));
    }
    // #4992 S1: with nothing to remove there is no foot: the drawer's collapse control replaced Close.
    return { body: at ? cleanSlideBody(at) : body, foot };
  };
  /** #5198 slice 4: open a collection's slide-over; focus goes to its back control. Clean up's scroll is kept for the way back. */
  const openCleanSlide = (name: string): void => {
    cleanScroll = layer.querySelector<HTMLElement>('[data-p3="update-body"]')?.scrollTop ?? 0;
    cleanSlide = name;
    refocus = 'theme-back';
    paint();
  };

  /** #4878: start the next of Remove's removals, once the one out has answered. */
  const advance = (): void => {
    while (removing.length) {
      const r = lend.read();
      const k = removing[0];
      // A removal waits while its own kind is busy, before it starts (a count, a style-guide run) and until it answers.
      if (k === 'prune' ? !!r.prune.busy : k === 'panels' ? !!r.panelsClean.busy : k === 'specs' ? !!r.specsClean?.busy : k === 'earlier' ? !!r.earlierClean?.busy : k === 'cover' ? !!r.coverClean?.busy : r.cleanupBusy) return;
      if (removeOut) {
        removeOut = false;
        if (k === 'prune' && r.prune.verdict && !r.prune.verdict.ok) { removing = []; return; }
        // #6015: nor does the next start after a removal that failed or was refused: what it left stays listed.
        if ((k === 'panels' && r.panelsClean.verdict?.error) || (k === 'specs' && r.specsClean?.verdict?.error) || (k === 'earlier' && r.earlierClean?.verdict?.error) || (k === 'cover' && r.coverClean?.verdict?.error)) { removing = []; return; }
        removing.shift();
        continue;
      }
      removeOut = true;
      // #5198 slice 4: each removal leaves the rows Clean up held.
      if (k === 'prune') lend.pruneDelete(removal.prune); else if (k === 'panels') lend.panelsClean(true, removal.panels); else if (k === 'specs') lend.panelsClean(true, removal.specs, 'specs'); else if (k === 'earlier') lend.panelsClean(true, undefined, 'earlier', removal.earlier); else if (k === 'cover') lend.panelsClean(true, undefined, 'cover'); else lend.cleanUp(removal.tables);
    }
  };
  /** #5866: the count the Updates button draws, held as it was when a run began until the run ends: the host recounts after
   *  each step, and the button changes only once nothing runs. */
  let drawn: { readonly parts: BadgeParts; readonly n: number } | null = null;
  /** #5866 (Q5866.10 A): the endings on their cards now, until they are seen. A new one in the last one's words is a new card. */
  let onCards: { readonly run: Receipt | null; readonly write: UnseenWrite | null } = { run: null, write: null };
  const cardEnds = (run: Receipt | null, write: UnseenWrite | null): void => {
    if (run === onCards.run && write?.at === onCards.write?.at) return;
    const open = { result: show, history: openHistory };
    lend.unseen(run === onCards.run ? run : null, write?.at === onCards.write?.at ? write : null, open);
    onCards = { run, write };
    lend.unseen(run, write, open);
  };
  /** #6065: the count of the brand's last change, taken by an open Queue as it lands. Theme's state always follows it. Its
   *  checkbox follows too, and the file is read again against the brand that picks, unless the person has changed a
   *  checkbox: theirs then stay, and the Theme row says it differs. #6172: so is the count after a failed one, once Check
   *  again asks for it. */
  const takeCount = (r: ReturnType<UpdateFileLend['read']>): void => {
    if (!open || r.run) return;
    if (r.counting) { countOut = true; return; }
    if (r.moves !== movesSeen) { countOut = true; movesSeen = r.moves; }
    if (failedCount && r.liveDue && r.liveDue !== failedCount) { countOut = true; failedCount = null; }
    if (!countOut) return;
    const was = themeDueOf(liveAtOpen), now = themeDueOf(r.liveDue);
    countOut = false;
    liveAtOpen = r.liveDue;
    // With Theme not due before or after, the sets are measured against the file's own brand, which hasn't moved.
    if (touched || !(was || now) || r.fileSets?.setUp === false) return;
    // The read asked before this answer may still be out: its answer is passed over for the one asked now (#5083).
    if (!awaitingRead(r.fileSets, asked)) asked = r.fileSets;
    // #6631: Theme's own tick or untick stays, one kept from before a run included.
    const theme = themeWanted(r.fileSets?.setUp);
    if (ticks) { ticks = { ...ticks, theme }; rechecking = true; }
    checkedFor = null;
    lend.check(theme);
  };
  /** #6313: a repaint rebuilds the drawer and moves History's rows into the new one; the spinners in both go on turning.
   *  #6502: and it waits for a press on one of the drawer's controls, or its rail's, to end. */
  const paint = holdPressed(layer, () => keepSpins(layer, repaint), cleanups);
  const dropDocs = (): void => { if (docsRun) { picks = docsRun.held; retireFor = docsRun.retire; sizesFor = docsRun.sizes; docsRun = null; ticks = null; checkedFor = null; settle = true; } };
  const repaint = (): void => {
    if (removing.length) advance();
    if (!open || tab !== 'queue' || lend.read().run) dropDocs();
    const r = lend.read();
    // #4992 S5 (B8), #5866: an agent's write is in the button's name, and never opens the drawer.
    const ag = !r.run ? r.agent ?? null : null;
    // #4992 S5 (B10): the agent's write ended: an open Queue reads the file again in place, its items still queued (A).
    if (agentWas !== null && agentWas !== (ag?.id ?? null)) {
      if (open && !r.run && ticks && shownFile) { rechecking = true; asked = r.fileSets; checkedFor = null; lend.check(ticks.theme); }
      else if (open && !r.run) readAfresh();
    }
    agentWas = ag?.id ?? null;
    if (agentStopping !== null && agentStopping !== (agentWas ?? r.own?.id)) agentStopping = null;
    // #4992 S2: the run ended: the rows it checked out go, and an open drawer reads the file afresh (the run's end asked).
    if (runWas && !r.run) {
      // #4992 S4 (B4): the rows the run checked out stay as its receipt, seen at once only on an open drawer's Queue.
      if (rows) {
        receipt = receiptOf(rows, r.ended);
        // #6631: what the run carried out is used up; every other choice stays.
        const done = receipt.groups.flatMap((g) => g.rows).filter((x) => x.tone === 'ok' || x.tone === 'warn').flatMap((x) => [`item=${x.row.key}`, ...x.row.ids]);
        picks = picksAfter(picks, done);
        for (const id of done) builtByRun.add(id);
        // What was read before the run says nothing of the file it left.
        seenEdits.clear();
        for (const id of done) dropped.delete(id);
        // A choice the run dropped is dropped here too, whatever became of its set.
        for (const [id, x] of r.dropped) { picks = { ...picks, kept: new Map([...picks.kept].filter(([k]) => k !== id)) }; noteDropped(id, UPDATE_COPY.choiceDropped(x.choice), x.edits); }
        if (done.includes('item=retire')) retireFor = null;
        if (done.includes('item=sizes')) sizesFor = null;
      }
      // #5198 slice 5: History's receipt of the run draws its rows, held and can't-update ones among them.
      if (rows && r.ended && activity) activity.attachRows(r.ended.reading.n, historyRowsOf(rows, r.ended));
      plan = null; said = null; live.textContent = '';
      if (open) {
        readAfresh(false);
        // The run's read measures against the brand the run left (#3023 Q701 B: the stored one, unless it wrote Theme). The
        // Queue's defaults pick the panel's while Theme is due (#3422 Q44 A), so it asks again with that brand, as an
        // opening does. Asked once the run's end has made its own read (this repaint runs inside it), so this is the last
        // one asked, and the run's answer is passed over whichever lands first (#5083).
        if (themeWanted(lend.read().fileSets?.setUp) && !runTheme) queueMicrotask(() => lend.check(true));
      }
    }
    runWas = !!r.run;
    // #6646: a brand has loaded beside an open drawer: the file is read against it, as an opening reads it.
    // #6631: with no brand nothing is held either, so a choice made over the placeholder never reaches the brand that comes,
    // with the drawer open or folded.
    const loaded = forgetOnLoad(r.brandLoads);
    if (r.noBrand) forget();
    else if ((brandless || loaded) && open && !r.run) readAfresh();
    // #6631: a set added on Components arrives ticked, a cleared list or an earlier untick notwithstanding; one taken out
    // there is forgotten. With the drawer open its own rows handle both. #6788: one that left because it was built keeps its
    // pick: a run carried it out, or the file holds it.
    if (r.queue) {
      if (seenQueue && !open) {
        const built = (id: string): boolean => builtByRun.has(id) || !!r.liveDue?.present.includes(id) || !!r.fileSets?.present.includes(id);
        const added = r.queue.filter((id) => !seenQueue!.includes(id));
        for (const id of added) builtByRun.delete(id);
        picks = withPick(picks, seenQueue.filter((id) => !r.queue!.includes(id) && !built(id)), null);
        picks = withPick(picks, added, true);
      }
      seenQueue = r.queue;
    }
    brandless = r.noBrand !== null;
    // #5190: the read after open ended: a rail holding it goes at once; one a run left up is that run's (`railLinger`).
    const rv = r.run ? null : openRead();
    if (readWas && !rv && railed && jobWas === null && railLinger === null) railed = false;
    readWas = !!rv;
    // #5823: a write starts or ends. Its end leaves the rail a moment, then takes it; a start takes over a rail still up, its
    // own first row said afresh, or, with the drawer closed and no rail, waits and brings it.
    const job = railJobOf(r);
    if (job !== jobWas) {
      if (job !== null) toast.hide();
      endWait();
      endLinger();
      if (railed) railSaid = null;
      // Its own page has opened: that shows it from here, so the rail goes at once.
      if (job === null && jobOf(r) !== null) railed = false;
      else if (job === null && railed) railLinger = setTimeout(() => { railLinger = null; railed = false; paint(); }, RAIL_LINGER_MS);
      if (job !== null && !open && !railed) railWait = setTimeout(() => { railWait = null; if (!open && jobWas === job && !startHas()) { railed = true; paint(); } }, RAIL_WAIT_MS);
      jobWas = job;
    }
    const solo = r.run ? null : ag ?? r.own ?? null;
    if (r.run) { lastDocs = !!r.run.docs; runTheme = r.run.steps.includes('theme'); lastSteps = r.run.steps; lastStopping = r.run.stopping; receipt = null; }
    takeCount(r);
    rows = r.run ? runRowsOf(r, r.run, r.runNow()) : null;
    // #6646: with no brand the Queue lists and runs nothing, Set up file and Theme included.
    const counted = badgeParts(r.catalog, r.fileSets, r.liveDue, r.queue, r.guides);
    const partsNow = r.noBrand ? { ...counted, setup: false, theme: false } : counted;
    const nNow = badgeSum(partsNow);
    // #4992 S4 (B4, B12): the receipt is seen once the Queue tab shows it in an open drawer. Until then a card says how the
    // run ended (#5866), as it does for a result History holds that nobody has seen, an agent's or a person's. What lands
    // while something still runs waits for its end.
    if (receipt && open && tab === 'queue') receipt.seen = true;
    const hs: HistoryState = activity?.state() ?? { running: 0, unseen: null, look: null };
    // #6615: answering the question clears the stopped run: nothing waits any more.
    if (receipt?.asked && !r.waits) receipt = null;
    cardEnds(receipt && !receipt.seen && !receipt.toast && !receipt.asked ? receipt : null, jobOf(r) === null || hs.look?.at === onCards.write?.at ? hs.look : null);
    // #5866: the button's name says of History only what runs; the History tab marks the rest.
    const inName: HistoryState = { ...hs, unseen: null };
    if (!drawn || jobOf(r) === null) drawn = { parts: partsNow, n: nNow };
    const { parts, n } = drawn;
    badge.textContent = n ? String(n) : '';
    badge.hidden = !n;
    const name = [n ? UPDATE_COPY.badgeName(parts) : '', historyWords(inName)].filter(Boolean);
    const named = !name.length ? '' : name[0].startsWith(UPDATE_COPY.button) ? name.join(', ') : [UPDATE_COPY.button, ...name].join(', ');
    if (named) button.setAttribute('aria-label', named); else button.removeAttribute('aria-label');
    // #4219, #4992 S4: the strip's polite line, which the strip at the foot said until S4: "Still working on …" during a
    // run, and the read after open.
    const v = strip?.() ?? null;
    const say = v?.kind === 'running' ? v.still ?? '' : v?.kind === 'reading' ? v.what : '';
    if (status.textContent !== say) status.textContent = say;
    // #5866: while a run goes only the button's name says so, on every page: the rail draws it.
    if (rows) button.setAttribute('aria-label', [UPDATE_COPY.runName(rows.count.done, rows.count.total), historyWords(inName)].filter(Boolean).join(', '));
    // #4992 S5 (B8): an agent's write: named for the run; History's own count of it is not said twice.
    if (ag) button.setAttribute('aria-label', [UPDATE_COPY.agentName(ag.title), historyWords({ ...inName, running: 0 })].filter(Boolean).join(', '));
    // #4992 S3 (board B11): the minimized strip says how many rows are done, and the row running now.
    // #5190: the read after open too, in the words and count the drawer's head gives it.
    const stripLine = rows ? UPDATE_COPY.stripRun(rows.count.done, rows.count.total, rows.running?.name ?? null) : rv && !ag ? (rv.n ? `${rv.what} · ${rv.n}` : rv.what) : null;
    if (stripLine !== runLine) { runLine = stripLine; runSink?.(stripLine); }
    if ((open || railed) && (r.run || solo)) { if (clock === null) clock = setInterval(tick, TICK_MS); }
    else if (clock !== null) { clearInterval(clock); clock = null; }
    button.setAttribute('aria-expanded', String(open));
    if (!open) {
      setBehind(false);
      waited = false; pendingLines = new Set(); said = null; live.textContent = '';
      if (railed && r.run && rows) { paintRail(r, rows); park(); return; }
      if (railed && solo) { paintRail(r, null, null, solo); park(); return; }
      const rail = layer.querySelector<HTMLElement>('[data-p3="update-rail"]');
      if (railLinger !== null && rail) {
        // #5823: the run is over: the rail stays as it last read, and Stop has nothing left to stop, but keeps focus.
        const stop = rail.querySelector<HTMLElement>('[data-p3="update-rail-stop"]');
        if (stop) { stop.setAttribute('aria-disabled', 'true'); stop.onclick = null; }
        // #6779: nothing is running, so a ring that never had a count stops turning.
        rail.querySelector<HTMLElement>('[data-p3="update-rail-ring"]')?.setAttribute('data-ended', 'true');
        park();
        return;
      }
      if (railed && rv) { paintRail(r, null, rv); park(); return; }
      // #4992 S3: focus in a rail that goes, goes to the Updates button.
      const railFocus = !!rail?.contains(document.activeElement);
      railSaid = null; railLive.textContent = '';
      layer.replaceChildren();
      park();
      if (railFocus) button.focus({ preventScroll: true });
      return;
    }
    // #4992 S3: the drawer replaces the rail; the rail's polite line goes with it, so the two never both speak.
    // Expanded from the rail, the drawer's line does not say again the row the rail already said.
    if (railSaid !== null && said === null) said = railSaid;
    layer.querySelector('[data-p3="update-rail"]')?.remove();
    railLive.remove(); railLive.textContent = ''; railSaid = null;
    // #4992 S4: focus inside History's rows stays where it is: they are one node, moved, not rebuilt.
    const inHistory = history && document.activeElement instanceof HTMLElement && history.contains(document.activeElement) ? document.activeElement : null;
    // A repaint restores focus only while focus was in the drawer: a host answer never takes it from the page.
    const inside = !inHistory && document.activeElement instanceof HTMLElement && layer.contains(document.activeElement);
    const focused = refocus ?? (inside ? (document.activeElement as HTMLElement).dataset.key ?? null : null);
    const restore = refocus !== null || inside;
    refocus = null;
    // #4217: what the repaint replaces, in order, and whether focus was parked on the drawer itself.
    const prevKeys = [...layer.querySelectorAll<HTMLElement>('[data-key]')].map((k) => k.dataset.key!);
    const onDrawer = inside && document.activeElement?.getAttribute('data-p3') === 'update-drawer';
    if (tab !== 'clean') { awaitKey = null; removePressed = false; }
    // #3082: a repaint (a removal, a host answer) keeps where the body was scrolled, on the same tab; a new tab starts at the top.
    const was = layer.querySelector<HTMLElement>('[data-p3="update-body"]');
    // #5198 slice 2: each slide-over level is its own place to scroll; the Queue, stepped back to, is where it was left.
    // #5867: a run, and its receipt, start at the top, where Stop and the verdict are, wherever the Queue was scrolled.
    const place = tab === 'queue' && r.run ? 'run' : tab === 'queue' && receipt ? 'receipt' : tab === 'queue' && slide ? `queue:${slide.at === 'top' ? 'top' : slide.at === 'collection' ? `col=${slide.name}` : `styles=${slide.kind}`}`
      : tab === 'clean' && cleanSlide !== null ? `clean:col=${cleanSlide}` : tab;
    const scrolled = was && was.dataset.place === place ? was.scrollTop : place === 'queue' && was?.dataset.place?.startsWith('queue:') ? queueScroll
      : place === 'clean' && was?.dataset.place?.startsWith('clean:') ? cleanScroll : 0;
    // #5198 slice 1 (owner, 2026-12-09): an overlay about 540 wide over a dimmed page, which it no longer pushes. The page
    // under the scrim takes no pointer and no focus, so the drawer is a modal dialog: Tab stays in it, and a press on the
    // scrim closes it, as Escape does.
    let drawer: HTMLElement = hook(h('div', 'p3-upd p3-upd-drawer'), 'update-drawer');
    drawer.id = 'p3-upd-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-labelledby', 'p3-upd-title');
    drawer.tabIndex = -1;
    drawer.addEventListener('keydown', (e) => {
      // #5198 slice 2 (Q5198.6 A): inside the Theme slide-over, Escape steps back one level; at the Queue it closes.
      // #5198 slice 4: inside a collection's slide-over in Clean up, the same: back to the list, then closed.
      // #5198 slice 5: inside a run's receipt in History, the same: back to History's list, then closed.
      if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); if (tab === 'queue' && slide && !lend.read().run && !receipt) slideBack(); else if (tab === 'clean' && cleanSlide !== null) cleanSlideBack(); else if (tab === 'history' && activity?.receiptOpen()) activity.back(); else close(); return; }
      if (e.key === 'Tab') trapTab(e.currentTarget as HTMLElement, e);
    });
    // A press outside an open ⋯ menu closes it.
    drawer.addEventListener('mousedown', (e) => {
      if (menuFor !== null && !(e.target instanceof Element && e.target.closest('.p3-upd-more'))) { menuFor = null; queueMicrotask(paint); }
    });
    const head = h('div', 'p3-bardlg-head p3-upd-head');
    const title = h('h2', 'p3-bardlg-title', UPDATE_COPY.title);
    title.id = 'p3-upd-title';
    const x = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon'), 'update-collapse');
    x.type = 'button';
    x.dataset.key = 'collapse';
    x.setAttribute('aria-label', UPDATE_COPY.collapse);
    x.setAttribute('aria-controls', drawer.id);
    x.setAttribute('aria-expanded', 'true');
    x.append(glyph('sidebar'));
    // #5198 slice 1 (owner, 2026-12-09): while a run goes it minimizes the run to the rail; else it closes the drawer.
    // #5190: the read after open, too, minimizes to the rail, as a run does.
    x.onclick = () => { if (jobOf(lend.read()) || openRead()) collapse(); else close(); };
    // #5867 (owner decision Q5867.1 A): at the narrow tier the tabs take the title row's place, the drawer's control at
    // their end, and the title is heard, not seen. The control sits after the tabs in the page too, so Tab follows what is drawn.
    const frame = frameOf();
    if (frame && !tier) { tier = new MutationObserver(() => { if (open) paint(); }); tier.observe(frame, { attributeFilter: ['data-w'] }); }
    const compact = narrow();
    if (compact) title.classList.add('p3-sr'); else head.append(title, x);
    // The body first, so each tab's count is the one this repaint draws.
    const { body, foot } = tab === 'queue' ? updateBody() : tab === 'clean' ? cleanBody() : historyBody();
    const cleanN = r.prune.preview || r.retired.length || r.guidesOff?.length || (r.panelsOff && r.panelsClean.count) || (specsOff(r) && r.specsClean?.count) || r.earlierClean?.count?.removable || (coverOff(r) && r.coverClean?.count) ? cleanCountNow(cleanItemsNow()).n || null : null;
    const tabs = h('div', 'p3-tabs p3-upd-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', UPDATE_COPY.title);
    // #4992 S4: History, the third tab (Clean up stays second, the owner's decision for now).
    const KINDS = activity ? ['queue', 'clean', 'history'] as const : ['queue', 'clean'] as const;
    const tabBtns = KINDS.map((k) => {
      const b = hook(withCount(h('button', 'p3-tab', { queue: UPDATE_COPY.tabQueue, clean: UPDATE_COPY.tabClean, history: UPDATE_COPY.tabHistory }[k]), k === 'queue' ? (r.run || receipt ? null : queueN) : k === 'clean' ? cleanN : null), `update-tab-${k}`);
      b.type = 'button';
      b.id = `p3-upd-tab-${k}`;
      b.dataset.key = `tab=${k}`;
      b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(tab === k));
      b.setAttribute('aria-controls', 'p3-upd-panel');
      if (k === 'history' && k !== tab && hs.unseen) {
        b.append(tabMark(hs.unseen));
        b.setAttribute('aria-label', `${UPDATE_COPY.tabHistory}, ${historyWords({ ...hs, running: 0 })}`);
      }
      b.tabIndex = tab === k ? 0 : -1;
      b.onclick = () => { if (tab !== k) { tab = k; paint(); focusTab(); } };
      return b;
    });
    // The tablist pattern: the arrows move between the tabs, wrapping, and Home and End to the first and the last.
    tabs.addEventListener('keydown', (e) => {
      const i = (KINDS as readonly string[]).indexOf(tab);
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      const to = step ? KINDS[(i + step + KINDS.length) % KINDS.length] : e.key === 'Home' ? KINDS[0] : e.key === 'End' ? KINDS[KINDS.length - 1] : null;
      if (!to) return;
      e.preventDefault();
      tab = to;
      paint();
      focusTab();
    });
    tabs.append(...tabBtns);
    // #3150: the Queue lands once the file is read; it fades in where "Checking the file…" stood.
    const reading = body.some((b) => b.dataset.p3 === 'update-checking');
    if (waited && !reading) {
      armEnter('update-rows');
      // #6323: how that read ended, said once in the words shown: why it failed, what is due, or that nothing is.
      if (!r.run && !receipt) live.textContent = (r.noBrand ? UPDATE_COPY.chooseBrand : body.find((b) => b.dataset.p3 === 'update-read-error')?.textContent) ?? (n ? UPDATE_COPY.badgeName(parts) : UPDATE_COPY.empty);
    }
    if (entering('update-rows')) for (const b of body) b.dataset.land = 'true';
    waited = reading;
    let bodyEl: HTMLElement = hook(h('div', 'p3-bardlg-col p3-upd-body p3-upd-deck'), 'update-body');
    bodyEl.id = 'p3-upd-panel';
    bodyEl.setAttribute('role', 'tabpanel');
    bodyEl.setAttribute('aria-labelledby', `p3-upd-tab-${tab}`);
    bodyEl.dataset.tab = tab;
    bodyEl.dataset.place = place;
    bodyEl.append(...body);
    if (tab === 'queue') for (const on of ['click', 'change']) bodyEl.addEventListener(on, listPressed, true);
    const tabRow = h('div', 'p3-upd-tabrow');
    tabRow.append(tabs, ...(compact ? [x] : []));
    drawer.append(compact ? title : head, tabRow, bodyEl);
    if (foot.length) {
      const footEl = h('div', 'p3-bardlg-foot p3-upd-foot');
      footEl.append(...foot);
      drawer.append(footEl);
    }
    // #4992 S2: the polite line stays beside the drawer through each repaint, so a change to it is announced.
    const prev = layer.querySelector<HTMLElement>('[data-p3="update-drawer"]');
    // #6712: a run's drawer changes in place, so Stop is one button from its start to its end.
    if (prev && was?.dataset.place === 'run' && place === 'run') { drawInto(prev, drawer); drawer = prev; bodyEl = was; }
    else if (prev) prev.replaceWith(drawer); else layer.prepend(drawer);
    if (!layer.querySelector('[data-p3="update-scrim"]')) {
      const scrim = hook(h('div', 'p3-upd-scrim'), 'update-scrim');
      scrim.setAttribute('aria-hidden', 'true');
      scrim.onclick = close;
      layer.prepend(scrim);
    }
    setBehind(true);
    if (!live.isConnected) layer.append(live);
    // #4992 S4: History shows (its rows are in the tab), or waits hidden in the layer.
    if (tab === 'history' && history) activity!.shown(true); else park();
    bodyEl.scrollTop = scrolled;
    if (inHistory?.isConnected) { inHistory.focus({ preventScroll: true }); return; }
    if (!restore && !awaitKey) return;
    // A control gone from the repaint (Theme's row while its removal checks the file again, #3023) leaves focus on the
    // drawer, never outside it.
    const at = (k: string): HTMLElement | null => layer.querySelector<HTMLElement>(`[data-key="${CSS.escape(k)}"]`);
    const awaited = awaitKey ? at(awaitKey) : null;
    if (awaited) { awaitKey = null; awaited.focus({ preventScroll: true }); }
    else if (focused) {
      const to = at(focused) ?? movedFrom(focused, prevKeys, at) ?? drawer;
      // #6814: a disabled control takes no focus, and asking it drops focus to the page.
      (to.matches(':disabled') ? drawer : to).focus({ preventScroll: true });
    }
    else if (awaitKey && onDrawer) drawer.focus({ preventScroll: true });
    else if (inside) drawer.focus({ preventScroll: true });
    // #6814: Remove's last answer is in: from the drawer to its result line, or with none to the next control.
    if (removePressed && !removing.length) {
      removePressed = false;
      if (document.activeElement === drawer) (at('prune-result') ?? bodyEl.querySelector<HTMLElement>('[data-key]:not(:disabled)'))?.focus({ preventScroll: true });
    }
  };
  /** #4992 S2: the head's clock, once a second, in place; a repaint only when the strip's "Still working on …" comes or goes.
   *  #4992 S3: the rail's line too, in place; the rail draws no "Still working on …". */
  const tick = (): void => {
    const n = lend.read().runNow();
    const rl = layer.querySelector<HTMLElement>('[data-p3="update-rail-clock"]');
    const at = n?.clock ?? (rl ? lend.read().agent ?? lend.read().own : null)?.clock;
    if (rl && at) rl.textContent = at;
    if (!open) return;
    const el = layer.querySelector('[data-p3="update-run-clock"]');
    if (el && n) el.textContent = n.clock;
    const ae = layer.querySelector('[data-p3="update-agent-clock"]');
    const solo = lend.read().agent ?? lend.read().own;
    if (ae && solo) ae.textContent = solo.clock;
    // #5621: the line's minutes change in place, so a paused run never repaints the drawer. Each line is its run card's, so on
    // a tab that doesn't draw the card (History, Clean up) neither is wanted, and nothing there is repainted for it.
    const lines = [['update-run-still', el ? n?.still : null], ['update-agent-moved', ae ? solo?.moved : null]] as const;
    const at2 = lines.map(([k]) => layer.querySelector(`[data-p3="${k}"]`));
    if (lines.some(([, t], i) => !!t !== !!at2[i])) { paint(); return; }
    lines.forEach(([, t], i) => { if (t && at2[i]!.textContent !== t) at2[i]!.textContent = t; });
  };
  /** #4992 S3 (boards B3, B11): the run in the right rail. Expand at its top; a ring filled by the rows done, the count under
   *  it; the row running now (else what the step is doing) and the clock, down the rail; Stop at its foot. Rebuilt on each
   *  repaint, keeping focus on the same control; its polite line stays beside it, so a change to it is announced. */
  /** #5190: the read after open in the rail (`rd`, with no run): the ring filled by the pages read, its count under it, and
   *  "Reading this file…" down the rail; no clock, and no Stop, since the read is not stopped. While the read gives no
   *  page count (before its first page, and through the hand-edit pass) the ring is a track alone. */
  const paintRail = (r: ReturnType<UpdateFileLend['read']>, rr: RunRows | null, rd: Extract<StripView, { kind: 'reading' }> | null = null, solo: AgentRunView | null = null): void => {
    const run = r.run;
    const now = rr ? r.runNow() : null;
    const ringOf = rr ? rr.count : solo?.progress && solo.progress.total > 0 ? { done: Math.min(solo.progress.done, solo.progress.total), total: solo.progress.total } : rd?.read && rd.read.done > 0 ? rd.read : null;
    const active = document.activeElement instanceof HTMLElement && layer.contains(document.activeElement) ? document.activeElement : null;
    const focused = active?.dataset.key ?? null;
    let rail: HTMLElement = hook(h('section', 'p3-upd-rail'), 'update-rail');
    rail.setAttribute('aria-label', UPDATE_COPY.title);
    const iconBtn = (role: string, key: string, name: string, g: 'expand' | 'stop', onClick: () => void): HTMLButtonElement => {
      const b = hook(h('button', 'p3-btn p3-btn-ghost p3-btn-icon p3-upd-railbtn'), role);
      b.type = 'button';
      b.dataset.key = key;
      b.setAttribute('aria-label', name);
      b.title = name;
      b.append(glyph(g));
      b.onclick = onClick;
      return b;
    };
    const ex = iconBtn('update-expand', 'expand', UPDATE_COPY.expand, 'expand', expand);
    ex.setAttribute('aria-expanded', 'false');
    // The ring: a track and an arc filled by the rows done, from the top, clockwise; the count under it. One image to a
    // screen reader, named as the drawer's head names it ("4 of 7 done").
    const ring = hook(h('div', 'p3-upd-ring'), 'update-rail-ring');
    // #6779 with #5844: before there is a count, the ring's arc turns.
    if (!ringOf) ring.dataset.unknown = 'true';
    ring.setAttribute('role', 'img');
    ring.setAttribute('aria-label', ringOf ? UPDATE_COPY.runDone(ringOf.done, ringOf.total) : solo?.title ?? rd?.what ?? '');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 36 36');
    svg.setAttribute('aria-hidden', 'true');
    for (const [cls, part] of [['p3-upd-ringtrack', 100], ['p3-upd-ringfill', !ringOf ? 30 : ringOf.total ? Math.round((ringOf.done / ringOf.total) * 100) : 0]] as const) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('class', cls);
      c.setAttribute('cx', '18');
      c.setAttribute('cy', '18');
      c.setAttribute('r', '15');
      c.setAttribute('pathLength', '100');
      c.setAttribute('stroke-dasharray', `${part} 100`);
      svg.append(c);
    }
    // #6425: under the ring, and in its image, so its name says the count once. It may break after the slash, nowhere else first.
    const count = hook(h('span', 'p3-upd-ringcount'), 'update-rail-count');
    if (ringOf) { const [done, of] = UPDATE_COPY.railCount(ringOf.done, ringOf.total).split('/'); count.append(`${done}/`, h('wbr'), of); }
    ring.append(svg, count);
    const what = rr ? rr.running?.name ?? now?.line ?? '' : solo ? solo.item ?? solo.title : rd?.what ?? '';
    // #6779 (owner decision A, 2026-12-27): under the count, the clock upright, and for an agent's run its mark and the
    // word. What is running is in their tooltip, and is said to a screen reader as each one starts.
    const stack = hook(h('div', 'p3-upd-railrun'), 'update-rail-run');
    stack.title = what;
    stack.append(ring, hook(h('p', 'p3-upd-railclock', now?.clock ?? solo?.clock ?? ''), 'update-rail-clock'));
    if (solo && !solo.own) {
      const by = hook(h('p', 'p3-upd-railagent'), 'update-rail-agent');
      const mark = glyph('agent');
      by.append(mark, h('span', undefined, UPDATE_COPY.railAgent));
      stack.append(by);
    }
    rail.append(ex, stack);
    if (run || (solo?.stopsAfter && lend.stopAgent)) {
      const stopping = run ? run.stopping : agentStopping === solo!.id;
      const label = run ? r.stopLabel() ?? UPDATE_COPY.stop : stopping ? UPDATE_COPY.agentStopping(solo!.stopsAfter!) : stopName(solo!);
      // #6714: on the last item its tooltip says why it is unavailable.
      const last = stopping ? null : run ? lend.read().stopLast() : solo!.last ?? null;
      const stop = iconBtn('update-rail-stop', 'rail-stop', label, 'stop', () => { if (!run) stopSolo(solo!.id); else if (!lend.read().run?.stopping && !lend.read().stopLast()) lend.stop(); });
      if (last) { stop.title = last; stop.setAttribute('aria-disabled', 'true'); }
      stop.classList.add('p3-upd-railstop');
      // Stopping, it is unavailable but keeps focus, as the foot's Stop does.
      if (stopping) stop.setAttribute('aria-disabled', 'true');
      rail.append(stop);
    }
    // A row as it starts, said once, politely; never the row the drawer said before it collapsed.
    if (rr?.running && railSaid !== rr.running.key) { railSaid = rr.running.key; railLive.textContent = UPDATE_COPY.runSay(rr.running.name, rr.done + 1, rr.total); }
    // #6779: an agent's run, and a write outside Update file, say the set they are on, or their own name, the same way.
    const soloKey = solo ? `${solo.id} ${what}` : null;
    if (soloKey && railSaid !== soloKey) { railSaid = soloKey; railLive.textContent = solo!.progress && solo!.item ? UPDATE_COPY.runSay(what, Math.min(solo!.progress.done + 1, solo!.progress.total), solo!.progress.total) : what; }
    layer.querySelector('[data-p3="update-drawer"]')?.remove();
    layer.querySelector('[data-p3="update-scrim"]')?.remove();
    live.remove();
    // #6712: in place, as the drawer is, so Stop and Show updates stay the same buttons.
    const prev = layer.querySelector<HTMLElement>('[data-p3="update-rail"]');
    if (prev) { drawInto(prev, rail); rail = prev; } else layer.prepend(rail);
    if (!railLive.isConnected) layer.append(railLive);
    if (focused) (rail.querySelector<HTMLElement>(`[data-key="${CSS.escape(focused)}"]`) ?? ex).focus({ preventScroll: true });
  };
  /** #4217: where focus goes when a turn off or back on redraws its own button away. The set's row moved: to the button
   *  that now undoes it, if the set has one; else the next row with the same action, else the one before; else the
   *  selected tab (#4992 S1: the dialog's Components fold went with it). Any other control gone from a repaint keeps the
   *  old rule (the drawer). */
  const movedFrom = (key: string, prev: readonly string[], at: (k: string) => HTMLElement | null): HTMLElement | null => {
    // #4992 S2: Stop goes as the run ends. S4: focus moves to the receipt's Done, which takes its place (else the tab).
    if (key === 'stop') return at('receipt-done') ?? at(`tab=${tab}`);
    // #4992 S5: the agent's Stop goes with its row as the run ends: focus to the selected tab.
    if (key === 'agent-stop') return at(`tab=${tab}`);
    // #5198 slice 1: a row's ⋯ goes as Turn off updates moves its set to Updates off: focus follows to its Turn updates back on.
    const more = /^more=(.+)$/.exec(key);
    if (more) return at(`turn-on=${more[1]}`) ?? at(`tab=${tab}`);
    const m = /^turn-(on|off)=(.+)$/.exec(key);
    if (!m) return null;
    const undo = at(`turn-${m[1] === 'on' ? 'off' : 'on'}=${m[2]}`);
    if (undo) return undo;
    const i = prev.indexOf(key);
    const same = (k: string): boolean => k.startsWith(`turn-${m[1]}=`);
    for (const k of [...prev.slice(i + 1), ...prev.slice(0, Math.max(i, 0)).reverse()]) if (same(k) && at(k)) return at(k);
    return at(`tab=${tab}`);
  };
  // #4762: and `host:docs`, where Docs' add action lands, so the count takes in the queued tables at once.
  for (const t of ['host', 'host:update', 'host:components', 'host:filesetup', 'host:styleguide', 'host:sgpage', 'host:run', 'host:docs', 'host:docstate', 'origin'] as const) cleanups.push(subscribe(t, paint));
  // #4992 S5 (B8): an agent's run's own readings (a build's variants, a style guide's tables) fill its row's bar.
  // #6712: in the open Queue only its card moves, in place, so its Stop stays the same button.
  cleanups.push(subscribe('host:progress', () => {
    const r = lend.read(), at = r.agent ?? r.own;
    if (!at) return;
    const card = open && !r.run ? layer.querySelector<HTMLElement>('[data-p3="update-agent-row"]') : null;
    if (card?.dataset.id === at.id) drawInto(card, agentGroup(at)); else paint();
  }));
  // #4992 S4: History's state moves the button's word and name.
  activity?.watch(paint);
  cleanups.push(() => layer.replaceChildren());
  paint();
  return { button, layer, status, toast: toast.node, openHistory };
};
