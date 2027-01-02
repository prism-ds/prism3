/**
 * A TEXT PROPERTY THE UPDATE REMOVES (#6660), against the shim.
 *
 *   npx tsx apps/plugin/test-removed-text-property.ts
 *
 * While a property drives a text, its words are the property's and no record of the layer holds them. Update deletes the property,
 * the words are the layer's own again, and Update read that as somebody's edit: it wrote none of the variants, and said each
 * "changed while the update was running". The next run listed the text as edited by hand, and where the plan replaced that layer,
 * turned the set's updates off.
 *
 * Toast is built by the real executor from the plans it had before #2456 (`toast-own-text.ts`), then updated through `previewUpdate` and `applyUpdate` to the same
 * plans with nothing driving its message. EXPECTED is typed: which variants are written, what the next check lists, and each
 * edit, still on its node. ACTUAL is the nodes, the result and the check.
 *
 * THE PLACED COPIES are a model of Figma's, as in `test-slot-migration.ts`: a live view of the variant, with what a person set
 * on them over it. What Figma does with words typed through a property it then deletes isn't measured, so both answers run.
 *
 * Mutations, each failing by name:
 *   · #6417: a changed default not asked about before its property goes (`goes`) → `typed/waits`, `typed/said`; Prism3's former words not known
 *     (`FORMER_WORDS`) → `typed/set back (no record …)`;
 *   · `freedIn` returning `was` → `removed/one run`, `replaced/…`, `stopped/…`, `every set/…`;
 *   · the words left out rather than compared (`own` as it reads now for a freed text) → `typed meanwhile/…`;
 *   · any link gone taken for Prism3's (`removed.has` dropped from `freedIn`) → `unlinked by hand/…`;
 *   · `recordLinks` not called → `left out/next check`, `left out/stopped`;
 *   · `recordLinks` not asking whether the record agreed before → `left out/recolored before`;
 *   · `stillSays` not reading a freed text as driven → `placed/nobody …`;
 *   · `stillSays` taking any words on a freed text as Prism3's → `placed/typed …`.
 */
import { figmaAnatomySet, componentDefs, rtlSets, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { COMPONENT_RENAMES, type ComponentRename } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { causeSink, previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';
import { recordMade } from './src/made-properties';
import { UPDATING_KEY } from './src/member-baseline';
import { toastOwnText } from './toast-own-text';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
causeSink.log = () => {};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

/* eslint-disable @typescript-eslint/no-explicit-any -- the shim stands for `figma`, as in the suites beside this one */
type Layer = Node & { name: string; type: string; id: string; children: Layer[]; characters: string; fills: unknown; strokes: unknown; visible: boolean; componentPropertyReferences?: Record<string, string> | null;
  getSharedPluginData(ns: string, k: string): string };
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
/** The plans with `change` made to every text a property drives. */
const withTexts = (l: readonly AnatomyPlan[], change: (n: any) => void): AnatomyPlan[] => l.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  const walk = (n: any): void => { if (n.propertyRef?.field === 'characters') change(n); n.children.forEach(walk); };
  walk(q.root);
  return q;
});
const freed = (l: readonly AnatomyPlan[], prop?: string): AnatomyPlan[] => withTexts(l, (n) => { if (!prop || n.propertyRef.prop === prop) delete n.propertyRef; });
const planComps = (n: any): string[] => [...(n.nestOverrides ?? []).filter((o: any) => o.type === 'INSTANCE_SWAP').map((o: any) => o.value), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.children ?? []).flatMap(planComps)];
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
const red = (v: unknown): boolean => JSON.stringify(v).includes('"r":0.8,');
const named = (n: Layer, name: string): Layer => { for (const c of n.children ?? []) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : named(c, name); if (d) return d; } return undefined as unknown as Layer; };
const texts = (n: Layer): Layer[] => (n.children ?? []).flatMap((c) => (c.type === 'TEXT' ? [c] : c.type === 'INSTANCE' ? [] : texts(c)));

/** Toast while its message was its own text behind a property, and as it ships, with a nested Title there (#2456). */
const TOAST = figmaAnatomySet(toastOwnText, { swapTarget: SWAP_TARGET }), SHIPPED = plansOf('toast'), TITLE = 'ramp=body, size=small, weight=regular, surface=inverse', BARE = freed(TOAST), SAYS = 'Status message';
/** The ledger names what Prism3 removed, as a real change of the plans must. */
const ledgerOf = (def: string, props: readonly string[], more: readonly ComponentRename[] = []): ComponentRename[] => [...COMPONENT_RENAMES, ...props.map((property) => ({ def, kind: 'property' as const, property, issue: 6660 })), ...more];

