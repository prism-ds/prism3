/**
 * THE "AS BUILT" BASELINE (#2265, owner decision Q85 A, §4 of the design note) — what each node of a set
 * member looked like when Prism3 last wrote it, so an in-place update can tell a hand edit from an
 * engine change.
 *
 * The member stamp says which PLAN wrote a member. It cannot say whether someone has edited the member
 * since: an edited member and an untouched one carry the same stamp. So each member also carries, under
 * `prism3/memberAsBuilt`, one short hash per node of what the node held right after the build.
 * The dry run reads the node again, hashes it the same way, and compares:
 *
 *   - equal: nobody changed it since Prism3 did, so an update may overwrite it.
 *   - different: someone did, so it is a hand edit, and the update reports it rather than overwriting.
 *
 * ── READ OFF THE NODE, NEVER OFF THE PLAN ────────────────────────────────────────────────────────────
 *
 * The baseline is a record of the HOST, written after the executor's own read-backs, so a value the host
 * refused or rounded is recorded as the host holds it. A baseline computed from the plan would agree with
 * any plan and see no hand edit at all: the dry run would compare the plan with itself. `docs/34` shape 11.
 *
 * ── WHAT THE HASH COVERS ─────────────────────────────────────────────────────────────────────────────
 *
 * What a designer can change and the executor writes: the node's type and its children's names in order;
 * its auto-layout modes and alignment; every bindable number as its BINDING when bound and as its value
 * when not; each paint as its bound variable or its rounded color; its text style, or its font settings
 * when it has none; its effect style, or its effects; its text, when no component property owns it; its
 * visibility and opacity; its component-property references; and, on an instance, which component it
 * instantiates and the property values it was given.
 *
 * A BINDING CONTRIBUTES ITS ID, NEVER ITS VALUE. That is what lets Apply Theme run between two dry runs
 * without every member reading as hand-edited: a theme change moves the variable's value, and the node
 * still holds the same binding.
 *
 * NOT COVERED, stated because the boundary is invisible from the call site: width, height, x and y when
 * unbound. Auto-layout derives them, so they move whenever text or a theme does. A designer who resizes a
 * fixed-size node by hand is not seen. An instance's children are not walked either: they belong to the
 * main component, and the main is a member of its own set with its own baseline.
 *
 * AND THE MEMBER'S PROTOTYPE REACTIONS (#2466), as one hash beside the nodes' (`Baseline.reactions`), each destination
 * named by the axes it differs from the member on, never by id (`reactions.ts`). A change to them is reported at
 * `REACTIONS_PATH`, as a hand edit like any other.
 *
 * AND THE ARTWORK (#2343 PR 2), as one hash per node that holds vectors (`Baseline.art`): the geometry of its VECTOR
 * children, in order. A designer who redraws a mark inside its main component (owner decision Q-B3 A: a brand may swap
 * a mark by editing it in Figma) changes paths that no node hash above reads, because `vectorPaths` is not in the
 * signature: the update would read the glyph as untouched and lay a fresh import over the drawing. With this hash the
 * redraw reads as a hand edit at the frame that holds the vectors, so the update keeps it and reports it (owner
 * decision Q1, keep and report), exactly as it keeps a recolor. Beside the node hashes rather than in them, for
 * `reactions`' reason: a record written before it existed makes no claim about artwork, and reads unchanged.
 *
 * AND WHAT THE HOST SET ON EACH INSTANCE (#3474), as one hash per instance beside the nodes' (`Baseline.own`): the
 * instance's signature cut to the fields its own entry in `InstanceNode.overrides` lists, plus which component it
 * instantiates. An instance reads every field it does not override through from its main, so the whole hash moved
 * whenever the nested component did: a property added to Focus Ring's set, or its stroke rebound, read as a hand edit
 * on every member that nests it. Where both records hold it, `baselineDiff` compares this hash in place of the node's.
 * Beside the node hashes for `reactions`' reason: the node hashes are unchanged, so `v` holds, and a record written
 * before it existed holds no `own` and is compared whole, as it always was. One limit stays: the main is named by name
 * (v3), so a RENAME of the nested component still moves the host's hash; the check reads it back through the rename ledger
 * (`withRenamedMains`).
 *
 * AND EACH NODE THAT HOLDS A BOUND PAINT, WITH THAT PAINT'S OPACITY LEFT OUT (#3527), as one hash per node beside the
 * nodes' (`Baseline.tint`). A bound paint's opacity is the host's, not the designer's: the executor stores the
 * variable's alpha there, and the host writes it again on a combine and whenever Apply Theme rewrites the variable. So
 * a theme that moved a `solid-tint` wash's step changed the opacity on every outline hover and pressed member, and the
 * whole hash read that as a hand edit: Keep then held those members on the old minimum width. It is the binding rule
 * above, kept for the one value the host derives from a binding. Where both records hold it, `baselineDiff` compares
 * this hash in place of the node's. Beside the node hashes for `reactions`' reason: the node hashes are unchanged, so
 * `v` holds, and a record written before it existed holds no `tint` and is compared whole, as it always was. One
 * limit: a designer who sets a bound paint's opacity by hand is not seen. `own` and `inst` leave it out the same way
 * (#4558), or a nested instance's overridden paint would read as hand-edited after the same theme change. A record
 * written before that holds the full opacity there, so such a paint below opacity 1 reads as edited against it.
 *
 * AND WHAT THE HOST SET ON EACH INSTANCE, ITS PROPERTIES READ AS ITS OWN (#4070), as one hash per instance beside the
 * nodes' (`Baseline.inst`). Written for a host whose `InstanceNode.overrides` lists `componentProperties` as ONE field, which real Figma never
 * names (#6900: `height` and `width` instead); there `held` below is what sees a property. On such a host `own` kept the whole
 * property list once the host set any value: every property the nested set defines, by its full name, with its current
 * value, defaults and all. A property added to the nested set, renamed there (List.Item's `text` → `label`, #3623,
 * renamed in place by Update) or given a new default moved the hash of every member that nests it, and each read as
 * hand-edited (36 on List, 2026-11-18). Here a property is named by its id (the `#…` suffix, which a rename keeps), a
 * variant entry is left out (`main` names the member), and an entry at the main's own default is left out, so only a
 * value set on the instance counts. Where both records hold it, `baselineDiff` compares this hash in place of `own`.
 * Beside the node hashes for `reactions`' reason: a record written before it existed holds no `inst` and is compared
 * as it was. Limits: a value set to what is the main's default reads as not set, and where the main's definitions
 * cannot be read (a library main), every entry is kept, as `own` keeps them.
 *
 * AND THE COLOR A SET GAVE THE WORDS INSIDE A COMPONENT IT NESTS (#3038), as one hash per instance beside the nodes'
 * (`Baseline.ink`): the paint of each text in it that `InstanceNode.overrides` lists as set there. The walk stops at an
 * instance, so a label somebody recolored on Banner's action read as untouched, and the update that writes Banner's ink
 * there would paint over it. Compared where both records hold the field, an instance with none included: Prism3's ink taken off
 * is an edit too. A record from before it is read by `editsOn` instead, which knows from the plan where Prism3 writes one.
 * Limit: a host that lists no overrides makes no claim.
 *
 * AND THE WORDS SET ON WHAT A NESTED COMPONENT ITSELF NESTS (#2781), as one hash per instance beside the nodes'
 * (`Baseline.words`): each text property set on an instance inside it, one at its own component's default left out. The same walk
 * stops above it, so "Low" typed over the label in Slider's minimum input read as untouched, and the update that writes "Minimum"
 * there would replace it. Compared, and read by `editsOn` for a record from before it, as `ink` is, with the same limit.
 *
 * AND WHAT IS SET ON A NESTED INSTANCE, READ BY VALUE (#6900), as one hash per instance beside the nodes' (`Baseline.held`). `own`,
 * `inst`, `ink` and `words` all start from `InstanceNode.overrides`, so what that list leaves out read as untouched: a number typed on
 * a step in the Steps set, and its line turned back on, were put back without a word. The list still says which fields to compare in
 * those, and here nothing asks it: each property that isn't at its component's default, and each field and layer that isn't as its
 * component has it, an icon's color and a component swapped inside it among them. A value the component hands down is the same in both, so an update of the
 * nested set moves none of this. Compared where both records hold it; `editsOn` reads a record from before it (`heldDoubt`).
 *
 * AND A SIZE SOMEBODY GAVE A MEMBER AND ACCEPTED (#4392, `Baseline.size`), for the sets in `KEEPS_SIZE` only. The node hashes leave
 * sizes out, since a theme change moves them, so a skeleton somebody resized in its set was put back without a word. `editsOn`
 * compares the size it stands at with the one its plan builds, so a record holds a size only where the two differ and that was
 * accepted.
 *
 * AND WHERE A LAYER OUT OF THE FLOW SITS (#6294, `Baseline.place`): a focus ring, a badge, a spinner, a pinned icon or bar, and an
 * icon set in a box with no auto layout. Per axis: its place, its size, its parent's size, the edge it is pinned to, and whether
 * the size is its own. NUMBERS, NOT A HASH, because a theme change resizes the parent and Figma then moves what is pinned in it, so
 * the check asks where the pin should have put the layer (`sameSpot`), never whether it is where it was. Compared where both records
 * hold the path, so a record from before it says nothing, and the first update of such a variant still puts a moved layer back.
 * Limits: a move of less than `DRIFT` on a layer pinned to the middle or the far edge, since Figma's own rounding can move those as far
 * (JOB 172 of #6142); of a pixel or less on one pinned to scale, and on any layer once its parent has changed size; and a layer in the flow.
 *
 * AND WHAT ELSE AN UPDATE PUTS BACK (#7099, `Baseline.settings`): a layer's blend mode, rotation, dashes, scrolling and truncation, by value, where it
 * isn't at Figma's default. `layer-settings.ts` says how a record from before it is read.
 *
 * AND WHICH OF ITS LAYERS HOLD AN EDIT A PERSON ACCEPTED (#6969, `Baseline.accepted`). Accept as baseline records the edit as built, so nothing
 * differs from then on, and the next update that wrote the variant overwrote it unsaid. The paths are kept beside the hashes, and an
 * update that is about to write the variant lists and keeps them (`recorded-edits.ts`). Overwrite takes them off.
 *
 * AND A SHORT HASH OF EACH FIELD OF EACH NODE (#5266), as one string per node beside the nodes' (`Baseline.fields`).
 * A diagnostic, never a verdict: nothing compares it to decide a hand edit, so it moves no member's state and no
 * preview hash. When the check does flag a node, `handEditCauses` reads which of that node's fields differ from the
 * record, and the check names them in the run log. #5266's false hand edits after a theme-only change could not be
 * reproduced off the host, and the node hashes alone cannot say which field moved; this lets the next occurrence name
 * its own cause. Each field is its index in `FIELD_KEYS` (two base-36 characters) and three hex characters of its
 * value's hash, so a node costs about five characters a field. `fv` versions `FIELD_KEYS`: a record whose `fv` differs
 * is read as holding no fields. Beside the node hashes for `reactions`' reason: `v` holds.
 *
 * AN EARLIER RECORD, UPGRADED WHERE IT IS PROVABLY UNEDITED (#5389). A record holds `own`, `tint`, `inst` and `fields`
 * only from the build that wrote it, and nothing ever added them later: a restamp left the record as it was, and an
 * update kept the old hash on every node it kept. So a member recorded before #3474 compared every node whole forever,
 * and a theme that moved a wash's opacity, or a nested set rewritten under it, read as a hand edit on every run.
 * `upgradeRecord` replaces, path by path, an earlier path with the host's hashes now, where the node is PROVEN to be
 * as recorded: the comparison the check makes passes, or the whole hash is reproduced with only the node's bound
 * paints' opacities changed (`tintProven`: each at 0 to 1 in 0.01 steps, two paints at most). Any other path keeps its
 * record exactly, so it stays flagged: never upgraded on a guess. An instance whose MAIN has already moved cannot be
 * proven from a whole hash (the record holds no copy of what the main handed it), so it stays flagged too; it is
 * upgraded before that happens instead, by the update's own pass before its first write (`update-apply.ts`), while
 * its whole hash still matches. The check reads a record through `upgradeRecord` and writes nothing; only a write path
 * (Update, capture-baseline) stores the result (`writeUpgrade`). The search widens a 32-bit hash's chance of a false
 * match on a searched node to about one in 400,000: the price of reading a theme's opacity as the host's.
 * WHAT AN UPGRADE COULD NOT PROVE STAYS SAID (#4100), in `Baseline.unproven`: each path that gained an artwork hash its
 * record never held, or whose whole hash moved. An update may take those as Prism3's; the icon delete may not, and
 * without the list a redraw it kept would read as unedited once any update had upgraded the record. Nothing else reads
 * it, and a member written again gets a new record without it.
 *
 * `v` is the format's version. A change to what is hashed changes every hash, so it raises `v`, and a
 * dry run that reads an older `v` reports the member as having no baseline rather than as hand-edited.
 *
 * `id` IS THE NODE THE RECORD WAS WRITTEN ON (v2, #2300). Figma's Duplicate copies a member's shared plugin
 * data, stamp and record included, so a designer's copy carried a Prism3 stamp and read as Prism3's own: off
 * the plan, a drop, and an update would mark it deprecated. A copy's record names the node it was copied FROM.
 * The dry run reads a member as a copy when its record names ANOTHER member of the set, never merely when the
 * id differs, because the host has been measured reassigning member ids after set-level operations (#1473,
 * #1516); a genuine member whose id moved names no other member. v1 records carry no id, so they read as no
 * record, and `capture-baseline` records them again.
 */
import { COMPONENT_RENAMES, coordKey, coordPairs, currentDefId, formerDefIds, keptAxisValue, renameCoordinate, sourceIdOf, type ComponentRename } from '@prism3/engine';
import { brandIconNames, componentDefs, figmaAnatomyMembers, layerPart, planComponentName } from '@prism3/engine/components';
import { NS } from './persist-figma';
import { isCombined, takesInk } from './icon-shapes';
import { OF_STYLE, settingsMoved, settingsOf, type Settings } from './layer-settings';
import { REACTIONS_PATH, readReactions, reactionsSignature, type ReadReaction } from './reactions';

export const BASELINE_KEY = 'memberAsBuilt';
/** A member an update is part-way through (#2265 PR 2): written before its first write, cleared after its stamp.
 *  Its value is the JSON list of the paths the update kept as hand edits. A dry run that finds it reads the
 *  member's other differences from its record as the update's own writes, not as hand edits, so a run that
 *  stopped part-way finishes when it is run again instead of keeping its own changes. */
export const UPDATING_KEY = 'memberUpdating';
/**
 * HOW AN UPDATE LEFT A MEMBER IT HASN'T FINISHED (#5891), in the as-built record's own form. The mark above says an update
 * is part-way through, so every difference from the as-built record read as the update's own, a designer's later edit
 * included, and the next run overwrote it. A later difference from THIS record is somebody's edit.
 *
 * It is written twice: before the build's pass, once the set's own writes are in, for a close; and after a run that ends
 * with members unfinished, for a stop. In between, the build writes to a member and the record no longer describes it. The
 * build puts its own mark on each member before its first write there, so the two are told apart by the mark: this one's
 * JSON starts with a space, which every reader's parse ignores, and the build's doesn't. No space, no trust in the record.
 */
export const LEFT_KEY = 'memberLeftAt';
/** A MEMBER WHOSE RECORD PROVES NOTHING (#4100): Prism3 recorded it as it stood, so the record can hold a person's edit as
 *  built. Written before that record is: by `capture-baseline`, by an update of the icons (`holdUnproven`), and, for the
 *  sizes a brand turns off (#5556), by an update that accepts a hand edit as baseline or writes a member with no record, and by Adopt. A key of its own, never
 *  in the record, because the executor writes a new record on each member it updates. Only the two deletes read it, the
 *  icons' and the sizes', and nothing takes it off. */
export const UNPROVEN_KEY = 'memberUnproven';
export const markUnproven = (node: unknown): void => {
  const n = node as DataNode;
  if (!n.getSharedPluginData?.(NS, UNPROVEN_KEY)) n.setSharedPluginData?.(NS, UNPROVEN_KEY, '1');
};
/** 3 (#2379 review): an instance's main and a node's text or effect style are hashed by NAME, never by key. A file
 *  Figma duplicates gives its components and styles new keys, so a v2 record read every instance and styled text in a
 *  copy as a hand edit. A record in another `v` is not read at all (`readBaseline`): the member has no record. */
export const BASELINE_V = 3;

/** A node as the snapshot holds it: plain data, read once, so the hash and the read-back both read the
 *  same values, and nothing reads a getter Figma forbids under `documentAccess: dynamic-page`. `reactions` is on
 *  the member root only (#2466): its own prototype reactions, each destination resolved against its siblings. */
export type SnapNode = Record<string, unknown> & { name: string; type: string; layer?: string; children?: SnapNode[]; reactions?: ReadReaction[]; settings?: Settings;
  /** #5890: where it was read, for `run-edits.ts` alone. Non-enumerable, and only on a snapshot asked for it. */ at?: SnapAt };
/** The node, its id, what it holds (the parts of a box; of an instance, the ids of its main's layers), and the fields a
 *  build writes that no record holds. */
type SnapAt = { id: string; live: unknown; kids: string[]; extra: unknown[]; /** #7099: what else a text style takes over, on a text with none (`OF_STYLE`). */ typed: unknown[]; moves?: string; art?: Art; spot?: Spot };
/** Where a layer out of the flow is on each axis: its place, its size, its parent's size, what it is pinned to, and whether the
 *  size is its own (#6294): not a variable's, not a hug or a fill, and not one an instance only takes from its component. */
export type Spot = { at: number; size: number; box: number; pin: string; own: boolean }[];
/** The same as a record holds it. */
type Placed = [at: number, size: number, box: number, pin: string, own: 0 | 1][];
/** The drawing of the vectors a layer holds, as `artworkSignature` reads it, and the size of the layer, since they scale with it. */
export type Art = { paths: string; w: number; h: number };
/** #5890: paths a person changed while an update ran, as the record spells them. */
export type Edits = { changed: Set<string>; added: Set<string>; removed: Set<string> };

/** The record stored on a member. `id` is the node it was written on (v2); absent only on a record computed from a
 *  snapshot rather than written to a node. `reactions` (#2466) is the hash of the member's own prototype reactions,
 *  beside the node hashes rather than in the root's, so a record written before reactions existed hashes every node
 *  as it did and reads unchanged: a record without the field makes no claim about reactions either way, and the
 *  same `v` reads both. Absent too where the host has no reactions to read. */
