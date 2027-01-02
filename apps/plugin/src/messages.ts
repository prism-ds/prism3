/**
 * The typed postMessage bridge contract (docs/18 §1, docs/22).
 *
 * The plugin runs in TWO isolated JS contexts (main-thread sandbox + UI iframe) that can
 * only communicate by message passing. This module is the SHARED wire contract between
 * them: two discriminated unions, one per direction. It is deliberately near-PURE — a
 * type-only import of `BrandInput` (erased at compile) — so it compiles under BOTH tsconfigs
 * (main = no DOM, ui = no plugin API) and neither side can smuggle a context-specific type
 * across the seam.
 *
 * Since #110 the iframe UI IS the shared `apps/studio/src` app (one UI, no fork). Its commit path posts
 * `apply-theme` (carrying the live `BrandInput`); the main thread rebuilds the write plan and runs
 * #108's `applyWritePlan`, then reports `apply-result`. On boot the main thread runs #109's
 * read-back and posts `seed-info` (informational — an existing themed file's contract summary).
 *
 * `apply-result`, `seed-info` and `component-result` carry the same field shape and are deliberately
 * DISTINCT variants. The UI's adapter used to fold the first two into one, which made an apply
 * indistinguishable from the boot read-back at the receiving end — see the note on `apply-result` below.
 *
 * The component tier (#483) rides the same bridge as its own action pair — `build-components` /
 * `component-result` — because materialising a component set is a designer ACTION with its own trigger,
 * not part of applying a theme (#652). Since #804 that action names which def to build; absent still
 * means Button.
 */
import type { BrandInput, MatchTargets } from '@prism3/engine';
import type { ComponentFacts } from './component-facts-model';
import type { RecordFacts } from './component-records-model';
import type { SheetAsk, SheetPick, SheetPlan, TurnedSet } from './component-sheet-model';
import type { AgentResult, AgentProgress, AgentCmd, ScanFactsArgs } from './agent-protocol';
import type { LinkState } from './agent-link';
import type { WriteCmd } from './run-guard';
/** #5563: what a scan reads: the agent link's own `scan-facts` scope, or the current page whatever is selected. */
type ScopeChoice = Extract<ScanFactsArgs, { op: 'start' }>['scope'] | { from: 'current-page' };
import type { LibraryFile } from './file-kind';
import type { ScanScope } from './scan-scope';
import type { LayerScan, RemapEdit, RemapSaved, RemapShown, SavedMatch } from './layer-scan-types';
import type { DocSettings } from './doc-settings';
import type { SetDue } from './as-built-ledger';
import type { ThemeDetail } from './theme-detail';
import type { ActivityStep, ActivityRunning } from './activity-log';
import type { KeptRun } from './history-record';
/** #5198 slice 4: one set's removable usage panels, named as the file names its component set. Declared here, not in
 *  `panel-census.ts`, so the Studio program that reads this file does not take in the plugin's write path. */
export type PanelSet = { set: string; name: string; n: number };

