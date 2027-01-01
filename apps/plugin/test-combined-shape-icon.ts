/**
 * #5636 (owner decision Q5636.1 A) — AN ICON SOMEBODY DREW AS ONE COMBINED SHAPE TAKES THE COLOR OF THE PART IT SITS IN, as every other icon
 * does, and a color set on it by hand inside a variant is a hand edit, kept. Update colored vectors only, so Search field said "no VECTOR inside
 * this node to paint" on all 84 variants and its disabled icon stayed dark.
 *
 *   npx tsx apps/plugin/test-combined-shape-icon.ts
 *
 * THE FILE: every icon component in it is one `BOOLEAN_OPERATION` in a color of its own, black (`combinedShapes`). `before` is the file as the
 * revision before this one left it: each shape in its component's color, and the record written over that.
 *
 * A PERSON'S OWN ICON THAT STAYS (owner, 2026-12-31) is the exact case: a live `icon/search` with no record, one combined shape bound to a variable,
 * in a Search field updated twice. Every write to that component is counted.
 *
 * EVERY COMPONENT THAT SHOWS AN ICON is found from the plans, by the ink they push into an instance. INDEPENDENCE (docs/34): the counts and colors
 * Search field must end with are typed here, read off the shim's nodes; what each other part must show is its plan's, never the executor's report.
 *
 * Mutations this fails by name:
 *   · the writer back to vectors (`takesInk` in `write-components.ts`) → `search field/…`, `own icon/colored`, `every icon/fresh`, `every icon/updated`;
 *   · the reading back to vectors (`shapes`) → `by hand/named`, `by hand/kept`;
 *   · a combined shape's fill still read as a layer's own (`takesInk(c)` in `shownInside`) → `icon recolored/nobody's`;
 *   · one in its component's color counted (`untouched`) → `mixed/nobody's`;
 *   · the combined shapes left out of the record, or not compared (`shapesDiffer`) → `mixed/put back`; one in its component's color both times compared (`shapesMoved`) →
 *     `icon recolored/followed`; not kept from the earlier record for a layer the update keeps (`finishUpdated`) → `mixed/put back, three updates on`, `mixed/undone`; this
 *     version's put on a record with none (its `delete`) → `mixed/undone, a record from before`; nor for one
 *     edited in the run (`asEdited`) → `mixed/put back mid-run, then undone`; one put back not told during the run (`unlikeMoved`) → `mixed/put back during the run`; the value a record has held since #6900 changed → every `record as before/…`;
 *   · one with nothing set not noted (`here.length`) → `by hand/during the run`;
 *   · what an icon is colored left out of a look (`iconInk` in `stand`, `member-baseline.ts`) → every `during/…`; vectors or combined shapes alone read there → the other's `during/…`;
 *   · the paste script back to vectors (`anatomy-paste.ts`) → `pasted/…`;
 *   · what is drawn not asked of one (`drawn.ts`) → `drawn wrong/due`; the revision naming fewer sets → `due/…`.
 */
import './fast-yield';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { planToPluginJs } from '@prism3/engine/paste';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { previewUpdate, recordKeepsNow } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { hashOf, heldSignature, inkOf, nodesByPath, snapshotMember, writeBaseline } from './src/member-baseline';
import { asRead, changedSince } from './src/run-edits';
import { reaches } from './src/executor-reach';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const realLog = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; realLog(...a); };

