/**
 * A COMPONENT'S SPECS SHEET IN ITS OWN FILE (#4488 PR 7, #6803): one kind of sheet and one count whichever way it's drawn, its place in
 * the row under its set, and that nothing of anybody's is lost or covered. Through the real `main.ts` and the panel's own planner, over
 * `docs-shim.ts`, which lays nothing out: a sheet is given a size here (`SIZE`), and every place is worked out by hand.
 *
 *   npx tsx apps/plugin/test-spec-place.ts
 *
 * Mutations, each failing the line named:
 *   leave the set's tag off a sheet drawn from the selection (`claim`)     → `one kind/…`
 *   don't look for one drawn before it had a tag (`looseSheets`)           → `earlier build/…`
 *   take every earlier one for untouched (`sheetRead`)                → `edited/…`
 *   take a copy for Prism3's (`tagOf`)                                     → `copy/…`
 *   refuse a sheet whose place is taken, or look at the sheet alone        → `room/…`
 *   leave the specs out of the row a usage draw places                     → `room/usage drawn again…`
 *   leave the variants' stamps out of `specKey`                            → `due/a set built again…`
 *   draw a family's other sets for one nobody picked (`drawSpecs`)         → `family/one drawn…`
 *   leave what was set aside where it is (`finish`)                         → `edited/…`
 *   count what somebody wrote as Prism3's to remove (`specPanelUnedited`)  → `clean up/…`
 *   leave the tab on, or off (`tabSpecs`)                                  → `tabs/…`
 *   leave out of a bigger sheet's way only what the last one didn't touch (`coversMore`) → `bigger/…`
 *   leave a new sheet on top of what was laid on the last one (`takeOrder`) → `laid on/…`
 *   ask only the set's own page for older ones (`homeOf`)                  → `copy/of two on two pages…`
 *   say every edited one is in Earlier docs                                → `edited/and the run doesn’t say…`
 *   take somebody's own set for Prism3's (`hasHome`)                       → `own set/…`
 *   leave the right-to-left set out of `specKey`                           → `due/so does a right-to-left set…`
 *   load every page again for each sheet (`specSheet`)                     → `#6891 pages/three sheets walk…`
 *   remember a walk that failed (`specRun`)                                → `#6891 pages/one page that won’t load…`
 *   don't load a page added since the walk (`specSheet`)                   → `#6891 pages/a page added since…`
 *   read a layer's type at each field of its print (`printView`)           → `#6891 reads/a print reads…`
 *   look for a title cell under each layer of a print (`ownView`)          → `#6891 reads/and looks for nothing…`
 */
import './fast-yield';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { wholeFile, type DocsHost } from './docs-shim';
import { setInDocs } from './plan-set';
import { DOC_PANEL_NS, panelPrint, printV5, readPanelTag } from './src/doc-panel';
import { usageUnedited } from './src/usage-read';
import { drawDocPanel } from './src/usage-draw';
import { isEarlierDocs, settleSheets } from './src/sheet-place';
import { earlierIn } from './src/earlier-docs';
import { readSpecTag, SPEC_PANEL_KEY } from './src/spec-tag';
import { relocateSets } from './src/page-moves';
import { SPEC_PANEL_PLAN, specPanelRead, specPanelUnedited, SPEC_PANEL_PRINT } from './src/spec-panel';
import { AUTHOR_KEY, AUTHOR_PRINT, SHEET_FROM, SHEET_KEY, SHEET_PRINT } from './src/component-sheet';
import { STAMP_KEY } from './src/write-components';
import { persistInput } from './src/persist-figma';
import { readPick as pickIn, editedSince, SHEET_SEEN } from './src/sheet-pick';
import { targetOf } from './src/component-facts';
import { planFor } from './src/ui/component-sheet';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4488 ${label}`); else { failed++; console.error(`  ✗ #4488 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 700)}`); };
const HERE = dirname(fileURLToPath(import.meta.url)), HARBOR = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor;
const SIZE: Record<string, [number, number]> = { usage: [4600, 3000], specs: [2200, 4000] };
const names = (id: string): string => componentDefs.find((d) => d.id === id)?.name ?? id;

const changed: ((e: Any) => void)[] = [];
/** The file now open, for `main.ts`, which is loaded once and holds the global. */
let host: DocsHost, page: Any, sel: Any[] = [], posts: Any[] = [], store = new Map<string, string>();
const data = { getSharedPluginData: (n: string, k: string) => store.get(`${n}/${k}`) ?? '', setSharedPluginData: (n: string, k: string, v: string) => void store.set(`${n}/${k}`, v), getPluginData: () => '', setPluginData: () => undefined };
/** Figma's layout, for the frames whose size matters here. */
const createFrame = (): Any => { const n = host.api.createFrame(); for (const [i, k] of (['width', 'height'] as const).entries()) { let own = n._own[k]; Object.defineProperty(n._own, k, { configurable: true, enumerable: true, get: () => { const at = / (usage|specs)(?: \(\w+\))?$/.exec(String(n._own.name)); return at ? SIZE[at[1]][i] : own; }, set: (x) => { own = x; } }); } return n; };
const root: Any = { ...data, name: 'f', get children() { return host.pages; }, appendChild: () => undefined, insertChild: (i: number, p: Any) => { host.pages.splice(host.pages.indexOf(p), 1); host.pages.splice(i, 0, p); }, findAllWithCriteria: (c: Any) => host.api.root.findAllWithCriteria(c) };
const byId = (id: string): Any => { for (const p of host.pages) { const hit = String(p.id) === id ? p : p.findAll((n: Any) => String(n.id) === id)[0]; if (hit) return hit; } return null; };
const fig: Any = new Proxy({ root, viewport: { scrollAndZoomIntoView: () => undefined }, showUI: () => undefined, on: (e: string, f: Any) => { if (e === 'documentchange') changed.push(f); }, off: () => undefined, notify: () => undefined, createFrame,
  createPage: () => host.page('Page'), clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, saveVersionHistoryAsync: async () => ({ id: 'v' }), getStyleByIdAsync: async (id: string) => host.styles.find((s) => s.id === id) ?? null, getNodeByIdAsync: async (id: string) => byId(id), loadAllPagesAsync: async () => undefined,
  ui: { postMessage: (m: Any) => { posts.push(m); if (m.type === 'sheet-facts') queueMicrotask(() => { let plan = null; try { plan = planFor(m); } catch (e) { console.error(e); } fig.ui.onmessage({ type: 'sheet-plan', id: m.id, plan }); }); }, resize: () => undefined, on: () => undefined } }, {
  get: (t, k) => (k === 'currentPage' ? new Proxy(page, { get: (p, x) => (x === 'selection' ? sel : p[x]), set: (p, x, v) => { if (x === 'selection') sel = v; else p[x] = v; return true; } })
    : k in t ? (t as Any)[k] : k === 'variables' ? { ...host.api.variables, getVariableByIdAsync: async (id: string) => host.vars.find((v) => v.id === id) ?? null, getVariableCollectionByIdAsync: async (id: string) => host.cols.find((c) => c.id === id) ?? null } : (host.api as Any)[k]),
});
Object.assign(globalThis, { figma: fig, __html__: '', PRISM3_BUILD: 'test', PRISM3_DEV: false, PRISM3_NETWORK: false });

