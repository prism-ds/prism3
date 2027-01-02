/**
 * AN UNTOUCHED PART IS NOBODY'S EDIT AFTER ITS OWN SET IS UPDATED, WITH SIZES TURNED OFF, AND A CHANGED ONE STILL IS (#6968).
 *
 *   npx tsx apps/plugin/test-moved-part.ts
 *
 * In a rehearsal, a full update with a size list left untouched sets reading as edited by hand, at parts whose own sets it had updated.
 *   · Banner's close button: today's plan holds it in a box of its own (`closeCell`), and a file from before 12-27 has it beside the content.
 *     The check asked today's plan about it by its old path, found nothing, and took Prism3's own icon for somebody's.
 *   · Segmented control's segments: their fixed height became a minimum (#6922), read here with the size listed on each, as the log had it.
 *
 * THE FILE is built here as an older version left it: the plans from before are spelled out, and the records hold no `held`. The nested set is
 * updated first, its large size turned off and removed, and the set around it is then checked and updated.
 *
 * THE HOST is `figmaInstances`, and three things on top that Figma does: a part's properties include its component's options (`tone`), a part lists
 * its size, and it says how each side is sized. INDEPENDENCE (docs/34): what a person changes, and what must be named, are literals here.
 *
 * Mutations this fails by name:
 *   · a moved part not looked for by its name (`moved` in `partAt` gives nothing) → `banner/untouched`, `banner/updated`, `banner/icon`, `banner/faded`;
 *   · the part's values not asked (`setAsPlanned` always true) → `banner/icon`, `banner/icon kept`;
 *   · one of two parts of a name taken (`moved.length` not asked) → `twice/kept`;
 *   · `nowFloored` gives nothing → `segments/untouched`, `segments/resized`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { applySizePlan, componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, resolveComponentSizes, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { sizesLeftOut } from './src/size-removal';
import { BASELINE_KEY } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type P = { name: string; bound?: Record<string, string>; swapTarget?: string; nestTarget?: string; nestVariant?: Record<string, string>; nestOverrides?: { type: string; value: unknown }[]; children?: P[]; counterAxisSizingMode?: string; absoluteCenter?: boolean };
type Kid = Node & { children?: Kid[]; id: string; name: string };
type Props = Record<string, { type: string; value: unknown }>;
const nodesOf = (n: P): P[] => [n, ...(n.children ?? []).flatMap(nodesOf)], rootOf = (p: AnatomyPlan): P => p.root as unknown as P;
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
const SIZES = resolveComponentSizes({ counter: ['small', 'medium'], 'number-input': ['small', 'medium'], 'flush-icon-button': ['small', 'medium'], 'segmented-control': ['small', 'medium'] }, componentDefs);
const every = (id: string): AnatomyPlan[] => figmaAnatomySet(defOf(id), { swapTarget: SWAP_TARGET }), narrowed = (id: string): AnatomyPlan[] => figmaAnatomySet(applySizePlan(defOf(id), SIZES), { swapTarget: SWAP_TARGET });
const older = (l: readonly AnatomyPlan[], edit: (p: any) => void): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; edit(q); return q; });
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);

type Side = 'width' | 'height';
const SIDES = { layoutSizingHorizontal: 'width', layoutSizingVertical: 'height' } as Record<string, Side>;
const figma = (page: Page) => {
  const host = figmaInstances(page);
  return (raw: Node): Node => {
    const n = host(raw);
    if (raw.type !== 'INSTANCE') return n;
    const main = (): { name?: string; parent?: { name?: string; type?: string } } | undefined => raw.mainComponent as never, dragged = new Set<Side>();
    const live = (): Kid | undefined => (page.children.find((s) => s.type === 'COMPONENT_SET' && s.name === main()?.parent?.name) as Kid | undefined)?.children?.find((c) => c.name === main()!.name);
    const how = (k: string): string | undefined => { const c = live(); return c && ((c.layoutMode === 'HORIZONTAL') === (SIDES[k] === 'width') ? c.primaryAxisSizingMode : c.counterAxisSizingMode) === 'AUTO' ? 'HUG' : c && 'FIXED'; };
    const fills = (t: Node, side: Side): boolean => ((t.parent as Node | undefined)?.layoutMode === 'HORIZONTAL') === (side === 'width') ? t.layoutGrow === 1 : t.layoutAlign === 'STRETCH';
    return new Proxy(n, { get: (t, k, r) => {
      if (k === 'drag') return (side: Side, to: number): void => { delete (t.boundVariables as Record<string, unknown>)[side]; (t.resize as (w: number, h: number) => void)(side === 'width' ? to : t.width as number, side === 'height' ? to : t.height as number); dragged.add(side); };
      if (typeof k === 'string' && k in SIDES) return dragged.has(SIDES[k]) ? 'FIXED' : fills(t, SIDES[k]) ? 'FILL' : how(k);
      const v = Reflect.get(t, k, r);
      if (k === 'componentProperties') return main()?.parent?.type === 'COMPONENT_SET' ? { ...(v as Props), ...Object.fromEntries(main()!.name!.split(', ').map((x) => { const [a, value] = x.split('='); return [a, { type: 'VARIANT', value }]; })) } : v;
      if (k === 'overrides') { const l = v as { id: string; overriddenFields: string[] }[], own = l.find((o) => o.id === t.id); return [{ id: t.id, overriddenFields: [...new Set([...(own?.overriddenFields ?? []), 'height', 'width'])] }, ...l.filter((o) => o !== own)]; }
      if (k === 'getMainComponentAsync') return async () => { const m = await (v as () => Promise<object>)(); return m && new Proxy(m, { get: (d, dk) => (typeof dk === 'string' && dk in SIDES ? how(dk) : Reflect.get(d, dk)) }); };
      return v;
    } });
  };
};

/** The file: `part` and `set` built from their older plans, and both updated to today's, the brand's large size off. */
const world = async (part: string, wasPart: AnatomyPlan[], set: string, was: AnatomyPlan[], now: AnatomyPlan[]) => {
  const nowPart = narrowed(part), all = [...wasPart, ...was, ...nowPart, ...now], nodes = all.flatMap((p) => nodesOf(rootOf(p))), page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value))])])].filter((c): c is string => !!c && !c.startsWith(part)),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figma(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(wasPart, api);
  await applyComponentPlan(was, api);
  const sets = (): Kid[] => page.children.filter((n) => n.type === 'COMPONENT_SET') as Kid[];
  let top = page.children[0] as any;
  while (top.parent) top = top.parent;
  top.findAllWithCriteria = (c: { types: string[] }) => sets().flatMap((n) => [n, ...n.children!]).filter((n) => c.types.includes(String(n.type)));
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? sets() : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const placed = (n: Kid): Kid[] => (n.children ?? []).flatMap((c) => (c.type === 'INSTANCE' ? [c] : placed(c)));
  for (const s of sets()) for (const m of s.children! as any[]) {
    m.getInstancesAsync = async () => sets().flatMap((x) => x.children!.flatMap(placed)).filter((i) => (i.mainComponent as { id?: string } | undefined)?.id === m.id);
    const { held: _h, ...b } = JSON.parse(m.getSharedPluginData('prism3', BASELINE_KEY));
    m.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b));
  }
  const target = async (def: string, plans: AnatomyPlan[]): Promise<UpdateTarget> => { const sizes = await sizesLeftOut(defOf(def), SIZES, plans); return { def, plans, ...(sizes ? { sizes } : {}) }; };
  const run = async (def: string, plans: AnatomyPlan[]) => { const t = [await target(def, plans)], r = await applyUpdate(host, api, t, previewHashOf(await previewUpdate(host, t)), { choices: { dropSizes: [def] } }); if (r.refusedAll) throw new Error(String(r.refusedAll)); return r.outcomes[0]!; };
  return {
    api, members: (): Kid[] => sets().find((s) => s.name === set)!.children!,
    check: async () => (await previewUpdate(host, [await target(set, now)])).sets[0]!,
    nested: async () => { const o = await run(part, nowPart); await new Promise((r) => setTimeout(r, 2100)); return o; },   // the file's names are read again after two seconds
    update: () => run(set, now),
  };
};
type Seen = { handEdits: { member: string; path: string }[]; counts: { handEdited: number } };
const said = (s: Seen): string => `${s.counts.handEdited}; ${[...new Set(s.handEdits.map((h) => h.path))].join(', ') || 'none'}`;
const alone = (s: Seen, m: Kid, end: string): boolean => s.counts.handEdited === 1 && s.handEdits.length === 1 && s.handEdits[0]!.member === m.name && s.handEdits[0]!.path.split('/').pop() === end;

