/**
 * #5012 — A SET MOVED ON ITS PAGE, THROUGH THE REAL `main.ts` (owner decisions Q5012.1 B, Q5012.2 A, 2026-12-17).
 *
 *   npx tsx apps/plugin/test-update-moved-main.ts
 *
 * THE MAC CHECK (JOB 133, real Figma): the owner dragged the Button set elsewhere on its page. The panel's Update file
 * read "Nothing to write", while the bridge's dry run named 41 labels, a backdrop and a usage panel to draw. The panel
 * checks only the sets the ledger reads due (`dueOf`), and nothing the ledger holds sees where a set sits.
 *
 * THE WORLD: two sets built under today's engine and revision, recorded current, with their canvas labels drawn by the
 * real draw (`drawFurniture`) from the real templates (`ensureFurnitureTemplates`). Usage panels are off in Docs, so the
 * labels are the only furniture; the panel's own place is read by the pure arms at the end.
 *
 * INDEPENDENCE (docs/34): where the labels should end up is typed here as their place before the move plus the move's
 * own offset, never read off `planFurniture` or `furnitureDue`. The due read is parsed by the panel's `toHostMessage`,
 * scoped by its `dueSetsOf`, and worded by its `UPDATE_COPY`.
 *
 * #6636: its last arm reads the check's `moves` on the same file (`moves/none`, `moves/one`, `moves/about`). Removing
 * `checkSets`' `moves` field (`main.ts`) fails `moves/one` and `moves/about`.
 *
 * Mutations this fails by name (each run on this suite, 2026-12-18):
 *   · `dueOf`'s moved arm removed (`as-built-ledger.ts`) → `moved/recount`, `moved/due`, `moved/check`, `moved/run`;
 *   · `drawFurniture` writes no mark (`canvas-furniture.ts`) → `fixture`, `moved/recount`, `moved/due`, `moved/check`, `moved/run`;
 *   · the read passes no moved sets to `dueOf` (`main.ts`, `fileSetsOf`) → `moved/due`, `moved/check`, `moved/run`;
 *   · the badge recount passes none (`main.ts`, `fileDue`) → `moved/recount`;
 *   · the panel's parser drops the `moved` reason (`write-adapter.ts`) → `moved/due`, `moved/check`, `moved/run`, `moved/settled`;
 *   · the mark records the set's own position instead of the anchor's offset (`markAnchor`, `anchorMoved`) →
 *     `moved/together`, `moved/recount`, `moved/due`, `mark/moved`;
 *   · a moved set read as due for its panel format, not `moved` (`dueOf`) → `moved/recount`, `moved/due`;
 *   · the panel half of the mark not read (`movedSetsOf`) → `mark/moved`; read with usage off → `mark/usage off`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { entryFor, recordSets } from './src/as-built-ledger';
import { writeDocSettings } from './src/doc-settings';
import { drawFurniture, furnitureLayout, readTag } from './src/canvas-furniture';
import { ensureFurnitureTemplates } from './src/furniture-templates';
import { movedSetsOf, SET_MARK_KEY, SET_MARK_NS, type MarkNode } from './src/set-moved';
import { catalogOf, CATALOG_SWAP_TARGET } from '../studio/src/state/component-catalog';
import { dueSetsOf, statusWordOf, UPDATE_COPY, type FileSets } from '../studio/src/state/update-file';
import { leafForDef } from './src/file-taxonomy';
import { toHostMessage } from '../studio/src/write-adapter';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('Update file on a file whose set was moved on its page, through the real main.ts (#5012)');

const MOVED = 'badge';
const STILL = 'avatar';
const IDS = [MOVED, STILL] as const;
const DX = 400;
const DY = 120;
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
const plans = new Map(IDS.map((id) => [id, figmaAnatomySet(materializeForBrand(defOf(id), null), { swapTarget: SWAP_TARGET })] as const));
const all = [...plans.values()].flat();
type PlanNode = AnatomyPlan['root'];

/* ── the host, as `test-update-renamed-main.ts` holds it ──────────────────────────────────────────────────────── */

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
      if (c.types?.includes('COMPONENT')) shim.root.findAllWithCriteria({ types: ['COMPONENT'] });
      return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
        && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
    },
  };
  pages.push(p);
  return p;
};
const page = mkPage('Components');
const shim = makeShim({
  vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
  styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
  effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  page, pages: () => pages, liveRoot: true, liveComponents: true, identities: true, scaleConstrained: true,
}) as Record<string, any>;
const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'template file', type: 'DOCUMENT',
  insertChild: (index: number, child: ShimPage) => { const i = pages.indexOf(child); if (i >= 0) pages.splice(i, 1); pages.splice(Math.max(0, Math.min(index, pages.length)), 0, child); child.parent = root; },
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
  listAvailableFontsAsync: empty,
  getLocalPaintStylesAsync: empty,
  getLocalGridStylesAsync: empty,
});

