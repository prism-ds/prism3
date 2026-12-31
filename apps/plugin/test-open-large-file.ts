/**
 * PLUGIN OPEN ON A LARGE FILE (#3110), through the real `main.ts`.
 *
 * Opening the plugin on the reference brand's master, about 60 pages, froze the plugin and the file for about 20 s, the
 * first open of a Figma session. The read at load (`file-sets`) loaded every page in one call, and Figma loads pages on
 * the main thread. This file opens the plugin on a stand-in of that file in the shim and holds three things:
 *
 *   · `open/ready`: the panel's first answer (`file-sets`, which carries the badge's count) lands with NO page loaded.
 *     It is read from the root ledger alone (`ledgerSets`), and says it is `partial`;
 *   · `open/yields`: the read that follows loads the pages one per turn of the event loop, never several between two
 *     turns, so the file answers between pages;
 *   · `open/full` and `open/ledger`: the full read still finds every set the file holds, the ones the ledger does not
 *     name included, and the ledger's answer agrees with it on what is due. Both carry `atOpen`;
 *   · `open/race`: a request the panel sends while that read is going is answered without `atOpen`.
 *
 * THE STAND-IN. 60 pages, one in ten a divider; 50 component sets, one per page from the first, each named by a
 * buildable def's id, as the build names them; a ledger at the root naming 45 of them, 3 of those due for their
 * definition, and 12 recorded with a print under an older engine whose plans have not moved, so the read at open
 * projects them (`open/printed`: current, read from their print) and `open/ready` covers the print path. Figma's page model is kept where it decides the result: a page has to be loaded before its children are
 * searched; loading one costs `PAGE_MS` of main-thread time, burned synchronously as Figma does; `loadAllPagesAsync`
 * loads every page not yet loaded in one go; and the document-wide search refuses until `loadAllPagesAsync` was called,
 * as under `documentAccess: dynamic-page`.
 *
 * "One turn" is one task: the main thread runs it to the end before Figma's panel and canvas answer again. A timer's
 * callback starts a new one, so `setTimeout` is wrapped to close the turn as each callback starts, and the message from
 * the panel starts one too. The most pages loaded inside one turn is the measure of the freeze.
 * Expected values are literals, never read from `main.ts`.
 *
 * MEASURED, NOT ASSERTED: the stage timings `main.ts` keeps when `PRISM3_OPEN_TIMINGS` is set, and the wall-clock time
 * to each answer, are printed for the PR. With `PAGE_MS` at 20 the 60 pages cost 1.2 s; the reference file's ~20 s is
 * about 330 ms a page. Set `PAGE_MS` in the environment to rescale.
 *
 * MUTATIONS, each failing by name: `ui-ready` reading the file first (`fileSets()` in place of `ledgerSets()`) →
 * `open/ready`; `printYielding` loading every page after each projection → `open/ready`; `loadPagesYielding` as one `loadAllPagesAsync` → `open/yields`; `ledgerSets` dropping `partial` →
 * `open/partial`; the read after open posted untagged → `open/full`; `styleGuideCatalog` back on `loadAllPagesAsync`
 * → `open/yields`; `checkSets`, prune, `styleGuide` or `styleGuideCleanup` loading every page in one call →
 * `entry/check`, `entry/prune`, `entry/style-guide`, `entry/style-guide-cleanup`; the read after open's error answer
 * posted untagged → `open/error`.
 *
 * #3129 Q833 A, THE ADD QUEUE through the same `main.ts`: `queue/read` (every read reports the queue without the sets the
 * file holds and without a def the engine does not define), `queue/read-only` (reads clear no key), `queue/write`,
 * `queue/tidy` (a queue write clears the stale keys) and `queue/remove`. Mutations failing by name: `queuedFor` reading the
 * raw keys → `queue/read`; `fileDue` posting `queued: []` → `queue/read` (its live-recount case); the stale clear
 * dropped from `addQueue` → `queue/tidy`.
 *
 * #3170, THE HANG AFTER #3111. A page search costs `SEARCH_MS` of main-thread time, so a search of the whole file costs
 * it once per page in one turn, as Figma's does, and the panel's live recount (`due-request`) arrives 250 ms after each
 * `file-sets`, as the studio sends it. Arms: `open/paint-first` (the `ui-ready` turn loads, searches and projects
 * nothing), `open/no-walk` (no whole-file search from open to the hand-edit pass's end), `open/search-yields` (one page
 * searched per turn at most), `open/one-read` (requests asked mid-read share it, and since #5190 the hand-edit pass reuses the read: each page searched once) and
 * `open/plans` (the pass takes one set per turn; since #3301 it projects a set's plans only for a single-component def). Mutations failing by name: the reads back in the `ui-ready` turn →
 * `open/paint-first`; `readPresent` on one whole-file search → `open/no-walk`; the pass searching `figma` → `open/no-walk`;
 * no shared read → `open/one-read`; every set projected at once → `open/plans`; `isSetUp(figma.root)` in `fileSets` or
 * Style guides' catalog → `open/no-walk`. A write between two pages of the read after open: `open/write-shared` (a
 * request after it reads the file anew) and `open/write-cache` (the older read's answer is not kept as `presentCache`).
 * Mutations failing by name: `guarded` no longer dropping the read or moving `presentGen` → `open/write-shared`; the
 * older read's answer cached without the generation check → `open/write-cache`.
 *
 * #5190, THE SCAN'S STEPS AND ITS END. `open/step-turns`: the file read starts in a later turn than the ledger's answer, and
 * the hand-edit pass in a later turn than the file read's answer (an ordering, not a time). `open/read-progress`,
 * `open/read-ends`: the read is said through the pass, and a `finish` reading ends the scan after the pass's end;
 * `open/error-ends`, `open/throw-ends`: a failed read, and a throw past the steps' own catches, still end it. Mutations
 * failing by name: either `breathe` between the steps removed → `open/step-turns`; the finish posted only on success →
 * `open/throw-ends`; the pass reading the file again (`lastRead` unused) → `open/one-read`. The reused read dropped:
 * `open/pass-reuses` (the premise), `open/pass-after-write` and `open/pass-after-moved`, each counted in pages searched;
 * `lastRead` kept by `guarded` → `open/pass-after-write`, by the `documentchange` handler → `open/pass-after-moved`.
 * `open/throw-logged`: the throw past the steps' catches is logged, not dropped; the `catch` emptied → `open/throw-logged`.
 *
 * #4237, `update/levers-once`: the brand's theme built once per Update check and once per apply, never once a set.
 *   Mutation failing by name: `materializerFor(brandInput)(d)` inside `updateTargets`' loop → `update/levers-once`.
 *
 * #3177, THE UPDATE CHECK AND APPLY over every set, each on the stand-in with its pages unloaded: `update/check-no-walk`,
 * `update/apply-no-walk` (no whole-file search during either), `update/search-yields` (one page searched per turn),
 * `update/one-read` (each page read once per run, and by the apply once more after a write to the set on it) and
 * `update/answers`. Mutations failing by name: the dry run without the run's read (`runHost`) → `entry/check`,
 * `update/one-read`, `update/answers`; the apply without it → `update/apply-no-walk`, `update/search-yields`,
 * `update/one-read`; the criteria searched in one turn → `update/search-yields`; the apply's dry run reading again →
 * `update/one-read`; the furniture drawn on `figma` → `update/apply-no-walk`. The executor's lookups, the re-reads after a
 * write and the twin comparison are `test-run-read.ts`'s, which builds a set the executor can write.
 *
 * #3301, THE TEMPLATE STAND-IN (its own section at the end): every set, a usage panel beside each, the style guides and a
 * page per set, every node counting its host calls, and the strip, the member reads and the projections at open held to
 * the #3170 cadence (`open/strip-first`, `open/member-paced`, `open/print-paced`, `open/pass-light`, `open/hand-edits`).
 * #3354: the Update check on the same stand-in projects each long set across turns (`check/target-paced`).
 *
 * #3189, CAPTURE BASELINE AND ADOPT on the same host, each over every def, driven through `ACTIONS` with an agent's sink
 * (both are agent commands): `capture/no-walk`, `adopt/no-walk` (no whole-file search, one page a turn at most),
 * `capture/one-read`, `adopt/one-read` (each page searched once per criterion, never once per set), `capture/answers`,
 * (#3137) the usage-panel census searched across the whole file instead of a page per turn → `open/no-walk`,
 * `open/search-yields`; Clean up's usage panels (Q3137.7 A, `panels-clean`) counted or removed after
 * `loadAllPagesAsync` and one document-wide search → `clean/count-no-walk`, `clean/remove-no-walk` (its answers:
 * `clean/count-answers`, `clean/remove-answers`, `clean/edited stays`),
 * `adopt/answers` (the answer a whole-file search gives, as literals; its digest is printed, and matched the one before
 * #3189) and `capture/progress`, `adopt/progress` (check, a reading per def in order, finish). Mutations failing by name:
 * the capture without the run's read (`runHost`) → `capture/no-walk`, `capture/one-read`; Adopt without it →
 * `adopt/no-walk`, `adopt/one-read`; a page left out of the run's read → `capture/answers`, `adopt/answers`; the capture's
 * or Adopt's readings not posted → `capture/progress`, `adopt/progress`. And `capture/fixed`, `adopt/fixed` (#3209, the
 * #3210 review): both again over a host and root whose methods are fixed, as Figma's are, each giving the plain host's
 * answer. Mutation: `withRoot` put back as a `Proxy` → `capture/fixed`, `adopt/fixed`.
 *
 * #5713, THE READ-BACK AT OPEN, over a real theme (the stand-in above holds no variable, so its read ends at once): the
 * example brand is applied to a `FileShim`, whose variables the host then answers with. `open/links`: with a size step,
 * a font weight and a motion step (#5736) deleted, the panel's `seed-info` fails and names all three checks, and an agent's facts name the rows.
 * `open/links-calls`: the read asks for the collections once and the variables once, and makes no more host calls than
 * `SEED_CALLS`, broken links or none. Mutations failing by name: `seedFromFile` back on `verifyReadback` → `open/links`;
 * a second `readFigmaVariables` for the added checks → `open/links-calls`.
 *
 * Also held: `open/race`, the checklist's own request asked while the read after open is still going, is answered
 * without `atOpen`, so the panel keeps it over the read after open (`host-session.ts`, `awaitingRead`).
 */
import { fixHostMethods, makeShim } from './component-shim';
import type { Node } from './component-shim';
import { FileShim } from './file-shim';
import { runApplyTheme } from './src/apply-theme';
import { componentDefs, figmaAnatomySet, planComponentName, standaloneComponentName } from '@prism3/engine/components';
import { brandLeverBuilds, materializerFor } from './src/brand-def';
import { SWAP_TARGET } from './src/build-deps';
import { entryFor, LEDGER_KEY, LEDGER_V } from './src/as-built-ledger';
import { lastChangedKey, leadsPanel, PANEL_FORMAT } from './src/doc-panel';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { NS, persistInput } from './src/persist-figma';
import { STAMP_KEY } from './src/write-components';
import { writeBaseline } from './src/member-baseline';
import { nestedFirst, type UpdateTarget } from './src/update-plan';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

const PAGE_MS = Number(process.env.PAGE_MS ?? 20);
/** #3170: searching one loaded page's nodes costs `SEARCH_MS` of main-thread time, so a document-wide search costs it
 *  once per page, all in one turn, as Figma's does. */
const SEARCH_MS = Number(process.env.SEARCH_MS ?? 5);
const PAGES = 60;
const SETS = 50;
const RECORDED = 45;
const DUE = 3;
/** Recorded with a print under an older engine, plans unchanged: the read at open must print them to call them current
 *  (#3090 review of cc9fe14f), and printing must load no page. */
const PRINTED = 12;
const OLD_ENGINE = '0.0.0-before';

/* ── the stand-in file ─────────────────────────────────────────────────────────────────────────────── */

const burn = (ms: number): void => { const end = Date.now() + ms; while (Date.now() < end) { /* the main thread, held */ } };
let loads = 0;
let inTurn = 0;
let worstTurn = 0;
let allCalled = false;
/** #3170: pages searched inside one turn (a document-wide search is every page at once), and document-wide searches. */
let searchedInTurn = 0;
let worstSearch = 0;
let docSearches = 0;
/** #3170: the turn each page load and page search ran in, and how often each page was searched. */
let turnNo = 0;
const loadTurns: number[] = [];
const searchTurns: number[] = [];
const searchesOf = new Map<string, number>();
/** #3137: of those, the searches by a plugin-data key (the usage panels'), per page, so the read at open can be held to
 *  one search per page per criterion. */
const panelSearchesOf = new Map<string, number>();
const searchOne = (): void => {
  searchTurns.push(turnNo);
  searchedInTurn++;
  worstSearch = Math.max(worstSearch, searchedInTurn);
  burn(SEARCH_MS);
};
const loadOne = (p: { loaded: boolean }): void => {
  if (p.loaded) return;
  p.loaded = true;
  loads++;
  loadTurns.push(turnNo);
  inTurn++;
  worstTurn = Math.max(worstTurn, inTurn);
  burn(PAGE_MS);
};

const shim = makeShim({ vars: [], styles: [], effects: [], looseHost: 'patches root.findAllWithCriteria to model paged and refusing searches' }) as Record<string, any>;
const buildable = componentDefs.filter((d) => d.figmaProperties && !d.figmaProperties.emitAsComponents);
ok(buildable.length >= SETS, `the stand-in has ${SETS} buildable defs to name its sets by (${buildable.length} buildable)`);
const setIds = buildable.slice(0, SETS).map((d) => d.id);

type Page = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; loaded: boolean; children: Node[];
  loadAsync(): Promise<void>; findAllWithCriteria(c: { types?: string[]; sharedPluginData?: { namespace: string; keys: string[] } }): Node[] };
const mkNode = (type: string, name: string, children: Node[] = []): Node => {
  const n = (shim.createFrame as () => Node)();
  n.type = type;
  n.name = name;
  for (const c of children) { (n.children as Node[]).push(c); c.parent = n; }
  return n;
};
const pages: Page[] = [];
let placed = 0;
for (let i = 0; i < PAGES; i++) {
  const divider = i % 10 === 9;
  const children = !divider && placed < SETS ? [mkNode('COMPONENT_SET', setIds[placed++], [mkNode('COMPONENT', 'Variant=Default')])] : [];
  const page: Page = {
    id: `PAGE:${i + 1}`, name: divider ? '---' : `Page ${i + 1}`, type: 'PAGE', isPageDivider: divider, loaded: false, children,
    async loadAsync() { loadOne(this); },
    findAllWithCriteria(c) {
      if (!this.loaded) throw new Error(`page ${this.name} searched before it was loaded`);
      searchOne();
      searchesOf.set(this.id, (searchesOf.get(this.id) ?? 0) + 1);
      if (c.sharedPluginData) panelSearchesOf.set(this.id, (panelSearchesOf.get(this.id) ?? 0) + 1);
      const all = this.children.flatMap((n) => [n, ...((n.children as Node[] | undefined) ?? [])]);
      const pd = c.sharedPluginData;
      return all.filter((n) => (!c.types || c.types.includes(n.type as string))
        && (!pd || pd.keys.some((k) => !!(n as { getSharedPluginData?(a: string, b: string): string }).getSharedPluginData?.(pd.namespace, k))));
    },
  };
  // Each node's parent, as in Figma: the run's re-read after a write finds the page a set sits on by it (#3177).
  for (const n of children) n.parent = page as unknown as Node;
  pages.push(page);
}
ok(placed === SETS, `the stand-in places ${SETS} sets on its ${PAGES} pages (${placed})`);

