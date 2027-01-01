/**
 * BUILD STYLE GUIDES — the main thread's side of the page (UI redesign S11.2), through the REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-style-guide-page.ts
 *
 * `main.ts` calls `figma.showUI` at module scope, so, as `test-agent-link.ts` does, this installs a host model as the
 * global `figma` and imports it: what runs is the plugin's own message switch, its own run guard and its own
 * `styleGuide` handler. The file is small and typed here: three color collections, one opacity variable (drawn
 * since #2353), one breakpoint (a later phase) and one text style, and the cell sets and token pages each switched on or off per arm.
 *
 * INDEPENDENCE (docs/34). Every expected value is a literal written here: the titles, the pages, the table each
 * variable is drawn in, the order of the messages. Nothing is computed with `catalogFor`, `planStyleGuide` or
 * `isSetUp`, so a change to any of them that moves what the page is told fails here by name.
 *
 * Arms, by name:
 *   · catalog/request: the page's request is answered with one `style-guide-catalog`, its tables and items literal
 *   · catalog/setup: Set up file has run only with both token pages (owner decision P8) and at least one set it builds after
 *     them, a file from before #5826 having cell sets (mutations: the pages alone → catalog/setup; every cell set asked for →
 *     catalog/setup/swatches, catalog/setup/text-cells). And with one page missing: catalog/setup/primitive-page (review of #2161).
 *   · catalog/error: a read that throws is answered with an empty catalog and the host's words, never silence
 *   · events/panel: a panel run posts its table list, then each table's move, all before its verdict
 *     (mutation: `onPlan` not wired in `main.ts` → events/panel fails)
 *   · events/agent: a run for any other sink posts no table list and no table move, so the agent link's sink never
 *     takes one for a verdict
 *   · cancel: `style-guide-cancel` mid-run stops after the table being drawn, and the verdict says how far it got
 *     (mutation: the `style-guide-cancel` case does not set the stop → cancel fails)
 *   · cancel/idle: a cancel with nothing running does not stop the next run
 *   · #5147 agent-stop/style-guide, #5147 agent-stop/style-guide-other: an AGENT's style guide, sent through the real
 *     agent link, stops after the table being drawn when a person's Stop from the Updates drawer (`agent-stop`) names its
 *     run, and its result says `stopped: { by: 'person' }`; a Stop naming another run stops nothing (#4992 S5, board B9)
 *     (mutations: the `agent-stop` case no longer setting the style guide's stop, or `agentStop.took()` after a stopped
 *     style guide dropped → `#5147 agent-stop/style-guide`)
 *
 * #4476: a run hands the thread back only once 50 ms of work has run (`handBack`, `pace.ts`), so `cancel` steps the clock
 * 60 ms a call: each table is then past the budget and the run holds after it, as it would over a real file.
 */
import { envelope, sendSnippet } from './agent-snippets';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DocsHost, standInComponents, wholeFile } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { runStyleGuide, untouchedTables } from './src/style-guide';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { brandMark, persistInput } from './src/persist-figma';
import { readValues, stampHeld } from './src/file-moved';
import { readDocSettings, writeDocSettings } from './src/doc-settings';

const J = JSON.stringify;
let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const section = (s: string) => console.log(`\n${s}`);

