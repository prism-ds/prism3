/**
 * #5896 — A VARIANT EDITED BY HAND, WHERE THE UPDATE MERGES IT INTO ANOTHER, THROUGH THE REAL `main.ts`: the check, then
 * `update-sets`, each posted to the plugin as the panel posts it.
 *
 *   npx tsx apps/plugin/test-merged-edits.ts
 *
 * THE WORLD: a NavItem set as an earlier Prism3 built it, four variants on `selection` × `size`. Today's plan has no `size`,
 * so the update merges each small variant into the medium one and removes it. Where a small one was edited by hand, or nothing
 * can say, the whole set waits: nothing in it is written.
 *
 * INDEPENDENCE (docs/34): names, counts and colors are typed here; what is read is the document and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · `ownWork` always null → `keep/waits`, `attached/waits`; in doubt read as built (`cantTell` dropped) → `doubt/waits`, `old links/waits`;
 *   · a field compared with nothing, as before (`setByHand` for `setByHandOver`) → `host's own/every …`, `host's own/whole run`;
 *   · a layer only the merging one has never compared → `host's own/one`; always counted → `host's own/every layer`;
 *   · the set not refused before it is written (`waitsFor` left out beside `preflight`) → `keep/waits`, `accept/waits`;
 *   · the read inside the run dropped → `during/waits`; its last look alone → the same, for an edit made as the instances are read;
 *   · Overwrite taking what no one was shown (`faceMark` not compared) → `during/edited again`; `retypedSince` dropped → `during/nested`;
 *   · its measures and nested parts left in `faceMark` → `overwrite/redrawn since`; `face` left out of the preview hash → `overwrite/noted since`;
 *   · `unlikeTwin` always empty → `doubt/waits`; `builtWith` always true → `accepted earlier, both edited/waits`, always false → `…/merged`;
 *   · `sameNested` always false → `whole run/link`, `split run/link`; `insideOnly` always false → `inside/…`;
 *   · the record read without the links Prism3 added since (`linkedLate`) → `late links/merged`.
 */
import { figmaInstances, makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { faceOf, leaveMember, markUnproven, writeBaseline } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

console.log('A set waits where an update would merge away an edited variant (#5896)');

/* ── the plans: NavItem as main ships it, and the four-variant set an earlier Prism3 built ── */
const next = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'nav-item')!, null), { swapTarget: SWAP_TARGET });
const older = next.filter((p) => p.coord.orientation === 'horizontal' && p.coord.expansion === 'none' && p.coord.state === 'rest').flatMap((p) =>
  ['medium', 'small'].map((size) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    const c = q.coord as Record<string, string>;
    delete c.orientation; delete c.expansion; delete c.state;
    q.gridAxisOrder = q.gridAxisOrder.filter((a) => !['orientation', 'expansion', 'state'].includes(a));
    q.size = size;
    return q;
  }));
const SMALL = 'selection=unselected, size=small', SMALL_CUR = 'selection=selected, size=small', MED = 'selection=unselected, size=medium';
/* …and the file as an earlier Prism3 left it, for a run over several sets: the icon under its old name, Link with `selection`,
   and a nav item that nests Link. */
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === id)!, null), { swapTarget: SWAP_TARGET });
const oldIcon = plansOf('icon').filter((p) => p.coord.name === 'placeholder').map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; (q.coord as Record<string, string>).name = 'FPO-default-icon'; return q; });
const linkNow = plansOf('link');
const oldLink = linkNow.filter((p) => p.coord.style === 'standalone' && p.coord.weight === 'default' && p.coord.surface === 'default' && p.coord.tone === 'interactive' && p.coord.state === 'rest' && ['medium', 'small'].includes(String(p.size)))
  .flatMap((p) => ['unselected', 'selected'].map((selection) => {
    const q = JSON.parse(JSON.stringify(p).replaceAll('icon/placeholder', 'icon/FPO-default-icon')) as AnatomyPlan, c = q.coord as Record<string, string>;
    delete c.tone; c.selection = selection; q.gridAxisOrder = q.gridAxisOrder.map((a) => (a === 'tone' ? 'selection' : a));
    return q;
  }));
const oldNav = older.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  Object.assign(q.root, { paints: undefined, bound: { itemSpacing: 'space/0' }, children: [{ name: 'link', type: 'NESTED_INSTANCE', nestTarget: 'link', nestVariant: { style: 'standalone', weight: 'default', surface: 'default', selection: q.coord.selection, size: q.size, state: 'rest' }, nestExpose: ['state'], bound: {}, children: [] }] });
  return q;
});
const all = [...next, ...older, ...oldIcon, ...oldLink, ...linkNow, ...plansOf('icon'), ...plansOf('focus-ring')];