console.log('a part the plan has since put in another box (#6968)');
const FLUSH = older(every('flush-icon-button').filter((p) => p.coord.tone === 'neutral'), (q) => { q.component = 'flush-icon-button-neutral'; q.gridAxisOrder = q.gridAxisOrder.filter((a: string) => a !== 'tone'); delete q.coord.tone; });
const BANNER = every('banner').filter((p) => p.coord.tone === 'info' || p.coord.tone === 'neutral');
/** Banner with its close button beside the content, as it was before it had a box of its own. */
const FLAT = older(BANNER, (q) => {
  const root = q.root as P, cell = root.children!.find((c) => c.name === 'closeCell')!, close = nodesOf(cell).find((c) => c.name === 'close')!;
  close.nestTarget = 'flush-icon-button-neutral'; delete close.nestVariant!.tone; delete close.absoluteCenter;
  root.children = root.children!.map((c) => (c === cell ? close : c));
});
const banner = () => world('flush-icon-button', FLUSH, 'banner', FLAT, BANNER);
const iconOf = (m: Kid): unknown => { const p = under(m, 'close')!.componentProperties as Props; return p[Object.keys(p).find((k) => k.startsWith('swap icon'))!]!.value; };
const swapIcon = (w: Awaited<ReturnType<typeof banner>>, m: Kid): string => {
  const c = under(m, 'close')!, k = Object.keys(c.componentProperties as Props).find((x) => x.startsWith('swap icon'))!;
  const other = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Kid[]).find((x) => x.name === SWAP_TARGET)!;
  (c.setProperties as (p: object) => void)({ [k]: other.id });
  return other.id;
};
const boxed = (m: Kid): boolean => !!under(m, 'closeCell') && !!under(under(m, 'closeCell')!, 'close');
await Promise.all([
  (async () => {
    const w = await banner(), first = await w.check(), o = await w.nested(), seen = await w.check();
    ok(first.counts.handEdited === 0 && o.sizesRemoved! > 0 && w.members().every((m) => !boxed(m) && 'tone' in (under(m, 'close')!.componentProperties as Props)), `premise: nobody's edit at first, the nested set gained an option and lost its large size, and each close button is still beside the content (${first.counts.handEdited}, ${o.sizesRemoved})`);
    ok(seen.counts.handEdited === 0, `#6968 banner/untouched: no Banner reads as edited once the button in it is updated (${said(seen)})`);
    const r = await w.update();
    ok(r.updated.length === BANNER.length && w.members().every(boxed) && (await w.check()).counts.handEdited === 0, `#6968 banner/updated: all are updated, the close button in its box, with updates still on (${r.updated.length} of ${BANNER.length}; ${r.updated.length === BANNER.length ? 'on' : 'part'})`);
  })(),
  ...(['before', 'after'] as const).map(async (when) => {
    const w = await banner(), m = w.members()[1]!;
    let mine = when === 'before' ? swapIcon(w, m) : '';
    await w.nested();
    if (when === 'after') mine = swapIcon(w, m);
    const seen = await w.check();
    ok(alone(seen, m, 'close'), `#6968 banner/icon (${when}): an icon swapped by hand on that part, ${when} the button's update, is named, alone (${said(seen)})`);
    await w.update();
    ok(iconOf(m) === mine, `#6968 banner/icon kept (${when}): and the update keeps it`);
  }),
  (async () => {
    const w = await banner(), m = w.members()[1]!;
    await w.nested();
    under(m, 'close')!.opacity = 0.4;
    const seen = await w.check();
    ok(alone(seen, m, 'close'), `#6968 banner/faded: that part faded by hand is named, alone (${said(seen)})`);
  })(),
  (async () => {
    // A plan with two parts of the name can't say which one it was, so nobody can say the part is Prism3's.
    const TWICE = older(BANNER, (q) => { const cell = nodesOf(q.root).find((c) => c.name === 'closeCell')!; (q.root as P).children!.push({ ...JSON.parse(JSON.stringify(cell)), name: 'otherCell' }); });
    const w = await world('flush-icon-button', FLUSH, 'banner', FLAT, TWICE);
    await w.nested();
    const seen = await w.check();
    ok(seen.counts.handEdited === BANNER.length && seen.handEdits.every((h) => h.path === 'close'), `#6968 twice/kept: where the plan has two parts of that name, it is kept and named (${said(seen)})`);
  })(),
]);

console.log('segments whose fixed height became a minimum, each listing its size');
const FIXED = older(every('segmented-control-segment'), (q) => { const r = q.root as P, { minHeight, ...rest } = r.bound!; r.bound = { ...rest, height: minHeight! }; r.counterAxisSizingMode = 'FIXED'; });
for (const by of [null, 'height', 'width'] as const) {
  const w = await world('segmented-control-segment', FIXED, 'segmented-control', every('segmented-control'), narrowed('segmented-control'));
  await w.nested();
  const m = w.members()[0]!;
  if (by) (under(m, 'segment2')!.drag as (s: Side, to: number) => void)(by, 90);
  const seen = await w.check();
  if (!by) ok(seen.counts.handEdited === 0, `#6968 segments/untouched: no Segmented control reads as edited once its segments are updated (${said(seen)})`);
  else ok(alone(seen, m, 'segment2'), `#6968 segments/resized (${by}): a segment dragged by hand is named, alone (${said(seen)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