/* ── the host model ─────────────────────────────────────────────────────────────────────────────────── */
const PRIM = '↳ Primitive tokens';
const SEM = '↳ Semantic tokens';
const SETS = [{ name: '_style-guide-swatches', type: 'COMPONENT_SET', children: [] }, { name: '_style-guide-text-cells', type: 'COMPONENT_SET', children: [] }];
/** Which cell sets the file holds: both, one of the two, or none. */
const file = { sets: true as boolean | 'swatch' | 'text', pages: [] as string[], throwOnRead: false, versions: [] as string[][], live: null as DocsHost | null, brand: false };
const cellSets = (): unknown[] => (file.sets === true ? SETS : file.sets === 'swatch' ? [SETS[0]] : file.sets === 'text' ? [SETS[1]] : []);
// The cell sets sit on the first page, so a page-by-page search (#3170, the catalog's read) finds what the root's does.
const pageNode = (name: string, i: number) => ({ name, type: 'PAGE', children: [] as unknown[], appendChild: () => undefined, findAllWithCriteria: () => (i === 0 ? cellSets() : []) });
const root = {
  name: 'style guide page test file',
  type: 'DOCUMENT',
  get children() { return file.live?.pages ?? file.pages.map((n, i) => pageNode(n, i)); },
  getSharedPluginData: () => '',
  setSharedPluginData: () => undefined,
  findAllWithCriteria: (c: { types: string[] }) => (file.live ? file.live.api.root.findAllWithCriteria(c) : cellSets()),
};
const cols = [
  { id: 'C:ramp', name: 'ramp', modes: [{ modeId: 'r:0', name: 'Value' }], defaultModeId: 'r:0' },
  { id: 'C:alt', name: 'alt', modes: [{ modeId: 'a:0', name: 'Light' }, { modeId: 'a:1', name: 'Dark' }], defaultModeId: 'a:0' },
  { id: 'C:more', name: 'more', modes: [{ modeId: 'm:0', name: 'Value' }], defaultModeId: 'm:0' },
];
const vars = [
  { id: 'V:1', name: 'ramp/100', variableCollectionId: 'C:ramp', resolvedType: 'COLOR', description: '', valuesByMode: { 'r:0': { r: 1, g: 0, b: 0, a: 1 } } },
  { id: 'V:2', name: 'alt/text/primary', variableCollectionId: 'C:alt', resolvedType: 'COLOR', description: '', valuesByMode: { 'a:0': { type: 'VARIABLE_ALIAS', id: 'V:1' }, 'a:1': { r: 0, g: 0, b: 1, a: 1 } } },
  { id: 'V:3', name: 'more/fade/50', variableCollectionId: 'C:more', resolvedType: 'COLOR', description: '', valuesByMode: { 'm:0': { r: 0, g: 0, b: 0, a: 0.5 } } },
  { id: 'V:4', name: 'more/opacity/50', variableCollectionId: 'C:more', resolvedType: 'FLOAT', description: '', valuesByMode: { 'm:0': 50 }, scopes: ['OPACITY'] },
  { id: 'V:5', name: 'more/breakpoint/md', variableCollectionId: 'C:more', resolvedType: 'FLOAT', description: '', valuesByMode: { 'm:0': 768 }, scopes: ['WIDTH_HEIGHT'] },
];
const styles = [{ id: 'S:1', name: 'body/md', description: '', fontName: { family: 'Inter', style: 'Regular' }, fontSize: 16, lineHeight: { unit: 'PIXELS', value: 24 }, letterSpacing: { unit: 'PIXELS', value: 0 }, paragraphSpacing: 0, textDecoration: 'NONE', boundVariables: {} }];

/** The file a run draws in (#4488): the parts' page and `pages`, each a page that holds what is drawn on it. */
const drawnIn = (...pages: string[]): void => { file.live = new DocsHost(cols as never, vars as never, styles as never); for (const n of ['Cover', '↳ File Components', ...pages]) file.live.page(n); };

const posted: any[] = [];
const host: Record<string, unknown> = {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  root,
  currentPage: { name: 'Page 1', children: [] },
  loadAllPagesAsync: async () => { if (file.throwOnRead) throw new Error('the file could not be read'); },
  // The named version a style-guide run saves before its first table (#2828); recorded so a run can be checked against it.
  saveVersionHistoryAsync: async (title: string, description?: string) => { file.versions.push([title, description ?? '']); return { id: 'v' }; },
  loadFontAsync: async (f: unknown) => { await file.live?.api.loadFontAsync(f); },
  ...Object.fromEntries(['createFrame', 'createText', 'createComponent', 'combineAsVariants'].map((k) => [k, (...a: unknown[]) => file.live!.api[k](...a)])),
  variables: {
    getLocalVariableCollectionsAsync: async () => (file.brand ? file.live!.cols : cols),
    getLocalVariablesAsync: async () => (file.brand ? file.live!.vars : vars),
    setBoundVariableForPaint: (p: unknown, field: string, v: never) => (file.brand ? file.live!.api.variables.setBoundVariableForPaint(p, field, v) : p),
  },
  getLocalTextStylesAsync: async () => (file.brand ? file.live!.styles : styles),
  getLocalEffectStylesAsync: async () => (file.brand ? file.live!.effects : []), getLocalPaintStylesAsync: async () => [], getLocalGridStylesAsync: async () => [],
  listAvailableFontsAsync: async () => [],
};
const g = globalThis as Record<string, unknown>;
g.figma = host;
g.__html__ = '';
g.PRISM3_BUILD = '2026-10-05T00:00:00Z tree-test0000';

