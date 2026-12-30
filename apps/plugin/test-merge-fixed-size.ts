/**
 * TWO VARIANTS THAT MERGE AND NEST THE SAME COMPONENT, AT ONE SIZE IN BOTH (#6950). Dialog's close button is medium in every Dialog. In a file from
 * 0.238.0 an update of Flush icon button gives it a new name, and the small and large Dialogs, which merge into medium, then read as edited at
 * `header/close`, so Dialog waited.
 *
 *   npx tsx apps/plugin/test-merge-fixed-size.ts
 *
 * THE FILE is built here as 0.238.0 left it: Dialog with a `size`, its close button from Flush icon button's neutral set, and records with no
 * `held` and no field digest. The live report is the oracle: 8 of 12 Dialogs named there, small and large; none may be. What a person changes on one is a literal here.
 *
 * Mutations this fails by name:
 *   · Dialog among the sets whose parts follow their size (`NESTS_OWN_SIZE`) → `untouched`, `waits for nobody`, each `#6957`;
 *   · `sameNested` always true → `icon`, `size`, each `#6957`.
 * Nav item left out of them, or a part read the same wherever it is identical → `test-merged-edits-each`, `test-merged-edits-nested`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { BASELINE_KEY } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type P = { name: string; swapTarget?: string; nestTarget?: string; nestVariant?: Record<string, string>; nestOverrides?: { type: string; value: unknown }[]; children?: P[] };
type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
const nodesOf = (n: P): P[] => [n, ...(n.children ?? []).flatMap(nodesOf)], rootOf = (p: AnatomyPlan): P => p.root as unknown as P;
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

const FLUSH = plansOf('flush-icon-button'), DIALOG = plansOf('dialog').filter((p) => /^placement=center, footer=(inline|stacked), title=title$/.test(planComponentName(p)));
const NEUTRAL = FLUSH.filter((p) => p.coord.tone === 'neutral').map((p) => { const q = copy(p) as any; q.component = 'flush-icon-button-neutral'; q.gridAxisOrder = q.gridAxisOrder.filter((a: string) => a !== 'tone'); delete q.coord.tone; return q as AnatomyPlan; });
const SIZED = DIALOG.flatMap((p) => ['small', 'medium', 'large'].map((size) => {
  const q = copy(p) as any;
  q.gridAxisOrder = ['placement', 'footer', 'size']; q.coord = { placement: q.coord.placement, footer: q.coord.footer, size };
  for (const n of nodesOf(q.root)) if (n.nestTarget === 'flush-icon-button') { n.nestTarget = 'flush-icon-button-neutral'; delete n.nestVariant!.tone; }
  return q as AnatomyPlan;
}));
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);

const world = async (older = true) => {
  const page: Page = { children: [] }, all = [...NEUTRAL, ...SIZED, ...FLUSH, ...DIALOG], nodes = all.flatMap((p) => nodesOf(rootOf(p)));
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => String(o.value))])])].filter((c): c is string => !!c && !c.startsWith('flush-icon-button')),
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any;
  await applyComponentPlan(NEUTRAL, api);
  await applyComponentPlan(SIZED, api);
  const find = (c: { types: string[] }): Node[] => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c));
  // The way up from a component ends at something the names can be read from, as it does in Figma.
  let top = page.children[0] as any;
  while (top.parent) top = top.parent;
  top.findAllWithCriteria = (c: { types: string[] }) => page.children.flatMap((n) => [n, ...((n as Kid).children ?? [])]).filter((n) => c.types.includes(String(n.type)));
  const host = { ...api, root: { ...api.root, findAllWithCriteria: find } } as unknown as ApplyHost;
  const set = (): Kid => page.children.find((n) => n.name === 'dialog') as Kid;
  if (older) for (const m of [...set().children!, ...(page.children.find((n) => n.name === 'flush-icon-button-neutral') as Kid).children!] as any[]) {
    const { held: _h, fields: _f, fv: _v, words: _w, ink: _i, ...b } = JSON.parse(m.getSharedPluginData('prism3', BASELINE_KEY));
    m.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(b));
  }
  const check = async () => (await previewUpdate(host, [{ def: 'dialog', plans: DIALOG }])).sets[0]!;
  const update = async (def: string, plans: AnatomyPlan[]) => { const t = [{ def, plans }]; return applyUpdate(host, api, t, previewHashOf(await previewUpdate(host, t)), {}); };
  const flush = async (): Promise<void> => {
    await update('flush-icon-button', FLUSH);
    await new Promise((r) => setTimeout(r, 2100));   // the file's names are read again after two seconds
  };
  const of = (size: string, footer = 'inline'): Kid => set().children!.find((m) => String(m.name).includes(`footer=${footer}`) && String(m.name).includes(`size=${size}`))!;
  return { api, page, set, of, check, update, flush };
};

console.log('two variants that merge, nesting one component at one size (#6950)');
{
  const w = await world(), before = await w.check();
  await w.flush();
  const mains = w.set().children!.map((m) => `${(under(m, 'close')!.mainComponent as { parent?: { name?: string } }).parent?.name}`);
  ok(w.set().children!.length === 6 && before.counts.handEdited === 0 && mains.every((x) => x === 'flush-icon-button'), `premise: six Dialogs, none edited, and each close button is Flush icon button's once that is updated (${before.counts.handEdited}; ${[...new Set(mains)].join()})`);
  const after = await w.check();
  ok(after.counts.handEdited === 0 && !after.handEdits.length, `#6950 untouched: no Dialog reads as edited once Flush icon button is updated (${after.counts.handEdited}; ${after.handEdits.map((h) => `${h.member} ${h.path}`).slice(0, 2).join(' | ')})`);
  await w.update('dialog', DIALOG);
  const names = w.set().children!.map((m) => String(m.name));
  ok(names.length === 2 && names.every((n) => !/size=/.test(n)), `#6950 waits for nobody: Dialog is updated, its three sizes one (${names.join(' | ')})`);
}
{
  // The same file, and two small Dialogs somebody changed: the icon in one's close button, and the other's size.
  const w = await world();
  const close = under(w.of('small'), 'close')!, k = Object.keys(close.componentProperties as Props).find((x) => x.startsWith('swap icon'))!;
  const other = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Kid[]).find((c) => c.name === SWAP_TARGET)!;
  (close.setProperties as (p: object) => void)({ [k]: other.id });
  const big = under(w.of('small', 'stacked'), 'close')!;
  (big.swapComponent as (c: unknown) => void)((w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as Kid[]).find((x) => x.name === 'flush-icon-button-neutral')!.children!.find((c) => /shape=flush, surface=default, size=large, state=rest/.test(String(c.name))));
  await w.flush();
  const seen = await w.check(), at = (m: Kid): boolean => seen.handEdits.some((h) => h.member === m.name && h.path === 'header/close');
  ok(at(w.of('small')) && seen.counts.handEdited === 2, `#6950 icon: an icon swapped by hand in one is named, and nothing nobody changed (${seen.counts.handEdited})`);
  ok(at(w.of('small', 'stacked')), '#6950 size: a close button made large by hand in another is named');
  await w.update('dialog', DIALOG);
  ok(w.set().children!.length >= 4 && (under(w.of('small'), 'close')!.componentProperties as Props)[k].value === other.id, `#6950 kept: Dialog waits, and the swapped icon is still there (${w.set().children!.length} variants)`);
}

// #6957: the close button changed by hand to the size of the Dialog it is in, which no plan ever gave it. After Flush icon button's update, and with
// none, on an older record and a new one.
for (const older of [true, false]) for (const flushed of [true, false]) for (const size of ['large', 'small']) {
  const w = await world(older), close = (): Kid => under(w.of(size), 'close')!, is = (): string => /size=(\w+)/.exec(String((close().mainComponent as { name: string }).name))![1];
  (close().swapComponent as (c: unknown) => void)((w.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as Kid[]).find((x) => x.name === 'flush-icon-button-neutral')!.children!.find((c) => String(c.name).includes(`shape=flush, surface=default, size=${size}, state=rest`)));
  if (flushed) await w.flush();
  const seen = await w.check();
  await w.update('dialog', DIALOG);
  const left = w.of(size), kept = left ? is() : 'gone';
  ok(seen.counts.handEdited === 1 && seen.handEdits.some((h) => h.path === 'header/close' && h.member.includes(`size=${size}`)) && kept === size,
    `#6957 ${size} in ${size} (${older ? 'older' : 'new'} record${flushed ? ', Flush icon button updated' : ''}): the change is named alone, and Dialog waits with it still there (${seen.counts.handEdited}; ${kept})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
