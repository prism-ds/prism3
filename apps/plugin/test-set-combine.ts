/**
 * THREE SETS COMBINED INTO ONE (#5629, owner decision C): the check and the update, over a file that holds the old Flush
 * icon button sets. What each case holds:
 *
 *   `all three`   the neutral set is renamed and gains `tone=neutral` with every id kept; the primary set steps aside, its
 *                 placed instances move to `tone=primary` with their icon and size; primary and destructive are kept,
 *                 marked deprecated, never removed; the six hosts' nested buttons stay on the member they were on.
 *   `primary only`  the set under the combined id is primary, so its members land on `tone=primary`, never neutral.
 *   `stopped`     a run that stopped before the instances moved finishes on the next one.
 *   `edited`      an instance of a variant someone edited by hand stays, and is counted.
 *   `scoped`      a Toast updated without the flush icon button is refused by name, never built with nothing in its place.
 *   `carried`     what is set on a placed button (colors, links, notes) is there after, whatever the swap dropped (#6846).
 *   `refused`     one Figma won't take a change on stays on the old set, whole, and the run goes on (#6846).
 *   `not ours`    a designer's own set under one of the names is never renamed or marked.
 *
 * EXPECTED is typed here (ids read off the file before the run, names and counts as literals). ACTUAL is the file after.
 * THE OLD SETS are today's plans with the tone taken off, named as the old ids; destructive is neutral's plan on the
 * destructive roles. A PLACED INSTANCE is modeled as the host holds one, in the worst case: `swapComponent` resets its
 * properties to the new set's defaults, under the new set's property ids, and takes the new main's size.
 *
 * Mutations, each failing by name: `planDefault.set(cb.axis, cb.own)` dropped → `primary only/ids`; `locateSets`'s `aside`
 * test dropped → `all three/neutral ids`; the `moveInstances` write-back dropped → `all three/icons`; `takeOver`'s mark
 * dropped → `all three/kept`; `putBack` writing nothing → `carried/dropped, …`; its links not mapped → `carried/kept, own links`;
 * `stuck` not shared by a family → `can't be written/untouched`; `back` kept by button, not family → `copies/B`, `copies/not moved`;
 * what a copy inherits read neither way (`copiedFrom` in `listsOn`, and `LOOK`) → `copies/on its own variant`; the swap back dropped from `moveInstances` → `refused/whole`; `stuck` not read → `can't be written/untouched`; `!p.combine` dropped from `noChanges` or the carry-only push → `stopped/finished`.
 */
import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, componentDefs, type AnatomyPlan } from '@prism3/engine/components';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { NS } from './src/persist-figma';
import { prebuildDependencies, SWAP_TARGET } from './src/build-deps';
import { moveInstances } from './src/set-combine';
import { makeShim, type Node, type Page } from './component-shim';
import { breakingOf, breakingSummary, DEPRECATED_MARK, previewLine, previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

import { reduceFailure } from '../studio/src/state/report';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string): void => console.log(`\n${s}`);

const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const NEW = plansOf('flush-icon-button');
const HOSTS = ['toast', 'counter', 'breadcrumb-item'];
/** An old set's plans: the tone's members with the axis off, under the old id. */
const oldSet = (id: string, tone: string, swap: (s: string) => string = (s) => s): AnatomyPlan[] => NEW.filter((p) => p.coord.tone === tone).map((p) => {
  const q = JSON.parse(swap(JSON.stringify(p))) as AnatomyPlan;
  delete (q.coord as Record<string, string>).tone;
  q.gridAxisOrder = q.gridAxisOrder.filter((a) => a !== 'tone');
  q.component = id;
  return q;
});
const OLD = {
  'flush-icon-button-neutral': oldSet('flush-icon-button-neutral', 'neutral'),
  'flush-icon-button': oldSet('flush-icon-button', 'primary'),
  'flush-icon-button-destructive': oldSet('flush-icon-button-destructive', 'neutral', (s) => s.replace(/interactive\/neutral\//g, 'interactive/destructive/')),
} as const;
type OldId = keyof typeof OLD;
/** A host as an older file drew it: its close or stepper nests the neutral set, with no tone. */
const oldHost = (id: string): AnatomyPlan[] => plansOf(id).map((p) => {
  const back = (n: AnatomyPlan['root']): void => {
    const x = n as unknown as { nestTarget?: string; nestVariant?: Record<string, string>; children?: AnatomyPlan['root'][] };
    if (x.nestTarget === 'flush-icon-button') { x.nestTarget = 'flush-icon-button-neutral'; delete x.nestVariant!.tone; }
    (x.children ?? []).forEach(back);
  };
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  back(q.root);
  return q;
});
type PN = { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: unknown[] };
const names = (n: PN): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as PN[]).flatMap(names),
];

