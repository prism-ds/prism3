/**
 * ONE PRESS OF UPDATE FILE IS ONE UNDO STEP (#6722, owner decision A), through the real `main.ts` over a whole file.
 *
 *   npx tsx apps/plugin/test-undo-run.ts
 *
 * The panel posts a run's parts one by one: Set up file, Theme, sets to update, sets to add, style guides, specs, cover. Each
 * arm posts what the panel posts (`apps/studio/src/main.ts`, `startStep`; the panel's own half is chrome section 6722), drags a
 * layer as a person does, and asks what each undo leaves.
 *
 * THE FILE is `empty-file.ts`'s, and what an undo leaves is read off all of it (`UndoFile`, `undo-shim.ts`): every variable,
 * style, page, layer and record. So a write in a step of its own fails here whichever part made it, and nobody has to have
 * listed it first. Only the agent link's mailbox is left out.
 *
 * INDEPENDENCE (docs/34): the parts, their order and the waits are typed here, and the file is read by this suite alone.
 * Mutations, each failing by name: see the PR (#6722) and the arms' own words.
 */
import { answerSheets } from './sheet-answer';
import './fast-yield';
import { EXAMPLE_BRANDS_JSON as exampleBrands, type BrandInput } from '@prism3/engine';
import { emptyFile } from './empty-file';
import { UndoFile } from './undo-shim';
import { createUndoStep } from './src/undo-step';

/* eslint-disable @typescript-eslint/no-explicit-any */
let failed = 0, executed = 0;
const log = console.log;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };
const J = JSON.stringify;
/** The plugin's ten seconds of silence pass in one here; every other wait is its own length. Typed, not imported. */
const SILENCE = 10_000, SHORT = 1_000;
const timer = globalThis.setTimeout;
globalThis.setTimeout = ((f: () => void, ms?: number, ...a: unknown[]) => timer(f, ms === SILENCE ? SHORT : ms, ...a)) as unknown as typeof setTimeout;
const wait = (ms: number) => new Promise<void>((r) => timer(r, ms));
/** How soon the panel answers a result; long enough for an ended run's step to have closed, and for a silent one's. */
const SOON = 20, CLOSED = 600, SILENT = SHORT + 700;

/* ── the file, all of it, and its undo history ────────────────────────────────────────────────────────────────────── */
const { figma: host, pages, file, ui, kept } = await emptyFile({ liveSets: true, instanceLayers: /^_Docs-/, compTexts: { title: { 'title text': 'Title' } } });
const layer = { x: 0 };
/** A value as data: a layer met anywhere but among its parent's children is its id. */
const plain = (v: any, child = true): unknown => {
  if (v === null || typeof v !== 'object') return typeof v === 'function' ? undefined : typeof v === 'symbol' ? 'mixed' : v;
  if (!child && typeof v.id === 'string' && typeof v.type === 'string' && 'parent' in v) return `#${v.id}`;
  if (Array.isArray(v)) return v.map((x) => plain(x, false));
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(v)) {
    if (k === 'parent') continue;
    let x: unknown;
    try { x = v[k]; } catch { continue; }
    out[k] = k === 'children' && Array.isArray(x) ? x.map((c) => plain(c)) : plain(x, false);
  }
  return out;
};
const read = (): string => J([layer, file.collections.map((c: any) => plain(c)), file.vars.map((v: any) => plain(v)), plain(file.styles, false), pages.map((p) => plain(p)),
  [...kept].filter(([k]) => !k.startsWith('prism3agent:')).sort()]);
const undo = new UndoFile(read);
/** The file as each version was saved. */
const versions: string[] = [];
const on: Record<string, () => void> = {};
/** Holds a run at a read its host answers: Theme between two of its writes, a check at its start. */
let pause: null | (() => Promise<void>) = null;
const own: Record<string, any> = {
  commitUndo: () => undo.commitUndo(), saveVersionHistoryAsync: async () => { versions.push(read()); return { id: 'v' }; },
  on: (e: string, f: () => void) => { on[e] = f; },
  getLocalEffectStylesAsync: async () => { await pause?.(); return host.getLocalEffectStylesAsync(); },
};
Object.assign(globalThis, { __html__: '', PRISM3_BUILD: '2026-12-27T00:00:00Z tree-test0000', PRISM3_DEV: false,
  figma: new Proxy(host, { get: (t: any, k) => (k in own ? own[k as string] : t[k]), has: (t: any, k) => k in own || k in t }) });
