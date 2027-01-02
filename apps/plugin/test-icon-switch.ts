/**
 * AN ICON PRISM3 SWITCHES IS NOBODY'S EDIT, AND ONE SOMEBODY CHOSE STAYS (#6953), against the shim.
 *
 *   npx tsx apps/plugin/test-icon-switch.ts
 *
 * On a real file `icon/search` was renamed, so Update drew Prism3's own. The next update of Search field moved its leading icon's default to
 * that one, and Figma switched it in all 84 variants. Prism3 read that as somebody's edit, left all 84, and called them edited by hand.
 *
 * THE HOST. The stand-in moves a swap default and leaves the variants as they were. Figma switches each layer the property drives with it
 * (read on that file), so `follow` does that here. The two icons differ in whether they clip, as a drawing of one's own can. EXPECTED is
 * typed: which icon each variant shows, how many are updated, and which are left. ACTUAL is the nodes, the result and the next check.
 *
 * Mutations this fails by name:
 *   · a switched layer compared (`switchedIn` empty) → `switch/nobody's edit`; compared on nothing at all, whatever it holds or names → `switch/a person's`; one that wasn't switched taken for
 *     somebody's → `switch/not followed`;
 *   · the default moved over an icon somebody chose (`chosen` empty) → `chosen/kept`; held for a layer kept for anything else → `chosen/faded only`;
 *   · a renamed icon read as swapped (`renamedByHand` false) → `renamed/…`; with the old name still in the file, or one Prism3 made → `renamed/not a rename`; one changed as well
 *     → `renamed/and changed`; not named in the check, or in the result → `renamed/named before`, `renamed/named after`;
 *   · an icon accepted as the baseline not counted → `accepted/kept`; nor on a variant the check names nothing on → `accepted/the up to date`, `accepted/a layer …`;
 *   · one accepted taken for renamed → `renamed/and accepted`; the layer looked up by its path, which the update renames → `switch/renamed layer`;
 *   · the last of two icons of a name taken → `twice/kept`; not said in the result → `twice/named`; one under another of Prism3's names taken for renamed →
 *     `renamed/not a rename`;
 *   · a variant somebody made themselves not asked (`theirIcons`) → `own variant/its own icon…`; held whatever it shows → `own variant/the new icon`; held for Prism3's
 *     earlier icon → `own variant/Prism3's earlier icon`; let go for any icon of Prism3's → `own variant/another of Prism3's, picked`;
 *   · a variant with no record not asked, kept or skipped (`ownSwaps`) → `no record/…`;
 *   · one the plan no longer has asked too → `no record/retired, …`;
 *   · only the variants the run writes asked for an icon of somebody's → `chosen/a layer …`;
 *   · an icon somebody swapped on a turned-off size not asked (`offIds`) → `turned off/swapped`; one Prism3 switched itself taken for theirs (`shown`) → `turned off/switched twice`; held
 *     under Use Prism3's → `turned off/swapped, Use Prism3's`;
 *   · a library's icon swapped for the file's of the same name (`libraryStays` false) → `library/one variant`, `library/a part's own icon, keep`; the default moved over one → `library/untouched,
 *     Keep mine`; over one no variant shows → `library/start alone`; kept under Use Prism3's as well (`keepsLibrary` true) → `library/no record, Use Prism3's`, `library/a part's own icon, overwrite`, and the default alone → `library/start alone, Use Prism3's`;
 *     any component of the name taken for a library's → `library/not a library's`; not said in the result → `library/…, named`; known by the plan's name alone
 *     → `library/Prism3's renamed, …`; somebody's own swap said to be Prism3's renamed (`picked`, `pickedStart` empty) → `library/swapped in, …`; a default Figma can't find not said → `library/start not found, …`.
 */
import { coordKey } from '@prism3/engine';
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, previewVerdict, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';
import { baselineOf, nodesByPath, readBaseline, renamedByHand, snapshotMember, writeBaseline, type Baseline } from './src/member-baseline';
import { switchedIn } from './src/run-edits';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type P = { name: string; bound?: Record<string, string>; swapTarget?: string; nestTarget?: string; children: P[] };
type Comp = { id: string; name: string; type: string; clipsContent?: boolean; parent?: unknown; getSharedPluginData?: (ns: string, k: string) => string };
type Layer = Node & { id: string; name: string; type: string; children: Layer[]; opacity: number; mainComponent?: Comp; boundVariables: Record<string, { id: string }>; clipsContent?: boolean };
type SetNode = Layer & { editComponentProperty(k: string, e: { defaultValue?: unknown }): string; componentPropertyDefinitions: Record<string, { defaultValue: unknown }> };
const nodes = (n: P): P[] => [n, ...n.children.flatMap(nodes)];
const deep = (n: Layer): Layer[] => [n, ...(n.type === 'INSTANCE' ? [] : (n.children ?? []).flatMap(deep))];
const same = (a: readonly string[], b: readonly string[]): boolean => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

/** Six Search fields, and the same as an earlier build drew them, with no space in the field. */
const PLANS = figmaAnatomySet(componentDefs.find((d) => d.id === 'search-field')!, { swapTarget: SWAP_TARGET }).filter((_, i) => i % 14 === 0);
const WAS = PLANS.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const c = nodes(q.root as unknown as P).find((n) => n.name === 'control')!; c.bound = { ...c.bound, itemSpacing: 'space/0' }; return q; });
/** Two of Prism3's icons: one the file has, and the one the update draws. */
const ICONS = figmaAnatomySet(componentDefs.find((d) => d.id === 'icon')!, { swapTarget: SWAP_TARGET }).filter((p) => /name=(search|copy)$/.test(planComponentName(p)));
const SEARCH = 'icon/search', MINE = 'icon/mine', OLD = 'icon/search-old';