export type Baseline = { v: number; id?: string; nodes: Record<string, string>; reactions?: string; art?: Record<string, string>; own?: Record<string, string>; tint?: Record<string, string>; inst?: Record<string, string>; fields?: Record<string, string>; fv?: number; unproven?: string[]; ink?: Record<string, string>; words?: Record<string, string>; held?: Record<string, string>; size?: Size; place?: Record<string, Placed>;
  /** #7099: by path, the settings a layer has away from Figma's default. A layer with none isn't listed; a record with no `settings` is from before it. */ settings?: Record<string, Settings>;
  /** #7096: by path, the combined shapes of an icon that has any. A record from before says nothing of them, so it reads as it did. */ shapes?: Record<string, Shape[]>;
  /** #6921: by path, whether an auto-layout box counts its strokes in its layout, `1` or `0`. Read off a snapshot for every box, and recorded only where a person accepted it (`strokes-in.ts`). */ strokesIn?: Record<string, string>;
  /** #6968: an update saw a person's change here and left the record as it was, so its links' names are read as written. */ asNamed?: 1;
  /** #6969: the paths whose edit a person accepted, recorded above as built. An update that writes the variant keeps them (`recorded-edits.ts`). */ accepted?: string[];
  /** #5648: read off a snapshot, never recorded (`instTwin`). */ instTwin?: Record<string, string>;
  /** #6900: as `instTwin`, asked for only where the two differ (`sizedTwins`). */ instSized?: (p: string, moved: string[] | null) => string[];
  /** #6864: nor is this: a layer's hashes with each sizing mode that says nothing the other way (`filledModes`). */ filled?: Record<string, Hashes[]> };

/** A member's own width and height (#4392): `null` where that side hugs, or a variable sets it, so nobody's hand did. */
export type Size = readonly [number | null, number | null];
const sizeOf = (n: SnapNode): Size => {
  const down = n.layoutMode === 'VERTICAL', bound = (n.boundVariables ?? {}) as Record<string, unknown>;
  const at = (k: 'width' | 'height', mode: unknown): number | null => (mode === 'FIXED' && !bound[k] && typeof n[k] === 'number' ? round(n[k]) as number : null);
  return [at('width', down ? n.counterAxisSizingMode : n.primaryAxisSizingMode), at('height', down ? n.primaryAxisSizingMode : n.counterAxisSizingMode)];
};
/** #6294: the spot of a layer its parent doesn't lay out, or `undefined`. `main` is an instance's component, where it was read. */
export const spotOf = (n: Record<string, unknown>, up: Record<string, unknown> | null | undefined, main?: Record<string, unknown> | null): Spot | undefined => {
  if (n.layoutPositioning !== 'ABSOLUTE' && !(n.type === 'INSTANCE' && up && (up.layoutMode ?? 'NONE') === 'NONE')) return undefined;
  const pins = (n.constraints ?? {}) as { horizontal?: string; vertical?: string }, bound = (n.boundVariables ?? {}) as Record<string, unknown>;
  return ([['x', 'width', pins.horizontal, n.layoutSizingHorizontal], ['y', 'height', pins.vertical, n.layoutSizingVertical]] as const).map(([k, side, pin = 'MIN', sizing]) => {
    const size = Number(n[side]);
    const follows = !!bound[side] || sizing === 'HUG' || sizing === 'FILL' || (n.type === 'INSTANCE' && !(main && Math.abs(Number(main[side]) - size) > 0.5));
    // A layer that follows both edges, or scales, was given its size there, whatever its component's is now.
    return { at: Number(n[k]), size, box: Number(up?.[side]), pin, own: !bound[side] && (pin === 'STRETCH' || pin === 'SCALE' || !follows) };
  });
};
/**
 * THE SAME SPOT. A layer pinned to the middle or the far edge moves by itself when its parent changes size, which Prism3's own
 * writes do (a padding, a text style), and a theme. So it is where it was, or where Figma puts it: `d` is how far its parent grew, and
 * `own` how far it did, which moves it too where Figma holds its far edge. FIGMA PUTS IT ON A WHOLE PIXEL (JOB 172 of #6142: a spinner
 * due at 26.5 stood at 27), so where either grew, up to a pixel is Figma's: half for where it was, half for where it is.
 * `recorded` (#6294): `a` is a record, and a theme can have changed the parent's size any number of times since, back to where it was
 * included. EACH CHANGE CAN LEAVE HALF A PIXEL BEHIND, AND THEY ADD UP: a spinner at 27 is due at 23.5 and stands at 24, then is due at
 * 27.5 and stands at 28. So one pinned to the middle or the far edge is allowed `DRIFT`. One pinned near doesn't move with its parent.
 */
/** Seven odd changes since the last update, and the half a pixel a record can hold. More would read as an edit, and a move of less by
 *  hand is not seen: no record can tell the two apart. */
const DRIFT = 4.02;
export const sameSpot = (a: Spot, b: Spot, recorded = false): boolean => a.every((x, i) => {
  const y = b[i], d = y.box - x.box, own = y.size - x.size, by = x.pin === 'MAX' ? 1 : x.pin === 'CENTER' ? 0.5 : 0, scale = x.pin === 'SCALE' && x.box ? y.box / x.box : null;
  const slack = recorded && by ? DRIFT : d || own || (recorded && (scale !== null || !Number.isInteger(x.at))) ? 1.02 : 0.02;
  const near = (is: number, due: number[], by: number): boolean => due.some((to) => Object.is(is, to) || Math.abs(is - to) < by);
  if (!near(y.at, [x.at, x.at + d * by, x.at + (d - own) * by, ...(scale === null ? [] : [x.at * scale])], slack)) return false;
  if (!y.own) return true;
  // One that took its size from its component, and now has another.
  if (!x.own) return false;
  return near(y.size, [x.size, ...(x.pin === 'STRETCH' ? [x.size + d] : []), ...(scale === null ? [] : [x.size * scale])], x.pin === 'STRETCH' || scale !== null ? 1.02 : 0.5);
});
/** The sets whose members keep a size somebody gave them in the set (#4392). A set joins only while the sizes it is built at have
 *  never changed: a record is read against today's plan, so a changed one would read as an edit. */
export const KEEPS_SIZE: ReadonlySet<string> = new Set(['skeleton']);
/** Did a side both sizes hold move? Under half a pixel is the host's rounding. */
export const sizeMoved = (was: Size | undefined, now: Size | undefined): boolean => !!was && !!now && was.some((v, i) => v !== null && now[i] !== null && Math.abs(v - now[i]!) >= 0.5);

/** A stamp Prism3 wrote (#2300): the engine version, a 16-hex plan stamp or `adopted`, and the executor revision
 *  (absent on a stamp from before #1098). Anything else is not Prism3's, however it got there. */
export const STAMP_SHAPE = /^[^|]+\|(?:[0-9a-f]{16}|adopted)(?:\|\d+)?$/;

/** A member as the ownership check reads it: its node id, its stamp (`''` for none), and the id its as-built
 *  record names, if it has one. */
export type OwnershipRead = { id?: string; stamp: string; recordId?: string };

/**
 * BUILT BY PRISM3 (#2300, #2510): ONE predicate, read by the dry run (`ownedView`) and by the executor's LAY OUT
 * pass, so the two cannot disagree about which members are Prism3's. A member is Prism3's when it carries a stamp of
 * Prism3's shape and its as-built record does not name ANOTHER member of the set (a Figma Duplicate copies stamp and
 * record, so a copy's record names its original). A record naming a node that is not in the set is no evidence of a
 * copy: the host has reassigned member ids after set-level operations (#1473, #1516). Built over the whole set,
 * because "another member" is a fact about the set.
 */
export const builtByPrism3 = (members: readonly OwnershipRead[]): ((m: OwnershipRead) => boolean) => {
  const ids = new Set(members.map((m) => m.id).filter(Boolean));
  return (m) => !!m.stamp && STAMP_SHAPE.test(m.stamp) && !(!!m.recordId && !!m.id && m.recordId !== m.id && ids.has(m.recordId));
};

/**
 * THE NAME AN EARLIER BUILD LEFT A DEF WITH NO AXES UNDER (#6201). Such a def (Scrim) builds one component named by its id
 * alone, but the executor formed that name by reading back the empty one it had written, and Figma answers an empty name
 * with the type's own, `Component`. So a file built before the fix holds `scrim/Component`.
 */
export const earlierLoneName = (id: string): string => `${id}/Component`;

/** The component Prism3 built under that earlier name, or undefined. Prism3's by stamp and record (`builtByPrism3`), never
 *  by name: a designer's own `scrim/Component` is theirs. Each rebuild added another, so the first in the file is the one
 *  taken and the rest stay as they are. */
export const earlierLone = <T extends { id?: unknown; name?: unknown }>(comps: readonly T[], id: string, stampKey: string): T | undefined => {
  const named = comps.filter((c) => String(c.name ?? '') === earlierLoneName(id));
  const reads: OwnershipRead[] = named.map((c) => ({ id: c.id === undefined ? undefined : String(c.id), stamp: (c as DataNode).getSharedPluginData?.(NS, stampKey) ?? '', recordId: readBaseline(c as never)?.id }));
  const ours = builtByPrism3(reads);
  return named.find((_, i) => ours(reads[i]));
};

/** The node fields the snapshot copies: everything the hash reads and everything `diffAnatomy` reads. A field missing
 *  here reads ∅ to the update's dry run and verify, whatever the file holds (#3388: the dialog body's `overflowDirection`,
 *  VERTICAL in the file, reported unverified on every member). `roundtrip/snapshot reads as live` holds the list to the
 *  live read. `overflowDirection` is read, not hashed: it is compared in `settings` (#7099). Nor is
 *  `strokesIncludedInLayout` (#4599), which the round trip reads beside `strokeAlign` for the border in layout, and `strokes-in.ts`
 *  asks for a person's own (#6921). */
const SNAP_KEYS = [
  'visible', 'opacity', 'layoutMode', 'layoutWrap', 'primaryAxisSizingMode', 'counterAxisSizingMode',
  'primaryAxisAlignItems', 'counterAxisAlignItems', 'itemSpacing', 'counterAxisSpacing',
  'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius',
  'strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight', 'strokeAlign',
  'layoutGrow', 'layoutAlign', 'layoutPositioning', 'layoutSizingHorizontal', 'layoutSizingVertical', 'constraints',
  'clipsContent', 'overflowDirection', 'strokesIncludedInLayout', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'width', 'height', 'x', 'y', 'targetAspectRatio',
  'characters', 'fontSize', 'lineHeight', 'fontName', 'letterSpacing', 'textAutoResize', 'textAlignHorizontal', 'textAlignVertical',
  'textStyleId', 'effectStyleId', 'effects', 'fills', 'strokes', 'boundVariables', 'componentPropertyReferences',
  'isExposedInstance', 'componentProperties', 'vectorPaths',
] as const;

/** A GRID'S OWN FIELDS (#2934), read on a grid alone, so no record of any other layer moves: the columns someone may set, how
 *  its rows come and how each is sized, and the space each way. A track is the host's own object, so its type is taken out. */
const GRID_KEYS = ['gridColumnCount', 'gridAutoTracks', 'gridItemsPositioning', 'gridRowSizes', 'gridColumnGap', 'gridRowGap'] as const;
const gridFields = (n: Record<string, unknown>): Record<string, unknown> => {
  if (n.layoutMode !== 'GRID') return {};
  return Object.fromEntries(GRID_KEYS.map((k) => [k, k === 'gridRowSizes' ? ((n[k] ?? []) as { type?: unknown }[]).map((r) => ({ type: r.type })) : plain(n[k])]));
};

/** The fields only a text has, and only a box, so a look asks neither for the other's. */
const OF_TEXT = new Set<string>(['characters', 'fontSize', 'lineHeight', 'fontName', 'letterSpacing', 'textAutoResize', 'textAlignHorizontal', 'textAlignVertical', 'textStyleId']);
const OF_BOX = /^(layout(Mode|Wrap)|(primary|counter)Axis|itemSpacing|padding|clipsContent|overflow|strokesIncluded|corner|(top|bottom)(Left|Right)|isExposed|componentProperties$|vectorPaths|stroke(Top|Right|Bottom|Left))/;
/** Read and never compared: a size and a place are, only where they are set (`layerSig`). */
const NOT_COMPARED = new Set<string>(['width', 'height', 'overflowDirection', 'strokesIncludedInLayout', 'vectorPaths']);
const TEXT_READS = SNAP_KEYS.filter((k) => !OF_BOX.test(k) && !NOT_COMPARED.has(k)), BOX_READS = SNAP_KEYS.filter((k) => !OF_TEXT.has(k) && !NOT_COMPARED.has(k));
const readsOf = (type: string): readonly string[] => (type === 'TEXT' ? TEXT_READS : BOX_READS);

/** Plain data out of a host value. `figma.mixed` is a symbol, which JSON drops, so it reads as `'MIXED'`. */
const plain = (v: unknown): unknown => {
  if (typeof v === 'symbol') return 'MIXED';
  if (v === undefined || v === null || typeof v !== 'object') return v;
  try { return JSON.parse(JSON.stringify(v)); } catch { return undefined; }
};

type LiveNode = Record<string, unknown> & {
  name?: unknown; type?: unknown; children?: unknown; parent?: unknown;
  getMainComponentAsync?: () => Promise<unknown>; overrides?: unknown; id?: unknown;
};

/** The main component an instance points at, LIVE: the host's node. `getMainComponentAsync` first: the plugin runs
 *  under `documentAccess: dynamic-page`, where the sync `mainComponent` getter throws. The sync property is the fallback
 *  for the shim, which models it as a plain descriptor. */
export const liveMainOf = async (n: LiveNode): Promise<Record<string, unknown> | null> => {
  let main: unknown = null;
  try { if (typeof n.getMainComponentAsync === 'function') main = await n.getMainComponentAsync(); } catch { main = null; }
  if (!main) { try { main = n.mainComponent; } catch { main = null; } }
  return main && typeof main === 'object' ? (main as Record<string, unknown>) : null;
};

/** #7061: is this component a library's, on a layer where Prism3 draws the icon `planned`? Any name counts: Prism3 may have renamed its own icon since, and
 *  the record holds a name alone, so it can't tell a library's icon from the file's. */
export const isLibraryIcon = (main: unknown, planned: string): boolean => {
  try { return planned.startsWith('icon/') && (main as { remote?: unknown } | null | undefined)?.remote === true; } catch { return false; }
};
/** The main component an instance points at, as plain data. */
export const mainOf = async (n: LiveNode): Promise<Record<string, unknown> | null> => describeMain(await liveMainOf(n));

const describeMain = (m: Record<string, unknown> | null): Record<string, unknown> | null => {
  if (!m) return null;
  let parent: { name: string; type: string } | null = null;
  try {
    const p = m.parent as Record<string, unknown> | null | undefined;
    if (p) parent = { name: String(p.name ?? ''), type: String(p.type ?? '') };
  } catch { parent = null; }
  let key: string | undefined;
  try { key = typeof m.key === 'string' && m.key ? m.key : undefined; } catch { key = undefined; }
  return { name: String(m.name ?? ''), type: String(m.type ?? ''), ...(key ? { key } : {}), parent };
};

/** THE MAIN'S PROPERTY DEFAULTS (#4070), by property id: a variant's are its set's, a plain component's its own, read once
 *  per holder per snapshot (`seen`). `null` where they cannot be read (a library main, a throwing getter): the
 *  instance's entries are then all kept. */
const defaultsOf = (m: Record<string, unknown>, seen: Map<unknown, Record<string, unknown> | null>): Record<string, unknown> | null => {
  let holder: unknown;
  try { const p = m.parent as Record<string, unknown> | null | undefined; holder = p && p.type === 'COMPONENT_SET' ? p : m; } catch { return null; }
  if (seen.has(holder)) return seen.get(holder)!;
  const read = readDefaults(holder as Record<string, unknown>);
  seen.set(holder, read);
  return read;
};
const readDefaults = (holder: Record<string, unknown>): Record<string, unknown> | null => {
  let defs: unknown;
  try { defs = holder.componentPropertyDefinitions; } catch { return null; }
  if (!defs || typeof defs !== 'object') return null;
  const out: Record<string, unknown> = {};
  for (const [k, d] of Object.entries(defs as Record<string, { type?: unknown; defaultValue?: unknown }>)) {
    if (d?.type === 'VARIANT') continue;
    out[propId(k)] = plain(d?.defaultValue);
  }
  return out;
};
/** A property's id: the `#…` suffix the host keeps across a rename, or its name where it has none (a variant). */
export const propId = (k: string): string => (k.includes('#') ? k.slice(k.lastIndexOf('#')) : k);

/**
 * A member as plain data: one object per node, the fields above copied once, each read in its own
 * `try` because a host getter can throw on a node type that lacks the field. Children are walked, except
 * an instance's (see the header). `parent.width` and `parent.height` are kept, non-enumerable, for the two
 * read-back predicates that measure against the parent (`pin`, and the inset icon's `glyphInset`, #2380).
 */
/** A style's NAME by its id, from the host when there is one (the plugin), cached for the run; the id itself where
 *  there is no host to ask (a shim names its styles `S:<name>`). Names, not ids, because an id carries the style's key,
 *  and a duplicated file gives every style a new one (#2379 review). */
const styleNames = new Map<string, string>();
const styleNameOf = async (id: string): Promise<string> => {
  if (styleNames.has(id)) return styleNames.get(id)!;
  let name = id;
  try {
    const host = (globalThis as { figma?: { getStyleByIdAsync?(id: string): Promise<{ name?: unknown } | null> } }).figma;
    const st = host?.getStyleByIdAsync ? await host.getStyleByIdAsync(id) : null;
    if (st && typeof st.name === 'string' && st.name) name = st.name;
  } catch { /* the id, as before */ }
  styleNames.set(id, name);
  return name;
};
/** Drops the style-name cache: a test that renames or re-ids styles between reads. */
export const resetStyleNames = (): void => styleNames.clear();

/** THE FIELDS SET ON THIS INSTANCE ITSELF (#3474): its own entry in `InstanceNode.overrides`, sorted, or `[]` when it has
 *  none. `null` where the host does not list overrides (a shim, an older host): the record then makes no claim about
 *  them, and the instance is compared whole, as before.
 *
 *  A BINDING IS LISTED AS `boundVariables`, not by its field (read on the real file, #3477): the entry says some
 *  binding on the instance is the host's, not which, while the instance's `boundVariables` also holds every binding its
 *  main hands it (a nested focus ring's stroke weights and strokes). So the entry is resolved against the main: each
 *  field whose binding on the instance differs from the main's, set, rebound or cleared, is the host's, and one the two
 *  share is the main's. Where the main's bindings cannot be read (a library main, a throwing getter), every binding the
 *  instance holds is kept as the host's: a rebind on the main may then read as a hand edit, never the reverse. */
type Listed = { id?: unknown; overriddenFields?: unknown };
const overridesOf = (n: LiveNode): readonly Listed[] | null => { try { return Array.isArray(n.overrides) ? n.overrides as Listed[] : null; } catch { return null; } };
export const ownOverrides = (n: LiveNode, main: Record<string, unknown> | null, list = overridesOf(n)): string[] | null => {
  if (!list) return null;
  let id: unknown;
  try { id = n.id; } catch { return null; }
  const mine = list.find((o) => o && o.id === id);
  if (!Array.isArray(mine?.overriddenFields)) return [];
  const fields = new Set(mine!.overriddenFields.map(String));
  if (fields.delete('boundVariables')) {
    const own = bindingsOf(n, 'boundVariables') ?? {};
    const theirs = main ? bindingsOf(main, 'boundVariables') : null;
    for (const k of new Set([...Object.keys(own), ...Object.keys(theirs ?? {})])) if (!theirs || own[k] !== theirs[k]) fields.add(k);
  }
  return [...fields].sort();
};

