/**
 * #5896 — A VARIANT EDITED BY HAND, WHERE THE UPDATE MERGES IT INTO ANOTHER, THROUGH THE REAL `main.ts`: the check, then
 * `update-sets`, each posted to the plugin as the panel posts it.
 *
 *   npx tsx apps/plugin/test-merged-edits.ts
 *
 * THE WORLD: a NavItem set as an earlier Prism3 built it, four variants on `selection` × `size`. Today's plan has no `size`,
 * so the update merges each small variant into the medium one and removes it.
 *
 * INDEPENDENCE (docs/34): names, counts and colors are typed here; what is read is the document and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · `ownWork` always null (no edit is seen, as before) → `keep/check`, `keep/kept`, `keep/instance`;
 *   · the read of a variant with no record dropped (`!m.baseline`) → `held/no record`;
 *   · `theirs` dropped → `description/kept`; `setByHand` dropped from it → `attached/kept`; a style's own underline read as an
 *     edit → `attached/style's underline`;
 *   · `cantTell` dropped from `ownWork` → `held/accepted`, `old links/kept`; its `reactions` part alone → `old links/kept`;
 *   · `unlikeTwin` always empty → `accepted earlier/kept`;
 *   · how a stopped update left it read, not its record → `held/a stopped update`;
 *   · `face` not compared → `overwrite/edited since`; left out of the preview hash → `overwrite/noted since`;
 *   · the record read without the links Prism3 added since (`linkedLate`), at the check or before the write → `late links/merged`;
 *   · its measures and nested parts left in `faceMark` → `overwrite/redrawn since`;
 *   · `faceOf` without the fields `setByHand` reads → `during/attached`;
 *   · the `UPDATING_KEY` branch dropped (`editsOn` alone) → `part-way/kept`;
 *   · the read before the write dropped (the check's `own` trusted) → `late/kept`;
 *   · the second `ownIfChanged` dropped → `during/kept`;
 *   · `inPrism3` always false → `nested/follows`;
 *   · Prism3's marks left on the variant → `keep/marks`;
 *   · the breaking list not filtered → `published/not breaking`;
 *   · `sameNested` always false → `whole run/link`, `whole run/nav item`, `split run/nav item`;
 *   · a part an upgraded record couldn't prove always a doubt (`same` dropped) → `upgraded/merged`;
 *   · `setInside` always empty → `inside/bold`, `inside/color`; its values not compared → `inside/color`;
 *   · an edit on the variant that stays read as this one's (`there`) → `stays edited/merged`; `other` not read → `stays edited/nested`;
 *   · the medium one's edit taken as the whole reason the two differ (`builtWith` always true) → `accepted earlier, both edited/kept`;
 *     always false → `accepted earlier, both edited/merged`; without the field digest → the same, for the corner radius;
 *   · the run's own check not asked about an `other` part (`changedInRun`), or `retypedSince` dropped → `during/nested`;
 *   · a throw after the move not caught where it left something out → `stopped/named`; `moveOut` stopping at a refused name → `moved/unnamed`;
 *   · a color with no variable not told from one with (`drawn`) → `inside/recolored`;
 *   · an unsure variant not holding its set → `held/…`;
 *   · an instance that stays still carried (`keptOn` not read) → `kept/label line`;
 *   · `keepProperties` not run → `kept/properties`.
 */
import { figmaInstances, makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { leaveMember, markUnproven, writeBaseline } from './src/member-baseline';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

console.log('An edited variant an update merges away is kept (#5896)');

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
const isRed = (m: any): boolean => JSON.stringify(m.fills).includes('"r":0.8');
const here = (m: any): boolean => !m.removed && page.children.includes(m);
const inSet = (): string[] => setOf().children.map((m: Node) => String(m.name));
const clean = (): boolean => inSet().length === 48 && !inSet().some((n) => n.includes('size='));

console.log('control: nothing edited');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED);
  const { check, res, lines } = await run('keep');
  ok(check?.sets?.[0]?.handEdited === 0 && !check.sets[0].rebuilds && wrote(res) && small.removed === true && placed.mainComponent === med && clean() && lines.some((l) => l.includes('2 merged into another member')),
    `control/merged: both small variants merge as before, and the instance moves (${lines[0]})`);
}