type Msg = { type: string; [k: string]: any };
const posted: Msg[] = [];
let heard: null | ((m: Msg) => void) = null;
// A brand the host sends after an agent's write is on the panel's screen, and it says so, as the panel does (#6009): otherwise
// its next Theme asks first, and writes nothing.
ui.postMessage = (m: Msg) => { posted.push(m); heard?.(m); if (m.type === 'restore-input' && m.sent) ui.onmessage({ type: 'brand-taken', sent: m.sent }, {}); };
const main = await import('./src/main');
const { ROUTES } = await import('./src/agent-dispatch');
const send = (m: Msg): void => ui.onmessage(m, {});
const answer = async (m: Msg, type: string): Promise<Msg> => {
  posted.length = 0;
  send(m);
  for (const t = Date.now(); ; await wait(1)) {
    const r = posted.find((x) => x.type === type || x.type === 'refused');
    // A write puts its last record away just after its answer.
    if (r) { await wait(SOON); return r; }
    if (Date.now() - t > 60_000) throw new Error(`premise: no ${type}`);
  }
};

/* ── the parts, as the panel posts them ─────────────────────────────────────────────────────────────────────────── */
answerSheets(ui);
const A = Object.values(exampleBrands as Record<string, BrandInput>)[0];
let brands = 0;
/** Another brand each time, so each Theme writes, and moves the sets built before it. */
const next = (): BrandInput => ({ ...A, density: brands % 2 ? 'compact' : 'comfortable', radiusScale: 1 + ++brands / 50 }) as BrandInput;
type Part = () => Promise<Msg>;
const setup: Part = () => answer({ type: 'file-setup' }, 'file-setup-result');
const theme: Part = () => answer({ type: 'apply-theme', input: next() }, 'apply-result');
const add = (def: string): Part => () => answer({ type: 'build-components', def }, 'component-result');
const check = (defs: string[]): Promise<Msg> => answer({ type: 'update-check-request', defs }, 'update-check');
const update = (defs: string[], holdCover = true): Part => async () =>
  answer({ type: 'update-sets', defs, previewHash: (await check(defs)).previewHash, handEdits: 'keep', ...(holdCover ? { holdCover } : {}) }, 'component-update-result');
const catalog = (): Promise<Msg> => answer({ type: 'style-guide-catalog-request' }, 'style-guide-catalog');
const guide = (key: string): Part => async () => { await catalog(); return answer({ type: 'style-guide', options: { tables: [key] } }, 'style-guide-result'); };
const specs: Part = () => answer({ type: 'draw-specs', due: true }, 'component-update-result');
const cover = update([], false);

let presses = 0;
const wrote = async (part: Part): Promise<Msg> => { const was = read(), r = await part(); if (read() === was) r.nothing = true; return r; };
/** One press: the run's start, each part once the one before has answered, its last records, and its end. */
const press = async (parts: readonly Part[], end = true, about: { steps?: string[]; docs?: true } = {}): Promise<Msg[]> => {
  const n = ++presses, got: Msg[] = [];
  send({ type: 'update-run', n, on: true, ...about });
  for (const p of parts) got.push(await wrote(p));
  if (!end) return got;
  send({ type: 'add-queue', ids: [], on: false });
  send({ type: 'history-keep', run: { op: 'update', kind: 'ok', verdict: 'updated', at: `2026-12-27T09:00:${String(n).padStart(2, '0')}.000Z`, took: null, agent: false, summary: null, lines: [], causes: [], steps: [], publish: null, failed: 0 } });
  send({ type: 'update-run', n, on: false });
  await wait(CLOSED);
  return got;
};
const drag = (): void => undo.edit(() => { layer.x += 10; });
const said = (r: readonly Msg[]): string => r.map((m) => `${m.headline ?? m.message}${m.nothing ? ' (WROTE NOTHING)' : ''}`).join(' · ');
const allWrote = (r: readonly Msg[]): boolean => r.every((m) => !m.nothing && m.type !== 'refused');
/** The person's next edit is its own step, and the undo after it leaves the file as it was before the press. */
const one = (arm: string, before: string): void => {
  const left = read();
  drag();
  ok(undo.after(1) === left, `#6722 ${arm}: the next edit by hand is its own step`);
  ok(undo.after(2) === before, `#6722 ${arm}: and one more undo takes back all the press wrote`);
};
const SETS = ['focus-ring', 'tag', 'list-item', 'badge'];