/** A node's bindings, one string per field: the variable ids it names, in order. `null` where they cannot be read. */
const bindingsOf = (n: Record<string, unknown>, k: 'boundVariables'): Record<string, string> | null => {
  let bv: unknown;
  try { bv = n[k]; } catch { return null; }
  if (!bv || typeof bv !== 'object') return null;
  const out: Record<string, string> = {};
  for (const [f, b] of Object.entries(bv as Record<string, unknown>)) out[f] = JSON.stringify(Array.isArray(b) ? b.map(idOf) : idOf(b));
  return out;
};

/** A text's fill as two reads of it are compared: each paint's variable, or its color where it has none. */
export const inkOf = (fills: unknown): string => JSON.stringify(Array.isArray(fills) ? fills.map((p) => paintSig(p, true)) : String(fills));
/** THE INK SET ON THE WORDS INSIDE AN INSTANCE (#3038): the paint of each text its `overrides` lists a color or binding on,
 *  `''` for none, and `null` where the host does not list overrides. */
const innerInk = (n: LiveNode, list = overridesOf(n)): string | null => {
  if (!list) return null;
  const set = new Set(list.filter((o) => o?.id !== n.id && Array.isArray(o?.overriddenFields) && o.overriddenFields.some((f) => /^(fills|fillStyleId|boundVariables)$/.test(String(f)))).map((o) => String(o.id)));
  if (!set.size) return '';
  try {
    const texts = (n as { findAll?: (f: (v: LiveNode) => boolean) => LiveNode[] }).findAll?.((v) => v.type === 'TEXT') ?? [];
    return texts.filter((t) => set.has(String(t.id))).map((t) => inkOf(plain(t.fills))).join();
  } catch { return ''; }
};

/** #7062: what the icons inside an instance are colored, each shape in turn, so one colored while an update runs is seen. By value, as `shownInside` reads them
 *  before and after the run, and with nothing awaited. */
const iconInk = (n: LiveNode): string => {
  try {
    const x = n as { findAllWithCriteria?: (c: { types: string[] }) => LiveNode[]; findAll?: (f: (v: LiveNode) => boolean) => LiveNode[] };
    return ((x.findAllWithCriteria ? x.findAllWithCriteria({ types: ['VECTOR', 'BOOLEAN_OPERATION'] }) : x.findAll?.((v) => takesInk(v))) ?? []).map((v) => `${inkOf(plain(v.fills))}${inkOf(plain(v.strokes))}`).join();
  } catch { return ''; }
};
/** What Figma lists on a part once a text or a switch is set on it: `height` and `width` (read in real Figma, #6900), or as a host names it. */
const SET_ON = /^(componentProperties|characters|height|width)$/;
/** THE INSTANCES INSIDE ONE THAT SOMETHING WAS SET ON (#2781): Figma lists the property on the instance, or the text it writes on a
 *  layer in it, so either counts. All of them where the host lists no overrides. */
const setInside = (n: LiveNode, list = overridesOf(n), fields = /^(componentProperties|characters)$/): LiveNode[] => {
  const ids = list?.filter((o) => o?.id !== n.id && Array.isArray(o?.overriddenFields) && o.overriddenFields.some((f) => fields.test(String(f)))).map((o) => String(o.id));
  if (ids && !ids.length) return [];
  try {
    const all = (n as { findAll?: (f: (v: LiveNode) => boolean) => LiveNode[] }).findAll?.((v) => v.type === 'INSTANCE') ?? [];
    return ids ? all.filter((x) => ids.some((id) => id === String(x.id) || id.startsWith(`${String(x.id)};`))) : all;
  } catch { return []; }
};
/** WHAT THE LAYERS INSIDE AN INSTANCE SHOW THAT ITS COMPONENT'S OWN DON'T (#6900), by value and by name, so neither Figma's list nor an id is
 *  asked. `v` is what it shows, and the rest is what the plan is asked with (`insideAsPlanned`). */
export type Inside = { at: string; k: 'icon' | 'visible' | 'opacity' | 'fills' | 'strokes' | 'characters' | 'component' | 'prop'; layer: string; v: string;
  /** The paint or the property's value, as it is. */ raw?: unknown; prop?: string; /** The component a swapped one is of, or its set, and its name. */ of?: string; name?: string; };
/** #7096: a combined shape in an icon: its id in its component, its color, and whether that is its component's. */
export type Shape = [id: string, ink: string, own: 0 | 1];
const VECTORS = 'vectors', ICON = '|icon|';
const INSIDE = ['visible', 'opacity', 'fills', 'strokes', 'characters'] as const;
type PropsOf = Record<string, { type?: unknown; value?: unknown }>;
const kidsIn = (x: LiveNode): LiveNode[] => (Array.isArray(x.children) ? x.children as LiveNode[] : []);
const shownInside = async (n: LiveNode, main: LiveNode, seen: Map<unknown, Record<string, unknown> | null>): Promise<{ said: Inside[]; abs: Record<string, string>; shapes: Shape[] }> => {
  const said: Inside[] = [], abs: Record<string, string> = {};
  const note = (e: Inside, same: boolean): void => { const key = `${e.at}|${e.k}|${e.prop ?? ''}`; abs[key] = fnv(e.v); if (!same) said.push(e); };
  // THE ICONS ARE READ TOGETHER, wherever they sit: Prism3 paints every vector of a part alike, and redrawing an icon replaces them.
  // `combined` says which are, in the order they come: asking each its type again is a call to Figma for every vector in the file.
  const shapes = (x: LiveNode): { v: LiveNode; combined: boolean }[] => {
    const kinds: boolean[] = [], all = (x as { findAll?: (f: (v: LiveNode) => boolean) => LiveNode[] }).findAll?.((v) => { const type = v.type, yes = takesInk({ type }); if (yes) kinds.push(isCombined({ type })); return yes; }) ?? [];
    return all.map((v, i) => ({ v, combined: kinds[i]! }));
  };
  const inks = (all: LiveNode[]): Map<string, unknown> => {
    return new Map(all.filter((v) => [v.fills, v.strokes].some((x) => Array.isArray(x) && x.length)).map((v) => [`${inkOf(plain(v.fills))}${inkOf(plain(v.strokes))}`, plain(v.fills)] as const).sort(([a], [b]) => (a < b ? -1 : 1)));
  };
  // A COMBINED SHAPE COUNTS ONLY WHERE IT SHOWS ANOTHER COLOR THAN ITS COMPONENT'S (#5636): Prism3 left them alone before, so on an older file
  // one still shows its component's color beside vectors that show the part's, and nobody set that.
  const here = shapes(n), there = shapes(main), theirs = there.filter((s) => s.combined), ink = (v: LiveNode): string => `${inkOf(plain(v.fills))}${inkOf(plain(v.strokes))}`;
  const untouched = new Set(here.filter((s) => s.combined).filter((s, i) => !!theirs[i] && ink(s.v) === ink(theirs[i]!.v)));
  const mine = inks(here.filter((s) => !untouched.has(s)).map((s) => s.v)), its = inks(there.filter((s) => !s.combined).map((s) => s.v));
  // Which vectors they are: an icon redrawn in a run has new ones, and nobody set what those show (`unlikeMoved`).
  abs[VECTORS] = here.map(({ v }) => String(v.id ?? '').replace(/^.*;/, '')).join();
  if (mine.size || its.size || here.length) note({ at: '', k: 'icon', layer: '', v: [...mine.keys()].join(), raw: [...mine.values()] }, [...mine.keys()].join() === [...its.keys()].join());
  // #7096: each combined shape by itself, beside that value: put back to its component's color, one leaves the vectors' color showing, so the value reads the same.
  const shapesIn = here.filter((s) => s.combined).map((s): Shape => [String(s.v.id ?? '').replace(/^.*;/, ''), fnv(ink(s.v)), untouched.has(s) ? 1 : 0]);
  const textsOn = (x: LiveNode): unknown[] => Object.values((x.componentProperties ?? {}) as PropsOf).filter((p) => p?.type === 'TEXT').map((p) => p.value);
  const lone = (x: LiveNode, name: unknown): LiveNode | undefined => { const f = (y: LiveNode): LiveNode[] => kidsIn(y).flatMap((c) => [...(c.type === 'INSTANCE' && c.name === name ? [c] : []), ...(c.type === 'INSTANCE' ? [] : f(c))]), l = f(x); return l.length === 1 ? l[0] : undefined; };
  const walk = async (a: LiveNode, b: LiveNode, path: string, words: unknown[]): Promise<void> => {
    const met = new Map<string, number>();
    for (const c of kidsIn(a)) {
      const nth = (met.get(String(c.name)) ?? 0) + 1; met.set(String(c.name), nth);
      const at = `${path}/${String(c.name)}${nth > 1 ? `#${nth}` : ''}`, t = kidsIn(b).filter((x) => x.name === c.name && x.type === c.type)[nth - 1] ?? (c.type === 'INSTANCE' ? lone(b, c.name) : undefined);
      if (!t) continue;
      const drives = { ...(t.componentPropertyReferences as object | null), ...(c.componentPropertyReferences as object | null) } as Record<string, unknown>;
      for (const k of INSIDE) {
        if (drives[k] || c[k] === undefined || t[k] === undefined || (takesInk(c) && (k === 'fills' || k === 'strokes')) || (k === 'characters' && words.includes(c[k]))) continue;
        const say = (v: unknown): string => (k === 'fills' || k === 'strokes' ? inkOf(plain(v)) : JSON.stringify(round(plain(v))));
        note({ at, k, layer: String(c.name), v: say(c[k]), raw: plain(c[k]) }, say(c[k]) === say(t[k]));
      }
      let base = t;
      if (c.type === 'INSTANCE') {
        // The same layers under both is the same component, with nothing to wait for.
        const under = (x: LiveNode): string => kidsIn(x).map((y) => String(y.id ?? '').replace(/^.*;/, '')).join();
        const alike = under(c) !== '' && under(c) === under(t), [m, tm] = alike ? [null, null] : [await liveMainOf(c), await liveMainOf(t)];
        const swapped = !!m && !!tm && String(m.id ?? m.name) !== String(tm.id ?? tm.name);
        if (swapped) base = m as LiveNode;
        if (m && tm && !drives.mainComponent) { const d = describeMain(m)!, up = d.parent as { name: string; type: string } | null; note({ at, k: 'component', layer: String(c.name), v: String(m.id ?? m.name), of: up?.type === 'COMPONENT_SET' ? up.name : String(d.name), name: String(d.name) }, !swapped); }
        const twin = Object.entries((t.componentProperties ?? {}) as PropsOf), defaults = m ? defaultsOf(m, seen) : null;
        for (const [k, p] of Object.entries((c.componentProperties ?? {}) as PropsOf)) {
          if (p?.type === 'VARIANT' || p?.type === 'SLOT') continue;
          const id = propId(k), name = k.split('#')[0]!, its = twin.find(([x]) => propId(x) === id) ?? twin.find(([x]) => x.split('#')[0] === name);
          if (!its && !(defaults && id in defaults)) continue;
          note({ at, k: 'prop', layer: String(c.name), prop: name, v: JSON.stringify(p.value ?? null), raw: p.value }, JSON.stringify(p.value) === JSON.stringify(its ? its[1].value : defaults![id]));
        }
      }
      await walk(c, base, at, c.type === 'INSTANCE' ? [...words, ...textsOn(c)] : words);
    }
  };
  await walk(n, main, '', textsOn(n));
  return { said, abs, shapes: shapesIn };
};
/** One text set on an instance inside another: the layer, the property by id and by name, and the words. */
export type InnerWord = { part: string; id: string; property: string; value: string };
const wordsOn = (x: LiveNode, defaults?: Record<string, unknown> | null): InnerWord[] => {
  try {
    return Object.entries((x.componentProperties ?? {}) as Record<string, { type?: unknown; value?: unknown }>)
      .filter(([k, p]) => p?.type === 'TEXT' && !(defaults && defaults[propId(k)] === p.value))
      .map(([k, p]) => ({ part: String(x.name ?? ''), id: propId(k), property: k.split('#')[0]!, value: String(p.value) }));
  } catch { return []; }
};

/** Every VECTOR inside an instance as `{ name, type, fills }`, and every TEXT as `{ name, type, fontSize, lineHeight, fills }`
 *  (#2456: a `firstLine` row's nested text; #3038: its ink), copied now: what `snapshotMember`'s `findAll` answers. */
const instanceInsides = (n: LiveNode): SnapNode[] => {
  let found: unknown[] = [];
  try {
    const x = n as { findAllWithCriteria?: (c: { types: string[] }) => unknown[]; findAll?: (f: (v: { type?: unknown }) => boolean) => unknown[] };
    found = x.findAllWithCriteria ? x.findAllWithCriteria({ types: ['VECTOR', 'TEXT'] }) : x.findAll ? x.findAll((v) => v.type === 'VECTOR' || v.type === 'TEXT') : [];
  } catch { found = []; }
  const nested = setInside(n, undefined, SET_ON).map((x): SnapNode => ({ name: String(x.name ?? ''), type: 'INSTANCE', componentProperties: plain(x.componentProperties) }));   // #2781
  return nested.concat((Array.isArray(found) ? found : []).filter((v) => ['VECTOR', 'TEXT'].includes(String((v as LiveNode)?.type))).map((v) => {
    const out: SnapNode = { name: String((v as LiveNode).name ?? ''), type: String((v as LiveNode).type) };
    for (const k of out.type === 'TEXT' ? ['fontSize', 'lineHeight', 'fills', 'layoutSizingHorizontal', 'textAutoResize', 'visible', 'componentPropertyReferences'] : ['fills']) {
      let got: unknown;
      try { got = (v as LiveNode)[k]; } catch { got = undefined; }
      const p = plain(got);
      if (p !== undefined) out[k] = p;
    }
    return out;
  }));
};

/** #5890: what a look needs beside the snapshot. */
const stand = (out: SnapNode, n: LiveNode, isRoot: boolean): void => {
  const at = (k: string): unknown => { try { return k in n ? plain(n[k]) : undefined; } catch { return undefined; } };
  let kids: string[] = [];
  try { kids = Array.isArray(n.children) ? (n.children as LiveNode[]).map((c) => (n.type === 'INSTANCE' ? String(c.id ?? '').replace(/^.*;/, '') : layerPart(c))) : []; } catch { kids = []; }
  let art: Art | undefined;
  if (n.type !== 'INSTANCE') try {
    const drawn = ((n.children ?? []) as LiveNode[]).filter((c) => c.type === 'VECTOR').map((c) => plain(c.vectorPaths) ?? null);
    if (drawn.length) art = { paths: JSON.stringify(drawn), w: Number(n.width), h: Number(n.height) };
  } catch { /* unread, as `kids` */ }
  let spot: Spot | undefined;
  if (!isRoot) spot = spotOf(Object.fromEntries(['type', 'layoutPositioning', 'constraints', 'boundVariables', 'layoutSizingHorizontal', 'layoutSizingVertical', 'x', 'y', 'width', 'height'].map((k) => [k, at(k)])), n.parent as LiveNode | null | undefined);
  const set = settingsOf(n, out.type), typed = OF_STYLE.map((k) => set?.[k] ?? null);
  for (const k of OF_STYLE) delete set?.[k];
  const value: SnapAt = { id: String(n.id ?? ''), live: n, kids, ...(art ? { art } : {}), ...(spot ? { spot } : {}), typed, extra: [round(at('rotation')), at('blendMode'), n.type === 'INSTANCE' ? null : at('strokesIncludedInLayout') ?? null, set, ...(n.type === 'INSTANCE' ? [innerInk(n), iconInk(n), setInside(n, undefined, SET_ON).flatMap((x) => wordsOn(x))] : [])], ...(isRoot ? { moves: hashOf(at('reactions') ?? null) } : {}) };
  Object.defineProperty(out, 'at', { enumerable: false, value });
};
/** One layer as `snapshotMember` reads it, with nothing awaited, so without what only a wait can say (`run-edits.ts`). */
export const liveLayer = (raw: unknown, isRoot = false): SnapNode => {
  const n = raw as LiveNode;
  const out: SnapNode = { name: isRoot ? String(n.name ?? '') : layerPart(n), type: String(n.type ?? '') };
  for (const k of readsOf(out.type)) { let v: unknown; try { v = plain(n[k]); } catch { continue; } if (v !== undefined) out[k] = v; }
  Object.assign(out, gridFields(n));
  stand(out, n, isRoot);
  return out;
};
export const liveSnap = (raw: unknown, isRoot = true): SnapNode => {
  const out = liveLayer(raw, isRoot);
  if (out.type !== 'INSTANCE') out.children = ((raw as LiveNode).children as unknown[] | undefined ?? []).map((c) => liveSnap(c, false));
  return out;
};

/** `forLook` (#5890): with what a look of it needs (`at`). */
export const snapshotMember = async (root: unknown, forLook = false): Promise<SnapNode> => {
  const seen = new Map<unknown, Record<string, unknown> | null>();
  const walk = async (raw: unknown, up?: SnapNode): Promise<SnapNode> => {
    const n = raw as LiveNode, isRoot = !up;
    // A native slot is read under its PART's name (#5789), so every reader finds it by the plan's. Its layer's own name is kept
    // beside it for the hash, which records before this hold it in.
    const name = String(n.name ?? ''), part = isRoot ? name : layerPart(n);
    const out: SnapNode = { name: part, type: String(n.type ?? ''), ...(part !== name ? { layer: name } : {}) };
    if (isRoot) { const r = await readReactions(n); if (r) out.reactions = r; }
    if (forLook) stand(out, n, isRoot);
    for (const k of SNAP_KEYS) {
      let v: unknown;
      try { v = n[k]; } catch { continue; }
      if (v === undefined) continue;
      const p = plain(v);
      if (p !== undefined) out[k] = p;
    }
    Object.assign(out, gridFields(n));
    const set = settingsOf(n, out.type);
    if (set) out.settings = set;
    for (const [k, to] of [['textStyleId', 'textStyleName'], ['effectStyleId', 'effectStyleName']] as const)
      if (typeof out[k] === 'string' && out[k]) out[to] = await styleNameOf(out[k] as string);
    Object.defineProperty(out, 'parent', { enumerable: false, value: { width: up?.width, height: up?.height, layoutMode: up?.layoutMode } });
    if (out.type === 'INSTANCE') {
      const live = await liveMainOf(n);
      const main = describeMain(live);
      // Its property defaults (#4070), beside its name: `instSignature` leaves an entry at its default out.
      const defaults = live ? defaultsOf(live, seen) : null;
      if (main) out.mainComponent = defaults ? { ...main, defaults } : main;
      const list = overridesOf(n), own = ownOverrides(n, live, list), ink = innerInk(n, list);
      if (own) out.overridden = own;
      if (ink !== null) out.innerInk = ink;
      if (list) {
        const said: InnerWord[] = [];
        for (const x of setInside(n, list)) { const of = await liveMainOf(x); said.push(...wordsOn(x, of && defaultsOf(of, seen))); }
        out.innerWords = said;
      }
      // THE VECTORS INSIDE (#3393; the owner's Update file run, 2026-11-12). The walk stops here, but the read-back's `literalTint`
      // (SignInButton's white glyph on a dark fill, Q846 A) is checked on the VECTORs inside the instance, through
      // `findAll`, as on the host. A snapshot with no way in read "no VECTOR inside" on every tinted member, so each failed
      // the verify after the build had painted it. Their type and fills only, copied now, and NON-ENUMERABLE as `parent`
      // is: the record hashes the snapshot's own keys, so no record moves.
      const insides = instanceInsides(n);
      let turned = true;   // where the host won't say, too
      try { turned = Math.abs(Number(n.rotation ?? 0)) > 0.001 || !['PASS_THROUGH', 'NORMAL'].includes(String(n.blendMode ?? 'NORMAL')); } catch { /* as above */ }
      Object.defineProperty(out, 'turned', { enumerable: false, value: turned });
      Object.defineProperty(out, 'main', { enumerable: false, value: live });
      if (own && live) Object.defineProperty(out, 'unlike', { enumerable: false, value: await unlikeMain(out, n, live, seen) });   // #6900
      Object.defineProperty(out, 'findAll', { enumerable: false, value: (f: (x: SnapNode) => boolean): SnapNode[] => insides.filter(f) });
      // #5896: what is set on the layers inside, read when asked. Not enumerable either, so no record holds it.
      Object.defineProperty(out, 'inside', { enumerable: false, value: () => insideOf(n, live) });
      return out;
    }
    let kids: unknown[] = [];
    try { kids = Array.isArray(n.children) ? (n.children as unknown[]) : []; } catch { kids = []; }
    if (kids.length) {
      out.children = [];
      for (const k of kids) out.children.push(await walk(k, out));
    }
    return out;
  };
  return walk(root);
};