const world = async (icons = false, NOW = PLANS) => {
  const page: Page = { children: [] }, every = [...NOW, ...PLANS, ...WAS, ...(icons ? ICONS : [])];
  const comps = [...new Set([SWAP_TARGET, MINE, OLD, 'icon/copy', ...every.flatMap((p) => nodes(p.root as unknown as P).flatMap((n) => [n.swapTarget, n.nestTarget]))])].filter((c): c is string => !!c);
  const shim = makeShim({
    vars: [...new Set([...every.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(every.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(every.flatMap((p) => planEffectStyles(p.root)))],
    comps, page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: figmaInstances(page),
  }) as any;
  if (icons) await applyComponentPlan(ICONS.filter((p) => /copy/.test(planComponentName(p))), shim, { emitAsComponents: true });
  if (!(await applyComponentPlan(WAS, shim)).set) throw new Error('premise: Search field was not built');
  const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as SetNode, targets: UpdateTarget[] = [...(icons ? [{ def: 'icon', plans: ICONS, single: true as const }] : []), { def: 'search-field', plans: NOW }];
  const comp = (name: string): Comp => (shim.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Comp[]).find((c) => c.name === name)!;
  const icon = (m: Layer): Layer => deep(m).find((n) => n.name === 'leadingVisual')!;
  const show = (m: Layer, c: Comp): void => { icon(m).mainComponent = Object.assign(c, { visible: true, opacity: 1, clipsContent: c.name === SEARCH }); Object.defineProperty(icon(m), 'clipsContent', { configurable: true, enumerable: true, writable: true, value: c.name === SEARCH }); };
  const key = Object.keys(set.componentPropertyDefinitions).find((k) => k.startsWith('↳ swap leading icon'))!, real = set.editComponentProperty;
  const w = {
    set, shim, comps, comp, icon, show, key, host, targets,
    /** What lands in the same turn as the switch, or right after it. */
    during: undefined as (() => void) | undefined,
    record: async (): Promise<void> => { for (const m of set.children) await writeBaseline(m); },
    shows: (): string => [...new Set(set.children.map((m) => icon(m).mainComponent!.name))].join(),
    spaced: (): number => set.children.filter((m) => !JSON.stringify(deep(m).find((n) => n.name === 'control')!.boundVariables.itemSpacing).includes('space/0"')).length,
    check: async () => (await previewUpdate(host, targets)).sets.find((s) => s.set === 'search-field')!,
    run: async (choices?: UpdateChoices) => {
      const r = await applyUpdate({ ...host, saveVersionHistoryAsync: async () => undefined } as unknown as ApplyHost, shim, targets, previewHashOf(await previewUpdate(host, targets)), { chunk: 1, ...(choices ? { choices } : {}) });
      const o = r.outcomes.find((x) => x.def === 'search-field'), next = await w.check();
      return { lines: applyVerdict(r).lines.join('\n'), skipped: o?.skipped.map((x) => x.reason) ?? [], updated: o?.updated.length ?? 0, left: o?.meanwhile?.left ?? [], misses: o?.misses ?? [], edited: next.states.filter((s) => s.state === 'handEdited').map((s) => s.member), why: r.refusedAll ?? o?.refused ?? o?.stopped ?? '' };
    },
  };
  Object.defineProperty(set, 'editComponentProperty', { configurable: true, value: (k: string, e: { defaultValue?: unknown }) => {
    const out = real.call(set, k, e), to = k === key && (shim.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Comp[]).find((c) => c.id === e.defaultValue);
    if (to) { for (const m of set.children) show(m, to); w.during?.(); }
    return out;
  } });
  return w;
};

console.log('Prism3 switches the icon (#6953)');
{
  const w = await world();
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  const was = w.shows(), r = await w.run();
  ok(was === OLD && w.shows() === SEARCH && r.updated === 6 && !r.left.length && !r.edited.length && w.spaced() === 6, `switch/nobody's edit: all six take the new icon and the rest of the update, and none reads as edited after (${was} → ${w.shows()}; ${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited; ${r.why})`);
}
{
  const w = await world(), [a, b] = w.set.children;
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  w.during = () => { w.icon(a).opacity = 0.4; w.show(b, w.comp(MINE)); };
  const r = await w.run();
  ok(w.icon(a).opacity === 0.4 && w.icon(b).mainComponent!.name === MINE && same(r.left, [a.name, b.name]) && same(r.edited, r.left) && r.updated === 4, `switch/a person's: an icon faded, and one swapped, as Prism3 switches them, are left as they are and named (${r.updated} updated, ${r.left.length} left)`);
}

{
  // One variant doesn't follow, as where it has an icon of its own that its record holds.
  const w = await world(), [a] = w.set.children;
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  w.during = () => { w.show(a, w.comp(OLD)); };
  const r = await w.run();
  ok(!r.left.length && r.updated === 6, `switch/not followed: a variant that still shows what it did isn't read as changed (${r.updated} updated, ${r.left.length} left)`);
}

{
  // The update renames the icon's layer in the same run as it switches it, so the two reads have it under two names.
  const reads = async (then: (w: Awaited<ReturnType<typeof world>>, m: Layer) => void): Promise<string> => {
    const w = await world(), m = w.set.children[0];
    w.show(m, w.comp(OLD));
    const was = await snapshotMember(m, true), i = icon0(m);
    then(w, m); i.name = 'startIcon';
    return [...switchedIn(was, await snapshotMember(m, true), new Map([[w.key, w.comp(SEARCH).id]])).values()].join();
  };
  const icon0 = (m: Layer): Layer => deep(m).find((n) => n.name === 'leadingVisual')!;
  const got = [await reads((w, m) => w.show(m, w.comp(SEARCH))), await reads((w, m) => { w.show(m, w.comp(SEARCH)); icon0(m).opacity = 0.4; }), await reads(() => undefined)];
  ok(same(got, ['true', 'false', '']) && got[0] === 'true' && got[1] === 'false', `switch/renamed layer: on a layer renamed in the same run, a switch is Prism3's, one faded with it is somebody's, and one that didn't switch is neither (${got.map((x) => x || 'none').join(', ')})`);
}

console.log('An icon somebody chose (#6953)');
{
  const w = await world();
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(MINE).id });
  const before = (await w.check()).states.filter((s) => s.state === 'handEdited').length, r = await w.run();
  ok(before === 6 && w.shows() === MINE && w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(MINE).id && r.edited.length === 6, `chosen/kept: with Keep, all six still show the file's own icon, it is still the default, and it still reads as theirs (${w.shows()}; ${r.edited.length} edited)`);
  ok(r.updated === 6 && w.spaced() === 6 && !r.left.length && !r.misses.length, `chosen/the rest: and the rest of the update is written (${r.updated} updated, ${w.spaced()} spaced, ${r.left.length} left; ${r.misses.slice(0, 2).join('; ')})`);
  const o = await w.run({ handEdits: 'overwrite' });
  ok(w.shows() === SEARCH && !o.edited.length, `chosen/overwrite: with Overwrite they take Prism3's (${w.shows()}; ${o.edited.length} edited)`);
}
{
  const w = await world(), [a] = w.set.children;
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  w.icon(a).opacity = 0.4;
  const r = await w.run();
  ok(w.shows() === SEARCH && w.icon(a).opacity === 0.4 && r.updated === 6, `chosen/faded only: an icon somebody only faded keeps its fade, and doesn't hold the switch back (${w.shows()}; ${r.updated} updated)`);
}

// A variant the run leaves whole is switched with the rest, so what somebody chose there holds the default too (review of #6960).
for (const [how, why] of [['a layer the update moves', /rebuilds/], ['a layer added by hand', /added or removed by hand/]] as const) {
  // The icon's row in a frame of its own, which the icon can only reach by being made again.
  const wrapped = PLANS.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const c = nodes(q.root as unknown as P).find((n) => n.name === 'content')! as P & { bound?: object }; c.children = [{ ...JSON.parse(JSON.stringify(c)), name: 'row', bound: {}, children: c.children }]; return q; });
  const w = await world(false, how === 'a layer the update moves' ? wrapped : PLANS);
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(MINE).id });
  if (how === 'a layer added by hand') for (const m of w.set.children) { const f = w.shim.createFrame() as Layer; f.name = 'my badge'; (m as unknown as { appendChild(n: Node): void }).appendChild(f); }
  const r = await w.run();
  ok(r.updated === 0 && r.skipped.length === 6 && r.skipped.every((x) => why.test(x)) && w.shows() === MINE && w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(MINE).id, `chosen/${how}: all six are left whole, and still show the file's own icon (${w.shows()}; ${r.updated} updated, ${r.skipped.length} left: ${r.skipped[0]})`);
}

