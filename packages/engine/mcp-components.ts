/**
 * Prism3 engine — the MCP's component surface (#4467, owner decision A, 2026-11-25): `list_components` and
 * `get_component`, two read-only views over the component contract, so an agent asks for one component instead of
 * reading the whole export (about 1.5 MB brand-neutral, 3.7 MB for a brand, `export_theme include:["componentSpecs"]`).
 *
 * PURE — no `node:*`, no I/O. Both views are GENERATED: `list_components` reads `componentDefs`, and `get_component`
 * reads the one def's entry from `exportComponentDefs`, the function `regen` writes the committed export with and
 * `export_theme` writes a brand's with. Nothing here restates a def; a field a def gains reaches the export first.
 *
 * WITH A BRAND, `get_component` builds the entry the way a brand's export does: the def resolved against the brand's
 * component settings (`brandMaterializer`), so its token NAMES are the ones this brand binds (a pill brand's Button
 * binds `radius.capsule`, not `radius.md`). Then it adds `values`: each named token's value for that brand, a color's
 * hex in every mode (`resolveAllModes`, the resolver `score_consumption` checks contrast with; a translucent role's
 * alpha appended, as the token tree writes it) and any other token's
 * value at the end of its alias chain (`deref`). A color's hex is its palette leaf's, so an alpha survives. A composite (a text style) has no single value, so it is named only.
 * WITHOUT A BRAND, the answer is brand-neutral: token names only, at the default settings.
 *
 * MOTION: the def's prose, its `motion.*` bindings, and its patterns (#4601): each pattern it names, with the tracks
 * that move and the preset each plays on, a brand's track overrides applied.
 *
 * CONTENT (#822): the def's content model as the export joins it (kind, budget and overflow per prop, with required,
 * the accepted items and the text part), and its `content` copy guidance. Before #822 the view carried neither.
 */
import type { BrandInput, Theme } from './theme';
import type { ComponentDef } from './component-schema';
import type { ComponentSpec } from './component-specs';
import { exportComponentDefs } from './component-defs-export';
import { resolveAllModes } from './modes';
import { emittedAlpha } from './color';
import { at, deref } from './tree';
import { MOTION_PATTERNS, type MotionPattern } from './motion-patterns';
import { nearestWord } from './suggest';

/** #5995: up to five ids for an id no def has: a component that lists it as another name (`btn`, `modal`), then one typed
 *  wrong (`dailog`, by the token check's own typo rule), then any id that holds one of its words. */
export const nearestComponents = (id: string, defs: readonly ComponentDef[]): string[] => {
  const flat = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const want = flat(id), ids = defs.map((d) => d.id);
  const aliased = defs.filter((d) => (d.aliases ?? []).some((a) => flat(a) === want)).map((d) => d.id);
  const typo = nearestWord(want, ids);
  const words = want.split('-').filter(Boolean).map((w) => nearestWord(w, ids.flatMap((c) => c.split('-'))) ?? w);
  return [...new Set([...aliased, ...(typo ? [typo] : []), ...ids.filter((c) => words.some((w) => c.includes(w)))])].slice(0, 5);
};

/** One row of `list_components`: enough to choose, nothing to build from. */
export type ComponentListing = { id: string; name: string; summary: string; status: string };

/** Every registered def, in registry order. */
export const listComponents = (defs: readonly ComponentDef[]): ComponentListing[] =>
  defs.map((d) => ({ id: d.id, name: d.name, summary: d.summary ?? '', status: d.status }));

/** What a part's property is, by the variant it is for (#5993): one value when it never changes, else each condition with
 *  the value that holds under it, `{ "size=medium": "size.md.height", "size=small|large": … }`. `|` reads "or". */
export type Binding = string | Record<string, string>;
type PartBindings = Record<string, Binding>;
type PartView = { part: string; kind: string; when?: Record<string, string[]>; tokens: PartBindings; fixed?: PartBindings };

/** One property's value on one row of the spec: the row's coordinate, and what it holds there (undefined: nothing). */
type Point = { where: Record<string, string>; value: string | undefined };

