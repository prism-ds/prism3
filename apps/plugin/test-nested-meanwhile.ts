/**
 * WHAT AN UPDATE DOES TO A NESTED PART IS NOBODY'S EDIT (#6864), against the shim.
 *
 *   npx tsx apps/plugin/test-nested-meanwhile.ts
 *
 * In a full update on a real file Accordion, Search field and Tabs were left as changed by somebody, and nobody had touched them. Each
 * set is built by the real executor from an older plan, with the set it nests, and both are updated in one run.
 *
 * THE HOST is `figmaInstances`, and two things on top, each named where it is used: Figma lists a width and a height as set on a nested
 * instance that still follows its main's (read on a real file, #3477), and gives a hidden layer no fill (JOB 195, on a text; that a
 * filled one loses its fill when hidden is taken from that, not read). EXPECTED is typed: how many variants are updated, and which
 * are left with the edit still on them. ACTUAL is the result, the nodes and the next check.
 *
 * Mutations this fails by name:
 *   · a value the main has too counted (`follows` always false) → `size/…`;
 *   · every value passed over (`follows` always true) → `size/a person's`, `size/put back`;
 *   · only the value now asked, not the one at the check → `size/put back`;
 *   · a size of its own not told from one it follows (`ownSizes` empty) → `resized/…`; only where its main binds that side → `resized/a tab`;
 *   · the order-only renames not passed on (`withOrderMoves`) → `order/nobody's edit`;
 *   · the fill of a layer just hidden compared (`turned` always false) → `hidden/nobody's edit`;
 *   · a fixed side taken as its own at its component's size → `untouched/FIXED`; one that hugs, for being larger → `untouched/HUG`;
 *   · a sizing mode that says nothing compared in a record (`filled` empty) → `filled/nobody's edit (before…)`, `filled/marked…`; in a look
 *     (`placeSaid` answering the place whole) → `filled/nobody's edit (while…)`; on a side that doesn't fill passed over → `filled/a person's`;
 *   · a size not listed taken as its own → `size/no longer listed`;
 *   · the fill of any layer a property can hide passed over (`turned` always true) → `hidden/another layer`;
 *   · its whole place passed over → `hidden/a person's`.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { baselineOf, nodesByPath, readBaseline, snapshotMember, writeBaseline, type Baseline } from './src/member-baseline';
import { asRead, changedSince } from './src/run-edits';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type P = { name: string; bound?: Record<string, string>; visible?: boolean; swapTarget?: string; nestTarget?: string; nestVariant?: Record<string, string>; nestOverrides?: { type: string; value: string }[]; children?: P[]; propertyRef?: unknown; visibleProp?: string };
type Layer = Node & { id: string; name: string; type: string; children: Layer[]; width: number; height: number; opacity: number; visible: boolean; resize(w: number, h: number): void; boundVariables: Record<string, unknown>; overrides?: { id: string; overriddenFields: string[] }[];
  mainComponent?: { name: string; parent?: { name: string } }; componentPropertyReferences?: Record<string, string>; layoutAlign?: string };
const all = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const nodes = (n: P): P[] => [n, ...(n.children ?? []).flatMap(nodes)];
const older = (l: readonly AnatomyPlan[], edit: (root: P) => void): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; edit(q.root as unknown as P); return q; });
/** The sets of a run, each with the plans it was built from: what is nested first. */
type Sets = { def: string; now: AnatomyPlan[]; was: AnatomyPlan[] }[];
const deep = (n: Layer): Layer[] => [n, ...(n.type === 'INSTANCE' ? [] : (n.children ?? []).flatMap(deep))];

