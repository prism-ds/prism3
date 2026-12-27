/**
 * Prism3 engine — THE SIZES SETTING (`componentSizes`, #5556 PR 1; owner decisions 2026-12-21, every name DRAFT).
 *
 * A brand lists, per component, the sizes it keeps. Every other size of that component projects no member: no
 * Figma member, no entry in the brand's docs or `.ai.json` (Q8 A). Every `size.*` and `control.size.*` token stays
 * (Q5 A), so no contract version moves: the setting narrows a brand's PROJECTION of a def, never the catalog.
 *
 *   componentSizes:
 *     button: [medium, large]      # small off: only the coordinate Toast, Banner and Password field nest stays
 *     link: [x-small, small, medium]
 *
 * ── WHAT A BRAND MAY TURN OFF (the owner's table, 2026-12-21) ─────────────────────────────────────────────────
 *
 * Medium is always on (Q2). `SIZE_CHOICES` names, per component that offers the choice, every size it has and the
 * ones that may go off; a list that leaves out a size that may not go off is refused, by name. Badge, Skeleton,
 * Spinner and Field label offer no choice (`SIZE_DERIVED`): Badge and Skeleton keep every size, Spinner keeps the
 * sizes Button and Icon button keep (and its x-small, which no button draws), and Field label the sizes of the
 * fields that nest it, plus medium. A PART (`SIZE_PARTS`: Tab item, Slider thumb …) has no setting of its own and
 * keeps exactly its parent's sizes.
 *
 * ── THE NESTING CLOSURE (Q3 B: keep the needed size, and say so) ────────────────────────────────────────────────
 *
 * Two kinds of nest need a size on the nested component, read off the defs' own anatomy (`nests` + `nesting`):
 *
 *   · FIXED — the parent nests one set size (Toast nests a small text Button). The child keeps that size.
 *   · FOLLOW — the parent passes its own size down (`follow: ['size']`): every size the parent keeps, the child keeps.
 *
 * A conflict is never refused and never drops a parent: the child keeps the needed size, and `keptFor` records who
 * needs it, which a surface shows as "kept for Toast, Banner". A size a FIXED nest alone brings back keeps only the
 * coordinate the nests ask for (Button small "nested only": the text appearance with no icon, on both surfaces and both insets);
 * a size a FOLLOW nest brings back is kept whole, because the parent can be any of its own members — except a `tone` the
 * parent fixes (#5629): Counter's buttons are always neutral, so Flush icon button's large is kept in neutral alone.
 *
 * A PREFERENCE IS NOT A NEED (owner, 2026-12-22): Banner's action prefers Button.Neutral small and nests Button small.
 * With Button.Neutral small off, no size is kept for it: the preference is dropped and the action is a default Button.
 *
 * THE ICONS ARE NARROWED TOO (#5701): Toast, Banner and Password field nest Button small with no icon on either side, so
 * "nested only" keeps 24 of its 192 small members, not the 96 with every icon arrangement.
 *
 * PURE: no `node:*`, no import of the component catalog. The materializers pass the defs in.
 */
import { SLOT_VALUES, slotAxisFigmaName, type ComponentDef, type PartDef } from './component-schema';

/** The brand-input field: component id → the sizes kept. A component not listed keeps every size. */
export type ComponentSizesInput = Record<string, string[]>;

/** Every size a component may offer, in the order a list is written back. */
export const SIZE_NAMES = ['x-small', 'small', 'medium', 'large', 'x-large'] as const;
export const ALWAYS_KEPT = 'medium';

/** The components that offer the choice: every size each has (an independent statement, held equal to the def's
 *  `variants.size` by `test.ts`), and the sizes that may go off. */