const file = async (sets: readonly OldId[], hosts: readonly string[] = []) => {
  const page: Page = { children: [] };
  const before = [...sets.map((id) => OLD[id]), ...hosts.map(oldHost)];
  const all = [...before.flat(), ...NEW, ...hosts.flatMap(plansOf)];
  const shim = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => names(p.root as unknown as PN))])].filter((n) => !n.startsWith('flush-icon-button')),
    page, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true, compTexts: { button: { label: 'Button' }, title: { 'title text': 'Title' } },
  }) as any;
  // THE PLACED INSTANCES, reached from their main as Figma reaches them. Set on every component as it is made, so the
  // members an update adds answer too.
  const placed: any[] = [];
  const api = { ...shim, createComponentFromNode: (n: Node): Node => {
    const c = shim.createComponentFromNode.call(shim, n);
    Object.defineProperty(c, 'getInstancesAsync', { configurable: true, enumerable: false, value: async () => placed.filter((i) => i.mainComponent === c) });
    return c;
  } } as any;
  for (const plans of before) {
    const r = await applyComponentPlan(plans, api);
    if (r.misses.length) throw new Error(`premise: ${plans[0].component} built with ${r.misses.length} miss(es): ${r.misses[0]}`);
  }
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (name: string): Node | undefined => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name);
  const setOf = (m: Node): Node | undefined => page.children.find((n) => n.type === 'COMPONENT_SET' && ((n.children ?? []) as Node[]).includes(m));
  const swapKey = (m: Node): string => Object.keys((setOf(m)?.componentPropertyDefinitions ?? {}) as object).find((k) => k.startsWith('swap icon'))!;
  const place = (setName: string, member: string, o: { icon?: string; parent?: unknown; width?: number; fields?: string[] } = {}): any => {
    const m = ((set(setName)!.children ?? []) as Node[]).find((c) => c.name === member)!;
    const i: any = {
      type: 'INSTANCE', id: `placed:${placed.length + 1}`, name: setName, parent: o.parent ?? { type: 'PAGE' }, mainComponent: m, swaps: 0,
      width: o.width ?? Number(m.width), height: o.width ?? Number(m.height), overrides: o.fields ? [{ id: 'x', overriddenFields: o.fields }] : [],
      componentProperties: { [swapKey(m)]: { type: 'INSTANCE_SWAP', value: o.icon ?? 'default-icon' }, state: { type: 'VARIANT', value: 'rest' } },
      resize(w: number, h: number) { this.width = w; this.height = h; },
      setProperties(p: Record<string, unknown>) { for (const [k, v] of Object.entries(p)) { if (!(k in this.componentProperties)) throw new Error(`no property ${k}`); this.componentProperties[k].value = v; } },
      swapComponent(c: Node) {
        this.mainComponent = c; this.swaps++; this.width = Number(c.width); this.height = Number(c.height);
        this.componentProperties = { [`${swapKey(c)}`]: { type: 'INSTANCE_SWAP', value: 'default-icon' }, state: { type: 'VARIANT', value: 'rest' } };
      },
    };
    placed.push(i);
    return i;
  };
  const ids = (name: string): Map<string, string> => new Map(((set(name)?.children ?? []) as Node[]).map((m) => [String(m.name), `${String(m.id)} ${String(m.key)}`]));
  return { page, api, host, set, setOf, place, placed, ids, swapKey };
};
type File = Awaited<ReturnType<typeof file>>;
const run = async (w: File, targets: UpdateTarget[], choices?: Parameters<typeof applyUpdate>[4] extends infer O ? (O extends { choices?: infer C } ? C : never) : never) => {
  const pre = await previewUpdate(w.host, targets);
  return { pre, res: await applyUpdate(w.host, w.api, targets, previewHashOf(pre), choices ? { choices } : undefined) };
};
const FLUSH: UpdateTarget = { def: 'flush-icon-button', plans: NEW };
const REST = 'shape=flush, size=medium, state=rest, surface=default';
const same = (a: string, b: string): boolean => a.split(', ').sort().join() === b.split(', ').sort().join();
const memberLike = (w: File, set: string, coord: string): string => [...w.ids(set).keys()].find((n) => same(n, coord))!;
const description = (n: Node | undefined): string => String((n as { description?: unknown } | undefined)?.description ?? '');
const inTone = (was: Map<string, string>, now: Map<string, string>, tone: string): string[] =>
  [...was].filter(([n, id]) => [...now].find(([m]) => same(m, `${n}, tone=${tone}`))?.[1] !== id).map(([n]) => n);

