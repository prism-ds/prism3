/**
 * AN UNTOUCHED PART WHOSE COMPONENT'S FIXED HEIGHT BECAME A MINIMUM IS NOBODY'S EDIT, AND A RESIZED ONE STILL IS (#6922).
 *
 *   npx tsx apps/plugin/test-size-floor.ts
 *
 * Button's height was fixed to a variable until 12-21, and Pagination item's until 12-22. Since then each hugs above that variable as a minimum.
 * A part of one lists its height once a text or a switch is set on it, so the record of a set built before holds the old binding.
 *
 * THE MODEL. `figmaInstances`, and one thing on top: a part says how each side is sized. It hugs or is fixed as its component is, until
 * somebody drags it or its row stretches it: dragged, that side is fixed and its variable is off.
 *
 * INDEPENDENCE (docs/34): the plan from before is spelled out here (`before`), what was done to a part is a literal, and what must be named is
 * read off the check's own list.
 *
 * Mutations this fails by name:
 *   · `nowFloored` gives nothing → `untouched` on both sets;
 *   · the part's own hug not asked (`=== 'HUG'` in the last line of `nowFloored`) → `filled by hand`;
 *   · its own binding not asked (`!bound(n, k)`) → `bound by hand`;
 *   · the digest not asked (`moved?.some`) → `width filled by hand`, `width filled before`; a digest that can't say taken for a yes → `no digest`;
 *   · the other side, and a fixed one, not asked (`follows`) → `widened by hand`; both of the first and this → `dragged after`, `dragged before`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { BASELINE_KEY } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type PlanNode = { name: string; swapTarget?: string; nestTarget?: string; nestOverrides?: { type: string; value: unknown }[]; children?: PlanNode[] };
type Kid = Node & { children?: Kid[] };
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
const planNodes = (ps: AnatomyPlan[]): PlanNode[] => ps.flatMap((p) => nodesOf(p.root as unknown as PlanNode));
const project = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** The plans as they were before 12-21: the height fixed to the variable that is the minimum now. */
const before = (ps: AnatomyPlan[]): AnatomyPlan[] => (JSON.parse(JSON.stringify(ps)) as AnatomyPlan[]).map((p) => {
  const root = p.root as unknown as { bound: Record<string, string>; counterAxisSizingMode: string };
  const { minHeight, ...rest } = root.bound;
  Object.assign(root, { bound: { ...rest, height: minHeight }, counterAxisSizingMode: 'FIXED' });
  return p;
});

type Side = 'width' | 'height';
const SIDES = { layoutSizingHorizontal: 'width', layoutSizingVertical: 'height' } as Record<string, Side>;
/** How the parts of a set are sized: see the header. */
const sized = (page: Page) => {
  const host = figmaInstances(page);
  return (raw: Node): Node => {
    const n = host(raw);
    if (raw.type !== 'INSTANCE') return n;
    const dragged = new Set<Side>(), filled = new Set<Side>();
    const live = (): Kid | undefined => { const m = raw.mainComponent as { name?: string; parent?: { name?: string } } | undefined; return (page.children.find((s) => s.type === 'COMPONENT_SET' && s.name === m?.parent?.name) as Kid | undefined)?.children?.find((c) => c.name === m!.name); };
    const ofMain = (k: string): string | undefined => { const c = live(); return c && ((c.layoutMode === 'HORIZONTAL') === (SIDES[k] === 'width') ? c.primaryAxisSizingMode : c.counterAxisSizingMode) === 'AUTO' ? 'HUG' : c && 'FIXED'; };
    const fills = (t: Node, side: Side): boolean => { const up = t.parent as Node | undefined; return (up?.layoutMode === 'HORIZONTAL') === (side === 'width') ? t.layoutGrow === 1 : t.layoutAlign === 'STRETCH'; };
    return new Proxy(n, { get: (t, k, r) => {
      // A fill along the row, set or taken off, which the list says nothing of.
      if (k === 'growUnlisted') return (to: number): void => { raw.layoutGrow = to; };
      if (k === 'fillUnlisted') return (side: Side): void => { filled.add(side); };
      if (typeof k === 'string' && k in SIDES) return filled.has(SIDES[k]) ? 'FILL' : dragged.has(SIDES[k]) ? 'FIXED' : fills(t, SIDES[k]) ? 'FILL' : ofMain(k);
      if (k === 'drag') return (side: Side, to: number): void => { delete (t.boundVariables as Record<string, unknown>)[side]; (t.resize as (w: number, h: number) => void)(side === 'width' ? to : t.width as number, side === 'height' ? to : t.height as number); dragged.add(side); };
      if (k === 'getMainComponentAsync') return async () => { const m = await (Reflect.get(t, k, r) as () => Promise<object>)(); return m && new Proxy(m, { get: (d, dk) => (typeof dk === 'string' && dk in SIDES ? ofMain(dk) : Reflect.get(d, dk)) }); };
      return Reflect.get(t, k, r);
    } });
  };
};