/** Messages the UI iframe sends TO the main thread. Wrapped in `{ pluginMessage }` on the wire. */
export type UiToMain =
  /** UI booted and its message listener is attached — main can now safely postMessage (and it's
   *  the cue for the boot read-back). Posted by the figma commit adapter, not the shared UI body. */
  | { type: 'ui-ready' }
  /** Materialise this brand into `figma.variables` (#108). Carries the live `BrandInput` from the
   *  shared UI's knobs; the main thread rebuilds the plan + runs the executor. */
  | { type: 'apply-theme'; input: BrandInput;
    /** #1909 (Q112 A): the person's Skip or Rename for each collision the last refusal named, keyed as that refusal's
     *  `collisions` keyed them. Absent, or missing one, and an apply that collides is refused as before. Never stored. */
    collisions?: Record<string, 'skip' | 'rename'>;
    /** #6009: the person's "Replace it" for the brand the last refusal's `brandMoved` was about, and for no later one. */
    replace?: true;
    /** #678: Keep mine or Use Prism3's for the variables somebody changed, and the print of the list it was made over (`theme-edits`). Over any other, nothing is written. */
    edits?: { choice: 'keep' | 'overwrite'; print: string };
    /** #5828: for each custom mode renamed or added in the panel, the names its Figma mode can have, newest first, so Theme
     *  renames that one (`resolveModes`): none for a mode added since. Absent when every mode has its own. Never stored. */
    modesWere?: Readonly<Record<string, readonly string[]>> }
  /** Materialise a COMPONENT SET into this file (#483) — the component tier's own action.
   *
   *  A SEPARATE ACTION FROM `apply-theme`, NOT a flag on it, and that is the decision rather than a
   *  detail (#652). `apply-theme` writes variables and styles: it is idempotent, cheap, and something a
   *  designer runs after every knob change. Building a component set writes hundreds of nodes onto the
   *  canvas, and doing that on every theme apply would make the cheap action expensive and the canvas
   *  unpredictable. The set also depends on the variables existing first, so the two are ordered rather
   *  than merged.
   *
   *  `def` NAMES WHICH DEF TO BUILD, and it is optional so that absent still means Button — the contract
   *  #483 shipped, unchanged for any caller that does not set it. It carries the def's `id` (a
   *  `componentDefs` key) rather than the def itself: the defs are compiled into the main bundle, so
   *  sending one would put a large structure on the wire that the receiver already has, and the receiver
   *  must look it up anyway to reject an id it cannot build.
   *
   *  WHY THIS IS THE FIELD AND AN AXIS FILTER IS STILL NOT (#804). The distinction is which QUESTION the
   *  field answers. *Which def* has an answer the def list already contains — `componentDefs` is a real
   *  set, `typecheck-components.ts` asserts it holds exactly the defs git tracks, and an id either is in
   *  it or is not. *Which variants of that def* has no such answer: `figmaProperties` declares the axes
   *  and every coordinate they span is equally real, so choosing a subset means inventing a curation
   *  taxonomy nobody has chosen — which is why scope stays "the full set the def models" and remains a
   *  question of which plans the main thread passes to `applyComponentPlan`.
   *
   *  An UNKNOWN or UNBUILDABLE id is answered with a failed `component-result`, not a throw: the UI
   *  offers only ids it derived from `componentDefs`, so a bad one means the two sides disagree about the
   *  catalogue, and the designer needs to be told that rather than watch a build never answer. */
  | { type: 'build-components'; def?: string }
  /** Scaffold the file's PAGE structure (#1554) — the first page-creation action.
   *
   *  A SEPARATE ACTION FROM `build-components`, not a flag on it, for the same reason `build-components`
   *  is separate from `apply-theme` (#652): it is its own designer choice with its own trigger. It writes
   *  the page skeleton (Cover, native `---` dividers, the empty section-header pages, the Foundations
   *  placeholder pages, and the Sandbox `↳ File Components` page) and builds the two plugin-only template
   *  assets onto File Components. Idempotent — a re-run finds pages by name and never duplicates one.
   *
   *  Carries no payload: the taxonomy is a config compiled into the main bundle (`file-taxonomy.ts`), not
   *  something the UI supplies, so there is nothing for the UI to send. */
  /** #5415: `holdCover`, the panel's Cover row is held, so an added cover is left for a later run. */
  | { type: 'file-setup'; holdCover?: true }
  /** Open the docs in the browser (#2637, owner decision Q384 A): the bar's Docs. The iframe cannot open a page, so the
   *  main thread calls `figma.openExternal` on `DOCS_URL`, the studio's web `/docs/`. Carries no address, so the UI
   *  cannot point it anywhere else. Needs no network permission: `openExternal` hands the address to the browser. */
  | { type: 'open-docs' }
  /** #6310 (Q-AG6 A): Start's "How to add it". Opens `FIGMA_AGENT_APPS_URL`, Figma's own list; carries no address. */
  | { type: 'open-agent-apps' }
  /** #2069 (Q116 A): open a prefilled GitHub issue for Report a problem. The main thread opens `url` with
   *  `figma.openExternal` only when it is the issue form on this repo (`isIssueUrl`); anything else is dropped. The
   *  bundle rides in the address because the plugin sends nothing over the network itself. */
  | { type: 'open-issue'; url: string }
  /** Draw the style-guide tables (#259, phase 1: color) — one table per palette on `↳ Primitive tokens` and one
   *  per role family on `↳ Semantic tokens`, from the file's own variables. Its own action for the #652 reason.
   *  Updates tables already drawn in place; never creates a page or moves a cell set. */
  | { type: 'style-guide'; options?: StyleGuideOptions }
  /** Ask for what the Build style guides page shows (UI redesign S11.2): the file's collections and the variables in
   *  each, its text styles, the tables a run would draw, and whether Set up file has run. Answered with one
   *  `style-guide-catalog`. Reads and writes nothing else, so it is never refused by the run guard. */
  | { type: 'style-guide-catalog-request' }
  /** #2075 S2 (Q-SR1 A, #2853 Q1 A): Start's "From this Figma file". Scan the canvas selection, or the current page when
   *  nothing is selected, for its file facts report (`panel-scan.ts`). A READ: it loads the current page and reads, never
   *  writes, so it is never refused by the run guard. Answered with `scan-progress` readings, then one `scan-result` or
   *  `scan-error`. A second `scan-file` while one runs is dropped.
   *  #5563: `scope` names what to read instead (the current page, the whole file, or chosen layers or pages); absent, the
   *  selection as before. */
  | { type: 'scan-file'; scope?: ScopeChoice }
  /** #5563: which layers hold each value, for a remap (`layer-scan.ts`), over the same scopes. A READ, never refused by the
   *  run guard. Answered with `layer-scan-progress` readings, then one `layer-scan-result` or `layer-scan-error`. One scan
   *  runs at a time: asked for while this or `scan-file` runs, it is answered with an error. `input` is the open brand, so the
   *  answer can say which bindings are its own. */
  | { type: 'layer-scan'; scope: ScopeChoice; input?: BrandInput }
  /** #5563: write Remap's matches (`remap-apply.ts`). A write: it holds the file, so while another runs it is `refused`.
   *  `name` is what was scanned, `read` how many layers that was, and `include` which marked layers were let in. Answered with
   *  `remap-progress` readings, then one `remap-result`. */
  | { type: 'remap-apply'; name: string; read: number; include: { hidden: boolean; locked: boolean }; edits: RemapEdit[]; /** What to keep in the file when it has changed something. */ keep: SavedMatch[] }
  /** #5563: stop the running Remap after the layer in hand. What has changed stays. */
  | { type: 'remap-stop' }
  /** #5563: read the file's saved matches; answered with `remap-saved`, and the first time in a session with `remap-left` too. A
   *  READ, never refused by the run guard. */
  | { type: 'remap-saved-read' }
  /** #5563 (R5 A): matches made and not applied, kept on this computer for this file, as `keep-edits` keeps the panel's unsaved
   *  work: this session's own, by key, and the offers that have been answered. Nothing in the file is written. */
  | { type: 'remap-keep'; own: Readonly<Record<string, unknown>>; gone: readonly string[] }
  /** #5563: stop the running scan, either kind. Its result carries what was read by then, `partial`. Nothing running, nothing
   *  to stop. */
  | { type: 'scan-stop' }
  /** #5563: the scope control came on screen (`on`) or left it. While it is on, `scan-scope` says what could be read, now and
   *  each time the selection moves. A READ of names and sizes (`scan-scope.ts`), never of what a frame holds. */
  | { type: 'scan-scope-watch'; on: boolean }
  /** #5563: a frame picked in the control's list: selected on the canvas and brought into view, as a click there would.
   *  Dropped while a write holds the file. A frame that has gone is answered with a fresh `scan-scope`. */
  | { type: 'select-frame'; id: string }
  /** #5563: the layers that hold one of a remap's values, selected on the canvas and brought into view. On one page: the one in
   *  view if it has any of them. Dropped while a write holds the file. The ones that have been deleted are named in `layers-gone`. */
  | { type: 'select-layers'; ids: string[] }
  /** Stop the running style guide AFTER THE TABLE IT IS DRAWING (owner decision P7, 2026-10-05). The tables already
   *  drawn stay. Nothing to cancel is not an error: the message is dropped. Only the panel posts it; an agent's run
   *  can be stopped this way too, since the owner's panel is the one place a person watches the file. */
  | { type: 'style-guide-cancel' }
  /** THE STYLE-GUIDE CLEANUP, CONFIRMED (Q412 A, #2816): remove the tables the designer confirmed from a run's offer
   *  (`style-guide-result`'s `retired`), by node id. The Prune stale pattern: the run's result is the dry list, the page
   *  asks, and the main thread re-reads the file and removes only a listed table the generator still does not draw.
   *  `untouched`: the ones of `ids` listed because nobody had changed them (#5411), each of which goes only while that is so.
   *  Answered with one `style-guide-cleanup-result`. */
  | { type: 'style-guide-cleanup'; ids: string[]; untouched: string[] }
  /** OPT-IN PRUNE (#1521) — remove the styles/variables/collections a config change dropped.
   *
   *  A SEPARATE ACTION FROM `apply-theme`, never a flag on it, for the #479 / #1152 reason: a theme apply
   *  runs after every knob change and must never delete, because it cannot tell a stale ghost from a
   *  hand-bound variable at that moment. This is the designer choosing to, with the count in front of
   *  them — which is why it carries `confirm`. `confirm: false` computes what WOULD be removed and posts a
   *  `prune-result` preview; `confirm: true` recomputes from a fresh read and deletes. The main thread
   *  recomputes on apply rather than trusting the preview's list, so the delete acts on the file's current
   *  orphan set. Carries the live `BrandInput` (like `apply-theme`) because the prune is defined against
   *  the plan that brand emits — what is stale is exactly what the current plan no longer names.
   *  #3697 R6: a delete echoes the `previewHash` its preview's `prune-result` carried; the main thread refuses one that
   *  is missing or no longer matches a fresh read, or whose `input` the file does not hold. */
  | { type: 'prune'; input: BrandInput; confirm: false }
  /** #5198 slice 4: `hold`, the rows Clean up's checkbox list held out, which the delete leaves in place. Absent or empty,
   *  everything the preview listed is removed, as before: the field is optional, so an older panel's delete still reads. */
  | { type: 'prune'; input: BrandInput; confirm: true; previewHash: string; hold?: PruneHold }
  /** The owner's AGENT LINK switch (`agent-link.ts`). The ONLY way the link turns on: an agent cannot send
   *  this, because only the panel posts to the main thread. Not persisted in a release build — the link is off at every launch; a development build remembers it (#4994, `main.ts`). */
  | { type: 'agent-link'; on: boolean }
  /** A command the desktop bridge delivered (transport B), relayed by the panel's socket. Unvalidated here —
   *  the main thread's dispatcher parses it exactly as it parses a mailbox entry, and answers `agent-result`.
   *  Refused with `link-off` unless the owner's switch is on. */
  | { type: 'agent-command'; command: unknown }
  /** Whether the panel's socket to the desktop bridge is open — shown on the link state. */
  | { type: 'agent-bridge'; connected: boolean }
  /** The desktop bridge paired (#3204): the token its server gave for the code the person entered. The main thread keeps it
   *  in `figma.clientStorage` (per person, per machine), never in the file or its plugin data. */
  | { type: 'agent-bridge-paired'; token: string }
  /** The bridge refused the kept token (its secret was rotated): the main thread forgets it. */
  | { type: 'agent-bridge-unpaired' }
  /** Designer is dragging the UI's resize grip (#144). Sent continuously during the drag so the
   *  window tracks the pointer; `commit` is true only on pointer-up, which is when the main thread
   *  persists the size to `clientStorage`. Splitting it this way keeps the drag smooth without
   *  writing to storage on every pointer-move. The main thread clamps — the UI does not decide
   *  the minimum. */
  | { type: 'resize-ui'; width: number; height: number; commit: boolean }
  /** The link strip (#2949, the owner's Q1 A and Q600 A): `true` from the Minimize tile beside the Agent tile, `false`
   *  from the strip's Restore. The main thread resizes the window to the strip and back, and answers `ui-minimized`; it
   *  never touches the link or its poll. The strip's size skips the 380×420 floor and is never kept as the window size;
   *  Restore returns to the size from before minimizing. Turning the link off (`agent-link` off) also restores. */
  | { type: 'minimize-ui'; minimized: boolean }
  /** The person chose a chrome theme in the Theme menu (the owner's top-bar decision, 2026-10-05): Match Figma
   *  (`figma`), Light or Dark. The main thread keeps it in `clientStorage`, per person, and sends it back on
   *  `ui-ready` as `theme-pref`. */
  | { type: 'set-theme-pref'; pref: 'figma' | 'light' | 'dark' }
  /** #5484: the Color and Type pages whose preview shows its full list rather than the sample. Kept in `clientStorage`, per
   *  person, and sent back on `ui-ready` as `preview-lists`. */
  | { type: 'set-preview-lists'; pages: string[] }
  /** Documentation's settings (#2909, owner decisions Q667 A and Q2909.23 A; the cover switch, #2977), kept in the
   *  file's root plugin data so they travel with it (`doc-settings.ts`). The main thread normalizes them, keeps them and
   *  answers `doc-settings` with what it kept. #4864: `add` marks a Docs add (Style guides' tables, Usage panels), which
   *  the main thread confirms with the add notice once the save is kept (`add-notice.ts`): `new` when the add changes
   *  the queue, `again` when the queue already holds it. #5817: a `styleGuide` of null, and any field it leaves out, keeps
   *  the file's own; `guidesDrawn` beside it, the tables a run drew, takes only those off the file's queue. #5948:
   *  `guidesOver` beside it, on an add, is the queue and the list the panel last knew, so the add is laid over the file's own. */
  | { type: 'doc-settings-save'; settings: unknown; add?: 'new' | 'again' }
  /** #4876: Update file's Specs step: every component Docs keeps a spec for whose spec is missing or behind. A write under
   *  the build's guard, as the agent's `draw-specs`; answered with one `component-update-result`. */
  | { type: 'draw-specs' }
  /** #4365 PR 3, #7131: draw one sheet for one component, whoever made it: the one Docs' dialog names, whatever is selected by now. The
   *  main thread reads it and asks the panel for the plan (`sheet-facts`), which the panel answers with `sheet-plan`; then it draws, and
   *  posts one `component-update-result`. */
  | { type: 'draw-sheet'; of: SheetAsk }
  /** #4882 (PR 11): Docs › Specs' part for the selected component is on screen, or has left it. A read; answered with `sheet-pick`
   *  now and as the selection moves, until it leaves. */
  | { type: 'sheet-watch'; on: boolean }
  | { type: 'sheet-plan'; id: number; plan: SheetPlan | null }
  /** #4469 (owner decision A): Docs › Spec drawings' Export manifest. A read of the file's component manifest, never
   *  refused by the run guard; answered with one `component-manifest`. */
  | { type: 'manifest-export' }
  /** #5410: Docs asks which components a usage or a specs sheet can be drawn for. Answered with one `docs-leads`. */
  | { type: 'docs-leads-request' }
  /** #4808 (owner decision 2026-12-02): the bar's Reset, which returns the levers to the last save. A read of the
   *  brand the file holds, as the last Apply Theme stored it (`persist-figma.ts`), read now rather than at boot: an Apply
   *  since then moved it. Never refused by the run guard; answered with one `saved-input`. */
  | { type: 'saved-input-request' }
  /** #6009: the panel put on screen a brand the host sent it after open (`saved-input`, `restore-input`), by its number. Only then
   *  is that the brand the panel knows: one it refused, or held behind a fresh edit, it doesn't, so the next Theme write asks.
   *  `undone`: Undo reset took it off the screen again. */
  | { type: 'brand-taken'; sent: number; undone?: true }
  /** Q5976.4.5 (owner decision A, 2026-12-23): the panel's unsaved work, sent as the person works, to keep on this computer
   *  for this file: this session's own, by key, and the keys of the offers that have been answered (`kept-edits.ts`). Nothing in the file is written.
   *  Never refused by the run guard. Answered with `edits-kept` when what was kept changes. */
  | { type: 'keep-edits'; own: Readonly<Record<string, unknown>>; gone: readonly string[] }
  /** Update file's checklist opening (#2909): which sets the file holds, whether it is set up, and which are due by the
   *  as-built ledger (Q2909.8 A). Answered with one `file-sets`. A read; never refused by the run guard. Sent after load
   *  too, so the panel knows what is due at rest. `input` is the brand the panel holds, which the due read measures
   *  against (Q699 A): a lever changed in the panel shows its sets as due before Apply
   *  Theme writes it. Absent (the main thread's own read at load), the file's stored brand. `seq` (#5083) comes back on the
   *  answer, since two reads out at once can be answered in either order. */
  | { type: 'file-sets-request'; input?: BrandInput; seq?: number }
  /** #3081 Q810 A: Update file's badge, recounted live: what is due against `input`, the brand the panel holds, and
   *  whether the file holds that brand. Answered with one `file-due` carrying the same `seq`. A read; never refused by the
   *  run guard. The panel sends it debounced, after a setting changes and after a write's verdict. `unsaved` (#6009): whether
   *  `input` holds edits since the last save or load, as Reset reads it (`canReset`), so an agent's Theme never lands on them. */
  | { type: 'due-request'; input?: BrandInput; seq: number; unsaved?: boolean; /** #5828: as `apply-theme` carries it. */ modesWere?: Readonly<Record<string, readonly string[]>> }
  /** #4882: what each Docs output is in this file (`docs-state`), against the brand in the file. A read. `edits`: then read which
   *  were edited by hand too, a layer walk, answered by a second `docs-state` with the same `seq`. */
  | { type: 'docs-state-request'; seq: number; edits?: true }
  /** #3129 Q833 A: Components' boxes, select-alls, and Update file's Remove, Remove all and Add all: queue `ids` in the
   *  file (`on`) or take them out of its add queue (`add-queue.ts`). Writes no layer, so it saves no version and is
   *  never refused by the run guard. It also clears the keys of sets the file holds and of sets the engine no longer
   *  builds, so an Update file run ends with one carrying no ids. Answered with one `add-queue`. `add`: Components' own
   *  adds (a box turned on, a tier's Select all, #4940), which the add notice confirms; Update file's writes never carry it. */
  | { type: 'add-queue'; ids: string[]; on: boolean; add?: true }
  /** #2956 (owner decisions 2026-11-17): Update file's "Turn off updates" (`off` true) and "Turn updates back on" (`off`
   *  false) on the set for `def`. Writes the set's mark only (`updates-off.ts`). Guarded; answered with one `updates-off`. */
  | { type: 'updates-off'; def: string; off: boolean }
  /** #3119 (owner decision 2026-11-18 A): "Show the set in Figma", from a bad Build set result: make the page holding
   *  `def`'s set current and fit the viewport to the set. Writes nothing. Answered with `set-in-file` only when the
   *  file no longer holds the set, so the drawer stops offering it. */
  | { type: 'show-set'; def: string }
  /** #3309: the panel's own summary of a run of several writes, which only the panel computes: a build of several sets
   *  (`components`) or Update file's run (`update`), as the Activity drawer and the status strip show it. Kept in the
   *  main thread's activity log for the agent link's `activity` command. Writes nothing; never refused. */
  | { type: 'activity-note'; op: 'components' | 'update'; ok: boolean; headline: string; lines: string[];
      /** #4875: the run's causes as the drawer draws them (a build of several sets), and Update file's steps (`update`),
       *  from the reading the drawer draws the run from. */
      causes?: Cause[]; steps?: ActivityStep[] }
  /** #4875: what the Activity drawer shows running now, each row with its phase and progress, posted by the panel each
   *  time the list changes, for the agent link's `activity`. Writes nothing; never refused. */
  | { type: 'activity-running'; rows: ActivityRunning[] }
  /** #533 (Q110 A): a run the panel started has ended, and `line` is the Activity drawer's short line for it. The main
   *  thread shows it through `figma.notify` only while the window is the link strip (`run-notice.ts`). Writes nothing. */
  | { type: 'run-ended'; line: string; /** Q-MS8 A: it failed, so the notice takes Figma's red style. */ failed?: true }
  /** #5176 (owner decision A, 2026-12-14): a run History drew a result for, as it drew it, to keep in the file's History
   *  (`history-record.ts`). The main thread stamps who ran it and keeps the last 20. A small write of plugin data, never
   *  refused: it is the run's record, not a write to the design. */
  | { type: 'history-keep'; run: unknown }
  /** #2909 Q2909.8 A: the background hand-edit pass, after load. Answered with one `hand-edits` per set the file holds,
   *  then one with `done`. A read; a later request, or a write starting, ends an earlier pass. */
  | { type: 'hand-edits-request' }
  /** #2909 Q2909.8 A: the full update check, scoped to the sets the checklist flags. Answered with one `update-check`. A
   *  read; never refused by the run guard. `input`: the panel's brand, as `file-sets-request`'s, so the counts shown are
   *  the ones the run's update writes after its Theme step stores that brand. */
  /** `seq` comes back on its answer and its readings, so the panel takes no earlier check's for this one's. */
  | { type: 'update-check-request'; defs: string[]; input?: BrandInput; seq?: number }
  /** #2909: Update file's in-place update of the ticked sets, under the check's `previewHash`, with the checklist's
   *  choice for hand edits. The confirmed `update-components`, through the same action; answered with its
   *  `component-update-result`. `input`: the panel's brand, the one the check measured, so the plans the apply lays are
   *  the plans the check hashed. */
  | { type: 'update-sets'; defs: string[]; previewHash: string; handEdits: 'keep' | 'overwrite' | 'accept'; input?: BrandInput;
      /** #3421 (Q39 A): a set listed under Kept edits, by def, with the choice made for it there, over `handEdits`. */
      /** #5484: or Keep, with the variants whose edits stop being listed. */
      sets?: Record<string, 'keep' | 'overwrite' | 'accept' | /** #7098: the variants with no record are written, and every edit Prism3 knows of is kept. */ 'unrecorded' | { readonly unlist: readonly string[] }>;
      /** #6824: each set as the person's check read it, by def: its `hash`, and the last check's `drawn`. One that isn't so any more waits
       *  by itself, named, and the rest are written. Absent, any change refuses the whole update. */
      seen?: Record<string, readonly [string, string, (readonly string[])?]>;
      /** #6824: the sets that check couldn't update, by def, so they aren't in this run: one that waits for such a set says so, rather
       *  than to update both together. */
      blocked?: string[];
      /** #7086: the sets that, checked again after Theme, would break more for files using the library than the person was shown, by
       *  def. Each waits by itself, named, and the rest are written. */
      more?: string[];
      /** #4100: the icons, by node id, ticked to remove once nothing uses them. Absent unless the person ticked it. */
      retire?: string[];
      /** #5556: the sets, by def, ticked to remove their turned-off sizes once nothing uses them. Absent unless ticked. */
      dropSizes?: string[];
      /** #5415: the Cover row is held: this run leaves the cover as it is. */
      holdCover?: true }
  /** #3170 Q3170.4 A: "Stop after <set>". The panel's running `update-sets` finishes the set it is on and stops at the
   *  next set boundary; the sets already done keep their changes. Nothing running, nothing to stop. */
  | { type: 'update-stop' }
  /** #6722: Update file's run `n` starts (`on`) or has ended, each part of it posted in between: one undo step. */
  | { type: 'update-run'; n: number; on: boolean; /** #6801: the run's parts, and `docs` for Docs' own, for its one version. */ steps?: string[]; docs?: true; /** #7206: the sets the run adds, for that version's count. */ adds?: string[] }
  /** #4992 S5 (board B9): a person's Stop on the agent's run `id`, from the Updates drawer. The run stops at its next safe
   *  place (`agent-stop.ts` `STOPPABLE`), and the agent's result says a person stopped it. A Stop for a run that is no
   *  longer out, or one with no safe place to stop, is dropped. */
  | { type: 'agent-stop'; id: string }
  /** #3137 Q3137.7 A: Update file › Clean up's usage panels, while Documentation has panels off. `confirm: false` counts
   *  the live panels and how many still hold what was drawn; `confirm: true` re-reads the file and removes those, never a
   *  panel edited by hand. A preview writes nothing and is never refused; a removal runs under the prune's guard, as the
   *  agent's `panels-clean`. Answered with one `panels-clean-result`. */
  | { type: 'panels-clean'; confirm: boolean; /** #5411: the specs, not the usage sheets; #4488: the usage drawings in Earlier docs. #4882: or the cover. */ of?: 'specs' | 'earlier' | 'cover';
      /** #5198 slice 4: a removal leaves the panels of these sets (by set id), the Usage panels rows Clean up held. */
      hold?: string[];
      /** #4488: `earlier` only: the drawings to remove, by layer id. Each is somebody's work, so one the panel didn't list, or
       *  that wasn't ticked, is never removed. */
      take?: string[] };

