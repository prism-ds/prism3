/**
 * A LAYER SOMEBODY LINKED TO A PROPERTY OF THEIR OWN (#7171, #7158), against the shim.
 *
 *   npx tsx apps/plugin/test-own-property-links.ts
 *
 * #7171: somebody deletes one of Prism3's properties from a set, and the update puts it back. Keep mine leaves each layer they changed since as it
 * is, its link, words, showing and icon, and links the rest again. #7158: they link a text Prism3 links to nothing. Use Prism3's puts back its words
 * and takes the link off.
 *
 * Each world is two variants of a real component, built by the real executor, then checked and updated as `main.ts` does it, twice. The update changes the
 * variant's fill and nothing else.
 *
 * INDEPENDENCE (docs/34): what a person left is typed here ("Theirs", their property's name, their icon), and the layer and the set are what is read. The
 * components are found in the catalog, and the ones the issues name are typed.
 *
 * Mutations, each failing by name:
 *   · `takesTheirs` not asked in the wire loop (`write-components.ts`) → every `own …, keep` and `unrecorded/…`; always true → `put back/…`;
 *   · a link there taken for Prism3's → `own link/…, keep`; taken for theirs whatever the record says → `replaced/…`; taken for Prism3's with no record → `unrecorded/…`;
 *   · a property they renamed taken for Prism3's (its id asked, not its key) → `renamed/… same words, keep`; the words behind a link of Prism3's not compared → `replaced/typed in`;
 *   · a property left unused by that reported as a fault (`unlinkedFor`) → every `renamed/…, keep`;
 *   · the wire loop's repair taking a link off a variant the run didn't write → `accepted/…`;
 *   · a field's own value not compared → `own value/<its kind>, keep`;
 *   · the link not taken off (`unlink`) → `fixed words/…, overwrite`; taken off where the record says it is Prism3's → `fixed words/Prism3's own`.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planComponentName, planPaintVars, planSetProperties, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { writeBaseline } from './src/member-baseline';
import { recordMade } from './src/made-properties';
import { previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { applyComponentPlan } from './src/write-components';
import { makeShim, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the shim stands for `figma`, as in the suites beside this one
type Any = any;
type P = AnatomyPlan['root'];
const THEIR_ICON = 'icon/checkmark', THEIRS = 'My property', FILLS = ['color/first/fill', 'color/second/fill'];
const FIELD = { TEXT: 'characters', BOOLEAN: 'visible', INSTANCE_SWAP: 'mainComponent' } as const;
type Kind = keyof typeof FIELD;
const comps = (n: P): string[] => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value)), ...(n.children ?? []).flatMap(comps)].filter((x): x is string => !!x);
const partsIn = (n: P): P[] => [n, ...(n.children ?? []).flatMap(partsIn)];
const layersIn = (n: Any): Any[] => [n, ...(n.type === 'INSTANCE' ? [] : (n.children ?? []).flatMap(layersIn))];
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const catalog = componentDefs.map((d) => ({ id: d.id, plans: figmaAnatomySet(d, { swapTarget: SWAP_TARGET }) }));

/** Did the last update end well? */
let endedWell = true;
const world = async (def: string, plans: AnatomyPlan[], record = true) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', ...FILLS])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', THEIR_ICON, ...plans.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  await applyComponentPlan(plans, api);
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Any;
  if (record) recordMade(set, plans, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const keyOf = (name: string): string | undefined => Object.keys(set.componentPropertyDefinitions).find((k) => k.split('#')[0] === name);
  const member = (i: number): Any => set.children.find((m: Any) => m.name === planComponentName(plans[i]));
  const update = async (turn: number, handEdits: 'keep' | 'overwrite', to = plans): Promise<string[]> => {
    const t: UpdateTarget[] = [{ def, plans: to.map((p) => { const q = clone(p); q.root.paints = { ...(q.root.paints ?? {}), fills: FILLS[turn] }; return q; }) }];
    const pre = await previewUpdate(host, t), r = await applyUpdate(host, api, t, previewHashOf(pre), { choices: { handEdits } });
    endedWell = applyVerdict(r).ok;
    return r.outcomes[0].updated.length === plans.length ? pre.sets[0].handEdits.map((h) => h.member) : [`PREMISE: ${r.outcomes[0].updated.length} updated`];
  };
  const component = (name: string): Any => (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Any[]).find((c) => c.name === name);
  /** An update whose plan moves one variant and no other. */
  const only = async (i: number): Promise<{ updated: string[]; listed: string[] }> => {
    const t: UpdateTarget[] = [{ def, plans: plans.map((p, j) => { const q = clone(p); if (i === j) q.root.paints = { ...(q.root.paints ?? {}), fills: FILLS[0] }; return q; }) }];
    const pre = await previewUpdate(host, t), r = await applyUpdate(host, api, t, previewHashOf(pre), { choices: { handEdits: 'keep' } });
    return { updated: r.outcomes[0].updated, listed: pre.sets[0].handEdits.map((h) => h.path) };
  };
  return { set, keyOf, member, update, only, component };
};
/** What a layer holds in a field, and the name of the property it is linked to there. */
const says = (n: Any, field: string): string => `${field === 'mainComponent' ? n.mainComponent?.name : field === 'visible' ? n.visible !== false : n[field]} › ${String(n.componentPropertyReferences?.[field] ?? 'no link').split('#')[0]}`;