// Accepted as the baseline, a chosen icon agrees with its record, so only the record's own list says it is somebody's (#6969).
{
  const w = await world(), search = w.targets.find((t) => t.def === 'search-field')!, kept = (): boolean => w.shows() === MINE && w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(MINE).id;
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(MINE).id });
  const first = await w.run({ handEdits: 'accept' }), said = first.edited.length, after = kept();
  search.plans = WAS;
  const r = await w.run();
  ok(after && !said && first.updated === 6 && r.updated === 6 && kept(), `accepted/kept: an icon accepted as the baseline is still shown after the next update, which writes the rest (${w.shows()}; ${first.updated}, then ${r.updated} updated; ${r.why})`);
}

// A variant somebody made in the set themselves is never written, and the switch of the default reaches it with the rest (#6979). An earlier icon of
// Prism3's that is still the set's default is nobody's pick there, and holding the default for it would hold it for good.
for (const [what, from, shown, stays] of [['its own icon, the default', MINE, MINE, true], ['its own icon', OLD, MINE, true], ['another of Prism3\'s, picked', OLD, 'icon/copy', true], ['Prism3\'s earlier icon', 'icon/copy', 'icon/copy', false], ['the new icon', OLD, SEARCH, true]] as const) for (const handEdits of ['keep', 'overwrite'] as const) {
  const w = await world(), [a] = w.set.children as unknown as (Layer & { setSharedPluginData(n: string, k: string, v: string): void })[];
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(from).id });
  await w.record();
  w.show(a, w.comp(shown));
  for (const k of ['memberAsBuilt', 'memberStamp']) a.setSharedPluginData('prism3', k, '');
  const r = await w.run({ handEdits }), others = [...new Set(w.set.children.slice(1).map((m) => w.icon(m).mainComponent!.name))].join(), moved = w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(SEARCH).id;
  ok(w.icon(a).mainComponent!.name === (stays ? shown : SEARCH) && others === SEARCH && r.updated === 5 && r.skipped.join() === 'not built by Prism3' && moved === (!stays || shown === SEARCH), `own variant/${what}, ${handEdits} #6979: it shows ${stays ? 'what it did' : 'the new one'}, and the other five take Prism3's (${w.icon(a).mainComponent!.name}; ${others}; ${r.updated} updated, ${r.skipped.join()}; default ${moved ? 'moved' : 'held'}; ${r.why})`);
}

