/**
 * THE ICONS SOMEBODY CHOSE FOR A SWAP PROPERTY ARE KEPT (#5929, owner decision Q-HE8 A), against the shim.
 *
 *   npx tsx apps/plugin/test-swap-options.ts
 *
 * Prism3 writes every core icon in the file as the preferred values of each of its icon swaps (#4164). Tag is built by the real executor, then checked and
 * updated as `main.ts` does it. A person's list is typed here, as component keys, and read back off the set's own definitions.
 *
 * INDEPENDENCE (docs/34): what the list should be is the file's icons by name, read here off its components, never `iconOptions`.
 *
 * Mutations, each failing by name:
 *   · the executor not asking (`optionsWas` in its icon swaps) → `kept/…`, `no record/…`, `put back/theirs again`; always leaving a list → `ours/follows`;
 *   · nothing recorded after a write (`recordOptions`) → `ours/follows`, `kept/recorded …`;
 *   · the check not asking → every `… named`;
 *   · a recorded list compared with its record alone (`today` not asked first) → `today's/…`; what was written recorded, not what was kept → `kept fewer/…`;
 *   · a list with no record taken for Prism3's → `no record/…`; an empty one taken for somebody's → `cleared/…`;
 *   · a property of somebody's own under this name not told apart (`opts.made`) → `own property/kept`;
 *   · `noteLists` doing nothing → `noted/follows`; taking any list → `noted/a person's`; not called in `applyUpdate` → `lists/noted` in `test-icon-retire.ts`;
 *   · the record not following a removed icon (`unlist`) → `lists/record follows` in `test-icon-retire.ts`.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { noteLists } from './src/icon-retire';
import { recordMade } from './src/made-properties';
import { applyComponentPlan } from './src/write-components';
import { checkedSetOf, previewUpdate, previewVerdict, setUpToDate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, setResults, type ApplyHost } from './src/update-apply';
import { makeShim, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the shim stands for `figma`, as in the suites beside this one
type Any = any;
type P = AnatomyPlan['root'];
const SWAP = '↳ swap leading icon', RECORD = 'madeOptions', FILLS = ['color/first/fill', 'color/second/fill'];
const comps = (n: P): string[] => [n.swapTarget, n.nestTarget, ...(n.children ?? []).flatMap(comps)].filter((x): x is string => !!x);
const plans = figmaAnatomySet(componentDefs.find((d) => d.id === 'tag')!, { swapTarget: SWAP_TARGET }).slice(0, 4);

const world = async () => {
  const page: Page = { children: [] };
  const shim = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', ...FILLS])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', 'icon/bell', 'icon/close', 'icon/home', ...plans.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  await applyComponentPlan(plans, shim);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Any, added: Any[] = [];
  recordMade(set, plans, []);
  let rekeyed = false;
  const find = shim.root.findAllWithCriteria;
  const findAllWithCriteria = (c: { types: string[] }): Any[] => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : [...find(c), ...(c.types.includes('COMPONENT') ? added : [])].map((n: Any) => (rekeyed && String(n.name).startsWith('icon/') ? Object.create(n, { key: { value: `new ${n.key}` } }) : n)));
  const api = { ...shim, root: { ...shim.root, findAllWithCriteria } } as Any, host = api as ApplyHost;
  const icons = (): Any[] => (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Any[]).filter((c) => String(c.name).startsWith('icon/'));
  /** Every icon in the file but the placeholder, by name: what Prism3 offers. */
  const every = (): string[] => icons().filter((c) => c.name !== 'icon/placeholder').sort((a, b) => (a.name < b.name ? -1 : 1)).map((c) => c.key);
  const key = (): string => Object.keys(set.componentPropertyDefinitions).find((k) => k.startsWith(`${SWAP}#`))!;
  const list = (): string[] => (set.componentPropertyDefinitions[key()].preferredValues ?? []).map((v: { key: string }) => v.key);
  const choose = (keys: string[]): void => { set.editComponentProperty(key(), { preferredValues: keys.map((k) => ({ type: 'COMPONENT', key: k })) }); };
  const bell = (): string[] => [icons().find((c) => c.name === 'icon/bell').key];
  const addIcon = (name: string): void => { added.push({ type: 'COMPONENT', name, key: `K:${name}`, id: `N:${name}`, parent: page, children: [] }); };
  const forget = (): void => set.setSharedPluginData('prism3', RECORD, '');
  const update = async (turn: number, handEdits: 'keep' | 'overwrite' = 'keep') => {
    const t: UpdateTarget[] = [{ def: 'tag', plans: plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: FILLS[turn % 2] }; return q; }) }];
    const pre = await previewUpdate(host, t), res = await applyUpdate(host, api, t, previewHashOf(pre), { choices: { handEdits } });
    if (res.outcomes[0].updated.length !== plans.length) throw new Error(`premise: ${res.outcomes[0].updated.length} of ${plans.length} updated`);
    return { said: (line: string): boolean => [previewVerdict(pre).lines.join(), String(checkedSetOf(pre.sets[0], 'tag').rebuilds), applyVerdict(res).lines.join()].every((x) => x.includes(line)),
      quiet: !applyVerdict(res).lines.join().includes('Preferred values'), line: applyVerdict(res).lines[0], edits: setResults(res)[0].edits, ok: applyVerdict(res).ok, settled: setUpToDate((await previewUpdate(host, t)).sets[0]) };
  };
  /** Every icon under a new key, and each list pointed at it. */
  const rekey = (): void => { rekeyed = true; choose(every()); };
  return { set, host, rekey, every, list, choose, bell, addIcon, forget, update, key };
};
const same = (a: string[], b: string[]): boolean => JSON.stringify(a) === JSON.stringify(b);
const LINE = `Preferred values kept on 1 property, as somebody changed them: "${SWAP}"`, UNKNOWN = `Preferred values kept on 1 property, as Prism3 has no record of writing them: "${SWAP}"`;

