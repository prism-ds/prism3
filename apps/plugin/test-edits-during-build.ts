/**
 * EDITS MADE WHILE A BUILD RUNS (#6139), against the shim. `test-edits-during-run.ts` holds the same for an update, and
 * `test-build-completed.ts` holds what the real `main.ts` says of one.
 *
 *   npx tsx apps/plugin/test-edits-during-build.ts
 *
 * A set is built by the real executor, one variant to a chunk, and the edit lands where the build hands Figma its thread
 * back, on a variant it has finished. EXPECTED is typed: the edit still on the layer, the variant by name in the build's
 * result, what the next check counts, and the edit after an update with Keep. ACTUAL is the nodes, the result and the check.
 *
 * Mutations, each failing by name:
 *   · `during` left undefined on a build, as before #6139 → `edited/named`, `edited/checked`, `edited/updated`
 *   · the repaired link not written through the watch, or `resettle` not called → `nobody/layers replaced`
 *   · a build's variant no longer under its name not reported → `renamed/named`
 *   · a variant whose layers have no id held → the suite never gets past `no ids/built as before`
 *   · `lost` asked of the handle Figma replaced → `nobody/variants replaced`
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, type ComponentApplyResult } from './src/write-components';
import { previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { buildMeanwhileLines } from './src/apply-summary';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type Layer = Node & { name: string; type: string; children: Layer[]; parent: Layer; remove(): void; appendChild(n: unknown): void };
type Shim = Record<string, any>;
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
const nested = (n: any): string[] => [...(n.nestOverrides ?? []).filter((o: any) => o.type === 'INSTANCE_SWAP').map((o: any) => o.value), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.children ?? []).flatMap(nested)];
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
const plansOf = (id: string, most = 10): AnatomyPlan[] => figmaAnatomySet(defOf(id), { swapTarget: SWAP_TARGET }).slice(0, most);
/** The same plans with no spacing, so an update to today's writes every variant. */
const spaced = (l: readonly AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: any): void => { for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) n.bound[k] = 'space/0'; n.children.forEach(walk); }; walk(q.root); return q; });
const text = (n: Layer): Layer => { for (const c of n.children ?? []) { if (c.type === 'TEXT') return c; const d = c.type === 'INSTANCE' ? undefined : text(c); if (d) return d; } return undefined as unknown as Layer; };

const icon = (n: Layer): any => { for (const c of n.children ?? []) { if (c.name === 'leadingVisual') return c; const d = icon(c); if (d) return d; } return undefined; };

/** Build `plans`, with `edit` called at every hand-back until it answers `true`. */
const build = async (plans: readonly AnatomyPlan[], id: string, edit?: (page: Page, api: Shim) => boolean, more: Record<string, unknown> = {}): Promise<{ r: ComponentApplyResult; page: Page; api: Shim; at: number }> => {
  const page: Page = { children: [] }, all = [...plans, ...plansOf(id)];
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => nested(p.root))])], page, liveRoot: true, identities: true, ...more,
  }) as Shim;
  let k = 0, at = 0;
  const r = await applyComponentPlan([...plans], api as never, { chunk: 1, emitAsComponents: defOf(id).figmaProperties?.emitAsComponents, yieldTo: async () => { k++; if (!at && edit?.(page, api)) at = k; } });
  return { r, page, api, at };
};
const setOn = (page: Page): Layer | undefined => page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as Layer | undefined;
const made = (page: Page): Layer[] => (setOn(page)?.children ?? page.children.filter((n) => n.type === 'COMPONENT')) as unknown as Layer[];
const host = (api: Shim, page: Page): ApplyHost => ({ ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } }) as unknown as ApplyHost;