console.log("One of Prism3's properties deleted, and a layer changed since (#7171)");
const seen = new Set<string>(), cases: { def: string; prop: string; kind: Kind; plans: AnatomyPlan[] }[] = [];
for (const { id, plans } of catalog) for (const p of planSetProperties(plans)) {
  if (!(p.type in FIELD)) continue;
  // Every text, and each other kind on the components the two issues were found beside.
  if (p.type !== 'TEXT' && !['tag', 'text-field'].includes(id)) continue;
  const field = FIELD[p.type as Kind], has = plans.filter((x) => partsIn(x.root).some((n) => (n.propertyRef?.prop === p.name && n.propertyRef.field === field) || (field === 'visible' && n.visibleProp === p.name)));
  if (has.length < 2) continue;
  cases.push({ def: id, prop: p.name, kind: p.type as Kind, plans: has.slice(0, 2) });
}
const bad = new Map<string, string[]>(), note = (arm: string, wrong: string | false): void => { seen.add(arm); if (wrong) bad.set(arm, [...(bad.get(arm) ?? []), wrong]); };
for (const c of cases) for (const how of ['own link', 'own link and value', 'own value', 'put back'] as const) for (const choice of ['keep', 'overwrite'] as const) {
  if (how === 'own link and value' && c.kind !== 'TEXT') continue;   // the issue's own case
  const w = await world(c.def, c.plans), field = FIELD[c.kind], key = w.keyOf(c.prop);
  const at = (i: number): Any => layersIn(w.member(i)).find((n) => n.componentPropertyReferences?.[field] === key);
  const layer = key && at(0), other = key && at(1), what = `${c.def} "${c.prop}"`, arm = `${how}/${c.kind}, ${choice}`;
  if (!layer || !other) { note(arm, `${what}: PREMISE, no layer linked to it`); continue; }
  const built = says(layer, field), otherBuilt = says(other, field);
  w.set.deleteComponentProperty(key);
  if (how.startsWith('own link')) {
    const mine = w.set.addComponentProperty(THEIRS, c.kind, c.kind === 'TEXT' ? layer.characters : c.kind === 'BOOLEAN' ? layer.visible !== false : w.component(layer.mainComponent.name).id);
    layer.componentPropertyReferences = { ...layer.componentPropertyReferences, [field]: mine };
  }
  if (how.endsWith('value')) { if (c.kind === 'TEXT') layer.characters = 'Theirs'; else if (c.kind === 'BOOLEAN') layer.visible = layer.visible === false; else layer.swapComponent(w.component(THEIR_ICON)); }
  const left = says(layer, field), got: string[] = [];
  const listed = await w.update(0, choice);
  got.push(says(layer, field), says(other, field));
  await w.update(1, choice);
  got.push(says(layer, field), says(other, field));
  const want = how === 'put back' || choice === 'overwrite' ? built : left, wanted = [want, otherBuilt, want, otherBuilt];
  note(arm, (!listed.includes(w.member(0).name) || got.join('|') !== wanted.join('|')) && `${what}: ${listed[0] ?? 'not listed'}; ${got.join(' | ')}; wanted ${wanted.join(' | ')}`);
}
for (const id of ['text-field', 'tag', 'button']) ok(cases.some((c) => c.def === id && c.kind === 'TEXT'), `asked of ${id}'s text`);
for (const arm of seen) { const [how, rest] = arm.split('/'), wrong = bad.get(arm) ?? []; ok(!wrong.length, `${arm} #7171: ${how === 'put back' ? 'an untouched layer is linked again' : rest.endsWith('keep') ? 'their layer stays as they left it, both times, and the other variant is linked again' : "Prism3's comes back"}, on every property of the kind (${wrong.length ? wrong.slice(0, 2).join('; ') : 'all'})`); }

