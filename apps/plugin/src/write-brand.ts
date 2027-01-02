/**
 * Prism3 Figma plugin — THE BRAND LAYER WRITER (#4472, docs/47 §2.16–§2.18, §3 step 6).
 *
 * A file with a second brand gets one `brand` collection, one mode per brand (the file's own first), and today's
 * collections alias into it: `color`'s light and dark roles, every `core/font/family/*`, and each `radius`, font or
 * motion row a brand changes. Each shadow layer's color and blur bind twins straight from the effect style (#5278). The engine decides all of that (`applyBrandLayer`, `figmaLayered`); Apply Theme's plans
 * carry it, so this module only orders the writes and tidies up after them.
 *
 * ── THE ORDER, AND WHY THE LAYER IS WRITTEN TWICE ──────────────────────────────────────────────────────────────────
 *
 * The aliases run both ways across the apply's stages. A twin aliases a primitive (`core/palette/*`, `core/dimension/*`,
 * a `motion/duration-ms/*` step); the row it feeds aliases the twin. So no single position in the stage order works:
 *   1. `writeBrandTwins` — FIRST, inside the float stage before any other variable: the collection, its modes, and every
 *      twin with its literal value per brand, no alias. Every twin exists before any row aliases one.
 *   2. The usual executors, which bind each fed row to its twin (`applyWritePlan`, `applyFloatPlan` and
 *      `applyVarCollectionPlan` find a target outside their own plans in the collections this apply writes).
 *   3. `bindBrandTwins` — LAST, after motion: the same plan again with its aliases, now that every primitive exists, then
 *      the orphaned twins removed (below).
 *
 * ── CONVERSION, AND ROWS MOVING IN AND OUT (#5281 item 2) ──────────────────────────────────────────────────────────
 *
 * Every executor finds by name and updates in place, so applying a two-brand plan to a file that holds one brand
 * converts it: the `brand` collection is created, and each fed row keeps its id (every binding to it holds) and is
 * re-pointed at its twin. The same holds for every later apply, which is what makes the set of rows the layer carries
 * free to change:
 *   · a THIRD BRAND that differs on a row the first two shared (aurora's radius) gives that row a twin: step 1 creates
 *     it and step 2 re-points the row;
 *   · a RE-IMPORT that makes a brand match the file again takes a row's twin away: step 2 writes the row's own value or
 *     alias over its twin alias, and step 3 removes the twin, which nothing then reads.
 * A twin is removed only when no variable in the file aliases it in any mode, so a row this apply does not write (a mode
 * the plan no longer names) never loses its value. One still aliased is kept and named.
 *
 * Every twin is hidden from publishing with no scopes (§2.18): the plan says so and `applyVarCollectionPlan` writes it.
 *
 * Compiled under `tsconfig.main.json`. The executor and its port are `write-figma.ts`'s, so the shim drives this too.
 */
import type { VarCollectionPlan } from '@prism3/engine/figma';
import { withFaces } from './stand-in-faces';
import { applyVarCollectionPlan, modesAsWritten, type LoadFace, type VarCollection, type Variable, type VariablesApi, type Migration, type Tick, type VarCollectionApplyResult } from './write-figma';

/** What the layer writer did, for the run's report. `null` from a file with one brand: nothing was written. */
export type BrandLayerResult = {
  /** The brands, in mode order: the file's own first. */
  brands: string[];
  /** The twins the plan writes, and how many this apply created. */
  total: number;
  created: number;
  /** Twins the last apply wrote that this one does not, removed because nothing aliases them any more. */
  removed: string[];
  /** Twins this one does not write that a variable still aliases, so they are kept. */
  kept: string[];
  bound: number;
  misses: string[];
  refused: VarCollectionApplyResult['refused'];
};

/** The plan with every alias taken out: step 1's literal-only write. */
export const literalOnly = (plans: readonly VarCollectionPlan[]): VarCollectionPlan[] =>
  plans.map((p) => ({ ...p, rows: p.rows.map((r) => ({ ...r, aliasByMode: r.aliasByMode.map(() => null) })) }));

/** Step 1: the collection, its modes and every twin's literal value. */
export const writeBrandTwins = async (plans: readonly VarCollectionPlan[], vars: VariablesApi, mig?: Migration, tick?: Tick, bindIn?: readonly string[], load?: LoadFace) => {
  if (!plans.length) return null;
  return applyVarCollectionPlan(literalOnly(plans), vars, mig, tick, bindIn, load);
};

/** The values Figma refused on a kept mode (#6949), on the `brand` collection: variable id, mode id and the value left there, in turn. */
const LEFT_KEY = 'modes:unfilled';
const leftIn = (col: VarCollection): string[] => { try { const x: unknown = JSON.parse(col.getSharedPluginData?.('prism3', LEFT_KEY) || '[]'); return Array.isArray(x) ? x.map(String) : []; } catch { return []; } };
/** The `brand` collection's variables before the write, and the modes it holds that this plan doesn't write: a brand removed, or
 *  one that stepped aside (`resolveModes`), kept until Clean up. Null when it holds none. */