type Any = any;
/** The revision that first colored such a shape, which names every set that shows an icon. */
const NS = 'prism3', REVISION = 135;
const BLACK = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 } }];
/** The color every icon component in the file is drawn in. */
let icon: Any[] = BLACK;
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
const nodesOf = (n: Any): Any[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** The parts of a plan that push a color into an instance, by name. */
const inked = (p: AnatomyPlan): Map<string, string> => new Map(nodesOf(p.root).filter((n) => n.descendantFills && (n.type === 'INSTANCE_SWAP' || n.type === 'NESTED_INSTANCE')).map((n) => [n.name, n.descendantFills]));
const union = (inst: Any): Any => inst.findAll((x: Any) => x.type === 'BOOLEAN_OPERATION')[0];
const colorOf = (shape: Any): string => String(shape.fills[0].boundVariables?.color?.id ?? (shape.fills[0].color.r ? 'red' : 'own')).replace(/^V:/, '');

const file = async (id: string, plans: AnatomyPlan[], shaped = (_name: string): boolean => true, mine?: { name: string; ink: string }) => {
  const page: Page = { children: [] }, all = plans.flatMap((p) => nodesOf(p.root));
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...all.flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => o.value)])])].filter((c) => !!c && c !== mine?.name),
    page, liveRoot: true, ...(mine ? { liveComponents: true } : {}), identities: true, scaleConstrained: true, wrapNode: figmaInstances(page), combinedShapes: (name: string) => (shaped(name) ? icon : undefined),
  } as Any) as Any;
  // A person's own component, on the page, with no record of Prism3's on it: one combined shape, its fill bound to `ink`.
  if (mine) {
    const v = (await api.variables.getLocalVariablesAsync()).find((x: Any) => x.id === `V:${mine.ink}`), { r, g, b } = v.resolveForConsumer().value;
    const c = api.createComponentFromNode(api.createFrame()), shape = api.createFrame();
    c.name = mine.name; Object.assign(shape, { type: 'BOOLEAN_OPERATION', name: 'Union', booleanOperation: 'UNION', fills: [{ ...BLACK[0], color: { r, g, b }, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: v.id } } }] });
    c.appendChild(shape); if (!page.children.includes(c)) page.children.push(c);
  }
  const built = await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = page.children.find((n) => n.name === id || n.type === 'COMPONENT_SET') as Any;
  const members: Any[] = set.type === 'COMPONENT_SET' ? set.children : [set];
  const planOf = new Map(plans.map((p) => [planComponentName(p), p]));
  /** Each colored part of a variant, with what it should show. An instance's own layers aren't the variant's. */
  const slots = (m: Any): { part: string; inst: Any; want: string }[] => {
    const want = inked(plans.length === 1 ? plans[0]! : planOf.get(m.name)!);
    const find = (n: Any): Any[] => (n.children ?? []).flatMap((c: Any) => [c, ...(c.type === 'INSTANCE' ? [] : find(c))]);
    return find(m).filter((n) => n.type === 'INSTANCE' && want.has(n.name) && union(n)).map((n) => ({ part: n.name, inst: n, want: want.get(n.name)! }));
  };
  const older = (m: Any): void => { const [v, p] = m.getSharedPluginData(NS, STAMP_KEY).split('|'); m.setSharedPluginData(NS, STAMP_KEY, `${v}|${p}|${REVISION - 1}`); };
  /** As the revision before left it. `by`: what a person had put on it by then. */
  const before = async (by?: () => void): Promise<void> => {
    for (const m of members) { for (const s of slots(m)) union(s.inst)._ink = undefined; await writeBaseline(m); older(m); }
    by?.();
  };
  const check = async (next = plans) => (await previewUpdate(host, [{ def: id, plans: next }])).sets[0]!;
  /** `during`: what lands at the run's third hand back, before its last variants are written. */
  const update = async (next = plans, handEdits: 'keep' | 'overwrite' = 'keep', during?: () => void) => { const t = [{ def: id, plans: next }]; let k = 0; return (await applyUpdate(host, api, t, previewHashOf(await previewUpdate(host, t)), { choices: { handEdits }, ...(during ? { chunk: 1, yieldTo: async () => { if (++k === 3) during(); } } : {}) })).outcomes[0]!; };
  return { api, page, built, members, slots, before, older, check, update };
};
const missed = (l: readonly string[]): string[] => l.filter((x) => x.includes('descendantFills'));

