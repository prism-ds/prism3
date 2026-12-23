/**
 * #5556 PR 2 (owner decisions Q4 B, Q6, 2026-12-21) — THE SIZES A BRAND TURNED OFF, THROUGH THE REAL `main.ts`: Update
 * file's read, its check, and `update-sets` with and without the removal ticked, each posted as the panel posts it.
 *
 *   npx tsx apps/plugin/test-size-removal.ts
 *
 * THE WORLD. A brand that keeps every size builds Checkbox (its control and the row that nests it), Tag and Tag group
 * (which nests Tag). Then the brand turns sizes off. The host is the shared component shim over real pages, as
 * `test-icon-retire.ts` builds it, plus `getInstancesAsync`, which searches the pages each time it is asked.
 *
 * INDEPENDENCE (docs/34): the variant counts are typed here (Checkbox control 30 a size, row 2, Tag 15, Tag group 1), and
 * what was removed is read off the pages, never off the plugin's answer alone.
 *
 * Mutations this fails by name:
 *   · a turned-off size read as a drop (the `sizesOff` branch out of `dryRunSet`) → `check/offered`, `unticked/said`;
 *   · the removal in the update's order, nested sets first → `ticked/removed`;
 *   · the check's answer trusted at the removal (`readSize` not asked again) → `late/mid-run`;
 *   · a size's unused variants removed from under the used one → `check/offered`, `kept/stay`;
 *   · the removal run without the tick → `untouched unless ticked`;
 *   · the mark left on a size turned back on → `on again/unmarked`;
 *   · what is left recorded as built (`sizesLeft` out of `ledgerAfter`) → `unticked/still listed`;
 *   · every live panel skipped, edited or not → `missed/usage panel`, `missed/spec panel`; none skipped → `missed/drawn panel`;
 *   · unreadable properties read as naming nothing → `missed/unread properties`;
 *   · a variant Prism3 can't remove passed over → `missed/unreadable name`, `missed/not ours`;
 *   · the records not read again at the removal (`recordKeepsNow`) → `running/edited`; a variant added since not looked for
 *     (`late`) → `running/added`; the last `faceOf` compare dropped → `running/edited as counted`; the properties read once
 *     for the pass → `running/named as counted`;
 *   · the variants asked once where no panel is met (`twice` false) → `running/slow answer`; an instance in a drawn panel
 *     passed over whenever it arrived (`drawn…has(x.id)`) → `running/into a read panel`; a panel's answer kept for the pass as
 *     well → `running/panel read again`;
 *   · Stop not given to the removal → `stop/last set`; read only before a size, not after its count → `stop/as counted`; the
 *     guard for a stopped run off the removal → `stopped/last set`;
 *   · a size refused at its first variant gone on with → `refused/first`; what went said only after the set is closed up →
 *     `after/closing up fails`;
 *   · the set not fitted round what stays (`closeUp`) → `ticked/closed up`;
 *   · no variant recorded again after the set's properties are written → `property/renamed`, `property/removed`,
 *     `property/retyped`, `property/unticked`;
 *   · one recorded again whether or not it read as recorded → `property/edited first`; the compare after the records are
 *     read off → `property/edited as read`; the compare before each record is written → `property/edited as recorded`; the
 *     old record not put back → `property/edited as itself recorded`; instances not looked inside (`faceOf`) →
 *     `property/edited inside`; the wiring the build adds not passed over → `property/retyped`;
 *   · a property the update neither adds nor retypes passed over too → `property/own, <case>, ticked` and `unticked`
 *     (six); no references and an empty list read as different (`faceOf`) → `property/added to a bare layer`;
 *   · an accepted edit not marked (`markUnproven` in `applySet`) → `doubt/accepted`, one with no
 *     record not marked there → `doubt/no record, then updated`; an adopted variant not marked →
 *     `doubt/adopted, then updated`; the mark not read (`unproven` in `recordKeeps`) → those three, `doubt/adopted` and
 *     `doubt/captured`; an upgrade's unproven paths not read → `doubt/upgraded`; a record silent on links trusted →
 *     `doubt/links`; an unfinished update's differences passed over → `doubt/unfinished`;
 *   · a description or a documentation link not read (`theirs`) → `doubt/description`, `doubt/documentation link`;
 *   · an added property passed over wherever it is wired → `property/theirs, <case>`; on every layer of the name, not the
 *     first → `property/theirs, twin layer, <case>`;
 *   · a field dropped from the record, or an unnoticed one missing from the guide → `walk/noticed`, `walk/unnoticed`;
 *   · a failed read letting the size go (the `catch` in `removeSizes`) → `running/read fails`; a variant that left the set
 *     while counted not looked for → `running/moved out as counted`.
 */
import { makeShim } from './component-shim';
import type { Node } from './component-shim';
import { componentDefs, figmaAnatomySet, planSetLayout, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type ComponentDef } from '@prism3/engine/components';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { SWAP_TARGET, prebuildDependencies } from './src/build-deps';
import { STAMP_KEY, applyComponentPlan } from './src/write-components';
import { materializeForBrand } from './src/brand-def';
import { NS, persistInput } from './src/persist-figma';
import { BASELINE_KEY, UPDATING_KEY, writeBaseline } from './src/member-baseline';
import { readFileSync } from 'node:fs';
import { DEPRECATED_MARK, RETAINED_KEY, adoptMembers, captureBaselines, previewUpdate, previewVerdict, recordKeepsNow, type UpdateHost } from './src/update-plan';
import { sizesLeftOut } from './src/size-removal';
import { materializerFor, sizePlanFor } from './src/brand-def';
import { DOC_PANEL_KEY, DOC_PANEL_PRINT, panelPrint } from './src/doc-panel';
import { SPEC_PANEL_KEY } from './src/spec-tag';
import { parseCommand } from './src/agent-protocol';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const j = JSON.stringify;
const brand = Object.values(exampleBrands)[0] as unknown as BrandInput;
const withSizes = (componentSizes?: Record<string, string[]>): BrandInput => { const { componentSizes: _, ...b } = brand as BrandInput & { componentSizes?: unknown }; return (componentSizes ? { ...b, componentSizes } : b) as BrandInput; };

