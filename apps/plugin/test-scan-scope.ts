/**
 * What a scan could read (#5563): the facts behind the scope control, the watch that keeps them with the canvas, and the
 * scopes a scan takes, through the REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-scan-scope.ts
 *
 * INDEPENDENCE (docs/34). The pages, the selection and the expected facts are typed here. Every layer on the test host throws
 * when its contents are read before a scan, so "nothing is read until Scan" is held by the host, not by the code's word.
 *
 * Mutations this fails by name:
 *   · `scan-scope.ts`: a frame's `children` read in `readScope` → `facts/…` (the host throws);
 *   · `scan-scope.ts`: the `off('selectionchange')` dropped → `watch/off …`;
 *   · `layer-scan.ts` or `file-facts-figma.ts`: `current-page` reading the selection → `scope/this page …`;
 *   · `panel-scan.ts`: `at` dropped from the readings → `scope/a whole file …`;
 *   · `panel-scan.ts`: a stopped scan's `coverage.pages` left as the scope's → `scope/a stopped scan counts …`;
 *   · `main.ts`: `remap-apply` called past `guarded` → `run/a second run …`; its `PRISM3_DEV` check dropped → `run/a release …`;
 *   · `main.ts`: `scanChanged.read` dropped → `since/an edit …`; layers since deleted not left out of a second read → `since/a frame deleted …`;
 *   · `main.ts`: `select-frame` posting nothing for a frame that has gone → `pick/a frame that has gone …`.
 */
import { makeShim } from './component-shim';
import { FRAMES_MAX, readScope, scopeWatch, type ScopeHost } from './src/scan-scope';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)}`}`); }
};
const eq = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const settle = (ms = 140): Promise<void> => new Promise((r) => { setTimeout(r, ms); });

/** Closed until a scan is asked for: reading a frame's contents then throws. */
let sealed = true;
const wrote: string[] = [];
type N = Record<string, unknown> & { id: string; name: string; type: string };
const layer = (type: string, id: string, name: string, kids: N[] = [], width = 100): N => {
  const n = { id, name, type, width, height: 50.4, visible: true, locked: false, fills: [], strokes: [], effects: [], get children() { if (sealed) throw new Error(`${id}'s contents were read`); return kids; } } as unknown as N;
  for (const k of kids) (k as Record<string, unknown>).parent = n;
  return new Proxy(n, { set: (t, p, v) => { if (p !== 'parent') wrote.push(`${id}.${String(p)}`); (t as Record<string | symbol, unknown>)[p] = v; return true; } });
};
const page = (id: string, name: string, kids: N[]): Record<string, unknown> => {
  const p: Record<string, unknown> = { id, name, type: 'PAGE', children: kids, selection: [], loadAsync: async () => undefined, findAllWithCriteria: () => [], findAll: () => [] };
  for (const k of kids) k.parent = p;
  return p;
};
const cart = layer('FRAME', '1:1', 'Cart', [layer('RECTANGLE', '1:2', 'Line'), layer('RECTANGLE', '1:3', 'Box')], 1440);
const note = layer('TEXT', '1:9', 'Note');
const parts = layer('SECTION', '1:5', 'Parts', [layer('RECTANGLE', '1:6', 'Dot')], 800);
const p1 = page('p1', 'Checkout', [cart, note, parts]);
const p2 = page('p2', 'Archive', [layer('FRAME', '2:1', 'Old', [layer('RECTANGLE', '2:2', 'x')])]);

console.log('the facts');
{
  const host = (sel: N[], kids = [cart, note, parts]): ScopeHost => ({ root: { children: [p1, p2] }, currentPage: { name: 'Checkout', children: kids, selection: sel }, on: () => undefined, off: () => undefined } as unknown as ScopeHost);
  ok(eq(readScope(host([cart])), { pages: 2, page: 'Checkout', frameCount: 2, frames: [{ id: '1:1', name: 'Cart', width: 1440, height: 50 }, { id: '1:5', name: 'Parts', width: 800, height: 50 }], selection: { count: 1, frames: true, first: 'Cart', ids: ['1:1'] } }),
    '#5563 facts/the page, its frames and the selected one, with no frame\'s contents read', readScope(host([cart])));
  ok(eq(readScope(host([cart, note])).selection, { count: 2, frames: false, first: 'Cart', ids: ['1:1'] }), '#5563 facts/a frame and a text layer are layers, not frames', readScope(host([cart, note])).selection);
  const many = readScope(host([], Array.from({ length: FRAMES_MAX + 7 }, (_, i) => layer('FRAME', `3:${i}`, `F${i}`))));
  ok(many.frames.length === FRAMES_MAX && many.frameCount === FRAMES_MAX + 7 && eq(many.selection, { count: 0, frames: false, first: null, ids: [] }), '#5563 facts/a long page lists the first frames and counts them all', [many.frames.length, many.frameCount]);
}

