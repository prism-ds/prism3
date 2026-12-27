/**
 * lint-property-order — a component set's properties panel reads as a tree (#5476, owner decisions Q5476.1–.5 A).
 *
 * Figma lists a set's properties in the order they were created, and has no call to reorder them, so the order the
 * projector creates them in (`planSetProperties`) is the order a designer reads. A property a switch shows or hides
 * belongs under that switch: the panel reads `header`, then `↳ title`, `↳ title text`, `↳ close`. These are held, per
 * def, and each failure names the def and the property, axis or box:
 *
 *  ── prefix ──  a property whose node a BOOLEAN shows or hides is that boolean's CHILD, and its panel name starts with
 *     `↳ ` (one prefix at any depth, Q5476.4 A). A property no switch governs is a ROOT and carries no `↳ `, except a
 *     swap: a swap whose presence a variant axis decides keeps the `↳ ` it has always had (Q5476.2 A), and the texts in
 *     `VARIANT_SHOWN`, which a variant shows (#5577, owner decision A): each of those must be marked.
 *  ── grouped ──  each child is listed after its parent, and a parent's children and their own children follow it
 *     with nothing else between (a group is contiguous).
 *  ── roots ──  the roots run in three bands (Q5476.3 A): a TEXT with no children first, then each switch with
 *     children (its group), then the rest.
 *     One set leads with switches the owner put there by hand (`PANEL_FIRST`, question 3 A on #5577).
 *  ── slot switch ──  a switch that shows a native slot is the last property before the slots (#5577), so the slot,
 *     which Figma lists last, sits under it.
 *  ── slot name ──  a slot a switch shows is listed as `↳ <part>`, and any other slot as its part's plain name (#5577).
 *  ── variant text ──  a text only some variants draw, with no switch over it, is on `VARIANT_SHOWN` (it takes the `↳ `)
 *     or on `VARIANT_PLAIN` (it does not), so a new one waits for a decision (#5577).
 *  ── child text ──  a text under a switch is named `↳ <switch> text` (#5577, owner decision B), bar `CHILD_TEXT_NAMES`.
 *  ── axis order ──  a def's `variants` and its `figmaProperties.variantAxes` list the axes they share in one order, so
 *     code and Figma show a component's variants alike (#5577).
 *  ── empty box ──  a box with no switch of its own whose children can all be switched off keeps its size, gap or
 *     position as an empty band, in any variant. Only the boxes in `EMPTY_BOXES` may (#5441, #5577).
 *  ── lost switch ──  each switch a def authors reaches the set. The other way a box loses its switch: an `optional` box
 *     nothing switches is drawn by no member, and the switches of the parts in it go with it, unreported (#5577).
 *
 * INDEPENDENCE (docs/34-gate-independence.md). EXPECTED, the parent of each property, is read off the def as authored:
 * its `anatomy.parts` tree (`children`) and its `figmaProperties` entries (`part`, `also`). The projector reads its
 * parents off the node tree it BUILDS (`propertyParents` in `anatomy-figma.ts`), a different structure, after variant
 * pruning, `presentWhen` and nesting have run. SUBJECT is the projected list `planSetProperties` returns. A projector
 * that lost its grouping, or a def that dropped a `↳ `, fails here by name. Slots are left out of the order: Figma
 * places a slot's property where it creates the slot's node. Their names are held.
 *
 * For the last five, the lists are typed here from the decisions; which members draw a text, its panel name and what a
 * box holds are read off the plans `figmaAnatomySet` builds. A listed row the plans no longer bear out fails as stale.
 * `variants` and `variantAxes` are two lists, each written by hand. `SELF_CHECKS` plants one break per rule on every run.
 *
 * LIMITS. An empty box is judged by its in-flow children alone, and only by switches: a slot left empty, or a box a
 * variant draws with no child at all (an unchecked checkbox), is not one. A box whose only children are such boxes is
 * not named itself; the box inside it is. A nested component is judged in its own def.
 *
 * Owner rule on existing files (Q5476.5 A): an update renames a property in place (its `property-rename` entry in
 * `component-renames.ts`) and never deletes and re-adds one to move it, so an existing set keeps its order; this gate
 * holds what a fresh build creates.
 *
 * Run: `npx tsx packages/engine/lint-property-order.ts`
 */