for (const typed of [false, true]) {
  // A later plan that moves one variant's label to another property of Prism3's, and leaves the first on the set: a label edited in another way still follows,
  // but not where that would take words typed in the first.
  const plans = catalog.find((c) => c.id === 'tag')!.plans.slice(0, 2), w = await world('tag', plans);
  const label = (): Any => layersIn(w.member(0)).find((n) => n.name === 'label');
  label().opacity = 0.5;
  if (typed) label().characters = 'Theirs';
  await w.update(0, 'keep', plans.map((p, i) => { const q = clone(p); for (const n of partsIn(q.root)) if (!i && n.propertyRef?.prop === 'label') n.propertyRef.prop = 'caption'; return q; }));
  ok(says(label(), 'characters') === (typed ? 'Theirs › label' : 'Tag › caption') && label().opacity === 0.5 && !!w.keyOf('label'), `replaced/${typed ? 'typed in' : 'kept layer'} #7171: where Prism3 moves a layer to another property of its own, one edited in another way ${typed ? 'keeps the words typed in the first, and its link' : 'is linked to it'} (${says(label(), 'characters')}; ${label().opacity})`);
}
{
  // A set with no record of what Prism3 made: a link to any other property is taken for theirs.
  const plans = catalog.find((c) => c.id === 'tag')!.plans.slice(0, 2), w = await world('tag', plans, false);
  const label = (): Any => layersIn(w.member(0)).find((n) => n.name === 'label');
  w.set.deleteComponentProperty(w.keyOf('label')!);
  label().componentPropertyReferences = { characters: w.set.addComponentProperty(THEIRS, 'TEXT', 'Theirs') };
  await w.update(0, 'keep');
  ok(says(label(), 'characters') === 'Theirs › My property', `unrecorded/own link #7171: on a set with no record of its properties, their link stays too (${says(label(), 'characters')})`);
}

// RENAMED, NOT DELETED (#7171 review): the property keeps its id, so it is still one Prism3 made. The update adds its own again beside it.
for (const [id, prop] of [['tag', 'label'], ['text-field', 'entered text']] as const) for (const typed of [true, false]) for (const choice of ['keep', 'overwrite'] as const) {
  const c = cases.find((x) => x.def === id && x.prop === prop)!, w = await world(id, c.plans), key = w.keyOf(prop)!;
  const at = [0, 1].map((i) => layersIn(w.member(i)).find((n) => n.componentPropertyReferences?.characters === key)), built = says(at[0], 'characters');
  const now = w.set.editComponentProperty(key, { name: 'Headline', ...(typed ? { defaultValue: 'Theirs' } : {}) });
  for (const n of at) n.componentPropertyReferences = { ...n.componentPropertyReferences, characters: now };   // Figma re-keys the links with the rename
  const left = says(at[0], 'characters');
  await w.update(0, choice); const first = at.map((n) => says(n, 'characters'));
  await w.update(1, choice); const then = at.map((n) => says(n, 'characters')), want = choice === 'keep' ? left : built;
  ok(endedWell && left.endsWith('› Headline') && [...first, ...then].every((x) => x === want), `renamed/${id}, ${typed ? 'with their words' : 'same words'}, ${choice} #7171: ${choice === 'keep' ? 'each text stays on the property they renamed' : "each text is back on Prism3's"}, both times (${left} → ${first.join(' | ')}; ${then.join(' | ')})`);
}
{
  // A link somebody made and stopped listing, on a variant the next update has no reason to write (#7171 review).
  const plans = catalog.find((c) => c.id === 'tag')!.plans.slice(0, 2);
  const w = await world('tag', plans), label = (i: number): Any => layersIn(w.member(i)).find((n) => n.name === 'label');
  label(0).componentPropertyReferences = { characters: w.set.addComponentProperty(THEIRS, 'TEXT', 'Theirs') };
  await writeBaseline(w.member(0));
  const went = await w.only(1);
  ok(went.updated.join() === w.member(1).name && !went.listed.length && says(label(0), 'characters') === 'Theirs › My property' && says(label(1), 'characters') === 'Tag › label',
    `accepted/another variant due #7171: the run writes only the other variant, and their link stays (${went.updated.length} updated; ${went.listed.length} listed; ${says(label(0), 'characters')}; ${says(label(1), 'characters')})`);
}

