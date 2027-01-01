/**
 * Prism3 Figma plugin — the apply PRE-FLIGHT: the foreign-file safety floor (#506 case c).
 *
 * Every write executor is find-by-name → reuse, so before this a file holding a collection, variable or
 * style that merely SHARED a name with Prism3's was adopted as if Prism3 had made it. Two failures
 * followed from that, and this module is the floor under both:
 *
 *   1. **A partial write.** A same-named variable of another type (a designer's FLOAT `…/primary` where
 *      Prism3 writes COLOR) throws at `setValueForMode`, partway through the passes. The passes mutate as
 *      they go and there is no undo, so the file was left half-themed.
 *   2. **A silent overwrite.** A same-named collection or style someone else made was taken over — its
 *      values replaced, its modes reconciled into Prism3's — with nothing said.
 *
 * THE RULE: read everything an apply will touch, BEFORE the first write, and if anything is incompatible
 * write NOTHING and report every conflict. `guardApply` is the one place that ordering lives; `main.ts`
 * hands it the whole write sequence (the rename pre-pass included — it renames collections, so it is a
 * write) as a callback it only calls on a clean pre-flight.
 *
 * ── PROVENANCE: WHAT "PRISM3 MADE THIS" MEANS HERE ─────────────────────────────────────────────────────
 *
 * Each item is judged by the record Prism3 writes on it:
 *
 *   · COLLECTION — the `modes:owned` shared-plugin-data stamp every apply writes since #1581
 *     (`ownedModeIds`). Present → Prism3's, reused exactly as before. Absent → someone else's.
 *   · STYLE — the ownership mark every style writer stamps since #1884 (`isMarkedOwned`,
 *     `provenance.ts`). Present → Prism3's, whatever its description now says. Absent → the engine's
 *     own description signature (#1577, `isEngineDescription`) is the evidence for a style written
 *     before the mark existed. Engine-shaped → Prism3's, and the write stamps it. Anything else,
 *     including empty → someone else's. The mark comes first because the description is the
 *     designer's to edit: judged by it alone, one rewritten description refused every later apply.
 *     A GRID style is not judged here at all (#2467, owner decision Q234 A): its names are bare sizes,
 *     so a client's own `sm` is a collision to expect, and the executor skips that one size rather than
 *     this refusing the whole apply. It judges by the mark and the signature alone (`isPrism3GridStyle`).
 *   · VARIABLE — no marker of its own: it is judged by its collection, plus a `resolvedType` check against
 *     the type the plan writes, which is the conflict that throws. `provenance.ts` says why. AND ONE A PERSON MADE in a
 *     collection of Prism3's, under a name Theme writes now (#7105): one the last Theme didn't leave (`heldIds`), with neither
 *     a description nor a code name, which Theme gives each of its own. One a person described can't be told from one an
 *     agent pasted, so it isn't claimed to be theirs; nor is any in a file with no stamp, from before #6009.
 *
 * **THE LEGACY PRESUMPTION, and it is a deliberate deviation worth reviewing** — the same one
 * `stampOwnedModes` makes, for the same reason. A file Prism3 themed BEFORE #1581 carries no stamp on any
 * collection, and before the text-style description fix its text styles carried no description. Judged
 * strictly, every such file would read as foreign and refuse its own re-apply — the floor would break case
 * (a) to fix case (c). So when the file carries Prism3's persisted brand (`prism3/brandInput` on the root,
 * written only by a Prism3 apply since #131) AND no collection in it carries a #1581 stamp yet, same-named
 * items are presumed Prism3's: exactly today's behavior, frozen for files that predate the record. The
 * first apply that passes stamps every collection it writes and marks every style (#1884), and from then
 * on the presumption is off and the strict rule holds. A file with neither record — the foreign case this exists for — is never presumed.
 * `resolvedType` is checked in every era; a type mismatch is a conflict whoever made the variable, with one exception:
 * a FLOAT in Prism3's own stamped `motion` collection where the plan writes TIMING is replaced by the write
 * (#2412, Q293 A, `replacesOnRetype` in `write-figma.ts`), so it is not reported here.
 * Reversing the presumption is one line — see `legacy` in `preflightApply`.
 *
 * Read-only by construction: the port has no create/set members, so a pre-flight that tried to write
 * would not compile.
 *
 * NOT covered, stated: a variable the rename pass would MIGRATE is checked under its current name only,
 * not the planned one it moves to (the rename map moves the engine's own names inside a collection this
 * check has already cleared, and a rename does not change a type). The CAPACITY checks run after it, in
 * `guardApply`: Figma's 5,000-variable cap per collection (`variableLimitOf`, #4472) and the plan's mode cap
 * (`modeLimitOf`, #4157), which counts the brand layer's modes too.
 */
