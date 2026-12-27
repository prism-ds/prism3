/**
 * THE FILE `test-size-removal.ts` AND `test-size-removal-table.ts` RUN IN (#5556): the scratch file, the brand's sizes, and
 * Update file's messages, sent to the real `main.ts` as the panel sends them. See the first suite's header.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type ComponentDef } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { SWAP_TARGET, prebuildDependencies } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { materializeForBrand } from './src/brand-def';
import { NS, persistInput } from './src/persist-figma';
import { RETAINED_KEY } from './src/update-plan';
import { materializerFor, sizePlanFor } from './src/brand-def';

let failed = 0;
let executed = 0;
export const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
export const j = JSON.stringify;
export const brand = Object.values(exampleBrands)[0] as unknown as BrandInput;
export const withSizes = (componentSizes?: Record<string, string[]>): BrandInput => { const { componentSizes: _, ...b } = brand as BrandInput & { componentSizes?: unknown }; return (componentSizes ? { ...b, componentSizes } : b) as BrandInput; };

type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
export const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
export const flat = (n: Node): Node[] => [n, ...below(n)];
const world = async () => {
  const hook = { arm: () => {} };
  const pages: any[] = [];
  const detach = (c: any): void => { const kids = c.parent?.children as Node[] | undefined; const i = kids?.indexOf(c) ?? -1; if (i >= 0) kids!.splice(i, 1); };
  const mkPage = (name: string): any => {
    const p = {
      id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null as unknown, children: [] as Node[],
      appendChild(c: any) { detach(c); this.children.push(c); c.parent = this; },
      insertChild(at: number, c: any) { detach(c); c.parent = this; this.children.splice(at, 0, c); },
      findOne(pred: (n: unknown) => boolean) { return this.children.find(pred) ?? null; },
      /** `_told`: what a node's data says, where a test makes the node refuse to say it. Figma still finds it by its key. */
      findAllWithCriteria(c: Criteria) {
        hook.arm(); // a variant the run just built can be instanced by the next set, as on the host
        return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
          && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!((n as any)._told ?? (n as any).getSharedPluginData)?.(c.sharedPluginData!.namespace, k))));
      },
    };
    pages.push(p);
    return p;
  };
  const page = mkPage('Components');
  const all = componentDefs.filter((d) => d.figmaProperties).flatMap((d) => { try { return figmaAnatomySet(materializeForBrand(d, brand), { swapTarget: SWAP_TARGET }); } catch { return []; } });
  const opts: Record<string, any> = {
    liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
  };
  const shim = makeShim(opts) as Record<string, any>;
  // The shim fixes its root's methods, so the world's root stands over it with a search of its own (`search.now`).
  const search = { now: shim.root.findAllWithCriteria.bind(shim.root) as (q: Criteria) => Node[] };
  const root = Object.create(shim.root, { findAllWithCriteria: { value: (q: Criteria) => search.now(q) } }) as Record<string, any>;
  shim.root = root;
  const data = new Map<string, string>();
  Object.defineProperty(root, 'children', { get: () => pages });
  Object.assign(root, {
    name: 'scratch', type: 'DOCUMENT',
    insertChild: (i: number, c: any) => { pages.splice(pages.indexOf(c), 1); pages.splice(i, 0, c); }, appendChild: (c: any) => { pages.push(c); },
    getSharedPluginData: (ns: string, k: string) => data.get(`${ns}:${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}:${k}`, v); },
    getPluginData: (k: string) => data.get(k) ?? '', setPluginData: (k: string, v: string) => { data.set(k, v); },
  });
  const posted: any[] = [];
  const empty = async () => [];
  Object.assign(shim, {
    showUI: () => undefined, ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, on: () => undefined,
    createPage: () => { const p = mkPage(''); p.parent = root; return p; }, setCurrentPageAsync: async () => undefined,
    listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
  });
  const cards = mkPage('Cards');
  for (const p of pages) p.parent = root;
  persistInput(root as never, brand);

  // `getInstancesAsync`, searched afresh each time it is asked, as Figma's is. The real `mainComponent` is a node or its name.
  const mainId = (n: any): string => { try { return String(n.mainComponent?.id ?? ''); } catch { return ''; } };
  const every = (): Node[] => pages.flatMap((p) => below(p));
  const uses = (c: any): Node[] => every().filter((n: any) => n.type === 'INSTANCE' && mainId(n) === c.id);
  let asked = 0;
  const builder = search.now as (q: Criteria) => Node[];
  // Every component can be instanced and asked for its instances, a set's variants too: the shim's own search gives a set's
  // variants as stand-ins, in order, so each live variant takes its stand-in's `createInstance`.
  const arm = (): void => {
    builder({ types: ['COMPONENT'] });
    const refs = builder({ types: ['COMPONENT_SET'] }) as any[];
    for (const st of every().filter((n) => n.type === 'COMPONENT_SET') as any[]) {
      const ref = refs.find((r) => r.name === st.name);
      st.children.forEach((c: any, i: number) => { if (!c.createInstance && ref?.children[i]) Object.defineProperty(c, 'createInstance', { configurable: true, enumerable: false, value: ref.children[i].createInstance }); });
    }
    for (const c of every().filter((n) => n.type === 'COMPONENT') as any[]) c.getInstancesAsync ??= async () => { asked++; return uses(c); };
  };
  const ready = hook;
  const card = (c: any, name = 'Card'): any => {
    const f = shim.createFrame(); f.name = name; cards.appendChild(f);
    const i = c.createInstance(); f.appendChild(i); if (!i.parent) i.parent = f;
    return i;
  };
  return { shim, opts, root, pages, posted, page, cards, uses, card, data, search, every, arm, hook: ready, asked: () => asked };
};

