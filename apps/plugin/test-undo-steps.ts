/**
 * A PERSON'S NEXT EDIT IS ITS OWN UNDO STEP (#6717), through the real `main.ts` over a file with an undo history.
 *
 *   npx tsx apps/plugin/test-undo-steps.ts
 *
 * THE FAULT, seen live in 3 of 3 runs: after a write a person dragged one layer and pressed Cmd+Z once, and the whole
 * write went back with the layer. Each arm makes Prism3 write, drags a layer as a person does, and undoes once: only the
 * drag may go back. A second undo then takes back the whole write.
 *
 * THE FILE is `undo-shim.ts`'s history over three hosts: the variables of `file-shim.ts` (Apply Theme), `docs-shim.ts` (style
 * guides) and `component-shim.ts` (a build). Real timers, since when the step closes is the subject.
 *
 * INDEPENDENCE (docs/34): what an undo took back is read off the history and the file, never from the plugin. The waits
 * are typed here, not read from `undo-step.ts`.
 *
 *   · `flush` closing only a step that is waiting → `closed mid-run`;
 *   · the `held()` check dropped from an end → `late end: …`;
 *   · a run's step closed only when it doesn't throw → `threw out`;
 *   · the stored result of an agent's write left open (`onStored`) → `agent build: … and the agent's result stays`;
 *   · a failed build no longer recording the other sets → `failed build: …`;
 *   · the `run-code` arm run on the agent arm's undone file → `premise: run-code: there is a run to undo`;
 *   · the heartbeat's timer no longer matched → `premise: the agent link's heartbeat is the timer held`.
 *
 * EVERY PLUGIN HERE SHARES THE GLOBAL `figma`, so one still running when the next arm opens writes to that arm's file
 * (#7069). Each arm ends with its own plugin idle.
 *
 * On `main` before #6717 these fail: every arm named `… : one undo takes back the person's edit alone`.
 * Mutations, each failing by name:
 *   · `undo.end()` dropped from `guarded` → `finished`, `stopped`, `threw`, `refused`, `agent`;
 *   · the step closed as `guarded` ends, with no wait (`CLOSE_MS` 0) → `history: the second takes back the whole run …`;
 *   · a run's start no longer canceling the wait → `back to back: … still one step`;
 *   · `undo.wrote()` dropped from a record's write → that record's arm;
 *   · `moved` doing nothing (#7256) → `#7256 preview`;
 *   · `row` writing a late row at once (#7256) → every `#7256 row …` arm; `drain` dropped from `start` → `#7256 next
 *     write`, and from `flush` → `#7256 close`;
 *   · `undo.end()` dropped where a build lets go of the file → `build: … while Figma settles`;
 *   · the quiet re-record left after the settle probe → `build: … the re-record with it`.
 */
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { componentDefs, figmaAnatomySet, planBoundVars, planPaintVars, planTextStyles, planEffectStyles } from '@prism3/engine/components';
import { FileShim } from './file-shim';
import { UndoShim } from './undo-shim';
import { DocsHost } from './docs-shim';
import { makeShim, type Node } from './component-shim';
import { envelope, sendSnippet } from './agent-snippets';
import { materializeForBrand } from './src/brand-def';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { createUndoStep } from './src/undo-step';
import { MAILBOX } from './src/agent-protocol';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = JSON.stringify;
const g = globalThis as Record<string, unknown>;
g.__html__ = ''; g.PRISM3_BUILD = '2026-12-27T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Long enough for a step to have closed. Typed here. */
const CLOSED = 600;
/** How soon the panel answers a result. */
const SOON = 40;
const until = async (f: () => boolean, ms = 60_000): Promise<void> => { const t = Date.now(); while (!f()) { if (Date.now() - t > ms) throw new Error('premise: the plugin never answered'); await wait(2); } };

/** THE LINK'S HEARTBEAT IS HELD (#7069). It rewrites `link` on a timer, and a beat that lands between a run's step closing
 *  and the drag is taken back with the drag, which only happens when a loaded machine makes an arm that long. No arm here is
 *  about the heartbeat, so its timer is never set. */
let heldBeats = 0;
const timer = globalThis.setTimeout;
g.setTimeout = (f: () => void, ms?: number): unknown => (ms === MAILBOX.beatMs && f.name === 'beat' ? void heldBeats++ : timer(f, ms));

