/**
 * AN UPDATE REMOVES ONLY THE PROPERTIES PRISM3 MADE (#5895), against the shim. `test-update-kept-main.ts` holds the
 * same rule through the real `main.ts`, on a set with no record.
 *
 *   npx tsx apps/plugin/test-made-properties.ts
 *
 * Tag is built by the real executor, then updated through `previewUpdate` and `applyUpdate`, as `main.ts` runs them. The
 * plan that drops a property is tag's own with the leading icon made a plain frame. EXPECTED is typed: which names stay
 * and which go. ACTUAL is the set's own definitions after the run, and the run's lines.
 *
 * Mutations, each failing by name:
 *   · `ours` not asked on removal (every property the plan lacks goes) → `made/renamed kept`, `made/no record kept`,
 *     `made/ledger removed`;
 *   · the record not read (`readMade` null) → `made/ours removed`;
 *   · `ours` not asked on a type change → `made/type blocked`;
 *   · the ledger not asked (`ledgerNames` false) → `made/ledger removed`;
 *   · `recordMade` claiming a property that was there before → `made/not claimed`;
 *   · the ledger asked on a set with a record (#5915 review) → `made/ledger name kept`, `made/ledger rename left`;
 *   · the ledger asked on a set whose record names nothing there now (`madeOn` as `readMade`) → `made/all replaced kept`,
 *     `made/all replaced rename left`, `made/copy ledger name kept`, `made/all replaced slot refused`;
 *   · `recordMade` not following a property by its id → `made/rename followed`;
 *   · `recordMade` dropped from the stopped path → `made/stopped recorded`;
 *   · a record sharing no id with the set trusted → `made/copy recorded`;
 *   · a set with an unfinished member refused over it → `made/slot unfinished`;
 *   · someone's own under a name the plan needs taken for Prism3's (the `keep` in the loop over `wanted`) →
 *     `made/default kept, TEXT`, `BOOLEAN` and `INSTANCE_SWAP`; the swap's default written all the same (`theirs`) → the last;
 *   · the build's DRIFTED line left on a kept default → `made/default no failure`;
 *   · a property the ledger renames no longer Prism3's (`ours.add(to)`) → `made/default after a rename`;
 *   · a second property under one of Prism3's names not refused → `made/twin refused`, `made/slot refused`.
 *   · #5928: a variant property the ledger doesn't name taken off (`ownAxes` left empty) → `own axis named` and `own axis
 *     kept`; the ledger's former def names not asked (`ledgerDropsAxis`) → `Prism3's axis removed (former def)`; a dropped
 *     value read as its axis → `a dropped value isn't a dropped axis`; a variant Prism3 didn't build asked too → `a set
 *     Prism3 didn't build`; a renamed one not told apart → `Prism3's axis renamed by hand`; told apart by a missing one alone,
 *     whatever the values → `someone's own beside a missing one`.
 */