console.log('Search field, whose own icon is a combined shape (#5636)');
for (const [what, plans, rest, off] of [['every size', plansOf('search-field'), 72, 12], ['one size off', plansOf('search-field').filter((p) => p.size !== 'small'), 48, 8]] as const) {
  const f = await file('search-field', plans);
  const lead = (): string[] => f.members.flatMap((m) => f.slots(m).filter((s) => s.part === 'leadingVisual').map((s) => colorOf(union(s.inst))));
  const counts = (): string => JSON.stringify([lead().filter((c) => c === 'color/icon/primary').length, lead().filter((c) => c === 'color/disabled/on-fill').length]);
  ok(!missed(f.built.misses).length && counts() === `[${rest},${off}]`, `search field/fresh, ${what}: ${rest} icons take the icon color and the ${off} disabled ones the disabled color, with nothing missed (${counts()}; ${missed(f.built.misses).length} missed)`);
  await f.before();
  const was = lead().every((c) => c === 'own'), p = await f.check(), o = await f.update(), next = await f.check();
  ok(was && p.counts.update === rest + off && !p.handEdits.length && !missed(o.misses).length && counts() === `[${rest},${off}]`, `search field/updated, ${what}: the file as it was is due, and the update colors every one (${JSON.stringify(p.counts.update)}; ${counts()}; ${missed(o.misses).length} missed)`);
  ok(next.counts.current === rest + off, `search field/settled, ${what}: and the next check finds nothing to do (${next.counts.current})`);
}

console.log('a person’s own icon/search, meant to stay, its color already bound to a variable');
for (const ink of ['color/icon/primary', 'color/text/secondary']) {
  const f = await file('search-field', plansOf('search-field'), () => false, { name: 'icon/search', ink });
  const icon0 = f.page.children.find((n) => n.name === 'icon/search') as Any, all = (n: Any): Any[] => [n, ...(n.children ?? []).flatMap(all)];
  const lead = (): string[] => f.members.flatMap((m) => f.slots(m).filter((s) => s.part === 'leadingVisual').map((s) => colorOf(union(s.inst))));
  const counts = (): string => JSON.stringify([lead().filter((c) => c === 'color/icon/primary').length, lead().filter((c) => c === 'color/disabled/on-fill').length]);
  await f.before();
  const from = [...new Set(lead())].join();
  // Every write to the icon or its shape from here on is counted, whatever it writes.
  let writes = 0;
  const wrote = JSON.stringify(all(icon0).map((n) => [n.name, n.type, n.fills, n.width, n.height, n.x, n.y])), marks = ['memberStamp', 'memberAsBuilt'].map((k) => icon0.getSharedPluginData(NS, k)).join('');
  for (const n of all(icon0)) { let held = n.fills; Object.defineProperty(n, 'fills', { configurable: true, enumerable: true, get: () => held, set: (v) => { writes++; held = v; } }); for (const k of ['setSharedPluginData', 'setPluginData', 'resize', 'appendChild', 'remove', 'setBoundVariable']) { const was = n[k]; if (typeof was === 'function') n[k] = (...a: unknown[]) => { writes++; return was.apply(n, a); }; } }
  const first = await f.update(), one = await f.check(), again = await f.update(), two = await f.check();
  const say = `icon drawn in ${ink}`;
  ok(from === ink && counts() === '[72,12]' && !missed([...first.misses, ...again.misses]).length, `own icon/colored, ${say}: 72 take the icon color and the 12 disabled ones the disabled color, and no line says it couldn't (${from} then ${counts()}; ${missed(first.misses).length}, ${missed(again.misses).length} missed)`);
  ok([one, two].every((p) => p.counts.current === 84 && !p.handEdits.length) && again.updated.length === 0, `own icon/settled, ${say}: nothing reads as edited after either update, and the second writes nothing (${one.counts.current}, ${two.counts.current}; ${again.updated.length})`);
  ok(marks === '' && writes === 0 && JSON.stringify(all(icon0).map((n) => [n.name, n.type, n.fills, n.width, n.height, n.x, n.y])) === wrote, `own icon/untouched, ${say}: icon/search has no record of Prism3's and is never written (${writes} writes)`);
}

