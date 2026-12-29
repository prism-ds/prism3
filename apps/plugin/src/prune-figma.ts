/**
 * Prism3 Figma plugin — the OPT-IN PRUNE detector + executor (#1521).
 *
 * A re-emit ADDS and UPDATES but never DELETES: `applyWritePlan` / `applyFloatPlan` /
 * `applyVarCollectionPlan` are create-or-update-by-name, and `applyTextStylePlan` is add-or-overwrite,
 * so a config that emits FEWER items (lower `typography.displayCeiling` drops the `2xl`/`3xl` display
 * rungs) leaves the dropped styles and variables sitting in the file. #479 / #1152 chose to REPORT that
 * drift and never delete it, because a re-emit runs after every knob change and blind-deleting on one
 * cannot tell a stale engine ghost from a variable a designer hand-bound. This module is the other half
 * the owner asked for in #1521: an EXPLICIT, opt-in delete the designer triggers with the count in front
 * of them, so the #479 / #1152 rule ("never blind-delete") holds — the user is accepting the action.
 *
 * ── WHAT IT DELETES, AND THE NAMESPACE THAT KEEPS IT SAFE ─────────────────────────────────────────
 *
 * Nothing new is scanned: the detector REUSES `orphansOf` and `strandedCollections` from `write-figma.ts`
 * — the same set subtractions the executors' reports are built on — and adds one guard, the engine's own
 * emitted NAMESPACE, so a hand-added item can never be swept up:
 *
 *   • VARIABLES — an `orphansOf` orphan (present in a plan-owned collection, absent from the plan)
 *     RESTRICTED to names carrying the brand root (`rootOf(name) === root`). A designer's hand-added
 *     variable in the `color` collection named `my-brand/x` is reported by `orphansOf` too, and this is
 *     what spares it: it is not in the engine's `<root>/…` namespace.
 *   • STRANDED COLLECTIONS — a `strandedCollections` result (no plan owns it) that is NON-EMPTY and whose
 *     every variable is in the brand-root namespace. `color.surface` left by #1148 (all `<root>/color/…`
 *     variables) prunes; a hand-made "My Tokens" collection holding `my-brand/…` variables does not, and
 *     an empty collection does not — its provenance cannot be read from a name that is not there.
 *   • STYLES, all four kinds — an `orphansOf` orphan that carries a sign Prism3 made it (#6010): its mark
 *     (`isMarkedOwned`, #1884), or a description Prism3 wrote. A group is no sign. Styles carry NEITHER the
 *     brand root NOR the `core` tier (`figma-names.ts` header, `test-write-typography.ts`) — they are
 *     `display/2xl`, `shadow/lg`, `gradient/brand`, the grid size `xs`, what a designer browses by hand — and
 *     a designer adds `body/legal` beside them. The mark is read inside the groups the plan emits, PER KIND: a
 *     dropped `display/2xl` shares the `display` group with the surviving `display/xl`. Dropping the WHOLE
 *     `display` group prunes nothing there by mark — the conservative direction. A style layers still use is
 *     kept and named (`keptStyles`), as a mode in use is.
 *     PLUS, since #1577, a SECOND admission path: an orphan whose DESCRIPTION carries the signature of the
 *     one the engine's emitter writes. A style is the one surface here that already holds its own
 *     provenance — the engine writes a description on every style it emits — and reading it is what
 *     recognizes the case the group test structurally cannot: `Grid/xs`, an emitted `Grid / xs` a designer
 *     renamed, whose group is now outside the plan's. Signatures match the emitter's TEMPLATE, not the
 *     current plan's VALUES (`ENGINE_DESCRIPTION`, and the reason is written there — it is the difference
 *     between catching a shrink's stale styles and sparing exactly them). Anything matching neither test is
 *     still spared, so this widened what the designer is SHOWN, not what can be deleted unseen: the styles
 *     admitted only by signature are named in the review text.
 *   • MODES of a plan-owned collection — every mode `claimModes` (in `write-figma.ts`) does NOT claim,
 *     when the plan claims at least one. This is the #1570 arm, and it is the most destructive of the
 *     four, so it is also the only one whose items are NAMED in the preview text rather than counted:
 *     removing a mode drops that mode's value from every variable in the collection. Two guards, both
 *     load-bearing. The collection must be PLAN-OWNED (a stranded collection is offered whole, modes
 *     included, by the arm above). And the plan must be PRESENT in it — at least one claim — which does
 *     two jobs at once: it refuses to judge the modes of a collection this plan has never written, and it
 *     guarantees a survivor, since Figma refuses to remove a collection's last mode.
 *
 *     **The residual #1570 stated, and what #1581 did about it.** A mode had no provenance to read. A
 *     variable carries the brand root and a style carries its group and its description, but a mode is a
 *     bare name on a collection, so a mode a designer added by hand to a plan-owned collection (a `print`
 *     mode in `color`) was indistinguishable from one the engine emitted and then stopped emitting — and it
 *     WOULD be offered. No narrower guard could be READ: the engine's own mode vocabulary is
 *     brand-configurable (the breakpoint ladder IS the `layout` mode set), so "a name the engine could
 *     emit" is not a smaller set than "a name this plan does not emit". #1581's answer is therefore not a
 *     better guess but a WRITTEN record — `stampOwnedModes` in `write-figma.ts` stamps the engine's own
 *     mode ids onto the collection on every apply, append-only, and this arm narrows the stale set to those
 *     ids (`FileCollection.ownedModeIds`). A designer's `print` mode, added after the collection was first
 *     stamped, is now outside the set and spared.
 *
 *     Two things that did NOT change, both deliberate. A collection with NO stamp — every file written
 *     before #1581 — is judged exactly as before, because the alternative is a file the engine has not
 *     re-applied silently becoming un-cleanable. And the names are still spelled out in the review
 *     sentence, so the designer reads `layout → xs, lg, xl, 2xl` and cancels if one of those is theirs:
 *     provenance INFORMS this arm, it does not license it. Opt-in with the names in front of them is the
 *     same bargain the other three arms strike with a count.
 *
 * The four sets are disjoint: variable orphans and stale modes are only sought inside plan-OWNED
 * collections, and a stranded collection is by definition one no plan owns, so nothing is ever both a
 * pruned item and a member of a pruned collection.
 *
 * ── PURE DETECTION, THIN EXECUTOR ─────────────────────────────────────────────────────────────────
 *
 * `computePrunePlan` is pure over plain snapshots (no `figma.*`), so the whole namespace policy is
 * unit-testable against `test-prune.ts` with no live Figma — and a mutation that drops a guard fails a
 * named assertion (docs/34). `applyPrunePlan` is the executor: it matches the plan's names against the
 * live objects and calls `.remove()`, recording (never throwing) any name it cannot find. The caller
 * (`main.ts`) recomputes the plan from a fresh read on APPLY rather than trusting a list posted back from
 * the UI, so the delete acts on the file's current orphan set, not a stale preview.
 *
 * Compiled under `tsconfig.main.json` — has `figma.*`, NO `document`. Like `write-figma.ts`, the delete
 * surface is declared as a minimal port so the executor is drivable against an in-memory shim.
 */
import { orphansOf, strandedCollections, claimModes, plannedModeNames, stampPlannedModes } from './write-figma';
import type { VarMode } from './write-figma';
import { rootOf } from '@prism3/engine/figma';
import type { Theme } from '@prism3/engine';
import type { PruneHold, PruneWhy } from './messages';

/** The four Figma style surfaces the engine writes, each its own API and its own namespace. `text` is
 *  `figma.getLocalTextStylesAsync`, `effect`/`paint` are `write-styles.ts`'s pair, `grid` is #1480's
 *  `createGridStyle`. Ordered as a designer reads them, and iterated in this order everywhere so a plan
 *  and a summary built from it agree. */
export type StyleKind = 'text' | 'effect' | 'paint' | 'grid';
export const STYLE_KINDS: readonly StyleKind[] = ['text', 'effect', 'paint', 'grid'];

/** Names per style kind — the PLAN's side of the detector, where a name is all there is. */
export type StyleNames = Record<StyleKind, string[]>;

/** A style in the FILE. `description` is the provenance (#1577): the engine writes one on every style it
 *  emits, so a style carrying an engine-shaped description is the engine's even after a rename. Optional,
 *  and a caller that supplies bare names still type-checks — absent provenance is read as no provenance,
 *  which is exactly the pre-#1577 behavior. */
export interface FileStyle {
  name: string;
  description?: string;
  /** #6010: it carries Prism3's ownership mark (`isMarkedOwned`). */
  owned?: boolean;
  /** #6010: the layers that use it, by name; `null` when Figma could not say. Read only for a style the plan would offer. */
  usedBy?: readonly string[] | null;
}

/** The FILE's styles per kind — a bare name where provenance is unavailable, a `FileStyle` where it is. */
export type FileStyles = Record<StyleKind, (string | FileStyle)[]>;

const asFileStyle = (s: string | FileStyle): FileStyle => (typeof s === 'string' ? { name: s } : s);

