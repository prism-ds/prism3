/**
 * THE THEME ROW'S LIST, THROUGH THE REAL `main.ts` (#678): when the file is read for it, and what the panel is sent. What counts as an edit is `test-theme-edits.ts`.
 *
 *   npx tsx apps/plugin/test-theme-edits-main.ts
 *
 * Mutations, each failing here by name: the list sent at open (`themeLook` starting `'due'`) → `open/not read`; `themeLook` kept past a check → `check/read again`;
 * the list read for each change of setting → `setting/not read again`; `themeLook.runs` not compared → `Prism3’s/written`;
 * the print not compared (`shown` true whatever it says) → `another list/refused`; `hands` left at none for the panel → `keep/kept and named`; an edit sent nowhere written over (`stopTheme` going on
 * with no choice) → `unshown/refused`; an agent's `replace` believed before it was told (`untold` dropped) → `agent/told first`; the look not taken where no record is → `no record/asked`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.info(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;
const H = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor!, turned = { ...H, primary: { ...(H as Any).primary, h: 300 } } as BrandInput;
const file = new FileShim();
file.faces = themePlans(H).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
const posted: Any[] = [];
Object.defineProperty(file, 'root', { value: { ...file.root, name: 'a file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined } });
Object.assign(file, {
  showUI: () => undefined, ui: { postMessage: (m: Any) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, on: () => undefined, notify: () => ({ cancel: () => undefined }),
  getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }),
});
Object.assign(globalThis, { PRISM3_DEV: false, figma: file, __html__: '', PRISM3_BUILD: '2027-01-01T00:00:00Z tree-test0000' });
console.log = () => undefined;
await runApplyTheme(H, file as Any);
await import('./src/main');

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const until = async (type: string, ms = 60_000): Promise<Any> => { for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(5)) { const m = posted.find((x) => x?.type === type); if (m) return m; } return null; };
const send = async (msg: Any, back: string): Promise<Any> => { posted.length = 0; (file as Any).ui.onmessage(msg); return until(back); };
let seq = 0;
const due = async (input: BrandInput, list = true): Promise<Any> => { await send({ type: 'due-request', input, seq: ++seq }, 'file-due'); return list ? until('theme-edits') : (await wait(400), posted.find((m) => m?.type === 'theme-edits') ?? null); };
const check = (): Promise<Any> => send({ type: 'file-sets-request', input: H, seq: ++seq }, 'file-sets');

await send({ type: 'ui-ready' }, 'restore-input');
await until('file-sets');
await wait(200);
const ramp = themePlans(H).colorPlan.palette[3]!, step = file.vars.find((v: Any) => v.name === ramp.name)!, at = Object.keys(step.valuesByMode)[0]!, was = step.valuesByMode[at];
step.valuesByMode[at] = { r: 1, g: 0, b: 0, a: 1 };
ok(await due(H, false) === null, 'open/not read: opening the panel and counting what is due read no list');
await check();
const a = await due(H);
ok(a?.list?.length === 1 && a.list[0].fields[0].yours === '#FF0000', `check/read: once Updates asks for the file, the edit is listed (${JSON.stringify(a?.list)?.slice(0, 200)})`);

let reads = 0;
const real = file.getLocalVariablesAsync;
Object.defineProperty(file, 'getLocalVariablesAsync', { configurable: true, writable: true, value: (t?: string) => { reads++; return real.call(file, t); } });
const b = await due(turned);
ok(reads === 0 && b?.list?.length === 1 && b.list[0].fields[0].prism3 !== a.list[0].fields[0].prism3, `setting/not read again: another color on screen moves Prism3's side with no read of the variables (${reads} reads, ${a?.list?.[0]?.fields[0].prism3} → ${b?.list?.[0]?.fields[0].prism3})`);

step.valuesByMode[at] = was;
await check();
ok(JSON.stringify((await due(H))?.list) === '[]', 'check/read again: a value put back by hand is off the list at the next check');

/* ── the choice, and the write ── */
type Value = { r: number; g: number; b: number; a: number };
const red: Value = { r: 1, g: 0, b: 0, a: 1 }, green: Value = { r: 0, g: 1, b: 0, a: 1 }, set = (x: Value, v: Any = step): void => { v.valuesByMode[at] = { ...x }; };
const holds = (x: Value, v: Any = step): boolean => JSON.stringify(v.valuesByMode[at]) === JSON.stringify(x);
const apply = (edits?: { choice: 'keep' | 'overwrite'; print: string }, more: object = {}, input = H): Promise<Any> => send({ type: 'apply-theme', input, ...(edits ? { edits } : {}), ...more }, 'apply-result');
const looked = async (): Promise<Any> => { await check(); return due(H); };
const plain = (v: Any): string => v.name.slice(v.name.indexOf('/') + 1);
const others = file.vars.filter((v: Any) => v.name.startsWith(ramp.name.replace(/[^/]+$/, '')) && v !== step), other = others[0]! as Any;