type Criteria = { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } };
const below = (n: { children?: unknown }): Node[] => ((n.children as Node[] | undefined) ?? []).flatMap((c) => [c, ...below(c)]);
const flat = (n: Node): Node[] => [n, ...below(n)];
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
      findAllWithCriteria(c: Criteria) {
        hook.arm(); // a variant the run just built can be instanced by the next set, as on the host
        return below(this).filter((n) => (!c.types || c.types.includes(String(n.type)))
          && (!c.sharedPluginData || c.sharedPluginData.keys.some((k) => !!(n as any).getSharedPluginData?.(c.sharedPluginData!.namespace, k))));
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

const w = await world();
g.figma = w.shim;
await import('./src/main');
const send = async (msg: unknown, kind: string): Promise<any> => {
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
const DEFS = ['checkbox-control', 'checkbox-row', 'tag', 'tag-group'];
const project = (d: ComponentDef) => figmaAnatomySet(materializeForBrand(d, brand), { swapTarget: SWAP_TARGET });
const make = async (d: ComponentDef) => { const r = await applyComponentPlan(project(d), w.shim as never, d.figmaProperties?.emitAsComponents ? { emitAsComponents: true } : {}); if (r.misses.length) throw new Error(`premise: ${d.id}: ${r.misses[0]}`); return r; };
for (const id of DEFS) {
  const d = componentDefs.find((x) => x.id === id)!;
  await prebuildDependencies(d, { defs: componentDefs, project, host: w.shim as never, build: make as never });
  await make(d);
}
// The shim's search answers a set with a stand-in the executor instantiates from; Figma answers the live node, as this does.
w.search.now = (q: Criteria): Node[] => { w.arm(); return w.pages.flatMap((p) => p.findAllWithCriteria(q)); };
w.hook.arm = w.arm;
w.arm();
const set = (name: string): any => w.every().find((n) => n.type === 'COMPONENT_SET' && n.name === name);
const kids = (name: string): any[] => set(name).children;
const ofSize = (name: string, size: string): any[] => kids(name).filter((c) => String(c.name).split(', ').includes(`size=${size}`));
const count = (): Record<string, number[]> => Object.fromEntries(DEFS.map((d) => [d, ['small', 'medium', 'large'].map((s) => ofSize(d, s).length)]));
const START = { 'checkbox-control': [30, 30, 30], 'checkbox-row': [2, 2, 2], tag: [15, 15, 15], 'tag-group': [1, 1, 1] };
ok(j(count()) === j(START), `premise: every size is built (${j(count())})`);
const drop = (n: any): void => { const k = n.parent.children; k.splice(k.indexOf(n), 1); };
/** The Checkbox and Tag families keep `sizes`; `undefined` keeps every size. Every member of a family together, so no kept
 *  parent asks for a size back. */
const keep = (sizes?: string[], ids = ['checkbox-control', 'checkbox-row', 'checkbox-group', 'tag', 'tag-group']): void => persistInput(w.root as never, withSizes(sizes ? Object.fromEntries(ids.map((d) => [d, sizes])) : undefined));
const check = (defs = DEFS): Promise<any> => send({ type: 'update-check-request', defs }, 'update-check');
const update = async (c: any, tick: string[] | null, defs = DEFS): Promise<any> => { const r = await send({ type: 'update-sets', defs, previewHash: c.previewHash, handEdits: 'keep', ...(tick ? { dropSizes: tick } : {}) }, 'component-update-result'); w.arm(); return r; };
const states = async (): Promise<Record<string, string>> => { const r = await send({ type: 'file-sets-request' }, 'file-sets'); return Object.fromEntries(DEFS.map((d) => [d, r.due[d]?.state])); };
const says = (r: any, x: string): boolean => r.lines.includes(x);
const row = (c: any, def: string): any => c.sets.find((x: any) => x.def === def);
const retained = (name: string): string[] => JSON.parse(set(name).getSharedPluginData(NS, RETAINED_KEY) || '[]');
/** Every variant inside its set, no two overlapping. */
const tidy = (name: string): string => {
  const st = set(name), k = kids(name);
  const out = k.filter((c) => c.x < 24 || c.y < 24 || c.x + c.width > st.width - 23 || c.y + c.height > st.height - 23).length;
  const hit = k.filter((a, i) => k.some((b, q) => q > i && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height)).length;
  const slack = Math.round(st.height - Math.max(...k.map((c) => c.y + c.height)));
  return `${out} outside, ${hit} overlapping, ${slack} below`;
};

await update(await check(), null); // the first run records each set in the ledger

/* ── no setting: nothing to say ────────────────────────────────────────────────────────────────────────────── */
{
  const n0 = w.asked();
  const c = await check();
  ok(!('sizes' in c) && c.sets.every((x: any) => x.upToDate) && w.asked() === n0, `none/quiet: with no size off the check says nothing of sizes and counts no instance (${w.asked() - n0})`);
}

/* ── the check ─────────────────────────────────────────────────────────────────────────────────────────────── */
const placed = w.card(ofSize('tag', 'large')[0], 'Filters');
const placedMain = ofSize('tag', 'large')[0];
keep(['small', 'medium']);
const before = w.every().length, v0 = w.shim._versions.length;
const n1 = w.asked();
const c1 = await check();
const offer = (c: any): string => j(c.sizes?.offer ?? []);
ok(offer(c1) === j([{ def: 'checkbox-control', sizes: ['large'], variants: 30 }, { def: 'checkbox-row', sizes: ['large'], variants: 2 }, { def: 'tag-group', sizes: ['large'], variants: 1 }]),
  `check/offered: each set's large variants nothing uses, a control only its own row nests included (${offer(c1)})`);
ok(j(c1.sizes?.kept) === j(['tag large kept (15 variants): 1 instance uses it (Filters on Cards).']), `check/in use kept: the placed one, with where (${j(c1.sizes?.kept)})`);
ok(c1.sets.every((x: any) => x.drop === 0 && x.handEdited === 0 && x.add === 0 && !x.upToDate), `check/apart: none reads as a drop, a hand edit or a missing variant, and no set reads up to date (${j(c1.sets.map((x: any) => [x.def, x.drop, x.handEdited, x.add]))})`);
ok(w.asked() - n1 === 48, `check/quick: only the 48 turned-off variants are asked for their instances (${w.asked() - n1})`);
ok(w.every().length === before && w.shim._versions.length === v0 && j(count()) === j(START), 'check/writes nothing: no layer moved and no version was saved');

/* ── off unless ticked ─────────────────────────────────────────────────────────────────────────────────────── */
const u1 = await update(c1, null);
ok(j(count()) === j(START) && !w.shim._removed.some((x: any) => x.type === 'COMPONENT'), `untouched unless ticked: an update with the removal unticked removes no variant (${j(count())}; ${u1.headline})`);
ok(u1.ok && u1.lines.some((l: string) => l.startsWith('tag: ') && l.includes('15 turned off and kept')) && u1.lines.some((l: string) => l.startsWith('checkbox-control: ') && l.includes('30 turned off and left in the file')) && !u1.lines.some((l: string) => l.includes('deprecated')),
  `unticked/said: what stays is said, and nothing reads as deprecated (${u1.lines.find((l: string) => l.startsWith('tag: '))})`);
ok(String(placedMain.description).startsWith(DEPRECATED_MARK) && retained('tag').length === 15 && ofSize('checkbox-control', 'large').every((c) => !String(c.description ?? '').startsWith(DEPRECATED_MARK)), `in use/marked: the size in use is marked retired and recorded, and one still to go is not (${retained('tag').length})`);
ok(j(DEFS.map(tidy)) === j(DEFS.map(() => '0 outside, 0 overlapping, 24 below')), `unticked/laid out: what stays is inside its set and clear of the grid (${j(DEFS.map(tidy))})`);
{ const s1 = await states(); ok(DEFS.every((d) => s1[d] === (d === 'tag' ? 'current' : 'due')), `unticked/still listed: a set with sizes left to remove stays out of date, one whose size is retired does not (${j(s1)})`); }

/* ── ticked ────────────────────────────────────────────────────────────────────────────────────────────────── */
const OFF = { 'checkbox-control': [30, 30, 0], 'checkbox-row': [2, 2, 0], tag: [15, 15, 15], 'tag-group': [1, 1, 0] };
{
  const ids = kids('checkbox-control').filter((c) => !c.name.includes('size=large')).map((c) => c.id).sort();
  const saved = w.shim._versions.length;
  const u = await update(await check(), DEFS);
  ok(j(count()) === j(OFF), `ticked/removed: the unused large variants go, parent and nested alike (${j(count())})`);
  ok(u.ok && u.lines.some((l: string) => l.startsWith('checkbox-control: ') && l.includes('30 removed by the Sizes setting')), `ticked/said: what went (${u.headline}; ${u.lines[0]})`);
  ok(w.shim._versions.length === saved + 1, 'ticked/version first: a named version was saved');
  ok(j(kids('checkbox-control').map((c) => c.id).sort()) === j(ids), 'ticked/the rest untouched: every other variant keeps its id');
  ok(placed.mainComponent.id === placedMain.id && w.every().includes(placedMain), 'ticked/in use stays: the placed instance still has its variant');
  ok(j(DEFS.map(tidy)) === j(DEFS.map(() => '0 outside, 0 overlapping, 24 below')), `ticked/closed up: each set fits what it holds (${j(DEFS.map(tidy))})`);
  const s2 = await states();
  ok(DEFS.every((d) => s2[d] === 'current'), `ticked/done: every set reads up to date (${j(s2)})`);
  const c = await check();
  ok(!c.sizes?.offer.length && c.sets.every((x: any) => x.upToDate), `ticked/quiet after: the next check has nothing to do (${j(c.sizes)}, ${j(c.sets.map((x: any) => x.upToDate))})`);
}

/* ── once its instances are gone ───────────────────────────────────────────────────────────────────────────── */
{
  drop(placed);
  const c = await check(['tag']);
  const u = await update(c, ['tag'], ['tag']);
  ok(offer(c) === j([{ def: 'tag', sizes: ['large'], variants: 15 }]) && count().tag[2] === 0 && set('tag').getSharedPluginData(NS, RETAINED_KEY) === '' && u.headline === '✓ 15 removed by the Sizes setting', `freed/removed: and it goes when ticked, its record with it (${offer(c)}; ${u.headline})`);
  ok((await states()).tag === 'current', 'freed/done: the set reads up to date');
}

/* ── deleted by hand ───────────────────────────────────────────────────────────────────────────────────────── */
{
  const c = await check();
  ok(c.sets.every((x: any) => x.add === 0), `by hand/setting on: a size gone while it is off does not come back (${j(c.sets.map((x: any) => x.add))})`);
  keep();
  const d = await check();
  ok(j(d.sets.map((x: any) => x.add)) === j([30, 2, 15, 1]) && !('sizes' in d), `by hand/setting off: with no setting it is missing, and comes back (${j(d.sets.map((x: any) => x.add))})`);
}

/* ── on, off, on, off ──────────────────────────────────────────────────────────────────────────────────────── */
{
  const u = await update(await check(), null);
  ok(j(count()) === j(START) && u.ok, `on/back: turned on again, the size is built fresh (${j(count())}; ${u.headline})`);
  const m = ofSize('tag', 'large')[3];
  m.description = 'Ours.';
  const inst = w.card(m, 'Filters');
  keep(['small', 'medium']);
  await update(await check(), DEFS);
  ok(count().tag[2] === 15 && m.description === `${DEPRECATED_MARK} Ours.`, `off again/kept: the size in use is retired, its own description after the mark (${m.description})`);
  keep();
  const c = await check();
  ok(row(c, 'tag').add === 0 && !row(c, 'tag').upToDate && row(c, 'checkbox-control').add === 30, `on again/adopts: the retired size is not missing, and has its mark to lose (${row(c, 'tag').add})`);
  const v = await update(c, null);
  ok(count().tag[2] === 15 && new Set(kids('tag').map((x) => x.name)).size === 45 && ofSize('tag', 'large').some((x) => x.id === m.id) && inst.mainComponent.id === m.id, `on again/no double: the retired one is the variant again, with its id and its instance (${count().tag})`);
  ok(m.description === 'Ours.' && set('tag').getSharedPluginData(NS, RETAINED_KEY) === '', `on again/unmarked: the mark and the record are gone (${m.description}; ${v.lines.find((l: string) => l.startsWith('tag'))})`);
  ok((await check()).sets.every((x: any) => x.upToDate), 'on again/done: nothing is left to update');
  keep(['small', 'medium']);
  await update(await check(), DEFS);
  ok(count().tag[2] === 15 && String(m.description).startsWith(DEPRECATED_MARK), `off a third time: the same size is retired again (${count().tag})`);
  drop(inst);
  keep();
  await update(await check(), null);
  m.description = '';   // a person's own words on a variant keep its size (`doubt/description`)
  ok(j(count()) === j(START), `on a third time: whole again (${j(count())})`);
}

/* ── edited by hand, no record, a property, a failed count ─────────────────────────────────────────────────── */
{
  const [edited, bare, start, uncounted] = ofSize('tag', 'large');
  edited.opacity = 0.5;
  bare.setSharedPluginData(NS, BASELINE_KEY, '');
  const real = uncounted.getInstancesAsync;
  uncounted.getInstancesAsync = async () => { throw new Error('in getInstancesAsync: no answer'); };
  const own = w.shim.createComponentFromNode(w.shim.createFrame()); own.name = 'Chip bar'; w.cards.appendChild(own);
  Object.defineProperty(own, 'componentPropertyDefinitions', { configurable: true, value: { 'Item#1:1': { type: 'INSTANCE_SWAP', defaultValue: start.id } } });
  keep(['small', 'medium'], ['tag', 'tag-group']);
  const c = await check(['tag', 'tag-group']);
  const want = 'tag large kept (15 variants): edited by hand (1 variant); Prism3 has no record of how it was built (1 variant); a component property names it (Chip bar) (1 variant); its instances couldn’t be counted (1 variant).';
  ok(j(c.sizes.kept) === j([want]), `kept/each reason: edited, no record, named by a property, and not counted (${j(c.sizes.kept)})`);
  const u = await update(c, ['tag', 'tag-group'], ['tag', 'tag-group']);
  ok(count().tag[2] === 15 && says(u, want), `kept/stay: the size stays whole, named with why (${count().tag}; ${u.headline})`);
  ok(!(await check(['tag'])).sizes.offer.length && (await states()).tag === 'current', 'kept/done: they are not offered again, and the set is not listed for them');
  uncounted.getInstancesAsync = real;
  drop(own);
  for (const x of [...ofSize('tag', 'large')]) drop(x);
  keep();
  await update(await check(), null);
}

/* ── what a person may be using that is easy to miss (review of #5862) ─────────────────────────────────────── */
{
  const T = ['tag', 'tag-group'];
  /** The check and a ticked update with `put` in the file: what is offered of Tag, whether the size stayed, and the line. */
  const tryWith = async (put: () => (() => void)): Promise<[boolean, boolean, string]> => {
    keep(['small', 'medium'], T);
    const undo = put();
    const c = await check(T), u = await update(c, T, T);
    const line = u.lines.find((l: string) => l.startsWith('tag large kept')) ?? '';
    const out: [boolean, boolean, string] = [offer(c).includes('"tag"') || !c.sizes.kept.includes(line), ofSize('tag', 'large').length >= 15, line];
    undo();
    keep();
    await update(await check(T), null, T);
    return out;
  };
  const panel = (key: string): any => {
    const f = w.shim.createFrame(); f.name = 'Tag usage'; w.page.appendChild(f);
    f.setSharedPluginData(NS, key, j({ v: 1, def: 'tag', set: set('tag').id, state: 'live' }));
    const i = ofSize('tag', 'large')[2].createInstance(); f.appendChild(i); if (!i.parent) i.parent = f;
    return f;
  };
  {
    keep(['small', 'medium'], T);
    const f = panel(DOC_PANEL_KEY);
    f.setSharedPluginData(NS, DOC_PANEL_PRINT, await panelPrint(f));
    const c = await check(T);
    ok(offer(c).includes('{"def":"tag","sizes":["large"],"variants":15}'), `missed/drawn panel: a panel that is as Prism3 drew it keeps nothing (${offer(c)}; ${j(c.sizes?.kept)})`);
    drop(f);
  }
  for (const [label, key] of [['usage', DOC_PANEL_KEY], ['spec', SPEC_PANEL_KEY]] as const) {
    const [offered, stayed, line] = await tryWith(() => { const f = panel(key); return () => drop(f); });
    ok(!offered && stayed && line.includes('1 instance uses it (Tag usage on Components)'), `missed/${label} panel: an instance in a panel that is not as Prism3 drew it keeps the size (${line})`);
  }
  {
    const [offered, stayed, line] = await tryWith(() => {
      const own = w.shim.createComponentFromNode(w.shim.createFrame()); own.name = 'Broken'; w.cards.appendChild(own);
      Object.defineProperty(own, 'componentPropertyDefinitions', { configurable: true, get: () => { throw new Error('Component set has existing errors'); } });
      return () => drop(own);
    });
    ok(!offered && stayed && line.includes('component properties that may name it couldn’t be read (Broken)'), `missed/unread properties: a component whose properties can't be read keeps the size, and is named (${line})`);
  }
  for (const [label, name] of [['unreadable name', 'size=large, large copy'], ['not ours', 'type=select, selection=unselected, size=large, state=custom']] as const) {
    const [offered, stayed, line] = await tryWith(() => {
      const c = w.shim.createComponentFromNode(w.shim.createFrame()); c.name = name; set('tag').appendChild(c);
      return () => drop(c);
    });
    ok(!offered && stayed && line.includes(`“${name}” isn’t one Prism3 built, or its name can’t be read`), `missed/${label}: a large variant Prism3 can't remove keeps the size whole, and is named (${line})`);
  }
}

/* ── placed after the check ────────────────────────────────────────────────────────────────────────────────── */
{
  keep(['small', 'medium'], ['tag', 'tag-group']);
  const T = ['tag', 'tag-group'];
  const c = await check(T);
  const late = w.card(ofSize('tag', 'large')[5], 'Late');
  const u = await update(c, T, T);
  ok(count().tag[2] === 15 && says(u, 'tag large kept (15 variants): 1 instance uses it (Late on Cards).'), `late/kept: one placed after the check keeps its size, because each is counted again (${count().tag}; ${u.headline})`);
  drop(late);
  // Placed while the update runs: after its own re-read of the file, as the version is saved.
  let mid: any = null;
  const saved = w.shim._versions as unknown[];
  saved.push = (...a: unknown[]) => { mid = w.card(ofSize('tag', 'large')[7], 'Mid-run'); return Array.prototype.push.apply(saved, a); };
  const v = await update(await check(T), T, T);
  delete (saved as { push?: unknown }).push;
  ok(!!mid && count().tag[2] === 15 && says(v, 'tag large kept (15 variants): 1 instance uses it (Mid-run on Cards).'), `late/mid-run: one placed while the update runs keeps its size, because the removal counts last (${count().tag}; ${v.headline})`);
  drop(mid);
  keep();
  await update(await check(), null);
}

/* ── while the update runs (review of #5862 @ b9c53ee) ──────────────────────────────────────────────────────── */
{
  const T = ['tag', 'tag-group'];
  const saved = w.shim._versions as unknown[];
  /** `f` runs once, as the version is saved: after the run's own re-read of the file, before its first write. */
  const asSaved = (f: () => void) => (): (() => void) => {
    saved.push = (...a: unknown[]) => { delete (saved as { push?: unknown }).push; f(); return Array.prototype.push.apply(saved, a); };
    return () => { delete (saved as { push?: unknown }).push; };
  };
  /** `f` runs before `c` answers its `nth` request for its instances, counted from the save: the removal's own requests. */
  const asAsked = (c: any, nth: number, f: () => void | Promise<void>): (() => void) => {
    const real = c.getInstancesAsync; let k = 0;
    const undo = asSaved(() => { c.getInstancesAsync = async () => { if (++k === nth) await f(); return real(); }; })();
    return () => { undo(); c.getInstancesAsync = real; };
  };
  /** Every size built, large off and unused, the check run; then `arm`, a ticked update, and what `arm` gave back is undone. */
  const run = async (arm: () => (() => void)): Promise<{ u: any; n: Record<string, number[]>; line: string; due: Record<string, string> }> => {
    keep(['small', 'medium'], T);
    const c = await check(T);
    if (!offer(c).includes('{"def":"tag","sizes":["large"],"variants":15}')) throw new Error(`premise: Tag large is offered (${offer(c)}; ${j(c.sizes?.kept)})`);
    const undo = arm();
    const u = await update(c, T, T);
    undo();
    return { u, n: count(), line: u.lines.find((l: string) => l.startsWith('tag large')) ?? '', due: await states() };
  };
  const reset = async (): Promise<void> => {
    for (const d of T) for (const x of ofSize(d, 'large')) drop(x);
    keep();
    await update(await check(T), null, T);
    if (j([count().tag, count()['tag-group']]) !== j([[15, 15, 15], [1, 1, 1]])) throw new Error(`premise: every size is back (${j(count())})`);
  };
  const instIn = (f: any, c: any): any => { const i = c.createInstance(); f.appendChild(i); if (!i.parent) i.parent = f; return i; };
  const drawnPanel = async (...cs: any[]): Promise<any> => {
    const f = w.shim.createFrame(); f.name = 'Tag usage'; w.page.appendChild(f);
    f.setSharedPluginData(NS, DOC_PANEL_KEY, j({ v: 1, def: 'tag', set: set('tag').id, state: 'live' }));
    for (const c of cs) instIn(f, c);
    f.setSharedPluginData(NS, DOC_PANEL_PRINT, await panelPrint(f));
    return f;
  };
  const stopAsked = (): void => { w.shim.ui.onmessage({ type: 'update-stop' }); };
  await reset();

  {
    const r = await run(asSaved(() => { ofSize('tag', 'large')[4].opacity = 0.5; }));
    ok(r.n.tag[2] === 15 && r.line === 'tag large kept (15 variants): edited by hand (1 variant).', `running/edited: a variant edited after the run began keeps its size whole (${r.n.tag}; ${r.line})`);
    await reset();
  }
  {
    const name = 'type=select, selection=unselected, size=large, state=custom';
    const r = await run(asSaved(() => { const c = w.shim.createComponentFromNode(w.shim.createFrame()); c.name = name; set('tag').appendChild(c); }));
    ok(ofSize('tag', 'large').length === 16 && r.line.includes(`“${name}” isn’t one Prism3 built`), `running/added: a variant added after the run began keeps the size it is in, and is named (${r.n.tag}; ${r.line})`);
    await reset();
  }
  {
    const m = ofSize('tag', 'large');
    const r = await run(() => asAsked(m[14], 2, () => { m[2].opacity = 0.5; }));
    ok(r.n.tag[2] === 15 && r.line === 'tag large kept (15 variants): it changed since the check (1 variant).', `running/edited as counted: a variant edited while its size is counted keeps the size (${r.n.tag}; ${r.line})`);
    await reset();
  }
  {
    const m = ofSize('tag', 'large');
    const own = w.shim.createComponentFromNode(w.shim.createFrame()); own.name = 'Late bar'; w.cards.appendChild(own);
    const r = await run(() => asAsked(m[14], 2, () => { Object.defineProperty(own, 'componentPropertyDefinitions', { configurable: true, value: { 'Item#1:1': { type: 'INSTANCE_SWAP', defaultValue: m[3].id } } }); }));
    ok(r.n.tag[2] === 15 && r.line.includes('a component property names it (Late bar)'), `running/named as counted: a property pointed at a variant while its size is counted keeps the size (${r.n.tag}; ${r.line})`);
    drop(own);
    await reset();
  }
  {
    // One answer is slow, and the others are in already when a person places one of theirs.
    const m = ofSize('tag', 'large'); let late: any = null;
    const r = await run(() => asAsked(m[14], 1, async () => { await new Promise((res) => setTimeout(res, 20)); late = w.card(m[0], 'Late'); }));
    ok(!!late && r.n.tag[2] === 15 && w.every().some((n) => n.id === late.mainComponent.id) && r.line.includes('1 instance uses it (Late on Cards)'), `running/slow answer: one placed while another variant's answer is awaited keeps the size (${r.n.tag}; ${r.line})`);
    drop(late);
    await reset();
  }
  {
    // The panel reads as drawn, then takes a large Tag while the variants are asked again.
    const m = ofSize('tag', 'large'), f = await drawnPanel(m[2]); let late: any = null;
    const r = await run(() => asAsked(m[0], 2, () => { late = instIn(f, m[5]); }));
    ok(!!late && r.n.tag[2] === 15 && w.every().some((n) => n.id === late.mainComponent.id) && r.line.includes('1 instance uses it (Tag usage on Components)'), `running/into a read panel: one dropped into a panel already read as drawn keeps the size (${r.n.tag}; ${r.line})`);
    drop(f);
    await reset();
  }
  {
    // The panel holds a large Tag group too, so it is read for that set first; then it takes a large Tag.
    const m = ofSize('tag', 'large'), group = ofSize('tag-group', 'large')[0], f = await drawnPanel(m[2], group); let late: any = null;
    const r = await run(() => { const real = group.remove; group.remove = function (this: any) { late = instIn(f, m[5]); return real.call(this); }; return () => {}; });
    ok(!!late && r.n['tag-group'][2] === 0 && r.n.tag[2] === 15 && w.every().some((n) => n.id === late.mainComponent.id), `running/panel read again: a panel read for one set is read again for the next (${j(r.n)}; ${r.line})`);
    drop(f);
    await reset();
  }

  /* ── a property the same update changes on the set (review of #5862 @ 71719c8) ── */
  /** Tag as an older plugin left it: `change` made to the set's properties, and every variant recorded with it. */
  const older = async (change: (st: any, key: (bare: string) => string) => void): Promise<void> => {
    const st = set('tag');
    change(st, (bare) => Object.keys(st.componentPropertyDefinitions).find((k) => k.startsWith(`${bare}#`))!);
    // Prism3 made every property on it (#5895's record), so an update may remove or retype them.
    st.setSharedPluginData(NS, 'madeProperties', j(Object.keys(st.componentPropertyDefinitions).filter((k) => st.componentPropertyDefinitions[k].type !== 'VARIANT')));
    // Figma's instances list their overrides, so a record names a nested property by its id, which a rename keeps (#3623).
    for (const i of kids('tag-group').flatMap(flat) as any[]) if (i.type === 'INSTANCE') i.overrides = [];
    for (const c of [...kids('tag'), ...kids('tag-group')]) await writeBaseline(c);
  };
  const oldName = (): Promise<void> => older((st, key) => { st.editComponentProperty(key('check icon'), { name: 'Check icon' }); });
  /** A property on a layer of every variant, `content`, the only frame they all have. */
  const onContent = (st: any, name: string): void => {
    const k = st.addComponentProperty(name, 'BOOLEAN', true);
    for (const c of st.children) { const f = flat(c).find((x: any) => x.name === 'content') as any; f.componentPropertyReferences = { ...f.componentPropertyReferences, visible: k }; }
  };
  for (const [label, change] of [
    ['renamed', oldName],
    ['removed', () => older((st) => onContent(st, 'old flag'))],
    ['retyped', () => older((st, key) => { st.deleteComponentProperty(key('label')); onContent(st, 'label'); })],
  ] as const) {
    await change();
    const r = await run(() => () => {});
    ok(r.n.tag[2] === 0 && r.line === '' && r.due.tag === 'current', `property/${label}: a property ${label} in the same update leaves no variant reading as edited, and the size goes (${r.n.tag}; ${r.line}; ${r.due.tag})`);
    await reset();
  }
  {
    await oldName();
    keep(['small', 'medium'], T);
    await update(await check(T), null, T);
    const c = await check(T);
    ok(offer(c).includes('{"def":"tag","sizes":["large"],"variants":15}'), `property/unticked: after an update that renames and leaves the sizes, they are still offered (${offer(c)}; ${j(c.sizes?.kept)})`);
    await reset();
  }
  /* A person's edit is never recorded as built by that second record. Each is read again by the next check. */
  const stillEdited = async (label: string, arm: () => (() => void), edited: () => any): Promise<void> => {
    await oldName();
    const r = await run(arm);
    const again = await check(T);
    ok(r.n.tag[2] === 15 && r.line === 'tag large kept (15 variants): edited by hand (1 variant).' && j(again.sizes?.kept) === j([r.line]) && ofSize('tag', 'large').includes(edited()), `${label} (${r.n.tag}; ${r.line}; ${j(again.sizes?.kept)})`);
    await reset();
  };
  /** `f` runs once, at the first call of `c[method]` for `key` from the save on. */
  const at = (c: any, method: 'getSharedPluginData' | 'setSharedPluginData', key: string, f: () => void): (() => (() => void)) => () => {
    const real = c[method];
    const undo = asSaved(() => { let done = false; c[method] = (ns: string, k: string, v: string) => { const out = real.call(c, ns, k, v); if (k === key && !done) { done = true; f(); } return out; }; })();
    return () => { undo(); c[method] = real; };
  };
  /** The large variants with a check, the only ones the rename writes: an edit has to land on one of them to be at risk. */
  const checked = (): any[] => ofSize('tag', 'large').filter((c) => c.name.includes('selection=selected'));
  {
    let m: any;
    await stillEdited('property/edited first: a variant edited before the write stays edited', asSaved(() => { m = checked()[4]; m.opacity = 0.5; }), () => m);
  }
  {
    let x: any;
    await stillEdited('property/edited as read: a variant edited while the others are read stays edited', () => at(ofSize('tag', 'large').at(-1), 'getSharedPluginData', STAMP_KEY, () => { x = checked()[0]; x.opacity = 0.5; })(), () => x);
  }
  {
    let x: any;
    await stillEdited('property/edited as recorded: a variant edited while the records are written stays edited', () => at(checked()[0], 'setSharedPluginData', BASELINE_KEY, () => { x = checked()[1]; x.opacity = 0.5; })(), () => x);
  }
  const nested = (c: any): any => flat(c).find((n: any) => n.type === 'INSTANCE');
  {
    // Typed while the variant's own record is being read: the icon is read first, and the frame beside it after.
    let x: any;
    await stillEdited('property/edited as itself recorded: a variant edited while its own record is read keeps its old one', () => {
      const n = nested(checked()[0]), own = Object.getOwnPropertyDescriptor(n, 'getMainComponentAsync'), real = n.getMainComponentAsync?.bind(n) ?? (async () => n.mainComponent);
      let k = 0;
      const undo = asSaved(() => { n.getMainComponentAsync = async () => { if (++k === 2) { x = checked()[0]; (flat(x).find((t: any) => t.name === 'labelCheck') as any).opacity = 0.5; } return real(); }; })();
      return () => { undo(); if (own) Object.defineProperty(n, 'getMainComponentAsync', own); else delete n.getMainComponentAsync; };
    }, () => x);
  }
  {
    // A swap inside a nested instance, which shows only in the layers under it.
    let x: any;
    await stillEdited('property/edited inside: a nested instance changed while the records are written stays edited', () => at(checked()[0], 'setSharedPluginData', BASELINE_KEY, () => {
      x = checked()[1];
      const n = nested(x), under = w.shim.createFrame(); under.name = 'swapped in';
      (n.children ??= []).push(under);
    })(), () => x);
  }

  const onResize = (name: string, f: () => void): (() => void) => {
    const st = set(name), real = st.resize;
    st.resize = function (this: any, ...a: any[]) { f(); return real.apply(this, a); };
    return () => { st.resize = real; };
  };
  /* A person's own property, added and wired while the set is built, is their edit (review of #5862 @ bfe0e379). */
  const RENAMED = oldName;
  const REMOVED = (): Promise<void> => older((st) => onContent(st, 'old flag'));
  const RETYPED = (): Promise<void> => older((st, key) => { st.deleteComponentProperty(key('label')); onContent(st, 'label'); });
  for (const [label, change] of [['renamed', RENAMED], ['removed', REMOVED], ['retyped', RETYPED]] as const) {
    for (const ticked of [true, false]) {
      await change();
      let m: any = null;
      const theirs = (): (() => void) => onResize('tag', () => {
        if (m) return;
        m = ofSize('tag', 'large')[3];
        const k = set('tag').addComponentProperty('my own switch', 'BOOLEAN', true);
        const f = flat(m).find((x: any) => x.name === 'content') as any;
        f.componentPropertyReferences = { ...f.componentPropertyReferences, visible: k };
      });
      keep(['small', 'medium'], T);
      const c = await check(T);
      const undo = theirs();
      const u = await update(c, ticked ? T : null, T);
      undo();
      const again = await check(T);
      const line = 'tag large kept (15 variants): edited by hand (1 variant).';
      ok(!!m && ofSize('tag', 'large').includes(m) && ofSize('tag', 'large').length === 15 && j(again.sizes?.kept) === j([line]) && (!ticked || says(u, line)),
        `property/own, ${label}, ${ticked ? 'ticked' : 'unticked'}: a person's own property added during the build keeps the size (${count().tag}; ${offer(again)}; ${j(again.sizes?.kept)})`);
      const own = Object.keys(set('tag').componentPropertyDefinitions).find((k) => k.startsWith('my own switch'));
      if (own) set('tag').deleteComponentProperty(own);
      await reset();
    }
  }
  {
    // An older plugin's file lacks a property, and the layer it goes on has no references at all.
    let bare = 0;
    await older((st, key) => {
      st.deleteComponentProperty(key('check icon'));
      for (const n of st.children.flatMap(flat) as any[]) if (!Object.keys(n.componentPropertyReferences ?? {}).length) { n.componentPropertyReferences = null; bare++; }
    });
    const r = await run(() => () => {});
    ok(bare > 0 && r.n.tag[2] === 0 && r.line === '' && r.due.tag === 'current', `property/added to a bare layer: a property added to a layer with no references leaves no variant reading as edited, and the size goes (${bare}; ${r.n.tag}; ${r.line}; ${r.due.tag})`);
    await reset();
  }

  /* A person wires the property this update adds, itself, to a layer the build doesn't (review of #5862 @ 9e9e41c5). */
  for (const twin of [false, true]) for (const ticked of [true, false]) {
    // `check icon` is off the older file, and the update adds it back. The person wires it the moment it is there, before the
    // build wires its own layer. A twin is a second layer of that layer's name, which the size's record holds.
    const name = 'check icon', { part, field } = planSetLayout(project(componentDefs.find((d) => d.id === 'tag')!), 'test').refs.find((r) => r.prop === name)!;
    if (twin) for (const x of ofSize('tag', 'large')) {
      const f = w.shim.createFrame(); f.name = part; x.appendChild(f); if (!f.parent) f.parent = x;
    }
    await older((st, key) => { st.deleteComponentProperty(key(name)); });
    keep(['small', 'medium'], T);
    const c = await check(T);
    let m: any = null, at = '';
    const st = set('tag'), add = st.addComponentProperty;
    st.addComponentProperty = function (this: any, ...a: any[]) {
      const k = add.apply(this, a);
      if (a[0] === name && !m) {
        m = ofSize('tag', 'large').find((x) => flat(x).filter((n: any) => n.name === part).length === (twin ? 2 : 1))!;
        const f = flat(m).filter((n: any) => n.name === (twin ? part : 'content')).at(-1) as any;
        at = f.name;
        f.componentPropertyReferences = { ...f.componentPropertyReferences, [field]: k };
      }
      return k;
    };
    const undo = (): void => { st.addComponentProperty = add; };
    const u = await update(c, ticked ? T : null, T);
    undo();
    const again = await check(T), line = 'tag large kept (15 variants): edited by hand (1 variant).';
    ok(!!m && ofSize('tag', 'large').length === 15 && j(again.sizes?.kept) === j([line]) && (!ticked || says(u, line)),
      `property/theirs, ${twin ? 'twin layer, ' : ''}${ticked ? 'ticked' : 'unticked'}: the update's own new property, wired by a person to another layer (${at}), keeps the size (${count().tag}; ${offer(again)}; ${j(again.sizes?.kept)})`);
    await reset();
  }

  // In an older plugin's file the update rewrites every kept variant, and records it. Here their stamps are current, so
  // the sizes that stay on are recorded here instead, for the arms below.
  for (const c of [...kids('tag'), ...kids('tag-group')]) await writeBaseline(c);

  /* ── what the record can't show, and a person's words (review of #5862 @ 9e9e41c5) ── */
  {
    const EARLY = 'its record can’t show whether it was edited', EDITED = 'edited by hand';
    const target = async () => [{ def: 'tag', plans: project(componentDefs.find((d) => d.id === 'tag')!) }];
    const raw = (c: any): any => JSON.parse(c.getSharedPluginData(NS, BASELINE_KEY));
    const store = (c: any, b: unknown): void => c.setSharedPluginData(NS, BASELINE_KEY, j(b));
    /** Every size on, `touch` one large Tag, then large off: what the check says, and what a ticked update leaves. */
    const doubt = async (label: string, why: string, what: string, touch: (c: any) => void | Promise<void>, m = ofSize('tag', 'large')[3]): Promise<void> => {
      await touch(m);
      keep(['small', 'medium'], T);
      const c = await check(T), u = await update(c, T, T);
      const line = `tag large kept (15 variants): ${why} (1 variant).`;
      ok(!offer(c).includes('"def":"tag"') && j(c.sizes?.kept) === j([line]) && says(u, line) && ofSize('tag', 'large').includes(m), `doubt/${label}: ${what} keeps the size (${count().tag}; ${j(c.sizes?.kept)})`);
      await reset();
    };
    await doubt('accepted', EARLY, 'an edit accepted as baseline', async (m) => {
      m.opacity = 0.5;
      m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
      const u = await send({ type: 'update-sets', defs: T, previewHash: (await check(T)).previewHash, handEdits: 'accept' }, 'component-update-result');
      w.arm();
      if (m.opacity !== 0.5 || row(await check(T), 'tag').handEdited !== 0) throw new Error(`premise: the edit is there and accepted (${m.opacity}; ${u.headline})`);
    });
    await doubt('no record, then updated', EARLY, 'a variant with no record that an update then wrote', async (m) => {
      m.setSharedPluginData(NS, BASELINE_KEY, '');
      m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
      await update(await check(T), null, T);
      if (!m.getSharedPluginData(NS, BASELINE_KEY)) throw new Error('premise: the update recorded it');
    });
    const orphan = (m: any): void => { for (const k of [STAMP_KEY, BASELINE_KEY]) m.setSharedPluginData(NS, k, ''); };
    const adopt = async (m: any): Promise<void> => {
      orphan(m); m.opacity = 0.5;
      const r = await adoptMembers(w.shim as never, await target());
      if (r.sets[0]?.adopted !== 1) throw new Error(`premise: one variant is adopted (${j(r)})`);
    };
    await doubt('adopted', EARLY, 'a variant a person made and Prism3 adopted', adopt);
    await doubt('adopted, then updated', EARLY, 'one adopted and then brought to the plan', async (m) => { await adopt(m); await update(await check(T), null, T); });
    await doubt('captured', EARLY, 'a variant recorded only after it was built', async (m) => {
      m.setSharedPluginData(NS, BASELINE_KEY, '');
      const r = await captureBaselines(w.shim as never, await target());
      if (r.sets[0]?.recorded !== 1) throw new Error(`premise: one variant is recorded (${j(r)})`);
    });
    await doubt('upgraded', EARLY, 'a record upgraded over something it never held', (m) => store(m, { ...raw(m), unproven: ['.'] }));
    await doubt('links', EARLY, 'a record from before links were recorded', (m) => {
      const { reactions, ...b } = raw(m);
      if (!reactions || !m.reactions?.length) throw new Error('premise: the variant has links, recorded');
      store(m, b);
    }, ofSize('tag', 'large').find((c) => c.reactions?.length));
    await doubt('unfinished', EARLY, 'a variant an unfinished update was writing', (m) => { m.setSharedPluginData(NS, UPDATING_KEY, '[]'); m.opacity = 0.5; });
    await doubt('description', EDITED, 'a description a person wrote on a variant', (m) => { m.description = 'Use on hero cards.'; });
    await doubt('documentation link', EDITED, 'a documentation link a person added', (m) => { m.documentationLinks = [{ uri: 'https://example.com' }]; });
  }

  /* ── every field a person can change on a variant or its layers ── */
  {
    const m = ofSize('tag', 'large').find((c) => c.name.includes('selection=selected') && c.reactions?.length)!;
    const named = (name: string): any => flat(m).find((n: any) => n.name === name);
    const text = flat(m).find((n: any) => n.type === 'TEXT') as any, frame = named('content'), inst = flat(m).find((n: any) => n.type === 'INSTANCE') as any;
    /** What the removal reads of `m` with `k` set to `v` on `n`, then put back. */
    const reads = async (n: any, k: string, v: unknown): Promise<string | null> => {
      // A value typed over a bound one takes its binding off, as in Figma.
      const { [k]: _bound, ...bound } = n.boundVariables ?? {};
      const puts = Object.entries({ ...(_bound ? { boundVariables: bound } : {}), [k]: v }).map(([f, x]) => {
        const was = Object.getOwnPropertyDescriptor(n, f);
        Object.defineProperty(n, f, { configurable: true, enumerable: true, writable: true, value: x });
        return () => { if (was) Object.defineProperty(n, f, was); else delete n[f]; };
      });
      try { return await recordKeepsNow(m, m.name); } finally { puts.forEach((undo) => undo()); }
    };
    const solid = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
    const seen: [any, string, unknown][] = [
      [m, 'visible', false], [m, 'opacity', 0.5], [m, 'fills', solid], [m, 'strokes', solid], [m, 'effects', [{ type: 'LAYER_BLUR', radius: 4 }]], [m, 'cornerRadius', 3], [m, 'topLeftRadius', 3],
      [m, 'strokeWeight', 7], [m, 'strokeAlign', 'OUTSIDE'], [m, 'clipsContent', !m.clipsContent], [m, 'minWidth', 7], [m, 'maxHeight', 7], [m, 'reactions', []], [m, 'description', 'Mine.'], [m, 'documentationLinks', [{ uri: 'x' }]],
      [frame, 'name', 'Mine'], [frame, 'layoutMode', 'VERTICAL'], [frame, 'layoutWrap', 'WRAP'], [frame, 'itemSpacing', 77], [frame, 'paddingLeft', 77], [frame, 'primaryAxisAlignItems', 'MAX'], [frame, 'counterAxisAlignItems', 'MAX'],
      [frame, 'layoutSizingHorizontal', 'FILL'], [frame, 'layoutGrow', 5], [frame, 'layoutPositioning', 'ABSOLUTE'], [frame, 'constraints', { horizontal: 'MAX', vertical: 'MAX' }], [frame, 'targetAspectRatio', { x: 3, y: 1 }],
      [frame, 'componentPropertyReferences', { visible: 'mine#1:1' }], [frame, 'effectStyleId', 'S:mine'], [frame, 'boundVariables', { width: { type: 'VARIABLE_ALIAS', id: 'mine' } }],
      [text, 'textStyleId', 'S:mine'], [text, 'textAlignHorizontal', 'RIGHT'], [text, 'textAutoResize', 'TRUNCATE'], [text, 'fills', solid],
      [inst, 'mainComponent', { name: 'mine', type: 'COMPONENT', parent: null }], [inst, 'componentProperties', { 'mine#1:1': { type: 'TEXT', value: 'x' } }], [inst, 'isExposedInstance', !inst.isExposedInstance],
    ];
    const missed: string[] = [];
    for (const [n, k, v] of seen) if (!await reads(n, k, v)) missed.push(`${n.name}.${k}`);
    ok(await recordKeepsNow(m, m.name) === null && !missed.length, `walk/noticed: a change to any of ${seen.length} fields keeps the size (missed: ${missed.join(', ') || 'none'})`);

    // Each one the record can't see, with the words that name it in the guide.
    const link = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'URL', url: 'https://example.com' }] }];
    const slower = (m.reactions as any[]).map((r) => ({ ...r, actions: r.actions.map((a: any) => ({ ...a, transition: { ...a.transition, duration: 9 } })) }));
    const unseen: [any, string, unknown, string][] = [
      [frame, 'x', 77, 'a layer moved'], [frame, 'width', 77, 'resized'], [frame, 'rotation', 45, 'rotated'], [frame, 'isMask', true, 'masked'], [frame, 'locked', true, 'locked'], [m, 'cornerSmoothing', 0.6, 'corner smoothing'],
      [m, 'overflowDirection', 'VERTICAL', 'scrolling'], [m, 'layoutGrids', [{ pattern: 'GRID' }], 'layout guides'], [frame, 'itemReverseZIndex', true, 'how its layers stack'],
      [frame, 'blendMode', 'MULTIPLY', 'a blend mode'], [m, 'dashPattern', [2, 2], 'dashes'], [m, 'strokeCap', 'ROUND', 'caps'], [m, 'strokeJoin', 'ROUND', 'joins'], [m, 'fillStyleId', 'S:mine', 'a color style with the same colors'],
      [text, 'hyperlink', { type: 'URL', value: 'x' }, 'a link'], [text, 'textTruncation', 'ENDING', 'truncation'], [text, 'textCase', 'UPPER', 'its case'], [text, 'textDecoration', 'UNDERLINE', 'underline'], [text, 'paragraphSpacing', 9, 'paragraph spacing'], [text, 'listSpacing', 9, 'or list'],
      [inst, 'children', [{ name: 'typed', type: 'TEXT', characters: 'Mine' }], 'such as text typed there'],
      [frame, 'reactions', link, 'a link on a layer inside the variant'], [m, 'reactions', slower, 'the timing'],
      [frame, 'annotations', [{ label: 'x' }], 'an annotation'], [m, 'devStatus', { type: 'READY_FOR_DEV' }, 'a dev status'], [m, 'exportSettings', [{ format: 'PNG' }], 'an export setting'],
      [frame, 'explicitVariableModes', { a: 'b' }, 'a variable mode'], [frame, 'boundVariables', { ...frame.boundVariables, visible: { type: 'VARIABLE_ALIAS', id: 'mine' } }, 'a variable bound to visibility'],
    ];
    const guide = readFileSync(new URL('../../docs/public/guides/update-a-file-safely.md', import.meta.url), 'utf8');
    const said = guide.slice(guide.indexOf('Some changes leave no trace in that record.'), guide.indexOf("A prototype link isn't counted"));
    const wrong: string[] = [];
    for (const [n, k, v, words] of unseen) { if (await reads(n, k, v)) wrong.push(`${k} is noticed`); if (!said.includes(words)) wrong.push(`${k} is not in the guide`); }
    ok(said.length > 0 && !wrong.length, `walk/unnoticed: each of ${unseen.length} changes the record can't see is named in the guide (${wrong.join(', ') || 'all'})`);
  }

  /* ── a count that fails, or finds the set changed ── */
  {
    const m = ofSize('tag', 'large');
    const real = m[6].getInstancesAsync;
    const r = await run(() => { const undo = asSaved(() => { m[6].getInstancesAsync = async () => [{ id: 'gone', get parent(): never { throw new Error('in get_parent: no answer'); } }]; })(); return () => { undo(); m[6].getInstancesAsync = real; }; });
    ok(r.n.tag[2] === 15 && r.line.includes('couldn’t be read'), `running/read fails: a size whose read errors at the removal is kept (${r.n.tag}; ${r.line})`);
    await reset();
  }
  {
    const m = ofSize('tag', 'large');
    const r = await run(() => asAsked(m[14], 2, () => { w.cards.appendChild(m[3]); }));
    ok(r.n.tag[2] === 14 && m[3].parent === w.cards && r.line === 'tag large kept (14 variants): it changed since the check (1 variant).', `running/moved out as counted: a variant moved out of the set while its size is counted keeps the rest (${r.n.tag}; ${r.line})`);
    drop(m[3]);
    await reset();
  }

  /* ── Stop, and a host that stops, in the last set ── */
  {
    const r = await run(() => onResize('tag-group', stopAsked));
    ok(r.n.tag[2] === 15 && r.n['tag-group'][2] === 1 && T.every((d) => r.due[d] === 'due') && r.u.lines.includes('They stayed because the update was stopped first. To remove them, choose Remove sizes turned off in Updates again.'),
      `stop/last set: Stop pressed while the last set is written removes nothing, says so, and both sets stay due (${j(r.n)}; ${j(r.due)}; ${j(r.u.lines)})`);
    await reset();
  }
  {
    const m = ofSize('tag', 'large');
    const r = await run(() => asAsked(m[0], 1, stopAsked));
    ok(r.n['tag-group'][2] === 0 && r.n.tag[2] === 15 && r.due.tag === 'due', `stop/as counted: Stop pressed while a size is counted keeps that size (${j(r.n)}; ${j(r.due)})`);
    await reset();
  }
  {
    const r = await run(() => onResize('tag-group', () => { throw new Error('the host stopped'); }));
    ok(!r.u.ok && r.n.tag[2] === 15 && r.n['tag-group'][2] === 1, `stopped/last set: an update the host stops in its last set removes no size (${j(r.n)}; ${r.u.headline})`);
    await reset();
  }

  /* ── a removal Figma refuses, and a failure after it ── */
  const refuse = (c: any) => (): (() => void) => { const real = c.remove; c.remove = () => { throw new Error('in remove: refused'); }; return () => { c.remove = real; }; };
  {
    const r = await run(refuse(ofSize('tag', 'large')[0]));
    ok(!r.u.ok && r.n.tag[2] === 15 && r.line.startsWith('tag large: Figma refused the removal, so all 15 variants stayed (') && !r.u.lines.some((l: string) => l.includes('binding')) && r.due.tag === 'due', `refused/first: refused at the first variant, the size stays whole and says why (${r.n.tag}; ${r.line}; ${r.u.headline})`);
    await reset();
  }
  {
    const r = await run(refuse(ofSize('tag', 'large')[4]));
    ok(!r.u.ok && r.n.tag[2] === 1 && r.line.startsWith('tag large: 14 of 15 variants removed, and Figma refused the other 1 (') && r.u.lines.some((l: string) => l.startsWith('tag: ') && l.includes('14 removed by the Sizes setting') && l.includes('1 turned off and left in the file')) && r.due.tag === 'due', `refused/later: refused part-way, it says how many went and how many are left (${r.n.tag}; ${r.line}; ${r.u.headline})`);
    const v = await update(await check(T), T, T);
    ok(count().tag[2] === 0 && v.ok, `refused/run again: the next run removes the one left (${count().tag}; ${v.headline})`);
    await reset();
  }
  {
    const r = await run(() => onResize('tag', () => { if (!ofSize('tag', 'large').length) throw new Error('in resize: refused'); }));
    ok(!r.u.ok && r.n.tag[2] === 0 && r.u.lines.some((l: string) => l.startsWith('tag: ') && l.includes('15 removed by the Sizes setting') && !l.includes('left in the file')), `after/closing up fails: the result still says what went (${r.n.tag}; ${j(r.u.lines)})`);
    await reset();
  }
  keep();
  await update(await check(), null);
}