/**
 * WHAT A RUN OF TEXT SETS OVER ITS TEXT STYLE (`StyledTextSegment.textStyleOverrides`), the one place it is read (#6758):
 * for a variant here, for a usage sheet (`doc-panel.ts`) and for a style guide (`style-guide.ts`).
 *
 * Figma's typings and its docs' type say each is an object, `{ type: 'HYPERLINK' }`; the sample output on the same docs page
 * shows plain strings, and plain strings are what Figma was seen returning (2026-12-27). Both are read here. Anything else is `UNKNOWN_OVERRIDE`: something is set, and nobody can say
 * what, so a reader that asks "did a person do this" takes it for a yes. Never throws.
 */
export const UNKNOWN_OVERRIDE = 'UNKNOWN';
const typeOf = (o: unknown): string => {
  try { const t = typeof o === 'string' ? o : (o as { type?: unknown } | null)?.type; return typeof t === 'string' && t ? t : UNKNOWN_OVERRIDE; } catch { return UNKNOWN_OVERRIDE; }
};
/** Each override's name, in the order listed; none where the run lists none. */
export const overrideTypes = (v: unknown): string[] => (Array.isArray(v) ? v.map(typeOf) : v === undefined || v === null ? [] : [UNKNOWN_OVERRIDE]);
/** The bold, italic and underline a text's runs set over its text style, which stays: the record reads a styled text by the
 *  style's name alone (#4513). '' when there is none. A link is not one of them. A host that won't say is no proof, so it
 *  reads as one. */
export const overStyle = (n: unknown): string => {
  try {
    const runs = (n as { getStyledTextSegments?(f: string[]): { textStyleOverrides?: unknown }[] }).getStyledTextSegments?.(['textStyleOverrides']) ?? [];
    return runs.flatMap((r) => overrideTypes(r.textStyleOverrides)).filter((t) => t !== 'HYPERLINK').join();
  } catch { return 'unread'; }
};

/** THE FIELDS PRISM3 LEAVES AT FIGMA'S DEFAULT (#5709), so any other value is a person's: `by-hand.ts` reads them, and `faceOf`. */
export const BLANK = ['annotations', 'devStatus', 'exportSettings', 'locked', 'isMask', 'layoutGrids', 'explicitVariableModes', 'cornerSmoothing', 'dashPattern',
  'fillStyleId', 'strokeStyleId', 'variableWidthStrokeProperties', 'itemReverseZIndex', 'animations', 'animationStyles', 'hyperlink', 'openTypeFeatures'];
export const DEFAULT: Record<string, string> = { blendMode: 'PASS_THROUGH', strokeCap: 'NONE', strokeJoin: 'MITER', counterAxisAlignContent: 'AUTO', textTruncation: 'DISABLED', leadingTrim: 'NONE' };
/** On a text with no text style, whose style would hold these. Over a style, `overStyle` reads them. */
export const UNSTYLED: Record<string, unknown> = { textCase: 'ORIGINAL', textDecoration: 'NONE', paragraphSpacing: 0, listSpacing: 0 };
/** #5896: what no record holds and Prism3 may leave at any value, so only a like variant can say whether it was changed. */
export const UNHELD = ['overflowDirection', 'guides', 'strokesIncludedInLayout', 'textCase', 'maxLines', 'paragraphIndent', 'textWrapStyle', 'hangingPunctuation', 'hangingList', 'strokeMiterLimit', 'maskType',
  'constrainProportions', 'handleMirroring', 'numberOfFixedChildren', 'overlayPositionType', 'overlayBackground', 'overlayBackgroundInteraction', 'gridStyleId'];
/** Everything a node and its layers read now, in one turn with nothing awaited (#4100): the icon delete compares two of
 *  these, so an edit made while it was reading is seen. It holds fields the record does not (`rotation`, `blendMode`). */
export const faceOf = (node: unknown, inside?: Set<string>, root = true, only?: (n: LiveNode, k: string) => boolean): string => {
  const n = node as LiveNode;
  // `inside` (#5556): into instances too, each layer by id, so a text typed in one or a nested swap shows. A reference it
  // holds, as `layer|field|property id`, is passed over ONCE and taken out of it, since the build wires one layer of a name.
  // So is where `node` itself sits, which the record does not count.
  const at = (k: string): unknown => {
    try {
      const v = plain(n[k]);
      return inside && k === 'componentPropertyReferences' ? Object.entries((v ?? {}) as object).filter(([f, id]) => !inside.delete(`${layerPart(n)}|${f}|${id}`)).sort() : v;
    } catch { return undefined; }
  };
  let kids: readonly unknown[] = [];
  try { if ((inside || n.type !== 'INSTANCE') && Array.isArray(n.children)) kids = n.children; } catch { kids = []; }
  const keys = [...SNAP_KEYS, 'name', 'type', 'description', 'documentationLinks', 'reactions', 'rotation', 'blendMode',
    // #5896: and the rest of what a person can set that the record doesn't hold.
    ...BLANK, ...Object.keys(DEFAULT), ...Object.keys(UNSTYLED), ...UNHELD.filter((k) => !(k in UNSTYLED) && !(SNAP_KEYS as readonly string[]).includes(k)),
    ...(inside ? ['id'] : [])];
  return JSON.stringify([(only ? keys.filter((k) => only(n, k)) : inside && root ? keys.filter((k) => k !== 'x' && k !== 'y') : keys).map(at), n.type === 'TEXT' ? overStyle(n) : '',
    // A grid's own fields (#2934), where `only` asks for a box's: not on a nested instance, which an earlier set in the run redraws.
    ...(n.layoutMode === 'GRID' && (!only || only(n, 'gridColumnCount')) ? [gridFields(n)] : []), kids.map((c) => faceOf(c, inside, false, only))]);
};

/** #5896: WHAT IS SET ON THE LAYERS INSIDE AN INSTANCE, by the layer's path in it and the field, off the host's own list
 *  (`InstanceNode.overrides`). The record holds none of it. EVERY FIELD THE HOST LISTS IS HELD, BY VALUE, so the caller has one
 *  question to ask of two variants: is it the same? Only what is shown to be nobody's edit is left out: a value the nested
 *  component's own layer has too (`main`), which is how a text's size and style differ by the size nested, a measure Figma works
 *  out, and what no one sees (`UNSEEN`), and a side pinned both ways or scaling that only followed what holds it (#6897). A swap lists no field, so it is told by the ids of the layers the swapped one holds. */
export const UNSEEN = new Set(['parent', 'pluginData', 'expanded', 'autoRename']);
/** A field that is set and can't be read: the same as nothing, not even as itself. */
export const UNREAD = 'unread';
/** The host won't list what is set in the instance at all. As with a field it won't say on any layer, that is no edit. */
export const UNLISTED_INSIDE = 'the list of what is set in it';
/** What Figma works out: a side that hugs, fills or follows its parent, and a place, which nobody can move inside an instance. */
export const workedOut = (x: LiveNode, f: string): boolean => {
  if (f === 'x' || f === 'y' || f === 'relativeTransform') return true;
  const side = f === 'width' ? 'horizontal' : f === 'height' ? 'vertical' : null;
  if (!side) return false;
  const sizing = String(x[side === 'horizontal' ? 'layoutSizingHorizontal' : 'layoutSizingVertical']);
  return sizing === 'HUG' || sizing === 'FILL' || /^(STRETCH|SCALE)$/.test(String((x.constraints as Record<string, unknown> | undefined)?.[side]));
};
export const layersIn = (n: unknown): LiveNode[] => { const all = (n as { findAll?(f: (x: LiveNode) => boolean): LiveNode[] } | null)?.findAll?.(() => true); return Array.isArray(all) ? all : []; };
const lastId = (n: LiveNode): string => String(n.id ?? '').replace(/^.*;/, '');
/** One listed field as entries, each under its own key: a binding or a property apart from the others beside it. */
export const valuesOf = (x: LiveNode, listed: string): [string, string][] => {
  const f = listed === 'stokeTopWeight' ? 'strokeTopWeight' : listed;   // Figma's own spelling
  const say = (v: unknown): string => (v === undefined ? UNREAD : JSON.stringify(v, (_k, y) => round(y)));
  const runs = (keys: string[]): string => say((x as { getStyledTextSegments?(k: string[]): unknown }).getStyledTextSegments?.(keys));
  try {
    if (f === 'styledTextSegments') return [[f, runs(['fontName', 'fontSize', 'fills', 'textDecoration', 'textCase', 'letterSpacing', 'lineHeight', 'hyperlink', 'textStyleId', 'textStyleOverrides'])]];
    const v = x[f];
    if (typeof v === 'symbol') return [[f, runs([f])]];
    if (f === 'boundVariables') return Object.entries((v ?? {}) as Record<string, unknown>).map(([k, b]) => [`${f}.${k}`, say(plain(b))]);
    if (f === 'componentProperties') return Object.entries((v ?? {}) as Record<string, { value?: unknown }>).map(([k, p]) => [`${f}.${propId(k)}`, say(p?.value)]);
    // A color bound to a variable is that variable at its opacity: its own value is Figma's reading of it.
    if (Array.isArray(v) && (f === 'fills' || f === 'strokes')) return [[f, say(v.map((p) => (boundIdOf(p) ? paintSig(p) : plain(p))))]];
    return [[f, say(plain(v))]];
  } catch { return [[f, UNREAD]]; }
};
// ---- a size on a layer inside an instance, said as what its pin keeps (#6883, #6897) ------------------------
// One pinned to both sides of what holds it keeps how far it is from its holder's size, and one that scales keeps its share of it. Figma lists
// a width whether somebody set it or it only followed what holds it (#6864), and this tells them apart: one that only followed is what it is on
// its component. Read where an update moves a placed instance (`carry-overrides.ts`), and where it merges a variant away (`insideOf`).
type Sized = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Side = 'width' | 'height';
/** A side's size: `by` is the size itself, or for one pinned both ways what it differs from its holder's by, or for one that scales its share of it. */
export type PinnedSize = { pin: 'FIXED' | 'STRETCH' | 'SCALE'; by: number };
export const isSide = (f: string): f is Side => f === 'width' || f === 'height';
export const flows = (x: Sized, f: Side): boolean => /^(HUG|FILL)$/.test(String(x[f === 'width' ? 'layoutSizingHorizontal' : 'layoutSizingVertical']));
/** What a layer is pinned to: a group has no size of its own. */
const holder = (x: Sized): Sized | undefined => { let p = x.parent as Sized | undefined; while (p && /^(GROUP|BOOLEAN_OPERATION)$/.test(String(p.type))) p = p.parent; return p; };
export const pinOf = (x: Sized, f: Side): PinnedSize['pin'] => {
  const up = holder(x), pin = x.constraints?.[f === 'width' ? 'horizontal' : 'vertical'];
  // In auto layout a pin does nothing, unless the layer is out of the flow.
  if (!(Number(up?.[f]) > 0) || (/^(HORIZONTAL|VERTICAL|GRID)$/.test(String(up?.layoutMode)) && x.layoutPositioning !== 'ABSOLUTE')) return 'FIXED';
  return pin === 'STRETCH' || pin === 'SCALE' ? pin : 'FIXED';
};
export const pinnedSize = (x: Sized, f: Side, pin = pinOf(x, f)): PinnedSize => {
  const of = Number(holder(x)?.[f]), size = Number(x[f]);
  return pin === 'STRETCH' ? { pin, by: size - of } : pin === 'SCALE' ? { pin, by: size / of } : { pin: 'FIXED', by: size };
};
/** The size `s` comes to on `x`, where it is now. */
export const comesTo = (x: Sized, f: Side, s: PinnedSize): number => (s.pin === 'FIXED' ? s.by : s.pin === 'STRETCH' ? Number(holder(x)?.[f]) + s.by : Number(holder(x)?.[f]) * s.by);
export const isSize = (x: Sized, f: Side, s: PinnedSize): boolean => Math.abs(comesTo(x, f, s) - Number(x[f])) <= 0.5;
export const insideOf = (n: LiveNode, main: unknown): Map<string, string> => {
  const out = new Map<string, string>();
  let list: unknown;
  try { list = n.overrides; } catch { return new Map([[UNLISTED_INSIDE, 'not said']]); }
  if (!Array.isArray(list)) return out;
  try {
    const fields = new Map((list as { id: string; overriddenFields: string[] }[]).map((o) => [String(o.id), o.overriddenFields] as const));
    const own = `I${String(n.id)};`, ofMain = new Map(layersIn(main).map((x) => [String(x.id).replace(/^I/, ''), x] as const));
    const kids = (x: LiveNode): string => ((x.children ?? []) as LiveNode[]).map(lastId).join();
    const met = new Map<string, number>();
    for (const x of layersIn(n)) {
      let path = String(x.name);
      for (let up = x.parent as LiveNode | undefined; up && up.id !== n.id; up = up.parent as LiveNode | undefined) path = `${String(up.name)}/${path}`;
      const k = (met.get(path) ?? 0) + 1; met.set(path, k);
      if (k > 1) path += `#${k}`;
      const twin = ofMain.get(String(x.id).replace(own, ''));
      if (x.type === 'INSTANCE' && twin && kids(x) !== kids(twin)) out.set(`${path}: component`, kids(x));
      for (const f of fields.get(String(x.id)) ?? []) {
        if (UNSEEN.has(f)) continue;
        if (workedOut(x, f)) {
          // #6897: pinned both ways, or scaling. One that only followed what holds it is what it is on its component; any other is said by what its pin keeps.
          if (!isSide(f) || flows(x, f) || (twin && isSize(x, f, pinnedSize(twin, f, pinOf(x, f))))) continue;
          const s = pinnedSize(x, f);
          out.set(`${path}: ${f}`, Number.isFinite(s.by) ? JSON.stringify([s.pin, Math.round(s.by * 1000) / 1000]) : UNREAD);
          continue;
        }
        const theirs = new Map(twin ? valuesOf(twin, f) : []);
        for (const [at, v] of valuesOf(x, f)) if (v === UNREAD || theirs.get(at) !== v) out.set(`${path}: ${at}`, v);
        // A binding the nested component has, taken off here.
        for (const at of theirs.keys()) if (f === 'boundVariables' && !(at.slice(f.length + 1) in ((x.boundVariables ?? {}) as object))) out.set(`${path}: ${at}`, 'none');
      }
    }
  } catch { out.set('a layer', UNREAD); }   // it holds something, and nobody can say what
  return out;
};
/** The same over a variant: every nested component's, under its path. */
export const setInsides = (snap: SnapNode): Map<string, string> => new Map([...nodesByPath(snap)].flatMap(([p, n]) =>
  [...(n.inside as (() => Map<string, string>) | undefined)?.() ?? []].map(([k, v]) => [`${p} › ${k}`, v] as const)));

/** What a person set on a merging variant and its layers, short: the check keeps it for one they edited (#5896), so an edit
 *  made since is told apart. Its measures are left out, and all but a few fields of a nested instance: an earlier set in the
 *  same run resizes and redraws those. What is set inside one is held as `setInsides` reads it off `snap`. */
export const faceMark = (node: unknown, snap: SnapNode): string => fnv(faceOf(node, undefined, true, SET_BY_HAND) + JSON.stringify([...setInsides(snap)]));
const MEASURED = new Set(['x', 'y', 'width', 'height']);
const ON_NESTED = new Set(['type', 'visible', 'rotation', 'annotations', 'exportSettings', 'devStatus', 'isMask', 'locked', 'explicitVariableModes']);
const SET_BY_HAND = (n: LiveNode, k: string): boolean => (n.type === 'INSTANCE' ? ON_NESTED.has(k) : !MEASURED.has(k));

// ---- the hash -------------------------------------------------------------------------------------------

/** FNV-1a, 32 bits, as 8 hex characters. Collisions only cost a missed hand edit on one node, and at
 *  ~30 nodes a member the 32-bit space is ample. */
const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v);
export const hashOf = (v: unknown): string => fnv(JSON.stringify(v));

const idOf = (v: unknown): string | null => {
  const id = (v as { id?: unknown } | null | undefined)?.id;
  return typeof id === 'string' ? id : null;
};

/** The numbers a variable can bind. Bound, each reads as its binding; unbound, as its value. `width` and
 *  `height` are bindable too, and read ONLY when bound: unbound they are derived (see the header). */
const BINDABLE = [
  'itemSpacing', 'counterAxisSpacing', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius',
  'strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight',
  'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'opacity',
] as const;
const BOUND_ONLY = ['width', 'height'] as const;

/** Plain properties hashed as they are. */
const AS_IS = [
  'visible', 'layoutMode', 'layoutWrap', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'primaryAxisAlignItems',
  'counterAxisAlignItems', 'strokeAlign', 'layoutGrow', 'layoutAlign', 'layoutPositioning', 'layoutSizingHorizontal',
  'layoutSizingVertical', 'constraints', 'clipsContent', 'textAutoResize', 'textAlignHorizontal', 'textAlignVertical',
  'targetAspectRatio', 'isExposedInstance',
] as const;
/** The three key lists `signatureOf` walks, for the test that holds `FIELD_KEYS` to them (#5266). */
export const SIGNATURE_LISTS: readonly (readonly string[])[] = [AS_IS, BINDABLE, BOUND_ONLY];

const boundIdOf = (p: unknown): string | null => idOf(((p as Record<string, unknown> | null)?.boundVariables as Record<string, unknown> | undefined)?.color);