/** The shortest conditions that say which value holds where. The spec keys every row by the axes its whole table moves on,
 *  so most rows of one property say the same thing. An axis the property doesn't move on is dropped, then rows that hold one
 *  value merge along an axis they differ on, until none can. */
const bindingOf = (points: Point[], axes: readonly string[]): Binding | undefined => {
  const at = (p: Point, over: readonly string[]): string => over.map((x) => p.where[x]).join('\n');
  let moves = [...axes];
  for (const axis of axes) {
    const rest = moves.filter((x) => x !== axis), seen = new Map<string, string | undefined>();
    if (points.every((p) => { const k = at(p, rest); if (!seen.has(k)) { seen.set(k, p.value); return true; } return seen.get(k) === p.value; })) moves = rest;
  }
  const every = new Map(moves.map((x) => [x, new Set(points.map((p) => p.where[x]!))]));
  const byValue = new Map<string, Map<string, Record<string, string[]>>>();
  for (const p of points) if (p.value !== undefined) (byValue.get(p.value) ?? byValue.set(p.value, new Map()).get(p.value)!).set(at(p, moves), Object.fromEntries(moves.map((x) => [x, [p.where[x]!]])));
  const out: Record<string, string> = {};
  for (const [value, set] of byValue) {
    const boxes = [...set.values()];
    for (let merged = true; merged;) {
      merged = false;
      for (let i = 0; i < boxes.length && !merged; i++) for (let j = i + 1; j < boxes.length && !merged; j++) {
        const differ = moves.filter((x) => boxes[i]![x]!.join('|') !== boxes[j]![x]!.join('|'));
        if (differ.length !== 1) continue;
        const order = [...every.get(differ[0]!)!];
        boxes[i]![differ[0]!] = [...new Set([...boxes[i]![differ[0]!]!, ...boxes[j]![differ[0]!]!])].sort((x, y) => order.indexOf(x) - order.indexOf(y));
        boxes.splice(j, 1);
        merged = true;
      }
    }
    for (const box of boxes) out[moves.filter((x) => box[x]!.length < every.get(x)!.size).map((x) => `${x}=${box[x]!.join('|')}`).join(', ')] = value;
  }
  const keys = Object.keys(out);
  return keys.length === 0 ? undefined : keys.length === 1 && keys[0] === '' ? out['']! : out;
};

/** Every row of the spec's three tables in one form: the coordinate, and each part's properties there. A token goes in
 *  `tokens`; a number no token holds (a minimum width worked out from the height) goes in `fixed`. */
type Row = { where: Record<string, string>; parts: Map<string, { tokens: Record<string, string>; fixed: Record<string, string> }> };
const tablesOf = (spec: ComponentSpec): { axes: string[]; rows: Row[] }[] => {
  const cell = () => ({ tokens: {} as Record<string, string>, fixed: {} as Record<string, string> });
  const table = <P extends { part: string }>(axes: string[], rows: { where: Record<string, string>; parts: P[] }[], put: (p: P, c: ReturnType<typeof cell>) => void) =>
    ({ axes, rows: rows.map((r) => ({ where: r.where, parts: new Map(r.parts.map((p) => { const c = cell(); put(p, c); return [p.part, c]; })) })) });
  return [
    table(spec.redlineKey, spec.redlines, (p, c) => {
      for (const [prop, v] of Object.entries(p.values)) {
        if (!v) continue;
        if ('token' in v) c.tokens[prop] = v.token;
        else c.fixed[prop] = 'px' in v ? `${v.px}px` : v.rule;
      }
    }),
    table(spec.typeKey, spec.type, (p, c) => { c.tokens.textStyle = p.textStyle; }),
    table(spec.colorKey, spec.colors, (p, c) => {
      for (const prop of ['fill', 'stroke', 'ink', 'icon'] as const) if (p[prop]) c.tokens[prop] = p[prop]!;
      if (p.gradient?.length) c.tokens.gradient = p.gradient.join(' to ');
    }),
  ];
};