/** A collection in the file, reduced to what the detector needs: its name, the names of the variables it
 *  holds, and its MODES. The modes carry `modeId` as well as `name` because a name is not a key here —
 *  #1570 left files holding two modes called `sm`, only one of which any name-keyed writer can reach. */
export interface FileCollection {
  name: string;
  variableNames: string[];
  modes: VarMode[];
  /** The engine's own mode provenance (#1581) — `ownedModeIds` of the live collection, i.e. the ids the
   *  engine has stamped as written by it. ABSENT or EMPTY means no knowledge, and every mode is judged by
   *  name alone exactly as before; PRESENT narrows the stale set to ids the engine wrote, so a mode a
   *  designer added after the first stamped apply is spared instead of offered. See `stampOwnedModes`. */
  ownedModeIds?: string[];
}

/** The modes one collection's plan declares. Given per plan rather than per collection because a
 *  collection can be written by more than one executor in a single apply — `core` is reconciled by the
 *  palette, float and font passes, and the font pass may declare modes the float pass does not — so
 *  `computePrunePlan` UNIONS every entry naming the same collection. A caller passing one plan's entry
 *  and omitting another's would offer that other plan's modes for deletion. */
export interface PlannedModes {
  collection: string;
  modes: string[];
}

/** The snapshot `computePrunePlan` reasons over — the file on one side, the current plan on the other. */
export interface PruneInput {
  /** Every variable collection in the file, each with its variables' names and its modes. */
  collections: FileCollection[];
  /** Every local style in the file, per kind — with its `description` where the caller can read one, which
   *  is what lets a renamed engine style be recognized (#1577). */
  styles: FileStyles;
  /** Every variable name the current plan emits, across all collections — the live members of the
   *  engine namespace. A name in a plan-owned collection that is NOT here is an orphan. */
  plannedVariables: Iterable<string>;
  /** The collection names the current plan writes. An orphan can only live inside one of these; a
   *  collection outside them is a stranded-collection candidate instead. */
  plannedCollections: Iterable<string>;
  /** Every style name the current plan emits, per kind. */
  plannedStyles: StyleNames;
  /** The modes the plan declares, per collection — unioned across entries. A collection with no entry
   *  (or an empty one) has NO mode pruned: no declaration is no knowledge, the same posture an empty
   *  `root` takes for variables. */
  plannedModes: PlannedModes[];
  /** The brand root every emitted variable name carries (`rootOf` of any planned name). Empty disables
   *  the variable + stranded-collection arms entirely: with no root, nothing is in-namespace, so the
   *  namespace guard prunes nothing rather than guessing. */
  root: string;
  /** #5356: the brands the file's `brand` collection adds after its own (`brand-b`), so an old per-collection mode one
   *  of them replaced is recognized (`supersededBrandMode`). Absent or empty for a file with one brand. */
  brands?: readonly string[];
  /** #5356, #5360: the modes some layer pins (its explicit mode for that collection), by collection name and `modeId`,
   *  with the layers' names. A stale mode in this list is kept and named, never offered: removing it would drop the pin
   *  and the layer would fall back to the collection's default mode. */
  modesInUse?: readonly ModeInUse[];
}

/** A mode a layer pins (#5356): the collection's name, the mode's id, and the names of the layers that pin it. */
export interface ModeInUse {
  collection: string;
  modeId: string;
  layers: string[];
}

/** What a prune would remove — the orphaned variables per plan-owned collection, the stranded
 *  collections to delete whole, the stale modes per plan-owned collection, and the orphaned styles per
 *  kind. Every entry is already namespace-filtered, so the executor deletes exactly this and asks no
 *  further questions. Modes carry their `modeId`, which is what the executor removes by: with a
 *  duplicate name present, a name cannot say which copy is the stale one. */
export interface PrunePlan {
  variables: { collection: string; names: string[] }[];
  collections: string[];
  modes: { collection: string; modes: VarMode[] }[];
  /** `byProvenance` is the subset of `names` admitted ONLY by its description's signature (#1577) — a
   *  style whose group the plan no longer emits, recognized as the engine's by what it says about itself.
   *  A subset, never an addition, so no count is derived from it; it exists so the review text can NAME
   *  those styles, the same bargain the mode arm strikes. */
  styles: { kind: StyleKind; names: string[]; byProvenance: string[] }[];
  /** #5356, #5360: the stale modes the mode arm keeps because a layer still pins each one: an old brand mode
   *  (`supersededBrandMode`) or any other, such as a breakpoint the brand dropped. Named in the review text and never
   *  removed. Absent when there is none. */
  keptModes?: { collection: string; mode: string; layers: string[] }[];
  /** #6010 (choice 2 A): the stale styles kept because layers use them, or (`null`) because their use couldn't be read. */
  keptStyles?: { kind: StyleKind; name: string; layers: readonly string[] | null }[];
}

/**
 * THE OLD PER-COLLECTION BRAND MODES (#5356, owner decision A, 2026-12-14). Before the brand layer (#4472), a second
 * brand was a mode of its own on `color` and `core` (`brand-b`), and phase 2 named a brand's appearances `<brand>-light`
 * and `<brand>-dark`. Once the file's `brand` collection holds that brand, such a mode shows the brand in two places.
 * Apply Theme keeps it (docs/47 §2.12) and says so; Clean up offers it, named, as it offers every stale mode. This names
 * the brand a mode stands for, or `undefined` when it stands for none of `brands` (the brands the layer adds after the
 * file's own). Only the mode's name is read: the mode arm has already found it stale and the engine's own.
 */
export const supersededBrandMode = (mode: string, brands: readonly string[]): string | undefined =>
  brands.find((b) => mode === b || mode === `${b}-light` || mode === `${b}-dark`);

/** What `supersededBrandMode` matches on: every brand the layer adds, and each added mode's own name, which can differ
 *  from its brand's (`a--b` is the brand `a-b`, #5642). */
export const oldModeNamesOf = (theme: Pick<Theme, 'customModes'>, added: readonly string[]): string[] =>
  !added.length ? [] : [...added, ...addedModesOf(theme).map((c) => c.name).filter((n) => !added.includes(n))];
const addedModesOf = (theme: Pick<Theme, 'customModes'>) => (theme.customModes ?? []).filter((c) => !c.generated);

/**
 * THE MODES A FILE HASN'T MOVED INTO `brand` YET (#5642, owner decision Q1 A): each added mode whose brand the file's
 * `brand` collection doesn't hold. An earlier version wrote such a mode on `color` and the rest, and until the next Theme
 * run it is the only place the file has it, so Clean up must not read it as stale. Likewise one whose appearance the file
 * has off (started from Dark, with Dark off): `brand` holds its brand without those colors. Pure.
 */
export const unmovedModesOf = (theme: Pick<Theme, 'customModes' | 'modes'>, fileBrands: readonly string[]): string[] =>
  addedModesOf(theme).filter((c) => c.brand !== undefined && (!fileBrands.includes(c.brand) || !theme.modes.includes(c.base))).map((c) => c.name);

/** The old brand modes a file still holds beside its `brand` collection (#5356): every mode of every other collection
 *  that `supersededBrandMode` reads as one of `brands`. Apply Theme's run log offers Clean up for these. Pure. */
export const supersededBrandModes = (
  collections: readonly { name: string; modes: readonly { name: string }[] }[],
  brands: readonly string[],
  brandCollection = 'brand',
): { collection: string; mode: string }[] => {
  if (!brands.length) return [];
  const out: { collection: string; mode: string }[] = [];
  for (const c of collections) {
    if (c.name === brandCollection) continue;
    for (const m of c.modes) if (supersededBrandMode(m.name, brands)) out.push({ collection: c.name, mode: m.name });
  }
  return out;
};

/**
 * THE STALE MODES OF ONE COLLECTION, the rule Clean up's mode arm offers by, and the run log's leftover line names by
 * (#5642): every mode `claimModes` does not claim for `planned`, narrowed to the engine's own where the collection is
 * stamped (#1581). None where nothing is planned or claimed: a collection this plan never wrote is not judged. Pure.
 */
export const staleModesOf = (modes: readonly VarMode[], planned: readonly string[], owned: readonly string[] = []): VarMode[] => {
  const claimed = new Set(claimModes(modes, planned).values());
  if (claimed.size === 0) return [];
  const stale = modes.filter((m) => !claimed.has(m.modeId));
  return owned.length ? stale.filter((m) => owned.includes(m.modeId)) : stale;
};

/** A layer as the mode scan reads it (#5356): its name and the explicit mode it sets per collection id. */
export interface ModePinNode {
  name: string;
  explicitVariableModes?: Record<string, string>;
}

/**
 * The layers that pin each of `wanted`'s modes (#5356), read off each layer's explicit modes. `wanted` names a collection
 * by name and id, so the result speaks in the names the plan uses. Only the modes asked about are collected, so a file
 * with no old brand mode costs nothing here. Pure over the nodes given.
 */