console.log('every component that shows an icon');
{
  const shown: string[] = [], bad: Record<'fresh' | 'nobody' | 'updated' | 'settled' | 'named' | 'kept' | 'due', string[]> = { fresh: [], nobody: [], updated: [], settled: [], named: [], kept: [], due: [] };
  let parts = 0;
  for (const d of componentDefs.filter((x) => x.figmaProperties && !x.figmaProperties.emitAsComponents)) {
    const every = plansOf(d.id), seen = new Set<string>();
    // The first variant with each part and each color, and one more beside it to stay untouched.
    const some = every.filter((p) => { const k = [...inked(p)].map((x) => x.join('=')).filter((x) => !seen.has(x)); k.forEach((x) => seen.add(x)); return k.length > 0; });
    if (!some.length) continue;
    const plans = every.filter((p, i) => some.includes(p) || i < 2), f = await file(d.id, plans);
    if (!f.members.some((m) => f.slots(m).length)) { bad.fresh.push(`${d.id}: no part found`); continue; }
    shown.push(d.id);
    if (!reaches(d.id, REVISION - 1, REVISION)) bad.due.push(d.id);
    const right = (): boolean => f.members.every((m) => f.slots(m).every((s) => { parts++; return colorOf(union(s.inst)) === s.want; }));
    if (!right() || missed(f.built.misses).length) bad.fresh.push(d.id);
    await f.before();
    const p = await f.check();
    if (p.handEdits.length) bad.nobody.push(`${d.id}: ${p.handEdits[0]!.path}`);
    const o = await f.update();
    if (!right() || missed(o.misses).length) bad.updated.push(d.id);
    if ((await f.check()).counts.current !== f.members.length) bad.settled.push(`${d.id} ${JSON.stringify((await f.check()).counts)}`);
    // By hand: on a file from before, and on one this revision wrote.
    for (const older of [true, false]) {
      const m = f.members.find((x) => f.slots(x).length)!, part = f.slots(m)[0]!, red = (): void => { union(part.inst).fills = RED; };
      if (older) await f.before(red); else { await f.update(plans, 'overwrite'); red(); f.members.forEach(f.older); }
      const named = (await f.check()).handEdits.filter((h) => h.path.split('/').pop()!.startsWith(part.part));
      if (named.length !== 1 || named[0]!.member !== m.name) bad.named.push(`${d.id} ${part.part}, ${older ? 'older' : 'new'} (${named.length})`);
      await f.update();
      if (colorOf(union(part.inst)) !== 'red') bad.kept.push(`${d.id} ${part.part}, ${older ? 'older' : 'new'}`);
    }
  }
  const say = (l: string[]): string => l.slice(0, 6).join('; ') || 'none wrong';
  console.log(`  ${shown.length} components: ${shown.join(', ')}`);
  ok(shown.length >= 30 && parts > 200 && !bad.fresh.length, `every icon/fresh: on each of ${shown.length} components, an icon drawn as a combined shape takes its part's color when built (${say(bad.fresh)})`);
  ok(!bad.nobody.length, `every icon/nobody's: a file from before, untouched, lists no hand edit (${say(bad.nobody)})`);
  ok(!bad.updated.length, `every icon/updated: and an update colors them, with nothing missed (${say(bad.updated)})`);
  ok(!bad.settled.length, `every icon/settled: after which nothing is due (${say(bad.settled)})`);
  ok(!bad.named.length, `by hand/named: a color set by hand on the shape inside one variant is named there and nowhere else, on an older file and a new one (${say(bad.named)})`);
  ok(!bad.kept.length, `by hand/kept: and an update leaves it (${say(bad.kept)})`);
  ok(!bad.due.length, `due/every one: each reads due for this revision, since a file can hold such an icon in any of them (${say(bad.due)})`);
}

{
  const f = await file('search-field', plansOf('search-field').slice(0, 4)), m = f.members[0], s = f.slots(m)[0]!;
  await f.before();
  const was = asRead(String(m.name), await snapshotMember(m)), calm = changedSince(was, await snapshotMember(m), new Map());
  union(s.inst).fills = RED;
  const now = changedSince(was, await snapshotMember(m), new Map());
  ok(!calm && !!now && [...now.changed].some((p) => p.endsWith(s.part)), `by hand/during the run: colored between the run's check and its write, it is seen (${[...(now?.changed ?? [])].join()})`);
  await f.update(undefined, 'overwrite');
  ok(colorOf(union(s.inst)) === s.want, `by hand/overwrite: Overwrite gives it the part's color again (${colorOf(union(s.inst))})`);
}