log('\nA press that writes every part');
{
  const before = read();
  const r = await press([setup, theme, ...SETS.map(add)]);
  ok(allWrote(r) && r.length === 6, `premise: a first press set the file up, and wrote the theme and four sets (${said(r)})`);
  one('first press', before);
}
await answer({ type: 'doc-settings-save', settings: { panels: true, usage: { choice: 'chosen', list: ['badge'] }, specs: { choice: 'chosen', list: ['tag'] }, cover: true, styleGuide: null } }, 'doc-settings');
await wait(CLOSED);
{
  const before = read();
  versions.length = 0;
  const r = await press([theme, update(['badge', 'tag']), add('spinner'), guide('shadow|effect-styles|'), specs, cover]);
  ok(allWrote(r) && r.length === 6 && / updated \d+ in place/.test(r[1].headline), `premise: Theme, sets updated and added, a style guide, specs and the cover were each written (${said(r)})`);
  ok(kept.has('prism3:prism3/run-history') || [...kept.keys()].some((k) => k.includes('istory')), 'premise: and the run kept its History row');
  ok(versions[0] === before, `#6722 version: the first version the run saved holds the file as it was before the press (${versions.length} saved)`);
  one('every part', before);
}

{
  // Docs' own Update file (#6708) is the same run with only Docs' parts in it.
  const before = read();
  const r = await press([guide('grid|grid-styles|'), guide('gradient|gradient-styles|gradient')]);
  ok(allWrote(r), `premise: only what Docs draws was written (${said(r)})`);
  one('Docs parts alone', before);
}

log('\nA press that ends early');
{
  const before = read();
  one('stopped after Theme', (await press([theme]), before));
  await theme(); await wait(CLOSED);
}
{
  // Stop inside the update: the set being written is finished, the one after it is left.
  const before = read();
  heard = (m) => { if (m.type === 'run-progress' && m.run === 'update' && m.phase === 'work') { heard = null; send({ type: 'update-stop' }); } };
  const r = await press([theme, update(['tag', 'list-item', 'spinner', 'badge'])]);
  ok(r[1].ok === false && /stopped/.test(r[1].headline), `premise: the update stopped partway (${said(r)})`);
  one('stopped inside the update', before);
}
{
  const before = read();
  const r = await press([theme, add('no-such-set')]);
  ok(r[0].ok === true && r[1].ok === false, `premise: Theme was written and the next part failed (${said(r)})`);
  one('failed in one part', before);
}
{
  const before = read();
  await press([theme], false);
  on.close();
  one('Prism3 closed between two parts', before);
}

log('\nAn edit by hand while it runs');
{
  const before = read();
  let edited = '';
  await press([theme, async () => { drag(); edited = read(); return add('divider')(); }]);
  ok(undo.after(1) === edited, '#6722 edit between two parts: the first undo takes back the parts after the edit');
  ok(undo.after(2) === before, '#6722 edit between two parts: the second takes back the edit with the parts before it');
}
{
  const before = read();
  let edited = '';
  pause = async () => { if (!edited && read() !== before) { drag(); edited = read(); } };
  await press([theme, update(['tag'])]);
  pause = null;
  ok(edited !== '' && undo.after(1) === edited, '#6722 edit inside a part: the first undo takes back what was written after the edit, the later parts too');
  ok(undo.after(2) === before, '#6722 edit inside a part: the second takes back the edit with what was written before it');
}
{
  // Nothing is written yet, so there is nothing for the edit to join.
  const before = read();
  let edited = '';
  await press([async () => { await check(['tag']); drag(); edited = read(); return theme(); }]);
  ok(undo.after(1) === edited && undo.after(2) === before, '#6722 edit before the first write: it is a step of its own, under the run');
}

