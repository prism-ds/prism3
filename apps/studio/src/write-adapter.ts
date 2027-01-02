/**
 * The host seam (docs/22, GH #106): what differs between the web playground and the Figma plugin iframe, which
 * run one UI.
 *
 * The live PREVIEW is not here: both hosts paint it the same way, in a full DOM. What differs per host is the
 * COMMIT action (docs/22 #110), "materialise this theme":
 *   • web    → download design.md / tokens.json (the UI's existing export bar)
 *   • figma  → post the live `BrandInput` to the plugin main thread, which runs #108's
 *              `applyWritePlan` against `figma.variables`.
 * That's the `HostCommit` seam below, selected at BUILD time by `PRISM3_HOST` (esbuild `--define`), so the shared
 * UI bundle never carries the other host's code. And the INBOUND half: every `MainToUi` message is validated at
 * this boundary (`toHostMessage`) before the UI sees it.
 *
 * A CSS custom-property write adapter (`cssVarAdapter`, `makeWriteHost`) and its `cssVar`/`typeVar` names lived
 * here until #2487 PR 6: nothing in the UI read them, so they went (review finding A17).
 *
 * PURE-adjacent: imports only TYPES (the plugin's wire contract) + DOM. No `node:*`.
 */
import type { AgentSeen } from './state/agent-setup';
import { outputChoiceOf, type OutputChoice } from '../../plugin/src/output-choice';
import type { SheetAsk, SheetPick } from '../../plugin/src/component-sheet-model';
import type { UiToMain, MainToUi, OfType, Cause, StyleGuideOptions, StyleGuideCatalog, StyleGuideCatalogCollection, StyleGuideCatalogTable, StyleGuideKind, PruneGroups, PruneHold, SetResult, DocsRow, DocsState, DocsWhy } from '../../plugin/src/messages';
import type { ActivityStep, ActivityRunning } from '../../plugin/src/activity-log';
import type { ScanScope, ScopeRead } from './state/scan-scope';
import type { HandEditChoice } from './state/update-scope';
import type { LayerScan, RemapSaved, RemapShown } from '../../plugin/src/layer-scan-types';
import type { MatchTargets } from '@prism3/engine';
import type { ThemeDetail, DetailRow, DetailStyle, StyleKind } from '../../plugin/src/theme-detail';

/** One collision a refused apply names (#1909): what it is, its name, what differs, and its key. */
export type CollisionView = { readonly key: string; readonly kind: string; readonly name: string; readonly detail: string };
/** #6009: a refused apply whose file holds another brand by now; `loadable` when this build can read that one, `variables`
 *  when the plugin can't tell whether its variables and styles are its saved brand's, so there is no brand to load. */
export type BrandMoved = { readonly loadable: boolean; readonly variables?: true; /** #678: what moved is on Updates' Theme row, so no dialog asks. */ readonly edits?: true };
/** #678: what somebody changed in the file's variables and styles. `print` goes back with the choice made over this list. `unsure`: nothing says whose these are, so they wait for one. `styles`: how
 *  many of them are styles, which an update still writes over. `contrast`: what keeping them breaks, in words. */
export type ThemeEditsView = { readonly list: readonly ListedEditView[]; readonly print: string; readonly unsure?: true; readonly styles: number; readonly contrast: string };
export type ThemeEditChoice = { readonly choice: 'keep' | 'overwrite'; readonly print: string };
/** The person's choice for each collision, by key (#1909, Q112 A). */
export type CollisionChoices = Readonly<Record<string, 'skip' | 'rename'>>;

/** A host→UI notification after the adapter has validated it at the boundary. Not a wire type: the
 *  wire carries `messages.ts` `MainToUi` (tagged `type`); the adapter checks each field and hands the UI
 *  this `kind`-tagged shape, with defaults filled in (`headline`, `styles`). See `onHostMessage`. */
export type HostMessage =
  | { kind: 'agent-link-state'; state: AgentSeen }
  // `lines` (#2177): the summary's items, one per line in the Activity drawer; `null` from a host that sends none, or a
  // malformed list, and the drawer then shows `summary` as its one line.
  // `collisions` (#1909): a refused apply's collisions, each with the key a Skip or Rename is posted back under; `null`
  // on a clean apply, on an agent's, from a host that sends none, or on a malformed list.
  // `chosen` (the review of #3518): with `collisions`, the choices that apply already used, posted back with the new ones;
  // `null` when it used none, without `collisions`, or malformed.
  | { kind: 'apply-result'; /** #7203 */ kept?: string; ok: boolean; headline: string; summary: string; lines: readonly string[] | null; collisions: readonly CollisionView[] | null; chosen: CollisionChoices | null;
      /** #6009: refused because the file's brand changed since this panel last read or wrote it; null otherwise. */
      brandMoved: BrandMoved | null;
      /** #6615: the host declined it before writing anything. */
      declined?: true;
      /** #5828: what became of the modes the post named (`messages.ts`); absent when nothing was written, or the host didn't say. */
      modes?: 'written' | 'part';
      /** #5484: the variables and styles it created; absent when the host did not say. */
      added?: { readonly variables: number; readonly styles: number } }
  // `causes` (#3326): why the run is not clean, as the writer sent it (`Cause`); `null` from a host that sends none, or a
  // malformed list.
  | { kind: 'component-result'; ok: boolean; headline: string; summary: string; completed: boolean; lines: readonly string[] | null; causes: readonly Cause[] | null;
      /** #3359: the ids of the sets the build made first; absent when it sent none, or sent them malformed. */
      alsoBuilt?: readonly string[]; /** #6615 */ declined?: true }
  // #2265 — the in-place update's dry run, or a baseline capture: what an update WOULD change, which is not
  // whether a build landed, so it has its own kind and never overwrites the build's verdict.
  | { kind: 'component-update-result'; /** #6615 */ declined?: true; /** #7131: the sheet Draw specs now drew. */ sheet?: string; ok: boolean; headline: string; summary: string; lines: readonly string[] | null; publish: string | null; causes: readonly Cause[] | null;
      /** #3711 (Q-UF3 A): the applied update went through every set, some left to check; false when the host did not say. */
      completed: boolean;
      /** #5866: it wrote what it was asked and left something to look at: hand edits kept over changes, or changes that
       *  reach files using this library. Absent when there is none. */
      look?: true;
      /** #4067: the sets the applied update wrote to, its headline's count; absent when the host did not say. */
      sets?: number;
      /** #6801: the run only drew usage sheets: how many components'. */ usage?: number;
      /** #6801: the Docs outputs the run was to draw and didn't, in whole or in part. */ missed?: readonly ('usage' | 'cover')[];
      /** #6883: how many pages' canvas color the run set. */ canvas?: number;
      /** #6419: how each set the applied update reached went; absent when the host did not say. */
      results?: readonly SetResult[] }
  /** #6419: a named version was saved, before the writes it covers. */
  | { kind: 'version-saved'; title: string }
  // #1558 — the outcome of a `file-setup` scaffold. A FOURTH kind of the `{ok, headline, summary}`
  // shape, distinct for the same one-kind-per-fact reason `component-result` is: "did the page
  // skeleton get laid" is separately true and separately actionable from a theme or component write,
  // so it needs its own verdict slot and cannot overwrite theirs.
  /** `completed` (#6016): not ok, but the setup ran to its end, so a run goes on. */
  /** #5484: the file's brand is new to this person on this computer. */
  | { kind: 'file-first-seen' }
  | { kind: 'file-brand'; moved: boolean; loadable: boolean }
  /** `pages` (#5484): how many it made; absent when the host did not say. */
  | { kind: 'file-setup-result'; ok: boolean; headline: string; summary: string; completed?: true; pages?: number }
  // #3394 — the agent link's color overrides: a preview, or a write, its own row (Q3394.7 A).
  | { kind: 'override-result'; /** #6615 */ declined?: true; ok: boolean; preview: boolean; applied: boolean; headline: string; summary: string; lines: readonly string[] | null }
  // #5329 — the agent's node writes, one operation, "Layer edits": its run's verdict, the panel's only (Q5316.1 A).
  | { kind: 'layer-edits-result'; ok: boolean; headline: string; summary: string; lines: readonly string[] | null }
  // #259 — the outcome of a `style-guide` run, its own slot.
  | { kind: 'style-guide-result'; ok: boolean; headline: string; summary: string; stopped?: { done: number; total: number }; lines: readonly string[] | null;
    /** #6865: why specimens are unbound, when that is all the run fell short of; Update file goes on. */
    short?: string; /** #7203 */ kept?: string;
    /** The cleanup offer (Q412 A, #2816): the tables the generator no longer draws that the run left, empty when none. */
    retired: readonly { id: string; name: string; unrecorded?: true }[] }
  // Q412 A — the confirmed cleanup's outcome: the tables removed, by node id.
  | { kind: 'style-guide-cleanup-result'; ok: boolean; removed: readonly string[]; summary: string }
  // UI redesign S11.2 — the Build style guides page: what the file holds and which tables a run would draw (`error`
  // set when the host could not read it), a panel run's table list, and each table's move.
  | { kind: 'style-guide-catalog'; catalog: StyleGuideCatalog; error: string | null }
  // #2075 S2 — Start's file scan: how far it has got, the report it ended with, or why it could not finish. The report
  // is checked here only for its format (`requireFactsFormat` reads it again in the review); `null` when it is not one.
  | { kind: 'scan-progress'; from: 'selection' | 'current-page' | 'whole-file'; frames: number; layers: number; page?: number; pages?: number }
  | { kind: 'scan-result'; report: unknown; fileName: string | null; partial: boolean }
  | { kind: 'scan-error'; message: string }
  // #5563: what a scan could read now, for the scope control.
  | { kind: 'scan-scope'; scope: ScanScope }
  // #5563: Remap's scan: how far it has got, what it found with the brand's own bindings by id, or why it could not finish.
  | { kind: 'layer-scan-progress'; pages: number; page: number; layers: number }
  | { kind: 'layer-scan-result'; scan: LayerScan; own: readonly string[]; targets: MatchTargets | null }
  | { kind: 'layer-scan-error'; message: string }
  | { kind: 'layer-scan-changed' }
  | { kind: 'remap-left'; file: string; session: string; sets: readonly unknown[] }
  | { kind: 'remap-progress'; done: number; total: number; version: string }
  | { kind: 'remap-saved'; saved: RemapSaved }
  | { kind: 'remap-result'; ok: boolean; headline: string; summary: string; causes: readonly Cause[] | null; result: RemapShown | null }
  | { kind: 'style-guide-tables'; tables: { key: string; title: string; page: string }[] }
  | { kind: 'style-guide-table'; index: number; status: 'drawing' | 'done' | 'failed'; reason: string | null }
  | { kind: 'component-progress'; phase: 'build' | 'wire' | 'retry'; done: number; total: number; chunkMs: number; throttled: boolean }
  // #1778 — how far a style-guide run has got: `done` of `total` tables. Non-terminal, like
  // `component-progress`, so it belongs in the style guide's pending state, never its verdict slot.
  | { kind: 'style-guide-progress'; done: number; total: number; throttled: boolean }
  // #3170 part 2 — how far a run the panel started has got, for the status strip (`state/status-strip.ts`). Non-terminal,
  // like `component-progress`: never a verdict.
  | { kind: 'run-progress'; run: 'read' | 'update' | 'apply-theme' | 'capture' | 'adopt' | 'specs'; phase: 'check' | 'work' | 'finish' | 'draw'; item: string | null; done: number; total: number; throttled: boolean }
  // #1521 — a prune preview (`applied: false`, `count` = what would be removed) or its outcome
  // (`applied: true`, `count` = what was removed). The UI reads `count` on a preview to decide
  // whether to open its confirm dialog, and `applied` to tell a preview from a verdict.
  | { kind: 'prune-result'; ok: boolean; applied: boolean; count: number; summary: string; pillOnly?: boolean; previewHash?: string; groups?: PruneGroups }
  // UI redesign S11: an agent command's start, its build progress, and its end, for the Activity drawer.
  // `cmd` stays a string here; which commands have an operation to show is the host session's call.
  // `def`: the set a `build-components` builds (#2087), so its verdict is recorded against that set.
  | { kind: 'agent-started'; id: string; cmd: string; confirmed?: true; def?: string;
      /** #4992 S5 (B8): the command writes the file (`busy` on the wire, #2368's `announces`), so the Updates drawer shows
       *  its run as a tagged row and the person's queue waits behind it. */
      writes?: true }
  // A style guide's reading arrives as phase `table` (#1778): `done` of `total` tables drawn.
  // #5823: an update's or Apply Theme's (#4656) arrives as its run's name, an update's with the set it is on (`item`).
  | { kind: 'agent-progress'; id: string; phase: 'build' | 'wire' | 'retry' | 'table' | 'update' | 'apply-theme'; done: number; total: number; item?: string; last?: true | 'usage' }
  | { kind: 'agent-finished'; id: string }
  // #1957: a write the main thread declined because a run of the same operation was already going. Not a
  // verdict, so it is its own kind: `cmd` is the operation's agent-command name, `agent` whose request it was.
  /** `held`: the write holding the file (#3697 R7), absent from a host older than the one file-wide hold. */
  | { kind: 'refused'; code: 'busy' | 'newer-file'; cmd: string; agent: boolean; message: string; held?: string }
  // `present` is the #722 addition: the summary string alone could not distinguish "no Prism3
  // theme in this file" from "a theme is here", and #721's three outcomes need that told apart
  // from `ok`. Deriving it by parsing `summary` would make the UI depend on the host's prose.
  | { kind: 'seed-info'; ok: boolean; summary: string; present: boolean; failed: number }
  /** `sent` (#6009): the number the host sent it under after open, which `postBrandTaken` answers with. */
  | { kind: 'restore-input'; input: unknown; sent?: number }
  | { kind: 'restore-input-error'; message: string }
  // #1197 — the host read the file and found NO brand blob. Distinct from `restore-input` not
  // arriving, which is what absence used to look like, and distinct from `seed-info`'s
  // `present: false`, which is about VARIABLES in the canvas rather than a stored brand.
  | { kind: 'restore-input-empty' }
  // #2879: the host is reading the current page (at most 1.5 s) to tell a library file from a new one, and its answer: the
  // file uses a Prism3 library and holds no Prism3 tokens of its own. `name` is null without the team-library list.
  | { kind: 'restore-input-reading' }
  | { kind: 'restore-input-library'; library: LibraryFileView }
  | { kind: 'font-list'; families: string[]; styles: number[]; styleNames?: string[][] }
  // #2909 — the file's Documentation settings (`apps/plugin/src/doc-settings.ts`): the usage-panel and cover switches,
  // and the Style guides tab's choices as the panel last saved them (`null` until it has). `error` when a save was refused.
  | { kind: 'docs-state'; seq: number; state: DocsState | null; busy: boolean; error: string | null }
  | { kind: 'layers-gone'; ids: string[] }
  /** #678: the variables and styles somebody changed, or null where the host can't tell. */
  | { kind: 'theme-edits'; edits: ThemeEditsView | null }
  /** #7131: the layers asked for that are in view now. */
  | { kind: 'layers-shown'; ids: readonly string[] }
  | { kind: 'doc-settings'; panels: boolean; cover: boolean | null; styleGuide: Record<string, unknown> | null; specs?: OutputChoice; usage?: OutputChoice; sheetLeaveOut?: boolean; error: string | null }
  // #4469 — Export manifest's answer: the file's component manifest as JSON to download, `null` when the file holds none;
  // `error` when it could not be read.
  | { kind: 'component-manifest'; text: string | null; error: string | null }
  // #5410 — every component a usage or a specs sheet can be drawn for, by def id.
  | { kind: 'docs-leads'; leads: readonly string[] }
  // #4882 (PR 11) — the component selected in Figma, and the sheets on its page, while Docs' strip is on screen.
  | { kind: 'sheet-pick'; pick: SheetPick }
  // #4808 — Reset's read of the brand the file holds now (`saved-input-request`): `null` when it holds none or this build
  // cannot read it (`error`). Typed `unknown`, as `restore-input`'s is: the panel validates it before it loads.
  | { kind: 'saved-input'; input: unknown; error: string | null; sent?: number }
  // Q5976.4.5 — the work kept on this computer for this file (`ok` false when some could not be read), and what the last keep kept.
  | { kind: 'kept-edits'; file: string; session: string; ok: boolean; sets: readonly unknown[] }
  | { kind: 'edits-kept'; kept: 'all' | 'no-review' | 'none' }
  // #2909 — Update file's checklist: the def ids whose set the file holds, whether Set up file has run, and (Q2909.8 A)
  // what the as-built ledger says each present set is: current, due and why, or not recorded.
  // #3110: `partial` when the host read it from the ledger alone at open, before any page loaded.
  // #3129 Q833 A: `queued`, the file's add queue as the host reads it (the sets the file lacks, none it cannot build).
  // #3137 Q3137.3 A: `unpaneled`, while usage panels are added (#4809), the present sets that lead a family and have no
  // live usage panel; absent while they are not, and on the ledger's read at open. #4809: `addablePanels`, while they are
  // not added, how many such sets the file holds (Docs' add names it).
  | { kind: 'file-sets'; seq?: number; present: readonly string[]; setUp: boolean; error: string | null; newer?: true; due: Readonly<Record<string, SetDueView>>; queued: readonly string[]; noArabicType?: true; rtlSets?: readonly string[]; setupIncomplete?: readonly string[]; retired?: number; partial?: boolean; atOpen?: boolean; unpaneled?: readonly string[]; panelLeads?: number; addablePanels?: number; specs?: readonly string[]; cover?: 'missing' | 'stale' }
  // #3081 Q810 A — the badge's live recount: what is due against the panel's brand, and whether the file holds it.
  // #5198 slice 2: `themeDetail`, what Theme would change (the value record against the panel's brand), or null.
  | { kind: 'file-due'; seq: number; present: readonly string[]; theme: boolean; themeDetail: ThemeDetail | null; brands?: readonly string[]; themeFonts?: readonly string[]; error: string | null; due: Readonly<Record<string, SetDueView>>; queued: readonly string[]; unpaneled?: readonly string[]; panelLeads?: number; addablePanels?: number; specs?: readonly string[]; cover?: 'missing' | 'stale' }
  // #3137 Q3137.7 A — Clean up's usage panels: a count (`applied` false) or a removal's outcome.
  | { kind: 'panels-clean-result'; of?: 'specs' | 'earlier' | 'cover'; applied: boolean; drawn: number; removable: number; removed: number; kept: number; error: string | null;
      /** #6015: how many a removal couldn't take; and whether the counts are no reading at all. */
      failed?: number; uncounted?: true;
      /** #5198 slice 4: the removable panels by set (`PanelSet`), absent from an older host. */
      sets?: { set: string; name: string; n: number }[] }
  // #3129 Q833 A — the answer to a queue write: the add queue after it.
  | { kind: 'add-queue'; queued: readonly string[]; error: string | null }
  // #2956 — the answer to "Turn off updates" / "Turn updates back on": the set, what was asked, and why it failed.
  | { kind: 'updates-off'; def: string; off: boolean; error: string | null }
  // #3119 — whether the file holds the set a Build set built, or a "Show the set in Figma" looked for.
  | { kind: 'set-in-file'; def: string; inFile: boolean }
  // #2909 Q2909.8 A — one set's hand edits from the background pass after load, or its end.
  | { kind: 'hand-edits'; def: string; members: number; edited: number; edits: string }
  | { kind: 'hand-edits-done' }
  // #2909 Q2909.8 A — the full check scoped to the flagged sets: each set's counts and the hash its update must echo.
  // #5011: `refused`, each def the check refused (two or more sets of its name) and why, so the Updates drawer names it.
  | { kind: 'update-check'; seq?: number; previewHash: string; sets: readonly CheckedSetView[]; missing: readonly string[]; refused?: readonly { readonly def: string; readonly reason: string }[]; error: string | null;
      /** #4100: the icons nothing builds any more. */ retire?: IconOfferView;
      /** #5556: the sizes the brand turned off that the file still holds. */ sizes?: SizesOfferView;
      /** #6636: the sets an update also moves to their pages, and whether it redraws About this library. */ moves?: MovesView }
  // #3302 Q3302.1–.3 A — how far that check has got: `done` of `total` sets, the one being checked now, and the one just checked.
  | { kind: 'update-check-progress'; seq?: number; done: number; total: number; next: string | null; set: CheckedSetView | null };