/* ── the host: the shared shim, plus what a document has ── */
type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
type ShimPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; parent: unknown; children: Node[]; appendChild(c: Node): void; insertChild(i: number, c: Node): void; findOne(p: (n: unknown) => boolean): unknown; findAllWithCriteria(c: Criteria): Node[] };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const pages: ShimPage[] = [];
const detach = (c: Node): void => { const p = c.parent as { children?: Node[] } | null | undefined; const i = p?.children?.indexOf(c) ?? -1; if (i >= 0) p!.children!.splice(i, 1); };
const mkPage = (name: string): ShimPage => {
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
const page = mkPage('Components'), screens = mkPage('Screens'), deps = mkPage('Dependencies');
const planComps = (n: AnatomyPlan['root']): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as AnatomyPlan['root'][]).flatMap(planComps),
];
const shim = makeShim({
  liveVars: new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']),
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, wrapNode: figmaInstances(page as never), liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>(), sharedData = new Map<string, string>();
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
const posted: any[] = [];
const empty = async () => [];
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  createPage: () => { const p = mkPage(''); p.parent = root; return p; },
  setCurrentPageAsync: async () => undefined,
  listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty,
});
for (const name of [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])]) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}

const stubs = [...deps.children];

// What a person does while the run saves its version, after the check it repeats and before its first write.
let onSave = (): void => undefined;
let underlined = false; // whether the file's text styles are underlined
const host = new Proxy({}, {
  get: (_t, k) => (k === 'getStyleByIdAsync' ? async (id: string) => { const s = await shim.getStyleByIdAsync?.(id); return underlined ? { name: s?.name ?? id, textDecoration: 'UNDERLINE' } : s; } : k === 'saveVersionHistoryAsync' ? async () => { onSave(); return { id: 'v' }; } : shim[k as string]),
  set: (_t, k, v) => { shim[k as string] = v; return true; }, has: (_t, k) => k in shim,
});
const g = globalThis as Record<string, unknown>;
g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
await import('./src/main');
const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  for (const t0 = Date.now(); Date.now() - t0 < ms; await new Promise((res) => realTimeout(res, 2))) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
  }
  return null;
};

const RED = { type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true };
const setOf = (): any => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'nav-item');
/** An instance as the host holds one: it points at its main, `swapComponent` re-points it, and the main can list it. */
const placedOn = new Map<Node, Node[]>();
const place = (main: any, on: { appendChild(c: Node): void }): any => {
  const i = Object.assign(shim.createFrame(), { type: 'INSTANCE', name: 'Nav item', mainComponent: main, getMainComponentAsync: async function (this: any) { return this.mainComponent; }, swapComponent(this: any, c: Node) { this.mainComponent = c; } });
  on.appendChild(i);
  placedOn.set(main, [...(placedOn.get(main) ?? []), i]);
  main.getInstancesAsync = async () => (placedOn.get(main) ?? []).filter((x: any) => x.mainComponent === main);
  return i;
};
/** A fresh file holding the older set, and one instance of the small variant on a screen. */
const fresh = async (): Promise<{ member: (n: string) => any; placed: any }> => {
  page.children.splice(0); screens.children.splice(0); deps.children.splice(0, deps.children.length, ...stubs); sharedData.clear(); pluginData.clear();
  onSave = () => undefined;
  const r = await applyComponentPlan(older, shim as never);
  if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
  setOf().parent = page;
  const member = (n: string): any => setOf().children.find((m: Node) => m.name === n);
  return { member, placed: place(member(SMALL), screens) };
};
const run = async (handEdits: string): Promise<{ check: any; res: any; lines: string[] }> => {
  const check = await send({ type: 'update-check-request', defs: ['nav-item'] }, ['update-check']);
  const said = posted.filter((m) => m?.type === 'component-update-result').flatMap((m) => m.lines ?? []);
  const res = await send({ type: 'update-sets', defs: ['nav-item'], previewHash: check?.previewHash, handEdits }, ['component-update-result']);
  return { check: { ...check, said }, res, lines: res?.lines ?? [] };
};
/** The run went through. The fixture has no label templates, so it can end on a warning about those. */
const wrote = (r: any): boolean => r?.type === 'component-update-result' && !String(r.headline).startsWith('✗');
const red = (m: any): void => { m.fills = [{ ...RED }]; };
const inSet = (): string[] => setOf().children.map((m: Node) => String(m.name));
const clean = (): boolean => inSet().length === 48 && !inSet().some((n) => n.includes('size='));

