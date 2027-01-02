/**
 * Prism3 web dashboard (docs/08 §7 B3, docs/09).
 *
 * The FIRST rendering host over the engine core. It imports the SAME pure modules
 * the Figma plugin will (`theme`, `levers`, `preview`, `resolve-preview`, `color`,
 * `ramp`) and renders from the shared contracts:
 *   1. the theming knobs — from the lever manifest (`levers.ts`)
 *   2. a live component preview + per-mode contrast overlay — from `previewSpec`
 *      resolved through `resolvePreview(theme)`
 *   3. the generated palette ramps — straight off `brandTheme(input).palettes`
 *
 * The shell is a FOUR-STAGE build order (primitives → semantic → type → form),
 * mirroring how a theme actually composes: primitives first, then the semantic
 * roles that alias them, then type, then form. Stage 1 (Brand primitives) is the
 * bespoke redesign — a scalable brand-color list, a tunable neutral cast with a
 * Derive⇄Pin toggle (surfacing the engine's `neutral.anchor`), and the generated
 * ramps shown as labeled specimens. Later stages render their lever groups + the
 * live preview/overlay. Colour-axis edits re-resolve the engine and repaint only the
 * volatile region (ramps or preview), so knob focus is never lost; a failed brand
 * combination is caught and surfaced with the last-good render preserved.
 */
import { brandTheme, type BrandInput, fitSrgb, hex, oklchToRgb, resolveAllModes, toDesignMd, buildTree, subNode, type TreeNode, ENGINE_VERSION, webThemeHandoff, shadcnFiles, tailwindFiles, brandSlug, type WebThemeFile } from '@prism3/engine';
import { packaged, type NamedText } from './zip';
import { componentSpecsFileNames, downloadComponentSpecs } from './state/component-specs-export';
import { exportState, forgetFailed, runExport } from './state/export-run';
import { hostCommit, type CheckedSetView, type HostCommit, type ThemeEditChoice } from './write-adapter';
import { AGENT_OP, initialHostSession, reduce, topicsFor, brandEffectFor, type HostSession, type OpKey } from './state/host-session';
import type { PruneHold, SetResult, StyleGuideOptions } from '../../plugin/src/messages';
import type { HostFonts } from './ui/fonts';
import { choice, selectField } from './ui/lever-kit';
import { afterFrame } from './ui/next-task';
import { TOK_ALIAS, tokenText, valueAt } from './state/token-value';
import { mountFrame, type Frame } from './shell/frame';
import { isNewPage, pageOfTab, type PageKey } from './shell/pages';
import { gripGlyph, unmarked } from './shell/dom';
import { caret } from './preview/sections/kit';
import { putStart, setStartAdding, startAgentWorks, startHoldsWork, startSummaryMoved, startAgentMoved, startHostMessage, startInUse, startChosen, startFileMoved, startHasSteps, startWork, watchStart, type StartLend } from './shell/start-area';
import { scopeHostMessage, type ScopeLend } from './shell/scan-scope';
import { remapHostMessage, remapShowing, remapThemed } from './shell/remap';
import { fileBrands } from './state/mode-label';
import { brandNames, lastChange, type SummaryRead } from './state/start-summary';
import type { DrawAsk } from './state/specs-pick';
import type { SheetAsk } from '../../plugin/src/component-sheet-model';
import { badgeParts, badgeSum } from './state/update-file';
import { activitySteps, fileHistory, onRunsKeptHere, runsKeptHere, kindOf, ENDING_COPY, OP_TITLE, ROW_TITLE, runningRows, type ActivityLend, type ActivityReading, type OpReading, type UpdateReading } from './shell/activity';
import { startSaid, startEnded, startStepOf, NOTHING_DONE, stepsShown, type StartDone, type StartRead } from './state/start-steps';
import { starterToAdd } from './state/starter-set';
import { agentLinkOff, agentNotAwaited, agentOpensUpdates } from './shell/start-agent';
import { openUpdateFile, updatesShown, type AgentRunView, type UpdateFileLend } from './shell/update-file';
import type { ReportLend } from './shell/report';
import type { CollisionsLend } from './shell/collisions';
import type { BrandMovedLend } from './shell/brand-moved';
import { withEarlier } from './state/collisions';
import { migrateStoredInput } from './state/legacy-input';
import type { StatusLend } from './state/status-strip';
import { agentHeard, coverHeard, heard, readHeard, startStripRun, stepEnded, stripVerdict, stripView, withReading, withThrottleNote, rowState, elapsed, lastMoved, STRIP_COPY, type StripAgent, type StripRead, type StripRun } from './state/status-strip';
import type { DocumentationLend } from './shell/documentation';
import { UPDATE_COPY, blockedOut, leftOutOf, brandFor, choicesHeld, DUE_DEBOUNCE_MS, editsKeptIn, looseIn, seenOf, endsRun, startUpdate, statusesOf, unshownBreaks, STEP_TITLE, stepDone, stepOf, stopUpdate, themeDueOf, type RunNow, type StepKey, type StepResult, type DroppedChoice, type UpdateRun, docsMissed, stepFailed } from './state/update-file';
import { DOCS_ROW_COPY, bySheet, docsDue, docsLines, sheetsBy, type DocsLast } from './state/docs-page';
import type { DocsOutput, DocsState } from '../../plugin/src/messages';
import { guidesDrawOptions, guidesRunOf, readSaved, recordAfter } from './state/style-guides';
import type { BarActions, BarView, ExportRow, ExportView } from './shell/bar';
import { errorStrip, type ErrorStrip } from './shell/notices';
// The error line's one Layout fix (owner Q189 A, #2146). The write stays in the Layout domain: `main.ts` makes none.
import { firstBreakpointFix } from './domains/layout';
// The start window (UI redesign S12) and what it shares with the brand menu's import: one check for every paste and
// every file, with the error naming its line (owner decision S7).
import { HOME_COPY, libraryTitle, type HomeView } from './shell/home';
import {
  BLANK_BRAND, guardText, unreadGuardText, storedInput,
} from './state/start-input';
// The Style guide's shared color sections and the helpers they draw with (UI redesign S4a, owner decision Q5):
// Color › Surfaces & fills draws the same five sections from the same modules.
import {
  SG_SURFACES, ground as sharedGround, oppositeOf, palSection, sgContext, type SgRole,
} from './preview/sections/kit';
import {
  COLOR_SECTIONS, disabledSection, interactiveSection, typeSampleSection, radiusSampleSection, RADIUS_SAMPLE, SAMPLE_SHADOW,
} from './preview/sections/index';
// The component catalog, which the set build asks whether a set can be built (UI redesign S8.2: the Components page
// itself lists it, from `preview/components.ts`; the Button options moved to `domains/components.ts`).
import { componentCatalog, readRtlListedFrom } from './state/component-catalog';
import { rtlChosen, rtlListed } from './state/languages-input';
import { currentOf, failedOf, cutAfter, positionOf, record, runCauses, runVerdict, RUN_COPY, startRun, stopRun, type BuildRun, type RunKind } from './state/build-queue';
import { usageSheetsOf } from './state/docs-page';
import { CAUSE_WHAT } from '../../plugin/src/causes';
import { AGENT_RUN_WORDS } from '../../plugin/src/agent-run-notice';
import { STOPPABLE } from '../../plugin/src/agent-stop';
import { displayNameOf, entryOf } from './state/component-groups';
// The brand's Control shape, for the Style guide's radius sample (UI redesign S7, owner decision D18 B).
import { brandControlShape } from './state/shape-input';
import { shownName } from './state/brand-input';
import { BRANDS_COPY, fileHasBrand, removeBrand } from './state/file-brands';
import { stillOffered, undoHint, type UndoLoad } from './state/undo-load';
import { engineRefusal } from './state/engine-takes';
import { briefFile, savedFile, type Saver } from './saving';
import { leaveGuard, type LeaveGuard } from './state/leave-guard';
import { lineOf, message, type Message, type MessageId } from './state/messages';
import { canvasWords } from './state/update-file';
import { canReset, savedFrom } from './state/reset-brand';
import { createKeptBook, offersOf, openable, type KeptWork, type Offer } from './state/kept-work';
// The Elevation and Motion writes moved to `state/depth-motion-input.ts` (UI redesign S9.1), and every Elevation and
// Motion control to `domains/depth.ts` (S9.2); the Type writes to `state/type-input.ts` and every Type control to
// `domains/type.ts` (S6.1 to S6.3). Nothing here writes either any more.
import {
  needsOverwriteConfirm, replaceAsks, isSaved, isUnrecoverable, editCount, isDirty, provenanceOf,
  type Origin,
} from './provenance';
import {
  ARTIFACTS, DTCG_SETTINGS, METADATA_OPTION, exportGroups, defaultSettings, visibleSettings, exportDtcg, exportFileNames, exportPreview, filesCap,
  type ArtifactId, type SettingsState, type ExportSource,
} from './export-settings';
// The BrandInput session — the working input, the resolved theme, the last-good rule, the viewed mode
// and page — lives in a DOM-free module so a Node test can import it (#896). Its `let`s are live
// bindings here: read freely, reassigned only through its setters.
import {
  BRANDS, brandState, provenance, bootProvenance, theme, lastGoodInput, rp, currentMode, lastError, page,
  firstRun, setCurrentMode, ensureThemeFresh, loadInput, restoreInput, stashForLoad, resetToSaved, clearOrigin, setPage,
  subscribe, invalidate, refusals, postedInput, sessionBrandWords, putInput, editWithUndo,
  type Mode,
  bringModeNames, earlierModeNames, modesPosted, dropTypedNames,
} from './state/store';
import { brandWords, mergeWords } from './state/report';

// The session starts in `entry.ts` (#896): it reads the web's persisted brand, picks the origin, and
// hands both to the store's `initSession` before anything renders. `firstRun`, the start screen's
// gate, is the store's reading of that origin.

// The start paths' brands ("Start blank", a color's seed) moved to `state/start-input.ts` with the start window (S12).

const MODE_LABEL: Record<string, string> = { light: 'Light', dark: 'Dark', 'hc-light': 'HC light', 'hc-dark': 'HC dark', wireframe: 'Wireframe' };
/** The error strip (`shell/notices.ts`, UI redesign S13.1), minted with the `error` surface on every view. */
let globalErr: ErrorStrip | null = null;
/** Keep the global error bar honest after every rebuild. `lastError` is set by `rebuild()`'s catch and
 *  means "the live edit did not resolve; you are looking at the last good theme" — a state the user must
 *  be told about wherever they are, not only on the page that happens to render it.
 *
 *  The second clause is inherited from the Color-page bar this replaced (#772). That bar said "showing
 *  the last valid palettes", which was the useful half the global copy was missing: without it the
 *  message says an edit failed and leaves open whether what is on screen is the failed state. It is
 *  true on every page, so it is said on every page — folding the duplicate in was not allowed to lose
 *  what the duplicate knew. */
/** A message on its card (#5484 step 7), or none of `ids`: the ones that can stand in that place. */
/** #5484 (Q-FR4 A): the card that points at Start's summary. PUT ONCE: its own Dismiss and its ten seconds end it, and
 *  putting it again, or under new words, would bring it back. Opening Start, or a brand from elsewhere, takes it away. */
const summaryCard = (): void => {
  if (page === 'start' || provenance.origin.kind !== 'file') { if (page === 'start') pointAtStart = false; frame?.cards.drop('file-set-up'); return; }
  const read = pointAtStart && frame ? summaryRead() : null;
  if (!read) return;
  pointAtStart = false;
  // Somebody whose own name is in the file's History is no newcomer to it, on whichever computer.
  if ((fileHistory()?.runs ?? []).some((r) => r.by === fileHistory()?.you)) return;
  onCard(message('file-set-up', [brandNames(read.brands)], () => setPage('start')), 'file-set-up');
};
/** The card is settled with the strip, and again as the file, the brand or the page moves. */
const syncSummaryCard = (): void => { if (globalErr?.node.isConnected) summaryCard(); };
const onCard = (m: Message | null, ...ids: readonly MessageId[]): void => {
  for (const id of ids) if (id !== m?.id) frame?.cards.drop(id);
  if (m) frame?.cards.put(m);
};
/** #6310: the card an agent's brand leaves: it opened in place of Start, it waits on Start, or it replaced a pick. */
const agentCards = (): void => {
  // The way back is Reset's, and ends where Reset's does: at the next edit or load.
  const n = agentNote && (!agentNote.keep || agentNote.keep === undoLoad) ? agentNote : null;
  onCard(agentBrandWaits() ? message('agent-brand-waits', [shownName(heldRestore!)], openHeldBrand)
    : n?.keep ? message('agent-brand-replaced', [n.name, n.keep.name], () => { undoLastLoad(); keepOnBar(); })
    : n ? message('agent-brand-set', [n.name]) : null,
  'agent-brand-set', 'agent-brand-waits', 'agent-brand-replaced');
};
const toStart = (): void => { setPage('start'); document.querySelector<HTMLElement>('[data-p3="rail-start"]')?.focus(); };
/** Whether the work is being kept (#5484 step 7), on a card of its own beside whatever else is true: in the browser, or, in the
 *  plugin, on this computer. */
const syncSaving = (): void => {
  if (PRISM3_HOST === 'figma') {
    // Q5976.4.5: this computer isn't keeping the unsaved work, or not all of it.
    const kept = keptNow !== 'all' && unsavedWork() ? keptNow : 'all';
    onCard(kept === 'none' ? message('work-not-kept', [], firstRun() ? undefined : exportDesignMd) : kept === 'no-review' ? message('review-not-kept', [], toStart) : null, 'work-not-kept', 'review-not-kept');
    return;
  }
  // #6055: another tab saved since, so this one has stopped. #6060: the last write was not kept (site data blocked, or no space left).
  const now = saving?.state();
  onCard(now === 'other-tab' ? message('other-tab-saved', [], openOtherTabs, keepThisTabs) : now === 'off' ? message('not-saving', [], exportDesignMd) : null, 'other-tab-saved', 'not-saving');
};
/** The refusals told so far: one more, and a dismissed card comes back, since the person tried again. */
let refusalsSaid = 0;
/** An edit the engine refused, and a Reset that moved a gradient's color, each on a card (#5484 step 7). A file's brand that
 *  can't be opened is the last engine error too, and has its own. */
const syncRefused = (): void => {
  const why = restoreFailure ? null : lastError;
  // Owner Q189 A (#2146): a brand that arrives starting above 0px gets a one-click fix.
  const fix = firstBreakpointFix(why);
  onCard(why === null ? null : fix ? message('first-breakpoint-refused', [why], fix) : message('change-refused', [why]), 'change-refused', 'first-breakpoint-refused');
  if (why !== null && refusals !== refusalsSaid) for (const id of ['change-refused', 'first-breakpoint-refused'] as const) frame?.cards.recall(id);
  refusalsSaid = refusals;
  // #4472: it goes with the next edit, as Undo reset does.
  const fell = restoreFailure ? undefined : undoLoad?.fell;
  onCard(fell ? message('reset-gradients', [fell], () => undoLastLoad(), () => { if (undoLoad) undoLoad = { ...undoLoad, fell: undefined }; syncErrorBar(); }) : null, 'reset-gradients');
};
/** The file's own brand held back, and work kept on this computer, each on a card (#5484 step 7; #3697 R9, Q5976.4.5). None
 *  while the file's brand can't be opened, and none but the question itself while a replacement waits on its answer. */
const syncOffers = (): void => {
  if (PRISM3_HOST === 'figma') {
    const quiet = !!restoreFailure || (!!heldRestore && pendingLoad?.origin.kind === 'file');
    onCard(heldRestore && !quiet && !agentBrandWaits() ? message('file-brand-held', [], takeHeldRestore) : null, 'file-brand-held');
    const gone = quiet ? null : book.discarded();
    onCard(gone ? message('kept-work-discarded', [gone], () => { book.undoDiscard(); offersMoved(); }, () => { book.closeDiscarded(); offersMoved(); }) : null, 'kept-work-discarded');
    // Once the file has said what it holds.
    const o = quiet ? undefined : offerNow();
    if (o) showOffer(o); else onCard(null, 'kept-work', 'kept-work-cant-open');
    onCard(notRead && !quiet ? message('kept-work-unread', [], () => { notRead = false; syncErrorBar(); }) : null, 'kept-work-unread');
  }
};
/** An offer whose card was dismissed comes back where a brand is chosen or written. */
const recallOffers = (): void => { if (PRISM3_HOST === 'figma') for (const id of ['file-brand-held', 'kept-work', 'kept-work-cant-open'] as const) frame?.cards.recall(id); };
const syncErrorBar = (): void => {
  // THE INVARIANT, STATED WHERE IT CAN BE VIOLATED (#772): an engine error must never be held with no
  // surface rendering it. That is #388 in one line, and checking it here catches every route to it —
  // the bar not mounted, mounted into a view that was then replaced, or a root view put on screen
  // outside `mountView`. `isConnected`, not a null check: a detached node is a surface that shows
  // nothing while still satisfying every reference to it. Reports rather than throws, for the reason
  // `chromedWorkspace` gives; the smoke suite's zero-console-errors assertion makes it fatal in CI.
  if (!globalErr?.node.isConnected) {
    if (lastError) console.error(`the 'error' chrome surface is not mounted in this view, so an engine error is going unreported: ${lastError} (#772)`);
    return;
  }
  // The strip hides with `hidden`, not an inline `display`: the chrome carries no runtime inline values (`test:chrome`).
  // A refused RESTORE is not a change that didn't apply, and what is on screen is not the designer's last
  // theme but the boot demo (#1989). So it says whose brand failed, and why the two writes are off.
  // #4222 (owner A): an engine refusal is written for whoever edits the design.md, so the line is the strip's own frame
  // and the refusal sits behind Details; the host's own words for an unreadable blob stay on the line.
  // #5484: every message is the list's (`state/messages.ts`); here only which one shows, and what its buttons do.
  if (PRISM3_HOST === 'figma') agentCards();
  // The file's brand is the plugin's alone, and so are its messages.
  // On a card since step 7, and the strip says nothing else about a brand that isn't the file's until one loads.
  if (PRISM3_HOST === 'figma') onCard(restoreFailure && message(restoreFailure.kind === 'unreadable' ? 'file-brand-unreadable' : 'file-brand-refused', [restoreFailure.reason], toStart), 'file-brand-refused', 'file-brand-unreadable');
  syncSaving();
  if (PRISM3_HOST === 'figma') summaryCard();
  syncRefused();
  // #4206: a stored brand migrated at load says what changed, until it is dismissed, a brand loads, or a Theme write lands.
  onCard(migratedNote, 'file-brand-updated', 'saved-brand-updated', 'imported-brand-updated');
  syncOffers();
  if (PRISM3_HOST === 'figma' && restoreFailure) globalErr.show(null);
  // #3697 Q-R9.1 A: the offer taken over unsaved edits stages the load, and the usual replace confirm takes the offer's
  // place: the same sentence and the same two buttons the brand menu draws, under the same hooks.
  else if (PRISM3_HOST === 'figma' && (heldRestore || fileBrandSent) && pendingLoad?.origin.kind === 'file') globalErr.show(overwriteConfirm(pendingLoad));
  // #6739: the file's brand changed while this panel was open. Not over a held boot read, whose card already offers the file's.
  // With no brand chosen yet (Q6), none of theirs is on screen to speak of.
  else if (PRISM3_HOST === 'figma' && fileBrandMoved && !heldRestore) globalErr.show(!fileBrandMoved.loadable ? message('file-brand-moved-unread', [firstRun()]) : message(firstRun() ? 'file-brand-first' : 'file-brand-moved', [], loadMovedBrand));
  else globalErr.show(null);
  syncChromeHeight();   // the bar lives in the chrome; showing it moves everything sticky below
};

// ---- scoped styles: the class-name law (#770) --------------------------------
//
// THE DEFECT THIS REPLACES A GATE FOR. Four defects in one session shared one shape — a class token
// minted for one surface silently matching a rule authored for another, invisible at the mint site
// and findable only by looking at a render. `.pfield.slider` picked up a standalone
// `.slider{margin-top:16px}` 70 lines away, and that 16px WAS the palette row's label misalignment
// in full; three alignment fixes could not touch it because it was never an alignment problem
// (#464). `.psl-range` lost to `.range{margin-top:10px}` on source order at equal specificity,
// inflating a grid row 33px → 44px. `.seg` added chrome the `select` beside it had no equivalent of
// (#484). The repo's answer was `lint-classes.mjs`: scan the source for elements carrying two classes
// that each own a top-level rule, and fail until a human allowlists the pairing. It worked, and #544
// found three blind spots in it — but a gate that polices a collision is a workaround for an
// architecture that permits one. This is the architecture that does not.
//
// THE LAW, in one sentence: EVERY CLASS NAME BELONGS TO EXACTLY ONE SCOPE — the text before its first
// dash, or the whole name — AND AN ELEMENT'S CLASS LIST LIVES IN ONE SCOPE, plus a small shared
// vocabulary that provably cannot carry a rule on its own.
//
// It is enforced in two independent places, neither of which is a lint step that can be dropped from
// CI (which is exactly what this change did to `lint-classes.mjs`, so the distinction is the point):
//
//   1. MINT SIDE — the type of `el`'s class argument. `Scoped<T>` resolves to `never` when T's tokens
//      do not share one scope, so `el('div', 'pfield slider')` is a COMPILE error, caught by
//      `npm run -w @prism3/studio typecheck`. Deliberate cross-scope composition is spelled `mix(...)`
//      at the mint site — the review `ALLOWED` used to force from 8,000 lines away, now written where
//      the composition happens and required by the compiler rather than by a reviewer's diligence.
//      `checkScope` repeats the check at runtime for class strings the type system sees only as
//      `string` (template literals, values threaded through helpers) — the hole a type-level rule
//      always has, closed rather than documented.
//   2. STYLESHEET SIDE — `installStyles` below, which is the only path by which `styles.css` becomes
//      CSS. It refuses a stylesheet where a SHARED token (a STATE or a UTILITY) keys a top-level rule
//      on its own.
//
// WHY THOSE TWO TOGETHER CLOSE IT. A rule can only reach an element through a class the element
// carries. By (1) an element's tokens are one scope's members plus shared tokens. A scope member
// `s-x` is spelled with its scope, so the rule it matches is that scope's, by name. A shared token
// cannot match a single-class rule at all, because by (2) no such rule may exist for one — it can
// only appear in a COMPOUND selector (`.pfield.slider`), which requires the anchor to be present and
// therefore can never act on an element of another scope. So there is no spelling of "this token
// silently picked up someone else's rule". The two shared lists cannot be abused to reopen it either:
// putting a scope head into STATES makes its own rule illegal under (2), and leaving it out makes the
// mint a type error under (1). Both doors, not one.
//
// WHAT REMAINS REPRESENTABLE, stated plainly rather than left for the next reader to discover:
// `mix('pfield', 'slider')` reproduces the original bug exactly. That is deliberate — genuine
// composition exists (the export dialog reusing `.seg`, a token pill flagged by the style guide) and
// pretending otherwise would just push it into a template literal. What is closed is the SILENCE: the
// composition is now named at the point of use, in the same expression that creates the element, and
// there is no way to not name it.

/** A class name's scope: everything before its first dash, or the whole name. */
type Stem<T extends string> = T extends `${infer A}-${string}` ? A : T;

/** Composable utilities — classes meant to be worn by anything, so they are exempt from the one-scope
 *  rule. Both carry TYPE treatment only; `installStyles` re-derives that invariant from the shipped
 *  stylesheet rather than trusting this comment (the #544 lesson, kept). Keep this list at two. */
const UTILITIES = ['mono', 'faint'] as const;
/** State and modifier classes — the other half of the shared vocabulary. Every one of these owns NO
 *  top-level rule of its own; each appears only in a compound (`.tpw-mark.yes`), which
 *  is what makes them safe to wear alongside any scope: a compound cannot fire without its anchor.
 *  `installStyles` enforces exactly that, so this list cannot silently grow a name that carries a
 *  declaration. Adding a name here whose rule keys on it alone fails at boot. */
const STATES = [
  'active', 'authored', 'bad', 'cap', 'cs-nudge', 'cur', 'dark', 'derived', 'disabled',
  'fill', 'fixed', 'inline', 'mtbl-spec', 'no', 'none', 'note', 'ok',
  'on', 'open', 'pin', 'primary', 'set', 'sg-inv', 'sg-l', 'sg-r', 'sg-t', 'show-hex',
  'slider', 'sm', 'stuck', 'unbound', 'unknown', 'warn', 'yes', 'zero',
] as const;
type Utility = (typeof UTILITIES)[number];
type State = (typeof STATES)[number];
/** The shared vocabulary — wearable with any scope. */
type Free = Utility | State;

/** True when every token of T is in scope S or is a shared token; false at the first that is neither. */
type AllInScope<S extends string, T extends string> =
  T extends `${infer A} ${infer R}`
    ? (A extends S | `${S}-${string}` | Free ? AllInScope<S, R> : false)
    : (T extends S | `${S}-${string}` | Free ? true : false);
/** The scope a class list is anchored to: the scope of its first token that is NOT a shared one.
 *  Mirrors `checkScope`'s runtime choice of anchor exactly, so `'mtbl-name mono'` and `'mono mtbl-name'`
 *  are the same statement to both halves of the law. */
type Anchor<T extends string> =
  T extends `${infer A} ${infer R}`
    ? (A extends Free ? Anchor<R> : Stem<A>)
    : (T extends Free ? T : Stem<T>);
/** A class list anchored to one scope — T itself when the law holds, `never` when it does not, which
 *  is what makes a cross-scope mint a compile error at the call site rather than a lint finding. */
type Scoped<T extends string> = AllInScope<Anchor<T>, T> extends true ? T : never;

/** A deliberately cross-scope class list. Distinct from `string` so it is visible in the source and
 *  at every site that accepts one; `el` takes it in place of a `Scoped<T>` literal. */
type Mix = { readonly cls: string };
/** Declare a cross-scope composition. Every argument names a scope this element deliberately joins —
 *  the reviewed-pairing decision `lint-classes.mjs`'s `ALLOWED` used to hold, moved to the one place
 *  that can see the surrounding layout. Write the reason beside the call, not in a list elsewhere. */
const mix = (...parts: string[]): Mix => ({ cls: parts.filter(Boolean).join(' ') });

const FREE: ReadonlySet<string> = new Set<string>([...UTILITIES, ...STATES]);
const scopeOf = (token: string): string => (token.includes('-') ? token.slice(0, token.indexOf('-')) : token);
/** The runtime half of the mint law — same rule as `Scoped<T>`, applied to class strings the type
 *  system only ever sees as `string`. Throws rather than warns: a cross-scope mint is the defect this
 *  whole section exists to make unreachable, and a warning is a thing a render can survive. */
const checkScope = (cls: string): string => {
  const toks = cls.split(/\s+/).filter(Boolean);
  const anchor = toks.find((t) => !FREE.has(t));
  if (anchor) {
    const s = scopeOf(anchor);
    const off = toks.filter((t) => !FREE.has(t) && t !== s && !t.startsWith(`${s}-`));
    if (off.length) {
      throw new Error(
        `apps/studio: class list "${cls}" spans scopes — '${anchor}' is scope '${s}', but ${off.map((t) => `'${t}'`).join(', ')} ` +
          'is not. One element, one scope (#770). If the composition is intended, say so with mix().',
      );
    }
  }
  return cls;
};

// ---- DOM helpers -----------------------------------------------------------
const el = <T extends string = string>(tag: string, cls?: (T & Scoped<T>) | Mix, text?: string): HTMLElement => {
  const n = document.createElement(tag);
  if (cls) n.className = typeof cls === 'string' ? checkScope(cls) : cls.cls;
  if (text !== undefined) n.textContent = text;
  return n;
};
/** A stable test hook: `data-p3="<role>"`. The browser suites (`test:smoke`, and the plugin's `test:verdict`
 *  and `test:start`) find elements by this attribute rather than by class or visible copy, so a restyle or
 *  a rename does not move what they locate. The value names the element's ROLE in kebab-case and stays
 *  fixed across a redesign. No style rule keys on it, and state stays on the shared STATES classes. */
const hook = <E extends Element>(n: E, role: string): E => { n.setAttribute('data-p3', role); return n; };

// ---- control kit — the reusable vocabulary every knob + select is built from ----------------------
// Small structural primitives shared by renderControl and the bespoke editors, so a control (or a whole
// screen in the IA reorg) composes from these rather than re-deriving the `knob` scaffold and the
// `<option>` boilerplate each time. Purely structural — they produce exactly the nodes the hand-rolled
// versions did; behaviour and styling are unchanged.
/** An `<option>` with value/text and optional pre-selection — replaces the per-site opt/optE/mkOpt closures. */
const optionEl = (value: string, text: string, selected = false): HTMLOptionElement => {
  const o = document.createElement('option');
  o.value = value; o.textContent = text; if (selected) o.selected = true;
  return o;
};
/** The resolvable DTCG path for a colour role, for every pill that shows one. One tier, one rule.
 *
 *  This used to be a TIER LOOKUP, and it is worth knowing why it is not one any more, because a pill is
 *  a path a developer copies and a wrong one resolves to nothing. #1013 split `color.*` in two: a
 *  POINTER tier holding the short name for each of the 130 non-inverse roles, and a VALUE tier at
 *  `color.appearance.*` where the 113 inverse-band roles existed ONLY. So the right path depended on
 *  which side of that split a role fell, and this function asked `surfaceRows` — the one derivation both
 *  materialisations read — rather than pattern-matching `inverse` locally, so a pill could not disagree
 *  with the emitted tree.
 *
 *  #1148 collapsed the two tiers into one `color`, which gives every role the short name and leaves no
 *  membership question to ask. The lookup is gone rather than kept returning true for everything: a
 *  predicate that cannot say no is not a check (`docs/34` shape 9). */
// `colorPath` lives in `preview/sections/kit.ts` (UI redesign S4a), shared with the Style guide's sections.

/** A token-path chip (doc 24 C4) — the small mono pill that shows a DTCG/role path.
 *
 *  A long path ELIDES FROM THE LEFT instead of wrapping to two lines (#289): the CSS gives the pill
 *  `direction:rtl`, which moves where `text-overflow:ellipsis` bites to the start, so
 *  `color.inverse.background.primary` renders as `…erse.background.primary`.
 *
 *  Why not the obvious right-truncation: these paths share long prefixes and differ only in the tail.
 *  `color.foreground.brand` and `color.foreground.brand-subtle` — or the six
 *  `color.inverse.interactive.destructive.{text,fill}.{rest,hover,pressed}`, whose first 38
 *  characters are identical — all collapse to the SAME visual stub if you cut from the right. The
 *  discriminating information lives at the end, so that is the end worth keeping. The cost is that the
 *  namespace prefix is the part hidden when space is tight; `title` and (on style-guide pills) the
 *  hover bubble both carry the full path, and the emitted path itself is unchanged, which is what
 *  doc-26's namespace rule is actually about.
 *
 *  The path stays a SINGLE text node and the elision is purely visual — only where `text-overflow`
 *  bites does the rendered text truncate — which is what keeps a text selection exact: today's pill
 *  is one text node, so anything that split it would REGRESS copy/paste. Two earlier attempts did
 *  exactly that: `inline-flex` head+tail laid out correctly but flex items are blockified, so a
 *  selection came back as `color\n.background.primary`; switching to `inline-block` with the tail's
 *  width reserved in `ch` fixed the newline but the head's `max-width:100%` resolved against the
 *  pill's own shrink-to-fit width — circular — which collapsed the head to nothing on 181 of 198
 *  pills. Both measured, not reasoned about. `title` carries the full path for the elided case.
 *
 *  This mints the pill ALONE. `tokenPillBadged` (same file) is what callers want: it pairs the pill with the
 *  `inverse` badge (#1147) where the path needs one. The two are split because the two callers that rebuild the
 *  pill's children — `tokenPillWrapping` and `sgPill` — must hold the pill itself, not a wrapper. */