section('all three — a file with every old set, buttons placed from each, and hosts that nest the neutral one (#5629)');
{
  const w = await file(['flush-icon-button', 'flush-icon-button-destructive', 'flush-icon-button-neutral'], HOSTS);
  const was = { n: w.ids('flush-icon-button-neutral'), p: w.ids('flush-icon-button'), d: w.ids('flush-icon-button-destructive') };
  ok(was.n.size === 60 && was.p.size === 60 && was.d.size === 60, `premise: the file holds three sets of 60 (${was.n.size}, ${was.p.size}, ${was.d.size})`);
  const nestIds = (): Map<string, string> => {
    const out = new Map<string, string>();
    const walk = (n: any, path: string): void => { if (n.type === 'INSTANCE') { const m = n.mainComponent; if (m && [...was.n.values()].some((v) => v.startsWith(`${String(m.id)} `))) out.set(path, `${String(n.id)} ${String(m.id)}`); return; } (n.children ?? []).forEach((c: any, i: number) => walk(c, `${path}/${c.name}#${i}`)); };
    for (const h of HOSTS) for (const m of (w.set(h)!.children ?? []) as Node[]) walk(m, `${h} ${String(m.id)}`);
    return out;
  };
  const nested = nestIds();
  const at = (set: string): string => memberLike(w, set, REST);
  const n1 = w.place('flush-icon-button-neutral', at('flush-icon-button-neutral'), { icon: 'icon-close' });
  const p1 = w.place('flush-icon-button', at('flush-icon-button'), { icon: 'icon-plus', width: 32 });
  const p2 = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', 'shape=round, size=large, state=disabled, surface=inverse'), { icon: 'icon-minus' });
  // One nested in a designer's card, and the copy of it inside a placed card, which a designer swapped to another icon.
  const p3 = w.place('flush-icon-button', at('flush-icon-button'), { icon: 'icon-a', parent: { type: 'COMPONENT' } });
  const p4 = w.place('flush-icon-button', at('flush-icon-button'), { icon: 'icon-b', parent: { type: 'FRAME', parent: { type: 'INSTANCE' } } });
  const d1 = w.place('flush-icon-button-destructive', at('flush-icon-button-destructive'), { icon: 'icon-trash' });
  // The host re-points the copy itself when the one inside the card's component is swapped, and resets its icon.
  const swap3 = p3.swapComponent;
  p3.swapComponent = function (c: Node) { swap3.call(this, c); swap3.call(p4, c); };
  const icon = (i: any): string => String(Object.entries(i.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.startsWith('swap icon'))![1].value);
  const targets: UpdateTarget[] = [...HOSTS.map((def) => ({ def, plans: plansOf(def) })), FLUSH];
  const { pre, res } = await run(w, targets);
  const p = pre.sets.find((s) => s.set === 'flush-icon-button')!;
  ok(!p.blockers.length && p.counts.rename === 60 && p.counts.add === 60 && p.counts.drop === 0 && !p.merges && p.setRename?.from === 'flush-icon-button-neutral',
    `all three/check: the neutral set's 60 variants are renamed, 60 primary ones added, none dropped or merged (${p.counts.rename}, ${p.counts.add}, ${p.counts.drop}; ${p.blockers.join('; ') || 'no blockers'})`);
  ok(JSON.stringify(p.combine) === JSON.stringify([{ set: 'flush-icon-button', as: 'flush-icon-button-primary', instances: 4, stay: 0 }, { set: 'flush-icon-button-destructive', as: 'flush-icon-button-destructive', instances: 0, stay: 0 }]),
    `all three/listed: the check lists the 4 placed primary buttons and both sets it keeps (${JSON.stringify(p.combine)})`);
  const line = previewLine(p);
  ok(line.includes('4 placed instances of flush-icon-button-primary to move here') && line.includes('flush-icon-button-primary and flush-icon-button-destructive kept, to mark deprecated'), `all three/line: the confirm line says so (${line})`);
  const br = breakingOf({ ...p, publish: 'CURRENT' });
  ok(br.length === 2 && br.every((b) => b.kind === 'drop') && /keep working and show as deprecated/.test(breakingSummary(br, p.set)), `all three/library: published, files that use it are told the two sets keep working (${breakingSummary(br, p.set)})`);
  const v = applyVerdict(res);
  ok(v.ok && !res.refusedAll, `all three/apply: ${v.headline}${v.ok ? '' : ` — ${v.lines.slice(0, 4).join(' | ')}`}`);
  ok(v.lines.some((l) => l.includes('4 placed instances of flush-icon-button-primary moved here')), `all three/done line: the result names the move (${v.lines.find((l) => l.startsWith('flush-icon-button:'))})`);
  const now = w.ids('flush-icon-button');
  const moved = inTone(was.n, now, 'neutral');
  ok(now.size === 120 && moved.length === 0, `all three/neutral ids: the set holds 120, and each old neutral variant kept its id and key at tone=neutral (${now.size}; not kept: ${moved.slice(0, 2).join('; ') || 'none'})`);
  ok(n1.swaps === 0 && icon(n1) === 'icon-close' && String(n1.mainComponent.name).includes('tone=neutral') && w.setOf(n1.mainComponent)?.name === 'flush-icon-button',
    `all three/placed neutral: never swapped, its icon as chosen, now on ${n1.mainComponent.name}`);
  const onto = (i: any, coord: string): boolean => w.setOf(i.mainComponent)?.name === 'flush-icon-button' && same(String(i.mainComponent.name), `${coord}, tone=primary`);
  ok(onto(p1, REST) && onto(p2, 'shape=round, size=large, state=disabled, surface=inverse') && onto(p3, REST) && onto(p4, REST),
    `all three/placed primary: each is on the same variant at tone=primary (${[p1, p2, p3, p4].map((i) => i.mainComponent.name).join(' | ')})`);
  ok(icon(p1) === 'icon-plus' && icon(p2) === 'icon-minus' && icon(p3) === 'icon-a' && icon(p4) === 'icon-b', `all three/icons: each kept the icon chosen on it, the one inside a placed card included (${[p1, p2, p3, p4].map(icon).join(', ')})`);
  ok(p1.width === 32 && p1.height === 32, `all three/size: the one a designer resized is still 32 wide (${p1.width}×${p1.height})`);
  ok(d1.swaps === 0 && icon(d1) === 'icon-trash' && w.setOf(d1.mainComponent)?.name === 'flush-icon-button-destructive', 'all three/placed destructive: untouched, on its own set');
  const pNow = w.ids('flush-icon-button-primary'), dNow = w.ids('flush-icon-button-destructive');
  ok(JSON.stringify([...pNow]) === JSON.stringify([...was.p]) && JSON.stringify([...dNow]) === JSON.stringify([...was.d])
    && [w.set('flush-icon-button-primary'), w.set('flush-icon-button-destructive')].every((s) => description(s).startsWith(DEPRECATED_MARK)),
    `all three/kept: both old sets are in the file with every variant's id and key, marked deprecated (${pNow.size}, ${dNow.size}; "${description(w.set('flush-icon-button-primary')).slice(0, 50)}")`);
  const nestedNow = nestIds();
  ok(nested.size > 0 && JSON.stringify([...nested]) === JSON.stringify([...nestedNow]), `all three/nests: every button nested in ${HOSTS.join(', ')} is the same layer on the same variant (${nested.size} of them, ${nestedNow.size} after)`);
  const post = await previewUpdate(w.host, targets);
  const q = post.sets.find((s) => s.set === 'flush-icon-button')!;
  ok(q.counts.current === 120 && !q.combine && !q.setRename && !q.counts.add && post.sets.every((s) => !s.blockers.length && s.counts.update === 0), `all three/settled: the next check finds nothing left (${JSON.stringify(q.counts)}; ${JSON.stringify(q.combine)})`);
}