import type { BrandSize } from './brand-size';
import { type WritePlan, type FloatCollectionPlan, type VarCollectionPlan, type StylesPlan, type GridStylePlan, type TextStylePlan, renameMap, validateRenameMap, planCollectionRenames, isRefusal, type RenameMap, CORE_COLLECTION, BRAND_COLLECTION } from '@prism3/engine/figma';
import { claimModes, modesAsWritten, modesAsideOf, ownedModeIds, replacesOnRetype, type VarCollection } from './write-figma';
import { isEngineDescription, type StyleKind } from './prune-figma';
import { isMarkedOwned, type Markable } from './provenance';
import { heldIds } from './held-ids';

export type VarType = 'COLOR' | 'FLOAT' | 'STRING' | 'BOOLEAN' | 'TIMING' | 'EASING';

/** Everything an apply will touch, by name — the pre-flight's half of the plan. */
export type PreflightPlan = {
  variables: { collection: string; rows: { name: string; type: VarType }[] }[];
  styles: Record<StyleKind, string[]>;
  /** #4157: the modes each executor reconciles, by collection (`reconcileModes`), so the mode capacity is checked first. */
  modes?: { collection: string; names: string[] }[];
};

/** A style as the pre-flight reads it: its name, its description, and its ownership mark (#1884). */
export type PreflightStyle = { name: string; description: string } & Pick<Markable, 'getSharedPluginData'>;

/** The read-only slice of `figma` the pre-flight needs. The real `figma` satisfies each piece. */
export interface PreflightApi {
  getLocalVariableCollectionsAsync(): Promise<VarCollection[]>;
  getLocalVariablesAsync(): Promise<{ id?: string; name: string; variableCollectionId: string; resolvedType: VarType; description?: string; codeSyntax?: object }[]>;
  getLocalEffectStylesAsync(): Promise<PreflightStyle[]>;
  getLocalPaintStylesAsync(): Promise<PreflightStyle[]>;
  getLocalGridStylesAsync(): Promise<PreflightStyle[]>;
  getLocalTextStylesAsync(): Promise<PreflightStyle[]>;
  /** `figma.root` — read for the persisted brand only (the legacy presumption above). */
  root: { getSharedPluginData(namespace: string, key: string): string };
  /** #4157: the file's modes-per-collection cap, when it is below `need`; null when `need` fits or the cap can't be read.
   *  The one probe that writes (a scratch collection, made and removed), so only `guardApply` calls it. */
  modeCap?(need: number): Promise<number | null>;
}

/** One incompatibility. `detail` says what differs, in plain words. */
export type Conflict = {
  kind: 'collection' | 'variable' | `${StyleKind} style`;
  name: string;
  detail: string;
  /** A `variable` conflict only (#1909): the collection the plan writes it into, by its planned name, so a choice
   *  about it can find its row. A variable name is unique within its collection, not across the file. */
  collection?: string;
};

/** The collections the color executor writes, by name (#1909). `null` skips that collection: the executor neither finds
 *  nor creates it. Every other collection's name is its plan's `name`, so only these two need saying. */
export type ColorNames = { core: string | null; color: string | null };
export const COLOR_NAMES: ColorNames = { core: CORE_COLLECTION, color: 'color' };

/**
 * THE COLLECTIONS A BINDING MAY REACH (#1904): every variable collection the pre-flight checks, by the name the writer
 * resolves. The style, text-style and wash bindings index their targets from these only (`binding-targets.ts`), so a
 * binding lands where the pre-flight looked, never on a same-named variable in a foreign or stranded collection.
 */
export const bindingCollectionsOf = (plan: PreflightPlan): string[] => [...new Set(plan.variables.map((g) => g.collection))];

/**
 * Assemble the pre-flight plan from the SAME plan objects the executors are handed, so the names checked
 * are the names written. Collection names mirror the executors': the palette slice lands in `names.core`, the
 * color create rows in `names.color` (`applyWritePlan` takes the same pair, since `plan.color` carries no name). A
 * collection a collision choice skipped (#1909) is `null` there, and is not checked because it is not written.
 */