const world = async (sets: Sets, wrap: (n: Node) => Node = (n) => n) => {
  const page: Page = { children: [] }, every = sets.flatMap((s) => [...s.now, ...s.was]), mine = new Set(sets.map((s) => s.def));
  const live = figmaInstances(page);
  const shim = makeShim({
    vars: [...new Set([...every.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'size/other'])], styles: [...new Set(every.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(every.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...every.flatMap((p) => nodes(p.root as unknown as P).flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value)]))])].filter((c): c is string => !!c && !mine.has(c)),
    page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: (n: Node) => wrap(live(n)),
  }) as any;
  for (const s of sets) if (!(await applyComponentPlan(s.was, shim)).set) throw new Error(`premise: ${s.def} was not built`);
  const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const targets: UpdateTarget[] = sets.map((s) => ({ def: s.def, plans: s.now }));
  const setOf = (def: string): Layer => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === def) as unknown as Layer;
  return {
    setOf, shim,
    /** The run. `edit` lands once the run has read the file and before it writes any set, in the wait to save a version. */
    run: async (def: string, edit?: () => void, between?: () => void) => {
      const pre = await previewUpdate(host, targets);
      const r = await applyUpdate({ ...host, saveVersionHistoryAsync: async () => { edit?.(); } } as unknown as ApplyHost, shim, targets, previewHashOf(pre), { chunk: 1, ...(between ? { yieldTo: async () => between() } : {}) });
      const o = r.outcomes.find((x) => x.def === def)!, next = (await previewUpdate(host, targets)).sets.find((s) => s.set === def)!;
      return { due: pre.sets.find((s) => s.set === def)!.counts.update, updated: o?.updated.length ?? 0, left: o?.meanwhile?.left ?? [], current: next.counts.current, edited: next.states.filter((s) => s.state === 'handEdited').map((s) => s.member), why: r.refusedAll ?? o?.refused ?? o?.stopped ?? '' };
    },
  };
};
const nested = (m: Layer, of: string): Layer => deep(m).find((n) => n.type === 'INSTANCE' && n.mainComponent?.parent?.name === of)!;
const same = (a: readonly string[], b: readonly string[]): boolean => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** Tab item with a height of its own, and Tabs with another line under it: what changed between the two builds of the real file. */
const TABS: Sets = [
  { def: 'tab-item', now: all('tab-item'), was: older(all('tab-item'), (r) => { const { minHeight, ...rest } = r.bound!; r.bound = { ...rest, height: minHeight }; }) },
  { def: 'tabs', now: all('tabs'), was: older(all('tabs'), (r) => { nodes(r).find((n) => n.name === 'baseline')!.bound!.strokeBottomWeight = 'border-width/none'; }) },
];
/** Eight Accordions, open and closed, and the indicator in each at another size. */
const eight = all('accordion').filter((_, i) => i % 6 === 0);
const ACCORDION: Sets = [
  { def: '_accordion-indicator', now: all('_accordion-indicator'), was: older(all('_accordion-indicator'), (r) => { r.bound = { ...r.bound, width: 'size/other', height: 'size/other' }; }) },
  { def: 'accordion', now: eight, was: older(eight, (r) => { nodes(r).find((n) => n.name === 'titleBox')!.bound = { paddingTop: 'size/other' }; }) },
];
/** Figma lists both as set on the instance, with nothing changed on it, as it did when the variant was recorded. */
const listed = async (m: Layer, of: string): Promise<Layer[]> => {
  const parts = deep(m).filter((n) => n.type === 'INSTANCE' && n.mainComponent?.parent?.name === of);
  for (const n of parts) n.resize(n.width, n.height);
  await writeBaseline(m);
  return parts;
};
const lists = (n: Layer): boolean => !!n.overrides?.some((o) => o.id === n.id && o.overriddenFields.includes('height'));

console.log('A size the nested part takes from its own component (#6864)');
for (const [sets, of, def] of [[TABS, 'tab-item', 'tabs'], [ACCORDION, '_accordion-indicator', 'accordion']] as const) {
  const w = await world(sets), members = w.setOf(def).children;
  const parts: Layer[] = [];
  for (const m of members) parts.push(...await listed(m, of));
  const r = await w.run(def);
  ok(parts.length >= members.length && parts.every(lists) && r.due === members.length, `size/premise (${def}): all ${members.length} variants are due, and Figma lists a height on each of the ${parts.length} it nests`);
  ok(r.updated === members.length && !r.left.length && !r.edited.length, `size/nobody's edit (${def}): all are updated, and none reads as edited after (${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited; ${r.why})`);
}
{
  const w = await world(ACCORDION), [a, b, c, d] = w.setOf('accordion').children;
  const at = (m: Layer): Layer => nested(m, '_accordion-indicator');
  for (const m of w.setOf('accordion').children) await listed(m, '_accordion-indicator');
  // One with a height of its own at the check, which the person then gives the one its component is getting.
  const mine = { type: 'VARIABLE_ALIAS', id: 'V:mine' }, theirs = (m: Layer): unknown => w.setOf('_accordion-indicator').children.find((c) => c.name === at(m).mainComponent!.name)!.boundVariables.height;
  at(d).boundVariables.height = mine;
  await writeBaseline(d);
  const was = JSON.stringify(at(b).boundVariables.width), planned = (ACCORDION[0].now.find((p) => planComponentName(p) === at(d).mainComponent!.name)!.root as unknown as P).bound!;
  const r = await w.run('accordion', () => {
    at(a).opacity = 0.4;
    at(b).boundVariables.width = mine;
    at(c).visible = false;
    at(d).boundVariables.height = { type: 'VARIABLE_ALIAS', id: `V:${planned.height}` };
  });
  const id = (v: unknown): unknown => (v as { id?: unknown }).id, back = id(at(d).boundVariables.height) === id(theirs(d));
  ok(at(a).opacity === 0.4 && JSON.stringify(at(b).boundVariables.width).includes('V:mine') && !was.includes('V:mine') && !at(c).visible, 'size/a person\'s, kept: a fade, a width of their own and a hidden part, set on a nested part during the run, are all still there');
  ok([a, b, c].every((m) => r.left.includes(m.name)) && [a, b, c].every((m) => r.edited.includes(m.name)), `size/a person's: those three are left and named, and the next check reads them as edited (${r.left.length} left)`);
  ok(back && r.left.includes(d.name), 'size/put back: one put back as its component has it, during the run, is left too');
  ok(r.updated === 4 && r.left.length === 4, `size/the rest: the other four are updated (${r.updated})`);
}

