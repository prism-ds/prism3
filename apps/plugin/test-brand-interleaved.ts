/**
 * TWO WINDOWS ON ONE FILE, INTERLEAVED AT EVERY WAIT (#6009), through the real `main.ts`.
 *
 *   npx tsx apps/plugin/test-brand-interleaved.ts
 *
 * THE RULE (`src/file-moved.ts`): a window knows what it set, noted as it set it, on top of what it knew just before; if the file
 * holds anything else as a write starts, it asks. Each fix before this one closed one path and left another, so this is a table:
 * every operation of this window, by each wait inside it, by what of the other window's arrives there.
 *
 *   OPERATIONS  open, Reset, Load, Update file, Replace, an agent's `apply-theme` and `set-override`, a write that stops part-way.
 *               "Close and reopen" follows each one.
 *   WAITS       each host call the operation waits on, and each time it hands the thread back. Font loads count once per run
 *               of them. The clock is stepped, so the hand-backs inside a loop fall in the same places each time.
 *   ARRIVALS    the other window's variables, its styles, half its variables, its saved brand with the rest of the root's data,
 *               its saved brand alone, or everything.
 *
 * WHAT IS CHECKED, read from the file and never from the plugin's own account:
 *   · before the write starts, whatever arrives stops it, and a stopped write changes nothing;
 *   · afterwards, if the file holds anything but what this window left, or a whole brand it was given, the next Update file asks,
 *     in the same panel and in one opened after;
 *   · if it holds only that, the next one doesn't ask.
 *
 * THEN ONE WINDOW ALONE, over the brands that write in unusual ways: what it noted must be all the file holds, or it would ask with
 * nobody else there. The host there rounds colors, and fills a new mode and a new variable, as Figma does.
 *
 * FULL=1 plays every arrival at every wait; without it, a third of them, so the suite takes about a minute. ONLY=<operation> plays one, ONLY=alone the last part.
 *
 * INDEPENDENCE (docs/34): what each operation leaves is measured by running it alone. The other window's values are a real Theme
 * write's, taken off the file and laid back on it raw.
 *
 * Mutations this fails by name:
 *   · the stamp and the panel's knowledge read back after the write, in place of `notes.values()` → `#6009 table/write`, `/agent`;
 *   · the saved brand not looked at again as the last check ends (`go`) → `#6009 table/write`;
 *   · an agent's `apply-theme` not asked about the file (#7097) → `#6009 table/agent`;
 *   · a stamp for another brand believed (`ix.brand` not compared) → `#6009 table/open`;
 *   · a part-way write read back as known → `#6009 table/part-way`;
 *   · a style not noted (`notedStyles` left out) → `#6009 table/premise`, `#6009 alone`;
 *   · an unchanged value looked at once a run, not as its turn comes (`held` in `write-differs.ts`) → `#6009 left alone/never taken`;
 *   · an added mode not carried to the variables this write didn't set (`added`) → `#6009 alone/high contrast added`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { conflictKey } from './src/collision-choice';
import { heldAgrees, readValues } from './src/file-moved';
import { NS, markOf } from './src/persist-figma';
import { EMISSION_KEY } from './src/theme-emission';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.log('Two windows on one file, interleaved at every wait (#6009)');

const base = structuredClone((EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor) as any;
const withHue = (h: number, extra: object = {}): BrandInput => ({ ...structuredClone(base), primary: { ...base.primary, h }, ...extra }) as BrandInput;

/* ── the host ── */
const file = new FileShim() as any;
const faces = new Map<string, { family: string; style: string }>();
for (const r of themePlans(base).textPlan) faces.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
file.faces = [...faces.values()];
const posted: any[] = [];
const rootOf = file.root;
/** The waits of the operation running, and what to do at one of them. `writes`: how many had passed when the write started. */
let points: string[] | null = null, writes = -1, at: (i: number, name: string) => void = () => undefined;
const point = (name: string): void => { if (points && !(name === 'loadFontAsync' && points.at(-1) === name)) { points.push(name); at(points.length - 1, name); } };
Object.defineProperty(file, 'root', { value: { ...rootOf, name: 'shared file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined,
  setSharedPluginData: (ns: string, k: string, v: string) => { if (points && writes < 0 && k === EMISSION_KEY && v === '') writes = points.length; rootOf.setSharedPluginData(ns, k, v); } } });
