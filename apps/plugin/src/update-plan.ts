/**
 * THE UPDATE DRY RUN (#2265, owner decision Q85 A) — what an in-place update of an existing component set
 * would change, add, deprecate and report, worked out without writing anything.
 *
 * Build stays add-only (#827, §10 Q6). This module is the first half of the separate update: it reads a
 * set as the file holds it and lays it against the plan the engine would build today, and writes nothing.
 * The apply half is `update-apply.ts` (PR 2), which acts on exactly what this says, under its `previewHash`.
 *
 * ── MATCHING: THE COORDINATE, CANONICALIZED (§2) ─────────────────────────────────────────────────────
 *
 * A member is the same member when its variant coordinate, the `axis=value` segments of its name, sorted
 * (`coordKey`), lands on a planned coordinate. Before the comparison an existing coordinate goes through
 * the declared renames (`COMPONENT_RENAMES`), then gains any axis the plan added at the set's default
 * value, then loses any axis the plan removed. The member stamp does not match a member; it says whether
 * a matched member is current.
 *
 * ── READING A MATCHED MEMBER ─────────────────────────────────────────────────────────────────────────
 *
 * In this order, the first that applies:
 *
 *   unstamped        no stamp: built by hand, by paste, or before #827. Skipped and reported (§10 Q4).
 *
 * AN UNSTAMPED MEMBER IS NEVER A DROP (#2283). A coordinate the plan does not have is a drop, a member an
 * update would mark deprecated, only when Prism3 built it. One with no stamp is a designer's own member,
 * so it is skipped and listed under `unstamped`, wherever it lands: off the plan, on a planned coordinate,
 * or onto a coordinate a removed axis collapses. Where it shares a coordinate with a stamped member, the
 * stamped one is the match. `adoptSet` is the one-time Adopt that claims such a member (§10 Q4).
 *   noBaseline       no as-built record, so a hand edit cannot be told from an engine change.
 *   handEdited       the as-built record differs from the node now: someone edited it.
 *   update           the plan stamp differs, or the executor revision does.
 *   revisionUnknown  the plan stamp agrees, but the stamp predates the executor revision (#1098).
 *   current          nothing to do.
 *
 * A member can be hand-edited AND out of date. It reads `handEdited`, and its field changes are still
 * listed, each hand-edited node marked as a conflict when the plan would change it too.
 *
 * ── WHAT THE FIELD CHANGES ARE, AND ARE NOT ──────────────────────────────────────────────────────────
 *
 * `diffAnatomy`, the read-back the build already trusts, run on a snapshot of the member against the plan,
 * plus the one direction it does not report: a child the host has and the plan does not, which an update
 * would remove. And the member's prototype reactions (#2466, `reactions.ts`) against the ones the plan gives it: a
 * reaction missing, extra or changed is a field change (`REACTIONS`), and a destination that is no longer a member
 * of the set DANGLES, which, like a drawn fault, makes the member "to update" whatever its record says. Its blind spots are this module's (`anatomy-readback.ts` lists them). A member whose stamp
 * moved and that shows no field difference is listed as re-applied rather than left out.
 */
import { cantMove, saidInstance, setOnPlaced, type OldMember } from './set-combine';
import { instancesInFile } from './live-instances';
import { componentDefs, figmaAnatomyMembers, componentDescription, standaloneComponentDescription, iconArtDuplicates, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planSetLayout, planSetProperties, planTextStyles, nestVariantMatch, isStandaloneComponentOf, standaloneComponentName, type AnatomyPlan, diffAnatomy, type HostNode, type ReadPorts, type ComponentDef, type ScriptModeRef } from '@prism3/engine/components';
import { floatOf, renameMap, tailOf, type Named } from '@prism3/engine/figma';
import { planTargets, setNameOf, sourceIdOf } from './build-deps';
import { partsOf, strokesByHand, strokesRead } from './strokes-in';
import { settingsSince, withSettings } from './layer-settings';
import { renamedPath } from './renamed-paths';
import { defaultsMade, defaultWas, keptWords, ledgerDropsAxis, ledgerNames, madeNameOf, madeOn, withWords, wordsLost } from './made-properties';
import { iconOptions, optionsMade, optionsWas } from './swap-options';
import { bareName, twinsOn } from './own-links';
import { captureSlotMigration, keptLive, migrationLines, standsAt, type MigNode, type SlotMigration } from './slot-migration';
import { carryUnreadable, changedSince, defsOf, keptCarry, unreadableLine, withKept, type CarryKind } from './slot-carry';
import { captureNestText, changedLook, changedValues, holdsNest, readLook, keptNestLive, nestTextLines, type NestNode, type NestTextCarry } from './nest-text-carry';
import { captureSlotText, holdsSlotText, keptTextLive, slotSince, slotTextLines, type SlotTextMigration, type TextMigNode } from './slot-text-migration';
import { ENGINE_VERSION, colorVariablesOutOfOrder, combineOf, COMPONENT_RENAMES, coordKey, coordPairs, currentDefId, formerDefIds, keptAxisValue, keptSwitch, ledgerForMember, nestTextCarriesOf, partRenames, renameCoordinate, renameProperty, slotMigrationOf, slotTextMigrationOf, type ComponentRename } from '@prism3/engine';
import { EXECUTOR_REVISION } from './executor-revision';
import { PACE_MS } from './pace';
import { reaches } from './executor-reach';
import { literalHeld, DESCRIPTION_KEY, adoptions, lifts, descriptionIsOurs, emitCoordValue, engineHalf, memberStamp, planHalf, revHalf, respaceSets, snugSets, STAMP_KEY, type RespaceBox } from './write-components';
import { FURNITURE_KEY, FURNITURE_NS, drawnPieces, formerPieces, furnitureDue, furnitureDueCount, furnitureLayout, hasFurniture, readTag, type FurnitureApi, type FurnitureDue, type XNode } from './canvas-furniture';
import { labelColumns, readLabelColumn } from './label-columns';
import { NS } from './persist-figma';
import { isLiveSpecPanel, readSpecTag } from './spec-tag';
import { editsHeld, waitsOnEdits } from './item-edits';
import { DOC_PANEL_KEY, DOC_PANEL_NS, prism3Set, usageModes, type HasRtl, type PanelApi, type PNode } from './doc-panel';
import { docPanelDue } from './usage-draw';
import { planUsage } from './usage-plan';
import { isSheetNode } from './sheet-place';
import type { ChangeKinds, CheckedSet, ListedEdit } from './messages';
import type { ApplyProgress } from './update-apply';
import { artworkSignature, filledModes, BASELINE_KEY, BASELINE_V, KEEPS_SIZE, builtWith, faceMark, instSignature, nodeSignature, setInsides, UNLISTED_INSIDE, UNREAD, UNPROVEN_KEY, UPDATING_KEY, wasAdding, baselineDiff, baselineOf, builtByPrism3, earlierLone, earlierLoneName, handEditCauseLine, handEditCauses, heldAlone, likeMain, heldDoubt, heldSignature, UNKNOWN_HELD, markUnproven, nodesByPath, overStyle, plainPaths, readBaseline, readLeft, recordFormat, snapshotMember, sizeMoved, upgradeRecord, withLateLinks, renamedByHand, withRenamedMains, writeBaseline, writeUpgrade, propId, type Baseline, type InnerWord, type Inside, type Unlike, type OwnershipRead, type SnapNode } from './member-baseline';
import { drawnFaults, faultLine, type DrawnFault, type DrawVar } from './drawn';
import { REACTIONS_PATH, plannedRead, reactionMap, reactionVerdict, reactionsText, type PlannedReaction, type ReadReaction } from './reactions';
import { pagesOnWhite, pagesOutOfOrder, stripNestPrefix, type PageLike } from './file-setup';
import { FORMER_PAGES } from './file-taxonomy';
import { pageMovesDue, pageMovesLine, tableMovesDue, type PageMove, type TableMove } from './page-moves';
import { blockHeadersDue, blockHeadersLines, type BlockHeaderDue } from './page-header';
import { SECTION_HEADER_SET, isTemplateSet } from './file-components';
import { whatChangedLines } from './release-summary';
import { ABOUT_NAME, aboutDue, aboutDueLine, aboutIsWork, type AboutDue } from './about-frame';
import { readDocSettings } from './doc-settings';
import { COVER_NAME, coverDue, holdsCover, coverDueLine, coverIsWork, coverPageOnlyLine, type CoverDue } from './cover-frame';
import { isRunRoot, readRun, withRoot, type Criteria } from './run-read';
import { readUpdatesOff, UPDATES_OFF_COPY, type UpdatesOff } from './updates-off';
import { isIconName, offerIcons, RETIRE_COPY, type IconOffer, type Root } from './icon-retire';
import { layerAt, marksOn, setByHand, setByHandOver, unsaidOn } from './by-hand';
import { formerInks, settingInks } from './former-inks';
import { WHY, type Reason } from './update-reasons';
import { editList, variantWords, type EditedVariant } from './edit-list';
import { adoptedWork, recordedEdits, type Judged, type Recorded } from './recorded-edits';
import { asRead, changedSince as changedInRun, type AsRead } from './run-edits';
import { asWritten } from './written-modes';
import { SIZES_COPY, bySize, keptSizeLines, notOurs, readSizes, type SizeOff, type SizesLeftOut } from './size-removal';

/** One member of a set as the dry run reads it. */
/** The set's record of the members an update kept and marked deprecated (Q2): a JSON list of member names. */
export const RETAINED_KEY = 'retained';
/** What a deprecated member's description starts with (owner decision Q104 A). */
export const DEPRECATED_PREFIX = 'Deprecated — no longer generated by Prism3. ';
/**
 * #5010 — THE PREFIX AS THE HOST KEEPS IT. Figma trims a description's trailing whitespace, so a member whose own
 * description was empty stores the prefix without its space. Every read matches on this, never on the spaced prefix:
 * matching the spaced one missed a trimmed mark, so each update marked the member again and the prefix doubled.
 */
export const DEPRECATED_MARK = DEPRECATED_PREFIX.trimEnd();
const LEADING_MARKS = new RegExp(`^(?:${DEPRECATED_MARK.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*)+`);
/** #5010 — the description a deprecated member carries (Q104 A): the prefix leads, the member's own text follows. Any
 *  run of earlier marks is collapsed to one, which repairs a doubled prefix, and an empty own text stores the prefix
 *  with no dangling space, so what is written is what the host keeps. */
/** A description without its deprecation marks: the member's own text. */
export const ownDescription = (description: string): string => description.replace(LEADING_MARKS, '');
export const deprecatedDescription = (description: string): string => {
  const own = ownDescription(description);
  return own ? DEPRECATED_PREFIX + own : DEPRECATED_MARK;
};
/** #5010 — whether a description already carries the mark once, as `deprecatedDescription` writes it: a doubled prefix
 *  does not, so the update lists that member and the apply rewrites it with one. */
export const markedOnce = (description: string): boolean =>
  description.startsWith(DEPRECATED_MARK) && !description.slice(DEPRECATED_MARK.length).trimStart().startsWith(DEPRECATED_MARK);
/**
 * #4929 — THE MEMBERS AN EARLIER UPDATE ALREADY KEPT AND MARKED DEPRECATED, by coordinate: named in the set's record
 * (`RETAINED_KEY`) and still carrying the prefix. Nothing is left for an update to do on one, so the dry run does not
 * plan it as a drop again, and the apply does not report it as marked again. A member whose prefix a designer took off
 * is not here: the apply puts the prefix back, so it stays a drop and the dry run lists it. Nor is one whose prefix is
 * doubled (#5010): the apply collapses it to one, so it is listed too. Read off the live set every
 * check, never from a kept view (#3313), as the updates-off mark is: the record is plugin data. Each host read guarded.
 */
export const retainedOf = (set: unknown): Set<string> => {
  const s = set as { getSharedPluginData?(ns: string, k: string): string; children?: readonly unknown[] };
  let names: unknown = [];
  try { names = JSON.parse(s.getSharedPluginData?.(NS, RETAINED_KEY) || '[]'); } catch { names = []; }
  const listed = new Set((Array.isArray(names) ? names : []).map((x) => coordKey(String(x))).filter((k): k is string => k !== null));
  const out = new Set<string>();
  if (!listed.size) return out;
  let kids: readonly unknown[] = [];
  try { kids = s.children ?? []; } catch { kids = []; }
  for (const c of kids) {
    let name = '', description = '';
    try { name = String((c as { name?: unknown }).name ?? ''); description = String((c as { description?: unknown }).description ?? ''); } catch { continue; }
    const k = coordKey(name);
    if (k !== null && listed.has(k) && markedOnce(description)) out.add(k);
  }
  return out;
};

export type HostMember = {
  name: string; id: string; stamp: string; baseline: Baseline | null; snap: SnapNode;
  /** #2265 PR 2 — set while an update is part-way through this member: the paths it kept as hand edits. */
  updating?: string[] | null;
  /** #5891 — how that update left this member (`readLeft`). Absent when the build was part-way through it, or the mark is
   *  from before the record. */
  left?: Baseline;
  /** #2296 — the node's own name where it is not the coordinate: a single component's `icon/check` for `name=check`. */
  nodeName?: string;
  /** #2379 — how the member draws other than its variables and glyph frames say (`drawn.ts`), read off the live
   *  node. Any one makes the member "to update", whatever its stamp and its record say: a record captured over the
   *  damage would otherwise certify it. */
  drawn?: DrawnFault[];
  /** #2379 review — it carries a record, but in an earlier format, so it is read as having none (`baseline` null). */
  earlierRecord?: boolean;
  /** #5389 — the paths of its record `baseline` reads upgraded (`upgradeRecord`): proven as recorded, in an earlier
   *  format. Read so, in memory; a write path stores it (`writeUpgrade`). */
  upgraded?: string[];
  /** #5556 — whether a person's work is on it that its record doesn't hold (`theirsOn`), read when asked, since only a
   *  turned-off size asks; and one whose record can't show an edit (`recordKeeps`). */
  theirs?: (into?: unknown, sized?: boolean) => boolean; unproven?: true; /** #5896 — the variant itself, for the one that would merge into it. */ live?: () => unknown;
  /** #5896 — everything on it as it is read (`faceMark`), asked only of a merging variant that holds an edit. */
  face?: () => string;
};

/** A set as the dry run reads it: plain data, so the comparison below is pure. */
export type HostSetView = {
  name: string;
  id: string;
  key: string;
  page: string;
  /** Children whose names are coordinates. */
  members: HostMember[];
  /** Children whose names are not: a designer's copies, left alone. */
  others: string[];
  /** The set's property definitions, or `null` when the host would not give them (#1780). */
  definitions: Record<string, { type?: string; defaultValue?: unknown; preferredValues?: readonly { key?: unknown }[] }> | null;
  /** #5895 — the keys of the properties Prism3 recorded making on the set (`madeOn`): empty where its record names none there now.
   *  Absent: no record. */
  made?: readonly string[];
  /** #6417 — the default Prism3 last wrote on each property, by its id (`defaultsMade`). Absent: none recorded. */
  defaultsMade?: Readonly<Record<string, unknown>>;
  /** #5929 — the swap options Prism3 last wrote on each property, by its id (`optionsMade`). Absent: none recorded. */
  optionsMade?: Readonly<Record<string, string>>;
  /** #2296 — a def built as single components (`emitAsComponents`): no set node, no property definitions, and each
   *  member a top-level component found anywhere in the file. */
  single?: boolean;
  /** #2705 — the set's recorded label column width (`label-columns.ts`), absent when it has none. */
  labelColumn?: number;
  /** #2831 — whether the set is in a published team library, as `getPublishStatusAsync` answers (`publishOf`). A
   *  single-component def reads as its most published component. Absent when the host would not say. */
  publish?: PublishStatus;
  /** #2956 (owner decisions 2026-11-17) — the set's updates are off (`updates-off.ts`): who turned them off. Absent while
   *  they are on. */
  updatesOff?: UpdatesOff;
  /** #4929 — the members an earlier update already kept and marked deprecated, by coordinate (`retainedOf`). Absent
   *  when none. */
  retained?: ReadonlySet<string>;
  /** #5556 — the coordinates the brand's Sizes setting leaves out, each with its plan (`sizesLeftOut`). Absent when it takes none. */
  sizesOff?: SizesLeftOut['off'];
  /** #5556 — the members carrying the deprecation mark, by id (`markedIn`). Absent when none. */
  marked?: ReadonlySet<string>;
};
/** #5556 — the children of `set` marked deprecated, by id: read off the live set every check, as `retainedOf` is, and only on
 *  a set whose record lists some, or a single-component def, which has no set to hold the record. */
export const markedIn = (set: unknown, single: boolean): Set<string> => {
  const s = set as { getSharedPluginData?(ns: string, k: string): string; children?: readonly { id?: unknown; description?: unknown }[] };
  const out = new Set<string>();
  if (single || s.getSharedPluginData?.(NS, RETAINED_KEY)) for (const c of s.children ?? []) if (String(c.description ?? '').startsWith(DEPRECATED_MARK)) out.add(String(c.id));
  return out;
};

/** #2831 — Figma's answer to `getPublishStatusAsync`: never published, published and unchanged, or published and edited
 *  since. */
export type PublishStatus = 'UNPUBLISHED' | 'CURRENT' | 'CHANGED';
/** Whether a status is a published one: a set consumer files can hold instances of. */
export const isPublished = (s: PublishStatus | undefined): boolean => s === 'CURRENT' || s === 'CHANGED';

/**
 * WHAT AN UPDATE BREAKS FOR LIBRARY CONSUMERS (#2831). Once a set is published, a consumer file holds instances of its
 * members, and some of what an update does reaches those instances:
 *
 *   drop        a member the plan no longer has. The update keeps it and marks it deprecated (Q2), so consumer
 *               instances of it now point at a deprecated member.
 *   replace     a layer replaced instead of updated in place: consumer overrides on that layer are lost.
 *   private     the set renamed to a name starting with `_` or `.`, which Figma hides from publishing: the set leaves
 *               the library for every consumer.
 *   property    a component property removed or retyped: consumer overrides of it are dropped.
 *   layer       a layer the plan no longer has, which the update removes (#2864). Often it is one the plan renamed, and
 *               the new name is added beside it: consumer overrides on the removed layer are lost all the same. A
 *               `part` entry in the renames ledger renames it in place instead, keeping every override, so the line
 *               names the layer the plan adds under the same parent as the likely new name.
 *
 * Nothing here for a set that is not published: the same changes reach no other file.
 */
export type Breaking =
  | { kind: 'drop'; member: string }
  /** #3392 — a member merged into another and removed: instances of it in files that use the library stop updating. */
  | { kind: 'merge'; member: string; into: string }
  /** #5556 — members removed by the Sizes setting. The apply's alone: the check asks first. */
  | { kind: 'size'; members: number }
  | { kind: 'replace'; member: string; path: string; reason: string }
  | { kind: 'private'; from: string; to: string }
  | { kind: 'property'; name: string; change: 'removed' | 'retyped'; from?: string; to?: string }
  | { kind: 'layer'; path: string; members: number; added?: string[] };

export type MemberState = 'current' | 'update' | 'handEdited' | 'unstamped' | 'noBaseline' | 'revisionUnknown';

type Change = { part: string; field: string; from: string; to: string; members: number; sample: string[] };
/** #6418: every variant each change was found on. Beside the preview and not in it: what is posted and hashed names the first three. */
const variants = new WeakMap<Change, Set<string>>();
const foundOn = (c: Change, member: string): void => {
  if (c.sample.length < 3) c.sample.push(member);
  variants.set(c, (variants.get(c) ?? new Set()).add(member));
};
/** Was this change found on any of these variants? */
export const changesOn = (c: Change, members: readonly string[]): boolean => { const on = variants.get(c) ?? new Set(c.sample); return members.some((m) => on.has(m)); };
type Prop = { name: string; type: string; from?: string; to?: string };
type Choice = 'drops' | 'handEdits' | 'noBaseline' | 'axisCollapse';

export type SetPreview = {
  set: string;
  page: string;
  setKey: string;
  previewHash: string;
  /** #6631 — which hand edits the set holds (`editsPrintOf`). Absent when nothing differs from its record. */
  editsPrint?: string;
  /** #5484 — those edits as a person reads them (`editList`), for the panel. Outside the hash. Absent when none, and unless asked for (`lists`). */
  editList?: ListedEdit[];
  counts: { members: number; current: number; update: number; add: number; drop: number; rename: number; handEdited: number; noBaseline: number; unstamped: number; revisionUnknown: number; reapplied: number;
    /** Of `noBaseline`, those whose record is from an earlier format (#2379 review). */
    earlierRecord?: number;
    /** Members not where the plan's grid puts them (`gridMoves`): moved, never rewritten. Absent when none. */
    move?: number;
    /** #4929 — members off the plan that an earlier update already kept and marked deprecated (`retainedOf`): not drops
     *  again, and nothing for the update to do. Absent when none, so a set without any hashes as it did before. */
    retained?: number;
    /** #5556 — turned-off members with work left: to remove, or to keep and mark. Absent when none. */
    sizesOff?: number };
  /** #2831 — the set's publish status, when it is published (`CURRENT` or `CHANGED`). Absent for a set that is not,
   *  so an unpublished set's preview, and its hash, are what they were. In the hash: a set published between the check
   *  and the confirm refuses the confirm. */
  publish?: PublishStatus;
  /** #2956 (owner decisions 2026-11-17) — the set's updates are off, and who turned them off (`updates-off.ts`). The apply
   *  leaves the set as it is and reports it calmly. In the hash: a set turned off or back on between the check and the
   *  confirm refuses the confirm. Absent while its updates are on, so such a set's preview, and its hash, are as before. */
  updatesOff?: UpdatesOff;
  /** #2759 — the set is in the file under an earlier def id, which the apply renames to the current one in place. */
  setRename?: { from: string; to: string };
  /** #5629 — the old sets a combined set leaves in the file (the ledger's `combine`), while there is work on one: placed
   *  instances to move here (`instances`), and those that stay because someone edited their variant by hand (`stay`). Each
   *  is kept, named `as`, and marked deprecated. In the set's `previewHash`. Absent when none is due. */
  combine?: { set: string; as: string; instances: number; stay: number; unbuilt?: number; own?: number; held?: number; refused?: number; marked?: true }[];
  /** #2831 — what this update breaks for library consumers (`breakingOf`). Absent for a set that is not published, or
   *  where nothing breaks. */
  breaking?: Breaking[];
  /** #2864 — each layer the update removes, by path, with how many members it removes it from. Only members the update
   *  acts on count: one with a layer added or removed by hand is skipped whole, so nothing on it is removed. Absent when
   *  none. Never capped. */
  removedLayers?: { path: string; members: number }[];
  /** #3025 — each layer the update replaces, per member, as `replacements` lists it, but only on members the update acts
   *  on: one with a layer added or removed by hand, or one that would need replacing itself, is skipped whole, so nothing
   *  on it is replaced. The member itself (path `.`) is not here. Absent when none. Never capped: `breakingOf` counts it. */
  replacedLayers?: { member: string; path: string; reason: string }[];
  /** #5466 (owner decision C) — each layer the update rebuilds with a new id, by its path in the file, with how many members
   *  it rebuilds it on: one it replaces for a type change, and one it removes whose name the plan builds again at another
   *  path (`rebuiltIn`). A layer it moves keeps its id, and one it only removes is not built again: neither is here. The
   *  same members as `replacedLayers`. `ifOverwritten`: how many of those members the update skips whole, rebuilding
   *  nothing, unless their hand edits are overwritten. Absent when none, or when the set's updates are off. */
  rebuiltLayers?: { path: string; members: number; ifOverwritten?: number }[];
  /** #6969 — the up-to-date variants whose record holds a person's edit as built, with where. The update writes that down, and nothing else on them.
   *  Absent when none, or when it writes no variant of the set. */
  recorded?: { member: string; paths: string[] }[];
  /** #5891 — the members an update that didn't finish was part-way through (`editsOn`). Absent when none. */
  partWay?: string[];
  /** #6921 — the variants where the update writes "Strokes included in layout" over a value that may be somebody's: named, not kept. Absent when none. */
  strokesUnsure?: string[];
  /** #5984, #6968 — a record here misses links Prism3 added or renamed after it, so an update records them first. Absent when none does. */
  lateLinks?: true;
  blockers: Reason[];
  /** #3421 — every blocker is a variable or a text or effect style the plans name that the file lacks: what the brand's
   *  Theme writes. Update file runs Theme first, so it checks such a set again after Theme and updates it in the same run.
   *  Also a set whose other blockers are only components a target blocked this way adds (#3770). Absent otherwise. */
  themeBlocked?: true;
  axes: { from: string[]; to: string[]; renames: { from: string; to: string }[] };
  properties: { add: Prop[]; edit: Prop[]; rename: Prop[]; retype: Prop[]; remove: Prop[] };
  /** #5895 — the names of the properties the plan doesn't have and nothing shows Prism3 made: kept, and named. Not a
   *  change, so a set holding one still reads up to date. Absent when none. */
  keptProperties?: string[];
  /** #5895 — Prism3's own properties someone renamed, each with the name Prism3 gave it: kept, and named. Absent when none. */
  renamedProperties?: { name: string; was: string }[];
  /** #6417 — Prism3's own properties whose default isn't one it wrote, as words typed over a label are: kept, and named. `unrecorded`:
   *  nothing says who wrote it. Absent when none. */
  ownDefaults?: OwnDefault[];
  /** #5929 — Prism3's own icon swaps whose preferred values aren't the ones it wrote: kept, and named. `unrecorded` as above. Absent when none. */
  ownOptions?: OwnDefault[];
  /** #6953 — an icon read as Prism3's own, renamed, which the update replaces: nothing tells that from one swapped in whose original was
   *  deleted, so each is named, with the variants that show it. Absent when none. */
  renamedIcons?: RenamedIcon[];
  /** #5895 — on a set with no record, the second slot properties the build merges into the plan's (#5577). Nothing shows
   *  whose they are, so they are named. Absent when none. */
  mergedSlots?: string[];
  changes: Change[];
  replacements: { member: string; path: string; reason: string }[];
  adds: string[];
  drops: string[];
  /** #5556 — the members the brand's Sizes setting turned off, never among `drops`, each with what keeps it (`readSizes`,
   *  outside the hash: the removal counts again). Absent when none. */
  sizesOff?: SizeOff[];
  /** #5556 — the id of every variant this read judged, so the removal can tell one added since. Set beside `sizesOff`,
   *  and non-enumerable: no answer posted from the preview holds it. */
  sizesSeen?: ReadonlySet<string>;
  /** #5556 — the turned-off sizes other components nest, so kept for them, by size. Absent when none. */
  sizesFor?: Record<string, string[]>;
  /** #5556 — members the plan has again that still carry the deprecation mark: the update takes it off. Absent when none. */
  restored?: string[];
  /** #3392 — the members an axis the ledger merges collapses, each with the member it merges into: an update swaps its
   *  placed instances onto that member at the width they had, then removes it. Absent when there are none. `own`
   *  (#5896): it holds a person's work, or nothing can show whether it does, so unless hand edits are
   *  overwritten the whole set is left as it is (`waitsFor`). `face`: how it looked at this read, so Overwrite takes only the
   *  edits this read listed. `linked`: the plan whose links its record misses (#5984), where it misses some. `other`: the nested
   *  parts edited on the variant that stays. */
  merges?: { member: string; into: string; own?: true; face?: string; linked?: string; other?: string[] }[];
  /** #5896 — the sets that use a variant this one merges away, and that the update leaves as they are, so this set waits (`holders`), and
   *  the ones that lose it because nobody updates them any more; `loose`: the variants moved out of their set that do. Absent when none. */
  /** #6917 — the sets this one nests that wait, where it is drawn with what they don't have yet, so it waits too (`needsLine`). Absent when none. */
  needs?: string[];
  heldBy?: HeldBy[]; frees?: string[]; loose?: string[];
  /** #6851 — the placed instances of a variant this merges away that can't go with it, so this set waits (`staysFor`). Absent when none. */
  stay?: string[];
  /** #6824 — where the set sits, by its parent's id and its place there: moved by hand between the check and the write, the set waits
   *  (`CheckedSet.drawn`). Absent for a component built alone. */
  place?: string;
  /** Every coordinate member with no stamp, by name: skipped by the update, never a drop (#2283). */
  unstamped: string[];
  /** The unstamped members Adopt may claim: each is the match for a planned coordinate (renames and axis changes
   *  applied, as for every member), with no other member landing there ahead of it. */
  adoptable: string[];
  /** The unstamped members on a planned coordinate another member is the match for, and whether that member is
   *  Prism3's. Adopt leaves them as they are: claiming one would put two members on one coordinate. */
  held: { member: string; byPrism3: boolean }[];
  renames: { from: string; to: string }[];
  /** #2265 PR 2 — every rename an update makes, by member name: the matched members' (`renames`) and, under an
   *  added axis, the dropped members' too, so the set never holds two axis lists (#1780). In the plan's segment
   *  order. Collapsing members are not moved: an update refuses a set that has them. */
  moves: { from: string; to: string }[];
  possibleRenames: { from: string; to: string }[];
  /** `lost` (#2673): the edit is at or under a layer the update removes or replaces, so an apply that wrote the member
   *  would rebuild it without the edit. Always a conflict. Under Keep and Accept the apply skips the member. Absent
   *  otherwise. */
  /** `layer` (#6419): this path is a layer added or removed by hand, or one inside it, so a count of edits can tell a rename. */
  handEdits: { member: string; path: string; conflict: boolean; structural: boolean; lost?: true; layer?: 'added' | 'removed' }[];
  /** #2865 (owner decision A) — the def's summary, to write as the description of the set (or, for a single-component
   *  def, of each component) whose description is still Prism3's (`descriptionIsOurs`) and differs from it. `from` is
   *  each different description it replaces, once. In the set's `previewHash`. Absent when none is due. `each` (#5123
   *  step 4): a single-component def's components that carry a description of their own (`standaloneComponentDescription`:
   *  an icon's brief and keywords), each component's name to its text, for the components due; `to` is the def's. */
  description?: { to: string; from: string[]; nodes: number; each?: Record<string, string> };
  /** #2865 — how many nodes keep a description a designer changed after Prism3's record, though the summary differs:
   *  the update leaves them, and the check says so. Absent when none. */
  descriptionKept?: number;
  /** #2882 (owner decision A) — the engine half of every member stamp the check read, each once: the engines this set
   *  was last written or checked by (`restampMembers` rewrites the half on unchanged members, #2379). The publish
   *  description's range for the set starts at the oldest. Outside the set's `previewHash`: the stamps are in its
   *  fingerprint already. Absent when no member is stamped. */
  engines?: string[];
  /** #2265 PR 2 — every matched member that is not current, with how it reads; what an apply acts on. Current
   *  members are left out, so a set with nothing to do carries an empty list. Never capped: an apply must see all. */
  states: { member: string; state: Exclude<MemberState, 'current'>; earlierRecord?: true;
    /** #2413 — a member edited by hand with a layer added or removed that also draws wrong: its drawn faults, each as
     *  `faultLine` writes it, so the apply's skip names the damage it leaves. Absent otherwise. */
    damaged?: string[];
    /** #2674 — the same member, its prototype reactions pointing at a member no longer in the set: the apply skips it,
     *  so they are left dangling, and its skip says so. Absent otherwise. */
    dangling?: true;
    /** #2956 point 2 (owner decision 2026-10-23) — a member edited by hand whose update changes its structure: a layer
     *  the plan adds, removes, replaces or moves into a new frame. Under Keep and Accept the apply skips it whole and
     *  names it; Overwrite writes it. Absent otherwise, and on a member whose layer was added or removed by hand, which
     *  every choice skips. */
    restructured?: true;
    /** #3907 — the member is behind today's plan apart from any hand edit: its plan or a revision reaching it moved, or
     *  it draws or reacts other than its plan, or an update stopped on it. An apply that skips such a member leaves it
     *  out of date, so the as-built ledger does not record its set as built from today's def (`ledgerAfter`). Absent
     *  for a member whose only difference is the designer's own edit. */
    behind?: true }[];
  /** #2188 Q173 — the members an update moves to their place in the grid, by name (`gridMoves`). Absent when none. */
  positions?: string[];
  /** #2542 (owner decision Q245.2 A) — the WHOLE SET moves on its page, to where a fresh build would place it
   *  (`respaceSets`), so the visible gap between sets, furniture included, is `SET_GAP` (#2723). Absent when it stays. */
  setMove?: { from: { x: number; y: number }; to: { x: number; y: number } };
  /** #2803 (owner decision Q379 A) — the set's canvas furniture the page lacks or holds out of place (`furnitureDue`),
   *  which the apply draws, touching no member. Absent when the furniture is current, or the def has none. */
  furniture?: FurnitureDue;
  /** #7009 — the ids of the set's furniture that still reads as drawn (`drawnPieces`), which the redraw clears. Non-enumerable,
   *  as `sizesSeen` is. */
  drawnIds?: ReadonlySet<string>;
  needsChoice: Choice[];
  /** Of `blockers`, those Adopt clears by claiming the members they name (`setRefusal`), so it is not refused for
   *  them. Absent when none. */
  adoptClears?: string[];
  /** Entries left out of a list past `LIST_CAP`, per list, in the copy an agent is sent (`sentOf`). Absent from a check's own. */
  truncated?: Record<string, number>;
  /** #2649 — the set still holds its rows behind booleans, and the plan holds them in a native slot: every placed
   *  instance's visible rows, in order, as they move into the slot, and what can't carry over (`slot-migration.ts`).
   *  In the set's `previewHash`, so an instance changed after the check refuses the confirm. Absent otherwise. */
  slotMigration?: SlotMigration;
  /** #3225 — the set's slot still holds its plain text, and the plan moves it to a TEXT property beside the slot: every
   *  placed instance whose body needs carrying, and what the update does with it (`slot-text-migration.ts`). In the
   *  set's `previewHash`, as `slotMigration` is. Absent otherwise. */
  slotTextMigration?: SlotTextMigration;
  /** #5094 — the set's members still nest an instance whose text the plan holds as the set's own TEXT property (the
   *  ledger's `nest-text`): every placed instance whose nested value needs carrying, and what can't carry over
   *  (`nest-text-carry.ts`). In the set's `previewHash`, as `slotMigration` is. Absent otherwise. */
  nestTextCarry?: NestTextCarry;
  /** #3796 review B2 — a slot carry kept on the set that this version can't read (`slot-carry.ts`): ignored, named, and
   *  cleared by the set's next write. Absent when none. */
  carryUnreadable?: CarryKind[];
};

/** The field a reaction difference is named under (#2466). DRAFT wording. */
export const REACTIONS = 'prototype reactions';

/** The reactions the plan gives one member and the ones it holds, as `reactions.ts` reads them; `null` for a member
 *  of a set out of scope, or one read off a host with no reactions to read. */
export const memberReactions = (planned: ReadonlyMap<string, PlannedReaction[]>, plan: AnatomyPlan, m: HostMember): { planned: ReadReaction[]; read: ReadReaction[] } | null => {
  const name = planComponentName(plan);
  const want = planned.get(name);
  if (!want || !m.snap.reactions) return null;
  return { planned: want.map((r) => plannedRead(name, r)), read: m.snap.reactions };
};

/** Each list an agent is sent is capped, so a whole-library preview stays a few mailbox chunks (§6). */
export const LIST_CAP = 500;
/** A set's preview as an agent is sent it (#6462): its long lists cut, `truncated` saying by how many. ONLY FOR SENDING. The
 *  update decides from the whole lists which edits it keeps, so a cut one there is work it writes over. */
export const sentOf = (p: SetPreview): SetPreview => {
  const truncated: Record<string, number> = {}, out: Record<string, unknown> = { ...p };
  for (const k of ['changes', 'replacements', 'adds', 'drops', 'unstamped', 'renames', 'possibleRenames', 'handEdits', 'positions'] as const) {
    const l = p[k];
    if (l && l.length > LIST_CAP) { truncated[k] = l.length - LIST_CAP; out[k] = l.slice(0, LIST_CAP); }
  }
  return (Object.keys(truncated).length ? { ...out, truncated } : p) as SetPreview;
};

const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};
const keyOf = (pairs: readonly (readonly [string, string])[]): string =>
  [...pairs].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([a, v]) => `${a}=${v}`).join(', ');

/** Children the host has and the plan does not, walked by name, each as a path relative to the member.
 *  A GLYPH's contents are not walked: they are what Figma's SVG importer made of `glyphSvg`, unnamed and
 *  never in the plan, so every glyph would otherwise read as carrying children the update must remove. */
const extraChildren = (plan: AnatomyPlan['root'], node: SnapNode, path: string, out: { path: string; layer: SnapNode }[]): void => {
  if (plan.type === 'GLYPH') return;
  const planned = new Map((plan.children ?? []).map((c) => [c.name, c] as const));
  for (const k of node.children ?? []) {
    const p = path === '.' ? k.name : `${path}/${k.name}`;
    const cp = planned.get(k.name);
    if (!cp) out.push({ path: p, layer: k });
    else extraChildren(cp, k, p, out);
  }
};

/** #5466 — the names of the plan's parts an update builds fresh: each the file has no node for at its place, everything
 *  under it included, but one a move lands there (`landed`), which keeps its node. A part of another type is a
 *  replacement, listed on its own, and everything under it is built fresh too. */
const freshParts = (plan: AnatomyPlan['root'], node: SnapNode | undefined, path: string, landed: ReadonlySet<string>, out: Set<string>): void => {
  for (const c of plan.children ?? []) {
    const p = path === '.' ? c.name : `${path}/${c.name}`;
    if (landed.has(p)) continue;
    const k = node?.children?.find((x) => x.name === c.name);
    if (!k) out.add(c.name);
    freshParts(c, k && fits(c, k) ? k : undefined, p, landed, out);
  }
};
/** #5466 — in a layer the update removes, the topmost layers whose part it builds again elsewhere (`freshParts`): rebuilt
 *  with a new id. One moved out of it first (`movedFrom`) keeps its id. An instance's own layers are its main's. */
const rebuiltIn = (node: SnapNode, path: string, fresh: ReadonlySet<string>, movedFrom: ReadonlySet<string>, out: string[]): void => {
  if (movedFrom.has(path)) return;
  if (fresh.has(node.name)) { out.push(path); return; }
  if (node.type !== 'INSTANCE') for (const k of node.children ?? []) rebuiltIn(k, `${path}/${k.name}`, fresh, movedFrom, out);
};

/** The field a move into a new frame is listed under (#2595). DRAFT wording. */
export const MOVES = 'moves into';

/**
 * #3206: WHICH MEMBER EACH NESTED INSTANCE IS, read off the host. `diffAnatomy` holds a nested instance to its SET
 * (`nestTarget`) but not to the member inside it (`nestVariant`, which it has no independent name for), so an update that
 * left a FieldLabel on `emphasis=secondary` where the plan resolves `emphasis=primary` verified as matching. Here the
 * instance's main component, as the snapshot read it (`getMainComponentAsync`), is compared with the plan's coordinate
 * axis by axis: the same axes, each with the plan's value, in whatever order the file names them. The expected side is
 * the plan's own `nestVariant`, never the executor's resolver (`resolveNestMember`), so the check stays independent of
 * what it checks (docs/34). Only a member of a set is held: an instance of a plain component of that name has no
 * coordinate (the executor takes the plain component first, and `nestTarget` covers it). An instance kept as a hand edit
 * (`keep`), or under a kept node, is the designer's and is not read: a kept member root keeps its own fields, and its
 * parts are still read. ONE CHECK FOR BOTH SIDES (#3242): the apply's verify reads it after the write, and the dry run
 * reads it to judge a member, so a member whose stamp and record read current but whose nested instance is another
 * member reads "to update" rather than current.
 */