// `realYield` is a 0ms `setTimeout`: held here, so a run stays between two tables until `release()`.
const realSetTimeout = globalThis.setTimeout;
const held: (() => void)[] = [];
g.setTimeout = ((fn: () => void, ms?: number) => { if (!ms) { held.push(fn); return 0; } return realSetTimeout(fn, ms); }) as unknown as typeof setTimeout;
const main = await import('./src/main');
const settle = () => new Promise<void>((r) => setImmediate(r));
const toMain = async (m: unknown): Promise<void> => {
  (host.ui as { onmessage: (m: unknown) => void }).onmessage(m);
  for (let i = 0; i < 40; i++) await settle();
};
/** Let one held yield go, and the run reach its next one. */
const step = async (): Promise<void> => { for (const fn of held.splice(0)) fn(); for (let j = 0; j < 40; j++) await settle(); };
/** Let every held yield go until the run ends (it settles first, so a run just started reaches its first yield). */
const release = async (): Promise<void> => {
  for (let i = 0; i < 60; i++) { for (let j = 0; j < 40; j++) await settle(); if (!held.length) return; for (const fn of held.splice(0)) fn(); }
};
/** Step until `reached`: a run reads the file's variables across turns too (#4882), so how many it takes is not fixed. */
const stepTo = async (reached: () => boolean): Promise<void> => { for (let i = 0; i < 400 && !reached(); i++) await step(); };
const ofType = (t: string): any[] => posted.filter((m) => m.type === t);

/* ── catalog ────────────────────────────────────────────────────────────────────────────────────────── */
section('catalog — what the page is told before a run');
{
  file.sets = true; file.pages = ['Cover', PRIM, SEM];
  posted.length = 0;
  await toMain({ type: 'style-guide-catalog-request' }); await release();
  const got = ofType('style-guide-catalog');
  const c = got[0]?.catalog;
  ok(got.length === 1 && posted.length === 1 && !('error' in got[0]), `catalog/request: one style-guide-catalog answers the request, and nothing else is posted (${posted.map((m) => m.type).join(', ')})`);
  // Literals: each collection's one color is the only group in it, so its table is titled by the collection, and `group` is the sheet it is on (#4882): ramp's
  // step and more's translucent step primitive, alt's aliased role semantic. The opacity in a table of its own, on
  // Primitive tokens, grouped with spacing and size on the page (#2353); the breakpoint no phase draws; the text style.
  ok(JSON.stringify(c?.tables) === JSON.stringify([
    { key: 'color|C:ramp|ramp', title: 'Ramp', kind: 'color', page: 'Primitive tokens', rows: 1, group: 'palettes' },
    { key: 'color|C:alt|alt/text', title: 'Alt', kind: 'color', page: 'Semantic tokens', rows: 1, group: 'semantic-colors' },
    { key: 'color|C:more|more/fade', title: 'More', kind: 'color', page: 'Primitive tokens', rows: 1, group: 'palettes' },
    { key: 'opacity|C:more|more/opacity', title: 'Opacity', kind: 'dimension', page: 'Primitive tokens', rows: 1, group: 'dimensions' },
    { key: 'typography|text-styles|body', title: 'Text styles', kind: 'text', page: 'Semantic tokens', rows: 1, group: 'semantic-fonts' },
  ]), `catalog/request: the tables, in draw order, with their kinds and pages (${JSON.stringify(c?.tables?.map((t: any) => t.title))})`);
  ok(JSON.stringify(c?.collections) === JSON.stringify([
    { id: 'C:ramp', name: 'ramp', modes: ['Value'], items: [{ name: 'ramp/100', table: 0, value: '#FF0000' }] },
    { id: 'C:alt', name: 'alt', modes: ['Light', 'Dark'], items: [{ name: 'alt/text/primary', table: 1, value: '#FF0000' }] },
    { id: 'C:more', name: 'more', modes: ['Value'], items: [{ name: 'more/fade/50', table: 2, value: '#000000 · 50%' }, { name: 'more/opacity/50', table: 3, value: '50%' }, { name: 'more/breakpoint/md', table: -1, value: '768px' }] },
    { id: 'text-styles', name: 'Text styles', modes: [], textStyles: true, items: [{ name: 'body/md', table: 4, value: '' }] },
  ]), `catalog/request: each collection's variables with their table (-1 for the later-phase breakpoint) and default-mode value, then the text styles (${JSON.stringify(c?.collections?.map((x: any) => x.items))})`);
  ok(c?.setUp === true && JSON.stringify(c?.notes) === JSON.stringify(['No saved brand in this file, so contrast reads "—". Run Update file with Theme ticked to save one.', 'Not drawn until a later phase: 1 breakpoint variable']),
    `catalog/request: set up, and the planner's notes for an unfiltered run (${JSON.stringify(c?.notes)})`);

  const setUpWith = async (sets: boolean | 'swatch' | 'text', pages: string[]): Promise<unknown> => {
    file.sets = sets; file.pages = pages;
    posted.length = 0;
    await toMain({ type: 'style-guide-catalog-request' }); await release();
    return ofType('style-guide-catalog')[0]?.catalog?.setUp;
  };
  const none = await setUpWith(false, ['Cover']);
  const setsOnly = await setUpWith(true, ['Cover']);
  const onePage = await setUpWith(true, ['Cover', PRIM]);
  const pagesOnly = await setUpWith(false, ['Cover', PRIM, SEM]);
  const all = await setUpWith(true, ['Cover', SEM, PRIM]);
  ok(none === false && setsOnly === false && onePage === false && pagesOnly === false && all === true,
    `catalog/setup: set up with both token pages and something setup builds after them (#5826) — none ${none}, sets, no pages ${setsOnly}, one page ${onePage}, pages, no sets ${pagesOnly}, both ${all}`);
  // Each requirement on its own (review of #2161): every other one met, this one missing.
  // #5826: one cell set of the two is as set up as both: the first run builds whichever it lacks.
  const noText = await setUpWith('swatch', ['Cover', PRIM, SEM]);
  ok(noText === true, `catalog/setup/text-cells: both pages and no text-cell set is set up (${noText})`);
  const noSwatch = await setUpWith('text', ['Cover', PRIM, SEM]);
  ok(noSwatch === true, `catalog/setup/swatches: both pages and no swatch set is set up (${noSwatch})`);
  const noPrim = await setUpWith(true, ['Cover', SEM]);
  ok(noPrim === false, `catalog/setup/primitive-page: Semantic tokens, but no Primitive tokens page, is not set up (${noPrim})`);

  file.throwOnRead = true;
  posted.length = 0;
  await toMain({ type: 'style-guide-catalog-request' }); await release();
  file.throwOnRead = false;
  const err = ofType('style-guide-catalog')[0];
  ok(err?.error === 'the file could not be read' && JSON.stringify(err.catalog) === JSON.stringify({ setUp: false, collections: [], tables: [], notes: [] }),
    `catalog/error: a read that throws is answered, empty, with the host's words (${JSON.stringify(err)})`);
}

