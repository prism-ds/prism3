/**
 * AN OPEN PANEL NEVER PUTS AN OLD BRAND BACK (#6009), through the real `main.ts`.
 *
 *   npx tsx apps/plugin/test-brand-moved.ts
 *
 * The panel reads the file's brand once, as it opens. When a teammate or an agent then wrote another one, the next Update
 * file wrote the panel's old brand over it and answered "✓ applied". Now `main.ts` keeps the brand the FILE held when this
 * panel last read or wrote it, and the values its variables had. A Theme write from the panel stops when the file holds another one, before the version is
 * saved and again before the first write, and the panel offers to load the file's brand or replace it. An agent's
 * `apply-theme` is refused while the panel has unsaved edits, and sends the panel its brand once written.
 *
 * THE HOST is the shared file model (`file-shim.ts`). The teammate is `runApplyTheme` run straight on that model, which is
 * what a second person's copy of Prism3 does to the file, with nothing said to this panel. The agent goes through the
 * plugin's own dispatcher, over the panel's bridge message. In Figma a second window's variables were there and its saved brand
 * was not, as far as this panel could tell, so `otherWindow` in the shim holds the root's data back.
 *
 * INDEPENDENCE (docs/34): what the file holds is read from its shared data and its variables, never from the plugin's
 * verdict. The hues are typed here.
 *
 * Mutations this fails by name:
 *   · `stopTheme` dropped from the start of `applyTheme` AND from its `beforeWrite` → `#6009 teammate/stopped`;
 *   · dropped from `beforeWrite` alone → `#6009 moved during the version/stopped`;
 *   · the panel's brand compared in place of the file's last-read one → `#6009 import/written`;
 *   · `replace` not reading the brand the panel was told about → `#6009 replace/moved again`;
 *   · the unsaved-edits check dropped → `#6009 agent/refused over unsaved edits`;
 *   · the `restore-input` after an agent's write dropped → `#6009 agent/panel is sent the brand`;
 *   · the brand marked known when it is sent, not when the panel takes it → `#6009 load/not taken`, `#6009 agent/not taken`;
 *   · an answer to any number counted, not only the last brand sent → `#6009 load/late answer`;
 *   · the file's variables not compared (`valuesMoved` false) → `#6009 other window/stopped`;
 *   · the colors not held against the record at open (`recordAgrees` true) → `#6009 other window/opened after`;
 *   · a file that already holds the brand being written stopped too → `#6009 same brand/written`;
 *   · a stop's answer sent as a run that failed part-way → `#6009 #5828 moved during the version/modes`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { NS, storedInput } from './src/persist-figma';
import { EMISSION_KEY } from './src/theme-emission';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

console.log('An open panel never puts an old brand back (#6009)');

const base = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor) as BrandInput;
const withHue = (h: number, extra: object = {}): BrandInput => ({ ...structuredClone(base), anchors: { ...(base as any).anchors }, primary: { ...(base as any).primary, h }, ...extra }) as BrandInput;
const hueIn = (b: unknown): number | undefined => (b as { primary?: { h?: number } } | null)?.primary?.h;
if (typeof hueIn(base) !== 'number') throw new Error('premise: the example brand has a primary hue');

const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const r of themePlans(base).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];

const posted: any[] = [];
let versions = 0;
let onVersion: (() => Promise<void> | void) | null = null;
const root = { ...file.root, name: 'shared file', type: 'DOCUMENT', children: [] as unknown[], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined };
Object.defineProperty(file, 'root', { value: root });
Object.assign(file, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  notify: () => ({ cancel: () => undefined }),
  getNodeByIdAsync: async () => null,
  loadAllPagesAsync: async () => undefined,
  saveVersionHistoryAsync: async () => { versions++; const f = onVersion; onVersion = null; await f?.(); return { id: 'v' }; },
});
const g = globalThis as Record<string, unknown>;
g.PRISM3_DEV = false;
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-23T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

/** A teammate's Update file: the same write, from another copy of Prism3. */
const teammate = async (b: BrandInput): Promise<void> => {
  const r = await runApplyTheme(b, file as any);
  if (!r.guarded.ok) throw new Error('premise: the teammate\'s Theme write ran');
};
await teammate(withHue(195));
await import('./src/main');