/** #5484 (Q-HE3 A): one edited layer of one variant. `id`: the layer to show in Figma, the variant itself where the layer is gone. `variant`: its
 *  values, as a person says them. `layer`: absent for the variant's own box. `did`: a layer added or removed. `left`: an update leaves
 *  this variant as it is whatever is chosen, for such a layer. `whole`: Keep leaves the variant out of this update,
 *  which changes the layers in it, so its edits can't stop being listed. `member`: the variant's name. `fields`: each setting that differs, and, where they can be put in a word, both values, a color with its hex. */
export type ListedEdit = { id: string; member: string; variant: string; layer?: string; did?: 'added' | 'removed'; left?: true; whole?: true; /** #7098: a whole variant Prism3 has no record of, so it can't be checked. */ unchecked?: true;
  fields: { what: string; yours?: string; prism3?: string; yoursColor?: string; prism3Color?: string }[] };
/** One set as the scoped check reads it (#2909): its members, what an update would do to them, and whether it is blocked. */
export type CheckedSet = {
  /** `hash`: the set's own share of the check's hash (`SetPreview.previewHash`), so an update of fewer sets than were
   *  checked can tell the file moved under one of them since. */
  /** `drawn` (#6824): the set's place in the file and what is due around it. The write compares it with the last check's alone, since a
   *  run's own earlier steps can move it. */
  def: string; hash: string; drawn: string; members: number; update: number; add: number; drop: number; handEdited: number; noBaseline: number;
  /** #6631 — which hand edits those are (`editsPrintOf`), so a choice made over them is told from one made over others. */
  edits: string;
  /** #5484 (Q-HE3 A) — each of those edits, for the set's row to open (`edit-list.ts`). Never cut. Absent when none. */
  list?: ListedEdit[];
  /** #7203: the properties whose default somebody set, which every choice leaves (`SetPreview.ownDefaults`). Absent when none. */
  defaults?: string[];
  /** #7203: the same, where Prism3 has no record of who set the default. Absent when none. */
  unrecordedDefaults?: string[];
  blocked: boolean; upToDate: boolean;
  /** #6351 — what the row says beside its counts of variants (`besideOf`): the sizes turned off, and, when the update redraws
   *  no variant, what it does instead. Absent when there is none. */
  beside?: string[];
  /** #3421 — blocked only by variables or styles the brand's Theme writes (`SetPreview.themeBlocked`). */
  themeBlocked?: true;
  /** #3713 — a blocked set's reasons, the dry run's own blocker lines (`SetPreview.blockers`), so Update file can name
   *  them. Absent when the set is not blocked. */
  reasons?: string[];
  /** #2831 — on a published set, what this update breaks for library consumers, as one line (`breakingSummary`).
   *  Absent for a set that is not published, or where nothing breaks. #7086: a `themeBlocked` set's is what a run with Theme in breaks. */
  breaks?: string;
  /** #5466 (owner decision C) — the layers this update rebuilds with a new id, as one line (`rebuiltLine`), on any set,
   *  published or not. Absent when none, or when the set is blocked. */
  rebuilds?: string;
  /** #6823 — the sentence in `rebuilds` that says the set waits, where choosing Overwrite ends the wait, and the sets it
   *  must be chosen for. Absent otherwise. */
  overwriteEnds?: { line: string; needs: string[]; /** #7098: so does Accept as baseline, chosen for this set. */ accept?: true;
    /** #7098: or where Accept as baseline can't, how many of its variants with no record this update would change the layers of. */ stuck?: number };
  /** #3711 (Q-UF2 A) — the same changes, each named (`consumerLines`, capped as the check's section is), and how many
   *  in all, for the callout above Update file's button. Absent where `breaks` is. */
  changes?: { count: number; lines: string[]; kinds: ChangeKinds;
    /** #7086 — each change that breaks files using the library, hashed and uncut, so a run can tell one nobody was shown. */
    breaking: string[] };
};
/** #4878 (owner decision A): what a prune preview would remove, by kind, as Update file › Clean up lists it: each style
 *  kind's names (and those admitted by their description alone, `renamed`), the variables and the modes by collection,
 *  the stranded collections, and the stale canvas labels and backdrops as the set each was drawn for (one entry each). */