/** A new file: `ids`' sets in a row on one page, a few variants of each. */
const open = async (...ids: string[]): Promise<Record<string, Any>> => {
  host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/harbor', f), 'utf8')));
  store = new Map(); sel = []; posts = [];
  page = host.page('↳ Component'); host.page('↳ File Components'); host.page('Notes'); host.current = page;
  persistInput(root, HARBOR);
  const sets = Object.fromEntries(ids.map((id, i) => [id, add(id, 100 + i * 1100)]));
  await row();   // the file read as the panel opens it
  return sets;
};
const add = (id: string, x: number): Any => {
  const set = setInDocs(host, page, id, HARBOR, (_, i) => i < 6);
  Object.assign(set._own, { x, y: 200, width: 900, height: 400 });
  for (const m of set.children) m.setSharedPluginData('prism3', STAMP_KEY, '1.0.0|0123456789abcdef|1');
  return set;
};
const { ACTIONS } = await import('./src/main') as Any;
/** The file as somebody changed it: `main.ts` reads it again. */
const fresh = (): void => { for (const f of changed) f({ documentChanges: [{ type: 'CREATE', id: 'x', node: { type: 'COMPONENT_SET' } }] }); };
const act = async (run: (sink: Any) => Promise<void>): Promise<Any> => { fresh(); const out: Any[] = []; await run({ post: (m: Any) => out.push(m), data: () => undefined }); return out.find((m) => m.type === 'component-update-result' || m.type === 'doc-settings-result') ?? out.at(-1); };
const keep = (specs: Any): void => fig.ui.onmessage({ type: 'doc-settings-save', settings: { panels: false, cover: null, styleGuide: null, specs } });
const settle = async (): Promise<void> => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };
const update = (): Promise<Any> => act((sink) => ACTIONS.drawSpecs(undefined, 'due', sink));
/** What Docs' dialog asks for with `n` selected. `join`: as it asks where the component joins the list. */
const asks = async (n: Any, join: 'keep' | 'list' | null = 'keep'): Promise<Any> => { const t = await targetOf(n); return { layer: String(n.id), id: typeof t === 'string' ? '' : String((t.target as Any).id), ...(join ? { join } : {}) }; };
const readPick = (at: Any, sets: Any[] = []): Promise<Any> => pickIn(at, { sets: () => sets, brand: () => true });
const select = async (n: Any, join: 'keep' | 'list' | null = 'keep'): Promise<Any> => { fresh(); sel = [n]; posts.length = 0; fig.ui.onmessage({ type: 'draw-sheet', of: await asks(n, join) }); for (let i = 0; i < 9000 && !posts.some((p) => p.type === 'component-update-result'); i++) await new Promise((r) => setImmediate(r)); return posts.find((p) => p.type === 'component-update-result'); };
/** What Docs says of the specs. */
let seq = 0;
const row = async (): Promise<Any> => { fresh(); posts.length = 0; const n = ++seq; fig.ui.onmessage({ type: 'docs-state-request', seq: n }); for (let i = 0; i < 9000 && !posts.some((p) => p.type === 'docs-state' && p.seq === n); i++) await new Promise((r) => setImmediate(r)); const s = posts.find((p) => p.type === 'docs-state')?.state?.specs; return s && { drawn: s.drawn, toDraw: s.toDraw, stale: s.stale }; };
const usage = async (set: Any): Promise<Any> => { await drawDocPanel(fig, set, componentDefs.find((d) => d.id === set.name)!, { names }); return page.children.find((n: Any) => { const t = readPanelTag(n); return t?.state === 'live' && t.set === set.id; }); };
const sheets = (): Any[] => page.children.filter((n: Any) => / specs/.test(n.name));
const at = (n: Any): number[] => [n.x, n.y];
const box = (name: string, x: number, y: number, width: number, height: number, type = 'FRAME'): Any => { const n = host.node(type); Object.assign(n._own, { name, x, y, width, height }); page._kids.push(n); n._setParent(page); return n; };
const words = (n: Any): string => n.findAll((x: Any) => x.type === 'TEXT').map((x: Any) => x.characters).join('\n');
/** The 880 panel an earlier build drew beside a set. */
const olderSpec = async (set: Any): Promise<Any> => {
  const p = box(`${names(set.name)} specs`, 1040, 200, 880, 2400), t = host.node('TEXT');
  Object.assign(t._own, { name: 'text', characters: 'Each value is a variable.' }); p._kids.push(t); t._setParent(p); host.loaded.add('Inter|Regular');
  p.setSharedPluginData(DOC_PANEL_NS, SPEC_PANEL_KEY, JSON.stringify({ v: 1, def: set.name, set: set.id, state: 'live', id: p.id }));
  p.setSharedPluginData(DOC_PANEL_NS, 'specPanelPlan', '3:abc');
  p.setSharedPluginData(DOC_PANEL_NS, SPEC_PANEL_PRINT, await panelPrint(p));
  return p;
};
/** A sheet the selection drew before it had its set's tag. */
const olderSheet = async (set: Any): Promise<Any> => { await select(set); const s = sheets()[0]; s.setSharedPluginData('prism3', SPEC_PANEL_KEY, ''); s.setSharedPluginData('prism3', SPEC_PANEL_PLAN, ''); s.setSharedPluginData('prism3', SHEET_KEY, JSON.stringify({ id: set.id, name: set.name })); s.x = 9000; return s; };
const CHOSEN = (...list: string[]) => ({ choice: 'chosen', list });