// What the sets nest or swap to, as live components on a page of their own.
const planComps = (n: PlanNode): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...((n.children ?? []) as PlanNode[]).flatMap(planComps),
];
const deps = mkPage('Dependencies');
for (const name of new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])) {
  const c = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  deps.appendChild(c);
}
deps.parent = root;

// The templates the labels are drawn from, as Set up file adds them.
// Figma's `createComponent`, as the shim makes a component: a frame made one (as `test-build-completed.ts` holds it).
const templates = mkPage('↳ File Components');
templates.parent = root;
const made = await ensureFurnitureTemplates({ ...shim, createComponent: () => shim.createComponentFromNode(shim.createFrame()) } as never, templates as never);
if (!made.built.includes('_Label') && !made.present.includes('_Label')) throw new Error(`premise: no _Label template (${JSON.stringify(made)})`);
// A template set's members make instances, as Figma's components do. The shim's root search answers them that way
// (`mkSet`); a page search answers the nodes themselves, so each member is given its root answer's own `createInstance`.
for (const ref of (shim.root as any).findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]) {
  const node = below(templates).find((n) => n.type === 'COMPONENT_SET' && n.name === ref.name);
  for (const m of (node?.children as Record<string, any>[] | undefined) ?? []) {
    const r = (ref.children ?? []).find((c: any) => c.name === m.name);
    if (r?.createInstance && !Object.getOwnPropertyDescriptor(m, 'createInstance')) Object.defineProperty(m, 'createInstance', { configurable: true, enumerable: false, value: r.createInstance });
  }
}

// The file as the template held it: each set built, recorded current, and its labels drawn beside it.
for (const id of IDS) {
  const r = await applyComponentPlan(plans.get(id)!, shim as never, { description: defOf(id).summary, targetPage: page as never });
  if (r.misses.length) throw new Error(`premise: ${id} built with ${r.misses.length} miss(es): ${r.misses[0]}`);
}
const setOf = (id: string): Record<string, any> => pages.flatMap((p) => below(p)).find((n) => n.type === 'COMPONENT_SET' && n.name === id) as Record<string, any>;
// Apart, so the move below lands on empty canvas.
setOf(STILL).y = Number(setOf(MOVED).y) + Number(setOf(MOVED).height) + 2000;
for (const id of IDS) { const o = await drawFurniture(shim as never, setOf(id) as never, furnitureLayout(plans.get(id)!), id); if (o.columns + o.rows === 0) throw new Error(`premise: no labels drawn for ${id} (${JSON.stringify(o.skipped)})`); }
const labelsOf = (id: string): Record<string, any>[] => (setOf(id).parent.children as Record<string, any>[]).filter((n) => !n.removed && readTag(n as never)?.set === String(setOf(id).id) && readTag(n as never)?.kind === 'label');
const placesOf = (id: string): string[] => labelsOf(id).map((n) => `${Math.round(Number(n.x))},${Math.round(Number(n.y))}`).sort();
const before = placesOf(MOVED);
ok(before.length > 0 && labelsOf(STILL).length > 0 && IDS.every((id) => !!setOf(id).getSharedPluginData(SET_MARK_NS, SET_MARK_KEY)),
  `fixture: both sets carry labels and a mark (${JSON.stringify({ labels: IDS.map((id) => labelsOf(id).length) })})`);
