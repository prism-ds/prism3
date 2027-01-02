/**
 * AN OPEN PANEL NEVER PUTS AN OLD BRAND BACK (#6009), through the real `main.ts`.
 *
 *   npx tsx apps/plugin/test-brand-moved.ts
 *
 * The panel reads the file's brand once, as it opens. When a teammate or an agent then wrote another one, the next Update
 * file wrote the panel's old brand over it and answered "✓ applied". Now `main.ts` keeps the brand the FILE held when this
 * panel last read or wrote it, and the values its variables had. A Theme write from the panel stops when the file holds another one, before the version is
 * saved and again before the first write, and the panel offers to load the file's brand or replace it. An agent's
 * `apply-theme` is refused while the panel has unsaved edits, and, since #7097, in every case the panel's is. It sends the panel its brand once written.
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
 *   · an agent's `apply-theme` not asked about the file (`stopTheme` returning for it, as before #7097) → `#7097 agent/changed color kept`;
 *   · an agent's `replace` covering whatever the file holds → `#7097 agent/replace covers what it was told`;
 *   · `fileTold` set by an agent's refusal → `#7097 agent/told apart`; `fileWritten` not asked → `#7097 agent/its own write is known`;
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
import { dryWrite, fileAgrees, runApplyTheme, themePlans } from './src/apply-theme';
import { NOT_COMPARED, unvouched } from './src/older-file';
import { NS, brandMark, restoreInput, storedInput } from './src/persist-figma';
import { EMISSION_KEY } from './src/theme-emission';
import { COMING_KEY, HELD_KEY, readValues, wordFor } from './src/file-moved';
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

/** #678: what was changed by hand is listed in Updates, and Prism3's is chosen over that list. */
const listed = async (input: BrandInput): Promise<any> => { await send({ type: 'file-sets-request', input, seq: ++seq }, 'file-sets'); return send({ type: 'due-request', input, seq: ++seq, unsaved: false }, 'theme-edits'); };
const prism3s = async (input: BrandInput): Promise<any> => {
  const l = await listed(input);
  return send({ type: 'apply-theme', input, edits: { choice: 'overwrite', print: l?.print ?? '' } }, 'apply-result');
};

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
// #678: nothing in the file says whose its variables are, so Replace first sends the panel to the list of what it would change.
const r9c = await send({ type: 'apply-theme', input: withHue(312), replace: true }, 'apply-result'), r9d = await prism3s(withHue(312));
ok(r9c?.ok === false && r9c.brandMoved?.edits === true && r9d?.ok === true && hueIn(held()) === 312, `#678 no brand/listed first: Replace names what it would change before it does (${r9c?.ok}, ${JSON.stringify(r9c?.brandMoved)}, ${r9d?.ok})`);
file.root.setSharedPluginData(NS, 'brandInput', '');
const r10 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(good !== '' && r10?.ok === true && hueIn(held()) === 312, `#6009 no brand/written: a file whose brand is gone holds nothing to replace, so the panel's applies (${r10?.ok}, hue ${hueIn(held())})`);

/* ── another window, whose saved brand has not reached this one (the live check at d5308b9b) ── */
console.log('\nthe result says what Theme did with a description somebody set (#7102)');
{
  // Mutation: either note taken out of `main.ts` → these; `detailLines` not logged → `in the run log`.
  const v = file.vars.find((x) => x.description)!, was = v.description, logs: string[] = [], log = console.log;
  v.description = 'Ours';
  console.log = (...a: unknown[]) => { logs.push(a.join(' ')); };
  const kept = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
  root.setSharedPluginData('prism3', 'themeDetails', '');   // a file last written before there was a record
  const first = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
  console.log = log;
  const has = (r: any, line: string): boolean => [...(r?.lines ?? []), r?.summary ?? ''].some((l: string) => l.includes(line));
  ok(has(kept, `Kept the description somebody set on 1 variable: ${v.name}`), `#7102 result/kept: named in the panel's result (${JSON.stringify(kept?.lines?.slice(-4))})`);
  // MUTATION: `kept` off the panel's `apply-result` (main.ts) → this line.
  ok(kept?.kept === `Kept the description somebody set on 1 variable: ${v.name}`, `#7203 result/kept: and sent on its own, for the finished row (${JSON.stringify(kept?.kept)})`);
  ok(has(first, `Replaced the description on 1 variable, and Prism3 can’t tell if somebody set it: ${v.name}`) && v.description === was, `#7102 result/unsure: and so is one it wrote over and couldn't tell (${v.description})`);
  ok(logs.includes(`[prism3 #7102] ${v.name}: description kept as set by hand`) && logs.includes(`[prism3 #7102] ${v.name}: description replaced, and may have been set by hand`), `#7102 result/in the run log: each variable, since the result names three (${logs.filter((l) => l.includes('#7102')).join(' | ')})`);
}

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
const w7 = await prism3s(withHue(313));
const w8 = await send({ type: 'apply-theme', input: withHue(314) }, 'apply-result');
ok(w6?.ok === false && w7?.ok === true && w8?.ok === true && hueIn(held()) === 314, `#6009 other window/replace unread: Prism3's, chosen over the list, works with no saved brand to go by, and the next write does not ask (${w6?.ok}, ${w7?.ok}, ${w8?.ok}, hue ${hueIn(held())})`);
onVersion = async () => { await inWindow(160); };
const w9 = await send({ type: 'apply-theme', input: withHue(315) }, 'apply-result');
ok(w9?.ok === false && !('modes' in w9) && w9?.brandMoved?.variables === true, `#6009 other window/during the version: variables that arrive while the version saves stop the write (${w9?.ok})`);
await prism3s(withHue(312));
const core = file.collections.find((c: any) => c.name === 'core');
file.createVariable('mine/1', core, 'FLOAT').setValueForMode(core.modes[0].modeId, 4);
const w10 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
// #7105: nor does changing it, in the window that saw it. Mutation: `moved` comparing every variable (`file-moved.ts`) → this.
file.vars.find((v: any) => v.name === 'mine/1')!.setValueForMode(core.modes[0].modeId, 8);
const w10b = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
ok(w10b?.ok === true && file.vars.find((v: any) => v.name === 'mine/1')!.valuesByMode[core.modes[0].modeId] === 8, `#7105 own variable/changed: a person's own variable changing stops nothing, and keeps its value (${w10b?.ok})`);
const added = file.createVariable('theirs/1', core, 'FLOAT');
added.description = 'As Theme describes its own.';
const w11 = await send({ type: 'apply-theme', input: withHue(312) }, 'apply-result');
added.remove();
ok(w10?.ok === true && w11?.ok === false, `#6009 other window/new variable: one a person adds stops nothing, and one another window's Theme added does (${w10?.ok}, ${w11?.ok})`);

