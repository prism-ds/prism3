/**
 * EDITS MADE AFTER AN UPDATE THAT DIDN'T FINISH (#5891), against the shim. `test-update-kept-main.ts` holds the stop
 * through the real `main.ts`; this suite holds the close, a second stop, and marks from before the record.
 *
 *   npx tsx apps/plugin/test-edits-after-stop.ts
 *
 * Tag is built by the real executor from a plan with other padding, then updated to today's through `previewUpdate` and
 * `applyUpdate`, as `main.ts` runs them. A CLOSE is a member yield that never resolves, so nothing after it runs. A STOP is
 * the yield throwing. EXPECTED is typed: the variants edited here, by name. ACTUAL is the check, the status read
 * (`handEditsOf`), and the nodes after the next run with Keep.
 *
 * Mutations, each failing by name:
 *   · no record before the build's pass → `close/counted`, `close/unreached value`;
 *   · no record after a stop → `stop/counted`, `stop/reached value`;
 *   · a record trusted whatever the mark (`readLeft`'s space check dropped) → `close/no edits`;
 *   · a layer neither the record nor the plan has not counted → `close/reached layer`, `old mark/layer`;
 *   · the members the build was part-way through not named → `close/named`, `old mark/named`;
 *   · a record taken again on a variant the build never reached (#5924 review) → `during/counted`, `during/kept`;
 *   · a newly kept edit not compared with what it was made over (`keepOverLeft` a no-op) → `added layer/still counted`,
 *     `added layer/second stop`, `undone/unedited`;
 *   · the first record taken before the set's own writes → `set writes/no edits`;
 *   · a deleted layer not counted → `deleted/kept`;
 *   · `handEditsOf` with a rule of its own → `close/no edits`, `stop/counted`, by the status read's count.
 */