/* ── a parent kept in use keeps what it nests; one size left; a stopped run ────────────────────────────────── */
{
  const inst = w.card(ofSize('checkbox-row', 'large')[0], 'Form');
  keep(['medium']);
  const u = await update(await check(), DEFS);
  const n = count();
  ok(j([n['checkbox-row'], n['tag-group'], n.tag]) === j([[0, 2, 2], [0, 1, 0], [0, 15, 0]]) && n['checkbox-control'][0] === 0 && n['checkbox-control'][2] === 30,
    `nested/one size: each set is down to medium, and the row in use keeps the control size it nests (${j(n)}; ${u.headline})`);
  ok(j(DEFS.map(tidy)) === j(DEFS.map(() => '0 outside, 0 overlapping, 24 below')), `nested/closed up: (${j(DEFS.map(tidy))})`);
  ok(!!set('tag') && Object.keys(set('tag').componentPropertyDefinitions).includes('size'), 'one size/still a set: the size property stays, with one value');
  drop(inst);
  keep();
  await update(await check(), null);
  ok(j(count()) === j(START), `one size/back: every size again, none doubled (${j(count())})`);
}
{
  keep(['small', 'medium']);
  const c = await check();
  const nodes = below(set('tag')) as any[];
  const real = w.shim.root.findAllWithCriteria;
  const kid = kids('tag')[0], fn = kid.setSharedPluginData;
  void nodes; void real;
  // A change Update has to write on Tag, so its pass is entered, and the host stops it there.
  const resize = set('tag').resize; let stop = true;
  set('tag').resize = function (this: any, ...a: any[]) { if (stop) throw new Error('the host stopped'); return resize.apply(this, a); };
  const u = await update(c, DEFS);
  ok(!u.ok && j(count()) === j(START), `stopped/nothing removed: an update that stops part-way removes no size (${j(count())}; ${u.headline})`);
  const s = await states();
  ok(DEFS.every((d) => s[d] === 'due'), `stopped/still listed: every set still has its sizes to remove (${j(s)})`);
  stop = false; set('tag').resize = resize; kid.setSharedPluginData = fn;
  const v = await update(await check(), DEFS);
  ok(v.ok && j(count()) === j({ ...OFF, tag: [15, 15, 0] }), `stopped/run again: the next run finishes it (${j(count())}; ${v.headline})`);
}