export const modesInUseOf = (
  nodes: Iterable<ModePinNode>,
  wanted: readonly { collection: string; collectionId: string; modeId: string }[],
): ModeInUse[] => {
  const byKey = new Map(wanted.map((w) => [`${w.collectionId}|${w.modeId}`, { collection: w.collection, modeId: w.modeId, layers: [] as string[] }] as const));
  if (!byKey.size) return [];
  for (const n of nodes) {
    const pins = n.explicitVariableModes;
    if (!pins) continue;
    for (const [cid, mid] of Object.entries(pins)) byKey.get(`${cid}|${mid}`)?.layers.push(n.name);
  }
  return [...byKey.values()].filter((u) => u.layers.length);
};

/** The engine-namespace test for a VARIABLE or a collection MEMBER: it carries the brand root. `root`
 *  empty is `false` for everything — the deliberate "prune nothing" when no root is known. */
const inRoot = (name: string, root: string): boolean => root !== '' && rootOf(name) === root;

/** The TOP-LEVEL group of a style name (`display/2xl` → `display`, `Heading` → `Heading`). Styles carry
 *  no brand root, so their namespace is the group the plan emits — see the header.
 *
 *  DELIBERATELY NOT TRIMMED. The grid emitter wrote its separator with spaces (`Grid / xs`, #1480, until
 *  #2467 dropped the group; the old names still matter, see `LEGACY_GRID_PREFIX`), so
 *  this yields `Grid ` there — and that is fine, because BOTH sides of the comparison come from the same
 *  emitter and match. Trimming was in the first draft of this function and a mutation proved it changed
 *  nothing on the engine's own names; where it DID change something was the conservative direction, and
 *  the wrong way round: with a trim, a designer's hand-made `Grid/wide` falls into the emitter's `Grid `
 *  namespace and gets offered for deletion. Untrimmed it does not. Pinned by name in `test-prune.ts`.
 *
 *  The cost was real and measured, not hypothetical: the live test file holds a `Grid/xs` carrying the
 *  engine's own description — an emitted style someone renamed — and this rule alone leaves it behind. That
 *  was #1577, and it is why the group test is no longer the only way in: `isEngineDescription` below reads
 *  the provenance the group name cannot carry. This function is unchanged, deliberately — the rename case
 *  is answered by ADDING a second admission path, not by loosening this one, because every loosening of a
 *  character class widens what a hand-made name falls into. */
const styleGroup = (name: string): string => name.split('/')[0] ?? '';

/** The group the grid styles were named under before #2467 (`Grid / sm`, now `sm`). Frozen: it names text
 *  the engine no longer writes. The executor (`write-grid-styles.ts`) renames an owned `Grid / <bp>` to
 *  `<bp>` in place, and the prune below spares one whose `<bp>` the plan still emits, because that style is
 *  waiting for its rename, not stale: deleting it would unlink every layer that uses it. */
export const LEGACY_GRID_PREFIX = 'Grid / ';

/* ── style provenance: the description signature (#1577) ──────────────────────────────────────────── */

/**
 * Per-kind SIGNATURES of the description the engine's own emitters write. Shape, never value — and that
 * distinction is the whole reason this arm works.
 *
 * The obvious implementation is to compare a live style's description against the descriptions the CURRENT
 * plan would write, and it is precisely wrong: after a 6→2 breakpoint shrink, the four dropped grid styles
 * carry descriptions naming breakpoints the new plan does not have, so no planned description equals
 * theirs. An exact match would spare exactly the stale styles this exists to catch, and spare them in the
 * case that motivated it. So each pattern matches the TEMPLATE — the invariant prose the emitter wraps
 * around whatever the values were at the time — and the values inside it are read as wildcards.
 *
 * Kept as literal patterns HERE rather than imported from the emitters, and that is not duplication to be
 * tidied away: a recognizer built out of its subject's own expression agrees with it by construction and
 * can never fail (docs/34 shape 2). These patterns are an independent statement of what the engine writes;
 * `test-prune.ts` checks them against descriptions produced by the REAL emitters over all three committed
 * brands, so an emitter whose prose moves fails that test by name instead of silently disabling the arm.
 *
 * The clause separator in every one of these is an EM DASH (U+2014), not a hyphen — `emit-figma-styles.ts`
 * writes it, and `lint-us-english.ts` / the voice standard keep it that way.
 *
 * TWO GENERATIONS PER KIND (#1623 sign-off). The engine rewrote its style descriptions into the short Figma
 * register (`figma-description.ts`), and a client's file still holds styles written in the old words. Each
 * kind therefore matches its CURRENT template OR its LEGACY one — a stranded style from an earlier apply
 * is exactly what this arm exists to recognize, and it was written in the words the engine used then. The
 * legacy patterns are frozen: they describe text the engine no longer writes, so nothing should move them.
 */
const ENGINE_DESCRIPTION: Record<'grid' | 'effect' | 'paint', RegExp> = {
  /** `emit-figma-styles.ts` `buildFigmaGridStyles`. The trailing sentence is fixed text in the emitter and
   *  names no value at all, which makes this the strongest of the four signatures. */
  grid: new RegExp([
    /^\d+-column grid for \S+ — \d+(?:\.\d+)?px gutter, \d+(?:\.\d+)?px margin\. A static copy of the layout variables\.$/.source,
    // legacy (before the #1623 sign-off)
    /^\d+-column layout grid for the \S+ breakpoint — \d+(?:\.\d+)?px gutter, \d+(?:\.\d+)?px margin\. A static Figma grid style; the layout variable collection stays the responsive source of truth\.$/.source,
  ].join('|')),
  /** `buildFigmaShadow`: the leaf's own `shadow <key> — …` prose, plus the mode clause the emitter appends.
   *  The middle clause is a wildcard on purpose — `shadow/inset` carries `inner shadow for wells / pressed
   *  states / inputs` where every other rung carries `elevation N of M, K-layer (…)`, so requiring the
   *  elevation clause would fail to recognize the one style whose shape is different. */
  effect: new RegExp([
    /^(?:Elevation \d+ of \d+|Inner shadow for wells, pressed states and inputs) — (?:light mode|dark mode \((?:black, stronger than in light|softer; surfaces lift instead)\)|\S+ mode)$/.source,   // "softer" until #5792
    // `figmaGlassDescription` (#2869): the one effect style that is a blur, not a shadow.
    /^Glass — a \d+px background blur, bound to blur\/glass\. Fill the frame with color\/glass\/surface\.$/.source,
    // legacy (before the #1623 sign-off)
    /^shadow \S+ — .+ — (?:light mode|dark mode \(reduced; surface-lift pattern\)|\S+ mode \(per-mode softness\/tint\))$/.source,
  ].join('|')),
  /** `buildFigmaGradient`: the leaf's `gradient <key> — <kind>, N stops, <interp> interpolation` prose. The
   *  emitter appends nothing here, so the signature is the leaf template and the tail is left open (the
   *  brand-gradient suffix is `tree.ts`'s, not this emitter's). The angle is any number the description formatter
   *  prints (`figmaGradientDescription`: `${angle}°`, JavaScript's own number form): a sign, decimals, an exponent
   *  (#1908). The brand schema does not bound it. */
  paint: /^gradient \S+ — (?:linear -?\d+(?:\.\d+)?(?:e[+-]\d+)?°|radial \([^)]+\)), \d+ stops?, (?:oklch|srgb) interpolation/,
};

/**
 * Whether `description` is one the ENGINE wrote for a style of this `kind`.
 *
 * TEXT is the weak case, and it is stated rather than papered over. `emit-figma-font.ts` builds a text
 * style's description out of the style's own words — `display/lg/strong` → `display lg strong` — so unlike
 * the other three kinds there is no template prose to key on. What is checked instead is the SHAPE plus a
 * closed vocabulary: lowercase words, at least two, every one of them a word the current text plan's own
 * names are built from, and the first a top-level group the plan still emits. `display lg strong` passes
 * (a renamed `Display/LG` still describes itself in the plan's words); a hand-typed `body copy for the
 * hero` fails on `copy`/`for`/`the`/`hero`. The vocabulary comes from the plan's NAMES, which is a
 * different derivation from the emitter's description-building code, so this stays an independent claim.
 *
 * The residual: a hand-typed description made only of engine words — `label sm emphasis` typed by a
 * designer onto their own style — is indistinguishable from the engine's, and would be offered. It is
 * offered NAMED (see `styleNote`) and never deleted without the designer confirming, so the cost is a
 * sentence they have to read rather than work they lose. Text is also the kind that needs this path least:
 * a dropped typography rung keeps its top-level group, so the #1521 group test already catches it, and
 * only a rename of the FIRST segment reaches here at all.
 *
 * Since the #1623 sign-off the engine follows those words with a TAIL — `display xl strong — 48→112px
 * Clash Display, tight line-height, for hero headlines.` The words before the em dash are checked exactly
 * as before, and the tail must match the emitter's template (`TEXT_TAIL`), so a designer's own words after
 * a dash (`label sm emphasis — use for chips`) do not pass. The bare words, the legacy shape, still match.
 */
