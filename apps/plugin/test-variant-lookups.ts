/**
 * A BUILD FINDS A VARIANT WHERE IT LAST WAS (#6121), and never takes another for it.
 *
 *   npx tsx apps/plugin/test-variant-lookups.ts
 *
 * THE CAPS. Every layer is wrapped, so each name the executor or the stand-in reads is counted. The caps are typed from what
 * Button read before and after: 1,198,887 and 245,387. A lookup from the top of the set each time is about a million on its own.
 *
 * THE EDITS. A person renames, moves, copies, replaces or deletes a variant while the build has handed Figma back. EXPECTED is
 * typed: which node has the link, which has none, and what the result says. ACTUAL is the nodes. A set is built, its links are
 * taken off, and a second build puts them back one variant at a time, so every lookup of a variant goes through the set.
 *
 * Mutations, each in `src/write-components.ts`, and what fails by name:
 *   `liveMember` a `find` over the names again              → `cap/button`
 *   `nestOf` a `resolveNestMember` every time               → `cap/nested`
 *   `compNames` read again for the count                    → `cap/components`
 *   `stillAt` without its id                                → `variant/copy in its place`, `nested/copy in its place`
 *   `stillAt` without its name                              → `variant/name passed on`, `nested/names swapped`, `nested/renamed`
 *   the kept id dropped from `liveMember`'s full read       → `variant/copy above it`
 */
import './fast-yield';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Layer = Node & { id: string; name: string; type: string; children: Layer[]; parent: Layer | null; componentPropertyReferences?: Record<string, string> | null; mainComponent?: { id?: string; name?: string } };
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const each = (n: Layer, f: (l: Layer) => void): void => { f(n); for (const c of n.children ?? []) each(c, f); };
const all = (n: Layer, hit: (l: Layer) => boolean): Layer[] => { const out: Layer[] = []; each(n, (l) => { if (hit(l)) out.push(l); }); return out; };

/** A file for `sets`, its names counted while `counts.on`. */
const file = (sets: readonly AnatomyPlan[][], comps: string[] = []) => {
  const plans = sets.flat(), page: Page = { children: [] }, counts = { on: false, names: 0, listed: 0 };
  const counted = (n: Node): Node => new Proxy(n, { get(t, k, r) { if (counts.on && k === 'name') counts.names++; return Reflect.get(t, k, r) as unknown; } });
  const shim = makeShim({
    vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [SWAP_TARGET, ...comps], page, liveRoot: true, liveSets: true, liveComponents: true, identities: true, wrapNode: counted,
  });
  const search = (c: { types: string[] }): unknown[] => (shim.root as unknown as { findAllWithCriteria(q: unknown): object[] }).findAllWithCriteria(c)
    // A component a search lists is the stand-in's own record of it: its name is counted apart from the layers'.
    .map((x) => ('getSharedPluginData' in x ? x : new Proxy(x, { get(t, k, r) { if (counts.on && k === 'name') counts.listed++; return Reflect.get(t, k, r) as unknown; } })));
  const api = { ...(shim as object), root: { ...(shim.root as object), findAllWithCriteria: search } };
  /** One build, handing Figma back after every variant; `edit` lands after the `after`th of `phase`. */
  const build = async (p: readonly AnatomyPlan[], at?: { phase: 'build' | 'wire'; after: number; edit: () => void }) => {
    let here = '', landed = false;
    const r = await applyComponentPlan(p as AnatomyPlan[], api as never, at ? {
      chunk: 1, onProgress: (x) => { here = `${x.phase} ${x.done}`; },
      yieldTo: async () => { if (!landed && here === `${at.phase} ${at.after}`) { landed = true; at.edit(); } },
    } : {});
    if (at && !landed) throw new Error(`premise: the build never handed back at ${at.phase} ${at.after}`);
    return r;
  };
  const set = (name: string): Layer => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name) as unknown as Layer;
  return { page, counts, build, set };
};
/** What a person's copy of a layer is: the same in every way but whose it is. `links` false: they took its links off. */
let copies = 0;
const copyOf = (n: Layer, links: boolean): Layer => {
  const id = `copy:${++copies}`;
  const c: Layer = Object.create(n, { id: { value: id, enumerable: true }, name: { value: n.name, writable: true, enumerable: true }, parent: { value: n.parent, writable: true } }) as Layer;
  let refs = links ? { ...(n.componentPropertyReferences ?? {}) } : {};
  const kids = (n.children ?? []).map((k) => { const x = copyOf(k, links); x.parent = c; return x; });
  Object.defineProperties(c, {
    children: { value: kids, writable: true },
    componentPropertyReferences: { get: () => refs, set: (v: Record<string, string>) => { refs = { ...v }; } },
    findOne: { value: (hit: (l: Layer) => boolean) => kids.flatMap((k) => all(k, () => true)).find(hit) ?? null },
    findAll: { value: (hit?: (l: Layer) => boolean) => kids.flatMap((k) => all(k, () => true)).filter(hit ?? (() => true)) },
  });
  return c;
};