console.log('a red fill and a layer on the small variant');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), current = member(SMALL_CUR), id = small.id, key = small.key;
  const other = place(current, screens), med = member('selection=selected, size=medium');
  red(small); markUnproven(small);
  const note = shim.createFrame(); note.name = 'my note'; small.appendChild(note);
  const { check, res, lines } = await run('keep');
  ok(check?.sets?.[0]?.handEdited === 1 && String(check.sets[0].rebuilds).includes(SMALL) && !String(check.sets[0].rebuilds).includes(SMALL_CUR),
    `keep/check: the check counts the edited variant and names it, and only it (${check?.sets?.[0]?.handEdited}; ${check?.sets?.[0]?.rebuilds})`);
  ok(here(small) && small.id === id && small.key === key && isRed(small) && small.children.some((c: Node) => c.name === 'my note'),
    `keep/kept: with Keep it is the same component, beside the set, with its red fill and its layer (${small.name}; ${small.removed ? 'removed' : 'there'})`);
  ok(placed.mainComponent === small, `keep/instance: the instance placed on a screen still points at it (${placed.mainComponent?.name})`);
  ok(current.removed === true && other.mainComponent === med && clean() && wrote(res), `keep/rest: the unedited small variant merges, its instance moves, and the set is today's 48 (${inSet().length}; ${res?.headline})`);
  ok(lines.some((l) => l.includes('1 variant moved out of the set and kept') && l.includes(`"${small.name}"`)) && small.name === `nav-item ${SMALL} (edited)`, `keep/named: the result names it under the name it has now (${lines.find((l) => l.includes('moved out'))})`);
  ok(small.x + small.width <= 0 && small.x + small.width <= setOf().x, `keep/place: it sits clear of the set, to its left (${small.x} + ${small.width}; the set at ${setOf().x})`);
  ok(['memberStamp', 'memberAsBuilt', 'memberUpdating', 'memberLeftAt', 'memberUnproven'].every((k) => !small.getSharedPluginData('prism3', k)), 'keep/marks: none of Prism3\'s marks are left on it');
  const again = await run('overwrite');
  ok(again.check?.sets?.[0]?.upToDate === true && here(small) && isRed(small) && clean(), `keep/again: the next check reads the set up to date, and a second run with Overwrite leaves the variant (${JSON.stringify(again.check?.sets?.[0])})`);
}

console.log('the other choices');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED); red(small);
  const { res } = await run('overwrite');
  ok(wrote(res) && small.removed === true && placed.mainComponent === med && clean(), `overwrite/merged: with Overwrite the edit the check named goes, and the instance moves (${res?.headline})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  onSave = () => { small.annotations = [{ label: 'Ask first' }]; };
  const { check, lines } = await run('overwrite');
  ok(check?.sets?.[0]?.handEdited === 1 && here(small) && lines.some((l) => l.includes(String(small.name))), `overwrite/edited since: one listed as edited, then edited again once the run began, is kept with Overwrite (${small.name})`);
}
{
  // An earlier set in the same run redraws what this one nests, so the variant is another width and its nested part another size.
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  const nested = below(small).filter((n) => n.type === 'INSTANCE') as any[];
  onSave = () => { small.resize(small.width + 7, small.height); for (const i of nested) { i.name = 'size=medium'; i.fills = []; } };
  await run('overwrite');
  ok(nested.length > 0 && small.removed === true, `overwrite/redrawn since: what an earlier set of the run redraws in it is no edit, and it merges (${nested.length} nested)`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); small.annotations = [{ label: 'Ask' }];
  const check = await send({ type: 'update-check-request', defs: ['nav-item'] }, ['update-check']);
  small.annotations = [{ label: 'Ask first' }];
  const res = await send({ type: 'update-sets', defs: ['nav-item'], previewHash: check.previewHash, handEdits: 'overwrite' }, ['component-update-result']);
  ok(!small.removed && setOf().children.includes(small) && String(res?.headline).startsWith('✗'), `overwrite/noted since: its note rewritten between the check and the click, the update is refused and asks for a new check (${res?.headline}; ${res?.lines?.[0]})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  await run('accept');
  ok(here(small) && isRed(small) && clean(), 'accept/kept: with Accept it is kept too');
}