const world = async (built: AnatomyPlan[], later: readonly AnatomyPlan[] = []) => {
  const all = [...built, ...later], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])].filter((c) => c !== 'title'), fileNodes: [{ name: 'title', type: 'COMPONENT_SET', variants: [TITLE] }], page, liveRoot: true, identities: true, scaleConstrained: true,
    // What Toast's two nested buttons let it set.
    compTexts: { button: { label: 'Button' }, title: { 'title text': 'Title' } }, componentProps: { 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: '73:1' } } },
  }) as any;
  const r = await applyComponentPlan(built, api);
  if (!r.set) throw new Error('premise: the set was not built');
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as Layer;
  recordMade(set as never, built, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { api, host, set, page, members: [...set.children] };
};
type World = Awaited<ReturnType<typeof world>>;
const propsOf = (w: World): Record<string, { type: string; defaultValue?: unknown }> => (w.set as any).componentPropertyDefinitions;
const textProps = (w: World): string[] => Object.entries(propsOf(w)).filter(([, d]) => d.type === 'TEXT').map(([k]) => k.split('#')[0]);
const STOP = 'the host stopped';
/** One update. `at`: what happens at the k-th pause. `soon`: once, inside the first wait after the property has gone. */
const run = async (w: World, t: UpdateTarget, ledger: ComponentRename[], o: { at?: (k: number) => void | Promise<void>; soon?: () => void; since?: () => void; choices?: UpdateChoices } = {}) => {
  const pre = await previewUpdate(w.host, [t], undefined, ledger);
  let k = 0, fired = false;
  const had = textProps(w).length;
  if (o.soon) for (const m of w.members) for (const n of (m as any).findAll((x: Layer) => x.type === 'INSTANCE')) {
    const ask = n.getMainComponentAsync;
    Object.defineProperty(n, 'getMainComponentAsync', { configurable: true, writable: true, enumerable: false, value: async () => { const out = await ask.call(n); if (!fired && textProps(w).length < had) { fired = true; o.soon!(); } return out; } });
  }
  const pause = async (): Promise<void> => { k++; await o.at?.(k); };
  // `since`: after the run's own check, while it saves a version.
  const host = !o.since ? w.host : { ...w.host, saveVersionHistoryAsync: async () => { o.since!(); } } as unknown as ApplyHost;
  const r = await applyUpdate(host, w.api, [t], previewHashOf(pre), { chunk: 1, yieldTo: pause, breathe: pause, ledger, ...(o.choices ? { choices: o.choices } : {}) });
  if (o.soon && !fired) throw new Error('premise: nothing waited after the property went');
  return { r, o: r.outcomes[0], v: applyVerdict(r), pauses: k, pre: pre.sets[0] };
};
const check = async (w: World, t: UpdateTarget, ledger: ComponentRename[]) => {
  const p = (await previewUpdate(w.host, [t], undefined, ledger)).sets[0];
  return { edits: p.handEdits.map((h) => `${h.member} › ${h.path}`), current: p.counts.current, p };
};
const LEFT = 'changed while Update file was running';
const T: UpdateTarget = { def: 'toast', plans: BARE }, L = ledgerOf('toast', ['message']);
const MSG = 'content/message';

