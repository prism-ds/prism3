/**
 * THEME WRITES ONLY WHAT DIFFERS (#6595). Every write to a variable or a text style makes Figma work through what uses it, so
 * in a file holding every set, writing a theme that had not changed took minutes. Theme hands its writers these in place of
 * Figma's own: the variables answer each write by looking at what the file holds first (`onlyWhatDiffers`), and the text
 * styles are asked whether they hold their row already (`holdsRow`).
 *
 * THE LOOK IS NEVER KEPT. It is made on the live variable or style in the step the write would be made in, with nothing awaited
 * between, so a value another window lands is met exactly as a write would have met it. Anything that isn't plainly the same
 * is written, as before.
 *
 * WHERE ANOTHER WINDOW'S CHANGES ARE TOLD APART (#6074), a value left alone here was read as the one this window would set, in
 * the step it would have set it: it is this window's as much as one it wrote. The writers don't know which it was, so what
 * they note after each write they note for both.
 *
 * A VALUE SOMEBODY CHANGED is left here (#678, `hand-values.ts`), asked of the live value in the same step. One that already holds what Theme would write is no edit.
 *
 * A DETAIL SOMEBODY SET ON A VARIABLE is left here too (#7102, `variable-details.ts`): every write of one goes through these.
 *
 * The writers themselves are unchanged. The agent paste runs them from scripts under a size ceiling (`mcp-paste.ts`), with
 * Figma's own variables, and writes everything, as it did.
 */
import type { TextStylePlan } from '@prism3/engine/figma';
import type { HandValues } from './hand-values';
import type { Detail, VariableDetails } from './variable-details';
import type { VarCollection, Variable, VariablesApi } from './write-figma';
import type { TextStylesApi } from './write-text-styles';

/** Whether the file holds a value already. Figma holds a number at float32, gives an opaque color its alpha, and a list (a
 *  variable's scopes) has no order. */
const same = (held: unknown, want: unknown): boolean => {
  if (typeof held === 'number' && typeof want === 'number') return Math.fround(held) === Math.fround(want);
  if (Array.isArray(held) && Array.isArray(want)) return [...held].sort().join() === [...want].sort().join();
  if (!held || !want || typeof held !== 'object' || typeof want !== 'object') return held === want;
  const at = (x: object, k: string): unknown => (x as Record<string, unknown>)[k] ?? (k === 'a' ? 1 : undefined);
  return [...new Set([...Object.keys(held), ...Object.keys(want)])].every((k) => same(at(held, k), at(want, k)));
};

type Alias = { readonly type?: string; readonly id?: string } | undefined;
type Held = Alias & { readonly color?: Alias; readonly opacity?: Alias };
/** What the plans link: by variable and mode, the target's name, and for a wash its opacity's. */
export type PlannedLinks = ReadonlyMap<string, { readonly to: string; readonly opacity?: string }>;
type Rows = readonly { readonly name: string; readonly targetsByMode: readonly (string | null)[]; readonly opacityByMode?: readonly ({ readonly name: string } | null)[] }[];
const at = (name: string, mode: string): string => `${name}\n${mode}`;
export const plannedLinks = (plans: readonly { readonly modes: readonly string[]; readonly rows: Rows }[]): PlannedLinks =>
  new Map(plans.flatMap(({ modes, rows }) => rows.flatMap((r) => modes.flatMap((m, i) => {
    const to = r.targetsByMode[i], opacity = r.opacityByMode?.[i]?.name;
    return to ? [[at(r.name, m), { to, ...(opacity ? { opacity } : {}) }] as const] : [];
  }))));

/**
 * `vars`, each of its variables looked at before it is written.
 *
 * A PLAIN VALUE UNDER A LINK. The writers give a variable that links its plain value first, since the target may not exist yet,
 * and link it in a later pass. Under a link that is right already, the plain value would unlink every layer from the variable
 * for the length of a pass, so it is left out. Right means the variable the later pass would find: the only one of the planned
 * name in the collections Theme writes (`bindIn`). Under any other link the plain value goes in first, as before, so no two
 * links can meet in a loop, and one whose target is missing ends plain and named.
 */