set(red);
const un = await apply();
ok(un?.ok === false && un.brandMoved?.edits === true && holds(red), `unshown/refused: with an edit nobody was shown, nothing is written, and the panel is sent to its list (${un?.ok}, ${JSON.stringify(un?.brandMoved)})`);
const one = await looked();
const kept = await apply({ choice: 'keep', print: one?.print });
ok(!!one?.print && kept?.ok === true && holds(red) && kept.summary?.includes(`Kept your change to 1 variable: ${plain(step)}`), `keep/kept and named (${kept?.ok}, ${kept?.summary})`);
ok((await due(H))?.list?.length === 1, 'keep/still listed: the next list has it, with no check asked for');
const again = await apply();
ok(again?.ok === true && holds(red) && again.summary?.includes(plain(step)), `keep/the next update: it stays with no choice sent, since this window left it there (${again?.ok})`);

const two = await looked();
set(green, other);
const otherWas = { ...green }, stale = await apply({ choice: 'overwrite', print: two?.print });
ok(stale?.ok === false && stale.brandMoved?.edits === true && holds(red) && holds(otherWas, other), `another list/refused: an edit made since the choice stops it, and nothing is written (${stale?.ok}, ${JSON.stringify(stale?.brandMoved)})`);
const three = await looked();
const over = await apply({ choice: 'overwrite', print: three?.print });
ok(three?.list?.length === 2 && three.print !== two.print && over?.ok === true && !holds(red) && !holds(green, other) && JSON.stringify((await due(H))?.list) === '[]', `Prism3’s/written: both on the list are put back, and it is empty after (${three?.list?.length}, ${over?.ok})`);

// An edit that lands while the version is saved, after the choice was checked.
set(red);
const four = await looked();
(file as Any).saveVersionHistoryAsync = async () => { set(green, other); return { id: 'v' }; };
const late = await apply({ choice: 'overwrite', print: four?.print });
ok(late?.ok === false && holds(red) && holds(green, other), `while the version saves/refused: nothing is written (${late?.ok})`);
(file as Any).saveVersionHistoryAsync = async () => ({ id: 'v' });

await apply({ choice: 'overwrite', print: (await looked())?.print });

/* ── an agent ── */
let n = 0;
(file as Any).ui.onmessage({ type: 'agent-link', on: true });
const agent = async (more: object = {}): Promise<Any> => {
  const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`; posted.length = 0;
  (file as Any).ui.onmessage({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', issuedAt: new Date().toISOString(), args: { input: H, ...more } } });
  for (const t0 = Date.now(); Date.now() - t0 < 60_000; await wait(5)) { const m = posted.find((x) => x?.type === 'agent-result' && x.result?.id === id); if (m) return m.result; }
  return null;
};
const saidOf = (r: Any): string => `${r?.result?.verdict?.summary ?? ''}`;
set(red);
const g1 = await agent();
ok(g1?.ok === true && holds(red) && saidOf(g1).includes(plain(step)), `agent/kept: its update goes on, keeps the edit and names it (${g1?.ok}, ${saidOf(g1)})`);
const g2 = await agent({ replace: true });
ok(g2?.ok === false && holds(red) && saidOf(g2).includes(plain(step)), `agent/told first: replace over an edit it wasn't refused over is refused, by name (${g2?.ok}, ${saidOf(g2)})`);
const g3 = await agent({ replace: true });
ok(g3?.ok === true && !holds(red), `agent/then replaced: sent again, it writes Prism3's (${g3?.ok})`);

/* ── a file that can't say ── */
set(red);
const data = (file as Any).rootData as Map<string, string>;
for (const k of [...data.keys()]) if (/^prism3\/theme(Held|Record|Details|Coming)/.test(k)) data.delete(k);
const blind = await looked();
ok(blind?.unsure === true && blind.list?.length === 1 && blind.list[0].fields[0].yours === '#FF0000', `no record/asked: the one place this update changes is listed, as one Prism3 can't tell (${blind?.unsure}, ${JSON.stringify(blind?.list).slice(0, 900)})`);
const b0 = await apply();
ok(b0?.ok === false && b0.brandMoved?.edits === true && holds(red), `no record/waits: nothing is written until somebody chooses (${b0?.ok})`);
const b1 = await apply({ choice: 'keep', print: blind?.print });
ok(b1?.ok === true && holds(red) && (await due(H))?.list?.length === 1 && !(await due(H))?.unsure, `no record/kept: it stays, and from then on it is known to be somebody's (${b1?.ok})`);

console.info(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