const toMain = (msg: unknown): void => (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage(msg);
const realTimeout = globalThis.setTimeout;
const until = async (find: () => any, ms = 120_000): Promise<any> => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const r = find(); if (r) return r; await new Promise((res) => realTimeout(res, 2)); }
  return null;
};
const send = async (msg: unknown, ...kinds: string[]): Promise<any> => { posted.length = 0; toMain(msg); return until(() => posted.find((m) => kinds.includes(m?.type) || m?.type === 'refused')); };
const held = (): BrandInput | null => storedInput(file.root as any);
/** Every variable's values, so "nothing was written" is read off the file. */
const values = (): string => JSON.stringify(file.vars.filter((v: any) => !v.removed).map((v: any) => [v.name, v.valuesByMode]));
let seq = 0;
const due = (input: BrandInput, unsaved?: boolean) => send({ type: 'due-request', input, seq: ++seq, ...(unsaved === undefined ? {} : { unsaved }) }, 'file-due');

/* ── the panel opens on 195 ── */
const opened = await send({ type: 'ui-ready' }, 'restore-input');
ok(hueIn(opened?.input) === 195, `premise: the panel opens on the file's brand, hue 195 (${hueIn(opened?.input)})`);

/* ── a teammate's change ── */
console.log('\na teammate changes the brand while the panel is open');
await teammate(withHue(300));
const wasValues = values();
versions = 0;
const mine = withHue(195, { density: 'compact' });
const r1 = await send({ type: 'apply-theme', input: mine }, 'apply-result');
ok(r1?.ok === false && hueIn(held()) === 300 && values() === wasValues && versions === 0,
  `#6009 teammate/stopped: the panel's Update file writes nothing over the teammate's brand (ok ${r1?.ok}, "${r1?.headline}", the file holds hue ${hueIn(held())}, ${versions} versions)`);
ok(r1?.brandMoved?.loadable === true && /changed/.test(String(r1?.summary)) && /Nothing was written/.test(String(r1?.summary)),
  `#6009 teammate/offered: the refusal says the file's brand changed, and offers to load it (${JSON.stringify(r1?.brandMoved)}, "${r1?.summary}")`);
const again = await send({ type: 'apply-theme', input: mine }, 'apply-result');
ok(again?.ok === false && hueIn(held()) === 300, `#6009 teammate/stopped twice: asking again without choosing is stopped again (${again?.ok}, hue ${hueIn(held())})`);

/* ── Replace it ── */
await teammate(withHue(30));
const r2 = await send({ type: 'apply-theme', input: mine, replace: true }, 'apply-result');
ok(r2?.ok === false && hueIn(held()) === 30,
  `#6009 replace/moved again: Replace covers the brand the panel was told about, not one written since (${r2?.ok}, hue ${hueIn(held())})`);
const r3 = await send({ type: 'apply-theme', input: mine, replace: true }, 'apply-result');
ok(r3?.ok === true && hueIn(held()) === 195 && versions === 1, `#6009 replace/written: Replace then writes the panel's brand, after one saved version (${r3?.ok}, hue ${hueIn(held())}, ${versions} versions)`);
ok(!('modes' in r1) && r3?.modes === 'written', `#6009 #5828 modes/said: a stopped write says nothing of the modes it named, and Replace says they are written (${r1?.modes}, ${r3?.modes})`);

/* ── the panel's own writes, and an imported brand ── */
console.log('\nthe panel\'s own work is not stopped');
const r4 = await send({ type: 'apply-theme', input: withHue(200) }, 'apply-result');
ok(r4?.ok === true && hueIn(held()) === 200, `#6009 own/written: a second Update file after its own first is not stopped (${r4?.ok}, hue ${hueIn(held())})`);
const other = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor) as BrandInput;
(other as any).name = 'Imported';
await due(withHue(10));
const r5 = await send({ type: 'apply-theme', input: { ...other, primary: { ...(other as any).primary, h: 100 } } as BrandInput }, 'apply-result');
ok(r5?.ok === true && hueIn(held()) === 100, `#6009 import/written: a brand unlike both the file's and the one last on screen still applies (${r5?.ok}, hue ${hueIn(held())})`);