console.log('A text Prism3 links to nothing, linked by hand (#7158)');
const fixed = catalog.flatMap(({ id, plans }) => {
  const names = [...new Set(plans.flatMap((p) => partsIn(p.root).filter((n) => n.type === 'TEXT' && n.characters && !n.propertyRef).map((n) => n.name)))];
  return names.map((name) => ({ id, name, plans: plans.filter((p) => partsIn(p.root).some((n) => n.name === name && n.type === 'TEXT')).slice(0, 2) })).filter((x) => x.plans.length === 2);
});
ok(fixed.some((f) => f.id === 'sign-in-button'), `fixed words, asked of every component with one (${fixed.map((f) => `${f.id} ${f.name}`).join(', ')})`);
for (const choice of ['keep', 'overwrite'] as const) {
  const wrong: string[] = [];
  for (const f of fixed) {
    const w = await world(f.id, f.plans), at = (i: number): Any => layersIn(w.member(i)).find((n) => n.name === f.name && n.type === 'TEXT');
    const built = [0, 1].map((i) => says(at(i), 'characters')), mine = w.set.addComponentProperty(THEIRS, 'TEXT', 'My words');
    for (const i of [0, 1]) at(i).componentPropertyReferences = { ...at(i).componentPropertyReferences, characters: mine };
    const listed = await w.update(0, choice), first = [0, 1].map((i) => says(at(i), 'characters'));
    const again = await w.update(1, choice), then = [0, 1].map((i) => says(at(i), 'characters'));
    const want = choice === 'keep' ? ['My words › My property', 'My words › My property'] : built, held = w.set.componentPropertyDefinitions[mine]?.defaultValue;
    if (listed.length < 2 || [...first, ...then].join('|') !== [...want, ...want].join('|') || held !== 'My words' || (choice === 'overwrite' && again.length)) wrong.push(`${f.id} ${f.name}: ${listed.length} listed, then ${again.length}; ${first.join(' | ')}; ${then.join(' | ')}; their property ${JSON.stringify(held)}`);
  }
  ok(fixed.length > 0 && !wrong.length, `fixed words/linked, ${choice} #7158: ${choice === 'keep' ? 'their link and words stay' : "Prism3's words come back with no link, and nothing is listed next time"}; their property keeps its own (${wrong.slice(0, 2).join('; ') || 'all'})`);
}
{
  // Tag's label was linked to a property of Prism3's own that a later plan drops. That one goes its own way (#6660).
  const plans = catalog.find((c) => c.id === 'tag')!.plans.slice(0, 2), bare = plans.map((p) => { const q = clone(p); for (const n of partsIn(q.root)) if (n.propertyRef?.prop === 'label') delete n.propertyRef; return q; });
  const said: string[] = [];
  for (const record of [true, false]) {
    const w = await world('tag', plans, record);
    await w.update(0, 'overwrite', bare);
    said.push(says(layersIn(w.member(0)).find((n) => n.name === 'label'), 'characters'));
  }
  ok(said.join(' | ') === 'Tag › no link | Tag › label', `fixed words/Prism3's own #7158: a link from Prism3 goes with its property, and stays where no record says whose it is (${said.join(' | ')})`);
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