/** #6636: see `update-check`'s `moves`. */
export type MovesView = { readonly sets: number; readonly about: boolean };

/** A set as the as-built ledger reads it (#2909 Q2909.8 A, `apps/plugin/src/as-built-ledger.ts`). */
export type SetDueView = { readonly state: 'current' | 'unrecorded' } | { readonly state: 'due'; readonly reason: 'definition' | 'executor' | 'panel' | 'description' | 'moved' | 'labels' }
  /** #3421 (Q39 A): its last update kept hand edits over changes the plan makes: how many members, and each change. */
  | { readonly state: 'kept'; readonly held: { readonly members: number; readonly changes: readonly string[] } }
  | { readonly state: 'due'; readonly reason: 'engine'; readonly moved?: MovedView }
  /** #2956 (owner decisions 2026-11-17): its updates are off, turned off by the update itself (`auto`) or the designer.
   *  `list` (#5510): a right-to-left set the brand no longer lists. */
  | { readonly state: 'off'; readonly by: 'auto' | 'designer' | 'list' };
/** What an engine update moved in a set's plans (#3082 Q811 A, `Moved` in `as-built-ledger.ts`), for its reason line. */
export type MovedView = {
  readonly parts: readonly { readonly part: string; readonly facets: readonly FacetView[] }[];
  readonly added: readonly string[]; readonly dropped: readonly string[]; readonly set: boolean;
};
export type FacetView = 'size' | 'color' | 'type' | 'effect' | 'layout' | 'content';
/** #4100: the icons nothing builds any more: the ones an opted-in delete would act on, and the ones it would leave, each
 *  with why (`IconOffer` in `apps/plugin/src/icon-retire.ts`). */
/** #5556: per set, the turned-off sizes a ticked removal takes and how many variants; and a line for each size kept. */
export type SizesOfferView = { readonly offer: readonly { readonly def: string; readonly sizes: readonly string[]; readonly variants: number }[]; readonly kept: readonly string[] };
export type IconOfferView = { readonly offer: readonly { readonly id: string; readonly name: string }[]; readonly kept: readonly { readonly name: string; readonly why: string }[] };
/** #5484: one edited layer of one variant (`ListedEdit` in `apps/plugin/src/messages.ts`). */
export type ListedEditView = { readonly id: string; readonly member?: string; readonly variant: string; readonly layer?: string; readonly did?: 'added' | 'removed'; readonly left?: true; readonly whole?: true; readonly unchecked?: true;
  readonly fields: readonly { readonly what: string; readonly yours?: string; readonly prism3?: string; readonly yoursColor?: string; readonly prism3Color?: string }[] };
/** A set as the scoped check reads it (#2909, `CheckedSet` in `apps/plugin/src/messages.ts`). */
export type CheckedSetView = {
  /** #6824: `drawn` is its place in the file and what is due around it. */
  readonly def: string; readonly hash: string; readonly drawn?: string; readonly members: number; readonly update: number; readonly add: number; readonly drop: number;
  readonly handEdited: number; readonly noBaseline: number; readonly blocked: boolean; readonly upToDate: boolean;
  /** #6631 — which hand edits those are, as one print: a choice made over them holds only while it reads the same. */
  readonly edits: string;
  /** #5484 (Q-HE3 A) — each of those edits, for the set's row to open. Absent when none. */
  readonly list?: readonly ListedEditView[];
  /** #7203: the properties whose default somebody set, which no choice replaces. */
  readonly defaults?: readonly string[];
  /** #7203: the same, where Prism3 has no record of who set it. */
  readonly unrecordedDefaults?: readonly string[];
  /** #6351 — the sizes turned off, and what the update does beside its variants when it updates none. */
  readonly beside?: readonly string[];
  /** #3421 — blocked only by variables or styles the brand's Theme writes: a run with Theme updates it after Theme. */
  readonly themeBlocked?: true;
  /** #3713 — a blocked set's reasons, as the check's dry run wrote them. Absent when the set is not blocked. */
  readonly reasons?: readonly string[];
  /** #2831 — on a published set, what the update breaks for library consumers, as one line. Absent otherwise. */
  readonly breaks?: string;
  /** #5466 — the layers the update rebuilds with a new id, as one line. Absent when none. */
  readonly rebuilds?: string;
  /** #6823 — the sentence in `rebuilds` that Overwrite, chosen for each of `needs`, makes untrue. */
  readonly overwriteEnds?: { readonly line: string; readonly needs: readonly string[]; readonly accept?: true; readonly stuck?: number };
  /** #3711 (Q-UF2 A) — those changes, each named, and how many in all, for the callout before the run. Absent otherwise. */
  readonly changes?: { readonly count: number; readonly lines: readonly string[]; readonly kinds?: ChangeKinds; /** #7086: each breaking change, hashed. */ readonly breaking?: readonly string[] };
};
/** #4481 — a set's changes for files that use the library, counted by what they do there: break them, retire a member,
 *  or take the set out of the library. The three add up to the set's count. */
export type ChangeKinds = { readonly breaks: number; readonly retired: number; readonly leaves: number };

/** What the library home states about the library a file uses (#2879), as the host found it on the current page. */
export type LibraryFileView = {
  readonly name: string | null;
  /** The engine versions its components were built by, ascending; empty when none carries a build stamp. */
  readonly versions: readonly string[];
  readonly instances: number;
  readonly bindings: number;
  /** Different styles of the library's that layers on the page take. */
  readonly styles: number;
};

/** The commit seam: the per-host "apply this theme" action, distinct from the preview.
 *  `web` implementations are the UI's own exporters; `figma` posts to the main thread. */
