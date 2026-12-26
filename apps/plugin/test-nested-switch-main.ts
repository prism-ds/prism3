/**
 * A PLACED STEPS THE UPDATE COULDN'T KEEP, THROUGH THE REAL `main.ts` (#4421): what the panel is told, the console and the
 * run log an agent reads with `activity`.
 *
 *   npx tsx apps/plugin/test-nested-switch-main.ts
 *
 * `test-nested-switch.ts` holds what the update itself does and says. This holds the wiring after it, which only `main.ts`
 * has: the result's line shows three copies, so the rest are in the console and the run log or nowhere, and a throw in the
 * bookkeeping after the update must not take the result with it.
 *
 * INDEPENDENCE (docs/34): the names and words are typed here, and read off what `main.ts` posted, logged and answered. A
 * placed copy is a model, as in `test-nested-switch.ts`.
 *
 * Mutations this fails by name:
 *   · `updateLog` leaving `notKept` out, or `logUpdate` not called → `main/console`, `main/run log`;
 *   · `annotate` capping what is said once, or given `update`, where no update's own result is filed → `main/run log`;
 *   · `main.ts`'s catch answering with the bare failure → `main/failed after`.
 */
import { makeShim, type Node } from './component-shim';
import { envelope } from './agent-snippets';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
console.log("a placed Steps the update couldn't keep, through the real main.ts (#4421)");

type PlanNode = { name: string; swapTarget?: string; nestTarget?: string; nestOverrides?: { type: string; value: unknown }[]; children?: PlanNode[] };
type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
const project = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children ?? []).flatMap(nodesOf)];
const ITEM = project('step-item'), NOW = project('steps');
/** Steps as revision 103 planned it: each number a `nestTexts`, and no switch. */
const BEFORE = NOW.map((p) => {
  const back = (n: PlanNode): PlanNode => {
    const { nestOverrides, ...rest } = n;
    const number = nestOverrides?.find((o) => o.type === 'TEXT')?.value;
    return { ...rest, ...(number !== undefined ? { nestTexts: { number: String(number) } } : {}), children: (n.children ?? []).map(back) } as PlanNode;
  };
  return { ...p, root: back(p.root as unknown as PlanNode) } as unknown as AnatomyPlan;
});
const all = [...ITEM, ...BEFORE, ...NOW];
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);