export type NestFault = { part: string; set: string; member: string; plan: string };
/** A nested-member fault as the verify lists it: `<path>.nestVariant: <set>/<member> (the plan says <set>/<coordinate>)`. */
export const nestFaultLine = (f: NestFault): string => `${f.part}.nestVariant: ${f.set}/${f.member} (Prism3 expects ${f.set}/${f.plan})`;
export const nestedMemberFaults = (plan: AnatomyPlan['root'], snap: SnapNode, keep: ReadonlySet<string>): NestFault[] => {
  const out: NestFault[] = [];
  const coordOfName = (n: string): Map<string, string> => {
    const m = new Map<string, string>();
    for (const kv of n.split(',')) { const i = kv.indexOf('='); if (i > 0) m.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim()); }
    return m;
  };
  const walk = (pn: AnatomyPlan['root'], sn: SnapNode | undefined, at: string): void => {
    if (!sn) return;
    const want = (pn as { nestVariant?: Record<string, string> }).nestVariant;
    if (String(pn.type) === 'NESTED_INSTANCE') {
      // Held as the content check holds a field: the instance kept, or a node above it other than the member's root.
      if ([...keep].some((k) => at === k || at.startsWith(`${k}/`))) return;
      const main = sn.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined;
      if (!want || sn.type !== 'INSTANCE' || !main || main.parent?.type !== 'COMPONENT_SET') return;
      const got = coordOfName(String(main.name ?? ''));
      const axes = Object.entries(want);
      if (got.size !== axes.length || axes.some(([k, v]) => got.get(k) !== v)) {
        out.push({ part: at, set: String(main.parent?.name ?? ''), member: String(main.name ?? ''), plan: axes.map(([k, v]) => `${k}=${v}`).join(', ') });
      }
      return;
    }
    const kids = sn.children ?? [];
    for (const c of pn.children ?? []) walk(c, kids.find((k) => k.name === c.name), at === '.' ? c.name : `${at}/${c.name}`);
  };
  walk(plan, snap, '.');
  return out;
};

/**
 * #3076: EACH SLOT WHOSE INSTANCE IS NOT THE COMPONENT THE PLAN NAMES FOR IT, by path. `diffAnatomy` holds a slot
 * (`INSTANCE_SWAP`) only to being an instance (`swapTarget`'s check in `anatomy-readback.ts`: the set's default is a node
 * id the plan has no side of), so a designer who swapped the search field's clear icon to the brand's own read as a hand
 * edit that nothing the update writes touches, even under a plan that moves that slot's default. The update does move it
 * (the apply edits the set's INSTANCE_SWAP default), so the swap is a conflict. Compared by component NAME, as the as-built
 * record names a main (`member-baseline.ts`, v3): the set's name for a member of a set, the component's own otherwise.
 * Like every other conflict where the plan moved, it can over-report (the plan moved elsewhere, and the slot differs only
 * by the designer's swap); it never hides one.
 */
export const slotRepoints = (plan: AnatomyPlan['root'], snap: SnapNode): string[] => {
  const out: string[] = [];
  const walk = (pn: AnatomyPlan['root'], sn: SnapNode | undefined, at: string): void => {
    if (!sn) return;
    if (String(pn.type) === 'INSTANCE_SWAP' && pn.swapTarget && sn.type === 'INSTANCE') {
      const main = sn.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined;
      const owner = main?.parent?.type === 'COMPONENT_SET' ? main.parent.name : main?.name;
      if (owner !== undefined && owner !== pn.swapTarget) out.push(at);
    }
    const kids = sn.children ?? [];
    for (const c of pn.children ?? []) walk(c, kids.find((k) => k.name === c.name), at === '.' ? c.name : `${at}/${c.name}`);
  };
  walk(plan, snap, '.');
  return out;
};

/** #2595 — the file's children an update MOVES into a frame the plan inserts, walked as the executor walks: under
 *  every node the file holds for a plan node, by the executor's own rule (`adoptions`), with a node a designer edited
 *  by hand left out as the executor leaves it. Each with its path now, its path after, and the plan node it becomes.
 *  A moved node is walked too, at its new place (`path`), as the executor configures it there; `file` is its path now.
 *  A moved node of a type the plan cannot configure is not moved: the executor rebuilds it, so it stays a removal. */
const HOST_TYPE: Record<string, string> = { TEXT: 'TEXT', NESTED_INSTANCE: 'INSTANCE', CONTENT_SLOT: 'SLOT', GLYPH: 'FRAME', FRAME: 'FRAME' };
const fits = (plan: AnatomyPlan['root'], node: SnapNode): boolean =>
  plan.type === 'INSTANCE_SWAP' ? node.type === 'INSTANCE' || node.type === 'FRAME' : node.type === HOST_TYPE[plan.type];
const movesOf = (plan: AnatomyPlan['root'], node: SnapNode, path: string, edited: ReadonlySet<string>, out: { from: string; to: string; plan: AnatomyPlan['root']; host: SnapNode }[], file = path): void => {
  if (plan.type === 'GLYPH' || node.type === 'INSTANCE') return;
  const kids = node.children ?? [];
  const at = (name: string): string => (path === '.' ? name : `${path}/${name}`);
  const was = (name: string): string => (file === '.' ? name : `${file}/${name}`);
  const move = (from: string, to: string, pc: AnatomyPlan['root'], k: SnapNode): void => {
    out.push({ from, to, plan: pc, host: k });
    movesOf(pc, k, to, edited, out, from);
  };
  const mv = adoptions(plan.children ?? [], kids.map((k) => k.name), edited, path);
  for (const [g, into] of mv) {
    const k = kids.find((x) => x.name === g)!;
    const pc = plan.children!.find((c) => c.name === into)!.children!.find((x) => x.name === g)!;
    if (fits(pc, k)) move(was(g), `${at(into)}/${g}`, pc, k);
  }
  // #5466 — and each it LIFTS out of a frame the plan removes (`lifts`), to the node itself or into a gained frame.
  const lf = lifts(plan.children ?? [], kids.map((k) => ({ name: k.name, type: k.type, children: (k.children ?? []).map((g) => ({ name: g.name })) })), edited, path);
  for (const [old, into] of lf) {
    const [f, g] = old.split('/');
    const k = kids.filter((x) => x.name === f).flatMap((x) => x.children ?? []).find((x) => x.name === g);
    const pc = into === '.' ? plan.children!.find((c) => c.name === g) : plan.children!.find((c) => c.name === into)?.children?.find((x) => x.name === g);
    if (k && pc && fits(pc, k)) move(was(old), into === '.' ? at(g) : `${at(into)}/${g}`, pc, k);
  }
  for (const c of plan.children ?? []) {
    const k = kids.find((x) => x.name === c.name);
    if (k && fits(c, k)) movesOf(c, k, at(c.name), edited, out, was(c.name));
  }
};

/** Fills the host has where the plan has none, each as a path relative to the member and the file's paint, named
 *  (#2335). The executor clears such a fill (`claimDefaults`: nobody asked for a fill means no fill), so the update
 *  removes it, but the read-back checks only the paints a plan declares, and a plan with no fill declares nothing
 *  to check. A text button's hover wash, dropped by "Text & icon only" (#2324), was cleared with no line saying so.
 *  TEXT is left out, as the executor leaves it (an unpainted label is reported, never cleared), and so is an
 *  instance, whose fills are its main's. A GLYPH's imported contents are not walked, as in `extraChildren`. */
const droppedFills = (plan: AnatomyPlan['root'], node: SnapNode, path: string, ports: ReadPorts, out: { part: string; file: string }[]): void => {
  const fills = node.fills;
  if (node.type !== 'TEXT' && node.type !== 'INSTANCE' && !plan.paints?.fills && !plan.gradientFill && Array.isArray(fills) && fills.length)
    out.push({ part: path, file: fills.map((f) => paintText(f, ports)).join(' + ') });
  if (plan.type === 'GLYPH' || node.type === 'INSTANCE') return;
  const planned = new Map((plan.children ?? []).map((c) => [c.name, c] as const));
  for (const k of node.children ?? []) {
    const cp = planned.get(k.name);
    if (cp) droppedFills(cp, k, path === '.' ? k.name : `${path}/${k.name}`, ports, out);
  }
};
/** One paint as a designer would find it: the variable it binds, or its color. */
const paintText = (raw: unknown, ports: ReadPorts): string => {
  const p = (raw ?? {}) as { type?: unknown; visible?: unknown; color?: { r: number; g: number; b: number }; opacity?: unknown; boundVariables?: { color?: { id?: unknown } } };
  const id = p.boundVariables?.color?.id;
  const hex = (c: { r: number; g: number; b: number }): string =>
    `#${[c.r, c.g, c.b].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('')}`;
  const what = typeof id === 'string' ? (ports.varName(id) ?? `a variable this file does not have (${id})`)
    : p.type === 'SOLID' && p.color ? hex(p.color)
    : String(p.type).startsWith('GRADIENT') ? 'a gradient' : p.type === 'IMAGE' ? 'an image' : p.type === 'VIDEO' ? 'a video' : 'a paint';
  const opacity = typeof p.opacity === 'number' && p.opacity < 1 ? ` at ${Math.round(p.opacity * 100)}%` : '';
  return `${what}${opacity}${p.visible === false ? ', hidden' : ''}`;
};

/** The stamp shape (#2300), defined with the ownership check it serves in `member-baseline.ts` and re-exported for
 *  the readers that already import it from here. */
export { STAMP_SHAPE } from './member-baseline';

/**
 * THE MEMBERS AS PRISM3 OWNS THEM (#2300): a member whose stamp is malformed, or whose as-built record names
 * ANOTHER member of the set (a Figma Duplicate copies both, so a copy's record names its original), reads as
 * not built by Prism3. Its stamp is blanked here, once, so every reading below (drops, matches, Adopt, the
 * capture) treats it as a designer's own member. The test is `builtByPrism3`, shared with the executor's LAY OUT
 * pass (#2510), so the apply never moves a member this reads as a designer's.
 */
export const ownedView = (host: HostSetView): HostSetView => {
  const read = (m: HostMember): OwnershipRead => ({ id: m.id, stamp: m.stamp, recordId: m.baseline?.id });
  const owned = builtByPrism3(host.members.map(read));
  return { ...host, members: host.members.map((m) => (m.stamp && !owned(read(m)) ? { ...m, stamp: '' } : m)) };
};

/**
 * THE GRID AN UPDATE MOVES MEMBERS INTO (#2188, owner decision Q173: "an in-place update reports it as moves"). The
 * members that are not where the plan's grid puts them, read by name, for EVERY def and on BOTH axes (#2519): the
 * executor's LAY OUT pass (`applyComponentPlan`) lays every set out from `planSetLayout`, so a set laid out in an
 * earlier order (the canvas-furniture pilot's grouped rows, #2471; one axis value order in every def, #2501) has
 * members at another x as well as another y, and an update that re-lays the grid moves them. The cell tops and lefts
 * are worked out as that pass works them out from the members' sizes: the grid starts 24 in, rows and columns sit 24
 * apart, a row is as tall as its tallest member and a column as wide as its widest. A move rewrites no member: the
 * update's apply re-lays the grid and keeps every id. A member not built by Prism3 is never one of them (#2325,
 * #2464), adoptable or not; it still counts toward its row's height and its column's width, as the executor counts it.
 */
export const gridMoves = (plans: AnatomyPlan[], members: readonly HostMember[], labelColumn = 0): string[] => {
  if (!plans.length) return [];
  let cells: { name: string; row: number; col: number }[];
  try { cells = planSetLayout(plans, 'gridMoves').cells; } catch { return []; }
  const cellOf = new Map(cells.map((c) => [c.name, c] as const));
  const PAD = 24, GAP = 24;
  const num = (v: unknown): v is number => typeof v === 'number';
  const placed = members.filter((m) => cellOf.has(m.name) && num(m.snap.x) && num(m.snap.y) && num(m.snap.width) && num(m.snap.height));
  const colW: number[] = [];
  const rowH: number[] = [];
  for (const m of placed) {
    const c = cellOf.get(m.name)!;
    colW[c.col] = Math.max(colW[c.col] ?? 0, m.snap.width as number);
    rowH[c.row] = Math.max(rowH[c.row] ?? 0, m.snap.height as number);
  }
  // Columns at least the set's recorded label width, members centered in the extra (#2705), as the executor lays them.
  const cols = labelColumns(colW, labelColumn);
  // Sparse arrays, reduced as the executor reduces them: a row or column with no member adds nothing.
  const at = (arr: number[], n: number): number => PAD + arr.slice(0, n).reduce((a, b) => a + (b || 0) + GAP, 0);
  return placed.filter((m) => {
    if (!m.stamp) return false;
    const c = cellOf.get(m.name)!;
    return Math.abs((m.snap.x as number) - at(cols.width, c.col) - (cols.inset[c.col] ?? 0)) > 0.5 || Math.abs((m.snap.y as number) - at(rowH, c.row)) > 0.5;
  }).map((m) => m.name);
};

/**
 * WHAT AN UPDATE REFUSES A SET FOR, READ OFF ITS DRY RUN (#2592). One test, run by the dry run, which lists what it
 * returns as a blocker on the set, and so by the apply, whose preflight refuses every set with a blocker. Two copies
 * drifted once: the dry run counted a collapse as members to mark deprecated, and the confirmed apply refused the set.
 * `names` are every child of the set as the file holds it, for a rename that would land on another child's name.
 * `null` when nothing here refuses the set. What the file lacks for the plans (a variable, a style, a nested or swapped
 * component, a font that will not load) is the dry run's other blocker list, `fileBlockers` (#2601).
 * `adoptClears` is true for the one refusal Adopt exists to clear: an axis change over members not built by Prism3.
 * Adopt claims them, so it must not be refused by it, or the set could never be updated (#2603 review).
 */
export const setRefusal = (p: Pick<SetPreview, 'needsChoice' | 'unstamped' | 'moves' | 'merges'> & { axes: { from: readonly string[]; to: readonly string[] } }, names: readonly string[]): { reason: Reason; adoptClears: boolean } | null => {
  if (p.needsChoice.includes('axisCollapse')) return { reason: WHY.collapse(), adoptClears: false };
  if (p.axes.from.join(',') !== p.axes.to.join(',') && p.unstamped.length)
    return { reason: WHY.unstamped(p.unstamped.length, p.unstamped.slice(0, 3).join('; ')), adoptClears: true };
  const after = new Set(names);
  for (const m of p.moves) after.delete(m.from);
  for (const m of p.merges ?? []) after.delete(m.member);   // merged away before the renames run (#4017)
  for (const m of p.moves) {
    if (after.has(m.to)) return { reason: WHY.renameClash(m.from, m.to), adoptClears: false };
    after.add(m.to);
  }
  return null;
};

/**
 * The dry run of one set, pure: the plan for `defId` against the set as `host` holds it.
 * `ports` resolve the host's variable and style ids to names, from the host's own catalogues.
 */
/**
 * A MEMBER'S HAND EDITS (#2265, #5891): the one rule, for the check and for the status read (`handEditsOf`). `null` with no
 * as-built record.
 *
 * With no update part-way through it, every difference from its record. With one, three kinds:
 *   · the paths that update kept as hand edits, still differing from the record;
 *   · every difference from how that update left the member (`left`), so an edit made after a stop, or after a close on a
 *     member the build hadn't reached;
 *   · with no `left`, the build was writing this member when it closed, and its changed layers can't be told from an edit.
 *     A layer that neither the record nor the plan has is still nobody's but a designer's. The rest is named (`partWay`).
 */
/** #6953: the icons on a member read as Prism3's own, renamed (`renamedByHand`): what each is called now, and what the update puts there. */
const iconsRenamed = (m: HostMember, now: Baseline, plan: AnatomyPlan, layers: ReadonlyMap<string, string>): { path: string; was: string; to: string }[] => {
  // One accepted as the baseline holds something of somebody's, so under another name it is still theirs (#6969).
  const moved = m.baseline ? baselineDiff(m.baseline, now).changed.filter((p) => !m.baseline!.accepted?.includes(p)) : [];
  if (!moved.length) return [];
  const at = nodesByPath(m.snap), parts = nodesByPath(plan.root as unknown as SnapNode) as unknown as Map<string, AnatomyPlan['root']>;
  return moved.flatMap((path) => {
    const part = parts.get(path.split('/').map((x) => layers.get(x) ?? x).join('/')), n = at.get(path);
    return part?.type === 'INSTANCE_SWAP' && part.swapTarget && n?.type === 'INSTANCE' && renamedByHand(m.baseline!, now, path, n, part.swapTarget)
      ? [{ path, was: String((n.mainComponent as { name?: unknown }).name), to: part.swapTarget }] : [];
  });
};
/** #7100: the layers an update would take away, or build again as another, that hold a note, an export setting or a dev status, by their paths in
 *  the file. No record holds those, and they go with the layer, so here each one is an edit: Keep then leaves the variant, as it does for any edit
 *  on such a layer. Nothing is read from the file unless a layer goes. */