recordSets(root as never, Object.fromEntries(IDS.map((id) => [id, entryFor(materializeForBrand(defOf(id), null), plans.get(id)!)])));
writeDocSettings(root as never, { panels: false, cover: false });

const g = globalThis as Record<string, unknown>;
g.figma = shim; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-18T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

await import('./src/main');

const realTimeout = globalThis.setTimeout;
const send = async (msg: unknown, kinds: readonly string[], ms = 120_000): Promise<any> => {
  posted.length = 0;
  (shim.ui as { onmessage: (m: unknown) => void }).onmessage(msg);
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const r = posted.find((m) => m?.type === 'refused' || kinds.includes(m?.type));
    if (r) return r;
    await new Promise((res) => realTimeout(res, 2));
  }
  return null;
};
const asPanel = (m: unknown): FileSets | null => (m ? toHostMessage({ pluginMessage: m }) as unknown as FileSets | null : null);
const whys = (f: { due?: Readonly<Record<string, any>> } | null): Record<string, string> => Object.fromEntries(IDS.map((id) => {
  const d = f?.due?.[id];
  return [id, d?.state === 'due' ? UPDATE_COPY.dueWhy(d) : String(d?.state)];
}));
const placeOf = (id: string) => { const at = leafForDef(id); return at ? { page: at.leaf.page, section: at.section.header } : null; };
const catalog = catalogOf(componentDefs, (d) => figmaAnatomySet(d, { swapTarget: CATALOG_SWAP_TARGET }), placeOf);

// 0. Before any move, nothing is due: the mark reads its own draw as in place.
const f0 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(IDS.every((id) => f0?.due?.[id]?.state === 'current'), `moved/premise: before the move both sets read current (${JSON.stringify(whys(f0))})`);
// The badge recount, once, so its sets are cached as after open.
await send({ type: 'due-request', seq: 1 }, ['file-due']);

// 1. Moved together with its labels, as Update file's re-spacing moves a set: not a move away from its furniture.
for (const n of [setOf(STILL), ...labelsOf(STILL)]) { n.x = Number(n.x) + DX; n.y = Number(n.y) + DY; }
const fT = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(fT?.due?.[STILL]?.state === 'current', `moved/together: a set moved with its labels still reads current (${JSON.stringify(whys(fT))})`);

// 2. The owner drags the set alone. The badge recount, from its cached sets, counts it.
setOf(MOVED).x = Number(setOf(MOVED).x) + DX;
setOf(MOVED).y = Number(setOf(MOVED).y) + DY;
const rc = await send({ type: 'due-request', seq: 2 }, ['file-due']);
ok(rc?.due?.[MOVED]?.state === 'due' && rc?.due?.[MOVED]?.reason === 'moved' && rc?.due?.[STILL]?.state === 'current',
  `moved/recount: the badge's recount reads the dragged set due, moved, and the other current (${JSON.stringify(rc?.due)})`);

// 3. The full read, as the panel reads it: the dragged set is listed under Due, "Due · the set moved", word "Moved".
const f1 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
const scope = f1 ? dueSetsOf(catalog, f1) : [];
const d1 = f1?.due?.[MOVED];
ok(scope.length === 1 && scope[0] === MOVED && whys(f1)[MOVED] === 'Due · the set moved' && statusWordOf(d1 as never, 0) === 'moved' && UPDATE_COPY.word.moved === 'Moved',
  `moved/due: the panel lists the dragged set alone under Due, "Due · the set moved" (${JSON.stringify({ scope, why: whys(f1) })})`);