export interface HostCommit {
  /** True only in the Figma plugin — the UI shows an "Apply Theme" action + the
   *  read-back seed panel. `false` on web (the export bar is the commit path there). */
  readonly isFigma: boolean;
  /** Post the current brand to the host for materialisation (Figma only; no-op on web). The
   *  payload is the `BrandInput` — the main thread rebuilds the write plan + runs the executor,
   *  reusing #108 verbatim. Typed loosely (`unknown`) here to avoid a web→engine type import in
   *  the DOM layer; the plugin bridge + main thread carry the real `BrandInput` type. */
  postTheme(input: unknown, collisions?: CollisionChoices, modesWere?: ModesWere, replace?: boolean, /** #678 */ edits?: ThemeEditChoice): void;
  /** Ask the host to materialise one component set onto the canvas (#483; Figma only, no-op on web,
   *  which has no canvas to build onto).
   *
   *  ONE ARGUMENT, AND IT IS AN ID RATHER THAN A DEF (#804). What travels is the def's `id` — the defs
   *  are compiled into the plugin's own bundle, so sending one would put a large structure on the wire
   *  that the receiver already has and must look up anyway. Optional, so absent still means Button.
   *
   *  Scope (which variants get built) is still NOT here and is still the main thread's:
   *  `applyComponentPlan` takes a plan list, so scoping is entirely which plans it passes, and an
   *  argument here would put a curation taxonomy on the wire before anyone has chosen one. The
   *  difference is that "which def" has an answer `componentDefs` already holds, and "which variants"
   *  does not — see `messages.ts`. */
  postComponents(def?: string): void;
  /** Ask the host to scaffold the file's PAGE structure (#1558; Figma only, no-op on web, which has no
   *  page taxonomy to lay). Carries no argument — the taxonomy is a config compiled into the main bundle
   *  (`file-taxonomy.ts`), so there is nothing for the UI to send (see `messages.ts` `file-setup`). Its
   *  result is `file-setup-result`, a distinct verdict kind with its own slot, for the same one-kind-per-fact
   *  reason `component-result` is separate from `apply-result` — see `onHostMessage` below. */
  postFileSetup(holdCover?: boolean): void;
  /** Ask the host to open the docs in the browser (#2637, owner decision Q384 A; Figma only, no-op on web, where the
   *  bar's Docs is a link). Carries no address: the main thread holds it (`messages.ts` `open-docs`), so the iframe
   *  cannot point `figma.openExternal` anywhere else. */
  openDocs(): void;
  /** #2069 (Q116 A): open a prefilled GitHub issue (`state/report.ts`'s `issueUrl`) in the browser. The plugin's main
   *  thread opens only an issue form on this repo (`isIssueUrl`); the web opens a tab. */
  openIssue(url: string): void;
  /** Ask the host to draw the style-guide tables (#259; Figma only, no-op on web, which has no canvas). The
   *  options are the panel's Customize fields, every one optional. Its result is `style-guide-result`, its own
   *  kind and slot for the one-kind-per-fact reason above. */
  postStyleGuide(options?: StyleGuideOptionsMsg): void;
  /** Ask the host for what the Build style guides page shows (S11.2; Figma only, no-op on web). Answered with a
   *  `style-guide-catalog` host message. */
  requestStyleGuideCatalog(): void;
  /** #2075 S2: Start's "From this Figma file": scan what the scope control says (#5563; Figma only; no-op on web, which
   *  imports a report instead, Q-SR2 A). Answered by `scan-progress`, then `scan-result` or `scan-error`. */
  scanFile(scope: ScopeRead): void;
  /** #5563: read which layers hold which values, for Remap; `input` is the open brand (Figma only). Answered by
   *  `layer-scan-progress`, then `layer-scan-result` or `layer-scan-error`. */
  /** #5563: select the layers that hold one of Remap's values, on the canvas (Figma only). */
  selectLayers(ids: readonly string[]): void;
  scanLayers(scope: ScopeRead | { from: 'ids'; ids: string[] }, input: Extract<UiToMain, { type: 'layer-scan' }>['input']): void;
  /** #5563: write Remap's matches (Figma only). Answered by `remap-progress`, then `remap-result`, or `refused`. */
  applyRemap(run: Omit<Extract<UiToMain, { type: 'remap-apply' }>, 'type'>): void;
  /** #5563: read the file's saved matches (Figma only). Answered by `remap-saved`, and once by `remap-left`. */
  readSaved(): void;
  /** #5563 (R5 A): keep the matches not applied yet on this computer (Figma only). */
  keepRemap(own: Readonly<Record<string, unknown>>, gone: readonly string[]): void;
  /** #5563: stop the running Remap after the layer in hand (Figma only). */
  stopRemap(): void;
  /** #5563: stop the running scan; its result is what was read by then (Figma only). */
  stopScan(): void;
  /** #5563: follow the selection for the scope control, answered by `scan-scope`, or stop (Figma only). */
  watchScope(on: boolean): void;
  /** #5563: select a frame of the page in view (Figma only). */
  selectFrame(id: string): void;
  /** Ask the host to stop the running style guide after its current table (S11.2, owner decision P7; Figma only). */
  cancelStyleGuide(): void;
  /** Remove the tables the designer confirmed from a style-guide run's offer (Q412 A, #2816; Figma only, no-op on web),
   *  by node id. Answered with `style-guide-cleanup-result`. */
  cleanUpStyleGuide(ids: readonly string[], untouched: readonly string[]): void;
  /** Ask the host to PRUNE the styles/variables/collections the current config no longer emits (#1521;
   *  Figma only, no-op on web — the web host writes CSS custom properties, which have no stale-item
   *  problem). `confirm: false` asks for a preview (a `prune-result` with `applied: false`); `confirm:
   *  true` performs the delete. `input` is the `BrandInput`, typed `unknown` here for the same reason
   *  `postTheme` is — to keep this DOM layer free of the engine type import. A delete echoes `previewHash`, the hash
   *  its preview's `prune-result` carried (#3697 R6); the host refuses one that does not match the file now. */
  postPrune(input: unknown, confirm: boolean, previewHash?: string, hold?: PruneHold): void;
  /** #4876: Update file's Specs step (`draw-specs`). Figma only; inert on the web. */
  postDrawSpecs(): void;
  /** #4365 PR 3, #7131: Docs › Specs' Draw specs now, for the component its dialog names (`draw-sheet`). Figma only; inert on the web. */
  postDrawSheet(of: SheetAsk): void;
  /** #4882 (PR 11): Docs › Specs came on screen, or left it (`sheet-watch`). Figma only; inert on the web. */
  watchSheetPick(on: boolean): void;
  /** #4469: Docs › Spec drawings' Export manifest, a read of the file's component manifest (`manifest-export`). Figma
   *  only; inert on the web. */
  requestManifest(): void;
  /** #5410: Docs asks which components its lists hold (`docs-leads-request`). Figma only; inert on the web. */
  requestDocsLeads(): void;
  /** #4808: the bar's Reset, a read of the brand the file holds now (`saved-input-request`), answered with
   *  `saved-input`. Figma only; inert on the web, whose Reset needs no host (it returns to the last load or import). */
  requestSavedInput(): void;
  /** #6310: switch the agent link, from Start's own button; and open Figma's list of apps. Figma only; inert on the web. */
  setAgentLink(on: boolean): void;
  openAgentApps(): void;
  /** #6009: tell the host the panel shows the brand it sent under this number (`brand-taken`), or that Undo reset took it off again. Figma only; inert on the web. */
  postBrandTaken(sent: number, undone?: true): void;
  /** Q5976.4.5: keep this session's unsaved work on this computer for this file, and let the answered offers go. Inert on the
   *  web, which keeps the brand in the browser (`saving.ts`). */
  keepEdits(own: Readonly<Record<string, unknown>>, gone: readonly string[]): void;
  /** #2909: keep Documentation's settings in the file (`doc-settings-save`). Figma only; inert on the web. #4864: `add`
   *  marks a Docs add, `new` or a re-add (`again`), which the plugin confirms with its add notice. */
  saveDocSettings(settings: unknown, add?: 'new' | 'again'): void;
  /** #2909: ask which sets the file holds (`file-sets-request`), and what is due against `input`, the brand the panel
   *  holds (Q699 A; `unknown` for the reason `postTheme`'s is), or, `undefined` with Theme unticked, the file's stored
   *  brand (#3023 Q701 B). Figma only; inert on the web. */
  requestFileSets(input: unknown, seq: number): void;
  /** #3081 Q810 A: the badge's live recount against `input`, the brand the panel holds (`due-request`), answered with
   *  the same `seq`. `unsaved` (#6009): whether `input` holds edits since the last save or load. Figma only; inert on the web. */
  requestDue(input: unknown, seq: number, unsaved: boolean, modesWere?: ModesWere): void;
  /** #4882: ask what each Docs output is in the file (`docs-state-request`). Figma only; inert on the web. */
  requestDocsState(seq: number): void;
  /** #3129 Q833 A: queue `ids` in the file's add queue (`on`), or take them out (`add-queue`). Figma only; inert on the
   *  web. `add`: Components' own add (a box turned on, Select all), which the host confirms with the add notice (#4940). */
  postAddQueue(ids: readonly string[], on: boolean, add?: boolean): void;
  /** #2956: turn the set's updates off (`off`) or back on (`updates-off`). Figma only; inert on the web. */
  postUpdatesOff(def: string, off: boolean): void;
  /** #3119: "Show the set in Figma" (`show-set`): the set's page made current, the view fitted to it. Figma only; inert
   *  on the web. */
  postShowSet(def: string): void;
  /** #3309: the panel's own summary of a run of several writes (`activity-note`), kept by the main thread for the agent
   *  link's `activity` command. Figma only; inert on the web. */
  noteActivity(op: 'components' | 'update', ok: boolean, headline: string, lines: readonly string[],
    /** #4875: the run's causes and, for Update file's run, its steps, as the drawer draws them. */
    more?: { readonly causes?: readonly Cause[]; readonly steps?: readonly ActivityStep[] }): void;
  /** #4875: what the Activity drawer shows running now (`activity-running`), for the agent link's `activity`. Figma only;
   *  inert on the web. */
  noteRunning(rows: readonly ActivityRunning[]): void;
  /** #533 (Q110 A): a run the panel started has ended (`run-ended`), with the Activity drawer's short line; the main
   *  thread shows it only while the window is the link strip. Figma only; inert on the web. */
  noteRunEnded(line: string, failed: boolean): void;
  /** #2909 Q2909.8 A: start the background hand-edit pass (`hand-edits-request`). Figma only; inert on the web. */
  requestHandEdits(): void;
  /** #2909 Q2909.8 A: the full check, scoped to `defs` (`update-check-request`), against the panel's brand `input`
   *  (`undefined`: the file's stored brand, as `requestFileSets`'). Figma only; inert on the web. */
  requestUpdateCheck(defs: readonly string[], input: unknown, seq: number): void;
  /** #3170 Q3170.4 A: "Stop after <set>": the running update stops at its next set boundary (`update-stop`). Figma only;
   *  inert on the web. */
  postUpdateStop(): void;
  /** #6722: Update file's run `n` starts or has ended (`update-run`), so all it writes is one undo step. Figma only; inert
   *  on the web. */
  postUpdateRun(n: number, on: boolean, about?: { readonly steps: readonly string[]; readonly docs: boolean; /** #7206: the sets the run adds. */ readonly adds?: readonly string[] }): void;
  /** #4992 S5 (board B9): a person's Stop on the agent's run `id` (`agent-stop`). Figma only; inert on the web. */
  postAgentStop(id: string): void;
  /** #3137 Q3137.7 A: Clean up's usage panels: count them (`confirm` false) or remove the unedited ones (`panels-clean`).
   *  Figma only; inert on the web. */
  postPanelsClean(confirm: boolean, hold?: readonly string[], of?: 'specs' | 'earlier' | 'cover', /** #4488: the drawings in Earlier docs to remove. */ take?: readonly string[]): void;
  /** #2909: update `defs` in place under the check's hash (`update-sets`). Figma only; inert on the web. */
  postUpdateSets(defs: readonly string[], previewHash: string, handEdits: 'keep' | 'overwrite' | 'accept', input: unknown, sets?: Readonly<Record<string, HandEditChoice>>,
    /** #4100: the icons ticked to remove once nothing uses them, by node id. */ retire?: readonly string[], /** #5415: leave the cover as it is. */ holdCover?: boolean,
    /** #5556: the sets ticked to remove their turned-off sizes, by def. */ dropSizes?: readonly string[],
    /** #6824: each set as the person's check read it, by def (`seenOf`), so one changed since waits by itself. */ seen?: Readonly<Record<string, readonly [string, string, (readonly string[])?]>>,
    /** #6824: the sets that check couldn't update, by def. */ blocked?: readonly string[],
    /** #7086: the sets that would break more than the person was shown, by def (`unshownBreaks`). */ more?: readonly string[]): void;
  /** Register a callback for host→UI notifications: the result of an `apply-theme` write, the #109
   *  read-back seed summary, the #131 knob-rehydration (the persisted `BrandInput`, typed `unknown`
   *  here to keep this DOM layer free of the engine type import) or its #480 loud refusal when the
   *  stored blob can't be trusted, and the available font families (the #113 Figma arm — a plain
   *  `string[]`, so it needs no such care).
   *
   *  `apply-result` and `seed-info` are SEPARATE kinds, and the distinction is the point. They carry
   *  the same field shape, which is why this adapter used to collapse them into one — but they answer
   *  different questions: `seed-info` is a boot fact ("what was already in this file"), `apply-result`
   *  is the outcome of an action the designer just took. Merged, an apply overwrote the boot summary
   *  with no way to tell which one the UI was showing, and the write's own result had no state of its
   *  own to be pending in. One kind per fact; the UI keeps a slot per kind.
   *
   *  `component-result` (#483) is a third kind of the same shape for the same reason: the theme write and
   *  the component build are separate actions with separate buttons, so each needs a verdict slot of its
   *  own — one cannot overwrite the other's.
   *
   *  `component-progress` (#684) is the one NON-TERMINAL kind: it arrives many times per build and is
   *  superseded by the next one, so it belongs in the pending state rather than a verdict slot. It has no
   *  `ok` for that reason — a fraction is not an outcome. */
  onHostMessage(cb: (msg: HostMessage) => void): void;
  /** Ask the host to resize its window to these outer dimensions (#144; Figma only, no-op on web,
   *  where the browser owns the window). Called continuously while the grip is dragged or an
   *  arrow key is held on it; `commit` is true as it ends, and on a press (#6333): the host's cue to persist. The host clamps — this layer does not know
   *  the minimum usable size. */
  requestResize(width: number, height: number, commit: boolean): void;
}

/** The wire shape the iframe posts to the main thread is the plugin's own `UiToMain` (#1813), imported
 *  as a TYPE, so it is erased from both bundles and no plugin code reaches the web one. It used to be
 *  re-declared here message by message, with a comment asking that the two be kept in sync and nothing
 *  checking that they were. Every post below goes through `post`, whose parameter is that union, and each
 *  message is written as a literal of its own member type, so a field dropped or renamed on either side
 *  is a compile error here. (A new optional field on the plugin side is not: the UI simply does not send it.) */
type ApplyTheme = Extract<UiToMain, { type: 'apply-theme' }>;
/** #5828: the names each renamed or added custom mode can have in the file (`earlierModeNames`), sent only when there are some. */
export type ModesWere = ApplyTheme['modesWere'];
/** The style guide's Customize fields (#259): `messages.ts` `StyleGuideOptions`, under the name the UI uses. */
export type StyleGuideOptionsMsg = StyleGuideOptions;
/** Post one message to the main thread; the bridge unwraps `{ pluginMessage }`. */
const post = (msg: UiToMain): void => parent.postMessage({ pluginMessage: msg }, '*');

/** #4878: a prune preview's items by kind, checked at the boundary. Anything malformed drops them whole, and Clean up
 *  then shows the preview's summary, as before. */
const strs = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const rec = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const byKey = (a: unknown, key: string): { key: string; names: string[] }[] | null =>
  Array.isArray(a) && a.every((x) => rec(x) && typeof x[key] === 'string' && strs(x.names)) ? a.map((x) => ({ key: x[key] as string, names: x.names as string[] })) : null;
export const pruneGroupsOf = (v: unknown): PruneGroups | null => {
  if (!rec(v) || !strs(v.collections) || !strs(v.furniture)) return null;
  const styles = Array.isArray(v.styles) && v.styles.every((x) => rec(x) && typeof x.kind === 'string' && strs(x.names) && strs(x.renamed))
    ? (v.styles as { kind: string; names: string[]; renamed: string[] }[]).map((x) => ({ kind: x.kind, names: x.names, renamed: x.renamed })) : null;
  const variables = byKey(v.variables, 'collection');
  const modes = byKey(v.modes, 'collection');
  if (!styles || !variables || !modes) return null;
  const coll = (g: { key: string; names: string[] }[]) => g.map((x) => ({ collection: x.key, names: x.names }));
  // #5198 slice 4: a stranded collection's variables (its slide-over) and the collections holding a color (the row's
  // tile). Both optional: an older host sends neither, and a malformed one is dropped, never the whole preview.
  const cv = byKey(v.collectionVars, 'collection');
  return { styles, variables: coll(variables), modes: coll(modes), collections: v.collections, furniture: v.furniture,
    ...(cv ? { collectionVars: coll(cv) } : {}), ...(strs(v.colorCollections) ? { colorCollections: v.colorCollections } : {}),
    // #5381: the collections holding only strings, and only booleans (each its tile), optional and dropped alone as above.
    ...(strs(v.stringCollections) ? { stringCollections: v.stringCollections } : {}), ...(strs(v.booleanCollections) ? { booleanCollections: v.booleanCollections } : {}),
    // #5392: the empty former pages, optional and dropped alone as above.
    ...(strs(v.pages) ? { pages: v.pages } : {}), ...(strs(v.kept) ? { kept: v.kept } : {}),
    // #6140: why a row starts unticked. A reason that doesn't read is still a reason: that row is not checked.
    ...(rec(v.why) ? { why: Object.fromEntries(Object.entries(v.why).map(([k, x]) => [k, { w: rec(x) && (x.w === 'edited' || x.w === 'published') ? x.w : 'unchecked' as const, ...(rec(x) && typeof x.of === 'string' ? { of: x.of } : {}) }])) } : {}) };
};
/** #5198 slice 4: the removable usage panels by set, as `panels-clean-result` carries them. A malformed entry is dropped. */
const panelSetsOf = (v: unknown): { set: string; name: string; n: number }[] | null =>
  Array.isArray(v) ? v.filter((x): x is { set: string; name: string; n: number } => rec(x) && typeof x.set === 'string' && typeof x.name === 'string'
    && typeof x.n === 'number' && Number.isInteger(x.n) && x.n > 0).map((x) => ({ set: x.set, name: x.name, n: x.n })) : null;