const TEXT_TAIL = /^ — \d+(?:\.\d+)?(?:→\d+(?:\.\d+)?)?px .+, \S+ line-height, for [^.]+\.$/;
export const isEngineDescription = (
  kind: StyleKind,
  description: string,
  plannedNames: readonly string[],
): boolean => {
  const d = description.trim();
  if (d === '') return false;                       // no description is no provenance, never a match
  if (kind !== 'text') return ENGINE_DESCRIPTION[kind].test(d);
  const dash = d.indexOf(' — ');
  if (dash !== -1 && !TEXT_TAIL.test(d.slice(dash))) return false;
  const words = (dash === -1 ? d : d.slice(0, dash)).split(' ');
  if (words.length < 2) return false;
  const vocabulary = new Set<string>();
  const groups = new Set<string>();
  for (const n of plannedNames) {
    for (const w of n.split(/[\/-]/)) if (w !== '') vocabulary.add(w);
    groups.add(styleGroup(n));
  }
  return groups.has(words[0]) && words.every((w) => vocabulary.has(w));
};

/** #6010: a text style whose description opens with its own name's words, as the engine writes it (`display/2xl/strong`,
 *  "display 2xl strong"). `isEngineDescription` reads the words the plan still uses, so a rung the brand dropped, on a
 *  style from before the mark, is recognized only here. */
const describesOwnName = (kind: StyleKind, s: FileStyle): boolean => {
  const d = (s.description ?? '').trim(), own = s.name.split(/[\/-]/).join(' ');
  return kind === 'text' && s.name.includes('/') && (d === own || (d.startsWith(`${own} — `) && TEXT_TAIL.test(d.slice(own.length))));
};
/** #6009: whether a style with no mark (one the agent paste wrote through its ledger, or from before the mark) reads as the engine's, with
 *  no plan in hand. */
export const readsAsEngines = (kind: StyleKind, s: FileStyle): boolean => (kind === 'text' ? describesOwnName(kind, s) : isEngineDescription(kind, s.description ?? '', []));

/**
 * Compute what an opt-in prune would remove — pure, namespace-guarded, reusing `orphansOf` and
 * `strandedCollections`. See the module header for the three arms and why each guard is what it is.
 */
/**
 * Where Prism3's collections are in this file, after an Apply Theme Rename (#3558, #1909). A Rename writes a planned
 * collection `P` as `P (Prism3)` (`renamedOf` in `collision-choice.ts`; again on a second pass, so the suffix can
 * repeat) and leaves the person's `P` alone. So `P` maps to the renamed collection when the file's `P` does not carry
 * the engine's `modes:owned` stamp and exactly that renamed one does; the person's `P` is then `kept`: never judged for
 * orphans or modes, never offered as stranded. A stamped `P`, or no stamped rename, keeps `P` as before. The suffix is
 * spelled here, not imported, because `collision-choice.ts` reaches this module through `preflight.ts`; the end-to-end
 * arm in `test-write-preflight.ts` (a real Rename, then this) holds the two spellings together.
 */
const RENAMED = / \(Prism3\)$/;
/** A name with every trailing ` (Prism3)` stripped: what a collision Rename wrote it in place of (#3558, #3869). */
export const unrenamed = (name: string): string => {
  let n = name;
  while (RENAMED.test(n)) n = n.replace(RENAMED, '');
  return n;
};
/**
 * THE PLAN'S OWN NAME, AS A RENAME WROTE IT (#3869, #3860; owner decision A, 2026-11-18). A variable or style whose
 * name, with every ` (Prism3)` suffix stripped, is a planned name is the plan's own, whatever else the file holds: a
 * collision Rename (#1909) wrote it there. It is never an orphan, so Prune never offers it, and Apply Theme's orphan
 * notes never count it. A renamed variable is a live alias target (#3869's reproduction left 44 aliases pointing at
 * the deleted one), and sparing only ever errs toward keeping. A name with no suffix is not touched by this: it is
 * planned or not exactly as before. The one rule Prune's variables arm, `orphanStyles` and Apply's variable note read.
 */
export const isRenamedPlanned = (name: string, planned: ReadonlySet<string>): boolean => name !== unrenamed(name) && planned.has(unrenamed(name));
/** `orphans` without the names `isRenamedPlanned` gives back to the plan. Order kept. */
export const unlessRenamedPlanned = (orphans: readonly string[], planned: Iterable<string>): string[] => {
  const set = new Set(planned);
  return orphans.filter((n) => !isRenamedPlanned(n, set));
};
export const ownedCollectionNames = (planned: Iterable<string>, file: readonly FileCollection[]): { of: (name: string) => string; kept: string[] } => {
  const stamped = (c: FileCollection | undefined): boolean => !!c?.ownedModeIds?.length;
  const byName = new Map(file.map((c) => [c.name, c] as const));
  const to = new Map<string, string>();
  const kept: string[] = [];
  for (const p of new Set(planned)) {
    if (stamped(byName.get(p))) continue;
    const renamed = file.filter((c) => RENAMED.test(c.name) && unrenamed(c.name) === p && stamped(c));
    if (renamed.length !== 1) continue;
    to.set(p, renamed[0].name);
    if (byName.has(p)) kept.push(p);
  }
  return { of: (name) => to.get(name) ?? name, kept };
};

/**
 * STYLES — per kind, orphans that carry a sign Prism3 made them (#6010, choice 1 A). In a top-level group that
 * kind's plan still emits (#1521), the sign is Prism3's mark (#1884) or a description it wrote; outside one it is
 * the engine's description signature (#1577), which recognizes a style a designer RENAMED out of the group. The group
 * alone is no sign: a designer adds `body/legal` to it. Reuses `orphansOf` over the names, so the ordering the rest
 * of the system reads is unchanged. A style with no sign is never listed, nor is a name that such a style shares.
 *
 * A planned name with NO separator has no group (#2467: the grid styles are bare sizes, `sm` … `2xl`).
 * Read as its own group it would put a designer's `md/wide` in the engine's namespace, so it adds none,
 * and a stale bare-named style is admitted by its description signature alone, NAMED in the review.
 * And an old `Grid / <bp>` whose `<bp>` the plan still emits is spared outright: it is the style the
 * next apply renames in place (`LEGACY_GRID_PREFIX`), not a stale one.
 *
 * Exported since #1737: Apply Theme reports this set as the styles the brand does not plan, so its report and Prune's
 * offer share one rule. A style a collision Rename wrote (`<planned> (Prism3)`) is the plan's own and never an orphan
 * (`unlessRenamedPlanned`, #3860), so the two agree after a Rename too, whichever planned names each passes.
 */
export const orphanStyles = (fileStyles: FileStyles, plannedStyles: StyleNames): PrunePlan['styles'] => {
  const styles: PrunePlan['styles'] = [];
  for (const kind of STYLE_KINDS) {
    const planned = plannedStyles[kind] ?? [];
    const plannedGroups = new Set(planned.filter((n) => n.includes('/')).map(styleGroup));
    const awaitingRename = new Set(kind === 'grid' ? planned.map((n) => LEGACY_GRID_PREFIX + n) : []);
    const live = (fileStyles[kind] ?? []).map(asFileStyle);
    const described = new Map(live.map((s) => [s.name, s.description ?? ''] as const));
    const byProvenance: string[] = [];
    // The delete is by name, and Figma lets two styles share one, so a name is offered only when every style under it is ours.
    const theirs = new Set(live.filter((s) => !s.owned && !isEngineDescription(kind, s.description ?? '', planned) && !describesOwnName(kind, s)).map((s) => s.name));
    const orphans = unlessRenamedPlanned(orphansOf(live.map((s) => s.name), planned), planned).filter((n) => {
      if (awaitingRename.has(n)) return false;
      if (theirs.has(n)) return false;
      if (plannedGroups.has(styleGroup(n))) return true;
      if (!isEngineDescription(kind, described.get(n) ?? '', planned)) return false;
      byProvenance.push(n);
      return true;
    });
    if (orphans.length) styles.push({ kind, names: orphans, byProvenance });
  }
  return styles;
};