// Colored by hand while the update runs, before it reaches that variant, or right after it wrote it (#7062).
for (const shape of ['combined shape', 'vector'] as const) for (const when of ['before its turn', 'after it'] as const) for (const choice of ['keep', 'overwrite'] as const) {
  const f = await file('search-field', plansOf('search-field').filter((p) => p.size === 'medium').slice(0, 6), () => shape === 'combined shape');
  const drawn = (m: Any): Any => nodesOf(m).find((n) => n.type === 'INSTANCE' && n.name === 'leadingVisual').findAll((x: Any) => x.type === 'VECTOR' || x.type === 'BOOLEAN_OPERATION')[0];
  f.members.forEach(f.older);
  const m = f.members[when === 'after it' ? 0 : 5], others = f.members.filter((x) => x !== m);
  const o = await f.update(undefined, choice, () => { drawn(m).fills = RED; }), said = [...(o.meanwhile?.left ?? []), ...(o.meanwhile?.kept ?? [])], next = await f.check();
  ok(colorOf(drawn(m)) === 'red' && others.every((x) => colorOf(drawn(x)) !== 'red') && said.join() === m.name && o.updated.length === (when === 'after it' ? 6 : 5) && next.handEdits.map((h) => h.member).join() === m.name,
    `during/${shape}, ${when}, ${choice} #7062: its color stays, the result names that variant alone, and the next check lists it (${colorOf(drawn(m))}; ${said.join() || 'not named'}; ${o.updated.length} updated; ${next.handEdits.length} listed)`);
}

