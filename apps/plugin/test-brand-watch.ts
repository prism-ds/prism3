/**
 * AN OPEN PANEL SAYS WHEN THE FILE'S BRAND CHANGED (#6739, owner decision A, 2026-12-31), through the real `main.ts`.
 *
 *   npx tsx apps/plugin/test-brand-watch.ts
 *
 * The look runs on a timer while a panel is open. Here the timer is held, and each "look" below is one turn of it. EXPECTED,
 * typed: what the panel is told after each thing that can happen to the file. A teammate is `runApplyTheme` straight on the
 * file model, which is what a second person's copy of Prism3 does, with nothing said to this panel. The agent goes through
 * the plugin's own dispatcher.
 *
 * INDEPENDENCE (docs/34): what the panel should hear is written here case by case, and the cost of a look is counted on the
 * file model itself, not read off the module.
 *
 * Mutations this fails by name:
 *   · `brandWatch.knows` dropped after a write (`applyTheme`) → `#6739 own write`, `#6739 agent write`;
 *   · `busy` answering false → `#6739 own write in flight`;
 *   · `knows` dropped from `brand-taken` → `#6739 loaded`;
 *   · `said` not kept → `#6739 said once`;
 *   · a look that reads the variables → `#6739 cost`;
 *   · `forget` dropped from `brand-taken` → `#6739 load, undone at once`, `#6739 third brand`;
 *   · `close` not clearing the timer → `#6739 close`;
 *   · `knows` dropped where a write saved its brand and threw → `#6739 threw after saving`.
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
const J = JSON.stringify;

console.log('An open panel says when the file\'s brand changed (#6739)');

const base = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor) as BrandInput;
const withHue = (h: number): BrandInput => ({ ...structuredClone(base), primary: { ...(base as any).primary, h } }) as BrandInput;

const file = new FileShim();
const faces = new Map<string, { family: string; style: string }>();
for (const r of themePlans(base).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];

const posted: any[] = [];
let onSaved: (() => void) | null = null;
/** What a look reads of the file, counted. */
let reads = { brand: 0, other: 0 };
const own = file.root;
const root = { ...own, name: 'shared file', type: 'DOCUMENT', children: [] as unknown[], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined,
  setSharedPluginData: (ns: string, k: string, v: string): void => { own.setSharedPluginData(ns, k, v); if (k === 'brandInput') { const f = onSaved; onSaved = null; f?.(); } },
  getSharedPluginData: (ns: string, k: string): string => { if (k === 'brandInput') reads.brand++; else reads.other++; return own.getSharedPluginData(ns, k); } };
Object.defineProperty(file, 'root', { value: root });
Object.assign(file, {
  showUI: () => undefined,
  ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null as null | ((m: unknown) => void), resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined },
  on: () => undefined,
  notify: () => ({ cancel: () => undefined }),
  getNodeByIdAsync: async () => null,
  loadAllPagesAsync: async () => undefined,
  saveVersionHistoryAsync: async () => ({ id: 'v' }),
});
const g = globalThis as Record<string, unknown>;
g.PRISM3_DEV = false;
const heard: Record<string, () => void> = {};
(file as unknown as { on: (e: string, f: () => void) => void }).on = (e, f) => { heard[e] = f; };
g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2027-01-01T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

// The look's timer, held here: the only timer set at the watch's interval.
const realInterval = globalThis.setInterval;
let turn: (() => void) | null = null;
let every = 0;
g.setInterval = (f: () => void, ms: number) => { if (ms === 3000) { turn = f; every = ms; return 77; } return realInterval(f, ms); };
const realClear = globalThis.clearInterval;
const cleared: unknown[] = [];
g.clearInterval = (t: unknown) => { cleared.push(t); if (t !== 77) realClear(t as never); };

const teammate = async (b: BrandInput): Promise<void> => {
  const r = await runApplyTheme(b, file as any);
  if (!r.guarded.ok) throw new Error('premise: the teammate\'s Theme write ran');
};
await teammate(withHue(195));
await import('./src/main');