Object.assign(file, {
  showUI: () => undefined, ui: { postMessage: (m: unknown) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, on: () => undefined, notify: () => ({ cancel: () => undefined }),
  getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }),
});
for (const k of ['getLocalVariableCollectionsAsync', 'getLocalVariablesAsync', 'getLocalEffectStylesAsync', 'getLocalPaintStylesAsync', 'getLocalGridStylesAsync', 'getLocalTextStylesAsync', 'loadFontAsync', 'listAvailableFontsAsync', 'saveVersionHistoryAsync']) {
  const real = file[k].bind(file);
  file[k] = async (...a: unknown[]) => { const r = await real(...a); point(k); return r; };
}
const g = globalThis as any;
g.PRISM3_DEV = false; g.figma = file; g.__html__ = ''; g.PRISM3_BUILD = '2026-12-27T00:00:00Z tree-test0000';
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
const realNow = Date.now, realTimeout = globalThis.setTimeout, began = realNow();
let clock = realNow();
Date.now = () => (clock += 0.25);
g.setTimeout = (f: () => void, ms?: number, ...a: unknown[]) => (ms ? realTimeout(f, ms, ...a) : setImmediate(() => { point('hand-back'); f(); }));   // no wait on the clock

/* ── what the file holds ── */
const STYLE = ['effects', 'paints', 'layoutGrids', 'fontName', 'fontSize', 'lineHeight', 'letterSpacing', 'textCase', 'textDecoration', 'boundVariables'] as const;
type Shot = { vars: Map<string, any>; styles: Map<string, any>; root: Map<string, string> };
const styles = (): any[] => Object.values(file.styles).flat() as any[];
const shot = (): Shot => structuredClone({ vars: new Map(file.vars.map((v: any) => [v.id, v.valuesByMode])), styles: new Map(styles().map((s) => [s.id, Object.fromEntries(STYLE.filter((k) => k in s).map((k) => [k, s[k]]))])), root: new Map(file.rootData) }) as Shot;
const BRAND = `${NS}/brandInput`;
/** Everything the rule is about, in one string: the values, the styles and the saved brand. */
const state = (s: Shot = shot()): string => JSON.stringify([[...s.vars], [...s.styles], s.root.get(BRAND)]);
const lay = (s: Shot, what: { vars?: 'all' | 'half'; styles?: boolean; root?: 'all' | 'brand' }): void => {
  const c = structuredClone(s);
  let i = 0;
  if (what.vars) for (const v of file.vars) if (what.vars === 'all' || i++ % 2) v.valuesByMode = c.vars.get(v.id);
  if (what.styles) for (const x of styles()) Object.assign(x, c.styles.get(x.id));
  if (what.root === 'all') { file.rootData.clear(); for (const [k, v] of c.root) file.rootData.set(k, v); }
  if (what.root === 'brand') file.rootData.set(BRAND, c.root.get(BRAND));
};
const ALL = { vars: 'all', styles: true, root: 'all' } as const;
const ARRIVALS = { variables: { vars: 'all' }, styles: { styles: true }, half: { vars: 'half' }, 'saved brand': { root: 'all' }, 'brand alone': { root: 'brand' }, everything: ALL } as const;
type Arrival = keyof typeof ARRIVALS;
const KINDS = Object.keys(ARRIVALS) as Arrival[];

/* ── the two windows ── */
const wrote = async (b: BrandInput): Promise<Shot> => { if (!(await runApplyTheme(b, file)).guarded.ok) throw new Error('premise: a Theme write ran'); return shot(); };
const SHADOW = { shadow: { softness: 1.8 } };
await wrote(withHue(312, { density: 'compact' }));   // with the ones below, makes every variable and style, so what follows moves values alone
await wrote(withHue(140, { shadow: { softness: 0.6 }, radiusScale: 2 }));
const first = await wrote(withHue(200, SHADOW)), theirs = await wrote(withHue(140, { shadow: { softness: 0.6 }, radiusScale: 2 })), mine = await wrote(withHue(312));
const ids = (s: Shot): string => [...s.vars.keys(), ...s.styles.keys()].join();
if (ids(first) !== ids(mine) || ids(theirs) !== ids(mine) || ids(await wrote(withHue(313, { density: 'compact' }))) !== ids(mine)) throw new Error('premise: the brands move values alone');