console.log('what an as-built record can not show');
{
  const { member } = await fresh();
  const small = member(SMALL); red(small); small.setSharedPluginData('prism3', 'memberAsBuilt', '');
  const { check } = await run('keep');
  ok(here(small) && isRed(small) && String(check?.sets?.[0]?.rebuilds).includes(SMALL), `no record/kept: a variant with no record is named and kept (${check?.sets?.[0]?.rebuilds})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); small.description = 'Use on dense pages';
  await run('keep');
  ok(here(small) && small.description === 'Use on dense pages', 'description/kept: a description written on it keeps it');
}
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
    ['truncation', 'text', (n) => { n.textTruncation = 'ENDING'; }], ['bold over the style', 'text', (n) => { n.getStyledTextSegments = () => [{ textStyleOverrides: [{ type: 'SEMANTIC_WEIGHT' }] }]; }],
  ];
  const lost: string[] = [];
  let runs = 0;
  for (const [name, on, edit] of SET) for (const inside of on === 'both' ? [false, true] : [on === 'text']) {
    const { member } = await fresh();
    const small = member(SMALL);
    await edit(inside ? below(small).find((n) => n.type === 'TEXT') : small);
    const { check } = await run('keep'); runs++;
    if (!here(small) || check?.sets?.[0]?.handEdited !== 1) lost.push(`${name}${inside ? ' on a layer' : ''}`);
  }
  ok(runs === 25 && !lost.length, `attached/kept: each of ${runs} keeps the variant and is counted (lost: ${lost.join(', ') || 'none'})`);
}
{
  // Figma reads a text style's underline off every layer that uses it, as Link's variants do.
  const { member, placed } = await fresh();
  underlined = true;
  const small = member(SMALL), med = member(MED);
  for (const n of below(setOf())) if (n.type === 'TEXT') (n as any).textDecoration = 'UNDERLINE';
  await run('keep');
  underlined = false;
  ok(small.removed === true && placed.mainComponent === med, "attached/style's underline: an underline from the text style is no edit, and the variant merges");
}
// A record taken with a person's edit already in it can't show that edit. Accept and Adopt take one, and mark it.
for (const [row, stamp] of [['accepted', null], ['adopted', '0.1.0|adopted|1']] as const) {
  const { member, placed } = await fresh();
  const small = member(SMALL); red(small);
  if (stamp) small.setSharedPluginData('prism3', 'memberStamp', stamp); else markUnproven(small);
  await writeBaseline(small);
  const { check, lines } = await run('keep');
  ok(here(small) && isRed(small) && placed.mainComponent === small && String(check?.sets?.[0]?.rebuilds).includes(SMALL) && lines.some((l) => l.includes(`"${small.name}"`)),
    `${row}/kept: recolored, then recorded so, it is named by the check and kept (${check?.sets?.[0]?.rebuilds})`);
}
{
  // Accept as an earlier Prism3 did it: the record is taken again, and nothing marks it. And an update that stopped part-way.
  const note = (m: any): void => { const f = shim.createFrame(); f.name = 'my note'; m.appendChild(f); };
  const accepted: string[] = [], stopped: string[] = [];
  for (const [name, edit] of [['a red fill', red], ['a layer', note], ['red text', (m: any) => red(below(m).find((n) => n.type === 'TEXT'))], ['half opacity', (m: any) => { m.opacity = 0.5; }]] as [string, (m: any) => void][]) {
    for (const how of ['accepted', 'stopped']) {
      const { member } = await fresh();
      const small = member(SMALL);
      edit(small);
      if (how === 'accepted') await writeBaseline(small); else { small.setSharedPluginData('prism3', 'memberUpdating', '[]'); await leaveMember(small); }
      const { check } = await run('keep');
      if (!here(small) || !String(check?.sets?.[0]?.rebuilds).includes(SMALL)) (how === 'accepted' ? accepted : stopped).push(name);
    }
  }
  ok(!accepted.length, `accepted earlier/kept: each of 4 edits accepted with no mark left is seen beside the variant it merges into, and kept (lost: ${accepted.join(', ') || 'none'})`);
  ok(!stopped.length, `stopped earlier/kept: each of 4 on a variant an update stopped on is kept (lost: ${stopped.join(', ') || 'none'})`);
}
{
  // Property links Prism3 added after the record was written (#5984): no edit, and one beside them still counts.
  const merged: boolean[] = [];
  let links = 0;
  for (const edited of [false, true]) {
    const { member } = await fresh();
    const small = member(SMALL);
    const linked = below(small).filter((n) => Object.keys((n as any).componentPropertyReferences ?? {}).length) as any[], refs = linked.map((n) => n.componentPropertyReferences);
    links = linked.length;
    linked.forEach((n) => { n.componentPropertyReferences = null; });
    await writeBaseline(small);
    linked.forEach((n, i) => { n.componentPropertyReferences = refs[i]; });
    if (edited) red(small);
    await run('keep');
    merged.push(small.removed === true);
  }
  ok(links > 0 && merged.join() === 'true,false', `late links/merged: links its record misses are no edit, and it merges; with a red fill it is kept (${links} linked; ${merged.join(', ')})`);
}
{
  // A prototype link, over a record from before links were recorded.
  const link = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }];
  const kept: boolean[] = [];
  for (const linked of [true, false]) {
    const { member } = await fresh();
    const small = member(SMALL);
    await small.setReactionsAsync(linked ? link : []);
    const b = await writeBaseline(small) as { reactions?: unknown };
    delete b.reactions;
    small.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(b));
    await run('keep');
    kept.push(!small.removed && setOf().children.includes(small));
  }
  ok(kept[0] === true && kept[1] === false, `old links/kept: a link its record is too old to show leaves the set as it is, and with no link the variant merges (${kept.join(', ')})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); small.setSharedPluginData('prism3', 'memberUpdating', '[]'); red(small);
  await run('keep');
  ok(here(small) && isRed(small), 'part-way/kept: changed after a run that closed part-way through it, it is kept');
}

