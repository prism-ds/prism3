/**
 * THE IN-PLACE UPDATE, APPLIED (#2265 PR 2, owner decision Q85 A, every §10 recommendation).
 *
 * `update-plan.ts` says what an update would do; this does it, and only what that says. The confirm carries the
 * dry run's `previewHash`, and the file is read again here and refused unless it still hashes the same, so the
 * update acts on the file the designer (or agent) was shown, not on a file that moved since (§6).
 *
 * ── WHAT IS KEPT, ALWAYS ─────────────────────────────────────────────────────────────────────────────────
 *
 * The set node, every member node (so its component key, which every instance in a file using the library
 * follows) and every child the plan still has (so its id, which an override on a nested layer is tied to). The
 * member is configured by the build's own `build`, given the node the file already holds, so the update writes
 * exactly what a build writes and in the same order (`write-components.ts`, `ComponentApplyOptions.update`).
 * Only three plan changes make a new node, each listed by the dry run: a child whose type changed, a renamed
 * part (the old one is removed, the new one built), and a property whose type changed (deleted, then added).
 *
 * ── THE DEFAULTS, NEVER A SILENT CHOICE ──────────────────────────────────────────────────────────────────
 *
 *   hand edits         kept and reported (Q1). A node a designer edited keeps every field of its own, and its
 *                      record keeps its old hash, so the next dry run still reports it.
 *   dropped members    kept in the set and marked deprecated, never deleted (Q2). Their names are recorded on the
 *                      set (`RETAINED_KEY`), and the description says so.
 *   unstamped          skipped (Q4); `adopt-members` is the one-time claim.
 *   no record          updated by default and named in the verdict, never read as having no hand edits; without a
 *                      record one cannot be told from the plan (Q113 A). `choices.noBaseline: 'skip'` leaves it.
 *   structural edit    the whole member skipped: its paths can no longer be trusted node by node (§5).
 *   collapse           a set an axis removal would collapse is refused: those members cannot stay in the set,
 *                      and deleting them is never the default. The dry run lists it as a blocker (`setRefusal`, #2592).
 *
 * ── THE ORDER (§7) ────────────────────────────────────────────────────────────────────────────────────────
 *
 * Preflight first, writing nothing: the hash, then the dry run's blockers, which include every font the plans' text
 * styles and the members' text nodes need, and every variable, style and nested or swapped component the plans name
 * (#2601). A set with any is refused by name, in the dry run's words. Then a named version (Q7), once, before the first write; if the host refuses it, nothing is
 * written. Then each set, nested sets first (Q8): member renames in one synchronous block (the set never holds
 * two axis lists at a host boundary, #1780), property deletes and default edits, the deprecation marks, and the
 * build's own pass, which configures the members, builds the new ones, declares and wires properties, lays out
 * the grid and reads everything back. Each member's stamp is written LAST, after its record, so a run that stops
 * part-way leaves its finished members current and the rest out of date, and running the update again finishes
 * it. One undo reverts the whole run: nothing here calls `commitUndo`, and `undo-step.ts` closes the step after its last write (#6717), or after the last part of the panel's run (#6722).
 *
 * ── VERIFY, READ OFF THE HOST (§7) ────────────────────────────────────────────────────────────────────────
 *
 * Identity: the set's key, every surviving member's key and id, and every surviving child's id, captured in
 * preflight, compared after the run. A difference is a failure naming the member, apart from the children the
 * dry run said would be replaced. Content: `diffAnatomy` of every updated and every added member against its plan, apart from
 * the nodes kept as hand edits, and its prototype reactions against the ones the plan gives it (#2466), unless they
 * were kept as a hand edit. Either failing makes the verdict a failure.
 */
import { variantWords } from './edit-list';
import { instancesInFile } from './live-instances';
import { failureDetail, leftInFile } from './apply-summary';
import { missNoteOf } from './miss-note';
import { diffAnatomy, layerPart, type HostNode, planComponentName, planSetLayout, planSetProperties, standaloneComponentName, type AnatomyPlan, type FigmaNodePlan } from '@prism3/engine/components';
import { combineOf, coordKey, keptSwitch, partRenames, type ComponentRename, slotMigrationOf, slotTextMigrationOf } from '@prism3/engine';
import { applyComponentPlan, descriptionIsOurs, emitCoordValue, keptBoundOf, memberStamp, partialWriteOf, STAMP_KEY, takesNewFill, writeDescription, type ComponentApplyResult, type Described, type ComponentsApi, type CompPageTarget } from './write-components';
import { NS } from './persist-figma';
import { pacer } from './pace';
import { isLibraryIcon, BASELINE_KEY, CORE_ICONS, UPDATING_KEY, baselineDiff, baselineOf, builtByPrism3, handEditCauses, nodesByPath, faceMark, keepOverLeft, leaveMember, needsUpgrade, readBaseline, recordLeft, recordBegun, addingOn, noteAdding, recordLinks, snapshotMember, upgradeRecord, writeUpgrade, type Edits, type OwnershipRead, type SnapNode, faceOf, markUnproven, propId, writeBaseline } from './member-baseline';
import { acrossSetWrites, any, asRead, changedSince, createRunEdits, isDue, isGone, lookOf, marksSaid, saysNow, switchedIn, type AsRead, type Look, type Meanwhile, type RunEdits } from './run-edits';
import { layerAt } from './by-hand';
import { RETIRED_ICONS } from './icon-retire';
import { drivenIn, freedIn, stillSays, type Driven, type Removed } from './freed-words';
import { renamedPath, renameRecord } from './renamed-paths';
import { drawnFaults, faultAt, faultLine, varsById } from './drawn';
import { noteAccepted, type Judged } from './recorded-edits';
import { reorderPages, setPageCanvas, stripNestPrefix } from './file-setup';
import { FORMER_PAGES, TAXONOMY } from './file-taxonomy';
import { emptiedLine, pageMovesDue, pageMovesLine, relocateSets, relocateTables, type PageMove, type TableMove } from './page-moves';
import { unplacedMiss } from './style-guide';
import { blockHeadersLines, placeBlockHeaders, type BlockHeaderApi, type BlockHeaderDue } from './page-header';
import { settleRtlAfterUpdate, stoodOver, type Stood } from './rtl-block';
import { settleSheets } from './sheet-place';
import { moveOwn, readTag, furnitureDueCount, drawnOfDue, type FurnitureDue, type FurnitureOutcome, type XNode } from './canvas-furniture';
import { rerecordSpecPanels } from './spec-panel';
import { editsHeld, waitsOnEdits } from './item-edits';
import { isLivePanel, readPanelTag, recordBarePrints, rerecordDocPanels, type PanelApi, type PNode } from './doc-panel';
import { rereadAfter, withRoot } from './run-read';
import { isLiveSpecPanel, readSpecTag } from './spec-tag';
import { WHY, type Reason } from './update-reasons';
import { changesOn, editsOnLeft, uncheckedIn, uncheckedLine, drawnOf, moveOwner, asideMembers, markedOnce, combineParts, oldSetsOf, pageOldSets, recordLateLinks, changesLine, holders, waitsFor, waitsWith, staysFor, needsLine, nestLacks, type Goer, ownWorkNow, RETAINED_KEY, REACTIONS, MOVES, deprecatedDescription, ownDescription, isPublished, nestedFirst, breakingClause, breaksConsumers, nestedMemberFaults, nestFaultLine, breakingSection, furnitureParts, withSetSlots, hostPorts, locateSets, pageSetMoves, pageSnugSets, canvasLine, canvasRefusedLine, previewLine, previewUpdate, readSetView, readSingleView, recordKeepsNow, renamedComponent, runHost, setUpToDate, carryDue, nestTextCarryFor, slotMigrationFor, slotTextMigrationFor, type Breaking, type SetPreview, type UpdateHost, type UpdatePreview, type UpdateTarget, keptPropertiesLine, mergedSlotsLine, strokesUnsureLine, renamedIconsLine, type RenamedIcon, removedPropertiesLine, renamedPropertiesLine, ownDefaultsLine, ownOptionsLine, type OwnDefault, type HostSetView } from './update-plan';
import { cantMove, moveInstances, saidInstance, type OldMember, type PlacedNode } from './set-combine';
import { fillSlots, type FillOutcome, type MigNode } from './slot-migration';
import { fillSlotText, type SlotTextOutcome, type TextMigNode } from './slot-text-migration';
import { keepShown, keptDefaultLine, showing, type KeepNode, type KeptDefault } from './keep-default';
import { fillNestText, nestLossy, reportOnly, toWrite, type NestNode, type NestTextOutcome } from './nest-text-carry';
import { aboutToWrite, leftoverSlots, madeKeyOf, noteDefaults, propertyKeys, readMade, recordMade, twinsOf, withWords } from './made-properties';
import { facesOf, keepCarry, keptCarry, readCarry, savedLine, unkeptLine, type CarryKind, type CarryUnkept } from './slot-carry';
import { saveVersion } from './version-title';
import type { Held, Ledger, LedgerEntry } from './as-built-ledger';
import { REACTIONS_PATH, plannedRead, reactionMap, reactionVerdict, reactionsText } from './reactions';
import { ABOUT_NAME, aboutIsWork, aboutLine, drawAbout, type AboutApi, type AboutOutcome, type AboutRoot } from './about-frame';
import { publishDescription } from './library-about';
import type { Cause, SetResult } from './messages';
import { cause, runCause, mergeCauses, CAUSE_WHAT } from './causes';
import { andList } from '../../studio/src/state/update-scope';
import { clearAutoOff, UPDATES_OFF_COPY, type UpdatesOff } from './updates-off';
import { SIZES_COPY, notOurs, closeUp, keptSizeLines, bySize, seenIn, readSize, type SizeOff, type SizeRefused } from './size-removal';
import { RETIRE_COPY, holdUnproven, noneRetired, noteLists, retiredLines, retireFaults, retireIcons, type IconsRetired, type Live as IconLive, type Root } from './icon-retire';
import { COVER_NAME, coverIsWork, coverLine, coverPageOnlyLine, drawCover, type CoverApi, type CoverOutcome, type CoverRoot } from './cover-frame';

type MergeNode = { name?: string; remove?: () => void; getInstancesAsync?: () => Promise<PlacedNode[]> };
/** The set's record of the members an update kept and marked deprecated (Q2), and their description's prefix (Q104 A):
 *  held in `update-plan.ts` since #4929, where the dry run reads them, and named here as before. */
export { DEPRECATED_PREFIX, DEPRECATED_MARK, RETAINED_KEY } from './update-plan';

const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

/** The one hash a confirm echoes: every set's own hash, and what was missing or refused. */
export const previewHashOf = (r: UpdatePreview): string => setsHashOf(r) + fileHashOf(r);
/** What of it is about the sets. */
const setsHashOf = (r: UpdatePreview): string =>
  // A set's move (#2542), the page list (#2568) and the set's blockers are in the hash, so a set or a page someone moves,
  // or a font or variable that comes or goes (#2601), between the check and the confirm refuses the apply.
  fnv(JSON.stringify([r.sets.map((s) => [s.set, s.previewHash, ...(s.setMove ? [s.setMove] : []), ...(s.blockers.length ? [s.blockers] : []), ...(s.furniture ? [s.furniture] : []), ...(s.heldBy || s.frees || s.loose ? [[s.heldBy, s.frees, s.loose]] : [])]), r.missing, r.refused,
    // #6414: the sets that move along with a panel, only when there are any.
    ...(r.rides ? [{ rides: r.rides }] : []),
    // #2989: the sets to move to their pages, the same way.
    ...(r.pageMoves ? [{ pageMoves: r.pageMoves }] : [])]));
/** #6824: the page plan with a place for the sets in `moves` alone, so `relocateSets` makes no other move, one that came due since the
 *  check (`due`) included. Sets that go to one component's page (`home`) all stay where one of them must. */
const onlyMoving = (moves: readonly PageMove[], due: readonly PageMove[]): typeof TAXONOMY => {
  const homeOf = (def: string): string => moveOwner(def), listed = (m: PageMove): boolean => moves.some((x) => x.set === m.set && x.from === m.from);
  const goes = new Set(moves.map((m) => homeOf(m.set)));
  for (const m of due) if (!listed(m)) goes.delete(homeOf(m.set));
  const stays = new Set(FORMER_PAGES.flatMap((f) => f.defs.map(homeOf)).filter((d) => !goes.has(d)));
  return { ...TAXONOMY, sections: TAXONOMY.sections.map((s) => ({ ...s, leaves: s.leaves.map((l) => ({ ...l, defs: l.defs.filter((d) => !stays.has(d)) })) })) };
};
/** And what is about the file: a change here refuses the whole update (#6824). */
const fileHashOf = (r: UpdatePreview): string =>
  fnv(JSON.stringify([...(r.pages ? [r.pages] : []),
    // The sets on a former page that this update doesn't cover. One it does is held to its own hash, which names its page.
    ...(r.movesBeside ? [{ movesBeside: r.movesBeside }] : []),
    // #6692: the pages whose canvas is still white, only when there are any.
    ...(r.canvas ? [{ canvas: r.canvas }] : []),
    // #3171: the style-guide tables to move, the same way.
    ...(r.tableMoves ? [{ tableMoves: r.tableMoves }] : []),
    // #3172: the block headers, the same way.
    ...(r.blockHeaders ? [{ blockHeaders: r.blockHeaders }] : []),
    // #2858: the About frame, only while it is work, so a file whose frame is current hashes as it did before it.
    ...(aboutIsWork(r.about) ? [r.about] : []),
    // #2859: the library cover, the same way.
    ...(coverIsWork(r.cover) ? [{ cover: r.cover }] : [])]));

/** The host an apply needs: the file the dry run reads, and the executor's port, which are the same `figma` in
 *  the plugin. Two parameters because they are two surfaces, and the offline host models each separately. */
export type ApplyHost = UpdateHost & { saveVersionHistoryAsync?(title: string, description?: string): Promise<unknown> };

/**
 * WHAT TO DO WITH HAND EDITS (design note §5, owner decision Q1). `keep`, the default: the node keeps the edit,
 * its record keeps the old hash, and the next dry run still lists it. `overwrite`: the plan's values are written
 * over it and the record is reset. `accept`: the edit stays and becomes the record, so it stops being listed. A
 * member with a layer added or removed by hand is skipped under all three: its paths are not to be trusted.
 */
export type HandEditChoice = 'keep' | 'overwrite' | 'accept';
/**
 * WHAT TO DO WITH A MEMBER THAT HAS NO AS-BUILT RECORD. Without one, a hand edit cannot be told from the plan, so it counts as the
 * person's (#7098, owner decision Q-HE5 A) and its whole set waits, named, until somebody says what it is. `update`: it is
 * brought to the plan (the named version saved first holds what was there). `skip`: it is left as it is and listed, and the rest of the set is written.
 * With neither, the hand-edit choice made for the set says it: `overwrite` is `update`, and `accept` keeps every layer of it as it stands and
 * records that, so the next check can tell an edit. `keep`, the default, waits.
 * The Ref Legacy master's field-label members are this case: out of date when the record was captured, so never recorded.
 */
export type NoRecordChoice = 'update' | 'skip';
type Unrecorded = NoRecordChoice | 'accept' | 'wait';
/** The choices a confirm carries: one for every set, and any set by name in place of it. */
export type UpdateChoices = {
  handEdits?: HandEditChoice; noBaseline?: NoRecordChoice;
  /** `unlist` (#5484, Q-HE2 A): beside Keep, the variants, by name, whose edits stop being listed: each is kept and recorded as `accept` does it, and the
   *  set's others as `keep` does. The panel's alone, as `retire` is. */
  sets?: Record<string, { handEdits?: HandEditChoice; noBaseline?: NoRecordChoice; unlist?: readonly string[] }>;
  /** #4100 — the icons, by node id, the person ticked to remove once nothing uses them. The panel's alone: the agent
   *  protocol refuses the key (`parseChoices`). */
  retire?: readonly string[];
  /** #5556 — the sets, by def, whose turned-off sizes the person ticked to remove once nothing uses them. The panel's
   *  alone, as `retire` is. */
  dropSizes?: readonly string[];
  /** #5415 — the panel's Cover row is held, so this run leaves the cover as it is. The panel's alone, as `retire` is. */
  holdCover?: boolean;
  /** #6824: each set as the person's check read it, and the ones it couldn't update, which aren't in the run. The panel's alone
   *  (`update-sets`). */
  seen?: Readonly<Record<string, readonly [hash: string, drawn: string, edited?: readonly string[]]>>;
  blocked?: readonly string[];
  /** #7086: the sets that would break more than the person was shown, by def (`unshownBreaks`). The panel's alone. */
  more?: readonly string[];
};
/** #7203: the variants edited now that the person's check listed no edit on, in the words the panel's list uses. */
const editedSince = (p: SetPreview, listed: readonly string[]): string[] => [...new Set(p.handEdits.map((h) => h.member))].filter((m) => !listed.includes(m)).map(variantWords);
const choiceFor = (c: UpdateChoices | undefined, set: string): HandEditChoice => c?.sets?.[set]?.handEdits ?? c?.handEdits ?? 'keep';
const unlistFor = (c: UpdateChoices | undefined, set: string): ReadonlySet<string> => new Set(c?.sets?.[set]?.unlist ?? []);
const noRecordFor = (c: UpdateChoices | undefined, set: string): Unrecorded => c?.sets?.[set]?.noBaseline ?? c?.noBaseline ?? ({ overwrite: 'update', accept: 'accept', keep: 'wait' } as const)[choiceFor(c, set)];

/** #4068 — one part whose plan face did not load, written in the fallback its plan declares, `count` times. */
export type FontFallback = { part: string; face: string; used: string; count: number };

/** #4068 — THE FONT FALLBACKS AMONG A BUILD'S MISSES. For a `literalFont` the executor loads the face, then the plan's
 *  fallback, and reports each face that did not load as `<part>.font -> <family> <style> REFUSED (<ErrorClass>: <reason>)`
 *  (`write-components.ts`, #4358; `fontMissHead` below is that form's one copy here). A face miss on a part whose plan declares that face with a fallback is the
 *  designed outcome when the fallback then landed. The misses carry no member name, and a label whose fallback did not
 *  land reports its face twice (the literal's load, then the text write's load of the font the node still holds), so
 *  no count pairs them. The rule is the safe one: a part's face misses are fallbacks only when no miss says its fallback
 *  did not land (`<part>.font -> <fallback> REFUSED (`, or a `<part>.literalFont ->` miss naming it); otherwise every one stays
 *  a miss. A miss is never hidden as a fallback; a fallback can at worst read as a miss, as it did before #4068. */
/** #4068 — THE HEAD OF THE EXECUTOR'S MISS FOR A FACE THAT DID NOT LOAD (`write-components.ts`, every `loadFontAsync` catch:
 *  `<part>.font -> <family> <style> REFUSED (<ErrorClass>: <reason>)`, the form #4358 gave it). Both reads in
 *  `splitFontFallbacks` key on this one copy, and `test-update-apply.ts` checks it against the misses the real executor
 *  reports (`fallback/miss form`), so a change to the executor's wording fails by name rather than turning every
 *  fallback back into a miss in silence. The paste twin (`anatomy-figma.ts`) words it without `REFUSED`; an update runs
 *  the plugin executor only. */
export const fontMissHead = (part: string, face: string): string => `${part}.font -> ${face} REFUSED (`;

export const splitFontFallbacks = (misses: readonly string[], plans: readonly AnatomyPlan[]): { fallbacks: FontFallback[]; misses: string[] } => {
  const declared = new Map<string, { part: string; face: string; used: string }>();
  const walk = (n: FigmaNodePlan): void => {
    const f = n.literalFont;
    if (f) {
      const face = `${f.family} ${f.style}`;
      declared.set(fontMissHead(n.name, face), { part: n.name, face, used: `${f.fallback.family} ${f.fallback.style}` });
    }
    for (const c of n.children) walk(c);
  };
  for (const pl of plans) walk(pl.root);
  const drop = new Set<number>();
  const fallbacks: FontFallback[] = [];
  for (const [key, d] of declared) {
    const at = misses.flatMap((m, i) => (m.startsWith(key) ? [i] : []));
    const notLanded = misses.filter((m) => m.startsWith(fontMissHead(d.part, d.used)) || m.startsWith(`${d.part}.literalFont -> ${d.used} `)
      || m.startsWith(`${d.part}.literalFont -> DISCARDED (set ${d.used} `)).length;
    const count = notLanded ? 0 : at.length;
    for (const i of at.slice(0, count)) drop.add(i);
    if (count) fallbacks.push({ ...d, count });
  }
  return { fallbacks, misses: misses.filter((_, i) => !drop.has(i)) };
};

export type SetOutcome = {
  def: string;
  set: string;
  /** Why the set was not touched, when it was not. */
  refused?: string;
  /** #6824 — refused before anything in it was written, for a reason its line gives: the rest of the run goes on past it. */
  waits?: true;
  updated: string[];
  added: number;
  /** #5895 — the properties this run removed, and the ones it kept because nothing shows Prism3 made them. Absent when none. */
  removedProperties?: string[];
  keptProperties?: string[];
  renamedProperties?: { name: string; was: string }[];
  /** #6417 — the defaults somebody gave Prism3's own properties, kept. */
  ownDefaults?: OwnDefault[];
  /** #5929 — the preferred values somebody set on Prism3's own icon swaps, kept. */
  ownOptions?: OwnDefault[];
  mergedSlots?: string[];
  /** #6921 — the variants it wrote "Strokes included in layout" on where nobody can say whose the value was. Absent when none. */
  strokesUnsure?: string[];
  /** #6953 — the icons this run took as renamed, and replaced. */
  renamedIcons?: RenamedIcon[];
  /** #6953 — the icons this set's swaps start on that more than one component in the file is called, so none was put in. */
  iconsTwice?: string[];
  /** #7061 — the library icons this run left where it would have put the file's `icon`: what the library calls each where that differs, the variants that
   *  show it, and whether the set starts on it. */
  libraryIcons?: { icon: string; called?: string; members: string[]; starts?: true }[];
  /** #7061 — the icons this run put as a set's start in place of one Figma couldn't find, which no variant showed. */
  lostStarts?: string[];
  renamed: number;
  deprecated: string[];
  /** #5556 — how many members the brand's Sizes setting removed, and the ones it kept, each with what keeps it. `sizesLeft`:
   *  turned off and still in the file with nothing done (removal not ticked, or the run stopped first), so the ledger does
   *  not record the set and it stays due. Each absent when none. */
  sizesRemoved?: number;
  sizesKept?: SizeOff[];
  sizesLeft?: number;
  /** #5556 — the sizes Figma would not remove whole, and whether Stop is why some are left. */
  sizesRefused?: SizeRefused[];
  sizesStopped?: true;
  /** #3392 — members merged into another (an axis the ledger merges): their placed instances swapped onto the
   *  surviving member, then the member removed. Each with how many instances moved. Absent when none. */
  merged?: { member: string; into: string; instances: number }[];
  /** #5896 — what those merges changed beside the set: sets nobody updates any more, and variants moved out of theirs (`changesLine`). */
  frees?: string[]; loose?: string[];
  /** #5629 — the old sets this one took over from, as `SetPreview.combine` lists them, with what was moved. */
  combined?: NonNullable<SetPreview['combine']>;
  /** #5629 — the placed instances still on the old set that stepped aside, each named, so the designer can find it. */
  leftBehind?: { set: string; instances: string[] };
  /** Members left as they are, each with its reason. */
  skipped: { member: string; reason: string }[];
  /** #2956 — of `skipped`, the members skipped because the update could not apply around their hand edits (a layer added
   *  or removed by hand, a layer the update rebuilds that was edited by hand, a structural update on a hand-edited
   *  member). The rest of the set is written (#6418). Absent when none. */
  aroundEdits?: string[];
  /** #2956 (owner decisions 2026-11-17) — the set's updates are off, so this run left it as it is: who turned them off.
   *  Reported calmly, never ⚠ and never "not updated". Absent otherwise. */
  off?: UpdatesOff;
  /** #2865 — how many nodes (the set, or a single-component def's components) took the def's summary as their
   *  description in this run. Absent when none. */
  described?: number;
  /** #3907 — of `skipped`, the members the dry run read as behind today's plan whatever their hand edits (`behind` on
   *  its states): left out of date, so the ledger does not record the set as built from today's def, but where each is left for the edits on it
   *  (`aroundEdits`): that set is recorded with what they hold back (`held`, #6418). Absent when none. */
  behind?: string[];
  /** #5890, #5894 — what somebody changed on the set while this run went on, and what the run did about it. Absent when nothing. */
  meanwhile?: Meanwhile;
  /** Members updated with no as-built record, so with no hand-edit check, as somebody chose (`NoRecordChoice`). */
  unrecorded: string[];
  /** #7098 — the members with no as-built record that Accept as baseline kept as they stood, and recorded. Absent when none. */
  acceptedWhole?: string[];
  /** #7098 — of `updated`, the ones somebody accepted whole in an earlier run: every layer is theirs, so nothing on them changed. Absent when none. */
  stillTheirs?: string[];
  /** Of `unrecorded`, those whose record was from an earlier format (#2379 review). */
  earlierRecord?: string[];
  /** Hand edits, by member and path, and what this run did with them (`choices.handEdits`). */
  kept: { member: string; path: string }[];
  /** #3086 — the plan's bindings the build found absent on a node kept as a hand edit, by member, part and field: the
   *  edit kept, as asked, never a miss. Absent when none. */
  keptBound?: { member: string; part: string; field: string }[];
  /** #2956 point 4 (Q1 A, held for the owner) — the build's misses that name a member this run kept hand edits on: not
   *  written because the member is hand-edited, so listed apart from the misses and never read as a part to check. A
   *  member that could not be finished stays a miss. Absent when none, and under Overwrite. */
  editedMisses?: string[];
  /** #6419: how many hand edits this run left in place (`editsIn`), on the variants it wrote and on the ones it left whole.
   *  None under Overwrite but those on a variant it could not write. Absent when none. */
  edits?: number;
  handEdits: HandEditChoice;
  /** #5484 — of `kept`, the edits this run stopped listing (`UpdateChoices.sets`' `unlist`). Absent when none. */
  unlisted?: number;
  /** Beside it: the variants whose kept edits are still listed. */
  listed?: number;
  /** #3421 (owner decision Q39 A) — under `keep`, the hand edits the plan would also have changed (the dry run's
   *  `conflict`): the members that hold them, and each change the update left out, as `part field`. The verdict names
   *  them, and the set's ledger entry carries them, so Update file lists it under Kept edits. Absent when none. */
  held?: { members: string[]; changes: string[] };
  /** #6418 — where some of those variants hold a layer added, renamed or deleted, which no choice writes: what they keep out, apart from the rest. */
  heldByLayers?: { left: { members: string[]; changes: string[] }; rest?: { members: string[]; changes: string[] } };
  /** Verify (a): every identity change the dry run did not list. */
  identity: string[];
  /** Verify (b): every field the updated members still differ from their plans in. */
  content: string[];
  /** The build pass's own misses, apart from its notes on members it was told to leave alone. */
  misses: string[];
  /** #4068 — the literal faces that did not load where the plan declares a fallback, and the fallback landed: the
   *  designed outcome, so listed apart from the misses, one entry per part and face, and never a part to check. A face
   *  whose fallback did not land either stays a miss. Absent when none. */
  fallbacks?: FontFallback[];
  /** For a set the apply entered with nothing to write: the dry run's own set line, and whether the dry run called the
   *  set up to date. The verdict says what the dry run said (#2495, owner Q205 A). */
  asPreviewed?: { line: string; upToDate: boolean };
  /** Set when the run stopped in this set. */
  stopped?: string;
  /** #6873: what a stopped set left in the file, and where it is. Apart from `stopped`, whose end an issue report cuts. */
  leftInFile?: string;
  /** Members the dry run read as built by an earlier plugin and otherwise unchanged (`revisionUnknown`): given the
   *  current stamp and nothing else (#2379). */
  restamped?: string[];
  /** #2188 Q173 — members the build's pass moved to their place in the grid, measured off the host. Absent when none. */
  moved?: number;
  /** #2542 (owner decision Q245.2 A) — the whole set moved on its page, to where a fresh build would place it. */
  setMoved?: true;
  /** #2803 (owner decision Q379 A) — the canvas furniture the dry run listed for this set, drawn once the apply is
   *  done (`settle`, through `opts.furnish`). A set whose only work this is touches no member. */
  furniture?: FurnitureDue;
  /** #4954 — the part of `furniture` the draw did not draw (`drawnOfDue`): `settle` leaves in `furniture` only what this
   *  set's own draw drew. Absent when everything due was drawn. */
  undrawn?: FurnitureDue;
  /** #2649 — the placed instances whose rows were carried into the set's new slot. A miss is also in `content`. */
  carried?: FillOutcome;
  /** #3225 — the placed instances whose slot text was carried into the set's new TEXT property. A miss is also in `content`. */
  carriedText?: SlotTextOutcome;
  /** #5094 — the placed instances whose nested text was carried onto the set's own TEXT property. A miss is also in
   *  `content`; what could not carry over is in its `lost`, listed after the update as the dry run listed it before. */
  carriedNest?: NestTextOutcome;
  /** #5577 — the switches whose default moved and that placed instances kept, with how many. Absent when none. */
  keptDefaults?: KeptDefault[];
  /** #4421: each placed copy the update could not keep as it was, by name. In `content` too, whose line shows three; the
   *  console and the run log get them all (`updateLog`), as no later run can name them. */
  notKept?: string[];
  /** #2831 — what this update broke for library consumers, as its dry run listed it (`breakingOf`). Absent for a set
   *  that is not published, or where nothing broke. */
  breaking?: Breaking[];
  /** #3796 review B1 — the slot carries this set could not keep on itself (too large, or refused by the host), so this
   *  run carried them in memory only. Absent when none. */
  unkept?: CarryUnkept[];
};