console.log('What a large set reads (#6121)');
{
  const button = plansOf('button'), f = file([button]);
  f.counts.on = true;
  await f.build(button);
  f.counts.on = false;
  const n = f.set('button').children.length;
  ok(n === 576 && f.counts.names > 0 && f.counts.names < 400_000, `#6121 cap/button: Button's ${n} variants read under 400,000 layer names in a build (${f.counts.names.toLocaleString('en-US')})`);
}
{
  // Every one of Avatar's 30 variants nests one Badge.
  const avatar = plansOf('avatar'), badge = plansOf('badge'), f = file([avatar, badge], ['icon/person', 'icon/organization', ...Array.from({ length: 300 }, (_, i) => `mine ${i}`)]);
  await f.build(badge);
  const held = f.set('badge').children, listed = 303 + held.length;
  let badgeNames = 0;
  // The names the build reads off Badge's variants; the stand-in reads them too, for its own answers.
  for (let i = 0; i < held.length; i++) held[i] = new Proxy(held[i], { get(t, k, r) { if (f.counts.on && k === 'name' && !new Error().stack!.split('\n').slice(2, 5).join().includes('component-shim')) badgeNames++; return Reflect.get(t, k, r) as unknown; } });
  f.counts.on = true;
  const r = await f.build(avatar);
  f.counts.on = false;
  const nested = all(f.set('avatar'), (l) => l.type === 'INSTANCE' && held.some((h) => h.id === l.mainComponent?.id)).length;
  ok(nested === 30 && !r.misses.length, `premise: all 30 hold a Badge (${nested}; ${r.misses.length} misses)`);
  ok(f.counts.listed === listed, `cap/components: each of the file's ${listed} components has its name read once a build (${f.counts.listed})`);
  ok(badgeNames > 0 && badgeNames < 10 * held.length, `cap/nested: Badge's ${held.length} variants are searched once, not once for each of the 30 (${badgeNames} names, under ${10 * held.length})`);
}