/** Each part of the spec, with every property it binds and the variant each value is for. */
const partsOf = (spec: ComponentSpec): PartView[] => {
  const tables = tablesOf(spec);
  return spec.anatomy.map((a) => {
    const view: PartView = { part: a.part, kind: a.kind, ...(a.when ? { when: a.when } : {}), tokens: {} };
    for (const { axes, rows } of tables) for (const bucket of ['tokens', 'fixed'] as const) {
      const drawn = rows.filter((r) => r.parts.has(a.part));
      for (const prop of new Set(drawn.flatMap((r) => Object.keys(r.parts.get(a.part)![bucket])))) {
        const b = bindingOf(drawn.map((r) => ({ where: r.where, value: r.parts.get(a.part)![bucket][prop] })), axes);
        if (b !== undefined) (view[bucket] ??= {})[prop] = b;
      }
    }
    return view;
  });
};

/** #5993: one variant of a component, as `get_component` takes it: an axis and one of its values. */
export type VariantPick = Record<string, string>;
/** What is wrong with a `variant`, by name, against the axes the component has. */
export const variantErrors = (spec: ComponentSpec | undefined, variant: Record<string, unknown>): string[] =>
  Object.entries(variant).flatMap(([k, v]) => {
    const axis = spec?.axes.find((x) => x.name === k);
    if (!axis) return [`variant.${k} is not something this component varies by. It varies by: ${spec?.axes.map((x) => x.name).join(', ') || 'nothing'}`];
    return axis.values.includes(String(v)) ? [] : [`variant.${k} is ${JSON.stringify(v)}; it takes ${axis.values.join(', ')}${spec!.codeOnlyStates.length && axis.kind === 'state' ? ` (${spec!.codeOnlyStates.join(', ')}: in code only, so no tokens of its own are listed)` : ''}`];
  });
/** Whether a member of the component sits at this coordinate: every table of the spec has a row for it. */
const exists = (tables: { rows: Row[] }[], at: VariantPick): boolean =>
  tables.every((t) => t.rows.length === 0 || t.rows.some((r) => Object.entries(r.where).every(([k, v]) => at[k] === v)));
/** The whole coordinate a pick names: what it says, and the component's default for everything else. Where the defaults don't
 *  go with it (a flush button is always `appearance: text`), the variant nearest to them that exists: the fewest axes moved,
 *  the last ones first. Undefined when no variant holds the pick. */
const wholeVariant = (spec: ComponentSpec, pick: VariantPick): VariantPick | undefined => {
  const tables = tablesOf(spec), start = Object.fromEntries(spec.axes.map((a) => [a.name, String(pick[a.name] ?? a.values[0])]));
  const free = spec.axes.filter((a) => pick[a.name] === undefined).reverse();
  /** Every coordinate with exactly `moves` of the free axes from `from` on moved off their default. */
  const tryMoves = (at: VariantPick, from: number, moves: number): VariantPick | undefined => {
    if (moves === 0) return exists(tables, at) ? at : undefined;
    for (let i = from; i < free.length; i++) for (const v of free[i]!.values.slice(1)) {
      const hit = tryMoves({ ...at, [free[i]!.name]: v }, i + 1, moves - 1);
      if (hit) return hit;
    }
    return undefined;
  };
  for (let moves = 0; moves <= free.length; moves++) { const hit = tryMoves(start, 0, moves); if (hit) return hit; }
  return undefined;
};
/** Why a pick of real values still names no variant: for each axis in it, the values that would go with the rest. Empty when
 *  the pick is a variant. A variant that takes no token (a provider's logo) says so, never an empty list. */