export type PruneGroups = {
  styles: { kind: string; names: string[]; renamed: string[] }[];
  variables: { collection: string; names: string[] }[];
  modes: { collection: string; names: string[] }[];
  collections: string[];
  furniture: string[];
  /** #5198 slice 4: the variables each stranded collection holds, for the collection's slide-over, read-only. A collection
   *  is removed as a whole, so these are listed, never held one by one. Absent from an older host's preview. */
  collectionVars?: { collection: string; names: string[] }[];
  /** #5198 slice 4: the collections, plan-owned or stranded, that hold a color variable, so the row draws the color tile. */
  colorCollections?: string[];
  /** #5381: the collections that hold only string variables, and only boolean ones, each for its own tile
   *  (`collectionValueKinds`). A collection in none of the three draws the number collection's tile. Absent from an
   *  older host's preview, whose string and boolean collections then draw that tile too. */
  stringCollections?: string[];
  booleanCollections?: string[];
  /** #5392: the former component pages a move left truly empty (`emptyFormerPages`), by full page name, each its own
   *  row. Absent from an older host's preview, which offers no page. */
  pages?: string[];
  /** #6010: what is stale and stays because layers use it, one sentence each. Never a row: nothing here is removed. */
  kept?: string[];
  /** #6140, #6415 (Q-HE7 A): the rows that start unticked, by the row's key (`style=<kind>/<name>`, `col=<collection>`,
   *  `mode=<collection>/<mode>`, `page=<full name>`, #6846), each with why. */
  why?: Record<string, PruneWhy>;
};
/** Why a stale item may be a person's, or in use where Prism3 can't see. `edited`: renamed, or a copy (`of`: what it was copied
 *  from). `published`: other files may use it. `unchecked`: nothing says Prism3 made it. */
export type PruneWhy = { w: 'edited' | 'published' | 'unchecked'; of?: string };

/** #5198 slice 4: the rows Clean up's checkbox list held out of a delete. One hold is one row: a style (its kind and
 *  name), a collection (its stale variables, or the stranded collection whole: `collections` names both), a mode of a
 *  collection, one set's canvas labels and backdrops (`furniture`, by the def they were drawn for), or an empty former
 *  page (`pages`, #5392). Never a single variable: a collection is kept or removed as a whole. */
export type PruneHold = {
  styles?: { kind: string; name: string }[];
  collections?: string[];
  modes?: { collection: string; mode: string }[];
  furniture?: string[];
  /** #5392: an empty former page, by full page name. */
  pages?: string[];
  /** #6140: the rows with a `why` that a person ticked, by key. The host keeps every other one, whoever confirms. */
  also?: string[];
};

/** #5556 — see `update-check`'s `sizes`. */
export type SizesOffer = { offer: { def: string; sizes: string[]; variants: number }[]; kept: string[] };
/** #4481 — those changes counted by what they do to files that use the library (`changeKinds`): break them, retire a
 *  member, or take the set out of the library. The three add up to `count`. */
export type ChangeKinds = { breaks: number; retired: number; leaves: number };

/** A style-guide specimen (#259) — how a color row shows its role. */
export type SwatchType = 'default' | 'text' | 'icon' | 'border' | 'transparency';
/** How a style-guide value cell prints a color. */
export type ValueFormat = 'hex' | 'rgba' | 'hsl' | 'hsb';
/** A font-variable row's specimen (#259 phase 2): "Abc 123" with the one named property bound to the variable;
 *  `generic` binds none. `auto` binds the property the variable is for. */
export type FontDisplay = 'auto' | 'generic' | 'family' | 'size' | 'weight' | 'letterSpacing' | 'lineHeight';

/** The style guide's options (#259) — the panel's Customize fields and the agent command's args. Every one
 *  has a default, so `{}` draws every table this phase draws. Here, not in `style-guide.ts`, so this file and
 *  `agent-protocol.ts` stay context-neutral: that module imports the engine's color math at runtime. */
export interface StyleGuideOptions {
  /** Collection names to document, in any case; absent means every collection. */
  collections?: string[];
  /** Token types; absent means every type this phase covers (`PHASE_TYPES` in `style-guide.ts`: color,
   *  dimension, the five font-variable kinds and `typography`, the text styles). */
  types?: string[];
  valueFormat?: ValueFormat;
  /** Say the token each value comes from. Default on. */
  aliases?: boolean;
  /** Override the COLOR specimen chosen from each token's role. `auto` (default) chooses per row. */
  display?: 'auto' | SwatchType;
  /** Draw only these tables (#1778), each named by its title as drawn ("Primary — refds") or its key, in any
   *  case; absent means every table. A name that matches no table is reported by name. A filtered run covers
   *  only the tables it draws: no other table is stale, replaced or deleted by it. */
  tables?: string[];
  /** Print lengths in REM as well, at a 16px base. On when left out, which only an agent-link caller does: the Build
   *  style guides page always sends it, off by default (owner decision Q107 A). */
  rem?: boolean;
  /** The font-variable specimen; `auto` (default) binds the property each variable is for. */
  fontDisplay?: FontDisplay;
}

/** The kinds of table the Build style guides page groups by (owner decision H8): color; spacing and size (every
 *  `dimension` table, radius included); the five font-variable kinds; the text styles; (#2353 batch 2a) the effect
 *  styles and the gradient paint styles; and (#3171) the grid styles. */
export type StyleGuideKind = 'color' | 'dimension' | 'font' | 'text' | 'effect' | 'gradient' | 'grid' | 'animation';
/** One table a run with no filter would draw, in the order it draws them. */
export interface StyleGuideCatalogTable {
  /** The table's key (`<type>|<collection id>|<group path>`): what the `tables` option matches besides the title. */
  key: string;
  title: string;
  kind: StyleGuideKind;
  /** The page it is drawn on, without the taxonomy's leading "↳ ": "Primitive tokens", "Semantic tokens". */
  page: string;
  rows: number;
  /** #4762 (owner decision B, 2026-12-02): the table as the file holds it now. Absent while the file holds no table Prism3
   *  drew under this key; `current` when the rows it holds are the rows a run would draw; `changed` when a run would
   *  redraw them (`diffRows` over its `ROWS_KEY` record). Update file offers Style guides only from these. */
  drawn?: 'current' | 'changed';
  /** #4882: beside `changed`, why a run would redraw it. */
  why?: DocsWhy[];
  /** #4882: the sheet or group it is a section of (`style-guide-groups.ts`), absent for a table that stands alone. */
  group?: string;
}
/** #4882: Docs' four outputs. */
export type DocsOutput = 'guides' | 'usage' | 'specs' | 'cover';
/**
 * #4882: WHY ONE DRAWN THING IS OUT OF DATE, as data; the panel words it.
 *   `values` a token's value changed · `tokens` tokens were added or removed · `names` a token was renamed · `look` a newer
 *   Prism3 draws it another way · `options` drawn again on request, an option having changed · `words` its text changed ·
 *   `type` the brand's text sizes moved its lines · `moved` its component was moved · `component` the component or the brand's
 *   settings changed · `version` it shows an earlier Prism3 · `name` it shows an earlier brand name · `theme` the theme it
 *   takes its colors and fonts from arrived after it · `retry` its last draw did not land.
 */
export type DocsWhy = 'values' | 'tokens' | 'names' | 'look' | 'options' | 'words' | 'type' | 'moved' | 'component' | 'version' | 'name' | 'theme' | 'retry';
export type DocsStale = { readonly id: string; readonly why: readonly DocsWhy[] };
/** Why an item could not be drawn; with no `id`, the whole output's run ended before any. */
export type DocsFailure = { readonly id?: string; readonly reason: string };
/** Something somebody edited by hand: the layer's id and name, the item it is or was, and whether it is a copy set aside. `unsure`: an
 *  earlier build drew it without recording all its words, so it can't be told, and it is kept as an edited one is (#6881). `written`:
 *  all that is new on it is what somebody wrote in its frames for that, which a redraw carries on. `elsewhere`: a copy set aside
 *  that isn't in Earlier docs, since somebody moved it. */
export type DocsEdited = { readonly layer: string; readonly name: string; readonly id: string; readonly aside?: true; readonly unsure?: true; readonly written?: true; readonly elsewhere?: true };
/**
 * #4882: one output in this file (`docs-state.ts`). An item is a table key for the style guides, a component's id for usage
 * and specs, and `cover`. `drawn` are up to date (under None: drawn, and kept until Clean up); `toDraw` and `stale` are what
 * Update file draws. `unknown`: drawn, but only Update file's check can say whether they are behind. `off`: drawn on a
 * component whose updates are off, so left as they are. `waits`: of `toDraw` and `stale`, the usage sheets whose component is
 * due for a change of its own, which Updates makes and Docs' button doesn't. `behind` (#7131), the specs' alone: of `drawn` under None, the
 * ones out of date, which nothing redraws. `of`: how many of the row's components the file has. `edited` is absent until it has been read. `stays`: the cover row's, a cover under None that Clean up leaves (#4882).
 */
export type DocsRow = { readonly choice?: 'none' | 'all' | 'chosen'; readonly drawn: string[]; readonly toDraw: string[]; readonly stale: DocsStale[];
  readonly unknown?: string[]; readonly off?: string[]; readonly waits?: string[]; readonly behind?: string[]; readonly of?: number; readonly failed?: DocsFailure[]; readonly edited?: DocsEdited[]; readonly stays?: true };
export type DocsState = { readonly [K in DocsOutput]: DocsRow };
/** One variable, or one text style, as the page's tree lists it. */
export interface StyleGuideCatalogItem {
  /** The full name, slash-separated, as Figma stores it. */
  name: string;
  /** The index of the table it is drawn in, in `tables`; -1 when no phase draws it yet (owner decision P5: shown, not
   *  pickable). */
  table: number;
  /** Its value in the collection's default mode, aliases followed: a hex for a color, px for a length, the number for
   *  a weight, the string for a family. Empty for a text style. */
  value: string;
}
/** A variable collection, or the file's text styles as one more entry (`textStyles: true`), and its effect styles and
 *  gradient paint styles as one each (`effectStyles: true`, `gradientStyles: true`, #2353 batch 2a). */
export interface StyleGuideCatalogCollection {
  id: string;
  name: string;
  modes: string[];
  items: StyleGuideCatalogItem[];
  textStyles?: true;
  effectStyles?: true;
  gradientStyles?: true;
  /** #3171: the file's grid styles, as one more entry. */
  gridStyles?: true;
  /** #4815: the file's animation styles, as one more entry: an item per row of the table, a pattern folder each. */
  animationStyles?: true;
  /** #4488: the Modes sheet's sections, as one more entry: an item per section, not per variable. */
  modesSheet?: true;
  /** The Overview sheet's sections (#4488), one item each. */
  overviewSheet?: true;
}
/** What the Build style guides page shows before a run (S11.2). */
export interface StyleGuideCatalog {
  /** Whether Set up file has run: both token pages exist (#5826: the run builds the cell sets). Without them every
   *  table would be skipped, so the page turns Draw off (owner decision P8). */
  setUp: boolean;
  collections: StyleGuideCatalogCollection[];
  tables: StyleGuideCatalogTable[];
  /** The planner's notes for an unfiltered run, the later-phase count among them. */
  notes: string[];
  /** #5411: with Docs' style guides on None, the drawn tables nobody has changed, by node id: Clean up offers them. */
  removable?: { id: string; name: string }[];
  /** Q-HE7 A: and the ones that may hold somebody's work, which Clean up lists unticked. `unrecorded`: too old to tell. */
  edited?: { id: string; name: string; unrecorded?: true }[];
}
/** Where one table of a run stands (owner decision P1, variant 1). `failed` carries its reason: the run goes on past
 *  it (P6). */