console.log('A text property removed (#6660)');
{
  const w = await world(TOAST, BARE);
  ok(textProps(w).join() === 'message' && w.members.length === 2 && w.members.every((m) => !!named(m, 'message').componentPropertyReferences?.characters), `premise: Toast’s message is driven by a text property on both variants (${textProps(w).join()})`);
  const { o, v } = await run(w, T, L);
  ok(!textProps(w).length && w.members.every((m) => !named(m, 'message').componentPropertyReferences?.characters && named(m, 'message').characters === SAYS), 'removed/gone: the property goes, and each message keeps its words');
  ok(o.updated.length === 2 && !o.skipped.length && !o.meanwhile && !o.kept.length && v.ok, `removed/one run: one run updates both variants, and names no edit (${v.headline}; ${JSON.stringify([o.skipped, o.misses, o.content])})`);
  const c = await check(w, T, L);
  ok(!c.edits.length && c.current === 2, `removed/next check: the next check finds no edit and nothing to do (${c.edits.join('; ')}; ${c.current} current)`);
}
{
  // The plan replaces the layer too. The second run turned the set's updates off.
  const now = withTexts(TOAST, (n) => { n.type = 'FRAME'; for (const k of ['propertyRef', 'characters', 'textStyle', 'textAutoResize', 'textAlignVertical', 'paints']) delete n[k]; });
  const w = await world(TOAST, now), t = { def: 'toast', plans: now };
  const a = await run(w, t, L);
  const b = await run(w, t, L);
  ok(a.o.updated.length === 2 && w.members.every((m) => named(m, 'message').type === 'FRAME') && !a.o.turnedOff && !b.o?.turnedOff && (await check(w, t, L)).current === 2, `replaced/one run: where the plan replaces that layer as well, one run does it on both, and the set's updates stay on (${a.v.headline}; ${b.v.headline})`);
}

console.log('Words typed on the set, where the property goes (#6417)');
{
  const t = { def: 'toast', plans: SHIPPED }, real = COMPONENT_RENAMES as ComponentRename[];
  for (const record of [true, false]) for (const handEdits of ['keep', 'overwrite'] as const) {
    const w = await world(TOAST, SHIPPED), set = w.set as any, what = `${record ? 'recorded' : 'no record'}, ${handEdits}`;
    if (!record) for (const k of ['madeProperties', 'madeDefaults']) set.setSharedPluginData('prism3', k, '');
    named(w.members[0], 'message').characters = 'Saved to your bag';
    const says = (): string => w.members.map((m) => named(m, 'message')?.characters).join(' | ');
    const { pre, v } = await run(w, t, real, { choices: { handEdits } });
    ok(says() === 'Saved to your bag | Saved to your bag' && textProps(w).join() === 'message', `typed/waits (${what}): Toast’s update leaves the words typed over its message, on both variants (${says()})`);
    ok(pre.blockers.some((b) => b.includes('"message"') && b.includes('"Status message"')) && v.lines.some((l) => l.includes('It waits') && l.includes('"message"')) && !v.ok, `typed/said (${what}): the check and the result name the property and what clears it (${v.lines[0]})`);
    named(w.members[0], 'message').characters = SAYS;
    const again = await run(w, t, real, { choices: { handEdits } });
    ok(again.o.updated.length === 2 && !textProps(w).length && again.v.ok, `typed/set back (${what}): with Prism3's words back, it updates (${again.v.headline})`);
  }
}

console.log("Toast's own change (#2456): the property goes, and a nested Title takes the text’s place");
{
  const t = { def: 'toast', plans: SHIPPED }, real = COMPONENT_RENAMES as ComponentRename[];
  const titled = (w: World): boolean => w.members.every((m) => { const n = named(m, 'title') as any; return n?.type === 'INSTANCE' && !named(m, 'message') && Object.values(n.componentProperties).some((p: any) => p.value === SAYS); });
  const w = await world(TOAST, SHIPPED), a = await run(w, t, real), c = await check(w, t, real);
  ok(!textProps(w).length && titled(w) && a.o.updated.length === 2 && !a.o.skipped.length && !a.o.meanwhile && !a.o.kept.length && !a.o.turnedOff && a.v.ok, `toast/one run: with the shipped ledger, one run gives both variants the Title and names no edit (${a.v.headline}; ${JSON.stringify([a.o.skipped, a.o.misses])})`);
  ok(c.current === 2 && !c.edits.length && !c.p.updatesOff, `toast/next check: both are current, no edit is listed and updates stay on (${c.current} current; ${c.edits.join('; ')})`);
  const wrong: string[] = [];
  for (let at = 1; at <= a.pauses; at++) {
    const x = await world(TOAST, SHIPPED);
    await run(x, t, real, { at: (k) => { if (k === at) throw new Error(STOP); } }).catch(() => undefined);
    const half = await check(x, t, real);
    await run(x, t, real);
    const end = await check(x, t, real);
    if (half.edits.length || !titled(x) || end.current !== 2 || end.edits.length || end.p.updatesOff) wrong.push(`pause ${at}: ${half.edits.join('; ')} | ${end.current} | ${end.edits.join('; ')}`);
  }
  ok(a.pauses >= 4 && !wrong.length, `toast/stopped: stopped at any of its ${a.pauses} pauses, the next run finishes both (${wrong.join(' / ')})`);
}