export const SIZE_CHOICES: Record<string, { sizes: readonly string[]; droppable: readonly string[] }> = (() => {
  const SL = ['small', 'large'] as const;
  const three = ['small', 'medium', 'large'] as const;
  const t: Record<string, { sizes: readonly string[]; droppable: readonly string[] }> = {};
  const add = (ids: string[], sizes: readonly string[], droppable: readonly string[]): void => { for (const id of ids) t[id] = { sizes, droppable }; };
  add(['button', 'button-destructive', 'button-neutral', 'sign-in-button', 'wallet-button', 'icon-button', 'icon-button-destructive', 'icon-button-neutral',
    'toggle-button', 'toggle-icon-button', 'text-field', 'select', 'password-field', 'search-field', 'card-number-field', 'number-input', 'textarea',
    'checkbox-control', 'checkbox-row', 'checkbox-group', 'radio-control', 'radio-row', 'radio-group', 'choice-tile-group', 'slider', 'tabs', 'segmented-control',
    'tag', 'tag-group', 'counter', 'pagination', 'accordion',
    // #5629: one rule for both tones. Small off keeps the neutral small Toast, Banner, Breadcrumb item and Popover nest.
    'flush-icon-button'], three, SL);
  add(['switch-control', 'switch-row'], ['small', 'medium'], ['small']);
  add(['link'], ['x-small', 'small', 'medium', 'large'], ['large']);
  add(['avatar'], ['x-small', 'small', 'medium', 'large', 'x-large'], ['x-small', 'small', 'large', 'x-large']);
  add(['list'], ['x-small', 'small', 'medium', 'large'], ['x-small', 'small', 'large']);
  add(['steps', 'breadcrumbs', 'progress'], ['small', 'medium'], ['small']);
  add(['code-input'], ['small', 'medium', 'large', 'x-large'], ['small', 'large', 'x-large']);
  return t;
})();

/** A part keeps exactly its parent's sizes. */
export const SIZE_PARTS: Record<string, string> = {
  '_accordion-indicator': 'accordion', '_slider-thumb': 'slider', 'code-input-cell': 'code-input', 'tab-item': 'tabs',
  'segmented-control-segment': 'segmented-control', 'list-item': 'list', 'pagination-item': 'pagination', 'step-item': 'steps',
  'breadcrumb-item': 'breadcrumbs', 'choice-tile': 'choice-tile-group',
};

/** No choice. `all`: every size stays. A list: the sizes those components keep, plus medium (and any size none of
 *  them has, which their kept sizes cannot speak for). `nests`: the sizes the nesting closure asks for, plus medium. */
export const SIZE_DERIVED: Record<string, 'all' | 'nests' | readonly string[]> = {
  badge: 'all',
  skeleton: 'all',
  // #2456: no component nests Title yet, so `nests` would leave it medium alone. Held for the owner (Q-TR12).
  title: 'all',
  spinner: ['button', 'button-destructive', 'button-neutral', 'icon-button', 'icon-button-destructive', 'icon-button-neutral'],
  'field-label': 'nests',
};

const sizesOf = (def: ComponentDef): string[] => ((def.variants as Record<string, readonly unknown[] | undefined>).size ?? []).map(String);
const label = (def: ComponentDef): string => def.name;

/** A row by the table's own key, so an inherited one (`constructor`) finds nothing. Not `Object.hasOwn`: the plugin's
 *  lib is ES2020. */
const own = <T,>(table: Record<string, T>, id: string): T | undefined => (Object.prototype.hasOwnProperty.call(table, id) ? table[id] : undefined);

/**
 * #5629 — A LIST SAVED UNDER A RETIRED ID, read as today's. Flush icon button was three components, and a brand saved then
 * may list any of them, so each stays valid. The combined component keeps every size either of the two that joined it
 * kept (one not listed kept them all); the destructive one's list says nothing now.
 */
const RETIRED_SIZE_IDS = ['flush-icon-button-neutral', 'flush-icon-button-destructive'];
const currentSizes = (input: ComponentSizesInput | undefined): ComponentSizesInput | undefined => {
  if (!input || !RETIRED_SIZE_IDS.some((id) => own(input, id))) return input;
  const { 'flush-icon-button': primary, 'flush-icon-button-neutral': neutral, 'flush-icon-button-destructive': _gone, ...rest } = input;
  return primary && neutral ? { ...rest, 'flush-icon-button': [...new Set([...primary, ...neutral])] } : rest;
};

/** Every refusal for the field, by name; empty when it is valid. Pure over the tables above (no defs needed), so
 *  the brand build refuses a bad list before any component is touched. */
