/**
 * THE THEME ROW'S LIST, THROUGH THE REAL `main.ts` (#678): when the file is read for it, and what the panel is sent. What counts as an edit is `test-theme-edits.ts`.
 *
 *   npx tsx apps/plugin/test-theme-edits-main.ts
 *
 * Mutations, each failing here by name: the list sent at open (`themeLook` starting `'due'`) → `open/not read`; `themeLook` kept past a check → `check/read again`;
 * the list read for each change of setting → `setting/not read again`; `themeLook.runs` not compared → `after Theme/none`.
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

step.valuesByMode[at] = { r: 1, g: 0, b: 0, a: 1 };
await check();
const held = await due(H);
const first = await send({ type: 'apply-theme', input: H }, 'apply-result'), wrote = first?.ok ? first : await send({ type: 'apply-theme', input: H, replace: true }, 'apply-result');
ok(held?.list?.length === 1 && wrote?.ok === true && JSON.stringify((await due(H))?.list) === '[]', `after Theme/none: it wrote over the edit, and the list says so with no check asked for (${first?.ok}, ${wrote?.ok})`);

console.info(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
