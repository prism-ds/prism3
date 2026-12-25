/**
 * WHICH OF TWO PROPERTIES OF ONE NAME IS PRISM3'S (#5930).
 *
 * The build finds a component property by its name, and a designer can give their own the same one. A set from before the
 * record of what Prism3 made (#5895) can't be asked, so the set's own layers are: Prism3's property is the one Prism3's own
 * layers point at. A layer is Prism3's where it stands at a part's place in the plan, or, on a variant whose layers are
 * older, where it is the first of that part's name. Where a designer's layer stands right beside it under the same name, it is
 * the one on the property the other variants' layers use.
 *
 * Where the set has a record, a key it holds alone wins. Where nothing tells them apart, the first of them does.
 *
 * A second SLOT property can also be Prism3's own: a slot made on a variant already in the set gets a property of its own,
 * which the build then merges (#2417). One of Prism3's slot layers always points at that, so only such a property is
 * `leftover`, or one the record names that no layer uses: what's left when Figma refuses its delete. Any other is
 * somebody's, `theirs`, and stays.
 *
 * Reads only, off host nodes or a check's snapshot of them. The executor asks before its first write: an update can make every
 * slot layer again, each on a new property, and the one the placed instances hold their content under would then have no link.
 */
import { coordKey } from '@prism3/engine';
import { layerPart, planComponentName, type AnatomyPlan } from '@prism3/engine/components';

export type LinkNode = { readonly name?: unknown; readonly type?: unknown; readonly children?: unknown; readonly componentPropertyReferences?: unknown };
type Wanted = { readonly name: string; readonly type: string; readonly layer?: string };
type Defs = Readonly<Record<string, { readonly type?: string }>>;
export type Twins = { own: string; leftover: string[]; theirs: string[] };
type Part = { readonly trail: readonly string[]; readonly field: string; readonly prop: string };

export const bareName = (key: string): string => key.replace(/#[^#]*$/, '');
const kids = (n: LinkNode): readonly LinkNode[] => (n.type === 'INSTANCE' ? [] : ((n.children ?? []) as readonly LinkNode[]));
const linksOf = (n: LinkNode): Record<string, string> => (n.componentPropertyReferences ?? {}) as Record<string, string>;

/** Every part of a plan that a property drives: its place, the field, the property. */
const partsOf = (n: AnatomyPlan['root'], trail: readonly string[] = []): Part[] => [
  ...(n.propertyRef ? [{ trail, field: n.propertyRef.field, prop: n.propertyRef.prop }] : []),
  ...(n.visibleProp ? [{ trail, field: 'visible', prop: n.visibleProp }] : []),
  ...(n.type === 'CONTENT_SLOT' ? [{ trail, field: 'slotContentId', prop: n.slotProp ?? n.name }] : []),
  ...n.children.flatMap((c) => partsOf(c, [...trail, c.name])),
];
const first = (n: LinkNode, part: string): LinkNode | undefined => {
  for (const c of kids(n)) { const hit = layerPart(c) === part ? c : first(c, part); if (hit) return hit; }
  return undefined;
};
/** The layers that could be the one at a part's place: one, or the layers of its name side by side there. */
const layersAt = (member: LinkNode, trail: readonly string[]): LinkNode[] => {
  let n: LinkNode | undefined = member;
  for (const part of trail.slice(0, -1)) n = n && kids(n).find((c) => layerPart(c) === part);
  const last = trail[trail.length - 1], here = n ? kids(n).filter((c) => layerPart(c) === last) : [];
  if (here.length) return here;
  const hit = first(member, last);
  return hit ? [hit] : [];
};

/** The places on a variant that `prop` drives: the layers that could stand at each (`layersAt`), and the field. */
export const ownLayers = (plans: readonly AnatomyPlan[]): ((member: LinkNode, name: string, prop: string) => { nodes: LinkNode[]; field: string }[]) => {
  const byMember = new Map(plans.map((p) => [coordKey(planComponentName(p)), p.root] as const));
  // A variant the plans don't have (one kept, or under an older name) is read by every part's name.
  let any: Part[] | undefined;
  return (member, name, prop) => {
    const root = byMember.get(coordKey(name));
    const parts = root ? partsOf(root) : (any ??= [...new Map(plans.flatMap((p) => partsOf(p.root)).map((x) => [`${x.trail[x.trail.length - 1]}|${x.field}|${x.prop}`, x] as const)).values()]);
    return parts.filter((x) => x.prop === prop && x.trail.length).map((x) => ({ nodes: layersAt(member, x.trail), field: x.field }));
  };
};

/** The keys a wanted property could be: its type and its name, then, for a slot, its layer's name (#5577). */
export const keysFor = (defs: Defs, w: Wanted): string[] => {
  const named = (name: string): string[] => Object.keys(defs).filter((k) => defs[k].type === w.type && bareName(k) === name);
  return [...named(w.name), ...(w.type === 'SLOT' && w.layer && w.layer !== w.name ? named(w.layer) : [])];
};

/** Every link on a set's layers, by the key it points at. */
export const linkCounts = (roots: readonly LinkNode[]): Map<string, number> => {
  const n = new Map<string, number>();
  const walk = (x: LinkNode): void => { for (const k of Object.values(linksOf(x))) n.set(k, (n.get(k) ?? 0) + 1); kids(x).forEach(walk); };
  roots.forEach(walk);
  return n;
};

/** Each wanted property the set holds two or more of, sorted out; empty, with no layer read, where it holds one of each.
 *  `made` is the set's record. `settled`: whether no run was left unfinished, so that a slot
 *  property the record lacks isn't a leftover. */
export const twinsOn = (members: readonly { name: string; root: LinkNode }[], defs: Defs, wanted: readonly Wanted[], plans: readonly AnatomyPlan[], made: readonly string[] | null | undefined, settled: () => boolean): Map<string, Twins> => {
  const out = new Map<string, Twins>();
  let all: Map<string, number> | undefined, own: ReturnType<typeof ownLayers> | undefined;
  for (const w of wanted) {
    const keys = keysFor(defs, w);
    if (keys.length < 2) continue;
    own ??= ownLayers(plans);
    all ??= linkCounts(members.map((m) => m.root));
    const mine = new Map<string, number>();
    const add = (k: string | undefined): void => { if (k) mine.set(k, (mine.get(k) ?? 0) + 1); };
    const at = members.flatMap((m) => own!(m.root, m.name, w.name).map((x) => x.nodes.map((n) => linksOf(n)[x.field])));
    for (const x of at) if (x.length === 1) add(x[0]);
    // Two of one name side by side: read once the places with one layer have said which property is usual.
    const usual = new Map(mine);
    for (const x of at) if (x.length > 1) add(x.reduce((a, b) => ((usual.get(b) ?? 0) > (usual.get(a) ?? 0) ? b : a)));
    const recorded = keys.filter((k) => made?.includes(k));
    const best = (recorded.length ? recorded : keys).reduce((a, b) => ((mine.get(b) ?? 0) > (mine.get(a) ?? 0) ? b : a));
    const rest = keys.filter((k) => k !== best);
    const leftover = rest.filter((k) => w.type === 'SLOT' && (all!.get(k) ? mine.get(k) === all!.get(k) && (!made || !settled() || made.includes(k)) : !!made?.includes(k)));
    out.set(w.name, { own: best, leftover, theirs: rest.filter((k) => !leftover.includes(k)) });
  }
  return out;
};