export const componentSizesErrors = (input: unknown): string[] => {
  if (input === undefined) return [];
  if (input === null || typeof input !== 'object' || Array.isArray(input)) return ['componentSizes: must be a map of component id to the list of sizes it keeps'];
  const e: string[] = [];
  for (const [id, list] of Object.entries(input as Record<string, unknown>)) {
    const at = `componentSizes.${id}`;
    const choice = own(SIZE_CHOICES, RETIRED_SIZE_IDS.includes(id) ? 'flush-icon-button' : id);
    if (!choice) {
      const parent = own(SIZE_PARTS, id);
      if (parent) e.push(`${at}: '${id}' is part of '${parent}' and keeps its sizes; set '${parent}' instead`);
      else if (own(SIZE_DERIVED, id)) e.push(`${at}: '${id}' has no size choice; its sizes follow the components that use it`);
      else e.push(`${at}: '${id}' is not a component with a size choice`);
      continue;
    }
    if (!Array.isArray(list)) { e.push(`${at}: must be a list of sizes, such as [medium]`); continue; }
    if (list.length === 0) { e.push(`${at}: must list at least one size`); continue; }
    const seen = new Set<string>();
    for (const s of list) {
      if (typeof s !== 'string' || !choice.sizes.includes(s)) { e.push(`${at}: ${JSON.stringify(s)} is not a size of '${id}' (${choice.sizes.join(', ')})`); continue; }
      if (seen.has(s)) e.push(`${at}: lists '${s}' twice`);
      seen.add(s);
    }
    if (!seen.has(ALWAYS_KEPT)) e.push(`${at}: must keep medium; medium is always on`);
    const locked = choice.sizes.filter((s) => s !== ALWAYS_KEPT && !choice.droppable.includes(s) && !seen.has(s));
    if (locked.length) e.push(`${at}: must keep ${locked.join(', ')}; only ${choice.droppable.join(', ')} can be turned off`);
  }
  return e;
};

/** What the setting resolves to over a set of defs. `kept`: the sizes each sized def projects, in its own order.
 *  `keptFor`: per def and size brought back by the closure, the names of the components that need it.
 *  `nestedOnly`: per def, the sizes kept only for a fixed nest, with the axis values those nests ask for. */
export type SizePlan = {
  kept: Record<string, string[]>;
  keptFor: Record<string, Record<string, string[]>>;
  nestedOnly: Record<string, Record<string, Record<string, string[]>>>;
};

type Need = { child: string; size: string; parent: ComponentDef; kind: 'fixed' | 'follow'; variant: Record<string, string> };

/** Every size need one def's anatomy states on another, against the parent's CURRENT kept sizes. */
const needsOf = (def: ComponentDef, kept: Record<string, string[]>): Need[] => {
  const out: Need[] = [];
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { nests?: string; nesting?: { kind: string; variant?: Record<string, string>; follow?: readonly string[] } }>;
  for (const p of Object.values(parts)) {
    const n = p.nesting;
    if (!p.nests || !n || (n.kind !== 'nest-fixed' && n.kind !== 'nest-exposed') || !n.variant) continue;
    if (n.follow?.includes('size')) {
      for (const s of kept[def.id] ?? []) out.push({ child: p.nests, size: s, parent: def, kind: 'follow', variant: n.variant });
    } else if (n.variant.size !== undefined) out.push({ child: p.nests, size: n.variant.size, parent: def, kind: 'fixed', variant: n.variant });
  }
  return out;
};

/** The setting resolved over `defs`. Throws on an invalid field (`componentSizesErrors`). Absent → every def keeps
 *  every size, and the plan narrows nothing. */