console.log('the watch');
{
  let fns: (() => void)[] = [];
  let sel: N[] = [];
  const posted: unknown[] = [];
  const host = { root: { children: [p1] }, get currentPage() { return { name: 'Checkout', children: [cart], selection: sel }; }, on: (_: string, f: () => void) => { fns.push(f); }, off: (_: string, f: () => void) => { fns = fns.filter((x) => x !== f); } } as unknown as ScopeHost;
  const w = scopeWatch(() => host, (s) => posted.push(s.selection.first));
  const moves = (n: number): void => { for (let i = 0; i < n; i++) for (const f of fns) f(); };
  ok(fns.length === 0, '#5563 watch/nothing listens before the control is on screen');
  w.set(true); w.set(true);
  ok(fns.length === 1 && eq(posted, [null, null]), '#5563 watch/on: one listener, and the facts at once', posted);
  sel = [cart]; moves(40); await settle();
  ok(eq(posted, [null, null, 'Cart']), '#5563 watch/forty moves together are one post', posted);
  moves(3); await settle();
  ok(posted.length === 3, '#5563 watch/a move that changes nothing posts nothing', posted);
  sel = []; moves(1); w.set(false); await settle();
  ok(fns.length === 0 && posted.length === 3, '#5563 watch/off: nothing listens and a waiting post is dropped', [fns.length, posted]);
}

console.log('the main thread');
const posted: any[] = [];
const viewed: unknown[] = [];
let listeners: [string, () => void][] = [];
let holdVars: Promise<unknown> | null = null;
const shim = makeShim() as Record<string, any>;
const g = globalThis as Record<string, unknown>;
const none = async (): Promise<unknown[]> => [];
const fig: Record<string, any> = {
  ...shim,
  root: { name: 'scope test', type: 'DOCUMENT', children: [p1, p2], getSharedPluginData: () => '', setSharedPluginData: () => undefined, getPluginData: () => '', setPluginData: () => undefined },
  currentPage: p1,
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: (t: string, f: () => void) => { listeners.push([t, f]); }, off: (t: string, f: () => void) => { listeners = listeners.filter(([a, b]) => a !== t || b !== f); },
  listAvailableFontsAsync: none, loadAllPagesAsync: async () => undefined,
  getNodeByIdAsync: async (id: string) => [p1, p2, cart, note, parts].find((n) => n.id === id) ?? null,
  getStyleByIdAsync: async () => null, getLocalPaintStylesAsync: none, getLocalTextStylesAsync: none, getLocalEffectStylesAsync: none, getLocalGridStylesAsync: none,
  variables: { ...shim.variables, getLocalVariableCollectionsAsync: () => holdVars ?? none(), getLocalVariablesAsync: none, getVariableByIdAsync: async () => null, getVariableCollectionByIdAsync: async () => null },
  viewport: { scrollAndZoomIntoView: (ns: { id: string }[]) => { viewed.push(ns.map((n) => n.id)); } },
};
g.figma = fig; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
const main = await import('./src/main') as unknown as { ACTIONS: Record<string, (...a: unknown[]) => Promise<void>> };
const send = (m: unknown): void => fig.ui.onmessage(m);
const of = (t: string): any[] => posted.filter((m) => m?.type === t);
const answer = async (t: string): Promise<any> => { for (let i = 0; i < 100 && !of(t).length; i++) await settle(20); return of(t)[0]; };

