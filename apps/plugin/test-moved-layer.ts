/**
 * A LAYER SOMEBODY MOVED OR RESIZED INSIDE A VARIANT IS LISTED AS A HAND EDIT AND KEPT, AND ONE NOBODY TOUCHED IS NOT (#6294).
 *
 *   npx tsx apps/plugin/test-moved-layer.ts
 *
 * Sets are built, checked and updated by the real code in the component shim. The layers are the ones Prism3 takes out of the flow: focus
 * rings, a spinner, a bar, a corner grip, and the icon set in a checkbox's box.
 *
 * INDEPENDENCE (docs/34): every place and size is typed here and read off the shim's nodes, and the numbers a theme gives a pinned
 * layer are typed from what Figma was seen doing (JOB 172 of #6142: a whole pixel), never asked of `sameSpot`.
 *
 * LIMIT: the stand-in doesn't stretch a ring with its button, so `grow` does it here. In real Figma it is a live step on the PR.
 *
 * Mutations, each failing by name:
 *   · `place` not recorded (`baselineOf`), or not compared (`baselineDiff`) → every `…/kept`;
 *   · not carried for a kept layer (`finishUpdated`) → every `…/kept` (its second run);
 *   · dropped by `upgradeRecord` → `older/part of it`; left out of `asEdited` → `during/put back`;
 *   · an older record given the place it has now (`upgradeRecord`) → `older/no claim`;
 *   · the place compared as it stands, not by its pin → `theme/a lot`; one pixel allowed, not `DRIFT` → `theme/there and back twice`;
 *   · left out of `keepOverLeft` → `stopped/moved back`; out of `changedSince` → `during/kept`; the size left out of `sameSpot` → `…, resized/kept`, `during/kept`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { BASELINE_KEY, baselineDiff, baselineOf, readBaseline, sameSpot, snapshotMember, type Spot } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { renameRecord } from './src/renamed-paths';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost, type HandEditChoice } from './src/update-apply';
import { applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) say(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const say = console.log, causes: string[] = [];
console.log = (...a: unknown[]) => { if (String(a[0]).startsWith('[prism3')) causes.push(String(a[0])); else say(...a); };

type Layer = Node & { name: string; type: string; x: number; y: number; width: number; height: number; children: Layer[]; parent: Layer; constraints: { horizontal: string; vertical: string }; opacity: number; layoutPositioning?: string; resize(w: number, h: number): void; getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, v: string): void };
type P = AnatomyPlan['root'];
const under = (n: { name: string; children?: unknown[] }, name: string): any => { for (const c of (n.children ?? []) as any[]) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : under(c, name); if (d) return d; } return undefined; };
const comps = (n: P): string[] => [...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value)), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(comps)];
const planned = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** The same variants with no space at their sides, as another Prism3 drew them, so an update writes every one. */
const other = (l: readonly AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: P): void => { const b = (n.bound ?? {}) as Record<string, string>; for (const k of Object.keys(b)) if (/^(padding|itemSpacing)/.test(k)) b[k] = 'space/0'; n.children.forEach(walk); }; walk(q.root); return q; });
const LIFTED = /"(pin|atNextStart|absoluteInset|absoluteCenter|cornerInset|footPin|glyphInset)":/;

