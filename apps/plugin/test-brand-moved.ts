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
 * Every operation, interleaved with another window at each of its waits, is `test-brand-interleaved.ts`.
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
 *   · the stamp not asked at open (`heldAgrees` true) → `#6009 other window/opened after`, `#6009 density/opened after`;
 *   · the styles not read (`kinds` empty) → `#6009 shadow/open panel`, `#6009 gradient/opened after`;
 *   · a read that failed counted as nothing moved → `#6009 can't tell/unread at the write`, and with the one at open counted as known
 *     → `…/unread at open` too (that alone changes nothing: the check at the write asks whenever either was unread);
 *   · no stamp counted as the brand's → `#6009 can't tell/no stamp`;
 *   · `set-override` not stopped in `stopTheme` → `#6009 set-override/stopped`; its preview not asked → `…/preview`; the brand
 *     its changes were made on not compared → `…/during the version, brand`;
 *   · the check's pace dropped → `#6009 cost/paced`; every variable's marks read each time → `#6009 cost/reads`;
 *   · a file that already holds the brand being written stopped too → `#6009 same brand/written`;
 *   · a blank stamp believed (`heldAgrees` true when it reads empty) → `#6009 mid-write/variables new, brand old, stamp blank`;
 *   · Undo reset not told to the host, or not heard (`msg.undone`) → `#6009 undo/after Load`; heard, but not kept past a write that was
 *     running (`undone`) → `#6009 undo/during the write`;
 *   · a stop's answer sent as a run that failed part-way → `#6009 #5828 moved during the version/modes`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { NS, storedInput } from './src/persist-figma';
import { EMISSION_KEY } from './src/theme-emission';
import { COMING_KEY, HELD_KEY, readValues } from './src/file-moved';
import * as store from '../studio/src/state/store';
import * as FB from '../studio/src/state/file-brands';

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

/* ── what the other window changed was not a color, or no variable at all ── */
console.log('\nanother window changes sizes, text or styles');
await due(withHue(312), false);
/** The panel's own write of `b`, over whatever is there: the start of each case. */
const settle = async (b: BrandInput): Promise<void> => {
  let r = await send({ type: 'apply-theme', input: b }, 'apply-result');
  if (r?.brandMoved) r = await send({ type: 'apply-theme', input: b, replace: true }, 'apply-result');
  if (r?.ok !== true) throw new Error(`premise: the panel's brand is written (${r?.headline})`);
};
const reopen = async (): Promise<void> => { await send({ type: 'ui-ready' }, 'restore-input'); };
/** Every style as the file holds it, by kind. */
const styles = (): string => JSON.stringify(Object.entries(file.styles).map(([k, l]) => [k, l.map((x: any) => [x.name, x.effects, x.paints, x.layoutGrids, x.fontName, x.fontSize, x.lineHeight, x.letterSpacing, x.textCase, x.boundVariables])]));
const windowWrites = async (b: BrandInput): Promise<{ deliver(): void }> => {
  const w = file.otherWindow();
  if (!(await runApplyTheme(b, w.host as any)).guarded.ok) throw new Error('premise: the other window wrote its brand');
  return w;
};
const gradient = (angle: number): object => ({ gradients: [{ name: 'brand', kind: 'linear', angle, stops: [{ palette: 'primary', step: 600, position: 0 }, { palette: 'primary', step: 300, position: 1 }] }] });
file.faces.push(...file.faces.map((f) => ({ family: 'Other Face', style: f.style })));
const FAMILY = { typography: { ...(base as any).typography, families: { display: 'Other Face', title: 'Other Face', body: 'Other Face', label: 'Other Face', caption: 'Other Face', eyebrow: 'Other Face' } } };
for (const [name, mineIs, theirsIs, stylesOnly] of [
  ['density', {}, { density: 'compact' }, false],
  ['radius', {}, { radiusScale: 2 }, false],
  ['text', {}, FAMILY, false],
  ['shadow', {}, { shadow: { softness: 1.8 } }, true],
  ['gradient', gradient(135), gradient(45), true],
] as const) {
  const A = withHue(312, mineIs), B = withHue(312, theirsIs);
  await settle(A);
  const was = [values(), styles()];
  await windowWrites(B);
  const now = [values(), styles()];
  if (now.join() === was.join() || (stylesOnly && now[0] !== was[0])) throw new Error(`premise: ${name} moves ${stylesOnly ? 'styles alone' : 'the file'}`);
  const open = await send({ type: 'apply-theme', input: A }, 'apply-result');
  ok(open?.ok === false && open?.brandMoved?.variables === true && [values(), styles()].join() === now.join(), `#6009 ${name}/open panel: another window's change is asked about, and stays (${open?.ok}, ${JSON.stringify(open?.brandMoved)})`);
  await reopen();
  const late = await send({ type: 'apply-theme', input: A }, 'apply-result');
  ok(late?.ok === false && late?.brandMoved?.variables === true && [values(), styles()].join() === now.join(), `#6009 ${name}/opened after: a panel opened on the old saved brand asks too (${late?.ok}, ${JSON.stringify(late?.brandMoved)})`);
}
await settle(withHue(312));
await reopen();
const quiet = await send({ type: 'apply-theme', input: withHue(312, { density: 'compact' }) }, 'apply-result');
ok(quiet?.ok === true, `#6009 opened after/nothing moved: a panel opened on a file as Theme left it does not ask (${quiet?.ok}, ${JSON.stringify(quiet?.brandMoved)})`);

