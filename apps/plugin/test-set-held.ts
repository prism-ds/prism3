/**
 * WHAT A PERSON SETS ON A PART OF A SET IS KEPT, WHATEVER FIGMA LISTS (#6900): a number typed on a step in the Steps set, its line
 * turned back on, and the same on the nested parts of every set, in a slot and outside one.
 *
 *   npx tsx apps/plugin/test-set-held.ts
 *
 * THE MODEL. In Figma the update saw the typed number (it put it back) and the check didn't. `InstanceNode.overrides` is the only
 * thing the check read that the update doesn't, so there the list doesn't name the instance's `componentProperties`. A later live check saw the same outside a slot, and saw a size counted. What the list says instead isn't measured,
 * so each arm runs on both answers it could give: the text layer's `characters` (`text`), and nothing (`none`). `listed` is
 * the stand-in's own answer up to now, on which `main` passed.
 *
 * INDEPENDENCE (docs/34): what is typed and what must be kept are literals here, read off the shim's nodes, never off the record.
 *
 * Mutations this fails by name:
 *   · `heldDiffers` dropped from `hashDiffers` → `steps/typed`, `every slot`, `outside a slot`, `outside/kept (new)`;
 *   · the `heldDoubt` pass dropped from `editsOn` → `older/typed`, `older/line on`, `outside/kept (older)`;
 *   · `setAsPlanned` not asked → `older/nested changed`;
 *   · a kept edit recorded as built (`finishUpdated`) → `older/still an edit`, `steps/still an edit`;
 *   · `shownInside` or `look` left out → `slot/look`, `slot/inside`; its icons, components or properties → `written/icon color`, `written/component inside`, `written/set two down`;
 *   · `nestTexts` written on a kept part → `written/first words`; swaps left out of `ownProps` → `written/swap (new)`, or of `setAsPlanned` → `written/swap, nobody's`;
 *   · the `heldAlone` pass dropped → `default moved`;
 *   · `asRead` taking what is set off the list again → `during`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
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
/** The variants of a button a footer uses. */
const AT_REST = /surface=default, inset=default, size=medium, state=rest, leading icon=false, trailing icon=false$/;
const world = async (id: string, lists: Lists, later: AnatomyPlan[] = [], only?: AnatomyPlan[], also: string[] = []) => {
  const page: Page = { children: [] };
  const plans = only ?? project(defOf(id));
  const nests = [...new Set(plans.flatMap((p) => nodesOf(p.root as unknown as PlanNode)).map((n) => n.nestTarget).filter((x): x is string => !!x))].map((x) => x.split('/')[0]!).filter((x, i, a) => a.indexOf(x) === i && !!defOf(x) && x !== id && x !== 'icon');
  // Only the variants the set nests, where it says which: Button alone has hundreds.
  const targets = new Set(plans.flatMap((p) => nodesOf(p.root as unknown as PlanNode)).map((n) => n.nestTarget));
  const parts = [...also, ...nests].map((x) => { const every = project(defOf(x)), used = only ? every.filter((p) => targets.has(`${x}/${planComponentName(p)}`) || (also.includes(x) && AT_REST.test(planComponentName(p)))) : []; return used.length ? used : every; });
  const all = [...plans, ...later, ...parts.flat()], nodes = all.flatMap((p) => nodesOf(p.root as unknown as PlanNode));
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value))])])].filter((c): c is string => !!c && !nests.includes(c)),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: wrap(page, lists), ...(also.length ? { nestedItems: true } : {}),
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
  return { page, plans, members, check, update, age, api };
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