const world = async (id: string, plans: readonly AnatomyPlan[], older = other(plans)) => {
  const page: Page = { children: [] }, all = [...plans, ...older];
  const shim = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: figmaInstances(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(older, shim);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as Layer;
  const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const target = (next: AnatomyPlan[]) => [{ def: id, plans: next }];
  /** The variants the check lists, by name. */
  const listed = async (next: AnatomyPlan[] = older): Promise<string[]> => (await previewUpdate(host, target(next))).sets[0]!.handEdits.map((h) => h.member);
  const update = async (next: AnatomyPlan[], o: { handEdits?: HandEditChoice; yieldTo?: () => Promise<void>; saving?: () => void } = {}) => {
    const pre = await previewUpdate(host, target(next));
    // The version Prism3 saves first: after the run has read the file, and before the set's turn.
    const saves = { ...host, saveVersionHistoryAsync: async () => { o.saving?.(); } } as unknown as ApplyHost;
    const r = await applyUpdate(saves, shim, target(next), previewHashOf(pre), { choices: { handEdits: o.handEdits ?? 'keep' }, ...(o.yieldTo ? { yieldTo: o.yieldTo, chunk: 1 } : {}) });
    return { listed: pre.sets[0]!.handEdits.map((h) => h.member), out: r.outcomes[0] };
  };
  return { set, older, now: [...plans], listed, update, members: () => set.children };
};
const box = (n: Layer): string => `${n.x},${n.y} ${n.width}x${n.height}`;
const record = (m: Layer): Record<string, any> => JSON.parse(m.getSharedPluginData(NS, BASELINE_KEY));
/** The variant's record as a Prism3 before this wrote it. */
const asOlder = (m: Layer): void => { const { place: _place, ...rest } = record(m); m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(rest)); };

say('A moved or resized layer is listed and kept (#6294)');
/* ── `to` is where the edit leaves the layer, and `built` where Overwrite puts it back, with today's plan ──────────────────────── */
const CASES: { def: string; part: string; of: (p: AnatomyPlan) => boolean; edits: Record<string, (n: Layer) => void> }[] = [
  { def: 'menu-item', part: 'focusRing', of: (p) => p.coord.state === 'focus-visible', edits: { moved: (n) => { n.x = 7; n.y = 9; }, resized: (n) => n.resize(300, 60), 'moved one pixel': (n) => { n.x += 1; } } },
  { def: 'tab-item', part: 'focusRing', of: (p) => p.coord.state === 'focus-visible', edits: { moved: (n) => { n.x = 7; n.y = 9; }, resized: (n) => n.resize(300, 60) } },
  { def: 'button', part: 'spinner', of: (p) => p.coord.state === 'pending' && p.coord.surface === 'default' && !!under(p.root as never, 'spinner')?.absoluteCenter, edits: { moved: (n) => { n.x += 6; n.y -= 3; } } },
  { def: 'nav-item', part: 'bar', of: () => true, edits: { moved: (n) => { n.y -= 5; }, resized: (n) => n.resize(12, n.height) } },
  { def: 'textarea', part: 'gripGlyph', of: () => true, edits: { moved: (n) => { n.x -= 8; } } },
  { def: 'checkbox-control', part: 'glyph', of: () => true, edits: { moved: (n) => { n.x += 5; }, resized: (n) => n.resize(6, 6) } },
];
for (const c of CASES) {
  const plans = planned(c.def).filter((p) => c.of(p) && under(p.root as never, c.part)).slice(0, 3);
  for (const [name, edit] of Object.entries(c.edits)) {
    const w = await world(c.def, plans), m = w.members()[1]!, layer = (): Layer => under(m, c.part), was = box(layer());
    ok(plans.length === 3 && !(await w.listed()).length, `${c.def} ${c.part}, ${name}/premise: just built, nothing is listed`);
    edit(layer());
    const to = box(layer()), size = [layer().width, layer().height].join();
    const got: string[] = [];
    // Each run writes the variant around the layer, so what is kept has to be remembered by each. What Figma moves with the button counts as kept.
    for (const next of [w.now, w.older, w.now, w.older]) { const r = await w.update(next); got.push(`${r.listed.join('+')}|${r.out?.updated.includes(m.name)}`); }
    ok(to !== was && got.every((g) => g === `${m.name}|true`) && box(layer()) === to && [layer().width, layer().height].join() === size, `#6294 ${c.def} ${c.part}, ${name}/kept: listed and kept by four updates in a row, and nothing else is listed (${was} → ${to}, now ${box(layer())}; ${got.join('; ')})`);
    await w.update(w.older, { handEdits: 'overwrite' });
    ok(box(layer()) === was && !(await w.listed()).length, `${c.def} ${c.part}, ${name}/overwrite: goes back only when Overwrite is chosen (${box(layer())})`);
    edit(layer());
    await w.update(w.older, { handEdits: 'accept' });
    ok(box(layer()) === to && !(await w.listed()).length, `${c.def} ${c.part}, ${name}/accepted: kept, and no longer listed (${box(layer())})`);
  }
}
ok(causes.some((l) => /› focusRing: where it sits, or its size \(moved or resized\) — compared by place$/.test(l)), `named: the run log says it was moved or resized (${causes.find((l) => l.includes('focusRing'))})`);