/* ── the plugin can't tell ── */
console.log('\nthe plugin can\'t tell, so it asks');
const realVars = (file as any).getLocalVariablesAsync;
const unreadable = (on: boolean): void => { (file as any).getLocalVariablesAsync = on ? async () => { throw new Error('the host would not say'); } : realVars; };
await settle(withHue(312));
await windowWrites(withHue(20));
const at20 = values();
unreadable(true);
await reopen();
await send({ type: 'saved-input-request' }, 'saved-input');   // answered once the read made at open has ended
unreadable(false);
const c1 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(c1?.ok === false && c1?.brandMoved?.variables === true && values() === at20, `#6009 can't tell/unread at open: variables it couldn't read as it opened are not taken as known (${c1?.ok}, ${JSON.stringify(c1?.brandMoved)})`);
await settle(withHue(312));
const at312 = values();
unreadable(true);
const c2 = await send({ type: 'apply-theme', input: withHue(313) }, 'apply-result');
unreadable(false);
ok(c2?.ok === false && c2?.brandMoved?.variables === true && values() === at312, `#6009 can't tell/unread at the write: variables it can't read now are asked about (${c2?.ok}, ${JSON.stringify(c2?.brandMoved)}, "${c2?.summary}")`);
file.root.setSharedPluginData(NS, HELD_KEY, '');
await reopen();
const c3 = await send({ type: 'apply-theme', input: withHue(313) }, 'apply-result');
ok(c3?.ok === false && c3?.brandMoved?.variables === true, `#6009 can't tell/no stamp: a file another tool or an older Prism3 wrote is asked about (${c3?.ok}, ${JSON.stringify(c3?.brandMoved)})`);