const withGroups = (v: unknown): { groups?: PruneGroups } => { const g = pruneGroupsOf(v); return g ? { groups: g } : {}; };

const sentOf = (v: unknown): { sent?: number } => (Number.isInteger(v) && (v as number) > 0 ? { sent: v as number } : {});

/** The INBOUND wire shape is the plugin's own `MainToUi` (#1840), imported as a TYPE like `UiToMain` above.
 *
 *  It still arrives over `postMessage`, so it is validated field by field rather than cast: the sender is
 *  another context, and an older or newer host build can send a different shape. What changed is where
 *  the validator gets its field NAMES. It used to read a loose shape written out here beside `MainToUi`,
 *  so a field renamed in `messages.ts` kept being read under its old name, arrived as `undefined`, and
 *  no typecheck or test noticed. Each validator below now receives `Untrusted<member>`: the member's own
 *  keys, every value `unknown`. Reading a key the member does not have is a compile error at the read,
 *  while every value is still checked before it is used. */
type Untrusted<M> = { readonly [K in keyof M]?: unknown };
type HostOf<K> = Extract<HostMessage, { kind: K }>;
/** The two messages whose validator may also answer as another kind; each says why where it is written. */
type AnswersAs = { 'restore-input-library': 'restore-input-empty'; 'hand-edits': 'hand-edits-done' };
/** #1915: a validator returns its own message's kind, so building another's is a compile error at its entry. */
type Validator<K extends MainToUi['type']> = (m: Untrusted<OfType<MainToUi, K>>) => HostOf<K | (K extends keyof AnswersAs ? AnswersAs[K] : never)> | null;

/** #1915: THE FIELDS WHOSE TYPES HAVE COME APART, as `type.field`: one the plugin can send with a value `HostMessage`'s
 *  field of the same name has no place for. The validator would drop that value in silence. A `null` or an absent field
 *  is not one: every validator says what it does with those. (A message the panel reads elsewhere has no `HostMessage`.) */
type SharedField<K extends MainToUi['type']> = [HostOf<K>] extends [never] ? never : keyof OfType<MainToUi, K> & keyof HostOf<K> & string;
type FieldDrift = { [K in MainToUi['type']]: { [F in SharedField<K>]: NonNullable<OfType<MainToUi, K>[F]> extends NonNullable<HostOf<K>[F]> ? never : `${K}.${F}` }[SharedField<K>] }[MainToUi['type']];
/** Three are meant: `completed: false` reads as absent; Start never asks for a scan by `ids`, which is the agent's; and a
 *  tables clean-up is the agent's too, and `main.ts` keeps its answer from the panel. */
type MeantDrift = 'file-setup-result.completed' | 'scan-progress.from' | 'panels-clean-result.of';
type None<T extends never> = T;
/** A compile error here names the field. Give `HostMessage` the plugin's type, and its validator the new value. */
export type NoFieldDrift = None<Exclude<FieldDrift, MeantDrift>>;

/** A `{ok, headline, summary}` verdict. `headline` falls back to the ok flag, not to the summary: a host
 *  build older than the headline field sends none, and letting the ~150-char summary land in the pill
 *  would restore exactly the truncation the field exists to remove. */
type VerdictKind = 'apply-result' | 'component-result' | 'component-update-result' | 'file-setup-result' | 'style-guide-result' | 'remap-result';
const verdict = <K extends VerdictKind>(kind: K, m: Untrusted<OfType<MainToUi, VerdictKind>>, okText: string, failText: string): { kind: K; ok: boolean; headline: string; summary: string } => {
  const headline = typeof m.headline === 'string' && m.headline ? m.headline : m.ok ? okText : failText;
  return { kind, ok: !!m.ok, headline, summary: String(m.summary ?? '') };
};

/** A verdict's `lines` (#2177): every entry a string, or none at all. A list with a non-string in it is dropped whole
 *  rather than shown with a hole, and the drawer falls back to the summary, which says every word. */
const linesOf = (x: unknown): readonly string[] | null =>
  Array.isArray(x) && x.length > 0 && x.every((l) => typeof l === 'string') ? x as string[] : null;

/** A refused apply's `collisions` (#1909): each entry's four fields strings, or none at all. Like `linesOf`, a list with
 *  one malformed entry is dropped whole: a row without its key could not be answered, and the refusal stands. */
const collisionsOf = (x: unknown): readonly CollisionView[] | null => {
  if (!Array.isArray(x) || x.length === 0) return null;
  const out: CollisionView[] = [];
  for (const e of x as unknown[]) {
    const c = (e ?? {}) as Record<string, unknown>;
    if (typeof c.key !== 'string' || !c.key || typeof c.kind !== 'string' || typeof c.name !== 'string' || typeof c.detail !== 'string') return null;
    out.push({ key: c.key, kind: c.kind, name: c.name, detail: c.detail });
  }
  return out;
};

/** A refusal's `chosen` (the review of #3518): an object whose every value is `skip` or `rename`, at least one, else none. */
const chosenOf = (x: unknown): CollisionChoices | null => {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const e = Object.entries(x as Record<string, unknown>);
  return e.length > 0 && e.every(([k, v]) => k !== '' && (v === 'skip' || v === 'rename')) ? Object.fromEntries(e) as CollisionChoices : null;
};

/** A verdict's `causes` (#3326): each a `Cause` whose every field has its type, or none at all. Like `linesOf`, a list
 *  with one malformed entry is dropped whole: a cause drawn without its subject or reasons would mark the wrong thing. An
 *  empty list is kept, since it says the writer found none. */
/** #6419: a host's set results, each that does not read as one dropped alone. */
const resultsOf = (x: readonly unknown[]): SetResult[] => (x as SetResult[]).filter((r) => !!r && typeof r.def === 'string' && ['updated', 'current', 'check', 'left', 'off', 'failed'].includes(r.did))
  .map((r) => ({ def: r.def, did: r.did, ...(Number.isInteger(r.edits) && r.edits! > 0 ? { edits: r.edits } : {}), ...(r.turnedOff === true ? { turnedOff: true as const } : {}) }));
const causesOf = (x: unknown): readonly Cause[] | null => {
  if (!Array.isArray(x)) return null;
  const opt = (v: unknown): boolean => v === undefined || typeof v === 'string';
  const out: Cause[] = [];
  for (const e of x as unknown[]) {
    const c = (e ?? {}) as Record<string, unknown>;
    if ((c.kind !== 'warn' && c.kind !== 'bad' && c.kind !== 'note') || (c.subject !== null && typeof c.subject !== 'string') || typeof c.what !== 'string'
      || !Array.isArray(c.reasons) || !c.reasons.every((r) => typeof r === 'string') || !opt(c.step) || !opt(c.why) || !opt(c.stays) || !opt(c.todo)) return null;
    out.push({ kind: c.kind, subject: c.subject, what: c.what, reasons: [...c.reasons as string[]],
      ...(typeof c.step === 'string' ? { step: c.step } : {}), ...(typeof c.why === 'string' ? { why: c.why } : {}),
      ...(typeof c.stays === 'string' ? { stays: c.stays } : {}), ...(typeof c.todo === 'string' ? { todo: c.todo } : {}) });
  }
  return out;
};

/** #6636: kept only when it counts at least one set, so a check with no move reads as it did before. */
const movesOf = (v: unknown): { moves?: MovesView } => {
  const x = v as { sets?: unknown; about?: unknown } | null | undefined;
  const sets = count(x?.sets);
  return sets ? { moves: { sets, about: x!.about === true } } : {};
};

const seqOf = (x: unknown): { seq?: number } => (count(x) === null ? {} : { seq: count(x)! });
const count = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : null);
/** A build's progress reading, from the panel's own build or an agent's: `null` when the numbers are
 *  unusable. `phase` is checked against the union rather than cast: it selects a label the UI shows, and an
 *  unknown phase from a newer host should not print its name. */
const progressReading = (m: { phase?: unknown; done?: unknown; total?: unknown }): { phase: 'build' | 'wire' | 'retry'; done: number; total: number } | null => {
  const done = count(m.done);
  const total = count(m.total);
  const phase = m.phase === 'build' || m.phase === 'wire' || m.phase === 'retry' ? m.phase : null;
  return phase && done !== null && total !== null && total > 0 ? { phase, done, total } : null;
};
/** A style guide's reading (#1778): `done` of `total` tables, `null` when the numbers are unusable. */
const tableReading = (m: { done?: unknown; total?: unknown }): { done: number; total: number } | null => {
  const done = count(m.done);
  const total = count(m.total);
  return done !== null && total !== null && total > 0 && done <= total ? { done, total } : null;
};
const isId = (x: unknown): x is string => typeof x === 'string' && x.length > 0;
const str = (x: unknown): x is string => typeof x === 'string';
/** #5198 slice 2: a `file-due`'s Theme detail, or null when it is absent or anything in it is malformed (the drawer then
 *  draws no chevron, as for a file with no record). A row or style of an unknown status or kind drops the whole detail:
 *  a list that silently lost a row would undercount. */
const STYLE_KIND_SET: ReadonlySet<string> = new Set<StyleKind>(['text', 'paint', 'effect', 'grid', 'animation']);
const themeDetailOf = (x: unknown): ThemeDetail | null => {
  if (!x || typeof x !== 'object') return null;
  const d = x as { collections?: unknown; styles?: unknown };
  if (!Array.isArray(d.collections) || !Array.isArray(d.styles)) return null;
  const count = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0;
  const row = (r: unknown): DetailRow | null => {
    const o = r as Partial<DetailRow> | null;
    if (!o || !str(o.name) || (o.status !== 'changed' && o.status !== 'added') || (o.kind !== 'c' && o.kind !== 'n' && o.kind !== 's') || !str(o.mode) || !str(o.to)) return null;
    if (!Array.isArray(o.others) || !o.others.every(str) || !(o.from === null || str(o.from)) || (o.status === 'changed') !== (o.from !== null)) return null;
    return { name: o.name, status: o.status, kind: o.kind, mode: o.mode, others: [...o.others], from: o.from, to: o.to };
  };
  const style = (r: unknown): DetailStyle | null => {
    const o = r as Partial<DetailStyle> | null;
    return o && str(o.name) && (o.status === 'changed' || o.status === 'added') ? { name: o.name, status: o.status } : null;
  };
  const collections: ThemeDetail['collections'][number][] = [];
  for (const c of d.collections as unknown[]) {
    const o = c as { name?: unknown; total?: unknown; rows?: unknown } | null;
    if (!o || !str(o.name) || !count(o.total) || !Array.isArray(o.rows) || !o.rows.length) return null;
    const rows = o.rows.map(row);
    if (rows.some((r) => !r)) return null;
    collections.push({ name: o.name, total: o.total, rows: rows as DetailRow[] });
  }
  const styles: ThemeDetail['styles'][number][] = [];
  for (const c of d.styles as unknown[]) {
    const o = c as { kind?: unknown; total?: unknown; rows?: unknown } | null;
    if (!o || !str(o.kind) || !STYLE_KIND_SET.has(o.kind) || !count(o.total) || !Array.isArray(o.rows) || !o.rows.length) return null;
    const rows = o.rows.map(style);
    if (rows.some((r) => !r)) return null;
    styles.push({ kind: o.kind as StyleKind, total: o.total, rows: rows as DetailStyle[] });
  }
  return { collections, styles };
};
/** #2909 Q2909.8 A: the ledger's reading of each set; an entry of the wrong shape is left out, so the set reads as not
 *  known rather than as a state nobody sent. */
/** #3129: a list of def ids; anything else reads as none. */
const idsOf = (x: unknown): string[] => (Array.isArray(x) ? (x as unknown[]).filter(str) : []);
const dueOf = (x: unknown): Record<string, SetDueView> => {
  const out: Record<string, SetDueView> = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  for (const [id, v] of Object.entries(x as Record<string, unknown>)) {
    const d = v as { state?: unknown; reason?: unknown } | null;
    if (!d || typeof d !== 'object') continue;
    if (d.state === 'current' || d.state === 'unrecorded') out[id] = { state: d.state };
    // #2956: an Updates off entry that names nobody who turned it off is left out, as any other malformed entry.
    else if (d.state === 'off') { const by = (d as { by?: unknown }).by; if (by === 'auto' || by === 'designer' || by === 'list') out[id] = { state: 'off', by }; }
    else if (d.state === 'kept') {
      const k = (d as { held?: { members?: unknown; changes?: unknown } }).held;
      const members = count(k?.members);
      if (members !== null && Array.isArray(k?.changes)) out[id] = { state: 'kept', held: { members, changes: (k!.changes as unknown[]).filter(str) } };
    }
    else if (d.state === 'due' && (d.reason === 'definition' || d.reason === 'executor' || d.reason === 'panel' || d.reason === 'description' || d.reason === 'moved' || d.reason === 'labels')) out[id] = { state: 'due', reason: d.reason };
    // #3082 Q811 A: an engine update names what moved; a reading that names nothing usable still counts the set due. No
    // list at all is an entry from before Q811 A, with no print to compare (`as-built-ledger.ts`, finding 1).
    else if (d.state === 'due' && d.reason === 'engine') {
      const m = (d as { moved?: unknown }).moved;
      out[id] = m && typeof m === 'object' ? { state: 'due', reason: 'engine', moved: movedOf(m) } : { state: 'due', reason: 'engine' };
    }
  }
  return out;
};
const FACET_VIEWS: readonly FacetView[] = ['size', 'color', 'type', 'effect', 'layout', 'content'];
/** #3082 Q811 A: what moved, each list kept to the entries of the right shape. */
const movedOf = (x: unknown): MovedView => {
  const m = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  const names = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isId) : []);
  const parts = Array.isArray(m.parts) ? (m.parts as unknown[]).flatMap((p) => {
    const q = p as { part?: unknown; facets?: unknown } | null;
    if (!q || typeof q !== 'object' || !isId(q.part) || !Array.isArray(q.facets)) return [];
    const facets = (q.facets as unknown[]).filter((f): f is FacetView => FACET_VIEWS.includes(f as FacetView));
    return facets.length ? [{ part: q.part, facets }] : [];
  }) : [];
  return { parts, added: names(m.added), dropped: names(m.dropped), set: m.set === true };
};
/** #4100: the icon offer. An icon with no id or name is dropped, and with nothing left there is no offer, so a malformed
 *  answer never offers a delete. */