/** Everything on the set, and where its placed instance points: unchanged, the update wrote nothing there. */
const state = (placed?: any): string => JSON.stringify([setOf().children.map((m: any) => [faceOf(m, new Set()), ['memberStamp', 'memberAsBuilt', 'memberUpdating', 'memberLeftAt', 'memberUnproven'].map((k) => m.getSharedPluginData('prism3', k))]), setOf().name, setOf().componentPropertyDefinitions, placed?.mainComponent?.name, page.children.length]);
const WAITS = "This set won't update as it is. It merges away";
const row = (r: { check: any }, def = 'nav-item'): string => String(r.check?.sets?.find((s: any) => s.def === def)?.rebuilds ?? '');
/** The set waited: unchanged, and the check and the result both name the variant, and no other. */
const waited = (r: { check: any; lines: string[] }, was: string, placed: any, name = SMALL, others = [SMALL, SMALL_CUR].filter((x) => x !== name)): string => [
  ...(state(placed) === was ? [] : ['the set was written']), ...(row(r).includes(WAITS) && row(r).includes(name) ? [] : ['not named by the check']),
  ...(r.lines.some((l) => l.startsWith('nav-item: not updated. It merges away') && l.includes(name)) ? [] : [`not named by the result (${r.lines[0]})`]), ...(others.some((x) => row(r).includes(x)) ? ['another named'] : []),
].join(', ');
const merges = (small: any): boolean => small.removed === true && clean();

console.log('nothing edited, and one variant edited');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED);
  const { check, res, lines } = await run('keep');
  ok(check?.sets?.[0]?.handEdited === 0 && !check.sets[0].rebuilds && wrote(res) && merges(small) && placed.mainComponent === med && lines.some((l) => l.includes('2 merged into another member')),
    `control/merged: both small variants merge, and the instance moves (${lines[0]})`);
}
for (const how of ['keep', 'accept']) {
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED); red(small);
  const note = shim.createFrame(); note.name = 'my note'; small.appendChild(note);
  const was = state(placed), r = await run(how), wrong = waited(r, was, placed);
  ok(!wrong && r.check.sets[0].handEdited === 1, `${how}/waits: a red fill and a layer on one small variant, and the whole set is left as it is, with it named (${wrong || row(r)})`);
  const over = await run('overwrite');
  ok(wrote(over.res) && merges(small) && placed.mainComponent === med, `${how}/overwrite: Overwrite for the set then merges it (${over.res?.headline})`);
}
{
  const { member, placed } = await fresh();
  const small = member(SMALL); red(small);
  await run('keep');
  page.appendChild(small); small.name = 'my nav item';
  const was = faceOf(small, new Set()), r = await run('keep');
  ok(wrote(r.res) && clean() && !small.removed && faceOf(small, new Set()) === was && placed.mainComponent === small, `keep/moved out: once a person moves it out of the set, the set updates and leaves it alone (${r.res?.headline})`);
}