/* ── an agent's set-override, which writes the whole saved brand ── */
console.log('\nan agent saves a color override');
const override = async (confirm: boolean, previewHash?: string): Promise<any> => {
  posted.length = 0;
  const id = `o${++n}`;
  toMain({ type: 'agent-command', command: { v: 1, id, cmd: 'set-override', issuedAt: new Date().toISOString(), args: { changes: [{ mode: 'light', role: 'interactive.primary.border.rest', palette: 'primary', step: '700' }], confirm, ...(previewHash ? { previewHash } : {}) } } });
  return until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === id)?.result);
};
const why = (r: any): string => r?.result?.data?.refusals?.[0]?.reason;
await settle(withHue(312));
await due(withHue(312), false);
const o1 = await override(false);
const hash = o1?.result?.data?.previewHash;
ok(o1?.ok === true && typeof hash === 'string', `premise: with nothing moved, the override previews (${o1?.ok}, ${JSON.stringify(o1?.error)})`);
await windowWrites(withHue(140));
const at140 = values();
versions = 0;
const o2 = await override(true, hash);
ok(o2?.ok === false && why(o2) === 'file-moved' && values() === at140 && versions === 0, `#6009 set-override/stopped: one border color doesn't bring the old brand's palette back (${o2?.ok}, ${why(o2)}, ${versions} versions, "${o2?.result?.verdict?.summary}")`);
const o3 = await override(false);
ok(o3?.ok === false && why(o3) === 'file-moved', `#6009 set-override/preview: told at the preview too (${o3?.ok}, ${why(o3)})`);
await settle(withHue(312));
let at = '';
for (const [name, other] of [['variables', () => windowWrites(withHue(150))], ['brand', () => teammate(withHue(160))]] as const) {
  await due(withHue(312), false);
  onVersion = async () => { await other(); at = values(); };
  const o4 = await override(true, hash);
  ok(o4?.ok === false && why(o4) === 'file-moved' && at !== '' && values() === at, `#6009 set-override/during the version, ${name}: what arrives while the version saves stops it (${o4?.ok}, ${why(o4)})`);
  await settle(withHue(312));
}
await due(withHue(312), false);
const o5 = await override(true, hash);
ok(o5?.ok === true && (held() as any)?.overrides?.light?.['interactive.primary.border.rest']?.step === '700', `#6009 set-override/written: with the file as Theme left it, the override is saved (${o5?.ok}, ${why(o5)})`);
toMain({ type: 'brand-taken', sent: posted.find((m) => m.type === 'restore-input')?.sent });
const o6 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(o6?.ok === true, `#6009 set-override/then the panel writes: its own write is known (${o6?.ok}, ${JSON.stringify(o6?.brandMoved)})`);

const all = await readValues(file as any);
const wrote = themePlans(withHue(312));
const planned = wrote.stylesPlan.effects.length + wrote.stylesPlan.paints.length + wrote.gridPlan.length + wrote.textPlan.length;
const known = file.vars.filter((v: any) => all?.themed.has(v.id)).length;
ok(known === file.vars.filter((v: any) => v.name !== 'mine/1').length && Object.values(file.styles).flat().filter((x: any) => all?.themed.has(x.id)).length >= planned, `#6009 read/all of it: every variable (${known}) and every style (${planned} planned) Theme wrote is one the check knows as Theme's`);

/* ── Update pressed while the other window is still writing ── */
console.log('\nUpdate file pressed while the other window is still writing');
// Measured in Figma on 2026-12-27: the variables land first, the saved brand and the stamp 5 to 7 seconds later, and the stamp reads
// blank for up to a second before the new one. Each moment is laid on the file by hand, from a whole write.
{
  const A = withHue(312), B = withHue(140, { shadow: { softness: 1.8 } }), mineNow = withHue(312, { density: 'compact' });
  const rootNow = (): Map<string, string> => new Map(file.rootData);
  const layRoot = (from: Map<string, string>, blank = false): void => { file.rootData.clear(); for (const [k, v] of from) file.rootData.set(k, v); if (blank) file.rootData.set(`${NS}/${HELD_KEY}`, ''); };
  for (const [name, brand, blank, loadable] of [
    ['variables new, brand and stamp old', 'old', false, false],
    ['variables new, brand old, stamp blank', 'old', true, false],
    ['variables and brand new, stamp blank', 'new', true, true],
  ] as const) {
    const lands = async (): Promise<{ deliver(): void; now: string }> => {
      await settle(A);
      const old = rootNow(), w = await windowWrites(B);
      w.deliver();
      const whole = rootNow();
      layRoot(brand === 'old' ? old : whole, blank);
      return { deliver: () => layRoot(whole), now: [values(), styles()].join() };
    };
    const kept = (now: string): boolean => [values(), styles()].join() === now;
    const o = await lands();
    versions = 0;
    const open = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
    ok(open?.ok === false && open?.brandMoved?.loadable === loadable && versions === 0 && kept(o.now), `#6009 mid-write/${name}: an open panel asks, and nothing is written (${open?.ok}, ${JSON.stringify(open?.brandMoved)})`);
    // The rest of the other window's write lands after the question: Replace was about the file as it was then.
    o.deliver();
    const late = await send({ type: 'apply-theme', input: mineNow, replace: true }, 'apply-result');
    ok(brand === 'new' ? late?.ok === true : late?.ok === false && late?.brandMoved?.loadable === true && kept(o.now), `#6009 mid-write/${name}, then Replace: ${brand === 'new' ? 'the same brand, so it is written' : 'a saved brand that landed since is asked about again'} (${late?.ok}, ${JSON.stringify(late?.brandMoved)})`);
    const p = await lands();
    await reopen();
    const after = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
    ok(after?.ok === false && !!after?.brandMoved && kept(p.now), `#6009 mid-write/${name}, opened then: a panel opened at that moment asks too (${after?.ok}, ${JSON.stringify(after?.brandMoved)})`);
  }
}