import { componentDefs } from './components/index';
import { figmaAnatomySet, planSetProperties, type AnatomyPlan, type FigmaNodePlan } from './anatomy-figma';
import { isEntry } from './entry-point';
import { booleanFigmaName, booleanPartsOf, swapFigmaName, swapPart, textFigmaName, type ComponentDef } from './component-schema';

const SWAP_TARGET = 'placeholder';
const MARK = '↳ ';

/** The texts a VARIANT shows that take the `↳ ` (#5577, owner decision A, 2026-12-21), typed from the decision and not
 *  read off a def. A text a variant shows is listed here or in `VARIANT_PLAIN`. */
const VARIANT_SHOWN: Readonly<Record<string, readonly string[]>> = {
  textarea: ['↳ count'],
  slider: ['↳ value text', '↳ range text'],
  'pagination-item': ['↳ previous label', '↳ next label'],
};

/** The texts a VARIANT shows that stay plain roots, with no `↳ `: each is its variant's main content, not an extra.
 *  The owner kept these as #5652 built them (question 4 A on #5577, 2026-12-22). A new text joins a list by the owner's
 *  decision. */
const VARIANT_PLAIN: Readonly<Record<string, readonly string[]>> = {
  'text-field': ['placeholder', 'entered text'],
  textarea: ['placeholder', 'entered text'],
  'password-field': ['placeholder', 'entered text'],
  'search-field': ['placeholder', 'entered text'],
  'card-number-field': ['placeholder', 'entered text'],
  'number-input': ['placeholder', 'entered text'],
  select: ['placeholder', 'value'],
  'code-input-cell': ['digit'],
  badge: ['label', 'value'],
  avatar: ['initials'],
  divider: ['label'],
  progress: ['label text'],  // its switch left Figma, so the text lost its `↳ ` (owner, question 2 A on #5577)
  'list-item': ['number'],
  'step-item': ['number', 'label'],
  'breadcrumb-item': ['current page label'],
  'pagination-item': ['label'],
  pagination: ['status text'],
};

/** THE NAMED EXCEPTION TO THE ROOTS' ORDER (owner, question 3 A on #5577, 2026-12-22): the switches each of these sets lists before
 *  everything else, in order, typed from the decision (`title` had its text under it until #2456). Any other property out of its band still fails. */
const PANEL_FIRST: Readonly<Record<string, readonly string[]>> = { banner: ['icon', 'title'] };

const SEVERAL = 'one switch with several texts needs a name for each (owner, question 4 A on #5577, 2026-12-22)';
/** The texts under a switch NOT named `↳ <switch> text`, each with its reason. */
const CHILD_TEXT_NAMES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  dialog: { '↳ title text': SEVERAL, '↳ description text': SEVERAL },
  progress: { '↳ complete value text': SEVERAL },
  slider: { '↳ min label': SEVERAL, '↳ milestone': SEVERAL, '↳ max label': SEVERAL },
};

/** The boxes allowed to keep an empty band, by def and layer path, each with the reason it was recorded as fine. */
const EMPTY_BOXES: Readonly<Record<string, string>> = {
  'toast/controls': 'recorded as fine (#5441): the band shows only on a one-line message, and only when Close goes off before Action',
  'banner/content/textColumn': 'recorded as fine (#5441): a banner with every text, slot and action off says nothing. With only the action on, the column keeps its 200px beside it (#5047): asked on #5577, 2026-12-22',
  'popover/header/titleBox': 'recorded as fine (#5441): the box holds Close at the end edge, so hiding it would move Close to the start',
};

/** The switches that show a native slot, by panel name, read off the def as authored. */
export const slotSwitches = (def: ComponentDef): string[] => {
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { contentSlot?: true }>;
  return Object.entries(def.figmaProperties?.booleans ?? {}).filter(([, v]) => booleanPartsOf(v).some((p) => parts[p]?.contentSlot)).map(([k, v]) => booleanFigmaName(k, v));
};

/** Each native slot whose listed name is not the one its def calls for: `↳ <part>` where a switch shows it, else `<part>`. */
export const slotNameFailures = (def: ComponentDef, listed: readonly { name: string; type: string }[]): string[] => {
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { contentSlot?: true }>;
  const switched = new Set(Object.values(def.figmaProperties?.booleans ?? {}).flatMap((v) => booleanPartsOf(v)));
  const want = Object.keys(parts).filter((p) => parts[p].contentSlot).map((p) => (switched.has(p) ? `${MARK}${p}` : p));
  const got = listed.filter((p) => p.type === 'SLOT').map((p) => p.name);
  return want.filter((n) => !got.includes(n)).map((n) => `${def.id}: the slot '${n}' is not listed under that name (listed: ${got.join(', ') || 'none'})`);
};