let launches = 0;
type Msg = { type: string; [k: string]: any };
/** The plugin opened on `host`, with what every host needs and a layer a person can drag. */
const open = async (undo: UndoShim, host: Record<string, any>) => {
  const posted: Msg[] = [], on: Record<string, () => void> = {}, layer = { x: 0 };
  const ui = { postMessage: (m: Msg) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined, getPosition: () => ({ windowSpace: { x: 1, y: 1 }, canvasSpace: { x: 1, y: 1 } }) };
  Object.assign(host, {
    showUI: () => undefined, ui, notify: () => ({ cancel: () => undefined }),
    clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined, deleteAsync: async () => undefined, keysAsync: async () => [] },
    on: (e: string, f: () => void) => { on[e] = f; }, commitUndo: () => undo.commitUndo(), triggerUndo: () => { undo.undo(); },
  });
  g.figma = host;
  const main = await import(`./src/main?launch=${++launches}`) as typeof import('./src/main');
  const send = (m: unknown): void => ui.onmessage!(m);
  const answer = async (m: unknown, type: string): Promise<Msg> => { posted.length = 0; send(m); await until(() => posted.some((x) => x.type === type)); return posted.find((x) => x.type === type)!; };
  const drag = (): void => { const was = layer.x; layer.x = was + 10; undo.edit('drag', () => { layer.x = was; }); };
  /** The person's edit, then one undo: it takes back the edit alone. */
  const alone = (arm: string): void => {
    drag();
    const took = undo.undo();
    ok(J(took) === '["drag"]', `#6717 ${arm}: one undo takes back the person's edit alone (${took.length} changes: ${took.slice(0, 3).join(', ')})`);
  };
  return { main, posted, on, send, answer, drag, alone };
};

/* ── Apply Theme, the records and the agent link, over a file of variables ────────────────────────────────────────── */
const brands = Object.values(exampleBrands as Record<string, BrandInput>);
const [A, B] = brands;
const themeWorld = async () => {
  const undo = new UndoShim(), file = new FileShim(), data = new Map<string, string>();
  const hooks = { failAt: Infinity, writes: 0, midway: null as null | (() => Promise<void>) };
  const f = file as any;
  const makeCol = f.createVariableCollection.bind(file), makeVar = f.createVariable.bind(file);
  f.createVariableCollection = (...a: unknown[]) => { const c = makeCol(...a); undo.change('collection', () => { if (!c.removed) c.remove(); }); return c; };
  f.createVariable = (...a: unknown[]) => {
    const v = makeVar(...a), set = v.setValueForMode.bind(v);
    undo.change('variable', () => { if (!v.removed) v.remove(); });
    v.setValueForMode = (m: string, x: unknown) => {
      if (++hooks.writes === hooks.failAt) throw new Error('the host refused a write');
      const was = v.valuesByMode[m];
      set(m, x);
      undo.change('value', () => { if (was === undefined) delete v.valuesByMode[m]; else v.valuesByMode[m] = was; });
    };
    return v;
  };
  const host: Record<string, any> = {
    variables: file, currentPage: { name: 'Page 1', children: [], selection: [] }, currentUser: { name: 'Someone here' },
    loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }), getNodeByIdAsync: async () => null,
    root: { name: 'undo file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], findAll: () => [], findOne: () => null, getPluginData: () => '', setPluginData: () => undefined, ...undo.shared(data) },
  };
  for (const k of ['getLocalEffectStylesAsync', 'getLocalPaintStylesAsync', 'getLocalGridStylesAsync', 'getLocalTextStylesAsync', 'createEffectStyle', 'createPaintStyle', 'createGridStyle', 'createTextStyle', 'loadFontAsync', 'listAvailableFontsAsync'])
    host[k] = (...a: unknown[]) => f[k](...a);
  // A stage between two of the run's writes, to hold it open.
  host.createEffectStyle = () => f.createEffectStyle();
  host.getLocalEffectStylesAsync = async () => { await hooks.midway?.(); return f.getLocalEffectStylesAsync(); };
  const p = await open(undo, host);
  const values = (): string => J(f.vars.map((v: any) => [v.name, v.valuesByMode]));
  const theme = (input: BrandInput) => p.answer({ type: 'apply-theme', input }, 'apply-result');
  return { undo, data, hooks, values, theme, ...p };
};