console.log('A variant changed while the build puts its links back (#6121)');
/** Tag's first ten variants with their label links taken off, built again; `edit` lands once the sixth is linked. */
const relink = async (edit: (set: Layer, v: Layer[], f: ReturnType<typeof file>) => void) => {
  const tag = plansOf('tag').slice(0, 10), f = file([tag], ['focus-ring', 'icon/check', 'icon/close']);
  await f.build(tag);
  const set = f.set('tag'), v = [...set.children];
  const link = label(v[0]).componentPropertyReferences!.characters;
  for (const m of v) label(m).componentPropertyReferences = {};
  const r = await f.build(tag, { phase: 'wire', after: 6, edit: () => edit(set, v, f) });
  return { set, v, link, names: tag.map(planComponentName), misses: r.misses.filter((m) => !m.includes('ALREADY PRESENT')), linked: (m: Layer): boolean => label(m).componentPropertyReferences?.characters === link };
};
const label = (m: Layer): Layer => all(m, (l) => l.type === 'TEXT' && l.name === 'label')[0];
const drop = (set: Layer, m: Layer): void => { set.children.splice(set.children.indexOf(m), 1); m.parent = null; };
const unlink = (m: Layer): void => { label(m).componentPropertyReferences = {}; };
const said = (misses: readonly string[]): string => misses.join(' | ') || 'nothing missed';
{
  const w = await relink(() => {});
  ok(w.v.every(w.linked) && !w.misses.length, `variant/control: with nobody editing, all ten labels are linked again (${said(w.misses)})`);
}
{
  const w = await relink((set, v) => { set.children.reverse(); void v; });
  ok(w.v.every(w.linked) && !w.misses.length, `variant/moved: the order turned round, each label is linked on its own variant (${said(w.misses)})`);
}
{
  const w = await relink((set, v) => { drop(set, v[1]); drop(set, v[8]); });
  ok(w.v.every((m, i) => i === 8 || w.linked(m)) && w.misses.every((m) => m.includes(w.names[1]) || m.includes(w.names[8])),
    `variant/deleted: two gone, the other eight are linked, and nothing is said of them (${said(w.misses)})`);
}
{
  const w = await relink((_set, v) => { v[2].name = 'mine'; });
  ok(w.v.every(w.linked) && w.misses.every((m) => m.includes(w.names[2])), `variant/renamed: the others are linked, and only the renamed one can be named (${said(w.misses)})`);
}
{
  // The third, linked already, is renamed and unlinked by a person, and the eighth, not reached yet, is given its name.
  const w = await relink((_set, v) => { const a = v[2].name; v[2].name = 'mine'; unlink(v[2]); v[7].name = a; });
  ok(w.v.every((m, i) => w.linked(m) === (i !== 2)), `variant/name passed on: the variant that has the name now is linked, and the one that had it stays as the person left it (${said(w.misses)})`);
}
{
  // The copy lands where its original was last found: the one above them is deleted. The original is the next to be looked up.
  let c!: Layer;
  const w = await relink((set, v) => { c = copyOf(v[7], false); set.children.splice(8, 0, c); drop(set, v[6]); if (set.children[7] !== c) throw new Error('premise: the copy is where its original was'); });
  ok(!label(c).componentPropertyReferences?.characters && w.linked(w.v[7]) && w.misses.every((m) => m.includes(w.names[6])), `variant/copy in its place: nothing is written on the copy, and its original is linked (${said(w.misses)})`);
}
{
  // Above the original, and the original is no longer where it was, so every name is read again and two of them match.
  let c!: Layer;
  const w = await relink((set, v) => { c = copyOf(v[2], false); set.children.splice(0, 0, c); });
  ok(!label(c).componentPropertyReferences?.characters && w.v.every(w.linked) && !w.misses.length, `variant/copy above it: the one this build linked is still the one it reads (${said(w.misses)})`);
}
{
  // What Figma does as well as people (#1473): the variant's place and name are kept and the layer behind them is new.
  let c!: Layer;
  const w = await relink((set, v) => { c = copyOf(v[2], false); set.children[2] = c; v[2].parent = null; });
  ok(w.linked(c) && !w.misses.length, `variant/replaced: the new one is found and linked (${said(w.misses)})`);
}