export const combinationErrors = (spec: ComponentSpec | undefined, pick: VariantPick): string[] => {
  const none = ['it takes no token in this variant, so there is nothing to list'];
  if (!spec) return none;
  const at = wholeVariant(spec, pick);
  if (at) return partsIn(spec, at).length ? [] : none;
  const goes = Object.keys(pick).flatMap((k) => {
    const { [k]: _, ...rest } = pick, values = spec.axes.find((a) => a.name === k)!.values.filter((v) => wholeVariant(spec, { ...rest, [k]: v }));
    return values.length ? [`variant.${k} takes ${values.join(', ')} with the rest of this variant`] : [];
  });
  return goes.length ? goes : ['no variant has all of these at once'];
};
/** The parts drawn in one variant, each property with its one value. */
const partsIn = (spec: ComponentSpec, at: VariantPick): PartView[] => {
  const tables = tablesOf(spec).map((t) => ({ all: t.rows, here: t.rows.filter((r) => Object.entries(r.where).every(([k, v]) => at[k] === v)) }));
  return spec.anatomy.filter((a) => !a.when || Object.entries(a.when).every(([k, vs]) => at[k] === undefined || vs.includes(at[k]!))).flatMap((a) => {
    // A part some variants don't draw (a leading icon) has no row in the size table for them, though the color table still has
    // one. A part every variant draws is never left out: no color row only means it isn't painted there.
    if (a.members < spec.members && tables.some((t) => t.all.some((r) => r.parts.has(a.part)) && !t.here.some((r) => r.parts.has(a.part)))) return [];
    const cells = tables.flatMap((t) => t.here.flatMap((r) => r.parts.get(a.part) ?? []));
    const fixed = Object.assign({}, ...cells.map((c) => c.fixed)) as Record<string, string>;
    return cells.length ? [{ part: a.part, kind: a.kind, tokens: Object.assign({}, ...cells.map((c) => c.tokens)) as Record<string, string>, ...(Object.keys(fixed).length ? { fixed } : {}) }] : [];
  });
};

/** Each motion pattern the def names (#4601, motion phase 2: `motionOf` in the def), as the pattern file holds it: its
 *  tracks, each naming the preset it plays on. With a brand, the patterns the brand resolved (`theme.motion.patterns`:
 *  its track overrides applied, against its own presets), the same ones every other brand output reads. Absent on a
 *  def that names none. */
const motionPatternsOf = (def: ComponentDef, theme?: Theme): MotionPattern[] | undefined => {
  const names = (def.motion as { patterns?: string[] } | undefined)?.patterns;
  if (!names?.length) return undefined;
  const all: readonly MotionPattern[] = (theme?.motion as { patterns?: MotionPattern[] } | undefined)?.patterns ?? MOTION_PATTERNS;
  return names.flatMap((n) => all.filter((p) => p.name === n));
};

/** A token's value for a brand: a color's hex per mode, or another token's value at the end of its alias chain. */
export const valueOf = (ref: string, tree: unknown, root: string, colors: Map<string, Record<string, string>>): unknown => {
  const role = ref.replace(/^color\./, '');
  if (ref.startsWith('color.') && colors.has(role)) return colors.get(role);
  const node = at(tree, `${root}.${ref}`);
  if (!node || node.$value === undefined) return undefined;
  const end = deref(tree, node);
  return end?.$value;
};

/** Each color role's hex in every mode of a brand, by role (`text.primary`), an alpha appended where the role has one. */
export const colorValues = (theme: Theme, tree: unknown): Map<string, Record<string, string>> => {
  const colors = new Map<string, Record<string, string>>();
  // A translucent role keeps its alpha, as the token tree writes it: a translucent palette leaf (`transparent`, an
  // `*-alpha.*` step) as the leaf is, and an alpha a role applies to an opaque leaf (a subtle fill) quantized by
  // `emittedAlpha`. So an overlay is `#0000001a`, not the opaque `#000000` its `hex` alone names.
  for (const m of resolveAllModes(theme)) for (const [role, r] of Object.entries(m.roles)) {
    if (!r?.hex) continue;
    // a palette leaf that already carries its alpha (`transparent`, the `*-alpha.*` ramps) is read as the tree has it
    const leaf = r.path ? at(tree, r.path)?.$value : undefined;
    const a = (r as { alpha?: number }).alpha;
    // and a brand that emits `rgba()` (the reference brand) is read the same, or `border.transparent` came back as an
    // opaque black (#5637)
    const rgba = typeof leaf === 'string' ? /^rgba\(\d+, \d+, \d+, ([\d.]+)\)$/.exec(leaf) : null;
    const hex = rgba ? `${r.hex}${Math.round(Number(rgba[1]) * 255).toString(16).padStart(2, '0')}`
      : typeof leaf === 'string' && /^#[0-9a-f]{8}$/i.test(leaf) ? leaf
      : a !== undefined && a < 1 ? `${r.hex}${Math.round(emittedAlpha(a, 'hex') * 255).toString(16).padStart(2, '0')}` : r.hex;
    (colors.get(role) ?? colors.set(role, {}).get(role)!)[m.mode] = hex;
  }
  return colors;
};

