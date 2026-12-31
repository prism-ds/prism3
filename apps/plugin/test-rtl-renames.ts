/**
 * A RENAME IN A COMPONENT REACHES ITS RIGHT-TO-LEFT SET (#6529): the same file, the same renames and the same edits, once
 * for `textarea` and once for `rtl/textarea`.
 *
 *   npx tsx apps/plugin/test-rtl-renames.ts
 *
 * THE LEDGER IS THE TEST'S OWN. No component a brand can list has been renamed since the first right-to-left set, so the
 * engine's has nothing to say yet. This one renames all a component can: itself, a part, two properties, an axis and a value.
 * The file is built by the real executor from today's plans with the old names put back, a copy is placed and edited, and
 * Update runs with today's plans. What is expected is typed here, once for both directions.
 *
 * `test-rtl-main.ts` L runs a renamed component through the real `main.ts`; `test-slot-migration.ts` (#6529) the two slot carries.
 *
 * Mutations, each failing by name for the right-to-left set alone: one reader in `component-renames.ts` comparing the id as
 * given and not `sourceIdOf` of it: `partRenames` → `part`; `renameProperty` → `property`; `renameCoordinate`, or the axis
 * list in `dryRunSet` → `variant`, and its merge list → `merge`; `formerDefIds` → `component`; `nestTextCarriesOf` → `nested text`; `combineOf` → `readers`;
 * `ledgerNames` or `ledgerDropsAxis` without it → `gone`; `isRtlName` reading today's ids only → `name`.
 *
 * #6652, failing for both directions: the kept paths left under the old names (the loop over `entry.keep` in `applySet`) → `edit on it`,
 * `edit in it`, `edit accepted`, `edit held`, `edit stopped`; the record left under them (`renameRecord`) → `edit on it`, `edit in it`, `edit stopped`;
 * the in-progress mark left under them → `edit closed`; a refused record passed over → `edit unrecorded`; the check asking the old name whether the update touches the layer (`inPlan`) → `edit held`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, rtlSets, type AnatomyPlan } from '@prism3/engine/components';
import { combineOf, currentDefId, formerDefIds, keptAxisValue, keptSwitch, ledgerForMember, sourceIdOf, type ComponentRename } from '@prism3/engine';
import { makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { isRtlName } from './src/canvas-furniture';
import { ledgerDropsAxis, ledgerNames, recordMade } from './src/made-properties';
import { BASELINE_KEY } from './src/member-baseline';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { nestTextCarryFor, previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

const WAS = 'note-box', NOW = 'textarea', issue = 1;
const LEDGER: readonly ComponentRename[] = [
  { def: WAS, kind: 'def', to: NOW, issue },
  { def: NOW, kind: 'part', from: 'well', to: 'control', issue },
  { def: NOW, kind: 'property-rename', from: 'typed words', to: 'entered text', issue },
  { def: NOW, kind: 'property-rename', from: 'hint', to: 'placeholder', issue },
  { def: NOW, kind: 'axis', from: 'validity', to: 'status', issue },
  { def: NOW, kind: 'value', axis: 'size', from: 'middling', to: 'medium', issue },
];

type PlanNode = AnatomyPlan['root'];
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children as PlanNode[]).flatMap(nodesOf)];
/** Today's plans as they were drawn before the renames. A member's name is taken from its text, so the plan carries it. */
const olden = (plans: readonly AnatomyPlan[], component: string): AnatomyPlan[] => plans.map((p) => {
  const names: Record<string, string> = { control: 'well' }, props: Record<string, string> = { 'entered text': 'typed words', placeholder: 'hint' };
  const back = (n: any): any => ({ ...n, name: names[n.name] ?? n.name, ...(n.propertyRef ? { propertyRef: { ...n.propertyRef, prop: props[n.propertyRef.prop] ?? n.propertyRef.prop } } : {}), children: n.children.map(back) });
  const { status, ...rest } = p.coord as Record<string, string>;
  const { gridAxisOrder } = p as unknown as { gridAxisOrder?: string[] };
  return { ...p, component, root: back(p.root), size: p.size === 'medium' ? 'middling' : p.size, coord: { validity: status, ...rest }, ...(gridAxisOrder ? { gridAxisOrder: gridAxisOrder.map((a) => (a === 'status' ? 'validity' : a)) } : {}) } as unknown as AnatomyPlan;
});
const under = (n: Node, name: string): Node | undefined => {
  if (n.name === name) return n;
  for (const c of n.type === 'INSTANCE' ? [] : (n.children as Node[] | undefined) ?? []) { const hit = under(c, name); if (hit) return hit; }
  return undefined;
};

