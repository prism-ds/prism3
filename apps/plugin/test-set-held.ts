/**
 * WHAT A PERSON SETS ON A PART OF A SET IS KEPT, WHATEVER FIGMA LISTS (#6900): a number typed on a step in the Steps set, its line
 * turned back on, and the same on the parts of every set that has a slot.
 *
 *   npx tsx apps/plugin/test-set-held.ts
 *
 * THE MODEL. In Figma the update saw the typed number (it put it back) and the check didn't. `InstanceNode.overrides` is the only
 * thing the check read that the update doesn't, so there the list doesn't name the instance's `componentProperties`. What it says instead isn't measured,
 * so each arm runs on both answers it could give: the text layer's `characters` (`text`), and nothing (`none`). `listed` is
 * the stand-in's own answer up to now, on which `main` passed.
 *
 * INDEPENDENCE (docs/34): what is typed and what must be kept are literals here, read off the shim's nodes, never off the record.
 *
 * Mutations this fails by name:
 *   · `heldDiffers` dropped from `hashDiffers` → `steps/typed`, `every slot`;
 *   · the `heldDoubt` pass dropped from `editsOn` → `older/typed`, `older/line on`;
 *   · `setAsPlanned` not asked → `older/nested changed`;
 *   · a kept edit recorded as built (`finishUpdated`) → `older/still an edit`, `steps/still an edit`;
 *   · `shownInside` or `look` left out → `slot/look`, `slot/inside`;
 *   · `asRead` taking what is set off the list again → `during`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { BASELINE_KEY, snapshotMember, writeBaseline } from './src/member-baseline';
import { asRead, changedSince } from './src/run-edits';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
type PlanNode = { name: string; type: string; swapTarget?: string; nestTarget?: string; nestOverrides?: { type: string; property: string; value: unknown }[]; children?: PlanNode[] };
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
type Lists = 'text' | 'none' | 'listed' | 'empty';
const NS = 'prism3';

/** What the list says of a set property: see the header. Everything else it lists stays. */
const wrap = (page: Page, lists: Lists) => {
  const host = figmaInstances(page);
  return (raw: Node): Node => {
    const n = host(raw);
    if (raw.type !== 'INSTANCE' || lists === 'listed') return n;
    return new Proxy(n, { get: (t, k, r) => {
      const v = Reflect.get(t, k, r);
      if (k !== 'overrides') return v;
      if (lists === 'empty') return [];
      return (v as { id: string; overriddenFields: string[] }[]).flatMap((o) => {
        const rest = o.overriddenFields.filter((f) => f !== 'componentProperties');
        return [...(rest.length ? [{ id: o.id, overriddenFields: rest }] : []), ...(lists === 'text' && rest.length < o.overriddenFields.length ? [{ id: `I${o.id};1:1`, overriddenFields: ['characters'] }] : [])];
      });
    } });
  };
};
const world = async (id: string, lists: Lists, later: AnatomyPlan[] = [], only?: number) => {
  const page: Page = { children: [] };
  const plans = project(defOf(id)).slice(0, only);
  const nests = [...new Set(plans.flatMap((p) => nodesOf(p.root as unknown as PlanNode)).map((n) => n.nestTarget).filter((x): x is string => !!x))].map((x) => x.split('/')[0]!).filter((x, i, a) => a.indexOf(x) === i && !!defOf(x) && x !== id && x !== 'icon');
  const parts = nests.map((x) => project(defOf(x)));
  const all = [...plans, ...later, ...parts.flat()], nodes = all.flatMap((p) => nodesOf(p.root as unknown as PlanNode));
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && !nests.includes(c)),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: wrap(page, lists),
  }) as any;
  for (const p of parts) await applyComponentPlan(p, api);
  await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = page.children.find((n) => n.name === id || (n.type === 'COMPONENT' && String(n.name).startsWith(`${id}/`))) as Kid;
  const members = (): Kid[] => (set.type === 'COMPONENT_SET' ? set.children! : [set]);
  const check = async (next: AnatomyPlan[] = plans) => (await previewUpdate(host, [{ def: id, plans: next }])).sets[0]!;
  const update = async (next: AnatomyPlan[], handEdits?: 'overwrite') => {
    const targets = [{ def: id, plans: next }];
    return applyUpdate(host, api, targets, previewHashOf(await previewUpdate(host, targets)), handEdits ? { choices: { handEdits } } : {});
  };
  /** As a build from before #6900 left it: no record says what is set on a part by value. */
  const age = (): void => { for (const m of members()) { const d = m as unknown as { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, c: string): void }; const { held: _h, ...b } = JSON.parse(d.getSharedPluginData(NS, BASELINE_KEY)); d.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(b)); } };
  return { page, plans, members, check, update, age };
};
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
const keyOf = (n: Kid, prop: string): string => Object.keys(n.componentProperties as Props).find((k) => k.split('#')[0] === prop)!;
const read = (n: Kid, prop: string): unknown => (n.componentProperties as Props)[keyOf(n, prop)]?.value;
const put = (n: Kid, prop: string, v: unknown): void => (n.setProperties as (p: object) => void)({ [keyOf(n, prop)]: v });
const LATER = project({ ...defOf('steps'), tokens: { ...defOf('steps').tokens, 'size.medium.gap': 'space.200', 'size.small.gap': 'space.200' } });
const named = (p: { handEdits: { member: string; path: string }[] }, m: Kid, end: string): boolean => p.handEdits.some((h) => h.member === m.name && h.path.endsWith(end));