log('\nA panel that is slow, or silent');
{
  const before = read();
  const slow = (): void => { let once = true; pause = async () => { if (once) { once = false; await wait(SILENT); } }; };
  await press([theme, async () => { slow(); const c = await catalog(); pause = null; return c; }, async () => { slow(); const c = await check(['tag']); pause = null; return c; }, add('avatar')]);
  one('a check longer than the silence', before);
}
{
  const before = read();
  await press([theme], false);
  const c = undo.commits;
  await wait(CLOSED);
  ok(undo.commits === c, '#6722 no end: a pause between two parts closes nothing');
  await wait(SILENT);
  ok(undo.commits === c + 1, `#6722 no end: the silence closes the step (${undo.commits - c} commits)`);
  one('no end', before);
  const e = undo.commits;
  await theme(); await wait(CLOSED);
  ok(undo.commits === e + 2, `#6722 a part after the silence: a step of its own, closed as any write's (${undo.commits - e} commits)`);
  const d = undo.commits;
  send({ type: 'update-run', n: presses, on: false });
  await wait(CLOSED);
  ok(undo.commits === d, '#6722 late end: it closes nothing');
}
{
  // The last thing heard is a read, not a write.
  const before = read();
  await press([theme], false);
  await check(['tag']);
  await wait(SILENT);
  one('a read, then silence', before);
}
{
  // The end never came, and the person presses again at once.
  const before = read();
  await press([theme], false);
  const between = read();
  await press([theme]);
  ok(undo.after(1) === between && undo.after(2) === before, '#6722 no end, then another press: each press is a step');
}

log('\nWrites that are not a press of Update file');
{
  const before = read();
  await theme(); await wait(CLOSED);
  const between = read();
  await theme(); await wait(CLOSED);
  ok(undo.after(1) === between && undo.after(2) === before, '#6722 two writes outside a press: a step each');
}
const agent = async (cmd: string, args: Record<string, unknown>): Promise<any> => {
  const out: any[] = [], data: any = {};
  await (ROUTES as any)[cmd]({ cmd, args }, main.ACTIONS, { post: (m: unknown) => out.push(m), data: (d: object) => Object.assign(data, d) });
  return { ...out.at(-1), data };
};
{
  const before = read();
  await agent('apply-theme', { input: next() });
  const between = read();
  await agent('build-components', { def: 'progress' }); await wait(CLOSED);
  ok(between !== before && read() !== between && undo.after(1) === between && undo.after(2) === before, '#6722 an agent\'s single commands: a step each');
}
{
  const before = read();
  const seen = await agent('update-file', {});
  const r = await agent('update-file', { confirm: true, previewHash: seen.data.updateFile?.previewHash });
  await wait(CLOSED);
  ok(read() !== before, `premise: an agent's update-file wrote (${r.headline})`);
  one("an agent's update-file", before);
}
{
  // An agent's command that lands between two parts.
  const before = read();
  let first = '', second = '';
  await press([theme, async () => { first = read(); const r = await agent('build-components', { def: 'link' }); second = read(); return r; }, add('button-group')]);
  ok(second !== first && read() !== second && undo.after(1) === second && undo.after(2) === first && undo.after(3) === before, '#6722 an agent between two parts: its command is its own step, so the parts on each side of it are one each');
}