log('\nApply Theme');
{
  const w = await themeWorld();
  const none = w.values();
  await w.theme(A); await wait(CLOSED);
  const withA = w.values();
  await w.theme(B); await wait(CLOSED);
  const withB = w.values();
  ok(none === '[]' && withA !== none && withB !== withA, 'premise: two brands were written, and each changed the file');
  w.alone('finished');
  ok(w.values() === withB, '#6717 finished: and the brand just written stays');
  w.undo.undo();
  ok(w.values() === withA, '#6717 finished: the second takes back the whole run, to the brand before');
  w.undo.undo();
  ok(w.values() === none, '#6717 finished: and the third the run before that');

  // The panel answers a result with the run's History row: the run's own last write.
  await w.theme(A); await wait(SOON);
  const RUN = { op: 'apply', kind: 'ok', verdict: 'applied', at: '2026-12-27T09:00:00.000Z', took: null, agent: false, summary: null, lines: [], causes: [], steps: [], publish: null, failed: 0 };
  w.send({ type: 'history-keep', run: RUN }); await wait(CLOSED);
  const history = (): boolean => w.data.has('prism3/run-history');
  ok(history(), 'premise: the History row was written after the result');
  w.alone('history');
  ok(history(), '#6717 history: and the row stays');
  w.undo.undo();
  ok(w.values() === none && !history(), "#6717 history: the second takes back the whole run, its History row with it");

}

{
  // #7256: a write that has no row (or no panel to send it) doesn't hold a later one past the panel's next preview.
  const w = await themeWorld();
  await w.theme(A); await wait(CLOSED);
  await w.answer({ type: 'prune', confirm: false }, 'prune-result'); await wait(CLOSED);
  w.send({ type: 'history-keep', run: { op: 'prune', kind: 'ok', verdict: 'previewed', at: '2026-12-27T11:00:00.000Z', took: null, agent: false, summary: null, lines: [], causes: [], steps: [], publish: null, failed: 0 } });
  await wait(CLOSED);
  ok(w.data.has('prism3/run-history'), '#7256 preview: after a preview, a row is written as it comes');
}

/* #7256: A ROW THAT COMES AFTER ITS RUN'S STEP HAS CLOSED, and a person's edit made while it is on its way. */
const ROW = { op: 'apply', kind: 'ok', verdict: 'applied', at: '2026-12-27T10:00:00.000Z', took: null, agent: false, summary: null, lines: [], causes: [], steps: [], publish: null, failed: 0 };
/** [when the row arrives (null: never), when the person edits], in ms after the result. */
for (const [rowAt, editAt] of [[800, 500], [2500, 500], [2500, 1500], [null, 4000]] as const) {
  const w = await themeWorld(), arm = `#7256 row ${rowAt ?? 'never'}, edit ${editAt}`;
  const none = w.values();
  await w.theme(A); await wait(editAt);
  w.drag();
  if (rowAt !== null) await wait(rowAt - editAt);
  if (rowAt !== null) w.send({ type: 'history-keep', run: ROW });
  await wait(CLOSED);
  const took = w.undo.undo();
  ok(J(took) === '["drag"]', `${arm}: one undo takes back the person's edit alone (${took.length} changes: ${took.slice(0, 3).join(', ')})`);
  ok(w.values() !== none, `${arm}: and the run stays`);
  w.undo.undo();
  ok(w.values() === none && !w.data.has('prism3/run-history'), `${arm}: the second takes back the whole run, with no step for the row`);
}
for (const how of ['next write', 'close'] as const) {
  const w = await themeWorld(), history = (): string => w.data.get('prism3/run-history') ?? '';
  await w.theme(A); await wait(CLOSED);
  w.send({ type: 'history-keep', run: ROW }); await wait(CLOSED);
  ok(!history(), `#7256 ${how}: a late row is held, not written`);
  if (how === 'close') { w.on.close(); ok(history().includes(ROW.at), '#7256 close: the plugin writes it as it closes'); continue; }
  const withA = w.values();
  await w.theme(B); await wait(CLOSED);
  ok(history().includes(ROW.at), '#7256 next write: the next write puts it in the file');
  w.undo.undo();
  ok(w.values() === withA && !history(), '#7256 next write: inside that write\'s own step');
}

