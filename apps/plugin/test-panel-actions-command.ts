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
 *   queue/unknown      an id that is not a set Prism3 builds is refused by name, the command fails, nothing is written.
 *   queue/notice       the agent's add shows the panel's add notice with View updates; its remove shows none.
 *   queue/refused, panels/refused, guides/refused   a write the file refuses fails each command (`ok: false`), in the
 *                      words the panel shows, with nothing written and no add notice.
 *   off/real           updates-off, unstubbed: off, then back on, read back off the set's own mark.
 *   off/held by the panel   an agent's updates-off while the panel's holds the file is refused busy, writing nothing;
 *                      the panel's second click is refused too.
 *   off/announced      the agent's updates-off is announced: agent-started's busy, and the run notice's words.
 *   off/held by the agent   the panel's updates-off while the agent's holds the file is refused busy.
 *   apply/keys         the real Apply Theme into the file shim: a refusal gives each conflict its `key` in data.
 *   apply/chosen       a Rename onto a taken name is refused again, with `data.chosen`, nothing written.
 *   apply/applies      sent back with `data.chosen` and the new key, the apply writes, the person's items left alone.
 *
 * BY-NAME MUTATIONS (each proven red, then restored; listed in the PR): `addQueue` posting to the panel directly instead
 * of through its sink → `queue/agent`; `panelsAdd` saving `panels: false` → `panels/agent`; `styleGuideSelect` ignoring
 * `add` → `guides/add`; its unknown-key refusal dropped → `guides/unknown`; the `apply-theme` route passing no collisions →
 * `apply/collisions`; the `updates-off` route swapping `off` → `off/route`. From the review of #5005: `ACTIONS.updatesOff`
 * unguarded (M1) → `off/held by the panel`, `off/held by the agent`; `updates-off` dropped from `guardFor` (M2) →
 * `off/announced`; `setUpdatesOff` writing `designer` on back on (M7) → `off/real`; the agent's conflicts without `key` →
 * `apply/keys`; `chosen` left out of the agent's data → `apply/chosen`; `renamedOf` dropping the suffix → `apply/chosen`;
 * the unknown-id refusal dropped → `queue/unknown`; `style-guide-select`'s refusal without `ok: false` → `guides/unknown`.
 * From the review @ 1a1eb6dc (S4) and the owner's B on #5005: `addQueue`'s catch without `ok: false` → `queue/refused`;
 * `saveDocs`' catch without it → `panels/refused` and `guides/refused`; `agentAddQueue` passing no add → `queue/notice`.
 */
import { envelope } from './agent-snippets';
import { readDocSettings } from './src/doc-settings';
import { readQueue } from './src/add-queue';
import { ADD_NOTICE, ADD_NOTICE_AGAIN, ADD_NOTICE_ACTION } from './src/add-notice';
import { guidesRunOf, readSaved } from '../studio/src/state/style-guides';
import { fingerprintOf } from './src/style-guide';
import { FileShim } from './file-shim';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';

