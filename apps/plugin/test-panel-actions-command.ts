/**
 * #4994 PR B — THE AGENT'S COMMANDS FOR THE PANEL-ONLY ACTIONS CALL WHAT THE PANEL CALLS, THROUGH THE REAL `main.ts`.
 *
 *   npx tsx apps/plugin/test-panel-actions-command.ts
 *
 * Each command and the panel's own message for the same action reach one function in `main.ts`, and answer with the
 * panel's own answer message, which the dispatcher forwards to the panel as it does every agent verdict:
 *   add-queue           Components' boxes, Update file's Remove        → `addQueue`          → `add-queue`
 *   panels-add          Docs › Usage panels' add                      → `saveDocs`          → `doc-settings`
 *   style-guide-select  Docs › Style guides' selection and its add   → `saveDocs`, with the page's own `savedOf` and
 *                                                                     `addedWith` over the catalog the page lists
 *   updates-off         Update file's Turn off updates / back on     → `ACTIONS.updatesOff` → `updates-off`
 *   apply-theme         Apply's collision choices (`collisions`)      → `ACTIONS.applyTheme`, with the choices
 *
 * INDEPENDENCE (docs/34): each arm holds the outcome to values typed here (the queue, the stored record, the table keys
 * the host's variables give, the error words), read back off the file's data, never off the command's own report alone.
 * Where the panel's path is driven too, both are held to the same literal, so neither is the other's oracle.
 *
 * Arms, each failing by name:
 *   queue/agent        add-queue adds two sets; its verdict and the file's queue say so, and the panel is told.
 *   queue/panel        the panel's remove of one leaves the other, as the agent's later remove leaves none.
 *   queue/bad          an id list that is not one is refused, and nothing is written.
 *   panels/agent       panels-add stores usage panels added and shows the add notice; again, the again notice.
 *   panels/panel       the panel's add on a fresh file stores the same record.
 *   guides/select      style-guide-select keeps the selection by key, the queue untouched.
 *   guides/add         with add, the queue becomes the selected tables in view, as the page's add makes it.
 *   guides/unknown     a table key the file does not list is refused by name, nothing saved.
 *   off/route          updates-off and the panel's message reach `ACTIONS.updatesOff` with the same arguments.
 *   apply/collisions   apply-theme with collisions reaches `ACTIONS.applyTheme` with them, as the panel's message does.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; listed in the PR): `addQueue` posting to the panel directly instead
 * of through its sink → `queue/agent`; `panelsAdd` saving `panels: false` → `panels/agent`; `styleGuideSelect` ignoring
 * `add` → `guides/add`; its unknown-key refusal dropped → `guides/unknown`; the `apply-theme` route passing no collisions →
 * `apply/collisions`; the `updates-off` route swapping `off` → `off/route`.
 */
import { envelope } from './agent-snippets';
import { readDocSettings } from './src/doc-settings';
import { readQueue } from './src/add-queue';
import { ADD_NOTICE, ADD_NOTICE_AGAIN } from './src/add-notice';
import { readSaved } from '../studio/src/state/style-guides';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);
const section = (s: string) => console.log(`\n${s}`);