const root = shim.root as Record<string, unknown>;
const pluginData = new Map<string, string>();
const sharedData = new Map<string, string>();
const mat = materializerFor(null);
// Each entry as today's plugin writes it with the usage panels on (the default): a family's lead set carries the panel
// format it was checked at (#3205) and its "Last changed in" block (#2889), so only the sets this fixture moves read due.
const panelOf = (id: string) => (leadsPanel(id) ? { panel: PANEL_FORMAT, changed: lastChangedKey(id) } : {});
const ledger = Object.fromEntries(setIds.slice(0, RECORDED).map((id, i) => {
  const m = mat(componentDefs.find((d) => d.id === id)!);
  if (i >= DUE && i < DUE + PRINTED) return [id, { ...entryFor(m, figmaAnatomySet(m, { swapTarget: SWAP_TARGET })), engine: OLD_ENGINE, ...panelOf(id) }];
  const e = { ...entryFor(m), ...panelOf(id) };
  return [id, i < DUE ? { ...e, def: 'moved000moved000' } : e];
}));
sharedData.set(`prism3:${LEDGER_KEY}`, JSON.stringify({ v: LEDGER_V, sets: ledger }));
// #3129 Q833 A, the add queue at the root (`add-queue.ts`): a set the file holds and the ledger records, a set it does
// not hold, and a def the engine does not define. Only the second is the queue a read reports (Q3129.2 A, Q3129.3 A).
const ABSENT = buildable[SETS].id;
const LATER = buildable[SETS + 1].id;
sharedData.set(`prism3:addQueue.${setIds[0]}`, '2026-10-28T09:00:00.000Z');
sharedData.set(`prism3:addQueue.${ABSENT}`, '2026-10-28T09:00:00.000Z');
sharedData.set('prism3:addQueue.retired-def', '2026-10-28T09:00:00.000Z');
Object.defineProperty(root, 'children', { get: () => pages });
Object.assign(root, {
  name: 'large-file stand-in',
  type: 'DOCUMENT',
  getSharedPluginData: (ns: string, k: string) => sharedData.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { sharedData.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...sharedData.keys()].filter((k) => k.startsWith(`${ns}:`)).map((k) => k.slice(ns.length + 1)),
  getPluginData: (k: string) => pluginData.get(k) ?? '',
  setPluginData: (k: string, v: string) => { pluginData.set(k, v); },
  // Under `dynamic-page`, a document-wide search refuses until `loadAllPagesAsync` was called.
  findAllWithCriteria: (c: { types?: string[] }) => {
    if (!allCalled) throw new Error('figma.root.findAllWithCriteria before figma.loadAllPagesAsync (dynamic-page)');
    docSearches++;
    return pages.flatMap((p) => p.findAllWithCriteria(c));
  },
  findAll: (pred?: (n: Node) => boolean) => {
    if (!allCalled) throw new Error('figma.root.findAll before figma.loadAllPagesAsync (dynamic-page)');
    docSearches++;
    for (const _ of pages) searchOne();
    return pages.flatMap((p) => p.children.flatMap((n) => [n, ...((n.children as Node[] | undefined) ?? [])])).filter((n) => !pred || pred(n));
  },
});

/** The stand-in's local variables (#3364): none until `check/values`. */
const standVars: { id: string; name: string; resolvedType: string; valuesByMode: Record<string, unknown> }[] = [];
const posted: { at: number; loads: number; msg: any; turn?: number; levers?: number }[] = [];
const listeners: Record<string, ((e: unknown) => void)[]> = {};
const t0 = { at: 0 };
Object.assign(shim, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push({ at: Date.now() - t0.at, loads, msg: m, turn: turnNo, levers: brandLeverBuilds() }); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  // #3313: the listeners `main.ts` registers, kept so the template's check arms can fire a hand edit's `documentchange`.
  on: (ev: string, fn: (e: unknown) => void) => { (listeners[ev] ??= []).push(fn); },
  loadAllPagesAsync: async () => { for (const p of pages) loadOne(p); allCalled = true; },
  setCurrentPageAsync: async () => undefined,
  // No variable in the stand-in: prune and the style guide read the collections before their page loads. #3364's arm
  // (`check/values`) adds one, late, and edits its value: `standVars`.
  variables: { ...(shim.variables as object), getLocalVariableCollectionsAsync: async () => [], getLocalVariablesAsync: async () => standVars },
  getNodeByIdAsync: async () => null,
  listAvailableFontsAsync: async () => [],
  getLocalPaintStylesAsync: shim.getLocalPaintStylesAsync ?? (async () => []),
  getLocalGridStylesAsync: shim.getLocalGridStylesAsync ?? (async () => []),
});
const g = globalThis as Record<string, unknown>;
// Each timer callback is a task of its own, as in Figma's sandbox, so it closes the turn before it runs.
const realTimeout = globalThis.setTimeout;
/** #4882: run between two turns, as a person's edit or the panel's next message arrives. */
let between: (() => void) | null = null;
g.setTimeout = ((fn: (...a: unknown[]) => void, ms?: number, ...a: unknown[]) => realTimeout(() => { inTurn = 0; searchedInTurn = 0; turnNo++; between?.(); fn(...a); }, ms)) as unknown as typeof setTimeout;
g.figma = shim;
g.__html__ = '';
g.PRISM3_BUILD = '2026-10-28T00:00:00Z tree-test0000';
const timings: { stage: string; ms: number; turn?: number }[] = [];
// Each stage is stamped with the turn it ended in (#3170), so a test can tell work done in one turn from work spread out.
timings.push = (...e: { stage: string; ms: number }[]) => Array.prototype.push.call(timings, ...e.map((x) => ({ ...x, turn: turnNo })));
g.PRISM3_OPEN_TIMINGS = timings;

const { ACTIONS } = await import('./src/main');
const { dropViews, keepView, keptCount, keptView, notePrint, variablesPrint, viewEpoch, watchViews } = await import('./src/member-views');
const { freshView, readSetView } = await import('./src/update-plan');

/* ── open the plugin ───────────────────────────────────────────────────────────────────────────────── */

console.log(`plugin open on a ${PAGES}-page, ${SETS}-set stand-in (#3110), ${PAGE_MS} ms a page`);
loads = 0; inTurn = 0; worstTurn = 0; searchedInTurn = 0; worstSearch = 0; docSearches = 0; loadTurns.length = 0; searchTurns.length = 0; searchesOf.clear(); panelSearchesOf.clear();
t0.at = Date.now();
// A message from the panel starts a turn of its own.
const send = (m: unknown): void => { inTurn = 0; searchedInTurn = 0; turnNo++; (shim.ui as { onmessage: (m: unknown) => void }).onmessage(m); };
// #3170: the panel as it is at open. It asks for the badge's live recount (`due-request`) 250 ms after each `file-sets`
// lands (`DUE_AFTER`, `DUE_DEBOUNCE_MS` in the studio), against the brand it restored, so the first one arrives while the
// read after open is still going, before that read has found the file's sets.
let panelLive = true;
let dueAsked = 0;
const dueSeqAt: number[] = [];
const panelPost = (shim.ui as { postMessage: (m: unknown) => void }).postMessage;
(shim.ui as { postMessage: (m: unknown) => void }).postMessage = (m: unknown) => {
  panelPost(m);
  if (panelLive && (m as { type?: string })?.type === 'file-sets') realTimeout(() => {
    if (!panelLive) return;
    dueSeqAt.push(loads);
    send({ type: 'due-request', input: JSON.parse(sharedData.get('prism3:brandInput') ?? '{}'), seq: 1000 + ++dueAsked });
  }, 250);
};
// #3170: the event loop's longest stall from open to the hand-edit pass's end, read by a heartbeat on the real timer: how
// long the panel and the file wait, at worst, for the thread. Measured, not asserted (it is wall-clock).
let lag = 0;
let beating = true;
const beat = (): void => { const at = Date.now(); realTimeout(() => { lag = Math.max(lag, Date.now() - at - 1); if (beating) beat(); }, 1); };
beat();
const timingsAtOpen = timings.length;
send({ type: 'ui-ready' });
const readyTurn = turnNo;
const postedInReady = posted.length;
await Promise.resolve();
const sets = () => posted.filter((p) => p.msg?.type === 'file-sets');
// While the read after open runs, the panel opens Update file's checklist (its own `file-sets-request`, under the
// panel's brand, Q699 A) and Style guides (`style-guide-catalog-request`, which needs every page). Neither may load
// the rest in one go, and the checklist's answer must be told apart from the read after open, which may land after it.
for (let i = 0; i < 200 && loads < 10; i++) await new Promise((res) => realTimeout(res, 1));
const loadsAtAsk = loads;
send({ type: 'file-sets-request', input: { ...(JSON.parse(sharedData.get('prism3:brandInput') ?? '{}')), density: 'compact' } });
send({ type: 'style-guide-catalog-request' });
const done = () => posted.find((p) => p.msg?.type === 'hand-edits' && p.msg.done === true);
for (let i = 0; i < 2000 && !done(); i++) await new Promise((res) => realTimeout(res, 5));
// The live recounts the panel asked meanwhile, answered.
for (let i = 0; i < 400 && posted.filter((p) => p.msg?.type === 'file-due' && p.msg.seq > 1000).length < dueAsked; i++) await new Promise((res) => realTimeout(res, 5));
panelLive = false;
beating = false;

const first = sets()[0];
const full = sets().find((p) => p.msg.atOpen === true && p.msg.partial !== true);
const answer = sets().find((p) => p.msg.atOpen !== true);
ok(first !== undefined && first.loads === 0,
  `open/ready: the panel's first answer lands with no page loaded (${first ? `${first.loads} of ${PAGES} pages loaded, at ${first.at} ms` : 'no answer'})`);
ok(first?.msg?.partial === true, `open/partial: that answer says it is the ledger's alone (partial ${first?.msg?.partial})`);
const firstDue = Object.entries((first?.msg?.due ?? {}) as Record<string, { state: string }>).filter(([, d]) => d.state === 'due').map(([id]) => id);
ok(first?.msg?.present?.length === RECORDED && firstDue.length === DUE,
  `open/ledger: it names the ${RECORDED} sets the ledger records, ${DUE} of them due (${first?.msg?.present?.length} present, ${firstDue.length} due)`);
const printedIds = setIds.slice(DUE, DUE + PRINTED);
const printedRead = printedIds.map((id) => first?.msg?.due?.[id]?.state);
ok(printedRead.length === PRINTED && printedRead.every((st) => st === 'current'),
  `open/printed: the ${PRINTED} sets recorded with a print under an older engine, plans unchanged, are printed at open and read current (${JSON.stringify([...new Set(printedRead)])})`);
ok(first?.msg?.atOpen === true, `open/tagged: it is tagged as the host's read after open (atOpen ${first?.msg?.atOpen})`);
ok(answer !== undefined && answer.msg.present?.length === SETS && loadsAtAsk > 0 && loadsAtAsk < PAGES,
  `open/race: the checklist's request, asked mid-read (${loadsAtAsk} of ${PAGES} pages loaded), is answered untagged, so the panel can tell it from the read after open (${answer ? `${answer.msg.present?.length} present` : 'no answer'})`);
ok(posted.some((p) => p.msg?.type === 'style-guide-catalog'), `open/catalog: Style guides' read, asked mid-read, answers (${posted.some((p) => p.msg?.type === 'style-guide-catalog')})`);
ok(full !== undefined && full.msg.partial === undefined && full.msg.present?.length === SETS && !full.msg.error,
  `open/full: the full read follows, tagged as the read after open, and finds all ${SETS} sets, the ${SETS - RECORDED} the ledger does not name included (${full ? `${full.msg.present?.length} present, partial ${full.msg.partial}, error ${full.msg.error ?? 'none'}` : 'no answer'})`);
const fullDue = Object.entries((full?.msg?.due ?? {}) as Record<string, { state: string }>).filter(([, d]) => d.state === 'due').map(([id]) => id);
ok(JSON.stringify(fullDue) === JSON.stringify(firstDue), `open/agree: the ledger's answer and the full read agree on what is due (${JSON.stringify(firstDue)} vs ${JSON.stringify(fullDue)})`);
// #3170 Q3170.1 A: the read after open says how far it has got, a page at a time, for the panel's status strip: page 0 of
// N as it starts (the strip's indeterminate "Reading this file…"), then each page once, in order, all before the full read.
// #5190: then the hand-edit pass, still the scan, says "Reading this file…" with no page count (page 0 again), and the
// scan ends with one `finish` reading, after the pass's end.
const reads = posted.filter((p) => p.msg?.type === 'run-progress' && p.msg.run === 'read');
const pageReads = full ? reads.filter((p) => posted.indexOf(p) < posted.indexOf(full)) : [];
const afterReads = full ? reads.filter((p) => posted.indexOf(p) > posted.indexOf(full)).map((p) => `${p.msg.phase} ${p.msg.done}/${p.msg.total}`) : [];
ok(JSON.stringify(pageReads.map((p) => p.msg.done)) === JSON.stringify(Array.from({ length: PAGES + 1 }, (_, i) => i)) && pageReads.every((p) => p.msg.total === PAGES && p.msg.phase === 'work')
  && JSON.stringify(afterReads) === JSON.stringify([`work 0/${PAGES}`, `finish ${PAGES}/${PAGES}`]),
  `open/read-progress: the read after open posts page 0 to ${PAGES} of ${PAGES}, once each, in order, before its answer, then page 0 as the hand-edit pass starts and one finish; the reads asked mid-read post none (${pageReads.length} page readings, ${JSON.stringify(pageReads.slice(0, 3).map((p) => p.msg.done))}…; after the answer ${JSON.stringify(afterReads)})`);
// #5190: the scan's end: the finish reading comes after the pass's last answer, so the panel's "Reading this file…" goes
// with the scan, not with the file read before it.
const finishAt = posted.findIndex((p) => p.msg?.type === 'run-progress' && p.msg.run === 'read' && p.msg.phase === 'finish');
ok(finishAt >= 0 && !!done() && finishAt > posted.indexOf(done()!),
  `open/read-ends: the scan's finish reading is posted after the hand-edit pass's end (finish at post ${finishAt}, the pass's end at ${done() ? posted.indexOf(done()!) : 'never'})`);
ok(loads === PAGES, `open/control: the read after the answer does load every page, once (${loads} page loads)`);
ok(worstTurn <= 1, `open/yields: no turn of the event loop loads more than one page, the reads asked mid-read included (worst ${worstTurn})`);
ok(done() !== undefined, `open/pass: the hand-edit pass runs after the read and ends (${done() ? `at ${done()!.at} ms` : 'no end in 10 s'})`);