export type ApplyResult = {
  /** `null` when the confirm was refused before anything was read for writing. */
  outcomes: SetOutcome[];
  refusedAll?: string;
  /** #6615: refused because the confirm's check is out of date: declined, not failed. */
  declined?: true;
  /** #5389: how many members' earlier records were stored upgraded before the first set was written (`writeUpgrade`). */
  upgraded?: number;
  /** #4097: how many usage and spec panels that read unedited were recorded again in the current print form before the
   *  first set was written. Bookkeeping, not a change to the file: it is never counted among what the run wrote, and a
   *  receipt line names only what changed. */
  rerecorded?: number;
  /** #3697 L1: the run threw after it began writing, with this message. `outcomes` and the rest hold what was done
   *  before the throw, so the caller records the sets that finished. */
  failed?: string;
  version?: string;
  missing: string[];
  refused: { def: string; reason: string }[];
  /** #4469 — each set the apply read, by set name, with its node id, for the component manifest (`component-manifest.ts`).
   *  Absent when the apply read no set. */
  ids?: Record<string, string>;
  /** #6414 — the sets the run wasn't asked about that it moved on their page to make room for a lead's panel. Absent when none. */
  rode?: string[];
  /** #2568 — the component pages the apply put in alphabetical order, by full page name. Absent when none. */
  reordered?: string[];
  /** #6692 — the pages whose canvas the apply set to #F7F7F7, and any Figma refused, by full page name. Absent when none. */
  canvas?: string[];
  canvasRefused?: string[];
  /** #2989 — the sets moved to the page the taxonomy names now, and the pages that left empty (never deleted). Absent
   *  when none. */
  relocated?: PageMove[];
  /** #3171 — the style-guide tables moved to the page they are drawn on now. Absent when none. */
  relocatedTables?: TableMove[];
  /** #5144 — the style-guide tables `relocateTables` could not place (`placeAt`, #5136), by name: each stays where it was.
   *  Named in the verdict with the style-guide run's own wording (`unplacedMiss`). Absent when none. */
  unplacedTables?: string[];
  emptied?: string[];
  /** #3172 — the block headers placed, or moved from a former page. Absent when none. */
  headers?: BlockHeaderDue[];
  /** #2858 — the Cover page's "About this library" frame, drawn after the sets. Absent when the run wrote nothing. */
  about?: AboutOutcome;
  /** #2858 — the library publish description, offered with a Copy button: no Plugin API call sets it. Absent when the
   *  run wrote nothing. */
  publish?: string;
  /** #2859 — the library cover, kept current before the About frame is drawn beside it. Absent when the run wrote nothing. */
  cover?: CoverOutcome;
  /** #4100 — what the opted-in icon delete did, after the sets were written. Absent when it was not asked for. */
  icons?: IconsRetired;
  /** #2858, owner decision Q498 B — the Cover page's furniture (the About frame, and the cover, #2859) was the run's only
   *  work, so no named version was saved for it. */
  aboutOnly?: true;
  /** #3170 Q3170.4 A — the person stopped the run ("Stop after <set>"): it finished the set it was on and wrote no set
   *  after it. `after` is the last set finished (null when the stop came before the first set), `done` of `total` the sets written, `left` the sets not touched. Absent when the run was not stopped. */
  halted?: { after: string | null; done: number; total: number; /** #6596: the sets the run was given: those past `total` had nothing to write. */ given: number; left: string[];
    /** #3326 PR 1 review S1: the def id of each set in `left`, in the same order. A set's name in the file is not its
     *  def id (a library names its sets its own way), and a cause's `subject` is always a def id. */
    leftDefs: string[];
    /** #6014: the stop came after pages, sets, tables, headers or records were put in place and before the first set, so
     *  something was written though no set was. */
    moved?: true };
};

/** #3170 part 2: one reading of how far an apply has got (`run-progress` in the plugin). `check`, the dry run before the
 *  first write; `work`, `item` (a def id) being written, `done` of `total` finished before it; `finish`, the sets are
 *  done (`done` of them) and the closing writes remain. */
export type ApplyProgress = { phase: 'check' | 'work' | 'finish' | 'draw'; item: string | null; done: number; total: number };

type LiveNode = { id?: unknown; key?: unknown; name?: unknown; type?: unknown; children?: readonly unknown[]; parent?: unknown };
type LiveSet = LiveNode & {
  componentPropertyDefinitions?: Record<string, { type?: string; defaultValue?: unknown }>;
  editComponentProperty?(key: string, edit: { name?: string; defaultValue?: string | boolean }): string;
  deleteComponentProperty?(key: string): void;
  getSharedPluginData?(ns: string, k: string): string;
  setSharedPluginData?(ns: string, k: string, v: string): void;
};

const idOf = (n: unknown): string => { try { return String((n as LiveNode).id ?? ''); } catch { return ''; } };
const keyOf = (n: unknown): string => { try { const k = (n as LiveNode).key; return typeof k === 'string' ? k : ''; } catch { return ''; } };
const kidsOf = (n: unknown): LiveNode[] => { try { return [...((n as LiveNode).children ?? [])] as LiveNode[]; } catch { return []; } };

/**
 * A MEMBER'S TWO NAMES (#2296): its coordinate, which the dry run speaks (`name=check`), and the node's own, which the
 * file holds. The same for a set member; for a single component the node is `<component>/<value>`. `coordOf` reads a
 * node's name back to the coordinate, and `hostOf` the other way, so the renames, the deprecations and the verify
 * below find the node a coordinate names on either kind of def.
 */
const namesFor = (t: UpdateTarget): { coordOf: (host: string) => string; hostOf: (coord: string) => string } => {
  if (!t.single) return { coordOf: (h) => h, hostOf: (c) => c };
  const component = t.plans[0]?.component ?? t.def;
  // A DEF WITH NO AXIS (#5436): its one component is named `<component>`, and its coordinate is empty.
  if (t.plans[0] && planComponentName(t.plans[0]) === '') return { coordOf: (h) => (h === component ? '' : h), hostOf: (c) => (c === '' ? component : c) };
  const prefix = `${component}/`;
  const first = t.plans[0] ? planComponentName(t.plans[0]) : 'name=';
  const axis = first.slice(0, first.indexOf('='));
  return {
    coordOf: (h) => (h.startsWith(prefix) ? `${axis}=${h.slice(prefix.length)}` : h),
    hostOf: (c) => standaloneComponentName(component, emitCoordValue(c)),
  };
};
/** The file's live "set" for a target: the set node, or for a single-component def (#2296) a stand-in whose
 *  children are its components, found anywhere in the file. */
const liveFor = async (host: ApplyHost, t: UpdateTarget, _name: string, ledger?: readonly ComponentRename[]): Promise<LiveSet | undefined> => {
  if (t.single) return (await readSingleView(host, t, undefined, undefined, ledger)).set as LiveSet;
  // #2759 — before its rename, the set is under an earlier def id (the dry run's `setRename`), and the current one may be on
  // an old set it takes over from (#5629): the dry run's own lookup knows both.
  return locateSets(host, t, ledger).found[0] as unknown as LiveSet | undefined;
};
/** #2865 (owner decision A): the summary the check planned, on each node whose description is still Prism3's: the set,
 *  or a single-component def's stamped components. The build's pass has already written it on a set it applied, which
 *  reads here as done. A node a designer changed since the check is left, and a write the host refuses is a miss. */
const describe = (live: LiveSet, t: UpdateTarget, p: SetPreview, o: SetOutcome): void => {
  if (!p.description) return;
  const { each } = p.description;
  const nodes = (t.single ? kidsOf(live).filter((k) => !!(k as { getSharedPluginData?(a: string, b: string): string }).getSharedPluginData?.(NS, STAMP_KEY)) : [live]) as unknown as Described[];
  let k = 0;
  for (const d of nodes) {
    // #5123 step 4: a component with a description of its own (an icon's brief and keywords) takes that one.
    const name = String((d as { name?: unknown }).name ?? '');
    const to = each && Object.prototype.hasOwnProperty.call(each, name) ? (each[name] as string) : p.description.to;
    if (String(d.description ?? '') === to) { k++; continue; }
    if (!descriptionIsOurs(d)) continue;
    try { writeDescription(d, to); k++; } catch (e) { o.misses.push(`description -> REFUSED (${failureDetail(e)})`); }
  }
  if (k) o.described = Math.min(k, p.description.nodes);
};
/** The page a target's components sit on, for the build's placement: the set's, or the first single component's. */
const pageFor = (t: UpdateTarget, live: LiveSet): CompPageTarget | undefined => pageOf(t.single ? kidsOf(live)[0] : live);

/** Every child's id the plan names, by path, walking plan and host together. A glyph's contents are Figma's
 *  import (replaced on purpose) and an instance's are its main's, so neither is walked. */
const childIds = (plan: AnatomyPlan['root'], node: unknown, path: string, out: Map<string, string>): void => {
  if (plan.type === 'GLYPH' || plan.type === 'INSTANCE_SWAP' || plan.type === 'NESTED_INSTANCE') return;
  const kids = kidsOf(node);
  for (const c of plan.children ?? []) {
    const k = kids.find((x) => layerPart(x) === c.name);
    if (!k) continue;
    const p = path === '.' ? c.name : `${path}/${c.name}`;
    out.set(p, idOf(k));
    childIds(c, k, p, out);
  }
};

/** The page a set sits on, as the executor's placement target. */
const pageOf = (n: unknown): CompPageTarget | undefined => {
  let p: unknown = n;
  for (let i = 0; i < 64 && p; i++) {
    const q = p as { type?: unknown; parent?: unknown };
    if (q.type === 'PAGE') return p as CompPageTarget;
    try { p = q.parent; } catch { return undefined; }
  }
  return undefined;
};

/** Nested sets first (Q8, #3343): read and applied in the one order, so it lives with the dry run. */
export { nestedFirst };

/**
 * PREFLIGHT, one set, writing nothing: the dry run's blockers, read again here. `null` when the set can be updated;
 * otherwise the reason it cannot. Every refusal is one the dry run lists (#2592, #2601): a collapse, an axis change
 * over members not built by Prism3 and a rename onto another member's name (`setRefusal`), and every variable, style,
 * nested or swapped component and font the plans need that the file lacks or will not load (`fileBlockers`).
 */
const preflight = (p: SetPreview): string | null => (p.blockers.length ? p.blockers.join('; ') : null);

/** #6419: HOW MANY EDITS a variant holds: each layer changed, and each layer added or removed, whatever it holds. A renamed
 *  layer reads as one removed and one added, so the two are paired and count once. The layer that holds an added or
 *  removed one reads as changed for that alone, so it isn't counted beside it. */
export const editsIn = (l: SetPreview['handEdits']): number => {
  const top = (k: 'added' | 'removed'): string[] => {
    const at = l.filter((e) => e.layer === k).map((e) => e.path);
    return at.filter((p) => !at.some((q) => p.startsWith(`${q}/`)));
  };
  const added = top('added'), removed = top('removed');
  const changed = new Set(l.filter((e) => !e.layer).map((e) => e.path));
  const held = [...added, ...removed].map((p) => [...changed].filter((c) => c === '.' || p.startsWith(`${c}/`)).sort((a, b) => b.length - a.length)[0]);
  for (const c of held) changed.delete(c);
  return changed.size + Math.max(added.length, removed.length);
};