const world = async (id: string, part: string, held: boolean) => {
  // At rest, as these sets nest it, with no icon: Button alone has hundreds.
  const now = project(id), nested = project(part).filter((p) => /state=rest/.test(planComponentName(p)) && !/surface=inverse|inset=flush|icon=true/.test(planComponentName(p)));
  const old = before(nested), all = [...now, ...nested, ...old], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...planNodes(all).flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value))])])].filter((c): c is string => !!c && c !== part),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: sized(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(old, api);
  await applyComponentPlan(now, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (page.children.find((n) => n.name === id) as Kid).children!;
  type Data = { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, c: string): void };
  if (!held) for (const m of members as unknown as Data[]) { const { held: _h, ...b } = JSON.parse(m.getSharedPluginData('prism3', BASELINE_KEY)); m.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b)); }
  const check = async (partPlans: AnatomyPlan[]) => { const p = await previewUpdate(host, [{ def: part, plans: partPlans }, { def: id, plans: now }]); return { p, set: p.sets[1]! }; };
  return {
    members, old: () => check(old), now: () => check(nested),
    /** Update file, with today's plans for both. */
    update: async (): Promise<void> => { const targets = [{ def: part, plans: nested }, { def: id, plans: now }]; const r = await applyUpdate(host, api, targets, previewHashOf((await check(nested)).p), {}); if (r.refusedAll) throw new Error(String(r.refusedAll)); },
    componentHeight: (): unknown => { const c = (page.children.find((n) => n.name === part) as Kid).children![0]!; return [Object.keys(c.boundVariables as object).filter((k) => /[hH]eight/.test(k)).join(), c.counterAxisSizingMode].join(); },
    variable: async (): Promise<unknown> => (await api.variables.getLocalVariablesAsync()).find((v: { id: string }) => v.id === 'V:space/0'),
  };
};
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
type Seen = { handEdits: { member: string; path: string }[]; counts: { handEdited: number } };
const names = (s: Seen, m: Kid, end: string): boolean => s.handEdits.some((h) => h.member === m.name && h.path.endsWith(end));