/* ── what the update itself re-points ──────────────────────────────────────────────────────────────────────── */
{
  keep();
  await update(await check(), null);
  // Tag group's medium holds a large Tag where its plan has a medium one, as built: the update puts the medium one back.
  const inst = flat(ofSize('tag-group', 'medium')[0]).find((n: any) => n.type === 'INSTANCE') as any;
  inst.swapComponent(ofSize('tag', 'large').find((c) => c.name === String(inst.mainComponent.name).replace('size=medium', 'size=large')));
  await writeBaseline(ofSize('tag-group', 'medium')[0]);
  const T = ['tag', 'tag-group'];
  keep(['small', 'medium'], T);
  const c = await check(T);
  ok(offer(c).includes('{"def":"tag","sizes":["large"],"variants":15}') && String(inst.mainComponent.name).includes('size=large'), `re-pointed/offered: a use the update clears does not keep the size (${offer(c)}; ${j(c.sizes?.kept)})`);
  const u = await update(c, T, T);
  ok(count().tag[2] === 0 && u.ok, `re-pointed/removed: the removal runs after the sets are written, so it goes in the same run (${count().tag}; ${u.headline})`);
}

/* ── the words, a published set, and the agent link ────────────────────────────────────────────────────────── */
{
  keep();
  await update(await check(), null);
  const b = withSizes({ button: ['medium', 'large'], tag: ['small', 'medium'], 'tag-group': ['small', 'medium'] });
  const targets = await Promise.all(['tag', 'tag-group'].map(async (id) => {
    const d = componentDefs.find((x) => x.id === id)!, plans = figmaAnatomySet(materializerFor(b)(d), { swapTarget: SWAP_TARGET });
    return { def: id, plans, sizes: (await sizesLeftOut(d, sizePlanFor(b), plans))! };
  }));
  const r = await previewUpdate(w.shim as unknown as UpdateHost, targets);
  const v = previewVerdict(r);
  ok(v.lines[0].startsWith('tag: 45 variants. 15 to be removed by the Sizes setting') && !v.lines[0].includes('deprecated'), `words/dry run: counted apart from the drops (${v.lines[0]})`);
  ok(v.lines.includes('Prism3 can’t see other files. Where one uses a removed size from this library, its instances keep their look and stop updating.'), 'words/other files: what the check cannot see is said before anything goes');
  const btn = componentDefs.find((d) => d.id === 'button')!;
  const bp = figmaAnatomySet(materializerFor(b)(btn), { swapTarget: SWAP_TARGET });
  const left = await sizesLeftOut(btn, sizePlanFor(b), bp);
  ok(left?.off.size === 96 && j(left.keptFor) === j({ small: ['Banner', 'PasswordField', 'Toast'] }), `words/nested: Button small off leaves out 96 variants and names who keeps the rest (${left?.off.size}, ${j(left?.keptFor)})`);
  ok(await sizesLeftOut(btn, sizePlanFor(withSizes()), bp) === null, 'words/no setting: a brand that turns nothing off leaves nothing out');
  keep(['small', 'medium'], ['tag', 'tag-group']);
  w.shim.publish(set('tag'), 'CURRENT');
  const c = await check(['tag-group', 'tag']);
  const u = await update(c, ['tag-group', 'tag'], ['tag-group', 'tag']);
  ok(u.lines.some((l: string) => l === 'tag · 15 removed by the Sizes setting — breaks files that use this library: their instances of them stop updating.'), `published/said: a published set's removal is named as breaking files that use it (${j(u.lines)})`);
  const raw = { v: 1, id: 'a', cmd: 'update-components', args: { confirm: true, previewHash: 'h', choices: { dropSizes: ['tag'] } }, issuedAt: new Date().toISOString() };
  ok(parseCommand(raw as never).ok === false, 'agent/refused: an agent cannot ask for the removal; the panel asks the person');
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
if (failed) process.exit(1);