section('page — the old sets are spaced clear of the combined one, which doubled in height and widened the row (#5629)');
{
  // Neutral first, so both old sets sit right of the set that is updated, 100 apart as an older file spaced them.
  const w = await file(['flush-icon-button-neutral', 'flush-icon-button', 'flush-icon-button-destructive']);
  ['flush-icon-button-neutral', 'flush-icon-button', 'flush-icon-button-destructive'].forEach((s, i) => { (w.set(s) as unknown as { x: number }).x = i * 344; });
  const { res } = await run(w, [FLUSH]);
  const at = ['flush-icon-button', 'flush-icon-button-primary', 'flush-icon-button-destructive'].map((s) => Number((w.set(s) as unknown as { x: number }).x));
  ok(applyVerdict(res).ok && JSON.stringify(at) === '[0,404,808]', `page/spaced: the two old sets move clear with the rest of the page (${at.join(', ')})`);
  // #6485 reports a set that moves only to make room for a panel. An old set is this update's own, so it is never one of those.
  // Mutation: the old sets not skipped in `respaceLive` → by name.
  const said = applyVerdict(res).lines.filter((l) => l.includes('moved to its place') && !l.startsWith('flush-icon-button: '));
  ok(!res.rode && !said.length, `page/quiet: an old set that moves is not reported as a set making room (${JSON.stringify({ rode: res.rode, said })})`);
  // And the check lays the page out with an old set on it. Mutation: the old sets left out of `previewUpdate`'s page → by name.
  const w2 = await file(['flush-icon-button-destructive', 'flush-icon-button-neutral', 'flush-icon-button']);
  ['flush-icon-button-destructive', 'flush-icon-button-neutral', 'flush-icon-button'].forEach((s, i) => { (w2.set(s) as unknown as { x: number }).x = i * 344; });
  const { pre } = await run(w2, [FLUSH]);
  ok(pre.sets[0]?.setMove?.to.x === 404 && !pre.rides, `page/checked: the check lists the combined set's own move past an old set, and no set as making room (${JSON.stringify({ move: pre.sets[0]?.setMove, rides: pre.rides })})`);
}

section('primary only — the one old set holds the combined id, and is never turned neutral (#5629)');
{
  const w = await file(['flush-icon-button']);
  const was = w.ids('flush-icon-button');
  const i = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { icon: 'icon-plus' });
  const { pre, res } = await run(w, [FLUSH]);
  const p = pre.sets[0];
  ok(!p.blockers.length && p.counts.rename === 60 && p.counts.add === 60 && !p.combine && !p.setRename, `primary only/check: 60 renamed in place, 60 neutral ones added, no old set left (${p.counts.rename}, ${p.counts.add}; ${JSON.stringify(p.combine)})`);
  const lost = inTone(was, w.ids('flush-icon-button'), 'primary');
  ok(applyVerdict(res).ok && w.ids('flush-icon-button').size === 120 && lost.length === 0, `primary only/ids: each old variant kept its id and key at tone=primary (${applyVerdict(res).headline}; not kept: ${lost.slice(0, 2).join('; ') || 'none'})`);
  ok(i.swaps === 0 && String(i.mainComponent.name).includes('tone=primary'), `primary only/placed: its instance is on ${i.mainComponent.name}`);
  ok(w.page.children.filter((n) => n.type === 'COMPONENT_SET').length === 1, 'primary only/one set: no other set was made');
}

section('neutral only — renamed in place, primary added (#5629)');
{
  const w = await file(['flush-icon-button-neutral']);
  const was = w.ids('flush-icon-button-neutral');
  const { pre, res } = await run(w, [FLUSH]);
  const lost = inTone(was, w.ids('flush-icon-button'), 'neutral');
  ok(applyVerdict(res).ok && !pre.sets[0].combine && lost.length === 0 && w.ids('flush-icon-button').size === 120, `neutral only/ids: each kept its id and key at tone=neutral, 120 in all (${applyVerdict(res).headline}; ${lost.length} not kept)`);
}

section('stopped — a run that ended before the instances moved is finished by the next (#5629)');
{
  const w = await file(['flush-icon-button', 'flush-icon-button-neutral']);
  const i = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { icon: 'icon-plus' });
  const go = i.swapComponent;
  i.swapComponent = () => { throw new Error('locked'); };
  const first = await run(w, [FLUSH]);
  const v = applyVerdict(first.res);
  ok(!v.ok && v.lines.some((l) => l.includes('NOT MOVED, REFUSED (Error: locked)')) && !description(w.set('flush-icon-button-primary')).startsWith(DEPRECATED_MARK),
    `stopped/first run: the button that would not move is named, and its set is not marked done (${v.headline})`);
  i.swapComponent = go;
  const second = await run(w, [FLUSH]);
  const p = second.pre.sets[0];
  ok(p.counts.current === 120 && p.combine?.[0]?.instances === 1 && previewLine(p).includes('1 placed instance of flush-icon-button-primary to move here'), `stopped/still due: a set current in itself still lists the one left (${previewLine(p)})`);
  ok(applyVerdict(second.res).ok && w.setOf(i.mainComponent)?.name === 'flush-icon-button' && String(i.mainComponent.name).includes('tone=primary') && description(w.set('flush-icon-button-primary')).startsWith(DEPRECATED_MARK)
    && applyVerdict(second.res).headline === '✓ 1 marked deprecated',
    `stopped/finished: the next run moves it and marks the set (${applyVerdict(second.res).headline})`);
}

section('edited — an instance of a primary variant someone edited by hand keeps its look (#5629)');
{
  const w = await file(['flush-icon-button', 'flush-icon-button-neutral']);
  const name = memberLike(w, 'flush-icon-button', REST);
  const i = w.place('flush-icon-button', name), j = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', 'shape=round, size=medium, state=rest, surface=default'));
  (((w.set('flush-icon-button')!.children ?? []) as Node[]).find((m) => m.name === name) as any).opacity = 0.5;
  const { pre, res } = await run(w, [FLUSH]);
  ok(pre.sets[0].combine?.[0]?.instances === 1 && pre.sets[0].combine?.[0]?.stay === 1, `edited/check: one to move, one to stay (${JSON.stringify(pre.sets[0].combine)})`);
  ok(i.swaps === 0 && w.setOf(i.mainComponent)?.name === 'flush-icon-button-primary' && w.setOf(j.mainComponent)?.name === 'flush-icon-button',
    'edited/kept: the edited variant\'s instance stays on the old set, and the other moved');
  ok(applyVerdict(res).lines.some((l) => l.includes('1 placed instance left on flush-icon-button-primary, whose variant was edited by hand')), 'edited/said: the result says which stayed and why');
  const w2 = await file(['flush-icon-button', 'flush-icon-button-neutral']);
  const k = w2.place('flush-icon-button', name);
  (((w2.set('flush-icon-button')!.children ?? []) as Node[]).find((m) => m.name === name) as any).opacity = 0.5;
  await run(w2, [FLUSH], { handEdits: 'overwrite' });
  ok(w2.setOf(k.mainComponent)?.name === 'flush-icon-button', 'edited/overwrite: with hand edits overwritten, it moves too');
}