await import('./src/main');
const toMain = (m: unknown): void => file.ui.onmessage(m);
const until = async (find: () => any): Promise<any> => { for (let i = 0; i < 400_000; i++) { const r = find(); if (r) return r; await new Promise((r2) => setImmediate(r2)); } throw new Error('no answer'); };
const send = async (m: unknown, kind: string): Promise<any> => { posted.length = 0; toMain(m); const r = await until(() => posted.find((x) => x?.type === kind || x?.type === 'refused')); if (r.type === 'refused') throw new Error('refused as busy'); return r; };
let n = 0;
const agent = async (cmd: string, args: object): Promise<any> => { posted.length = 0; const id = `a${++n}`; toMain({ type: 'agent-command', command: { v: 1, id, cmd, issuedAt: new Date(realNow()).toISOString(), args } }); return until(() => posted.find((m) => m?.type === 'agent-result' && m.result?.id === id)?.result); };
const take = (sent?: number): void => { if (sent !== undefined) toMain({ type: 'brand-taken', sent }); };
const apply = (input: BrandInput, replace = false, edits?: { choice: 'keep' | 'overwrite'; print: string }) => send({ type: 'apply-theme', input, ...(replace ? { replace } : {}), ...(edits ? { edits } : {}) }, 'apply-result');
/** The list Updates asks for, as it opens. */
const listed = async (): Promise<any> => { await send({ type: 'file-sets-request', input: MINE, seq: ++n }, 'file-sets'); return send({ type: 'due-request', input: MINE, seq: ++n }, 'theme-edits'); };
let print = '';
/** Opens the panel, and waits for the read it starts: a Reset is answered after it. Nothing is taken, so it changes nothing. */
const open = async (): Promise<any> => { const r = await send({ type: 'ui-ready' }, 'restore-input'); await send({ type: 'saved-input-request' }, 'saved-input'); return r.input; };
const NEXT = withHue(313, { density: 'compact' });
toMain({ type: 'agent-link', on: true });

/** `run` answers whether it wrote, and the brand it put on this window's screen, if it did. `stops`: whether what arrives before the
 *  write must stop it, which is every operation that writes: an agent's `apply-theme` too since #7097. */
type Op = { name: string; start: Shot; before?: () => Promise<unknown>; run: () => Promise<{ ok: boolean; brand?: BrandInput }>; stops?: true; partWay?: true; every: number };
const CHANGE = [{ mode: 'light', role: 'interactive.primary.border.rest', palette: 'primary', step: '700' }];
let hash = '';
const MINE = withHue(312, { density: 'compact' });
const OPS: Op[] = [
  { name: 'open', start: mine, every: 1, run: async () => ({ ok: true, brand: await open() }) },
  { name: 'reset', start: mine, every: 1, run: async () => { const r = await send({ type: 'saved-input-request' }, 'saved-input'); take(r.sent); return { ok: true, brand: r.input }; } },
  { name: 'load', start: mine, every: 1, before: async () => { lay(first, ALL); if ((await apply(MINE)).brandMoved?.loadable !== true) throw new Error('premise: Load is offered'); }, run: async () => { const r = await send({ type: 'saved-input-request' }, 'saved-input'); take(r.sent); return { ok: true, brand: r.input }; } },
  { name: 'write', start: mine, every: 1, stops: true, run: async () => ({ ok: (await apply(MINE)).ok }) },
  { name: 'replace', start: mine, every: 4, stops: true, before: async () => { lay(first, ALL); if ((await apply(MINE)).brandMoved?.loadable !== true) throw new Error('premise: it asks'); }, run: async () => ({ ok: (await apply(MINE, true)).ok }) },
  // #678: what was changed is listed in Updates, and Prism3's is chosen over that list.
  { name: 'listed', start: mine, every: 6, stops: true, before: async () => { lay(first, ARRIVALS.variables); const l = await listed(); if (!l.list?.length) throw new Error('premise: it is listed'); print = l.print; }, run: async () => ({ ok: (await apply(MINE, false, { choice: 'overwrite', print })).ok }) },
  { name: 'agent', start: mine, every: 3, stops: true, before: () => send({ type: 'due-request', input: withHue(312), seq: 1, unsaved: false }, 'file-due'), run: async () => { const r = await agent('apply-theme', { input: MINE }); take(posted.find((m) => m.type === 'restore-input')?.sent); return { ok: r.ok }; } },
  { name: 'set-override', start: mine, every: 4, stops: true, before: async () => { await send({ type: 'due-request', input: withHue(312), seq: 1, unsaved: false }, 'file-due'); hash = (await agent('set-override', { changes: CHANGE, confirm: false })).result.data.previewHash; }, run: async () => { const r = await agent('set-override', { changes: CHANGE, confirm: true, previewHash: hash }); take(posted.find((m) => m.type === 'restore-input')?.sent); return { ok: r.ok }; } },
  { name: 'part-way', start: mine, every: 3, stops: true, partWay: true, run: async () => ({ ok: (await apply(MINE)).ok }) },
];