// #3170: the hang after #3111. The page loads were off the path, but each read still searched the whole file in one turn,
// the hand-edit pass once per set, and projected every set's plans in one turn; and the badge's first recount, asked
// while the read after open was going, started a second read beside it.
{
  const readyWork = [...loadTurns, ...searchTurns].filter((t) => t === readyTurn).length
    + timings.slice(timingsAtOpen).filter((t) => t.turn === readyTurn && (t.stage === 'print' || t.stage === 'plan')).length;
  const readyPosts = posted.slice(0, postedInReady).map((p) => p.msg?.type);
  ok(readyWork === 0 && readyPosts.includes('doc-settings') && readyPosts.some((t) => typeof t === 'string' && t.startsWith('restore-input')),
    `open/paint-first: the turn that answers ui-ready posts the brand and the settings and loads, searches and projects nothing (${readyWork} pieces of work in it; posted ${JSON.stringify(readyPosts)})`);
  ok(docSearches === 0, `open/no-walk: from open to the hand-edit pass's end, the live recounts included, nothing searches the whole file in one turn (${docSearches} document-wide searches)`);
  ok(worstSearch <= 1, `open/search-yields: no turn searches more than one page (worst ${worstSearch})`);
  // #3137: the usage-panel census is a criterion of its own, searched per page by the same reads (Q3137.3 A).
  const most = Math.max(0, ...[...searchesOf].map(([id, n]) => n - (panelSearchesOf.get(id) ?? 0)));
  const mostP = Math.max(0, ...panelSearchesOf.values());
  // #5190: and the hand-edit pass after it reuses that read's answer, so each page is searched once, not twice.
  ok(searchesOf.size === PAGES && most === 1 && panelSearchesOf.size === PAGES && mostP === 1,
    `open/one-read: the requests asked while the read after open is going share it, and so does the hand-edit pass after it; each page is searched once per criterion (${searchesOf.size} of ${PAGES} pages searched, most ${most} times; panels ${panelSearchesOf.size}, most ${mostP})`);
  const plans = timings.slice(timingsAtOpen).filter((t) => t.stage === 'plan');
  // #5190: the panel gets a turn between the scan's steps: the file read's first page loads in a later turn than the
  // ledger's answer, and the hand-edit pass's first set in a later turn than the file read's answer. An ordering, not a
  // time: a step that starts in the turn the step before it ended holds the thread across both.
  const stepTurns = { ledger: first?.turn, page: loadTurns[0], read: full?.turn, pass: plans[0]?.turn };
  ok([stepTurns.ledger, stepTurns.page, stepTurns.read, stepTurns.pass].every((t) => typeof t === 'number')
    && stepTurns.page! > stepTurns.ledger! && stepTurns.pass! > stepTurns.read!,
    `open/step-turns: the file read starts in a later turn than the ledger's answer, and the hand-edit pass in a later turn than the file read's answer (${JSON.stringify(stepTurns)})`);
  const planTurns = new Set(plans.map((t) => t.turn));
  ok(plans.length === SETS && planTurns.size === plans.length,
    `open/plans: the hand-edit pass projects one set's plans per turn (${plans.length} projections in ${planTurns.size} turns, ${SETS} sets)`);
}

console.log('\n  measured (not asserted):');
console.log(`    first answer (panel ready)  ${first?.at ?? '—'} ms, ${first?.loads ?? '—'} pages loaded`);
console.log(`    full read                   ${full?.at ?? '—'} ms`);
console.log(`    hand-edit pass done         ${done()?.at ?? '—'} ms`);
console.log(`    most pages in one turn      ${worstTurn} (${worstTurn * PAGE_MS} ms held)`);
console.log(`    most pages searched in one turn ${worstSearch} (${worstSearch * SEARCH_MS} ms held)`);
console.log(`    document-wide searches      ${docSearches}`);
console.log(`    live recounts at open       ${dueAsked} (asked at ${JSON.stringify(dueSeqAt)} pages loaded)`);
console.log(`    longest stall of the loop   ${lag} ms`);
for (const t of timings) console.log(`    stage ${t.stage.padEnd(22)}${t.ms} ms`);

/* ── the add queue (#3129 Q833 A) ──────────────────────────────────────────────────────────────────── */

// Every read reports the queue without the sets the file holds and without a def the engine cannot build, and never
// writes; a queue write sets its keys, clears the ones a read leaves out, and answers with the queue. Literals typed here.
console.log('\n  the add queue (#3129)');
ok(JSON.stringify(first?.msg?.queued) === JSON.stringify([ABSENT]) && JSON.stringify(full?.msg?.queued) === JSON.stringify([ABSENT]),
  `queue/read: the ledger's answer and the full read report the queue minus the set the file holds and the retired def (${JSON.stringify([first?.msg?.queued, full?.msg?.queued])})`);
{
  // The badge's live recount reports the same queue: the panel replaces its queue with each recount's (host-session).
  const from = posted.length;
  send({ type: 'due-request', input: JSON.parse(sharedData.get('prism3:brandInput') ?? '{}'), seq: 1 });
  const got = () => posted.slice(from).find((p) => p.msg?.type === 'file-due');
  for (let i = 0; i < 2000 && !got(); i++) await new Promise((res) => realTimeout(res, 5));
  ok(JSON.stringify(got()?.msg?.queued) === JSON.stringify([ABSENT]),
    `queue/read: the live recount's file-due answer reports the same queue as the other two reads (${JSON.stringify(got()?.msg?.queued ?? null)})`);
}
ok(sharedData.get(`prism3:addQueue.${setIds[0]}`) !== '' && sharedData.get('prism3:addQueue.retired-def') !== '',
  'queue/read-only: the reads cleared no key (Q3129.2 A: reads never write)');
{
  const from = posted.length;
  send({ type: 'add-queue', ids: [LATER], on: true });
  const got = () => posted.slice(from).find((p) => p.msg?.type === 'add-queue');
  for (let i = 0; i < 2000 && !got(); i++) await new Promise((res) => realTimeout(res, 5));
  ok(JSON.stringify(got()?.msg?.queued) === JSON.stringify([ABSENT, LATER]) && !!sharedData.get(`prism3:addQueue.${LATER}`),
    `queue/write: add-queue on queues the set in its own key and answers with the queue (${JSON.stringify(got()?.msg ?? null)})`);
  ok(sharedData.get(`prism3:addQueue.${setIds[0]}`) === '' && sharedData.get('prism3:addQueue.retired-def') === '',
    `queue/tidy: the write clears the key of the set the file holds and of the retired def (${JSON.stringify([sharedData.get(`prism3:addQueue.${setIds[0]}`), sharedData.get('prism3:addQueue.retired-def')])})`);
  const from2 = posted.length;
  send({ type: 'add-queue', ids: [ABSENT, LATER], on: false });
  const got2 = () => posted.slice(from2).find((p) => p.msg?.type === 'add-queue');
  for (let i = 0; i < 2000 && !got2(); i++) await new Promise((res) => realTimeout(res, 5));
  ok(JSON.stringify(got2()?.msg?.queued) === JSON.stringify([]) && sharedData.get(`prism3:addQueue.${ABSENT}`) === '',
    `queue/remove: add-queue off empties the keys and answers with an empty queue (${JSON.stringify(got2()?.msg ?? null)})`);
}

/* ── every other entry that needs every page, each on a file not yet read ──────────────────────────── */

// Each entry runs on the stand-in with its pages unloaded again, as on a fresh open of the file, so the read it does is its
// own. One that loads every page in one call holds the thread for all of them (worst 51 or 60 here); one per turn holds
// it for one. `entry/*` names the entry, so a mutation reverting one of them fails by that entry's name.
const reply = (type: string, from: number) => posted.slice(from).find((p) => p.msg?.type === type);
const entry = async (label: string, msg: unknown, answer: string): Promise<void> => {
  for (const p of pages) p.loaded = false;
  allCalled = false; loads = 0; inTurn = 0; worstTurn = 0;
  const from = posted.length;
  send(msg);
  for (let i = 0; i < 4000 && !reply(answer, from); i++) await new Promise((res) => realTimeout(res, 5));
  ok(reply(answer, from) !== undefined && loads === PAGES && worstTurn <= 1,
    `entry/${label}: it loads every page, one per turn (${loads} of ${PAGES} loaded, worst ${worstTurn} in one turn, ${reply(answer, from) ? `answered ${answer}${reply(answer, from)!.msg.summary ? `: ${reply(answer, from)!.msg.summary}` : ""}` : `no ${answer}`})`);
};
const stored = JSON.parse(sharedData.get('prism3:brandInput') ?? '{}');
await entry('check', { type: 'update-check-request', defs: setIds.slice(0, DUE), input: stored }, 'update-check');
// #5262: Prune plans the brand the file holds, and the stand-in stores none, so it holds one for this entry only.
persistInput(root as never, exampleBrands['aurora'] as never);
await entry('prune', { type: 'prune', input: exampleBrands['aurora'], confirm: false }, 'prune-result');
sharedData.delete('prism3:brandInput');
await entry('style-guide', { type: 'style-guide', options: {} }, 'style-guide-result');
await entry('style-guide-cleanup', { type: 'style-guide-cleanup', ids: [], untouched: [] }, 'style-guide-cleanup-result');

/* ── #3137: Clean up's usage panels, a page per turn ───────────────────────────────────────────────── */

// Q3137.7 A (the #3288 review): Clean up's count, asked as the tab opens while panels are off, and its removal read the
// panels as the census does, each page loaded and searched in its own turn: never every page in one call, never one
// document-wide search. Two panels: one still as drawn (its print matches), one with no print, which reads as edited.
{
  const { panelPrint } = await import('./src/doc-panel');
  type Tagged = Node & { setSharedPluginData(ns: string, k: string, v: string): void };
  const panel = (on: number, def: string): Tagged => {
    const n = mkNode('FRAME', `${def} usage`) as Tagged;
    n.setSharedPluginData('prism3', 'docPanel', JSON.stringify({ v: 1, def, set: `SET:${def}`, state: 'live', id: String(n.id ?? '') }));
    pages[on].children.push(n);
    n.parent = pages[on] as unknown as Node;
    return n;
  };
  const asDrawn = panel(0, setIds[0]);
  asDrawn.setSharedPluginData('prism3', 'docPanelPrint', await panelPrint(asDrawn as never));
  const edited = panel(20, setIds[1]);
  const want = { count: { drawn: 2, removable: 1, removed: 0, kept: 0 }, remove: { drawn: 1, removable: 0, removed: 1, kept: 1 } };
  for (const [label, confirm] of [['count', false], ['remove', true]] as const) {
    for (const p of pages) p.loaded = false;
    allCalled = false; loads = 0; inTurn = 0; worstTurn = 0; searchedInTurn = 0; worstSearch = 0; docSearches = 0;
    const from = posted.length;
    send({ type: 'panels-clean', confirm });
    for (let i = 0; i < 4000 && !reply('panels-clean-result', from); i++) await new Promise((res) => realTimeout(res, 5));
    const r = reply('panels-clean-result', from)?.msg;
    ok(r !== undefined && loads === PAGES && worstTurn <= 1 && docSearches === 0 && worstSearch <= 1,
      `clean/${label}-no-walk: Clean up's ${label} loads every page one per turn and searches one page per turn, never the whole file (${loads} of ${PAGES} loaded, worst ${worstTurn} loads and ${worstSearch} searches in one turn, ${docSearches} document-wide searches${r ? '' : ', no answer'})`);
    const got = r ? { drawn: r.drawn, removable: r.removable, removed: r.removed, kept: r.kept } : null;
    ok(r?.ok === true && JSON.stringify(got) === JSON.stringify(want[label]),
      `clean/${label}-answers: it finds both panels and takes only the one still as drawn (${JSON.stringify(got)}${r?.error ? `, ${r.error}` : ''})`);
  }
  ok(asDrawn.removed === true && edited.removed !== true, `clean/edited stays: the panel as drawn is removed, the edited one stays (${asDrawn.removed}, ${edited.removed})`);
  (edited as { remove(): void }).remove();
}

/* ── a read after open that fails ──────────────────────────────────────────────────────────────────── */

// The full read after open, failing, still says it is the read after open: an error the panel did not ask for must not
// replace an answer it did (`host-session.ts`). The document-wide search refuses, so the read answers with its error.
{
  for (const p of pages) p.loaded = false;
  allCalled = false;
  const from = posted.length;
  const search = root.findAllWithCriteria;
  root.findAllWithCriteria = () => { throw new Error('the stand-in refuses the search'); };
  // #3170: the read searches a page at a time, so the pages refuse too.
  const pageSearch = pages.map((p) => p.findAllWithCriteria);
  for (const p of pages) p.findAllWithCriteria = () => { throw new Error('the stand-in refuses the search'); };
  send({ type: 'ui-ready' });
  const failedRead = () => posted.slice(from).find((p) => p.msg?.type === 'file-sets' && p.msg.error);
  for (let i = 0; i < 4000 && !failedRead(); i++) await new Promise((res) => realTimeout(res, 5));
  ok(failedRead()?.msg?.atOpen === true,
    `open/error: a read after open that fails is still tagged as the read after open (${failedRead() ? `atOpen ${failedRead()!.msg.atOpen}, error ${failedRead()!.msg.error}` : 'no error answer'})`);
  const end = posted.length;
  for (let i = 0; i < 4000 && !posted.slice(end).some((p) => p.msg?.type === 'hand-edits' && p.msg.done === true); i++) await new Promise((res) => realTimeout(res, 5));
  // #5190: the failed scan still ends, so the panel stops saying "Reading this file…".
  const finished = () => posted.slice(from).findIndex((p) => p.msg?.type === 'run-progress' && p.msg.run === 'read' && p.msg.phase === 'finish');
  for (let i = 0; i < 400 && finished() < 0; i++) await new Promise((res) => realTimeout(res, 5));
  ok(finished() >= 0 && finished() > posted.slice(from).indexOf(failedRead()!),
    `open/error-ends: a scan whose read fails still posts its finish reading, after the error answer (finish at ${finished()}, the error at ${failedRead() ? posted.slice(from).indexOf(failedRead()!) : 'never'})`);
  root.findAllWithCriteria = search;
  pages.forEach((p, i) => { p.findAllWithCriteria = pageSearch[i]; });
}

// #5190: a scan that throws past its steps' own catches still ends. The timings log refuses the file read's stage, so
// `timed` throws out of the open sequence after the file read has answered, and the hand-edit pass never starts.
{
  for (const p of pages) p.loaded = false;
  allCalled = false;
  const from = posted.length;
  const push = timings.push;
  timings.push = (...e: { stage: string; ms: number }[]) => { if (e.some((x) => x.stage === 'file-sets')) throw new Error('the stand-in refuses the log'); return push.apply(timings, e); };
  // The throw is logged, not dropped (#5190 review): captured here, so the console stays quiet.
  const logged: unknown[][] = [];
  const err = console.error;
  console.error = (...x: unknown[]) => { logged.push(x); };
  send({ type: 'ui-ready' });
  const finished = () => posted.slice(from).some((p) => p.msg?.type === 'run-progress' && p.msg.run === 'read' && p.msg.phase === 'finish');
  const answered = () => posted.slice(from).some((p) => p.msg?.type === 'file-sets' && p.msg.atOpen && !p.msg.partial);
  for (let i = 0; i < 4000 && !finished(); i++) await new Promise((res) => realTimeout(res, 5));
  timings.push = push;
  console.error = err;
  ok(answered() && finished(),
    `open/throw-ends: a scan that throws after the file read's answer still posts its finish reading (answered ${answered()}, finished ${finished()})`);
  const scanLog = logged.find((x) => String(x[0]).startsWith('[prism3 #5190]'));
  ok(!!scanLog && (scanLog[1] as Error)?.message === 'the stand-in refuses the log',
    `open/throw-logged: that throw is logged to the console with its error, not dropped (${scanLog ? `${String(scanLog[0])} ${(scanLog[1] as Error)?.message}` : 'nothing logged'})`);
}