section('left behind — a placed button with no variant to move to is counted, named, and moved once it has one (#5629)');
{
  const w = await file(['flush-icon-button', 'flush-icon-button-neutral']);
  const SMALL = 'shape=flush, size=small, state=rest, surface=default';
  const small = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', SMALL), { icon: 'icon-plus' });
  const med = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST));
  // A designer's own variant in the old set, as Figma holds one: no Prism3 stamp.
  const mine = w.set('flush-icon-button')!.children as any[];
  const own = mine.find((m) => same(m.name, 'shape=round, size=large, state=rest, surface=default'))!;
  own.setSharedPluginData(NS, STAMP_KEY, '');
  const ownButton = w.place('flush-icon-button', own.name);
  // The brand turned primary's small size off: the plan has no such variant.
  const narrowed: UpdateTarget = { def: 'flush-icon-button', plans: NEW.filter((p) => !(p.coord.tone === 'primary' && p.size === 'small')) };
  const { pre, res } = await run(w, [narrowed]);
  const due = pre.sets[0].combine?.[0];
  ok(due?.instances === 1 && due?.unbuilt === 1 && due?.own === 1, `left behind/check: one to move, one with no variant, one on a designer's own (${JSON.stringify(due)})`);
  const lines = applyVerdict(res).lines.join(' | ');
  ok(lines.includes('1 placed instance left on flush-icon-button-primary, whose variant Prism3 does not build for this brand now')
    && lines.includes('1 placed instance left on flush-icon-button-primary, on a variant Prism3 did not build'), `left behind/counted: the result says how many stay and why (${lines.slice(0, 300)})`);
  const namedLine = applyVerdict(res).lines.find((l) => l.startsWith('flush-icon-button: still on flush-icon-button-primary')) ?? '';
  ok(namedLine.includes(`(${small.id})`) && namedLine.includes(`(${ownButton.id})`) && !namedLine.includes(`(${med.id})`), `left behind/named: each button that stays is named (${namedLine || 'no line'})`);
  const settled = (await previewUpdate(w.host, [narrowed])).sets[0];
  ok(!settled.combine, `left behind/settled: with no variant for them, the next check lists nothing (${JSON.stringify(settled.combine)})`);
  const back = await run(w, [FLUSH]);
  const again = back.pre.sets[0].combine?.[0];
  ok(again?.instances === 1 && again?.marked === true && previewLine(back.pre.sets[0]).includes('1 placed instance of flush-icon-button-primary to move here') && !previewLine(back.pre.sets[0]).includes('to mark deprecated'),
    `left behind/due again: the size is back, so its button is listed (${previewLine(back.pre.sets[0])})`);
  ok(applyVerdict(back.res).ok && w.setOf(small.mainComponent)?.name === 'flush-icon-button' && String(small.mainComponent.name).includes('size=small') && String(small.mainComponent.name).includes('tone=primary')
    && w.setOf(ownButton.mainComponent)?.name === 'flush-icon-button-primary', `left behind/moved: it moves, and the designer's own stays (${small.mainComponent.name}; ${applyVerdict(back.res).headline})`);
}

section('neutral only, then a host added — the earlier set is not built a second time beside (#5629)');
{
  const w = await file(['flush-icon-button-neutral'], ['counter']);
  const built: string[] = [];
  let thrown = '';
  try {
    await prebuildDependencies(componentDefs.find((d) => d.id === 'toast')!, { defs: componentDefs, project: (d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }), host: w.host as never, build: async (d) => { built.push(d.id); return { misses: [], skipped: 0 }; } });
  } catch (e) { thrown = `${(e as Error).name}: ${(e as Error).message}`; }
  ok(thrown.includes('which this file holds under its earlier name flush-icon-button-neutral. Run Update file first') && !built.includes('flush-icon-button'),
    `earlier name/refused: adding Toast stops before a second set is built (${thrown || `built ${built.join(', ')}`})`);
}

section('size — only a size a designer set is put back (#5629)');
{
  const node = (w: number): any => ({ width: w, height: w, getInstancesAsync: async () => [] as any[] });
  const instance = (id: string, w: number): any => ({ id, name: 'b', width: w, height: w, resize(x: number, y: number) { this.width = x; this.height = y; }, swapComponent(c: { width: number; height: number; here: any[] }) { this.width = c.width; this.height = c.height; c.here.push(this); } });
  // The old variant drew 28px; today's draws 20px. One button was left alone, one resized to 32.
  const untouched = instance('u', 28), resized = instance('r', 32);
  let onOld = [untouched, resized];
  const from = { ...node(28), getInstancesAsync: async () => onOld };
  const to = { ...node(20), here: [] as any[], getInstancesAsync: async () => to.here };
  for (const i of onOld) { const go = i.swapComponent; i.swapComponent = function (c: any) { go.call(this, c); onOld = onOld.filter((x) => x !== this); }; }
  await moveInstances([{ from, to }]);
  ok(untouched.width === 20 && resized.width === 32, `size/own variant: the untouched button takes 20px, the resized one keeps 32 (${untouched.width}, ${resized.width})`);
}

/**
 * #6846: WHAT IS SET ON A PLACED BUTTON. A button with its layers (the icon, and the shape in it), each showing its component's value
 * until one is set on it, and listed by the host only then, as `InstanceNode.overrides` is. The swap is the host's: `keeps` says which
 * of the set fields it keeps, `refuses` which it won't take again, on the new set or on either. EXPECTED is typed here.
 */
type Swap = { keeps?: (field: string) => boolean; refuses?: (field: string, onOld: boolean) => boolean; /** It can't be swapped. */ stays?: true };
const RED = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }], BLUE = [{ type: 'SOLID', color: { r: 0, g: 0, b: 1 } }], INK = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }];
const bareIdOf = (id: unknown): string => String(id).replace(/^I/, '');
/** `of`: the button this one, in a placed card, is a copy of. It shows what is set there, which its own list leaves out, and follows its
 *  swaps, until it is swapped itself: then what it showed is gone, the worst a host may do. */
