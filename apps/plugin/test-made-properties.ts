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
 *   · #6417: a default written without asking whose it is (`defaultWas` → null) → `typed/kept`, `typed/named`, `typed/switch`;
 *     the record taken from the plan and not the set (`recordDefaults`) → `typed/kept (recorded, second …)`; nothing recorded →
 *     `typed/ours moves`, `typed/put back`, `typed/stopped`;
 *     `noteDefaults` not called → `typed/noted`; `aboutToWrite` not called → `typed/closed`;
 *     the words not taken as the set's (`withWords`) → `typed/no fault`, `typed/captured`;
 *   · a second property under one of Prism3's names not refused → `made/twin refused`, `made/slot refused`;
 *   · #5930: the executor finding a property by its name alone → `own/not taken`, `own/layers`;
 *   · a layer read by its name alone, not its place (`layersAt` as `first`) → `own/place`;
 *   · the record not asked first → `own/record`; the apply's default written by name → `own/default`;
 *   · `recordMade` claiming both of a name → `own/recorded`;
 *   · every second slot property deleted, as before → `slot/kept`, `slot/unused kept`, `slot/leftovers merged`;
 *   · none deleted → `slot/leftovers merged`; the record not asked about a leftover → `slot/record`;
 *   · the first of two slots side by side taken → `slot/kept` on Accordion; the check naming any second slot as merged →
 *     `slot/kept in the check`, `slot/named`; theirs read as Prism3's in the orphan check → `slot/unused kept`;
 *   · the update's swap default read or written by name (`swapDefaults`), or left where theirs has its name → `own/swap`;
 *   · which is Prism3's not asked again of a set the build joins (`twinsNow` at the join) → `slot/joined`;
 *   · a leftover not handed to `recordMade`, or `slotsLeft` answering none → `slot/refused`, `slot/recovers`, `slot/recorded leftover`;
 *   · a recorded slot property that nothing uses not a leftover (`twinsOn`) → `slot/recorded leftover`;
 *   · #5928: a variant property the ledger doesn't name taken off (`ownAxes` left empty) → `own axis named` and `own axis
 *     kept`; the ledger's former def names not asked (`ledgerDropsAxis`) → `Prism3's axis removed (former def)`; a dropped
 *     value read as its axis → `a dropped value isn't a dropped axis`; a variant Prism3 didn't build asked too → `a set
 *     Prism3 didn't build`; a renamed one not told apart → `Prism3's axis renamed by hand`; told apart by a missing one alone,
 *     whatever the values → `someone's own beside a missing one`.
 */