say('A theme change alone is nobody’s edit');
/** What every variant measures changes with a theme, and Figma moves what is pinned: a stretched layer by both edges, one in the middle to a WHOLE
 *  pixel each time, by its own size too. */
const relaid = (w: { members(): Layer[] }, change: (m: Layer) => void): void => {
  const fix = (n: Layer, k: string, value: number): void => { Object.defineProperty(n, k, { configurable: true, enumerable: true, value, writable: true }); };
  for (const m of w.members()) {
    const before = { width: m.width, height: m.height }, pins = m.children.filter((n) => n.layoutPositioning === 'ABSOLUTE').map((n) => ({ n, x: n.x, y: n.y, width: n.width, height: n.height }));
    change(m);
    for (const p of pins) for (const [at, side, pin] of [['x', 'width', p.n.constraints.horizontal], ['y', 'height', p.n.constraints.vertical]] as const) {
      const d = m[side] - before[side];
      if (pin === 'STRETCH') fix(p.n, side, p[side] + d);
      if (pin === 'CENTER') p.n[at] = Math.round(p[at] + (d - (p.n[side] - p[side])) / 2);
    }
  }
};
/** The label takes another width, as a theme's type gives it. */
const grow = (w: { members(): Layer[] }, by: number): void => relaid(w, (m) => {
  const label = under(m, 'label') as Layer;
  Object.defineProperty(label, 'width', { configurable: true, enumerable: true, value: label.width + by, writable: true });
});
/** A density: every space variable, and the icon sizes, come to another number. The bindings stay. */
const dense = (w: { members(): Layer[] }, space: number, icon: number): void => relaid(w, (m) => {
  const walk = (n: any): void => {
    for (const [k, v] of Object.entries((n.boundVariables ?? {}) as Record<string, { value?: number }>)) if (/^(padding|itemSpacing)/.test(k) && typeof v.value === 'number') v.value += space;
    if (n.name === 'spinner') for (const side of ['width', 'height']) Object.defineProperty(n, side, { configurable: true, enumerable: true, value: n[side] + icon, writable: true });
    for (const c of n.children ?? []) if (n.type !== 'INSTANCE') walk(c);
  };
  walk(m);
});
const button = planned('button').filter((p) => p.coord.surface === 'default');
const pinned = [...button.filter((p) => p.coord.state === 'pending' && under(p.root as never, 'spinner')?.absoluteCenter).slice(0, 6), ...button.filter((p) => p.coord.state === 'focus-visible').slice(0, 6)];
for (const [name, steps] of [['an even amount', [8]], ['a lot', [25]], ['an odd amount', [7]], ['narrower', [-5]], ['a fraction', [3.37]], ['there and back', [7, -7]], ['there and back, by a fraction', [0.6, -0.6]],
  // Each odd change leaves half a pixel behind, and they add up.
  ['there and back twice', [7, -7, 7, -7]], ['a little, there and back twice', [3, -3, 3, -3]], ['there and back three times', [7, -7, 7, -7, 7, -7]]] as const) {
  const w = await world('button', pinned), before = w.members().map((m) => box((under(m, 'spinner') ?? under(m, 'focusRing')) as Layer)).join();
  const middle = w.members().filter((m) => (under(m, 'spinner') as Layer | undefined)?.constraints.horizontal === 'CENTER').length;
  for (const by of steps) grow(w, by);
  const l = await w.listed(), moved = before !== w.members().map((m) => box((under(m, 'spinner') ?? under(m, 'focusRing')) as Layer)).join();
  ok(!l.length && (moved || steps.length > 1) && middle === 6, `#6294 theme/${name}: buttons ${steps.map((s) => (s > 0 ? `${s} wider` : `${-s} narrower`)).join(', then ')}, with their rings and spinners moved by Figma, list nothing (${l.length} of ${w.members().length})`);
  const r = await w.update(w.now);
  ok(!r.listed.length && r.out?.updated.length === pinned.length && !r.out.meanwhile && !(await w.listed(w.now)).length, `theme/${name}, updated: every one is updated, and the check after lists nothing`);
  // The edit is still told apart from what the theme did.
  const m = w.members().find((x) => under(x, 'focusRing'))!;
  (under(m, 'focusRing') as Layer).x += 6;
  grow(w, 4);
  ok((await w.listed(w.now)).join() === m.name, `theme/${name}, then moved: a ring somebody moves is listed after another theme change, alone`);
}