const dress = (w: File, i: any, set: Record<string, unknown>, how: Swap = {}, of?: any): any => {
  let cut = !of;
  const shown = (at: string, f: string): unknown => { const x = at === '' ? of : at === '.0' ? of.children[0] : of.children[0].children[0]; return x[f]; };
  const mine = new Map(Object.entries(set)), onOld = (): boolean => String(w.setOf(i.mainComponent)?.name) !== 'flush-icon-button' || !String(i.mainComponent.name).includes('tone=');
  const put = (k: string, v: unknown): void => { const f = k.split('|')[1]; if (how.refuses?.(f, onOld())) throw new Error(`in set_${f}: not allowed`); mine.set(k, v); };
  const layer = (o: any, at: string, own: (f: string) => unknown): any => {
    for (const f of ['fills', 'opacity', 'arcData', 'explicitVariableModes', 'annotations']) Object.defineProperty(o, f, { configurable: true, enumerable: true, get: () => mine.get(`${at}|${f}`) ?? (cut ? own(f) : shown(at, f)), set: (v) => put(`${at}|${f}`, v) });
    Object.defineProperty(o, 'reactions', { configurable: true, enumerable: true, get: () => mine.get(`${at}|reactions`) ?? (cut ? own('reactions') : shown(at, 'reactions')) });
    o.setReactionsAsync = async (v: unknown) => put(`${at}|reactions`, v);
    return o;
  };
  const BLANK: Record<string, unknown> = { fills: INK, opacity: 1, arcData: null, explicitVariableModes: {}, annotations: [], reactions: [] };
  const shape = layer({ type: 'VECTOR', name: 'shape', id: `I${bareIdOf(i.id)};shape` }, '.0.0', (f) => BLANK[f]);
  const glyph = layer({ type: 'INSTANCE', name: 'icon', id: `I${bareIdOf(i.id)};icon`, children: [shape], getMainComponentAsync: async () => ({ id: 'icon-main' }) }, '.0', (f) => BLANK[f]);
  const go = i.swapComponent;
  i.children = [glyph];
  i.findAll = (q: (n: unknown) => boolean) => [glyph, shape].filter(q);
  layer(i, '', (f) => (f === 'reactions' ? i.mainComponent.reactions ?? [] : BLANK[f]));
  const idAt: Record<string, string> = { '': i.id, '.0': glyph.id, '.0.0': shape.id };
  Object.defineProperty(i, 'overrides', { configurable: true, get: () => Object.entries(idAt).flatMap(([at, id]) => { const f = [...mine.keys()].filter((k) => k.startsWith(`${at}|`) && !/Modes|annotations/.test(k)).map((k) => k.split('|')[1]); return f.length ? [{ id, overriddenFields: f }] : []; }) });
  i.getMainComponentAsync = async () => i.mainComponent;
  if (of) { const goOf = of.swapComponent; of.swapComponent = function (c: Node) { const with_ = i.mainComponent === of.mainComponent; goOf.call(this, c); if (with_) { go.call(i, c); i.swaps--; for (const k of [...mine.keys()]) if (!how.keeps?.(k.split('|')[1])) mine.delete(k); } }; }
  i.swapComponent = function (c: Node) { if (how.stays) throw new Error('locked'); go.call(this, c); cut = true; for (const k of [...mine.keys()]) if (!how.keeps?.(k.split('|')[1])) mine.delete(k); };
  return i;
};
const link = (to: string, trigger = 'ON_CLICK', navigation = 'NAVIGATE'): unknown => ({ trigger: { type: trigger }, actions: [{ type: 'NODE', destinationId: to, navigation, transition: null }] });
const goes = (i: any): string => (i.reactions as any[]).map((r) => `${r.trigger.type}>${r.actions[0].destinationId}`).join();
const OLD_SETS: readonly OldId[] = ['flush-icon-button', 'flush-icon-button-neutral'];
const idOfMember = (w: File, set: string, coord: string): string => String(((w.set(set)!.children ?? []) as Node[]).find((m) => same(String(m.name), coord))!.id);
const HOVER = REST.replace('state=rest', 'state=hover');
const onNew = (w: File, i: any): boolean => w.setOf(i.mainComponent)?.name === 'flush-icon-button';

section('carried — whatever a swap does with what is set on a button, it is there after (#6846)');
for (const [name, how] of [['dropped', {}], ['kept', { keeps: () => true }], ['fills kept, links dropped', { keeps: (f: string) => f === 'fills' }]] as [string, Swap][]) {
  const w = await file(OLD_SETS);
  const red = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { icon: 'icon-plus' }),
    { '|fills': RED, '.0.0|fills': BLUE, '|reactions': [link('screen:2')], '|opacity': 0.4, '|explicitVariableModes': {}, '|annotations': [{ label: 'Opens the cart' }] }, how);
  // The old set's own hover link, listed on the button: it goes to the old set's hover variant.
  const own = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST)), { '|reactions': [link(idOfMember(w, 'flush-icon-button', HOVER), 'ON_HOVER', 'CHANGE_TO'), link('screen:3')] }, how);
  const { res } = await run(w, [FLUSH]);
  const v = applyVerdict(res), said = v.lines.join(' | ');
  ok(v.ok && !/LOST|differ/.test(said) && onNew(w, red) && onNew(w, own), `carried/${name}, the run: both move, nothing is reported lost, and the update doesn't stop (${v.headline}; ${said.slice(0, 160)})`);
  ok(JSON.stringify([red.fills, red.children[0].children[0].fills, red.opacity]) === JSON.stringify([RED, BLUE, 0.4]) && red.annotations[0]?.label === 'Opens the cart',
    `carried/${name}, colors: the button's, its icon's, its opacity and the note on it (${JSON.stringify([red.fills, red.children[0].children[0].fills, red.opacity, red.annotations])})`);
  ok(goes(red) === 'ON_CLICK>screen:2', `carried/${name}, link: its prototype link still goes to the same screen (${goes(red)})`);
  const hover = idOfMember(w, 'flush-icon-button', `${HOVER}, tone=primary`);
  // A host that keeps a link word for word leaves it on the old set's variant, so it is pointed at the new one's.
  ok(goes(own) === `ON_HOVER>${hover},ON_CLICK>screen:3`, `carried/${name}, own links: a link to the old set's hover variant goes to the new one's (${goes(own)}; hover is ${hover})`);
}