// `tokenPillSpan` lives in `preview/sections/kit.ts` (UI redesign S4a).
/** True when a path's discriminator is the `inverse` group (#1141) — matched as a whole SEGMENT, so a
 *  role that merely contains the letters (`brand-inverse-subtle`, were one ever minted) is not one. */
// `isInversePath` lives in `preview/sections/kit.ts` (UI redesign S4a).
/** Pair a pill with an `inverse` badge when its path carries that group, and return it unchanged when
 *  it does not (#1147).
 *
 *  THE BADGE IS A SIBLING, AND THAT IS THE WHOLE POINT. `.tpill` elides from the LEFT, so the elided
 *  end is the shared namespace prefix — a design that assumes the discriminator lives in the TAIL, and
 *  a correct assumption until #1141 moved the inverse marker to a LEADING `inverse.` group. Measured on
 *  `ba3e0cf`: all 113 inverse roles have a non-inverse twin differing ONLY by that segment, so once a
 *  pill is narrow enough to elide, `color.inverse.background.primary` and `color.background.primary`
 *  both render `…background.primary`. Two tokens, one rendering, in a tool whose job is telling you
 *  which token you are looking at.
 *
 *  Anything INSIDE the pill would be subject to the same ellipsis, so the badge sits outside its
 *  overflow box. And it is a sibling rather than a segment of the pill's text for the reason
 *  `tokenPillSpan`'s note above documents at length: the pill is ONE text node, two earlier attempts to split it
 *  regressed copy/paste, and a path copied out of a pill still has to be the path. `.tpill`'s own text
 *  node is untouched here. */
// `withInverseBadge` lives in `preview/sections/kit.ts` (UI redesign S4a).
// The COMMIT host (docs/22 #110) — distinct from the preview: "materialise this theme".
// On web it's inert (the export bar downloads); in the Figma plugin it posts the BrandInput to
// the main thread (→ #108 applyWritePlan) and receives the #109 read-back seed summary on boot.
export const commit = hostCommit();
/** Everything the host has told this UI, and where each host action stands: one value, whose fields and
 *  their rationale live in `state/host-session.ts` (F3). A host message changes it only through `reduce`
 *  there; the UI's own actions below (a button going pending, a pill opening its detail) reassign it
 *  whole through `setHost`. */
let host: HostSession = initialHostSession();
const setHost = (patch: Partial<HostSession>): void => { host = { ...host, ...patch }; };
// Host → UI notifications: the #109 read-back seed summary, and the #131 knob-rehydration (the
// persisted BrandInput). restore-input loads the brand wholesale (loadBrand rebuilds + re-renders),
// so re-opening a themed Figma file boots on that brand instead of the default. `entry.ts` subscribes
// this after the whole module has evaluated, and it only fires async (after ui-ready), so every
// const it reaches below is defined.
//
// The state change is `reduce`, what changed is `topicsFor` and what it does to the brand session is
// `brandEffectFor` — all pure and unit-tested (`test-host-session.ts`). This function runs the brand
// effect, then invalidates the topics in order. IT NAMES NO PAINTER (UI redesign P2): each surface that
// reads host state subscribes to its topic beside its own painter — search `subscribe('host` and
// `subscribe('fonts'`. The `Repaint` tag switch that stood here is gone; #1845 was the proof it could
// lose a case silently, and `apps/plugin/test-build-verdict.mjs` now reads every topic's surface back.
/** The host's fonts, for a renderer whose own `host` names its element (#3138: the Style guide's type sample). */
const hostFonts = (): HostFonts => host;
/** #2075 S2 (Q-SR1 A, #2853 Q7 A): whether the open file holds a Prism3 theme, as the restore answered it; `null` until
 *  it has. Start offers "From this Figma file" only on a file that holds none. A file this panel applied a theme to holds
 *  one from then on. */
let fileThemed: boolean | null = null;
/** The scope control's host (#5563), for Start and Remap. */
const scopeLend: ScopeLend = { watch: (on) => commit.watchScope(on), select: (id) => commit.selectFrame(id),
  held: () => PRISM3_HOST === 'figma' && (!!updateRun || !!host.agentWrite || applyBusy() || fileSetupBusy() || !!ownWriteView()) };
/** START'S STEPS (#5484, Q-FR1 A). What this window's runs added to the file while Start's steps were the file's, and the origin
 *  of the brand loaded here last: in a file that already holds a theme that brand isn't in the file, so Start stays as it was. */
let startDone: StartDone = NOTHING_DONE;
/** Whether Start's steps draw all of a run. One that does more, such as specs or the cover, keeps the run rail and its toast
 *  on Start too, since no step shows it or stops it. `startDrewLast` is the same of the run that ended last, for its toast. */
const startDrawsAll = (run: Pick<UpdateRun, 'steps'>): boolean => run.steps.every((k) => startStepOf(k) !== null);
let startDrewLast = true;
let startLoaded: typeof provenance.origin | null = null;
const startRead = (): StartRead => {
  const f = host.fileSets, c = componentCatalog(), k = updateRun ? startStepOf(stepOf(updateRun)) : null, now = k ? runNowOf() : null;
  const mine = k ? updateRun!.steps.filter((s) => startStepOf(s) === k) : [];
  const part = now?.fill?.total ? Math.min(now.fill.done / now.fill.total, 1) : 0;
  return {
    origin: provenance.origin, name: shownName(brandState), color: hex(oklchToRgb(brandState.primary)), themed: fileThemed === true, present: f && !f.error ? f.present.length : null,
    total: c?.length ?? 0, done: startDone,
    running: k && now ? { step: k, line: now.line ?? '', clock: now.clock, stopping: updateRun!.stopping, stop: updateFileLend.read().stopLabel() ?? 'Stop',
      // #7206: in setting the file up, Stop has something to stop only while a step of the run comes after it and Theme.
      last: k === 'setup' ? !updateRun!.steps.some((s) => startStepOf(s) !== 'setup') : !!updateFileLend.read().stopLast(),
      ...(k === 'sets' ? { at: now.built.length + part, of: Math.max(run?.ids.length ?? 1, 1) } : { at: mine.filter((s) => updateRun!.results.some((r) => r.step === s)).length + part, of: mine.length }) } : null,
    off: updateRun ? null : writeOff() ?? (host.agentWrite ? UPDATE_COPY.agentWaits : null),
  };
};
/** Whether the file in this window is one Start's steps are for. */
const startWaits = (): boolean => !firstRun() && !(fileThemed && startLoaded === provenance.origin) && stepsShown({ themed: fileThemed === true, present: host.fileSets && !host.fileSets.error ? host.fileSets.present.length : null, done: startDone });
/** Start's lend (#2075 S2): the scan, Theme, the working brand and the downloads. */
/** #5484: the file has a brand this person hadn't met here (`file-first-seen`); the card points at Start until it's been. */
let pointAtStart = false;
/** The brands the file's saved input holds, the main one first. */
const savedBrands = (saved: BrandInput): string[] => fileBrands([...(saved.modes ?? ['light', 'dark', 'hc-light', 'hc-dark']), ...(saved.customModes ?? []).map((c) => c.name)], saved.customModes, shownName(saved)).map((b) => b.name);
/** A set-up file's summary: the brand on screen came from the file, and the file has been read. What it names and draws is
 *  what the file holds (`lastApplied`), never an edit the file hasn't got. */
const summaryRead = (): SummaryRead | null => {
  const f = host.fileSets, c = componentCatalog(), saved = lastApplied;
  if (firstRun() || fileThemed !== true || provenance.origin.kind !== 'file' || !saved || !f || f.error || !c) return null;
  const u = updateFileLend.read(), history = fileHistory();
  return { brands: savedBrands(saved), color: hex(oklchToRgb(saved.primary)), present: f.present.length, total: c.length,
    due: !u.liveDue || u.counting ? null : u.liveDue.error ? 'unread' : badgeSum(badgeParts(u.catalog, u.fileSets, u.liveDue, u.queue, u.guides)),
    last: lastChange(history?.runs ?? [], history?.you ?? '', runsKeptHere()) };
};
const startLend = (): StartLend => ({
  noted: (notes, look) => { noteUpdated(message('imported-brand-updated', [notes, look], closeMigratedNote)); syncErrorBar(); },
  ...(PRISM3_HOST === 'figma' ? { summary: { read: summaryRead, saved: () => lastApplied ?? brandState, openComponents: () => setPage('components') } } : {}),
  host: commit.isFigma ? 'figma' : 'web',
  themed: () => fileThemed,
  scan: (scope) => commit.scanFile(scope),
  stopScan: () => commit.stopScan(),
  scope: scopeLend,
  openTheme: () => setPage(pageOfTab('brand')),
  // "Use these" (Q-SR11 A): the confirmed draft as the working brand, with Undo load, as any load is; it opens Theme.
  use: (input) => loadReplacing(input, { kind: 'import', label: input.id }),
  download,
  // #5345: the start dialog's sources, now Start's. The same guard and load the dialog ran.
  // #6160: a file brand that never loaded is asked about first, whatever stands on screen in its place.
  guardFor: (c, adding) => (PRISM3_HOST === 'figma' && restoreFailure && restoreFailure.kind !== 'unresolved' ? unreadGuardText(originLabel(c.origin, 'arriving'))
    : replaceAsks(brandState, provenance, lastApplied, adding)
    ? guardText(shownName(brandState), originLabel(c.origin, 'arriving'), editCount(brandState, provenance.baseline), isSaved(brandState, lastApplied), standingUndo()?.name)
    : null),
  open: () => !firstRun(),
  current: () => brandState,
  put: (input) => { putInput(input); barChanged(); },
  ...(PRISM3_HOST === 'figma' ? { agent: { read: () => host.agentSeen, connect: (on) => { linkPressed(on); commit.setAgentLink(on); }, openList: () => commit.openAgentApps() } } : {}),
  ...(PRISM3_HOST === 'figma' ? { steps: {
    shown: startWaits,
    read: startRead,
    setUp: () => updateFileLend.run(['setup', 'theme'], [], null),
    addStarter: () => { const c = componentCatalog(); updateFileLend.run(['sets'], c ? starterToAdd(c, host.fileSets?.present ?? []) : [], null); },
    stop: () => updateFileLend.stop(),
    openColor: () => setPage(pageOfTab('color')),
    openComponents: () => setPage('components'),
    openUpdates: openUpdateFile,
  } } : {}),
  load: (c, adding) => {
    // The first choice on an empty file leaves Start for the page the studio would have opened on (the dialog's close).
    const first = firstRun();
    home = null;
    loadReplacing(c.input, c.origin, adding);
    startDone = NOTHING_DONE;
    // Q-FR1 A (#5484): in the plugin the next step is on Start, so the person stays, their focus on it.
    if (PRISM3_HOST === 'figma' && startWaits()) { pageBeforeStart = null; setPage('start'); if (startChosen()) return; }
    if (first && pageBeforeStart) { setPage(pageBeforeStart); pageBeforeStart = null; }
    // As the dialog's close did (#4216): focus goes to the brand switcher, which names the brand just loaded.
    focusBar();
  },
});
const focusBar = (): void => frame?.barMain.querySelector<HTMLElement>('[data-p3="brand-switcher"]')?.focus();
/** The same, only when what had focus is gone (#6310). */
const keepOnBar = (): void => { if (!document.activeElement || document.activeElement === document.body) focusBar(); };
/** #6310: the agent's commands that set up a file. Start waits for one of these, and for no other write: a layer edit, or an
 *  `update-file` or `style-guide`, which work only on a file already set up. */
const SETS_UP: ReadonlySet<string> = new Set(['file-setup', 'apply-theme', 'build-components']);
if (PRISM3_HOST === 'figma') for (const t of ['host', 'host:run', 'host:update', 'host:components', 'host:filesetup', 'host:progress', 'brand', 'identity'] as const) subscribe(t, startFileMoved);
/** #5083: the file's last read asked for. The host can answer two in either order, and each measures against the brand it was
 *  asked with, so an answer to an earlier one is passed over: the last one asked is the one the panel shows. */
let setsSeq = 0;
const askFileSets = (theme: boolean): void => commit.requestFileSets(panelBrand(theme), ++setsSeq);
/** The same for the update's check, whose answer carries the hash a run sends: an earlier one's is never this one's. */
let checkSeq = 0;
const askCheck = (defs: readonly string[], theme: boolean): void => commit.requestUpdateCheck(defs, panelBrand(theme), ++checkSeq);
if (PRISM3_HOST === 'figma') for (const t of ['host', 'host:run', 'host:update', 'host:components', 'brand', 'identity', 'page'] as const) subscribe(t, () => { startAgentMoved(); startSummaryMoved(); syncSummaryCard(); });
if (PRISM3_HOST === 'figma') onRunsKeptHere(() => startSummaryMoved());
export const handleHostMessage: Parameters<HostCommit['onHostMessage']>[0] = (raw) => {
  if (raw.kind === 'file-sets' && raw.seq !== undefined && raw.seq !== setsSeq) return;
  if ((raw.kind === 'update-check' || raw.kind === 'update-check-progress') && raw.seq !== undefined && raw.seq !== checkSeq) return;
  // #4206 (owner A): a brand stored before a validation tightened is migrated to the shape the engine takes now, before
  // `reduce` checks it, and a card says what changed once it loads. A current brand comes through untouched.
  if (raw.kind === 'file-first-seen') { pointAtStart = true; syncErrorBar(); return; }
  if (PRISM3_HOST === 'figma' && raw.kind === 'file-brand') {
    fileBrandMoved = raw.moved ? { loadable: raw.loadable } : null;
    // The file holds this window's brand again, so a replacement still waiting has nothing to bring.
    if (!raw.moved && fileBrandSent) { fileBrandSent = 0; if (pendingLoad?.origin.kind === 'file') { pendingLoad = null; barChanged(); } }
    syncErrorBar();
    return;
  }
  const mg = raw.kind === 'restore-input' ? migrateStoredInput(raw.input) : null;
  const migrated = PRISM3_HOST === 'figma' && mg?.notes.length ? message('file-brand-updated', [mg.notes, !!mg.look], () => closeMigratedNote()) : null;
  const m: typeof raw = mg && raw.kind === 'restore-input' && mg.input !== raw.input ? { ...raw, input: mg.input } : raw;   // a repair with nothing to say still counts (#4165)
  const prev = host;
  host = reduce(prev, m);
  if (PRISM3_HOST === 'figma') startAgentWorks(!!host.agentWrite && SETS_UP.has(host.agentWrite.cmd));   // #6310 (Q-ST2 A)
  // #6310 (Q-AG3 B): the one time Updates opens by itself, for a person who began from Start's card.
  if (PRISM3_HOST === 'figma' && m.kind === 'agent-started' && m.writes && SETS_UP.has(m.cmd) && agentOpensUpdates()) openWhenNotTyping();
  if (PRISM3_HOST === 'figma' && m.kind === 'agent-link-state' && !m.state.on) { turnedOff = false; agentLinkOff(); }
  // #2879: any answer to the restore ends "Reading this file"; the library answer opens its home below.
  if (home?.kind === 'reading' && (m.kind === 'restore-input' || m.kind === 'restore-input-error' || m.kind === 'restore-input-empty' || m.kind === 'restore-input-library')) home = null;
  // #4469: Export manifest's answer, downloaded as it lands. DRAFT file name, for owner approval.
  if (m.kind === 'component-manifest' && m.text) download(MANIFEST_FILE, m.text, 'application/json');
  // #2075 S2: Start's scan goes to Start; the restore's answer says whether the file holds a Prism3 theme (Q-SR1 A).
  if (m.kind === 'scan-progress' || m.kind === 'scan-result' || m.kind === 'scan-error') startHostMessage(m);
  if (PRISM3_HOST === 'figma' && m.kind === 'scan-scope') scopeHostMessage(m.scope);
  if (PRISM3_HOST === 'figma' && typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && (m.kind === 'layer-scan-progress' || m.kind === 'layer-scan-result' || m.kind === 'layer-scan-error' || m.kind === 'layer-scan-changed' || m.kind === 'remap-left' || m.kind === 'remap-progress' || m.kind === 'remap-saved' || m.kind === 'remap-result' || m.kind === 'refused')) remapHostMessage(m);
  // A library file holds no theme of its own (#2879): its variables are the library's, so Start offers the file scan.
  // #5484: what a write added, for Start's finished step; read before the theme's own arrival below ends the first of them.
  if (PRISM3_HOST === 'figma' && startWaits()) {
    if (m.kind === 'file-setup-result' && m.pages) startDone = { ...startDone, pages: startDone.pages + m.pages };
    if (m.kind === 'apply-result' && m.added) startDone = { ...startDone, variables: startDone.variables + m.added.variables, styles: startDone.styles + m.added.styles };
  }
  if (m.kind === 'restore-input' || m.kind === 'restore-input-error') fileThemed = true;
  else if (m.kind === 'restore-input-empty' || m.kind === 'restore-input-library') fileThemed = false;
  else if (m.kind === 'apply-result' && m.ok) {
    fileThemed = true; startLoaded = null;
    // #7094: whatever Undo reset or Undo load still offers after a write isn't what was written. Not told by id: every
    // brand started from a color is `untitled`.
    if (undoLoad) unwritten = undoLoad;
  }
  if (PRISM3_HOST === 'figma' && typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) remapThemed();
  // #4808: the file's brand, read for a Reset still waiting: reset to it, or, when the file holds none this build takes,
  // to the last load.
  if (m.kind === 'saved-input' && fileBrandAsked) {
    const saved = savedFrom(m.input);
    fileBrandAsked = false;
    if (saved) takeMovedBrand(saved, m.sent ?? 0);
    else { fileBrandMoved = { loadable: false }; syncErrorBar(); }   // one this build can't take: the line, without Load
  }
  else if (m.kind === 'saved-input' && resetAsked) {
    const saved = savedFrom(m.input), load = loadAsked;
    resetAsked = loadAsked = false;
    // #6009: "Load the file's brand", when this build can't take it: the choice again, without Load. Never the last load.
    if (load && !saved) { setHost({ brandMoved: { loadable: false } }); hostChanged(); } else { resetWith(saved); resetSent = saved && !lastError && m.sent ? m.sent : 0; if (resetSent) commit.postBrandTaken(resetSent); }
  }
  // Q5976.4.5: the work kept on this computer for this file, and whether the last keep was kept.
  if (PRISM3_HOST === 'figma' && m.kind === 'kept-edits') { keptRead = m; notRead = !m.ok; }
  if (PRISM3_HOST === 'figma' && m.kind === 'edits-kept') { keptNow = m.kept; syncErrorBar(); }
  // #2700: a set's result while a multi-set run is out posts the next set, before this message's topics fire.
  if (m.kind === 'component-result' && prev.componentState === 'pending') runAfterResult(m, prev.componentDef);
  // #3128: a set the run posted that the host refused gets no verdict, so the run ends on the refusal.
  if (m.kind === 'refused' && !m.agent && AGENT_OP[m.cmd] === 'components') runRefused(m.message);
  // #3170 part 2: the status strip hears the run, and the read after open, before the step can end.
  if (PRISM3_HOST === 'figma') stripHears(m);
  // #6419: the run's first version is the one that brings back everything it changed.
  if (m.kind === 'version-saved' && updateRun && activityRun && !activityRun.version) activityRun = { ...activityRun, version: m.title };
  // Whether Update file's run was out before this message, which may end it.
  const runWasOut = !!updateRun;
  // #2909: Update file's run moves to its next step on the verdict of the one out, before this message's topics fire.
  if (PRISM3_HOST === 'figma') advanceUpdate(m, prev);
  // #6804: a Theme written since the run that stopped at it, on a collision's choice, was applied after all.
  if (m.kind === 'apply-result' && m.ok && updateStopped?.step === 'theme') updateStopped = null;
  // #3081 Q810 A: a write's verdict, or a fresh read of the file's sets, may change what Update file would change.
  // #6713: Theme's own write moves what is due as a brand change does, so an open Queue takes the count that covers it.
  // #6725: and so does an agent's write, which ends for the panel with `agent-finished` alone.
  if (m.kind === 'apply-result' || (m.kind === 'agent-finished' && prev.agentWrite?.id === m.id)) brandMoved(); else if (DUE_AFTER.has(m.kind)) recountDue();
  // #7203: a write can leave a table behind its variables, and the catalog held says how the file stood before it. The drawer
  // reads it as it opens and on Check again, so one left open after Theme listed no style guides while Docs did.
  if (commit.isFigma && host.styleGuideCatalog && !updateRun && (m.kind === 'apply-result' || (m.kind === 'agent-finished' && prev.agentWrite?.id === m.id))) commit.requestStyleGuideCatalog();
  // #5411: style guides just set to None, or a clean-up answered: the host reads again which tables Clean up offers.
  if (commit.isFigma && guidesNone() && (m.kind === 'style-guide-cleanup-result' || (m.kind === 'doc-settings' && readSaved(prev.docSettings?.styleGuide)?.choice !== 'none'))) commit.requestStyleGuideCatalog();
  // #2956: "Turn off updates" / "Turn updates back on" answered, written or not: Update file reads the file again, against
  // the brand its Theme tick picked when asked, and its checklist redraws in place from that answer.
  if (PRISM3_HOST === 'figma' && m.kind === 'updates-off') askFileSets(updatesOffTheme);
  // #6562: a Set up file outside Update file's run (an agent's) changes whether the count holds it, which only the file's
  // read says. Update file's own run reads the file as it ends.
  if (PRISM3_HOST === 'figma' && m.kind === 'file-setup-result' && !runWasOut) askFileSets(false);
  const effect = brandEffectFor(m, prev, host);
  // #3697 R9: a Theme write that landed stores the panel's brand in the file, so the held one is no longer the file's.
  // #4206: once a Theme write lands, the file holds the migrated brand, so the note has nothing left to ask.
  if (m.kind === 'apply-result') { modesLanded?.(m.modes ?? null); modesLanded = null; if (m.ok && applyPosted) { lastApplied = applyPosted; if (PRISM3_HOST === 'figma') book.wrote(applyFrom); barChanged(); } applyPosted = null; }
  // #6310: an agent's write posts its own `apply-result` too, after the brand it sent. Only the panel's write ends the card.
  const ownWrite = !host.agentWrite;
  if ((migratedNote || (agentNote && ownWrite)) && m.kind === 'apply-result' && m.ok) { migratedNote = null; if (ownWrite) agentNote = null; syncErrorBar(); }
  if (heldRestore && ownWrite && m.kind === 'apply-result' && m.ok) {
    heldRestore = null;
    if (pendingLoad?.origin.kind === 'file') pendingLoad = null;   // its confirm goes with the offer it stood for
    barChanged(); syncErrorBar();
  }
  // Origin `file`: this brand IS what the Figma file holds, so it is what a reset returns to and what
  // dirtiness is measured against (#722).
  // #1989: a restore the engine refuses in RESOLUTION leaves `lastGoodInput` on the boot demo, so Apply and
  // Prune go off until a brand resolves (`restoreFailure`). `loadBrand` renders once, before this can know
  // the outcome, so a refusal renders again with the writes off and the bar saying why.
  // #3697 R9 (the owner's A): THE FILE'S BRAND ARRIVING AFTER THE DESIGNER HAS ACTED. The boot read is asynchronous and the
  // UI is live before it lands, as for the start moment below. If the designer has already chosen a brand (provenance is
  // no longer boot's, by identity) or edited the placeholder, the file's brand would replace their work: it is held
  // instead (`heldRestore`), and the strip offers to load it. Only the boot read is held: a restore the host sends later
  // (#3394's override sync, which it sends only while the panel's brand is the one it wrote) still loads.
  // #6009: and held too, when it lands on an edit the host has not heard of yet: no recount since. One waiting for another reason, a run's end, holds nothing.
  // #6631: a later restore of the brand already on screen (#3394's override sync) is not another brand.
  const sameBrand = bootRestoreSeen && m.kind === 'restore-input' && (m.input as BrandInput | null)?.id === brandState.id;
  // #6310: a brand the host sends by number is an agent's. What was typed or picked on Start is read before `lastApplied`
  // below takes the arriving brand as the saved one.
  const byAgent = m.kind === 'restore-input' && !!m.sent;
  const typedOnStart = byAgent && firstRun() && startInUse();
  const pickedOnStart = byAgent && effect === 'loadBrand' && !firstRun() && provenance !== bootProvenance && provenance.origin.kind !== 'file'
    && !isDirty(brandState, provenance) && !isSaved(brandState, lastApplied);
  const late = effect === 'loadBrand' && m.kind === 'restore-input' && (typedOnStart || (bootRestoreSeen ? dueCovers > dueSeq && canReset(brandState, provenance, lastApplied) : userActed()));
  if (m.kind === 'restore-input' || m.kind === 'restore-input-empty' || m.kind === 'restore-input-error' || m.kind === 'restore-input-library') bootRestoreSeen = true;
  // #4808: before any Apply in this session, the last save is the brand the file already stores (the owner's decision:
  // the plugin's last save is the input stored in the file). Taken as Reset takes the host's answer (`savedFrom`), so a
  // brand the engine refuses is no last save and Reset falls back to the last load. Held or loaded, it is the file's.
  // The bar's Reset tile is drawn all the time (owner decision B), so a seed repaints it: a held read changes no brand.
  if (m.kind === 'restore-input' && (effect === 'loadBrand' || late)) { lastApplied = savedFrom(m.input); barChanged(); }
  if (late) { heldRestore = storedInput(structuredClone(m.input)); heldMigrated = migrated; heldSent = m.sent ?? 0; heldForStart = typedOnStart; heldByAgent = byAgent && (!sameBrand || agentBrandAt === provenance); hostChanged(); syncErrorBar(); }
  else if (effect === 'loadBrand' && m.kind === 'restore-input') {
    heldRestore = null; heldMigrated = null;
    const offStart = byAgent && firstRun();
    // #6614 (owner B): the pick is kept for the way back, and stays kept while the agent's brands replace each other untouched.
    const carry = byAgent && agentNote?.keep && agentNote.keep === undoLoad ? agentNote.keep : null;
    const keep = pickedOnStart ? stashForLoad(shownName(brandState), true) : carry;
    // The same brand sent again (an override, #3394) is still whoever's it was; a new one by number is the agent's.
    const wasAgents = agentBrandAt === provenance;
    loadBrand(storedInput(m.input), { kind: 'file' }, !sameBrand);
    if (byAgent && !lastError && (!sameBrand || wasAgents)) agentBrandAt = provenance;
    if (!lastError && (offStart || keep)) {
      // Reset's Undo takes it back, so nothing an earlier reset left goes with it: not the right-to-left sets it took out of
      // the queue (#6776), nor a file brand that didn't open before this one arrived.
      if (keep) { undoLoad = keep; undoBy = 'reset'; resetSent = m.sent!; resetTook = []; undoFailure = null; barChanged(); }
      agentNote = { name: shownName(brandState), keep };
      syncErrorBar();
    }
    if (m.sent && !lastError) commit.postBrandTaken(m.sent);   // #6009
    if (lastError) { restoreFailure = { kind: 'unresolved', reason: lastError, brand: failedBrandOf(brandState) }; build(); }
    else if (migrated) { noteUpdated(migrated); syncErrorBar(); }
  }
  // #1994: the two restores that load nothing. `reduce` dropped a blob `brandTheme` refuses with no effect,
  // so its reason is read again here; an unreadable one arrives as the host's own message. Only while
  // nothing has been chosen (the #1197 guard below, by identity): once a designer has picked a brand, the
  // writes post THAT brand, not the demo, and turning them off would be wrong.
  const unchosen = provenance === bootProvenance;
  if (unchosen && m.kind === 'restore-input' && effect !== 'loadBrand') {
    let reason: string | null = null;
    try { brandTheme(m.input as BrandInput); } catch (e) { reason = (e as Error).message; }
    // Updates, open over "Checking the file…", is drawn again: the build doesn't reach it, and the host may send nothing it isn't asked for.
    if (reason !== null) { restoreFailure = { kind: 'rejected', reason, brand: failedBrandOf(m.input) }; build(); updateChanged(); }
  }
  if (unchosen && m.kind === 'restore-input-error') { restoreFailure = { kind: 'unreadable', reason: m.message, brand: null }; build(); }
  // #1197 — THE PLUGIN'S FRESH-FILE START MOMENT. The web reaches this state in `bootBrand`, which
  // can read localStorage synchronously and so knows at boot that nothing is stored. The plugin
  // cannot: the file's brand arrives asynchronously from the host, so boot has to pick a placeholder
  // and `example/<BOOT_BRAND>` is the honest one until the host answers (#721 state 2). This message is
  // the host answering "nothing", and it is the only moment at which `none` becomes true.
  //
  // GUARDED ON THE BOOT PROVENANCE BY IDENTITY, not on `firstRun()` and not on its value. Between
  // `ui-ready` and this message a designer can already have picked an example or uploaded a
  // design.md — the UI is live, not blocked on the host — and dropping them onto a start screen
  // would discard a choice they just made. `loadBrand` assigns a new provenance for every one of
  // those paths, so this identity check is exactly "nothing has been chosen yet".
  //
  // THE INVARIANT THIS RESTS ON (#1200): provenance is only ever REASSIGNED, never mutated in place.
  // Mutate it and identity survives while the meaning changes — the value would still be right and
  // this guard would discard a chosen brand again. It is enforced, not just stated: the fields are
  // `readonly` and `provenanceOf` deep-freezes what it returns, asserted in `test-provenance.ts`.
  //
  // The value-based version of this guard was written first and was WRONG: boot's placeholder origin
  // was `example/aurora` (the boot brand then; `BOOT_BRAND` now), so "origin is example/aurora and
  // nothing is dirty" also read true straight after a designer clicked the aurora chip. A late empty-restore then threw away the brand they had
  // just picked. Caught by the scenario in `test-start-screen.mjs` that posts the message after a
  // chip click, which is the only reason it is not still in here.
  else if (effect === 'startFresh' && provenance === bootProvenance) { clearOrigin(); build(); }
  // #2879 (Q485 C): the same start moment, under the same guard, for a file that uses a Prism3 library and holds no tokens
  // of its own: the library home opens in place of the start window. And while the host reads the page to decide,
  // "Reading this file" stands in for the studio's placeholder brand. Neither loads or writes a brand.
  else if (effect === 'libraryHome' && provenance === bootProvenance && m.kind === 'restore-input-library') {
    home = { kind: 'library', library: m.library };
    clearOrigin();
    build();
  } else if (effect === 'readFile' && provenance === bootProvenance) { home = { kind: 'reading' }; build(); }
  if (PRISM3_HOST === 'figma' && keptRead && bootRestoreSeen && !keepReady) { keepReady = true; book.hear(offersOf(keptRead.sets), keptRead.session); offersMoved(); }
  for (const t of topicsFor(m, prev, host)) invalidate(t);
};

// `palSection` lives in `preview/sections/kit.ts` (UI redesign S4a), shared with the Style guide's sections.

// A labeled control column.
const pfield = (label: string, control: HTMLElement): HTMLElement => {
  const f = el('div', 'pfield');
  f.append(el('span', 'pfk', label), control);
  return f;
};

// ===========================================================================
// Generic lever controls + the bespoke editors the focused pages compose from
// ===========================================================================

// `renderControl`, the generic lever knob, went in UI redesign S8.2 with its last caller (the Button options, now the
// levers kit's chips and slider on Components, `domains/components.ts`). The descriptor it read
// (`describeControl`, #1675) went in #2487 PR 6, since no page read it.

// The per-mode `modeLevers` read/write helpers — `getModeLever`, `setModeLever`, `pruneModeLevers` —
// live in `state/store.ts`, with the prune-to-byte-identical invariant they exist to keep.