{
  // Odd both ways: the paddings by 3, the spinner by 1 and then 2, and the height with them.
  const w = await world('button', pinned), at = (): string => w.members().map((m) => box((under(m, 'spinner') ?? under(m, 'focusRing')) as Layer)).join(), was = at(), seen: string[] = [];
  for (const [space, icon] of [[3, 1], [-3, -1], [3, 1], [-3, -1], [-1, 2], [1, -2]] as const) { dense(w, space, icon); seen.push(`${at() === was ? 'same' : 'moved'} ${(await w.listed()).length}`); }
  ok(seen[0]!.startsWith('moved') && seen.every((x) => x.endsWith(' 0')), `#6294 density/there and back: untouched buttons list nothing at any of six density changes, three of them back (${seen.join(', ')})`);
  const m = w.members().find((x) => under(x, 'spinner'))!;
  (under(m, 'spinner') as Layer).x += 9;
  dense(w, 3, 1);
  ok((await w.listed()).join() === m.name, 'density/then moved: a spinner somebody moves is listed after the next change, alone');
}

say('With what else keeps an edit');
{
  // #6969: accepted, then an update that writes the variant. #6652: the ledger renames the layer first.
  const plans = planned('menu-item').filter((p) => p.coord.state === 'focus-visible').slice(0, 3), w = await world('menu-item', plans), m = w.members()[1]!, ring = (): Layer => under(m, 'focusRing');
  await w.update(w.now); await w.update(w.older);
  ring().x = 7; ring().y = 9;
  await w.update(w.older, { handEdits: 'accept' });
  const quiet = (await w.listed()).length, said: string[] = [];
  for (const next of [w.now, w.older]) { const r = await w.update(next); said.push(`${r.listed.join()} ${box(ring()).split(' ')[0]}`); }
  ok(!quiet && said.every((x) => x === `${m.name} 7,9`), `accepted/next updates: a ring moved and accepted is quiet, then listed and kept by the updates that write its variant (${quiet}; ${said.join('; ')})`);
  await w.update(w.now, { handEdits: 'overwrite' });
  ok(ring().x !== 7 && !(await w.listed(w.now)).length, `accepted/overwrite: and goes back when Overwrite is chosen (${box(ring())})`);
  ring().x = 7;
  const was = record(m).place.focusRing;
  renameRecord(m, new Map([['focusRing', 'halo']]));
  ring().name = 'halo';
  const now = record(m).place;
  ok(JSON.stringify(now.halo) === JSON.stringify(was) && !now.focusRing, 'renamed/record: where a layer sits goes with it when an update renames the layer');
  const edits = baselineDiff(readBaseline(m)!, baselineOf(await snapshotMember(m)));
  ok(edits.changed.includes('halo'), `renamed/moved: and its move is still found under the new name (${JSON.stringify(edits)})`);
}