section('same value — a field that leaves the list because the new variant has its value is not a loss (#6846)');
{
  const w = await file(OLD_SETS);
  const i = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST)), { '|fills': INK, '.0.0|fills': INK });
  const { res } = await run(w, [FLUSH]);
  ok(applyVerdict(res).ok && onNew(w, i) && !(i.overrides as unknown[]).length && !applyVerdict(res).lines.join().includes('LOST'), `same value/quiet: moved, nothing written on it, nothing said to be lost (${applyVerdict(res).headline}; ${JSON.stringify(i.overrides)})`);
}

section('refused — a button Figma won\'t take a change on goes back as it was, and the run goes on (#6846)');
{
  const w = await file(OLD_SETS);
  const how: Swap = { refuses: (f, onOld) => f === 'reactions' && !onOld };
  const i = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { icon: 'icon-plus', width: 32 }), { '|fills': RED, '|reactions': [link('screen:2')] }, how);
  const j = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST)), { '|fills': BLUE }, how);
  const first = await run(w, [FLUSH]), v = applyVerdict(first.res), said = v.lines.join(' | ');
  const icon = String(Object.entries(i.componentProperties as Record<string, { value: unknown }>).find(([k]) => k.startsWith('swap icon'))![1].value);
  ok(w.setOf(i.mainComponent)?.name === 'flush-icon-button-primary' && JSON.stringify(i.fills) === JSON.stringify(RED) && goes(i) === 'ON_CLICK>screen:2' && icon === 'icon-plus' && i.width === 32,
    `refused/whole: it is on its old variant with its color, link, icon and size (${i.mainComponent.name}; ${goes(i)}; ${icon}; ${i.width})`);
  ok(onNew(w, j) && JSON.stringify(j.fills) === JSON.stringify(BLUE), 'refused/others: the other button moved, with its color');
  ok(v.ok && !said.includes('LOST') && said.includes('1 placed instance left on flush-icon-button-primary, since Figma wouldn’t move every change') && said.includes(`(${i.id})`), `refused/said: the run isn't a failure, and the result names the button (${v.headline}; ${said.slice(0, 400)})`);
  ok(!description(w.set('flush-icon-button-primary')).startsWith(DEPRECATED_MARK) && !said.includes('marked deprecated'), 'refused/tried again: the old set isn\'t marked done, and the result doesn\'t say it is');
  how.refuses = undefined;
  const second = await run(w, [FLUSH]);
  ok(second.pre.sets[0].combine?.[0]?.instances === 1 && onNew(w, i) && JSON.stringify(i.fills) === JSON.stringify(RED) && goes(i) === 'ON_CLICK>screen:2', `refused/next run: it moves then, with everything on it (${JSON.stringify(second.pre.sets[0].combine)})`);
}

section('can\'t be written — a button with a change Prism3 has no way to write is never swapped (#6846)');
{
  const w = await file(OLD_SETS);
  const i = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST)), { '.0.0|arcData': { startingAngle: 1 } });
  // One in a card's component, and the copy of it in a placed card, which holds the change: the copy follows the first, so both stay.
  const main = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { parent: { type: 'COMPONENT' } }), {});
  const copy = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { parent: { type: 'FRAME', parent: { type: 'INSTANCE' } } });
  copy.id = `Icard;${main.id}`; dress(w, copy, { '.0.0|arcData': { startingAngle: 2 } });
  const free = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST));
  const { pre, res } = await run(w, [FLUSH]);
  ok(pre.sets[0].combine?.[0]?.instances === 1 && pre.sets[0].combine?.[0]?.held === 3, `can't be written/check: the check already says three stay and one moves (${JSON.stringify(pre.sets[0].combine?.[0])})`);
  ok([i, main, copy].every((x) => x.swaps === 0) && free.swaps === 1 && onNew(w, free), `can't be written/untouched: none of the three was swapped (${[i, main, copy, free].map((x) => x.swaps).join()})`);
  const v = applyVerdict(res);
  ok(v.ok && v.lines.some((l) => l.includes('3 placed instances left on flush-icon-button-primary, with changes Prism3 can’t move')), `can't be written/said: calm, and counted (${v.lines.join(' | ').slice(0, 300)})`);
  ok(!(await previewUpdate(w.host, [FLUSH])).sets[0].combine, 'can\'t be written/settled: the next check lists nothing');
}

