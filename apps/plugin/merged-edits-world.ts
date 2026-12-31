/**
 * THE FILE `test-merged-edits.ts` AND `test-merged-edits-each.ts` READ (#5896): the older sets, built, and the real `main.ts` over
 * them. Names and colors are typed here, never read off the plugin (docs/34).
 */
import { figmaInstances, makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { faceOf } from './src/member-baseline';

let failed = 0, executed = 0;
export const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

/* ── the plans: NavItem as main ships it, and the four-variant set an earlier Prism3 built ── */
export const next = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'nav-item')!, null), { swapTarget: SWAP_TARGET });
export const older = next.filter((p) => p.coord.orientation === 'horizontal' && p.coord.expansion === 'none' && p.coord.state === 'rest').flatMap((p) =>
  ['medium', 'small'].map((size) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const c = q.coord as Record<string, string>;
    delete c.orientation; delete c.expansion; delete c.state;
    q.gridAxisOrder = q.gridAxisOrder.filter((a) => !['orientation', 'expansion', 'state'].includes(a));
    q.size = size;
    return q;
  }));
export const SMALL = 'selection=unselected, size=small', SMALL_CUR = 'selection=selected, size=small', MED = 'selection=unselected, size=medium';
/* …and the file as an earlier Prism3 left it, for a run over several sets: the icon under its old name, Link with `selection`,
   and a nav item that nests Link. */
export const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
export const oldIcon = plansOf('icon').filter((p) => p.coord.name === 'placeholder').map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.coord as Record<string, string>).name = 'FPO-default-icon'; return q; });
export const linkNow = plansOf('link');
export const oldLink = linkNow.filter((p) => p.coord.style === 'standalone' && p.coord.weight === 'default' && p.coord.surface === 'default' && p.coord.tone === 'interactive' && p.coord.state === 'rest' && ['medium', 'small'].includes(String(p.size)))
  .flatMap((p) => ['unselected', 'selected'].map((selection) => {
    const q = JSON.parse(JSON.stringify(p).replaceAll('icon/placeholder', 'icon/FPO-default-icon')) as AnatomyPlan, c = q.coord as Record<string, string>;
    delete c.tone; c.selection = selection; q.gridAxisOrder = q.gridAxisOrder.map((a) => (a === 'tone' ? 'selection' : a));
    return q;
  }));
export const oldNav = older.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  Object.assign(q.root, { paints: undefined, bound: { itemSpacing: 'space/0' }, children: [{ name: 'link', type: 'NESTED_INSTANCE', nestTarget: 'link', nestVariant: { style: 'standalone', weight: 'default', surface: 'default', selection: q.coord.selection, size: q.size, state: 'rest' }, nestExpose: ['state'], bound: {}, children: [] }] });
  return q;
});
/** Page nav as it was: a `size`, and the nav item each one nests in it. */
export const oldPageNav = plansOf('page-nav').slice(0, 1).flatMap((p) => ['medium', 'small'].map((size) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  q.coord = {} as never; q.gridAxisOrder = []; q.size = size;
  const walk = (n: any): void => { if (n.nestTarget === 'nav-item') n.nestVariant = { selection: n.nestVariant.selection, size }; (n.children ?? []).forEach(walk); };
  walk(q.root);
  return q;
}));
export const all = [...plansOf('page-nav'), ...oldPageNav, ...next, ...older, ...oldIcon, ...oldLink, ...linkNow, ...plansOf('icon'), ...plansOf('focus-ring'), ...plansOf('code-input-cell'), ...plansOf('provider-logo'), ...plansOf('flush-icon-button'), ...plansOf('tooltip'), ...plansOf('radio-control')];