const g = globalThis as Record<string, any>;
g.__html__ = ''; g.PRISM3_DEV = false; g.PRISM3_BUILD = '2026-12-21T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

export const w = await world();
g.figma = w.shim;
await import('./src/main');
export const send = async (msg: unknown, kind: string): Promise<any> => {
  w.posted.length = 0;
  w.shim.ui.onmessage(msg);
  for (let i = 0; i < 20_000; i++) {
    const r = w.posted.find((m) => m?.type === 'refused' || m?.type === kind);
    if (r) return r;
    await new Promise((res) => setTimeout(res, 2));
  }
  return null;
};

/* ── building the file ─────────────────────────────────────────────────────────────────────────────────────── */
export const DEFS = ['checkbox-control', 'checkbox-row', 'tag', 'tag-group'];
export const project = (d: ComponentDef) => figmaAnatomySet(materializeForBrand(d, brand), { swapTarget: SWAP_TARGET });
export const make = async (d: ComponentDef) => { const r = await applyComponentPlan(project(d), w.shim as never, d.figmaProperties?.emitAsComponents ? { emitAsComponents: true } : {}); if (r.misses.length) throw new Error(`premise: ${d.id}: ${r.misses[0]}`); return r; };
for (const id of DEFS) {
  const d = componentDefs.find((x) => x.id === id)!;
  await prebuildDependencies(d, { defs: componentDefs, project, host: w.shim as never, build: make as never });
  await make(d);
}
// The shim's search answers a set with a stand-in the executor instantiates from; Figma answers the live node, as this does.
w.search.now = (q: Criteria): Node[] => { w.arm(); return w.pages.flatMap((p) => p.findAllWithCriteria(q)); };
w.hook.arm = w.arm;
w.arm();
export const set = (name: string): any => w.every().find((n) => n.type === 'COMPONENT_SET' && n.name === name);
export const kids = (name: string): any[] => set(name).children;
export const ofSize = (name: string, size: string): any[] => kids(name).filter((c) => String(c.name).split(', ').includes(`size=${size}`));
export const count = (): Record<string, number[]> => Object.fromEntries(DEFS.map((d) => [d, ['small', 'medium', 'large'].map((s) => ofSize(d, s).length)]));
export const START = { 'checkbox-control': [30, 30, 30], 'checkbox-row': [2, 2, 2], tag: [15, 15, 15], 'tag-group': [1, 1, 1] };
ok(j(count()) === j(START), `premise: every size is built (${j(count())})`);
export const drop = (n: any): void => { const k = n.parent.children; k.splice(k.indexOf(n), 1); };
/** The Checkbox and Tag families keep `sizes`; `undefined` keeps every size. Every member of a family together, so no kept
 *  parent asks for a size back. */
export const keep = (sizes?: string[], ids = ['checkbox-control', 'checkbox-row', 'checkbox-group', 'choice-tile-group', 'tag', 'tag-group']): void => persistInput(w.root as never, withSizes(sizes ? Object.fromEntries(ids.map((d) => [d, sizes])) : undefined));
export const check = (defs = DEFS): Promise<any> => send({ type: 'update-check-request', defs }, 'update-check');
export const update = async (c: any, tick: string[] | null, defs = DEFS): Promise<any> => { const r = await send({ type: 'update-sets', defs, previewHash: c.previewHash, handEdits: 'keep', ...(tick ? { dropSizes: tick } : {}) }, 'component-update-result'); w.arm(); return r; };
export const states = async (): Promise<Record<string, string>> => { const r = await send({ type: 'file-sets-request' }, 'file-sets'); return Object.fromEntries(DEFS.map((d) => [d, r.due[d]?.state])); };
export const says = (r: any, x: string): boolean => r.lines.includes(x);
export const row = (c: any, def: string): any => c.sets.find((x: any) => x.def === def);
export const retained = (name: string): string[] => JSON.parse(set(name).getSharedPluginData(NS, RETAINED_KEY) || '[]');
/** Every variant inside its set, no two overlapping. */
export const tidy = (name: string): string => {
  const st = set(name), k = kids(name);
  const out = k.filter((c) => c.x < 24 || c.y < 24 || c.x + c.width > st.width - 23 || c.y + c.height > st.height - 23).length;
  const hit = k.filter((a, i) => k.some((b, q) => q > i && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)).length;
  const slack = Math.round(st.height - Math.max(...k.map((c) => c.y + c.height)));
  return `${out} outside, ${hit} overlapping, ${slack} below`;
};
/** What each size the check offers to remove is, as posted. */
export const offer = (c: any): string => j(c.sizes?.offer ?? []);
export const finish = (): void => {
  console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
  if (failed) process.exit(1);
};

await update(await check(), null); // the first run records each set in the ledger