/* ── the panel's run, table by table ─────────────────────────────────────────────────────────────────── */
section('events — a panel run says which table it is on, and how each went');
{
  // The parts' page and Primitive tokens, no Semantic tokens: three tables are drawn, and two are named skips.
  drawnIn(PRIM);
  const moves = async (): Promise<string[]> => {
    posted.length = 0;
    await toMain({ type: 'style-guide', options: {} });
    await release();
    return posted.filter((m) => m.type === 'style-guide-tables' || m.type === 'style-guide-table' || m.type === 'style-guide-result')
      .map((m) => (m.type === 'style-guide-tables' ? `tables:${m.tables.map((t: any) => `${t.title}@${t.page}`).join('|')}` : m.type === 'style-guide-table' ? `${m.index}:${m.status}${m.reason ? `(${m.reason})` : ''}` : 'result'));
  };
  const seq = await moves();
  const noPrim = 'this file has no Primitive tokens page, and Set up file adds it';
  const noSem = 'this file has no Semantic tokens page, and Set up file adds it';
  const LIST = 'tables:Ramp@Primitive tokens|Alt@Semantic tokens|More@Primitive tokens|Opacity@Primitive tokens|Text styles@Semantic tokens';
  ok(J(seq) === J([LIST, '0:drawing', '0:done', '1:drawing', `1:failed(${noSem})`, '2:drawing', '2:done', '3:drawing', '3:done', '4:drawing', `4:failed(${noSem})`, 'result']),
    `events/panel: the table list, then each table drawing and then drawn or failed with its reason, all before the one verdict (${J(seq)})`);
  // Neither token page: nothing is drawn, no part is built for it, and each table says which page it lacks (#4488).
  drawnIn();
  const none = await moves();
  ok(J(none) === J([LIST, `0:failed(${noPrim})`, `1:failed(${noSem})`, `2:failed(${noPrim})`, `3:failed(${noPrim})`, `4:failed(${noSem})`, 'result']) && file.live!.pages.every((p) => !p.children.length),
    `events/no pages: each table fails for the page it goes on, and nothing is added to the file (${J(none)})`);

  // Any other sink is not the panel's: no list, no moves; the verdict as before.
  const sunk: any[] = [];
  const run = main.ACTIONS.styleGuide({}, { post: (m: unknown) => { sunk.push(m); }, data: () => undefined });
  await release();
  await run;
  ok(!sunk.some((m) => m.type === 'style-guide-tables' || m.type === 'style-guide-table') && sunk.filter((m) => m.type === 'style-guide-result').length === 1,
    `events/agent: a run for another sink posts no table list and no table move (${[...new Set(sunk.map((m) => m.type))].join(', ')})`);
}