const iconOfferOf = (x: unknown): { retire?: IconOfferView } => {
  const r = x as { offer?: unknown; kept?: unknown } | null | undefined;
  const list = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.filter((i) => !!i && typeof i === 'object') : []);
  const offer = list(r?.offer).flatMap((i) => (isId(i.id) && isId(i.name) ? [{ id: i.id, name: i.name }] : []));
  const kept = list(r?.kept).flatMap((i) => (isId(i.name) && str(i.why) ? [{ name: i.name, why: i.why }] : []));
  return offer.length + kept.length ? { retire: { offer, kept } } : {};
};
/** #5556: the turned-off sizes. A row with no set, size or count is dropped, so a malformed answer never offers a removal. */
const sizesOfferOf = (x: unknown): { sizes?: SizesOfferView } => {
  const r = x as { offer?: unknown; kept?: unknown } | null | undefined;
  const offer = (Array.isArray(r?.offer) ? (r!.offer as Record<string, unknown>[]) : []).flatMap((i) => (i && isId(i.def) && Array.isArray(i.sizes) && i.sizes.length > 0 && i.sizes.every(str) && typeof i.variants === 'number' && i.variants > 0 ? [{ def: i.def, sizes: i.sizes as string[], variants: i.variants }] : []));
  const kept = (Array.isArray(r?.kept) ? r!.kept as unknown[] : []).filter(str);
  return offer.length + kept.length ? { sizes: { offer, kept } } : {};
};
/** #2909: one checked set, or none when a count or a flag is malformed. #6631: with no print, its count of edits stands in. */
const checkedSet = (x: unknown): CheckedSetView[] => {
  const c = x as Record<string, unknown> | null;
  if (!c || typeof c !== 'object' || !isId(c.def) || !str(c.hash) || typeof c.blocked !== 'boolean' || typeof c.upToDate !== 'boolean') return [];
  const n = (['members', 'update', 'add', 'drop', 'handEdited', 'noBaseline'] as const).map((k) => count(c[k]));
  if (n.some((v) => v === null)) return [];
  const [members, update, add, drop, handEdited, noBaseline] = n as number[];
  return [{ def: c.def, hash: c.hash, ...(str(c.drawn) ? { drawn: c.drawn } : {}), members, update, add, drop, handEdited, edits: str(c.edits) ? c.edits : `${handEdited}`, ...listOf(c.list), ...(Array.isArray(c.defaults) && c.defaults.some(str) ? { defaults: (c.defaults as unknown[]).filter(str) } : {}), ...(Array.isArray(c.unrecordedDefaults) && c.unrecordedDefaults.some(str) ? { unrecordedDefaults: (c.unrecordedDefaults as unknown[]).filter(str) } : {}), noBaseline, blocked: c.blocked, upToDate: c.upToDate, ...(Array.isArray(c.beside) && c.beside.some(str) ? { beside: (c.beside as unknown[]).filter(str) } : {}), ...(c.blocked && c.themeBlocked === true ? { themeBlocked: true as const } : {}),
    ...(c.blocked && Array.isArray(c.reasons) && c.reasons.some(str) ? { reasons: (c.reasons as unknown[]).filter(str) } : {}), ...(str(c.breaks) ? { breaks: c.breaks } : {}), ...(str(c.rebuilds) ? { rebuilds: c.rebuilds } : {}), ...endsOf(c.overwriteEnds),
    ...changesOf(c.changes) }];
};
/** #5484: the edits as sent. One with a part of the wrong type keeps what can be read of it: an edit left out would be one nobody was shown. */
const listOf = (x: unknown): { list?: ListedEditView[] } => {
  const hexOf = (v: unknown): string | undefined => (str(v) && /^#[0-9A-F]{6}$/i.test(v) ? v : undefined);
  const list = (Array.isArray(x) ? x as unknown[] : []).map((i): ListedEditView => {
    const e = (i ?? {}) as Record<string, unknown>;
    return { id: str(e.id) ? e.id : '', variant: str(e.variant) ? e.variant : '', ...(str(e.layer) ? { layer: e.layer } : {}), ...(e.did === 'added' || e.did === 'removed' ? { did: e.did } : {}), ...(e.left === true ? { left: true as const } : {}), ...(str(e.member) && e.member ? { member: e.member } : {}), ...(e.whole === true ? { whole: true as const } : {}), ...(e.unchecked === true ? { unchecked: true as const } : {}),
      fields: (Array.isArray(e.fields) ? e.fields as Record<string, unknown>[] : []).filter((f) => str(f?.what)).map((f) => ({ what: f.what as string, ...(str(f.yours) ? { yours: f.yours } : {}), ...(str(f.prism3) ? { prism3: f.prism3 } : {}),
        ...(hexOf(f.yoursColor) ? { yoursColor: hexOf(f.yoursColor) } : {}), ...(hexOf(f.prism3Color) ? { prism3Color: hexOf(f.prism3Color) } : {}) })) };
  });
  return list.length ? { list } : {};
};
/** #6823: a sentence and at least one set, or none. */
const endsOf = (x: unknown): { overwriteEnds?: CheckedSetView['overwriteEnds'] } => {
  const e = x as { line?: unknown; needs?: unknown; accept?: unknown; stuck?: unknown } | null | undefined;
  return e && str(e.line) && Array.isArray(e.needs) && e.needs.length && e.needs.every(str) ? { overwriteEnds: { line: e.line, needs: e.needs as string[], ...(e.accept === true ? { accept: true as const } : {}), ...(typeof e.stuck === 'number' && e.stuck > 0 ? { stuck: e.stuck } : {}) } } : {};
};
/** #3711 (Q-UF2 A): a set's changes for files that use the library: a count above 0 and every line a string, or none. */
const changesOf = (x: unknown): { changes?: CheckedSetView['changes'] } => {
  const c = x as Record<string, unknown> | null;
  const k = c && typeof c === 'object' ? count(c.count) : null;
  return k && Array.isArray(c!.lines) && c!.lines.length && c!.lines.every(str) ? { changes: { count: k, lines: [...c!.lines as string[]], ...kindsOf(c!.kinds, k), ...(Array.isArray(c!.breaking) && c!.breaking.every(str) ? { breaking: [...c!.breaking as string[]] } : {}) } } : {};
};
/** #4481: the changes' counts by kind, kept only when each is a count and they add up to the set's count, so the summary
 *  never states a split the host didn't send. Absent otherwise, and the summary then gives the total alone. */
const kindsOf = (x: unknown, total: number): { kinds?: ChangeKinds } => {
  const c = x as Record<string, unknown> | null;
  if (!c || typeof c !== 'object') return {};
  const [breaks, retired, leaves] = [count(c.breaks), count(c.retired), count(c.leaves)];
  return breaks !== null && retired !== null && leaves !== null && breaks + retired + leaves === total ? { kinds: { breaks, retired, leaves } } : {};
};
/** #5563: what a value can be matched to, or null when it is not all there: the page then lists the values and offers no role. */
const targetsOf = (v: unknown): MatchTargets | null => {
  const t = v as Partial<MatchTargets> | null | undefined;
  return t && typeof t.root === 'string' && [t.variables, t.collections, t.textStyles, t.effectStyles].every(Array.isArray) ? t as MatchTargets : null;
};
/** #5563: what a scan could read now, checked whole: a scope with a part missing or of the wrong type is `null`. A frame
 *  that is not one is dropped from the list. */
const scopeFacts = (v: unknown): ScanScope | null => {
  const o = (v ?? {}) as Record<string, unknown>;
  const s = (o.selection ?? {}) as Record<string, unknown>;
  const pages = count(o.pages), frameCount = count(o.frameCount), selected = count(s.count);
  if (pages === null || frameCount === null || selected === null || !str(o.page) || !Array.isArray(o.frames) || !Array.isArray(s.ids)) return null;
  const frames = (o.frames as unknown[]).flatMap((x) => {
    const f = (x ?? {}) as Record<string, unknown>;
    return str(f.id) && str(f.name) && typeof f.width === 'number' && typeof f.height === 'number' ? [{ id: f.id, name: f.name, width: f.width, height: f.height }] : [];
  });
  return { pages, page: o.page, frames, frameCount, selection: { count: selected, frames: s.frames === true, first: str(s.first) ? s.first : null, ids: (s.ids as unknown[]).filter(str) } };
};
const KINDS: readonly StyleGuideKind[] = ['color', 'dimension', 'font', 'text', 'effect', 'gradient', 'grid', 'animation'];
/** Tables offered for removal: an entry that is not an id and a name is dropped; a malformed list offers nothing. */
const offered = (v: unknown): { id: string; name: string; unrecorded?: true }[] => (Array.isArray(v) ? (v as unknown[]).flatMap((x) => {
  const t = (x ?? {}) as Record<string, unknown>;
  return str(t.id) && str(t.name) && t.id ? [{ id: t.id, name: t.name, ...(t.unrecorded === true ? { unrecorded: true as const } : {}) }] : [];
}) : []);
/** The style guide's catalog (S11.2), checked entry by entry: an entry with a field of the wrong type is dropped, and
 *  an item whose table index points at no table reads as one no phase draws (-1), so the page never offers a table
 *  the host did not name. `null` when the shape is not a catalog at all. */
const catalogOf = (c: unknown): StyleGuideCatalog | null => {
  if (!c || typeof c !== 'object') return null;
  const o = c as Record<string, unknown>;
  if (!Array.isArray(o.collections) || !Array.isArray(o.tables)) return null;
  const tables: StyleGuideCatalogTable[] = (o.tables as unknown[]).flatMap((t) => {
    const x = (t ?? {}) as Record<string, unknown>;
    return str(x.key) && str(x.title) && str(x.page) && KINDS.includes(x.kind as StyleGuideKind) && count(x.rows) !== null
      ? [{ key: x.key, title: x.title, kind: x.kind as StyleGuideKind, page: x.page, rows: count(x.rows)!,
        // #4762: how the file holds the table; any other value reads as not drawn, so Update file never offers on it.
        ...(x.drawn === 'current' || x.drawn === 'changed' ? { drawn: x.drawn } : {}), ...(str(x.group) && x.group ? { group: x.group } : {}) }] : [];
  });
  const collections: StyleGuideCatalogCollection[] = (o.collections as unknown[]).flatMap((col) => {
    const x = (col ?? {}) as Record<string, unknown>;
    if (!str(x.id) || !str(x.name) || !Array.isArray(x.items)) return [];
    const items = (x.items as unknown[]).flatMap((it) => {
      const y = (it ?? {}) as Record<string, unknown>;
      if (!str(y.name)) return [];
      const t = Number.isInteger(y.table) && (y.table as number) >= 0 && (y.table as number) < tables.length ? y.table as number : -1;
      return [{ name: y.name, table: t, value: str(y.value) ? y.value : '' }];
    });
    const modes = Array.isArray(x.modes) ? (x.modes as unknown[]).filter(str) : [];
    return [{ id: x.id, name: x.name, modes, ...(x.textStyles === true ? { textStyles: true as const } : {}),
      ...(x.effectStyles === true ? { effectStyles: true as const } : {}), ...(x.gradientStyles === true ? { gradientStyles: true as const } : {}),
      ...(x.gridStyles === true ? { gridStyles: true as const } : {}), ...(x.animationStyles === true ? { animationStyles: true as const } : {}), ...(x.modesSheet === true ? { modesSheet: true as const } : {}), ...(x.overviewSheet === true ? { overviewSheet: true as const } : {}), items }];
  });
  const notes = Array.isArray(o.notes) ? (o.notes as unknown[]).filter(str) : [];
  return { setUp: o.setUp === true, collections, tables, notes };
};

/** #4882: a Docs state, checked row by row: an item, a reason or an edited layer that isn't one is dropped. */
const DOCS_WHY: ReadonlySet<unknown> = new Set<DocsWhy>(['values', 'tokens', 'names', 'look', 'options', 'words', 'type', 'moved', 'component', 'version', 'name', 'theme', 'retry']);
const docsStateOf = (v: unknown): DocsState | null => {
  const o = (v ?? null) as Record<string, unknown> | null;
  if (!o || typeof o !== 'object') return null;
  const ids = (x: unknown): string[] => (Array.isArray(x) ? x.filter(str) : []);
  const rows = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x.filter((y): y is Record<string, unknown> => !!y && typeof y === 'object') : []);
  const rowOf = (x: unknown): DocsRow | null => {
    const r = (x ?? null) as Record<string, unknown> | null;
    if (!r || typeof r !== 'object' || !Array.isArray(r.drawn) || !Array.isArray(r.toDraw) || !Array.isArray(r.stale)) return null;
    return {
      ...(r.choice === 'none' || r.choice === 'all' || r.choice === 'chosen' ? { choice: r.choice } : {}), drawn: ids(r.drawn), toDraw: ids(r.toDraw),
      stale: rows(r.stale).flatMap((y) => (str(y.id) ? [{ id: y.id, why: (Array.isArray(y.why) ? y.why : []).filter((w): w is DocsWhy => DOCS_WHY.has(w)) }] : [])),
      ...(r.unknown ? { unknown: ids(r.unknown) } : {}), ...(r.off ? { off: ids(r.off) } : {}), ...(r.waits ? { waits: ids(r.waits) } : {}),
      ...(r.behind ? { behind: ids(r.behind) } : {}), ...(typeof r.of === 'number' && r.of > 0 ? { of: r.of } : {}),   // #7131
      ...(r.failed ? { failed: rows(r.failed).flatMap((y) => (str(y.reason) ? [{ ...(str(y.id) ? { id: y.id } : {}), reason: y.reason }] : [])) } : {}),
      ...(Array.isArray(r.edited) ? { edited: rows(r.edited).flatMap((y) => (str(y.layer) && str(y.id) ? [{ layer: y.layer, name: str(y.name) ? y.name : '', id: y.id, ...(y.aside === true ? { aside: true as const } : {}), ...(y.unsure === true ? { unsure: true as const } : {}),
        ...(y.written === true ? { written: true as const } : {}), ...(y.elsewhere === true ? { elsewhere: true as const } : {}) }] : [])) } : {}),
      ...(r.stays === true ? { stays: true as const } : {}),
    };
  };
  const guides = rowOf(o.guides), usage = rowOf(o.usage), specs = rowOf(o.specs), cover = rowOf(o.cover);
  return guides && usage && specs && cover ? { guides, usage, specs, cover } : null;
};