for (const how of ['the up to date', 'a layer added by hand'] as const) {
  // One variant's icon was swapped and accepted, which holds the default, and the others take Prism3's. The run doesn't write that one, and the check doesn't name its icon.
  const w = await world(), search = w.targets.find((t) => t.def === 'search-field')!, [a, b] = w.set.children as unknown as (Layer & { appendChild(n: Node): void; getSharedPluginData(n: string, k: string): string; setSharedPluginData(n: string, k: string, v: string): void })[];
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  w.show(a, w.comp(MINE));
  await w.run({ handEdits: 'accept' });
  const held = w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(OLD).id;
  if (how === 'the up to date') b.setSharedPluginData('prism3', 'memberStamp', b.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{4}/, '|0000'));
  else { const f = w.shim.createFrame() as Layer; f.name = 'my badge'; a.appendChild(f); search.plans = WAS; }
  const named = (await w.check()).handEdits.some((h) => h.path.endsWith('/leadingVisual')), r = await w.run();
  ok(held && !named && r.updated === (how === 'the up to date' ? 1 : 5) && w.icon(a).mainComponent!.name === MINE, `accepted/${how}: a variant the run doesn't write keeps the icon accepted on it (${w.icon(a).mainComponent!.name}; ${r.updated} updated; ${r.why})`);
}

// #6979, #7098: with no record, nothing can say whose the icon on a variant is, so one this run keeps or skips holds the default as a chosen one does.
for (const [how, choices, one] of [['kept', { handEdits: 'accept' }, false], ['skipped', { noBaseline: 'skip' }, false], ['one kept', { handEdits: 'accept' }, true], ['one skipped', { noBaseline: 'skip' }, true]] as [string, UpdateChoices, boolean][]) {
  const w = await world(), bare = (one ? w.set.children.slice(0, 1) : w.set.children) as unknown as { setSharedPluginData(n: string, k: string, v: string): void }[];
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(MINE).id });
  await w.record();
  for (const m of bare) m.setSharedPluginData('prism3', 'memberAsBuilt', '');
  const r = await w.run(choices), shown = (l: readonly unknown[]): string => [...new Set(l.map((m) => w.icon(m as Layer).mainComponent!.name))].join(), rest = shown(w.set.children.filter((m) => !(bare as unknown[]).includes(m)));
  ok(shown(bare) === MINE && rest === (one ? SEARCH : '') && r.updated === (choices.handEdits ? 6 : 6 - bare.length), `no record/${how} #6979: a variant with no record keeps the icon it shows, and the recorded ones take Prism3's (${shown(bare)}; ${rest || 'none recorded'}; ${r.updated} updated, ${r.skipped.length} left; ${r.why})`);
}
// One the plan no longer has is kept, marked deprecated, and never written, so no choice is made for it and none could let the default go.
for (const [how, choices] of [['Keep', { handEdits: 'keep' }], ['accept', { handEdits: 'accept' }], ['skip', { noBaseline: 'skip' }], ['where not checked', { handEdits: 'keep', noBaseline: 'update' }], ['overwrite', { handEdits: 'overwrite' }]] as [string, UpdateChoices][]) {
  const w = await world(), retired = w.set.children[0] as unknown as Layer & { setSharedPluginData(n: string, k: string, v: string): void };
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  retired.setSharedPluginData('prism3', 'memberAsBuilt', '');
  const search = w.targets.find((t) => t.def === 'search-field')!;
  search.plans = PLANS.filter((p) => planComponentName(p) !== retired.name);
  const r = await w.run(choices), at = w.set.componentPropertyDefinitions[w.key].defaultValue;
  ok(search.plans.length === 5 && w.set.children.length === 6 && r.updated === 5 && at === w.comp(SEARCH).id && w.set.children.slice(1).every((m) => w.icon(m).mainComponent!.name === SEARCH), `no record/retired, ${how} #6979: a variant the plan no longer has doesn't hold the default (${at === w.comp(SEARCH).id ? 'moved' : 'held'}; ${r.updated} updated; ${r.why})`);
}
{
  const w = await world();
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  for (const m of w.set.children) (m as unknown as { setSharedPluginData(n: string, k: string, v: string): void }).setSharedPluginData('prism3', 'memberAsBuilt', '');
  const r = await w.run({ handEdits: 'overwrite' });
  ok(w.shows() === SEARCH && r.updated === 6, `no record/replaced: with Overwrite it takes Prism3's (${w.shows()}; ${r.updated} updated)`);
}