/* ── cancel ──────────────────────────────────────────────────────────────────────────────────────────── */
section('cancel — stop after the table being drawn (owner decision P7)');
{
  drawnIn(PRIM, SEM);
  posted.length = 0;
  // #4476: the run hands the thread back only once `PACE_MS` (50 ms) of work has run since it last did, and this shim's
  // tables cost nothing. So the clock steps 60 ms a call for the run, and every table is past the budget, as a real one is.
  const realNow = Date.now;
  let t = realNow();
  Date.now = () => (t += 60);
  await toMain({ type: 'style-guide', options: {} });
  // The run holds at the yield after each table: stepped to the one after the second.
  await stepTo(() => ofType('style-guide-table').filter((m) => m.status === 'done').length === 2);
  const before = ofType('style-guide-table').map((m) => `${m.index}:${m.status}`);
  await toMain({ type: 'style-guide-cancel' });
  await release();
  Date.now = realNow;
  const after = ofType('style-guide-table').map((m) => `${m.index}:${m.status}`);
  const res = ofType('style-guide-result');
  ok(JSON.stringify(after) === JSON.stringify(['0:drawing', '0:done', '1:drawing', '1:done']) && res.length === 1
    && JSON.stringify(res[0].stopped) === JSON.stringify({ done: 2, total: 5 }) && /Stopped after table 2 of 5\. The tables already drawn stay/.test(res[0].summary),
    `cancel: sent while the run is between tables 2 and 3, it stops there: two tables reached, the verdict says "Stopped after table 2 of 5" (before ${JSON.stringify(before)}; after ${JSON.stringify(after)}; ${JSON.stringify(res[0]?.stopped)})`);

  // Nothing running: the cancel is dropped, and the next run draws every table.
  posted.length = 0;
  await toMain({ type: 'style-guide-cancel' });
  await toMain({ type: 'style-guide', options: {} });
  await release();
  const all = ofType('style-guide-table').filter((m) => m.status !== 'drawing').length;
  const r2 = ofType('style-guide-result')[0];
  ok(all === 5 && r2 && !('stopped' in r2), `cancel/idle: a cancel with nothing running does not stop the next run (${all} of 5 tables reached; stopped ${JSON.stringify(r2?.stopped)})`);
}