console.log('what a person sets on a part of a set is kept, whatever Figma lists (#6900)');
for (const lists of ['text', 'none', 'listed'] as const) for (const older of [false, true]) {
  const at = `${older ? 'older' : 'steps'}`, on = `(${lists})`;
  const w = await world('steps', lists, LATER);
  if (older) w.age();
  const clean = await w.check();
  ok(clean.counts.current === 4 && clean.counts.handEdited === 0, `#6900 ${at}/nobody's edit ${on}: a set nobody touched reads current (${JSON.stringify(clean.counts)})`);
  const [typed, line] = w.members();
  put(under(typed, 'step2')!, 'number', '20');
  put(under(line, 'step3')!, 'connector', true);
  const seen = await w.check();
  ok(named(seen, typed, 'step2'), `#6900 ${at}/typed ${on}: a number typed on a step in the set is counted and named (${JSON.stringify(seen.counts)}; ${JSON.stringify(seen.handEdits).slice(0, 160)})`);
  ok(named(seen, line, 'step3'), `#6900 ${at}/line on ${on}: the last line turned back on, its component's default, is named too`);
  await w.update(LATER);
  ok(read(under(typed, 'step2')!, 'number') === '20' && read(under(line, 'step3')!, 'connector') === true, `#6900 ${at}/kept ${on}: an update keeps both (${String(read(under(typed, 'step2')!, 'number'))}, ${String(read(under(line, 'step3')!, 'connector'))})`);
  const next = await w.check(LATER);
  ok(next.counts.handEdited === 2 && named(next, typed, 'step2') && named(next, line, 'step3'), `#6900 ${at}/still an edit ${on}: the next check still names both, and only those (${JSON.stringify(next.counts)})`);
  put(under(typed, 'step2')!, 'number', '2');
  const back = await w.check(LATER);
  ok(!named(back, typed, 'step2') && named(back, line, 'step3'), `#6900 ${at}/undone ${on}: the number put back by hand is no edit any more`);
  await w.update(LATER, 'overwrite');
  ok(read(under(line, 'step3')!, 'connector') === false, `#6900 ${at}/overwrite ${on}: Overwrite puts the line back off`);
}

/* ── a record from before, and a nested set that changed since ─────────────────────────────────────────── */
{
  const w = await world('steps', 'text', LATER);
  w.age();
  const item = w.page.children.find((n) => n.name === 'step-item') as unknown as { addComponentProperty(n: string, t: string, d: unknown): string };
  item.addComponentProperty('extra', 'BOOLEAN', true);
  const r = await w.check();
  ok(r.counts.handEdited === 0, `#6900 older/nested changed: a switch the nested set gained since is nobody's edit, where the values are the plan's (${JSON.stringify(r.counts)})`);
  put(under(w.members()[0], 'step1')!, 'number', '10');
  const e = await w.check();
  ok(e.counts.handEdited === 1 && named(e, w.members()[0], 'step1'), `#6900 older/nested changed, typed: and a typed number still is (${JSON.stringify(e.counts)})`);
}