console.log('what a record can not show');
{
  // What the record doesn't hold, one at a time, on the variant and on a layer inside it.
  const LINK = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }];
  const SET: [string, 'root' | 'text' | 'both', (n: any) => unknown][] = [
    ['an annotation', 'both', (n) => { n.annotations = [{ label: 'Ask first' }]; }], ['an export setting', 'both', (n) => { n.exportSettings = [{ format: 'PNG' }]; }],
    ['a layout guide', 'root', (n) => { n.layoutGrids = [{ pattern: 'GRID', sectionSize: 8 }]; }], ['a link', 'text', (n) => { n.hyperlink = { type: 'URL', value: 'https://example.com' }; }],
    ['an underline', 'text', (n) => { n.textDecoration = 'UNDERLINE'; n.getStyledTextSegments = () => [{ textStyleOverrides: [{ type: 'TEXT_DECORATION' }] }]; }], ['a dev status', 'root', (n) => { n.devStatus = { type: 'READY_FOR_DEV' }; }], ['a mask', 'text', (n) => { n.isMask = true; }],
    ['a rotation', 'both', (n) => { n.rotation = 5; }], ['a blend mode', 'both', (n) => { n.blendMode = 'MULTIPLY'; }], ['a prototype link inside', 'text', (n) => n.setReactionsAsync(LINK)],
    ['a lock', 'both', (n) => { n.locked = true; }], ['dashes', 'root', (n) => { n.dashPattern = [4, 4]; }], ['corner smoothing', 'root', (n) => { n.cornerSmoothing = 0.6; }],
    ['a pinned mode', 'root', (n) => { n.explicitVariableModes = { 'C:1': '1:0' }; }], ['motion', 'root', (n) => { n.animationStyles = [{ id: 'A:1' }]; }], ['a color style', 'root', (n) => { n.fillStyleId = 'S:1'; }],
    ['a stroke cap', 'root', (n) => { n.strokeCap = 'ROUND'; }], ['which layer is in front', 'root', (n) => { n.itemReverseZIndex = true; }],
    ['truncation', 'text', (n) => { n.textTruncation = 'ENDING'; }], ['bold over the style', 'text', (n) => { n.getStyledTextSegments = () => [{ textStyleOverrides: [{ type: 'SEMANTIC_WEIGHT' }] }]; }], ['a description', 'root', (n) => { n.description = 'Use on dense pages'; }],
  ];
  const lost: string[] = [];
  let runs = 0;
  for (const [name, on, edit] of SET) for (const inside of on === 'both' ? [false, true] : [on === 'text']) {
    const { member, placed } = await fresh();
    const small = member(SMALL);
    await edit(inside ? below(small).find((n) => n.type === 'TEXT') : small);
    const was = state(placed), r = await run('keep'); runs++;
    if (waited(r, was, placed)) lost.push(`${name}${inside ? ' on a layer' : ''}`);
  }
  ok(runs === 26 && !lost.length, `attached/waits: each of ${runs} leaves the set as it is, with the variant named (lost: ${lost.join(', ') || 'none'})`);
}
{
  // Figma reads a text style's underline off every layer that uses it, as Link's variants do.
  const { member } = await fresh();
  underlined = true;
  const small = member(SMALL);
  for (const n of below(setOf())) if (n.type === 'TEXT') (n as any).textDecoration = 'UNDERLINE';
  await run('keep');
  underlined = false;
  ok(merges(small), "attached/style's underline: an underline from the text style is no edit, and the variant merges");
}
/** A record as #5266 found them: no digest of each field, so only a layer's whole hash can answer. */
const dated = (m: any): void => { const { fields: _f, fv: _v, ...b } = JSON.parse(m.getSharedPluginData('prism3', 'memberAsBuilt')); m.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(b)); };
const note = (m: any): void => { const f = shim.createFrame(); f.name = 'my note'; m.appendChild(f); };
const redText = (m: any): void => red(below(m).find((n) => n.type === 'TEXT'));
{
  // A record that may hold a person's edit as built, or none: each leaves the set.
  const CASES: [string, (m: any) => unknown][] = [
    ['no record', (m) => m.setSharedPluginData('prism3', 'memberAsBuilt', '')], ['accepted, and marked', async (m) => { red(m); markUnproven(m); await writeBaseline(m); }], ['marked, with nothing to see', (m) => markUnproven(m)],
    ['adopted', async (m) => { red(m); m.setSharedPluginData('prism3', 'memberStamp', '0.1.0|adopted|1'); await writeBaseline(m); }],
    ['a stopped update', async (m) => { m.setSharedPluginData('prism3', 'memberUpdating', '[]'); m.cornerRadius = 21; await leaveMember(m); }], ['a closed update', (m) => { m.setSharedPluginData('prism3', 'memberUpdating', '[]'); red(m); }],
    ...([['a red fill', red], ['a layer', note], ['red text', redText], ['half opacity', (m: any) => { m.opacity = 0.5; }]] as [string, (m: any) => void][]).flatMap(([name, edit]): [string, (m: any) => unknown][] => [
      [`${name}, accepted with no mark`, async (m) => { edit(m); await writeBaseline(m); }], [`${name}, where an update stopped`, async (m) => { edit(m); m.setSharedPluginData('prism3', 'memberUpdating', '[]'); await leaveMember(m); }]]),
  ];
  const lost: string[] = [];
  for (const [name, spoil] of CASES) {
    const { member, placed } = await fresh();
    await spoil(member(SMALL));
    const was = state(placed), r = await run('keep'), wrong = waited(r, was, placed);
    if (wrong) lost.push(`${name}: ${wrong}`);
  }
  ok(CASES.length === 14 && !lost.length, `doubt/waits: each of ${CASES.length} records that can't show whether it was edited leaves the set, with the variant named (${lost.join('; ') || 'all wait'})`);
}
{
  // Property links Prism3 added after the record was written (#5984): no edit, and one beside them still counts.
  const merged: boolean[] = [];
  for (const edited of [false, true]) {
    const { member } = await fresh();
    const small = member(SMALL);
    const linked = below(small).filter((n) => Object.keys((n as any).componentPropertyReferences ?? {}).length) as any[], refs = linked.map((n) => n.componentPropertyReferences);
    linked.forEach((n) => { n.componentPropertyReferences = null; });
    await writeBaseline(small);
    linked.forEach((n, i) => { n.componentPropertyReferences = refs[i]; });
    if (edited) red(small);
    await run('keep');
    merged.push(linked.length > 0 && small.removed === true);
  }
  ok(merged.join() === 'true,false', `late links/merged: links its record misses are no edit, and it merges; with a red fill the set waits (${merged.join(', ')})`);
}
{
  // A prototype link, over a record from before links were recorded.
  const link = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }], merged: boolean[] = [];
  for (const linked of [true, false]) {
    const { member } = await fresh();
    const small = member(SMALL);
    await small.setReactionsAsync(linked ? link : []);
    const b = await writeBaseline(small) as { reactions?: unknown };
    delete b.reactions;
    small.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(b));
    await run('keep');
    merged.push(small.removed === true);
  }
  ok(merged.join() === 'false,true', `old links/waits: a link its record is too old to show leaves the set, and with no link the variant merges (${merged.join(', ')})`);
}
{
  // A record upgraded from an earlier format says which parts it couldn't prove.
  const { member } = await fresh();
  const small = member(SMALL);
  small.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify({ ...JSON.parse(small.getSharedPluginData('prism3', 'memberAsBuilt')), unproven: ['content/leadingVisual'] }));
  await run('keep');
  ok(merges(small), "upgraded/merged: a nested part its record couldn't prove is no doubt where the variant that stays has it the same");
}

