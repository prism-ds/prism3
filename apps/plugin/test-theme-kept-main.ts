/**
 * WHAT A LATER UPDATE DOES WITH AN EDIT AN EARLIER ONE HAD NO REASON TO REACH (#678), through the real `main.ts`, in a file with two brands: for the panel and for an agent.
 * The rule itself, over every kind of change, is `test-theme-kept.ts`'s `there and back`.
 *
 *   npx tsx apps/plugin/test-theme-kept-main.ts
 *
 * INDEPENDENCE (docs/34): the edits, and what must still be there, are typed here and read off the file.
 *
 * Mutations, each failing here by name: the stamp marking only what a writer met (`marks` in `hand-values.ts` answering `places`) → `panel/back on`, `agent/back on`; Prism3's taken as a word about what the
 * list had no line for (`unseenIn` skipped in `stopTheme`) → `no line/stays`; `changed` or `kept` left out of an agent's answer → `agent/every name`; an edit no update would reach asked about (`quiet` false) → `panel/brand off`; `looped` not called → `loop`; what nothing vouches for left out of `stopTheme` (`seen?.doubt`) → `in doubt/stays`; `!quiet` out of `go` → `empty list/Replace it`; a theme that can't be read written over (`UNREAD_LINE`) → `unread/refused`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.info(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;
const two = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3!;
/** The same, with its second brand taken off. */
const one = (() => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(two) as Any, drop = (o: Any): Any => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  return { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
})();
const file = new FileShim();
file.faces = themePlans(two).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
const posted: Any[] = [];
Object.defineProperty(file, 'root', { value: { ...file.root, name: 'a file', type: 'DOCUMENT', children: [], findAllWithCriteria: () => [], findAll: () => [], getPluginData: () => '', setPluginData: () => undefined } });
Object.assign(file, {
  showUI: () => undefined, ui: { postMessage: (m: Any) => { posted.push(m); }, onmessage: null, resize: () => undefined },
  clientStorage: { getAsync: async () => undefined, setAsync: async () => undefined }, on: () => undefined, notify: () => ({ cancel: () => undefined }),
  getNodeByIdAsync: async () => null, loadAllPagesAsync: async () => undefined, saveVersionHistoryAsync: async () => ({ id: 'v' }),
});
Object.assign(globalThis, { PRISM3_DEV: false, figma: file, __html__: '', PRISM3_BUILD: '2027-01-01T00:00:00Z tree-test0000' });
console.log = () => undefined;
await runApplyTheme(two, file as Any);
await import('./src/main');

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const until = async (type: string, ms = 60_000): Promise<Any> => { for (const t0 = Date.now(); Date.now() - t0 < ms; await wait(5)) { const m = posted.find((x) => x?.type === type); if (m) return m; } return null; };
const send = async (msg: Any, back: string): Promise<Any> => { posted.length = 0; (file as Any).ui.onmessage(msg); return until(back); };
let seq = 0;
const due = async (input: BrandInput, list = true): Promise<Any> => { await send({ type: 'due-request', input, seq: ++seq }, 'file-due'); return list ? until('theme-edits') : (await wait(400), posted.find((m) => m?.type === 'theme-edits') ?? null); };