// `renderPerModeSelect` and `PER_MODE_SELECTS`, the per-mode "Auto — follows global" selects for radius softness,
// density and tempo, are gone: S7 moved radius and density to Shape and S9.2 tempo to Depth & motion, where each
// control edits the previewed mode (Q22).

// ---- Preview segments (docs/23 §7) ----------------------------------------
// The Preview destination has three views behind a segmented switcher: the style guide (roles composed
// in-context), the all-modes contract master table, and a category-grouped token list. All read the
// mode picked in the global header for their per-mode columns/rendering.

// #5095 S2: the all-modes contract table that Inspect › Contrast lent (`renderPreviewContracts`) is gone. Color ›
// Contrast's All pairs view lists the same contracts on its Component pairs tab (S1, `preview/contrast-views.ts`).

// Token list — the resolved token set, grouped by category, value(s) per mode where they vary.
/** `target` (#5095 S2): the row a Color › Contrast link asked for, marked and made focusable so the Tokens area can
 *  scroll to it and move focus there. */
const tokenTableEl = (rows: Array<{ name: string; cells: Array<HTMLElement | string> }>, cols: string[], target: string | null = null): HTMLElement => {
  // `toktable` left-aligns the value columns (a swatch+hex / px value reads best flush-left) — the
  // shared `.ctable .mcol` centring is right for the contrast table's dot+ratio, wrong here.
  // the token list IS a contract table; toktable adds only column sizing
  const table = el('table', mix('ctable', 'toktable'));
  const thead = el('tr'); thead.append(el('th', undefined, 'Token'));
  for (const c of cols) thead.append(el('th', 'mcol', c));
  table.append(thead);
  for (const r of rows) {
    // The name may break after a dot, where the narrow panel lets it wrap (`styles.css`, #5484).
    const name = el('td', 'pair mono');
    r.name.split(/(?<=\.)/).forEach((part, i) => { if (i) name.append(el('wbr')); name.append(part); });
    const tr = el('tr'); tr.append(name);
    if (r.name === target) { hook(tr, 'token-row-target'); tr.tabIndex = -1; tr.classList.add('tok-target'); }
    for (const c of r.cells) { const td = el('td', 'mcol'); if (typeof c === 'string') td.textContent = c; else td.append(c); tr.append(td); }
    table.append(tr);
  }
  return table;
};
// The token list walks the SAME DTCG tree `exportTokens` downloads (`buildTree(theme).tree`), so what you
// see IS what you'd export — and a full tree walk shows EVERY token, not the preview-bound subset (#263).
// Each top-level category under the brand root becomes a `.psec`; leaves render by `$type`.
type TokLeaf = { path: string; node: TreeNode };
/** Collect every leaf under `node` (a leaf has `$type`; groups are plain objects; `$`-keys are metadata),
 *  as dotted paths RELATIVE to the category root. Mirrors the generator's own walker (tree.ts). */
const collectLeaves = (node: TreeNode, prefix: string, out: TokLeaf[]): void => {
  if (!node || typeof node !== 'object') return;
  if (node.$type !== undefined) { out.push({ path: prefix, node }); return; }
  for (const [k, v] of Object.entries(node)) if (!k.startsWith('$')) collectLeaves(v, prefix ? `${prefix}.${k}` : k, out);
};
// ── Preview → Token list, split on the primitive/semantic tier line (#267 pattern) ──────────────
// Typography carried this split first (#272, via `.pvseg`); this generalises it. Two defects forced
// it, and each is invisible until the tiers are apart: PRIMITIVES HAVE NO MODES, so the four mode
// columns rendered four identical cells for all 142 palette steps; and a semantic's resolved value is
// only half of it — which token it ALIASES is the editable relationship, and only 10 of 151 colour
// roles alias the same target in every mode (aurora; harbor: 9), so the alias has to live INSIDE each
// mode cell rather than in one shared column.
type TokTier = 'primitive' | 'semantic';
let tokTier: TokTier = 'primitive';
let tokShow: 'both' | 'alias' | 'value' = 'both';
let tokPath: 'full' | 'short' = 'full';
let tokCat = '';

/** Tier by SHAPE, not a hardcoded category list — a token added later lands in the right tab on its
 *  own. One carve-out: a typography COMPOSITE holds an object of aliases rather than an alias string,
 *  so the shape rule alone would file it as primitive. Doc 26 puts the full type ramp under
 *  Typography's *Styles* tier, and a composed style is the least primitive thing in the system. */
const tokTierOf = (node: TreeNode): TokTier =>
  node.$type === 'typography' ? 'semantic'
    : (typeof node.$value === 'string' && TOK_ALIAS.test(node.$value)) ? 'semantic' : 'primitive';

/** A typography composite's parts, in composite order, labeled for the stacked alias cell. */
const COMPOSITE_PART: Record<string, string> = {
  fontFamily: 'Family', fontSize: 'Size', fontWeight: 'Weight', lineHeight: 'Leading', letterSpacing: 'Tracking',
};
/** `repaint` redraws the list after one of its own controls changes: the Tokens area's (#5095 S2; Inspect's body until
 *  then), which lends its own. `target` (#5095 S2): a token as Color › Contrast's links name it, a color role
 *  (`foreground.warning`) or a palette step (`neutral.050`). The list opens on its tier and category, and marks its row. */