say('A record from before this');
{
  const plans = planned('menu-item').filter((p) => p.coord.state === 'focus-visible').slice(0, 3), w = await world('menu-item', plans);
  w.members().forEach(asOlder);
  ok(!(await w.listed()).length, 'older/untouched: a set built by an older Prism3 lists nothing');
  const m = w.members()[1]!, ring = (): Layer => under(m, 'focusRing');
  ring().x = 7;
  ok(!(await w.listed()).length, 'older/no claim: its record can’t say a ring was moved, so nothing is listed. The limit, on purpose');
  await w.update(w.now);
  ok(w.members().every((x) => !!record(x).place?.focusRing) && !(await w.listed(w.now)).length, 'older/updated: one update records where each ring sits, and lists nothing');
  ring().x = 7;
  const r = await w.update(w.older);
  ok(r.listed.join() === m.name && ring().x === 7, `older/from then on: a ring moved after that is listed and kept (${ring().x})`);
}
{
  // An older record brought up to date as it is read gains no place either: what it would take is the moved one.
  const plans = planned('menu-item').filter((p) => p.coord.state === 'focus-visible').slice(0, 3), w = await world('menu-item', plans), m = w.members()[1]!;
  for (const x of w.members()) { const { place: _p, fields: _f, fv: _v, ...rest } = record(x); x.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(rest)); }
  (under(m, 'focusRing') as Layer).opacity = 0.5;
  await w.update(w.now);
  const kept = record(m).place?.focusRing;
  ok(kept === undefined && !!record(w.members()[0]!).place?.focusRing, `older/kept for another edit: a ring kept for its opacity has no place in its record, since nobody knows whether it was moved (${JSON.stringify(kept)})`);
}
{
  // A record can hold today's format but for one layer: an older one, updated around an edit there. Undone, that layer is brought up to date as
  // the check reads it, and what the record says of the ring has to survive that.
  const plans = planned('menu-item').filter((p) => p.coord.state === 'focus-visible').slice(0, 3), w = await world('menu-item', plans), m = w.members()[1]!;
  const { ['.']: _root, ...rest } = record(m).fields as Record<string, string>;
  m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify({ ...record(m), fields: rest }));
  const quiet = (await w.listed()).length;
  (under(m, 'focusRing') as Layer).x = 7;
  ok(!quiet && (await w.listed()).join() === m.name, `older/part of it: where one layer's record is an older one, a moved ring is still listed (${quiet} listed before)`);
}

say('Every set with such a layer, untouched');
{
  const wrong: string[] = [];
  let sets = 0, layers = 0;
  for (const d of componentDefs) {
    if (!d.figmaProperties || d.figmaProperties.emitAsComponents) continue;
    const all = planned(d.id).filter((p) => LIFTED.test(JSON.stringify(p.root)));
    if (!all.length) continue;
    const step = Math.max(1, Math.floor(all.length / 6)), w = await world(d.id, all.filter((_, i) => i % step === 0).slice(0, 6));
    sets++; layers += w.members().reduce((n, m) => n + Object.keys(record(m).place ?? {}).length, 0);
    const got = [(await w.listed()).length];
    for (const next of [w.now, w.older]) { const r = await w.update(next); got.push(r.listed.length, (await w.listed(next)).length, r.out?.meanwhile ? 1 : 0); }
    if (got.some(Boolean)) wrong.push(`${d.id} ${got}`);
  }
  ok(sets >= 30 && layers >= 150 && !wrong.length, `#6294 every set/untouched: ${sets} sets, ${layers} layers recorded; built, updated twice, and nothing listed (${wrong.join('; ') || 'none'})`);
}