export const keptModesOf = async (plans: readonly VarCollectionPlan[], vars: VariablesApi): Promise<{ had: ReadonlySet<string>; modeIds: readonly string[]; house: string } | null> => {
  const plan = plans[0], col = plan && (await vars.getLocalVariableCollectionsAsync()).find((c) => c.name === plan.name);
  const modes = col ? modesAsWritten(col) : [], modeIds = modes.filter((m) => !plan!.modes.includes(m.name)).map((m) => m.modeId);
  const house = modes.find((m) => m.name === plan!.modes[0])?.modeId;
  return modeIds.length && house ? { had: new Set((await vars.getLocalVariablesAsync()).map((v) => v.id)), modeIds, house } : null;
};
/** #5828: a twin made by this run holds Figma's blank value (0, white) on each kept mode, and the row it stands behind reads it
 *  from now on. A layer on that mode read the file's own brand there until now, so it is given that brand's value.
 *  #6949: a write Figma refuses is returned with the others the run was refused, and the rest are filled. It is noted on the collection, so
 *  the next run tries it again, unless somebody gave it a value since. */
export const fillKeptModes = async (kept: Awaited<ReturnType<typeof keptModesOf>>, plans: readonly VarCollectionPlan[], vars: VariablesApi, tick: Tick | undefined, load: LoadFace): Promise<BrandLayerResult['refused']> => {
  const refused: BrandLayerResult['refused'] = [];
  if (!kept) return refused;
  const names = new Set(plans.flatMap((p) => p.rows.map((r) => r.name))), left: string[] = [];
  const col = (await vars.getLocalVariableCollectionsAsync()).find((c) => c.name === plans[0]?.name), was = col ? leftIn(col) : [];
  const held = (v: Variable, id: string): string => String(JSON.stringify(v.valuesByMode?.[id]));
  const due = (v: Variable, id: string): boolean => !kept.had.has(v.id) || was.some((x, i) => i % 3 === 0 && x === v.id && was[i + 1] === id && was[i + 2] === held(v, id));
  for (const v of await vars.getLocalVariablesAsync()) {
    const value = names.has(v.name) ? v.valuesByMode?.[kept.house] : undefined;
    if (value !== undefined && value !== null) for (const id of kept.modeIds) if (due(v, id)) {
      try { await withFaces(load, () => v.setValueForMode(id, value as Parameters<typeof v.setValueForMode>[1])); tick?.wrote?.(v, id); }
      catch (e) {
        refused.push({ name: v.name, mode: col?.modes.find((m) => m.modeId === id)?.name ?? id, reason: String((e as { message?: unknown } | null)?.message ?? e) });
        left.push(v.id, id, held(v, id));
      }
    }
  }
  if (left.join() !== was.join()) try { col?.setSharedPluginData?.('prism3', LEFT_KEY, left.length ? JSON.stringify(left) : ''); } catch { /* as the mode stamp: a note never stops the run */ }
  return refused;
};

/** The variable ids some variable in the file aliases, in any mode: a plain alias, or a wash's color or opacity. */
const aliasedIds = async (vars: VariablesApi): Promise<Set<string>> => {
  const out = new Set<string>();
  const add = (x: unknown): void => {
    const a = x as { type?: string; id?: string } | null;
    if (a && typeof a === 'object' && a.type === 'VARIABLE_ALIAS' && typeof a.id === 'string') out.add(a.id);
  };
  for (const v of await vars.getLocalVariablesAsync()) {
    for (const value of Object.values(v.valuesByMode ?? {})) {
      add(value);
      if (value && typeof value === 'object' && 'color' in value) { add((value as { color: unknown }).color); add((value as { opacity?: unknown }).opacity); }
    }
  }
  return out;
};

/** The effect-style surface the orphan rule reads: each local effect style's effects, with what each one binds. */
export type EffectStylesReader = { getLocalEffectStylesAsync(): Promise<ReadonlyArray<{ effects: readonly unknown[] }>> };

/**
 * The variable ids the file's effect styles bind (#5278): a shadow layer's color and blur in a two-brand file bind their
 * `brand` twins straight from the style, and no variable aliases those twins, so the orphan rule counts these as in use.
 */
export const effectBoundIds = async (styles: EffectStylesReader | undefined): Promise<Set<string>> => {
  const out = new Set<string>();
  if (!styles) return out;
  for (const st of await styles.getLocalEffectStylesAsync()) {
    for (const e of st.effects) {
      const bound = (e as { boundVariables?: Record<string, { id?: unknown } | undefined> } | null)?.boundVariables ?? {};
      for (const a of Object.values(bound)) if (a && typeof a.id === 'string') out.add(a.id);
    }
  }
  return out;
};