/* ── a person's Stop on an agent's style guide (#5147) ─────────────────────────────────────────────── */
section('agent stop — a person stops an agent\'s style guide from the Updates drawer (#4992 S5, board B9; #5147)');
{
  // The agent's style guide, sent through the real agent link (the mailbox, one poll, the dispatcher), and the drawer's
  // `agent-stop` for its id posted while the run is between tables 2 and 3. What runs for real is `main.ts`'s
  // `agent-stop` case setting the style guide's own flag, the run reading it after the table, and `agentStop.took()`
  // after it stopped, so the result says a person stopped it. Expected values are literals (docs/34). (mutations, each
  // failing by name: the case no longer setting `styleGuideStop` for a style guide → `#5147 agent-stop/style-guide`;
  // `if (!panel && result.stopped) agentStop.took();` dropped → the same arm)
  drawnIn(PRIM, SEM);
  // The mailbox lives in the root's shared plugin data: a store for this section only.
  const store = new Map<string, string>();
  const was = { get: root.getSharedPluginData, set: root.setSharedPluginData };
  Object.assign(root, {
    getSharedPluginData: (ns: string, key: string) => store.get(`${ns}\u0000${key}`) ?? '',
    setSharedPluginData: (ns: string, key: string, v: string) => { if (v === '') store.delete(`${ns}\u0000${key}`); else store.set(`${ns}\u0000${key}`, v); },
  });
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  g.PRISM3_DEV = false; // the release build's define (#2530): the dispatcher reads it
  await toMain({ type: 'agent-link', on: true });
  // #5410: an agent draws only what the file keeps, so this one keeps every table.
  await toMain({ type: 'doc-settings-save', settings: { styleGuide: { tables: null, view: null, opt: {}, added: [], choice: 'all', list: [] } } });
  const realNow = Date.now;
  /** The agent's style guide, run with one poll; `stopFor` is the id the drawer's Stop names, sent between tables 2 and 3. */
  const viaLink = async (id: string, stopFor: string | null): Promise<any> => {
    await new AsyncFn('figma', sendSnippet(envelope('style-guide', {}, id)))({ root });
    // #4476: as in `cancel`, the clock steps 60 ms a call, so the run holds after every table.
    let t = realNow();
    Date.now = () => (t += 60);
    try {
      const run = main.agentLink.poll();
      for (let j = 0; j < 40; j++) await settle();
      await stepTo(() => ofType('agent-progress').some((m) => m.id === id && m.progress?.done === 2));
      if (stopFor) await toMain({ type: 'agent-stop', id: stopFor });
      await release();
      return await run;
    } finally { Date.now = realNow; }
  };
  const ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
  const r = await viaLink('a5147-guide', 'a5147-guide');
  const sg = r?.result?.data?.styleGuide;
  ok(r?.stopped?.by === 'person' && ISO.test(r?.stopped?.at ?? '') && J(Object.keys(r?.stopped ?? {})) === '["by","at"]' && r?.ok === false
    && J(sg?.stopped) === J({ done: 2, total: 5 }),
    `#5147 agent-stop/style-guide: a person's Stop from the drawer, sent while an agent's style guide is between tables 2 and 3, stops it there (${J(sg?.stopped)}), and its result says "stopped": { "by": "person" } and reads not ok (${J({ stopped: r?.stopped, ok: r?.ok, headline: r?.result?.verdict?.headline })})`);
  // The control: a Stop naming another run stops nothing, and the agent's style guide reaches every table.
  const free = await viaLink('a5147-guide-free', 'an-earlier-run');
  const last = posted.filter((m) => m.type === 'agent-progress' && m.id === 'a5147-guide-free').at(-1)?.progress;
  ok(!('stopped' in (free ?? {})) && free?.result?.data?.styleGuide && !('stopped' in free.result.data.styleGuide) && free?.result?.verdict?.type === 'style-guide-result'
    && last?.phase === 'table' && last?.done === 5 && last?.total === 5,
    `#5147 agent-stop/style-guide-other: a Stop naming another run leaves the agent's style guide to reach every table (its last reading ${J(last && [last.done, last.total])}), with no "stopped" (${J({ stopped: free?.stopped, sg: free?.result?.data?.styleGuide?.stopped, headline: free?.result?.verdict?.headline })})`);
  await toMain({ type: 'agent-link', on: false });
  Object.assign(root, { getSharedPluginData: was.get, setSharedPluginData: was.set });
}

/* ── #6865: the host says why specimens are unbound ─────────────────────────────────────────────────── */
section('unbound — the run through main.ts posts why specimens are unbound (#6865)');
{
  // The one text style is in a font this host refuses. (mutation: `short` left off the posted result → `#6865 host`)
  drawnIn(PRIM, SEM);
  const was = styles[0].fontName;
  styles[0].fontName = { family: 'Rare Sans', style: 'Bold' };
  file.live!.refuse.add('Rare Sans|Bold');
  posted.length = 0;
  await toMain({ type: 'style-guide', options: {} });
  await release();
  styles[0].fontName = was;
  const res = ofType('style-guide-result')[0];
  ok(res?.ok === false && res.short === 'The sheets are drawn, but 1 specimen isn’t bound to its token because Figma can’t load Rare Sans Bold',
    `#6865 host: a run through main.ts posts the reason with its result (${J({ ok: res?.ok, short: res?.short, headline: res?.headline })})`);

  // The agent's `update-file` over the same font: it takes the drawn table off the queue, as the panel's run does, and its
  // last verdict says why. (mutations: `drew` read off `ok` alone → `#6865 update-file/goes on`; the reason left off the
  // update's verdict → `#6865 update-file/says why`)
  drawnIn(PRIM, SEM);
  styles[0].fontName = { family: 'Rare Sans', style: 'Bold' };
  file.live!.refuse.add('Rare Sans|Bold');
  const store = new Map<string, string>(), was2 = { get: root.getSharedPluginData, set: root.setSharedPluginData };
  Object.assign(root, {
    getSharedPluginData: (ns: string, key: string) => store.get(`${ns}\u0000${key}`) ?? '',
    setSharedPluginData: (ns: string, key: string, v: string) => { if (v === '') store.delete(`${ns}\u0000${key}`); else store.set(`${ns}\u0000${key}`, v); },
  });
  const KEY = 'typography|text-styles|body';
  writeDocSettings(root as never, { panels: false, cover: false, styleGuide: { choice: 'chosen', list: [KEY], added: [KEY] } } as never);
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  g.PRISM3_DEV = false;
  await toMain({ type: 'agent-link', on: true });
  const command = async (id: string, args: Record<string, unknown>): Promise<any> => {
    await new AsyncFn('figma', sendSnippet(envelope('update-file', args, id)))({ root });
    const run = main.agentLink.poll();
    for (let i = 0; i < 40; i++) await release();
    return run;
  };
  const check = await command('a6865-check', {});
  const run = await command('a6865-run', { confirm: true, previewHash: check?.result?.data?.updateFile?.previewHash });
  styles[0].fontName = was;
  const added = readDocSettings(root as never).styleGuide as { added?: string[] } | null;
  ok(run?.result?.data?.styleGuide?.unbound === 1 && J(added?.added) === '[]',
    `#6865 update-file/goes on: with a specimen unbound the table counts as drawn and leaves the queue (${J({ unbound: run?.result?.data?.styleGuide?.unbound, added: added?.added, groups: check?.result?.data?.updateFile?.groups?.guides, error: run?.error ?? check?.error })})`);
  ok(J(run?.result?.verdict ?? {}).includes('The sheets are drawn, but 1 specimen isn’t bound to its token because Figma can’t load Rare Sans Bold.'),
    `#6865 update-file/says why: the command's verdict says why (${J(run?.result?.verdict).slice(0, 500)})`);
  await toMain({ type: 'agent-link', on: false });
  Object.assign(root, { getSharedPluginData: was2.get, setSharedPluginData: was2.set });
}