const declinedOf = (m: { readonly declined?: unknown }): { declined?: true } => (m.declined === true ? { declined: true } : {});
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const addedOf = (v: unknown): { added?: { variables: number; styles: number } } => {
  const { variables, styles } = (v ?? {}) as { variables?: unknown; styles?: unknown };
  return isCount(variables) && isCount(styles) ? { added: { variables, styles } } : {};
};
/** One entry per `MainToUi` kind, keyed by the union itself, so a kind added in `messages.ts` is a compile
 *  error here until it is either handled or declared `null`. `null` means the kind is not this adapter's:
 *  it is dropped here, as any unknown `type` is. Every entry is a function or `null`, never a call, so the
 *  table has no side effects and the web bundle, which never calls `toHostMessage`, drops it whole. */
const INBOUND: { readonly [K in MainToUi['type']]: Validator<K> | null } = {
  'apply-result': (m) => {
    const collisions = m.ok ? null : collisionsOf(m.collisions);
    return { ...verdict('apply-result', m, '✓ applied', '✗ apply failed'), lines: linesOf(m.lines), collisions, chosen: collisions ? chosenOf(m.chosen) : null,
      brandMoved: !m.ok && m.brandMoved && typeof m.brandMoved === 'object' ? { loadable: (m.brandMoved as { loadable?: unknown }).loadable === true, ...((m.brandMoved as { variables?: unknown }).variables === true ? { variables: true as const } : {}), ...((m.brandMoved as { edits?: unknown }).edits === true ? { edits: true as const } : {}) } : null, ...(m.modes === 'written' || m.modes === 'part' ? { modes: m.modes } : {}), ...addedOf(m.added), ...declinedOf(m), ...(typeof m.kept === 'string' ? { kept: m.kept } : {}) };
  },
  // The default says "built" without a count, because an older host that sends no headline sends no
  // counts to put in one either.
  // `completed` (S8.2, C1): required of the host (`messages.ts`), and never inferred from `ok`. Only a literal `true`
  // reads as a build that ran to the end. A malformed value is not dropped (a dropped terminal result leaves the
  // panel on "Building…", #870); it reads as a build that did not finish, the claim that needs no evidence.
  'component-result': (m) => ({ ...verdict('component-result', m, '✓ built', '✗ build failed'), completed: m.completed === true, lines: linesOf(m.lines), causes: causesOf(m.causes), ...(linesOf(m.alsoBuilt) ? { alsoBuilt: linesOf(m.alsoBuilt)! } : {}), ...declinedOf(m) }),
  'component-update-result': (m) => ({ ...verdict('component-update-result', m, '✓ checked', '✗ check failed'), lines: linesOf(m.lines),   // #2265
    publish: typeof m.publish === 'string' && m.publish ? m.publish : null, causes: causesOf(m.causes), completed: m.completed === true, ...(str(m.sheet) && m.sheet ? { sheet: m.sheet } : {}), ...(m.look === true ? { look: true as const } : {}),
    ...(typeof m.sets === 'number' && Number.isInteger(m.sets) && m.sets >= 0 ? { sets: m.sets } : {}), ...(typeof m.usage === 'number' && Number.isInteger(m.usage) && m.usage >= 0 ? { usage: m.usage } : {}), ...(Array.isArray(m.missed) && m.missed.length ? { missed: m.missed.filter((x): x is 'usage' | 'cover' => x === 'usage' || x === 'cover') } : {}), ...(typeof m.canvas === 'number' && Number.isInteger(m.canvas) && m.canvas > 0 ? { canvas: m.canvas } : {}), ...(Array.isArray(m.results) ? { results: resultsOf(m.results) } : {}), ...declinedOf(m) }),   // #2858, #3326, #3711, #4067
  'version-saved': (m) => (typeof m.title === 'string' && m.title ? { kind: 'version-saved', title: m.title } : null),   // #6419
  'file-first-seen': () => ({ kind: 'file-first-seen' }),
  'file-brand': (m) => ({ kind: 'file-brand', moved: m.moved === true, loadable: m.loadable === true }),   // #6739
  'file-setup-result': (m) => ({ ...verdict('file-setup-result', m, '✓ file set up', '✗ setup failed'), ...(m.completed === true ? { completed: true as const } : {}), ...(isCount(m.pages) ? { pages: m.pages } : {}) }),   // #1558
  // #3394: the plugin always sends a headline; one that arrives without falls back to the summary's first words.
  'override-result': (m) => {
    const summary = String(m.summary ?? '');
    return { kind: 'override-result', ok: !!m.ok, preview: !!m.preview, applied: !!m.applied, headline: typeof m.headline === 'string' && m.headline ? m.headline : summary, summary, lines: linesOf(m.lines), ...declinedOf(m) };
  },
  // #5329: as `override-result`, without a preview: a node write has none.
  'layer-edits-result': (m) => {
    const summary = String(m.summary ?? '');
    return { kind: 'layer-edits-result', ok: !!m.ok, headline: typeof m.headline === 'string' && m.headline ? m.headline : summary, summary, lines: linesOf(m.lines) };
  },
  'style-guide-result': (m) => {   // #259
    // S11.2: a cancelled run says how far it got; a malformed `stopped` is left off rather than guessed.
    const st = m.stopped && typeof m.stopped === 'object' ? tableReading(m.stopped as { done?: unknown; total?: unknown }) : null;
    // Q412 A: an offer entry that is not an id and a name is dropped; a malformed list offers nothing.
    const retired = offered(m.retired);
    return { ...verdict('style-guide-result', m, '✓ style guide written', '✗ style guide failed'), ...(st ? { stopped: st } : {}), ...(typeof m.short === 'string' ? { short: m.short } : {}), ...(typeof m.kept === 'string' ? { kept: m.kept } : {}), lines: linesOf(m.lines), retired };
  },
  'style-guide-cleanup-result': (m) => ({   // Q412 A
    kind: 'style-guide-cleanup-result', ok: !!m.ok, summary: String(m.summary ?? ''),
    removed: Array.isArray(m.removed) ? (m.removed as unknown[]).filter((x): x is string => typeof x === 'string') : [],
  }),
  // #2075 S2: Start's scan. A reading with a count that is not a whole number is dropped; a report that is not an object
  // is dropped (the screen keeps "Reading …" rather than reviewing nothing), and its format is checked where it is read.
  'scan-progress': (m) => {
    const n = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
    return (m.from === 'selection' || m.from === 'current-page' || m.from === 'whole-file') && n(m.frames) && n(m.layers)
      ? { kind: 'scan-progress', from: m.from, frames: m.frames, layers: m.layers, ...(n(m.page) && n(m.pages) ? { page: m.page, pages: m.pages } : {}) } : null;
  },
  'scan-result': (m) => (m.report && typeof m.report === 'object' && !Array.isArray(m.report) ? { kind: 'scan-result', report: m.report, fileName: typeof m.fileName === 'string' ? m.fileName : null, partial: m.partial === true } : null),
  // #5563: a scope whose parts are not all there is dropped, and the control keeps what it knew.
  'scan-scope': (m) => { const scope = scopeFacts(m.scope); return scope ? { kind: 'scan-scope', scope } : null; },
  // #5563: Remap's scan. A result whose lists are not all lists is dropped, as a malformed report is.
  // A release has no Remap to read it for: the condition is written out at each, which is how esbuild drops them there.
  'layer-scan-progress': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => {
    const [pages, page, layers] = [count(m.pages), count(m.page), count(m.layers)];
    return pages !== null && page !== null && layers !== null ? { kind: 'layer-scan-progress', pages, page, layers } : null;
  } : null,
  'layer-scan-result': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => {
    const s = m.scan as Partial<LayerScan> | null | undefined;
    return s && [s.values, s.layers, s.places, s.unreadable, s.unreadPages, m.own].every(Array.isArray) && s.coverage && s.scope
      ? { kind: 'layer-scan-result', scan: s as LayerScan, own: (m.own as unknown[]).filter(str), targets: targetsOf(m.targets) } : null;
  } : null,
  'layer-scan-error': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => ({ kind: 'layer-scan-error', message: str(m.message) && m.message ? m.message : '' }) : null,
  'layer-scan-changed': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? () => ({ kind: 'layer-scan-changed' }) : null,
  'remap-left': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => (str(m.session) && Array.isArray(m.sets) ? { kind: 'remap-left', file: str(m.file) ? m.file : '', session: m.session, sets: m.sets as unknown[] } : null) : null,
  'remap-progress': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => {
    const [done, total] = [count(m.done), count(m.total)];
    return done !== null && total !== null ? { kind: 'remap-progress', done, total, version: str(m.version) ? m.version : '' } : null;
  } : null,
  'remap-saved': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => {
    const s = m.saved as Partial<RemapSaved> | null | undefined;
    return s && Array.isArray(s.matches) && Array.isArray(s.runs) && count(s.count) !== null ? { kind: 'remap-saved', saved: s as RemapSaved } : null;
  } : null,
  // A result with a count missing is shown as one that said nothing, never as zeros.
  'remap-result': typeof PRISM3_DEV !== 'boolean' || PRISM3_DEV ? (m) => {
    const r = m.result as Partial<RemapShown> | null | undefined;
    const whole = r && [r.changed, r.left, r.unchanged, r.partly, r.notReached, r.kept].every((x) => count(x) !== null) && Array.isArray(r.misses);
    return { ...verdict('remap-result', m, '✓ remapped', '✗ nothing was remapped'), causes: causesOf(m.causes), result: whole ? r as RemapShown : null };
  } : null,
  // #4882: what each Docs output is in this file. An answer with a row that isn't one reads as no state, with no error.
  'docs-state': (m) => {
    const seq = count(m.seq);
    return seq === null ? null : { kind: 'docs-state', seq, state: docsStateOf(m.state), busy: m.busy === true, error: str(m.error) && m.error ? m.error : null };
  },
  'scan-error': (m) => ({ kind: 'scan-error', message: str(m.message) && m.message ? m.message : '' }),
  // S11.2. A catalog that is not one is dropped: the page keeps asking rather than drawing a tree from nothing.
  'style-guide-catalog': (m) => {
    const base = catalogOf(m.catalog);
    const { removable: free, edited } = (m.catalog ?? {}) as { removable?: unknown; edited?: unknown };
    const catalog = base && Array.isArray(free) ? { ...base, removable: offered(free), edited: offered(edited) } : base;   // #5411
    return catalog ? { kind: 'style-guide-catalog', catalog, error: str(m.error) && m.error ? m.error : null } : null;
  },
  'style-guide-tables': (m) => {
    if (!Array.isArray(m.tables)) return null;
    const tables = (m.tables as unknown[]).flatMap((t) => {
      const x = (t ?? {}) as Record<string, unknown>;
      return str(x.key) && str(x.title) && str(x.page) ? [{ key: x.key, title: x.title, page: x.page }] : [];
    });
    // Every entry or none: a list with a hole would shift every later `style-guide-table` index onto the wrong row.
    return tables.length === m.tables.length ? { kind: 'style-guide-tables', tables } : null;
  },
  'style-guide-table': (m) => {
    const index = count(m.index);
    const status = m.status === 'drawing' || m.status === 'done' || m.status === 'failed' ? m.status : null;
    return index !== null && status ? { kind: 'style-guide-table', index, status, reason: str(m.reason) && m.reason ? m.reason : null } : null;
  },
  'component-progress': (m) => {
    // Validated, not coerced, and DROPPED if the numbers are unusable — unlike the result kinds
    // above, which fall back to a default headline. A result is a fact the designer is waiting for,
    // so a degraded one is still worth showing; a progress reading is one of dozens and the next one
    // is milliseconds away, so a "0 of 0" is strictly worse than the previous reading staying put.
    const r = progressReading(m);
    // #4476: `throttled` is true only when the host says so; anything else reads as not throttled.
    return r ? { kind: 'component-progress', ...r, chunkMs: count(m.chunkMs) ?? 0, throttled: m.throttled === true } : null;
  },
  // #3170. Validated and dropped when unusable, for the `component-progress` reason above: a reading that says nothing
  // usable leaves the strip on the last one.
  'run-progress': (m) => {
    const run = m.run === 'read' || m.run === 'update' || m.run === 'apply-theme' || m.run === 'capture' || m.run === 'adopt' || m.run === 'specs' ? m.run : null;
    const phase = m.phase === 'check' || m.phase === 'work' || m.phase === 'finish' || m.phase === 'draw' ? m.phase : null;
    const done = count(m.done);
    const total = count(m.total);
    if (!run || !phase || done === null || total === null || done > total) return null;
    return { kind: 'run-progress', run, phase, item: isId(m.item) ? m.item : null, done, total, throttled: m.throttled === true };
  },
  'style-guide-progress': (m) => {
    // #1778. Validated and dropped when unusable, for the `component-progress` reason above.
    const r = tableReading(m);
    return r ? { kind: 'style-guide-progress', ...r, throttled: m.throttled === true } : null;
  },
  'prune-result': (m) => {
    // #1521. `count` and `applied` are validated at the boundary like the other numeric/flag fields
    // above — a preview with a bad count is dropped rather than opening a confirm dialog on nonsense.
    const count = typeof m.count === 'number' && Number.isFinite(m.count) && m.count >= 0 ? Math.floor(m.count) : null;
    if (count === null) return null;
    // `pillOnly` (the agent link): a preview the panel did not ask for — shown, never opened as a dialog.
    return { kind: 'prune-result', ok: !!m.ok, applied: !!m.applied, count, summary: String(m.summary ?? ''), ...(m.pillOnly === true ? { pillOnly: true } : {}),
      ...(typeof m.previewHash === 'string' && m.previewHash ? { previewHash: m.previewHash } : {}), ...withGroups(m.groups) };
  },
  // `present` defaults FALSE when a host omits it (an older plugin build against a newer UI):
  // absent → #721's state 3, "not a Prism3 file". That is the safe default because state 3
  // claims nothing about a stored input, whereas defaulting true would assert the file is ours
  // and then report its knobs as unrecoverable — inventing a limitation from a missing field.
  // `failed` (S11) defaults 0 when omitted or malformed: the drawer then says the contract failed without a count.
  'seed-info': (m) => ({ kind: 'seed-info', ok: !!m.ok, summary: String(m.summary ?? ''), present: !!m.present, failed: Number.isInteger(m.failed) && (m.failed as number) > 0 ? m.failed as number : 0 }),
  'restore-input': (m) => (m.input ? { kind: 'restore-input', input: m.input, ...sentOf(m.sent) } : null),
  'restore-input-empty': () => ({ kind: 'restore-input-empty' }),
  'restore-input-reading': () => ({ kind: 'restore-input-reading' }),
  // #2879. Validated at the boundary like every count here. A library message with nothing confirmed reads as
  // `restore-input-empty`, never as nothing: it follows `restore-input-reading`, so dropping it would leave "Reading this
  // file" up with no answer to come. The start window with its X is the agreed fallback (Q485 C).
  'restore-input-library': (m) => {
    const l = (m.library ?? null) as Record<string, unknown> | null;
    if (!l || typeof l !== 'object') return { kind: 'restore-input-empty' };
    const count = (v: unknown): number => (typeof v === 'number' && Number.isInteger(v) && v >= 0 ? v : 0);
    const instances = count(l.instances), bindings = count(l.bindings), styles = count(l.styles);
    if (instances + bindings + styles === 0) return { kind: 'restore-input-empty' };
    const versions = Array.isArray(l.versions) ? l.versions.filter((v): v is string => typeof v === 'string' && /^\d+\.\d+\.\d+$/.test(v)) : [];
    const name = typeof l.name === 'string' && l.name.trim() ? l.name.trim() : null;
    return { kind: 'restore-input-library', library: { name, versions, instances, bindings, styles } };
  },
  'restore-input-error': (m) => ({ kind: 'restore-input-error', message: String(m.message ?? 'saved brand data could not be restored') }),
  'font-list': (m) => {
    if (!Array.isArray(m.families)) return null;
    // Filter to strings at the boundary: this arrives over postMessage, so the shape is asserted
    // rather than guaranteed, and a non-string would reach `textContent` downstream.
    //
    // `styles` is index-parallel to `families`, so the two must be filtered TOGETHER — filtering
    // names first and mapping counts afterwards would shift every count by the number of dropped
    // names and mis-report every family after the first bad one. Zip, then drop pairs.
    const rawStyles = Array.isArray(m.styles) ? (m.styles as unknown[]) : null;
    // #3138: the style names, index-parallel too, so zipped with the rest. A family with no usable list gets [].
    const rawNames = Array.isArray(m.styleNames) ? (m.styleNames as unknown[]) : null;
    const families: string[] = [];
    const styles: number[] = [];
    const styleNames: string[][] = [];
    (m.families as unknown[]).forEach((f, i) => {
      if (typeof f !== 'string') return;
      families.push(f);
      const names = rawNames?.[i];
      styleNames.push(Array.isArray(names) ? names.filter((x): x is string => typeof x === 'string') : []);
      // A missing/!finite count reads as 0 = "unknown", which the UI renders as a bare tick rather
      // than inventing a number. Older hosts send no `styles` at all, which lands here too.
      const n = rawStyles ? rawStyles[i] : undefined;
      styles.push(typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
    });
    return rawNames ? { kind: 'font-list', families, styles, styleNames } : { kind: 'font-list', families, styles };
  },
  // The agent link's messages. The panel's own listeners read them (`agent-link-ui.ts`, and the bridge
  // relay in `agent-bridge-relay.ts`); the shared UI body reads only what the Activity drawer shows (S11):
  // a command's start, its build progress, and its end. The result envelope and the log lines stay the
  // relay's.
  // #6310: Start's agent card reads the switch, the check number and the last request; the rest is the link control's.
  'agent-link-state': (m) => {
    const s = m.state as Record<string, unknown> | null | undefined;
    if (!s || typeof s !== 'object' || typeof s.on !== 'boolean') return null;
    const h = s.heard as Record<string, unknown> | null | undefined;
    const heard = h && typeof h.at === 'string' && typeof h.cmd === 'string' && (typeof h.read === 'boolean' || h.read === 'bridge') ? { at: h.at, cmd: h.cmd, read: h.read } : null;
    const read = heard?.read as boolean | 'bridge' | undefined;
    // Another window holds the mailbox (#4539) and no bridge reaches this one: nothing an agent sends arrives here.
    const standby = s.standby === true && (s.transports as { bridge?: unknown } | undefined)?.bridge !== true;
    return { kind: 'agent-link-state', state: { on: s.on, standby, since: typeof s.since === 'string' ? s.since : null, check: typeof s.check === 'string' ? s.check : '', heard: heard ? { ...heard, read: read! } : null } };
  },
  // The desktop bridge's pairing token (#3204): read by the bridge relay alone, never by the shared UI.
  'agent-bridge-token': null,
  // The link strip's state (#2949): read by the agent-link control (`agent-link-ui.ts`), not here.
  'ui-minimized': null,
  // The chrome theme's kept choice: read by the plugin's UI entry (`apps/plugin/src/ui/entry.ts`), not here.
  'theme-pref': null,
  // #5484: the previews kept on their full list: read by the plugin's UI entry (`state/preview-side.ts`), not here.
  'preview-lists': null,
  // #4864: the add notice's View updates: read by the plugin's UI entry, which opens Update file (`shell/update-file.ts`).
  'open-update-file': null,
  // #5176: the file's kept History: read by the plugin's UI entry, which hands it to History (`shell/activity.ts`), not here.
  'history-kept': null,
  // #4365 PR 3: the panel's own planner answers it (`apps/plugin/src/ui/component-sheet.ts`).
  'sheet-facts': null,
  // #2909. A record with a switch that is not a boolean reads that switch as on, the main thread's own default.
  'doc-settings': (m) => {
    const x = (m.settings ?? {}) as Record<string, unknown>;
    const sg = x.styleGuide && typeof x.styleGuide === 'object' && !Array.isArray(x.styleGuide) ? x.styleGuide as Record<string, unknown> : null;
    const specs = outputChoiceOf(x.specs), usage = outputChoiceOf(x.usage);
    return { kind: 'doc-settings', ...(specs ? { specs } : {}), ...(usage ? { usage } : {}), ...(x.sheetLeaveOut === true ? { sheetLeaveOut: true } : {}), panels: x.panels === true, cover: typeof x.cover === 'boolean' ? x.cover : null, styleGuide: sg, error: str(m.error) && m.error ? m.error : null };
  },
  // #4469. A text that is not a string reads as no manifest.
  'component-manifest': (m) => ({ kind: 'component-manifest', text: str(m.text) && m.text ? m.text : null, error: str(m.error) && m.error ? m.error : null }),
  // #4881. An answer with no list is dropped (the panel keeps what it knew); ids that are not strings are dropped.
  'docs-leads': (m) => (Array.isArray(m.leads) ? { kind: 'docs-leads', leads: (m.leads as unknown[]).filter(str) } : null),
  // #678: null is its own answer, that the host can't tell.
  'theme-edits': (m) => (m.list === null ? { kind: 'theme-edits', edits: null } : Array.isArray(m.list) ? { kind: 'theme-edits', edits: { list: listOf(m.list).list ?? [], print: typeof m.print === 'string' ? m.print : '', ...(m.unsure === true ? { unsure: true as const } : {}), styles: isCount(m.styles) ? m.styles : 0, contrast: typeof m.contrast === 'string' ? m.contrast : '' } } : null),
  // #4882: the layers asked for that the file no longer holds.
  'layers-gone': (m) => (Array.isArray(m.ids) ? { kind: 'layers-gone', ids: (m.ids as unknown[]).filter(str) } : null),
  'layers-shown': (m) => (Array.isArray(m.ids) ? { kind: 'layers-shown', ids: (m.ids as unknown[]).filter(str) } : null),   // #7131
  // #4882 (PR 11), #7131. A component with no name or no id reads as nothing selected.
  'sheet-pick': (m) => {
    const x = (m.pick ?? {}) as Record<string, unknown>, p = x.picked as Record<string, unknown> | null | undefined, none = x.none;
    if (!p || !str(p.name) || !p.name || !str(p.id) || !p.id) return { kind: 'sheet-pick', pick: { picked: null, none: none === 'several' || none === 'detached' || none === 'other' ? none : 'nothing' } };
    return { kind: 'sheet-pick', pick: { picked: { layer: str(p.layer) ? p.layer : p.id, id: p.id, name: p.name, ours: p.ours === true, library: p.library === true, drawn: p.drawn === true, ...(p.copy === true ? { copy: true as const } : {}), ...(p.turned === true ? { turned: true as const } : {}), ...(p.edited === true ? { edited: true as const } : {}),
      ...(str(p.lead) && p.lead ? { lead: p.lead } : {}), ...(str(p.page) ? { page: p.page } : {}), ...(typeof p.twins === 'number' && p.twins > 1 ? { twins: p.twins } : {}) } } };
  },
  // #4808. Anything but an object reads as no brand; the panel validates an object before it loads it.
  'saved-input': (m) => ({ kind: 'saved-input', input: m.input && typeof m.input === 'object' ? m.input : null, error: str(m.error) && m.error ? m.error : null, ...sentOf(m.sent) }),
  // Q5976.4.5. The panel checks each set before it offers it (`state/kept-work.ts`).
  'kept-edits': (m) => ({ kind: 'kept-edits', file: str(m.file) ? m.file : '', session: str(m.session) ? m.session : '', ok: m.ok === true, sets: Array.isArray(m.sets) ? m.sets : [] }),
  'edits-kept': (m) => ({ kind: 'edits-kept', kept: m.kept === 'all' || m.kept === 'no-review' ? m.kept : 'none' }),
  // #2909. Ids that are not strings are dropped; a malformed `setUp` reads as not set up, the claim that asks for more.
  'file-sets': (m) => ({ kind: 'file-sets', ...(typeof m.seq === 'number' ? { seq: m.seq } : {}), ...(m.newer === true ? { newer: true } : {}), present: Array.isArray(m.present) ? (m.present as unknown[]).filter(str) : [], setUp: m.setUp === true,
    error: str(m.error) && m.error ? m.error : null, due: dueOf(m.due), queued: idsOf(m.queued), ...(m.noArabicType === true ? { noArabicType: true as const } : {}), ...(Array.isArray(m.rtlSets) ? { rtlSets: idsOf(m.rtlSets) } : {}), ...(Array.isArray(m.setupIncomplete) ? { setupIncomplete: idsOf(m.setupIncomplete) } : {}), ...(typeof m.retired === 'number' && m.retired > 0 ? { retired: Math.floor(m.retired) } : {}), ...(m.partial === true ? { partial: true } : {}), ...(m.atOpen === true ? { atOpen: true } : {}),
    ...(Array.isArray(m.unpaneled) ? { unpaneled: idsOf(m.unpaneled), panelLeads: typeof m.panelLeads === 'number' && m.panelLeads >= 0 ? Math.floor(m.panelLeads) : idsOf(m.unpaneled).length } : {}), ...(typeof m.addablePanels === 'number' && m.addablePanels >= 0 ? { addablePanels: Math.floor(m.addablePanels) } : {}), ...(Array.isArray(m.specs) && m.specs.length ? { specs: idsOf(m.specs) } : {}), ...(m.cover === 'missing' || m.cover === 'stale' ? { cover: m.cover } : {}) }),
  // #3081 Q810 A. An answer with no number to match is dropped; a malformed `theme` reads as nothing to apply.
  'file-due': (m) => (typeof m.seq === 'number' ? { kind: 'file-due', seq: m.seq, present: Array.isArray(m.present) ? (m.present as unknown[]).filter(str) : [],
    theme: m.theme === true, themeDetail: themeDetailOf(m.themeDetail), ...(Array.isArray(m.brands) ? { brands: idsOf(m.brands) } : {}), ...(Array.isArray(m.themeFonts) && m.themeFonts.length ? { themeFonts: idsOf(m.themeFonts) } : {}), error: str(m.error) && m.error ? m.error : null, due: dueOf(m.due), queued: idsOf(m.queued),
    ...(Array.isArray(m.unpaneled) ? { unpaneled: idsOf(m.unpaneled), panelLeads: typeof m.panelLeads === 'number' && m.panelLeads >= 0 ? Math.floor(m.panelLeads) : idsOf(m.unpaneled).length } : {}), ...(typeof m.addablePanels === 'number' && m.addablePanels >= 0 ? { addablePanels: Math.floor(m.addablePanels) } : {}), ...(Array.isArray(m.specs) && m.specs.length ? { specs: idsOf(m.specs) } : {}), ...(m.cover === 'missing' || m.cover === 'stale' ? { cover: m.cover } : {}) } : null),
  'panels-clean-result': (m) => {
    const n = (x: unknown): number => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? Math.floor(x) : 0);
    const sets = panelSetsOf(m.sets);
    return { kind: 'panels-clean-result', ...(m.of === 'specs' || m.of === 'earlier' || m.of === 'cover' ? { of: m.of as 'specs' | 'earlier' | 'cover' } : {}), applied: m.applied === true, drawn: n(m.drawn), removable: n(m.removable), removed: n(m.removed), kept: n(m.kept), error: str(m.error) && m.error ? m.error : null, ...(n(m.failed) ? { failed: n(m.failed) } : {}), ...(m.uncounted === true ? { uncounted: true as const } : {}),
      ...(sets ? { sets } : {}) };
  },
  // #3129 Q833 A. An answer with no queue list is dropped: the panel's own `add-queue` request shares the type and carries
  // none. Ids that are not strings are dropped.
  // #2956. An answer with no set is dropped; one that is not ok carries its reason, or a fixed one.
  'updates-off': (m) => (isId(m.def) ? { kind: 'updates-off', def: m.def, off: m.off === true, error: m.ok === true ? null : str(m.error) && m.error ? m.error : 'not written' } : null),
  // #3119. An answer with no set is dropped; anything but `true` reads as not in the file, so nothing unshowable is offered.
  'set-in-file': (m) => (isId(m.def) ? { kind: 'set-in-file', def: m.def, inFile: m.inFile === true } : null),
  'add-queue': (m) => (Array.isArray(m.queued) ? { kind: 'add-queue', queued: idsOf(m.queued), error: str(m.error) && m.error ? m.error : null } : null),
  // #2909 Q2909.8 A. A reading with a field of the wrong type is dropped: a guessed count would be a status nobody read.
  'hand-edits': (m) => {
    if ('done' in m && m.done === true) return { kind: 'hand-edits-done' };
    const x = m as Record<string, unknown>;
    const members = count(x.members), edited = count(x.edited);
    return isId(x.def) && members !== null && edited !== null ? { kind: 'hand-edits', def: x.def, members, edited, edits: str(x.edits) ? x.edits : `${edited}` } : null;
  },
  'update-check': (m) => ({ kind: 'update-check', ...seqOf(m.seq), previewHash: str(m.previewHash) ? m.previewHash : '', missing: Array.isArray(m.missing) ? (m.missing as unknown[]).filter(str) : [],
    sets: Array.isArray(m.sets) ? (m.sets as unknown[]).flatMap(checkedSet) : [], error: str(m.error) && m.error ? m.error : null,
    // #5011: only when the check refused a set, so a check that refused none reads as it did before.
    ...((refused) => (refused.length ? { refused } : {}))(Array.isArray(m.refused) ? (m.refused as unknown[]).flatMap((x) => { const r = x as { def?: unknown; reason?: unknown } | null; return r && isId(r.def) && str(r.reason) && r.reason ? [{ def: r.def, reason: r.reason }] : []; }) : []), ...iconOfferOf(m.retire), ...sizesOfferOf(m.sizes), ...movesOf(m.moves) }),
  // #3302: a reading with a count of the wrong type is dropped; a set that does not read as one is left out of it.
  'update-check-progress': (m) => {
    const done = count(m.done), total = count(m.total);
    if (done === null || total === null || done > total) return null;
    return { kind: 'update-check-progress', ...seqOf(m.seq), done, total, next: isId(m.next) ? m.next : null, set: checkedSet(m.set)[0] ?? null };
  },
  'agent-result': null,
  'agent-progress': (m) => {
    const raw = m.progress && typeof m.progress === 'object' ? m.progress as Record<string, unknown> : null;
    // An agent's style guide reads phase `table` (#1778, owner decision Q19 b); a build reads its own phases.
    const t = raw && raw.phase === 'table' ? tableReading(raw) : null;
    // #5823: an update's sets and Apply Theme's stages count as a style guide's tables do.
    const run = raw && (raw.phase === 'update' || raw.phase === 'apply-theme') ? tableReading(raw) : null;
    const p = t ? { phase: 'table' as const, ...t } : run ? { phase: raw!.phase as 'update' | 'apply-theme', ...run } : raw ? progressReading(raw) : null;
    return p && isId(m.id) ? { kind: 'agent-progress', id: m.id, ...p, ...(run && isId(m.item) ? { item: m.item } : {}), ...(run && (m.last === true || m.last === 'usage') ? { last: m.last } : {}) } : null;
  },
  'agent-log': null,
  'agent-started': (m) => (isId(m.id) && typeof m.cmd === 'string'
    ? { kind: 'agent-started', id: m.id, cmd: m.cmd, ...(m.apply === true ? { confirmed: true as const } : {}), ...(isId(m.def) ? { def: m.def } : {}), ...(m.busy === true ? { writes: true as const } : {}) } : null),
  'agent-finished': (m) => (isId(m.id) ? { kind: 'agent-finished', id: m.id } : null),
  // #1957. Dropped unless every field is usable: a refusal with no operation has no row to land in.
  'refused': (m) => ((m.code === 'busy' || m.code === 'newer-file') && typeof m.cmd === 'string' && typeof m.agent === 'boolean' && typeof m.message === 'string' && m.message
    ? { kind: 'refused', code: m.code, cmd: m.cmd, agent: m.agent, message: m.message, ...(typeof m.held === 'string' && m.held ? { held: m.held } : {}) } : null),
};