/* ── a file with several brands, and what moves no variable or style ── */
console.log('\na file with several brands');
// A removed brand's mode and colors stay in the file for Clean up (#4472), so only the saved brand shows that it went, and Theme
// writes that last. Theme says which brand it is writing before its first variable (`COMING_KEY`). Three moments, laid by hand:
//   started   what the other window has written is here, with its first word, and its saved brand is not;
//   word      its first word alone is here;
//   arrived   all of it is here.
// The brands are made by Studio's own Add, Rename and Remove. Mutations: the word not written, or not looked at (`onItsWay`) →
// `#6009 brands/remove one, started`; the word after a write that stopped read from the file, not its own → `#6009 brands/another
// window's word`; `customModes` left out of `brandMark` and
// `markOf` → `#6009 brands/bare mode removed, arrived`.
{
  store.initSession(structuredClone(EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3!, { kind: 'example', id: 'prism3' });
  const now = (): BrandInput => { store.rebuild(); if (store.lastError) throw new Error(`premise: ${store.lastError}`); return structuredClone(store.brandState); };
  const from = (b: BrandInput): void => store.initSession(structuredClone(b), { kind: 'file' });
  const two = now(), slug = FB.addBrandCopy('Prism3')!, three = now();
  FB.removeBrand(slug); const removed = now();
  from(three); const renamedAs = FB.renameBrand(slug, 'Harvest', 'Prism3'); const renamed = now();
  from(two); const [last] = FB.addedBrands(); FB.removeBrand(last!); const none = now();
  if (!slug || renamedAs.line || !last || new Set([two, three, renamed, none].map((b) => JSON.stringify(b))).size !== 4) throw new Error('premise: Studio added, renamed and removed a brand');
  const was = file.faces;
  file.faces = [...was, ...themePlans(three).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }))];
  // Every brand's modes are in the file from here on, as they are in one whose brands came and went.
  await settle(three); await settle(renamed);
  const WORD = `${NS}/${COMING_KEY}`;
  for (const [name, A, B, quiet] of [
    ['add', two, three, false], ['put back', removed, three, false], ['rename', three, renamed, false], ['remove one', three, removed, false], ['remove the last', two, none, false],
    // A mode with nothing of its own yet, so the list of modes is all that tells the two brands apart.
    ['bare mode removed', { ...two, customModes: [...(two.customModes ?? []), { name: 'promo', base: 'light' }] } as BrandInput, two, false],
    ['name', two, { ...two, name: 'Another name' }, true], ['border weight', two, { ...two, borderWeight: (two as any).borderWeight === 'thick' ? 'thin' : 'thick' }, true],
  ] as [string, BrandInput, BrandInput, boolean][]) {
    const mineNow = { ...structuredClone(A), density: 'compact' } as BrandInput;
    for (const at of ['started', 'word', 'arrived'] as const) for (const opened of [false, true]) {
      if (opened && at !== 'started') continue;   // arrived, it opens on the other window's brand and knows it
      await settle(A);
      const before = values(), old = new Map(file.rootData), vars = new Map(file.vars.map((v: any) => [v.id, structuredClone(v.valuesByMode)]));
      const w = await windowWrites(B);
      if (quiet && values() !== before) throw new Error(`premise: ${name} moves no variable`);
      w.deliver();
      const word = file.rootData.get(WORD) ?? '';
      if (at !== 'arrived') { file.rootData.clear(); for (const [k, v] of old) file.rootData.set(k, v); if (word) file.rootData.set(WORD, word); }
      if (at === 'word') for (const v of file.vars as any[]) if (vars.has(v.id)) v.valuesByMode = structuredClone(vars.get(v.id));
      if (opened) await reopen();
      const here = values(), saved = JSON.stringify(held());
      versions = 0;
      const said = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
      ok(said?.ok === false && said?.brandMoved?.loadable === (at === 'arrived') && versions === 0 && values() === here && JSON.stringify(held()) === saved,
        `#6009 brands/${name}, ${at}${opened ? ', opened then' : ''}: Update file asks, and nothing is written (${said?.ok}, ${JSON.stringify(said?.brandMoved)})`);
      if (at === 'started' && !opened) {
        const rep = await send({ type: 'apply-theme', input: mineNow, replace: true }, 'apply-result'), next = await send({ type: 'apply-theme', input: A }, 'apply-result');
        ok(rep?.ok === true && next?.ok === true, `#6009 brands/${name}, Replace: the answer is taken, and the next Update file doesn't ask (${rep?.ok}, ${next?.ok})`);
      }
    }
  }
  // The word lands while the version is saved.
  await settle(three);
  const word = file.rootData.get(WORD) ?? '';
  onVersion = () => { file.rootData.set(WORD, '0'.repeat(word.length || 8)); };
  const mid = await send({ type: 'apply-theme', input: { ...three, density: 'compact' } }, 'apply-result');
  ok(mid?.ok === false && !!mid?.brandMoved, `#6009 brands/during the version: another write that starts while the version saves stops this one (${mid?.ok})`);
  // This window's own write that stopped part-way left its word: it finishes without asking.
  await settle(three);
  const grid = (file as any).getLocalGridStylesAsync;
  let once = false;
  (file as any).getLocalGridStylesAsync = async (...a: unknown[]) => { if (!once && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { once = true; throw new Error('the host stopped'); } return grid.apply(file, a); };
  const part = await send({ type: 'apply-theme', input: removed }, 'apply-result');
  (file as any).getLocalGridStylesAsync = grid;
  const done = await send({ type: 'apply-theme', input: removed }, 'apply-result');
  ok(once && part?.ok === false && done?.ok === true, `#6009 brands/own part-way: a write of this window's that stopped is finished without a question (${part?.ok}, ${done?.ok}, ${JSON.stringify(done?.brandMoved)})`);
  // Another window's word that lands as this one's write stops is not taken for its own.
  await settle(three);
  once = false;
  (file as any).getLocalGridStylesAsync = async (...a: unknown[]) => { if (!once && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { once = true; file.rootData.set(WORD, '0'.repeat(8)); throw new Error('the host stopped'); } return grid.apply(file, a); };
  await send({ type: 'apply-theme', input: removed }, 'apply-result');
  (file as any).getLocalGridStylesAsync = grid;
  const theirsNow = await send({ type: 'apply-theme', input: removed }, 'apply-result');
  ok(once && theirsNow?.ok === false && !!theirsNow?.brandMoved, `#6009 brands/another window's word: one that lands as this window's write stops is asked about (${theirsNow?.ok})`);
  file.faces = was;
  await settle(withHue(312));
}

/* ── Load, then Undo reset ── */
console.log('\nthe file\'s brand loaded, then Undo reset');
{
  const A = withHue(312), B = withHue(140), mineNow = withHue(312, { density: 'compact' });
  const load = async (): Promise<number> => { const r = await send({ type: 'saved-input-request' }, 'saved-input'); toMain({ type: 'brand-taken', sent: r?.sent }); return r?.sent; };
  await settle(A); await teammate(B); await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
  const u1 = await load(), atB = values();
  toMain({ type: 'brand-taken', sent: u1, undone: true });
  const back = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
  ok(back?.ok === false && back?.brandMoved?.loadable === true && values() === atB && hueIn(held()) === 140, `#6009 undo/after Load: with the brand from before the Load on screen again, the file's is asked about, not written over (${back?.ok}, ${JSON.stringify(back?.brandMoved)}, hue ${hueIn(held())})`);
  const rep = await send({ type: 'apply-theme', input: mineNow, replace: true }, 'apply-result');
  ok(rep?.ok === true && hueIn(held()) === 312, `#6009 undo/then Replace: the person's answer is taken, once (${rep?.ok}, hue ${hueIn(held())})`);
  // Nobody else in the file: a Reset and its Undo ask nothing.
  const u2 = await load();
  toMain({ type: 'brand-taken', sent: u2, undone: true });
  const own = await send({ type: 'apply-theme', input: withHue(313) }, 'apply-result');
  ok(own?.ok === true, `#6009 undo/nobody else: Reset and Undo over this window's own brand don't ask (${own?.ok}, ${JSON.stringify(own?.brandMoved)})`);
  // Undo pressed while the loaded brand is being written: the write's end doesn't make it known again.
  await teammate(B);
  await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
  const u3 = await load();
  onVersion = () => { toMain({ type: 'brand-taken', sent: u3, undone: true }); };
  const wroteB = await send({ type: 'apply-theme', input: B }, 'apply-result');
  const mid = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
  ok(wroteB?.ok === true && mid?.ok === false && hueIn(held()) === 140, `#6009 undo/during the write: an Undo pressed while the loaded brand is written still asks after it (${wroteB?.ok}, ${mid?.ok}, hue ${hueIn(held())})`);
  await settle(A);
}

/* ── what the check costs ── */
console.log('\nthe check hands the thread back, and reads little');
const things = file.vars.length + Object.values(file.styles).flat().length;
await windowWrites(withHue(170));
let marks = 0;
(file as any).getLocalVariablesAsync = async (...a: unknown[]) => (await realVars(...a)).map((v: any) => new Proxy(v, { get: (t, k) => { if (k === 'description' || k === 'codeSyntax') marks++; const x = t[k]; return typeof x === 'function' ? x.bind(t) : x; } }));
const now0 = Date.now, timeout0 = globalThis.setTimeout;
let clock = now0(), hands = 0;
Date.now = () => (clock += 60);   // every reading is a whole pace later, so every offer is taken
(globalThis as any).setTimeout = (f: () => void, ms?: number, ...a: unknown[]) => { if (!ms) hands++; return timeout0(f, ms, ...a); };
toMain({ type: 'apply-theme', input: withHue(312) });   // stopped, so all it does is the check
posted.length = 0;
for (let i = 0; i < 60_000 && !posted.some((m) => m.type === 'apply-result'); i++) await new Promise((r) => timeout0(r, 0));
Date.now = now0; (globalThis as any).setTimeout = timeout0; unreadable(false);
const c4 = posted.find((m) => m.type === 'apply-result');
ok(c4?.brandMoved?.variables === true && things > 500 && hands >= things, `#6009 cost/paced: a hand-back is offered after each of ${things} variables and styles (${hands} taken when each is due)`);
ok(marks === 0, `#6009 cost/reads: a variable already known is asked for its values alone (${marks} other reads)`);

console.log(`\n${executed - failed}/${executed} open-panel brand assertions passed.`);
process.exit(failed ? 1 : 0);   // the agent link's poll is still scheduled