g.setTimeout = realSetTimeout;
section('#4488 the Overview, built since — components built after the sheet, as Docs reads them');
{
  // A brand's whole file with the In use section drawn and no components; then they are built.
  const read = (f: string): unknown => JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma/harbor', f), 'utf8'));
  const live = wholeFile(read as never);
  const fc = live.page('↳ File Components'); live.page(PRIM); live.page(SEM);
  await runStyleGuide(live.api, null, { tables: ['Overview, in use'] }, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(live.api, fc as never, want) });
  standInComponents(live, fc);
  const searched: string[][] = [];
  for (const p of live.pages) { const find = p.findAllWithCriteria; Object.defineProperty(p, 'findAllWithCriteria', { value: (c: { types: string[] }) => { searched.push(c.types); return find(c); }, configurable: true }); }
  file.live = live; file.brand = true; file.throwOnRead = false;
  posted.length = 0;
  await toMain({ type: 'style-guide-catalog-request' });
  // A whole file hands back more times than the small one, and the pace is by the clock.
  for (let i = 0; i < 4000 && !ofType('style-guide-catalog').length; i++) await step();
  const tables = (ofType('style-guide-catalog')[0]?.catalog?.tables ?? []) as { title: string; drawn?: string; why?: string[] }[];
  ok(J(tables.filter((t) => t.drawn === 'changed').map((t) => [t.title, t.why])) === J([['Overview, in use', ['look']]]), `overview/built-since: In use reads as due once its components are built (${J(tables.filter((t) => t.drawn).map((t) => [t.title, t.drawn]))})`);
  ok(searched.length > 0 && searched.every((t) => t.join() !== 'COMPONENT_SET'), `overview/built-since: from the sets the read already holds, with no search of its own (${J(searched.filter((t) => t.join() === 'COMPONENT_SET').length)} searches)`);
  file.brand = false; file.live = null;
}