export const preflightPlanOf = (p: {
  color: WritePlan;
  float: FloatCollectionPlan[];
  font: VarCollectionPlan[];
  /** `motion` (#2412) — TIMING + EASING rows, so a file still holding 0.235.0's FLOAT motion reads as a type conflict. */
  motion: VarCollectionPlan[];
  /** The `brand` collection (#4472, docs/47 §2.16): absent or empty for a file with one brand. Checked like every other
   *  collection, and its modes counted, one per brand, so the capacity check covers the layer (§3 step 6). */
  brand?: VarCollectionPlan[];
  styles: StylesPlan;
  grid: GridStylePlan;
  text: TextStylePlan;
}, names: ColorNames = COLOR_NAMES): PreflightPlan => ({
  modes: [
    ...(names.color === null ? [] : [{ collection: names.color, names: p.color.color.modes }]),
    ...[...p.float, ...p.font, ...p.motion, ...(p.brand ?? [])].map((c) => ({ collection: c.name, names: c.modes })),
  ],
  variables: [
    ...(names.core === null ? [] : [{ collection: names.core, rows: p.color.palette.map((r) => ({ name: r.name, type: 'COLOR' as const })) }]),
    ...(names.color === null ? [] : [{ collection: names.color, rows: p.color.color.create.map((r) => ({ name: r.name, type: 'COLOR' as const })) }]),
    ...p.float.map((c) => ({ collection: c.name, rows: c.create.map((r) => ({ name: r.name, type: 'FLOAT' as const })) })),
    ...[...p.font, ...p.motion, ...(p.brand ?? [])].map((c) => ({ collection: c.name, rows: c.rows.map((r) => ({ name: r.name, type: r.resolvedType })) })),
  ],
  styles: {
    effect: p.styles.effects.map((r) => r.name),
    paint: p.styles.paints.map((r) => r.name),
    grid: p.grid.map((r) => r.name),
    text: p.text.map((r) => r.name),
  },
});

/**
 * Which existing collection will carry each name once the rename pre-pass has run — `to → from`. Mirrors
 * `beginMigration`'s all-or-nothing rule: a statically-invalid map, or any refused outcome, renames
 * nothing. Pure: `planCollectionRenames` simulates against a name set and writes nothing.
 */
const collectionMoves = (names: string[], map: RenameMap): Map<string, string> => {
  if (validateRenameMap(map).length) return new Map();
  const planned = planCollectionRenames(names, map.collections);
  if (planned.some((o) => isRefusal(o.status))) return new Map();
  return new Map(planned.filter((o) => o.status === 'migrated').map((o) => [o.to, o.from] as const));
};

const STYLE_GETTERS: Record<StyleKind, (api: PreflightApi) => Promise<PreflightStyle[]>> = {
  effect: (api) => api.getLocalEffectStylesAsync(),
  paint: (api) => api.getLocalPaintStylesAsync(),
  grid: (api) => api.getLocalGridStylesAsync(),
  text: (api) => api.getLocalTextStylesAsync(),
};

/**
 * Every conflict between the file and what an apply would write — `[]` means safe to write. READ-ONLY.
 * Reports ALL conflicts rather than the first, so a designer sees the whole list in one pass.
 */