import { figmaAnatomySet, componentDefs, planSetProperties, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, SIZE_CHOICES, type AnatomyPlan } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializerFor } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, previewVerdict, setUpToDate, checkedSetOf, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { ledgerNames, madeKeyOf, MADE_KEY, readMade, recordMade } from './src/made-properties';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const PLANS = plansOf('tag'), plans = PLANS;
type P = AnatomyPlan['root'];
const planComps = (n: P): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...((n.children ?? []) as P[]).flatMap(planComps)];
const SWAP = '↳ swap leading icon';
/** Tag's plan without its swap property: the leading icon a plain frame. */
const dropped = plans.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  const lv = q.root.children!.find((c) => c.name === 'content')!.children!.find((c) => c.name === 'leadingVisual') as unknown as Record<string, unknown>;
  lv.type = 'FRAME';
  for (const k of ['swapTarget', 'propertyRef', 'descendantFills']) delete lv[k];
  return q;
});
type Set = Node & { addComponentProperty(n: string, t: string, d: unknown): string; deleteComponentProperty(k: string): void; editComponentProperty(k: string, e: { name: string }): void; getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
const world = async (record: boolean, plans = PLANS) => {
  const page: Page = { children: [] };
  const all = [...plans, ...(plans === PLANS ? dropped : [])];
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', 'icon/close', 'icon/more-horizontal', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(plans, api);
  if (built.misses.length && plans === PLANS) throw new Error(`premise: tag built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Set;
  if (record) recordMade(set, plans, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { api, host, set };
};
const keysOf = (s: Set): string[] => { const d = s.componentPropertyDefinitions as Record<string, { type: string }>; return Object.keys(d).filter((k) => d[k].type !== 'VARIANT'); };
const namesOf = (s: Set): string[] => keysOf(s).map((k) => k.split('#')[0]);
const run = async (w: Awaited<ReturnType<typeof world>>, next: AnatomyPlan[]) => {
  const target: UpdateTarget = { def: 'tag', plans: next };
  const pre = await previewUpdate(w.host, [target]);
  const res = await applyUpdate(w.host, w.api, [target], previewHashOf(pre));
  return { pre, row: checkedSetOf(pre.sets[0], 'tag'), check: previewVerdict(pre).lines, lines: applyVerdict(res).lines, headline: applyVerdict(res).headline, misses: res.outcomes[0]?.misses ?? [], after: (await previewUpdate(w.host, [target])).sets[0] };
};

console.log('The properties an update removes, and the ones it keeps (#5895)');
{
  const w = await world(true);
  const r = await run(w, dropped);
  ok(!namesOf(w.set).includes(SWAP) && namesOf(w.set).length === 3, `made/ours removed: a property in the record that the plan drops is removed (${namesOf(w.set).join(', ')})`);
  const words = (made: string): string => `1 property ${made}, with its value on every instance: "${SWAP}"`;
  ok(String(r.row.rebuilds).includes(words('to remove')) && r.check.some((l) => l.includes(words('to remove'))) && r.lines.some((l) => l.includes(words('removed'))),
    `made/counted: the check's row, the check and the result each count and name it, on a set that isn't published (${r.row.rebuilds}; ${r.lines[0]})`);
  ok(readMade(w.set)!.length === 3 && setUpToDate(r.after), `made/settled: the record drops it too, and the set reads up to date (${readMade(w.set)!.join(', ')})`);
}
{
  const w = await world(false);
  const r = await run(w, dropped);
  ok(namesOf(w.set).includes(SWAP) && r.lines.some((l) => l.includes(`1 property kept, as Prism3 has no record of adding it: "${SWAP}"`)), `made/no record kept: with no record, a property the plan lacks stays and is named, even one Prism3 did make (${r.lines[0]})`);
  ok(setUpToDate(r.after) && !r.after.properties.remove.length, 'made/no record settled: the kept property is not work, so the set reads up to date');
}
{
  const w = await world(true);
  const key = keysOf(w.set).find((k) => k.startsWith(SWAP))!;
  w.set.editComponentProperty(key, { name: 'My icon' });
  const r = await run(w, dropped);
  const words = `1 property kept under its new name, as someone renamed it: "My icon" (was "${SWAP}")`;
  ok(namesOf(w.set).includes('My icon'), `made/renamed kept: one of Prism3's that a designer renamed stays (${namesOf(w.set).join(', ')})`);
  ok(r.check.some((l) => l.includes(words)) && r.lines.some((l) => l.includes(words)) && r.after.renamedProperties?.[0]?.was === SWAP, `made/renamed named: the check, the result and the next check say it was renamed, not that Prism3 never added it (${r.lines[0]}; ${JSON.stringify(r.after.renamedProperties)})`);
}
{
  // A designer's own property renamed to one of Prism3's names. The recorded one goes, and the designer's stays.
  const w = await world(true);
  const ours = keysOf(w.set).find((k) => k.startsWith(SWAP))!;
  w.set.editComponentProperty(w.set.addComponentProperty('Mine', 'BOOLEAN', true), { name: SWAP });
  const theirs = keysOf(w.set).find((k) => k !== ours && k.split('#')[0] === SWAP)!;
  const r = await run(w, dropped);
  ok(theirs !== ours && keysOf(w.set).includes(theirs) && !keysOf(w.set).includes(ours), `made/twin kept: of two properties of one name, only the recorded one is removed (${keysOf(w.set).join(', ')}; ${r.lines[0]})`);
  ok(madeKeyOf('x', ['x#1:1', 'x#1:2'], null) === undefined && madeKeyOf('x', ['x#1:1'], null) === 'x#1:1', 'made/twin unknown: two of a name with no record are both left');
}
{
  // The plan needs `label` as TEXT, and the set holds one of another type that nothing says Prism3 made.
  for (const record of [true, false]) {
    const w = await world(record);
    const key = keysOf(w.set).find((k) => k.startsWith('label#'))!;
    const defs = w.set.componentPropertyDefinitions as Record<string, { type: string }>;
    const { [key]: label, ...rest } = defs;
    const swapped = { ...rest, [record ? 'label#9:1' : key]: { ...label, type: 'BOOLEAN' } };
    Object.defineProperty(w.set, 'componentPropertyDefinitions', { configurable: true, get: () => swapped });
    const p = (await previewUpdate(w.host, [{ def: 'tag', plans: dropped }])).sets[0];
    ok(p.blockers.some((b) => b.includes('"label"') && b.includes('Rename or delete')) && !p.properties.retype.length,
      `made/type blocked (${record ? 'not in the record' : 'no record'}): the set is refused by name rather than the property deleted (${p.blockers[0] ?? 'not blocked'})`);
  }
}
{
  // The ledger is Prism3's own word that it made and dropped a name: Switch control's `state icon` (#5564), typed.
  ok(ledgerNames('switch-control', 'state icon') && ledgerNames('checkbox-group', 'Option 2') && ledgerNames('dialog', 'title') && !ledgerNames('tag', 'state icon') && !ledgerNames('switch-control', 'Show my badge'),
    'made/ledger names: a removed, a renamed and a slot-row property are Prism3\'s on their own def, and no other name is');
  const w = await world(false);
  w.set.addComponentProperty('Old switch', 'BOOLEAN', true);
  const target: UpdateTarget = { def: 'tag', plans: dropped };
  const ledger = [{ def: 'tag', kind: 'property', property: 'Old switch', issue: 1 }] as const;
  const pre = await previewUpdate(w.host, [target], undefined, ledger);
  await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { ledger });
  ok(!namesOf(w.set).includes('Old switch') && namesOf(w.set).includes(SWAP), `made/ledger removed: with no record, a property the ledger names is removed and the unnamed one stays (${namesOf(w.set).join(', ')})`);
}
{
  // A designer's `label` on a recorded set, under a name the plan then wants, is used as it is and never claimed.
  const w = await world(true);
  const key = keysOf(w.set).find((k) => k.startsWith('label#'))!;
  w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.filter((k) => k !== key)));
  recordMade(w.set, plans, keysOf(w.set));
  ok(!readMade(w.set)!.includes(key) && readMade(w.set)!.length === 3, `made/not claimed: a property already on a recorded set isn't recorded as Prism3's (${readMade(w.set)!.join(', ')})`);
  for (const bad of ['{', '{"a":1}', '[1]']) { w.set.setSharedPluginData('prism3', MADE_KEY, bad); ok(readMade(w.set) === null, `made/unreadable: ${bad} reads as no record, so nothing is taken for Prism3's`); }
}
{
  // #5915 review, finding 1: the ledger holds plain names. On a set with a record, the record alone answers.
  const w = await world(true);
  const theirs = w.set.addComponentProperty('Check icon', 'BOOLEAN', false);
  const r = await run(w, dropped);
  ok(ledgerNames('tag', 'Check icon') && keysOf(w.set).includes(theirs) && r.lines.some((l) => l.includes('kept, as Prism3 has no record of adding it: "Check icon"')),
    `made/ledger name kept: a designer's property under a name the ledger holds stays on a recorded set, and is named (${namesOf(w.set).join(', ')})`);
  // And where Prism3's own `check icon` is gone, the ledger's rename must not take the designer's for it.
  const v = await world(true);
  v.set.deleteComponentProperty(keysOf(v.set).find((k) => k.startsWith('check icon#'))!);
  const mine = v.set.addComponentProperty('Check icon', 'BOOLEAN', false);
  await run(v, plans);
  const defs = v.set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>;
  ok(defs[mine]?.defaultValue === false && namesOf(v.set).includes('check icon'), `made/ledger rename left: it keeps its name and its default, and Prism3 adds its own beside it (${namesOf(v.set).join(', ')}; ${String(defs[mine]?.defaultValue)})`);
}
{
  // A rename Prism3 makes keeps the property's id, and the record follows it.
  const w = await world(true);
  const key = keysOf(w.set).find((k) => k.startsWith('label#'))!, id = key.slice(key.indexOf('#'));
  w.set.editComponentProperty(key, { name: 'Old label' });
  w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.map((k) => (k === key ? `Old label${id}` : k))));
  const target: UpdateTarget = { def: 'tag', plans: dropped };
  const ledger = [{ def: 'tag', kind: 'property-rename', from: 'Old label', to: 'label', issue: 1 }] as const;
  await applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target], undefined, ledger)), { ledger });
  ok(keysOf(w.set).includes(`label${id}`) && readMade(w.set)!.includes(`label${id}`), `made/rename followed: a property the ledger renames keeps its id, and is recorded under its new name (${readMade(w.set)!.join(', ')})`);
}
{
  // A run that stops inside the build still records what is on the set.
  const w = await world(false);
  const target: UpdateTarget = { def: 'tag', plans: dropped };
  let yields = 0;
  const res = await applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target])), { chunk: 1, yieldTo: async () => { if (++yields === 3) throw new Error('the host stopped'); } });
  ok(!!res.outcomes[0]?.stopped && readMade(w.set)?.length === 3, `made/stopped recorded: a stopped update records the properties the plan has (${res.outcomes[0]?.stopped}; ${readMade(w.set)?.join(', ')})`);
}
{
  // A copy of the set whose properties took new ids: the record names none of them, so it says nothing about this set.
  const w = await world(true);
  w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.map((k) => k.replace(/#.*$/, '#7:7'))));
  ok(readMade(w.set) === null, 'made/copy: a record that shares no property id with the set reads as none');
  await run(w, dropped);
  ok(readMade(w.set)?.length === 3 && readMade(w.set)!.every((k) => keysOf(w.set).includes(k)), `made/copy recorded: the next update records the copy's own (${readMade(w.set)?.join(', ')})`);
  w.set.setSharedPluginData('prism3', MADE_KEY, '[]');
  ok(readMade(w.set)?.length === 0, 'made/empty: a record of no properties is still a record');
}
{
  // #5915 review @ e665c307: a designer who deleted every property Prism3 made and added their own leaves a record that
  // names nothing on the set. It is still a record, so the ledger isn't asked. Breadcrumb item takes one deletion.
  const BC = plansOf('breadcrumb-item'), target: UpdateTarget = { def: 'breadcrumb-item', plans: BC };
  for (const [type, value] of [['BOOLEAN', false], ['TEXT', 'mine']] as const) {
    const w = await world(true, BC);
    const prism = keysOf(w.set);
    for (const k of prism) w.set.deleteComponentProperty(k);
    const mine = w.set.addComponentProperty('label', type, value);
    const res = await applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target])));
    const d = (w.set.componentPropertyDefinitions as Record<string, { type: string; defaultValue: unknown }>)[mine];
    ok(prism.join() !== '' && prism.every((k) => k.startsWith('current page label#')) && ledgerNames('breadcrumb-item', 'label') && d?.type === type && d.defaultValue === value && namesOf(w.set).includes('current page label')
      && applyVerdict(res).lines.some((l) => l.includes('kept, as Prism3 has no record of adding it: "label"')),
      `made/all replaced kept: a designer's ${type} "label" on a set whose one recorded property they deleted keeps its name and default, and is named (${namesOf(w.set).join(', ')}; ${String(d?.defaultValue)}; ${applyVerdict(res).lines[0]})`);
  }
  // Tag, all four replaced, and a copy whose own four took new ids: each with a designer's `Check icon`, off.
  for (const copy of [false, true]) {
    const w = await world(true);
    if (copy) w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.map((k) => k.replace(/#.*$/, '#7:7'))));
    else for (const k of keysOf(w.set)) w.set.deleteComponentProperty(k);
    const mine = w.set.addComponentProperty('Check icon', 'BOOLEAN', false);
    const r = await run(w, copy ? dropped : plans);
    const d = (w.set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[mine];
    ok(readMade(w.set)?.length === (copy ? 3 : 4) && !readMade(w.set)!.includes(mine) && d?.defaultValue === false && r.lines.some((l) => l.includes('"Check icon"')),
      `${copy ? 'made/copy ledger name kept' : 'made/all replaced rename left'}: a designer's "Check icon" keeps its name and default, is named, and Prism3's own are recorded without it (${keysOf(w.set).join(', ')}; ${readMade(w.set)?.join(', ')})`);
  }
  // #6143: a set whose every property they replaced under Prism3's own names and types. Its record shares no id with it, as a
  // copy's does, and names the set, so the defaults are known to be theirs. Over two updates, since the first writes the record.
  for (const [id, mine] of [['breadcrumb-item', 'Mine'], ['divider', 'Mine'], ['title', 'Mine'], ['field-message', 'Mine']] as const) {
    const L = plansOf(id), w = await world(true, L), target: UpdateTarget = { def: id, plans: L };
    const prism = keysOf(w.set), defs = (): Record<string, { type: string; defaultValue: unknown }> => w.set.componentPropertyDefinitions as never;
    const was = prism.map((k) => [k.split('#')[0], defs()[k].type, defs()[k].defaultValue] as const);
    for (const k of prism) w.set.deleteComponentProperty(k);
    const theirs = was.map(([name, type, d]) => [name, type === 'TEXT' ? mine : type === 'BOOLEAN' ? !d : d] as const);
    const keys = was.map(([name, type], i) => w.set.addComponentProperty(name, type, theirs[i][1]));
    const changed = was.filter(([, type]) => type === 'TEXT' || type === 'BOOLEAN').map(([name]) => name);
    for (const turn of ['first', 'second'] as const) {
      const check = (await previewUpdate(w.host, [target])).sets[0];
      await applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target])));
      ok(changed.length > 0 && keys.every((k, i) => defs()[k]?.defaultValue === theirs[i][1]) && changed.every((name) => check.keptProperties?.includes(name)) && !check.properties.edit.length,
        `made/#6143 ${id}, ${turn} update: every property replaced under Prism3's names keeps its default, and is named (${keys.map((k) => String(defs()[k]?.defaultValue)).join(', ')}; ${check.keptProperties?.join(', ') ?? 'none named'})`);
    }
    // The set's duplicate carries the record, and it names the set it came from.
    ok(readMade({ ...w.set, id: 'N:copy', getSharedPluginData: (ns: string, k: string) => w.set.getSharedPluginData(ns, k), componentPropertyDefinitions: defs() }) === null, `made/#6143 ${id}, copied: a record that names another set still reads as a copy's`);
  }
  // And their own slot, under the name of Banner's slot layer, isn't renamed into Prism3's.
  const B = plansOf('banner'), w = await world(true, B);
  const slot = planSetProperties(B).find((p) => p.type === 'SLOT') as { name: string; layer?: string };
  const real = w.set.componentPropertyDefinitions as Record<string, { type: string }>;
  const own = { [`${slot.layer}#9:9`]: { ...real[Object.keys(real).find((k) => real[k].type === 'SLOT')!] } };
  Object.defineProperty(w.set, 'componentPropertyDefinitions', { configurable: true, get: () => own });
  const p = (await previewUpdate(w.host, [{ def: 'banner', plans: B }])).sets[0];
  ok(slot.layer !== slot.name && p.blockers.some((b) => b.includes(`"${slot.layer}"`) && b.includes('Rename yours')), `made/all replaced slot refused: a designer's slot under Prism3's layer name is refused by name, not taken over (${p.blockers[0] ?? 'not refused'})`);
}
{
  // #5915 review: one of Prism3's deleted, and a designer's own under its name and type, with the rest still there. The
  // build uses it, and its default is theirs. Each default is typed, and Prism3's own differs from it.
  for (const [name, type, mine] of [['label', 'TEXT', 'mine'], ['check icon', 'BOOLEAN', false], [SWAP, 'INSTANCE_SWAP', '']] as const) {
    const w = await world(true);
    const def = (k: string): unknown => (w.set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[k]?.defaultValue;
    const ours = keysOf(w.set).find((k) => k.split('#')[0] === name)!, was = def(ours);
    const want = mine === '' ? (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; id: string }[]).find((c) => c.name === 'icon/close')!.id : mine;
    w.set.deleteComponentProperty(ours);
    const key = w.set.addComponentProperty(name, type, want);
    const r = await run(w, plans);
    const line = `1 property kept, as Prism3 has no record of adding it: "${name}"`;
    ok(was !== want && def(key) === want && keysOf(w.set).filter((k) => k.split('#')[0] === name).length === 1, `made/default kept, ${type}: a designer's "${name}" in place of Prism3's keeps its default (${String(was)} → ${String(def(key))}, theirs ${String(want)})`);
    ok(r.check.some((l) => l.includes(line)) && r.lines.some((l) => l.includes(line)) && !readMade(w.set)!.includes(key) && r.after.keptProperties?.join() === name && !r.after.properties.edit.length, `made/default named, ${type}: the check, the result and the next check name it, and it isn't recorded as Prism3's (${r.check.find((l) => l.includes('kept'))}; ${r.lines[0]}; ${JSON.stringify(r.after.keptProperties)})`);
    ok(r.headline.startsWith('✓') && !r.misses.length, `made/default no failure, ${type}: a default left as theirs isn't reported as something Prism3 couldn't make (${r.headline}; ${r.misses[0] ?? 'no miss'})`);
  }
  // One Prism3 made has its default set back, as before, by its own name and by one the ledger renames.
  for (const renamed of [false, true]) {
    const w = await world(true);
    const key = keysOf(w.set).find((k) => k.startsWith('label#'))!, id = key.slice(key.indexOf('#'));
    if (renamed) w.set.editComponentProperty(key, { name: 'Old label' });
    if (renamed) w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.map((k) => (k === key ? `Old label${id}` : k))));
    (w.set as unknown as { editComponentProperty(k: string, e: { defaultValue: string }): void }).editComponentProperty(renamed ? `Old label${id}` : key, { defaultValue: 'mine' });
    const target: UpdateTarget = { def: 'tag', plans };
    const ledger = renamed ? [{ def: 'tag', kind: 'property-rename', from: 'Old label', to: 'label', issue: 1 }] as const : undefined;
    const pre = await previewUpdate(w.host, [target], undefined, ledger);
    await applyUpdate(w.host, w.api, [target], previewHashOf(pre), ledger ? { ledger } : {});
    const now = (w.set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[key]?.defaultValue;
    ok(now === 'Tag' && !pre.sets[0].keptProperties, `made/default ${renamed ? 'after a rename' : 'of ours'}: Prism3's own label takes Prism3's default (${String(now)}; ${JSON.stringify(pre.sets[0].keptProperties)})`);
  }
}
{
  // A second property under a name the plan needs. The build finds a property by name, so it could wire the designer's.
  const w = await world(true);
  w.set.editComponentProperty(w.set.addComponentProperty('Mine', 'BOOLEAN', true), { name: 'label' });
  const before = keysOf(w.set).join();
  const r = await run(w, dropped);
  ok(r.pre.sets[0].blockers.some((b) => b.includes('"label"') && b.includes('Rename yours')) && keysOf(w.set).join() === before, `made/twin refused: the set is refused with the name, and nothing on it changes (${r.pre.sets[0].blockers[0] ?? 'not refused'})`);
}
{
  // The same for a slot (finding 4), which the build would merge and delete: under the slot property's name or its layer's.
  // Accordion names its slot property for the layer, and Banner doesn't.
  for (const id of ['accordion', 'banner']) {
    const target: UpdateTarget = { def: id, plans: plansOf(id) };
    const wanted = planSetProperties(target.plans).find((p) => p.type === 'SLOT')!;
    for (const name of [...new Set([wanted.name, (wanted as { layer?: string }).layer ?? wanted.name])]) for (const record of [true, false]) {
      const w = await world(record, target.plans);
      const real = w.set.componentPropertyDefinitions as Record<string, { type: string }>;
      const ours = Object.keys(real).find((k) => real[k].type === 'SLOT')!;
      Object.defineProperty(w.set, 'componentPropertyDefinitions', { configurable: true, get: () => ({ ...real, [`${name}#9:9`]: { ...real[ours] } }) });
      const p = (await previewUpdate(w.host, [target])).sets[0];
      if (record) {
        // Left by a build that didn't finish, a member still marked in progress says so: merged and named, as with no record.
        const m = (w.set.children as unknown as Set[])[0];
        m.setSharedPluginData('prism3', 'memberUpdating', '[]');
        const q = (await previewUpdate(w.host, [target])).sets[0];
        ok(!q.blockers.length && JSON.stringify(q.mergedSlots) === JSON.stringify([name]), `made/slot unfinished: with a variant still in progress, a second slot named "${name}" is merged and named, not refused (${JSON.stringify(q.mergedSlots)}; ${q.blockers[0] ?? 'not refused'})`);
        m.setSharedPluginData('prism3', 'memberUpdating', '');
      }
      if (record) ok(p.blockers.some((b) => b.includes(`"${name}"`) && b.includes('Rename yours')), `made/slot refused: a designer's slot property named "${name}" on a recorded set is refused by name, not merged away (${p.blockers[0] ?? 'not refused'})`);
      else ok(!p.blockers.length && JSON.stringify(p.mergedSlots) === JSON.stringify([name]), `made/slot named: with no record, a second slot named "${name}" that the build merges is named (${JSON.stringify(p.mergedSlots)}; ${p.blockers[0] ?? 'not refused'})`);
    }
  }
}
console.log("\nA variant property someone added (#5928)");
for (const values of [['a'], ['a', 'b']]) {
  // One value, which used to be dropped as a rename, and two, which were blamed on an axis Prism3 removed.
  const w = await world(true), kids = w.set.children as Node[];
  kids.forEach((m, i) => { m.name = `${m.name}, brand=${values[i % values.length]}`; });
  const before = JSON.stringify(kids.map((m) => m.name)), at = `(${values.length} value${values.length > 1 ? 's' : ''})`;
  const p = (await previewUpdate(w.host, [{ def: 'tag', plans: dropped }])).sets[0];
  ok(p.blockers.length === 1 && p.blockers[0].includes('variant property named "brand"') && !p.needsChoice.includes('axisCollapse'), `#5928 own axis named ${at}: the set is refused over it, by name, and nothing blames Prism3 (${JSON.stringify(p.blockers)})`);
  const r = await run(w, dropped);
  ok(JSON.stringify((w.set.children as Node[]).map((m) => m.name)) === before && namesOf(w.set).includes(SWAP) && r.lines.concat(r.headline).join(' ').includes('"brand"'), `#5928 own axis kept ${at}: no variant is renamed, the set isn't written, and the result names it (${r.headline}; ${r.lines[0]})`);
}
{
  // A designer's own set that only shares the name: nothing on it is Prism3's, so an update would take nothing off it.
  const w = await world(true);
  for (const m of w.set.children as Set[]) { m.name = `${m.name}, brand=a`; m.setSharedPluginData('prism3', 'memberStamp', ''); }
  const p = (await previewUpdate(w.host, [{ def: 'tag', plans }])).sets[0];
  ok(p.counts.unstamped === plans.length && !p.blockers.some((b) => b.includes('variant property')), `#5928 a set Prism3 didn't build: its own property isn't called one an update would remove (${p.counts.unstamped} not built by Prism3; ${p.blockers[0] ?? 'not blocked'})`);
}
{
  // Prism3's own `size`, renamed. Removing it, as for someone's own, would leave 45 variants with 15 names between them.
  const w = await world(true);
  for (const m of w.set.children as Set[]) m.name = m.name.replace('size=', 'Scale=');
  const before = JSON.stringify((w.set.children as Set[]).map((m) => m.name));
  const p = (await previewUpdate(w.host, [{ def: 'tag', plans }])).sets[0];
  ok(p.blockers.length === 1 && p.blockers[0].includes('"Scale"') && p.blockers[0].includes('"size" is missing') && p.blockers[0].includes('rename it back') && !/remove/i.test(p.blockers[0]), `#5928 Prism3's axis renamed by hand: the reason names both and says to rename it back, never to remove it (${JSON.stringify(p.blockers)})`);
  const few = (await previewUpdate(w.host, [{ def: 'tag', plans: plans.filter((x) => !planComponentName(x).includes('size=large')) }])).sets[0];
  ok(few.blockers.some((b) => b.includes('rename it back')) && !few.blockers.some((b) => /remove/i.test(b)), `#5928 Prism3's axis renamed by hand, a size turned off since: still never told to remove it (${JSON.stringify(few.blockers).slice(0, 260)})`);
  await run(w, plans);
  ok(JSON.stringify((w.set.children as Set[]).map((m) => m.name)) === before, '#5928 Prism3\'s axis renamed by hand: the set isn\'t written');
  // Someone's own on a set that also lacks one of Prism3's: its values aren't that one's, so it isn't taken for it.
  for (const m of w.set.children as Set[]) m.name = m.name.replace(/Scale=\w+/, (x) => `brand=${x.slice(6)}-b`);
  const q = (await previewUpdate(w.host, [{ def: 'tag', plans }])).sets[0];
  ok(q.blockers.some((b) => b.includes('"brand" that Prism3 didn\'t make')) && !q.blockers.some((b) => b.includes('rename it back')), `#5928 someone's own beside a missing one: values Prism3 never gives aren't a rename (${JSON.stringify(q.blockers).slice(0, 260)})`);
}
{
  // An axis Prism3 took away still goes, by either kind of ledger entry, on a def's former name too.
  const w = await world(true);
  for (const m of w.set.children as Node[]) m.name = `${m.name}, extra=a`;
  for (const [what, ledger] of [['drop', [{ def: 'tag', kind: 'drop', axis: 'extra', issue: 1 }]], ['merge', [{ def: 'tag', kind: 'merge', axis: 'extra', into: 'a', issue: 1 }]],
    ['former def', [{ def: 'old-tag', kind: 'def', to: 'tag', issue: 1 }, { def: 'old-tag', kind: 'drop', axis: 'extra', issue: 1 }]]] as const) {
    const p = (await previewUpdate(w.host, [{ def: 'tag', plans }], undefined, ledger)).sets[0];
    ok(!p.blockers.length && p.renames.length === plans.length && p.renames.every((x) => !x.to.includes('extra')), `#5928 Prism3's axis removed (${what}): the variants are renamed without it (${p.blockers[0] ?? `${p.renames.length} renamed`})`);
  }
  // A value the ledger drops isn't its axis.
  const v = (await previewUpdate(w.host, [{ def: 'tag', plans }], undefined, [{ def: 'tag', kind: 'drop', axis: 'extra', value: 'z', issue: 1 }])).sets[0];
  ok(v.blockers.some((b) => b.includes('"extra"')), `#5928 a dropped value isn't a dropped axis: the set is still refused (${v.blockers[0] ?? 'not blocked'})`);
}
{
  const demo = EXAMPLE_BRANDS_JSON['aurora'] as unknown as BrandInput;
  // Turning sizes off narrows a component's plan. Were an axis to go with them, every such set would be refused.
  const axes = (ps: readonly AnatomyPlan[]): string => [...new Set(ps.flatMap((p) => planComponentName(p).split(', ').filter(Boolean).map((x) => x.split('=')[0])))].sort().join();
  const only = materializerFor({ ...demo, componentSizes: Object.fromEntries(Object.entries(SIZE_CHOICES).map(([id, c]) => [id, c.sizes.filter((z) => !c.droppable.includes(z))])) }), every = materializerFor(demo);
  let narrowed = 0;
  const lost = componentDefs.filter((d) => {
    const all = figmaAnatomySet(every(d), { swapTarget: SWAP_TARGET }), few = figmaAnatomySet(only(d), { swapTarget: SWAP_TARGET });
    if (few.length < all.length) narrowed++;
    return axes(all) !== axes(few);
  }).map((d) => d.id);
  ok(narrowed > 10 && !lost.length, `#5928 sizes off: ${narrowed} components have fewer variants and none loses a variant property (${lost.join(', ') || 'none'})`);
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