/** Each property's parent switch, by panel name, read off the def's parts tree. */
export const expectedParents = (def: ComponentDef): Map<string, string> => {
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { children?: readonly string[] }>;
  const up = new Map<string, string>();
  for (const [id, p] of Object.entries(parts)) for (const c of p.children ?? []) if (!up.has(c)) up.set(c, id);
  const fp = def.figmaProperties ?? {};
  // The switch that governs each part: the first boolean naming it.
  const switchOf = new Map<string, string>();
  for (const [k, v] of Object.entries(fp.booleans ?? {})) for (const part of booleanPartsOf(v)) if (!switchOf.has(part)) switchOf.set(part, booleanFigmaName(k, v));
  const nearestAbove = (part: string): string | undefined => {
    for (let at = up.get(part); at !== undefined; at = up.get(at)) { const s = switchOf.get(at); if (s !== undefined) return s; }
    return undefined;
  };
  const parents = new Map<string, string>();
  const put = (name: string, p: string | undefined): void => { if (p !== undefined && p !== name && !parents.has(name)) parents.set(name, p); };
  for (const [k, v] of Object.entries(fp.texts ?? {})) put(textFigmaName(k, v), switchOf.get(v.part) ?? nearestAbove(v.part));
  for (const [k, v] of Object.entries(fp.swaps ?? {})) { const part = swapPart(v); put(swapFigmaName(k, v), switchOf.get(part) ?? nearestAbove(part)); }
  for (const [k, v] of Object.entries(fp.booleans ?? {})) put(booleanFigmaName(k, v), nearestAbove(booleanPartsOf(v)[0]));
  return parents;
};

/** The failures for one def's projected list against its expected parents. Exported for the test's own arm. */
export const orderFailures = (id: string, listed: readonly { name: string; type: string }[], parents: ReadonlyMap<string, string>, slotGates: readonly string[] = []): string[] => {
  const bad: string[] = [];
  const props = listed.filter((p) => p.type !== 'SLOT');
  const names = new Set(props.map((p) => p.name));
  const parentOf = (n: string): string | undefined => { const p = parents.get(n); return p !== undefined && names.has(p) ? p : undefined; };
  const kids = (n: string): string[] => props.filter((p) => parentOf(p.name) === n).map((p) => p.name);
  const subtree = (n: string): Set<string> => { const s = new Set([n]); for (const k of kids(n)) for (const x of subtree(k)) s.add(x); return s; };
  const shown = VARIANT_SHOWN[id] ?? [];
  for (const n of shown) if (!names.has(n)) bad.push(`${id}: '${n}' is shown by a variant and is not listed under that name`);
  for (const p of props) {
    const parent = parentOf(p.name);
    const marked = p.name.startsWith(MARK);
    if (parent !== undefined && !marked) bad.push(`${id}: '${p.name}' is shown by '${parent}' but its name has no leading '${MARK}'`);
    if (parent === undefined && marked && p.type !== 'INSTANCE_SWAP' && !shown.includes(p.name)) bad.push(`${id}: '${p.name}' has a leading '${MARK}' but no switch shows or hides it`);
  }
  const at = new Map(props.map((p, i) => [p.name, i]));
  for (const p of props) {
    if (kids(p.name).length === 0) continue;
    const group = subtree(p.name);
    const start = at.get(p.name)!;
    const run = props.slice(start, start + group.size).map((q) => q.name);
    const stray = run.find((n) => !group.has(n));
    const missing = [...group].find((n) => !run.includes(n));
    if (stray !== undefined || missing !== undefined)
      bad.push(`${id}: '${p.name}' and its children are not listed together${missing !== undefined ? ` — '${missing}' is listed apart` : ''}${stray !== undefined ? ` — '${stray}' sits inside the group` : ''}`);
  }
  const band = (p: { name: string; type: string }): number => (kids(p.name).length > 0 ? 1 : p.type === 'TEXT' ? 0 : 2);
  const lead = PANEL_FIRST[id] ?? [], leads = props.slice(0, lead.length).map((p) => p.name);
  if (leads.join() !== lead.join()) bad.push(`${id}: '${leads.join("', '")}' is listed first, and the owner's order for this set starts with '${lead.join("', '")}' (#5577)`);
  const roots = props.filter((p) => parentOf(p.name) === undefined && !lead.includes(p.name));
  for (let i = 1; i < roots.length; i++)
    if (band(roots[i]) < band(roots[i - 1])) bad.push(`${id}: '${roots[i].name}' is listed after '${roots[i - 1].name}' — lone texts come first, then the switches with children, then the rest`);
  const tail = props.slice(props.length - slotGates.length).map((p) => p.name);
  for (const g of slotGates) if (names.has(g) && !tail.includes(g)) bad.push(`${id}: '${g}' shows a slot but is not the last switch — '${props[props.length - 1].name}' sits between it and the slot`);
  return bad;
};