console.log('one kind of sheet, whichever way it is drawn (#6803)\n');
{
  const { divider } = await open('divider');
  keep(CHOSEN('divider')); await settle();
  is(await row(), { drawn: [], toDraw: ['divider'], stale: [] }, 'due/a picked component with no sheet is to draw');
  const v = await update(), one = sheets()[0], said = words(one);
  is([v?.completed, sheets().length, one.name, at(one)], [true, 1, 'Divider specs', [100, 760]], `one kind/Update file draws one, under the set (${v?.headline} ${v?.summary})`);
  is(await row(), { drawn: ['divider'], toDraw: [], stale: [] }, 'due/and then nothing is');
  const w = await select(divider);
  is([w?.completed, sheets().length, sheets()[0] === one, words(sheets()[0]) === said, at(sheets()[0])], [true, 1, false, true, [100, 760]], `one kind/the selection draws the same sheet in the same place, and there is still one (${w?.summary})`);
  is(await row(), { drawn: ['divider'], toDraw: [], stale: [] }, 'one kind/and one count');
  await update();
  ok(sheets().length === 1, 'one kind/nothing is due after it');
}
{
  const { tag } = await open('tag');
  const w = await select(tag);
  is([w?.completed, await row(), JSON.parse(store.get('prism3/prism3:docSettings') ?? 'null')?.specs], [true, { drawn: ['tag'], toDraw: [], stale: [] }, CHOSEN('tag')], 'one kind/drawn from the selection in a file that kept none: counted, and it alone is Chosen');
  // #4882 (Q-DX5 A). (mutation: `pickDrawn` leaving a kept list as it is → `chosen/`; adding under All → `chosen/all`)
  const kept = (): Any => JSON.parse(store.get('prism3/prism3:docSettings') ?? 'null')?.specs;
  keep(CHOSEN('divider')); await settle(); await select(tag);
  is(kept(), CHOSEN('divider', 'tag'), '#4882 chosen/the component drawn from the selection joins the ones already chosen');
  await select(tag);
  is(kept(), CHOSEN('divider', 'tag'), '#4882 chosen/and only once');
  keep({ choice: 'all', list: [] }); await settle(); await select(tag);
  is(kept(), { choice: 'all', list: [] }, '#4882 chosen/all: All has it already, so the choice stays');
  // Somebody's own set that has the name of one of Prism3's: the strip calls it theirs, so the press chooses nothing.
  keep(CHOSEN('divider')); await settle();
  const stamps = tag.children.map((m: Any) => m.getSharedPluginData('prism3', STAMP_KEY)), bare = (on: boolean): void => tag.children.forEach((m: Any, i: number) => m.setSharedPluginData('prism3', STAMP_KEY, on ? stamps[i] : ''));
  bare(false); await select(tag);
  is([(await readPick({ selection: [tag], children: page.children })).picked?.ours, kept()], [false, CHOSEN('divider')], '#4882 chosen/a set of somebody\'s own named like one of Prism3\'s joins nothing');
  bare(true);
  is((await readPick({ selection: [tag], children: page.children })).picked, { layer: tag.id, id: tag.id, name: 'Tag', ours: true, library: false, drawn: true, lead: 'tag', page: '↳ Component' }, '#4882 pick/Docs is told which component it lists it under, by the name people read, and the page its sheet goes on');
  // #7131: on None a press draws one sheet, and None stays. (mutation: `pickDrawn` leaving an unsaved choice unsaved → `none/stays`)
  store.delete('prism3/prism3:docSettings'); sheets().forEach((n) => n.remove()); await row();
  const alone = await select(tag, null);
  is([alone?.completed, sheets().length, kept(), await row()], [true, 1, { choice: 'none', list: [] }, { drawn: ['tag'], toDraw: [], stale: [] }], '#7131 none/stays: in a file that never saved a choice, the one sheet doesn’t read back as a list of one');
  await select(tag);
  is(kept(), CHOSEN('tag'), '#7131 none/kept: ticked, it alone is the list');
  // The dialog opened on Only some, and somebody chose None before the press, or while it drew. (mutation: `pickDrawn` not asking which join → this)
  const NONE = { choice: 'none', list: ['badge'] };
  keep(NONE); await settle(); await select(tag, 'list');
  const before = kept();
  keep(CHOSEN('badge')); await settle();
  const post = fig.ui.postMessage; let once = false; fig.ui.postMessage = (m: Any) => { if (m.type === 'sheet-facts') { once = true; store.set('prism3/prism3:docSettings', JSON.stringify({ ...JSON.parse(store.get('prism3/prism3:docSettings')!), specs: NONE })); } post(m); };
  await select(tag, 'list'); fig.ui.postMessage = post;
  is([before, once, kept()], [NONE, true, NONE], '#7131 none/chosen meanwhile: joining the list never moves None, before the press or while it draws, and the remembered list stays');
  keep(CHOSEN('badge')); await settle(); await select(tag, 'list');
  is(kept(), CHOSEN('badge', 'tag'), '#7131 some/joins: on Only some it joins');
  const other = host.pages.find((p) => p.name === 'Notes'); page = other;
  const far = await select(tag); page = host.pages.find((p) => p.name === '↳ Component');
  is([far?.completed, sheets().length, other.children.length, far?.sheet === sheets()[0].id], [true, 1, 0, true], 'one kind/asked for from another page, it is still drawn under its set, and the result names its layer');
}