/* ── the host: `test-update-kept-main.ts`'s, over the same shim ────────────────────────────────────────── */
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; [k: string]: unknown };
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
const pages: ShimPage[] = [];
const mkPage = (name: string): ShimPage => {
  const detach = (c: Node): void => { const kids = (c.parent as { children?: Node[] } | null)?.children; const i = kids?.indexOf(c) ?? -1; if (i >= 0) kids!.splice(i, 1); };
  const p: ShimPage = {
    id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null, children: [],
    appendChild(c: Node) { detach(c); p.children.push(c); c.parent = p as unknown as Node; },
    insertChild(at: number, c: Node) { detach(c); c.parent = p as unknown as Node; p.children.splice(at, 0, c); },
    findOne: (pred: (n: Node) => boolean) => p.children.find(pred) ?? null,
    findAllWithCriteria: (c: Criteria) => below(p).filter((n) => (!c.types || c.types.includes(String(n.type)))
      && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k)))),
  };
  pages.push(p);
  return p;
};
const page = mkPage('Components');
const shim = makeShim({
  liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page: page as never, pages: () => pages as never, liveRoot: true, liveComponents: true, liveSets: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const data = new Map<string, string>();
Object.defineProperty(shim.root, 'children', { get: () => pages });
const reorder = (i: number, c: ShimPage): void => { const at = pages.indexOf(c); if (at >= 0) pages.splice(at, 1); pages.splice(i, 0, c); c.parent = shim.root; };
Object.assign(shim.root, {
  name: 'steps file', type: 'DOCUMENT', insertChild: reorder, appendChild: (c: ShimPage) => reorder(pages.length, c),
  getSharedPluginData: (ns: string, k: string) => data.get(`${ns}:${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...data.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
  getPluginData: (k: string) => data.get(k) ?? '', setPluginData: (k: string, v: string) => { data.set(k, v); },
});
page.parent = shim.root;
const posted: any[] = [];
const none = async (): Promise<unknown[]> => [];
Object.assign(shim, {
  showUI: () => undefined, on: () => undefined, notify: () => ({ cancel: () => undefined }), setCurrentPageAsync: async () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  createPage: () => { const p = mkPage(''); p.parent = shim.root; return p; },
  listAvailableFontsAsync: none, getLocalPaintStylesAsync: none, getLocalGridStylesAsync: none,
});
const deps = mkPage('Dependencies');
deps.parent = shim.root;
for (const name of new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => nodesOf(p.root as unknown as PlanNode)).flatMap((n) => [n.swapTarget, n.nestTarget])])) {
  if (!name || name === 'step-item') continue;
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  (deps.appendChild as (c: Node) => void)(c);
}
await applyComponentPlan(ITEM, shim as never);
await applyComponentPlan(BEFORE, shim as never);

/* ── placed copies of the first variant, each refusing its write ──────────────────────────────────────── */
const steps = page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'steps') as Kid;
const first = steps.children![0];
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : under(c, name))).find(Boolean);
const step3 = under(first, 'step3')!;
const line = Object.keys(step3.componentProperties as Props).find((k) => k.split('#')[0] === 'connector')!;
const setLine = (v: boolean): void => (step3.setProperties as (p: object) => void)({ [line]: v });
const COPIES = 25;
const copies = Array.from({ length: COPIES }, (_, i) => {
  const inst = { id: `8:${i + 1}`, name: `Checkout ${i + 1}`, type: 'INSTANCE', parent: { type: 'PAGE', name: 'Page' } } as unknown as Kid;
  inst.children = [{ id: `I8:${i + 1};${String(step3.id)}`, name: 'step3', type: 'INSTANCE', parent: inst,
    get componentProperties() { return step3.componentProperties; }, setProperties: () => { throw new Error('in setProperties: refused'); } } as unknown as Kid];
  return inst;
});
(first as unknown as { getInstancesAsync: () => Promise<Kid[]> }).getInstancesAsync = async () => copies;
const NOT = (i: number): string => `steps instance "Checkout ${i}": step3 connector could not be kept on (Error: in setProperties: refused)`;
const EVERY = copies.map((_, i) => NOT(i + 1));

const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-26T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const log = console.log;
const logged: string[] = [];
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) { logged.push(a.join(' ')); return; } log(...a); };
await import('./src/main');
const until = async <T,>(get: () => T | undefined, ms = 40_000): Promise<T | null> => {
  for (const t0 = Date.now(); Date.now() - t0 < ms; await new Promise((r) => setTimeout(r, 2))) { const v = get(); if (v !== undefined) return v; }
  return null;
};
const post = (m: unknown): void => (shim.ui as { onmessage: (m: unknown) => void }).onmessage(m);
const send = async (m: unknown, kind: string): Promise<any> => { posted.length = 0; post(m); return until(() => posted.find((x) => x?.type === 'refused' || x?.type === kind)); };
const lastRun = async (): Promise<any> => {
  const c = envelope('activity', { limit: 1 });
  posted.length = 0;
  post({ type: 'agent-command', command: c });
  return (await until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === c.id)))?.result?.result?.data?.runs?.[0];
};
post({ type: 'ui-ready' });
post({ type: 'agent-link', on: true });

{
  const c = await send({ type: 'update-check-request', defs: ['steps'] }, 'update-check');
  const u = await send({ type: 'update-sets', defs: ['steps'], previewHash: c?.previewHash, handEdits: 'keep' }, 'component-update-result');
  const said = (u?.lines ?? []).find((l: string) => /still differ/.test(l)) ?? '';
  ok(said.startsWith(`steps: ${COPIES} fields still differ from what Prism3 expects — ${EVERY.slice(0, 3).join('; ')}; ….`), `main/line: the result's line is as it was, three copies and the count (${JSON.stringify(u?.headline)}; ${said.slice(0, 200)})`);
  ok(EVERY.every((x) => logged.some((l) => l.split('\n').includes(x))), `#4421 main/console: every one of the ${COPIES} copies is in the console (${EVERY.filter((x) => logged.some((l) => l.includes(x))).length})`);
  const run = await lastRun();
  const reasons = (run?.problems ?? []).find((p: any) => p.set === 'steps')?.reasons ?? [];
  ok(EVERY.every((x) => reasons.includes(x)), `#4421 main/run log: and in the run log, past the 20 a set's misses are cut at (${reasons.length}; ${JSON.stringify(reasons.slice(-1))})`);
}
{
  // The line goes back on, and every variant reads due again. Once the update has written its sets, the brand the panel sent
  // stops reading: nothing in the file fails, only what `main.ts` does after.
  setLine(true);
  for (const m of steps.children as any[]) m.setSharedPluginData('prism3', 'memberStamp', m.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
  let written = false;
  const input = new Proxy((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3, { get: (t, k) => { if (written && k === 'rtlComponents') throw new Error('the brand went away'); return Reflect.get(t, k); } });
  const c = await send({ type: 'update-check-request', defs: ['steps'], input }, 'update-check');
  const ui = shim.ui as { postMessage: (m: unknown) => void }, tell = ui.postMessage;
  ui.postMessage = (m) => { const p = m as { type?: string; phase?: string }; if (p?.type === 'run-progress' && p.phase === 'finish') written = true; tell(m); };
  logged.length = 0;
  const u = await send({ type: 'update-sets', defs: ['steps'], previewHash: c?.previewHash, handEdits: 'overwrite', input }, 'component-update-result');
  ui.postMessage = tell;
  const lines: string[] = u?.lines ?? [];
  ok(written && lines.some((l) => l === 'The update failed: Error: the brand went away. What is listed below was done before it.') && u.ok === false && lines.some((l) => l.includes(NOT(1))) && EVERY.every((x) => logged.some((l) => l.split('\n').includes(x))),
    `#4421 main/failed after: a throw once the update has returned still names the copies, in the result and in the console (${JSON.stringify(u?.headline)}; ${lines.join(' | ').slice(0, 400)})`);
}
console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