export const computePrunePlan = (input: PruneInput): PrunePlan => {
  const { root } = input;
  const plannedVars = new Set(input.plannedVariables);
  // #3558: the plan's collection names, read where a Rename put them; the person's own collection under the default
  // name (`kept`) is neither the plan's nor stranded.
  const own = ownedCollectionNames(input.plannedCollections, input.collections);
  const ownedCollections = new Set([...input.plannedCollections].map(own.of));
  const kept = new Set(own.kept);

  // VARIABLES — orphans inside a plan-owned collection, restricted to the engine namespace. `orphansOf`
  // is the exact subtraction the executors' orphan reports use; the `inRoot` filter is the only addition,
  // and it is what leaves a hand-added foreign-root variable alone. A variable a collision Rename wrote
  // (`<planned> (Prism3)`) is the plan's own, never offered (#3869): it is what the plan's aliases point at.
  const variables: PrunePlan['variables'] = [];
  for (const c of input.collections) {
    if (!ownedCollections.has(c.name)) continue;
    const orphans = unlessRenamedPlanned(orphansOf(c.variableNames, plannedVars), plannedVars).filter((n) => inRoot(n, root));
    if (orphans.length) variables.push({ collection: c.name, names: orphans });
  }

  // STRANDED COLLECTIONS — no plan owns them, and every variable they hold is in-namespace. Empty ones
  // are left (no name to read provenance from); a foreign variable anywhere in one spares the whole
  // collection, because deleting it would take that hand-added variable with it.
  const byName = new Map(input.collections.map((c) => [c.name, c] as const));
  const collections = strandedCollections(
    input.collections.map((c) => c.name),
    ownedCollections,
  ).filter((name) => {
    if (kept.has(name)) return false;
    const c = byName.get(name);
    return !!c && c.variableNames.length > 0 && c.variableNames.every((n) => inRoot(n, root));
  });

  // MODES — every mode of a plan-owned collection the plan does not CLAIM (`claimModes`, the writer's own
  // rule, so the detector and the executor that writes modes cannot disagree about which copy survives).
  // Two guards: plan-owned, and the plan actually present here (≥1 claim) — which both refuses to judge a
  // collection this plan never wrote and guarantees the survivor Figma requires. See the header's residual.
  const plannedModesBy = new Map<string, Set<string>>();
  for (const pm of input.plannedModes) {
    const at = own.of(pm.collection);
    const set = plannedModesBy.get(at) ?? new Set<string>();
    for (const m of pm.modes) set.add(m);
    plannedModesBy.set(at, set);
  }
  const modes: PrunePlan['modes'] = [];
  const keptModes: NonNullable<PrunePlan['keptModes']> = [];
  // #5356, #5360 (owner decision 2026-12-14): a stale mode a layer still pins is kept and named, whatever the mode is
  // (an old brand mode, a dropped breakpoint). Removing it would drop that layer's pin.
  const pinned = new Map((input.modesInUse ?? []).map((u) => [`${u.collection}|${u.modeId}`, u.layers] as const));
  for (const c of input.collections) {
    if (!ownedCollections.has(c.name)) continue;
    const declared = plannedModesBy.get(c.name);
    if (!declared || declared.size === 0) continue;
    // PROVENANCE (#1581) — where the collection carries the engine's stamp, only the ids the engine wrote
    // are offered; a mode the designer added is theirs and is left alone. An ABSENT or EMPTY stamp keeps
    // the pre-#1581 behavior exactly (every stale mode offered, named), because that is what every file
    // written before the stamp existed has, and a file the engine has not re-applied since must not
    // silently stop being cleanable. Read from the SNAPSHOT, not from Figma — this stays pure.
    const offer = staleModesOf(c.modes, [...declared], c.ownedModeIds).filter((m) => {
      const layers = pinned.get(`${c.name}|${m.modeId}`);
      if (layers?.length) keptModes.push({ collection: c.name, mode: m.name, layers });
      return !layers?.length;
    });
    if (offer.length) modes.push({ collection: c.name, modes: offer });
  }

  // STYLES — `orphanStyles` above, the same set Apply Theme reports (#1737).
  // #6010 (choice 2 A): a stale style layers use is kept and named, as a mode in use is. So is one whose use can't be read.
  const keptStyles: NonNullable<PrunePlan['keptStyles']> = [];
  const styles = orphanStyles(input.styles, input.plannedStyles).map((g) => {
    const used = new Map<string, readonly string[] | null>();
    for (const s of input.styles[g.kind].map(asFileStyle)) if (s.usedBy === null || s.usedBy?.length) used.set(s.name, s.usedBy === null || used.get(s.name) === null ? null : [...(used.get(s.name) ?? []), ...s.usedBy]);
    for (const name of g.names) if (used.has(name)) keptStyles.push({ kind: g.kind, name, layers: used.get(name) ?? null });
    const free = (n: string): boolean => !used.has(n);
    return { ...g, names: g.names.filter(free), byProvenance: g.byProvenance.filter(free) };
  }).filter((g) => g.names.length);
  return { variables, collections, modes, styles, ...(keptModes.length ? { keptModes } : {}), ...(keptStyles.length ? { keptStyles } : {}) };
};

/**
 * #4472 (Q-AM1 A): the variables a kept mode still shows, taken out of the plan. A removed brand's mode stays while a layer
 * pins it (`keptModes`), and its values alias the brand's own colors, which no plan writes any more. Deleting those would
 * change the layers the mode was kept for, so they stay until the mode goes. Pure.
 */
export const keepUsedByKeptModes = (
  p: PrunePlan,
  cols: readonly { id: string; name: string; modes: readonly VarMode[] }[],
  vars: readonly { id: string; name: string; variableCollectionId: string; valuesByMode: Readonly<Record<string, unknown>> }[],
): PrunePlan => {
  const used = new Set<string>();
  for (const k of p.keptModes ?? []) {
    const col = cols.find((c) => c.name === k.collection);
    for (const m of col?.modes ?? []) if (m.name === k.mode) for (const v of vars) {
      const to = v.variableCollectionId === col!.id ? v.valuesByMode[m.modeId] as { type?: string; id?: string } | undefined : undefined;
      if (to?.type === 'VARIABLE_ALIAS' && to.id) used.add(to.id);
    }
  }
  if (!used.size) return p;
  const names = new Set(vars.filter((v) => used.has(v.id)).map((v) => `${cols.find((c) => c.id === v.variableCollectionId)?.name}|${v.name}`));
  return { ...p, variables: p.variables.map((g) => ({ ...g, names: g.names.filter((n) => !names.has(`${g.collection}|${n}`)) })).filter((g) => g.names.length) };
};

/**
 * Apply Theme's note for the styles this brand does not plan (#1737): `orphanStyles`'s set, counted per kind, in the
 * shape of the orphan-variable note beside it. Reported, never deleted: Prune is the delete path. Empty when there is
 * none. Copy DRAFT for the owner.
 */
export const styleOrphanNote = (styles: PrunePlan['styles']): string => {
  const n = styles.reduce((t, g) => t + g.names.length, 0);
  if (n === 0) return '';
  return `⚠ ${n} style${n === 1 ? '' : 's'} the brand no longer writes (${styles.map((g) => `${g.kind}: ${g.names.length}`).join(', ')}). Nothing was deleted — Update file › Clean up lists them`;
};

/**
 * #5198 slice 4: THE ROWS CLEAN UP HELD, taken out of a plan. Clean up's checkbox list holds a row, never a single
 * variable: a style (its kind and name), a collection (`collections`: a plan-owned collection's stale variables, or a
 * stranded collection whole; the two never share a name, as the four sets are disjoint), or a mode of a collection, by
 * name, so a held mode keeps every copy of that name. What is held is left out, and everything else stays, so an empty
 * hold is the plan itself. `keptModes` is the review text's and goes through untouched. Pure.
 */
export const holdPrunePlan = (p: PrunePlan, hold: { styles?: readonly { kind: string; name: string }[]; collections?: readonly string[]; modes?: readonly { collection: string; mode: string }[] }): PrunePlan => {
  const cols = new Set(hold.collections ?? []);
  const styles = hold.styles ?? [];
  const modes = hold.modes ?? [];
  if (!cols.size && !styles.length && !modes.length) return p;
  const styleHeld = (kind: string, name: string): boolean => styles.some((h) => h.kind === kind && h.name === name);
  return {
    ...p,
    variables: p.variables.filter((g) => !cols.has(g.collection)),
    collections: p.collections.filter((c) => !cols.has(c)),
    modes: p.modes.map((g) => ({ ...g, modes: g.modes.filter((m) => !modes.some((h) => h.collection === g.collection && h.mode === m.name)) })).filter((g) => g.modes.length > 0),
    styles: p.styles.map((g) => ({ ...g, names: g.names.filter((n) => !styleHeld(g.kind, n)), byProvenance: g.byProvenance.filter((n) => !styleHeld(g.kind, n)) })).filter((g) => g.names.length > 0),
  };
};

/** What says whether other files may use an item: its publish status, or null where Figma could not say. */
export type StatusOf = (of: 'style' | 'collection', name: string, kind?: string) => Promise<string | null>;
/**
 * #6140, #6415 (owner decisions Q-HE5 A and Q-HE7 A, 2026-12-24): WHY EACH STALE STYLE, COLLECTION AND MODE STARTS UNTICKED, by
 * row. Every one has a reason, and stays unless a person ticks it, until Theme records what it writes (#678): nothing says yet
 * whether its values are Prism3's.
 *   · edited: a text style whose words name another (a copy, `of` it, or a rename), or any style whose description somebody
 *     rewrote. A copy may carry Prism3's mark, so the mark can't tell. A copy of a shadow, a gradient or a grid shares the
 *     words of one the brand writes. Two stale ones that share them can't be told apart, so neither is called the copy.
 *   · published: other files may use it, and Figma counts only this file's layers.
 *   · unchecked: the rest. A variable's name is no proof, since a designer names a new token like its neighbors. Nor is a
 *     mode's recorded id: it survives a rename, so a renamed mode reads as a dropped one.
 */