import { MADE_KEY, propertyKeys } from './src/made-properties';
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { handEditsOf, previewUpdate, previewVerdict, checkedSetOf, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { LEFT_KEY, UPDATING_KEY, writeBaseline } from './src/member-baseline';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

const plans = figmaAnatomySet(componentDefs.find((d) => d.id === 'tag')!, { swapTarget: SWAP_TARGET }).slice(0, 10);
const target: UpdateTarget = { def: 'tag', plans };
/** The plan the file was built from: every member's side padding, and its content row's gap, on another variable, so the
 *  update really writes to each member and its own writes differ from the record. */
const WAS = 'space/0';
const plansWas = plans.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  for (const n of [q.root, q.root.children!.find((c) => c.name === 'content')!]) for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) (n.bound as Record<string, string>)[k] = WAS;
  return q;
});
type P = AnatomyPlan['root'];
/** The same, without the content row's last layer, which today's plan therefore adds. */
const GAINED = plans[0].root.children!.find((c) => c.name === 'content')!.children!.at(-1)!.name;
const plansLess = plansWas.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  const row = q.root.children!.find((c) => c.name === 'content') as unknown as { children: P[] };
  row.children = row.children.filter((c) => c.name !== GAINED);
  return q;
});
const planComps = (n: P): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...((n.children ?? []) as P[]).flatMap(planComps)];
type Member = Node & { name: string; strokes: unknown; children: Node[]; getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void; appendChild(n: Node): void };
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
const world = async (gains = false) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(gains ? plansLess : plansWas, api);
  if (built.misses.length) throw new Error(`premise: tag built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Node;
  const members = set.children as Member[];
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { api, host, members };
};
type World = Awaited<ReturnType<typeof world>>;
/** An update that closes, or stops, once the build's pass has written `after` members. */
const cut = async (w: World, how: 'close' | 'stop', after = 3, during?: () => void): Promise<void> => {
  const pre = await previewUpdate(w.host, [target]);
  let yields = 0;
  const yieldTo = async (): Promise<void> => { if (++yields >= after) { if (yields === after) during?.(); if (how === 'stop') throw new Error('the host stopped'); await new Promise<void>(() => {}); } };
  const run = applyUpdate(w.host, w.api, [target], previewHashOf(pre), { chunk: 1, yieldTo });
  if (how === 'stop') await run;
  else for (let i = 0; i < 2000 && yields < after; i++) await new Promise((r) => setTimeout(r, 0));
  if (yields < after) throw new Error(`premise: the run ended after ${yields} yields`);
};
const marked = (m: Member): string => m.getSharedPluginData('prism3', UPDATING_KEY);
/** The members the build's pass reached and left unfinished, and the ones it never reached, by the mark on each. */
const halves = (w: World) => ({ reached: w.members.filter((m) => marked(m) && !marked(m).startsWith(' ')), rest: w.members.filter((m) => marked(m).startsWith(' ')) });
const addLayer = (w: World, m: Member, name: string): void => { const f = w.api.createFrame(); f.name = name; m.appendChild(f); };
const has = (m: Member, name: string): boolean => m.children.some((c) => c.name === name);
const red = (m: Member): boolean => JSON.stringify(m.strokes).includes('"r":0.8');
/** The variants the check reads as edited by hand, and how many the status read does. The two must agree. */
const edited = async (w: World) => {
  const p = (await previewUpdate(w.host, [target])).sets[0];
  return { names: p.states.filter((s) => s.state === 'handEdited').map((s) => s.member).sort(), status: (await handEditsOf(w.host, target))?.edited, p };
};
const same = (e: Awaited<ReturnType<typeof edited>>, want: Member[]): boolean => JSON.stringify(e.names) === JSON.stringify(want.map((m) => m.name).sort()) && e.status === want.length;
const say = (e: Awaited<ReturnType<typeof edited>>): string => `${e.names.length} in the check, ${e.status} in the status read`;
const finish = async (w: World, handEdits: 'keep' | 'overwrite' = 'keep') => applyUpdate(w.host, w.api, [target], previewHashOf(await previewUpdate(w.host, [target])), { choices: { handEdits } });

console.log('Edits made after an update that did not finish (#5891)');
{
  const w = await world();
  await cut(w, 'close');
  const { reached, rest } = halves(w);
  ok(reached.length > 0 && rest.length > 3, `premise: Figma closed with ${reached.length} members part-way and ${rest.length} not reached`);
  const clean = await edited(w);
  ok(same(clean, []), `close/no edits: with nobody's edits, none of the update's own writes reads as one (${say(clean)})`);
  const line = previewVerdict(await previewUpdate(w.host, [target])).lines.find((l) => l.includes('part-way through')) ?? '';
  ok(line.includes(`${reached.length} variant`) && reached.every((m) => line.includes(m.name)) && !rest.some((m) => line.includes(m.name)) && checkedSetOf(clean.p, 'tag').rebuilds?.includes('part-way through') === true,
    `close/named: the check and the set's row name the members it was part-way through, and only those (${line})`);
  rest[0].strokes = RED; addLayer(w, rest[1], 'my badge'); addLayer(w, reached[0], 'my badge');
  const after = await edited(w);
  ok(same(after, [rest[0], rest[1], reached[0]]), `close/counted: an edit on two members it hadn't reached, and a layer added to one it had, are counted (${say(after)})`);
  await finish(w);
  ok(red(rest[0]), 'close/unreached value: Keep leaves a stroke changed on a member it had not reached');
  ok(has(rest[1], 'my badge'), 'close/unreached layer: Keep leaves a layer added to a member it had not reached');
  ok(has(reached[0], 'my badge'), 'close/reached layer: Keep leaves a layer added to a member it was part-way through');
  ok(w.members.filter((m) => m !== rest[1] && m !== reached[0]).every((m) => !marked(m) && !m.getSharedPluginData('prism3', LEFT_KEY)), 'close/finished: every other member is finished, with no mark and no record left');
}
{
  const w = await world();
  await cut(w, 'close');
  await finish(w);
  const p = (await previewUpdate(w.host, [target])).sets[0];
  ok(p.counts.current === w.members.length && !p.partWay, `close/settled: with no edits, the next run finishes every member and names none (${JSON.stringify(p.counts)})`);
}
{
  // #6921: "Strokes included in layout" turned over on every member before the run, which Keep had taken on when Figma closed.
  const w = await world(), was = w.members.map((m) => (m as unknown as { strokesIncludedInLayout: boolean }).strokesIncludedInLayout), now = (): boolean[] => w.members.map((m) => (m as unknown as { strokesIncludedInLayout: boolean }).strokesIncludedInLayout);
  w.members.forEach((m, i) => { (m as unknown as { strokesIncludedInLayout: boolean }).strokesIncludedInLayout = !was[i]; });
  await cut(w, 'close');
  const { reached } = halves(w), mid = await edited(w);
  await finish(w);
  ok(reached.length > 0 && same(mid, w.members) && now().every((v, i) => v === !was[i]), `close/strokes in layout: an edit Keep had taken on is still listed on the ${reached.length} members it was part-way through, and kept (${say(mid)}; ${now().filter((v, i) => v !== was[i]).length} of ${was.length})`);
}
{
  // A stop leaves Prism3 running, so every member is recorded as it stands, one the build was part-way through included.
  const w = await world();
  const early = w.members[w.members.length - 1];
  early.strokes = RED;
  await cut(w, 'stop');
  const clean = await edited(w);
  ok(same(clean, [early]) && !clean.p.partWay, `stop/earlier edit: the edit kept before the run is still the one hand edit after a stop, and no member is unsure (${say(clean)})`);
  const one = w.members[0], two = w.members[4];
  one.strokes = RED; addLayer(w, two, 'my badge');
  const after = await edited(w);
  ok(same(after, [early, one, two]), `stop/counted: edits made since are counted on a member the build had written and on one it had not (${say(after)})`);
  // A second stop records again. The first edits must still read as edits, not as how the update left the member.
  await cut(w, 'stop');
  const twice = await edited(w);
  ok(same(twice, [early, one, two]), `twice/counted: after a second stop the same three are counted (${say(twice)})`);
  await finish(w);
  ok(red(one) && red(early), 'stop/reached value: Keep leaves a stroke changed on a member the build had written');
  ok(has(two, 'my badge'), 'twice/first edit: a layer added after the first stop outlives the second');
}
{
  const w = await world();
  await cut(w, 'stop');
  w.members[0].strokes = RED;
  await finish(w, 'overwrite');
  ok(!red(w.members[0]) && (await previewUpdate(w.host, [target])).sets[0].counts.current === w.members.length, 'stop/overwrite: Overwrite still replaces the edit, and every member reads current');
}
{
  // A mark from before the record, or one the record can't be read for: what the build was writing can't be told from an edit.
  const w = await world();
  await cut(w, 'stop');
  for (const m of w.members) if (marked(m)) { m.setSharedPluginData('prism3', UPDATING_KEY, marked(m).trim()); m.setSharedPluginData('prism3', LEFT_KEY, ''); }
  addLayer(w, w.members[5], 'my badge');
  const e = await edited(w);
  ok(same(e, [w.members[5]]), `old mark/layer: a layer neither the record nor the plan has is the designer's, whatever the mark (${say(e)})`);
  ok(e.p.partWay?.length === w.members.length - 1 && !e.p.partWay.includes(w.members[5].name), `old mark/named: every marked member the next run would redraw is named as one whose edits can't be told (${e.p.partWay?.length} of ${w.members.length})`);
  for (const bad of ['{', '{"v":3}', '{"v":2,"nodes":{}}']) {
    w.members[6].setSharedPluginData('prism3', UPDATING_KEY, ' []'); w.members[6].setSharedPluginData('prism3', LEFT_KEY, bad);
    ok((await edited(w)).p.partWay?.includes(w.members[6].name) === true, `old mark/unreadable: a record reading ${bad} is not trusted`);
  }
}
{
  // An edit made while the run goes on, to a member the build hasn't reached, and then a stop.
  const w = await world();
  const far = w.members[8];
  await cut(w, 'stop', 3, () => { far.strokes = RED; });
  const e = await edited(w);
  ok(same(e, [far]), `during/counted: an edit made during the run, to a member it hadn't reached, is counted after a stop (${say(e)})`);
  await finish(w);
  ok(red(far), 'during/kept: and Keep leaves it');
}
{
  // An edit on a layer the update itself added: no record from before the update holds it.
  const w = await world(true);
  await cut(w, 'stop');
  const m = w.members[0], added = (m.children.find((c) => c.name === 'content')!.children as Node[]).find((c) => c.name === GAINED) as unknown as { opacity: number };
  if (!added) throw new Error(`premise: the update did not add ${GAINED}`);
  added.opacity = 0.4;
  const e = await edited(w);
  ok(same(e, [m]), `added layer/counted: an edit on a layer the update added is counted (${say(e)})`);
  await cut(w, 'stop');
  const twice = await edited(w);
  ok(same(twice, [m]), `added layer/second stop: and still is after a second stop (${say(twice)})`);
  await finish(w);
  const after = await edited(w);
  ok(added.opacity === 0.4 && same(after, [m]), `added layer/still counted: Keep leaves it, and the next check still counts it (${added.opacity}; ${say(after)})`);
}
{
  // A kept edit, then undone: the layer is as the update left it, so nobody's edit is on it.
  const w = await world();
  await cut(w, 'stop');
  const m = w.members[0], row = m.children.find((c) => c.name === 'content') as unknown as Member;
  const was = row.strokes;
  row.strokes = RED;
  await finish(w);
  const kept = await edited(w);
  row.strokes = was;
  const undone = await edited(w);
  ok(same(kept, [m]) && same(undone, []), `undone/unedited: a kept edit that is undone no longer reads as one (${say(kept)}; then ${say(undone)})`);
}
{
  const w = await world();
  await cut(w, 'stop');
  const m = w.members[5];
  (m.children.find((c) => c.name === 'content') as unknown as { remove(): void }).remove();
  const e = await edited(w);
  ok(same(e, [m]), `deleted/counted: a layer deleted from an unfinished member is counted (${say(e)})`);
  await finish(w);
  ok(!has(m, 'content'), `deleted/kept: and Keep doesn't put it back (${m.children.map((c) => c.name).join(', ') || 'no layers'})`);
}
{
  // The set's own writes come before the build's pass, and change members it hasn't reached: here a property goes, and the
  // reference each member held to it with it.
  const w = await world();
  const set = (w.members[0] as unknown as { parent: { addComponentProperty(n: string, t: string, d: unknown): string } }).parent;
  const key = set.addComponentProperty('Old switch', 'BOOLEAN', true);
  (set as unknown as { setSharedPluginData(ns: string, k: string, v: string): void }).setSharedPluginData('prism3', MADE_KEY, JSON.stringify(propertyKeys(set))); // the set's record names it (#5895), or the update would keep it as a designer's
  for (const m of w.members) { const c = m.children.find((x) => x.name === 'content') as any; c.componentPropertyReferences = { ...(c.componentPropertyReferences ?? {}), visible: key }; await writeBaseline(m); }
  await cut(w, 'close');
  const e = await edited(w);
  ok(same(e, []) && !w.members.some((m) => JSON.stringify((m.children.find((x) => x.name === 'content') as any).componentPropertyReferences ?? {}).includes('Old switch')),
    `set writes/no edits: members the set's own writes changed, and the build hadn't reached, don't read as edited (${say(e)})`);
}
log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