say('While the update runs, and after one that stopped');
const rings = planned('menu-item').filter((p) => p.coord.state === 'focus-visible').slice(0, 3);
{
  const lost: string[] = [];
  let pauses = 0;
  for (const [name, edit] of [['moved', (n: Layer) => { n.x = 7; n.y = 9; }], ['resized', (n: Layer) => n.resize(300, 60)]] as const) for (let at = 0; at <= 40; at++) {
    const w = await world('menu-item', rings), m = w.members()[1]!, ring = (): Layer => under(m, 'focusRing');
    let n = 0;
    // 0: after the run read the file, before the set's turn.
    await w.update(w.now, { ...(at ? {} : { saving: () => edit(ring()) }), yieldTo: async () => { if (++n === at) edit(ring()); } }).catch(() => undefined);
    if (at && n < at) break;
    pauses++;
    const to = box(ring()), after = await w.update(w.older);
    if (!after.listed.includes(m.name) || box(ring()) !== to || !(name === 'moved' ? to.startsWith('7,9 ') : to.endsWith(' 300x60'))) lost.push(`${name} at ${at}: ${to}, then ${box(ring())}, listed ${after.listed.join('+') || 'none'}`);
  }
  ok(pauses >= 8 && !lost.length, `#6294 during/kept: a ring moved or resized at any of ${pauses} moments of a run stays, and the next check lists it (${lost.join('; ') || 'none lost'})`);
}
{
  // Kept as an edit to where the ring was, not as an edit to nothing: put back there, it is none.
  const still: string[] = [];
  let pauses = 0;
  for (let at = 1; at <= 40; at++) {
    const w = await world('menu-item', rings), m = w.members()[1]!, ring = (): Layer => under(m, 'focusRing'), was = ring().x;
    // Updated once first: the stand-in leaves a field unset in a build that an update writes, which would hide the case.
    await w.update(w.now); await w.update(w.older);
    let n = 0;
    await w.update(w.now, { yieldTo: async () => { if (++n === at) ring().x = 7; } });
    if (n < at) break;
    await w.update(w.now);
    pauses++;
    const moved = (await w.listed(w.now)).join();
    ring().x = was;
    const back = (await w.listed(w.now)).join();
    if (moved !== m.name || back) still.push(`pause ${at}: ${moved || 'none'}, then ${back || 'none'}`);
  }
  ok(pauses >= 4 && !still.length, `during/put back: a ring moved at any of ${pauses} pauses is listed, and once put back it isn't (${still.join('; ') || 'none'})`);
}
{
  const lost: string[] = [];
  let stops = 0;
  for (let at = 1; at <= 40; at++) {
    const w = await world('menu-item', rings), m = w.members()[1]!, ring = (): Layer => under(m, 'focusRing');
    const stop = async (): Promise<void> => { let n = 0; await w.update(w.now, { yieldTo: async () => { if (++n === at) throw new Error('stopped'); } }).catch(() => undefined); if (n < at) stops = -Math.abs(stops); };
    await stop();
    if (stops < 0) { stops = -stops; break; }
    stops++;
    ring().x = 7; ring().y = 9;
    // Stopped once more at the same pause, then run to the end, twice.
    await stop(); stops = Math.abs(stops);
    await w.update(w.now);
    const r = await w.update(w.older);
    if (!r.listed.includes(m.name) || !box(ring()).startsWith('7,9 ')) lost.push(`stop ${at}: ${box(ring())}, listed ${r.listed.join('+') || 'none'}`);
  }
  ok(stops >= 4 && !lost.length, `#6294 stopped/kept: a ring moved after a run stopped at any of its ${stops} pauses is kept through the runs that finish it (${lost.join('; ') || 'none lost'})`);
}
{
  // The run draws the grip further in, which changes nothing but its place, and stops. Somebody then puts it exactly where the variant's own record
  // has it: an edit to how the run left it.
  const lost: string[] = [], grips = planned('textarea').filter((p) => under(p.root as never, 'gripGlyph')).slice(0, 3), nearer = grips.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (under(q.root as never, 'gripGlyph') as P).cornerInset = 'icon/size/xs'; return q; });
  let stops = 0;
  for (let at = 1; at <= 40; at++) {
    const w = await world('textarea', grips, other(nearer)), m = w.members()[1]!, grip = (): Layer => under(m, 'gripGlyph'), edge = (): string => [grip().parent.width - grip().x - grip().width, grip().parent.height - grip().y - grip().height].join(), was = edge();
    let n = 0;
    await w.update(w.now, { yieldTo: async () => { if (++n === at) throw new Error('stopped'); } }).catch(() => undefined);
    if (n < at) break;
    if (edge() === was) continue;   // the run hadn't reached it
    if (!m.getSharedPluginData(NS, 'memberUpdating')) continue;   // or had finished it
    stops++;
    const [right, bottom] = was.split(',').map(Number) as [number, number];
    grip().x = grip().parent.width - right - grip().width; grip().y = grip().parent.height - bottom - grip().height;
    n = 0;
    await w.update(w.now, { yieldTo: async () => { if (++n === at) throw new Error('stopped'); } }).catch(() => undefined);
    await w.update(w.now);
    const r = await w.update(w.now);
    if (!r.listed.includes(m.name) || edge() !== was) lost.push(`stop ${at}: ${was} from the corner is now ${edge()}, listed ${r.listed.join('+') || 'none'}`);
  }
  ok(stops >= 1 && !lost.length, `#6294 stopped/moved back: a grip put back where it was before the stopped run stays there (${stops} stops; ${lost.join('; ') || 'none lost'})`);
}