export const resolveComponentSizes = (given: ComponentSizesInput | undefined, defs: readonly ComponentDef[]): SizePlan => {
  const errors = componentSizesErrors(given);
  if (errors.length) throw new Error(errors.join('\n'));
  const input = currentSizes(given);
  const byId = new Map(defs.map((d) => [d.id, d]));
  const kept: Record<string, string[]> = {};
  const keptFor: SizePlan['keptFor'] = {};
  const nestedOnly: SizePlan['nestedOnly'] = {};
  const order = (id: string, set: Set<string>): string[] => sizesOf(byId.get(id)!).filter((s) => set.has(s));
  const sized = defs.filter((d) => sizesOf(d).length > 0);
  // 1. The choices, then the parts and the derived rows from them.
  const chosen = new Map<string, Set<string>>();
  for (const d of sized) chosen.set(d.id, new Set(input?.[d.id] ?? sizesOf(d)));
  for (const [part, parent] of Object.entries(SIZE_PARTS)) if (chosen.has(part) && chosen.has(parent)) chosen.set(part, new Set(chosen.get(parent)));
  for (const [id, rule] of Object.entries(SIZE_DERIVED)) {
    const d = byId.get(id);
    if (!d || rule === 'all') continue;
    // Medium, and the def's own default (Field label's is small).
    const dflt = d.props.find((p) => p.name === 'size')?.default;
    const set = new Set<string>([ALWAYS_KEPT, ...(typeof dflt === 'string' ? [dflt] : [])]);
    if (rule !== 'nests') {
      const covered = new Set(rule.flatMap((r) => (byId.get(r) ? sizesOf(byId.get(r)!) : [])));
      for (const s of sizesOf(d)) if (!covered.has(s)) set.add(s);
      for (const r of rule) for (const s of chosen.get(r) ?? []) set.add(s);
    }
    chosen.set(id, set);
  }
  for (const d of sized) kept[d.id] = order(d.id, chosen.get(d.id)!);
  // 2. The closure: add what a nest needs until nothing moves. It only adds, so it ends.
  for (let moved = true; moved;) {
    moved = false;
    for (const parent of defs) for (const need of needsOf(parent, kept)) {
      const child = kept[need.child];
      if (!child || child.includes(need.size) || !sizesOf(byId.get(need.child)!).includes(need.size)) continue;
      kept[need.child] = order(need.child, new Set([...child, need.size]));
      moved = true;
    }
  }
  // 3. Who needs each size the closure brought back. One a FIXED nest alone brought back keeps only the coordinate
  // those nests ask for; a FOLLOW nest needs it whole, but for the tone it fixes (#5629).
  const brought = new Map<string, Need[]>();
  for (const parent of defs) for (const need of needsOf(parent, kept)) {
    if (!kept[need.child] || chosen.get(need.child)?.has(need.size) || SIZE_DERIVED[need.child]) continue;
    const k = `${need.child}\u0000${need.size}`;
    if (!brought.has(k)) brought.set(k, []);
    brought.get(k)!.push(need);
    const who = ((keptFor[need.child] ??= {})[need.size] ??= []);
    if (!who.includes(label(need.parent))) who.push(label(need.parent));
  }
  for (const [k, needs] of brought) {
    const followed = needs.some((n) => n.kind === 'follow');
    const [child, size] = k.split('\u0000') as [string, string];
    const fp = byId.get(child)!.figmaProperties;
    // Each axis by its code name, with the name a nest writes: a slot axis is nested by its Figma name (`leading icon`).
    const axes = [...(fp?.variantAxes ?? []).map((a) => [a, a] as const), ...(fp?.slotAxes ?? []).map((x) => [x.name, slotAxisFigmaName(x)] as const)]
      .filter(([a]) => (followed ? a === 'tone' : a !== 'size'));
    const restrict: Record<string, string[]> = {};
    // An axis any nest leaves open stays open.
    for (const [a, written] of axes) if (needs.every((n) => n.variant[written] !== undefined)) restrict[a] = [...new Set(needs.map((n) => n.variant[written]!))];
    if (Object.keys(restrict).length) (nestedOnly[child] ??= {})[size] = restrict;
  }
  for (const id of Object.keys(keptFor)) for (const who of Object.values(keptFor[id]!)) who.sort();
  return { kept, keptFor, nestedOnly };
};

/** `def` with only `sizes` on its size axis: the axis, the `size` prop's values and type, and every
 *  `excludeCoordinates` entry narrowed to match; `nestedOnly` adds one exclusion per axis per size for the values
 *  the nests did not ask for. The identity when `sizes` keeps every size (byte-identical output with no setting). */