console.log('Stopped, or closed, at each pause, and run again');
for (const how of ['stopped', 'closed'] as const) {
  const n = (await run(await world(TOAST, BARE), T, L)).pauses, wrong: string[] = [];
  for (let at = 1; at <= n; at++) {
    const w = await world(TOAST, BARE);
    let closed!: () => void;
    const shut = new Promise<void>((r) => { closed = r; });
    const going = run(w, T, L, { at: (k) => { if (k !== at) return; if (how === 'stopped') throw new Error(STOP); closed(); return new Promise<void>(() => {}); } });
    await Promise.race([going.catch(() => undefined), shut]);
    const c = await check(w, T, L);
    const { o } = await run(w, T, L);
    const end = await check(w, T, L);
    if (c.edits.length || o?.kept.length || o?.skipped.length || o?.turnedOff || end.current !== 2 || end.edits.length || w.members.some((m) => m.getSharedPluginData('prism3', UPDATING_KEY) || named(m, 'message').characters !== SAYS)) wrong.push(`pause ${at}: ${c.edits.join('; ')} | ${JSON.stringify(o?.skipped)} | ${end.current} current`);
  }
  ok(n >= 4 && !wrong.length, `${how}/each pause: at each of its ${n} pauses, the next check lists no edit, and the next run finishes both (${wrong.join(' / ')})`);
}
{
  // An edit made on what a stopped run left, on a text the property no longer drives.
  const w = await world(TOAST, BARE);
  await run(w, T, L, { at: (k) => { if (k === 2) throw new Error(STOP); } });
  const a = w.members[1];
  if (textProps(w).length) throw new Error('premise: the stop came before the property went');
  named(a, 'message').characters = 'Typed after the stop';
  const c = await check(w, T, L);
  await run(w, T, L);
  ok(c.edits.join() === `${a.name} › ${MSG}` && named(a, 'message').characters === 'Typed after the stop', `stopped/typed after: words typed after a stop are the one edit the next check lists, and the next run keeps them (${c.edits.join('; ')})`);
}