{
  // An icon of a vector and a combined shape, on a file from before: Prism3 colored the vector and left the shape in its component's color.
  const f = await file('search-field', plansOf('search-field').filter((p) => ['rest', 'disabled'].includes(String(p.coord.state)) && p.size === 'medium').slice(0, 4), (name) => name.startsWith('icon/'));
  let dotted: Any[] = BLACK;
  const mix = (inst: Any): void => {
    const u = union(inst), v = { name: 'Vector', type: 'VECTOR', id: `${u.id}v`, fills: JSON.parse(JSON.stringify(u.fills)), strokes: [] }, all = inst.findAll.bind(inst);
    const main = inst.mainComponent, theirs = main.findAll.bind(main), dot = { name: 'Vector', type: 'VECTOR', id: 'dot', get fills() { return dotted; }, strokes: [] };
    Object.defineProperty(inst, 'findAll', { configurable: true, value: (g: (x: Any) => boolean) => [...[v].filter(g), ...all(g)] });
    Object.defineProperty(inst, 'getMainComponentAsync', { configurable: true, value: async () => ({ type: 'COMPONENT', name: main.name, id: 'mixed', parent: main.parent, componentPropertyDefinitions: {}, children: [dot, ...main.children], findAll: (g: (x: Any) => boolean) => [...[dot].filter(g), ...theirs(g)] }) });
  };
  f.members.forEach((m) => f.slots(m).forEach((s) => mix(s.inst)));
  // The icon's vector was in the part's color when the record was made, and has another since.
  dotted = f.slots(f.members.find((x) => /state=rest/.test(x.name))!)[0]!.inst.findAll((x: Any) => x.type === 'VECTOR')[0].fills;
  await f.before();
  dotted = BLACK;
  const since = await f.check();
  ok(!since.handEdits.length, `mixed/older, icon recolored: nor on an older file whose icon has changed since (${since.handEdits.map((h) => h.path).join() || 'none'})`);
  await f.before();
  // Their records say nothing by value, as before #6900.
  for (const m of f.members) { const { held: _h, ...b } = JSON.parse(m.getSharedPluginData(NS, 'memberAsBuilt')); m.setSharedPluginData(NS, 'memberAsBuilt', JSON.stringify(b)); }
  const p = await f.check();
  ok(!p.handEdits.length, `mixed/nobody's: a combined shape still in its component's color, beside a vector in the part's, is no edit (${p.handEdits.length})`);
  // Once this revision has colored both, a shape put back to the icon's own color by hand is a person's, though the vector beside it still shows the part's.
  await f.update();
  const m = f.members.find((x) => x.name.includes('state=disabled')), s = f.slots(m)[0]!, colored = colorOf(union(s.inst)), calm = await f.check();
  const was = asRead(String(m.name), await snapshotMember(m));
  union(s.inst).fills = BLACK;
  const late = changedSince(was, await snapshotMember(m), new Map());
  ok([...(late?.changed ?? [])].some((p) => p.endsWith(s.part)), `mixed/put back during the run: between the run's check and its write, it is seen (${[...(late?.changed ?? [])].join() || 'not seen'})`);
  const seen = await f.check(), named = seen.handEdits.map((h) => `${h.member} ${h.path.split('/').pop()}`);
  f.members.forEach(f.older);
  await f.update();
  ok(colored === 'color/disabled/on-fill' && !calm.handEdits.length && named.join() === `${m.name} ${s.part}` && colorOf(union(s.inst)) === 'own', `mixed/put back: a combined shape set back to the icon's own color on a disabled variant is named and kept (${colored}; ${named.join() || 'not named'}; ${colorOf(union(s.inst))})`);
  // And again at each update after: what was kept isn't recorded as built.
  const listed: number[] = [];
  for (let k = 0; k < 3; k++) { f.members.forEach(f.older); listed.push((await f.check()).handEdits.length); await f.update(); }
  ok(listed.join() === '1,1,1' && colorOf(union(s.inst)) === 'own', `mixed/put back, three updates on #7096: each lists it and keeps it (${listed.join()} listed; ${colorOf(union(s.inst))})`);
  // Another color, kept, and then Prism3's own put back: nothing differs from what Prism3 made.
  await f.update(undefined, 'overwrite');
  const ours = JSON.parse(JSON.stringify(union(s.inst).fills));
  union(s.inst).fills = RED;
  f.members.forEach(f.older);
  await f.update();
  const redKept = colorOf(union(s.inst));
  union(s.inst).fills = ours;
  const undone = await f.check();
  ok(redKept === 'red' && !undone.handEdits.length, `mixed/undone #7096: a color kept, and then Prism3's put back, is no edit (${redKept}; ${undone.handEdits.length} listed)`);
  // The same on a record from before #7096, which goes on saying nothing of the shapes once the update has kept the layer.
  { const { shapes: _s, ...b } = JSON.parse(m.getSharedPluginData(NS, 'memberAsBuilt')); m.setSharedPluginData(NS, 'memberAsBuilt', JSON.stringify(b)); }
  union(s.inst).fills = RED;
  f.members.forEach(f.older);
  await f.update();
  const redToo = colorOf(union(s.inst));
  union(s.inst).fills = ours;
  const undoneToo = await f.check();
  ok(redToo === 'red' && !undoneToo.handEdits.length, `mixed/undone, a record from before #7096: nor there (${redToo}; ${undoneToo.handEdits.length} listed)`);
  // Put back while the run goes on, on the variant it wrote first: the record it leaves still says so.
  f.members.forEach(f.older);
  const first = f.members[0], early = f.slots(first)[0]!, before = JSON.parse(JSON.stringify(union(early.inst).fills)), run = await f.update(undefined, 'keep', () => { union(early.inst).fills = BLACK; }), then = await f.check();
  ok(!!run.meanwhile && then.handEdits.map((h) => h.member).join() === first.name && colorOf(union(early.inst)) === 'own', `mixed/put back mid-run, the check after #7096: it is listed (${JSON.stringify(run.meanwhile?.kept ?? run.meanwhile?.left ?? [])}; ${then.handEdits.length} listed; ${colorOf(union(early.inst))})`);
  union(early.inst).fills = before;
  const cleared = await f.check();
  ok(!cleared.handEdits.length, `mixed/put back mid-run, then undone #7096: with Prism3's color on it again, nothing is listed (${cleared.handEdits.length})`);
  // The icon itself given the disabled color since: nobody touched the variants.
  await f.update(undefined, 'overwrite');
  icon = JSON.parse(JSON.stringify(union(s.inst).fills));
  const same = await f.check();
  icon = BLACK;
  ok(!same.handEdits.length, `mixed/icon recolored: the icon given the part's own color since is no edit (${same.handEdits.map((h) => h.path).join() || 'none'})`);
}