/** One case: the operation from its start, with `kind` arriving at wait `k`, and a stop at wait `stop`. */
const play = async (op: Op, k: number, kind: Arrival | null, stop = -1): Promise<{ ok: boolean; brand?: BrandInput; points: string[]; writes: number; arrived: boolean; undisturbed: boolean }> => {
  lay(op.start, ALL);
  await open();
  await op.before?.();
  let arrived = false, closed = false;
  points = []; writes = -1;
  at = (i) => {
    if (i === k && kind) { lay(theirs, ARRIVALS[kind]); arrived = true; }
    // At that wait, or at the next host call: what arrived can shift the waits by a few, and a hand-back's throw is nobody's to catch.
    if (stop >= 0 && i >= stop && !closed && points![i] !== 'hand-back') { closed = true; throw new Error('Prism3 closed'); }
  };
  const r = await op.run();
  const seen = { points, writes };
  points = null;
  const now = state();
  if (kind) lay(theirs, ARRIVALS[kind]);
  const undisturbed = state() === now;   // all of what arrived is still there
  return { ...r, ...seen, arrived, undisturbed };
};

/** What a style looks like by itself: without a setting a variable gives it, at any depth, which is the variable's. */
const own = (x: any): any => (Array.isArray(x) ? x.map(own) : !x || typeof x !== 'object' ? x : Object.fromEntries(Object.entries(x).filter(([k]) => !(k in (x.boundVariables ?? {})) && !(k === 'fontName' && x.boundVariables?.fontFamily)).map(([k, v]) => [k, k === 'boundVariables' ? v : own(v)])));
const lookOf = (s: any): string => JSON.stringify(own(Object.fromEntries(STYLE.filter((k) => s && k in s).map((k) => [k, s[k]]))));
const stylesIn = (left: Shot): any[] => styles().filter((s) => { const t = lookOf(theirs.styles.get(s.id)); return t === lookOf(s) && t !== lookOf(left.styles.get(s.id)); });
/** #678: each of the other window's values that is in the file now and that this window doesn't leave there, and whether all of those are still there. */
const theirsIn = (left: Shot): (() => boolean) => {
  const at = file.vars.flatMap((v: any) => Object.keys(v.valuesByMode).filter((m) => { const x = JSON.stringify(theirs.vars.get(v.id)?.[m]); return x === JSON.stringify(v.valuesByMode[m]) && x !== JSON.stringify(left.vars.get(v.id)?.[m]); }).map((m) => [v, m, JSON.stringify(v.valuesByMode[m])] as const)), looks = stylesIn(left).map((s) => [s, lookOf(s)] as const);
  return () => at.length + looks.length > 0 && looks.every(([s, x]) => lookOf(s) === x) && at.every(([v, m, x]: readonly [any, string, string]) => JSON.stringify(v.valuesByMode[m]) === x);
};
/** #678: whether every value of theirs that came in as a change is in the file still. */
const allKept = (kind: Arrival, start: Shot): boolean => kind === 'styles' ? styles().every((s) => { const t = lookOf(theirs.styles.get(s.id)); return t === lookOf(start.styles.get(s.id)) || t === lookOf(s); }) : file.vars.every((v: any, i: number) => (kind === 'half' && !(i % 2)) || Object.keys(v.valuesByMode).every((m) => { const x = JSON.stringify(theirs.vars.get(v.id)?.[m]); return x === JSON.stringify(start.vars.get(v.id)?.[m]) || x === JSON.stringify(v.valuesByMode[m]); }));
const whole = state(theirs), brandOf = (s: string): string => JSON.stringify(JSON.parse(JSON.parse(s)[2]).input?.primary);
const only = process.env.ONLY, thin = process.env.FULL ? 1 : 3;
for (const op of OPS) {
  if (only && only !== op.name) continue;
  // Alone first: what it leaves, its waits, and that the next Update file doesn't ask.
  let alone = await play(op, -1, null);
  let stop = -1;
  if (op.partWay) { const half = Math.floor((alone.writes + alone.points.length) / 2); stop = alone.points.findIndex((p, i) => i >= half && p !== 'hand-back');   // a host call: a hand-back's throw is nobody's to catch
    alone = await play(op, -1, null, stop); if (alone.ok) throw new Error('premise: the write stopped part-way'); }
  const left = shot(), leaves = state(left), sent = alone.brand;
  const quiet = await apply(NEXT);
  lay(left, ALL); await open();
  const later = await apply(NEXT);
  ok(quiet.ok && (op.partWay ? !!later.brandMoved : later.ok), `#6009 table/premise ${op.name}: with nobody else in the file the next Update file ${op.partWay ? 'finishes, and one opened after asks' : "doesn't ask, in this panel or one opened after"} (${quiet.ok}, ${later.ok}, ${alone.points.length} waits, ${alone.writes} before the write)`);
  const bad: string[] = [];
  let cases = 0, stopped = 0, asked = 0, clean = 0;
  const waits = stop < 0 ? alone.points.length : stop;
  const version = alone.points.indexOf('saveVersionHistoryAsync');
  for (let i = 0; i < waits; i++) for (const [j, kind] of KINDS.entries()) {
    // From the write on, one arrival at a wait, in turn, since each is a whole write to run.
    const writing = !!op.stops && i >= alone.writes, step = op.every * (writing ? thin : 1);
    // Between the version and the write, a saved brand at every wait, with the rest of the root's data or without: nothing else looks for it there.
    const last = !!op.stops && i > version && i < alone.writes && kind.includes('brand');
    if (last ? thin > 1 && (i + j) % 2 : op.every > 1 || writing ? i % step || (i / step) % KINDS.length !== j : (i + j) % thin) continue;
    const c = await play(op, i, kind, stop);
    const where = `${kind} at ${i} ${c.points[i]}`;
    cases++;
    if (!c.arrived) { bad.push(`${where}: never arrived`); continue; }
    const now = shot(), holds = state(now);
    // Before the write: up to the version, whatever it is; until the write itself, a saved brand.
    if (op.stops && (i <= version || (i < alone.writes && kind.includes('brand')))) {
      // #678: an agent is stopped by no variable somebody changed: it goes on, and leaves each. The other window's variables alone are no different from that.
      const keeps = (op.name === 'agent' || op.name === 'set-override') && (kind === 'variables' || kind === 'half' || kind === 'styles');
      if (keeps && c.writes >= 0 ? !allKept(kind, op.start) : c.writes >= 0 || !c.undisturbed) { bad.push(`${where}: written over`); continue; }
      stopped++;
    }
    // This window knows what it left, or a whole brand it was given.
    const given = c.brand ? JSON.stringify((c.brand as any).primary) : null;
    const knows = (holds === leaves && (!sent || given === JSON.stringify((sent as any).primary))) || (holds === whole && given === brandOf(whole));
    const stay = theirsIn(left), next = await apply(NEXT);
    if (knows) { clean++; if (!next.ok) bad.push(`${where}: asked with nothing of theirs there`); continue; }
    // #678: or it goes on and leaves every value of theirs, named.
    if (next.ok && stay() && /Kept your change/.test(next.summary)) { asked++; continue; }
    if (!next.brandMoved || state() !== holds) { bad.push(`${where}: the next Update file didn't ask`); continue; }
    asked++;
    await open();
    // A whole brand is one it can open on.
    if (holds === whole) continue;
    const after = await apply(NEXT);
    if (!after.brandMoved || state() !== holds) bad.push(`${where}: a panel opened after didn't ask`);
  }
  ok(!bad.length && cases > 0 && asked > 0, `#6009 table/${op.name}: ${cases} interleavings, ${stopped} stopped before the write, ${asked} asked at the next, ${clean} with nothing of theirs left${bad.length ? `\n      ${bad.length} WRONG:\n      ${bad.slice(0, 12).join('\n      ')}` : ''}`);
}