export const onlyWhatDiffers = (vars: VariablesApi, links: PlannedLinks, bindIn: readonly string[], /** #7102 */ details?: VariableDetails, /** #678 */ hands?: HandValues | null): VariablesApi => {
  let list: Variable[] = [], collections: VarCollection[] = [], targets: Map<string, string | null> | null = null;
  const modes = new Map<string, string>(), real = new WeakMap<Variable, Variable>();
  const modeName = (id: string): string => {
    if (!modes.has(id)) for (const c of collections) for (const m of c.modes) modes.set(m.modeId, m.name);
    return modes.get(id) ?? '';
  };
  const add = (v: Variable): void => { const n = v.name; targets!.set(n, targets!.has(n) ? null : v.id); };
  /** The variables a link may land on, by name: null for a name held twice, which the writers refuse. Made once a run, since
   *  it reads every variable, and again only after a rename or a removal. */
  const targetOf = (name: string): string | null | undefined => {
    if (!targets) {
      targets = new Map();
      const ids = new Set(bindIn.map((n) => collections.find((c) => c.name === n)?.id));
      // One this run removed throws when it is read.
      for (const v of list) try { if (ids.has(v.variableCollectionId)) add(v); } catch { /* gone */ }
    }
    return targets.get(name);
  };
  const linked = (v: Variable, modeId: string, held: Held | undefined): boolean => {
    const link = held?.color ?? held;
    if (link?.type !== 'VARIABLE_ALIAS') return false;
    const want = links.get(at(v.name, modeName(modeId)));
    if (!want || link.id !== targetOf(want.to)) return false;
    return want.opacity ? !!held?.color && held.opacity?.id === targetOf(want.opacity) : !held?.color;
  };
  const isLink = (value: unknown): boolean => !!value && typeof value === 'object' && ((value as Held).type === 'VARIABLE_ALIAS' || !!(value as Held).color);
  /** #678: whether a link leads back to the variable it is set on, through one a person set. Figma refuses that one, which would end the run there. Its plain value, written a pass before, is the same and stays. */
  const loops = (id: string, to: Held): boolean => {
    const byId = new Map(list.flatMap((x) => { try { return [[x.id, x] as const]; } catch { return []; } })), seen = new Set<string>(), next = [to];
    for (let x = next.pop(); x; x = next.pop()) for (const a of [x.id, x.color?.id, x.opacity?.id]) {
      if (a === id) return true;
      if (a && !seen.has(a)) { seen.add(a); next.push(...Object.values(byId.get(a)?.valuesByMode ?? {}).filter(isLink) as Held[]); }
    }
    return false;
  };
  const looked = (v: Variable): Variable => {
    let id: string | undefined;
    /** #7102: is what `v` holds for a detail a person's, where `want` is Theme's? */
    const theirs = (f: Detail, held: unknown, want: unknown): boolean => !!details?.asked((id ??= v.id), () => v.name, f, held, want);
    const out: Variable = {
      get id() { return v.id; },
      get name() { return v.name; }, set name(x) { v.name = x; targets = null; },
      get variableCollectionId() { return v.variableCollectionId; },
      get resolvedType() { return v.resolvedType; },
      remove: () => { v.remove?.(); targets = null; },
      get scopes() { return v.scopes; }, set scopes(x) { const held = v.scopes; if (!theirs('scopes', held, x) && !same(held, x)) v.scopes = x; },
      get description() { return v.description; }, set description(x) { const held = v.description; if (!theirs('description', held, x) && held !== x) v.description = x; },
      get hiddenFromPublishing() { return v.hiddenFromPublishing; }, set hiddenFromPublishing(x) { const held = v.hiddenFromPublishing; if (!theirs('hidden', held, x) && held !== x) v.hiddenFromPublishing = x; },
      get valuesByMode() { return v.valuesByMode; },
      setValueForMode: (modeId, value) => {
        const held = v.valuesByMode[modeId];
        if (same(held, value) || (!isLink(value) && linked(v, modeId, held as Held | undefined)) || hands?.theirs((id ??= v.id), modeId, held, () => v.name)) return;
        if (hands?.places.size && isLink(value) && loops((id ??= v.id), value as Held)) { hands.looped(v.name); return; }
        v.setValueForMode(modeId, value);
        hands?.wrote((id ??= v.id), modeId, v.valuesByMode[modeId]);
      },
      // Read only to compare it with the name Theme is about to give: where that is the one held, no write follows to say so.
      get codeSyntax() { const held = v.codeSyntax; theirs('code', held?.WEB, held?.WEB); return held; },
      setVariableCodeSyntax: (platform, value) => { if (platform !== 'WEB' || !theirs('code', v.codeSyntax?.WEB, value)) v.setVariableCodeSyntax(platform, value); },
    };
    real.set(out, v);
    return out;
  };
  return {
    getLocalVariableCollectionsAsync: async () => (collections = await vars.getLocalVariableCollectionsAsync()),
    getLocalVariablesAsync: async (type) => { const got = await vars.getLocalVariablesAsync(type); if (!type) list = [...got]; return got.map(looked); },
    createVariableCollection: (name) => vars.createVariableCollection(name),
    createVariable: (name, collection, type) => { const v = vars.createVariable(name, collection, type); list.push(v); details?.made(v.id); if (targets && bindIn.includes(collection.name)) add(v); return looked(v); },
    createVariableAlias: (v) => vars.createVariableAlias(real.get(v) ?? v),
  };
};