/* ── a write between two pages of the read after open ──────────────────────────────────────────────── */

// #3170 review of 3985bd7b: the shared read is dropped as a write starts and ends (`guarded`), and a read begun before
// the write never leaves its answer as `presentCache`. The read after open is let search a few pages, then a guarded
// build runs and adds a set to a page that read has already searched, so only a read begun after the write can see it.
// The shim cannot draw a real build on these pages, so the build is sent a def id the engine does not know (a guarded
// write that answers at once) and the stand-in adds the set as the build posts its verdict, inside the write's hold.
// `open/write-shared`: the checklist's request after the write is answered from a new read, not the one begun before it.
// `open/write-cache`: the badge's recount asked as that older read ends is answered from the file as the write left it.
{
  for (const p of pages) p.loaded = false;
  allCalled = false;
  const from = posted.length;
  const searchedAt = searchTurns.length;
  const ADDED = ABSENT;
  const hook = (shim.ui as { postMessage: (m: unknown) => void }).postMessage;
  (shim.ui as { postMessage: (m: unknown) => void }).postMessage = (m: unknown) => {
    if ((m as { type?: string })?.type === 'component-result') pages[0].children.push(mkNode('COMPONENT_SET', ADDED, [mkNode('COMPONENT', 'Variant=Default')]));
    hook(m);
  };
  send({ type: 'ui-ready' });
  for (let i = 0; i < 2000 && searchTurns.length - searchedAt < 5; i++) await new Promise((res) => realTimeout(res, 1));
  const midRead = searchTurns.length - searchedAt;
  send({ type: 'build-components', def: 'no-such-def' });
  for (let i = 0; i < 200 && !reply('component-result', from); i++) await new Promise((res) => realTimeout(res, 1));
  (shim.ui as { postMessage: (m: unknown) => void }).postMessage = hook;
  // The checklist asks once the write is done; the badge asks the moment the older read posts its answer.
  const asked = posted.length;
  send({ type: 'file-sets-request', input: stored });
  const olderRead = () => posted.slice(from).find((p) => p.msg?.type === 'file-sets' && p.msg.atOpen === true && p.msg.partial !== true);
  for (let i = 0; i < 4000 && !olderRead(); i++) await new Promise((res) => realTimeout(res, 1));
  const recountAt = posted.length;
  send({ type: 'due-request', input: stored, seq: 2 });
  const checklist = () => posted.slice(asked).find((p) => p.msg?.type === 'file-sets' && p.msg.atOpen !== true);
  const recount = () => posted.slice(recountAt).find((p) => p.msg?.type === 'file-due' && p.msg.seq === 2);
  for (let i = 0; i < 4000 && !(checklist() && recount()); i++) await new Promise((res) => realTimeout(res, 5));
  const end = posted.length;
  for (let i = 0; i < 4000 && !posted.slice(end).some((p) => p.msg?.type === 'hand-edits' && p.msg.done === true); i++) await new Promise((res) => realTimeout(res, 5));
  const holds = (p?: { msg: any }) => !!p && (p.msg.present as string[]).includes(ADDED) && p.msg.present.length === SETS + 1;
  ok(reply('component-result', from) !== undefined && midRead >= 5 && midRead < PAGES && olderRead() !== undefined && !olderRead()!.msg.present.includes(ADDED),
    `open/write-setup: the build ran while the read after open was ${midRead} of ${PAGES} pages in, and that read did not see the set it added (${olderRead() ? `${olderRead()!.msg.present.length} present` : 'no read after open'})`);
  ok(holds(checklist()),
    `open/write-shared: the checklist's request after the write reads the file anew, not the read begun before it (${checklist() ? `${checklist()!.msg.present.length} present, the added set ${checklist()!.msg.present.includes(ADDED) ? 'in' : 'missing'}` : 'no answer'})`);
  ok(holds(recount()),
    `open/write-cache: the badge's recount after the older read ends counts the set the write added; that read's answer is not kept (${recount() ? `${recount()!.msg.present.length} present, the added set ${recount()!.msg.present.includes(ADDED) ? 'in' : 'missing'}` : 'no answer'})`);
  pages[0].children.pop();
}

/* ── #5190: the reused read is dropped by a write and by a set moved by hand ───────────────────────── */

// The hand-edit pass reuses the last read's answer (`lastRead`), its nodes included, until a write or a set-moving
// `documentchange` drops it with `presentCache`. Measured by the pages the pass searches, counted by the stand-in itself,
// never by the plugin: none while the read stands (the premise, so a pass that always reads cannot pass the arms below),
// and every page after each drop. `open/pass-after-write`: a guarded write, then the pass. `open/pass-after-moved`: a set
// created by hand, heard as Figma reports it, then the pass. Mutations failing by name: `lastRead = null` dropped from
// `guarded` → `open/pass-after-write`; from the `documentchange` handler → `open/pass-after-moved`.
{
  const passSearches = async (): Promise<number> => {
    searchesOf.clear(); panelSearchesOf.clear();
    const at = posted.length;
    send({ type: 'hand-edits-request' });
    for (let i = 0; i < 4000 && !posted.slice(at).some((p) => p.msg?.type === 'hand-edits' && p.msg.done === true); i++) await new Promise((res) => realTimeout(res, 5));
    return posted.slice(at).some((p) => p.msg?.type === 'hand-edits' && p.msg.done === true) ? searchesOf.size : -1;
  };
  // A read of the file as it is now, then the pass over it, which keeps its answer.
  await passSearches();
  const reused = await passSearches();
  ok(reused === 0, `open/pass-reuses: with nothing written or moved since, the hand-edit pass searches no page; it reuses the last read (${reused} pages searched)`);
  // A guarded write that answers at once (a def id the engine does not know, as `open/write-setup` sends it).
  const from = posted.length;
  send({ type: 'build-components', def: 'no-such-def' });
  for (let i = 0; i < 400 && !reply('component-result', from); i++) await new Promise((res) => realTimeout(res, 5));
  await new Promise((res) => realTimeout(res, 20));
  const afterWrite = await passSearches();
  ok(reply('component-result', from) !== undefined && afterWrite === pages.length,
    `open/pass-after-write: after a write, the hand-edit pass reads the file again, every page searched (${afterWrite} of ${pages.length} pages)`);
  const reusedAgain = await passSearches();
  // A set created by hand on the first page, heard as Figma's `documentchange` reports it.
  const made = mkNode('COMPONENT_SET', 'made-by-hand', [mkNode('COMPONENT', 'Variant=Default')]);
  pages[0].children.push(made);
  for (const fn of listeners.documentchange ?? []) fn({ documentChanges: [{ type: 'CREATE', node: made }] });
  const afterMoved = await passSearches();
  ok(reusedAgain === 0 && afterMoved === pages.length,
    `open/pass-after-moved: after a set is created by hand, the hand-edit pass reads the file again, every page searched (${afterMoved} of ${pages.length} pages; before it, ${reusedAgain})`);
  pages[0].children.pop();
}

/* ── the Update check and apply (#3177) ────────────────────────────────────────────────────────────── */