/* ── the host: `test-style-guide-page.ts`'s variables, with the root's data kept ───────────────────────────── */
const shared = new Map<string, string>();
const plugin = new Map<string, string>();
const root = {
  name: 'panel actions test file', type: 'DOCUMENT', children: [] as unknown[],
  findAllWithCriteria: () => [],
  getSharedPluginData: (ns: string, k: string) => shared.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { if (v === '') shared.delete(`${ns}:${k}`); else shared.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...shared.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
  getPluginData: (k: string) => plugin.get(k) ?? '',
  setPluginData: (k: string, v: string) => { if (v === '') plugin.delete(k); else plugin.set(k, v); },
};
const cols = [
  { id: 'C:ramp', name: 'ramp', modes: [{ modeId: 'r:0', name: 'Value' }], defaultModeId: 'r:0' },
  { id: 'C:alt', name: 'alt', modes: [{ modeId: 'a:0', name: 'Light' }, { modeId: 'a:1', name: 'Dark' }], defaultModeId: 'a:0' },
];
const vars = [
  { id: 'V:1', name: 'ramp/100', variableCollectionId: 'C:ramp', resolvedType: 'COLOR', description: '', valuesByMode: { 'r:0': { r: 1, g: 0, b: 0, a: 1 } } },
  { id: 'V:2', name: 'alt/text/primary', variableCollectionId: 'C:alt', resolvedType: 'COLOR', description: '', valuesByMode: { 'a:0': { type: 'VARIABLE_ALIAS', id: 'V:1' }, 'a:1': { r: 0, g: 0, b: 1, a: 1 } } },
];
const posted: any[] = [];
const notices: string[] = [];
const host: Record<string, unknown> = {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  notify: (m: string) => { notices.push(m); return { cancel: () => undefined }; },
  root,
  currentPage: { name: 'Page 1', children: [] },
  loadAllPagesAsync: async () => undefined,
  variables: { getLocalVariableCollectionsAsync: async () => cols, getLocalVariablesAsync: async () => vars },
  getLocalTextStylesAsync: async () => [], getLocalEffectStylesAsync: async () => [], getLocalPaintStylesAsync: async () => [], getLocalGridStylesAsync: async () => [],
  listAvailableFontsAsync: async () => [],
};
const g = globalThis as Record<string, unknown>;
g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-06T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const main = await import('./src/main');
const settle = () => new Promise<void>((r) => setImmediate(r));
const toMain = async (m: unknown): Promise<void> => {
  (host.ui as { onmessage: (m: unknown) => void }).onmessage(m);
  for (let i = 0; i < 60; i++) await settle();
};
/** One command over the desktop bridge's path; its result. */
const agent = async (cmd: string, args: Record<string, unknown>): Promise<any> => {
  const c = envelope(cmd, args);
  posted.length = 0;
  (host.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-command', command: c });
  for (let i = 0; i < 4000 && !posted.some((m) => m?.type === 'agent-result' && m.result?.id === c.id); i++) await settle();
  return posted.find((m) => m?.type === 'agent-result' && m.result?.id === c.id)?.result;
};
const verdictOf = (r: any): any => r?.result?.verdict;
/** Docs' record as the file holds it, wherever `file-record.ts` keeps it. */
const rawDocs = (): string => JSON.stringify([...shared, ...plugin].filter(([k]) => k.includes('docSettings')));
/** The file's data less the agent link's own records (`prism3agent`: the link record names each command it ran). */
const fileData = (): string => JSON.stringify([...[...shared].filter(([k]) => !k.startsWith('prism3agent:')), ...plugin]);
// The table keys the host's two collections give (`catalogFor`): kind, collection id, and the table's group.
const KEYS = ['color|C:ramp|ramp', 'color|C:alt|alt/text'];
await toMain({ type: 'ui-ready' });
await toMain({ type: 'agent-link', on: true });

/* ── add-queue ───────────────────────────────────────────────────────────────────────────────────────────── */
section('add-queue — Components\' boxes and Update file\'s Remove');
{
  const r = await agent('add-queue', { ids: ['tag', 'badge'], on: true });
  const told = posted.some((m) => m.type === 'add-queue' && same(m.queued, ['tag', 'badge']));
  ok(verdictOf(r)?.type === 'add-queue' && same(verdictOf(r)?.queued, ['tag', 'badge']) && same(readQueue(root as never).sort(), ['badge', 'tag']) && told,
    `queue/agent: add-queue adds tag and badge; its verdict and the file's queue say so, and the panel is told (${JSON.stringify({ verdict: verdictOf(r), file: readQueue(root as never), told })})`);
  posted.length = 0;
  await toMain({ type: 'add-queue', ids: ['badge'], on: false });
  const panel = posted.find((m) => m.type === 'add-queue');
  const r2 = await agent('add-queue', { ids: ['tag'], on: false });
  ok(same(panel?.queued, ['tag']) && same(verdictOf(r2)?.queued, []) && readQueue(root as never).length === 0,
    `queue/panel: the panel's remove of badge leaves tag; the agent's remove of tag leaves none (${JSON.stringify({ panel: panel?.queued, agent: verdictOf(r2)?.queued, file: readQueue(root as never) })})`);
  const before = fileData();
  const bad = await agent('add-queue', { ids: 'tag', on: true });
  ok(bad?.ok === false && bad?.error?.code === 'bad-args' && bad?.error?.message === 'add-queue needs args.ids: one or more component def ids' && fileData() === before,
    `queue/bad: an id list that is not one is refused, nothing written (${JSON.stringify(bad?.error)})`);
}

/* ── panels-add ──────────────────────────────────────────────────────────────────────────────────────────── */
section('panels-add — Docs › Usage panels\' add');
{
  // A fresh file's record says panels are not added (#4809): written as the panel's cover switch writes it.
  await toMain({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } });
  notices.length = 0;
  const r = await agent('panels-add', {});
  const stored = readDocSettings(root as never);
  ok(verdictOf(r)?.type === 'doc-settings' && verdictOf(r)?.settings?.panels === true && stored.panels === true && stored.cover === true && same(notices, [ADD_NOTICE]),
    `panels/agent: panels-add stores usage panels added, keeps the cover, and shows the add notice (${JSON.stringify({ settings: verdictOf(r)?.settings, stored, notices })})`);
  notices.length = 0;
  await agent('panels-add', {});
  ok(readDocSettings(root as never).panels === true && same(notices, [ADD_NOTICE_AGAIN]), `panels/agent: again, it says they are already in the next update (${JSON.stringify(notices)})`);
  // The panel's add, on a record as fresh, stores the same.
  const agentRecord = rawDocs();
  await toMain({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } });
  await toMain({ type: 'doc-settings-save', settings: { panels: true, cover: true, styleGuide: null }, add: 'new' });
  const panelRecord = rawDocs();
  ok(readDocSettings(root as never).panels === true && panelRecord === agentRecord, `panels/panel: the panel's add stores the record the agent's did (${panelRecord})`);
}