/** Validate one inbound `MessageEvent.data` and return the UI's `HostMessage`, or `null` to drop it. Pure,
 *  so `test-write-adapter.ts` drives it with literals. The `type` is looked up as an OWN key of `INBOUND`,
 *  so an inherited name such as `toString` is dropped like any other unknown kind. */
export const toHostMessage = (data: unknown): HostMessage | null => {
  const m: unknown = data ? (data as { pluginMessage?: unknown }).pluginMessage : undefined;
  if (!m || typeof m !== 'object') return null;
  const type = (m as { type?: unknown }).type;
  if (typeof type !== 'string' || !Object.prototype.hasOwnProperty.call(INBOUND, type)) return null;
  // Each validator's parameter is its own member's keys, so the table is a union of functions; the lookup
  // has already matched `type` to the member, which the compiler cannot follow through a string index.
  const validate = INBOUND[type as MainToUi['type']] as ((m: object) => HostMessage | null) | null;
  return validate ? validate(m) : null;
};

/** Figma commit — the DOM-only bridge half (no `figma.*`; lives in the iframe). Posts to the
 *  main thread via `parent.postMessage` and listens for the main thread's replies. */
const figmaCommit = (): HostCommit => ({
  isFigma: true,
  postTheme(input, collisions, modesWere, replace, edits) {
    // `input` is `unknown` at this seam (see `postTheme`), so it is cast to the wire's `BrandInput` here. The choices
    // (#1909) ride only when there are some, so a plain Apply posts exactly what it did before.
    const msg: ApplyTheme = collisions && Object.keys(collisions).length ? { type: 'apply-theme', input: input as ApplyTheme['input'], collisions: { ...collisions } } : { type: 'apply-theme', input: input as ApplyTheme['input'] };
    if (replace) msg.replace = true;   // #6009: "Replace it"
    if (modesWere) msg.modesWere = modesWere;
    if (edits) msg.edits = { ...edits };
    post(msg);
  },
  postComponents(def) {
    // `def` omitted from the message when the caller omitted it, rather than sent as `undefined`: the
    // main thread distinguishes absent (means Button) from present, and `postMessage` structured-clones,
    // so an explicit `undefined` would arrive as a present key holding nothing.
    // A typed local, not a spread: a conditional spread escapes the excess-property check, so a renamed
    // `def` in `messages.ts` would compile and post a build with no def.
    const msg: Extract<UiToMain, { type: 'build-components' }> = def ? { type: 'build-components', def } : { type: 'build-components' };
    post(msg);
  },
  postFileSetup(holdCover) {
    post({ type: 'file-setup', ...(holdCover ? { holdCover: true } : {}) });
  },
  openDocs() {
    post({ type: 'open-docs' });
  },
  openIssue(url) {
    post({ type: 'open-issue', url });
  },
  postStyleGuide(options) {
    const msg: Extract<UiToMain, { type: 'style-guide' }> = options ? { type: 'style-guide', options } : { type: 'style-guide' };   // typed local, as above
    post(msg);
  },
  requestStyleGuideCatalog() {
    post({ type: 'style-guide-catalog-request' });
  },
  scanFile(scope) {
    post({ type: 'scan-file', scope });
  },
  scanLayers(scope, input) {
    post({ type: 'layer-scan', scope, input });
  },
  applyRemap(run) {
    post({ type: 'remap-apply', ...run });
  },
  readSaved() {
    post({ type: 'remap-saved-read' });
  },
  keepRemap(own, gone) {
    post({ type: 'remap-keep', own, gone });
  },
  stopRemap() {
    post({ type: 'remap-stop' });
  },
  selectLayers(ids) {
    post({ type: 'select-layers', ids: [...ids] });
  },
  stopScan() {
    post({ type: 'scan-stop' });
  },
  watchScope(on) {
    post({ type: 'scan-scope-watch', on });
  },
  selectFrame(id) {
    post({ type: 'select-frame', id });
  },
  cancelStyleGuide() {
    post({ type: 'style-guide-cancel' });
  },
  cleanUpStyleGuide(ids, untouched) {
    post({ type: 'style-guide-cleanup', ids: [...ids], untouched: [...untouched] });
  },
  postPrune(input, confirm, previewHash, hold) {
    // #5198 slice 4: a delete carries the rows Clean up held, and only when it held one, so a delete of everything is
    // the message it always was.
    const held = hold && Object.values(hold).some((x) => Array.isArray(x) && x.length > 0) ? { hold } : {};
    post(confirm ? { type: 'prune', input: input as ApplyTheme['input'], confirm: true, previewHash: previewHash ?? '', ...held } : { type: 'prune', input: input as ApplyTheme['input'], confirm: false });
  },
  requestFileSets(input, seq) {
    post({ type: 'file-sets-request', input: input as ApplyTheme['input'], seq });
  },
  requestDue(input, seq, unsaved, modesWere) {
    post({ type: 'due-request', input: input as ApplyTheme['input'], seq, unsaved, ...(modesWere ? { modesWere } : {}) });
  },
  requestDocsState(seq) {
    post({ type: 'docs-state-request', seq, edits: true });
  },
  requestHandEdits() {
    post({ type: 'hand-edits-request' });
  },
  postAddQueue(ids, on, add) {
    post({ type: 'add-queue', ids: [...ids], on, ...(add ? { add: true } : {}) });
  },
  postUpdatesOff(def, off) {
    post({ type: 'updates-off', def, off });
  },
  postShowSet(def) {
    post({ type: 'show-set', def });
  },
  noteActivity(op, ok, headline, lines, more) {
    post({ type: 'activity-note', op, ok, headline, lines: [...lines], ...(more?.causes ? { causes: [...more.causes] } : {}), ...(more?.steps ? { steps: [...more.steps] } : {}) });
  },
  noteRunning(rows) {
    post({ type: 'activity-running', rows: [...rows] });
  },
  noteRunEnded(line, failed) {
    post({ type: 'run-ended', line, ...(failed ? { failed: true } : {}) });
  },
  requestUpdateCheck(defs, input, seq) {
    post({ type: 'update-check-request', defs: [...defs], input: input as ApplyTheme['input'], seq });
  },
  postUpdateSets(defs, previewHash, handEdits, input, sets, retire, holdCover, dropSizes, seen, blocked, more) {
    post({ type: 'update-sets', defs: [...defs], previewHash, handEdits, input: input as ApplyTheme['input'], ...(sets && Object.keys(sets).length ? { sets: { ...sets } } : {}), ...(retire?.length ? { retire: [...retire] } : {}), ...(dropSizes?.length ? { dropSizes: [...dropSizes] } : {}), ...(holdCover ? { holdCover: true } : {}), ...(seen ? { seen: { ...seen } } : {}), ...(blocked?.length ? { blocked: [...blocked] } : {}), ...(more?.length ? { more: [...more] } : {}) });
  },
  postUpdateStop() {
    post({ type: 'update-stop' });
  },
  postUpdateRun(n, on, about) {
    post({ type: 'update-run', n, on, ...(about ? { steps: [...about.steps], ...(about.docs ? { docs: true } : {}), ...(about.adds ? { adds: [...about.adds] } : {}) } : {}) });
  },
  postAgentStop(id) {
    post({ type: 'agent-stop', id });
  },
  postPanelsClean(confirm, hold, of, take) {
    post({ type: 'panels-clean', confirm, ...(confirm && hold?.length ? { hold: [...hold] } : {}), ...(of ? { of } : {}), ...(confirm && take?.length ? { take: [...take] } : {}) });
  },
  saveDocSettings(settings, add) {
    post({ type: 'doc-settings-save', settings, ...(add ? { add } : {}) });
  },
  postDrawSpecs() {
    post({ type: 'draw-specs' });
  },
  postDrawSheet(of) {
    post({ type: 'draw-sheet', of });
  },
  watchSheetPick(on) {
    post({ type: 'sheet-watch', on });
  },
  requestManifest() {
    post({ type: 'manifest-export' });
  },
  requestDocsLeads() {
    post({ type: 'docs-leads-request' });
  },
  requestSavedInput() {
    post({ type: 'saved-input-request' });
  },
  setAgentLink(on: boolean) {
    post({ type: 'agent-link', on });
  },
  openAgentApps() {
    post({ type: 'open-agent-apps' });
  },
  postBrandTaken(sent, undone) {
    post({ type: 'brand-taken', sent, ...(undone ? { undone } : {}) });
  },
  keepEdits(own, gone) {
    post({ type: 'keep-edits', own, gone });
  },
  onHostMessage(cb) {
    window.addEventListener('message', (e: MessageEvent) => {
      const msg = toHostMessage(e.data);
      if (msg) cb(msg);
    });
    // Listener attached — signal the main thread it can post (and run the boot read-back, #109).
    post({ type: 'ui-ready' });
  },
  requestResize(width, height, commit) {
    post({ type: 'resize-ui', width, height, commit });
  },
});