await send({ type: 'ui-ready' }, 'restore-input');
await until('file-sets');
const plain = (v: Any): string => v.name.slice(v.name.indexOf('/') + 1), find = (name: string): Any => file.vars.find((v: Any) => plain(v) === name)!;
const listed = async (input: BrandInput): Promise<Any> => { await send({ type: 'file-sets-request', input, seq: ++seq }, 'file-sets'); return due(input); };
/** Update file, as the panel sends it: with the choice, and the list it stands over. */
const update = async (input: BrandInput, choice: 'keep' | 'overwrite' = 'keep'): Promise<Any> => { const l = await listed(input); return send({ type: 'apply-theme', input, ...(l?.print ? { edits: { choice, print: l.print } } : {}) }, 'apply-result'); };
let n = 0;
(file as Any).ui.onmessage({ type: 'agent-link', on: true });
const agent = async (input: BrandInput, more: object = {}): Promise<Any> => {
  const id = `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`; posted.length = 0;
  (file as Any).ui.onmessage({ type: 'agent-command', command: { v: 1, id, cmd: 'apply-theme', issuedAt: new Date().toISOString(), args: { input, ...more } } });
  for (const t0 = Date.now(); Date.now() - t0 < 60_000; await wait(5)) { const m = posted.find((x) => x?.type === 'agent-result' && x.result?.id === id); if (m) { const sent = posted.find((x) => x?.type === 'restore-input')?.sent; if (sent !== undefined) (file as Any).ui.onmessage({ type: 'brand-taken', sent }); return m.result; } }
  return null;
};
const RED = { r: 1, g: 0, b: 0, a: 1 }, J = JSON.stringify, NAME = 'brand/light/color/text/primary';
const text = find(NAME), b = Object.keys(text.valuesByMode).at(-1)!, was = J(text.valuesByMode[b]), red = (): boolean => J(text.valuesByMode[b]) === J(RED);

/* ── a file nobody touched goes on by itself ── */
{
  const asked: string[] = [];
  for (const [what, b] of [['a density for Dark', { ...one, modeLevers: { dark: { density: 'compact' } } }], ['taken off', one], ['a mode of its own', { ...one, customModes: [{ name: 'night', base: 'dark' }] }], ['taken off again', one], ['two brands', two], ['their fonts off', { ...two, modeLevers: undefined }], ['and back', two]] as unknown as [string, BrandInput][]) {
    const r = await send({ type: 'apply-theme', input: b }, 'apply-result');
    if (r?.ok !== true || /Kept your change/.test(r.summary)) asked.push(`${what}: ${r?.headline}`);
  }
  ok(!asked.length && J((await listed(two))?.list) === '[]', `untouched: no update asks or keeps anything, through a density, a mode and a brand put on and taken off (${asked.join('; ')})`);
}

/* ── Replace it, where the list is empty, keeps what it would take out ── */
// First of the edits: what this window kept before would hide it.
{
  const data = (file as Any).rootData as Map<string, string>, less = { ...two, modeLevers: undefined } as BrandInput, font = find('brand/core/font/style/title/max'), m = Object.keys(font.valuesByMode).at(-1)!;
  font.valuesByMode[m] = 'Theirs';
  for (const k of [...data.keys()]) if (/^prism3\/theme(Held|Coming)/.test(k)) data.delete(k);
  const l = await listed(less), q1 = await send({ type: 'apply-theme', input: less }, 'apply-result'), q2 = q1?.ok ? q1 : await send({ type: 'apply-theme', input: less, replace: true }, 'apply-result'), there = file.vars.includes(font);
  ok(l?.list?.length === 0 && q2?.ok === true && there && font.valuesByMode[m] === 'Theirs' && q2.summary.includes('brand/core/font/style/title/max'), `empty list/Replace it: the font variable it would take out stays and is named (${l?.list?.length}, ${q1?.ok} ${J(q1?.brandMoved)}, ${q2?.ok}, ${there})`);
  await update(two, 'overwrite');
  font.valuesByMode[m] = themePlans(two).brandPlan[0]!.rows.find((x: Any) => x.name === font.name)?.valuesByMode.at(-1);
  await update(two, 'overwrite');
}