send({ type: 'scan-scope-watch', on: true });
ok(eq(of('scan-scope').map((m) => m.scope.page), ['Checkout']) && listeners.some(([t]) => t === 'selectionchange'), '#5563 panel/the control on screen is answered, and the selection followed', of('scan-scope'));
posted.length = 0;
send({ type: 'select-frame', id: '1:5' });
ok(eq((p1.selection as N[]).map((n) => n.id), ['1:5']) && eq(viewed, [['1:5']]), '#5563 pick/the frame is selected on the canvas and brought into view', viewed);
send({ type: 'select-frame', id: '9:9' });
ok(eq((p1.selection as N[]).map((n) => n.id), ['1:5']) && of('scan-scope').length === 1, '#5563 pick/a frame that has gone changes nothing, and the list is sent again', of('scan-scope').length);
{
  let free: (v: unknown[]) => void = () => undefined;
  holdVars = new Promise((r) => { free = r as typeof free; });
  const run = main.ACTIONS.applyTheme({ id: 'example', name: 'Example', modes: ['light', 'dark'], primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 } }, undefined, { post: () => undefined, data: () => undefined });
  await settle(40);
  send({ type: 'select-frame', id: '1:1' });
  ok(eq((p1.selection as N[]).map((n) => n.id), ['1:5']), '#5563 pick/nothing moves while a write holds the file', (p1.selection as N[]).map((n) => n.id));
  const at = viewed.length;
  send({ type: 'select-layers', ids: ['1:1'] });
  await settle(20);
  ok(eq((p1.selection as N[]).map((n) => n.id), ['1:5']) && viewed.length === at, '#5563 show/nor do a value\'s layers', (p1.selection as N[]).map((n) => n.id));
  holdVars = null; free([]); await run;
}
{
  viewed.length = 0;
  send({ type: 'select-layers', ids: ['1:1', '9:9', '1:5'] });
  await settle(20);
  ok(eq((p1.selection as N[]).map((n) => n.id), ['1:1', '1:5']) && eq(viewed, [['1:1', '1:5']]), '#5563 show/a value\'s layers are selected together and brought into view, without the ones that have gone', [(p1.selection as N[]).map((n) => n.id), viewed]);
  // Another page (#4882, PR 9): Figma refuses to select on a page that isn't open, so the page is opened first. (mutations: the page not
  // opened → `another page`; a read that failed called deleted → `not read`)
  const moves: string[] = [], byId = fig.getNodeByIdAsync, old = (p2.children as N[])[0];
  fig.getNodeByIdAsync = async (id: string) => (id === '2:1' ? old : byId(id));
  fig.setCurrentPageAsync = async (p: Record<string, unknown>) => { moves.push(`open ${String(p.id)}`); fig.currentPage = p; };
  Object.defineProperty(p2, 'selection', { configurable: true, get: () => [], set: (v: N[]) => { moves.push(`${fig.currentPage === p2 ? 'select' : 'refused'} ${v.map((n) => n.id).join()}`); } });
  viewed.length = 0; posted.length = 0;
  send({ type: 'select-layers', ids: ['2:1'] });
  await settle(20);
  ok(eq(moves, ['open p2', 'select 2:1']) && eq(viewed, [['2:1']]) && !of('layers-gone').length, '#4882 show/another page: a layer\'s page is opened, then it is selected and brought into view', [moves, viewed]);
  fig.getNodeByIdAsync = async () => { throw new Error('in getNodeByIdAsync: refused'); };
  send({ type: 'select-layers', ids: ['2:1'] });
  await settle(20);
  ok(!of('layers-gone').length && viewed.length === 1, '#4882 show/not read: a layer Figma wouldn\'t read isn\'t said to be deleted', of('layers-gone'));
  Object.defineProperty(p2, 'selection', { configurable: true, writable: true, value: [] });
  fig.getNodeByIdAsync = byId; fig.currentPage = p1;
  send({ type: 'select-frame', id: '1:5' });
}
send({ type: 'scan-scope-watch', on: false });
ok(!listeners.some(([t]) => t === 'selectionchange'), '#5563 panel/the control gone, nothing follows the selection');