/* ── one window alone ── */
if (!only || only === 'alone') {
  console.log('\none window alone, over brands that write in unusual ways');
  const examples = EXAMPLE_BRANDS_JSON as Record<string, any>;
  /** A file that fills and rounds as Figma does: an added mode copies each variable's first, a new variable holds a blank in every mode,
   *  and a color is kept in single precision. */
  const figmaLike = (brands: BrandInput[], lacks?: string): any => {
    const f = new FileShim() as any;
    const all = new Map<string, { family: string; style: string }>();
    for (const b of brands) for (const r of themePlans(b).textPlan) if (r.fontStyle !== lacks) all.set(`${r.fontFamilyPrimary}|${r.fontStyle}`, { family: r.fontFamilyPrimary, style: r.fontStyle });
    f.faces = [...all.values()];
    const newCollection = f.createVariableCollection.bind(f), newVariable = f.createVariable.bind(f);
    f.createVariableCollection = (name: string) => { const c = newCollection(name), add = c.addMode.bind(c); c.addMode = (m: string) => { const id = add(m); for (const v of f.vars) if (v.variableCollectionId === c.id) v.valuesByMode[id] = v.valuesByMode[c.modes[0].modeId]; return id; }; return c; };
    f.createVariable = (name: string, c: any, type: string) => {
      const v = newVariable(name, c, type), set = v.setValueForMode;
      for (const m of c.modes) v.valuesByMode[m.modeId] = type === 'COLOR' ? { r: 1, g: 1, b: 1, a: 1 } : type === 'STRING' ? '' : 0;
      v.setValueForMode = function (m: string, x: any) { set.call(v, m, x && typeof x === 'object' && 'r' in x ? { r: Math.fround(x.r), g: Math.fround(x.g), b: Math.fround(x.b), a: Math.fround(x.a ?? 1) } : x); };
      return v;
    };
    return f;
  };
  const agrees = async (f: any, b: BrandInput): Promise<boolean> => heldAgrees(f.root, markOf(b), await readValues(f));
  const plain = withHue(312), night = { ...plain, customModes: [{ name: 'night', base: 'dark' }] } as BrandInput;
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(examples.prism3);
  const drop = (o: any): any => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  const one = { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
  const semi = [...new Set(themePlans(plain).textPlan.map((r) => r.fontStyle))].at(-1)!;
  for (const [name, runs, lacks] of [
    ['first write, then again', [plain, plain]],
    ['high contrast added', [{ ...plain, modes: ['light', 'dark'] } as BrandInput, plain]],
    ['custom mode added', [plain, night]],
    ['custom mode removed', [night, plain]],
    ['a mode takes its own density', [plain, { ...plain, modeLevers: { dark: { density: 'compact' } } } as BrandInput, plain]],
    ['gradients, then none', [examples.aurora, { ...structuredClone(examples.aurora), gradients: undefined }]],
    ['two brands, then one', [examples.prism3, one]],
    ['one brand, then two', [one, examples.prism3]],
    [`a face it lacks (${semi})`, [plain, withHue(300)], semi],
  ] as [string, BrandInput[], string?][]) {
    const f = figmaLike(runs, lacks), said: string[] = [];
    for (const b of runs) {
      // From the second run on, beside a variable of the person's own in Theme's collection, which no run writes.
      const color = f.collections.find((c: any) => c.name === 'color');
      if (color && !f.vars.some((v: any) => v.name === 'own')) f.createVariable('own', color, 'COLOR');
      const r = await runApplyTheme(b, f); said.push(`${r.guarded.ok} ${await agrees(f, b)}`);
    }
    const change = async (v: any): Promise<boolean> => { const m = Object.keys(v.valuesByMode)[0]!, was = v.valuesByMode[m]; v.valuesByMode[m] = 'theirs'; const same = await agrees(f, runs.at(-1)!); v.valuesByMode[m] = was; return same; };
    const told = await change(f.vars.filter((v: any) => v.description).at(-1)), own = f.vars.find((v: any) => v.name === 'own');   // one of Theme's own
    // #7105: and theirs stops nothing. Mutation: `moved` comparing every variable (`file-moved.ts`) → this.
    if (own) ok(await change(own), `#7105 alone/${name}, a variable of their own: changing it stops nothing`);
    ok(said.every((s) => s === 'true true') && !told, `#6009 alone/${name}: what it noted is what the file holds, and one value moved is seen (${said.join(', ')}; ${told})`);
  }
  // A VALUE THIS WRITE LEAVES ALONE (#6595): Theme sets only what differs, and notes the rest as its own. The other window's colors
  // land while this one writes the colors it had. Each stays (#678) and is not known here, never stamped as this window's.
  {
    const f = figmaLike([plain]), mineNow = withHue(312, SHADOW);
    const at = (): Map<string, any> => structuredClone(new Map(f.vars.map((v: any) => [v.id, v.valuesByMode])));
    const put = (m: Map<string, any>, only?: Map<string, any>): void => { for (const v of f.vars) if (!only || JSON.stringify(only.get(v.id)) !== JSON.stringify(m.get(v.id))) v.valuesByMode = structuredClone(m.get(v.id)); };
    const run = async (b: BrandInput, onTick?: (i: number) => void): Promise<number> => {
      let i = 0;
      if (!(await runApplyTheme(b, f, undefined, { check() {}, async stage() {}, async tick() { if (f.root.getSharedPluginData(NS, EMISSION_KEY) === '') { onTick?.(i); i++; } } })).guarded.ok) throw new Error('premise: a Theme write ran');
      return i;
    };
    await run(mineNow); const made = f.vars.length;
    await run(withHue(300)); const colors = at();
    await run(plain); const start = at();
    if (f.vars.length !== made || JSON.stringify([...colors]) === JSON.stringify([...start])) throw new Error('premise: the other window moves colors, and values alone');
    const ticks = await run(mineNow), left = JSON.stringify([...at()]), taken: string[] = [];
    let over = 0, notOurs = 0;
    for (let k = 0; k < 24; k++) {
      put(start); await run(plain);
      const t = Math.floor((k * ticks) / 24);
      await run(mineNow, (i) => { if (i === t) put(colors, start); });
      const theirsStay = JSON.stringify([...at()]) !== left;
      if (!theirsStay) over++; else if (await agrees(f, mineNow)) taken.push(`${t} of ${ticks}`); else notOurs++;
    }
    ok(!taken.length && over === 0 && notOurs > 0, `#6009 left alone/never taken: another window's colors, landing while this one writes the colors it had, stay (#678; ${over} put back) and are not in the stamp (${notOurs}), never stamped as this window's (${taken.join(', ') || 'none'})`);
  }
  // A mode a person made under a name Theme writes steps aside (#5279), and its values stay: this window knows them from the file.
  {
    const f = figmaLike([plain]);
    await runApplyTheme(plain, f);
    const size = f.collections.find((c: any) => c.name === 'size'), mode = size.addMode('dark');
    const moved = !(await agrees(f, plain));
    const compact = { ...plain, modeLevers: { dark: { density: 'compact' } } } as BrandInput;
    const r = await runApplyTheme(compact, f, async (notes) => { notes.start(await readValues(f), true); });   // Replace: it knows what is there
    ok(moved && r.guarded.ok && size.modes.find((m: any) => m.modeId === mode)?.name === 'dark-2' && await agrees(f, compact), `#6009 alone/a mode made by hand: it is asked about, and after Replace the next panel doesn't ask (${moved}, ${size.modes.map((m: any) => m.name).join()}, ${await agrees(f, compact)})`);
  }
  // A person's own collection under Theme's name, and their Rename: theirs is neither the brand's nor another window's.
  const f = figmaLike([plain]), own = f.createVariableCollection('color');
  f.createVariable('theirs', own, 'COLOR');
  const refused = (await runApplyTheme(plain, f)).guarded as any;
  const r = await runApplyTheme(plain, f, undefined, undefined, Object.fromEntries((refused.conflicts ?? []).map((c: any) => [conflictKey(c), 'rename'])));
  ok(!refused.ok && r.guarded.ok && await agrees(f, plain), `#6009 alone/renamed: beside a person's own color collection, the next panel doesn't ask (${refused.ok}, ${r.guarded.ok}, ${await agrees(f, plain)})`);
}
log(`\n${executed - failed}/${executed} interleaving assertions passed, in ${Math.round((realNow() - began) / 1000)} s.`);
process.exit(failed ? 1 : 0);