/* ── Load the file's brand ── */
await teammate(withHue(310));
const r6 = await send({ type: 'apply-theme', input: withHue(100) }, 'apply-result');
const loaded = await send({ type: 'saved-input-request' }, 'saved-input');
// The panel's engine refused it: nothing says it was taken, so the next write is stopped again.
const r7a = await send({ type: 'apply-theme', input: withHue(311) }, 'apply-result');
ok(r7a?.ok === false && hueIn(held()) === 310, `#6009 load/not taken: a brand sent but never put on screen is not one the panel knows (${r7a?.ok}, hue ${hueIn(held())})`);
toMain({ type: 'brand-taken', sent: loaded?.sent });
const r7 = await send({ type: 'apply-theme', input: withHue(311) }, 'apply-result');
ok(r6?.ok === false && hueIn(loaded?.input) === 310 && r7?.ok === true && hueIn(held()) === 311,
  `#6009 load/then written: after the panel loads the file's brand, an edit to it applies (${r6?.ok}, loaded ${hueIn(loaded?.input)}, ${r7?.ok}, hue ${hueIn(held())})`);

// Two loads, with the teammate writing between them: the answer to the first says nothing about the second.
await teammate(withHue(320));
const first = await send({ type: 'saved-input-request' }, 'saved-input');
await teammate(withHue(330));
const second = await send({ type: 'saved-input-request' }, 'saved-input');
toMain({ type: 'brand-taken', sent: first?.sent });
const r7b = await send({ type: 'apply-theme', input: withHue(321) }, 'apply-result');
ok(hueIn(first?.input) === 320 && hueIn(second?.input) === 330 && r7b?.ok === false && hueIn(held()) === 330,
  `#6009 load/late answer: an answer about an earlier brand doesn't count for the one sent since (${r7b?.ok}, hue ${hueIn(held())})`);

/* ── someone wrote the very brand the panel writes ── */
await teammate(withHue(305));
const rs = await send({ type: 'apply-theme', input: withHue(305) }, 'apply-result');
ok(rs?.ok === true && !rs?.brandMoved, `#6009 same brand/written: a file that already holds the brand being written has nothing to lose (${rs?.ok}, ${JSON.stringify(rs?.brandMoved)})`);

/* ── the change lands while the version saves ── */
onVersion = () => teammate(withHue(40));
const r8 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(r8?.ok === false && !!r8?.brandMoved && hueIn(held()) === 40,
  `#6009 moved during the version/stopped: a brand written while the version saved is not written over (${r8?.ok}, hue ${hueIn(held())})`);
ok(!('modes' in r8), `#6009 #5828 moved during the version/modes: no mode was renamed, so none is said to be, even in part (${r8?.modes})`);

/* ── a brand this build can't read ── */
const good = file.root.getSharedPluginData(NS, 'brandInput');
file.root.setSharedPluginData(NS, 'brandInput', JSON.stringify({ v: 9999, input: { from: 'a newer build' } }));
const r9 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(r9?.ok === false && r9?.brandMoved?.loadable === false && !/Load the file/.test(r9.summary), `#6009 unreadable/not loadable: a changed brand this build can't read stops too, with no offer to load it (${r9?.ok}, ${JSON.stringify(r9?.brandMoved)})`);
file.root.setSharedPluginData(NS, 'brandInput', '');
const r9b = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(r9b?.ok === false && r9b?.brandMoved?.variables === true, `#6009 no brand/variables moved: with no saved brand, variables someone else wrote are still theirs, so it asks (${r9b?.ok}, ${JSON.stringify(r9b?.brandMoved)})`);
await send({ type: 'apply-theme', input: withHue(312), replace: true }, 'apply-result');
file.root.setSharedPluginData(NS, 'brandInput', '');
const r10 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(good !== '' && r10?.ok === true && hueIn(held()) === 312, `#6009 no brand/written: a file whose brand is gone holds nothing to replace, so the panel's applies (${r10?.ok}, hue ${hueIn(held())})`);