{
  // RECORDS FROM BEFORE #7096, on files nobody touched: the icon's value is its colors alone, and nothing says which shapes have them. Typed here, not read
  // back from a record this version wrote, so a change to that value fails.
  const plans = plansOf('search-field').filter((p) => p.size !== 'large').slice(0, 24), recolored = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of nodesOf(q.root)) if (n.descendantFills) n.descendantFills = 'color/text/secondary'; return q; }), bare = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of nodesOf(q.root)) delete n.descendantFills; return q; });
  const old = async (id = 'search-field', built = plans) => {
    const f = await file(id, built, (name) => name.startsWith('icon/'));
    let icons = 0;
    for (const m of f.members) {
      await writeBaseline(m);
      const { shapes: _s, ...b } = JSON.parse(m.getSharedPluginData(NS, 'memberAsBuilt'));
      for (const [path, n] of nodesByPath(await snapshotMember(m))) {
        const s = f.slots(m).find((x) => path.split('/').pop() === x.part), u = union(s?.inst ?? { findAll: () => [] });
        if (!u) continue;
        const [props, look, inside] = JSON.parse(heldSignature(n)!) as [unknown, unknown, [string, string, string, string][]];
        b.held[path] = hashOf([props, look, inside.map((e) => (e[1] === 'icon' ? ['', 'icon', '', `${inkOf(u.fills)}${inkOf(u.strokes)}`] : e))]);
        icons++;
      }
      m.setSharedPluginData(NS, 'memberAsBuilt', JSON.stringify(b));
    }
    return { ...f, icons };
  };
  for (const [what, to, state] of [['the same plan', plans, 'current'], ['another color', recolored, 'update'], ['no color', bare, 'update']] as const) {
    const f = await old(), p = await f.check(to);
    ok(f.icons >= 24 && p.counts[state] === 24 && !p.handEdits.length, `record as before/${what} #7096: nothing reads as edited (${f.icons} icons; ${JSON.stringify(p.counts[state])} ${state}; ${p.handEdits.length} edits)`);
  }
  {
    const f = await old();
    for (const m of f.members) m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|\d+$/, ''));
    const p = await f.check(), o = await f.update(), after = await f.check();
    ok(p.counts.revisionUnknown === 24 && !o.misses.length && !o.content.length && after.counts.current === 24, `record as before/stamp renewed #7096: all 24 take the stamp (${p.counts.revisionUnknown}; ${after.counts.current} current; ${o.content[0] ?? ''})`);
  }
  {
    // Prism3 gives these icons no color, so each shape follows its component. The record is this version's.
    const f = await file('search-field', bare, (name) => name.startsWith('icon/'));
    for (const m of f.members) await writeBaseline(m);
    const held = Object.keys(JSON.parse(f.members[0].getSharedPluginData(NS, 'memberAsBuilt')).shapes ?? {}).length;
    icon = RED;
    const p = await f.check(bare);
    icon = BLACK;
    ok(held > 0 && p.counts.current === 24 && !p.handEdits.length, `icon recolored/followed #7096: a shape that only follows its component is no edit when the component is recolored (${held} recorded; ${p.counts.current} current; ${p.handEdits.length} edits)`);
  }
  {
    // Nav item had a size, and each small variant merges into its medium one. Nobody edited them, so nothing keeps the set from it.
    const now = plansOf('nav-item').filter((p) => p.coord.orientation === 'horizontal' && p.coord.expansion === 'none' && p.coord.state === 'rest');
    const sized = now.flatMap((p) => ['medium', 'small'].map((size) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan, c = q.coord as Record<string, string>; for (const k of ['orientation', 'expansion', 'state']) delete c[k]; q.gridAxisOrder = q.gridAxisOrder.filter((x) => !['orientation', 'expansion', 'state'].includes(x)); q.size = size as Any; return q; }));
    const f = await old('nav-item', sized), p = await f.check(now), o = await f.update(now), g = await old('nav-item', sized), m = g.members.find((x) => /size=small/.test(x.name));
    union(g.slots(m)[0]!.inst).fills = RED;
    const held = await g.check(now), stays = await g.update(now);
    ok(f.icons >= 4 && p.merges?.length === 2 && p.merges.every((x) => !x.own) && !p.handEdits.length && o.merged?.length === 2, `record as before/merged #7096: both small variants merge (${f.icons} icons; ${JSON.stringify(p.merges?.map((x) => !!x.own))}; ${o.merged?.length ?? 0} merged; ${o.refused ?? o.stopped ?? ''})`);
    ok(!!held.merges?.some((x) => x.own) && !stays.merged?.length && !m.removed && colorOf(union(g.slots(m)[0]!.inst)) === 'red', `record as before/edited, not merged #7096: with its icon colored by hand, the set waits and the color stays (${JSON.stringify(held.merges?.map((x) => !!x.own))}; ${stays.merged?.length ?? 0} merged)`);
  }
  {
    const f = await old(), kept: string[] = [];
    for (const m of f.members) { const why = await recordKeepsNow(m, m.name, { def: 'search-field', plans } as Any); if (why) kept.push(why); }
    ok(!kept.length, `record as before/size turned off #7096: no variant is kept as edited (${kept.length}; ${kept[0] ?? 'none'})`);
  }
}