/* ── one press, one version (#6801) ────────────────────────────────────────────────────────────────────────────────── */
log('\nOne press of Update file saves one version (#6801)');
const saved: string[] = [];
const inner = ui.postMessage;
ui.postMessage = (m: Msg) => { if (m.type === 'version-saved') saved.push(m.title); inner(m); };
const usageFor = async (list: string[]): Promise<void> => { await answer({ type: 'doc-settings-save', settings: { panels: true, usage: { choice: 'chosen', list }, specs: { choice: 'chosen', list: ['tag', 'badge'] }, cover: true, styleGuide: null } }, 'doc-settings'); await wait(CLOSED); };
{
  await usageFor(['badge']); await theme(); await update([...SETS, 'spinner', 'avatar'])(); await usageFor(['badge', 'tag']); await wait(CLOSED);
  const before = read();
  versions.length = 0; saved.length = 0;
  const readings: Msg[] = [];
  heard = (m) => { if (m.type === 'run-progress') readings.push(m); };
  const r = await press([update(['tag']), guide('layout|layout-grid|'), specs], true, { steps: ['update', 'guides', 'specs'], docs: true });
  heard = null;
  ok(r[0].ok === true && r[0].usage === 1 && r[0].headline === '✓ usage drawn for 1 component', `#6801 words: an update that only drew a usage sheet says that, not that a set was updated (${r[0].headline}, ${r[0].usage})`);
  const drew = readings.filter((m) => m.run === 'update' && m.phase === 'draw').map((m) => `${m.item} ${m.done}/${m.total}`);
  ok(J(drew) === J(['tag 0/1']), `#6801 progress: each usage sheet is said as it is drawn (${J(drew)})`);
  const spec = readings.filter((m) => m.run === 'specs').map((m) => `${m.done}/${m.total}`);
  ok(spec.length > 0 && spec[0].startsWith('0/'), `#6801 progress: and each spec (${J(spec)})`);
  ok(versions.length === 1 && versions[0] === before && J(saved) === J(['Saved before Prism3 drew docs']), `#6801 one version: one press saves one, of the file as it was before (${versions.length}: ${J(saved)})`);
  one('a Docs press with usage', before);
}
{
  await usageFor(['badge', 'tag', 'avatar']);
  versions.length = 0; saved.length = 0;
  const r = await press([update(['avatar'])], true, { steps: ['update'], docs: true });
  ok(r[0].usage === 1 && J(saved).toLowerCase() === J(['saved before prism3 drew usage for avatar']), `#6801 version words: a press that only draws usage says so (${J(saved)}, ${r[0].headline})`);
}
{
  versions.length = 0; saved.length = 0;
  await press([theme, theme], true, { steps: ['theme', 'theme'] });
  ok(versions.length === 1 && J(saved) === J(['Saved before Prism3 updated the file']), `#6801 one version: an Updates press of two parts too (${J(saved)})`);
  versions.length = 0;
  await press([theme, async () => { await agent('apply-theme', { input: next() }); return theme(); }], true, { steps: ['theme', 'theme'] });
  ok(versions.length === 3, `#6801 one version: an agent's write between two parts ends the step, so the next part saves again (${versions.length})`);
  versions.length = 0;
  await theme(); await wait(CLOSED); await theme(); await wait(CLOSED);
  ok(versions.length === 2, `#6801 one version: writes outside a press each save their own (${versions.length})`);
}
ui.postMessage = inner;

log('\nThe step, on a clock of its own');
{
  const real = [globalThis.setTimeout, globalThis.clearTimeout] as const;
  let now = 0, due: { at: number; f: () => void } | null = null, commits = 0, held = false;
  globalThis.setTimeout = ((f: () => void, ms: number) => { due = { at: now + ms, f }; return due; }) as any;
  globalThis.clearTimeout = ((t: unknown) => { if (due === t) due = null; }) as any;
  const pass = (ms: number): void => { const to = now + ms; while (due && due.at <= to) { const d: { at: number; f: () => void } = due; due = null; now = d.at; d.f(); } now = to; };
  const part = (s: ReturnType<typeof createUndoStep>): void => { s.start(true); held = true; held = false; s.end(); };
  const s = createUndoStep(() => { commits++; }, () => held);
  s.begin(1); part(s); commits = 0;
  // Figma held the thread for a minute: the silence's timer and the panel's next message are both waiting, the timer first.
  { const d = due as unknown as { f: () => void } | null; due = null; now += 60_000; d?.f(); }
  part(s);
  pass(5_000);
  ok(commits === 0, `#6722 a thread held for a minute: the part that was waiting still joins (${commits} commits)`);
  s.finish(2); pass(5_000);
  ok(commits === 0, '#6722 another run\'s end: closes nothing');
  s.finish(1); pass(299);
  const early = commits;
  pass(1);
  ok(early === 0 && commits === 1, '#6722 the end: closes 300 ms after it, as any write\'s');
  s.begin(2); part(s); s.start(true); held = true; commits = 0;
  s.finish(2); pass(60_000);
  const during = commits;
  held = false; s.end(); pass(300);
  ok(during === 0 && commits === 1, `#6722 an end while the last part still writes: that part's own end closes it (${during}, ${commits})`);
  [globalThis.setTimeout, globalThis.clearTimeout] = real;
}

log('\nPrism3 closed inside a part');
{
  // Last: the part never comes back.
  const before = read();
  let reached = false;
  await press([theme], false);
  const between = read();
  pause = async () => { if (read() !== between) { reached = true; await new Promise<void>(() => {}); } };
  send({ type: 'apply-theme', input: next() });
  for (const t = Date.now(); !reached && Date.now() - t < 20_000;) await wait(2);
  ok(reached, 'premise: the second part is partway');
  on.close();
  one('Prism3 closed inside a part', before);
}

console.log = log;
log(`${failed ? `\n${failed} failed` : '\n✅ ALL PASS'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