console.log('edits made after the check');
{
  const { member } = await fresh();
  const small = member(SMALL);
  onSave = () => red(small);
  const { check, lines } = await run('overwrite');
  ok(check?.sets?.[0]?.handEdited === 0 && here(small) && isRed(small) && lines.some((l) => l.includes(String(small.name))), `late/kept: an edit made once the run had begun is kept and named, Overwrite or not, since no one was shown it (${small.name})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL), list = small.getInstancesAsync;
  small.getInstancesAsync = async () => { red(small); return list(); };
  await run('keep');
  ok(here(small) && isRed(small), 'during/kept: so is one made while its instances are read');
}
{
  const lost: string[] = [];
  const EDITS: [string, (n: any) => void][] = [['an annotation', (n) => { n.annotations = [{ label: 'Ask first' }]; }], ['a link', (n) => { n.hyperlink = { type: 'URL', value: 'https://example.com' }; }],
    ['a lock', (n) => { n.locked = true; }], ['an export setting', (n) => { n.exportSettings = [{ format: 'PNG' }]; }]];
  for (const [name, edit] of EDITS) {
    const { member } = await fresh();
    const small = member(SMALL), list = small.getInstancesAsync;
    small.getInstancesAsync = async () => { edit(below(small).find((n) => n.type === 'TEXT')); return list(); };
    await run('keep');
    if (!here(small)) lost.push(name);
  }
  ok(EDITS.length === 4 && !lost.length, `during/attached: so is one its record wouldn't hold (lost: ${lost.join(', ') || 'none'})`);
}

console.log('where its instances are');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED); red(small);
  const own = shim.createComponentFromNode(shim.createFrame()); own.name = 'banner/x'; own.setSharedPluginData('prism3', 'memberStamp', '0|1|94'); deps.appendChild(own);
  const nested = place(small, own);
  await run('keep');
  ok(nested.mainComponent === med && placed.mainComponent === small, `nested/follows: an instance inside a component Prism3 built follows the merge, and a designer's stays (${nested.mainComponent?.name}; ${placed.mainComponent?.name})`);
}