const some = (list: Readonly<Record<string, readonly string[]>>, id: string): readonly string[] => list[id] ?? [];

/** VARIANT TEXT: each text only some members draw and no switch governs is on one of the two lists, and each listed one
 *  is still such a text. */
export const variantTextFailures = (id: string, plans: readonly Pick<AnatomyPlan, 'root'>[], parents: ReadonlyMap<string, string>): string[] => {
  const drawn = new Map<string, number>();
  const texts = (n: FigmaNodePlan): string[] => [...(n.propertyRef?.field === 'characters' ? [n.propertyRef.prop] : []), ...n.children.flatMap(texts)];
  for (const p of plans) for (const t of new Set(texts(p.root))) drawn.set(t, (drawn.get(t) ?? 0) + 1);
  const byVariant = [...drawn].filter(([t, c]) => c < plans.length && !parents.has(t)).map(([t]) => t);
  const listed = [...some(VARIANT_SHOWN, id), ...some(VARIANT_PLAIN, id)];
  return [
    ...byVariant.filter((t) => !listed.includes(t)).map((t) => `${id}: '${t}' is shown by a variant (${drawn.get(t)} of ${plans.length} members) and is on neither VARIANT_SHOWN nor VARIANT_PLAIN — ask the owner on #5577 whether it takes the '${MARK}'`),
    ...listed.filter((t) => !byVariant.includes(t)).map((t) => `${id}: '${t}' is listed as a text a variant shows, and ${!drawn.has(t) ? 'no member draws it' : parents.has(t) ? `the switch '${parents.get(t)}' shows it` : 'every member draws it'} — remove the row`),
  ];
};

/** CHILD TEXT: each text under a switch is named for the switch, or is a typed exception that still needs to be one. */
export const childTextFailures = (id: string, listed: readonly { name: string; type: string }[], parents: ReadonlyMap<string, string>): string[] => {
  const bad: string[] = [];
  const excused = new Set(Object.keys(CHILD_TEXT_NAMES[id] ?? {}));
  for (const { name, type } of listed) {
    const parent = parents.get(name);
    if (type !== 'TEXT' || parent === undefined) continue;
    const want = `${MARK}${parent.startsWith(MARK) ? parent.slice(MARK.length) : parent} text`;
    if (name !== want && !excused.delete(name)) bad.push(`${id}: '${name}' is a text shown by '${parent}' and must be named '${want}'`);
  }
  for (const n of excused) bad.push(`${id}: '${n}' is excused from the '<switch> text' name and no longer needs it — remove the row`);
  return bad;
};

/** AXIS ORDER: the axes both lists hold come in the same order. */
export const axisOrderFailures = (id: string, code: readonly string[], figma: readonly string[]): string[] => {
  const a = code.filter((x) => figma.includes(x)), b = figma.filter((x) => code.includes(x));
  return a.join() === b.join() ? [] : [`${id}: 'variants' lists ${a.join(', ')} and 'figmaProperties.variantAxes' lists ${b.join(', ')} — put them in one order`];
};

/** A child auto-layout does not place, so it holds no room in the box. */
const outOfFlow = (n: FigmaNodePlan): boolean => !!(n.pin || n.absoluteInset || n.absoluteCenter || n.cornerInset || n.footPin);