const renderPreviewTokens = (host: HTMLElement, repaint: () => void, target: string | null = null): void => {
  ensureThemeFresh();                   // #1196 — the live token list shows the same namespace the export would emit
  const tree = buildTree(theme).tree;
  const root = (tree.$extensions?.prism3?.root as string) ?? Object.keys(tree).find((k) => !k.startsWith('$'))!;
  const brand = tree[root] as TreeNode;
  const modes = rp.modes;
  const baseMode = modes[0];   // the base `$value` is the first/canonical mode; the rest are overrides
  const modeLabels = modes.map((m) => MODE_LABEL[m] ?? m);
  const rootRe = new RegExp('^' + root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\.');

  /** What a leaf points at in a mode — root-relative — or undefined when it carries a value itself. */
  const aliasAt = (node: TreeNode, m: Mode): string | undefined => {
    const v = valueAt(node, m, baseMode);
    return typeof v === 'string' && TOK_ALIAS.test(v) ? v.replace(/[{}]/g, '').replace(rootRe, '') : undefined;
  };
  /** The node a leaf points at in ONE hop — undefined when it carries a value itself. Deliberately
   *  NOT `deref`, which follows the chain all the way to the terminal primitive: the chain marker
   *  exists to say "this points at another semantic", and a fully-resolved node can never be one. */
  const hopAt = (node: TreeNode, m: Mode): TreeNode | undefined => {
    const v = valueAt(node, m, baseMode);
    return (typeof v === 'string' && TOK_ALIAS.test(v)) ? subNode(tree, v) : undefined;
  };
  /** A typography COMPOSITE has no single alias: its `$value` is FIVE aliases at once (family, size,
   *  weight, leading, tracking). Returned in composite order so the cell can stack them; `[]` for
   *  everything else, which is what keeps the normal single-alias path untouched. */
  const compositeParts = (node: TreeNode, m: Mode): Array<{ label: string; path: string }> => {
    const v = valueAt(node, m, baseMode);
    return node.$type !== 'typography' || !v || typeof v !== 'object' ? []
      : Object.entries(v as Record<string, unknown>)
        .filter(([, x]) => typeof x === 'string' && TOK_ALIAS.test(x as string))
        .map(([k, x]) => ({ label: COMPOSITE_PART[k] ?? k, path: String(x).replace(/[{}]/g, '').replace(rootRe, '') }));
  };

  /** The resolved value as text (`state/token-value.ts`, #6063) — the payload for a primitive, the second line for a semantic. */
  const valueText = (node: TreeNode, m: Mode): string => tokenText(tree, node, m, baseMode);

  /** One cell. `both` is the two-line form (alias over value); the Show control collapses it. */
  const tokCell = (node: TreeNode, m: Mode, canShort: boolean): HTMLElement => {
    const alias = aliasAt(node, m);
    const parts = compositeParts(node, m);
    const hasAlias = alias !== undefined || parts.length > 0;
    const wantAlias = tokShow !== 'value' && hasAlias;
    const wantValue = tokShow !== 'alias' || !hasAlias;             // never render an empty cell
    const wrap = el('div', wantAlias && wantValue ? 'tok-two' : undefined);
    if (wantAlias && parts.length) {
      // STACKED, one labeled row per part. Chosen over an inline join because the five paths run
      // ~123 characters — about 775px at this size, i.e. the whole 850px content column, so every
      // one of the 37 composites would scroll sideways (aurora; harbor: 38). Stacking costs height
      // in one section only; `type.*` is the only shape in the system with more than one alias.
      const g = el('div', 'tok-stack');
      for (const part of parts) {
        g.append(el('span', 'pfk', part.label));   // the shared micro-label (doc 26), not a new variant
        g.append(el('span', 'mono tok-alias', tokPath === 'short' && canShort ? part.path.split('.').slice(1).join('.') : part.path));
      }
      wrap.append(g);
    } else if (wantAlias && alias) {
      const a = el('span', 'mono tok-alias', tokPath === 'short' && canShort ? alias.split('.').slice(1).join('.') : alias);
      // A semantic that aliases another SEMANTIC (32 of them: grid → space → dimension; harbor: 30).
      // The one-hop target is the editable relationship, so that is what shows; the chain is on the
      // marker.
      const hop = hopAt(node, m);
      if (hop && tokTierOf(hop) === 'semantic') {
        const c = el('span', 'tok-chain', ' ›');
        c.title = `Aliases another semantic — resolves through to ${valueText(node, m)}`;
        a.append(c);
      }
      wrap.append(a);
    }
    if (wantValue) {
      const v = el('span', 'tok-val');
      const txt = valueText(node, m);
      if (node.$type === 'color' && txt !== '—') v.append((() => { const s = el('span', 'tok-sw'); s.style.background = txt; return s; })());
      const t = el('span', 'mono tok-hexv', txt);
      if (['shadow', 'typography', 'gradient', 'transition'].includes(node.$type)) t.title = txt;
      v.append(t);
      wrap.append(v);
    }
    return wrap;
  };

  /** Does this leaf's value move by mode though the leaf itself carries one? A `type.*` composite names the same five roles
   *  in every mode and a preset's transition the same easing, while a mode re-points the role or the easing underneath. The
   *  values themselves are compared, however far down the change is (#6063): a single Value column over a value that moves
   *  would print Light's for every mode. */
  const refsVaryByMode = (node: TreeNode): boolean => {
    const at = valueText(node, baseMode);
    return modes.some((m) => valueText(node, m) !== at);
  };

  // Categories for the ACTIVE tier, in the generator's own order.
  // `modeSource` separates the two ways a section earns per-mode columns, because they are not the
  // same claim and the blurb says so: 'own' — the leaves themselves carry per-mode values or aliases;
  // 'ref' — one alias set whose TARGETS differ per mode.
  // #5095 S2: a target picks the tier and the category that hold it: a role's own path, else a palette step's.
  let targetRow: string | null = null;
  if (target) {
    for (const want of [target, `palette.${target}`]) {
      for (const category of Object.keys(brand).filter((k) => !k.startsWith('$'))) {
        const all: TokLeaf[] = [];
        collectLeaves(brand[category], '', all);
        const hit = all.find((l) => l.path === want);
        if (hit) { tokTier = tokTierOf(hit.node); tokCat = category; targetRow = want; break; }
      }
      if (targetRow) break;
    }
  }
  type TokSec = { cat: string; leaves: TokLeaf[]; hasModes: boolean; modeSource: 'own' | 'ref' | null; ns: string[] };
  const sections: TokSec[] = [];
  for (const category of Object.keys(brand).filter((k) => !k.startsWith('$'))) {
    const all: TokLeaf[] = [];
    collectLeaves(brand[category], '', all);
    const leaves = all.filter((l) => tokTierOf(l.node) === tokTier);
    if (!leaves.length) continue;
    // Composite parts count toward the table's alias namespaces — without them `type.*` reports none
    // and never earns the shared-prefix callout that makes its stacked paths readable.
    const ns = [...new Set(leaves.flatMap((l) => [...modes.map((m) => aliasAt(l.node, m)), ...modes.flatMap((m) => compositeParts(l.node, m)).map((cp) => cp.path)]
      .filter(Boolean).map((a) => a!.split('.')[0])))].sort();
    const modeSource: 'own' | 'ref' | null = leaves.some((l) => l.node.$extensions?.prism3?.modes) ? 'own'
      : leaves.some((l) => refsVaryByMode(l.node)) ? 'ref' : null;
    sections.push({ cat: category, leaves, hasModes: modeSource !== null, modeSource, ns });
  }

  // ---- controls: a header ABOVE the content (doc 26), every field labeled via `pfield`. ----
  // Primitives and Semantics are the page's tabs, in its title row (Q5484.4 A, `shell/frame.ts` `mountTokens`).
  const bar = el('div', 'tok-ctrls');
  if (tokTier === 'semantic') {
    // #3938 (Q-BK1 A): the chrome's shared select (lever-kit `selectField`, `.p3-select`), not the legacy `.select`,
    // whose taller box dropped its caption below the Alias path control's.
    const showSel = selectField('p3-token-show', 'Show', 'token-show', (v) => { tokShow = v as typeof tokShow; repaint(); });
    showSel.set([{ v: 'both', l: 'Alias and value' }, { v: 'alias', l: 'Alias only' }, { v: 'value', l: 'Value only' }], tokShow);
    bar.append(pfield('Show', showSel.el));

    // #3911: the shared segmented control (lever-kit `choice`), not the legacy `.seg`, whose selected segment drew an underline.
    const pseg = choice('Alias path', 'token-path', [{ v: 'full', l: 'Full' }, { v: 'short', l: 'Short' }] as const, (v) => {
      if (tokPath !== v) { tokPath = v; repaint(); }
    });
    pseg.set(tokPath);
    bar.append(pfield('Alias path', pseg.el));
  }
  const catSel = selectField('p3-token-category', 'Category', 'token-category', (v) => { tokCat = v; repaint(); });
  catSel.set([{ v: '', l: 'All categories' }, ...sections.map((s) => ({ v: s.cat, l: `${s.cat} (${s.leaves.length})` }))],
    sections.some((s) => s.cat === tokCat) ? tokCat : (tokCat = ''));
  bar.append(pfield('Category', catSel.el));
  host.append(bar);

  // ---- sections ----
  const shown = sections.filter((s) => !tokCat || s.cat === tokCat);
  if (!shown.length) { host.append(el('p', 'tok-empty', 'No categories match this filter.')); return; }
  for (const s of shown) {
    const canShort = s.ns.length === 1;
    const cols = s.hasModes ? modeLabels : ['Value'];
    // The primitive blurb used to assert "one value, no modes" unconditionally — true of 9 of the 10
    // primitive categories and FALSE of shadow, whose 7 leaves each carry a dark variant and
    // which renders per-mode columns directly beneath that sentence. It now reads `hasModes`, like
    // the semantic blurb below it already did.
    const sec = palSection(s.cat.charAt(0).toUpperCase() + s.cat.slice(1),
      tokTier === 'primitive'
        ? (s.modeSource === 'ref' ? `${s.leaves.length} primitives. A mode can change what some of them point at, so each mode has its own column.`
          : s.hasModes
          ? `${s.leaves.length} primitives, each with a per-mode variant — the exception to the rule below: a value that is genuinely different per mode, not a re-pointed alias.`
          : `${s.leaves.length} primitives — one value, no modes. The ramps are shared; a mode re-points a semantic at a different primitive, it never redefines one.`)
        // Three cases, not two. 'ref' is the one the old copy got wrong: a `type.*` composite does NOT
        // re-alias per mode — it names the same five roles in every mode — so "each mode aliases its
        // own target" would be a fresh inaccuracy in place of the old one. What varies is underneath it.
        : `${s.leaves.length} semantics — ${s.modeSource === 'own' ? 'each mode aliases its own target'
          : s.modeSource === 'ref' ? 'one alias set; what those aliases resolve to varies per mode'
          : 'mode-invariant, one value'}.`, 2);
    const rows = s.leaves.map((l) => ({ name: l.path, cells: (s.hasModes ? modes : [baseMode]).map((m) => tokCell(l.node, m, canShort)) }));
    const scroll = el('div', 'pv-tscroll'); scroll.append(tokenTableEl(rows, cols, targetRow)); sec.append(scroll);
    // #6337: each table is named by its group's title, so a list of the page's tables tells them apart.
    const title = sec.querySelector('.psec-t')!;
    title.id = `p3-tokens-${s.cat}`;
    scroll.firstElementChild!.setAttribute('aria-labelledby', title.id);
    // Short paths are only honest when ONE namespace covers the table. `size.*` aliases both
    // `dimension.*` and `space.*`, so a single shared-prefix note there would be a lie.
    if (tokTier === 'semantic' && tokPath === 'short' && s.ns.length) {
      const note = el('p', 'tok-callout');
      note.textContent = canShort
        ? `All aliases in this table resolve under ${s.ns[0]}.* — prefix hidden.`
        : `Full paths kept: this table aliases into ${s.ns.join(' and ')}, so one shared prefix would be wrong here.`;
      sec.append(note);
    }
    host.append(sec);
  }
};

/** Style guide (Preview → Style guide) — the resolved system composed in situ: every color role in
 *  context, on light and inverse surfaces, driven by the global mode picker. The semantic token path is
 *  the label (a `.tpill`); the resolved primitive and hex show under it (#5811). Reuses the doc-26
 *  shell (`palSection`/`subHead`/`tokenPillBadged`); only the specimen layout is new (`sg-*`). */
const renderPreviewStyleGuide = (host: HTMLElement, repaint: () => void): void => {
  // The five color sections (Background, Foreground, Text color, Border, Icon), their cards, the ground and
  // the surface list are SHARED with Color › Surfaces & fills (UI redesign S4a, owner decision Q5): they live
  // in `preview/sections/`, and this page draws them from there. What stays here is the Style guide's own:
  // the ground picker. The Disabled and Interactive sections are shared too since S5.1.
  const rolesByMode = new Map<string, Record<string, SgRole | undefined>>(
    resolveAllModes(theme).map((x) => [x.mode, x.roles as Record<string, SgRole | undefined>]));
  const cur: string = currentMode;
  const opp = oppositeOf(cur, rp.modes, (m) => rolesByMode.has(m));
  const c = sgContext({
    rolesByMode, cur, opp, namespace: theme.namespace, modeLabel: (m) => MODE_LABEL[m] ?? m, badges: false,
    paletteHex: (p, s) => theme.palettes.find((x) => x.palette === p)?.steps.find((x) => x.key === s)?.hex ?? null,
  });
  const { paint } = c;

  // Which surface the specimens are previewed ON (`SG_SURFACES`, shared): "show me this system on our page /
  // on our second tier / on our dark hero band", not a brightness switch. A manual light/dark toggle was
  // considered and rejected: the mode already determines brightness. Each ground carries its OWN ink and
  // border set, which is the whole correctness of the feature (`text.primary` is gated against the page
  // planes and is the wrong ink on the inverse band). The options are named for the ROLE each one is (#485,
  // #504); an `sgSurface` holding a retired key falls through to the first, defensively.
  const surf = SG_SURFACES.find((x) => x.key === sgSurface) ?? SG_SURFACES[0];
  const ground = (sec: HTMLElement): HTMLElement => sharedGround(c, sec, surf);

  const bar = el('div', 'sg-surfbar');
  const sel = hook(el('select', 'p3-select p3-sg-ground'), 'style-guide-ground') as HTMLSelectElement;   // #4188: the chrome's select, the levers' size
  for (const o of SG_SURFACES) sel.append(optionEl(o.key, o.label, o.key === surf.key));
  // The repaint is the caller's (Brand's preview, UI redesign S3), so the select redraws the Style guide in
  // place, never through a legacy tier.
  sel.onchange = () => { sgSurface = sel.value; repaint(); };
  const stack = el('div', 'sg-surfstack');
  const row = el('div', 'sg-surfrow');
  // The swatch sits BESIDE the select, not inside it. A native `option` cannot carry a swatch — it
  // takes no child elements and no generated content, and per-option `background-color` renders in
  // the popup on some engines and never on the closed control, so an in-select swatch would show
  // the chosen ground on some machines and nothing on others. The alternative is a custom listbox,
  // which means owning keyboard interaction, ARIA and focus management for a three-item picker.
  // Beside it costs nothing and always paints. The ring matters: a white ground on a white select
  // would otherwise be an invisible swatch.
  const sw = el('span', 'sg-surfsw');
  sw.style.background = paint(cur, surf.key);
  row.append(sw, caret(sel));
  // The resolved path uses the same token pill as every other path on the page, underneath rather
  // than trailing the control — it describes the selection, so it reads as a caption to it.
  stack.append(row, ...c.chip(surf.key));
  // Sentence case, like every other `pfield` label in the app. `.pfk` uppercases it, so the casing is
  // invisible in the rendered view — but the string is what the next reader copies, and doc 29 §2b
  // states the rule (#504 review).
  const field = pfield('View style guide on', stack);
  // D2 (#2487): the select is named by this caption, which `pfield` draws as a plain span. The id is per draw, so a
  // second Style guide in the document could not take this one's name.
  const cap = field.querySelector<HTMLElement>('.pfk')!;
  cap.id = `sg-ground-cap-${++sgGroundCaps}`;
  sel.setAttribute('aria-labelledby', cap.id);
  bar.append(field);
  host.append(bar);

  // The type sample first, before Background (#1942, owner decision Q67), shared with the Type preview: a few of
  // the brand's text styles in its faces, in the previewed mode, inked for the chosen ground.
  host.append(ground(typeSampleSection(c, theme.typography, cur, { ink: surf.ink }, hostFonts())));
  // The radius sample (UI redesign S7, owner decision D18 B), shared from `preview/sections/`: the brand's radius on a
  // panel, a field, a button and a tag, in the previewed mode, on the chosen ground. S9 adds the shadow to its panel.
  host.append(ground(radiusSampleSection(c, { dims: theme.dims, modes: theme.modes, mode: cur, shape: brandControlShape(), copy: RADIUS_SAMPLE, inverse: surf.key.startsWith('inverse.'),
    shadow: rp.shadows[SAMPLE_SHADOW]?.[cur] })));   // D18 B's shadow half (S9.2): the panel's elevation, for the mode in view
  // The five shared color sections, in the Style guide's order, each on the chosen ground.
  for (const [, section] of COLOR_SECTIONS) host.append(ground(section(c)));

  // The Disabled and Interactive sections, shared since UI redesign S5.1 (`preview/sections/`), each on the
  // chosen ground. Interactive reads the brand's outline method and whether that ground is the inverse band.
  host.append(ground(disabledSection(c)));
  host.append(ground(interactiveSection(c, { method: theme.outlineInteraction, underline: theme.typography.underline, textHover: brandState.buttonTextHover ?? 'text', surface: surf.key })));
};




/** Bespoke editors for the object/list levers renderControl can't edit (it only shows them read-only).
 *  Rendered alongside the manifest-advanced slider/enum controls in the (always-visible) extras panel. */

// ---- focused pages (docs/23 §7) -------------------------------------------
// (The `renderScreen` scaffold, hero → sections → volatile specimens, went with its last two pages, Elevation and
// Motion, in UI redesign S9.2.)

// The Button options and their specimen moved to the Components tab in UI redesign S8.2 (`domains/components.ts`,
// `preview/components.ts`), and with them went the last caller of `controlSplitPage` (and `SplitBlock`), the controls-
// beside-previews scaffold Layout and Size & radius composed from: Layout left in S10, Size & radius here.

/** Which background role the Style guide's specimens are previewed on. Module state so it survives a repaint,
 *  like `currentMode`. The legacy Preview page that held it, with its three views, is gone (UI redesign S3):
 *  the Style guide is Brand's preview, lent to `preview/brand.ts`, and the contract table and the token
 *  list are Inspect's (S1.3). */
let sgSurface = 'background.primary';
/** How many surface captions have been drawn, for each one's id (D2, #2487). */
let sgGroundCaps = 0;

// The component catalog's host accessor (`componentCatalog`) moved to `state/component-catalog.ts` in UI redesign S8.2,
// beside the catalog it reads; the Components page lists it (`preview/components.ts`).

// ---- shell -----------------------------------------------------------------
/** The root every view mounts into. Handed over by `entry.ts` (`mountApp`) before the first `build()`,
 *  rather than looked up while this module loads (#896). */
let app: HTMLElement;
export const mountApp = (root: HTMLElement): void => { app = root; };
/** The new frame (S1.2), mounted by the first `build()` and kept; the start window opens in its layer (S12). */
/** The message cards (#5484), while the shell is up. */
export const messageCardsNow = (): Frame['cards'] | null => frame?.cards ?? null;
let frame: Frame | null = null;   // top of the WORKSPACE — the mode bar sits with what it scopes (#432)
let chromeHost: HTMLElement;      // the sticky header, measured into --chrome-h

// ---- page chrome — the declared floor every view carries (#772) --------------------------------
/**
 * WHY THIS IS DATA RATHER THAN A HABIT.
 *
 * #388 was one page-level surface rendered by one page. `lastError` was painted inside
 * `renderPrimitives`' Color-page closure, so an engine throw from Typography set the flag and showed
 * NOTHING — the field went on displaying the value the engine had already refused. #389 closed that
 * instance by mounting a bar in the chrome and calling `syncErrorBar()` from `apply()`/`applyFull()`,
 * and left the shape that produced it standing: surfaces appended one at a time in `build()`, and
 * refreshed by hand-listed calls in two separate refresh paths. Each of those lists is a place the
 * NEXT surface gets forgotten, which is precisely how the first one was. #388's own words: "worth
 * deciding once rather than patching per page — this will recur for any future validation."
 *
 * So the surfaces are DECLARED here and applied by iteration. Four consumers read this one list:
 * `mountView` mounts the root ones, `renderWorkspace` mounts the workspace ones, `syncChrome`
 * refreshes all of them, and `chromedWorkspace` checks the roster `mountView` published before it
 * will vouch for a page host. Nothing is written twice, so nothing can be written once.
 *
 * A FLOOR, NOT UNIFORMITY. `home` and `views` exist because the surfaces genuinely disagree, and
 * flattening that would cost more than it saves: the brand bar has no business on a start screen that
 * draws its own mark and has no brand to switch, and the mode strip belongs in the workspace beside
 * the controls it scopes (#432) rather than back in the header it was deliberately moved out of. What
 * every view does share is the error surface — see its entry for why its scope is every view.
 *
 * SURVEYED AND DELIBERATELY LEFT OUT, so the question is not reopened from scratch:
 *
 *   • The MODE-SCOPE BADGES (`attachModeBadges` / `SECTION_MODE_SCOPE`) are ALREADY structural in the
 *     way this list is trying to be — a post-render pass over the workspace DOM, which its own header
 *     defends on exactly these grounds ("a pass over the rendered DOM cannot be forgotten by code that
 *     does not know it exists"). They carry no cross-render refresh, so there is no forgettable second
 *     obligation to declare, and their placement rules were gated by `mode-audit.mjs --check-badges` until S8.3 deleted it.
 *     Declaring them would move working code for symmetry, and into #771's lane.
 *
 *   • The SEED / RESTORE / APPLY pills (#480, #722) rendered INSIDE the bar, which IS the
 *     `brand-bar` surface — so they are already mounted once, structurally, by something on this list.
 *     They are bar CONTENT, and promoting content to a surface would put a plugin-only pill into the
 *     floor every web view has to carry.
 *
 *   • The START WINDOW's import validation stays a field message on its own control (`shell/start-area.ts`): a
 *     rejected input the app never adopted, unlike the engine error this list carries.
 */
/** The one root view since UI redesign S12: the start is a window over it, not a view of its own. */
type RootView = 'app';
type ChromeSurface = {
  /** Stable identity. Stamped as `data-chrome` on the mounted node and published in the roster, so
   *  "is this surface actually there" is answerable from the rendered page rather than from this file. */
  readonly key: string;
  /** `root` surfaces are mounted by `mountView` into the chrome header on the start view, and into the
   *  frame's notices row on the app view; `bar` surfaces into the frame's top bar (UI redesign S1.2). (The
   *  `workspace` home, the legacy mode strip's, went with the legacy workspace in H12, #2289.) */
  readonly home: 'bar' | 'root';
  /** Which root views carry it. */
  readonly views: readonly RootView[];
  /** Mint the node. The mounter stamps and appends it, so a surface cannot land unstamped or in the
   *  wrong host by writing its own append. */
  readonly mount: () => HTMLElement;
  /** Derive its state from module state — called on mount and after EVERY rebuild.
   *
   *  Optional, and the omission is a statement rather than an oversight: a surface that re-renders on
   *  its own events and holds live UI state says so by leaving this out, instead of being refreshed
   *  out from under the person using it. */
  readonly sync?: () => void;
};

/** Every reference below is wrapped in an arrow rather than passed as a value. A function declared LATER
 *  in this file as a `const` and referenced bare would be evaluated while this array literal is built — at
 *  module init, in its temporal dead zone. Uniform wrapping means moving a declaration cannot arm that trap.
 *  (The apply detail, the surface that first needed it, left this list in UI redesign S11: the Activity
 *  drawer draws every write's result itself.) */
const CHROME_SURFACES: readonly ChromeSurface[] = [
  {
    key: 'brand-bar', home: 'bar', views: ['app'],
    // The legacy half of the new top bar (S1.2): the frame owns the bar itself and lends this slot.
    // Its hook is `bar-main`: the `bar` hook moved with the status pills to the Activity drawer's bar row
    // (S1.4), where `test:verdict` reads them.
    // Since S13.1 the shell draws it (`shell/bar.ts`): the frame mints it once, and this places that same node.
    mount: () => frame!.barMain,
    // NO `sync`, deliberately. The bar repaints itself from the store (`bar`, `host`, `brand`), and it holds the open
    // brand menu, the Pages menu and the export dialog — refreshing it on every knob edit would close
    // whatever the designer had open, mid-gesture. It re-renders on its own events instead (menu
    // toggles, apply state, brand load), which is the reason `sync` is optional at all.
  },
  {
    key: 'error', home: 'root', views: ['app'],
    // THE SURFACE THIS MECHANISM IS NAMED AFTER (#388). It was scoped to the start view too, while the start was a
    // root view of its own; since S12 the start is a window over the app view, which carries it. (The start
    // window's import errors stay field messages on their own controls: a rejected input, not adopted state.)
    // Drawn by the shell since S13.1 (`shell/notices.ts`): a full-width strip in the chrome, in both themes.
    mount: () => { globalErr = errorStrip(); return globalErr.node; },
    sync: () => syncErrorBar(),
  },
  // (The legacy mode strip, `mode-strip`, went with the legacy workspace it sat in, H12 #2289: every page's preview
  // header carries the mode control.)
];

/** Mount every declared surface of `home` that `view` carries. MOUNT ONLY — the sync pass is a
 *  separate `syncChrome()` call once the host is in the document, because `syncErrorBar` now judges
 *  itself by `isConnected` and syncing mid-mount would report a detached-but-correct surface as the
 *  very defect that check exists to find.
 *
 *  IDEMPOTENT, which #771 made load-bearing rather than defensive. `mountView` empties the app root
 *  before it calls this, so the `root` pass always mints. The `workspace` pass runs on every
 *  `renderWorkspace`, and the workspace is no longer emptied — its surfaces are live REGIONS the
 *  reconcile keeps. Re-minting one per render would hand the reconcile a node it could only ever treat
 *  as new, and would leave `syncChrome` refreshing a node the reconcile had already replaced: a stale
 *  strip the roster believes is current. Asked of the `data-chrome` stamp this function writes, so the
 *  declaration answers the question rather than a module variable that may point at a detached node. */
const mountSurfaces = (home: ChromeSurface['home'], view: RootView, host: HTMLElement): void => {
  for (const s of CHROME_SURFACES) {
    if (s.home !== home || !s.views.includes(view)) continue;
    if (host.querySelector(`:scope > [data-chrome="${s.key}"]`)) continue;
    const node = s.mount();
    node.setAttribute('data-chrome', s.key);
    host.append(node);
  }
};

/** THE ONLY refresh path. `apply()` calls this instead of naming surfaces one at a time, which is what makes
 *  "a new surface cannot be forgotten" true of the refresh half as well as the mount half. Each `sync` guards its
 *  own host, so this is safe before the first build. */
const syncChrome = (): void => {
  for (const s of CHROME_SURFACES) s.sync?.();
};

/** The keys `view` promises to carry, published on `<html data-chrome-roster>` — a separate attribute
 *  from the per-node `data-chrome` stamp, so `[data-chrome="<key>"]` cannot match the root element
 *  itself on a single-surface view and report a surface as mounted when it is not. Publishing it lets
 *  the check below — and the smoke suite — compare the PROMISE against the rendered DOM instead of
 *  restating the list in a second place that could disagree with this one. */
const chromeRoster = (view: RootView): string[] =>
  CHROME_SURFACES.filter((s) => s.views.includes(view)).map((s) => s.key);

/** THE ONLY WRITER OF THE APP ROOT, and that is the structural half of this ticket. A view mounted any
 *  other way is a view that skipped the floor — which is exactly what the start screen was doing, and
 *  what the next page-like view would have done by copying it. Routing both root views through here
 *  means "which surfaces does this view carry" is answered by the declaration rather than by whichever
 *  branch of `build()` happened to be written first. */
const mountView = (view: RootView): void => {
  document.documentElement.dataset.chromeRoster = chromeRoster(view).join(' ');
  {
    // THE APP VIEW LIVES IN THE NEW FRAME (UI redesign S1.2, `shell/frame.ts`): the top bar, the tab row
    // and the legacy frame. The frame is mounted once and outlives every render, so a tab keeps focus
    // across the page change it causes; what is re-minted here, on every `build()`, is what the frame
    // lends: the bar's legacy controls, the notices row and the legacy page.
    if (!frame) {
      app.innerHTML = '';
      delete app.dataset.theme;
      // #5095 S2: the token list, the Tokens area's page (Inspect's second view until then), is lent here; the shell
      // never imports this file.
      // S1.4: the Activity drawer reads the host session's writes, and the Figma menu runs the writes the
      // old bar controls ran, both lent the same way.
      frame = mountFrame(app, {
        host: commit.isFigma ? 'figma' : 'web',
        tokens: renderPreviewTokens,
        tokenTier: { read: () => tokTier, pick: (t) => { tokTier = t; tokCat = ''; } },
        // #3011 (Q121 A): the drawer is the plugin's alone; the studio runs no write, so it lends none.
        activity: PRISM3_HOST === 'figma' ? { read: activityReading, closeDetail: closeOpenDetail, again: activityAgain, showSet: activityShowSet,
          // #3326: a cause names its set by def id; the drawer shows the set's name.
          nameOf: (id: string) => entryOf(componentCatalog(), id)?.name ?? id,
          // #533 (Q110 A): a run's end, for the main thread's notice while minimized to the strip.
          ended: (line: string, failed: boolean) => commit.noteRunEnded(line, failed),
          // #5198 slice 5: a receipt's head names the brand, as the brand switcher does, and its rows draw each set's glyph.
          brand: () => shownName(brandState),
          compGlyph: (id: string) => entryOf(componentCatalog(), id)?.glyph ?? null } : null,
        // #2909 IA v2 phase 1: Apply Theme and the Figma menu went into Update file, the plugin's one global write.
        updateFile: PRISM3_HOST === 'figma' ? updateFileLend : null,
        // #2069 (Q116 A): Report a problem, from the Activity drawer, which only the plugin draws. #3524: on the web, from
        // the rail, beside Help (DRAFT placement, the owner's call).
        report: reportLend,
        collisions: PRISM3_HOST === 'figma' ? collisionsLend : null,
        brandMoved: PRISM3_HOST === 'figma' ? brandMovedLend : null,
        waitingBrand: PRISM3_HOST === 'figma' ? { waits: agentBrandWaits, open: openHeldBrand } : null,
        documentation: PRISM3_HOST === 'figma' ? documentationLend : null,
        remap: PRISM3_HOST === 'figma' ? { themed: () => fileThemed, scan: (scope) => commit.scanLayers(scope, posted()), stopScan: () => commit.stopScan(), scope: scopeLend, showLayers: (ids) => commit.selectLayers(ids),
          startRun: (run) => { setHost({ remapState: 'pending' }); hostChanged(); commit.applyRemap(run); }, stopRun: () => commit.stopRemap(), readSaved: () => commit.readSaved(), keepLeft: (own, gone) => commit.keepRemap(own, gone),
          // The Updates rail shows a run while this page doesn't, so it is told as the page comes and goes.
          shown: () => { if (host.remapState === 'pending') queueMicrotask(() => invalidate('host:run')); } } : null,
        start: startLend(),
        status: PRISM3_HOST === 'figma' ? statusLend : null,
        // #2637 Q384: the bar's Docs. In the plugin the main thread opens the docs in the browser; on the web it is a link.
        openDocs: commit.isFigma ? () => commit.openDocs() : null,
        // S3: Brand's preview is the Style guide, lent the same way until a slice replaces it.
        // S6.2 lent Type's levers the legacy Text styles controls; S6.3 replaced them, so only the fonts are lent.
        // S8.2: the Components page's set builds, lent so that page never imports this file.
        lend: { styleGuide: renderPreviewStyleGuide, fonts: () => host, removeBrand: removeFileBrand, fileHolds: (slug) => !!host.liveDue?.brands && fileHasBrand(host.liveDue.brands, slug), sets: {
          busy: componentBusy, agentBusy: () => agentRunning('components'), lastOf: (id) => host.setBuilds.get(id), off: () => writeOff(),
          run: runSets, stop: stopSets, current: () => run, last: () => lastRun,
          showResult: () => { setHost({ openDetail: 'components' }); hostChanged(); },
          status: (id) => (PRISM3_HOST === 'figma' ? statusesOf(id, host.fileSets, host.handEdits, host.handPass, host.addQueue) : []),
          queue: () => (PRISM3_HOST === 'figma' ? host.addQueue : null),
          present: () => (PRISM3_HOST === 'figma' && host.fileSets && !host.fileSets.partial && !host.fileSets.error ? host.fileSets.present : null),
          queueSets,
        } },
        // The product mark's logo, `styles.css`'s fixed gradient, lent like the views above.
        logo: () => el('span', 'logo'),
        // S13.1: the top bar's brand menu, Export and the plugin's dialogs, drawn by the shell over this file's state.
        bar: { read: barRead, exportView, act: barActions },
        // #2879: the home's button opens Start in its place (Q5345.7 A). The button goes with the home, so focus moves to
        // Start's tile, which names the page now open.
        startBrand: goToStart,
      });
    }
    chromeHost = frame.head;
    // The notices row is NOT emptied here: its one surface, the error strip, is `role="alert"`, and a strip re-minted on
    // every `build()` (each page change) would be a new alert carrying the same words. `mountSurfaces` skips a surface
    // already mounted, so the strip is minted once per frame and only its text moves (#2124 review, finding 4).
    mountSurfaces('bar', view, frame.bar);
    barChanged();   // as `renderBar` ran on every build: the examples' marker, the menus' state
    mountSurfaces('root', view, frame.notices);
  }
  // Sync AFTER the append, never before: a surface's first paint is its sync, and the initial state is
  // always DERIVED — page nav re-runs `build()`, so a hardcoded "hidden" at mount would drop a live
  // error the moment the user changed page, which is the hole #388 closed.
  syncChrome();
  syncChromeHeight();
};

declare const CHROMED: unique symbol;
/** A page host rendered into a VIEW that has the declared page chrome mounted around it.
 *
 *  The brand is a `unique symbol` no object literal can satisfy, and `chromedWorkspace` is its only
 *  producer — so `PAGE_RENDERERS` cannot be invoked with an element that has not been through the
 *  mounter, and a new page renderer cannot accept one either. Same enforcement as `loadBrand`'s
 *  required `origin` (#722): checked by construction at every call site, with no scan to keep in
 *  scope. A convention every page happens to follow is what already existed.
 *
 *  IT IS NOT A CLAIM ABOUT THE NODE, and #771 is what made that distinction matter rather than merely
 *  be true. Since the page is built DETACHED and reconciled into the workspace region by region, the
 *  host a renderer receives is a staging tree, not `.ws` itself. That required no accommodation: the
 *  proposition has always been "an engine error will be visible on the page this renderer is about to
 *  draw", which is a fact about the mounted view, and `chromedWorkspace` has always checked the document
 *  rather than its argument. A detached host is admitted BECAUSE it goes through the same producer and
 *  the same check — not by widening the brand, and never by an `as PageHost` at a call site, which would
 *  be the whole floor gone. */
type PageHost = HTMLElement & { readonly [CHROMED]: true };

/** Compile-time proof that the brand is load-bearing, at zero runtime cost. If `PageHost` ever loses
 *  it, a plain `HTMLElement` satisfies it, `Assert` is instantiated with `false`, and
 *  `npm run -w @prism3/studio typecheck` fails — so the floor cannot be quietly downgraded from
 *  structural back to advisory without the gate saying so. */
type Assert<T extends true> = T;
type PageHostIsUnforgeable = Assert<HTMLElement extends PageHost ? false : true>;
/** The proof is used, so `noUnusedLocals` keeps it: removing the type above now fails the typecheck by name too. */
export type { PageHostIsUnforgeable };

/** `--chrome-h` positions the sticky rail AND the sticky mode bar, so it must track the real header.
 *  It used to be read off the mode strip's parent — fine while the strip lived in the chrome, wrong
 *  now that it doesn't. Measured from the chrome element itself, and re-read whenever the chrome can
 *  change height: the global error bar shows and hides inside it. */
function syncChromeHeight(): void {
  // In the app view the frame owns the sticky region, and at narrow widths only its top row is sticky,
  // so the frame measures it.
  if (frame) frame.syncSticky();
  else if (chromeHost) document.documentElement.style.setProperty('--chrome-h', `${chromeHost.offsetHeight}px`);
}

// ---- brand setup — selector menu: name + namespace, switch / new / import --------
let brandMenuOpen = false;
let exportMenuOpen = false;
// #723: which artifact the export dialog is on, and the shape settings for it. The settings persist
// across opens within a session — a designer who wants underscores wants them for the next export too
// — but deliberately NOT into `persist-local`: they describe an output, not the brand, and #721's
// dirty check compares the brand against its baseline. Putting an export preference in that object
// would make choosing "compact" read as an unsaved brand edit.
let exportSettings: SettingsState = defaultSettings();
// #2552: "Include build metadata", internal use, OFF by default — and not persisted, for the reason above.
let exportMetadata = false;   // METADATA_OPTION.def is 'off' by type; test-export-settings holds the two together
// The only source that exists (#584 unbuilt). Not derived from PRISM3_HOST — see `export-settings.ts`.
const exportSource: ExportSource = 'generated';
/** A load waiting on confirm-overwrite (#160 for import; #1033 extends it to the other two writers).
 *
 *  IT CARRIES ITS ORIGIN, and that is the whole reason this is not still `importPending: BrandInput`.
 *  `loadBrand` requires an origin (#722, and requiring it is the enforcement), so a pending load that
 *  stored only the input had to have its origin re-authored at the confirm button — which is fine while
 *  exactly one writer stages, and is a silent trap the moment a second one does: the second writer's
 *  confirm would load its brand under the first writer's origin, and every later dirty check and reset
 *  would measure against the wrong baseline. Storing the pair means the origin travels with the input
 *  it belongs to and the confirm button re-authors nothing. */
let pendingLoad: { input: BrandInput; origin: Origin } | null = null;
/** The brand the last load replaced, with its edits, offered back as Undo load until the next edit or load (#1037,
 *  `state/undo-load.ts`). Null when there is nothing to put back. */
let undoLoad: UndoLoad | null = null;
/** #5979: the restore failure the kept brand was under, put back with it. Without it, undoing back to a file brand that
 *  did not open would turn the writes on over the demo's theme (`restoreFailure`). */
let undoFailure: typeof restoreFailure = null;
/** #5979: the offer a load over the brand on screen would keep standing: that brand is an untouched example or blank,
 *  nobody's work, so the way back stays the brand before it, on the add page too. */
const standingUndo = (): UndoLoad | null => (undoLoad && !replaceAsks(brandState, provenance, lastApplied) ? undoLoad : null);
/** #4808: what put the brand there, a load or a reset, so the one Undo names it. */
let undoBy: 'load' | 'reset' | 'remove' = 'load';
/** #4808: the plugin's Reset is waiting on the host's read of the file's brand (`saved-input`). Any wholesale replacement
 *  before it lands supersedes it (`replaceWorking`). */
let resetAsked = false;
/** #6009: and it was asked as "Load the file's brand". */
let loadAsked = false;
/** #6009: the number of the brand the last reset put on screen, which its Undo tells the host is off again; 0 for none. */
let resetSent = 0;
/** #4808: the plugin's last save, which Reset is measured against (`canReset`): seeded by the boot read of the file's
 *  brand (loaded or held) and by a host restore, through `savedFrom`; moved by each successful Apply (`applyPosted` is the
 *  brand an Apply out posted; its `apply-result` keeps it only when it is ok) and by a reset, to the brand it read. Null
 *  (the web, or no brand this build takes) means the last load. */
let lastApplied: BrandInput | null = null;
let applyPosted: BrandInput | null = null;
let modesLanded: ReturnType<typeof modesPosted> | null = null;   // #5828: what came of the modes that post named
/** True while `loadBrand` is inside `loadInput` — see there. */
let loading = false;
/** How many times a brand has been loaded over the working one (`replaceWorking`). */
let brandLoads = 0;

// A PAGE CHANGE REPAINTS THROUGH THE STORE (UI redesign S1.2). The new tab row, the Depth & motion switch
// and the Pages menu all call `setPage` and nothing else; this legacy surface subscribes once, at module
// load, and re-renders the legacy frame (the P2 pattern: one permanent subscription whose painter asks
// whether its surface is live). The tab row subscribes separately, for its own selection.
subscribe('page', () => { if (frame && !loading && !firstRun()) build(); });

// #5913: a failed download's line goes with what it was about, the brand as it was or the page once left (`export-run.ts`).
let onExport = false;
subscribe('page', () => { if (onExport) forgetFailed(); onExport = page === 'export'; });
subscribe('brand', () => forgetFailed());

// AN EDIT ON A MOVED PAGE REPAINTS THE LEGACY CHROME THROUGH THE STORE (UI redesign S2). A moved page's
// controls call `rebuild()` and nothing else; the `brand` topic repaints its levers, its preview and the
// shell, and this repaints the legacy chrome around them (the engine-error bar, the bar's brand switcher
// and dirty state), which `apply()` used to do by name. Only while a tab's page is in view, as before H12 (#2289).
// A4 (#2487): an edit that fixes an `unresolved` restore ends it HERE, before `syncChrome()` paints the error strip, and
// then tells the bar, whose Apply Theme reads `restoreFailure` but repaints only on `bar`. As a second `brand` subscriber
// registered further down this file, the clear ran after the strip had painted the failure, and nothing repainted Apply,
// so both stayed stale until some later event.
subscribe('brand', () => {
  const fixed = restoreFailure?.kind === 'unresolved' && !lastError;
  if (fixed) restoreFailure = null;
  if (frame && !loading && !firstRun() && isNewPage(page)) syncChrome();
  if (fixed) barChanged();
});

// A NAME TYPED ON THE BRAND PAGE REACHES THE BAR THROUGH THE STORE (UI redesign S3). Brand › Identity writes
// the name per keystroke without a rebuild (#1196), and `syncIdentity` tells the `identity` topic; the brand
// switcher's name is patched in place, as the brand menu's Name field used to patch it by name.
// (The bar subscribes to `identity` itself since S13.1, `shell/bar.ts`.)

/** Replace the working brand wholesale (switch / new / import / host restore) and re-render.
 *
 *  `origin` IS REQUIRED, AND THAT IS THE ENFORCEMENT (#722, implementing #721). A fifth writer
 *  cannot assign the working brand without saying where it came from — it fails `typecheck` at the
 *  call site rather than passing and leaving `provenance` describing the previous load. That matters
 *  because the failure mode is silent: a stale origin makes a genuinely-edited state read as
 *  untouched, and the confirmation this model exists to make meaningful stops firing.
 *
 *  A lint script could have checked the same thing by pattern; the required parameter checks it by
 *  construction, over every call site, with no scan to keep in scope. */
const loadBrand = (input: BrandInput, origin: Origin, loads = true): void => replaceWorking(() => loadInput(input, origin), loads);

/** What every wholesale replacement shares: `loadBrand`'s load, and Undo load's restore (#1037). Any replacement ends
 *  an Undo load offer; `loadReplacing` sets a new one after it. */
const replaceWorking = (put: () => void, loads = true): void => {
  // The store replaces the input, sets the provenance from that same value, and resets the view to
  // the first page and mode (`loadInput`); what is left here is this file's own menus and the render.
  // `loadInput` tells its subscribers once each, after the new brand is resolved (#2487 A13); the `page`
  // subscriber still waits for `loading` to clear, because the `build()` below is this file's one render.
  loading = true;
  undoLoad = null;
  agentNote = null;
  // #6631 (Q-UT1 A): what Updates holds lasts until another brand is loaded; a reset, and its Undo, load none.
  if (loads) brandLoads++;
  if (PRISM3_HOST === 'figma') { book.replaced(); undoAside = null; }
  resetAsked = false; loadAsked = false;
  fileBrandAsked = false;   // #6739: a brand chosen while Load's answer is out wins over it, as over a Reset's
  // #1994: a brand loading is what ends a `rejected` or `unreadable` restore failure (see `restoreFailure`).
  if (restoreFailure && restoreFailure.kind !== 'unresolved') restoreFailure = null;
  migratedNote = null;   // #4206: the note is about the brand this load replaces
  try { put(); } finally { loading = false; }
  brandMenuOpen = false; pendingLoad = null;
  barChanged();
  build();
};

/** #4472: an Undo remove that stands over a load is Undo load's from here on: measured from the brand that load put in, and
 *  named by the brand it brings back. */
const carried = (keep: UndoLoad | null): UndoLoad | null =>
  (keep?.removed ? { ...keep, after: structuredClone(brandState), name: shownName(keep.input) } : keep);

/** A load the designer chose (an example, a design.md, a start-window path) that may replace unsaved edits (#1037). The
 *  brand it replaces is kept for Undo load when it was somebody's work; the guard asked first in that case (`replaceAsks`). */
const loadReplacing = (input: BrandInput, origin: Origin, adding = false): void => {
  const stands = standingUndo();
  const failed = stands ? undoFailure : restoreFailure;
  const keep = stands ?? stashForLoad(shownName(brandState), replaceAsks(brandState, provenance, lastApplied, adding));
  loadBrand(input, origin);
  if (PRISM3_HOST === 'figma') startLoaded = provenance.origin;
  undoLoad = carried(keep);
  undoFailure = failed;
  undoBy = 'load';
  barChanged();
};

/** Whether this browser is keeping the brand (`saving.ts`), lent by the web's entry; null in the plugin, whose brand is
 *  written to the file. */
let saving: Saver | null = null;
export const lendSaving = (s: Saver): void => { saving = s; };
export const savingChanged = (): void => { syncErrorBar(); syncLeaving(); invalidate('bar'); };
/** #6055, both answers leave a way back: Undo load holds the brand that was not picked, and one this tab can't open is
 *  downloaded before it is replaced. The offer already standing can be this tab's own unsaved work: opening the newer
 *  brand again keeps it on offer while nobody has edited the brand on screen since, and an offer that has to make way is
 *  downloaded first, unless it holds the other tab's brand. */
let openedOver: UndoLoad | null = null;   // the offer made by opening the newer brand: this tab's work
let theirs: UndoLoad | null = null;       // the offer made by keeping this one: the other tab's brand
const spareOffer = (next: UndoLoad | null): void => { if (undoLoad && undoLoad !== next && undoLoad !== theirs) download(...briefFile(undoLoad.input)); };
const openOtherTabs = (): void => {
  const s = saving!.takeOther();
  // A brand this tab can't open: a reload says why, on the saved-brand notice, and the leave prompt guards the work here.
  if (s.kind !== 'brand') { spareOffer(null); location.reload(); return; }
  const mine = standingUndo() ?? (undoLoad === openedOver ? undoLoad : null) ?? (firstRun() ? null : stashForLoad(shownName(brandState), true));
  spareOffer(mine);
  home = null;
  replaceWorking(() => restoreInput(s.input, provenanceOf(s.origin, s.baseline), s.input));
  undoLoad = openedOver = carried(mine);
  undoBy = 'load';
  barChanged();
};
const keepThisTabs = (): void => {
  const s = saving!.takeOther();
  if (s.kind === 'refused' || s.kind === 'unreadable') download(...savedFile(s));
  saving!.keepMine(lastGoodInput, provenance);
  if (s.kind !== 'brand') return;
  spareOffer(null);
  undoLoad = theirs = { input: s.input, provenance: provenanceOf(s.origin, s.baseline), lastGood: s.input, name: shownName(s.input) };
  undoBy = 'load';
  barChanged();
};

/** WORK NOT IN THE FILE YET, KEPT ON THIS COMPUTER (Q5976.4.5, owner decision A, 2026-12-23; plugin only). Figma's close
 *  can't wait or ask, so the unsaved work is sent to be kept as the person works (`keepWork`), and what an earlier session
 *  kept is offered on a card, never applied by itself. The main thread holds it (`apps/plugin/src/kept-edits.ts`). */
let keptRead: { file: string; session: string; sets: readonly unknown[] } | null = null;
subscribe('page', () => { if (page === 'start') recallOffers(); });
// #6310: a brand chosen by hand and taken off Start is the person going on without an agent.
if (PRISM3_HOST === 'figma') subscribe('page', () => { if (page !== 'start' && !firstRun() && provenance.origin.kind !== 'file') agentNotAwaited(); });
/** Set once the kept work and the file's own brand have both been heard, and what is offered is known. */
let keepReady = false;
let notRead = false;
let keptNow: 'all' | 'no-review' | 'none' = 'all';
/** What has become of each offer (`state/kept-work.ts`), and the ones the Update file out is writing. */
const book = PRISM3_HOST === 'figma' ? createKeptBook() : null!;   // the web build carries none of it
let applyFrom: string[] = [];
/** This session's own work that a Bring back took off the screen, while Undo load holds it. */
let undoAside: string | null = null;
const offerNow = (): Offer | undefined => (keepReady ? book.next(lastApplied, brandState) : undefined);

/** The brand's unsaved work (somebody's, and not what the file holds) and Start's, or null. */
const unsavedWork = (): KeptWork | null => {
  const brand = !firstRun() && !restoreFailure && replaceAsks(brandState, provenance, lastApplied) && !isSaved(lastGoodInput, lastApplied);
  const start = startWork();
  return brand || start ? { v: 1, at: Date.now(), file: keptRead?.file ?? '',
    ...(brand ? { brand: { input: lastGoodInput, origin: provenance.origin, baseline: provenance.baseline, held: lastApplied, ...(earlierModeNames() ? { modesWere: earlierModeNames() } : {}) } } : {}), ...(start ? { start } : {}) } : null;
};
let keepTimer: ReturnType<typeof setTimeout> | null = null;
let keptText: string | null = null;   // what was last sent; the first keep of a session is always sent
/** Send it, at most every 300 ms, with the last change always sent: a drag moves the brand on every frame. */
const keepWork = (): void => {
  if (!keepReady || keepTimer) return;
  keepTimer = setTimeout(() => {
    keepTimer = null;
    const now = unsavedWork();
    const text = JSON.stringify(book.state(now && { ...now, at: 0 }));
    if (text === keptText) return;
    keptText = text;
    const { own, gone } = book.state(now);
    commit.keepEdits(own, gone);
  }, 300);
};
const offersMoved = (): void => { syncErrorBar(); keepWork(); };
const showOffer = (o: Offer): void => {
  // Each said afresh: two kept in one minute read the same, and a card that is away stays away for the same words.
  const discard = o.sure ? (): void => { frame?.cards.drop('kept-work-discarded'); book.discard(o); offersMoved(); } : undefined;
  const later = o.sure ? undefined : (): void => { frame?.cards.drop('kept-work'); frame?.cards.drop('kept-work-cant-open'); book.later(o); offersMoved(); };
  const opens = o.brand ? openable(o.brand, lastApplied) : null;
  if (o.brand && !opens) {
    const text = briefFile(o.brand.input);
    onCard(message('kept-work-cant-open', [o], () => { download(...text); }, discard, later), 'kept-work', 'kept-work-cant-open');
    return;
  }
  onCard(message('kept-work', [o, lastApplied, keptRead!.file], () => {
    const here = unsavedWork(), hereFrom = book.from();
    if (opens) {
      // The brand on screen, edited or the file's own, goes to Undo load, as any load leaves it. Edits made this session are
      // kept as well, since Undo load ends with the next edit.
      const mine = standingUndo() ?? stashForLoad(shownName(brandState), replaceAsks(brandState, provenance, lastApplied));
      home = null;
      replaceWorking(() => { restoreInput(opens.input, opens.provenance, opens.input); bringModeNames(o.brand!.modesWere); });
      undoLoad = mine;
      undoBy = 'load';
      if (here?.brand) undoAside = book.aside({ v: 1, at: here.at, file: here.file, from: hereFrom, brand: here.brand });
    }
    // Start holding work of its own keeps it, and what was kept for Start is offered at the next opening.
    if (o.start && !putStart(o.start)) {
      if (!opens) { book.later(o); offersMoved(); return; }
      if (JSON.stringify(here?.start) !== JSON.stringify(o.start)) book.aside({ v: 1, at: o.at, file: o.file, start: o.start });
    } else if (o.start && !opens) setPage('start');
    book.opened(o);
    barChanged(); offersMoved();
  }, discard, later), 'kept-work', 'kept-work-cant-open');
};

/** RESET TO LAST SAVE (#4808, `state/reset-brand.ts`; owner decision 2026-12-02): at once, no confirm, with one Undo.
 *  The web returns to the last load or import, which it holds. The plugin asks the host for the brand the file holds now
 *  (the last Apply) and resets when it answers (`handleHostMessage`, `saved-input`). */
const resetBrand = (): void => {
  if (!canReset(brandState, provenance, lastApplied)) return;
  brandMenuOpen = false; pendingLoad = null;
  // Before the press away settles: in the plugin the reset waits on the host, and a typed name must not be saved first.
  dropTypedNames();
  if (commit.isFigma) { resetAsked = true; barChanged(); commit.requestSavedInput(); }
  else resetWith(null);
};
/** #7094: the offer a write has since left out of the file. */
let unwritten: UndoLoad | null = null;
/** #6776: the right-to-left sets the last reset took out of the file's queue, which its Undo puts back. */
let resetTook: readonly string[] = [];
/** The reset itself: `saved` the file's brand, or null for the last load. Undo takes back the brand as it was. */
const resetWith = (saved: BrandInput | null): void => {
  const name = shownName(brandState);
  const failed = restoreFailure;
  let keep: UndoLoad | null = null;
  resetTook = queueFollows(() => replaceWorking(() => { keep = resetToSaved(saved, name); }, false));
  undoLoad = keep;
  undoFailure = failed;
  undoBy = 'reset';
  if ((keep as UndoLoad | null)?.fell) syncErrorBar();   // #4472
  lastApplied = saved;   // the file's brand as read now is the last save; null (no brand, or the web) is the last load
  // The file's brand is on screen now, so a held boot read of it (#3697 R9) has nothing left to offer.
  if (saved && heldRestore) { heldRestore = null; heldMigrated = null; syncErrorBar(); }
  barChanged();
};

/** Remove a brand from the file (#4472, Q-AM1 A), once Brand › Modes has asked. Undo remove puts it back until the next
 *  edit or load. False when the engine refused it, and nothing changed. */
const removeFileBrand = (slug: string, name: string): boolean => {
  const keep = editWithUndo(name, () => removeBrand(slug));
  if (!keep) return false;
  undoLoad = { ...keep, removed: true };
  undoBy = 'remove';
  barChanged();
  return true;
};

/** #4472: the offer that began as a removal, as the saver has it, so it is handed over only when it changes (`barChanged`).
 *  The saver writes it, never this file: another tab's brand in the store has its own offer beside it (#6055). */
let keptRemoval: UndoLoad | null = null;
const keepRemoval = (): void => {
  const now = undoLoad?.removed ? undoLoad : null;
  if (!saving || now === keptRemoval) return;
  keptRemoval = now;
  saving.keepUndo(now?.after ? { ...now, after: now.after, by: undoBy === 'remove' ? 'remove' : 'load' } : null);
};
/** That offer after a reload (#4472): the offer the browser kept, while the brand is still as the removal left it. Called
 *  by `entry.ts` once the session has its brand. One that no longer stands, or that the engine refuses, is dropped. */
export const resumeRemoval = (): void => {
  const r = saving?.takeUndo();
  if (!r) return;
  // A removal is an edit, so its provenance is the session's own.
  const { by, ...kept } = r;
  const u: UndoLoad = { ...kept, removed: true, ...(by === 'remove' ? { provenance } : {}) };
  if (stillOffered(u, brandState, provenance) && engineRefusal(r.lastGood) === null) { undoLoad = keptRemoval = u; undoBy = by; }
  else saving!.keepUndo(null);
};

/** Undo load (#1037): the replaced brand back, with its edits and its origin, so they are still unsaved and still
 *  guarded. Offered once: the restore ends the offer. */
const undoLastLoad = (): void => {
  const u = undoLoad;
  if (!u) return;
  if (undoBy === 'remove') {
    // #4472: a removal was an edit, so its Undo is one too: it ends no restore failure, as a load would (`replaceWorking`).
    undoLoad = null;
    restoreInput(u.input, u.provenance, u.lastGood, true);
    barChanged();
    frame?.barMain.querySelector<HTMLElement>('[data-p3="brand-switcher"]')?.focus();
    return;
  }
  // #4808: Undo reset keeps the page and mode in view, as the reset did; Undo load returns to the first, as a load does.
  const failed = undoFailure, set = undoAside;
  if (PRISM3_HOST === 'figma' && set) book.back(set);
  // #6193: between two tabs' brands, the one leaving the screen can be the only copy, once the other tab has closed. So it
  // is on offer in its turn, whichever way the person goes.
  const swap = u === openedOver || u === theirs ? stashForLoad(shownName(brandState), true) : null;
  // #6614, #7094: a pick brought back over what the file now holds isn't in it, so Start's steps don't say it is (#6948).
  const elsewhere = agentNote?.keep === u || unwritten === u;
  replaceWorking(() => {
    restoreInput(u.input, u.provenance, u.lastGood, undoBy === 'reset');
    if (elsewhere) startLoaded = provenance.origin;
  }, undoBy !== 'reset');
  // #6776: an Undo here takes back a reset or a load, and neither adds to the queue, so it takes nothing out (a tick is an
  // edit, which ends the offer). Undo reset puts back what the reset took, and only that.
  if (undoBy === 'reset') queueSets(resetTook, true);
  if (undoBy === 'reset' && resetSent) { commit.postBrandTaken(resetSent, true); resetSent = 0; }
  if (u.taken) commit.postBrandTaken(u.taken, true);
  if (swap) { undoLoad = swap; if (u === openedOver) theirs = swap; else openedOver = swap; undoBy = 'load'; barChanged(); }
  // #5979: the brand is back as it was, so a file brand that did not open is again the reason the writes are off.
  if (failed) { restoreFailure = failed; build(); syncErrorBar(); barChanged(); }
};
// "Until the next edit" (Q319.2): the first edit to the loaded brand ends the offer, and a later edit back to the
// loaded values does not bring it back. A load's own notifications are skipped (`loading`).
const endUndoOnEdit = (): void => {
  const said = undoLoad?.fell;
  if (undoLoad && !loading && !stillOffered(undoLoad, brandState, provenance)) { undoLoad = null; barChanged(); if (said || agentNote) syncErrorBar(); }
};
subscribe('brand', endUndoOnEdit);
subscribe('identity', endUndoOnEdit);

/** #3982 (Q-WS1 A): the browser's leave-page prompt, armed while the brand has unsaved edits, by the rule the replace
 *  confirm asks (`needsOverwriteConfirm`), and while Undo load is on offer (#6141), which a reload would end. Disarmed
 *  otherwise (`state/leave-guard.ts`). Web only: closing the plugin is Figma's to handle, and its panel is not a page the
 *  designer navigates away from. */
let leaving: LeaveGuard | null = null;
/** Arms or disarms the leave prompt from the current provenance. Exported for `entry.ts`, which calls it once after
 *  `initSession`: a reload that restores unsaved edits (#3880) publishes no topic, so without that call the prompt
 *  would stay off until the next edit while the replace confirm already asks. Not called here at module load:
 *  `provenance` is not set until `initSession` runs. The guard is made on the first call, not at load, so this module
 *  still imports with no `window` (#896, #5013). */
export const syncLeaving = (): void => {
  if (!commit.isFigma) (leaving ??= leaveGuard(window)).sync(needsOverwriteConfirm(brandState, provenance) || startHoldsWork()
    || (!!undoLoad && undoBy === 'load')
    // #6055: while this tab isn't saving, a brand with no edits can be lost too: an import, or a file's own.
    || (!!saving && saving.state() !== 'on' && replaceAsks(brandState, provenance)));
};
subscribe('brand', syncLeaving);
subscribe('identity', syncLeaving);
subscribe('origin', syncLeaving);
subscribe('bar', syncLeaving);   // #6141: every change to the Undo load offer repaints the bar
if (PRISM3_HOST === 'figma') { for (const t of ['brand', 'identity', 'origin', 'bar'] as const) subscribe(t, keepWork); watchStart(keepWork); }
watchStart(syncLeaving);   // #6061: a scan's review with choices in it, and a pasted brief, ask before leaving too

/** #4469: Export manifest's download. DRAFT, for owner approval. It names no brand and no file: the manifest holds this
 *  file's ids, and the name stays free of a file's or a client's name wherever the copy goes. */
const MANIFEST_FILE = 'component-manifest.json';

/** Trigger a client-side file download (Blob → object URL → anchor click). */
const download = (filename: string, body: string | Uint8Array<ArrayBuffer>, mime: string): void => {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
/** An export's one download (#4303, owner decision #2425 A): a single file as itself, more than one as `<slug>.<kind>.zip`
 *  (`zip.ts`). One download also keeps a set of any size clear of Chromium's cap of 10 in a burst (#4508). */
const downloadSet = (files: readonly NamedText[], name: string, kind: string): void => {
  const d = packaged(files, `${name}.${kind}.zip`);
  download(d.name, d.body, d.mime);
};

// L-11: a design.md pasted with a bare numeric `id:` (e.g. `id: 2026`) parses `id` as a
// number; `.trim()` on a number throws and crashes BOTH exports. Coerce to string first.
/** The brand a post to the host carries: `lastGoodInput`, its words added to the session's first (#3883). A rename
 *  skips `rebuild()` (`syncIdentity`), so a post is the one moment the brand an Activity line will name is known. */
const posted = postedInput;   // the note is the store's (`postedInput`), where `test-report.ts` runs it
// The brand's file name: the engine's one rule (`brandSlug`, `web-themes.ts`), which every export surface names a brand by.
const slug = (): string => brandSlug(lastGoodInput.id);

// Both exports run off the LAST-GOOD state, never the live one (M-15). Previously tokens.json
// re-ran `brandTheme(brandState)` uncaught — a failing edit threw in the click handler (no
// download, no feedback) — and design.md serialized the failing state into a brief its own
// importer rejects. The last-good input/theme is always valid and is exactly what the ramps +
// preview already show (the errbar tells the user the current edit is what's unresolved).
/** The brand Export design.md writes: the last-good one, except after a failed restore (#1994), when it is
 *  the file's brand that failed (the brand worth rescuing), and null where nothing readable arrived. */
const briefInput = (): BrandInput | null => (restoreFailure ? restoreFailure.brand : lastGoodInput);
const slugFor = (b: BrandInput | null): string => String(b?.id || 'brand').trim().replace(/\s+/g, '-') || 'brand';
const briefSlug = (): string => slugFor(briefInput());
/** One brand, downloaded as design.md. It round-trips straight back into Import. */
const downloadBrief = (b: BrandInput): void => download(`${slugFor(b)}.design.md`, toDesignMd(b), 'text/markdown');
/** Export design.md: the brief's brand, or nothing where none arrived readable. */
const exportDesignMd = (): void => { const b = briefInput(); if (b) downloadBrief(b); };

/** Export the last-good theme's tokens as the CONSUMER set (#2552): the base, one overlay per mode and the media overlays (#5790), with no
 *  `$extensions` unless "Include build metadata" is on, shaped by the dialog's settings (#723).
 *
 *  The SAME `exportDtcg` the preview renders — one function, so the files the user gets cannot differ from the
 *  sample they were shown. With every setting at its default the output is byte-identical to the engine's
 *  committed base, overlay and media overlay files, which `test:export-parity` holds in both hosts. The single-file tree is never
 *  written: it keeps every mode but the default inside `$extensions`, so it is internal (`export-settings.ts`).
 *
 *  The set, and a split, write several files, which download as one ZIP (`downloadSet`, #4303). A light-only
 *  brand's set is three files, its base and the two media overlays (#5790), so it is a ZIP too. */
const exportTokens = (): void => {
  ensureThemeFresh();                   // #1196 — re-resolve if the namespace drifted since the last rebuild, so the tree's root and its refs agree
  const tree = buildTree(theme).tree;   // `theme` is the last-good — always valid, never throws
  downloadSet(exportDtcg(tree, slug(), exportSettings, exportMetadata), slug(), 'tokens');
};

/** #3425 — Export component specs: the component-defs export for the brand on screen (its component settings resolved)
 *  and the same as a Specs components set, from the engine function `regen` and the CLI write theirs with, through the
 *  exporter the host provides (`state/component-specs-export.ts`): the plugin's at once, the web's from its chunk,
 *  loaded on this click (#3429). Off the last-good input, like the tokens, so a failing edit cannot reach it, and that
 *  input and the slug are read at the click, so an edit made while the chunk loads does not change what downloads.
 *  One ZIP, as the token set (three files since #1325). It is the one slow export, so it starts after a frame has drawn
 *  the button busy: in the plugin the files are made in one go, which would hold that frame back. */
/** The shadcn/ui or Tailwind theme for the brand on screen (the lane after #2997): `web-themes.ts`, the projector regen
 *  writes `out/shadcn/**` and `out/tailwind/**` with, over the same consumer set the token download writes
 *  (`buildOverlaySet`, no metadata). So a committed brand downloads exactly its committed files, which
 *  `test:export-parity` holds in both hosts. Off the last-good theme, like the tokens. */
const webThemeFilesOf = (which: 'shadcn' | 'tailwind'): WebThemeFile[] => {
  ensureThemeFresh();
  const h = webThemeHandoff(buildTree(theme).tree, slug());
  return which === 'shadcn' ? shadcnFiles(h) : tailwindFiles(h);
};
const exportWebTheme = (which: 'shadcn' | 'tailwind'): void => {
  if (restoreFailure) return;
  downloadSet(webThemeFilesOf(which), slug(), which);
};

const exportComponentSpecs = async (): Promise<boolean> => {
  const input = lastGoodInput, name = slug();
  await new Promise<void>((drawn) => { afterFrame(drawn); });
  return downloadComponentSpecs(input, name, (files, n) => downloadSet(files, n, 'component-specs'));
};

// design.md import (#160): the check, the file reader and the picker's types live in `state/start-input.ts` (S12), so
// the brand menu's paste and the start window's paste are held by one check.

/**
 * THE GUARD, for every writer that replaces the working brand from the brand menu (#1033).
 *
 * `needsOverwriteConfirm` was already generic — `origin.kind !== 'none' && isDirty(...)`, with an
 * `{ kind: 'example', id }` case sitting unused in `Origin` — and the import path was the only call
 * site. So selecting an example, or "+ New brand" in the plugin, called `loadBrand` directly and
 * replaced an hour of edits with no prompt (#1033; #1034 asks for the same treatment on its own
 * button). Nothing here is new mechanism: this is the four lines `stageImport` already had, with the
 * origin passed in instead of written on the spot, so there is ONE place that decides whether a
 * replacement needs confirming rather than one per writer. Since #5979 it asks `replaceAsks`, which adds a brand that is
 * somebody's work without unsaved edits, such as the file's own.
 *
 * Reads `brandState`, the LIVE state, not `lastGoodInput` — an edit that currently fails to resolve is
 * still an edit the user would be upset to lose.
 */
const stageLoad = (input: BrandInput, origin: Origin): void => {
  if (!replaceAsks(brandState, provenance, lastApplied)) { loadReplacing(input, origin); return; }
  pendingLoad = { input, origin }; barChanged();
};

/** Name the origin for user-facing copy (#722).
 *
 *  Recognizable terms, no jargon — "origin", "provenance" and "baseline" are OUR words for this and
 *  belong in the code, not the UI (voice-standard §4: recognizable terms in labels, and this is
 *  label-register text). `none` is never reached from the one call site (the confirm only appears
 *  when the origin is not `none`) but is answered rather than asserted away, so a later caller
 *  cannot get `undefined` in a sentence.
 *
 *  TWO POSITIONS, AND ONE CASE THAT CAN TELL THEM APART (#1033, corrected in review). The confirm names
 *  the origin on both sides of its sentence: what is ARRIVING ("Replace the current brand with …") and
 *  what is AT RISK ("Your edits to … are not saved"). Four cases are already specific enough to point at
 *  something on their own — a named example, a quoted filename, the file's own brand — and read the same
 *  in either slot. `new` is the only anonymous one, and the two slots want opposite things from it:
 *  arriving, it is "a new brand", because it is not on screen yet and there is nothing to point at; at
 *  risk, it is "this new brand", because it is precisely the thing the user is looking at.
 *
 *  #1033 first collapsed both to "a new brand" so one string could serve both slots. It served neither:
 *  two clicks from boot read "Replace the current brand with a new brand? Your edits to a new brand are
 *  not saved anywhere else." — where the second phrase names something other than what it means, and
 *  reads as though the unsaved edits belong to the brand about to replace them. That was a REGRESSION of
 *  the slot #722 already had right, introduced by generalizing toward the new one. `where` is a
 *  parameter rather than a second switch for the reason the generalization was right about: two label
 *  functions differing in one case drift apart. One switch, and the one case that differs says so. */
const originLabel = (o: Origin, where: 'arriving' | 'atRisk'): string => {
  switch (o.kind) {
    case 'none': return 'this brand';
    case 'example': return `the ${BRANDS[o.id]?.name ?? o.id} example`;   // #4191 T3: the name the picker shows
    case 'new': return where === 'arriving' ? 'a new brand' : 'this new brand';
    case 'import': return `“${o.label}”`;
    case 'file': return 'this file’s brand';
  }
};

/** The overwrite confirm's sentence (#160/#722, generalized by #1033). The bar draws it (`shell/bar.ts`, S13.1)
 *  beneath the examples or in place of the import box; one sentence for all three writers that stage a load.
 *  With edits to lose, the sentence names what they are edits *to* (#722). With none (#5979, DRAFT), the brand is still
 *  somebody's work, and the sentence says how to get it back. */
const overwriteConfirm = (pending: { input: BrandInput; origin: Origin }): Message =>
  message('replace-brand', [originLabel(pending.origin, 'arriving'), isDirty(brandState, provenance) ? originLabel(provenance.origin, 'atRisk') : null,
    shownName(brandState)], () => barActions.replace(), () => barActions.cancelReplace());

/** #6258: the replace question's downloads, as one export. A question that closes takes its failure line with it. */
const SAVE_FIRST_KEY = 'save-first';
/** Tell the top bar its own state moved (UI redesign S13.1). It was `renderBar()`, which drew the bar here; the
 *  shell draws it now (`shell/bar.ts`) and repaints from the store's `bar` topic. */
const barChanged = (): void => {
  keepRemoval();
  if (!pendingLoad) forgetFailed(SAVE_FIRST_KEY);
  invalidate('bar');
  // #3697 Q-R9.1 A: a `file` load waiting on the confirm is drawn by the error strip, not the bar, so a change to the
  // pending load (staged, cancelled, or dropped as a menu closes) repaints the strip too.
  if (heldRestore || (PRISM3_HOST === 'figma' && keepReady)) syncErrorBar();
};

/** An added brand's swatch: its primary palette's color, else the file's own primary. The palette's name is the engine's
 *  naming rule, `brandPaletteName` (`brand-mode.ts`, `<slug>-primary`), which the engine's public entry does not export. */
const brandSwatch = (slug: string, mode: string): string =>
  hex(oklchToRgb(fitSrgb(brandState.brandColors?.find((c) => c.name === (theme.modePalettes?.[mode]?.swaps.primary ?? `${slug}-primary`))?.oklch ?? brandState.primary)));

/** The bar's view of this file's state: the brand menu, the import box, the pending load, the dialogs. */
const barRead = (): BarView => ({
  // #2915: the display name the Brand name field edits, else the id as written.
  brand: { name: shownName(brandState), hex: hex(oklchToRgb(fitSrgb(brandState.primary))) },
  none: firstRun(),
  menuOpen: brandMenuOpen,
  // #5345 step 2: this file's brands. On an empty file no brand has been chosen, so none is listed.
  brands: firstRun() ? [] : fileBrands(rp.modes as readonly string[], theme.customModes, shownName(brandState)).flatMap((b) => b.mode === null ? [] : [{
    key: b.mode, label: b.name, current: b.members.includes(currentMode),
    hex: b.slug ? brandSwatch(b.slug, b.mode) : hex(oklchToRgb(fitSrgb(brandState.primary))),
    desc: `${b.main ? 'Main brand · ' : ''}${b.modes} ${b.modes === 1 ? 'mode' : 'modes'}`,   // "1 mode" is DRAFT (#5345): the list has "4 modes" and "2 modes"
  }]),
  confirm: pendingLoad && pendingLoad.origin.kind === 'new' ? { text: lineOf(overwriteConfirm(pendingLoad)), failed: exportState(SAVE_FIRST_KEY) === 'failed' } : null,
  // #2909: Export is an area, so its content shows for as long as the area is open, whatever else (the brand menu, a
  // download) closes. The one mechanism that holds it open (#2995, nit 4).
  exportOpen: exportMenuOpen || page === 'export',
  home: homeBar(homeShown()),
  // #1037: APPROVED wording (owner decision Q-BK2 A, 2026-11-17), "Back to <brand>, with your edits".
  undo: undoLoad ? { hint: undoBy === 'remove' ? BRANDS_COPY.undoHint(undoLoad.name) : undoHint(undoLoad), by: undoBy } : null,
  canReset: !resetAsked && canReset(brandState, provenance, lastApplied),
  saved: saving && !firstRun() ? saving.state() === 'on' : null,
});

/** The token files' options, the list of what they write, and a sample. The preview is the REAL `projectDtcg` (through
 *  `exportPreview`) over a six-token sample of the base file, never a second renderer. */
const tokenOptions = (): NonNullable<ExportRow['options']> => {
  ensureThemeFresh();                   // #1196 — the preview must show the current namespace, same as the download
  const tree = buildTree(theme).tree;   // `theme` is the last-good — always valid, never throws
  const files = exportFileNames(tree, slug(), exportSettings, exportMetadata);
  return {
    settings: [
      // `visibleSettings` filters the ONE list by artifact and source (#720). Never a per-source list.
      ...visibleSettings('dtcg', exportSource).map((s) => ({ key: s.key, label: s.label, desc: s.desc,
        options: s.options.map((o) => ({ value: o.value, label: o.label, on: exportSettings[s.key] === o.value })) })),
      // #2552: the metadata option rides the settings list's controls, but it is not a shape setting (see its def).
      { key: METADATA_OPTION.key, label: METADATA_OPTION.label, desc: METADATA_OPTION.desc,
        options: METADATA_OPTION.options.map((o) => ({ value: o.value, label: o.label, on: (o.value === 'on') === exportMetadata })) },
    ],
    changed: exportMetadata || DTCG_SETTINGS.some((s) => exportSettings[s.key] !== s.def),
    cap: filesCap(files.length),   // #4190 V5 A: the system's voice
    files,
    sampleCap: 'A few tokens, shaped by these settings',
    sample: exportPreview(tree, slug(), exportSettings, exportMetadata).map((f) => ({ name: f.name, text: f.text })),
  };
};

/** One row of the Export page. */
const exportRow = (id: ArtifactId, name: string, desc: string): ExportRow => {
  const off = id === 'design-md' ? !briefInput() : !!restoreFailure || (id === 'component-specs' && !componentSpecsFileNames(slug()));
  // The rows for a brand that can't be exported list nothing: the files on hand would be the demo's (#2007).
  let options: ExportRow['options'] = null, broken = false;
  // #6059: the list makes the files, so a brand the engine takes but can't write would throw while the page is drawn.
  if (id === 'dtcg' && !off) try { options = tokenOptions(); } catch { broken = true; }
  const zip = (kind: string, n: number): string => `${slug()}.${kind}.zip · ${n} files`;
  const file = off || broken ? null : id === 'shadcn' ? zip('shadcn', 2) : id === 'tailwind' ? `${slug()}.tailwind.theme.css`
    : id === 'dtcg' ? zip('tokens', options!.files.length) : id === 'design-md' ? `${briefSlug()}.design.md` : zip('component-specs', componentSpecsFileNames(slug())!.length);
  const note = id === 'design-md' ? (restoreFailure ? { text: restoreFailure.brand ? BRIEF_IS_FAILED : BRIEF_NONE, hook: 'export-restore-note' } : null)
    : restoreFailure ? null   // said once, over the cards
    : (id === 'shadcn' || id === 'tailwind') && !(rp.modes as readonly string[]).includes('dark') ? { text: THEME_LIGHT_ONLY, hook: 'export-light-only-note' }   // #5978
    : id === 'component-specs' && off ? { text: SPECS_WEB_OFF, hook: 'export-specs-note' } : null;
  return { id, name, desc, file, note, options, off, busy: exportState(id) === 'busy', failed: !off && (broken || exportState(id) === 'failed') };
};

/** The Export page's content, from `export-settings.ts`, which is pure and tested under tsx (`test-export-settings.ts`):
 *  a card for each group, a row and one press for each download (#5484 Q-EX1 A). */
const exportView = (): ExportView => ({
  note: restoreFailure ? FILES_NONE : null,
  groups: exportGroups(commit.isFigma ? 'plugin' : 'web').map((g) => ({ ...g, rows: ARTIFACTS.filter((a) => a.group === g.id).map((a) => exportRow(a.id, a.label, a.desc)) })),
});

/** What the bar's controls run: each is the body the old control ran, ending in `barChanged()`. */
const barActions: BarActions = {
  // Closing the menu discards a staged load with it (#1033): an unanswered "Replace the current brand?" must not be
  // waiting behind a reopened menu.
  // The export dialog closes as the menu opens; in the plugin the Export area stays drawn (`exportOpen` in `barRead`, #2909).
  toggleMenu: () => { brandMenuOpen = !brandMenuOpen; exportMenuOpen = false; if (!brandMenuOpen) pendingLoad = null; barChanged(); },
  closeMenu: () => { brandMenuOpen = false; pendingLoad = null; barChanged(); },
  // #5345 step 2: a pick previews that brand's first appearance, so the Theme tabs write that brand's values (`modeLevers`).
  brand: (key) => { brandMenuOpen = false; pendingLoad = null; setCurrentMode(key as typeof currentMode); barChanged(); },
  // "Add a brand…" opens Start in its add mode. The working brand and its origin stay as they are while it is open.
  addBrand: () => { brandMenuOpen = false; pendingLoad = null; setPage('start'); setStartAdding(true); barChanged(); },
  // "New project…" replaces what is open with a blank one, through the guard: the confirm fires only when there are edits to lose (#1033).
  newProject: () => stageLoad(BLANK_BRAND(), { kind: 'new' }),
  replace: () => {
    const p = pendingLoad; if (!p) return; pendingLoad = null;
    // #6141: a `file` load staged here was chosen ("Load the file's brand"), so it offers Undo load as any choice does.
    // The file's brand arriving by itself loads through `loadBrand` and offers none (#1037).
    loadReplacing(p.input, p.origin);
    if (p.origin.kind === 'file' && heldRestore === p.input) heldRestoreLoaded();   // #3697 Q-R9.1 A: the offer's confirm
    else if (p.origin.kind === 'file' && fileBrandSent) movedBrandLoaded(p.input);   // #6739
  },
  cancelReplace: () => { pendingLoad = null; const moved = fileBrandSent; fileBrandSent = 0; barChanged(); if (moved) syncErrorBar(); },
  // #3982 (Q-WS1 A): the Export area's own downloads, of the brand at risk. They touch neither `pendingLoad` nor the
  // menu, so the confirm stays open and nothing loads until the designer answers it.
  // #6258: one that fails says so in the box, about the last one pressed (`runExport`'s one key for both).
  // #6565: it writes the brand on screen, which the question names, not the file's own after a failed restore.
  saveBrief: () => { void runExport(SAVE_FIRST_KEY, () => downloadBrief(lastGoodInput), barChanged); },
  saveTokens: () => { void runExport(SAVE_FIRST_KEY, exportTokens, barChanged); },
  undoLoad: () => undoLastLoad(),
  showUnsaved: () => { for (const id of ['other-tab-saved', 'not-saving'] as const) frame?.cards.recall(id); },
  reset: () => resetBrand(),
  toggleExport: () => { exportMenuOpen = !exportMenuOpen; brandMenuOpen = false; barChanged(); },
  closeExport: () => { exportMenuOpen = false; barChanged(); },
  setting: (key, value) => {
    forgetFailed('dtcg');
    if (key === METADATA_OPTION.key) exportMetadata = value === 'on';
    else exportSettings = { ...exportSettings, [key]: value };
    barChanged();
  },
  download: (id) => {
    const make: Readonly<Record<ArtifactId, () => void | Promise<boolean>>> = {
      shadcn: () => exportWebTheme('shadcn'), tailwind: () => exportWebTheme('tailwind'), dtcg: exportTokens,
      'design-md': exportDesignMd, 'component-specs': exportComponentSpecs,
    };
    void runExport(id, make[id as ArtifactId], barChanged);
  },
};

/** Clean up's Delete (#2909; the bar's prune review until #2998): only its `postPrune(…, true)` deletes, and the main
 *  thread recomputes the plan from a fresh read before it acts. Its preview's Cancel deletes nothing. */
const deletePrune = (hold?: PruneHold): void => {
  if (restoreFailure) return;
  // #3697 R6: the Delete echoes its preview's hash, so the host removes exactly the list the designer read.
  const previewHash = host.prunePreview?.previewHash ?? '';
  setHost({ pruneBusy: 'delete', prunePreview: null }); hostChanged(); commit.postPrune(posted(), true, previewHash, hold);
};


// The bar's host subscription, guarded on the chrome being mounted — the guard the switch carried.
// (The bar subscribes to `host` itself since S13.1, `shell/bar.ts`.)

/** The UI's own host-state change (a write going pending, a result asked for): told through the same two
 *  topics a host verdict invalidates, in the same order, so the bar and the Activity drawer (S1.4) each
 *  repaint from their subscription. Before S1.4 these callers named `renderBar` directly, which the drawer
 *  could not hear. */
const hostChanged = (): void => { invalidate('host'); invalidate('host:detail'); };

/** #3129 Q833 A: A QUEUE WRITE (Components' boxes, Update file's Remove, Remove all and Add all). The queue is the
 *  file's, so the write goes to the host (`add-queue`), which answers with the queue as the file then holds it, a
 *  teammate's writes included. The panel shows the write at once, and the answer replaces it. Figma only. `add` marks
 *  Components' own adds (a box turned on, Select all), which the host confirms with the add notice (#4940). */
const queueSets = (ids: readonly string[], on: boolean, add = false): void => {
  if (!commit.isFigma || !ids.length) return;
  const was = host.addQueue ?? [];
  setHost({ addQueue: on ? [...was, ...ids.filter((id) => !was.includes(id))] : was.filter((id) => !ids.includes(id)) });
  invalidate('host:update');
  invalidate('host:components');
  commit.postAddQueue(ids, on, add);
};

/** #6776: A RESET TAKES A TICK BACK, SO ITS SET LEAVES THE QUEUE. The list is the brand's, which `change` moves;
 *  the queue is the file's, which only a tick writes otherwise. A set the brand no longer gets, listed or brought by a
 *  listed one, is taken out, and answered with. A queued set the brand never listed is left as it was. */
const queueFollows = (change: () => void): string[] => {
  const gets = (): string[] => rtlChosen().map((x) => `rtl/${x.choice.id}`);
  const had = gets();
  change();
  const has = gets(), queued = host.addQueue ?? [];
  const gone = had.filter((id) => !has.includes(id) && queued.includes(id));
  queueSets(gone, false);
  return gone;
};

/** Answer a request to show a result (S11): lent to the Activity drawer, which calls it once it has opened
 *  on the result `openDetail` names, so the same pill can ask again. */
const closeOpenDetail = (): void => { if (host.openDetail === null) return; setHost({ openDetail: null }); hostChanged(); };

/** The static pending texts, one per write that has one: the page rows' pills and the Activity drawer's
 *  phase line read the same words. */
const PENDING_TEXT = { apply: 'Writing to Figma…', filesetup: 'Setting up file…', styleguide: 'Drawing style guides…', specs: 'Drawing specs…', remap: 'Changing layers…' } as const;
/** The style guide's live pending text (#1778), for the Activity drawer: the table being drawn, counted from 1. Before
 *  the first reading, and from a host build older than this one, the pre-#1778 string. The reading is the panel's own
 *  run's, or else an agent's (owner decision Q19 b): one text for both. */
const styleGuidePendingText = (): string => {
  const p = host.styleGuideState === 'pending' ? host.styleGuideProgress : agentReading('styleguide');
  return p ? withThrottleNote(`Drawing table ${Math.min(p.done + 1, p.total)} of ${p.total}…`, host.styleGuideState === 'pending' && !!host.styleGuideProgress?.throttled) : PENDING_TEXT.styleguide;
};
/** The phase line while an agent's update check, update, baseline capture or Adopt runs (#2265, #2283). None of
 *  them is a build, so none may read as one. Approved words (Q114 A). */
const CHECK_TEXT: Readonly<Record<string, string>> = { 'update-components': 'Checking the sets…', 'update-components:confirmed': 'Updating the sets…', 'update-file': 'Checking the sets…', 'update-file:confirmed': 'Updating the sets…', 'capture-baseline': 'Saving what was built…', 'adopt-members': 'Updating variants…' };
/** The phase line before a build's first boundary reports (#2088). A build the panel started names its set,
 *  by the catalog's display name for the id it posted (`componentDef`); one an agent started is a set the panel
 *  was not told, so the line names none (the owner's wording, 2026-10-05). Before #2088 this said "Button"
 *  whatever was building, a leftover from when Button was the only set (#718). */
const firstPhase = (): string => {
  const id = host.componentState === 'pending' ? host.componentDef : null;
  const name = id === null ? undefined : componentCatalog().find((e) => e.id === id)?.name;
  return name ? `Building the ${name} set…` : 'Building the set…';
};
/** The component build's phase and progress, from either reading (the panel's or the agent's). The words
 *  are `componentPendingText`'s, with the fraction moved to the progress bar. */
const componentPhase = (p: HostSession['componentProgress']): Pick<OpReading, 'phase' | 'progress'> =>
  !p ? { phase: firstPhase(), progress: null }
    : p.phase === 'retry' ? { phase: 'Linking properties again…', progress: null }
      : { phase: withThrottleNote(p.phase === 'build' ? 'Building variants…' : 'Linking nested sets…', p.throttled), progress: { done: p.done, total: p.total } };
const IDLE: OpReading = { state: 'idle', ref: null, verdict: null, summary: null, phase: null, progress: null, agent: false };
/** True while the agent's command for `k` runs and its verdict has not landed. */
const agentRunning = (k: OpKey): boolean => !!host.agentRun && host.agentRun.op === k && !host.agentRun.settled;
/** The running agent command's own reading for `k`, or null. */
const agentReading = (k: OpKey): NonNullable<HostSession['agentRun']>['progress'] =>
  agentRunning(k) ? host.agentRun!.progress : null;
/** An agent build's reading, in the panel build's shape (a style guide's `table` phase is not a build's). */
const agentBuildReading = (): HostSession['componentProgress'] => {
  const r = agentReading('components');
  return r && (r.phase === 'build' || r.phase === 'wire' || r.phase === 'retry') ? { phase: r.phase, done: r.done, total: r.total } : null;
};
/** One operation as the Activity drawer reads it (S11). Running when the panel's own slot is pending, or
 *  the agent's command for it runs (`agentRun`); `ref` is `'pending'` or the agent run's id then, so a run
 *  that ends with no verdict is the slot's old value coming back. `agent` is true while an agent's command
 *  runs it and when its verdict lands, which is the moment the drawer records it. */
const opReading = (k: OpKey, busy: boolean, settled: Omit<OpReading, 'phase' | 'progress' | 'agent'> | null, phase: () => Pick<OpReading, 'phase' | 'progress' | 'strip'>): OpReading => {
  const byAgent = agentRunning(k);
  if (busy || byAgent) return { state: 'running', ref: busy ? 'pending' : `agent:${host.agentRun!.id}`, verdict: null, summary: null, ...phase(), agent: !busy };
  if (!settled) return IDLE;
  return { ...settled, phase: null, progress: null, agent: !!host.agentRun && host.agentRun.op === k };
};
/** A write slot's verdict, as a settled reading. */
const verdictOf = (st: HostSession['applyState']): Omit<OpReading, 'phase' | 'progress' | 'agent'> | null =>
  st === null || st === 'pending' ? null : { state: st.ok ? 'ok' : 'bad', ref: st, verdict: st.headline, summary: st.summary, lines: st.lines ?? null, publish: st.publish ?? null, causes: st.causes ?? null,
    ...(st.asked ? { asked: true as const } : {}), ...(st.declined ? { declined: true as const } : {}), ...(st.cut ? { cut: true as const } : {}) };
/** The short verdicts Read-back and Prune stale show on their rows (owner decision #3 on #1956): a word or
 *  a count, with the host's full sentence in the row's details. The other rows' verdicts are already short
 *  headlines. */
const SHORT = { clean: 'Clean', failed: 'Failed', noTheme: 'No theme', notRestored: 'Not restored' } as const;
const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/** The boot read-back's result (#722): the seed pill's words and the restore refusal (#480) as its body,
 *  under a short verdict. The unrecoverable case says both halves, and is not styled as a failure: #721
 *  requires it not read as one. A read-back whose checks pass reads "Clean" even when the saved brand was
 *  not restored, the refusal in its details; "Not restored" is only for a refusal with nothing checked
 *  (the owner's approved copy, #1990). A failed restore on its own does not make the row bad: a "Clean"
 *  or "No theme" read-back after one is a normal row, not counted as needing attention and not opening the
 *  drawer (the owner's calls on #2008 and #2009), since the plugin's error bar already says the saved brand
 *  did not load. Only "Not restored", "Failed" and mismatches are bad. */
const readbackOf = (): Omit<OpReading, 'phase' | 'progress' | 'agent'> | null => {
  const o = host.seedOutcome;
  const err = host.restoreError;
  if (!o && !err) return null;
  const refused = err ? `Saved brand not restored: ${String(err).replace(/[.\s]+$/, '')}. Load an example or import a design.md.` : null;
  if (!o) return { state: 'bad', ref: err, verdict: SHORT.notRestored, summary: refused };
  const [text, ok] = o.state === 'error' ? [o.message, false]
    : o.state === 'absent' ? ['No Prism3 theme in this file. The settings start from defaults.', true]
      : [isUnrecoverable(o) ? `${o.detail.replace(/[.\s]+$/, "")}. The settings aren't stored in this file, so they start from defaults.` : o.detail, o.contractOk];
  const verdict = o.state === 'error' ? SHORT.failed
    : o.state === 'absent' ? SHORT.noTheme
      : o.contractOk ? SHORT.clean
        : o.failed > 0 ? plural(o.failed, 'mismatch', 'mismatches') : SHORT.failed;
  return { state: ok ? 'ok' : 'bad', ref: `${err ?? ''}\n${text}`, verdict, summary: [refused, text].filter(Boolean).join(' · ') };
};
/** Prune stale's short verdict: what the preview found, or what the delete removed. */
const pruneShort = (v: { ok: boolean; applied: boolean; count: number }): string =>
  !v.ok ? SHORT.failed : v.applied ? `Removed ${v.count}` : v.count === 0 ? SHORT.clean : `${v.count} stale`;
/**
 * #3326 PR 2 (Q3326.4 A, Q3390.1 A): THE RUN AS ACTIVITY DRAWS IT, one row with its steps inside. Set when a run starts and
 * kept after it ends, until the next one starts: each step that ended, with its verdict and, when the step ended on a
 * verdict of its own operation, that operation's reading as it stood then (its lines, causes and publish description).
 */
type ActivityRun = { readonly n: number; /** #6801: Docs' own run. */ readonly docs?: true; readonly steps: readonly StepKey[]; readonly ended: readonly { readonly ok: boolean; readonly warn: boolean; readonly headline: string; readonly reading: OpReading | null; readonly asked?: true; readonly cut?: true }[];
  readonly done: boolean; readonly kind: 'ok' | 'warn' | 'bad' | null; readonly verdict: string | null;
  /** #4859: the run's elapsed time, m:ss, once it ended (the panel's own clock). Activity's bar row draws it. */
  readonly took?: string | null;
  /** #5866: the toast's words for it, whether the person stopped it, and whether it left something to look at. */
  readonly say?: string | null; readonly stopped?: boolean; readonly look?: boolean;
  /** #6419: how each set the update reached went, and the title of the first version the run saved, its way back. */
  readonly results?: readonly SetResult[]; readonly version?: string;
  /** #6883: the pages whose canvas color its steps set. */
  readonly canvas?: number };
let activityRun: ActivityRun | null = null;
let activityRuns = 0;
/** The operation each step runs, whose verdict ends it. */
const OP_OF_STEP: Readonly<Record<StepKey, OpKey>> = { setup: 'filesetup', theme: 'apply', update: 'components', sets: 'components', guides: 'styleguide', specs: 'specs', cover: 'components' };
const runReading = (): UpdateReading | null => {
  const r = activityRun;
  if (!r) return null;
  return {
    n: r.n, done: r.done, kind: r.kind, verdict: r.verdict, took: r.took ?? null, say: r.say ?? null, stopped: !!r.stopped, look: !!r.look, results: r.results ?? null, version: r.version ?? null, edits: editsKeptIn(r.results), canvas: r.canvas ?? 0,
    ...(r.ended.some((x) => x.asked) ? { asked: true as const } : {}),
    steps: r.steps.map((step, i) => {
      const title = r.docs && step === 'update' ? STRIP_COPY.usage : STEP_TITLE[step];
      const op = OP_OF_STEP[step];
      const x = r.ended[i];
      if (!x) return { title, op, state: r.done ? 'skip' : i === r.ended.length ? 'running' : 'wait', words: '', lines: [], causes: [], publish: null, ref: null };
      const g = x.reading;
      return {
        title, op,
        // #6761, #6724: a step that asked, or that a Stop cut short, is no failure.
        state: x.asked || x.cut ? 'warn' : g ? kindOf(g.state === 'ok', g.verdict, g.failed) : x.ok ? 'ok' : x.warn ? 'warn' : 'bad',
        words: x.asked ? ENDING_COPY.asked : g?.verdict ?? x.headline,
        lines: g ? (g.lines?.length ? g.lines : g.summary ? [g.summary] : []) : [x.headline],
        // The step's name is the panel's, so the panel fills a cause's step (`Cause.step`).
        causes: x.asked ? [] : (g?.causes ?? []).map((c) => ({ ...c, step: c.step ?? title })),
        publish: g?.publish ?? null, ref: g?.ref ?? null, ...(x.asked ? { asked: true as const } : {}),
      };
    }),
  };
};
/** The host session's operations, lent to the Activity drawer (`shell/activity.ts`). Pure. A prune
 *  preview with something to remove is a settled run (its confirm dialog takes over); its verdict, when
 *  there is one, is the prune's result. Agent progress is the agent's own reading (`agentRun.progress`). */
const activityReading = (): ActivityReading => {
  const pv = host.pruneVerdict;
  const pp = host.prunePreview;
  const fixed = (phase: string | null) => () => ({ phase, progress: null });
  return {
    ops: {
      apply: opReading('apply', host.applyState === 'pending', verdictOf(host.applyState), fixed(PENDING_TEXT.apply)),
      // #2265: the row shows whichever the operation reported last, a build or an update check.
      components: opReading('components', host.componentState === 'pending',
        host.componentLatest === 'update' ? verdictOf(host.componentUpdate) : verdictOf(host.componentState),
        () => {
          const check = host.componentState === 'pending' ? undefined : CHECK_TEXT[host.agentRun?.cmd ?? ''];
          if (check) return { phase: check, progress: null };
          const r = componentPhase(host.componentState === 'pending' ? host.componentProgress : agentBuildReading());
          // #2700: a run of several sets names the set and its place: "Button.Destructive (2 of 4) · Building members…".
          if (!run || run.ids.length < 2 || !r.phase) return r;
          const { at, of } = positionOf(run);
          const name = componentCatalog().find((e) => e.id === currentOf(run!))?.name ?? '';
          return { ...r, phase: `${name} (${at} of ${of}) · ${r.phase}` };
        }),
      filesetup: opReading('filesetup', host.fileSetupState === 'pending', verdictOf(host.fileSetupState), fixed(PENDING_TEXT.filesetup)),
      // The tables that failed, as data, so a run where one failed draws Activity's red dot (D-RED A, decision (a)). The
      // panel's own run only: an agent's run sends no tables, and `styleGuideRun` would still be the panel's last one.
      styleguide: ((r) => ({ ...r, failed: r.agent ? 0 : host.styleGuideRun?.tables.filter((t) => t.status === 'failed').length ?? 0 }))(
        opReading('styleguide', host.styleGuideState === 'pending', verdictOf(host.styleGuideState), () => ({ phase: styleGuidePendingText(), progress: null, strip: host.styleGuideState === 'pending' ? host.styleGuideProgress : agentReading('styleguide') }))),
      prune: opReading('prune', !!host.pruneBusy,
        pv ? { state: pv.ok ? 'ok' : 'bad', ref: pv, verdict: pruneShort(pv), summary: pv.summary }
          : pp ? { state: 'ok', quiet: true, ref: pp, verdict: pruneShort({ ok: true, applied: false, count: pp.count }), summary: pp.summary } : null,
        fixed(host.pruneBusy === 'delete' ? 'Removing…' : host.pruneBusy === 'preview' ? 'Checking…' : null)),
      readback: opReading('readback', false, readbackOf(), fixed(null)),
      // #2830 Q713 A: the specs have a row of their own, like Style guides: "Drawing specs…" while
      // they are drawn, by Update file, an agent or Docs' Draw sheet (#4365), then its verdict. The Build set row never shows it.
      // #7131: a sheet's result is said on Docs, until somebody has seen it, so no toast says it there too.
      specs: opReading('specs', host.specsState === 'pending', ((v) => v && { ...v, ...(sheetLast() && sheetSeen ? { quiet: true as const } : {}) })(verdictOf(host.specsState)), fixed(PENDING_TEXT.specs)),
      // #3394 Q3394.7 A: the agent link's color overrides. Only an agent runs them, so the row is never the panel's pending.
      override: opReading('override', false, verdictOf(host.overrideState), fixed(null)),
      // #5329 Q5316.1 A: the agent's node writes, one operation, "Layer edits". Only an agent runs them, as Color override.
      layeredits: opReading('layeredits', false, verdictOf(host.layerEditsState), fixed(null)),
      // #5563: the panel's Remap run.
      remap: opReading('remap', host.remapState === 'pending', ((v) => v && { ...v, ...(typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && remapShowing() ? { quiet: true as const } : {}) })(verdictOf(host.remapState)), () => ({ phase: PENDING_TEXT.remap, progress: host.remapProgress })),
    },
    detail: host.openDetail,
    refused: host.refused,
    update: PRISM3_HOST === 'figma' ? runReading() : null,   // only the plugin runs an update; the web build drops its words here
  };
};

/** #4875: what the drawer shows running now, posted to the main thread whenever it changes, for the agent link's
 *  `activity`. Read on the topics the drawer repaints on, through the same reading (`runningRows`). */
let runningSent = '[]';
const postRunning = (): void => {
  if (!commit.isFigma) return;
  const rows = runningRows(activityReading());
  const key = JSON.stringify(rows);
  if (key === runningSent) return;
  runningSent = key;
  commit.noteRunning(rows);
};
for (const topic of ['host', 'host:detail', 'host:progress', 'host:update'] as const) subscribe(topic, postRunning);

// ── the writes the bar's controls and the Figma menu run (S1.4) ─────────────────────────────────────
// One function per write, called by its control and by its Figma menu item, so the two cannot drift.
// Each sets its own pending state and says so through `hostChanged`; the bar, the detail row and the
// Activity drawer repaint from that.
//
// WHILE A WRITE RUNS, PANEL OR AGENT, ITS CONTROLS ARE BUSY (owner decision #4 on #1956, which also fixes
// #1957): the engine Button's `isPending` (`shell/dom.ts`'s `pendingLabel`). Each run function refuses
// while its own write is out, whoever started it. That refusal is the one re-fire guard: the bar's
// control and the menu's item both call it, and neither carries a second guard a test could not tell apart.
// Before this, an agent's run left the panel's Apply ready to post a second write over the same variables.

/** True while a write of this kind runs: the panel's own slot is pending, or an agent's command runs it. */
// #3394: an agent's set-override writes the theme through Theme's own guard, so Theme is busy while it runs.
const applyBusy = (): boolean => host.applyState === 'pending' || agentRunning('apply') || agentRunning('override');
const pruneBusy = (): boolean => !!host.pruneBusy || agentRunning('prune');
const fileSetupBusy = (): boolean => host.fileSetupState === 'pending' || agentRunning('filesetup');
const componentBusy = (): boolean => host.componentState === 'pending' || host.specsState === 'pending' || agentRunning('components') || agentRunning('specs');

/**
 * THE FILE'S BRAND DID NOT RESOLVE (#1989), so Apply Theme and Prune stale are off until a brand does.
 *
 * The host's restore check (`reduce`) only asks `brandTheme` to accept the blob, so a brand the engine
 * refuses later, in resolution (a ground override), still loads: `brandState` holds the file's brand, the
 * rebuild fails, and `theme` and `lastGoodInput` stay on the boot demo. Both writes post `lastGoodInput`,
 * so either one would have written the DEMO over the file's brand, under a bar saying only that a change
 * had not applied. Set from the restore dispatch in `handleHostMessage`; cleared by the first rebuild that
 * resolves, whatever brought it (an example, an import). A later failing edit does not set it again: that
 * `lastGoodInput` is the designer's own brand, one edit back, which is what Apply has always posted.
 *
 * The bar's Apply and the Figma menu's Prune stale are DISABLED rather than guarded in `runApply`/`runPrune`:
 * those are their only callers, so a guard there could never fire and no test could tell it was gone. The
 * prune dialog's Delete is disabled the same way, because a host preview can open that dialog at any time.
 */
/**
 * #1994 widened this to the two other ways a restore fails, and each keeps the demo on screen with the
 * writes posting it:
 *   - `rejected`: `brandTheme` refuses the blob, so `reduce` drops it and nothing loads (silent before).
 *   - `unreadable`: the host could not deserialize it (`restore-input-error`, #480). No brand arrives at all.
 * In both, the DEMO is what is loaded and its edits rebuild cleanly, so "the first rebuild that resolves"
 * cannot be what turns the writes back on: a demo edit would, and Apply would post it over the file. They
 * clear when a brand LOADS, in `loadBrand` (the one caller of `loadInput`), and on nothing else: an `origin`
 * subscriber also heard "New brand" (`clearOrigin`), which loads nothing, and dropped the error bar and the
 * Export rescue with it (review of #2007). `unresolved` keeps #1989's rule, since
 * there `brandState` is the file's own brand and a rebuild that resolves is that brand, fixed.
 *
 * `brand` is what Export design.md writes in this state: the file's brand that failed, never the demo, and
 * null where nothing readable arrived, which turns that export off with the reason.
 */
type RestoreFailure = { kind: 'unresolved' | 'rejected' | 'unreadable'; reason: string; brand: BrandInput | null };
let restoreFailure: RestoreFailure | null = null;

/** #6739: the file's saved brand is another one than this window knows, as the host last looked; null while it isn't. */
let fileBrandMoved: { readonly loadable: boolean } | null = null;
/** #6739: "Load the file's brand" pressed on that line, its answer out; then the number that answer came with, while the
 *  replacement waits on the person (unsaved edits), and 0 otherwise. */
let fileBrandAsked = false;
let fileBrandSent = 0;
const loadMovedBrand = (): void => { fileBrandAsked = true; commit.requestSavedInput(); };
/** #6739: the file's brand, read for that press. With unsaved edits on screen the replace question stands in the line's
 *  place, and nothing changes until it is answered. */
const takeMovedBrand = (saved: BrandInput, sent: number): void => {
  fileBrandSent = sent;
  const unsaved = replaceAsks(brandState, provenance, lastApplied) && !isSaved(lastGoodInput, lastApplied);
  if (unsaved) { stageLoad(saved, { kind: 'file' }); syncErrorBar(); keepOnBar(); }
  else { loadReplacing(saved, { kind: 'file' }); movedBrandLoaded(saved); keepOnBar(); }
};
/** #6739: the file's brand is on screen: it is the last save, the host is told, and the line has nothing left to say. */
const movedBrandLoaded = (saved: BrandInput): void => {
  const sent = fileBrandSent;
  fileBrandSent = 0;
  fileBrandMoved = null;
  lastApplied = saved;
  if (lastError) { restoreFailure = { kind: 'unresolved', reason: lastError, brand: failedBrandOf(brandState) }; build(); return; }
  if (sent) {
    commit.postBrandTaken(sent);
    if (undoLoad) undoLoad = { ...undoLoad, taken: sent };   // #6141: Undo load tells the host it is off again
  }
  barChanged();
  syncErrorBar();
};
/** #3697 R9 (the owner's A): whether the host has answered the boot read (`restore-input` and its three siblings). */
let bootRestoreSeen = false;
/** #3697 R9: the file's brand, held because the boot read arrived after the designer had acted; null when none is held. */
let heldRestore: BrandInput | null = null;
/** #4206: the migration note for the held brand, shown once it loads; and the note for the brand on screen. */
let heldMigrated: Message | null = null;
/** #6009: the held brand's number, which the host is told once it loads; 0 for the boot read. */
let heldSent = 0;
let migratedNote: Message | null = null;
/** A control somebody types in. */
const typesIn = (n: Element | null): n is HTMLElement => !!n && n.matches('textarea, [contenteditable="true"], input:not([type]), input[type="text"], input[type="search"], input[type="number"]');
/** A press is on its way: the mouse is down, or a tap is being turned into one. A field loses the keyboard here, before the
 *  press has reached its button. */
let pressing = false;
/** The person turned the link off and the host hasn't said so yet: a slow host doesn't open Updates (#6310). */
let turnedOff = false;
const linkPressed = (on: boolean): void => { turnedOff = !on; if (!on) agentLinkOff(); };
// `main.ts` is imported with no window too (#5013).
if (PRISM3_HOST === 'figma' && typeof window !== 'undefined') {
  window.addEventListener('mousedown', () => { pressing = true; }, true);
  for (const t of ['mouseup', 'dragend'] as const) window.addEventListener(t, () => { pressing = false; }, true);
  window.addEventListener('p3-agent-link', (e) => linkPressed((e as CustomEvent<{ on: boolean }>).detail.on));
}
/** How long after a press the host has to answer it: one that turned the link off is heard before Updates looks. */
const PRESS_ANSWER_MS = 500;
/** #6310 (Q-AG3 B): Updates holds the page and takes the keyboard, so while somebody is typing it stays shut, the rail
 *  showing the run, and opens when they leave the field. Leaving by a press waits for that press to do its own job first. */
const openWhenNotTyping = (): void => {
  const field = document.activeElement;
  if (!typesIn(field)) { openUpdateFile(); return; }
  field.addEventListener('blur', () => {
    const since = updatesShown();
    const look = (): void => {
      // A second press on its way is waited for as the first was: the click runs in the same turn as `mouseup`, so a
      // timer set there comes after it.
      if (pressing) { window.addEventListener('mouseup', () => setTimeout(look, PRESS_ANSWER_MS), { once: true, capture: true }); return; }
      // Opened meanwhile, or the link off: there is nothing left to open.
      if (updatesShown() === since && !turnedOff && host.agentSeen?.on !== false) openWhenNotTyping();
    };
    if (!pressing) { setTimeout(look, 0); return; }
    window.addEventListener('mouseup', () => setTimeout(look, PRESS_ANSWER_MS), { once: true, capture: true });
  }, { once: true });
};
/** #6310 (Q-AG7 A): the load that put an agent's brand on screen; it names the brand in Updates until another load or an edit. */
let agentBrandAt: typeof provenance | null = null;
const agentBrand = (): { readonly name: string; readonly color: string } | null => (agentBrandAt === provenance && !isDirty(brandState, provenance)
  ? { name: shownName(brandState), color: hex(oklchToRgb(fitSrgb(brandState.primary))) } : null);
/** #6310: the held brand is one an agent wrote, not the person's own sent back after a change of color. */
let heldByAgent = false;
/** #6310: the held brand waits for what was typed on Start, not for an edit. */
let heldForStart = false;
/** #6310: what the card says of the agent's brand on screen; `keep` is the pick it replaced, or null when it replaced none. */
let agentNote: { readonly name: string; readonly keep: UndoLoad | null } | null = null;
/** #6310: the agent's brand waits while Start holds what was typed, so Theme and the other areas open it. */
const agentBrandWaits = (): boolean => firstRun() && !!heldRestore && heldForStart;
const openHeldBrand = (): void => { takeHeldRestore(); keepOnBar(); };
const closeMigratedNote = (): void => { migratedNote = null; syncErrorBar(); };
/** Each load's is a new one, though its words may be the last one's: a card that went by itself comes back for it. */
const noteUpdated = (m: Message): void => { frame?.cards.drop(m.id); migratedNote = m; };
/** #5068: the web's boot shows the note for a brand migrated from the browser's storage (`entry.ts`). */
export const showMigratedNote = (notes: readonly string[], look: boolean, saved: boolean): void => { noteUpdated(message('saved-brand-updated', [notes, look, saved], closeMigratedNote)); syncErrorBar(); };
/** #3697 R9: the designer has acted — chosen a brand (the sibling guards' identity test) or edited the placeholder. */
const userActed = (): boolean => provenance !== bootProvenance || isDirty(brandState, bootProvenance);
/** #3697 R9, Q-R9.1 A: the offer taken. It goes through `stageLoad`, the one place that decides whether a replacement
 *  needs confirming (#1033): with unsaved edits it stages the load and the strip shows the replace confirm in the offer's
 *  place (`syncErrorBar`); with none it loads straight away. The held brand stays held until it loads, so a Cancel puts
 *  the offer back and the edits stay. */
const takeHeldRestore = (): void => {
  const input = heldRestore;
  if (!input) return;
  stageLoad(input, { kind: 'file' });
  if (!pendingLoad) heldRestoreLoaded();   // no edits to lose: `stageLoad` loaded it (and `loadBrand` clears `pendingLoad`)
  else syncErrorBar();
};
/** #3697 R9: the held brand has loaded as the file's; finish exactly as an early restore would have (#1989's failure). */
const heldRestoreLoaded = (): void => {
  heldRestore = null;
  if (lastError) { restoreFailure = { kind: 'unresolved', reason: lastError, brand: failedBrandOf(brandState) }; build(); }
  else {
    if (heldMigrated) noteUpdated(heldMigrated);
    // #6009: the host is told the panel shows the file's brand, and Undo load tells it that it is off again (#6141).
    if (heldSent) {
      if (heldByAgent) agentBrandAt = provenance;   // an agent's own, opened from the card that held it (#6310)
      commit.postBrandTaken(heldSent);
      if (undoLoad) undoLoad = { ...undoLoad, taken: heldSent };
    }
  }
  heldSent = 0;
  heldMigrated = null;
  syncErrorBar();
};
/** The file's failed brand as a design.md, or null when it cannot be written as one. */
const failedBrandOf = (input: unknown): BrandInput | null => {
  try { toDesignMd(input as BrandInput); return input as BrandInput; } catch { return null; }
};
const BRIEF_IS_FAILED = "This is the file's saved brand, which didn't open, not the demo brand on screen.";
const BRIEF_NONE = "Nothing to export: this file's saved brand couldn't be read.";
/** Over the cards after a failed restore (DRAFT): the approved line for each file, said once for the rows it turns off. */
const FILES_NONE = "Off after a failed restore: these files would be the demo brand's, not this file's.";
/** #5978, DRAFT: a brand with Dark off exports a theme with light alone. */
const THEME_LIGHT_ONLY = 'This brand has no Dark mode, so the theme has no dark colors. To add them, turn on Dark in Brand › Modes.';
const SPECS_WEB_OFF = 'In the Figma plugin: the component specs are built from the component definitions, which the web Studio leaves out.';   // a fallback no host reaches since #3429: the plugin provides the exporter, the web a loader
/** The tooltip on every write that is off after a failed restore: one wording for every kind (owner). */
const RESTORE_OFF_HINT = "Off until a brand loads. This file's saved brand didn't open, and writing now would put the demo brand over it.";

/** #6646: no brand is chosen, so the one the panel holds is the boot placeholder, which nothing may write to the file. `none`:
 *  the file has none, and Start asks for one. `reading`: the host hasn't said yet. Null once there is one, or after a failed
 *  restore, whose writes are off with their own reason (`writeOff`). */
const noBrand = (): 'none' | 'reading' | null => (restoreFailure ? null : firstRun() ? 'none' : userActed() ? null : 'reading');
/** Apply Theme, the one place that posts it. The previous run's detail is stale the instant a new write starts, so it
 *  collapses with the state. */
let themeChoice: ThemeEditChoice | undefined;   // #678: the running step's, kept for a second try over colliding names
const runApply = (choices?: Parameters<typeof commit.postTheme>[1], replace?: true): void => {
  if (applyBusy() || restoreFailure || noBrand()) return;
  runWaits = false;   // #6615: Replace it, or a choice for the colliding names
  setHost({ applyState: 'pending', openDetail: null, collisions: null, collisionsChosen: null, brandMoved: null }); hostChanged(); applyPosted = structuredClone(lastGoodInput); if (PRISM3_HOST === 'figma') applyFrom = book.from(); commit.postTheme(posted(), choices, earlierModeNames(), replace, themeChoice); modesLanded = modesPosted();
};
/** #1909 (Q112 A): the collision choice. Apply runs Apply Theme again with a choice for every collision the refusal
 *  named; Cancel closes the list and the refusal stands. Nothing is kept: the choices ride this one post. */
const collisionsLend: CollisionsLend = {
  read: () => host.collisions,
  submit: (choices) => {
    if (applyBusy()) return;
    // The review of #3518: with the choices this attempt already used, so a renamed name someone else holds asks only once.
    runApply(withEarlier(host.collisionsChosen, choices));
  },
  cancel: () => { setHost({ collisions: null, collisionsChosen: null }); hostChanged(); },
};
/** #6009 (choice 1 A): the file's brand changed under this panel, so Update file stopped. Load reads the file's brand as
 *  Reset does, with its Undo; Replace runs the apply again for the brand the refusal was about; Cancel leaves both. */
const brandMovedLend: BrandMovedLend = {
  read: () => host.brandMoved,
  load: () => { runAsked = null; runWaits = false; resetAsked = true; loadAsked = true; setHost({ brandMoved: null }); hostChanged(); commit.requestSavedInput(); },
  replace: () => { if (runAsked) goOnReplacing(); else runApply(undefined, true); },
  cancel: () => { runAsked = null; setHost({ brandMoved: null }); hostChanged(); },
};
/** Prune stale: a dry run first, whose count the confirm dialog shows (#1521). */
const runPrune = (): void => {
  // #2909: never after a failed restore either, when the brand on screen is the demo's, not the file's (#1989).
  if (pruneBlocked() || restoreFailure) return;
  setHost({ pruneBusy: 'preview', pruneVerdict: null, prunePreview: null }); hostChanged(); commit.postPrune(posted(), false);
};
/** Set up file (#1558). `openDetail` is cleared for the reason the build clears it: the previous run's
 *  detail is stale the instant a new one starts. */
const runFileSetup = (holdCover = false): void => {
  if (fileSetupBusy()) return;
  setHost({ fileSetupState: 'pending', openDetail: null });
  hostChanged();
  commit.postFileSetup(holdCover);
};
/** Build a component set (UI redesign S8.2): the Components preview's Build button, lent as `lend.sets.run`. Refuses
 *  while a build runs, the panel's or an agent's (the one re-fire guard, #1956 decision 4), and for a set the catalog
 *  does not offer (owner decision G4 A: a set that can't be built is never posted, whatever asked). Remembers the set
 *  it posted (`componentDef`), so the verdict that answers it is recorded against that set (G9). `componentProgress`
 *  clears as well as on the result (#684): a build that throws before the executor returns posts a failed result, and
 *  one that never answers posts nothing, so a fraction from an abandoned run must not lead the next one. */
/** THE RUN OUT NOW (#2700), or null: the sets a build posts one after another (`state/build-queue.ts`), and the last
 *  run that ended, with its verdict, for the action bar's after-state. */
let run: BuildRun | null = null;
let lastRun: { run: BuildRun; verdict: { ok: boolean; headline: string; lines: string[] } } | null = null;
/** Post the run's current set, as one build always has (#1633: it builds any set it nests first). */
const postCurrent = (): void => {
  const id = run ? currentOf(run) : null;
  if (!id) return;
  setHost({ componentState: 'pending', componentProgress: null, openDetail: null, componentDef: id });
  commit.postComponents(id);
};
/** Build these sets (#2700: the action bar's selection, or Subcomponents' "Build all"), one after another. Refuses
 *  while a build runs, the panel's or an agent's (the one re-fire guard, #1956 decision 4), and drops a set the catalog
 *  does not offer (G4 A: a set that can't be built is never posted, whatever asked). */
const runSets = (kind: RunKind, ids: readonly string[]): void => {
  if (componentBusy()) return;
  const ok = ids.filter((id) => componentCatalog().some((e) => e.id === id && e.buildable));
  if (!ok.length) return;
  // #3308: each set after the queued sets it nests, so none is built twice (`depsFirst`).
  run = startRun(kind, ok, componentCatalog());
  lastRun = null;
  postCurrent();
  hostChanged();
  invalidate('host:components');
};
/** Stop after the set being built (call 16 A). */
const stopSets = (): void => { if (!run) return; run = stopRun(run); invalidate('host:components'); };
/** A set's result while a run is out (#2700): record it against the set posted, then post the next, or end the run.
 *  Called by `handleHostMessage` after the reduce and BEFORE its topics fire, so between two sets Activity reads the
 *  build as still running, and sees one result when the run ends. A run of one set keeps the plugin's own verdict. */
const runAfterResult = (m: Extract<Parameters<typeof reduce>[1], { kind: 'component-result' }>, posted: string | null): void => {
  if (!run || posted === null || currentOf(run) !== posted) return;
  const had = run.results.length;
  run = record(run, { id: posted, result: host.setBuilds.get(posted) ?? (m.ok ? 'ok' : m.completed ? 'issues' : 'failed'), headline: m.headline, causes: m.causes, ...(m.alsoBuilt ? { alsoBuilt: m.alsoBuilt } : {}) });
  // #3359: a queued set this run's builds already made is recorded, not posted (`record`); its row reads built too.
  const skipped = run.results.slice(had + 1);
  if (skipped.length) setHost({ setBuilds: new Map([...host.setBuilds, ...skipped.map((x) => [x.id, x.result] as const)]) });
  if (!run.done) { postCurrent(); return; }
  const ended = run;
  run = null;
  const verdict = ended.ids.length > 1 ? runVerdict(ended, componentCatalog()) : { ok: m.ok, headline: m.headline, lines: [...(m.lines ?? [])], causes: [...(m.causes ?? [])] };
  lastRun = { run: ended, verdict };
  if (ended.ids.length > 1) {
    // #6724: a run of sets the person stopped is no failure, on its own page either.
    setHost({ componentState: { ok: verdict.ok, headline: verdict.headline, summary: verdict.lines.join(' '), lines: verdict.lines, causes: verdict.causes, ...(cutAfter(ended) ? { cut: true as const } : {}) }, openDetail: verdict.ok ? null : 'components' });
    // #3309: the run's one result, which only the panel computes, for the agent link's `activity`.
    commit.noteActivity('components', verdict.ok, verdict.headline, verdict.lines, { causes: verdict.causes });
  }
};
/** #3128: the host refused the set the run posted, so no verdict will answer it: the run ends there, that set failed with
 *  the host's words and the rest not built, and the build stops reading as running. Without this the run waited for good
 *  on the refused set (the reducer keeps a request refused behind the panel's own run pending for that run's verdict). */
const runRefused = (message: string): void => {
  const id = run ? currentOf(run) : null;
  if (!run || !id) return;
  // #3326: the refused set's cause carries the host's words as its reason.
  const ended = record(stopRun(run), { id, result: 'failed', headline: message, causes: [{ kind: 'bad', subject: id, what: CAUSE_WHAT.failed, reasons: [message] }] });
  run = null;
  const v = ended.ids.length > 1 ? runVerdict(ended, componentCatalog()) : { ok: false, headline: RUN_COPY.failed(entryOf(componentCatalog(), id)?.name ?? id), lines: [], causes: runCauses(ended) };
  const verdict = { ok: false, headline: v.headline, lines: [...v.lines, message], causes: v.causes };
  lastRun = { run: ended, verdict };
  setHost({ componentState: { ok: false, headline: verdict.headline, summary: verdict.lines.join(' '), lines: verdict.lines, causes: verdict.causes }, componentProgress: null, componentDef: null, openDetail: 'components' });
  commit.noteActivity('components', false, verdict.headline, verdict.lines, { causes: verdict.causes });
};
/** Prune is unavailable while a prune runs AND while a theme apply runs, panel or agent: a prune reads the
 *  same variables an apply writes, so overlapping the two would race a delete against a create. */
const pruneBlocked = (): boolean => pruneBusy() || applyBusy();

/** Draw the style guides `o` names: Update file's step (#2909). */
const drawGuides = (o: StyleGuideOptions): void => {
  // The previous run's list goes with the state, so the next one's starts empty (P1).
  setHost({ styleGuideState: 'pending', styleGuideProgress: null, styleGuideRun: null, openDetail: null });
  hostChanged();
  commit.postStyleGuide(o);
};
/** Remove the tables confirmed in Updates › Clean up, by node id (Q412 A). */
const cleanUpGuides = (ids: readonly string[]): void => {
  setHost({ styleGuideCleanup: 'pending' });
  hostChanged();
  // The ones listed as nobody's go only while they still are (#7028).
  const free = host.styleGuideCatalog?.catalog.removable ?? [];
  commit.cleanUpStyleGuide(ids, ids.filter((id) => free.some((t) => t.id === id) && !host.styleGuideRetired.some((t) => t.id === id)));
};

/** #7131: what the last sheet was asked for, which History's "Run again" asks for again. */
let sheetOf: SheetAsk | null = null;
/** #7131: its dialog, until somebody has seen the result; kept here so leaving Docs loses nothing. `sheetAsked`: the same, for "Run again". */
let sheetAsk: DrawAsk | null = null, sheetAsked: DrawAsk | null = null;
/** Whether the block that says how a sheet goes is on screen. */
let sheetSeen = false;
/** #4365: whether a write holds the file, so no sheet can be drawn: any run, a person's or an agent's, a sheet's own included. */
const sheetHeld = (): boolean => componentBusy() || scopeLend.held();
/** #2909: Documentation's reads and writes, plugin only: the file's settings, kept in the file through the host. */
const documentationLend: DocumentationLend = {
  read: () => host.docSettings,
  state: { read: () => host.docsState, open: (on) => { docsOpen = on; if (on) askDocsState(); } },
  canvas: { show: (layer) => commit.selectLayers([layer]), gone: () => host.layersGone },
  off: () => writeOff(),
  save: (next, add) => commit.saveDocSettings(next, add),
  // The style guides' tables, which their sheets, choice and options are read from.
  guides: { read: () => host.styleGuideCatalog, ask: () => commit.requestStyleGuideCatalog() },
  leads: () => host.specLeads.map((id) => ({ id, name: setName(id) })),
  // #4365 PR 3: one sheet for the component its dialog names, never beside another write. It needs no brand: the file may hold none.
  sheet: {
    read: () => ({ state: host.sheetState, busy: sheetHeld() }),
    draw: (of, ask) => {
      if (sheetHeld()) return;
      sheetOf = of;
      sheetAsk = sheetAsked = ask;
      setHost({ specsState: 'pending', sheetState: 'pending' });
      hostChanged();
      commit.postDrawSheet(of);
    },
    pick: () => host.sheetPick,
    waiting: () => { const u = updateFileLend.read(); return !!u.liveDue && badgeSum(badgeParts(u.catalog, u.fileSets, u.liveDue, u.queue, u.guides)) > 0; },
    longest: () => (componentCatalog() ?? []).reduce((a, x) => (x.name.length > a.length ? x.name : a), ''),
    // Shown on the canvas, its result has been seen.
    run: () => { const s = host.sheetState; return s === null || (s !== 'pending' && s.sheet && host.layersShown.includes(s.sheet)) ? null : sheetAsk; },
    seen: () => { sheetAsk = null; hostChanged(); },
    watch: (on) => { sheetSeen = on; commit.watchSheetPick(on); },
  },
  askLeads: () => commit.requestDocsLeads(),
  // #4882 (Q-DX2 A): the button at the foot. Update file is the one write, so it starts there; `run` here says how that goes.
  update: {
    open: () => openUpdateFile(host.styleGuideCatalog?.catalog.setUp !== false),
    busy: () => !updateRun && (!!host.agentWrite || !!ownWriteView()),
    run: () => { const v = updateRun ? statusLend.read() : null; return v?.kind === 'running' ? { what: v.what, stop: v.stop, ...(updateRun?.docs ? { rows: docsRunRows(updateRun) } : {}) } : null; },
    last: () => docsLast,
    stop: () => updateFileLend.stop(),
    themeDue: () => liveShown() && themeDueOf(host.liveDue),
  },
  // #4469: Export manifest, a read of the file's component manifest, downloaded when it answers (`handleHostMessage`).
  manifest: {
    read: () => host.manifestExport,
    export: () => { setHost({ manifestExport: 'pending' }); hostChanged(); commit.requestManifest(); },
  },
};
/** #3137 Q3137.7 A: count the drawn usage panels, or remove the unedited ones (`panels-clean`). A removal waits while a
 *  write is out or after a failed restore; a count is a read. */
const panelsClean = (confirm: boolean, hold?: readonly string[], of?: 'specs' | 'earlier' | 'cover', take?: readonly string[]): void => {
  const slot = of === 'specs' ? 'specsClean' : of === 'earlier' ? 'earlierClean' : of === 'cover' ? 'coverClean' : 'panelsClean';
  if (!commit.isFigma || host[slot].busy) return;
  if (confirm && (updateRun || restoreFailure)) return;
  setHost({ [slot]: { ...host[slot], busy: confirm ? 'remove' : 'count', verdict: null, unread: null } });
  invalidate('host:update');
  commit.postPanelsClean(confirm, hold, of, take);
};

// ---- Update file (#2909 IA v2 phase 1) ------------------------------------------------------------------
// The plugin's one global write. Its checklist is `shell/update-file.ts` over `state/update-file.ts`; its run is here,
// because each step is a write this file already makes: Set up file, Apply Theme, the build queue, the style guide.
// One step at a time, in order; the next starts on the verdict of the one out (`advanceUpdate`, called by
// `handleHostMessage` after the reduce), and a failed step ends the run.
/** The run out now, or null. */
let updateRun: UpdateRun | null = null;
/** The last run that ended on a failed step, with that step's words, until the next run starts. */
let updateStopped: { readonly step: StepKey; readonly headline: string; readonly failed?: number } | null = null;
/** #4882 (Q-DX7 A): how Docs' last Update file went, when it ended short; null after one that drew everything it was to. */
let docsLast: DocsLast | null = null;
/** #6865: why the running or last Update file's Style guides step left specimens unbound, in the host's sentence; null
 *  when it left none. The step went on. */
let guidesShort: string | null = null;
/** #7203: what the run's Theme and Style guides steps kept of somebody's own, for their finished rows. */
let runKept: Partial<Record<StepKey, string>> = {};
const OUTPUT_OF_STEP: Partial<Record<StepKey, DocsOutput>> = { update: 'usage', guides: 'guides', specs: 'specs', cover: 'cover' };
const docsEnded = (r: UpdateRun, stopped: boolean): DocsLast | null => {
  const failed = r.results.filter(stepFailed), missed = [...docsMissed(r.results)], skipped = r.steps.slice(r.results.length);
  const at = OUTPUT_OF_STEP[failed[0]?.step ?? r.results[r.results.length - 1]?.step ?? r.steps[0]] ?? missed[0];
  const noted = guidesShort ? { noted: { guides: guidesShort } } : {};
  if (!at || (!missed.length && !(stopped && skipped.length))) return guidesShort ? { by: 'failure', at: 'guides', drawn: r.results.length, failed: 0, notRun: 0, why: {}, skipped: [], missed: [], ...noted } : null;
  // The step's own words for why, when the host kept no reason by item: its reading's, else its headline without the mark.
  const why = (x: StepResult): string => {
    const g = activityRun?.ended[r.results.indexOf(x)]?.reading;
    const said = unmarked(g?.summary || x.headline);
    return said.slice(said.indexOf(': ') < 0 ? 0 : said.indexOf(': ') + 2);
  };
  return { by: missed.length ? 'failure' : 'person', at: failed.length || !missed.length ? at : missed[0], drawn: r.results.length - missed.length, failed: missed.length, notRun: skipped.length,
    why: Object.fromEntries(failed.flatMap((x) => (OUTPUT_OF_STEP[x.step] ? [[OUTPUT_OF_STEP[x.step], why(x)]] : []))),
    skipped: skipped.flatMap((k) => OUTPUT_OF_STEP[k] ?? []), missed, ...(!failed.length && !skipped.length ? { through: true as const } : {}), ...noted };
};
/** #6801: the count the step running is at, where its host says one: the style guides' tables, the specs, or the usage
 *  sheets an update draws. */
const drawCount = (step: StepKey | null): { readonly done: number; readonly total: number } | null => {
  if (step === 'guides') return host.styleGuideState === 'pending' ? host.styleGuideProgress : null;
  if (step === 'specs') return stripRun?.reading?.run === 'specs' ? stripRun.reading : null;
  return step === 'update' ? stripRun?.drawing ?? null : null;
};
/** #6801: what each row of Docs' own run is doing. */
const docsRunRows = (r: UpdateRun): Partial<Record<DocsOutput, string>> => Object.fromEntries(r.steps.flatMap((k, i) => {
  const o = OUTPUT_OF_STEP[k];
  return o && i >= r.results.length ? [[o, i > r.results.length ? UPDATE_COPY.rowState.waiting : UPDATE_COPY.drawing(drawCount(k))]] : [];
}));
/** #6801: the file's Docs state as Docs' rows read it, the style guides counted in sheets; null until the host has said. */
const docsRowsNow = (): DocsState | null => {
  const s = host.docsState?.state, c = host.styleGuideCatalog;
  return s && c && !c.error ? { ...s, guides: bySheet(s.guides, sheetsBy(c.catalog.tables)) } : s ?? null;
};
/** #6615: the run that ended on a question hasn't been answered. Load the file's brand, Replace it and a choice for the
 *  colliding names answer it; Cancel doesn't, since the file is still as the run left it. */
let runWaits = false;
/** #6804: Update file's run as it was before its Theme step ended on the question of #6009, for "Replace it" to go on with. */
let runAsked: { readonly run: UpdateRun; readonly activity: ActivityRun | null } | null = null;
/** #6804: "Replace it" during Update file: the run again, at its Theme step, which writes over the file, and then the rest of what
 *  was ticked. The steps before Theme keep their results. It is a run of its own to undo and to time: the question stood between. */
const goOnReplacing = (): void => {
  if (!runAsked || updateRun || applyBusy() || restoreFailure || noBrand()) return;
  const { run: r, activity } = runAsked;
  beginRun(r);
  // The version saved before the question lacks what the file held by then, unless an earlier step of the run was after it.
  if (activity && activityRun) activityRun = { ...activity, n: activityRun.n, ...(activity.ended.length ? {} : { version: undefined }) };
  startStep(true);
};
/** Update file's run `r` starts, or goes on. */
const beginRun = (r: UpdateRun): void => {
  runAsked = null;
  runWaits = false;
  updateStopped = null;
  updateRun = r;
  docsLast = null;
  guidesShort = null;
  runKept = {};
  activityRun = { n: ++activityRuns, ...(r.docs ? { docs: true as const } : {}), steps: [...r.steps], ended: [], done: false, kind: null, verdict: null };
  stripRun = startStripRun(Date.now());
  commit.postUpdateRun(activityRuns, true, { steps: r.steps, docs: !!r.docs, ...(r.sets.length ? { adds: r.sets } : {}) });   // #6722: before its first part
  writesMoved();
};
/** #5410: Docs' style guides are set to None, as the host last said. */
const guidesNone = (): boolean => readSaved(host.docSettings?.styleGuide)?.choice === 'none';
/** The style-guide step asked for a fresh catalog and waits for it, to draw with Documentation's saved settings. */
let guidesWait = false;
/** #4762: the table keys the Style guides step asked for, so its result takes them out of Docs' queue. */
let guidesDrawn: string[] = [];
/** Q2909.8 A: what the person reviewed, set by set, and where the `update` step is: checking fewer sets again, or
 *  waiting on the update's verdict. */
let updateReviewed: readonly CheckedSetView[] = [];
/** #6824: and the ones that check couldn't read. */
let updateRefused: readonly string[] = [];
let updatePhase: 'recheck' | 'apply' | null = null;
/** #6631: the hand-edit choices the last run dropped, made over other edits than its check again read. */
let updateDropped: ReadonlyMap<string, DroppedChoice> = new Map();
/** #3308 (Q3308.4 A): the `cover` step is the in-place update over no sets. Its check and its apply read and write only
 *  what the file owes beyond its sets, the cover and About this library first; the apply's finish draws both. */
const COVER_UPDATE: NonNullable<UpdateRun['update']> = { defs: [], previewHash: '', handEdits: 'keep' };
/** The in-place update the step running applies: the ticked sets' for `update`, none for `cover`. */
const inPlaceOf = (step: StepKey | null): NonNullable<UpdateRun['update']> | null => (step === 'cover' ? COVER_UPDATE : step === 'update' ? updateRun?.update ?? null : null);
/** The brand Update file measures against (Q699 A, #3023 Q701 B): the one the panel holds (Apply's own
 *  `lastGoodInput`) when Theme is ticked, as the run's Theme step applies it; with Theme unticked, none, so the host
 *  measures against the brand the file keeps (`brandFor`). The due read, the check and the update agree either way. */
const panelBrand = (theme: boolean): BrandInput | undefined => brandFor(theme, posted());
/** Whether the run out (or the one that just ended, `steps`) writes the theme. */
const runTheme = (steps: readonly StepKey[] | undefined): boolean => !!steps?.includes('theme');
/** `now`: the last check of the sets it updates, where that isn't the one the person reviewed. */
const postUpdate = (u: NonNullable<UpdateRun['update']>, previewHash: string, now = updateReviewed): void => {
  updatePhase = 'apply';
  commit.postUpdateSets(u.defs, previewHash, u.handEdits, panelBrand(runTheme(updateRun?.steps)), u.sets, u.retire, updateRun?.holdCover, u.dropSizes, seenOf(u.defs, updateReviewed, now), blockedOut(u.defs, updateReviewed, updateRefused), unshownBreaks(u.defs, updateReviewed, now));
};
const updateChanged = (): void => { hostChanged(); invalidate('host:update'); };
/** The run after the step out ended: record it, then start the next or end the run. */
const endStep = (ok: boolean, headline: string, warn = false, own = false, sets: number | null = null, usage: number | null = null, missed: StepResult['missed'] | null = null, failed = 0, how: Pick<StepResult, 'asked' | 'cut'> = {}): void => {
  if (!updateRun) return;
  const step = stepOf(updateRun);
  const steps = updateRun.steps;
  // #3326 PR 2: the step as Activity draws it. `own`: it ended on its operation's own verdict, so that reading is the step's.
  const reading = own && step ? activityReading().ops[OP_OF_STEP[step]] : null;
  // #6761: a question asked before anything was written leaves nothing for a saved version to undo.
  if (how.asked) runWaits = true;
  if (activityRun && how.asked && !activityRun.ended.length) activityRun = { ...activityRun, version: undefined };
  if (activityRun) activityRun = { ...activityRun, ended: [...activityRun.ended, { ok, warn: !ok && warn, headline, reading: reading && reading.state !== 'running' && reading.state !== 'idle' ? reading : null, ...(how.asked ? { asked: true as const } : {}), ...(how.cut ? { cut: true as const } : {}) }] };
  updateRun = stepDone(updateRun, ok, headline, warn, sets, usage, missed, failed, how);
  // #6615: only a step that failed is kept as where the last run stopped.
  const ended = updateRun.results[updateRun.results.length - 1];
  if (step && ended && stepFailed(ended)) updateStopped = { step, headline, ...(failed ? { failed } : {}) };
  if (stripRun) stripRun = stepEnded(stripRun, Date.now());
  if (updateRun.done) {
    const n = activityRuns;
    // #4859 (option C, replacing Q3170.6 A): the strip draws no result line. The run's words, tone and elapsed time go to
    // Activity's bar row and the run's row, and the strip goes when the run ends.
    const ended = Date.now();
    const line = stripRun ? stripVerdict({ results: updateRun.results, steps, stopped: updateRun.stopping, run: stripRun, now: ended, nameOf: setName, icons: !!updateRun.update?.retire?.length, edits: editsKeptIn(activityRun?.results), loose: looseIn(activityRun?.results), docs: updateRun.docs }) : null;
    let said: string | null = null;
    startDrewLast = startDrawsAll(updateRun);
    if (PRISM3_HOST === 'figma' && startWaits()) {
      const built = steps.includes('sets') ? lastRun?.run.results.filter((x) => x.result !== 'failed').length ?? 0 : 0;
      startDone = startEnded(startDone, updateRun, stripRun ? elapsed(ended - stripRun.startedAt) : '', built, stripRun ? ended - stripRun.startedAt : 0);
      said = startSaid(startDone, updateRun, built);
    }
    // #3326 PR 2: the run's row reads the run's verdict, its tone and its words (#3170), or, with no clock, its steps'.
    if (activityRun) {
      const worst = updateRun.results.some(stepFailed) ? 'bad' : updateRun.results.some((x) => !x.ok) || activityRun.ended.some((x) => x.reading && kindOf(x.reading.state === 'ok', x.reading.verdict, x.reading.failed) !== 'ok') ? 'warn' : 'ok';
      const kind = line?.tone ?? worst, stopped = !!line?.stopped;
      const look = !!activityRun.look || updateRun.results.some((x) => x.warn);
      activityRun = { ...activityRun, done: true, kind, verdict: line?.what ?? null, took: stripRun ? elapsed(ended - stripRun.startedAt) : null, look, stopped,
        say: line && (stopped || (kind === 'ok' && !look)) ? `${said ?? line.say}${canvasWords(activityRun.canvas)}` : null };
    }
    // #3309: Update file's run as the panel words it, and each step's verdict, for the agent link's `activity`.
    // #4875: with the steps as the drawer draws the ended run (`runReading`), each with its lines, causes and publish
    // description, so the agent link's `activity` reads the run the drawer shows. Posted after the run is marked done,
    // so a step the run never reached reads `skip`.
    if (line) commit.noteActivity('update', line.tone === 'ok', line.what, [line.n, line.sub, ...updateRun.results.map((r) => `${r.step}: ${r.ok ? 'ok' : 'not ok'}, ${r.headline}`)],
      { steps: activitySteps(runReading()) });
    if (updateRun.docs) docsLast = docsEnded(updateRun, line?.stopped ?? false);
    const guidesReached = updateRun.results.some((x) => x.step === 'guides');
    stripRun = null;
    updateRun = null;
    updatePhase = null;
    // #5413: a run with no Style guides step settles a record from before the choice too; that step keeps its own.
    if (!steps.includes('guides')) keepGuides([]);
    // #7203: a run that reached no Style guides step, with none in it or stopped or failed before it, reads the tables again.
    if (commit.isFigma && steps.includes('theme') && host.styleGuideCatalog && !guidesReached) commit.requestStyleGuideCatalog();
    writesMoved();
    // Q2909.8 A: what is due now, and the hand edits after it, so the badge and the statuses follow the run.
    setHost({ handPass: 'running', handEdits: new Map(), updateCheck: null, updateProgress: null });
    // #3129 Q3129.2 A, Q3129.3 A: the run ends with a queue write of no ids, which clears the keys of the sets the file
    // now holds and of the defs the engine no longer builds. A set the run built has had its key cleared already.
    commit.postAddQueue([], false);
    askFileSets(runTheme(steps));
    commit.requestHandEdits();
    // #4488: the run may have set drawings aside, so a list of Earlier docs already read is read again.
    if (host.earlierClean.count) panelsClean(false, undefined, 'earlier');
    updateChanged();
    commit.postUpdateRun(n, false);   // #6722: after the run's last records, History's among them
    return;
  }
  startStep();
};
/** Start the step the run is on. A write that refuses to start (its own run is out, the panel's or an agent's) ends the
 *  step as failed with the reason, so the run never waits on a verdict that is not coming. */
const startStep = (replace?: true): void => {
  const step = updateRun ? stepOf(updateRun) : null;
  if (!step || !updateRun) return;
  if (stripRun) stripRun = heard(stripRun, Date.now());
  const busy = 'This step is already running. Try again when it ends.';
  if (step === 'setup') { runFileSetup(!!updateRun.holdCover); if (host.fileSetupState !== 'pending') { endStep(false, busy); return; } }
  else if (step === 'theme') { themeChoice = updateRun.edits; runApply(undefined, replace); if (host.applyState !== 'pending') { endStep(false, busy); return; } }
  else if (step === 'update') {
    const u = updateRun.update;
    if (!u || componentBusy()) { endStep(false, busy); return; }
    // The check's own hash when the update covers exactly the sets it read; else those sets are checked again first.
    if (u.previewHash) postUpdate(u, u.previewHash);
    else { updatePhase = 'recheck'; setHost({ updateCheck: 'pending', updateProgress: null }); askCheck(u.defs, runTheme(updateRun.steps)); }
  }
  else if (step === 'sets') { runSets('selection', updateRun.sets); if (!run) { endStep(false, busy); return; } }
  else if (step === 'specs') {
    if (componentBusy()) { endStep(false, busy); return; }
    setHost({ specsState: 'pending' }); commit.postDrawSpecs();
  }
  else if (step === 'cover') {
    // #3308 (Q3308.4 A): checked first, for the hash the apply echoes, as an update the checklist did not check is.
    if (componentBusy()) { endStep(false, busy); return; }
    updatePhase = 'recheck'; setHost({ updateCheck: 'pending' }); askCheck(COVER_UPDATE.defs, runTheme(updateRun.steps));
  }
  else if (agentRunning('styleguide') || host.styleGuideState === 'pending') { endStep(false, busy); return; }
  else { guidesWait = true; commit.requestStyleGuideCatalog(); }
  updateChanged();
};
/** Keep Docs' style-guide record as a run leaves it (`recordAfter`), if it moved. */
const keepGuides = (drawn: readonly string[]): void => {
  const d = host.docSettings, c = host.styleGuideCatalog;
  const rec = d && c && !c.error ? recordAfter(c.catalog, readSaved(d.styleGuide), drawn) : null;
  // #5817: `guidesDrawn`: the file keeps its own style-guide settings, less these tables from its queue.
  if (d && rec) commit.saveDocSettings({ panels: d.panels, cover: null, styleGuide: rec, guidesDrawn: drawn });
};
const STEP_OF_OP: Partial<Record<OpKey, StepKey>> = { filesetup: 'setup', apply: 'theme', components: 'sets', styleguide: 'guides', specs: 'specs' };
const advanceUpdate = (m: Parameters<typeof reduce>[1], prev: HostSession): void => {
  const step = updateRun ? stepOf(updateRun) : null;
  if (!step) return;
  if (step === 'setup' && m.kind === 'file-setup-result') { endStep(m.ok, m.headline, m.completed === true, true); return; }
  // #4876: a run that drew every spec, some with a note, did all it was asked (`completed`).
  if (step === 'specs' && m.kind === 'component-update-result') { endStep(m.ok, m.headline, m.completed, true); return; }
  if (step === 'theme' && m.kind === 'apply-result') {
    if (m.kept) runKept = { ...runKept, theme: m.kept };
    const moved = m.brandMoved && !m.brandMoved.edits;   // #678: what the row lists has no dialog
    if (!m.ok && moved) runAsked = { run: updateRun!, activity: activityRun };
    endStep(m.ok, m.headline, false, true, null, null, null, 0, !m.ok && (moved || m.collisions) ? { asked: true } : {});
    return;
  }
  if ((step === 'update' || step === 'cover') && updatePhase === 'recheck' && m.kind === 'update-check') {
    const u = inPlaceOf(step)!;
    // #6014: Stop pressed while the sets were checked again. The host's own words for a Stop before the first write.
    if (updateRun!.stopping) { updatePhase = null; endStep(false, '⚠ stopped before writing: nothing updated'); return; }
    // #6758: one it can't read any more is sent with the rest, and the update leaves it, named with why.
    const unread = (m.refused ?? []).map((x) => x.def);
    if (m.error) { updatePhase = null; endStep(false, UPDATE_COPY.checkError(m.error, leftOutOf(updateRun!, setName), true)); return; }
    // #6631: a set Theme unblocked can have been edited meanwhile, and no choice is sent over edits it wasn't made for.
    const held = choicesHeld(Object.fromEntries(Object.entries(u.sets ?? {}).filter(([id]) => !unread.includes(id))), updateReviewed, m.sets);
    if (step === 'update') updateDropped = held.dropped;
    // #6824: one changed since the person's check is the plugin's to leave, by name, and the rest go on.
    postUpdate({ ...u, sets: held.sets }, m.previewHash, m.sets);
    return;
  }
  // #3711 (Q-UF3 A): an update that wrote every set, some left to check, did all it was asked: the run goes on (`warn`),
  // as past a To add step with problems (#3308). A set that stopped or was refused, or a stop asked for, still ends it.
  if ((step === 'update' || step === 'cover') && updatePhase === 'apply' && m.kind === 'component-update-result') { updatePhase = null; if (activityRun) activityRun = { ...activityRun, ...(m.look ? { look: true } : {}), ...(m.canvas ? { canvas: (activityRun.canvas ?? 0) + m.canvas } : {}), ...(m.results && step === 'update' ? { results: m.results } : {}) }; endStep(m.ok, m.headline, m.completed, true, m.sets ?? null, m.usage ?? null, m.missed ?? null); return; }
  // The build queue posts its sets one after another (`runAfterResult`); the step ends with the queue.
  // #3308: a queue that built every set, some with problems, did all it was asked: the run goes on (`warn`). A set that
  // failed, or a stop that left sets unbuilt, still ends it.
  if (step === 'sets' && m.kind === 'component-result' && prev.componentState === 'pending' && !run) {
    const all = lastRun ? lastRun.run.results.length === lastRun.run.ids.length && lastRun.run.results.every((x) => x.result !== 'failed') : m.completed;
    const cut = lastRun && updateRun!.stopping ? cutAfter(lastRun.run) : null;
    endStep(lastRun?.verdict.ok ?? m.ok, lastRun?.verdict.headline ?? m.headline, all, true, null, null, null, lastRun ? failedOf(lastRun.run) : 0, cut ? { cut } : {});
    return;
  }
  if (step === 'guides' && guidesWait && m.kind === 'style-guide-catalog') {
    guidesWait = false;
    // #6065: a read that failed lists no tables, so the step would draw none and end as done. The tables stay due.
    if (m.error) { endStep(false, `Couldn’t read the style guides: ${m.error}`, false, true); return; }
    // #4762: the queued tables the file lacks and the stale ones, read against the file's catalog as it is now, with
    // Documentation's saved options (Q2909.23 A).
    const rec = readSaved(host.docSettings?.styleGuide);
    const o = guidesDrawOptions(m.catalog, rec);
    guidesDrawn = o.tables ?? m.catalog.tables.map((t) => t.key);
    drawGuides(o);
    return;
  }
  if (step === 'guides' && !guidesWait && m.kind === 'style-guide-result') {
    // #4762: a run that drew its tables takes them out of Docs' queue, as a built set leaves Components' (#3129); a failed
    // run leaves the queue as it was.
    // #6865: unbound specimens fail nothing: the sheets are drawn, so the run goes on. A stopped run's are not all drawn.
    keepGuides(m.ok || (m.short && !m.stopped) ? guidesDrawn : []);
    guidesDrawn = [];
    guidesShort = m.short ?? null;
    if (m.kept) runKept = { ...runKept, guides: m.kept };
    endStep(m.ok, m.headline, !!m.short, true);
    // #4762 (re-review finding 3): the file's tables as the run left them. The catalog the step read still marks the
    // tables it redrew as changed, so without a fresh one the badge kept counting ", style guides" until Update file or
    // Docs › Style guides next opened. Asked whatever the verdict: a failed run may have drawn some tables.
    if (commit.isFigma) commit.requestStyleGuideCatalog();
    return;
  }
  // A panel request the host declined behind an agent's run gets no verdict: the step ends with the host's words.
  const refusedStep = STEP_OF_OP[host.refused?.op ?? 'readback'];
  // #3326 PR 2: a set the To add step posted that the host refused carries the queue's own verdict (`runRefused`), so that
  // verdict is the step's.
  if (m.kind === 'refused' && !m.agent && (refusedStep === step || ((step === 'update' || step === 'cover' || step === 'specs') && refusedStep === 'sets'))) { updatePhase = null; endStep(false, m.message, false, step === 'sets' && !!lastRun); }
};
/** #3081 Q810 A: THE BADGE, LIVE. Update file's badge counts everything Update file would change: the sets due against
 *  the brand the panel holds, and one item for Theme changes the file does not hold yet. The panel asks for the count
 *  after a setting changes (`brand`, and `identity`, which edits the name without a rebuild) and after each write's
 *  verdict. It waits `DUE_DEBOUNCE_MS` after the last of a burst and asks once. The host answers from the ledger and the
 *  stored brand alone (`due-request`, `fileDue` in the plugin), never the full check. Apply Theme does not reset the
 *  panel's own `isDirty` baseline (`provenance` is reassigned only by a load), so the Theme item is the host's reading
 *  of the file's stored brand, which Apply Theme writes. Nothing is asked, and no live answer is shown, while no brand is
 *  chosen (the boot placeholder before the host's restore answers, or the start moment), or after a failed restore, when
 *  the brand on screen is the demo's: the badge then keeps the read at load (`liveShown`). */
let dueSeq = 0;
/** #4882: whether Docs is on screen, which asks what each output is in the file as it opens and with each recount. */
let docsOpen = false, docsSeq = 0;
const askDocsState = (): void => { if (commit.isFigma) commit.requestDocsState(++docsSeq); };
let dueTimer: ReturnType<typeof setTimeout> | null = null;
// #3137: and Documentation's answer (the panels switch moves the Usage panels item) and Clean up's panels removal.
const DUE_AFTER: ReadonlySet<string> = new Set(['file-sets', 'apply-result', 'component-result', 'component-update-result', 'file-setup-result', 'agent-finished', 'doc-settings', 'panels-clean-result', 'updates-off']);
/** Whether the panel holds a brand of its own to count against: one is chosen, and it resolved. */
const liveShown = (): boolean => !restoreFailure && !firstRun() && provenance !== bootProvenance;
const recountDue = (): void => {
  if (!commit.isFigma) return;
  if (dueTimer !== null) clearTimeout(dueTimer);
  dueTimer = setTimeout(() => {
    dueTimer = null;
    if (!liveShown()) return;
    commit.requestDue(posted(), ++dueSeq,
      // #6009: an imported brand in a file that holds none is the person's work too, edited or not.
      canReset(brandState, provenance, lastApplied) || (!lastApplied && provenance.origin.kind === 'import'), earlierModeNames());
    if (docsOpen) askDocsState();
  }, DUE_DEBOUNCE_MS);
};
/** #6065: the count that will cover the brand's last change. Until its answer lands, the one held is about the brand before
 *  that change, so nothing may say the file is up to date from it (`counting`). A recount asked for any other reason leaves
 *  the held answer true, so it is not one of these. */
let dueCovers = 0;
const brandMoved = (): void => { dueCovers = dueSeq + 1; recountDue(); };
const counting = (): boolean => commit.isFigma && liveShown() && (host.liveDue?.seq ?? 0) < dueCovers;
subscribe('brand', brandMoved);
subscribe('identity', brandMoved);
// ---- the status strip (#3170 part 2, Q3170.1–6 A) -----------------------------------------------------------
// What the strip says is `state/status-strip.ts`; here are the readings it is fed. The read after open, a page at a time
// (cleared by the scan's `finish` reading, #5190: after the hand-edit pass, and after a failed read); and Update file's run, from its start to its end (#4859: no result line
// after it; the result is Activity's bar row).
let stripRead: StripRead = null;
let stripRun: StripRun | null = null;
/** #3189: an agent's Capture baseline or Adopt, from its first reading to the agent's command ending. */
let stripAgent: StripAgent = null;
// #5510: the plugin's catalog holds the right-to-left sets the brand on screen lists. The web builds none.
if (PRISM3_HOST === 'figma') readRtlListedFrom(rtlListed);
const setName = (id: string): string => displayNameOf(componentCatalog(), id);
/** A reading the host posted, or a message that tells the strip the run is still answering. The update's and Apply
 *  Theme's readings count only while the panel's own step of that kind is out: an agent's run posts none, and a reading
 *  queued behind a step's verdict belongs to no step. */
const stripHears = (m: Parameters<typeof reduce>[1]): void => {
  const step = updateRun ? stepOf(updateRun) : null;
  // #3189: an agent's Capture baseline or Adopt, set by its readings and cleared when its command ends (`agentHeard`).
  const agent = agentHeard(stripAgent, m);
  if (agent !== stripAgent) { stripAgent = agent; invalidate('host:run'); }
  if (m.kind === 'run-progress') {
    if (m.run === 'read') { if (m.phase !== 'draw') stripRead = readHeard({ ...m, phase: m.phase }); }
    else if (stripRun && ((m.run === 'update' && step === 'update' && updatePhase === 'apply') || (m.run === 'apply-theme' && step === 'theme') || (m.run === 'specs' && step === 'specs')))
      stripRun = withReading(stripRun, { run: m.run, phase: m.phase, item: m.item, done: m.done, total: m.total, throttled: m.throttled }, Date.now());
    // #3308: the cover step's update is heard, so the strip does not read it as silent; its count is not the update's.
    else if (stripRun && m.run === 'update' && step === 'cover' && updatePhase === 'apply') stripRun = coverHeard(stripRun, m.phase, Date.now(), m.throttled);
    invalidate('host:run');
    return;
  }
  if (stripRun && (m.kind === 'component-progress' || m.kind === 'style-guide-progress' || m.kind === 'update-check' || m.kind === 'update-check-progress')) { stripRun = heard(stripRun, Date.now(), (m.kind === 'component-progress' || m.kind === 'style-guide-progress') && m.throttled); invalidate('host:run'); }
};
/** Q3170.3 A: why every control that writes to the file is off now, or null: after a failed restore (#1989), or while
 *  Update file's run is out. The hover reason says which. */
const writeOff = (): string | null => (restoreFailure ? RESTORE_OFF_HINT : updateRun ? STRIP_COPY.busy : null);
/** Update file's run started or ended: the writing controls repaint, on every page that draws one. */
const writesMoved = (): void => { invalidate('host:run'); invalidate('host:components'); invalidate('host'); };
const statusLend: StatusLend = {
  read: () => stripView({
    read: stripRead, agent: stripAgent, run: stripRun, now: Date.now(), nameOf: setName,
    step: updateRun && stepOf(updateRun) ? { step: stepOf(updateRun)!, docs: updateRun.docs, stopping: updateRun.stopping, ...(endsRun(updateRun, !!stripRun?.drawing) ? { ends: true as const } : {}), queue: run && currentOf(run) ? { id: currentOf(run)!, at: run.results.length + 1, of: run.ids.length } : null } : null,
  }),
  stop: () => updateFileLend.stop(),
};
/** #4992 S2: what Update file's run is doing now, for the Updates drawer's rows (`RunNow`). The running step's words and
 *  its own count are the ones Activity and the strip already say: a set's build (`componentPhase`, its variants), the
 *  style guides' tables, Set up file's pending words, and the strip's for Apply Theme (its stages) and the update (its
 *  set, uncounted inside it). */
const runNowOf = (): RunNow | null => {
  if (!updateRun || !stripRun) return null;
  const v = statusLend.read();
  const step = stepOf(updateRun);
  const reading = stripRun.reading;
  let line: string | null = v.kind === 'running' ? v.what : null;
  let fill: RunNow['fill'] = null;
  if (step === 'sets') { const p = componentPhase(host.componentState === 'pending' ? host.componentProgress : null); line = p.phase; fill = p.progress; }
  else if (step === 'guides' && host.styleGuideState === 'pending') { line = styleGuidePendingText(); fill = host.styleGuideProgress ? { done: host.styleGuideProgress.done, total: host.styleGuideProgress.total } : null; }
  else if (step === 'setup') line = PENDING_TEXT.filesetup;
  else if (step === 'theme' && reading?.run === 'apply-theme' && reading.phase === 'work') fill = { done: reading.done, total: reading.total };
  // The build queue's results, while it builds, and once the sets step has ended (`lastRun`, this run's queue by then).
  const results = (run ?? lastRun?.run)?.results ?? [];
  if (step === 'specs' || step === 'update') fill = drawCount(step) ?? fill;
  return { built: run ? run.ids.slice(0, run.results.length) : [], building: run ? currentOf(run) : null, line, fill,
    failed: results.filter((x) => x.result === 'failed').map((x) => x.id), issues: results.filter((x) => x.result === 'issues').map((x) => x.id),
    clock: elapsed(Date.now() - stripRun.startedAt), still: v.kind === 'running' ? v.still : null };
};

/** Update file's reads and writes, lent to the shell (`shell/update-file.ts`). */
/** #2069 (Q116 A): Report a problem's inputs: the build, the engine, the host, each operation's latest result, and the
 *  brand the panel holds (included only if the person opts in; read either way, so its words can be taken out). */
const reportLend: ReportLend = {
  read: () => {
    const r = activityReading();
    return {
      stamp: PRISM3_BUILD, engine: ENGINE_VERSION, host: commit.isFigma ? 'figma' : 'web',
      activity: (Object.keys(r.ops) as (keyof typeof r.ops)[]).map((k) => ({ title: OP_TITLE[k], verdict: r.ops[k].verdict, lines: r.ops[k].lines ?? (r.ops[k].summary ? [r.ops[k].summary!] : []), agent: r.ops[k].agent })),
      // #3883: after a failed restore the brand to include is the file's (`briefInput`, as Export design.md reads it), not
      // the boot demo's. The scrub list is every brand the session held, plus the live one, the failed restore's and a held one.
      brand: briefInput() as unknown as Record<string, unknown> | null,
      seen: mergeWords(sessionBrandWords(), ...[brandState, restoreFailure?.brand, heldRestore].map((b) => brandWords(b as unknown as Record<string, unknown> | null))),
    };
  },
  openUrl: (url) => commit.openIssue(url),
};
/** #4992 S5 (boards B8, B9): the agent's write out now, as the Updates drawer's tagged row draws it: its operation in the
 *  words the agent's run notice uses (`AGENT_RUN_WORDS`), its own reading where its operation counts its work (a build's
 *  variants, a style guide's tables), and what it stops after where a person can stop it (`STOPPABLE`). */
const agentWriteView = (): AgentRunView | null => {
  const w = host.agentWrite;
  if (!w) return null;
  const p = host.agentRun && host.agentRun.id === w.id && !host.agentRun.settled ? host.agentRun.progress : null;
  // #5823: Capture baseline and Adopt post their readings to the panel directly (#3189), so theirs is the strip's.
  const s = w.cmd === 'capture-baseline' || w.cmd === 'adopt-members' ? stripAgent : null;
  const n = p ?? (s && s.total > 0 ? s : null);
  const item = p?.item ? setName(p.item) : null;
  // #6714: an update's last set is the host's to say, since only it knows whether style guides follow (`last`); a style
  // guide's count is the tables already drawn, so its last is under way once all but one are.
  const last = p?.phase === 'table' ? (p.total > 0 && p.done >= p.total - 1 ? STRIP_COPY.lastTable : null)
    : p?.last === 'usage' ? STRIP_COPY.lastItem(STRIP_COPY.usage)
    : p?.last ? (item ? STRIP_COPY.lastItem(item) : STRIP_COPY.lastFinishing) : null;
  return { id: w.id, title: AGENT_RUN_WORDS[w.cmd] ?? w.cmd, progress: n ? { done: n.done, total: n.total } : null, item, clock: soloClock(w.id),
    stopsAfter: STOPPABLE.has(w.cmd) ? (w.cmd === 'style-guide' || p?.phase === 'table' ? 'table' : 'set') : null, ...(last ? { last } : {}) };
};
/** #5823: a person's write out now that is not Update file's run: a sheet for the selected component (#4365), a removal in Clean up, a style guide or a
 *  build run again. The rail and the Queue show it as they show an agent's, untagged. Its id starts `own:`. */
const ownWriteView = (): AgentRunView | null => {
  if (!commit.isFigma || updateRun || host.agentWrite) return null;
  const view = (k: OpKey, more: Partial<AgentRunView> = {}): AgentRunView => ({ id: `own:${k}`, title: OP_TITLE[k], own: true, progress: null, item: null, clock: soloClock(`own:${k}`), stopsAfter: null, ...more });
  if (host.sheetState === 'pending') return view('specs');
  if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && host.remapState === 'pending') return view('remap', { progress: host.remapProgress, stopsAfter: 'layer', ...(remapShowing() ? { onPage: true as const } : {}) });
  if (host.pruneBusy === 'delete' || host.panelsClean.busy === 'remove' || host.earlierClean.busy === 'remove' || host.styleGuideCleanup === 'pending') return view('prune');
  const sg = host.styleGuideProgress;
  if (host.styleGuideState === 'pending') return view('styleguide', { progress: sg, stopsAfter: 'table', ...(sg && sg.total > 0 && sg.done >= sg.total - 1 ? { last: STRIP_COPY.lastTable } : {}) });
  if (host.componentState !== 'pending') return null;
  const many = run && run.ids.length > 1 ? run : null;
  const on = run && currentOf(run) ? setName(currentOf(run)!) : null;
  return view('components', { progress: many ? { done: many.results.length, total: many.ids.length } : host.componentProgress, item: on, stopsAfter: many ? 'set' : null, ...(many && on && many.results.length >= many.ids.length - 1 ? { last: STRIP_COPY.lastItem(on) } : {}) });
};
/** #5823: how long the write out now has run, by its id: kept here, not in the drawer, so a drawer drawn mid-run says it. */
let soloAt: { readonly id: string; readonly at: number; heard?: number; key?: string } | null = null;
const soloClock = (id: string): string => {
  if (soloAt?.id !== id) soloAt = { id, at: Date.now() };
  return elapsed(Date.now() - soloAt.at);
};
/** #5621: with how long ago it last moved: since its count or the set it is on last changed. One that counts nothing never
 *  says so, since nothing here could tell that it had stopped. */
const movedView = (v: AgentRunView | null): AgentRunView | null => {
  if (!v || !soloAt || !v.progress) return v;
  const key = `${v.progress.done}/${v.progress.total} ${v.item ?? ''}`;
  if (soloAt.key !== key) { soloAt.key = key; soloAt.heard = Date.now(); }
  return { ...v, moved: lastMoved(Date.now() - soloAt.heard!) };
};
/** #5823: the write out now beside Update file's run, an agent's or a person's; with neither, the clock starts over. */
const soloViews = (): { agent: AgentRunView | null; own: AgentRunView | null } => {
  const agent = agentWriteView();
  const own = agent ? null : ownWriteView();
  if (!agent && !own) soloAt = null;
  return { agent: movedView(agent), own: movedView(own) };
};
/** #2956: whether Theme was ticked when Update file last turned a set's updates off or back on: the read that follows
 *  measures against the brand that tick picks, as the checklist's own reads do. */
let updatesOffTheme = false;
const goToStart = (): void => { home = null; setPage('start'); build(); document.querySelector<HTMLElement>('[data-p3="rail-start"]')?.focus(); };
const updateFileLend: UpdateFileLend = {
  read: () => ({
    fileSets: host.fileSets, liveDue: liveShown() ? host.liveDue : null, counting: counting(), moves: dueCovers, catalog: componentCatalog(), run: updateRun, stopped: updateStopped, waits: runWaits || loadAsked, off: writeOff(), noBrand: noBrand(), brandLoads, savedBrand: lastApplied, agentBrand: agentBrand(),
    prune: { busy: host.pruneBusy, preview: host.prunePreview, verdict: host.pruneVerdict },
    retired: host.styleGuideRetired, cleanupFailed: host.styleGuideCleanup !== null && host.styleGuideCleanup !== 'pending' && !host.styleGuideCleanup.ok ? host.styleGuideCleanup.summary : null, cleanupBusy: host.styleGuideCleanup === 'pending' || host.styleGuideState === 'pending' || agentRunning('styleguide'),
    layersGone: host.layersGone, themeEdits: host.themeEdits, handEdits: host.handEdits, updateCheck: host.updateCheck, updateProgress: host.updateProgress, queue: host.addQueue, dropped: updateDropped, panels: host.docSettings?.panels === true,
    rowState: (id) => rowState(stripRun, id), stopLabel: () => { const v = statusLend.read(); return v.kind === 'running' ? v.stop.label : null; }, stopLast: () => { const v = statusLend.read(); return v.kind === 'running' ? v.stop.last : null; }, runNow: runNowOf,
    panelsOff: host.docSettings?.panels === false, panelsClean: host.panelsClean, specsKept: host.docSettings?.specs ?? null, leads: host.specLeads, specsClean: host.specsClean, earlierClean: host.earlierClean, coverKept: host.docSettings?.cover ?? null, coverClean: host.coverClean, updatesOffError: host.updatesOffError,
    // #4480 (Q2 A), #4762: the tables the step will draw (`guidesRunOf`, as `guidesDrawOptions` draws them): the queued and
    // the stale. The row is listed, and ticked, and the badge counts it, while this is above zero.
    guides: host.styleGuideCatalog && !host.styleGuideCatalog.error ? guidesRunOf(host.styleGuideCatalog.catalog, readSaved(host.docSettings?.styleGuide)).size : null,
    guidesRead: host.styleGuideCatalog,
    keptOf: (step) => runKept[step] ?? null,
    usageSheets: usageSheetsOf(host.docsState?.state?.usage),
    guidesOff: guidesNone() ? [...host.styleGuideCatalog?.catalog.removable ?? [], ...(host.styleGuideCatalog?.catalog.edited ?? []).map((t) => ({ ...t, why: t.unrecorded ? 'unchecked' as const : 'edited' as const }))] : [],
    // #4992 S4 (B4): the run that ended, for the drawer's Done receipt: History's reading of it, and each set the build
    // queue added (`lastRun`, this run's queue once its sets step has run).
    ended: activityRun?.done ? { reading: runReading()!, built: (id) => {
      const x = lastRun?.run.results.find((y) => y.id === id)?.result;
      return !x ? null : x === 'failed' ? 'bad' : x === 'issues' ? 'warn' : 'ok';
    } } : null,
    docs: {
      missed: (o) => !!docsLast?.missed.includes(o),
      noted: (o) => (o === 'guides' ? guidesShort : null),
      due: () => docsDue(docsRowsNow()).map((x) => ({ ...x, name: DOCS_ROW_COPY.name[x.output] })),
      why: (o) => {
        const rows = docsRowsNow();
        return (rows ? docsLines(o, rows[o], docsLast).filter((l) => l.tone === 'bad' || l.retry).map((l) => l.text).join(' ') : docsLast?.why[o]) || null;
      },
    },
    ...soloViews(),
  }),
  stopAgent: (id) => { if (id === 'own:styleguide') commit.cancelStyleGuide(); else if (id === 'own:components') stopSets(); else if (id === 'own:remap') commit.stopRemap(); else commit.postAgentStop(id); },
  setUpdatesOff: (def, off, theme) => { if (!commit.isFigma) return; updatesOffTheme = theme; commit.postUpdatesOff(def, off); },
  showLayer: (id) => commit.selectLayers([id]),
  panelsClean,
  unseen: (run, write, open) => {
    onCard(run === null ? null : run.kind === 'bad' ? message('run-failed', [run.docs, run.verdict], open.result) : message('run-look', [run.docs, run.stopped, run.edits], open.result), 'run-failed', 'run-look');
    // A read of a brand that can't be opened has its own card, which says what to do.
    const told = write && !(write.k === 'readback' && restoreFailure) ? write : null;
    onCard(told && message('write-failed', [ROW_TITLE[told.k], told.agent, told.kind === 'bad'], open.history), 'write-failed');
  },
  queueSets,
  // Asked as the Updates drawer opens: a refused brand's card, if it was dismissed, comes back, since that is what it blocks.
  check: (theme) => { recallOffers(); if (restoreFailure) { frame?.cards.recall('file-brand-refused'); frame?.cards.recall('file-brand-unreadable'); } askFileSets(theme); },
  checkSets: (defs, theme) => { setHost({ updateCheck: 'pending', updateProgress: null }); updateChanged(); askCheck(defs, theme); },
  run: (steps, sets, update, holdCover, docs, edits) => {
    if (updateRun || restoreFailure || noBrand()) return;
    updateReviewed = update?.checked ?? [];
    updateRefused = update?.refused ?? [];
    updateDropped = new Map();
    beginRun(startUpdate(steps, sets, update ? { defs: update.defs, previewHash: update.previewHash, handEdits: update.handEdits, ...(update.sets && Object.keys(update.sets).length ? { sets: update.sets } : {}), ...(update.retire?.length ? { retire: update.retire } : {}), ...(update.dropSizes?.length ? { dropSizes: update.dropSizes } : {}) } : null, holdCover, docs, edits));
    startStep();
  },
  onStart: () => page === 'start' && startHasSteps() && startWaits() && (updateRun ? startDrawsAll(updateRun) : startDrewLast),
  stop: () => {
    if (!updateRun) return;
    updateRun = stopUpdate(updateRun);
    if (stepOf(updateRun) === 'sets') stopSets();
    // #3170 Q3170.4 A: inside the in-place update, the host stops at its next set boundary.
    if ((stepOf(updateRun) === 'update' || stepOf(updateRun) === 'cover') && updatePhase === 'apply') commit.postUpdateStop();
    updateChanged();
    invalidate('host:run');
  },
  pruneCheck: () => runPrune(),
  pruneDelete: deletePrune,
  cleanUp: cleanUpGuides,
  countGuides: () => { if (commit.isFigma) commit.requestStyleGuideCatalog(); },
  goToStart,
};

/** #3119: "Show the set in Figma" on a Build set result: the set the last build verdict was about, while the file holds it
 *  as the main thread last said; never for an update check's result (`componentLatest`), which builds nothing. It may run
 *  while nothing else runs, as running again may. */
const activityShowSet: NonNullable<ActivityLend['showSet']> = {
  def: () => (host.componentLatest === 'build' && host.componentSet !== null && host.setInFile.get(host.componentSet) === true ? host.componentSet : null),
  can: () => !(restoreFailure || updateRun || Object.values(activityReading().ops).some((o) => o.state === 'running')),
  show: (def) => { if (commit.isFigma) commit.postShowSet(def); },
};
/** #4365: whether the Specs row's result is a sheet's, which its "Run again" then draws, not Update file's specs. */
const sheetLast = (): boolean => host.sheetState !== null && host.specsState === host.sheetState;
/** #3113 (Q3113.4 A): a bad result's "… again" in the Activity drawer, through the write call the panel already makes for
 *  it: Update file's run for the theme, Set up file, the style guides and the specs, the Components page's run for the sets the last
 *  panel build asked for, and Clean up's dry run for Prune stale. It may start only while
 *  nothing runs, panel or agent, and never after a failed restore (#1989); each call keeps its own guard as well. */
const activityAgain: NonNullable<ActivityLend['again']> = {
  can: (k) => {
    if (restoreFailure || updateRun || Object.values(activityReading().ops).some((o) => o.state === 'running')) return false;
    if (k === 'components') return !!lastRun;
    return ((k === 'apply' || k === 'filesetup' || k === 'styleguide') && !noBrand()) || k === 'prune' || (k === 'specs' && (sheetLast() || !!host.fileSets?.specs?.length)) || k === 'update';
  },
  run: (k) => {
    if (!activityAgain.can(k)) return;
    // #3326 PR 2 (Q3390.2 A): "Update again" runs the whole Update file again, through its one door: the checklist, which
    // reads the file afresh and checks what is due before it writes. Rerunning the last run's steps as they were would
    // echo a check the run itself made stale (its own writes move the hashes the update step compares).
    // #4992 S4: through the drawer's own opening, which shows its Queue: a click on the Updates button would close the
    // drawer that History, where this button sits, is drawn in.
    if (k === 'update') openUpdateFile();
    else if (k === 'apply') updateFileLend.run(['theme'], [], null);
    else if (k === 'filesetup') updateFileLend.run(['setup'], [], null);
    else if (k === 'styleguide') updateFileLend.run(['guides'], [], null);
    else if (k === 'components' && lastRun) runSets(lastRun.run.kind, lastRun.run.ids);
    else if (k === 'prune') runPrune();
    else if (k === 'specs') { if (sheetLast() && sheetOf) documentationLend.sheet.draw(sheetOf, sheetAsked!); else updateFileLend.run(['specs'], [], null); }
  },
};

// ---- the homes (#2879) ---------------------------------------------------------------------------------
// The plugin, in a file with no brand: the library home when the file uses a Prism3 library (the host's
// `restore-input-library`), and "Reading this file" while the host decides. The minimal "No brand in this file" home went
// with the start dialog's X, its only way in (#5562). Each shows only while no brand has been chosen, so any load ends it with nothing to undo here.
/** The home the session holds, or null. */
let home: HomeView | null = null;
/** The home the frame shows now, or null for the studio. Reading shows until a choice or an answer; a home shows while
 *  the start moment holds (`firstRun`). */
const homeShown = (): HomeView | null => {
  if (!home) return null;
  if (home.kind === 'reading') return provenance === bootProvenance ? home : null;
  return firstRun() ? home : null;
};
/** The bar's name for the home it shows: the library's with its badge, or nothing while reading. */
const homeBar = (v: HomeView | null): BarView['home'] => {
  if (!v) return null;
  if (v.kind === 'library') return { name: libraryTitle(v.library), badge: HOME_COPY.libraryBadge };
  return { name: '', badge: null };
};
let shownHomeKey = 'null';

// ---- the first run (#5345 1b) --------------------------------------------------------------------------
// The start dialog is gone: an empty file opens on the Start area, with the other rail areas held until a brand loads
// (`shell/frame.ts`). This keeps the home the frame shows in step with the session (#2879).
/** The page an empty file would have opened on, kept while Start holds the first run. */
let pageBeforeStart: PageKey | null = null;
const syncStart = (): void => {
  const shown = homeShown();
  const key = JSON.stringify(shown);
  if (key !== shownHomeKey) { shownHomeKey = key; frame?.setHome(shown); barChanged(); }
};

export const build = (): void => {
  // The studio always renders, and the start window opens over it (UI redesign S12, owner decision G10 A): on the
  // first run (no origin yet) and after "+ New brand". Until S12 the start was a root view of its own, outside the
  // frame and pinned light.
  // The rail is gone (UI redesign S1.2, D1): the tab row in the frame navigates. The old rail's last trace, the plugin's
  // Pages menu, went with the old Style guide page in H12 (#2289, owner PG1 A).
  // An empty file lands on Start (Q5345.3 A); a home, which shows in its place, keeps the page it had.
  if (firstRun() && !homeShown() && page !== 'start') { pageBeforeStart = page; setPage('start'); }
  mountView('app');
  syncStart();
};

// ---- stylesheet install ----------------------------------------------------
// The CSS itself lives in `styles.css` (#769), pulled in as TEXT by `entry.ts`, which checks it arrived
// as text and passes it here. See `entry.ts` for that guard and `styles.css`'s header for the loader
// requirement and for the gate that reads it by path.

/** Properties a UTILITY may declare (#544's invariant, unchanged): type treatment and ink, nothing
 *  that could size, position or space the element it is worn by. */
const NON_BOX_PROP = /^(font(-[a-z-]+)?|color|letter-spacing)$/;

/**
 * The stylesheet half of the class-name law (#770) — see the `scoped styles` section near the top of
 * this file for the whole argument. Two checks, both about the SHARED vocabulary, because that is the
 * only part of the namespace an element can wear without naming it:
 *
 *   1. No STATE or UTILITY may key a top-level rule on its own. A shared token that carries a
 *      declaration is precisely `.slider{margin-top:16px}` — a rule that reaches every element wearing
 *      the token, from any surface. Barred, a shared token can only appear in a COMPOUND (`.pfield.slider`),
 *      which cannot fire without its anchor and so cannot cross a surface. The one exception is a
 *      UTILITY's own single declaration, which is the whole reason it exists — held to (2).
 *   2. A UTILITY's declaration is layout-free, re-derived from the shipped text rather than trusted
 *      from the comment beside `UTILITIES`. A listed utility with no rule at all fails too, rather
 *      than passing by default (the #502 lesson: prove you looked).
 *
 * This is not a lint step. It is the only path by which `styles.css` becomes CSS, so there is no
 * build of this app in which it did not run — the property that made it worth retiring a gate for.
 * It reads the SHIPPED stylesheet string, not the source file, so the thing checked is the thing that
 * renders.
 */
export const installStyles = (css: string): void => {
  const decls = css.replace(/\/\*[\s\S]*?\*\//g, '');
  // Top-level rules only: anchored at line start, a run of whole `.class` selectors separated by
  // top-level commas and immediately followed by `{`. A compound (`.pfield.slider`) or a descendant
  // (`.sg-pills .tpill`) breaks the match entirely rather than matching a prefix — which is the
  // point, since those are the shapes that are safe by construction.
  const owns = new Map<string, string>();
  for (const m of decls.matchAll(/^((?:\.[a-z][a-z0-9-]*\s*,\s*)*\.[a-z][a-z0-9-]*)\s*\{([^}]*)\}/gm)) {
    for (const sel of m[1].split(',')) owns.set(sel.trim().slice(1), m[2]);
  }
  if (owns.size === 0) {
    throw new Error('apps/studio: the stylesheet declares no top-level class rules — it moved or changed shape (#770).');
  }
  const shared = [...owns.keys()].filter((c) => FREE.has(c) && !(UTILITIES as readonly string[]).includes(c));
  if (shared.length) {
    throw new Error(
      `apps/studio: ${shared.map((c) => `'.${c}'`).join(', ')} key a top-level rule while listed as a shared ` +
        'state. A shared token that carries a declaration reaches every element wearing it, from any ' +
        'surface — that is the #464 defect. Give the rule a scope, or drop the name from STATES (#770).',
    );
  }
  for (const u of UTILITIES) {
    const body = owns.get(u);
    if (body === undefined) {
      throw new Error(`apps/studio: UTILITIES lists '.${u}', which has no top-level rule to verify (#770).`);
    }
    const boxy = body.split(';').map((d) => d.split(':')[0].trim()).filter(Boolean).filter((p) => !NON_BOX_PROP.test(p));
    if (boxy.length) {
      throw new Error(
        `apps/studio: UTILITIES class '.${u}' declares ${boxy.join(', ')}. A utility is worn by any scope, so ` +
          'it must carry no layout its host could fight. Remove the property, or make it a scope of its own (#770).',
      );
    }
  }
  const styleEl = document.createElement('style');
  styleEl.textContent = css;
  document.head.append(styleEl);
};

/** Distance from the pointer to the window's edge while the grip is held. The grip sits flush in
 *  the corner, so the dragged size is the pointer position plus this — the same small offset
 *  Figma's own resize sample uses. */
const GRIP_INSET = 5;
/** How far a held pointer moves before it is a drag and not a press. */
const GRIP_SLOP = 4;
/** What one arrow key press adds or takes away. */
const GRIP_KEY_STEP = 40;
/** #6333 (Q-AX2 A, owner decision 2026-12-24): what a press on the grip steps through. DRAFT sizes: the narrow layout,
 *  the widest window that shows one pane, and the size the plugin opens at (`DEFAULT_SIZE`, `apps/plugin/src/main.ts`). */
const WINDOW_SIZES = [
  { name: 'Small', width: 380, height: 640 },
  { name: 'Medium', width: 820, height: 720 },
  { name: 'Large', width: 1280, height: 900 },
] as const;

/** Mount the plugin window's resize grip (#144). Attached to `body`, not `#app`, because `#app` is
 *  re-rendered wholesale on every state change and the grip must outlive that. Pointer capture is
 *  what makes the drag survive the pointer leaving the 16px target — without it the gesture dies
 *  the moment you move faster than the window resizes. `entry.ts` calls it behind the `PRISM3_HOST`
 *  define rather than `commit.isFigma`, so the branch is statically false on web and esbuild really
 *  does drop this function (a runtime check would keep it). Its rule rides along in the chrome's stylesheet.
 *  #4859 (the owner's decision on the issue): its mark is a chrome glyph in the chrome's glyph ink, where a legacy
 *  two-border corner read as a cropped icon; since #4879 (the owner's Q2) the conventional two diagonal lines (`gripGlyph`). */
export const mountResizeGrip = (): void => {
  const grip = el('button', 'p3-resize-grip');
  grip.setAttribute('type', 'button');
  grip.dataset.p3 = 'resize-grip';
  grip.setAttribute('aria-label', 'Resize the plugin window');
  grip.title = 'Drag, press or use the arrow keys to resize the plugin window';
  grip.append(gripGlyph());
  // The new size, said once the window has it: nothing else tells someone who can't see it move.
  const said = el('div', 'p3-sr p3-live');
  said.dataset.p3 = 'resize-said';
  said.setAttribute('role', 'status');
  let timer = 0;
  const say = (name = ''): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => { said.textContent = `${name && `${name}, `}${innerWidth} by ${innerHeight}`; }, 300);
  };
  let from: [number, number] | null = null;   // where a held pointer went down
  let dragged = false;
  let step: number | null = null;   // the last size pressed for, until a drag or a key picks another
  const sizeFrom = (e: PointerEvent): [number, number] => [e.clientX + GRIP_INSET, e.clientY + GRIP_INSET];
  grip.addEventListener('pointerdown', (e) => {
    from = [e.clientX, e.clientY];
    dragged = false;
    grip.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  grip.addEventListener('pointermove', (e) => {
    if (!from) return;
    if (!dragged && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < GRIP_SLOP) return;
    dragged = true;
    step = null;
    const [w, h] = sizeFrom(e);
    commit.requestResize(w, h, false);
  });
  // Pointer-up AND pointer-cancel both end the drag: cancel fires if the browser takes the
  // gesture back, and without it `from` would stay set and the next hover would resize.
  const end = (e: PointerEvent): void => {
    if (!from) return;
    from = null;
    if (grip.hasPointerCapture(e.pointerId)) grip.releasePointerCapture(e.pointerId);
    if (!dragged) return;   // a press, which `click` answers
    const [w, h] = sizeFrom(e);
    commit.requestResize(w, h, true);   // commit → the host persists this size
  };
  grip.addEventListener('pointerup', end);
  grip.addEventListener('pointercancel', end);
  // #6333 (Q-AX2 A): a press steps to the next size up, then round to small. The step is remembered, not read back from the
  // window, because Figma stops the window at the screen: on a small one, large would otherwise be asked for forever.
  grip.addEventListener('click', (e) => {
    if (dragged && e.detail > 0) return;   // the click that ends a drag; Enter and Space carry no detail
    const wider = WINDOW_SIZES.findIndex((x) => x.width > innerWidth);
    step = step === null ? Math.max(0, wider) : (step + 1) % WINDOW_SIZES.length;
    const { name, width, height } = WINDOW_SIZES[step];
    commit.requestResize(width, height, true);
    say(name);
  });
  // The arrow keys move the corner, as a drag does. A held key resizes as it repeats and is kept once, as it lifts.
  let keyed: [number, number] | null = null;
  const keep = (): void => {
    if (!keyed) return;
    commit.requestResize(...keyed, true);
    keyed = null;
    say();
  };
  grip.addEventListener('keydown', (e) => {
    if (e.repeat && e.key === 'Enter') { e.preventDefault(); return; }   // #6490: a held Enter is one press
    const by = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
    if (!by || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    step = null;
    keyed = [innerWidth + by[0] * GRIP_KEY_STEP, innerHeight + by[1] * GRIP_KEY_STEP];
    commit.requestResize(...keyed, false);
  });
  grip.addEventListener('keyup', (e) => { if (e.key.startsWith('Arrow')) keep(); });
  grip.addEventListener('blur', keep);
  document.body.append(said);
  document.body.append(grip);
};