console.log('a published set, and a move Figma refuses');
{
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  shim.publish(setOf(), 'CURRENT');
  const { lines } = await run('keep');
  const broke = lines.filter((l) => l.includes('merged into') && l.includes('and removed'));
  ok(broke.length === 1 && broke[0].includes(SMALL_CUR), `published/not breaking: the kept variant is not listed as removed, and the merged one is (${broke.join(' | ')})`);
}
{
  const { member, placed } = await fresh();
  const small = member(SMALL); red(small);
  const real = page.appendChild;
  page.appendChild = () => { throw new Error('in appendChild: the host refused'); };
  const { res } = await run('keep');
  page.appendChild = real;
  ok(String(res?.headline).includes('stopped') && !small.removed && setOf().children.includes(small) && isRed(small) && small.name === SMALL && placed.mainComponent === small, `refused/left: where Figma refuses the move, the update stops and the variant is as it was (${res?.headline})`);
  const again = await run('keep');
  ok(wrote(again.res) && here(small) && isRed(small) && clean(), `refused/next run: the next run keeps it and finishes the set (${again.res?.headline})`);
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
const loose = (): string[] => page.children.map((n) => String(n.name)).filter((n) => n.includes('(edited)'));
for (const [row, runs] of [['whole run', [CHAIN]], ['split run', [['icon'], ['focus-ring', 'link'], ['nav-item']]]] as [string, string[][]][]) {
  const { nav, links } = await chain();
  const small = nav(SMALL), current = nav(SMALL_CUR); red(small);
  const lines: string[] = [];
  for (const defs of runs) lines.push(...(await runOf(defs)).lines);
  ok(links.length === 2 && links.every((m) => m.removed === true) && lines.some((l) => l.startsWith('link: ') && l.includes('2 merged into another member')),
    `${row}/link: no Link variant was edited, only the icon they nest was renamed first, and both current-page ones merge (${links.filter((m) => m.removed).length} of ${links.length}; ${loose().join(' | ')})`);
  ok(current.removed === true && loose().join() === `nav-item ${SMALL} (edited)` && here(small) && isRed(small),
    `${row}/nav item: the untouched one merges beside the red one, which alone moves out, though the Link both nest was redrawn first (${loose().join(' | ')})`);
}
{
  const { nav } = await chain();
  const small = nav(SMALL), current = nav(SMALL_CUR);
  below(small).filter((n) => n.name === 'link').forEach((n: any) => n.editInside('label', { fontName: { family: 'Inter', style: 'Bold' }, fontWeight: 700 }));
  const { check } = await runOf(CHAIN);
  ok(String(check?.sets?.find((s: any) => s.def === 'nav-item')?.rebuilds).includes(SMALL) && here(small) && current.removed === true, `inside/bold: a label made bold inside the nested Link is named by the check, and its variant kept (${loose().join(' | ')})`);
}
{
  const { nav } = await chain();
  const small = nav(SMALL), current = nav(SMALL_CUR);
  // An icon's color is set inside the instance by Prism3 too, on every variant alike: the same is no edit, another color is.
  const BLUE = { ...RED, color: { r: 0, g: 0, b: 1 } };
  for (const m of [small, current, nav(MED), nav('selection=selected, size=medium')]) below(m).filter((n) => n.name === 'link').forEach((n: any) => n.editInside('label', { fills: [m === small ? RED : BLUE] }));
  await runOf(CHAIN);
  ok(here(small) && current.removed === true, `inside/color: a color inside the nested Link that only one size has keeps it, and one both have does not (${loose().join(' | ')})`);
}
{
  // Prism3 colors the arrow inside every Link by a variable, so both variants list a color there.
  const VAR = (id: string) => ({ ...RED, boundVariables: { color: { id } } });
  const icon = (m: any, paint: unknown): void => below(m).filter((n) => n.name === 'trailingVisual').forEach((n: any) => n.editInside('Vector', { fills: [paint] }));
  const says: string[] = [];
  for (const [mine, twins] of [[VAR('V:1'), VAR('V:1')], [RED, VAR('V:1')], [VAR('V:1'), RED], [VAR('V:2'), VAR('V:1')]]) {
    const { links } = await chain();
    const [cur] = links, stays = cur.parent.children.find((m: any) => m.name === String(cur.name).replace('selection=selected', 'selection=unselected'));
    icon(cur, mine); icon(stays, twins);
    const { check, lines } = await runOf(CHAIN);
    const named = String(check?.sets?.find((x: any) => x.def === 'link')?.rebuilds).includes(String(cur.name).replace(' (edited)', '').replace('link ', ''));
    says.push(cur.removed ? 'merged' : here(cur) ? `moved${named ? ', named' : ''}` : `held${named && lines.some((l) => l.startsWith('link: not updated')) ? ', named' : ''}`);
  }
  ok(says.join('; ') === 'merged; moved, named; merged; held, named', `inside/recolored: a current-page Link's arrow in the same variable merges; in a color of its own it is kept; where the one that stays was recolored it merges; in another variable no one can say, and the set is left (${says.join('; ')})`);
}
{
  // A page's instance, its name typed over the nested Link's label, on the variant that is kept.
  const { nav } = await chain();
  const small = nav(SMALL); red(small);
  const inst = place(small, screens), nested = below(small).find((n) => n.name === 'link') as any;
  const key = Object.keys(nested.componentProperties).find((k) => k.startsWith('label'))!;
  inst.children = [{ name: 'link', type: 'INSTANCE', parent: inst, componentProperties: { ...nested.componentProperties, [key]: { type: 'TEXT', value: 'Typed by me' } }, getMainComponentAsync: async () => nested.mainComponent }];
  const { lines } = await runOf(CHAIN);
  ok(here(small) && inst.mainComponent === small && inst.children[0].componentProperties[key].value === 'Typed by me' && !lines.some((l) => l.includes('has no "label" property')), `kept/label line: an instance that stays on the kept variant keeps its text, and no line says the update failed to move it (${lines.filter((l) => l.includes('label')).join(' | ')})`);
}

console.log('an edit on the variant that stays');
{
  const EDITS: [string, (m: any) => void][] = [['a red fill', red], ['a layer', (m) => { const f = shim.createFrame(); f.name = 'my note'; m.appendChild(f); }], ['half opacity', (m) => { m.opacity = 0.5; }], ['red text', (m) => red(below(m).find((n) => n.type === 'TEXT'))]];
  const wrong: string[] = [];
  for (const [name, edit] of EDITS) for (const both of [false, true]) {
    const { member } = await fresh();
    const small = member(SMALL), med = member(MED); edit(med); if (both) red(small);
    const { check } = await run('keep');
    const line = String(check?.sets?.[0]?.rebuilds);
    if (both ? !here(small) || !line.includes(SMALL) : small.removed !== true || line.includes('size=small') || loose().length) wrong.push(`${name}${both ? ', and the small one red' : ''}`);
  }
  ok(!wrong.length, `stays edited/merged: each of 4 edits on the medium one leaves the untouched small one to merge, and a small one red as well is kept (wrong: ${wrong.join('; ') || 'none'})`);
}
{
  // The nested Link of the medium one switched by hand, in a run that redraws every Link first, and in the run after one that did.
  const out: string[] = [];
  for (const runs of [[CHAIN], [['icon'], ['focus-ring', 'link'], ['nav-item']]]) {
    const { nav } = await chain();
    const small = nav(SMALL), link = below(nav(MED)).find((n) => n.name === 'link') as any;
    link.setProperties({ [Object.keys(link.componentProperties).find((k) => k.startsWith('trailing icon'))!]: true });
    for (const defs of runs) await runOf(defs);
    out.push(small.removed ? 'merged' : setOf().children.includes(small) ? 'left in the set' : 'moved out');
  }
  ok(out.join('; ') === 'merged; left in the set', `stays edited/nested: an edit in the medium one's nested Link never moves the untouched small one out: it merges, or, once an earlier run has redrawn both, the set is left (${out.join('; ')})`);
}

{
  // Accepted before #5862, so the small one's record holds its red as built, and then the medium one edited too.
  const BLUE = { ...RED, color: { r: 0, g: 0, b: 1 } };
  // A record as #5266 found them: no digest of each field, so only a layer's whole hash can answer.
  const dated = (m: any): void => { const { fields: _f, fv: _v, ...b } = JSON.parse(m.getSharedPluginData('prism3', 'memberAsBuilt')); m.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(b)); };
  const EDITS: [string, (m: any) => void][] = [['half opacity', (m) => { m.opacity = 0.5; }], ['blue', (m) => { m.fills = [BLUE]; }], ['half opacity and a corner radius', (m) => { m.opacity = 0.5; m.cornerRadius = 21; }]];
  const lost: string[] = [], held: string[] = [];
  for (const [name, edit] of EDITS) for (const old of [false, true]) for (const accepted of [true, false]) {
    if (old && !accepted && name.includes('radius')) continue; // no digest, and its whole hash moved: held, as `lost` has it
    const { member, placed } = await fresh();
    const small = member(SMALL), med = member(MED), row = `${name}${old ? ', an old record' : ''}`;
    if (accepted) { red(small); await writeBaseline(small); }
    if (old) { dated(small); dated(med); }
    edit(med);
    const { check, lines } = await run('keep');
    if (!accepted) { if (small.removed !== true) held.push(row); continue; }
    if (small.removed || !isRed(small) || placed.mainComponent !== small || !String(check?.sets?.[0]?.rebuilds).includes(SMALL) || !lines.some((l) => l.includes(SMALL))) lost.push(row);
  }
  ok(!lost.length, `accepted earlier, both edited/kept: a red accepted with no mark is never merged away because the medium one was edited too, and the check and the result name it (lost: ${lost.join('; ') || 'none'})`);
  ok(!held.length, `accepted earlier, both edited/merged: with nothing on the small one, the same edits on the medium one still leave it to merge (kept: ${held.join('; ') || 'none'})`);
}
{
  // The medium one's nested Link edited before the check, and the small one's while the version saves.
  const prop = (m: any, name: string, value: unknown): void => { const l = below(m).find((n) => n.name === 'link') as any; l.setProperties({ [Object.keys(l.componentProperties).find((k) => k.startsWith(name))!]: value }); };
  const says = (m: any): string => JSON.stringify((below(m).find((n) => n.name === 'link') as any).componentProperties);
  const out: string[] = [];
  for (const how of ['keep', 'overwrite']) {
    const { nav } = await chain();
    const small = nav(SMALL);
    prop(nav(MED), 'trailing icon', true);
    if (how === 'overwrite') red(small);
    onSave = () => prop(small, 'label', 'Typed by me');
    const { lines } = await runOf(CHAIN, how);
    out.push(here(small) && says(small).includes('Typed by me') && lines.some((l) => l.includes(`"${small.name}"`)) ? 'kept' : 'lost');
  }
  ok(out.join() === 'kept,kept', `during/nested: a label typed in its nested Link once the run began is kept and named, with the medium one's Link edited too, and with Overwrite where the check listed another edit on it (${out.join()})`);
}