/** The stand-in answers a part's component with its name alone. Here it is the live one, as Figma gives it, and the variant is recorded over it. */
const liveMain = async (w: { page: Page }, m: Kid, part: string): Promise<Kid> => {
  const step = under(m, part)!, of = await (step.getMainComponentAsync as () => Promise<Kid>)();
  const main = (w.page.children.find((n) => n.name === 'step-item') as Kid).children!.find((c) => c.name === of.name)!;
  Object.defineProperty(step, 'getMainComponentAsync', { configurable: true, value: async () => main });
  await writeBaseline(m);
  return main;
};
/* ── what else is set on a part in a slot, where the list says nothing ─────────────────────────────────── */
for (const older of [false, true]) {
  const w = await world('steps', 'empty');
  const m = w.members()[0];
  await liveMain(w, m, 'step1');
  if (older) w.age();
  const before = await w.check();
  under(m, 'step1')!.opacity = 0.4;
  const r = await w.check();
  ok(before.counts.handEdited === 0 && named(r, m, 'step1'), `#6900 slot/look (${older ? 'older' : 'new'}): a step faded by hand is named (${JSON.stringify(r.counts)})`);
}
{
  // The stand-in gives an instance no layers, so the step gets its component's here, as Figma shows them: each reads its twin live.
  const w = await world('steps', 'none');
  const m = w.members()[0], step = under(m, 'step1')!, main = await liveMain(w, m, 'step1');
  const own = new Map<unknown, Record<string, unknown>>();
  const twin = (x: Kid): Kid => new Proxy(x, { get: (t, k) => { const mine = own.get(t); return mine && k in mine ? mine[k as string] : k === 'children' ? t.children?.map(twin) : k === 'id' ? `I${String(step.id)};${String(t.id)}` : Reflect.get(t, k); } });
  Object.defineProperty(step, 'children', { configurable: true, get: () => main.children!.map(twin) });
  await writeBaseline(m);
  const before = await w.check();
  const layer = main.children![0];
  own.set(layer, { opacity: 0.2 });
  const r = await w.check();
  ok(!named(before, m, 'step1') && named(r, m, 'step1'), `#6900 slot/inside: a layer inside a step faded by hand is named, and an untouched one isn't (${before.counts.handEdited}, ${r.counts.handEdited})`);
  main.opacity = 0.9; layer.visible = false;
  own.clear();
  const nested = await w.check();
  ok(nested.counts.handEdited === 0, `#6900 slot/nested set redrawn: what the component itself changed is nobody's edit (${JSON.stringify(nested.counts)})`);
}

/* ── typed while an update runs ─────────────────────────────────────────────────────────────────────────── */
{
  const w = await world('steps', 'none'), m = w.members()[0];
  const was = asRead(String(m.name), await snapshotMember(m));
  const same = changedSince(was, await snapshotMember(m), new Map());
  put(under(m, 'step2')!, 'number', '20');
  const now = changedSince(was, await snapshotMember(m), new Map());
  ok(same === null && !!now && [...now.changed].some((p) => p.endsWith('step2')), `#6900 during: a number typed between the run's check and its write is seen (${JSON.stringify([...(now?.changed ?? [])])})`);
}

/* ── every set with a slot that holds components ────────────────────────────────────────────────────────── */
{
  const slotted = componentDefs.flatMap((d) => {
    let p: AnatomyPlan[] = [];
    try { p = project(d); } catch { return []; }
    const slots = p[0] ? nodesOf(p[0].root as unknown as PlanNode).filter((n) => n.type === 'CONTENT_SLOT') : [];
    const items = slots.flatMap((s) => nodesOf(s).filter((n) => n.type === 'NESTED_INSTANCE' && n.nestTarget));
    return items.length ? [{ id: d.id, item: items[0].name }] : [];
  });
  const missed: string[] = [], falsely: string[] = [], none: string[] = [];
  let sets = 0;
  for (const { id, item } of slotted) for (const lists of ['text', 'none'] as const) {
    const w = await world(id, lists, [], 2), m = w.members()[0], part = under(m, item)!;
    if ((await w.check()).handEdits.length) falsely.push(`${id} (${lists})`);
    const [k, p] = Object.entries((part.componentProperties ?? {}) as Props).find(([, x]) => x.type === 'TEXT' || x.type === 'BOOLEAN') ?? [];
    if (!k || !p) { none.push(id); continue; }
    if (lists === 'text') sets++;
    (part.setProperties as (x: object) => void)({ [k]: p.type === 'TEXT' ? 'Typed by hand' : !p.value });
    if (!named(await w.check(), m, item)) missed.push(`${id} ${k.split('#')[0]} (${lists})`);
  }
  console.log(`  sets with components in a slot: ${slotted.map((s) => s.id).join(', ')}${none.length ? `; no text or switch on the part: ${[...new Set(none)].join(', ')}` : ''}`);
  ok(sets >= 14 && !missed.length && !falsely.length, `#6900 every slot: on each of ${sets} sets, a text or switch set by hand on a part in its slot is named, and an untouched set has none (missed: ${missed.join(', ') || 'none'}; falsely: ${falsely.join(', ') || 'none'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