const toMain = (msg: unknown): void => (file as unknown as { ui: { onmessage: (m: unknown) => void } }).ui.onmessage(msg);
const until = async (find: () => any, ms = 120_000): Promise<any> => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const r = find(); if (r) return r; await new Promise((res) => setTimeout(res, 2)); }
  return null;
};
const send = async (msg: unknown, ...kinds: string[]): Promise<any> => { posted.length = 0; toMain(msg); return until(() => posted.find((m) => kinds.includes(m?.type) || m?.type === 'refused')); };
/** One turn of the timer: what the panel was told, as `[moved, loadable]` pairs. */
const look = (): unknown[] => { const from = posted.length; turn?.(); return posted.slice(from).filter((m) => m.type === 'file-brand').map((m) => [m.moved, m.loadable]); };
const said = (label: string, want: unknown[]): void => { const got = look(); ok(J(got) === J(want), `${label} (${J(got)})`); };

await send({ type: 'ui-ready' }, 'restore-input');
ok(every === 3000 && turn !== null, `premise: an open panel looks every 3 seconds (${every})`);
said('#6739 unchanged: a file as the panel opened on it says nothing', []);

await send({ type: 'saved-input-request' }, 'saved-input');   // answered once the read made at open has ended
await teammate(withHue(300));
const vars = (file as any).getLocalVariablesAsync;
let asked = 0;
(file as any).getLocalVariablesAsync = async (...a: unknown[]) => { asked++; return vars.apply(file, a); };
/** One look, and what it alone read: a look is synchronous, so nothing else runs inside it. */
const counted = (label: string, want: unknown[]): number[] => { reads = { brand: 0, other: 0 }; asked = 0; said(label, want); return [reads.brand, reads.other, asked]; };
const first = counted('#6739 teammate: another window\'s brand is said once it is saved, with Load', [[true, true]]);
const second = counted('#6739 said once: the next look says nothing more', []);
ok(first[1] === 0 && first[2] === 0 && J(second) === J([1, 0, 0]), `#6739 cost: a look reads the saved brand and nothing else of the file, once when it is unchanged ([brand, other shared data, variable reads]: ${J(first)}, then ${J(second)})`);
(file as any).getLocalVariablesAsync = vars;

const loaded = await send({ type: 'saved-input-request' }, 'saved-input');
toMain({ type: 'brand-taken', sent: loaded?.sent });
said('#6739 loaded: once the panel shows the file\'s brand, the line has nothing to say', [[false, false]]);

const mine = await send({ type: 'apply-theme', input: withHue(40) }, 'apply-result');
ok(mine?.ok === true, `premise: the panel's write ran (${mine?.ok})`);
said('#6739 own write: this window\'s own write is no change', []);

// In flight: the brand lands while this window's write is still running, and nothing is said of it.
let during: unknown[] = [];
onSaved = () => { during = look(); };
await send({ type: 'apply-theme', input: withHue(41) }, 'apply-result');
ok(onSaved === null && J(during) === J([]), `#6739 own write in flight: nothing is said between the brand being saved and the write ending (${J(during)})`);
said('#6739 own write in flight, after it: nothing either', []);

