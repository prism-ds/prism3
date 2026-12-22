/**
 * TRACE BRANCH ONLY (#5789), never merged. An in-place update of a Banner built before #5726, on the test stand-in, with
 * EVERY property write and EVERY changing method call the host receives logged in order. Used twice: by `trace-dump.ts`, which
 * was run on the commit before the tracing went in, and by `test-slot-trace.ts`. It knows nothing of the tracer.
 */
import { figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, componentDefs, type AnatomyPlan } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { previewUpdate } from './src/update-plan';
import { makeShim, type Node, type Page } from './component-shim';

type PlanNode = AnatomyPlan['root'];
const planComps = (n: { swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];

const CHANGES = new Set(['appendChild', 'insertChild', 'remove', 'createSlot', 'swapComponent', 'setProperties', 'addComponentProperty', 'editComponentProperty', 'deleteComponentProperty', 'resize',
  'setBoundVariable', 'setSharedPluginData', 'setPluginData', 'setTextStyleIdAsync', 'setEffectStyleIdAsync', 'setReactionsAsync', 'createInstance', 'lockAspectRatio']);

/** The old Banner's parts, as `main` built it before #5726 (the same shape `test-update-apply.ts`'s #5047 section types). */
export const bannerPlans = (): { oldPlans: AnatomyPlan[]; planned: AnatomyPlan[] } => {
  const def = componentDefs.find((x) => x.id === 'banner')!, P = def.anatomy!.parts;
  const { textColumn: _column, ...keep } = P;
  const box = (direction: 'row' | 'column', more: object) => ({ kind: 'box', role: 'presentation', ...more, layout: { direction, align: 'start', justify: 'start', sizing: { x: 'fill', y: 'hug' }, ...((more as { layout?: object }).layout ?? {}) } });
  const old = { ...def, anatomy: { ...def.anatomy!, parts: {
    ...keep,
    content: box('column', { grow: true, gap: 'content-gap', children: ['titleBox', 'bodyRow', 'body content', 'actions'], layout: { sizing: { x: 'hug', y: 'hug' } }, note: 'The content column.' }),
    bodyRow: box('row', { optional: true, crossAxisFill: true, gap: 'link-gap', children: ['bodyText', 'link'], layout: { align: 'baseline', wrap: true }, note: 'The body row.' }),
    bodyText: { ...P.bodyText, wrap: 'hug' },
    actions: { ...P.actions, paddingTop: 'actions-gap' },
  } } } as unknown as typeof def;
  return { oldPlans: figmaAnatomySet(old, { swapTarget: SWAP_TARGET }), planned: figmaAnatomySet(def, { swapTarget: SWAP_TARGET }) };
};

export type RunOpts = {
  /** Called with each node as the update starts, so a test can make the stand-in misbehave in one named step. */
  sabotage?: (method: string, node: Node, args: unknown[], proceed: () => unknown) => unknown;
  /** Called after each property write the host receives. */
  wrote?: (node: Node, key: string) => void;
  /** Each time the update hands the thread back, with the file. */
  timer?: (n: number, set: Node) => void;
};
export const runBannerUpdate = async (o: RunOpts = {}) => {
  const { oldPlans, planned } = bannerPlans();
  const all = [...oldPlans, ...planned], page: Page = { children: [] };
  const label = { 'label#1:0': { type: 'TEXT', defaultValue: 'Label' } };
  const log: string[] = [];
  let timers = 0;
  let logging = false;
  const isNode = (v: unknown): v is Node => !!v && typeof v === 'object' && typeof (v as Node).type === 'string' && Array.isArray((v as Node).children);
  const show = (v: unknown): string => {
    if (isNode(v)) return `<${String(v.type)} ${String(v.id)}>`;
    if (typeof v === 'function') return 'fn';
    try { return JSON.stringify(v, (_k, x) => (isNode(x) ? `<${String(x.type)} ${String(x.id)}>` : typeof x === 'symbol' ? 'symbol' : x)) ?? 'undefined'; } catch { return 'unshowable'; }
  };
  const wrapped = new WeakMap<object, Map<string, unknown>>();
  const wrapNode = (raw: Node): Node => {
    const p: Node = new Proxy(raw, {
      set(t, k, v, r) { if (logging && typeof k === 'string') log.push(`${String(raw.id)}.${k} = ${show(v)}`); const done = Reflect.set(t, k, v, r); if (logging && typeof k === 'string') o.wrote?.(p, k); return done; },
      get(t, k, r) {
        const v = Reflect.get(t, k, r);
        if (typeof k !== 'string' || typeof v !== 'function' || !CHANGES.has(k)) return v;
        const own = wrapped.get(raw) ?? new Map<string, unknown>(); wrapped.set(raw, own);
        const was = own.get(k) as { v: unknown; w: unknown } | undefined;
        if (was?.v === v) return was.w;
        const w = (...a: unknown[]) => {
          if (!logging) return (v as (...x: unknown[]) => unknown).apply(p, a);
          log.push(`${String(raw.id)}.${k}(${a.map(show).join(', ')})`);
          const proceed = () => (v as (...x: unknown[]) => unknown).apply(p, a);
          return o.sabotage ? o.sabotage(k, p, a, proceed) : proceed();
        };
        own.set(k, { v, w });
        return w;
      },
    });
    return p;
  };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root as PlanNode as never))])],
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode,
    componentProps: { link: label, 'button-neutral': label, button: label, 'flush-icon-button-neutral': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } },
  } as never) as any;
  const built = await applyComponentPlan(oldPlans, api);
  if (built.misses.length) throw new Error(`premise: the old Banner built with ${built.misses.length} misses: ${built.misses[0]}`);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (): Node => page.children.find((n) => n.type === 'COMPONENT_SET') as Node;
  const targets = [{ def: 'banner', plans: planned }];
  const pre = await previewUpdate(host, targets);
  logging = true;
  const res = await applyUpdate(host, api, targets, previewHashOf(pre), { chunk: 1, yieldTo: async () => { o.timer?.(++timers, set()); } });
  logging = false;
  // THE FILE AS IT ENDS: every plain field of every node on the page, by reading, with nodes shown by id.
  const dump = (n: Node, out: string[] = []): string[] => {
    const f: string[] = [];
    for (const k of Object.keys(n).sort()) {
      if (k === 'children' || k === 'parent' || k.startsWith('_')) continue;
      let v: unknown; try { v = n[k]; } catch (e) { v = `throws ${(e as Error).message}`; }
      if (typeof v === 'function') continue;
      f.push(`${k}: ${show(v)}`);
    }
    out.push(`${String(n.id)} in ${String((n.parent as Node | null)?.id)} | ${f.join(' | ')}`);
    for (const c of (n.children as Node[] | undefined) ?? []) dump(c, out);
    return out;
  };
  const clean = (s: string): string => s.replace(/\d{4}-\d\d-\d\dT[\d:.]+Z/g, 'TIME');
  return { log: log.map(clean), file: page.children.flatMap((n) => dump(n)).map(clean), result: clean(JSON.stringify(res)), verdict: applyVerdict(res), res, set };
};