export const pruneWhy = async (plan: PrunePlan, styles: FileStyles, planned: StyleNames, statusOf: StatusOf): Promise<Record<string, PruneWhy>> => {
  const out: Record<string, PruneWhy> = {};
  const seen = (status: string | null): PruneWhy => ({ w: status === null || status === 'UNPUBLISHED' ? 'unchecked' : 'published' });
  for (const g of plan.styles) {
    const live = styles[g.kind].map(asFileStyle);
    for (const name of g.names) {
      const mine = live.filter((s) => s.name === name);
      const own = g.kind === 'text' && mine.every((s) => describesOwnName('text', s));
      const twin = own ? undefined : live.find((s) => s.name !== name && !!s.description && mine.some((m) => m.description === s.description) && (g.kind === 'text' ? describesOwnName('text', s) : planned[g.kind].includes(s.name)));
      const theirs = !own && (g.kind === 'text' || !mine.every((s) => isEngineDescription(g.kind, s.description ?? '', planned[g.kind])));
      out[`style=${g.kind}/${name}`] = twin ? { w: 'edited', of: twin.name } : theirs ? { w: 'edited' } : seen(await statusOf('style', name, g.kind));
    }
  }
  for (const c of [...plan.variables.map((g) => g.collection), ...plan.collections]) out[`col=${c}`] = seen(await statusOf('collection', c));
  for (const g of plan.modes) { const why = seen(await statusOf('collection', g.collection)); for (const m of g.modes) out[`mode=${g.collection}/${m.name}`] = why; }
  return out;
};
/** #6846: and each empty former page, by its row. A page is told by its name and by being empty, and neither says who made it. */
export const pagesWhy = (pages: readonly string[]): Record<string, PruneWhy> => Object.fromEntries(pages.map((p) => [`page=${p}`, { w: 'unchecked' as const }]));
/** The hold a delete runs with: what the person held, and each item with a `why` nobody ticked (`also`). */
export const holdWith = (hold: PruneHold, plan: PrunePlan, why: Readonly<Record<string, PruneWhy>>, emptyPages: readonly string[] = []): { hold: PruneHold; kept: string[] } => {
  const also = new Set(hold.also ?? []);
  const left = (k: string): boolean => k in why && !also.has(k);
  const styles = plan.styles.flatMap((g) => g.names.filter((n) => left(`style=${g.kind}/${n}`)).map((name) => ({ kind: g.kind as string, name })));
  const collections = [...plan.variables.map((g) => g.collection), ...plan.collections].filter((c) => left(`col=${c}`));
  const modes = plan.modes.flatMap((g) => g.modes.filter((m) => left(`mode=${g.collection}/${m.name}`)).map((m) => ({ collection: g.collection, mode: m.name })));
  const pages = emptyPages.filter((p) => left(`page=${p}`));
  return { hold: { ...hold, pages: [...(hold.pages ?? []), ...pages], styles: [...(hold.styles ?? []), ...styles], collections: [...(hold.collections ?? []), ...collections], modes: [...(hold.modes ?? []), ...modes] },
    // Each with its kind, as a style, a collection and a mode can share a name.
    kept: [...styles.map((s) => `${s.kind} style ${s.name}`), ...collections.map((c) => plan.collections.includes(c) ? `collection ${c}` : `variables in ${c}`), ...modes.map((m) => `${m.collection} mode ${m.mode}`), ...pages.map((p) => `page ${p.replace(/^↳ /, '')}`)] };
};

/** Total items a prune plan would remove — the count shown to the designer before they confirm. */
export const prunePlanCount = (p: PrunePlan): number =>
  p.variables.reduce((n, g) => n + g.names.length, 0) +
  p.collections.length +
  p.modes.reduce((n, g) => n + g.modes.length, 0) +
  p.styles.reduce((n, g) => n + g.names.length, 0);

/* ── the executor ─────────────────────────────────────────────────────────────────────────────── */

/** The minimal live-object surface the executor deletes through — declared as a port so the Node
 *  harness can drive `applyPrunePlan` against a shim, the same way `VariablesApi` lets `applyWritePlan`
 *  run with no real Figma. The real `Variable` / `VariableCollection` / `TextStyle` each carry a
 *  `remove()` and structurally satisfy these. */
export interface RemovableVariable {
  id: string;
  name: string;
  variableCollectionId: string;
  remove(): void;
}
export interface RemovableCollection {
  id: string;
  name: string;
  /** Read to resolve a planned `modeId` against the live collection, so a mode that has already gone is a
   *  recorded miss rather than a throw. */
  modes: VarMode[];
  removeMode(modeId: string): void;
  remove(): void;
  /** The collection's planned-modes record (#1704), which a removed mode must leave too. Optional, as on the
   *  write port: a shim with no shared data exercises the absent path. */
  getSharedPluginData?(namespace: string, key: string): string;
  setSharedPluginData?(namespace: string, key: string, value: string): void;
}
export interface RemovableStyle {
  name: string;
  remove(): void;
}
export interface PruneApi {
  getLocalVariableCollectionsAsync(): Promise<RemovableCollection[]>;
  getLocalVariablesAsync(): Promise<RemovableVariable[]>;
  getLocalTextStylesAsync(): Promise<RemovableStyle[]>;
  getLocalEffectStylesAsync(): Promise<RemovableStyle[]>;
  getLocalPaintStylesAsync(): Promise<RemovableStyle[]>;
  getLocalGridStylesAsync(): Promise<RemovableStyle[]>;
}

/** What the prune executor removed — counts per kind, plus any named item it could not find live. */
export interface PruneResult {
  variables: number;
  collections: number;
  modes: number;
  styles: number;
  /** Names the plan asked to remove that were not present in the live read — empty when the plan was
   *  computed from the same file state (the normal path). Recorded, never thrown, so a race that dropped
   *  a name between compute and apply is reported rather than silent. */
  misses: string[];
  /** #3697 R6: items whose own `remove()` threw, as `<kind>:<name>`. Each removal is tried on its own, so one
   *  that throws is recorded here and the run goes on to the next; the counts above stay true. */
  failed: string[];
}

/** An empty result — the running counts `applyPrunePlan` fills in place (#3697 R6). */
export const emptyPruneResult = (): PruneResult => ({ variables: 0, collections: 0, modes: 0, styles: 0, misses: [], failed: [] });

/**
 * Delete exactly what `plan` names, and nothing else. Variables are matched by (collection name,
 * variable name) — a plan-owned collection name is unique in an engine-written file — stranded
 * collections by name (which removes their variables with them, so those are never deleted twice), modes
 * by (collection name, modeId), and styles by name within their own kind. A name the plan carries but the
 * file no longer holds is recorded in `misses`.
 *
 * NOTHING IS READ OFF AN OBJECT AFTER ITS `remove()`. The host invalidates a removed style, variable or
 * collection, and reading any property of it throws (`in get_name: The style with id "…" does not exist`
 * — seen live, on the first text style a confirmed prune removed). So every name, id and collection id the
 * executor matches on is read ONCE, up front, before the first delete, and each object is removed at most
 * once. The test shim throws the same way, which is what keeps this ordering pinned.
 *
 * MODES ARE REMOVED FIRST, before the stranded collections. The two sets are disjoint by construction
 * (the detector only proposes modes inside plan-owned collections), so the order changes no outcome — but
 * it keeps the destructive-and-narrow step ahead of the destructive-and-wide one, so a throw in the
 * collection sweep cannot leave a half-reconciled mode set behind it.
 *
 * EACH REMOVAL IS TRIED ON ITS OWN, AND THE COUNTS RUN IN PLACE (#3697 R6, H2). A `remove()` that throws is
 * recorded in `failed` and the run moves on; the counts count only removals that returned. They are kept in
 * `counts`, which the caller owns, so a throw outside a removal (a read of the file) still leaves the caller
 * holding what was removed before it, and the verdict never says 0 for a half-pruned file.
 */