const marksGoing = (m: HostMember, plan: AnatomyPlan, layers: ReadonlyMap<string, string>, edited: readonly string[]): string[] => {
  const live = m.live?.();
  if (!live) return [];
  const moves: Parameters<typeof movesOf>[4] = [];
  movesOf(plan.root, renamedSnap(m.snap, layers), '.', new Set(edited.map((p) => renamedPath(p.replace(/#\d+$/, ''), layers))), moves);
  const moved = new Map(moves.map((x) => [x.from, x.plan] as const)), out: string[] = [];
  // `part` is what the plan makes of `n`, and undefined where `n` goes. `at` is its path under the plan's names, which the moves go by.
  const walk = (n: SnapNode, part: AnatomyPlan['root'] | undefined, at: string, file: string): void => {
    if (!part) { const x = layerAt(live, file); if (x && marksOn(x).length) out.push(file); }
    if (n.type === 'INSTANCE' || part?.type === 'GLYPH') return;
    const seen = new Map<string, number>();
    for (const c of n.children ?? []) {
      const seg = c.name.replace(/^↳ /, ''), k = (seen.get(seg) ?? 0) + 1, name = layers.get(c.name) ?? c.name, to = at === '.' ? name : `${at}/${name}`;
      seen.set(seg, k);
      const its = moved.get(to) ?? part?.children?.find((x) => x.name === name);
      walk(c, its && fits(its, c) && !(its.type === 'INSTANCE_SWAP' && c.type === 'FRAME') ? its : undefined, to, `${file === '.' ? '' : `${file}/`}${k === 1 ? seg : `${seg}#${k}`}`);
    }
  };
  // The variant itself is never taken away.
  walk(m.snap, plan.root, '.', '.');
  return out;
};
export const editsOn = (m: HostMember, now: Baseline, plan: AnatomyPlan | undefined, layers: ReadonlyMap<string, string>, names?: Names): { changed: string[]; added: string[]; removed: string[] } | null => {
  if (!m.baseline) return null;
  const edit = baselineDiff(m.baseline, now);
  const partAt = plan ? partsOf(plan, layers) : () => undefined;
  // #6953: a component somebody renamed is still the one Prism3 put here, and the check names it (`renamedIcons`).
  if (plan && edit.changed.length) {
    const same = new Set(iconsRenamed(m, now, plan, layers).map((x) => x.path));
    if (same.size) edit.changed = edit.changed.filter((p) => !same.has(p));
  }
  // #6968: a record from before #3474 has only the whole hash of a nested part, which moves with its component, so it never matches again; and
  // an update that kept the part wrote that hash on. It can't say whether anybody changed the part, so the part itself is asked.
  if (plan && edit.changed.some((p) => wholeOnly(m.baseline!, now, p))) {
    const at = nodesByPath(m.snap);
    edit.changed = edit.changed.filter((p) => !wholeOnly(m.baseline!, now, p) || !plansOwn(at.get(p)!, partAt(p), names));
  }
  // #6900: a default of the nested set that moves to or from what Prism3 sets moves the record of it, with nothing changed. A part that
  // holds just what the plan sets has nothing of anybody's to keep.
  if (plan && edit.changed.some((p) => heldAlone(m.baseline!, now, p))) {
    const at = nodesByPath(m.snap);
    edit.changed = edit.changed.filter((p) => { const n = at.get(p)!, u = n?.unlike as Unlike | null | undefined; return !heldAlone(m.baseline!, now, p) || !setAsPlanned(n, partAt(p), names, true) || Object.keys(u?.look ?? {}).length > 0 || (u?.inside ?? []).some((e) => !insideAsPlanned(e, partAt(p), names, true)); });
  }
  // #3038: a record from before `Baseline.ink` can't say a label was recolored, and Prism3 had written no ink then. So where the
  // plan writes one now, any ink already there is somebody's.
  if (!m.baseline.ink && plan) {
    const inked = new Set<string>();
    const walk = (n: AnatomyPlan['root']): void => { if (n.nestTextInk) inked.add(n.name); n.children.forEach(walk); };
    walk(plan.root);
    for (const p of Object.keys(now.ink ?? {})) { const at = p.split('/').pop()!; if (inked.has(layers.get(at) ?? at) && !edit.changed.includes(p)) edit.changed.push(p); }
  }
  // #2781: and the words inside a nested component, the same way, but for a layer that already says what the plan does.
  if (!m.baseline.words && plan) {
    const says = new Map<string, NonNullable<AnatomyPlan['root']['nestOverrides']>>();
    const walk = (n: AnatomyPlan['root']): void => { const o = n.nestOverrides?.filter((x) => 'part' in x && x.part); if (o?.length) says.set(n.name, o); n.children.forEach(walk); };
    walk(plan.root);
    if (says.size) for (const [p, n] of nodesByPath(m.snap)) {
      const at = p.split('/').pop()!, want = says.get(layers.get(at) ?? at);
      if (want && !edit.changed.includes(p) && ((n.innerWords ?? []) as InnerWord[]).some((w) => !want.some((o) => 'part' in o && o.part === w.part && o.property === w.property && o.value === w.value))) edit.changed.push(p);
    }
  }
  // #6900: and what is set on a nested instance that Figma's list leaves out, which a record from before `Baseline.held` missed. Where it
  // moved since and isn't what the plan sets, nobody can say whose it is, so it is kept and named.
  if (plan && stillOpen(m.baseline)) {
    for (const [p, n] of nodesByPath(m.snap)) {
      const doubt = edit.changed.includes(p) ? null : heldDoubt(m.baseline, now, p, n);
      if (doubt && (doubt.look || (doubt.props && !setAsPlanned(n, partAt(p), names)) || doubt.inside.some((e) => (writesInside(e, partAt(p)) || ((e.k === 'fills' || e.k === 'icon') && settingInks(plan.component, partAt(p)?.name ?? '').length > 0)) && !insideAsPlanned(e, partAt(p), names, false, formerInks(plan, partAt(p)?.name ?? ''))))) edit.changed.push(p);
    }
  }
  // #6921: and "Strokes included in layout", which the record holds only where one was kept.
  const strokes = plan ? strokesByHand(m.baseline, now, m.stamp, memberStamp(plan), m.snap, partAt) : [];
  edit.changed.push(...strokes.filter((p) => !edit.changed.includes(p)));
  // #4392: the member's own size, against the one Prism3 builds, or the one somebody accepted.
  const offPlan = !!plan && KEEPS_SIZE.has(plan.component) && sizeMoved([plan.root.placementWidth ?? null, plan.root.placementHeight ?? null], now.size);
  const resized = offPlan && (!m.baseline.size || sizeMoved(m.baseline.size, now.size));
  if (resized && !edit.changed.includes('.')) edit.changed.push('.');
  const marks = plan ? marksGoing(m, plan, layers, [...edit.changed, ...edit.added, ...edit.removed]).filter((p) => !edit.added.includes(p)) : [];
  edit.changed.push(...marks.filter((p) => !edit.changed.includes(p)));
  if (!m.updating) return edit;
  const kept = new Set(m.updating), set = plan ? settingsSince(m.baseline, now, m.stamp, partAt) : [];   // #7099: no update leaves one of those
  const changed = edit.changed.filter((p) => kept.has(p) || marks.includes(p) || set.includes(p));
  if (m.left) {
    const since = baselineDiff(m.left, now);
    if (resized) since.changed.push('.');
    since.changed.push(...strokes);
    return { changed: [...new Set([...changed, ...since.changed])], added: since.added, removed: since.removed };
  }
  if (!plan) return { changed, added: [], removed: [] };
  const known = new Set(nodesByPath(plan.root as unknown as SnapNode).keys());
  for (const p of Object.keys(m.baseline.nodes)) known.add(p.split('/').map((x) => layers.get(x) ?? x).join('/'));
  return { changed, added: edit.added.filter((p) => !known.has(p)), removed: [] };
};

/** A member's records, with the links Prism3 added or renamed after they were written (#5984, #6968, `withLateLinks`): a layer's link counts
 *  only where its plan makes that same link, a renamed property read under its new name. */
const linkedLate = (def: string, stored: HostMember, now: Baseline, plan: AnatomyPlan | undefined, layers: ReadonlyMap<string, string>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): HostMember => {
  // And with each nested component Prism3 renamed or merged since read under its name now (`withRenamedMains`), plan or none.
  const under = withRenamedMains(stored.baseline, now, stored.snap, ledger), under0 = withRenamedMains(stored.left, now, stored.snap, ledger);
  const m = under === stored.baseline && under0 === stored.left ? stored : { ...stored, baseline: under, ...(under0 ? { left: under0 } : {}) };
  if (!plan || !m.baseline) return m;
  let parts: Map<string, AnatomyPlan['root']> | undefined;
  const linksOf = (p: string, n: SnapNode): { held: string[]; was?: Record<string, string[]>; text?: string } => {
    parts ??= nodesByPath(plan.root as unknown as SnapNode) as unknown as Map<string, AnatomyPlan['root']>;
    const part = parts.get(p.split('/').map((x) => layers.get(x) ?? x).join('/'));
    if (!part) return { held: [] };
    const want: Record<string, string | undefined> = { visible: part.visibleProp, ...(part.propertyRef ? { [part.propertyRef.field]: part.propertyRef.prop } : {}) };
    const held = Object.entries((n.componentPropertyReferences ?? {}) as Record<string, string>).filter(([f, id]) => {
      const name = id.slice(0, id.lastIndexOf('#'));
      return want[f] !== undefined && (name === want[f] || renameProperty(def, name, ledger) === want[f]);
    });
    // #6968: the id each had under a name Prism3 renamed it from. Figma keeps the suffix over a rename.
    const was = Object.fromEntries(held.map(([f, id]) => {
      const at = id.lastIndexOf('#'), name = id.slice(0, at);
      return [f, ledger.flatMap((r) => (r.kind === 'property-rename' && renameProperty(def, r.from, ledger) === name ? [`${r.from}${id.slice(at)}`] : []))];
    }));
    return { held: held.map(([f]) => f), was, ...(part.characters !== undefined ? { text: part.characters } : {}) };
  };
  const baseline = withLateLinks(m.baseline, now, m.snap, linksOf);
  const left = m.left && withLateLinks(m.left, now, m.snap, linksOf);
  return baseline === m.baseline && left === m.left ? m : { ...m, baseline, ...(left ? { left } : {}) };
};

/** #7099: and with the settings an earlier record doesn't hold (`withSettings`). Read so wherever edits are, and never written down. */
const settled = (m: HostMember, now: Baseline, plan: AnatomyPlan | undefined, layers: ReadonlyMap<string, string>): HostMember => {
  const partAt = plan ? partsOf(plan, layers) : () => undefined, baseline = withSettings(m.baseline, now, m.stamp, partAt), left = withSettings(m.left, now, m.stamp, partAt);
  return baseline === m.baseline && left === m.left ? m : { ...m, baseline, ...(left ? { left } : {}) };
};
const linkedSettled = (def: string, stored: HostMember, now: Baseline, plan: AnatomyPlan | undefined, layers: ReadonlyMap<string, string>, ledger?: readonly ComponentRename[]): HostMember =>
  settled(linkedLate(def, stored, now, plan, layers, ledger), now, plan, layers);

/** #6900: does a record leave what is set on an instance open anywhere? */
const stillOpen = (b: Baseline): boolean => !b.held || Object.values(b.held).includes(UNKNOWN_HELD);
/** What the file calls a variable and a component, by id. Without them a paint or a swap can't be read against the plan: an
 *  older record is then not asked about it, and a new one's difference stays an edit (`sure`). */
export type Names = { varName?(id: string): string | null; componentById?(id: string): string | null };
/** #6900: does an instance hold just the values its plan sets on it, and its component's default for the rest? */
const setAsPlanned = (n: SnapNode, part: AnatomyPlan['root'] | undefined, names?: Names, sure = false): boolean => {
  const defaults = (n.mainComponent as { defaults?: Record<string, unknown> } | undefined)?.defaults;
  if (!part || !defaults) return false;
  const want = new Map<string, unknown>([...Object.entries(part.nestTexts ?? {}), ...(part.nestOverrides ?? []).filter((o) => !('part' in o && o.part)).map((o) => [o.property, o.value] as const)]);
  return Object.entries((n.componentProperties ?? {}) as Record<string, { type?: unknown; value?: unknown }>).every(([k, p]) => {
    const name = k.split('#')[0]!;
    if (p.type === 'VARIANT' || (!want.has(name) && p.value === defaults[propId(k)])) return true;
    return want.has(name) && (p.type === 'INSTANCE_SWAP' ? (names?.componentById ? names.componentById(String(p.value)) === want.get(name) : !sure) : p.value === want.get(name));
  });
};
/** #6968: is the whole hash all a record holds of a nested part? */
const wholeOnly = (stored: Baseline, now: Baseline, p: string): boolean => stored.nodes[p] !== undefined && now.inst?.[p] !== undefined && stored.inst?.[p] === undefined && stored.own?.[p] === undefined;
/** #6968: all that `plansOwn` asks about. A plan that says anything else of a part writes something the questions don't cover (a color, a component or a
 *  text inside it, a place out of the flow), and there a part put back to its component's own look is a person's edit. */
const ASKED: ReadonlySet<string> = new Set(['name', 'type', 'children', 'nestTarget', 'nestVariant', 'nestExpose', 'nestOverrides', 'nestTexts', 'bound', 'layoutAlign', 'layoutGrow', 'instanceSizing', 'visibleProp', 'visible']);
/** And of a value it sets on the part. */
const OVERRIDE_KEYS: ReadonlySet<string> = new Set(['property', 'type', 'value']);
/** What Prism3's own component binds on itself, by set and variant. */
const rootBounds = new Map<string, Map<string, Record<string, string>>>();
const boundOnMain = (set: string, variant: string): Record<string, string> => {
  if (!rootBounds.has(set)) {
    const def = componentDefs.find((d) => d.id === set);
    rootBounds.set(set, new Map(def ? [...figmaAnatomyMembers(def, {})].map((p) => [coordKey(planComponentName(p)) ?? '', p.root.bound as Record<string, string>] as const) : []));
  }
  return rootBounds.get(set)!.get(coordKey(variant) ?? '') ?? {};
};
/** #6968: IS A NESTED PART JUST AS PRISM3 BUILDS IT? The variant the plan names, with the plan's values, link, exposure and place in the row, every other
 *  field and layer as its component has them, and not turned. An update would write nothing else, so nothing of anybody's is lost. Any doubt is a
 *  no, and so is a plan that wants the part otherwise than its component has it (`ASKED`, `bound`). */
const plansOwn = (n: SnapNode, part: AnatomyPlan['root'] | undefined, names?: Names): boolean => {
  const main = n.mainComponent as { name?: string; parent?: { name?: string; type?: string } | null } | undefined, u = n.unlike as Unlike | null | undefined;
  if (part?.type !== 'NESTED_INSTANCE' || !part.nestVariant || n.turned || main?.parent?.type !== 'COMPONENT_SET' || main.parent.name !== part.nestTarget) return false;
  // Nor a part the plan hides with no switch to show it, nor a value set with a key nobody reads here (a `part` among them).
  if (Object.entries(part).some(([k, v]) => v !== undefined && !ASKED.has(k)) || (part.visible !== undefined && !part.visibleProp) || part.nestOverrides?.some((o) => Object.entries(o).some(([k, v]) => v !== undefined && !OVERRIDE_KEYS.has(k)))) return false;
  const is = new Map(coordPairs(main.name ?? '')), want = Object.entries(part.nestVariant), links = Object.entries((n.componentPropertyReferences ?? {}) as Record<string, string>);
  // What the plan binds on the part, its component binds too, and the part holds it: by Prism3's own definition, and by the variable's name where the file gives it.
  const its = boundOnMain(part.nestTarget!, main.name ?? ''), held = (n.boundVariables ?? {}) as Record<string, { id?: unknown } | undefined>;
  const bound = Object.entries(part.bound ?? {}).every(([k, v]) => {
    if (its[k] !== v || !held[k]) return false;
    const got = names?.varName?.(String(held[k]!.id));
    return !names?.varName || got === v || !!got?.endsWith(`/${v}`);
  });
  const idle: readonly string[] = filledModes(n);
  return bound && is.size === want.length && want.every(([a, v]) => is.get(a) === v)
    && (n.isExposedInstance === true) === !!part.nestExpose?.length
    && Object.entries(part.instanceSizing ?? {}).every(([k, v]) => n[k] === v || idle.includes(k))
    && (n.layoutAlign ?? 'INHERIT') === (part.layoutAlign ?? 'INHERIT') && Number(n.layoutGrow ?? 0) === Number(part.layoutGrow ?? 0) && (n.layoutPositioning ?? 'AUTO') === 'AUTO'
    && links.length === (part.visibleProp ? 1 : 0) && links.every(([f, id]) => f === 'visible' && id.slice(0, id.lastIndexOf('#')) === part.visibleProp)
    && !u?.inside.length && !!u && likeMain(n) && setAsPlanned(n, part, names, true);
};
/** #6900: does an update write that on a layer inside the part? Where it doesn't, an older record's silence loses nothing. */
const writesInside = (e: Inside, part: AnatomyPlan['root'] | undefined): boolean =>
  e.k === 'icon' ? !!(part?.descendantFills || part?.literalTint) : e.k === 'fills' ? !!part?.nestTextInk : e.k === 'component' ? !!part?.nestItemPrefer?.some((x) => x.item === e.layer)
    : e.k === 'prop' && !!part?.nestOverrides?.some((o) => 'part' in o && o.part === e.layer && o.property === e.prop);
/** #6900: is what a layer inside a part shows what the plan sets there: its icons' ink (`former`: or what it once was), its words' ink, a
 *  text or a component inside it? */
const insideAsPlanned = (e: Inside, part: AnatomyPlan['root'] | undefined, names?: Names, sure = false, former: readonly string[] = []): boolean => {
  // By the end of its name, as the read-back does: the file's starts with the brand's root.
  const inked = (fills: unknown, name: string): boolean => {
    if (!names?.varName) return !sure;
    const got = names.varName(String((fills as { boundVariables?: { color?: { id?: unknown } } }[] | undefined)?.[0]?.boundVariables?.color?.id)) ?? '';
    return (fills as unknown[]).length === 1 && (got === name || got.endsWith(`/${name}`));
  };
  if (e.k === 'icon') {
    const all = (e.raw ?? []) as unknown[];
    if (part?.descendantFills) return [part.descendantFills, ...former].some((ink) => all.every((f) => inked(f, ink)));
    if (part?.literalTint) return all.every((f) => literalHeld(f, [part.literalTint!]));
    return false;
  }
  if (e.k === 'fills') return !!part?.nestTextInk && inked(e.raw, part.nestTextInk);
  // The very variant, too: another one of the same set is somebody's. An option the file's set doesn't have yet says nothing.
  if (e.k === 'component') return !!part?.nestItemPrefer?.some((x) => {
    if (x.item !== e.layer || x.prefer !== e.of) return false;
    let is: Map<string, string>;
    try { is = new Map(coordPairs(renameCoordinate(x.prefer, coordKey(e.name ?? '') ?? '', COMPONENT_RENAMES).key)); } catch { return false; }
    return Object.entries(x.variant).every(([a, v]) => !is.has(a) || is.get(a) === v);
  });
  if (e.k === 'prop') return !!part?.nestOverrides?.some((o) => 'part' in o && o.part === e.layer && o.property === e.prop && o.value === e.raw);
  return false;
};

/**
 * WHAT ON ONE MEMBER IS SOMEBODY'S EDIT, and what is damage (`all` holds both): the one reading, for the check (`dryRunSet`) and for a component's
 * status (`component-records.ts`), so the two can't disagree. `m` is the member with the links Prism3 added late.
 *
 * A DAMAGED MEMBER IS "TO UPDATE" FIRST (#2379 review): it draws other than its variables and frames say, which no
 * record, matching or not, makes right. Its damaged parts are never kept as hand edits, so the update overwrites
 * them; a hand edit anywhere else on it is still kept and reported.
 *
 * ITS REACTIONS (#2466). A DANGLING destination (a sibling replaced since they were written) is damage, as a drawn
 * fault is: never a hand edit, never current, and the update writes them again from the plan.
 */
export const editsLeft = (def: string, stored: HostMember, now: Baseline, plan: AnatomyPlan | undefined, layers: ReadonlyMap<string, string>, plannedRx: ReadonlyMap<string, PlannedReaction[]>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, names?: Names) => {
  const linked = linkedLate(def, stored, now, plan, layers, ledger), m = settled(linked, now, plan, layers), damaged = m.drawn ?? [];
  const all = editsOn(m, now, plan, layers, names);
  let edit = all;
  if (damaged.length && edit) {
    // #6969: ONLY WHAT THE DAMAGE ITSELF MOVED. A paint that draws other than its variable is still bound to it, and the record leaves a bound paint's
    // color and opacity out, so an edit read there is a person's: a ring's weight, on a ring whose color was damaged, was put back unsaid.
    // A glyph out of its frame does move what is recorded of it and its vectors.
    const glyphs = damaged.filter((f) => f.field === 'glyph').map((f) => f.part);
    const hit = (p: string): boolean => glyphs.some((d) => p === d || (d !== '.' && p.startsWith(`${d}/`)));
    edit = { ...edit, changed: edit.changed.filter((p) => !hit(p)) };
  }
  const rx = plan ? memberReactions(plannedRx, plan, m) : null;
  const rxv = rx ? reactionVerdict(rx.planned, rx.read) : { differs: false, dangling: false };
  if (rxv.dangling && edit) edit = { ...edit, changed: edit.changed.filter((p) => p !== REACTIONS_PATH) };
  // #6969: links a person changed and accepted are no reason to write the variant.
  const own = !rxv.dangling && !!m.baseline?.accepted?.includes(REACTIONS_PATH) && !all?.changed.includes(REACTIONS_PATH);
  return { m, late: linked !== stored, edit, all, damaged, rx, rxv: own ? { ...rxv, differs: false } : rxv };
};

/**
 * WHICH HAND EDITS A SET HOLDS (#6631), as one short print: each path the check counts as edited, and what it holds now. A count
 * can't say it, since one edit undone and another made leaves the same number. A choice to keep, overwrite or accept is for the
 * edits it was made over, so the panel holds it only while this reads the same.
 *
 * `paths` IS THE CHECK'S OWN LIST, never one worked out here, so a kind of edit it counts can't be missing from the print. The
 * check hands in what it reads before damage is taken off (`all`, which Theme's own write can mend) beside what it lists, and the
 * pass after load the same reading, so both print the same file alike.
 *
 * WHAT A PATH HOLDS is every reading `baselineOf` takes of it, whichever those are: one kept by path is read there, and one of
 * the member as a whole (its `size`, #4392) at the member's own. `''` when nothing is counted.
 */
export const editsPrintOf = (m: Pick<HostMember, 'id' | 'live'>, now: Baseline, paths: Iterable<string>): unknown[] => {
  const at = [...new Set(paths)].sort();
  if (!at.length) return [];
  const { reactions, ...whole } = Object.fromEntries(Object.getOwnPropertyNames(now).map((k) => [k, now[k as keyof Baseline]])) as Record<string, unknown>;
  const byPath = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
  const held = (p: string): unknown => (p === REACTIONS_PATH ? reactions : Object.entries(whole).map(([k, v]) => [k, byPath(v) ? v[p] : p === '.' ? v : undefined]));
  // #7100: and the note, export setting or dev status on it, which no reading holds.
  const live = m.live?.(), marks = (p: string): unknown[] => { const x = live && p !== REACTIONS_PATH ? layerAt(live, p) : null, l = x ? marksOn(x) : []; return l.length ? [l] : []; };
  return [[m.id, at.map((p) => [p, held(p), ...marks(p)])]];
};
const pathsOf = (e: { changed: string[]; added: string[]; removed: string[] } | null | undefined): string[] => (e ? [...e.changed, ...e.added, ...e.removed] : []);
/** #7098: A VARIANT PRISM3 BUILT AND HAS NO RECORD OF. Any of it may be a person's, so a choice made for it is for all of it as it stood. */
const isBare = (m: HostMember): boolean => !!m.stamp && !m.baseline;
const barePaths = (b: Baseline): string[] => [...Object.keys(b.nodes), REACTIONS_PATH];
const editsPrint = (l: readonly unknown[]): string => (l.length ? fnv(JSON.stringify(l)) : '');

/** STORED, WHERE THE LINKS ARE ADDED (#5984): each member of `set` whose own record misses links Prism3 has added since
 *  gets them recorded. Every other member, and every path not proven, keeps its record. NEVER THROWS: a member left as it
 *  was is read the same way by the next check. */
export const recordLateLinks = async (def: string, set: unknown, plans: readonly AnatomyPlan[], ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Promise<void> => {
  const planOf = new Map(plans.map((p) => [coordKey(planComponentName(p)), p] as const));
  try {
    const layers = partRenames(def, ledger);
    for (const c of (set as LiveSet).children ?? []) {
      const plan = planOf.get(coordKey(String((c as { name?: unknown }).name ?? '')));
      const rec = plan && readBaseline(c);
      // A copy carries the record of the member it was copied from (#2300).
      if (!rec || (rec.id && rec.id !== String((c as { id?: unknown }).id ?? ''))) continue;
      const m = await readMember(c, ''), stored = { ...m, baseline: rec };
      const to = linkedLate(def, stored, baselineOf(m.snap), plan, layers, ledger).baseline;
      if (to !== rec) (c as { setSharedPluginData?(ns: string, k: string, v: string): void }).setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(to));
    }
  } catch { /* read as it was, by the next check */ }
};
/** #5896: whether two variants differ in nothing but their size. */
const onlySize = (a: string, b: string): boolean => {
  const coord = (x: string): string => coordPairs(coordKey(x) ?? '').filter(([k]) => k !== 'size').join();
  return coord(a) === coord(b);
};
/** THE SETS WHOSE PARTS WERE NESTED AT THEIR VARIANT'S OWN SIZE, of the three that merged their sizes (the `merge` rows on `size` in the rename
 *  ledger). Read from every plan of the three since the record's format: in Nav item and Page nav each part followed its variant's size, and
 *  in Dialog none did, its close button being medium in every one (#6950, #6957). A set not here is read as Dialog is, so a change shows. */
const NESTS_OWN_SIZE: ReadonlySet<string> = new Set(['nav-item', 'page-nav']);
/** #5896: whether a nested component reads the same in both variants, each nesting its own size where the set did (`as`, `bs`: the variants' names). */
const sameNested = (def: string, a: SnapNode | undefined, b: SnapNode | undefined, as: string, bs: string): boolean => {
  const follows = NESTS_OWN_SIZE.has(sourceIdOf(def));
  const sig = (n: SnapNode, name: string): string => {
    const s = JSON.parse(instSignature(n) ?? nodeSignature(n)) as Record<string, unknown>;
    const size = follows && coordPairs(coordKey(name) ?? '').find(([k]) => k === 'size')?.[1];
    return JSON.stringify({ ...s, held: heldSignature(n), width: 0, height: 0, main: String(s.main).split(/(?<=\/)|, /).map((x) => (size && x === `size=${size}` ? 'its size' : x)) });
  };
  return a?.type === 'INSTANCE' && b?.type === 'INSTANCE' && sig(a, as) === sig(b, bs);
};
/** #5896: the paths where a variant differs from its own record, or null when it has none. */
const editedOn = (m: HostMember): Set<string> | null => {
  if (!m.baseline) return null;
  const e = baselineDiff(m.baseline, baselineOf(m.snap));
  return new Set([...e.changed, ...e.added, ...e.removed]);
};
/** #5896: where the layers inside the two variants' nested components aren't set alike. No record holds them, so nothing can say
 *  whose edit a difference is, or that it is one of Prism3's own: IN BOTH THE SAME, OR THE SET WAITS. */
const insideOdd = (m: HostMember, into: HostMember): string[] => {
  const a = setInsides(m.snap), b = setInsides(into.snap);
  return [...new Set([...a.keys(), ...b.keys()])].filter((k) => a.get(k) !== b.get(k) || a.get(k) === UNREAD);
};
/** #5896: where a variant an update would merge into `into` and remove holds a person's work, or may: nothing recorded how it was
 *  built, its record may hold an edit as built (`cantTell`), or a build that stopped part-way may have left what differs. Null
 *  when it reads as built. IN DOUBT IT IS NOT NULL: the set then waits, which costs a click, and merging costs the work.
 *
 *  A NESTED COMPONENT THAT READS THE SAME IN BOTH IS NO EDIT, whatever the record says. The record holds which component is
 *  nested by its name, and an update writes nested sets first: by the time Link is read again, the run itself has renamed the
 *  icon in every one of its variants. Merging loses nothing where the variant that stays holds the same.
 *
 *  AN EDIT ON THE VARIANT THAT STAYS IS ITS OWN. It makes the two look unlike, and stays where it is, so it is no reason to keep
 *  this one. `other`: the nested parts the check found edited there. */
const ownWork = (def: string, m: HostMember, into: HostMember, other: readonly string[] = []): { paths: string[]; structural: boolean } | null => {
  const a = nodesByPath(m.snap), b = nodesByPath(into.snap), there = editedOn(into);
  // #7099: but for the settings beside the hashes, which `m.theirs` compares with the variant that stays. Figma may give every layer one.
  const e = m.baseline && baselineDiff({ ...m.baseline, settings: undefined }, baselineOf(m.snap));
  const paths = (e?.changed ?? []).filter((p) => !sameNested(def, a.get(p), b.get(p), m.name, into.name) && !(a.get(p)?.type === 'INSTANCE' && other.includes(p)));
  if (e) paths.push(...e.added, ...e.removed);
  // #6900: what a record from before `Baseline.held` can't say of a nested part, where the variant that stays holds something else.
  if (m.baseline) for (const [p, n] of a) { const d = heldDoubt(m.baseline, baselineOf(m.snap), p, n); if (d && (d.props || d.look || d.inside.length) && !sameNested(def, n, b.get(p), m.name, into.name)) paths.push(p); }
  if (m.theirs?.(into.live?.(), onlySize(m.name, into.name)) || insideOdd(m, into).length) paths.push('.');
  // The other one's edit explains a difference only where its record shows it was built looking as this one does. This one's
  // record can't be asked: an edit accepted before #5862 is in it as built, with no mark.
  paths.push(...unlikeTwin(m, into).filter((p) => !(e && !e.changed.includes(p) && there?.has(p) && builtWith(into.baseline!, p, lookingLike(b.get(p), a.get(p)!), LOOK))));
  // A part the record couldn't prove when it was upgraded is no doubt either, where the variant that stays has it the same.
  const same = (p: string): boolean => sameNested(def, a.get(p), b.get(p), m.name, into.name) || (a.has(p) && b.has(p) && nodeSignature(a.get(p)!) === nodeSignature(b.get(p)!) && artworkSignature(a.get(p)!) === artworkSignature(b.get(p)!));
  if (!paths.length && (!m.baseline || cantTell(m, { ...m.baseline, unproven: m.baseline.unproven?.filter((p) => !same(p)) }))) paths.push('.');
  return paths.length ? { paths: [...new Set(paths)], structural: !!e && e.added.length + e.removed.length > 0 } : null;
};
/** #5896: what every size of a variant shares, as a layer's signature names it, and the fields of a snapshot that say it. */
const LOOK = ['kids', 'fills', 'strokes', 'effects', 'effectStyle', 'opacity', 'visible', 'characters'];
const LOOK_READS = ['children', 'fills', 'strokes', 'effects', 'effectStyleId', 'effectStyleName', 'opacity', 'visible', 'characters'];
/** #5896: `n` with the look of `as`, and `as` itself where the variant that stays has no such layer. */
const lookingLike = (n: SnapNode | undefined, as: SnapNode): SnapNode => {
  const take = (to: object, from: object, keys: string[]): object => ({ ...to, ...Object.fromEntries(keys.map((k) => [k, (from as Record<string, unknown>)[k]])) });
  return n ? { ...take(n, as, LOOK_READS), boundVariables: take((n.boundVariables ?? {}) as object, (as.boundVariables ?? {}) as object, ['fills', 'strokes', 'opacity', 'visible']) } as unknown as SnapNode : as;
};
/** #5896: the paths where a merging variant looks unlike the one it merges into, where only their size differs. The plans
 *  paint and layer every size of a variant alike, and differ only in measures and in which nested variant they hold, so a
 *  color, an effect, a text or a layer only one has is a person's, though its record holds it as built: until #5862, Accept
 *  as baseline left no word that it had. Options other than size do look different, so they can't be compared. */
const unlikeTwin = (gone: HostMember, into: HostMember): string[] => {
  if (!onlySize(gone.name, into.name)) return [];
  const a = nodesByPath(gone.snap), b = nodesByPath(into.snap);
  const look = (n: SnapNode | undefined): string => {
    const s = n && JSON.parse(nodeSignature(n)) as Record<string, unknown>;
    return s ? JSON.stringify(LOOK.map((k) => s[k])) : '';
  };
  return [...a.keys()].filter((p) => a.get(p)!.type !== 'INSTANCE' && look(a.get(p)) !== look(b.get(p)));
};
/** `ownWork`, read afresh off the live variants, before the update's first write to their set. `late`: the plan whose links
 *  the check found missing from its record (#5984), so they are not read as an edit here either. `since`: how the run's own
 *  check read it, so a nested part already edited on the variant that stays (`other`) is passed over only while nobody has
 *  changed this one's (#5890's comparison, which knows what the run itself renamed). */
export const ownWorkNow = async (def: string, c: unknown, name: string, into: unknown, intoName: string, since: { was?: AsRead; renamed: ReadonlyMap<string, string> }, other: readonly string[] = [], late?: { def: string; plan: AnatomyPlan | undefined; ledger?: readonly ComponentRename[] }): Promise<boolean> => {
  const at = async (x: unknown, as: string): Promise<HostMember> => { const m = await readMember(x, as); return late ? linkedSettled(late.def, m, baselineOf(m.snap), late.plan, partRenames(late.def, late.ledger), late.ledger) : m; };
  const m = await at(c, name), now = since.was && changedInRun(since.was, m.snap, since.renamed);
  return !!ownWork(def, m, await at(into, intoName), other.filter((p) => !now?.changed.has(p)));
};

/**
 * WHY A MEMBER READ AS HAND-EDITED, IN THE RUN LOG (#5266). Each time the check flags a member, one line per flagged path
 * names the fields that differ from its as-built record (`handEditCauses`), so the next false flag names its own cause.
 * Read only: it moves no state, no count and no preview hash. Each line is logged once a session, since the background
 * pass and the full check read the same members. `causeSink` is the tests' tap; the plugin writes to the console.
 */
export const causeSink: { log: (line: string) => void; seen: Set<string> } = { log: (line) => console.log(line), seen: new Set() };
const logCauses = (set: string, member: string, stored: Baseline, now: Baseline, paths: ReadonlySet<string>): void => {
  for (const c of handEditCauses(stored, now)) {
    if (!paths.has(c.path)) continue;
    const line = handEditCauseLine(set, member, c);
    if (causeSink.seen.has(line)) continue;
    causeSink.seen.add(line);
    try { causeSink.log(line); } catch { /* a log that fails decides nothing */ }
  }
};

/** Why a set keeps another from merging: a variant of it was edited, or can't be checked; it isn't updated either, as its own line says;
 *  it isn't in the run; Prism3 can't find it under its own name; a layer was added or removed, which
 *  Overwrite keeps too; or nobody was shown that it changes. */
export type HeldBy = { set: string; why: 'edited' | 'line' | 'out' | 'name' | 'layer' | 'since' };
type Held = { by: HeldBy[]; frees: string[]; loose: string[] };
/** A set of the run, for `holders`. `overwrite`: the choice made for it. `changed`: was this variant edited since the check? */
export type Goer = { p: SetPreview; set: LiveSet; overwrite?: boolean; /** #7098: what was chosen for its variants with no record. Absent: nothing, so it waits. */ bare?: 'update' | 'skip' | 'accept'; changed?: (variant: unknown) => Promise<boolean> };
/** DRAFT: what a set that can't be read is called. */
const UNREAD_SET = 'a set Prism3 couldn’t read';
type UseNode = { id?: unknown; name?: unknown; type?: unknown; description?: unknown; parent?: UseNode | null; children?: readonly UseNode[]; getInstancesAsync?(): Promise<readonly unknown[]> };
/**
 * #5896: WHICH SETS KEEP `row` FROM MERGING ITS VARIANTS AWAY. A merge moves every instance of the variant that goes, those inside other sets
 * too. So a set the update leaves as it is would change (a current nav item lost its bar), and a switch somebody made by hand in one
 * would be undone.
 *
 * IT WAITS FOR EVERY VARIANT PRISM3 BUILT THAT USES ONE, UNLESS THIS SAME RUN REWRITES THAT VARIANT. Read from the instances themselves, over the
 * whole file, so no reason a set has for being left out needs naming here to count: refused, waiting itself, not ticked, unreadable,
 * renamed by hand, turned off by Prism3, or updated around an edit. Two are let go, and said (`frees`), since nothing would ever end
 * the wait: a set somebody turned off, and a variant marked deprecated. A designer's own components follow a merge, as placed copies do.
 * A VARIANT MOVED OUT OF ITS SET IS ONE OF THOSE, BUT IT IS NAMED (`loose`): moving it out is how a person keeps it, and is what lets the sets
 * go on, so it can't hold them, and what it nests still follows.
 *
 * ONE THAT IS NO LONGER IN THE FILE IS NONE OF THESE (`instancesInFile`): a variant an update merged away still nests what it did.
 *
 * A run stopped after this set leaves only variants it was about to rewrite, so nobody's work, and the next run rewrites them.
 *
 * `refused`: the defs this update read and refused, which are no row of it. What can't be read holds it too.
 */
export const holders = (rows: readonly Goer[], refused: ReadonlySet<string>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): ((row: Goer) => Promise<Held>) => {
  const byId = new Map(rows.map((r) => [String((r.set as UseNode).id), r] as const));
  const known = new Map<Goer, Held>(), busy = new Set<Goer>();
  const member = (r: Goer, name: string): UseNode | undefined => ((r.set.children ?? []) as UseNode[]).find((c) => c.name === name);
  /** Why nothing in this set is written, or null where its update goes on. */
  const stays = async (r: Goer, asked: Goer): Promise<HeldBy['why'] | null> => {
    if (r.p.updatesOff) return 'out';
    if (r.p.blockers.length || r.p.stay) return 'line';
    if (!r.bare && uncheckedIn(r.p).length) return 'edited';
    for (const mg of r.p.merges ?? []) { const c = member(r, mg.member); if ((mg.own && !r.overwrite) || (c && await r.changed?.(c))) return 'edited'; }
    // #6917: one that waits only for the set that asks goes when that one does.
    return (await of(r)).by.length || r.p.needs?.some((x) => x !== asked.p.set) ? 'line' : null;
  };
  /** Does the update write this variant whole, or take it away? By what the check read of it; in doubt, no. */
  const rewritten = (r: Goer, name: string): boolean => {
    if (r.p.merges?.some((mg) => mg.member === name)) return true;
    const edits = r.p.handEdits.filter((e) => e.member === name);
    return r.p.states.some((x) => x.member === name && (x.state === 'update' || x.state === 'handEdited' || (x.state === 'noBaseline' && r.bare === 'update'))) && !r.p.replacements.some((x) => x.path === '.' && x.member === name)
      && (r.overwrite ? !edits.some((e) => e.structural) : !edits.length);
  };
  const of = async (r: Goer): Promise<Held> => {
    if (known.has(r)) return known.get(r)!;
    const by = new Map<string, HeldBy>(), frees = new Set<string>(), loose = new Map<unknown, string>(), hold = (set: string, why: HeldBy['why']): void => { by.set(`${set}|${why}`, { set, why }); }, met = new Set<unknown>();
    if (busy.has(r)) return { by: [], frees: [], loose: [] };
    busy.add(r);
    const read = async (i: unknown): Promise<void> => {
      let c = (i as UseNode).parent;
      while (c && c.type !== 'COMPONENT' && c.type !== 'INSTANCE') c = c.parent;
      const set = c?.type === 'COMPONENT' ? c.parent : null;   // inside another instance, it is that one's component that uses it
      if (c?.type === 'COMPONENT' && set?.type !== 'COMPONENT_SET' && (c as { getSharedPluginData?(ns: string, k: string): string }).getSharedPluginData?.(NS, STAMP_KEY)) loose.set(c.id, String(c.name));
      if (!c || set?.type !== 'COMPONENT_SET' || met.has(c.id) || !setBuiltByPrism3(set)) return;
      met.add(c.id);
      const def = currentDefId(String(set.name), ledger), row = byId.get(String(set.id));
      // Said by the file alone, whichever sets were asked about. One the plan has again isn't deprecated any more, and the update takes the
      // mark off, so it can hold too: only its own set's plan says so.
      const marked = retainedOf(set).has(coordKey(String(c.name)) ?? '') || String(c.description ?? '').startsWith(DEPRECATED_MARK);
      if (readUpdatesOff(set) === 'designer' || marked) frees.add(def);
      if (readUpdatesOff(set) === 'designer' || (marked && !row?.p.states.some((x) => x.member === c!.name))) return;
      // The panel never asks about a set whose updates are off, so that one is no row either: its own switch says why.
      const why0 = !row ? (componentDefs.some((d) => d.id === sourceIdOf(def)) ? refused.has(def) ? 'line' : 'out' : 'name') : await stays(row, r) ?? (rewritten(row, String(c.name)) && !await row.changed?.(c) ? null : 'edited');
      const layered = row?.p.handEdits.some((e) => e.member === c!.name && e.structural) && !row.p.merges?.some((mg) => mg.member === c!.name);
      const why = layered && why0 === 'edited' ? 'layer' : why0;
      if (why) hold(def, why);
    };
    for (const mg of r.p.merges ?? []) {
      let all: readonly unknown[] = [];
      try { all = await instancesInFile(member(r, mg.member)); } catch { hold(UNREAD_SET, 'line'); }
      for (const i of all) try { await read(i); } catch { hold(UNREAD_SET, 'line'); }
    }
    busy.delete(r);
    const out = { by: [...by.values()], frees: [...frees], loose: [...loose.values()].sort() };
    known.set(r, out);
    return out;
  };
  return of;
};

/** #5896: the same for a variant that keeps its set from merging it: twice in a real file nothing could say which field did. */
const logMerging = (set: string, m: HostMember, into: HostMember, paths: readonly string[]): void => {
  if (m.baseline) logCauses(set, m.name, m.baseline, baselineOf(m.snap), new Set(paths));
  const held = m.live && into.live ? setByHandOver(m.live(), into.live(), onlySize(m.name, into.name)) : [];
  console.log(`[prism3 #5896] ${set} › ${m.name} is not merged: ${[...held, ...insideOdd(m, into), ...(m.baseline ? [] : ['no record'])].join(', ') || `differs at ${paths.join(', ')}`}`);
};

/** #5896: the fields Figma won't say on the variants an update merges away, where it won't on the ones that stay either, so they
 *  read as no edit. Said once a set, or nobody could tell that they were never looked at. */
const logUnsaid = (set: string, gone: readonly HostMember[]): void => {
  const unsaid = new Set(gone.flatMap((m) => [...(m.live ? unsaidOn(m.live()) : []), ...([...setInsides(m.snap).keys()].some((k) => k.endsWith(UNLISTED_INSIDE)) ? [UNLISTED_INSIDE] : [])]));
  if (unsaid.size) console.log(`[prism3 #5896] ${set}: Figma won’t say these on the variants this update merges away, so nobody can tell whether they were edited: ${[...unsaid].join(', ')}`);
};

/** Whether a member's record can't show an edit: taken after the build, over an edit or a variant a person made
 *  (`UNPROVEN_KEY`: accepted as baseline, captured, adopted), upgraded over what it never held, or with no word on links
 *  the variant has. */
const cantTell = (m: HostMember, b: Baseline): boolean => !!(m.unproven || b.unproven?.length || (m.snap.reactions?.length && b.reactions === undefined));
/**
 * WHY A TURNED-OFF VARIANT'S OWN RECORD KEEPS ITS SIZE (#5556), or null. When in doubt it does: one variant too many is a
 * click to delete, and a person's work is gone. So this is stricter than an update's read of the same record.
 *   · Any difference from the record counts, one an unfinished update left or on a damaged part included: an update may
 *     write over those, but which of them is a person's can't be told. A link Prism3 added after the record is none (#6175):
 *     the caller reads `m` through `linkedLate`, with the plan of the size turned off.
 *   · So does a record that can't show an edit: taken after the build, over an edit or a variant a person made
 *   · So does a record that can't show an edit (`cantTell`).
 *   · And what a person wrote that no record holds (`theirsOn`).
 */
const recordKeeps = (m: HostMember, plan?: AnatomyPlan, layers?: ReadonlyMap<string, string>): string | null => {
  const b = m.baseline;
  if (!b) return RETIRE_COPY.record;
  const now = baselineOf(m.snap), e = baselineDiff(b, now);
  const edited = [...e.changed, ...e.added, ...e.removed, ...(plan ? strokesByHand(b, now, m.stamp, memberStamp(plan), m.snap, partsOf(plan, layers)) : [])];
  const differs = edited.length, theirs = !!m.theirs?.();
  // #6968: the set's line only counts them, so the log says what was read as edited.
  if (differs) logCauses('turned-off size', m.name, b, now, new Set(edited));
  else if (theirs) {
    const line = `[prism3 #6968] turned-off size › ${m.name}: something set on it that no record holds`;
    if (!causeSink.seen.has(line)) { causeSink.seen.add(line); causeSink.log(line); }
  }
  return theirs || (differs && !m.updating) ? RETIRE_COPY.edited
    : differs || cantTell(m, b) ? RETIRE_COPY.early : null;
};
/** The same, read afresh off the live variant: the removal asks again, as the check asked. */
export const recordKeepsNow = async (c: unknown, name: string, t: { def: string; sizes?: SizesLeftOut }, ledger?: readonly ComponentRename[]): Promise<string | null> => {
  const m = await readMember(c, name);
  const plan = t.sizes?.off.get(coordKey(name) ?? ''), layers = partRenames(t.def, ledger);
  return recordKeeps(linkedSettled(t.def, m, baselineOf(m.snap), plan, layers, ledger), plan, layers);
};

/** #7225: the layers a person changed on a variant this update doesn't write, by path, with the ones accepted as its baseline. A property Prism3 renamed
 *  since, or a link it added late, is none of theirs, as `recordKeeps` reads it. */
export const editsOnLeft = async (c: unknown, name: string, t: { def: string; sizes?: SizesLeftOut }, plan?: AnatomyPlan, ledger?: readonly ComponentRename[]): Promise<string[]> => {
  const read = await readMember(c, name), m = linkedSettled(t.def, read, baselineOf(read.snap), t.sizes?.off.get(coordKey(name) ?? '') ?? plan, partRenames(t.def, ledger), ledger);
  const e = m.baseline ? baselineDiff(m.baseline, baselineOf(m.snap)) : null;
  return e ? [...m.baseline!.accepted ?? [], ...e.changed, ...e.added] : [];
};

/** #6969: a variant as `recordedEdits` reads it, or null where its record says nothing. */
const recordedOf = (def: string, m: HostMember, now: Baseline, edit: { changed: string[]; added: string[]; removed: string[] } | null, plan: AnatomyPlan, layers: ReadonlyMap<string, string>): Recorded | null => {
  if (!m.baseline || !m.stamp || (edit && edit.added.length + edit.removed.length)) return null;
  const samePlan = planHalf(m.stamp) === planHalf(memberStamp(plan)), rev = revHalf(m.stamp);
  const current = samePlan && !m.updating && !m.drawn?.length && !edit?.changed.length && rev !== '' && !reaches(def, Number(rev), EXECUTOR_REVISION);
  return { id: m.id, baseline: m.baseline, now, plan, snap: renamedSnap(m.snap, layers), fileSnap: m.snap, live: m.live?.(), samePlan, settled: current };
};
/** #7101: a variant Prism3 adopted holds its person's own work, which its record has as built. Each such layer, and each layer they added, as edits. */
const withAdopted = <E extends { changed: string[]; added: string[]; removed: string[] }>(def: string, m: HostMember, now: Baseline, edit: E, plan: AnatomyPlan, layers: ReadonlyMap<string, string>, ports: ReadPorts, link: (key: string) => string, plannedRx: () => ReadonlyMap<string, PlannedReaction[]>): { edit: E; fields?: Map<string, string[]>; lacks?: string[] } => {
  const rec = planHalf(m.stamp) === ADOPTED ? recordedOf(def, m, now, null, plan, layers) : null;
  if (!rec) return { edit };
  const names = ports as Names, { fields, added, lacks } = adoptedWork(rec, ports, link, (n, part) => !!(n.unlike as Unlike | null | undefined)?.inside.some((e) => !(e.k === 'icon' && part.descendantFills) && writesInside(e, part) && !insideAsPlanned(e, part, names))), under = added.filter((p) => !edit.added.includes(p));
  const rx = m.snap.reactions?.length ? memberReactions(plannedRx(), plan, m) : null;
  if (rx && reactionVerdict(rx.planned, rx.read).differs) fields.set(REACTIONS_PATH, []);
  return { fields, lacks, edit: { ...edit, changed: [...new Set([...edit.changed, ...fields.keys()])], added: [...edit.added, ...under] } };
};
const logRecorded = (set: string, member: string, paths: readonly string[]): void => {
  const line = `[prism3 #6969] ${set} › ${member}: ${paths.join(', ')} holds an edit its record has as built, so the update keeps it`;
  if (causeSink.seen.has(line)) return;
  causeSink.seen.add(line);
  try { causeSink.log(line); } catch { /* a log that fails decides nothing */ }
};

export const dryRunSet = (defId: string, plans: AnatomyPlan[], read: HostSetView, setlessPorts: ReadPorts, ledger: readonly ComponentRename[] = COMPONENT_RENAMES,
  /** #5484: given the edited variants, for the panel's list. */ onEdits?: (variants: EditedVariant[], layers: ReadonlyMap<string, string>) => void): SetPreview => {
  const ports = withSetSlots(setlessPorts, read.definitions);
  // Copies and malformed stamps read as not built by Prism3 (#2300). The hash below still reads the file as it is.
  const host = ownedView(read);
  const blockers: Reason[] = [];
  // The layers the ledger renames in this def's members (#2759): read under their new names below, renamed by the apply.
  let layerMap = new Map<string, string>();
  try { layerMap = partRenames(defId, ledger); } catch (err) { blockers.push(WHY.ledger((err as Error).message)); }
  const planned = new Map<string, AnatomyPlan>();
  // #5436: the empty coordinate is a member only as the ONE member of a def with no axes (Scrim). Beside any other
  // member it names no variant, so it is refused as before.
  const lone = plans.length === 1 && planComponentName(plans[0]!) === '';
  for (const p of plans) {
    const k = coordKey(planComponentName(p));
    if (k === null || (k === '' && !lone)) { blockers.push(WHY.notCoordinate(planComponentName(p))); continue; }
    planned.set(k, p);
  }
  const planAxes = [...new Set([...planned.keys()].flatMap((k) => coordPairs(k).map(([a]) => a)))].sort();
  // The set's default variant is its first member (Figma's rule), so an axis the plan adds lands on the
  // value the FIRST plan carries, unless the ledger keeps another one for members built before the axis (#5577).
  const firstPlan = plans[0] ? coordKey(planComponentName(plans[0])) : null;
  const planDefault = new Map((firstPlan ? coordPairs(firstPlan) : []).map(([a, v]) => [a, keptAxisValue(defId, a, ledger) ?? v] as const));

  // ---- the existing members' coordinates --------------------------------------------------------------
  const byKey = new Map<string, HostMember[]>();
  for (const m of host.members) {
    const k = coordKey(m.name)!;
    byKey.set(k, [...(byKey.get(k) ?? []), m]);
  }
  for (const [k, ms] of byKey)
    if (ms.length > 1) blockers.push(WHY.sameCoordinate(ms.length, k, ms.map((m) => m.id).join(', ')));
  const axisLists = new Set(host.members.map((m) => coordPairs(coordKey(m.name)!).map(([a]) => a).sort().join(',')));
  if (axisLists.size > 1) blockers.push(WHY.unlikeAxes([...axisLists].map((l) => `[${l}]`).join(' vs ')));
  const hostAxes = [...new Set(host.members.flatMap((m) => coordPairs(coordKey(m.name)!).map(([a]) => a)))].sort();
  const firstHost = host.members[0] ? coordKey(host.members[0].name)! : null;
  const hostDefault = new Map(firstHost ? coordPairs(firstHost) : []);
  // #5629: the old set that held the combined id is that id's `own` value on the new axis, never the axis's first.
  const cb = combineOf(defId, ledger);
  if (cb && read.name === defId && !hostAxes.includes(cb.axis)) planDefault.set(cb.axis, cb.own);

  // ---- where each lands -----------------------------------------------------------------------------------
  /** `reused` (#4017): the member an older plan built under a name this plan gives another size; it takes its new name. */
  type Landing = { m: HostMember; from: string; target: string; exact: boolean; merged: boolean; reused: boolean };
  // #3392: an axis the ledger declares merged into one value. Its `into` member is the exact one, whatever the set's
  // default, and every other member it collapses merges into it rather than blocking the set.
  const mergeInto = new Map(ledger.filter((r): r is Extract<ComponentRename, { kind: 'merge' }> => r.def === sourceIdOf(defId) && r.kind === 'merge').map((r) => [r.axis, r.into] as const));
  const landings: Landing[] = [];
  // #5928: an axis on the set that neither the plan has nor the ledger says Prism3 took away is someone's own.
  const ownAxes = new Map<string, Set<string>>(), hadAxes = new Set<string>();
  const axisRenames = ledger.filter((r) => r.def === sourceIdOf(defId) && r.kind === 'axis' && hostAxes.includes((r as { from: string }).from)).map((r) => ({ from: (r as { from: string }).from, to: (r as { to: string }).to }));
  for (const [k, ms] of byKey) {
    let renamed: string;
    const mine = ledgerForMember(defId, k, Number(ms[0].snap.width), (x) => byKey.has(x), ledger);
    try { renamed = renameCoordinate(defId, k, mine.ledger).key; }
    catch (err) { blockers.push(WHY.ledger(String((err as Error).message))); renamed = k; }
    let pairs = coordPairs(renamed);
    const removed = pairs.filter(([a]) => !planAxes.includes(a));
    // Only where Prism3 built a variant that has it: a designer's own set can share a component's name.
    if (ms.some((x) => x.stamp)) for (const [a, v] of removed) if (!ledgerDropsAxis(defId, a, ledger)) ownAxes.set(a, (ownAxes.get(a) ?? new Set()).add(v));
    for (const [a] of pairs) hadAxes.add(a);
    pairs = pairs.filter(([a]) => planAxes.includes(a));
    for (const a of planAxes) if (!pairs.some(([x]) => x === a) && planDefault.has(a)) pairs.push([a, planDefault.get(a)!]);
    // A removed axis keeps the member on the set's default value of it; the rest collapse (§4).
    const exact = removed.every(([a, v]) => (mergeInto.get(a) ?? hostDefault.get(a)) === v);
    landings.push({ m: ms[0], from: k, target: keyOf(pairs), exact, merged: removed.length > 0 && removed.every(([a]) => mergeInto.has(a)), reused: mine.reused });
  }
  // One of Prism3's own that somebody renamed is missing under its name, and still has values Prism3 gives it (not always all: a size may be turned off since). Told to
  // remove that one, they would leave the variants with one name between several.
  for (const [a, values] of ownAxes) {
    const was = planAxes.find((x) => !hadAxes.has(x) && [...values].some((v) => [...planned.keys()].some((k) => coordPairs(k).some(([y, w]) => y === x && w === v))));
    blockers.push(was === undefined ? WHY.ownAxis(a) : WHY.renamedAxis(a, was));
  }
  const byTarget = new Map<string, Landing[]>();
  for (const l of landings) byTarget.set(l.target, [...(byTarget.get(l.target) ?? []), l]);

  const matched: Landing[] = [];
  const drops: string[] = [];
  const retainedKept: string[] = [];
  const sizesOff: SizeOff[] = [];
  const collapse: string[] = [];
  const merges: NonNullable<SetPreview['merges']> = [];
  const mergedEdits: SetPreview['handEdits'] = [];
  const going: HostMember[] = [];
  const unstamped: string[] = [];
  const adoptable: string[] = [];
  const held: SetPreview['held'] = [];
  for (const [target, ls] of byTarget) {
    const ours = ls.filter((l) => l.m.stamp);
    for (const l of ls) if (!l.m.stamp) unstamped.push(l.m.name);
    // #4929: a member an earlier update already kept and marked deprecated is done, unless the plan now renames it.
    if (!planned.has(target) && read.sizesOff?.has(target)) {
      for (const { m } of ours) {
        const why = recordKeeps(linkedSettled(defId, m, baselineOf(m.snap), read.sizesOff.get(target), layerMap, ledger), read.sizesOff.get(target), layerMap);
        sizesOff.push({ member: m.name, id: m.id, ...(why ? { why } : {}) });
      }
      continue;
    }
    if (!planned.has(target)) { for (const l of ours) (l.target === l.from && read.retained?.has(l.from) ? retainedKept : drops).push(l.m.name); continue; }
    // Prism3's own member is the match where there is one; an unstamped member only holds a coordinate
    // nothing stamped lands on, so the plan does not add a second member there.
    // #4017: where a build already added the new name beside the old member, the old one is kept (the file's placed
    // instances and the published key are its) and the added one merges into it, at the size both have.
    const keep = ours.find((l) => l.reused) ?? ours.find((l) => l.exact) ?? ours[0] ?? ls.find((l) => l.exact) ?? ls[0];
    matched.push(keep);
    if (!keep.m.stamp) adoptable.push(keep.m.name);
    for (const l of ls) if (!l.m.stamp && l !== keep) held.push({ member: l.m.name, byPrism3: !!keep.m.stamp });
    for (const l of ours) if (l !== keep) {
      if ((l.merged || keep.reused) && keep.m.stamp) {
        // Its own plan is gone, and the variant it merges into has the same links.
        const plan = planned.get(target), seen = linkedSettled(defId, l.m, baselineOf(l.m.snap), plan, layerMap, ledger);
        const stays = linkedSettled(defId, keep.m, baselineOf(keep.m.snap), plan, layerMap, ledger), own = ownWork(defId, seen, stays);
        const parts = nodesByPath(keep.m.snap), other = [...editedOn(stays) ?? []].filter((p) => parts.get(p)?.type === 'INSTANCE');
        merges.push({ member: l.m.name, into: keep.m.name, ...(own ? { own: true as const, ...(l.m.face ? { face: l.m.face() } : {}) } : {}), ...(seen !== l.m ? { linked: planComponentName(plan!) } : {}), ...(other.length ? { other } : {}) });
        for (const path of own?.paths ?? []) mergedEdits.push({ member: l.m.name, path, conflict: true, structural: own!.structural });
        if (own) logMerging(defId, seen, stays, own.paths);
        going.push(l.m);
      } else collapse.push(l.m.name);
    }
  }
  logUnsaid(defId, going);
  // #5556: a size goes whole, so a variant of it that is not ours to remove keeps it. A name with no size could be any size.
  if (sizesOff.length) for (const [size, l] of bySize(sizesOff)) {
    const other = [...unstamped, ...read.others].find((x) => (x.includes('size=') ? x.includes(`size=${size}`) : read.others.includes(x)));
    if (other !== undefined) l[0].why ??= notOurs(other);
  }
  const adds = [...planned.keys()].filter((k) => !byTarget.has(k)).map((k) => planComponentName(planned.get(k)!));
  const renames = matched.filter((l) => l.m.stamp && l.target !== l.from).map((l) => ({ from: l.m.name, to: planComponentName(planned.get(l.target)!) }));
  // A dropped member's new name, in the first plan's segment order (its own axes, renamed and widened as above).
  const order = firstPlan ? planComponentName(plans[0]).split(', ').map((seg) => seg.slice(0, seg.indexOf('='))) : [];
  const named = (target: string): string => {
    const v = new Map(coordPairs(target));
    return order.filter((a) => v.has(a)).map((a) => `${a}=${v.get(a)}`).join(', ');
  };
  const offIds = new Set(sizesOff.map((x) => x.id));
  const moves = [
    ...renames,
    ...landings.filter((l) => l.m.stamp && (drops.includes(l.m.name) || offIds.has(l.m.id)) && l.target !== l.from).map((l) => ({ from: l.m.name, to: named(l.target) })),
  ];

  // An undeclared rename shows as a drop beside an add that differs in one value: a suggestion only.
  const possibleRenames: { from: string; to: string }[] = [];
  for (const d of drops) {
    const dp = new Map(coordPairs(coordKey(d)!));
    for (const a of adds) {
      const ap = coordPairs(coordKey(a)!);
      if (ap.length !== dp.size || ap.some(([x]) => !dp.has(x))) continue;
      if (ap.filter(([x, v]) => dp.get(x) !== v).length === 1) possibleRenames.push({ from: d, to: a });
    }
  }

  // ---- each matched member ------------------------------------------------------------------------------
  const counts: SetPreview['counts'] = { members: host.members.length, current: 0, update: 0, add: adds.length, drop: drops.length + collapse.length, rename: renames.length, handEdited: 0, noBaseline: 0, unstamped: unstamped.length, revisionUnknown: 0, reapplied: 0, ...(retainedKept.length ? { retained: retainedKept.length } : {}), ...(sizesOff.length ? { sizesOff: sizesOff.length } : {}) };
  const changes = new Map<string, Change>();
  const replacements: SetPreview['replacements'] = [];
  const handEdits: SetPreview['handEdits'] = mergedEdits;
  counts.handEdited = new Set(mergedEdits.map((x) => x.member)).size;
  const rev = String(EXECUTOR_REVISION);
  const states: SetPreview['states'] = [];
  const removedLayers = new Map<string, number>();
  const replacedLayers: { member: string; path: string; reason: string }[] = [];
  const rebuiltLayers = new Map<string, { members: number; ifOverwritten: number }>();
  const plannedRx = reactionMap(plans.map((p) => planComponentName(p)), plans[0]?.pressState);
  const partWay: string[] = [], strokesUnsure: string[] = [];
  /** #6631: what each member's edits read as, by id, for the print. */
  const countedOn = new Map<string, string[]>();
  let lateLinks = false;
  // #6417: the words the update keeps on the set are what its texts should say.
  const words = keptWords(defId, host, plans, ledger);
  const renamedIcons = new Map<string, RenamedIcon>();
  const reads = new Map(matched.filter((l) => l.m.stamp).map((l) => {
    const plan = planned.get(l.target)!, now = baselineOf(l.m.snap);
    const r = editsLeft(defId, l.m, now, plan, layerMap, plannedRx, ledger, ports), own = r.edit && withAdopted(defId, r.m, now, r.edit, plan, layerMap, ports, linkNames(defId, read, ledger), () => plannedRx);
    return [l, { now, ...r, ...(own?.fields ? { edit: own.edit, all: own.edit, adopted: own.fields } : {}) }] as const;
  }));
  // #6969: the edits a record holds as built, for each variant the update would write.
  const asRecorded = new Map([...reads].flatMap(([l, r]) => { const x = recordedOf(defId, r.m, r.now, r.edit, planned.get(l.target)!, layerMap); return x ? [[l, x] as const] : []; }));
  const values = new Set<string>();
  const recordedOn = recordedEdits([...asRecorded.values()], ports, (v) => values.add(v));
  const recorded = [...asRecorded.values()].every((x) => x.settled) ? [] : [...asRecorded].flatMap(([l, x]) => {
    const paths = x.settled ? recordedOn(x) : [];
    return paths.some((p) => !x.baseline.accepted?.includes(p)) ? [{ member: l.m.name, paths }] : [];
  });
  for (const l of matched) {
    const plan = planned.get(l.target)!;
    if (!l.m.stamp) { states.push({ member: l.m.name, state: 'unstamped' }); continue; }
    const { now, m, late, edit: found, all, damaged, rx, rxv } = reads.get(l)!;
    let edit = found;
    for (const x of iconsRenamed(l.m, now, plan, layerMap)) { const k = `${x.was} ${x.to}`; renamedIcons.set(k, { was: x.was, to: x.to, members: [...renamedIcons.get(k)?.members ?? [], l.m.name] }); }
    countedOn.set(m.id, pathsOf(all));
    if (late) lateLinks = true;
    // One with a layer added by hand is left as it is, so nothing on it is redrawn.
    if (edit && m.updating && !m.left && !edit.added.length) partWay.push(m.name);
    const differs = !!edit && (edit.changed.length + edit.added.length + edit.removed.length > 0);
    // A LAYER ADDED OR REMOVED BY HAND outranks the damage (#2413): the apply skips such a member whatever else it
    // reads (its paths can no longer be trusted node by node, §5), so the dry run counts it with the members edited by
    // hand, never "to update", and still lists its damage as differences.
    const structural = !!edit && edit.added.length + edit.removed.length > 0;
    const planMoved = planHalf(m.stamp) !== planHalf(memberStamp(plan));
    const revField = m.stamp.split('|').length >= 3 ? revHalf(m.stamp) : null;
    const snap = renamedSnap(m.snap, layerMap);
    // WHICH MEMBER EACH NESTED INSTANCE IS (#3242), by the apply's own verify (`nestedMemberFaults`, #3206): a nested
    // instance on another member than the plan's coordinate is to update, whatever the stamp and record say. A node
    // edited by hand is the designer's, as the apply keeps it by default.
    // Each edit's path as the plan names it (#6652): the file still has a renamed layer under its old name.
    const inPlan = (x: string): string => renamedPath(x.replace(/#\d+$/, ''), layerMap);
    const nested = nestedMemberFaults(plan.root, snap, new Set([...(edit?.changed ?? []), ...(m.baseline?.accepted ?? [])].map(inPlan)));
    // #3497: A MEMBER STILL MARKED IN PROGRESS IS TO UPDATE, whatever its stamp says. The executor clears the marker after
    // the stamp (`finishUpdated`), so a member carrying both stopped before its update completed: the next run finishes
    // it and clears the marker. This is what a stopped set's count holds too (`applySet`, #3449).
    const unfinished = m.updating != null;
    // A LAYER ADDED BY HAND OUTRANKS DANGLING REACTIONS TOO (#2674), as it does drawn damage (#2413): the apply skips the
    // member, so it counts as edited by hand, and its state says the reactions are left dangling.
    // #3101: a member stamped under another revision is to update only when a revision since reaches this set.
    const moved = unfinished || planMoved || (revField !== null && revField !== rev && reaches(defId, Number(revField), EXECUTOR_REVISION)) || nested.length > 0;
    const drifted = moved || rxv.differs;
    // #6969: it is about to be written, so an edit its record holds as built is named and kept.
    if (edit && !structural && (drifted || differs || damaged.length || rxv.dangling) && asRecorded.has(l)) {
      const more = recordedOn(asRecorded.get(l)!).filter((p) => !edit!.changed.includes(p) && !(rxv.dangling && p === REACTIONS_PATH));
      if (more.length) { edit = { ...edit, changed: [...edit.changed, ...more] }; logRecorded(defId, m.name, more); }
    }
    const edited = !!edit && edit.changed.length + edit.added.length + edit.removed.length > 0;
    // #6921: a layer with an edit on it is named already.
    if (edit && !structural && strokesRead(m.baseline!, now, m.stamp, memberStamp(plan), m.snap, partsOf(plan, layerMap)).unsure.some((p) => !edit!.changed.includes(p))) strokesUnsure.push(m.name);
    // #7098: no record comes before the damage. Nothing can say what else on it is a person's, so the damage is no reason to write over it.
    const state: MemberState = !m.baseline ? 'noBaseline'
      : (damaged.length || rxv.dangling) && !structural ? 'update'
      : edited ? 'handEdited'
      : drifted ? 'update'
      : revField === null ? 'revisionUnknown'
      : 'current';
    if (state === 'handEdited' && m.baseline && edit) logCauses(defId, m.name, m.baseline, now, new Set([...edit.changed, ...edit.added, ...edit.removed]));
    // #3907: behind today's plan whatever the hand edits, so a skip leaves it out of date. Reactions the designer edited
    // by hand are theirs, as `nested` leaves out a node edited by hand (#4381 review S1): only reactions that differ from
    // the plan and are not a hand edit count. A plan that moves its reactions still moves `planMoved`.
    const rxBehind = rxv.differs && !(edit?.changed ?? []).includes(REACTIONS_PATH);
    const behind = moved || rxBehind || damaged.length > 0 || rxv.dangling;
    counts[state]++;
    const earlier = state === 'noBaseline' && !!m.earlierRecord;
    if (earlier) counts.earlierRecord = (counts.earlierRecord ?? 0) + 1;
    const hurt = state === 'handEdited' && structural ? {
      ...(damaged.length ? { damaged: damaged.map((f) => faultLine(m.name, f)) } : {}),
      ...(rxv.dangling ? { dangling: true as const } : {}),
    } : {};
    const at = states.length;
    if (state !== 'current') states.push({ member: m.name, state, ...(earlier ? { earlierRecord: true as const } : {}), ...hurt, ...(behind ? { behind: true as const } : {}) });
    if (state === 'current' || state === 'revisionUnknown') continue;

    // The field changes, from the host's snapshot. `member` divergences are the set-level match's own
    // business (adds and drops above), not this member's.
    const rootName = plan.root.name;
    const rel = (p: string): string => (p === rootName ? '.' : p.startsWith(`${rootName}/`) ? p.slice(rootName.length + 1) : p);
    const touched = new Set<string>();
    // #2595 — the children the update moves into a frame the plan inserts: each is compared to its plan where it
    // lands, and listed as a move rather than as removed. `edited` is what the apply passes the executor.
    const moves: { from: string; to: string; plan: AnatomyPlan['root']; host: SnapNode }[] = [];
    movesOf(plan.root, snap, '.', new Set([...(edit?.changed ?? []), ...(edit?.added ?? []), ...(edit?.removed ?? [])].map(inPlan)), moves);
    const divs = diffAnatomy([withWords(plan, words)], [snap as unknown as HostNode], () => m.name, ports).filter((d) => d.field !== 'member');
    // A node moved to a place the file lacks is not added there (#5466): a child lifted up to its parent is the plan's
    // child the host has not got yet, and the move line says so.
    const landed = new Set(moves.map((mv) => mv.to));
    // `file` is the part's path in the file now, which a move leaves behind.
    const beside = (path: string, name: string): string => (path.includes('/') ? `${path.slice(0, path.lastIndexOf('/'))}/${name}` : name);
    const placed = [
      ...divs.map((d) => ({ d, part: rel(d.path), file: rel(d.path) })),
      ...moves.flatMap((mv) => diffAnatomy([withWords({ ...plan, root: mv.plan }, words)], [mv.host as unknown as HostNode], () => mv.host.name, ports)
        .filter((d) => d.field !== 'member')
        .map((d) => ({ d, part: beside(mv.to, d.path), file: beside(mv.from, d.path) }))),
    ].filter(({ d, part }) => !(d.field === 'children' && landed.has(part)));
    // THE LAYERS THE UPDATE REBUILDS on this member (#2673), by their paths in the file: each it replaces for a type
    // change, and each it removes (not moved, so a renamed part is here too). A hand edit at or under one is not kept by
    // path: the fresh node is built at another path or as another node, and the old one, edit and all, is removed.
    const rebuilt: string[] = [];
    for (const { d, part, file } of placed) {
      if (d.field === 'type') {
        replacements.push({ member: m.name, path: part, reason: part === '.'
          ? `the variant itself would need replacing (${d.actual} → ${d.expected}); the update refuses this variant`
          : `${d.actual} → ${d.expected}` });
        if (!structural) replacedLayers.push({ member: m.name, path: part, reason: `${d.actual} → ${d.expected}` });
        if (part !== '.') rebuilt.push(file);
        touched.add(part);
        continue;
      }
      // A planned child the host lacks changes its PARENT's child list.
      touched.add(d.field === 'children' ? (part.includes('/') ? part.slice(0, part.lastIndexOf('/')) : '.') : part);
      const k = `${part}\u0000${d.field}\u0000${d.actual}\u0000${d.expected}`;
      const c = changes.get(k) ?? { part, field: d.field, from: d.actual, to: d.expected, members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    for (const mv of moves) {
      touched.add(mv.from.includes('/') ? mv.from.slice(0, mv.from.lastIndexOf('/')) : '.');
      touched.add(mv.to.includes('/') ? mv.to.slice(0, mv.to.lastIndexOf('/')) : '.');
      const into = mv.to.includes('/') ? mv.to.slice(0, mv.to.lastIndexOf('/')) : '.';
      const k = `${mv.from}\u0000${MOVES}\u0000\u0000${into}`;
      const c = changes.get(k) ?? { part: mv.from, field: MOVES, from: '', to: into, members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    // A slot the plan names another component for (#3076): the apply moves the set's default there.
    for (const part of slotRepoints(plan.root, snap)) touched.add(part);
    const movedFrom = new Set(moves.map((mv) => mv.from));
    const loses = (at: string): boolean => rebuilt.some((r) => at === r || at.startsWith(`${r}/`));
    const extraNodes: { path: string; layer: SnapNode }[] = [];
    extraChildren(plan.root, snap, '.', extraNodes);
    for (const mv of moves) extraChildren(mv.plan, mv.host, mv.from, extraNodes);
    const extras = extraNodes.map((x) => x.path);
    // #5466 (owner decision C): the layers this member gets back with a new id. One that would need replacing itself is
    // refused whole, and one with a layer added or removed by hand is skipped whole, so nothing on either is rebuilt.
    const again = new Set<string>();
    if (!structural && !replacements.some((r) => r.member === m.name && r.path === '.')) {
      const fresh = new Set<string>(), from: string[] = [...rebuilt];
      freshParts(plan.root, snap, '.', landed, fresh);
      for (const mv of moves) freshParts(mv.plan, mv.host, mv.to, landed, fresh);
      for (const x of extraNodes) rebuiltIn(x.layer, x.path, fresh, movedFrom, from);
      for (const path of from) again.add(path);
    }
    for (const part of extras.filter((x) => !movedFrom.has(x))) {
      rebuilt.push(part);
      const parent = part.includes('/') ? part.slice(0, part.lastIndexOf('/')) : '.';
      touched.add(parent);
      if (!structural) removedLayers.set(part, (removedLayers.get(part) ?? 0) + 1);
      const k = `${part}\u0000children\u0000present\u0000removed`;
      const c = changes.get(k) ?? { part, field: 'children', from: 'present', to: 'removed — Prism3 no longer builds it', members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    const dropped: { part: string; file: string }[] = [];
    droppedFills(plan.root, snap, '.', ports, dropped);
    for (const mv of moves) droppedFills(mv.plan, mv.host, mv.to, ports, dropped);
    for (const { part, file } of dropped) {
      touched.add(part);
      const k = `${part}\u0000fill\u0000${file}\u0000none`;
      const c = changes.get(k) ?? { part, field: 'fill', from: file, to: 'none', members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    for (const f of m.drawn ?? []) {
      touched.add(f.part);
      const k = `${f.part}\u0000${f.field}\u0000${f.file}\u0000${f.want}`;
      const c = changes.get(k) ?? { part: f.part, field: f.field, from: f.file, to: f.want, members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    if (rx && rxv.differs) {
      touched.add(REACTIONS_PATH);
      const from = reactionsText(rx.read), to = reactionsText(rx.planned);
      const k = `.\u0000${REACTIONS}\u0000${from}\u0000${to}`;
      const c = changes.get(k) ?? { part: '.', field: REACTIONS, from, to, members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    for (const f of nested) {
      touched.add(f.part);
      const from = `${f.set}/${f.member}`, to = `${f.set}/${f.plan}`;
      const k = `${f.part}\u0000nestVariant\u0000${from}\u0000${to}`;
      const c = changes.get(k) ?? { part: f.part, field: 'nestVariant', from, to, members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    // A STRUCTURAL UPDATE ON A MEMBER EDITED BY HAND (#2956 point 2, owner decision 2026-10-23: skip the member and
    // report it). Structural: a planned layer the member lacks, a layer whose type changes, one moved into a frame the
    // plan inserts, or one the plan no longer has. Its edits could not be trusted to survive the new structure, so the
    // update leaves the whole member, as it does one with a layer added by hand.
    // #7098: and one with no record, which Accept as baseline leaves the same way.
    if ((state === 'handEdited' || state === 'noBaseline') && !structural && (placed.some(({ d, part }) => d.field === 'children' || (d.field === 'type' && part !== '.')) || moves.length > 0 || extras.some((x) => !movedFrom.has(x))))
      states[at] = { ...states[at], restructured: true };
    // #5466: Keep and Accept leave such a member whole, and one whose edit the update would lose (#2673), so its layers
    // are rebuilt only if its hand edits are overwritten.
    const skippable = !!states[at].restructured || (edit?.changed ?? []).some((p) => loses(inPlan(p)));
    for (const path of again) {
      const r = rebuiltLayers.get(path) ?? { members: 0, ifOverwritten: 0 };
      rebuiltLayers.set(path, { members: r.members + 1, ifOverwritten: r.ifOverwritten + (skippable ? 1 : 0) });
    }
    if (state === 'update' && placed.length === 0 && moves.length === 0 && extras.length === 0 && dropped.length === 0 && !(m.drawn ?? []).length && !rxv.differs && !nested.length) {
      counts.reapplied++;
      const k = '.\u0000stamp\u0000\u0000';
      const c = changes.get(k) ?? { part: '.', field: 'stamp', from: planMoved ? 'an earlier version of Prism3' : 'an earlier executor revision', to: 're-applied — no field-level difference visible', members: 0, sample: [] };
      c.members++;
      foundOn(c, m.name);
      changes.set(k, c);
    }
    if (edit) {
      // A child added or removed by hand makes the member's paths unreliable, so an update skips the
      // whole member rather than going node by node (§4).
      const structural = edit.added.length + edit.removed.length > 0;
      // A CONFLICT is a hand-edited node the update would also write. Where neither the plan nor the
      // executor moved, the update writes nothing, so nothing conflicts: the node differs from the plan
      // only because of the edit itself. Where one moved, the baseline holds hashes, not values, so a
      // difference on an edited node cannot be split into the edit's part and the plan's part, and it is
      // reported as a conflict. That can over-report; it never hides one.
      const moved = planMoved || (revField !== null && revField !== rev);
      const added = new Set(edit.added), removed = new Set(edit.removed);
      for (const p of [...edit.changed, ...edit.added, ...edit.removed]) {
        const at = inPlan(p);
        // AN EDIT THE UPDATE WOULD LOSE (#2673) is a conflict whatever moved: the update rebuilds its layer.
        const lost = loses(at);
        handEdits.push({ member: m.name, path: p, conflict: lost || (moved && touched.has(at)), structural, ...(lost ? { lost: true as const } : {}), ...(added.has(p) ? { layer: 'added' as const } : removed.has(p) ? { layer: 'removed' as const } : {}) });
      }
    }
  }

  // ---- the set's properties ------------------------------------------------------------------------------
  const properties: SetPreview['properties'] = { add: [], edit: [], rename: [], retype: [], remove: [] };
  const keptProperties: string[] = [], mergedSlots: string[] = [];
  const renamedProperties: { name: string; was: string }[] = [], ownDefaults: OwnDefault[] = [], ownOptions: OwnDefault[] = [];
  // A single-component def (#2296) has no set, so there are no definitions to read and nothing to compare.
  if (host.single) { /* no properties */ }
  else if (host.definitions === null) {
    if (!blockers.some((b) => b.includes('#1780'))) blockers.push(WHY.noDefinitions());
  } else {
    let wanted: ReturnType<typeof planSetProperties> = [];
    try { wanted = planSetProperties(plans); } catch (err) { blockers.push(WHY.contradicts((err as Error).message)); }
    const have = new Map<string, { key: string; type: string; defaultValue?: unknown; preferredValues?: readonly { key?: unknown }[] }>();
    const asSlot = (name: string): string | undefined => wanted.find((w) => w.type === 'SLOT' && w.layer === name && w.name !== name)?.name;
    // #5895: Prism3's own by its record, or, with no record, by the ledger. `twins`: a name two properties have, not both
    // Prism3's. The recorded one is the plan's.
    const ours = new Set<string>(), recordedAs = new Set<string>(), renamedFrom = new Map<string, string>(), twins: string[] = [];
    // #5930: which of two is Prism3's, by the record, then by the set's own layers. Prism3's is read first, so its default is
    // the one compared.
    const slotIsOurs = !host.made || read.members.some((m) => m.updating != null);
    const sorted = twinsOn(host.members.map((m) => ({ name: m.name, root: m.snap })), host.definitions, wanted, plans, host.made, () => !slotIsOurs);
    const own = new Set([...sorted.values()].map((t) => t.own));
    for (const [k, d] of Object.entries(host.definitions).sort(([a], [b]) => Number(own.has(b)) - Number(own.has(a)))) {
      if (d.type === 'VARIANT') continue;
      const name = k.replace(/#[^#]*$/, '');
      // A recorded slot back under its layer's name is still the plan's (#5577): a build stopped before the rename.
      const recorded = !!host.made?.includes(k) || (d.type === 'SLOT' && madeNameOf(k, host.made) !== undefined && asSlot(name) !== undefined);
      if (have.has(name) && !(recorded && recordedAs.has(name))) { twins.push(name); if (!recorded) continue; }
      if (recorded) recordedAs.add(name);
      const was = recorded ? undefined : madeNameOf(k, host.made);
      if (was !== undefined) renamedFrom.set(name, was);
      if (recorded || (!host.made && ledgerNames(defId, name, ledger))) ours.add(name);
      have.set(name, { key: k, type: String(d.type ?? ''), defaultValue: d.defaultValue, ...(d.preferredValues ? { preferredValues: d.preferredValues } : {}) });
    }
    // A NAME THE BUILD WOULD TAKE FOR PRISM3'S OWN (#5895). It finds a property by name, so of two it can wire the designer's,
    // and it merges a second slot property under a slot's name, or its layer's, into the plan's and deletes it (#5577). On a
    // set with a record the other one is known to be someone's own, so the set is refused with its name. A slot can also be
    // what a build that didn't finish left, made for a layer and not merged yet: with no record, or with a member still
    // marked in progress, the merge goes on and is named. #5930: only of one Prism3's own slot layers point at, as the build
    // does. Any other is kept, and named so.
    const slots = [...sorted].flatMap(([name, t]) => (wanted.some((w) => w.name === name && w.type === 'SLOT') ? [t] : []));
    if (slotIsOurs) {
      mergedSlots.push(...new Set(slots.flatMap((t) => t.leftover).map(bareName)));
      keptProperties.push(...new Set(slots.flatMap((t) => t.theirs).map(bareName)));
    }
    for (const name of new Set(twins)) {
      const w = wanted.find((x) => x.name === name);
      if (!w) keptProperties.push(name);
      else if (w.type === 'SLOT' && slotIsOurs) continue;
      else if (host.made) blockers.push(WHY.twin(name));
      else keptProperties.push(name);
    }
    for (const [name, h] of have) {
      const slot = h.type === 'SLOT' && !ours.has(name) ? asSlot(name) : undefined;
      if (slot === undefined) continue;
      if (!slotIsOurs) blockers.push(WHY.twin(name));
    }
    // A PROPERTY RENAMED IN THE LEDGER (#2759): the set's property under its old name, where the plan wants the new
    // name and the set has none, is renamed in place, so every instance keeps the value a designer gave it. Its old
    // name is then read as the new one, so it is neither removed nor added below. A rename keeps the type, so a property of
    // another type under an old name is not the one the ledger means: Banner's `body` was the slot, and is a switch (#5577).
    // A slot property still under its layer's name (a build stopped before it was renamed, #5577) is that same property.
    for (const [name, h] of [...have]) {
      const to = (ours.has(name) ? renameProperty(defId, name, ledger) : null) ?? wanted.find((w) => w.type === 'SLOT' && w.layer === name)?.name ?? null;
      if (to === null || have.has(to) || !wanted.some((w) => w.name === to && w.type === h.type)) continue;
      properties.rename.push({ name: to, type: h.type, from: name, to });
      have.delete(name);
      have.set(to, h);
      if (ours.has(name)) ours.add(to);
    }
    // #6417: words that aren't Prism3's, on a text property the update would take away or change the type of. Nothing here can keep them, so the set waits.
    const goes = (name: string, h: { key: string; type: string; defaultValue?: unknown }): void => {
      const lost = h.type === 'TEXT' ? wordsLost(defId, name, h.key, h.defaultValue, host.defaultsMade) : null;
      if (lost) blockers.push(WHY.losesWords(name, lost.was));
    };
    const keep = (name: string): void => { const was = renamedFrom.get(name); if (was !== undefined) renamedProperties.push({ name, was }); else keptProperties.push(name); };
    for (const w of wanted) {
      const h = have.get(w.name);
      if (!h) { properties.add.push({ name: w.name, type: w.type }); continue; }
      // A property can't change type in place: the update would delete it, with its value on every instance.
      if (h.type !== w.type && !ours.has(w.name)) { blockers.push(WHY.ownProperty(w.name)); continue; }
      if (h.type !== w.type) { goes(w.name, h); properties.retype.push({ name: w.name, type: w.type, from: h.type, to: w.type }); continue; }
      // #5915 review: someone's own under a name the plan needs, on a set whose record says which are Prism3's. The build
      // uses it, and its default stays theirs, so it is named. An empty record can't tell theirs from a copy's.
      if (w.type !== 'SLOT' && host.made?.length && !ours.has(w.name)) { keep(w.name); continue; }
      // An INSTANCE_SWAP default is a node id the host chose; it has no plan-side value to compare. A SLOT has no
      // default at all (#2417).
      if (w.type === 'INSTANCE_SWAP' && w.preferIcons) {
        // #5929: the executor asks the same of the live set, and leaves such a list.
        const whose = optionsWas(h.key, h.preferredValues, host.optionsMade, () => (ports as UpdatePorts).iconOptions?.(w.swapTarget));
        if (whose) ownOptions.push({ name: w.name, ...(whose === 'unrecorded' ? { unrecorded: true as const } : {}) });
      }
      if (w.type === 'INSTANCE_SWAP' || w.type === 'SLOT') continue;
      if (h.defaultValue === w.default) continue;
      // #6417: one Prism3 didn't write is somebody's, or may be, so the update leaves it.
      const whose = defaultWas(h.key, h.defaultValue, host.defaultsMade, w.type === 'BOOLEAN' ? keptSwitch(defId, w.name, ledger) : undefined);
      if (whose) ownDefaults.push({ name: w.name, ...(whose === 'unrecorded' ? { unrecorded: true as const } : {}) });
      else properties.edit.push({ name: w.name, type: w.type, from: String(h.defaultValue), to: String(w.default) });
    }
    // A second slot property under a wanted slot's layer name is not removed here: the executor's merge pass re-points its
    // slots at the kept one, then deletes it (#5577). Removed first, it would leave those slots with no property.
    for (const [name, h] of have) if (!wanted.some((w) => w.name === name || (h.type === 'SLOT' && w.type === 'SLOT' && w.layer === name))) {
      if (ours.has(name)) { goes(name, h); properties.remove.push({ name, type: h.type }); } else keep(name);
    }
  }

  const restored = matched.filter((l) => l.m.stamp && read.marked?.has(l.m.id)).map((l) => l.m.name);
  const needsChoice: Choice[] = [];
  if (drops.length) needsChoice.push('drops');
  if (handEdits.length) needsChoice.push('handEdits');
  if (counts.noBaseline) needsChoice.push('noBaseline');
  if (collapse.length && !ownAxes.size) needsChoice.push('axisCollapse');
  // WHAT THE APPLY WOULD REFUSE IS A BLOCKER HERE (#2592), by the one test both read, so the confirm step shows it.
  const refused = setRefusal({ needsChoice, axes: { from: hostAxes, to: planAxes }, unstamped, moves, merges }, [...read.members.map((m) => m.name), ...read.others]);
  if (refused) blockers.push(refused.reason);
  // The blockers Adopt claims its way past; every one is still a blocker here, for the update.
  const adoptClears = refused?.adoptClears ? [refused.reason] : [];

  // A set with members refused or to collapse is refused by the update, so it reports no moves either.
  const positions = blockers.length || host.single ? [] : gridMoves(plans, host.members, host.labelColumn);
  if (positions.length) counts.move = positions.length;

  const replacedSelf = new Set(replacements.filter((r) => r.path === '.').map((r) => r.member));
  const acted = replacedLayers.filter((r) => r.path !== '.' && !replacedSelf.has(r.member));
  const body = {
    set: host.name,
    page: host.page,
    setKey: host.key,
    counts,
    ...(isPublished(read.publish) ? { publish: read.publish } : {}),
    ...(read.updatesOff ? { updatesOff: read.updatesOff } : {}),
    blockers,
    axes: { from: hostAxes, to: planAxes, renames: axisRenames },
    properties,
    ...(keptProperties.length ? { keptProperties } : {}),
    ...(renamedProperties.length ? { renamedProperties } : {}),
    ...(ownDefaults.length ? { ownDefaults } : {}),
    ...(ownOptions.length ? { ownOptions } : {}),
    ...(renamedIcons.size ? { renamedIcons: [...renamedIcons.values()] } : {}),
    ...(mergedSlots.length ? { mergedSlots } : {}),
    changes: [...changes.values()],
    replacements: replacements,
    adds: adds,
    drops: [...drops, ...collapse],
    ...(sizesOff.length ? { sizesOff } : {}),
    ...(restored.length ? { restored } : {}),
    ...(merges.length ? { merges } : {}),
    unstamped: unstamped,
    adoptable,
    held,
    renames: renames,
    moves,
    possibleRenames: possibleRenames,
    handEdits: handEdits,
    states,
    ...(positions.length ? { positions: positions } : {}),
    ...(removedLayers.size ? { removedLayers: [...removedLayers].map(([path, members]) => ({ path, members })) } : {}),
    // A member that would need replacing itself is refused whole, so none of its layers is replaced either.
    ...(acted.length ? { replacedLayers: acted } : {}),
    // Updates off, the apply writes nothing to the set (#2956), so nothing on it is rebuilt.
    ...(rebuiltLayers.size && !read.updatesOff ? { rebuiltLayers: [...rebuiltLayers].map(([path, r]) => ({ path, members: r.members, ...(r.ifOverwritten ? { ifOverwritten: r.ifOverwritten } : {}) })) } : {}),
    ...(partWay.length ? { partWay } : {}),
    ...(strokesUnsure.length ? { strokesUnsure } : {}),
    ...(recorded.length ? { recorded } : {}),
    ...(lateLinks ? { lateLinks: true as const } : {}),
    needsChoice,
    ...(adoptClears.length ? { adoptClears } : {}),
  };
  // THE PREVIEW HASH covers what the preview says AND the file state it was read from — each member's id,
  // stamp, current node hashes and hand edits — so a confirm (PR 2) can refuse an apply over a file that moved after
  // the preview even where the preview's own text would not have changed.
  const prints: unknown[] = [];
  const listed = new Map<string, string[]>();
  for (const h of handEdits) listed.set(h.member, [...(listed.get(h.member) ?? []), h.path]);
  const fingerprint = read.members.map((m) => {
    const b = baselineOf(m.snap);
    // One the plan has no place for is read as the pass after load reads it.
    prints.push(...editsPrintOf(m, b, isBare(m) ? barePaths(b) : [...(countedOn.get(m.id) ?? (m.stamp ? pathsOf(editsOn(settled(m, b, undefined, layerMap), b, undefined, layerMap)) : [])), ...(listed.get(m.name) ?? [])]));
    return [m.id, m.name, m.stamp, b.nodes, b.reactions ?? null];
  });
  // #6907: AND WHAT EACH HAND EDIT HOLDS NOW. A node's hash leaves out the drawing of its vectors, and the ink and words set inside a
  // nested part, so one of those edited a second time read as the edit the person had chosen Overwrite for.
  // #7012: and each value set in place of a variable, which no node's hash holds where it is a size.
  // #7042: `recorded` is left out, as Theme writes it down earlier in the same run (`unnotedEdits`). The values it is told by are in `values`.
  const previewHash = fnv(JSON.stringify([{ ...body, recorded: undefined }, fingerprint, ...(prints.length ? [prints] : []), ...(values.size ? [{ values: [...values].sort() }] : [])]));
  const engines = [...new Set(read.members.filter((m) => m.stamp).map((m) => engineHalf(m.stamp)))].sort();
  const bare = new Set(uncheckedIn({ states }));
  if (onEdits && (handEdits.length || bare.size)) {
    const edited = new Map<string, SetPreview['handEdits']>(), planFor = new Map(matched.map((l) => [l.m.id, planned.get(l.target)] as const));
    // What Keep does with the variant as a whole (`plan` in `update-apply.ts`): leaves it out of the update for its edits.
    const moved = new Set([...states.filter((s) => s.restructured), ...handEdits.filter((h) => h.lost), ...replacements.filter((r) => r.path === '.')].map((h) => h.member));
    for (const h of handEdits) edited.set(h.member, [...(edited.get(h.member) ?? []), h]);
    const ownOf = new Map([...reads.values()].flatMap((r) => ('adopted' in r && r.adopted ? [[r.m.id, r.adopted as Map<string, string[]>] as const] : [])));
    const readOf = new Map([...reads.values()].map((r) => [r.m.id, r.m] as const));   // #7099: each record as the edits were found by
    onEdits(read.members.filter((m) => edited.has(m.name) || bare.has(m.name)).map((m) => ({
      name: m.name, id: m.id, snap: m.snap, baseline: readOf.get(m.id)?.baseline ?? m.baseline, now: baselineOf(m.snap), plan: planFor.get(m.id), live: m.live?.(), edits: edited.get(m.name) ?? [], whole: moved.has(m.name), ...(ownOf.has(m.id) ? { adopted: ownOf.get(m.id)! } : {}) })), layerMap);
  }
  return { ...body, previewHash, ...(prints.length ? { editsPrint: editsPrint(prints) } : {}), ...(engines.length ? { engines } : {}) };
};

// ---- reading the host --------------------------------------------------------------------------------------

type LiveSet = { name?: unknown; id?: unknown; key?: unknown; parent?: unknown; children?: readonly unknown[]; componentPropertyDefinitions?: unknown };

/** #2831 — a set's or component's publish status, read guarded: `undefined` when the host has no such call, throws, or
 *  answers something else. */
const publishOf = async (n: unknown): Promise<PublishStatus | undefined> => {
  try {
    const s = await (n as { getPublishStatusAsync?: () => Promise<unknown> }).getPublishStatusAsync?.();
    return s === 'UNPUBLISHED' || s === 'CURRENT' || s === 'CHANGED' ? s : undefined;
  } catch { return undefined; }
};

/** The page a node sits on, by walking up. */
const pageOf = (n: unknown): string => {
  let p: unknown = n;
  for (let i = 0; i < 64 && p; i++) {
    const q = p as { type?: unknown; name?: unknown; parent?: unknown };
    if (q.type === 'PAGE') return String(q.name ?? '');
    try { p = q.parent; } catch { return ''; }
  }
  return '';
};

/** A set as plain data: every coordinate child snapshotted with its stamp and stored baseline. Reads
 *  only; each host read is guarded, so a getter that throws is a fact in the view rather than a crash. */
/** What a person put on a member that its record doesn't hold (#5556): a description other than the one Prism3 recorded
 *  writing (none on a set's variants; a component with no set, such as Spinner's, has one), a documentation link, a
 *  bold, italic or underline over a text style, on a text of the member's own, or a field Prism3 never sets (`setByHand`). */
const theirsOn = (c: { description?: unknown; documentationLinks?: readonly unknown[]; getSharedPluginData?: (ns: string, k: string) => string }, into?: unknown, sized = false): boolean => {
  const over = (n: unknown): boolean => {
    const x = n as { type?: string; children?: readonly unknown[] };
    return x.type === 'TEXT' ? !!overStyle(x) : x.type !== 'INSTANCE' && (x.children ?? []).some(over);
  };
  // #5896: what the variant it merges into has too isn't lost.
  const twin = into as typeof c | undefined, said = (x: typeof c): string => ownDescription(String(x.description ?? '')).trim(), links = (x: typeof c): string => JSON.stringify(x.documentationLinks ?? []);
  return (said(c) !== (c.getSharedPluginData?.(NS, DESCRIPTION_KEY) ?? '').trim() && !(twin && said(c) === said(twin))) || (!!c.documentationLinks?.length && !(twin && links(c) === links(twin)))
    || (into ? setByHandOver(c, into, sized).length > 0 : over(c) || setByHand(c));
};
/** One member as plain data: its stamp, record, in-progress marker and snapshot, each host read guarded. `name` is
 *  its coordinate; `nodeName`, the node's own name where that differs (#2296). */
export const readMember = async (raw: unknown, name: string, nodeName?: string, drawVars?: ReadonlyMap<string, DrawVar>): Promise<HostMember> => {
  const c = raw as { id?: unknown; description?: unknown; documentationLinks?: readonly unknown[]; getSharedPluginData?: (ns: string, k: string) => string };
  let stamp = '';
  try { stamp = c.getSharedPluginData?.(NS, STAMP_KEY) ?? ''; } catch { stamp = ''; }
  let updating: string[] | null = null;
  try {
    const marker = c.getSharedPluginData?.(NS, UPDATING_KEY) ?? '';
    if (marker) updating = (JSON.parse(plainPaths(marker)) as unknown[]).map(String);
  } catch { updating = []; }
  const left = updating ? readLeft(c) : null;
  const stored = readBaseline(c);
  // #7098: one an update was adding when it ended is Prism3's own, not finished. Nothing on it was read since, so as with any variant a closed update
  // was part-way through, only a layer the plan doesn't have can be told from its work.
  const begun = !stored && !!stamp && wasAdding(c);
  if (begun) updating ??= [];
  const fmt = stored ? null : recordFormat(c);
  const snap = await snapshotMember(c);
  // #5389: an earlier record is read upgraded where it is proven as recorded. In memory only: the check writes nothing.
  const up = stored ? upgradeRecord(stored, snap) : null;
  return { name, id: String(c.id ?? ''), stamp, baseline: up?.record ?? (begun ? left ?? { v: BASELINE_V, nodes: {} } : null), snap, updating, ...(left ? { left } : {}), ...(nodeName ? { nodeName } : {}),
    ...(drawVars ? { drawn: drawnFaults(c, drawVars, undefined, snap) } : {}), ...(!begun && fmt !== null && fmt !== BASELINE_V ? { earlierRecord: true } : {}),
    ...(up?.upgraded.length ? { upgraded: up.upgraded } : {}),
    theirs: (into, sized) => theirsOn(c, into, sized), live: () => raw,
    ...(c.getSharedPluginData?.(NS, UNPROVEN_KEY) || planHalf(stamp) === ADOPTED ? { unproven: true } : {}),
    face: () => faceMark(raw, snap) };
};

/** THE MODES A SET STOOD IN AS IT WAS READ (the review of #6238), by the view read from it. Figma reports no change on the set
 *  when a page or section above it is switched to another mode, yet every bound color and size in it moves, and a kept read
 *  holds what they were. So a read is used again only while the set stands in the same modes. Taken as the read starts, so
 *  a switch partway through it is one too. */
const readIn = new WeakMap<HostSetView, string>();
const modesOf = (set: LiveSet): string => { try { return JSON.stringify((set as { resolvedVariableModes?: unknown }).resolvedVariableModes ?? null); } catch { return ''; } };
export const readSetView = async (set: LiveSet, breathe?: () => Promise<void>, drawVars?: ReadonlyMap<string, DrawVar>): Promise<HostSetView> => {
  const modes = modesOf(set);
  const members: HostMember[] = [];
  const others: string[] = [];
  let n = 0;
  let last = Date.now();
  for (const raw of set.children ?? []) {
    // A 432-member set is about 13,000 nodes to read; handing the thread back every few members keeps
    // Figma responsive while it runs (#684's reason). #3301: and once about `PACE_MS` of reading has run, since 24
    // members of a large component (a field, a dialog) are thousands of host reads in one turn.
    if (breathe && (++n % 24 === 0 || Date.now() - last >= PACE_MS)) { await breathe(); last = Date.now(); }
    const name = String((raw as { name?: unknown }).name ?? '');
    if (coordKey(name) === null) { others.push(name); continue; }
    members.push(await readMember(raw, name, undefined, drawVars));
  }
  let definitions: HostSetView['definitions'] = null;
  try { definitions = (set.componentPropertyDefinitions ?? {}) as HostSetView['definitions']; } catch { definitions = null; }
  let key = '';
  try { key = typeof set.key === 'string' ? set.key : ''; } catch { key = ''; }
  const labelColumn = readLabelColumn(set);
  const publish = await publishOf(set);
  const updatesOff = readUpdatesOff(set);
  const made = madeOn(set), defaults = defaultsMade(set), options = optionsMade(set);
  const view: HostSetView = { name: String(set.name ?? ''), id: String(set.id ?? ''), key, page: pageOf(set), members, others, definitions, ...(made ? { made } : {}), ...(Object.keys(defaults).length ? { defaultsMade: defaults } : {}), ...(Object.keys(options).length ? { optionsMade: options } : {}), ...(labelColumn ? { labelColumn } : {}), ...(publish ? { publish } : {}), ...(updatesOff ? { updatesOff } : {}) };
  readIn.set(view, modes);
  return view;
};

/** The reason a member is left out when its node moved between the read and the write (#2301). DRAFT. */
export const MOVED = 'it moved or is gone since it was read';

/** The live child a member was read from, by its node id, or `null` when that node is gone or renamed since. */
const liveNode = (set: LiveSet, m: HostMember): { name?: unknown; setSharedPluginData?: (ns: string, k: string, v: string) => void } | null => {
  if (!m.id) return null;
  // `child`, not `node`: the release build's whitespace minifier would print `?node:null`, which the main thread's
  // `node:` builtin scan (build.mjs) reads as a builtin (#4232).
  const child = (set.children ?? []).find((c) => String((c as { id?: unknown }).id ?? '') === m.id) as { name?: unknown } | undefined;
  return child && String(child.name ?? '') === (m.nodeName ?? m.name) ? child : null;
};

/** What `capture-baseline` decides for one member, pure. It records a baseline only where the member is
 *  stamped by the CURRENT plan, has none yet, and reads back with no field difference against that plan:
 *  then the member as it stands is what Prism3 built, and recording it launders nothing. */
/** One field where a member differs from its plan, NAMED (#2295): the part, the property, the plan's value and the
 *  file's. A count alone ("differs in 1 place") leaves nobody able to tell a hand edit from an engine change. */
export type Difference = { part: string; field: string; plan: string; file: string };

/** Every field a member's snapshot differs from its plan in, by part (`.` for the member itself). */
export const differencesOf = (plan: AnatomyPlan, m: HostMember, ports: ReadPorts, rx?: { planned: ReadReaction[]; read: ReadReaction[] } | null): Difference[] => {
  const rootName = plan.root.name;
  const rel = (p: string): string => (p === rootName ? '.' : p.startsWith(`${rootName}/`) ? p.slice(rootName.length + 1) : p);
  const out: Difference[] = diffAnatomy([plan], [m.snap as unknown as HostNode], () => m.name, ports)
    .filter((d) => d.field !== 'member')
    .map((d) => ({ part: rel(d.path), field: d.field, plan: d.expected, file: d.actual }));
  const extras: { path: string; layer: SnapNode }[] = [];
  extraChildren(plan.root, m.snap, '.', extras);
  for (const { path: part } of extras) out.push({ part, field: 'children', plan: 'absent', file: 'present' });
  const dropped: { part: string; file: string }[] = [];
  droppedFills(plan.root, m.snap, '.', ports, dropped);
  for (const { part, file } of dropped) out.push({ part, field: 'fill', plan: 'none', file });
  for (const f of m.drawn ?? []) out.push({ part: f.part, field: f.field, plan: f.want, file: f.file });
  if (rx && reactionVerdict(rx.planned, rx.read).differs) out.push({ part: '.', field: REACTIONS, plan: reactionsText(rx.planned), file: reactionsText(rx.read) });
  return out;
};

export const captureVerdict = (plan: AnatomyPlan | undefined, m: HostMember, ports: ReadPorts, rx?: { planned: ReadReaction[]; read: ReadReaction[] } | null, /** #6417 */ words: ReadonlyMap<string, string> = new Map()): { record: boolean; reason: string; differences?: Difference[] } => {
  if (!plan) return { record: false, reason: 'not a variant Prism3 builds' };
  if (!m.stamp) return { record: false, reason: 'unstamped' };
  if (m.baseline) return { record: false, reason: 'already has a baseline' };
  if (planHalf(m.stamp) !== planHalf(memberStamp(plan))) return { record: false, reason: 'built by an earlier version of Prism3' };
  const differences = differencesOf(withWords(plan, words), m, ports, rx);
  if (differences.length) return { record: false, reason: `differs from what Prism3 expects in ${differences.length} place(s)`, differences };
  return { record: true, reason: 'recorded' };
};

/** `capture-baseline` over one set: a baseline written on every member `captureVerdict` clears, each
 *  other member reported with its reason. Matching is by coordinate against the plan as it stands; a
 *  member the ledger would rename is not current, so it is not captured. The stamp is never rewritten. */
export const captureSet = async (set: LiveSet, plans: AnatomyPlan[], ports: ReadPorts, breathe?: () => Promise<void>, read?: HostSetView): Promise<{ recorded: number; skipped: { member: string; reason: string; differences?: Difference[] }[]; upgraded: number }> => {
  const planned = new Map(plans.map((p) => [coordKey(planComponentName(p)), p] as const));
  // A copy or a malformed stamp is not Prism3's (#2300), so its member is not captured: Adopt is its path.
  // `read` is a view already taken (a single-component def's, #2296); else the set is read here.
  const view = ownedView(read ?? await readSetView(set, breathe, (ports as UpdatePorts).drawVars));
  let recorded = 0, upgraded = 0;
  const skipped: { member: string; reason: string; differences?: Difference[] }[] = [];
  const plannedRx = reactionMap(plans.map((p) => planComponentName(p)), plans[0]?.pressState), words = keptWords(plans[0]?.component ?? '', view, plans);
  for (const m of view.members) {
    const plan = planned.get(coordKey(m.name));
    const v = captureVerdict(plan, m, withSetSlots(ports, view.definitions), plan ? memberReactions(plannedRx, plan, m) : null, words);
    // AN EARLIER RECORD, UPGRADED (#5389): a member that has one is not captured again, but each of its paths proven as
    // recorded is stored in the current format. Read off the node again, by its id, as the capture is.
    if (m.baseline && m.upgraded?.length) { const node = liveNode(set, m); if (node && (await writeUpgrade(node)).length) upgraded++; }
    if (!v.record) { skipped.push({ member: m.name, reason: v.reason, ...(v.differences ? { differences: v.differences } : {}) }); continue; }
    // BY THE NODE ID IT WAS READ FROM (#2301), so a set reordered while it was read cannot put the record on another
    // member. A node that is gone, or no longer carries the name it was read under, is left out.
    const node = liveNode(set, m);
    if (!node) { skipped.push({ member: m.name, reason: MOVED }); continue; }
    // #4100: the comparison above reads no artwork, effect or link the plan is silent on, so this record can hold a
    // redraw. Marked first, so no record is ever there without its mark.
    markUnproven(node);
    await writeBaseline(node);
    recorded++;
  }
  return { recorded, skipped, upgraded };
};

/** The plan field an adopted member's stamp carries. It is no plan's stamp, so an adopted member reads `update`,
 *  never `current`: the member is the designer's as they made it, recorded, and the next update brings it to the
 *  plan in place (#2283). */
export const ADOPTED = 'adopted';
/** #7101: a variant adopted with work on it that an update would write over, and the layers that hold it. */
export type AdoptedDiffers = { member: string; layers: string[]; /** Layers Prism3 draws that it has none of, which the next update adds. Absent when none. */ lacks?: string[] };

/**
 * ADOPT (§10 Q4, #2283): the one-time claim of a member Prism3 did not build. An unstamped member on a planned
 * coordinate gets its as-built record as it stands, then a stamp, written last, whose plan field is `ADOPTED`.
 * From then on it is an ordinary out-of-date member: a later hand edit is told from the update's own writes,
 * and the update keeps its node, so instances of it keep their link.
 *
 * Only a member the plan has a coordinate for, and no stamped member holds, is adopted. Any other is left as it
 * is with its reason: one off the plan would only be marked deprecated, and one sharing a stamped member's
 * coordinate is a duplicate, which blocks the set.
 */
export const adoptSet = async (
  defId: string, set: LiveSet, plans: AnatomyPlan[], ports: ReadPorts, breathe?: () => Promise<void>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES,
): Promise<{ adopted: number; skipped: { member: string; reason: string }[]; differs: AdoptedDiffers[]; refused?: string }> => {
  const view = ownedView(await readSetView(set, breathe, (ports as UpdatePorts).drawVars));
  // THE DRY RUN DECIDES (#2299 review): which members Adopt may claim is the dry run's own matching, renames and axis
  // changes applied, and a set the dry run refuses (two members on one coordinate, two axis lists) is refused here
  // too, whole, with nothing written. Claiming members of a set the update cannot touch would only stamp them. The
  // one exception is the blocker Adopt itself clears, an axis change over unstamped members (#2603 review).
  const p = dryRunSet(defId, plans, view, ports, ledger);
  const refusing = p.blockers.filter((b) => !p.adoptClears?.includes(b));
  if (refusing.length) return { adopted: 0, skipped: [], differs: [], refused: refusing.join('; ') };
  const adoptable = new Set(p.adoptable);
  const held = new Map(p.held.map((h) => [h.member, h.byPrism3] as const));
  const stamp = `${ENGINE_VERSION}|${ADOPTED}|${EXECUTOR_REVISION}`;
  const planned = new Map(plans.map((x) => [coordKey(planComponentName(x)), x] as const)), lands = new Map(p.moves.map((x) => [x.from, x.to] as const)), layers = partRenames(defId, ledger);
  const slotted = withSetSlots(ports, view.definitions), rx = reactionMap(plans.map((x) => planComponentName(x)), plans[0]?.pressState), differs: AdoptedDiffers[] = [];
  let adopted = 0;
  const skipped: { member: string; reason: string }[] = [];
  for (const m of view.members) {
    if (m.stamp) continue;
    if (!adoptable.has(m.name)) {
      skipped.push({ member: m.name, reason: held.has(m.name) ? (held.get(m.name) ? 'a Prism3 variant has this coordinate' : 'another variant has this coordinate') : 'not a variant Prism3 builds' });
      continue;
    }
    // By node id, not by position (#2301).
    const node = liveNode(set, m);
    if (!node) { skipped.push({ member: m.name, reason: MOVED }); continue; }
    markUnproven(node); // a person drew it, so its record holds their work as built (#5556)
    await writeBaseline(node);
    node.setSharedPluginData?.(NS, STAMP_KEY, stamp);
    adopted++;
    // #7101: what on it an update would write over, so the result can say so.
    const to = lands.get(m.name) ?? m.name, plan = planned.get(coordKey(to) ?? to);
    if (!plan) continue;
    const now = baselineOf(m.snap), { edit: d, lacks = [] } = withAdopted(defId, { ...m, baseline: now, stamp }, now, { changed: [], added: [], removed: [] }, plan, layers, slotted, linkNames(defId, view, ledger), () => rx);
    if (d.changed.length + d.added.length + lacks.length) differs.push({ member: m.name, layers: [...new Set([...d.changed, ...d.added])], ...(lacks.length ? { lacks } : {}) });
  }
  return { adopted, skipped, differs };
};

// ---- over a file ---------------------------------------------------------------------------------------------

/** The host the two commands read: the file's sets and its own variable and style catalogues. */
export type UpdateHost = {
  /** `children` and `insertChild` are the document's pages, for the page order (#2568). A host without them (a test's
   *  shim) has no page order to check. */
  root: { findAllWithCriteria(c: { types: string[] }): readonly unknown[]; readonly children?: readonly PageLike[]; insertChild?(index: number, child: PageLike): void };
  variables: { getLocalVariablesAsync(): Promise<readonly { id: string; name: string }[]>;
    /** Read only for a target with a script mode (#5510). */
    getLocalVariableCollectionsAsync?(): Promise<readonly { name: string; modes: readonly { modeId: string; name: string }[] }[]> };
  getLocalTextStylesAsync(): Promise<readonly { id: string; name: string; fontName?: { family: string; style: string }; fontSize?: number; boundVariables?: { fontSize?: { id: string } } }[]>;
  getLocalEffectStylesAsync(): Promise<readonly { id: string; name: string }[]>;
  /** The dry run loads every font a set's text needs, so a font that will not load blocks the set there (#2601). */
  loadFontAsync?(font: { family: string; style: string }): Promise<void>;
};

/**
 * WHAT AN UPDATE RUN SEARCHES THE FILE FOR (#3177): the components and sets (`locateSets`, `readSingleView`,
 * `hostPorts`, `fileBlockers`, the templates, the executor's own lookups), the canvas furniture by its tag, and the usage
 * panels by theirs. Read once per run (`runHost`); a lookup outside these is passed to the file and searches all of it.
 */
export const UPDATE_READ: readonly Criteria[] = [
  { types: ['COMPONENT_SET', 'COMPONENT'] },
  { types: ['INSTANCE'], sharedPluginData: { namespace: FURNITURE_NS, keys: [FURNITURE_KEY] } },
  { types: ['FRAME'], sharedPluginData: { namespace: DOC_PANEL_NS, keys: [DOC_PANEL_KEY] } },
];
/**
 * `host`, its lookups answered from ONE READ OF THE FILE (#3177, `run-read.ts`): every page loaded and searched a page
 * per turn, then shared by every set the run reads. A host already reading a run's is returned as it is, so the apply's
 * dry run shares the apply's read. Under `dynamic-page` a document-wide call still needs `loadAllPagesAsync` called; the
 * pages are loaded by then, so it loads nothing.
 */
export const runHost = async <H extends { root: object }>(host: H, breathe?: () => Promise<void>): Promise<H> => {
  if (isRunRoot(host.root)) return host;
  const all = (host as { loadAllPagesAsync?: () => Promise<void> }).loadAllPagesAsync;
  return withRoot(host, await readRun(host.root, UPDATE_READ, breathe, typeof all === 'function' ? () => all.call(host) : undefined));
};

/** One def to check: its id and the plans the engine would build for it today. */
export type UpdateTarget = {
  def: string; plans: AnatomyPlan[];
  /** #2296 — built as single top-level components (`emitAsComponents`: the icons, the spinner), not as a set. */
  single?: boolean;
  /** #846 — the def itself, for its usage panel (`docPanelDue`), and each component's display name for its chips.
   *  Absent, the dry run reads no panel: given only for a family's lead (#2927), whose set carries the family's. */
  doc?: { def: ComponentDef; names?: (id: string) => string; rtl?: HasRtl };
  /** #5510 — the script mode a right-to-left set is measured in and left in. Absent for every other set. */
  scriptMode?: ScriptModeRef;
  /** #5556 — what the brand's Sizes setting leaves out of the def (`sizesLeftOut`). Absent when nothing. */
  sizes?: SizesLeftOut;
};

/** The ports, from the FILE's catalogues. A resolver built from the plan would map every id to the name
 *  the comparison hopes for, and see no difference anywhere (`test-roundtrip.ts` says the same). */
/** The read ports, and the variables `drawn.ts` resolves a paint against (#2379). */
export type UpdatePorts = ReadPorts & { drawVars?: ReadonlyMap<string, DrawVar>; /** #5484 — the same variables by the name read here, so nothing asks Figma for a name again. */ varsNamed?: ReadonlyMap<string, DrawVar>; judged?: Judged; /** #5929 — what Prism3 offers on an icon swap (`iconOptions`), searched on first use. */ iconOptions?(target: string): readonly { key: string }[] };
export const hostPorts = async (host: UpdateHost): Promise<UpdatePorts> => {
  const vars = await host.variables.getLocalVariablesAsync();
  const texts = await host.getLocalTextStylesAsync();
  const styles = [...texts, ...await host.getLocalEffectStylesAsync()];
  const v = new Map(vars.map((x) => [x.id, x.name] as const));
  const st = new Map(styles.map((x) => [x.id, x.name] as const));
  const drawVars = new Map(vars.filter((x) => typeof (x as { resolveForConsumer?: unknown }).resolveForConsumer === 'function').map((x) => [x.id, x as unknown as DrawVar] as const));
  const varsNamed = new Map([...drawVars].map(([id, x]) => [v.get(id)!, x] as const));
  // A component key → its name (#2646), off the file's own components, for a native slot's preferred values.
  const comps = new Map<string, string>();
  for (const c of host.root.findAllWithCriteria({ types: ['COMPONENT_SET', 'COMPONENT'] }) as readonly { key?: unknown; name?: unknown }[])
    if (typeof c.key === 'string' && c.key) comps.set(c.key, String(c.name ?? ''));
  // A component's id → its name (#2645), for a swap override's value. Searched on first use, once: only a plan with a
  // swap override reads it, and the search is document-wide.
  let compsById: Map<string, string> | undefined;
  const componentById = (id: string): string | null => {
    compsById ??= new Map((host.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly { id?: unknown; name?: unknown }[]).map((c) => [String(c.id ?? ''), String(c.name ?? '')] as const));
    return compsById.get(id) ?? null;
  };
  let allComps: readonly object[] | undefined;
  const optionsFor = (target: string): readonly { key: string }[] => iconOptions(allComps ??= host.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly object[], target).options;
  // #5730: a text style's own size and the variable it is bound to, for a provider's label that follows it.
  const styleSize = (name: string): { size: number; variable: string | null } | null => {
    const t = texts.find((x) => x.name === name);
    return t && typeof t.fontSize === 'number' ? { size: t.fontSize, variable: t.boundVariables?.fontSize?.id ?? null } : null;
  };
  return { styleSize, varName: (id) => v.get(id) ?? null, styleName: (id) => st.get(id) ?? null, componentName: (k) => comps.get(k) ?? null, componentById, drawVars, varsNamed, iconOptions: optionsFor };
};

/** #7101: the name of the property a link goes to, as the update leaves it: one the ledger renames is read under its new name, where it is Prism3's own. By the set's record, or, with none, by the
 *  ledger, unless the set has one by the new name too, and then nobody can say whose the old one is. */
export const linkNames = (def: string, set: { definitions?: Record<string, unknown> | null; made?: readonly string[] }, ledger: readonly ComponentRename[] = COMPONENT_RENAMES) => (key: string): string => {
  const name = key.slice(0, key.lastIndexOf('#')), to = renameProperty(def, name, ledger);
  if (to === null || (set.made ? !set.made.includes(key) : Object.keys(set.definitions ?? {}).some((k) => k.slice(0, k.lastIndexOf('#')) === to))) return key;
  return `${to}${key.slice(name.length)}`;
};
/**
 * A MEMBER'S SNAPSHOT AS ITS LAYERS WILL BE NAMED (#2759): each layer the ledger renames, under its new name. The apply
 * renames those layers in place before anything else is written, so the plan is laid against the member as the build
 * will meet it, and a renamed layer reads as the same node rather than one removed and one added. The member itself
 * (the root) and an instance's contents (its main's) are never renamed. The record is left as it is: it was written
 * under the old names and is compared with the snapshot as read.
 */
export const renamedSnap = <T extends { name?: unknown; type?: unknown; children?: T[] }>(snap: T, map: ReadonlyMap<string, string>): T => {
  if (!map.size) return snap;
  const walk = (n: T, root: boolean): T => {
    const name = String(n.name ?? '');
    const out = { ...n, ...(root || !map.has(name) ? {} : { name: map.get(name) }) } as T;
    // What a record doesn't hold is not enumerable, so a spread drops it, and the diff reads it: a parent's size, and what is inside a nested component
    // (#7101: without it every set with a renamed layer read as having no text there).
    for (const [k, d] of Object.entries(Object.getOwnPropertyDescriptors(n))) if (!d.enumerable) Object.defineProperty(out, k, d);
    if (n.type !== 'INSTANCE' && n.children) out.children = n.children.map((c) => walk(c, false));
    return out;
  };
  return walk(snap, true);
};

/** The ports with the set's own SLOT properties (#2649): a member read as a snapshot has no set above its slots. */
export const withSetSlots = <P extends ReadPorts>(ports: P, definitions: Record<string, unknown> | null | undefined): P =>
  ({ ...ports, slotProperty: (k: string) => ((definitions ?? {}) as Record<string, Record<string, unknown>>)[k] ?? null });

const hasAxis = (set: unknown, axis: string): boolean => ((set as { children?: readonly { name?: unknown }[] }).children ?? []).some((c) => coordPairs(coordKey(String(c.name ?? '')) ?? '').some(([a]) => a === axis));
/** #5629 — the old sets of a combined def in the file, `live` (the set the update writes) aside: the one still under the
 *  combined id, the one that stepped aside from it, and those the combined set has no value for. Prism3's own only. */
export const oldSetsOf = (host: { root: { findAllWithCriteria(c: { types: string[] }): readonly unknown[] } }, def: string, live: unknown, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): { set: LiveSet; name: string; as: string }[] => {
  const c = combineOf(def, ledger);
  if (!c) return [];
  const id = (n: unknown): string => String((n as { id?: unknown } | null)?.id ?? '');
  return (host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as LiveSet[])
    .map((set) => { const name = String((set as { name?: unknown }).name ?? ''); return { set, name, as: name === def ? c.aside : name }; })
    .filter((x) => [def, c.aside, ...c.left].includes(x.name) && id(x.set) !== id(live) && prism3Set(x.set as unknown as PNode));
};

/** #5629 — EVERY member of the old set that stepped aside, with the coordinate its instances move to: the same one at the
 *  combined axis's `own`. `to` is null where they can't move, and `why` says which: `unbuilt` (the plan has no such
 *  variant, such as a size the brand turned off) or `own` (a variant Prism3 did not build). None is dropped from the
 *  list, so no placed instance is left behind without being counted. */
export type AsideMember = { id: string; to: string | null; edited: boolean; why?: 'unbuilt' | 'own' };
export const asideMembers = async (set: LiveSet, plans: readonly AnatomyPlan[], own: readonly [string, string], breathe?: () => Promise<void>, names?: Names): Promise<AsideMember[]> => {
  const planned = new Map(plans.map((p) => [coordKey(planComponentName(p)), p] as const));
  const layers = partRenames(plans[0]?.component ?? '');
  const read = new Map(ownedView(await readSetView(set, breathe)).members.map((m) => [m.id, m] as const));
  return (set.children ?? []).map((k) => {
    const id = String((k as { id?: unknown }).id);
    const m = read.get(id);
    if (!m?.stamp) return { id, to: null, edited: false, why: 'own' };
    const to = coordKey(`${m.name}, ${own.join('=')}`);
    if (to === null || !planned.has(to)) return { id, to: null, edited: false, why: 'unbuilt' };
    const now = baselineOf(m.snap), plan = planned.get(to), e = editsOn(settled(m, now, plan, layers), now, plan, layers, names);
    return { id, to, edited: !!m.baseline?.accepted?.length || (!!e && e.changed.length + e.added.length + e.removed.length > 0) };   // #6969
  });
};

/** #5629 — the work a combined set's old sets leave: see `SetPreview.combine`. One already marked deprecated is done,
 *  unless an instance on it can move now: a size turned back on gives a button left behind its variant again. */
const combineDue = async (host: UpdateHost, t: UpdateTarget, live: LiveSet, ledger: readonly ComponentRename[], breathe?: () => Promise<void>): Promise<{ due: NonNullable<SetPreview['combine']>; off: string[] }> => {
  const c = combineOf(t.def, ledger);
  const due: NonNullable<SetPreview['combine']> = [], off: string[] = [];
  for (const x of oldSetsOf(host, t.def, live, ledger)) {
    const marked = x.name === x.as && markedOnce(String((x.set as { description?: unknown }).description ?? ''));
    if (marked && x.as !== c!.aside) continue;
    let instances = 0, stay = 0, unbuilt = 0, own = 0;
    const go: OldMember[] = [];
    if (x.as === c!.aside) for (const m of await asideMembers(x.set, t.plans, [c!.axis, c!.own], breathe, await hostPorts(host))) {
      const node = (x.set.children ?? []).find((k) => String((k as { id?: unknown }).id) === m.id) as { getInstancesAsync?(): Promise<unknown[]> };
      const k = (await instancesInFile(node)).length;
      if (m.why === 'own') own += k; else if (m.why === 'unbuilt') unbuilt += k; else if (m.edited) stay += k; else if (k) go.push(node as OldMember);
    }
    // #6846: one with something on it Prism3 can't write stays, so it is never counted as one to move.
    const set = [...(await setOnPlaced(go, breathe)).values()], held = set.filter((w) => w.stuck.length).length;
    instances = set.length - held;
    if (marked && !instances) continue;
    if (readUpdatesOff(x.set)) { if (x.as === c!.aside) off.push(x.name); continue; }
    due.push({ set: x.name, as: x.as, instances, stay, ...(unbuilt ? { unbuilt } : {}), ...(own ? { own } : {}), ...(held ? { held } : {}), ...(marked ? { marked: true as const } : {}) });
  }
  return { due, off };
};

type Located = { found: LiveSet[]; name: string; from?: string };
/** A target's set, by the def's id. A file built before a def rename (#2759) holds the set under an earlier id: when
 *  no set has the current one, each id the ledger renames into it is tried, nearest first, and `from` names the one
 *  found. The apply renames that set in place. */
export const locateSets = (host: { root: { findAllWithCriteria(c: { types: string[] }): readonly unknown[] } }, t: UpdateTarget, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Located => {
  const name = t.plans[0]?.component ?? t.def;
  const sets = host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as LiveSet[];
  const named = (n: string): LiveSet[] => sets.filter((s) => (s as { name?: unknown }).name === n);
  const found = named(name);
  // #5629: the combined id on a set without the combined axis is one of the old sets. The set renamed into it is the one
  // updated, when the file has it.
  const old = combineOf(name, ledger);
  const aside = old && found.length === 1 && !hasAxis(found[0], old.axis) && prism3Set(found[0] as unknown as PNode)
    && formerDefIds(name, ledger).some((id) => named(id).length);
  if (found.length && !aside) return { found, name };
  for (const from of formerDefIds(name, ledger)) {
    const old = named(from);
    if (old.length) return { found: old, name, from };
  }
  return { found, name };
};

/**
 * A SINGLE-COMPONENT DEF, READ AS ONE SET (#2296, owner decision Q109). An `emitAsComponents` def (the icons, the
 * spinner) leaves no set: each member is a top-level COMPONENT named `<component>/<value>`. They are read here into
 * the same view a set gives, so the dry run, the capture and the apply run unchanged on them.
 *
 *   - THE WHOLE FILE is searched (Q109 C), as the build's own lookup does, so an icon moved to another page is still
 *     found and updated in place, not rebuilt as a second one.
 *   - Each `<component>/<value>` is the member `<axis>=<value>`: one axis, so the mapping back is exact. A name with a
 *     further `/` is no member value, and is listed under `others`, never read, unless that value is one of the def's
 *     own plan coordinates: a provider logo's value is `<kind>/<name>` (`provider-logo/payment/visa`, #2343), or a value the
 *     ledger renamed or dropped (`provider-logo/card/visa`, #2343 PR 3), so the dry run renames or deprecates it in place.
 *   - OWNERSHIP IS THE STAMP, NEVER THE NAME: the dry run's own reading (`ownedView`, #2300) decides. A hand-made
 *     icon, even one carrying a Prism3 glyph's exact name, is unstamped: it holds its coordinate, so that glyph is
 *     never built beside it (Q109 A), and it is never written.
 *
 * `set` is a stand-in for the by-id lookups the capture and Adopt make: its children are the components read.
 */
export const readSingleView = async (host: UpdateHost, t: UpdateTarget, breathe?: () => Promise<void>, drawVars?: ReadonlyMap<string, DrawVar>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Promise<{ view: HostSetView; set: LiveSet; from?: string }> => {
  const component = t.plans[0]?.component ?? t.def;
  const first = t.plans[0] ? coordKey(planComponentName(t.plans[0])) : null;
  const axis = first ? coordPairs(first)[0][0] : 'name';
  const known = new Set(t.plans.map((p) => String(p.coord[axis])));
  for (const r of ledger) {
    if (r.def !== sourceIdOf(t.def)) continue;
    if (r.kind === 'value' && r.axis === axis) known.add(r.from);
    if (r.kind === 'drop' && r.axis === axis && r.value !== undefined) known.add(r.value);
  }
  // #3301: every component in the file has its parent read here, a set's members included (thousands in a full library),
  // so the thread is handed back once about `PACE_MS` of it has run.
  const all: unknown[] = [];
  let since = Date.now();
  for (const c of host.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly unknown[]) {
    if (breathe && Date.now() - since >= PACE_MS) { await breathe(); since = Date.now(); }
    const x = c as { parent?: { type?: unknown } | null };
    let parentType: unknown;
    try { parentType = x.parent?.type; } catch { parentType = undefined; }
    if (parentType !== 'COMPONENT_SET') all.push(c);
  }
  // A DEF WITH NO AXIS (#5436, owner decision Q5436.6 A) builds one component named by its id alone, read as the member
  // with the empty coordinate. Every other single def's components are `<id>/<value>`.
  const lone = !!t.plans[0] && planComponentName(t.plans[0]) === '';
  const under = (id: string): unknown[] => all.filter((c) => { const n = String((c as { name?: unknown }).name ?? ''); return lone ? n === id : n.startsWith(`${id}/`); });
  // A DEF RENAMED (#3148, as `locateSets` for a set, #2759): a file built before the rename holds the components under
  // an earlier id. When none carries the current one, each id the ledger renames into it is tried, nearest first, and
  // `from` names the one found; the apply renames every component in place.
  let comps = under(component);
  let from: string | undefined;
  if (!comps.length) for (const id of formerDefIds(component, ledger)) { const old = under(id); if (old.length) { comps = old; from = id; break; } }
  // BUILT BEFORE #6201: the one component is under `<id>/Component`, and the apply renames it in place as a renamed def's.
  if (lone && !comps.length) { const old = earlierLone(all as { id?: unknown; name?: unknown }[], component, STAMP_KEY); if (old) { comps = [old]; from = earlierLoneName(component); } }
  const prefix = `${from ?? component}/`;
  const members: HostMember[] = [];
  const others: string[] = [];
  let k = 0;
  let last = Date.now();
  for (const c of comps) {
    if (breathe && (++k % 24 === 0 || Date.now() - last >= PACE_MS)) { await breathe(); last = Date.now(); }
    const nodeName = String((c as { name?: unknown }).name ?? '');
    if (lone) { members.push(await readMember(c, '', nodeName, drawVars)); continue; }
    const value = nodeName.slice(prefix.length);
    if (!value || (value.includes('/') && !known.has(value)) || value.includes(', ') || value.includes('=')) { others.push(nodeName); continue; }
    members.push(await readMember(c, `${axis}=${value}`, nodeName, drawVars));
  }
  const page = comps.length ? pageOf(comps[0]) : '';
  // #2831: each component is published on its own; the def reads as its most published one, CHANGED over CURRENT.
  const statuses = await Promise.all(comps.map(publishOf));
  const publish = (['CHANGED', 'CURRENT', 'UNPUBLISHED'] as const).find((s) => statuses.includes(s));
  return {
    view: { name: component, id: '', key: '', page, members, others, definitions: null, single: true, ...(publish ? { publish } : {}) },
    set: { name: component, children: comps } as LiveSet,
    ...(from ? { from } : {}),
  };
};

/** A single component's name under the def's current id (#3148): `<from>/<value>` → `<to>/<value>`. Unchanged for any
 *  other name. */
export const renamedComponent = (name: string, rename: { from: string; to: string }): string =>
  name === rename.from ? rename.to : name.startsWith(`${rename.from}/`) ? `${rename.to}/${name.slice(rename.from.length + 1)}` : name;

/** A target's view, set or single, or why there is none to read. */
type Viewed = { kind: 'missing' } | { kind: 'refused'; reason: Reason } | { kind: 'found'; name: string; set: LiveSet; view: HostSetView; from?: string };
/**
 * #3313: A SET'S MEMBERS AS A READ MADE EARLIER LEFT THEM (`member-views.ts`), with what that read did not keep read again:
 * how each member draws against the file's variables (`drawn`), when the caller reads that, and the set's publish status.
 * Each member is the earlier read's, field for field, in the order `readMember` gives them.
 */
export const freshView = async (view: HostSetView, set: LiveSet, drawVars?: ReadonlyMap<string, DrawVar>): Promise<HostSetView> => {
  const byId = new Map<string, unknown>();
  if (drawVars) for (const c of set.children ?? []) byId.set(String((c as { id?: unknown }).id ?? ''), c);
  const members = view.members.map((m) => {
    if (!drawVars) return m;
    const { earlierRecord, drawn: _drawn, ...head } = m;
    const node = byId.get(m.id);
    return { ...head, drawn: node ? drawnFaults(node, drawVars, undefined, m.snap) : [], ...(earlierRecord ? { earlierRecord } : {}) };
  });
  const { publish: _publish, ...rest } = view;
  const publish = await publishOf(set);
  return { ...rest, members, ...(publish ? { publish } : {}) };
};

/** A kept read of a set by its node id, or `undefined` to read the set (`member-views.ts`, #3313). */
export type KeptView = (setId: string) => HostSetView | undefined;
/** The kept reads a check may lay its plans against (`member-views.ts`): `view` looks one up, and `under` is told how the
 *  file's variables print as the check starts (#3364), so a value edited with no document change drops every view.
 *  `begin` is called as a set with no kept read starts being read, and what it answers is given the read (#6790), so the next check
 *  can use it. */
export type KeptViews = { view: KeptView; under: (host: UpdateHost) => Promise<void>; begin?: () => (view: HostSetView) => Promise<void> };

/** #3302: a target found but, for a set, not read yet (`view` absent): the check finds every set first, then reads each
 *  in turn, so it can say how far it has got. A single-component def is read as it is found (`readSingleView`). */
type Spot = Exclude<Viewed, { kind: 'found' }> | { kind: 'found'; name: string; set: LiveSet; view?: HostSetView; from?: string };
const locateSpot = async (host: UpdateHost, t: UpdateTarget, breathe?: () => Promise<void>, drawVars?: ReadonlyMap<string, DrawVar>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Promise<Spot> => {
  if (t.single) {
    const { view, set, from } = await readSingleView(host, t, breathe, drawVars, ledger);
    return view.members.length + view.others.length ? { kind: 'found', name: view.name, set, view, ...(from ? { from } : {}) } : { kind: 'missing' };
  }
  const { found, name, from } = locateSets(host, t, ledger);
  if (found.length === 0) return { kind: 'missing' };
  if (found.length > 1) return { kind: 'refused', reason: WHY.sameName(found.length, from ?? name) };
  return { kind: 'found', name, set: found[0], ...(from ? { from } : {}) };
};
/** A spot read: a set's members, from a kept read when there is one (#3313), else from the file. */
const viewOf = async (s: Spot, breathe?: () => Promise<void>, drawVars?: ReadonlyMap<string, DrawVar>, kept?: KeptViews): Promise<Viewed> => {
  if (s.kind !== 'found' || s.view) return s as Viewed;
  const before = kept?.view(String((s.set as { id?: unknown }).id ?? ''));
  if (before && readIn.get(before) === modesOf(s.set)) return { ...s, view: await freshView(before, s.set, drawVars) };
  const keep = kept?.begin?.();
  const view = await readSetView(s.set, breathe, drawVars);
  await keep?.(view);
  return { ...s, view };
};
const locateView = async (host: UpdateHost, t: UpdateTarget, breathe?: () => Promise<void>, drawVars?: ReadonlyMap<string, DrawVar>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): Promise<Viewed> =>
  viewOf(await locateSpot(host, t, breathe, drawVars, ledger), breathe, drawVars);

/**
 * THE BACKGROUND HAND-EDIT PASS (#2909 Q2909.8 A): how many of a set's members someone edited by hand, read the way the
 * dry run reads a hand edit (the member's as-built record against the node now, an update's own part-way writes left
 * out), and nothing else: no plan is laid against the set and no field change is worked out, so it is the part of the
 * check the ledger cannot answer. A preview of the status, never what an update acts on: the full check scoped to the
 * flagged sets reads every member again before anything is written. `null` for a set the file does not hold.
 */
export const handEditsOf = async (host: UpdateHost, t: UpdateTarget, breathe?: () => Promise<void>, onView?: (view: HostSetView) => void, /** The file's names, read once for every set of a pass (#6969). */ names: () => Promise<UpdatePorts> = () => hostPorts(host)): Promise<{ members: number; edited: number; edits: string } | null> => {
  const v = await locateView(host, t, breathe);
  if (v.kind !== 'found') return null;
  // #3313: the read handed on, so the Update check can lay its plans against it instead of reading the set again.
  onView?.(v.view);
  let edited = 0;
  const prints: unknown[] = [];
  const layers = partRenames(t.def);
  const planOf = new Map(t.plans.map((p) => { const name = planComponentName(p); return [coordKey(name) ?? name, p] as const; }));
  const own = v.view.members.filter((x) => x.stamp && x.baseline);
  // #6969: one with an accepted edit that also draws wrong is written, so the check lists its edit, and this has to print the same.
  // #7101: and one Prism3 adopted holds its person's work, which is read against the plan.
  const adopted = (x: HostMember): boolean => planHalf(x.stamp) === ADOPTED;
  const ports = own.some((x) => x.baseline!.accepted?.length || adopted(x)) ? await names().catch(() => null) : null;
  const reads = own.map((y) => {
    const x = ports?.drawVars && y.baseline!.accepted?.length && y.live ? { ...y, drawn: drawnFaults(y.live(), ports.drawVars, undefined, y.snap) } : y;
    const now = baselineOf(x.snap), plan = planOf.get(coordKey(x.name) ?? x.name);
    const m = linkedSettled(t.def, x, now, plan, layers), e = editsOn(m, now, plan, layers)!;
    const d = ports && plan && adopted(m) ? withAdopted(t.def, m, now, e, plan, layers, withSetSlots(ports, v.view.definitions), linkNames(t.def, v.view), () => reactionMap(t.plans.map((p) => planComponentName(p)), t.plans[0]?.pressState)).edit : e;
    return { x, now, m, d, rec: plan ? recordedOf(t.def, m, now, d, plan, layers) : null };
  });
  // #6969: and the edits a record holds as built, on each variant an update would write, as the check lists them.
  const all = reads.flatMap((r) => (r.rec ? [r.rec] : []));
  if (all.some((r) => !r.settled)) {
    await breathe?.();
    // Without the names the rest of the count still stands; the check reads them again before anything is written.
    const at = ports ?? await names().catch(() => null), on = at && recordedEdits(all, withSetSlots(at, v.view.definitions));
    await breathe?.();
    if (on) for (const r of reads) if (r.rec && !r.rec.settled) r.d = { ...r.d, changed: [...new Set([...r.d.changed, ...on(r.rec)])] };
  }
  const read = new Map(reads.map((r) => [r.x.id, r] as const));
  for (const y of v.view.members) {
    // #7098: one with no record is in the print, as the check has it, and no count: nothing says it was edited.
    if (isBare(y)) { const b = baselineOf(y.snap); prints.push(...editsPrintOf(y, b, barePaths(b))); }
    const r = read.get(y.id);
    if (!r) continue;
    const { x, now, m, d } = r;
    prints.push(...editsPrintOf(x, now, pathsOf(d)));
    if (d.changed.length + d.added.length + d.removed.length > 0) { edited++; logCauses(t.def, m.name, m.baseline!, now, new Set([...d.changed, ...d.added, ...d.removed])); }
  }
  return { members: v.view.members.length, edited, edits: editsPrint(prints) };
};

type Bare = { name?: string; type?: string; children?: readonly Bare[]; boundVariables?: Record<string, unknown> } & Record<string, unknown>;
/** #7042: does this layer, or one in it, hold a number or a color of its own where its plan binds a variable? One look at each layer the plan has. */
const holdsPlain = (n: Bare, part: AnatomyPlan['root'], layers: ReadonlyMap<string, string>): boolean => {
  const bound = Object.keys(part.bound ?? {}), its = (bound.length && n.boundVariables) || {};
  if (bound.some((k) => !its[k] && !(k === 'strokeWeight' && its.strokeTopWeight))) return true;
  if (Object.keys(part.paints ?? {}).some((k) => { const p = n[k] as { boundVariables?: { color?: unknown } }[] | undefined; return Array.isArray(p) && !!p.length && !p[0]!.boundVariables?.color; })) return true;
  if (n.type === 'INSTANCE' || !part.children?.length) return false;
  return (n.children ?? []).some((c) => { const name = String(c.name ?? ''), at = part.children!.find((x) => x.name === (layers.get(name) ?? name)); return !!at && holdsPlain(c, at, layers); });
};
/**
 * THE EDITS A SET'S RECORDS HOLD AS BUILT WITH NOTHING SAYING A PERSON MADE THEM (#7042), each variant with its layers. One accepted before #6969 is told by a
 * value that isn't what the plan's variable comes to, so Theme writing that value would hide it for good. Asked before Theme's first write, against the brand the file
 * has. The set is read only where some layer holds a value with no variable, which none does in a set nobody touched.
 * One on a variant with a layer added or removed by hand counts too: no update writes that variant until the layer is put right, and one does then.
 */
export const unnotedEdits = async (host: UpdateHost, t: UpdateTarget, names: () => Promise<UpdatePorts>, breathe?: () => Promise<void>): Promise<{ member: string; variant: unknown; paths: string[] }[]> => {
  const layers = partRenames(t.def), planOf = new Map(t.plans.map((p) => { const name = planComponentName(p); return [coordKey(name) ?? name, p] as const; }));
  const ids = [t.def, ...formerDefIds(t.def)], coord = [...planOf.keys()][0] ?? '', axis = coord.slice(0, coord.indexOf('='));
  // A single def's components are `<id>/<value>`, or its id alone (`readSingleView`).
  const kids = t.single ? (host.root.findAllWithCriteria({ types: ['COMPONENT'] }) as readonly Bare[]).flatMap((c) => { const name = String(c.name ?? ''), id = ids.find((x) => name === x || name.startsWith(`${x}/`)); return id ? [[c, name === id ? '' : `${axis}=${name.slice(id.length + 1)}`] as const] : []; })
    : locateSets(host, t).found.flatMap((s) => (s.children ?? []) as readonly Bare[]).map((c) => [c, String(c.name ?? '')] as const);
  let since = Date.now(), plain = false;
  for (const [c, name] of kids) {
    const plan = planOf.get(coordKey(name) ?? name);
    if (plan && holdsPlain(c, plan.root, layers)) { plain = true; break; }
    if (breathe && Date.now() - since >= PACE_MS) { await breathe(); since = Date.now(); }
  }
  if (!plain) return [];
  const ports = await names(), v = await locateView(host, t, breathe, ports.drawVars);
  if (v.kind !== 'found') return [];
  const all = ownedView(v.view).members.flatMap((x) => {
    const plan = planOf.get(coordKey(x.name) ?? x.name);
    if (!x.stamp || !x.baseline || !plan) return [];
    const now = baselineOf(x.snap), m = linkedSettled(t.def, x, now, plan, layers), e = editsOn(m, now, plan, layers, ports)!, rec = recordedOf(t.def, m, now, { ...e, added: [], removed: [] }, plan, layers);
    return rec ? [e.added.length + e.removed.length ? { ...rec, settled: false } : rec].map((r) => ({ m, r })) : [];
  });
  await breathe?.();
  const on = recordedEdits(all.map((x) => x.r), withSetSlots(ports, v.view.definitions));
  return all.flatMap(({ m, r }) => { const paths = on(r).filter((p) => !r.baseline.accepted?.includes(p)); return paths.length ? [{ member: m.name, variant: m.live?.(), paths }] : []; });
};

export type UpdatePreview = {
  sets: SetPreview[]; missing: string[]; refused: { def: string; reason: Reason }[];
  /** #6414 — the leads whose panel needs room on a page that holds sets this run wasn't asked about: the apply reads those
   *  sets' places on the same pages. Absent when none. */
  roomFor?: string[];
  /** #6414 — the sets this run wasn't asked about that move along on their page, so a lead's usage panel has room
   *  (`pageRiders`). Absent when none. */
  rides?: { set: string; from: { x: number; y: number }; to: { x: number; y: number } }[];
  /** #2568, owner decision Q260 A — the component pages not in alphabetical order, by full page name, which the apply
   *  moves into place (`pagesOutOfOrder`). Absent when none. */
  pages?: string[];
  /** #6692 — the pages Prism3 made that still have its earlier white canvas, by full page name, which the apply sets to
   *  #F7F7F7 (`pagesOnWhite`). Read for the file, like `pages`. Absent when none. */
  canvas?: string[];
  /** #2989, owner decision Q656 A — the sets on a page an earlier taxonomy placed them on, which the apply moves to the
   *  page it names now (`pageMovesDue`). Read for the file, like `pages`. Absent when none. */
  pageMoves?: PageMove[];
  /** #6824: the moves due that no set's own hash covers, made or not, for the file's half of the hash. Absent when none. */
  movesBeside?: PageMove[];
  /** #3171, owner decision Q3171.7 A — the style-guide tables on a page an earlier build drew them on, which the apply
   *  moves to the page they are drawn on now (`tableMovesDue`). Listed on the set moves' line. Absent when none. */
  tableMoves?: TableMove[];
  /** #3172, owner decisions Q3172.1–3 A — the block headers the apply places or moves (`blockHeadersDue`). Read for the
   *  file, like `pageMoves`. Absent when none. */
  blockHeaders?: BlockHeaderDue[];
  /** #2858 — what the Update owes the Cover page's "About this library" frame (`about-frame.ts`). Absent for a host
   *  with no page list. */
  about?: AboutDue;
  /** #2859 — what the Update owes the library cover (`cover-frame.ts`), read for the brand the file holds. Absent for a
   *  host with no page list. */
  cover?: CoverDue;
  /** #2860 — the colour variables not in the canonical order (`colorVariablesOutOfOrder`), by full variable name, in the
   *  file's order. A report: the Plugin API has no way to move a variable, so nothing applies it and it is not in the
   *  hash. Absent when none. */
  variables?: string[];
  /** #3076, owner decision 2026-11-20 A — the groups of icons in the icon set this update plans that draw one shape, where
   *  the brand's art is one of them (`iconArtDuplicates`). A REPORT, never a blocker: a brand may mean a duplicate, so
   *  nothing refuses the set for it, nothing applies it and it is not in the hash. Absent when none. */
  iconDuplicates?: string[][];
  /** #4100 — the icons an opted-in delete would act on after the update, and the ones it would leave (`offerIcons`). Not
   *  in the hash: the apply reads each one again and decides then. Absent when the file holds none to retire. */
  retire?: IconOffer;
};

/** How many sets a dry run moves on their pages (#2542). */
export const setsMoving = (r: UpdatePreview): number => r.sets.filter((p) => !p.blockers.length && p.setMove).length + (r.rides?.length ?? 0);

/** Whether a node is a set Prism3 built (#2464, #2494): at least one of its members is, by the shared member test
 *  (`builtByPrism3`, #2510). So a set whose only stamps are malformed, or copied with their records by a Duplicate,
 *  is a designer's set, and an obstacle, as `ownedView` reads its members. */
const setBuiltByPrism3 = (n: { children?: readonly unknown[] }): boolean => {
  const members = (n.children ?? []) as { id?: unknown; getSharedPluginData?(ns: string, k: string): string }[];
  const reads: OwnershipRead[] = members.map((m) => ({ id: m.id === undefined ? undefined : String(m.id), stamp: m.getSharedPluginData?.(NS, STAMP_KEY) ?? '', recordId: readBaseline(m)?.id }));
  const owned = builtByPrism3(reads);
  return reads.some(owned);
};

/** A set the update reads, on its page. `lead` is false for a set that carries no usage panel (#2927); absent, it may. */
export type PageSet = { name: string; set: LiveSet; blocked: boolean; lead?: boolean };
/**
 * THE SET MOVES ON EACH PAGE (#2542, owner decision Q245.2 A), by set name. A page takes part only when EVERY set
 * Prism3 built on it is one this update reads and none is blocked: an update scoped to one def never moves a set it
 * wasn't asked about. Read from the page's top-level nodes as they sit (`respaceSets`), so the dry run lists the moves
 * the file shows now, and the apply, called again after its sets land, moves them by their new sizes.
 */
export const pageSetMoves = (found: readonly PageSet[], snug: ReadonlySet<string> = new Set()): Map<string, { from: { x: number; y: number }; to: { x: number; y: number } }> => {
  const out = new Map<string, { from: { x: number; y: number }; to: { x: number; y: number } }>();
  for (const { here, kids, boxes } of pageViews(found)) {
    const ids = new Set(here.filter((f) => snug.has(f.name)).map((f) => String(kids.indexOf(f.set as never))));
    for (const m of respaceSets(boxes, ids)) {
      const f = here.find((x) => x.set === (kids[Number(m.id)] as LiveSet));
      if (f) out.set(f.name, { from: m.from, to: m.to });
    }
  }
  return out;
};

/** #5629 — a combined def's old sets, as sets the page's re-spacing may move: the update knows them, so the page they share
 *  with it is still spaced. No target writes them. */
export const pageOldSets = (host: Parameters<typeof oldSetsOf>[0], targets: readonly UpdateTarget[], found: readonly LiveSet[], ledger?: readonly ComponentRename[]): PageSet[] =>
  targets.flatMap((t) => oldSetsOf(host, t.def, null, ledger)).filter((x) => !found.includes(x.set)).map((x) => ({ name: x.as, set: x.set, blocked: false, lead: false }));

/** The sets, by name, that sit at exactly `SET_GAP` from their left neighbor on their pages (`snugSets`, #2734), on the
 *  pages `pageSetMoves` would re-space. Read by the apply just before it redraws the furniture. */
export const pageSnugSets = (found: readonly PageSet[]): Set<string> => {
  const out = new Set<string>();
  for (const { here, kids, boxes } of pageViews(found)) {
    const ids = snugSets(boxes);
    for (const f of here) if (ids.has(String(kids.indexOf(f.set as never)))) out.add(f.name);
  }
  return out;
};

/** Each page that takes part in the re-spacing, with its top-level nodes read as `respaceSets` reads them. A page takes
 *  part only when every set Prism3 built on it is one this update reads and none is blocked. A page's sheets
 *  are left out (#4488, Q4488.3 A): they sit under the sets and make way for them (`settleSheets`), so none of them spaces a set. */
const pageViews = (found: readonly PageSet[]) => {
  const pages = new Map<unknown, typeof found[number][]>();
  for (const f of found) {
    const page = f.set.parent as { children?: readonly unknown[] } | null | undefined;
    if (!page || !Array.isArray(page.children)) continue;
    pages.set(page, [...(pages.get(page) ?? []), f]);
  }
  const views: { here: typeof found[number][]; kids: { id?: unknown; type?: unknown; name?: unknown; x?: unknown; y?: unknown; width?: unknown; height?: unknown; children?: readonly unknown[] }[]; boxes: RespaceBox[] }[] = [];
  // #6758: a page with something on it that can't be read is left as it stands, and the others are still spaced.
  for (const [page, here] of pages) try {
    const kids = ((page as { children: readonly unknown[] }).children as { id?: unknown; type?: unknown; name?: unknown; x?: unknown; y?: unknown; width?: unknown; height?: unknown; children?: readonly unknown[] }[]).filter((k) => !isSheetNode(k));
    const read = new Set(here.map((f) => f.set));
    const ours = kids.filter((k) => k.type === 'COMPONENT_SET' && setBuiltByPrism3(k));
    if (here.some((f) => f.blocked) || !ours.every((k) => read.has(k as LiveSet))) continue;
    // Keyed by the node's place on the page, never by its id: what maps a move back to its set is the node itself.
    // Furniture names its set by node id (#2723): mapped to that set's place on the page, its `id` here.
    const at = new Map(kids.map((k, i) => [String(k.id ?? ''), String(i)] as const));
    const boxes: RespaceBox[] = kids.map((k, i) => ({
      id: String(i), type: String(k.type ?? ''), x: Number(k.x ?? 0), y: Number(k.y ?? 0), width: Number(k.width ?? 0), height: Number(k.height ?? 0),
      header: (k.type === 'INSTANCE' || k.type === 'FRAME') && String(k.name ?? '').toLowerCase() === '_section-header',
      prism3: k.type === 'COMPONENT_SET' && setBuiltByPrism3(k),
      furniture: !!readTag(k as never),
      of: at.get(readTag(k as never)?.set ?? ''),
    }));
    views.push({ here, kids, boxes });
  } catch { /* its sets stay where they are */ }
  return views;
};

/** Why a set waits when its check threw (#6758). DRAFT. */
const unreadWhy = (e: unknown): Reason => WHY.unread(e);

/** The component name a target's set goes by: its def's first plan's, else the def id. */
const targetName = (t: UpdateTarget): string => t.plans[0]?.component ?? t.def;

/**
 * NESTED SETS FIRST (Q8): a def whose plans nest or swap another target's set comes after that target. A single-component
 * def (#2296) is matched by its `<id>/` prefix (#3343): `wallet-button` nests `provider-logo/button/apple-pay-black`, a
 * component of the target `provider-logo`, so the provider is updated first and the components it adds are there when
 * the set nesting them is written. The dry run reads the targets in this order too, so it can count them as present.
 */
export const nestedFirst = (targets: readonly UpdateTarget[]): UpdateTarget[] => {
  const provides = (x: UpdateTarget, n: string): boolean => targetName(x) === n || (!!x.single && isStandaloneComponentOf(n, targetName(x)));
  const out: UpdateTarget[] = [];
  const seen = new Set<string>();
  const visit = (t: UpdateTarget, depth: number): void => {
    if (seen.has(t.def) || depth > targets.length) return;
    seen.add(t.def);
    for (const n of planTargets(t.plans)) {
      const dep = targets.find((x) => x !== t && provides(x, n));
      if (dep) visit(dep, depth + 1);
    }
    out.push(t);
  };
  for (const t of targets) visit(t, 0);
  return out;
};

/** The component names a target's update leaves in the file (#3343): a single-component def's every planned component,
 *  `<id>/<value>`, those it adds included; a set's own name. */
const providedNames = (t: UpdateTarget, name: string): string[] =>
  t.single ? t.plans.map((p) => standaloneComponentName(name, emitCoordValue(planComponentName(p)))) : [name];

/** `update-components` in its dry-run mode: every target's set read and laid against its plans. Writes
 *  nothing. A def with no set in the file is `missing`; a def with two sets of its name is `refused`,
 *  because which one an update should touch is not this command's call. */
/** #6824: THE COMPONENT A PAGE MOVE IS PART OF. A move names the set as the file has it, which can be an earlier name, or an old set that
 *  one component took in, so whether it goes is for that component to say. */
export const moveOwner = (set: string, ledger?: readonly ComponentRename[]): string => currentDefId(FORMER_PAGES.find((f) => f.defs.includes(set))?.home ?? set, ledger);

/** #3302: how far the check has got. `done` targets of `total` are checked; `next` is the one being checked now (null when
 *  none is); `set` is the target just checked and its preview (null when it has no set: missing or refused). Posted once
 *  every target is found (`done` 0), then once per target. A preview here is the set's own: what is worked out over
 *  every set at the end (the sets' moves, a blocked panel's clearing) is in the check's answer, not here. */
export type CheckProgress = { done: number; total: number; next: string | null; set?: { def: string; preview: SetPreview | null } };

/** Thrown by a hand-back to end a read a newer request or a write has overtaken. Never a set's own fault, so no set is refused for it. */
export const OVER = {};

export const previewUpdate = async (file: UpdateHost, targets: readonly UpdateTarget[], breathe?: () => Promise<void>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, keptViews?: KeptViews, progress?: (p: CheckProgress) => void, retire?: ReadonlySet<string>,
  /** #5890: told each set as it was read, for a run to say what changed on it since. */
  onView?: (preview: SetPreview, view: HostSetView) => void,
  /** #6824: the defs whose set is not as the person's check read it, so each waits, and nothing counts on what it would add. */
  changed?: ReadonlyMap<string, Reason>,
  /** #7012: what this run's checks found of each value without its variable, read and added to. */
  judged?: Judged,
  /** #5484: list each set's edits too (`SetPreview.editList`). Only the panel's own check reads them. */
  lists?: boolean): Promise<UpdatePreview> => {
  // #3364: before any kept read is looked up, the file's variables as they are now, so an edited value drops them.
  if (keptViews) await keptViews.under(file);
  // #3177: every set below is found in one read of the file, never by a search of the whole file per set.
  const host = await runHost(file, breathe);
  const ports: UpdatePorts = { ...await hostPorts(host), ...(judged ? { judged } : {}) };
  const out: UpdatePreview = { sets: [], missing: [], refused: [] };
  const found: { preview: SetPreview; set: LiveSet; lead: boolean; off?: true }[] = [];
  // The file's modes for the panels' Theming, read once, and only when a target has a panel to check.
  let modesRead: ReturnType<typeof usageModes> | undefined;
  const modes = () => (modesRead ??= usageModes(host as unknown as Pick<PanelApi, 'variables'>));
  // Every set found first, so a set this update renames (#2759) counts as present for the sets that nest it. #3302: a
  // set's members are read below, a set at a time, so the check can say how far it has got.
  const viewed: { t: UpdateTarget; v: Spot }[] = [];
  for (const t of targets) viewed.push({ t, v: await locateSpot(host, t, breathe, ports.drawVars, ledger).catch((e): Spot => { if (e === OVER) throw e; return { kind: 'refused', reason: unreadWhy(e) }; }) });
  // What a target the file holds under an earlier id is called once this run has renamed it (#2759); a single-component def's, each of its
  // components (#3148). #6824: there for the sets that nest it only once its own check has no blocker, as what a run adds is.
  const renamedTo = (t: UpdateTarget, v: Spot): string[] => (v.kind !== 'found' || !v.from ? []
    : t.single ? ((v.set as { children?: readonly unknown[] }).children ?? []).map((c) => renamedComponent(String((c as { name?: unknown }).name ?? ''), { from: v.from!, to: v.name }))
    : [v.name]);
  // #3313: every component's and set's name in the file, read once for the check, not once per set (`fileBlockers`).
  // #4100: the icons are picked out of the same read, so no component's name is asked for twice.
  const icons: unknown[] = [];
  const have = new Set([...host.root.findAllWithCriteria({ types: ['COMPONENT', 'COMPONENT_SET'] }).map((n) => {
    const name = String((n as { name?: unknown }).name ?? '');
    if (retire?.size && isIconName(name)) icons.push(n);
    return name;
  })]);
  // #5629: a combined def this run leaves out, whose id is still on an old set: the component itself is not in the file yet,
  // so a set nesting it is refused by name rather than written with nothing in its place.
  // #6824: and one it holds under an earlier id, which its own update renames, whether or not this run has that.
  const waits: string[] = viewed.flatMap(({ t, v }) => renamedTo(t, v));
  if (ledger.some((r) => r.kind === 'combine')) for (const s of host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as LiveSet[]) {
    const id = String((s as { name?: unknown }).name ?? ''), c = combineOf(id, ledger);
    if (c && !waits.includes(id) && !targets.some((t) => t.def === id) && !hasAxis(s, c.axis)) { have.delete(id); waits.push(id); }
  }
  // Its old name → its new one, so a set nesting it reads an instance of it as the planned set's, not the wrong one.
  const renames = new Map(viewed.flatMap(({ v }) => (v.kind === 'found' && v.from ? [[v.from, v.name] as const] : [])));
  // #6824: and each set the file holds under an earlier id that this run leaves out, so a set reads the same whichever others are in the run.
  for (const s of host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] })) {
    const was = String((s as { name?: unknown }).name ?? ''), now = currentDefId(was, ledger);
    if (now === was || renames.has(was) || locateSets(host, { def: now, plans: [] }, ledger).from !== was) continue;
    renames.set(was, now);
    if (!waits.includes(now)) waits.push(now);
  }
  // A single-component def's nodes are `<id>/<value>` (#3148): an instance of `<old id>/<value>` is the renamed one's.
  const singleRenames = viewed.flatMap(({ t, v }) => (t.single && v.kind === 'found' && v.from ? [{ from: v.from, to: v.name }] : []));
  const renamedSingle = (name: string): string | null => {
    for (const r of singleRenames) { const to = renamedComponent(name, r); if (to !== name) return to; }
    return null;
  };
  const runPorts: UpdatePorts = renames.size ? { ...ports, renamedSet: (name) => renames.get(name) ?? renamedSingle(name) } : ports;
  // WHAT THIS RUN ADDS COUNTS AS PRESENT (#3343): the targets are read nested first, so a set that nests a component
  // another target adds (a provider logo's new mark) reads it as there once that target's own read has no blocker; the
  // apply updates them in the same order. Credited only from a target the apply will write, never from a blocked one.
  const addedThisRun = new Set<string>();
  // WHAT THIS RUN ADDS ONCE ITS THEME HAS RUN: the names a target blocked only by Theme's variables and styles leaves in
  // the file (#3421 runs such a target after Theme). A set whose only other lack is one of these reads blocked only by
  // Theme too, so the run updates it after its provider, never "this file doesn't have" a set the file holds.
  const addedAfterTheme = new Set<string>();
  const rank = new Map(targets.map((t, i) => [t, i] as const));
  const ranked = new Map<SetPreview, number>();
  const byTarget = new Map(viewed.map((x) => [x.t, x] as const));
  const order = nestedFirst(targets).map((x) => byTarget.get(x)!);
  // #5556: the sets with a size off, parents first (the reverse of this order), and the members this run writes from the plan.
  const sizing: { p: SetPreview; off: SizeOff[]; marked: ReadonlySet<string>; nodes: ReadonlyMap<string, unknown> }[] = [];
  const rewrites = new Set<string>(), anySize = targets.some((t) => t.sizes);
  const total = order.length;
  progress?.({ done: 0, total, next: order[0]?.t.def ?? null });
  if (progress && breathe) await breathe();
  const checkOne = async (t: UpdateTarget, spot: Spot, told: (preview: SetPreview | null) => void): Promise<void> => {
    if (spot.kind === 'missing') { out.missing.push(t.def); told(null); return; }
    if (spot.kind === 'refused') { out.refused.push({ def: t.def, reason: spot.reason }); told(null); return; }
    // #5510: a right-to-left name can be a person's own set, which gains no variant and no script mode.
    if (t.scriptMode && !t.single && !setBuiltByPrism3(spot.set)) { out.refused.push({ def: t.def, reason: notPrism3s(spot.from ?? spot.name) }); told(null); return; }
    const v = await viewOf(spot, breathe, ports.drawVars, keptViews) as Extract<Viewed, { kind: 'found' }>;
    // #2956: the mark read off the live set every check, never from a kept view (#3313): turning updates off or back on
    // writes plugin data only, which a kept view need not see.
    const off = t.single ? null : readUpdatesOff(v.set);
    const { updatesOff: _was, ...seen } = v.view;
    // #4929: the members already kept and marked deprecated, read off the live set every check, as the mark above is.
    const retained = retainedOf(v.set), marked = markedIn(v.set, !!t.single);
    let edited = null as [EditedVariant[], ReadonlyMap<string, string>] | null;
    const preview = dryRunSet(t.def, t.plans, { ...(off ? { ...seen, updatesOff: off } : seen), ...(retained.size ? { retained } : {}), ...(t.sizes ? { sizesOff: t.sizes.off } : {}), ...(marked.size ? { marked } : {}) }, runPorts, ledger, lists ? (...found) => { edited = found; } : undefined);
    if (edited) preview.editList = await editList(...edited, runPorts, breathe);
    if (preview.sizesOff && t.sizes?.keptFor) preview.sizesFor = t.sizes.keptFor;
    // The set is named for the current id from here on: the apply finds its preview by that name, and renames the node.
    if (v.from) { preview.setRename = { from: v.from, to: v.name }; preview.set = v.name; }
    const spotOf = v.set as unknown as { parent?: { id?: unknown } | null; x?: unknown; y?: unknown };
    if (!t.single) preview.place = [spotOf.parent?.id, spotOf.x, spotOf.y].join();
    onView?.(preview, v.view);
    // UPDATES OFF (#2956): the apply leaves the set as it is, so nothing else here is work for it: no blocker to name, no
    // furniture, no slot carry, and it holds its place on the page (read as blocked for the page's re-spacing).
    if (preview.updatesOff) {
      out.sets.push(preview);
      ranked.set(preview, rank.get(t)!);
      found.push({ preview, set: v.set, lead: false, off: true });
      told(preview);
      if (progress && breathe) await breathe();
      return;
    }
    // WHAT THE FILE LACKS (#2601), the apply's checks made here, so the confirm lists every set the apply refuses.
    // A NESTED COMPONENT THE FILE DOES NOT HAVE (#2380) is one: since every icon-set glyph is an instance of
    // `icon/<glyph>`, an update can need a component the file was built without — an older field-message
    // drew its glyphs inline. The executor would report a miss for each and leave the old glyph where it
    // was, so the set is refused here instead, naming what to build first. The build path pre-builds these
    // (`prebuildDependencies`); an update does not build other components.
    // #3313's names, read once, plus what an unblocked target earlier in this run adds (#3343): no host read per set.
    if (changed?.has(t.def)) preview.blockers.unshift(changed.get(t.def)!);
    const had = preview.blockers.length;
    const lacks = await fileBlockers(host, t, v.set, addedThisRun.size ? new Set([...have, ...addedThisRun]) : have, waits);
    preview.blockers.push(...lacks.lines);
    // #2456, #6701: List item, Banner and Toast wait while their update would lose a hand edit on a copy of one, wherever it is.
    if (waitsOnEdits(t)) preview.blockers.push(...await editsHeld(host as unknown as Pick<PanelApi, 'root'>, t.def, v.set, breathe));
    // #3421: every blocker is a variable or a style the brand's Theme writes, so a run whose Theme step goes first can
    // update the set after it (Update file checks it again then). Never in the hash: the blockers already are.
    if (!had && lacks.lines.length && lacks.theme === lacks.lines.length) preview.themeBlocked = true;
    // A NESTED OR SWAPPED COMPONENT A THEME-BLOCKED TARGET ADDS: the set lacks only what Theme writes, once that target
    // has run after Theme. Its blockers stay the file's as it is now (the hash, and the reasons with Theme unticked).
    else if (!had && lacks.lines.length > lacks.theme && addedAfterTheme.size) {
      const after = await fileBlockers(host, t, v.set, new Set([...have, ...addedThisRun, ...addedAfterTheme]));
      if (after.theme === after.lines.length) preview.themeBlocked = true;
    }
    const adds = [...providedNames(t, v.name), ...renamedTo(t, v)];
    if (!preview.blockers.length) for (const n of adds) addedThisRun.add(n);
    else if (preview.themeBlocked) for (const n of adds) addedAfterTheme.add(n);
    // THE CANVAS FURNITURE (#2803): what the page lacks of the set's labels and backdrops is a change, so "update again"
    // after Set up file adds a template draws it, and "No changes found" means the furniture is current too.
    // #4928: a lead set with no furniture (Popover, Menu: a set of one member, #4008, #4007) still has its usage panel, so
    // the panel is read for every lead, and the labels only for a set that has them.
    if (!t.single && !preview.blockers.length && (hasFurniture(t.def) || t.doc)) {
      // #7009: which pieces are the draw's own, read here because the apply moves the grid they were drawn around.
      const file = host as unknown as Pick<FurnitureApi, 'root'>, node = v.set as unknown as XNode;
      const ours = hasFurniture(t.def) ? drawnPieces(file, node, furnitureLayout(t.plans), t.def, preview.moves) : [];
      // #6971: and an earlier name's, which the redraw hides.
      const former = hasFurniture(t.def) ? formerPieces(file, node, furnitureLayout(t.plans), t.def, preview.moves) : [];
      Object.defineProperty(preview, 'drawnIds', { enumerable: false, value: new Set([...ours, ...former].map((n) => String(n.id))) });
      const due: FurnitureDue = hasFurniture(t.def) ? furnitureDue(file, node, furnitureLayout(t.plans), t.def, ours, former) : { labels: 0, backdrops: 0, clear: 0 };
      // THE USAGE SHEETS (#846, #4488): due when missing, drawn from another plan, or out of their set's place.
      if (t.doc) {
        const plan = planUsage(t.doc.def, { modes: (await modes()).modes, names: t.doc.names, rtl: t.doc.rtl });
        const panels = docPanelDue(host as unknown as Pick<PanelApi, 'root'>, v.set as unknown as PNode, plan);
        if (panels) due.panels = panels;
      }
      if (furnitureDueCount(due)) preview.furniture = due;
    }
    // THE DESCRIPTION (#2865, owner decision A): the summary on each node whose description is still Prism3's.
    // #6824: in the hash whether or not the set is blocked, since what blocks it depends on which sets are in the run.
    {
      const d = descriptionDue(t, v.set, preview);
      if (d.due) preview.previewHash = fnv(JSON.stringify([preview.previewHash, d.due]));
      if (d.due && !preview.blockers.length) preview.description = d.due;
      if (d.kept && !preview.blockers.length) preview.descriptionKept = d.kept;
    }
    // REPEATING ROWS INTO A SLOT (#2649): a set still holding them the old way lists every placed instance it carries.
    if (!t.single) {
      const mig = await slotMigrationFor(t, v.set as MigNode, ledger, breathe);
      if (mig) { preview.slotMigration = mig.migration; preview.previewHash = fnv(JSON.stringify([preview.previewHash, mig.migration])); }
      // #3225: a slot whose plain text moves out to a TEXT property lists every placed instance it carries.
      const tmig = await slotTextMigrationFor(t, v.set as TextMigNode, ledger, breathe);
      if (tmig) { preview.slotTextMigration = tmig.migration; preview.previewHash = fnv(JSON.stringify([preview.previewHash, tmig.migration])); }
      // #5094: a nested instance's text that moves onto the set's own TEXT property lists every placed instance it carries.
      const nmig = await nestTextCarryFor(t, v.set as NestNode, ledger, breathe);
      if (nmig) { preview.nestTextCarry = nmig.carry; preview.previewHash = fnv(JSON.stringify([preview.previewHash, nmig.carry])); }
      // #5629: the old sets a combined set takes over from. One whose updates are off is left alone, so the set waits for it.
      if (combineOf(t.def, ledger)) {
        const { due, off: held } = await combineDue(host, t, v.set, ledger, breathe), blocked = preview.blockers.length > 0;
        if (!blocked) for (const name of held) preview.blockers.push(WHY.partOff(name));
        // #7086: a set only Theme blocks takes them over once Theme has run, so they are listed before it.
        if (due.length) { if (!blocked || (preview.themeBlocked && !held.length)) preview.combine = due; preview.previewHash = fnv(JSON.stringify([preview.previewHash, due])); }
      }
      const unreadable = carryUnreadable(v.set);
      if (unreadable.length) preview.carryUnreadable = unreadable;
    }
    if (preview.sizesOff) Object.defineProperty(preview, 'sizesSeen', { enumerable: false, value: new Set(v.view.members.map((m) => m.id)) });
    if (preview.sizesOff && !preview.blockers.length) sizing.unshift({ p: preview, off: preview.sizesOff, marked, nodes: new Map((v.set.children ?? []).map((c) => [String((c as { id?: unknown }).id), c] as const)) });
    if (anySize && !preview.blockers.length) {
      const written = new Set(preview.states.filter((x) => x.state === 'update').map((x) => x.member));
      for (const m of v.view.members) if (written.has(m.name)) rewrites.add(m.id);
    }
    out.sets.push(preview);
    ranked.set(preview, rank.get(t)!);
    if (!t.single) found.push({ preview, set: v.set, lead: !!t.doc });
    told(preview);
    // The panel hears each set as it is checked, before the next is read.
    if (progress && breathe) await breathe();
  };
  // #6758: ONE SET THAT CAN'T BE READ WAITS, named with its reason, and the rest are checked. What its half-done check left
  // behind is taken back, so nothing counts on it.
  for (const [i, { t, v }] of order.entries()) {
    const told = (preview: SetPreview | null): void => progress?.({ done: i + 1, total, next: order[i + 1]?.t.def ?? null, set: { def: t.def, preview } });
    const was = [out.sets, found].map((l) => l.length), sized = sizing.length;
    try { await checkOne(t, v, told); } catch (e) {
      if (e === OVER) throw e;
      [out.sets, found].forEach((l, k) => { l.length = was[k]; });
      if (sizing.length > sized) sizing.shift();
      if (v.kind === 'found') for (const n of [...providedNames(t, v.name), ...renamedTo(t, v)]) { addedThisRun.delete(n); addedAfterTheme.delete(n); }
      out.refused.push({ def: t.def, reason: unreadWhy(e) });
      told(null);
    }
  }
  // Read in the run's order, reported in the targets' own: the check lists the sets as it was asked for them.
  const defRank = new Map(targets.map((t, i) => [t.def, i] as const));
  out.sets.sort((a, b) => ranked.get(a)! - ranked.get(b)!);
  out.missing.sort((a, b) => defRank.get(a)! - defRank.get(b)!);
  out.refused.sort((a, b) => defRank.get(a.def)! - defRank.get(b.def)!);
  found.sort((a, b) => ranked.get(a.preview)! - ranked.get(b.preview)!);
  // #5556: what still uses each turned-off size, once every set has been read. One kept and already marked is done.
  await readSizes(sizing, host.root as Root, rewrites, breathe);
  for (const { p, off, marked } of sizing) {
    const done = off.filter((x) => x.kept && marked.has(x.id));
    if (off.length > done.length) p.counts.sizesOff = off.length - done.length; else delete p.counts.sizesOff;
    if (done.length) p.counts.retained = (p.counts.retained ?? 0) + done.length;
  }
  // #5896: a set that merges variants away waits for each set left as it is that uses one, whichever sets the run names.
  const goers: Goer[] = found.map(({ preview: p, set }) => ({ p, set }));
  // #6851: read before those, since a set that waits for a placed instance is one that is left as it is.
  for (const { p, set } of goers) if (p.merges?.length && !p.updatesOff && !p.blockers.length) {
    const at = (name: string): OldMember | undefined => (set.children ?? []).find((c) => (c as { name?: unknown }).name === name) as OldMember | undefined;
    const l = await cantMove(p.merges.flatMap((m) => { const from = at(m.member), to = at(m.into); return from && to ? [{ from, to }] : []; }), false, breathe);
    if (l.length) p.stay = l.map(saidInstance);
  }
  // #6917: and one drawn on a set that waits waits too, nested first. Both ways: what that one nests in turn may then wait for it.
  const refusedSets = new Set(out.refused.map((x) => x.def));
  const waitsNow = async (row: Goer): Promise<boolean> => goesOn(row.p) && !!(row.p.stay || row.p.needs || waitsFor(row.p.merges) || uncheckedIn(row.p).length || (row.p.merges?.length && (await holders(goers, refusedSets, ledger)(row)).by.length));
  for (let again = goers.some((g) => g.p.merges?.length || uncheckedIn(g.p).length); again;) {
    again = false;
    for (const t of nestedFirst(targets)) {
      const row = t.single ? undefined : goers.find((g) => g.p.set === targetName(t));
      if (!row || !goesOn(row.p) || upToDate(row.p)) continue;
      const names: string[] = [];
      for (const q of goers) if (q !== row && nestLacks(t.plans, q.set, q.p.set) && await waitsNow(q)) names.push(q.p.set);
      if (names.length > (row.p.needs?.length ?? 0)) { row.p.needs = names; again = true; }
    }
  }
  const heldOf = holders(goers, refusedSets, ledger);
  for (const row of goers) if (row.p.merges?.length && !row.p.updatesOff) {
    const { p } = row, { by, frees, loose } = await heldOf(row);
    if (by.length) p.heldBy = by;
    if (frees.length) p.frees = frees;
    if (loose.length) p.loose = loose;
    // What it changes is in the hash. WHY IT WAITS IS NOT: that also depends on which sets were asked about, so a set held back would read
    // as one changed in the file, and end the run (#6824). The apply works it out again, before its first write and at the merge.
    if (frees.length + loose.length) p.previewHash = fnv(JSON.stringify([p.previewHash, frees, loose]));
  }
  // #2831: what each published set's update breaks for library consumers, once everything above has named its changes.
  for (const p of out.sets) { const b = p.updatesOff ? [] : breakingOf(p); if (b.length) p.breaking = b; }
  // #2542: the sets that move on their pages, read once every set has been.
  const asked: PageSet[] = [...found.map((f) => ({ name: f.preview.set, set: f.set, blocked: f.preview.blockers.length > 0 || !!f.off, lead: f.lead })), ...pageOldSets(host, targets, found.map((f) => f.set), ledger)];
  const moves = pageSetMoves(asked);
  for (const f of found) { const m = moves.get(f.preview.set); if (m) f.preview.setMove = m; }
  // THE PAGE ORDER (#2568): read once for the file, whichever sets the targets name, since the pages are the file's.
  const pages = host.root.children ? pagesOutOfOrder(host.root.children) : [];
  if (pages.length) out.pages = pages;
  // THE PAGE CANVAS (#6692): read once for the file, like the page order.
  const canvas = host.root.children ? pagesOnWhite(host.root.children) : [];
  if (canvas.length) out.canvas = canvas;
  // THE SETS ON A FORMER PAGE (#2989): read once for the file, like the page order.
  // #6824: one that can't be updated stays where it is.
  const movesDue = host.root.children ? pageMovesDue(host.root.children) : [];
  const ownerOf = (m: PageMove): { p?: SetPreview; refused: boolean } => { const def = moveOwner(m.set, ledger), t = targets.find((x) => x.def === def); return { p: t && out.sets.find((s) => s.set === (t.plans[0]?.component ?? t.def)), refused: out.refused.some((x) => x.def === def) }; };
  const pageMoves = movesDue.filter((m) => { const { p, refused } = ownerOf(m); return !p?.blockers.length && !refused; });
  if (pageMoves.length) out.pageMoves = pageMoves;
  // The page of the very set an update writes is in that set's hash. Any other's isn't, an old set it combines included.
  const movesBeside = movesDue.filter((m) => { const { p, refused } = ownerOf(m); return p ? (p.setRename?.from ?? p.set) !== m.set : !refused; });
  if (movesBeside.length) out.movesBeside = movesBeside;
  const tableMoves = host.root.children ? tableMovesDue(host.root.children) : [];
  if (tableMoves.length) out.tableMoves = tableMoves;
  // THE BLOCK HEADERS (#3172): read once for the file, like the moves they can follow.
  const blockHeaders = host.root.children
    ? blockHeadersDue(host.root.children, () => host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }).some((n) => isTemplateSet((n as { name?: unknown }).name, SECTION_HEADER_SET)))
    : [];
  if (blockHeaders.length) out.blockHeaders = blockHeaders;
  // THE ABOUT FRAME (#2858): read once for the file, like the page order.
  const about = await aboutDue(host.root);
  if (about) out.about = about;
  // THE LIBRARY COVER (#2859): read once for the file, before the About frame is drawn beside it.
  // #2977: not while Documentation has the cover off for this file: then Update neither draws nor redraws it.
  const cover = readDocSettings(host.root as Parameters<typeof readDocSettings>[0], false, holdsCover(host.root)).cover ? await coverDue(host.root, { api: host }) : undefined;
  if (cover) out.cover = cover;
  // THE VARIABLE ORDER (#2860): read once for the file. Nothing here can move a variable, so this only names them.
  const variables = colorVariablesOutOfOrder((await host.variables.getLocalVariablesAsync()).map((v) => v.name));
  if (variables.length) out.variables = variables;
  // THE BRAND'S DUPLICATE ICON ART (#3076): read off the icon set's plans, whether or not the file holds the set yet.
  const iconDuplicates = targets.filter((t) => t.def === ICON_SET_DEF).flatMap((t) => iconArtDuplicates(t.plans));
  if (iconDuplicates.length) out.iconDuplicates = iconDuplicates;
  // THE ICONS NOTHING BUILDS ANY MORE (#4100): read once for the file, whichever sets the targets name.
  const offer = retire && icons.length ? await offerIcons(host.root, icons, retire, breathe) : null;
  if (offer) out.retire = offer;
  return out;
};

/** The def whose single components are the icon set (`ICON_DEF_ID` in `anatomy-figma.ts`). */
const ICON_SET_DEF = 'icon';

/**
 * #2649 — the placed instances a set's update carries into its slot, read with `captureSlotMigration`, or `null` when
 * the def has no slot entry in the ledger or the set already holds its rows in the slot (no member has the old rows).
 * Shared by the dry run and the apply, so both read the instances the one way.
 */
export const slotMigrationFor = async (t: UpdateTarget, set: MigNode, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, breathe?: () => Promise<void>, lookup?: (id: string) => Promise<MigNode | null>): Promise<Awaited<ReturnType<typeof captureSlotMigration>> | null> => {
  const entry = slotMigrationOf(t.def, ledger);
  const plan = t.plans[0];
  if (!entry || !plan) return null;
  // #3762: a capture an earlier run kept on the set, for the instances it reached and never filled (the plugin closed).
  // Those hold the slot now, with no rows to read, so only the kept capture still has their content.
  const kept = keptCarry(set, 'rows');
  const rootPart = plan.root.name;
  const has = (n: MigNode, name: string): MigNode | undefined => (n.name === name ? n : (n.children ?? []).map((k) => has(k, name)).find(Boolean));
  const froms = typeof entry.from === 'string' ? [entry.from] : [...entry.from];
  const oldShape = (set.children ?? []).some((m) => froms.some((f) => {
    const from = f === rootPart ? m : has(m, f);
    return !!from && (from.children ?? []).some((c) => entry.rows.includes(String(c.name)));
  }));
  if (!oldShape && !kept) return null;
  const parts = new Set<string>();
  const walk = (n: AnatomyPlan['root']): void => { parts.add(n.name); n.children.forEach(walk); };
  walk(plan.root);
  const fresh = oldShape ? await captureSlotMigration(set, entry, rootPart, parts, breathe) : null;
  const { capture, added } = withKept(fresh?.migration ?? null, kept);
  if (!capture) return null;
  const live = new Map(fresh?.live ?? []);
  for (const [id, l] of await keptLive(set, added, lookup, breathe)) live.set(id, l);
  // #5893: an instance from the saved copy may have been worked on since, so how it stands is read before it is filled.
  for (const c of added as SlotMigration['instances']) { const l = live.get(c.id); c.now = l && await standsAt(l.inst, entry, c); }
  return { migration: capture, live };
};

/**
 * #3225 — the placed instances whose slot text a set's update carries into its new TEXT property, read with
 * `captureSlotText`, or `null` when the def has no slot-text entry or the set no longer holds the old shape. Shared by
 * the dry run and the apply, so both read the instances the one way.
 */
export const slotTextMigrationFor = async (t: UpdateTarget, set: TextMigNode, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, breathe?: () => Promise<void>): Promise<Awaited<ReturnType<typeof captureSlotText>> | null> => {
  const entry = slotTextMigrationOf(t.def, ledger);
  if (!entry) return null;
  // #3761, #3762: a capture an earlier run kept on the set. A stop inside the member pass, or a close, renamed every
  // member's slot already, so the set no longer holds the old shape and only the kept capture still has the text.
  const kept = keptCarry(set, 'text');
  const fresh = holdsSlotText(set, entry) ? await captureSlotText(set, entry, breathe) : null;
  const { capture, added } = withKept(fresh?.migration ?? null, kept);
  if (!capture) return null;
  const live = new Map(fresh?.live ?? []);
  for (const [id, n] of await keptTextLive(set, added, breathe)) live.set(id, n);
  // #5893: the same, by the text property: neither the default nor the saved text was typed since. With the property
  // untouched, the slot is read too, since the old text can still be edited there.
  const names = [partRenames(t.def, ledger).get(entry.slot) ?? entry.slot, entry.slot];
  capture.instances = capture.instances.map((c) => {
    const inst = (added as SlotTextMigration['instances']).includes(c) ? live.get(c.id) : undefined;
    if (!inst) return c;
    const { changed: _c, was: _w, ...saved } = c;
    if (changedSince(inst.componentProperties, defsOf(set), entry.property, c.case.kind === 'move' ? c.case.characters : undefined)) return { ...saved, changed: true };
    const now = slotSince(inst, entry, names, c.case);
    return now && JSON.stringify(now) !== JSON.stringify(c.case) ? { ...saved, case: now, was: c.case } : saved;
  });
  return { migration: capture, live };
};

/**
 * #5094 — the placed instances whose nested text a set's update carries onto its own TEXT property, read with
 * `captureNestText`, or `null` when the def has no nest-text entry or nothing to carry. Shared by the dry run and the
 * apply, so both read the instances the one way. A capture an earlier run kept on the set is read back too (#3761's rule):
 * a stop inside the member pass leaves members that no longer nest the old instance, so only the kept capture has it.
 */
export const nestTextCarryFor = async (t: UpdateTarget, set: NestNode, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, breathe?: () => Promise<void>): Promise<{ carry: NestTextCarry; live: Map<string, NestNode> } | null> => {
  const entries = nestTextCarriesOf(t.def, ledger);
  if (!entries.length) return null;
  const kept = keptCarry(set, 'nest');
  const fresh = holdsNest(set, entries) ? await captureNestText(set, entries, breathe) : null;
  const { capture, added } = withKept(fresh && fresh.carry.instances.length ? fresh.carry : null, kept);
  if (!capture) return null;
  const live = new Map(fresh?.live ?? []);
  for (const [id, n] of await keptNestLive(set, added, breathe)) live.set(id, n);
  // #5893: the same, value by value.
  for (const c of added as NestTextCarry['instances']) readLook(c);
  for (const c of added as NestTextCarry['instances']) c.changed = [...changedValues(c, live.get(c.id)?.componentProperties, defsOf(set)), ...await changedLook(c, live.get(c.id), entries[0].to)];
  return { carry: capture, live };
};

/** The components the plans nest that no COMPONENT or COMPONENT_SET in the file is named (#2380). */
const absentNests = (have: ReadonlySet<string>, plans: readonly AnatomyPlan[]): string[] => {
  const want = new Set<string>();
  const walk = (n: { nestTarget?: string; children?: readonly unknown[] }): void => {
    if (n.nestTarget) want.add(n.nestTarget);
    for (const c of (n.children ?? []) as { nestTarget?: string; children?: readonly unknown[] }[]) walk(c);
  };
  for (const p of plans) walk(p.root);
  return [...want].filter((w) => !have.has(w)).sort();
};

/** Whether the file has a script mode, which Apply Theme writes with the script's type (#5510), under the name it was written under (#7144). */
export const hasScriptMode = async (host: Pick<UpdateHost, 'variables'>, at: ScriptModeRef): Promise<boolean> =>
  ((await host.variables.getLocalVariableCollectionsAsync?.()) ?? []).some((c) => c.name === at.collection && asWritten(c).modes.some((m) => m.name === at.mode));
/** The owner's words (Q-RC11 A, 2026-12-24) for a right-to-left set in a file Theme has written no Arabic type to. */
export const WAITS_FOR_THEME = WHY.theme();
/** Why a right-to-left set is left alone (review of #6521): Prism3 built no variant of it, so it is somebody's own. DRAFT. */
export const notPrism3s = WHY.notPrism3s;

/**
 * WHAT THE FILE LACKS FOR A SET'S PLANS (#2601), each a blocker. These were the apply's preflight alone, so a confirmed
 * apply could refuse a set its dry run had listed with no blocker. Now the dry run makes every check, and the apply
 * refuses exactly the sets the dry run blocks. In the order a build would meet them: a nested component (#2380), with
 * what to build first; a variable the plans bind; a text or effect style they name; a component they swap to; and
 * every font the plans' text styles and the set's own text nodes use, loaded now (#913, #1599). A build would write
 * the rest and report each as a miss; an update would leave a published set half-changed, which is worse (§7).
 * A host with no `loadFontAsync` checks no font: the plugin's host is `figma`, which always has it.
 */
/** #3713: a list a blocker line names, cut at three, with how many more it leaves out, so the line never names fewer
 *  than are missing without saying so. */
const firstFew = (xs: readonly string[]): string => `${xs.slice(0, 3).join(', ')}${xs.length > 3 ? `, and ${xs.length - 3} more` : ''}`;
/** #3713 (D3721.6 b): a swap-target list (`icon/close`), cut by SET, not by target: every target of the first three sets
 *  (the part before `/`), grouped by set, then how many more sets. Studio names one set per entry (`setNames`), so the
 *  count has to be sets for "Icon, Button, and 1 more" to mean one more set, never one more Icon target. */
const firstFewSets = (xs: readonly string[]): string => {
  const sets = [...new Set(xs.map(setNameOf))];
  return `${sets.slice(0, 3).flatMap((s) => xs.filter((x) => setNameOf(x) === s)).join(', ')}${sets.length > 3 ? `, and ${sets.length - 3} more` : ''}`;
};
const REUSED = renameMap().variables.filter((r) => r.reused);
const fileBlockers = async (host: UpdateHost, { plans, scriptMode }: Pick<UpdateTarget, 'plans' | 'scriptMode'>, set: LiveSet, have: ReadonlySet<string>, waits: readonly string[] = []): Promise<{ lines: Reason[]; theme: number }> => {
  const out: Reason[] = [];
  // #3421: how many of `out` are a variable or a text or effect style the plans name: what Apply Theme writes.
  let theme = 0;
  // #5510: measured in Latin, its reserved lines would stay wrong, so an update waits as a build does.
  if (scriptMode && !await hasScriptMode(host, scriptMode)) { theme++; out.push(WAITS_FOR_THEME); }
  const lacks = absentNests(have, plans);
  const absent = lacks.filter((a) => !waits.includes(a));
  for (const a of lacks) if (waits.includes(a)) out.push(WHY.earlier(a));
  if (absent.length) out.push(WHY.absent(absent.join(', '), [...new Set(absent.map(setNameOf))].join(', ')));
  const roots = plans.map((x) => x.root);
  const local = await host.variables.getLocalVariablesAsync();
  const vars = new Set(local.map((v) => tailOf(v.name)).filter(Boolean) as string[]);
  // #5903: a name Prism3 gave to another step (`REASSIGNED_PATHS`) is there while the file's still holds the old step's size,
  // and a layer bound to it would be that size. Theme renames the old one and writes the new, so until then it is missing.
  for (const { from, to, reused } of REUSED) {
    const v = local.find((x) => tailOf(x.name) === from), px = v && floatOf(v as Named, local as readonly Named[]);
    if (typeof px === 'number' && px !== reused!.now && (!vars.has(to) || px === reused!.was)) vars.delete(from);
  }
  const noVar = [...new Set(roots.flatMap((r) => [...planBoundVars(r), ...planPaintVars(r)]))].filter((v) => !vars.has(v));
  if (noVar.length) theme++;
  if (noVar.length) out.push(WHY.variables(noVar.length, noVar.slice(0, 3).join(', ')));
  const styles = await host.getLocalTextStylesAsync();
  const byName = new Map(styles.map((s) => [s.name, s] as const));
  const wantStyles = [...new Set(roots.flatMap(planTextStyles))];
  const noStyle = wantStyles.filter((s) => !byName.has(s));
  if (noStyle.length) theme++;
  if (noStyle.length) out.push(WHY.textStyles(noStyle.length, firstFew(noStyle)));
  const effects = new Set((await host.getLocalEffectStylesAsync()).map((s) => s.name));
  const noEffect = [...new Set(roots.flatMap(planEffectStyles))].filter((s) => !effects.has(s));
  if (noEffect.length) theme++;
  if (noEffect.length) out.push(WHY.effectStyles(noEffect.length, firstFew(noEffect)));
  // Nests are named above, with what to build first; a swap target is named here.
  const noSwap = planTargets(plans).filter((n) => !have.has(n) && !lacks.includes(n));
  if (noSwap.length) out.push(WHY.swaps(noSwap.length, firstFewSets(noSwap)));
  if (!host.loadFontAsync) return { lines: out, theme };
  const fonts = new Map<string, { family: string; style: string }>();
  for (const s of wantStyles) { const f = byName.get(s)?.fontName; if (f) fonts.set(`${f.family}|${f.style}`, f); }
  const walk = (n: unknown): void => {
    const x = n as { type?: unknown; fontName?: unknown; children?: readonly unknown[] };
    // A text node whose characters span fonts reads `figma.mixed`, a symbol, never an object: skipped (#1599).
    if (x.type === 'TEXT' && x.fontName && typeof x.fontName === 'object') {
      const f = x.fontName as { family: string; style: string };
      fonts.set(`${f.family}|${f.style}`, f);
    }
    let kids: readonly unknown[] = [];
    try { kids = x.children ?? []; } catch { kids = []; }
    if (x.type !== 'INSTANCE') for (const k of kids) walk(k);
  };
  for (const c of set.children ?? []) walk(c);
  const failed: string[] = [];
  for (const f of fonts.values()) {
    try { await host.loadFontAsync(f); } catch { failed.push(`${f.family} ${f.style}`); }
  }
  if (failed.length) out.push(WHY.fonts(failed.join(', ')));
  return { lines: out, theme };
};

export type CaptureResult = { sets: { def: string; set: string; recorded: number; skipped: { member: string; reason: string; differences?: Difference[] }[]; upgraded?: number }[]; missing: string[]; refused: { def: string; reason: string }[] };

/**
 * #3189: Capture baseline's and Adopt's readings for the status strip, the shape the apply posts (`ApplyProgress`):
 * `check` before the file is read, `work` as each def is reached, `done` counting the defs before it, and `finish` once
 * every def is done. Each `work` reading hands the thread back, so the panel hears it before the set is read.
 */
const reached = async (progress: ((p: ApplyProgress) => void) | undefined, breathe: (() => Promise<void>) | undefined, item: string, done: number, total: number): Promise<void> => {
  if (!progress) return;
  progress({ phase: 'work', item, done, total });
  await breathe?.();
};

/** `capture-baseline`: the one-time record for sets built before the baseline existed (§4). */
export const captureBaselines = async (file: UpdateHost, targets: readonly UpdateTarget[], breathe?: () => Promise<void>, progress?: (p: ApplyProgress) => void): Promise<CaptureResult> => {
  progress?.({ phase: 'check', item: null, done: 0, total: targets.length });
  // #3189, as the update's (#3177): every set below is found in one read of the file, a page per turn, never by a search
  // of the whole file per set. The capture writes plugin data only, which adds no node the read would miss.
  const host = await runHost(file, breathe);
  const ports = await hostPorts(host);
  const out: CaptureResult = { sets: [], missing: [], refused: [] };
  for (const [i, t] of targets.entries()) {
    await reached(progress, breathe, t.def, i, targets.length);
    const v = await locateView(host, t, breathe, ports.drawVars);
    if (v.kind === 'missing') { out.missing.push(t.def); continue; }
    if (v.kind === 'refused') { out.refused.push({ def: t.def, reason: v.reason }); continue; }
    out.sets.push({ def: t.def, set: v.name, ...await captureSet(v.set, t.plans, ports, breathe, v.view) });
  }
  progress?.({ phase: 'finish', item: null, done: targets.length, total: targets.length });
  return out;
};

export type AdoptResult = {
  sets: { def: string; set: string; adopted: number; skipped: { member: string; reason: string }[]; /** #7101. Absent when none. */ differs?: AdoptedDiffers[] }[]; missing: string[]; refused: { def: string; reason: string }[];
  /** #2296, owner decision Q109 B — the single-component defs Adopt is never offered for: a hand-made icon or spinner
   *  is the designer's own. Listed, not refused, so a whole-file Adopt does not read as failed for them. */
  notOffered?: string[];
};

/** `capture-baseline` with `adopt: true`: Adopt over every target's set (#2283). */
export const adoptMembers = async (file: UpdateHost, targets: readonly UpdateTarget[], breathe?: () => Promise<void>, ledger: readonly ComponentRename[] = COMPONENT_RENAMES, progress?: (p: ApplyProgress) => void): Promise<AdoptResult> => {
  progress?.({ phase: 'check', item: null, done: 0, total: targets.length });
  // #3189: one read of the file, a page per turn, as the capture's. Adopt writes plugin data only, so it adds no node.
  const host = await runHost(file, breathe);
  const ports = await hostPorts(host);
  const out: AdoptResult = { sets: [], missing: [], refused: [] };
  for (const [i, t] of targets.entries()) {
    await reached(progress, breathe, t.def, i, targets.length);
    if (t.single) { (out.notOffered ??= []).push(t.def); continue; }
    // By the current id only: Adopt claims members, and a set under an earlier id (#2759) is the update's to rename.
    const { found, name } = locateSets(host, t, []);
    if (found.length === 0) { out.missing.push(t.def); continue; }
    if (found.length > 1) { out.refused.push({ def: t.def, reason: `${found.length} sets are named ${name}` }); continue; }
    const r = await adoptSet(t.def, found[0], t.plans, ports, breathe, ledger);
    if (r.refused) { out.refused.push({ def: t.def, reason: r.refused }); continue; }
    out.sets.push({ def: t.def, set: name, adopted: r.adopted, skipped: r.skipped, ...(r.differs.length ? { differs: r.differs } : {}) });
  }
  progress?.({ phase: 'finish', item: null, done: targets.length, total: targets.length });
  return out;
};

// ---- the words (DRAFT, for the owner: #2265) --------------------------------------------------------------

const n = (k: number, one: string, many = `${one}s`): string => `${k} ${k === 1 ? one : many}`;

const propChanges = (p: SetPreview): number => Object.values(p.properties).reduce((k, l) => k + l.length, 0);
/** Nothing an update would change: every member current or from an earlier plugin, nothing to add, and the
 *  set's properties as planned. A member from an earlier plugin (`revisionUnknown`) matches its plan and has no
 *  hand edit. Its stamp just predates the executor revision, so it can't say which executor wrote it. That is
 *  not a difference (owner decision Q91 B, #2282), and the verdict flags those members on a line of their own.
 *  Nor is a member NOT BUILT BY PRISM3 (`unstamped`, #2464): the update never touches it and lists no change for it
 *  (the owner's own icons, #2325), so a set whose only other members are those reads as having no changes, and the
 *  set's line still counts them. Counted as a change, a file holding them could never read up to date. A member to
 *  rename is a change (#2592): it reads current, and the apply renames it, so a set of renames is never up to date. */
const noChanges = (p: SetPreview): boolean => p.counts.current + p.counts.revisionUnknown + p.counts.unstamped + (p.counts.retained ?? 0) === p.counts.members && !p.counts.add && !p.counts.rename && !p.counts.move && !p.setMove && !p.setRename && !p.combine && !furnitureDueCount(p.furniture) && !propChanges(p) && !carryDue(p) && !p.description && !p.restored;
/** #2865 (owner decision A): the description the update replaces, and the ones it keeps. The nodes are the set, or a
 *  single-component def's components. A node counts as Prism3's only on a set Prism3 built (some member stamped), or,
 *  for a single-component def, where that component is stamped: an unbuilt node is never written. */
const descriptionDue = (t: UpdateTarget, set: LiveSet, p: SetPreview): { due: SetPreview['description'] | null; kept: number } => {
  const from = componentDefs.find((d) => d.id === sourceIdOf(t.def));
  // A right-to-left set's description is its component's (#5510), under its own name for a component built alone.
  const def = from && from.id !== t.def ? { ...from, id: t.def } : from;
  // #4886: the composed description (summary, then the Use when / Avoid when lines), the text the build writes.
  const to = def && componentDescription(def);
  if (!def || !to) return { due: null, kept: 0 };
  type DNode = { name?: unknown; description?: unknown; getSharedPluginData?(ns: string, key: string): string };
  const nodes = (t.single ? ((set as { children?: readonly unknown[] }).children ?? []) as DNode[] : p.counts.members > p.counts.unstamped ? [set as unknown as DNode] : [])
    .filter((n) => !t.single || !!n.getSharedPluginData?.(NS, STAMP_KEY));
  // #5123 step 4: a single-component def's component carries its own description where it has one (an icon's brief and
  // keywords), and the def's otherwise.
  const toOf = (n: DNode): string => (t.single ? standaloneComponentDescription(def, String(n.name ?? '')) : to);
  // An empty description is not a row of its own: nothing in it is stale, and the build's pass fills it whenever it
  // writes the set (`descriptionIsOurs`), as it did before #2865.
  const differ = nodes.filter((n) => { const now = String(n.description ?? ''); return !!now && now !== toOf(n); });
  const ours = differ.filter((n) => descriptionIsOurs(n));
  const own = ours.filter((n) => toOf(n) !== to);
  const each = own.length ? Object.fromEntries(own.map((n) => [String(n.name ?? ''), toOf(n)])) : undefined;
  return { due: ours.length ? { to, from: [...new Set(ours.map((n) => String(n.description ?? '')))], nodes: ours.length, ...(each ? { each } : {}) } : null, kept: differ.length - ours.length };
};
/** The wording the owner approved (#2865, 2026-11-20; "Prism3's description says", #4886, 2026-12-03): the description's
 *  change as a named difference, and a kept one. */
export const descriptionLines = (p: Pick<SetPreview, 'set' | 'description' | 'descriptionKept' | 'blockers'>): string[] => p.blockers.length ? [] : [
  // #5123 step 4: where every due component has its own description (Icon's glyphs), the line says so rather than quote
  // the def's, which none of them takes. Wording approved by the owner, 2026-12-08.
  ...(p.description ? [p.description.each && Object.keys(p.description.each).length === p.description.nodes
    ? `${p.set} · description: Prism3 gives each component its own description and keywords, the file has ${p.description.from.length > 3 ? `${p.description.from.length} other descriptions` : p.description.from.map((f) => `"${f}"`).join(' or ')} (${p.description.nodes} component${p.description.nodes > 1 ? 's' : ''}).`
    : `${p.set} · description: Prism3's description says "${p.description.to}", the file has ${p.description.from.map((f) => `"${f}"`).join(' or ')}${p.description.nodes > 1 ? ` (${p.description.nodes} components)` : ''}.`] : []),
  ...(p.descriptionKept ? [`${p.set} · description: edited by hand, so it’s kept${p.descriptionKept > 1 ? ` (${p.descriptionKept} components)` : ''}.`] : []),
];
/** #3762: placed instances whose slot carry is still to fill, from a capture an earlier run kept on the set. A set with
 *  only that left (the plugin closed after the set's write, before its fill) is not up to date: its content is carried. */
export const carryDue = (p: Pick<SetPreview, 'slotMigration' | 'slotTextMigration' | 'nestTextCarry'>): boolean =>
  !!p.slotMigration?.instances.some((c) => !c.nested) || !!p.slotTextMigration?.instances.some((c) => !c.nested)
  || !!p.nestTextCarry?.instances.some((c) => !c.owned);   // #5106: one with only a menu arrow lost is still to report
/** #6969: the variants holding an edit the update keeps. One that also draws wrong is counted as to update, and its edit is named all the same. */
const editedIn = (p: Pick<SetPreview, 'counts' | 'handEdits'>): number => Math.max(p.counts.handEdited, new Set(p.handEdits.map((h) => h.member)).size);
/** No changes, and every member current. A member not built by Prism3 that sits on a PLANNED coordinate is one Adopt
 *  could claim (`adoptable`, #2283), so a set holding one reads "no changes", never up to date (owner decision Q191
 *  2B). Off the plan (the owner's own icons, #2464), it doesn't stop a set reading up to date. */
const upToDate = (p: SetPreview): boolean => noChanges(p) && !p.counts.revisionUnknown && !p.adoptable.length;
/** Whether the dry run calls the set up to date, for the apply's verdict to say the same (#2495, owner Q205 A). */
export const setUpToDate = upToDate;

/** #6351, DRAFT where the dry run's own line (`previewLine`) has no words: what an update that redraws no variant does
 *  to the set, so its row in Update file can say it rather than "0 of 45". */
const besideVariants = (p: SetPreview): string[] => {
  const c = p.counts;
  return [
    c.rename ? `${n(c.rename, 'variant')} to rename` : '',
    c.move ? `${n(c.move, 'variant')} to move` : '',
    p.restored ? `${n(p.restored.length, 'variant')} no longer deprecated` : '',
    propChanges(p) ? n(propChanges(p), 'property change') : '',
    p.description ? (p.description.nodes > 1 ? `${p.description.nodes} descriptions to update` : 'description to update') : '',
    ...furnitureParts(p.furniture, 'to draw', 'to clear'),
    p.setMove ? 'the set moves to its place on the page' : '',
    p.setRename ? `renamed from ${p.setRename.from}` : '',
  ].filter(Boolean);
};
/** #5556: the turned-off variants with work left, in the dry run's words: to remove, and to keep because something uses them. */
const sizeParts = (p: SetPreview, of: (k: number) => string = String): string[] => {
  const k = removable(p).length, kept = (p.counts.sizesOff ?? 0) - k;
  return [k ? SIZES_COPY.due(of(k)) : '', kept > 0 ? SIZES_COPY.kept(of(kept)) : ''].filter(Boolean);
};
/** #6351: what the set's row adds to its counts of variants. The turned-off sizes always, since `update` never counts them and
 *  the update marks the ones in use; the rest only when the update redraws no variant. */
const besideOf = (p: SetPreview): string[] => (p.blockers.length ? [] : [...(p.counts.update ? [] : besideVariants(p)), ...sizeParts(p, (k) => n(k, 'variant'))]);
/** #6824: what an update would do to a set's place and what is drawn around it, apart from its own hash (`CheckedSet.drawn`). */
export const drawnOf = (p: SetPreview): string => fnv(JSON.stringify([p.place, p.furniture ?? null]));
/** One set as Update file's scoped check posts it (#2909): its counts, whether it is blocked (and, #3713, why) or up to date, and, on a
 *  published set, its consumer-breaking line (#2831). `def` is the target's id, which the preview's set name may not
 *  be. */
export const checkedSetOf = (p: SetPreview, def: string, run: readonly SetPreview[] = [], breaking = p.breaking?.length ? p.breaking : p.themeBlocked ? breakingOf(p, true) : []): CheckedSet => ({
  def, hash: p.previewHash, drawn: drawnOf(p), members: p.counts.members, update: p.counts.update, add: p.counts.add, drop: p.counts.drop,
  handEdited: editedIn(p), edits: p.editsPrint ?? '', noBaseline: p.counts.noBaseline, blocked: p.blockers.length > 0, upToDate: upToDate(p),
  ...(p.editList ? { list: p.editList } : {}),
  ...(p.ownDefaults?.some((x) => !x.unrecorded) ? { defaults: p.ownDefaults.filter((x) => !x.unrecorded).map((x) => x.name) } : {}),
  ...(p.ownDefaults?.some((x) => x.unrecorded) ? { unrecordedDefaults: p.ownDefaults.filter((x) => x.unrecorded).map((x) => x.name) } : {}),
  ...(besideOf(p).length ? { beside: besideOf(p) } : {}),
  ...(p.themeBlocked ? { themeBlocked: true as const } : {}),
  // #3713: the reasons themselves, so the dialog names them rather than pointing elsewhere.
  ...(p.blockers.length ? { reasons: [...p.blockers] } : {}),
  // #7086: a set only Theme blocks lists them too, since a run with Theme in goes on to make them. The panel counts only the sets its run takes.
  ...(breaking.length ? { breaks: breakingSummary(breaking, p.set) } : {}),
  // #5895: beside it, the properties the update removes and the ones it keeps because Prism3 can't tell it made them.
  ...(rowNotes(p) ? { rebuilds: rowNotes(p) } : {}),
  ...(overwriteEnds(p, def, run) ? { overwriteEnds: overwriteEnds(p, def, run) } : {}),
  // #3711 (Q-UF2 A): each of those changes named, for the callout above Update file's button, and how many in all.
  ...(breaking.length ? { changes: { count: breaking.length, lines: consumerLines(p.set, breaking), kinds: changeKinds(breaking), breaking: breaking.filter(breaksConsumers).map((b) => fnv(breakingLine(p.set, b))) } } : {}),
});

/** #4481 (owner decision A): a set's changes for files that use the library, counted by what they do there, uncapped,
 *  so Update file's one-line summary counts every change even where the lines stop at the cap. Every change is exactly
 *  one kind: it breaks them (`breaksConsumers`), it retires a member (`drop`), or it takes the set out of the library
 *  (`private`), so the three add up to the count. */
export const changeKinds = (breaking: readonly Breaking[]): ChangeKinds => ({
  breaks: breaking.filter(breaksConsumers).length,
  retired: breaking.filter((b) => b.kind === 'drop').length,
  leaves: breaking.filter((b) => b.kind === 'private').length,
});

/** How many named differences each set's lines carry, so a set that differs everywhere stays a few lines long. */
export const DIFFERENCE_LINES = 8;
const partName = (part: string): string => (part === '.' ? 'the variant' : part);
/** One named difference, as a line. DRAFT, except the "Prism3 expects" line and "the variant" (approved by the owner, 2027-01-01). */
export const differenceLine = (where: string, d: { part: string; field: string; plan: string; file: string }, members?: number): string =>
  // DRAFT wording for the owner (#2595, the issue's option A): a part the update moves into a new frame, kept.
  d.field === MOVES ? `${where} · ${partName(d.part)} · ${MOVES} ${d.plan}, kept${members && members > 1 ? ` (${members} variants)` : ''}.`
    : `${where} · ${partName(d.part)} · ${d.field}: Prism3 expects ${d.plan}, the file has ${d.file}${members && members > 1 ? ` (${members} variants)` : ''}.`;
/** A set's named differences, capped, with what was left out counted. */
const namedLines = (where: string, list: { part: string; field: string; plan: string; file: string; members?: number }[]): string[] => [
  ...list.slice(0, DIFFERENCE_LINES).map((d) => differenceLine(where, d, d.members)),
  ...(list.length > DIFFERENCE_LINES ? [`${where}: ${list.length - DIFFERENCE_LINES} more differences not listed.`] : []),
];

/** #5466 (owner decision C): the layers an update rebuilds with a new id, named on one line, for the check's lines and the
 *  set's row in Update file. Empty when there are none, the update refuses the set, or its updates are off. A layer
 *  rebuilt only where a hand edit is overwritten says so, since the check runs before that choice and Keep rebuilds
 *  nothing there. DRAFT: the sentence is the owner's, 2026-12-21; the layer list before it is held for the owner. */
export const rebuiltLine = (p: Pick<SetPreview, 'rebuiltLayers' | 'blockers'>): string => {
  const l = p.rebuiltLayers;
  if (!l || p.blockers.length) return '';
  const more = l.length - DIFFERENCE_LINES;
  return `${l.slice(0, DIFFERENCE_LINES).map((x) => `${x.path} (${n(x.members, 'variant')}${!x.ifOverwritten ? '' : x.ifOverwritten === x.members ? ', if overwritten' : `, ${x.ifOverwritten} if overwritten`})`).join(', ')}${more > 0 ? ` and ${n(more, 'more layer')}` : ''} · Rebuilt with a new id: overrides on placed instances may reset.`;
};

const names = (l: readonly string[]): string => l.map((x) => `"${x}"`).join(', ');
/** #5895, DRAFT: a property kept because nothing shows Prism3 made it, the same in the check and the result. */
export const keptPropertiesLine = (l: readonly string[]): string => `${n(l.length, 'property', 'properties')} kept, as Prism3 has no record of adding ${l.length === 1 ? 'it' : 'them'}: ${names(l)}`;
/** #5895, DRAFT: Prism3's own properties someone renamed. */
export const renamedPropertiesLine = (l: readonly { name: string; was: string }[]): string => `${n(l.length, 'property', 'properties')} kept under ${l.length === 1 ? 'its new name, as someone renamed it' : 'their new names, as someone renamed them'}: ${l.map((x) => `"${x.name}" (was "${x.was}")`).join(', ')}`;
export type OwnDefault = { name: string; unrecorded?: true };
/** #6417, DRAFT: the defaults kept, the same in the check and the result. */
export const ownDefaultsLine = (l: readonly OwnDefault[]): string => [
  [l.filter((x) => !x.unrecorded), (k: number) => `somebody changed ${k === 1 ? 'it' : 'them'}`] as const,
  [l.filter((x) => x.unrecorded), (k: number) => `Prism3 has no record of writing ${k === 1 ? 'it' : 'them'}`] as const,
].flatMap(([x, why]) => (x.length ? [`${n(x.length, 'default')} kept, as ${why(x.length)}: ${names(x.map((y) => y.name))}`] : [])).join(', ');
/** #5929, DRAFT: the preferred values kept, the same in the check and the result. */
export const ownOptionsLine = (l: readonly OwnDefault[]): string => [
  [l.filter((x) => !x.unrecorded), 'somebody changed them'] as const,
  [l.filter((x) => x.unrecorded), 'Prism3 has no record of writing them'] as const,
].flatMap(([x, why]) => (x.length ? [`Preferred values kept on ${n(x.length, 'property', 'properties')}, as ${why}: ${names(x.map((y) => y.name))}`] : [])).join(', ');
/** #6953: `was`, what an icon is called in the file; `to`, the one Prism3 puts there; and the variants that show it. */
export type RenamedIcon = { was: string; to: string; members: string[] };
/** #6953, DRAFT: the same, before the update (`done` false) and after. */
export const renamedIconsLine = (l: readonly RenamedIcon[], done: boolean): string => l.map((x) => {
  const more = x.members.length - DIFFERENCE_LINES, one = x.members.length === 1;
  return `${n(x.members.length, 'variant')} ${done ? 'showed' : one ? 'shows' : 'show'} "${x.was}" where Prism3 put "${x.to}". This file had no "${x.to}", so it was taken as renamed, and the update ${done ? 'put' : 'puts'} Prism3's in. ${done ? 'If it was an icon of your own, restore the version saved first' : `To keep it, call it "${x.to}" again`}: ${x.members.slice(0, DIFFERENCE_LINES).join('; ')}${more > 0 ? ` and ${more} more` : ''}`;
}).join('. ');
/** #5895, DRAFT: the second slot properties a build merges, on a set with no record. */
export const mergedSlotsLine = (l: readonly string[]): string => `${n(l.length, 'second slot property', 'second slot properties')} merged into Prism3's own: ${names(l)}`;
/** #5895, DRAFT: the properties an update removes, before (`made` false) and after. */
export const removedPropertiesLine = (l: readonly string[], made: boolean): string => `${n(l.length, 'property', 'properties')} ${made ? 'removed' : 'to remove'}, with ${l.length === 1 ? 'its value' : 'their values'} on every instance: ${names(l)}`;
/** #6921, DRAFT: the variants where nobody can say whose the setting was, before (`made` false) and after. One line, however many. */
export const strokesUnsureLine = (l: readonly string[], made: boolean): string => `"Strokes included in layout" ${made ? 'changed' : 'to change'} on ${n(l.length, 'variant')}, and Prism3 can't tell if somebody set it: ${l.slice(0, 3).join('; ')}${l.length > 3 ? ` and ${l.length - 3} more` : ''}`;
/** What the check says of a set's properties, and of a layout setting it can't tell the owner of, on a set it would write. */
const propertyNotes = (p: SetPreview): string[] => (p.blockers.length || upToDate(p) || p.updatesOff ? [] : [
  ...(p.properties.remove.length ? [removedPropertiesLine(p.properties.remove.map((x) => x.name), false)] : []),
  ...(p.keptProperties ? [keptPropertiesLine(p.keptProperties)] : []),
  ...(p.renamedProperties ? [renamedPropertiesLine(p.renamedProperties)] : []),
  ...(p.ownDefaults ? [ownDefaultsLine(p.ownDefaults)] : []),
  ...(p.ownOptions ? [ownOptionsLine(p.ownOptions)] : []),
  ...(p.mergedSlots ? [mergedSlotsLine(p.mergedSlots)] : []),
  ...(p.strokesUnsure ? [strokesUnsureLine(p.strokesUnsure, false)] : []),
  ...(p.renamedIcons ? [renamedIconsLine(p.renamedIcons, false)] : []),
]);
/** The notes on a set's row in Update file: the layers rebuilt, the variants an unfinished update left, then its properties. */
const rowNotes = (p: SetPreview): string => [rebuiltLine(p), partWayLine(p), ...mergeNotes(p), ...propertyNotes(p).map((l) => `${l}.`)].filter(Boolean).join(' ');
/** #5891, DRAFT: the members whose later edits can't be told from an unfinished update's own writes, named. */
export const partWayLine = (p: Pick<SetPreview, 'partWay' | 'blockers' | 'updatesOff'>): string => {
  const l = p.partWay;
  if (!l || p.blockers.length || p.updatesOff) return '';
  const more = l.length - DIFFERENCE_LINES;
  return `An update that didn’t finish was part-way through ${n(l.length, 'variant')}, so a change made to ${l.length === 1 ? 'it' : 'them'} since can’t be told from the update’s own, and this update redraws ${l.length === 1 ? 'it' : 'them'}: ${l.slice(0, DIFFERENCE_LINES).join('; ')}${more > 0 ? ` and ${n(more, 'more variant')}` : ''}.`;
};

/** #5896, DRAFT: why a set waits, or '': an update would merge away a variant somebody edited by hand, or one nothing can check.
 *  Only a person can say, so nothing in the set is written. */
export const waitsFor = (merges: SetPreview['merges']): string => {
  const l = (merges ?? []).filter((x) => x.own);
  if (!l.length) return '';
  const one = l.length === 1, more = l.length - DIFFERENCE_LINES;
  return `It merges away ${n(l.length, 'variant')} that ${one ? 'was' : 'were'} edited by hand, or that Prism3 can’t check for hand edits (${l.slice(0, DIFFERENCE_LINES).map((x) => x.member).join('; ')}${more > 0 ? ` and ${n(more, 'more variant')}` : ''}). To let ${one ? 'it' : 'them'} merge, choose Use Prism3's for this set. To keep one, move it out of the set first, then check again: the check says if something nested in it would still change`;
};
/** #7098: the variants an update would write that Prism3 built and has no record of. */
export const uncheckedIn = (p: Pick<SetPreview, 'states'>): string[] => p.states.filter((s) => s.state === 'noBaseline').map((s) => s.member);
/** #7098: of those, the ones whose layers this update would change. Accept as baseline can't keep one and update it, so it leaves it as it is. */
const stuckIn = (p: Pick<SetPreview, 'states'>): number => p.states.filter((s) => s.state === 'noBaseline' && s.restructured).length;
/** #7098 (owner decision Q-HE5 A), DRAFT: why a set waits for those, or ''. NOT CHECKED COUNTS AS THE PERSON'S: with no record nothing can say whether one was
 *  edited, so nothing in the set is written until somebody says what they are. Either choice ends it, and each is told with all it does: Overwrite takes the
 *  edits Prism3 does have a record of too, which "Use Prism3's where not checked" (`noBaseline: 'update'` under Keep) keeps, and a variant accepted as it is gets no update after. */
export const uncheckedLine = (p: Pick<SetPreview, 'states' | 'counts' | 'handEdits'>): string => {
  const l = uncheckedIn(p), one = l.length === 1, more = l.length - DIFFERENCE_LINES, it = one ? 'it' : 'them', edited = editedIn(p), stuck = stuckIn(p);
  if (!l.length) return '';
  const names = `${l.slice(0, DIFFERENCE_LINES).join('; ')}${more > 0 ? ` and ${n(more, 'more variant')}` : ''}`;
  return `Prism3 has no record ${p.counts.earlierRecord ? 'it can read ' : ''}of how it built ${n(l.length, 'variant')}, so it can't tell whether somebody edited ${it} (${names}). `
    + (edited ? `To replace ${it} with Prism3's and keep the edits on the ${n(edited, 'variant')} edited by hand, choose Use Prism3's where not checked for this set. Use Prism3's replaces those too. ` : `To replace ${it} with Prism3's, choose Use Prism3's for this set. `)
    + (stuck ? `Keep mine can't keep ${it} here: this update adds, removes or moves layers in ${one ? 'it' : stuck === l.length ? 'all of them' : `${stuck} of them`}, so it would leave ${stuck === 1 ? 'that one as it is' : 'those as they are'}`
      : `To keep ${it} as ${one ? 'it is' : 'they are'}${l.length < p.counts.members ? ' and update the rest' : ''}, choose Keep mine. Later updates then leave ${it} alone too${edited ? ', and the edits stop being listed' : ''}`);
};
/** #5896, DRAFT: why a set waits for the ones that use it, or ''. */
const HELD: Record<HeldBy['why'], (set: string) => string> = {
  edited: (x) => `It merges away variants that ${x} still uses, and ${x} waits for a variant that was edited by hand, or that Prism3 can’t check for hand edits. Update ${x} first, or in the same run with Use Prism3's`,
  line: (x) => `It merges away variants that ${x} still uses, and ${x} can’t be updated as it is. Its row in Updates says why`,
  out: (x) => `It merges away variants that ${x} still uses, and ${x} isn’t part of this update. Update both together`,
  name: (x) => `It merges away variants that "${x}" still uses, a set that holds variants Prism3 built and isn’t one it knows. If you renamed Prism3's set, give it back its own name. If you made this one, detach what those variants nest first`,
  layer: (x) => `It merges away variants that ${x} still uses, in a variant with a layer added or removed by hand, which Use Prism3's keeps too. Undo that, turn ${x}’s updates back on if they’re off, and update both together`,
  since: (x) => `It merges away a variant that "${x}" uses, and this update’s check didn’t show that. Check again`,
};
/** #6851, DRAFT: why a set waits for placed instances, or ''. Their names go last: Report a problem cuts a line at the first. */
export const staysFor = (stay: readonly string[] | undefined, since = false): string => {
  const l = stay ?? [], one = l.length === 1, more = l.length - DIFFERENCE_LINES, it = one ? 'it' : 'them';
  const why = since ? `this update’s check didn’t show ${it}. Check again` : `${one ? 'it has' : 'they have'} changes that can’t all go with ${it}. Nothing on ${it} is lost. To let this set update, reset those changes or detach the ${one ? 'instance' : 'instances'}, then check again`;
  return l.length ? `It merges away variants that ${n(l.length, 'placed instance')} still ${one ? 'uses' : 'use'}, and ${why}: ${l.slice(0, DIFFERENCE_LINES).join('; ')}${more > 0 ? ` and ${more} more` : ''}` : '';
};
/** #6917: does `set`, as the file holds it now, lack what `plans` nest of the component `name`: it is under an earlier name, or has no such variant or
 *  property. A set drawn on one that lacks it comes out with the wrong content. */
export const nestLacks = (plans: readonly AnatomyPlan[], set: unknown, name: string): boolean => {
  const s = set as { name?: unknown; children?: readonly { name?: unknown }[]; componentPropertyDefinitions?: object }, members = (s.children ?? []).map((c) => String(c.name));
  let props: Set<string> | null = null;
  try { props = new Set(Object.keys(s.componentPropertyDefinitions ?? {}).map((k) => k.replace(/#[^#]*$/, ''))); } catch { /* can't be told */ }
  const lacks = (n: AnatomyPlan['root']): boolean => (n.nestTarget === name && (String(s.name) !== name || (!!n.nestVariant && nestVariantMatch(n.nestVariant, members) === null) || (!!props && [...Object.keys(n.nestTexts ?? {}), ...(n.nestOverrides ?? []).map((o) => o.property)].some((k) => !props!.has(k)))))
    || (n.swapTarget === name && String(s.name) !== name) || n.children.some(lacks);
  return plans.some((p) => lacks(p.root));
};
/** #6917, DRAFT: why a set waits for ones it nests, or ''. */
export const needsLine = (names: readonly string[] | undefined): string => (names?.length ? `It uses ${names.join(' and ')}, which ${names.length === 1 ? "isn’t" : "aren’t"} updated yet, so it waits too. Once ${names.length === 1 ? 'that one is' : 'those are'} updated, this one can be: ${names.length === 1 ? 'its own line says' : 'their own lines say'} why` : '');
export const waitsWith = (by: readonly HeldBy[] | undefined): string => (by ?? []).map((x) => HELD[x.why](x.set)).join('. ');
/** #5896, DRAFT: the sets nobody updates any more that a merge changes, or ''. */
export const freesLine = (sets: readonly string[] | undefined): string => (sets?.length ? `Where ${sets.join(' or ')} used a variant this merges away, it shows the one that stays, since its updates are off or that variant is deprecated` : '');
/** #5896, DRAFT: the variants moved out of their set that a merge changes, or ''. Said before anyone confirms, and after. */
export const looseLine = (names: readonly string[] | undefined, done = false): string => {
  const l = names ?? [], more = l.length - DIFFERENCE_LINES, one = l.length === 1;
  if (!l.length) return '';
  const who = `${n(l.length, 'component')} moved out of a set (${l.slice(0, DIFFERENCE_LINES).map((x) => `"${x}"`).join(', ')}${more > 0 ? ` and ${more} more` : ''})`;
  return done ? `Its update changed ${who}: a variant ${one ? 'it nests' : 'they nest'} was merged away, so ${one ? 'it shows' : 'they show'} the one that stays`
    : `Its update changes ${who}: a variant ${one ? 'it nests' : 'they nest'} is merged away, so ${one ? 'it' : 'they'} will show the one that stays. To keep ${one ? 'it as it is' : 'them as they are'}, detach that instance first`;
};
/** What a merge changes beside its own set, as sentences. */
export const changesLine = (x: { frees?: readonly string[]; loose?: readonly string[] }, done = false): string => [freesLine(x.frees), looseLine(x.loose, done)].filter(Boolean).join('. ');
/** #5896: each of these is said whenever it is true, never one in place of another: Overwrite in the same run ends a wait, and the changes
 *  behind it then happen. A set only Theme blocks goes on once Theme has run, so it says them too. */
const goesOn = (p: Pick<SetPreview, 'blockers' | 'updatesOff' | 'themeBlocked'>): boolean => (!p.blockers.length || !!p.themeBlocked) && !p.updatesOff;
/** Why the set waits and what its merge changes, on its row and in the check, before anyone confirms. */
const mergeNotes = (p: SetPreview): string[] => [waitSentence(p), goesOn(p) && changesLine(p) ? `${changesLine(p)}.` : ''].filter(Boolean);
const waitSentence = (p: SetPreview): string => {
  const why = goesOn(p) ? [uncheckedLine(p), waitsFor(p.merges), waitsWith(p.heldBy), needsLine(p.needs), staysFor(p.stay)].filter(Boolean).join('. ') : '';
  return why && `This set won’t update as it is. ${why}.`;
};
/** #6823: the row's wait that Overwrite ends, as its sentence reads, and the sets that must have Overwrite chosen for it to
 *  (`overwriteNeeds`). None where anything else holds it, or holds a set it waits for. */
const overwriteEnds = (p: SetPreview, def: string, run: readonly SetPreview[]): CheckedSet['overwriteEnds'] => {
  const line = waitSentence(p), needs = line ? overwriteNeeds(p, def, run, new Set()) : null;
  // #7098: Accept as baseline ends it too where the variants with no record are all it waits for.
  const alone = `This set won’t update as it is. ${uncheckedLine(p)}.` === line, stuck = stuckIn(p);
  return needs?.length ? { line, needs: [...new Set(needs)], ...(alone ? stuck ? { stuck } : { accept: true as const } : {}) } : undefined;
};
/** This set for its own variants, each set it waits for, and what each of those needs in turn, through `run`. `null` where
 *  Overwrite can't end it: another reason along the way, a placed instance that can't go with the merge (`stay`, #6851), or
 *  a set `run` doesn't hold. */
const overwriteNeeds = (p: SetPreview, def: string, run: readonly SetPreview[], seen: Set<SetPreview>): string[] | null => {
  seen.add(p);
  if (p.stay?.length) return null;
  const needs = waitsFor(p.merges) || uncheckedIn(p).length ? [def] : [];
  for (const name of p.needs ?? []) {
    const q = run.find((s) => s.set === name);
    const further = !q || !goesOn(q) ? null : seen.has(q) ? [] : overwriteNeeds(q, name, run, seen);
    if (!further) return null;
    needs.push(...further);
  }
  for (const x of p.heldBy ?? []) {
    const q = run.find((s) => s.set === x.set);
    if (x.why !== 'edited' || !q || !goesOn(q)) return null;
    const further = seen.has(q) ? [] : overwriteNeeds(q, x.set, run, seen);
    if (!further) return null;
    needs.push(x.set, ...further);
  }
  return needs;
};

/** DRAFT wording for the owner (#2803, Q379 A): the furniture an update draws, in the line's "N to …" form, and as done.
 *  What is left over to clear is named only when nothing is drawn: a redraw clears the old instances anyway. */
export const furnitureParts = (d: FurnitureDue | undefined, draw: string, clear: string): string[] => {
  if (!d) return [];
  const parts = [d.labels ? `${n(d.labels, 'canvas label')} ${draw}` : '', d.backdrops ? `${n(d.backdrops, 'backdrop')} ${draw}` : '', d.panels ? `${n(d.panels, 'usage sheet')} ${draw}` : ''].filter(Boolean);
  // #6971: always said, beside a draw too: the pieces stay in the file. DRAFT wording for the owner.
  const hide = d.hide ? [`${n(d.hide, 'old canvas label or backdrop', 'old canvas labels or backdrops')} ${clear === 'to clear' ? 'to hide' : 'hidden'}`] : [];
  return [...(parts.length ? parts : d.clear ? [`${n(d.clear, 'canvas label or backdrop', 'canvas labels or backdrops')} ${clear}`] : []), ...hide];
};

/** #5629 — a combined set's old sets, as the check lists them and as the update did them. DRAFT wording. */
export const combineParts = (c: NonNullable<SetPreview['combine']>, move: string, mark: string): string[] => {
  const moves = c.reduce((k, x) => k + x.instances, 0);
  const left = (key: 'stay' | 'unbuilt' | 'own' | 'held' | 'refused', why: string): string => {
    const k = c.reduce((sum, x) => sum + (x[key] ?? 0), 0);
    return k ? `${n(k, 'placed instance')} left on ${c.find((x) => x[key])!.as}, ${why}` : '';
  };
  const unmarked = c.filter((x) => !x.marked && !x.refused);
  return [
    moves ? `${n(moves, 'placed instance')} of ${c.find((x) => x.instances)!.as} ${move}` : '',
    left('stay', 'whose variant was edited by hand'),
    left('unbuilt', 'whose variant Prism3 does not build for this brand now'),
    left('own', 'on a variant Prism3 did not build'),
    // #6846, DRAFT.
    left('held', 'with changes Prism3 can’t move'),
    left('refused', 'since Figma wouldn’t move every change; the next update tries again'),
    unmarked.length ? `${unmarked.map((x) => x.as).join(' and ')} kept, ${mark}` : '',
  ].filter(Boolean);
};

/** #5556 — the turned-off members nothing uses, which a chosen removal takes. */
export const removable = (p: Pick<SetPreview, 'sizesOff' | 'blockers' | 'updatesOff'>): SizeOff[] => (p.blockers.length || p.updatesOff ? [] : (p.sizesOff ?? []).filter((x) => !x.kept));
/** #5556 — each turned-off size that stays, with why, and each kept for the components that nest it. */
export const sizeLines = (p: SetPreview): string[] => (p.blockers.length || p.updatesOff || !p.sizesOff ? [] : [...keptSizeLines(p.set, p.sizesOff), ...Object.entries(p.sizesFor ?? {}).map(([size, by]) => SIZES_COPY.nested(p.set, size, by))]);

/** One set's dry run, as one line. */
export const previewLine = (p: SetPreview): string => {
  // #2956: a set whose updates are off is left as it is, whatever its plan says.
  if (p.updatesOff) return UPDATES_OFF_COPY.left(p.set);
  if (p.blockers.length) return `${p.set}: can’t be checked. ${p.blockers.join('; ')}.`;
  const c = p.counts;
  const parts = [
    c.update ? `${c.update} to update` : '',
    c.add ? `${c.add} to add` : '',
    c.drop ? `${c.drop} to mark deprecated` : '',
    // #5556: counted apart from the drops: to remove, and to keep because something uses it.
    ...sizeParts(p),
    p.restored ? `${p.restored.length} no longer deprecated` : '',
    c.rename ? `${c.rename} to rename` : '',
    // Approved by the owner, 2027-01-01 (#3392): members an axis the ledger merges collapses, removed once their placed
    // instances move onto the member they merge into.
    p.merges?.length ? `${p.merges.length} to merge into another variant, with its instances moved` : '',
    // DRAFT wording for the owner (#2188 Q173): the moves an update makes, in the line's "N to …" form.
    c.move ? `${c.move} to move` : '',
    editedIn(p) ? `${n(editedIn(p), 'variant')} edited by hand` : '',
    c.noBaseline - (c.earlierRecord ?? 0) ? `${c.noBaseline - (c.earlierRecord ?? 0)} with no record of how Prism3 built ${c.noBaseline - (c.earlierRecord ?? 0) === 1 ? 'it' : 'them'}` : '',
    // The owner's wording (2026-10-09): a record from an earlier format is named as one, not as a missing record.
    c.earlierRecord ? `${c.earlierRecord} recorded by an earlier plugin version, read as having no record of how Prism3 built ${c.earlierRecord === 1 ? 'it' : 'them'}` : '',
    c.unstamped ? `${c.unstamped} not built by Prism3` : '',
  ].filter(Boolean);
  if (propChanges(p)) parts.push(n(propChanges(p), 'property change'));
  if (p.combine) parts.push(...combineParts(p.combine, 'to move here', 'to mark deprecated'));
  // DRAFT wording for the owner (#2865): the description an update rewrites from the def's summary.
  if (p.description) parts.push(p.description.nodes > 1 ? `${p.description.nodes} descriptions to update` : 'description to update');
  parts.push(...furnitureParts(p.furniture, 'to draw', 'to clear'));
  // DRAFT (#2464): the members not built by Prism3 stay counted on a set that reads up to date, as on any other.
  const own = c.unstamped ? ` ${c.unstamped} not built by Prism3, left as ${c.unstamped === 1 ? 'it is' : 'they are'}.` : '';
  // DRAFT (#2476, owner decision Q191 2B): on a set with no changes, the members Adopt could claim are named as such.
  const k = p.adoptable.length;
  const adopt = k ? ` Adopt can claim ${k === c.unstamped ? (k === 1 ? 'it' : 'them') : `${k} of them`}.` : '';
  if (upToDate(p)) return `${p.set}: up to date (${n(c.members, 'variant')}).${own}`;
  if (noChanges(p)) return `${p.set}: no changes (${n(c.members, 'variant')}).${own}${adopt}`;
  // Wording approved, Q246 A (#2542, Q245.2 A): the whole set moves on its page.
  const setMove = p.setMove ? ' The set moves to its place on the page.' : '';
  // DRAFT wording for the owner (#2759): the set is renamed in place from its earlier name.
  const setRename = p.setRename ? ` Renamed from ${p.setRename.from}.` : '';
  return parts.length ? `${p.set}: ${n(c.members, 'variant')}. ${parts.join(', ')}.${setMove}${setRename}` : `${p.set}: ${n(c.members, 'variant')}.${setMove}${setRename}`;
};

/** #2831 — what a set's update breaks for library consumers, from what its dry run lists. Empty for a set that is not
 *  published (nothing reaches another file), and for a set the update refuses (it changes nothing). `afterTheme` (#7086), for a set
 *  only Theme blocks: what it breaks once Theme has run, in a run that goes on to update it. A replacement of
 *  the member itself is left out: the update refuses that member, so it is not replaced. The replacements are read from
 *  `replacedLayers` (#3025), uncapped and only on members the update acts on, never from the capped `replacements`. */
export const breakingOf = (p: SetPreview, afterTheme = false): Breaking[] => {
  if (!isPublished(p.publish) || (p.blockers.length && !afterTheme)) return [];
  const hidden = (name: string): boolean => name.startsWith('_') || name.startsWith('.');
  return [
    ...(p.setRename && hidden(p.setRename.to) && !hidden(p.setRename.from) ? [{ kind: 'private' as const, ...p.setRename }] : []),
    // The set-wide changes first, so the capped lines name them before the per-member ones.
    ...p.properties.remove.map((x) => ({ kind: 'property' as const, name: x.name, change: 'removed' as const })),
    ...p.properties.retype.map((x) => ({ kind: 'property' as const, name: x.name, change: 'retyped' as const, from: x.from, to: x.to })),
    ...p.drops.map((member) => ({ kind: 'drop' as const, member })),
    ...(p.combine ?? []).filter((x) => !x.marked).map((x) => ({ kind: 'drop' as const, member: x.as })),
    ...(p.merges ?? []).map(({ member, into }) => ({ kind: 'merge' as const, member, into })),
    ...(p.replacedLayers ?? []).filter((r) => r.path !== '.').map((r) => ({ kind: 'replace' as const, ...r })),
    ...removedLayers(p),
  ];
};

/** The parent of a layer path, `.` for the member itself. */
const parentOf = (path: string): string => (path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '.');
/** #2864 — the layers an update removes from members (`SetPreview.removedLayers`), one entry per layer path, each with
 *  the layers the plan adds under the same parent: a removed layer and an added one under one parent read as a rename
 *  the ledger does not declare. A layer moved into an inserted frame is a move (`MOVES`), not a removal, so it is not
 *  here; nor is one on a member the update skips for a layer added by hand. */
const removedLayers = (p: SetPreview): Breaking[] => {
  const added = p.changes.filter((c) => c.field === 'children' && c.from.startsWith('ABSENT') && c.to === 'present').map((c) => c.part);
  return (p.removedLayers ?? []).map(({ path, members }) => {
    const beside = [...new Set(added.filter((a) => parentOf(a) === parentOf(path)))].map((a) => a.slice(a.lastIndexOf('/') + 1));
    return { kind: 'layer' as const, path, members, ...(beside.length ? { added: beside } : {}) };
  });
};

/** #3711 (Q-UF1 A): whether a change breaks files that use the library, the word "breaks" reserved for these: a property
 *  removed or retyped, a layer replaced or removed. A member retired (kept and marked deprecated) and a set renamed out
 *  of the library affect those files without breaking them, and are named by what they do. */
export const breaksConsumers = (b: Breaking): boolean => b.kind === 'property' || b.kind === 'replace' || b.kind === 'layer' || b.kind === 'merge' || b.kind === 'size';

/** One change that affects files using the library, as a line. DRAFT wording for the owner (#2831, #3711 Q-UF1 A), except
 *  the removed layer's line (approved by the owner, 2027-01-01). */
export const breakingLine = (set: string, b: Breaking): string =>
  b.kind === 'drop' ? `${set} · ${b.member} · retired — its instances in files that use this library keep working and show as deprecated.`
    : b.kind === 'size' ? `${set} · ${SIZES_COPY.done(b.members)} — breaks files that use this library: their instances of them stop updating.`
    : b.kind === 'merge' ? `${set} · ${b.member} · merged into ${b.into} and removed — breaks files that use this library: their instances of it stop updating until swapped to ${b.into}.`
    : b.kind === 'replace' ? `${set} · ${b.member} / ${b.path} · replaced, not updated in place (${b.reason}) — breaks files that use this library: overrides on it are lost.`
      : b.kind === 'private' ? `${set} · renamed ${b.from} → ${b.to} — a name starting with _ or . is not published, so the set leaves the library.`
        : b.kind === 'layer' ? `${set} · ${b.path} · removed from ${n(b.members, 'variant')} — breaks files that use this library: overrides on it are lost.`
          : b.change === 'removed' ? `${set} · property ${b.name} · removed — breaks files that use this library: overrides of it are dropped.`
            : `${set} · property ${b.name} · ${b.from} → ${b.to} — breaks files that use this library: overrides of it are dropped.`;

/** How many changes, and how many of them break those files, as the clause after a count (#3711 Q-UF1 A). */
const affects = (total: number): string => `${n(total, 'change')} ${total === 1 ? 'affects' : 'affect'} files that use this library`;
const ofThemBreak = (total: number, broken: number): string => (!broken ? '' : broken === total ? (total === 1 ? ' and breaks them' : ' and break them') : `, ${broken} ${broken === 1 ? 'breaks' : 'break'} them`);

/** #2831 — a published set's changes that affect files using the library, as one line for Update file's checklist,
 *  beside the set: how many, then each kind by its real effect. Empty when there are none. DRAFT wording (the retired, merged and removed-layer sentences approved by the owner, 2027-01-01) for the owner
 *  (#3711 Q-UF1 A); `set` is the set's name, as the line names its retired members. */
export const breakingSummary = (breaking: readonly Breaking[] | undefined, set = ''): string => {
  if (!breaking?.length) return '';
  const k = (kind: Breaking['kind']): number => breaking.filter((b) => b.kind === kind).length;
  const props = breaking.filter((b): b is Extract<Breaking, { kind: 'property' }> => b.kind === 'property');
  const layers = breaking.filter((b): b is Extract<Breaking, { kind: 'layer' }> => b.kind === 'layer');
  // A replacement is listed per member; the checklist counts the layers.
  const replaced = new Set(breaking.flatMap((b) => (b.kind === 'replace' ? [b.path] : []))).size;
  const name = set ? `${set} ` : '';
  const sentences = [
    k('private') ? `${set || 'The set'} is renamed to a name Figma does not publish, so it leaves the library.` : '',
    k('drop') ? `${k('drop')} ${name}${k('drop') === 1 ? 'variant' : 'variants'} retired. ${k('drop') === 1 ? 'Its instances keep' : 'Their instances keep'} working and show as deprecated.` : '',
    k('merge') ? `${n(k('merge'), 'variant')} merged into another and removed, which breaks those files: ${k('merge') === 1 ? 'its instances stop' : 'their instances stop'} updating until swapped.` : '',
    props.length ? `${n(props.length, 'property', 'properties')} removed or retyped, which breaks those files: overrides of ${props.length === 1 ? 'it' : 'them'} are dropped.` : '',
    replaced ? `${n(replaced, 'layer')} replaced, not updated in place, which breaks those files: overrides on ${replaced === 1 ? 'it' : 'them'} are lost.` : '',
    layers.length ? `${n(layers.length, 'layer')} removed, which breaks those files: overrides on ${layers.length === 1 ? 'it' : 'them'} are lost.` : '',
  ].filter(Boolean);
  return `${affects(breaking.length)}: ${sentences.join(' ')}`;
};

/** THE SECTION FOR CHANGES THAT AFFECT FILES USING THE LIBRARY (#2831), for the dry run (`made` false) and the apply
 *  (`made` true): a head line counting the changes and those that break, then each set's changes named, capped as its
 *  differences are. Empty when there are none. DRAFT wording for the owner (#3711 Q-UF1 A). */
export const breakingSection = (sets: readonly { set: string; breaking?: Breaking[] }[], made: boolean): string[] => {
  const hit = sets.filter((x) => x.breaking?.length);
  const total = hit.reduce((k, x) => k + x.breaking!.length, 0);
  if (!total) return [];
  const broken = hit.reduce((k, x) => k + x.breaking!.filter(breaksConsumers).length, 0);
  return [
    `Files that use this library: ${n(total, 'change')} ${made ? 'made ' : ''}in ${n(hit.length, 'published set')}${broken ? `, ${broken} of them breaking` : ''}, passed on at the next library publish.`,
    ...hit.flatMap((x) => consumerLines(x.set, x.breaking!)),
  ];
};
/** One set's changes that affect files using the library, each named (`breakingLine`), capped as its differences are,
 *  then one line counting the rest. The section's lines for the set, and the lines Update file's callout names before
 *  the run (#3711 Q-UF2 A). */
export const consumerLines = (set: string, breaking: readonly Breaking[]): string[] => [
  ...breaking.slice(0, DIFFERENCE_LINES).map((b) => breakingLine(set, b)),
  ...(breaking.length > DIFFERENCE_LINES ? [`${set}: ${breaking.length - DIFFERENCE_LINES} more changes not listed.`] : []),
];
/** The headline's clause for changes that affect files using the library (#2831), or empty. DRAFT wording for the
 *  owner (#3711 Q-UF1 A): "breaks" only when some of them do. */
export const breakingClause = (sets: readonly { breaking?: Breaking[] }[]): string => {
  const total = sets.reduce((k, x) => k + (x.breaking?.length ?? 0), 0);
  const broken = sets.reduce((k, x) => k + (x.breaking?.filter(breaksConsumers).length ?? 0), 0);
  return total ? ` · ${affects(total)}${ofThemBreak(total, broken)}` : '';
};

/** Owner-approved wording (#2568, the Q211/Q246 family; Q264 A): the component pages out of alphabetical order, named
 *  as the page list shows them less the `↳ `. Empty when none. */
export const pagesLine = (pages: readonly string[] | undefined): string =>
  pages?.length ? `Component pages: ${pages.length} to reorder (${pages.map(stripNestPrefix).join(', ')}).` : '';

/** DRAFT wording for the owner (#6692): the pages whose canvas goes from white to #F7F7F7, before and after the run, and any
 *  Figma refused. Empty when none. */
export const canvasLine = (pages: readonly string[] | undefined, done: boolean): string =>
  pages?.length ? `Page canvas: ${pages.length} ${done ? 'set' : 'to set'} to #F7F7F7 (${pages.map(stripNestPrefix).join(', ')}).` : '';
export const canvasRefusedLine = (pages: readonly string[] | undefined): string =>
  pages?.length ? `Page canvas: Figma refused the change on ${pages.map(stripNestPrefix).join(', ')}. Run Update file again.` : '';

/** The colour variables out of canonical order (#2860), named as the variables panel shows them: the name under its
 *  `<root>/color/`. A report only; the plugin cannot move a variable, so it says what to drag. Empty when none.
 *  DRAFT wording, not owner-approved. */
const VARIABLES_NAMED = 5;
export const variablesLine = (variables: readonly string[] | undefined): string => {
  if (!variables?.length) return '';
  const shown = variables.slice(0, VARIABLES_NAMED).map((v) => v.replace(/^[^/]+\/color\//, ''));
  const more = variables.length > VARIABLES_NAMED ? `, and ${variables.length - VARIABLES_NAMED} more` : '';
  return `Color variables: ${variables.length} out of order (${shown.join(', ')}${more}). Figma lets a plugin add variables but not move them, so drag these into place in the variables panel.`;
};

/** The icons that draw one shape (#3076, owner decision 2026-11-20 A): a report, never a blocker, so the line says what
 *  is built and asks for nothing. Empty when none. DRAFT wording, not owner-approved. */
const ICON_GROUPS_NAMED = 5;
export const iconDuplicatesLine = (groups: readonly (readonly string[])[] | undefined): string => {
  if (!groups?.length) return '';
  const list = (g: readonly string[]): string => (g.length === 2 ? `${g[0]} and ${g[1]}` : `${g.slice(0, -1).join(', ')} and ${g[g.length - 1]}`);
  const shown = groups.slice(0, ICON_GROUPS_NAMED).map(list);
  const more = groups.length > ICON_GROUPS_NAMED ? `; and ${groups.length - ICON_GROUPS_NAMED} more` : '';
  const what = groups.length === 1 ? `${shown[0]} draw the same shape` : `${groups.length} groups draw the same shape (${shown.join('; ')}${more})`;
  return `Icons: ${what}. Each is built as its own icon.`;
};

/** Whether the Cover page's furniture, the About frame (#2858) and the library cover (#2859), is the check's only work
 *  (owner decision Q498 B), read as the apply reads it: no set a confirm would write (a stamp-only set is a write), no
 *  set to move and no page to reorder. A set that can't be checked is refused by the confirm, so it adds no work. The
 *  apply then saves no named version, and the dry run says so. */
export const aboutOnly = (r: UpdatePreview): boolean =>
  (aboutIsWork(r.about) || coverIsWork(r.cover)) && !r.pages?.length && !r.canvas?.length && !r.pageMoves?.length && !r.tableMoves?.length && !r.blockHeaders?.length && r.sets.every((p) => p.blockers.length > 0 || (noChanges(p) && !p.counts.revisionUnknown));

/** The verdict for a dry run. `ok` is false only where a set could not be checked. `lines` is the Activity drawer's
 *  copy (#2177): one per set, then the closing lines, the same list `summary` is joined from. */
export const previewVerdict = (r: UpdatePreview, whatChanged: (sets: string[]) => string[] = whatChangedLines): { ok: boolean; headline: string; summary: string; lines: string[] } => {
  const changing = r.sets.filter((p) => !p.blockers.length && !noChanges(p)).length;
  const earlier = r.sets.filter((p) => !p.blockers.length).reduce((k, p) => k + p.counts.revisionUnknown, 0);
  // A set with members Adopt could claim has no changes but is not up to date (Q191 2B), so the headline is the
  // "no changes" one, the existing words.
  const claimable = r.sets.some((p) => !p.blockers.length && p.adoptable.length);
  const blocked = r.sets.filter((p) => p.blockers.length).length + r.refused.length;
  const reorder = r.pages?.length ?? 0;
  // #2989: the sets to move to their pages are work, as the page order is. Owner-approved wording (Q3 A, 2026-10-24).
  const relocate = r.pageMoves?.length ?? 0;
  // Owner-approved wording (#2568, Q264 A): pages to reorder and nothing else is its own headline.
  // DRAFT wording for the owner (#2858): the About frame as the only work reads as work, as the page order does.
  // DRAFT wording for the owner (#2859): the cover the same way, when the About frame is not also due.
  const about = aboutIsWork(r.about) ? `Would ${r.about!.state === 'stale' ? 'redraw' : 'draw'} ${ABOUT_NAME}`
    : coverIsWork(r.cover) ? `Would ${r.cover!.state === 'stale' ? 'update' : 'draw'} the ${COVER_NAME.toLowerCase()}` : '';
  // DRAFT wording for the owner (#3172): a block header to place, when no set moves.
  const headers = r.blockHeaders?.length ?? 0;
  const moveTo = relocate ? `Would move ${n(relocate, 'set')} to ${relocate === 1 ? 'its page' : 'their pages'}` : headers ? `Would place ${n(headers, 'section header')}` : '';
  // DRAFT wording for the owner (#6692): page canvases to set and no other page or set work.
  const paint = r.canvas?.length ? `Would recolor ${n(r.canvas.length, 'page')}` : '';
  const headline = r.sets.length + r.refused.length === 0 ? (reorder ? `Would reorder ${n(reorder, 'page')}` : moveTo || paint || about || 'No sets to check')
    : blocked ? `✗ ${n(blocked, 'set')} can’t be checked`
      : changing ? `Would change ${changing} of ${r.sets.length}` : reorder ? `Would reorder ${n(reorder, 'page')}` : moveTo ? moveTo : paint ? paint : about ? about
        : earlier || claimable ? '✓ No changes found' : '✓ All sets up to date';
  const lines = [
    // Each set's line, then each field it differs from its plan in, NAMED (#2295): where, what, the plan's value and
    // the file's. `changes` is grouped by part, field and both values, so one engine change over 432 members is one
    // line. A bare re-apply (no field moved) is not a difference and is left to the set's own line.
    ...r.sets.flatMap((p) => [previewLine(p), ...namedLines(p.set, p.changes.filter((c) => c.field !== 'stamp').map((c) => ({ part: c.part, field: c.field, plan: c.to, file: c.from, members: c.members }))),
      // #5466: the layers rebuilt with a new id, named.
      ...(rebuiltLine(p) ? [`${p.set} · ${rebuiltLine(p)}`] : []),
      // #5895: the properties removed, and the ones kept.
      ...propertyNotes(p).map((l) => `${p.set} · ${l}.`),
      // #5891: the members an unfinished update was part-way through.
      ...(partWayLine(p) ? [`${p.set} · ${partWayLine(p)}`] : []),
      ...mergeNotes(p).map((l) => `${p.set} · ${l}`),
      // #2649: the rows moving into the slot, every placed instance named with what moves and what can't carry over.
      ...(p.slotMigration && !p.blockers.length ? migrationLines(p.set, p.slotMigration) : []),
      // #3225: the slot text moving into its property, every carried instance named.
      ...(p.slotTextMigration && !p.blockers.length ? slotTextLines(p.set, p.slotTextMigration) : []),
      // #5094: a nested instance's text moving onto the set's own property, every carried instance named.
      ...(p.nestTextCarry && !p.blockers.length ? nestTextLines(p.nestTextCarry) : []),
      // #3796 review B2: a kept carry this version can't read, named once per set.
      ...(p.carryUnreadable?.length ? [unreadableLine(p.set)] : []),
      // #2865: the description's change, named, and one a designer changed, kept.
      ...descriptionLines(p), ...sizeLines(p)]),
    // #5556: said before anything is removed: what the check cannot see, and where the removal is asked for.
    ...(r.sets.some((p) => removable(p).length) ? [SIZES_COPY.otherFiles, SIZES_COPY.how] : []),
    // #6414: a set that moves along to make room, in the words a set the run was asked about uses (Q246 A).
    ...(r.rides ?? []).map((x) => `${x.set}: the set moves to its place on the page.`),
    // #2831: what the update breaks for library consumers, in its own section.
    ...breakingSection(r.sets, false),
    ...r.refused.map((x) => `${x.def}: can’t be checked. ${x.reason}.`),
    pagesLine(r.pages),
    canvasLine(r.canvas, false),
    pageMovesLine([...(r.pageMoves ?? []), ...(r.tableMoves ?? [])], false),
    ...blockHeadersLines(r.blockHeaders, false),
    coverDueLine(r.cover),
    aboutDueLine(r.about),
    aboutOnly(r) ? coverPageOnlyLine({ about: aboutIsWork(r.about), cover: coverIsWork(r.cover) }, false) : '',
    variablesLine(r.variables),
    iconDuplicatesLine(r.iconDuplicates),
    r.missing.length ? `Not in this file: ${r.missing.join(', ')}. Build them first, then run Update file again.` : '',
    earlier ? `${earlier} built by an earlier plugin. Update ${earlier === 1 ? 'it to bring it' : 'them to bring them'} current.` : '',
    // Wording approved, Q246 A (#2542, Q245.2 A).
    setsMoving(r) ? `${n(setsMoving(r), 'set')} to move, so the sets on each page sit as a new build spaces them.` : '',
    // #2650: the version's breaking and new Figma items for the sets this check would change. A set is named by its
    // def id (`locate`), the key the release notes use.
    ...whatChanged(r.sets.filter((p) => !p.blockers.length && !noChanges(p)).map((p) => p.set)),
    'This was a check only. Nothing in the file changed.',
  ].filter(Boolean);
  return { ok: blocked === 0, headline: `${headline}${breakingClause(r.sets)}`, summary: lines.join('\n'), lines };
};

/** The verdict for a capture. `lines`, as for the dry run: one per set, the list `summary` is joined from. */
export const captureVerdictText = (r: CaptureResult): { ok: boolean; headline: string; summary: string; lines: string[] } => {
  const recorded = r.sets.reduce((k, x) => k + x.recorded, 0);
  const lines = [
    ...r.sets.flatMap((x) => {
      const why = [...new Set(x.skipped.map((s) => s.reason))];
      const head = x.skipped.length
        ? `${x.set}: ${n(x.recorded, 'variant')} recorded, ${x.skipped.length} left as ${x.skipped.length === 1 ? 'it is' : 'they are'} (${why.slice(0, 3).join('; ')}${why.length > 3 ? '; …' : ''}).`
        : `${x.set}: ${n(x.recorded, 'variant')} recorded.`;
      // Each member left out because it differs from its plan, with what differs, NAMED (#2295).
      return [head, ...namedLines(x.set, x.skipped.flatMap((s) => (s.differences ?? []).map((d) => ({ ...d, part: d.part === '.' ? s.member : `${s.member} / ${d.part}` }))))];
    }),
    ...r.refused.map((x) => `${x.def}: not recorded. ${x.reason}.`),
    r.missing.length ? `Not in this file: ${r.missing.join(', ')}. Build them first, then run Update file again.` : '',
  ].filter(Boolean);
  return { ok: r.refused.length === 0, headline: r.sets.length ? `✓ ${recorded} recorded` : 'No sets to record', summary: lines.join('\n'), lines };
};

/** Three layers at most, by name, and how many more. */
const layerWords = (l: readonly string[]): string => {
  const all = [...new Set(l.map((p) => (p === '.' ? 'the variant itself' : p === REACTIONS_PATH ? 'prototype links' : p.split('/').pop()!)))];
  return all.length > 3 ? `${all.slice(0, 3).join(', ')} and ${all.length - 3} more` : all.join(', ');
};
/** What an adopted variant holds that Prism3 doesn't draw, and what it lacks: an update keeps the one and adds the other (#7101). DRAFT. */
const adoptedLines = (set: string, l: readonly AdoptedDiffers[]): string[] => {
  const who = (x: readonly AdoptedDiffers[], one: string, many: string): string => (x.length === 1 ? `${variantWords(x[0]!.member)} ${one}` : `${x.length} of them ${many}`);
  const own = l.filter((x) => x.layers.length), bare = l.filter((x) => x.lacks?.length), gone = [...new Set(bare.flatMap((x) => x.lacks!))];
  return [
    ...(own.length ? [`${set}: ${who(own, 'differs', 'differ')} from what Prism3 draws (${layerWords(own.flatMap((x) => x.layers))}). Those layers count as hand edits: Update file keeps them unless you choose Use Prism3’s.`] : []),
    ...(bare.length ? [`${set}: ${who(bare, 'has', 'have')} no ${layerWords(gone)}. Update file adds ${gone.length === 1 ? 'it' : 'them'}.`] : []),
  ];
};
/** The verdict for Adopt (#2283). `lines`, as for the others: one per set, the list `summary` is joined from. */
export const adoptVerdictText = (r: AdoptResult): { ok: boolean; headline: string; summary: string; lines: string[] } => {
  const adopted = r.sets.reduce((k, x) => k + x.adopted, 0);
  const lines = [
    ...r.sets.map((x) => {
      const why = [...new Set(x.skipped.map((s) => s.reason))];
      return x.skipped.length
        ? `${x.set}: ${n(x.adopted, 'variant')} adopted, ${x.skipped.length} left as ${x.skipped.length === 1 ? 'it is' : 'they are'} (${why.join('; ')}).`
        : `${x.set}: ${n(x.adopted, 'variant')} adopted.`;
    }),
    // DRAFT (#7101).
    ...r.sets.flatMap((x) => adoptedLines(x.set, x.differs ?? [])),
    ...r.refused.map((x) => `${x.def}: not adopted. ${x.reason}.`),
    r.notOffered?.length ? `Adopt doesn’t apply to ${r.notOffered.join(', ')}. Hand-made ones are left as they are.` : '',
    r.missing.length ? `Not in this file: ${r.missing.join(', ')}. Build them first, then run Update file again.` : '',
    adopted ? `Run Update file to write Prism3's values to ${adopted === 1 ? 'it' : 'them'}.` : '',
  ].filter(Boolean);
  return { ok: r.refused.length === 0, headline: r.sets.length ? `✓ ${adopted} adopted` : 'No sets to adopt from', summary: lines.join('\n'), lines };
};