console.log("A person’s edit beside it");
for (const [what, edit, stays] of [
  ['recolored', (m: Layer) => { named(m, 'message').fills = RED; }, (m: Layer) => red(named(m, 'message').fills)],
  ['hidden', (m: Layer) => { named(m, 'message').visible = false; }, (m: Layer) => named(m, 'message').visible === false],
  ['given a stroke', (m: Layer) => { m.strokes = RED; }, (m: Layer) => red(m.strokes)],
] as [string, (m: Layer) => void, (m: Layer) => boolean][]) {
  const w = await world(TOAST, BARE), [a, b] = w.members, path = what === 'given a stroke' ? '.' : MSG;
  edit(a);
  const { o, pre } = await run(w, T, L), c = await check(w, T, L);
  ok(pre.handEdits.length === 1 && stays(a) && !stays(b) && o.updated.length === 2 && !o.meanwhile && !o.turnedOff, `before/${what}: a variant ${what} by hand keeps it, and both are updated around it (${o.updated.length} updated; ${JSON.stringify(o.skipped)})`);
  ok(c.edits.join() === `${a.name} › ${path}`, `before/${what}, next check: that edit is the only one listed, and the freed words aren’t (${c.edits.join('; ')})`);
}
{
  // The edit is in a layer the update rebuilds, so its whole variant is left. The property goes from it all the same.
  const now = BARE.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan, walk = (n: any): void => { if (n.name === 'close') { n.type = 'FRAME'; for (const k of Object.keys(n)) if (!['name', 'type', 'bound', 'children'].includes(k)) delete n[k]; } n.children.forEach(walk); }; walk(q.root); return q; });
  const t = { def: 'toast', plans: now }, start = async () => { const w = await world(TOAST, now); named(w.members[0], 'close').fills = RED; return w; };
  const w = await start(), [a, b] = w.members;
  const { o } = await run(w, t, L), c = await check(w, t, L);
  ok(o.updated.join() === b.name && red(named(a, 'close').fills) && !textProps(w).length, `left out/kept: a variant left for its own edit keeps it, and the other is updated (${o.updated.join()})`);
  ok(c.edits.join() === `${a.name} › controls/close`, `left out/next check: its message isn’t listed as edited too (${c.edits.join('; ')})`);
  named(a, 'message').characters = 'Mine';
  ok((await check(w, t, L)).edits.join() === `${a.name} › ${MSG},${a.name} › controls/close`, 'left out/typed later: words typed there afterward are');
  for (const [what, edit] of [['recolored before', (x: World) => { named(x.members[0], 'message').fills = RED; }], ['typed meanwhile', undefined]] as const) {
    const x = await start(), m = x.members[0];
    edit?.(x);
    await run(x, t, L, edit ? {} : { soon: () => { named(m, 'message').characters = 'Mine'; } });
    const l = (await check(x, t, L)).edits;
    ok(l.includes(`${m.name} › ${MSG}`) && l.length === 2, `left out/${what}: a person's own change to its message is still listed (${l.join('; ')})`);
  }
  const wrong: string[] = [], n = (await run(await start(), t, L)).pauses;
  for (let at = 1; at <= n; at++) {
    const x = await start();
    await run(x, t, L, { at: (k) => { if (k === at) throw new Error(STOP); } }).catch(() => undefined);
    const l = (await check(x, t, L)).edits;
    if (l.join() !== `${x.members[0].name} › controls/close`) wrong.push(`pause ${at}: ${l.join('; ')}`);
  }
  ok(n >= 4 && !wrong.length, `left out/stopped: nor is it after a stop at any of the ${n} pauses (${wrong.join(' / ')})`);
}
for (const choice of ['keep', 'overwrite', 'accept'] as const) {
  // After the property has gone, before the build reads the variant: the words are the layer's own, and a person types there.
  const w = await world(TOAST, BARE), [a, b] = w.members;
  const { o, v } = await run(w, T, L, { choices: { handEdits: choice }, soon: () => { named(b, 'message').characters = 'Mine'; } });
  ok(named(b, 'message').characters === 'Mine' && o.updated.join() === a.name && v.lines.some((l) => l.includes(LEFT) && l.includes(b.name)), `typed meanwhile/kept (${choice}): words typed once the property has gone stay, that variant is named, and the other is updated (${named(b, 'message').characters}; ${o.updated.join()})`);
  const c = await check(w, T, L);
  ok(c.edits.join() === `${b.name} › ${MSG}`, `typed meanwhile/next check (${choice}): and the next check lists that edit alone (${c.edits.join('; ')})`);
}
{
  const w = await world(TOAST, BARE), [a, b] = w.members;
  const { o } = await run(w, T, L, { soon: () => { b.strokes = RED; } });
  const c = await check(w, T, L);
  ok(red(b.strokes) && o.updated.join() === a.name && c.edits.join() === `${b.name} › .`, `stroke meanwhile/only it: another edit in that wait is found by itself, without the freed words (${c.edits.join('; ')})`);
}
{
  const w = await world(TOAST, BARE);
  const { o } = await run(w, T, L, { since: () => { const k = Object.keys(propsOf(w)).find((x) => x.startsWith('message#'))!; (w.set as any).editComponentProperty(k, { defaultValue: 'Ours' }); } });
  ok(textProps(w).join() === 'message' && w.members.every((m) => named(m, 'message').characters === 'Ours') && !!o.meanwhile?.properties.includes('message'), `default typed since the check: the property stays with those words, and is named (${textProps(w).join()}; ${JSON.stringify(o.meanwhile)})`);
}
{
  // Two properties, one removed. A person takes the other off its text meanwhile, which Prism3 didn't do.
  const driving = (p: AnatomyPlan): string[] => { const out = new Set<string>(); withTexts([p], (n) => { out.add(n.propertyRef.prop); }); return [...out]; };
  const two = componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents).map((d) => ({ id: d.id, plans: plansOf(d.id).slice(0, 3) }))
    .find(({ plans }) => plans.length === 3 && plans.every((p) => driving(p).length >= 2 && planComps(p.root).length > 0))!;
  const [gone, stays] = driving(two.plans[2]), bare = freed(two.plans, gone), w = await world(two.plans, bare);
  const linkedTo = (m: Layer, p: string): Layer => texts(m).find((x) => x.componentPropertyReferences?.characters?.startsWith(`${p}#`))!;
  const last = w.members[w.members.length - 1], theirs = linkedTo(last, stays);
  const { o } = await run(w, { def: two.id, plans: bare }, ledgerOf(two.id, [gone]), { soon: () => { theirs.componentPropertyReferences = {}; } });
  ok(!textProps(w).includes(gone) && o.updated.length === w.members.length - 1 && !!o.meanwhile?.left.includes(last.name), `unlinked by hand/named (${two.id}): a text a person takes off another property while the update removes one is still their edit (${o.updated.length} updated; ${JSON.stringify(o.meanwhile?.left)})`);
}