/** Web commit — the export bar IS the commit path, so this is inert (the UI wires its own
 *  download handlers). Present for signature parity so the UI can branch on `isFigma`. */
const webCommit = (): HostCommit => ({
  isFigma: false,
  postTheme() {/* web commits via the export bar (download design.md / tokens.json) */},
  postComponents() {/* no canvas on web — the component tier is a Figma-only write */},
  postFileSetup() {/* no canvas on web — file scaffolding is a Figma-only action (#1558) */},
  openDocs() {/* the web bar's Docs is a link to the site's own /docs/ (#2637 Q384) */},
  openIssue(url) { window.open(url, '_blank', 'noopener'); },
  postStyleGuide() {/* no canvas on web — the style guide is drawn in Figma (#259) */},
  requestStyleGuideCatalog() {/* no file on web (S11.2) */},
  scanFile() {/* no file on web: Start imports a report there (#2075 S2, Q-SR2 A) */},
  scanLayers() {/* no file on web (#5563) */},
  selectLayers() {/* no canvas on web (#5563) */},
  applyRemap() {/* no canvas on web (#5563) */},
  readSaved() {/* no file on web (#5563) */},
  keepRemap() {/* no Remap on web (#5563) */},
  stopRemap() {/* no canvas on web (#5563) */},
  stopScan() {/* no file on web (#5563) */},
  watchScope() {/* no file on web (#5563) */},
  selectFrame() {/* no canvas on web (#5563) */},
  cancelStyleGuide() {/* no style guide runs on web (S11.2) */},
  cleanUpStyleGuide() {/* no style guide runs on web (Q412 A) */},
  postPrune() {/* no figma.variables on web — CSS custom properties have no stale-item problem (#1521) */},
  saveDocSettings() {/* no file on web (#2909) */},
  postDrawSpecs() {/* no canvas on web (#2830) */},
  postDrawSheet() {/* no canvas on web (#4365) */},
  watchSheetPick() {/* nor a selection (#4882) */},
  requestManifest() {/* no file on web (#4469) */},
  requestDocsLeads() {/* no Docs on web (#5410) */},
  requestSavedInput() {/* no file on web: Reset returns to the last load or import (#4808) */},
  setAgentLink() {/* no agent link on web (#6310) */},
  openAgentApps() {},
  postBrandTaken() {/* no file on web (#6009) */},
  keepEdits() {/* the browser keeps the brand (`saving.ts`) */},
  requestFileSets() {/* no file on web (#2909) */},
  requestDue() {/* no file on web (#3081) */},
  requestDocsState() {/* no file on web (#4882) */},
  requestHandEdits() {/* no file on web (#2909) */},
  postAddQueue() {/* no file on web (#3129 Q3129.12 A) */},
  postUpdatesOff() {/* no file on web */},
  postShowSet() {/* no file on web */},
  noteActivity() {/* no main thread on web (#3309) */},
  noteRunning() {/* no main thread on web (#4875) */},
  noteRunEnded() {/* no main thread on web (#533) */},
  requestUpdateCheck() {/* no file on web (#2909) */},
  postUpdateSets() {/* no file on web (#2909) */},
  postUpdateStop() {/* no file on web (#3170) */},
  postUpdateRun() {/* no file on web (#6722) */},
  postAgentStop() {/* no agent link on web (#4992 S5) */},
  postPanelsClean() {/* no file on web (#3137) */},
  onHostMessage() {/* no host messages on web */},
  requestResize() {/* the browser window is the user's to size on web */},
});

/** The single BUILD-TIME swap point. `PRISM3_HOST` is substituted by esbuild `--define`
 *  (`'web'` for the static site, `'figma'` for the plugin bundle); the unused branch is
 *  dead-code-eliminated, so neither bundle ships the other host's code. */
export const hostCommit = (): HostCommit => (PRISM3_HOST === 'figma' ? figmaCommit() : webCommit());