export const narrowSizes = (def: ComponentDef, sizes: readonly string[], nestedOnly: Record<string, Record<string, string[]>> = {}): ComponentDef => {
  const all = sizesOf(def);
  if (!all.length || (all.every((s) => sizes.includes(s)) && !Object.keys(nestedOnly).length)) return def;
  const keep = all.filter((s) => sizes.includes(s));
  const variants = def.variants as Record<string, readonly unknown[]>;
  const props = def.props.map((p) => (p.name !== 'size' || !p.values ? p : {
    ...p,
    values: p.values.filter((v) => keep.includes(String(v))),
    type: `enum: ${(p.values.filter((v) => keep.includes(String(v)))).map((v) => `'${v}'`).join(' | ')}`,
  }));
  const fp = def.figmaProperties;
  const declaredOf = (a: string): string[] => (fp?.slotAxes?.some((x) => x.name === a) ? [...SLOT_VALUES] : (variants[a] ?? []).map(String));
  const excludes = [
    ...(fp?.excludeCoordinates ?? []).flatMap((entry) => {
      if (!entry.size) return [entry];
      const left = entry.size.filter((s) => keep.includes(s));
      return left.length ? [{ ...entry, size: left }] : [];
    }),
    ...Object.entries(nestedOnly).filter(([s]) => keep.includes(s)).flatMap(([s, restrict]) =>
      Object.entries(restrict).flatMap(([axis, values]) => {
        const off = declaredOf(axis).filter((v) => !values.includes(v));
        return off.length ? [{ size: [s], [axis]: off }] : [];
      })),
  ];
  // A per-size literal (`builtSize` on the size axis, Code input's cells) keeps only the kept sizes' entries. So does a least
  // height (#5730, the sign-in button's small), which goes when no size it names is kept.
  const pick = <T,>(r: Record<string, T> | undefined): Record<string, T> | undefined => r && Object.fromEntries(Object.entries(r).filter(([k]) => keep.includes(k)));
  const parts = def.anatomy?.parts && Object.fromEntries(Object.entries(def.anatomy.parts).map(([n, whole]) => {
    const { leastHeight, minHeightPx, ...rest } = whole;
    const held = Object.fromEntries(Object.entries({ leastHeight, minHeightPx }).flatMap(([k, r]) => { const left = pick(r); return left && Object.keys(left).length ? [[k, left]] : []; }));
    const part = leastHeight || minHeightPx ? { ...rest, ...held } as PartDef : whole;
    const b = (part as { builtSize?: { axis: string; widths: Record<string, unknown>; heights?: Record<string, number>; lock?: readonly string[] } }).builtSize;
    if (!b || b.axis !== 'size') return [n, part];
    return [n, { ...part, builtSize: { ...b, widths: pick(b.widths)!, ...(b.heights ? { heights: pick(b.heights) } : {}), ...(b.lock ? { lock: b.lock.filter((v) => keep.includes(v)) } : {}) } }];
  }));
  return {
    ...def,
    ...(parts ? { anatomy: { ...def.anatomy, parts } as ComponentDef['anatomy'] } : {}),
    variants: { ...def.variants, size: keep } as ComponentDef['variants'],
    props,
    ...(fp ? { figmaProperties: { ...fp, ...(excludes.length || fp.excludeCoordinates ? { excludeCoordinates: excludes } : {}) } } : {}),
  };
};

/** `def` without each nest preference (`prefersWhenBuilt`) whose size the brand turned off on the preferred component
 *  (owner, 2026-12-22): Banner's action prefers Button.Neutral, so with Button.Neutral small off it is built from the
 *  Button it nests. The plan then asks for no sibling, so the write reports no miss. A preference is never a need, so
 *  the closure keeps no size for one. The identity when every preferred size is kept. */
const dropUnkeptPreferences = (def: ComponentDef, plan: SizePlan): ComponentDef => {
  const parts = Object.entries(def.anatomy?.parts ?? {});
  const unkept = (p: (typeof parts)[number][1]): boolean => {
    const kept = p.prefersWhenBuilt ? plan.kept[p.prefersWhenBuilt] : undefined;
    const size = (p.nesting as { variant?: Record<string, string> } | undefined)?.variant?.size;
    return !!kept && size !== undefined && !kept.includes(size);
  };
  if (!parts.some(([, p]) => unkept(p))) return def;
  const next = Object.fromEntries(parts.map(([n, p]) => {
    if (!unkept(p)) return [n, p];
    const { prefersWhenBuilt: _off, ...rest } = p;
    return [n, rest];
  }));
  return { ...def, anatomy: { ...def.anatomy, parts: next } as ComponentDef['anatomy'] };
};

/** The materializer step: `def` narrowed by a resolved plan. */
export const applySizePlan = (def: ComponentDef, plan: SizePlan | null): ComponentDef => {
  if (!plan) return def;
  const d = dropUnkeptPreferences(def, plan);
  return plan.kept[d.id] ? narrowSizes(d, plan.kept[d.id]!, plan.nestedOnly[d.id]) : d;
};

/** Every FIXED nest in `defs`, as child → size → the components that nest it there (Button small: Banner,
 *  PasswordField, Toast). What a surface shows as "always kept for …" before any size is turned off. */
export const sizeNests = (defs: readonly ComponentDef[]): Record<string, Record<string, string[]>> => {
  const out: Record<string, Record<string, string[]>> = {};
  for (const parent of defs) for (const need of needsOf(parent, {})) {
    if (need.kind !== 'fixed') continue;
    const who = ((out[need.child] ??= {})[need.size] ??= []);
    if (!who.includes(label(parent))) who.push(label(parent));
  }
  for (const bySize of Object.values(out)) for (const who of Object.values(bySize)) who.sort();
  return out;
};
