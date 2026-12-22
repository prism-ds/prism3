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
 *   · `recordMade` claiming a property that was there before → `made/not claimed`.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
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
const plans = figmaAnatomySet(componentDefs.find((d) => d.id === 'tag')!, { swapTarget: SWAP_TARGET });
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
type Set = Node & { addComponentProperty(n: string, t: string, d: unknown): string; editComponentProperty(k: string, e: { name: string }): void; getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
const world = async (record: boolean) => {
  const page: Page = { children: [] };
  const all = [...plans, ...dropped];
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(plans, api);
  if (built.misses.length) throw new Error(`premise: tag built with ${built.misses.length} miss(es): ${built.misses[0]}`);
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
  return { pre, row: checkedSetOf(pre.sets[0], 'tag'), check: previewVerdict(pre).lines, lines: applyVerdict(res).lines, after: (await previewUpdate(w.host, [target])).sets[0] };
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
  await run(w, dropped);
  ok(namesOf(w.set).includes('My icon'), `made/renamed kept: one of Prism3's that a designer renamed stays (${namesOf(w.set).join(', ')})`);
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
    const swapped = { ...rest, [record ? 'label#900:1' : key]: { ...label, type: 'BOOLEAN' } };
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
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