export type StyleGuideTableStatus = 'waiting' | 'drawing' | 'done' | 'failed';

/** #3170, #3189: the runs a `run-progress` reading can be from. */
export type RunProgressKind = 'read' | 'update' | 'apply-theme' | 'capture' | 'adopt' | 'specs';

/**
 * WHY A RUN IS NOT CLEAN, AS DATA (#3326, owner decision Q3326.1 A; #3308 Q3308.1 A). A verdict's `lines` are prose in the
 * writer's order, so the Activity drawer could only mark a warning by its position or by matching its words: it took the
 * first line as "the reason", and the owner's run showed "Button: 4 updated in place." as the reason for a warning that
 * was the last line. A cause is what the writer already knows when it turns a run `⚠` or `✗`, sent beside `lines`, so the
 * drawer draws it and never reads the text to find it.
 *
 * - `kind`: `warn`, the step did what it was asked, not cleanly; `bad`, it stopped or wrote nothing; `note` (#3326 PR 2,
 *   Q3390.3 A, Q3326.7 A), worth saying but not why the run is not clean: drawn under Notes with the info mark, and never
 *   counted. No writer sends a note yet (PR 4's split, Q3326.3 A, is the first).
 * - `subject`: the def id of the set the cause is about, or `null` when the cause is the run's own (a refusal, a throw).
 *   An id, never words: the drawer names it from its catalog, so no writer words a set's name.
 * - `what`: what happened to it, a short phrase the drawer prints after the subject ("built with problems").
 * - `reasons`: every reason the writer gave, one per entry, in the writer's words. May be empty.
 * - `step`: the step the cause belongs to, when the writer knows it. Update file's step names are the panel's, so the
 *   panel fills it there (#3326 PR 2).
 * - `why`, `stays`, `todo`: the cause's explanation, what the run left in place, and what to do (#3326 PR 4's words).
 *
 * A `warn` or `bad` cause is present only on a verdict that is not `ok`; a `note` may ride any verdict. An empty list means
 * the writer found none to name.
 */
export type Cause = {
  readonly kind: 'warn' | 'bad' | 'note';
  readonly subject: string | null;
  readonly what: string;
  readonly reasons: readonly string[];
  readonly step?: string;
  readonly why?: string;
  readonly stays?: string;
  readonly todo?: string;
};

/** #6419: how one set of an applied update went. `did`: `updated`; `current`, already up to date; `check`, written with something left to look at; `left`,
 *  nothing written, because of the edits on it; `off`, its updates are off; `failed`, stopped or not updated. `edits`: a
 *  person's edits still in it. `turnedOff`: this run turned its updates off. `loose` (#6823): the components moved out of a
 *  set that its update changed, by name. */
export type SetResult = { readonly def: string; readonly did: 'updated' | 'current' | 'check' | 'left' | 'off' | 'failed'; readonly edits?: number; readonly turnedOff?: true; readonly loose?: readonly string[] };

