/**
 * AN UNTOUCHED PART WHOSE RECORD CAN NEVER MATCH AGAIN IS NOBODY'S EDIT, AND A CHANGED ONE STILL IS (#6968).
 *
 *   npx tsx apps/plugin/test-kept-record.ts
 *
 * In a rehearsal every Checkbox row and Radio row read as edited at its control, "no recorded field differs … compared by nodes", though each control
 * was just as its component is. A record from before #3474 holds only a whole hash of a nested part, which moves with the component. An update between
 * 12-11 (#5290) and 12-15 (#5389) that kept such a part wrote that hash on, beside a field digest taken then. So nothing about the part can match it.
 *
 * THE FILE: both rows are built from today's plans and their records rewritten as that update left them. `aged` spells it out.
 *
 * THE HOST is `figmaInstances`, and on top of it what Figma does: a part's component is the live one, its properties include the component's options, a
 * field nobody set on it reads as the component's, and it says how each side is sized. INDEPENDENCE (docs/34): what a person does to a control, and
 * that it must be named alone, are literals here.
 *
 * Mutations this fails by name:
 *   · the part not asked (`plansOwn` always false) → `untouched`, and every edit, no longer alone;
 *   · taken as Prism3's without asking (`plansOwn` always true) → every edit;
 *   · what a plan says that no question covers let pass (`ASKED`, a `part` in `nestOverrides`) → `put back, icon color`, `put back, words inside`; its bindings not asked by
 *     Prism3's definition → `put back, padding`, `another width`; or by the variable's name → `a width the file's component has`; its sizing → `put back, sizing`;
 *     a part hidden with no switch → `put back, shown`; a key of a value it sets → `put back, a key nobody reads`;
 *     its exposure → `taken out of the exposed ones`;
 *   · one question of it left out → the edit it names: the variant → `other variant`; its place → `stretched`, `filled`, `out of the flow`; the component's fields
 *     (`likeMain`) → `faded`, `hidden`, `stroke`, `rebound`, `least width`; its size → `dragged`; its values (`setAsPlanned`) → `typed`; its layers (`inside`) → `recolored inside`; turned → `turned`; its link → `linked`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { causeSink, handEditsOf, previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { BASELINE_KEY, handEditCauses, readBaseline, baselineOf, snapshotMember } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
causeSink.log = () => {};
type P = { name: string; swapTarget?: string; nestTarget?: string; children?: P[] };
type Kid = Node & { children?: Kid[]; id: string; name: string };
type Props = Record<string, { type: string; value: unknown }>;
const nodesOf = (n: P): P[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
const FOLLOWS = new Set(['layoutMode', 'primaryAxisSizingMode', 'counterAxisSizingMode', 'primaryAxisAlignItems', 'counterAxisAlignItems', 'clipsContent', 'itemSpacing', 'paddingTop', 'paddingBottom', 'paddingLeft', 'paddingRight', 'minWidth', 'maxWidth', 'minHeight', 'maxHeight',
  'topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius', 'cornerRadius', 'width', 'height', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight', 'textAutoResize', 'effectStyleId', 'strokesIncludedInLayout', 'layoutWrap', 'counterAxisSpacing']);
const SIDES = { layoutSizingHorizontal: 'width', layoutSizingVertical: 'height' } as Record<string, string>;
const figma = (page: Page) => {
  const host = figmaInstances(page);
  return (raw: Node): Node => {
    const n = host(raw);
    if (raw.type !== 'INSTANCE') return n;
    const main = (): { name?: string; parent?: { name?: string; type?: string } } | undefined => raw.mainComponent as never, mine = new Map<string, unknown>();
    const live = (): Kid | undefined => (page.children.find((s) => s.type === 'COMPONENT_SET' && s.name === main()?.parent?.name) as Kid | undefined)?.children?.find((c) => c.name === main()!.name);
    const how = (k: string): string | undefined => { const c = live(); return c && ((c.layoutMode === 'HORIZONTAL') === (SIDES[k] === 'width') ? c.primaryAxisSizingMode : c.counterAxisSizingMode) === 'AUTO' ? 'HUG' : c && 'FIXED'; };
    return new Proxy(n, {
      get: (t, k, r) => {
        if (k === 'type' || k === 'name' || k === 'parent') return Reflect.get(t, k, r);
        const c = live();
        if (k === 'mine') return (f: string, v: unknown): void => { mine.set(f, v); };
        if (typeof k === 'string' && mine.has(k)) return mine.get(k);
        if (typeof k === 'string' && k in SIDES) return ((t.parent as Node | undefined)?.layoutMode === 'HORIZONTAL') === (SIDES[k] === 'width') ? (t.layoutGrow === 1 ? 'FILL' : how(k)) : (t.layoutAlign === 'STRETCH' ? 'FILL' : how(k));
        if (c && typeof k === 'string' && FOLLOWS.has(k)) return c[k];
        const v = Reflect.get(t, k, r);
        if (c && k === 'componentProperties') return { ...(v as Props), ...Object.fromEntries(main()!.name!.split(', ').map((x) => { const [a, value] = x.split('='); return [a, { type: 'VARIANT', value }]; })) };
        if (c && k === 'getMainComponentAsync') return async () => new Proxy(c, { get: (d, dk) => (typeof dk === 'string' && dk in SIDES ? how(dk) : Reflect.get(d, dk)) });
        return v;
      },
    });
  };
};

const world = async (id: string, part: string, at = 'control', later = false, built: (l: AnatomyPlan[]) => AnatomyPlan[] = (l) => l, wants?: (part: any) => void /* eslint-disable-line @typescript-eslint/no-explicit-any */) => {
  const nested = plansOf(part), plans = plansOf(id).map((p) => { if (!wants) return p; const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of nodesOf(q.root as unknown as P)) if (n.name === at) wants(n); return q; }), all = [...nested, ...plans], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...all.flatMap((p) => nodesOf(p.root as unknown as P)).flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && c !== part),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figma(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(nested, api);
  await applyComponentPlan(built(plans), api);
  const sets = (): Kid[] => page.children.filter((n) => n.type === 'COMPONENT_SET') as Kid[];
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? sets() : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = sets().find((s) => s.name === id)!.children!;
  /** The record as that update left it: another whole hash for the control, the digest of the control as it stands, and no hash of its own. */
  const aged = (held = false): void => { for (const m of members as any[]) {
    const b = JSON.parse(m.getSharedPluginData('prism3', BASELINE_KEY)), p = Object.keys(b.nodes).find((x) => x.endsWith(`/${at}`));
    if (!p) continue;
    b.nodes[p] = '0ld0ld00';
    for (const k of ['own', 'inst', 'tint', 'art']) delete b[k]?.[p];
    if (!held) for (const k of ['held', 'ink', 'words']) delete b[k];
    m.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b));
  } };
  // Another gap on the row, for an update to write.
  const next = later ? (JSON.parse(JSON.stringify(plans)) as AnatomyPlan[]) : plans;
  if (later) for (const p of next) for (const n of nodesOf(p.root as unknown as P) as (P & { bound?: Record<string, string> })[]) if (n.bound?.itemSpacing) n.bound.itemSpacing = 'space/0';
  const targets = [{ def: id, plans: next }];
  return { api, members, aged, component: (c: Kid): Kid => { const m = c.mainComponent as { name: string; parent: { name: string } }; return sets().find((x) => x.name === m.parent.name)!.children!.find((x) => x.name === m.name)!; }, check: async () => (await previewUpdate(host, targets)).sets[0]!, after: () => handEditsOf(host, targets[0]!), update: async () => applyUpdate(host, api, targets, previewHashOf(await previewUpdate(host, targets)), {}) };
};
type W = Awaited<ReturnType<typeof world>>;
type Seen = { handEdits: { member: string; path: string }[]; counts: { handEdited: number } };
const alone = (s: Seen, m: Kid): boolean => s.counts.handEdited === 1 && s.handEdits.length === 1 && s.handEdits[0]!.member === m.name && s.handEdits[0]!.path.endsWith('control');
const said = (s: Seen): string => `${s.counts.handEdited}; ${[...new Set(s.handEdits.map((h) => h.path))].join() || 'none'}`;
const set = (c: Kid, k: string, v: unknown): void => (c.mine as (k: string, v: unknown) => void)(k, v);
const EDITS: [string, (c: Kid) => void][] = [
  ['faded', (c) => { c.opacity = 0.4; }],
  ['hidden', (c) => { c.visible = false; }],
  ['stroke', (c) => { c.strokes = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1 }]; }],
  ['rebound', (c) => { (c.boundVariables as Record<string, unknown>).width = { type: 'VARIABLE_ALIAS', id: 'V:space/0' }; }],
  ['least width', (c) => { set(c, 'minWidth', 40); }],
  ['dragged', (c) => { set(c, 'width', Number(c.width) + 6); }],
  ['stretched', (c) => { c.layoutAlign = 'STRETCH'; }],
  ['filled', (c) => { c.layoutGrow = 1; }],
  ['out of the flow', (c) => { set(c, 'layoutPositioning', 'ABSOLUTE'); }],
  ['taken out of the exposed ones', (c) => { c.isExposedInstance = false; }],
  ['turned', (c) => { set(c, 'rotation', 45); }],
  ['linked', (c) => { set(c, 'componentPropertyReferences', { visible: 'mine#1:1' }); }],
  ['recolored inside', (c) => { for (const v of (c.findAll as (f: (x: Node) => boolean) => Node[])((x) => x.type === 'VECTOR')) v.fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1 }]; }],
];