export const preflightApply = async (
  plan: PreflightPlan,
  api: PreflightApi,
  map: RenameMap = renameMap(),
): Promise<Conflict[]> => {
  const conflicts: Conflict[] = [];
  const collections = await api.getLocalVariableCollectionsAsync();
  const stamped = (c: VarCollection): boolean => ownedModeIds(c).length > 0;
  // The legacy presumption — see the header. `prism3`/`brandInput` is `persist-figma.ts`'s NS/KEY, spelled
  // here rather than imported so this module does not pull the persist core into the read path.
  let rootBrand = '';
  try { rootBrand = api.root.getSharedPluginData('prism3', 'brandInput'); } catch { /* unreadable → absent */ }
  const legacy = rootBrand !== '' && !collections.some(stamped);

  // COLLECTIONS + VARIABLES. Each planned collection is resolved exactly as the writer will resolve it:
  // through the rename pre-pass, then first-by-name (`upsertCollection`'s `find`).
  const moves = collectionMoves(collections.map((c) => c.name), map);
  const vars = await api.getLocalVariablesAsync();
  // #7105: asked only of one with neither a description nor a code name, which every variable Theme writes has.
  let held: ReadonlySet<string> | null | undefined;
  const aPersons = (v: { id?: string; description?: string; codeSyntax?: object }): boolean => {
    if (v.id === undefined || v.description !== '' || Object.keys(v.codeSyntax ?? {}).length) return false;
    if (held === undefined) held = heldIds(api.root);
    return held !== null && !held.has(v.id);
  };
  const seen = new Set<string>();
  for (const group of plan.variables) {
    const current = moves.get(group.collection) ?? group.collection;
    const col = collections.find((c) => c.name === current);
    if (!col) continue;                                   // will be created fresh — nothing to collide with
    if (!seen.has(col.id)) {
      seen.add(col.id);
      if (!stamped(col) && !legacy) {
        conflicts.push({ kind: 'collection', name: group.collection, detail: 'already in this file, not created by Prism3' });
      }
    }
    const byName = new Map(vars.filter((v) => v.variableCollectionId === col.id).map((v) => [v.name, v] as const));
    for (const row of group.rows) {
      const v = byName.get(row.name);
      // The one mismatch Apply resolves (#2412, Q293 A): a stamped `motion` collection's FLOAT, replaced as TIMING.
      if (v && v.resolvedType !== row.type && !replacesOnRetype(group.collection, stamped(col), v.resolvedType, row.type)) {
        conflicts.push({ kind: 'variable', name: row.name, detail: `is ${v.resolvedType} in "${current}"; Prism3 writes ${row.type}`, collection: group.collection });
      } else if (v && aPersons(v)) conflicts.push({ kind: 'variable', name: row.name, detail: 'already in this file, not created by Prism3', collection: group.collection });
    }
  }

  // STYLES, per kind — a style name is unique only within its kind, and each writer looks up its own.
  for (const kind of Object.keys(STYLE_GETTERS) as StyleKind[]) {
    const planned = plan.styles[kind];
    if (!planned.length) continue;
    // GRID raises no conflict (owner decision Q234 A). Its names are bare sizes (`sm`), a name a client's
    // own grid style may well carry, so a collision is answered per size: the executor skips that size,
    // leaves the client's style untouched, and the result line names it (`write-grid-styles.ts`). The rest
    // of the apply goes ahead. Ownership there is `isPrism3GridStyle` — the mark, else the engine's
    // description — with no legacy presumption, so a client's `sm` is never adopted in any era.
    if (kind === 'grid') continue;
    const all = await STYLE_GETTERS[kind](api);
    const existing = new Map(all.map((s) => [s.name, s] as const));
    for (const name of planned) {
      const s = existing.get(name);
      // The mark first (#1884), then the two kinds of evidence a style written before the mark carries.
      if (!s || isMarkedOwned(s) || legacy || isEngineDescription(kind, s.description ?? '', planned)) continue;
      conflicts.push({ kind: `${kind} style`, name, detail: 'already in this file, not created by Prism3' });
    }
  }
  return conflicts;
};

/** #4157: the file's plan allows `allowed` modes per collection, and the apply needs `needed` in one of them. `collection`
 *  (#4472) names it when it is the `brand` layer, whose modes are the file's brands, so the refusal can say so. */
export type ModeLimit = { allowed: number; needed: number; collection?: string };

/**
 * THE MODES EACH COLLECTION WILL HOLD once the apply has run (#4157), for every collection the apply would add a mode
 * to: the modes it has, plus each planned mode `claimModes` can't claim, less the one a fresh collection renames
 * (`reconcileModes`' step 2). A collection several executors write (`core`) is planned as the union of their modes. A
 * collection that gains no mode needs no capacity. Pure and read-only.
 */
export const modesNeeded = (plan: PreflightPlan, collections: readonly VarCollection[], map: RenameMap = renameMap()): number[] =>
  modesNeededBy(plan, collections, map).map((n) => n.needed);