/** Messages the main thread sends TO the UI iframe. */
export type MainToUi =
  /** #4365 PR 3: what was read of the selected component, for the panel to plan its sheet from. `brand` is absent
   *  where the file's own can't be read, and null where it holds none. `written`: the sections somebody has written in on this page's
   *  sheets of it. `leaveOut`: the file leaves the ones nobody has written off (Q4365.4 A). `turned`: its right-to-left set in
   *  this file, only where the brand has a right-to-left script (#5510). */
  | { type: 'sheet-facts'; id: number; facts: ComponentFacts; records: RecordFacts; brand?: BrandInput | null; written: string[]; leaveOut?: boolean; turned?: TurnedSet }
  /** Result of an `apply-theme` write: ok + a human summary (counts / any misses) for the UI.
   *
   *  `headline` is a ≤24-char verdict for the status pill; `summary` is the full detail behind it. Two
   *  fields rather than one because the full summary is ~150 characters of counts across five axes and
   *  the bar has room for a pill — so the UI was clipping it to ~30 characters, i.e. computing the
   *  miss count correctly and then throwing it away at the CSS layer. The split is HERE and not in the
   *  UI because this is where the counts exist: deriving a headline by re-parsing the prose downstream
   *  would make the summary's wording load-bearing, and the next edit to it would silently change what
   *  the pill claims. */
  | { type: 'apply-result'; /** #6615: declined before anything was written. */ declined?: true; ok: boolean; headline: string; summary: string;
    /** #5484 (Q-FR1 A): the variables and styles this apply created, for Start's finished step. The panel's only, and absent
     *  when nothing was written. */
    added?: { variables: number; styles: number };
    /** #7203: what this apply kept of somebody's own, in a sentence, for the finished row. Absent when nothing. */
    kept?: string;
    /** The summary's items, one per line, for the Activity drawer (#2177): the same words as `summary`, split where
     *  the builder joins them (per axis, per note), without the joining separator. Built from the one list `summary`
     *  is joined from (`fromClauses` in `apply-summary.ts`), so the drawer never re-parses the prose. The agent link's
     *  result leaves it out (`agent-dispatch.ts`), so what an agent reads is unchanged, its keys in their order. */
    lines: string[];
    /** #1909: a refused apply's collisions, one per conflict, so the panel can ask Skip or Rename for each. The panel's
     *  refusal only; absent on a clean apply and on an agent's result. `key` is what a choice is posted back under. */
    collisions?: { key: string; kind: string; name: string; detail: string }[];
    /** #5828: `written` once the file holds the brand, `part` when the write stopped after it began, so a renamed mode may
     *  already have its new name. Absent for a refusal, which writes nothing, and on an agent's result. */
    modes?: 'written' | 'part';
    /** #1909, the review of #3518: with `collisions`, the choices this apply already used, when a choice (a Rename onto a
     *  name someone else holds) made the collisions listed. The panel posts them back with the new choices, so it never
     *  asks the earlier list again. Absent when the apply used none. */
    chosen?: Record<string, 'skip' | 'rename'>;
    /** #6009: refused because the file's brand changed since this panel last read or wrote it, so the panel can offer to
     *  load that brand (`loadable`: this build can read it) or replace it. The panel's refusal only. `variables`: the
     *  variables or styles moved and the saved brand didn't, or the plugin can't tell, so there is no brand to load. */
    brandMoved?: { loadable: boolean; variables?: true; /** #678: each place that moved is on the list in Updates, which is read again: nothing to ask in a dialog. */ edits?: true } }
  /** #3394: the agent link's `set-override`. `preview`: a `confirm: false` call, which writes nothing (`ok` when no change is
   *  refused). Otherwise a write, `applied` when the Theme write ran and stored the brand. Its own kind and its own Activity
   *  row, "Color override" (Q3394.7 A), never Theme's `apply-result`. `lines`: one per change, before → after, or one per
   *  refusal. */
  | { type: 'override-result'; /** #6615: declined before anything was written. */ declined?: true; ok: boolean; preview: boolean; applied: boolean; headline: string; summary: string; lines: string[] }
  /** #5329 (Q5316.1 A): the run of an agent's node write (`set-properties`, and each node write that joins it), as the one
   *  operation "Layer edits", its own Activity row. Sent to the panel only, never into the agent's result: like the reads,
   *  a node write's value to the agent is its `data` (Q3147.14 A). `ok` when every listed edit landed; `lines`, one per
   *  property changed, layer refused or layer not run (`agent-writes.ts` `layerEditsVerdict`). */
  | { type: 'layer-edits-result'; ok: boolean; headline: string; summary: string; lines: string[] }
  /** Result of a `build-components` write (#483) — the same `{ok, headline, summary}` shape as
   *  `apply-result`, and a DISTINCT variant for the same reason `seed-info` is: one kind per fact.
   *
   *  Two writes, two questions. "Did my theme land in this file's variables" and "is the Button set on
   *  this page" are separately true, separately actionable, and separately stale — and the two actions
   *  have their own buttons, so each needs a state of its own to be pending in. Folded into
   *  `apply-result`, a component build would overwrite the theme write's verdict with a verdict about
   *  something else, which is exactly the defect that split `seed-info` off in the first place.
   *
   *  `headline` obeys the same ≤24-char pill budget (`componentHeadline`, gated in
   *  `test-apply-summary.ts`); `summary` carries the counts and the misses behind it. */
  | { type: 'component-result'; /** #6615: declined before anything was written. */ declined?: true; ok: boolean; headline: string; summary: string;
    /** Did the build run to the end (UI redesign S8.2, owner decision C1)? `true` when the set was built, its misses
     *  (if any) in the summary; `false` when it stopped before building the set: an unknown or not-standalone def, or a
     *  throw. The Components page tells "Built with problems" from "Build failed" by this, never by the headline's
     *  words. REQUIRED: the plugin and the panel ship in one bundle, so a post without it is a type error here,
     *  not an older host to accommodate. */
    completed: boolean;
    /** The summary's items, one per line (#2177; see `apply-result`): the set, each note after it, what was built
     *  first, each page header. */
    lines: string[];
    /** #3326: why the build is not clean, as data (`Cause`). Sent by every build verdict; absent from a host older than it. */
    causes?: Cause[];
    /** #3359: the ids of the sets this build made first (#1633, #3308), as the "Also built" line names them, so the
     *  panel's run does not post a queued one again. Absent where nothing was built first. */
    alsoBuilt?: string[] }
  /** #6419: a named version was saved, before the first write it covers: its title, as Figma's version history lists it. */
  | { type: 'version-saved'; title: string }
  /** Result of the in-place update's dry run, or of a baseline capture (#2265) — the `{ok, headline, summary}`
   *  shape, its own kind for the one-kind-per-fact reason: "what would an update change" is not "did my build
   *  land", and must not overwrite the build's verdict on the Components page. The agent link sends the dry run
   *  and the capture; the panel's Update file › Due sends `update-sets`, whose verdict this kind carries too. */
  | { type: 'component-update-result'; /** #6615: declined before anything was written. */ declined?: true; /** #7131: the layer of the one sheet `draw-sheet` drew. */ sheet?: string; ok: boolean; headline: string; summary: string;
    /** #5866: the applied update left something to look at (edits kept over changes, changes that reach other files). */
    look?: true;
    /** The summary's items, one per line (#2177; see `apply-result`): one per set, then each closing line. */
    lines: string[];
    /** #3326: why the update is not clean, as data (`Cause`). Sent by the applied update's verdict and by each `✗` that
     *  carries one `why`; absent where a writer does not say its causes yet (the dry run, the capture, adopt, Draw specs). */
    causes?: Cause[];
    /** #2858: after an Update that wrote, the library publish description for Figma's Publish library dialog. No
     *  Plugin API call sets it, so the drawer offers it with a Copy button. */
    publish?: string;
    /** #3711 (Q-UF3 A): the applied update went through every set it was given, none stopped or refused, and no stop
     *  was asked for (`applyVerdict`). Not `ok` with it: every set written, some left to check, so Update file's run goes
     *  on as a warning. Absent from every other verdict of this kind. */
    completed?: boolean;
    /** #4067: the sets the applied update wrote to (`wroteTo` in `update-apply.ts`), the count its headline gives, so
     *  Update file's run line says the same number. Absent from every other verdict of this kind. */
    sets?: number;
    /** #6801: set when the run only drew usage sheets: how many components'. No component changed. */
    usage?: number;
    /** #6801: the Docs outputs the run was to draw and didn't, in whole or in part. */
    missed?: ('usage' | 'cover')[];
    /** #6883: how many pages' canvas color the applied update set. Absent when none. */
    canvas?: number;
    /** #6419: how each set the applied update reached went (`setResults`). Absent from every other verdict of this kind. */
    results?: SetResult[] }
  /** Result of a `file-setup` scaffold (#1554) — the same `{ok, headline, summary}` shape as
   *  `apply-result` / `component-result`, a DISTINCT variant for the same one-kind-per-fact reason: "did
   *  the page skeleton get laid" is separately true and separately actionable from a theme or component
   *  write, so it needs its own state to be pending in and its own verdict slot. `headline` obeys the same
   *  ≤24-char pill budget; `summary` names the pages created and any font miss on the template assets. */
  /** `completed` (#6016): with `ok: false`, the setup ran to its end and part of it was refused, so a run goes on. */
  /** `pages` (#5484): how many it made, for Start's finished step. */
  | { type: 'file-setup-result'; ok: boolean; completed?: boolean; headline: string; summary: string; pages?: number }
  /** Result of a `style-guide` run (#259) — the same `{ok, headline, summary}` shape, its own kind and slot.
   *  `summary` names the tables created and updated, the tokens added, removed or changed, and every skip. */
  | { type: 'style-guide-result'; ok: boolean; headline: string; summary: string;
    /** Set when a `style-guide-cancel` stopped the run (S11.2): `done` of the run's `total` tables were reached. */
    stopped?: { done: number; total: number };
    /** #6865: set when everything asked for was drawn and the only shortfall is unbound specimens: why, in a sentence.
     *  `ok` is false, and Update file goes on. */
    short?: string;
    /** #7203: the tables this run kept because somebody changed them, named, for the finished row. Absent when none. */
    kept?: string;
    /** The summary's items, one per line (#2177; see `apply-result`): each failed table, each count, each note. */
    lines: string[];
    /** The cleanup offer (Q412 A, #2816): tables the generator no longer draws that the run left in place, by node id
     *  and name. The page offers them for removal and removes nothing until the designer confirms. Absent when none. */
    retired?: { id: string; name: string; /** #6140: from before Prism3 kept a print of it, so it can't be checked. */ unrecorded?: true }[] }
  /** The answer to `style-guide-cleanup` (Q412 A): the tables removed, by node id, and the sentence that says so. */
  | { type: 'style-guide-cleanup-result'; ok: boolean; removed: string[]; summary: string }
  /** The answer to `style-guide-catalog-request` (S11.2). `error` is set, and the catalog empty, when the file could
   *  not be read: the page says so rather than showing an empty file as if it had nothing in it. */
  | { type: 'style-guide-catalog'; catalog: StyleGuideCatalog; error?: string }
  /** #2075 S2: how far `scan-file` has got, for Start's scope line (Q-SR12 A). `from` is what it reads: the selection, or
   *  the current page when nothing was selected. `frames` counts the scope's top-level layers, `layers` the layers read
   *  so far. `page` of `pages` when it reads more than one (#5563). Non-terminal: never a verdict. */
  | { type: 'scan-progress'; from: ScopeChoice['from']; frames: number; layers: number; page?: number; pages?: number }
  /** #2075 S2: the finished scan, a `prism3-file-facts/0.2` report (`assembleFacts`), for the review screen, and the
   *  scanned file's name (`figma.root.name`), the source of the draft's id (owner answer, 2026-12-11); null when unread.
   *  #5563: `partial` when `scan-stop` ended it early. */
  | { type: 'scan-result'; report: unknown; fileName: string | null; partial?: true }
  /** #2075 S2: the scan could not finish; `message` says why (the engine's or the host's own words). */
  | { type: 'scan-error'; message: string }
  /** #5563: how far `layer-scan` has got: the page being read, of how many, and the layers read so far. Non-terminal. */
  | { type: 'layer-scan-progress'; pages: number; page: number; layers: number }
  /** #5563: the finished or stopped layer scan, a `LayerScan` (`layer-scan.ts`); its own `partial` says which. `own` is the
   *  variables and styles in it that are the asked brand's (`own-bindings.ts`), by id; `targets` is what a value can be
   *  matched to (`match-targets.ts`), or null when no brand was named. */
  | { type: 'layer-scan-result'; scan: LayerScan; own: string[]; targets: MatchTargets | null }
  | { type: 'layer-scan-error'; message: string }
  /** #5563: what the last layer scan read has changed since (`scan-changed.ts`). Said once a scan. */
  | { type: 'layer-scan-changed' }
  /** #5563 (R5 A): what other sessions left unapplied here (`KeptOffer`), and the key this session's own start with. */
  | { type: 'remap-left'; file: string; session: string; sets: readonly unknown[] }
  /** #5563: how far a Remap run is, in layers, and the version it saved first. Non-terminal. */
  | { type: 'remap-progress'; done: number; total: number; version: string }
  /** #5563: the matches kept in the file (`remap-saved.ts`): asked for, and sent again before each scan's result and after a run. */
  | { type: 'remap-saved'; saved: RemapSaved }
  /** #5563: a Remap run's end, a verdict in History. `result` is what the page shows; null when it wrote nothing. */
  | { type: 'remap-result'; ok: boolean; headline: string; summary: string; causes: Cause[]; result: RemapShown | null }
  /** #5563: what a scan could read now, while the panel's scope control is on screen (`scan-scope-watch`). */
  | { type: 'scan-scope'; scope: ScanScope }
  /** A PANEL's style-guide run is starting (S11.2): the tables it will draw, in order, every one `waiting`. Posted once,
   *  before the first `style-guide-table`. Not posted for an agent's run: the agent link's sink would count each
   *  of these as a verdict, and Activity already shows an agent's run by its `agent-progress` count (owner decision
   *  Q19). */
  | { type: 'style-guide-tables'; tables: { key: string; title: string; page: string }[] }
  /** One table of the panel's run moved (S11.2): `drawing` before it starts, then `done`, or `failed` with the reason. A
   *  failed table does not stop the run (owner decision P6). Indexes `style-guide-tables`' list. */
  | { type: 'style-guide-table'; index: number; status: Exclude<StyleGuideTableStatus, 'waiting'>; reason?: string }
  /** Result of a `prune` message (#1521) — a preview when `applied` is false, the outcome of the delete
   *  when it is true, told apart by that flag rather than by parsing `summary`. `count` is the number of
   *  items the preview WOULD remove, or the number the apply DID remove. `summary` is the review text
   *  (preview) or the verdict text (applied). A DISTINCT variant from `apply-result` / `component-result`
   *  for the same reason those two are distinct: one kind per fact — a prune preview must not overwrite a
   *  theme write's verdict, and the prune's own confirm dialog reads `count` to decide whether to open. */
  | { type: 'prune-result'; ok: boolean; applied: boolean; count: number; summary: string;
      /** A preview's hash, which its delete echoes (#3697 R6). */
      previewHash?: string;
      /** #4878 (owner decision A): a preview's items by kind, for Clean up's rows. The panel's alone: an agent reads
       *  `prunePlan` and `staleFurniture` instead (`forAgent` drops this). */
      groups?: PruneGroups;
      /** Set on an AGENT's preview (the agent link): show it as a pill, never open the confirm dialog. The
       *  dialog's Confirm would prune against the panel's own knobs, not the input the agent previewed. */
      pillOnly?: boolean }
  /** A write the main thread DECLINED because another write held the file (#1957; file-wide since #3697 R7,
   *  `run-guard.ts`). Not a verdict: the file is untouched and the running write is unaffected, so this
   *  must not land in the operation's verdict slot or settle its run, and it is its own kind for that
   *  reason. `agent` says whose request was declined: an agent's (the agent also gets `busy` in its own
   *  command result), or the panel's own. The Activity drawer adds it to the row's earlier results as
   *  "Refused" (the owner's call). */
  /** #6013: `newer-file`, a write declined because a newer Prism3 wrote the file; `held` is then `cmd`, and nothing runs. */
  | { type: 'refused'; code: 'busy' | 'newer-file'; cmd: WriteCmd; agent: boolean; message: string;
      /** #3697 R7: the write holding the file, which since the one file-wide hold need not be `cmd`. */
      held: WriteCmd }
  /** A component build is UNDERWAY (#684) — posted at every chunk boundary, many times per build.
   *
   *  THE ONLY NON-TERMINAL MESSAGE ON THIS BRIDGE, and the reason it had to exist: `build-components`
   *  used to post exactly one message, at the end. On the first live 648-member build that meant the pill
   *  read a frozen `Building…` for the whole run, then the file stayed unresponsive for **1 min 10 s**
   *  after it said done. Nothing could be posted mid-run because nothing yielded; the executor now chunks
   *  (see `write-components.ts`), and this is what a chunk boundary says.
   *
   *  DISTINCT FROM `component-result` rather than a `progress` field on it, for the reason every other
   *  split on this bridge has: one kind per fact. A progress reading is not a verdict — it has no `ok`,
   *  it is superseded by the next one microseconds later, and the UI shows it in the PENDING state it
   *  already has rather than in a result slot. Folded together, every intermediate reading would land in
   *  the verdict slot and the last one would have to be told apart from a real result by inspecting its
   *  fields.
   *
   *  `phase` is `build` (making members) or `wire` (attaching property references across them) — two
   *  loops over the same member count, so a bare fraction would appear to restart at 0 halfway through a
   *  build that is progressing perfectly. `chunkMs` is what the chunk cost, carried up so a live run can
   *  CALIBRATE the chunk size: the shim has no event loop, so that number cannot be gated and has to be
   *  observed. See `CHUNK` in `write-components.ts`.
   *
   *  `throttled` (#4476, on this reading, `style-guide-progress` and `run-progress`): set once the run's hand-backs read
   *  as throttled by a hidden Figma window (`handBack` in `pace.ts`), so the progress line carries its note. */
  | { type: 'component-progress'; phase: 'build' | 'wire' | 'retry'; done: number; total: number; chunkMs: number; throttled?: true }
  /** A style-guide run is UNDERWAY (#1778) — posted once before the first table (`done: 0`) and after each
   *  table, so the pending pill reads "Drawing table 7 of 22…" while the executor yields to the host between
   *  tables. Its own kind for the `component-progress` reason: a reading is not a verdict, and it must not
   *  land in either action's result slot. `tableMs` is what the last table cost, the live run's calibration
   *  data for the executor's yield spacing (`CELLS_PER_YIELD` in `style-guide.ts`); 0 on the first reading. */
  | { type: 'style-guide-progress'; done: number; total: number; tableMs: number; throttled?: true }
  /** #3170 part 2 (Q3170.1–2 A): how far a run the panel started has got, for the status strip at the panel's foot.
   *  `run`: the read after open (`read`, a page at a time), the panel's in-place update (`update`), or its Apply Theme
   *  (`apply-theme`). `phase`: `check`, the read before the first write (no item yet); `work`, `item` being done, with
   *  `done` of `total` finished before it; `finish`, the run's work items are done (`done` of them), its closing writes
   *  remain. `item`: the def id an update is writing, the stage key Apply Theme is writing (`APPLY_STAGES`), or null.
   *  Posted at every boundary and again at each yield inside one, so the panel hears from a long set. Its own kind for
   *  the `component-progress` reason: a reading is not a verdict. An agent's update or Apply Theme posts it to its own
   *  sink, never to the panel, and the dispatcher streams it over the agent link as progress (#4656).
   *  #3189: also an agent's Capture baseline (`capture`) and Adopt (`adopt`), which the panel never starts: `check`, the
   *  file being read; `work`, the def `item` reached, `done` of `total` before it; `finish`, every def done. */
  /** #6801: `draw`, an update's usage sheets being drawn, `done` of `total` of them, after its `finish`. */
  | { type: 'run-progress'; run: RunProgressKind; phase: 'check' | 'work' | 'finish' | 'draw'; item: string | null; done: number; total: number; throttled?: true; /** #6714: style guides follow this update, so its last set is not the run's last item. */ more?: true }
  /** Boot read-back (#109): whether an existing Prism3 theme in the file passes the contract, plus a
   *  human summary. Informational — the actual knob-rehydration is `restore-input` below.
   *
   *  `present` is #722's addition, and it is a THIRD fact rather than a refinement of `ok`. #721's
   *  three seed outcomes are "not a Prism3 file", "ours, and here is what is in it", and "the
   *  read-back itself failed" — and `ok` alone cannot separate the first from the third, because an
   *  empty file and a broken read both arrive as `ok: false`. The UI would then tell a designer
   *  opening a blank file that something went wrong. Presence is known here (the read-back counted
   *  the variables) and nowhere else, so it travels rather than being inferred from `summary`'s
   *  prose downstream — which would make the wording load-bearing, the same trap the
   *  headline/summary split above exists to avoid. */
  /*  `failed` is how many contract checks failed (0 when the contract holds, the file is unthemed, or the
   *  read threw). It travels for the Activity drawer's short verdict ("2 mismatches", owner decision #3 on
   *  #1956), for the same reason `present` does: a count read out of `summary`'s prose would make the
   *  wording load-bearing. */
  | { type: 'seed-info'; ok: boolean; present: boolean; summary: string; failed: number }
  /** Boot knob-rehydration (#131): the `BrandInput` persisted by the last apply, read back from the
   *  file's shared-data. The UI loads it wholesale so it opens on the persisted brand, not defaults.
   *  Sent only when a trusted blob exists (genuine absence → not sent → UI keeps defaults; a
   *  stored-but-untrusted blob sends `restore-input-error` below instead, never this). */
  /** #5484 (Q-FR4 A): the file holds a brand this person hasn't met on this computer. Sent once, after `restore-input`. */
  | { type: 'file-first-seen' }
  /** #6739: the file's saved brand is another one than this window knows (`moved`), or is its own again. `loadable`: this
   *  build can read it. */
  | { type: 'file-brand'; moved: boolean; loadable: boolean }
  | { type: 'restore-input'; input: BrandInput; /** #6009: what `brand-taken` answers with; none at open. */ sent?: number }
  /** Boot knob-rehydration found NOTHING (#1197): the file's shared-data holds no brand blob at all.
   *
   *  Absence used to be sent as silence — `restoreToUi` posted nothing and the UI kept its defaults —
   *  and that was adequate while the only consumer wanted a brand to load. It is not adequate for a
   *  START MOMENT, which has to know the difference between "no brand in this file" and "the restore
   *  has not arrived yet". Those are the same observation when absence is silent, so the plugin could
   *  only have inferred a fresh file from a timeout, or from `seed-info`'s `present: false` — which is
   *  a statement about VARIABLES in the canvas, a different question (#677/#1184: a file can carry
   *  applied variables and no blob).
   *
   *  Sent exactly when `restore-input` and `restore-input-error` are not, so the three are total over
   *  the read: a brand, a refusal, or nothing. The UI can then decide once, on arrival, with no race
   *  against the independent `seed-info` read. */
  | { type: 'restore-input-empty' }
  /** #2879: the file holds no brand, and the main thread is reading the current page to decide between the start window
   *  and the library home (`file-kind.ts`, at most 1.5 s). Sent only in `restore-input-empty`'s case, before it or
   *  `restore-input-library`, so the UI shows "Reading this file" rather than the studio's placeholder brand. */
  | { type: 'restore-input-reading' }
  /** #2879 (Q485 C): the fourth outcome. The file holds no brand and no Prism3 collection of its own, and the current page
   *  uses a Prism3 library, confirmed by a stamp Prism3 wrote (`file-kind.ts`). Sent INSTEAD of `restore-input-empty`, so
   *  the four are total over the read: a brand, a refusal, a library file, or nothing. */
  | { type: 'restore-input-library'; library: LibraryFile }
  /** Boot knob-rehydration REFUSED (#480): a `BrandInput` blob IS stored in this file's shared-data
   *  but can't be trusted — an old/foreign shape, or a schema version this build doesn't recognize
   *  (e.g. a pre-#341/#415 blob: the old `families.display/text/mono` role names, and a numeric
   *  `displayCeiling` where the current schema expects a rung name — the dangerous case, since a bare
   *  number can silently parse as SOMETHING in the new shape rather than failing to parse at all).
   *  Sent instead of `restore-input` so the UI can surface a clear, user-visible message rather than
   *  either silently keeping defaults (reads as "no theme yet", hiding that a restore failed) or
   *  guessing at the old shape. */
  | { type: 'restore-input-error'; message: string }
  /** The font families this Figma can load (the #113 Figma arm). Pushed once on `ui-ready` — the
   *  list is static for the session, so there is no request/response pair. The shared UI uses it to
   *  drive type-ahead on the typeface input; it is a HINT, not a constraint (a free-typed name
   *  is still accepted, because a brand input is a portable spec and may legitimately name a face
   *  this machine lacks). Never persisted and never part of `BrandInput` — it is an environment fact,
   *  not brand data. Absent on failure: the UI then keeps its plain free-text behavior.
   *
   *  `styles` carries the per-family style count, parallel to `families` by index. It exists because
   *  the UI's font-status column previously probed canvas metrics, which in an iframe with
   *  `networkAccess: none` cannot see a Figma CLOUD font — it reported "Not installed" for a Roboto
   *  this Figma has 36 styles of. Figma's list is authoritative about what a write will load, so the
   *  column reads this instead. Two parallel arrays rather than an array of objects keeps the wire
   *  payload small (34.5 KB of names already) and keeps the older single-array shape readable.
   *  A receiver must treat `styles` as OPTIONAL: it is absent from any host build older than this.
   *  `styleNames` (#3138, Q4 A) is each family's style names, parallel by index, so the UI can name the cuts a family
   *  has; it is OPTIONAL for the same reason. */
  | { type: 'font-list'; families: string[]; styles?: number[]; styleNames?: string[][] }
  /** The agent link's published state (`agent-protocol.ts` `AgentLinkState`): on/off, which transport is
   *  listening, and the last command it ran with its headline. Sent on `ui-ready`, on every switch, and
   *  after every command, so the panel's control always shows what the link is doing. The shared UI body
   *  never reads it — the agent-link control (`agent-link-ui.ts`) is its only consumer. */
  | { type: 'agent-link-state'; state: LinkState }
  /** The desktop bridge's pairing token from `figma.clientStorage`, or null when none is kept (#3204). Sent on `ui-ready`;
   *  the relay connects only after it arrives. Read by the relay (`agent-bridge-relay.ts`) alone. */
  | { type: 'agent-bridge-token'; token: string | null }
  /** Whether the window is the link strip (#2949), after each `minimize-ui` and when turning the link off restores it.
   *  The main thread is the authority, as for the link itself; read by the agent-link control (`agent-link-ui.ts`). */
  | { type: 'ui-minimized'; minimized: boolean }
  /** The chrome theme this person last chose (`set-theme-pref`), read from `clientStorage` on `ui-ready`. Not sent
   *  when nothing was kept: the UI starts on Match Figma. Read by the plugin's UI entry (`ui/entry.ts`), never by the
   *  shared UI body's host messages. */
  | { type: 'theme-pref'; pref: 'figma' | 'light' | 'dark' }
  /** #5484: what `set-preview-lists` kept, on `ui-ready`. Not sent when nothing was kept. Read by the plugin's UI entry. */
  | { type: 'preview-lists'; pages: string[] }
  /** #4864: the add notice's View updates: open Update file. Read by the plugin's UI entry (`ui/entry.ts`), not the shared body. */
  | { type: 'open-update-file' }
  /** #5176: the file's kept History, newest first, and the name this session's runs are kept under, on `ui-ready`. Read by
   *  the plugin's UI entry (`ui/entry.ts`), which hands it to History (`shell/activity.ts`). */
  | { type: 'history-kept'; runs: KeptRun[]; you: string }
  /** The file's Documentation settings (#2909, `doc-settings.ts`): on `ui-ready`, and as the answer to each
   *  `doc-settings-save`, with `error` when the save was refused (the settings are then the file's, unchanged). */
  | { type: 'doc-settings'; settings: DocSettings; error?: string; ok?: false }
  /** #4469: the answer to `manifest-export`: the file's component manifest as JSON to download, or `null` when the file
   *  holds none (no set built or updated since the manifest existed), with `error` when it could not be read. */
  | { type: 'component-manifest'; text: string | null; error?: string }
  /** #5410: every component a usage or a specs sheet can be drawn for, by def id, in the engine's order: Docs' lists. */
  | { type: 'docs-leads'; leads: readonly string[] }
  /** #4882 (PR 11), #7131: what is selected now (`sheet-watch`). Sent again with `edited` once the component has been read. */
  | { type: 'sheet-pick'; pick: SheetPick }
  /** #4808: the answer to `saved-input-request`: the brand the file holds, or `null` when it holds none, with `error`
   *  when the stored blob could not be read (this build does not recognize it). */
  | { type: 'saved-input'; input: BrandInput | null; error?: string; sent?: number }
  /** Q5976.4.5: the work an earlier session kept on this computer for this file, newest first, sent once on `ui-ready`
   *  after the restore's answer. `ok` is false when some of it could not be read. `file` is this
   *  file's name, and `session` begins the keys this session keeps its own work under. */
  | { type: 'kept-edits'; file: string; session: string; ok: boolean; sets: readonly unknown[] }
  /** Q5976.4.5: what the last `keep-edits` kept: everything, all but the file review's scan, or nothing. */
  | { type: 'edits-kept'; kept: 'all' | 'no-review' | 'none' }
  /** The answer to `file-sets-request` (#2909): the def ids whose set the file holds, and whether Set up file has run.
   *  `error` when the file could not be read; then `present` is empty and `setUp` false. */
  /** #6013: `newer`: a newer Prism3 wrote the file, so nothing is due or offered, and `error` says why, in the words to show. */
  | { type: 'file-sets'; present: string[]; setUp: boolean; error?: string; newer?: true;
      /** #5083: the `seq` of the `file-sets-request` this answers. Absent on the host's own reads after open. */
      seq?: number;
      /** #4100: how many Prism3 icons the file holds that nothing builds any more. Absent when none. */
      retired?: number;
      /** #5415: once a cover is added in Docs, that it is to draw or to bring current. Absent otherwise. */
      cover?: 'missing' | 'stale';
      /** #2909 Q2909.8 A: each present set read against the as-built ledger (`as-built-ledger.ts` `dueOf`). */
      due: Record<string, SetDue>;
      /** #3110: read from the root ledger alone at open, before any page loads: the sets it names, not every set the
       *  file holds, and `setUp` unread (false). The full read follows and replaces it. */
      partial?: true;
      /** #3110: one of the host's own reads after open (the ledger's, then the file's), not an answer to the panel's
       *  `file-sets-request`. */
      atOpen?: true;
      /** #3129 Q833 A: the add queue, minus the sets the file holds and the sets the engine cannot build (`add-queue.ts`),
       *  in the order the root lists its keys. */
      queued: string[];
      /** #5510 (owner decision Q-RC11 A): the file has no Arabic type yet, so without Theme each queued right-to-left set
       *  waits. Sent when the brand lists one, or the file holds or queues one. Absent otherwise, and on the ledger's read. */
      noArabicType?: true;
      /** #5510: the right-to-left sets of the brand this was measured against, with what they nest. Without Theme that is the
       *  file's saved brand, which a build reads too, so one it doesn't list waits. Absent when none, and on the ledger's read. */
      rtlSets?: string[];
      /** #3467 (Q3 A, Q4 A): on a full read, what Set up file would build on this file now, by name (`setup-incomplete.ts`):
       *  the `↳ File Components` page, a page-furniture template, or `_Doc-block` once it can be built and Docs keeps a
       *  usage panel or a spec (#5826). Absent when there is none, and on the ledger's read. `setUp` is unchanged by it. */
      setupIncomplete?: string[];
      /** #3137 Q3137.3 A: while usage panels are added in this file (#4809), the present sets that lead a panel family and
       *  have no live panel (`panel-census.ts`), from one search for panel tags in the read that loaded every page. Absent
       *  on the ledger's read at open, which loads no page, and while panels are not added. */
      unpaneled?: string[];
      /** #3137: beside `unpaneled`, how many present sets lead a panel family, the count it is out of. */
      panelLeads?: number;
      /** #4809: while usage panels are not added, how many present sets that lead a family have no panel: the N of Docs'
       *  "Add N panels to file". In place of `unpaneled`, never beside it. */
      addablePanels?: number;
      /** #4876: the components Docs keeps a spec for whose spec is to draw or behind. Absent when none. */
      specs?: string[] }
  /** #3081 Q810 A: the answer to `due-request`, by its `seq`: the sets the file holds (as the last `file-sets` read found
   *  them, or read again after a write), each read against the ledger under the panel's brand, and `theme`: the file does
   *  not hold that brand, so Apply Theme would change it. `error` when the file could not be read. */
  | { type: 'file-due'; seq: number; present: string[]; theme: boolean; due: Record<string, SetDue>; error?: string; queued: string[];
      /** #5198 slice 2: what Theme would change, from the value record Apply Theme last stamped (`theme-record.ts`); null
       *  while `theme` is false and for a file with no whole record. */
      themeDetail?: ThemeDetail | null;
      /** #4472 (Q-AM1): the added brands in the brand the file holds, by slug, so Update file can name each one Theme adds
       *  or stops writing. Absent for a file with no brand this build reads. */
      brands?: string[];
      /** #6017: the fonts the last Theme run lacked, when nothing else makes Theme due. With `theme` false, still
       *  missing here; with it true, here now, and the reason Theme is due. */
      themeFonts?: string[];
      /** #5415: as `file-sets`' `cover`. */
      cover?: 'missing' | 'stale';
      /** #3137: as `file-sets`' `unpaneled`, from the census the last full read made (no page load), and absent while
       *  usage panels are not added (#4809), with `addablePanels` in its place. */
      unpaneled?: string[];
      panelLeads?: number;
      addablePanels?: number;
      /** #4876: the components Docs keeps a spec for whose spec is to draw or behind. Absent when none. */
      specs?: string[] }
  /** #4882: the answer to `docs-state-request`, by its `seq`. `state` is null while a write holds the file (`busy`), and when
   *  the file could not be read (`error`): the panel then keeps the last one it has, or says why. */
  | { type: 'docs-state'; seq: number; state: DocsState | null; busy?: true; error?: string }
  /** #4882: of the layers `select-layers` named, the ones the file no longer holds. Not sent when it holds them all. */
  | { type: 'layers-gone'; ids: string[] }
  /** #678: the variables and styles somebody changed in the theme, beside what the next update writes (`theme-edits.ts`). `null`: nothing in the file says what Prism3 left there. */
  | { type: 'theme-edits'; list: ListedEdit[] | null; /** What a choice made over this list is sent back with; '' for none. */ print?: string; /** Nothing says whose these are: each is a place the update would change, and it waits for a choice. */ unsure?: true; /** How many of them are styles, which an update still writes over. */ styles?: number;
      /** DRAFT, in words: the contrast pairs these colors fail where they are kept. */ contrast?: string }
  /** #7131: the layers `select-layers` named that are in view and selected now. Not sent where none could be, as while a run holds the file. */
  | { type: 'layers-shown'; ids: string[] }
  /** #3137 Q3137.7 A: the answer to `panels-clean`. A preview (`applied` false) gives `drawn`, the live panels, and
   *  `removable`, those still as drawn; a removal gives `removed` and `kept`, the edited panels left. `error` when the
   *  file could not be read or the host refused a removal, and then `ok` is false. */
  | { type: 'panels-clean-result'; of?: 'specs' | 'tables' | 'earlier' | 'cover'; ok: boolean; applied: boolean; drawn: number; removable: number; removed: number; kept: number; error?: string;
      /** #6015: how many a removal tried and could not remove. */ failed?: number;
      /** #6015: `drawn` and `removable` are not a reading: the file could not be counted. */ uncounted?: true;
      /** #5198 slice 4: the removable panels by set: the set's id, its name as the file holds it, and how many panels a
       *  removal takes for it, so Clean up draws one Usage panels row per set. */
      sets?: PanelSet[] }
  /** #3129 Q833 A: the answer to `add-queue`: the queue after the write, read as `file-sets`' `queued` is. `error` when the
   *  write was refused; `queued` is then the queue as the file holds it. */
  | { type: 'add-queue'; queued: string[]; error?: string; ok?: false }
  /** #2956: the answer to `updates-off`: the set and what was asked; `error` when it could not be written. */
  | { type: 'updates-off'; def: string; off: boolean; ok: boolean; error?: string }
  /** #3119: whether the file holds `def`'s set, posted after every Build set (the panel's or an agent's) and when a
   *  `show-set` finds none. The drawer offers "Show the set in Figma" on a bad build only while this says it does. */
  | { type: 'set-in-file'; def: string; inFile: boolean }
  /** #2909 Q2909.8 A: one set's hand edits from the background pass (`handEditsOf`), or the pass's end (`done`). */
  | { type: 'hand-edits'; def: string; members: number; edited: number; /** #6631: as `CheckedSet.edits`. */ edits: string }
  | { type: 'hand-edits'; done: true }
  /** #2909 Q2909.8 A: the scoped full check's answer: each set's counts, and the hash an `update-sets` must echo. `error`
   *  when the check threw; then nothing else is filled. */
  | { type: 'update-check'; seq?: number; previewHash: string; sets: CheckedSet[]; missing: string[]; refused: { def: string; reason: string }[]; error?: string;
      /** #4100: the icons nothing builds any more: the ones an opted-in delete would act on, and the ones it would leave. */
      retire?: { offer: { id: string; name: string }[]; kept: { name: string; why: string }[] };
      /** #5556: the sizes the brand turned off that this file still holds: per set, the ones a ticked removal takes, and a
       *  line for each it keeps. */
      sizes?: SizesOffer;
      /** #6636: what else an update of this file does beside the sets it was asked for, when sets will move to their pages:
       *  how many, and whether "About this library" is redrawn (not on a file with no Cover page). Absent when none move. */
      moves?: { sets: number; about: boolean } }
  /** #3302 Q3302.1–.3 A: how far the scoped check has got, before its answer: `done` sets of `total` checked, `next` the
   *  set being checked now (null when none is), and `set` the one just checked, as its own preview reads (the answer may
   *  still change its line, once every set's moves are worked out). The first, `done` 0, once every set is found. */
  | { type: 'update-check-progress'; seq?: number; done: number; total: number; next: string | null; set?: CheckedSet }
  /** The result of an `agent-command` — the protocol's own envelope, relayed to the bridge unchanged. */
  | { type: 'agent-result'; result: AgentResult }
  /** A build's progress reading while an agent command runs, streamed to the bridge (#684's reading). */
  /** `item` (#5823): the set an agent's update is on, for the panel alone: the bridge is sent `progress`, as before. */
  | { type: 'agent-progress'; id: string; progress: AgentProgress; item?: string; /** #6714: a Stop now would skip nothing; `usage`, because usage sheets are being drawn. */ last?: true | 'usage' }
  /** A console line printed while an agent command runs, streamed to the bridge. */
  | { type: 'agent-log'; id: string; line: string }
  /** An agent command has started, and has finished (UI redesign S11): what lets the panel's Activity
   *  drawer show it running and mark its result as the agent's. Sent for every valid command, `status`
   *  included; the panel decides which have an operation to show. `finished` follows the command's
   *  terminal verdict, and is sent even when its handler threw and posted none. `def` names the set a
   *  `build-components` builds (#2087), so the panel can record its verdict against that set. */
  // #2368: `busy` marks a command that writes the file, so the bar shows it running until its result is written.
  | { type: 'agent-started'; id: string; cmd: AgentCmd; apply?: true; def?: string; busy?: true }
  | { type: 'agent-finished'; id: string; cmd: AgentCmd };

/** Narrow a discriminated union by its `type` tag — the payload a handler actually receives. */
export type OfType<U extends { type: string }, T extends U['type']> = Extract<U, { type: T }>;

/** Exhaustiveness guard: a `default:` branch calling this is a COMPILE error if a union
 *  variant is left unhandled — so a new message type can't be silently dropped. */
export const assertNever = (x: never): never => {
  throw new Error(`Unhandled message variant: ${JSON.stringify(x)}`);
};