{
  // The brand's own search icon, and after it in the file another of that name, as on a backup page. Nothing says which one is meant.
  const w = await world(), theirs = w.comp(SEARCH), own: Comp = { ...theirs, id: 'OWN:1', key: 'own' } as Comp, find = w.shim.root.findAllWithCriteria;
  w.shim.root = { ...w.shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.includes('COMPONENT') ? [own, ...find(c)] : find(c)) };
  w.set.editComponentProperty(w.key, { defaultValue: own.id });
  await w.record();
  const before = w.set.children.every((m) => w.icon(m).mainComponent!.id === own.id), r = await w.run();
  ok(before && w.set.children.every((m) => w.icon(m).mainComponent!.id === own.id) && w.set.componentPropertyDefinitions[w.key].defaultValue === own.id && r.updated === 6 && w.spaced() === 6, `twice/kept: with two icons of the name in the file, the one the set shows stays, as its default does (${w.icon(w.set.children[0]).mainComponent!.id}; ${r.updated} updated, ${r.left.length} left; ${r.why})`);
  const said = r.lines.split('\n').filter((l) => l.includes(`more than one component called "${SEARCH}"`));
  ok(said.length === 1 && said[0].startsWith('search-field: ') && !(await (await world()).run()).lines.includes('more than one'), `twice/named: the result says so once, by name, and says nothing where there is one (${said[0] ?? 'nothing'})`);
}

console.log('An icon somebody renamed (#6953)');
for (const how of ['renamed', 'still there', 'Prism3\'s', 'another core name'] as const) {
  const w = await world(), called = how === 'another core name' ? 'icon/copy' : OLD, old = w.comp(OLD);
  // The document, for the one question asked of it: which names it holds.
  const names = how === 'still there' ? [OLD, SEARCH] : [called];
  const at: Comp = { ...old, name: called, type: 'COMPONENT', parent: { type: 'PAGE', name: 'Icons', parent: { type: 'DOCUMENT', findAllWithCriteria: () => names.map((name) => ({ name })) } }, getSharedPluginData: (_ns, k) => (how === 'Prism3\'s' && k === 'memberStamp' ? 'icon|0123456789abcdef|1' : '') };
  // Renamed, nothing about the layer changes but the name of what it shows.
  for (const m of w.set.children) w.icon(m).mainComponent = at;
  const edited = (await w.check()).states.filter((s) => s.state === 'handEdited').length;
  if (how === 'renamed') ok(edited === 0, `renamed/not an edit: with no icon by the old name, the six that show the renamed one aren't read as edited (${edited})`);
  else ok(edited === 6, `renamed/not a rename: ${how === 'still there' ? 'with the old name still in the file' : how === 'another core name' ? 'where it is called what Prism3 calls another of its icons' : 'where the other icon is one Prism3 made'}, they were swapped, and read as edited (${edited})`);
}
{
  // The whole of it in one run: the file's own search icon is renamed, then Icon and Search field are updated together.
  const w = await world(true), doc = { type: 'DOCUMENT', findAllWithCriteria: () => w.host.root.findAllWithCriteria({ types: ['COMPONENT'] }) };
  w.comps.splice(w.comps.indexOf(SEARCH), 1);
  // It keeps its id, so it is still the default. The stand-in gives an id by name.
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  const old = Object.assign(w.comp(OLD), { parent: { type: 'PAGE', name: 'Icons', parent: doc } });
  for (const m of w.set.children) { w.icon(m).mainComponent = old; delete w.icon(m).clipsContent; }
  const said = previewVerdict(await previewUpdate(w.host, w.targets)).lines.join('\n'), names = (l: string): boolean => l.includes(`"${OLD}"`) && l.includes(`"${SEARCH}"`) && l.includes('6 variants') && l.includes(w.set.children[0].name);
  const absent = !w.comp(SEARCH), r = await w.run();
  // Swapped for one of their own, with the original deleted, reads the same. So neither is replaced without a word.
  ok(names(said) && /To keep it, call it/.test(said), 'renamed/named before: the check names the icon, what replaces it and the variants, and how to keep it');
  ok(names(r.lines) && /restore the version saved first/.test(r.lines), 'renamed/named after: and so does the result');
  ok(absent && !!w.comp(SEARCH) && w.shows() === SEARCH && r.updated === 6 && !r.left.length && !r.edited.length && w.spaced() === 6, `renamed/one run: Icon is drawn and all six Search fields take it, with the rest of the update and nothing read as edited (${w.shows()}; ${r.updated} updated, ${r.left.length} left, ${r.edited.length} edited; ${r.why})`);
}
{
  // Renamed and changed as well is an edit: the color or the words of a text in it, or anything set on it that Figma's list leaves out.
  const w = await world(), m = w.set.children[0], at = { ...w.comp(OLD), name: OLD, parent: { type: 'PAGE', name: 'Icons', parent: { type: 'DOCUMENT', findAllWithCriteria: () => [{ name: OLD }] } } };
  w.icon(m).mainComponent = at;
  const snap = await snapshotMember(m), [path, n] = [...nodesByPath(snap)].find(([p]) => p.endsWith('/leadingVisual'))!, stored = readBaseline(m)!, now = baselineOf(snap);
  const reads = (k?: 'ink' | 'words' | 'held'): boolean => renamedByHand(k ? { ...stored, [k]: { [path]: 'was' } } as Baseline : stored, k ? { ...now, [k]: { [path]: 'is' } } as Baseline : now, path, n, SEARCH);
  ok(reads() && !reads('ink') && !reads('words') && !reads('held'), `renamed/and changed: a renamed icon that was also recolored, retyped or given a value isn't passed over (${[reads(), reads('ink'), reads('words'), reads('held')].join()})`);
}
{
  // Faded and accepted, then its component renamed: the fade is still theirs.
  const w = await world(), [a] = w.set.children, search = w.targets.find((t) => t.def === 'search-field')!, faded = w.icon(a);
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(SEARCH).id });
  await w.record();
  faded.opacity = 0.4;
  await w.run({ handEdits: 'accept' });
  const at = { ...w.comp(OLD), clipsContent: true, visible: true, opacity: 1, parent: { type: 'PAGE', name: 'Icons', parent: { type: 'DOCUMENT', findAllWithCriteria: () => [{ name: OLD }] } }, getSharedPluginData: () => '' };
  for (const m of w.set.children) w.icon(m).mainComponent = at;
  search.plans = WAS;
  const s = await w.check(), named = s.handEdits.filter((h) => h.path.endsWith('/leadingVisual')).map((h) => h.member);
  ok(same(named, [a.name]), `renamed/and accepted: a fade accepted before the icon was renamed is still named and kept, on that variant alone (${named.length})`);
}