say('The comparison, on typed numbers');
{
  const on = (at: number, size: number, box: number, pin: string, own = true): Spot => [{ at, size, box, pin, own }];
  const calm: [string, Spot, Spot][] = [
    ['a ring stretched by 13', on(-2, 104, 100, 'STRETCH'), on(-2, 117, 113, 'STRETCH')],
    ['a spinner due at 26.5 that stands at 27', on(27, 16, 70, 'CENTER', false), on(27, 16, 69, 'CENTER', false)],
    ['the same, back at the first width', on(26.5, 16, 69, 'CENTER', false), on(27, 16, 69, 'CENTER', false)],
    ['the same, three widths later and back', on(26.5, 16, 69, 'CENTER', false), on(30, 16, 69, 'CENTER', false)],
    ['an end icon that follows the far edge', on(80, 16, 100, 'MAX', false), on(97, 16, 117, 'MAX', false)],
    ['an end icon whose variable grew', on(80, 16, 100, 'MAX', false), on(76, 20, 100, 'MAX', false)],
    ['a glyph scaled to half', on(6, 12, 24, 'SCALE'), on(3, 6, 12, 'SCALE')],
  ];
  const edits: [string, Spot, Spot][] = [
    ['a ring moved one pixel', on(-2, 104, 100, 'STRETCH'), on(-1, 104, 100, 'STRETCH')],
    ['a ring moved, then the button 13 wider', on(-2, 104, 100, 'STRETCH'), on(5, 117, 113, 'STRETCH')],
    ['a ring resized', on(-2, 104, 100, 'STRETCH'), on(-2, 98, 100, 'STRETCH')],
    ['a spinner moved five pixels', on(27, 16, 70, 'CENTER', false), on(32, 16, 70, 'CENTER', false)],
    ['an end icon left behind by hand', on(80, 16, 100, 'MAX', false), on(90, 16, 117, 'MAX', false)],
    ['a part of its component’s size, resized', on(0, 16, 100, 'MIN', false), on(0, 22, 100, 'MIN')],
  ];
  for (const [name, a, b] of calm) ok(sameSpot(a, b, true), `spot/nobody’s: ${name}`);
  for (const [name, a, b] of edits) ok(!sameSpot(a, b, true), `spot/an edit: ${name}`);
}

say(`${failed ? `\n✗ ${failed} of ${executed} failed` : '\n✓ all passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