// #3177, the Update half of #3170: the panel's Update check (`update-check-request`) and its apply (`update-sets`, under
// the check's hash), over every set the stand-in holds, as after a theme change. Each runs on the stand-in with its pages
// unloaded, as on a fresh open. The stand-in's sets have no variables to bind, so the apply refuses each set at its
// preflight and writes no member: it measures the reads, which are this issue, not the writes (#3170 part 2).
//   · `update/check-no-walk`, `update/apply-no-walk`: no search of the whole file, in one turn, during either.
//   · `update/search-yields`: no turn searches more than one page.
//   · `update/one-read`: one read per run. The check searches each page once per criterion it reads (3: components and
//     sets, the furniture by its tag, the usage panels by theirs), never once per set. So does the apply, and it reads
//     a page once more after it draws the canvas furniture of the set on it (`rereadAfter`), never more.
//   · `update/answers`: the check answers for every set, and the apply under its hash is not refused whole.
// MEASURED, NOT ASSERTED: whole-file searches, the most pages searched in one turn, the longest stall and each run's time.
console.log('\n  the Update check and apply (#3177)');
const UPDATE_READS = 3;
const update = async (label: string, msg: unknown, answer: string): Promise<{ msg: any; searches: number; worst: number; most: number; least: number; lag: number; ms: number } | null> => {
  for (const p of pages) p.loaded = false;
  allCalled = false; loads = 0; inTurn = 0; worstTurn = 0; docSearches = 0; worstSearch = 0; searchesOf.clear();
  const from = posted.length;
  let stall = 0;
  let on = true;
  const tick = (): void => { const at = Date.now(); realTimeout(() => { stall = Math.max(stall, Date.now() - at - 1); if (on) tick(); }, 1); };
  tick();
  const at = Date.now();
  send(msg);
  for (let i = 0; i < 24000 && !reply(answer, from); i++) await new Promise((res) => realTimeout(res, 5));
  const ms = Date.now() - at;
  on = false;
  const got = reply(answer, from);
  const counts = pages.map((p) => searchesOf.get(p.id) ?? 0);
  const out = got ? { msg: got.msg, searches: docSearches, worst: worstSearch, most: Math.max(...counts), least: Math.min(...counts), lag: stall, ms } : null;
  console.log(`    ${label}: ${out ? `${out.searches} whole-file searches, most pages searched in one turn ${out.worst}, each page searched ${out.least}–${out.most} times, longest stall ${out.lag} ms, ${out.ms} ms in all` : `no ${answer}`}`);
  return out;
};
{
  const b0 = brandLeverBuilds();
  const check = await update('check', { type: 'update-check-request', defs: setIds, input: stored }, 'update-check');
  const b1 = brandLeverBuilds();
  const apply = check ? await update('apply', { type: 'update-sets', defs: setIds, previewHash: check.msg.previewHash, handEdits: 'keep', input: stored }, 'component-update-result') : null;
  const b2 = brandLeverBuilds();
  // #4237 (review of #4261): the brand's theme is built once per run, never once per set, held by a count of the builds
  // (`brandLeverBuilds`) rather than by how `updateTargets` is spelled. The check builds it once (`updateTargets`); the
  // apply once too, over all 50 sets. Literals. `ledgerNow`'s catalog builds it only when asked for a def (#5510), which the
  // stand-in apply never does, so a per-set rebuild inside that closure is outside this arm's reach (delta review of #4261).
  ok(b1 - b0 === 1 && b2 - b1 === 1, `update/levers-once: the check builds the brand's theme once and the apply once, over ${SETS} sets, never once a set (check ${b1 - b0}, apply ${b2 - b1})`);
  ok(!!check && check.searches === 0, `update/check-no-walk: the Update check over ${SETS} sets searches no whole file in one turn (${check ? `${check.searches} whole-file searches` : 'no answer'})`);
  ok(!!apply && apply.searches === 0, `update/apply-no-walk: the apply under the check's hash searches no whole file in one turn (${apply ? `${apply.searches} whole-file searches` : 'no answer'})`);
  ok(!!check && !!apply && check.worst <= 1 && apply.worst <= 1, `update/search-yields: no turn of the check or the apply searches more than one page (worst ${check?.worst ?? '—'} and ${apply?.worst ?? '—'})`);
  ok(!!check && !!apply && check.least === UPDATE_READS && check.most === UPDATE_READS && apply.least === UPDATE_READS && apply.most <= 2 * UPDATE_READS,
    `update/one-read: each run reads the file once, every page searched ${UPDATE_READS} times, never once per set; the apply reads a page again only once after a write to the set on it (check ${check ? `${check.least}–${check.most}` : '—'}, apply ${apply ? `${apply.least}–${apply.most}` : '—'})`);
  // MEASURED: each answer whole, digested, so a run before and after #3177 can be compared answer for answer.
  const digest = (m: unknown): string => { let h = 2166136261; for (const ch of JSON.stringify(m)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
  console.log(`    answers: check ${check ? digest(check.msg) : '—'} (previewHash ${check?.msg?.previewHash ?? '—'}), apply ${apply ? digest(apply.msg) : '—'}`);
  const sets = (check?.msg?.sets ?? []) as unknown[];
  const named = sets.length + ((check?.msg?.missing ?? []) as unknown[]).length + ((check?.msg?.refused ?? []) as unknown[]).length;
  ok(!!check && !check.msg.error && named === SETS && !!apply && !/changed since the check/.test(String(apply.msg.summary ?? '')),
    `update/answers: the check answers for all ${SETS} sets and the apply runs under its hash (${check ? `${sets.length} read, ${named} named` : 'no check'}; ${apply ? String(apply.msg.headline ?? '') : 'no apply'})`);
}

/* ── Capture baseline and Adopt (#3189) ────────────────────────────────────────────────────────────── */

// #3189, the same shape as #3177 on the two other commands of the update's host: `capture-baseline` and `adopt-members`,
// over every def (no `def`, as an agent sends them), each on the stand-in with its pages unloaded. Both are agent
// commands, so they are driven through `ACTIONS` with an agent's sink, as the agent link does.
//   · `capture/no-walk`, `adopt/no-walk`: no search of the whole file, in one turn, and no turn searches more than one page.
//   · `capture/one-read`, `adopt/one-read`: one read per run, every page searched once per criterion it reads (3), never
//     once per set. Both write plugin data only, which adds no node, so neither reads a page again.
//   · `capture/answers`, `adopt/answers`: the result is the one a whole-file search gives (literals below): every stand-in
//     set read in the targets' order, its one hand-made member skipped and none recorded (capture) or claimed by Adopt
//     (adopt), every other def missing, Adopt never offered for a single-component def, nothing refused.
//   · `capture/progress`, `adopt/progress`: the run posts its readings for the status strip (`run-progress`, its own
//     `run`): `check` before the read, then `work` for each def in the targets' order, `done` counting those before it,
//     then `finish` with every def done.
// MEASURED, NOT ASSERTED: the longest stall, each run's time, and each answer digested for a before/after comparison.
console.log('\n  Capture baseline and Adopt (#3189)');
{
  const all = componentDefs.filter((d) => d.figmaProperties).map((d) => d.id);
  const singles = componentDefs.filter((d) => d.figmaProperties?.emitAsComponents).map((d) => d.id);
  const digest = (m: unknown): string => { let h = 2166136261; for (const ch of JSON.stringify(m)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
  type Sink = { post(m: any): void; data(d: Record<string, unknown>): void };
  const agentRun = async (label: string, go: (sink: Sink) => Promise<void>) => {
    for (const p of pages) p.loaded = false;
    allCalled = false; loads = 0; inTurn = 0; worstTurn = 0; docSearches = 0; worstSearch = 0; searchesOf.clear();
    const from = posted.length;
    const verdicts: any[] = [];
    const data: any[] = [];
    let stall = 0;
    let on = true;
    const tick = (): void => { const at = Date.now(); realTimeout(() => { stall = Math.max(stall, Date.now() - at - 1); if (on) tick(); }, 1); };
    tick();
    const at = Date.now();
    // The agent's command starts a turn of its own, as a message from the panel does.
    inTurn = 0; searchedInTurn = 0; turnNo++;
    await go({ post: (m) => verdicts.push(m), data: (d) => data.push(d) });
    on = false;
    const counts = pages.map((p) => searchesOf.get(p.id) ?? 0);
    const readings = posted.slice(from).map((p) => p.msg).filter((m) => m?.type === 'run-progress' && m.run === label);
    const out = { verdict: verdicts.find((m) => m?.type === 'component-update-result'), update: data.find((d) => d.update)?.update, searches: docSearches, worst: worstSearch, most: Math.max(...counts), least: Math.min(...counts), readings };
    console.log(`    ${label}: ${out.searches} whole-file searches, most pages searched in one turn ${out.worst}, each page searched ${out.least}–${out.most} times, ${readings.length} readings, longest stall ${stall} ms, ${Date.now() - at} ms in all; answer ${digest(out.update ?? null)}, verdict ${digest(out.verdict ?? null)}`);
    return out;
  };
  // An answer first: a run that failed searched nothing, and must not pass for one that searched no whole file.
  const readsOnce = (r: { update: unknown; searches: number; worst: number }) => !!r.update && r.searches === 0 && r.worst <= 1;
  const oneRead = (r: { most: number; least: number }) => r.least === UPDATE_READS && r.most === UPDATE_READS;
  const progressed = (r: { readings: any[] }) => {
    const [first, ...rest] = r.readings;
    const work = rest.slice(0, -1);
    const last = rest[rest.length - 1];
    return !!first && first.phase === 'check' && first.done === 0 && first.total === all.length
      && work.length === all.length && work.every((w, i) => w.phase === 'work' && w.item === all[i] && w.done === i && w.total === all.length)
      && !!last && last.phase === 'finish' && last.done === all.length && last.total === all.length;
  };
  const sameIds = (a: unknown, b: readonly string[]) => Array.isArray(a) && a.length === b.length && a.every((x, i) => x === b[i]);
  const handMade = (s: any) => s.skipped.length === 1 && s.skipped[0].member === 'Variant=Default';

  const cap = await agentRun('capture', (sink) => ACTIONS.captureBaseline(undefined, sink as never));
  ok(readsOnce(cap), `capture/no-walk: Capture baseline over every def searches no whole file in one turn, one page a turn at most (${cap.searches} whole-file searches, worst ${cap.worst})`);
  ok(oneRead(cap), `capture/one-read: Capture baseline reads the file once, every page searched ${UPDATE_READS} times, never once per set (${cap.least}–${cap.most})`);
  const cu = cap.update;
  ok(!!cu && sameIds(cu.sets?.map((s: any) => s.set), setIds) && cu.sets.every((s: any) => s.recorded === 0 && handMade(s))
    && sameIds(cu.missing, all.filter((id) => !setIds.includes(id))) && cu.refused?.length === 0,
    `capture/answers: every one of the ${SETS} stand-in sets read in order, its hand-made member skipped, the other ${all.length - SETS} defs missing, none refused (${cu ? `${cu.sets?.length} sets, ${cu.missing?.length} missing, ${cu.refused?.length} refused` : 'no answer'})`);
  ok(progressed(cap), `capture/progress: Capture baseline posts check, a reading per def (${all.length}) in order, and finish (${cap.readings.map((m: any) => m.phase[0]).join('').replace(/w+/, (w: string) => `w×${w.length}`) || 'none'})`);

  const ad = await agentRun('adopt', (sink) => ACTIONS.adoptMembers(undefined, sink as never));
  ok(readsOnce(ad), `adopt/no-walk: Adopt over every def searches no whole file in one turn, one page a turn at most (${ad.searches} whole-file searches, worst ${ad.worst})`);
  ok(oneRead(ad), `adopt/one-read: Adopt reads the file once, every page searched ${UPDATE_READS} times, never once per set (${ad.least}–${ad.most})`);
  const au = ad.update;
  ok(!!au && sameIds(au.sets?.map((s: any) => s.set), setIds) && au.sets.every((s: any) => s.adopted === 0 && handMade(s))
    && sameIds(au.missing, all.filter((id) => !setIds.includes(id) && !singles.includes(id))) && sameIds(au.notOffered, singles) && au.refused?.length === 0,
    `adopt/answers: every one of the ${SETS} stand-in sets read in order, its hand-made member skipped, the single-component defs not offered, the rest missing, none refused (${au ? `${au.sets?.length} sets, ${au.missing?.length} missing, ${au.notOffered?.length ?? 0} not offered, ${au.refused?.length} refused` : 'no answer'})`);
  ok(progressed(ad), `adopt/progress: Adopt posts check, a reading per def (${all.length}) in order, and finish (${ad.readings.map((m: any) => m.phase[0]).join('').replace(/w+/, (w: string) => `w×${w.length}`) || 'none'})`);

  // #3209 on these two commands (#3210 review): on Figma the host's methods, and its root's, are own data properties
  // neither writable nor configurable, so a `Proxy` over either whose `get` trap hands back a bound copy throws on the
  // first read. Capture baseline and Adopt are driven again through `ACTIONS`, over a `figma` and a root copied from the
  // stand-in with every method fixed (`fixHostMethods`). Each must give the answer the plain host gave: the action catches
  // a throw and posts `✗ record failed` / `✗ adopt failed` with no answer, which fails the arm by name.
  // Mutation: `withRoot` put back as a `new Proxy(host, …v.bind(t))` → `capture/fixed`, `adopt/fixed`.
  const plain = g.figma;
  // A copy with every own descriptor, not a spread: the root's `children` is a non-enumerable getter, as a page list is.
  const copy = <T extends object>(o: T): T => Object.defineProperties({}, Object.getOwnPropertyDescriptors(o)) as T;
  const fixed = fixHostMethods(Object.assign(copy(shim), { root: fixHostMethods(copy(root)) }));
  g.figma = fixed;
  const premise = Object.getOwnPropertyDescriptor(fixed, 'getLocalTextStylesAsync');
  ok(premise?.configurable === false && premise?.writable === false && Object.getOwnPropertyDescriptor(fixed.root, 'findAllWithCriteria')?.configurable === false,
    'fixed/premise: the host carries getLocalTextStylesAsync, and its root findAllWithCriteria, fixed, as Figma does');
  const capF = await agentRun('capture', (sink) => ACTIONS.captureBaseline(undefined, sink as never));
  ok(!!capF.update && digest(capF.update) === digest(cu), `capture/fixed: Capture baseline on a host whose methods are fixed gives the plain host's answer (${capF.update ? `answer ${digest(capF.update)} vs ${digest(cu)}` : `${capF.verdict?.headline}: ${String(capF.verdict?.summary).slice(0, 300)}`})`);
  const adF = await agentRun('adopt', (sink) => ACTIONS.adoptMembers(undefined, sink as never));
  ok(!!adF.update && digest(adF.update) === digest(au), `adopt/fixed: Adopt on a host whose methods are fixed gives the plain host's answer (${adF.update ? `answer ${digest(adF.update)} vs ${digest(au)}` : `${adF.verdict?.headline}: ${String(adF.verdict?.summary).slice(0, 300)}`})`);
  g.figma = plain;
}

/* ── the template stand-in (#3301) ─────────────────────────────────────────────────────────────────── */

// The owner's report: opening the plugin on the Prism3 template, a dev build, the panel hung while it read the file, and
// the strip's progress started only after a while. The template holds every component set, a usage panel beside each,
// the style guides and a page per set. On a dev build the engine has moved since the template was drawn, so every set's
// ledger entry names another engine and the read at open projects every set to print it (#3082 Q811 A).
//
// The stand-in: every def with Figma properties, a page each (the single-component defs on one page of their own), each
// set's members built from its own plans (a node per planned part, so a field's member is a dozen nodes and a button's
// three), every member stamped and carrying its as-built record, one member of every fifth set edited by hand since; a
// usage panel beside each set (instances of its members, with captions); `SG_PAGES` style-guide pages of `SG_NODES` nodes
// each; a cover; and a ledger naming every set under an older engine, each with the print it was drawn from.
//
// Every read of a node's property, and every method called on it, is a host call in Figma, and costs main-thread time
// there that a plain object does not cost here. So each node is a `Proxy` that counts them, and while this part runs the
// test's clock moves `CALL_MS` per host call, as well as with the wall clock and `TICK_MS` per reading of the clock, so the
// paced code sees time pass as Figma's would. A page search is Figma's own (native) and is not counted.
//
//   · `open/strip-first`: the strip's "Reading this file…" (the read's page 0) is posted before the read at open projects
//     anything and before any page is loaded. Mutation: the reading moved back to the start of the page read →
//     `open/strip-first`.
//   · `open/member-paced`: no turn from `ui-ready` to the hand-edit pass's end makes more than `TURN_CAP` host calls: about
//     `PACE_MS` of them, plus the largest member's read. Mutations, each → `open/member-paced`: `readSetView`'s `PACE_MS`
//     hand-back dropped (every 24 members only); `readSingleView`'s hand-back while it reads every component's parent
//     dropped; `rootOver` filtering by each node's type again, not by the types the read kept.
//   · `open/census-kept`: no turn reads the `type` of more components and sets than the largest page holds: the panels
//     census reads the types the read kept (#3137 S2). Mutation: `panelCensus` filtering by each node's `type` again →
//     `open/census-kept` (`open/member-paced` stays green under it: about 9k calls, spread under the cap).
//   · `open/print-paced`: each set of `BIG` members or more is projected across turns, never in one. Mutation: the
//     projection's tick dropped (`print.paced` draining in one go) → `open/print-paced`.
//   · `open/pass-light`: the hand-edit pass finds each such set in under a tenth of the time its projection took: it reads
//     the set's members against their records and projects no plan. Mutation: the pass's target from `updateTargets` again
//     → `open/pass-light`.
//   · `open/hand-edits`: the pass reports every set, its member count and its one hand edit, as literals typed here.
//   · `open/pass-levers-once` (#4280): the pass builds the brand's theme once, though it projects several single-component
//     sets, counted by `brandLeverBuilds` from the file read's answer to the pass's end. Mutation: `passTarget` calling
//     `materializeForBrand(d, brandOf(undefined))` per set again → `open/pass-levers-once`.
// Measured, not asserted: the most host calls in one turn, the longest stall of the event loop, and the time to each stage.
{
  console.log('\n  the template stand-in (#3301)');
  const CALL_MS = 0.01;
  const TICK_MS = 0.25;
  const TURN_CAP = 8000;
  const BIG = 200;
  const SG_PAGES = 8;
  const SG_NODES = 1500;
  const PANEL_INSTANCES = 12;
  const EDIT_EVERY = 5;
  let counting = false;
  let calls = 0;
  const callsIn = new Map<number, number>();
  // #3137 S2: reads of a component's or a set's `type`, per turn (`open/census-kept`).
  const kindReadsIn = new Map<number, number>();
  const raws = new WeakMap<object, Record<string, any>>();
  const handler: ProxyHandler<Record<string, any>> = {
    get(t, k, r) {
      if (counting && typeof k === 'string') { calls++; callsIn.set(turnNo, (callsIn.get(turnNo) ?? 0) + 1); }
      if (counting && k === 'type' && (t.type === 'COMPONENT' || t.type === 'COMPONENT_SET')) kindReadsIn.set(turnNo, (kindReadsIn.get(turnNo) ?? 0) + 1);
      return Reflect.get(t, k, r);
    },
  };
  let tseq = 0;
  // A node as Figma's: its properties and methods behind the counting `Proxy`, its children and parent the proxies.
  const tnode = (type: string, name: string, kids: any[] = [], props: Record<string, unknown> = {}): any => {
    const data = new Map<string, string>();
    const raw: Record<string, any> = {
      id: `T:${++tseq}`, type, name, children: kids, parent: null, visible: true, opacity: 1, width: 100, height: 40, x: 0, y: 0,
      fills: [], strokes: [], effects: [], boundVariables: {}, ...props,
      getSharedPluginData: (ns: string, k: string) => data.get(`${ns}:${k}`) ?? '',
      setSharedPluginData: (ns: string, k: string, v: string) => { data.set(`${ns}:${k}`, v); },
      getPluginData: () => '', setPluginData: () => undefined,
    };
    const px = new Proxy(raw, handler);
    raws.set(px, raw);
    for (const c of kids) raws.get(c)!.parent = px;
    return px;
  };
  // The plan's part tree, as nodes: an instance part points at a main component, as a slot or a nested set does.
  const mainComp = tnode('COMPONENT', 'icon/placeholder');
  const partNodes = (n: { name: string; type: string; children: any[] }): any => n.type === 'INSTANCE'
    ? tnode('INSTANCE', n.name, [], { getMainComponentAsync: async () => mainComp })
    : tnode(n.type === 'TEXT' ? 'TEXT' : 'FRAME', n.name, n.children.map(partNodes), n.type === 'TEXT' ? { characters: 'Label', fontSize: 14 } : { layoutMode: 'HORIZONTAL', itemSpacing: 8 });

  // The template's own brand, stored as Apply Theme stores it: pill controls, so no def materializes as it did for the
  // stand-in above, and no print the sections above left in the session's memo stands in for a projection here.
  const tbrand = { ...(exampleBrands['aurora'] as object), controlShape: 'pill' } as Parameters<typeof materializerFor>[0];
  persistInput(root as never, tbrand!);
  const tmat = materializerFor(tbrand);
  const tdefs = componentDefs.filter((d) => d.figmaProperties);
  const unedited = tdefs.map((d, n) => ({ d, n })).filter(({ d, n }) => n % EDIT_EVERY !== 0 && !d.figmaProperties!.emitAsComponents).map(({ n }) => n);
  const GLYPH_AT = unedited[0];
  const plansOf = new Map(tdefs.map((d) => [d.id, figmaAnatomySet(tmat(d), { swapTarget: SWAP_TARGET })]));
  const valueOf = (p: AnatomyPlanT): string => { const n = planComponentName(p); return n.slice(n.indexOf('=') + 1); };
  type AnatomyPlanT = ReturnType<typeof figmaAnatomySet>[number];
  type TPage = { id: string; name: string; type: 'PAGE'; isPageDivider: boolean; loaded: boolean; children: any[];
    loadAsync(): Promise<void>; findAllWithCriteria(c: { types?: string[] }): any[] };
  let tsearched = 0;
  const tpages: TPage[] = [];
  const mkPage = (name: string, kids: any[]): TPage => {
    const pg: TPage = {
      id: `TP:${tpages.length + 1}`, name, type: 'PAGE', isPageDivider: false, loaded: false, children: kids,
      async loadAsync() { if (!this.loaded) { this.loaded = true; loads++; } },
      findAllWithCriteria(c) {
        if (!this.loaded) throw new Error(`page ${this.name} searched before it was loaded`);
        if (c.types?.includes('COMPONENT_SET')) tsearched++;   // #4882: a read of the file's components
        const was = counting; counting = false;
        const out: any[] = [];
        const walk = (n: any): void => { const r = raws.get(n)!; if (!c.types || c.types.includes(r.type)) out.push(n); for (const k of r.children) walk(k); };
        for (const n of this.children) walk(n);
        counting = was;
        return out;
      },
    };
    for (const k of kids) raws.get(k)!.parent = pg;
    tpages.push(pg);
    return pg;
  };
  const caption = (): any => tnode('TEXT', 'Caption', [], { characters: 'When to use it' });
  mkPage('Cover', [tnode('FRAME', 'Cover', [caption(), caption()])]);
  for (let i = 0; i < SG_PAGES; i++) mkPage(`Style guide ${i + 1}`, [tnode('FRAME', `Table ${i + 1}`, Array.from({ length: SG_NODES }, caption))]);
  const edited = new Map<string, number>();
  const membersOf = new Map<string, number>();
  const singleComps: any[] = [];
  const allMembers: { def: string; node: any }[] = [];
  for (const [n, d] of tdefs.entries()) {
    const plans = plansOf.get(d.id)!;
    membersOf.set(d.id, plans.length);
    if (d.figmaProperties!.emitAsComponents) {
      for (const p of plans) { const c = tnode('COMPONENT', standaloneComponentName(d.id, valueOf(p)), [partNodes(p.root)]); singleComps.push(c); allMembers.push({ def: d.id, node: c }); }
      continue;
    }
    // #3313: one member of the first unedited set carries a glyph frame whose vector reaches past it, a fault only the
    // member's live read finds (`drawnFaults`), so a check that lays its plans against a kept read must read it again.
    const glyph = (i: number): any[] => (n === GLYPH_AT && i === 0 ? [tnode('FRAME', 'glyph', [tnode('VECTOR', 'path', [], { x: -4, y: 0, width: 30, height: 20 })], { width: 24, height: 24 })] : []);
    const members = plans.map((p, i) => tnode('COMPONENT', planComponentName(p), [...p.root.children.map(partNodes), ...glyph(i)]));
    for (const m of members) allMembers.push({ def: d.id, node: m });
    const set = tnode('COMPONENT_SET', d.id, members, { componentPropertyDefinitions: {} });
    const panel = tnode('FRAME', `${d.id} usage`, [caption(), ...members.slice(0, PANEL_INSTANCES).map((m) => tnode('INSTANCE', raws.get(m)!.name, [caption()], { getMainComponentAsync: async () => m })), caption()]);
    mkPage(`${d.id}`, [set, panel]);
    if (n % EDIT_EVERY === 0) edited.set(d.id, 1);
  }
  mkPage('Icons and logos', singleComps);
  // Every member stamped and recorded as built; one member of every fifth set edited by hand since.
  for (const { def, node } of allMembers) {
    raws.get(node)!.setSharedPluginData(NS, STAMP_KEY, `${def}:built`);
    await writeBaseline(node);
  }
  for (const id of edited.keys()) { const set = tpages.find((p) => p.name === id)!.children[0]; raws.get(raws.get(set)!.children[0])!.opacity = 0.5; }
  ok(tdefs.every((d) => membersOf.get(d.id)! > 0) && tpages.length > 60,
    `template/premise: ${tdefs.length} sets, ${[...membersOf.values()].reduce((a, b) => a + b, 0)} members, ${tpages.length} pages, ${SG_PAGES} of them style guides of ${SG_NODES} nodes`);
  // The ledger: every set recorded with its print under an older engine, as a dev build finds the template.
  const tledger = Object.fromEntries(tdefs.map((d) => { const m = tmat(d); return [d.id, { ...entryFor(m, plansOf.get(d.id)!), engine: OLD_ENGINE }]; }));
  sharedData.set(`prism3:${LEDGER_KEY}`, JSON.stringify({ v: LEDGER_V, sets: tledger }));
  pages.splice(0, pages.length, ...(tpages as unknown as Page[]));
  allCalled = false;

  // The test's clock: the wall clock, plus `CALL_MS` per host call and `TICK_MS` per reading of the clock.
  const wall = Date.now;
  let reads = 0;
  Date.now = () => wall() + calls * CALL_MS + (++reads) * TICK_MS;
  const tlog: { stage: string; ms: number; turn: number; posts: number; def?: string }[] = [];
  timings.push = (...e: { stage: string; ms: number; def?: string }[]) => Array.prototype.push.call(tlog, ...e.map((x) => ({ ...x, turn: turnNo, posts: posted.length })));
  let tlag = 0;
  let tbeat = true;
  const theart = (): void => { const at = wall(); realTimeout(() => { const l = wall() - at - 1; tlag = Math.max(tlag, l); if (tbeat) theart(); }, 1); };
  theart();
  panelLive = false;
  calls = 0; callsIn.clear(); kindReadsIn.clear(); loads = 0;
  // #3364: the kept views and the variables print cleared, as a fresh open finds them, so the reads the check below
  // reuses are kept under the print the pass itself takes, not one an earlier arm's check left in the module. Mutation:
  // the pass's `notePrint(await variablesPrint(figma))` removed → `check/views` and `check/calls`.
  watchViews(false); watchViews(true);
  const from = posted.length;
  const start = wall();
  counting = true;
  send({ type: 'ui-ready' });
  const tdone = () => posted.slice(from).find((p) => p.msg?.type === 'hand-edits' && p.msg.done === true);
  for (let i = 0; i < 24000 && !tdone(); i++) await new Promise((res) => realTimeout(res, 5));
  counting = false;
  tbeat = false;
  Date.now = wall;
  const after = posted.slice(from);

  const firstRead = after.findIndex((p) => p.msg?.type === 'run-progress' && p.msg.run === 'read' && p.msg.done === 0);
  const firstPrint = tlog.find((t) => t.stage === 'print');
  const firstLoad = after.findIndex((p) => p.loads > 0);
  ok(firstRead >= 0 && (!firstPrint || from + firstRead < firstPrint.posts) && (firstLoad < 0 || firstRead < firstLoad),
    `open/strip-first: "Reading this file…" (page 0 of ${tpages.length}) is posted before the read at open projects a set or loads a page (posted ${firstRead < 0 ? 'never' : `${firstRead + 1}th`}; the first projection ended after ${firstPrint ? firstPrint.posts - from : '—'} posts; the first page loaded by post ${firstLoad + 1})`);
  const worst = Math.max(0, ...callsIn.values());
  const worstTurn = [...callsIn.entries()].find(([, c]) => c === worst)?.[0];
  ok(!!tdone() && worst <= TURN_CAP,
    `open/member-paced: no turn from ui-ready to the hand-edit pass's end makes more than ${TURN_CAP} host calls (worst ${worst}, in turn ${worstTurn}; ${calls} in all over ${callsIn.size} turns${tdone() ? '' : '; the pass never ended'})`);
  // The read keeps each node's type as its page's turn searched it (#3301), and the panels census reads those kept types
  // (#3137 S2): so no turn reads the type of more components and sets than the largest page holds. Reading `.type` again
  // in the census reads every component in the file in one turn.
  const kindsOnPage = (pg: TPage): number => { let n = 0; const walk = (x: any): void => { const r = raws.get(x)!; if (r.type === 'COMPONENT' || r.type === 'COMPONENT_SET') n++; for (const k of r.children) walk(k); }; for (const x of pg.children) walk(x); return n; };
  const pageMax = Math.max(...tpages.map(kindsOnPage));
  const kindWorst = Math.max(0, ...kindReadsIn.values());
  const kindWorstTurn = [...kindReadsIn.entries()].find(([, c]) => c === kindWorst)?.[0];
  ok(!!tdone() && kindWorst > 0 && kindWorst <= pageMax,
    `open/census-kept: no turn reads the type of more components and sets than the largest page holds (worst ${kindWorst}, in turn ${kindWorstTurn}; the largest page holds ${pageMax})`);
  const prints = tlog.filter((t) => t.stage === 'print');
  // Only the sets this read projects: a set an earlier section of this file already printed is held in main's print memo
  // (keyed by its def), so the read skips it, which is the memo's job, not a pacing fault. Link first crossed BIG with
  // #4981's tone (256 members) and is held from an earlier section. The button and icon-button families are not, and
  // must stay in, so the arm cannot shrink to nothing.
  const printedIds = new Set(prints.map((t) => t.def));
  const bigIds = tdefs.filter((d) => membersOf.get(d.id)! >= BIG && !d.figmaProperties!.emitAsComponents && printedIds.has(d.id)).map((d) => d.id);
  const FAMILY = ['button', 'button-destructive', 'button-neutral', 'icon-button', 'icon-button-destructive', 'icon-button-neutral'];
  const spans = bigIds.map((id) => {
    const i = prints.findIndex((t) => t.def === id);
    return { id, span: i > 0 ? prints[i].turn - prints[i - 1].turn : i === 0 ? Infinity : -1 };
  });
  ok(FAMILY.every((id) => bigIds.includes(id)) && spans.every((x) => x.span >= 2),
    `open/print-paced: each set of ${BIG} members or more is projected across turns, never in one (${spans.map((x) => `${x.id} ${x.span < 0 ? 'not projected' : `${x.span} turns`}`).join(', ')})`);
  const plansLog = tlog.filter((t) => t.stage === 'plan');
  const light = bigIds.map((id) => {
    const pl = plansLog[tdefs.findIndex((d) => d.id === id)];
    const pr = prints.find((t) => t.def === id);
    return { id, plan: pl?.ms ?? NaN, print: pr?.ms ?? NaN };
  });
  ok(plansLog.length === tdefs.length && light.every((x) => x.plan < x.print / 10),
    `open/pass-light: the hand-edit pass finds each set of ${BIG} members or more in under a tenth of the time its projection took (${light.map((x) => `${x.id} ${x.plan} vs ${x.print} ms`).join(', ')}; ${plansLog.length} sets)`);
  const hand = after.filter((p) => p.msg?.type === 'hand-edits' && p.msg.def);
  const wrong = tdefs.filter((d) => { const h = hand.find((p) => p.msg.def === d.id)?.msg; return !h || h.members !== membersOf.get(d.id) || h.edited !== (edited.get(d.id) ?? 0); }).map((d) => d.id);
  ok(hand.length === tdefs.length && wrong.length === 0,
    `open/hand-edits: the pass reports all ${tdefs.length} sets, each with its members and its ${edited.size} hand edits where they were made (${hand.length} reported${wrong.length ? `; wrong: ${wrong.slice(0, 5).join(', ')}` : ''})`);
  const readDone = after.find((p) => p.msg?.type === 'file-sets' && p.msg.atOpen && !p.msg.partial);
  const passBuilds = (tdone()?.levers ?? NaN) - (readDone?.levers ?? NaN);
  const singleIds = tdefs.filter((d) => d.figmaProperties!.emitAsComponents && hand.some((p) => p.msg.def === d.id)).map((d) => d.id);
  ok(singleIds.length >= 2 && passBuilds === 1,
    `open/pass-levers-once (#4280): the hand-edit pass builds the brand's theme once, over the ${singleIds.length} sets it projects (${singleIds.join(', ')}; ${passBuilds} built)`);
  console.log('\n  measured (not asserted):');
  console.log(`    the pass's readings         ${hand.length}, digest ${[...JSON.stringify(hand.map((p) => p.msg))].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261).toString(16)}`);
  console.log(`    most host calls in one turn ${worst} (about ${(worst * CALL_MS).toFixed(0)} ms at ${CALL_MS * 1000} µs a call)`);
  console.log(`    longest stall of the loop   ${tlag} ms`);
  console.log(`    pass done                   ${wall() - start} ms of wall clock`);
  for (const st of ['ledger read', 'due (ledger)', 'page reads', 'due (file)', 'file-sets', 'hand-edit pass']) {
    const xs = tlog.filter((t) => t.stage === st);
    if (xs.length) console.log(`    stage ${st.padEnd(22)}${xs.map((t) => t.ms.toFixed(0)).join(', ')} ms`);
  }
  console.log(`    projections at open         ${prints.length}, ${prints.reduce((a, t) => a + t.ms, 0).toFixed(0)} ms in all`);
  // #5190: the scan's three steps, each its turns from the step before's answer to its own: the most host calls in one
  // turn, and the host calls in all, at CALL_MS each.
  {
    const ledgerTurn = after.find((p) => p.msg?.type === 'file-sets' && p.msg.partial)?.turn ?? 0;
    const readTurn = after.find((p) => p.msg?.type === 'file-sets' && p.msg.atOpen && !p.msg.partial)?.turn ?? 0;
    const passTurn = tdone()?.turn ?? 0;
    for (const [label, lo, hi] of [['ledger read', -Infinity, ledgerTurn], ['file read', ledgerTurn, readTurn], ['hand-edit pass', readTurn, passTurn]] as const) {
      const xs = [...callsIn].filter(([t]) => t > lo && t <= hi).map(([, c]) => c);
      const sum = xs.reduce((a, b) => a + b, 0);
      console.log(`    step ${label.padEnd(15)}${xs.length} turns, most ${Math.max(0, ...xs)} host calls in one (${(Math.max(0, ...xs) * CALL_MS).toFixed(0)} ms), ${sum} in all (${(sum * CALL_MS).toFixed(0)} ms)`);
    }
  }

  // #4882: WHAT EACH DOCS OUTPUT IS IN THE FILE, asked after the open above, as Docs asks it. The answer is worked out from the
  // read at open, so it loads and searches no page; the hand edits, a walk of every drawn layer, follow in their own turns.
  //   · `state/cached`: neither answer loads or searches a page. Mutation: `docsState` reading the file itself, or its
  //     catalog reading it (`readStyleGuideCatalog` with no read) → `state/cached`.
  //   · `state/paced`: no turn of either makes more than TURN_CAP host calls. Mutation: `tick` not handing back → this.
  // The file holds the default brand's whole theme, each read of a variable, a collection or a style a host call, and each
  // object read off one a copy, as Figma's are. Without it the catalog's read cost nothing here, and it was one turn of 24,000.
  //   · `state/theme`: the premise: the theme is there, and one read of it is more than a turn may hold.
  //   · `state/catalog-paced`: nor does the same catalog asked for by itself. Mutation for both: `readCatalog` given no pace.
  //   · `state/not-torn`: two variables changed together between two batches, one already read and one not: the catalog holds
  //     both as they are now. Mutation: the first read taken without a second to check it → `state/not-torn`.
  //   · `state/write-ends`: a write that starts between two batches ends the read: the answer is `busy`, and the state follows
  //     once the write is over. Mutations: `over()` not asked between batches; `docsOwed` never sent → `state/write-ends`.
  //   · `state/catalog-write`: the catalog asked for by itself is still answered. Mutation: the ended read not made again → this.
  //   · `state/deleted`: a variable deleted between two batches is a change, not a failed read. Mutation: a read that throws ends it → this.
  // Measured, not asserted: each answer's host calls.
  {
    // Each usage panel tagged as Prism3 draws it, with a record of what it held, so its layers are walked; the read after it
    // finds them, as an open would. Taken off again below.
    const theme = new FileShim();
    await runApplyTheme(structuredClone((exampleBrands as Record<string, any>).prism3), theme as any);
    let themeReads = 0, readingNow: object | null = null;
    const hostObj = (o: object): any => new Proxy(o, { get(t, k, r) {
      const v = Reflect.get(t, k, r);
      if (typeof k !== 'string') return v;
      themeReads++; readingNow = t;
      if (counting) { calls++; callsIn.set(turnNo, (callsIn.get(turnNo) ?? 0) + 1); }
      return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v;
    } });
    const listOf = (xs: () => object[]) => async (): Promise<any[]> => xs().map(hostObj);
    const hostHad = Object.fromEntries(['variables', 'getLocalTextStylesAsync', 'getLocalEffectStylesAsync', 'getLocalPaintStylesAsync', 'getLocalGridStylesAsync'].map((k) => [k, shim[k]]));
    Object.assign(shim, { variables: { ...hostHad.variables, getLocalVariableCollectionsAsync: listOf(() => theme.collections), getLocalVariablesAsync: listOf(() => theme.vars) },
      getLocalTextStylesAsync: listOf(() => theme.styles.text), getLocalEffectStylesAsync: listOf(() => theme.styles.effect), getLocalPaintStylesAsync: listOf(() => theme.styles.paint), getLocalGridStylesAsync: listOf(() => theme.styles.grid) });
    const tagged = tpages.flatMap((p) => p.children.filter((n) => String(raws.get(n)!.name).endsWith(' usage')).map((n) => ({ raw: raws.get(n)!, set: raws.get(p.children[0])! })));
    const reread = async (): Promise<void> => { const a = posted.length; send({ type: 'file-sets-request' }); for (let i = 0; i < 12000 && !posted.slice(a).some((p) => p.msg?.type === 'file-sets'); i++) await new Promise((res) => realTimeout(res, 5)); };
    for (const { raw, set } of tagged) { raw.setSharedPluginData(NS, 'docPanel', JSON.stringify({ v: 1, def: set.name, set: set.id, state: 'live', id: raw.id })); raw.setSharedPluginData(NS, 'docPanelPrint', '5:another'); }
    await reread();
    const at = posted.length;
    calls = 0; callsIn.clear(); loads = 0; tsearched = 0;
    counting = true;
    Date.now = () => wall() + calls * CALL_MS;   // the open's clock: a host call costs time
    const t0 = wall(), answers = () => posted.slice(at).filter((p) => p.msg?.type === 'docs-state');
    let firstCalls = 0, firstMs = 0;
    send({ type: 'docs-state-request', seq: 1, edits: true });
    for (let i = 0; i < 12000 && answers().length < 2; i++) { await new Promise((res) => realTimeout(res, 5)); if (!firstMs && answers().length) { firstCalls = calls; firstMs = wall() - t0; } }
    counting = false;
    Date.now = wall;
    const [one, two] = answers().map((p) => p.msg), most = Math.max(0, ...callsIn.values());
    ok(!!one?.state && (two?.state?.usage?.edited?.length ?? 0) > 40 && loads === 0 && tsearched === 0, `state/cached: Docs' state is worked out from the open's own read, with no page loaded or searched for its components (${loads} loaded, ${tsearched} searched; ${one?.error ?? 'no error'})`);
    ok(most <= TURN_CAP, `state/paced: no turn of it makes more than ${TURN_CAP} host calls (${most})`);
    console.log(`    Docs' state: ${firstCalls} host calls to the first answer (${firstMs} ms), ${calls} with the hand edits (${wall() - t0} ms, ${two?.state?.usage?.edited?.length} of ${tagged.length} usage panels edited)`);

    // The catalog by itself, on the same clock, with something done between two of its batches when asked.
    const asked = async (msg: object, done: (m: any) => boolean, mid?: () => void): Promise<{ got: any[]; most: number }> => {
      const from = posted.length, reads0 = themeReads, seen = () => posted.slice(from).map((p) => p.msg).filter((m) => m?.type === 'docs-state' || m?.type === 'style-guide-catalog');
      calls = 0; callsIn.clear(); counting = true;
      Date.now = () => wall() + calls * CALL_MS;
      let did = false;
      between = mid ? () => { if (!did && themeReads - reads0 > 6000) { did = true; mid(); } } : null;
      send(msg);
      for (let i = 0; i < 12000 && !seen().some(done); i++) await new Promise((res) => realTimeout(res, 5));
      counting = false; between = null; Date.now = wall;
      return { got: seen(), most: Math.max(0, ...callsIn.values()) };
    };
    const isCatalog = (m: any): boolean => m.type === 'style-guide-catalog';
    const cat0 = await asked({ type: 'style-guide-catalog-request' }, isCatalog);
    const items = (m: any): Map<string, string> => new Map((m?.catalog.collections ?? []).flatMap((c: any) => c.items.map((i: any) => [i.name, i.value])));
    ok(theme.vars.length > 1900 && themeReads > 2 * TURN_CAP && items(cat0.got[0]).size > 800, `state/theme: the file holds the default brand's whole theme (${theme.vars.length} variables, ${items(cat0.got[0]).size} listed, ${themeReads} reads of it so far)`);
    ok(cat0.most <= TURN_CAP, `state/catalog-paced: no turn of the catalog asked for by itself makes more than ${TURN_CAP} host calls (${cat0.most}, ${calls} in all)`);
    // The first and the last variable the catalog lists by a value of its own, set together between two batches.
    const plain = theme.vars.filter((v) => (v.resolvedType === 'FLOAT' || v.resolvedType === 'COLOR') && Object.values(v.valuesByMode).every((x: any) => typeof x === 'number' || typeof x?.r === 'number') && items(cat0.got[0]).has(v.name));
    const [first, last] = [plain[0], plain.at(-1)!], had = [first, last].map((v) => ({ ...v.valuesByMode }));
    const setBoth = (to: (i: number) => Record<string, unknown>): void => { [first, last].forEach((v, i) => { v.valuesByMode = to(i); }); };
    let midAt = -1;
    const moved = await asked({ type: 'style-guide-catalog-request' }, isCatalog, () => { midAt = theme.vars.indexOf(readingNow); setBoth((i) => Object.fromEntries(Object.keys(had[i]).map((m) => [m, typeof had[i][m] === 'number' ? 0.77 : { r: 0.2, g: 0.4, b: 0.6, a: 1 }]))); });
    const still = await asked({ type: 'style-guide-catalog-request' }, isCatalog);
    const pick = (r: { got: any[] }): string[] => [first, last].map((v) => items(r.got[0]).get(v.name) ?? '—');
    ok(midAt > theme.vars.indexOf(first) && midAt < theme.vars.indexOf(last) && pick(still).every((x, i) => x !== pick(cat0)[i]) && JSON.stringify(moved.got[0]) === JSON.stringify(still.got[0]),
      `state/not-torn: two variables changed between two batches are both read as they are now (${first.name}, ${last.name}: ${pick(cat0).join(', ')} → ${pick(moved).join(', ')}; variables ${theme.vars.indexOf(first)} and ${theme.vars.indexOf(last)}, changed after ${midAt})`);
    setBoth((i) => had[i]);
    const cleanFrom = posted.length, cleaned = (): number => posted.slice(cleanFrom).filter((p) => p.msg?.type === 'style-guide-cleanup-result').length;
    const cut = await asked({ type: 'docs-state-request', seq: 2 }, (m) => m.type === 'docs-state' && !!m.state, () => { (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'style-guide-cleanup', ids: [], untouched: [] }); });
    ok(cut.got.length === 2 && cut.got[0].busy === true && cut.got[0].state === null && cut.got.every((m) => m.seq === 2),
      `state/write-ends: a write starting between two batches ends the read, and the state follows once it is over (${cut.got.map((m) => (m.busy ? 'busy' : m.error ?? 'state')).join(', ')})`);
    const cutCat = await asked({ type: 'style-guide-catalog-request' }, isCatalog, () => { (shim.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'style-guide-cleanup', ids: [], untouched: [] }); });
    ok(cutCat.got.length === 1 && !cutCat.got[0].error && JSON.stringify(cutCat.got[0]) === JSON.stringify(cat0.got[0]),
      `state/catalog-write: a write starting between two batches of the catalog asked for by itself: it is still answered whole (${cutCat.got[0]?.error ?? 'no error'})`);
    // That clean-up reads the theme too: over first, so what is read next is this request's.
    for (let i = 0; i < 12000 && cleaned() < 2; i++) await new Promise((res) => realTimeout(res, 5));
    let goneAt = -1; const goneName = last.name, goneIndex = theme.vars.indexOf(last);
    const gone = await asked({ type: 'style-guide-catalog-request' }, isCatalog, () => { goneAt = theme.vars.indexOf(readingNow); last.remove(); });
    ok(cleaned() === 2 && goneAt >= 0 && goneAt < goneIndex && !gone.got[0].error && items(gone.got[0]).size > 800 && !items(gone.got[0]).has(goneName),
      `state/deleted: a variable deleted between two batches, before it is read: the catalog is answered without it (${gone.got[0]?.error ?? 'no error'}; deleted after ${goneAt})`);
    Object.assign(shim, hostHad);
    for (const { raw } of tagged) { raw.setSharedPluginData(NS, 'docPanel', ''); raw.setSharedPluginData(NS, 'docPanelPrint', ''); }
    await reread();
  }

  // #3313: THE UPDATE CHECK ON THE TEMPLATE, after the open above, every set the template holds ticked. On `main` it made
  // 2.6M host calls: every member read again, and every component's name read once per set (`fileBlockers`).
  //   · `check/calls`: the check makes at most `CHECK_CAP` host calls. Mutations, each → `check/calls`: `fileBlockers`
  //     reading every component's name per set again; the check not given the pass's reads (`keptView` dropped); the
  //     pass's own variables print removed (#3364: its reads are then refused, as on the first check after an open).
  //   · `check/same`: the check's answer is the same, whole, whether it lays its plans against the pass's reads, against
  //     them a second time, or against a fresh read of every set.
  //   · `check/views`: every set the pass read is kept, and each kept read, as the check hands it on (`freshView`), is a
  //     fresh read of the set field for field. Mutation: a kept view handed on without its `drawn` read again →
  //     `check/views` (the stand-in's one glyph past its frame goes unreported).
  //   · `check/drops`: a hand edit made after the pass, heard as Figma's `documentchange`, is in the check's answer: the
  //     edited set is read again. Mutation: the listener's drop removed → `check/drops`.
  // Measured, not asserted: the check's host calls on a fresh read of every set.
  // #3055: 900,000 → 950,000. Steps and StepItem, landing with Popover, took the template to 66 sets, and the check grew
  // with them to 905,404 calls (882,494 at 64 sets), linear in the members it reads. With Skeleton (#4109) the template
  // holds 67 sets and the check 913,510 calls, so 900,000 fails on the merged tree and 950,000 holds. The regressions
  // this cap exists for stay far above it: the fresh read of every set measures 2.10M, and `main` before #3313 made 2.6M.
  // #4007: 950,000 since Menu, Menu.Item and Menu.Group took the template to 66 sets (904,870 measured; 900,000 held 63). The
  // mutations above still land at 2.1M and more, so the cap keeps its margin over them.
  // Steps merged onto Menu: 70 sets, 946,063 calls (fresh read 2,144,328). 950,000 still holds, with about 4,000 to spare,
  // so the next set added will likely need to raise it.
  // Steps merged onto Tooltip (#4009): 950,000 → 1,000,000. 71 sets, 956,255 calls (fresh read 2,155,572), so 950,000
  // fails on the merged tree. 1,000,000 leaves about 44,000, some five sets at about 8,000 calls a set, and the
  // regressions this cap exists for still land at 2.1M and more.
  // ToggleButton and ToggleIconButton merged onto Avatar, Menu, Steps and Tooltip (#4112, #4353): 1,000,000 → 1,100,000.
  // 74 sets and 180 more members, 1,026,617 calls (fresh read 2,265,152), so 1,000,000 fails on the merged tree.
  // 1,100,000 leaves about 73,000, and the regressions this cap exists for still land at 2.2M and more.
  // Textarea's `footer` axis (#5424, owner decision of 2026-12-15): 1,100,000 → 1,200,000. Its set grows from 84 members
  // to 336, and the check to 1,120,017 calls (fresh read 2,537,830), so 1,100,000 fails on this tree. 1,200,000 leaves about
  // 80,000, and the regressions this cap exists for still land at 2.5M.
  // Title (#2456): 1,200,000 → 1,300,000. 76 sets and 28 more members, 1,208,483 calls (1,192,095 without it; fresh read
  // 2,767,029), so 1,200,000 fails on this tree. 1,300,000 leaves about 91,000, and the regressions this cap exists for
  // still land at 2.7M.
  // #6123: 1,300,000 → 350,000. The check asks each component its type once, not once per set, and takes how a member draws
  // from the read it holds: 229,830 calls (1,229,389 before; fresh read 1,831,559, from 2,836,438). Either one put back
  // passes 350,000. The room is about 120,000, some forty sets at about 3,000 calls a set.
  const CHECK_CAP = 350_000;
  const checkOf = async (): Promise<{ msg: any; calls: number; progress: { msg: any; turn: number; i: number }[]; answerAt: number }> => {
    const at = posted.length;
    calls = 0; callsIn.clear();
    counting = true;
    send({ type: 'update-check-request', defs: tdefs.map((d) => d.id), input: tbrand });
    const got = () => posted.slice(at).find((p) => p.msg?.type === 'update-check');
    for (let i = 0; i < 24000 && !got(); i++) await new Promise((res) => realTimeout(res, 5));
    counting = false;
    const after = posted.slice(at);
    const progress = after.flatMap((p, i) => (p.msg?.type === 'update-check-progress' ? [{ msg: p.msg, turn: p.turn ?? -1, i }] : []));
    return { msg: got()?.msg ?? null, calls, progress, answerAt: after.findIndex((p) => p.msg?.type === 'update-check') };
  };
  const kept = await checkOf();
  const again = await checkOf();
  const tsets = tdefs.filter((d) => !d.figmaProperties!.emitAsComponents).map((d) => ({ id: d.id, set: tpages.find((p) => p.name === d.id)!.children[0] }));
  const noVars = new Map();
  const viewWrong: string[] = [];
  let keptN = 0;
  for (const { id, set } of tsets) {
    const kv = keptView(raws.get(set)!.id);
    if (!kv) continue;
    keptN++;
    if (JSON.stringify(await freshView(kv, set, noVars)) !== JSON.stringify(await readSetView(set, undefined, noVars))) viewWrong.push(id);
  }
  ok(keptN === tsets.length && viewWrong.length === 0,
    `check/views: the pass's read of each of the ${tsets.length} sets is kept, and as the check hands it on is the set's fresh read, field for field (${keptN} kept${viewWrong.length ? `; differ: ${viewWrong.slice(0, 5).join(', ')}` : ''})`);
  // A hand edit after the pass, on a set the stand-in left unedited, heard as Figma reports it.
  const touched = tdefs[unedited[1]].id;
  const tset = tpages.find((p) => p.name === touched)!.children[0];
  const tmember = raws.get(tset)!.children[0];
  raws.get(tmember)!.opacity = 0.25;
  for (const fn of listeners.documentchange ?? []) fn({ documentChanges: [{ type: 'PROPERTY_CHANGE', node: tmember, properties: ['opacity'] }] });
  const edited2 = await checkOf();
  dropViews();
  const fresh = await checkOf();
  // #6790: the check that read every set kept them, so the next one, a tick's, reads none. Mutation: `beginView` keeping nothing.
  const next = await checkOf();
  const text = (m: any): string => JSON.stringify(m);
  ok(!!kept.msg && !kept.msg.error && kept.msg.sets.length > 0 && kept.calls <= CHECK_CAP,
    `check/calls: the Update check over the template's ${kept.msg?.sets?.length ?? 0} sets makes at most ${CHECK_CAP} host calls (${kept.calls}; on a fresh read of every set, ${fresh.calls})`);
  ok(next.calls <= CHECK_CAP && text(next.msg) === text(fresh.msg), `check/kept by a check (#6790): after a check that read every set, the next makes at most ${CHECK_CAP} host calls, with the same answer (${next.calls}, after ${fresh.calls})`);
  const others = (m: any): string => text({ ...m, previewHash: '', sets: (m?.sets ?? []).filter((x: any) => x.def !== touched) });
  ok(!!kept.msg && text(kept.msg) === text(again.msg) && others(edited2.msg) === others(fresh.msg) && others(kept.msg) === others(fresh.msg),
    `check/same: the check's answer is the same over the pass's reads, over them again, and over a fresh read of every set (hash ${kept.msg?.previewHash}, ${again.msg?.previewHash}; the unedited sets ${others(kept.msg) === others(fresh.msg) ? 'match' : 'differ'})`);
  const setIn = (m: any): string => text((m?.sets ?? []).find((x: any) => x.def === touched));
  ok(!!edited2.msg && text(edited2.msg) === text(fresh.msg) && setIn(edited2.msg) !== setIn(kept.msg),
    `check/drops: a hand edit to ${touched} after the pass is in the next check's answer, as a fresh read gives it (${setIn(edited2.msg) === setIn(kept.msg) ? 'the edit is missing' : 'the edit is there'}; ${text(edited2.msg) === text(fresh.msg) ? 'same as fresh' : 'differs from fresh'})`);
  // #3302 Q3302.1–.3 A, Q3302.4 A: the check says how far it has got, for the dialog's foot and rows.
  //   · `check/progress`: once every set is found it posts done 0 of N, then one reading per set, done 1 to N in order,
  //     each naming the set just checked and the one checked next, each in a turn of its own, all before the answer.
  //     The sets are checked nested first since #3343 (`nestedFirst`), so the readings come in that order, not the
  //     targets' own; the premise holds that the two orders differ here, so the reading order is really exercised.
  //     Mutations, each → `check/progress`: the first reading (done 0) dropped; the hand-back after each set dropped;
  //     the loop walking the targets' own order again.
  // Measured: how many sets' lines the answer changed from the reading (the sets' moves are worked out at the end).
  {
    const pr = kept.progress;
    const N = tdefs.length;
    const dones = pr.map((p) => p.msg.done);
    const names = pr.slice(1).map((p) => p.msg.set?.def ?? null);
    const nexts = pr.map((p) => p.msg.next);
    const targets: UpdateTarget[] = tdefs.map((d) => ({ def: d.id, plans: plansOf.get(d.id)!, ...(d.figmaProperties!.emitAsComponents ? { single: true } : {}) }));
    const want = nestedFirst(targets).map((t) => t.def);
    const asked = tdefs.map((d) => d.id);
    ok(want.length === N && [...want].sort().join() === [...asked].sort().join() && want.join() !== asked.join(),
      `check/progress premise: the nested-first order holds all ${N} sets and differs from the targets' own (first at index ${want.findIndex((x, i) => x !== asked[i])})`);
    const turns = pr.map((p) => p.turn);
    const ordered = JSON.stringify(dones) === JSON.stringify(Array.from({ length: N + 1 }, (_, i) => i)) && pr.every((p) => p.msg.total === N);
    const named = JSON.stringify(names) === JSON.stringify(want) && JSON.stringify(nexts) === JSON.stringify([...want, null]);
    const paced = turns.every((t, i) => i === 0 || t > turns[i - 1]);
    const before = pr.every((p) => p.i < kept.answerAt);
    ok(ordered && named && paced && before,
      `check/progress: the check posts done 0 of ${N} once every set is found, then each set as it is checked, nested first, naming it and the next, each in its own turn, before the answer (${pr.length} readings; in order ${ordered}, named ${named}, a turn each ${paced}, before the answer ${before})`);
    const finals = new Map((kept.msg?.sets ?? []).map((x: any) => [x.def, JSON.stringify(x)]));
    const moved = pr.slice(1).filter((p) => p.msg.set && finals.get(p.msg.set.def) !== JSON.stringify(p.msg.set)).length;
    console.log(`    the answer changed ${moved} of ${N} sets' lines from their readings`);
  }
  console.log(`    the check's host calls: ${kept.calls} over the pass's reads, ${fresh.calls} reading every set`);
  //   · `check/progress refused`: a def the engine can't plan counts as checked from the start, so the count still
  //     reaches N: done 1 of N, then 2 to N, and the answer names it refused. Here one def's `anatomy` throws on read,
  //     so planning it fails, and it is put back after. Mutation: `done: refused.length + p.done` → `done: p.done`.
  {
    const bad = tdefs.find((d) => !d.figmaProperties!.emitAsComponents)!;
    const desc = Object.getOwnPropertyDescriptor(bad, 'anatomy')!;
    Object.defineProperty(bad, 'anatomy', { get() { throw new Error('a stand-in def the engine cannot plan'); }, configurable: true, enumerable: true });
    let r: Awaited<ReturnType<typeof checkOf>>;
    try { r = await checkOf(); } finally { Object.defineProperty(bad, 'anatomy', desc); }
    const N = tdefs.length;
    const dones = r.progress.map((p) => p.msg.done);
    const counts = JSON.stringify(dones) === JSON.stringify(Array.from({ length: N }, (_, i) => i + 1)) && r.progress.every((p) => p.msg.total === N);
    const named = (r.msg?.refused ?? []).some((x: any) => x.def === bad.id);
    ok(counts && named,
      `check/progress refused: with ${bad.id} refused by the engine, the count starts at 1 of ${N} and reaches ${N} of ${N}, and the answer names it refused (done ${JSON.stringify(dones.length > 4 ? [...dones.slice(0, 2), '…', ...dones.slice(-2)] : dones)}; named ${named})`);
  }

  // #3348: A WRITE DROPS EVERY KEPT VIEW, as it starts and as it ends (`guarded`): a write moves members with no change
  // the views hear in time. Each set's read is kept again here, then a write runs: one the guard brackets (an update of
  // a def this build doesn't know, refused inside the run). The sink's first post lands inside the run.
  //   · `check/write start`: no view is kept inside the run. Mutation: `guarded`'s drop at the start removed.
  //   · `check/write end`: a view kept inside the run is gone after it. Mutation: `guarded`'s drop at the end removed.
  for (const { set } of tsets) keepView(await readSetView(set, undefined, noVars), viewEpoch());
  const keptBefore = keptCount();
  const inRun = await readSetView(tsets[0].set, undefined, noVars);
  let during: number | null = null;
  const probe = (): void => { if (during !== null) return; during = keptCount(); keepView(inRun, viewEpoch()); };
  await ACTIONS.updateComponents(['no-such-def'], 'no-such-hash', {}, tbrand, { post: probe, data: probe });
  ok(keptBefore === tsets.length && during === 0, `check/write start: a write drops every kept view as it starts (${keptBefore} kept before it, ${during} inside it)`);
  ok(during !== null && keptCount() === 0, `check/write end: a view kept while a write runs is dropped as it ends (${keptCount()} kept after it)`);

  // #3364: A VARIABLE'S VALUE EDITED BETWEEN TWO CHECKS, through `main.ts`'s own check. Figma hears no document change for
  // a value edited in the Variables panel, yet a member bound to it re-resolves. The stand-in gains one float variable,
  // and every set's read is kept under the file's print, as the pass keeps it. A first check reuses them; then the
  // variable's value is edited, and a member of an unedited set re-resolves (its opacity, which a variable can bind),
  // with no `documentchange` sent. The second check must be a fresh read's answer, whole.
  //   · `check/values`. Mutation: `checkSets` not printing the variables as the check starts (`under` a no-op) →
  //     `check/values` (the second check lays its plans against the stale read).
  standVars.push({ id: 'V:3364', name: 'stand/opacity', resolvedType: 'FLOAT', valuesByMode: { 'm:0': 1 } });
  notePrint(await variablesPrint(shim as never));
  for (const { set } of tsets) keepView(await readSetView(set, undefined, noVars), viewEpoch());
  const vKept = keptCount();
  const vFirst = await checkOf();
  const vDef = tdefs[unedited[2]].id;
  const vMember = raws.get(tpages.find((p) => p.name === vDef)!.children[0])!.children[0];
  standVars[0].valuesByMode = { 'm:0': 0.5 };
  raws.get(vMember)!.opacity = 0.5;
  const vSecond = await checkOf();
  dropViews();
  const vFresh = await checkOf();
  const vSet = (m: any): string => text((m?.sets ?? []).find((x: any) => x.def === vDef));
  ok(vKept === tsets.length && !!vSecond.msg && vSet(vFirst.msg) !== vSet(vFresh.msg) && text(vSecond.msg) === text(vFresh.msg),
    `check/values: a variable's value edited between two checks, with no document change, is in the second check's answer, as a fresh read gives it (${vKept} kept; ${vDef} ${vSet(vFirst.msg) === vSet(vFresh.msg) ? 'did not move' : 'moved'}; second ${text(vSecond.msg) === text(vFresh.msg) ? 'same as fresh' : 'differs from fresh'})`);
  standVars.length = 0;
  // #3354: THE CHECK PROJECTS ITS TARGETS A MEMBER AT A TIME. `checkSets` projects every target's plans (`updateTargets`)
  // before its paced read starts. It handed the thread back between sets, but never inside one, so a set's whole
  // projection ran in one turn: Button's 576 members, the template's whole projection 766 ms in Node (#3313). Run here on
  // the test's clock (the wall clock, plus `TICK_MS` per reading of it), so a set long enough to cross `PACE_MS` crosses
  // it on any machine. Turns are the test's own (`turnNo`); `main.ts` says only which target it finished (`target`).
  //   · `check/target-paced`: each set of `LONG` members or more is projected across turns: at least two turns pass
  //     between the target before it (or the request) and its own end. Without the fix at most one does: the hand-back
  //     between sets. `LONG` is two `PACE_MS` (50 ms) of the test's clock at one reading per member (`TICK_MS`), so the
  //     pacer hands back twice inside such a set whatever is left over from the set before; a set just over `BIG` may
  //     cross `PACE_MS` once. Mutation: the projection's per-member tick dropped (`figmaAnatomySet` in one go again) →
  //     `check/target-paced`.
  {
    const LONG = 400;
    const bigs = tdefs.filter((d) => membersOf.get(d.id)! >= LONG && !d.figmaProperties!.emitAsComponents).map((d) => d.id);
    const wall2 = Date.now;
    let reads2 = 0;
    Date.now = () => wall2() + (++reads2) * TICK_MS;
    const mark = tlog.length;
    const sentTurn = turnNo;
    let r: Awaited<ReturnType<typeof checkOf>>;
    try { r = await checkOf(); } finally { Date.now = wall2; }
    const ends = tlog.slice(mark).filter((t) => t.stage === 'target');
    const spans = bigs.map((id) => {
      const i = ends.findIndex((t) => t.def === id);
      return { id, span: i < 0 ? -1 : ends[i].turn - (i === 0 ? sentTurn : ends[i - 1].turn) };
    });
    ok(!!r.msg && ends.length === tdefs.length && ['button', 'button-destructive', 'button-neutral'].every((id) => bigs.includes(id)) && spans.every((x) => x.span >= 2),
      `check/target-paced: the Update check projects each set of ${LONG} members or more across turns, never in one (${spans.map((x) => `${x.id} ${x.span < 0 ? 'not projected' : `${x.span} turns`}`).join(', ')}; ${ends.length} of ${tdefs.length} targets)`);
  }
}

// #5713: THE READ-BACK AT OPEN over an applied theme. Expected text and rows are literals.
{
  const SEED_CALLS = 40;   // 34 measured on the two-brand example: the two lists, and two plugin-data reads per collection
  const f = new FileShim();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await runApplyTheme(structuredClone((exampleBrands as Record<string, any>).prism3), f as any);
  const lists = { collections: 0, vars: 0 };
  const hostVars = shim.variables;
  shim.variables = {
    getLocalVariableCollectionsAsync: () => { lists.collections++; return f.getLocalVariableCollectionsAsync(); },
    getLocalVariablesAsync: () => { lists.vars++; return f.getLocalVariablesAsync(); },
  };
  const seed = async () => {
    lists.collections = 0; lists.vars = 0;
    const before = f.calls;
    let msg: any; let data: any;
    const at = performance.now();
    await ACTIONS.seedFromFile({ post: (m) => { msg = m; }, data: (d) => { data = d.readback; } });
    return { msg, data, calls: f.calls - before, lists: `${lists.collections}/${lists.vars}`, ms: performance.now() - at };
  };
  try {
    const whole = await seed();
    f.vars = f.vars.filter((v) => v.name !== 'pds3/core/dimension/28' && v.name !== 'pds3/core/font/weight/700' && v.name !== 'pds3/motion/duration-ms/200');
    const broken = await seed();
    ok(whole.msg?.present === true && whole.msg.ok === true && whole.msg.failed === 0 && whole.data?.ok === true,
      `open/links premise (#5713): the file as applied reads back clean (${whole.msg?.summary})`);
    ok(broken.msg?.ok === false && broken.msg.failed === 3 && broken.msg.summary.includes(' — FAILED: sizeAliasesResolve, fontAliasesResolve, motionAliasesResolve')
      && broken.data?.details?.sizeDanglingAliases?.includes('pds3/size/xs/height @Default -> a variable not in this file')
      && broken.data?.details?.fontDanglingAliases?.includes('pds3/brand/core/font/weight-role/max @prism3 -> a variable not in this file')
      && broken.data?.details?.motionDanglingAliases?.includes('pds3/motion/duration/normal @Default -> a variable not in this file'),
      `open/links (#5713, #5736): a deleted size step, font weight and motion step fail the read-back at open, each named (${broken.msg?.failed} failed; ${broken.msg?.summary})`);
    ok([whole, broken].every((r) => r.lists === '1/1' && r.calls <= SEED_CALLS),
      `open/links-calls (#5713): the read-back asks for the collections once and the variables once, in at most ${SEED_CALLS} host calls (lists ${whole.lists} and ${broken.lists}, calls ${whole.calls} and ${broken.calls})`);
    console.log(`    the read-back at open: ${whole.ms.toFixed(1)} ms whole, ${broken.ms.toFixed(1)} ms with broken links, ${f.vars.length} variables`);
  } finally { shim.variables = hostVars; }
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