/** `lean` (#3527): a bound paint's opacity reads as 1, since the host derives it from the variable (see the header). */
const paintSig = (p: unknown, lean = false): unknown => {
  const q = p as Record<string, unknown>;
  const bound = boundIdOf(p);
  const stops = Array.isArray(q.gradientStops)
    ? (q.gradientStops as Record<string, unknown>[]).map((s) => {
      const sid = idOf((s.boundVariables as Record<string, unknown> | undefined)?.color);
      return [round(s.position), sid ? `@${sid}` : JSON.stringify(s.color, (_k, v) => round(v))];
    })
    : undefined;
  return [q.type, q.visible ?? true, bound ? `@${bound}` : JSON.stringify(q.color ?? null, (_k, v) => round(v)), lean && bound ? 1 : round(q.opacity ?? 1), q.blendMode ?? 'NORMAL', stops];
};

/** The signature of one node: the string its hash is taken over. Exported for the tests, which assert
 *  what moves it and what does not. */
export const nodeSignature = (n: SnapNode): string => JSON.stringify(signatureOf(n));

const signatureOf = (n: SnapNode, lean = false): Record<string, unknown> => {
  const bv = (n.boundVariables ?? {}) as Record<string, unknown>;
  const sig: Record<string, unknown> = { type: n.type, kids: (n.children ?? []).map((c) => c.layer ?? c.name) };
  for (const k of AS_IS) if (n[k] !== undefined) sig[k] = round(n[k]);
  for (const k of BINDABLE) {
    const b = idOf(bv[k]);
    if (b) sig[k] = `@${b}`;
    else if (n[k] !== undefined) sig[k] = round(n[k]);
  }
  for (const k of BOUND_ONLY) { const b = idOf(bv[k]); if (b) sig[k] = `@${b}`; }
  // One entry for a grid (#2934). Its rows are read as whether each hugs, not how many: they come and go with the cards.
  if (n.layoutMode === 'GRID')
    sig.grid = [n.gridColumnCount, n.gridAutoTracks, n.gridItemsPositioning, ((n.gridRowSizes ?? []) as { type?: unknown }[]).every((r) => r.type === 'HUG'),
      ...(['gridColumnGap', 'gridRowGap'] as const).map((k) => { const b = idOf(bv[k]); return b ? `@${b}` : round(n[k]) ?? null; })];
  for (const k of ['fills', 'strokes'] as const) {
    const v = n[k];
    if (Array.isArray(v)) sig[k] = v.map((p) => paintSig(p, lean));
    else if (v !== undefined) { const b = (bv[k] as unknown[] | undefined)?.map(idOf); sig[k] = b ?? v; }
  }
  if (typeof n.textStyleId === 'string' && n.textStyleId) sig.textStyle = n.textStyleName ?? n.textStyleId;
  else for (const k of ['fontSize', 'lineHeight', 'fontName', 'letterSpacing'] as const) if (n[k] !== undefined) sig[k] = JSON.stringify(n[k], (_k, v) => round(v));
  if (typeof n.effectStyleId === 'string' && n.effectStyleId) sig.effectStyle = n.effectStyleName ?? n.effectStyleId;
  else if (Array.isArray(n.effects) && n.effects.length) sig.effects = JSON.stringify(n.effects, (_k, v) => round(v));
  const refs = (n.componentPropertyReferences ?? null) as Record<string, string> | null;
  if (refs && Object.keys(refs).length) sig.refs = Object.entries(refs).sort(([a], [b]) => (a < b ? -1 : 1));
  if (typeof n.characters === 'string' && !refs?.characters) sig.characters = n.characters;
  if (n.type === 'INSTANCE') {
    const m = n.mainComponent as { name?: string; key?: string; parent?: { name?: string; type?: string } | null } | undefined;
    // By name (v3): the key is the file's, and a duplicate of the file gives the main a new one.
    sig.main = m?.parent?.type === 'COMPONENT_SET' ? `${m.parent.name}/${m.name}` : m?.name ?? null;
    const props = n.componentProperties as Record<string, { type?: unknown; value?: unknown }> | undefined;
    if (props) sig.props = Object.entries(props).map(([k, p]) => [k, p?.type, p?.value]).sort(([a], [b]) => (String(a) < String(b) ? -1 : 1));
  }
  return sig;
};

/** #7101: every field a layer's record can hold, at the value it has: what `recorded-edits.ts` asks of a variant Prism3 adopted, one by one. */
export const heldFields = (n: SnapNode): Record<string, unknown> => signatureOf(n);
/** What a parent goes on writing on a child after it is built, and what only a placed layer has. */
const PLACE = ['layoutAlign', 'layoutGrow', 'layoutPositioning', 'constraints', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'layoutSizingHorizontal',
  'layoutSizingVertical', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'width', 'height', 'isExposedInstance', 'targetAspectRatio'];
const TYPE = ['textStyle', 'fontSize', 'lineHeight', 'fontName', 'letterSpacing', 'effectStyle', 'effects'];
export const linkSig = (refs: Record<string, string> | null | undefined): [string, string][] => Object.entries(refs ?? {}).filter(([k]) => k !== 'slotContentId').sort(([a], [b]) => (a < b ? -1 : 1));
/** #5890: a layer's signature in the parts `run-edits.ts` compares apart. A slot's own content link is left out: Figma merges
 *  the variants' slot properties, which re-points it with no edit. */
export const layerSig = (n: SnapNode): { own: unknown; type: unknown; place: unknown[]; links: unknown; driven: unknown } => {
  const { kids: _k, main: _m, refs: _r, ...sig } = signatureOf({ name: n.name, type: n.type, ...Object.fromEntries([...readsOf(n.type), ...GRID_KEYS].map((k) => [k, n[k]])) }, true);
  const take = (keys: readonly string[]): unknown[] => keys.map((k) => { const v = sig[k]; delete sig[k]; return v ?? null; });
  const place = take(PLACE), type = [...take(TYPE), ...n.at!.typed], driven = take(['visible', 'props']);
  return { own: [sig, n.at!.extra], type, place, driven, links: linkSig(n.componentPropertyReferences as Record<string, string> | null | undefined) };
};

/** #6864: a layer's `place` with the sizing modes that say nothing left out. */
export const placeSaid = (n: SnapNode, place: readonly unknown[]): unknown[] => { const idle: readonly string[] = filledModes(n); return idle.length ? place.map((v, i) => (idle.includes(PLACE[i]) ? null : v)) : [...place]; };
/** #6864: a layer's `place` with the fill or hug Figma works out left out: it lays out no hidden layer, so that moves when one is hidden. */
export const placeUnlaid = (place: readonly unknown[]): unknown[] => place.filter((_, i) => !PLACE[i].startsWith('layoutSizing'));
/** #6864: what an instance's main component has itself, read as `ownSignature` reads the instance. Empty where it can't be read. */
export const mainSignature = (n: SnapNode): Record<string, unknown> => {
  try { return n.main ? signatureOf(liveLayer(n.main, true), true) : {}; } catch { return {}; }
};

/** #6968: does an instance hold every field its component has at the component's own value, its size included? Its properties, its links and its
 *  place in the row aren't its component's to say, and are the caller's to ask. `false` where the component can't be read. */
export const likeMain = (n: SnapNode): boolean => {
  const main = n.main as Record<string, unknown> | null | undefined, drives = (n.componentPropertyReferences ?? {}) as Record<string, unknown>;
  try {
    if (!main || main.visible === undefined) return false;
    // A style by its id, and no text field: a component's own layer is read so.
    const mine = signatureOf({ ...n, textStyleName: undefined, effectStyleName: undefined }, true), its = mainSignature(n), fills = (k: string): boolean => n[k] === 'FILL';
    const apart = new Set<string>([...OF_TEXT, 'props', 'layoutAlign', 'layoutGrow', 'layoutPositioning', 'constraints', ...HOST_KEYS, ...filledModes(n), ...Object.keys(drives), ...['layoutSizingHorizontal', 'layoutSizingVertical'].filter(fills)]);
    return [...new Set([...Object.keys(mine), ...Object.keys(its)])].every((k) => apart.has(k) || JSON.stringify(mine[k]) === JSON.stringify(its[k]))
      && ([['width', 'layoutSizingHorizontal'], ['height', 'layoutSizingVertical']] as const).every(([k, how]) => fills(how) || Math.abs(Number(n[k]) - Number(main[k])) < 0.5);
  } catch { return false; }
};

/** THE SIZING MODES THAT SAY NOTHING (#6864): a side that fills its parent has its size from there, and Figma turns the layer's own mode
 *  on that side from AUTO to FIXED by itself when what it holds shrinks (read on a real file: Accordion's frame around its arrow).
 *  A size somebody gives it, or a hug, is no longer a fill, so `layoutSizing…` says so. */
export const filledModes = (n: Record<string, unknown>): ('primaryAxisSizingMode' | 'counterAxisSizingMode')[] => {
  if (n.layoutMode !== 'HORIZONTAL' && n.layoutMode !== 'VERTICAL') return [];
  const [along, across] = n.layoutMode === 'HORIZONTAL' ? [n.layoutSizingHorizontal, n.layoutSizingVertical] : [n.layoutSizingVertical, n.layoutSizingHorizontal];
  return [...(along === 'FILL' ? ['primaryAxisSizingMode' as const] : []), ...(across === 'FILL' ? ['counterAxisSizingMode' as const] : [])];
};
/** The layer with each of those modes the other way. */
const respelled = (n: SnapNode): SnapNode[] => filledModes(n).reduce<SnapNode[]>((all, k) => all.flatMap((x) => [x, { ...x, [k]: x[k] === 'AUTO' ? 'FIXED' : 'AUTO' }]), [n]).slice(1);

/** THE SIGNATURE WITH EACH BOUND PAINT'S OPACITY LEFT OUT (#3527), or `null` for a node that holds no bound paint. */
export const tintSignature = (n: SnapNode): string | null => {
  const bound = (['fills', 'strokes'] as const).some((k) => Array.isArray(n[k]) && (n[k] as unknown[]).some((p) => boundIdOf(p)));
  return bound ? JSON.stringify(signatureOf(n, true)) : null;
};

/** The signature keys an instance's MAIN can hand it, each with the override fields (`InstanceNode.overrides`) that
 *  mean the host set it instead. A key in a group (the corners, the stroke weights, the paints and their styles, the
 *  type) is the host's when any field of its group is overridden: the host writes the group as one. `stokeTopWeight`
 *  is the host's own spelling of that field. */
const GROUPS: readonly (readonly string[])[] = [
  ['cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius', 'bottomLeftRadius'],
  ['strokeWeight', 'strokeTopWeight', 'stokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight'],
  ['fills', 'fillStyleId'], ['strokes', 'strokeStyleId'],
  ['textStyle', 'textStyleId', 'fontSize', 'lineHeight', 'fontName', 'letterSpacing'],
  ['effects', 'effectStyle', 'effectStyleId'],
  ['props', 'componentProperties'],
];
/** Keys the host owns whatever the overrides say: what it is, which component it instantiates (a swap is the host's,
 *  and lists no override), and the references and exposure only a host layer carries. */
const HOST_KEYS = new Set(['type', 'kids', 'main', 'refs', 'isExposedInstance']);

/**
 * WHAT THE HOST ITSELF SET ON AN INSTANCE (#3474): its signature cut to the keys the host overrode, or `null` for a
 * node that is not an instance, or whose host lists no overrides. Everything else on an instance reads through from its
 * main: a field the host did not set moves when the MAIN moves (a property added to the nested component's set, its
 * stroke rebound, its paint changed), and that is an edit of the other set, never of this member. Compared in place
 * of the whole hash where both records hold it (`baselineDiff`), so a host edit (a value set, a binding swapped, an
 * override reset) still reads as one, and a change that reaches the member only through the main does not.
 */
export const ownSignature = (n: SnapNode): string | null => {
  if (n.type !== 'INSTANCE' || !Array.isArray(n.overridden)) return null;
  const over = new Set(n.overridden as string[]);
  const mine = (k: string): boolean => HOST_KEYS.has(k) || over.has(k) || GROUPS.some((g) => g.includes(k) && g.some((f) => over.has(f)));
  // Lean (#4558): a bound paint's opacity is the host's here too, as it is on the member's own nodes (`tint`, #3527).
  const sig = signatureOf(n, true);
  return JSON.stringify(Object.fromEntries(Object.entries(sig).filter(([k]) => mine(k))));
};

/**
 * WHAT THE HOST SET ON AN INSTANCE, ITS PROPERTIES READ AS ITS OWN (#4070): `ownSignature`, with `props` cut to the
 * entries set on the instance: each by its id, never a variant's, never one at the main's default. `null` where
 * `ownSignature` is. See the header for why `own` alone read a change to the nested set as a hand edit.
 */
export const instSignature = (n: SnapNode): string | null => {
  const own = ownSignature(n);
  if (own === null) return null;
  const sig = JSON.parse(own) as Record<string, unknown>;
  if (!('props' in sig)) return own;
  const defaults = (n.mainComponent as { defaults?: Record<string, unknown> } | undefined)?.defaults;
  sig.props = ownProps(n);
  return JSON.stringify(sig);
};
/** An instance's properties that aren't at its component's default, each by its id. */
export const ownProps = (n: SnapNode): [string, unknown, unknown][] => {
  const defaults = (n.mainComponent as { defaults?: Record<string, unknown> } | undefined)?.defaults;
  return Object.entries((n.componentProperties ?? {}) as Record<string, { type?: unknown; value?: unknown }>)
    .filter(([k, p]) => p?.type !== 'VARIANT' && !(defaults && propId(k) in defaults && JSON.stringify(defaults[propId(k)]) === JSON.stringify(p?.value)))
    .map(([k, p]): [string, unknown, unknown] => [propId(k), p?.type, p?.value])
    .sort(([a], [b]) => (a < b ? -1 : 1));
};

/** #6900: the fields an instance has another value of than its component (`look`), and what its layers show (`inside`). Its place and size are
 *  the layout's, its properties are `ownProps`, and what a property drives is that property's. `abs`: every value compared, short. */
export type Unlike = { look: Record<string, unknown>; inside: Inside[]; abs: Record<string, string>; shapes: Shape[] };
const unlikeMain = async (out: SnapNode, n: LiveNode, main: LiveNode, seen: Map<unknown, Record<string, unknown> | null>): Promise<Unlike | null> => {
  try {
    const bare = (x: SnapNode): Record<string, unknown> => signatureOf({ ...x, textStyleName: undefined, effectStyleName: undefined }, true);
    const mine = bare(out), its = bare(liveLayer(main, true)), said = signatureOf(out, true), drives = (out.componentPropertyReferences ?? {}) as Record<string, unknown>;
    const { said: inside, abs, shapes } = await shownInside(n, main, seen);
    // A component that can't be read has nothing to compare a look with.
    const keys = 'visible' in its ? Object.keys(mine).filter((k) => k !== 'props' && !HOST_KEYS.has(k) && !PLACE.includes(k) && !drives[k]) : [];
    for (const k of keys) abs[`.|${k}`] = hashOf(said[k]);
    return { look: Object.fromEntries(keys.filter((k) => JSON.stringify(mine[k]) !== JSON.stringify(its[k])).map((k) => [k, said[k]])), inside, abs, shapes };
  } catch { return null; }
};
/** #7096: did somebody color a combined shape in an icon, or put its component's color back? One in its component's color both times follows it, so an
 *  icon recolored is nobody's edit here; one not in both is an icon drawn again, which the icon's value above says. */
const shapesMoved = (a: readonly Shape[] | undefined, b: readonly Shape[] | undefined): boolean => !!a && !!b
  && a.some(([id, ink, own]) => { const now = b.find((x) => x[0] === id); return !!now && now[1] !== ink && !(own && now[2]); });
/** #6900: did somebody change what a nested part shows, between two reads of it? Only a value one of them has of its own counts, and only where
 *  both read it: an update of the nested set moves the rest. */
export const unlikeMoved = (a: unknown, b: unknown): boolean => {
  const x = a as Unlike | null | undefined, y = b as Unlike | null | undefined;
  if (!x || !y) return false;
  if (shapesMoved(x.shapes, y.shapes)) return true;
  const own = (u: Unlike): string[] => [...Object.keys(u.look).map((k) => `.|${k}`), ...u.inside.map((e) => `${e.at}|${e.k}|${e.prop ?? ''}`)];
  return [...own(x), ...own(y)].some((k) => !(k === ICON && x.abs[VECTORS] !== y.abs[VECTORS]) && x.abs[k] !== undefined && y.abs[k] !== undefined && x.abs[k] !== y.abs[k]);
};
/** #6921: whether an auto-layout box counts its strokes in its layout, or `null` for a layer Figma has no such setting on. One on an instance
 *  is its component's. */
export const strokesInOf = (n: SnapNode): string | null =>
  (n.type === 'INSTANCE' || !n.layoutMode || n.layoutMode === 'NONE' || typeof n.strokesIncludedInLayout !== 'boolean' ? null : n.strokesIncludedInLayout ? '1' : '0');
/** #6900: what is set on an instance, by value, or `null` where the host lists no overrides (it is then compared whole). `''` for nothing. */
export const heldSignature = (n: SnapNode): string | null => {
  if (n.type !== 'INSTANCE' || !Array.isArray(n.overridden)) return null;
  const props = ownProps(n), u = n.unlike as Unlike | null | undefined;
  return props.length || (u && (Object.keys(u.look).length || u.inside.length)) ? JSON.stringify([props, u?.look ?? {}, (u?.inside ?? []).map((e) => [e.at, e.k, e.prop ?? '', e.v])]) : '';
};

/**
 * THE FIELDS A NODE'S SIGNATURE CAN HOLD (#5266), in a fixed order: a field's position here is its code in
 * `Baseline.fields`. Typed out, not derived from the lists `signatureOf` reads, so a key the signature gains without
 * an entry here is caught by `test-update-components.ts`'s `cause/every field listed`, never silently filed under the
 * wrong name. Append only: moving or removing an entry renames every recorded field, so it raises `FIELDS_V`.
 */
export const FIELD_KEYS = [
  'type', 'kids', 'visible', 'layoutMode', 'layoutWrap', 'primaryAxisSizingMode', 'counterAxisSizingMode',
  'primaryAxisAlignItems', 'counterAxisAlignItems', 'strokeAlign', 'layoutGrow', 'layoutAlign', 'layoutPositioning',
  'layoutSizingHorizontal', 'layoutSizingVertical', 'constraints', 'clipsContent', 'textAutoResize', 'textAlignHorizontal',
  'textAlignVertical', 'targetAspectRatio', 'isExposedInstance', 'itemSpacing', 'counterAxisSpacing', 'paddingTop',
  'paddingRight', 'paddingBottom', 'paddingLeft', 'cornerRadius', 'topLeftRadius', 'topRightRadius', 'bottomRightRadius',
  'bottomLeftRadius', 'strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight',
  'minWidth', 'maxWidth', 'minHeight', 'maxHeight', 'opacity', 'width', 'height', 'fills', 'strokes', 'textStyle',
  'fontSize', 'lineHeight', 'fontName', 'letterSpacing', 'effectStyle', 'effects', 'refs', 'characters', 'main', 'props', 'grid',
] as const;
export const FIELDS_V = 1;
/** The code a field outside `FIELD_KEYS` is recorded under, so the diagnostic still says one moved. */
const UNLISTED = 'zz';