import { figmaAnatomySet, componentDefs, rtlSets, planSetProperties, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, SIZE_CHOICES, type AnatomyPlan } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { materializerFor } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { captureBaselines, previewUpdate, previewVerdict, setUpToDate, checkedSetOf, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, setResults, type ApplyHost } from './src/update-apply';
import { DEFAULTS_KEY, defaultsMade, ledgerNames, leftoverSlots, madeKeyOf, MADE_KEY, readMade, recordMade, slotsLeft, twinsOf, wordsLost } from './src/made-properties';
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
const world = async (record: boolean, plans = PLANS, more: AnatomyPlan[] = []) => {
  const page: Page = { children: [] };
  const all = [...plans, ...(plans === PLANS ? dropped : []), ...more];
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
const slotsIn = (n: Node): Node[] => (n.type === 'SLOT' ? [n] : n.type === 'INSTANCE' ? [] : ((n.children ?? []) as Node[]).flatMap(slotsIn));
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
  // One Prism3 made, whose default is still the one it wrote, takes the plan's, by its own name and by one the ledger renames.
  for (const renamed of [false, true]) {
    const w = await world(true);
    const key = keysOf(w.set).find((k) => k.startsWith('label#'))!, id = key.slice(key.indexOf('#'));
    if (renamed) w.set.editComponentProperty(key, { name: 'Old label' });
    if (renamed) w.set.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(readMade(w.set)!.map((k) => (k === key ? `Old label${id}` : k))));
    (w.set as unknown as { editComponentProperty(k: string, e: { defaultValue: string }): void }).editComponentProperty(renamed ? `Old label${id}` : key, { defaultValue: 'Older' });
    w.set.setSharedPluginData('prism3', 'madeDefaults', JSON.stringify({ [id]: 'Older' }));
    const target: UpdateTarget = { def: 'tag', plans };
    const ledger = renamed ? [{ def: 'tag', kind: 'property-rename', from: 'Old label', to: 'label', issue: 1 }] as const : undefined;
    const pre = await previewUpdate(w.host, [target], undefined, ledger);
    await applyUpdate(w.host, w.api, [target], previewHashOf(pre), ledger ? { ledger } : {});
    const now = (w.set.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[key]?.defaultValue;
    ok(now === 'Tag' && !pre.sets[0].keptProperties && !pre.sets[0].ownDefaults, `made/default ${renamed ? 'after a rename' : 'of ours'}: Prism3's own label takes Prism3's default (${String(now)}; ${JSON.stringify(pre.sets[0].keptProperties)})`);
  }
}
{
  // #6417: WORDS TYPED OVER A LABEL. In Figma, and in the stand-in, typing in a layer linked to a text property changes the property's
  // default, so every variant shows them. Each word below is typed here, and read off the set or a layer after the update.
  const labelIn = (s: Set, i: number): Node => (((s.children as Node[])[i].children as Node[]).find((c) => c.name === 'content')!.children as Node[]).flatMap((c) => [c, ...((c.children ?? []) as Node[])]).find((c) => c.name === 'label')!;
  const defOf = (s: Set, name: string): unknown => Object.entries(s.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>).find(([k]) => k.split('#')[0] === name)?.[1].defaultValue;
  const words = (from: string, to: string): AnatomyPlan[] => JSON.parse(JSON.stringify(dropped).split(JSON.stringify(from)).join(JSON.stringify(to))) as AnatomyPlan[];
  const setTo = (s: Set, name: string, v: unknown): void => { (s as unknown as { editComponentProperty(k: string, e: { defaultValue: unknown }): void }).editComponentProperty(keysOf(s).find((k) => k.split('#')[0] === name)!, { defaultValue: v }); };
  const other = planPaintVars(plans[0].root).find((v) => v !== plans[0].root.paints?.fills)!;
  for (const [record, why] of [[true, 'somebody changed it'], [false, 'Prism3 has no record of writing it']] as const) {
    const w = await world(record);
    labelIn(w.set, 0).characters = 'Buy now';
    const premise = defOf(w.set, 'label') === 'Buy now' && labelIn(w.set, 5).characters === 'Buy now';
    for (const [turn, choice] of [['first', 'keep'], ['second', 'keep'], ['third', 'overwrite']] as const) {
      const target: UpdateTarget = { def: 'tag', plans: plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: turn === 'second' ? 'space/0' : other }; return q; }) };
      const pre = await previewUpdate(w.host, [target]), res = await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { choices: { handEdits: choice } });
      const line = `1 default kept, as ${why}: "label"`, v = applyVerdict(res), o = res.outcomes[0];
      ok(v.ok && !o.content.length && !pre.sets[0].changes.some((c) => c.field === 'characters'), `typed/no fault #6417 (${record ? 'recorded' : 'no record'}, ${turn} update, ${choice}): no variant is said to change its words, or to have the wrong ones (${v.headline}; ${o.content[0] ?? 'nothing amiss'})`);
      ok(premise && defOf(w.set, 'label') === 'Buy now' && labelIn(w.set, 0).characters === 'Buy now' && labelIn(w.set, 5).characters === 'Buy now' && o.updated.length > 0,
        `typed/kept #6417 (${record ? 'recorded' : 'no record'}, ${turn} update, ${choice}): the words typed over a label are still there, and the variants are updated (${String(defOf(w.set, 'label'))}; ${o.updated.length} updated)`);
      // MUTATION: the two kinds sent as one list (`checkedSetOf`) → the `no record` lines.
      const told = checkedSetOf(pre.sets[0], 'tag'), got = JSON.stringify([told.defaults ?? null, told.unrecordedDefaults ?? null]);
      ok(got === (record ? '[["label"],null]' : '[null,["label"]]'), `#7203 typed/default (${record ? 'recorded' : 'no record'}, ${turn}, ${choice}): the row is told which default stays, and whether Prism3 knows who set it (${got})`);
      ok(previewVerdict(pre).lines.some((l) => l.includes(line)) && String(checkedSetOf(pre.sets[0], 'tag').rebuilds).includes(line) && v.lines.some((l) => l.includes(line)) && setResults(res)[0].edits === 1 && !o.misses.some((x) => x.includes('DRIFTED')),
        `typed/named #6417 (${record ? 'recorded' : 'no record'}, ${turn} update, ${choice}): the check, its row and the result name the property, and the receipt counts one edit (${v.lines[0]})`);
    }
  }
  {
    // Prism3's own words, never touched, still move with it, and move again.
    const w = await world(true);
    const at: unknown[] = [];
    let from = 'Tag';
    for (const to of ['Label', 'Chip']) { const r = await run(w, words('Tag', to)); at.push(defOf(w.set, 'label'), r.pre.sets[0].ownDefaults); from = to; }
    ok(from === 'Chip' && JSON.stringify(at) === JSON.stringify(['Label', undefined, 'Chip', undefined]), `typed/ours moves #6417: a default nobody changed takes each new version's words (${JSON.stringify(at)})`);
    // Typed over, then put back to what Prism3 last wrote: it's Prism3's again.
    setTo(w.set, 'label', 'Mine');
    await run(w, words('Tag', 'Pill'));
    const kept = defOf(w.set, 'label');
    setTo(w.set, 'label', 'Chip');
    await run(w, words('Tag', 'Pill'));
    ok(kept === 'Mine' && defOf(w.set, 'label') === 'Pill', `typed/put back #6417: words set back to the ones Prism3 wrote follow the next update (${String(kept)}, then ${String(defOf(w.set, 'label'))})`);
  }
  {
    const w = await world(true);
    setTo(w.set, 'check icon', false);
    const r = await run(w, dropped);
    ok(r.headline.startsWith('✓') && defOf(w.set, 'check icon') === false && r.lines.some((l) => l.includes('1 default kept, as somebody changed it: "check icon"')), `typed/switch #6417: a switch's default somebody turned off stays off, and is named (${String(defOf(w.set, 'check icon'))}; ${r.lines[0]})`);
    for (const bad of ['{', '[1]', 'null']) { w.set.setSharedPluginData('prism3', DEFAULTS_KEY, bad); ok(JSON.stringify(defaultsMade(w.set)) === '{}', `typed/unreadable #6417: ${bad} reads as nothing recorded`); }
  }
  {
    // A variant with no record can still be recorded: its words are the set's, and no reason to leave it out.
    const w = await world(true), m = (w.set.children as Node[])[0] as unknown as { setSharedPluginData(ns: string, k: string, v: string): void };
    labelIn(w.set, 0).characters = 'Buy now';
    m.setSharedPluginData('prism3', 'memberAsBuilt', '');
    const r = (await captureBaselines(w.host as never, [{ def: 'tag', plans }])).sets[0];
    ok(r.recorded === 1, `typed/captured #6417: Capture baseline records a variant whose label somebody typed over (${r.recorded}; ${r.skipped.find((x) => x.differences)?.reason ?? 'no difference'})`);
  }
  {
    // Tag is up to date and has no record, and the run writes another set. Tag's words are today's, so they are recorded then, and move later.
    const D = plansOf('divider'), red = D.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.opacity = 0.5; return q; });
    for (const typed of [false, true]) {
      const w = await world(false, PLANS, D);
      await applyComponentPlan(D, w.api);
      if (typed) labelIn(w.set, 0).characters = 'Buy now';
      const both: UpdateTarget[] = [{ def: 'tag', plans }, { def: 'divider', plans: red }];
      const res = await applyUpdate(w.host, w.api, both, previewHashOf(await previewUpdate(w.host, both)));
      const tag = res.outcomes.find((o) => o.def === 'tag');
      await run(w, words('Tag', 'Chip'));
      ok(!!res.version && !tag?.updated.length && defOf(w.set, 'label') === (typed ? 'Buy now' : 'Chip'), `typed/${typed ? 'not noted' : 'noted'} #6417: ${typed ? 'words somebody typed on an up-to-date set stay theirs' : "an up-to-date set's own words are recorded by a run that writes another, and follow the next version"} (${tag?.updated.length} updated; ${String(defOf(w.set, 'label'))})`);
    }
  }
  {
    // Each text property Prism3 has removed, with the words it shipped with, typed here. In a file with no record they are Prism3's, and any others hold the set.
    const GONE = [['toast', 'message', 'Status message'], ['list-item', 'label', 'List item'], ['list-item', 'text', 'List item'], ['rtl/list-item', 'label', 'List item'], ['banner', '↳ title text', 'Title'], ['banner', 'title text', 'Title']] as const;
    const wrong = GONE.filter(([def, name, word]) => wordsLost(def, name, `${name}#1:1`, word, {}) !== null || wordsLost(def, name, `${name}#1:1`, 'Mine', {})?.was !== word || wordsLost(def, name, `${name}#1:1`, word, { '#1:1': 'Older' })?.was !== 'Older');
    ok(!wrong.length && JSON.stringify(wordsLost('tag', 'gone', 'gone#1:1', 'x', {})) === '{}', `typed/former words #6417: on each of the ${GONE.length}, Prism3's own words go, and others hold the set (${wrong.map((x) => x.join(' ')).join('; ') || 'all'})`);
  }
  {
    // Figma closed right after the default was written: nothing the run does later is kept. A version with other words comes next.
    const w = await world(true), s = w.set as unknown as { editComponentProperty(k: string, e: object): string; setSharedPluginData(ns: string, k: string, v: string): void }, edit = s.editComponentProperty, write = s.setSharedPluginData;
    s.editComponentProperty = (k, e) => { const r = edit.call(w.set, k, e); s.setSharedPluginData = () => {}; return r; };
    await run(w, words('Tag', 'Label'));
    s.editComponentProperty = edit; s.setSharedPluginData = write;
    const between = defOf(w.set, 'label');
    await run(w, words('Tag', 'Chip'));
    ok(between === 'Label' && defOf(w.set, 'label') === 'Chip', `typed/closed #6417: a default written just before a close is still Prism3's to the next version (${String(between)}, then ${String(defOf(w.set, 'label'))})`);
  }
  {
    // An update that stops in the build has written the default already, and records it.
    const w = await world(true), target: UpdateTarget = { def: 'tag', plans: words('Tag', 'Label') };
    let yields = 0;
    const res = await applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target])), { chunk: 1, yieldTo: async () => { if (++yields === 3) throw new Error('the host stopped'); } });
    await run(w, words('Tag', 'Chip'));
    ok(!!res.outcomes[0]?.stopped && defOf(w.set, 'label') === 'Chip', `typed/stopped #6417: a default a stopped update wrote is still Prism3's at the next (${String(defOf(w.set, 'label'))})`);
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
      if (!record) {
        // #5930: no layer of Prism3's points at it, so it isn't a leftover of an unfinished run. With one that does, it is.
        ok(!p.blockers.length && !p.mergedSlots && JSON.stringify(p.keptProperties) === JSON.stringify([name]), `slot/kept in the check #5930: a second slot named "${name}" that none of Prism3's layers point at is named as kept, not merged (${JSON.stringify(p.keptProperties)}; ${JSON.stringify(p.mergedSlots)})`);
      }
      const leftover = slotsIn((w.set.children as Node[])[0])[0];
      Object.defineProperty(leftover, 'componentPropertyReferences', { configurable: true, value: { ...(leftover.componentPropertyReferences as object), slotContentId: `${name}#9:9` } });
      const l = (await previewUpdate(w.host, [target])).sets[0];
      if (record) {
        // Left by a build that didn't finish, a member still marked in progress says so: merged and named, as with no record.
        const m = (w.set.children as unknown as Set[])[0];
        m.setSharedPluginData('prism3', 'memberUpdating', '[]');
        const q = (await previewUpdate(w.host, [target])).sets[0];
        ok(!q.blockers.length && JSON.stringify(q.mergedSlots) === JSON.stringify([name]), `made/slot unfinished: with a variant still in progress, a second slot named "${name}" is merged and named, not refused (${JSON.stringify(q.mergedSlots)}; ${q.blockers[0] ?? 'not refused'})`);
        m.setSharedPluginData('prism3', 'memberUpdating', '');
      }
      if (record) ok(p.blockers.some((b) => b.includes(`"${name}"`) && b.includes('Rename yours')), `made/slot refused: a designer's slot property named "${name}" on a recorded set is refused by name, not merged away (${p.blockers[0] ?? 'not refused'})`);
      else ok(!l.blockers.length && JSON.stringify(l.mergedSlots) === JSON.stringify([name]), `made/slot named: with no record, a second slot named "${name}" that the build merges is named (${JSON.stringify(l.mergedSlots)}; ${l.blockers[0] ?? 'not refused'})`);
    }
  }
}
/* ── #5930: two properties of one name on a set, with a record and without. Prism3's is the one its own layers use. ── */
type Slot = Node & { insertChild(i: number, n: Node): void };
const refsIn = (n: Node): string[] => [...Object.values((n.componentPropertyReferences ?? {}) as Record<string, string>), ...(n.type === 'INSTANCE' ? [] : ((n.children ?? []) as Node[]).flatMap(refsIn))];
const usedBy = (s: Set): string[] => [...new Set((s.children as Node[]).flatMap(refsIn))];
const idOf = (k: string): string => k.slice(k.lastIndexOf('#'));
const defaultOf = (s: Set, k: string): unknown => (s.componentPropertyDefinitions as Record<string, { defaultValue: unknown }>)[k]?.defaultValue;
const named = (n: Node, name: string): Node[] => [...(n.name === name ? [n] : []), ...(n.type === 'INSTANCE' ? [] : ((n.children ?? []) as Node[]).flatMap((c) => named(c, name)))];
{
  /** Tag with a designer's own `label` beside Prism3's, listed before or after it. */
  const twin = async (record: boolean, listed: 'after' | 'before') => {
    const w = await world(record);
    const ours = keysOf(w.set).find((k) => k.startsWith('label#'))!;
    const theirs = `label${idOf(w.set.addComponentProperty('Mine', 'TEXT', 'mine'))}`;
    w.set.editComponentProperty(`Mine${idOf(theirs)}`, { name: 'label' });
    if (listed === 'before') { w.set.editComponentProperty(ours, { name: 'x' }); w.set.editComponentProperty(`x${idOf(ours)}`, { name: 'label' }); }
    if (keysOf(w.set).filter((k) => k.startsWith('label#')).join() !== (listed === 'after' ? [ours, theirs] : [theirs, ours]).join()) throw new Error('premise: the two are listed as asked');
    return { ...w, ours, theirs };
  };
  for (const record of [false, true]) for (const listed of ['after', 'before'] as const) {
    const w = await twin(record, listed);
    await applyComponentPlan(plans, w.api, { made: readMade(w.set) });
    const used = usedBy(w.set);
    ok(used.includes(w.ours) && !used.includes(w.theirs) && defaultOf(w.set, w.theirs) === 'mine', `own/not taken #5930: ${record ? 'with a record' : 'with no record'}, a designer's "label" listed ${listed} Prism3's, a build leaves Prism3's labels on Prism3's property (used ${used.filter((k) => k.startsWith('label')).join(', ')}; theirs ${w.theirs})`);
  }
  {
    // Their property is used more than Prism3's: two layers of that name on every variant, one ahead of Prism3's.
    for (const ats of [[0, 9], [9, 9]]) {
      const w = await twin(false, 'after');
      const members = w.set.children as (Node & { children: Node[] })[];
      for (const m of members) for (const at of ats) m.children.splice(at, 0, { id: `mine:${String(m.id)}:${at}`, type: 'TEXT', name: 'label', parent: m, characters: 'mine', componentPropertyReferences: { characters: w.theirs } } as unknown as Node);
      const t = twinsOf(w.set, plans, null).get('label');
      ok(t?.own === w.ours, `own/place #5930: a designer's own layers named "label", more of them than Prism3's, ${ats[0] ? 'after' : 'ahead of'} it, don't make their property Prism3's (${JSON.stringify(t)})`);
      if (!ats[0]) continue;
      await applyComponentPlan(plans, w.api);
      const left = members.flatMap((m) => named(m, 'label')).filter((n) => refsIn(n).includes(w.theirs)).length;
      ok(left === 2 * members.length && members.every((m) => refsIn(named(m.children.find((c) => c.name === 'content')!, 'label')[0]).includes(w.ours)), `own/layers #5930: a build leaves those layers on their property, and Prism3's on its own (${left} of ${2 * members.length})`);
    }
  }
  {
    // The record says which, though every one of Prism3's labels was pointed at theirs.
    const w = await twin(true, 'after');
    for (const m of w.set.children as Node[]) for (const n of named(m, 'label')) n.componentPropertyReferences = { characters: w.theirs };
    const t = twinsOf(w.set, plans, readMade(w.set)).get('label');
    ok(t?.own === w.ours && t.theirs.join() === w.theirs, `own/record #5930: where the set has a record, it says which is Prism3's (${JSON.stringify(t)})`);
  }
  for (const listed of ['after', 'before'] as const) {
    // An update on the set with no record: Prism3's default moves back, theirs doesn't, and only Prism3's is recorded.
    const w = await twin(false, listed);
    (w.set as unknown as { editComponentProperty(k: string, e: { defaultValue: string }): void }).editComponentProperty(w.ours, { defaultValue: 'Older' });
    w.set.setSharedPluginData('prism3', 'madeDefaults', JSON.stringify({ [w.ours.slice(w.ours.indexOf('#'))]: 'Older' }));
    const r = await run(w, plans);
    ok(defaultOf(w.set, w.theirs) === 'mine' && defaultOf(w.set, w.ours) === 'Tag', `own/default #5930: listed ${listed}, an update writes the default of Prism3's "label", never theirs (${String(defaultOf(w.set, w.ours))}, ${String(defaultOf(w.set, w.theirs))})`);
    const line = '1 property kept, as Prism3 has no record of adding it: "label"';
    ok(r.lines.some((l) => l.includes(line)) && readMade(w.set)!.includes(w.ours) && !readMade(w.set)!.includes(w.theirs), `own/recorded #5930: listed ${listed}, the result names it as kept, and only Prism3's is recorded as Prism3's (${r.lines[0]}; ${readMade(w.set)!.join(', ')})`);
  }
  for (const listed of ['after', 'before'] as const) for (const at of ['icon/close', SWAP_TARGET]) {
    // The same for an icon swap, whose default is a component's id. Theirs can be the very one Prism3's should have.
    const w = await world(false), edit = (k: string, e: object): void => (w.set as unknown as { editComponentProperty(k: string, e: object): void }).editComponentProperty(k, e);
    const comp = (name: string): string => String((w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[]).find((c) => c.name === name)!.id);
    const ours = keysOf(w.set).find((k) => k.startsWith(SWAP))!, theirs = `${SWAP}${idOf(w.set.addComponentProperty('Mine', 'INSTANCE_SWAP', comp(at)))}`;
    edit(`Mine${idOf(theirs)}`, { name: SWAP });
    if (listed === 'before') { edit(ours, { name: 'x' }); edit(`x${idOf(ours)}`, { name: SWAP }); }
    edit(ours, { defaultValue: comp('icon/more-horizontal') });
    edit(keysOf(w.set).find((k) => k.startsWith('label#'))!, { defaultValue: 'Older' });   // a default the check compares, so the set is updated
    await run(w, plans);
    ok(defaultOf(w.set, ours) === comp(SWAP_TARGET) && defaultOf(w.set, theirs) === comp(at) && usedBy(w.set).includes(ours) && !usedBy(w.set).includes(theirs),
      `own/swap #5930: listed ${listed} with ${at}, an update moves the default of Prism3's icon swap, never theirs (${String(defaultOf(w.set, ours))}, ${String(defaultOf(w.set, theirs))})`);
  }
  {
    // #6146 beside it: a label whose link was missing and that somebody typed on stays theirs, and the rest stay on Prism3's.
    const w = await twin(false, 'after'), label = named((w.set.children as Node[])[0], 'label')[0];
    label.componentPropertyReferences = {};
    Object.defineProperty(label, 'characters', { value: 'typed', writable: true, configurable: true, enumerable: true });   // the shim reads a linked text off its property
    await applyComponentPlan(plans, w.api);
    ok(label.characters === 'typed' && !refsIn(label).length && usedBy(w.set).includes(w.ours) && !usedBy(w.set).includes(w.theirs), `own/typed #5930: a label typed on while its link was missing keeps its words, and no label takes theirs (${String(label.characters)}; ${refsIn(label).join(', ') || 'not linked'})`);
  }
}
/** Five right-to-left sets (#5510), and the parts they nest. */
const RTL = rtlSets(['text-field', 'textarea', 'checkbox-row', 'radio-row', 'select'], componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[];
for (const { name: id, plans: P } of RTL) {
  const text = planSetProperties(P).find((p) => p.type === 'TEXT');
  if (!text) continue;
  const w = await world(false, P), ours = keysOf(w.set).find((k) => k.replace(/#[^#]*$/, '') === text.name)!;
  const theirs = `${text.name}${idOf(w.set.addComponentProperty('Mine', 'TEXT', 'mine'))}`;
  w.set.editComponentProperty(`Mine${idOf(theirs)}`, { name: text.name });
  await applyComponentPlan(P, w.api);
  const used = usedBy(w.set);
  ok(used.includes(ours) && !used.includes(theirs) && defaultOf(w.set, theirs) === 'mine', `own/right to left #5930: ${id}: with no record, a designer's "${text.name}" isn't taken for Prism3's (${ours}; theirs ${theirs})`);
}
{
  /** A slot a designer made in the first variant, with its own property, as Figma makes one: `at` 0 is ahead of Prism3's. */
  const mineIn = (s: Set, name: string, at: number): { slot: Node; key: string } => {
    const m = (s.children as (Slot & { createSlot(): Node })[])[0], slot = m.createSlot();
    slot.name = name;
    m.insertChild(at, slot);
    return { slot, key: String((slot.componentPropertyReferences as Record<string, string>).slotContentId) };
  };
  const slotKeysOf = (s: Set): string[] => { const d = s.componentPropertyDefinitions as Record<string, { type: string }>; return Object.keys(d).filter((k) => d[k].type === 'SLOT'); };
  const contentOf = (n: Node): string => String((n.componentPropertyReferences as Record<string, string> | null)?.slotContentId);
  // Accordion's slot property has its layer's name, and Banner's has one of its own.
  for (const id of ['accordion', 'banner']) {
    const P = plansOf(id), want = planSetProperties(P).find((p) => p.type === 'SLOT') as { name: string; layer?: string };
    for (const name of [...new Set([want.name, want.layer ?? want.name])]) for (const at of [0, 9]) for (const how of ['build', 'update'] as const) {
      const w = await world(false, P);
      const ours = slotKeysOf(w.set)[0], planned = (w.set.children as Node[]).flatMap(slotsIn);
      const mine = mineIn(w.set, name, at);
      let said = '';
      if (how === 'build') await applyComponentPlan(P, w.api);
      else {
        const target: UpdateTarget = { def: id, plans: P };
        const pre = await previewUpdate(w.host, [target], undefined);
        const res = await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { choices: { handEdits: 'keep' } });
        said = applyVerdict(res).lines.join(' | ');
        ok(pre.sets[0].keptProperties?.includes(name) === true && !pre.sets[0].mergedSlots, `slot/named #5930: ${id}: the check says a designer's slot "${name}" is kept (${JSON.stringify(pre.sets[0].keptProperties)}; ${said.slice(0, 160)})`);
      }
      const now = slotKeysOf(w.set);
      ok(now.length === 2 && now.includes(mine.key) && contentOf(mine.slot) === mine.key && now.some((k) => idOf(k) === idOf(ours)) && planned.every((n) => idOf(contentOf(n)) === idOf(ours)),
        `slot/kept #5930: ${id}, ${how}: a designer's slot "${name}" ${at ? 'after' : 'ahead of'} Prism3's, on a set with no record, keeps its property and its link, and Prism3's slots keep theirs (${now.join(', ')}; theirs ${mine.key}, on ${contentOf(mine.slot)})`);
    }
    {
      // One nothing uses stays too, and a build doesn't report it as one of Prism3's that nothing points at.
      const w = await world(false, P);
      const mine = mineIn(w.set, want.name, 9);
      mine.slot.componentPropertyReferences = {};
      const r = await applyComponentPlan(P, w.api);
      ok(slotKeysOf(w.set).includes(mine.key) && !r.misses.some((m) => m.includes('ORPHAN')), `slot/unused kept #5930: ${id}: a second slot property that no layer uses stays (${slotKeysOf(w.set).join(', ')}; ${r.misses.find((m) => m.includes('ORPHAN')) ?? 'not reported'})`);
    }
    {
      // #5894: somebody else's build makes the set while this one runs, and a designer adds a slot property to it before this one joins it.
      const w = await world(false, P);
      (w.set as unknown as { remove(): void }).remove();
      let k = 0, mine: { slot: Node; key: string } | undefined, joined: Set | undefined;
      await applyComponentPlan(P, w.api, { chunk: 1, yieldTo: async () => {
        if (++k !== 2) return;
        await applyComponentPlan(P, w.api);
        joined = w.host.root.findAllWithCriteria({ types: ['COMPONENT_SET'] })[0] as unknown as Set;
        mine = mineIn(joined, want.name, 9);
        mine.slot.componentPropertyReferences = {};
      } });
      ok(!!joined && slotKeysOf(joined).length === 2 && slotKeysOf(joined).includes(mine!.key), `slot/joined #5930: ${id}: a designer's slot property on a set this build joins stays (${joined && slotKeysOf(joined).join(', ')}; theirs ${mine?.key})`);
    }
    {
      // An unfinished run's: every variant's slot but the first two made again, each on a property of its own. One is left.
      const w = await world(false, P);
      const ours = slotKeysOf(w.set)[0], all = (w.set.children as Node[]).flatMap(slotsIn);
      const mine = mineIn(w.set, want.layer ?? want.name, 9);
      for (const n of all.slice(2)) {
        const refs = { ...(n.componentPropertyReferences as object) };
        n.componentPropertyReferences = {};
        n.name = want.layer ?? want.name;
        (w.set as unknown as { _slotProp(n: Node): void })._slotProp(n);
        n.componentPropertyReferences = { ...refs, slotContentId: contentOf(n) };
      }
      const had = slotKeysOf(w.set).length;
      await applyComponentPlan(P, w.api);
      const now = slotKeysOf(w.set);
      ok(all.length > 2 && had === all.length && now.length === 2 && now.includes(mine.key) && all.every((n) => idOf(contentOf(n)) === idOf(ours)), `slot/leftovers merged #5930: ${id}: ${had - 2} slot properties an unfinished run left are still merged into the first, and a designer's stays (${had} before, now ${now.join(', ')})`);
    }
  }
  for (const id of ['accordion', 'banner']) for (const how of ['update', 'stopped update', 'build'] as const) {
    // Figma refuses the one delete of a second slot property an unfinished run left. It stays Prism3's: the next write deletes it, and
    // no update refuses the set over it. A designer's own, which nothing uses, stays throughout.
    const P = plansOf(id), want = planSetProperties(P).find((p) => p.type === 'SLOT') as { name: string; layer?: string }, layer = want.layer ?? want.name;
    for (const designers of [false, true]) {
      const w = await world(false, P), last = (w.set.children as Node[]).flatMap(slotsIn).at(-1)!;
      const before = { ...(last.componentPropertyReferences as object) };
      last.componentPropertyReferences = {}; last.name = layer;
      (w.set as unknown as { _slotProp(n: Node): void })._slotProp(last);
      const extra = contentOf(last);
      last.componentPropertyReferences = { ...before, slotContentId: extra };
      const mine = designers ? mineIn(w.set, layer, 9) : undefined;
      if (mine) mine.slot.componentPropertyReferences = {};
      const target: UpdateTarget = { def: id, plans: P }, real = w.set.deleteComponentProperty;
      // A later plan, so the next update has every variant to write.
      const later: UpdateTarget = { def: id, plans: P.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.bound = { ...q.root.bound, itemSpacing: 'space/0' }; return q; }) };
      const update = async (target: UpdateTarget): Promise<{ sets: readonly { mergedSlots?: string[]; blockers: string[] }[] }> => { const pre = await previewUpdate(w.host, [target]); stopped = (await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { choices: { handEdits: 'keep' } })).outcomes[0]?.stopped; return pre; };
      let refused = 0, stopped: string | undefined;
      w.set.deleteComponentProperty = (k) => { if (k === extra) { refused++; throw new Error('Figma refused'); } real.call(w.set, k); };
      if (how === 'build') {
        // As `main.ts` records after one.
        const was = keysOf(w.set), leftover = leftoverSlots(w.set, P, readMade(w.set));
        await applyComponentPlan(P, w.api, { made: readMade(w.set) });
        const left = slotsLeft(w.set, P, was, leftover);
        ok(left.join() === extra, `slot/refused, build #5930: ${id}${designers ? ", beside a designer's" : ''}: the slot property still there is known to be Prism3's (${left.join()}; ${extra})`);
        recordMade(w.set, P, was, leftover);
      } else if (how === 'update') await update(target);
      else {
        // It stops once the slots are merged: the host throws once as the build next reads the set's variants.
        const kids = w.set.children;
        let threw = false;
        Object.defineProperty(w.set, 'children', { configurable: true, enumerable: true, get: () => { if (refused && !threw) { threw = true; throw new Error('the host stopped'); } return kids; } });
        await update(later);
        Object.defineProperty(w.set, 'children', { value: kids, writable: true, configurable: true, enumerable: true });
        ok(!!stopped, `slot/refused, premise #5930: ${id}: the update stopped after the merge (${stopped})`);
      }
      const recorded = readMade(w.set) ?? [];
      ok(refused === 1 && slotKeysOf(w.set).includes(extra) && recorded.includes(extra) && (!mine || !recorded.includes(mine.key)), `slot/refused #5930: ${id}, ${how}${designers ? ", beside a designer's" : ''}: a leftover Figma wouldn't delete is recorded as Prism3's, and a designer's isn't (${recorded.join(', ')}; ${extra}${mine ? `, theirs ${mine.key}` : ''})`);
      w.set.deleteComponentProperty = real;
      if (designers) await applyComponentPlan(P, w.api, { made: readMade(w.set) });
      else {
        const pre = await update(later), after = (await previewUpdate(w.host, [later])).sets[0];
        ok(!pre.sets[0].blockers.length && !after.blockers.length && setUpToDate(after), `slot/recovers #5930: ${id}, ${how}: the next update isn't refused, and leaves the set up to date (${[...pre.sets[0].blockers, ...after.blockers].join('; ') || 'no blocker'})`);
      }
      ok(!slotKeysOf(w.set).includes(extra) && slotKeysOf(w.set).length === (mine ? 2 : 1) && (!mine || slotKeysOf(w.set).includes(mine.key)), `slot/recorded leftover #5930: ${id}, ${how}${designers ? ", beside a designer's" : ''}: the next ${designers ? 'build' : 'update'} deletes the leftover its record names, and nothing else (${slotKeysOf(w.set).join(', ')}; ${extra}${mine ? `, theirs ${mine.key}` : ''})`);
    }
  }
  {
    // With a record that lacks it and no run unfinished, a property one of Prism3's slots was pointed at is still theirs.
    const P = plansOf('banner'), w = await world(true, P);
    const mine = mineIn(w.set, 'body content', 9), slot = (w.set.children as Node[]).flatMap(slotsIn)[0];
    mine.slot.componentPropertyReferences = {};
    slot.componentPropertyReferences = { ...(slot.componentPropertyReferences as object), slotContentId: mine.key };
    await applyComponentPlan(P, w.api, { made: readMade(w.set) });
    ok(slotKeysOf(w.set).includes(mine.key), `slot/record #5930: on a set whose record lacks it, a designer's slot property isn't deleted, though one of Prism3's slots was on it (${slotKeysOf(w.set).join(', ')})`);
  }
  {
    // #6143 beside it: this set's own record, with every property it names gone. It still says a second slot isn't Prism3's, and a
    // second "label" is refused by an update and left alone by a build. Mutation: a record sharing no id never read → both.
    const gone = (s: Set): void => s.setSharedPluginData('prism3', MADE_KEY, JSON.stringify(['gone#9:9', `set:${String((s as unknown as { id: unknown }).id)}`]));
    const P = plansOf('banner'), w = await world(false, P), mine = mineIn(w.set, 'body content', 9), slot = (w.set.children as Node[]).flatMap(slotsIn)[0];
    mine.slot.componentPropertyReferences = {};
    slot.componentPropertyReferences = { ...(slot.componentPropertyReferences as object), slotContentId: mine.key };
    gone(w.set);
    await applyComponentPlan(P, w.api, { made: readMade(w.set) });
    ok(slotKeysOf(w.set).includes(mine.key), `slot/all replaced #5930: where the set's record names none of the properties there now, a second slot property isn't deleted (${slotKeysOf(w.set).join(', ')})`);
    const t = await world(false), used = keysOf(t.set).find((k) => k.startsWith('label#'))!, second = `label${idOf(t.set.addComponentProperty('Mine', 'TEXT', 'mine'))}`;
    t.set.editComponentProperty(`Mine${idOf(second)}`, { name: 'label' });
    gone(t.set);
    const pre = await previewUpdate(t.host, [{ def: 'tag', plans }]);
    await applyComponentPlan(plans, t.api, { made: readMade(t.set) });
    ok(readMade(t.set)?.length === 1 && pre.sets[0].blockers.some((b) => b.includes('"label"')) && usedBy(t.set).includes(used) && !usedBy(t.set).includes(second), `own/all replaced #5930: of two called "label" there, an update refuses the set by name, and a build leaves its labels where they are (${pre.sets[0].blockers.join('; ')})`);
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
  for (const [what, ledger] of [['drop', [{ def: 'tag', kind: 'drop', axis: 'extra', issue: 1 }]], ['merge', [{ def: 'tag', kind: 'merge', axis: 'extra', into: 'a', gone: [], issue: 1 }]],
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