// 4. The check, scoped as Update file scopes it, finds labels to draw; the run draws them beside the set.
const c1 = await send({ type: 'update-check-request', defs: scope }, ['update-check']);
const checked = (c1?.sets ?? []).find((x: any) => x.def === MOVED);
ok(!!checked && !checked.blocked && !checked.upToDate, `moved/check: the scoped check finds a change on the dragged set (${JSON.stringify({ upToDate: checked?.upToDate, blocked: checked?.blocked })})`);
const u = await send({ type: 'update-sets', defs: scope, previewHash: c1?.previewHash, handEdits: 'keep' }, ['component-update-result']);
const want = before.map((p) => { const [x, y] = p.split(',').map(Number); return `${x + DX},${y + DY}`; }).sort();
ok(JSON.stringify(placesOf(MOVED)) === JSON.stringify(want),
  `moved/run: the run redraws every label beside the dragged set, each where it was plus the move (${JSON.stringify({ headline: u?.headline, labels: placesOf(MOVED).length, want: want.length })})`);

// 5. Settled: the redraw marked the set where it now is, so nothing reads due again.
const f2 = asPanel(await send({ type: 'file-sets-request' }, ['file-sets']));
ok(IDS.every((id) => f2?.due?.[id]?.state === 'current'), `moved/settled: after the run both sets read current (${JSON.stringify(whys(f2))})`);

// 6. #6636 (owner decision A): the check also says what else a run does, for the line above Update file. A file with no set on
// an earlier page says nothing. Then a Breadcrumb item set on the page an earlier version gave it: one set to move, and About
// this library only once the file has a Cover page to hold it.
const movesOf = async (): Promise<unknown> => (toHostMessage({ pluginMessage: await send({ type: 'update-check-request', defs: [] }, ['update-check']) }) as { moves?: unknown }).moves;
const none = await movesOf();
ok(none === undefined, `moves/none: a file with no set on an earlier page reports no move (${JSON.stringify(none)})`);
const old = mkPage('↳ Breadcrumb Item');
old.parent = root;
const oldSet = shim.createComponentFromNode(shim.createFrame());
const member = shim.createComponentFromNode(shim.createFrame());
member.name = 'state=default';
member.setSharedPluginData('prism3', 'memberStamp', '0.1.0|0123456789abcdef|1');
Object.assign(oldSet, { type: 'COMPONENT_SET', name: 'breadcrumb-item', children: [member] });
old.appendChild(oldSet);
const bare = await movesOf();
ok(JSON.stringify(bare) === '{"sets":1,"about":false}', `moves/one: a set on an earlier page is counted, with no About this library on a file with no Cover page (${JSON.stringify(bare)})`);
mkPage('Cover').parent = root;
const covered = await movesOf();
ok(JSON.stringify(covered) === '{"sets":1,"about":true}', `moves/about: with a Cover page, the same run redraws About this library (${JSON.stringify(covered)})`);

// THE SHEETS' OWN PLACE (Q5012.1 B): the frame a set's mark names, against where the mark says it sat, typed here: under the set,
// at its left edge. Sheets from before the mark are a panel of the look before, so they are due already (`docPanelDue`).
{
  const parent = { id: 'P:1' }, other = { id: 'P:2' };
  const marked = JSON.stringify({ v: 1, panel: { id: 'F:1', dx: 0, dy: 460, parent: 'P:1' } });
  const set = (x: number, y: number, on: unknown = parent): MarkNode => ({ id: 'S:1', x, y, width: 300, parent: on, getSharedPluginData: () => marked });
  const read = (s: MarkNode, panels = true): Promise<string[]> => movedSetsOf(new Map([['button', s]]), async () => ({ id: 'F:1', x: 500, y: 460, parent }), panels);
  const at = await read(set(500, 0)), off = await read(set(900, 40)), away = await read(set(500, 0, other)), panelsOff = await read(set(900, 40), false);
  ok(at.length === 0 && off.join() === 'button' && away.join() === 'button',
    `mark/moved: a set over its sheets reads in place; one dragged from them, or to another parent, reads moved (${JSON.stringify({ at, off, away })})`);
  ok(panelsOff.length === 0, `mark/usage off: with Docs › Usage on None the sheets aren't read, so a set dragged from them isn't due for good (${JSON.stringify(panelsOff)})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