console.log('An icon somebody chose on a size the brand turned off (#7225)');
for (const how of ['swapped', 'only faded'] as const) {
  const w = await world(), t = w.targets.find((x) => x.def === 'search-field')!, size = /size=(\w+)/.exec(w.set.children[0].name)![1], of = (n: { name: string }): boolean => n.name.includes(`size=${size}`);
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  const a = w.set.children.find(of)!, icon = w.icon(a);
  if (how === 'swapped') w.show(a, w.comp(MINE)); else icon.opacity = 0.4;
  t.plans = PLANS.filter((p) => !of({ name: planComponentName(p) }));
  (t as { sizes?: unknown }).sizes = { off: new Map(PLANS.filter((p) => of({ name: planComponentName(p) })).map((p) => [coordKey(planComponentName(p))!, p])) };
  const r = await w.run(), rest = [...new Set(w.set.children.filter((m) => !of(m)).map((m) => w.icon(m).mainComponent!.name))].join(), size0 = w.set.children.filter(of).length;
  ok(r.updated === 6 - size0 && size0 > 0 && rest === SEARCH && icon.mainComponent!.name === (how === 'swapped' ? MINE : SEARCH), `turned off/${how} #7225: ${how === 'swapped' ? 'their icon stays there' : 'the new icon goes in there too'}, and the sizes that are on take Prism3's (${icon.mainComponent!.name}; ${rest}; ${r.updated} updated, ${size0} off; ${r.why})`);
}
{
  // Prism3 moves the icon twice. The first switch reaches the faded variant too, and its record still names the icon before it.
  const w = await world(), t = w.targets.find((x) => x.def === 'search-field')!, size = /size=(\w+)/.exec(w.set.children[0].name)![1], of = (n: { name: string }): boolean => n.name.includes(`size=${size}`);
  const planned = (to?: string): AnatomyPlan[] => PLANS.filter((p) => !of({ name: planComponentName(p) })).map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; if (to) for (const n of nodes(q.root as unknown as P)) if (n.swapTarget === SEARCH) n.swapTarget = to; return q; });
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  const a = w.icon(w.set.children.find(of)!);
  a.opacity = 0.4;
  (t as { sizes?: unknown }).sizes = { off: new Map(PLANS.filter((p) => of({ name: planComponentName(p) })).map((p) => [coordKey(planComponentName(p))!, p])) };
  t.plans = planned();
  await w.run();
  const first = a.mainComponent!.name;
  t.plans = planned('icon/copy');
  const r = await w.run(), starts = w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp('icon/copy').id;
  ok(first === SEARCH && starts && w.shows() === 'icon/copy', `turned off/switched twice #7225: an icon Prism3 switched itself on a faded variant isn't taken for somebody's, and the set goes on to the next one (${first} → ${w.shows()}; the start moved: ${starts}; ${r.why})`);
}
{
  const w = await world(), t = w.targets.find((x) => x.def === 'search-field')!, size = /size=(\w+)/.exec(w.set.children[0].name)![1], of = (n: { name: string }): boolean => n.name.includes(`size=${size}`);
  w.set.editComponentProperty(w.key, { defaultValue: w.comp(OLD).id });
  await w.record();
  w.show(w.set.children.find(of)!, w.comp(MINE));
  t.plans = PLANS.filter((p) => !of({ name: planComponentName(p) }));
  (t as { sizes?: unknown }).sizes = { off: new Map(PLANS.filter((p) => of({ name: planComponentName(p) })).map((p) => [coordKey(planComponentName(p))!, p])) };
  const r = await w.run({ handEdits: 'overwrite' });
  ok(w.set.componentPropertyDefinitions[w.key].defaultValue === w.comp(SEARCH).id && w.shows() === SEARCH, `turned off/swapped, Use Prism3's #7225: the set starts with Prism3's icon (${w.shows()}; ${r.why})`);
}

