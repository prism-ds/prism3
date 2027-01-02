/**
 * Prism3 Figma plugin — MAIN-THREAD controller (sandbox side), docs/22.
 *
 * The thin, plugin-only context: it has the Figma document API (`figma.*`) but NO DOM. Since #110
 * the iframe runs the SHARED `apps/studio/src` UI (one UI, no fork); this controller is the write/read
 * adapter below it:
 *   • `apply-theme` (carries the live `BrandInput` from the UI's knobs) → build the colour write
 *     plan + run #108's `applyWritePlan` against `figma.variables`, then report `apply-result` (a
 *     short headline for the UI's status pill + the full per-axis summary behind it).
 *   • `build-components` (carries a def `id`; the defs themselves are compiled in) → project that def
 *     into the full variant set and run #487's `applyComponentPlan` against the canvas, then report
 *     `component-result`. Absent `id` means Button, which is #483's original contract. Its own action
 *     rather than part of `apply-theme` (#483/#652): a theme apply is cheap and run after every knob
 *     change, where this writes hundreds of nodes.
 *   • on `ui-ready` → run #109's read-back + verify and post `seed-info` (informational: does an
 *     existing Prism3 theme in this file pass the contract).
 *
 * Compiled under `tsconfig.main.json` (plugin-typings, `lib` WITHOUT `dom`), so any accidental
 * `document`/`window` reference is a COMPILE error — the two-context split is enforced by types.
 */
import { movedSetsOf, type MarkNode } from './set-moved';
import { applyHeadline, APPLY_FAILED_HEADLINE, failureDetail, conflictHeadline, componentHeadline, staleNote, missesLine, buildMeanwhileLines, refsItems, partialWriteHeadline, partialWriteItem, fromClauses, motionReplacedItem, weightFallbackNote, retiredWeightsItem, darkTypeNote, typeLeftBehindNotes } from './apply-summary';
import { missNoteOf } from './miss-note';
import { ENGINE_VERSION, currentDefId, currentRtlComponents, formerDefIds, serializeBrandInput, resolveAllModes, brandTheme, UnrecognizedPersistedInputError, fileBrandSlug, modesAsBrands, type BrandInput } from '@prism3/engine';
import { appendBuildNote, buildNote, parseBuildId } from '../../studio/src/build-identity';
import { isIssueUrl } from '../../studio/src/state/report';
// #4994 PR A: Update file's own scope rules (`update-scope.ts`, re-exported by the panel's `state/update-file.ts`), for `update-file`.
import { blockedDueOf, checkScopeOf, defaultTicks, queueListOf, recheckFirst, updateDefsOf } from '../../studio/src/state/update-scope';
// #4994 PR B: Docs › Style guides' own record rules, for the agent's `style-guide-select`.
import { guidesChoiceOf, guidesDrawOptions, guidesRunOf, readSaved, recordAfter, savedOf, selectionOf, addKindOf, withAdded, withChoice, type GuidesChoice, type SavedStyleGuide } from '../../studio/src/state/style-guides';
import { planStyleGuide } from './style-guide';
import { onUiMessage, postToUi } from './bridge-main';
import { assertNever } from './messages';
import { restorePlacement, stripPlacement } from './window-place';
import type { Point, WindowAt } from './window-place';
import type { MainToUi, UiToMain, StyleGuideOptions, RunProgressKind, PruneGroups, PruneHold, DocsState } from './messages';
import { createRunGuard, guardFor, writes, busyMessage } from './run-guard';
import { createUndoStep } from './undo-step';
import { announces, agentDoneNotice, threwVerdict } from './agent-run-notice';
import { tellFigma, tellFigmaDev, type NoticeId } from './notices';
import type { WriteCmd } from './run-guard';
import { strandedCollections, ownedModeIds } from './write-figma';
import { classifyFile, libraryFileOf, outcomeOf, probeFile, type FileKindApi } from './file-kind';
import { computePrunePlan, keepUsedByKeptModes, supersededBrandModesItem, oldModeNamesOf, unmovedModesOf, leftoverCoreModesItem, modesInUseOf, keptBrandModesNote, keptNote, keptStyleLines, type ModePinNode, holdPrunePlan, holdWith, pruneWhy, pagesWhy, orphanStyles, unlessRenamedPlanned, styleOrphanNote, prunePlanCount, applyPrunePlan, prunePreviewSummary, pruneAppliedSummary, emptyPruneResult, prunePreviewHashOf, pruneConfirmRefusal, PRUNE_COPY, collectionValueKinds } from './prune-figma';
import { isMarkedOwned } from './provenance';
import type { FileStyle, PruneInput, PruneApi, PrunePlan, FileStyles, StyleKind } from './prune-figma';
import { darkHasOwnType, typeLeftBehind, isRefusal, rootOf, SCRIPT_COLLECTION } from '@prism3/engine/figma';
import { conflictSummary, modeLimitLine, variableLimitLine } from './preflight';
import { brandLayerItem, brandLayerChangeNotes } from './write-brand';
import { availableStylesByFamily, brandFontGapLines } from './preload-fonts';
import { brandSizeLine } from './brand-size';
import { fontsNow, listedFace, readLeftOut } from './theme-left-out';
import { conflictKey, choiceNote, isChoices, type CollisionChoices } from './collision-choice';
import { modeNamesIn, APPLY_STAGES, fileAgrees, runApplyTheme, themePlans, type ApplyStage, type ThemePace, type ThemePlans, type ThemeWrite } from './apply-theme';
import { emissionOf, fnv as fnvOf, themeDue } from './theme-emission';
import { newerFileMessage } from './build-stamp';
import { detailOf, readRecord as readValueRecord, recordOf, type ThemeDetail, type ThemeRecord } from './theme-record';
import { fieldStyleNote, searchFieldStyleNote } from './field-style-note';
import { tagStyleNote } from './tag-style-note';
import { gridSkippedNote } from './write-grid-styles';
import { animationStylesLeftNotes, animationStylesNote } from './write-animation-styles';
import { styleRenamedNote } from './rename-styles';
import { applyComponentPlan, partialWriteOf, type ComponentApplyResult } from './write-components';
import type { ComponentProgress, CompPageTarget, CompNode, ComponentsApi } from './write-components';
import { rereadAfter } from './run-read';
import { onVersion, saveVersion } from './version-title';
import { saveBeforeRunBuild, type RunPress } from './run-version';
import { guidesKept } from './guides-kept';
import { createBrandWatch } from './brand-watch';
import { applyUpdate, applyVerdict, fallbackLine, updateLog, splitFontFallbacks, ledgerAfter, unsavedSetsOf, withRecordRefused, previewHashOf, staleRefusal, type ApplyHost, type ApplyProgress, type ApplyResult, type UpdateChoices } from './update-apply';
import { scaffoldSkeleton, resolveComponentPage, fileComponentsPageFor, fileComponentsPageOf, removeFirstPageOnBuild } from './file-setup';
import { emptiedLine, emptyFormerPages, formerPageOpenText, formerPagesPruneText, pageMovesDue, pageMovesLine, relocateSets, removeEmptyFormerPages, type RelocateOutcome } from './page-moves';
import { ensureFileComponents } from './file-components';
import { ensureDocsParts } from './docs-parts';
import type { DocsPartsApi, DocsPartsPage, DocsPartsResult } from './docs-parts';
import { runStyleGuide, removeRetiredTables, tablesDrawn, untouchedTables, offTables, styleGuideSummary, readCatalog, catalogPace, behindSections, cardSetsIn, catalogFor, isSetUp, editedTables, SKIP_REASON } from './style-guide';
import type { SgContract } from './style-guide';
import { TAXONOMY } from './file-taxonomy';
import { blockHeadersLines, pageHeaderItems, placeBlockHeaders } from './page-header';
import { headerOver, seatLoose, stoodOver, type Stood } from './rtl-block';
import { pageHolding, turnedIn, turns, type Turning } from './turned-set';
import { catalogFor as setsFor, type Catalog } from './catalog';
import type { PageHeaderOutcome, HeaderPage } from './page-header';
import { isRtlName, prism3Built, withPanel, bareFurniture, hasFurniture, clearDrawn, clearFurniture, drawFurniture, seatNewSet, furnishUpdate, furnitureLayout, furnitureItems, docBlockLine, withFurnitureItems, withTemplateWarning, readTag, staleFurniture, pruneFurniture, furniturePruneText, parentIdOf, FURNITURE_NS, FURNITURE_KEY } from './canvas-furniture';
import type { FurnitureApi, FurnitureOutcome, FurnitureParent, FurnitureTag, XNode } from './canvas-furniture';
import { cause, runCause, CAUSE_WHAT } from './causes';
import { ensureFurnitureTemplates } from './furniture-templates';
import { setupIncompleteOf, type IncompleteApi } from './setup-incomplete';
import { coverDue, coverIsWork, coverLine, drawCover, editedCover, holdsCover, removableCover, type CoverApi, type CoverOutcome, type CoverRoot } from './cover-frame';
import { readFacts, targetOf, type FactsHost } from './component-facts';
import { coordinate } from './component-facts-model';
import { varsById } from './drawn';
import { noteAccepted, type Judged } from './recorded-edits';
import { definitionOf, readRecords } from './component-records';
import { ASIDE, whyAside } from './shown-words';
import { SHEET_KEY, SHEET_NS, SheetStopped, drawSheet, looseSheets, readLooseSheet, sheetRead, sheetsOf, writtenOn, type SheetApi, type SheetPlace, type SheetResult } from './component-sheet';
import { clearOrphanSpecPanels, homeOf, ownSpec, specFamily, specKey, specLead, specPanelBehind, specPanelRead, specPanelUnedited, specRecorded, specTargets, untabSpecs, type KeptSpec } from './spec-panel';
import { COVER_HELD, COVER_OFF, readDocSettings, readStoredCover, readStoredPanels, saveDocSettings, writeDocSettings } from './doc-settings'; import { NONE_KEPT, keeps, outputChoiceOf, usageOf, withDrawn, withPicked, type OutputChoice } from './output-choice'; import { SPEC_PANEL_KEY, SPEC_PANEL_NS, readSpecTag } from './spec-tag'; import { readRecord, writeRecord } from './file-record';
import { coverRow, docsFailures, guidesRow, reasonIn, specsRow as specsDocsRow, usageRow, usageWaits, type SpecState } from './docs-state';
import { USAGE_EDITS, editedPanels, livePanels, livePanelsOf, panelLeadsOf, paneledOf, panelsCleanCount, removeUneditedPanels, unpaneledOf, type CensusRoot, type PanelKind } from './panel-census';
import { LATE_MS, clearOrphanPanels, drawDocPanel, followTurned, leftLine, linkLate, usagePlanOf } from './usage-draw';
import { isEarlierDocs, settleSheets } from './sheet-place';
import { dropEarlier } from './earlier-docs';
import { DOC_PANEL_KEY, DOC_PANEL_NS, backLine, ownPanel, lastChangedKey, leadsPanel, hasPanel, notDrawn, PANEL_FORMAT, panelFamily, readPanelTag, type PanelApi, type PanelOutcome, type PNode, type SheetBack } from './doc-panel';
import type { TemplatesApi } from './furniture-templates';
import { type AnatomyPlan, componentDescription, standaloneComponentDescription, RTL_CHOICES, button, componentDefs, type ComponentDef } from '@prism3/engine/components';
import { chunkLine, summaryLines, measureSettle, verdictBeforeSettle } from './build-telemetry';
import { readFigmaVariables } from './read-figma';
import { listFamilyStyleNames } from './list-fonts';
import { brandMark, markOf, pendingModeRenames, restoreInput, storedInput, holdsInput, canon, savedInputReply } from './persist-figma';
import { contractAsHeld, handModesNote, modeKeysOf, modeNamesOf, modesAsideNote, presumedModesNote, recordAsRenamed, withOldNames } from './rename-modes';
import { readUpdatesOff, writeUpdatesOff, type UpdatesOff } from './updates-off';
import { pageOf, setNodeOf, showSetNode } from './show-set';
import { beforeStamps, themeData } from './older-file';
import { asWritten, lostModesNote, renamedModesNote } from './written-modes';
import { detailLines, keptDetailsNote, unsureDetailsNote } from './variable-details';
import { editsBeside, editsIn, lookAtTheme, movedHere, stylesBy, unseenIn, writtenBy, type EditedHere, type Moved, type ThemeLook } from './theme-edits';
import { handValues, keptValueLines, keptValuesNote, loopedNote, type HandValues } from './hand-values';
import { brokenPairs, brokenPairsLine } from './kept-contrast';
import { type Apart, heldAgrees, onItsWay, readValues, valuesMoved, wordFor, type FileValues, type WriteNotes } from './file-moved';
import { facade } from './host-facade';
import { fontLoader } from './host-lookups';
import { planOverride, overrideVerdict, overrideData, wholeRunRefusal, confirmMoved, type OverrideChange, type OverrideRefusal } from './set-override';
import { declaredModesOf, failedChecks, seedSummary, verifySeed } from './seed-modes';
import { PACE_MS, pacer, handBack } from './pace';
import { whileWriting } from './write-pace';
import { searchComponents } from './component-search';
import { BRAND_COPY, brandFault, materializerFor, sizePlanFor } from './brand-def';
import { leftoverSlots, propertyKeys, readMade, recordMade, slotsLeft } from './made-properties';
import { dueOf, entryFor, formerEntry, needsPrint, outdated, printOf, printSteps, quietOf, readLedger, recordSets, type DueReason, type Ledger, type LedgerEntry, type PlanPrint } from './as-built-ledger';
import { liveKeyOf, manifestSetOf, mergeManifest, readManifest, writeManifest, type KeyedNode, type ManifestEntry } from './component-manifest';
import { clearQueued, readQueue, setQueued, staleOf, visibleOf, type QueueRoot } from './add-queue';
import { presentNames, prebuildDependencies, alsoBuiltItem, DependencyBuildError, labelAfterBuilds, setNameOf, sourceIdOf } from './build-deps';
import type { DepHost } from './build-deps';
import { createAgentLink, headlineOf } from './agent-link';
import { createAgentStop, STOPPABLE } from './agent-stop';
import { createActivityLog, VERDICT_KINDS, type ActivityProblem } from './activity-log';
import { REMAP_PREFIX, createKeptEdits, type KeptEdits } from './kept-edits';
import { changeWatch, type ChangePage } from './scan-changed';
import { HISTORY_KEY, keepRun, readHistory, runnerName, type KeptRun } from './history-record';
import { runNotice } from './run-notice';
import type { AddKind } from './add-notice';
import { createDispatcher, componentCensus } from './agent-dispatch';
import type { ReadHost, ContextFacts } from './agent-reads';
import type { WriteHost } from './agent-write-guard';
import { LAYER_EDITS_COPY, layerEditsVerdict, type NodeWriteResult } from './agent-writes';
import type { AgentArgs, NodeWriteCmd } from './agent-protocol';
import type { ActionSink, AgentActions } from './agent-dispatch';
import { AGENT_COMMANDS, failedResult } from './agent-protocol';
import { dropFor as dropViewsFor, dropViews, keepView, keptView, notePrint, variablesPrint, viewEpoch, watchViews } from './member-views';
import { breakingOf, type CheckProgress } from './update-plan';
import { WHY, type Reason } from './update-reasons';
import { isRetired, noteLists, retireNames } from './icon-retire';
import { bySize, freeSizes, sizeOf, sizesLeftOut, sizesOfferOf, type SizeOff } from './size-removal';
import { hostPorts, locateSets, markedIn, removable, previewUpdate, OVER, type HostSetView, sentOf, captureBaselines, previewVerdict, captureVerdictText, adoptMembers as adoptAll, adoptVerdictText, handEditsOf, unnotedEdits, checkedSetOf, recordLateLinks, hasScriptMode, notPrism3s, WAITS_FOR_THEME } from './update-plan';
import type { UpdateHost, UpdateTarget } from './update-plan';
import { scanForPanel } from './panel-scan';
import { scanLayers } from './layer-scan';
import { applyRemap, remapVerdict, type RemapHost } from './remap-apply';
import { SAVED_KEY, keepMatches, readMatches } from './remap-saved';
import { scopeWatch, selectionWatch } from './scan-scope';
import { SHEET_SEEN, editedSince, factsMark, readPick } from './sheet-pick'; import type { SheetAsk, SheetPick } from './component-sheet-model';
import { ownBindings } from './own-bindings';
import { matchTargets, type TargetsHost } from './match-targets';
import type { ScopeChoice } from './file-facts-figma';

/** This bundle's build label, read once: esbuild writes `PRISM3_BUILD`'s text wherever the name is. The verdicts and the
 *  boot log read the define itself, which `test-build-identity.ts` holds them to. */
const BUILD_LABEL: string = PRISM3_BUILD;

// Show the UI iframe. `__html__` is the bundled shared-UI HTML Figma injects from `manifest.ui`
// (the inlined `apps/studio/src` app; declared for the sandbox global in `figma-env.d.ts`). The shared
// `apps/studio/src` UI is laid out desktop-first: `#app` caps content at 1200px with 40px gutters, so the
// full layout wants 1280px. Figma is desktop-only, so we size the window to the web canvas rather
// than a "standard" narrow plugin — the same UI renders identically to the standalone web app.
const UI_SIZE_KEY = 'prism3:ui-size';
/** The chrome theme the person chose in the Theme menu: Match Figma, Light or Dark (the owner's top-bar decision,
 *  2026-10-05). Kept in `clientStorage`, which is per person and per machine, like the window size above. */
const THEME_PREF_KEY = 'prism3:theme';
const isThemePref = (v: unknown): v is 'figma' | 'light' | 'dark' => v === 'figma' || v === 'light' || v === 'dark';
/** Send the kept choice, if there is one; nothing kept (or storage unavailable) leaves the UI on Match Figma. */
const sendThemePref = async (): Promise<void> => {
  try {
    const v: unknown = await figma.clientStorage.getAsync(THEME_PREF_KEY);
    if (isThemePref(v)) postToUi({ type: 'theme-pref', pref: v });
  } catch {
    /* storage unavailable: Match Figma */
  }
};
/** #5484: the previews this person left on their full list, kept as the theme is. A page name is a short word, and there are
 *  five, so anything longer or more is refused rather than kept. */
const LISTS_KEY = 'prism3:preview-lists';
const isLists = (v: unknown): v is string[] => Array.isArray(v) && v.length <= 16 && v.every((x) => typeof x === 'string' && x.length <= 32);
const sendPreviewLists = async (): Promise<void> => {
  try {
    const v: unknown = await figma.clientStorage.getAsync(LISTS_KEY);
    if (isLists(v)) postToUi({ type: 'preview-lists', pages: v });
  } catch {
    /* storage unavailable: every preview opens on its sample */
  }
};
/** The desktop bridge's pairing token (#3204, the owner's Q3204.1 A): per person and per machine in `clientStorage`, the
 *  only place it is kept. Never written to the file, its plugin data or shared plugin data, which travel with the file. */
const BRIDGE_TOKEN_KEY = 'prism3:bridge-token';
/* Whether this build carries the desktop bridge (#3218): `PRISM3_NETWORK`, false only in "Prism3 Studio Offline"
   (`build.mjs --release --offline`), whose UI has no relay. Each use of the token below is guarded by
   `(typeof PRISM3_NETWORK !== 'boolean' || PRISM3_NETWORK)`, written out at the site: under the offline define it folds to
   `false` and esbuild drops the branch, then the key and `sendBridgeToken` as unused (a guard read from a `const` is NOT
   dropped: esbuild folds the `typeof` but does not inline the const). `lint-release-bundle.ts` checks `release-offline/main.js`
   holds no `prism3:bridge-token`. A tsx harness that imports this file without setting `globalThis.PRISM3_NETWORK` gets the
   network build's answer. */
/** Send the kept token, or null: the relay waits for this answer before it connects, so it never asks for a code it has. */
const sendBridgeToken = async (): Promise<void> => {
  let token: string | null = null;
  try {
    const v: unknown = await figma.clientStorage.getAsync(BRIDGE_TOKEN_KEY);
    if (typeof v === 'string' && v) token = v;
  } catch {
    /* storage unavailable: no token, so the panel asks for a code */
  }
  postToUi({ type: 'agent-bridge-token', token });
};
/** #4994 (owner decision, 2026-12-06; pre-release): a DEVELOPMENT build (`dist/`) remembers the Agent link's switch
 *  across launches, per person and per machine like the Theme choice. Written only by the owner's switch (`agent-link`),
 *  never by closing the plugin, which turns the link off without forgetting the choice. Read on `ui-ready`, and a stored
 *  `true` switches the link on as the switch would (inbox entries already waiting are answered `stale`, `agent-link.ts`).
 *  Every use sits behind `(typeof PRISM3_DEV === 'boolean' && PRISM3_DEV)`, written out at the site as the bridge token's
 *  guards are: the define folds it to `false` in a release build (`release/`, `release-offline/`), which carries none of
 *  it and keeps the link off at every launch (`lint-release-bundle.ts` holds `[dev-agent-link-kept]`), and a harness that
 *  imports this file without setting `globalThis.PRISM3_DEV` gets the release build's answer, not a ReferenceError. */
const AGENT_LINK_KEY = 'prism3:agent-link-on';
/** Whether the owner's switch was used since this session's `ui-ready` read began: a switch made while the read was
 *  still waiting wins over the stored choice. Dev builds only, like the key. */
let agentLinkSwitched = false;
/** Where the bar's Docs opens (#2637, owner decision Q384 A): the docs landing page on the studio's web address, which
 *  serves the repo's `docs/public/` at `/docs` (`apps/studio/docs-route.mjs`). Opened in the browser by
 *  `figma.openExternal`, which needs no network permission, so the release build opens it too. */
const DOCS_URL = 'https://prism3-ds.vercel.app/docs/';
/** Figma's page on the apps that connect to it (#6310, Q-AG6 A), as the approved drawing cites it. */
const FIGMA_AGENT_APPS_URL = 'https://help.figma.com/hc/en-us/articles/39252411778583-Figma-MCP-server-FAQs';
/** #5176 (owner decision A, 2026-12-14): who runs in this session, as History names a kept run. `figma.currentUser`
 *  needs the `currentuser` permission, and throws without it; `runnerName` reads that as nobody, "Someone". */
const runner = (): string => runnerName(() => figma.currentUser);
/** #5176: the file's kept History, and the name this session's runs are kept under, for History at start. A record that
 *  cannot be read reads as none (`readHistory`), so History starts fresh. */
const keptHistory = (): KeptRun[] => {
  try { return readHistory(readRecord(figma.root, HISTORY_KEY)); } catch { return []; /* unreadable: start fresh */ }
};
const sendHistory = (): void => { postToUi({ type: 'history-kept', runs: keptHistory(), you: runner() }); };
/** #5176: keep `run` at the head of the file's History, the oldest past 20 dropped. A file this person cannot write
 *  (view only) keeps nothing, and the panel's History still shows the run for this session. */
const keepHistory = (run: unknown): void => {
  // #7256: written now, or held for the next write, as `undo-step.ts` says.
  undo.row(() => {
    try {
      const next = keepRun(readRecord(figma.root, HISTORY_KEY), run, runner(), ENGINE_VERSION);
      if (next === null) return false;
      writeRecord(figma.root, HISTORY_KEY, next);
      return true;
    } catch { return false; /* not written: History keeps it for this session only */ }
  });
};
const DEFAULT_SIZE = { width: 1280, height: 900 };
// Floor only. The shared UI's narrow tier (#144) is designed down to 480, and below ~380 the chrome
// bar stops being usable at all; Figma clamps the ceiling to the screen, so no maximum is needed.
const MIN_SIZE = { width: 380, height: 420 };
const clampSize = (w: number, h: number): { width: number; height: number } => ({
  width: Math.max(MIN_SIZE.width, Math.round(w)),
  height: Math.max(MIN_SIZE.height, Math.round(h)),
});
/** The window's size as this thread last set it. Figma has no getter, and the strip's Restore needs the size to go
 *  back to. The strip itself is never this size, so it is never kept under `UI_SIZE_KEY` either. */
let uiSize: { width: number; height: number } = { ...DEFAULT_SIZE };

/**
 * THE STRIP (#2949; the owner's Q1 A, Q2 A, Q3 A and Q600 A, 2026-10-23). Minimize, on the top bar, shrinks the window
 * to a one-row strip with Restore; while the agent link is on, the strip also shows the link's status and Turn off
 * (`agent-link-ui.ts` draws it). Minimize does not depend on the link (the owner's direction on #2909, 2026-10-24): it
 * minimizes whether the link is on or off. Here, the window and nothing else:
 *   · the strip's size is its own, under the 380×420 floor (`MIN_SIZE` is ours, not Figma's: `resize` takes 70×0 up),
 *     and is never kept as the window size;
 *   · `beforeStrip` holds the size from before minimizing, and Restore returns to it. The UI stays mounted the whole
 *     time, hidden under the strip, so the page and its state come back as they were;
 *   · it never touches the link or its poll: the poll runs on this thread's own timer (`agent-link.ts`), which the
 *     window's size does not reach. `test-agent-link.ts` (`strip`) holds that;
 *   · turning the link off while minimized (the strip's Turn off) still restores the full window.
 * The strip's width fits the longest listening line the strip can show (`agentStripText`), measured by `test:chrome`.
 */
const STRIP_SIZE = { width: 480, height: 40 };
let beforeStrip: { width: number; height: number } | null = null;
/**
 * WHERE THE STRIP GOES (#3416, the owner's decision 2026-11-04; the arithmetic is `window-place.ts`).
 * The strip's last spot is kept per file and per person: `clientStorage` is per person and per machine but not per
 * file, so the key carries an id for the file. `figma.root.id` cannot be that id, because the document node's id is
 * `0:0` in every file, and `figma.fileKey` is for private plugins only. So the file's id is a random one, kept in the
 * file's root plugin data under `FILE_ID_KEY`.
 * #4720: the id is made only by a session that has already written to the file (a write held the run guard, any of
 * Apply Theme, build, update, setup, style guides, prune). In a read-only session the strip writes nothing to the file
 * (the agent link's mailbox records are its own, `agent-link.ts`): with no id it keeps the strip's spot for this session only, in memory. A file that
 * already holds an id (either build's, #4154) is read as before, and its spot is kept in `clientStorage` as before.
 * The spot is the strip's top-left in window space, read with `figma.ui.getPosition()` at Restore, so it is wherever
 * the user last dragged the strip. It is read from storage once at start, so Minimize answers at once.
 */
const FILE_ID_KEY = 'prism3:file-id';
const STRIP_AT_KEY = 'prism3:strip-at:';
const fileId = (make: boolean): string | null => {
  try {
    const was = readRecord(figma.root, FILE_ID_KEY);   // #4154: both builds read one id
    if (was || !make) return was || null;
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    writeRecord(figma.root, FILE_ID_KEY, id);
    undo.wrote();
    return id;
  } catch { return null; }
};
const KEPT_SESSION = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
/** Q5976.4.5: the panel's unsaved work, kept on this computer for this file (`kept-edits.ts`). A session that has written
 *  nothing to the file makes no id for it (#4720), so the work is then kept under the file's name. */
const keptHere = (prefix?: string): KeptEdits => createKeptEdits({
  getAsync: (k) => figma.clientStorage.getAsync(k), setAsync: (k, v) => figma.clientStorage.setAsync(k, v),
  deleteAsync: (k) => figma.clientStorage.deleteAsync(k), keysAsync: () => figma.clientStorage.keysAsync(),
}, { id: () => fileId(guard.ran()), name: () => figma.root.name, now: () => Date.now() }, KEPT_SESSION, prefix);
const keptEdits = keptHere();
/** #5484 (Q-FR4 A): which files with a brand this person has met on this computer, so the panel points at Start's summary of
 *  one a teammate set up once, and never at their own. Kept beside the file, in `clientStorage`; nothing is written to it. */
const SEEN_PREFIX = 'prism3:seen-file:';
const seenKey = (): string => `${SEEN_PREFIX}${fileId(guard.ran()) ?? figma.root.name}`;
const markFileSeen = (): void => { void Promise.resolve().then(() => figma.clientStorage.setAsync(seenKey(), true)).catch(() => {/* storage unavailable: nothing is pointed at */}); };
const pointAtSummary = async (): Promise<void> => {
  try {
    const key = seenKey();
    if (await figma.clientStorage.getAsync(key)) return;
    await figma.clientStorage.setAsync(key, true);
    postToUi({ type: 'file-first-seen' });
  } catch {/* storage unavailable: not knowing is not the first time */}
};
let keptSaid: 'all' | 'no-review' | 'none' = 'all';
const isPoint = (v: unknown): v is Point =>
  !!v && typeof v === 'object' && Number.isFinite((v as Point).x) && Number.isFinite((v as Point).y);
let stripSpot: Point | null = null;
void (async (): Promise<void> => {
  try {
    const id = fileId(false);
    if (!id) return;
    const v: unknown = await figma.clientStorage.getAsync(STRIP_AT_KEY + id);
    // A spot kept while this read was out (a Restore before storage answered) is newer: keep it.
    if (isPoint(v) && !stripSpot) stripSpot = { x: v.x, y: v.y };
  } catch { /* storage unavailable: the first Minimize shrinks in place */ }
})();
/** The window's top-left now, in both spaces, or null on a host that cannot say (a test shim, no UI). */
const windowAt = (): WindowAt | null => {
  try {
    if (typeof figma.ui.getPosition !== 'function') return null;
    const { windowSpace, canvasSpace } = figma.ui.getPosition();
    return isPoint(windowSpace) && isPoint(canvasSpace) ? { window: { x: windowSpace.x, y: windowSpace.y }, canvas: { x: canvasSpace.x, y: canvasSpace.y } } : null;
  } catch { return null; }
};
/** Place the window at a canvas point. A host with no viewport or no `reposition` (a test shim) is left where it is. */
const canPlace = (): boolean => typeof figma.ui.reposition === 'function' && !!figma.viewport;
const setMinimized = (minimized: boolean): void => {
  if (minimized === (beforeStrip !== null)) return;
  if (minimized) {
    // Read before the resize: the top-left is the window's, and Minimize keeps it unless a remembered spot is reachable.
    const here = windowAt();
    beforeStrip = uiSize;
    figma.ui.resize(STRIP_SIZE.width, STRIP_SIZE.height);
    if (here && canPlace()) {
      // Null is in place: `resize` has already kept the top-left, so nothing is repositioned (`window-place.ts`).
      const to = stripPlacement(figma.viewport.bounds, figma.viewport.zoom, here, stripSpot);
      if (to) figma.ui.reposition(to.x, to.y);
    }
  } else {
    // Where the strip is now is where the user last left it: kept for this file's next Minimize.
    const was = windowAt();
    if (was) {
      stripSpot = was.window;
      const id = fileId(guard.ran());   // #4720: a read-only session makes no id
      if (id) void figma.clientStorage.setAsync(STRIP_AT_KEY + id, stripSpot).catch(() => {/* best-effort */});
    }
    const back = beforeStrip as { width: number; height: number };
    beforeStrip = null;
    figma.ui.resize(back.width, back.height);
    if (canPlace()) {
      const { x, y } = restorePlacement(figma.viewport.bounds, figma.viewport.zoom, back);
      figma.ui.reposition(x, y);
    }
  }
  postToUi({ type: 'ui-minimized', minimized });
};

figma.showUI(__html__, { ...DEFAULT_SIZE, themeColors: true });

/**
 * WHICH BUILD IS RUNNING, ON EVERY WRITE VERDICT (#836).
 *
 * Every checkout of this repo builds a `dist/` declaring plugin id `prism3-theming-plugin`, so Figma
 * lists them as one dev plugin and the imported entry is not visible from inside the plugin. On
 * 2026-08-26 the panel emitted from a two-day-old bundle in a third checkout and reported a clean run;
 * the wrong output was read as a broken emitter, and it took four rebuilds and a three-way byte
 * differential before the rail's engine-version chip settled it. `build.mjs` now stamps the source tree
 * and the build time into both bundles, and this is where the run report says so.
 *
 * ONE FUNCTION RATHER THAN SIX `appendBuildNote(...)` CALL SITES, because the property that matters is
 * that no terminal verdict can omit it. A seventh verdict added later goes through here or it does not
 * compile against `postVerdict`'s parameter; six hand-written appends would have let it through silently.
 *
 * `seed-info` deliberately does NOT go through this. That message reports what the FILE already holds,
 * written by whichever build wrote it, and stamping this build's identity onto it would attribute a
 * previous build's variables to this one — the precise confusion #836 is about, inverted.
 */
const postVerdict = (m: Extract<MainToUi, { type: 'apply-result' | 'component-result' | 'component-update-result' }>, sink: ActionSink): void => {
  sink.post({ ...m, summary: appendBuildNote(m.summary, PRISM3_BUILD), lines: withBuildLine(m.lines) });
};

/** The build clause as the last of a verdict's lines (#2177): the note `appendBuildNote` adds to the summary, whole, so
 *  the two say the same words. */
const withBuildLine = (lines: string[]): string[] => {
  const note = buildNote(BUILD_LABEL);
  return note === null ? lines : [...lines, note];
};
/** #5006: `line` added to a verdict `postVerdict` has finished, as the last line of its summary (what an agent reads)
 *  and of its lines (the Activity drawer's), ahead of the build clause, which stays last in each (#2177). */
const withNoteAhead = <M extends { summary: string; lines: string[] }>(m: M, line: string): M => {
  const note = buildNote(BUILD_LABEL);
  const built = note !== null && m.summary.endsWith(note);
  const body = built ? m.summary.slice(0, -note.length).trimEnd() : m.summary;
  const at = note !== null && m.lines[m.lines.length - 1] === note ? m.lines.length - 1 : m.lines.length;
  const summary = body === '' ? line : `${body}\n${line}`;
  return { ...m, summary: built ? appendBuildNote(summary, BUILD_LABEL) : summary, lines: [...m.lines.slice(0, at), line, ...m.lines.slice(at)] };
};

/**
 * WHERE A HANDLER REPORTS (the agent link). Every action below takes an `ActionSink` and reports to it
 * rather than to `postToUi` directly. The panel's buttons pass `uiSink`, which posts exactly what they
 * posted before and drops the structured `data`; the agent link's dispatcher passes a capturing sink, so an
 * agent's command gets the same verdict — headline, summary, build note — plus the facts behind it. One
 * handler, two readers, and no second copy of any action (`agent-dispatch.ts`).
 */
/** #3309: what the Activity drawer is told this session, for the agent link's read-only `activity` command
 *  (`activity-log.ts`). The panel's verdicts are recorded as `uiSink` posts them, an agent's as `forward` does. */
const buildId = parseBuildId(BUILD_LABEL);
const activityLog = createActivityLog({ now: () => new Date(), commit: buildId.kind === 'tree' ? buildId.commit : buildId.kind === 'commit' ? buildId.commit : null, build: BUILD_LABEL });
onVersion.say = (title) => postToUi({ type: 'version-saved', title });
const uiSink: ActionSink = { post: (m) => { try { activityLog.post(m, 'panel', null); } catch { /* a reader */ } postToUi(m); }, data: () => undefined };

// THE PRIMARY CHANNEL — measured, not assumed, and this ordering is the opposite of how #836 framed it.
//
// At this file's own `DEFAULT_SIZE` (1280×900) the rail's build chip sits 78px BELOW the fold, last of
// 13 rail children in a document with 3191px hidden; and on a CLEAN run the verdict row renders no box
// at all — `#apply-detail` exists with `textContent === ''`, because `openDetail = m.ok ? null : 'apply'`.
// So on the exact 2026-08-26 shape — a run that reports success while emitting from the wrong bundle —
// neither panel surface says anything, and this line is the only one that does. It is also the channel
// three lanes were actually reading that afternoon: build output and the Figma console, while proving a
// bundle correct that was never the one running.
//
// The other two are confirmation, and each has a case where it detects: the verdict clause is visible
// and carries the identity on a FAILING run, and the chip settles it once you already suspect a mismatch
// and scroll. Neither is a substitute for this line. Do not "optimize" the chip on the belief that it is
// the detector — measure the window first (`docs/00-progress.md`, 2026-08-26, and #1107).
console.log(`[prism3 #836] ${buildNote(PRISM3_BUILD) ?? `PRISM3_BUILD is '${BUILD_LABEL}' — no source tree in it.`}`);

/** Reopen at the size the designer last dragged to (#144). `clientStorage` is async and `showUI`
 *  is not, so the window opens at the default and resizes a tick later — the alternative (awaiting
 *  storage before showing any UI) trades a visible resize for a visible delay, which is worse.
 *  Anything unparseable is ignored rather than repaired: a bad blob just means the default size. */
void (async (): Promise<void> => {
  try {
    const stored: unknown = await figma.clientStorage.getAsync(UI_SIZE_KEY);
    if (!stored || typeof stored !== 'object') return;
    const { width, height } = stored as { width?: unknown; height?: unknown };
    if (typeof width !== 'number' || typeof height !== 'number') return;
    if (!Number.isFinite(width) || !Number.isFinite(height)) return;
    const size = clampSize(width, height);
    // Minimized before storage answered (#2949): the kept size is what Restore returns to.
    if (beforeStrip) { beforeStrip = size; return; }
    uiSize = size;
    if (size.width === DEFAULT_SIZE.width && size.height === DEFAULT_SIZE.height) return;
    figma.ui.resize(size.width, size.height);
  } catch {
    /* storage unavailable — the default size already applied */
  }
})();

/**
 * #3170 PART 2: WHAT THE PANEL HEARS WHILE A WRITE RUNS (owner decisions Q3170.1–6, all A). The panel learns something
 * only when this thread posts to it, and this thread can post only when the write hands it back. So each write the
 * panel starts posts `run-progress` at every boundary it has (a page of the read after open, a set of the update, a
 * stage of Apply Theme) and hands the thread back there, and again after about `PACE_MS` of work inside a set or a stage
 * (Q3170.5 A; #3208 brought every Apply Theme stage onto the same clock), posting the same reading again so the panel can
 * tell a long set from a stalled panel. An agent's Capture baseline and Adopt (#3189) post theirs to the panel directly
 * (`postProgress`), a reading at each def, for the status strip.
 */
const postProgress = (run: RunProgressKind, p: ApplyProgress, throttled = false): void => postToUi({ type: 'run-progress', run, ...p, ...(throttled ? { throttled: true as const } : {}) });
/**
 * #4656: AN AGENT'S UPDATE AND APPLY THEME REPORT OVER THE AGENT LINK. The bridge times out a run it hears nothing from
 * for the call's timeoutMs plus its grace, so a long write that reports nothing could be cut off while it is healthy.
 * Their readings go to the agent's own sink as `run-progress`, which the dispatcher streams as progress, never as a
 * verdict, and never to the panel. A boundary reading always goes; one said again inside a long stage or set goes at most
 * once every `AGENT_SAY_MS`, so the link is not sent a reading every `PACE_MS`.
 */
const AGENT_SAY_MS = 1000;
const agentReadings = (sink: ActionSink, run: 'apply-theme' | 'update') => {
  let last = 0;
  return (p: ApplyProgress, again = false): void => {
    const t = Date.now();
    if (again && t - last < AGENT_SAY_MS) return;
    last = t;
    sink.post({ type: 'run-progress', run, ...p });
  };
};
/** Apply Theme's pacing: a reading and a hand-back before each of its seven stages, and inside every stage the cadence a
 *  component write keeps (#3208): the executors offer a `tick` after each variable or style, and it hands the thread back
 *  once about `PACE_MS` of work has run since the last hand-back. The thread is handed back for an agent's apply too, and
 *  its readings go to its own sink (#4656, `agentReadings`). */
const themePace = (sink: ActionSink): ThemePace => {
  const agent = sink === uiSink ? null : agentReadings(sink, 'apply-theme');
  const post = (p: ApplyProgress, again: boolean): void => { if (agent) agent(p, again); else postProgress('apply-theme', p); };
  let at: { stage: ApplyStage; done: number } | null = null;
  const say = (again: boolean): void => { if (at) post({ phase: 'work', item: at.stage, done: at.done, total: APPLY_STAGES.length }, again); };
  let last = Date.now();
  return {
    check: () => { post({ phase: 'check', item: null, done: 0, total: APPLY_STAGES.length }, false); },
    stage: async (stage, done) => { at = { stage, done }; say(false); await breathe(); last = Date.now(); },
    tick: async () => { if (Date.now() - last < PACE_MS) return; say(true); await breathe(); last = Date.now(); },
  };
};
/** #3170 Q3170.4 A: the panel's "Stop after <set>" (`update-stop`), read by its running update at each set boundary. */
let updateStopAsked = false;
/** #4992 S5 (board B9): a person's Stop on an agent's run, from the Updates drawer (`agent-stop`). An agent's applied
 *  update reads it at each set boundary, as the panel's reads `updateStopAsked`; the agent's result then says a person
 *  stopped it (the dispatcher's `stopped`). Exported for `test-agent-link.ts`. */
export const agentStop = createAgentStop();

/** One style as the detector reads it, with whether it carries Prism3's mark (#6010). */
const styleFacts = (s: BaseStyle): FileStyle => ({ name: s.name, description: s.description, owned: isMarkedOwned(s) });
/** #6010 (choice 2 A): the layers using each stale style a plan would offer, read once the pages are loaded, so Clean up
 *  keeps those as it keeps a mode in use. CAUGHT to `null`: a style whose use can't be read is kept. */
const withStyleUse = async (styles: FileStyles, offered: PrunePlan['styles']): Promise<FileStyles> => {
  const live: Record<StyleKind, () => Promise<BaseStyle[]>> = { text: () => figma.getLocalTextStylesAsync(), effect: () => figma.getLocalEffectStylesAsync(), paint: () => figma.getLocalPaintStylesAsync(), grid: () => figma.getLocalGridStylesAsync() };
  const out = { ...styles };
  for (const g of offered) out[g.kind] = await Promise.all((await live[g.kind]()).map(async (s) => {
    if (!g.names.includes(s.name)) return styleFacts(s);
    try { return { ...styleFacts(s), usedBy: (await s.getStyleConsumersAsync()).map((c) => c.node.name) }; } catch { return { ...styleFacts(s), usedBy: null }; }
  }));
  return out;
};

/** Every local style in the file, per kind, as plain name + description (#1577): what Prune's style arm and Apply
 *  Theme's orphan-style note (#1737) both read, so the two read the same snapshot. */
const localStyles = async (): Promise<FileStyles> => ({
  text: (await figma.getLocalTextStylesAsync()).map(styleFacts),
  effect: (await figma.getLocalEffectStylesAsync()).map(styleFacts),
  paint: (await figma.getLocalPaintStylesAsync()).map(styleFacts),
  grid: (await figma.getLocalGridStylesAsync()).map(styleFacts),
});

/** Every variable name the plans write, as built: what Prune's variable arm calls planned, and what Apply Theme's orphan
 *  note reads a Rename's `… (Prism3)` name against (#3869), so the two read one list. */
const plannedVariableNamesOf = (p: Pick<ThemePlans, 'colorPlan' | 'floatPlan' | 'fontPlan' | 'motionPlan' | 'brandPlan'>): string[] => [
  ...p.colorPlan.palette.map((r) => r.name),
  ...p.colorPlan.color.create.map((r) => r.name),
  ...p.floatPlan.flatMap((q) => q.create.map((r) => r.name)),
  ...[...p.fontPlan, ...p.motionPlan, ...p.brandPlan].flatMap((q) => q.rows.map((r) => r.name)),
];

/**
 * Materialise a brand into `figma.variables` (#108) — the theme now comes LIVE from the shared UI's
 * knobs (a `BrandInput`), not a bundled fixture. Same pure core, same executor: only the source of
 * the theme changed (#110). Idempotent find-by-name; colour axis (`core` + `color`).
 */
/** #6009: WHAT THIS PANEL KNOWS OF THE FILE, by the rule in `file-moved.ts`; null before the first read. `mark` is the saved
 *  brand (`brandMark`), `values` its variables and styles. `sure` is false when the file didn't show that the two go together:
 *  whose they are, it doesn't say, so a write asks. `replace`: the person said to write over them, readable or not.
 *  `coming`: the word for a brand on its way that it knows of (`onItsWay`): its own write that stopped, or one it was told about.
 *  `data`: what the last Theme left beside the brand (`themeData`). Never the brand on screen: an imported brand must still apply. */
type FileSeen = { mark: string; values: FileValues | null; coming: string; data: string; sure: boolean; replace?: true };
let fileSeen: FileSeen | null = null;
/** #6739: the look for a brand another window, or an undo, saved (`brand-watch.ts`). */
const brandWatch = createBrandWatch({
  root: () => figma.root,
  busy: () => guard.busy(),
  say: (moved, loadable) => { postToUi({ type: 'file-brand', moved, loadable }); },
});
/** #6009: what it knew before the panel took the last brand it was sent, which Undo reset goes back to with the brand on screen. */
let fileBefore: FileSeen | null = null;
/** #6009: Undo reset was pressed since the running Theme write started, so what that write knows as it ends isn't the panel's. */
let undone = false;
/** #6009: the file the last `brandMoved` refusal was about. */
let fileTold: FileSeen | null = null;
/** #7097: the file an agent's `apply-theme` was last refused over, which its `replace` covers. Apart from `fileTold`: what an
 *  agent was told, the person wasn't. */
let agentTold: FileSeen | null = null;
/** #6009: what the last Theme write knew as it ended, finished or not, whoever ran it. */
let fileWritten: FileSeen | null = null;
/** #6009: the read `restoreToUi` starts as the panel opens, which a Theme write waits for. */
let openRead: Promise<void> = Promise.resolve();
/** #6009: the brand first, then the rest, handing the thread back as a build does (`pace.ts`): a brand that arrives during the
 *  read then reads as moved at the next check, never as known. */
const readNow = async (): Promise<Pick<FileSeen, 'mark' | 'values' | 'coming' | 'data'>> => {
  const { mark } = brandMark(figma.root), coming = onItsWay(figma.root, mark), data = themeData(figma.root);
  return { mark, coming, data, values: await readValues(figma, handBack(), fileSeen?.values) };
};
/** Whether the file still has the saved brand, and the word for one on its way, that `now` was read with. */
const stillAt = (now: Pick<FileSeen, 'mark' | 'coming'>): boolean => brandMark(figma.root).mark === now.mark && onItsWay(figma.root, now.mark) === now.coming;
const readSeen = async (): Promise<FileSeen> => {
  const now = await readNow(), sure = await fileAgrees(figma, now.mark, now.values, handBack());
  return stillAt(now) ? { ...now, sure } : readSeen();   // a brand arrived during the reads: read what came with it
};
/** #6832: the saved brand as every build reads it, so a value Prism3 itself moves on reading is no other brand. */
const markAsRead = (mark: string): string => { try { const input = restoreInput(figma.root); return input ? markOf(input) : mark; } catch { return mark; } };
/** #6009: the saved brand (`brandMark`) the running `set-override` made its changes on. */
let overrideFrom = '';
/** #6009: the file's values, if it still has that saved brand with the variables and styles it wrote, or none of either to put
 *  back; null if not. */
const holdsBrand = async (mark: string): Promise<Passed | null> => {
  const now = await readSeen();
  if (now.mark !== mark) return null;
  // #678: with values an update kept it is still that brand, and this write keeps them too. One changed since stops it, as another window's would: this tool answers for the colors it was sent, and has no list to show.
  const look = now.values?.bare ? null : await lookAtTheme(figma, now.values, () => null, handBack());
  const holds = now.sure || now.values?.bare || (look?.sure && look.moved.every((m) => m.kept) && await fileAgrees(figma, mark, now.values, handBack(), undefined, apartOf(look)));
  if (!stillAt(now)) return holdsBrand(mark);   // a brand arrived during the look
  return holds ? { values: now.values, hands: handValues(now.values, look?.sure ? look.moved : [], [...look?.moved ?? [], ...look?.doubt ?? []]) } : null;
};
/** #678: what this window's last Theme run left as a person's, for a file that can no longer say. */
let handsLeft: Moved[] = [];
const placesOf = (n: WriteNotes | null): Moved[] => [...n?.hands?.marks() ?? []].map(([id, modes]) => ({ id, modes: [...modes] }));
/** #678: what a look found, for a comparison to pass over. */
const apartOf = (look: ThemeLook): Apart => new Map(look.moved.map((m) => [m.id, new Set(m.modes)]));
/** A write that may go on: the file as it was just read, and what it leaves as a person's (#678). */
type Passed = { values: FileValues | null; hands: HandValues };
/** #678: the panel's choice for the variables somebody changed, and the print of the list it was made over. */
type EditChoice = { choice: 'keep' | 'overwrite'; print: string };
/** #6009: the last brand sent to the panel after open, by number, which it answers (`brand-taken`) once it shows it. */
let brandSent: { n: number; seen: FileSeen | null } = { n: 0, seen: null };
const sendBrand = (seen: FileSeen | null): { sent: number } => { brandSent = { n: brandSent.n + 1, seen }; return { sent: brandSent.n }; };
/** #6804: in a file from before the stamps, whether the record vouches for each place this very write reaches: the look at open was
 *  about the saved brand's. Once a write, since what it knows has not moved between its two looks. */
let reaches: { next: ThemeWrite; was: FileSeen } | null = null;
const writesKnown = async (next: ThemeWrite, was: FileSeen, { mark, values }: Pick<FileSeen, 'mark' | 'values'>): Promise<boolean> => {
  if (was.replace || !beforeStamps(figma.root) || (reaches?.next === next && reaches.was === was)) return true;
  if (!(await fileAgrees(figma, mark, values, handBack(), next))) return false;
  reaches = { next, was };
  return true;
};
/** #6009: why a Theme write may not go on, as a throw `applyTheme` answers. From the panel: the file's brand is not the one
 *  this panel knows, so writing would put an old one back over a teammate's or an agent's. A file with no brand, or
 *  with `input` already, has none to lose. From an agent, two: the panel holds edits the file does not, which the write would then
 *  load over (#6009, choice 2 A); and the panel's own reason, by the same check (#7097), where what this window's last write left is known too,
 *  since the panel may not have taken that brand. `replace`: the agent says to write over what it was last refused over.
 *  `set-override` asks that itself, and sends the panel its own brand. It starts from the saved brand, so it stops unless the
 *  file still holds that brand with the values it wrote. Answers the file as it was just read, which the window knows. */
class ThemeStop extends Error { constructor(readonly verdict: { loadable: boolean; variables?: true; edits?: true } | null, readonly line: string, readonly refusal?: OverrideRefusal, /** #678 */ readonly changed: readonly string[] = []) { super(line); } }
/** #678: WHAT SOMEBODY CHANGED IS NO REASON TO STOP once it has been named. The panel's write goes on where the file still holds exactly the list the choice was made over, and nothing else moved;
 *  over any other list it stops, and the list is read again. An agent's goes on with each kept, and its result names them. */
const stopTheme = async (next: ThemeWrite, sink: ActionSink, replace = false, edits?: EditChoice): Promise<Passed> => {
  const { input } = next;
  if (sink !== uiSink) {
    const held = agentCmd === 'set-override' ? await holdsBrand(overrideFrom) : undefined;
    const reason = held !== undefined ? (held ? null : 'file-moved')
      : panelInput && panelUnsaved && !holdsInput(figma.root, panelInput) && markOf(panelInput) !== markOf(input) ? 'theme-unsaved' : null;
    if (reason) { const r = wholeRunRefusal(reason); throw new ThemeStop(null, r.line, r); }
    if (held) return held;
  }
  await openRead;
  const now = await readNow();
  const agent = sink !== uiSink;
  // Each once: after the panel takes an agent's brand, the first two are one.
  const knows = agent ? [...new Set([fileSeen, fileWritten, ...(replace ? [agentTold] : [])])] : [fileSeen];
  const { mark, values } = now;
  // The reads take turns, so a saved brand can arrive during them: then the check starts again.
  // Read with the values, before the file is asked whether it stood still, so nothing comes between that and the first write.
  // A file from before the stamps is dry-run for it, so there only where it's asked for or the checks below don't pass: where they do, every place is vouched for.
  const lookNow = async (): Promise<ThemeLook | null> => (!values?.bare ? await lookAtTheme(figma, values, () => next, handBack()).catch(() => null) : null);
  let look = edits || replace || knows.some((w) => w?.replace) || !beforeStamps(figma.root) ? await lookNow() : null;
  const shown = !!edits && !!look?.print && edits.print === look.print;
  /** The choice was made over another list than the file's now. */
  const stale = !!edits && !!look?.print && !shown;
  // Where nobody chose, each is kept, but for an agent's `replace` over what it was just told. Prism3's goes only where the list named the place: a variable Theme would take out has no line there, so it stays.
  const go = async (was: FileSeen | null = null, quiet = false): Promise<Passed> => {
    // A theme that can't be read can't be told from one somebody changed, whatever was answered.
    if (!values && mark) throw new ThemeStop(null, UNREAD_LINE, agent ? wholeRunRefusal('theme-values-moved') : undefined);
    const over = shown ? edits!.choice === 'overwrite' : agent && replace && was === agentTold;
    // A record that vouches for every place this write reaches says so of no other.
    const seen = look ?? (values && !values.bare ? await movedHere(figma, values, handBack()).catch(() => null) : null);
    const moved = !look || (!look.sure && !shown && !over && !quiet) ? handsLeft : over ? await unseenIn(figma, look, themePlans(next.input)) : look.moved;
    return stillAt(now) ? { values, hands: handValues(values, moved, [...seen?.moved ?? handsLeft, ...seen?.doubt ?? []]) } : stopTheme(next, sink, replace, edits);
  };
  if (!mark && values?.bare) return go();   // no theme in the file, so none to lose
  /** Whether the list has no line for any of them, so nobody is sent to an empty one. */
  const noLine = async (): Promise<boolean> => !!look && (await unseenIn(figma, look, themePlans(input))).length === look.moved.length;
  const isOurs = (was: FileSeen | null): boolean => !!was && [mark, markAsRead(mark)].some((m) => m === was.mark || m === markOf(input));
  // An agent's `replace` is for what it was told, so over edits it wasn't told of it is told first.
  const untold = agent && replace && !!look?.moved.length && !(await noLine());
  if (!stale) for (const was of knows) {
    if (untold && was !== agentTold) continue;
    // What this panel knows, unmoved: under the saved brand it knows, or under none.
    if (was?.sure && (!mark || mark === was.mark) && (!now.coming || now.coming === was.coming || now.coming === wordFor(was.mark))
      && (was.values && values ? !(await valuesMoved(was.values, values, handBack())) : !!was.replace && !was.values && !values)
      // "Replace it" was said of a brand: what it would replace in a file that can't say whose it is has a list too, seen first (#678).
      && (agent || !was.replace || !look || look.sure || !look.moved.length || shown || await noLine()) && await writesKnown(next, was, now)) return go(was, !!was.replace && !!look && !look.sure && !shown);
    // Or the file shows the values go with its saved brand, and that is the one this panel knows or the one being written.
    const ours = isOurs(was);
    if (was && ours && await heldAgrees(figma.root, mark, values, handBack())) return go();
    // #6832: or a version from before the stamps came back under this panel, and its own record shows it. Known from here, so the look
    // after the version is saved only asks whether anything moved since: not after an Undo reset, which takes back what a load showed. A panel
    // that never could tell whose the values are asks the record too, since the version can come back with the same stamp, word and record.
    if (was && ours && (was.data !== now.data || !was.sure) && beforeStamps(figma.root) && await fileAgrees(figma, mark, values, handBack(), next)) {
      if (!agent && !undone && stillAt(now)) { fileSeen = { ...now, sure: true }; reaches = { next, was: fileSeen }; }
      return go();
    }
  }
  look ??= await lookNow();
  const told: FileSeen = { ...now, sure: true, replace: true };
  const brandIsNew = !!mark && knows.some((w) => w !== null) && !knows.some(isOurs);
  // #678: all that moved is what somebody changed by hand, with no other brand on its way.
  const comingKnown = !now.coming || knows.some((w) => !!w && (now.coming === w.coming || now.coming === wordFor(w.mark)));
  // Where the file can't say and the list has no line, there is nothing to choose over: that is the dialog's question, whose Replace goes on.
  const hand = !brandIsNew && comingKnown && look?.moved.length && (!look.sure ? !(await noLine()) : await fileAgrees(figma, mark, values, handBack(), next, apartOf(look))) ? look : null;
  // What this update doesn't reach is at no risk, and stays marked.
  const quiet = !!hand && await noLine();
  if (hand && (shown || quiet || (agent && !replace && hand.sure))) return go(null, quiet);
  if (agent) { agentTold = told; const r = wholeRunRefusal(brandIsNew ? 'theme-brand-moved' : 'theme-values-moved'); const names = await namesIn(next, look); throw new ThemeStop(null, `${r.line}${changedLine(names, !!look?.sure)}`, r, names); }
  fileTold = told;
  if (brandIsNew) {
    const { loadable } = brandMark(figma.root);
    throw new ThemeStop({ loadable }, loadable ? BRAND_MOVED_LINE : BRAND_MOVED_UNREAD);
  }
  // The values moved, or the plugin can't tell: whose they are, the saved brand here doesn't say.
  throw new ThemeStop({ loadable: false, variables: true, ...(hand ? { edits: true as const } : {}) }, hand ? EDITS_MOVED_LINE : VALUES_MOVED_LINE);
};
/** #678: what an agent's refusal is about, by name, so nobody is asked to let something go that they weren't told of. */
const namesIn = async (next: ThemeWrite, look: ThemeLook | null): Promise<string[]> => {
  if (!look?.moved.length) return [];
  const plans = themePlans(next.input);
  return editsBeside(await editsIn(figma, look), writtenBy(plans), stylesBy(plans)).map((e) => e.variant);
};
/** DRAFT: five in the sentence, and every one in the answer's data (`changed`), so the person can be asked about each. */
const changedLine = (l: readonly string[], sure: boolean): string => (l.length ? ` ${sure ? 'Changed by hand' : 'It would change'}: ${l.slice(0, 5).join(', ')}${l.length > 5 ? ` and ${l.length - 5} more, all in data.changed` : ''}.` : '');
/** DRAFT (#6009): the refusal's words; the panel's dialog says what each choice does. */
const BRAND_MOVED_LINE = "This file’s brand changed since Prism3 last read it. Nothing was written. Load the file’s brand, or replace it with the one on screen.";
const BRAND_MOVED_UNREAD = "This file’s brand changed since Prism3 last read it, and this version of Prism3 can’t read it. Nothing was written. You can replace it with the one on screen.";
/** DRAFT (#678). */
const UNREAD_LINE = 'Prism3 couldn’t read this file’s variables and styles, so it can’t tell what somebody changed. Nothing was written. Try again, or close the plugin and open it again.';
const EDITS_MOVED_LINE = 'Somebody changed variables or styles by hand, and the list in Updates is new since you last saw it. Nothing was written. Look at the list, then update again.';
const VALUES_MOVED_LINE = "Prism3 can’t tell whether this file’s variables and styles are still its saved brand’s. Nothing was written. You can replace them with the brand on screen.";

/**
 * #7042: BEFORE THEME'S FIRST WRITE, the edits it could hide are written down on their variants (`unnotedEdits`), in every set the file holds, whether or not
 * this run updates it. Against the brand the file has, which is the one its sets were drawn for. After the version is saved, so an Undo or a restore takes it back too.
 * CAUGHT, a set at a time: a set that can't be read is no reason to refuse the theme.
 */
const noteEdits = async (): Promise<void> => {
  const failed = (id: string, e: unknown): void => { console.log(`[prism3 #7042] ${id}: its hand edits couldn't be read before Theme (${(e as Error)?.name ?? 'Error'})`); };
  try {
    const read = await readPresent(), host = { ...hostApi(), root: rootOver(read) } as unknown as UpdateHost, cat = setsOf(brandOf(undefined)), tick = pacer(breathe);
    let names: ReturnType<typeof hostPorts> | undefined;
    for (const id of read.ids) try {
      const d = cat.find(id), plans: AnatomyPlan[] = [];
      if (!d?.figmaProperties) continue;
      for (const p of cat.members(d)) { plans.push(p); await tick(); }
      const found = await unnotedEdits(host, { def: d.id, plans: cat.whole(d, plans), ...(d.figmaProperties.emitAsComponents ? { single: true } : {}) }, () => (names ??= hostPorts(host)), breathe);
      for (const x of found) if (noteAccepted(x.variant, x.paths)) console.log(`[prism3 #7042] ${id} › ${x.member}: ${x.paths.join(', ')} holds an edit its record has as built, written down before Theme`);
    } catch (e) { failed(id, e); }
  } catch (e) { failed('the file', e); }
};

const applyTheme = async (input: BrandInput, choices: CollisionChoices | undefined, sink: ActionSink, modesWere?: unknown, replace = false, edits?: EditChoice): Promise<void> => {
  let began: WriteNotes | null = null as WriteNotes | null;   // #5828: set once the write starts, so if it threw a mode may have its new name; #6009
  let from = '';   // #7097: the saved brand as the last check passed
  undone = false;
  const next: ThemeWrite = { input, choices, modesWere };
  try {
    await stopTheme(next, sink, replace, edits);
    const asked = panelInput ? canon(panelInput) : null;
    // The write sequence — fonts first, pre-flight, then the guarded executor calls — lives in
    // `apply-theme.ts` since #111, so the MCP paste harness can prove parity against this exact path. The
    // global `figma` is the host; everything below this line (the report) is unchanged.
    const { plans, pf, guarded, before, chose, exec, names, applied, weightFallbacks, brandFonts } = await runApplyTheme(input, figma, (notes) => saveVersion(figma, { run: 'apply-theme' }).then(async () => { await noteEdits(); const passed = await stopTheme(next, sink, replace, edits); notes.start(passed.values, true); notes.hands = passed.hands; from = brandMark(figma.root).mark; began = notes; }), themePace(sink), choices, modesWere);
    const { colorFiles, floatPlan, fontPlan, motionPlan } = plans;
    // #6020: the brand is too large for the file to store, refused before the first write, as the two caps below are.
    if (!guarded.ok && guarded.brandSize) { sink.data({ brandSize: guarded.brandSize }); const line = brandSizeLine(guarded.brandSize); postVerdict({ type: 'apply-result', ok: false, declined: true, headline: '✗ not applied', summary: line, lines: [line] }, sink); return; }
    // #4157 (owner A): the file's plan allows fewer modes than the apply adds. Refused whole, before any write, in one line.
    // #4472: Figma's variable cap, refused before the first write, as the mode cap below is.
    if (!guarded.ok && guarded.variableLimit) { sink.data({ variableLimit: guarded.variableLimit }); const line = variableLimitLine(guarded.variableLimit); postVerdict({ type: 'apply-result', ok: false, declined: true, headline: '✗ not applied', summary: line, lines: [line] }, sink); return; }
    if (!guarded.ok && guarded.limit) { sink.data({ modeLimit: guarded.limit }); const line = modeLimitLine(guarded.limit); postVerdict({ type: 'apply-result', ok: false, declined: true, headline: '✗ not applied', summary: line, lines: [line] }, sink); return; }
    if (!guarded.ok) {
      // `chosen` (the review of #3518): the choices this apply already used, when a choice made a new collision, so the
      // caller posts them back beside the new one and the first list is not asked again.
      const chosen = Object.keys(applied).length ? { chosen: applied } : {};
      // #4994 PR B (review S1): an agent's data carries each conflict with the key its `collisions` choice is sent back
      // under, the same `conflictKey` the panel's rows use, and `chosen` as the panel's refusal carries it. The verdict
      // is unchanged, so the agent's verdict stays the panel's, byte for byte.
      sink.data({ conflicts: guarded.conflicts.map((c) => ({ ...c, key: conflictKey(c) })), ...chosen });
      const conflicts = conflictSummary(guarded.conflicts);
      // #1909: the panel's refusal carries each collision with its key, so the panel can offer Skip or Rename for it.
      // An agent's verdict leaves `collisions` off: it has them, keyed, through `sink.data` above.
      const collisions = sink === uiSink ? { collisions: guarded.conflicts.map((c) => ({ key: conflictKey(c), kind: c.kind, name: c.name, detail: c.detail })),
        ...chosen } : {};
      postVerdict({ type: 'apply-result', ok: false, declined: true, headline: conflictHeadline(guarded.conflicts.length), summary: conflicts, lines: [conflicts], ...collisions }, sink);
      return;
    }
    // #6009: the file holds `input` now. An agent's write is sent to the panel, unless an edit was made there while it ran:
    // the panel keeps that, and its next Update file asks, since the brand it knows is still the one before.
    markFileSeen();   // #5484: a brand this person wrote here is no news to them
    const seen = fileWritten = { mark: markOf(input), values: guarded.result.held, coming: '', data: themeData(figma.root), sure: !!guarded.result.held };
    handsLeft = placesOf(began);
    brandWatch.knows(seen.mark);   // #6739: this window's write, its panel's or an agent's
    if (sink === uiSink) { if (!undone) fileSeen = seen; }
    else {
      agentTold = null;   // #7097: `replace` covers one write
      if (agentCmd !== 'set-override' && (panelInput ? canon(panelInput) : null) === asked) { panelInput = input; panelUnsaved = false; postToUi({ type: 'restore-input', input, ...sendBrand(seen) }); }
    }
    for (const line of [...detailLines(guarded.result.details.kept, guarded.result.details.unsure), ...keptValueLines(guarded.result.handsKept)]) console.log(line);   // #7102, #678
    const { details, handsKept, looped, lostModes, renamedModes, mig, r, f, s, gs, tv, ts, mv, as, uc, rw, bl, ob, lm, lb, ld, handModes, styleRenames, modeMoves } = guarded.result;
    // `motion` (#2412) — TIMING + EASING through the mixed-type executor; its refusals count with the font ones.
    const motionTotal = mv.collections.reduce((n, c) => n + c.total, 0);
    const motionCreated = mv.collections.reduce((n, c) => n + c.created, 0);
    const refused = [...tv.refused, ...mv.refused, ...(bl?.refused ?? [])];
    const floatCreated = f.collections.reduce((n, c) => n + c.created, 0);
    const fontVarCreated = tv.collections.reduce((n, c) => n + c.created, 0);
    const fontVarTotal = tv.collections.reduce((n, c) => n + c.total, 0);
    // `s.misses` joins the tally with #236: a gradient stop naming a palette variable this file does
    // not have is the same class of failure as a dangling variable alias, and was previously invisible.
    // `tv.refused` joins it for the same reason (#680): a per-value write the host refused is a variable
    // the file does not now carry, which is precisely what a miss means here. Deliberately counted as a
    // miss rather than as a soft skip — a skipped TEXT STYLE leaves the token layer intact, while a
    // refused VARIABLE write leaves a hole in it, so this one should flip `ok` and the other should not.
    // The pointer tier's `sf.misses` left this tally with #1148, and the loss is not a gap: it was the
    // one axis where a miss was INVISIBLE without the report (#993), because a pointer row whose target
    // was absent kept the literal fallback pass A wrote and silently stopped tracking the brand — the
    // #866 shape. One tier has no pointer that can go dead, so there is nothing left to report.
    const misses =
      r.misses.length + f.misses.length + tv.misses.length + mv.misses.length + ts.misses.length + s.misses.length + (bl?.misses.length ?? 0) + refused.length;
    // Orphan report (#479): variables in a collection the plan owns that the plan does not contain.
    // The write path is create-or-update-by-name, so it cannot see a rename — the new name is created
    // and the old one is never touched again. Reported, never deleted: this cannot distinguish a stale
    // ghost from a variable a designer is co-authoring, and deleting one they have bound to a layer is
    // unrecoverable from here. Surfaced in the summary rather than a return field alone, because drift
    // nobody reads is drift nobody fixes — the live file had ~106 ghosts across two collections and
    // every prior run reported success.
    // The pointer tier's entry is gone with the tier (#1148), and it is the one collection this report no
    // longer covers: Figma cannot re-parent a variable, so a designer's existing `color.surface` is
    // orphaned WHOLE rather than merged, and nothing here counts it. Their bindings keep resolving —
    // those variables still alias into the renamed value collection — but the stale collection is
    // unreported. Filed separately rather than papered over with a hardcoded name, which is the mistake
    // #1089 fixed here twice: the label a designer reads must come from something that knows.
    // A variable a collision Rename wrote (`<planned> (Prism3)`) is the plan's own, not an orphan: Prune's rule (#3869).
    const plannedVariables = plannedVariableNamesOf(plans);
    const allOrphans = [
      ...r.orphans,
      ...f.collections.map((c) => ({ name: c.name, names: c.orphans })),
      ...tv.collections.map((c) => ({ name: c.name, names: c.orphans })),
      ...mv.collections.map((c) => ({ name: c.name, names: c.orphans })), { name: `${names.core ?? 'core'}/other`, names: uc }, // #1109, DRAFT label
    // #4474: a weight variable this run removed (`rw.removed`) was counted as an orphan before it went; it is not drift.
    ].map((o) => ({ ...o, names: unlessRenamedPlanned(o.names, plannedVariables).filter((n) => !rw.removed.includes(n)) })).filter((o) => o.names.length);
    const orphanCount = allOrphans.reduce((n, o) => n + o.names.length, 0);
    const orphanNote = orphanCount
      ? `⚠ ${orphanCount} variables the brand no longer writes (${allOrphans.map((o) => `${o.name}: ${o.names.length}`).join(', ')}). Nothing was deleted — Update file › Clean up lists them`
      : '';
    // ORPHAN STYLES (#1737) — the same drift among styles. A style the plan does not write is never touched, so an earlier
    // brand's `body/md/emphasis` stays in the picker. Counted with Prune's own rule (`orphanStyles`: inside a group the
    // plan emits, or carrying the engine's description), so a designer's hand-made group is not named. Planned names are
    // the plans as built AND as a collision choice wrote them (#1909): neither a skipped collision nor a renamed style is
    // an orphan here. Prune passes the plans only, and spares a renamed one by `orphanStyles`' own rule (#3860).
    // Reported, never deleted: Prune is the delete path.
    const plannedStyleNames = {
      text: [...plans.textPlan, ...exec.text].map((x) => x.name),
      effect: [...plans.stylesPlan.effects, ...exec.styles.effects].map((x) => x.name),
      paint: [...plans.stylesPlan.paints, ...exec.styles.paints].map((x) => x.name),
      grid: [...plans.gridPlan, ...exec.grid].map((x) => x.name),
    };
    const orphanStyleGroups = orphanStyles(await localStyles(), plannedStyleNames);
    const orphanStylesNote = styleOrphanNote(orphanStyleGroups);
    // STRANDED COLLECTIONS (#1152) — the level above the orphan report, and the one no executor can
    // reach. `allOrphans` is assembled FROM the executors, so it can only describe collections a plan
    // already owns; a collection nothing plans is never upserted, never indexed, never counted, and
    // its silence is indistinguishable from a clean bill. The paragraph above says exactly this about
    // `color.surface` and then has to say "filed separately" — this is that filing, closed.
    //
    // Enumerated from the FILE, not from any plan: every collection Figma holds, minus the ones the
    // plans name. The plan-owned set is spelled with `$collection` / `plan.name` rather than the axis
    // labels the orphan report uses, because `core/dimension` is a label and `core` is what Figma has.
    const plannedCollections = [
      // #1909: a collection a Rename wrote under its new name is the plan's too.
      ...[names.core, names.color, ...exec.float.map((p) => p.name), ...exec.font.map((p) => p.name), ...exec.motion.map((p) => p.name), ...exec.brand.map((p) => p.name)].filter((n): n is string => n !== null),
      colorFiles.palette.$collection,
      ...colorFiles.color.map((c) => c.$collection),
      ...floatPlan.map((p) => p.name),
      ...fontPlan.map((p) => p.name),
      ...motionPlan.map((p) => p.name),
      ...plans.brandPlan.map((p) => p.name),
    ];
    const stranded = strandedCollections(
      (await figma.variables.getLocalVariableCollectionsAsync()).map((c) => c.name),
      plannedCollections,
    );
    // Not a failure, and deliberately not one: a stranded collection breaks nothing — its variables
    // still exist and every binding into them still resolves. It is stale, not broken, and the
    // decision to remove it is the designer's, since it may hold variables they bound by hand.
    const strandedNote = stranded.length
      ? `⚠ ${stranded.length} collection${stranded.length === 1 ? '' : 's'} in this file that Prism3 doesn’t write (${stranded.slice(0, 3).join(', ')}${stranded.length > 3 ? '…' : ''}) — left over from an earlier version or hand-made; nothing was deleted`
      : '';
    // Rename migrations (#1013) — the other half of the orphan report above. A variable the plan renamed
    // is moved in place (id preserved, so every binding a designer made comes with it) rather than left
    // behind for `orphanNote` to count. The two are disjoint by construction: the orphan snapshot is taken
    // AFTER the migration pass, so a migrated name is no longer drift.
    //
    // Deliberately does NOT flip `ok`. A refused rename leaves exactly the pre-#1013 behaviour — the token
    // layer is complete either way, and the only loss is the old name's bindings, which is what happened on
    // every apply before this. So it is a warning, not a failure. But it must be VISIBLE, per this
    // executor's own restraint: this writes into a file the engine did not author, and a wrong migration
    // that reported nothing would be indistinguishable from a clean run. The `from`→`to` pair is printed
    // for each refusal because that pair is also what makes an applied migration reversible by hand.
    const migrated = mig.outcomes.filter((o) => o.status === 'migrated');
    const migRefused = mig.outcomes.filter((o) => isRefusal(o.status));
    const lowNote = handsKept.length ? brokenPairsLine(brokenPairs(themePlans(input), await editsIn(figma, { moved: handsLeft }))).replace(/\.$/, '') : '';   // #678
    const renameNotes = [
      migrated.length ? `${migrated.length} renamed ${migrated.length === 1 ? 'token' : 'tokens'} migrated in place (bindings kept: ${migrated.slice(0, 3).map((o) => `${o.from}→${o.to}`).join(', ')}${migrated.length > 3 ? '…' : ''})` : '',
      migRefused.length ? `⚠ ${migRefused.length} ${migRefused.length === 1 ? 'rename' : 'renames'} refused (${migRefused.slice(0, 2).map((o) => `${o.from}→${o.to}: ${o.status}`).join(', ')}) — nothing moved for those` : '',
      mig.refusals.length ? `⚠ rename map invalid, no migrations attempted (${mig.refusals[0]})` : '',
      // #1040 (owner decision A): a style the engine renamed, moved in place by `rename-styles.ts`. Copy DRAFT.
      styleRenamedNote(styleRenames),
      modesAsideNote(modeMoves),   // #5828
      handModesNote(handModes.filter((m) => !m.presumed)),   // #5279
      presumedModesNote(handModes),   // #6782
      renamedModesNote(renamedModes), lostModesNote(lostModes),   // #7104
      keptValuesNote(handsKept), lowNote, loopedNote(looped),   // #678
      keptDetailsNote(details.kept), unsureDetailsNote(details.unsure),   // #7102
    ];
    // #499: styles whose emitted name was corrected (e.g. `Semi Bold` → `SemiBold`). Worth surfacing
    // rather than silently succeeding — it is the difference between "the guess was right" and "the
    // guess was wrong and would have cost these styles before".
    const resolvedNote = ts.resolvedStyles ? `${ts.resolvedStyles} font style names matched to the installed font` : '';   // #4185 B (DRAFT)
    const skippedNote = ts.skipped.length
      ? `⚠ ${ts.skipped.length} text styles skipped (font unavailable: ${ts.skipped.slice(0, 3).map((x) => x.name).join(', ')}${ts.skipped.length > 3 ? '…' : ''})`
      : '';
    // #680: the fonts loaded ahead of the write, and any face that would not load. Only NAMED faces are
    // listed — a crossed pair that does not exist is the ordinary case (most family × style combinations
    // are not real), and listing those would bury the reportable ones. `refused` should be empty on every
    // healthy apply: it means the preload missed something and the write survived it.
    const fontNote = pf.unavailable.length
      ? `⚠ ${pf.unavailable.length} typeface${pf.unavailable.length === 1 ? '' : 's'} unavailable (${pf.unavailable.slice(0, 3).map((x) => x.face).join(', ')}${pf.unavailable.length > 3 ? '…' : ''})`
      : '';
    const refusedNote = refused.length
      ? `⚠ ${refused.length} variable writes refused by Figma (${refused[0].name}: ${/^.*?unloaded font "[^"]+"/i.exec(refused[0].reason)?.[0] ?? refused[0].reason.slice(0, 60)})`
      : '';
    // One item per axis and per note, each joined by `, ` (#2177: one line each in the Activity drawer).
    const { summary, lines } = fromClauses([
      // #4474 (owner decision A): a missing weight was found before the first write, so it is said first.
      weightFallbackNote(weightFallbacks),
      // #5355: a brand's font this Figma doesn't have, found before the write too. Warned, never refused.
      ...brandFontGapLines(brandFonts),
      // #5642 (owner decision Q3 A): Figma uses Light's type in Dark.
      darkTypeNote(darkHasOwnType(plans.theme)),
      // #5279 (owner decision A): a mode's or brand's own heading sizes and text spacing stay out of Figma.
      ...typeLeftBehindNotes(typeLeftBehind(plans.theme)),
      `Palette: ${r.paletteTotal} (+${r.paletteCreated})`, `Color: ${r.colorTotal} (+${r.colorCreated})`,   // #4185 B row 3: labels (owner, 2026-11-20)
      `Layout: ${f.collections.length} collections (+${floatCreated})`,   // #4185 B row 3 (DRAFT): words, not abbreviations
      `Styles: ${s.effects.total} effects (+${s.effects.created}, ${s.effects.bound} bound) / ${s.paints.total} gradients (+${s.paints.created}, ${s.paints.bound} stops bound) / ${gs.total} grid styles (+${gs.created})`,
      `Type: ${pf.brandLoaded} fonts, ${fontVarTotal} font variables (+${fontVarCreated}), ${ts.total} text styles (+${ts.created})`,
      `Motion: ${motionTotal} variables (+${motionCreated})`,
      // #4472: the brand layer, and the twins it removed or kept (DRAFT copy, `write-brand.ts`). '' for one brand.
      brandLayerItem(bl), ...brandLayerChangeNotes(bl),
      // #5356 (owner decision A): the old per-collection brand modes, kept and offered to Clean up.
      supersededBrandModesItem(ob),
      // #5642 (owner decision Q4 A): and every other leftover `core` mode, kept and named. Copy DRAFT.
      leftoverCoreModesItem(names.core ?? 'core', lm),
      leftoverCoreModesItem(exec.brand[0]?.name ?? 'brand', lb),
      // #5279: one line where `size` and `control` hold the same ones, as they do unless a person removed one.
      ...(ld.length === 2 && ld[0]!.modes.join() === ld[1]!.modes.join() ? [leftoverCoreModesItem('size and control', ld[0]!.modes)] : ld.map((x) => leftoverCoreModesItem(x.collection, x.modes))),
      // #2857 phase 3: the animation styles, and what they don't carry yet (#4608 review, finding 3). DRAFT copy.
      animationStylesNote(as),
      // Q-MF4 A (#2857): the styles it left alone, a designer's edit kept or a stranger's same-named style. Copy
      // owner-approved 2026-12-07 (#5102). Q-MF3 A: Prism3's styles the brand no longer writes (the travels), left in
      // place; that line owner-approved 2026-12-07.
      ...animationStylesLeftNotes(as),
      // #2412 (Q293 A): the one deletion Apply makes, so it is always said (wording: Q302).
      motionReplacedItem(mv.replaced.length),
      retiredWeightsItem(rw.removed),   // #4474: the other deletion Apply makes, so it is always said
      `${r.bound + f.bound + tv.bound + mv.bound + ts.bound + (bl?.bound ?? 0)} bindings`, misses ? `${misses} misses` : '',
      ...renameNotes, orphanNote, orphanStylesNote, strandedNote, resolvedNote, skippedNote, gridSkippedNote(gs.skipped), fontNote, refusedNote,
      // #1909: what the person chose for the collisions this apply met, when it met any (copy DRAFT, `choiceNote`).
      chose ? choiceNote(chose) ?? '' : '',
      // #2888: the search field's own edge, the same way. Before the field style line, which ends the list.
      searchFieldStyleNote(before, input),
      // #2695 (Q16 A): a field style switch reaches the field sets through Update, so Apply says so.
      fieldStyleNote(before, input),
      // #2887: the tag style reaches the Tag set the same way (copy DRAFT for the owner, tag-style-note.ts).
      tagStyleNote(before, input),
    ].map((x) => [', ', x] as const));
    // Skipped fonts aren't a "failure" (variables still wrote); only true misses flip ok=false. The
    // pill's headline is derived from the COUNTS (see `apply-summary.ts`), never from `summary` — the
    // prose above is edited whenever an axis is added, and re-parsing it would make its wording
    // load-bearing. Only misses and skipped fonts reach the headline; #479's orphan count deliberately
    // does not, because the pill has a 24-char budget and three warning axes will not fit in it. The
    // orphans are still readable — they are in `summary`, which now has somewhere to be shown.
    // The facts behind `summary`, as objects (the agent link; `uiSink` drops them). Every list the prose
    // above caps at three is here whole, keyed by the axis that produced it.
    sink.data({
      ...(handsKept.length ? { kept: handsKept } : {}),   // #678: the sentence names three
      apply: {
        misses: { color: r.misses, float: f.misses, fontVars: tv.misses, motion: mv.misses, textStyles: ts.misses, styles: s.misses, animationStyles: as.misses, ...(bl ? { brand: bl.misses } : {}), refused },
        counts: {
          palette: { total: r.paletteTotal, created: r.paletteCreated }, color: { total: r.colorTotal, created: r.colorCreated },
          floatCollections: f.collections.length, floatCreated,
          effects: { total: s.effects.total, created: s.effects.created, bound: s.effects.bound },
          gradients: { total: s.paints.total, created: s.paints.created, stopsBound: s.paints.bound },
          gridStyles: { total: gs.total, created: gs.created, renamed: gs.renamed, skipped: gs.skipped },
          animationStyles: { written: as.written, total: as.total, created: as.created, ...(as.renamed ? { renamed: as.renamed } : {}), entries: as.entries, bound: as.bound, ...(as.skipped ? { skipped: as.skipped } : {}), ...(as.listed !== undefined ? { listed: as.listed } : {}), ...(as.kept?.length ? { kept: as.kept } : {}), ...(as.theirs?.length ? { theirs: as.theirs } : {}), ...(as.noLongerWritten?.length ? { noLongerWritten: as.noLongerWritten } : {}), ...(as.travelOnly?.length ? { travelOnly: as.travelOnly } : {}), ...(as.drawOnly?.length ? { drawOnly: as.drawOnly } : {}) },
          fontsLoaded: pf.brandLoaded, fontVars: { total: fontVarTotal, created: fontVarCreated },
          motion: { total: motionTotal, created: motionCreated, replaced: mv.replaced },
          textStyles: { total: ts.total, created: ts.created }, bindings: r.bound + f.bound + tv.bound + mv.bound + ts.bound + (bl?.bound ?? 0),
          ...(bl ? { brand: { brands: bl.brands, total: bl.total, created: bl.created, removed: bl.removed, kept: bl.kept } } : {}),
        },
        orphans: allOrphans, orphanStyles: orphanStyleGroups, stranded,
        renames: { migrated, refused: migRefused, mapRefusals: mig.refusals },
        textStylesSkipped: ts.skipped, fontsUnavailable: pf.unavailable, resolvedStyles: ts.resolvedStyles,
        weightFallbacks, retiredWeights: rw, ...(brandFonts.length ? { brandFonts } : {}),
      },
    });
    const added = {
      variables: r.paletteCreated + r.colorCreated + floatCreated + fontVarCreated + motionCreated + (bl?.created ?? 0),
      styles: ts.created + s.effects.created + s.paints.created + gs.created + as.created,
    };
    postVerdict({ type: 'apply-result', ok: misses === 0, headline: applyHeadline(misses, ts.skipped.length), summary, lines, added, ...(sink === uiSink ? { modes: 'written' as const } : {}), ...(details.kept.length || handsKept.length ? { kept: [keptValuesNote(handsKept), lowNote, keptDetailsNote(details.kept)].filter(Boolean).join('. ') } : {}) }, sink);
  } catch (e) {
    if (e instanceof ThemeStop) {
      if (e.refusal) sink.data({ refusals: [e.refusal], ...(e.changed.length ? { changed: e.changed } : {}) });
      postVerdict({ type: 'apply-result', ok: false, declined: true, headline: '✗ not applied', summary: e.line, lines: [e.line], ...(e.verdict ? { brandMoved: e.verdict } : {}) }, sink);
      return;
    }
    if (began && holdsInput(figma.root, input)) brandWatch.knows(markOf(input));   // #6739: saved before it threw
    // #6009: a write that got part-way knows what it set so far. The saved brand may be either one by now.
    // #7097: an agent's too, so its next try isn't refused over its own. The panel isn't told of that, so its next write asks.
    if (began?.hands) handsLeft = [...handsLeft, ...placesOf(began)];
    if (began && (sink !== uiSink || fileSeen)) { const mark = brandMark(figma.root).mark === markOf(input) ? markOf(input) : sink === uiSink ? fileSeen!.mark : from; fileWritten = { mark, values: began.values(), coming: mark === markOf(input) ? '' : wordFor(markOf(input)), data: themeData(figma.root), sure: true }; if (sink === uiSink && !undone) fileSeen = fileWritten; }
    // #3697 H4 (D3703.1 B): the class, then the host's message; Report a problem keeps only the class.
    const failure = `write failed: ${failureDetail(e)}`;
    postVerdict({ type: 'apply-result', ok: false, headline: APPLY_FAILED_HEADLINE, summary: failure, lines: [failure], ...(began && sink === uiSink ? { modes: 'part' as const } : {}) }, sink);
  }
};

/**
 * OPT-IN PRUNE (#1521, extended to modes + all four style kinds in #1570) — remove the styles, modes,
 * variables and collections the current config no longer emits.
 *
 * #1570 widened the scope because a config that SHRINKS leaves drift the original three arms could not
 * see: reducing `layout.breakpoints` from 6 to 2 strands four `layout` modes and four grid styles (`xs`, `lg`, …),
 * and neither had any cleanup path. The modes arm is also the only way the collection's DEFAULT mode
 * becomes the plan's first again — Figma has no reorder API, so the stale leading modes have to go.
 *
 * The delete #479 / #1152 deliberately refused to do on a normal apply, done here because the designer
 * asked for it and, on `confirm`, saw the count first. It builds the SAME plans `applyTheme` builds
 * (so "stale" means exactly "not in the plan this brand emits"), reads the file once, and hands both to
 * the pure `computePrunePlan` — which reuses `orphansOf` / `strandedCollections` and adds the namespace
 * guard that keeps a hand-added item safe (see `prune-figma.ts`).
 *
 * `confirm: false` PREVIEWS — computes and posts the count + review text, deletes nothing.
 * `confirm: true` DELETES — recomputes from a fresh read (not from the preview's list, so the delete
 * acts on the file's current orphan set) and runs `applyPrunePlan`.
 *
 * WHICH BRAND DEFINES "STALE" (#5262, owner decision (b), 2026-12-11): the brand the FILE holds, as Apply Theme stored
 * it (`restoreInput`), never the one posted with the request (`input`, the brand open in the panel). The panel's brand
 * may not be applied yet; judged against it, Clean up listed as "no longer written" what the file's own brand still
 * writes (the template's `display/*\/default` styles, under a panel whose heading weights differed), and applying the
 * panel's brand, as the old refusal advised, would have made the deletion real. What the next Theme run would change is
 * the Queue's job. `input` stays in the message (the agent link's `prune` takes it) and is not read here. A file that
 * holds no brand, or one this build can't read, has nothing to judge against: nothing is listed and nothing removed.
 *
 * THE CONFIRM'S GUARDS (#3697 R6, H2), in order, before the first removal: the confirm must echo the `previewHash` its
 * preview returned, and a fresh read must give the same plan; and a named version is saved, or nothing is removed.
 * (R6's first guard, that the file hold `input`, held only while the plan came from `input`; it is gone with #5262,
 * since the plan is the file's own brand, and a brand changed by a Theme run since the preview changes the hash.)
 * Each removal is then tried on its own, and `counts` runs in place, so a throw past the first removal reports what
 * was removed, not 0.
 *
 * Never flips into `applyTheme`'s path and writes nothing but deletes: a prune only removes.
 */
const prune = async (confirm: boolean, previewHash: string | null, hold: PruneHold, sink: ActionSink): Promise<void> => {
  const counts = emptyPruneResult();
  let removing = false;
  // #5262: the brand the file holds, read first; none, or one this build can't read, judges nothing.
  let held: BrandInput | null;
  try { held = restoreInput(figma.root); } catch { sink.post({ type: 'prune-result', ok: false, applied: false, count: 0, summary: PRUNE_COPY.unreadableBrand }); return; }
  if (!held) { sink.post({ type: 'prune-result', ok: false, applied: false, count: 0, summary: PRUNE_COPY.noBrand }); return; }
  // Q-HC2: a custom mode renamed at load is still in the file under its old name until Theme writes, and is not stale.
  const renames = pendingModeRenames(figma.root);
  try {
    // The plans, exactly as `applyTheme` builds them (`themePlans`) — the plan is what defines "stale". No write. Since
    // #4472 the same call, so a two-brand file's `brand` collection and its regrouped modes are planned here too: built
    // apart, a brand's internal modes would read as planned and the layer as stranded.
    const themed = themePlans(held);
    const { theme, colorFiles, colorPlan: wp, floatPlan, fontPlan, motionPlan, brandPlan, textPlan, stylesPlan, gridPlan } = themed;
    const sought = new Set(modeNamesIn(themed));
    const cols = (await figma.variables.getLocalVariableCollectionsAsync()).map((c) => asWritten(c, sought));   // #7104
    const styles = await localStyles();
    // #5642: a mode an earlier version wrote on `color` is still the file's only copy until Theme moves it into `brand`.
    const unmoved = withOldNames(unmovedModesOf(theme, cols.find((c) => c.name === brandPlan[0]?.name)?.modes.map((m) => m.name) ?? []), renames);
    // `motion` (#2412) — out of the FLOAT plan, so it must be named here or Prune reads the collection as stranded.
    const varPlans = [...fontPlan, ...motionPlan, ...brandPlan];
    const plannedVariables = plannedVariableNamesOf({ colorPlan: wp, floatPlan, fontPlan, motionPlan, brandPlan });
    // Spelled with `$collection` / `plan.name` (what Figma holds), not the axis labels the orphan report
    // uses — the same set `applyTheme` assembles for its stranded-collection report.
    const plannedCollections = [
      colorFiles.palette.$collection,
      ...colorFiles.color.map((c) => c.$collection),
      ...floatPlan.map((p) => p.name),
      ...varPlans.map((p) => p.name),
    ];
    // The three non-text style surfaces (#1570) — the same builders `applyTheme` writes through, so
    // "stale" means the same thing for a grid style as it does for a variable.
    const plannedStyles = {
      text: textPlan.map((r) => r.name),
      effect: [...withOldNames(stylesPlan.effects.map((r) => r.name), renames), ...styles.effect.map((s) => (typeof s === 'string' ? s : s.name)).filter((n) => unmoved.some((m) => n.startsWith(`shadow-${m}/`)))],
      paint: stylesPlan.paints.map((r) => r.name),
      grid: gridPlan.map((r) => r.name),
    };
    // Every plan's mode declaration, per collection — UNIONED by `computePrunePlan`, which is why each
    // executor's entry is listed separately rather than merged here. `core` is written by three passes and
    // the font pass can declare modes the float pass does not; a merge that lost one would offer that
    // pass's modes for deletion. The colour collection's name comes from the emission (`$collection`), not
    // from a literal, for the reason #1089 fixed twice in this file: the label must come from something
    // that knows.
    const plannedModes = [
      ...[...new Set(colorFiles.color.map((c) => c.$collection))].map((collection) => ({ collection, modes: wp.color.modes })),
      ...floatPlan.map((p) => ({ collection: p.name, modes: p.modes })),
      ...varPlans.map((p) => ({ collection: p.name, modes: p.modes })),
    ].map((p) => ({ ...p, modes: [...withOldNames(p.modes, renames), ...unmoved] }));
    // The brand root every emitted variable carries — read positionally off any planned name (#1097), so
    // no prefix is spelled here. Empty (no planned vars) disables the namespace guard, which prunes nothing.
    const root = rootOf(plannedVariables[0] ?? '');

    const vars = await figma.variables.getLocalVariablesAsync();
    const namesByCollectionId = new Map<string, string[]>();
    for (const c of cols) namesByCollectionId.set(c.id, []);
    for (const v of vars) namesByCollectionId.get(v.variableCollectionId)?.push(v.name);
    const snapshot: PruneInput = {
      collections: cols.map((c) => ({
        name: c.name,
        variableNames: namesByCollectionId.get(c.id) ?? [],
        // `modeId` as well as `name`: #1570 left files holding two modes called `sm`, and only the id
        // distinguishes the reachable one from the ghost.
        modes: c.modes.map((m) => ({ modeId: m.modeId, name: m.name })),
        // The engine's own mode provenance (#1581), read off the collection where `stampOwnedModes` wrote
        // it. Without this the mode arm judges by name alone and a designer's hand-added mode is offered
        // for deletion — the residual #1570 shipped with.
        ownedModeIds: ownedModeIds(c),
      })),
      // `description` as well as `name` (#1577): the engine writes one on every style it emits, so it is
      // what recognizes a style a designer RENAMED out of the plan's group. Reduced to plain data here
      // rather than passed as live nodes, so `computePrunePlan` stays pure over a snapshot.
      styles,
      plannedVariables,
      plannedCollections,
      plannedStyles,
      plannedModes,
      root,
    };
    // A PINNED STALE MODE IS KEPT (#5356 for the old brand modes, owner decision A; #5360 for every stale mode, owner
    // decision 2026-12-14): a mode the plan would offer is kept, named, while a layer still pins it, since removing it
    // drops the pin. The plan is read once with no pins to find the modes it offers; only those are looked for, so a
    // file with no stale mode reads no pins. Pages load first so the pins (and the furniture below) are read file-wide.
    const brands = oldModeNamesOf(theme, brandPlan[0]?.modes.slice(1) ?? []);
    const first = computePrunePlan({ ...snapshot, brands });
    const idOf = new Map(cols.map((c) => [c.name, c.id] as const));
    const wanted = first.modes.flatMap((g) => g.modes.map((m) => ({ collection: g.collection, collectionId: idOf.get(g.collection) ?? '', modeId: m.modeId })));
    await loadPagesYielding();
    const modesInUse = wanted.length
      ? modesInUseOf(figma.root.findAll((n) => Object.keys((n as { explicitVariableModes?: object }).explicitVariableModes ?? {}).length > 0) as unknown as ModePinNode[], wanted)
      : [];
    // #4472: and what a kept mode still shows, such as a removed brand's colors, stays with it.
    const plan = modesInUse.length || first.styles.length ? keepUsedByKeptModes(computePrunePlan({ ...snapshot, brands, modesInUse, styles: await withStyleUse(styles, first.styles) }), cols, vars) : first;
    // THE CANVAS FURNITURE (#2406, #2188): labels and backdrops whose set is gone, whose def the pilot no longer
    // covers, or whose set moved to another parent and left them behind (#2485, Q294 A). Found by their tag,
    // file-wide; furniture beside its live set is the build's to redraw, never prune's.
    const tagged = (figma.root.findAllWithCriteria({ types: ['INSTANCE'], sharedPluginData: { namespace: FURNITURE_NS, keys: [FURNITURE_KEY] } }) as readonly InstanceNode[])
      .map((node) => ({ node, tag: readTag(node as unknown as XNode), parent: parentIdOf(node) }))
      .filter((x): x is { node: InstanceNode; tag: FurnitureTag; parent: string } => x.tag !== null);
    /** Each live set's parent id, by set id; a set not in the file has no entry. */
    const liveSets = new Map<string, string>();
    const checked = new Set<string>();
    for (const t of tagged) {
      if (checked.has(t.tag.set)) continue;
      checked.add(t.tag.set);
      const n = t.tag.set ? await figma.getNodeByIdAsync(t.tag.set) : null;
      if (n && n.type === 'COMPONENT_SET' && !n.removed) liveSets.set(t.tag.set, parentIdOf(n));
    }
    const setParent = (id: string): string | null => liveSets.get(id) ?? null;
    const staleFurn = staleFurniture(tagged, setParent);
    const furnText = (applied: boolean, n: number): string => {
      const t = furniturePruneText(n, applied);
      return t ? ` ${t}` : '';
    };
    // THE EMPTY FORMER PAGES (#5392, owner decision 2026-12-17): a page a move left with nothing on it, or only its own
    // header, offered as removable. In the hash by name, so a page emptied or filled since the check moves it.
    const emptyPages = emptyFormerPages(figma.root.children);
    const pagesText = (applied: boolean, pages: readonly string[]): string => {
      const t = formerPagesPruneText(pages, applied);
      return t ? ` ${t}` : '';
    };

    // #6140, #6415: what may be somebody's, read again for the delete, so an item published or copied since is kept too.
    const liveStyles: Record<string, () => Promise<BaseStyle[]>> = { text: () => figma.getLocalTextStylesAsync(), effect: () => figma.getLocalEffectStylesAsync(), paint: () => figma.getLocalPaintStylesAsync(), grid: () => figma.getLocalGridStylesAsync() };
    const why = { ...pagesWhy(emptyPages), ...await pruneWhy(plan, styles, plannedStyles, async (of, name, kind) => {
      try {
        const l: readonly { getPublishStatusAsync(): Promise<string> }[] = of === 'style' ? (await liveStyles[kind!]()).filter((s) => s.name === name) : cols.filter((c) => c.name === name);
        const got = await Promise.all(l.map((x) => x.getPublishStatusAsync()));
        return got.find((s) => s !== 'UNPUBLISHED') ?? got[0] ?? null;
      } catch { return null; }
    }) };
    const hash = prunePreviewHashOf(plan, [...staleFurn.map((f) => f.node.id), ...emptyPages.map((p) => `page:${p}`),
      // A reason that changed since the check, such as an item published after it, is one the person never saw.
      ...Object.entries(why).map(([k, y]) => `why:${k}:${y.w}`)]);
    sink.data({ prunePlan: plan, staleFurniture: staleFurn.map((f) => ({ id: f.node.id, ...f.tag })), emptyPages, previewHash: hash });
    if (!confirm) {
      const n = prunePlanCount(plan);
      const lead = n === 0 && staleFurn.length ? furniturePruneText(staleFurn.length, false) + keptNote(plan) : prunePreviewSummary(plan, brands) + furnText(false, staleFurn.length);
      // Pages alone: their sentence alone, not the empty plan's.
      const summary = n === 0 && !staleFurn.length && emptyPages.length ? formerPagesPruneText(emptyPages, false) + keptNote(plan) : lead + pagesText(false, emptyPages);
      // #4878: and the same items by kind, for Clean up's rows.
      const kinds = collectionValueKinds(cols, vars);
      const kept = [keptBrandModesNote(plan).trim(), ...keptStyleLines(plan)].filter(Boolean);
      const groups: PruneGroups = {
        styles: plan.styles.map((g) => ({ kind: g.kind, names: g.names, renamed: g.byProvenance })),
        variables: plan.variables.map((g) => ({ collection: g.collection, names: g.names })),
        modes: plan.modes.map((g) => ({ collection: g.collection, names: g.modes.map((m) => m.name) })),
        collections: plan.collections,
        furniture: staleFurn.map((f) => f.tag.def),
        // #5198 slice 4: a stranded collection's variables, for its read-only slide-over; and which collections hold a
        // color, for the row's tile. #5381: and which hold only strings or only booleans, for theirs.
        collectionVars: plan.collections.map((c) => ({ collection: c, names: snapshot.collections.find((x) => x.name === c)?.variableNames ?? [] })),
        colorCollections: kinds.color, stringCollections: kinds.string, booleanCollections: kinds.boolean,
        pages: emptyPages, why,
        // #6010: what was kept because layers use it, one line each: the tab lists rows, not the summary.
        ...(kept.length ? { kept } : {}),
      };
      sink.post({ type: 'prune-result', ok: true, applied: false, count: n + staleFurn.length + emptyPages.length, summary, previewHash: hash, groups });
      return;
    }
    const refusal = pruneConfirmRefusal({ previewHash: previewHash ?? '', currentHash: hash });
    if (refusal) { sink.post({ type: 'prune-result', ok: false, applied: false, count: 0, summary: refusal }); return; }
    // An agent's confirm sends no hold, and so ticks none of them: a person does, in the panel, which is why only the agent's
    // result names what stayed.
    const asked = holdWith(hold, plan, why, emptyPages);
    const keptNow = sink !== uiSink && asked.kept.length ? ` ${PRUNE_COPY.keptAsks(asked.kept)}` : '';
    try { await saveVersion(figma, { run: 'prune' }); }
    catch (e) { sink.post({ type: 'prune-result', ok: false, applied: false, count: 0, summary: PRUNE_COPY.noVersion(failureDetail(e)) }); return; }
    removing = true;

    const pruneApi: PruneApi = {
      getLocalVariableCollectionsAsync: () => figma.variables.getLocalVariableCollectionsAsync(),
      getLocalVariablesAsync: () => figma.variables.getLocalVariablesAsync(),
      getLocalTextStylesAsync: () => figma.getLocalTextStylesAsync(),
      getLocalEffectStylesAsync: () => figma.getLocalEffectStylesAsync(),
      getLocalPaintStylesAsync: () => figma.getLocalPaintStylesAsync(),
      getLocalGridStylesAsync: () => figma.getLocalGridStylesAsync(),
    };
    // #5198 slice 4: the rows Clean up held stay. The hash above is the whole preview's, so a hold never reads as a moved
    // file; what is held is taken out of the plan after it, and the held sets' furniture out of the nodes offered.
    const res = await applyPrunePlan(holdPrunePlan(plan, asked.hold), pruneApi, counts);
    const heldFurn = new Set(hold.furniture ?? []);
    const furnRemoved = pruneFurniture(tagged.filter((t) => !heldFurn.has(t.tag.def)).map((t) => t.node as unknown as XNode), setParent, counts.failed);
    // #5392: last, each page read again as it goes; the page open in Figma stays, named.
    const pages = removeEmptyFormerPages(figma.root.children, figma.currentPage, asked.hold.pages ?? []);
    const removed = res.variables + res.collections + res.modes + res.styles;
    sink.data({ pruneApplied: { ...res, furniture: furnRemoved, pages: pages.removed } });
    // With no variable, style or mode removed or failed, the furniture and the pages speak alone, as the furniture did
    // before #5392; with none of those either, what was kept (#6140), or the plan's own "Nothing removed".
    const pageDid = pages.removed.length + pages.open.length + pages.failed.length > 0;
    const quiet = removed === 0 && !res.failed.length && !res.misses.length && (furnRemoved > 0 || pageDid || keptNow !== '');
    const lead = quiet ? (furnRemoved ? furniturePruneText(furnRemoved, true) : '') : pruneAppliedSummary(res) + furnText(true, furnRemoved);
    const pageText = [formerPagesPruneText(pages.removed, true), formerPageOpenText(pages.open), pages.failed.length ? PRUNE_COPY.failed(pages.failed.length) : '']
      .filter(Boolean).join(' ');
    // #5356: an old brand mode kept because a layer pins it is said after the removal too, so the run log holds it.
    const summary = ([lead, pageText].filter(Boolean).join(' ') + keptNote(plan) + keptNow).trim();
    sink.post({ type: 'prune-result', ok: res.misses.length === 0 && res.failed.length === 0 && pages.failed.length === 0, applied: true, count: removed + furnRemoved + pages.removed.length, summary });
  } catch (e) {
    // A thrown prune reports rather than crashing the UI — same posture as `applyTheme`'s catch. Once removals began,
    // with the running counts (#3697 R6): a half-pruned file never reads as 0 removed.
    const why = failureDetail(e);   // #3697 H4: as `applyTheme`'s
    if (!removing) { sink.post({ type: 'prune-result', ok: false, applied: false, count: 0, summary: `Clean up failed: ${failureDetail(e)}` }); return; }
    sink.data({ pruneApplied: counts });
    sink.post({ type: 'prune-result', ok: false, applied: true, count: counts.variables + counts.collections + counts.modes + counts.styles, summary: PRUNE_COPY.stopped(counts, why) });
  }
};

// `SWAP_TARGET` — the component set's placeholder swap target — lives in `build-deps.ts` since #111, so the
// MCP paste runner projects every def with the same nomination this action does. Its rationale moved with it.

/**
 * Materialise the Button COMPONENT SET into this file (#483) — the component tier's write action.
 *
 * ITS OWN ACTION, NOT PART OF `applyTheme` (#652): a theme apply writes variables and is something a
 * designer runs after every knob change, where this writes hundreds of nodes onto the canvas. The set
 * also binds the variables by NAME, so `applyTheme` has to have run against this file first — a build
 * into an unthemed file resolves nothing and reports every binding as a miss, which is the honest
 * outcome rather than a guard.
 *
 * SCOPE IS THE FULL SET THE DEF MODELS — every variant `figmaProperties` declares (648 for Button:
 * 3 intent × 3 appearance × 3 size × 6 state × 2 leading × 2 trailing). Deliberately not filtered
 * here: `applyComponentPlan` takes `AnatomyPlan[]`, so scope is entirely which plans reach it, and an
 * axis filter would be a curation taxonomy nobody has chosen. If a smaller default is wanted, this line
 * is where it goes — nothing downstream needs to change.
 *
 * ONE DEF PER CALL, NAMED BY THE CALLER — and still not a catalogue loop (#804). The reason a loop was
 * refused stands unchanged and is worth restating, because this change could be mistaken for it: a loop
 * would throw on whichever defs are missing either half of what materialising takes, and it would make
 * the cheap 4-member run cost every member in the catalogue, so nobody could build one def to look at
 * it. What #804 adds is a caller naming WHICH def, which is the opposite of building all of them.
 *
 * Materialising a def takes two things, which `docs/38` §2 names in the vocabulary this comment
 * borrows so a reader moving between the design record and here is not translating: an `anatomy` block
 * (`figmaAnatomyPlan` throws without one) **and** a `figmaProperties` block declaring which axes the
 * set spans (`figmaAnatomySet` throws without that). **An `anatomy` block is necessary and not
 * sufficient** — `focus-ring` carries one and still cannot be built, because declaring its axes would
 * validate cleanly and throw at projection.
 *
 * **The count is not written here on purpose.** The claim this replaced was *"Button is the only def in
 * the catalogue that has one"* — true when written, false since #734 and #741, and it rotted silently
 * because a count in a comment has an expiry date that nothing checks. Restating it as a newer count
 * would rot on the same schedule. For today's numbers read `componentDefs` (#742), which is a real set
 * that `typecheck-components.ts` asserts holds exactly the defs git tracks — or `docs/38` §2's census
 * row, which carries its own **was** column. `buildableDefs` below derives the answer by ASKING the
 * projector rather than by carrying a list, for the same reason.
 *
 * WHAT MADE THIS ACTION BUTTON-SHAPED, AND WHERE EACH OF THOSE THREE THINGS WENT. The claim this
 * replaced named them: *"this action's contract is Button's 648-member set: `SWAP_TARGET`, the progress
 * calibration below, and #483's whole scope."* Each was checked against a real projection rather than
 * reasoned about, because "add a field" would otherwise understate the change by three things:
 *
 *   • `SWAP_TARGET` — GENERALIZES UNCHANGED, and it turns out to be inert where a def has no swap parts.
 *     Measured: `figmaAnatomySet(fieldLabel, { swapTarget: SWAP_TARGET })` and
 *     `figmaAnatomySet(fieldLabel, {})` produce identical plans and identical set properties, because
 *     the option is only read where a part declares `nesting: { kind: 'swap' }` (`anatomy-figma.ts:685`).
 *     Button's 648 plans carry 702 swap nodes, IconButton's 162 carry 162, `icon` and `field-label` carry
 *     none. So it is passed unconditionally and the def decides whether it means anything — no
 *     per-def branch, and nothing for a caller with no icon placeholder to nominate.
 *   • THE PROGRESS CALIBRATION — GENERALIZES, because it was already derived rather than declared.
 *     `CHUNK` is a members-per-chunk constant, and `build-telemetry.ts` computes every figure it prints
 *     from the reports themselves (`p.total`, `totalMs / s.members`). Verified at 4 members: the per-phase
 *     rows, the per-member cost, the worst-chunk frame count and the "UNREACHABLE by CHUNK alone" warning
 *     all still read correctly. The one thing that does NOT transfer is the *prose* quoting 105s and
 *     1m10s, which is a measurement OF Button — so it moves into a per-def estimate in the UI rather than
 *     being restated for every def (see `apps/studio/src/main.ts`).
 *   • #483's SCOPE — STAYS EXACTLY WHAT IT WAS: the full set the def models, every variant
 *     `figmaProperties` declares. Nothing here filters, and `messages.ts` records why an axis filter is
 *     still not a field on the message even though the def now is.
 *
 * The global `figma` satisfies `ComponentsApi` wholesale, so this call site is what proves that port on
 * every typecheck — the same way the three sibling lanes are proven, and what retired
 * `write-components.ts`'s hand-written `PortHolds` assertion.
 *
 * IT REPORTS PROGRESS AS IT GOES (#684), which is only possible because the executor now yields — a
 * message posted from inside a loop that never returns to the event loop is queued, not delivered, so
 * before the chunking this function had nothing to report and no moment to report it in. `onProgress`
 * fires at every chunk boundary; the terminal `component-result` still lands exactly once, at the end.
 */
/** A component as Docs' choices name it: its family's lead. */
const leadOfFamily = (id: string): string => panelFamily(id)?.lead ?? id;
/** #5510: EVERY SET A BRAND CAN HAVE IN A FILE (`catalog.ts`), its right-to-left ones worked out once a brand and kept, since
 *  a read, its recounts and a run each ask. A brand with none is not kept: its catalog is the registry, at no cost. */
let rtlSetsMemo: { key: string; cat: Catalog } | null = null;
const setsOf = (input: BrandInput | null): Catalog => {
  if (!input?.rtlComponents?.length) return setsFor(input);
  const key = JSON.stringify(input);
  if (rtlSetsMemo?.key !== key) rtlSetsMemo = { key, cat: setsFor(input) };
  return rtlSetsMemo.cat;
};
/** Whether a catalog has a component right to left, for its usage panel's line (Q-RC10 A). */
const hasRtl = (cat: Catalog) => (id: string): boolean | undefined => (cat.script ? !!cat.find(`rtl/${id}`) : undefined);
const unknownSet = (id: string, cat: Catalog): string => `no component def with id '${id}' — this build knows ${cat.defs.map((d) => d.id).join(', ')}`;
/** The right-to-left sets the file holds that this brand doesn't list (owner decision L8 A): kept as they are, and never
 *  updated. Named with the sets whose updates are off. */
const unlistedIn = (present: readonly string[], cat: Catalog): Record<string, 'list'> =>
  Object.fromEntries(present.filter((id) => isRtlName(id) && !cat.find(id)).map((id) => [id, 'list' as const]));
const buildComponents = async (defId: string | undefined, sink: ActionSink): Promise<void> => {
  // #4476, #724: the build's one hand-back, for its page loads and every set it builds: taken once `PACE_MS` of work has
  // run, and spaced out while a hidden window throttles it, which its readings then say (`throttled`).
  const hand = handBack();
  // EXACTLY ONE VERDICT PER BUILD, and this flag exists because #908's reordering is what made a second one
  // possible. The success verdict now posts BEFORE the console telemetry, so a throw in the telemetry tail
  // would reach the catch below and overwrite a correct "built" verdict with "apply failed" — reporting a
  // successful build as a failure because a diagnostic could not be formatted. Cheap to prevent, and the
  // invariant is one #870 depends on: a designer reads the last verdict rendered.
  let verdictPosted = false;
  try {
    // ABSENT MEANS BUTTON, which is #483's contract preserved rather than a default chosen here: a UI
    // older than #804 posts no `def`, and it must keep building the thing its own control names.
    // The file's brand, read ONCE for the run: the sets it can have (`catalog.ts`), and what each is drawn from.
    const { input: brandInput, refused: badBrand } = brandToBuild();
    const cat = setsOf(brandInput);
    const def = defId === undefined ? button : cat.find(defId);
    // A right-to-left set of a brand that can't be used isn't unknown: its brand is what's wrong (#6076).
    if (!def && badBrand && isRtlName(defId!)) return refuseBrand(badBrand, sink, defId);
    if (!def) {
      // A FAILED RESULT, NOT A THROW. The UI offers only ids it derived from `componentDefs`, so an id
      // that misses means the two sides disagree about the catalogue — which the designer has to be told,
      // because the alternative is a pill that stays at "Building…" forever. Named ids in the message so
      // the disagreement is diagnosable from the pill alone.
      // "this build knows …" was already the sentence here, and until #836 nothing said WHICH build that
      // was — the disagreement is between two bundles, so naming only one side of it is half a diagnosis.
      sink.data({ build: { def: defId, known: cat.defs.map((d) => d.id) } });
      const unknown = unknownSet(defId!, cat);
      postVerdict({ type: 'component-result', ok: false, declined: true, completed: false, headline: '✗ unknown def', summary: unknown, lines: [unknown], causes: [runCause('✗ unknown def', unknown)] }, sink);
      return;
    }
    // REFUSED BY DECLARATION (#869) — the def's own `notStandalone`, quoted verbatim as the summary.
    //
    // Sited HERE rather than only in the picker, and for the same reason the unknown-def path above is: a
    // UI older than this build offers whatever its own catalogue held, so a refusal that lived only in the
    // picker would be advice, not a floor. It reads a FIELD rather than judging the plan, which is the
    // whole design — `focus-ring` projects 2 members with 0 binding errors and nothing throws, so every
    // signal available at this line says the build is fine. What it produced was a 100×100 default frame
    // with the correct token at 1px: an output that reads as a success, which is worse than an error.
    //
    // A FAILED RESULT, matching the path above, so it reaches the verdict line #870 fixed. A throw here
    // would land in the outer `catch` and report as a build error, which would be a lie about the cause.
    // The reason is the def's string unedited: whoever declared the ceiling wrote the sentence for this
    // moment, and paraphrasing it here would be a second copy to keep true.
    if (def.figmaProperties?.notStandalone) {
      const why = def.figmaProperties.notStandalone;
      postVerdict({ type: 'component-result', ok: false, declined: true, completed: false, headline: '✗ not buildable on its own', summary: why, lines: [why], causes: [cause('bad', def.id, CAUSE_WHAT.failed, [why])] }, sink);
      return;
    }
    // #6076: a brand that can't be used is refused before anything is written.
    if (badBrand) return refuseBrand(badBrand, sink, def.id);
    // A RIGHT-TO-LEFT SET WAITS FOR THEME (#5510, owner decision Q-RC11 A): it is measured in the file's own Arabic type, so
    // a file with none yet gets no set rather than one measured wrong. Nothing is written, and a queued set stays queued.
    const script = cat.scriptMode(def.id);
    const notBuilt = (why: string): void => postVerdict({ type: 'component-result', ok: false, declined: true, completed: false, headline: `✗ ${def.name} not built`, summary: `${why}.`, lines: [`${why}.`], causes: [cause('bad', def.id, CAUSE_WHAT.failed, [`${why}.`])] }, sink);
    if (script && !await hasScriptMode(figma, script)) return notBuilt(WAITS_FOR_THEME);
    // `controlShape` (#1163) and weight availability (#1605) are BRAND levers, so they enter in the catalog — where the
    // plugin knows the brand — by materializing the def BEFORE projection, which is what keeps
    // `figmaAnatomySet` itself brand-agnostic (`materializeForBrand`, `brand-def.ts`). Both come from the SAME
    // persisted `BrandInput` the knobs rehydrate from (`brandToBuild`, above), so a pill-built button and
    // a Ref Legacy-built field-label match the brand the file carries. No persisted brand is `null` — the
    // identity on both levers, so a themeless file builds byte-identically to before.
    // PAGE-AWARE PLACEMENT (#1554) — resolve (creating if absent) the `↳ <family>` section page this def
    // belongs on, and build the set THERE instead of `figma.currentPage`. `resolveComponentPage` returns
    // null for a def the taxonomy does not map, in which case `targetPage` stays undefined and the executor
    // falls back to `currentPage` — the pre-#1554 behaviour. Wrapped in an adapter typed as `CompPageTarget`
    // so the page's `unknown`-typed `appendChild`/`findOne` meet the executor's `CompNode` port without a
    // variance fight (the same reason the port declares `currentPage` structurally). The view is switched to
    // the page too, so a designer lands on the set they just built rather than watching an empty current page.
    // ONE DEF'S BUILD, as a function since #1633: the def asked for AND each missing dependency it nests go
    // through exactly this, so a dependency lands with the same brand and on the same page it would had the
    // designer built it by hand. `reports` is the caller's — the dependencies get their own, so the
    // telemetry printed at the end is the parent's run alone.
    const planCache = new Map<string, AnatomyPlan[]>();
    // `SWAP_TARGET` PASSED UNCONDITIONALLY, because it is inert where a def has no swap parts — measured,
    // see the header. A per-def branch here would be a branch on a distinction the projector already makes.
    // Memoized: the dependency walk projects the parent too, and Button's 648 plans are worth projecting once.
    const project = (target: ComponentDef) => {
      let plans = planCache.get(target.id);
      if (!plans) planCache.set(target.id, plans = cat.project(target));
      return plans;
    };
    // THE PAGE HEADER (2026-09-27) — one `_Section-header` instance per component page, placed after the
    // set lands so it can be measured against the content (`page-header.ts`). One entry per page this run
    // built onto, dependencies included, so a skip (no `_Section-header` in the file) reaches the verdict.
    const headers: PageHeaderOutcome[] = [];
    // THE CANVAS FURNITURE (#2406, #2188), one entry per piloted set this run built, dependencies included.
    const furniture: FurnitureOutcome[] = [];
    // #5510: what lay over each page's right-to-left row before this run wrote there, which the row isn't moved off.
    const stood = new Map<string, Stood>();
    const placeHeader = async (page: HeaderPage, defId: string): Promise<void> => {
      // The page's header, or a block's own on a shared page (#3172).
      const header = headerOver(defId, page.name, componentDefs, stood.get(page.name));
      if (!header) return;
      // CAUGHT HERE, never rethrown: the set is already built, and a header is labeling, not the build.
      try { headers.push(await header.label(figma, page)); }
      catch (e) { headers.push({ page: page.name, status: 'failed', message: (e as Error)?.message ?? String(e) }); }
    };
    // #1750 — HEADERS ARE PLACED ONCE THE RUN'S BUILDS ARE DONE, not after each one (`labelAfterBuilds`,
    // `build-deps.ts`, which says why). `landed` records a page after its build RETURNS, keyed by page name (how
    // `resolveComponentPage` finds a page); the first def wins, since every def on a page reads the same copy.
    type Landed = (key: string, page: { page: HeaderPage; defId: string }) => void;
    const usage = await panelsAddedNow();
    // #6186: each declared font fallback that landed, one line per set, part and face, as Update file says it (#4068).
    const fontLines: string[] = [];
    // #6139: what somebody changed on each set while it was built.
    const during: { id: string; m: ComponentApplyResult['meanwhile'] }[] = [];
    // #6121: the run's own way to ask for a font, handed to the executor in place of the host's: once per face over every set
    // it builds, where each text of each variant asked again. A face Figma refuses is asked for again, so each text still says so.
    const once = facade(figma, { loadFontAsync: fontLoader(figma) });
    let firstPageGone = false;
    const movedIn = new Map<string, number>();
    const buildOne = async (target: ComponentDef, reports: ComponentProgress[], landed: Landed) => {
      // A right-to-left set goes on its component's page (#5510).
      const page = await resolveComponentPage(figma, sourceIdOf(target.id));
      let targetPage: CompPageTarget | undefined;
      if (page) {
        // #1561 — pass the REAL page node, not a reconstructed `{ appendChild, findOne }` adapter. The set is
        // combined ONTO this target (`combineAsVariants(fresh, target)`) and the live host reads `target.id`;
        // an id-less adapter threw "Expected node id to be a string, got undefined" on every variant set (the
        // #1554 regression). The real `PageNode` carries `id`, `appendChild` and `findOne`, so it satisfies
        // `CompPageTarget` (which now requires `id`) directly. The view is switched to it too, so a designer
        // lands on the set they just built rather than watching an empty current page.
        await figma.setCurrentPageAsync(page as unknown as PageNode);
        targetPage = page as unknown as CompPageTarget;
        // #6686: a first build in a file Set up file never ran on. The person is already on `page`.
        if (await removeFirstPageOnBuild(figma, page)) firstPageGone = true;
        if (!stood.has(page.name)) stood.set(page.name, stoodOver(page as unknown as HeaderPage));
        // This def's earlier labels and backdrop come off FIRST, so the build's placement of a new set never measures
        // furniture left behind by a set someone deleted. Redrawn below once the set has landed.
        if (hasFurniture(target.id) || leadsPanel(target.id)) {
          // With the set still there, only what still reads as drawn (#7009).
          const there = (page as unknown as CompPageTarget).findOne((n) => n.type === 'COMPONENT_SET' && n.name === target.id) as XNode | null;
          if (there) clearDrawn(figma as unknown as FurnitureApi, there, furnitureLayout(project(target)), target.id);
          else clearFurniture(page as unknown as FurnitureParent, target.id);
          // Its usage panel too, when its set is gone and no one edited it (#846); an edited one stays.
          await clearOrphanPanels(figma as unknown as PanelApi, page, target.id);
          // And its spec panel (#2830), on the same rule.
          await clearOrphanSpecPanels(figma as unknown as PanelApi, page, target.id);
        }
      }
      // #5895: the set this build finds, as the build finds it, and what it held before. Read now: after the build, a property
      // it added can't be told from one that was there.
      const prior = (targetPage ?? (figma.currentPage as unknown as CompPageTarget)).findOne((n) => n.type === 'COMPONENT_SET' && n.name === target.id);
      // #7107: where each variant stood. The build lays the whole set out again on its grid, so one somebody rearranged goes back, and its line says so.
      const placeOf = (c: unknown): string => { const q = c as { x?: number; y?: number }; return `${q.x},${q.y}`; }, wasAt = new Map(((prior as unknown as PNode | null)?.children ?? []).map((c) => [String(c.id), placeOf(c)] as const));
      const before = prior ? propertyKeys(prior) : [], made = readMade(prior), recordable = !prior || !!made;
      // #5930: a set with no record gets one here only where a second slot property of Prism3's own is still there: nothing else says whose it is.
      const leftover = prior ? leftoverSlots(prior, project(target), made) : [];
      const record = (set: unknown): void => { if (recordable || slotsLeft(set, project(target), before, leftover).length) recordMade(set, project(target), before, leftover); };
      if (target.id === 'icon') noteLists(figma.root as unknown as Parameters<typeof noteLists>[0]);   // #5929: before the file gains any
      const built = await applyComponentPlan(project(target), once, {
        made,   // #5930
        // #1554: the resolved section page, or undefined → `currentPage` (unmapped def / pre-#1554 default).
        targetPage,
        // #1012: `icon` materializes as separate `icon/<glyph>` components, not one set. Read off the def
        // and passed as a write-time option — inert for every def that does not set it, the same shape as
        // `SWAP_TARGET`, so no per-def branch here beyond forwarding the flag the projector already carries.
        emitAsComponents: target.figmaProperties?.emitAsComponents,
        // #5510: the mode a right-to-left set is measured in, and left in on the canvas.
        ...(cat.scriptMode(target.id) ? { scriptMode: cat.scriptMode(target.id) } : {}),
        // #1623 sign-off, #4886 — the def's one-line `summary`, then its `Use when:` / `Avoid when:` lines, become the Figma
        // description of what it builds.
        description: componentDescription(target),
        // #5123 step 4: each of Icon's glyph components carries its own brief and keywords instead.
        descriptionFor: (name) => standaloneComponentDescription(target, name),
        // #4476, #724: the run's hand-back, in place of a `setTimeout(0)` at every chunk.
        yieldTo: hand,
        // Posted straight through, unaggregated: the executor owns the phase/fraction and this is the
        // only place that can see the timing. `chunkMs` is CALIBRATION data (see `CHUNK`) — the shim has
        // no event loop, so chunk size can only be tuned from a live run, and this is how it gets out.
        onProgress: (p) => {
          // #1679: a `retry` reading marks a back-off wait, not a chunk of work, so it stays out of the chunk
          // telemetry (its passes are in the `[prism3 #1664]` line) and only reaches the pill.
          if (p.phase !== 'retry') {
            reports.push(p);
            // Logged as it happens, not only in the summary. If the build hangs, the last line printed is
            // which phase and which chunk it hung on — the single most useful fact in a hang report, and one
            // an end-of-run summary cannot give because a hung run never reaches it.
            console.log(chunkLine(p));
          }
          // FIELD BY FIELD, not `...p`, and the reason is that these two consumers want different things.
          // The console gets the whole reading including `elapsedMs`; the pill shows a fraction and nothing
          // more. Spreading would put every field the executor ever adds onto the bridge by default — a
          // widening the message contract in `messages.ts` never agreed to, and one that reads as intentional.
          sink.post({ type: 'component-progress', phase: p.phase, done: p.done, total: p.total, chunkMs: p.chunkMs, ...(hand.throttled ? { throttled: true as const } : {}) });
        },
      }).catch((err: unknown) => { if (prior) record(prior); throw err; });
      if (built.id) builtNodes.set(target.id, built.id);
      if (built.id && wasAt.size) movedIn.set(target.id, (((await figma.getNodeByIdAsync(built.id)) as unknown as PNode | null)?.children ?? []).filter((c) => { const at = wasAt.get(String(c.id)); return at !== undefined && at !== placeOf(c); }).length);
      // #6186: a face that isn't installed is not a failed binding once the component's own fallback landed: its line says so.
      const fb = splitFontFallbacks(built.misses, project(target));
      built.misses = fb.misses;
      if (built.meanwhile) during.push({ id: target.id, m: built.meanwhile });
      fontLines.push(...fb.fallbacks.map((f) => fallbackLine(target.id, f)));
      // THE AS-BUILT LEDGER (#2909 Q2909.8 A): a set this build landed whole, every member fresh or already this plan's,
      // is recorded as built from the def it was materialized to. A set holding a member from another plan (`stale`) is
      // not: it still is what it was, and its entry says so. CAUGHT: the set is built, and the record is bookkeeping.
      // #4899: a def built as separate components (Icon, #1012) has no set node, so `id` is empty; it lands whole when
      // its components do (`emittedComponents`). The file's read counts it present (`readPresent`), so unrecorded here it
      // read "not checked yet: built before Prism3 kept a record" on a fresh file.
      if ((built.id || built.emittedComponents !== undefined) && built.stale === 0) { try { recordSets(figma.root, { [target.id]: { ...entryFor(cat.materialize(target), project(target)), ...panelFormatOf(usage, cat)(target.id) } }); } catch { /* read as unrecorded */ } }
      // #5895: the properties Prism3 made on the set, so a later update can tell them from a designer's. A set that was
      // already there with no record gets none here: a build removes nothing, so its first record is its next update's. CAUGHT, as the ledger is.
      if (built.id && !target.figmaProperties?.emitAsComponents) { try { record(await figma.getNodeByIdAsync(built.id)); } catch { /* no record: an update keeps what it can't place */ } }
      // #5984: links an earlier build could not place, added now to members whose record it left alone.
      if (built.refsRelinked) await recordLateLinks(target.id, await figma.getNodeByIdAsync(built.id), project(target));
      // #3129 Q833 A: and its add-queue key is cleared in the same place, so a set that fails, or is stopped before it
      // runs, stays queued. A set made first as a nested set (#1633), or by the agent's build, clears here too.
      if (built.id && built.stale === 0) { try { clearQueued(queueRoot(), [target.id]); } catch { /* cleared by the next queue write */ } }
      // #4469: the set, listed in the file's component manifest from the plans it was just built from.
      if (built.id && !target.figmaProperties?.emitAsComponents) await noteManifest(() => [manifestSetOf(target.id, project(target), built.id)]);
      // AFTER the set lands and BEFORE the run's headers, so a first build's header measures the labels too.
      const drawn = await furnishSet(target.id, built.id, project(target));
      if (drawn) furniture.push(drawn);
      if (drawn?.refused) markUndrawn([target.id]);
      // #2723: a set this run created is placed again now its labels are measurable, so the visible gap is the rule's.
      if (drawn && built.placed) await seatSet(built.id, target.id);
      // #5510: components built alone have no labels, so on a page with a mirrored icon they are seated here.
      if (page && built.added && built.emittedComponents !== undefined) seatLoose(page as unknown as HeaderPage, target.id, built.emittedComponents);
      // #846: its usage panel LAST, once the set sits where it stays, so the seating never moves the set past its panel.
      // #2909, #4809: only while usage panels are added in this file. #4953: a set with no labels (Popover, Menu) still gets
      // its panel, drawn alone as the update draws it (#4928), once the set is seated with room for it.
      const beside = drawn ?? (built.id && leadsPanel(target.id) ? bareFurniture(target.id) : null);
      if (beside && keeps(usage, leadOfFamily(target.id))) {
        if (!drawn) { furniture.push(beside); if (built.placed) await seatSet(built.id, target.id); }
        await panelBeside(beside, built.id, target.id, once);
      }
      if (drawn && isRtlName(target.id) && keeps(usage, leadOfFamily(sourceIdOf(target.id)))) { const behind = await panelOfTurned(drawn, target.id, once as unknown as PanelApi); if (behind) oweSheets([behind]); }
      // The real `PageNode` (same #1561 reasoning as `targetPage` above), which satisfies `HeaderPage`.
      // Keyed by the header it labels (#3172): a block with its own header is labeled beside its page's.
      if (page) landed(headerOver(target.id, page.name, componentDefs)?.key ?? page.name, { page: page as unknown as PageNode, defId: target.id });
      // #2456: Figma lists a property a set just gained on its instances only from its next turn (JOB 128), so the thread goes
      // back before a set that nests this one writes it: List item sets the text of the Title built just before it.
      await hand.every();
      return built;
    };
    // NESTED COMPONENTS FIRST (#1633) — every def this one nests or swaps to that the file does not hold yet
    // is built before it, deepest first (`build-deps.ts`). One that is already in the file is left alone:
    // rebuilding it would orphan its placed instances, so it keeps its STALE reading exactly as before. A
    // dependency that fails stops here, so the parent is never built against a missing nest.
    // #6128: a page loaded before this build costs nothing now, so the thread goes back by the run's pace, not once a page:
    // over Add all each build waited once for every page of the file. A first load takes longer than the pace, so it still
    // hands back.
    await loadPagesYielding(undefined, hand);
    // A PERSON'S OWN SET UNDER A RIGHT-TO-LEFT NAME (review of #6521) is left alone: the build would add its variants to it
    // and switch it to Arabic. Theirs when Prism3 built none of its variants. One is enough to refuse, whatever else has
    // the name: the executor builds into the first set of it on the page, which can be theirs (review of #6534).
    if (script) {
      const named = (figma.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as unknown as readonly XNode[]).filter((n) => n.name === def.id);
      if (named.some((n) => !prism3Built(n))) return notBuilt(notPrism3s(def.id));
    }
    // A NAMED VERSION BEFORE THE FIRST WRITE (#2828), for the def and the sets it adds first. A host that refuses
    // lands in the catch below with nothing written.
    tried.add(def.id); linksOwed = true;
    await saveBeforeRunBuild(figma as unknown as Parameters<typeof saveBeforeRunBuild>[0], def, { defs: cat.defs, project }, undo.kept()?.adds);
    // Every reading kept, for the end-of-run summary. 54 objects for a 648 build — the memory is nothing
    // and the alternative is a running aggregate that cannot report a distribution.
    const reports: ComponentProgress[] = [];
    const depLines = new Map<string, readonly string[]>();
    const { alsoBuilt, r } = await labelAfterBuilds(async (landed: Landed) => {
      const alsoBuilt = await prebuildDependencies(def, {
        defs: cat.defs, project, host: figma as unknown as DepHost,
        // #6972: each one's miss lines kept, so its sizes are counted apart too.
        build: async (d) => { const one = await buildOne(d, [], landed); depLines.set(d.id, one.misses.filter((x) => !/^member .* -> (ALREADY PRESENT|STALE) /.test(x))); return one; },
      });
      const r = await buildOne(def, reports, landed);
      return { alsoBuilt, r };
    }, ({ page, defId }) => placeHeader(page, defId));
    await linkSheets(hand.every).catch(() => undefined);
    // THE SETTLE PROBE (#684), RUN WITHOUT THE VERDICT WAITING ON IT (#908). It still starts at the exact
    // moment the executor returns — the moment the pill says done and the file was previously frozen for
    // 1m10s — and the console telemetry below still carries its number, so #684's coupling is intact. What
    // #908 removed is the designer waiting for it: awaited here, a busy host held `Building…` for the
    // whole tick budget (8.4s at 20ms of work per tick, 40s at 100ms) and then reported `null`. The
    // ordering is `verdictBeforeSettle`'s, and its header says why it is a named function with a test.
    // #3467 Q5 A: read here, before the settle, because the verdict below is posted synchronously.
    restampQuiet();   // #6717: here, not after the probe: it writes, and the undo step closes with the verdict
    const settleMs = await verdictBeforeSettle(measureSettle, () => {
      // #4185 B: the screen gets a count, never the list: a starved file can produce one miss per binding per
      // member. The lines go to the console (every one) and the in-memory run log (at most REASONS_MAX).
      const real = r.misses.filter((x) => !/^member .* -> (ALREADY PRESENT|STALE) /.test(x));   // #4185 B: one line on screen;
      const missNote = missNoteOf(real);   // each engine-internal miss line goes to the run log (`annotate`) and the console
      if (real.length) console.log(`[prism3] build ${def.id}: ${real.length} misses\n${real.join('\n')}`);
      // THE STALE REASON, appended once (#827) — see `staleNote` for why the reason and the remedy are
      // one clause. The per-member STALE lines are not on screen (`real` drops them), so this one clause is
      // what tells the designer some members are stale.
      const stale = staleNote(r.stale, ENGINE_VERSION);
      // One item for the set, then one per note after it (#2177: one line each in the Activity drawer). The set's own
      // on-screen facts (variants, axes) stay one item; its grid, size, properties and refs go to the console (#4185 B).
      const head = r.emittedComponents !== undefined
        // #1012: the no-set arm. `emitAsComponents` defs build SEPARATE `<id>/<glyph>` components, so the
        // grid / axes / properties / refs the set arm prints do not exist — the useful facts are how many
        // components now sit under the folder and how many this run built.
        ? [`${r.emittedComponents.length} '${r.set}/…' components (+${r.added} built, ${r.skipped} already present` +
          `${r.stale ? `, ${r.stale} stale` : ''})`]
        // #1780: a refusal is `set: null` too, but there IS a set on the page — the one left untouched.
        : r.axesChanged
          ? [`nothing built — set '${r.axesChanged.set}' on this page varies by different axes and was left as it is`]
        : r.set === null
          ? ['nothing assembled — no set on this page and no variant built']
          // #4185 B row 2 (approved by the owner, 2027-01-01, except the moved count, DRAFT): the set's variants and axes on screen; its grid, size, properties and links in the console.
          : [`${r.set}: ${r.variants} variants (${r.added} new, ${r.skipped} already there${r.stale ? `, ${r.stale} from an earlier version` : ''}${movedIn.get(def.id) ? `, ${movedIn.get(def.id)} moved` : ''}), properties: ${r.axes.join('/') || '—'}`,
            ...refsItems(r.refsRelinked, r.refsUnsetBy)];
      if (r.set !== null && r.emittedComponents === undefined && !r.axesChanged) {
        console.log(`[prism3] build ${def.id}: grid ${r.grid[0]}×${r.grid[1]}, ${Math.round(r.size[0])}×${Math.round(r.size[1])}px, properties ${r.properties.join('/') || '—'}, ${r.refs} refs across ${r.wiredMembers} members`);
      }
      // The stale note is the no-set and set arms' only: a refusal built nothing, so nothing in it can be stale.
      const staleItem = r.emittedComponents !== undefined || (!r.axesChanged && r.set !== null) ? stale ?? '' : '';
      // #1633: what was built first, so a designer is not surprised by a set they did not ask for.
      // `ok` is NOT `misses.length === 0`, and the difference is the whole reason `skipped` is a number:
      // a re-run skips every member by name and reports each as a miss, so a miss-count test would call
      // the idempotent case a failure. The headline is derived from the three COUNTS for the same reason
      // the theme write's is — never by re-reading the prose above.
      //
      // A STALE MEMBER MAKES THE RUN NOT-`ok` (#827), and it does so through the line below UNCHANGED:
      // the STALE lines are in `misses` and are not counted in `skipped`, so the equality already fails.
      // Stated rather than left to be re-derived, because it is the one place where the right behaviour
      // comes out of an expression that does not mention the new field.
      // #3326 PR 1 (Q3326.1 A): why the build is not clean, by the rule its `ok` reads: a miss that is not a skipped or
      // stale member, the stale note once, or no set at all. The template line's causes join in `withTemplateWarning`.
      // #3386 (owner decision A, 2026-11-17): a set built first with misses makes the run a warning too, and is a cause of
      // its own, as the agent link's `activity` below already lists it. Its count joins the headline's.
      const depMissed = alsoBuilt.filter((d) => d.misses > 0);
      const own = r.set !== null && r.misses.length === r.skipped;
      const unfinished = during.flatMap(({ id, m }) => { const l = buildMeanwhileLines(id, m, true); return l.length ? [{ id, l }] : []; });
      const ok = own && !depMissed.length && !unfinished.length;
      const buildCauses = [...(own ? [] : r.set === null
        ? [cause('bad', def.id, CAUSE_WHAT.failed, [head[0], ...(missNote ? [missNote] : [])])]
        : [cause('warn', def.id, CAUSE_WHAT.built, [...(missNote ? [missNote] : []), ...(r.stale && staleItem ? [staleItem] : [])])]),
        ...depMissed.map((d) => cause('warn', d.id, CAUSE_WHAT.built, [depLines.has(d.id) ? missNoteOf(depLines.get(d.id)!) : missesLine(d.misses)])),
        ...unfinished.map((d) => cause('warn', d.id, CAUSE_WHAT.built, d.l.map((x) => x.slice(`${d.id}: `.length))))];
      // A missing furniture template makes the run a warning (Q284.3 A, `withTemplateWarning`); a missing `_Doc-block` is
      // the run's note, with the fix that works on this file (#3467 Q2 A, Q5 A; `fix` is read before the settle, above).
      postVerdict(withTemplateWarning({
        type: 'component-result' as const,
        ok,
        completed: r.set !== null,
        headline: componentHeadline(r.added, r.skipped, r.misses.length - r.skipped - r.stale + depMissed.reduce((n, d) => n + d.misses, 0) + during.reduce((n, d) => n + (d.m?.left.length ?? 0), 0), r.stale, r.refsRelinked),
        ...fromClauses([
          ...head.map((x) => [', ', x] as const), [', ', missNote], ['. ', staleItem],
          ['. ', alsoBuiltItem(alsoBuilt)], ...pageHeaderItems(headers).map((x) => ['. ', x] as const),
          ['. ', firstPageGone ? FIRST_PAGE_GONE.replace('r', 'R') : ''],
          ...furnitureItems(furniture, 'build').map((x) => ['. ', x] as const), ['. ', docBlockLine(furniture, 'build')],
          ...fontLines.map((x, i) => [i ? ' ' : '. ', x] as const),
          ...during.flatMap(({ id, m }) => buildMeanwhileLines(id, m)).map((x) => [' ', x] as const),
        ]),
        causes: buildCauses, ...(alsoBuilt.length ? { alsoBuilt: alsoBuilt.map((d) => d.id) } : {}), // #3359: so the panel's run skips them
      }, furniture, 'build'), sink);
      verdictPosted = true;
      // #3309: the sets this run left not clean, and why, by the rule its `ok` reads: a miss that is not a skipped or
      // stale member (those are named once, in the stale note), and a missing canvas template. A set built first counts.
      try {
        // #3467 Q2 A: a set that lacked only `_Doc-block` is not a problem; its note is the run's.
        const reasons = [...real, ...(r.stale && staleItem ? [staleItem] : []), ...furnitureItems(furniture.filter((o) => o.refused || o.missing?.length), 'build')];
        const problems: ActivityProblem[] = [
          ...alsoBuilt.filter((d) => d.misses > 0).map((d) => ({ set: d.id, reasons: [`${d.misses} misses`] })),
          ...(r.set === null || reasons.length ? [{ set: def.id, reasons: r.set === null ? [head[0], ...reasons] : reasons }] : []),
        ];
        activityLog.annotate('components', problems);
      } catch { /* a reader */ }
      // #3128: the build is done with the file, so the next one may start: what is left (the settle probe and the
      // console telemetry) writes nothing. The panel posts its next set the moment this verdict lands (#2700), and
      // Update file its update step; held through the probe, that post was refused and the run never ended.
      guard.release('build-components');
      undo.end();   // #6717: the probe can run for seconds, and an edit made meanwhile is the person's own
    });
    // BOTH CONSOLE BLOCKS RUN AFTER THE AWAIT, deliberately. They are the only two things left that need
    // the settle number, and keeping them out of the sampling window matters: a `console.log` is
    // main-thread work, so printing them while the probe is sampling would show up as lag and could push
    // an otherwise-idle file off its calm run. The verdict post above IS inside the window, which is
    // correct rather than a compromise — it is real main-thread work happening after the executor
    // returned, and it is sub-millisecond.
    //
    // The #701 hit rate, on its own line and only in the console. It answers "was the search actually
    // avoided this run", which is the question the wire timing above cannot answer on its own: a slow wire
    // pass with 0 retained is the fix not engaging, and a slow one with all of them retained is a cost
    // living somewhere else. Kept out of `summary` deliberately — that string is read in a chrome row by a
    // designer, and the retain rate is an engine-tuning fact rather than a fact about their component set.
    console.log(
      `[prism3 #701] wire lookups: ${r.refsRetained} retained, ${r.refsKnownAbsent} known-absent, ` +
        `${r.refsSearched} searched (${r.refsRetained + r.refsKnownAbsent + r.refsSearched} total; ` +
        // This line used to end "only the last group pays the ~24ms cold scenegraph search", which the live
        // run falsified twice over. The live warm run searched all 2,592 in 185ms — ~0.07ms
        // apiece — so the cold price is a property of searching a scenegraph MID-RECONCILIATION, not of
        // searching. A warm re-run is all-searched and cheap; a cold build that reports any searches is
        // the expensive case. Which is why the counter is worth printing: the number alone is not a cost.
        'searches are only expensive during a cold build, when the scenegraph is still reconciling)',
    );
    // #866: printed ONLY when a re-wire actually fired, so a quiet run stays quiet. A non-zero count means
    // the read-back caught a reference written to a node whose id `combineAsVariants` had rewritten and
    // landed it on the live node instead — the divergence has not reproduced by hand, so this line is the
    // live signal #1218 verifies against, not routine telemetry.
    if (r.refsRepaired > 0) console.log(`[prism3 #866] repaired ${r.refsRepaired} field-ref write(s) onto the live post-combine node`);
    // #1279: the field-binding sibling of the line above. A non-zero count means the read-back caught a
    // `boundVariables` write (a bound `strokeWeight`, padding or radius) dropped by `combineAsVariants`'s
    // id rewrite and re-applied it onto the live node — the live signal #1218 verifies against.
    // #1664: printed ONLY when the reference back-off ran. One entry per pass — the wait before it, how many
    // queued references it retried, how many landed and read back — so a live run says how long the host's
    // per-member refusal window lasted, instead of leaving it to be inferred from a miss list.
    // #1679: printed only when a Build over an existing set re-linked something.
    if (r.refsRelinked) console.log(`[prism3 #1679] re-linked ${r.refsRelinked} unset reference(s) on the existing set`);
    if (r.refsBackoff?.length) console.log(`[prism3 #1664] reference back-off: ${r.refsBackoff.map((p) => `after ${p.afterMs}ms ${p.repaired}/${p.retried} repaired`).join('; ')}`);
    if (r.boundRepaired > 0) console.log(`[prism3 #1279] repaired ${r.boundRepaired} variable binding(s) onto the live post-combine node`);
    // #1574: the SET-level sibling of the two lines above. A non-zero count means the host had replaced the
    // component set object this run combined, and the property loop / wire loop were re-pointed at the live
    // one instead of declaring properties into a handle that no longer names anything. `button-neutral`
    // reached the file missing both INSTANCE_SWAP properties with zero references on 432 members, which is
    // the state this counter makes visible at build time rather than in a census three issues later.
    if (r.setReresolved > 0) console.log(`[prism3 #1574] re-resolved the component set’s own handle ${r.setReresolved} time(s); its combine-time handle had been replaced`);
    // #1579: where to look once this console is gone. The lines above are the live channel and they only
    // exist while the plugin window does — which is why `button-neutral` cost a six-probe hand census. The
    // report the build left on the set outlives the window, so this line is the pointer to it rather than
    // another copy of the counters. Unconditional: the whole point is that it is there on a GOOD build too,
    // since a reader cannot tell a build that went well from one that never wrote a report.
    if (r.set) console.log(`[prism3 #1579] this build’s own report is on the set '${r.set}': getSharedPluginData('prism3', 'build')`);
    // The telemetry block, printed LAST so it is the bottom of the console and can be copied in one
    // selection. It is the deliverable of the calibration run: `CHUNK` is set from these numbers.
    const telemetry = summaryLines(reports, settleMs);
    for (const line of telemetry) console.log(line);
    // The report behind the verdict, whole (the agent link; `uiSink` drops it): the miss list uncapped,
    // the #701 / #866 / #1279 / #1574 counters the console lines above print, and the telemetry block.
    sink.data({ build: { def: def.id, alsoBuilt, pageHeaders: headers, furniture, settleMs, telemetry, report: r, progress: reports } });
  } catch (e) {
    // `planSetLayout` throws on a set that could not be assembled coherently — before anything reaches
    // the file. That is a def-tier or scope-tier error, and its message names the cause.
    //
    // GUARDED, per `verdictPosted` above: once the build has reported itself built, a later throw is a
    // reporting failure and not a build failure, so it goes to the console rather than over the verdict.
    if (verdictPosted) console.error('[prism3 #908] build reported success; the telemetry tail then threw:', e);
    else {
      // WHAT THE FAILED RUN LEFT IN THE FILE (#913), if anything. `null` means nothing was written — the
      // `planSetLayout` refusal — and that verdict stays exactly what it was. Non-null means there are
      // nodes on the canvas, and the count goes in the PILL rather than only in the detail: the two-node
      // case is the one a designer overlooks and then re-runs on top of.
      //
      // The cause LEADS the summary in both cases, unchanged and unwrapped. The executor attaches these
      // facts to the host's own error rather than throwing a wrapper, so nothing about this line's
      // reporting of the failure depends on the marking having worked.
      // #1633: a dependency's failure carries the host's own error as `original`, which is where the
      // executor attached its partial-write facts; the message is the dependency's, naming both defs.
      const partial = partialWriteOf(e instanceof DependencyBuildError ? e.original : e);
      if (defId && tried.has(defId)) await linkSheets(hand.every).catch(() => undefined);   // it may have been the last one queued
      sink.data({ build: { def: defId ?? button.id, threw: (e as Error)?.message ?? String(e), partialWrite: partial } });
      postVerdict({
        type: 'component-result', ok: false, completed: false,
        headline: partial ? partialWriteHeadline(partial) : APPLY_FAILED_HEADLINE,
        ...fromClauses([['', `component build failed: ${failureDetail(e)}`], [' — ', partial ? partialWriteItem(partial) : '']]),
        // #3326: the host's own words first, then what the throw left on the canvas, as the summary leads with them.
        causes: [cause('bad', e instanceof DependencyBuildError ? e.dependency : defId ?? button.id, CAUSE_WHAT.failed,
          [(e as Error)?.message ?? String(e), ...(partial ? [partialWriteItem(partial)] : [])])],
      }, sink);
    }
  } finally {
    if (!verdictPosted) restampQuiet();   // a build that landed no set still records the others, as every write does
  }
};

/**
 * THE IN-PLACE UPDATE, DRY RUN ONLY (#2265, owner decision Q85 A) — and the one-time baseline capture.
 *
 * Both read every set the targets name, wherever it is in the file, so the pages are loaded first. The
 * plans are the ones `buildComponents` would build now: the same brand materialization and swap target.
 * `update-components` writes nothing (`update-plan.ts`); `capture-baseline` writes only the as-built
 * record, and only on members that read back as exactly the current plan.
 */
/**
 * THE CANVAS FURNITURE FOR ONE SET (#2406, #2188) — labels and the inverse backdrop, drawn on the set's own parent
 * after a build or an update lands it (`canvas-furniture.ts`). Only for a def the pilot switches on. CAUGHT HERE,
 * never rethrown: the set is already written, and furniture is labeling, not the build.
 */
const furnishSet = async (defId: string, setId: string, plans: AnatomyPlan[]): Promise<FurnitureOutcome | null> => {
  if (!hasFurniture(defId) || !setId) return null;
  try {
    const set = await figma.getNodeByIdAsync(setId);
    if (!set || set.type !== 'COMPONENT_SET') return null;
    return await drawFurniture(figma as unknown as FurnitureApi, set as unknown as XNode, furnitureLayout(plans), defId);
  } catch (e) {
    return { def: defId, parent: '', columns: 0, rows: 0, backdrops: 0, scrims: 0, cleared: 0, skipped: [`No canvas labels for ${defId}: Figma refused the write (${failureDetail(e)})`], fontMisses: [], refused: true };
  }
};
/** #6016: sets whose labels Figma refused, marked on their entries so they stay due. CAUGHT, as the ledger's own write is. */
const markUndrawn = (defs: readonly string[]): void => {
  try {
    const was = readLedger(figma.root);
    recordSets(figma.root, Object.fromEntries(defs.flatMap((id) => (was[id] ? [[id, { ...was[id], undrawn: true as const }]] : []))));
  } catch { /* bookkeeping */ }
};

/** A component's display name by id, for the usage panel's Related chips (#846). */
const defName = (id: string): string => componentDefs.find((d) => d.id === id)?.name ?? id;
/** What every usage sheet in this file is planned with. */
const usageSays = () => ({ names: defName, rtl: hasRtl(setsOf(brandOf(undefined))) });
const usageDrawOpts = () => ({ ...usageSays(), settle: (): Promise<void> => new Promise((done) => { setTimeout(done, LATE_MS); }) });
/** #7135: a right-to-left set just written is on its component's Variants sheet, which is drawn again where it is behind. Answers the
 *  component whose sheets are still behind: somebody has edited them, or Figma refused the draw. CAUGHT, as `panelFor` is. */
const panelOfTurned = async (f: FurnitureOutcome, id: string, api: PanelApi): Promise<string | null> => {
  const lead = leadOfFamily(sourceIdOf(id));
  try {
    const o = await followTurned(api, id, usageDrawOpts());
    if (!o) return null;
    if ('due' in o) return o.due;
    withPanel(f, o.drawn);
    return o.drawn.skipped.length ? lead : null;
  } catch { return lead; }
};
/** Sheets still behind are listed until they're drawn, as one Figma refused is (#5898): the set's entry carries no panel format. CAUGHT: bookkeeping. */
const oweSheets = (ids: Iterable<string>): void => {
  try { const was = readLedger(figma.root); recordSets(figma.root, Object.fromEntries([...ids].flatMap((id) => (was[id] ? [[id, { ...was[id], panel: 0 }]] : [])))); } catch { /* reads as drawn */ }
};
/** The sets a run has tried to add while the plugin is open. One that fails stays queued, and the run's links don't wait for it. */
const tried = new Set<string>();
/** A set was added, or may have been renamed, since links were last written. */
let linksOwed = false;
/** LINKS TO THE SETS THIS RUN ADDED (`linkLate`), once, with the last queued set built, or at the `end` of a run with some still queued. */
const linkSheets = async (breathe: () => Promise<unknown>, end = false): Promise<void> => {
  const there = new Set(figma.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }).map((s) => s.name));
  if (!end && readQueue(queueRoot()).some((id) => queueable(id) && !tried.has(id) && !there.has(id))) return;
  linksOwed = false;
  await linkLate(figma as unknown as PanelApi, usageSays(), breathe);
};
/**
 * THE USAGE PANEL FOR ONE SET (#846, `doc-panel.ts`), drawn after its labels on a build or an update. CAUGHT HERE, never
 * rethrown, as the labels are: the set is already written, and the panel is documentation, not the build.
 */
const panelFor = async (set: XNode, defId: string, api: PanelApi): Promise<PanelOutcome> => {
  const def = componentDefs.find((d) => d.id === defId);
  if (!def) return { def: defId, drawn: false, sections: [], replaced: 0, kept: [], skipped: [], misses: [] };
  let o: PanelOutcome;
  try { o = await drawDocPanel(api, set as unknown as PNode, def, usageDrawOpts()); }
  catch (e) { o = { def: defId, drawn: false, sections: [], replaced: 0, kept: [], skipped: [`${notDrawn(set as unknown as PNode, defId)}: Figma refused the write (${failureDetail(e)})`, ...leftLine(e, defId)], misses: [] }; }
  // #5898: A PANEL STILL OWED. The census lists no panel missing, so the set's entry carries `panel: 0`, no panel format, and
  // Update file goes on listing it until a draw lands (`dueOf`). A set with no panel is the census's to list.
  if (o.skipped.length && hasPanel(set as unknown as PNode)) o.owed = true;
  docsFailed.note('usage', o.drawn ? [defId] : [], o.skipped.length ? { [defId]: reasonIn(o.skipped[0]) } : {}); // #4882
  return o;
};

/** `panelFor` on a set by id, folded into the set's furniture outcome (the build's path). */
const panelBeside = async (f: FurnitureOutcome, setId: string, defId: string, api: typeof figma): Promise<void> => {
  let set: BaseNode | null = null;
  try { set = await figma.getNodeByIdAsync(setId); } catch { /* reported below */ }
  if (set && set.type === 'COMPONENT_SET') withPanel(f, await panelFor(set as unknown as XNode, defId, api as unknown as PanelApi));
  // CAUGHT: bookkeeping. The build recorded the set before its panel was drawn.
  if (f.panel?.owed) try { const e = readLedger(figma.root)[defId]; if (e) recordSets(figma.root, { [defId]: { ...e, panel: 0 } }); } catch { /* reads as drawn */ }
};

/**
 * WHAT UPDATE FILE'S CHECKLIST READS (#2909): the buildable defs whose set (or, for an `emitAsComponents` def, any of its
 * components) the file holds, by the name the build gives it (`presentNames`, the dependency walk's own search), and
 * whether Set up file has run. Never throws to the panel: an unreadable file answers with `error` and nothing present.
 */
const presentDefs = async (): Promise<string[]> => (await readPresent()).ids;
/** #3170: ONE READ OF THE FILE'S SETS AT A TIME. A caller that asks while one is going (the badge's first recount, about
 *  250 ms after open; the checklist; the hand-edit pass) shares it, instead of loading and searching every page again
 *  beside it. A write starting or ending (`guarded`) drops it, so the next caller reads the file as the write left it. */
const readPresent = (onPage?: (done: number, total: number) => void): Promise<FileRead> => {
  if (presentRead) return presentRead;
  const gen = presentGen;
  const read = (async (): Promise<FileRead> => {
    const frames: SearchNode[] = [];
    const found = await timed('page reads', () => searchPagesYielding(['COMPONENT', 'COMPONENT_SET'], onPage, frames));
    // #3301: the names as each page's turn read them, so naming every component in a full library is not one more turn.
    const recs = found.nodes.map((_, i) => ({ type: found.kinds[i], name: found.names[i] }));
    const names = presentNames({ root: { findAllWithCriteria: (c: { types: readonly string[] }) => recs.filter((r) => c.types.includes(r.type)) } } as unknown as Parameters<typeof presentNames>[0]);
    // #3770: a set the file holds under an id its def was renamed from (#2759, #3148) is present too, under the current
    // id: the update finds it there (`locateSets`, `readSingleView`) and renames it. Else it read as absent, so it was
    // offered to add beside the one the file holds, and a set nesting it was blocked for want of it.
    const holds = (d: (typeof componentDefs)[number], id: string): boolean => names.has(id) || (!!d.figmaProperties?.emitAsComponents && [...names].some((n) => n.startsWith(`${id}/`)));
    const ids = componentDefs.filter((d) => d.figmaProperties && [d.id, ...formerDefIds(d.id)].some((id) => holds(d, id))).map((d) => d.id);
    // #5510: and the right-to-left sets Prism3 built, whichever brand they were for: the brand asked about says later which
    // are its. One a person made under such a name is theirs, and no update is offered for it.
    found.names.forEach((n, i) => {
      const set = setNameOf(n), id = currentDefId(set);   // under its component's id today, as above (#6529)
      if (isRtlName(n) && !ids.includes(id) && (n === set) === (found.kinds[i] === 'COMPONENT_SET') && prism3Built(found.nodes[i] as unknown as XNode)) ids.push(id);
    });
    // #3137 Q3137.3 A: with every page loaded, the panels census, one search, kept beside the sets so a recount reads
    // both with no page load, whichever way Documentation's switch is turned meanwhile.
    const { paneled, any } = panelCensus(found, frames);
    // #2956: the sets whose updates are off, read off each set node the search found, by def id.
    const off = offOf(found, ids);
    const out: FileRead = { ids, nodes: found.nodes, kinds: found.kinds, names: found.names, frames, paneled, off };
    if (gen === presentGen) { presentCache = ids; panelCache = paneled; offCache = off; lastRead = out; }
    setsFound = found.nodes.filter((_, i) => found.kinds[i] === 'COMPONENT_SET');
    legacyHasPanels = any;
    watchSets();
    return out;
  })();
  presentRead = read;
  const clear = (): void => { if (presentRead === read) presentRead = null; };
  read.then(clear, clear);
  return read;
};
/** `kinds[i]` is `nodes[i]`'s type, read once, in the turn its page was searched (#3301). */
type FileRead = { ids: string[]; nodes: readonly SearchNode[]; kinds: readonly string[]; names: readonly string[]; frames: readonly SearchNode[]; paneled: string[]; off: Record<string, UpdatesOff> };
/** #2956: each present def whose set carries the "Updates off" mark (`updates-off.ts`), from the read's own nodes: a set
 *  under its def id or an id the def was renamed from. A single-component def has no set node, so never reads off. */
/** #5012 (Q5012.1 B): the present sets moved away from their labels, backdrop or usage panel (`set-moved.ts`), read
 *  afresh from a read's own nodes: each set's mark and its anchor, looked up by id, and the live panels the census
 *  collected. Asked by the read and by each badge recount, so a set dragged after the read is seen by the next recount
 *  with no page load. Never throws: an unreadable read finds nothing moved. */
const movedNow = async (read: Pick<FileRead, 'ids' | 'nodes' | 'kinds' | 'names' | 'frames'>): Promise<string[]> => {
  try {
    const sets = new Map<string, SearchNode>();
    read.nodes.forEach((n, i) => { if (read.kinds[i] === 'COMPONENT_SET' && !sets.has(read.names[i])) sets.set(read.names[i], n); });
    const byDef = new Map<string, MarkNode>();
    for (const id of read.ids) {
      const node = [id, ...formerDefIds(id)].map((x) => sets.get(x)).find((x) => x !== undefined);
      if (node) byDef.set(id, node as MarkNode);
    }
    // #5012 review should-fix 1: the panel half only while panels are added, the switch `unpaneledNow` reads.
    return await movedSetsOf(byDef, async (id) => (await figma.getNodeByIdAsync(id)) as unknown as MarkNode | null, docSettingsNow().panels);
  } catch { return []; }
};
/** #6967: the present sets with a size the Sizes setting turned off and an earlier update kept, that could go now. Nothing in
 *  the record says so: the set was recorded while something used the size, and its instances have moved since. First what is cheap:
 *  only the variants marked retired are asked for their instances, so a file with none reads nothing more. Then the check's own
 *  answer over the sets that leaves, so a size it would keep (edited by hand) never lists its set. One it can't read is
 *  listed, and the check names why. `recount`: the badge's, which asks again as a slider moves, takes the last answer
 *  while Figma has reported no change. Only lists the set: the removal counts and reads each size again itself. Never throws. */
let freedMemo: { key: string; freed: string[] } | null = null;
const freedNow = async (read: FileRead, input: BrandInput | undefined, recount = false): Promise<string[]> => {
  try {
    const brand = brandOf(input), sizing = sizePlanFor(brand);
    if (!sizing) return [];
    const since = viewEpoch(), key = `${since} ${JSON.stringify(brand!.componentSizes)}`;
    if (recount && watchingSets && freedMemo?.key === key) return freedMemo.freed;
    const cat = setsOf(brand), sets: { def: string; off: SizeOff[]; nodes: Map<string, unknown> }[] = [];
    for (const id of read.ids) {
      const d = cat.find(id), src = sourceIdOf(id), all = (componentDefs.find((x) => x.id === src)?.variants as Record<string, readonly string[] | undefined> | undefined)?.size;
      if (!d || !all || read.off[id] || !sizing.kept[src] || all.every((s) => sizing.kept[src].includes(s) && !sizing.nestedOnly[src]?.[s])) continue;
      const single = !!d.figmaProperties?.emitAsComponents, names = [id, ...formerDefIds(id)];
      const kids = single ? read.nodes.filter((_, i) => read.kinds[i] === 'COMPONENT' && read.names[i].startsWith(`${id}/`))
        : [read.nodes[names.map((x) => read.names.findIndex((nm, i) => nm === x && read.kinds[i] === 'COMPONENT_SET')).find((i) => i >= 0) ?? -1]].filter(Boolean);
      const host = single ? { children: kids } : kids[0];
      const marked = host ? markedIn(host, single) : new Set<string>();
      if (!marked.size) continue;
      const nodes = new Map(((host as { children?: readonly { id: string; name: string }[] }).children ?? []).filter((c) => marked.has(c.id)).map((c) => [c.id, c] as const));
      const off = [...nodes.values()].map((c) => ({ id: c.id, member: single ? `size=${c.name.slice(id.length + 1)}` : c.name })).filter((c) => { const s = sizeOf(c.member); return all.includes(s) && (!sizing.kept[src].includes(s) || !!sizing.nestedOnly[src]?.[s]); });
      if (off.length) sets.push({ def: id, off, nodes });
    }
    const free = sets.length ? await freeSizes(sets, rootOver(read) as never, breathe) : new Map<string, Set<string>>();
    const freed: string[] = [];
    if (free.size) {
      const tick = pacer(breathe), targets: UpdateTarget[] = [];
      for (const id of free.keys()) try { targets.push(await updateTargetOf(cat.find(id)!, cat, sizing, tick)); } catch { freed.push(id); }
      const r = await previewUpdate(figma as unknown as UpdateHost, targets, breathe, undefined, { view: keptView, under: printViews, begin: beginView });
      freed.push(...r.refused.map((x) => x.def));
      const found = targets.filter((t) => !r.missing.includes(t.def) && !r.refused.some((x) => x.def === t.def));
      // A blocked set's instances aren't counted by the check, so it is listed on the count above, under Can't update yet.
      r.sets.forEach((p, i) => { if (p.blockers.length ? [...bySize(p.sizesOff ?? [])].some(([s, l]) => free.get(found[i].def)!.has(s) && !l.some((x) => x.why)) : removable(p).length) freed.push(found[i].def); });
    }
    freedMemo = viewEpoch() === since ? { key, freed } : null;
    return freed;
  } catch { return []; }
};
const offOf = (found: Pick<Found, 'nodes' | 'kinds' | 'names'>, ids: readonly string[]): Record<string, UpdatesOff> => {
  const sets = new Map<string, SearchNode>();
  found.nodes.forEach((n, i) => { if (found.kinds[i] === 'COMPONENT_SET' && !sets.has(found.names[i])) sets.set(found.names[i], n); });
  const out: Record<string, UpdatesOff> = {};
  for (const id of ids) {
    const node = [id, ...formerDefIds(id)].map((x) => sets.get(x)).find((x) => x !== undefined);
    const v = node ? readUpdatesOff(node) : null;
    if (v) out[id] = v;
  }
  return out;
};
/** What a page-by-page search found, each node's type and name read in its page's turn. */
type Found = { nodes: SearchNode[]; kinds: string[]; names: string[] };
type SearchNode = { readonly type?: string; readonly name?: string };
let presentRead: Promise<FileRead> | null = null;
/** #5190: the last read's whole answer, its nodes included, kept and dropped with `presentCache`, so the hand-edit pass
 *  after the read at open finds the sets in it instead of loading and searching every page a second time. */
let lastRead: FileRead | null = null;
/** #7131: the sets that read found, kept past it, for Docs to say a name is taken twice without reading the file again. */
let setsFound: readonly unknown[] = [];
/** Moved by each write's start and end (`guarded`): a read begun before it does not leave its answer as the cache. */
let presentGen = 0;
/**
 * #3170: THE FILE'S COMPONENTS AND SETS, A PAGE PER TURN. A document-wide `findAllWithCriteria` walks every node of every
 * page inside one turn, and the file freezes for all of it. On open that search ran once for the read and once per set
 * in the hand-edit pass, about 57 times on the 60-page stand-in, after #3110 had moved the page loads off the path.
 * Each page is loaded and then searched in its own turn, so no turn holds the thread for more than one page. A host
 * whose pages cannot be searched one at a time (a Node shim) is searched in one go, as before.
 *
 * #3301: each node's type and name are read here, in its page's turn, once. Every later lookup over the read (`rootOver`,
 * `presentNames`) answers from them: in a full library each was a read of every component's type in one turn, once for
 * the read and once per set in the hand-edit pass.
 */
const searchPagesYielding = async (types: string[], onPage?: (done: number, total: number) => void, panels?: SearchNode[]): Promise<Found> => {
  // #3137 Q3137.3 A: `panels`, when given, collects the usage panels too: the frames tagged with the panel key, by an indexed
  // search of the same page in its own turn, so the census never searches the whole file in one turn either.
  // #4876: and the live specs, which carry their own key in the same namespace.
  const PANEL_CRITERIA = { types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY, SPEC_PANEL_KEY, SHEET_KEY] } };
  // #4882: and the edited ones set aside, which Docs counts. Every reader of these frames asks for the live ones itself.
  const live = async (ns: readonly PNode[]): Promise<PNode[]> => {
    const out: PNode[] = [];
    for (const [i, n] of ns.entries()) { if (i && i % 500 === 0) await breathe(); if (!n.removed && (readPanelTag(n) || readSpecTag(n) || n.getSharedPluginData?.(DOC_PANEL_NS, SHEET_KEY))) out.push(n); }
    return out;
  };
  const pages = figma.root.children as readonly { loadAsync?(): Promise<void>; findAllWithCriteria?(c: { types: string[]; sharedPluginData?: { namespace: string; keys: string[] } }): readonly SearchNode[] }[];
  const out: Found = { nodes: [], kinds: [], names: [] };
  const keep = (ns: readonly SearchNode[]): void => {
    for (const n of ns) { out.nodes.push(n); out.kinds.push(n.type ?? ''); out.names.push(n.name ?? ''); }
  };
  if (!pages.every((p) => typeof p.findAllWithCriteria === 'function')) {
    await loadPagesYielding(onPage);
    if (panels) panels.push(...await live(figma.root.findAllWithCriteria(PANEL_CRITERIA as never) as readonly PNode[]));
    if (types.length) keep(figma.root.findAllWithCriteria({ types: types as NodeType[] }) as readonly SearchNode[]);
    return out;
  }
  onPage?.(0, pages.length);
  for (const [i, p] of pages.entries()) {
    if (typeof p.loadAsync === 'function') { await p.loadAsync(); await breathe(); }
    // No types: only the panels are asked for (Clean up, `panelRootYielding`).
    if (types.length) keep(searchComponents(types, () => p.findAllWithCriteria!({ types }))); // #4160
    // Each panel's tag is read here, in its page's turn, and only the live panels are kept: the census then reads those
    // alone, never every frame the file's searches found in one turn (#3301's pacing, `open/member-paced`).
    if (panels) { await breathe(); panels.push(...await live(p.findAllWithCriteria!(PANEL_CRITERIA) as readonly PNode[])); }
    onPage?.(i + 1, pages.length);
    await breathe();
  }
  // Nothing left to load; under `dynamic-page` the document-wide searches of a later write still need it called.
  await figma.loadAllPagesAsync();
  return out;
};
/** A root that answers a search from one read (`searchPagesYielding`), for the readers that take a root and search it:
 *  `isSetUp` and the hand-edit pass's `locateSets`. Its pages are the file's. It filters by the types the read kept
 *  (#3301), so a search of it reads no node. */
const rootOver = (read: Pick<FileRead, 'nodes' | 'kinds'>) => ({
  children: figma.root.children,
  findAllWithCriteria: (c: { types?: readonly string[] }) => read.nodes.filter((_, i) => !c.types || c.types.includes(read.kinds[i])),
});
/** The rest of the update's host, beside a `rootOver` root: what the hand-edit pass's reads may reach. */
const hostApi = () => ({
  variables: figma.variables,
  getLocalTextStylesAsync: () => figma.getLocalTextStylesAsync(),
  getLocalEffectStylesAsync: () => figma.getLocalEffectStylesAsync(),
  loadFontAsync: (f: FontName) => figma.loadFontAsync(f),
});
/** #3081 Q810 A: the sets the last `presentDefs` found. The badge's live recount (`fileDue`) reuses them, so a change
 *  in the panel never loads every page or walks the file: that is the costly part on a large file. A write starting and
 *  ending clears them (`guarded`), so the next recount reads the file again. */
let presentCache: string[] | null = null;
/** #3137 Q3137.3 A: the leads whose usage panel the last census found drawn (`panel-census.ts`), beside `presentCache` and
 *  cleared with it, so the badge's recount reads the panels with no page load. Null until a read has run the census. */
let panelCache: string[] | null = null;
/** #2956: the sets the last read found with their updates off, beside `presentCache` and cleared with it. */
let offCache: Record<string, UpdatesOff> | null = null;
/** #3137: the census, from a read's own searches: the panel frames it collected a page at a time, read against the set ids
 *  it found (`readPresent` keeps it as `panelCache`). Never throws: an unreadable frame reads as no panel. `any`: whether
 *  the file holds any live usage panel at all, a panel whose set is gone included (#4809): the rule a legacy Docs record is
 *  decided by, the same one `panelsAddedNow` applies, so the read and the build agree on whether panels count as added. */
const panelCensus = (found: Found, frames: readonly SearchNode[]): { paneled: string[]; any: boolean } => {
  try {
    // The types as the read kept them (#3301): reading `.type` here would read every component again in one turn.
    const setIds = new Set(found.nodes.filter((_, i) => found.kinds[i] === 'COMPONENT_SET').map((n) => String((n as { id?: string }).id ?? '')));
    const live = livePanels({ findAllWithCriteria: () => frames } as unknown as CensusRoot);
    return { paneled: paneledOf(live.filter((x) => ownPanel(x.node, x.tag)).map((x) => x.tag), setIds), any: live.length > 0 };
  } catch { return { paneled: [], any: false }; }
};
/** #3137 Q3137.7 A: the usage panels in the file, collected a page per turn by `searchPagesYielding`, as a root Clean up's
 *  count and removal search (`panelsCleanCount`, `removeUneditedPanels`): it answers with those frames alone. */
const panelRootYielding = async (): Promise<CensusRoot> => {
  const frames: SearchNode[] = [];
  await searchPagesYielding([], undefined, frames);
  return panelRootOf(frames as readonly PNode[]);
};
const panelRootOf = (frames: readonly PNode[]): CensusRoot => ({ findAllWithCriteria: () => frames }) as unknown as CensusRoot;
/** #4809 (owner decision 2026-12-03, item 2): whether the last panels census found usage panels in the file, for a Docs
 *  record from before #4809 (or none), whose panels count as added only if the file holds some (`storedPanelsOf`). Any
 *  live panel counts, one whose set is gone included, on the read (`panelCensus`' `any`) and the build alike. Null
 *  until a census has run. Not cleared by a write: a legacy file's answer holds until a write keeps the record's own. */
let legacyHasPanels: boolean | null = null;
/** The file's Docs settings, a legacy record's `panels` decided by the last census (not added before one has run). */
const docSettingsNow = () => {
  const s = readDocSettings(figma.root, legacyHasPanels ?? false, legacyHasCover);
  return s.specs || !legacySpecs ? s : { ...s, specs: legacySpecs };
};
/** The record as a save of something else sends it: without the choices, and with no answer for the cover (null), so the file
 *  keeps its own, undecided included. */
const docsBase = () => { const { specs: _s, usage: _u, ...rest } = docSettingsNow(); return { ...rest, cover: null }; };
/** Keep `next` in the file, then tell Docs what it now says, with what the file's own specs and cover decide. */
const keepDocs = (next: unknown): void => { saveDocSettings(figma.root, next, legacyHasPanels ?? false, legacyHasCover); postToUi({ type: 'doc-settings', settings: docSettingsNow() }); };
/** #5410: for a Docs record from before the choice, the specs the last read found: they stand as the Chosen list, so the
 *  file keeps what it had. Null until a read has looked. */
let legacySpecs: OutputChoice | null = null;
/** #4876: per present set, by its definition, how its specs sheet stands, as the last full read left it: none drawn, behind, or
 *  current. Docs and Update file count components, a family as one (`specsByFamily`). A choice made in Docs recounts from it with no
 *  page load. */
let specStates: ReadonlyMap<string, SpecState> = new Map();
/** #4882: the specs measured against the file's own brand, for Docs' state, and the read they came from. Apart from
 *  `specStates`, which Update file measures against the brand its Theme row picks. */
let docsSpecs: { read: unknown; brand: string; states: ReadonlyMap<string, SpecState> } | null = null;
type LiveSpec = { node: PNode; tag: { def: string; set: string } };
const liveSpecsOf = (nodes: readonly PNode[]): LiveSpec[] => nodes.flatMap((node) => { const tag = readSpecTag(node); return tag?.state === 'live' && !node.removed ? [{ node, tag }] : []; });
/** Read every set's spec state from a full read; only a drawn one's key is made, a component at a time.
 *  CAUGHT: nothing due. */
const readSpecs = async (read: SpecRead, input?: BrandInput): Promise<void> => {
  try { specStates = await specStatesOf(read, input); } catch { specStates = new Map(); }
};
type SpecRead = Pick<FileRead, 'ids' | 'nodes' | 'kinds' | 'names' | 'frames'>;
const docsSpecsOf = async (read: SpecRead): Promise<ReadonlyMap<string, SpecState>> => {
  const own = brandOf(undefined), brand = own ? serializeBrandInput(own) : '';
  if (docsSpecs?.read !== read || docsSpecs.brand !== brand) docsSpecs = { read, brand, states: await specStatesOf(read) };
  return docsSpecs.states;
};
const specStatesOf = async (read: SpecRead, input?: BrandInput): Promise<ReadonlyMap<string, SpecState>> => {
  const live = liveSpecsOf(read.frames as readonly PNode[]).filter(({ node, tag }, _i, all) => ownSpec(node, tag, false, all));
  legacySpecs = live.length ? { choice: 'chosen', list: [...new Set(live.map((x) => specLead(x.tag.def)))] } : NONE_KEPT;
  const sets = new Map<string, PNode>(), all = read.nodes.filter((_, i) => read.kinds[i] === 'COMPONENT_SET') as unknown as PNode[];
  read.nodes.forEach((n, i) => { const id = currentDefId(read.names[i]); if (read.kinds[i] === 'COMPONENT_SET' && !sets.has(id)) sets.set(id, n as unknown as PNode); });
  const brand = brandOf(input), materialize = materializerFor(brand);
  // Read once and not for each set: a file holds few of these, and as many frames as it has sheets.
  const untagged = (read.frames as readonly PNode[]).filter((n) => !n.removed && !readPanelTag(n) && !readSpecTag(n));
  await breathe();
  const out = new Map<string, SpecState>();
  // The look before drew a family on one panel, so with one of those the others' sheets are owed too.
  const whole = new Set(live.filter((x) => !x.node.getSharedPluginData?.(SPEC_PANEL_NS, SHEET_KEY)).map((x) => x.tag.def));
  for (const def of read.ids.flatMap(specFamily)) {
    const set = sets.get(def.id);
    if (!set || !hasHome(set, brand)) continue;
    const at = live.find((x) => x.tag.set === String(set.id))?.node;
    // One drawn from the selection before it had its set's tag is behind, whatever it says (#6803).
    const loose = !at && untagged.length > 0 && looseSheets(untagged, { id: String(set.id) }).length > 0;
    out.set(def.id, at ? specPanelBehind(at, specKeyOf(set, def, brand, materialize, brandHasScript(brand) ? turnedIn(all, set) : null)) ?? 'current' : loose || whole.has(specLead(def.id)) ? 'look' : 'missing');
    // A turn for each drawn one: its key reads every variant's stamp.
    if (at) await breathe();
  }
  return out;
};
/** Whether a set with a definition's name gets that component's sheet, under it: any in a file with a brand, and elsewhere only one Prism3
 *  built. A set somebody else named `button`, in a file of their own, is their component. */
const hasHome = (set: unknown, brand: BrandInput | null | undefined): boolean => !!brand || prism3Built(set as never);
const brandHasScript = (brand: BrandInput | null | undefined): boolean => Object.keys(brand?.typography?.scripts ?? {}).length > 0;
/** What a set's sheet is drawn from in this brand. */
const specKeyOf = (set: PNode, def: ComponentDef, brand: BrandInput | null, materialize: (d: ComponentDef) => ComponentDef, turned: unknown): string => {
  const arabic = brandHasScript(brand);
  return specKey(set, def, { materialize, ...(brand?.name ? { brand: brand.name } : {}), rtl: arabic ? currentRtlComponents(brand!.rtlComponents ?? []).filter((id) => id === def.id || RTL_CHOICES[id as keyof typeof RTL_CHOICES]) : null, turned: arabic ? turned as PNode | null : null });
};
/** The components whose spec is kept and is to draw, or drawn and behind, outside Chosen too (#5411): Update file's Specs row, and
 *  what its step draws. */
const specsDue = (): string[] => { const r = specsDocsRow(docSettingsNow().specs ?? NONE_KEPT, specStates, specLead); return [...r.toDraw, ...r.stale.map((s) => s.id)]; };
const specsRow = (): { specs?: string[] } => { const due = specsDue(); return due.length ? { specs: due } : {}; };
/** #5410: a run that writes keeps the older file's answer in its record, so a spec deleted later is known to be missing. */
const settleSpecs = (): void => {
  try { if (legacySpecs?.list.length && !readDocSettings(figma.root).specs) keepDocs({ ...docsBase(), specs: legacySpecs }); } catch { /* the next run keeps it */ }
};
/** #5414: whether the last read found a cover, for a Docs record from before the add. Null until a read has looked. */
let legacyHasCover: boolean | null = null;
/** #5414, #5415: what Update file's Cover row says: once a cover is added, whether it is still to draw or is behind.
 *  Nothing before that, or once it is current. A file not set up lists an added cover whatever its page holds: its first
 *  run draws it. Loads the Cover page alone. */
const coverRowNow = async (setUp: boolean): Promise<{ cover?: 'missing' | 'stale' }> => {
  try {
    const root = figma.root as unknown as CoverRoot;
    await figma.root.children.find((p) => p.name.trim() === TAXONOMY.cover)?.loadAsync?.();
    legacyHasCover = holdsCover(root);
    if (!docSettingsNow().cover) return {};
    const d = await coverDue(root, { api: figma as unknown as CoverApi });
    return d?.state === 'stale' ? { cover: 'stale' } : !setUp || d?.state === 'missing' ? (d?.state === 'current' || d?.state === 'no-version' ? {} : { cover: 'missing' }) : {};
  } catch { return {}; }
};
/** #5414: a run that writes keeps the answer in a record from before the add, so a cover deleted later is drawn again.
 *  CAUGHT: a refused write leaves the record for the next run. */
const settleCover = (): void => {
  try {
    legacyHasCover = holdsCover(figma.root as unknown as CoverRoot);
    if (legacyHasCover && readStoredCover(figma.root) === 'legacy') keepDocs({ ...docsBase(), cover: true });
  } catch { /* the next run keeps it */ }
};
/** Whether the last full read found the file set up, for the badge's recount. */
let lastSetUp = true;
/** #5415: the panel's Cover row is held as it asks for Set up file; read as that run starts. */
let holdCover = false;
/** #4809: whether usage panels are added in this file, for a write (a build, an update) that is about to draw them. A
 *  legacy record is decided by a census of every page (`panelRootYielding`), read afresh here rather than trusted from an
 *  earlier read, and the answer is kept in the record, so this runs once per file: the next run reads the record. CAUGHT:
 *  an unreadable census reads as no panels, and a refused keep leaves the record as it was. #5410: answers which components
 *  they are kept for. */
const panelsAddedNow = async (): Promise<OutputChoice> => {
  if (readStoredPanels(figma.root) !== 'legacy') return usageOf(docSettingsNow());
  try { legacyHasPanels = livePanels(await panelRootYielding()).length > 0; } catch { legacyHasPanels = false; }
  // #6013: a check asks this too, and a check in a newer build's file writes nothing: the census answers for this run alone.
  if (newerFileMessage(figma.root)) return usageOf(docSettingsNow());
  // #4809 review must-fix 1: and Docs is told, so it never holds a stale "not added" for a file whose record now says added
  // (its next save could not lower it, `saveDocSettings`, but it would show the add meanwhile).
  try { writeDocSettings(figma.root, docsBase()); undo.wrote(); postToUi({ type: 'doc-settings', settings: docSettingsNow() }); } catch { /* decided again by the next run */ }
  return usageOf(docSettingsNow());
};
/** #3137 Q3137.3 A: the sets Update file offers a usage panel for, sent only while usage panels are added (#4809). While
 *  they are not, `addablePanels`: how many present sets that lead a family have no panel, the count Docs' add names.
 *  `panelLeads` counts the ones already drawn outside a Chosen list too (#6848), or the row said no component had one. */
const unpaneledNow = (present: readonly string[], paneled: readonly string[]): { unpaneled: string[]; panelLeads: number } | { addablePanels: number } =>
  docSettingsNow().panels ? ((kept) => ({ unpaneled: unpaneledOf(kept, paneled), panelLeads: panelLeadsOf(kept) }))(present.filter((id) => keeps(withDrawn(usageOf(docSettingsNow()), paneled), id))) : { addablePanels: unpaneledOf(present, paneled).length };
/**
 * #3091: A SET ADDED, DELETED OR RENAMED BY HAND DROPS THE CACHED SETS, so the badge's next recount reads the file again
 * instead of counting a set the file no longer holds, or missing one it now does. Figma's `documentchange` reports every
 * edit, by hand, by a collaborator or by a plugin. Under `dynamic-page` it can only be listened to once every page is
 * loaded, so it is registered after the first read of the file's sets, which loads them all (`searchPagesYielding`).
 * The listener costs nothing while no sets are cached (a write clears them, `guarded`). Otherwise it drops them on:
 *   · a component or set created, or a node created that holds one (a frame pasted with sets in it);
 *   · a component or set deleted, or a node deleted that could have held one (a removed node's children cannot be read);
 *   · a component or set renamed: the build finds its sets by name (`presentNames`).
 * Any other edit keeps them, so drawing on the canvas never makes the recount read the file again.
 */
const SET_TYPES: ReadonlySet<string> = new Set(['COMPONENT', 'COMPONENT_SET']);
const HOLDER_TYPES: ReadonlySet<string> = new Set(['COMPONENT', 'COMPONENT_SET', 'FRAME', 'GROUP', 'SECTION', 'PAGE']);
type SetChangeNode = { readonly type?: string; readonly removed?: boolean; findAllWithCriteria?(c: { types: string[] }): readonly unknown[] };
type SetChange = { readonly type: string; readonly node?: SetChangeNode; readonly properties?: readonly string[] };
const movesSets = (changes: readonly SetChange[]): boolean => changes.some((c) => {
  const t = c.node?.type ?? '';
  if (c.type === 'DELETE') return HOLDER_TYPES.has(t);
  if (c.type === 'PROPERTY_CHANGE') return SET_TYPES.has(t) && !!c.properties?.includes('name');
  if (c.type !== 'CREATE' || !HOLDER_TYPES.has(t)) return false;
  if (SET_TYPES.has(t)) return true;
  const n = c.node!;
  if (n.removed || typeof n.findAllWithCriteria !== 'function') return true;
  try { return n.findAllWithCriteria({ types: ['COMPONENT', 'COMPONENT_SET'] }).length > 0; } catch { return true; }
});
let watchingSets = false;
const watchSets = (): void => {
  if (watchingSets) return;
  try {
    figma.on('documentchange', (e) => {
      // #3313, #6790: any change has the next Update check read every set again (`member-views.ts`).
      dropViewsFor(e.documentChanges as Parameters<typeof dropViewsFor>[0]);
      if (presentCache === null || !movesSets(e.documentChanges as readonly SetChange[])) return;
      presentCache = null; panelCache = null; offCache = null; presentRead = null; lastRead = null; presentGen++;
    });
    watchingSets = true;
    watchViews(true);
  } catch { /* a host that refuses the listener: the sets are read again after each write, as before #3091 */ }
};
/**
 * #3110: EVERY PAGE LOADED, ONE AT A TIME, THE THREAD HANDED BACK BETWEEN THEM. Figma loads a page on the main thread
 * and the file freezes while it does: `loadAllPagesAsync` alone on a file of 60 pages held it for about 20 s, the first
 * open of a session (a page stays loaded for the rest of it). One page per turn keeps the file answering between pages.
 * The closing `loadAllPagesAsync` has nothing left to load; it is still called, because under `dynamic-page` the
 * document-wide searches after it (`presentNames`, the update's `locateSets`) need it called. A host whose pages carry
 * no `loadAsync` (a Node shim) skips straight to it. Every read and write in this file that needs every page loads them
 * here, so none of them freezes the file while the read after open is still going.
 */
/** `hand`: how the thread is handed back after each page; a run passes its own `handBack`'s `every` (#4476): a page per
 *  turn while the window is visible, as before, and a hand-back per stretch of work while a hidden window throttles it. */
const loadPagesYielding = async (onPage?: (done: number, total: number) => void, hand: () => Promise<void> = breathe): Promise<void> => {
  // #3170 Q3170.1 A: the read after open says how far it has got, a page at a time (`onPage`), for the status strip.
  const pages = (figma.root.children as readonly { loadAsync?(): Promise<void> }[]).filter((p) => typeof p.loadAsync === 'function');
  if (pages.length) onPage?.(0, pages.length);
  for (const [i, p] of pages.entries()) {
    await p.loadAsync!();
    onPage?.(i + 1, pages.length);
    await hand();
  }
  await figma.loadAllPagesAsync();
};
/** #3110: stage timings for plugin open, kept only when `PRISM3_OPEN_TIMINGS` is an array on the global (a test, or a
 *  debug session, sets it), so a normal run times nothing. Each stage pushes its name and how long it took. */
const timed = async <T>(stage: string, fn: () => T | Promise<T>): Promise<T> => {
  const log = (globalThis as { PRISM3_OPEN_TIMINGS?: unknown }).PRISM3_OPEN_TIMINGS;
  if (!Array.isArray(log)) return fn();
  const t0 = Date.now();
  try { return await fn(); } finally { log.push({ stage, ms: Date.now() - t0 }); }
};
/** The brand a due read, a scoped check or the panel's update measures against (#2909, Q699 A, built on its
 *  recommendation): the brand the panel holds when it sends one, so the counts shown are what the run writes after its
 *  Theme step stores that brand, and a lever not yet applied shows its sets as due on the first opening. Absent (the
 *  read at load, an agent's command), the file's stored brand. */
const brandOf = (panel: BrandInput | undefined): BrandInput | null => {
  if (panel) return panel;
  try { return restoreInput(figma.root); } catch { return null; /* a reader's: defaults. What writes asks `brandToBuild` */ }
};
/** #6076: the brand a run that writes components builds from, or why it can't: from the defaults, the sets would be half the
 *  brand's. A null `input` is a file with no brand. The panel's own is one it is showing, so only the file's is asked about. */
type BuildBrand = { input: BrandInput | null; refused?: { line: string; why: string } };
const brandToBuild = (panel?: BrandInput): BuildBrand => {
  if (panel) return { input: panel };
  let input: BrandInput | null;
  try { input = restoreInput(figma.root); } catch { return { input: null, refused: { line: BRAND_COPY.unread, why: BRAND_COPY.unread } }; }
  const why = brandFault(input);
  return { input, ...(why ? { refused: { line: BRAND_COPY.fault, why } } : {}) };
};
/** The refusal, before anything is written. The engine's reason can name the brand's fonts, so it goes in the cause, which a
 *  problem report leaves out. */
const refuseBrand = (r: NonNullable<BuildBrand['refused']>, sink: ActionSink, def?: string): void => {
  const headline = def ? '✗ not built' : '✗ nothing changed', causes = [{ ...runCause(headline, r.line), reasons: [r.why] }];
  postVerdict(def ? { type: 'component-result', ok: false, declined: true, completed: false, headline, summary: r.line, lines: [r.line], causes } : { type: 'component-update-result', ok: false, declined: true, headline, summary: r.line, lines: [r.line], causes }, sink);
};
/** The ledger entry each def would get if it were built now, against `input`'s brand (#2909 Q2909.8 A, `brandOf`). The
 *  brand's theme is built once for every def (`materializerFor`); a def the engine cannot plan has none, and reads
 *  unrecorded. */
const ledgerNow = (input?: BrandInput, panels?: OutputChoice): ((def: string) => LedgerEntry | null) => {
  const cat = setsOf(brandOf(input)), panel = panelFormatOf(panels, cat); // #3205: on a lead set, today's panel format
  // #3301: each def's entry worked out once per read (`needsPrint` and `dueOf` both ask for every set's).
  const memo = new Map<string, LedgerEntry | null>();
  return (id) => {
    if (memo.has(id)) return memo.get(id)!;
    const d = cat.find(id);
    let e: LedgerEntry | null = null;
    try { e = d ? { ...entryFor(cat.materialize(d)), ...panel(id) } : null; } catch { e = null; }
    memo.set(id, e);
    return e;
  };
};
/** #3301: every present set's entry worked out ahead of `needsPrint` and `dueOf`, handing the thread back once about
 *  `PACE_MS` of it has run: materializing and hashing each def a full library holds was one turn of its own. */
const nowYielding = async (now: (def: string) => LedgerEntry | null, ids: readonly string[]): Promise<void> => {
  const tick = pacer(breathe);
  for (const id of ids) { now(id); await tick(); }
};
/** #3129 Q833 A: THE ADD QUEUE (`add-queue.ts`), on the root's shared plugin data. A def it may hold is one the engine
 *  builds, the test `presentDefs` reads the file by; every read reports it without the sets the file holds (Q3129.2 A)
 *  and without a def the engine no longer builds (Q3129.3 A). Reads never write. */
const queueRoot = (): QueueRoot => figma.root as unknown as QueueRoot;
const queueable = (id: string): boolean => componentDefs.some((d) => d.id === id && !!d.figmaProperties) || RTL_QUEUEABLE.includes(id);
/** #5510 (owner decision L6 A): every right-to-left set a brand may list. Not read off the file's brand: a tick queues the set
 *  at once, before Theme has stored the brand that lists it. */
const RTL_QUEUEABLE = Object.keys(RTL_CHOICES).map((id) => `rtl/${id}`);
const queuedFor = (present: readonly string[]): string[] => visibleOf(readQueue(queueRoot()), queueable, present);
/** Say a line in Figma's own toast, from the list (`notices.ts`, #5484). */
const hostToast: Parameters<typeof tellFigma>[0] = (m, o) => figma.notify(m, o);
const sayNotice = <K extends NoticeId>(id: K, args: Parameters<typeof tellFigma<K>>[2], action?: () => void): { cancel: () => void } | null => tellFigma(hostToast, id, args, action);
/** #4541 (owner decision 2026-12-17: refuse): Documentation's save and the add queue write the file root, so while a run
 *  holds the file (`guard`, any write, the panel's or an agent's) they are refused and write nothing. The words are the
 *  busy refusal's (`busyMessage`), naming the run that holds the file. The panel hears them as a host notice, since its
 *  control goes back to the file's record with the answer; an agent's command fails with them. `null`: nothing holds it.
 *  Not `guarded`: neither write takes the hold itself, so neither is refused behind the other or announced as a run. */
const refusedWhileHeld = (sink: ActionSink): string | null => {
  const held = guard.held();
  const message = held ? busyMessage(held) : newerFileMessage(figma.root); // #6013
  if (!message) return null;
  if (sink === uiSink) { if (held) sayNotice('file-held', [held]); else sayNotice('file-newer-save', [message]); }
  return message;
};
/** The panel's queue write: set or clear `ids`' keys, then clear the keys a read leaves out (the sets the file holds,
 *  the defs the engine no longer builds), and answer with the queue. It writes no layer, so it saves no version. While a
 *  run holds the file it is refused (#4541, `refusedWhileHeld`): the answer is the queue as the file holds it, so a box
 *  ticked during a run goes back. An Update file run ends with one carrying no ids. A run that was stopped leaves sets queued, so the
 *  links its sets are owed are written then, or when the sets left are taken off the queue (#7135). */
const addQueue = async (ids: readonly string[], on: boolean, add = false, sink: ActionSink = uiSink): Promise<void> => {
  const busy = refusedWhileHeld(sink);
  if (busy) {
    // No page read behind the run: the sets as last read, else none (a run drops the cache, so this is the queue as kept).
    sink.post({ type: 'add-queue', ok: false, queued: queuedFor(presentCache ?? []), error: busy });
    return;
  }
  // Started before the first wait, so it is part of the run that ended, and of its one undo step.
  const end = !ids.length;
  if (end && linksOwed) void linkOwed(true, sink);
  let error: string | undefined;
  // #4940: a Components add, kept, is confirmed by the add notice: "again" when the file's queue already held every set it
  // names, else "new" (#4926's rule: new means the queue changed). Read before the write; a refused write shows none.
  const was = readQueue(queueRoot());
  const kind = ids.some((id) => !was.includes(id)) ? 'new' : 'again';
  try { setQueued(queueRoot(), on ? ids.filter(queueable) : ids, on); if (ids.length) undo.wrote(); if (add && on) addNoticeOf(kind); } catch (e) { error = (e as Error)?.message ?? String(e); }
  let present: readonly string[] = [];
  try {
    present = presentCache ?? await presentDefs();
    const stale = staleOf(readQueue(queueRoot()), queueable, present);
    if (stale.length) { clearQueued(queueRoot(), stale); undo.wrote(); }
  } catch { /* the next write clears them */ }
  // #4994 PR B: through the caller's sink: the panel's channel, or an agent's `add-queue`, whose verdict it is.
  // A refused write fails an agent's `add-queue` (review of #5005, S4): the dispatcher reads only `ok`. The panel ignores it.
  sink.post({ type: 'add-queue', queued: queuedFor(present), ...(error ? { ok: false, error } : {}) });
  if (!end && !on && linksOwed && !guard.held()) void linkOwed(false, sink);
};
/** The print of the plans each def would be drawn from now, against `input`'s brand (#3082 Q811 A): the plans a build
 *  hands the executor (`project` in `buildComponents`). A def the engine cannot plan has none. Memoized across calls
 *  (`printMemo`), so the reads after open and the badge's recounts project a stale set once, not once each. */
const printNow = (input?: BrandInput): Printer => {
  const cat = setsOf(brandOf(input));
  const defs = new Map<string, { d: ComponentDef; key: string } | null>();
  const defOf = (id: string): { d: ComponentDef; key: string } | null => {
    if (defs.has(id)) return defs.get(id)!;
    const d = cat.find(id);
    let v: { d: ComponentDef; key: string } | null = null;
    try { if (d) v = { d, key: JSON.stringify(cat.materialize(d)) }; } catch { v = null; }
    defs.set(id, v);
    return v;
  };
  // #3301: one plan projected, then one printed, a step at a time (`Catalog.members`, `printSteps`), so a caller can
  // hand the thread back between them. Drained in one go it is `printOf(figmaAnatomySet(m))`, the print a build records.
  const steps = function* (d: ComponentDef): Generator<void, PlanPrint | null> {
    try {
      const plans: AnatomyPlan[] = [];
      for (const p of cat.members(d)) { plans.push(p); yield; }
      cat.whole(d, plans);
      return yield* printSteps(plans);
    } catch { return null; }
  };
  const keep = (id: string, key: string, p: PlanPrint | null, t0: number): PlanPrint | null => {
    // Each projection is logged as a `print` stage, with its def, when timings are kept (`timed`), so a test can count them.
    const log = (globalThis as { PRISM3_OPEN_TIMINGS?: unknown }).PRISM3_OPEN_TIMINGS;
    if (Array.isArray(log)) log.push({ stage: 'print', ms: Date.now() - t0, def: id });
    if (printMemo.size >= PRINT_MEMO_MAX) printMemo.delete(printMemo.keys().next().value!);
    printMemo.set(key, p);
    return p;
  };
  const print = (id: string): PlanPrint | null => {
    const v = defOf(id);
    if (!v) return null;
    if (printMemo.has(v.key)) return printMemo.get(v.key)!;
    const t0 = Date.now();
    const it = steps(v.d);
    let r = it.next();
    while (!r.done) r = it.next();
    return keep(id, v.key, r.value, t0);
  };
  const paced = async (id: string, tick: () => Promise<void>): Promise<PlanPrint | null> => {
    const v = defOf(id);
    if (!v) return null;
    if (printMemo.has(v.key)) return printMemo.get(v.key)!;
    const t0 = Date.now();
    const it = steps(v.d);
    let r = it.next();
    while (!r.done) { await tick(); r = it.next(); }
    return keep(id, v.key, r.value, t0);
  };
  return Object.assign(print, {
    held: (id: string) => { const v = defOf(id); return !v || printMemo.has(v.key); },
    paced,
  });
};
type Printer = ((def: string) => PlanPrint | null) & {
  readonly held: (def: string) => boolean;
  /** #3301: the same print, projected a plan at a time, offering `tick` a hand-back after each plan. */
  readonly paced: (def: string, tick: () => Promise<void>) => Promise<PlanPrint | null>;
};
/** Prints `ids` ahead of a `dueOf`, handing the thread back after each set it projects, and (#3301) inside a set once
 *  about `PACE_MS` of projecting has run: Button's 576 members took about a quarter of a second in one turn in Node. A
 *  print the memo holds costs no projection, so it yields nothing: a turn per set would make each recount wait on a
 *  timer per stale set. */
const printYielding = async (print: Printer, ids: readonly string[]): Promise<void> => {
  const tick = pacer(breathe);
  for (const id of ids) { if (print.held(id)) continue; await print.paced(id, tick); await breathe(); }
};
/** #3096 into #3090: a set's plans are a function of its materialized def alone (the engine's code is fixed for the
 *  session), so its print is kept by that def's JSON, whatever brand produced it. Projecting is the costly part of a
 *  read under a moved engine or another build (1.2 to 1.4 s for every def in Node): the ledger read at open, the full read after it and
 *  each recount the badge asks would otherwise project the same stale sets again. Bounded, oldest out first. */
const printMemo = new Map<string, PlanPrint | null>();
const PRINT_MEMO_MAX = 256;
/**
 * THE QUIET RE-RECORD (#3082 Q811 A), after a write: each set whose entry names another engine, (#3101) another
 * revision or (#5879) another build (or carries no print, an entry from before Q811 A) and whose plans print now as they did when it was drawn is recorded again under today's
 * engine, against the file's stored brand, which the write has just left. Never at load: a read that wrote the file's
 * root would make opening the plugin an edit of the document, refused on a file the person can only view, and the
 * panel's read carries a brand not yet applied. Until a write records it, the read prints the set and calls it current.
 * One root read; a set's plans are projected only when its entry is stale. A set whose plans the read at open has yet to
 * compare is left for a later write (#5879): printing those here held the thread for all of them in one turn (1.3 s for
 * 76 sets in Node, after another build). CAUGHT: the write is done, and this is bookkeeping.
 */
const restampQuiet = (): void => {
  try {
    const ledger = readLedger(figma.root);
    // #5919: with no panel fields. This reads no page, so it can't tell a set with no panel from one whose panel is behind;
    // the entry keeps its own (`recordSets`), so a panel that is behind still reads due.
    const now = ledgerNow(undefined, NONE_KEPT);
    const stale = Object.keys(ledger).filter((id) => { const e = now(id); return !!e && outdated(ledger[id], e); });
    if (!stale.length) return;
    const print = printNow();
    const unread = new Set(needsPrint(ledger, stale, now).filter((id) => !print.held(id)));
    recordSets(figma.root, quietOf(ledger, dueOf(ledger, stale.filter((id) => !unread.has(id)), now, print), (id) => { const e = now(id); const p = print(id); return e && p ? { ...e, print: p } : null; }));
  } catch { /* read as current by print until the next write */ }
};
/** `fn`, then the quiet re-record (Q811 A): for Theme and the build, two writes Update file runs. The in-place update
 *  calls it after its apply only, since its check is a read. */
const thenRestamp = <A extends unknown[]>(fn: (...a: A) => Promise<void>) => async (...a: A): Promise<void> => { try { await fn(...a); } finally { restampQuiet(); } };
/** #3119: the node that holds `defId`'s set, from a fresh search of every page (`searchPagesYielding`, one page a turn),
 *  by `readPresent`'s rule (`setNodeOf`); `null` for no such set, or a def that draws none. Not the cached read: it runs
 *  straight after a build, which the cache may predate. */
const findSetNode = async (defId: string): Promise<unknown | null> => {
  const d = setsOf(brandOf(undefined)).find(defId);
  if (!d?.figmaProperties) return null;
  return setNodeOf(await searchPagesYielding(['COMPONENT', 'COMPONENT_SET']), d.id, !!d.figmaProperties.emitAsComponents, formerDefIds(d.id));
};
/** #6128: the node each set was last built on, by def, until the panel is told of it. */
const builtNodes = new Map<string, string>();
/** Whether the set just built for `defId` is in the file, asked of that one node as it is now, so a build that landed needs
 *  no search of every page. False when it is gone or renamed, or none was built: the search then answers. */
const justBuilt = async (defId: string): Promise<boolean> => {
  const id = builtNodes.get(defId);
  builtNodes.clear();
  if (!id) return false;
  const n = await figma.getNodeByIdAsync(id).catch(() => null);
  return !!n && !n.removed && n.type === 'COMPONENT_SET' && n.name === defId && pageOf(n) !== null;
};
/** #3119: tell the panel whether the file holds `defId`'s set (`set-in-file`). A search that throws says it does not, so
 *  the drawer offers nothing it cannot show. */
const tellSetInFile = async (defId: string): Promise<void> => {
  let inFile = false;
  try { inFile = (await justBuilt(defId)) || (await findSetNode(defId)) !== null; } catch { /* unreadable → not offered */ }
  postToUi({ type: 'set-in-file', def: defId, inFile });
};
/** #3119: a Build set (the panel's or an agent's, the same entry), then `set-in-file` for the set it built, so a bad
 *  result offers "Show the set in Figma" only when the set is there. Outside the guard: the search is a read, and the
 *  next write need not wait on it. No def builds Button, as `buildComponents` decides. */
const thenTellSet = <R extends unknown[]>(fn: (defId: string | undefined, ...rest: R) => Promise<void>) =>
  async (defId: string | undefined, ...rest: R): Promise<void> => { try { await fn(defId, ...rest); } finally { await tellSetInFile(defId ?? button.id); } };
/** #3119: "Show the set in Figma". Reads and changes the view, never the file. Refused quietly while a write holds the
 *  file (its own page moves are the write's), and answered `set-in-file` false when the set is gone, so the offer goes. */
const showSet = async (defId: string): Promise<void> => {
  if (guard.held()) return;
  let node: unknown | null = null;
  try { node = await findSetNode(defId); } catch { node = null; }
  if (node === null) { postToUi({ type: 'set-in-file', def: defId, inFile: false }); return; }
  await showSetNode({
    setCurrentPageAsync: (p) => figma.setCurrentPageAsync(p as PageNode),
    scrollAndZoomIntoView: (ns) => figma.viewport.scrollAndZoomIntoView(ns as SceneNode[]),
  }, node);
};
/** #6013: a read of a file a newer build wrote: what is there stands, and nothing in it is due or offered, since this build
 *  would put its older drawing back. Said on the canvas once, since the panel shows it only in the Updates drawer. */
let newerSaid = false;
const asNewer = (m: Extract<MainToUi, { type: 'file-sets' }>): Extract<MainToUi, { type: 'file-sets' }> => {
  const error = newerFileMessage(figma.root);
  if (!error) return m;
  if (!newerSaid) { newerSaid = true; sayNotice('file-newer', [error]); }
  return { type: 'file-sets', present: m.present, setUp: m.setUp, due: {}, queued: [], error, newer: true, ...(m.partial ? { partial: true as const } : {}), ...(m.atOpen ? { atOpen: true as const } : {}) };
};
/** `atOpen`: the read after open (#3110), as against an answer to the panel's own `file-sets-request`. It now yields, so
 *  a request asked meanwhile can be answered first; the panel tells the two apart by this. */
const fileSets = async (input?: BrandInput, atOpen = false, seq?: number): Promise<void> => { postToUi({ ...(await readFileSets(input, atOpen)), ...(typeof seq === 'number' ? { seq } : {}) }); };
/** #4994 PR A: the `file-sets` answer itself, what Update file's checklist reads as it opens: posted by `fileSets`, and
 *  read by the agent's `update-file`, so both plan from one read. */
const readFileSets = async (input?: BrandInput, atOpen = false): Promise<Extract<MainToUi, { type: 'file-sets' }>> => {
  try {
    return asNewer(await fileSetsOf(input, atOpen));
  } catch (e) {
    return { type: 'file-sets', present: [], setUp: false, due: {}, queued: [], error: (e as Error)?.message ?? String(e), ...(atOpen ? { atOpen: true as const } : {}) };
  }
};
/** The read itself, throwing as the file does: `update-file` reports a throw through `failureDetail`, which keeps a host
 *  error's class and cuts its message (#4253), where the panel's answer above carries the message as its `error`. */
const fileSetsOf = async (input?: BrandInput, atOpen = false): Promise<Extract<MainToUi, { type: 'file-sets' }>> => {
  {
    // Page 0, the strip's "Reading this file…", was posted with the answer to `ui-ready` (#3301).
    const read = await readPresent(atOpen ? (done, total) => { if (done > 0) postProgress('read', { phase: 'work', item: null, done, total }); } : undefined);
    const present = read.ids;
    // #3137 Q3137.3 A: the sets with no usage panel, from the read's one search for panel tags.
    const unpaneled = unpaneledNow(present, read.paneled);
    // #2909 Q2909.8 A: what is due, from the as-built ledger, one root read (`as-built-ledger.ts`), against the panel's brand.
    // #3082 Q811 A: a set whose engine moved is printed, a set at a time with the thread handed back, and is due only
    // when its plans moved.
    const ledger = readLedger(figma.root);
    const now = ledgerNow(input, withDrawn(usageOf(docSettingsNow()), read.paneled));   // #5411
    const print = printNow(input);
    await nowYielding(now, present);
    await printYielding(print, needsPrint(ledger, present, now));
    // #4809: a set the census found with no panel is the Usage panels group's, not Due for its panel format.
    // #5012 (Q5012.1 B): the sets moved away from their furniture, from the read's own nodes.
    const moved = await movedNow(read), freed = await freedNow(read, input);
    const due = await timed('due (file)', () => dueOf(ledger, present, now, print, { ...read.off, ...unlistedIn(present, setsOf(brandOf(input))) }, 'unpaneled' in unpaneled ? unpaneled.unpaneled : [], moved, freed));
    // #5412: what drawing a spec would build first, read from the same search.
    // #4809: a legacy Docs record is decided by the census this read ran, so Docs learns whether panels count as added.
    // #5414: and the cover, by the file's own.
    const setUp = isSetUp(rootOver(read) as unknown as Parameters<typeof isSetUp>[0]);
    lastSetUp = setUp;
    const cover = await coverRowNow(setUp);
    // #4876: the specs, from the same read.
    await readSpecs(read, input);
    // #5410: and so is one from before the specs' choice, by the specs the file holds.
    if (readStoredPanels(figma.root) === 'legacy' || readStoredCover(figma.root) === 'legacy' || !readDocSettings(figma.root).specs) postToUi({ type: 'doc-settings', settings: docSettingsNow() });
    // #3467 (Q3 A, Q4 A): what Set up file owns and the file lacks, beside `setUp` (P8). Update file shows its Set up file
    // step while this lists anything. CAUGHT: a failed read lists nothing. After the reads above, which decide what an older
    // Docs record keeps (#5826).
    let setupIncomplete: string[] = [];
    try { setupIncomplete = await setupIncompleteOf({ root: rootOver(read), variables: figma.variables } as unknown as IncompleteApi); } catch { /* none listed */ }
    // #4100: how many of the read's icons nothing builds any more, so the Queue asks the check about them even with no set due.
    const names = retireNames(brandOf(input)?.icons);
    const retired = read.nodes.filter((n, i) => read.kinds[i] === 'COMPONENT' && isRetired(n, read.names[i], names)).length;
    // #5510 (review of #6604): what each right-to-left set waits for. The queue can hold one this brand doesn't list, since a
    // tick queues it before Theme stores the brand that does, so both answers are the file's own, not only that brand's.
    const queued = queuedFor(present), rtlSets = setsOf(brandOf(input)).defs.slice(componentDefs.length).map((d) => d.id);
    const noArabicType = (rtlSets.length > 0 || [...queued, ...present].some(isRtlName)) && !(await hasScriptMode(figma, { collection: SCRIPT_COLLECTION, mode: 'arabic' }));
    return { type: 'file-sets', ...(rtlSets.length ? { rtlSets } : {}), ...(noArabicType ? { noArabicType: true as const } : {}), ...(retired ? { retired } : {}), present, setUp, ...cover, due, queued, ...(setupIncomplete.length ? { setupIncomplete } : {}), ...unpaneled, ...specsRow(), ...(atOpen ? { atOpen: true as const } : {}) };
  }
};
/**
 * #3110: WHAT IS DUE AT OPEN, FROM THE ROOT LEDGER ALONE: no page is loaded, so the panel is ready at once on a file of
 * any size. The ledger holds one entry per set Prism3 wrote, at the root, so the sets it names are the ones read as
 * present, against the stored brand, as the read at load always was. It cannot see a set it holds no entry for (built
 * before it, or by hand), nor one deleted since, nor whether Set up file has run, so the answer says it is `partial`:
 * the panel shows such a set as Checking, and Update file's checklist never opens on it. The full read follows, a page
 * at a time (`fileSets`), and replaces it. Both carry `atOpen`, so the panel keeps an answer it asked for meanwhile.
 */
/** #3300 B: what is due from the root ledger alone, against the stored brand (or `input`), as the read at open finds it:
 *  no page loaded, so it is `partial` (`ledgerSets` says what it cannot see). Shared by `ledgerSets` and `context`. */
const ledgerDue = async (time: <T>(stage: string, fn: () => T | Promise<T>) => Promise<T> = async (_s, fn) => fn()) => {
  const ledger = await time('ledger read', () => readLedger(figma.root));
  // #3770: an entry under an id the def was renamed from names the set too (`formerEntry`); `dueOf` reads it due.
  const present = setsOf(brandOf(undefined)).defs.filter((d) => d.figmaProperties && (ledger[d.id] || formerEntry(ledger, d.id))).map((d) => d.id);
  // #3096 into #3090: the ledger's read prints too, as `fileSets` does, against the same stored brand: without a print
  // a printed set under a moved engine reads `unrecorded`, and the panel's first answer would disagree with the full
  // read on what is due. Printing projects the plans in memory and loads no page, a set at a time with the thread
  // handed back; the full read after it finds those prints memoized.
  const now = ledgerNow();
  const print = printNow();
  await nowYielding(now, present);
  await printYielding(print, needsPrint(ledger, present, now));
  const due = await time('due (ledger)', () => dueOf(ledger, present, now, print));
  return { ledger, present, due };
};
const ledgerSets = async (): Promise<void> => {
  try {
    const { present, due } = await ledgerDue(timed);
    // `setUp` is not read: it needs a document-wide search, so every page loaded. Only the checklist reads it, and the
    // checklist waits for the full read.
    postToUi(asNewer({ type: 'file-sets', present, setUp: false, due, queued: queuedFor(present), partial: true, atOpen: true }));
  } catch { /* the full read follows and says why */ }
};

/** #3081 Q810 A: the badge's live recount. It counts what is due against the panel's brand, and whether the file holds
 *  that brand, so Theme counts as one item until Apply Theme stores it. It runs one root read for the ledger and one for
 *  the stored brand, and materializes each present set once. It never runs the full check, and it reuses the sets the
 *  last read found (`presentCache`). The panel debounces its requests; `seq` lets it drop an answer a newer one has
 *  replaced. */
/** #3422 Q44.1 A: the print of what Apply Theme would write for the panel's brand, for the last brand asked about. A
 *  slider's recounts each ask once (about 0.2 s of planning); the same brand asked again is free. */
let emissionMemo: { key: string; print: string; record: ThemeRecord; plans: ThemePlans } | null = null;
const emissionMemoOf = (input: BrandInput): { print: string; record: ThemeRecord; plans: ThemePlans } => {
  const key = serializeBrandInput(input);
  if (emissionMemo?.key !== key) { const plans = themePlans(input); emissionMemo = { key, print: emissionOf(plans), record: recordOf(plans), plans }; }
  return emissionMemo;
};
const emissionNow = (input: BrandInput): string => emissionMemoOf(input).print;
/** #5198 slice 2 (Q5198.4, .5, .7): what Theme would change, from the value record Apply Theme last stamped to the record
 *  of what it would write for the panel's brand. Null while Theme would change nothing, and for a file with no whole
 *  record (themed before the record, or by a write that stopped): the drawer then draws no chevron. */
const themeDetailOf = (input: BrandInput | undefined, due: boolean, modesWere?: unknown): ThemeDetail | null => {
  if (!input || !due) return null;
  try {
    const was = readValueRecord(figma.root);
    return was ? detailOf(recordAsRenamed(was, modeNamesOf(figma.root, input, modesWere), modeKeysOf(input)), emissionMemoOf(input).record) : null;
  } catch { return null; }
};
/** #3081 Q810 A, #3422 Q44.1 A: whether Theme would change the file: it does not hold the panel's brand, or the brand's
 *  variables and styles were written by another emission than this plugin's (an engine update under the same brand). */
const themeDiffers = (input: BrandInput | undefined): boolean => !!input && themeDue(figma.root, input, () => emissionNow(input));
/** #4472: the added brands in the brand the file holds, by slug, or undefined where it holds none this build reads. */
const heldBrands = (): string[] | undefined => {
  try {
    const held = restoreInput(figma.root);
    return held ? [...new Set(modesAsBrands(held.customModes ?? [], fileBrandSlug(held.id, held.root ?? 'prism')).map((c) => c.brand))] : undefined;
  } catch { return undefined; }
};
/** #6017: with nothing else for Theme to change, the fonts its last run lacked: Theme is due when one can be used now, and
 *  the row names them either way. The host's font list is read only for a file whose run lacked one. */
/** #6315: a face Figma listed and would not load, asked for again, once a session: one that loads now makes Theme due. */
const faceLoads = new Map<string, Promise<boolean>>();
const loadsNow = (f: { family: string; style: string }): Promise<boolean> => {
  const k = `${f.family}|${f.style}`;
  if (!faceLoads.has(k)) faceLoads.set(k, figma.loadFontAsync(f).then(() => true, () => false));
  return faceLoads.get(k)!;
};
const themeFontsNow = async (input: BrandInput | undefined): Promise<{ due: boolean; fonts: string[] } | null> => {
  const left = input ? readLeftOut(figma.root) : [];
  if (!left.length) return null;
  const styles = await availableStylesByFamily(figma), loaded = new Set<unknown>();
  for (const f of left) { const face = listedFace(f, styles); if (face && await loadsNow(face)) loaded.add(f); }
  const { back, missing } = fontsNow(left, styles, (f) => loaded.has(f));
  return { due: back.length > 0, fonts: back.length ? back : missing };
};
/** #5402: the Queue's Theme row for an agent, against the brand on the panel's screen as the panel's own row is, or the
 *  file's when the panel has asked nothing yet: `brand`, the file doesn't hold it; `engine`, it does, and this Prism3 writes
 *  it another way; `fonts` (#6017), a font its last run lacked can be used now; `setup`, the row a file not set up lists
 *  whatever it holds. Null while Theme would change nothing. */
const themeRow = async (setUp: boolean): Promise<'brand' | 'engine' | 'fonts' | 'setup' | null> => {
  const want = panelInput ?? brandOf(undefined);
  if (!want || !holdsInput(figma.root, want)) return 'brand';
  return themeDiffers(want) ? 'engine' : (await themeFontsNow(want))?.due ? 'fonts' : setUp ? null : 'setup';
};
/** #678 (owner decision Q-HE4 A): WHAT SOMEBODY CHANGED IN THE THEME, for the Theme row's list. The file is read once after each check of it the panel asks for and after each write, never for a change of
 *  setting: the same edits are then set beside the new brand. `null` in `here`: nothing in the file says what Prism3 left there. */
let themeLook: { here: EditedHere[]; look: ThemeLook | null; runs: number; /** The brand a look that can't say was taken for. */ brand: string } | 'due' | null = null;
let themeLooks = 0;
const sendThemeEdits = async (input: BrandInput | undefined, modesWere?: unknown): Promise<void> => {
  if (!input || !themeLook || guard.held()) return;   // a write holds the file: the recount after it asks again
  const mine = ++themeLooks, runs = guard.runs(), brand = markOf(input);
  // Where nothing says whose the values are, the list is what this brand would change, so it is read again for another.
  if (themeLook === 'due' || themeLook.runs !== runs || (!themeLook.look?.sure && themeLook.brand !== brand)) {
    const look = await lookAtTheme(figma, await readValues(figma, handBack()), () => ({ input, modesWere }), handBack()).catch(() => null);
    const here = look ? await editsIn(figma, look) : [];
    if (mine !== themeLooks) return;   // asked again since: the newer one answers
    if (guard.held() || guard.runs() !== runs) { themeLook = 'due'; return; }   // a write began during the read
    themeLook = { here, look, runs, brand };
  }
  const { here, look } = themeLook, { plans } = emissionMemoOf(input);
  const contrast = look ? brokenPairsLine(brokenPairs(plans, here)) : '', written = writtenBy(plans), named = stylesBy(plans);
  postToUi({ type: 'theme-edits', list: look && editsBeside(here, written, named), ...(look?.print ? { print: look.print } : {}), ...(look && !look.sure && look.moved.length ? { unsure: true as const } : {}), ...(contrast ? { contrast } : {}) });
};
const fileDue = async (input: BrandInput | undefined, seq: number, modesWere?: unknown): Promise<void> => {
  try {
    const newer = newerFileMessage(figma.root); // #6013: nothing is due from an older build
    if (newer) throw new Error(newer);
    const cached = presentCache !== null && panelCache !== null && offCache !== null ? { ids: presentCache, paneled: panelCache, off: offCache } : null;
    const read = cached && lastRead ? lastRead : cached ? null : await readPresent();
    const { ids: present, paneled, off } = cached ?? read!;
    // #5012: read afresh each recount from the last read's nodes, so a set dragged since is counted (a move does not
    // drop the cached sets, `movesSets`: the move is read here instead, with no page load).
    const moved = read ? await movedNow(read) : [], freed = read ? await freedNow(read, input, true) : [];
    // #3137 Q3137.3 A: the panels switch is read each time (one root read), so turning it on recounts with no page load;
    // the census is the last read's (`panelCache`), kept beside its sets.
    const unpaneled = unpaneledNow(present, paneled);
    // #3096 into #3090: printed as `fileSets` prints, against the panel's brand, or an engine-moved set whose drawing
    // changed would read `unrecorded` and the badge would not count it while the checklist lists it as Due.
    const ledger = readLedger(figma.root);
    const now = ledgerNow(input, withDrawn(usageOf(docSettingsNow()), paneled));   // #5411
    const print = printNow(input);
    await nowYielding(now, present);
    await printYielding(print, needsPrint(ledger, present, now));
    const differs = themeDiffers(input), waiting = differs ? null : await themeFontsNow(input);
    const theme = differs || !!waiting?.due;
    postToUi({ type: 'file-due', seq, present, theme, themeDetail: themeDetailOf(input, theme, modesWere), brands: heldBrands(), ...(waiting?.fonts.length ? { themeFonts: waiting.fonts } : {}), due: dueOf(ledger, present, now, print, { ...off, ...unlistedIn(present, setsOf(brandOf(input))) }, 'unpaneled' in unpaneled ? unpaneled.unpaneled : [], moved, freed), queued: queuedFor(present), ...unpaneled, ...specsRow(), ...await coverRowNow(lastSetUp) });
    await sendThemeEdits(input, modesWere).catch(() => undefined);   // its own answer, so the count never waits for it
  } catch (e) {
    postToUi({ type: 'file-due', seq, present: [], theme: false, due: {}, queued: [], error: (e as Error)?.message ?? String(e) });
  }
};

/** The specs sheets, as `editedPanels` reads them: a component's in its place, and one drawn from a selection wherever it is. A sheet with
 *  no record of what it held is one somebody changed while it was drawn (`drawSheet`), so it is read, as the next draw reads it. */
const SPEC_EDITS = { read: (n: PNode) => readSpecTag(n) ?? (readPanelTag(n) ? null : readLooseSheet(n)), recorded: (n: PNode) => specRecorded(n) || !!n.getSharedPluginData?.(SHEET_NS, SHEET_KEY), reads: specPanelRead, onlyWritten: async (n: PNode) => (await sheetRead(n)) !== 'edited' };
/** #4882: why each Docs output's last draw failed, while the plugin is open (`docs-state.ts`). */
const docsFailed = docsFailures();
const noteCover = (o: CoverOutcome): void => { docsFailed.note('cover', o.did === 'none' ? [] : ['cover'], o.did === 'none' && o.skipped ? { cover: o.skipped } : {}); };
/** #4882: what each Docs output is in this file, for Docs' rows: the rules in `docs-state.ts` over the read Update file's rows
 *  count from, so the two never disagree. With that read cached it loads no page. `edits`: then the layers of every drawn sheet
 *  against what was drawn, handing the thread back as it goes; a newer request or a write ends that. Everything is measured against
 *  the brand in the file, not the one on the panel's screen: Docs' Update file writes no Theme, so it draws from what the file has. */
let docsPass = 0;
/** The answer a write put off (`busy`), sent once it is over: not every write has the panel ask again. */
let docsOwed: (() => Promise<void>) | null = null;
const docsAgain = (): void => { const owed = docsOwed; docsOwed = null; if (owed) void owed(); };
const docsState = async (seq: number, edits: boolean): Promise<void> => {
  // A write that started since is over it, one already finished included.
  const mine = ++docsPass, runs = guard.runs(), over = (): boolean => mine !== docsPass || guard.runs() !== runs;
  docsOwed = null;
  const answer = (m: { state: DocsState | null; busy?: true; error?: string }): void => { postToUi({ type: 'docs-state', seq, ...m }); };
  const busy = (): void => {
    answer({ state: null, busy: true });
    if (mine !== docsPass) return;   // the newer request answers
    docsOwed = () => docsState(seq, edits);
    if (!guard.held()) docsAgain();
  };
  try {
    if (guard.held()) return busy();
    const newer = newerFileMessage(figma.root); // #6013: nothing is due from an older build
    if (newer) return answer({ state: null, error: newer });
    const read = lastRead ?? await readPresent();
    const specs = await docsSpecsOf(read);
    const setUp = isSetUp(rootOver(read) as unknown as Parameters<typeof isSetUp>[0]);
    const root = figma.root as unknown as CoverRoot;
    await figma.root.children.find((p) => p.name.trim() === TAXONOMY.cover)?.loadAsync?.();
    legacyHasCover = holdsCover(root);
    const cover = await coverDue(root, { api: figma as unknown as CoverApi }), moved = await movedNow(read);
    const docs = docSettingsNow(), usage = usageOf(docs), leads = read.ids.filter(leadsPanel);
    const now = ledgerNow(undefined, withDrawn(usage, read.paneled)), ledger = readLedger(figma.root);
    await nowYielding(now, read.paneled);
    const usageNow = usageRow({ choice: usage, leads, paneled: read.paneled, moved, off: read.off, was: ledger, now });
    // Which of the due ones wait for their component: Update file draws a usage sheet on its component's own update.
    const owed = [...usageNow.toDraw, ...usageNow.stale.map((s) => s.id)], print = printNow();
    await nowYielding(now, owed);
    await printYielding(print, needsPrint(ledger, owed, now));
    const waits = usageWaits(usageNow, dueOf(ledger, owed, now, print, read.off, usageNow.toDraw, moved));
    // The theme's variables and styles, across turns: a newer request or a write ends the read where it is.
    const cat = await readStyleGuideCatalog(read, () => { if (over()) throw OVER; });
    if (over()) return busy();
    const stays = !docs.cover && holdsCover(root) && !(await removableCover(root, figma));
    if (over()) return busy();
    const rows: DocsState = {
      guides: guidesRow(cat, guidesNow()),
      usage: waits.length ? { ...usageNow, waits } : usageNow,
      specs: specsDocsRow(docs.specs ?? NONE_KEPT, specs, specLead),
      cover: coverRow(!!docs.cover, cover, setUp, stays),
    };
    const outputs = ['guides', 'usage', 'specs', 'cover'] as const;
    const state = Object.fromEntries(outputs.map((o) => { const failed = docsFailed.of(o, rows[o]); return [o, failed.length ? { ...rows[o], failed } : rows[o]]; })) as unknown as DocsState;
    answer({ state });
    if (!edits) return;
    // Half a slice: the thread is handed back between sheets only, and the largest usage panel is most of a slice by itself.
    const pace = pacer(breathe, PACE_MS / 2), tick = async (): Promise<void> => { await pace(); if (over()) throw OVER; };
    const frames = read.frames as readonly PNode[], api = { root: panelRootOf(frames) }, own = editedCover(root);
    answer({ state: {
      guides: { ...state.guides, edited: (await editedTables(figma.root.children as unknown as Parameters<typeof editedTables>[0], tick)).map((e) => (e.aside && e.name.endsWith(ASIDE.unsure) ? { ...e, unsure: true as const } : e)) },
      usage: { ...state.usage, edited: await editedPanels(api, frames, USAGE_EDITS, tick) },
      specs: { ...state.specs, edited: await editedPanels(api, frames, SPEC_EDITS, tick) },
      cover: { ...state.cover, edited: own ? [{ ...own, id: 'cover' }] : [] },
    } });
  } catch (e) {
    if (e !== OVER) answer({ state: null, error: (e as Error)?.message ?? String(e) });
    // The layers were still being read when a run started: read again once it is over.
    else busy();
  }
};

/**
 * THE BACKGROUND HAND-EDIT PASS (#2909 Q2909.8 A), after load: each set the file holds, a set at a time, its members read
 * against their as-built records (`handEditsOf`), each answer posted as it lands so the panel fills its statuses in.
 * The thread is handed back between members and between sets. A newer request ends an older pass where it is, and so
 * does a write starting (`guard`), whose result the next pass reads.
 */
/**
 * #3301: WHAT THE HAND-EDIT PASS NEEDS TO FIND A SET, and no more. The pass reads a set's members against their own
 * records, so it needs the set's name, not its plans: a set is named by its def's id (`figmaAnatomyPlan` names every
 * member's component `def.id`), and `locateSets` falls back to `t.def` when a target carries no plans. Projecting every
 * set's plans only to read that name cost one full projection per set at open (Button's alone about 0.1 s in Node). A
 * single-component def (#2296) is read by its plans' coordinates, so its plans are projected, a member at a time, with
 * the thread handed back once about `PACE_MS` of it has run. `null` for a def this build does not know.
 * #4280: `cat` is the pass's own, so the brand's theme is built once a pass, at the first set that needs it.
 */
const passTarget = async (id: string, cat: Catalog, tick: () => Promise<void>): Promise<UpdateTarget | null> => {
  const d = cat.find(id);
  if (!d?.figmaProperties) return null;
  if (!d.figmaProperties.emitAsComponents) return { def: d.id, plans: [] };
  try {
    const plans: AnatomyPlan[] = [];
    for (const p of cat.members(d)) { plans.push(p); await tick(); }
    return { def: d.id, plans: cat.whole(d, plans), single: true };
  } catch { return null; }
};
/** #3364, #6790: the file's variables and saved brand noted as they are now, so the reads kept under others are dropped. */
const printViews = async (): Promise<void> => {
  const vars = await variablesPrint(figma);
  let brand: string | null;
  try { brand = JSON.stringify(restoreInput(figma.root) ?? null); } catch { brand = null; }
  notePrint(vars === null || brand === null ? null : `${brand}\n${vars}`);
};
/** A set about to be read: what it answers keeps that read for the next check, unless anything moved meanwhile. */
const beginView = (): ((view: HostSetView) => Promise<void>) => {
  const since = viewEpoch();
  return async (view) => { await printViews(); keepView(view, since); };
};
let handPass = 0, handPassOwed = false; // #3804: a pass a write ended is owed, and the write's end (`guarded`) asks for it again.
const handEditsPass = async (): Promise<void> => {
  const mine = ++handPass; handPassOwed = false;
  const stale = (): boolean => mine !== handPass || (guard.busy() && (handPassOwed = true)); // #3737: ANY write holding the file (one hold since #3697 R7), prune included; it owes the pass (#3804). A newer pass owes nothing.
  try {
    // #5190: the read the file read at open just made, while nothing has moved a set since; else a read of its own.
    const read = lastRead ?? await readPresent();
    const present = read.ids;
    // #3170: each set is found in the read just made, never by a search of the whole file per set, each in its own turn.
    const host = { ...hostApi(), root: rootOver(read) } as unknown as UpdateHost;
    let names: ReturnType<typeof hostPorts> | undefined;   // #6969
    const tick = pacer(breathe);
    const cat = setsOf(brandOf(undefined));
    // #3364: the file's variables as the pass reads under them, so a check after a value edit reads every set again.
    await printViews();
    for (const id of present) {
      if (stale()) return;
      const t = await timed('plan', () => passTarget(id, cat, tick));
      if (!t) { await breathe(); continue; }
      await breathe();
      if (stale()) return;
      let r: Awaited<ReturnType<typeof handEditsOf>> = null;
      // #3313: the set's read kept for the Update check, unless the file changed while it was read.
      const keep = beginView();
      let read1: HostSetView | null = null;
      try { r = await handEditsOf(host, t, breathe, (view) => { read1 = view; }, () => (names ??= hostPorts(host))); if (read1) await keep(read1); } catch { r = null; }
      if (stale()) return;
      if (r) postToUi({ type: 'hand-edits', def: t.def, members: r.members, edited: r.edited, edits: r.edits });
      await breathe();
    }
    if (!stale()) postToUi({ type: 'hand-edits', done: true });
  } catch { if (mine === handPass) postToUi({ type: 'hand-edits', done: true }); }
};

/**
 * THE FULL CHECK, SCOPED TO THE FLAGGED SETS (#2909 Q2909.8 A): the update's dry run (`previewUpdate`), as the agent's
 * `update-components` check runs it, over only the sets Update file's checklist lists as due, so its counts and the
 * `previewHash` an apply must echo stay exact. A read: never guarded, never a verdict in Activity.
 */
let checkTurn = 0;
/** #7012: what the panel's last check found of each value without its variable. A check starts it over, but for one inside a run of Update file,
 *  whose Theme step may have written the variable since: that one, and the update, go by what the person was shown. */
let judged: Judged = new Map(), pressed: number | null = null;
const checkSets = async (defs: readonly string[], input?: BrandInput, seq?: number): Promise<void> => {
  const of = seq === undefined ? {} : { seq };
  // #6790: the panel reads only its last check's answer, so an earlier one still going stops. The sets it read are kept.
  if (pressed === null) judged = new Map();
  const found = judged;
  const mine = seq === undefined ? null : ++checkTurn, over = (): boolean => mine !== null && mine !== checkTurn;
  try {
    // #3302 Q3302.1–.3 A: how far the check has got, for the dialog's foot and its rows: once every set is found, then as
    // each is checked. A def the engine could not plan is checked already. Each set's line is its own preview's, ahead of
    // what the answer works out over every set (`CheckProgress`); the answer below replaces it.
    const { r, check } = await checkScoped(defs, input, (p, total, before) => over() || postToUi({
      type: 'update-check-progress', ...of, done: before + p.done, total, next: p.next,
      ...(p.set?.preview ? { set: checkedSetOf({ ...p.set.preview, breaking: breakingOf(p.set.preview) }, p.set.def) } : {}),
    }), over, found, pressed === null);   // #5484: a run's own check has nobody to read its lists
    // #6636: the moves are the file's, whichever sets the check was scoped to (`pageMoves`).
    const moves = r.pageMoves?.length ? { moves: { sets: r.pageMoves.length, about: !!r.about && r.about.state !== 'no-cover' } } : {};
    if (!over()) postToUi({ type: 'update-check', ...of, ...check, ...moves });
  } catch (e) {
    if (over()) return;
    postToUi({ type: 'update-check', ...of, previewHash: '', missing: [], refused: [], sets: [], error: failureDetail(e) });   // #6758: a run's second check ends in Activity, so in the form a report cuts
  }
};
/** #5622: the hashes the checks have given since the plugin opened, so a confirm's refusal says "the file changed" only of
 *  one a check gave. `sets` is the panel's check and `update-components`'; `file` is `update-file`'s own.
 *  Only an agent's confirm is told so: the panel sends no hash a person typed, so its refusal keeps the first sentence. */
const issued = { sets: new Set<string>(), file: new Set<string>(), docs: new Set<string>() };
/** #4994 PR A: the scoped check itself, the panel's (`checkSets`) and the agent's `update-file`'s: the update's dry run
 *  over `defs`, its `previewHash`, and each set as the checklist reads it (`checkedSetOf`). `onProgress` gets each reading
 *  with the check's total and how many sets were settled before it started (a def the engine could not plan). */
const checkScoped = async (defs: readonly string[], input: BrandInput | undefined, onProgress?: (p: CheckProgress, total: number, before: number) => void, over: () => boolean = () => false, asked?: Judged, lists = false) => {
  const hand = async (): Promise<void> => { await breathe(); if (over()) throw OVER; };
  const { targets, refused, badBrand } = await updateTargets(defs, input);
  if (badBrand) throw new Error(`${badBrand.line} ${badBrand.why}`);
  // #3177: `previewUpdate` loads and searches the file a page per turn, once, for every set it reads.
  // #3313, #6790: each set read before, by the pass at open or by a check, is laid against as it was read then, while nothing
  // Figma reports, no variable, no saved brand and no write has moved since (`member-views.ts`).
  const total = targets.length + refused.length;
  let usedAt: number | null = null;
  const preview = (reuse: boolean) => previewUpdate(figma as unknown as UpdateHost, targets, hand, undefined,
    { view: (id) => { const v = reuse ? keptView(id) : undefined; if (v) usedAt ??= viewEpoch(); return v; }, under: printViews, begin: beginView },
    onProgress ? (p) => onProgress(p, total, refused.length) : undefined, retireNames(brandOf(input)?.icons), undefined, undefined, asked, lists);
  let r = await preview(true);
  // #6790: a change heard only once a kept read had been used: the check starts over, and reads every set itself.
  if (usedAt !== null) { await printViews(); await hand(); if (usedAt !== viewEpoch()) r = await preview(false); }
  r.refused.push(...refused);
  // `previewUpdate` adds a preview for each target it found, in the targets' order, and names the rest as missing or
  // refused, so the found targets pair with the previews one to one.
  const found = targets.filter((t) => !r.missing.includes(t.def) && !r.refused.some((x) => x.def === t.def));
  const previewHash = previewHashOf(r);
  issued.sets.add(previewHash);
  return { r, check: { previewHash, missing: r.missing, refused: r.refused, ...(r.retire ? { retire: r.retire } : {}), ...sizesOfferOf(r.sets.map((p, i) => ({ p, def: found[i]?.def ?? p.set }))), sets: r.sets.map((p, i) => checkedSetOf(p, found[i]?.def ?? p.set, r.sets)) } };
};

/**
 * UPDATE FILE FOR AN AGENT (#4994 PR A): the Updates drawer's Components · out of date group, planned and applied by the panel's own code, so a
 * bridge run and a panel run cannot diverge (JOB 129: the panel listed nothing, `update-components` listed 74). It reads
 * what the checklist reads as it opens (`fileSetsOf`, which `readFileSets` answers the panel from), against the file's stored brand (no Theme step: an agent writes
 * a theme with `apply-theme`); takes the checklist's default ticks (`defaultTicks`: every Due set, the Usage panels group
 * while it lists a set, each Kept edits set left kept) with Theme and Set up file unticked, and `update-components`' choices (each Kept edits set's own among them); scopes the check as the checklist
 * does (`checkScopeOf`) and runs it (`checkScoped`); and lists the Queue's rows from the list the drawer draws
 * them from (`queueListOf`, #5402, with `blockedDueOf`), Theme (`themeRow`) and the To add queue as the file holds it. The
 * apply (a `previewHash`) checks again, refuses if the file no longer hashes as the agent's check did, takes the sets the
 * update step would (`updateDefsOf`), checks those again when they differ from what was checked (`recheckFirst`), and
 * runs `updateComponents`, the action the panel's `update-sets` runs, whose verdict it is. The other steps (Set up file,
 * Theme, To add, Style guides) are their own commands, and are not run here.
 */
const updateFile = async (previewHash: string | null, choices: UpdateChoices | undefined, sink: ActionSink): Promise<void> => {
  try {
    const read = await fileSetsOf();
    const f = { ...read, error: null }, queue = read.queued;
    // The panel's catalog is `catalogOf(componentDefs)`, in `componentDefs`' order: the order these rules read. Theme and
    // Set up file unticked, whatever the panel would open with: this runs neither, so a set only Theme's write unblocks
    // stays blocked (`updatableOf`), as it would in the panel with Theme unticked.
    // A Kept edits set's own choice (`choices.sets`) is its choice in the checklist (#3421).
    // #5510: then the brand's right-to-left sets, and the ones the file holds that it doesn't list, which are named as off.
    const cat = setsOf(brandOf(undefined)), order = [...cat.defs, ...Object.keys(unlistedIn(f.present, cat)).map((id) => ({ id }))];
    const ticks = { ...defaultTicks(order, f, queue), setup: false, theme: false, kept: new Map(Object.entries(choices?.sets ?? {}).flatMap(([id, c]) => c.handEdits ? [[id, c.handEdits] as const] : [])) };
    const listed = queueListOf(order, f, queue), { due, kept, off, panels } = listed; // #5402: the drawer's own rows
    const scope = checkScopeOf(due, ticks, panels, kept);
    const agent = agentReadings(sink, 'update');
    const { r, check } = await checkScoped(scope, undefined, (p) => agent({ phase: 'check', item: p.next, done: p.done, total: p.total }));
    const blocked = blockedDueOf(due, check, false);
    // #5415: the cover, once one is added: to draw or behind, by the same plan the confirm runs. On a file not set up it is
    // listed (`listed.cover`, #5402) and not owed here: Set up file draws it.
    const coverOwed = coverIsWork(r.cover) ? r.cover!.state : null;
    const updates = updateDefsOf(ticks, check, panels, kept);
    // #5402: the style-guide tables the panel's Queue lists, by the same rule, from the same catalog. CAUGHT: a catalog that
    // could not be read lists none, as the panel's row does, and the answer says so (#6134).
    let guides: { cat: Awaited<ReturnType<typeof readStyleGuideCatalog>>; keys: string[] } | null = null, unread = '';
    try { const cat = await readStyleGuideCatalog(); guides = { cat, keys: [...guidesRunOf(cat, guidesNow())].map((i) => cat.tables[i].key) }; } catch (e) { unread = `style guide failed: ${failureDetail(e)}`; }
    // #4876: the specs the panel's Queue lists, from the read above.
    const specs = f.specs ?? [];
    // #6134, the words approved by the owner, 2027-01-01. Nothing is owed where Docs keeps no style guides, so nothing is said there. A run that left them is a warning,
    // as the panel's own is (#6016). Figma's words go in the cause.
    const missed = unread && !guidesNone() ? 'Style guides were left out, because Prism3 couldn’t read the file’s variables and styles. Run Update file again.' : null;
    type Verdict = Extract<MainToUi, { type: 'component-update-result' }>;
    const told0 = (m: Verdict): Verdict => {
      if (!missed) return m;
      const causes = [...m.causes ?? [], cause('warn', null, 'Style guides not checked', [unread])];
      return previewHash === null ? { ...withNoteAhead(m, missed), causes } : { ...withNoteAhead(m, missed), causes, ok: false, completed: m.ok || !!m.completed, headline: m.headline.replace(/^✓/, '⚠') };
    };
    const noted: ActionSink = missed ? { ...sink, post: (m) => sink.post(m.type === 'component-update-result' ? told0(m) : m) } : sink;
    if (previewHash === null) {
      issued.file.add(check.previewHash);
      const theme = await themeRow(f.setUp);
      // DRAFT (#5402): the Queue's rows this command doesn't run, on the check's last line, so "No sets to check" never
      // reads as nothing to do.
      const also = [...(listed.setup ? ['Set up file (file-setup)'] : []), ...(theme ? ['Theme (apply-theme)'] : []), ...(listed.cover && !coverOwed ? ['Cover (file-setup)'] : [])];
      const told: ActionSink = also.length ? { ...noted, post: (m) => noted.post(m.type === 'component-update-result' ? withNoteAhead(m, `Also in the Queue, and not run by this command: ${also.join(', ')}.`) : m) } : noted;
      sink.data({ updateFile: {
        mode: 'check', previewHash: check.previewHash, updates,
        groups: { ...listed, theme, toAdd: queue, due: due.filter((id) => !blocked.includes(id)), blocked, guides: guides?.keys ?? [], specs },
        due: Object.fromEntries([...due, ...kept, ...off].map((id) => [id, f.due[id]])),
        sets: check.sets, missing: check.missing, refused: check.refused, ...(check.retire ? { retire: check.retire } : {}), ...(check.sizes ? { sizes: check.sizes } : {}),
      } });
      postVerdict({ type: 'component-update-result', ...previewVerdict(r) }, told);
      return;
    }
    if (previewHash !== check.previewHash) return postVerdict({ type: 'component-update-result', declined: true, ...applyVerdict({ outcomes: [], missing: [], refused: [], refusedAll: staleRefusal(previewHash, (h) => issued.file.has(h)) }) }, sink);
    // Nothing the update step would act on: the panel runs no Update step then, so this writes nothing and answers the check.
    // Its verdict is held until the style guides and the specs are drawn, so it is still the command's last.
    let last: Extract<MainToUi, { type: 'component-update-result' }> | null = null;
    const holding: ActionSink = { ...noted, post: (m) => { if (m.type === 'component-update-result') last = m; else noted.post(m); } };
    // #5415: the panel's Cover row, while listed, is drawn by its own step: an update over no set does.
    const writes = updates.length > 0 || !!coverOwed;
    if (!writes) postVerdict({ type: 'component-update-result', ...previewVerdict(r) }, holding);
    else {
      const hash = !updates.length || recheckFirst(updates, scope, check) ? (await checkScoped(updates, undefined)).check.previewHash : check.previewHash;
      // #6714: a Stop on the last set still skips style guide tables after the first, so the panel is told more follows.
      const more = (guides?.keys.length ?? 0) > 1;
      await updateComponents(updates, hash, choices, undefined, more ? { ...holding, post: (m) => holding.post(m.type === 'run-progress' ? { ...m, more: true } : m) } : holding);
    }
    const did = last as Extract<MainToUi, { type: 'component-update-result' }> | null;
    let on = !writes || !!did?.ok || !!did?.completed;
    // #5402: then Style guides, the panel's next step, unless the update failed or was stopped, which ends the panel's run.
    let short: string | undefined;
    if (guides && on) {
      let drew = false;
      // #6865: unbound specimens fail nothing, as in the panel's run: the sheets are drawn, and the run goes on.
      if (guides.keys.length) await styleGuide(guidesDrawOptions(guides.cat, guidesNow()), { ...sink, post: (m) => { if (m.type === 'style-guide-result') { drew = m.ok || !!m.short; short = m.short; } sink.post(m); } });
      const kept = recordAfter(guides.cat, guidesNow(), drew ? guides.keys : []);
      try { if (kept) keepDocs({ ...docsBase(), styleGuide: kept }); } catch { /* as before the run: the next one keeps it */ }
      on = drew || !guides.keys.length;
    }
    // #4876: then Specs, the step after it.
    let drew: Extract<MainToUi, { type: 'component-update-result' }> | null = null;
    if (specs.length && on) await drawSpecs(undefined, 'due', { ...sink, post: (m) => { if (m.type === 'component-update-result') drew = m; else sink.post(m); } });
    const sv = drew as Extract<MainToUi, { type: 'component-update-result' }> | null;
    // One that didn't draw them all comes last, so the command never answers ok over it.
    if (sv && (sv.ok || sv.completed)) sink.post(sv);
    // #6865: the command's last verdict says why specimens are unbound, as the panel's row does.
    if (did) noted.post(short ? withNoteAhead(did, `${short}.`) : did);
    if (sv && !sv.ok && !sv.completed) sink.post(sv);
  } catch (e) {
    const why = failureDetail(e);
    const headline = previewHash === null ? '✗ check failed' : '✗ update failed';
    postVerdict({ type: 'component-update-result', ok: false, headline, summary: why, lines: [why], causes: [runCause(headline, why)] }, sink);
  }
};

/** `seatNewSet` on a set by id (#2723). CAUGHT, as `furnishSet` is:
 *  the set is built, and this is its placement. */
const seatSet = async (setId: string, defId: string): Promise<void> => {
  try {
    const set = await figma.getNodeByIdAsync(setId);
    // The sheets already on the page make way for it (#4488).
    if (set && set.type === 'COMPONENT_SET') { seatNewSet(set as unknown as XNode, defId); settleSheets(set.parent); }
  } catch { /* the set stays where the executor placed it */ }
};

/** One def as an update reads it, but for its usage panel. */
const updateTargetOf = async (d: ComponentDef, cat: Catalog, sizing: ReturnType<typeof sizePlanFor>, tick: () => Promise<void>): Promise<UpdateTarget> => {
  const plans: AnatomyPlan[] = [], script = cat.scriptMode(d.id);
  for (const p of cat.members(d)) { plans.push(p); await tick(); }
  // #5556: read against its component's own sizes for a right-to-left set (#5510).
  const sizes = await sizesLeftOut(componentDefs.find((x) => x.id === sourceIdOf(d.id))!, sizing, plans, tick);
  return { def: d.id, plans: cat.whole(d, plans), ...(script ? { scriptMode: script } : {}), ...(sizes ? { sizes } : {}), ...(d.figmaProperties?.emitAsComponents ? { single: true } : {}) };
};
/** #4237: the brand's levers are worked out once for the run (`materializerFor`), not once a def, and the thread is
 *  handed back once about `PACE_MS` of projection has run (#3170's cadence), where every set's projection was one turn:
 *  the Update check and apply held the thread 470–620 ms on a full library before their first page read. */
const updateTargets = async (defId: string | readonly string[] | undefined, input?: BrandInput, tick: () => Promise<void> = handBack()): Promise<{ targets: UpdateTarget[]; unknown: string | null; refused: { def: string; reason: Reason }[]; panels: OutputChoice; badBrand?: BuildBrand['refused'] }> => {
  const { input: brandInput, refused: badBrand } = brandToBuild(input);
  if (badBrand) return { targets: [], unknown: null, refused: [], panels: NONE_KEPT, badBrand };
  // #2909: the panel's Update file names a list, the sets its checklist ticked, in catalog order.
  const ids = typeof defId === 'string' ? [defId] : defId;
  const cat = setsOf(brandInput);
  const defs = ids === undefined ? cat.defs.filter((d) => d.figmaProperties) : cat.defs.filter((d) => ids.includes(d.id));
  const unknownId = ids?.find((id) => !cat.find(id));
  if (unknownId !== undefined) return { targets: [], unknown: unknownId, refused: [], panels: NONE_KEPT };
  const targets: UpdateTarget[] = [];
  const refused: { def: string; reason: Reason }[] = [];
  // #2909, #4809: a set's usage panel rides its update only while usage panels are added in this file.
  // #5411: and each one already drawn outside Chosen, by the read's census taken again, so one deleted since stays
  // gone, and a panel whose set is gone counts for none.
  let panels = await panelsAddedNow();
  if (panels.choice === 'chosen') try { const frames: SearchNode[] = []; panels = withDrawn(panels, panelCensus(await searchPagesYielding(['COMPONENT_SET'], undefined, frames), frames).paneled); } catch { /* the chosen alone */ }
  const sizing = sizePlanFor(brandInput); // #5556
  // #3354: the hand-back is the run's (#4476), so while a hidden window throttles it the projection stretches its pace as
  // the apply does; a plain `pacer` waited a whole minute for each 50 ms of a set's members.
  const log = (globalThis as { PRISM3_OPEN_TIMINGS?: unknown }).PRISM3_OPEN_TIMINGS;
  for (const d of defs) {
    await tick();
    // `single` (#2296): an `emitAsComponents` def (the icons, the spinner) is read as single components, not a set.
    // #3354: projected a member at a time, the thread handed back once about `PACE_MS` has run, as the read at open does
    // (#3301): drained in one go it is `figmaAnatomySet`, and Button's 576 members held Figma's main thread in one turn.
    try {
      targets.push({ ...await updateTargetOf(d, cat, sizing, tick), ...(leadsPanel(d.id) && keeps(panels, d.id) ? { doc: { def: d, names: defName, rtl: hasRtl(cat) } } : {}) });
    } catch (e) { refused.push({ def: d.id, reason: WHY.noPlan(e) }); }
    if (Array.isArray(log)) log.push({ stage: 'target', ms: 0, def: d.id });
  }
  return { targets, unknown: null, refused, panels };
};
const breathe = (): Promise<void> => new Promise((r) => setTimeout(r, 0));
/** #3421: the per-set hand-edit choices an `update-sets` carries, each a known choice, as `UpdateChoices.sets`; undefined
 *  when there are none. */
const keptChoices = (x: unknown): UpdateChoices['sets'] => {
  if (!x || typeof x !== 'object') return undefined;
  const e = Object.entries(x as Record<string, unknown>).filter(([, v]) => v === 'keep' || v === 'overwrite' || v === 'accept' || v === 'unrecorded');
  // #5484: Keep, with variants to stop listing. A name that isn't a string is dropped: that edit stays listed.
  const un = Object.entries(x as Record<string, { unlist?: unknown } | null>).flatMap(([k, v]) => (v && typeof v === 'object' && Array.isArray(v.unlist) ? [[k, { handEdits: 'keep' as const, unlist: v.unlist.filter((n): n is string => typeof n === 'string') }] as const] : []));
  return e.length + un.length ? Object.fromEntries([...e.map(([k, v]) => [k, v === 'unrecorded' ? { handEdits: 'keep' as const, noBaseline: 'update' as const } : { handEdits: v as 'keep' | 'overwrite' | 'accept' }] as const), ...un]) : undefined;
};
const unknownDef = (defId: string, sink: ActionSink): void => {
  const why = unknownSet(defId, setsOf(brandOf(undefined)));
  postVerdict({ type: 'component-update-result', ok: false, declined: true, headline: '✗ unknown def', summary: why, lines: [why], causes: [runCause('✗ unknown def', why)] }, sink);
};

/** #4370 (#4185 B): the raw miss lines the verdict's one line counts: every one to the console, the first REASONS_MAX per
 *  set to the run log. #4421: and every placed copy that couldn't be kept, all of them to both. */
const logUpdate = (r: ApplyResult): void => {
  try {
    const raw = updateLog(r);
    for (const x of raw) {
      if (x.lines.length) console.log(`[prism3] update ${x.set}: ${x.lines.length} misses\n${x.lines.join('\n')}`);
      if (x.notKept.length) console.log(`[prism3] update ${x.set}: ${x.notKept.length} not kept\n${x.notKept.join('\n')}`);
    }
    // Under `components`, where the log files a `component-update-result`: `update` is the panel's summary of a whole run, sent after.
    if (raw.length) activityLog.annotate('components', raw.map((x) => ({ set: x.set, reasons: x.lines, all: x.notKept })));
  } catch { /* a reader */ }
};

const updateComponents = async (defId: string | readonly string[] | undefined, previewHash: string | null, choices: UpdateChoices | undefined, input: BrandInput | undefined, sink: ActionSink): Promise<void> => {
  if (sink === uiSink) updateStopAsked = false;   // #6014: before the first wait, so a Stop pressed while the sets are read is heard
  let ran: ApplyResult | undefined;
  try {
    // #4476, #3354: the run's one hand-back, from its first projection to its last write, so throttling read while the
    // plans are projected spaces out the apply too. What it says again first is set once there is a reading (`again`).
    let again: (() => void) | undefined;
    const hand = handBack(undefined, () => again?.());
    const { targets, unknown, refused, panels, badBrand } = await updateTargets(defId, input, hand);
    if (badBrand) return refuseBrand(badBrand, sink);
    if (unknown !== null) return unknownDef(unknown, sink);
    // #3177: the check and the apply each load and search the file a page per turn, once, for every set they read.
    if (previewHash === null) {
      // #4656: an agent's check reports each set it has read over the agent link, as its apply below reports each set.
      const agent = sink === uiSink ? null : agentReadings(sink, 'update');
      const r = await previewUpdate(figma as unknown as UpdateHost, targets, breathe, undefined, undefined,
        agent ? (p) => agent({ phase: 'check', item: p.next, done: p.done, total: p.total }) : undefined, retireNames(brandOf(input)?.icons));
      r.refused.push(...refused);
      // The hash a confirm must echo, over the file as this check read it (#2265 PR 2).
      const given = previewHashOf(r);
      issued.sets.add(given);
      sink.data({ update: { mode: 'preview', previewHash: given, ...r, sets: r.sets.map(sentOf) } });
      postVerdict({ type: 'component-update-result', ...previewVerdict(r) }, sink);
      return;
    }
    settleSpecs();
    settleCover();
    if (targets.some((t) => formerDefIds(t.def).length)) linksOwed = true;   // the update gives a set under an earlier name today's (#7135)
    // THE APPLY (#2265 PR 2): the same plans the check laid against the file, applied over it only while it still
    // hashes as the check did. `figma` is both the file the check reads and the executor's port.
    const cat = setsOf(brandOf(input));
    const descriptionOf = (def: string): string | undefined => { const d = cat.find(def); return d && componentDescription(d); };
    // #5123 step 4: a single-component def's own description per component (Icon's glyphs), for the components the update adds.
    const descriptionForOf = (def: string): ((name: string) => string | undefined) | undefined => { const d = cat.find(def); return d && ((name: string) => standaloneComponentDescription(d, name)); };
    const nameOf = (def: string): string | undefined => cat.find(def)?.name;
    // THE CANVAS FURNITURE (#2406, #2188), redrawn for every piloted set the apply acted on — from the members as they
    // now sit, so the labels follow the update — and the page re-spaced from it in the same apply (Q358 A). A set whose
    // only work was its furniture (#2803) is one of them. Reported in the data, and in the verdict only where a part
    // was skipped.
    const furniture: FurnitureOutcome[] = [];
    // #3177: drawn through the run's host (`file`), whose lookups are answered from the run's one read of the file.
    // #3017: the usage panel is drawn only for a target `updateTargets` gave its `doc`, so the apply honors Documentation's
    // Usage panels switch as the check does. Without this a set whose furniture was redrawn got its panel back with the switch off.
    // #4954: the set's own outcomes go back to the apply, so its line names what was drawn, not what the check listed.
    // Each font is asked for once over every set's sheets (#6121).
    const loadFontAsync = fontLoader(figma);
    // #7135: the components whose sheets a right-to-left set of this run left behind.
    const behind = new Set<string>();
    const furnish = async (def: string, _set: unknown, file: unknown, ours?: ReadonlySet<string>): Promise<FurnitureOutcome[]> => {
      const paneled = !!targets.find((t) => t.def === def)?.doc;
      const got = await furnishUpdate(file as FurnitureApi, { outcomes: [{ def }] }, targets, paneled ? (set, d) => panelFor(set, d, facade(file as PanelApi, { loadFontAsync })) : undefined, ours);
      if (got[0] && isRtlName(def) && keeps(panels, leadOfFamily(sourceIdOf(def)))) { const b = await panelOfTurned(got[0], def, facade(file as PanelApi, { loadFontAsync })); if (b) behind.add(b); }
      furniture.push(...got);
      return got;
    };
    // #3170: the panel's own update reports each set boundary and hands the thread back after about `WRITE_PACE_MS` inside a
    // set (`chunk: 1`, the run's `handBack`, #4476), and reads its Stop at each boundary. An agent's update reports its
    // set boundaries to its own sink (#4656, `agentReadings`), and since #4992 S5 (B9) reads a person's Stop on it from
    // the Updates drawer (`agentStop`) at the same boundaries.
    const panel = sink === uiSink;
    const agent = panel ? null : agentReadings(sink, 'update');
    let last: ApplyProgress | null = null;
    // #4476: the run's one hand-back. Its reads and set boundaries hand back at every pass as before (`every`), and its
    // members once `WRITE_PACE_MS` of work has run (#6595; the panel's run asks after every member, `chunk: 1`), saying the last reading
    // again first; all of it spaced out while a hidden window throttles it, which the readings then say. An agent's run
    // hands back by it too.
    const say = (p: ApplyProgress, twice: boolean): void => { if (agent) agent(p, twice); else postProgress('update', p, hand.throttled); };
    const progress = (p: ApplyProgress): void => { last = p; say(p, false); };
    again = () => { if (last) say(last, true); };
    const writing = whileWriting(hand);   // #6595: one pace for a set's reading, marking and writing
    const pacing = panel ? { progress, stop: () => updateStopAsked, chunk: 1 } : { progress, stop: agentStop.asked };
    const r = await applyUpdate(figma as unknown as ApplyHost, figma as unknown as ComponentsApi, targets, previewHash, { ...(sink === uiSink ? { judged } : { issued: (h: string) => issued.sets.has(h) }), descriptionOf, descriptionForOf, nameOf, breathe: hand.every, yieldTo: writing, marking: writing, furnish, ...(choices ? { choices } : {}), ...(choices?.retire ? { retireNames: retireNames(brandOf(input)?.icons) } : {}), ...pacing });
    ran = r;
    r.refused.push(...refused);
    if (r.cover) noteCover(r.cover); // #4882
    // #6801: an update refused whole drew no usage sheet and no cover, and both rows say why.
    if (r.refusedAll) { docsFailed.whole('usage', r.refusedAll); docsFailed.whole('cover', r.refusedAll); }
    // #4992 S5 (B9): the agent's update stopped at a boundary because a person asked: its result says so.
    if (!panel && r.halted) agentStop.took();
    // THE AS-BUILT LEDGER (#2909 Q2909.8 A): each set the apply acted on is recorded as built from today's def, under the
    // brand its plans were laid from (the panel's, which the run's Theme step applied). A refused set, or an apply
    // refused whole (the file moved since the check), records nothing. CAUGHT, as the build's is.
    // #3082 Q811 A: with the print of the plans the apply laid, the target's own.
    const now = ledgerNow(input, panels); // #3870: the switch `updateTargets` read, never read again: it can move mid-run
    // #3421 (Q39 A): a set whose kept hand edits held changes back carries them (`held`), so it is listed under Kept edits.
    // #3436: the ledger before the run, so a later Keep run over a kept set keeps the `held` its entry carried.
    let was: Ledger = {};
    try { was = readLedger(figma.root); } catch { /* no ledger read: this run's own `held` alone */ }
    const acted = ledgerAfter(r.outcomes, (def) => {
      const e = now(def);
      const plans = targets.find((t) => t.def === def)?.plans;
      const owed = furniture.some((f) => f.panel?.def === def && f.panel.owed);
      return e && plans ? { ...e, print: printOf(plans), ...(owed ? { panel: 0 } : {}) } : null;
    }, was);
    // #4437: a refused record is said, never swallowed: those sets read as due again at the next check, and the run says so.
    let unsaved: string[] = [];
    try { recordSets(figma.root, acted); } catch { unsaved = unsavedSetsOf(r.outcomes, acted); }
    oweSheets(behind);
    markUndrawn(furniture.filter((f) => f.refused && acted[f.def]).map((f) => f.def));
    // #4469: every set the apply read and did not refuse, stop or leave off, listed in the file's component manifest from
    // the plans the apply laid. A set left alone is listed too, so a set built before the manifest is listed by its first update.
    await noteManifest(() => r.outcomes.filter((o) => !o.refused && !o.off && !o.stopped && r.ids?.[o.set]).flatMap((o) => {
      const t = targets.find((x) => x.def === o.def && !x.single);
      return t ? [manifestSetOf(o.def, t.plans, r.ids![o.set])] : [];
    }));
    // Q811 A: the apply is a write, so the sets that are current by their print are recorded now too. Not the check above.
    restampQuiet();
    sink.data({ update: { mode: 'apply', ...r, furniture } });
    // #2858: the library publish description, which the Activity drawer offers with a Copy button.
    // #3467 Q2 A, Q5 A: a missing `_Doc-block` is the run's note, with the fix that works on this file.
    const items = [...furnitureItems(furniture, 'update'), ...[docBlockLine(furniture, 'update')].filter(Boolean)];
    postVerdict({ type: 'component-update-result', ...withRecordRefused(withTemplateWarning(withFurnitureItems(applyVerdict(r), items), furniture, 'update'), unsaved), ...(r.publish ? { publish: r.publish } : {}) }, sink);
    logUpdate(r);
  } catch (e) {
    const why = failureDetail(e);
    // #4421: the file is written by now, so a throw in what follows still says what the update did, as one inside it does.
    if (ran) {
      try {
        postVerdict({ type: 'component-update-result', ...applyVerdict({ ...ran, failed: ran.failed ?? why }) }, sink);
        logUpdate(ran);
        return;
      } catch { /* the bare line below */ }
    }
    const headline = previewHash === null ? '✗ check failed' : '✗ update failed';
    if (previewHash !== null) { docsFailed.whole('usage', why); docsFailed.whole('cover', why); } // #6801
    postVerdict({ type: 'component-update-result', ok: false, headline, summary: why, lines: [why], causes: [runCause(headline, why)] }, sink);
  }
};

const captureBaseline = async (defId: string | undefined, sink: ActionSink): Promise<void> => {
  try {
    const { targets, unknown, refused, badBrand } = await updateTargets(defId);
    if (badBrand) return refuseBrand(badBrand, sink);
    if (unknown !== null) return unknownDef(unknown, sink);
    // #3189: the file read once, a page per turn, through the update's run host (`runHost`), never searched whole per
    // set. Both commands are an agent's (the panel starts neither), so their readings go to the panel for the status
    // strip directly, never through the agent's sink, which would take each one for a verdict.
    const r = await captureBaselines(figma as unknown as UpdateHost, targets, breathe, (p) => postProgress('capture', p));
    r.refused.push(...refused);
    sink.data({ update: { mode: 'capture', ...r } });
    postVerdict({ type: 'component-update-result', ...captureVerdictText(r) }, sink);
  } catch (e) {
    const why = failureDetail(e);
    postVerdict({ type: 'component-update-result', ok: false, headline: '✗ record failed', summary: why, lines: [why] }, sink);
  }
};

/** ADOPT (#2283, §10 Q4): record and stamp the members Prism3 did not build, so an update can bring them to the
 *  plan in place. Writes only plugin data. */
const adoptMembers = async (defId: string | undefined, sink: ActionSink): Promise<void> => {
  try {
    const { targets, unknown, refused, badBrand } = await updateTargets(defId);
    if (badBrand) return refuseBrand(badBrand, sink);
    if (unknown !== null) return unknownDef(unknown, sink);
    // #3189: as the capture's, one read a page per turn, and its readings to the status strip.
    const r = await adoptAll(figma as unknown as UpdateHost, targets, breathe, undefined, (p) => postProgress('adopt', p));
    r.refused.push(...refused);
    sink.data({ update: { mode: 'adopt', ...r } });
    postVerdict({ type: 'component-update-result', ...adoptVerdictText(r) }, sink);
  } catch (e) {
    const why = failureDetail(e);
    postVerdict({ type: 'component-update-result', ok: false, headline: '✗ adopt failed', summary: why, lines: [why] }, sink);
  }
};

/**
 * DRAW SPECS (#4876, #4488 PR 7): the specs sheet of each set in this file, each drawn as the selection's is (`specSheet`), in its place
 * under the set. `scope: 'due'`, Update file's step: the kept ones that are missing or behind. Otherwise every set of `defId`'s family,
 * or of every family the file keeps. A sheet's failure is CAUGHT and reported: the others still draw.
 */
/** #5416 (owner decision 2026-12-22, A): why the file's choice keeps `lead` (or any component) out of a draw, and how to add
 *  it; null when it does not. The panel holds its own button off for the same reason, so only an agent hears it. DRAFT. */
const specsRefusal = (kept: OutputChoice, lead: string | undefined): string | null =>
  lead !== undefined && !keeps(kept, lead) ? `This file doesn’t keep specs for ${lead}. Add it with docs-select {"output":"specs","add":["${lead}"]}, or in Docs › Specs, then draw specs again.`
    : kept.choice === 'none' ? 'This file keeps no specs: Docs › Specs is set to None. Choose components with docs-select {"output":"specs","add":[…]}, or in Docs › Specs, then draw specs again.' : null;
/** The run's clauses for one drawn sheet. DRAFT wording. */
const specItems = (def: string, o: SheetResult, kept: readonly KeptSpec[], back: readonly SheetBack[]): string[] => [
  ...back.map((b) => backLine(def, b)),   // #7106
  ...kept.map((k) => `The specs sheet for ${def} ${whyAside(k.name)}, so it is kept as "${k.name}"${k.moved ? ', where somebody moved it' : ' in Earlier docs'}`),
  ...(o.undrawn ? [`${o.undrawn} of the values or measurements on the specs sheet for ${def} could not be drawn`] : []),
  ...(o.misses.length ? [`Parts of the specs sheet for ${def} were not written (${o.misses.slice(0, 3).join('; ')}${o.misses.length > 3 ? '; …' : ''})`] : []),
];
const drawSpecs = async (defId: string | undefined, scope: 'file' | 'due', outer: ActionSink): Promise<void> => {
  // #4893: its verdict is a `component-update-result`, the components operation's kind, but the drawer shows it under
  // Specs (#2830 Q713 A); each post is logged as Specs' run, the panel's and an agent's alike (`activity-log.ts`).
  const sink: ActionSink = { post: (m) => activityLog.asSpecs(() => outer.post(m)), data: (d) => outer.data(d) };
  try {
    if (defId !== undefined && !componentDefs.some((d) => d.id === defId)) return unknownDef(defId, sink);
    const { input: brandInput, refused: badBrand } = brandToBuild();
    if (badBrand) return refuseBrand(badBrand, sink);
    // #5416: the file's choice decides, read with the specs the file holds, for a record from before it. `due` is Update
    // file's step: the kept components whose spec is missing or behind now.
    await readSpecs(await readPresent());
    settleSpecs();
    const kept = docSettingsNow().specs ?? NONE_KEPT;
    const refusal = specsRefusal(kept, defId === undefined ? undefined : leadOfFamily(defId));
    if (refusal) return postVerdict({ type: 'component-update-result', ok: false, declined: true, headline: '✗ no specs drawn', summary: refusal, lines: [refusal], causes: [{ ...runCause('✗ no specs drawn', ''), reasons: [refusal] }] }, sink);
    await loadPagesYielding();
    const lead = (id: string): string => specLead(id), due = new Set(scope === 'due' ? specsDue() : []);
    const picks = specTargets(figma as unknown as PanelApi, defId), skipped = picks.skipped;
    // A component Docs doesn't list keeps only what it has: a sheet nobody drew isn't added for it.
    const targets = picks.targets.filter(({ def, set }) => hasHome(set, brandInput) && (scope !== 'due' ? keeps(kept, lead(def.id)) : due.has(lead(def.id)) && specStates.get(def.id) !== 'current' && (keeps(kept, lead(def.id)) || specStates.get(def.id) !== 'missing')));
    // #5897: a version before the first write; a host that refuses ends the run in the catch below.
    if (targets.length) await saveVersion(figma, { run: 'specs', sets: targets.map(({ def }) => ({ set: def.id, name: def.name })) });
    const drawn: string[] = [], items: string[] = [...skipped], run = specRun(brandInput);
    for (const [i, { def, set }] of targets.entries()) {
      // #6801: the panel's run says which spec it is on; the agent link's sink would take a reading for a verdict.
      if (outer === uiSink) { postProgress('specs', { phase: 'work', item: def.id, done: i, total: targets.length }); await breathe(); }
      let line = '';
      try {
        const o = await specSheet({ target: set }, run);
        if (typeof o === 'string') line = `No specs sheet for ${def.id}: ${o.replace(/\.$/, '')}`;
        else if (o.drew.cut) line = `No specs sheet for ${def.id}: part of it was deleted or taken out while it was drawn. It stays on the page, marked “(unfinished)”`;
        else { drawn.push(def.id); items.push(...specItems(def.id, o.drew, o.kept, o.back), ...(o.late ? [`The new specs sheet for ${def.id} is drawn, but Figma refused the last step. Run Update file again`] : [])); }
      } catch (e) { line = e instanceof SheetStopped ? `No specs sheet for ${def.id}: it was deleted while it was drawn` : `No specs sheet for ${def.id}: Figma refused the write (${failureDetail(e)})`; }
      if (line) items.push(line);
      docsFailed.note('specs', line ? [] : [lead(def.id)], line ? { [lead(def.id)]: reasonIn(line) } : {}); // #4882
      await breathe();
    }
    sink.data({ specs: { drawn, items } });
    // DRAFT wording (Q2830.7), except "no sets with specs" (approved by the owner, 2027-01-01).
    const ok = drawn.length > 0 && drawn.length === targets.length && !skipped.length;
    const headline = !targets.length ? '✗ no sets with specs' : ok ? `${items.length ? '⚠' : '✓'} drew ${drawn.length} specs sheet${drawn.length === 1 ? '' : 's'}` : `⚠ drew ${drawn.length} of ${targets.length} specs sheets`;
    const summary = !targets.length ? `No component set with specs is in this file${defId ? ` for ${defId}` : ''}.` : [`Drew ${drawn.length} of ${targets.length}.`, ...items].join(' ');
    // #3404: a verdict that is not ok says why (#3326 PR 1's invariant). No new words: the run's own cause, worded by its
    // headline without the mark, and its kind from that mark, as `runCause` does (Q89 A: ⚠ → warn, never ✗ under ⚠); its
    // reasons the items the lines already print (or, with no set to spec, the summary). Q90 A: a run that drew every
    // panel but has a note is not clean, so its headline is ⚠ (above), not ✓.
    const clean = ok && !items.length;
    const causes = clean ? [] : [{ ...runCause(headline, ''), reasons: targets.length ? [...items] : [summary] }];
    postVerdict({ type: 'component-update-result', ok: clean, ...(ok ? { completed: true } : {}), headline, summary, lines: targets.length ? [`Drew ${drawn.length} of ${targets.length}.`, ...items] : [summary], causes }, sink);
  } catch (e) {
    const why = failureDetail(e);
    docsFailed.whole('specs', why); // #4882
    postVerdict({ type: 'component-update-result', ok: false, headline: '✗ draw specs failed', summary: why, lines: [why], causes: [runCause('✗ draw specs failed', why)] }, sink);
  }
};

/** The same component in the other direction (`turns`), its own page first. `every`: then the others, for one somebody has moved. */
const otherWay = async (target: unknown, every: boolean): Promise<unknown> => {
  type Found = Turning;
  const t = target as Found, is = turns(t), page = pageHolding(t);
  const find = (at: unknown): unknown => (at as { findAllWithCriteria(c: { types: string[] }): Found[] }).findAllWithCriteria({ types: [t.type] }).find(is) ?? null;
  if (page) await (page as { loadAsync?(): Promise<void> }).loadAsync?.();
  const here = page ? find(page) : null;
  if (here || !every) return here;
  await loadPagesYielding();
  return find(figma.root);
};

/** #4365 PR 3: the plans the panel owes, by the read each answers. */
const sheetPlans = new Map<number, (m: Extract<UiToMain, { type: 'sheet-plan' }>) => void>();
let sheetReads = 0;
/** How long the panel has to plan a sheet. It answers in about a second; this is for a panel that never does. */
const SHEET_PLAN_MS = 60_000;
/** What the sheets of one run share: the file's brand (undefined where it can't be read), and what is read from it once. */
interface SpecRun { readonly brand: BrandInput | null | undefined; readonly pause: () => Promise<void>; /** Every page loaded, a page a turn. */ readonly pages: () => Promise<void>; readonly sets: () => ReturnType<typeof setsFor> | null; readonly vars: () => ReturnType<typeof varsById>; readonly materialize: () => ReturnType<typeof materializerFor> }
const specRun = (brand: BrandInput | null | undefined): SpecRun => {
  const once = <T>(f: () => T): (() => T) => { let v: { v: T } | null = null; return () => (v ??= { v: f() }).v; };
  // Only a walk that finished is remembered: one page that won't load is that sheet's failure, not the run's.
  let walked = false;
  return { brand, pause: handBack(), pages: async () => { if (!walked) { await loadPagesYielding(); walked = true; } }, sets: once(() => (brand === undefined ? null : setsFor(brand))), vars: once(() => varsById(figma)), materialize: once(() => materializerFor(brand ?? null)) };
};
/**
 * ONE COMPONENT'S SPECS SHEET, READ, PLANNED AND DRAWN (#4365 PR 3, #4488 PR 7), for the selection, Update file and an agent alike. This
 * reads (`component-facts.ts`, `component-records.ts`), the panel plans, and `drawSheet` draws. A set of this file that has a
 * definition gets it in its place under the set (`homeOf`), whichever page is open. Any other component's is drawn on the open page,
 * clear of what is there. Answers with why there is none, or with what was drawn. DRAFT wording.
 */
const specSheet = async (target: { target: unknown; from?: 'instance' | 'variant' | 'layer' }, run: SpecRun, opts: { version?: boolean; left?: () => void; /** For one Prism3 built here: before the version, and after it. */ read?: () => Promise<void>; settle?: () => void } = {}): Promise<string | { drew: SheetResult; parts: ReturnType<typeof fileComponentsPageFor>; both: boolean; home: PNode | null; /** The component Docs lists it under. */ lead: string | null; kept: readonly KeptSpec[]; late: boolean; back: readonly SheetBack[] }> => {
  const { pause, brand } = run;
  // A right-to-left set Prism3 built here is on its component's own sheet (#5510, Q-RC17 A), where the file has that component. Somebody's own
  // set of that name, or a library's, is another component than this file's, so it gets its own.
  const picked = target.target as XNode & { remote?: boolean }, picksTurned = isRtlName(String(picked.name)), own = picksTurned && !picked.remote && prism3Built(picked) ? await otherWay(picked, true) : null;
  const node = own ?? target.target, facts = await readFacts(node, figma as unknown as FactsHost, { from: own ? undefined : target.from, pause });
  if (!facts.members.length) return 'Figma gives no variants for this component.';
  // A right-to-left set read by itself has its plans whether or not the brand still lists it.
  const alone = picksTurned && !own ? sourceIdOf(setNameOf(facts.name)) : '', add = !!brand && alone in RTL_CHOICES && !brand.rtlComponents?.includes(alone);
  const sets = add ? setsFor({ ...brand, rtlComponents: [...brand.rtlComponents ?? [], alone] } as BrandInput) : run.sets();
  // Only a brand with a right-to-left script has the section, and any other file isn't searched. A component off the list of those a
  // brand can have has a set beside it or none, so no other page is loaded to look for one.
  const def = facts.remote ? null : definitionOf(node);
  const turned = def && !isRtlName(def) && Object.keys(brand?.typography?.scripts ?? {}).length ? await otherWay(node, def in RTL_CHOICES) as ComponentSetNode | null : null;
  const records = await readRecords(node, (id) => { const d = sets?.find(id); return d ? sets!.project(d) : null; }, { pause, vars: await run.vars() });
  // Its place in this file, if it has one: every page is loaded to find a sheet of it that somebody moved.
  const homeDef = def && !isRtlName(def) && facts.kind === 'set' && hasHome(node, brand) ? componentDefs.find((d) => d.id === def) : undefined;
  // Page by page once a run, not once a sheet: each page hands the thread back, and Figma takes far longer to return it once a sheet
  // has been drawn (#6891). The plain call still loads a page somebody has added since.
  if (homeDef) { await run.pages(); await figma.loadAllPagesAsync(); }
  const set = homeDef ? node as PNode : null, home = set && homeOf(figma as unknown as PanelApi, set, homeDef!.id), page = (set ? set.parent : figma.currentPage) as unknown as Parameters<typeof drawSheet>[1];
  const tag = { id: facts.id, name: facts.name, ...(facts.key ? { key: facts.key } : {}) };
  const written = await writtenOn(home?.sheet.earlier ?? sheetsOf(page.children, tag));
  const id = ++sheetReads;
  const answer = await new Promise<Extract<UiToMain, { type: 'sheet-plan' }> | null>((resolve) => {
    sheetPlans.set(id, resolve);
    setTimeout(() => resolve(null), SHEET_PLAN_MS);
    postToUi({ type: 'sheet-facts', id, facts, records, written, ...(readDocSettings(figma.root).sheetLeaveOut ? { leaveOut: true } : {}), ...(brand === undefined ? {} : { brand }), ...(turned?.type === 'COMPONENT_SET' ? { turned: { name: turned.name, members: turned.children.map((c) => c.name) } } : {}) });
  });
  sheetPlans.delete(id);
  if (!answer?.plan) return 'The panel could not lay the sheet out.';
  // Read before the draw, so a set changed while it runs is due again.
  const key = homeDef ? specKeyOf(set!, homeDef, brand ?? null, run.materialize(), turned) : '';
  const listed = homeDef && prism3Built(set as never) ? specLead(homeDef.id) : null;
  if (listed) await opts.read?.();
  if (opts.version) await saveVersion(figma, { run: 'specs', sets: [{ set: facts.name, name: facts.name }] });
  if (listed) opts.settle?.();
  const parts = fileComponentsPageFor(figma as unknown as Parameters<typeof fileComponentsPageFor>[0]);
  await (parts.page as { loadAsync?(): Promise<void> }).loadAsync?.();
  const script = turned && (await figma.variables.getLocalVariableCollectionsAsync()).find((c) => c.name === SCRIPT_COLLECTION), modeId = script && turned.explicitVariableModes[script.id];
  const want = node as { type: string; children?: readonly SceneNode[] }, same = (a: Record<string, string>, b: Record<string, string>): boolean => Object.keys(a).length === Object.keys(b).length && Object.entries(a).every(([k, v]) => b[k] === v);
  const drew = await drawSheet(figma as unknown as SheetApi, page, parts.page as never, answer.plan, {
    member: (name) => (want.type === 'COMPONENT' ? want : want.children?.find((c) => same(coordinate(c.name), coordinate(name)))) as never,
    variable: async (v) => (await figma.variables.getVariableByIdAsync(v)) as never, pause, ...(opts.left ? { left: opts.left } : {}), ...home?.sheet,
    ...(turned ? { turned: { member: (name: string) => turned.children.find((c) => c.name === name) as never, ...(script && modeId ? { pin: { collection: script, modeId } } : {}) } } : {}),
  });
  // CAUGHT: the sheet stands and the one before it is gone. Without its last line it reads as due, so the next run finishes it.
  let late = false;
  if (home && drew.drawn) try { await home.finish(drew.sheet as unknown as PNode, key); (drew.sheet as unknown as PNode).setSharedPluginData?.(SHEET_NS, SHEET_SEEN, factsMark(facts)); } catch { late = true; }
  return { drew, parts, both: !!own && answer.plan.sections.some((s) => s.pair), home: set, lead: listed, kept: home?.kept ?? [], back: home?.back ?? [], late };
};
/** A component drawn from the selection (#7131, owner decision 2027-01-01), one Prism3 built alone: somebody's own set can have the
 *  name of one. It joins the list only as the person was told (`SheetAsk.join`), asked of the choice the file has now: a large sheet takes a
 *  while, and somebody may have chosen None meanwhile. Under All it is kept already. */
const pickDrawn = (lead: string, join: SheetAsk['join']): void => {
  try {
    const was = readDocSettings(figma.root).specs ?? legacySpecs ?? NONE_KEPT;
    if (!join || (join === 'list' && was.choice !== 'chosen')) return;
    const specs = withPicked(was, [lead], true, []);
    if (JSON.stringify(specs) !== JSON.stringify(was)) keepDocs({ ...docsBase(), specs });
  } catch { /* the next pick keeps it */ }
};
/** Before a sheet is drawn in a file with no saved choice: what the file's own sheets make the choice, written down (#7131). Read after the
 *  draw, the new sheet would count as one of a list. Before it, so one undo can't take this back and leave the sheet. */
const settleChoice = (): void => { if (!readDocSettings(figma.root).specs && legacySpecs) keepDocs({ ...docsBase(), specs: legacySpecs }); };
/**
 * DRAW ONE SHEET FOR ONE COMPONENT (#4365 PR 3, Q4365.3 A; #7131), whoever made it, in the file that is open: the one Docs' dialog
 * names. It was the selection when the dialog opened, as the component, a layer in it, or a copy of it from a library (`specSheet`), and
 * what is selected now doesn't matter. The view and the selection stay where they are: the dialog has Show on canvas. DRAFT wording. No
 * line names the component or its layers: someone else's names are private, and a run's result can be copied into a report.
 */
const askedFor = async (of: SheetAsk): Promise<{ target: unknown; from?: 'instance' | 'variant' | 'layer' } | null> => {
  const at = async (id: string): Promise<BaseNode | null> => { const n = await figma.getNodeByIdAsync(id).catch(() => null); return n?.removed ? null : n; };
  // By the layer first, which is the one way to a library's component; then by the component, where that layer has gone or changed.
  const layer = await at(of.layer), found = layer && await targetOf(layer);
  if (found && typeof found !== 'string' && String((found.target as BaseNode).id) === of.id) return found;
  const own = await at(of.id);
  return own?.type === 'COMPONENT_SET' || own?.type === 'COMPONENT' ? { target: own } : null;
};
const drawOneSheet = async (of: SheetAsk, outer: ActionSink): Promise<void> => {
  const sink: ActionSink = { post: (m) => activityLog.asSpecs(() => outer.post(m)), data: (d) => outer.data(d) };
  const no = (why: string): void => postVerdict({ type: 'component-update-result', ok: false, headline: '✗ no sheet drawn', summary: why, lines: [why], causes: [{ ...runCause('✗ no sheet drawn', ''), reasons: [why] }] }, sink);
  // DRAFT. The new sheet was deleted, or part of it taken out, while it was drawn: said plainly, and never as a sheet drawn.
  const gone = 'The new sheet was deleted while it was being drawn, so no sheet was drawn. An earlier sheet, and anything taken out of the new one, stay as they are.';
  const notWhole = (): void => {
    const headline = '✗ sheet not finished', lines = ['Part of the new sheet was deleted or taken out while it was being drawn, so it isn’t finished.', 'It stays on the page, marked “(unfinished)”. An earlier sheet stays too.'];
    postVerdict({ type: 'component-update-result', ok: false, headline, summary: lines.join(' '), lines, causes: [{ ...runCause(headline, ''), reasons: lines }] }, sink);
  };
  let left = false, target: Awaited<ReturnType<typeof askedFor>> = null;
  const LOST = 'That component is no longer in this file.';
  try {
    target = await askedFor(of);
    if (!target) return no(LOST);
    let brand: BrandInput | null | undefined;
    try { brand = restoreInput(figma.root); } catch { brand = undefined; }
    const got = await specSheet(target, specRun(brand), { version: true, left: () => { left = true; }, settle: settleChoice,
      read: async () => { if (!readDocSettings(figma.root).specs) await readSpecs(await readPresent()); } });
    if (typeof got === 'string') return no(got);
    const { drew: o, parts, both, home, kept, late, lead, back } = got;
    if (lead && !o.cut) pickDrawn(lead, of.join);
    if (o.cut) return notWhole();
    // A file with no brand lacks every color and style the parts bind: one fact, said once.
    const bare = o.misses.includes('color/background/primary'), lacks = o.misses.filter((m) => !(bare && /^color\/| text style$/.test(m)));
    const items = [
      ...(kept.length ? [...new Set(kept.map((k) => `An earlier sheet ${whyAside(k.name)}, so it is kept ${k.moved ? 'where somebody moved it' : 'in Earlier docs'}.`))] : o.kept ? [`An earlier sheet ${whyAside(o.unsure === o.kept ? ASIDE.unsure : '')}, so it is kept as it is.`] : []),
      ...back.map((b) => `${backLine(String(home?.name), b)}.`),   // #7106
      ...(late ? ['It is drawn, but Figma refused the last step. Draw it again.'] : []),
      ...(o.undrawn ? [`${o.undrawn} of its values or measurements could not be drawn.`] : []),
      ...(parts.created ? [`Added the page "${parts.page.name}" for the parts sheets are made from.`] : []),
      ...(bare ? ['This file holds no Prism3 brand, so the sheet is in plain colors and type.'] : []),
      ...(lacks.length ? [`Drawn without ${lacks.slice(0, 3).join(', ')}${lacks.length > 3 ? ` and ${lacks.length - 3} more` : ''}.`] : []),
    ];
    const said = o.replaced > 1 ? `Replaced ${o.replaced} sheets for the selected component with one.` : o.replaced ? 'Replaced the sheet for the selected component.' : 'Drew a sheet for the selected component.', carried = [...(both ? ['It covers both directions.'] : []), ...(o.written ? [`${o.written} section${o.written === 1 ? '' : 's'} somebody wrote ${o.written === 1 ? 'is' : 'are'} on it as written.`] : [])], headline = `${items.length ? '⚠' : '✓'} drew 1 sheet`;
    postVerdict({ type: 'component-update-result', ok: !items.length, completed: true, sheet: String((o.sheet as unknown as PNode).id), headline, summary: [said, ...carried, ...items].join(' '), lines: [said, ...carried, ...items], causes: items.length ? [{ ...runCause(headline, ''), reasons: items }] : [] }, sink);
  } catch (e) {
    if (e instanceof SheetStopped) return e.how === 'deleted' ? no(gone) : notWhole();
    // Deleted while it was read or drawn: Figma's own error says nothing a person can use.
    if (!left && (target?.target as { removed?: boolean } | undefined)?.removed) return no(LOST);
    const why = failureDetail(e), lines = [why, ...(left ? ['Somebody changed the unfinished sheet, so it stays on the page.'] : [])];
    postVerdict({ type: 'component-update-result', ok: false, headline: '✗ sheet failed', summary: lines.join(' '), lines, causes: [runCause('✗ sheet failed', why)] }, sink);
  }
};

/**
 * FILE SETUP (#1554) — scaffold the file's PAGE structure, then build the two template assets.
 *
 * THE FIRST PAGE-CREATION ACTION in the plugin. It reconciles the file's page list to the taxonomy
 * (`file-taxonomy.ts` via `scaffoldSkeleton`): Cover, native `---` dividers, the empty section-header
 * pages, the Foundations placeholder pages, and the Sandbox `↳ File Components` page — then builds
 * `_Section-header` and `_Headings` onto File Components. Idempotent: a re-run creates nothing already
 * present and rebuilds no set already there (`buildFileComponents` combines fresh sets, so a second run
 * would make a second pair — `ensureFileComponents` skips the build when the page already holds either
 * set, whatever the case of its name).
 *
 * Its own action, not part of `apply-theme` or `build-components`, for the #652 reason every canvas write
 * on this bridge is its own action: a distinct designer choice with its own trigger and its own verdict.
 */
/**
 * THE COMPONENT MANIFEST (#4469, owner decision A; `component-manifest.ts`): the sets `sets` lists replace their
 * entries in the file's record, every entry whose set is no longer in the file is dropped, every entry takes the set's
 * component key as the host has it now (owner decision Q2 A: `null` while unpublished), and the record is written
 * back. `sets` is a thunk so its projection's throw is caught here too. CAUGHT, as the ledger is: the sets are built, and
 * the record is bookkeeping; a record that could not be written is logged, and the next build or update writes it.
 */
const noteManifest = async (sets: () => readonly ManifestEntry[]): Promise<void> => {
  try {
    const add = sets();
    const was = readManifest(figma.root);
    const keys = new Map<string, string | null>();
    for (const id of new Set([...(was?.sets ?? []), ...add].map((s) => s.id))) {
      try { const k = await liveKeyOf(await figma.getNodeByIdAsync(id) as KeyedNode | null); if (k !== undefined) keys.set(id, k); } catch { /* gone */ }
    }
    writeManifest(figma.root, mergeManifest(was, add, ENGINE_VERSION, (id) => keys.get(id)));
  } catch (e) { console.warn('[prism3 #4469] the component manifest was not written', e); }
};

/** #4469: Export manifest's answer: the file's record, laid out to read, or `null` when the file holds none. */
const exportManifest = (): void => {
  try {
    const m = readManifest(figma.root);
    postToUi({ type: 'component-manifest', text: m ? JSON.stringify(m, null, 2) : null });
  } catch { postToUi({ type: 'component-manifest', text: null, error: 'the file’s plugin data could not be read' }); }
};

/** DRAFT wording for the owner (#6686): Figma's own "Page 1" went, in Set up file's summary and a first build's. */
const FIRST_PAGE_GONE = 'removed the empty Page 1';

const fileSetup = async (sink: ActionSink): Promise<void> => {
  const held = holdCover;
  try {
    await loadPagesYielding();
    settleCover();
    const scaffold = await scaffoldSkeleton(figma, TAXONOMY);
    // THE SETS ON A FORMER PAGE (#2989, owner decision Q656 A) move to the page the taxonomy names now, after a named
    // version, as Update moves them (`page-moves.ts`). No page is deleted: one left empty is named for the owner.
    let relocated: RelocateOutcome | null = null;
    let movesNote = '', movesRefused = false;
    const due = pageMovesDue(figma.root.children);
    if (due.length) {
      let saved = false;
      try { await saveVersion(figma, { run: 'setup', sets: due.map((m) => ({ set: m.set })) }); saved = true; }
      catch (e) { movesRefused = true; movesNote = `\nSets not moved to their pages: the named version could not be saved (${failureDetail(e)}).`; }
      if (saved) {
        relocated = await relocateSets(figma, TAXONOMY);
        // A moved block's header goes with it (#3172), and the page it leaves is named too.
        const hdr = await placeBlockHeaders(figma);
        const done = hdr.placed.filter((p) => p.outcome.status === 'placed' || (p.from && p.outcome.status === 'present'));
        const emptied = [...new Set([...relocated.emptied, ...hdr.emptied])];   // once each (#5391)
        movesNote = ['', pageMovesLine(relocated.moved, true), ...blockHeadersLines(done, true), emptiedLine(emptied)].filter((l, i) => i === 0 || l).join('\n');
      }
    }
    const page = scaffold.fileComponentsPage;
    let assetNote = '';
    let assets: { built?: string[]; fontMisses?: string[]; skipped?: boolean; tidied?: boolean; furnitureTemplates?: unknown } = {};
    if (page) {
      // IDEMPOTENT ASSET BUILD: skipped when the page already holds either set, in any case (`ensureFileComponents`).
      const res = await ensureFileComponents(figma, page);
      if (res.skipped) {
        // #4919: a file set up before #4917 has its `_Headings` moved off its `_Section-header`, once.
        assetNote = `, file components already present (skipped${res.tidied ? '; _Headings moved off _Section-header' : ''})`;
        assets = { skipped: true, ...(res.tidied ? { tidied: true } : {}) };
      } else {
        assets = { built: res.built, fontMisses: res.fontMisses };
        assetNote = `, built ${res.built.join(' + ')}` +
          (res.fontMisses.length ? ` (⚠ ${res.fontMisses.length} font miss: ${res.fontMisses.slice(0, 2).join('; ')})` : '');
      }
      // THE CANVAS-FURNITURE TEMPLATES (#2406, #2188), each found on its own so a file set up before them gets them.
      const tpl = await ensureFurnitureTemplates(figma as unknown as TemplatesApi, page);
      assets = { ...assets, furnitureTemplates: tpl };
      if (tpl.built.length) assetNote += `, built ${tpl.built.join(' + ')}` +
        (tpl.backdropBinding === 'no-variable' ? ' (the backdrop binds to the inverse background once the theme is applied)' : '') +
        (tpl.fontMisses.length ? ` (⚠ ${tpl.fontMisses.slice(0, 2).join('; ')})` : '');
      // NOT the style-guide cell sets (#5826, owner decision 2026-12-22): the first style-guide run builds them (`styleGuide`).
    } else {
      assetNote = ', ⚠ no File Components page — helper components not built';
    }
    // THE LIBRARY COVER (#2859, owner decision Q509 A, Q?5 A): drawn on the Cover page the scaffold just made, with the
    // saved brand's name, and set as the file thumbnail while that is still Figma's default. Every Update keeps it current.
    // `drawCover` reads the brand the file holds; with none it draws nothing and says so.
    let cover: CoverOutcome;
    // #5414: only once a cover is added; else nothing is drawn and the thumbnail is left. Nor while its row is held.
    const added = docSettingsNow().cover;
    if (!added || held) cover = { did: 'none', skipped: added ? COVER_HELD : COVER_OFF, fontMisses: [] };
    else try { cover = await drawCover(figma as unknown as CoverApi, figma.root as unknown as CoverRoot); }
    catch (e) { cover = { did: 'none', skipped: `not drawn, Figma refused the write (${failureDetail(e)})`, fontMisses: [], refused: true }; }
    if (added && !held) noteCover(cover); // #4882
    const coverNote = coverLine(cover);
    // #4469: the component manifest, written so a set-up file holds one, its sets that are gone dropped.
    await noteManifest(() => []);
    const summary = `pages: ${scaffold.created.length} created${scaffold.created.length ? ` (${scaffold.created.slice(0, 4).join(', ')}${scaffold.created.length > 4 ? '…' : ''})` : ' (all present)'}${scaffold.removedFirstPage ? `, ${FIRST_PAGE_GONE}` : ''}${assetNote}${movesNote}${coverNote ? `\n${coverNote}` : ''}`;
    sink.data({ fileSetup: { pagesCreated: scaffold.created, ...(scaffold.removedFirstPage ? { firstPageRemoved: true } : {}), fileComponentsPage: page ? true : false, assets, cover, ...(relocated ? { relocated } : {}) } });
    // #6016: a part Figma refused is a warning, and the setup is still complete, so Update file's run goes on. DRAFT headline.
    const partly = movesRefused || !!cover.refused;
    sink.post({ type: 'file-setup-result', ok: !partly, ...(partly ? { completed: true } : {}), headline: partly ? '⚠ file partly set up' : '✓ file set up', summary: appendBuildNote(summary, BUILD_LABEL), pages: scaffold.created.length });
  } catch (e) {
    sink.post({ type: 'file-setup-result', ok: false, headline: '✗ setup failed', summary: appendBuildNote(`file setup failed: ${failureDetail(e)}`, BUILD_LABEL) });
  }
};

/**
 * STYLE GUIDE (#259, phase 1: color) — the token tables, drawn from the file's own variables with the cell sets
 * file setup placed. `style-guide.ts` holds the plan and the executor; this reads the saved brand for the
 * contrast column's grounds and floors (the engine's own contract, `resolveAllModes`), and reports.
 *
 * NO SAVED BRAND IS NOT A FAILURE: the tables are drawn and contrast reads "—", said once in the
 * summary. A brand that no longer resolves is the same, with its reason.
 */
/** The saved brand's name and contrast contract, or null with the reason it did not resolve. */
const savedContract = (): { contract: SgContract | null; note: string; brand?: string } => {
  try {
    const input = restoreInput(figma.root);
    return { contract: input ? contractAsHeld(resolveAllModes(brandTheme(input)), pendingModeRenames(figma.root)) : null, note: '', brand: input?.name };
  } catch (e) {
    return { contract: null, note: `The saved brand did not resolve (${failureDetail(e)}), so contrast reads "—"` };
  }
};

/** Set by `style-guide-cancel` (S11.2, owner decision P7) and read by the running style guide after each table. Cleared
 *  when a run starts, so a cancel sent while nothing ran cannot stop the next run. */
let styleGuideStop = false;

/** #5410 (owner decision 2026-12-31, A): an agent's `style-guide` draws only the tables the file's choice keeps, as its
 *  `draw-specs` does (`specsRefusal`). One left out, by key or through `collections` or `types`, refuses the whole command here,
 *  before the version is saved or a layer written. With none of the three it draws the kept ones. The panel and Update file draw
 *  through `styleGuide` itself: Docs holds its own button off, and Update file also redraws what is drawn outside Chosen (#5411). */
const agentStyleGuide = async (options: StyleGuideOptions, sink: ActionSink): Promise<void> => {
  if (sink === uiSink) return styleGuide(options, sink);
  try {
    const { catalog, cat } = await readGuides();
    const { choice, list } = guidesChoiceOf(cat, guidesNow());
    if (choice !== 'all') {
      const kept = cat.tables.map((t) => t.key).filter((k) => choice === 'chosen' && list.includes(k));
      const named = !!(options.tables || options.collections || options.types);
      const asked = named ? planStyleGuide(catalog, savedContract().contract, options).tables.map((t) => t.key) : kept;
      const refusal = guidesRefusal(cat, kept, asked, named);
      if (refusal) return sink.post({ type: 'style-guide-result', ok: false, headline: '✗ no style guides drawn', summary: refusal.join(' '), lines: withBuildLine(refusal) });
      // Every table kept is a run with no filter, as the panel sends it (`drawOptions`): only that one finds retired tables.
      if (!named && kept.length < cat.tables.length) options = { ...options, tables: kept };
    }
  } catch (e) {
    const failure = `style guide failed: ${failureDetail(e)}`;
    return sink.post({ type: 'style-guide-result', ok: false, headline: '✗ style guide failed', summary: appendBuildNote(failure, BUILD_LABEL), lines: withBuildLine([failure]) });
  }
  return styleGuide(options, sink);
};
/** Why the file's choice keeps a draw of `asked` back, then how to add what is missing; null when it doesn't. The add keeps the
 *  selected tables in view and drops the others in view, so the request names the kept ones too. DRAFT. */
const guidesRefusal = (cat: Awaited<ReturnType<typeof readStyleGuideCatalog>>, kept: readonly string[], asked: readonly string[], named: boolean): string[] | null => {
  const out = asked.filter((k) => !kept.includes(k));
  if (named ? !out.length : kept.length) return null;
  const why = kept.length ? `This file doesn't keep these style guide tables: ${out.join(', ')}.` : 'This file keeps no style guides.';
  const tables = cat.tables.map((t) => t.key).filter((k) => kept.includes(k) || out.includes(k));
  const [how, add] = named ? ['Add the tables you asked for', JSON.stringify({ tables, view: null, add: true })] : ['Keep every table', '{"choice":"all"}'];
  return [`${why} Nothing was drawn.`, `${how} with style-guide-select ${add}, or choose sheets in Docs › Style guides, then draw again.`];
};

const styleGuide = async (options: StyleGuideOptions, sink: ActionSink): Promise<void> => {
  styleGuideStop = false;
  try {
    const { contract, note: contractNote, brand } = savedContract();
    // The page's per-table list (S11.2) is the PANEL's: an agent's sink would take each of these as a verdict.
    const panel = sink === uiSink;
    // One table at a time, yielding to the host between them and within a big one (#1778). Each reading goes to
    // the pending pill and, logged, to the console: a hung run's last line names the table it hung on, and
    // `tableMs` is the live figure `ROWS_PER_YIELD` is set from. Pages first, one per turn (#3110):
    // `runStyleGuide`'s own `loadAllPagesAsync` then has nothing left to load.
    // #4476: the run's hand-back, taken once `PACE_MS` of work has run and spaced out while a hidden window throttles it.
    const hand = handBack();
    await loadPagesYielding(undefined, hand.every);
    let docsParts = null as DocsPartsResult | null;
    const result = await runStyleGuide(figma, contract, options, {
      yieldTo: hand,
      // A NAMED VERSION BEFORE THE FIRST WRITE (#2828); a host that refuses ends the run in the catch below.
      beforeWrite: (tables) => saveVersion(figma, { run: 'style-guide', tables }).then(() => undefined),
      // #4488, #5826: the shared parts the sheets are drawn from, on the first run that draws one. Kept wherever the file has them.
      parts: async (want) => {
        const page = fileComponentsPageOf(figma as unknown as Parameters<typeof fileComponentsPageOf>[0]);
        return page ? (docsParts = await ensureDocsParts(figma as unknown as DocsPartsApi, page as unknown as DocsPartsPage, want, hand)) : null;
      },
      brand,
      onProgress: (p) => {
        if (p.done > 0) console.log(`[prism3 #1778] style guide: table ${p.done} of ${p.total}, ${p.title}, ${p.tableMs}ms${p.spent ? ` (${Object.entries(p.spent).map(([k, ms]) => `${k} ${ms}`).join(', ')})` : ''}`);
        sink.post({ type: 'style-guide-progress', done: p.done, total: p.total, tableMs: p.tableMs, ...(hand.throttled ? { throttled: true as const } : {}) });
      },
      onPlan: (tables) => { if (panel) sink.post({ type: 'style-guide-tables', tables: tables.map((t) => ({ key: t.key, title: t.title, page: t.page.replace(/^↳\s*/, '') })) }); },
      onTable: (e) => { if (panel) sink.post({ type: 'style-guide-table', index: e.index, status: e.status, ...(e.reason !== undefined ? { reason: e.reason } : {}) }); },
      stop: () => styleGuideStop || (!panel && agentStop.asked()),
    });
    const v = styleGuideSummary(result);
    // #4992 S5 (B9): an agent's style guide stopped after a table because a person asked: its result says so.
    if (!panel && result.stopped) agentStop.took();
    sink.data({ styleGuide: result });
    docsFailed.note('guides', result.tables.flatMap((t) => (t.status === 'created' || t.status === 'updated' ? [t.key] : [])), Object.fromEntries(result.tables.flatMap((t) => (t.status === 'failed' ? [[t.key, t.reason]] : t.status === 'skipped' ? [[t.key, SKIP_REASON(t, t.reason)]] : [])))); // #4882
    // The contract note is one more item, joined by `. ` like the rest (#2177), and so are the parts this run built (#5826).
    const notes = [...(docsParts?.built.length ? [`Built ${docsParts.built.join(', ')}`] : []), ...(contractNote ? [contractNote] : [])];
    const summary = [v.summary, ...notes].join('. ');
    const lines = withBuildLine([...v.lines, ...notes]);
    const kept = guidesKept(result);   // #7203
    sink.post({ type: 'style-guide-result', ok: v.ok, headline: v.headline, summary: appendBuildNote(summary, BUILD_LABEL), lines, ...(result.stopped ? { stopped: result.stopped } : {}), ...(v.short ? { short: v.short } : {}), ...(kept ? { kept } : {}),
      ...(result.retired?.length ? { retired: result.retired } : {}) });
  } catch (e) {
    docsFailed.whole('guides', failureDetail(e)); // #4882
    const failure = `style guide failed: ${failureDetail(e)}`;
    sink.post({ type: 'style-guide-result', ok: false, headline: '✗ style guide failed', summary: appendBuildNote(failure, BUILD_LABEL), lines: withBuildLine([failure]) });
  } finally {
    styleGuideStop = false;
  }
};

/** #2075 S2: whether a scan is running (Start's, or #5563's layer scan); another asked for while it runs is dropped. */
let panelScanning = false;
/** #5563: set by `scan-stop`, read by the running scan at each pause. Cleared when a scan starts. */
let scanStop = false;
/** #2075 S2 (Q-SR1 A, Q-SA11 A): Start's scan of the selection or the current page (`panel-scan.ts`), its readings
 *  posted as it goes and the report at the end. It only reads. */
const panelScan = async (choice?: ScopeChoice): Promise<void> => {
  if (panelScanning) return;
  panelScanning = true;
  scanStop = false;
  try {
    const { report, partial } = await scanForPanel(figma, (p) => postToUi({ type: 'scan-progress', ...p }), { stopped: () => scanStop, ...(choice ? { choice } : {}) });
    let fileName: string | null = null;
    try { fileName = figma.root.name; } catch { /* the draft's id falls back to `untitled` */ }
    postToUi({ type: 'scan-result', report, fileName, ...(partial ? { partial: true as const } : {}) });
  } catch (e) {
    postToUi({ type: 'scan-error', message: (e as Error)?.message ?? String(e) });
  } finally {
    panelScanning = false;
  }
};
/** #5563: what the panel's scope control says could be read, kept with the canvas while the control is on screen. */
const scopeNow = scopeWatch(() => figma, (scope) => postToUi({ type: 'scan-scope', scope }));
/** #4882 (PR 11), #7131: Docs › Specs' reading of the selection, while it is on screen. What takes longer, whether the component was
 *  edited since its sheet, follows the answer, and ends where the selection moves or a write starts. */
let picks = 0;
const sayPick = (pick: SheetPick): void => {
  const at = ++picks, p = pick.picked;
  postToUi({ type: 'sheet-pick', pick });
  if (!p?.lead || guard.held()) return;
  const runs = guard.runs(), pause = handBack(), live = (): boolean => at === picks && guard.runs() === runs;
  void editedSince(p.id, figma as unknown as FactsHost, async () => { await pause(); if (!live()) throw OVER; })
    .then((edited) => { if (edited && live()) postToUi({ type: 'sheet-pick', pick: { picked: { ...p, edited: true } } }); }).catch(() => { /* ended, or unreadable: nothing is said of it */ });
};
const pickNow = selectionWatch(() => figma, () => readPick(figma.currentPage, { sets: () => setsFound, brand: () => !!brandOf(undefined) }), sayPick);
/** #5563: a frame picked in the control's list, selected as a click on the canvas would. The view and the selection move, the
 *  file does not. Refused quietly while a write holds the file, as `showSet` is. */
const selectFrame = (id: string): void => {
  if (guard.held()) return;
  const node = figma.currentPage.children.find((n) => n.id === id);
  if (!node) { scopeNow.again(); return; }
  figma.currentPage.selection = [node];
  figma.viewport.scrollAndZoomIntoView([node]);
};
/** #5563: the layers that hold a value, selected and brought into view, so a designer sees what a match would change. They can be
 *  on several pages and Figma selects on one: the page in view when it has any, else the first that does. Refused quietly while
 *  a write holds the file, as `selectFrame` is. */
const selectLayers = async (ids: readonly string[]): Promise<void> => {
  const pageOf = (n: BaseNode | null): PageNode | null => { let p = n; while (p && p.type !== 'PAGE') p = p.parent; return p as PageNode | null; };
  const unread = new Set<string>();
  const nodes = (await Promise.all(ids.map((id) => figma.getNodeByIdAsync(id).catch(() => { unread.add(id); return null; })))).filter((n): n is SceneNode => !!n && !n.removed && n.type !== 'PAGE' && n.type !== 'DOCUMENT');
  // Looked at again as they are shown, never from a list made earlier: one deleted since is said, and the rest are still shown.
  // One Figma wouldn't read isn't called deleted.
  const gone = ids.filter((id) => !unread.has(id) && !nodes.some((n) => n.id === id));
  if (gone.length) postToUi({ type: 'layers-gone', ids: gone });
  const page = nodes.some((n) => pageOf(n) === figma.currentPage) ? figma.currentPage : pageOf(nodes[0] ?? null);
  if (!page || guard.held()) return;
  if (page !== figma.currentPage) await figma.setCurrentPageAsync(page);
  const here = nodes.filter((n) => pageOf(n) === page);
  page.selection = here;
  figma.viewport.scrollAndZoomIntoView(here);
  postToUi({ type: 'layers-shown', ids: here.map((n) => n.id) });
};
/** #5563: the matches earlier Remap runs kept in the file (`remap-saved.ts`), read afresh: a teammate may have added some. */
const sendSaved = (): void => {
  let raw = '';
  try { raw = readRecord(figma.root, SAVED_KEY); } catch { /* unreadable: none */ }
  postToUi({ type: 'remap-saved', saved: readMatches(raw) });
};
/** #5563 (R5 A): matches made and never applied, kept on this computer as the panel's unsaved work is. Development builds only. */
let remapLeft: KeptEdits | null = null;
const leftHere = (): KeptEdits => (remapLeft ??= keptHere(REMAP_PREFIX));
/** Read once a session, since the panel holds its own from then on; again only after a read that failed. */
let leftRead = false;
const sendLeft = async (): Promise<void> => {
  if (leftRead) return;
  leftRead = true;
  const { sets, ok } = await leftHere().read();
  leftRead = ok;
  postToUi({ type: 'remap-left', file: figma.root.name, session: KEPT_SESSION, sets });
};
/** #5563 (R5 A): says once that what the last scan read has changed. */
const scanChanged = /* @__PURE__ */ changeWatch(() => postToUi({ type: 'layer-scan-changed' }));
/** #5563: which layers hold each value (`layer-scan.ts`), for a remap. It only reads. */
const layerScan = async (choice: ScopeChoice, input?: BrandInput): Promise<void> => {
  // Said, not dropped: the page that asked would wait for an answer that never comes.
  if (panelScanning) { postToUi({ type: 'layer-scan-error', message: 'another scan is still running' }); return; }
  panelScanning = true;
  scanStop = false;
  try {
    if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) scanChanged.start(figma.currentPage as unknown as ChangePage);
    // Layers read before, read again: the ones since deleted are left out, and only all of them gone is an error.
    if (choice.from === 'ids') {
      const there = await Promise.all(choice.ids.map((id) => figma.getNodeByIdAsync(id).catch(() => null)));
      choice = { from: 'ids', ids: choice.ids.filter((_, i) => there[i] && !there[i]!.removed) };
      if (!choice.ids.length) throw new Error('the layers it read are no longer in this file');
    }
    const scan = await scanLayers(figma, choice, { stopped: () => scanStop, progress: (p) => postToUi({ type: 'layer-scan-progress', ...p }) });
    const theme = input ? brandTheme(input) : null;
    if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) sendSaved();
    postToUi({ type: 'layer-scan-result', scan, own: theme ? ownBindings(scan, theme) : [], targets: theme ? await matchTargets(figma as unknown as TargetsHost, theme) : null });
    if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) {
      const read = new Set(scan.places.map((p) => p.page));
      scanChanged.read(scan, (figma.root.children as readonly unknown[] as readonly ChangePage[]).filter((p) => read.has(p.id)));
    }
  } catch (e) {
    if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) scanChanged.stop();
    postToUi({ type: 'layer-scan-error', message: (e as Error)?.message ?? String(e) });
  } finally {
    panelScanning = false;
  }
};

/** #5563: set by `remap-stop`, read by the running Remap between two layers. Cleared when a run starts. */
let remapStop = false;
const REMAP_FAILED = '✗ nothing was remapped';
/** #5563: Remap's matches, written (`remap-apply.ts`). A run that could not start says why, and has written nothing. */
const remapApply = async (m: Extract<UiToMain, { type: 'remap-apply' }>, sink: ActionSink): Promise<void> => {
  remapStop = false;
  try {
    const r = await applyRemap(figma as unknown as RemapHost, m.edits, m.include, { name: m.name, stopped: () => remapStop, progress: (p) => postToUi({ type: 'remap-progress', ...p }) });
    const v = remapVerdict(r, m.name, m.read);
    if (r.changed && v.result) {
      try {
        const record = keepMatches(readRecord(figma.root, SAVED_KEY), { name: m.name, changed: r.changed, at: new Date().toISOString() }, m.keep);
        writeRecord(figma.root, SAVED_KEY, record);
        // This run's are first in the record, and a full one drops the last.
        v.result.kept = Math.min(m.keep.length, readMatches(record).matches.length);
      } catch { /* not kept: the run stands, and the result says nothing of saving */ }
      sendSaved();
    }
    sink.post(v);
  } catch (e) {
    sink.post({ type: 'remap-result', ok: false, headline: REMAP_FAILED, summary: `write failed: ${failureDetail(e)}`, causes: [], result: null });
  }
};

/**
 * WHAT THE BUILD STYLE GUIDES PAGE SHOWS (S11.2): the file's collections, variables and text styles, the tables an
 * unfiltered run would draw, and whether Set up file has run (`catalogFor`, `isSetUp`). Reads only; posts one
 * `style-guide-catalog`, an empty one with `error` set when the read throws.
 */
const styleGuideCatalog = async (): Promise<void> => {
  try {
    const catalog = await readStyleGuideCatalog();
    // #5411: with style guides on None, the tables Clean up offers, read only then: each one is read whole.
    const off = guidesNone() ? await offTables(figma.root.children as unknown as Parameters<typeof offTables>[0], handBack()) : null;
    postToUi({ type: 'style-guide-catalog', catalog: off ? { ...catalog, removable: off.filter((t) => !t.why),
      edited: off.filter((t) => t.why).map(({ id, name, why }) => ({ id, name, ...(why === 'unchecked' ? { unrecorded: true as const } : {}) })) } : catalog });
  } catch (e) {
    postToUi({ type: 'style-guide-catalog', catalog: { setUp: false, collections: [], tables: [], notes: [] }, error: (e as Error)?.message ?? String(e) });
  }
};
/** Docs' style-guide record as the file holds it, and whether its choice is None (#5410). */
const guidesNow = (): SavedStyleGuide | null => readSaved(docSettingsNow().styleGuide);
const guidesNone = (): boolean => guidesNow()?.choice === 'none';
/** #4994 PR B: the catalog itself, what Docs › Style guides lists: posted by `styleGuideCatalog`, and read by the agent's
 *  `style-guide-select`, so both choose tables from one read. Throws as the read does.
 *  #4882: the variables and styles are read in batches, the thread handed back between them (`readCatalog`). `check` throws to
 *  end that read. A caller without one needs its answer whatever happens, so a write starting between two batches ends the
 *  batches, and the whole is read again in one turn, as every read was before. */
const readStyleGuideCatalog = async (known?: FileRead, check?: () => void) => (await readGuides(known, check)).cat;
/** That catalog, with the variables and styles it was planned from. */
const readGuides = async (known?: FileRead, check?: () => void) => {
  {
    // #3170: whether Set up file has run, from the file's read a page per turn (shared with one already going), never a
    // search of the whole file in one turn. #4882: Docs' state hands in the read it has.
    const read = known ?? await readPresent();
    const hand = handBack(), runs = guard.runs();
    // Handed back before and after too, so neither the read above nor the plan below shares a turn with a batch. The pace is
    // made after it: one that started before would ask `hand` too early, be let past, and make a batch twice as long.
    await hand.every();
    const pace = catalogPace(hand, check ?? (() => { if (guard.runs() !== runs) throw OVER; }));
    const readWith = (p?: ReturnType<typeof catalogPace>) => readCatalog(figma.variables, () => figma.getLocalTextStylesAsync(), { effect: () => figma.getLocalEffectStylesAsync(), paint: () => figma.getLocalPaintStylesAsync(), grid: () => figma.getLocalGridStylesAsync(), animation: typeof figma.getLocalCustomAnimationStylesAsync === 'function' ? () => figma.getLocalCustomAnimationStylesAsync() : undefined }, p);
    const { catalog } = await readWith(pace).catch((e: unknown) => { if (check || e !== OVER) throw e; return readWith(); });
    await hand.every();
    check?.();
    const cat = catalogFor(catalog, savedContract().contract, isSetUp(rootOver(read) as unknown as Parameters<typeof isSetUp>[0]),
      // #4762: the token pages too, every one loaded by the read above, so each table says whether the file holds it and
      // whether a run would redraw it (Update file offers Style guides from that).
      figma.root.children as unknown as Parameters<typeof catalogFor>[3],
      await behindSections(figma.root.children as unknown as Parameters<typeof behindSections>[0], handBack(), cardSetsIn(read)));
    return { catalog, cat };
  }
};

/**
 * Boot read-back (#109): read the current file's variables + verify the materialisation contract
 * (the colors, and every size, font and motion link, #5713, #5736), and hand the UI a summary. Informational — reports that an
 * existing themed file's contract holds; the actual knob-rehydration is `restoreToUi` (#131), which is independent.
 */
const seedFromFile = async (sink: ActionSink): Promise<void> => {
  try {
    const snap = await readFigmaVariables(figma.variables);
    if (snap.color.length === 0) {
      // `present: false` — #721's state 3. The UI needs this told apart from a themed file as a FLAG,
      // not by parsing the sentence: it is what stops "no theme here" being reported as knobs that
      // could not be recovered (#722).
      sink.data({ readback: { present: false } });
      sink.post({ type: 'seed-info', ok: true, present: false, summary: 'No Prism3 theme in this file. The settings start from defaults.', failed: 0 });
      return;
    }
    // The saved brand's declared modes against the file's (#1662 follow-up): resolved here from the persisted
    // `BrandInput`, passed in so `verifySeed` stays pure. No saved brand → skipped, with the reason stated.
    const v = verifySeed(snap, declaredModesOf(figma.root));
    const failed = failedChecks(v);
    const summary = seedSummary(v);
    // `present: true` regardless of `ok`: the variables ARE here, and whether the contract verified is
    // a separate fact. Collapsing the two would make a contract failure look like an unthemed file.
    sink.data({ readback: { present: true, ok: v.ok, failed, checks: v.checks, declaredModes: v.declaredModes, plannedModes: v.plannedModes, details: v.details } });
    sink.post({ type: 'seed-info', ok: v.ok, present: true, summary, failed: failed.length });
  } catch (e) {
    // The read itself failed, so presence is UNKNOWN — reported false, since the outcome is an error
    // either way and claiming presence we could not establish would be worse than not claiming it.
    sink.post({ type: 'seed-info', ok: false, present: false, summary: `read-back failed: ${failureDetail(e)}`, failed: 0 });
  }
};

/**
 * Boot knob-rehydration (#131): read the `BrandInput` the last apply persisted in shared-data and,
 * if a trusted blob exists, hand it to the UI so it opens on the persisted brand. Independent of
 * `seedFromFile` — the read-back verdict and the knob restore don't gate each other.
 *
 * #1197 MADE ABSENCE EXPLICIT. It used to be silence (`null` → nothing posted → the UI keeps its
 * defaults), which was adequate while the only consumer wanted a brand to load. A start moment needs
 * the opposite fact — "this file has no brand" — and silence cannot carry it: it is the same
 * observation as "the message has not arrived yet". So absence now posts `restore-input-empty`, and
 * the three outcomes here are total over the read: a brand, a refusal, or nothing.
 *
 * #480: a stored-but-untrusted blob (old/foreign shape, unrecognized schema version) makes
 * `restoreInput` THROW rather than return `null` — caught here and reported as `restore-input-error`
 * so the designer sees a clear refusal instead of the UI silently opening on defaults as if the file
 * had never been themed.
 */
const restoreToUi = (): void => {
  try {
    const { mark } = brandMark(figma.root);   // #6009: the brand the panel opens on, read as it is sent
    brandWatch.knows(mark);   // #6739
    openRead = readSeen().then((seen) => { fileSeen = { ...seen, mark, sure: seen.sure && seen.mark === mark }; });
    const input = storedInput(figma.root);   // as stored: the panel migrates it and says what changed (#4206, #5729)
    // #1197: absence is now REPORTED rather than left as silence. The UI's start moment has to tell
    // "this file has no brand" from "the restore has not landed yet", and those are indistinguishable
    // when absence posts nothing. The outcomes below are total over this read: a brand, a refusal, and, for a file
    // with neither, a library file or nothing (#2879, `fileKindToUi`).
    if (input) postToUi({ type: 'restore-input', input });
    else void fileKindToUi();
    if (input) void pointAtSummary();   // #5484
  } catch (e) {
    postToUi({ type: 'restore-input-error', message: e instanceof UnrecognizedPersistedInputError ? e.message : failureDetail(e) });   // #4253: a host throw as its class
  }
};

/** The plugin API slice `file-kind.ts` reads: the local collections, the current page (Q613 2 A: that page only), the
 *  variable, collection and style lookups, and the enabled-library list, which needs the `teamlibrary` permission (Q613 1 A). */
const fileKindApi = (): FileKindApi => ({
  getLocalVariableCollectionsAsync: () => figma.variables.getLocalVariableCollectionsAsync(),
  page: figma.currentPage as unknown as FileKindApi['page'],
  getVariableByIdAsync: (id) => figma.variables.getVariableByIdAsync(id),
  getVariableCollectionByIdAsync: (id) => figma.variables.getVariableCollectionByIdAsync(id),
  getStyleByIdAsync: (id) => figma.getStyleByIdAsync(id),
  // Read inside the call: without the permission, reaching `figma.teamLibrary` throws, and the probe's own catch turns
  // that into "no name" rather than "no decision".
  libraryCollections: () => figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync(),
  now: () => Date.now(),
  after: (ms) => new Promise((done) => setTimeout(done, ms)),
});

/**
 * #2879 (Q485 C): a file with no saved brand. Is it a library file, which opens to the library home, or a new one, which
 * opens to the start window? "Reading this file" first, then the answer (`file-kind.ts`). Only `library` posts the
 * fourth outcome; brand (local Prism3 collections), new and undecided (unconfirmed, failed, or past 1.5 s) all post
 * `restore-input-empty`, exactly what this branch posted before. Never throws: a failed probe reads as undecided.
 */
const fileKindToUi = async (): Promise<void> => {
  postToUi({ type: 'restore-input-reading' });
  const signals = await probeFile(fileKindApi());
  if (outcomeOf(classifyFile(signals)) === 'restore-input-library') postToUi({ type: 'restore-input-library', library: libraryFileOf(signals) });
  else postToUi({ type: 'restore-input-empty' });
};

/**
 * Push the fonts this Figma can load up to the shared UI (the #113 Figma arm). Runs on `ui-ready`
 * beside the read-back and the knob restore.
 *
 * Failure posts NOTHING, deliberately: the UI's fallback is its own free-text input, which works. An
 * error message would report a degradation the designer cannot act on, and a partial list would be
 * worse than none — it would make a real font look unavailable.
 */
const sendFonts = async (): Promise<void> => {
  try {
    // One read, both shapes: the counts carry the family names too, so calling `listFamilies` as well
    // would mean a second `listAvailableFontsAsync` (11,005 entries) for data already in hand.
    // #3138: the style NAMES too (Q4 A), so the count is their length rather than a second count of one list.
    const named = await listFamilyStyleNames(figma);
    if (named.length) postToUi({
      type: 'font-list',
      families: named.map((c) => c.family),
      styles: named.map((c) => c.styles.length),
      styleNames: named.map((c) => c.styles),
    });
  } catch {
    /* no font list — the UI keeps its free-text input (which is the pre-#113 behavior) */
  }
};

/**
 * THE STYLE-GUIDE CLEANUP, CONFIRMED (Q412 A, #2816). The designer confirmed removing these tables from a run's offer;
 * `removeRetiredTables` re-reads the file and removes only a listed table the generator still does not draw. Never
 * reached by a run: a run only lists.
 */
const styleGuideCleanup = async (ids: string[], untouched: string[], sink: ActionSink): Promise<void> => {
  try {
    // Pages first, one per turn (#3110): `removeRetiredTables`' own `loadAllPagesAsync` then has nothing left to load.
    await loadPagesYielding();
    // #6421: refused, nothing is removed.
    if (ids.length) await saveVersion(figma, { run: 'tables' });
    // Listed as nobody's while style guides were None: not removed once they are kept again.
    const back = guidesNone() ? [] : ids.filter((id) => untouched.includes(id));
    const { removed, left } = await removeRetiredTables(figma, savedContract().contract, ids.filter((id) => !back.includes(id)), untouched, guidesNone());
    left.push(...back);
    const n = removed.length;
    const summary = n ? `${n} table${n === 1 ? '' : 's'} removed: ${removed.join(', ')}` : 'No table removed';
    sink.post({ type: 'style-guide-cleanup-result', ok: left.length === 0, removed: ids.filter((id) => !left.includes(id)), summary: left.length ? `${summary}. ${left.length} not removed: Prism3 draws ${left.length === 1 ? 'it' : 'them'} again, or ${left.length === 1 ? 'it was' : 'they were'} changed or deleted since` : summary });
  } catch (e) {
    sink.post({ type: 'style-guide-cleanup-result', ok: false, removed: [], summary: `Clean up failed: ${failureDetail(e)}` });
  }
};

/**
 * ONE WRITE AT A TIME, FILE-WIDE (#3697 R7; `run-guard.ts`). Each writing entry of the table below goes through
 * `guarded`, so the panel's buttons and the agent link meet the same guard. Any write asked for while another holds the
 * file is not run: its caller's sink is sent `refused`, naming both, and nothing else is.
 * The agent link asks first, through `refuse` below, so a declined command is never bracketed as running.
 */
const guard = createRunGuard();
/** `cmd` is the write asked for; `held`, the one holding the file (#3697 R7: they can differ). */
const refusal = (cmd: WriteCmd, agent: boolean, held: WriteCmd): MainToUi => ({ type: 'refused', code: 'busy', cmd, agent, message: busyMessage(held), held });
/** #6013: `cmd` declined because a newer build wrote the file (`build-stamp.ts`), or null. An agent's Layer edits write only
 *  what the agent names, nothing this build draws, so they go on. The panel's own request also gets a notice, since not
 *  every page that can ask shows the refusal. */
const newerRefusal = (cmd: WriteCmd, agent: boolean): (MainToUi & { type: 'refused' }) | null => {
  const message = cmd === 'set-properties' ? null : newerFileMessage(figma.root);
  if (message && !agent) sayNotice('file-newer', [message]);
  return message ? { type: 'refused', code: 'newer-file', cmd, agent, message, held: cmd } : null;
};
/** #4158: close the undo step the plugin's earlier actions are in. A host without it (a Node shim) has nothing to close. */
const commitUndo = (): void => { try { (figma as { commitUndo?: () => void }).commitUndo?.(); } catch { /* no undo history to close */ } };
/** #6717: and the step a write leaves, so a person's next edit is its own (`undo-step.ts`). */
const undo = createUndoStep<RunPress>(commitUndo, () => guard.busy());
onVersion.press = () => undo.kept(); // #6801: one press, one version
const guarded = <A extends unknown[]>(cmd: WriteCmd, fn: (...a: A) => Promise<void>, confirm?: (...a: A) => boolean) =>
  (...a: A): Promise<void> => {
    if (!writes(cmd, confirm ? confirm(...a) : undefined)) { undo.moved(); return fn(...a); }
    // The sink by its shape: a build's options and a renamed mode's earlier names (#5828) come after it.
    const to = a.find((x) => typeof (x as ActionSink | undefined)?.post === 'function') as ActionSink;
    const holder = guard.held();
    if (holder) { to.post(refusal(cmd, to !== uiSink, holder)); return Promise.resolve(); }
    const newer = newerRefusal(cmd, to !== uiSink);
    if (newer) { to.post(newer); return Promise.resolve(); }
    // #3081: a write may add or remove sets, so the live recount reads the file again after it (`presentCache`). It is
    // cleared as the write starts too: the write's verdict posts before the write's promise settles.
    presentCache = null; panelCache = null; offCache = null; presentRead = null; lastRead = null; presentGen++; dropViews();
    // #4158: Figma keeps a plugin's actions in one undo step until `commitUndo`, so with the panel open across runs (or an
    // agent's command after one) a single undo would also take back the run before. Committing as a write starts closes
    // what came before it as its own step, and the run itself stays one step, as `write-components.ts` intends.
    // #6717: and its end closes its own, however it ended. #6722: the parts of one Update file run share a step.
    return guard.run(cmd, () => { undo.start(to === uiSink); return fn(...a); }).finally(() => { undo.end(); presentCache = null; panelCache = null; offCache = null; presentRead = null; lastRead = null; presentGen++; dropViews(); if (handPassOwed) void handEditsPass(); docsAgain(); }); // #3804: a hand-edit pass this write ended runs again, over the file it left.
  };

/** `linkSheets` outside a build: it writes, so it holds the file as one. */
const linkOwed = guarded('build-components', (end: boolean, _sink: ActionSink) => linkSheets(breathe, end).catch(() => undefined));
/**
 * THE ACTION TABLE — the one set of handlers the panel's buttons and the agent link both reach.
 *
 * The switch below calls every action THROUGH this table, and the agent link's dispatcher is handed the
 * same object, so there is no second path to any write: an agent's `apply-theme` and the Apply button end
 * in one function. `test-agent-link.ts` imports this file under a host model, spies on each entry and
 * drives both the UI message and the agent command — a route pointed at a copy fails there by name.
 * Exported for that test only; nothing in the plugin imports it.
 */
/**
 * #3137 Q3137.7 A: UPDATE FILE › CLEAN UP'S USAGE PANELS, while Documentation has panels off. A count reads the live
 * panels and how many still hold what was drawn; a removal re-reads the file and removes those (`removeUneditedPanels`),
 * never a panel edited by hand or one that may be a designer's copy. It saves a named version before the first removal
 * (#5897), and removes nothing if the host refuses the save. Not a verdict in
 * Activity: the Clean up tab shows its own line.
 */
/** #4994: what an agent's `panels-clean` count listed, as one hash, which its confirm must echo. The confirm is refused when
 *  the list is not that one now, and when this window never gave that hash: a duplicate of the file has the same layers
 *  by id, so the same list there gives the same hash. The panel sends none (`undefined`), since a person reads its rows. */
const docsHash = (of: string | undefined, sets: readonly { readonly set: string; readonly n: number }[]): string => fnvOf(JSON.stringify([of ?? 'usage-panels', sets.map((s) => [s.set, s.n])]));
const staleDocs = (sent: string | null, now: string): void => {
  // DRAFT (#4994).
  if (sent === null || !issued.docs.has(sent)) throw new Error("nothing was removed: that previewHash isn’t one a count in this window has given. Count again, then confirm with the previewHash it gives");
  if (sent !== now) throw new Error('nothing was removed: what can go has changed since the count. Count again, then confirm the new one');
};
/** #4994: the same for an agent over the style-guide tables, which the panel removes through `style-guide-cleanup`. Only while
 *  Docs › Style guides is None, and only a table nobody has changed (`untouchedTables`, read again here and by the removal).
 *  The tables Clean up offers while style guides are kept are ones a person changed, moved or copied, so an agent never
 *  removes those: a person does, in the panel. */
const tablesClean = async (confirm: boolean, previewHash: string | null, sink: ActionSink): Promise<void> => {
  const of = 'tables' as const;
  let gone = 0, missed = 0;   // #6015: said even when the file can't be counted after
  try {
    if (confirm && !guidesNone()) throw new Error('this file keeps style guides. Set Docs › Style guides to None first');
    await loadPagesYielding();
    const pages = figma.root.children as unknown as Parameters<typeof untouchedTables>[0];
    const count = async () => ({ drawn: tablesDrawn(pages), free: await untouchedTables(pages, handBack()) });
    const c = await count();
    const setsOf = (free: { id: string; name: string }[]) => free.map((t) => ({ set: t.id, name: t.name, n: 1 }));
    const hash = docsHash(of, setsOf(c.free));
    if (!confirm) { issued.docs.add(hash); sink.data({ panelsClean: { previewHash: hash } }); sink.post({ type: 'panels-clean-result', of, ok: true, applied: false, drawn: c.drawn, removable: c.free.length, removed: 0, kept: 0, sets: setsOf(c.free) }); return; }
    staleDocs(previewHash, hash);
    if (c.free.length) await saveVersion(figma, { run: 'panels', specs: false, tables: true });
    const ids = c.free.map((t) => t.id), { removed, left } = await removeRetiredTables(figma, savedContract().contract, ids, ids);
    gone = removed.length; missed = left.length;
    const after = await count();
    sink.data({ panelsClean: { removed: removed.length, kept: after.drawn, tables: c.free.filter((t) => !left.includes(t.id)).map((t) => t.id) } });
    sink.post({ type: 'panels-clean-result', of, ok: left.length === 0, applied: true, drawn: after.drawn, removable: after.free.length, removed: removed.length, kept: after.drawn, sets: setsOf(after.free),
      ...(left.length ? { error: `${left.length} not removed: changed or deleted since they were read`, failed: left.length } : {}) });
  } catch (e) {
    sink.post({ type: 'panels-clean-result', of, ok: false, applied: confirm, drawn: 0, removable: 0, uncounted: true, removed: gone, kept: 0, error: (e as Error)?.message ?? String(e), ...(missed ? { failed: missed } : {}) });
  }
};
/** #4882 (Q-DX9 A): Clean up's cover, while Docs › Cover is None: the one frame `removableCover` gives, read again after the
 *  version is saved. The panel's alone: an agent's `panels-clean` takes no `cover`. */
const coverClean = async (confirm: boolean, sink: ActionSink): Promise<void> => {
  const of = 'cover' as const;
  let removed = 0;
  try {
    const root = figma.root as unknown as CoverRoot;
    await figma.root.children.find((p) => p.name.trim() === TAXONOMY.cover)?.loadAsync?.();
    legacyHasCover = holdsCover(root);
    const off = (): boolean => docSettingsNow().cover === false;
    if (confirm && !off()) throw new Error('this file keeps a cover. Set Docs › Cover to None first');
    if (confirm && await removableCover(root, figma)) {
      await saveVersion(figma, { run: 'panels', specs: false, cover: true });
      const frame = await removableCover(root, figma);
      if (frame) { frame.remove?.(); removed = 1; }
    }
    const drawn = holdsCover(root) ? 1 : 0, left = off() ? await removableCover(root, figma) : null;
    sink.post({ type: 'panels-clean-result', of, ok: true, applied: confirm, drawn, removable: left ? 1 : 0, removed, kept: confirm ? drawn : 0, sets: left ? [{ set: String((left as { id?: unknown }).id ?? ''), name: 'Cover', n: 1 }] : [] });
  } catch (e) {
    sink.post({ type: 'panels-clean-result', of, ok: false, applied: confirm, drawn: 0, removable: 0, uncounted: true, removed, kept: 0, error: (e as Error)?.message ?? String(e) });
  }
};
const panelsClean = async (confirm: boolean, hold: readonly string[], which: 'specs' | 'tables' | 'earlier' | 'cover' | undefined, previewHash: string | null | undefined, sink: ActionSink, take: readonly string[] = []): Promise<void> => {
  if (which === 'tables') return tablesClean(confirm, previewHash ?? null, sink);
  if (which === 'cover') return coverClean(confirm, sink);
  const specs = which === 'specs';
  const all = specs ? SPECS : which === 'earlier' ? EARLIER : undefined, of = which ? { of: which } : {};
  // Each drawing in Earlier docs is somebody's, so a removal reads only the ones ticked: one set aside since they were listed stays.
  const kind = confirm && all === EARLIER ? { ...EARLIER, live: (root: Parameters<PanelKind['live']>[0]) => EARLIER.live(root).filter(({ tag }) => take.includes(tag.set)) } : all;
  let r: Awaited<ReturnType<typeof removeUneditedPanels>> | null = null;
  try {
    if (specs && confirm && (docSettingsNow().specs ?? NONE_KEPT).choice !== 'none') throw new Error('this file keeps specs. Set Docs › Specs to None first');
    // Pages loaded and searched one per turn (#3110, #3170), as the census reads them: never `loadAllPagesAsync` alone,
    // never one document-wide search. The removal reads the file afresh this way too; the count after it reads the same
    // frames, a removed one left out (`livePanels`). #5198 slice 4: each set's name is looked up by id, once per set.
    const api = { root: await panelRootYielding(), getNodeByIdAsync: (id: string) => figma.getNodeByIdAsync(id) };
    if (!confirm) {
      const c = await panelsCleanCount(api, kind);
      const hash = docsHash(which, c.sets);
      issued.docs.add(hash);
      sink.data({ panelsClean: { previewHash: hash } });
      sink.post({ type: 'panels-clean-result', ...of, ok: true, applied: false, drawn: c.drawn, removable: c.removable, removed: 0, kept: 0, sets: c.sets });
      return;
    }
    const now = await panelsCleanCount(api, kind);
    if (previewHash !== undefined) staleDocs(previewHash, docsHash(which, now.sets));
    if (now.sets.some((s) => !hold.includes(s.set))) await saveVersion(figma, { run: 'panels', specs });
    // #5198 slice 4: the sets Clean up held keep their panels.
    r = await removeUneditedPanels(api, new Set(hold), kind);
    if (specs) await untabSpecs(api as unknown as PanelApi, figma.root.children.flatMap((p) => p.findAllWithCriteria({ types: ['COMPONENT_SET'] })) as unknown as PNode[]);
    if (all === EARLIER) for (const p of figma.root.children) dropEarlier(p);
    sink.data({ panelsClean: r });
    const c = await panelsCleanCount(api, all);
    sink.post({ type: 'panels-clean-result', ...of, ok: r.misses.length === 0, applied: true, drawn: c.drawn, removable: c.removable, removed: r.removed, kept: r.kept, sets: c.sets, ...(r.misses.length ? { error: r.misses.join('; '), failed: r.misses.length } : {}) });
  } catch (e) {
    sink.post({ type: 'panels-clean-result', ...of, ok: false, applied: confirm, drawn: 0, removable: 0, uncounted: true, removed: r?.removed ?? 0, kept: r?.kept ?? 0, error: (e as Error)?.message ?? String(e), ...(r?.misses.length ? { failed: r.misses.length } : {}) });
  }
};

/** #4488 (Q4488.6 A): the usage drawings somebody edited, kept in Earlier docs, one row each by its own layer. They hold
 *  somebody's work, so the panel lists each unticked and an agent is never offered them. */
const EARLIER: PanelKind = { live: (root) => (root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY, SPEC_PANEL_KEY] } } as never) as readonly PNode[])
  .filter((n) => !n.removed && (readPanelTag(n) ?? readSpecTag(n))?.state === 'kept' && isEarlierDocs(n.parent)).map((node) => ({ node, tag: { def: String(node.name), set: String(node.id) } })), unedited: async () => true };
/** #5411: the specs, as Clean up counts and removes them: only while the file keeps none. */
const SPECS: PanelKind = { live: (root) => liveSpecsOf(root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [SPEC_PANEL_KEY] } } as never) as readonly PNode[]).filter(({ node, tag }, _i, all) => ownSpec(node, tag, false, all)), unedited: (_api, n) => specPanelUnedited(n) };

/**
 * #3394 (Q3394.1–.7 all A): THE AGENT LINK'S COLOR OVERRIDES. A preview plans the changes against the brand the file holds
 * and writes nothing. A confirmed write plans them again, refuses when the plan's hash is not the preview's (the changes
 * sent are not the ones previewed, or the file's brand moved: #3693 tells the two apart) or when the panel holds Theme edits the file does not, and then hands the planned brand to
 * `ACTIONS.applyTheme`, the entry the panel's Apply reaches (so its guard, its saved version and its persist are the
 * Theme write's own). Its verdict is its own, `override-result`, one Activity row (Q3394.7 A); the Theme write's verdict
 * is read here and not posted. After a write the panel is sent the brand, so Theme shows what the agent stored.
 */
/** The brand the panel last asked the badge's recount or the checklist about: the brand on its screen (#3081). */
let panelInput: BrandInput | null = null;
/** #6009: whether that brand holds edits since the panel's last save or load, as its last recount said. */
let panelUnsaved = false;
const setOverride = async (changes: readonly OverrideChange[], previewHash: string | null, sink: ActionSink): Promise<void> => {
  const applied = previewHash !== null;
  const refused = (r: OverrideRefusal, extra: Record<string, unknown> = {}): void => {
    sink.data({ refusals: [r], ...extra });
    sink.post({ type: 'override-result', ok: false, declined: true, preview: !applied, applied: false, headline: r.line, summary: r.line, lines: [r.line] });
  };
  const from = brandMark(figma.root).mark;
  let stored: BrandInput | null;
  try { stored = restoreInput(figma.root); } catch { refused(wholeRunRefusal('unreadable-brand')); return; }
  if (!stored) { refused(wholeRunRefusal('no-brand')); return; }
  // A stored brand the engine refuses to build is one this build can't read, as far as an override is concerned.
  let plan: ReturnType<typeof planOverride>;
  try { plan = planOverride(stored, changes); } catch (e) { refused(wholeRunRefusal('unreadable-brand'), { error: (e as Error)?.message ?? String(e) }); return; }
  // #6009: the changes go on the saved brand, and the whole of it is written, so a saved brand older than the file's variables
  // and styles would put them all back. The write asks this itself (`stopTheme`). A preview asks too, since its before and
  // after would be the older brand's, but not while a write is part-way through changing them.
  if (!applied && !guard.busy() && !(await holdsBrand(from))) { refused(wholeRunRefusal('file-moved')); return; }
  if (!plan.ok || !applied) {
    sink.data(overrideData(plan));
    const v = overrideVerdict(plan, false);
    sink.post({ type: 'override-result', ok: v.ok, ...(v.ok ? {} : { declined: true as const }), preview: !applied, applied: false, headline: v.headline, summary: v.lines.join('; '), lines: v.lines });
    return;
  }
  // #3693: the echoed hash's changes half names an agent's own mismatch; its brand half, the file's.
  const moved = confirmMoved(plan.previewHash, previewHash);
  if (moved) { refused(wholeRunRefusal(moved), { previewHash: plan.previewHash }); return; }
  if (panelInput && !holdsInput(figma.root, panelInput)) { refused(wholeRunRefusal('theme-unsaved')); return; }
  // The Theme write, through the table: the same function object the panel's Apply reaches, read at call time.
  const posts: MainToUi[] = [];
  // #4656: the write's readings go on to the agent's sink, so the bridge hears the run is alive while the Theme writes.
  let stopped: OverrideRefusal | null = null as OverrideRefusal | null;   // #6009: `stopTheme`'s, which wrote nothing
  const inner: ActionSink = { post: (m) => { if (m.type === 'run-progress') sink.post(m); else posts.push(m); }, data: (d) => { const [r] = (d as { refusals?: OverrideRefusal[] }).refusals ?? []; if (r) stopped = r; else sink.data({ theme: d }); } };
  // The panel's brand as the write starts: an edit the designer makes while it runs must not be reloaded over.
  const asked = panelInput ? canon(panelInput) : null;
  overrideFrom = from;
  let threw: string | null = null;
  try { await ACTIONS.applyTheme(plan.input, undefined, inner); } catch (e) { threw = failureDetail(e); }
  const busy = posts.find((m) => m.type === 'refused');
  if (busy) { sink.post(busy); return; }
  if (stopped) { refused(stopped, { previewHash: plan.previewHash }); return; }
  sink.data(overrideData(plan));
  // The Theme write stores the brand once its variables are written, misses or not, so the panel is sent what the file
  // holds, unless the panel's brand moved while it ran: then the panel keeps its edits, and Theme counts as due.
  if (holdsInput(figma.root, plan.input) && (panelInput ? canon(panelInput) : null) === asked) {
    panelInput = plan.input; panelUnsaved = false;   // #6009
    postToUi({ type: 'restore-input', input: plan.input, ...sendBrand(fileWritten) });
  }
  if (threw !== null) {
    const failure = `write failed: ${threw}`;
    sink.post({ type: 'override-result', ok: false, preview: false, applied: holdsInput(figma.root, plan.input), headline: APPLY_FAILED_HEADLINE, summary: failure, lines: [failure] });
    return;
  }
  const res = posts.find((m): m is Extract<MainToUi, { type: 'apply-result' }> => m.type === 'apply-result');
  if (!res || !res.ok) {
    // The Theme write's own words: it refused, failed or missed, and the brand it stores is only stored when it ran.
    const headline = res?.headline ?? APPLY_FAILED_HEADLINE;
    // #6615: a Theme write that declined (a mode, variable or size cap, a collision) declines the override too.
    sink.post({ type: 'override-result', ok: false, ...(res?.declined ? { declined: true as const } : {}), preview: false, applied: holdsInput(figma.root, plan.input), headline, summary: res?.summary ?? headline, lines: res?.lines ?? [headline] });
    return;
  }
  const v = overrideVerdict(plan, true);
  sink.post({ type: 'override-result', ok: true, preview: false, applied: true, headline: v.headline, summary: v.lines.join('; '), lines: v.lines });
};

/**
 * #2956 (owner decisions 2026-11-17): "TURN OFF UPDATES" AND "TURN UPDATES BACK ON", from Update file. Writes the set's
 * mark only (`updates-off.ts`): no member, no version, no Activity verdict. Turning off marks it the designer's
 * (`designer`, so no reason line); turning back on clears whichever mark it holds, and the next check re-plans the set
 * normally. Guarded as a component write, so it never lands inside an Update run, whose check hashes the mark. Answered
 * with one `updates-off`. The panel only, for now: no agent command reaches it (OWNER DECISION in the PR).
 */
const setUpdatesOff = async (def: string, off: boolean, sink: ActionSink): Promise<void> => {
  try {
    const d = setsOf(brandOf(undefined)).find(def);
    if (!d?.figmaProperties || d.figmaProperties.emitAsComponents) throw new Error(`${def} has no component set to carry it`);
    await loadPagesYielding();
    // The set the update check reads (`locateSets`): the current id's, or a former id's only when it is absent.
    const set = locateSets(figma as unknown as UpdateHost, { def, plans: [] }).found[0] as SceneNode | undefined;
    if (!set) throw new Error(`this file has no ${def} set`);
    writeUpdatesOff(set, off ? 'designer' : null);
    sink.post({ type: 'updates-off', def, off, ok: true });
  } catch (e) {
    sink.post({ type: 'updates-off', def, off, ok: false, error: (e as Error)?.message ?? String(e) });
  }
};
const setUpdatesOffGuarded = guarded('build-components', setUpdatesOff);

/** #2909 (Q2909.23 A): Documentation's save, kept in the file (`doc-settings-save`), answered through `sink`: the panel's
 *  channel, or an agent's `panels-add` or `style-guide-select` (#4994 PR B), whose verdict the answer is. Refused while a
 *  run holds the file (#4541, `refusedWhileHeld`): nothing is saved and the answer is the record the file holds. The
 *  panel's answer carries no `error`, which Docs would show as "Couldn't save … Check you can edit this file", since the
 *  host notice says why; an agent's is `ok: false` with the busy words, so its command fails with them.
 *  #4809 review must-fix 1: never lowering the added state (`saveDocSettings`): Docs saves its whole record on a Cover or
 *  Style guides change, and may still hold "not added" for a file whose first read has not yet decided it. */
const saveDocs = (settings: unknown, add: AddKind | undefined, sink: ActionSink): void => {
  const busy = refusedWhileHeld(sink);
  if (busy) {
    sink.post(sink === uiSink ? { type: 'doc-settings', settings: docSettingsNow() } : { type: 'doc-settings', ok: false, settings: docSettingsNow(), error: busy });
    return;
  }
  try {
    saveDocSettings(figma.root, settings, legacyHasPanels ?? false, legacyHasCover);
    undo.wrote();
    // Read back, so choices the save left undecided still show as the file's own specs and cover decide them (#5410, #5414).
    sink.post({ type: 'doc-settings', settings: docSettingsNow() });
    // #4864: a Docs add, kept, is confirmed by the add notice; View updates opens Update file. One at a time.
    if (add === 'new' || add === 'again') addNoticeOf(add);
  } catch (e) { sink.post({ type: 'doc-settings', ok: false, settings: docSettingsNow(), error: `Couldn’t save the Docs settings in this file (${(e as Error)?.message ?? String(e)}). Check you can edit this file, then try again.` }); }
};
/** #4994 PR B: Docs › Usage panels' "Add … panels to file" (`documentation.ts`): the whole record with panels added, and
 *  the add notice's kind as Docs works it out (`again` when they already were). */
const panelsAdd = async (sink: ActionSink): Promise<void> => {
  const was = docSettingsNow();
  saveDocs({ ...docsBase(), panels: true, usage: was.panels ? usageOf(was) : { choice: 'all', list: usageOf(was).list } }, was.panels ? 'again' : 'new', sink);
};
/** #5410, #5416: Docs' choice of components for an output, for an agent, by the rules the page uses (`withPicked`). A component
 *  is named by any id of its family; one that is not a component Prism3 draws panels for is refused by name, nothing saved. */
const docsSelect = async (a: AgentArgs['docs-select'], sink: ActionSink): Promise<void> => {
  const leads = componentDefs.filter((d) => d.figmaProperties && leadsPanel(d.id)).map((d) => d.id);
  const ids = [...(a.add ?? []), ...(a.remove ?? [])], unknown = ids.filter((id) => !leads.includes(leadOfFamily(id)));
  if (unknown.length) return sink.post({ type: 'doc-settings', ok: false, settings: docSettingsNow(), error: `no component ${unknown.join(', ')} to draw panels for. Known: ${leads.join(', ')}` });
  // A record from before the choice is read with what the file holds.
  if (readStoredPanels(figma.root) === 'legacy' || !readDocSettings(figma.root).specs) try { await readSpecs(await readPresent()); } catch { /* as the record says */ }
  const was = docSettingsNow(), key = a.output === 'specs' ? 'specs' as const : 'usage' as const;
  const had = key === 'specs' ? was.specs ?? NONE_KEPT : usageOf(was);
  let next: OutputChoice = a.choice ? { choice: a.choice, list: had.list } : had;
  if (a.add?.length) next = withPicked(next, a.add.map(leadOfFamily), true, leads);
  if (a.remove?.length) next = withPicked(next, a.remove.map(leadOfFamily), false, leads);
  const adds = leads.some((id) => keeps(next, id) && !keeps(had, id));
  saveDocs({ ...docsBase(), [key]: next }, adds ? 'new' : a.add?.length ? 'again' : undefined, sink);
};
/** #4994 PR B: Docs › Style guides' selection and its add (`shell/style-guides.ts`), from the catalog the page lists
 *  (`readStyleGuideCatalog`) with the page's own record rules: `savedOf` keeps the selection by table key (`null` for
 *  every table) with the collection in view and the options as saved; a selection change keeps the queue
 *  as the file holds it, and the add replaces it with the tables in view (`withAdded`, #4762 finding 2 a). A table key
 *  the catalog does not list is refused, so nothing is saved. */
const styleGuideSelect = async (a: { tables?: string[] | null; view?: string | null; add?: boolean; choice?: GuidesChoice }, sink: ActionSink): Promise<void> => {
  try {
    const cat = await readStyleGuideCatalog();
    const was = docSettingsNow();
    const rec = readSaved(was.styleGuide);
    const unknown = (a.tables ?? []).filter((k) => !cat.tables.some((t) => t.key === k));
    if (unknown.length) throw new Error(`no style-guide table ${unknown.join(', ')} in this file — it lists ${cat.tables.map((t) => t.key).join(', ') || 'none'}`);
    const sel = a.tables === undefined ? selectionOf(cat, rec) : selectionOf(cat, a.tables === null ? null : { ...(rec ?? readSaved({})!), tables: a.tables });
    const view = a.view === undefined ? rec?.view ?? null : a.view;
    const own = savedOf(cat, sel, view, rec?.opt ?? readSaved({})!.opt, rec);
    // #5410: the choice, then the add, each by the page's own rule.
    const chosen = a.choice ? withChoice(cat, own, a.choice) : own;
    const next = a.add ? withAdded(cat, chosen, sel, view) : chosen;
    saveDocs({ ...docsBase(), styleGuide: next }, addKindOf(cat, rec, next, !!a.add), sink);
  } catch (e) {
    sink.post({ type: 'doc-settings', ok: false, settings: docSettingsNow(), error: (e as Error)?.message ?? String(e) });
  }
};

/** #4994 PR B: an agent's `add-queue`, the panel's `addQueue`. An add (`on: true`) shows the panel's add notice, with
 *  View updates, as Components' boxes do (owner decision B on #5005, 2026-12-06); a remove shows none. An id that is not a set the engine
 *  builds is refused by name (review of #5005, nit), and nothing is written: the panel never sends one, and the queue's
 *  stale-key sweep would drop it in silence. `ok: false` makes the agent's command fail (`agent-dispatch.ts`). */
const agentAddQueue = async (ids: readonly string[], on: boolean, sink: ActionSink): Promise<void> => {
  const unknown = ids.filter((id) => !queueable(id));
  if (!unknown.length) return addQueue(ids, on, on, sink);
  let present: readonly string[] = [];
  try { present = presentCache ?? await presentDefs(); } catch { /* the queue as read without the file's sets */ }
  sink.post({ type: 'add-queue', ok: false, queued: queuedFor(present), error: `no component set ${unknown.join(', ')} for the add queue — it takes the ids of the sets Prism3 builds` });
};

/**
 * #5329 (owner decision Q5316.1 A, 2026-12-13): THE AGENT'S NODE WRITES, ONE OPERATION, "LAYER EDITS". `set-properties`,
 * and each node write that joins it, reaches the file only through this entry, which `ACTIONS` holds as `set-properties`
 * (`guarded`): while it runs a panel write is refused, and while a panel write runs it is refused, as every other write.
 * `run` is the command's own write, through the write guard (`agent-writes.ts`). Its result is the agent's data, as
 * before; the run's verdict goes to the panel alone (its Activity row, and the activity log as the agent's), never into
 * the agent's sink, so the agent's result still carries `verdict: null` (Q3147.14 A).
 */
const layerEdits = async (_cmd: NodeWriteCmd, run: () => Promise<NodeWriteResult & Record<string, unknown>>, sink: ActionSink): Promise<void> => {
  let r: NodeWriteResult & Record<string, unknown>;
  try { r = await run(); } catch (e) {
    // The write threw (a failed version save, or a guard breach after earlier edits landed): the row and the log say it
    // did not finish, as `setOverride` does, and the throw goes on, so the agent's result stays `handler-threw`.
    const failure = `write failed: ${failureDetail(e)}`; // a head the report knows how to cut (`DETAIL_HEADS`), as Override's
    const failed: MainToUi = { type: 'layer-edits-result', ok: false, headline: LAYER_EDITS_COPY.threwHeadline, summary: failure, lines: [failure] };
    try { activityLog.post(failed, 'agent', agentCmd); } catch { /* a reader */ }
    postToUi(failed);
    if (announced) announced.row = true;
    throw e;
  }
  sink.data(r);
  const v = layerEditsVerdict(r);
  try { activityLog.post(v, 'agent', agentCmd); } catch { /* a reader */ }
  postToUi(v);
};

const drawSheetGuarded = guarded('build-components', drawOneSheet);

export const ACTIONS: AgentActions = {
  applyTheme: guarded('apply-theme', thenRestamp(applyTheme)),
  buildComponents: thenTellSet(guarded('build-components', buildComponents)),
  fileSetup: guarded('file-setup', fileSetup),
  styleGuide: guarded('style-guide', agentStyleGuide),
  prune: guarded('prune', prune, (confirm) => confirm),
  seedFromFile,
  updateComponents: guarded('build-components', updateComponents),
  // #4994 PR A: the Updates drawer's Components · out of date group for an agent, through `updateComponents` under this one hold.
  updateFile: guarded('build-components', updateFile),
  // #4994 PR B: the panel's own writes, for the agent's commands of the same names.
  updatesOff: setUpdatesOffGuarded,
  // Not `guarded`, as the panel's: none writes a layer or takes the hold; each is refused while a run holds the file (#4541).
  addQueue: agentAddQueue,
  panelsAdd,
  docsSelect,
  styleGuideSelect,
  captureBaseline: guarded('build-components', captureBaseline),
  adoptMembers: guarded('build-components', adoptMembers),
  drawSpecs: guarded('build-components', drawSpecs),
  panelsClean: guarded('prune', panelsClean, (confirm) => confirm),
  // Not `guarded`: its write is `applyTheme`'s, which is.
  setOverride,
  // #5329 Q5316.1 A: every node write holds the file as one operation, Layer edits.
  layerEdits: guarded('set-properties', layerEdits),
};

/**
 * THE AGENT LINK (off until the owner switches it on in the panel; a release build never persists it, a development
 * build remembers the owner's switch across launches, #4994). Commands arrive as
 * data and are routed by name into `ACTIONS` — see `agent-link.ts` for the mailbox and `agent-dispatch.ts`
 * for the routing. `status` reads the file's themed state the way `restoreToUi` and `seedFromFile` do,
 * without posting anything.
 */
/** #3309: the agent command running now, so the activity log can name what an agent's forwarded verdict answered. */
let agentCmd: string | null = null;
/** Whether that command is an update's check: it writes nothing, reads no Stop and runs to its end (#4994). */
let agentCheck = false;
/** #6717: whether the last agent command was one that writes, so its stored result closes with the run or, late, by itself. */
let agentWrote = false;
/** #2368: the announced agent run, with its start notice, until the link publishes its result. */
let announced: { id: string; cmd: string; notice: { cancel: () => void } | null; /** It threw, and left a row in History. */ row?: true } | null = null;
/** #4864: the last add's notice (Docs', and Components' since #4940), cancelled by the next add's (`add-notice.ts`); never
 *  an agent's or a run's. */
let addNotice: { cancel: () => void } | null = null;
/** Show a kept add's notice, one at a time; View updates opens Update file. */
const addNoticeOf = (kind: AddKind): void => { try { addNotice?.cancel(); } catch { /* already gone */ } addNotice = sayNotice(kind === 'again' ? 'add-again' : 'add-kept', [], () => { setMinimized(false); postToUi({ type: 'open-update-file' }); }); };
/** #4690: every command this build answers, in `status`'s order. A dev build answers its dev commands after the stable
 *  ones (#2530); a release build's list has `scan-facts` only, which ships in both released plugins since #2075 S2
 *  (Q-SA11 A). Read at call time, like every `PRISM3_DEV` branch. The link publishes
 *  it too, so the bridge's `figma_status` lists what the connected build accepts. */
const acceptedCommands = (): string[] => (PRISM3_DEV ? [...AGENT_COMMANDS, 'run-code', 'scan-facts'] : [...AGENT_COMMANDS, 'scan-facts']);
/** #4992 S5 (B9), #4994: a Stop on the agent's run out now, by its id, from a person in the drawer or an agent's `stop-run`.
 *  Null when the run was told; else why not. A style guide reads its own flag after each table; an applied update reads
 *  `agentStop` at each set boundary. DRAFT (#4994): the words. */
const askAgentStop = (id: string, by: 'person' | 'agent'): string | null => {
  if (agentCmd !== null && !STOPPABLE.has(agentCmd) && agentStop.running() === id) return `${agentCmd} has no safe place to stop, so it runs to its end`;
  if (agentCheck && agentStop.running() === id) return `this ${agentCmd} is a check. It writes nothing, so it runs to its end`;
  if (agentCmd === null || !agentStop.ask(id, new Date().toISOString(), by)) return 'no agent run with that id is going now. A run a person started is stopped from the panel';
  if (agentCmd === 'style-guide') styleGuideStop = true;
  return null;
};
const dispatch = createDispatcher({
  stopRun: (id) => askAgentStop(id, 'agent'),
  actions: ACTIONS,
  fileName: () => figma.root.name,
  // Streamed to the panel, which forwards them to the desktop bridge for the commands it delivered.
  onProgress: (id, progress, item, last) => postToUi({ type: 'agent-progress', id, progress, ...(item ? { item } : {}), ...(last ? { last } : {}) }),
  onLog: (id, line) => postToUi({ type: 'agent-log', id, line }),
  // The Activity drawer's agent rows (UI redesign S11): when a command starts, and when it has ended.
  // #2087: a build names its set (no def builds Button, as `buildComponents` does), so the Components page records its verdict.
  // #2368 (owner decision A): a command that writes the file is announced. The panel's bar shows it busy, and a host
  // notice says it is running and that closing Prism3 stops it; the notice stays up until its result is written.
  onStart: (id, cmd, apply, def, confirm) => {
    agentCmd = cmd;
    if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && cmd === 'run-code' && !guard.busy()) undo.start();   // #6717: its code may write
    agentCheck = (cmd === 'update-file' || cmd === 'update-components') && confirm !== true;
    agentStop.start(id);
    const busy = agentWrote = announces(cmd, confirm === true);
    postToUi({ type: 'agent-started', id, cmd, ...(apply ? { apply: true as const } : {}), ...(cmd === 'build-components' ? { def: def ?? button.id } : {}),
      ...(busy ? { busy: true as const } : {}) });
    if (busy) {
      try { announced?.notice?.cancel(); } catch { /* a notice; never fails the command */ }
      announced = { id, cmd, notice: sayNotice('agent-running', [cmd]) };
    }
  },
  // Q-MS37a (owner, 2026-12-30): a write that threw leaves a failed row in History, as Layer edits' does, where it left none and
  // only the agent was told why. The agent's own result is the same as before.
  onThrew: (cmd, e) => {
    // Heads the report knows how to cut (`DETAIL_HEADS`), each whole.
    const why = cmd === 'prune' ? `Clean up failed: ${failureDetail(e)}` : `write failed: ${failureDetail(e)}`;
    const failed = agentWrote ? threwVerdict(cmd, why) : null;
    if (!failed) return;
    const log = (): void => activityLog.post(failed, 'agent', cmd);
    try { if (cmd === 'draw-specs') activityLog.asSpecs(log); else log(); } catch { /* a reader */ }
    postToUi(failed);
    if (announced) announced.row = true;
  },
  onFinish: (id, cmd) => { if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV && cmd === 'run-code') undo.end(); agentCmd = null; agentStop.finish(id); postToUi({ type: 'agent-finished', id, cmd }); },
  // #4992 S5 (B9): a run a person stopped short from the drawer answers `stopped: { by: 'person', at }`.
  stopped: (id) => agentStop.result(id),
  // #1957, #3697 R7: an agent's write is declined before it starts while any write holds the file.
  refuse: (c) => {
    const asked = guardFor(c.cmd);
    const holder = guard.held();
    if (!asked || !writes(asked, c.cmd === 'prune' ? c.args.confirm : c.cmd === 'panels-clean' ? c.args.confirm === true : undefined)) return null;
    // #3394: a `set-override` preview reads and writes nothing, so it is never declined.
    if (c.cmd === 'set-override' && !c.args.confirm) return null;
    if (holder) return { message: busyMessage(holder), post: refusal(asked, true, holder) };
    const newer = newerRefusal(asked, true);
    return newer && { message: newer.message, post: newer, code: 'newer-file' };
  },
  // The panel's pills show an agent's result as they would a button's. An agent's prune PREVIEW goes as a
  // pill only: opened as the confirm dialog, the owner's Confirm would prune against the panel's knobs,
  // which are not necessarily the input the agent previewed.
  forward: (m) => {
    // #3309: the drawer records an agent's verdict as its own; so does the activity log, as the agent's.
    try { activityLog.post(m, 'agent', agentCmd); } catch { /* a reader */ }
    // #4994: the panel's Clean up keeps the tables by its own message; a count of them changes nothing it shows.
    if (m.type === 'panels-clean-result' && m.of === 'tables') { if (m.applied) void styleGuideCatalog(); return; }
    postToUi(m.type === 'prune-result' && !m.applied ? { ...m, pillOnly: true } : m);
  },
  // #3309: the read-only `activity` command reads the log, and only reads it. #5343 (owner decision, 2026-12-14): and the
  // runs History keeps in the file (`kept`, #5176), each with who ran it and its engine, so an agent reads after a reopen
  // what the person's History shows. Read each time, never cached: another person's run may have been kept since.
  activity: (a) => ({ ...activityLog.list(a), kept: keptHistory() }),
  census: () => componentCensus(figma as unknown as Parameters<typeof componentCensus>[0], ENGINE_VERSION),
  // #3147 Phase 2a: what the read-only node commands read. They only read it (`agent-reads.ts`).
  host: () => figma as unknown as ReadHost,
  // #5316: what the node writes write, only through their guard (`agent-write-guard.ts`).
  writeHost: () => figma as unknown as WriteHost,
  // #2853: what `scan-facts` reads. It only reads it (`scan-facts.ts`). Every build since #2075 S2 (Q-SA11 A).
  factsHost: () => figma,
  // #3300 B: the read-only `context` command's facts. Each read is caught on its own, so one that fails leaves the rest.
  contextFacts: async (): Promise<ContextFacts> => {
    let input: BrandInput | null = null;
    let source: ContextFacts['prism3']['source'] = 'none';
    try { input = restoreInput(figma.root); source = input ? 'local' : 'none'; } catch { source = 'unreadable'; }
    let collections: string[] = [];
    try { collections = (await figma.variables.getLocalVariableCollectionsAsync()).map((c) => c.name); } catch { /* unreadable → none */ }
    let colorVars = 0;
    try { colorVars = (await readFigmaVariables(figma.variables)).color.length; } catch { /* unreadable → 0 */ }
    let sets: ContextFacts['sets'] = { present: 0, due: [], queued: [], partial: true };
    let lastBuilt: string | null = null;
    try {
      const { ledger, present, due } = await ledgerDue();
      const why = { definition: 'definition moved', engine: 'engine moved', executor: 'executor moved', panel: 'panel format moved', description: 'description moved', moved: 'set moved from its furniture', labels: 'canvas labels refused' } as const satisfies Record<DueReason, string>;
      sets = {
        present: present.length,
        due: Object.entries(due).flatMap(([set, d]) => d.state === 'due' ? [{ set, why: why[d.reason] }] : []),
        queued: queuedFor(present),
        partial: true,
      };
      // The newest engine any set was built with, by numeric `major.minor.patch`.
      const num = (v: string) => v.split('.').map((x) => Number.parseInt(x, 10) || 0);
      const newer = (x: string, y: string) => { const [p, q] = [num(x), num(y)]; for (let i = 0; i < 3; i++) if ((p[i] ?? 0) !== (q[i] ?? 0)) return (p[i] ?? 0) > (q[i] ?? 0); return false; };
      for (const e of Object.values(ledger)) if (typeof e.engine === 'string' && (lastBuilt === null || newer(e.engine, lastBuilt))) lastBuilt = e.engine;
    } catch { /* no ledger read → no sets */ }
    return {
      file: { name: figma.root.name, currentPage: figma.currentPage.name },
      prism3: {
        source,
        // An input with no `modes` generates all four (`BrandInput.modes`), plus its custom modes.
        brand: input ? { id: input.id, name: input.name ?? null, modes: [...(input.modes ?? ['light', 'dark', 'hc-light', 'hc-dark']), ...(input.customModes ?? []).map((m) => m.name)] } : null,
        engine: { plugin: ENGINE_VERSION, lastBuilt },
        collections,
        themed: colorVars > 0,
      },
      sets,
      commands: acceptedCommands(),
    };
  },
  status: async () => {
    let brand: 'present' | 'absent' | 'unreadable' = 'absent';
    try { brand = restoreInput(figma.root) ? 'present' : 'absent'; } catch { brand = 'unreadable'; }
    let colorVars: number | null = null;
    try { colorVars = (await readFigmaVariables(figma.variables)).color.length; } catch { /* unreadable → null */ }
    return {
      status: {
        engineVersion: ENGINE_VERSION,
        build: BUILD_LABEL,
        file: { name: figma.root.name, currentPage: figma.currentPage.name, brandInput: brand, colorVars, themed: (colorVars ?? 0) > 0 },
        link: agentLink.state(),
        // #2530: a dev build answers its dev command too; a release build's list has none.
        commands: acceptedCommands(),
      },
    };
  },
});
export const agentLink = createAgentLink({
  root: figma.root,
  fileName: () => figma.root.name,
  dispatch: (raw, transport) => dispatch(raw, transport),
  engineVersion: ENGINE_VERSION,
  build: BUILD_LABEL,
  commands: () => acceptedCommands(),
  schedule: (fn, ms) => setTimeout(fn, ms),
  cancel: (h) => clearTimeout(h as ReturnType<typeof setTimeout>),
  onStored: () => { if (agentWrote) undo.wrote(); },
  onState: (state) => { postToUi({ type: 'agent-link-state', state }); },
  // #2368: the announced run's result is written once the link publishes it as its last command: its start notice gives
  // way to the finish notice.
  onRan: (r) => {
    const strip = beforeStrip !== null, done = agentDoneNotice(announced, r, headlineOf(r), VERDICT_KINDS, strip);
    if (!done || !announced) return;
    try { announced.notice?.cancel(); } catch { /* a notice; never fails the command */ }
    announced = null;
    if (done.end === 'failed') sayNotice('agent-unfinished', [done.line], strip && done.where ? () => { setMinimized(false); } : undefined);
    else sayNotice(done.end === 'finished' ? 'agent-finished' : 'agent-ended', [done.line]);
  },
});
// Closing the plugin ends the session, so the link record goes (#4735) — an agent reading no `link` then knows
// nobody is listening rather than waiting on a poll that will never come.
figma.on('close', () => { brandWatch.close(); try { agentLink.setOn(false); } catch { /* closing; nothing to report to */ } undo.flush(); });

onUiMessage((msg: UiToMain) => {
  switch (msg.type) {
    case 'ui-ready':
      // UI's listener is attached — rehydrate the knobs, then run the boot read-back (seed summary).
      restoreToUi();
      brandWatch.open();
      // The link is off on every launch of a release build; the panel's control starts from this. A development build
      // then switches it on if the owner left it on (#4994, `AGENT_LINK_KEY`), and says so in one notice (owner decision C,
      // 2026-12-06): the link now listens in every file a dev build opens, so it doesn't come on silently.
      postToUi({ type: 'agent-link-state', state: agentLink.state() });
      if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) {
        agentLinkSwitched = false;
        void Promise.resolve().then(() => figma.clientStorage.getAsync(AGENT_LINK_KEY))
          .then((v: unknown) => {
            if (v !== true || agentLinkSwitched) return;
            agentLink.setOn(true);
            tellFigmaDev(hostToast, 'agent-link-kept');
          }).catch(() => {/* storage unavailable: off */});
      }
      void sendThemePref();
      void sendPreviewLists();
      void keptEdits.read().then(({ sets, ok }) => { postToUi({ type: 'kept-edits', file: figma.root.name, session: KEPT_SESSION, ok, sets }); });
      sendHistory();
      if (typeof PRISM3_NETWORK !== 'boolean' || PRISM3_NETWORK) void sendBridgeToken();
      postToUi({ type: 'doc-settings', settings: docSettingsNow() });
      // #3301 (Q3170.1 A): the strip reads "Reading this file…" from this turn on, before anything below holds the thread:
      // the ledger's prints at open ran first, and the strip stayed silent until the first page. Page 0 of the file's
      // pages; the read after open (`fileSets`) posts the pages from 1.
      postProgress('read', { phase: 'work', item: null, done: 0, total: figma.root.children.length });
      // #3170: the panel paints first. This turn posts only what one root read answers; the reads below each start in a
      // turn of their own, so the panel has its brand and settings before any of them holds the thread.
      // #2909 Q2909.8 A: what is due, from the ledger, then the background hand-edit pass, so the panel knows both at rest.
      // #3110: the ledger's answer first, with no page loaded, so the panel is ready before the file is read.
      // #5190: the scan's three steps (the ledger read, the file read, the hand-edit pass) each start in a turn of their
      // own, so the panel answers between them. The strip's "Reading this file…" stays up to the pass's end, without a
      // page count while the pass runs (it reads sets, not pages), and the scan always ends with a `finish` reading, an
      // error or a write that ends the pass early included, so the panel never keeps saying it after the scan.
      const pagesAtOpen = figma.root.children.length;
      void (async () => {
        try {
          await breathe();
          void ACTIONS.seedFromFile(uiSink);
          await breathe();
          void sendFonts();
          await breathe();
          await ledgerSets();
          await breathe();
          await timed('file-sets', () => fileSets(undefined, true));
          await breathe();
          postProgress('read', { phase: 'work', item: null, done: 0, total: pagesAtOpen });
          await timed('hand-edit pass', handEditsPass);
        } catch (e) {
          // Each step answers its own failure (`readFileSets`, the pass). Anything past them still ends the scan, and is
          // logged rather than dropped, so a scan that stopped early leaves a trace in the console.
          console.error('[prism3 #5190] the scan after open stopped:', e);
        } finally {
          postProgress('read', { phase: 'finish', item: null, done: pagesAtOpen, total: pagesAtOpen });
        }
      })();
      return;
    case 'set-preview-lists':
      if (isLists(msg.pages)) void figma.clientStorage.setAsync(LISTS_KEY, msg.pages).catch(() => {/* best-effort */});
      return;
    case 'set-theme-pref':
      // The Theme menu's choice, kept per person (the owner's top-bar decision, 2026-10-05).
      if (isThemePref(msg.pref)) void figma.clientStorage.setAsync(THEME_PREF_KEY, msg.pref).catch(() => {/* best-effort */});
      return;
    case 'file-sets-request':
      // #2909: Update file's checklist — which sets the file holds, whether it is set up, and what is due. A read: never
      // guarded.
      if (msg.input) panelInput = msg.input;   // #3394: the brand on the panel's screen
      themeLook = 'due';   // #678
      void fileSets(msg.input, false, msg.seq);
      return;
    case 'due-request':
      // #3081 Q810 A: the badge's live recount, against the brand the panel holds. A read: never guarded.
      if (msg.input) { panelInput = msg.input; panelUnsaved = msg.unsaved !== false; }   // #3394: the brand on the panel's screen; #6009
      void fileDue(msg.input, msg.seq, msg.modesWere);
      return;
    case 'docs-state-request':
      // #4882: what each Docs output is in this file. A read: never guarded.
      void docsState(msg.seq, msg.edits === true);
      return;
    case 'add-queue':
      // #3129 Q833 A: Components' boxes and Update file's Remove, Remove all and Add all. Writes no layer and takes no hold; refused while a run holds the file (#4541).
      // #4940: `add` marks Components' own adds, which the add notice confirms.
      void addQueue(Array.isArray(msg.ids) ? msg.ids.filter((x): x is string => typeof x === 'string') : [], msg.on === true, msg.add === true, uiSink);
      return;
    case 'show-set':
      // #3119: "Show the set in Figma", from a bad Build set result in the Activity drawer.
      if (typeof msg.def === 'string') void showSet(msg.def);
      return;
    case 'updates-off':
      // #2956: Update file's "Turn off updates" / "Turn updates back on". A write of plugin data on the set: guarded.
      if (typeof msg.def === 'string') {
        const holder = guard.held();
        void ACTIONS.updatesOff(msg.def, msg.off === true, uiSink);
        // #6015: refused behind another write, or in a newer build's file (#6013), it still gets its answer: the Queue is
        // waiting for one.
        const why = holder ? busyMessage(holder) : newerFileMessage(figma.root);
        if (why) uiSink.post({ type: 'updates-off', def: msg.def, off: msg.off === true, ok: false, error: why.replace(/\.$/, '') });
      }
      return;
    case 'activity-note':
      // #3309: the panel's summary of a run of several writes, for the agent link's `activity`. Writes nothing.
      if ((msg.op === 'components' || msg.op === 'update') && typeof msg.headline === 'string')
        activityLog.note({ op: msg.op, ok: msg.ok === true, headline: msg.headline, lines: Array.isArray(msg.lines) ? msg.lines.filter((x): x is string => typeof x === 'string') : [],
          causes: msg.causes, steps: msg.steps });
      return;
    case 'activity-running':
      // #4875: what the drawer shows running now, for the agent link's `activity`. Writes nothing.
      activityLog.setRunning(msg.rows);
      return;
    case 'history-keep':
      // #5176 (owner decision A): a finished run, as History drew it, kept in the file's History with who ran it.
      keepHistory(msg.run);
      return;
    case 'run-ended': {
      // #533 (Q110 A): a short completion notice, only while minimized to the strip; the detail stays in Activity.
      const n = runNotice(msg.line, beforeStrip !== null);
      if (n) sayNotice(msg.failed === true ? 'run-ended-failed' : 'run-ended', [n], () => { setMinimized(false); });
      return;
    }
    case 'hand-edits-request':
      // #2909 Q2909.8 A: the background pass after load. A read: never guarded; a write starting ends it.
      void handEditsPass();
      return;
    case 'update-check-request':
      // #2909 Q2909.8 A: the full check, scoped to the sets the checklist flags. A read: never guarded.
      undo.during(checkSets(msg.defs, msg.input, msg.seq));   // #6722: Update file's run can wait on it between two parts
      return;
    case 'update-sets':
      // #2909: Update file's in-place update of the sets its checklist ticked, under the check's hash. Guarded, as the
      // agent's confirmed `update-components` is: the same action.
      // #3421 (Q39 A): a Kept edits set's own choice rides `sets` (`UpdateChoices.sets`), over the one for every set.
      void ACTIONS.updateComponents(msg.defs, msg.previewHash, { handEdits: msg.handEdits, ...(keptChoices(msg.sets) ? { sets: keptChoices(msg.sets) } : {}),
        ...(Array.isArray(msg.retire) && msg.retire.length ? { retire: msg.retire.filter((x) => typeof x === 'string') } : {}), ...(Array.isArray(msg.dropSizes) ? { dropSizes: msg.dropSizes.filter((x) => typeof x === 'string') } : {}), ...(msg.holdCover === true ? { holdCover: true } : {}), ...(msg.seen ? { seen: msg.seen } : {}), ...(msg.blocked ? { blocked: msg.blocked } : {}), ...(msg.more ? { more: msg.more } : {}) }, msg.input, uiSink);
      return;
    case 'update-run':
      // #6722: one press of Update file, from its start to its end, is one undo step.
      if (msg.on) pressed = msg.n; else if (msg.n === pressed) pressed = null;   // #7012
      if (msg.on) undo.begin(msg.n, { steps: Array.isArray(msg.steps) ? msg.steps.filter((x) => typeof x === 'string') : [], docs: msg.docs === true, ...(Array.isArray(msg.adds) ? { adds: msg.adds.filter((x) => typeof x === 'string') } : {}) }); else undo.finish(msg.n);
      return;
    case 'update-stop':
      // #3170 Q3170.4 A: read by the panel's running update at its next set boundary; nothing running, nothing to stop.
      if (guard.holding('build-components')) updateStopAsked = true;
      return;
    case 'manifest-export':
      // #4469: a read of the file's component manifest, to download. Never guarded.
      exportManifest();
      return;
    case 'docs-leads-request':
      // #5410: what Docs' lists of components hold. A read of the engine alone; never guarded.
      postToUi({ type: 'docs-leads', leads: componentDefs.filter((d) => d.figmaProperties && leadsPanel(d.id)).map((d) => d.id) });
      return;
    case 'keep-edits':
      // Q5976.4.5: the panel's unsaved work, as it changes. Kept per person and per computer, never in the file.
      if (msg.own && typeof msg.own === 'object' && Array.isArray(msg.gone)) void keptEdits.keep(msg.own, msg.gone).then((kept) => { if (kept !== keptSaid) { keptSaid = kept; postToUi({ type: 'edits-kept', kept }); } });
      return;
    case 'saved-input-request':
      // #4808: Reset, back to the last Apply: the brand the file holds now. A read; never guarded.
      // #6009: with the same saved brand as before, variables that moved since stay unexplained, so the next write still asks.
      void openRead.then(readSeen).then((seen) => {
        const reply = savedInputReply(figma.root);
        postToUi(reply.input ? { ...reply, ...sendBrand(fileSeen && seen.mark === fileSeen.mark ? fileSeen : seen) } : reply);
      });
      return;
    case 'brand-taken':
      // #6739: the panel dropped its line as it showed or undid the brand, whichever brand this answers for.
      brandWatch.forget();
      // #6009: known from here, not from when it was sent: the panel's engine may have refused it.
      // An answer to an earlier one says nothing of the brand sent since.
      // Undone, the brand from before it is on screen again, so the file's is one it doesn't hold: the next write asks.
      if (msg.undone) { fileSeen = fileBefore; undone = true; }
      else if (msg.sent === brandSent.n) { fileBefore = fileSeen; fileSeen = brandSent.seen; }
      else return;
      if (fileSeen) brandWatch.knows(fileSeen.mark);   // #6739: the brand now on the panel's screen
      return;
    case 'draw-sheet':
      // #4365 PR 3: Docs › Specs, one sheet for the component its dialog names, under the same hold as Draw specs.
      // Read again after it: the page has another sheet, and the selection may be as it was.
      void drawSheetGuarded({ layer: String(msg.of?.layer ?? ''), id: String(msg.of?.id ?? ''), ...(msg.of?.join === 'keep' || msg.of?.join === 'list' ? { join: msg.of.join } : {}) }, uiSink).finally(() => pickNow.again());
      return;
    case 'sheet-watch':
      pickNow.set(msg.on === true);
      return;
    case 'sheet-plan':
      sheetPlans.get(msg.id)?.(msg);
      return;
    case 'draw-specs':
      // #4876: Update file's Specs step, through the agent's `draw-specs` action and guard.
      void ACTIONS.drawSpecs(undefined, 'due', uiSink);
      return;
    case 'doc-settings-save':
      // #2909 (Q2909.23 A): Documentation's settings, kept in the file. Takes no hold; refused while a run holds the file (#4541).
      saveDocs(msg.settings, msg.add, uiSink);
      return;
    case 'apply-theme':
      // #1909: the panel's Skip or Rename for each collision, when it posts them; none is the refusal as before.
      if (msg.replace === true && fileTold !== null) fileSeen = fileTold;   // #6009: "Replace it", for the brand it was told about
      const e = msg.edits, edits = e && (e.choice === 'keep' || e.choice === 'overwrite') && typeof e.print === 'string' ? e : undefined;
      void ACTIONS.applyTheme(msg.input, isChoices(msg.collisions) ? msg.collisions : undefined, uiSink, ...(edits ? [msg.modesWere, undefined, edits] as const : msg.modesWere ? [msg.modesWere] as const : []));
      return;
    case 'build-components':
      // `msg.def` straight through, `undefined` included — the resolution lives in `buildComponents`
      // (absent means Button) rather than being defaulted here, so there is one place that decides it.
      void ACTIONS.buildComponents(msg.def, uiSink);
      return;
    case 'prune':
      // #1521 — `confirm` decides preview vs delete; both recompute from a fresh read inside `prune`. #5262: against the
      // brand the file holds; the message's `input`, the panel's brand, is not read.
      void ACTIONS.prune(msg.confirm, msg.confirm ? msg.previewHash ?? null : null, msg.confirm ? msg.hold ?? {} : {}, uiSink);
      return;
    case 'open-docs':
      // #2637 Q384 — the bar's Docs. A read of nothing and a write to nothing in the file: never guarded.
      figma.openExternal(DOCS_URL);
      return;
    case 'open-agent-apps':
      figma.openExternal(FIGMA_AGENT_APPS_URL);
      return;
    case 'open-issue':
      // #2069 Q116 A — Report a problem's prefilled issue. Only the issue form on this repo opens; anything else is dropped.
      if (isIssueUrl(msg.url)) figma.openExternal(msg.url);
      return;
    case 'file-setup':
      // #1554 — scaffold the page skeleton + build the two template assets. Its own action.
      holdCover = msg.holdCover === true;
      void ACTIONS.fileSetup(uiSink);
      holdCover = false;
      return;
    case 'style-guide':
      // #259 — the color tables, after Apply theme. Its own action.
      void ACTIONS.styleGuide(msg.options ?? {}, uiSink);
      return;
    case 'style-guide-catalog-request':
      // S11.2 — the Build style guides page's tree, titles and Set up file state. A read: never guarded.
      undo.during(styleGuideCatalog());   // #6722: as the check
      return;
    case 'scan-file':
      // #2075 S2 — Start's "From this Figma file", over the scope control's choice (#5563). A read: never guarded.
      void panelScan(msg.scope);
      return;
    case 'layer-scan':
      // #5563 — which layers hold each value. A read: never guarded.
      void layerScan(msg.scope, msg.input);
      return;
    case 'remap-apply':
      // #5563 — Remap's matches, under the file-wide hold. A development build only, as the page that sends it is.
      if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) void guarded('remap', remapApply)(msg, uiSink);
      return;
    case 'remap-saved-read':
      if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) { sendSaved(); void sendLeft(); }
      return;
    case 'remap-keep':
      if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) void leftHere().keep(msg.own, msg.gone);
      return;
    case 'remap-stop':
      remapStop = true;
      return;
    case 'scan-stop':
      scanStop = true;
      return;
    case 'scan-scope-watch':
      // #5563 — the scope control came on screen, or left it. A read: never guarded.
      scopeNow.set(msg.on === true);
      return;
    case 'select-frame':
      if (typeof msg.id === 'string') selectFrame(msg.id);
      return;
    case 'select-layers':
      if (Array.isArray(msg.ids)) void selectLayers(msg.ids.filter((x): x is string => typeof x === 'string'));
      return;
    case 'style-guide-cleanup':
      // Q412 A — the confirmed cleanup. A write under the file-wide hold (#3697 R7): never while any write runs.
      { const holder = guard.held(); if (holder) { uiSink.post(refusal('style-guide', false, holder)); return; } }
      { const newer = newerRefusal('style-guide', false); if (newer) { uiSink.post(newer); return; } }
      void guard.run('style-guide', () => { undo.start(); const of = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []); return styleGuideCleanup(of(msg.ids), of(msg.untouched), uiSink); }).finally(() => { undo.end(); docsAgain(); });
      return;
    case 'panels-clean':
      // #3137 Q3137.7 A: Clean up's usage panels, through the same action and guard as the agent's `panels-clean`.
      void ACTIONS.panelsClean(msg.confirm === true, msg.hold ?? [], msg.of === 'specs' || msg.of === 'earlier' || msg.of === 'cover' ? msg.of : undefined, undefined, uiSink, Array.isArray(msg.take) ? msg.take.filter((x) => typeof x === 'string') : []);
      return;
    case 'agent-stop':
      // #4992 S5 (B9): a person's Stop on the agent's run out now, by its id; only a run with a safe place to stop. A style
      // guide reads its own flag after each table; an applied update reads `agentStop` at each set boundary.
      askAgentStop(msg.id, 'person');
      return;
    case 'style-guide-cancel':
      // S11.2 (P7) — read by the running style guide after its current table; nothing running, nothing to stop.
      if (guard.holding('style-guide')) styleGuideStop = true;
      return;
    case 'agent-link':
      // The owner's switch — the only way the link turns on. See `agent-link.ts`.
      agentLink.setOn(msg.on);
      // #4994: a development build remembers the switch for the next launch; a release build keeps nothing.
      if (typeof PRISM3_DEV === 'boolean' && PRISM3_DEV) {
        agentLinkSwitched = true;
        void Promise.resolve().then(() => figma.clientStorage.setAsync(AGENT_LINK_KEY, msg.on === true)).catch(() => {/* best-effort */});
      }
      // #2949: the strip's Turn off also restores the full window (and so does any switch-off while minimized).
      if (!msg.on) setMinimized(false);
      return;
    case 'agent-command':
      // Transport B: a command the desktop bridge delivered through the panel's socket. The same
      // dispatcher as the mailbox — and the same refusal when the owner has not switched the link on.
      undo.moved();   // #7256: posted by the panel, so after any row it had to send
      if (!agentLink.state().on) {
        const id = typeof (msg.command as { id?: unknown })?.id === 'string' ? (msg.command as { id: string }).id : '';
        const cmd = typeof (msg.command as { cmd?: unknown })?.cmd === 'string' ? (msg.command as { cmd: string }).cmd : '';
        postToUi({ type: 'agent-result', result: failedResult({ id, cmd, transport: 'bridge', engineVersion: ENGINE_VERSION, at: new Date().toISOString(), fileName: figma.root.name }, { code: 'link-off', message: 'the agent link is off in this plugin session' }) });
        return;
      }
      void dispatch(msg.command, 'bridge').then((result) => {
        agentLink.noteCommand(result);
        postToUi({ type: 'agent-result', result });
      });
      return;
    case 'agent-bridge':
      agentLink.setBridge(msg.connected);
      return;
    case 'agent-bridge-paired':
      if ((typeof PRISM3_NETWORK !== 'boolean' || PRISM3_NETWORK) && typeof msg.token === 'string' && msg.token) void figma.clientStorage.setAsync(BRIDGE_TOKEN_KEY, msg.token).catch(() => {/* best-effort: asked again next time */});
      return;
    case 'agent-bridge-unpaired':
      if (typeof PRISM3_NETWORK !== 'boolean' || PRISM3_NETWORK) void Promise.resolve().then(() => figma.clientStorage.deleteAsync(BRIDGE_TOKEN_KEY)).catch(() => {/* best-effort */});
      return;
    case 'resize-ui': {
      // Resize on every drag message so the window tracks the pointer; persist only on the
      // commit (pointer-up), so a drag is one storage write rather than hundreds.
      // #2949: never while the window is the strip, which draws no grip; a late drag message neither leaves the strip
      // nor keeps its size.
      if (beforeStrip) return;
      const size = clampSize(msg.width, msg.height);
      uiSize = size;
      figma.ui.resize(size.width, size.height);
      if (msg.commit) void figma.clientStorage.setAsync(UI_SIZE_KEY, size).catch(() => {/* best-effort */});
      return;
    }
    case 'minimize-ui':
      // #2949: the Minimize tile and the strip's Restore. The window only; the link and its poll are untouched.
      setMinimized(msg.minimized === true);
      return;
    default:
      assertNever(msg); // compile error if a UiToMain variant is added but not handled here
  }
});

/** THE PANEL FORMAT A SET'S ENTRY CARRIES (#3205): `PANEL_FORMAT` on a family's lead set while Documentation has the
 *  usage panels on for this file, the sets whose update checks a panel (`updateTargets`' `doc`); nothing on any other.
 *  The file's switch is read once per call, unless the caller hands in the value its run already read (#3870). Defined
 *  here, at the end, so the lines public guides cite above stay put; it is called only once the module has loaded. */
const panelFormatOf = (panels?: OutputChoice, cat: Catalog = setsOf(brandOf(undefined))): ((def: string) => { panel?: number; changed?: string; text?: string }) => {
  const on = panels ?? usageOf(docSettingsNow());
  // #5918: and the words it shows, so a def whose words moved makes the set due only when its panel would read differently.
  // #2889: and the text of its "Last changed in" block, so a fold that moves it makes the set due (owner decision A).
  return (id) => (leadsPanel(id) && keeps(on, id) ? { panel: PANEL_FORMAT, changed: lastChangedKey(id), text: panelTextOf(id, cat) } : {});
};
/** #5918: the hash of what `id`'s usage panel says, as `updateTargets`' `doc` plans it. A def's words are fixed for the
 *  session but for the right-to-left sets they name (#5510), so each is worked out once per brand's list. */
const panelTexts = new Map<string, string>();
const panelTextOf = (id: string, cat: Catalog): string => {
  const key = [id, cat.script, ...cat.defs.slice(componentDefs.length).map((d) => d.id)].join();
  let t = panelTexts.get(key);
  if (t === undefined) panelTexts.set(key, t = usagePlanOf(id, { names: defName, rtl: hasRtl(cat) })?.hash ?? '');
  return t;
};