/* ── a brand taken off, and put back ── */
text.valuesByMode[b] = { ...RED };
const p1 = await listed(two), p2 = await send({ type: 'apply-theme', input: one }, 'apply-result');
ok(p1?.list?.length === 1 && p1.list[0].variant === NAME && p2?.ok === true && red(), `panel/brand off: the edit is listed, and an update for one brand, which has no line for it, asks nothing and leaves it (${p1?.list?.length}, ${p2?.ok}, ${red()}, ${p2?.ok ? '' : p2?.summary})`);
const p3 = await listed(two), p4 = await update(two);
ok(p3?.list?.length === 1 && p3.list[0].variant === NAME && p4?.ok === true && red() && p4.summary.includes(`Kept your change to 1 variable: ${NAME}`), `panel/back on: it is listed again, stays, and is named (${p3?.list?.length}, ${p4?.ok}, ${red()})`);
const a1 = await agent(one), a2 = await agent(two);
ok(a1?.ok === true && a2?.ok === true && red() && String(a2.result?.verdict?.summary).includes(NAME), `agent/back on: sent one brand, then two, it leaves the edit and names it (${a1?.ok}, ${a2?.ok}, ${red()})`);
const p5 = await update(two, 'overwrite');
ok(p5?.ok === true && J(text.valuesByMode[b]) === was && J((await listed(two))?.list) === '[]', `panel/Prism3’s: and it can still be put back (${p5?.ok}, ${J(text.valuesByMode[b]) === was})`);

/* ── a value nothing says anything of ── */
{
  await update(one);
  text.valuesByMode[b] = { ...RED };
  const data = (file as Any).rootData as Map<string, string>;
  for (const k of [...data.keys()]) if (/^prism3\/theme(Held|Coming)/.test(k)) data.delete(k);
  const d1 = await update(one), d2 = await update(two);
  ok(d1?.ok === true && d2?.ok === true && red() && d2.summary.includes(NAME), `in doubt/stays: in a file whose record never named the place, it is kept and named when the brand is back (${d1?.ok}, ${d2?.ok}, ${red()})`);
  await update(two, 'overwrite');
}

/* ── a style ── */
{
  const shadow = (file as Any).styles.effect.find((x: Any) => x.name === 'shadow/md') as Any, blur = (): number => shadow.effects[0].offset.y, set = (): void => { shadow.effects = shadow.effects.map((e: Any) => ({ ...e, offset: { x: 0, y: 77 } })); };
  await update(two, 'overwrite');
  set();
  const g1 = await agent(two);
  ok(g1?.ok === true && blur() === 77 && J(g1.result?.data?.kept) === J([{ name: 'shadow/md', modes: [], style: true }]) && /Kept your change to 1 style: shadow\/md/.test(String(g1.result?.verdict?.summary)), `style/agent: its update goes on, keeps the style and names it (${g1?.ok}, ${blur()}, ${J(g1?.result?.data?.kept)})`);
  const l = await listed(two), k = await update(two);
  ok(l?.list?.length === 1 && l.list[0].variant === 'shadow/md' && k?.ok === true && blur() === 77 && k.summary.includes('Kept your change to 1 style: shadow/md'), `style/keep: it is listed, stays and is named (${l?.list?.length}, ${k?.ok}, ${blur()})`);
  // Another window's brand is saved over it: Replace it takes the brand, and says what it left.
  const w = { ...two, primary: { ...(two as Any).primary, h: 12 } } as BrandInput;
  await runApplyTheme(w, file as Any);
  const ask = await send({ type: 'apply-theme', input: two }, 'apply-result'), rep = await send({ type: 'apply-theme', input: two, replace: true }, 'apply-result');
  ok(ask?.brandMoved?.loadable === true && rep?.ok === true && blur() === 77 && rep.summary.includes('shadow/md'), `style/Replace it: over another window's brand, the style stays and is named (${J(ask?.brandMoved)}, ${rep?.ok}, ${blur()})`);
  const o = await update(two, 'overwrite');
  ok(o?.ok === true && blur() !== 77 && J((await listed(two))?.list) === '[]', `style/Prism3’s: chosen over the list, it is put back (${o?.ok}, ${blur()})`);

  // A theme Figma can't list all of can't be told from one somebody changed.
  text.valuesByMode[b] = { ...RED }; const grids = (file as Any).getLocalGridStylesAsync;
  (file as Any).getLocalGridStylesAsync = async () => { throw new Error('not now'); };
  const n1 = await send({ type: 'apply-theme', input: two }, 'apply-result'), n2 = await send({ type: 'apply-theme', input: two, replace: true }, 'apply-result'), stood = red();
  (file as Any).getLocalGridStylesAsync = grids;
  ok(n1?.ok === false && n2?.ok === false && n2.declined === true && stood, `unread/refused: nothing is written, Replace it or not (${n1?.ok}, ${n2?.ok}, ${n2?.summary?.slice(0, 120)}, ${stood})`);
  await update(two, 'overwrite');
}