sealed = false; wrote.length = 0;
const layers = async (from: string): Promise<any> => { posted.length = 0; send({ type: 'layer-scan', scope: { from } }); return (await answer('layer-scan-result'))?.scan; };
const facts = async (from: string): Promise<any> => { posted.length = 0; send({ type: 'scan-file', scope: { from } }); return (await answer('scan-result'))?.report; };
{
  // Parts is selected (2 layers); the page has 6; the file 8.
  const got = { sel: await layers('selection'), page: await layers('current-page'), file: await layers('whole-file') };
  ok(eq([got.sel, got.page, got.file].map((s) => [s?.scope.from, s?.coverage.layers]), [['selection', 2], ['current-page', 6], ['whole-file', 8]]), '#5563 scope/this page is read whole while a frame on it is selected: the layer scan', [got.sel, got.page, got.file].map((s) => [s?.scope.from, s?.coverage.layers]));
  posted.length = 0;
  send({ type: 'layer-scan', scope: { from: 'whole-file' } }); send({ type: 'layer-scan', scope: { from: 'whole-file' } });
  await answer('layer-scan-result');
  ok(eq(of('layer-scan-error').map((m) => m.message), ['another scan is still running']) && of('layer-scan-result').length === 1, '#5563 scope/a second scan is refused in words, never dropped', of('layer-scan-error'));
  const rep = { sel: await facts('selection'), page: await facts('current-page'), file: await facts('whole-file') };
  ok(eq([rep.sel, rep.page, rep.file].map((r) => [r?.scope.from, r?.coverage.layers]), [['selection', 2], ['current-page', 6], ['whole-file', 8]]), '#5563 scope/this page is read whole while a frame on it is selected: Start\'s scan', [rep.sel, rep.page, rep.file].map((r) => [r?.scope.from, r?.coverage.layers]));
  const last = of('scan-progress').at(-1);
  ok(eq([last?.page, last?.pages, last?.layers], [2, 2, 8]), '#5563 scope/a whole file\'s readings say which page of how many', last);
  // Stopped while the first of two pages is read: the message lands in the first pause, before the second page is opened.
  posted.length = 0;
  const post = fig.ui.postMessage;
  fig.ui.postMessage = (m: any) => { post(m); if (m?.type === 'scan-progress' && m.page === 1 && m.layers > 0) send({ type: 'scan-stop' }); };
  send({ type: 'scan-file', scope: { from: 'whole-file' } });
  const cut = await answer('scan-result');
  fig.ui.postMessage = post;
  ok(cut?.partial === true && eq([cut.report.coverage.pages, cut.report.coverage.layers, rep.file.coverage.pages], [1, 6, 2]), '#5563 scope/a stopped scan counts the pages it read, a whole one all of them', [cut?.partial, cut?.report.coverage]);
  ok(wrote.length === 0 && eq((p1.selection as N[]).map((n) => n.id), ['1:5']), '#5563 scope/no scan writes to a layer or moves the selection', wrote);
}