{
  // The icon was in the part's own color when the set was built, and somebody has since given the icon another. Each variant keeps the part's.
  icon = [{ ...BLACK[0], boundVariables: { color: { id: 'V:color/icon/primary' } } }];
  const f = await file('search-field', plansOf('search-field').filter((p) => p.coord.state === 'rest').slice(0, 4), (name) => name.startsWith('icon/')), s = f.slots(f.members[0])[0]!;
  icon = BLACK;
  const p = await f.check();
  ok(colorOf(union(s.inst)) === 'color/icon/primary' && p.counts.current === 4 && !p.handEdits.length, `icon recolored/nobody's: the icon given another color since is no edit on a variant that shows the part's (${JSON.stringify(p.counts)})`);
  // The color a shape stores is not what its variable comes to, so Figma draws it wrong.
  union(s.inst)._ink = [{ ...union(s.inst).fills[0], color: { r: 0, g: 0, b: 0 } }];
  const wrong = await f.check();
  ok(wrong.counts.update === 1 && wrong.counts.current === 3 && !wrong.handEdits.length, `drawn wrong/due: a combined shape drawn in another color than its variable's is put right (${JSON.stringify(wrong.counts)})`);
}

{
  // The script a person pastes builds the same: a disabled variant and one at rest.
  for (const state of ['rest', 'disabled']) {
    const plan = plansOf('search-field').find((p) => p.coord.state === state && p.size === 'medium')!, page: Page = { children: [] };
    const api = makeShim({ vars: [...new Set([...planBoundVars(plan.root), ...planPaintVars(plan.root)])], styles: [...new Set(planTextStyles(plan.root))], effects: [], comps: [SWAP_TARGET, ...nodesOf(plan.root).flatMap((n) => [n.swapTarget, n.nestTarget])].filter(Boolean), page, liveRoot: true, combinedShapes: () => BLACK } as Any) as Any;
    const run = await new Function('figma', `return (async () => { ${planToPluginJs(plan)} })()`)(api) as { misses?: string[] };
    const find = (n: Any): Any => (n.name === 'leadingVisual' ? n : (n.type === 'INSTANCE' ? [] : n.children ?? []).map(find).find(Boolean));
    const got = colorOf(union(page.children.map(find).find(Boolean)));
    ok(got === (state === 'rest' ? 'color/icon/primary' : 'color/disabled/on-fill') && !missed(run?.misses ?? []).length, `pasted/${state}: the paste script colors it too (${got}; ${missed(run?.misses ?? []).length} missed)`);
  }
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