// An agent in this window, with the panel holding no edits of its own, and then with an edit made while it writes.
const agent = async (input: BrandInput, id: string): Promise<any> => {
  posted.length = 0;
  const p = until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === id)?.result);
  toMain({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', issuedAt: new Date().toISOString(), args: { input } } });
  return p;
};
toMain({ type: 'agent-link', on: true });
await send({ type: 'due-request', input: withHue(41), seq: 1, unsaved: false }, 'file-due');
const a1 = await agent(withHue(50), 'a1');
ok(a1?.ok === true, `premise: the agent's write ran (${a1?.ok}, ${J(a1?.error)})`);
said('#6739 agent write: an agent in this window is no change', []);
await send({ type: 'due-request', input: withHue(50), seq: 2, unsaved: false }, 'file-due');
const styles = (file as any).getLocalTextStylesAsync;
let edited = false;
(file as any).getLocalTextStylesAsync = async (...a: unknown[]) => {
  if (!edited && (storedInput(file.root as any) as any)?.primary?.h === 50 && file.root.getSharedPluginData(NS, EMISSION_KEY) === '') { edited = true; toMain({ type: 'due-request', input: withHue(51), seq: 3, unsaved: true }); }
  return styles.apply(file, a);
};
const a2 = await agent(withHue(60), 'a2');
(file as any).getLocalTextStylesAsync = styles;
ok(edited && a2?.ok === true, `premise: the agent's write ran past an edit the panel keeps (${edited}, ${a2?.ok}, ${J(a2?.error)}, ${a2?.result?.verdict?.summary})`);
said('#6739 agent write, panel edited meanwhile: still no change to say', []);

// #6720: a person's undo puts the file's data back as it was before this window's write, and redo brings it again.
await send({ type: 'apply-theme', input: withHue(65) }, 'apply-result');   // stopped, as the panel doesn't know the agent's brand
await send({ type: 'apply-theme', input: withHue(65), replace: true }, 'apply-result');
look();
const before = new Map(file.rootData);
const w = await send({ type: 'apply-theme', input: withHue(70) }, 'apply-result');
ok(w?.ok === true, `premise: the write to be undone ran (${w?.ok}, ${w?.summary})`);
said('premise: nothing is said of the write itself', []);
const after = new Map(file.rootData);
const lay = (d: Map<string, string>): void => { file.rootData.clear(); for (const [k, v] of d) file.rootData.set(k, v); };
lay(before);
said('#6739 #6720 undo: a person\'s undo of a Theme write is a change, with Load', [[true, true]]);
lay(after);
said('#6739 #6720 redo: redone, the file holds what the window knows again', [[false, false]]);

// A brand this build can't read, and then none at all.
file.root.setSharedPluginData(NS, 'brandInput', J({ v: 9999, input: { from: 'a newer build' } }));
said('#6739 unreadable: a brand this build can\'t read is said, with no Load', [[true, false]]);
file.root.setSharedPluginData(NS, 'brandInput', '');
said('#6739 removed: a file with no brand has none to load', [[false, false]]);

// A panel opened again knows what it opens on.
await teammate(withHue(80));
await send({ type: 'ui-ready' }, 'restore-input');
said('#6739 reopened: a panel opened on the new brand has nothing to say', []);

// The panel drops the line itself as it shows a brand, so the host has to tell it again where the file still differs.
const load = async (): Promise<number> => { const r = await send({ type: 'saved-input-request' }, 'saved-input'); toMain({ type: 'brand-taken', sent: r?.sent }); return r?.sent; };
await teammate(withHue(100));
said('premise: a teammate\'s brand is said', [[true, true]]);
let sent = await load();
toMain({ type: 'brand-taken', sent, undone: true });
said('#6739 load, undone at once: the old brand is back on screen, and the line comes back', [[true, true]]);
sent = await load();
said('premise: loaded', [[false, false]]);
toMain({ type: 'brand-taken', sent, undone: true });
said('#6739 load, a look, then undone: the line comes back', [[true, true]]);
const held = await send({ type: 'saved-input-request' }, 'saved-input');
await teammate(withHue(110));
said('premise: a third brand is said while the replace question is open', [[true, true]]);
toMain({ type: 'brand-taken', sent: held?.sent });
said('#6739 third brand: the second is loaded and the file holds the third, so the line comes back', [[true, true]]);
await load();
said('premise: the third is loaded', [[false, false]]);

// A write that saved its brand and then threw is still this window's.
onSaved = () => { throw new Error('the host stopped'); };
const broke = await send({ type: 'apply-theme', input: withHue(120) }, 'apply-result');
ok(onSaved === null && broke?.ok === false && broke?.headline === '✗ write failed', `premise: the write saved its brand, then threw (${broke?.headline})`);
said('#6739 threw after saving: the brand it saved is this window\'s own', []);

// Closing the panel stops the timer.
cleared.length = 0;
heard.close?.();
ok(cleared.includes(77), `#6739 close: closing the plugin clears the look's timer (${J(cleared)})`);

console.log(`\n${executed - failed}/${executed} passed`);
if (executed !== 31) { console.error(`expected 31 arms, ran ${executed}`); process.exit(1); }
process.exit(failed ? 1 : 0);