{
  // Remap's run through the real `main.ts`: a release has no such message, one write holds the file, and the version comes first.
  const edit = { type: 'remap-apply', name: 'Cart', read: 6, include: { hidden: false, locked: false }, keep: [{ group: 'fill', value: '#ffffff', answer: 'exact|v', role: 'b/color/x', gave: ['#ffffff'] }], edits: [{ category: 'color', value: '#ffffff', was: null, to: 'v', refs: [{ id: 'gone', fields: ['fills'] }] }] };
  posted.length = 0;
  send(edit); await settle(40);
  ok(of('remap-result').length === 0 && of('remap-progress').length === 0, '#5563 run/a release writes nothing when asked', posted.map((m) => m?.type));
  g.PRISM3_DEV = true;
  const saves: string[] = [];
  let let1: () => void = () => undefined;
  fig.saveVersionHistoryAsync = async (t: string) => { saves.push(t); await new Promise<void>((r) => { let1 = r; }); return { id: 'v' }; };
  send(edit); await settle(20); send(edit); await settle(20);
  ok(eq(of('refused').map((m) => [m.cmd, m.held]), [['remap', 'remap']]) && saves.length === 1, '#5563 run/a second run is refused while the first holds the file', [of('refused'), saves]);
  let1();
  const end = await answer('remap-result');
  ok(end?.ok === true && eq([saves, end.summary, end.result?.unchanged], [['Saved before Prism3 remapped Cart'], 'Cart · 0 layers changed, 5 left, 1 not changed', 1]), '#5563 run/a finished run answers with its counts', end);
  // The file's own record: written by a run that changed a layer, read back when asked and before each scan's result.
  const store = new Map<string, string>();
  fig.root.getSharedPluginData = (ns: string, k: string) => store.get(`${ns}/${k}`) ?? '';
  fig.root.setSharedPluginData = (ns: string, k: string, v: string) => { store.set(`${ns}/${k}`, v); };
  fig.saveVersionHistoryAsync = async () => ({ id: 'v' });
  fig.variables.getVariableByIdAsync = async () => ({ id: 'v', resolveForConsumer: () => ({ value: { r: 1, g: 1, b: 1 } }) });
  fig.variables.setBoundVariableForPaint = (p: object) => ({ ...p, boundVariables: { color: { type: 'VARIABLE_ALIAS', id: 'v' } } });
  posted.length = 0;
  send(edit); await answer('remap-result');
  ok(!store.has('prism3/remap-matches') && of('remap-saved').length === 0, '#5563 saved/a run that changed nothing keeps nothing', [...store.keys()]);
  cart.fills = [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 1, g: 1, b: 1 } }];
  posted.length = 0;
  send({ ...edit, edits: [{ ...edit.edits[0], refs: [{ id: '1:1', fields: ['fills'] }] }] });
  const kept = await answer('remap-result');
  ok(kept?.result?.changed === 1 && kept.result.kept === 1 && eq(of('remap-saved')[0]?.saved.matches, edit.keep) && eq(of('remap-saved')[0]?.saved.runs.map((r: any) => [r.name, r.changed]), [['Cart', 1]]), '#5563 saved/a run that changed a layer keeps its matches in the file, and says how many', [kept?.result, of('remap-saved')]);
  // More than a file keeps: the result counts what it holds, not what was sent.
  cart.fills = [{ type: 'SOLID', visible: true, opacity: 1, color: { r: 1, g: 1, b: 1 } }];
  const held = new Map(store);
  posted.length = 0;
  send({ ...edit, keep: Array.from({ length: 500 }, (_, i) => ({ ...edit.keep[0], value: i })), edits: [{ ...edit.edits[0], refs: [{ id: '1:1', fields: ['fills'] }] }] });
  const full = await answer('remap-result');
  ok(eq([full?.result?.kept, of('remap-saved')[0]?.saved.matches.length], [400, 400]), '#5563 saved/a run with more matches than a file keeps says how many it kept', [full?.result, of('remap-saved')[0]?.saved.matches.length]);
  for (const [k, v] of held) store.set(k, v);
  posted.length = 0;
  send({ type: 'remap-saved-read' });
  send({ type: 'layer-scan', scope: { from: 'current-page' } }); await answer('layer-scan-result');
  ok(eq(posted.filter((m) => /^(remap-saved|layer-scan-result)$/.test(m?.type)).map((m) => [m.type, m.saved?.matches.length]), [['remap-saved', 1], ['remap-saved', 1], ['layer-scan-result', undefined]]), '#5563 saved/they are read when asked, and again just before a scan answers', posted.map((m) => m?.type));
  // What was read has changed since: said once, from the page's own event, and only in a development build.
  let edits: ((e: unknown) => void)[] = [];
  p1.on = (t: string, f: (e: unknown) => void) => { if (t === 'nodechange') edits.push(f); }; p1.off = (_: string, f: (e: unknown) => void) => { edits = edits.filter((x) => x !== f); };
  const edited = (node: N): void => { for (const f of [...edits]) f({ nodeChanges: [{ type: 'PROPERTY_CHANGE', id: node.id, node, properties: ['fills'] }] }); };
  posted.length = 0;
  send({ type: 'layer-scan', scope: { from: 'ids', ids: ['1:1'] } }); await answer('layer-scan-result');
  edited(parts);
  const quiet = of('layer-scan-changed').length;
  edited(cart); edited(cart);
  ok(quiet === 0 && of('layer-scan-changed').length === 1 && edits.length === 0, '#5563 since/an edit to the frame that was read is said once, and one to another frame is not', [quiet, of('layer-scan-changed').length, edits.length]);
  posted.length = 0;
  send({ type: 'layer-scan', scope: { from: 'ids', ids: ['9:9', '1:1'] } });
  const rest = (await answer('layer-scan-result'))?.scan;
  send({ type: 'layer-scan', scope: { from: 'ids', ids: ['9:9'] } });
  const all = await answer('layer-scan-error');
  ok(eq(rest?.scope, { from: 'ids', ids: ['1:1'] }) && all?.message === 'the layers it read are no longer in this file' && edits.length === 0, '#5563 since/a frame deleted since is left out of a second read, and with every one gone it says so', [rest?.scope, all, edits.length]);
  g.PRISM3_DEV = false;
  edits = []; posted.length = 0;
  send({ type: 'layer-scan', scope: { from: 'ids', ids: ['1:1'] } }); await answer('layer-scan-result');
  ok(edits.length === 0, '#5563 since/a release follows nothing');
  g.PRISM3_DEV = true;
  posted.length = 0;
  fig.saveVersionHistoryAsync = async () => { throw new Error('not allowed'); };
  send(edit);
  const no = await answer('remap-result');
  ok(no?.ok === false && no.result === null && /not allowed/.test(no.summary), '#5563 run/with no version saved, the run says why and has no result', no);
}

console.log(`\n${executed - failed}/${executed} passed`);
process.exit(failed ? 1 : 0);