{
  const w = await themeWorld();
  await w.theme(A); await wait(CLOSED);
  const withA = w.values();
  w.hooks.failAt = w.hooks.writes + 40;
  const r = await w.theme(B); await wait(CLOSED);
  ok(r.ok === false && w.values() !== withA, `premise: the host stopped the run partway, with some of it written (${r.headline})`);
  w.alone('threw');
  w.undo.undo();
  ok(w.values() === withA, '#6717 threw: the second takes back what the run wrote');
}

{
  // The second run starts inside the first one's wait, and writes on both sides of it.
  const w = await themeWorld();
  await w.theme(A);
  const withA = w.values();
  w.hooks.midway = async () => { await wait(CLOSED); };
  await w.theme(B); w.hooks.midway = null; await wait(CLOSED);
  ok(w.undo.commits === 3, `#6717 back to back: two runs one straight after the other take one commit between them (${w.undo.commits} in all)`);
  w.alone('back to back');
  w.undo.undo();
  ok(w.values() === withA, '#6717 back to back: the second run, longer than the wait, is still one step');
}

{
  // Refused: another write holds the file.
  const w = await themeWorld();
  let go: () => void = () => undefined;
  w.hooks.midway = () => new Promise<void>((r) => { go = r; });
  w.posted.length = 0;
  w.send({ type: 'apply-theme', input: A });
  await wait(CLOSED);
  const before = w.undo.commits;
  w.send({ type: 'style-guide', options: {} }); w.send({ type: 'style-guide-cleanup', ids: ['1:1'], untouched: [] }); w.send({ type: 'add-queue', ids: ['button'], on: true });
  await wait(CLOSED);
  ok(w.posted.filter((m) => m.type === 'refused').length === 2 && w.undo.commits === before, `#6717 refused: a write refused behind a run commits nothing, and leaves the run's step open (${w.undo.commits - before} commits)`);
  w.hooks.midway = null; go();
  await until(() => w.posted.some((m) => m.type === 'apply-result')); await wait(CLOSED);
  w.alone('refused');
  w.undo.undo();
  ok(w.values() === '[]', '#6717 refused: the run it waited behind is still one step');
  const c = w.undo.commits;
  await w.answer({ type: 'prune', confirm: false }, 'prune-result'); await wait(CLOSED);
  ok(w.undo.commits === c, '#6717 preview: a Clean up preview writes nothing and commits nothing');
}

{
  // Prism3 closed while a run is going: nothing can close its step later.
  const w = await themeWorld();
  let reached = false;
  w.hooks.midway = async () => { if (w.values() === '[]') return; reached = true; await new Promise<void>(() => {}); };
  w.send({ type: 'apply-theme', input: A });
  await until(() => reached);
  const some = w.values();
  ok(some !== '[]' && !w.posted.some((m) => m.type === 'apply-result'), 'premise: the run is partway, with some of it written');
  w.on.close();
  w.alone('closed mid-run');
  ok(w.values() === some, '#6717 closed mid-run: and what the run wrote stays');
  w.undo.undo();
  ok(w.values() === '[]', '#6717 closed mid-run: the second takes back what the run wrote');
}

{
  // A run whose error comes out of it, not into its result: an agent's layer edits.
  const w = await themeWorld();
  let out = '';
  const edits = async (): Promise<never> => { w.undo.change('layer edit', () => undefined); throw new Error('the host refused'); };
  await (w.main.ACTIONS.layerEdits as any)('set-properties', edits, { post: () => undefined, data: () => undefined }).catch((e: Error) => { out = e.message; });
  await wait(CLOSED);
  ok(out === 'the host refused', `premise: the run threw out (${out})`);
  w.alone('threw out');
  ok(J(w.undo.undo()) === '["layer edit"]', '#6717 threw out: the second takes back what it wrote');
}

{
  // A build lets go of the file early, so its end can come while the next run holds it.
  let commits = 0, held = true;
  const step = createUndoStep(() => { commits++; }, () => held);
  step.start(); held = false; step.end();
  step.start(); held = true; step.end();
  await wait(CLOSED);
  ok(commits === 2, `#6717 late end: a build's end inside the next run commits nothing, so that run stays one step (${commits} commits)`);
  held = false; step.end(); await wait(CLOSED);
  ok(commits === 3, `#6717 late end: and that run's own end closes for both (${commits} commits)`);
}