/* ── every name ── */
const shades = file.vars.filter((v: Any) => /^core\/palette\/primary\/\d/.test(plain(v))).slice(0, 9) as Any[], at = (v: Any): string => Object.keys(v.valuesByMode)[0]!;
for (const v of shades) v.valuesByMode[at(v)] = { ...RED };
const e1 = await agent(two), e2 = await agent(two, { replace: true }), want = shades.map(plain).sort();
ok(shades.length === 9 && e1?.ok === true && J((e1.result?.data?.kept ?? []).map((x: Any) => x.name.slice(x.name.indexOf('/') + 1)).sort()) === J(want) && e2?.ok === false && J([...(e2.result?.data?.changed ?? [])].sort()) === J(want) && /and 4 more, all in data\.changed/.test(String(e2.result?.verdict?.summary)),
  `agent/every name: nine kept are nine names in its answer, and so are the nine it is asked about (${e1?.result?.data?.kept?.length}, ${e2?.result?.data?.changed?.length}, ${e2?.result?.verdict?.summary?.slice(-260)})`);
await agent(two, { replace: true });

/* ── Prism3's, chosen over a list with no line for one that Theme would take out ── */
const less = { ...two, modeLevers: undefined } as BrandInput, font = find('brand/core/font/style/title/max'), fm = Object.keys(font.valuesByMode).at(-1)!, space = find('space/100'), sm = at(space), had = space.valuesByMode[sm];
font.valuesByMode[fm] = 'Theirs'; space.valuesByMode[sm] = 43;
const l = await listed(less), r = await update(less, 'overwrite');
const there = file.vars.includes(font), theirs = there ? font.valuesByMode[fm] : 'gone';
ok(l?.list?.length === 1 && l.list[0].variant === 'space/100' && r?.ok === true && J(space.valuesByMode[sm]) === J(had) && theirs === 'Theirs' && r.summary.includes('brand/core/font/style/title/max'),
  `no line/stays: what the list showed is put back, and the font variable it didn't is left and named (${l?.list?.map((x: Any) => x.variant)}, ${r?.ok}, ${theirs})`);

/* ── a link left out so it doesn't lead back ── */
{
  // Somebody links a shade to the text color, and the brand then points the text color at that shade: Figma refuses a loop.
  const less2 = { ...less, overrides: { ...(less as Any).overrides, light: { ...(less as Any).overrides?.light, 'text.primary': { palette: 'neutral', step: '900' } } } } as BrandInput;
  const shade = find('core/palette/neutral/900'), role = find(NAME), light = Object.keys(role.valuesByMode)[0]!;
  const planned = themePlans(less2).brandPlan[0]!.rows.find((x: Any) => x.name === role.name)!.aliasByMode[0];
  shade.valuesByMode[at(shade)] = { type: 'VARIABLE_ALIAS', id: role.id };
  const r = await update(less2);
  ok(planned === shade.name && r?.ok === true && role.valuesByMode[light]?.id !== shade.id && shade.valuesByMode[at(shade)].id === role.id && /Left \d+ variables? unlinked, since the link would lead back/.test(r.summary), `loop: the link is left out, and the result says so (${planned}, ${r?.ok}, ${/Left .*?changes: [^,]*/.exec(r?.summary)?.[0]})`);
}

console.info(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
