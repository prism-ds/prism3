/**
 * HELPER TEXT'S ONE NAME (#4204, owner decision 2026-12-27), in the files that already hold the choice rows, groups and tiles
 * under the old one. Against the shim.
 *
 *   npx tsx apps/plugin/test-help-text-name.ts
 *
 * THE FILE. Each set is built by the real executor from today's plans with the names its switch and text property had before
 * TYPED back in. It is then updated to today's plans through `previewUpdate` and `applyUpdate`, as
 * `main.ts` runs them, with the shipped ledger. EXPECTED is typed here, never read off `COMPONENT_RENAMES`: the ledger is the
 * subject, so an entry taken out fails by its component's name.
 *
 * WHAT A PERSON DID FIRST, on each: typed the helper text's own words on the set; turned it on and typed other words on a
 * placed copy; and recolored one variant's helper text.
 *
 * THE WORDS ON THE SET go back to Prism3's, by a rule older than this rename: an update puts back the default of every
 * property Prism3 made (#6417, open). `control` runs the same edit with no rename in it and gets the same answer, so the rename loses nothing.
 *
 * Mutations, each failing by name:
 *   · a component's `property-rename` entry out of the ledger → `in place`, `copy`;
 *   · a component's prop or property back to its old name → `premise`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, rtlSets, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { recordMade } from './src/made-properties';
import { causeSink, previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';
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
/** Old name → new, typed from the decision. */
const SWITCH = ['description', 'help'], TEXT = ['↳ description text', '↳ help text'];
const CHOICES = ['checkbox-row', 'radio-row', 'switch-row', 'checkbox-group', 'radio-group', 'choice-tile', 'choice-tile-group'];
const RTL = CHOICES.filter((id) => id !== 'switch-row');

type PN = AnatomyPlan['root'];
/** At most six variants of a set: a property is the set's, and a layer has one name in every variant. */
const few = (l: AnatomyPlan[]): AnatomyPlan[] => l.filter((_, i) => i % Math.max(1, Math.floor(l.length / 6)) === 0).slice(0, 6);
const today = (id: string): AnatomyPlan[] => few(figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }));
const before = (l: AnatomyPlan[]): AnatomyPlan[] => l.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  const walk = (n: any): void => {
    if (n.visibleProp === SWITCH[1]) n.visibleProp = SWITCH[0];
    if (n.propertyRef?.prop === TEXT[1]) n.propertyRef.prop = TEXT[0];
    n.children.forEach(walk);
  };
  walk(q.root);
  return q;
});
const nested = (n: PN): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...n.children.flatMap(nested)];
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
const isRed = (n: Node): boolean => JSON.stringify(n.fills).includes('"r":0.8,');
/** A variant's own layers, by path: what is inside a nested component is that component's. */
const layers = (n: Node, at = '', out = new Map<string, Node>()): Map<string, Node> => {
  if (n.type !== 'INSTANCE') for (const c of (n.children as Node[] | undefined) ?? []) { const path = at ? `${at}/${c.name}` : String(c.name); out.set(path, c); layers(c, path, out); }
  return out;
};
const named = (m: Node, name: string): Node | undefined => [...layers(m).values()].find((n) => n.name === name);
const OURS = 'Supporting text', ON_SET = 'Typed on the set', ON_COPY = 'Typed on a placed copy';