/** `modesNeeded`, with the collection each count is for (#4472: the refusal names the brand layer). */
export const modesNeededBy = (plan: PreflightPlan, collections: readonly VarCollection[], map: RenameMap = renameMap()): { collection: string; needed: number }[] => {
  const moves = collectionMoves(collections.map((c) => c.name), map);
  const planned = new Map<string, Set<string>>();
  for (const m of plan.modes ?? []) {
    const set = planned.get(m.collection) ?? new Set<string>();
    for (const n of m.names) set.add(n);
    planned.set(m.collection, set);
  }
  const out: { collection: string; needed: number }[] = [];
  for (const [name, set] of planned) {
    const names = [...set];
    const col = collections.find((c) => c.name === (moves.get(name) ?? name));
    if (!col) { if (names.length > 1) out.push({ collection: name, needed: names.length }); continue; }
    const claimed = claimModes(modesAsWritten(col), names);
    for (const m of modesAsideOf(col, names)) claimed.delete(m.from);   // #5279: a person's mode keeps its place, and Prism3's is new
    let missing = names.filter((n) => !claimed.has(n)).length;
    if (missing && col.modes.length === 1 && !names.includes(col.modes[0].name)) missing--;
    if (missing) out.push({ collection: name, needed: col.modes.length + missing });
  }
  return out;
};

/** #4157: the plan's mode capacity against the file's, or null when it fits or the host can't say. */
export const modeLimitOf = async (plan: PreflightPlan, api: PreflightApi): Promise<ModeLimit | null> => {
  if (!api.modeCap) return null;
  const needs = modesNeededBy(plan, await api.getLocalVariableCollectionsAsync());
  if (!needs.length) return null;
  const needed = Math.max(...needs.map((n) => n.needed));
  const allowed = await api.modeCap(needed);
  if (allowed === null || allowed >= needed) return null;
  // The brand layer named when it is over the cap (#4472): its modes are the file's brands, the one count a designer adds to.
  const brand = needs.find((n) => n.collection === BRAND_COLLECTION && n.needed > allowed);
  return brand ? { allowed, needed: brand.needed, collection: BRAND_COLLECTION } : { allowed, needed };
};

/** #4157 (owner decision A): the refusal, one plain line. DRAFT for the owner, to `docs/voice-standard.md`. The brand
 *  layer's line (#4472) is DRAFT too. */
export const modeLimitLine = (l: ModeLimit): string =>
  l.collection === BRAND_COLLECTION
    ? `This file's Figma plan allows ${l.allowed} mode${l.allowed === 1 ? '' : 's'} per collection, and its brands need ${l.needed} in the brand collection. Nothing was written. Move the file to a team on a plan with more modes.`
    : `This file's Figma plan allows ${l.allowed} mode${l.allowed === 1 ? '' : 's'} per collection; Prism3 needs ${l.needed}. Move the file to a team on a plan with more modes.`;

/**
 * FIGMA'S VARIABLE CAP (#4472, docs/47 §3 step 6): "Each collection can have up to 5,000 variables" (Figma Help Center,
 * "Create and manage variables and collections", read 2026-12-11). The same on every plan, so it is a constant, not a
 * probe. The brand layer is the collection that grows with the file: every color role twice (light and dark) and every
 * row a brand changes.
 */
export const VARIABLE_CAP = 5000;
/** One collection the apply would take past `VARIABLE_CAP`: the variables it would hold afterwards. */
export type VariableLimit = { collection: string; allowed: number; needed: number };

/**
 * THE VARIABLES EACH COLLECTION WILL HOLD once the apply has run (#4472): the variables it has, plus each planned name it
 * lacks. A collection several plans write (`core`) is counted once, over their union. The first over the cap, the
 * largest first, or null. Pure and read-only: it adds no variable to find out.
 */
export const variableLimitOf = async (plan: PreflightPlan, api: Pick<PreflightApi, 'getLocalVariableCollectionsAsync' | 'getLocalVariablesAsync'>, map: RenameMap = renameMap(), cap = VARIABLE_CAP): Promise<VariableLimit | null> => {
  const planned = new Map<string, Set<string>>();
  for (const g of plan.variables) {
    const set = planned.get(g.collection) ?? new Set<string>();
    for (const r of g.rows) set.add(r.name);
    planned.set(g.collection, set);
  }
  return variableLimitFrom([...planned].map(([collection, set]) => ({ collection, count: set.size, has: (n: string) => set.has(n) })), api, map, cap);
};

/**
 * `variableLimitOf` over each collection's planned COUNT and a membership test, rather than the names themselves. The paste
 * path's capacity step (#4472 review) cannot carry every planned name under its script ceiling, so it carries a hash per
 * name (`nameHash`) and tests membership by hash: the count after the apply is the variables the collection has that the
 * plan does not write, plus the plan's count.
 */