console.log('a run that stops after the move, and the next one');
{
  const { member, placed } = await fresh();
  const small = member(SMALL), med = member(MED), was = med.name; red(small);
  let refuse = true;
  Object.defineProperty(med, 'name', { configurable: true, get: () => was, set: () => { if (refuse) throw new Error('in set_name: the host refused'); } });
  const { res, lines } = await run('keep');
  ok(String(res?.headline).includes('stopped') && here(small) && isRed(small) && placed.mainComponent === small && lines.some((l) => l.includes('moved out of the set and kept') && l.includes(`"${small.name}"`)),
    `stopped/named: where Figma refuses a write after the move, the result still names the variant that left (${res?.headline}; ${lines.find((l) => l.includes('moved out'))})`);
  refuse = false;
  Object.defineProperty(med, 'name', { configurable: true, writable: true, enumerable: true, value: was });
  const name = small.name, again = await run('overwrite');
  ok(wrote(again.res) && here(small) && isRed(small) && small.name === name && placed.mainComponent === small && clean(), `stopped/next run: the next run finishes the set and leaves that variant alone, even with Overwrite (${again.res?.headline}; ${inSet().length})`);
}
{
  const { member } = await fresh();
  const small = member(SMALL); red(small);
  Object.defineProperty(small, 'name', { configurable: true, get: () => SMALL, set: () => { throw new Error('in set_name: the host refused'); } });
  const { lines } = await run('keep');
  ok(here(small) && isRed(small) && !small.getSharedPluginData('prism3', 'memberStamp') && clean() && lines.some((l) => l.includes('moved out of the set and kept') && l.includes(`"${SMALL}"`)), `moved/unnamed: where Figma refuses its new name, it is still out, kept and named as it is (${lines.find((l) => l.includes('moved out'))})`);
}