console.log('edits made after the check, Overwrite included');
{
  const small = (): any => setOf().children.find((m: Node) => m.name === SMALL), text = (): any => below(small()).find((n) => n.type === 'TEXT');
  const EDITS: [string, () => void][] = [['a red fill', () => red(small())], ['an annotation on a layer', () => { text().annotations = [{ label: 'Ask first' }]; }], ['a link', () => { text().hyperlink = { type: 'URL', value: 'https://example.com' }; }], ['a lock', () => { text().locked = true; }], ['an export setting', () => { text().exportSettings = [{ format: 'PNG' }]; }]];
  const wrong: string[] = [];
  let runs = 0;
  for (const [name, edit] of EDITS) for (const how of ['keep', 'overwrite']) for (const when of ['as the version saves', 'as its instances are read', 'as the other one’s are']) {
    const { member, placed } = await fresh();
    let was = '';
    const make = (): void => { edit(); was = state(placed); };
    if (when === 'as the version saves') onSave = make;
    else { const m = member(when === 'as its instances are read' ? SMALL : SMALL_CUR), list = m.getInstancesAsync ?? (async () => []); m.getInstancesAsync = async () => { if (!was) make(); return list(); }; }
    const r = await run(how); runs++;
    const said = r.lines.some((l) => l.startsWith('nav-item: not updated. It merges away 1 variant') && l.includes(SMALL));
    if (r.check.sets[0].handEdited || !was || state(placed) !== was || !said) wrong.push(`${name}, ${how}, ${when}`);
  }
  ok(runs === 30 && !wrong.length, `during/waits: each of 5 edits made at 3 moments of the run, with Keep and with Overwrite, leaves the set as it was with the variant named (${wrong.join('; ') || 'all wait'})`);
}
{
  const { member, placed } = await fresh();
  const small = member(SMALL); red(small);
  let was = '';
  onSave = () => { small.annotations = [{ label: 'Ask first' }]; was = state(placed); };
  const r = await run('overwrite');
  ok(r.check.sets[0].handEdited === 1 && state(placed) === was && r.lines.some((l) => l.includes(SMALL)), 'during/edited again: one the check listed, edited again once the run began, makes the set wait with Overwrite');
}
{
  // An earlier set in the same run redraws what this one nests, so the variant is another width and its nested part another size.
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  const nested = below(small).filter((n) => n.type === 'INSTANCE') as any[];
  onSave = () => { small.resize(small.width + 7, small.height); for (const i of nested) { i.name = 'size=medium'; i.fills = []; } };
  await run('overwrite');
  ok(nested.length > 0 && merges(small), 'overwrite/redrawn since: what an earlier set of the run redraws in it is no edit, and Overwrite merges it');
}
{
  const { member } = await fresh();
  const small = member(SMALL); small.annotations = [{ label: 'Ask' }];
  const check = await send({ type: 'update-check-request', defs: ['nav-item'] }, ['update-check']);
  small.annotations = [{ label: 'Ask first' }];
  const res = await send({ type: 'update-sets', defs: ['nav-item'], previewHash: check.previewHash, handEdits: 'overwrite' }, ['component-update-result']);
  ok(!small.removed && String(res?.headline).startsWith('✗'), `overwrite/noted since: its note rewritten between the check and the click, the update is refused and asks for a new check (${res?.headline})`);
}