export type ComponentView = Record<string, unknown>;

/**
 * One def's contract, condensed for an agent: its code API (props, variants, states), its parts with the tokens each
 * may bind, what its props hold and how to write them, when to use it and when not, its partners, and its motion. `brand` adds the brand's names and values.
 * `pick` (#5993) returns one variant instead: its parts, each property with its one value, and nothing else. An axis it
 * leaves out takes the component's default, or the nearest value that goes with the rest. `undefined` when no registered def has the id.
 */
export const getComponent = (defs: readonly ComponentDef[], id: string, brand?: { input: BrandInput | null; theme: Theme; tree: unknown }, pick?: VariantPick): ComponentView | undefined => {
  const d = defs.find((x) => x.id === id);
  if (!d) return undefined;
  // #4637: a null `input` is the reference brand, which has no BrandInput: its specs resolve against its theme alone.
  const entry = exportComponentDefs([d], brand ? (brand.input ? { brand: brand.input } : { theme: brand.theme }) : {}).components[d.id];
  const def = entry.def as Record<string, any>;
  const spec = entry.spec;
  const at = pick && spec ? wholeVariant(spec, pick) : undefined;
  const parts: PartView[] = spec ? (at ? partsIn(spec, at) : partsOf(spec)) : Object.entries(d.anatomy?.parts ?? {}).map(([part, p]) => ({ part, kind: p.kind, tokens: {} }));
  const named = [...new Set([...parts.flatMap((p) => Object.values(p.tokens).flatMap((b) => (typeof b === 'string' ? [b] : Object.values(b)))).flatMap((t) => t.split(' to ')), ...(at ? [] : Object.values(spec?.motion ?? {}))])];
  let values: Record<string, unknown> | undefined;
  if (brand) {
    const colors = colorValues(brand.theme, brand.tree);
    values = {};
    for (const ref of named) { const v = valueOf(ref, brand.tree, brand.theme.root, colors); if (v !== undefined) values[ref] = v; }
  }
  const about = brand ? { id: brand.theme.id, root: brand.theme.root, modes: brand.theme.modes } : null;
  if (at) return { id: d.id, name: def.name, brand: about, variant: at, parts, ...(values ? { values } : {}) };
  const patterns = motionPatternsOf(d, brand?.theme);
  return {
    id: d.id,
    name: def.name,
    status: def.status,
    summary: def.summary,
    brand: about,
    props: def.props ?? [],
    variants: def.variants ?? {},
    states: def.states ?? [],
    parts,
    ...(values ? { values } : {}),
    // #822: what each content-bearing prop holds (the joined content model), and the copy guidance beside it. Each is
    // absent when the def carries none.
    ...(def.contentModel ? { contentModel: def.contentModel } : {}),
    ...(def.content ? { content: def.content } : {}),
    // #5993: the role, keyboard, focus and ARIA rules, and the WCAG criteria they meet, as the def writes them.
    ...(def.accessibility ? { accessibility: def.accessibility } : {}),
    whenToUse: def.ai?.whenToUse,
    avoidWhen: def.ai?.avoidWhen,
    partners: {
      commonPartners: def.ai?.commonPartners ?? [],
      composesWith: def.composition?.composesWith ?? [],
      alternativeTo: def.composition?.alternativeTo ?? [],
    },
    motion: { ...(def.motion ? { prose: def.motion } : {}), bindings: spec?.motion ?? {}, ...(patterns !== undefined ? { patterns } : {}) },
    digest: entry.digest,
  };
};