export const applyPrunePlan = async (plan: PrunePlan, api: PruneApi, counts: PruneResult = emptyPruneResult()): Promise<PruneResult> => {
  const collections = await api.getLocalVariableCollectionsAsync();
  const vars = await api.getLocalVariablesAsync();
  const stylesByKind: Record<StyleKind, RemovableStyle[]> = {
    text: await api.getLocalTextStylesAsync(),
    effect: await api.getLocalEffectStylesAsync(),
    paint: await api.getLocalPaintStylesAsync(),
    grid: await api.getLocalGridStylesAsync(),
  };
  const misses = counts.misses;
  /** One removal, tried on its own: true when it returned, false (and recorded) when it threw. */
  const tryRemove = (label: string, remove: () => void): boolean => {
    try { remove(); return true; } catch (e) { counts.failed.push(`${label} (${(e as Error)?.message ?? String(e)})`); return false; }
  };

  // Every property the executor matches on, read BEFORE the first `remove()` (see above). `gone` marks what
  // this run removed, so an object two plan groups both name is removed once and never read again; the
  // second naming is a miss. For STYLES this is purely defensive: `computePrunePlan` emits one group per
  // kind. For VARIABLES the detector emits one group per collection ENTRY, and the lookup below is by
  // name, so two groups resolve to one collection only if the file holds two collections of the same name.
  // Pinned either way by the `duplicate groups` arm of `test-prune.ts`.
  const liveColls = collections.map((obj) => ({ obj, id: obj.id, name: obj.name }));
  const liveVars = vars.map((obj) => ({ obj, name: obj.name, collectionId: obj.variableCollectionId, gone: false }));
  const liveStyles = Object.fromEntries(
    STYLE_KINDS.map((k) => [k, (stylesByKind[k] ?? []).map((obj) => ({ obj, name: obj.name, gone: false }))]),
  ) as Record<StyleKind, { obj: RemovableStyle; name: string; gone: boolean }[]>;

  // Orphan variables, scoped to their own collection by id so a name shared across collections can't
  // cross-delete.
  const collByName = new Map(liveColls.map((c) => [c.name, c] as const));
  for (const grp of plan.variables) {
    const coll = collByName.get(grp.collection);
    if (!coll) {
      for (const n of grp.names) misses.push(`var:${grp.collection}/${n}`);
      continue;
    }
    const want = new Set(grp.names);
    const found = new Set<string>();
    for (const v of liveVars) {
      if (!v.gone && v.collectionId === coll.id && want.has(v.name)) {
        // Found, whether or not its removal returns: a throw is a failure, not a miss. Marked gone either way, so
        // the object is never touched again.
        found.add(v.name);
        v.gone = true;
        if (tryRemove(`var:${grp.collection}/${v.name}`, () => v.obj.remove())) counts.variables++;
      }
    }
    for (const n of grp.names) if (!found.has(n)) misses.push(`var:${grp.collection}/${n}`);
  }

  // Stale modes, by modeId inside their own collection. Resolved against the live mode list rather than
  // removed blind, so a mode that has already gone is a miss (named by its NAME, which is what a designer
  // recognises) instead of a throw out of Figma's `removeMode`.
  for (const grp of plan.modes) {
    const entry = collByName.get(grp.collection);
    if (!entry) {
      for (const m of grp.modes) misses.push(`mode:${grp.collection}/${m.name}`);
      continue;
    }
    // Read live, not from the snapshot: `removeMode` changes the list, and the collection itself is still
    // live here — stranded collections go below, and the detector never offers a mode in one.
    const coll = entry.obj;
    const removed: string[] = [];
    for (const m of grp.modes) {
      if (!coll.modes.some((x) => x.modeId === m.modeId)) { misses.push(`mode:${grp.collection}/${m.name}`); continue; }
      if (!tryRemove(`mode:${grp.collection}/${m.name}`, () => coll.removeMode(m.modeId))) continue;
      removed.push(m.name);
      counts.modes++;
    }
    // A pruned mode leaves the collection's planned-modes record too (#1704): the prune plan is built from the
    // knobs, which need not have been applied, so a mode the last apply planned can be removed here — and a
    // record still naming it would make the boot read-back report a missing mode the designer chose to remove.
    const planned = plannedModeNames(coll);
    if (planned && removed.length) stampPlannedModes(coll, planned.filter((n) => !removed.includes(n)));
  }

  // Stranded collections — the whole collection, its variables with it.
  const strand = new Set(plan.collections);
  for (const c of liveColls) {
    if (strand.has(c.name) && tryRemove(`collection:${c.name}`, () => c.obj.remove())) counts.collections++;
  }
  const presentCollections = new Set(liveColls.map((c) => c.name));
  for (const name of plan.collections) if (!presentCollections.has(name)) misses.push(`collection:${name}`);

  // Orphan styles, by name WITHIN their kind — a `shadow/lg` effect style and a `shadow/lg` paint style
  // are two different objects on two different APIs, so the kind is part of the key.
  for (const grp of plan.styles) {
    const want = new Set(grp.names);
    const found = new Set<string>();
    for (const s of liveStyles[grp.kind] ?? []) {
      if (!s.gone && want.has(s.name)) {
        found.add(s.name);
        s.gone = true;
        if (tryRemove(`${grp.kind}-style:${s.name}`, () => s.obj.remove())) counts.styles++;
      }
    }
    for (const n of grp.names) if (!found.has(n)) misses.push(`${grp.kind}-style:${n}`);
  }

  return counts;
};

/* ── prose (shipped in the plugin bundle; voice-standard applies) ────────────────────────────────── */

/** Non-zero count parts, in the order a designer reads them, e.g. `2 styles, 1 mode, 1 variable`. */
const parts = (styles: number, modes: number, variables: number, collections: number): string =>
  [
    [styles, 'style'] as const,
    [modes, 'mode'] as const,
    [variables, 'variable'] as const,
    [collections, 'collection'] as const,
  ]
    .filter(([n]) => n > 0)
    .map(([n, noun]) => `${n} ${noun}${n === 1 ? '' : 's'}`)
    .join(', ');

/**
 * The modes a prune would remove, NAMED per collection — the one arm whose items are spelled out rather
 * than counted, because a mode carries no provenance (see the header's residual) and removing one drops
 * its value from every variable in the collection. The designer reads `layout → xs, lg, xl, 2xl` and can
 * cancel if one of those is theirs.
 */
const modeNote = (p: PrunePlan): string =>
  p.modes.length === 0
    ? ''
    : ` The modes are ${p.modes.map((g) => `${g.collection} → ${g.modes.map((m) => m.name).join(', ')}`).join('; ')};` +
      ' removing a mode drops its value from every variable in that collection.';

/** Names shown per collection in `varNote` before the tail takes over. Small on purpose: the note names
 *  the targets of the most numerous arm, so past a handful it would bury the count it sits beside rather
 *  than inform it — the same truncate-and-say-so discipline as #1579's 60 kB report cap. Held here as a
 *  named constant so the test drives a fixture past it and the cap fails by name (#1585). */
const VAR_NOTE_CAP = 8;

/**
 * The variables a prune would remove, NAMED per collection — the most numerous arm, and until #1585 the
 * one that showed only a count. A destructive action names its targets: the designer reads
 * `color → surface.raised, surface.sunken, …` and cancels if one is theirs. Capped at `VAR_NOTE_CAP` names
 * per collection with the remainder reported as `+K more`, so the note stays a summary and never becomes a
 * wall that hides the count it replaced. Every name here is in this theme's namespace — the detector's root
 * guard is what put it in the plan — so nothing outside the engine's own names is ever named for deletion.
 */
const varNote = (p: PrunePlan): string => {
  if (p.variables.length === 0) return '';
  const groups = p.variables.map((g) => {
    const shown = g.names.slice(0, VAR_NOTE_CAP);
    const extra = g.names.length - shown.length;
    const items = extra > 0 ? [...shown, `… +${extra} more`] : shown;
    return `${g.collection} → ${items.join(', ')}`;
  });
  return ` The variables are ${groups.join('; ')}.`;
};

/**
 * The styles admitted only by their description's signature (#1577), NAMED — the ones whose group the plan
 * no longer emits, so the designer cannot infer them from the plan in front of them. A rename gets a style here,
 * and so does a brand that stops writing it (a dropped breakpoint), so the note says where the recognition came from
 * and never that somebody renamed it (#6140).
 */
const styleNote = (p: PrunePlan): string => {
  const named = p.styles.filter((g) => g.byProvenance.length);
  if (named.length === 0) return '';
  const list = named.map((g) => `${g.kind} → ${g.byProvenance.join(', ')}`).join('; ');
  const one = named.reduce((n, g) => n + g.byProvenance.length, 0) === 1;
  return ` ${list} ${one ? 'is' : 'are'} outside the groups this theme emits, and ${one ? 'is' : 'are'} ` +
    `included because ${one ? 'its' : 'their'} description is one the engine wrote.`;
};

/** `color and core`, `color, core and text-spacing`. */
const andList = (xs: readonly string[]): string => xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`;
/** Old brand modes grouped by mode name, in first-seen order: `brand-b on color and core`. */
const byMode = (xs: readonly { collection: string; mode: string }[]): string => {
  const at = new Map<string, string[]>();
  for (const x of xs) at.set(x.mode, [...(at.get(x.mode) ?? []), x.collection]);
  return [...at].map(([mode, cols]) => `${mode} on ${andList(cols)}`).join('; ');
};

/**
 * Apply Theme's run-log offer (#5356, owner decision A): the old brand modes the file still holds beside its `brand`
 * collection, kept and named, with where to remove them. '' when there is none.
 */
export const supersededBrandModesItem = (xs: readonly { collection: string; mode: string }[]): string => {
  if (!xs.length) return '';
  const brands = new Set(xs.map((x) => x.mode)).size;
  return `Old brand mode${xs.length === 1 ? '' : 's'}: ${byMode(xs)}. The brand collection holds ${brands === 1 ? 'that brand' : 'those brands'} now. ` +
    `Nothing was removed — Update file › Clean up offers to remove ${xs.length === 1 ? 'it' : 'them'}`;
};

/**
 * Apply Theme's run-log line for the other leftover modes on `core` (#5642, owner decision Q4 A), and, since #4472, for the
 * `brand` modes of a brand removed or renamed: each mode an earlier
 * theme gave it that this one doesn't write and `supersededBrandModesItem` doesn't name. "Lists", not "offers to
 * remove": Clean up keeps a mode a layer pins, and names it. '' when there is none. Copy DRAFT for the owner.
 */
export const leftoverCoreModesItem = (collection: string, modes: readonly string[]): string => {
  if (!modes.length) return '';
  const one = modes.length === 1;
  return `Leftover mode${one ? '' : 's'} on ${collection}: ${andList(modes)}. This theme doesn't write ${one ? 'it' : 'them'}. ` +
    `Nothing was removed — Update file › Clean up lists ${one ? 'it' : 'them'}`;
};