/* ── another window, whose saved brand has not reached this one (the live check at d5308b9b) ── */
console.log('\nanother window writes a brand, and only its variables reach this one');
const inWindow = async (h: number): Promise<{ deliver(): void }> => {
  const w = file.otherWindow();
  const r = await runApplyTheme(withHue(h), w.host as any);
  if (!r.guarded.ok || hueIn(storedInput(w.host.root)) !== h) throw new Error('premise: the other window wrote its brand');
  return w;
};
const kept312 = hueIn(held());
const other2 = await inWindow(140);
const theirs = values();
versions = 0;
const w1 = await send({ type: 'apply-theme', input: withHue(312, { density: 'compact' }) }, 'apply-result');
ok(kept312 === 312 && hueIn(held()) === 312 && w1?.ok === false && values() === theirs && versions === 0,
  `#6009 other window/stopped: with the saved brand here still the old one, the variables show the change, and nothing is written over them (${w1?.ok}, "${w1?.headline}", ${versions} versions)`);
ok(w1?.brandMoved?.loadable === false && w1?.brandMoved?.variables === true && !/Load the file/.test(String(w1?.summary)),
  `#6009 other window/not offered to load: the saved brand here is the old one (${JSON.stringify(w1?.brandMoved)})`);
const stale = await send({ type: 'saved-input-request' }, 'saved-input');
toMain({ type: 'brand-taken', sent: stale?.sent });
const w2 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(hueIn(stale?.input) === 312 && w2?.ok === false && values() === theirs, `#6009 other window/reset: Reset to the old saved brand does not make the other window's variables known (${w2?.ok})`);
toMain({ type: 'ui-ready' });
await until(() => posted.find((m) => m?.type === 'restore-input'));
const w3 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(w3?.ok === false && values() === theirs, `#6009 other window/opened after: a panel opened on the old saved brand beside the new variables asks too (${w3?.ok})`);
other2.deliver();
const w4 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(w4?.ok === false && w4?.brandMoved?.loadable === true, `#6009 other window/arrived: once the saved brand is here, it can be loaded (${JSON.stringify(w4?.brandMoved)})`);
const w5 = await send({ type: 'apply-theme', input: withHue(312), replace: true }, 'apply-result');
ok(w5?.ok === true && hueIn(held()) === 312, `#6009 other window/replace: Replace it writes the panel's brand (${w5?.ok}, hue ${hueIn(held())})`);
await inWindow(150);
const w6 = await send({ type: 'apply-theme', input: withHue(313) }, 'apply-result');
const w7 = await send({ type: 'apply-theme', input: withHue(313), replace: true }, 'apply-result');
const w8 = await send({ type: 'apply-theme', input: withHue(314) }, 'apply-result');
ok(w6?.ok === false && w7?.ok === true && w8?.ok === true && hueIn(held()) === 314, `#6009 other window/replace unread: Replace works with no saved brand to go by, and the next write does not ask (${w6?.ok}, ${w7?.ok}, ${w8?.ok}, hue ${hueIn(held())})`);
onVersion = async () => { await inWindow(160); };
const w9 = await send({ type: 'apply-theme', input: withHue(315) }, 'apply-result');
ok(w9?.ok === false && !('modes' in w9) && w9?.brandMoved?.variables === true, `#6009 other window/during the version: variables that arrive while the version saves stop the write (${w9?.ok})`);
await send({ type: 'apply-theme', input: withHue(312), replace: true }, 'apply-result');
const core = file.collections.find((c: any) => c.name === 'core');
file.createVariable('mine/1', core, 'FLOAT').setValueForMode(core.modes[0].modeId, 4);
const w10 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
const added = file.createVariable('theirs/1', core, 'FLOAT');
added.description = 'As Theme describes its own.';
const w11 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
added.remove();
ok(w10?.ok === true && w11?.ok === false, `#6009 other window/new variable: one a person adds stops nothing, and one another window's Theme added does (${w10?.ok}, ${w11?.ok})`);