const world = async (id: string, now: AnatomyPlan[], old: AnatomyPlan[] = before(now), names: readonly string[] = [SWITCH[0], TEXT[0]]) => {
  const all = [...old, ...now], page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set(all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => nested(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(old, api);
  if (!built.set) throw new Error(`premise: ${id} was not built`);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Node, members = [...(set.children as Node[])];
  recordMade(set as never, old, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const defs = (): Record<string, { type: string; defaultValue?: unknown }> => set.componentPropertyDefinitions as never;
  const keyOf = (name: string): string | undefined => Object.keys(defs()).find((k) => k.replace(/#[^#]*$/, '') === name);
  const sw = keyOf(names[0])!, text = keyOf(names[1])!, idOf = (k: string): string => k.slice(k.lastIndexOf('#'));
  if (!sw || !text) throw new Error(`premise: ${id} was not built with ${names.join(' and ')}`);
  (set as any).editComponentProperty(text, { defaultValue: ON_SET });
  const copy = (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as any[]).find((c) => c.name === members[0].name).createInstance();
  copy.setProperties({ [sw]: true, [text]: ON_COPY });
  const onCopy = (k: string): unknown => Object.entries(copy.componentProperties as Record<string, { value: unknown }>).find(([x]) => x.endsWith(idOf(k)))?.[1].value;
  const targets = [{ def: id, plans: now }];
  return {
    set, members, defs, sw, text, idOf,
    copyHolds: (): boolean => onCopy(sw) === true && onCopy(text) === ON_COPY,
    /** The set's two properties under the new names and the ids they had, and none left under an old one. */
    renamed: (): boolean => keyOf(SWITCH[1]) === `${SWITCH[1]}${idOf(sw)}` && keyOf(TEXT[1]) === `${TEXT[1]}${idOf(text)}` && !keyOf(SWITCH[0]) && !keyOf(TEXT[0]),
    onSet: (): unknown => Object.entries(defs()).find(([k]) => k.endsWith(idOf(text)))?.[1].defaultValue,
    check: async () => (await previewUpdate(host, targets)).sets[0],
    update: async (o: { stopAt?: number; choices?: UpdateChoices } = {}) => {
      const pre = await previewUpdate(host, targets);
      let n = 0;
      const pause = async (): Promise<void> => { if (++n === o.stopAt) throw new Error('stopped'); };
      const res = await applyUpdate(host, api, targets, previewHashOf(pre), { chunk: 1, yieldTo: pause, breathe: pause, ...(o.choices ? { choices: o.choices } : {}) }).catch((e: Error) => { if (e.message !== 'stopped') throw e; return undefined; });
      return { pre: pre.sets[0], res, pauses: n };
    },
  };
};

const SETS = [
  ...CHOICES.map((id) => ({ id, plans: today(id) })),
  ...(rtlSets(RTL, componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[]).filter((x) => RTL.includes(x.name.replace(/^_?rtl\//, ''))).map((x) => ({ id: x.name, plans: few(x.plans) })),
];
ok(SETS.length === 13, `#4204 premise: seven components, and the six that have a right-to-left set (${SETS.length})`);
for (const { id, plans } of SETS) {
  console.log(id);
  const props = plans.map((p) => { const out: string[] = [], walk = (n: any): void => { if (n.visibleProp) out.push(n.visibleProp); if (n.propertyRef) out.push(n.propertyRef.prop); n.children.forEach(walk); }; walk(p.root); return out; });
  ok(props.every((l) => l.includes(SWITCH[1]) && l.includes(TEXT[1]) && !l.includes(SWITCH[0]) && !l.includes(TEXT[0])), `#4204 premise: ${id}: its properties are '${SWITCH[1]}' and '${TEXT[1]}' (${[...new Set(props.flat())].join(', ')})`);
  {
    const w = await world(id, plans);
    const was = w.members.map((m) => [m.id, ...[...layers(m).values()].map((n) => n.id)].join());
    const { pre, res } = await w.update();
    ok(!!res && applyVerdict(res).completed && pre.properties.rename.length === 2 && !pre.properties.add.length && !pre.properties.remove.length && !pre.counts.add && !pre.counts.drop && !pre.handEdits.length,
      `#4204 check: ${id}: two properties renamed, nothing added, removed or read as an edit (${JSON.stringify([pre.properties, pre.counts, pre.handEdits.length])})`);
    ok(w.renamed(), `#4204 in place: ${id}: both properties have the new name and the id they had (${Object.keys(w.defs()).join(', ')})`);
    const c = await world(id, plans, plans, [SWITCH[1], TEXT[1]]), without = await c.update();
    const listed = (x: typeof pre): boolean => x.properties.edit.length === 1 && x.properties.edit[0].name === TEXT[1] && x.properties.edit[0].from === ON_SET && x.properties.edit[0].to === OURS;
    ok(!without.pre.properties.rename.length && listed(without.pre) && listed(pre) && c.onSet() === OURS && w.onSet() === OURS && c.copyHolds(),
      `#4204 control: ${id}: words typed on the set go back to Prism3's, with the rename as without it (${JSON.stringify([w.onSet(), c.onSet(), pre.properties.edit])})`);
    ok(w.copyHolds(), `#4204 copy: ${id}: the placed copy still shows its helper text, with the words typed on it`);
    ok(w.members.every((m, i) => [m.id, ...[...layers(m).values()].map((n) => n.id)].join() === was[i]), `#4204 layers: ${id}: every layer keeps its id, in all ${w.members.length} variants`);
    const next = await w.check();
    ok(next.counts.current === w.members.length && !next.handEdits.length && !next.properties.rename.length && !next.properties.add.length && !next.properties.remove.length && !next.properties.edit.length && w.copyHolds(),
      `#4204 second run: ${id}: every variant is current and there is nothing left to rename (${JSON.stringify([next.counts, next.properties])})`);
  }
  for (const handEdits of ['keep', 'overwrite'] as const) {
    const w = await world(id, plans), m = w.members[1];
    named(m, 'description')!.fills = RED;
    const { pre } = await w.update({ choices: { handEdits } });
    const after = named(m, 'description')!;
    ok(pre.handEdits.length === 1 && w.renamed() && w.copyHolds() && isRed(after) === (handEdits === 'keep'),
      `#4204 ${handEdits}: ${id}: the recolored variant ${handEdits === 'keep' ? 'keeps its color' : 'is redrawn'}, and the set takes the names (${JSON.stringify([pre.handEdits.map((h) => h.path), w.renamed(), isRed(after)])})`);
  }
  {
    // Three variants are enough to stop between two.
    const plans3 = plans.slice(0, 3);
    // Prism3 pauses once 50ms of work has run (`pace.ts`), so a clock that jumps makes it take every pause it has.
    const clock = Date.now;
    let tick = clock();
    Date.now = () => (tick += 60);
    const all = (await (await world(id, plans3)).update()).pauses, wrong: string[] = [];
    let part = 0;   // the stops that left the names changed and a variant still to update
    for (let at = 1; at <= all; at++) {
      const w = await world(id, plans3);
      await w.update({ stopAt: at });
      const held = w.copyHolds(), half = await w.check();
      if (w.renamed() && half.counts.current < w.members.length) part++;
      await w.update();
      const end = await w.check();
      if (!held || half.handEdits.length || !w.renamed() || !w.copyHolds() || end.counts.current !== w.members.length || end.handEdits.length)
        wrong.push(`pause ${at}: ${JSON.stringify([held, half.handEdits.length, w.renamed(), end.counts])}`);
    }
    Date.now = clock;
    ok(all >= 4 && part >= 1 && !wrong.length, `#4204 stopped: ${id}: stopped at each of its ${all} pauses (${part} with the names changed and variants still to update), the copy's words are there both times and the next run finishes (${wrong[0] ?? 'every one'})`);
  }
}
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