console.log("A library's icon, where the file holds one of the same name (#7061, owner decision A)");
{
  // The library's `icon/search` and the file's have one name. What tells them apart is the component each variant shows, read here by its id.
  const LINE = (on: string): string => `search-field: your library's "${SEARCH}" stays ${on}. This file has a component of the same name, which wasn't put in.`, START = 'as the icon the set starts with';
  const libWorld = async (on: 'all' | 'one' | 'start', name = SEARCH) => {
    const w = await world(), lib = { id: 'LIB:search', key: 'library key', name, type: 'COMPONENT', remote: true, parent: null, children: [], getSharedPluginData: () => '' } as unknown as Comp;
    (w.host as unknown as { getNodeByIdAsync(id: string): Promise<unknown> }).getNodeByIdAsync = async (id) => (id === lib.id ? lib : null);
    if (on !== 'one') w.set.editComponentProperty(w.key, { defaultValue: lib.id });
    for (const [k, m] of w.set.children.entries()) w.show(m, on === 'all' || (on === 'one' && k === 0) ? lib : w.comp(SEARCH));
    await w.record();
    const ids = (): string => [...new Set(w.set.children.map((m) => w.icon(m).mainComponent!.id))].join(), starts = (): unknown => w.set.componentPropertyDefinitions[w.key].defaultValue;
    const again = (): void => { const t = w.targets.find((x) => x.def === 'search-field')!; t.plans = t.plans === WAS ? PLANS : WAS; };
    return { ...w, w, lib, ids, starts, again };
  };
  for (const how of ['untouched', 'one faded', 'no record, kept'] as const) {
    const x = await libWorld('all'), [a] = x.set.children;
    if (how === 'one faded') x.icon(a).opacity = 0.4;
    if (how === 'no record, kept') for (const m of x.set.children) (m as unknown as { setSharedPluginData(a: string, b: string, c: string): void }).setSharedPluginData('prism3', 'memberAsBuilt', '');
    const before = (await x.check()).states.filter((s) => s.state === 'handEdited').length, said: string[] = [], kept: boolean[] = [];
    for (const turn of [0, 1]) {
      if (turn) x.again();
      const r = await x.w.run(how === 'no record, kept' && !turn ? { noBaseline: 'accept' } : { handEdits: 'keep' });
      said.push(r.lines); kept.push(x.ids() === x.lib.id && x.starts() === x.lib.id && r.updated === 6 && !r.left.length && !r.misses.length);
    }
    ok(before === (how === 'one faded' ? 1 : 0) && kept.every(Boolean), `library/${how}, Keep mine: every variant still shows the library's icon, the set still starts with it, and the rest is written, twice (${kept.join()}; ${x.ids()}; ${String(x.starts())})`);
    ok(said.every((l) => l.includes(LINE(`on 6 variants and ${START}`))), `library/${how}, named: the result names it both times (${said.map((l) => l.split('\n').find((z) => z.includes('library')) ?? 'not named').join(' | ')})`);
  }
  for (const choice of [{ handEdits: 'overwrite' }, { handEdits: 'keep', noBaseline: 'update' }] as UpdateChoices[]) {
    const x = await libWorld('all');
    if (choice.noBaseline) for (const m of x.set.children) (m as unknown as { setSharedPluginData(a: string, b: string, c: string): void }).setSharedPluginData('prism3', 'memberAsBuilt', '');
    const r = await x.w.run(choice), own = x.comp(SEARCH).id;
    ok(x.ids() === own && x.starts() === own && r.updated === 6 && !r.lines.includes('library'), `library/${choice.noBaseline ? 'no record' : 'untouched'}, Use Prism3's: the file's goes in, on every variant and as the one the set starts with (${x.ids()}; ${String(x.starts())})`);
  }
  {
    const x = await libWorld('one'), [a, ...rest] = x.set.children, own = x.comp(SEARCH).id, r = await x.w.run();
    ok(x.icon(a).mainComponent!.id === x.lib.id && rest.every((m) => x.icon(m).mainComponent!.id === own) && x.starts() === own && r.lines.includes(LINE('on 1 variant')), `library/one variant #7061: it stays on that one alone, and is named (${x.ids()}; ${r.lines.split('\n').find((z) => z.includes('library')) ?? 'not named'})`);
  }
  {
    const x = await libWorld('start'), own = x.comp(SEARCH).id, r = await x.w.run();
    ok(x.starts() === x.lib.id && x.ids() === own && r.lines.includes(LINE(START)), `library/start alone: where no variant shows it, the set still starts with it, and that is named (${String(x.starts())}; ${r.lines.split('\n').find((z) => z.includes('library')) ?? 'not named'})`);
  }
  for (const choice of ['keep', 'overwrite'] as const) {
    // An icon a part is made of, and no swap property picks: Tag's close.
    const CLOSE = 'icon/close', now = figmaAnatomySet(componentDefs.find((d) => d.id === 'tag')!, { swapTarget: SWAP_TARGET }).filter((p) => nodes(p.root as unknown as P).some((n) => n.nestTarget === CLOSE)).slice(0, 3);
    const was = now.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.root as unknown as P).bound = { ...(q.root as unknown as P).bound, itemSpacing: 'space/0' }; return q; });
    const page: Page = { children: [] }, every = [...now, ...was];
    const shim = makeShim({
      vars: [...new Set([...every.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(every.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(every.flatMap((p) => planEffectStyles(p.root)))],
      comps: [...new Set([SWAP_TARGET, ...every.flatMap((p) => nodes(p.root as unknown as P).flatMap((n) => [n.swapTarget, n.nestTarget]))])].filter((c): c is string => !!c), page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: figmaInstances(page),
    }) as any;
    await applyComponentPlan(was, shim);
    const host = { ...shim, saveVersionHistoryAsync: async () => undefined, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
    const set = page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as SetNode, targets: UpdateTarget[] = [{ def: 'tag', plans: now }], lib = { id: 'LIB:close', key: 'library key', name: CLOSE, type: 'COMPONENT', remote: true, visible: true, opacity: 1 } as unknown as Comp;
    const glyph = (m: Layer): Layer => deep(m).find((n) => n.type === 'INSTANCE' && n.mainComponent?.name === CLOSE)!;
    for (const m of set.children) { glyph(m).mainComponent = lib; await writeBaseline(m); }
    const r = await applyUpdate(host, shim, targets, previewHashOf(await previewUpdate(host, targets)), { chunk: 1, choices: { handEdits: choice } }), o = r.outcomes[0]!, kept = set.children.filter((m) => glyph(m).mainComponent!.id === lib.id).length, says = applyVerdict(r).lines.join('\n').includes(`your library's "${CLOSE}" stays on 3 variants. `);
    ok(o.updated.length === 3 && kept === (choice === 'keep' ? 3 : 0) && says === (choice === 'keep'), `library/a part's own icon, ${choice} #7061: ${choice === 'keep' ? 'it stays on every variant, and is named' : "the file's goes in"} (${kept} of 3 kept, ${o.updated.length} updated, named: ${says}; ${r.refusedAll ?? o.refused ?? o.stopped ?? ''})`);
  }
  {
    const x = await libWorld('start'), own = x.comp(SEARCH).id, r = await x.w.run({ handEdits: 'overwrite' });
    ok(x.starts() === own && x.ids() === own && !r.lines.includes('library'), `library/start alone, Use Prism3's: the set starts with the file's (${String(x.starts())})`);
  }
  {
    const x = await libWorld('all');
    (x.lib as { remote?: boolean }).remote = false;
    await x.w.run();
    ok(x.ids() === x.comp(SEARCH).id, `library/not a library's: a second component that isn't from a library is replaced, as before (${x.ids()})`);
  }
  // Prism3 has renamed its own icon since: the record and the library hold the old name, and the plan the new one.
  const NOW = (name: string, on: string): string => `search-field: your library's "${name}" stays ${on}. Prism3's is now called "${SEARCH}", and wasn't put in.`, FIND = 'icon/find';
  for (const how of ['untouched', 'one faded'] as const) {
    const x = await libWorld('all', FIND), said: string[] = [], kept: boolean[] = [];
    if (how === 'one faded') x.icon(x.set.children[0]).opacity = 0.4;
    for (const turn of [0, 1]) {
      if (turn) x.again();
      const r = await x.w.run({ handEdits: 'keep' });
      said.push(r.lines); kept.push(x.ids() === x.lib.id && x.starts() === x.lib.id && r.updated === 6);
    }
    ok(kept.every(Boolean) && said.every((l) => l.includes(NOW(FIND, `on 6 variants and ${START}`))), `library/Prism3's renamed, ${how} #7061: the library's stays on every variant and as the start, and is named by its own name, twice (${kept.join()}; ${said.map((l) => l.split('\n').find((z) => z.includes('library')) ?? 'not named').join(' | ')})`);
  }
  {
    const x = await libWorld('all', FIND), r = await x.w.run({ handEdits: 'overwrite' }), own = x.comp(SEARCH).id;
    ok(x.ids() === own && x.starts() === own && !r.lines.includes('library'), `library/Prism3's renamed, Use Prism3's: the file's goes in (${x.ids()}; ${String(x.starts())})`);
  }
  {
    const x = await libWorld('start', FIND), r = await x.w.run();
    ok(x.starts() === x.lib.id && r.lines.includes(NOW(FIND, START)), `library/Prism3's renamed, start alone: it stays, and is named (${String(x.starts())})`);
  }
  for (const how of ['edited', 'accepted', 'no record'] as const) {
    // One somebody swapped in, listed as their edit or kept by their own choice: Prism3 renamed nothing.
    const x = await libWorld('start', FIND);
    x.set.editComponentProperty(x.key, { defaultValue: x.comp(SEARCH).id });
    await x.w.record();
    x.set.editComponentProperty(x.key, { defaultValue: x.lib.id });
    for (const m of x.set.children) {
      x.show(m, x.lib);
      if (how === 'no record') (m as unknown as { setSharedPluginData(a: string, b: string, c: string): void }).setSharedPluginData('prism3', 'memberAsBuilt', '');
    }
    if (how === 'accepted') { await x.w.run({ handEdits: 'accept' }); x.again(); }
    const r = await x.w.run(how === 'no record' ? { noBaseline: 'accept' } : { handEdits: 'keep' });
    ok(x.ids() === x.lib.id && x.starts() === x.lib.id && !r.lines.includes('is now called'), `library/swapped in, ${how}: it stays, and the result doesn't say Prism3 renamed its own (${x.ids()}; ${String(x.starts())})`);
  }
  for (const how of ['gone', 'throws', 'shown'] as const) {
    const x = await libWorld('start'), own = x.comp(SEARCH).id;
    (x.w.host as unknown as { getNodeByIdAsync(id: string): Promise<unknown> }).getNodeByIdAsync = async () => { if (how === 'throws') throw new Error('no such node'); return null; };
    if (how === 'shown') { const old = x.comp(OLD); x.set.editComponentProperty(x.key, { defaultValue: old.id }); await x.w.record(); }
    const r = await x.w.run(), says = r.lines.includes(`search-field: the icon this set started with couldn't be found, and no variant shows it. The set now starts with Prism3's "${SEARCH}".`);
    ok(x.starts() === own && says === (how !== 'shown'), `library/start not found, ${how}: the set starts with the file's, ${how === 'shown' ? "and nothing is said of one a variant shows" : 'and the result says so'} (${String(x.starts())}, ${says})`);
  }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