/**
 * The orphaned twins, removed (#5281 item 2): every variable in the `brand` collection under the twin root
 * (`<root>/brand/`) that the plan does not write, unless some variable in the file still aliases it, in any mode, or an
 * effect style binds it (#5278). Only that root is a candidate, so a variable a designer put in the collection by hand
 * is never removed. Run after every row and style has been written, so a row that left the layer no longer reads its
 * twin.
 *
 * In use means ALIASED by a variable, or BOUND by an effect style: a shadow twin feeds an effect style's layer, which no
 * variable aliases (#5278). A node or another kind of style bound straight to a twin is not counted. Twins are hidden
 * and unscoped (§2.18), so no picker offers one, and only a plugin or a hand-made binding could reach one.
 *
 * `planned` null is the paste path's form (its last brand step cannot carry every twin's name under the script ceiling):
 * then a twin is an orphan when nothing aliases or binds it. Every twin a plan writes feeds a row that aliases it or an
 * effect style that binds it, so on a clean run the two forms name the same twins; a run whose row failed to bind
 * reports that miss in the same step.
 */
export const removeOrphanTwins = async (vars: VariablesApi, collection: string, root: string, planned: readonly string[] | null, tick?: Tick, styles?: EffectStylesReader): Promise<{ removed: string[]; kept: string[] }> => {
  const removed: string[] = [], kept: string[] = [];
  const twinRoot = `${root}/brand/`;
  const keep = new Set(planned ?? []);
  const col = (await vars.getLocalVariableCollectionsAsync()).find((c) => c.name === collection);
  if (!col || !root) return { removed, kept };
  const all = await vars.getLocalVariablesAsync();
  const candidates = all.filter((v) => v.variableCollectionId === col.id && v.name.startsWith(twinRoot) && !keep.has(v.name));
  if (!candidates.length) return { removed, kept };
  const read = await aliasedIds(vars);
  for (const id of await effectBoundIds(styles)) read.add(id);
  for (const v of candidates) {
    // The name read first: a removed variable is dead, and Figma throws on any read of it but its id.
    const name = v.name;
    if (read.has(v.id) || !v.remove) { if (planned) kept.push(name); continue; }
    v.remove();
    removed.push(name);
    await tick?.();
  }
  return { removed: removed.sort(), kept: kept.sort() };
};

/** Step 3: every twin's aliases, then the orphans removed. `first` is step 1's result, for the count it created. */
export const bindBrandTwins = async (
  plans: readonly VarCollectionPlan[],
  first: VarCollectionApplyResult | null,
  vars: VariablesApi,
  mig?: Migration,
  tick?: Tick,
  bindIn?: readonly string[],
  styles?: EffectStylesReader,
  load?: LoadFace,
  /** #678: a twin whose value a person changed stays, whether or not a brand still needs it. */ theirs?: (id: string, name: () => string) => boolean,
): Promise<BrandLayerResult | null> => {
  if (!plans.length || !first) return null;
  const r = await applyVarCollectionPlan([...plans], vars, mig, tick, bindIn, load);
  const plan = plans[0]!;
  const root = plan.rows[0]?.name.split('/')[0] ?? '';
  const planned = new Set(plan.rows.map((row) => row.name)), stay = new Set<string>();
  // It reads as one that can't be removed, so what it links to is still in use, and the paste's own step carries nothing for it.
  const mayGo: VariablesApi = theirs ? { ...vars, getLocalVariablesAsync: async (type) => (await vars.getLocalVariablesAsync(type)).map((v) => {
    if (!v.name.startsWith(`${root}/brand/`) || planned.has(v.name) || !theirs(v.id, () => v.name)) return v;
    stay.add(v.name);
    // A copy of what the removal reads: Figma's own object can't be read through another.
    return { id: v.id, name: v.name, variableCollectionId: v.variableCollectionId, valuesByMode: v.valuesByMode } as unknown as typeof v;
  }) } : vars;
  const { removed, kept } = await removeOrphanTwins(mayGo, plan.name, root, plan.rows.map((row) => row.name), tick, styles);
  return {
    brands: [...plan.modes],
    total: plan.rows.length,
    created: first.collections.reduce((n, c) => n + c.created, 0),
    removed,
    // The result names those with the other values kept, and this line gives another reason.
    kept: kept.filter((n) => !stay.has(n)),
    bound: r.bound,
    misses: [...first.misses, ...r.misses],
    refused: [...first.refused, ...r.refused],
  };
};

/**
 * The run-log item for the layer, or '' for a file with one brand. DRAFT for the owner, to `docs/voice-standard.md`:
 * every string here is new designer-facing copy.
 */
export const brandLayerItem = (b: BrandLayerResult | null): string =>
  b ? `Brands: ${b.brands.length} (${b.brands.join(', ')}), ${b.total} brand variables (+${b.created})` : '';
/** The removals and the keeps, said whenever there are any, since a removal is a deletion. DRAFT, as above. */
export const brandLayerChangeNotes = (b: BrandLayerResult | null): string[] => !b ? [] : [
  b.removed.length ? `Removed ${b.removed.length} brand variable${b.removed.length === 1 ? '' : 's'} no brand needs now (${b.removed.slice(0, 3).join(', ')}${b.removed.length > 3 ? '…' : ''})` : '',
  b.kept.length ? `⚠ Kept ${b.kept.length} brand variable${b.kept.length === 1 ? '' : 's'} no brand needs now, because a variable still uses ${b.kept.length === 1 ? 'it' : 'them'} (${b.kept.slice(0, 3).join(', ')}${b.kept.length > 3 ? '…' : ''})` : '',
].filter(Boolean);