console.log('\nwhat was there before\n');
{
  const { divider } = await open('divider'), sheet = await olderSheet(divider), panel = await olderSpec(divider);
  keep(CHOSEN('divider')); await settle();
  is(await row(), { drawn: [], toDraw: [], stale: [{ id: 'divider', why: ['look'] }] }, 'earlier build/both kinds on the page: drawn in an earlier look');
  await update();
  is([sheets().length, sheet.removed, panel.removed, at(sheets()[0]), page.children.some(isEarlierDocs)], [1, true, true, [100, 760], false], 'earlier build/neither was touched, so one sheet takes the place of both');
}
{
  const { divider } = await open('divider'); await olderSheet(divider);
  keep(CHOSEN('divider')); await settle();
  is(await row(), { drawn: [], toDraw: [], stale: [{ id: 'divider', why: ['look'] }] }, 'earlier build/one the selection drew alone is counted, and is behind');
}
{
  const { divider } = await open('divider'), panel = await olderSpec(divider);
  panel._kids[0].characters = 'Our own note on this rule.';
  keep(CHOSEN('divider')); await settle();
  const v = await update(), earlier = page.children.find(isEarlierDocs);
  is([sheets().length, panel.removed, earlierIn([earlier]).map((n: Any) => [n === panel, n.name, words(n)]), readSpecTag(panel)?.state], [1, false, [[true, 'Divider specs (edited)', 'Our own note on this rule.']], 'kept'], 'edited/an 880 panel somebody changed goes whole into Earlier docs');
  ok(String(v?.summary).includes('The specs sheet for divider was edited by hand, so it is kept as "Divider specs (edited)" in Earlier docs'), 'edited/and the run says so');
  ok(earlier.y >= 760 + SIZE.specs[1], 'edited/below the new sheet');
  is(await row(), { drawn: ['divider'], toDraw: [], stale: [] }, 'edited/and it is no longer counted');
  // The new one, edited in turn.
  const s = sheets()[0], t = s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Text')[0]; t.characters = 'Reworded by hand';
  await select(divider);
  is([sheets().length, earlierIn([earlier]).length, words(earlierIn([earlier])[1]).includes('Reworded by hand')], [1, 2, true], 'edited/so does a sheet somebody changed, whichever way the next one is drawn');
}
{
  // #7106: one somebody moved goes back under its set at the next draw, and the run says so. Mutation: `specMovedByHand` giving false (`spec-panel.ts`) → this; giving true → `moved back/not said again`.
  const { divider } = await open('divider'); keep(CHOSEN('divider')); await settle(); await update();
  const first = await select(divider), s = sheets()[0]; s.x = 7000; s.y = 90;
  const v = await select(divider), again = await select(divider), line = 'The specs sheet for divider is back in its place under the set. Somebody had moved one of the two';
  is([at(sheets()[0]), String(v?.summary).includes(line)], [[100, 760], true], `#7106 moved back/the run says so (${v?.summary})`);
  is([first, again].map((x: Any) => String(x?.summary).includes('back')), [false, false], `#7106 moved back/not said again (${again?.summary})`);
  // Beside the usage sheets, which move with the set: one line, for them.
  const u = await usage(divider); await select(divider);
  const beside = at(sheets()[0]); u.x = 6000;
  const w = await select(divider);
  is([at(sheets()[0]), String(w?.summary).includes('The usage sheet for divider is back under its set'), String(w?.summary).includes('The specs sheet for divider is back')], [beside, true, false], `#7106 moved back/the usage sheets, put back by a specs draw (${w?.summary})`);
}
// #7106, the review of #7218: A MOVE PRISM3 MAKES IS NOBODY'S. Update file moves Image from its former page to its own. Mutations: `ownerSet` without the specs (`doc-panel.ts`) → `its sheets go with it`; a page of its own read
// as moved by hand (`specMovedByHand`) → `left behind by an earlier version`; `a.parent === idOf(set.parent)` out of `sheetsMovedByHand` (`set-moved.ts`) → `on another page`; `!unmoved` out of `homeOf` → `a set reached them`.
for (const withUsage of [true, false]) {
  const is2 = withUsage ? 'with usage sheets' : 'alone', { image } = await open('image');
  page.name = '↳ Image Placeholder'; keep(CHOSEN('image')); await settle();
  if (withUsage) await usage(image);
  await select(image);
  const s = sheets()[0], dx = s.x - image.x, dy = s.y - image.y, from = page;
  const r = await relocateSets(new Proxy(fig, { get: (t, k) => (k === 'createPageDivider' ? () => host.page('---') : t[k]) })), to = image.parent;
  page = to; host.current = to;
  is([r.moved.length, to !== from, s.parent === to, [s.x - image.x, s.y - image.y]], [1, true, true, [dx, dy]], `#7106 moved by Prism3/its sheets go with it to its page, ${is2}`);
  const v = await select(image);
  ok(!/back (under|in)/.test(String(v?.summary)) && sheets().length === 1, `#7106 moved by Prism3/and nothing is said of anybody, ${is2} (${v?.summary})`);
  // As a file an earlier version moved holds it: the sheet left on the former page.
  from.appendChild(sheets()[0]);
  const w = await select(image);
  ok(!/back (under|in)/.test(String(w?.summary)), `#7106 moved by Prism3/left behind by an earlier version, and nothing is said of anybody, ${is2} (${w?.summary})`);
}
{
  // The usage sheets, moved by a specs draw because a set reached them.
  const { divider } = await open('divider'); keep(CHOSEN('divider')); await settle();
  const u = await usage(divider); await select(divider);
  const was = at(u); box('badge', 200, 900, 500, 300, 'COMPONENT_SET');
  const v = await select(divider);
  ok(at(u)[1] > was[1]! && !/back (under|in)/.test(String(v?.summary)), `#7106 moved by Prism3/a set reached them, so they move with nothing said (${at(u)}; ${v?.summary})`);
  // The set dragged from a specs sheet that stands alone: either may have been moved.
  const t = await open('divider'); keep(CHOSEN('divider')); await settle(); await select(t.divider); t.divider.x = 3000;
  const w = await select(t.divider);
  ok(String(w?.summary).includes('The specs sheet for divider is back in its place under the set. Somebody had moved one of the two'), `#7106 moved back/a set dragged from its specs sheet (${w?.summary})`);
}
{
  // Copies.
  const { divider } = await open('divider'); await select(divider);
  const mine = sheets()[0].clone(); page.appendChild(mine); mine.x = 9000; mine.name = 'Divider specs, for the handbook';
  const was = words(mine);
  await select(divider);
  is([sheets().length, mine.removed, words(mine) === was, at(mine)], [2, false, true, [9000, mine.y]], 'copy/one somebody made of a sheet is theirs: it stays where they put it');
  is(await row(), { drawn: ['divider'], toDraw: [], stale: [] }, 'copy/and is not counted');
}
{
  // Two untagged ones: nobody can say which is the copy.
  const { divider } = await open('divider'), one = await olderSheet(divider), two = one.clone(); page.appendChild(two); two.x = 12000;
  await select(divider);
  is([one.removed, two.removed, sheets().length], [false, false, 3], 'copy/of two sheets from before a sheet named its own layer, neither is removed');
}

{
  // The same two, one on another page: asked of the whole file, so neither is removed whichever page is drawn on.
  const { divider } = await open('divider'), one = await olderSheet(divider), two = one.clone(), notes = host.pages.find((p: Any) => p.name === 'Notes')!; notes.appendChild(two);
  keep({ choice: 'all', list: [] }); await settle(); await update();
  is([one.removed, two.removed, sheets().length], [false, false, 2], 'copy/of two on two pages, neither is removed');
  two.remove(); await select(divider);
  is([one.removed, sheets().length], [false, 2], 'copy/and with one of them gone, the other is still not taken for Prism3’s');
}
{
  // An edited sheet somebody moved to another page.
  const { divider } = await open('divider'); await select(divider);
  const s = sheets()[0], notes = host.pages.find((p: Any) => p.name === 'Notes')!; s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Text')[0].characters = 'Reworded by hand'; notes.appendChild(s);
  keep(CHOSEN('divider')); await settle(); s.setSharedPluginData('prism3', SPEC_PANEL_PLAN, '4:0000');
  const v = await update();
  is([s.parent === notes, readSpecTag(s)?.state, page.children.some(isEarlierDocs)], [true, 'kept', false], 'edited/one moved to another page stays there');
  ok(String(v?.summary).includes('is kept as "Divider specs (edited)", where somebody moved it') && !String(v?.summary).includes('Earlier docs'), `edited/and the run doesn’t say it is in Earlier docs (${v?.summary})`);
}