console.log('Renamed, removed, and added again, on one file');
{
  const NEW = 'words', renamed = withTexts(TOAST, (n) => { n.propertyRef.prop = NEW; });
  const w = await world(TOAST, [...renamed, ...BARE]), [a, b] = w.members;
  const id = (): string | undefined => Object.keys(propsOf(w)).find((k) => propsOf(w)[k].type === 'TEXT')?.replace(/^.*#/, '');
  const was = id(), ln = ledgerOf('toast', [], [{ def: 'toast', kind: 'property-rename', from: 'message', to: NEW, issue: 6660 }]);
  const r1 = await run(w, { def: 'toast', plans: renamed }, ln);
  ok(textProps(w).join() === NEW && id() === was && r1.o.updated.length === 2 && !r1.o.meanwhile, `again/renamed: a rename keeps the property and its id, and both variants are updated (${textProps(w).join()}; ${JSON.stringify(r1.o.skipped)})`);
  const lr = ledgerOf('toast', [NEW, 'message']);
  const r2 = await run(w, T, lr);
  ok(!textProps(w).length && r2.o.updated.length === 2 && !r2.o.meanwhile && !(await check(w, T, lr)).edits.length, `again/removed: then it is removed, with no edit named (${JSON.stringify(r2.o.skipped)})`);
  named(a, 'message').characters = 'Mine';
  const r3 = await run(w, { def: 'toast', plans: TOAST }, COMPONENT_RENAMES as ComponentRename[]);
  ok(textProps(w).join() === 'message' && !!named(b, 'message').componentPropertyReferences?.characters && r3.o.updated.length === 2 && !r3.o.meanwhile, `again/added: then it is added again, and drives the text nobody touched (${textProps(w).join()}; ${JSON.stringify(r3.o.skipped)})`);
  ok(r3.pre.handEdits.map((h) => `${h.member} › ${h.path}`).join() === `${a.name} › ${MSG}`, `again/typed between: words typed while no property drove them are the one edit listed (${JSON.stringify(r3.pre.handEdits)})`);
}

console.log('Placed copies');
/** A copy of `main`, placed on the page: a live view of it, with its own words. `typed`: through the property. `resets`: what
 *  Figma does with those once the property goes. The action button's label is changed, so its set carries it over. */
let copies = 0;
const place = (w: World, main: Layer, typed: string | undefined, resets: boolean) => {
  const own = new Map<string, string>(), acts = { 'label#9:1': { type: 'TEXT', value: 'Undo' } }, iid = `I${++copies}`, key = Object.keys(propsOf(w)).find((k) => k.startsWith('message#'))!;
  const view = (n: Layer): any => {
    const linked = (): boolean => n.componentPropertyReferences?.characters === key;
    const v: any = { id: `${iid};${n.id}`, name: n.name, type: n.type };
    // Read each time, as a placed copy is on the host.
    const live = (k: string, get: () => unknown, set?: (x: any) => void): void => { Object.defineProperty(v, k, { configurable: true, enumerable: true, get, ...(set ? { set } : {}) }); };
    live('componentPropertyReferences', () => n.componentPropertyReferences);
    live('children', () => (n.type === 'INSTANCE' ? [] : (n.children ?? []).map(view)));
    if (n.type === 'TEXT') live('characters', () => own.get(n.id) ?? (typed !== undefined && (linked() || !resets) ? typed : n.characters), (x) => { own.set(n.id, x); });
    if (n.type === 'INSTANCE') { v.componentProperties = n.name === 'action' ? acts : {}; v.getMainComponentAsync = async () => null; }
    return v;
  };
  const inst: any = { ...{ id: iid, type: 'INSTANCE', name: 'toast', parent: w.page, componentProperties: {}, getMainComponentAsync: async () => main, setProperties: () => {} } };
  Object.defineProperty(inst, 'children', { configurable: true, enumerable: true, get: () => (main.children ?? []).map(view) });
  const m = main as any, before = m._placed ?? [];
  Object.defineProperty(m, '_placed', { configurable: true, writable: true, enumerable: false, value: [...before, inst] });
  Object.defineProperty(m, 'getInstancesAsync', { configurable: true, writable: true, enumerable: false, value: async () => m._placed });
  return { inst, text: () => { const f = (n: any): any => (n.name === 'message' ? n : (n.children ?? []).map(f).find(Boolean)); return f(inst); } };
};
{
  // #6701, with the shipped plans: the layer itself goes, and what was typed on a placed copy would go with it.
  const t = { def: 'toast', plans: SHIPPED }, real = COMPONENT_RENAMES as ComponentRename[], WHY6701 = 'It waits, because it would lose text edited by hand on the toasts in the page Samples. Reset that text, then run Update file again';
  const samples = (w: World): void => { Object.assign(w.page, { type: 'PAGE', name: 'Samples' }); };
  for (const handEdits of ['keep', 'overwrite'] as const) {
    const w = await world(TOAST, SHIPPED), [a, b] = w.members, one = place(w, a, 'Added to bag', true), was = JSON.stringify(w.members.map((m) => texts(m).map((x) => [x.name, x.characters])));
    place(w, b, undefined, true); samples(w);
    const { o, pre } = await run(w, t, real, { choices: { handEdits } });
    ok(pre.blockers.join() === WHY6701 && o.refused === WHY6701 && !!o.waits && one.text().characters === 'Added to bag' && textProps(w).join() === 'message' && JSON.stringify(w.members.map((m) => texts(m).map((x) => [x.name, x.characters]))) === was,
      `#6701 placed/typed (${handEdits}): Toast waits as it is, the words stay, and the check and the result name the page (${pre.blockers.join()} | ${o.refused})`);
    (a as any)._placed.splice(0);
    const next = await run(w, t, real, { choices: { handEdits } });
    ok(next.o.updated.length === 2 && !next.o.refused && w.members.every((m) => named(m, 'title')?.type === 'INSTANCE'), `#6701 placed/gone (${handEdits}): with that copy gone, both variants get the Title, and the copy nobody typed on holds nothing (${next.o.refused ?? next.v.headline})`);
  }
  // From the review of #7017: the layer renamed on the set. That variant is left alone, but the property goes from the whole set, and the words with it.
  for (const which of [[0], [0, 1]]) {
    const w = await world(TOAST, SHIPPED), one = place(w, w.members[0], 'Added to bag', true); samples(w);
    const text = one.text();
    for (const k of which) named(w.members[k], 'message').name = 'my words';
    const { o, pre } = await run(w, t, real);
    ok(pre.blockers.includes(WHY6701 as never) && o.refused?.includes(WHY6701) === true && text.characters === 'Added to bag' && textProps(w).join() === 'message', `#6701 placed/renamed on ${which.length === 1 ? 'its variant' : 'both variants'}: Toast waits, and the words stay (${o.refused ?? 'updated'}; ${text.characters})`);
  }
  {
    // From its delta review: a copy deleted since the check refuses every read. Toast waits, and the run goes on to its end.
    const w = await world(TOAST, SHIPPED), one = place(w, w.members[0], undefined, true); samples(w);
    const r = await run(w, t, real, { since: () => { for (const k of ['parent', 'type', 'name', 'children', 'overrides']) Object.defineProperty(one.inst, k, { configurable: true, get: () => { throw new Error('The node does not exist'); } }); } }).catch((e: Error) => e);
    ok(!(r instanceof Error) && !r.pre.blockers.length && r.o?.refused?.startsWith("It waits for a copy of toast on a page Prism3 couldn’t read, because") === true && textProps(w).join() === 'message', `#6701 placed/deleted since the check: Toast waits, naming why, and the run isn’t ended by it (${r instanceof Error ? r.message : r.o?.refused ?? r.r.refusedAll})`);
  }
  // Typed after the check, before the first write.
  const w = await world(TOAST, SHIPPED), one = place(w, w.members[0], undefined, true); samples(w);
  const { o, pre } = await run(w, t, real, { since: () => { one.text().characters = 'Added to bag'; } });
  ok(!pre.blockers.length && o.refused === WHY6701 && one.text().characters === 'Added to bag' && textProps(w).join() === 'message', `#6701 placed/typed since the check: Toast waits then too (${o.refused})`);
}
const CARRY = ledgerOf('toast', ['message'], [{ def: 'toast', kind: 'nest-text', nest: 'action', from: 'label', to: 'action label', issue: 6660 } as ComponentRename]);
for (const resets of [true, false]) {
  const how = resets ? 'typed words go back to the default' : 'typed words stay';
  {
    const w = await world(TOAST, BARE), [a, b] = w.members, one = place(w, a, 'Added to bag', resets);
    place(w, b, undefined, resets);
    if (one.text().characters !== 'Added to bag') throw new Error('premise: the placed copy shows its words');
    const before = one.text().characters;
    const { o } = await run(w, T, CARRY);
    ok(!!o.carriedNest && (one.text().characters === before) === !resets && o.updated.length === 2 && !o.meanwhile?.placed.length, `placed/nobody (${how}): with words typed on a placed copy before the update, both variants are updated and no copy reads as worked on (${JSON.stringify(o.meanwhile ?? null)})`);
  }
  {
    const w = await world(TOAST, BARE), [a, b] = w.members, one = place(w, b, 'Added to bag', resets);
    const { o } = await run(w, T, CARRY, { soon: () => { one.text().characters = 'Typed now'; } });
    ok(o.updated.join() === a.name && !!o.meanwhile?.placed.includes(b.name) && one.text().characters === 'Typed now', `placed/typed (${how}): words typed on one once the property has gone are a person’s, and its variant is left (${o.updated.join()}; ${JSON.stringify(o.meanwhile ?? null)})`);
  }
}

console.log('Right-to-left sets, and every other set');
const NINE = ['text-field', 'select', 'textarea', 'password-field', 'card-number-field', 'checkbox-row', 'radio-row', 'checkbox-group', 'radio-group'];
{
  const SETS = [
    ...(rtlSets(NINE, componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[]).map((x) => ({ id: x.name, plans: x.plans })),
    ...componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents).map((d) => ({ id: d.id, plans: plansOf(d.id) })),
  ];
  for (const rtl of [true, false]) {
    const wrong: string[] = [];
    let sets = 0;
    for (const { id, plans } of SETS.filter((s) => /^_?rtl\//.test(s.id) === rtl)) {
      const few = plans.filter((_, i) => i % Math.max(1, Math.floor(plans.length / 4)) === 0).slice(0, 4), props = new Set<string>();
      withTexts(few, (n) => { props.add(n.propertyRef.prop); });
      if (!props.size) continue;
      const bare = freed(few), w = await world(few, bare), t = { def: id, plans: bare }, l = ledgerOf(id, [...props]);
      const { o, r } = await run(w, t, l), c = await check(w, t, l);
      sets++;
      if (textProps(w).length || !o || o.skipped.length || o.meanwhile || o.kept.length || c.edits.length) wrong.push(`${id}: ${JSON.stringify(o ? [o.updated.length, o.skipped, o.meanwhile, textProps(w)] : r.refusedAll)} ${c.edits.slice(0, 2).join()}`);
    }
    ok(sets >= (rtl ? 5 : 20) && !wrong.length, `${rtl ? 'right to left' : 'every set'}/nobody’s edit: on ${sets} sets, removing every text property leaves no variant out and lists no edit (${wrong.slice(0, 4).join(' / ')})`);
  }
}
{
  const plans = (rtlSets(['checkbox-row'], componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[]).find((x) => x.name === 'rtl/checkbox-row')!.plans.slice(0, 4);
  const props = new Set<string>();
  withTexts(plans, (n) => { props.add(n.propertyRef.prop); });
  const bare = freed(plans), w = await world(plans, bare), t = { def: 'rtl/checkbox-row', plans: bare }, l = ledgerOf('checkbox-row', [...props]);
  const m = w.members[3];
  const { o } = await run(w, t, l, { soon: () => { texts(m)[0].characters = 'نص'; } });
  const c = await check(w, t, l);
  ok(texts(m)[0].characters === 'نص' && o.updated.length === 3 && c.edits.length === 1 && c.edits[0].startsWith(m.name), `right to left/typed meanwhile: words typed there meanwhile stay, and are the one edit listed (${o.updated.length} updated; ${c.edits.join('; ')})`);
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