/* ── the host: the shared shim, plus what a document has ── */
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown; findAllWithCriteria(c: Criteria): Node[] };
export const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
export const pages: ShimPage[] = [];
export const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
export const mkPage = (name: string): ShimPage => {
  const p: ShimPage = {
    id: `PAGE:${pages.length + 1}`, name, type: 'PAGE', isPageDivider: false, parent: null, children: [],
    appendChild(c) { detach(c); this.children.push(c); c.parent = this as unknown as Node; },
    insertChild(at, c) { detach(c); c.parent = this as unknown as Node; this.children.splice(Math.max(0, Math.min(at, this.children.length)), 0, c); },
    findOne(pred) { return this.children.find(pred) ?? null; },
    findAllWithCriteria(c) {
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
  };
  pages.push(p);
  return p;
};
export const page = mkPage('Components'), screens = mkPage('Screens'), deps = mkPage('Dependencies');
export const planComps = (n: AnatomyPlan['root']): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as AnatomyPlan['root'][]).flatMap(planComps),
];
/** What a test's Theme step has written: a variable's name, to the value it comes to now. */
export const themed: Record<string, unknown> = {};
export const shim = makeShim({
  varOverrides: themed,
  liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, wrapNode: figmaInstances(page as never), liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
export const root = shim.root as Record<string, unknown>;
export const pluginData = new Map<string, string>(), sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'merged edits', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(index, 0, child); child.parent = root; },
  appendChild: (child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.push(child); child.parent = root; },
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
});
for (const p of pages) p.parent = root;
export const posted: any[] = [];
export const empty = async () => [];
/** What Figma sends a plugin of an edit made since its last message. The edits here land on the nodes themselves, so it goes ahead of each check. */
const edited: ((e: unknown) => void)[] = [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: (ev: string, fn: (e: unknown) => void) => { if (ev === 'documentchange') edited.push(fn); },
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
});
for (const name of [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])]) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}

export const stubs = [...deps.children];

// What a person does while the run saves its version, after the check it repeats and before its first write.
// `underlined`: whether the file's text styles are.
export const during = { onSave: (): void => undefined, underlined: false };
export const host = new Proxy({}, {
  get: (_t, k) => (k === 'getStyleByIdAsync' ? async (id: string) => { const s = await shim.getStyleByIdAsync?.(id); return during.underlined ? { name: s?.name ?? id, textDecoration: 'UNDERLINE' } : s; } : k === 'saveVersionHistoryAsync' ? async () => { during.onSave(); return { id: 'v' }; } : shim[k as string]),
  set: (_t, k, v) => { shim[k as string] = v; return true; }, has: (_t, k) => k in shim,
});
const g = globalThis as Record<string, unknown>;
g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
const log = console.log;
export const said: string[] = []; // the run log
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) { said.push(a[0]); return; } log(...a); };
await import('./src/main');
const realTimeout = globalThis.setTimeout;
export const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  if ((msg as { type?: string }).type === 'update-check-request') for (const fn of edited) fn({ documentChanges: [{ type: 'PROPERTY_CHANGE', node: { type: 'FRAME' }, properties: ['fills'] }] });
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  for (const t0 = Date.now(); Date.now() - t0 < ms; await new Promise((res) => realTimeout(res, 2))) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
  }
  return null;
};

export const RED = { type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true };
export const setOf = (): any => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'nav-item');
/** An instance as the host holds one: it points at its main, `swapComponent` re-points it, and the main can list it. */
export const placedOn = new Map<Node, Node[]>();
export const place = (main: any, on: { appendChild(c: Node): void }): any => {
  const i = Object.assign(shim.createFrame(), { type: 'INSTANCE', name: 'Nav item', mainComponent: main, getMainComponentAsync: async function (this: any) { return this.mainComponent; }, swapComponent(this: any, c: Node) { this.mainComponent = c; } });
  on.appendChild(i);
  placedOn.set(main, [...(placedOn.get(main) ?? []), i]);
  main.getInstancesAsync = async () => (placedOn.get(main) ?? []).filter((x: any) => x.mainComponent === main);
  return i;
};
/** A fresh file holding the older set, and one instance of the small variant on a screen. */
export const fresh = async (): Promise<{ member: (n: string) => any; placed: any }> => {
  page.children.splice(0); screens.children.splice(0); deps.children.splice(0, deps.children.length, ...stubs); sharedData.clear(); pluginData.clear();
  during.onSave = () => undefined;
  const r = await applyComponentPlan(older, shim as never);
  if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
  setOf().parent = page;
  const member = (n: string): any => setOf().children.find((m: Node) => m.name === n);
  return { member, placed: place(member(SMALL), screens) };
};
export const run = async (handEdits: string): Promise<{ check: any; res: any; lines: string[] }> => {
  const check = await send({ type: 'update-check-request', defs: ['nav-item'] }, ['update-check']);
  const said = posted.filter((m) => m?.type === 'component-update-result').flatMap((m) => m.lines ?? []);
  const res = await send({ type: 'update-sets', defs: ['nav-item'], previewHash: check?.previewHash, handEdits }, ['component-update-result']);
  return { check: { ...check, said }, res, lines: res?.lines ?? [] };
};
/** The run went through. The fixture has no label templates, so it can end on a warning about those. */
export const wrote = (r: any): boolean => r?.type === 'component-update-result' && !String(r.headline).startsWith('✗');
export const red = (m: any): void => { m.fills = [{ ...RED }]; };
export const inSet = (): string[] => setOf().children.map((m: Node) => String(m.name));
export const clean = (): boolean => inSet().length === 48 && !inSet().some((n) => n.includes('size='));