/* ── every set that nests a component with a text, a switch or a swap, in a slot and outside one ───────────── */
{
  const where = (n: PlanNode, slot = false): [string, boolean][] => [...(n.type === 'NESTED_INSTANCE' && n.nestTarget ? [[n.name, slot] as [string, boolean]] : []), ...(n.children ?? []).flatMap((c) => where(c, slot || n.type === 'CONTENT_SLOT'))];
  const missed: string[] = [], falsely: string[] = [], sets = { slot: new Set<string>(), out: new Set<string>() };
  for (const d of componentDefs) {
    let plans: AnatomyPlan[] = [];
    try { plans = project(d); } catch { continue; }
    if (!plans[0] || d.figmaProperties?.emitAsComponents) continue;
    // One part in a slot and one outside it, in the first variant that has any: the set's variants are built alike.
    const at = plans.findIndex((p) => where(p.root as unknown as PlanNode).length);
    if (at < 0) continue;
    const parts = where(plans[at].root as unknown as PlanNode);
    const w = await world(d.id, 'text', [], [plans[at]]), m = w.members()[0];
    if ((await w.check()).handEdits.length) falsely.push(d.id);
    for (const slot of [true, false]) for (const [name] of parts.filter((x) => x[1] === slot)) {
      const part = under(m, name), props = Object.entries((part?.componentProperties ?? {}) as Props).filter(([, x]) => x.type === 'TEXT' || x.type === 'BOOLEAN');
      if (!part || !props.length) continue;
      const [k, p] = props[0]!;
      (part.setProperties as (x: object) => void)({ [k]: p.type === 'TEXT' ? 'Typed by hand' : !p.value });
      sets[slot ? 'slot' : 'out'].add(d.id);
      if (!named(await w.check(), m, name)) missed.push(`${d.id} ${name} ${k.split('#')[0]}`);
      break;
    }
  }
  console.log(`  in a slot: ${[...sets.slot].join(', ')}\n  outside one: ${[...sets.out].join(', ')}`);
  ok(sets.slot.size >= 15 && !missed.length && !falsely.length, `#6900 every slot: on each of ${sets.slot.size} sets, a text or switch set by hand on a part in its slot is named, and an untouched set has none (missed: ${missed.join(', ') || 'none'}; falsely: ${falsely.join(', ') || 'none'})`);
  ok(sets.out.size >= 10 && !missed.length, `#6900 outside a slot: and on each of ${sets.out.size} sets that nest one outside a slot (missed: ${missed.join(', ') || 'none'})`);
}

/* ── an update, outside a slot ─────────────────────────────────────────────────────────────────────────── */
for (const older of [false, true]) {
  // Breadcrumbs' way back to the parent page is a Link beside its slot. The later plan gives that link other words.
  const has = (p: AnatomyPlan): boolean => nodesOf(p.root as unknown as PlanNode).some((n) => n.name === 'parentLink');
  const now = project(defOf('breadcrumbs')).filter(has);
  const later = JSON.parse(JSON.stringify(now), (k, v) => (k === 'nestOverrides' && Array.isArray(v) ? v.map((o) => (o.property === 'label' ? { ...o, value: 'Later words' } : o)) : v)) as AnatomyPlan[];
  const w = await world('breadcrumbs', 'text', [], now), all = w.members();
  if (older) w.age();
  put(under(all[0], 'parentLink')!, 'label', 'Typed by hand');
  const seen = await w.check();
  await w.update(later);
  ok(seen.counts.handEdited === 1 && named(seen, all[0], 'parentLink') && read(under(all[0], 'parentLink')!, 'label') === 'Typed by hand' && all.length > 1 && all.slice(1).every((m) => read(under(m, 'parentLink')!, 'label') === 'Later words'),
    `#6900 outside/kept (${older ? 'older' : 'new'}): words typed on a link outside a slot are named and kept, and the other variants are updated (${JSON.stringify(seen.counts)}; ${all.map((m) => String(read(under(m, 'parentLink')!, 'label'))).join(' | ')})`);
}