log('\nWrites outside a run');
{
  const w = await themeWorld();
  const keys = (): string[] => [...w.data.keys()].filter((k) => !k.startsWith('prism3agent/')).sort();
  const record = async (arm: string, m: unknown, key: string): Promise<void> => {
    w.send(m); await wait(CLOSED);
    ok(keys().some((k) => k.includes(key)), `premise: ${arm} wrote its record (${keys().join(', ')})`);
    w.alone(arm);
    ok(keys().some((k) => k.includes(key)), `#6717 ${arm}: and the record stays`);
  };
  await record('add queue', { type: 'add-queue', ids: ['button'], on: true }, 'addQueue.button');
  await record('docs settings', { type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null } }, 'ocS');
  // An answer that writes nothing closes nothing.
  const c = w.undo.commits;
  w.send({ type: 'add-queue', ids: [], on: false }); await wait(CLOSED);
  ok(w.undo.commits === c, `#6717 nothing written: a queue write that changes nothing commits nothing (${w.undo.commits - c})`);
  // The file's id, made at the strip's first Restore once a run has written.
  await w.theme(A); await wait(CLOSED);
  w.send({ type: 'minimize-ui', minimized: true });
  await record('file id', { type: 'minimize-ui', minimized: false }, 'file-id');
  // A check of a file whose Docs record is from before usage panels were a choice keeps the answer in it: not a run.
  const DOCS = 'prism3/prism3:docSettings', older = J({ cover: false, styleGuide: null });
  w.data.set(DOCS, older);
  await w.answer({ type: 'update-check-request', defs: ['button'] }, 'update-check'); await wait(CLOSED);
  ok(w.data.get(DOCS) !== older, `premise: the check kept its answer in the older record (${w.data.get(DOCS)})`);
  w.alone('check of an older file');
  ok(w.data.get(DOCS) !== older, '#6717 check of an older file: and the record stays');
  // Clean up's own removal of style-guide tables holds the file itself, beside `guarded`.
  const s = w.undo.commits;
  await w.answer({ type: 'style-guide-cleanup', ids: ['1:1'], untouched: [] }, 'style-guide-cleanup-result'); await wait(CLOSED);
  ok(w.undo.commits === s + 2, `#6717 table cleanup: its step opens and closes as every run's does (${w.undo.commits - s} commits)`);
  // A plugin closed inside the wait closes the step first.
  await w.theme(B);
  const q = w.undo.commits;
  w.on.close();
  ok(w.undo.commits === q + 1, '#6717 closing: a step still waiting closes as the plugin does');
}

log('\nThe agent link');
{
  const w = await themeWorld();
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  w.send({ type: 'agent-link', on: true });
  // The agent's own script, which commits its own step as another plugin's run does.
  await new AsyncFn('figma', sendSnippet(envelope('apply-theme', { input: A }, 'a6717')))({ root: (g.figma as any).root });
  w.undo.commitUndo();
  const r = await w.main.agentLink.poll();
  const stored = (): boolean => [...w.data.keys()].some((k) => k.includes('result:a6717'));
  await wait(CLOSED);
  ok(!!r?.ok && stored(), `premise: the agent's Apply Theme ran, and its result was stored (${r?.result?.verdict ? (r.result.verdict as any).headline : r?.error?.message})`);
  w.alone('agent');
  ok(stored(), "#6717 agent: and the agent's result stays");
  w.undo.undo();
  ok(w.values() === '[]' && !stored(), '#6717 agent: the second takes back the run, its result with it');
  // #7069: every plugin here shares the global `figma`, so this one is stopped before the next opens. Nothing is awaited since
  // the undo, so no poll comes between.
  w.send({ type: 'agent-link', on: false });
}

{
  // `tools/figma-mcp/README.md`'s way to undo a run: `run-code`, through the bridge, in a development build. A file of its own:
  // on the one above, whose writes were undone, the run is refused, and an undo then takes back the link's claim instead (#7069).
  const w = await themeWorld();
  w.send({ type: 'agent-link', on: true });
  const r = await w.theme(A); await wait(CLOSED);
  ok(r.ok === true && w.values() !== '[]', `#7069 premise: run-code: there is a run to undo (${r.headline})`);
  g.PRISM3_DEV = true;
  w.send({ type: 'agent-command', command: envelope('run-code' as never, { code: 'figma.triggerUndo()' } as never, 'b6717') });
  await wait(SOON);
  g.PRISM3_DEV = false;
  ok(w.values() === '[]', '#6717 run-code: through the bridge, an undo straight after a run takes back the run');
  await until(() => w.posted.some((m) => m.type === 'agent-result'));   // the arm ends once its own command has answered
  w.send({ type: 'agent-link', on: false });
}