/** Everything on the set, and where its placed instance points: unchanged, the update wrote nothing there. */
export const state = (placed?: any): string => JSON.stringify([setOf().children.map((m: any) => [faceOf(m, new Set()), ['memberStamp', 'memberAsBuilt', 'memberUpdating', 'memberLeftAt', 'memberUnproven'].map((k) => m.getSharedPluginData('prism3', k))]), setOf().name, setOf().componentPropertyDefinitions, placed?.mainComponent?.name, page.children.length]);
export const WAITS = "This set won't update as it is. It merges away";
export const row = (r: { check: any }, def = 'nav-item'): string => String(r.check?.sets?.find((s: any) => s.def === def)?.rebuilds ?? '');
/** The set waited: unchanged, and the check and the result both name the variant, and no other. */
export const waited = (r: { check: any; lines: string[] }, was: string, placed: any, name = SMALL, others = [SMALL, SMALL_CUR].filter((x) => x !== name)): string => [
  ...(state(placed) === was ? [] : ['the set was written']), ...(row(r).includes(WAITS) && row(r).includes(name) ? [] : ['not named by the check']),
  ...(r.lines.some((l) => l.startsWith('nav-item: not updated. It merges away') && l.includes(name)) ? [] : [`not named by the result (${r.lines[0]})`]), ...(others.some((x) => row(r).includes(x)) ? ['another named'] : []),
].join(', ');
export const merges = (small: any): boolean => small.removed === true && clean();

/** The earlier file, built: icon, focus ring, Link (4) and nav item (4) on the page itself, with no stand-ins beside them. */
export const chain = async (paged = false): Promise<{ nav: (n: string) => any; links: any[] }> => {
  await fresh();
  page.children.splice(0);
  deps.children.splice(0, deps.children.length, ...deps.children.filter((c) => !/^(icon\/placeholder|icon\/FPO|focus-ring$|link$|nav-item$)/.test(String(c.name))));
  for (const [plans, o] of [[oldIcon, { emitAsComponents: true }], [plansOf('focus-ring'), {}], [oldLink, {}], [oldNav, {}], ...(paged ? [[oldPageNav, {}] as const] : [])] as const) {
    const r = await applyComponentPlan(plans as AnatomyPlan[], shim as never, o as never);
    if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
    for (const c of page.children) c.parent = page as never;
  }
  // A page's own search answers with bare nodes; a ring's variant makes its instance as the file's search has it.
  const found = (set: string): any[] => (shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((x) => x.name === set).children;
  for (const set of ['focus-ring', 'link', 'nav-item']) for (const m of page.children.find((n) => n.name === set)!.children as any[]) m.createInstance ??= () => found(set).find((x) => x.name === m.name).createInstance();
  const link = page.children.find((n) => n.name === 'link') as any;
  // As on a real file, a Link variant lists the instances other sets nest of it, so merging it re-points those too.
  // A deleted component's are still among them (seen live, JOB 181): it has no parent and is on no page, and Figma lists what is in it.
  for (const m of [...link.children, ...(paged ? setOf().children : [])]) m.getInstancesAsync = async () => [page, ...pages.filter((p) => p !== page), ...shim._removed].flatMap((n: any) => [n, ...below(n)]).filter((n: any, i, l) => n.type === 'INSTANCE' && n._liveMain === m && l.indexOf(n) === i);
  return { nav: (n) => setOf().children.find((m: Node) => m.name === n), links: link.children.filter((m: Node) => String(m.name).includes('selection=selected')) };
};
export const CHAIN = ['icon', 'focus-ring', 'link', 'nav-item'];
export const runOf = async (defs: string[], handEdits = 'keep'): Promise<{ check: any; res: any; lines: string[] }> => {
  const check = await send({ type: 'update-check-request', defs }, ['update-check']);
  const res = await send({ type: 'update-sets', defs, previewHash: check?.previewHash, handEdits }, ['component-update-result']);
  return { check, res, lines: res?.lines ?? [] };
};
export const note = (m: any): void => { const f = shim.createFrame(); f.name = 'my note'; m.appendChild(f); };
export const redText = (m: any): void => red(below(m).find((n) => n.type === 'TEXT'));
/** The count a suite ends on. */
export const done = (): never => { console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`); process.exit(failed ? 1 : 0); };