console.log('\nits place\n');
{
  const { divider, tag } = await open('divider', 'tag');
  const u = await usage(divider);
  is(at(u), [100, 760], 'room/fixture: the usage sheets are under the set');
  // What the live run found: another set of ours stands where the sheet goes, right of the usage sheets.
  Object.assign(tag._own, { x: 5200, y: 700, height: 600 });
  const note = box('Our research', 6000, 1500, 400, 300);
  keep(CHOSEN('divider')); await settle();
  const v = await update(), s = sheets()[0];
  is([v?.completed, at(s), at(u), at(tag), at(note)], [true, [4780, 1960], [100, 1960], [5200, 700], [6000, 1500]], `room/a set where the sheet goes, and somebody’s own frame: the whole row goes under both, and neither moves (${v?.headline} ${v?.summary})`);
  // A set grows, or is added, once the sheets are there.
  tag._own.height = 2000;
  settleSheets(page);
  is([at(u), at(s)], [[100, 2860], [4780, 2860]], 'room/a set that grows onto the row moves the row, never the other way');
  // The usage alone is drawn again, with somebody's frame put where only the specs would land.
  Object.assign(divider._own, { height: 3200 });
  const wall = box('Our board', 5000, 3300, 300, 500);
  const again = await usage(divider);
  is([at(again), at(sheets()[0]), at(wall)], [[100, 3960], [4780, 3960], [5000, 3300]], 'room/usage drawn again: its specs go with it, and land on nobody’s work');
  // A note laid on the sheet doesn't push it away at each redraw.
  const sticky = box('Sticky', 5000, 5000, 200, 200);
  await select(divider);
  is([at(sheets()[0]), at(sticky)], [[4780, 3960], [5000, 5000]], 'room/a note somebody laid on the sheet doesn’t move the next one');
}
{
  // No sheet of usage: the specs take the first place, and the next component's row is clear of it.
  const { divider, tag } = await open('divider', 'tag'); void divider; void tag;
  keep({ choice: 'all', list: [] }); await settle();
  await update();
  const s = Object.fromEntries(sheets().map((n) => [n.name, at(n)]));
  is(s, { 'Tag specs': [1200, 760], 'Divider specs': [100, 760 + 4000 + 160] }, 'room/two sheets drawn in one run are never on each other');
}

{
  // Set aside by an earlier release: this component's joins Earlier docs, and another component's stays, with the sheet below it. A
  // copy somebody put where the sheet goes is as much in the way.
  const { divider, tag } = await open('divider', 'tag'), aside = async (set: Any, name: string, x: number): Promise<Any> => { const p = await olderSpec(set); Object.assign(p._own, { name, x, y: 900 }); p.setSharedPluginData(DOC_PANEL_NS, SPEC_PANEL_KEY, JSON.stringify({ v: 1, def: set.name, set: set.id, state: 'kept', id: p.id })); return p; };
  const mine = await aside(divider, 'Divider specs (edited)', 100), theirs = await aside(tag, 'Tag specs (edited)', 1100);
  await select(divider);
  const s = sheets().find((n) => n !== theirs)!, earlier = page.children.find(isEarlierDocs);
  is([earlierIn([earlier]).map((n: Any) => n.name), mine.parent === earlier, theirs.parent === page, at(theirs), at(s)], [['Divider specs (edited)'], true, true, [1100, 900], [100, 900 + 2400 + 160]], 'set aside before/this component’s goes into Earlier docs, and another’s is never covered');
  const copy = s.clone(); page.appendChild(copy); Object.assign(copy._own, { name: 'Ours', x: s.x + 40, y: s.y + s.height + 100 });
  Object.assign(divider._own, { height: 400 + 3000 });
  await select(divider);
  const now = sheets().find((n) => n !== theirs)!;
  is([copy.removed, now.y >= copy.y + copy.height + 160 || now.y + now.height + 80 <= copy.y], [false, true], 'copy/one in the way of the next sheet is never covered');
}

{
  // #6891: a real run of 50 sheets took 14 minutes. Loading a page hands the thread back, so the walk is the run's, not each sheet's.
  let adds = 0;
  const walks = async (refuse: number, drawn: number, ...ids: string[]): Promise<number> => {
    await open(...ids); keep({ choice: 'all', list: [] }); await settle();
    let n = 0; adds = 0;
    Object.defineProperty(host.pages[2], 'loadAsync', { configurable: true, value: async () => { if (++n === refuse) throw new Error('in loadAsync: The page was removed'); } });
    const plain = fig.loadAllPagesAsync; fig.loadAllPagesAsync = async () => { adds++; };
    const v = await update(); fig.loadAllPagesAsync = plain;
    is([v?.lines[0], sheets().length], [`Drew ${drawn} of ${ids.length}.`, drawn], `#6891 pages/${refuse ? 'one page that won’t load once costs its own sheet, not the run' : `fixture: ${drawn} drawn`}`);
    return n;
  };
  const one = await walks(0, 1, 'divider'), alone = adds, three = await walks(0, 3, 'divider', 'tag', 'badge');
  ok(adds === alone + 2, `#6891 pages/a page added since the walk is loaded before each sheet (${alone}, ${adds})`);
  await walks(one, 2, 'divider', 'tag', 'badge');   // the last walk a run makes is the sheets' own
  ok(one > 0 && three === one, `#6891 pages/three sheets walk the file's pages no more often than one does (${one}, ${three})`);
  // What one more text costs a print, in reads of the host: each field once, and nothing looked for under a layer.
  const cost = async (texts: number): Promise<number> => {
    const f = host.node('FRAME'); for (let i = 0; i < texts; i++) { const t = host.node('TEXT'); f._kids.push(t); t._setParent(f); }
    const was = host.reads; await panelPrint(f); return host.reads - was;
  };
  const each = await cost(11) - await cost(10);
  ok(each > 20 && each < 60, `#6891 reads/a print reads a text's fields once each (${each})`);
  let looked = 0; const f = host.node('FRAME'), find = f.findOne; Object.defineProperty(f, 'findOne', { configurable: true, value: (p: Any) => { looked++; return find(p); } });
  await panelPrint(f);
  ok(looked === 0, `#6891 reads/and looks for nothing under a layer (${looked})`);
}

{
  // #7131, the second review: read while it held no sheets, and an older plugin's sheet arrived since. (mutation: an earlier read trusted → this)
  const { badge, tag } = await open('badge', 'tag'); await select(badge, null);
  store.delete('prism3/prism3:docSettings');
  await select(tag, null);
  is(JSON.parse(store.get('prism3/prism3:docSettings') ?? 'null')?.specs, CHOSEN('badge'), '#7131 older/a sheet that arrived after the last read still counts: None is not written over it');
  // Deleted just after the press. (mutation: Figma's own error shown → this)
  const of = await asks(tag, null), post = fig.ui.postMessage; posts.length = 0; sheets().forEach((n) => n.remove());
  fig.ui.postMessage = (m: Any) => { if (m.type === 'sheet-facts') { tag.remove(); Object.defineProperty(tag, 'name', { configurable: true, get: () => { throw new Error('in get_name: The node with id "1:2" does not exist'); } }); } post(m); };
  fig.ui.onmessage({ type: 'draw-sheet', of });
  for (let i = 0; i < 9000 && !posts.some((p) => p.type === 'component-update-result'); i++) await new Promise((r) => setImmediate(r));
  fig.ui.postMessage = post;
  const v = posts.find((p) => p.type === 'component-update-result');
  is([v?.ok, v?.summary, sheets().length, tag.removed], [false, 'That component is no longer in this file.', 0, true], '#7131 asked/one deleted just after the press is said in plain words, and nothing is drawn');
}