console.log("a component's fixed height that became a minimum (#6922)");
for (const [id, part, at] of [['button-group', 'button', 'save'], ['pagination', 'pagination-item', 'item3']] as const) for (const held of [false, true]) {
  const on = `(${id}, ${held ? 'new' : 'older'} record)`;
  {
    const w = await world(id, part, held), first = await w.old(), was = w.componentHeight();
    await w.update();
    const then = await w.now(), is = w.componentHeight(), listed = (under(w.members.find((m) => under(m, at))!, at)!.overrides as { overriddenFields: string[] }[])[0]?.overriddenFields ?? [];
    ok(was === 'height,FIXED' && is === 'minHeight,AUTO' && listed.includes('height'), `#6922 the case ${on}: the update turned the component's height into a minimum, and the part lists its height (${String(was)} → ${String(is)})`);
    ok(first.set.counts.handEdited === 0 && then.set.counts.handEdited === 0, `#6922 untouched ${on}: nobody's edit before the update or after it (${first.set.counts.handEdited}, ${then.set.counts.handEdited} of ${w.members.length}; ${[...new Set(then.set.handEdits.map((h: { path: string }) => h.path))].join(', ') || 'none'})`);
    // Then somebody does one thing to one part.
    const m = w.members.find((x) => under(x, at))!, p = under(m, at)!;
    (p.drag as (s: Side, to: number) => void)('height', 60);
    const seen = (await w.now()).set;
    ok(names(seen, m, at) && seen.counts.handEdited === 1, `#6922 dragged after ${on}: a part made taller after the update is named, alone (${seen.counts.handEdited})`);
    await w.update();
    ok(p.height === 60 && names((await w.now()).set, m, at), `#6922 dragged after, kept ${on}: and the next update keeps it (${String(p.height)})`);
  }
  {
    const w = await world(id, part, held), m = w.members.find((x) => under(x, at))!, p = under(m, at)!;
    (p.drag as (s: Side, to: number) => void)('height', 60);
    const seen = (await w.old()).set;
    await w.update();
    const then = (await w.now()).set;
    ok(names(seen, m, at) && names(then, m, at) && then.counts.handEdited === 1 && p.height === 60, `#6922 dragged before ${on}: a part resized before the update is named, kept, and still named after it, alone (${seen.counts.handEdited}, ${then.counts.handEdited}, ${String(p.height)})`);
  }
  {
    const w = await world(id, part, held), m = w.members.find((x) => under(x, at))!, p = under(m, at)!;
    (p.growUnlisted as (to: number) => void)(1);
    await w.update();
    const seen = (await w.now()).set;
    ok(names(seen, m, at) && seen.counts.handEdited === 1 && p.layoutGrow === 1, `#6922 width filled before ${on}: a width set to fill before the update is named after it, alone, and still fills (${seen.counts.handEdited}, ${String(p.layoutGrow)})`);
  }
  if (id === 'button-group') {
    // `saveFill` fills by the plan. Taken off by hand, it is an edit; and where the record has no field digest, nobody can say who set it.
    const w = await world(id, part, held), m = w.members.find((x) => under(x, 'saveFill'))!;
    await w.update();
    (under(m, 'saveFill')!.growUnlisted as (to: number) => void)(0);
    const off = (await w.now()).set;
    ok(names(off, m, 'saveFill') && off.counts.handEdited === 1, `#6922 fill taken off ${on}: a button that fills by the plan, made to hug, is named, alone (${off.counts.handEdited})`);
    const v = await world(id, part, held);
    const first = v.members.find((x) => under(x, at))!, fill = v.members.find((x) => under(x, 'saveFill'))!;
    // Taken off after the update, which gives a record that has none its own first (#5389).
    await v.update();
    for (const x of v.members as unknown as Data[]) { const { fields: _f, fv: _v, ...b } = JSON.parse(x.getSharedPluginData('prism3', BASELINE_KEY)); x.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b)); }
    const seen = (await v.now()).set;
    ok(names(seen, fill, 'saveFill') && !names(seen, first, at), `#6922 no digest ${on}: a record that can't say keeps a button that fills, and one that hugs is nobody's edit (${seen.handEdits.map((h: { path: string }) => h.path).join(', ')})`);
  }
  const byHand: [string, (p: Kid, v: unknown) => void][] = [
    ['bound by hand', (p, v) => (p.setBoundVariable as (k: string, v: unknown) => void)('height', v)],
    ['minimum by hand', (p, v) => (p.setBoundVariable as (k: string, v: unknown) => void)('minHeight', v)],
    ['maximum by hand', (p) => { p.maxHeight = 90; }],
    ['widened by hand', (p) => { (p.drag as (s: Side, to: number) => void)('width', 300); }],
    ['width filled by hand', (p) => { (p.growUnlisted as (to: number) => void)(1); }],
    ['filled by hand', (p) => { (p.fillUnlisted as (s: Side) => void)('height'); }],
    ['faded by hand', (p) => { p.opacity = 0.4; }],
  ];
  for (const [what, act] of byHand) {
    const w = await world(id, part, held);
    await w.update();
    const m = w.members.find((x) => under(x, at))!;
    act(under(m, at)!, await w.variable());
    const seen = (await w.now()).set;
    ok(names(seen, m, at) && seen.counts.handEdited === 1, `#6922 ${what} ${on}: named, alone (${seen.counts.handEdited})`);
  }
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