/* ── what the plan itself writes on a part, changed by hand (review of #6904) ──────────────────────────────── */
/** The plan with `swap` made on every node of it, so an update has that to write. */
const revised = (plans: AnatomyPlan[], swap: (n: Record<string, any>) => void): AnatomyPlan[] => { const out = JSON.parse(JSON.stringify(plans)) as AnatomyPlan[]; for (const p of out) for (const n of nodesOf(p.root as unknown as PlanNode)) swap(n as never); return out; };
/** Another gap on the box a part is in, for something to update that touches no part. */
const tighter = (n: Record<string, any>): void => { if (n.bound?.itemSpacing) n.bound = { ...n.bound, itemSpacing: 'space/0' }; };
const two = (id: string, part: string): AnatomyPlan[] => project(defOf(id)).filter((p) => nodesOf(p.root as unknown as PlanNode).some((n) => n.name === part)).slice(0, 2);
for (const older of [false, true]) for (const lists of ['text', 'listed'] as const) {
  const on = `(${older ? 'older' : 'new'}, ${lists})`;
  {
    // Password field's toggle still takes its words the first way a set could give them (`nestTexts`).
    const now = two('password-field', 'toggle'), w = await world('password-field', lists, [], now), [m, rest] = w.members();
    if (older) w.age();
    put(under(m, 'toggle')!, 'label', 'Reveal');
    const seen = await w.check(), r = await w.update(revised(now, (n) => { if (n.name === 'toggle') n.nestTexts = { label: 'Peek' }; }));
    ok(named(seen, m, 'toggle') && read(under(m, 'toggle')!, 'label') === 'Reveal' && read(under(rest, 'toggle')!, 'label') === 'Peek', `#6900 written/first words ${on}: a label typed on Password field's toggle is named and kept, and the other variant is updated (${JSON.stringify(seen.counts)}; ${String(read(under(m, 'toggle')!, 'label'))}, ${String(read(under(rest, 'toggle')!, 'label'))}; ${r.refusedAll ?? 'ran'})`);
  }
  {
    // Select's chevron: the build paints the vectors in it.
    const now = two('select', 'chevronGlyph'), w = await world('select', lists, [], now), [m, rest] = w.members();
    if (older) w.age();
    const calm = await w.check();
    const vecs = (x: Kid): Node[] => (under(x, 'chevronGlyph')!.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR');
    const red = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1 }];
    for (const v of vecs(m)) v.fills = red;
    const seen = await w.check();
    await w.update(revised(now, tighter));
    ok(calm.counts.handEdited === 0 && named(seen, m, 'chevronGlyph') && JSON.stringify(vecs(m).map((v) => v.fills)) === JSON.stringify(vecs(m).map(() => red)) && (under(rest, 'control')!.boundVariables as Record<string, { id: string }>).itemSpacing.id === 'V:space/0',
      `#6900 written/icon color ${on}: an icon recolored inside a part is named and kept, and the other variant is updated (${calm.counts.handEdited}, ${JSON.stringify(seen.counts)}; ${JSON.stringify(vecs(m)[0].fills).slice(0, 120)})`);
  }
  {
    // Counter's buttons: the plan swaps an icon in. A person swaps another, and the nested set gains a property (finding 4).
    const now = two('counter', 'decrement'), w = await world('counter', lists, [], now), [m] = w.members();
    if (older) w.age();
    const nested = w.page.children.find((n) => n.name === 'flush-icon-button') as unknown as { addComponentProperty(n: string, t: string, d: unknown): string };
    nested.addComponentProperty('extra', 'BOOLEAN', true);
    const calm = await w.check();
    const part = under(m, 'decrement')!, k = keyOf(part, 'swap icon'), plus = (under(m, 'increment')!.componentProperties as Props)[keyOf(under(m, 'increment')!, 'swap icon')].value;
    (part.setProperties as (x: object) => void)({ [k]: plus });
    const seen = await w.check();
    await w.update(revised(now, (n) => { if (n.name === 'decrement') n.nestOverrides = n.nestOverrides.map((o: { type: string }) => (o.type === 'INSTANCE_SWAP' ? { ...o, value: SWAP_TARGET } : o)); }));
    ok(calm.counts.handEdited === 0, `#6900 written/swap, nobody's ${on}: a set whose plan swaps an icon in isn't edited when the nested set gains a property (${JSON.stringify(calm.counts)})`);
    ok(named(seen, m, 'decrement') && seen.counts.handEdited === 1 && (part.componentProperties as Props)[k].value === plus, `#6900 written/swap ${on}: an icon swapped by hand is named and kept (${JSON.stringify(seen.counts)})`);
  }
}
for (const older of [false, true]) {
  // Dialog's Cancel, inside the Button.Group its footer nests, which the plan makes a Button.Neutral where the file has one.
  const now = two('dialog', 'actionsInline').slice(0, 1), w = await world('dialog', 'text', [], now, ['button', 'button-neutral']), m = w.members()[0];
  if (older) w.age();
  const calm = await w.check();
  const cancel = (): Kid => (under(m, 'actionsInline')!.findAll as (f: (n: Node) => boolean) => Kid[])((n) => n.name === 'cancel')[0];
  const owner = (): string => String((cancel().mainComponent as { parent?: { name?: string } }).parent?.name);
  // A text and a switch on the Cancel itself, two components down. Put back, neither is an edit.
  const deep = Object.entries(cancel().componentProperties as Props).filter(([, p]) => p.type === 'TEXT' || p.type === 'BOOLEAN'), inner: string[] = [];
  for (const [k, p] of older ? [] : deep) {
    const set = (v: unknown): void => (cancel().setProperties as (x: object) => void)({ [k]: v });
    set(p.type === 'TEXT' ? 'Never mind' : !p.value);
    const on = named(await w.check(), m, 'actionsInline');
    set(p.value);
    if (!on || (await w.check()).counts.handEdited) inner.push(k);
  }
  if (!older) ok(deep.some(([, p]) => p.type === 'TEXT') && !inner.length, `#6900 written/set two down: each text and switch set on a component inside a part is named, and put back it isn't (${deep.map(([k, p]) => `${k.split('#')[0]} ${p.type}`).join(', ')}; missed: ${inner.join() || 'none'})`);
  const was = owner(), filled = (w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as Kid[]).find((x) => x.name === 'button')!.children!.find((c) => /appearance=filled/.test(String(c.name)))!;
  (cancel().swapComponent as (c: unknown) => void)(filled);
  const seen = await w.check();
  await w.update(revised(now, tighter));
  ok(calm.counts.handEdited === 0 && was === 'button-neutral' && named(seen, m, 'actionsInline') && owner() === 'button', `#6900 written/component inside (${older ? 'older' : 'new'}): Dialog's Cancel swapped by hand is named and kept (${was} then ${owner()}; ${calm.counts.handEdited}, ${JSON.stringify(seen.counts)})`);
}
{
  // Review finding 6: the nested default moves to what the plan sets. Nothing on the set changed.
  const w = await world('steps', 'text');
  const item = w.page.children.find((n) => n.name === 'step-item') as unknown as { componentPropertyDefinitions: Record<string, { type: string }>; editComponentProperty(k: string, e: object): string };
  item.editComponentProperty(Object.keys(item.componentPropertyDefinitions).find((k) => k.startsWith('connector#'))!, { defaultValue: false });
  const r = await w.check();
  const shown = w.members().map((m) => ['step1', 'step2', 'step3'].map((s) => String(read(under(m, s)!, 'connector'))).join());
  console.log(`  a default moved: ${shown[0]}; ${JSON.stringify(r.handEdits.slice(0, 4))}`);
  ok(!r.handEdits.some((h) => h.path.endsWith('step3')), `#6900 default moved: a line the plan turns off isn't somebody's edit once off is the nested set's default (${JSON.stringify(r.counts)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