section('copies — a button in a card\'s component and its copy in a placed card go together, whole, or stay together, whole (#6846 review)');
{
  const pair = async (onMain: Record<string, unknown>, onCopy: Record<string, unknown>, how: { main?: Swap; copy?: Swap } = {}) => {
    const w = await file(OLD_SETS), at = memberLike(w, 'flush-icon-button', REST);
    // The copy is listed first: the order Figma lists them in is not one to count on.
    const c = w.place('flush-icon-button', at, { parent: { type: 'FRAME', parent: { type: 'INSTANCE' } } });
    const main = dress(w, w.place('flush-icon-button', at, { parent: { type: 'COMPONENT' } }), onMain, how.main);
    c.id = `I9:9;${main.id}`;
    const copy = dress(w, c, onCopy, how.copy, main);
    const { pre, res } = await run(w, [FLUSH]), v = applyVerdict(res);
    const old = (x: any): boolean => w.setOf(x.mainComponent)?.name === 'flush-icon-button-primary';
    return { w, main, copy, due: pre.sets[0].combine?.[0], v, said: v.lines.join(' | '), old, news: [main, copy].map((x) => (old(x) ? 'old' : 'new')).join() };
  };
  const red = (x: any): boolean => JSON.stringify(x.fills) === JSON.stringify(RED), ARC = { startingAngle: 1 };
  const plain = await pair({ '|fills': RED, '|reactions': [link('screen:2')] }, {});
  ok(plain.news === 'new,new' && plain.v.ok && plain.copy.swaps === 0 && red(plain.main) && red(plain.copy) && goes(plain.copy) === 'ON_CLICK>screen:2' && !plain.copy.overrides.length,
    `copies/both go: the copy follows, never swapped itself, and still shows what is set on its main (${plain.news}; ${plain.copy.swaps}; ${goes(plain.copy)})`);
  const a = await pair({ '|fills': RED, '.0.0|arcData': ARC }, {});
  ok(a.news === 'old,old' && red(a.copy) && a.copy.children[0].children[0].arcData === ARC && a.copy.swaps === 0 && a.due?.instances === 0 && a.due?.held === 2 && a.said.includes('2 placed instances left on flush-icon-button-primary'),
    `copies/A, the main can't move: its copy stays too, red, and the check counts both (${a.news}; red ${red(a.copy)}; ${JSON.stringify(a.due)})`);
  const b = await pair({ '|fills': RED }, { '|reactions': [link('screen:2')] }, { copy: { refuses: (f, onOld) => f === 'reactions' && !onOld } });
  ok(b.news === 'old,old' && b.v.ok && red(b.main) && red(b.copy) && goes(b.copy) === 'ON_CLICK>screen:2' && !b.said.includes('LOST') && b.said.includes('2 placed instances left on flush-icon-button-primary, since Figma'),
    `copies/B, the copy's link refused: both are back, the copy with its link and its main's red (${b.news}; red ${red(b.copy)}; ${goes(b.copy)})`);
  const n = await pair({ '|fills': RED }, {}, { main: { stays: true } });
  ok(n.news === 'old,old' && red(n.copy) && n.copy.swaps === 0 && n.said.includes('NOT MOVED'), `copies/not moved: a main Figma won't swap keeps its copy with it, red (${n.news}; ${n.copy.swaps})`);
  // A copy that shows another variant than its main doesn't follow it, so it is swapped itself, and what it showed has to be held.
  const w = await file(OLD_SETS), main = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST), { parent: { type: 'COMPONENT' } }), { '|fills': RED, '.0.0|fills': BLUE });
  const c = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', HOVER), { parent: { type: 'FRAME', parent: { type: 'INSTANCE' } } });
  c.id = `I9:9;${main.id}`;
  const copy = dress(w, c, {}, {}, main);
  const { res } = await run(w, [FLUSH]);
  ok(applyVerdict(res).ok && onNew(w, main) && onNew(w, copy) && String(copy.mainComponent.name).includes('state=hover') && copy.swaps === 1 && red(copy) && JSON.stringify(copy.children[0].children[0].fills) === JSON.stringify(BLUE),
    `copies/on its own variant: swapped itself, it keeps the red and the icon's blue it showed (${copy.mainComponent.name}; ${JSON.stringify([copy.fills, copy.children[0].children[0].fills])})`);
}

section('added property — what a designer chose on their own property is not dropped (#6846)');
{
  const w = await file(OLD_SETS);
  const i = w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST));
  i.componentProperties['badge#9:9'] = { type: 'TEXT', value: '3' };
  const props = i.componentProperties, go = i.swapComponent;
  i.swapComponent = function (c: Node) { go.call(this, c); if (!onNew(w, this) ) this.componentProperties = { ...props }; };
  const { res } = await run(w, [FLUSH]);
  ok(!onNew(w, i) && i.componentProperties['badge#9:9']?.value === '3' && applyVerdict(res).ok, `added property/kept: the button is on its old variant with its text (${i.mainComponent.name}; ${JSON.stringify(i.componentProperties)})`);
}

section('lost override — one Figma takes back on neither set is named, never silent (#5629, #6846)');
{
  const w = await file(OLD_SETS);
  const i = dress(w, w.place('flush-icon-button', memberLike(w, 'flush-icon-button', REST)), { '|fills': RED }, { refuses: () => true });
  i.name = 'Zork secret close';
  const { res } = await run(w, [FLUSH]);
  ok(!applyVerdict(res).ok && applyVerdict(res).lines.some((l) => l.includes('override LOST: fills')), `lost override/named: the result names the instance and what it lost (${applyVerdict(res).headline})`);
  const line = applyVerdict(res).lines.find((l) => l.includes('override LOST')) ?? '';
  ok(line.includes('Zork secret close') && !reduceFailure(line).includes('Zork'), `lost override/report: the drawer shows the layer's name, and Report a problem leaves it out (${reduceFailure(line)})`);
}

section('scoped — a host updated without the flush icon button waits for it (#5629)');
{
  const w = await file(['flush-icon-button', 'flush-icon-button-neutral'], ['toast']);
  const p = (await previewUpdate(w.host, [{ def: 'toast', plans: plansOf('toast') }])).sets[0];
  ok(p.blockers.length === 1 && p.blockers[0].includes('Update flush-icon-button in the same run'), `scoped/refused: Toast names what it waits for (${p.blockers.join('; ') || 'no blocker'})`);
}

section('not ours — a designer\'s own set under one of the names is left alone (#5629)');
{
  const w = await file(['flush-icon-button-neutral', 'flush-icon-button-destructive']);
  const own = w.set('flush-icon-button-destructive')!;
  for (const m of (own.children ?? []) as any[]) m.setSharedPluginData(NS, STAMP_KEY, '');
  const { pre, res } = await run(w, [FLUSH]);
  ok(applyVerdict(res).ok && !pre.sets[0].combine && !description(own).startsWith(DEPRECATED_MARK), `not ours/untouched: the set with no Prism3 stamp is not listed or marked (${JSON.stringify(pre.sets[0].combine)})`);
}

console.log(`\n${failed ? `❌ ${failed} FAILED` : '✓ all passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
