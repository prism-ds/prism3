/**
 * WHAT A PERSON SETS ON A PART OF A SET IS KEPT, WHATEVER FIGMA LISTS (#6900): a number typed on a step in the Steps set, its line
 * turned back on, and the same on the nested parts of every set, in a slot and outside one.
 *
 *   npx tsx apps/plugin/test-set-held.ts
 *
 * THE MODEL. In real Figma (12-29, the script on #6904) a number or a line set on a nested part lists `height` and `width` on it, in a frame
 * and in a slot, and never `componentProperties`. The check compared only what the list names. `figma` is that answer, the stand-in's own
 * now. `none` lists nothing, and `listed` names the property, as the stand-in did when `main` passed: the check must not rest on any of them.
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
 *   · a former color taken as Prism3's on every variant (`where` not read) → `former/elsewhere`;
 *   · the `heldAlone` pass dropped → `default moved`; `former` not asked → `former/nobody's`; the swapped variant not compared → `written/component inside`;
 *   · a swap taken as planned where nothing names it → `pass/swap`; an icon's vectors not told apart → `during/icon`; `visible` left out of `INSIDE` → `slot/hidden inside`;
 *   · `asRead` taking what is set off the list again → `during`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { handEditsOf, previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { BASELINE_KEY, baselineDiff, baselineOf, nodesByPath, snapshotMember, writeBaseline, type SnapNode } from './src/member-baseline';
import { asRead, changedSince } from './src/run-edits';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
type PlanNode = { name: string; type: string; swapTarget?: string; nestTarget?: string; nestOverrides?: { type: string; property: string; value: unknown }[]; children?: PlanNode[] };
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
type Lists = 'figma' | 'none' | 'listed' | 'empty';
const NS = 'prism3';

/** What the list says of a set property: see the header. Everything else it lists stays. */
const wrap = (page: Page, lists: Lists) => {
  const host = figmaInstances(page);
  return (raw: Node): Node => {
    const n = host(raw);
    if (raw.type !== 'INSTANCE' || lists === 'figma') return n;
    return new Proxy(n, { get: (t, k, r) => {
      const v = Reflect.get(t, k, r);
      if (k !== 'overrides') return v;
      if (lists === 'empty') return [];
      const sized = (f: string): boolean => f === 'height' || f === 'width';
      return (v as { id: string; overriddenFields: string[] }[]).flatMap((o) => {
        const set = o.id === t.id && (raw as { _setHere?: boolean })._setHere, rest = [...o.overriddenFields.filter((f) => !(set && sized(f))), ...(set && lists === 'listed' ? ['componentProperties'] : [])];
        return rest.length ? [{ id: o.id, overriddenFields: rest }] : [];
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
  return { page, plans, members, check, update, age, api, host };
};
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
const keyOf = (n: Kid, prop: string): string => Object.keys(n.componentProperties as Props).find((k) => k.split('#')[0] === prop)!;
const read = (n: Kid, prop: string): unknown => (n.componentProperties as Props)[keyOf(n, prop)]?.value;
const put = (n: Kid, prop: string, v: unknown): void => (n.setProperties as (p: object) => void)({ [keyOf(n, prop)]: v });
const LATER = project({ ...defOf('steps'), tokens: { ...defOf('steps').tokens, 'size.medium.gap': 'space.200', 'size.small.gap': 'space.200' } });
const named = (p: { handEdits: { member: string; path: string }[] }, m: Kid, end: string): boolean => p.handEdits.some((h) => h.member === m.name && h.path.endsWith(end));

console.log('what a person sets on a part of a set is kept, whatever Figma lists (#6900)');
for (const lists of ['figma', 'none', 'listed'] as const) for (const older of [false, true]) {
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
  const w = await world('steps', 'figma', LATER);
  w.age();
  const item = w.page.children.find((n) => n.name === 'step-item') as unknown as { addComponentProperty(n: string, t: string, d: unknown): string };
  item.addComponentProperty('extra', 'BOOLEAN', true);
  const r = await w.check();
  ok(r.counts.handEdited === 0, `#6900 older/nested changed: a switch the nested set gained since is nobody's edit, where the values are the plan's (${JSON.stringify(r.counts)})`);
  put(under(w.members()[0], 'step1')!, 'number', '10');
  const e = await w.check();
  ok(e.counts.handEdited === 1 && named(e, w.members()[0], 'step1'), `#6900 older/nested changed, typed: and a typed number still is (${JSON.stringify(e.counts)})`);
}

/** One nested part of a variant, as the snapshot holds it. */
const snapOf = async (m: Kid, part: string): Promise<SnapNode> => { const n = [...nodesByPath(await snapshotMember(m))].find(([p]) => p.endsWith(part))![1]; return { ...n, main: n.main, unlike: n.unlike } as SnapNode; };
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
  own.set(layer, { visible: false });
  const hid = await w.check();
  ok(named(hid, m, 'step1'), `#6900 slot/hidden inside: a layer inside a step hidden by hand is named (${hid.counts.handEdited})`);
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
    const w = await world(d.id, 'figma', [], [plans[at]]), m = w.members()[0];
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
  const w = await world('breadcrumbs', 'figma', [], now), all = w.members();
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
for (const older of [false, true]) for (const lists of ['figma', 'listed'] as const) {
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
for (const [id, footer] of [['dialog', 'actionsInline'], ['popover', 'footer']] as const) for (const older of [false, true]) {
  // The Cancel inside the Button.Group a footer nests, which the plan makes an outline Button.Neutral where the file has one.
  const now = two(id, footer).slice(0, 1), w = await world(id, 'figma', [], now, ['button', 'button-neutral']), m = w.members()[0], on = `(${id}, ${older ? 'older' : 'new'})`;
  if (older) w.age();
  const calm = await w.check();
  const cancel = (): Kid => (under(m, footer)!.findAll as (f: (n: Node) => boolean) => Kid[])((n) => n.name === 'cancel')[0];
  const is = (): string => { const c = cancel().mainComponent as { name: string; parent?: { name?: string } }; return `${c.parent?.name} ${/appearance=(\w+)/.exec(c.name)?.[1]}`; };
  const to = (set: string, look: string): void => (cancel().swapComponent as (c: unknown) => void)((w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as Kid[]).find((x) => x.name === set)!.children!.find((c) => String(c.name).includes(`appearance=${look}`)));
  const was = is();
  if (!older) {
    // A text and a switch on the Cancel itself, two components down. Put back, neither is an edit.
    const deep = Object.entries(cancel().componentProperties as Props).filter(([, p]) => p.type === 'TEXT' || p.type === 'BOOLEAN'), inner: string[] = [];
    for (const [k, p] of deep) {
      const set = (v: unknown): void => (cancel().setProperties as (x: object) => void)({ [k]: v });
      set(p.type === 'TEXT' ? 'Never mind' : !p.value);
      const seen = named(await w.check(), m, footer);
      set(p.value);
      if (!seen || (await w.check()).counts.handEdited) inner.push(k);
    }
    ok(deep.some(([, p]) => p.type === 'TEXT') && !inner.length, `#6900 written/set two down ${on}: each text and switch set on a component inside a part is named, and put back it isn't (${deep.map(([k, p]) => `${k.split('#')[0]} ${p.type}`).join(', ')}; missed: ${inner.join() || 'none'})`);
  }
  for (const [set, look] of [['button', 'filled'], ['button-neutral', 'filled']] as const) {
    to(set, look);
    const seen = await w.check();
    await w.update(revised(now, tighter));
    ok(calm.counts.handEdited === 0 && was === 'button-neutral outline' && named(seen, m, footer) && is() === `${set} ${look}`, `#6900 written/component inside ${on}: a Cancel swapped by hand for a ${look} ${set} is named and kept (${was} then ${is()}; ${calm.counts.handEdited}, ${JSON.stringify(seen.counts)})`);
  }
}
/* ── a file built when Prism3 set another color (second review of #6904) ──────────────────────────────── */
// Literals from the plans of 2026-12-15 to 12-26, not from the ledger. `others`: a color Prism3 never set there.
for (const [id, part, was, like] of [
  ['step-item', 'checkGlyph', 'color/interactive/primary/on-fill', 'status=complete'],
  ['menu-item', 'leadingVisual', 'color/interactive/destructive/icon/rest', 'intent=destructive, state=focus-visible'],
  ['breadcrumbs', 'backGlyph', 'color/icon/link/default', 'path=parent'],
  ['segmented-control-segment', 'leadingVisual', 'color/disabled/icon', 'selection=selected, size=medium, state=disabled'],
  ['_breadcrumb-separator', 'chevronGlyph', 'color/icon/secondary', 'type=chevron'],
] as const) {
  const hasAll = (p: AnatomyPlan): boolean => like.split(', ').every((x) => planComponentName(p).split(', ').some((y) => y.replace(/^.*\//, '') === x)), has = (p: AnatomyPlan): boolean => nodesOf(p.root as unknown as PlanNode).some((n) => n.name === part);
  const now = project(defOf(id)).filter((p) => has(p) && hasAll(p)).slice(0, 2), inks = (ink: string): AnatomyPlan[] => revised(now, (n) => { if (n.name === part) n.descendantFills = ink; });
  const others = 'color/icon/tertiary', built = inks(was), w = await world(id, 'figma', [...now, ...inks(others)], built);
  w.age();
  const calm = await w.check(now), m = w.members()[0];
  const paint = (x: Kid): string => JSON.stringify(((under(x, part) ?? x).findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR').map((v) => (v.fills as { boundVariables?: { color?: { id?: string } } }[])[0]?.boundVariables?.color?.id));
  const first = paint(m);
  const mine = (await w.api.variables.getLocalVariablesAsync()).find((v: { id: string }) => v.id === `V:${others}`);
  for (const v of (under(m, part)!.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR')) v.fills = [w.api.variables.setBoundVariableForPaint({ type: 'SOLID', color: (({ r, g, b }) => ({ r, g, b }))(mine.resolveForConsumer().value), opacity: 1 }, 'color', mine)];
  const seen = await w.check(now);
  await w.update(now);
  const rest = w.members().slice(1).map(paint);
  ok(now.length > 0 && first.includes(was) && calm.counts.handEdited === 0, `#6900 former/nobody's (${id}): an untouched older file isn't edited where Prism3 has changed an icon's color since (${JSON.stringify(calm.counts)})`);
  ok(named(seen, m, part) && paint(m).includes(others) && rest.every((x) => !x.includes(was)), `#6900 former/a person's (${id}): another color is named and kept, and the other variants take the new one (${JSON.stringify(seen.counts)}; ${paint(m)}; ${rest.join()})`);
}
{
  // #6926: a former color is Prism3's only on the variants that had it. On another, in an older file, it is somebody's pick.
  const part = 'leadingVisual', was = 'color/interactive/destructive/icon/rest';
  const now = project(defOf('menu-item')).filter((p) => nodesOf(p.root as unknown as PlanNode).some((n) => n.name === part) && !/intent=destructive, state=focus-visible/.test(planComponentName(p))).slice(0, 2);
  const w = await world('menu-item', 'figma', [...now, ...revised(now, (n) => { if (n.name === part) n.descendantFills = was; })], now);
  w.age();
  const calm = await w.check(now), m = w.members()[0];
  const mine = (await w.api.variables.getLocalVariablesAsync()).find((v: { id: string }) => v.id === `V:${was}`);
  for (const v of (under(m, part)!.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR')) v.fills = [w.api.variables.setBoundVariableForPaint({ type: 'SOLID', color: (({ r, g, b }) => ({ r, g, b }))(mine.resolveForConsumer().value), opacity: 1 }, 'color', mine)];
  const seen = await w.check(now);
  ok(now.length > 0 && calm.counts.handEdited === 0 && named(seen, m, part), `#6926 former/elsewhere (menu-item): a color Prism3 once set on other variants, picked on this one, is counted and named (${m.name}; ${JSON.stringify(seen.counts)})`);
}
{
  // Figma lists a part's size once a text is set on it, and keeps it listed. Put back, the text is no edit, though the part's size is bound.
  const w = await world('steps', 'figma'), [m] = w.members(), step = under(m, 'step2')!, main = await liveMain(w, m, 'step2');
  const size = { type: 'VARIABLE_ALIAS', id: 'V:space/0' };
  for (const x of [main, step]) x.boundVariables = { ...(x.boundVariables as object), height: size };
  Object.defineProperty(step, 'overrides', { configurable: true, value: [] });
  const bare = JSON.parse(JSON.stringify(baselineOf({ ...await snapOf(m, 'step2'), overridden: [] })));
  const listed = baselineOf({ ...await snapOf(m, 'step2'), overridden: ['height', 'width'] }), own = baselineOf({ ...await snapOf(m, 'step2'), overridden: ['height', 'width'], boundVariables: { height: { id: 'V:mine' } } });
  ok(bare.inst['.'] !== listed.inst!['.'] && !baselineDiff(bare, listed).changed.length && baselineDiff(bare, own).changed.length === 1, `#6900 listed size: a size Figma lists that still follows the component is no edit, and one bound to something else is (${baselineDiff(bare, listed).changed.length}, ${baselineDiff(bare, own).changed.length})`);
}
{
  // The pass that runs in the background is given no names, so it can't match a swap, and must not take one as planned.
  const now = two('counter', 'decrement'), w = await world('counter', 'figma', [], now), [m] = w.members();
  const part = under(m, 'decrement')!, other = (under(m, 'increment')!.componentProperties as Props)[keyOf(under(m, 'increment')!, 'swap icon')].value;
  (part.setProperties as (x: object) => void)({ [keyOf(part, 'swap icon')]: other });
  const pass = [await handEditsOf(w.host, { def: 'counter', plans: now }), await handEditsOf(w.host, { def: 'counter', plans: [] })].map((x) => x?.edited);
  ok(pass.join() === '1,1', `#6900 pass/swap: the background pass counts an icon swapped by hand, with a plan and without (${pass.join()})`);
}
{
  // An icon redrawn in a run has new vectors, in its component's color. That is the run's doing.
  const w = await world('select', 'figma', [], two('select', 'chevronGlyph')), m = w.members()[0], glyph = under(m, 'chevronGlyph')!;
  const vec = (glyph.findAll as (f: (n: Node) => boolean) => Node[])((n) => n.type === 'VECTOR')[0], was = asRead(String(m.name), await snapshotMember(m));
  vec.fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  const byHand = changedSince(was, await snapshotMember(m), new Map());
  Object.defineProperty(vec, 'id', { configurable: true, value: '9:99' });
  const redrawn = changedSince(was, await snapshotMember(m), new Map());
  ok(!!byHand && redrawn === null, `#6900 during/icon: a color set on an icon in a run is seen, and an icon the run redrew isn't somebody's edit (${JSON.stringify([...(byHand?.changed ?? [])])}, ${JSON.stringify([...(redrawn?.changed ?? [])])})`);
}
{
  // Review finding 6: the nested default moves to what the plan sets. Nothing on the set changed.
  const w = await world('steps', 'figma');
  const item = w.page.children.find((n) => n.name === 'step-item') as unknown as { componentPropertyDefinitions: Record<string, { type: string }>; editComponentProperty(k: string, e: object): string };
  item.editComponentProperty(Object.keys(item.componentPropertyDefinitions).find((k) => k.startsWith('connector#'))!, { defaultValue: false });
  const r = await w.check();
  const shown = w.members().map((m) => ['step1', 'step2', 'step3'].map((s) => String(read(under(m, s)!, 'connector'))).join());
  console.log(`  a default moved: ${shown[0]}; ${JSON.stringify(r.handEdits.slice(0, 4))}`);
  ok(!r.handEdits.some((h) => h.path.endsWith('step3')), `#6900 default moved: a line the plan turns off isn't somebody's edit once off is the nested set's default (${JSON.stringify(r.counts)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