/** A node's field digest: each signature field as its code and a three-hex hash of its value. */
export const fieldDigest = (n: SnapNode): string =>
  Object.entries(signatureOf(n)).map(([k, v]) => {
    const i = (FIELD_KEYS as readonly string[]).indexOf(k);
    return `${i < 0 ? UNLISTED : i.toString(36).padStart(2, '0')}${fnv(JSON.stringify(v)).slice(0, 3)}`;
  }).sort().join('');

const decodeDigest = (s: string): Map<string, string> => {
  const out = new Map<string, string>();
  for (let i = 0; i + 5 <= s.length; i += 5) {
    const code = s.slice(i, i + 2);
    const name = code === UNLISTED ? 'a field this plugin does not list' : FIELD_KEYS[parseInt(code, 36)] ?? `field #${code}`;
    out.set(name, `${out.get(name) ?? ''}${s.slice(i + 2, i + 5)}`);
  }
  return out;
};

/** The fields that differ at a path, or `null` where either record holds no field digest there. */
const fieldsAt = (stored: Baseline, now: Baseline, p: string): string[] | null => {
  const digests = stored.fv === FIELDS_V && now.fv === FIELDS_V;
  const a = digests ? stored.fields?.[p] : undefined, b = digests ? now.fields?.[p] : undefined;
  if (a === undefined || b === undefined) return null;
  const x = decodeDigest(a), y = decodeDigest(b);
  return [...new Set([...x.keys(), ...y.keys()])].filter((k) => x.get(k) !== y.get(k)).sort();
};

/** Which check flagged a path: the hash `baselineDiff` compared there, or the path's being added or removed. */
export type CauseVia = 'ink' | 'words' | 'held' | 'strokesIn' | 'settings' | 'inst' | 'own' | 'tint' | 'nodes' | 'art' | 'place' | 'reactions' | 'added' | 'removed';
/** One flagged path and why: the comparison that flagged it, and the fields that differ from the record (`null` where
 *  the record holds no field digest for it: written before #5266, or under another `fv`). */
export type HandEditCause = { path: string; via: CauseVia; fields: string[] | null };

/**
 * WHY A MEMBER READS AS HAND-EDITED (#5266): each path `baselineDiff` reports, with the comparison that flagged it and
 * the fields whose hash differs from the record. Read only; it decides nothing. A field present on one side only is
 * listed too (a binding added or dropped reads as its field).
 */
export const handEditCauses = (stored: Baseline, now: Baseline): HandEditCause[] => {
  const d = baselineDiff(stored, now);
  const viaOf = (p: string): CauseVia => {
    if (p === REACTIONS_PATH) return 'reactions';
    if (inkDiffers(stored, now, p)) return 'ink';
    if (wordsDiffer(stored, now, p)) return 'words';
    if (strokesInDiffer(stored, now, p)) return 'strokesIn';
    if (settingsMoved(stored, now, p).length && !restDiffers(stored, now, p) && !heldDiffers(stored, now, p) && !shapesDiffer(stored, now, p)) return 'settings';
    if (!hashDiffers(stored, now, p) && !artDiffers(stored, now, p)) return 'place';
    if (stored.inst?.[p] !== undefined && now.inst?.[p] !== undefined) return now.inst[p] !== stored.inst[p] ? 'inst' : heldDiffers(stored, now, p) || shapesDiffer(stored, now, p) ? 'held' : 'art';
    if (stored.own?.[p] !== undefined && now.own?.[p] !== undefined) return now.own[p] !== stored.own[p] ? 'own' : 'art';
    if (stored.tint?.[p] !== undefined && now.tint?.[p] !== undefined) return now.tint[p] !== stored.tint[p] ? 'tint' : 'art';
    return now.nodes[p] !== stored.nodes[p] ? 'nodes' : 'art';
  };
  // A setting is named whether or not the record can name the rest.
  const moved = (p: string, via: CauseVia): string[] | null => { const f = fieldsAt(stored, now, p), set = settingsMoved(stored, now, p); return !set.length || (!f && via !== 'settings') ? f : [...(f ?? []), ...set]; };
  return [
    ...d.changed.map((p) => { const via = viaOf(p); return { path: p, via, fields: p === REACTIONS_PATH ? null : moved(p, via) }; }),
    ...d.added.map((p) => ({ path: p, via: 'added' as const, fields: null })),
    ...d.removed.map((p) => ({ path: p, via: 'removed' as const, fields: null })),
  ];
};

/** The run-log line for one flagged path (#5266): set › member › path, the fields, and the comparison that flagged it. */
export const handEditCauseLine = (set: string, member: string, c: HandEditCause): string =>
  `[prism3 #5266] hand edit read on ${set} › ${member} › ${c.path}: ${
    c.via === 'added' ? 'a layer the record does not hold (added)' : c.via === 'removed' ? 'a layer the record holds is gone (removed)'
      : c.via === 'reactions' ? 'its prototype reactions'
      : c.via === 'ink' ? 'the color of the words inside it'
      : c.via === 'words' ? 'the words inside it'
      : c.via === 'place' ? 'where it sits, or its size (moved or resized)'
      : c.via === 'strokesIn' ? 'whether its strokes are included in its layout'
        : c.fields === null ? 'fields not recorded (a record from before #5266)'
          : c.fields.length ? c.fields.join(', ') : 'no recorded field differs (an update that kept this edit, an artwork change or a hash collision can each read this way)'
  } — compared by ${c.via}`;

/** Every node of a snapshot under its path: `.` for the member root, then child names joined by `/`, and
 *  `#2`, `#3` … on a sibling whose name an earlier sibling already used. By name, so a reordered child
 *  keeps its path and its own hash; the reorder shows in the parent's child list instead. */
export const nodesByPath = (root: SnapNode): Map<string, SnapNode> => {
  const out = new Map<string, SnapNode>();
  const walk = (n: SnapNode, path: string): void => {
    out.set(path, n);
    const seen = new Map<string, number>();
    for (const c of n.children ?? []) {
      const at = c.name.replace(/^↳ /, '');   // as `plainPaths` reads a record's
      const k = (seen.get(at) ?? 0) + 1;
      seen.set(at, k);
      const seg = k === 1 ? at : `${at}#${k}`;
      walk(c, path === '.' ? seg : `${path}/${seg}`);
    }
  };
  walk(root, '.');
  return out;
};

/** One layer's hashes, as `baselineOf` takes them. */
type Hashes = { nodes: string; tint?: string; own?: string; inst?: string; instTwin?: string };
const hashesOf = (n: SnapNode): Hashes => Object.fromEntries(Object.entries({ nodes: nodeSignature(n), tint: tintSignature(n), own: ownSignature(n), inst: instSignature(n), instTwin: instTwin(n) })
  .flatMap(([k, s]) => (s === null ? [] : [[k, fnv(s)]]))) as Hashes;

/** The baseline of a snapshot. The root's own NAME is not hashed (its type and contents are): a rename in
 *  place is the update's own business, through the rename ledger, and must not read as a hand edit. */
export const baselineOf = (snap: SnapNode): Baseline => {
  const nodes: Record<string, string> = {};
  const art: Record<string, string> = {};
  const own: Record<string, string> = {};
  const tint: Record<string, string> = {};
  const inst: Record<string, string> = {};
  const twin: Record<string, string> = {};
  const filled: Record<string, Hashes[]> = {};
  const fields: Record<string, string> = {};
  const place: Record<string, Placed> = {};
  const settings: Record<string, Settings> = {};
  let ink: Record<string, string> | undefined, words: Record<string, string> | undefined, held: Record<string, string> | undefined;
  const strokesIn: Record<string, string> = {}, shapes: Record<string, Shape[]> = {};
  for (const [path, n] of nodesByPath(snap)) {
    if (typeof n.innerInk === 'string') { ink ??= {}; if (n.innerInk) ink[path] = fnv(n.innerInk); }
    if (Array.isArray(n.innerWords)) { words ??= {}; if (n.innerWords.length) words[path] = hashOf((n.innerWords as InnerWord[]).map((w) => [w.part, w.id, w.value])); }
    const h = heldSignature(n);
    if (h !== null) { held ??= {}; if (h) held[path] = fnv(h); }
    const drawn = (n.unlike as Unlike | null | undefined)?.shapes;
    if (drawn?.length) shapes[path] = drawn;
    const s = strokesInOf(n);
    if (s !== null) strokesIn[path] = s;
    if (n.settings && Object.keys(n.settings).length) settings[path] = n.settings;
    nodes[path] = fnv(nodeSignature(n));
    fields[path] = fieldDigest(n);
    const t = tintSignature(n);
    if (t !== null) tint[path] = fnv(t);
    const o = ownSignature(n);
    if (o !== null) own[path] = fnv(o);
    const i = instSignature(n);
    if (i !== null) inst[path] = fnv(i);
    const tw = instTwin(n);
    if (tw !== null) twin[path] = fnv(tw);
    const sig = artworkSignature(n);
    if (sig !== null) art[path] = fnv(sig);
    const spot = path === '.' ? undefined : spotOf(n, n.parent as Record<string, unknown> | undefined, n.main as Record<string, unknown> | undefined);
    if (spot?.every((x) => [x.at, x.size, x.box].every(Number.isFinite))) place[path] = spot.map((x) => [round(x.at), round(x.size), round(x.box), x.pin, x.own ? 1 : 0]) as Placed;
    const other = respelled(n);
    if (other.length) filled[path] = other.map(hashesOf);
  }
  const b: Baseline = { v: BASELINE_V, nodes, ...(snap.reactions ? { reactions: fnv(reactionsSignature(snap.reactions)) } : {}), ...(Object.keys(art).length ? { art } : {}), ...(Object.keys(own).length ? { own } : {}), ...(Object.keys(tint).length ? { tint } : {}), ...(Object.keys(inst).length ? { inst } : {}), ...(ink ? { ink } : {}), ...(words ? { words } : {}), ...(held ? { held } : {}), ...(Object.keys(shapes).length ? { shapes } : {}), ...(Object.keys(place).length ? { place } : {}), ...(snap.settings ? { settings } : {}), fields, fv: FIELDS_V };
  // Never recorded: non-enumerable, so neither a copy nor the JSON written holds it.
  Object.defineProperty(b, 'strokesIn', { value: strokesIn, enumerable: false });
  Object.defineProperty(b, 'instTwin', { value: twin, enumerable: false });
  Object.defineProperty(b, 'instSized', { value: (p: string, moved: string[] | null) => sizedTwins(nodesByPath(snap).get(p), moved).map(fnv), enumerable: false });
  Object.defineProperty(b, 'filled', { value: filled, enumerable: false });
  Object.defineProperty(b, 'size', { value: sizeOf(snap), enumerable: false });
  return b;
};

/** The ARTWORK a node holds (#2343 PR 2): the geometry of its VECTOR children, in order, or `null` for a node that
 *  holds none. Exported for the tests, which assert a redraw moves it and a recolor or a resize does not. */
export const artworkSignature = (n: SnapNode): string | null => {
  const vecs = (n.children ?? []).filter((c) => c.type === 'VECTOR');
  if (!vecs.length) return null;
  return JSON.stringify(vecs.map((v) => JSON.stringify(v.vectorPaths ?? null, (_k, x) => round(x))));
};

/**
 * THE SAME INSTANCE WITH NO PROPERTY OF ITS OWN, SPELLED THE OTHER WAY (#5648). An instance no property is set on reads
 * with no `props` while the host lists no `componentProperties` override, and with `props: []` while it does but nothing
 * is left under it: the nested set lost the property a person had set, or the value went back to the default. Both say
 * the same thing, so this is the signature `instSignature` did not give, or `null` where a property is set on the
 * instance. Compared as well (`hashDiffers`), never recorded: a record in either spelling holds as it was written.
 */
export const instTwin = (n: SnapNode): string | null => {
  const inst = instSignature(n);
  if (inst === null) return null;
  const { props, ...rest } = JSON.parse(inst) as Record<string, unknown> & { props?: unknown[] };
  if (props) return props.length ? null : JSON.stringify(rest);
  const listed = instSignature({ ...n, overridden: [...(n.overridden as string[]), 'componentProperties'] })!;
  return (JSON.parse(listed) as { props?: unknown[] }).props?.length === 0 ? listed : null;
};

/**
 * THE SAME INSTANCE WITH ITS COMPONENT'S OWN SIZE LISTED, OR NOT (#6900). Figma lists `height` and `width` on a part once a text or a switch is set
 * on it, though the size still follows the component. So where the component binds a side and the part has the same binding, a record that holds
 * the side and one that doesn't say the same thing. Compared, never recorded, as `instTwin` is.
 */
/** `moved`: the fields that differ from the record, or `null` where it can't say. */
const sizedTwins = (n: SnapNode | undefined, moved: string[] | null): string[] => (n ? [n, ...respelled(n)].flatMap((x) => sizedAs(x, moved)) : []);
type BoundSide = (typeof BOUND_ONLY)[number];
const FLOOR = { width: { min: 'minWidth', sizing: 'layoutSizingHorizontal' }, height: { min: 'minHeight', sizing: 'layoutSizingVertical' } } as const;
/**
 * THE SIDES WHOSE FIXED SIZE BECAME A FLOOR (#6922). Button and Pagination item had their height fixed to a variable, and since 12-21 they hug
 * above that same variable as a minimum. A part of one, with its height listed, was recorded with the old binding, which its component took away.
 *
 * ONLY WHERE THE SIZE IS NOBODY'S: the component binds the floor and no size, and the part does just the same, hugging as it does. Dragged or
 * typed, a size is fixed, and one bound by hand is bound, so both stay edits, and so does a side the host doesn't say this of. The other side
 * has to be nobody's too (`follows`), since no hash holds a width dragged by hand. Nor does one hold a fill set or taken off that Figma doesn't
 * list, so the record's field digest is asked for that, and one that can't say keeps a part that fills. The rest must still give the recorded hash.
 */
const nowFloored = (n: SnapNode, moved: string[] | null): BoundSide[] => {
  const main = n.main as Record<string, unknown> | null | undefined;
  const bound = (x: Record<string, unknown>, k: string): string | null => idOf((x.boundVariables as Record<string, unknown> | undefined)?.[k]);
  if (!main || moved?.some((f) => f === 'layoutGrow' || f === 'layoutAlign')) return [];
  const follows = (k: BoundSide): boolean => {
    const how = n[FLOOR[k].sizing];
    return (how === 'FILL' && moved !== null) || (how === main[FLOOR[k].sizing] && (how === 'HUG' || (how === 'FIXED' && bound(n, k) === bound(main, k) && (bound(n, k) !== null || round(n[k]) === round(main[k])))));
  };
  return !BOUND_ONLY.every(follows) ? [] : BOUND_ONLY.filter((k) => n[FLOOR[k].sizing] === 'HUG' && !bound(n, k) && bound(main, FLOOR[k].min) !== null);
};
const sizedAs = (n: SnapNode, moved: string[] | null): string[] => {
  if (n.type !== 'INSTANCE' || !Array.isArray(n.overridden)) return [];
  let theirs: Record<string, unknown> = {}, before: BoundSide[] = [];
  try { theirs = ((n.main as Record<string, unknown> | null | undefined)?.boundVariables ?? {}) as Record<string, unknown>; before = nowFloored(n, moved); } catch { return []; }
  const own = { ...(n.boundVariables as Record<string, unknown> | undefined) };
  // #6922: read as it was built, with the size where the floor is now.
  for (const k of before) own[k] = own[FLOOR[k].min];
  const sides = BOUND_ONLY.filter((k) => before.includes(k) || (idOf(theirs[k]) !== null && idOf(theirs[k]) === idOf(own[k])));
  const rest = (n.overridden as string[]).filter((k) => !(sides as string[]).includes(k));
  return !sides.length ? [] : [[], ...sides.map((k) => [k]), sides].flatMap((also) => { const as = { ...n, boundVariables: own, overridden: [...rest, ...also] } as SnapNode; return [instSignature(as), instTwin(as)].filter((x): x is string => x !== null); });
};

type DataNode = { id?: unknown; getSharedPluginData?: (ns: string, k: string) => string; setSharedPluginData?: (ns: string, k: string, v: string) => void };

/** The format (`v`) of the record a member carries, whatever it is, or `null` for none or an unreadable one: tells a
 *  member whose record is from an earlier format (and so is not read) from one that never had a record. */
export const recordFormat = (node: unknown): number | null => {
  try {
    const raw = (node as DataNode).getSharedPluginData?.(NS, BASELINE_KEY) ?? '';
    const v = raw ? (JSON.parse(raw) as { v?: unknown }).v : null;
    return typeof v === 'number' ? v : null;
  } catch { return null; }
};

/** #5789 — paths stored as JSON, each layer name read without a leading `↳ `: a record written before a slot was read under
 *  its part's name holds Banner's as `content/↳ body content`. The hashes beside them are as they were. */