console.log('a variant nothing can check');
/** A record upgraded from an earlier format says which parts it couldn't prove. */
const unprovenAt = (m: any, path: string): void => m.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify({ ...JSON.parse(m.getSharedPluginData('prism3', 'memberAsBuilt')), unproven: [path] }));
{
  const { member } = await fresh();
  const small = member(SMALL); unprovenAt(small, 'content/leadingVisual');
  const { res } = await run('keep');
  ok(wrote(res) && small.removed === true && clean(), `upgraded/merged: a nested part its record couldn't prove is no doubt where the variant that stays has it the same (${res?.headline})`);
}
for (const [row, spoil] of [['no record', (m: any) => m.setSharedPluginData('prism3', 'memberAsBuilt', '')], ['accepted', (m: any) => markUnproven(m)], ['a stopped update', async (m: any) => { m.setSharedPluginData('prism3', 'memberUpdating', '[]'); m.cornerRadius = 21; await leaveMember(m); }]] as [string, (m: any) => unknown][]) {
  const { member, placed } = await fresh();
  const small = member(SMALL), was = inSet().join(); await spoil(small);
  const { check, res, lines } = await run('keep');
  const same = inSet().join() === was && placed.mainComponent === small && !loose().length;
  ok(same && String(check?.sets?.[0]?.rebuilds).includes(SMALL) && String(res?.headline).startsWith('✗') && lines.some((l) => l.includes("can't check for hand edits") && l.includes(SMALL)),
    `held/${row}: the set is left exactly as it is, and the check and the result both name the variant (${res?.headline}; ${lines[0]})`);
  const over = await run('overwrite');
  ok(wrote(over.res) && small.removed === true && clean(), `held/${row}, overwrite: with Overwrite it merges and the set is updated (${over.res?.headline})`);
}