/** Why a variant somebody made themselves is left. */
const NOT_OURS = 'not built by Prism3';
/** Which members this update configures, which it leaves, and why, from the dry run alone. */
const plan = (p: SetPreview, choice: HandEditChoice, noRecord: Unrecorded, unlist: ReadonlySet<string> = new Set()): { members: Map<string, { keep: Set<string>; accept?: boolean; edited?: Set<string>; library?: true }>; skipped: SetOutcome['skipped']; around: string[]; behind: string[]; kept: { member: string; path: string }[]; unrecorded: string[]; whole: string[]; restamp: string[]; edits: number; earlierRecord: string[] } => {
  const byMember = new Map<string, SetPreview['handEdits']>();
  for (const h of p.handEdits) byMember.set(h.member, [...(byMember.get(h.member) ?? []), h]);
  const members = new Map<string, { keep: Set<string>; accept?: boolean; edited?: Set<string>; library?: true }>();
  const skipped: SetOutcome['skipped'] = [];
  /** #2956: the skips below the update could not apply around hand edits for. */
  const around: string[] = [];
  const kept: { member: string; path: string }[] = [];
  const unrecorded: string[] = [];
  const restamp: string[] = [];
  const earlierRecord: string[] = [], whole: string[] = [];
  const moved = new Map(p.moves.map((m) => [m.from, m.to] as const));
  const rootReplaced = new Set(p.replacements.filter((r) => r.path === '.').map((r) => r.member));
  for (const s of p.states) {
    const at = moved.get(s.member) ?? s.member;
    const edits = byMember.get(s.member) ?? [];
    if (s.state === 'unstamped') { skipped.push({ member: s.member, reason: NOT_OURS }); continue; }
    // NO CHANGES (#2379): a member the dry run reads as built by an earlier plugin matches its plan and its record.
    // The build's pass is never run over it: on the Ref Legacy master that pass, over 16 such sets, is what broke them. It
    // takes the current stamp, and nothing else is written.
    if (s.state === 'revisionUnknown') { restamp.push(at); continue; }
    if (s.state === 'noBaseline') {
      // NEVER READ AS "NO HAND EDITS": with no record there is no check, and the verdict says so by name.
      if (noRecord === 'skip' || noRecord === 'wait') { skipped.push({ member: s.member, reason: 'no record of how Prism3 built it' }); continue; }
      if (noRecord === 'accept') {
        if (rootReplaced.has(s.member)) { skipped.push({ member: s.member, reason: 'the variant itself would need replacing' }); continue; }
        // #7098, DRAFT: as a hand-edited one is left where its layers would change.
        if (s.restructured) { skipped.push({ member: s.member, reason: 'no record of how Prism3 built it, and the update changes its structure' }); around.push(s.member); continue; }
        // Every layer of it is kept. Which those are is read off the file (`applySet`), as the check lists no edit on it.
        members.set(at, { keep: new Set(['.']), edited: new Set(['.']), accept: true });
        whole.push(at);
        continue;
      }
      unrecorded.push(at);
      if (s.earlierRecord) earlierRecord.push(at);
      members.set(at, { keep: new Set<string>() });
      continue;
    }
    if (edits.some((e) => e.structural)) {
      // DRAFT wording for the owner (#2413, the issue's option A): a skipped member that also draws wrong says so, in
      // the verify lines' `faultLine` form, so the reader knows it still draws other than its plan.
      // DRAFT wording for the owner (#2674): one whose reactions dangle says they are left so, in the dry run's words for
      // such a destination (`reactions.ts`).
      const d = s.damaged ?? [];
      skipped.push({ member: s.member, reason: 'a layer was added or removed by hand'
        + (d.length ? `, and it draws other than Prism3 expects (${d.slice(0, 3).join('; ')}${d.length > 3 ? '; …' : ''})` : '')
        + (s.dangling ? `, and its ${REACTIONS} point at a variant no longer in the set` : '') });
      around.push(s.member);
      continue;
    }
    if (rootReplaced.has(s.member)) { skipped.push({ member: s.member, reason: 'the variant itself would need replacing' }); continue; }
    // AN EDIT THE UPDATE WOULD LOSE (#2673): its layer is removed or replaced, so keeping it by path keeps nothing. Under
    // Keep and Accept the member is skipped whole, as a layer added by hand is, and named. Overwrite writes the plan, so
    // it rebuilds the layer as asked. DRAFT wording for the owner.
    const lost = choice === 'overwrite' ? [] : edits.filter((e) => e.lost).map((e) => e.path.replace(/#\d+$/, ''));
    if (lost.length) { skipped.push({ member: s.member, reason: `the update rebuilds ${lost.length === 1 ? 'a layer' : 'layers'} edited by hand (${lost.slice(0, 3).join(', ')}${lost.length > 3 ? ', …' : ''})` }); around.push(s.member); continue; }
    // A STRUCTURAL UPDATE ON A MEMBER EDITED BY HAND (#2956 point 2, owner decision 2026-10-23): skipped whole and
    // named, wherever on the member the edits are. Overwrite writes the plan. DRAFT wording for the owner, after the
    // #2956 wireframe's "hand-edited, and the update changes their structure".
    if (s.restructured && choice !== 'overwrite') { skipped.push({ member: s.member, reason: 'hand-edited, and the update changes its structure' }); around.push(s.member); continue; }
    // `overwrite` writes over every edited node; `keep` and `accept` leave them, and differ only in the record.
    const edited = new Set(edits.map((e) => e.path.replace(/#\d+$/, '')));
    const keep = choice === 'overwrite' ? new Set<string>() : edited;
    for (const e of edits) kept.push({ member: at, path: e.path });
    // `edited` whatever the choice (#2595): a node a designer edited is never moved into a new frame.
    members.set(at, { keep, edited, ...(choice === 'accept' || (choice === 'keep' && edited.size && unlist.has(s.member)) ? { accept: true } : {}) });
  }
  // Every member the dry run read as not built by Prism3 is named, the ones off the plan too (a designer's own icon
  // under the def's prefix, #2296): the update never writes them, and the verdict says so rather than leaving them out.
  for (const u of p.unstamped) if (!skipped.some((x) => x.member === u)) skipped.push({ member: u, reason: NOT_OURS });
  // #3907: a skipped member the dry run read as behind its plan is left out of date by this run.
  const left = new Set(skipped.map((x) => x.member));
  const behind = p.states.filter((s) => s.behind && left.has(s.member)).map((s) => s.member);
  // #6419: the edits still in the file once this is written: every variant's but the ones Overwrite writes over.
  const edits = [...byMember].reduce((n, [m, l]) => n + (left.has(m) || (choice !== 'overwrite' && members.has(moved.get(m) ?? m)) ? editsIn(l) : 0), 0);
  return { members, skipped, around, behind, kept, unrecorded, whole, restamp, earlierRecord, edits };
};

/** #5890: what this update calls each component of a set it renames or merges, by the name an instance's main reads. */
const renamesOf = (t: UpdateTarget, p: SetPreview): [string, string][] => {
  const moved = new Map(p.moves.map((m) => [m.from, m.to] as const)), merged = new Map((p.merges ?? []).map((m) => [m.member, m.into] as const));
  const { hostOf } = namesFor(t);
  return p.states.map((s) => s.member).concat([...merged.keys()]).flatMap((m) => {
    const into = merged.get(m) ?? m, to = moved.get(into) ?? into, was = p.setRename?.from ?? p.set;
    const a = t.single ? hostOf(m).replace(p.set, was) : `${was}/${m}`, b = t.single ? hostOf(to) : `${p.set}/${to}`;
    return a === b ? [] : [[a, b] as [string, string]];
  });
};

/** THE LEDGER AFTER AN APPLY (#2909 Q2909.8 A; #3421, owner decision Q39 A): each set the apply acted on, recorded as
 *  built from today's def (`entryOf`, `null` when it cannot be worked out). A refused set records nothing. Nor does a
 *  set the apply stopped inside (#3424): its finished members are current and the rest out of date, so its old entry
 *  stands and the due read keeps it due until the update runs again and finishes it. A set whose kept hand edits held
 *  changes back is recorded with them (`held`), so the due read lists it under Kept edits and never as current.
 *  #3436: a later Keep run over a kept set does not see those edits as conflicts any more: the first run stamped the
 *  members with today's plan, so the dry run reads nothing moved under them (`dryRunSet`), and `heldOf` finds nothing.
 *  The edits still keep the plan's values out. So under `keep`, while the run still keeps hand edits on the set, the
 *  `held` its entry carried before the run (`was`) stands, joined with any this run found: members the larger count,
 *  changes each once. Overwrite or Accept as baseline records no `held`, and nor does a run that found no hand edits
 *  left to keep. #5484: a variant whose edits stop being listed isn't held back either. The entry has a count and no names, so what it carried is
 *  at most the variants still listed, and gone with the last of them. A run that keeps edits on other members than the held ones still lists the set: it can over-report a
 *  kept set; it never reads one current while its edits keep the plan out. */
export const ledgerAfter = (outcomes: readonly SetOutcome[], entryOf: (def: string) => LedgerEntry | null, was: Ledger = {}): Record<string, LedgerEntry> =>
  // #2956: a set left because its updates are off was not written, so its entry stands.
  // #5890: so does one with a variant or a property left because somebody changed it meanwhile.
  // #3907: so does a set whose run skipped a member still behind its plan: recorded as current, Update file's due read
  // would stop offering it while that member is out of date. #6418: not where a person's edits are all that left it. No run can
  // write it until they answer, so the set is recorded with what it holds back, and is listed for that, not as due each time.
  Object.fromEntries(outcomes.filter((o) => !o.refused && !o.stopped && !o.off && !(o.behind ?? []).some((m) => !o.aroundEdits?.includes(m)) && !o.sizesLeft && !isDue(o.meanwhile)).flatMap((o) => {
    const e = entryOf(o.def);
    if (!e) return [];
    const { held: _now, ...rest } = e;
    const now: Held | null = o.held ? { members: o.held.members.length, changes: o.held.changes } : null;
    const had = o.handEdits === 'keep' && o.kept.length ? was[o.def]?.held ?? null : null;
    const before = had && o.listed !== undefined ? (o.listed ? { ...had, members: Math.min(had.members, o.listed) } : null) : had;
    const held: Held | null = now && before ? { members: Math.max(now.members, before.members), changes: [...new Set([...before.changes, ...now.changes])] } : now ?? before;
    return [[o.def, held ? { ...rest, held } : rest] as const];
  }));

/** #3421 (Q39 A): the changes kept hand edits hold back. Under `keep` only: `overwrite` writes them, and `accept` makes
 *  the edits the record, so the set stops being listed. A conflicting edit is one on a node the plan also changes
 *  (`dryRunSet`); each is named by the dry run's own change on that node, `part field`, or by its path where the dry
 *  run lists none. Only members this update configures count: a skipped member is reported as skipped. */
export const heldOf = (p: SetPreview, members: ReadonlyMap<string, { accept?: boolean }>, choice: HandEditChoice, plans: ReadonlyMap<string, AnatomyPlan> = new Map(), renames: ReadonlyMap<string, string> = new Map(), /** #7263: the members whose new fill this run writes although they are kept. */ filled: ReadonlySet<string> = new Set()): { members: string[]; changes: string[] } | null => {
  if (choice !== 'keep') return null;
  const moved = new Map(p.moves.map((m) => [m.from, m.to] as const));
  const names = new Set<string>();
  const changes = new Set<string>();
  for (const h of p.handEdits) {
    const at = moved.get(h.member) ?? h.member;
    if (!h.conflict || h.structural || !members.has(at) || members.get(at)!.accept) continue;
    names.add(at);
    const path = renamedPath(h.path.replace(/#\d+$/, ''), renames);
    const onPart = p.changes.filter((c) => c.part === path);
    // The dry run's changes on that node, those it sampled on a held member first (a change other members make alone,
    // where nothing was edited, is not held back); every change on the node where none sampled one.
    // A paint change the dry run did not sample this member for is its own when it binds what this member's plan binds.
    const node = nodeAt(plans.get(at)?.root, path);
    const own = node?.paints ? JSON.stringify(node.paints) : null;
    const mine = onPart.filter((c) => c.sample.includes(h.member) || (c.field === 'paints' && own !== null && c.to === own));
    // A side that fills its container has no sizing mode in Figma's panel, so where the node's changes fill a side, its
    // sizing mode is said as that fill, once, and the count is the panel's. Never dropped: the fill may be sampled elsewhere.
    const root = plans.get(at)?.root;
    const shown = (c: (typeof onPart)[number]) => (SIZING_MODES.includes(c.field) ? onPart.find((f) => FILLS.some((k) => k === f.field && node?.[k] !== undefined) && sideWord(f, root) === sideWord(c, root)) : undefined) ?? c;
    for (const c of mine.length ? mine : onPart) for (const w of changeWords(shown(c), root)) if (!(path === '.' && filled.has(at) && w.startsWith('fill → '))) changes.add(w);
    if (!onPart.length) changes.add(path === '.' ? 'the variant' : path);
  }
  return names.size ? { members: [...names], changes: [...changes] } : null;
};
/** #6418: the same of the variants left whole for the edits on them, whatever was chosen: every change the dry run found on them. `null` where they are
 *  behind in their version alone, as no value is held back. */
const leftBehind = (p: SetPreview, members: readonly string[], plans: ReadonlyMap<string, AnatomyPlan>): { members: string[]; changes: string[] } | null => {
  const mine = p.changes.filter((c) => c.field !== 'stamp' && changesOn(c, members));
  return mine.length ? { members: [...members], changes: [...new Set(mine.flatMap((c) => changeWords(c, plans.get(members[0]!)?.root)))] } : null;
};
/** The plan node a member-relative path names (`.` the member, then child names joined by `/`). */
const nodeAt = (n: AnatomyPlan['root'] | undefined, path: string): AnatomyPlan['root'] | undefined => {
  if (!n || path === '.') return n;
  let at: AnatomyPlan['root'] | undefined = n;
  for (const seg of path.split('/')) at = at?.children?.find((c) => c.name === seg);
  return at;
};
/** #5685: a host value in the words Figma's panel uses. DRAFT wording for the owner. */
const HOST_WORD: Record<string, string> = {
  AUTO: 'hug contents', FIXED: 'fixed', MIN: 'start', CENTER: 'center', MAX: 'end', SPACE_BETWEEN: 'space between', BASELINE: 'baseline',
  HORIZONTAL: 'horizontal', VERTICAL: 'vertical', WRAP: 'on', NO_WRAP: 'off', HEIGHT: 'auto height', WIDTH_AND_HEIGHT: 'auto width', NONE: 'none', true: 'on', false: 'off',
};
/** The dry run's value as said: its quotes and its own leading key (`minWidth 120`) dropped, a host word in ours. */
const said = (to: string): string => { const v = to.replace(/^"([\s\S]*)"$/, '$1').replace(/^[a-z]+[A-Z]\w* (\W )?|^(width|height|opacity) /, ''); return HOST_WORD[v] ?? v; };
/** A linked property reads `<field> <arrow> <property>`: the property. The arrow is not typed here, since the panel's font lacks it. */
const linked = (to: string): string => to.replace(/^\w+ \S /, '');
const instanceOf = (to: string): string => to.replace(/^an instance of /, '').replace(/ \(the component of that name.*$/, '');
const parsed = (to: string): unknown => { try { return JSON.parse(to); } catch { return to; } };
const list = (v: unknown): string => (Array.isArray(v) ? v : v && typeof v === 'object' ? Object.values(v) : [v]).join(', ');
/** Which side of a node an axis is, by its own direction: a row's main axis is its width. `size` where no plan says. */
const sideOf = (n: AnatomyPlan['root'] | undefined, main: boolean): string => (n?.layoutMode ? ((n.layoutMode === 'HORIZONTAL') === main ? 'width' : 'height') : 'size');
const alignOf = (n: AnatomyPlan['root'] | undefined, main: boolean): string => ({ width: 'horizontal alignment', height: 'vertical alignment' })[sideOf(n, main)] ?? 'alignment';
type PlainWord = [string | ((n: AnatomyPlan['root'] | undefined, parent: AnatomyPlan['root'] | undefined) => string), ((to: string) => string)?];
const ABSOLUTE: PlainWord = ['position', () => 'absolute'];
/** #5685: THE PLAIN WORD FOR EVERY OTHER FIELD A CHANGE CAN NAME (the readback's `FIELDS`, and the dry run's own), each
 *  with its value in words. `kept report/plain fields` holds the list to every field the plans carry. DRAFT wording,
 *  except "the variant" (approved by the owner, 2027-01-01). */
const PLAIN_FIELD_WORD: Record<string, PlainWord> = {
  type: ['layer type', (to) => said(to).toLowerCase().replace(/_/g, ' ')], children: ['layer'], stamp: ['Prism3 version', () => 'current'],
  layoutMode: ['direction'], layoutWrap: ['wrap'], gridColumns: ['columns'],
  primaryAxisSizingMode: [(n) => sideOf(n, true)], counterAxisSizingMode: [(n) => sideOf(n, false)],
  primaryAxisAlignItems: [(n) => alignOf(n, true)], counterAxisAlignItems: [(n) => alignOf(n, false)],
  layoutGrow: [(_, p) => sideOf(p, true), () => 'fill container'], layoutAlign: [(_, p) => sideOf(p, false), () => 'fill container'],
  instanceSizing: ['size', () => 'fixed'], layoutPositioning: ['position', () => 'in auto layout'],
  pin: ['position', (to) => to.replace(/^ABSOLUTE, constraints (MIN|MAX), (.*) from that edge$/, (_, e, px) => `absolute, ${px} from the ${HOST_WORD[e]}`)],
  absoluteInset: ABSOLUTE, absoluteCenter: ABSOLUTE, absoluteScale: ABSOLUTE, cornerInset: ABSOLUTE, cornerEdge: ABSOLUTE, footPin: ABSOLUTE, atNextStart: ABSOLUTE,
  minWidth: ['min width'], minHeight: ['min height'], maxWidth: ['max width'], placementWidth: ['width'], placementHeight: ['height'],
  minLines: ['min height', (to) => to.replace('minHeight = ', '')], paddingPx: ['padding', (to) => list(parsed(to))],
  aspectRatio: ['aspect ratio', (to) => String(Math.round(Number(said(to)) * 100) / 100)], aspectLock: ['aspect ratio'],
  glyphPx: ['icon size'], glyphInset: ['icon size', (to) => to.replace(/ of the parent's box.*$/, ' of its frame')], glyphSvg: ['icon drawing', () => "Prism3's"], glyph: ['icon drawing'],
  firstLine: ['icon alignment', () => 'centered on the first line'],
  clipsContent: ['clip content'], overflowDirection: ['scrolling'], strokeInLayout: ['border', () => 'inside, included in layout'],
  zeroOpacity: ['opacity'], visible: ['visibility', (to) => (to.endsWith('true') ? 'shown' : 'hidden')],
  characters: ['text', (to) => to], textStyle: ['text style'], effectStyle: ['effect style'], textAutoResize: ['text resizing'], textAlignHorizontal: ['text alignment', (to) => said(to.replace(/^textAlignHorizontal /, ''))],
  literalFont: ['font', (to) => { const f = parsed(to) as { family?: string; style?: string; size?: number; sizeStyle?: string }; return `${f.family} ${f.style}${f.sizeStyle ? ` at the size of ${f.sizeStyle}` : ` ${f.size}`}`; }],
  literalTint: ['color'], gradientFill: ['gradient fill', (to) => list(((parsed(to) as { stops?: { variable?: string }[] }).stops ?? []).map((x) => x.variable))],
  propertyRef: ['linked property', linked], visibleProp: ['visibility property', linked], slotProp: ['slot property', linked],
  swapTarget: ['component', instanceOf], nestTarget: ['component', instanceOf], nestVariant: ['variant'],
  nestExpose: ['exposed properties', (to) => to.replace(/^.*\[(.*)\]\)$/, '$1')], nestOverrides: ['nested properties'],
  nestTextInk: ['text color', (to) => said(to.replace(/^the text inside bound to /, ''))],
  nestFill: ['width of the text inside', () => 'fill container'],
  nestTexts: ['nested text', (to) => list(parsed(to.replace(/^[^{]*/, '')))],
  slotPreferred: ['preferred components', (to) => list(parsed(to))], slotPreferredWhenBuilt: ['preferred components', (to) => list(parsed(to.replace(/^[^[]*(\[.*\]).*$/, '$1')))],
  slotSettings: ['slot limits', (to) => { const v = parsed(to) as { minChildren?: number; maxChildren?: number; allowPreferredValuesOnly?: boolean; displayEmptyByDefault?: boolean };
    return [v.minChildren !== undefined ? `at least ${v.minChildren}` : '', v.maxChildren !== undefined ? `at most ${v.maxChildren}` : '', v.allowPreferredValuesOnly ? 'preferred components only' : '', v.displayEmptyByDefault ? 'shown when empty' : ''].filter(Boolean).join(', '); }],
  fills: ['fill'], strokes: ['border'], fill: ['fill'], [REACTIONS]: [REACTIONS],
  [MOVES]: [MOVES, (to) => (to === '.' ? 'the variant' : to)],
};

const SIZING_MODES: readonly string[] = ['primaryAxisSizingMode', 'counterAxisSizingMode'];
const FILLS = ['layoutGrow', 'layoutAlign'] as const;
/** The side a sizing change is on, as `changeWords` says it. */
const sideWord = (c: SetPreview['changes'][number], root?: AnatomyPlan['root']): string => changeWords(c, root)[0].split(' → ')[0];
/** #3421 (DRAFT wording, except "the variant", approved by the owner, 2027-01-01; Q3421.2): one dry-run change, in the designer's words: `border → <variable>` on the member,
 *  `<part>: fill → <variable>` on a part. A paint change names each paint the plan binds; any other change its field in
 *  its plain word (#5685), and a field with no word yet the layer alone, never its key (owner Q826 A). */
const PAINT_WORD: Record<string, string> = { fills: 'fill', strokes: 'border' };
const changeWords = (c: SetPreview['changes'][number], root?: AnatomyPlan['root']): string[] => {
  const at = c.part === '.' ? '' : `${c.part}: `;
  const layer = c.part === '.' ? 'the variant' : c.part;
  if (c.field === 'paints' || c.field === 'literalPaints') {
    const to = parsed(c.to);
    const words = to && typeof to === 'object' ? Object.entries(to).map(([k, v]) => (PAINT_WORD[k] ? `${at}${PAINT_WORD[k]} → ${list(v)}` : layer)) : [];
    return words.length ? [...new Set(words)] : [layer];
  }
  // A field binding (`bound`) reads `width→<var>, height→<var>, …`: each field in its plain word, each word once.
  if (c.field === 'bound') {
    const words = new Map<string, string>();
    for (const pair of c.to.split(', ')) {
      const [f, v] = pair.split('→');
      if (f && v !== undefined) { const w = KEPT_FIELD_WORD[f]; if (!words.has(w ?? '')) words.set(w ?? '', v); }
    }
    return words.size ? [...words].map(([w, v]) => (w ? `${at}${w} → ${v}` : layer)) : [layer];
  }
  const plain = PLAIN_FIELD_WORD[c.field];
  if (!plain) return [layer];
  const word = typeof plain[0] === 'string' ? plain[0] : plain[0](nodeAt(root, c.part), nodeAt(root, c.part.includes('/') ? c.part.slice(0, c.part.lastIndexOf('/')) : '.'));
  return [`${at}${word} → ${(plain[1] ?? said)(c.to)}`];
};

/** The members `plan` left for the current stamp alone (#2379). Each is checked against its record first, and again
 *  after: a member that differs from it is not stamped, and anything written to one while it was stamped is a
 *  content failure, by name. */
const restampMembers = async (live: LiveSet, names: readonly string[], plans: ReadonlyMap<string, AnatomyPlan>, out: SetOutcome, hostOf: (coord: string) => string = (c) => c): Promise<void> => {
  out.restamped = [];
  const byName = new Map(kidsOf(live).map((c) => [String(c.name ?? ''), c as LiveNode & { setSharedPluginData?(ns: string, k: string, v: string): void }] as const));
  for (const name of names) {
    // A single component's node is named `<component>/<value>`, its coordinate `<axis>=<value>` (#2296).
    const m = byName.get(hostOf(name));
    const pl = plans.get(name);
    if (!m || !pl) { out.skipped.push({ member: name, reason: 'not in the set to stamp' }); continue; }
    // Read upgraded (#5389), as the check read it: a path proven as recorded is not a difference. Stored with the stamp.
    const stored = readBaseline(m);
    const snap = await snapshotMember(m);
    const up = stored ? upgradeRecord(stored, snap) : null;
    const rec = up?.record ?? null;
    const now = baselineOf(snap);
    const d = rec ? baselineDiff(rec, now) : null;
    if (!d || d.changed.length + d.added.length + d.removed.length) {
      out.content.push(`${name}: differs from its record (${d ? [...d.changed, ...d.added, ...d.removed].slice(0, 3).join(', ') : 'no record'}), so it was not stamped`);
      continue;
    }
    if (up?.upgraded.length) m.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(rec));
    m.setSharedPluginData?.(NS, STAMP_KEY, memberStamp(pl));
    const after = baselineDiff(rec!, baselineOf(await snapshotMember(m)));
    if (after.changed.length + after.added.length + after.removed.length) out.content.push(`${name}: changed while it was stamped (${[...after.changed, ...after.added, ...after.removed].slice(0, 3).join(', ')})`);
    out.restamped.push(name);
  }
};

/** One set: renames, property changes, deprecations, then the build's own pass in update mode, then verify. */
/** Does a build miss name `member` as a WHOLE member name (#2477 review)? A substring test is not enough: members are
 *  named `name=<glyph>`, and the shipped icon set has prefix pairs (`name=status-info` / `name=status-info-solid`,
 *  `name=arrow-up` / `name=arrow-up-left`), so a skipped `name=status-info` would swallow every miss about
 *  `name=status-info-solid`. A name counts where it
 *  starts the miss or follows a space, and ends it or meets a space, `.` or `/` — the ways a miss names a member
 *  (`<member>.asBuilt -> …`, `<member>/<part>.slot -> …`, `footprint -> <member> measures … but <member> measures …`).
 *  Where a longer name in `known` matches at the same place (a variant value with a dot, `size=1` / `size=1.5`), that
 *  longer name is the one named. */
export const namesMember = (miss: string, member: string, known: readonly string[]): boolean => {
  const bounded = (at: number, name: string): boolean =>
    (at === 0 || miss[at - 1] === ' ') && (at + name.length === miss.length || /[\s./]/.test(miss[at + name.length]));
  for (let at = miss.indexOf(member); at >= 0; at = miss.indexOf(member, at + 1)) {
    if (!bounded(at, member)) continue;
    if (known.some((k) => k.length > member.length && k.startsWith(member) && miss.startsWith(k, at) && bounded(at, k))) continue;
    return true;
  }
  return false;
};

/**
 * #2944: A MEMBER NAMED IN ANOTHER SEGMENT ORDER. Figma rewrites a member's segment order when an axis is renamed in its
 * UI, and the dry run matches by coordinate, so such a member reads as the one to update and no rename is listed (#2265,
 * `order/permuted`). The build's pass finds a member by its name, though: missed, it built a second member on the same
 * coordinate. So each member this update may configure takes the plan's segment order first, as a move: the rename block
 * below renames it in place, and every step after reads it under the plan's name. Its values do not change, and it is
 * not counted as a rename. A member the update does not configure keeps its name: every one `plan` skips (not built by
 * Prism3, a layer added or removed by hand, one that would need replacing, no as-built record under `noBaseline:
 * 'skip'`) and every one it only restamps. The set is read off `plan` itself, under the run's own choices, so the two
 * cannot drift apart (#3816 review: a member skipped for no record was renamed, then reported as left).
 */
export const withOrderMoves = (p: SetPreview, t: UpdateTarget, choice: HandEditChoice, noRecord: Unrecorded): SetPreview => {
  if (t.single) return p;
  const byKey = new Map(t.plans.map((x) => { const n = planComponentName(x); return [coordKey(n) ?? n, n] as const; }));
  const moving = new Set(p.moves.map((m) => m.from));
  // A member not moving is configured under its own name, so `plan`'s members map holds it as it is.
  const configured = plan(p, choice, noRecord).members;
  const extra = p.states.flatMap((s) => {
    if (moving.has(s.member) || !configured.has(s.member)) return [];
    const to = byKey.get(coordKey(s.member) ?? '');
    return to && to !== s.member ? [{ from: s.member, to }] : [];
  });
  return extra.length ? { ...p, moves: [...p.moves, ...extra] } : p;
};

/** THE SET'S MEMBERS IN PLAN ORDER (#2386). A variant property lists its values in the order the set's members first use
 *  them, and a fresh build combines its members in plan order. A member an update adds is appended after the members the
 *  set holds, so a value an axis gains read last in the property's list on an updated file and in its plan place on a
 *  fresh one. Each planned member is moved, with `insertChild`, which keeps its id, into the slots planned members hold,
 *  in plan order; a member off the plan (one kept and marked deprecated, or a designer's own) keeps its slot. A set
 *  already in order is not written. Measured in the shim, which lists values by member order; the host is not measured. */
const toPlanOrder = (set: LiveSet, plan: readonly string[], coordOf: (name: string) => string): void => {
  const at = new Map(plan.map((name, i) => [name, i] as const));
  const kids = kidsOf(set);
  const rank = (c: LiveNode): number | undefined => at.get(coordOf(String(c.name ?? '')));
  const planned = kids.filter((c) => rank(c) !== undefined).sort((a, b) => rank(a)! - rank(b)!);
  let k = 0;
  const want = kids.map((c) => (rank(c) === undefined ? c : planned[k++]));
  const move = (set as LiveSet & { insertChild?(i: number, c: unknown): void }).insertChild;
  if (!move) return;
  want.forEach((c, i) => { if (kidsOf(set)[i] !== c) move.call(set, i, c); });
};

/**
 * #5629 — THE OLD SETS A COMBINED SET TAKES OVER FROM, once its members are written: every instance of the one that stepped
 * aside moves onto the member that draws the same, and each old set is marked deprecated. The mark is what the next check
 * reads as done, so a set with an instance that would not move is left unmarked and tried again. An instance of a variant
 * someone edited by hand stays, unless hand edits are overwritten: the new member does not look like it. So does one with a
 * change on it that can't go with it (#6846).
 */
const takeOver = async (host: ApplyHost, t: UpdateTarget, live: LiveSet, out: SetOutcome, ledger: readonly ComponentRename[] | undefined, breathe?: () => Promise<void>): Promise<void> => {
  const c = combineOf(t.def, ledger)!;
  for (const x of oldSetsOf(host, t.def, live, ledger)) {
    const did: NonNullable<SetOutcome['combined']>[number] = { set: x.name, as: x.as, instances: 0, stay: 0 };
    const marked = x.name === x.as && markedOnce(String((x.set as { description?: unknown }).description ?? ''));
    let clean = true;
    if (x.as === c.aside) {
      const pairs: { from: OldMember; to: OldMember }[] = [];
      const left: PlacedNode[] = [];
      for (const m of await asideMembers(x.set as never, t.plans, [c.axis, c.own], breathe, await hostPorts(host))) {
        const from = kidsOf(x.set).find((k) => idOf(k) === m.id) as OldMember | undefined;
        const to = m.to === null ? undefined : kidsOf(live).find((k) => coordKey(String(k.name ?? '')) === m.to) as OldMember | undefined;
        if (from && to && (!m.edited || out.handEdits === 'overwrite')) { pairs.push({ from, to }); continue; }
        const stuck = await instancesInFile(from);
        left.push(...stuck);
        if (m.why === 'own') did.own = (did.own ?? 0) + stuck.length;
        else if (m.why === 'unbuilt') did.unbuilt = (did.unbuilt ?? 0) + stuck.length;
        else did.stay += stuck.length;
      }
      // Marked by an earlier run and still nothing on it can move: that run already said what stays.
      if (marked && !pairs.length) continue;
      const r = await moveInstances(pairs, breathe);
      did.instances = r.moved;
      out.content.push(...r.misses);
      // #6846: one whose changes couldn't all go with it is where it was, with every one of them, so the run goes on.
      const refused = r.stayed.filter((s) => s.refused).length, held = r.stayed.length - refused;
      if (marked && !r.moved && !refused && !r.misses.length) continue;
      if (held) did.held = held;
      if (refused) did.refused = refused;
      left.push(...r.stayed.map((s) => s.i));
      if (left.length) out.leftBehind = { set: x.as, instances: left.map(saidInstance) };
      clean = !refused && !r.misses.some((m) => m.includes('NOT MOVED'));
    } else if (marked) continue;
    if (marked) did.marked = true;
    const set = x.set as { description?: string };
    try { if (clean) set.description = deprecatedDescription(String(set.description ?? '')); } catch (e) { out.misses.push(`${x.as} description -> REFUSED (${failureDetail(e)})`); }
    (out.combined ??= []).push(did);
  }
};

/** The set's record of the members it keeps marked deprecated (`RETAINED_KEY`). */
const recordOf = (live: LiveSet): string[] => { try { return JSON.parse(live.getSharedPluginData?.(NS, RETAINED_KEY) || '[]') as string[]; } catch { return []; } };
const keepRecord = (live: LiveSet, keep: (name: string) => boolean): void => {
  const was = recordOf(live), now = was.filter(keep);
  if (now.length < was.length) live.setSharedPluginData?.(NS, RETAINED_KEY, now.length ? JSON.stringify(now) : '');
};
/** Marks each named member deprecated and records it on the set. Returns the ones the set holds. */
const retire = (live: LiveSet, names: readonly string[], coordOf: (name: string) => string): string[] => {
  const byName = new Map(names.length ? kidsOf(live).map((c) => [coordOf(String(c.name ?? '')), c as { description?: string }] as const) : []);
  const done = names.filter((d) => byName.has(d));
  for (const d of done) {
    const n = byName.get(d)!;
    // #5010: written so the host keeps it as written (no trailing space on an empty own text), any doubled prefix
    // collapsed to one, and left alone when it already reads so.
    const was = String(n.description ?? ''), want = deprecatedDescription(was);
    if (want !== was) n.description = want;
  }
  if (done.length) live.setSharedPluginData?.(NS, RETAINED_KEY, JSON.stringify([...new Set([...recordOf(live), ...done])]));
  return done;
};
/**
 * THE SIZES TURNED OFF (#5556, `size-removal.ts`), once every set is written: in each set the run finished, the ones ticked
 * and unused are removed, and the ones in use are marked and kept. `sets` in the run's order, so taken in reverse: a parent
 * goes before what it nests. Each size is read afresh, and nothing is awaited between its last answer and its removal.
 */
const removeSizes = async (sets: readonly { t: UpdateTarget; p: SetPreview; o: SetOutcome }[], host: ApplyHost, root: Root, liveOf: (t: UpdateTarget, p: SetPreview) => Promise<LiveSet | undefined>, asked: ReadonlySet<string>, breathe?: () => Promise<void>, stop?: () => boolean, ledger?: readonly ComponentRename[]): Promise<LiveSet[]> => {
  const tick = breathe && pacer(breathe), touched: LiveSet[] = [];
  for (const { t, p, o } of [...sets].reverse()) {
    const live = await liveOf(t, p);
    if (!live) continue;
    touched.push(live);
    const { coordOf } = namesFor(t);
    const nameOf = (c: unknown): string => coordOf(String((c as LiveNode).name ?? ''));
    const inSet = (): Map<string, LiveNode> => new Map(kidsOf(live).map((c) => [idOf(c), c] as const));
    const kids = inSet();
    const moved = new Map(p.moves.map((m) => [m.from, m.to] as const));
    const planned = new Set(t.plans.map((x) => planComponentName(x)));
    const kept: SizeOff[] = [], refused: SizeRefused[] = [];
    let removed = 0, left = 0;
    for (const [size, l] of bySize(p.sizesOff!.filter((s) => kids.has(s.id)).map((s) => ({ ...s })))) {
      const halted = (): boolean => !!stop?.() && (o.sizesStopped = true);
      if (!asked.has(t.def) || halted()) { if (l[0].kept) kept.push(...l); else left += l.length; await tick?.(); continue; }
      const was = l.map((s) => faceOf(kids.get(s.id)));
      try {
        // A reason the run opened with keeps the size already, so its records are not read again.
        if (!l.some((s) => s.why)) for (const s of l) { s.why = await recordKeepsNow(kids.get(s.id), s.member, t, ledger) ?? undefined; await tick?.(); }
        await readSize(l, kids, root, () => seenIn(root), undefined, true);
      } catch (e) { l[0].why ??= RETIRE_COPY.unread(failureDetail(e)); }
      // Nothing is awaited from here to the last `remove()`.
      const now = inSet(), here = l.filter((s) => now.has(s.id));
      if (!here.length) continue;
      l.forEach((s, i) => { if (now.has(s.id) ? faceOf(now.get(s.id)) !== was[i] || nameOf(now.get(s.id)) !== (moved.get(s.member) ?? s.member) : true) (now.has(s.id) ? s : here[0]).why ??= RETIRE_COPY.changed; });
      const late = t.single ? undefined : [...now].map(([id, c]) => [id, nameOf(c)] as const).find(([id, name]) => !p.sizesSeen?.has(id) && !planned.has(name) && (!name.includes('size=') || name.includes(`size=${size}`)));
      if (late) here[0].why ??= notOurs(late[1]);
      if (here.some((s) => s.why || s.uses)) { for (const s of here) s.kept = true; kept.push(...here); continue; }
      // The host deletes a set with no children, so a planned member must be there before any goes.
      if (halted() || !(t.single || [...now.values()].some((c) => planned.has(nameOf(c))))) { left += here.length; continue; }
      let gone = 0, why = '';
      for (const s of here) {
        try { (now.get(s.id) as unknown as IconLive).remove(); gone++; } catch (e) {
          why ||= failureDetail(e);
          // Refused at the first one, the size is still whole, and stays so. Past it, fewer left behind is better.
          if (!gone) break;
        }
      }
      removed += gone; left += here.length - gone;
      if (why) refused.push({ size, removed: gone, left: here.length - gone, why });
      await tick?.();
    }
    // Said before the set is marked and closed up, so a host that refuses either never hides what went.
    if (removed) {
      o.sizesRemoved = removed;
      if (isPublished(p.publish)) o.breaking = [...(o.breaking ?? []), { kind: 'size', members: removed }];
    }
    if (kept.length) o.sizesKept = kept;
    if (refused.length) o.sizesRefused = refused;
    if (left) o.sizesLeft = left; else delete o.sizesLeft;
    const at = inSet();
    retire(live, kept.flatMap((s) => (at.has(s.id) ? [nameOf(at.get(s.id))] : [])), coordOf);
    const names = new Set([...at.values()].map(nameOf));
    keepRecord(live, (d) => names.has(d));
    if (!t.single) closeUp(live as never, t.plans, new Set([...recordOf(live), ...(left ? p.sizesOff!.map((x) => x.member) : [])].map((d) => coordKey(d) ?? d)));
  }
  return touched;
};

/** #5891: `leaveMember` over a set's marked members, handing the thread back as it goes. #5890: with what a person changed on
 *  one the build had reached, or had left. */
const leaveMembers = async (marked: readonly unknown[], t: UpdateTarget, edits: RunEdits, tick?: () => Promise<void>): Promise<void> => {
  for (const m of marked) {
    const name = namesFor(t).coordOf(String((m as LiveNode).name ?? ''));
    const reached = !((m as Marked).getSharedPluginData?.(NS, UPDATING_KEY) ?? ' ').startsWith(' ');
    await leaveMember(m, reached || edits.found.has(name) ? (snap) => { const e = edits.since(name, m, snap); return any(e) ? e : null; } : undefined);
    await tick?.();
  }
};
type Marked = { getSharedPluginData?(ns: string, k: string): string };
/** #7098: where the variants a run is adding are noted: on the set, and for components with no set, on the page they go to. */
const addingAt = (t: UpdateTarget, live: LiveSet): unknown => (t.single ? pageFor(t, live) : live);
/** #7098: after the run, each variant it was adding that has no record yet gets one as it stands, not finished (`recordBegun`). Those that have one are
 *  off the note. NEVER THROWS: one still on it is read as not finished too (`wasAdding`). */
const settleAdded = async (host: ApplyHost, t: UpdateTarget, p: SetPreview, live: LiveSet, edits: RunEdits, ledger?: readonly ComponentRename[]): Promise<void> => {
  try {
    const on = addingAt(t, live), names = new Set(addingOn(on));
    if (!names.size) return;
    const open: string[] = [];
    for (const c of kidsOf(t.single ? (await liveFor(host, t, p.set, ledger)) ?? live : live)) {
      const name = String((c as { name?: unknown }).name ?? ''), d = c as Marked;
      if (!names.has(name) || readBaseline(c) || !d.getSharedPluginData?.(NS, STAMP_KEY)) continue;
      try { if (!d.getSharedPluginData?.(NS, UPDATING_KEY)) { const at = namesFor(t).coordOf(name); await recordBegun(c, (snap) => { const e = edits.since(at, c, snap); return any(e) ? e : null; }); } } catch { /* stays on the note */ }
      if (!readBaseline(c)) open.push(name);
    }
    noteAdding(on, open);
  } catch { /* as above */ }
};
/** #5890, DRAFT: why a variant was left. */
const CHANGED_MEANWHILE = 'it changed while Update file was running';
/** #7117, DRAFT: why a variant was left whose icon the update would draw again. */
const NOTED = 'a layer inside its icon holds an annotation or an export setting, and the update draws that icon again';
/** #5890, DRAFT: why a set isn't updated. */
const UNREADABLE_MEANWHILE = "it changed while Update file was running, and Figma can’t read its properties now, which two variants of one name cause. Run the check again";
/** #5890: what the run's check read of one set, and what this run has renamed since. */
type SinceCheck = { members: ReadonlyMap<string, AsRead>; /** #7117: what was on each layer the check named. */ marks: ReadonlyMap<string, string>; definitions: HostSetView['definitions']; renamed: ReadonlyMap<string, string> };

/** AN INSTANCE_SWAP DEFAULT is a node id, which the dry run cannot compare (it has no plan-side id). The plan names its
 *  target; where the set's default points elsewhere, it is moved to that target's id, so an instance placed fresh shows what
 *  the members now show. One the
 *  check named as someone's own keeps its default, as a text's or a switch's does (#5915 review). Where Prism3's has a `twin` of
 *  its name (#5930), that one is the one kept, and Prism3's is moved. */
const swapDefaults = (api: ComponentsApi, t: UpdateTarget, theirs: ReadonlySet<string>, live: LiveSet, twins: ReturnType<typeof twinsOf>): { swaps: { name: string; to: string; icon: string }[]; twice: string[] } => {
  const planned = planSetProperties(t.plans).filter((w) => w.type === 'INSTANCE_SWAP' && (twins.has(w.name) || !theirs.has(w.name)));
  if (!planned.length) return { swaps: [], twice: [] };
  // A name two components hold names neither, as in the build (`oneComp`): the default stays, and the result says so (review of #6960).
  const comps = new Map<string, string>();
  for (const c of api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly { name?: string; id?: string }[]) { const k = String(c.name ?? ''); comps.set(k, comps.has(k) ? '' : String(c.id ?? '')); }
  let defs: NonNullable<LiveSet['componentPropertyDefinitions']>;
  try { defs = live.componentPropertyDefinitions ?? {}; } catch { defs = {}; }
  const now = new Map(Object.keys(defs).map((k) => [k.replace(/#[^#]*$/, ''), defs[k]] as const));
  for (const [name, { own }] of twins) now.set(name, defs[own]);
  const targetOf = (w: object): string => (w as { swapTarget?: string }).swapTarget ?? '';
  return { twice: [...new Set(planned.map(targetOf).filter((x) => comps.get(x) === ''))], swaps: planned.flatMap((w) => {
    const to = comps.get(targetOf(w));
    return to && now.get(w.name)?.type === 'INSTANCE_SWAP' && now.get(w.name)!.defaultValue !== to ? [{ name: w.name, to, icon: targetOf(w) }] : [];
  }) };
};

/** #6953: the swap properties whose icon somebody changed on this variant, of the layers this run leaves (`keep`). A layer kept for anything else
 *  still takes the plan's icon. One accepted as the baseline agrees with its record, which can't say what about it was accepted, so it counts (#6969). With no record
 *  nothing says whose any of them is, so each one counts (#6979). */
const ownSwaps = (c: unknown, snap: SnapNode, keep: Pick<ReadonlySet<string>, 'has' | 'size'>): string[] => {
  if (!keep.size) return [];
  const stored = readBaseline(c), at = nodesByPath(snap);
  return [...(stored ? handEditCauses(stored, baselineOf(snap)) : []), ...(stored ? stored.accepted ?? [] : [...at.keys()]).map((path) => ({ path, fields: null }))].flatMap((x) => {
    const link = (at.get(x.path)?.componentPropertyReferences as Record<string, string> | null | undefined)?.mainComponent;
    return link && keep.has(x.path) && (x.fields === null || x.fields.includes('main')) ? [link] : [];
  });
};
/** #6979: the swap properties under which a variant somebody made shows an icon of their own: one that isn't Prism3's, or isn't the set's default. An
 *  earlier icon of Prism3's that is still the default goes with the switch: no update writes this variant, so holding it would hold it for good. */
const theirIcons = (snap: SnapNode, swaps: readonly { name: string; to: string }[], defs: LiveSet['componentPropertyDefinitions']): string[] => [...nodesByPath(snap).values()].flatMap((n) => {
  const link = (n.componentPropertyReferences as Record<string, string> | null | undefined)?.mainComponent, to = link && swaps.find((x) => x.name === link.replace(/#[^#]*$/, ''))?.to;
  const main = n.main as (Marked & { name?: unknown }) | null | undefined, name = String(main?.name ?? '');
  const ours = CORE_ICONS.has(name) || RETIRED_ICONS.some((x) => name === `icon/${x}`) || !!main?.getSharedPluginData?.(NS, STAMP_KEY);
  return link && to && n.type === 'INSTANCE' && idOf(main) !== to && !(ours && idOf(main) === defs?.[link]?.defaultValue) ? [link] : [];
});
/** #5896: does a variant this update merges away hold a person's work that its check didn't list? Asked of a set before its first write,
 *  and of the sets around it before the ones they nest merge, so both get one answer. */
const ownSince = async (t: UpdateTarget, mg: NonNullable<SetPreview['merges']>[number], gone: unknown, into: unknown, since: Pick<SinceCheck, 'members' | 'renamed'>, ledger?: readonly ComponentRename[]): Promise<boolean> => {
  const was = since.members.get(idOf(gone)), now = mg.own && await snapshotMember(gone);
  return now ? faceMark(gone, now) !== mg.face || !was || !!changedSince(was, now, since.renamed)
    : ownWorkNow(t.def, gone, mg.member, into, mg.into, { was, renamed: since.renamed }, mg.other, mg.linked === undefined ? undefined : { def: t.def, plan: t.plans.find((q) => planComponentName(q) === mg.linked), ledger });
};
/** The variants an update merges away that are in `live`, each with the one it merges into. */
const mergesIn = (t: UpdateTarget, p: SetPreview, live: LiveSet): { mg: NonNullable<SetPreview['merges']>[number]; gone: MergeNode; into: MergeNode }[] => (p.merges ?? []).flatMap((mg) => {
  // By coordinate: a single component's own name is `<def>/<value>` (#4017), under its earlier id until the update renames it.
  const nameNow = (c: LiveNode): string => (t.single && p.setRename ? renamedComponent(String(c.name ?? ''), p.setRename) : String(c.name ?? ''));
  const at = (name: string): MergeNode | undefined => kidsOf(live).find((c) => coordKey(namesFor(t).coordOf(nameNow(c))) === coordKey(name)) as MergeNode | undefined;
  const gone = at(mg.member), into = at(mg.into);
  return gone && into ? [{ mg, gone, into }] : [];
});
/** #6851, DRAFT: said with why a set waits, where some of its instances had moved by then. */
const movedAlready = (k: number): string => `${n(k, 'placed instance')} already moved to the variant that stays, with everything set on ${k === 1 ? 'it' : 'them'}`;
const applySet = async (host: ApplyHost, api: ComponentsApi, t: UpdateTarget, preview: SetPreview, live: LiveSet, opts: { /** #6917: the sets it is drawn on that this run leaves. Said beside its own reasons, since one of those may be why they wait. */ needs?: readonly string[]; description?: string; descriptionFor?: (componentName: string) => string | undefined; yieldTo?: (ms?: number) => Promise<void>; chunk?: number; handEdits: HandEditChoice; unlist: ReadonlySet<string>; noBaseline: Unrecorded; around: (p: SetPreview) => ReturnType<ReturnType<typeof holders>>; ledger?: readonly ComponentRename[]; marked?: unknown[]; breathe?: () => Promise<void>; marking?: () => Promise<void>; edits: RunEdits; since: SinceCheck; /** #6660: filled as the run removes the set's properties. */ removed: Removed; /** #4421: the outcome, once the set's own writes start. */ began?: (out: SetOutcome) => void }): Promise<SetOutcome> => {
  const p = withOrderMoves(preview, t, opts.handEdits, opts.noBaseline);
  const out: SetOutcome = { def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: opts.handEdits, identity: [], content: [], misses: [] };
  const work = plan(p, opts.handEdits, opts.noBaseline, opts.unlist);
  out.skipped = work.skipped;
  if (work.around.length) out.aroundEdits = work.around;
  if (work.behind.length) out.behind = work.behind;
  out.unrecorded = work.unrecorded;
  if (work.whole.length) out.acceptedWhole = work.whole;
  if (work.earlierRecord.length) out.earlierRecord = work.earlierRecord;
  out.kept = work.kept;
  const unlisted = opts.handEdits === 'keep' ? work.kept.filter((k) => work.members.get(k.member)?.accept).length : 0;
  if (unlisted) { out.unlisted = unlisted; out.listed = new Set(work.kept.map((k) => k.member).filter((m) => !work.members.get(m)?.accept)).size; }
  if (work.edits) out.edits = work.edits;
  const plans = new Map(t.plans.map((x) => [planComponentName(x), x] as const));
  // #6418: apart, the variants with a layer added, renamed or deleted, which no choice writes.
  const left = work.behind.filter((m) => work.around.includes(m)), layered = new Set(p.handEdits.filter((h) => h.structural).map((h) => h.member));
  // #7263: asked of the file before the run writes anything.
  const coordHere = namesFor(t).coordOf, filledHere = new Set(kidsOf(live).flatMap((c) => {
    const coord = coordHere(String(c.name ?? '')), name = p.moves.find((m) => m.from === coord)?.to ?? coord;
    return work.members.get(name)?.keep.has('.') && takesNewFill(t.plans[0]?.component ?? '', name, c) ? [name] : [];
  }));
  const byChoice = [heldOf(p, work.members, opts.handEdits, plans, partRenames(t.def, opts.ledger), filledHere), leftBehind(p, left.filter((m) => !layered.has(m)), plans)], byLayers = leftBehind(p, left.filter((m) => layered.has(m)), plans);
  const both = (l: readonly (SetOutcome['held'] | null)[]): SetOutcome['held'] => { const x = l.filter((y) => !!y); return x.length ? { members: [...new Set(x.flatMap((y) => y.members))], changes: [...new Set(x.flatMap((y) => y.changes))] } : undefined; };
  const held = both([...byChoice, byLayers]), choosable = both(byChoice);
  if (held) out.held = held;
  if (byLayers) out.heldByLayers = { left: byLayers, ...(choosable ? { rest: choosable } : {}) };

  // ── MERGES (#3392), before anything else is written: a member an axis the ledger merges collapses onto the coordinate of the
  // member it merges into. Every instance of it placed in the file is moved onto that member, at the width it had and with
  // everything set on it (`moveInstances`, #6851), and the member is removed, so the rename block below never sees two members
  // land on one coordinate. If one instance can't take it all across, no variant is removed and the set waits.
  // #5896: READ AGAIN FIRST, SINCE ONE MAY HOLD A PERSON'S WORK. If any does that no one was shown, the set waits, Overwrite or
  // not, with nothing in it written. Moving instances takes turns, so every variant is looked at once more after it, and nothing is
  // awaited between that look and the removal.
  const NONE = new Set<string>();
  const merging = mergesIn(t, p, live).map((x) => ({ ...x, was: faceOf(x.gone, NONE), placed: 0, own: false }));
  for (const x of merging) {
    const { mg, gone, into } = x;
    x.own = await ownSince(t, mg, gone, into, opts.since, opts.ledger);
    x.placed = (await instancesInFile(gone)).length;
  }
  // And the sets that nest this one, as they stand now.
  const { by, frees, loose } = merging.length ? await opts.around(preview) : { by: [], frees: [], loose: [] };
  // One moved out, or turned off, once the run began: nobody was shown that it changes.
  const shown = [...preview.loose ?? []];
  for (const x of [...frees.filter((f) => !preview.frees?.includes(f)), ...loose.filter((l) => { const i = shown.indexOf(l); if (i >= 0) shown.splice(i, 1); return i < 0; })]) by.push({ set: x, why: 'since' });
  // A copy of a variant under its own name is all it takes for Figma to stop reading the set's properties. Before any write.
  try { void live.componentPropertyDefinitions; } catch { out.refused = UNREADABLE_MEANWHILE; out.waits = true; return out; }
  const editedNow = (): string => waitsFor(merging.flatMap((x) => (x.own || faceOf(x.gone, NONE) !== x.was ? [{ ...x.mg, own: true as const }] : [])));
  const why = [editedNow(), waitsWith(by), needsLine(opts.needs)].filter(Boolean).join('. ');
  if (why) { out.refused = why; out.waits = true; return out; }
  if (frees.length) out.frees = frees;
  if (loose.length) out.loose = loose;
  if (frees.length + loose.length) opts.began?.(out);   // a throw from here on still says what the merges changed
  if (merging.length) {
    const r = await moveInstances(merging.map(({ gone, into }) => ({ from: gone as OldMember, to: into as OldMember })), opts.breathe, true);
    // One placed while they moved would lose its component, so what is still there is asked for again.
    const stay = r.stayed.map((x) => saidInstance(x.i)), left = (await Promise.all(merging.map((x) => instancesInFile<PlacedNode>(x.gone as OldMember)))).flat().map(saidInstance);
    const edited = editedNow();
    if (edited || left.length || r.misses.length) {
      out.refused = [edited, staysFor(stay), staysFor(r.misses.length ? [] : left.filter((x) => !stay.includes(x)), true), ...r.misses, ...(r.moved ? [changesLine(out, true), movedAlready(r.moved)] : [])].filter(Boolean).join('. ');
      if (!r.misses.some((m) => m.includes('LOST'))) out.waits = true;
      return out;
    }
  }
  for (const { mg, gone, placed } of merging) {
    gone.remove?.();
    // A single def's `live` is a list the reader made, which the host doesn't keep (#4017).
    if (t.single) (live as { children?: LiveNode[] }).children = kidsOf(live).filter((c) => c !== (gone as unknown));
    (out.merged ??= []).push({ member: mg.member, into: mg.into, instances: placed });
  }

  // ── A SINGLE-COMPONENT DEF'S OWN NAME (#3148), next: each component under the earlier id takes the current one, in
  // place, so it keeps its id and key and every placed instance keeps pointing at it. Everything below reads the
  // components by the current id, as the dry run did.
  // Prism3's own only, owned by the stamp, never the name: the shared member test (`builtByPrism3`, #2510) the dry run
  // reads members by, and the one the page move reads these same components by (`topSingles`). A designer's component
  // under the old prefix is theirs and keeps its name, a `<id>/<value>` the dry run listed as not built by Prism3 and a
  // `<id>/<kind>/<x>` it never read as a member alike (#3156 review).
  if (t.single && p.setRename) {
    const kids = kidsOf(live) as (LiveNode & { id?: unknown; getSharedPluginData?(ns: string, k: string): string })[];
    const reads: OwnershipRead[] = kids.map((c) => ({ id: c.id === undefined ? undefined : String(c.id), stamp: c.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(c)?.id }));
    const owned = builtByPrism3(reads);
    kids.forEach((c, i) => { if (owned(reads[i])) c.name = renamedComponent(String(c.name ?? ''), p.setRename!); });
  }

  // ── WHAT A PERSON CHANGED SINCE THE RUN'S CHECK (#5890). A member deleted, renamed or swapped for a copy is left here. The
  // rest are compared on the read the record below takes anyway, or, where this set's own writes would change what it says,
  // on one of their own first. A member that changed is still marked and takes the set-wide writes, and its layers are left.
  const { edits, since, removed } = opts;
  const early = new Map<string, Edits>(), asWas = new Map<string, { look: Look; driven: Driven; snap?: SnapNode }>();
  /** #6953: the swap properties with an icon of somebody's own that this run keeps, and each default it moves, by key. */
  const chosen = new Set<string>(), swapped = new Map<string, string>();
  /** #7061: the icon each of those swaps starts on, by key. */
  const startsOn = new Map<string, unknown>();
  /** #6660: each variant this update leaves, as it reads before the set's properties change. */
  const others: [LiveNode, SnapNode][] = [];
  const theirs = new Set([...(p.keptProperties ?? []), ...(p.renamedProperties ?? []).map((x) => x.name)]);
  /** #7061: a library's icon that stays, told by the executor as it meets each, and by the default below. */
  const libraryKept = (icon: string, name: string, member?: string): void => {
    const called = name === icon ? undefined : name, all = (out.libraryIcons ??= []);
    const x = all.find((y) => y.icon === icon && y.called === called) ?? (all.push({ icon, ...(called === undefined ? {} : { called }), members: [] }), all[all.length - 1]!);
    if (member === undefined) x.starts = true; else if (!x.members.includes(member)) x.members.push(member);
  };
  /** The layers whose icon somebody swapped or accepted, by variant, and the swap properties that hold one. Under another name, such an icon is listed as
   *  their edit, and Prism3 hasn't renamed its own. */
  const picked = new Set<string>(), pickedStart = new Set<string>();
  /** The swap properties whose default no variant shows and Figma couldn't find. */
  const lost = new Set<string>();
  /** #7225: the layers somebody changed on a variant this run doesn't write (`ComponentUpdate.left`). */
  const leftAlone = new Set<string>();
  /** Use Prism3's puts the file's in: for every variant, or for the ones with no record alone. */
  const keepsLibrary = (name: string): boolean => opts.handEdits !== 'overwrite' && !work.unrecorded.includes(name);
  for (const [name, e] of work.members) if (keepsLibrary(name)) e.library = true;
  const { swaps, twice } = swapDefaults(api, t, theirs, live, twinsOf(live, t.plans, readMade(live)));
  if (twice.length) out.iconsTwice = twice;
  // The ledger holds every rename a def has had, so it is asked of the layers the file holds.
  const renames = partRenames(t.def, opts.ledger);
  const renamesHere = renames.size > 0 && [...since.members.values()].some((m) => Object.keys(m.base.nodes).some((x) => x.split('/').some((k) => renames.has(k))));
  const setWrites = renamesHere || !!p.merges?.length || swaps.length > 0 || Object.values(p.properties).some((l) => l.length > 0);
  {
    const toCoord = namesFor(t).coordOf;
    const movedTo = new Map(p.moves.map((m) => [m.from, m.to] as const));
    const here = new Set<string>();
    const mine = kidsOf(live).flatMap((c) => {
      const was = since.members.get(idOf(c)), coord = toCoord(String(c.name ?? '')), name = movedTo.get(coord) ?? coord;
      if (!was || was.name !== coord || !work.members.has(name)) return [];
      here.add(name);
      return [[name, c, was] as const];
    });
    // #7098: a variant with no record that Accept as baseline keeps is kept whole: each of its layers, as the check read them.
    const whole = new Set(work.whole);
    // One accepted whole before keeps every layer again (`recorded-edits.ts`), so the result doesn't call it updated.
    const theirs = opts.handEdits === 'overwrite' ? [] : mine.filter(([name, c, was]) => { const got = new Set(whole.has(name) ? [] : readBaseline(c)?.accepted); return got.size > 0 && Object.keys(was.base.nodes).every((x) => got.has(x)); }).map(([name]) => name);
    if (theirs.length) out.stillTheirs = theirs;
    for (const [name, c, was] of mine) {
      const stored = readBaseline(c), at = (x: string): string => `${name}|${renamedPath(x.replace(/#\d+$/, ''), renames)}`;
      if (!stored) continue;
      for (const h of handEditCauses(stored, was.base)) if (!h.fields || h.fields.includes('main')) picked.add(at(h.path));
      for (const x of stored.accepted ?? []) picked.add(at(x));
    }
    // #7225: the property wiring reaches the variants this run doesn't write as well. What a person changed there is read now, before the set's first write.
    const written = new Set<unknown>(mine.map(([, c]) => c)), own = (n: LiveNode): LiveNode[] => [n, ...(n.type === 'INSTANCE' ? [] : kidsOf(n).flatMap(own))];
    for (const c of kidsOf(live)) {
      if (written.has(c)) continue;
      const stored = readBaseline(c), was = since.members.get(idOf(c));
      if (!stored) { for (const n of own(c)) leftAlone.add(idOf(n)); continue; }
      if (was && !stored.accepted?.length && Object.values(baselineDiff(stored, was.base)).every((l) => !l.length)) continue;
      const name = toCoord(String(c.name ?? ''));
      for (const path of await editsOnLeft(c, name, t, plans.get(movedTo.get(name) ?? name), opts.ledger)) { const n = layerAt(c, path); if (n?.id) leftAlone.add(n.id); }
    }
    for (const [name, , was] of mine) if (whole.has(name)) for (const x of [...Object.keys(was.base.nodes), REACTIONS_PATH]) for (const l of [work.members.get(name)!.keep, work.members.get(name)!.edited!]) l.add(x.replace(/#\d+$/, ''));
    for (const name of [...work.members.keys()]) if (!here.has(name)) { edits.report(name, 'left', { changed: new Set(), added: new Set(), removed: new Set() }); work.members.delete(name); }
    if (setWrites) {
      const tick = opts.marking ?? (opts.breathe && pacer(opts.breathe));
      const to = (l: ReadonlySet<string>): Set<string> => new Set([...l].map((x) => renamedPath(x, renames)));
      for (const [name, c, was] of mine) {
        const snap = await snapshotMember(c, true), e = changedSince(was, snap, since.renamed);
        asWas.set(name, { look: lookOf(snap), driven: drivenIn(snap), ...(swaps.length ? { snap } : {}) });
        if (swaps.length) for (const k of ownSwaps(c, snap, work.members.get(name)!.keep)) chosen.add(k);
        if (e) early.set(name, { changed: to(e.changed), added: to(e.added), removed: to(e.removed) });
        await tick?.();
      }
      const ours = new Set<unknown>(mine.map(([, c]) => c)), unknown = new Set(uncheckedIn(p)), offIds = new Set((p.sizesOff ?? []).map((x) => x.id));
      // #6953: and on a variant this run leaves whole, which the switch would reach as well. What the check named there is somebody's, and so is
      // what its record holds as accepted: the check names nothing on one that is up to date.
      // #6979: and on a variant somebody made themselves, which the switch reaches too. An icon of their own there holds the default.
      if (swaps.length) for (const c of kidsOf(live)) {
        if (!ours.has(c) && !readBaseline(c) && !(c as Marked).getSharedPluginData?.(NS, STAMP_KEY)) { for (const k of theirIcons(await snapshotMember(c), swaps, live.componentPropertyDefinitions)) chosen.add(k); await tick?.(); continue; }
        // #6979: one skipped for having no record is left whole too, and nothing on it can be named, so every icon on it counts. Only one the check calls
        // that: a retired one is never written, so no choice would ever let the default go.
        // #7225: the check lists no edit on a turned-off size, so each icon its record says somebody swapped counts.
        const left = ours.has(c) ? undefined : unknown.has(toCoord(String(c.name ?? ''))) || (offIds.has(idOf(c)) && readBaseline(c)) ? { has: () => true, size: 1 } : new Set(p.handEdits.filter((h) => h.member === toCoord(String(c.name ?? ''))).map((h) => h.path.replace(/#\d+$/, '')).concat(readBaseline(c)?.accepted ?? []));
        if (!left?.size) continue;
        const snap = await snapshotMember(c), off = offIds.has(idOf(c));
        // A turned-off size is never written, so its record can name an icon from before Prism3's last switch: one that is still the default is Prism3's. And
        // the check offers no choice for it, so the run's own lets the default go.
        const shown = new Map([...nodesByPath(snap).values()].map((n) => [(n.componentPropertyReferences as Record<string, string> | null | undefined)?.mainComponent, idOf(n.main)] as const));
        for (const k of ownSwaps(c, snap, left)) if (!off || (opts.handEdits !== 'overwrite' && shown.get(k) !== live.componentPropertyDefinitions?.[k]?.defaultValue)) chosen.add(k);
        await tick?.();
      }
      for (const k of chosen) pickedStart.add(k);
      // #7061: a default that is a library's icon stays, as the icon it puts on each variant does, and so does one on any variant.
      if (swaps.length && opts.handEdits !== 'overwrite') {
        const nameIn = new Map(mine.map(([name, c]) => [c, name] as const));
        for (const c of kidsOf(live)) {
          const at = nameIn.get(c), snap = (at !== undefined && asWas.get(at)?.snap) || await snapshotMember(c);
          for (const n of nodesByPath(snap).values()) {
            const link = (n.componentPropertyReferences as Record<string, string> | null | undefined)?.mainComponent, s = link && swaps.find((x) => x.name === link.replace(/#[^#]*$/, ''));
            if (!link || !s || n.type !== 'INSTANCE') continue;
            if (idOf(n.main) === live.componentPropertyDefinitions?.[link]?.defaultValue) startsOn.set(link, n.main);
            if (isLibraryIcon(n.main, s.icon) && (at === undefined || keepsLibrary(at))) chosen.add(link);
          }
          await tick?.();
        }
        // One no variant shows is asked of the file.
        for (const [k, d] of Object.entries(live.componentPropertyDefinitions ?? {})) {
          const s = swaps.find((x) => x.name === k.replace(/#[^#]*$/, ''));
          if (!s || startsOn.has(k)) continue;
          const find = (host as { getNodeByIdAsync?(id: string): Promise<unknown> }).getNodeByIdAsync;
          if (!find) continue;
          const main = await find.call(host, String(d.defaultValue)).catch(() => null);
          if (!main) { lost.add(k); continue; }
          startsOn.set(k, main);
          if (isLibraryIcon(startsOn.get(k), s.icon)) chosen.add(k);
        }
      }
      if (p.properties.remove.length || p.properties.retype.length) for (const c of kidsOf(live)) if (!ours.has(c) && readBaseline(c)) { others.push([c, await snapshotMember(c)]); await tick?.(); }
    }
  }
  const nameOf = new Map<unknown, string>();

  // ── EVERY MEMBER THIS UPDATE CONFIGURES, MARKED IN PROGRESS before the set's first write to its content (#3797, #3594).
  // The executor marks a member as it reaches it (`write-components.ts`), but the writes below (layer renames, property
  // removals and retypes) change members it has not reached yet. A close or a stop after them left those members
  // unmarked and differing from their records, so the next check read the update's own writes as hand edits, and Keep
  // held them for good (#3797). Marked here, they read as to update, with only their kept paths as hand edits, and the
  // marker comes off only in the executor's finish (record, stamp, then the marker). So after a stop the host also says
  // which members the pass finished, whatever moved their stamp (#3594). The value is the executor's own: the paths kept.
  // A write refused here stops the set before anything else is written.
  {
    const toCoord = namesFor(t).coordOf;
    const movedTo = new Map(p.moves.map((m) => [m.from, m.to] as const));
    try {
      for (const c of kidsOf(live) as (LiveNode & { setSharedPluginData?(ns: string, k: string, v: string): void })[]) {
        const coord = toCoord(String(c.name ?? ''));
        const entry = work.members.get(movedTo.get(coord) ?? coord);
        if (entry) { keepOverLeft(c, entry.keep); c.setSharedPluginData?.(NS, UPDATING_KEY, JSON.stringify([...entry.keep])); opts.marked?.push(c); nameOf.set(c, movedTo.get(coord) ?? coord); }
        // #5556: from here its record holds an accepted edit as built, or, with no record (`edited` absent), whatever a person
        // did that the plan doesn't write over. Only this says so.
        if (entry && (entry.accept ? entry.keep.size : !entry.edited)) markUnproven(c);
      }
    } catch (err) {
      out.stopped = failureDetail(err);
      return out;
    }
  }

  // ── LAYERS RENAMED IN PLACE (#2759), first, in every member this update configures: the dry run read them under
  // their new names, and the build's pass finds them by those names, so each keeps its id and every override on it.
  // The member itself and an instance's contents (its main's) are never renamed. Done before the identity is read,
  // so the verify below holds each renamed layer to the id it had.
  // A slot's property goes first (#5789): Figma names the slot's layer for it in every member, and the slot is found by it.
  const renameProps = (slots: boolean): void => {
    const now = live.componentPropertyDefinitions ?? {};
    const bare = new Map(Object.keys(now).filter((k) => now[k].type !== 'VARIANT').map((k) => [k.replace(/#[^#]*$/, ''), k] as const));
    for (const x of p.properties.rename) {
      const k = bare.get(String(x.from));
      if (k && (now[k].type === 'SLOT') === slots) live.editComponentProperty?.(k, { name: String(x.to) });
    }
  };
  type Recorded = LiveNode & { getSharedPluginData?(ns: string, k: string): string; setSharedPluginData?(ns: string, k: string, v: string): void };
  const recordText = (c: LiveNode): string => (c as Recorded).getSharedPluginData?.(NS, BASELINE_KEY) ?? '';
  const setRecordText = (c: LiveNode, raw: string): void => (c as Recorded).setSharedPluginData?.(NS, BASELINE_KEY, raw);
  // A record that can't be read is none, as `readBaseline` takes it: left as it is, and no reason to stop the update.
  const holdNames = (c: LiveNode, raw: string): void => { let rec: object; try { rec = JSON.parse(raw) as object; } catch { return; } setRecordText(c, JSON.stringify({ ...rec, asNamed: 1 })); };
  // ── TURNED-OFF VARIANTS STILL AS RECORDED (#5556). A property renamed, removed, retyped or added on the set changes their
  // layers too, and the build never records them, so each would read as edited by hand. Each one as recorded now is recorded
  // again after the build. NEVER one a person changed: it is compared whole (`faceOf`, inside instances) across every wait.
  let clean: { c: LiveNode; was: string }[] = [];
  // #6968: once a property is renamed, a record under its old name reads as nobody's. So a record this run has still to write again says
  // otherwise (`asNamed`), from the turn of the rename until it is written: a stop in between then keeps the variant.
  const unmarked = new Map<LiveNode, string>();
  if (p.sizesOff) {
    const off = new Map(p.sizesOff.map((s) => [s.id, s] as const));
    for (const c of kidsOf(live)) {
      const s = off.get(idOf(c));
      if (!s) continue;
      const was = faceOf(c, NONE);
      if (!await recordKeepsNow(c, s.member, t, opts.ledger)) clean.push({ c, was });
    }
    clean = clean.filter((x) => faceOf(x.c, NONE) === x.was);
    const renamed = new Set(p.properties.rename.map((x) => String(x.from)));
    const linked = (n: LiveNode): boolean => Object.values((n as { componentPropertyReferences?: Record<string, string> | null }).componentPropertyReferences ?? {}).some((id) => renamed.has(id.slice(0, id.lastIndexOf('#'))))
      || (n.type !== 'INSTANCE' && kidsOf(n).some(linked));
    // No `await` from here to the renames.
    if (renamed.size) for (const c of kidsOf(live)) if (off.has(idOf(c)) && linked(c)) { const raw = recordText(c); holdNames(c, raw); unmarked.set(c, raw); }
  }
  if (p.properties.rename.some((x) => x.type === 'SLOT')) renameProps(true);
  const layerMap = partRenames(t.def, opts.ledger);
  if (layerMap.size) {
    const rename = (n: LiveNode): void => {
      for (const c of kidsOf(n)) {
        // A slot whose property took its new name above already reads as the new part: a name written here would rename both.
        const to = layerMap.get(layerPart(c));
        if (to !== undefined) c.name = to;
        if (c.type !== 'INSTANCE') rename(c);
      }
    };
    const toCoord = namesFor(t).coordOf;
    const movedTo = new Map(p.moves.map((m) => [m.from, m.to] as const));
    for (const c of kidsOf(live)) {
      const coord = toCoord(String(c.name ?? ''));
      const entry = work.members.get(movedTo.get(coord) ?? coord);
      if (!entry) continue;
      // #6652: with no wait between, so a stop finds the layers, the record and the paths kept under the same names. The record first: where
      // the host refuses it, this variant's layers keep their names too, and the next run finds the edit where it was.
      try { renameRecord(c, layerMap); } catch (err) { out.stopped = failureDetail(err); return out; }
      rename(c);
      for (const l of [entry.keep, entry.edited]) if (l) { const at = [...l].map((x) => renamedPath(x, layerMap)); l.clear(); for (const x of at) l.add(x); }
      if (entry.keep.size) (c as { setSharedPluginData?(ns: string, k: string, v: string): void }).setSharedPluginData?.(NS, UPDATING_KEY, JSON.stringify([...entry.keep]));
    }
  }

  // ── THE IDENTITY BEFORE ─────────────────────────────────────────────────────────────────────────────────
  // A single-component def (#2296) has no set: its key and id are empty on both sides, and identity is per member.
  const { coordOf, hostOf } = namesFor(t);
  const setKey = keyOf(live);
  const setId = idOf(live);
  const moved = new Map(p.moves.map((m) => [m.from, m.to] as const));
  const before = new Map<string, { id: string; key: string; ref: unknown; kids: Map<string, string> }>();
  for (const c of kidsOf(live)) {
    const name = coordOf(String(c.name ?? ''));
    const at = moved.get(name) ?? name;
    const kids = new Map<string, string>();
    const pl = plans.get(at);
    if (pl && work.members.has(at)) childIds(pl.root, c, '.', kids);
    before.set(at, { id: idOf(c), key: keyOf(c), ref: c, kids });
  }
  const replaced = new Set(p.replacements.map((r) => `${moved.get(r.member) ?? r.member}\u0000${r.path}`));
  // Where each member sat, so the moves the build's pass makes are counted off the host, not taken from the dry run.
  const posOf = (c: unknown): string => { const q = c as { x?: unknown; y?: unknown }; return `${Number(q.x)},${Number(q.y)}`; };
  const wasAt = new Map([...before].map(([name, b]) => [name, posOf(b.ref)] as const));

  // ── THE SET'S OWN NAME (#2759): a set under an earlier def id takes the current one, in place, so the set and every
  // member keep their ids and every placed instance keeps pointing at them.
  // #5629: an old set still holding that name gives it up first, so the file never has two.
  for (const x of p.combine?.length ? oldSetsOf(host, t.def, live, opts.ledger) : []) if (x.name !== x.as) x.set.name = x.as;
  if (p.setRename && String(live.name ?? '') === p.setRename.from) live.name = p.set;

  // ── RENAMES, ONE SYNCHRONOUS BLOCK (#1780): no `await` between the first and the last ─────────────────────
  const byName = new Map(kidsOf(live).map((c) => [coordOf(String(c.name ?? '')), c] as const));
  for (const m of p.moves) {
    const n = byName.get(m.from) as { name?: string } | undefined;
    // An order-only move (`withOrderMoves`) is not a rename: the member's coordinate is unchanged.
    if (n) { n.name = hostOf(m.to); if (coordKey(m.from) !== coordKey(m.to)) out.renamed++; }
  }

  // ── PROPERTIES: a rename first, in place (#2759), so the property keeps its id and every instance its value; then a
  // retype or a removal deletes (the build's pass adds the retyped one back), and a default is edited
  renameProps(false);
  const defsBefore = propertyKeys(live), madeBefore = readMade(live);
  for (const k of ['keptProperties', 'renamedProperties', 'ownDefaults', 'ownOptions', 'mergedSlots', 'renamedIcons'] as const) if (p[k]) Object.assign(out, { [k]: p[k] });
  // #6921: of the variants the check named, the ones this run wrote, by the name they have now. A run that stops has written some it didn't
  // finish, and the next finds Prism3's value there and says nothing, so each whose setting has moved is named now.
  type Box = { type?: string; removed?: boolean; strokesIncludedInLayout?: unknown; children?: readonly Box[] };
  const boxesIn = (n: Box): Box[] => [n, ...(n.children ?? []).filter((c) => c.type === 'FRAME').flatMap(boxesIn)];
  const unsure = new Map((p.strokesUnsure ?? []).map((m) => p.renames.find((x) => x.from === m)?.to ?? m)
    .map((m) => [m, before.get(m) ? boxesIn(before.get(m)!.ref as Box).map((n) => [n, n.strokesIncludedInLayout] as const) : []] as const));
  const sayUnsure = (stopped: boolean): void => {
    const l = [...unsure].filter(([m, boxes]) => out.updated.includes(m) || (stopped && boxes.some(([n, was]) => !n.removed && n.strokesIncludedInLayout !== was))).map(([m]) => m);
    if (l.length) out.strokesUnsure = l;
  };
  const defs = live.componentPropertyDefinitions ?? {};
  // #5890: a property somebody changed since the check keeps what they gave it.
  const asChecked = (k: string): boolean => {
    const id = k.replace(/^.*#/, ''), was = Object.entries(since.definitions ?? {}).find(([x]) => x.replace(/^.*#/, '') === id)?.[1] as { type?: unknown; defaultValue?: unknown } | undefined;
    let now: { type?: unknown; defaultValue?: unknown } | undefined;
    try { now = (live.componentPropertyDefinitions ?? {})[k]; } catch { /* a copy made meanwhile: it can't be told, so it is left */ }
    if (now && (!was || (was.type === now.type && was.defaultValue === now.defaultValue))) return true;
    edits.properties.push(k.replace(/#[^#]*$/, ''));
    return false;
  };
  const keyByBare = new Map(Object.keys(defs).filter((k) => defs[k].type !== 'VARIANT').map((k) => [k.replace(/#[^#]*$/, ''), k] as const));
  // #5930: of two of one name, a default is written on Prism3's.
  const twins = twinsOf(live, t.plans, madeBefore), leftover = leftoverSlots(live, t.plans, madeBefore);
  for (const [name, { own }] of twins) keyByBare.set(name, own);
  for (const x of [...p.properties.retype, ...p.properties.remove]) {
    const k = madeKeyOf(x.name, defsBefore, madeBefore);
    if (k && !asChecked(k)) continue;
    if (k) { live.deleteComponentProperty?.(k); removed.set(propId(k), defs[k]?.defaultValue); }
    if (k && p.properties.remove.includes(x)) (out.removedProperties ??= []).push(x.name);
  }
  // #6660: in the same turn, so a stop can't come between a property going and what the records say of it.
  if (removed.size) {
    const keys = new Map(propertyKeys(live).map((k) => [propId(k), k] as const));
    for (const [c, snap] of others) try { recordLinks(c, snap, (k) => (removed.has(propId(k)) ? undefined : keys.get(propId(k)) ?? k)); } catch { /* read as it did */ }
  }
  // #4421: what the update keeps on placed copies and what it can't, on `out` as each happens: the next run finds the set
  // already moved and has nothing to say, so whatever ends this one, it is said here or never.
  opts.began?.(out);
  const kept = (k: KeptDefault): void => {
    const same = out.keptDefaults?.find((x) => x.property === k.property && x.value === k.value);
    if (same) same.instances += k.instances; else if (k.instances) (out.keptDefaults ??= []).push(k);
  };
  const missed = (lines: readonly string[]): void => { if (lines.length) { out.content.push(...lines); (out.notKept ??= []).push(...lines); } };
  for (const x of p.properties.edit) {
    const k = keyByBare.get(x.name);
    if (!k || !asChecked(k)) continue;
    const want = x.type === 'BOOLEAN' ? x.to === 'true' : String(x.to);
    // #5577: read before the default moves, written after, with no `await` between the two (`keep-default.ts`).
    const keep = x.type === 'BOOLEAN' ? keptSwitch(t.def, x.name, opts.ledger) : undefined;
    const shown = keep !== undefined && keep !== want ? await showing(kidsOf(live) as KeepNode[], k, keep, opts.yieldTo) : [];
    if (keep !== undefined && !asChecked(k)) continue;   // the read above pauses
    aboutToWrite(live, k, defs[k]?.defaultValue, want);
    live.editComponentProperty?.(k, { defaultValue: want });
    if (shown.length) {
      const r = keepShown(p.set, x.name, k, keep!, shown);
      kept(r.kept);
      missed(r.misses);
    }
  }
  for (const { name, to, icon } of swaps) {
    const k = keyByBare.get(name);
    if (k && chosen.has(k) && isLibraryIcon(startsOn.get(k), icon)) {
      const called = String((startsOn.get(k) as { name?: unknown }).name ?? '');
      if (called === icon || !pickedStart.has(k)) libraryKept(icon, called);
    }
    // Moving it switches the icon in every variant, so one somebody chose, and this run keeps, holds it (#6953).
    if (k && chosen.has(k)) continue;
    if (k && defs[k]?.type === 'INSTANCE_SWAP' && defs[k].defaultValue !== to && asChecked(k)) { live.editComponentProperty?.(k, { defaultValue: to }); swapped.set(k, to); if (lost.has(k)) (out.lostStarts ??= []).push(icon); }
  }

  // Read in the same turn as the last write above. From here only the build writes to these variants: it wires the
  // properties it adds, and moves them under the grid.
  const written = clean.map((x) => ({ ...x, now: faceOf(x.c, NONE) }));
  const propsNow = (): string[] => { try { return Object.keys(live.componentPropertyDefinitions ?? {}); } catch { return []; } };
  const had = new Set(propsNow());
  const recordAgain = async (): Promise<void> => {
    // Only the names this update adds or retypes (review of #5862 @ bfe0e379): anyone else's is a person's edit.
    const ours = new Set([...p.properties.add, ...p.properties.retype].map((x) => x.name));
    const added = new Map(propsNow().filter((k) => !had.has(k)).map((k) => [k.replace(/#[^#]*$/, ''), k] as const).filter(([name]) => ours.has(name)));
    // And only where the build wires them, on the first layer of that name: the same one on another layer is a person's.
    const wired = added.size ? planSetLayout(t.plans, 'recordAgain').refs.flatMap((r) => (added.has(r.prop) ? [`${r.part}|${r.field}|${added.get(r.prop)}`] : [])) : [];
    for (const { c, was, now } of written) {
      // #6968: a record left as it was must go on differing, though a rename alone no longer makes it.
      if (faceOf(c, new Set(wired)) !== now) { holdNames(c, recordText(c)); continue; }
      const full = faceOf(c, NONE);
      // Nothing of it moved, so its record is as good as it was.
      if (full === was) { const raw = unmarked.get(c); if (raw !== undefined) setRecordText(c, raw); continue; }
      const old = recordText(c);
      await writeBaseline(c);
      if (faceOf(c, NONE) !== full) holdNames(c, old);
    }
  };

  // ── A MEMBER THE PLAN HAS AGAIN (#5556): the deprecation mark comes off, so it is adopted, never built beside.
  const back = new Set((p.restored ?? []).map((d) => moved.get(d) ?? d));
  if (back.size) {
    for (const c of kidsOf(live) as (LiveNode & { description?: string })[]) if (back.has(coordOf(String(c.name ?? '')))) c.description = ownDescription(String(c.description ?? ''));
    keepRecord(live, (d) => !back.has(d));
  }
  if (p.counts.sizesOff) out.sizesLeft = p.counts.sizesOff;

  // ── DROPS: kept, marked deprecated, recorded on the set (Q2) ───────────────────────────────────────────────
  const dropNames = p.drops.map((d) => moved.get(d) ?? d);
  out.deprecated.push(...retire(live, dropNames, coordOf));
  // The build lays the members off the plan under its grid: those kept, and the turned-off sizes still to go (#5556).
  const retained = [...recordOf(live), ...(p.sizesOff ?? []).map((x) => moved.get(x.member) ?? x.member)];

  // #5891: every member as the set's own writes left it, so should Figma close in the build's pass, a later edit to one it
  // hadn't reached reads as an edit. The build's own mark takes the place of this one on each member it reaches.
  // #5890: the same read says what a person changed since the check, and is what the build compares each member with right
  // before writing it. One that changed is left.
  {
    const tick = opts.marking ?? (opts.breathe && pacer(opts.breathe));
    for (const c of opts.marked ?? []) {
      const name = nameOf.get(c)!, was = since.members.get(idOf(c));
      let snap: SnapNode;
      try { snap = await snapshotMember(c, true); } catch { edits.report(name, 'left', { changed: new Set(), added: new Set(), removed: new Set() }); work.members.delete(name); continue; }
      const look = lookOf(snap), then = asWas.get(name);
      const e = !setWrites ? was ? changedSince(was, snap, since.renamed) : null : early.get(name) ?? (then ? acrossSetWrites(freedIn(then.look, then.driven, look, removed), look, renames, swapped.size && then.snap ? switchedIn(then.snap, snap, swapped) : undefined) : null);
      try { recordLeft(c, snap, was?.base ?? null, e); } catch { /* read as part-way through, as in `leaveMember` */ }
      if (e) { edits.report(name, 'left', e); work.members.delete(name); }
      edits.hold(c, look);
      await tick?.();
    }
  }

  // ── THE BUILD'S OWN PASS, IN UPDATE MODE ────────────────────────────────────────────────────────────────────
  // A pass that stops counts the members it finished off the host (#3449) rather than off a result it never returned.
  type Stamped = { getSharedPluginData?(ns: string, k: string): string };
  const dataOf = (name: string, key: string): string => (before.get(name)?.ref as Stamped | undefined)?.getSharedPluginData?.(NS, key) ?? '';
  // #5890: the members left, each skipped with its reason, and the edits kept on the ones finished.
  const leftOut = (): void => {
    for (const [member, f] of edits.found) {
      const e = work.members.get(member);
      if (f.how === 'left') { work.members.delete(member); if (!out.skipped.some((x) => x.member === member)) out.skipped.push({ member, reason: edits.noted.includes(member) ? NOTED : CHANGED_MEANWHILE }); }
      else if (e) for (const l of [f.edits.changed, f.edits.added]) for (const path of l) e.keep.add(path);
    }
  };
  // #7098: noted before the first is made, so one left without its record is known as this run's.
  if (p.adds.length) { const on = addingAt(t, live); try { noteAdding(on, [...addingOn(on), ...p.adds.map((a) => hostOf(a))]); } catch { /* one left so waits, as one nothing is known of */ } }
  let r: ComponentApplyResult;
  try {
    r = await applyComponentPlan(t.plans, api, {
      ...(opts.description ? { description: opts.description } : {}),
      ...(opts.descriptionFor ? { descriptionFor: opts.descriptionFor } : {}),
      ...(opts.yieldTo ? { yieldTo: opts.yieldTo } : {}),
      // #3170 Q3170.5 A: the plugin passes 1, so `yieldTo` is asked after every member and hands the thread back once
      // about 200 ms of work has run (`whileWriting` over the run's `handBack` in `main.ts`, #4476, #6595). The executor's own chunking is unchanged.
      ...(opts.chunk ? { chunk: opts.chunk } : {}),
      ...(pageFor(t, live) ? { targetPage: pageFor(t, live) } : {}),
      // A single-component def is built and updated as the build makes it: separate components, no set (#2296).
      ...(t.single ? { emitAsComponents: true } : {}),
      ...(t.scriptMode ? { scriptMode: t.scriptMode } : {}),   // #5510
      update: { members: work.members, libraryKept: (member, path, icon, called) => { if (called === icon || !(work.whole.includes(member) || picked.has(`${member}|${path}`))) libraryKept(icon, called, member); }, left: leftAlone, retained: new Set(retained), nested: { kept, missed, drawn: (n) => isLivePanel(n as PNode) || isLiveSpecPanel(n) }, // With no member to write and none to add, there is nothing a person's edit could meet.
        ...(work.members.size || p.adds.length || edits.told() ? { during: { edits, adds: new Set(p.adds), ...(t.single ? {} : { set: live }) } } : {}) },
      made: madeBefore,
    });
    leftOut();
    recordMade(live, t.plans, defsBefore, leftover);
  } catch (err) {
    recordMade(live, t.plans, defsBefore, leftover);
    leftOut();
    // #6873: what it left in the file, and where.
    const facts = partialWriteOf(err), left = facts ? leftInFile(facts) : '';
    if (left) out.leftInFile = left;
    out.stopped = failureDetail(err);
    try { await recordAgain(); } catch { /* the stop is the failure to report */ }
    // A STOPPED SET COUNTS THE MEMBERS IT FINISHED (#3449). The pass returned nothing, so they are read off the host: a
    // member is finished when it ends with its planned stamp and no in-progress marker. Every member this update
    // configures was marked before the set's first write (above), and only the executor's finish takes the marker off,
    // after the stamp, so the marker gone says this pass finished it, whether or not its stamp moved: a member updated
    // for drawn damage, a nested-instance fault or reactions is counted too (#3594). A stop on the marker's clear itself
    // leaves the member stamped and marked, and it is not counted: its update did not complete, and the dry run reads
    // it as to update too (#3497).
    out.updated = [...work.members.keys()].filter((m) => {
      const pl = plans.get(m);
      const want = pl ? memberStamp(pl) : '';
      return !!want && dataOf(m, STAMP_KEY) === want && !dataOf(m, UPDATING_KEY);
    });
    sayUnsure(true);
    return out;
  }
  // #5984: the pass adds a missing link on every member, and records only the ones it updated.
  if (r.refsRelinked) await recordLateLinks(t.def, live, t.plans);
  out.updated = r.updatedInPlace ?? [];
  sayUnsure(false);
  out.added = r.added;
  // The build's notes on the members it was told to leave alone are this run's skips, already reported above. So is a
  // miss that names one (#2477): the build's footprint check comparing a designer's own member, which the update left
  // as it is, with a sibling is about that member, not about a write the update could not finish.
  const known = [...before.keys(), ...out.updated, ...out.skipped.map((k) => k.member)];
  out.misses = r.misses.filter((x) => !/^member .* -> (ALREADY PRESENT|STALE) /.test(x) && !out.skipped.some((k) => namesMember(x, k.member, known)));
  // Nor is a kept property no layer uses (#5895), or one whose default isn't the plan's: it is someone's own, and named as kept.
  // So is one somebody changed while this ran (#5890).
  out.misses = out.misses.filter((x) => ![...theirs, ...(p.ownDefaults ?? []).map((d) => d.name), ...edits.properties].some((k) => x.startsWith(`property ${k} -> ORPHAN `) || (x.startsWith(`property ${k}#`) && x.includes('.default -> DRIFTED '))));
  // A KEPT HAND EDIT IS NOT A MISS (#3086). A node kept as a hand edit is not written, so the build's bound read-back
  // finds the plan's binding absent there: a dot a designer resized by hand reads `bound <member>/dot.width ->
  // DISCARDED`. That is the edit kept, as asked, so it is moved to `keptBound` and the verdict names it with the hand
  // edits kept. A binding not held on a node no one edited stays a miss.
  const keptBound: { member: string; part: string; field: string }[] = [];
  out.misses = out.misses.filter((x) => {
    const k = keptBoundOf(x, work.members);
    if (k) keptBound.push(k);
    return !k;
  });
  if (keptBound.length) out.keptBound = keptBound;
  // A MISS ON A MEMBER WITH KEPT HAND EDITS IS NOT A PART TO CHECK (#2956 point 4, Q1 A; owner decision pending). The
  // build measures and reads back around the nodes it left: a designer's unbound padding on one member reads as that
  // member's footprint differing from its siblings'. Under Keep and Accept, a miss that names a member this run kept
  // edits on moves to its own line, "not written because the member is hand-edited". A member not finished (its record
  // not written) stays a miss whatever else it holds.
  const handMembers = [...work.members].filter(([name, e]) => (opts.handEdits === 'overwrite' ? edits.found.has(name) : e.keep.size > 0)).map(([name]) => name);
  if (handMembers.length) {
    const named = [...known, ...handMembers];
    const editedMisses: string[] = [];
    out.misses = out.misses.filter((x) => {
      const hit = !x.includes(NOT_RECORDED) && handMembers.some((m) => namesMember(x, m, named));
      if (hit) editedMisses.push(x);
      return !hit;
    });
    if (editedMisses.length) out.editedMisses = editedMisses;
  }
  // A DECLARED FONT FALLBACK IS NOT A MISS (#4068): the face not installed, the plan's fallback written, as the def allows.
  const fb = splitFontFallbacks(out.misses, t.plans);
  out.misses = fb.misses;
  if (fb.fallbacks.length) out.fallbacks = fb.fallbacks;

  // ── VERIFY (a): IDENTITY, OFF THE HOST ─────────────────────────────────────────────────────────────────────
  const now = t.single ? (await liveFor(host, t, p.set)) ?? live
    : (host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as LiveSet[]).find((s) => idOf(s) === setId || (setKey && keyOf(s) === setKey)) ?? live;
  if (keyOf(now) !== setKey || idOf(now) !== setId) out.identity.push(`the set: key ${setKey} → ${keyOf(now)}, id ${setId} → ${idOf(now)}`);
  await recordAgain();
  if (!t.single) toPlanOrder(now, t.plans.map((x) => planComponentName(x)), coordOf);
  const after = new Map(kidsOf(now).map((c) => [coordOf(String(c.name ?? '')), c] as const));
  // EVERY member whose place changed is counted, whether or not the dry run listed it (#2519): a move the dry run
  // could not predict (an update that resizes members re-lays the grid by their new sizes) is never silent.
  {
    const off = new Set((p.sizesOff ?? []).map((x) => moved.get(x.member) ?? x.member));
    const n = [...wasAt].filter(([name, at]) => after.has(name) && !off.has(name) && posOf(after.get(name)) !== at).length;
    if (n) out.moved = n;
  }
  for (const [name, b] of before) {
    const a = after.get(name);
    const meant = edits.found.get(name)?.edits;
    if (!a) { if (!edits.isLeft(name)) out.identity.push(`${name}: no longer in the set`); continue; }
    if (idOf(a) !== b.id || keyOf(a) !== b.key) { out.identity.push(`${name}: replaced (key ${b.key} → ${keyOf(a)}, id ${b.id} → ${idOf(a)})`); continue; }
    if (!b.kids.size) continue;
    const kidsNow = new Map<string, string>();
    childIds(plans.get(name)!.root, a, '.', kidsNow);
    for (const [path, id] of b.kids) {
      if (replaced.has(`${name}\u0000${path}`) || [...(meant?.removed ?? [])].some((k) => path === k || path.startsWith(`${k}/`))) continue;
      const got = kidsNow.get(path);
      if (got === undefined) { if (!replaced.has(`${name}\u0000${path}`)) out.identity.push(`${name}/${path}: gone`); continue; }
      if (got !== id) out.identity.push(`${name}/${path}: replaced (id ${id} → ${got})`);
    }
  }

  // ── VERIFY (b): CONTENT, every updated member against its plan, apart from the hand edits kept ──────────────
  // The set's own SLOT properties, read off it now, for the snapshots' slots (#2649).
  let setDefs: Record<string, unknown> | null = null;
  try { setDefs = t.single ? null : ((now as { componentPropertyDefinitions?: unknown }).componentPropertyDefinitions ?? null) as Record<string, unknown> | null; } catch { setDefs = null; }
  const ports = withSetSlots(await hostPorts(host), setDefs);
  const varById = await varsById(api as unknown as Parameters<typeof varsById>[0]);
  const plannedRx = reactionMap(t.plans.map((x) => planComponentName(x)), t.plans[0]?.pressState);
  // AND EVERY MEMBER THIS RUN ADDED (#2563), read off the host: a planned member in the set now that was not in it
  // before. Its paints are written once, by the build, into a set that is never combined again, so nothing re-resolves
  // them as a fresh build's combine does; a wash the host left at 100% there would otherwise ship unchecked. It keeps
  // no hand edit, so it is held to its whole plan.
  const addedNow = [...after.keys()].filter((name) => !before.has(name) && plans.has(name));
  // #6417: each text shows its property's default, so one the update kept is what it should say.
  const words = new Map(Object.entries((setDefs ?? {}) as Record<string, { type?: string; defaultValue?: unknown }>).flatMap(([k, d]) => {
    const name = k.replace(/#[^#]*$/, '');
    return d.type === 'TEXT' && (theirs.has(name) || p.ownDefaults?.some((x) => x.name === name)) ? [[name, String(d.defaultValue)] as const] : [];
  }));
  for (const name of [...out.updated, ...addedNow]) {
    const a = after.get(name);
    const pl = plans.get(name);
    if (!a || !pl) continue;
    const snap = await snapshotMember(a);
    const keep = work.members.get(name)?.keep ?? new Set<string>();
    const rootName = pl.root.name;
    const rel = (x: string): string => (x === rootName ? '.' : x.startsWith(`${rootName}/`) ? x.slice(rootName.length + 1) : x);
    // Matched by the node's own name (#5498): a single component's is `icon/check`, never its coordinate `name=check`.
    for (const d of diffAnatomy([withWords(pl, words)], [snap as unknown as HostNode], () => hostOf(name), ports)) {
      if (d.field === 'member') continue;
      const at = rel(d.path);
      if ([...keep].some((k) => at === k || at.startsWith(`${k}/`))) continue;
      out.content.push(`${faultAt(name, at)}.${d.field}: ${d.actual} (Prism3 expects ${d.expected})`);
    }
    // A GLYPH'S OWN INK (#5498): the comparison above can't name the vectors Figma's importer made, so a refused ink on an
    // icon would pass. Each vector of a standalone glyph is held to the one color the plan inks it with.
    const ink = pl.root.type === 'GLYPH' ? pl.root.descendantFills : undefined;
    if (ink && !keep.size) for (const v of (snap.children ?? []).filter((c) => c.type === 'VECTOR')) {
      const id = (v.fills as { boundVariables?: { color?: { id?: string } } }[] | undefined)?.[0]?.boundVariables?.color?.id;
      const got = id ? varById.get(id)?.name : undefined;
      if (!got?.endsWith(`/${ink}`)) out.content.push(`${faultAt(name, v.name)}.fills: ${got ?? 'no color variable'} (Prism3 expects ${ink})`);
    }
    // A PAINT THE PLAN DOES NOT GIVE (#2369). `diffAnatomy` reads the paints a plan declares, so a node the plan
    // leaves unpainted is never checked, and a fill a superseded plan gave it would pass. Read here off the live
    // node, by the build's own rule: a frame the plan gives no fill (and no gradient) or no stroke carries none.
    const unpainted = (pn: AnatomyPlan['root'], hn: (LiveNode & { fills?: unknown; strokes?: unknown }) | undefined, at: string): void => {
      if (!hn || pn.type !== 'FRAME' || [...keep].some((k) => at === k || at.startsWith(`${k}/`))) return;
      const shown = (ps: unknown): number => (Array.isArray(ps) ? ps.filter((x) => (x as { visible?: boolean })?.visible !== false).length : 0);
      // A literal paint (`literalPaints`, #2343 PR 5; WalletButton's ground since #3174) is a paint the plan gives too.
      if (!pn.paints?.fills && !pn.gradientFill && !pn.literalPaints?.fills && shown(hn.fills)) out.content.push(`${faultAt(name, at)}.fills: ${shown(hn.fills)} paint(s) (Prism3 expects none)`);
      if (!pn.paints?.strokes && !pn.literalPaints?.strokes && shown(hn.strokes)) out.content.push(`${faultAt(name, at)}.strokes: ${shown(hn.strokes)} paint(s) (Prism3 expects none)`);
      const kids = (hn.children ?? []) as (LiveNode & { fills?: unknown; strokes?: unknown })[];
      for (const c of pn.children ?? []) unpainted(c, kids.find((k) => layerPart(k) === c.name), at === '.' ? c.name : `${at}/${c.name}`);
    };
    unpainted(pl.root, a as LiveNode & { fills?: unknown; strokes?: unknown }, '.');
    for (const f of nestedMemberFaults(pl.root, snap, keep)) out.content.push(`${name}/${nestFaultLine(f)}`);
    // WHAT THE HOST DRAWS (#2379): the paint's stored color and alpha, and a glyph's vectors where they sit, which
    // `diffAnatomy` does not read. The dry run judges a member by the same check (`drawn.ts`).
    for (const f of drawnFaults(a, varById, (part) => [...keep].some((k) => part === k || part.startsWith(`${k}/`)))) out.content.push(faultLine(name, f));
    // ITS REACTIONS (#2466), read off the host with every destination resolved: written from the plan, or kept.
    const want = plannedRx.get(name);
    if (want && snap.reactions && !keep.has(REACTIONS_PATH)) {
      const planned = want.map((r) => plannedRead(name, r));
      if (reactionVerdict(planned, snap.reactions).differs) out.content.push(`${name}/${REACTIONS}: ${reactionsText(snap.reactions)} (Prism3 expects ${reactionsText(planned)})`);
    }
  }
  if (work.restamp.length) await restampMembers(now, work.restamp, plans, out, hostOf);
  return out;
};

/** The re-read after a write (#3177, `rereadAfter`): the pages `nodes` sit on, or every page. */
type Reread = (nodes: readonly unknown[], all?: boolean) => Promise<void>;
/** The canvas furniture's redraw for one set the update acted on (`main.ts`'s `furnishSet`, #2406). `file` is the run's
 *  host (#3177): its lookups are answered from the run's one read of the file. */
export type Furnish = (def: string, set: { id?: unknown }, file: ApplyHost, ours?: ReadonlySet<string>) => Promise<readonly FurnitureOutcome[]>;

/** #4954: the set's furniture as its draw drew it, from what `got` (the draw's outcomes) holds for this set alone. */
const creditDrawn = (o: SetOutcome, got: readonly FurnitureOutcome[]): void => {
  if (!o.furniture) return;
  const { drawn, left } = drawnOfDue(o.furniture, got, o.def);
  o.furniture = drawn;
  if (furnitureDueCount(left)) o.undrawn = left;
};

/**
 * THE PAGE'S SETS, RE-SPACED FROM WHAT IS ON IT NOW (#2542, #2723). The sets this update reads, each blocked when the
 * dry run named a blocker or the apply refused it, laid out by `pageSetMoves`. A set moves by `x` and `y` only, and
 * its own furniture (tagged with its id, `canvas-furniture.ts`) moves with it by the same amount, so labels already
 * drawn keep their place against the members. Returns the names of the sets it moved.
 */
const liveSets = async (host: ApplyHost, targets: readonly UpdateTarget[], preview: UpdatePreview, res: ApplyResult, opts: { ledger?: readonly ComponentRename[] } = {}): Promise<{ name: string; set: LiveSet; blocked: boolean; lead: boolean }[]> => {
  const live: { name: string; set: LiveSet; blocked: boolean; lead: boolean }[] = [];
  for (const t of targets) {
    if (t.single) continue;
    const p = preview.sets.find((s) => s.set === (t.plans[0]?.component ?? t.def));
    const set = p ? await liveFor(host, t, p.set, opts.ledger) : undefined;
    if (!p || !set) continue;
    // #2956: a set whose updates are off holds its place, as a blocked one does.
    live.push({ name: p.set, set, blocked: p.blockers.length > 0 || !!p.updatesOff || res.outcomes.some((o) => o.set === p.set && !!o.refused), lead: !!t.doc });
  }
  live.push(...(pageOldSets(host, targets, live.map((x) => x.set) as never, opts.ledger) as never as typeof live));
  return live;
};
/** The pages those sets are on. */
const livePages = async (...of: Parameters<typeof liveSets>): Promise<{ id?: string; children: readonly unknown[] }[]> =>
  [...new Set((await liveSets(...of)).map((l) => l.set.parent as { id?: string; children: readonly unknown[] } | null))].filter((p) => !!p);
const respaceLive = async (host: ApplyHost, targets: readonly UpdateTarget[], preview: UpdatePreview, res: ApplyResult, opts: { choices?: UpdateChoices; ledger?: readonly ComponentRename[] }, before?: (names: string[]) => Promise<boolean>, snug?: ReadonlySet<string>): Promise<string[]> => {
  const live = await liveSets(host, targets, preview, res, opts);
  const moves = pageSetMoves(live as never, snug);
  if (!moves.size || (before && !await before([...moves.keys()]))) return [];
  const old = new Set(pageOldSets(host, targets, [], opts.ledger).map((x) => x.name));
  const moved: string[] = [];
  for (const { name, set } of live) {
    const m = moves.get(name);
    if (!m) continue;
    const node = set as { x?: number; y?: number; parent?: { children?: readonly unknown[] } | null };
    const dx = m.to.x - Number(node.x ?? 0), dy = m.to.y - Number(node.y ?? 0);
    // Its usage panel too (#846), while it is the live one: a panel kept aside after a hand edit stays where it is.
    // And its live specs sheet, right of them; an "(edited)" one stays put.
    const own = (node.parent?.children ?? []).filter((k) => readTag(k as never)?.set === idOf(set) || (readPanelTag(k as PNode)?.state === 'live' && readPanelTag(k as PNode)?.set === idOf(set))
      || (isLiveSpecPanel(k) && readSpecTag(k)?.set === idOf(set))) as { x?: number; y?: number }[];
    node.x = m.to.x;
    node.y = m.to.y;
    for (const f of own) moveOwn(f as XNode, dx, dy);
    const t = targets.find((x) => (x.plans[0]?.component ?? x.def) === name);
    if (!t && old.has(name)) continue;   // #5629: an old set, which no target writes
    moved.push(name);
    if (!t) { res.rode = [...new Set([...(res.rode ?? []), name])]; continue; }
    let o = res.outcomes.find((x) => x.set === name);
    if (!o) { o = { def: t.def, set: name, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, name), identity: [], content: [], misses: [] }; res.outcomes.push(o); }
    o.setMoved = true;
    // A set whose only work was the move no longer reads as it was previewed: it changed.
    if (o.asPreviewed) delete o.asPreviewed;
  }
  return moved;
};

/**
 * ONE UPDATE SETTLES THE PAGE (owner decision Q358 A). The canvas furniture is redrawn for every set the update acted
 * on (`opts.furnish`), and a redraw can widen a set: its labels are measured as drawn, and #2705's columns grow to the
 * widest label. The re-spacing above ran before that, from the old labels, so the set to the right can now sit closer
 * than `SET_GAP`, its labels under the widened set's. So the re-spacing runs once more, from the furniture as now
 * drawn. It makes room (Q248 A): a set clear at a spacing a designer chose stays. Nothing runs without
 * `opts.furnish`, and nothing after a stop, as above.
 *
 * A REDRAW CAN NARROW A SET TOO (#2734). Labels that shrink leave the set to the right further than `SET_GAP` away, and
 * a wider spacing reads as the designer's. So the sets sitting at exactly `SET_GAP` just before the redraw
 * (`pageSnugSets`) are Prism3's spacing, and the second pass puts them back at exactly `SET_GAP`, nearer or further.
 *
 * A SECOND WRITE NEEDS THE NAMED VERSION TOO (Q7). When the update wrote nothing else, no version was saved yet, so one
 * is saved before the first move; refused or unavailable, the sets stay where they are, and the next dry run lists
 * the moves.
 */
const settle = async (host: ApplyHost, targets: readonly UpdateTarget[], preview: UpdatePreview, res: ApplyResult, opts: { stood?: ReadonlyMap<string, Stood | null>; furnish?: Furnish; choices?: UpdateChoices; ledger?: readonly ComponentRename[]; nameOf?: (def: string) => string | undefined; reread?: Reread; progress?: (p: ApplyProgress) => void; breathe?: () => unknown }): Promise<void> => {
  // #4954: with no draw, nothing due is drawn.
  if (!opts.furnish) { for (const o of res.outcomes) creditDrawn(o, []); return; }
  // #2734: which sets sit at exactly `SET_GAP` now, before a redraw can narrow the labels beside them.
  const snug = pageSnugSets(await liveSets(host, targets, preview, res, opts) as never);
  // #2456: drawing sets an edited panel aside under another name, with a fresh one under its own, so what List item, Banner or Toast
  // waits for is named again after.
  type Out = ApplyResult['outcomes'][number];
  const waits = async (o: Out): Promise<string> => { const t = targets.find((x) => x.def === o.def), set = t && await liveFor(host, t, o.set, opts.ledger); return set ? (await editsHeld(host as unknown as Pick<PanelApi, 'root'>, o.def, set, opts.breathe)).join('; ') : ''; };
  const waited: [Out, string][] = [];
  for (const o of res.outcomes) if (o.refused && waitsOnEdits(targets.find((x) => x.def === o.def))) waited.push([o, await waits(o)]);
  // #6801: the usage sheets that are a set's only work are counted and said as each is drawn: nothing else reports them.
  const sheets = res.outcomes.filter((o) => o.furniture?.panels && !o.off && !o.refused);
  for (const o of res.outcomes) {
    const t = targets.find((x) => x.def === o.def);
    const at = sheets.indexOf(o);
    if (at >= 0 && opts.progress) { opts.progress({ phase: 'draw', item: o.def, done: at, total: sheets.length }); await opts.breathe?.(); }
    // A set this run leaves as it is, its updates off or refused, gets no labels or panel either: the run may have saved no
    // version, and drawing would build the panels' template (#5826).
    if (!t || t.single || o.off || o.refused) { creditDrawn(o, []); continue; }
    const set = await liveFor(host, t, o.set, opts.ledger);
    if (!set) { creditDrawn(o, []); continue; }
    creditDrawn(o, await opts.furnish(o.def, set, host, preview.sets.find((s) => s.set === o.set)?.drawnIds));
    // #3177: the labels and the panel just drawn are on the set's page; the run's next lookup reads that page anew.
    await opts.reread?.([set]);
  }
  for (const [o, was] of waited) if (was) o.refused = o.refused!.replace(was, await waits(o) || was);
  if (res.outcomes.some((o) => o.stopped) || res.halted) return;
  await respaceLive(host, targets, preview, res, opts, async (names) => {
    if (res.version) return true;
    try {
      res.version = (await saveVersion(host, { run: 'update', sets: names.map((set) => ({ set, name: opts.nameOf?.(set) })) })).title;
      return true;
    } catch { return false; }
  }, snug);
  // #5510: then the right-to-left sets below, where a set this run drew now reaches them. Something was written, so the
  // version is saved.
  const pages = res.version ? await livePages(host, targets, preview, res, opts) : [];
  const settled = (p: (typeof pages)[number]): string[] => { const was = opts.stood?.get(String(p.id)); if (was === null) return []; try { return settleRtlAfterUpdate(p, was); } catch { return []; } };
  for (const p of pages) for (const name of settled(p)) {
    const o = res.outcomes.find((x) => x.set === name);
    if (o) { o.setMoved = true; delete o.asPreviewed; } else res.rode = [...new Set([...(res.rode ?? []), name])];
  }
  // #4488: last, the sheets under them, which make way for every set. CAUGHT: a sheet left where it is reads as due.
  for (const p of pages) try { settleSheets(p); } catch { /* the next run moves it */ }
};

/** The sets a run changed, for the publish description: any member write, a merge included (#4091 review nit). */
export const changedSets = (outcomes: readonly SetOutcome[]): string[] =>
  outcomes.filter((o) => !o.refused && (o.updated.length || o.added || o.renamed || o.deprecated.length || o.merged?.length || o.combined || o.sizesRemoved || o.described)).map((o) => o.set);

/**
 * THE ABOUT FRAME AND THE PUBLISH DESCRIPTION (#2858), once a run has written: `res.version` is set by whichever path
 * saved the named version first, the apply's or `settle`'s re-spacing. The frame is redrawn last, so its date is the
 * run's; a run that stopped in a set leaves it, and the next run finishes the sets and draws it. A host write refused
 * here is named, never thrown: the sets are already written. The description's first sentence is "Prism3 updated <sets>.",
 * naming the sets the run changed; only a run that changed no set falls back to the version's title (#2914).
 */
const localDate = (d: Date = new Date()): string => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-');
const finishAbout = async (host: ApplyHost, api: ComponentsApi, preview: UpdatePreview, res: ApplyResult, today: string | undefined): Promise<void> => {
  if (!res.version && !res.aboutOnly) return;
  // THE LIBRARY COVER (#2859) first, so a cover drawn now is the thumbnail the About frame is placed beside. An edited
  // cover only has its version text set; a refused write is named, never thrown.
  if (preview.cover && !res.outcomes.some((o) => o.stopped) && !res.halted) {
    try {
      res.cover = await drawCover(api as unknown as CoverApi, host.root as CoverRoot);
    } catch (e) {
      res.cover = { did: 'none', skipped: `not updated, Figma refused the write (${failureDetail(e)})`, fontMisses: [], refused: true };
    }
  }
  // A run whose only work is the cover (#2859) leaves a current About frame as it is: no set changed, so its date and
  // its words have nothing new to say.
  const coverOnly = !!res.aboutOnly && !aboutIsWork(preview.about);
  if (preview.about && !coverOnly && !res.outcomes.some((o) => o.stopped) && !res.halted) {
    try {
      res.about = await drawAbout(api as unknown as AboutApi, host.root as AboutRoot, { updated: today ?? localDate() });
    } catch (e) {
      res.about = { drawn: false, skipped: `Figma refused the write (${failureDetail(e)})`, fontMisses: [], refused: true };
    }
  }
  // With no version, no set changed: the library has nothing new to publish, and the description has no title.
  if (!res.version) return;
  const changed = changedSets(res.outcomes);
  res.publish = publishDescription({
    title: res.version, sets: changed, from: res.about?.from ?? (preview.about?.state === 'stale' ? preview.about.from.engine : null),
    // #2882 (owner decision A): each set's range starts at its own members' stamps, as the check read them.
    stampedBy: Object.fromEntries(preview.sets.filter((s) => changed.includes(s.set) && s.engines).map((s) => [s.set, s.engines!])),
    consumerBreaks: res.outcomes.reduce((k, o) => k + (o.breaking?.filter(breaksConsumers).length ?? 0), 0),   // #3711 (Q-UF1 A): a retired member is not breaking
  });
};

/**
 * `update-components` with `confirm: true`: the update, applied, over the targets the dry run checked.
 * `host` reads the file as the dry run does; `api` is the executor's port. Both are `figma` in the plugin.
 */
export const applyUpdate = async (
  file: ApplyHost,
  fileApi: ComponentsApi,
  targets: readonly UpdateTarget[],
  previewHash: string,
  /** `ledger` is the engine's `COMPONENT_RENAMES` unless a test passes its own. */
  options: { descriptionOf?: (def: string) => string | undefined; descriptionForOf?: (def: string) => ((componentName: string) => string | undefined) | undefined; nameOf?: (def: string) => string | undefined; breathe?: () => Promise<void>; yieldTo?: (ms?: number) => Promise<void>; ledger?: readonly ComponentRename[]; choices?: UpdateChoices; furnish?: Furnish;
    /** The run's date for the About frame, `YYYY-MM-DD`; today where the person is (#6819), unless a test passes its own. */
    today?: string;
    /** #3170: members per executor chunk, passed through to the build's pass (`ComponentApplyOptions.chunk`). */
    chunk?: number;
    /** #6595: how a set's variants being read again and marked hand the thread back. The plugin gives the same pace as `yieldTo`, so
     *  reading, marking and writing never add up to a longer stretch. Absent, as the run's reads do. */
    marking?: () => Promise<void>;
    /** #3170: told at the check, at every set boundary, and when the sets are done (`ApplyProgress`). Synchronous. */
    progress?: (p: ApplyProgress) => void;
    /** #3170 Q3170.4 A: read before the first write and at every set boundary after the first set; true stops the run
     *  there. A set is never stopped inside. */
    stop?: () => boolean;
    /** #4100: the names this brand may retire (`retireNames`), which `choices.retire` is held to. */
    retireNames?: ReadonlySet<string>;
    /** #5622: whether a check gave this hash. Absent, every mismatch reads as the file having changed. */
    issued?: (previewHash: string) => boolean;
    /** #7012: what the run's checks found of each value without its variable (`previewUpdate`). */
    judged?: Judged } = {},
): Promise<ApplyResult> => {
  options.progress?.({ phase: 'check', item: null, done: 0, total: targets.length });
  // #3177: ONE READ OF THE FILE FOR THE RUN, a page per turn, shared by the dry run below, every set's lookups and the
  // executor's (`api`, the same root when it is the same file, as `figma` is both in the plugin). After each write the
  // pages it touched are read again (`reread`), so a lookup after it sees what it added.
  const host = await runHost(file, options.breathe);
  const api = (fileApi as { root?: unknown }).root === file.root ? withRoot(fileApi, host.root) : await runHost(fileApi as ComponentsApi & { root: object }, options.breathe);
  const reread: Reread = async (nodes, all) => {
    await rereadAfter(host.root, nodes, all);
    if ((api as { root?: unknown }).root !== host.root) await rereadAfter((api as { root?: unknown }).root, nodes, all);
  };
  const stood = new Map<string, Stood | null>();
  const opts = { ...options, reread, stood };
  const views = new Map<SetPreview, HostSetView>();
  // #6824: a set that isn't as its check read it waits by itself, and the check is made again without it, so what counted on it waits too.
  const seen = opts.choices?.seen, changed = new Map<string, Reason>(), differs = new Set<string>();
  let preview: UpdatePreview;
  for (;;) {
    preview = await previewUpdate(host, targets, opts.breathe, opts.ledger, undefined, undefined, undefined, (p, view) => views.set(p, { ...view, definitions: view.definitions && JSON.parse(JSON.stringify(view.definitions)) }), changed, opts.judged);
    const sets = preview.sets, was = changed.size;
    if (seen) for (const t of targets) {
      const p = sets.find((s) => s.set === (t.plans[0]?.component ?? t.def)), then = seen[t.def];
      if (p && (then?.[0] !== p.previewHash || then[1] !== drawnOf(p))) differs.add(t.def);
      if (!p || p.updatesOff || changed.has(t.def)) continue;
      // One that can't be updated has nothing due around it, so only its own content is compared: its line gives the real reason.
      if (!then || then[0] !== p.previewHash || (!p.blockers.length && then[1] !== drawnOf(p))) changed.set(t.def, WHY.changed(then?.[2] ? editedSince(p, then[2]) : []));
      // #7086: as the check read it, but that check came after the person's, and lists breaks theirs didn't.
      else if (opts.choices?.more?.includes(t.def)) changed.set(t.def, WHY.breaksMore());
    }
    if (changed.size === was) break;
  }
  const res: ApplyResult = { outcomes: [], missing: preview.missing, refused: preview.refused };
  if (seen ? !previewHash.endsWith(fileHashOf(preview)) : previewHashOf(preview) !== previewHash) {
    res.refusedAll = staleRefusal(previewHash, options.issued);
    res.declined = true;
    return res;
  }
  // #6917: worked out again from what this run leaves, since the choices made for the sets decide it.
  for (const p of preview.sets) delete p.needs;
  // #5415: a held Cover row: the check still lists the cover, so the hash above holds, and this run leaves it.
  if (opts.choices?.holdCover) delete preview.cover;
  // #5510: what lies over each page's right-to-left row before anything is written, which the row isn't moved off.
  // #6758: a page that can't be read has none, so its row is left where it is.
  for (const p of await livePages(host, targets, preview, res, opts)) { let was: Stood | null; try { was = stoodOver(p); } catch { was = null; } stood.set(String(p.id), was); }
  // PREFLIGHT EVERY SET, before anything is written anywhere.
  const ordered = nestedFirst(targets);
  const ready: { t: UpdateTarget; p: SetPreview; live: LiveSet; stampOnly?: boolean; carryOnly?: boolean; descOnly?: boolean }[] = [];
  const furnishing: (SetPreview & { def: string })[] = [];
  // #5896: every set of the run with the choice made for it, so a set waits for one it is used in only where that one is left.
  const goers: Goer[] = [], refusedDefs = new Set([...preview.refused.map((x) => x.def), ...(opts.choices?.blocked ?? [])]);
  for (const t of ordered) {
    const p = t.single ? undefined : preview.sets.find((s) => s.set === (t.plans[0]?.component ?? t.def)), set = p && await liveFor(host, t, p.set, opts.ledger);
    const bare = p && noRecordFor(opts.choices, p.set);
    if (p && set) goers.push({ p, set, overwrite: choiceFor(opts.choices, p.set) === 'overwrite', ...(bare && bare !== 'wait' ? { bare } : {}) });
  }
  const heldNow = holders(goers, refusedDefs, opts.ledger);
  for (const t of ordered) {
    const p = preview.sets.find((s) => s.set === (t.plans[0]?.component ?? t.def));
    const live = p ? await liveFor(host, t, p.set, opts.ledger) : undefined;
    if (!p || !live) continue;
    const liveId = idOf(live);
    if (liveId) (res.ids ??= {})[p.set] = liveId;
    // UPDATES OFF (#2956, skip-and-report): left as it is, whatever its plan or its blockers say, and reported calmly.
    // Nothing on it is written, so every hand edit on it stays where the designer left it.
    if (p.updatesOff) { res.outcomes.push({ def: t.def, set: p.set, off: p.updatesOff, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] }); continue; }
    const own = [noRecordFor(opts.choices, p.set) === 'wait' ? uncheckedLine(p) : '', choiceFor(opts.choices, p.set) === 'overwrite' ? '' : waitsFor(p.merges)].filter(Boolean).join('. ');
    const goer = p.merges && goers.find((g) => g.p === p);
    const why = preflight(p) ?? ([own, staysFor(p.stay), goer ? waitsWith((await heldNow(goer)).by) : ''].filter(Boolean).join('. ') || null);
    if (why) { res.outcomes.push({ def: t.def, set: p.set, refused: why, waits: true, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] }); continue; }
    // Nothing for the build's pass to do. `noBaseline` counts (#2364): a set whose members all lack a record reads no
    // `update`, and was called already up to date. A member from an earlier plugin (`revisionUnknown`) does not (#2379):
    // it takes only the current stamp, so a set of nothing else is stamped and never built over.
    // Members to move into the grid (#2188 Q173) are work: the build's pass re-lays the grid and rewrites no member.
    const nothing = p.counts.update + p.counts.handEdited + p.counts.noBaseline + p.counts.add + p.counts.drop + p.counts.rename + (p.counts.move ?? 0) + (p.counts.sizesOff ?? 0) + (p.restored?.length ?? 0) === 0
      && Object.values(p.properties).every((l) => l.length === 0) && !p.setRename;
    // #5629: a set whose only work is on its old sets (a run stopped before it reached them) writes no member of its own.
    if (nothing && p.combine) { ready.push({ t, p, live, carryOnly: true }); continue; }
    // #3762: a set whose only work is a slot carry an earlier run kept (closed after the set's write, before its fill)
    // writes no member: its fills run alone.
    if (nothing && carryDue(p)) { ready.push({ t, p, live, carryOnly: true }); continue; }
    if (nothing && p.counts.revisionUnknown) { ready.push({ t, p, live, stampOnly: true }); continue; }
    // #2865: a set whose only other work is its description writes no member: the description alone is written.
    if (nothing && p.description) { ready.push({ t, p, live, descOnly: true }); continue; }
    // A set whose only work is its canvas furniture (#2803) touches no member: it takes an outcome naming the furniture,
    // which `settle` draws through `opts.furnish` once the apply is done, and the named version below covers it.
    if (nothing && furnitureDueCount(p.furniture)) {
      res.outcomes.push({ def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [], furniture: p.furniture });
      furnishing.push({ ...p, def: t.def });
      continue;
    }
    if (nothing) {
      // A set left alone must not leave a difference the dry run named: each is a failure of this set, by name,
      // the way verify's content check names a field an applied member still holds. Never "already up to date".
      const left = p.changes.filter((c) => c.field !== 'stamp').map((c) => `${c.sample[0] ?? p.set}/${c.part}.${c.field}: ${c.from} (Prism3 expects ${c.to})`);
      res.outcomes.push({ def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: left, misses: [], asPreviewed: { line: previewLine(p), upToDate: setUpToDate(p) } });
      continue;
    }
    ready.push({ t, p, live });
  }
  // #5890: every variant this run may write, as its check read it. Kept as hashes, so the read itself can go.
  const checked = new Map<SetPreview, Pick<SinceCheck, 'members' | 'marks' | 'definitions'>>();
  for (const { p, stampOnly, carryOnly, descOnly } of ready) {
    const v = views.get(p);
    if (!v || stampOnly || carryOnly || descOnly) continue;
    const at = new Map(v.members.map((m) => [m.name, m.live?.()] as const));
    // #7162: and on every layer of a variant with no record, whose edits the check can't list. A choice to replace it was made over all of it.
    const layers = (x: LiveNode): LiveNode[] => [x, ...(x.type === 'INSTANCE' ? [] : kidsOf(x).flatMap(layers))];
    const marks = new Map([...p.handEdits.map((h) => layerAt(at.get(h.member), h.path)), ...uncheckedIn(p).flatMap((name) => { const x = at.get(name) as LiveNode | undefined; return x ? layers(x) : []; })]
      .flatMap((x) => { const said = x ? marksSaid(x) : ''; return said ? [[String((x as { id?: unknown }).id), said] as const] : []; }));
    checked.set(p, { marks, members: new Map(v.members.map((m) => [m.id, asRead(m.name, m.snap)] as const)), definitions: v.definitions });
    await opts.breathe?.();
  }
  views.clear();
  const renamed = new Map<string, string>();
  /** #5896: which sets keep one from merging, asked again right before it does: a variant edited since the check isn't rewritten. */
  const around = async (p: SetPreview): ReturnType<ReturnType<typeof holders>> => {
    const now = goers.map((g): Goer => {
      const r = ready.find((x) => x.p === g.p), since = checked.get(g.p);
      return !r || !since ? g : { ...g, changed: async (c) => {
        const mg = g.p.merges?.find((x) => x.member === (c as LiveNode).name), into = mg && kidsOf(r.live).find((x) => x.name === mg.into), was = since.members.get(idOf(c));
        return mg ? !!into && ownSince(r.t, mg, c, into, { ...since, renamed }, opts.ledger) : !was || !!changedSince(was, await snapshotMember(c), renamed);
      } };
    });
    // A component with no set (Spinner) merges only onto the same drawing at the same size, so nothing that uses one changes.
    const row = now.find((g) => g.p === p);
    return row ? holders(now, refusedDefs, opts.ledger)(row) : { by: [], frees: [], loose: [] };
  };
  // #3803: A KEPT CARRY THIS VERSION CAN'T READ, on a set with no write to clear it. A set the build writes clears it
  // there (#3796 review B2); a set with nothing else to do kept it, so the dry run named it on every check. It is cleared
  // here, for every set given that reaches no write and was not refused, after any named version and never on a stop
  // before the first write. Clearing it alone saves no version: the entry was already ignored, and nothing a designer
  // sees changes, as an About frame alone saves none (Q498 B).
  const unread = preview.sets.flatMap((p) => {
    const r = ready.find((x) => x.p === p);
    if (r || !p.carryUnreadable?.length || res.outcomes.some((o) => o.set === p.set && o.refused)) return [];
    const t = targets.find((x) => (x.plans[0]?.component ?? x.def) === p.set);
    return t ? [{ t, p }] : [];
  });
  const clearUnread = async (): Promise<void> => {
    for (const { t, p } of unread) {
      const live = await liveFor(host, t, p.set, opts.ledger);
      if (live) for (const k of p.carryUnreadable ?? []) if (readCarry(live, k).unreadable) keepCarry(live, k, null);
    }
  };
  // A set whose only work is its move on the page (#2542) is work too: the version is saved and the move made.
  const moving = preview.sets.filter((p) => p.setMove && !p.blockers.length);
  // THE PAGE ORDER (#2568) is work of its own: a file whose sets are all up to date can still have pages to reorder.
  const reorder = !!preview.pages?.length && typeof host.root.insertChild === 'function' && !!host.root.children;
  // THE PAGE CANVAS (#6692) is work of its own the same way.
  const painting = !!preview.canvas?.length && !!host.root.children;
  // THE SETS ON A FORMER PAGE (#2989) are work of their own too, on a host that can make and move pages.
  // #6824: A PAGE MOVE IS MADE ONLY IF THE CHECK LISTED IT, AND ITS OWNER IS STILL WHAT THE CHECK READ. Any other set stays, whatever the
  // reason: refused, waiting, its updates turned off, or not as it was read. `stays` is the one list of those, and `stillAsRead` adds to it
  // right before the move. A set outside the run is held by the file's half of the hash.
  const stays = new Set([...refusedDefs, ...differs, ...res.outcomes.filter((o) => o.refused).map((o) => o.def)]);
  const movable = (): PageMove[] => (preview.pageMoves ?? []).filter((m) => !stays.has(moveOwner(m.set, opts.ledger)));
  const stillAsRead = async (): Promise<void> => {
    const owners = targets.filter((t) => movable().some((m) => moveOwner(m.set, opts.ledger) === t.def));
    if (!owners.length) return;
    await reread([], true);
    const now = await previewUpdate(host, owners, opts.breathe, opts.ledger, undefined, undefined, undefined, undefined, undefined, opts.judged);   // a set's hash says whether its updates are off, too
    for (const t of owners) {
      const [was, is] = [preview, now].map((r) => r.sets.find((s) => s.set === (t.plans[0]?.component ?? t.def)));
      if (!was || !is || is.previewHash !== was.previewHash || is.place !== was.place) stays.add(t.def);
    }
  };
  const relocating = movable();
  const relocate = !!relocating.length && !!host.root.children && typeof (host as unknown as { createPage?: unknown }).createPage === 'function'
    && typeof (host as unknown as { loadAllPagesAsync?: unknown }).loadAllPagesAsync === 'function';
  // THE STYLE-GUIDE TABLES ON A FORMER PAGE (#3171) too, on a host that can load its pages.
  const retable = !!preview.tableMoves?.length && !!host.root.children && typeof (host as unknown as { loadAllPagesAsync?: unknown }).loadAllPagesAsync === 'function';
  // THE ABOUT FRAME (#2858) is work of its own when it is missing or drawn for another engine.
  // …and the library cover (#2859), when it is missing or behind.
  // THE BLOCK HEADERS (#3172) are work of their own too, on a host that can search the file and load a font.
  const headering = !!preview.blockHeaders?.length && !!host.root.children && typeof host.loadFontAsync === 'function';
  const about = aboutIsWork(preview.about) || coverIsWork(preview.cover);
  // THE ICONS TICKED FOR REMOVAL (#4100) are work of their own: the version below is saved before any is removed.
  const retiring = !!opts.choices?.retire?.length;
  if (!ready.length && !moving.length && !reorder && !painting && !relocate && !retable && !headering && !furnishing.length && !about && !retiring) { await clearUnread(); await settle(host, targets, preview, res, opts); await finishAbout(host, api, preview, res, opts.today); return res; }
  // THE ABOUT FRAME ALONE SAVES NO VERSION (owner decision Q498 B): no set changes, so Q7's way back has nothing to
  // cover. `settle` still saves one before any re-spacing it finds, as for any other second write.
  if (!ready.length && !moving.length && !reorder && !painting && !relocate && !retable && !headering && !furnishing.length && !retiring) {
    res.aboutOnly = true;
    await clearUnread();
    // #6714: the cover step (no targets) reads no Stop from here on, so it says it is finishing, as a run over sets does.
    if (!targets.length) opts.progress?.({ phase: 'finish', item: null, done: 0, total: 0 });
    if (host.root.children) setPageCanvas(host.root.children, []);   // #6692: marks the pages, colors none
    await settle(host, targets, preview, res, opts);
    if (res.version) delete res.aboutOnly;
    await finishAbout(host, api, preview, res, opts.today);
    return res;
  }
  // #3170 Q3170.4 A: STOPPED BEFORE THE FIRST WRITE, during the check. Nothing is written, no version saved.
  const halt = (done: number): void => {
    const left = [...ready.slice(done).map((x) => x.p.set), ...furnishing.map((p) => p.set)];
    const leftDefs = [...ready.slice(done).map((x) => x.t.def), ...furnishing.map((p) => p.def)];
    // A set whose only work was its furniture is drawn in `settle`, after the sets: stopped, it is left as it is too.
    res.outcomes = res.outcomes.filter((o) => !furnishing.some((p) => p.set === o.set));
    res.halted = { after: done ? ready[done - 1].p.set : null, done, total: ready.length, given: targets.length, left, leftDefs };
    opts.progress?.({ phase: 'finish', item: null, done, total: ready.length });
  };
  if (opts.stop?.()) { halt(0); return res; }
  // A NAMED VERSION, ONCE, BEFORE THE FIRST WRITE (Q7), for all of it: the sets updated or moved, then the page order.
  // Refused or unavailable, nothing is written.
  const setIds = [...new Set([...ready.map((x) => x.p.set), ...moving.map((p) => p.set), ...furnishing.map((p) => p.set), ...(relocate ? relocating.map((m) => m.set) : [])])];
  try {
    // #6801: only usage sheets to draw: the version says that, not that sets were updated.
    const usage = !ready.length && !moving.length && !reorder && !painting && !relocate && !retable && !headering && !retiring && !!furnishing.length
      && furnishing.every((p) => !!p.furniture?.panels && !p.furniture.labels && !p.furniture.backdrops && !p.furniture.clear && !p.furniture.hide);
    res.version = (await saveVersion(host, { run: 'update', usage, sets: setIds.map((set) => ({ set, name: opts.nameOf?.(set) })), pageOrder: reorder, canvas: painting, about: aboutIsWork(preview.about), cover: coverIsWork(preview.cover), pageMoves: relocate, headers: headering })).title;
  } catch (err) {
    res.refusedAll = `the named version could not be saved (${failureDetail(err)}), so nothing was written`;
    return res;
  }
  // #6014: Figma can take a while to save it, so a Stop pressed then is heard here, still before the first write.
  if (opts.stop?.()) { halt(0); return res; }
  const reported: (() => void)[] = [];   // #5106: the kept entries to narrow once this run has its verdict to give
  // #3697 L1: A THROW FROM HERE ON KEEPS WHAT WAS DONE. A throw outside a set's own write (a slot fill, a re-read, the
  // re-spacing) used to leave this function with nothing, so the caller wrote no ledger for the sets already updated and
  // the verdict was one "update failed" line. Now the run's result so far is returned, with `failed` saying why it ended.
  try {
  await clearUnread();
  // First, before the sets: moving a page rewrites nothing on it, and a stop in a set below leaves the order done.
  if (reorder) {
    const root = host.root;
    const done = reorderPages({ root: { get children() { return root.children ?? []; }, insertChild: (i, p) => root.insertChild!(i, p) } });
    if (done.length) res.reordered = done;
  }
  // Run whether or not a page is due (#6692): the first update that writes marks each page, so a later color is a person's.
  if (host.root.children) {
    const done = setPageCanvas(host.root.children, preview.canvas ?? []);
    if (done.set.length) res.canvas = done.set;
    if (done.refused.length) res.canvasRefused = done.refused;
  }
  // THE SETS ON A FORMER PAGE MOVE NEXT (#2989), before any set is written, so each set below is updated, furnished and
  // re-spaced on the page it now belongs on. Moved, never rebuilt: every id, instance and hand edit comes with it.
  if (relocate) {
    const pages = host as unknown as Parameters<typeof relocateSets>[0];
    await pages.loadAllPagesAsync();
    await stillAsRead();
    const r = await relocateSets(pages, onlyMoving(movable(), pageMovesDue(pages.root.children)));
    if (r.moved.length) res.relocated = r.moved;
    if (r.emptied.length) res.emptied = r.emptied;
    // #3177: sets moved between pages, and pages made: the whole file is read again, a page per turn.
    if (r.moved.length || r.emptied.length) await reread([], true);
  }
  // …and the style-guide tables (#3171), the same function the style-guide run calls (Q3171.7 A).
  if (retable) {
    const t = await relocateTables(host as unknown as Parameters<typeof relocateTables>[0]);
    if (t.moved.length) res.relocatedTables = t.moved;
    if (t.unplaced.length) res.unplacedTables = t.unplaced;
  }
  // A MOVED BLOCK'S HEADER GOES WITH IT, and a block with none gets one (#3172), before any set is written: the header is
  // placed over the block where the move left it. Read again here, from the file as the move left it.
  if (headering) {
    const h = await placeBlockHeaders(host as unknown as BlockHeaderApi);
    const done = h.placed.filter((p) => p.outcome.status === 'placed' || (p.from && p.outcome.status === 'present'));
    if (done.length) res.headers = done.map(({ outcome: _o, ...d }) => d);
    // Once each (#5391): a former page left holding only its header is named by the move, and again once that header goes.
    if (h.emptied.length) res.emptied = [...new Set([...(res.emptied ?? []), ...h.emptied])];
  }
  noteLists(host.root as unknown as Root);   // #5929: before the icon set gains any
  // AN EARLIER RECORD, UPGRADED BEFORE THE FIRST SET IS WRITTEN (#5389, `upgradeRecord`): on every member of every set
  // the check read, but one it leaves off (updates off) or refuses, each path proven as recorded is stored in the current
  // format. Here, before the sets, because a nested set written below moves what an instance of it reads through: after
  // that, an earlier record's whole hash can no longer prove the instance unedited, and it reads as a hand edit on every
  // check after. A path not proven keeps its record exactly, so a real edit is still reported.
  for (const p of preview.sets) {
    if (p.updatesOff || p.blockers.length) continue;
    const t = targets.find((x) => (x.plans[0]?.component ?? x.def) === p.set);
    const live = t ? await liveFor(host, t, p.set, opts.ledger) : undefined;
    if (!live) continue;
    noteDefaults(live, t!.plans);   // #6417
    // #5984: and the links Prism3 added after a record was written, while the plan still makes them.
    if (p.lateLinks) await recordLateLinks(t!.def, live, t!.plans, opts.ledger);
    // #4100: before any icon gets a new record.
    if (p.set === 'icon' && ready.some((r) => r.p === p && !r.stampOnly && !r.descOnly)) await holdUnproven(kidsOf(live), choiceFor(opts.choices, p.set) !== 'keep', noRecordFor(opts.choices, p.set) !== 'skip');
    // #6969: and which edits an up-to-date variant's record holds as built, while the others still show it.
    for (const x of p.recorded ?? []) {
      const m = kidsOf(live).find((c) => namesFor(t!).coordOf(String(c.name ?? '')) === x.member);
      if (m) noteAccepted(m, x.paths);
    }
    for (const m of kidsOf(live)) {
      // A copy carries the record of the member it was copied from (#2300): only a member's own record is upgraded.
      const rec = readBaseline(m);
      if (!rec || (rec.id && rec.id !== idOf(m)) || !needsUpgrade(rec)) continue;
      if ((await writeUpgrade(m)).length) res.upgraded = (res.upgraded ?? 0) + 1;
    }
    // #4097 (Q4097 A): a usage or spec panel of the set that reads unedited is recorded again in the current print form,
    // so an older print stops reading "(edited)" at the next change. The same pass, the same place: before any set is written.
    const again = (await rerecordDocPanels(live as unknown as PNode)) + (await rerecordSpecPanels(live as unknown as PNode));
    if (again) res.rerecorded = (res.rerecorded ?? 0) + again;
  }
  // #2456: every usage panel holds List items, wherever it is, so each is read before List item is written.
  // An edit made since the check, on anything that shows one, holds List item, Banner or Toast here as it does there (`item-edits.ts`).
  for (const at of ready.filter(({ t }) => waitsOnEdits(t))) {
    const { t, p } = at, panels = host as unknown as Pick<PanelApi, 'root'>, held = await editsHeld(panels, p.set, at.live, opts.breathe);
    if (!held.length) { if (p.set === 'list-item') await recordBarePrints(panels, opts.breathe); }
    else {
      ready.splice(ready.indexOf(at), 1);
      res.outcomes.push({ def: t.def, set: p.set, refused: held.join('; '), waits: true, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] });
    }
  }
  // #6851: a merge moves placed instances, so each with something set on it is tried on a copy first, for every set before any is written:
  // a set that waits then holds the ones it nests, as one the check knew of does (`holders`).
  for (const at of ready.filter(({ p, stampOnly, carryOnly, descOnly }) => p.merges?.length && !stampOnly && !carryOnly && !descOnly)) {
    const l = await cantMove(mergesIn(at.t, at.p, (await liveFor(host, at.t, at.p.set, opts.ledger)) ?? at.live).map(({ gone, into }) => ({ from: gone as OldMember, to: into as OldMember })), true, opts.breathe);
    if (!l.length) continue;
    at.p.stay = l.map(saidInstance);
    ready.splice(ready.indexOf(at), 1);
    res.outcomes.push({ def: at.t.def, set: at.p.set, refused: staysFor(at.p.stay), waits: true, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, at.p.set), identity: [], content: [], misses: [] });
  }
  // #6917: A SET DRAWN ON ONE THIS RUN LEAVES WAITS WITH IT, before any set is written and again at each set's turn: written now, it would nest what isn't
  // there yet, and its placed copies would show the wrong words.
  const needsNow = ({ t, p }: { t: UpdateTarget; p: SetPreview }): string[] => {
    const names = res.outcomes.filter((o) => o.refused && o.set !== p.set).filter((o) => { const g = goers.find((x) => x.p.set === o.set); return !!g && nestLacks(t.plans, g.set, o.set); }).map((o) => o.set);
    if (names.length) p.needs = names;
    return names;
  };
  const waitsOnNested = (at: { t: UpdateTarget; p: SetPreview }): boolean => {
    const { t, p } = at, names = needsNow(at);
    if (!names.length) return false;
    res.outcomes.push({ def: t.def, set: p.set, refused: needsLine(names), waits: true, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] });
    return true;
  };
  for (const at of [...ready]) if (!at.stampOnly && !at.carryOnly && !at.descOnly && waitsOnNested(at)) ready.splice(ready.indexOf(at), 1);
  // #5892: a carry loads the fonts of what it writes, each face once a run. The line for an instance Figma refused ends
  // with where its content is now, which only the save after the fill knows.
  const loadFont = (host as { loadFontAsync?(f: { family: string; style: string }): Promise<unknown> }).loadFontAsync;
  const faces = facesOf(loadFont && ((f) => loadFont.call(host, f)));
  const tellSaved = (c: { refused: string[] }, u: CarryUnkept | null): CarryUnkept | null => { c.refused = c.refused.map((l) => `${l} ${savedLine(u)}`); return u; };
  // #6014: a Stop pressed during those moves is heard here, so no set is written and, in `settle`, no labels drawn.
  if (opts.stop?.()) {
    halt(0);
    if (res.reordered || res.canvas || res.relocated || res.emptied || res.relocatedTables || res.headers || res.upgraded || res.rerecorded) res.halted!.moved = true;
  }
  for (const [i, { t, p, live, stampOnly, carryOnly, descOnly }] of ready.entries()) {
    if (res.halted) break;
    // #3170 Q3170.4 A: "Stop after <set>" is read at each boundary, so the set before it is finished and this one untouched.
    if (i > 0 && opts.stop?.()) { halt(i); break; }
    opts.progress?.({ phase: 'work', item: t.def, done: i, total: ready.length });
    // Q3170.5 A: a reported run hands the thread back at every set boundary, so the panel repaints with the reading.
    if (opts.progress) await opts.breathe?.();
    // #6595: a Stop pressed in the last stretch of the set before is heard in that hand-back, so it is asked for again.
    if (i > 0 && opts.stop?.()) { halt(i); break; }
    // Re-read: a nested set updated just before this one changed what this one's instances point at.
    const fresh = (await liveFor(host, t, p.set, opts.ledger)) ?? live;
    if (stampOnly) {
      const o: SetOutcome = { def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] };
      const w = plan(p, choiceFor(opts.choices, p.set), noRecordFor(opts.choices, p.set));
      await restampMembers(fresh, w.restamp, new Map(t.plans.map((x) => [planComponentName(x), x] as const)), o, namesFor(t).hostOf);
      if (p.furniture) o.furniture = p.furniture;
      describe(fresh, t, p, o);
      res.outcomes.push(o);
      continue;
    }
    if (descOnly) {
      const o: SetOutcome = { def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] };
      if (p.furniture) o.furniture = p.furniture;
      describe(fresh, t, p, o);
      res.outcomes.push(o);
      continue;
    }
    // REPEATING ROWS INTO A SLOT (#2649): the placed instances are read BEFORE the set changes under them, the same read
    // the dry run listed (its hash checked above), and filled after.
    // #3762: a row's component is looked up by id when its instance comes from a capture an earlier run kept.
    const lookup = (host as { getNodeByIdAsync?(id: string): Promise<unknown> }).getNodeByIdAsync;
    const mig = p.slotMigration ? await slotMigrationFor(t, fresh as unknown as MigNode, opts.ledger, opts.breathe, lookup ? async (id) => (await lookup.call(host, id)) as MigNode | null : undefined) : null;
    // #3225: a slot whose plain text moves out to a TEXT property, read the same way, before the set changes.
    const tmig = p.slotTextMigration ? await slotTextMigrationFor(t, fresh as unknown as TextMigNode, opts.ledger, opts.breathe) : null;
    // #5094: a nested instance's text that moves onto the set's own TEXT property, read the same way, before the set changes.
    const nmig = p.nestTextCarry ? await nestTextCarryFor(t, fresh as unknown as NestNode, opts.ledger, opts.breathe) : null;
    // #3761, #3762: THE CAPTURE IS KEPT ON THE SET BEFORE THE SET IS WRITTEN, so a close or a stop that keeps the fill
    // from reaching an instance leaves its content for the next run to fill (`slot-carry.ts`). Narrowed after each fill.
    // #3796 review B1: a keep that is too large or refused never stops the run: that set carries in memory, as before.
    const own = (m: { instances: { id: string; nested?: true }[] }): Set<string> => new Set(m.instances.filter((c) => !c.nested).map((c) => c.id));
    const unkept: CarryUnkept[] = [];
    const note = (u: CarryUnkept | null): void => { if (u && !unkept.some((x) => x.kind === u.kind)) unkept.push(u); };
    if (mig) note(keepCarry(fresh, 'rows', mig.migration, own(mig.migration)));
    if (tmig) note(keepCarry(fresh, 'text', tmig.migration, own(tmig.migration)));
    // #5106: an item with nothing to carry but something lost (its menu arrow) is kept too, so a close still names it on
    // the next run. Should that not fit, the labels are kept without it: a label is content, the arrow only a report.
    const nestIds = (labeled: boolean): string[] => (nmig?.carry.instances ?? []).filter((c) => !c.owned && toWrite(c) === labeled).map((c) => c.id);
    if (nmig) {
      const u = keepCarry(fresh, 'nest', nmig.carry, new Set([...nestIds(true), ...nestIds(false)]));
      note(u);
      if (u) keepCarry(fresh, 'nest', nmig.carry, new Set([...nestIds(true), ...(keptCarry(fresh, 'nest')?.instances ?? []).map((c) => c.id)]));
    }
    // #3796 review B2: an entry this version can't read, with nothing of its kind to carry, is cleared by this write.
    for (const k of ['rows', 'text', 'nest'] as CarryKind[]) if (!(k === 'rows' ? mig : k === 'text' ? tmig : nmig) && readCarry(fresh, k).unreadable) keepCarry(fresh, k, null);
    // #5891: however the set's write ends, the members it leaves unfinished are recorded as they stand, and a finished one's
    // record is cleared.
    const marked: unknown[] = [];
    const edits = createRunEdits(checked.get(p)?.marks), removed: Removed = new Map();
    // #5890: an instance whose content this update carries over can be worked on before its variant's turn, which would drop
    // what was typed. Each is read again right before then, and a variant with one that changed is left.
    if (mig || tmig || nmig) {
      const tick = opts.breathe && pacer(opts.breathe);
      for (const m of kidsOf(fresh) as (LiveNode & { getInstancesAsync?(): Promise<readonly unknown[]> })[]) {
        const placed = (await instancesInFile(m)).map((i) => [i, stillSays(i, removed)] as const);
        if (placed.length) edits.guard(m, () => placed.every(([i, same]) => isGone(i) || same()));
        await tick?.();
      }
    }
    let begun: SetOutcome | undefined;
    const o = carryOnly ? { def: t.def, set: p.set, updated: [], added: 0, renamed: 0, deprecated: [], skipped: [], kept: [], unrecorded: [], handEdits: choiceFor(opts.choices, p.set), identity: [], content: [], misses: [] } as SetOutcome : await applySet(host, api, t, p, fresh, { needs: needsNow({ t, p }), description: opts.descriptionOf?.(t.def), ...(t.single && opts.descriptionForOf?.(t.def) ? { descriptionFor: opts.descriptionForOf(t.def) } : {}), yieldTo: opts.yieldTo, chunk: opts.chunk, handEdits: choiceFor(opts.choices, p.set), unlist: unlistFor(opts.choices, p.set), noBaseline: noRecordFor(opts.choices, p.set), ledger: opts.ledger, marked, breathe: opts.breathe, marking: opts.marking, edits, removed, around, since: { ...(checked.get(p) ?? { members: new Map(), marks: new Map(), definitions: null }), renamed }, began: (x) => { begun = x; } }).finally(async () => { await leaveMembers(marked, t, edits, opts.marking ?? (opts.breathe && pacer(opts.breathe))); await settleAdded(host, t, p, fresh, edits, opts.ledger); }).catch((err: unknown) => {
      // #4421: a throw after the set moved still says what became of its placed copies. As a set that stopped, so it isn't
      // recorded as built: its checks didn't finish.
      if (begun?.keptDefaults || begun?.notKept || begun?.frees || begun?.loose) res.outcomes.push({ ...begun, stopped: begun.stopped ?? failureDetail(err) });
      throw err;
    });
    checked.delete(p);
    if (edits.told()) o.meanwhile = edits.told();
    // With the ones only put in the plan's order (#6864), or a set that nests one reads it as swapped.
    for (const [from, to] of renamesOf(t, withOrderMoves(p, t, choiceFor(opts.choices, p.set), noRecordFor(opts.choices, p.set)))) renamed.set(from, to);
    // Kept as soon as the set's write returns (#3697 L1), so a throw in its fill below still reports what was written.
    res.outcomes.push(o);
    if (!o.refused && !o.stopped) describe(fresh, t, p, o);
    if (p.combine && !o.refused && !o.stopped) await takeOver(host, t, fresh, o, opts.ledger, opts.breathe);
    if (!o.refused && !o.stopped) clearAutoOff(fresh);   // #6418: an update turns no set's updates off, and takes the mark off one an earlier Prism3 did
    if (unkept.length) o.unkept = unkept;
    if (p.furniture && !o.refused && !o.stopped) o.furniture = p.furniture;
    // #2831: the confirm names what it broke for library consumers, as the check listed it.
    if (p.breaking && !o.refused && !o.stopped) o.breaking = p.breaking;
    // #5890: one worked on after its variant was written is found as a later run would find it (#5893), and left.
    if (!o.refused) {
      // One that can't be read is not one that changed: its own fill says what went wrong.
      const reads = (n: unknown): boolean => { try { saysNow(n); return true; } catch { return false; } };
      const now = <C extends { id: string }>(l: readonly C[] | undefined): Map<string, C> => new Map((l ?? []).map((c) => [c.id, c] as const));
      if (mig) {
        const at = now((await slotMigrationFor(t, fresh as unknown as MigNode, opts.ledger, opts.breathe))?.migration.instances);
        for (const c of mig.migration.instances) if (!c.now && at.get(c.id)?.now === 'changed' && reads(mig.live.get(c.id)?.inst)) { c.now = 'changed'; c.meanwhile = true; }
      }
      if (tmig) {
        const at = now((await slotTextMigrationFor(t, fresh as unknown as TextMigNode, opts.ledger, opts.breathe))?.migration.instances);
        tmig.migration.instances = tmig.migration.instances.map((c) => { const x = at.get(c.id); return !c.changed && !c.was && (x?.changed || x?.was) && reads(tmig.live.get(c.id)) ? { ...x, meanwhile: true as const } : c; });
      }
      if (nmig) {
        const at = now((await nestTextCarryFor(t, fresh as unknown as NestNode, opts.ledger, opts.breathe))?.carry.instances);
        for (const c of nmig.carry.instances) if (!c.changed?.length && at.get(c.id)?.changed?.length && reads(nmig.live.get(c.id))) { c.changed = at.get(c.id)!.changed; c.meanwhile = true; }
      }
    }
    // A variant left still holds what its instances had, as one a stop left does.
    const partly = !!o.stopped || !!o.meanwhile?.left.length || !!o.meanwhile?.placed.length;
    const entry = slotMigrationOf(t.def, opts.ledger);
    // #3697 H1: a set that STOPPED still fills: the capture is in memory only, and the members the update reached have
    // already traded their rows for the slot, so a fill skipped here is content lost. Only an instance whose member
    // holds the slot is filled (`reachedOnly`); the rest keep their rows for the next run to read.
    if (mig && entry && !o.refused) {
      o.carried = await fillSlots(p.set, entry, mig.live, mig.migration, opts.breathe, partly, faces);
      o.content.push(...o.carried.misses);
      note(tellSaved(o.carried, keepCarry(fresh, 'rows', mig.migration, new Set(o.carried.pending))));
      if (unkept.length) o.unkept = unkept;
    }
    const tentry = slotTextMigrationOf(t.def, opts.ledger);
    // #3697 H1, the slot-text half: a stopped set fills too. Its properties are the set's, so an instance either has them
    // all or none; one with none is a named miss (`fillSlotText`), and its capture stays kept for the next run (#3761).
    if (tmig && tentry && !o.refused) {
      // The slot's layer may be renamed in this same update (its `part` entry), so the fill finds it by its new name.
      o.carriedText = await fillSlotText(p.set, tentry, partRenames(t.def, opts.ledger).get(tentry.slot) ?? tentry.slot, tmig.live, tmig.migration, opts.breathe, faces);
      o.content.push(...o.carriedText.misses);
      note(tellSaved(o.carriedText, keepCarry(fresh, 'text', tmig.migration, new Set(o.carriedText.pending))));
      if (unkept.length) o.unkept = unkept;
    }
    // #5094: the nested text, written onto the set's own property once the set holds it. A stopped set fills too, as the
    // slot text does: an instance whose set has no property yet is a named miss, and its capture stays kept (#3761).
    if (nmig && !o.refused) {
      o.carriedNest = await fillNestText(p.set, nmig.live, nmig.carry, opts.breathe, partly, faces);
      o.content.push(...o.carriedNest.misses);
      const { pending } = o.carriedNest;
      // #5718: an item whose label is written but that lost something is kept for its line alone, without the label, so a
      // later run names it and never writes that label over a newer edit.
      const unsaid = new Set(nmig.carry.instances.filter((c) => !c.owned && !pending.includes(c.id) && nestLossy(c)).map((c) => c.id));
      const left = { ...nmig.carry, instances: nmig.carry.instances.map((c) => (unsaid.has(c.id) ? reportOnly(c) : c)) };
      note(tellSaved(o.carriedNest, keepCarry(fresh, 'nest', left, new Set([...pending, ...unsaid]))));
      // #5106: a lost arrow is only reported in the run's verdict, so it stays kept until the run ends. A stopped
      // set's lines don't name it, so there it stays kept for the run that finishes the set.
      if (!o.stopped && unsaid.size) reported.push(() => { keepCarry(fresh, 'nest', nmig.carry, new Set(pending)); });
      if (unkept.length) o.unkept = unkept;
    }
    // #3177: the members this set gained are on its page (a single-component def's, on its components' pages); the
    // run's next lookup reads them anew.
    await reread(t.single ? kidsOf(fresh) : [fresh]);
    if (o.stopped) break;
  }
  if (!res.halted && !res.outcomes.some((o) => o.stopped)) opts.progress?.({ phase: 'finish', item: null, done: ready.length, total: ready.length });
  // THE SIZES TURNED OFF GO (#5556) before the sets are spaced, so each is spaced at the size it ends at.
  if (!res.halted && !res.outcomes.some((o) => o.stopped)) {
    const sets = ready.flatMap(({ t, p }) => { const o = res.outcomes.find((x) => x.def === t.def); return p.sizesOff && o && !o.refused ? [{ t, p, o }] : []; });
    if (sets.length) {
      const touched = await removeSizes(sets, host, file.root as unknown as Root, (t, p) => liveFor(host, t, p.set, opts.ledger), new Set(opts.choices?.dropSizes ?? []), opts.breathe, opts.stop, opts.ledger);
      await reread(touched);
    }
  }
  // THE SETS MOVE ON THEIR PAGES LAST (#2542, owner decision Q245.2 A), once every set has its new size, so each sits
  // where a fresh build would place it. Read again from the live sets: the moves the dry run listed, plus any a resize
  // just made (as #2519 counts the member moves the dry run could not list). A set the apply refused or stopped in
  // holds its page still. Only `x` and `y` are written, so every set and member keeps its id.
  if (!res.outcomes.some((o) => o.stopped) && !res.halted) await respaceLive(host, targets, preview, res, opts);
  await settle(host, targets, preview, res, opts);
  // THE ICON DELETE LAST OF THE SETS' WORK (#4100), once every generated component points at the icon it draws now.
  if (retiring) {
    res.icons = noneRetired();
    if (res.halted || res.outcomes.some((o) => o.stopped)) res.icons.skipped = true;
    else await retireIcons(file.root, opts.choices!.retire!, opts.retireNames ?? new Set(), res.icons, opts.breathe, opts.stop);
  }
  await finishAbout(host, api, preview, res, opts.today);
  } catch (err) {
    res.failed = failureDetail(err);
    // #4100: a run that threw before the icons' turn says none was removed.
    if (retiring) res.icons ??= { ...noneRetired(), skipped: true };
  }
  for (const done of reported) done();
  return res;
};

// ---- the words (approved, Q114 A; #2265 §8) -----------------------------------------------------------------

// A count's verb and pronoun agree with it too (#3243): "1 field still differs", "1 left as it is".
const n = (k: number, one: string, many = `${one}s`): string => `${k} ${k === 1 ? one : many}`;

/** The plain word for each field a plan binds (`anatomy-figma.ts`, `bound.<field>`), so a kept hand edit is named in
 *  the designer's words, never by the host's property key (owner Q826 A, #3086). The per-side fields share one word:
 *  four padding sides read "padding", the per-side stroke weights "border width". DRAFT wording. */
export const KEPT_FIELD_WORD: Record<string, string> = {
  width: 'size', height: 'size',
  minWidth: 'min width', minHeight: 'min height',
  itemSpacing: 'gap',
  // #1739: the space between a wrapping row's lines (Tag.Group). DRAFT wording.
  counterAxisSpacing: 'line gap',
  // #2934: a grid's space across and down. DRAFT wording.
  gridColumnGap: 'gap', gridRowGap: 'gap',
  paddingTop: 'padding', paddingRight: 'padding', paddingBottom: 'padding', paddingLeft: 'padding',
  strokeWeight: 'border width', strokeTopWeight: 'border width', strokeRightWeight: 'border width',
  strokeBottomWeight: 'border width', strokeLeftWeight: 'border width',
  topLeftRadius: 'corner radius', topRightRadius: 'corner radius', bottomLeftRadius: 'corner radius', bottomRightRadius: 'corner radius',
};

/** DRAFT wording for the owner (#3086, Q826 A): the properties a kept hand edit holds against the plan's bindings, each
 *  once, the layer name first: "dot size", "container padding". A field with no word yet names the layer alone, never
 *  its key. Empty when the build found none. */
const keptProps = (o: SetOutcome): string => {
  const said = [...new Set((o.keptBound ?? []).map((b) => KEPT_FIELD_WORD[b.field] ? `${b.part} ${KEPT_FIELD_WORD[b.field]}` : b.part))];
  return said.length ? ` (${said.join(', ')})` : '';
};

/** #3421 (Q39 A; the owner's Q3421.2 A, 2026-11-05): one set's held changes. #4437 (the owner, 2026-12-17): the list is
 *  capped by Update file's own `andList`, "A, B and N more", so a set with many kept changes stays one readable line; the
 *  count before it still says how many. DRAFT (#4437): the capped form. DRAFT (#6418): `layers`, of variants left for a layer added, renamed or deleted:
 *  Use Prism3's leaves those as well, so the line says what does end it. */
export const heldLine = (set: string, h: { members: readonly string[] | number; changes: readonly string[] }, layers = false): string => {
  const k = typeof h.members === 'number' ? h.members : h.members.length;
  const named = andList(h.changes);
  return `${set}: hand edits kept on ${n(k, 'variant')} keep out ${h.changes.length} of Prism3's values (${named}). Listed under Kept edits until ${layers ? `${k === 1 ? 'the change to its layers is' : 'the changes to their layers are'} undone in Figma` : "Use Prism3's is chosen for it, or its edits stop being listed"}.`;
};

/** #4437 (the owner, 2026-12-17; DRAFT (#4437), the words drafted on #4162): the as-built record the update wrote was
 *  refused (`recordSets` threw, past every split), so the sets it acted on read as due at the next check. Said once,
 *  naming the sets by `andList`. The run turns `⚠`, as a missing template does (`withTemplateWarning`): what it built
 *  stands, but the file will not read it as current. */
export const recordRefusedLine = (sets: readonly string[]): string =>
  `Prism3 couldn’t save what this update built, so ${sets.length === 1 ? 'this set' : 'these sets'} will read as out of date until the next update: ${andList(sets)}.`;
/** #4437: the sets a refused record leaves unsaved, by set name in the run's order: only those the run wrote a record
 *  for (`ledgerAfter`'s entries). A set the run left (updates off, refused, stopped, behind) had no record due, so the
 *  line never names it. */
export const unsavedSetsOf = (outcomes: readonly SetOutcome[], recorded: Readonly<Record<string, unknown>>): string[] =>
  outcomes.filter((o) => recorded[o.def] !== undefined).map((o) => o.set);
export const withRecordRefused = <V extends { ok: boolean; headline: string; summary: string; lines: string[]; causes?: Cause[] }>(verdict: V, sets: readonly string[]): V => {
  if (!sets.length) return verdict;
  const line = recordRefusedLine(sets);
  return { ...verdict, ok: false, headline: verdict.headline.startsWith('✓') ? `⚠${verdict.headline.slice(1)}` : verdict.headline,
    summary: verdict.summary ? `${verdict.summary}\n${line}` : line, lines: [...verdict.lines, line],
    causes: mergeCauses(verdict.causes, [cause('warn', null, CAUSE_WHAT.updated, [line])]) };
};

const NOT_RECORDED = '.asBuilt -> NOT RECORDED';
/** The members the build wrote but could not finish: each one's as-built record was refused, so `finishUpdated` left its
 *  stamp as it was and the next dry run reads it out of date (#2477). Named only when the build also listed it as
 *  updated in place; any other miss is the set's `others`. */
const unfinishedOf = (o: SetOutcome): { members: string[]; others: string[] } => {
  const members: string[] = [];
  const others: string[] = [];
  for (const m of o.misses) {
    const at = m.lastIndexOf(NOT_RECORDED);
    if (at > 0 && o.updated.includes(m.slice(0, at))) members.push(m.slice(0, at));
    else others.push(m);
  }
  return { members, others };
};

/** #4370: each set's raw miss lines the verdict's one line stands for, for the console and the run log. */
export const otherMisses = (r: ApplyResult): { set: string; lines: string[] }[] =>
  r.outcomes.map((o) => ({ set: o.set, lines: unfinishedOf(o).others })).filter((x) => x.lines.length);

/** Each set's raw lines for the console and the run log: its misses (#4370), and every placed copy it couldn't keep (#4421). */
export const updateLog = (r: ApplyResult): { set: string; lines: string[]; notKept: string[] }[] => {
  const misses = new Map(otherMisses(r).map((x) => [x.set, x.lines] as const));
  return r.outcomes.map((o) => ({ set: o.set, lines: misses.get(o.set) ?? [], notKept: o.notKept ?? [] })).filter((x) => x.lines.length || x.notKept.length);
};

/** #6953, DRAFT: an icon left as it was, as the name Prism3 looks for isn't one component's alone. */
export const iconTwiceLine = (name: string): string => `an icon was left as it was. This file has more than one component called "${name}", and Prism3 can't tell which to use. Rename the one it shouldn't use, then run Update file again.`;

/** #7061, DRAFT: a library's icon left where the update would have put the file's: of the same name, or of the name Prism3 gives its own now. */
export const libraryIconLine = (x: { icon: string; called?: string; members: readonly string[]; starts?: true }): string => {
  const on = [x.members.length ? `on ${n(x.members.length, 'variant')}` : '', x.starts ? 'as the icon the set starts with' : ''].filter(Boolean).join(' and ');
  const other = x.called === undefined ? "This file has a component of the same name, which wasn't put in" : `Prism3's is now called "${x.icon}", and wasn't put in`;
  return `your library's "${x.called ?? x.icon}" stays ${on}. ${other}. To use that one, swap it in the set.`;
};
/** #7061, DRAFT: the icon a set starts with, replaced because Figma couldn't find it. */
export const lostStartLine = (icon: string): string => `the icon this set started with couldn't be found, and no variant shows it. The set now starts with Prism3's "${icon}".`;

/** #4068 (DRAFT wording for the owner): a part written in the fallback face its component declares. */
export const fallbackLine = (set: string, f: FontFallback): string =>
  `${set}: ${f.face} isn’t installed, so ${n(f.count, f.part)} ${f.count === 1 ? 'uses' : 'use'} ${f.used}, as the component allows.`;

/** #4067 — A SET UPDATED, the one meaning every line of the run gives the words: a set this run wrote to (a member
 *  written or stamped, a carry filled, its canvas furniture drawn, or the set moved). Not a set refused, stopped, with
 *  updates off, entered and left as it was (`isIdle`), or given with nothing to write (`asPreviewed`): those wrote
 *  nothing. The named version, saved before the first write, names the sets the check planned to write; the two agree
 *  unless the run stopped, refused a set, or the re-spacing moved a set the check did not list. */
const wroteTo = (o: SetOutcome): boolean => !o.refused && !o.stopped && !o.off && !isIdle(o) && !o.asPreviewed;

/** #3170 Q3170.4 A, DRAFT wording: a run the person stopped at a set boundary. #6596, DRAFT "with changes": the check and
 *  the Queue count every set the run was given, this counts those it had something to write, so it says which. */
const haltedHeadline = (h: NonNullable<ApplyResult['halted']>): string =>
  h.after ? `⚠ stopped after ${h.after}: ${h.done} of ${n(h.total, 'set')}${h.total < h.given ? ' with changes' : ''} updated` : h.moved ? '⚠ stopped before the first set: no sets updated' : '⚠ stopped before writing: nothing updated';   // #6014: the middle one is DRAFT
const haltedLine = (h: NonNullable<ApplyResult['halted']>): string =>
  `${h.after ? `Stopped after ${h.after}, as asked.` : h.moved ? 'Stopped before the first set, as asked.' : 'Stopped before the first write, as asked. Nothing was written.'}${h.left.length ? ` Not updated, and still due: ${h.left.join(', ')}.` : ''}`;

/** The verdict for an applied update. `lines` is the Activity drawer's copy (#2177). */
/** Whether the run wrote to the cover. */
const coverDid = (c: CoverOutcome | undefined): boolean => !!c && c.did !== 'none';

/** The refusal when the file no longer hashes as its check did: `update-components`' confirm, and since #4994 PR A
 *  `update-file`'s, which compares the agent's echo with its own fresh check before it applies. */
export const CHANGED_SINCE_CHECK = 'the file changed since the check. Run the check again, then confirm the new one';
/** #3326 (owner, 2026-11-03): the same refusal as the panel says it. A person has no hash to confirm and no check to run by
 *  itself: the one step is Update file. `issued` is passed for an agent only, which keeps `CHANGED_SINCE_CHECK`. */
export const CHANGED_SINCE_PANEL_CHECK = 'the file changed since the check. Run Update file again';
/** #5622, DRAFT wording: a confirm whose hash no check gave (mistyped, from another file, or from before the plugin was
 *  reopened). Nothing says the file changed, so the line doesn't. */
export const NOT_FROM_A_CHECK = "that previewHash isn’t one this check has given since the plugin opened. Run the check, then confirm with the previewHash it gives";
/** Why a confirm whose hash doesn't match is refused: the file moved past a hash a check gave, or no check gave it.
 *  No `issued` is the panel, whose hash is always its own check's. */
export const staleRefusal = (previewHash: string, issued?: (h: string) => boolean): string =>
  (!issued ? CHANGED_SINCE_PANEL_CHECK : issued(previewHash) ? CHANGED_SINCE_CHECK : NOT_FROM_A_CHECK);

/** #5890, #5894, DRAFT: what somebody changed on a set while the update ran, by name. `due`: only what is left to do. */
export const meanwhileLines = (set: string, m: Meanwhile, due = false): string[] => {
  const one = (l: readonly string[], a: string, b: string): string => (l.length === 1 ? a : b);
  const list = (l: readonly string[]): string => `${l.slice(0, 8).join('; ')}${l.length > 8 ? ` and ${l.length - 8} more` : ''}`;
  return [
    ...(m.left.length ? [`${set}: ${n(m.left.length, 'variant')} left, because ${one(m.left, 'it', 'they')} changed while Update file was running: ${list(m.left)}. Run the check again.`] : []),
    ...(m.placed.length ? [`${set}: ${n(m.placed.length, 'variant')} left, because an instance of ${one(m.placed, 'it', 'one')} changed while Update file was running: ${list(m.placed)}. Run the check again.`] : []),
    ...(m.noted?.length ? [`${set}: ${n(m.noted.length, 'variant')} left, because a layer inside ${one(m.noted, 'its icon', 'their icons')} holds an annotation or an export setting, and the update draws ${one(m.noted, 'that icon', 'those icons')} again: ${list(m.noted)}. To update ${one(m.noted, 'it', 'them')}, take it off and run the check again.`] : []),
    ...(m.properties.length ? [`${set}: ${n(m.properties.length, 'property', 'properties')} left, because ${one(m.properties, 'it', 'they')} changed while Update file was running: ${m.properties.map((x) => `"${x}"`).join(', ')}. Run the check again.`] : []),
    ...(!due && m.kept.length ? [`${set}: ${n(m.kept.length, 'variant')} updated, with ${one(m.kept, 'an edit', 'edits')} made while Update file was running kept: ${list(m.kept)}.`] : []),
    ...(!due && m.twice.length ? [`${set}: ${n(m.twice.length, 'variant')} not added, because somebody else added ${one(m.twice, 'it', 'them')} while Update file was running: ${list(m.twice)}.`] : []),
  ];
};

/** #5922: how many instances left to the component that holds them the result names; the rest are counted. */
const FOLLOWS_NAMED = 3;
/** A set the apply entered and wrote nothing to (see `idle` in `applyVerdict`). */
const isIdle = (o: SetOutcome): boolean => !o.refused && !o.stopped && o.skipped.length > 0 && !o.updated.length && !o.added && !o.renamed && !o.deprecated.length && !o.merged?.length && !o.combined && !o.sizesRemoved && !o.sizesKept && !o.moved && !o.setMoved;

/** #6419, #6418: a set left whole because every variant with something to write holds a person's edits the update could not
 *  apply around. That is Keep doing what it says, so it is neither a failure nor a set the run stopped at. A set left for any
 *  other reason (no as-built record, #2364) is still not updated; a variant somebody made themselves is never Prism3's to write. */
const keptWhole = (o: SetOutcome): boolean => isIdle(o) && !isDue(o.meanwhile) && !!o.aroundEdits?.length && o.skipped.every((x) => x.reason === NOT_OURS || o.aroundEdits!.includes(x.member));
/** #6419: how many of a person's edits are still in the set: its layers', the properties they added, and the defaults and preferred values they changed. */
const editsLeftIn = (o: SetOutcome): number => (o.edits ?? 0) + (o.keptProperties?.length ?? 0) + (o.ownDefaults?.length ?? 0) + (o.ownOptions?.length ?? 0);
/** #6419: HOW EACH SET WENT, as data, so the panel's receipt never has to guess it from the step's own verdict. A set the run
 *  never reached is not in it. */
/** #6823: the components somebody moved out of a set that this set's update changed. */
const changedOutside = (o: SetOutcome): string[] => (o.refused || o.stopped ? [] : [...(o.loose ?? [])]);
export const setResults = (r: ApplyResult): SetResult[] => r.refusedAll ? [] : [
  ...r.outcomes.map((o): SetResult => ({ def: o.def,
    did: o.refused || o.stopped ? 'failed' : o.off ? 'off' : keptWhole(o) ? 'left' : isIdle(o) ? 'failed'
      : o.identity.length || o.content.length || o.misses.length || o.carriedNest?.lost.length || o.sizesRefused || isDue(o.meanwhile) || furnitureDueCount(o.undrawn) ? 'check'
      : o.asPreviewed && !furnitureDueCount(o.furniture) ? 'current' : 'updated',
    ...(editsLeftIn(o) ? { edits: editsLeftIn(o) } : {}), ...(changedOutside(o).length ? { loose: changedOutside(o) } : {}) })),
  ...r.refused.map((x): SetResult => ({ def: x.def, did: 'failed' })),
];

/** The fields a set's update left different, as its line says them after the set's name. None where there are none. */
const contentClause = (o: SetOutcome): string[] => o.content.length
  ? [`${n(o.content.length, 'field')} still ${o.content.length === 1 ? 'differs' : 'differ'} from what Prism3 expects — ${o.content.slice(0, 3).join('; ')}${o.content.length > 3 ? '; …' : ''}.`] : [];

/** #3711 (Q-UF3 A): `completed` is true when the run went through every set it was given: none stopped, none refused or
 *  left not updated, and no stop asked for. A run that wrote every set and left some to check is `completed` and not
 *  `ok`: Update file's run goes on past it as a warning, as a To add step with problems does (#3308). */
export const applyVerdict = (r: ApplyResult): { declined?: true; ok: boolean; completed: boolean; headline: string; summary: string; lines: string[]; causes: Cause[]; sets: number; canvas?: number; look?: true; results?: SetResult[] } => {
  if (r.refusedAll) {
    const lines = [`Nothing was updated: ${r.refusedAll}.`];
    return { ...(r.declined ? { declined: true as const } : {}), ok: false, completed: false, headline: '✗ update refused', summary: lines.join('\n'), lines, causes: [runCause('✗ update refused', r.refusedAll)], sets: 0 };
  }
  const stopped = r.outcomes.find((o) => o.stopped);
  // A miss from the build's own pass is a set not verified, as an identity or content difference is (#2477): the set
  // holds a write the build could not finish, so no ✓ while it is left (#2364's rule).
  // #5094: and a set whose placed instances held something the update could not carry over (`carriedNest.lost`): the
  // run goes on, and the set is one to check, its lines naming each instance and what it lost.
  const failed = r.outcomes.filter((o) => o.identity.length || o.content.length || o.misses.length || o.carriedNest?.lost.length || o.sizesRefused || (isDue(o.meanwhile) && !isIdle(o)));
  // A set the apply entered and wrote nothing to, every member it would have written left as it is (`noBaseline:
  // 'skip'`, a layer added by hand, a member that would need replacing), still holds what its dry run listed. It is
  // NOT UPDATED, never "already up to date" (#2364 review; the owner's choice, 2026-10-08: the approved headline).
  // Furniture drawn for it does not change that (#2803 review): its members still hold what the dry run listed.
  const idle = r.outcomes.filter((o) => isIdle(o) && !keptWhole(o)).length;
  const whole = r.outcomes.filter(keptWhole).length;
  const refused = r.outcomes.filter((o) => o.refused).length + r.refused.length + idle;
  // A member not finished is not counted as updated: the next dry run reads it out of date (#2477).
  const still = (o: SetOutcome): string[] => { const short = new Set(unfinishedOf(o).members); return o.updated.filter((m) => o.stillTheirs?.includes(m) && !short.has(m)); };
  const accepted = (o: SetOutcome): string[] => { const short = new Set(unfinishedOf(o).members); return o.updated.filter((m) => o.acceptedWhole?.includes(m) && !short.has(m)); };
  // #7098: nor is one whose every layer was kept: its record moved, and nothing on it did.
  const done = (o: SetOutcome): number => o.updated.length - unfinishedOf(o).members.length - still(o).length - accepted(o).length;
  const keptIn = (o: SetOutcome): number => { const l = new Set(still(o)); return o.kept.filter((k) => !l.has(k.member)).length; };
  const updated = r.outcomes.reduce((k, o) => k + done(o), 0);
  const added = r.outcomes.reduce((k, o) => k + o.added, 0);
  const deprecated = r.outcomes.reduce((k, o) => k + o.deprecated.length + (o.combined?.filter((x) => !x.marked && !x.refused).length ?? 0), 0);
  const merged = r.outcomes.reduce((k, o) => k + (o.merged?.length ?? 0), 0);
  const sizes = r.outcomes.reduce((k, o) => k + (o.sizesRemoved ?? 0), 0);
  const renamed = r.outcomes.reduce((k, o) => k + o.renamed, 0);
  const moved = r.outcomes.reduce((k, o) => k + (o.moved ?? 0), 0);
  const setsMoved = r.outcomes.filter((o) => o.setMoved).length + (r.rode?.length ?? 0);
  const furnished = r.outcomes.filter((o) => !o.refused && !o.stopped && furnitureDueCount(o.furniture)).length;
  // #6801: a run whose only set work was usage sheets changed no component, and says so rather than counting sets updated:
  // how many it drew, and (review of #6816) whether one it was to draw is still to draw, which is never counted as drawn.
  const worked = r.outcomes.filter(wroteTo);
  const bare = (f: FurnitureDue | undefined): boolean => !f?.labels && !f?.backdrops && !f?.clear && !f?.hide;
  const sheetsOnly = !!worked.length && !r.outcomes.some((o) => o.refused || o.stopped) && !r.halted && !r.failed
    && worked.every((o) => (!!o.furniture?.panels || !!o.undrawn?.panels) && bare(o.furniture) && bare(o.undrawn)
      && !o.updated.length && !o.added && !o.renamed && !o.deprecated.length && !o.merged?.length && !o.combined && !o.sizesRemoved && !o.described && !o.moved && !o.setMoved)
    && !r.rode?.length && !r.reordered?.length && !r.relocated?.length && !r.relocatedTables?.length && !r.headers?.length && !r.canvas?.length && !r.icons?.removed.length;
  const sheets = worked.filter((o) => o.furniture?.panels).length;
  // What Docs was to draw and didn't, which the panel counts as failed even where the run goes on: a usage sheet, the cover.
  const missed = [
    ...(r.outcomes.some((o) => !o.refused && !o.stopped && o.undrawn?.panels) ? ['usage' as const] : []),
    ...(r.cover?.did === 'none' && r.cover.skipped ? ['cover' as const] : []),
  ];
  // #4954: the sets whose draw left part of what was due undrawn (`settle`, `drawnOfDue`).
  const toDraw = r.outcomes.filter((o) => !o.refused && !o.stopped && furnitureDueCount(o.undrawn)).length;
  // The sets written beside it: a member or the set itself, not the furniture alone, which `wroteTo` also counts.
  const rewrote = r.outcomes.filter((o) => wroteTo(o) && (done(o) || o.added || o.deprecated.length || o.merged?.length || o.combined || o.sizesRemoved || o.renamed || o.moved || o.setMoved || o.described)).length;
  const reordered = r.reordered?.length ?? 0;
  const relocated = r.relocated?.length ?? 0;
  const tablesMoved = r.relocatedTables?.length ?? 0;
  const headers = r.headers?.length ?? 0;
  const offLeft = r.outcomes.filter((o) => o.off).length;
  const lines: string[] = [];
  // #3326 PR 1 (Q3326.1 A): why the run is not clean, per set, from the same facts its `ok` reads: a set stopped, one
  // not verified, one not updated. Each reason is the clause its line already prints after the set's name.
  const causes: Cause[] = [];
  for (const o of r.outcomes) {
    // #2956: a set whose updates are off was left as it is, and says so calmly: no cause, never ⚠.
    if (o.off) { lines.push(UPDATES_OFF_COPY.left(o.set)); continue; }
    if (o.refused) { lines.push(`${o.set}: not updated. ${o.refused}.`); causes.push(cause('bad', o.def, CAUSE_WHAT.notUpdated, [`${o.refused}.`])); continue; }
    // #3796 review B1 (DRAFT wording): a slot carry this run could not keep on the set, so it carried it in memory only.
    for (const u of o.unkept ?? []) lines.push(unkeptLine(o.set, u));
    // #5892, #5893 (DRAFT wording): each placed instance Figma refused, and each left alone because it changed since. Said
    // for a stopped set too: a changed instance's saved copy is gone once this run ends.
    for (const c of [o.carried, o.carriedText, o.carriedNest]) if (c) lines.push(...c.refused, ...c.left);
    // #5922 (DRAFT wording): the instances this set left to the component that holds them, which the check had named alone.
    for (const c of [o.carried, o.carriedText]) if (c?.follows.length) lines.push(...c.follows.slice(0, FOLLOWS_NAMED), ...(c.follows.length > FOLLOWS_NAMED ? [`${o.set}: ${n(c.follows.length - FOLLOWS_NAMED, 'more instance')} inside other instances, not changed here.`] : []));
    // #5896: what its merges changed beside it, which a set stopped after them did too.
    if (changesLine(o, true)) lines.push(`${o.set}: ${changesLine(o, true)}.`);
    if (o.stopped) {
      causes.push(cause('bad', o.def, CAUSE_WHAT.stopped, [o.stopped, ...(o.leftInFile ? [o.leftInFile] : []), ...contentClause(o)]));
      if (o.meanwhile) lines.push(...meanwhileLines(o.set, o.meanwhile));
      lines.push(`${o.set}: stopped (${o.stopped}). ${n(o.updated.length, 'variant')} updated; the rest are unchanged and still read as out of date. Run Update file again to finish, or undo once to revert it.`);
      if (o.leftInFile) lines.push(`${o.set}: ${o.leftInFile}.`);
      // #4421: said now or never, as the next run finds the set already moved. So is #6921's.
      if (o.strokesUnsure) lines.push(`${o.set}: ${strokesUnsureLine(o.strokesUnsure, true)}.`);
      for (const k of o.keptDefaults ?? []) lines.push(keptDefaultLine(o.set, k));
      lines.push(...contentClause(o).map((c) => `${o.set}: ${c}`));
      continue;
    }
    const parts = [
      done(o) ? `${done(o)} updated in place` : '',
      o.added ? `${o.added} added` : '',
      o.renamed ? `${o.renamed} renamed` : '',
      o.removedProperties ? removedPropertiesLine(o.removedProperties, true) : '',
      o.keptProperties ? keptPropertiesLine(o.keptProperties) : '',
      o.renamedProperties ? renamedPropertiesLine(o.renamedProperties) : '',
      o.ownDefaults ? ownDefaultsLine(o.ownDefaults) : '',
      o.ownOptions ? ownOptionsLine(o.ownOptions) : '',
      o.renamedIcons ? renamedIconsLine(o.renamedIcons, true) : '',
      o.mergedSlots ? mergedSlotsLine(o.mergedSlots) : '',
      o.deprecated.length ? `${o.deprecated.length} marked deprecated` : '',
      // #5556: apart from the deprecated: removed, kept because something uses them, and left because removal was not asked for.
      o.sizesRemoved ? SIZES_COPY.done(o.sizesRemoved) : '',
      o.sizesKept ? SIZES_COPY.kept(o.sizesKept.length) : '',
      o.sizesLeft ? SIZES_COPY.left(o.sizesLeft) : '',
      // #3392 (approved by the owner, 2027-01-01, #4091 review S1): the dry run's "to merge into another variant" as done.
      o.merged?.length ? `${o.merged.length} merged into another variant` : '',
      ...(o.combined ? combineParts(o.combined, 'moved here', 'marked deprecated') : []),
      // DRAFT wording for the owner (#2188 Q173), the dry run's "to move" as done.
      o.moved ? `${o.moved} moved` : '',
      // Wording approved, Q246 A (#2542, Q245.2 A), the dry run's "moves to its place on the page" as done.
      o.setMoved ? 'the set moved to its place on the page' : '',
      // DRAFT wording for the owner (#2865), the dry run's "description to update" as done.
      o.described ? (o.described > 1 ? `${o.described} descriptions updated` : 'description updated') : '',
      ...furnitureParts(o.furniture, 'drawn', 'cleared'),
      // #4954 (owner decision Q1, 2026-12-05): what was due and not drawn, in the check's own words, as the next check reads it.
      ...furnitureParts(o.undrawn, 'to draw', 'to clear'),
      keptIn(o) ? `${n(keptIn(o), 'hand edit')} ${o.handEdits === 'overwrite' ? 'overwritten' : o.handEdits === 'accept' ? 'accepted as baseline' : 'kept'}${o.unlisted ? `, ${o.unlisted === keptIn(o) ? 'no longer listed' : `${o.unlisted} of them no longer listed`}` : ''}${keptProps(o)}` : '',
      // #7098, DRAFT.
      accepted(o).length ? `${accepted(o).length} with no record of how Prism3 built ${accepted(o).length === 1 ? 'it' : 'them'} before kept as ${accepted(o).length === 1 ? 'it is' : 'they are'} and recorded so` : '',
      still(o).length ? `${still(o).length} kept as ${still(o).length === 1 ? 'it is' : 'they are'} by an earlier choice` : '',
      o.unrecorded.length - (o.earlierRecord?.length ?? 0) ? `${o.unrecorded.length - (o.earlierRecord?.length ?? 0)} of them without a record of how Prism3 built them` : '',
      // The owner's wording (2026-10-09).
      o.earlierRecord?.length ? `${o.earlierRecord.length} of them recorded by an earlier plugin version` : '',
      o.skipped.length ? `${o.skipped.length} left as ${o.skipped.length === 1 ? 'it is' : 'they are'}` : '',
    ].filter(Boolean);
    // A set the apply entered with nothing to write reads as its dry run read it (Q205 A): never "already up to date"
    // for a set the dry run doesn't call up to date (one Adopt could claim a member of, #2495).
    lines.push(parts.length ? `${o.set}: ${parts.join(', ')}.` : o.asPreviewed && !o.asPreviewed.upToDate ? o.asPreviewed.line : `${o.set}: already up to date.`);
    if (o.meanwhile) { lines.push(...meanwhileLines(o.set, o.meanwhile)); if (isDue(o.meanwhile) && !isIdle(o)) causes.push(cause('warn', o.def, CAUSE_WHAT.updated, meanwhileLines(o.set, o.meanwhile, true).map((l) => l.slice(`${o.set}: `.length)))); }
    // #5629 (DRAFT wording for the owner): the placed instances left on the old set, by name. Calm: they keep working.
    if (o.leftBehind) {
      const all = o.leftBehind.instances;
      lines.push(`${o.set}: still on ${o.leftBehind.set} — ${all.slice(0, 10).join(', ')}${all.length > 10 ? ` and ${all.length - 10} more` : ''}.`);
    }
    if (o.strokesUnsure) lines.push(`${o.set}: ${strokesUnsureLine(o.strokesUnsure, true)}.`);
    // #3421 (Q39 A; DRAFT wording, Q3421.2): the changes kept hand edits held back, by set, member count and change.
    const rest = o.heldByLayers ? o.heldByLayers.rest : o.held;
    if (rest) lines.push(heldLine(o.set, rest));
    if (o.heldByLayers) lines.push(heldLine(o.set, o.heldByLayers.left, true));
    // #5556: where each kept size is used, and how to remove what was left.
    if (o.sizesKept) lines.push(...keptSizeLines(o.set, o.sizesKept));
    if (o.sizesRefused) {
      const said = o.sizesRefused.map((x) => SIZES_COPY.refused(o.set, x));
      lines.push(...said);
      causes.push(cause('warn', o.def, CAUSE_WHAT.updated, said));
    }
    if (o.sizesLeft) lines.push(o.sizesStopped ? SIZES_COPY.stopped : SIZES_COPY.how);
    // #4954 review B2: furniture still to draw makes the run a warning, as a missing template does (`templateCauses`):
    // the set reads "updated with problems", its reason the line's own to-draw clause. No copy of its own.
    if (furnitureDueCount(o.undrawn)) causes.push(cause('warn', o.def, CAUSE_WHAT.updated, [`${furnitureParts(o.undrawn, 'to draw', 'to clear').join(', ')}.`]));
    // #6418 (DRAFT wording): each variant left whole for the edits on it, by name, whatever became of the rest of the set.
    if (o.aroundEdits?.length) lines.push(...o.skipped.filter((x) => o.aroundEdits!.includes(x.member)).slice(0, 3).map((x) => `${o.set}: ${x.member} kept as you edited it: ${x.reason}.`),
      ...(o.aroundEdits.length > 3 ? [`${o.set}: ${o.aroundEdits.length - 3} more kept as you edited them.`] : []));
    if (isIdle(o) && !keptWhole(o)) causes.push(cause('bad', o.def, CAUSE_WHAT.notUpdated, o.skipped.map((x) => `${x.member}: ${x.reason}`)));
    // DRAFT wording for the owner (#2649): the placed instances whose rows became slot items.
    if (o.carriedText) lines.push(`${o.set}: ${n(o.carriedText.instances, 'instance')} carried: ${n(o.carriedText.moved, 'body', 'bodies')} moved into the text property, ${o.carriedText.rich} kept in the slot, ${o.carriedText.emptied} left empty.`);
    // #5094: the nested text carried onto the set's own property (DRAFT wording for the owner), then each instance's
    // value that had nowhere to go, by name: a trailing icon in the owner's words (`ARROW_LINE`), anything else DRAFT. What could not carry is a warning ("updated with problems"), never silent.
    if (o.carriedNest) {
      lines.push(`${o.set}: ${n(o.carriedNest.instances, 'instance')} carried: ${n(o.carriedNest.carried, 'value')} moved onto the component’s own properties.`);
      if (o.carriedNest.kept) lines.push(`${o.set}: ${n(o.carriedNest.kept, 'thing')} set by hand on a label kept.`);   // #6917, DRAFT
      lines.push(...o.carriedNest.lost);
      if (o.carriedNest.lost.length) causes.push(cause('warn', o.def, CAUSE_WHAT.updated, o.carriedNest.lost));
    }
    if (o.carried) lines.push(`${o.set}: ${n(o.carried.instances, 'instance')} carried into the slot, ${n(o.carried.items, 'item')} in all.${o.carried.limits.length ? ` Outside the slot’s limits: ${o.carried.limits.join('; ')}.` : ''}`);
    for (const k of o.keptDefaults ?? []) lines.push(keptDefaultLine(o.set, k));
    for (const x of o.libraryIcons ?? []) lines.push(`${o.set}: ${libraryIconLine(x)}`);
    for (const x of o.lostStarts ?? []) lines.push(`${o.set}: ${lostStartLine(x)}`);
    for (const x of o.iconsTwice ?? []) lines.push(`${o.set}: ${iconTwiceLine(x)}`);
    // #4068 (DRAFT wording for the owner): a declared font fallback, one line per part and face, never ⚠.
    for (const f of o.fallbacks ?? []) lines.push(fallbackLine(o.set, f));
    const at = lines.length;
    if (o.identity.length) lines.push(`${o.set}: component IDs changed — ${o.identity.slice(0, 3).join('; ')}${o.identity.length > 3 ? '; …' : ''}.`);
    lines.push(...contentClause(o).map((c) => `${o.set}: ${c}`));
    // DRAFT wording for the owner (#2477, the issue's option A): a member written but not finished, by name.
    const { members, others } = unfinishedOf(o);
    if (members.length) {
      lines.push(members.length === 1
        ? `${o.set}: 1 variant not finished — ${members[0]} (the record of how Prism3 built it could not be written). It still reads as out of date; run Update file again to finish it.`
        : `${o.set}: ${members.length} variants not finished — ${members.join(', ')} (the records of how Prism3 built them could not be written). They still read as out of date; run Update file again to finish them.`);
    }
    // DRAFT wording for the owner (#2477): any other miss the build's pass reported, with its own reason.
    // #2956 point 4 (Q1 A, DRAFT wording for the owner): what the build left because the member is hand-edited, apart
    // from the misses and never ⚠.
    if (o.editedMisses?.length) lines.push(`${o.set}: not written because the variant is hand-edited — ${o.editedMisses.slice(0, 3).join('; ')}${o.editedMisses.length > 3 ? '; …' : ''}.`);
    // #4370 (#4185 B, owner decision 2026-11-20 on #4364): the same one line the build shows, counting bindings; the raw
    // lines go to the console and the run log (`otherMisses`), never the screen.
    if (others.length) lines.push(`${o.set}: ${missNoteOf(others)}`);
    // The set is not verified by exactly the lines above (identity, content, a member not finished, a part not written).
    if (o.identity.length || o.content.length || o.misses.length) {
      causes.push(cause('warn', o.def, CAUSE_WHAT.notVerified, lines.slice(at).map((l) => l.slice(`${o.set}: `.length))));
    }
  }
  // #6414: a set moved along to make room, in the words a set the run was asked about uses (Q246 A).
  for (const set of r.rode ?? []) lines.push(`${set}: the set moved to its place on the page.`);
  // #2831: what the update broke for library consumers, in its own section, as the dry run's.
  lines.push(...breakingSection(r.outcomes, true));
  for (const x of r.refused) { lines.push(`${x.def}: not updated. ${x.reason}.`); causes.push(cause('bad', x.def, CAUSE_WHAT.notUpdated, [`${x.reason}.`])); }
  // Owner-approved wording (#2568, Q264 A), the dry run's "to reorder" as done.
  if (reordered) lines.push(`Component pages: ${reordered} reordered (${r.reordered!.map(stripNestPrefix).join(', ')}).`);
  if (r.canvas) lines.push(canvasLine(r.canvas, true));
  if (r.canvasRefused) { const line = canvasRefusedLine(r.canvasRefused); lines.push(line); causes.push(cause('warn', null, CAUSE_WHAT.updated, [line])); }
  // #2989: the sets moved to their pages, and any page the move left empty, for the owner to delete by hand.
  if (relocated || tablesMoved) lines.push(pageMovesLine([...(r.relocated ?? []), ...(r.relocatedTables ?? [])], true));
  // #5144 (DRAFT wording, pre-approved): a table the move could not place stays where it was, named as the style-guide run names it.
  const notPlaced = unplacedMiss(r.unplacedTables ?? []);
  if (notPlaced) { lines.push(`${notPlaced}.`); causes.push(cause('warn', null, CAUSE_WHAT.updated, [`${notPlaced}.`])); }
  lines.push(...blockHeadersLines(r.headers, true));
  if (r.emptied?.length) lines.push(emptiedLine(r.emptied));
  // #4100 (DRAFT wording for the owner): the icons removed, and each one ticked that stayed, with why.
  const icons = r.icons;
  if (icons) lines.push(...retiredLines(icons));
  const iconFaults = retireFaults(icons);
  if (iconFaults.length) causes.push(cause('warn', null, CAUSE_WHAT.updated, iconFaults));
  // #3170 Q3170.4 A (DRAFT wording): the stop the person asked for, and the sets it left as they were.
  if (r.halted) {
    lines.push(haltedLine(r.halted));
    // A stop the person asked for: each set it left is not updated, and the stop is the reason.
    for (const def of r.halted.leftDefs) causes.push(cause('warn', def, CAUSE_WHAT.notUpdated, [haltedLine(r.halted)]));
  }
  if (r.missing.length) lines.push(`Not in this file: ${r.missing.join(', ')}. Build them first, then run Update file again.`);
  // #2858: the Cover page's About frame, drawn last.
  // #2859: the library cover, kept current before it.
  if (r.cover && coverLine(r.cover)) lines.push(coverLine(r.cover));
  if (r.about) lines.push(aboutLine(r.about));
  // #6016: either one refused is a warning with its cause, never a ✓ over an empty Cover page. DRAFT clause.
  const refusedFrames = [...(r.cover?.refused ? [[COVER_NAME, coverLine(r.cover)]] : []), ...(r.about?.refused ? [[ABOUT_NAME, aboutLine(r.about)]] : [])];
  for (const [, line] of refusedFrames) causes.push(cause('warn', null, CAUSE_WHAT.updated, [line]));
  // #4067 (DRAFT wording for the owner): the sets to check, by name, so the headline's count names what it counts.
  // #6824: a set that waits is left on purpose, so it doesn't end the run, as one not written for no reason known here does.
  const waiting = r.outcomes.filter((o) => o.refused && o.waits).length + r.refused.length;
  const completedRun = !stopped && !r.halted && refused === waiting;
  if (completedRun && failed.length) lines.push(`To check: ${failed.map((o) => o.set).join(', ')}. The lines above say what differs on each.`);
  if (r.version) lines.push(`Saved a version first: "${r.version}".`);
  else if (r.aboutOnly && (r.about?.drawn || coverDid(r.cover))) lines.push(coverPageOnlyLine({ about: !!r.about?.drawn, cover: coverDid(r.cover) }, true));
  const completed = completedRun;
  // #3711 (Q-UF3 A, DRAFT wording): every set written, some left to check. The count is the sets the run wrote
  // (`wroteTo`, #4067), those to check after it; the To check line names them.
  const written = r.outcomes.filter(wroteTo).length;
  // #4938: whether the run wrote a description (#2865), which is not a member write, so none of the member counts holds it.
  const described = r.outcomes.some((o) => wroteTo(o) && o.described);
  const asAccepted = r.outcomes.reduce((k, o) => k + still(o).length + accepted(o).length, 0);
  const headline = stopped ? `✗ update stopped at ${stopped.set}`
    : r.halted ? haltedHeadline(r.halted)
    // A set not updated stops the run, so it heads the verdict over any set to check beside it.
    : refused ? `${refused === waiting ? '⚠' : '✗'} ${n(refused, 'set')} not updated`
      : failed.length ? `⚠ Updated ${n(written, 'set')} · ${failed.length} to check`
        // #4954 (owner decision Q2 A, 2026-12-05): a set with furniture still to draw is never "up to date", and never a
        // bare ✓ over sets written beside it: appended to the sets written as "· N to check" is, alone otherwise.
        : toDraw ? (rewrote ? `⚠ Updated ${n(rewrote, 'set')} · ${toDraw} to draw` : `⚠ ${toDraw} to draw`)
        : updated ? `✓ updated ${updated} in place`
          : added ? `✓ added ${added}`
            : deprecated ? `✓ ${deprecated} marked deprecated`
              // Approved by the owner, 2027-01-01 (#3392, #4091 review S1): a run whose only member write was a merge.
              : sizes ? `✓ ${SIZES_COPY.done(sizes)}`
              : merged ? `✓ ${merged} merged into another variant`
              : renamed ? `✓ renamed ${renamed}`
                : moved ? `✓ moved ${moved}`
                  // DRAFT wording for the owner: sets moved AND pages reordered in one run, the two approved headlines
                  // (Q246 A, Q264 A) joined, so neither hides the other.
                  : setsMoved && reordered ? `✓ ${n(setsMoved, 'set')} moved, reordered ${n(reordered, 'page')}`
                    : setsMoved ? `✓ ${n(setsMoved, 'set')} moved` : reordered ? `✓ reordered ${n(reordered, 'page')}`
                      // Owner-approved wording (#2989, Q3 A, 2026-10-24): a run whose only work was moving sets to their pages.
                      : relocated ? `✓ ${n(relocated, 'set')} moved to ${relocated === 1 ? 'its page' : 'their pages'}`
                      // DRAFT wording for the owner (#3171): the same, for style-guide tables.
                      : tablesMoved ? `✓ ${n(tablesMoved, 'table')} moved to ${tablesMoved === 1 ? 'its page' : 'their pages'}`
                      // DRAFT wording for the owner (#3172): a run whose only work was a block header.
                      : headers ? `✓ ${n(headers, 'section header')} placed`
                      // DRAFT wording for the owner (#6692): a run whose only page work was the canvas.
                      : r.canvas ? `✓ ${n(r.canvas.length, 'page')} recolored`
                      // #4938: a run whose only set work was descriptions wrote to its sets, so never "already up to date". The
                      // count and words are the panel's own for the same run (`STRIP_COPY.updated` over this verdict's `sets`).
                      : described ? `✓ ${n(written, 'set')} updated`
                      // #7098, DRAFT: a run over variants accepted whole, now or before, changed none of them.
                      : asAccepted ? `✓ ${n(asAccepted, 'variant')} kept as ${asAccepted === 1 ? 'it is' : 'they are'}`
                      // DRAFT wording for the owner (#2803, Q379 A): a run whose only work was the canvas furniture.
                      : sheetsOnly ? `✓ usage drawn for ${n(sheets, 'component')}`
                      : furnished ? `✓ labels and usage drawn for ${n(furnished, 'set')}`
                        // DRAFT wording for the owner (#4100): a run whose only set work was the icon delete.
                        : icons ? `✓ ${RETIRE_COPY.head(icons.removed.length)}`
                        // DRAFT wording for the owner (#2858): a run whose only work was the About frame.
                        : r.about?.drawn ? `✓ ${ABOUT_NAME} drawn`
                          // DRAFT wording for the owner (#2859): a run whose only work was the cover.
                          : coverDid(r.cover) ? `✓ ${COVER_NAME} ${r.cover!.did === 'drawn' ? 'drawn' : 'updated'}` : r.outcomes.some((o) => o.asPreviewed && !o.asPreviewed.upToDate) ? '✓ No changes found'
                            // DRAFT wording for the owner (#2956): a run whose every set was left because its updates are off.
                            // #6419 (DRAFT wording): a run whose every set was left for the edits on it.
                            : whole ? `✓ ${n(whole, 'set')} left as ${whole === 1 ? 'it is' : 'they are'}, edits kept`
                            : offLeft ? `✓ ${n(offLeft, 'set')} left as ${offLeft === 1 ? 'it is' : 'they are'}, updates off` : '✓ already up to date';
  // #3421: Keep is a choice, so the run goes on; the headline says how many sets hold changes back, never a bare ✓.
  const held = r.outcomes.filter((o) => o.held).length;
  // #3697 L1: a run that threw says so first, in the headline the caller's own catch uses, over what it did before the throw.
  // DRAFT wording for the owner: the line that introduces the partial result.
  const painted = r.canvas ? { canvas: r.canvas.length } : {};
  if (r.failed) {
    const all = [`The update failed: ${r.failed}. What is listed below was done before it.`, ...lines];
    return { ok: false, completed: false, headline: '✗ update failed', summary: all.join('\n'), lines: all, causes: mergeCauses([runCause('✗ update failed', r.failed), ...causes]), ...painted, sets: written, results: setResults(r) };
  }
  // #4954 review B2: a completed run with a set left to draw is not `ok`, as a run with a set to check is not (#3711):
  // its `⚠` headline reads as a warning, and the run goes on (`completed`).
  const ok = !stopped && !r.halted && !failed.length && !refused && !toDraw && !notPlaced && !r.canvasRefused && !iconFaults.length && !refusedFrames.length;
  const breaking = breakingClause(r.outcomes);
  // #5144: a table left unplaced is never a bare ✓: the mark turns ⚠ and the clause says how many.
  const unplacedClause = notPlaced ? ` · ${n(r.unplacedTables!.length, 'table')} not placed` : '';
  // DRAFT clause for the owner (#6692), the same way.
  const canvasClause = r.canvasRefused ? ` · ${n(r.canvasRefused.length, 'page')} not recolored` : '';
  // DRAFT clause for the owner (#6883): the canvas set beside other work is never left out of the headline.
  const paintedClause = r.canvas && !headline.includes(`${n(r.canvas.length, 'page')} recolored`) ? ` · ${n(r.canvas.length, 'page')} recolored` : '';
  const headMark = notPlaced || r.canvasRefused || iconFaults.length || refusedFrames.length ? headline.replace(/^✓/u, '⚠') : headline;
  const framesClause = refusedFrames.length ? `${refusedFrames.map(([name]) => name).join(' and ')} not drawn` : '';
  // With nothing else done, the refused frame is the whole headline: "already up to date" would say more than happened.
  const head = !framesClause ? headMark : /^⚠ (already up to date|No changes found)$/u.test(headMark) ? `⚠ ${framesClause}` : `${headMark} · ${framesClause}`;
  // #4100: icons removed beside other work are never left out of the headline.
  const iconClause = icons?.removed.length && !headline.includes(RETIRE_COPY.head(icons.removed.length)) ? ` · ${RETIRE_COPY.head(icons.removed.length)}` : '';
  return { ok, completed, headline: `${head}${unplacedClause}${paintedClause}${canvasClause}${iconClause}${held ? ` · ${n(held, 'set')} kept edits over changes` : ''}${breaking}`, summary: lines.join('\n'), lines, causes: ok ? [] : mergeCauses(causes), ...(sheetsOnly ? { usage: sheets } : {}), ...(missed.length ? { missed } : {}), ...painted, sets: written,
    // #5866: a clean run that still leaves something to look at, so the panel does not let it go with a toast.
    ...(held || whole || breaking || r.outcomes.some((o) => changedOutside(o).length) ? { look: true as const } : {}), results: setResults(r) };
};