{
  // Figma can stop listing one: a part with the size its component has.
  const w = await world(ACCORDION), m = w.setOf('accordion').children[0];
  await listed(m, '_accordion-indicator');
  const was = asRead(m.name, await snapshotMember(m)), now = await snapshotMember(m);
  const part = [...nodesByPath(now).values()].find((n) => (n.mainComponent as { parent?: { name?: string } } | undefined)?.parent?.name === '_accordion-indicator')!, before = part.overridden as string[];
  // It still lists another field, which its component has too.
  part.clipsContent = (part.main as Record<string, unknown>).clipsContent = true;
  part.overridden = [...before.filter((k) => k !== 'width' && k !== 'height'), 'clipsContent'];
  ok(before.includes('width') && changedSince(was, now, new Map()) === null, 'size/no longer listed: a part that still follows its component isn\'t read as changed when Figma stops listing its size');
}

// Two ways a tab nobody touched can stand once its component trades a height for a minimum height (second review of #6869).
for (const [how, name] of [['FIXED', 'held at a fixed size, its component\'s'], ['HUG', 'taller than its component, since its words take two lines']] as const) {
  const w = await world(TABS), members = w.setOf('tabs').children, parts: Layer[] = [];
  for (const m of members) parts.push(...await listed(m, 'tab-item'));
  // Said past the stand-in's list of what is set, as Figma works them out.
  const say = (n: Layer, k: string, value: unknown): void => { Object.defineProperty(n, k, { configurable: true, enumerable: true, writable: true, value }); };
  const r = await w.run('tabs', () => { for (const n of parts) { say(n, 'layoutSizingHorizontal', how); say(n, 'layoutSizingVertical', how); if (how === 'HUG') say(n, 'height', 60); } });
  ok(parts.every((n) => n.layoutSizingVertical === how && lists(n) && (how === 'FIXED' || n.height === 60)) && r.updated === 6 && !r.left.length && !r.edited.length, `untouched/${how}: every tab ${name}, isn't read as resized (${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited)`);
}