/** Clean up's review sentence for the old brand modes it offers (#5356). '' when it offers none. */
const oldBrandModeNote = (p: PrunePlan, brands: readonly string[]): string => {
  const xs = p.modes.flatMap((g) => g.modes.filter((m) => supersededBrandMode(m.name, brands)).map((m) => ({ collection: g.collection, mode: m.name })));
  if (!xs.length) return '';
  return ` ${byMode(xs)} ${xs.length === 1 ? 'is an old brand mode' : 'are old brand modes'}; the brand collection holds each brand now.`;
};

/** The stale modes Clean up keeps because a layer still pins them (#5356, #5360), named with the layers. '' for none.
 *  Said before and after a removal, so the run log holds it either way. */
export const keptBrandModesNote = (p: Pick<PrunePlan, 'keptModes'>): string =>
  (p.keptModes ?? []).map((k) => ` Kept the old ${k.mode} mode on ${k.collection} — ${k.layers.length} layer${k.layers.length === 1 ? '' : 's'} still use${k.layers.length === 1 ? 's' : ''} it (${k.layers.slice(0, 3).join(', ')}${k.layers.length > 3 ? '…' : ''}).`).join('');

/** #6010: the stale styles Clean up keeps because layers use them, named with how many. One line each for the tab
 *  (`PruneGroups.kept`), and the same words after a removal. DRAFT copy. */
export const keptStyleLines = (p: Pick<PrunePlan, 'keptStyles'>): string[] =>
  (p.keptStyles ?? []).map((k) => k.layers === null ? `Kept the ${k.kind} style ${k.name} — Figma couldn't say whether layers use it.`
    : `Kept the ${k.kind} style ${k.name} — ${k.layers.length} layer${k.layers.length === 1 ? '' : 's'} still use${k.layers.length === 1 ? 's' : ''} it (${k.layers.slice(0, 3).join(', ')}${k.layers.length > 3 ? '…' : ''}).`);
/** Everything a clean-up kept, modes then styles, as one run of sentences. */
export const keptNote = (p: Pick<PrunePlan, 'keptModes' | 'keptStyles'>): string => keptBrandModesNote(p) + keptStyleLines(p).map((l) => ` ${l}`).join('');

/**
 * The review text shown before a prune runs — the count, the scope, and the consequence, per the voice
 * standard's Destructive tone (name the consequence and its scope). Recessive: it states what the delete
 * touches and, as importantly, what it leaves.
 */
export const prunePreviewSummary = (p: PrunePlan, brands: readonly string[] = []): string => {
  const vars = p.variables.reduce((n, g) => n + g.names.length, 0);
  const modes = p.modes.reduce((n, g) => n + g.modes.length, 0);
  const styles = p.styles.reduce((n, g) => n + g.names.length, 0);
  const count = prunePlanCount(p);
  if (count === 0) {
    // #6010: never "every style in this file is one the brand writes": a designer's own styles are in it too.
    return (p.keptModes?.length || p.keptStyles?.length ? 'Nothing to remove.' : 'No stale items — the brand still writes everything Prism3 made in this file.') + keptNote(p);
  }
  const one = count === 1;
  return (
    `${parts(styles, modes, vars, p.collections.length)} the brand no longer uses, all within this theme's namespace. ` +
    `Deleting ${one ? 'it' : 'them'} unbinds any layer that uses ${one ? 'it' : 'them'}; nothing outside the namespace is touched.` +
    varNote(p) +
    modeNote(p) +
    oldBrandModeNote(p, brands) +
    keptNote(p) +
    styleNote(p)
  );
};

/** The verdict text after a prune runs — what was removed, in the file's terms (no congratulation). */
export const pruneAppliedSummary = (r: PruneResult): string => {
  const total = r.variables + r.collections + r.modes + r.styles;
  const failNote = r.failed.length ? ` ${PRUNE_COPY.failed(r.failed.length)}` : '';
  if (total === 0) return r.failed.length ? `Nothing removed.${failNote}` : 'Nothing removed — the file held no stale items in this theme’s namespace.';
  const missNote = r.misses.length ? ` ${r.misses.length} named item${r.misses.length === 1 ? '' : 's'} could not be found.` : '';
  return `Removed ${total} stale item${total === 1 ? '' : 's'}: ${parts(r.styles, r.modes, r.variables, r.collections)}.${missNote}${failNote}`;
};

/**
 * #3697 R6 (H2): the lines a confirmed prune says when it removes nothing, or stops partway. Owner-approved wording
 * (D3709.1, as drafted, 2026-11-12): the decision named the behavior, and the owner approved these words on R6's PR.
 */
export const PRUNE_COPY = {
  /** #6140, DRAFT: what a confirm kept because it may be somebody's. */
  keptAsks: (names: readonly string[]): string => `Kept, as Prism3 can't be sure of these: ${names.slice(0, 8).join(', ')}${names.length > 8 ? ` and ${names.length - 8} more` : ''}. To remove any, tick them in Update file › Clean up.`,
  /** #5262 (owner decision (b), 2026-12-11): Clean up judges against the brand the file holds, and this file holds none,
   *  so there is nothing to judge against. Approved by the owner (2026-12-11). */
  noBrand: 'Nothing removed — this file holds no Prism3 brand to check against. Run Update file with Theme ticked first.',
  /** #5262: the brand the file holds was saved by a build this one can't read. Approved by the owner (2026-12-11). */
  unreadableBrand: "Nothing removed — this file's brand was saved by a Prism3 build this plugin can't read. Update the plugin, then try again.",
  /** The confirm's `previewHash` is not the plan a fresh read gives now. */
  moved: 'Nothing removed — the file changed after the check. Check again.',
  /** The named version could not be saved, so nothing is removed. */
  noVersion: (why: string): string => `Nothing removed — the named version could not be saved (${why}).`,
  /** Removals whose own `remove()` threw (`PruneResult.failed`). */
  failed: (n: number): string => `${n} item${n === 1 ? '' : 's'} could not be removed.`,
  /** A throw outside a removal, with the counts removed before it. */
  stopped: (r: PruneResult, why: string): string => {
    const total = r.variables + r.collections + r.modes + r.styles;
    return `Clean up stopped — ${why}. ` + (total
      ? `Removed ${total} stale item${total === 1 ? '' : 's'} before it stopped: ${parts(r.styles, r.modes, r.variables, r.collections)}.`
      : 'Nothing was removed.');
  },
} as const;

/** FNV-1a over a string, as `update-apply.ts` hashes its check. */
const fnv = (s: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
};

/**
 * #3697 R6 (H2): the one hash a prune confirm echoes, as `update-components` echoes its check's. Over the plan a fresh
 * read gives and the stale canvas labels (by id), so a confirm acts on exactly the list its preview showed: an item that
 * came or went between the two refuses the delete.
 */
export const prunePreviewHashOf = (plan: PrunePlan, furniture: readonly string[]): string =>
  fnv(JSON.stringify([plan.variables, plan.collections, plan.modes.map((g) => [g.collection, g.modes.map((m) => m.modeId)]), plan.styles.map((g) => [g.kind, g.names]), [...furniture].sort()]));

/** Why a prune confirm is refused before anything is removed, or null to go ahead (#3697 R6). Pure, so the shim
 *  test drives every arm. `previewHash` empty is a missing echo, refused as a moved file. */
export const pruneConfirmRefusal = (o: { previewHash: string; currentHash: string }): string | null =>
  o.previewHash !== o.currentHash ? PRUNE_COPY.moved : null;

/** #5381: WHAT EACH COLLECTION HOLDS, for Clean up's row tiles (owner Q5381.3 B, 2026-12-15: string and boolean
 *  collections take drawings of their own). A collection that holds any color is a color one, as `colorCollections`
 *  has said since #5198 slice 4. Else it is a string or a boolean one when every variable in it is that type. Every
 *  other collection, a number one or a mix of types, is listed in none and draws the number collection's tile. A
 *  collection with no variables is listed in none. */
export const collectionValueKinds = (
  cols: readonly { readonly id: string; readonly name: string }[],
  vars: readonly { readonly variableCollectionId: string; readonly resolvedType: string }[],
): { color: string[]; string: string[]; boolean: string[] } => {
  const out = { color: [] as string[], string: [] as string[], boolean: [] as string[] };
  for (const c of cols) {
    const types = vars.filter((v) => v.variableCollectionId === c.id).map((v) => v.resolvedType);
    if (!types.length) continue;
    if (types.includes('COLOR')) out.color.push(c.name);
    else if (types.every((t) => t === 'STRING')) out.string.push(c.name);
    else if (types.every((t) => t === 'BOOLEAN')) out.boolean.push(c.name);
  }
  return out;
};