console.log('\nwhat the panel can tell of the selection (#7131)\n');
{
  const { tag, badge } = await open('tag', 'badge'), here = (sets: Any[], ...selection: Any[]): Promise<Any> => readPick({ selection, children: page.children }, sets);
  const frame = (more: Any): Any => ({ type: 'FRAME', id: 'f', name: 'Card', parent: page, ...more });
  const plain = frame({ detachedInfo: null }), loose = frame({ detachedInfo: { type: 'local', componentId: tag.id } });
  is([await here([]), await here([], tag, badge), await here([], plain), await here([], loose), await here([], { type: 'TEXT', id: 't', parent: loose })].map((x) => x.none), ['nothing', 'several', 'other', 'detached', 'detached'], 'pick/nothing, several layers, a plain layer, a detached copy, and a layer in one are told apart');
  const copy = tag.children[0].createInstance(), got = (await here([], copy)).picked;
  is([got.copy, got.id, got.layer, got.name], [true, tag.id, String(copy.id), 'Tag'], 'pick/a copy stands for its set, and says it is a copy');
  // A duplicate of a set, on its page, or on another one the last read of the file found. (mutation: `twinsOf` asking one of the two → `twins`)
  const twin = add('tag', 5000), near = (await here([], tag)).picked.twins; twin.remove();
  const away = host.node('COMPONENT_SET'); away._own.name = 'tag'; const far = (await here([tag, away, badge], tag)).picked.twins; away.remove?.(); Object.defineProperty(away, 'removed', { configurable: true, value: true });
  is([near, far, (await here([tag, away, badge], tag)).picked.twins], [2, 2, undefined], 'pick/twins: two sets of one name are counted wherever the second is, and one deleted since isn’t');
  // Edited since its sheet, and by hand alone.
  const since = (): Promise<boolean> => editedSince(String(tag.id), fig, async () => undefined);
  const before = await since(); await select(tag); const fresh0 = await since();
  tag.children[1]._own.opacity = 0.5; const edited = await since();
  await select(tag); const again = await since();
  is([before, !!sheets()[0].getSharedPluginData('prism3', SHEET_SEEN), fresh0, edited, again], [false, true, false, true, false], 'pick/edited: not before it has a sheet, nor after one is drawn, but after a hand edit, until it is drawn again');
  let paused = 0; const ended = await editedSince(String(tag.id), fig, async () => { paused++; throw new Error('moved'); }).then(() => false, () => true);
  is([ended, paused], [true, 1], 'pick/edited: the read ends at the first variant once the selection has moved');
  // The one asked for is drawn, whatever is selected by then; one deleted is said, and nothing is drawn.
  sheets().forEach((n) => n.remove()); const of = await asks(badge, null);
  const ask = async (): Promise<Any> => { posts.length = 0; fig.ui.onmessage({ type: 'draw-sheet', of }); for (let i = 0; i < 9000 && !posts.some((p) => p.type === 'component-update-result'); i++) await new Promise((r) => setImmediate(r)); return posts.find((p) => p.type === 'component-update-result'); };
  sel = [tag]; await ask();
  is([sheets().map((n) => n.name), sel[0] === tag], [['Badge specs'], true], 'asked/the component the dialog named is drawn though another is selected, and the selection stays');
  badge.remove(); sheets().forEach((n) => n.remove()); const gone = await ask();
  is([gone?.ok, gone?.summary, sheets().length], [false, 'That component is no longer in this file.', 0], 'asked/one deleted since the dialog opened is said, and nothing is drawn');
}

console.log('\na redraw that is bigger, and what was laid on the last one\n');
/** Whether `a` covers any of `b`. */
const over = (a: Any, b: Any): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
/** What `run` draws is `high`; what is there keeps its size. */
const taller = async (kind: 'usage' | 'specs', high: number, run: () => Promise<unknown>): Promise<void> => {
  const was = SIZE[kind];
  for (const n of page.children) if (n._own && / (usage|specs)$/.test(n.name)) for (const k of ['width', 'height']) Object.defineProperty(n._own, k, { configurable: true, enumerable: true, writable: true, value: n[k] });
  SIZE[kind] = [was[0], high];
  try { await run(); } finally { SIZE[kind] = was; }
};
const above = (a: Any, b: Any): boolean => page.children.indexOf(a) > page.children.indexOf(b);
{
  // EXPECTED by hand: below the board, 160 under it.
  const { divider } = await open('divider'), panel = await olderSpec(divider); Object.assign(panel._own, { x: 100, y: 760 });
  const board = box('Our board', 960, 800, 900, 900);
  keep(CHOSEN('divider')); await settle(); await update();
  is([panel.removed, at(board), at(sheets()[0]), over(sheets()[0], board)], [true, [960, 800], [100, 1860], false], 'bigger/an 880 panel’s place is taken by a wider sheet: a frame that only met the panel’s edge is not covered');
}
{
  const { divider } = await open('divider'); await select(divider);
  const note = box('Our note', 400, 1000, 200, 200), board = box('Our board', 200, 4740, 900, 900);
  await select(divider);
  is([at(sheets()[0]), above(note, sheets()[0]), above(board, sheets()[0])], [[100, 760], true, true], 'laid on/the next sheet takes the same place, under what somebody laid on the last one');
  sheets()[0].setSharedPluginData('prism3', SPEC_PANEL_PLAN, '4:0000');
  await taller('specs', 6000, async () => { await update(); is([at(sheets()[0]), over(sheets()[0], board), at(board)], [[100, 5800], false, [200, 4740]], 'bigger/a sheet that grows goes below a frame it would cover more of'); });
}
{
  // Usage by the same rule.
  const { divider } = await open('divider'), u = await usage(divider), note = box('Our note', 400, 1000, 200, 200);
  const next = await usage(divider);
  is([u.removed, at(next), above(note, next)], [true, [100, 760], true], 'laid on/usage too');
  const board = box('Our board', 200, 3740, 900, 900);
  await taller('usage', 5000, async () => { const big = await usage(divider); is([at(big), over(big, board)], [[100, 4800], false], 'bigger/usage too'); });
}
{
  // Somebody's own set that has a component's name, in a file with no brand: its sheet stands on the page and is nobody's row.
  const { button } = await open('button'); store = new Map(); for (const m of button.children) m.setSharedPluginData('prism3', STAMP_KEY, '');
  await select(button);
  const s = sheets()[0];
  is([sheets().length, readSpecTag(s), await row()], [1, null, { drawn: [], toDraw: [], stale: [] }], 'own set/named button in a file with no brand: its sheet is not counted as Prism3’s');
  const start = at(s), board = box('Our board', s.x + 200, s.y + 4000 - 20, 900, 900);
  await select(button);
  is([at(sheets()[0]), above(board, sheets()[0])], [start, true], 'own set/drawn again, it is in the same place, under what met it');
  await taller('specs', 6000, async () => { await select(button); is([sheets().length, over(sheets()[0], board)], [1, false], 'bigger/one with no row moves clear of a frame it would cover more of'); });
}