export const plainPaths = (raw: string): string => raw.replace(/(["/])↳ /g, '$1');

/** The stored baseline, or `null` for a member that has none, an unreadable one, or one in another `v`. */
export const readBaseline = (node: unknown): Baseline | null => {
  let raw = '';
  try { raw = (node as DataNode).getSharedPluginData?.(NS, BASELINE_KEY) ?? ''; } catch { return null; }
  if (!raw) return null;
  try {
    const b = JSON.parse(plainPaths(raw)) as Baseline;
    return b && b.v === BASELINE_V && b.nodes && typeof b.nodes === 'object' ? b : null;
  } catch { return null; }
};

/** Snapshot the member as it stands, and store that as its baseline. Returns the baseline written. `during` (#5890) says
 *  what a person changed on it since it was built, which is recorded as an edit. */
export const writeBaseline = async (node: unknown, during?: (snap: SnapNode) => Edits): Promise<Baseline> => {
  let id = '';
  try { id = String((node as { id?: unknown }).id ?? ''); } catch { id = ''; }
  const snap = await snapshotMember(node, !!during), now = baselineOf(snap), e = during?.(snap);
  const b: Baseline = { ...(e ? asEdited(now, null, e) : now), ...(id ? { id } : {}) };
  (node as DataNode).setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(b));
  return b;
};

/** Does the ink on the words inside the instance at `p` differ (#3038)? Only where BOTH records say which instances have one. */
const inkDiffers = (stored: Baseline, now: Baseline, p: string): boolean => !!stored.ink && !!now.ink && stored.ink[p] !== now.ink[p];
/** And the words set inside it (#2781), the same way. */
const wordsDiffer = (stored: Baseline, now: Baseline, p: string): boolean => !!stored.words && !!now.words && stored.words[p] !== now.words[p];
/** And what is set on it by value (#6900), the same way. */
const heldDiffers = (stored: Baseline, now: Baseline, p: string): boolean => !!stored.held && !!now.held && stored.held[p] !== UNKNOWN_HELD && stored.held[p] !== now.held[p];
/** And the combined shapes in its icon (#7096), the same way. */
const shapesDiffer = (stored: Baseline, now: Baseline, p: string): boolean => shapesMoved(stored.shapes?.[p], now.shapes?.[p]);
/** And whether its strokes count in its layout (#6921), only where both say. */
const strokesInDiffer = (stored: Baseline, now: Baseline, p: string): boolean => stored.strokesIn?.[p] !== undefined && now.strokesIn?.[p] !== undefined && stored.strokesIn[p] !== now.strokesIn[p];
/** `held` of a layer an update kept, whose record had none: no answer, so the next check reads it as the old record again. */
export const UNKNOWN_HELD = '?';
/** #6900: WHAT A RECORD WITH NO `held` LEAVES OPEN at an instance. Its field digest still says whether a value moved since, whatever the list
 *  named: `props`, a property did, though the list names none; `look`, a field did; `inside`, what a layer in it shows that its
 *  component's doesn't, which no record held. The caller asks the plan whether that is Prism3's own; if not, nobody can say, and it is kept. */
export const heldDoubt = (stored: Baseline, now: Baseline, p: string, n: SnapNode): { props: boolean; look: boolean; inside: Inside[] } | null => {
  if (stored.nodes[p] === undefined || heldSignature(n) === null || (stored.held && stored.held[p] !== UNKNOWN_HELD)) return null;
  const moved = fieldsAt(stored, now, p), over = n.overridden as string[], u = n.unlike as Unlike | null | undefined;
  const open = (k: string): boolean => (stored.unproven?.includes(p) ?? false) || (moved ? moved.includes(k) : stored.nodes[p] !== now.nodes[p]);
  const listed = (k: string): boolean => over.includes(k) || GROUPS.some((g) => g.includes(k) && g.some((f) => over.includes(f)));
  // The color of the words inside is in `ink`, and the words in `words`, where the record holds them.
  const same = (k: 'ink' | 'words'): boolean => now[k]?.[p] !== undefined && stored[k]?.[p] === now[k]![p];
  const inside = (u?.inside ?? []).filter((e) => !(e.k === 'fills' && same('ink')) && !(e.k === 'prop' && typeof e.raw === 'string' && same('words')));
  return { props: !listed('props') && open('props'), look: Object.keys(u?.look ?? {}).some((k) => !listed(k) && open(k)), inside };
};
/** Does path `p`, held by both records, differ? The comparison `baselineDiff` makes there: an instance's own properties
 *  (#4070, in either spelling of none set, #5648), else its own part (#3474), else the node without its bound paints' opacity (#3527), each where BOTH records
 *  hold it, else the whole hash. */
const hashDiffers = (stored: Baseline, now: Baseline, p: string): boolean =>
  inkDiffers(stored, now, p) || wordsDiffer(stored, now, p) || heldDiffers(stored, now, p) || shapesDiffer(stored, now, p) || strokesInDiffer(stored, now, p) || settingsMoved(stored, now, p).length > 0 || restDiffers(stored, now, p);
/** #6900: is what is set by value the only thing that differs at `p`? */
export const heldAlone = (stored: Baseline, now: Baseline, p: string): boolean =>
  heldDiffers(stored, now, p) && !shapesDiffer(stored, now, p) && !inkDiffers(stored, now, p) && !wordsDiffer(stored, now, p) && !strokesInDiffer(stored, now, p) && !settingsMoved(stored, now, p).length && !restDiffers(stored, now, p) && !artDiffers(stored, now, p) && !placeDiffers(stored, now, p);
const restDiffers = (stored: Baseline, now: Baseline, p: string): boolean => sigDiffers(stored, now, p)
  // #6864: nor where only a sizing mode that says nothing does. Never recorded, so an earlier record holds as it was written.
  && !now.filled?.[p]?.some((x) => !sigDiffers(stored, { ...now, ...Object.fromEntries(Object.entries(x).map(([k, v]) => [k, { [p]: v }])) } as Baseline, p));
const sigDiffers = (stored: Baseline, now: Baseline, p: string): boolean => {
  if (stored.inst?.[p] !== undefined && now.inst?.[p] !== undefined) return now.inst[p] !== stored.inst[p] && now.instTwin?.[p] !== stored.inst[p] && !now.instSized?.(p, fieldsAt(stored, now, p)).includes(stored.inst[p]);
  if (stored.own?.[p] !== undefined && now.own?.[p] !== undefined) return now.own[p] !== stored.own[p];
  if (stored.tint?.[p] !== undefined && now.tint?.[p] !== undefined) return now.tint[p] !== stored.tint[p];
  return now.nodes[p] !== stored.nodes[p];
};
/** Does path `p`'s artwork differ (#2343 PR 2)? Only where BOTH records hold it. */
const artDiffers = (stored: Baseline, now: Baseline, p: string): boolean =>
  stored.art?.[p] !== undefined && now.art?.[p] !== undefined && now.art[p] !== stored.art[p];

/** Did somebody move or resize the layer at `p` (#6294)? Only where BOTH records say where it sits. */
export const placeDiffers = (stored: Baseline, now: Baseline, p: string): boolean => {
  const a = stored.place?.[p], b = now.place?.[p], read = (l: Placed): Spot => l.map(([at, size, box, pin, own]) => ({ at, size, box, pin, own: own === 1 }));
  return !!a && !!b && !sameSpot(read(a), read(b), true);
};

/** #5896: does the record at `p` show a layer built with the `keys` fields of `n`? By its whole hash, or, where another field
 *  was edited since, by its field digest. A record with neither can't show it, so it doesn't. */
export const builtWith = (stored: Baseline, p: string, n: SnapNode, keys: readonly string[]): boolean => {
  if (stored.nodes[p] === undefined) return false;
  const alone = baselineOf(n), at = { ...alone, nodes: { [p]: alone.nodes['.'] } };
  for (const k of ['own', 'tint', 'inst', 'art', 'fields'] as const) if (alone[k]) at[k] = { [p]: alone[k]!['.'] };
  return !hashDiffers(stored, at, p) || fieldsAt(stored, at, p)?.some((f) => keys.includes(f)) === false;
};

/** The paths whose hash differs between a stored baseline and a current one, and the paths present in
 *  only one of them. A child a designer added appears as `added`; one they deleted, as `removed`. */
export const baselineDiff = (stored: Baseline, now: Baseline): { changed: string[]; added: string[]; removed: string[] } => {
  const changed: string[] = [], added: string[] = [], removed: string[] = [];
  for (const p of Object.keys(stored.nodes)) {
    if (!(p in now.nodes)) removed.push(p);
    else if (hashDiffers(stored, now, p)) changed.push(p);
  }
  for (const p of Object.keys(now.nodes)) if (!(p in stored.nodes)) added.push(p);
  // The member's reactions (#2466), only where BOTH records hold them: an earlier record makes no claim about them.
  if (stored.reactions !== undefined && now.reactions !== undefined && stored.reactions !== now.reactions) changed.push(REACTIONS_PATH);
  // The artwork (#2343 PR 2), node by node, only where BOTH records hold it: a redraw reads at the frame holding the
  // vectors, once, whether or not its own hash moved too.
  for (const p of Object.keys(stored.art ?? {})) if (artDiffers(stored, now, p) && !changed.includes(p)) changed.push(p);
  for (const p of Object.keys(stored.place ?? {})) if (placeDiffers(stored, now, p) && !changed.includes(p)) changed.push(p);
  return { changed, added, removed };
};

/** #6969: the paths of a variant an update finished that hold an edit a person accepted: those kept under Accept, and those kept that agree with
 *  the record they had, so it was accepted before. One changed while the update ran isn't: nobody was asked about it. */
export const acceptedIn = (prior: Baseline | null, now: Baseline, keep: Iterable<string>, accept: boolean, since?: Edits): string[] => {
  const differs = new Set(prior ? baselineDiff(prior, now).changed : []);
  return [...keep].filter((p) => !since?.changed.has(p) && (accept || (!!prior && (p === REACTIONS_PATH || prior.nodes[p] !== undefined) && !differs.has(p))));
};

/** A path recorded in the current format (#5389): it holds a field digest under this `FIELDS_V`, which only a record
 *  written since #5266 holds, beside every hash older than it. */
const currentAt = (b: Baseline, p: string): boolean => b.fv === FIELDS_V && b.fields?.[p] !== undefined;

/** A hash no node has: a path recorded with it reads as edited by hand whatever it holds. */
const EDITED = 'edited';
/**
 * #5890: `now` WITH EACH OF A PERSON'S EDITS LEFT AS ONE, so the next check finds it. A changed path takes the hashes `was`
 * holds for it, or one that never matches where those would read as unedited (a rotation, which no hash holds). A layer they
 * added is left out of the record, and one they deleted is put back in it.
 */
export const asEdited = (now: Baseline, was: Baseline | null, e: Edits): Baseline => {
  const out = JSON.parse(JSON.stringify(now)) as Baseline;
  const maps = ['nodes', 'art', 'own', 'tint', 'inst', 'ink', 'words', 'held', 'shapes', 'place', 'settings', 'fields'] as const;
  const put = (p: string, from: Baseline | null): void => {
    for (const k of maps) {
      if (k === 'settings' && from && !from.settings) continue;   // from before it, so it has nothing to say
      const v = from && (k !== 'fields' || from.fv === out.fv) ? from[k]?.[p] : undefined;
      if (v !== undefined) ((out[k] ??= {}) as Record<string, unknown>)[p] = v; else delete out[k]?.[p];
    }
  };
  for (const p of e.changed) {
    if (p === REACTIONS_PATH) { out.reactions = was?.reactions !== undefined && was.reactions !== now.reactions ? was.reactions : EDITED; continue; }
    if (now.nodes[p] === undefined) continue;
    put(p, was);
    if (out.nodes[p] === undefined || !(hashDiffers(out, now, p) || artDiffers(out, now, p) || placeDiffers(out, now, p))) { put(p, null); out.nodes[p] = EDITED; }
  }
  for (const p of e.added) put(p, null);
  for (const p of e.removed) if (now.nodes[p] === undefined) out.nodes[p] = was?.nodes[p] ?? EDITED;
  return out;
};

/**
 * #6660: A VARIANT THE UPDATE DOESN'T WRITE STILL LOSES A PROPERTY THE SET LOSES, and a text gets its own words back with it. Neither
 * is a hand edit, so its records say what Prism3 did. `snap` is the variant before the set's writes, and `to` what each link reads
 * after them, or `undefined` where it went. Each layer those links change takes the hashes `snap` has with them changed, where the
 * record agreed with `snap` before. They come from `snap`, never from the layer now, so an edit made since still reads as one.
 */
export const recordLinks = (node: unknown, snap: SnapNode, to: (link: string) => string | undefined): void => {
  const n = node as DataNode, was = baselineOf(snap);
  for (const x of nodesByPath(snap).values()) {
    const refs = x.componentPropertyReferences as Record<string, string> | null | undefined;
    if (refs) x.componentPropertyReferences = Object.fromEntries(Object.entries(refs).flatMap(([f, k]) => { const now = to(k); return now === undefined ? [] : [[f, now]]; }));
  }
  const now = baselineOf(snap), moved = Object.keys(now.nodes).filter((p) => now.nodes[p] !== was.nodes[p]);
  for (const [key, stored] of [[BASELINE_KEY, readBaseline(node)], [LEFT_KEY, leftRecord(n)]] as const) {
    const paths = stored ? moved.filter((p) => stored.nodes[p] !== undefined && !hashDiffers(stored, was, p)) : [];
    if (!stored || !paths.length) continue;
    const next = { ...stored } as Record<string, unknown>;
    for (const k of ['nodes', 'own', 'tint', 'inst', ...(stored.fv === now.fv ? ['fields' as const] : [])] as const)
      for (const p of paths) if (stored[k]?.[p] !== undefined && now[k]?.[p] !== undefined) next[k] = { ...(next[k] as Record<string, string>), [p]: now[k]![p] };
    n.setSharedPluginData?.(NS, key, JSON.stringify(next));
  }
};

/** #5890: write `snap` as how an update left a member, with a person's edits left as edits (`asEdited`) against `was`. */
export const recordLeft = (node: unknown, snap: SnapNode, was: Baseline | null, e: Edits | null): void => {
  // A hash that differs only by a nested component's earlier name can't stand for the edit: it reads as none (`withRenamedMains`).
  const n = node as DataNode, now = baselineOf(snap), record = e ? asEdited(now, withRenamedMains(was, now, snap), e) : now;
  // A member with no as-built record is brought to the plan unasked, so an edit found on it gives it one.
  if (e && !readBaseline(node)) { markUnproven(node); n.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify({ ...record, ...(n.id ? { id: String(n.id) } : {}) })); }
  n.setSharedPluginData?.(NS, LEFT_KEY, JSON.stringify(record));
  n.setSharedPluginData?.(NS, UPDATING_KEY, ` ${(n.getSharedPluginData?.(NS, UPDATING_KEY) ?? '').trim()}`);
};
/** Record how a marked member stands now (`LEFT_KEY`), or clear the record of one no longer marked. NEVER THROWS: with no
 *  record, the member reads as one the build was part-way through, as it did before #5891. `during` (#5890) says what a
 *  person changed on it while the update ran, so none of that is recorded as the update's own. */
export const leaveMember = async (node: unknown, during?: (snap: SnapNode) => Edits | null): Promise<void> => {
  const n = node as DataNode;
  try {
    // The build never reached it, so the record from before its pass still stands. Taken again, it would hold an edit made
    // while the run went on as the update's own.
    const left = readLeft(node);
    if (left && !during) return;
    const marked = (): string => n.getSharedPluginData?.(NS, UPDATING_KEY) ?? '';
    if (marked()) {
      const snap = await snapshotMember(node, !!during), e = during?.(snap) ?? null;
      if (left && !e) return;
      recordLeft(node, snap, left ?? leftRecord(n), e);
    } else if (n.getSharedPluginData?.(NS, LEFT_KEY)) n.setSharedPluginData?.(NS, LEFT_KEY, '');
  } catch { /* read as part-way through */ }
};
const leftRecord = (n: DataNode): Baseline | null => {
  try {
    const b = JSON.parse(plainPaths(n.getSharedPluginData?.(NS, LEFT_KEY) || 'null')) as Baseline | null;
    return b && b.v === BASELINE_V && !!b.nodes && typeof b.nodes === 'object' ? b : null;
  } catch { return null; }
};
/** The record of how an update left this member, while it still describes it. */
export const readLeft = (node: unknown): Baseline | null => {
  try { return (node as DataNode).getSharedPluginData?.(NS, UPDATING_KEY)?.startsWith(' ') ? leftRecord(node as DataNode) : null; } catch { return null; }
};

/** #7098: THE VARIANTS AN UPDATE IS ADDING, by the name each has in the file, kept on the set (a lone component's on its page) until each has its
 *  record, which comes last. A stop or a close before that would leave them as a variant nothing is known of, which waits for a person. */
export const ADDING_KEY = 'adding';
type Above = DataNode & { parent?: unknown };
export const addingOn = (on: unknown): string[] => { try { const l = JSON.parse((on as DataNode).getSharedPluginData?.(NS, ADDING_KEY) || '[]') as unknown; return Array.isArray(l) ? l.map(String) : []; } catch { return []; } };
export const noteAdding = (on: unknown, names: readonly string[]): void => {
  const to = names.length ? JSON.stringify([...new Set(names)]) : '', n = on as DataNode;
  if ((n.getSharedPluginData?.(NS, ADDING_KEY) ?? '') !== to) n.setSharedPluginData?.(NS, ADDING_KEY, to);
};
/** Is this one an update was adding when it ended? NEVER THROWS. */
export const wasAdding = (node: unknown): boolean => {
  try {
    const name = String((node as { name?: unknown }).name ?? '');
    for (let x = (node as Above).parent as Above | null | undefined; x; x = x.parent as Above | null | undefined) if (addingOn(x).includes(name)) return true;
  } catch { /* read as one nothing is known of */ }
  return false;
};
/** One a run was adding when it stopped gets its record as it stands, and the mark of one not finished: so the next update finishes it, and reads a
 *  change made after the stop as an edit (#5891). `during` is as in `leaveMember`. */
export const recordBegun = async (node: unknown, during: (snap: SnapNode) => Edits | null): Promise<void> => {
  const n = node as DataNode, snap = await snapshotMember(node, true), e = during(snap), now = baselineOf(snap), record = e ? asEdited(now, null, e) : now;
  n.setSharedPluginData?.(NS, UPDATING_KEY, ' []');
  n.setSharedPluginData?.(NS, LEFT_KEY, JSON.stringify(record));
  n.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify({ ...record, ...(n.id ? { id: String(n.id) } : {}) }));
};

/** Before a member an earlier run left is marked again (#5891): each path this run newly keeps takes its as-built hashes
 *  from how that run left it, which is what the edit was made over. So a layer that run added has a record to differ from,
 *  a second stop still reads the edit, and undoing the edit reads as unedited. A path the earlier mark kept already has
 *  its own. NEVER THROWS: a path without this reads as it did. */
export const keepOverLeft = (node: unknown, keep: Iterable<string>): void => {
  const n = node as DataNode, left = readLeft(node), was = left && readBaseline(node);
  if (!left || !was) return;
  try {
    const before = new Set((JSON.parse(plainPaths(n.getSharedPluginData!(NS, UPDATING_KEY))) as unknown[]).map(String));
    const now = { ...was } as Record<string, unknown>;
    const maps = ['nodes', 'art', 'own', 'tint', 'inst', ...(left.ink && was.ink ? ['ink' as const] : []), ...(left.words && was.words ? ['words' as const] : []), ...(left.held && was.held ? ['held' as const] : []), ...(left.shapes && was.shapes ? ['shapes' as const] : []), ...(left.place && was.place ? ['place' as const] : []), ...(left.settings && was.settings ? ['settings' as const] : []), ...(was.fv === left.fv ? ['fields' as const] : [])] as const;
    let took = false;
    for (const p of keep) {
      if (before.has(p)) continue;
      took = true;
      if (p === REACTIONS_PATH) { now.reactions = left.reactions; continue; }
      for (const k of maps) {
        const to = { ...(now[k] as Record<string, unknown> | undefined) }, hash = left[k]?.[p];
        if (hash === undefined) delete to[p]; else to[p] = hash;
        now[k] = to;
      }
    }
    if (took) n.setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(now));
  } catch { /* read as before */ }
};

/** Does a record hold any path in an earlier format (#5389)? Cheap: reads the record only, never the node. */
export const needsUpgrade = (b: Baseline): boolean => Object.keys(b.nodes).some((p) => !currentAt(b, p));

/** The opacities a bound paint is tried at (#5389): 0 to 1 in 0.01 steps, as `round` spells each. */
const OPACITIES = Array.from({ length: 101 }, (_, k) => JSON.stringify(round(k / 100)));
const proofs = new Map<string, boolean>();

/**
 * IS THIS NODE AS RECORDED, BUT FOR ITS BOUND PAINTS' OPACITY (#5389)? `want` is the record's whole hash. The node's
 * signature is taken once with each bound paint's opacity as a marker, then hashed with each marker set to each of
 * `OPACITIES`, so only those opacities ever differ from the node. A node with no bound paint, or more than two, is
 * not searched: nothing is proven.
 */