/* ── an agent ── */
console.log('\nan agent applies a theme while the panel is open');
let n = 0;
const agent = async (input: BrandInput): Promise<any> => {
  posted.length = 0;
  const id = `a${++n}`;
  const p = until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === id)?.result);
  toMain({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', issuedAt: new Date().toISOString(), args: { input } } });
  return p;
};
toMain({ type: 'agent-link', on: true });
await due(withHue(312), false);
const a1 = await agent(withHue(50));
const sent = posted.filter((m) => m.type === 'restore-input');
ok(a1?.ok === true && hueIn(held()) === 50, `premise: with nothing unsaved in the panel, the agent's brand is written (${a1?.ok}, ${JSON.stringify(a1?.error)}, hue ${hueIn(held())})`);
ok(sent.length === 1 && hueIn(sent[0].input) === 50, `#6009 agent/panel is sent the brand: once, the one the file holds (${sent.length}, hue ${hueIn(sent[0]?.input)})`);
const r11a = await send({ type: 'apply-theme', input: withHue(51) }, 'apply-result');
ok(r11a?.ok === false && hueIn(held()) === 50, `#6009 agent/not taken: held behind a fresh edit, the agent's brand is not written over without asking (${r11a?.ok}, hue ${hueIn(held())})`);
toMain({ type: 'brand-taken', sent: sent[0]?.sent });
const r11 = await send({ type: 'apply-theme', input: withHue(51) }, 'apply-result');
ok(r11?.ok === true && hueIn(held()) === 51, `#6009 agent/then the panel writes: an edit made on the agent's brand applies (${r11?.ok}, hue ${hueIn(held())})`);

await due(withHue(60), true);
versions = 0;
const a2 = await agent(withHue(70));
const v2 = a2?.result?.verdict;
ok(a2?.ok === false && hueIn(held()) === 51 && versions === 0 && !posted.some((m) => m.type === 'restore-input'),
  `#6009 agent/refused over unsaved edits: nothing is written, and the panel keeps its edits (${a2?.ok}, hue ${hueIn(held())}, ${versions} versions)`);
ok(v2?.headline === '✗ not applied' && String(v2?.summary).startsWith("Not saved — Theme has changes that aren't in the file yet. Run Update file or discard them, then send this again.") && a2?.result?.data?.refusals?.[0]?.reason === 'theme-unsaved',
  `#6009 agent/told why: the set-override refusal's words and reason (${JSON.stringify(v2?.summary)}, ${a2?.result?.data?.refusals?.[0]?.reason})`);

// The panel's brand differs from the file's, but the panel holds no edits of its own: a teammate moved the file.
await due(withHue(51), false);
await teammate(withHue(80));
const a3 = await agent(withHue(90));
ok(a3?.ok === true && hueIn(held()) === 90, `#6009 agent/no edits to lose: a file a teammate moved is not read as the panel's unsaved edits (${a3?.ok}, hue ${hueIn(held())})`);

// An edit made while the agent writes, past its check: the write lands, the panel keeps the edit, and its next Update file asks.
await due(withHue(90), false);
const create = (file as any).getLocalTextStylesAsync;
let edited = false;
(file as any).getLocalTextStylesAsync = async (...a: unknown[]) => {
  if (!edited && hueIn(held()) === 90 && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { edited = true; toMain({ type: 'due-request', input: withHue(91), seq: ++seq, unsaved: true }); }
  return create(...a);
};
const a4 = await agent(withHue(120));
(file as any).getLocalTextStylesAsync = create;
const kept = !posted.some((m) => m.type === 'restore-input');
const r12 = await send({ type: 'apply-theme', input: withHue(91) }, 'apply-result');
ok(edited && a4?.ok === true && kept && r12?.ok === false && !!r12?.brandMoved && hueIn(held()) === 120,
  `#6009 agent/edit made meanwhile: an edit made while the agent writes is not reloaded over, and Update file then asks (edited ${edited}, agent ${a4?.ok}, kept ${kept}, ${r12?.ok}, hue ${hueIn(held())})`);

console.log(`\n${executed - failed}/${executed} open-panel brand assertions passed.`);
process.exit(failed ? 1 : 0);   // the agent link's poll is still scheduled