ok(heldBeats > 0, `#7069 premise: the agent link's heartbeat is the timer held (${heldBeats} held)`);

/* ── a run stopped partway: style guides ──────────────────────────────────────────────────────────────────────────── */
log('\nA stopped run');
{
  const undo = new UndoShim(), data = new Map<string, string>();
  const cols = [{ id: 'C:ramp', name: 'ramp', modes: [{ modeId: 'r:0', name: 'Value' }], defaultModeId: 'r:0' }, { id: 'C:alt', name: 'alt', modes: [{ modeId: 'a:0', name: 'Value' }], defaultModeId: 'a:0' }];
  const color = (id: string, name: string, col: string, mode: string) => ({ id, name, variableCollectionId: col, resolvedType: 'COLOR', description: '', valuesByMode: { [mode]: { r: 1, g: 0, b: 0, a: 1 } } });
  const vars = [color('V:1', 'ramp/100', 'C:ramp', 'r:0'), color('V:2', 'alt/100', 'C:alt', 'a:0')];
  const live = new DocsHost(cols as never, vars as never, [] as never);
  for (const n of ['Cover', '↳ File Components', '↳ Primitive tokens', '↳ Semantic tokens']) live.page(n);
  const made = (k: string) => (...a: unknown[]) => { const n = live.api[k](...a); undo.change(k, () => { try { if (!n.removed) n.remove(); } catch { /* went with what held it */ } }); return n; };
  const empty = async () => [];
  const p = await open(undo, {
    currentPage: { name: 'Page 1', children: [], selection: [] }, loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }),
    loadFontAsync: (f: unknown) => live.api.loadFontAsync(f),
    ...Object.fromEntries(['createFrame', 'createText', 'createComponent', 'combineAsVariants'].map((k) => [k, made(k)])),
    variables: { getLocalVariableCollectionsAsync: async () => cols, getLocalVariablesAsync: async () => vars, setBoundVariableForPaint: (x: unknown) => x },
    getLocalTextStylesAsync: empty, getLocalEffectStylesAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty, listAvailableFontsAsync: empty,
    root: { name: 'guides', type: 'DOCUMENT', get children() { return live.pages; }, findAllWithCriteria: (c: unknown) => live.api.root.findAllWithCriteria(c), getPluginData: () => '', setPluginData: () => undefined, ...undo.shared(data) },
  });
  const drawn = (): number => live.pages.reduce((n, x) => n + x.children.length, 0);
  // Each table is past the run's budget, as a real one is, so it hands back after it (#4476).
  const now = Date.now; let t = now();
  p.posted.length = 0;
  const say = p.posted.push.bind(p.posted);
  p.posted.push = (...m: Msg[]) => { if (m[0].type === 'style-guide-table' && m[0].status === 'done') p.send({ type: 'style-guide-cancel' }); return say(...m); };
  Date.now = () => (t += 60);
  p.send({ type: 'style-guide', options: {} });
  for (let i = 0; i < 4000 && !p.posted.some((m) => m.type === 'style-guide-result'); i++) await wait(1);
  Date.now = now;
  const r = p.posted.find((m) => m.type === 'style-guide-result');
  await wait(CLOSED);
  ok(r?.stopped?.done === 1 && drawn() > 0, `premise: the run stopped after its first table (${J(r?.stopped)}, ${drawn()} layers on the pages)`);
  p.alone('stopped');
  undo.undo();
  ok(drawn() === 0, `#6717 stopped: the second takes back all it drew (${drawn()} layers left)`);
}