console.log('a run that writes what the set nests first, as Update file does');
/** The earlier file, built: icon, focus ring, Link (4) and nav item (4) on the page itself, with no stand-ins beside them. */
const chain = async (): Promise<{ nav: (n: string) => any; links: any[] }> => {
  await fresh();
  page.children.splice(0);
  deps.children.splice(0, deps.children.length, ...deps.children.filter((c) => !/^(icon\/placeholder|icon\/FPO|focus-ring$|link$)/.test(String(c.name))));
  for (const [plans, o] of [[oldIcon, { emitAsComponents: true }], [plansOf('focus-ring'), {}], [oldLink, {}], [oldNav, {}]] as const) {
    const r = await applyComponentPlan(plans as AnatomyPlan[], shim as never, o as never);
    if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
    for (const c of page.children) c.parent = page as never;
  }
  // A page's own search answers with bare nodes; a ring's variant makes its instance as the file's search has it.
  const rings = (shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((x) => x.name === 'focus-ring').children as any[];
  for (const m of page.children.find((n) => n.name === 'focus-ring')!.children as any[]) m.createInstance ??= () => rings.find((x) => x.name === m.name).createInstance();
  const link = page.children.find((n) => n.name === 'link') as any;
  return { nav: (n) => setOf().children.find((m: Node) => m.name === n), links: link.children.filter((m: Node) => String(m.name).includes('selection=selected')) };
};
const CHAIN = ['icon', 'focus-ring', 'link', 'nav-item'];
const runOf = async (defs: string[], handEdits = 'keep'): Promise<{ check: any; res: any; lines: string[] }> => {
  const check = await send({ type: 'update-check-request', defs }, ['update-check']);
  const res = await send({ type: 'update-sets', defs, previewHash: check?.previewHash, handEdits }, ['component-update-result']);
  return { check, res, lines: res?.lines ?? [] };
};
const RUNS: [string, string[][]][] = [['whole run', [CHAIN]], ['split run', [['icon'], ['focus-ring', 'link'], ['nav-item']]]];
for (const [how, runs] of RUNS) for (const edited of [false, true]) {
  const { nav, links } = await chain();
  const small = nav(SMALL), current = nav(SMALL_CUR); if (edited) red(small);
  let last: any;
  for (const defs of runs) last = await runOf(defs);
  ok(links.length === 2 && links.every((m) => m.removed === true), `${how}/link: no Link variant was edited, only the icon they nest was renamed first, and both current-page ones merge${edited ? ', beside a nav item that waits' : ''}`);
  ok(edited ? !small.removed && !current.removed && last.lines.some((l: string) => l.startsWith('nav-item: not updated.') && l.includes(SMALL) && !l.includes(SMALL_CUR)) : small.removed === true && current.removed === true,
    `${how}/nav item: ${edited ? 'with one red, the set waits and names that one alone' : 'both small ones merge'}, though the Link they nest was redrawn first (${last.lines.find((l: string) => l.startsWith('nav-item: '))})`);
}
{
  // Set inside a nested component: Prism3 colors the arrow inside every Link by a variable, so both variants list a color there.
  const VAR = (id: string) => ({ ...RED, boundVariables: { color: { id } } });
  const icon = (m: any, paint: unknown): void => below(m).filter((n) => n.name === 'trailingVisual').forEach((n: any) => n.editInside('Vector', { fills: [paint] }));
  const says: string[] = [];
  for (const [mine, twins] of [[VAR('V:1'), VAR('V:1')], [RED, VAR('V:1')], [VAR('V:1'), RED], [VAR('V:2'), VAR('V:1')]]) {
    const { links } = await chain();
    const [cur] = links, stays = cur.parent.children.find((m: any) => m.name === String(cur.name).replace('selection=selected', 'selection=unselected'));
    icon(cur, mine); icon(stays, twins);
    const r = await runOf(CHAIN);
    says.push(cur.removed ? 'merges' : row(r, 'link').includes(cur.name) ? 'waits' : 'not named');
  }
  ok(says.join() === 'merges,waits,merges,waits', `inside/recolored: an arrow in the same variable merges; in a color of its own the set waits; where the one that stays was recolored it merges; in another variable no one can say, and the set waits (${says.join()})`);
  const { nav } = await chain();
  const small = nav(SMALL);
  below(small).filter((n) => n.name === 'link').forEach((n: any) => n.editInside('label', { fontName: { family: 'Inter', style: 'Bold' }, fontWeight: 700 }));
  const r = await runOf(CHAIN);
  ok(!small.removed && row(r).includes(SMALL) && !row(r).includes(SMALL_CUR), `inside/bold: a label made bold inside the nested Link makes the set wait, with that variant named (${row(r)})`);
}

console.log('what Figma itself puts on every layer');
{
  // The two live failures: untouched variants read as edited. The stand-in gives most of these fields no value at all, so here
  // each one in turn holds a value no build wrote, or can't be read, on every variant of both sets, as a real file's may.
  const some = [1], HOST: [string, unknown][] = [['annotations', some], ['devStatus', { type: 'X' }], ['exportSettings', some], ['locked', true], ['isMask', true], ['layoutGrids', some], ['explicitVariableModes', { a: '1' }], ['cornerSmoothing', 0.6], ['dashPattern', some],
    ['fillStyleId', 'S:x'], ['strokeStyleId', 'S:x'], ['variableWidthStrokeProperties', { widthProfile: 'UNIFORM' }], ['itemReverseZIndex', true], ['animations', { a: 1 }], ['animationStyles', some], ['hyperlink', { type: 'X' }], ['openTypeFeatures', { CALT: true }],
    ['blendMode', 'OTHER'], ['strokeCap', 'OTHER'], ['strokeJoin', 'OTHER'], ['counterAxisAlignContent', 'OTHER'], ['textTruncation', 'OTHER'], ['leadingTrim', 'OTHER'], ['relativeTransform', [[-1, 0, 3], [0, 1, 4]]], ['rotation', 5], ['complexStrokeProperties', { type: 'BRUSH' }]];
  const { links } = await chain();
  // Link's current-page variants held a bar, a layer the ones that stay don't have.
  for (const m of links) { const bar = shim.createFrame(); bar.name = 'bar'; m.appendChild(bar); await writeBaseline(m); }
  const sets = [setOf(), links[0].parent] as any[];
  red(sets[0].children.find((m: any) => m.name === SMALL));
  const oddly = async (nodes: any[], fields: [string, unknown][], unread: boolean): Promise<string> => {
    const were = nodes.map((n) => fields.map(([f]) => Object.getOwnPropertyDescriptor(n, f)));
    for (const n of nodes) for (const [f, value] of fields) Object.defineProperty(n, f, unread ? { configurable: true, get: () => { throw new Error(`in get_${f}: refused`); } } : { configurable: true, writable: true, value });
    const r = { check: await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']) };
    nodes.forEach((n, i) => fields.forEach(([f], k) => { if (were[i][k]) Object.defineProperty(n, f, were[i][k]!); else delete n[f]; }));
    return `${/merges away (\d+)/.exec(row(r, 'link'))?.[1] ?? 0} Link, ${/merges away (\d+)/.exec(row(r))?.[1] ?? 0} nav`;
  };
  const all = sets.flatMap((s) => s.children.flatMap((m: any) => [m, ...below(m)])), ONE = { bar: below(links[0]).find((n) => n.name === 'bar'), variant: links[0], nested: below(links[0]).find((n) => n.type === 'INSTANCE') };
  for (const [where, nodes] of [['every layer', all], ['every variant', all.filter((n) => n.type === 'COMPONENT')], ['every nested component', all.filter((n) => n.type === 'INSTANCE')]] as [string, any[]][]) {
    const got = [await oddly(nodes, HOST, false), await oddly(nodes, HOST, true)];
    ok(HOST.length === 26 && got.every((x) => x === '0 Link, 1 nav'), `host's own/${where}: 26 fields set there, or unreadable, name no Link, and of the nav items only the red one (${got.join('; ')})`);
  }
  const wrong: string[] = [];
  let asked = 0;
  for (const one of HOST) for (const [name, unread] of [['bar', false], ['variant', false], ['nested', false], ['variant', true]] as const) {
    asked++;
    const got = await oddly([ONE[name]], [one], unread);
    if (got !== '1 Link, 1 nav') wrong.push(`${one[0]}${unread ? ' unread' : ''} on one ${name}: ${got}`);
  }
  ok(asked === 104 && !wrong.length, `host's own/one: each of them on one variant alone, on what it nests or on the bar only it has, makes its set wait (${wrong.slice(0, 3).join('; ') || 'all wait'}; ${wrong.length} wrong)`);
}
{
  // The same through a whole run, whose read before the write moved out 64 untouched variants in the first live failure.
  const { nav, links } = await chain();
  const small = nav(SMALL), current = nav(SMALL_CUR);
  for (const m of [...setOf().children, ...links[0].parent.children] as any[]) for (const n of [m, ...below(m)] as any[]) {
    Object.defineProperty(n, 'strokeCap', { configurable: true, writable: true, value: 'OTHER' });
    Object.defineProperty(n, 'animations', { configurable: true, get: () => { throw new Error('in get_animations: refused'); } });
  }
  await runOf(CHAIN);
  ok(links.every((m) => m.removed === true) && small.removed === true && current.removed === true, "host's own/whole run: with one field set and one unreadable on every layer, every untouched variant still merges");
}

console.log('an edit on the variant that stays');
{
  const EDITS: [string, (m: any) => void][] = [['a red fill', red], ['a layer', note], ['half opacity', (m) => { m.opacity = 0.5; }], ['red text', redText]];
  const wrong: string[] = [];
  for (const [name, edit] of EDITS) for (const both of [false, true]) {
    const { member } = await fresh();
    const small = member(SMALL); edit(member(MED)); if (both) red(small);
    const r = await run('keep');
    if (both ? small.removed || !row(r).includes(SMALL) : !merges(small) || row(r).includes(WAITS)) wrong.push(`${name}${both ? ', and the small one red' : ''}`);
  }
  ok(!wrong.length, `stays edited/merged: each of 4 edits on the medium one leaves the untouched small one to merge, and with the small one red as well the set waits (wrong: ${wrong.join('; ') || 'none'})`);
}
const prop = (m: any, name: string, value: unknown): void => { const l = below(m).find((n) => n.name === 'link') as any; l.setProperties({ [Object.keys(l.componentProperties).find((k) => k.startsWith(name))!]: value }); };
{
  // The nested Link of the medium one switched by hand, in a run that redraws every Link first, and in the run after one that did.
  const out: string[] = [];
  for (const [, runs] of RUNS) {
    const { nav } = await chain();
    const small = nav(SMALL); prop(nav(MED), 'trailing icon', true);
    for (const defs of runs) await runOf(defs);
    out.push(small.removed ? 'merges' : 'waits');
  }
  ok(out.join() === 'merges,waits', `stays edited/nested: an edit in the medium one's nested Link leaves the small one to merge, or, once an earlier run has redrawn both and no one can say, the set waits (${out.join()})`);
}
{
  // Accepted before #5862, so the small one's record holds its red as built, and then the medium one edited too.
  const BLUE = { ...RED, color: { r: 0, g: 0, b: 1 } };
  const EDITS: [string, (m: any) => void][] = [['half opacity', (m) => { m.opacity = 0.5; }], ['blue', (m) => { m.fills = [BLUE]; }], ['half opacity and a corner radius', (m) => { m.opacity = 0.5; m.cornerRadius = 21; }]];
  const lost: string[] = [], held: string[] = [];
  for (const [name, edit] of EDITS) for (const old of [false, true]) for (const accepted of [true, false]) {
    if (old && !accepted && name.includes('radius')) continue; // no digest, and its whole hash moved: it waits, as `lost` has it
    const { member } = await fresh();
    const small = member(SMALL), med = member(MED), at = `${name}${old ? ', an old record' : ''}`;
    if (accepted) { red(small); await writeBaseline(small); }
    if (old) { dated(small); dated(med); }
    edit(med);
    const r = await run('keep');
    if (accepted ? small.removed || !row(r).includes(SMALL) : small.removed !== true) (accepted ? lost : held).push(at);
  }
  ok(!lost.length, `accepted earlier, both edited/waits: a red accepted with no mark is never merged away because the medium one was edited too (lost: ${lost.join('; ') || 'none'})`);
  ok(!held.length, `accepted earlier, both edited/merged: with nothing on the small one, the same edits on the medium one leave it to merge (kept: ${held.join('; ') || 'none'})`);
}
{
  // The medium one's nested Link edited before the check, and the small one's while the version saves.
  const out: string[] = [];
  for (const how of ['keep', 'overwrite']) {
    const { nav } = await chain();
    const small = nav(SMALL);
    prop(nav(MED), 'trailing icon', true);
    if (how === 'overwrite') red(small);
    onSave = () => prop(small, 'label', 'Typed by me');
    const { lines } = await runOf(CHAIN, how);
    out.push(!small.removed && lines.some((l) => l.startsWith('nav-item: not updated.') && l.includes(SMALL)) ? 'waits' : 'lost');
  }
  ok(out.join() === 'waits,waits', `during/nested: a label typed in its nested Link once the run began makes the set wait, with the medium one's Link edited too, and with Overwrite where the check listed another edit on it (${out.join()})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