/* ── an agent ── */
console.log('\nan agent applies a theme while the panel is open');
let n = 0;
const agent = async (input: BrandInput, more: object = {}): Promise<any> => {
  posted.length = 0;
  const id = `a${++n}`;
  const p = until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === id)?.result);
  toMain({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', issuedAt: new Date().toISOString(), args: { input, ...more } } });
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

// #6615: the panel is told it was declined before anything was written, so it reads as no failed update; the agent's own
// verdict keeps its keys.
const panelSaw = posted.find((m) => m.type === 'apply-result');
ok(panelSaw?.declined === true && !('declined' in v2), `#6615 agent/declined: the panel's copy of the refused apply is marked declined, and the agent's is as it was (${panelSaw?.declined}, ${Object.keys(v2 ?? {}).join(', ')})`);

// #7097: the agent is asked what the panel is asked. The panel holds no edits of its own here.
const reasonOf = (r: any): string => r?.result?.data?.refusals?.[0]?.reason;
/** One color somebody changed by hand, in its first mode. */
const handColor = (): { name: string; now(): string; set: string } => {
  const c = file.collections.find((x: any) => x.name === 'core');
  const v = file.vars.find((x: any) => !x.removed && x.variableCollectionId === c.id && x.resolvedType === 'COLOR')!;
  const mode = c.modes[0].modeId, now = () => JSON.stringify(v.valuesByMode[mode]);
  v.setValueForMode(mode, { r: 0.123, g: 0.456, b: now().includes('0.789') ? 0.321 : 0.789, a: 1 });
  return { name: v.name, now, set: now() };
};
await due(withHue(51), false);
versions = 0;
const color = handColor();
// #678: it keeps the color and goes on, and its result names it. Asked to replace it, it is told first.
const h1 = await agent(withHue(52)), saidH = (r: any): string => String(r?.result?.verdict?.summary), colorName = color.name.slice(color.name.indexOf('/') + 1);
ok(h1?.ok === true && color.now() === color.set && hueIn(held()) === 52 && versions === 1 && saidH(h1).includes(`Kept your change to 1 variable: ${colorName}`),
  `#7097 #678 agent/changed color kept: an agent's Theme run leaves a color somebody changed, and names it (${h1?.ok}, ${reasonOf(h1)}, color ${color.now()}, ${versions} versions)`);
const h1b = await agent(withHue(52), { replace: true });
ok(h1b?.ok === false && versions === 1 && reasonOf(h1b) === 'theme-values-moved' && saidH(h1b).includes(colorName) && /Nothing was written/.test(saidH(h1b)) && /replace: true/.test(saidH(h1b)) && h1b?.result?.verdict?.headline === '✗ not applied',
  `#7097 agent/told what to do: the refusal names it, and says nothing was written and how to go ahead ("${saidH(h1b)}")`);
const again7 = handColor();
const h2 = await agent(withHue(52), { replace: true });
ok(h2?.ok === false && again7.now() === again7.set, `#7097 agent/replace covers what it was told: a color changed since the refusal stops it again (${h2?.ok}, ${reasonOf(h2)})`);
const h3 = await agent(withHue(52), { replace: true });
ok(h3?.ok === true && again7.now() !== again7.set && hueIn(held()) === 52, `#7097 agent/replace writes: sent again, it goes ahead (${h3?.ok}, hue ${hueIn(held())})`);
const h4 = await agent(withHue(53));
ok(h4?.ok === true && hueIn(held()) === 53, `#7097 agent/its own write is known: a second run is not stopped over the first, with the panel yet to take it (${h4?.ok}, ${reasonOf(h4)})`);
onVersion = () => { color.set = handColor().set; };
const h5 = await agent(withHue(54));
ok(h5?.ok === true && color.now() === color.set && hueIn(held()) === 54 && saidH(h5).includes('Kept your change to 1 variable'), `#7097 agent/during the version: a color changed while the version saves is kept (${h5?.ok}, ${reasonOf(h5)})`);
const h6 = await agent(withHue(54), { replace: 'yes' });
ok(h6?.ok === false && h6?.error?.code === 'bad-args', `#7097 agent/replace is true or nothing (${JSON.stringify(h6?.error)})`);

// A replace covers one write. Undone, the file is as the refusal described it, and the agent is refused again.
// Mutation: `agentTold = null` after a write dropped → `#7097 agent/replace is used once`.
await agent(withHue(53), { replace: true }); await agent(withHue(53), { replace: true });
const pv = file.vars.find((x: any) => !x.removed && x.resolvedType === 'COLOR' && x.variableCollectionId === file.collections.find((c: any) => c.name === 'core').id)!;
const pm = Object.keys(pv.valuesByMode)[0]!, paintIt = () => pv.setValueForMode(pm, { r: 0.9, g: 0.1, b: 0.2, a: 1 });
paintIt();
const u1 = await agent(withHue(53), { replace: true }), u2 = await agent(withHue(53), { replace: true });
paintIt();
const u3 = await agent(withHue(53), { replace: true });
ok(u1?.ok === false && u2?.ok === true && u3?.ok === false && JSON.stringify(pv.valuesByMode[pm]).includes('0.9'),
  `#7097 agent/replace is used once: a change put back after it is asked about again (${u1?.ok}, ${u2?.ok}, ${u3?.ok}, ${reasonOf(u3)})`);
await agent(withHue(53), { replace: true });   // as Theme leaves it, for what follows

// The panel's brand differs from the file's, but the panel holds no edits of its own: a teammate moved the file.
await teammate(withHue(80));
const a3a = await agent(withHue(90));
ok(a3a?.ok === false && hueIn(held()) === 80 && reasonOf(a3a) === 'theme-brand-moved', `#7097 agent/a teammate's brand kept: refused as the file's change, not as the panel's unsaved edits (${a3a?.ok}, ${reasonOf(a3a)}, hue ${hueIn(held())})`);
// The refusal was the agent's: a Replace pressed in the panel covers only what the panel was told.
const p3 = await send({ type: 'apply-theme', input: withHue(51), replace: true }, 'apply-result');
ok(p3?.ok === false && hueIn(held()) === 80, `#7097 agent/told apart: what an agent was told does not count as told to the panel (${p3?.ok}, hue ${hueIn(held())})`);
const a3 = await agent(withHue(90), { replace: true });
ok(a3?.ok === true && hueIn(held()) === 90, `#6009 agent/no edits to lose: replaced on purpose, a teammate's brand is written over (${a3?.ok}, hue ${hueIn(held())})`);

// A write that fails part-way leaves only the agent's own values, so its next try goes ahead.
const text = (file as any).getLocalTextStylesAsync;
let broke = false;
(file as any).getLocalTextStylesAsync = async (...a: unknown[]) => { if (!broke && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { broke = true; throw new Error('the host stopped'); } return text(...a); };
const t1 = await agent(withHue(95));
(file as any).getLocalTextStylesAsync = text;
const t2 = await agent(withHue(95));
ok(broke && t1?.ok === false && t2?.ok === true && hueIn(held()) === 95, `#7097 agent/its own half-written Theme is known: the next try finishes it (broke ${broke}, ${t1?.ok} "${t1?.result?.verdict?.summary}", ${t2?.ok}, ${reasonOf(t2)})`);
await agent(withHue(90));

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
  if (r?.brandMoved && !r.brandMoved.edits) r = await send({ type: 'apply-theme', input: b, replace: true }, 'apply-result');
  // #678: a hand edit is kept by Replace, and what the file can't say is listed first.
  if (!r?.ok || /Kept your change/.test(r.summary)) r = await prism3s(b);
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
ok(c3?.ok === false && c3?.brandMoved?.variables === true, `#6009 can't tell/no stamp: with a word for a brand and no stamp, a write may be part-way, so it asks (${c3?.ok}, ${JSON.stringify(c3?.brandMoved)})`);

/* ── a duplicate of the file (#7174) ─ Figma gives a duplicate's styles new ids, and nothing else in it changed ──── */
console.log('\nin a duplicate of the file');
{
  let copy = 0;
  const duplicate = (): void => { copy++; for (const list of Object.values(file.styles) as any[][]) for (const s of list) s.id = `${s.id}~${copy}`; };
  await settle(withHue(75));
  duplicate();
  await reopen();
  await send({ type: 'saved-input-request' }, 'saved-input');
  const d1 = await send({ type: 'apply-theme', input: withHue(76) }, 'apply-result');
  ok(d1?.ok === true && hueIn(held()) === 76, `#7174 duplicate/written: Theme in an untouched duplicate asks nothing (${d1?.ok}, ${JSON.stringify(d1?.brandMoved)}, "${d1?.headline}")`);
  for (const [kind, change] of [['effect', (s: any) => { s.effects = [{ ...s.effects[0], radius: 99 }]; }], ['text', (s: any) => { s.textCase = 'UPPER'; }]] as const) {
    await settle(withHue(77));
    duplicate();
    const s = (file.styles as any)[kind].find((x: any) => (kind === 'text' ? true : x.effects.length));
    if (!s) throw new Error(`premise: a ${kind} style of Theme's to change`);
    change(s);
    await reopen();
    await send({ type: 'saved-input-request' }, 'saved-input');
    const d2 = await send({ type: 'apply-theme', input: withHue(78) }, 'apply-result');
    ok(d2?.ok === false && d2?.brandMoved?.variables === true && hueIn(held()) === 77, `#7174 duplicate/${kind} changed: and one whose ${kind} style a person changed still asks (${d2?.ok}, ${JSON.stringify(d2?.brandMoved)})`);
  }
}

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
// #678: a color an update kept, and named, stops no override, which leaves it too.
await settle(withHue(312));
{
  const mine678 = handColor();
  await due(withHue(312), false);
  const before = await override(false), k = await agent(withHue(312)), p = await override(false), o = await override(true, p?.result?.data?.previewHash);
  ok(before?.ok === false && k?.ok === true && p?.ok === true && o?.ok === true && mine678.now() === mine678.set, `#678 set-override/past a kept color: refused until an update has kept it, then saved, with the color left (${before?.ok}, ${k?.ok}, ${p?.ok}, ${o?.ok} ${why(o)}, ${mine678.now() === mine678.set})`);
  await agent(withHue(312), { replace: true }); await agent(withHue(312), { replace: true });
}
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

/* ── a file an older Prism3 wrote (#6804) ── */
console.log('\na file last written before the stamp, or with an older saved brand');
// An older engine's file: every value Theme wrote for one brand, saved as another, so today's plans of the saved brand differ from
// the file in colors, shadows and the gradient, as an engine update makes them. It has the value record, and no stamp or word.
// Three real older versions were run over the same check for the PR (#6804). Mutations: the record not asked
// (`recordAgrees` false) → `#6804 older/…` below, all of `quiet`; believed without comparing (true) → `#6804 older/<edit> by hand`;
// the word not looked at → `#6804 older/another window writing`.
{
  const WROTE = withHue(140, { ...gradient(45), shadow: { softness: 1.8 } }), SAVED = withHue(312, gradient(135));
  const blob = (dot: number | null): void => {
    const b = JSON.parse(file.root.getSharedPluginData(NS, 'brandInput'));
    b.input = { ...structuredClone(SAVED), ...(dot === null ? {} : { radioDot: dot }) };
    file.root.setSharedPluginData(NS, 'brandInput', JSON.stringify(b));
  };
  /** The record's parts, as many as its index names: a longer one's last parts can still be there after them. */
  const parts = (): [string, string][] => Array.from({ length: JSON.parse(file.root.getSharedPluginData(NS, 'themeRecord')).parts }, (_, i) => [`${NS}/themeRecord.${i}`, file.root.getSharedPluginData(NS, `themeRecord.${i}`)]);
  const older = async (dot: number | null = null): Promise<void> => { await settle(WROTE); for (const k of [...file.rootData.keys()]) if (k.startsWith(`${NS}/${HELD_KEY}`) || k === `${NS}/${COMING_KEY}`) file.rootData.delete(k); blob(dot); };
  const mineNow = { ...SAVED, density: 'compact' } as BrandInput;
  const press = async (): Promise<any> => { await reopen(); return send({ type: 'apply-theme', input: mineNow }, 'apply-result'); };
  const coreCol = file.collections.find((c: any) => c.name === 'core'), someVar = (re: RegExp): any => file.vars.find((v: any) => re.test(v.name) && typeof Object.values(v.valuesByMode)[0] !== 'undefined' && (Object.values(v.valuesByMode)[0] as any)?.type !== 'VARIABLE_ALIAS');
  const undoLater: (() => void)[] = [];
  /** What an earlier Theme left behind: a renamed token's old variable, marked as Theme's own. */
  const leftover = (): void => { const v = file.createVariable('pds/was/renamed', coreCol, 'FLOAT'); v.description = 'As Theme describes its own.'; v.setValueForMode(coreCol.modes[0].modeId, 4); undoLater.push(() => v.remove()); };
  /** A token this version names otherwise: the file, and the record, hold the old name. */
  const renamed = (): void => {
    const v = file.vars.find((x: any) => /border-width\//.test(x.name)), was = v.name, name = `${was}-was`;
    const all = parts(), text = all.map(([, t]) => t).join('');
    if (!text.includes(`"${was}":`)) throw new Error('premise: the record names the token');
    v.name = name;
    const now = text.replace(`"${was}":`, `"${name}":`);
    all.forEach(([k], i) => file.rootData.set(k, i === all.length - 1 ? now.slice(i * 28_000) : now.slice(i * 28_000, (i + 1) * 28_000)));
    undoLater.push(() => v.remove());
  };
  /** Every number as Figma gives it back, at float32. */
  const float32 = (): void => { const f = (x: any): any => (typeof x === 'number' ? Math.fround(x) : Array.isArray(x) ? x.map(f) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, f(y)])) : x); for (const v of file.vars as any[]) v.valuesByMode = f(v.valuesByMode); for (const l of Object.values(file.styles)) for (const s of l as any[]) for (const k of ['effects', 'paints', 'layoutGrids']) if (s[k]) s[k] = f(s[k]); };
  /** What Figma gives back on a style nobody touched, for each field Theme doesn't write. A drop shadow's `showShadowBehindNode` is
   *  the stand-in's own, on every one written (`file-shim.ts`). */
  const fresh = (): void => {
    const src = (x: any): any => (x ? { ...x, sourceColor: { space: 'SRGB', r: x.r, g: x.g, b: x.b } } : x);
    for (const s of file.styles.effect) s.effects = s.effects.map((e: any) => ({ ...e, ...(e.type === 'DROP_SHADOW' ? { color: src(e.color) } : {}), boundVariables: e.boundVariables ?? {} }));
    for (const s of file.styles.paint) s.paints = s.paints.map((p: any) => ({ ...p, visible: true, opacity: 1, blendMode: 'NORMAL', gradientStops: p.gradientStops.map((x: any) => ({ ...x, color: src(x.color), boundVariables: x.boundVariables ?? {} })) }));
    for (const s of file.styles.grid) s.layoutGrids = s.layoutGrids.map((g: any) => ({ ...g, boundVariables: {} }));
    for (const s of file.styles.text) Object.assign(s, { leadingTrim: 'NONE', paragraphIndent: 0, paragraphSpacing: 0, listSpacing: 0, textWrapStyle: 'AUTO', hangingPunctuation: false, hangingList: false });
  };
  const done = (): void => { while (undoLater.length) undoLater.pop()!(); };
  for (const [name, set] of [
    ['last written by an earlier version', () => older()],
    ['a value moved on opening', () => older(80)],
    ['a value moved on opening, with a stamp', async () => { await settle(SAVED); const b = JSON.parse(file.root.getSharedPluginData(NS, 'brandInput')); b.input.radioDot = 80; file.root.setSharedPluginData(NS, 'brandInput', JSON.stringify(b)); for (const k of [HELD_KEY, COMING_KEY]) restamp(k); }],
    ["a renamed token's old variable left behind", async () => { await older(80); leftover(); }],
    ['a token since renamed', async () => { await older(); renamed(); }],
    ["Figma's float32", async () => { await older(80); float32(); }],
    ['every field as Figma gives a new one', async () => { await older(80); fresh(); }],
    ["a mode Prism3 left behind", async () => { await older(80); const c = file.collections.find((x: any) => x.name === 'color'), m = c.addMode('was-brand'), own = c.getSharedPluginData(NS, 'modes:owned'); c.setSharedPluginData(NS, 'modes:owned', JSON.stringify([...JSON.parse(own), m])); undoLater.push(() => c.removeMode(m)); }],
  ] as [string, () => Promise<void>][]) {
    await set();
    const at = held() as any;
    const r = await press();
    ok(r?.ok === true && !r?.brandMoved && (held() as any)?.density === 'compact', `#6804 older/${name}: nobody changed anything, so nothing is asked and the theme is written (${r?.ok}, ${JSON.stringify(r?.brandMoved)}, saved dot ${at?.radioDot ?? 'none'})`);
    const next = await press();
    ok(next?.ok === true, `#6804 older/${name}, then again: nor at the next Update file (${next?.ok}, ${JSON.stringify(next?.brandMoved)})`);
    done();
  }
  /** The stamp and the word name the saved brand by a hash, as the version that saved it wrote them. */
  function restamp(k: string): void {
    const w = wordFor(brandMark(file.root as any).mark), t = file.root.getSharedPluginData(NS, k);
    file.root.setSharedPluginData(NS, k, k === COMING_KEY ? w : JSON.stringify({ ...JSON.parse(t), brand: w }));
  }
  // A version saved then and restored now holds all of it: the values, the styles and the saved brand's data.
  const snap = () => { const data = new Map(file.rootData), vars = file.vars.map((v: any) => [v, structuredClone(v.valuesByMode)] as const), looks = Object.values(file.styles).flat().map((s: any) => [s, Object.fromEntries(['effects', 'paints', 'layoutGrids', 'boundVariables', 'textDecorationThickness'].filter((k) => s[k]).map((k) => [k, structuredClone(s[k])]))] as const);
    return () => { file.rootData.clear(); for (const [k, v] of data) file.rootData.set(k, v); for (const [v, m] of vars) v.valuesByMode = structuredClone(m); for (const [s, was] of looks) Object.assign(s, structuredClone(was)); }; };
  await older(80);
  const restore = snap();
  await press();
  restore();
  const whileOpen = await send({ type: 'apply-theme', input: mineNow }, 'apply-result');
  ok(whileOpen?.ok === false && !!whileOpen?.brandMoved, `#6804 older/restored under an open panel: a version restored while Prism3 is open, with another brand on screen than the one it holds, so it asks (${whileOpen?.ok}, ${JSON.stringify(whileOpen?.brandMoved)})`);
  const reopened = await press();
  ok(reopened?.ok === true, `#6804 older/restored, then opened: the restored file is as its own version left it, so nothing is asked (${reopened?.ok}, ${JSON.stringify(reopened?.brandMoved)})`);

  // The same with the saved brand on screen, untouched (#6832): Update file moves only what the engine did, or a value Prism3 repairs as it
  // reads the file (`asRead`), and the panel stays open while the version is restored. Mutations: the record not asked in `stopTheme` →
  // `#6832 restored/the theme untouched`; `markAsRead` not → `#6832 restored/a value moved on opening`; believed without comparing →
  // `#6832 restored/a color by hand`; asked though what Theme left never moved → `#6832 not restored/…`.
  const asRead = (): BrandInput => restoreInput(file.root as any)!;
  const update = (): Promise<any> => send({ type: 'apply-theme', input: asRead() }, 'apply-result');
  const here = (): string => [values(), styles(), JSON.stringify(held())].join();
  const primary = (): any => file.vars.find((v: any) => /palette\/primary\/600$/.test(v.name));
  const pink = (): void => { const v = primary(); v.valuesByMode[Object.keys(v.valuesByMode)[0]!] = { r: 1, g: 0, b: 0.4, a: 1 }; };
  for (const [name, dot] of [['the theme untouched', null], ['a value moved on opening', 80]] as const) {
    await older(dot);
    const back = snap(), was = values();
    await reopen();
    const first = await update(), wrote = values();
    if (wrote === was) throw new Error('premise: the update moves values under the same saved brand');
    for (const time of ['once', 'twice']) {
      back();
      const now = await update();
      ok(first?.ok === true && now?.ok === true && values() === wrote, `#6832 restored/${name}, ${time}: under an open panel, nobody changed it, so nothing is asked and Theme is written (${first?.ok}, ${now?.ok}, ${JSON.stringify(now?.brandMoved)})`);
    }
    // What somebody did change after the restore still stops it, and stays.
    for (const [edit, make] of [['a color', pink], ['a shadow', () => { const s = file.styles.effect[0]; s.effects = s.effects.map((e: any, i: number) => (i ? e : { ...e, radius: 77 })); }]] as const) {
      back(); make();
      const at = here();
      versions = 0;
      const r = await update();
      ok(r?.ok === false && r?.brandMoved?.variables === true && here() === at && versions === 0, `#6832 restored/${edit} by hand, ${name}: it asks, and nothing is written (${r?.ok}, ${JSON.stringify(r?.brandMoved)})`);
      await send({ type: 'apply-theme', input: asRead(), replace: true }, 'apply-result');
    }
    back();
    let at = '';
    onVersion = () => { pink(); at = here(); };
    const mid = await update();
    ok(mid?.ok === false && !!mid?.brandMoved && at !== '' && here() === at, `#6832 restored/a color while the version saves, ${name}: the second look asks, and nothing is written (${mid?.ok}, ${JSON.stringify(mid?.brandMoved)})`);
    await send({ type: 'apply-theme', input: asRead(), replace: true }, 'apply-result');
  }
  // A version with a stamp vouches for its own values, whichever way its saved brand spells them.
  await settle(SAVED);
  blob(80); for (const k of [HELD_KEY, COMING_KEY]) restamp(k);
  const stamped = snap();
  await reopen();
  const s1 = await update();
  stamped();
  const s2 = await update();
  ok(s1?.ok === true && s2?.ok === true, `#6832 restored/a value moved on opening, with a stamp: under an open panel, nothing is asked (${s1?.ok}, ${s2?.ok}, ${JSON.stringify(s2?.brandMoved)})`);
  const linked = file.vars.find((v: any) => { const x: any = Object.values(v.valuesByMode)[0]; return x?.type === 'VARIABLE_ALIAS' && file.vars.find((t: any) => t.id === x.id)?.name.includes('/palette/'); });
  /** A link taken off by hand, its color kept: an open panel sees it, and the record, which holds what a link comes to, can't. */
  const unlink = (): void => { for (const m of Object.keys(linked.valuesByMode)) { const x = linked.valuesByMode[m], t = file.vars.find((v: any) => v.id === x.id); linked.valuesByMode[m] = structuredClone(Object.values(t.valuesByMode)[0]); } };
  // No restore, so the panel goes by what it saw.
  await older();
  await reopen();
  await send({ type: 'saved-input-request' }, 'saved-input');   // answers once the read at open is done
  unlink();
  const offAt = here(), off = await update();
  ok(off?.ok === false && off?.brandMoved?.variables === true && here() === offAt, `#6832 not restored/a link taken off by hand, its color kept: it asks, and stays (${off?.ok}, ${JSON.stringify(off?.brandMoved)})`);
  // After a restore, the first look makes the file known, so the second one sees the link too. Mutation: `fileSeen` and `reaches` not set.
  await older();
  const plain = snap();
  await reopen();
  await update();
  plain();
  let linkAt = '';
  onVersion = () => { unlink(); linkAt = here(); };
  const linkOff = await update();
  ok(linkOff?.ok === false && linkOff?.brandMoved?.variables === true && linkAt !== '' && here() === linkAt, `#6832 restored/a link taken off while the version saves: the second look asks, and it stays (${linkOff?.ok}, ${JSON.stringify(linkOff?.brandMoved)})`);
  // Undo reset during the write of a loaded brand, as `#6009 undo/during the write`, in a file with no stamp. Mutation: `!undone` dropped.
  await older();
  const other = snap(), mineIs = withHue(50);
  await reopen();
  await send({ type: 'apply-theme', input: mineIs }, 'apply-result');
  other();
  const asks = await send({ type: 'apply-theme', input: mineIs }, 'apply-result');
  const got = await send({ type: 'saved-input-request' }, 'saved-input');
  toMain({ type: 'brand-taken', sent: got?.sent });
  onVersion = () => { toMain({ type: 'brand-taken', sent: got?.sent, undone: true }); };
  const loaded = await update(), loadedAt = here();
  const over = await send({ type: 'apply-theme', input: mineIs }, 'apply-result');
  ok(asks?.ok === false && loaded?.ok === true && over?.ok === false && over?.brandMoved?.loadable === true && here() === loadedAt, `#6832 restored/Undo reset while the loaded brand is written: the brand on screen again isn't written over the file's with no question (${asks?.ok}, ${loaded?.ok}, ${over?.ok}, ${JSON.stringify(over?.brandMoved)})`);
  // Opened on a color changed by hand, then the version from before it restored: the same stamp, word and record. Mutation: `!was.sure` dropped.
  await older();
  const clean = snap();
  pink();
  await reopen();
  const dirty = await update();
  clean();
  const mended = await update();
  ok(dirty?.ok === false && mended?.ok === true, `#6832 restored/to before a change the panel opened on: it asked about the change, and doesn't once it is gone (${dirty?.ok}, ${mended?.ok}, ${JSON.stringify(mended?.brandMoved)})`);

  // What somebody did change, in the same older file, before Prism3 was opened on it or while it was open.
  const edits: [string, () => void | Promise<unknown>][] = [
    ['a color', () => { const v = someVar(/palette\/primary\/600$/); v.valuesByMode[Object.keys(v.valuesByMode)[0]!] = { r: 1, g: 0, b: 0.4, a: 1 }; }],
    ['a size', () => { const v = someVar(/radius\//); v.valuesByMode[Object.keys(v.valuesByMode)[0]!] = 77; }],
    ['a shadow', () => { const s = file.styles.effect[0]; s.effects = s.effects.map((e: any, i: number) => (i ? e : { ...e, radius: 77 })); }],
    ['a gradient', () => { const s = file.styles.paint[0]; s.paints = [{ ...s.paints[0], gradientTransform: [[1, 0, 0], [0, 1, 0]] }]; }],
    ['a text style', () => { const s = file.styles.text[0]; s.lineHeight = { unit: 'PERCENT', value: 222 }; }],
    ['a text style taken off its variable', () => { const s = file.styles.text[0]; s.setBoundVariable('fontSize', null); }],
    ['a mode', () => { const c = file.collections.find((x: any) => x.name === 'color'), m = c.addMode('mine'); undoLater.push(() => c.removeMode(m)); }],
  ];
  for (const [name, edit] of edits) for (const open of [false, true]) {
    if (open && name === 'a mode') continue;   // a mode a person adds holds no value of Theme's, so an open panel's own comparison lets it by (#6009)
    await older(80);
    if (open) { await reopen(); await send({ type: 'saved-input-request' }, 'saved-input'); }   // answered once the read made at open has ended
    await edit();
    const now = [values(), styles()].join();
    const r = open ? await send({ type: 'apply-theme', input: mineNow }, 'apply-result') : await press();
    ok(r?.ok === false && r?.brandMoved?.variables === true && [values(), styles()].join() === now, `#6804 older/${name} by hand${open ? ', panel open' : ''}: it can't tell whose that is, so it asks and writes nothing (${r?.ok}, ${JSON.stringify(r?.brandMoved)})`);
    done();
  }
  // Field by field, on one such file: what the panel asks as it opens (`fileAgrees`), without a whole write for each.
  const fields: [string, () => void][] = [
    // Every field Figma's typings give a style, a stop, a layer or a value that Theme's own row doesn't carry (#6806).
    ...([['opacity', { opacity: 0.4 }], ['hidden', { visible: false }], ['blend mode', { blendMode: 'MULTIPLY' }], ['unknown field', { somethingNew: 1 }]] as const)
      .map(([n, f]): [string, () => void] => [`a gradient's ${n}`, () => { const s = file.styles.paint[0]; s.paints = [{ ...s.paints[0], ...f }]; }]),
    ["a gradient's second paint", () => { const s = file.styles.paint[0]; s.paints = [...s.paints, { type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]; }],
    ["a gradient stop's wide color", () => { const s = file.styles.paint[0], [g] = s.paints; s.paints = [{ ...g, gradientStops: g.gradientStops.map((x: any) => ({ ...x, color: { ...x.color, sourceColor: { space: 'DISPLAY_P3', r: 1, g: 0, b: 0 } } })) }]; }],
    ...([['show behind turned off', { showShadowBehindNode: false }], ['hidden', { visible: false }], ['blend mode', { blendMode: 'MULTIPLY' }], ['spread', { spread: 9 }], ['offset', { offset: { x: 5, y: 5 } }], ['kind', { type: 'INNER_SHADOW' }], ['wide color', { color: { r: 0, g: 0, b: 0, a: 0.1, sourceColor: { space: 'DISPLAY_P3', r: 1, g: 0, b: 0 } } }]] as const)
      .map(([n, f]): [string, () => void] => [`a shadow's ${n}`, () => { const s = file.styles.effect[0]; s.effects = s.effects.map((e: any, i: number) => (i ? e : { ...e, ...f })); }]),
    ["a shadow's link", () => { const s = file.styles.effect[0]; s.effects = s.effects.map((e: any, i: number) => (i ? e : { ...e, boundVariables: { spread: { type: 'VARIABLE_ALIAS', id: someVar(/radius\//).id } } })); }],
    ["the glass blur's kind", () => { const s = file.styles.effect.find((x: any) => x.name === 'glass'); s.effects = [{ ...s.effects[0], blurType: 'PROGRESSIVE', startRadius: 0, startOffset: { x: 0, y: 0 }, endOffset: { x: 0, y: 1 } }]; }],
    ...([['hidden', { visible: false }], ['color', { color: { r: 0, g: 1, b: 0, a: 0.1 } }], ['link', { boundVariables: { count: { type: 'VARIABLE_ALIAS', id: 'x' } } }]] as const)
      .map(([n, f]): [string, () => void] => [`a grid's ${n}`, () => { const s = file.styles.grid[0]; s.layoutGrids = [{ ...s.layoutGrids[0], ...f }]; }]),
    ...([['leading trim', { leadingTrim: 'CAP_HEIGHT' }], ['paragraph indent', { paragraphIndent: 8 }], ['paragraph spacing', { paragraphSpacing: 8 }], ['list spacing', { listSpacing: 8 }], ['wrap', { textWrapStyle: 'BALANCE' }], ['hanging punctuation', { hangingPunctuation: true }], ['hanging list', { hangingList: true }],
      ['line height a hundredth of it', { lineHeight: { unit: 'PERCENT', value: file.styles.text[0].lineHeight.value / 100 } }], ['line height in pixels', { lineHeight: { unit: 'PIXELS', value: 20 } }], ['letter spacing in pixels', { letterSpacing: { unit: 'PIXELS', value: 1 } }], ['case', { textCase: 'UPPER' }], ['decoration', { textDecoration: 'STRIKETHROUGH' }]] as const)
      .map(([n, f]): [string, () => void] => [`a text style's ${n}`, () => { const s = file.styles.text[0], was = Object.fromEntries(Object.keys(f).map((k) => [k, s[k]])); Object.assign(s, structuredClone(f)); undoLater.push(() => Object.assign(s, was)); }]),
    ...(['lineHeight', 'letterSpacing', 'fontWeight', 'paragraphSpacing', 'paragraphIndent'] as const)
      .map((k): [string, () => void] => [`a text style's ${k} link`, () => { const s = file.styles.text[0]; s.setBoundVariable(k, someVar(/radius\//)); undoLater.push(() => s.setBoundVariable(k, null)); }]),
    ["a link's underline", () => { const s = file.styles.text.find((x: any) => x.textDecoration === 'UNDERLINE'); s.textDecorationThickness = { unit: 'PIXELS', value: 3 }; }],
    ['an easing, to a preset', () => { const v = file.vars.find((x: any) => Object.values(x.valuesByMode).some((y: any) => y?.type === 'CUSTOM_CUBIC_BEZIER')); for (const m of Object.keys(v.valuesByMode)) v.valuesByMode[m] = { ...v.valuesByMode[m], type: 'EASE_OUT' }; }],
    ['a dark color', () => { const c = file.collections.find((x: any) => x.name === 'color'), dark = c.modes.find((m: any) => m.name === 'dark').modeId, v = file.vars.find((x: any) => x.variableCollectionId === c.id && x.valuesByMode[dark]); v.valuesByMode[dark] = { r: 1, g: 0, b: 0.4, a: 1 }; }],
  ];
  await older(80);
  const back = snap(), agrees = async (): Promise<boolean> => fileAgrees(file as any, brandMark(file.root as any).mark, await readValues(file as any));
  for (const [name, edit] of fields) {
    const before = await agrees();
    edit();
    const now = await agrees();
    back(); done();
    ok(before && !now, `#6804 older/${name} by hand: the record can't vouch for it, so it would ask (${before} before, ${now} after)`);
  }
  for (const [name, change] of [
    ['another window writing', async () => { file.rootData.set(`${NS}/${COMING_KEY}`, '00000000'); }],
    ['another window, its brand not here', () => windowWrites(withHue(20))],
    ['an older version part-way', async () => { file.root.setSharedPluginData(NS, 'themeRecord', ''); file.root.setSharedPluginData(NS, EMISSION_KEY, ''); }],
    ['no value record', async () => { file.root.setSharedPluginData(NS, 'themeRecord', ''); }],
    ['a name Theme writes now, made since', async () => { const n = parts().map(([, t]) => t).join(''), v = file.vars.find((x: any) => /border-width\//.test(x.name)); const all = parts(), now = n.replace(`"${v.name}":`, `"${v.name}-was":`); all.forEach(([k], i) => file.rootData.set(k, i === all.length - 1 ? now.slice(i * 28_000) : now.slice(i * 28_000, (i + 1) * 28_000))); }],
    ['a record from another write', async () => { file.root.setSharedPluginData(NS, EMISSION_KEY, 'other'); }],
  ] as [string, () => Promise<unknown>][]) {
    await older(80);
    await change();
    const now = values(), r = await press();
    ok(r?.ok === false && r?.brandMoved?.variables === true && values() === now, `#6804 older/${name}: nothing shows the values are the saved brand's, so it asks (${r?.ok}, ${JSON.stringify(r?.brandMoved)})`);
  }
  // Another window's write that only adds something reads as what an earlier Theme left, until its word arrives (`older-file.ts`).
  // Its word is its first write, so it is here by the look made after the version is saved.
  for (const [name, extra] of [['a density of its own for Dark', { modeLevers: { dark: { density: 'compact' } } }], ['a second gradient', { gradients: [...(gradient(45) as any).gradients, { ...(gradient(45) as any).gradients[0], name: 'second' }] }]] as const) {
    await older(80); blob(80);
    onVersion = async () => { await windowWrites({ ...WROTE, ...extra } as BrandInput); file.rootData.set(`${NS}/${COMING_KEY}`, '00000000'); };
    const r = await press();
    ok(r?.ok === false && !!r?.brandMoved, `#6804 older/another window adds ${name}: its word stops the write (${r?.ok}, ${JSON.stringify(r?.brandMoved)})`);
  }
  // An agent writes first, over what the older file left: its write is known, and so is the leftover it didn't touch.
  await older(80); leftover();
  await reopen(); await due(SAVED, false);
  const viaAgent = await agent(withHue(200));
  toMain({ type: 'brand-taken', sent: posted.find((m) => m.type === 'restore-input')?.sent });
  const after = await send({ type: 'apply-theme', input: withHue(201) }, 'apply-result');
  ok(viaAgent?.ok === true && after?.ok === true, `#6804 older/an agent first: what an earlier Theme left behind isn't somebody else's afterwards (${viaAgent?.ok}, ${after?.ok}, ${JSON.stringify(after?.brandMoved)})`);
  done();
  await settle(withHue(312));
}

/* ── an older file with two brands, and every place Theme writes (#6804) ── */
console.log('\nan older file with two brands, and every place Theme writes in one');
// `core` had a mode for each brand until the brand layer (#5356), and keeps it. Theme writes a primitive's one value in each, and the
// record names the first alone. An older version also left a new font variable blank there.
// THE WALK changes every value and style in a file by hand, asks the check, and then runs the real Theme: whatever it wrote over
// had to be on the check's list. What Theme writes is read off the file, never from the plans or the dry run (docs/34).
// Mutations: the dry run's places not asked about → `#6804 walk/…`, `#6804 two brands/…`; a value in a mode of `core` the record
// doesn't name let by → `#6804 walk/two brands`; a link read in the leftover mode → `#6804 two brands/untouched`; the look
// before the write made for the saved brand alone → `#6804 next/a density turned on`.
{
  const pair = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3!) as BrandInput, house = structuredClone(base) as BrandInput;
  const second = themePlans(pair).brandPlan[0]?.modes[1];
  if (!second) throw new Error('premise: the example has a second brand');
  const facesOf = (b: BrandInput) => themePlans(b).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
  const own = (c: any, m: string): void => c.setSharedPluginData(NS, 'modes:owned', JSON.stringify([...JSON.parse(c.getSharedPluginData(NS, 'modes:owned') || '[]'), m]));
  const unstamp = (f: FileShim): void => { const d = (f as any).rootData as Map<string, string>; for (const k of [...d.keys()]) if (k.startsWith(`${NS}/${HELD_KEY}`) || k === `${NS}/${COMING_KEY}`) d.delete(k); };
  /** The mode an older version left on `core`, as it left it. */
  const leaveBrandMode = (f: FileShim): string => {
    const c = f.collections.find((x: any) => x.name === 'core'), had = c.modes.find((m: any) => m.name === second)?.modeId, m = had ?? c.addMode(second);
    if (!had) own(c, m);
    for (const v of f.vars as any[]) if (v.variableCollectionId === c.id) v.valuesByMode[m] = /\/font\/typeface\//.test(v.name) ? '' : structuredClone(v.valuesByMode[c.modes[0].modeId]);
    return m;
  };
  const leaveDark = (f: FileShim): string => { const c = f.collections.find((x: any) => x.name === 'size'), m = c.addMode('dark'); own(c, m); for (const v of f.vars as any[]) if (v.variableCollectionId === c.id) v.valuesByMode[m] = 3; return m; };
  /** Figma's animation styles, which `FileShim` has none of: what the writer and the check use of them (`test-write-animation-styles.ts` holds
   *  the rest). A style's entries are replaced whole, as Figma has it. */
  type Moving = { id: string; name: string; description: string; animationEntries: { id: string; props: object }[]; data: Map<string, string> };
  const animate = (f: FileShim): { list: Moving[]; add(name: string, owned?: boolean): Moving } => {
    const list: Moving[] = [];
    let n = 0;
    const make = (): Moving => {
      const s: any = { id: `A:${++n}`, name: '', description: '', animationEntries: [], data: new Map<string, string>(),
        getSharedPluginData: (ns: string, k: string) => s.data.get(`${ns}/${k}`) ?? '', setSharedPluginData: (ns: string, k: string, v: string) => { s.data.set(`${ns}/${k}`, v); },
        addAnimationEntryAsync: async (_kind: string, props: object) => { const e = { id: `E:${++n}`, props }; s.animationEntries = [...s.animationEntries, e]; return e; },
        removeAnimationEntry: (id: string) => { s.animationEntries = s.animationEntries.filter((e: any) => e.id !== id); } };
      list.push(s);
      return s;
    };
    Object.assign(f, { getLocalCustomAnimationStylesAsync: async () => [...list], createCustomAnimationStyle: make,
      motion: { figmaAnimationStyles: () => ['Position', 'Scale', 'Rotation', 'Size', 'Opacity', 'Path', 'TextStagger'].map((styleId) => ({ styleId, name: styleId })) } });
    return { list, add: (name, owned = true) => { const s = make(); s.name = name; if (owned) s.data.set(`${NS}/owned`, '1'); s.animationEntries = [{ id: `E:${++n}`, props: { byHand: 1 } }]; return s; } };
  };
  const dense = { modeLevers: { dark: { density: 'compact' } } } as object;
  const J = (x: unknown): string => JSON.stringify(x);
  const LOOKS = ['effects', 'paints', 'layoutGrids', 'lineHeight', 'letterSpacing', 'textCase', 'textDecoration', 'boundVariables'] as const;
  const whole = (f: FileShim): string => J([f.collections.map((c: any) => [c.id, c.name, c.modes, [...c.data]]), f.vars.map((v: any) => [v.id, v.name, v.valuesByMode, v.scopes, v.description, v.codeSyntax, v.hiddenFromPublishing]), Object.values(f.styles).map((l) => l.map((x: any) => [x.id, x.name, x.description, ...LOOKS.map((k) => x[k])])), f.rootRecord()]);

  for (const [name, brand, next, leave] of [
    ['two brands', pair, pair, leaveBrandMode], ['two brands, another brand on screen', pair, { ...pair, density: 'compact' }, leaveBrandMode],
    ['one brand', house, house, null], ['one brand, a density turned on', house, { ...house, ...dense }, leaveDark],
  ] as [string, BrandInput, BrandInput, ((f: FileShim) => string) | null][]) {
    const f = new FileShim();
    f.faces = [...facesOf(brand), ...facesOf(next)];
    const moving = animate(f);
    if (!(await runApplyTheme(brand, f as any)).guarded.ok) throw new Error('premise: the older file was themed');
    unstamp(f);
    const left = leave?.(f);
    const plans = themePlans(brand), ask = (): Promise<string[]> => unvouched(f as any, () => plans, (stand) => dryWrite({ input: next }, stand));
    const before = whole(f), quiet = await ask();
    ok(whole(f) === before, `#6804 walk/${name}, the dry run: nothing in the file is written`);
    if (leave !== leaveDark) ok(quiet.length === 0, `#6804 walk/${name}, untouched: every place is vouched for (${quiet.slice(0, 3)})`);
    const hand: Record<string, unknown> = { COLOR: { r: 1, g: 0, b: 0.42, a: 0.5 }, FLOAT: 987.5, TIMING: 98.5, STRING: 'by hand', EASING: { type: 'CUSTOM_SPRING', easingFunctionSpring: { bounce: 0.77 } } };
    const values: [any, string, string][] = f.vars.flatMap((v: any) => Object.keys(v.valuesByMode).map((m) => { v.valuesByMode[m] = structuredClone(hand[v.resolvedType]); return [v, m, J(v.valuesByMode[m])] as [any, string, string]; }));
    const looks = Object.values(f.styles).flat().map((x: any): [any, string] => {
      if (x.effects) x.effects = x.effects.map((e: any) => ({ ...e, visible: false }));
      if (x.paints) x.paints = x.paints.map((e: any) => ({ ...e, opacity: 0.4 }));
      if (x.layoutGrids) x.layoutGrids = x.layoutGrids.map((e: any) => ({ ...e, count: 77 }));
      if (x.lineHeight) x.lineHeight = { unit: 'PERCENT', value: 222 };
      return [x, J(LOOKS.map((k) => x[k]))];
    });
    for (const x of moving.list) x.animationEntries = [{ id: 'by hand', props: { byHand: 1 } }];
    const asked = new Set(await ask());
    // With nothing kept (#678): every place the writers reach.
    if (!(await runApplyTheme(next, f as any, async (notes) => { notes.start(await readValues(f as any), true); })).guarded.ok) throw new Error('premise: Theme wrote over the edits');
    const over = values.filter(([v, m, was]) => v.removed || J(v.valuesByMode[m]) !== was), overLooks = looks.filter(([x, was]) => J(LOOKS.map((k) => x[k])) !== was);
    const missed = [...over.filter(([v, m]) => !asked.has(`${v.id}|${m}`)).map(([v, m]) => `${v.removed ? v.id : v.name}@${m}`), ...overLooks.filter(([x]) => !asked.has(x.id)).map(([x]) => x.name)];
    missed.push(...moving.list.filter((x) => x.animationEntries[0]?.id !== 'by hand' && !asked.has(x.id)).map((x) => x.name));
    const inLeft = over.filter(([, m]) => m === left).length;
    ok(missed.length === 0 && over.length > 700 && overLooks.length > 60 && (!leave || inLeft > 5), `#6804 walk/${name}: each of ${over.length} values and ${overLooks.length} styles Theme wrote over was asked about, ${inLeft} of them in the mode left behind (${missed.length} missed: ${missed.slice(0, 3)})`);
  }

  // Animation styles. Theme leaves one a person changed, told by the record it leaves on each (#5102). The three travels are from before
  // that record, and Theme writes them no more (#5121). Mutation: every marked style with no record asked about → `#6804 animation/the three travels`.
  {
    const f = new FileShim(), moving = animate(f), plans = themePlans(house), names = plans.animationPlan.styles.map((x) => x.name);
    f.faces = facesOf(house);
    await runApplyTheme(house, f as any); unstamp(f);
    const ask = (): Promise<string[]> => unvouched(f as any, () => plans, (stand) => dryWrite({ input: house }, stand));
    const drop = (x: Moving): void => { moving.list.splice(moving.list.indexOf(x), 1); };
    const none = await ask();
    ok(moving.list.length > 50 && none.length === 0, `#6804 animation/untouched: ${moving.list.length} styles as Theme left them don't make it ask (${none})`);
    const travels = ['Tabs/select/underline/default', 'Switch/toggle/thumb/default', 'Segmented/select/pill/default'].map((n) => moving.add(n));
    const old = await ask();
    ok(!travels.some((x) => names.includes(x.name)) && old.length === 0, `#6804 animation/the three travels: left from before the record, and written no more, so they don't make it ask (${old})`);
    const spaced = moving.add(names[0]!.split('/').join(' / ')), both = await ask();
    ok(both.length === 0, `#6804 animation/an old name beside the new: Theme writes the new one, so the old one doesn't make it ask (${both})`);
    drop(spaced);
    const theirs = moving.list[0]!;
    theirs.animationEntries = [{ id: 'by hand', props: { byHand: 1 } }];
    const changed = await ask();
    theirs.data.delete(`${NS}/animation-written`);
    const unsaid = await ask();
    theirs.name = theirs.name.split('/').join(' / ');
    const former = await ask();
    await runApplyTheme(house, f as any);
    ok(changed.length === 0 && [unsaid, former].every((x) => x.join() === theirs.id) && theirs.animationEntries[0]?.id !== 'by hand' && travels.every((x) => (x.animationEntries[0]!.props as any).byHand === 1),
      `#6804 animation/with no record, under its name or its old one: Theme writes over it, so it asks; one with a record Theme keeps (${changed}, ${unsaid}, ${former})`);
  }

  // What only the dry run sees: a variable Theme takes out, and a style it writes over that neither the record nor the saved brand names.
  // Mutations: `would.removed` not asked about → `#6804 removed/…`; `would.fields` not → `#6804 next/a gradient added back`.
  {
    const f = new FileShim(), plans = themePlans(house);
    f.faces = facesOf(house);
    await runApplyTheme(house, f as any); unstamp(f);
    const weight = f.vars.find((v: any) => /\/core\/font\/weight\/\d+$/.test(v.name)), c = f.collections.find((x: any) => x.id === weight.variableCollectionId);
    const mine = f.createVariable(weight.name.replace(/\d+$/, '333'), c, 'FLOAT');
    for (const m of c.modes) mine.setValueForMode(m.modeId, 333);
    const asked = await unvouched(f as any, () => plans, (stand) => dryWrite({ input: house }, stand));
    await runApplyTheme(house, f as any);
    ok(mine.removed === true && asked.length > 0 && asked.every((x) => x.startsWith(`${mine.id}|`)), `#6804 removed/a font weight Theme takes out: it asks first (removed ${mine.removed}, ${asked})`);
  }
  {
    const f = new FileShim(), plans = themePlans(house), g = (gradient(45) as any).gradients[0], next = { ...house, gradients: [...((house as any).gradients ?? []), { ...g, name: 'back' }] } as BrandInput;
    f.faces = facesOf(house);
    await runApplyTheme(house, f as any); unstamp(f);
    const s: any = f.createPaintStyle(), paint = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
    s.name = 'gradient/back'; s.setSharedPluginData?.(NS, 'owned', '1'); s.description = themePlans(next).stylesPlan.paints.find((x) => x.name === s.name)!.description; s.paints = paint;
    const at = async (input: BrandInput): Promise<string[]> => unvouched(f as any, () => plans, (stand) => dryWrite({ input }, stand));
    const same = await at(house), back = await at(next);
    await runApplyTheme(next, f as any);
    ok(same.length === 0 && back.join() === s.id && J(s.paints) !== J(paint), `#6804 next/a gradient added back: over a style left from before, changed by hand, it asks; with no such gradient it doesn't (${same}, ${back})`);
  }

  // The same through the panel.
  file.faces.push(...facesOf(pair));
  const pressOn = async (input: BrandInput): Promise<any> => { await reopen(); return send({ type: 'apply-theme', input }, 'apply-result'); };
  const twoBrand = async (): Promise<string> => { await settle(pair); const m = leaveBrandMode(file); unstamp(file); return m; };
  for (const [name, re, to] of [['a color', /^pds3\/core\/palette\/primary\/600$/, { r: 1, g: 0, b: 0.42, a: 1 }], ['a size', /^pds3\/core\/dimension\/16$/, 77]] as const) {
    const m = await twoBrand(), v = file.vars.find((x: any) => re.test(x.name) && m in x.valuesByMode);
    v.valuesByMode[m] = to;
    const r = await pressOn(pair);
    ok(r?.ok === false && r?.brandMoved?.variables === true && J(v.valuesByMode[m]) === J(to), `#6804 two brands/${name} in the second brand's mode of core: it asks, and the edit stays (${r?.ok}, ${J(r?.brandMoved)})`);
  }
  await twoBrand();
  const calm = await pressOn(pair);
  ok(calm?.ok === true, `#6804 two brands/untouched: a font variable left blank in that mode doesn't make it ask (${calm?.ok}, ${J(calm?.brandMoved)})`);
  // A mode the saved brand doesn't write, and the brand on screen does.
  for (const [name, extra, stops] of [['a density turned on', dense, true], ['a color changed', { primary: { ...(house as any).primary, h: 20 } }, false]] as const) {
    await settle(house);
    const size = file.collections.find((x: any) => x.name === 'size'), was = size.modes.find((x: any) => x.name === 'dark');
    const m = was?.modeId ?? leaveDark(file);
    for (const v of file.vars as any[]) if (v.variableCollectionId === size.id) v.valuesByMode[m] = 3;
    unstamp(file);
    const r = await pressOn({ ...house, ...extra } as BrandInput), kept = file.vars.filter((v: any) => v.variableCollectionId === size.id && v.valuesByMode[m] === 3).length;
    ok(stops ? r?.ok === false && !!r?.brandMoved && kept > 0 : r?.ok === true && kept > 0, `#6804 next/${name}: ${stops ? 'it would write a mode the last Theme left alone, so it asks' : 'a mode it leaves alone is no reason to ask, and keeps its values'} (${r?.ok}, ${J(r?.brandMoved)}, ${kept} kept)`);
  }
  // A saved brand this build can't read, in a file from before the stamps: it can't tell, so it asks. It never fails.
  // Mutation: the saved brand read outside `fileAgrees`' `try` → `#6804 unreadable/…`.
  await settle(house); unstamp(file);
  file.root.setSharedPluginData(NS, 'brandInput', JSON.stringify({ v: 9999, input: { from: 'a newer build' } }));
  await send({ type: 'ui-ready' }, 'restore-input-error');
  const odd = await send({ type: 'apply-theme', input: house }, 'apply-result');
  const over = await send({ type: 'apply-theme', input: house, replace: true }, 'apply-result');
  ok(odd?.ok === false && odd?.brandMoved?.variables === true && over?.ok === true, `#6804 unreadable/an older file: it asks, and Replace writes (${odd?.ok}, ${J(odd?.brandMoved)}, "${odd?.summary}", ${over?.ok})`);
  // Q6804-2: what an engine update moves too, and a stamp doesn't compare.
  await settle(house); unstamp(file);
  const one = file.vars.find((v: any) => /radius\//.test(v.name));
  one.description = 'By hand.'; one.scopes = ['ALL_SCOPES']; one.hiddenFromPublishing = !one.hiddenFromPublishing;
  const meta = await pressOn(house);
  ok(meta?.ok === true && [...NOT_COMPARED].sort().join() === 'codeSyntax,description,hiddenFromPublishing,name,scopes', `#6804 not compared/a description, scopes and publishing: left out by name, and nothing else is (${meta?.ok}, ${[...NOT_COMPARED]})`);
  await settle(withHue(312));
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

// #6615: a write that threw after it began is a failure, never "declined": the file may be part-written. Mutation:
// `declined: true` on `applyTheme`'s "write failed" verdict → `#6615 agent/part-way`.
{
  const first = await send({ type: 'apply-theme', input: withHue(60) }, 'apply-result');
  if (first?.brandMoved) await send({ type: 'apply-theme', input: withHue(60), replace: true }, 'apply-result');
  await due(withHue(60), false);
  const real = (file as any).getLocalTextStylesAsync;
  let threw = false;
  (file as any).getLocalTextStylesAsync = async (...a: unknown[]) => {
    if (!threw && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { threw = true; throw new Error('the host stopped'); }
    return real.apply(file, a);
  };
  const broke = await agent(withHue(75));
  (file as any).getLocalTextStylesAsync = real;
  const saw = posted.find((m) => m.type === 'apply-result');
  ok(threw && broke?.ok === false && saw?.headline === '✗ write failed' && saw.declined === undefined, `#6615 agent/part-way: a write that threw part-way is not marked declined (threw ${threw}, ${saw?.headline}, ${saw?.declined})`);
}

console.log('\na mode somebody renamed, and a variable they made, through the panel and an agent (#7104, #7105)');
{
  // Mutations: either note out of `main.ts` → `result/renamed`, `result/added again`; `heldIds` taking every variable in the stamp (`held-ids.ts`) → `panel/…`, `agent/…`.
  const apply = async (more: object = {}): Promise<any> => { const r = await send({ type: 'apply-theme', input: withHue(75), ...more }, 'apply-result'); return r?.brandMoved ? send({ type: 'apply-theme', input: withHue(75), replace: true, ...more }, 'apply-result') : r; };
  const has = (r: any, line: string): boolean => [...(r?.lines ?? []), r?.summary ?? ''].some((l: string) => l.includes(line));
  await apply();
  await prism3s(withHue(75));   // #678: as Theme leaves it, with no edit kept from above
  const c = file.collections.find((x: any) => x.name === 'color') as any, dark = c.modes.find((m: any) => m.name === 'dark').modeId;
  c.renameMode(dark, 'Night');
  const renamed = await apply();
  ok(renamed?.ok === true && has(renamed, 'Updated a mode somebody renamed, and kept the new name: Night, which Prism3 wrote as dark, on color'), `#7104 result/renamed: the panel's result names it (${JSON.stringify(renamed?.lines?.slice(-3))})`);
  c.setSharedPluginData('prism3', 'modes:names', '');
  const added = await apply();
  ok(added?.ok === true && has(added, 'Added dark on color again, since no mode there has that name. If you renamed it (Night)'), `#7104 result/added again: and one it can't tell (${JSON.stringify(added?.lines?.slice(-3))})`);

  const theirs = (): { v: any; stays(): boolean } => {
    const name = themePlans(withHue(75)).colorPlan.color.create[3]!.name, own = file.vars.find((x: any) => !x.removed && x.variableCollectionId === c.id && x.name === name) as any;
    own.remove();
    const v = file.createVariable(name, c, 'COLOR') as any, set = { r: 1, g: 0, b: 0, a: 1 };
    for (const m of c.modes) v.setValueForMode(m.modeId, set);
    return { v, stays: () => c.modes.every((m: any) => JSON.stringify(v.valuesByMode[m.modeId]) === JSON.stringify(set)) };
  };
  const p = theirs(), key = `variable:color:${p.v.name}`;
  const p1 = await apply(), p2 = await apply(), p3 = await apply({ collisions: { [key]: 'skip' } }), p4 = await apply();
  ok(!p1?.ok && p1?.collisions?.[0]?.key === key && !p2?.ok && p3?.ok === true && !p4?.ok && p4?.collisions?.[0]?.key === key && p.stays(), `#7105 panel/asked each time: twice, and again after Skip, and theirs stays (${JSON.stringify([p1?.ok, p2?.ok, p3?.ok, p4?.ok, p.stays()])})`);
  p.v.remove();
  await apply();
  const q = theirs(), asked = (r: any): boolean => r?.ok === false && JSON.stringify(r?.result?.data ?? {}).includes(key);
  await due(withHue(75), false);
  const a = async (more: object = {}): Promise<any> => agent(withHue(75), { replace: true, ...more });
  const q1 = await a(), q2 = await a(), q3 = await a({ collisions: { [key]: 'rename' } }), q4 = await a();
  ok(asked(q1) && asked(q2) && q3?.ok === true && asked(q4) && q.stays(), `#7105 agent/asked each time: twice, and again after Rename, and theirs stays (${JSON.stringify([q1?.ok, q2?.ok, q3?.ok, q4?.ok, q.stays()])}; ${JSON.stringify(q1?.result?.data).slice(0, 200)})`);
}

console.log(`\n${executed - failed}/${executed} open-panel brand assertions passed.`);
process.exit(failed ? 1 : 0);   // the agent link's poll is still scheduled