const now = plansOf('tag'), was = spaced(now), target: UpdateTarget = { def: 'tag', plans: now };
const EDITS: Record<string, { do: (m: Layer, api: Shim) => void; there: (m: Layer) => boolean; early?: true }> = {
  'a red stroke': { do: (m) => { (m as any).strokes = RED; }, there: (m) => JSON.stringify((m as any).strokes).includes('"r":0.8') },
  'a layer added': { do: (m, api) => { const f = api.createFrame(); f.name = 'my badge'; m.appendChild(f); }, there: (m) => m.children.some((c) => c.name === 'my badge') },
  'a label deleted': { do: (m) => { text(m).remove(); }, there: (m) => !text(m) },
  'a label at another opacity': { do: (m) => { (text(m) as any).opacity = 0.4; }, there: (m) => (text(m) as any).opacity === 0.4 },
  // What the set's properties drive once each is linked. Mutation: `link` writing over them → `edited/…` for these, `built`.
  'words typed': { do: (m) => { (text(m) as any).characters = 'Mine'; }, there: (m) => (text(m) as any).characters === 'Mine', early: true },
  'a hidden icon shown': { do: (m) => { icon(m).visible = true; }, there: (m) => icon(m).visible === true, early: true },
};
// `built` is before the set exists, while the later variants are made; `joined` once it does, while its links are written.
for (const when of ['built', 'joined'] as const) for (const [what, e] of Object.entries(EDITS)) {
  if (e.early && when === 'joined') continue;   // linked by then, it changes the set's own property
  let name = '';
  const { r, page, api, at } = await build(was, 'tag', (p, a) => {
    if (when === 'joined' ? !setOn(p) : made(p).length < 3) return false;
    const m = made(p)[1]; name = m.name; e.do(m, a); return true;
  });
  const one = (): Layer => made(page).find((m) => m.name === name)!;
  ok(at > 0 && e.there(one()) && JSON.stringify(r.meanwhile?.kept) === JSON.stringify([name]) && !r.meanwhile?.left.length && r.added === was.length,
    `edited/named (${what}, ${when}): the edit stays, and the build names that variant alone (${JSON.stringify(r.meanwhile)})`);
  const pre = await previewUpdate(host(api, page), [target]), edited = pre.sets[0].states.filter((s) => s.state === 'handEdited').map((s) => s.member);
  ok(JSON.stringify(edited) === JSON.stringify([name]), `edited/checked (${what}, ${when}): the next check counts that variant alone as edited by hand (${edited.length})`);
  await applyUpdate(host(api, page), api as never, [target], previewHashOf(pre), { yieldTo: async () => {} });
  ok(e.there(one()), `edited/updated (${what}, ${when}): and an update with Keep leaves it`);
}
{
  let name = '';
  const { r, page } = await build(now, 'tag', (p) => { if (!setOn(p)) return false; const m = setOn(p)!.children[1]; name = m.name; m.remove(); return true; });
  ok(made(page).length === now.length - 1 && JSON.stringify(r.meanwhile?.left) === JSON.stringify([name]) && !r.meanwhile?.kept.length, `deleted/named: a variant deleted while its set is wired isn't made again, and is named (${JSON.stringify(r.meanwhile)})`);
}
{
  let name = '';
  const { r, page } = await build(now, 'tag', (p) => { if (!setOn(p)) return false; const m = setOn(p)!.children[8]; name = m.name; m.name = 'Mine'; return true; });
  ok(made(page).some((m) => m.name === 'Mine') && JSON.stringify(r.meanwhile?.left) === JSON.stringify([name]) && !r.misses.some((x) => x.includes('NOT RECORDED')), `renamed/named: a variant renamed while its set is wired keeps that name, and is named by its own (${JSON.stringify(r.meanwhile)})`);
}
{
  let name = '';
  const icons = plansOf('icon', 6);
  const { r, page } = await build(icons, 'icon', (p) => { if (made(p).length < 3) return false; const m = made(p)[0]; name = m.name; (m as any).strokes = RED; return true; });
  const [one] = made(page).filter((m) => JSON.stringify((m as any).strokes).includes('"r":0.8'));
  ok(!!one && !!name && JSON.stringify(r.meanwhile?.kept) === JSON.stringify([one.name]), `edited/components built alone: an icon edited while the others are built is named (${JSON.stringify(r.meanwhile)})`);
}
{
  // Mutation: held whatever its ids → the run never ends here.
  const { r } = await build(now, 'tag', undefined, { identities: false });
  ok(!r.meanwhile && !r.refsBackoff?.length && r.refs > 0 && !r.misses.length, `no ids/built as before: on a host that gives layers no ids, every link is still made at once (${r.refs} links, ${r.misses.length} misses)`);
}
{
  const l = buildMeanwhileLines('tag', { left: ['a'], kept: ['b', 'c'] });
  ok(l.length === 2 && l[0] === 'tag: 1 variant not finished, because it was deleted or renamed while the build was running: a.' && l[1] === 'tag: 2 variants built, with edits made while the build was running kept: b; c.'
    && buildMeanwhileLines('tag', { left: [], kept: ['b'] }, true).length === 0 && !buildMeanwhileLines('tag', undefined).length, `words: each line names its variants, and a kept edit is nothing to do (${l.join(' ')})`);
}