console.log('\na family, and when a sheet is due\n');
{
  const s = await open('toggle-button', 'toggle-icon-button');
  await olderSpec(s['toggle-button']);
  is((await row()).stale.map((x: Any) => x.id), ['toggle-button'], 'family/an 880 panel covered the whole family, which counts as one component');
  const v = await update();
  is([sheets().map((n) => n.name).sort(), v?.lines[0]], [['ToggleButton specs', 'ToggleIconButton specs'], 'Drew 2 of 2.'], 'family/each of its sets gets a sheet of its own');
  is(sheets().map((n) => readSpecTag(n)?.set).sort(), Object.values(s).map((x) => x.id).sort(), 'family/under its own set');
  is(await row(), { drawn: ['toggle-button'], toDraw: [], stale: [] }, 'family/and one count');
}
{
  const s = await open('toggle-button', 'toggle-icon-button');
  await select(s['toggle-icon-button']);
  // Docs lists a family as one component, so choosing one of its sets chooses them all (#4882, Q-DX5 A).
  is([sheets().map((n) => n.name), (await row()).toDraw], [['ToggleIconButton specs'], ['toggle-button']], '#4882 family/one drawn from the selection joins Chosen as the component Docs lists, so its other set is to draw');
  const both = await update();
  is([both?.completed, sheets().map((n) => n.name).sort(), await row()], [true, ['ToggleButton specs', 'ToggleIconButton specs'], { drawn: ['toggle-button'], toDraw: [], stale: [] }], '#4882 family/and Update file draws it');
  // Taken off the list, what is drawn is still kept up to date, and nothing is added.
  keep(CHOSEN()); await settle();
  sheets().find((n) => n.name === 'ToggleButton specs')!.remove();
  sheets()[0].setSharedPluginData('prism3', SPEC_PANEL_PLAN, '4:0000');
  const due = (await row()).stale.length, v = await update();
  is([due, v?.lines[0]], [1, 'Drew 1 of 1.'], 'family/one nobody picked is kept up to date');
  is(sheets().map((n) => n.name), ['ToggleIconButton specs'], 'family/one nobody picked adds none for the others');
}
{
  const { tag } = await open('tag'); await select(tag);
  for (const m of tag.children) m.setSharedPluginData('prism3', STAMP_KEY, '1.0.1|0123456789abcdef|2');
  is((await row()).stale, [], 'due/a newer Prism3 that builds the same variants makes nothing due');
  tag.children[0].setSharedPluginData('prism3', STAMP_KEY, '1.0.1|fedcba9876543210|2');
  is((await row()).stale, [{ id: 'tag', why: ['component'] }], 'due/a set built again from another plan makes its sheet due');
  await update();
  is([(await row()).stale, sheets().length], [[], 1], 'due/until it is drawn');
  persistInput(root, { ...HARBOR, name: 'Northwind Test' } as BrandInput);
  is((await row()).stale, [{ id: 'tag', why: ['component'] }], 'due/so does a new brand name, which is in its header');
  await update();
  ok(words(sheets()[0]).includes('Northwind Test'), 'due/and the sheet then has it');
  keep(CHOSEN()); await settle();
  sheets()[0].remove();
  is(await row(), { drawn: [], toDraw: [], stale: [] }, 'due/one deleted that nobody picked doesn’t come back');
}