/** EMPTY BOX: each box, by layer path, that no switch hides and whose in-flow children are all switched, in any member. */
export const emptyBoxes = (id: string, plans: readonly Pick<AnatomyPlan, 'root'>[]): Map<string, string[]> => {
  const found = new Map<string, Set<string>>();
  const walk = (n: FigmaNodePlan, at: string): void => {
    const flow = n.children.filter((c) => !outOfFlow(c));
    if (!n.visibleProp && flow.length && flow.every((c) => c.visibleProp)) found.set(at, new Set([...(found.get(at) ?? []), ...flow.map((c) => c.visibleProp!)]));
    for (const c of n.children) walk(c, `${at}/${c.name}`);
  };
  for (const p of plans) walk(p.root, id);
  return new Map([...found].map(([at, by]) => [at, [...by]]));
};
export const emptyBoxFailures = (found: ReadonlyMap<string, readonly string[]>, allowed: Readonly<Record<string, string>>): string[] => [
  ...[...found].filter(([at]) => !(at in allowed)).map(([at, by]) => `${at}: this box has no switch of its own and ${by.map((s) => `'${s}'`).join(', ')} can switch off all it holds, so it keeps an empty band — give the box the switch, or ask the owner on #5577`),
  ...Object.keys(allowed).filter((at) => !found.has(at)).map((at) => `${at}: is allowed an empty band and can no longer keep one — remove the row from EMPTY_BOXES`),
];

/** LOST SWITCH: each authored switch the built set does not list, with the box that took it along. */
export const lostSwitchFailures = (def: Pick<ComponentDef, 'id' | 'anatomy' | 'figmaProperties'>, plans: readonly Pick<AnatomyPlan, 'root'>[], listed: readonly { name: string }[]): string[] => {
  const parts = (def.anatomy?.parts ?? {}) as Record<string, { children?: readonly string[] }>;
  const drawn = new Set<string>();
  const walk = (n: FigmaNodePlan): void => { drawn.add(n.name); n.children.forEach(walk); };
  for (const p of plans) walk(p.root);
  const topUndrawn = (part: string): string => { const up = Object.keys(parts).find((p) => parts[p].children?.includes(part)); return up !== undefined && !drawn.has(up) ? topUndrawn(up) : part; };
  const names = new Set(listed.map((p) => p.name));
  return Object.entries(def.figmaProperties?.booleans ?? {}).filter(([k, v]) => !names.has(booleanFigmaName(k, v)))
    .map(([k, v]) => `${def.id}: the switch '${booleanFigmaName(k, v)}' is authored and the set does not have it, because no member draws '${topUndrawn(booleanPartsOf(v)[0])}' — give that box its switch, or remove this one`);
};

/** One planted break per rule above, and its clean twin: a rule that stops naming its break fails here on every run. */
const selfCheckFailures = (): string[] => {
  const node = (name: string, more: Partial<FigmaNodePlan> = {}, children: FigmaNodePlan[] = []): FigmaNodePlan => ({ name, type: 'FRAME', bound: {}, children, ...more });
  const text = (prop: string, more: Partial<FigmaNodePlan> = {}): FigmaNodePlan => node(prop, { type: 'TEXT', propertyRef: { field: 'characters', prop }, ...more });
  const member = (...children: FigmaNodePlan[]): { root: FigmaNodePlan } => ({ root: node('root', {}, children) });
  const box = (more: Partial<FigmaNodePlan>, ...children: FigmaNodePlan[]): string[] => [...emptyBoxes('planted', [member(node('box', more, children), text('kept'))]).keys()];
  const none = new Map<string, string>();
  const under = new Map([['↳ body text', 'body'], ['↳ details', 'body'], ['↳ title text', '↳ title']]);
  const child = (name: string): string[] => childTextFailures('planted', [{ name, type: 'TEXT' }], under);
  const sw = { visibleProp: 'on' };
  const checks: readonly (readonly [string, boolean])[] = [
    ['a text one of two members draws is named', variantTextFailures('planted', [member(text('new')), member()], none).some((f) => f.includes("'new' is shown by a variant"))],
    ['a text every member draws is not', variantTextFailures('planted', [member(text('new')), member(text('new'))], none).length === 0],
    ['a listed text every member draws is stale', variantTextFailures('avatar', [member(text('initials'))], none).some((f) => f.includes('every member draws it'))],
    ['a child text with another name is named', child('↳ details').length === 1],
    ['a child text named for its switch is not', child('↳ body text').length === 0 && child('↳ title text').length === 0],
    ['an unused name exception is stale', childTextFailures('progress', [], under).some((f) => f.includes('no longer needs it'))],
    ['swapped axes are named, and an axis on one side only is not', axisOrderFailures('planted', ['a', 'b'], ['b', 'a']).length === 1 && axisOrderFailures('planted', ['a', 'x', 'b'], ['a', 'b']).length === 0],
    ['a box whose children all switch off is found', box({}, text('t', sw), node('n', sw)).join() === 'planted/box'],
    ['an absolute child does not hold the box open', box({}, text('t', sw), node('ring', { absoluteInset: 'x' })).join() === 'planted/box'],
    ['a box with its own switch, or one child that stays, is not', box(sw, text('t', sw)).length === 0 && box({}, text('t', sw), text('u')).length === 0],
    ['a switch inside a box no member draws is named with the box', lostSwitchFailures(
      { id: 'planted', anatomy: { parts: { root: { children: ['cell'] }, cell: { children: ['icon'] }, icon: {} } }, figmaProperties: { booleans: { icon: 'icon' } } } as unknown as ComponentDef, [member()], []).some((f) => f.includes("draws 'cell'"))],
    ['an allowed box that is gone is stale', emptyBoxFailures(new Map(), { 'planted/box': 'planted' }).length === 1],
  ];
  return checks.filter(([, held]) => !held).map(([what]) => `self-check: ${what} — this no longer holds, so the rule cannot fail`);
};