console.log('A frame Figma sizes again round a part the update shrinks (#6864, live check of 12-29)');
{
  // Read on a real file: the frame round Accordion's arrow hugs across and fills down, and when the arrow shrinks Figma turns its
  // own mode down from AUTO to FIXED. It still fills. A frame a person sizes doesn't.
  type Frame = Layer & { counterAxisSizingMode: string; layoutSizingVertical: string };
  const wrap = (n: Node): Node => { if (n.type === 'FRAME') { let v: unknown; Object.defineProperty(n, 'layoutSizingVertical', { configurable: true, enumerable: true, get: () => v ?? (/Indicator$/.test(String(n.name)) ? 'FILL' : 'HUG'), set: (x: unknown) => { v = x; } }); } return n; };
  const round = (m: Layer): Frame => deep(m).find((n) => /^(leading|trailing)Indicator$/.test(n.name) && n.type === 'FRAME') as Frame;
  const turn = (m: Layer): void => { round(m).counterAxisSizingMode = 'FIXED'; };
  for (const when of ['before its set\'s turn', 'while its set is written'] as const) {
    const w = await world(ACCORDION, wrap), members = w.setOf('accordion').children;
    const auto = members.every((m) => round(m).counterAxisSizingMode === 'AUTO' && round(m).layoutSizingVertical === 'FILL');
    let turned = 0;
    const all = (): void => { for (const m of members) if (round(m).counterAxisSizingMode !== 'FIXED' && !(when !== 'before its set\'s turn' && m === members[0])) { turn(m); turned++; } };
    // The second wait with the last variant still marked as due: the set's own changes are in, and the first variants are written.
    let waits = 0;
    const written = (): boolean => members[7].getSharedPluginData('prism3', 'memberUpdating') !== '' && ++waits === 2;
    const r = when === 'before its set\'s turn' ? await w.run('accordion', all) : await w.run('accordion', undefined, () => { if (!turned && written()) all(); });
    ok(auto && turned >= 7 && r.updated === 8 && !r.left.length && !r.edited.length, `filled/nobody's edit (${when}): Figma turns ${turned} frames, and all eight are updated with none read as edited after (${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited)`);
  }
  const w = await world(ACCORDION, wrap), [a, b, c, d] = w.setOf('accordion').children;
  const r = await w.run('accordion', () => {
    for (const m of w.setOf('accordion').children) turn(m);
    round(a).layoutSizingVertical = 'FIXED';   // sized by hand
    round(b).layoutSizingVertical = 'HUG';     // set to hug
    round(c).opacity = 0.4;
    (round(d) as unknown as { primaryAxisSizingMode: string }).primaryAxisSizingMode = 'FIXED';   // across, which it doesn't fill
  });
  ok(same(r.left, [a, b, c, d].map((m) => m.name)) && same(r.edited, r.left) && r.updated === 4 && round(a).layoutSizingVertical === 'FIXED' && round(b).layoutSizingVertical === 'HUG' && round(c).opacity === 0.4,
    `filled/a person's: a frame sized by hand, one set to hug, one faded and one held across, each turned by Figma as well, are left as they are and named (${r.updated} updated, ${r.left.length} left)`);
}
{
  // What an earlier build left: the run took Figma's change for an edit, and recorded the frame as it was before. Nothing is due.
  const idle: Sets = ACCORDION.map((s) => ({ ...s, was: s.now }));
  const wrap = (n: Node): Node => { if (n.type === 'FRAME' && /Indicator$/.test(String(n.name))) (n as unknown as { layoutSizingVertical: string }).layoutSizingVertical = 'FILL'; return n; };
  const w = await world(idle, wrap), members = w.setOf('accordion').children, frame = (m: Layer): Layer => deep(m).find((n) => /^(leading|trailing)Indicator$/.test(n.name) && n.type === 'FRAME')!;
  let changed = 0;
  for (const m of members) {
    (frame(m) as unknown as { layoutSizingVertical: string }).layoutSizingVertical = 'FILL';
    await writeBaseline(m);
    const was = readBaseline(m);
    (frame(m) as unknown as { counterAxisSizingMode: string }).counterAxisSizingMode = 'FIXED';
    const path = [...nodesByPath(await snapshotMember(m)).keys()].find((p) => /titleRow\/(leading|trailing)Indicator$/.test(p))!;
    const now = JSON.parse(JSON.stringify({ ...baselineOf(await snapshotMember(m)), id: m.id })) as Baseline;
    // As that build wrote it: everything as it is, and the frame's hashes as they were.
    for (const k of ['nodes', 'tint', 'fields'] as const) if (was?.[k]?.[path] !== undefined) now[k]![path] = was[k]![path];
    changed += Number(now.nodes[path] !== baselineOf(await snapshotMember(m)).nodes[path]);
    m.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(now));
  }
  const r = await w.run('accordion');
  ok(changed === 8 && r.edited.length === 0 && r.current === 8, `filled/marked by an earlier build: Accordion's false marks go by themselves at the next check (${r.edited.length} edited, ${r.current} current)`);
}

console.log('A nested part resized by hand during the run (review of #6869)');
/** As Figma does on a drag: the size, and its bindings off (`docs/32-component-build-learnings.md`, of `resize`). */
const drag = (n: Layer): void => { n.resize(77, 55); delete n.boundVariables.width; delete n.boundVariables.height; };
for (const [sets, of, def, name] of [[ACCORDION, '_accordion-indicator', 'accordion', 'an indicator'], [TABS, 'tab-item', 'tabs', 'a tab']] as const) {
  const w = await world(sets), members = w.setOf(def).children, one = nested(members[0], of);
  for (const m of members) await listed(m, of);
  const r = await w.run(def, () => {
    drag(one);
    // The stand-in says nothing of how a side is sized. Figma holds a dragged one, and lists that or not.
    for (const k of ['layoutSizingHorizontal', 'layoutSizingVertical']) Object.defineProperty(one, k, { configurable: true, enumerable: true, value: 'FIXED' });
  });
  ok(one.width === 77 && one.height === 55 && same(r.left, [members[0].name]) && same(r.edited, [members[0].name]) && r.updated === members.length - 1,
    `resized/${name}: that variant alone is left with its size, and reads as edited after; the other ${members.length - 1} are updated (${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited)`);
}