export const tintProven = (n: SnapNode, want: string): boolean => {
  const slots: { k: 'fills' | 'strokes'; i: number }[] = [];
  for (const k of ['fills', 'strokes'] as const) if (Array.isArray(n[k])) (n[k] as unknown[]).forEach((p, i) => { if (boundIdOf(p)) slots.push({ k, i }); });
  if (!slots.length || slots.length > 2) return false;
  const copy: SnapNode = { ...n };
  for (const k of ['fills', 'strokes'] as const) if (Array.isArray(n[k])) copy[k] = (n[k] as unknown[]).map((p) => ({ ...(p as object) }));
  const marks = slots.map((_, j) => `\u0001tint${j}\u0001`);
  slots.forEach(({ k, i }, j) => { (copy[k] as Record<string, unknown>[])[i].opacity = marks[j]; });
  const template = nodeSignature(copy);
  const key = `${want}|${fnv(template)}|${template.length}`;
  const known = proofs.get(key);
  if (known !== undefined) return known;
  // The template as text between markers, each marker replaced by its slot's index.
  let segs: (string | number)[] = [template];
  marks.forEach((m, j) => { segs = segs.flatMap((x) => (typeof x === 'string' ? x.split(JSON.stringify(m)).flatMap((t, q) => (q ? [j, t] : [t])) : [x])); });
  const fill = (o: readonly string[]): string => segs.map((x) => (typeof x === 'number' ? o[x] : x)).join('');
  const found = slots.length === 1
    ? OPACITIES.some((o) => fnv(fill([o])) === want)
    : OPACITIES.some((o0) => OPACITIES.some((o1) => fnv(fill([o0, o1])) === want));
  if (proofs.size > 4096) proofs.clear();
  proofs.set(key, found);
  return found;
};

/**
 * THE RECORD, UPGRADED WHERE IT IS PROVABLY UNEDITED (#5389; see the header). Each path in an earlier format that the
 * node still holds, and that `hashDiffers` clears or `tintProven` reproduces, takes the host's hashes now, field digest
 * included; every other path keeps its record exactly. `upgraded` lists the paths that moved; empty, `record` is
 * `stored` itself. Pure: reads the snapshot, writes nothing.
 */
export const upgradeRecord = (stored: Baseline, snap: SnapNode): { record: Baseline; upgraded: string[] } => {
  if (!needsUpgrade(stored)) return { record: stored, upgraded: [] };
  const now = baselineOf(snap);
  const byPath = nodesByPath(snap);
  const kinds = ['art', 'own', 'tint', 'inst'] as const;
  const maps = Object.fromEntries(kinds.map((k) => [k, { ...(stored[k] ?? {}) }])) as Record<(typeof kinds)[number], Record<string, string>>;
  // A digest written under another FIELDS_V is not read (`handEditCauses`), so it is not carried either.
  const fields: Record<string, string> = stored.fv === FIELDS_V ? { ...(stored.fields ?? {}) } : {};
  const nodes = { ...stored.nodes };
  const upgraded: string[] = [];
  const unproven = new Set(stored.unproven);
  for (const p of Object.keys(stored.nodes)) {
    if (currentAt(stored, p) || !(p in now.nodes)) continue;
    if (artDiffers(stored, now, p)) continue;
    const n = byPath.get(p);
    // The check's own comparison, else the whole hash with only the bound paints' opacity moved.
    if (hashDiffers(stored, now, p) && !(n && tintProven(n, stored.nodes[p]))) continue;
    if (nodes[p] !== now.nodes[p] || (now.art?.[p] !== undefined && stored.art?.[p] === undefined)) unproven.add(p);
    nodes[p] = now.nodes[p];
    fields[p] = now.fields![p];
    for (const k of kinds) { if (now[k]?.[p] !== undefined) maps[k][p] = now[k]![p]; else delete maps[k][p]; }
    upgraded.push(p);
  }
  if (!upgraded.length) return { record: stored, upgraded };
  const record: Baseline = { v: stored.v, ...(stored.id ? { id: stored.id } : {}), nodes, ...(stored.reactions !== undefined ? { reactions: stored.reactions } : {}) };
  for (const k of kinds) if (Object.keys(maps[k]).length) record[k] = maps[k];
  if (stored.ink) record.ink = stored.ink;
  if (stored.words) record.words = stored.words;
  if (stored.held) record.held = stored.held;
  if (stored.shapes) record.shapes = stored.shapes;
  if (stored.strokesIn) record.strokesIn = stored.strokesIn;
  if (stored.size) record.size = stored.size;
  if (stored.place) record.place = stored.place;   // never added to an older record: nothing proves it (#6294)
  if (stored.settings) record.settings = stored.settings;
  if (stored.accepted) record.accepted = stored.accepted;
  if (stored.asNamed) record.asNamed = stored.asNamed;   // #6968: or the next format change reads the variant as nobody's
  record.fields = fields;
  record.fv = FIELDS_V;
  if (unproven.size) record.unproven = [...unproven];
  return { record, upgraded };
};

/**
 * THE RECORD, WITH THE LINKS PRISM3 ADDED AFTER IT (#5984). Figma can refuse a member's property links for longer than a
 * build waits (#1664, #1679), and that build then records the member without them. A later build, or an update of the
 * set's other members, adds each link it finds missing, on members whose record it doesn't write again. So the links read as a hand edit: a
 * linked layer's hash holds its links, and a text's holds its words only while no property owns them.
 *
 * #6968: a property Prism3 renamed since reads the same way, since a record names the property a layer is linked to.
 *
 * Each path that differs takes the hashes it has now where it is PROVEN that only planned links were added or renamed: with one
 * or more of them left out, or under a name Prism3 has renamed it from, the layer reproduces its record. `linksOf` answers which
 * planned links a layer holds now, the ids each would have had under an earlier name, and the text a build writes there. Any
 * other difference at the path (a color, a style, a link the plan doesn't make, a planned link removed) reproduces nothing,
 * so it stays an edit. Pure; `stored` itself where nothing is proven.
 */
export const withLateLinks = (stored: Baseline, now: Baseline, snap: SnapNode, linksOf: (path: string, n: SnapNode) => { held: string[]; was?: Record<string, string[]>; text?: string }): Baseline => {
  let out = stored;
  for (const [p, n] of nodesByPath(snap)) {
    if (stored.nodes[p] === undefined || !hashDiffers(stored, now, p)) continue;
    const { held, was: earlier, text } = linksOf(p, n), names = stored.asNamed ? undefined : earlier;
    const refs = (n.componentPropertyReferences ?? {}) as Record<string, string>;
    const proven = (then: Record<string, string | undefined>): boolean => {
      const left = Object.fromEntries(Object.entries({ ...refs, ...then }).filter(([, id]) => id !== undefined));
      // Linked, a text reads its property's default, which may have changed since: the build's own words are tried too.
      return ('characters' in then && then.characters === undefined ? [n.characters, text] : [n.characters]).some((characters) => {
        const was = baselineOf({ ...n, characters, componentPropertyReferences: left });
        const at = (k: 'own' | 'tint' | 'inst'): Record<string, string> => (was[k]?.['.'] === undefined ? {} : { [p]: was[k]!['.'] });
        // The whole hash as well: which fields an instance lists as overridden can move when a link takes one over.
        return was.nodes['.'] === stored.nodes[p] || !hashDiffers(stored, { v: was.v, nodes: { [p]: was.nodes['.'] }, own: at('own'), tint: at('tint'), inst: at('inst') }, p);
      });
    };
    // Every choice but "as it is" of what each planned link it holds was: as now, absent, or under an earlier name.
    const choices = held.reduce<Record<string, string | undefined>[]>((all, f) => all.flatMap((c) => [c, { ...c, [f]: undefined }, ...(names?.[f] ?? []).map((id) => ({ ...c, [f]: id }))]), [{}]);
    if (!choices.slice(1).some(proven)) continue;
    const next = { ...out } as Record<string, unknown>;
    for (const k of ['nodes', 'own', 'tint', 'inst', ...(stored.fv === now.fv ? ['fields' as const] : [])] as const)
      if (now[k]?.[p] !== undefined) next[k] = { ...(out[k] ?? {}), [p]: now[k]![p] };
    out = next as Baseline;
  }
  return out;
};

/**
 * A NESTED COMPONENT PRISM3 RENAMED OR MERGED SINCE THE RECORD (#5896, #6339). The record holds which component an instance is of by
 * its NAME, so an update of the nested set moved the hash of every variant around it that wasn't written in the same run, and each
 * read as edited by hand.
 *
 * READ BACK WHEN ASKED, NEVER WRITTEN DOWN, so it holds after a run that stopped anywhere, in a file an older build updated, and however
 * often the nested set updated in between.
 *
 * THE RULE: A RECORDED NAME IS PRISM3'S OWN CHANGE ONLY WHERE PRISM3 WOULD HAVE PUT IT EXACTLY WHERE THE INSTANCE STANDS (`landsOn`), by the
 * rename ledger and today's definition of that set, and nothing read from the file. An untouched instance ends there, and an
 * update takes it nowhere else, so nothing is lost where the two agree. Everything else is a person's change: another variant, an option
 * they renamed or added, a set not updated to today's names yet. THE FILE CAN ONLY SAY NO: where it still has a component under
 * the recorded name, somebody switched from the one to the other (`stillThere`).
 *
 * So it can fail only toward an edit that isn't one, which costs a wait. It failed the other way twice while it read the file's
 * defaults, and took an option a person had renamed for one Prism3 had added.
 *
 * Only an `inst` record (#4070) is read this way: it holds what was set on the instance, and nothing its main hands it.
 */
type Main = { name?: string; parent?: { name?: string; type?: string } | null };
type Was = { id: string; pairs: [string, string][] };
const spelled = (w: Was): string => (w.pairs.length === 1 && w.pairs[0][0] === '' ? `${w.id}/${w.pairs[0][1]}` : `${w.id}/${w.pairs.map(([a, v]) => `${a}=${v}`).join(', ')}`);
/** Today's options of a set, each with the value a variant from before it took: Prism3's own definition, never the file's. */
const plannedAxes = new Map<string, [string, string][] | null>();
const planned = (id: string, ledger: readonly ComponentRename[]): [string, string][] | null => {
  const at = sourceIdOf(id);
  if (!plannedAxes.has(at)) {
    const def = componentDefs.find((d) => d.id === at), first = def?.figmaProperties && figmaAnatomyMembers(def, {})[Symbol.iterator]().next().value;
    plannedAxes.set(at, first ? coordPairs(planComponentName(first)) : null);
  }
  return plannedAxes.get(at)!?.map(([a, v]) => [a, keptAxisValue(id, a, ledger) ?? v]) ?? null;
};
/** Where Prism3 puts a component it once called `w`, or null where that isn't its to say. */
const landsOn = (w: Was, ledger: readonly ComponentRename[]): string | null => {
  const def = currentDefId(w.id, ledger), mine = ledger.filter((r) => r.def === sourceIdOf(def));
  if (mine.some((r) => r.kind === 'value' && r.reused && w.pairs.some(([, v]) => v === r.from))) return null;
  const lone = w.pairs[0][0] === '', value = lone && mine.find((r) => r.kind === 'value') as { axis: string } | undefined;
  if (lone) return `${def}/${value ? renameCoordinate(def, `${value.axis}=${w.pairs[0][1]}`, ledger).key.slice(value.axis.length + 1) : w.pairs[0][1]}`;
  const plan = planned(def, ledger), at = new Map(coordPairs(renameCoordinate(def, coordKey(spelled({ id: '', pairs: w.pairs }).slice(1)) ?? '', ledger).key));
  if (!plan) return null;
  for (const r of mine) {
    if (r.kind === 'merge' && at.has(r.axis)) { if (![r.into, ...r.gone].includes(at.get(r.axis)!)) return null; at.delete(r.axis); }
    if (r.kind === 'combine' && !at.has(r.axis) && w.id === def) at.set(r.axis, r.own);
  }
  for (const [a, v] of plan) if (!at.has(a)) at.set(a, v);
  return at.size === plan.length ? `${def}/${coordKey([...at].map(([a, v]) => `${a}=${v}`).join(', '))}` : null;
};
/** The names worth trying for `m`: the ledger read backwards, in every order an option can have stood. Only `landsOn` says which count. */
const formerNames = (m: Main, ledger: readonly ComponentRename[]): Was[] => {
  const name = m.name ?? '', set = m.parent?.type === 'COMPONENT_SET' ? m.parent.name ?? '' : null, cut = name.indexOf('/');
  const all: Was[] = [], seen = new Set<string>();
  const add = (id: string, pairs: [string, string][]): void => { const k = spelled({ id, pairs }); if (all.length < 2000 && !seen.has(k)) { seen.add(k); all.push({ id, pairs }); } };
  if (set === null && cut < 0) return [];
  add(set ?? name.slice(0, cut), set === null ? [['', name.slice(cut + 1)]] : coordPairs(name));
  const plan = new Map(set === null ? [] : planned(set, ledger) ?? []);
  for (let i = 0; i < all.length; i++) {
    const { id, pairs } = all[i], at = (axis: string): number => (set === null ? 0 : pairs.findIndex(([a]) => a === axis)), without = (n: number): [string, string][] => pairs.filter((_p, j) => j !== n);
    for (const was of formerDefIds(id, ledger)) add(was, pairs);
    for (const r of ledger) {
      if (r.def !== sourceIdOf(id)) continue;
      if (r.kind === 'value' && at(r.axis) >= 0 && pairs[at(r.axis)][1] === r.to) add(id, pairs.map(([a, v], j) => [a, j === at(r.axis) ? r.from : v]));
      else if (set === null) continue;
      else if (r.kind === 'axis' && at(r.to) >= 0) add(id, pairs.map(([a, v]) => [a === r.to ? r.from : a, v]));
      else if (r.kind === 'merge' && at(r.axis) < 0) for (const v of [r.into, ...r.gone]) for (let n = 0; n <= pairs.length; n++) add(id, [...pairs.slice(0, n), [r.axis, v], ...pairs.slice(n)]);
      else if (r.kind === 'move' && Object.entries(r.to).every(([a, v]) => pairs[at(a)]?.[1] === v)) add(id, pairs.flatMap(([a, v]): [string, string][] => (a === r.axis ? [[a, r.from]] : a in r.to ? [] : [[a, v]])));
      else if (r.kind === 'combine' && at(r.axis) >= 0) add(id, without(at(r.axis)));
    }
    for (const [n, [a, v]] of pairs.entries()) if (pairs.length > 1 && v === plan.get(a)) add(id, without(n));
  }
  return all.slice(1);
};
type Up = { name?: unknown; type?: unknown; parent?: unknown; children?: readonly { name?: unknown }[]; findAllWithCriteria?(c: { types: string[] }): readonly { name?: unknown }[] };
/** Every component's name in the file, read again after two seconds: only a path about to be read back asks. */
const fileNames = new WeakMap<object, { at: number; names: Set<string> }>();
/** Does the file still hold a component, or its set, under this earlier name? Throws where it can't say. */
const stillThere = (live: Up, w: Was): boolean => {
  const set = live.parent as Up;
  if (set.type === 'COMPONENT_SET' && set.name === w.id) { const k = coordKey(spelled(w).slice(w.id.length + 1)); return set.children!.some((c) => coordKey(String(c.name)) === k); }
  let root = live;
  while (root.parent) root = root.parent as Up;
  let read = fileNames.get(root);
  if (!read || Date.now() - read.at > 2000) fileNames.set(root, read = { names: new Set(root.findAllWithCriteria!({ types: ['COMPONENT', 'COMPONENT_SET'] }).map((n) => String(n.name))), at: Date.now() });
  return read.names.has(set.type === 'COMPONENT_SET' ? w.id : spelled(w));
};
/** The record, with each nested component Prism3 renamed since read under its name now. Pure; `stored` itself where none is. An
 *  instance turned or blended is passed over: no hash holds that, and a record may be keeping it as an edit (#5890). */
export const withRenamedMains = <B extends Baseline | null | undefined>(stored: B, now: Baseline, snap: SnapNode, ledger: readonly ComponentRename[] = COMPONENT_RENAMES): B => {
  let out = stored;
  if (stored) for (const [p, n] of nodesByPath(snap)) {
    const was = stored.inst?.[p];
    if (n.type !== 'INSTANCE' || was === undefined || now.inst?.[p] === undefined || n.turned || !hashDiffers(stored, now, p) || inkDiffers(stored, now, p)) continue;
    const under = [instSignature(n), instTwin(n)].flatMap((s) => (s === null ? [] : [JSON.parse(s) as Record<string, unknown>]));
    const m = n.mainComponent as Main ?? {}, set = m.parent?.type === 'COMPONENT_SET', here = set ? `${m.parent!.name}/${coordKey(m.name ?? '')}` : m.name;
    try {
      const is = formerNames(m, ledger).find((w) => under.some((s) => fnv(JSON.stringify({ ...s, main: spelled(w) })) === was) && landsOn(w, ledger) === here && !stillThere(n.main as Up, w));
      if (is) out = { ...out, inst: { ...out!.inst, [p]: now.inst[p] } } as B;
    } catch { /* the file can't say, so it stays an edit */ }
  }
  return out;
};

/** #6953: IS THE ICON AT `p` THE ONE THE RECORD NAMES, RENAMED BY SOMEBODY? The record holds a name and no id, so a renamed component reads
 *  as swapped for another. It is taken for renamed only while the file has none by `name`, the plan's, and never for one Prism3 made, nor for one
 *  called what Prism3 calls another of its icons: somebody chose that one. */
export const CORE_ICONS: ReadonlySet<string> = new Set(brandIconNames(undefined).map((x) => `icon/${x}`));
export const renamedByHand = (stored: Baseline, now: Baseline, p: string, n: SnapNode, name: string): boolean => {
  const m = n.mainComponent as Main | undefined, was = stored.inst?.[p], live = n.main as (Up & DataNode) | undefined;
  if (!was || !m || !live || m.parent?.type === 'COMPONENT_SET' || m.name === name || CORE_ICONS.has(String(m.name)) || inkDiffers(stored, now, p) || wordsDiffer(stored, now, p) || heldDiffers(stored, now, p) || shapesDiffer(stored, now, p)) return false;
  try {
    return [instSignature(n), instTwin(n)].some((s) => s !== null && fnv(JSON.stringify({ ...JSON.parse(s) as object, main: name })) === was)
      && !live.getSharedPluginData?.(NS, 'memberStamp') && !stillThere(live, { id: name.slice(0, name.indexOf('/')), pairs: [['', name.slice(name.indexOf('/') + 1)]] });
  } catch { return false; }   // the file can't say, so it stays an edit
};

/** Store a member's record upgraded (#5389), on a write path only. Returns the paths upgraded; none, nothing is written. */
export const writeUpgrade = async (node: unknown): Promise<string[]> => {
  const stored = readBaseline(node);
  if (!stored || !needsUpgrade(stored)) return [];
  const { record, upgraded } = upgradeRecord(stored, await snapshotMember(node));
  if (upgraded.length) (node as DataNode).setSharedPluginData?.(NS, BASELINE_KEY, JSON.stringify(record));
  return upgraded;
};