console.log('a nested part whose record can never match (#6968)');
for (const [id, part] of [['checkbox-row', 'checkbox-control'], ['radio-row', 'radio-control']] as const) {
  {
    const w = await world(id, part), first = await w.check();
    w.aged();
    const m = w.members[0]!, [c, ...more] = handEditCauses(readBaseline(m)!, baselineOf(await snapshotMember(m)));
    ok(first.counts.handEdited === 0 && c?.via === 'nodes' && c.fields?.length === 0 && c.path.endsWith('controlCell/control') && !more.length, `#6968 log's record (${id}): the record differs at the control alone, by its whole hash, with no field that differs (${c?.path} ${c?.via} ${JSON.stringify(c?.fields)})`);
    const seen = await w.check(), later = await w.after();
    ok(seen.counts.handEdited === 0 && later?.edited === 0, `#6968 untouched (${id}): none of ${w.members.length} reads as edited, in the check or in the count after load (${seen.counts.handEdited}, ${later?.edited})`);
  }
  {
    // Built with the other control in one, which reads as a swap does in Figma: every field is that variant's own. The stand-in's swap leaves some behind.
    const w = await world(id, part, 'control', false, (l) => l.map((p, i) => { if (i !== 1) return p; const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of nodesOf(q.root as unknown as P) as (P & { nestVariant?: Record<string, string> })[]) if (n.name === 'control') n.nestVariant!.selection = 'checked'; return q; }));
    w.aged();
    const seen = await w.check();
    ok(alone(seen, w.members[1]!), `#6968 other variant (${id}): a control swapped for its other variant is named, alone (${said(seen)})`);
  }
  await Promise.all(EDITS.map(async ([what, act]) => {
    const w = await world(id, part), m = w.members[1]!;
    w.aged();
    act(under(m, 'control')!);
    const seen = await w.check(), later = await w.after();
    ok(alone(seen, m) && later?.edited === 1, `#6968 ${what} (${id}): a control ${what} by hand is named, alone (${seen.counts.handEdited}, ${later?.edited}; ${[...new Set(seen.handEdits.map((h) => h.path))].join() || 'none'})`);
  }));
}
// A part with a value of its own: Pagination's numbers, which the plan sets. `held`: a record an update since #6900 has written on.
for (const held of [false, true]) {
  const w = await world('pagination', 'pagination-item', 'item3'), m = w.members.find((x) => under(x, 'item3'))!, part = under(m, 'item3')!, k = Object.keys(part.componentProperties as Props).find((x) => x.startsWith('label'))!;
  w.aged(held);
  const calm = await w.check();
  (part.setProperties as (p: object) => void)({ [k]: '40' });
  const seen = await w.check();
  ok(calm.counts.handEdited === 0 && seen.counts.handEdited === 1 && seen.handEdits.length === 1 && seen.handEdits[0]!.path.endsWith('item3'), `#6968 typed (${held ? 'newer' : 'older'} record): a number the plan sets is nobody's edit, and one typed over it is named, alone (${calm.counts.handEdited}, ${seen.counts.handEdited})`);
}
// What the plan wants on the part and its component doesn't have, put back to the component's own by a person (review of #7016). Made-up plans on the row's
// control: real ones do each of these to a part of Counter, Dialog, Slider, Banner, Password field or a field's label. Nobody can tell the untouched ones apart
// from it here, so those stay named as they were.
type Any = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- a plan's part, a field at a time
const vectors = (c: Kid): Node[] => (c.findAll as (f: (x: Node) => boolean) => Node[])((x) => x.type === 'VECTOR');
const BACK: [string, (part: Any) => void, (c: Kid, comp: Kid) => void, (c: Kid) => unknown][] = [
  ['icon color', (p) => { p.descendantFills = 'color/icon/danger'; }, (c) => { for (const v of vectors(c)) v.fills = []; }, (c) => vectors(c).map((v) => (v.fills as unknown[]).length)],
  ['padding', (p) => { p.bound = { ...p.bound, paddingTop: 'space/0' }; }, (c) => { delete (c.boundVariables as Any).paddingTop; }, (c) => !!(c.boundVariables as Any).paddingTop],
  ['another width', (p) => { p.bound = { ...p.bound, width: 'space/0' }; }, (c, comp) => { (c.boundVariables as Any).width = (comp.boundVariables as Any).width; }, (c) => (c.boundVariables as Any).width.id],
  // Prism3's component binds what the plan does, and the file's own one doesn't.
  ['a width the file\'s component has', () => {}, (c, comp) => { for (const x of [comp, c]) (x.boundVariables as Any).width = { type: 'VARIABLE_ALIAS', id: 'V:space/0' }; }, (c) => (c.boundVariables as Any).width.id],
  ['words inside', (p) => { p.nestOverrides = [{ part: 'glyph', property: 'label', type: 'TEXT', value: 'Mine' }]; }, () => {}, () => 'as its component'],
  ['shown', (p) => { p.visible = false; }, (c) => { c.visible = true; }, (c) => c.visible],
  ['a key nobody reads', (p) => { p.nestOverrides = [{ property: 'label', type: 'TEXT', value: 'Mine', later: true }]; }, () => {}, () => 'as its component'],
  ['sizing', (p) => { p.instanceSizing = { primaryAxisSizingMode: 'AUTO' }; }, (c, comp) => { set(c, 'primaryAxisSizingMode', comp.primaryAxisSizingMode); }, (c) => c.primaryAxisSizingMode],
];
await Promise.all(BACK.map(async ([what, wants, back, is]) => {
  const w = await world('checkbox-row', 'checkbox-control', 'control', true, undefined, wants), m = w.members[1]!, c = under(m, 'control')!;
  w.aged();
  back(c, w.component(c));
  const mine = JSON.stringify(is(c)), seen = await w.check(), later = await w.after();
  // The count after load has no variable names, so it can't tell the file's own component from Prism3's.
  const counted = what.includes('file') || later?.edited === seen.counts.handEdited;
  await w.update();
  ok(counted && seen.handEdits.some((h) => h.member === m.name && h.path.endsWith('control')) && JSON.stringify(is(c)) === mine, `#6968 put back, ${what}: a control given its component's own where the plan wants another is named, and kept (${said(seen)}, ${later?.edited}; ${mine} → ${JSON.stringify(is(c))})`);
}));
{
  // An update that writes both: the edit is kept and still named, and the rest are recorded afresh.
  const w = await world('checkbox-row', 'checkbox-control', 'control', true), m = w.members[1]!;
  w.aged();
  under(m, 'control')!.opacity = 0.4;
  const r = await w.update(), seen = await w.check(), rest = readBaseline(w.members[0]!)!, p = Object.keys(rest.nodes).find((x) => x.endsWith('control'))!;
  ok(r.outcomes[0]!.updated.length === w.members.length && under(m, 'control')!.opacity === 0.4 && alone(seen, m) && rest.inst?.[p] !== undefined, `#6968 kept: an update keeps a faded control and still names it, and gives the untouched ones a record that can match (${r.outcomes[0]!.updated.length} updated; ${seen.counts.handEdited})`);
}
// #7025: "expose properties" turned off, under this record, in an update that writes the row. Mutation: the `keptIds` line dropped from the exposure write (`write-components.ts`) → all three.
for (const [id, part] of [['checkbox-row', 'checkbox-control'], ['radio-row', 'radio-control'], ['switch-row', 'switch-control']] as const) {
  const w = await world(id, part, 'control', true), m = w.members[1]!, on = (x: Kid): unknown => under(x, 'control')!.isExposedInstance;
  w.aged();
  under(m, 'control')!.isExposedInstance = false;
  const seen = await w.check(), r = await w.update(), after = await w.check();
  ok(alone(seen, m) && r.outcomes[0]!.updated.length === w.members.length && on(m) === false && w.members.every((x) => x === m || on(x) === true) && alone(after, m), `#7025 exposed off (${id}): named, kept by the update, and named after it, alone (${said(seen)}; ${r.outcomes[0]!.updated.length} updated; ${String(on(m))}; ${said(after)})`);
}
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