/** The member plans of `set` in either direction, cut to two sizes and the one footer both have, so the two are the same members. */
const plansOf = (set: string): AnatomyPlan[] => {
  const all = (set === NOW ? figmaAnatomySet(componentDefs.find((d) => d.id === NOW)!, { swapTarget: SWAP_TARGET }) : rtlSets([NOW], componentDefs, { swapTarget: SWAP_TARGET }).find((s) => s.name === set)!.plans) as AnatomyPlan[];
  return all.filter((p) => /footer=none/.test(planComponentName(p)) && /size=(small|medium)/.test(planComponentName(p)) && /state=(rest|filled)/.test(planComponentName(p)));
};
/** A file holding `old`, built by the real executor, for an update to `plans`. */
const fileWith = async (old: AnatomyPlan[], plans: AnatomyPlan[]) => {
  const page: Page = { children: [] };
  const both = [...plans, ...old].map((p) => p.root);
  const shim = makeShim({
    vars: [...new Set([...both.flatMap((r) => [...planBoundVars(r), ...planPaintVars(r)]), 'space/0'])], styles: [...new Set(both.flatMap(planTextStyles))], effects: [...new Set(both.flatMap(planEffectStyles))],
    comps: [...new Set([SWAP_TARGET, ...both.flatMap(nodesOf).flatMap((n) => [n.nestTarget, n.swapTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value)])])].filter((c): c is string => !!c),
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(old, shim);
  const node = (): Node => page.children.find((n) => n.type === 'COMPONENT_SET') as Node;
  recordMade(node(), old, []);
  const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.join() === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { page, shim, host, node, misses: built.misses.filter((m) => !/\.nestOverrides -> /.test(m)) };   // the nested sets are bare here, with nothing to override
};

for (const set of [NOW, `rtl/${NOW}`]) {
  const was = set.replace(NOW, WAS);
  console.log(`\n${set}, built as ${was}`);
  const plans = plansOf(set), old = olden(plans, was);
  const { page, shim, host, node, misses: others } = await fileWith(old, plans), members = (): Node[] => node().children as Node[];
  const defs = (): Record<string, { type: string }> => node().componentPropertyDefinitions as Record<string, { type: string }>;
  const key = (name: string): string | undefined => Object.keys(defs()).find((k) => k.split('#')[0] === name);
  ok(String(node().name) === was && !others.length && members().length === plans.length && members().every((m) => /validity=/.test(String(m.name)) && !!under(m, 'well')) && members().some((m) => /size=middling/.test(String(m.name))) && !!key('typed words') && !!key('hint'),
    `premise: the file holds the set under every old name (${node().name}, ${members().length} members, ${members()[0]!.name}, ${Object.keys(defs()).filter((k) => k.includes('#')).join(', ')}${others.length ? `, ${others[0]}` : ''})`);

  // What a person did: the text of a placed copy, and a variant's own edit. On a layer that isn't renamed: `Edits on a renamed
  // layer` below holds the ones that are on it, or in it.
  const main = members().find((m) => /size=middling/.test(String(m.name)))!;
  const placed = (shim.root.findAllWithCriteria({ types: ['COMPONENT'] }) as (Node & { createInstance(): Node })[]).find((c) => c.name === main.name)!.createInstance();
  (placed.setProperties as (p: object) => void)({ [key('typed words')!]: 'Leave it at the desk', [key('hint')!]: 'Anything we should know?' });
  under(main, 'body')!.opacity = 0.5;
  const typed = (): string => Object.entries(placed.componentProperties as Record<string, { type: string; value: unknown }>).filter(([, p]) => p.type === 'TEXT').map(([k, p]) => `${k.split('#')[0]}: ${p.value}`).sort().join(' | ');
  const ids = (): string => JSON.stringify([node().id, node().key, ...members().map((m) => [m.id, m.key, (under(m, 'well') ?? under(m, 'control'))?.id])]);
  const [idsWas, propsWas] = [ids(), Object.keys(defs()).map((k) => k.split('#')[1]).filter(Boolean).sort().join()];

  const targets: UpdateTarget[] = [{ def: set, plans }];
  const without = await previewUpdate(host, targets, undefined, []);
  ok(without.missing.join() === set, `premise: with no ledger the set isn't found, so a second one would be built (missing: ${without.missing.join()})`);
  const pre = await previewUpdate(host, targets, undefined, LEDGER), p = pre.sets[0];
  ok(p?.setRename?.from === was && p.setRename.to === set && !pre.missing.length && !p.blockers.length, `component: the check finds it under its old name (${JSON.stringify([p?.setRename, pre.missing, p?.blockers])})`);
  const res = p ? await applyUpdate(host, shim, targets, previewHashOf(pre), { ledger: LEDGER, handEdits: 'keep' }) : null;
  const sets = page.children.filter((n) => n.type === 'COMPONENT_SET').map((n) => n.name).join();
  ok(sets === set, `component: one set, under its name today (${sets}; ${res ? applyVerdict(res).headline : 'no update ran'})`);
  ok(p?.counts.add === 0 && p.counts.drop === 0 && members().map((m) => m.name).sort().join() === plans.map(planComponentName).sort().join(), `variant: every one is renamed in place, none added or dropped (${JSON.stringify([p?.counts.add, p?.counts.drop, members()[0]?.name])})`);
  ok(JSON.stringify(p?.axes.renames) === '[{"from":"validity","to":"status"}]', `variant: and the check names the property they are set by (${JSON.stringify(p?.axes.renames)})`);
  ok(members().every((m) => !!under(m, 'control') && !under(m, 'well')), 'part: every variant has the layer under its name today, and none under the old one');
  ok(ids() === idsWas, 'part: the set, its variants and the layer keep their ids, so a placed copy still points at them');
  ok(under(main, 'body')?.opacity === 0.5 && p?.counts.handEdited === 1, `part: the edit on the variant itself is kept, and is the one edit read (${under(main, 'body')?.opacity}, ${p?.counts.handEdited})`);
  ok(!!key('entered text') && !!key('placeholder') && !key('typed words') && !key('hint') && Object.keys(defs()).map((k) => k.split('#')[1]).filter(Boolean).sort().join() === propsWas, `property: both have their names today, under the ids they had (${Object.keys(defs()).filter((k) => k.includes('#')).join(', ')})`);
  ok(typed() === 'entered text: Leave it at the desk | placeholder: Anything we should know?', `property: the placed copy still says what was typed into it (${typed()})`);
  const post = (await previewUpdate(host, targets, undefined, LEDGER)).sets[0];
  ok(!!post && !post.setRename && !post.counts.add && !post.counts.drop && !post.counts.rename && !post.properties.rename.length && !post.properties.add.length && !post.properties.remove.length, `settled: a second check finds nothing left to rename (${JSON.stringify([post?.counts, post?.properties.rename])})`);
}

console.log('\nEdits on a renamed layer');
for (const set of [NOW, `rtl/${NOW}`]) {
  // #6652: the layer is `well` when the edit is made and `control` after the update. Every value is typed here and read off the layer.
  const plans = plansOf(set), old = olden(plans, set.replace(NOW, WAS)), targets: UpdateTarget[] = [{ def: set, plans }];
  const inner = String((under(((await fileWith(old, plans)).node().children as Node[])[0]!, 'well')!.children as Node[]).find((c) => c.type !== 'INSTANCE')!.name);
  const layerOf = (m: Node, on: string): Node => (on === 'in' ? under(under(m, 'well') ?? under(m, 'control')!, inner)! : (under(m, 'well') ?? under(m, 'control'))!);
  const start = async (on: string) => { const f = await fileWith(old, plans), m = (): Node => (f.node().children as Node[])[0]!; layerOf(m(), on).opacity = 0.5; return { ...f, m }; };
  const update = async (f: Awaited<ReturnType<typeof start>>, handEdits: 'keep' | 'overwrite' | 'accept', next = plans, more: object = {}) => {
    const t = [{ def: set, plans: next }], pre = await previewUpdate(f.host, t, undefined, LEDGER);
    return { p: pre.sets[0]!, o: (await applyUpdate(f.host, f.shim, t, previewHashOf(pre), { ledger: LEDGER, choices: { handEdits }, ...more })).outcomes[0]! };
  };
  /** A later version that draws the same layer another way. */
  const later = plans.map((q) => { const r = JSON.parse(JSON.stringify(q)) as AnatomyPlan; for (const n of nodesOf(r.root)) if (n.name === 'control' || n.name === 'body') n.bound = { ...(n.bound ?? {}), itemSpacing: 'space/0' }; return r; });
  for (const on of ['on', 'in']) {
    const path = `body/well${on === 'in' ? `/${inner}` : ''}`, now = path.replace('well', 'control');
    const f = await start(on), { p, o } = await update(f, 'keep');
    ok(p.handEdits.map((h) => h.path).join() === path && layerOf(f.m(), on).opacity === 0.5 && !!under(f.m(), 'control') && o.updated.length === plans.length && !o.content.length && !o.identity.length,
      `edit ${on} it: ${set} keeps it, and updates the rest of the variant (${layerOf(f.m(), on).opacity}; listed ${p.handEdits.map((h) => h.path).join()}; ${o.updated.length} updated; ${o.content[0] ?? 'nothing amiss'})`);
    const check = (await previewUpdate(f.host, targets, undefined, LEDGER)).sets[0]!;
    ok(check.handEdits.map((h) => h.path).join() === now && !check.handEdits[0]!.structural, `edit ${on} it: ${set}'s next check lists it once, under the layer's name today, and as no layer gone (${check.handEdits.map((h) => h.path).join()})`);
    const again = await update(f, 'keep', later);
    ok(layerOf(f.m(), on).opacity === 0.5 && again.o.updated.length === plans.length, `edit ${on} it: ${set}'s next version keeps it too (${layerOf(f.m(), on).opacity}; ${again.o.updated.length} updated)`);
    layerOf(f.m(), on).opacity = 1;
    const undone = (await previewUpdate(f.host, [{ def: set, plans: later }], undefined, LEDGER)).sets[0]!;
    // Not asked of the one inside: this ledger renames the property its text is linked to as well, and a kept link's record has the old name.
    if (on === 'on') ok(!undone.handEdits.length, `edit ${on} it: once ${set}'s is undone by hand, nothing reads as edited (${undone.handEdits.map((h) => h.path).join() || 'none'})`);
    const over = await start(on), w = await update(over, 'overwrite');
    ok(layerOf(over.m(), on).opacity !== 0.5 && w.o.updated.length === plans.length, `edit ${on} it: Overwrite still puts ${set}'s own back (${layerOf(over.m(), on).opacity})`);
  }
  {
    // Accepted before the rename: the record holds it as built, by the old name.
    const f = await start('on');
    await update(f, 'accept', plans);
    await update(f, 'keep', later);
    ok(under(f.m(), 'control')?.opacity === 0.5, `edit accepted: ${set} keeps it at the update after the rename (${under(f.m(), 'control')?.opacity})`);
  }
  {
    // The rename and a change of the same layer in one version: what the edit holds back is said.
    const f = await start('on'), { p, o } = await update(f, 'keep', later);
    ok(p.handEdits[0]?.conflict === true && under(f.m(), 'control')?.opacity === 0.5 && !!o.held?.changes.length && !o.held.changes.some((c) => c.includes('well')), `edit held: ${set}'s update says what it holds back, by the layer's name today (${JSON.stringify(p.handEdits[0])}; ${JSON.stringify(o.held)})`);
  }
  {
    // The host refuses the record: the set stops with the reason, and the run after keeps the edit.
    const f = await start('on'), m = f.m() as Node & { setSharedPluginData(ns: string, k: string, v: string): void }, real = m.setSharedPluginData;
    m.setSharedPluginData = (ns, k, v) => { if (k === BASELINE_KEY) throw new Error('the host refused the write'); real.call(m, ns, k, v); };
    const { o } = await update(f, 'keep');
    m.setSharedPluginData = real;
    const at = layerOf(f.m(), 'on').opacity;
    await update(f, 'keep');
    ok(!!o?.stopped?.includes('refused the write') && at === 0.5 && under(f.m(), 'control')?.opacity === 0.5, `edit unrecorded: ${set}'s update stops where the record can't be written, and the next one keeps the edit (${o?.stopped}; ${at}, ${under(f.m(), 'control')?.opacity})`);
  }
  {
    // Closed part-way, at each wait: Prism3 is gone, so nothing after it runs, and only the in-progress mark says which edits Keep had taken on.
    const lost: string[] = [];
    let waits = 0;
    for (let at = 1; at <= 5; at++) {
      const f = await start('on'), all = (): Node[] => f.node().children as Node[];
      for (const m of all()) layerOf(m, 'on').opacity = 0.5;
      let k = 0;
      const seen = previewHashOf(await previewUpdate(f.host, targets, undefined, LEDGER));
      void applyUpdate(f.host, f.shim, targets, seen, { ledger: LEDGER, choices: { handEdits: 'keep' }, chunk: 1, yieldTo: async () => { if (++k >= at) await new Promise<void>(() => {}); } } as never);
      for (let i = 0; i < 2000 && k < at; i++) await new Promise((r) => setTimeout(r, 0));
      if (k < at) break;
      waits++;
      const listed = (await previewUpdate(f.host, targets, undefined, LEDGER)).sets[0]!.handEdits.length;
      await update(f, 'keep');
      const kept = all().filter((m) => layerOf(m, 'on').opacity === 0.5).length;
      if (listed !== plans.length || kept !== plans.length) lost.push(`wait ${at}: ${listed} listed, ${kept} kept`);
    }
    ok(waits === 5 && !lost.length, `edit closed: closed at each of ${waits} waits, ${set}'s edits are all still listed, and kept by the next run (${lost.join('; ') || `${plans.length} of ${plans.length} each time`})`);
  }
  {
    // Stopped once the layers have their new names: the next run still finds the edit, and keeps it.
    const f = await start('on');
    let yields = 0;
    const s = await update(f, 'keep', plans, { chunk: 1, yieldTo: async () => { if (++yields === 3) throw new Error('the host stopped'); } });
    const check = (await previewUpdate(f.host, targets, undefined, LEDGER)).sets[0]!;
    await update(f, 'keep');
    ok(!!s.o.stopped && check.handEdits.map((h) => h.path).join() === 'body/control' && under(f.m(), 'control')?.opacity === 0.5, `edit stopped: ${set}'s is still listed after a stop, and kept by the next run (${s.o.stopped}; ${check.handEdits.map((h) => h.path).join()}; ${under(f.m(), 'control')?.opacity})`);
  }
}

console.log('\nVariants merged into one');
for (const set of [NOW, `rtl/${NOW}`]) {
  // Built with a `width` that is gone since: the wide ones are today's, and the narrow ones join them.
  const plans = plansOf(set).slice(0, 2), old = ['wide', 'narrow'].flatMap((width) => plans.map((p) => ({ ...p, coord: { width, ...p.coord }, gridAxisOrder: ['width', ...(p.gridAxisOrder ?? [])] }) as unknown as AnatomyPlan));
  const { host, node } = await fileWith(old, plans);
  const pre = (await previewUpdate(host, [{ def: set, plans }], undefined, [{ def: NOW, kind: 'merge', axis: 'width', into: 'wide', gone: ['narrow'], issue }])).sets[0];
  ok((node().children as Node[]).length === 4 && pre?.merges?.length === 2 && !pre.counts.drop && !pre.blockers.length, `merge: ${set}'s two narrow variants join the wide ones, and none is left behind (${JSON.stringify([pre?.merges?.length, pre?.counts.drop, pre?.blockers])})`);
}

console.log('\nThe ledger\'s other entries, asked for either set');
{
  const more: readonly ComponentRename[] = [
    { def: 'first', kind: 'def', to: 'second', issue }, { def: 'second', kind: 'def', to: 'third', issue },
    { def: 'third', kind: 'combine', axis: 'tone', own: 'loud', aside: 'third-loud', left: ['third-old'], issue },
    { def: 'third', kind: 'keep', property: 'label', value: true, issue }, { def: 'third', kind: 'keep', axis: 'header', value: 'both', issue },
    { def: 'third', kind: 'value', axis: 'size', from: 'small', to: 'x-small', issue, reused: { was: 16, now: 20 } },
    { def: 'second', kind: 'property', property: 'marker', issue }, { def: 'third', kind: 'drop', axis: 'shape', issue },
    { def: 'third', kind: 'nest-text', nest: 'link', from: 'label', to: 'item label', issue },
  ];
  const read = (at: string): string => JSON.stringify([formerDefIds(`${at}third`, more), currentDefId(`${at}first`, more), currentDefId(`${at}other`, more), combineOf(`${at}third`, more)?.aside, combineOf(`${at}third`, more)?.left,
    keptSwitch(`${at}third`, 'label', more), keptAxisValue(`${at}third`, 'header', more), ledgerForMember(`${at}third`, 'size=small', 16, () => false, more).reused]);
  const want = (at: string): string => JSON.stringify([[`${at}second`, `${at}first`], `${at}third`, `${at}other`, `${at}third-loud`, [`${at}third-old`], true, 'both', true]);
  for (const at of ['', 'rtl/', '_rtl/']) ok(read(at) === want(at), `readers: ${at || 'a left-to-right set: '}third reads its component's entries, and each set they name is in its own direction (${read(at)})`);
  for (const at of ['', 'rtl/']) ok(ledgerNames(`${at}third`, 'marker', more) && !ledgerNames(`${at}third`, 'own', more) && ledgerDropsAxis(`${at}third`, 'shape', more) && !ledgerDropsAxis(`${at}third`, 'own', more), `gone: ${at}third knows a property and an axis Prism3 removed from a person's own`);
  // The nested text one placed copy had typed into it, read before its layer goes.
  for (const def of ['third', 'rtl/third']) {
    const link = (value: string): object => ({ type: 'INSTANCE', name: 'link', componentProperties: { 'label#1:0': { type: 'TEXT', value } } });
    const member: any = { id: 'M', name: 'state=rest', type: 'COMPONENT', children: [link('Item')] };
    member.getInstancesAsync = async () => [{ id: 'I', name: 'Pricing', type: 'INSTANCE', children: [link('Pricing')], getMainComponentAsync: async () => member, parent: { type: 'PAGE', name: 'Designs' } }];
    const set = { id: 'S', name: def, type: 'COMPONENT_SET', children: [member], getSharedPluginData: () => '' };
    const got = (await nestTextCarryFor({ def, plans: [] }, set as never, more))?.carry.instances.map((c) => c.values);
    ok(JSON.stringify(got) === '[{"item label":"Pricing"}]', `nested text: ${def}'s placed copy has what was typed into the nested one carried (${JSON.stringify(got)})`);
  }
  ok(sourceIdOf('_rtl/icon') === 'icon' && sourceIdOf('text-field') === 'text-field', 'readers: a set\'s component is read off its name');
  // The engine's own ledger renamed `tab` to `tab-item`.
  ok(isRtlName('rtl/tab') && isRtlName('rtl/tab-item') && !isRtlName('tab') && !isRtlName('rtl/mine'), 'name: a right-to-left set under its component\'s earlier name is still one, and a person\'s own isn\'t');
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