/* ── a build, which lets go of the file before Figma has settled ──────────────────────────────────────────────────── */
/** A spacing the updated set was drawn with before. */
const WAS = 'space/0';
const setWorld = async () => {
  const undo = new UndoShim(), data = new Map<string, string>();
  const page: any = {
    id: 'PAGE:1', name: 'Page 1', type: 'PAGE', isPageDivider: false, parent: null, children: [] as Node[], selection: [],
    appendChild(c: Node) { this.insertChild(this.children.length, c); },
    insertChild(at: number, c: Node) {
      const from = c.parent as { children?: Node[] } | null | undefined, i = from?.children?.indexOf(c) ?? -1;
      if (i >= 0) from!.children!.splice(i, 1);
      c.parent = this; this.children.splice(Math.min(at, this.children.length), 0, c);
      undo.change('layer', () => { const j = this.children.indexOf(c); if (j >= 0) this.children.splice(j, 1); });
    },
    findAllWithCriteria(c: { types?: string[] }) { const below = (n: any): any[] => (n.children ?? []).flatMap((x: any) => [x, ...below(x)]); return below(this).filter((n) => !c.types || c.types.includes(String(n.type))); },
    findOne(f: (n: unknown) => boolean) { return this.children.find(f) ?? null; },
    remove() { /* the only page */ },
  };
  const plans = componentDefs.filter((d) => ['divider', 'badge', 'tag'].includes(d.id)).flatMap((d) => [d, materializeForBrand(d, A)]).flatMap((d) => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }));
  const shim = makeShim({
    vars: [...new Set(plans.flatMap((x) => [...planBoundVars(x.root), ...planPaintVars(x.root)])), WAS], styles: [...new Set(plans.flatMap((x) => planTextStyles(x.root)))],
    effects: [...new Set(plans.flatMap((x) => planEffectStyles(x.root)))], page, pages: () => [page], liveRoot: true, liveComponents: true, identities: true }) as Record<string, any>;
  Object.defineProperty(shim.root, 'children', { get: () => [page] });
  Object.assign(shim.root, { name: 'build file', type: 'DOCUMENT', getPluginData: () => '', setPluginData: () => undefined, insertChild: () => undefined, appendChild: () => undefined, ...undo.shared(data) });
  page.parent = shim.root;
  const empty = async () => [];
  Object.assign(shim, { createPage: () => page, createPageDivider: () => page, createComponent: () => shim.createComponentFromNode(shim.createFrame()), setCurrentPageAsync: async () => undefined, listAvailableFontsAsync: empty, getLocalPaintStylesAsync: empty, getLocalGridStylesAsync: empty });
  return { undo, data, page, shim, before: plans.filter((x) => x.component === 'tag') };
};
log('\nA build');
{
  const { undo, data, page, shim } = await setWorld();
  const p = await open(undo, shim);
  // Figma stays busy after the build, so the settle probe goes on past the step's close.
  const real = globalThis.setTimeout;
  const busy = (on: boolean): void => { g.setTimeout = on ? ((f: () => void, ms?: number) => real(f, ms ? ms : 12)) : real; };
  const build = async (def: string): Promise<Msg> => p.answer({ type: 'build-components', def }, 'component-result');
  const first = await build('divider'); await wait(CLOSED);
  ok(first.completed === true, `premise: the first set was built (${first.headline})`);
  // The first set's record is from another engine, so the next write records it again.
  const [at, ledger] = [...data].find(([k, v]) => k.startsWith('prism3/') && v.includes('"divider"') && v.includes('"sets"'))!;
  const engine = (): string => JSON.parse(data.get(at)!).sets.divider.engine;
  const today = engine();
  const l = JSON.parse(ledger); l.sets.divider.engine = '0.0.1'; data.set(at, J(l));
  const before = page.children.length;
  await p.answer({ type: 'file-sets-request' }, 'file-sets');   // the read that compares its plans, as opening Updates does
  busy(true);
  const second = await build('badge');
  ok(second.completed === true && page.children.length > before, `premise: the second set was built (${second.headline})`);
  ok(engine() === today, `premise: and the first set's record is written again by the time the result is posted (${engine()})`);
  await wait(CLOSED);
  const settled = p.posted.some((m) => m.type === 'set-in-file');
  ok(!settled, 'premise: Figma has not settled yet');
  p.alone('build, while Figma settles');
  await until(() => p.posted.some((m) => m.type === 'set-in-file')); busy(false); await wait(CLOSED);
  p.alone('build, once it has');
  undo.undo();
  ok(page.children.length === before && engine() === '0.0.1', `#6717 build: the second takes back the whole build, the re-record with it (${page.children.length - before} layers left; ${engine()})`);
  // A build that lands no set still records the others.
  const miss = await build('no-such-set');
  ok(miss.ok === false && engine() === today, `#6717 failed build: the sets already in the file are still recorded (${engine()})`);
  // An agent's build stores its result once Figma has settled, after the build's step has closed.
  p.send({ type: 'agent-link', on: true });
  const AsyncFn = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  await new AsyncFn('figma', sendSnippet(envelope('build-components', { def: 'badge' }, 'c6717')))({ root: shim.root });
  undo.commitUndo();
  busy(true);
  const run = p.main.agentLink.poll();
  await until(() => page.children.length > before);
  await run; busy(false); await wait(CLOSED);
  const stored = (): boolean => [...data.keys()].some((k) => k.includes('result:c6717'));
  ok(stored(), 'premise: the agent has its result');
  p.alone('agent build');
  ok(stored(), "#6717 agent build: and the agent's result stays");
  p.send({ type: 'agent-link', on: false });
}