section('together — an edit each of three fixes protects, over one agent\'s run of Theme and the style guides (#5961, #7050, #7097)');
{
  // A brand's whole file with its guides drawn. Somebody then recolors one section's title, puts a shape among another's rows, and changes a color
  // by hand. An agent sends the theme, which stops, and draws the guides again, twice. What was set is typed here and read off the file.
  // Mutations: a section's look not asked about (`relooked`) → the title's line; a layer with no words not counted → the shape's; the agent's Theme not
  // asked about the file → the color's.
  type Any = any;
  const read = (f: string): unknown => JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine/out/figma/harbor', f), 'utf8'));
  const live = wholeFile(read as never), RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }], saved = new Map<string, string>();
  live.page('↳ File Components'); const pages = [live.page(PRIM), live.page(SEM)] as Any[];
  const was = { get: root.getSharedPluginData, set: root.setSharedPluginData };
  Object.assign(root, { getSharedPluginData: (ns: string, k: string) => saved.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { saved.set(`${ns}/${k}`, v); } });
  const brand = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor) as BrandInput;
  persistInput(root as never, brand);
  file.live = live; file.brand = true; file.throwOnRead = false;
  await toMain({ type: 'agent-link', on: true });
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<unknown>;
  let n = 0;
  // The thread is handed back by the clock here, so the link's own polls run too: one of them has the answer.
  const agent = async (cmd: string, args: object): Promise<Any> => {
    const id = `together-${++n}`;
    await new AsyncFn('figma', sendSnippet(envelope(cmd as never, args as never, id)))({ root });
    return main.agentLink.poll();
  };
  posted.length = 0;
  await toMain({ type: 'style-guide-catalog-request' });
  for (let i = 0; i < 4000 && !ofType('style-guide-catalog').length; i++) await new Promise((r) => realSetTimeout(r, 2));
  const TABLES = { tables: (ofType('style-guide-catalog').at(-1)?.catalog?.tables as { key: string; title: string }[]).filter((t) => ['Text', 'Radius'].includes(t.title)).map((t) => t.key) }, all = (p: (x: Any) => boolean): Any[] => pages.flatMap((x) => x.findAll(p)), at = (t: string): Any => all((x) => x.name === `Style guide — ${t}`)[0];
  await agent('style-guide-select', { choice: 'all' }); // #5410: an agent draws only what the file keeps
  const drew = await agent('style-guide', TABLES);
  const title = at('Text').children[0].children[0].findAll((x: Any) => x.name === 'Title')[0], shape = live.api.createFrame() as Any, color = live.vars.find((v) => /color\/text\/primary$/.test(v.name)) as Any, mode = Object.keys(color.valuesByMode)[0]!;
  // The file says what Theme last wrote, so the color is the one thing that can stop it: before anybody changes it, the agent's Theme goes on to
  // write, which this stand-in can't take. What it left on the way is put back.
  await stampHeld(root as never, brandMark(root as never).mark, await readValues(host as never));
  await toMain({ type: 'ui-ready' });   // the panel opens on the file, which is when the window learns what it holds
  for (let i = 0; i < 4000 && !ofType('restore-input').length; i++) await new Promise((r) => realSetTimeout(r, 2));
  const before = new Map(saved), calm = await agent('apply-theme', { input: brand });
  saved.clear(); for (const [k, v] of before) saved.set(k, v);
  ok(calm?.result?.data?.refusals === undefined && calm?.result?.verdict?.headline === '✗ write failed', `together/premise: with no color changed, the agent's Theme isn't stopped (${J(calm?.result?.data?.refusals ?? calm?.result?.verdict?.headline ?? calm?.error)})`);
  title.fills = RED; shape.name = 'Mine'; at('Radius').children[0].appendChild(shape); color.valuesByMode[mode] = { r: 0.5, g: 0.25, b: 0.75, a: 1 };
  const theme = await agent('apply-theme', { input: brand });
  ok(theme?.ok === false && theme?.result?.data?.refusals?.[0]?.reason === 'theme-values-moved' && J(color.valuesByMode[mode]) === J({ r: 0.5, g: 0.25, b: 0.75, a: 1 }), `together/a color changed by hand (#7097): the agent's Theme stops over it, and it stays (${J(theme?.result?.data?.refusals ?? theme?.error ?? theme?.result?.verdict)}; ${J(color.valuesByMode[mode])})`);
  for (const turn of ['one run', 'a second']) {
    const r = await agent('style-guide', TABLES), edited = all((x) => x.type === 'FRAME' && / \(edited\)$/.test(x.name));
    ok(r?.ok !== undefined && !title.removed && J(title.fills) === J(RED) && at('Text').findOne((x: Any) => x === title) === title && !(await untouchedTables(pages as never)).some((t) => t.name === 'Style guide — Text'), `together/a recolored title (#5961): it stays, and its section is still somebody's, after ${turn} (${J(title.fills?.[0]?.color)}; ${r?.result?.verdict?.headline})`);
    ok(!shape.removed && edited.length === 1 && edited[0].findOne((x: Any) => x === shape) === shape, `together/a shape among the rows (#7050): it is in Earlier docs with its section, once, after ${turn} (${edited.map((x) => x.name).join()})`);
    ok(J(color.valuesByMode[mode]) === J({ r: 0.5, g: 0.25, b: 0.75, a: 1 }), `together/a color changed by hand (#7097): and it is still there after ${turn}`);
  }
  ok(drew?.ok === true, `together/premise: the agent drew both guides to begin with (${drew?.result?.verdict?.headline ?? J(drew?.error)})`);
  await toMain({ type: 'agent-link', on: false });
  Object.assign(root, { getSharedPluginData: was.get, setSharedPluginData: was.set });
  file.brand = false; file.live = null;
}

console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