console.log('The icons somebody chose for a swap property (#5929)');
for (const [why, line, record] of [['recorded', LINE, true], ['no record', UNKNOWN, false]] as const) {
  const w = await world();
  const premise = same(w.list(), w.every()) && w.list().length > 2;
  if (!record) w.forget();
  w.choose(w.bell());
  for (const [turn, choice] of [[0, 'keep'], [1, 'keep'], [2, 'overwrite']] as const) {
    const r = await w.update(turn, choice), arm = record ? `kept/${why}` : why;
    ok(premise && same(w.list(), w.bell()) && r.ok && r.settled, `${arm}${record ? ',' : '/kept,'} update ${turn + 1}, ${choice}: the one icon they chose is still all it offers, and the set is up to date (${w.list().join()})`);
    ok(r.said(line) && r.edits === 1, `${arm}${record ? ',' : '/kept,'} update ${turn + 1}, ${choice} named: the check, its row and the result name the property, and the receipt counts one edit (${r.line}; ${r.edits})`);
  }
}
{
  // Every other way to change a list: a shorter one, another order, and one with a component of their own.
  for (const [what, change] of [['one taken off', (l: string[]) => l.slice(1)], ['another order', (l: string[]) => [...l].reverse()], ['one of their own added', (l: string[]) => [...l, 'K:their own']]] as const) {
    const w = await world(), theirs = change(w.every());
    w.choose(theirs);
    const r = await w.update(0);
    ok(same(w.list(), theirs) && r.said(LINE), `kept/recorded ${what}: it stays, and is named (${w.list().length} of ${w.every().length})`);
  }
}
{
  const w = await world();
  w.addIcon('icon/zebra');
  const r = await w.update(0);
  ok(same(w.list(), w.every()) && w.list().includes('K:icon/zebra') && r.quiet, `ours/follows: a list nobody changed takes an icon the file gained, and nothing is said (${w.list().length}; ${r.line})`);
  w.addIcon('icon/yak');
  await w.update(1);
  ok(same(w.list(), w.every()) && w.list().includes('K:icon/yak'), `ours/follows again: and the next one (${w.list().length})`);
}
{
  // Two ways a recorded list comes to differ from its record and still be just what Prism3 would write (#7195 review).
  const w = await world();
  w.addIcon('icon/zebra'); w.choose(w.every());
  const a = await w.update(0), b = await (w.addIcon('icon/yak'), w.update(1));
  ok(a.quiet && b.quiet && same(w.list(), w.every()) && w.list().includes('K:icon/yak'), `today's/added by hand: a list somebody brought up to date themselves isn't called theirs, and takes the next icon (${a.line}; ${w.list().length} of ${w.every().length})`);
  const c = await world();
  c.rekey();
  const d = await c.update(0), e = await (c.addIcon('icon/yak'), c.update(1));
  ok(d.quiet && e.quiet && same(c.list(), c.every()) && c.list().includes('new K:icon/yak'), `today's/new keys: nor is one in a copied file whose icons, and lists, have new keys (${d.line}; ${c.list().length} of ${c.every().length})`);
}
{
  // A host that keeps fewer than it was given. The next run tries again, and calls nothing somebody's.
  const w = await world(), real = w.set.editComponentProperty;
  w.addIcon('icon/zebra');
  w.set.editComponentProperty = (k: string, e: { preferredValues?: unknown[] }) => real.call(w.set, k, e.preferredValues ? { ...e, preferredValues: e.preferredValues.slice(0, 2) } : e);
  await w.update(0);
  const few = w.list().length;
  w.set.editComponentProperty = real;
  const r = await w.update(1);
  ok(few === 2 && r.quiet && same(w.list(), w.every()), `kept fewer/tried again: a list Figma cut short is written again at the next update (${few}, then ${w.list().length} of ${w.every().length})`);
}
for (const record of [true, false]) {
  const w = await world();
  if (!record) w.forget();
  w.choose([]);
  const r = await w.update(0);
  ok(same(w.list(), w.every()) && r.quiet, `cleared/${record ? 'recorded' : 'no record'}: an emptied list is filled again, which is how to have Prism3's back (${w.list().length})`);
}
{
  const w = await world(), ours = w.list();
  w.choose(w.bell()); await w.update(0);
  w.choose(ours); w.addIcon('icon/zebra'); await w.update(1);
  ok(same(w.list(), w.every()), `put back/follows: a list set back to the one Prism3 wrote is Prism3's again (${w.list().length})`);
  w.choose(w.bell()); await w.update(2);
  ok(same(w.list(), w.bell()), `put back/theirs again: and changed once more, it is theirs (${w.list().length})`);
}
{
  // Their own property under Prism3's name, in place of the one they deleted.
  const w = await world();
  const was = w.set.componentPropertyDefinitions[w.key()].defaultValue;
  w.set.deleteComponentProperty(w.key());
  w.set.addComponentProperty(SWAP, 'INSTANCE_SWAP', was);
  w.choose(w.every());
  await w.update(0);
  w.addIcon('icon/zebra');
  await w.update(1);
  ok(!w.list().includes('K:icon/zebra') && w.list().length === w.every().length - 1, `own property/kept: a property of their own under that name keeps its list, even one that matches Prism3's (${w.list().length} of ${w.every().length})`);
}
{
  // A file from before the record: what a run notes before it adds an icon is what lets the next one offer it.
  const w = await world();
  w.forget();
  noteLists(w.host.root as Any);
  w.addIcon('icon/zebra');
  const r = await w.update(0);
  ok(same(w.list(), w.every()) && w.list().includes('K:icon/zebra') && r.quiet, `noted/follows: with no record, a list that was today's when it was noted takes an icon added after (${w.list().length} of ${w.every().length})`);
}
{
  const w = await world();
  w.forget();
  w.choose(w.bell());
  noteLists(w.host.root as Any);
  const before = w.set.getSharedPluginData('prism3', RECORD);
  w.choose(w.every());
  noteLists(w.host.root as Any);
  ok(before === '' && w.set.getSharedPluginData('prism3', RECORD) !== '', `noted/a person's: a list that isn't today's is never recorded as Prism3's, and one that is, is (${before || 'none'})`);
  for (const [i, bad] of ['{', '[1]', 'null'].entries()) { w.set.setSharedPluginData('prism3', RECORD, bad); w.choose(w.bell()); await w.update(i); ok(same(w.list(), w.bell()), `unreadable/${bad}: reads as nothing recorded, and their list stays`); }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