/* ── an update of a set in place: what the live fault was seen after ──────────────────────────────────────────────── */
log('\nAn update in place');
for (const how of ['updated', 'update stopped'] as const) {
  const { undo, page, shim, before: plans } = await setWorld();
  const p = await open(undo, shim);
  // What the set nests and swaps to is in the file already.
  type Part = { swapTarget?: string; nestTarget?: string; nestOverrides?: { type: string; value: string }[]; children?: Part[] };
  const nests = (x: Part): string[] => [x.swapTarget, x.nestTarget, ...(x.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(x.children ?? []).flatMap(nests)].filter((y): y is string => !!y);
  for (const name of new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((x) => nests(x.root as Part))])) { const c = shim.createComponentFromNode(shim.createFrame()); c.name = name; page.appendChild(c); }
  const was = figmaAnatomySet(materializeForBrand(componentDefs.find((d) => d.id === 'tag')!, null), { swapTarget: SWAP_TARGET }).map((x) => {
    const q = JSON.parse(J(x));
    for (const n of [q.root, ...q.root.children]) for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) n.bound[k] = WAS;
    return q;
  });
  await applyComponentPlan(was, shim as never);
  const set = page.children.find((n: Node) => n.type === 'COMPONENT_SET' && n.name === 'tag');
  const parts = (): any[] => set.children.flatMap((m: any) => [m, ...(m.children ?? [])]);
  const paddings = (): string => J(parts().map((m) => [m.name, m.boundVariables?.paddingLeft?.id, m.boundVariables?.itemSpacing?.id]));
  let n = 0;
  for (const m of parts()) {
    if (!m.setBoundVariable) continue;
    const bind = m.setBoundVariable.bind(m);
    m.setBoundVariable = (k: string, v: unknown) => {
      const old = m.boundVariables?.[k];
      bind(k, v);
      undo.change('member', () => { m.boundVariables = { ...m.boundVariables, [k]: old }; });
    };
  }
  // The class of stop `test-update-kept-main.ts` makes: a call that ends the set's own pass.
  if (how === 'update stopped') for (const m of parts()) { const real = m.unlockAspectRatio; if (real) m.constrainProportions = true; if (real) m.unlockAspectRatio = () => { if (++n === 40) throw new Error('the host stopped'); real.call(m); }; }
  undo.commitUndo();
  const before = paddings();
  const c = await p.answer({ type: 'update-check-request', defs: ['tag'] }, 'update-check');
  const r = await p.answer({ type: 'update-sets', defs: ['tag'], previewHash: c.previewHash, handEdits: 'keep' }, 'component-update-result');
  await wait(CLOSED);
  const after = paddings();
  ok(after !== before && (how === 'updated' ? r.ok : r.headline === '✗ update stopped at tag'), `premise: ${how}: the set's variants were written in place (${r.headline}; ${r.lines?.slice(0, 2).join(' / ')})`);
  p.alone(how);
  ok(paddings() === after, `#6717 ${how}: and the set stays as the run left it`);
  undo.undo();
  ok(paddings() === before, `#6717 ${how}: the second takes back the whole update`);
}

console.log = log;
console.log(`${failed ? `\n${failed} failed` : '\n✅ ALL PASS'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