/* ── style-guide-select ──────────────────────────────────────────────────────────────────────────────────── */
section('style-guide-select — Docs › Style guides\' selection and add');
{
  posted.length = 0;
  await toMain({ type: 'style-guide-catalog-request' });
  const cat = posted.find((m) => m.type === 'style-guide-catalog')?.catalog;
  const keys: string[] = (cat?.tables ?? []).map((t: any) => t.key);
  ok(same(keys, KEYS), `fixture: the catalog the page lists has the tables typed here (${JSON.stringify(keys)})`);
  const r = await agent('style-guide-select', { tables: [KEYS[1]] });
  const rec = readSaved(readDocSettings(root as never).styleGuide);
  ok(verdictOf(r)?.type === 'doc-settings' && same(rec?.tables, [KEYS[1]]) && same(rec?.added, []) && rec?.view === null,
    `guides/select: the selection is kept by key, every collection in view, the queue untouched (${JSON.stringify(rec)})`);
  const r2 = await agent('style-guide-select', { add: true });
  const rec2 = readSaved(readDocSettings(root as never).styleGuide);
  ok(verdictOf(r2)?.settings?.styleGuide && same(rec2?.tables, [KEYS[1]]) && same(rec2?.added, [KEYS[1]]),
    `guides/add: with add, the queue becomes the selected tables in view (${JSON.stringify(rec2)})`);
  const before = fileData();
  const r3 = await agent('style-guide-select', { tables: ['no-such-table'] });
  ok(String(verdictOf(r3)?.error).startsWith('no style-guide table no-such-table in this file — it lists ') && fileData() === before,
    `guides/unknown: an unknown table key is refused by name, nothing saved (${verdictOf(r3)?.error})`);
}

/* ── updates-off and apply-theme: the same entries in the action table ───────────────────────────────────── */
section('updates-off and apply-theme — the panel\'s entries in the action table');
{
  const actions = main.ACTIONS as unknown as Record<string, (...a: any[]) => Promise<void>>;
  const calls: { name: string; args: unknown[] }[] = [];
  const wasOff = actions.updatesOff, wasApply = actions.applyTheme;
  actions.updatesOff = async (...a) => { calls.push({ name: 'updatesOff', args: a.slice(0, -1) }); a[a.length - 1].post({ type: 'updates-off', def: a[0], off: a[1], ok: true }); };
  actions.applyTheme = async (...a) => { calls.push({ name: 'applyTheme', args: a.slice(0, -1) }); a[a.length - 1].post({ type: 'apply-result', ok: true, headline: '✓ stand-in', summary: '' }); };
  await toMain({ type: 'updates-off', def: 'skeleton', off: true });
  await agent('updates-off', { def: 'skeleton', off: true });
  await agent('updates-off', { def: 'skeleton', off: false });
  ok(same(calls.splice(0), [{ name: 'updatesOff', args: ['skeleton', true] }, { name: 'updatesOff', args: ['skeleton', true] }, { name: 'updatesOff', args: ['skeleton', false] }]),
    'off/route: updates-off reaches ACTIONS.updatesOff with the def and the direction, as the panel\'s message does');
  const input = { id: 'stand-in', name: 'Stand-in' };
  const collisions = { 'variable:color:brand/primary': 'rename', 'text:body/md': 'skip' };
  await toMain({ type: 'apply-theme', input, collisions });
  await agent('apply-theme', { input, collisions });
  await agent('apply-theme', { input });
  ok(same(calls.splice(0), [{ name: 'applyTheme', args: [input, collisions] }, { name: 'applyTheme', args: [input, collisions] }, { name: 'applyTheme', args: [input, undefined] }]),
    'apply/collisions: apply-theme with collisions reaches ACTIONS.applyTheme with them, as the panel\'s message does; without, none');
  actions.updatesOff = wasOff; actions.applyTheme = wasApply;
}

console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