console.log('a kept variant\'s own properties');
{
  // Figma: a variant's properties are its set's, so out of the set it has none, and its layers' links are gone.
  const { member } = await fresh();
  const small = member(SMALL), text = below(small).filter((n) => n.type === 'TEXT' && (n as any).componentPropertyReferences?.characters) as any[];
  const key = text[0].componentPropertyReferences.characters as string, inst = place(small, screens);
  inst.componentProperties = { [key]: { type: 'TEXT', value: 'Reports' } };
  const given: Record<string, unknown>[] = []; inst.setProperties = (v: Record<string, unknown>) => { given.push(v); };
  red(small);
  const real = page.appendChild;
  page.appendChild = function (this: typeof page, c: Node) {
    const out = (c as any).parent?.type === 'COMPONENT_SET';
    real.call(this, c);
    if (!out) return;
    const defs: Record<string, unknown> = {};
    for (const n of [c, ...below(c)]) if ((n as any).componentPropertyReferences) {
      let refs: Record<string, string> | null = null;
      Object.defineProperty(n, 'componentPropertyReferences', { configurable: true, get: () => refs, set: (v) => { if (Object.values(v ?? {}).some((k) => !(String(k) in defs))) throw new Error('Could not find a component property'); refs = v; } });
    }
    Object.defineProperty(c, 'componentPropertyDefinitions', { configurable: true, get: () => defs });
    (c as any).addComponentProperty = (name: string, type: string, defaultValue: unknown) => { const id = `${name}#9:${Object.keys(defs).length}`; defs[id] = { type, defaultValue }; return id; };
  };
  await run('keep');
  page.appendChild = real;
  const defs = Object.keys(small.componentPropertyDefinitions), label = defs.find((k) => k.startsWith('label#'));
  ok(here(small) && !!label && text.every((t) => t.componentPropertyReferences?.characters === label) && defs.length === new Set(defs.map((k) => k.split('#')[0])).size && given.some((v) => v[label!] === 'Reports'),
    `kept/properties: out of the set it has its label property again, linked to its text, and an instance its own value (${defs.join(', ')}; ${JSON.stringify(given)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