{
  // The right-to-left set is on its component's sheet, so a new build of it is a reason too.
  const rtl = { ...HARBOR, typography: { ...HARBOR.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: ['checkbox-group'] } as BrandInput;
  const s = await open('checkbox-group'), set = s['checkbox-group']; persistInput(root, rtl);
  const turned = setInDocs(host, page, 'checkbox-group', HARBOR, (_, i) => i < 6);
  Object.assign(turned._own, { name: 'rtl/checkbox-group', x: 100, y: 9000, width: 900, height: 400 });
  for (const m of turned.children) m.setSharedPluginData('prism3', STAMP_KEY, '1.0.0|0123456789abcdef|1');
  await select(set);
  is((await row()).stale, [], 'due/fixture: a sheet with its right-to-left set is up to date');
  turned.children[0].setSharedPluginData('prism3', STAMP_KEY, '1.0.1|fedcba9876543210|2');
  is((await row()).stale, [{ id: 'checkbox-row', why: ['component'] }], 'due/so does a right-to-left set built again, under the component Docs lists it with');
}

console.log('\nits tab, and Clean up\n');
{
  const { divider } = await open('divider'), u = await usage(divider), tabs = (n: Any): string[] => n.children.map((s: Any) => s.children[0].findAll((x: Any) => /^Tab \d+$/.test(x.name) && x.visible !== false).map((x: Any) => x.findAll((y: Any) => y.type === 'TEXT')[0].characters).join(' '));
  is(tabs(u), ['Overview Variants Guidance', 'Overview Variants Guidance', 'Overview Variants Guidance'], 'tabs/without a specs sheet, usage names its own three');
  await select(divider);
  const s = sheets()[0], own = s.children[0].findAll((x: Any) => /^Tab \d+$/.test(x.name) && x.visible !== false).map((x: Any) => x.findAll((y: Any) => y.type === 'TEXT')[0].characters);
  is([tabs(u), own], [['Overview Variants Guidance Specs', 'Overview Variants Guidance Specs', 'Overview Variants Guidance Specs'], ['Overview', 'Variants', 'Guidance', 'Specs']], 'tabs/with one, each sheet names all four');
  ok(await usageUnedited(fig, u), 'tabs/and that is no edit of the usage sheets');
  is(tabs(await usage(divider)), ['Overview Variants Guidance Specs', 'Overview Variants Guidance Specs', 'Overview Variants Guidance Specs'], 'tabs/usage drawn again keeps it');
  // Writing in the sheet: a frame people write in, as a component of somebody else's has.
  const f = host.node('FRAME'), t = host.node('TEXT'); Object.assign(f._own, { name: 'Write here: Purpose' }); Object.assign(t._own, { characters: 'Ours to say.' }); f._kids.push(t); t._setParent(f);
  const unwritten = await specPanelUnedited(sheets()[0]);
  f.setSharedPluginData('prism3', AUTHOR_KEY, 'purpose'); f.setSharedPluginData('prism3', AUTHOR_PRINT, 'x'); sheets()[0].appendChild(f);
  is([unwritten, await specPanelUnedited(sheets()[0])], [true, false], 'clean up/a sheet somebody has written in is not Prism3’s to remove');
  keep({ choice: 'none', list: [] }); await settle(); fresh();
  await act((sink) => ACTIONS.panelsClean(true, [], 'specs', undefined, sink));
  is([sheets().length, words(sheets()[0]).includes('Ours to say.')], [1, true], 'clean up/so it stays, with the words');
  f.remove();
  await act((sink) => ACTIONS.panelsClean(true, [], 'specs', undefined, sink));
  const left = page.children.find((n: Any) => readPanelTag(n)?.state === 'live');
  is([sheets().length, tabs(left), await usageUnedited(fig, left)], [0, ['Overview Variants Guidance', 'Overview Variants Guidance', 'Overview Variants Guidance'], true], 'clean up/one with nothing of anybody’s goes, and its tab with it');
}
{
  // A sheet that is Prism3's by every mark, with a layer of somebody's in it.
  const { divider } = await open('divider'); await select(divider);
  const s = sheets()[0], note = host.node('TEXT'); note._own.characters = 'Check with the brand team'; s.appendChild(note);
  ok(!!s.getSharedPluginData('prism3', SHEET_PRINT) && !!s.getSharedPluginData('prism3', SHEET_FROM) && !(await specPanelUnedited(s)), 'clean up/nor one with a note put in it');
}

{
  // #6881: words typed on a row of the shared part, which Figma lists nowhere.
  const retype = (n: Any): void => { const t = n.findAll((x: Any) => x.name === 'Value 1')[0]; host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Our own words.'; };
  const age = async (n: Any): Promise<void> => n.setSharedPluginData('prism3', SHEET_PRINT, await printV5(n));
  const one = async (): Promise<[Any, Any]> => { const { divider } = await open('divider'); await select(divider); return [divider, sheets()[0]]; };
  let [set, s] = await one();
  const free = await specPanelUnedited(s); retype(s);
  is([free, await specPanelUnedited(s)], [true, false], '#6881 specs/a reworded row is an edit, so Clean up leaves the sheet');
  await select(set);
  is([s.removed, s.name, words(s).includes('Our own words.')], [false, 'Divider specs (edited)', true], '#6881 specs/and the next draw keeps it, words and all');
  [set, s] = await one(); await age(s);
  is(await specPanelRead(s), 'unsure', '#6881 specs/one the build before drew can’t be told on its own');
  await select(set);
  is([s.removed, sheets().length], [true, 1], '#6881 specs/it says what the new sheet says, so it is replaced');
  [set, s] = await one(); await age(s); retype(s);
  const v = await select(set);
  is(s.removed ? 'removed' : [s.removed, s.name, words(s).includes('Our own words.')], [false, 'Divider specs (kept)', true], '#6881 specs/one that says something else is kept, and not called edited');
  ok(JSON.stringify(v).includes('can’t tell whether anybody changed them'), `#6881 specs/and the run says why (${v?.summary})`);
  // Drawing the specs puts their tab on the usage sheets and prints those again: never on ones that can't be told.
  const { divider } = await open('divider'), u = await usage(divider);
  u.setSharedPluginData(DOC_PANEL_NS, 'docPanelPrint', await printV5(u)); retype(u);
  const was = u.getSharedPluginData(DOC_PANEL_NS, 'docPanelPrint'); await select(divider);
  is([sheets().length, u.getSharedPluginData(DOC_PANEL_NS, 'docPanelPrint') === was], [1, true], '#6881 specs/drawing them doesn’t record a reworded usage sheet of the build before as Prism3’s');
}
{
  // #6886: words typed on an example of a specs sheet.
  const { button } = await open('button'); await select(button);
  const s = sheets()[0], on = s.findAll((x: Any) => x.name === 'specimen').flatMap((x: Any) => x.findAll((t: Any) => t.type === 'TEXT')), free = await specPanelUnedited(s);
  host.loaded.add(`${on[0]?.fontName.family}|${on[0]?.fontName.style}`); on[0].characters = 'Our own words.';
  is([on.length > 0, free, await specPanelUnedited(s)], [true, true, false], `#6886 specs/a word typed on an example is an edit (${on.length} to type on)`);
  await select(button);
  is(s.removed ? 'removed' : [s.name, words(s).includes('Our own words.')], ['Button specs (edited)', true], '#6886 specs/and the next draw keeps the sheet');
  await select(button); await select(button);
  is(earlierIn(page.children.filter(isEarlierDocs)).length, 1, '#6886 specs/as one copy, however often it is drawn after');
}
{
  // And typed while the sheet is drawn, before its words are recorded.
  let points = 0; const lost: string[] = [];
  for (let at = 0; at < 4000; at += 60) {
    const { button } = await open('button'); let n = 0, typed = false;
    host.wait = () => { if (n++ < at || typed) return; const t = sheets().flatMap((s: Any) => s.findAll((x: Any) => x.name === 'specimen')).flatMap((x: Any) => x.findAll((y: Any) => y.type === 'TEXT'))[0]; if (t) { typed = true; host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Our own words.'; } };
    await select(button); host.wait = null;
    if (!typed) { if (n <= at) break; continue; }
    points++; await select(button);
    if (!page.findAll((x: Any) => x.characters === 'Our own words.').length) lost.push(`wait ${at}`);
  }
  ok(points > 0 && !lost.length, `#6886 specs/typed on an example while the sheet is drawn, at ${points} points: the next draw keeps it (${lost.join(', ') || 'none lost'})`);
}
console.log('\nan older file, drawn in before it was read (#7131)\n');
{
  // Its sheets are its list. Pressed before any read, in a process that has read nothing of it: the list is read first, and written down. (mutation: the
  // read left out of `drawOneSheet` → this)
  const { badge, tag } = await open('badge', 'tag'); await select(badge, null);
  store.delete('prism3/prism3:docSettings');
  const again = './src/main.ts?older'; await import(again);   // the plugin opened afresh: it has read nothing
  await select(tag, null);
  is(JSON.parse(store.get('prism3/prism3:docSettings') ?? 'null')?.specs, CHOSEN('badge'), 'older/a file from before the choice keeps the list its sheets make, and None is never written over them');
}

console.log(failed ? `\n❌ ${failed} FAILED — ${count} assertions executed` : `\n✅ ALL PASS — ${count} assertions executed`);
process.exit(failed ? 1 : 0);
