/**
 * lint-property-order — a component set's properties panel reads as a tree (#5476, owner decisions Q5476.1–.5 A).
 *
 * Figma lists a set's properties in the order they were created, and has no call to reorder them, so the order the
 * projector creates them in (`planSetProperties`) is the order a designer reads. A property a switch shows or hides
 * belongs under that switch: the panel reads `header`, then `↳ title`, `↳ title text`, `↳ close`. Three things are
 * held, per def, and each failure names the def and the property:
 *
 *  ── prefix ──  a property whose node a BOOLEAN shows or hides is that boolean's CHILD, and its panel name starts with
 *     `↳ ` (one prefix at any depth, Q5476.4 A). A property no switch governs is a ROOT and carries no `↳ `, except a
 *     swap: a swap whose presence a variant axis decides keeps the `↳ ` it has always had (Q5476.2 A), and the texts in
 *     `VARIANT_SHOWN`, which a variant shows (#5577, owner decision A): each of those must be marked.
 *  ── grouped ──  each child is listed after its parent, and a parent's children and their own children follow it
 *     with nothing else between (a group is contiguous).
 *  ── roots ──  the roots run in three bands (Q5476.3 A): a TEXT with no children first, then each switch with
 *     children (its group), then the rest.
 *  ── slot switch ──  a switch that shows a native slot is the last property before the slots (#5577), so the slot,
 *     which Figma lists last, sits under it.
 *  ── slot name ──  a slot a switch shows is listed as `↳ <part>`, and any other slot as its part's plain name (#5577).
 *
 * INDEPENDENCE (docs/34-gate-independence.md). EXPECTED, the parent of each property, is read off the def as authored:
 * its `anatomy.parts` tree (`children`) and its `figmaProperties` entries (`part`, `also`). The projector reads its
 * parents off the node tree it BUILDS (`propertyParents` in `anatomy-figma.ts`), a different structure, after variant
 * pruning, `presentWhen` and nesting have run. SUBJECT is the projected list `planSetProperties` returns. A projector
 * that lost its grouping, or a def that dropped a `↳ `, fails here by name. Slots are left out of the order: Figma
 * places a slot's property where it creates the slot's node. Their names are held.
 *
 * Owner rule on existing files (Q5476.5 A): an update renames a property in place (its `property-rename` entry in
 * `component-renames.ts`) and never deletes and re-adds one to move it, so an existing set keeps its order; this gate
 * holds what a fresh build creates.
 *
 * Run: `npx tsx packages/engine/lint-property-order.ts`
 */
import { componentDefs } from './components/index';
import { figmaAnatomySet, planSetProperties } from './anatomy-figma';
import { isEntry } from './entry-point';
import { booleanFigmaName, booleanPartsOf, swapFigmaName, swapPart, textFigmaName, type ComponentDef } from './component-schema';

const SWAP_TARGET = 'placeholder';
const MARK = '↳ ';

/** The texts a VARIANT shows that take the `↳ ` (#5577, owner decision A, 2026-12-21), typed from the decision and not
 *  read off a def. A text a variant shows that is not listed here stays a plain root until the owner decides it. */
const VARIANT_SHOWN: Readonly<Record<string, readonly string[]>> = {
  textarea: ['↳ count'],
  slider: ['↳ value text', '↳ range text'],
  'pagination-item': ['↳ previous label', '↳ next label'],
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
  const roots = props.filter((p) => parentOf(p.name) === undefined);
  for (let i = 1; i < roots.length; i++)
    if (band(roots[i]) < band(roots[i - 1])) bad.push(`${id}: '${roots[i].name}' is listed after '${roots[i - 1].name}' — lone texts come first, then the switches with children, then the rest`);
  const tail = props.slice(props.length - slotGates.length).map((p) => p.name);
  for (const g of slotGates) if (names.has(g) && !tail.includes(g)) bad.push(`${id}: '${g}' shows a slot but is not the last switch — '${props[props.length - 1].name}' sits between it and the slot`);
  return bad;
};

if (isEntry(import.meta.url)) {
  const failures: string[] = [];
  let sets = 0, children = 0;
  for (const def of componentDefs) {
    if (!def.anatomy || !def.figmaProperties) continue;
    let plans;
    try { plans = figmaAnatomySet(def, { swapTarget: SWAP_TARGET }); } catch { continue; }
    const listed = planSetProperties(plans);
    if (!listed.length) continue;
    sets++;
    const parents = expectedParents(def);
    children += listed.filter((p) => p.type !== 'SLOT' && parents.has(p.name)).length;
    failures.push(...orderFailures(def.id, listed, parents, slotSwitches(def)), ...slotNameFailures(def, listed));
  }
  if (failures.length) {
    console.error(`❌ lint-property-order: ${failures.length} failure(s) (#5476)`);
    for (const f of failures) console.error(`  ${f}`);
    process.exit(1);
  }
  console.log(`✓ lint-property-order: ${sets} set(s), ${children} child propert${children === 1 ? 'y' : 'ies'} — each child is named with '${MARK}' and listed under its switch, and the roots run lone texts, groups, then the rest (#5476).`);
}