{
  // Figma leaves a property a set has just gained off its instances until its next turn (#4900). Here each count reads short of one while
  // its links are written, and whole again after. Mutation: `link` holding nothing where the layer read differently → `late property/nobody's edit`.
  const nav = plansOf('nav-item', 6), late: { n: any; was: PropertyDescriptor | undefined }[] = [];
  let turns = 0;
  const { r } = await build(nav, 'nav-item', (p) => {
    if (!setOn(p)) return false;
    if (!turns++) for (const m of setOn(p)!.children) { const n = (m as any).findOne((c: any) => c.name === 'count'); if (n) { late.push({ n, was: Object.getOwnPropertyDescriptor(n, 'componentProperties') }); Object.defineProperty(n, 'componentProperties', { configurable: true, get: () => ({ 'value#1:1': { type: 'TEXT', value: '3' } }) }); } }
    if (turns < nav.length) return false;
    for (const { n, was } of late) if (was) Object.defineProperty(n, 'componentProperties', was); else delete n.componentProperties;
    return true;
  });
  ok(late.length > 2 && r.refs > 0 && !r.meanwhile, `late property/nobody's edit: ${late.length} counts that read differently while they are linked, and as before after, are nobody's edit (${JSON.stringify(r.meanwhile?.kept.length ?? 0)} named)`);
}
console.log('Nobody editing, every set, however Figma settles it (#6139)');
// Figma can swap a set's layers, or its variants with them, for others as it combines it, and again later (#1337, #1473, #1516).
// The new ones read as the old did, under new ids; the old are gone, and refuse a link. The shim's own `detachPartsOnCombine`
// drops most of what a layer holds, so it can't tell this.
let seq = 0;
const swap = (n: any, parent: unknown): any => {
  const t = Object.defineProperties(Object.create(Object.getPrototypeOf(n)), Object.getOwnPropertyDescriptors(n));
  Object.defineProperty(t, 'parent', { configurable: true, writable: true, enumerable: false, value: parent });
  t.id = `new-${++seq}`;
  if (n.type !== 'INSTANCE') Object.defineProperty(t, 'children', { configurable: true, writable: true, enumerable: true, value: (n.children ?? []).map((c: unknown) => swap(c, t)) });
  // The shim's own searches walk the layer they were made for, which is the old one.
  const under = (x: any): any[] => (x.type === 'INSTANCE' ? [] : x.children ?? []).flatMap((c: any) => [c, ...under(c)]);
  // An instance keeps its own, which answers with what is inside it, its icon's shapes among them (#7062).
  if (n.type !== 'INSTANCE') {
    Object.defineProperty(t, 'findAll', { configurable: true, enumerable: false, value: (f: (x: unknown) => boolean = () => true) => under(t).filter(f) });
    Object.defineProperty(t, 'findOne', { configurable: true, enumerable: false, value: (f: (x: unknown) => boolean) => under(t).find(f) ?? null });
  }
  Object.defineProperty(n, 'removed', { configurable: true, value: true });
  Object.defineProperty(n, 'componentPropertyReferences', { configurable: true, get: () => null, set: () => { throw new Error('Could not create a new component property reference'); } });
  return t;
};
const swapped = (whole: boolean) => (page: Page): boolean => {
  const set = setOn(page) as any;
  if (!set) return false;
  for (const [i, m] of [...set.children].entries()) if (whole) set.children[i] = swap(m, set); else m.children = m.children.map((c: unknown) => swap(c, m));
  return true;
};
for (const [how, when] of [['settled', undefined], ['layers replaced', swapped(false)], ['variants replaced', swapped(true)]] as const) {
  const wrong: string[] = [];
  let sets = 0, variants = 0, repaired = 0;
  for (const d of componentDefs) {
    if (!d.figmaProperties) continue;
    const all = figmaAnatomySet(d, { swapTarget: SWAP_TARGET }), step = Math.max(1, Math.floor(all.length / 6)), plans = all.filter((_, i) => i % step === 0).slice(0, 6);
    const { r } = await build(plans, d.id, when);
    sets++; variants += r.added; repaired += r.refsRepaired;
    if (r.meanwhile) wrong.push(`${d.id}: ${JSON.stringify(r.meanwhile).slice(0, 160)}`);
  }
  ok(sets > 60 && variants > 300 && (when ? repaired > 300 : !repaired) && !wrong.length, `nobody/${how}: ${variants} variants of ${sets} sets built, ${repaired} links put on the new layers, and none read as changed by somebody (${wrong.length} wrong${wrong.length ? `: ${wrong.slice(0, 3).join('; ')}` : ''})`);
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