console.log('A nested component changed while the build is using it (#6121)');
/** Tab item over a Badge set; `edit` lands once ten of the 30 are drawn. Answers which layer each later one's Badge is made from. */
const nest = async (edit: (set: Layer, x: Layer, other: Layer, f: ReturnType<typeof file>) => void) => {
  const tab = plansOf('tab-item'), badge = plansOf('badge'), f = file([tab, badge], ['focus-ring']);
  await f.build(badge);
  const set = f.set('badge'), X = 'type=count, style=contained, size=medium, emphasis=bold, tone=neutral';
  const x = set.children.find((m) => same(m.name, X))!, other = set.children.find((m) => m !== x)!;
  if (set.children.indexOf(x) < 1) throw new Error('premise: a variant stands before the nested one');
  const ids = new Set(set.children.map((m) => m.id));
  const r = await f.build(tab, { phase: 'build', after: 10, edit: () => edit(set, x, other, f) });
  for (const m of set.children) ids.add(m.id);
  const mains = f.set('tab-item').children.map((m) => all(m, (l) => l.type === 'INSTANCE' && ids.has(String(l.mainComponent?.id))).map((l) => l.mainComponent!.id).join() || 'none');
  return { x, other, first: mains.slice(0, 10), later: [...new Set(mains.slice(10))], misses: r.misses };
};
const same = (a: string, b: string): boolean => a.split(', ').sort().join() === b.split(', ').sort().join();
{
  const w = await nest(() => {});
  ok(w.first.every((m) => m === w.x.id) && w.later.join() === w.x.id && !w.misses.length, `nested/control: with nobody editing, every Badge is made from the same variant (${w.later.join()}; ${said(w.misses)})`);
}
{
  const w = await nest((set) => { set.children.reverse(); });
  ok(w.later.join() === w.x.id && !w.misses.length, `nested/moved: moved within its set, it is still the one used (${w.later.join()})`);
}
for (const [what, edit] of [
  ['renamed', (_s: Layer, x: Layer) => { x.name = 'mine'; }],
  ['deleted', (s: Layer, x: Layer) => { drop(s, x); }],
  ['moved out', (s: Layer, x: Layer, _o: Layer, f: ReturnType<typeof file>) => { drop(s, x); f.page.children.push(x); }],
  ['set renamed', (s: Layer) => { s.name = 'mine'; }],
] as const) {
  const w = await nest(edit);
  ok(w.first.every((m) => m === w.x.id) && w.later.join() === 'none' && w.misses.length >= 20, `nested/${what}: the rest get no Badge and each says so, and none is made from another variant (${w.later.join()}; ${w.misses.length} misses)`);
}
{
  const w = await nest((_s, x, other) => { const a = x.name; x.name = other.name; other.name = a; });
  ok(w.later.join() === w.other.id && !w.misses.length, `nested/names swapped: the one that has the name now is used (${w.later.join()})`);
}
{
  let c!: Layer;
  const w = await nest((set, x) => {
    c = copyOf(x, true);
    const make = (x as unknown as { createInstance(): Node }).createInstance;
    Object.defineProperty(c, 'createInstance', { value: () => { const i = make(); Object.defineProperty(i, 'mainComponent', { configurable: true, value: { type: 'COMPONENT', id: c.id, name: c.name } }); return i; } });
    const at = set.children.indexOf(x);
    set.children.splice(at + 1, 0, c); drop(set, set.children[0]);
    if (set.children[at] !== c) throw new Error('premise: the copy is where its original was');
  });
  ok(!w.later.includes(c.id), `nested/copy in its place: the copy is never used in place of its original (${w.later.join()}; ${w.misses.length} misses)`);
}
{
  // Renamed and named back: found again, with no miss after it.
  const w = await nest((_s, x) => { const a = x.name; let reads = 0; Object.defineProperty(x, 'name', { configurable: true, get: () => (++reads < 4 ? 'mine' : a), set: () => {} }); });
  ok(w.later.includes(w.x.id) && w.later.every((m) => m === w.x.id || m === 'none'), `nested/named back: once it has its name again it is used again (${w.later.join()}; ${w.misses.length} misses)`);
}
if (failed) { console.error(`\n${failed} variant lookup check(s) failed`); process.exit(1); }
console.log(`\nvariant lookups: all checks pass — ${executed} assertions executed`);