if (isEntry(import.meta.url)) {
  const failures: string[] = selfCheckFailures();
  let sets = 0, children = 0, axes = 0;
  const empty = new Map<string, string[]>();
  for (const id of new Set([VARIANT_SHOWN, VARIANT_PLAIN, CHILD_TEXT_NAMES, PANEL_FIRST].flatMap((l) => Object.keys(l))))
    if (!componentDefs.some((d) => d.id === id)) failures.push(`${id}: is on a list in this gate and is no component — remove its rows`);
  for (const def of componentDefs) {
    if (!def.anatomy || !def.figmaProperties) continue;
    const figmaAxes = def.figmaProperties.variantAxes ?? [];
    if (figmaAxes.length) axes++;
    failures.push(...axisOrderFailures(def.id, Object.keys(def.variants ?? {}), figmaAxes));
    let plans;
    try { plans = figmaAnatomySet(def, { swapTarget: SWAP_TARGET }); } catch (e) { failures.push(`${def.id}: builds no set, so nothing here was read — ${(e as Error).message}`); continue; }
    for (const [at, by] of emptyBoxes(def.id, plans)) empty.set(at, by);
    const parents = expectedParents(def);
    failures.push(...variantTextFailures(def.id, plans, parents));
    const listed = planSetProperties(plans);
    failures.push(...lostSwitchFailures(def, plans, listed));
    if (!listed.length) continue;
    sets++;
    children += listed.filter((p) => p.type !== 'SLOT' && parents.has(p.name)).length;
    failures.push(...orderFailures(def.id, listed, parents, slotSwitches(def)), ...slotNameFailures(def, listed), ...childTextFailures(def.id, listed, parents));
  }
  failures.push(...emptyBoxFailures(empty, EMPTY_BOXES));
  if (axes === 0) failures.push('axis order: no def lists a Figma variant axis, so the rule read nothing');
  if (failures.length) {
    console.error(`❌ lint-property-order: ${failures.length} failure(s) (#5476)`);
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`✓ lint-property-order: ${sets} set(s), ${children} child propert${children === 1 ? 'y' : 'ies'} — each child is named with '${MARK}' and listed under its switch, and the roots run lone texts, groups, then the rest (#5476).`);
  const count = (l: Readonly<Record<string, object>>): number => Object.values(l).reduce((n, v) => n + Object.keys(v).length, 0);
  console.log(`  variant texts: ${count(VARIANT_SHOWN)} marked, ${count(VARIANT_PLAIN)} plain; child texts: ${count(CHILD_TEXT_NAMES)} named by exception; axis order: ${axes} def(s) (#5577)`);
  for (const [at, why] of Object.entries(EMPTY_BOXES)) console.log(`  empty box allowed: ${at} — ${why}`);
}