const PRISM3 = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3;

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
/** A file that refuses writes to the keys it matches, as a read-only file would (review of #5005, S4). Off: null. */
let refuse: RegExp | null = null;
const READ_ONLY = 'this file is read-only';
const guard = (k: string): void => { if (refuse?.test(k)) throw new Error(READ_ONLY); };
const root = {
  name: 'panel actions test file', type: 'DOCUMENT', children: [] as unknown[],
  findAllWithCriteria: () => [],
  getSharedPluginData: (ns: string, k: string) => shared.get(`${ns}:${k}`) ?? '',
  setSharedPluginData: (ns: string, k: string, v: string) => { guard(`${ns}:${k}`); if (v === '') shared.delete(`${ns}:${k}`); else shared.set(`${ns}:${k}`, v); },
  getSharedPluginDataKeys: (ns: string) => [...shared.keys()].filter((x) => x.startsWith(`${ns}:`)).map((x) => x.slice(ns.length + 1)),
  getPluginData: (k: string) => plugin.get(k) ?? '',
  setPluginData: (k: string, v: string) => { guard(k); if (v === '') plugin.delete(k); else plugin.set(k, v); },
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
/** Each notice's button text, in step with `notices` ('' for a notice with none). */
const buttons: string[] = [];
const host: Record<string, unknown> = {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  notify: (m: string, o?: { button?: { text?: string } }) => { notices.push(m); buttons.push(o?.button?.text ?? ''); return { cancel: () => undefined }; },
  root,
  currentPage: { name: 'Page 1', children: [] },
  loadAllPagesAsync: async () => undefined,
  getNodeByIdAsync: async (id: string) => (root.children as any[]).flatMap((p) => p.children ?? []).find((n) => n.id === id) ?? null,
  variables: { getLocalVariableCollectionsAsync: async () => cols, getLocalVariablesAsync: async () => vars },
  getLocalTextStylesAsync: async () => [], getLocalEffectStylesAsync: async () => [], getLocalPaintStylesAsync: async () => [], getLocalGridStylesAsync: async () => [],
  listAvailableFontsAsync: async () => [],
};
const g = globalThis as Record<string, unknown>;
g.figma = host; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-06T00:00:00Z tree-test0000'; g.PRISM3_DEV = false;
const main = await import('./src/main');
const settle = () => new Promise<void>((r) => setImmediate(r));
/** Waits for `pred` across real timers too (the plugin hands the thread back on `setTimeout`, `breathe`), up to `ms`. */
const until = async (pred: () => boolean, ms = 60_000): Promise<void> => {
  const end = Date.now() + ms;
  while (!pred() && Date.now() < end) { await settle(); await new Promise<void>((r) => setTimeout(r, 1)); }
};
/** Lets any run in flight reach its next await on a held page, or its end: a few real-timer turns. */
const drain = async (): Promise<void> => { for (let i = 0; i < 30; i++) { await settle(); await new Promise<void>((r) => setTimeout(r, 1)); } };
const toMain = async (m: unknown): Promise<void> => {
  (host.ui as { onmessage: (m: unknown) => void }).onmessage(m);
  for (let i = 0; i < 60; i++) await settle();
};
/** The page's request for the catalog, and its answer: the read hands the thread back as it goes (#4882). */
const catalogNow = async (): Promise<any> => { posted.length = 0; await toMain({ type: 'style-guide-catalog-request' }); const of = () => posted.find((m) => m.type === 'style-guide-catalog'); await until(() => !!of()); return of()?.catalog; };
/** One command over the desktop bridge's path; its result. */
const agent = async (cmd: string, args: Record<string, unknown>): Promise<any> => {
  const c = envelope(cmd, args);
  posted.length = 0;
  (host.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-command', command: c });
  await until(() => posted.some((m) => m?.type === 'agent-result' && m.result?.id === c.id));
  return posted.find((m) => m?.type === 'agent-result' && m.result?.id === c.id)?.result;
};
const verdictOf = (r: any): any => r?.result?.verdict;
/** Docs' record as the file holds it, wherever `file-record.ts` keeps it. */
const rawDocs = (): string => JSON.stringify([...shared, ...plugin].filter(([k]) => k.includes('docSettings')));
/** The file's data less the agent link's own records (`prism3agent`: the link record names each command it ran). */
const fileData = (): string => JSON.stringify([...[...shared].filter(([k]) => !k.startsWith('prism3agent:')), ...plugin]);
// The table keys the host's two collections give (`catalogFor`): kind, collection id, and the table's group.
const KEYS = ['color|C:ramp|ramp', 'color|C:alt|alt/text'];
/** `saveDocs`' refusal, typed from its words, with the host's reason in it. */
const DOCS_REFUSED = "Couldn't save the Docs settings in this file (this file is read-only). Check you can edit this file, then try again.";
await toMain({ type: 'ui-ready' });
await toMain({ type: 'agent-link', on: true });

/* ── add-queue ───────────────────────────────────────────────────────────────────────────────────────────── */
section('add-queue — Components\' boxes and Update file\'s Remove');
{
  notices.length = 0; buttons.length = 0;
  const r = await agent('add-queue', { ids: ['tag', 'badge'], on: true });
  const added = { notices: notices.splice(0), buttons: buttons.splice(0) };
  ok(same(added, { notices: [ADD_NOTICE], buttons: [ADD_NOTICE_ACTION] }),
    `queue/notice: the agent's add shows the panel's add notice, "Added for the next file update." with View updates (${JSON.stringify(added)})`);
  const told = posted.some((m) => m.type === 'add-queue' && same(m.queued, ['tag', 'badge']));
  ok(verdictOf(r)?.type === 'add-queue' && same(verdictOf(r)?.queued, ['tag', 'badge']) && same(readQueue(root as never).sort(), ['badge', 'tag']) && told,
    `queue/agent: add-queue adds tag and badge; its verdict and the file's queue say so, and the panel is told (${JSON.stringify({ verdict: verdictOf(r), file: readQueue(root as never), told })})`);
  posted.length = 0;
  await toMain({ type: 'add-queue', ids: ['badge'], on: false });
  const panel = posted.find((m) => m.type === 'add-queue');
  notices.length = 0;
  const r2 = await agent('add-queue', { ids: ['tag'], on: false });
  ok(notices.length === 0, `queue/notice: the agent's remove shows no notice (${JSON.stringify(notices)})`);
  ok(same(panel?.queued, ['tag']) && same(verdictOf(r2)?.queued, []) && readQueue(root as never).length === 0,
    `queue/panel: the panel's remove of badge leaves tag; the agent's remove of tag leaves none (${JSON.stringify({ panel: panel?.queued, agent: verdictOf(r2)?.queued, file: readQueue(root as never) })})`);
  const before = fileData();
  const bad = await agent('add-queue', { ids: 'tag', on: true });
  ok(bad?.ok === false && bad?.error?.code === 'bad-args' && bad?.error?.message === 'add-queue needs args.ids: one or more component def ids' && fileData() === before,
    `queue/bad: an id list that is not one is refused, nothing written (${JSON.stringify(bad?.error)})`);
  const miss = await agent('add-queue', { ids: ['tag', 'no-such-def'], on: true });
  ok(miss?.ok === false && verdictOf(miss)?.error === 'no component set no-such-def for the add queue — it takes the ids of the sets Prism3 builds' && fileData() === before,
    `queue/unknown: an id that is not a set Prism3 builds is refused by name, and nothing is written, not even the known one (${JSON.stringify({ ok: miss?.ok, verdict: verdictOf(miss) })})`);
  refuse = /addQueue/; notices.length = 0;
  const shut = await agent('add-queue', { ids: ['tag'], on: true });
  refuse = null;
  ok(shut?.ok === false && verdictOf(shut)?.error === READ_ONLY && readQueue(root as never).length === 0 && fileData() === before && notices.length === 0,
    `queue/refused: a write the file refuses fails the command with the host's words, nothing written, no notice (${JSON.stringify({ ok: shut?.ok, verdict: verdictOf(shut), notices })})`);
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
  await toMain({ type: 'doc-settings-save', settings: { panels: false, cover: true, styleGuide: null } });
  const before = fileData();
  refuse = /docSettings/; notices.length = 0;
  const shut = await agent('panels-add', {});
  refuse = null;
  ok(shut?.ok === false && verdictOf(shut)?.error === DOCS_REFUSED && fileData() === before && notices.length === 0,
    `panels/refused: a write the file refuses fails the command in the panel's words, nothing saved, no notice (${JSON.stringify({ ok: shut?.ok, error: verdictOf(shut)?.error, notices })})`);
}

/* ── style-guide-select ──────────────────────────────────────────────────────────────────────────────────── */
section('style-guide-select — Docs › Style guides\' selection and add');
{
  const cat = await catalogNow();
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
  ok(r3?.ok === false && String(verdictOf(r3)?.error).startsWith('no style-guide table no-such-table in this file — it lists ') && fileData() === before,
    `guides/unknown: an unknown table key is refused by name, nothing saved (${verdictOf(r3)?.error})`);
  // #5404: what `style-guide`'s title refusal tells an agent to send. Mutation: the keys left out of the unknown-key
  // error → fails by name.
  const list = await agent('style-guide-select', { tables: ['?'] });
  ok(list?.ok === false && String(verdictOf(list)?.error).endsWith(` — it lists ${KEYS[0]}, ${KEYS[1]}`) && fileData() === before,
    `#5404 guides/keys: style-guide-select {"tables":["?"]} names every table key in the file and saves nothing (${verdictOf(list)?.error})`);
  refuse = /docSettings/; notices.length = 0;
  const shut = await agent('style-guide-select', { tables: [KEYS[0]], add: true });
  refuse = null;
  ok(shut?.ok === false && verdictOf(shut)?.error === DOCS_REFUSED && fileData() === before && notices.length === 0,
    `guides/refused: a write the file refuses fails the command in the panel's words, nothing saved, no notice (${JSON.stringify({ ok: shut?.ok, error: verdictOf(shut)?.error, notices })})`);
}

/* ── #5410, #5402: the choice, and what update-file lists and draws ── */
section('style guides\' choice — the panel and the agent give one answer (#5410, #5402)');
{
  // The panel's side is the messages Docs sends and its Queue's own rule over the catalog it is sent; the expected keys
  // are typed. Mutations, each failing by name: `styleGuideSelect` ignoring `choice` → `#5410 choice/agent`; `updateFile`
  // listing no guides → `#5402 guides/listed`; drawing none on the confirm → `#5402 guides/drawn`.
  const panelLists = async (): Promise<string[]> => {
    const cat = await catalogNow();
    return [...guidesRunOf(cat, readSaved(readDocSettings(root as never).styleGuide))].map((i) => cat.tables[i].key);
  };
  const agentLists = async (): Promise<string[]> => (await agent('update-file', {}))?.result?.data?.updateFile?.groups?.guides;
  const WANT = { all: KEYS, chosen: [KEYS[1]], none: [] as string[] };
  const seen: Record<string, unknown> = {};
  await agent('style-guide-select', { tables: [KEYS[1]], choice: 'chosen', add: true });
  for (const c of ['all', 'none', 'chosen'] as const) {
    notices.length = 0;
    const r = await agent('style-guide-select', { choice: c });
    const byAgent = rawDocs();
    const rec = readSaved(readDocSettings(root as never).styleGuide)!;
    // The panel's own save of the same choice, over the record the agent's started from, stores the same bytes.
    await toMain({ type: 'doc-settings-save', settings: { ...readDocSettings(root as never), styleGuide: rec } });
    seen[c] = { panel: await panelLists(), agent: await agentLists(), choice: rec.choice, list: rec.list, same: rawDocs() === byAgent, ok: verdictOf(r)?.type === 'doc-settings' };
  }
  ok(same(seen, Object.fromEntries((['all', 'none', 'chosen'] as const).map((c) => [c, { panel: WANT[c], agent: WANT[c], choice: c, list: [KEYS[1]], same: true, ok: true }]))),
    `#5410 choice/agent, #5402 guides/listed: All lists both tables, None none and Chosen the one kept, on the panel's Queue and in update-file alike, the list kept throughout (${JSON.stringify(seen)})`);
  const dry = (await agent('update-file', {}))?.result?.data?.updateFile;
  const run = await agent('update-file', { confirm: true, previewHash: dry?.previewHash });
  ok(same(run?.result?.data?.styleGuide?.tables?.map((t: any) => t.key), [KEYS[1]]) && verdictOf(run)?.type === 'component-update-result',
    `#5402 guides/drawn: the confirm runs the style guide over the table the check listed, and its verdict is still the update's (${JSON.stringify({ tables: run?.result?.data?.styleGuide?.tables, verdict: verdictOf(run)?.type, error: run?.error })})`);
  ok(run?.ok === false && same(await panelLists(), [KEYS[1]]), `#5402 guides/failed: this file has no cells to draw with, so the command fails and the table stays listed (${run?.ok})`);
  const before = fileData();
  const none = await agent('style-guide-select', { choice: 'none', add: true });
  const odd = await agent('style-guide-select', { choice: 'some' });
  ok(none?.error?.code === 'bad-args' && odd?.error?.code === 'bad-args' && odd?.error?.message === 'style-guide-select takes args.choice: none, all or chosen' && fileData() === before,
    `#5410 choice/bad: None with an add, and a choice that is not one, are refused, nothing saved (${JSON.stringify([none?.error?.message, odd?.error?.message])})`);
}

/* ── #5410: an agent's style-guide draws only what the file keeps ── */
section('style-guide — tables the file\'s choice leaves out are refused (#5410)');
{
  // Expected keys and requests are typed. Mutations, each failing by name: `ACTIONS.styleGuide` back on `styleGuide` →
  // `#5410 draw/left-out`; the kept tables left out of the request the refusal names → `#5410 draw/add`.
  const was = host.saveVersionHistoryAsync; let versions = 0;
  host.saveVersionHistoryAsync = async () => { versions++; return { id: 'v' }; };
  const ran = (r: any): string[] | undefined => r?.result?.data?.styleGuide?.tables?.map((t: any) => t.key);
  const said = (r: any): string => String(verdictOf(r)?.summary);
  const ADD = (tables: string[]): string => `style-guide-select ${JSON.stringify({ tables, view: null, add: true })}`;
  /** Each refused request: nothing run, no version saved, and the file as it was. */
  const refused = async (args: Record<string, unknown>): Promise<{ text: string; clean: boolean }> => {
    const before = fileData(); versions = 0;
    const r = await agent('style-guide', args);
    return { text: said(r), clean: r?.ok === false && verdictOf(r)?.type === 'style-guide-result' && ran(r) === undefined && versions === 0 && fileData() === before };
  };
  await agent('style-guide-select', { tables: [KEYS[1]], view: null, choice: 'chosen', add: true });
  const both = await refused({ tables: KEYS });
  const byType = await refused({ types: ['color'] }), byCollection = await refused({ collections: ['ramp'] });
  ok([both, byType, byCollection].every((x) => x.clean && x.text.startsWith(`This file doesn't keep these style guide tables: ${KEYS[0]}. Nothing was drawn.`) && x.text.includes(ADD(KEYS))),
    `#5410 draw/left-out: a table outside Chosen, named beside a kept one or asked for by type or collection, refuses the whole command, and the answer says how to add it (${JSON.stringify([both, byType, byCollection])})`);
  const bare = ran(await agent('style-guide', {})), one = ran(await agent('style-guide', { tables: [KEYS[1].toUpperCase()] })), its = ran(await agent('style-guide', { collections: ['alt'] }));
  ok(same([bare, one, its], [[KEYS[1]], [KEYS[1]], [KEYS[1]]]), `#5410 draw/kept: with nothing named it draws the one table kept, and a kept one is drawn by key or by collection (${JSON.stringify([bare, one, its])})`);
  // The request the refusal names, sent as it is written.
  const request = JSON.parse(/style-guide-select (\{.*?\}),/.exec(both.text)?.[1] ?? '{}');
  await agent('style-guide-select', request);
  const now = readSaved(readDocSettings(root as never).styleGuide), after = ran(await agent('style-guide', { tables: KEYS }));
  ok(now?.choice === 'chosen' && same([...now.list!].sort(), [...KEYS].sort()) && same(after, KEYS),
    `#5410 draw/add: the request in the answer adds the table and drops none the file kept, and the same draw then goes through (${JSON.stringify({ request, list: now?.list, after })})`);
  await agent('style-guide-select', { choice: 'none' });
  const noneBare = await refused({}), noneOne = await refused({ tables: [KEYS[0]] });
  ok(noneBare.clean && noneOne.clean && noneBare.text.startsWith('This file keeps no style guides. Nothing was drawn.') && noneBare.text.includes('style-guide-select {"choice":"all"}') && noneOne.text.includes(ADD([KEYS[0]])),
    `#5410 draw/none: on None every request is refused, with the choice or the add that opens it (${JSON.stringify([noneBare, noneOne])})`);
  await agent('style-guide-select', { choice: 'all' });
  const all = ran(await agent('style-guide', {}));
  // The panel's own message isn't the agent's: it draws what it is sent, whatever the choice.
  await agent('style-guide-select', { choice: 'none' });
  posted.length = 0; await toMain({ type: 'style-guide', options: { tables: [KEYS[0]] } });
  await until(() => posted.some((m) => m.type === 'style-guide-result'));
  const panel = posted.find((m) => m.type === 'style-guide-tables')?.tables?.map((t: any) => t.key);
  ok(same(all, KEYS) && same(panel, [KEYS[0]]), `#5410 draw/all: All draws every table, and the panel's own draw isn't refused (${JSON.stringify([all, panel])})`);
  if (was === undefined) delete host.saveVersionHistoryAsync; else host.saveVersionHistoryAsync = was;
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

/* ── updates-off, unstubbed: the shared write, its guard and its notice ─────────────────────────────────── */
// The review of #5005, S2: the arms above prove the route; these run the real `setUpdatesOff` behind its real guard. A
// set the host holds carries the mark, read back off the node by the namespace and key TYPED HERE (`updates-off.ts`).
// Its page's `loadAsync` can be held open, which holds the write mid-run (`loadPagesYielding`), so the guard is held.
section('updates-off — the real write, its run guard and its run notice');
{
  const marks = new Map<string, string>();
  const set = { name: 'tag', type: 'COMPONENT_SET', id: 'S:tag', children: [] as unknown[],
    getSharedPluginData: (ns: string, key: string) => marks.get(`${ns}|${key}`) ?? '',
    setSharedPluginData: (ns: string, key: string, v: string) => { if (v === '') marks.delete(`${ns}|${key}`); else marks.set(`${ns}|${key}`, v); } };
  const find = (c?: { types?: readonly string[] }) => ((c?.types ?? []).includes('COMPONENT_SET') ? [set] : []);
  let hold: Promise<void> | null = null;
  let release = (): void => undefined;
  const holdPages = (): void => { hold = new Promise<void>((r) => { release = () => { hold = null; r(); }; }); };
  const page = { type: 'PAGE', name: 'Tag', children: [set], findAllWithCriteria: find, loadAsync: () => hold ?? Promise.resolve() };
  const savedFind = root.findAllWithCriteria, savedKids = root.children;
  (root as Record<string, unknown>).findAllWithCriteria = find;
  root.children = [page];
  const mark = (): string => marks.get('prism3|updatesOff') ?? '';
  const BUSY = 'Build set is already running. Try again when it finishes.';
  const RUN_LINE = 'Agent running Updates off — closing Prism3 now stops it partway.';

  // The round trip, through the agent alone.
  const on = await agent('updates-off', { def: 'tag', off: true });
  const markOn = mark();
  const back = await agent('updates-off', { def: 'tag', off: false });
  ok(markOn === 'designer' && verdictOf(on)?.ok === true && verdictOf(on)?.off === true && mark() === '' && verdictOf(back)?.ok === true && verdictOf(back)?.off === false,
    `off/real: the agent turns tag's updates off, then back on, and the set's own mark reads designer, then nothing (${JSON.stringify({ markOn, after: mark(), on: verdictOf(on), back: verdictOf(back) })})`);

  // A PANEL WRITE HOLDS THE FILE: the agent's updates-off is refused busy in the guard's words, and writes nothing.
  holdPages();
  posted.length = 0;
  (host.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'updates-off', def: 'tag', off: true });
  await drain();
  const r = await agent('updates-off', { def: 'tag', off: true });
  const during = mark();
  posted.length = 0;
  await toMain({ type: 'updates-off', def: 'tag', off: false });
  const second = posted.find((m) => m.type === 'refused');
  release();
  await drain();
  ok(r?.ok === false && r?.error?.code === 'busy' && r?.error?.message === BUSY && during === '',
    `off/held by the panel: an agent's updates-off while the panel's holds the file is refused busy, nothing written (${JSON.stringify({ error: r?.error, during })})`);
  ok(second?.code === 'busy' && second?.cmd === 'build-components' && second?.agent === false && second?.message === BUSY && mark() === 'designer',
    `off/held by the panel: the panel's second click is refused too, and the first one's write lands once released (${JSON.stringify({ second, mark: mark() })})`);

  // AN AGENT WRITE HOLDS THE FILE: it is announced (the run notice and agent-started's busy mark), and the panel's own
  // message is refused while it runs.
  holdPages();
  posted.length = 0; notices.length = 0;
  const c = envelope('updates-off', { def: 'tag', off: false });
  (host.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'agent-command', command: c });
  await drain();
  const started = posted.find((m) => m.type === 'agent-started' && m.id === c.id);
  const told = [...notices];
  (host.ui as { onmessage: (m: unknown) => void }).onmessage({ type: 'updates-off', def: 'tag', off: true });
  await drain();
  const panelRefused = posted.find((m) => m.type === 'refused' && m.agent === false);
  release();
  await until(() => posted.some((m) => m?.type === 'agent-result' && m.result?.id === c.id));
  const done = posted.find((m) => m?.type === 'agent-result' && m.result?.id === c.id)?.result;
  ok(started?.busy === true && told[0] === RUN_LINE,
    `off/announced: the agent's updates-off is announced: agent-started carries busy, and the run notice reads "${RUN_LINE}" (${JSON.stringify({ started, told })})`);
  ok(panelRefused?.code === 'busy' && panelRefused?.message === BUSY && done?.ok === true && mark() === '',
    `off/held by the agent: the panel's updates-off while the agent's holds the file is refused busy; the agent's write lands (${JSON.stringify({ panelRefused, done: verdictOf(done), mark: mark() })})`);

  (root as Record<string, unknown>).findAllWithCriteria = savedFind;
  root.children = savedKids;
}

/* ── apply-theme's collisions, end to end: the real Apply Theme into the file shim ──────────────────────── */
// The review of #5005, S1: an agent reads each collision's key off the refusal's own `data.conflicts`, sends its choices
// back under them, and the real `applyTheme` (`main.ts` → `runApplyTheme`) takes them. A choice whose renamed name is
// taken is refused again with `data.chosen`, the choices already used, as the panel's refusal carries them. Every key
// and name is a literal typed here, from `collision-choice.ts`'s format, so neither side is the other's oracle.
section('apply-theme — collisions, keyed by the refusal\'s own data, through the real Apply Theme');
{
  const f = new FileShim();
  const col = f.createVariableCollection('color');
  const VAR = 'pds3/color/background/primary';
  f.createVariable(VAR, col, 'STRING');
  const mine = f.createEffectStyle(); mine.name = 'shadow/xs'; mine.description = 'Card shadow, our own';
  const taken = f.createEffectStyle(); taken.name = 'shadow/xs (Prism3)'; taken.description = 'Not ours either';
  const theirs = (): string => JSON.stringify({ col: f.collections.filter((x) => x.name === 'color').map((x) => [x.name, x.modes, [...(x.data?.entries?.() ?? [])]]),
    vars: f.vars.filter((v) => v.variableCollectionId === col.id).map((v) => [v.name, v.resolvedType, v.valuesByMode]),
    styles: f.styles.effect.filter((x) => x === mine || x === taken).map((x) => [x.name, x.description, x.effects]) });
  const before = theirs();
  const fileCalls = (): number => f.collections.length + f.vars.length + f.styles.effect.length + f.styles.paint.length + f.styles.text.length + f.styles.grid.length;
  const keep: Record<string, unknown> = {};
  const swap: Record<string, unknown> = {
    variables: f.variables, saveVersionHistoryAsync: async () => undefined,
    getLocalEffectStylesAsync: () => f.getLocalEffectStylesAsync(), getLocalPaintStylesAsync: () => f.getLocalPaintStylesAsync(),
    getLocalTextStylesAsync: () => f.getLocalTextStylesAsync(), getLocalGridStylesAsync: () => f.getLocalGridStylesAsync(),
    createEffectStyle: () => f.createEffectStyle(), createPaintStyle: () => f.createPaintStyle(), createTextStyle: () => f.createTextStyle(), createGridStyle: () => f.createGridStyle(),
    loadFontAsync: (x: { family: string; style: string }) => f.loadFontAsync(x), listAvailableFontsAsync: () => f.listAvailableFontsAsync(),
    setBoundVariableForEffect: (...a: [any, string, any]) => f.setBoundVariableForEffect(...a),
  };
  for (const k of Object.keys(swap)) { keep[k] = host[k]; host[k] = swap[k]; }
  try {
    const n0 = fileCalls();
    const r1 = await agent('apply-theme', { input: PRISM3 });
    const keys1: string[] = (r1?.result?.data?.conflicts ?? []).map((x: any) => x.key);
    ok(verdictOf(r1)?.ok === false && same(keys1, ['collection:color', `variable:color:${VAR}`, 'effect style:shadow/xs']) && !('chosen' in (r1?.result?.data ?? {}))
      && fileCalls() === n0 && theirs() === before,
      `apply/keys: a refused apply-theme gives each conflict its key in data.conflicts, and nothing is written (${JSON.stringify(r1?.result?.data)})`);
    // Skip the collection and its variable, Rename the style: the renamed name is someone else's, so refused again.
    const pick: Record<string, 'skip' | 'rename'> = { [keys1[0]]: 'skip', [keys1[1]]: 'skip', [keys1[2]]: 'rename' };
    const r2 = await agent('apply-theme', { input: PRISM3, collisions: pick });
    const keys2: string[] = (r2?.result?.data?.conflicts ?? []).map((x: any) => x.key);
    ok(verdictOf(r2)?.ok === false && same(keys2, ['effect style:shadow/xs (Prism3)']) && same(r2?.result?.data?.chosen, pick) && fileCalls() === n0 && theirs() === before,
      `apply/chosen: a Rename onto a taken name is refused again, naming it by key, with the choices already used in data.chosen, nothing written (${JSON.stringify(r2?.result?.data)})`);
    // Sent back with data.chosen and a choice for the new key: the pre-flight clears and the apply writes.
    const r3 = await agent('apply-theme', { input: PRISM3, collisions: { ...r2.result.data.chosen, [keys2[0]]: 'rename' } });
    const renamed = f.styles.effect.find((x) => x.name === 'shadow/xs (Prism3) (Prism3)');
    ok(verdictOf(r3)?.ok === true && !!renamed && renamed.effects?.length > 0 && theirs() === before
      && !f.collections.some((x) => x.name === 'color (Prism3)') && !f.vars.some((v) => v.name.startsWith('pds3/color/') && v.variableCollectionId !== col.id)
      && f.vars.some((v) => v.name === 'pds3/core/palette/white'),
      `apply/applies: sent back with data.chosen and the new key, the real apply writes: the color collection skipped, the style renamed beside the two it left alone (${verdictOf(r3)?.headline}; ${JSON.stringify(f.styles.effect.map((x) => x.name))})`);
  } finally {
    for (const k of Object.keys(swap)) host[k] = keep[k];
  }
}

/* ── Clean up's style-guide tables, for an agent ────────────────────────────────────────────────────────── */
section('panels-clean of tables — an agent removes only tables nobody changed, and only with style guides on None (#4994)');
{
  // The panel's side is the list its Clean up tab draws (`style-guide-catalog`'s `removable`). Tables are typed here and
  // signed with the plugin's own print, as a run leaves them. (mutations, each failing by name: the None check dropped →
  // `tables/kept`; every drawn table taken for an untouched one → `tables/count`, `tables/removed`; the save dropped →
  // `tables/version`; a refused save ignored → `tables/no version`; a table's result sent to the panel as the usage panels' → `tables/panel`)
  type Table = { id: string; name: string; type: 'FRAME'; x: number; y: number; width: number; height: number; children: any[]; parent: any; data: Record<string, string>; gone: boolean;
    getPluginData(k: string): string; setPluginData(k: string, v: string): void; findOne(p: (n: any) => boolean): any; findAll(p: (n: any) => boolean): any[]; remove(): void };
  const page: any = { id: 'P:tokens', name: 'Page 1', type: 'PAGE', children: [] as Table[], loadAsync: async () => undefined, getPluginData: () => '',
    findAllWithCriteria: (c: { types?: string[] }) => (c.types?.includes('FRAME') ? page.children.filter((n: Table) => !n.gone) : []) };
  const table = async (id: string, name: string, key: string): Promise<Table> => {
    const text = { id: `${id}:t`, type: 'TEXT', name: 'Value', characters: name, children: [], parent: null as unknown, getPluginData: () => '' };
    const t: Table = { id, name: `Style guide — ${name}`, type: 'FRAME', x: 10, y: 20, width: 100, height: 50, children: [text], parent: page, data: {}, gone: false,
      getPluginData: (k) => t.data[k] ?? '', setPluginData: (k, v) => { t.data[k] = v; }, findOne: (p) => (p(text) ? text : null), findAll: (p) => (p(text) ? [text] : []),
      remove: () => { t.gone = true; page.children.splice(page.children.indexOf(t), 1); } };
    text.parent = t;
    Object.assign(t.data, { 'prism3-style-guide': key, 'prism3-style-guide-mark': `P:tokens|${id}`, 'prism3-style-guide-at': '10,20', 'prism3-style-guide-print': await fingerprintOf(t as never) });
    page.children.push(t);
    return t;
  };
  const saved: string[] = [];
  let refuseSave = false;
  root.children.push(page);
  const wasSave = host.saveVersionHistoryAsync;
  host.saveVersionHistoryAsync = async (title: string) => { if (refuseSave) throw new Error('the version was refused'); saved.push(title); return { id: 'v' }; };
  try {
    const plain = await table('T:1', 'Ramp', KEYS[0]), edited = await table('T:2', 'Alt text', KEYS[1]), own = await table('T:3', 'Copy', KEYS[0]);
    edited.children[0].characters = 'our own note';
    own.data['prism3-style-guide-mark'] = 'P:tokens|T:1';
    const here = (): string[] => page.children.map((t: Table) => t.id);
    await agent('style-guide-select', { choice: 'all' });
    const hashOf = async (args: Record<string, unknown>): Promise<string> => (await agent('panels-clean', args))?.result?.data?.panelsClean?.previewHash;
    const kept = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: await hashOf({ of: 'tables' }) });
    ok(kept?.ok === false && verdictOf(kept)?.error === 'this file keeps style guides. Set Docs › Style guides to None first' && same(here(), ['T:1', 'T:2', 'T:3']) && saved.length === 0,
      `#4994 tables/kept: while the file keeps style guides, none is removed (${verdictOf(kept)?.error})`);
    await agent('style-guide-select', { choice: 'none' });
    posted.length = 0;
    await toMain({ type: 'style-guide-catalog-request' });
    await until(() => posted.some((m) => m.type === 'style-guide-catalog'));
    const { removable: offered, edited: listed0 } = posted.find((m) => m.type === 'style-guide-catalog')?.catalog ?? {};
    // (mutation: the edited ones left out of the catalog → `tables/edited`)
    ok(same(listed0, [{ id: 'T:2', name: 'Style guide — Alt text' }, { id: 'T:3', name: 'Style guide — Copy' }]), `Q-HE7 tables/edited: and Clean up's tab is told the edited one and the copy, apart (${JSON.stringify(listed0)})`);
    const count = await agent('panels-clean', { of: 'tables' });
    const v = verdictOf(count);
    ok(same(offered, [{ id: 'T:1', name: 'Style guide — Ramp' }]) && v?.drawn === 3 && v?.removable === 1 && same(v?.sets, [{ set: 'T:1', name: 'Style guide — Ramp', n: 1 }]) && here().length === 3,
      `#4994 tables/count: on None, Clean up and the agent list the one table nobody changed, by name, and remove nothing (${JSON.stringify({ offered, drawn: v?.drawn, sets: v?.sets })})`);
    ok(!posted.some((m) => m.type === 'panels-clean-result'), '#4994 tables/panel: the count is not sent to the panel, where it would read as the usage panels\'');
    refuseSave = true;
    const unsaved = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: count?.result?.data?.panelsClean?.previewHash });
    refuseSave = false;
    ok(unsaved?.ok === false && here().length === 3, `#4994 tables/no version: with the version refused, nothing is removed (${verdictOf(unsaved)?.error})`);
    // What the count listed is what the confirm takes. A duplicate of the file has the same layers by id, so a hash this
    // window never gave is refused even when the list is the same (the bridge's `clean/another file`).
    // (mutations: the hash not compared → `tables/changed`; not asked whether this window gave it → `tables/not given`)
    const none = await agent('panels-clean', { of: 'tables', confirm: true });
    const made = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: 'abcdef01' });
    const panelsHash = await hashOf({});
    const other = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: panelsHash });
    ok(none?.error?.code === 'bad-args' && /^nothing was removed: that previewHash isn't one a count in this window has given/.test(verdictOf(made)?.error ?? '') && !!panelsHash && other?.ok === false && here().length === 3 && saved.length === 0,
      `#4994 tables/not given: no hash, a made-up one and the usage panels' own are each refused, nothing removed or saved (${JSON.stringify([none?.error?.message, verdictOf(made)?.error, verdictOf(other)?.error])})`);
    const extra = await table('T:4', 'Another', KEYS[1]);
    const moved = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: count?.result?.data?.panelsClean?.previewHash });
    ok(/^nothing was removed: what can go has changed since the count/.test(verdictOf(moved)?.error ?? '') && here().length === 4 && saved.length === 0, `#4994 tables/changed: a table drawn since the count refuses the confirm (${verdictOf(moved)?.error})`);
    extra.remove();
    // What a person adds that the table's print doesn't read. (mutation: `carriesNotes` always false → `tables/notes`)
    const noted: Record<string, unknown> = {};
    for (const [k, v] of Object.entries({ annotations: [{ label: 'ask legal' }], reactions: [{ trigger: { type: 'ON_CLICK' } }], exportSettings: [{ format: 'PNG' }], devStatus: { type: 'READY_FOR_DEV' }, locked: true, rotation: 15 })) {
      for (const n of k === 'rotation' ? [plain] : [plain, plain.children[0]]) { (n as any)[k] = v; const c = verdictOf(await agent('panels-clean', { of: 'tables' })); if (c?.removable !== 0) noted[`${k} on ${n.type}`] = c?.removable; delete (n as any)[k]; }
    }
    ok(same(noted, {}), `#4994 tables/notes: an annotation, a prototype link, an export setting, a dev status, a lock or a turn keeps a table out of an agent's list, on the table or inside it (missed: ${JSON.stringify(noted)})`);
    const r = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: await hashOf({ of: 'tables' }) });
    const rv = verdictOf(r);
    ok(r?.ok === true && rv?.removed === 1 && rv?.kept === 2 && rv?.removable === 0 && plain.gone && !edited.gone && !own.gone && edited.children[0].characters === 'our own note',
      `#4994 tables/removed: the untouched table goes; the edited one and a designer's copy stay (${JSON.stringify({ removed: rv?.removed, kept: rv?.kept, left: here() })})`);
    ok(same(saved, ['Saved before Prism3 removed style guides']), `#4994 tables/version: a named version is saved first, once (${JSON.stringify(saved)})`);
    const again = await agent('panels-clean', { of: 'tables', confirm: true, previewHash: await hashOf({ of: 'tables' }) });
    ok(again?.ok === true && verdictOf(again)?.removed === 0 && saved.length === 1 && here().length === 2, `#4994 tables/again: with none left to remove, nothing is saved or removed (${JSON.stringify(verdictOf(again))})`);
    // #6015: the tables went, then the file could not be read: the answer still says how many went. (mutation: `gone` left at 0
    // → `tables/uncounted`)
    const last = await table('T:5', 'Last', KEYS[0]);
    const lastHash = await hashOf({ of: 'tables' });
    const real = edited.getPluginData;
    edited.getPluginData = (k) => { if (last.gone) throw new Error('the page went away'); return real(k); };
    const cut = verdictOf(await agent('panels-clean', { of: 'tables', confirm: true, previewHash: lastHash }));
    edited.getPluginData = real;
    ok(last.gone && cut?.ok === false && cut.removed === 1 && cut.uncounted === true && cut.error === 'the page went away', `#4994 tables/uncounted: a table removed before the file could no longer be read is still counted as removed (${JSON.stringify(cut)})`);
    // #7028: the panel's own Clean up, over a table the file no longer draws, typed on since it was listed. (mutations: the plugin
    // dropping the message's `untouched` → `panel/typed since`; not asking the choice again → `panel/kept again`)
    const press = async (id: string, untouched: string[]): Promise<any> => {
      posted.length = 0;
      await toMain({ type: 'style-guide-cleanup', ids: [id], untouched });
      await until(() => posted.some((m) => m.type === 'style-guide-cleanup-result'));
      return posted.find((m) => m.type === 'style-guide-cleanup-result');
    };
    const late = await table('T:5', 'Gone', `${KEYS[0]}-gone`);
    const listed = verdictOf(await agent('panels-clean', { of: 'tables' }))?.sets?.map((x: any) => x.set);
    late.children[0].characters = 'our own note';
    const typed = await press('T:5', ['T:5']);
    ok(same(listed, ['T:5']) && typed?.ok === false && same(typed.removed, []) && !late.gone && /1 not removed: Prism3 draws it again, or it was changed or deleted since$/.test(typed.summary), `#7028 panel/typed since: a table typed on after Clean up listed it stays, and the answer says so (${JSON.stringify([listed, typed?.summary])})`);
    const kept2 = await table('T:6', 'Gone too', `${KEYS[0]}-gone`);
    await agent('style-guide-select', { choice: 'all' });
    const back = await press('T:6', ['T:6']);
    ok(back?.ok === false && !kept2.gone, `#7028 panel/kept again: with style guides kept again, one listed under None stays (${back?.summary})`);
    const picked = await press('T:5', []);
    ok(picked?.ok === true && late.gone, `#7028 panel/picked: one a person picks from a run's offer goes, edited or not (${picked?.summary})`);
    const odd = await agent('panels-clean', { of: 'pages' });
    ok(odd?.error?.code === 'bad-args' && odd?.error?.message === 'panels-clean takes args.of: specs or tables, or none for the usage sheets', `#4994 tables/bad: another \`of\` is refused (${odd?.error?.message})`);
  } finally { root.children.splice(root.children.indexOf(page), 1); host.saveVersionHistoryAsync = wasSave; }
}

console.log(`\n${failed === 0 ? '✅ ALL PASS' : `❌ ${failed} FAILED`} — ${executed} assertions executed`);
process.exit(failed === 0 ? 0 : 1);