export const variableLimitFrom = async (
  planned: readonly { collection: string; count: number; has: (name: string) => boolean }[],
  api: Pick<PreflightApi, 'getLocalVariableCollectionsAsync' | 'getLocalVariablesAsync'>,
  map: RenameMap = renameMap(),
  cap = VARIABLE_CAP,
): Promise<VariableLimit | null> => {
  const collections = await api.getLocalVariableCollectionsAsync();
  const moves = collectionMoves(collections.map((c) => c.name), map);
  const vars = await api.getLocalVariablesAsync();
  const over: VariableLimit[] = [];
  for (const p of planned) {
    const col = collections.find((c) => c.name === (moves.get(p.collection) ?? p.collection));
    const others = col ? new Set(vars.filter((v) => v.variableCollectionId === col.id && !p.has(v.name)).map((v) => v.name)).size : 0;
    const needed = others + p.count;
    if (needed > cap) over.push({ collection: p.collection, allowed: cap, needed });
  }
  return over.sort((a, b) => b.needed - a.needed)[0] ?? null;
};

/** A variable name's short hash for the paste path's capacity step: FNV-1a, 32 bits, as 8 hex digits. */
export const nameHash = (name: string): string => {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
};

/** The capacity half of `guardApply`, in its order: the read-only variable cap first, then the mode probe. */
export const capacityOf = async (
  plan: Pick<PreflightPlan, 'modes'>,
  planned: Parameters<typeof variableLimitFrom>[0],
  api: PreflightApi,
): Promise<{ variableLimit?: VariableLimit; limit?: ModeLimit } | null> => {
  const variableLimit = await variableLimitFrom(planned, api);
  if (variableLimit) return { variableLimit };
  const limit = await modeLimitOf({ variables: [], styles: { effect: [], paint: [], grid: [], text: [] }, ...plan }, api);
  return limit ? { limit } : null;
};

/** #4472: the variable-cap refusal, one plain line. DRAFT for the owner, to `docs/voice-standard.md`. */
export const variableLimitLine = (l: VariableLimit): string =>
  `Figma allows ${l.allowed.toLocaleString('en-US')} variables in a collection, and "${l.collection}" would need ${l.needed.toLocaleString('en-US')}. Nothing was written. Remove variables from that collection, then apply again.`;

/**
 * THE ORDERING, in one place: pre-flight first, and the write only on a clean result. `write` is the whole
 * apply sequence — never called when there is a conflict, so a refused apply writes nothing at all. #4157: a clean
 * pre-flight then checks the file's mode capacity, so a plan that allows fewer modes than the apply adds is refused
 * before the named version and the first write, rather than throwing at `addMode` part-way through.
 */
export const guardApply = async <T>(
  plan: PreflightPlan & { readonly brandSize?: BrandSize | null },
  api: PreflightApi,
  write: () => Promise<T>,
): Promise<{ ok: true; result: T } | { ok: false; conflicts: Conflict[]; limit?: ModeLimit; variableLimit?: VariableLimit; brandSize?: BrandSize }> => {
  if (plan.brandSize) return { ok: false, conflicts: [], brandSize: plan.brandSize };   // #6020
  const conflicts = await preflightApply(plan, api);
  if (conflicts.length) return { ok: false, conflicts };
  // #4472: the variable cap, read-only, before the mode probe, which is the one check that writes (a scratch collection).
  const variableLimit = await variableLimitOf(plan, api);
  if (variableLimit) return { ok: false, conflicts: [], variableLimit };
  const limit = await modeLimitOf(plan, api);
  if (limit) return { ok: false, conflicts: [], limit };
  return { ok: true, result: await write() };
};

/** The designer-facing list — plain and factual: kind, name, what differs. Capped so the verdict row
 *  stays readable; the count is always the full one. */
export const conflictSummary = (conflicts: readonly Conflict[], cap = 8): string => {
  const head = conflicts.slice(0, cap).map((c) => `${c.kind} "${c.name}" ${c.detail}`).join('; ');
  const more = conflicts.length > cap ? `; and ${conflicts.length - cap} more` : '';
  return `Nothing was written. ${conflicts.length} conflict${conflicts.length === 1 ? '' : 's'} with existing content: ${head}${more}`;
};