type Unit = { readonly unit: string; readonly value?: number };
/** A percentage as Figma gives one back: kept as a float32 fraction, so 120 reads 120.00000476837158. `null` is AUTO. */
const samePct = (held: Unit | undefined, want: number | null): boolean =>
  want === null ? held?.unit === 'AUTO' : held?.unit === 'PERCENT' && (same(held.value! / 100, want / 100) || same(held.value, want));
/**
 * Whether a text style holds every field its row would set. A field a variable gives is held by which variable, not by what it
 * resolves to. A variable this file lacks is never held, so the write runs and names it.
 */
export const holdsRow: NonNullable<TextStylesApi['holds']> = (s, row, fontName, vars) => s.description === row.description && holdsLook(s, row, fontName, vars);
/** The same of its look alone (#678). */
export const holdsLook: NonNullable<TextStylesApi['holds']> = (s, row: TextStylePlan[number], fontName, vars) => {
  const bound = (s.boundVariables ?? {}) as Record<string, Alias>;
  const by = (field: string, name: string | undefined, plain = true): boolean => (name ? !!bound[field]?.id && bound[field]!.id === vars.get(name)?.id : !bound[field] && plain);
  const pct = (x: number | 'AUTO' | undefined): number | null => (typeof x === 'number' ? x : null);
  return same(s.fontName, fontName) && s.textCase === row.textCase && s.textDecoration === row.textDecoration
    && by('fontFamily', row.fontFamilyVar) && by('fontStyle', row.fontStyleVar) && by('fontWeight', undefined)
    && by('fontSize', row.fontSizeVar, typeof row.fontSizePx !== 'number' || same(s.fontSize, row.fontSizePx))
    && by('lineHeight', row.lineHeightVar, samePct(s.lineHeight, row.lineHeightPct))
    && by('letterSpacing', row.letterSpacingVar, samePct(s.letterSpacing, row.letterSpacingPct))
    && (row.textDecoration !== 'UNDERLINE' || (samePct(s.textDecorationThickness, pct(row.underlineThicknessPct)) && samePct(s.textDecorationOffset, pct(row.underlineOffsetPct))));
};