console.log('A nested variant put back in the plan\'s order (#6864)');
{
  const w = await world(TABS);
  for (const m of w.setOf('tab-item').children) m.name = m.name.split(', ').reverse().join(', ');
  const r = await w.run('tabs');
  ok(w.setOf('tab-item').children.every((m) => /^selection=/.test(m.name)), 'order/premise: the run names each tab in the plan\'s order');
  ok(r.updated === 6 && !r.left.length && !r.edited.length, `order/nobody's edit: all six Tabs are updated (${r.updated} updated, ${r.left.length} left)`);
}
{
  // The set that would have been renamed waited, so what nests it still says the earlier name.
  const w = await world(TABS), m = w.setOf('tabs').children[0], was = asRead(m.name, await snapshotMember(m));
  const tab = w.setOf('tab-item').children.find((c) => c.name === nested(m, 'tab-item').mainComponent!.name)!, name = tab.name;
  const says = async (to: string): Promise<boolean> => changedSince(was, await snapshotMember(m), new Map([[`tab-item/${name}`, `tab-item/${to}`]])) !== null;
  nested(m, 'tab-item').mainComponent = { ...nested(m, 'tab-item').mainComponent!, name: 'another variant' };
  ok(await says('its new name') && !await says('another variant'), 'order/a swap: one of another variant is, and one under the name the run gave it isn\'t');
}

console.log('A layer the update hides (#6864)');
{
  const six = all('search-field').filter((_, i) => i % 14 === 0);
  const sets: Sets = [{ def: 'search-field', now: six, was: older(six, (r) => { nodes(r).find((n) => n.name === 'label')!.visible = undefined; }) }];
  // The stand-in's set doesn't show or hide a layer when a default moves, and says nothing of a fill.
  const held = new Set<string>();
  const wrap = (n: Node): Node => {
    if (n.type === 'INSTANCE') Object.defineProperty(n, 'layoutSizingHorizontal', { configurable: true, get: () => (held.has(String(n.id)) ? 'FIXED' : (n as unknown as Layer).layoutAlign !== 'STRETCH' ? 'HUG' : (n as unknown as Layer).visible === false ? 'FIXED' : 'FILL') });
    return n;
  };
  for (const byHand of [null, 'label', 'icon']) {
    const w = await world(sets, wrap), set = w.setOf('search-field') as Layer & { editComponentProperty(k: string, e: { defaultValue?: unknown }): string; componentPropertyDefinitions: Record<string, { defaultValue: unknown }> };
    const label = (m: Layer): Layer => deep(m).find((n) => n.name === 'label')!, key = Object.keys(set.componentPropertyDefinitions).find((k) => k.startsWith('label#'))!;
    // Built with its label showing.
    set.editComponentProperty(key, { defaultValue: true });
    const real = set.editComponentProperty, first = set.children[0], icon = deep(first).find((n) => n.name === 'leadingVisual')!;
    Object.defineProperty(set, 'editComponentProperty', { configurable: true, value: (k: string, e: { defaultValue?: unknown }) => {
      const out = real.call(set, k, e);
      if (k === key && e.defaultValue === false) { for (const m of set.children) label(m).visible = false; if (byHand === 'label') label(first).layoutAlign = 'INHERIT'; if (byHand === 'icon') held.add(icon.id); }
      return out;
    } });
    ok(set.children.every((m) => label(m).visible !== false && label(m).layoutAlign === 'STRETCH'), 'hidden/premise: each label shows, and fills its field');
    const r = await w.run('search-field');
    if (!byHand) ok(set.children.every((m) => label(m).visible === false) && r.updated === 6 && !r.left.length && !r.edited.length, `hidden/nobody's edit: the update hides all six labels, and updates all six (${r.updated} updated, ${r.left.length} left; ${r.why})`);
    else if (byHand === 'icon') ok(!!icon.componentPropertyReferences?.visible && icon.visible !== false && same(r.left, [first.name]) && r.updated === 5, `hidden/another layer: one whose icon, which still shows, somebody sizes meanwhile is left (${r.left.length} left)`);
    else ok(same(r.left, [first.name]) && r.updated === 5, `hidden/a person's: one whose alignment somebody changes as it is hidden is left, and the rest are updated (${r.left.length} left)`);
  }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
if (failed) process.exit(1);
