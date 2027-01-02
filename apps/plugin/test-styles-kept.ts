/**
 * A STYLE SOMEBODY CHANGED IS KEPT BY THEME (#678, owner decision Q-HE4 A), over the file shim, through `runApplyTheme`.
 *
 *   npx tsx apps/plugin/test-styles-kept.ts
 *
 * INDEPENDENCE (docs/34): the edits, and what must still be there, are made and typed here.
 *
 * Mutations, each failing here by name: nothing counted as somebody's (`theirs` in `styles-kept.ts` always false) → `kept/…`; a stand-in not answering with what it was given (`given`) → `linked`;
 * the notes reading the stand-in (`realStyle` in `wrote`) → `noted`; a description written without asking → `description/…`; a style already as Theme wants it kept as an edit (`holdsAlready`, `plain`) → `adopted`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { lookAtTheme } from './src/theme-edits';
import { readValues } from './src/file-moved';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;
const H = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).harbor!, J = JSON.stringify;
const base = { ...H, gradients: [{ name: 'brand', kind: 'linear', angle: 45, stops: [{ palette: 'primary', step: 600, position: 0 }, { palette: 'primary', step: 300, position: 1 }] }] } as unknown as BrandInput;
const softer = { ...base, shadow: { softness: 1.8 }, primary: { ...(base as Any).primary, h: 300 } } as BrandInput, { gradients: _g, ...plainBrand } = base as Any;
const theme = async (f: FileShim, b: BrandInput, tick: () => Promise<void> = async () => undefined): Promise<Any> => {
  f.faces = [base, softer, b].flatMap((x) => themePlans(x).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })));
  const r = await runApplyTheme(b, f as Any, undefined, { check() {}, async stage() {}, tick });
  if (!r.guarded.ok) throw new Error('premise: Theme ran');
  return r.guarded.result;
};
/** The shim's styles hold no plugin data, and Figma's do: without it a style with other words reads as somebody's own. */
const withData = (f: FileShim): FileShim => {
  for (const k of ['createEffectStyle', 'createPaintStyle', 'createGridStyle', 'createTextStyle']) {
    const make = (f as Any)[k].bind(f);
    (f as Any)[k] = (): Any => { const s = make(), d = new Map<string, string>(); return Object.assign(s, { getSharedPluginData: (n: string, x: string) => d.get(`${n}/${x}`) ?? '', setSharedPluginData: (n: string, x: string, v: string) => { d.set(`${n}/${x}`, v); } }); };
  }
  return f;
};
const themed = async (b: BrandInput): Promise<FileShim> => { const f = withData(new FileShim()); await theme(f, b); return f; };
const all = (f: FileShim): Any[] => Object.values((f as Any).styles).flat() as Any[];
/** One of each kind: what somebody sets, and how it must still read. */
const EDITS: readonly (readonly [string, (s: Any) => boolean, (s: Any) => void, (s: Any) => boolean])[] = [
  ['an effect style', (s) => s.name === 'shadow/md', (s) => { s.effects = s.effects.map((e: Any) => ({ ...e, radius: 77 })); }, (s) => s.effects.every((e: Any) => e.radius === 77)],
  ['a paint style', (s) => !!s.paints?.length, (s) => { s.paints = s.paints.map((p: Any) => ({ ...p, opacity: 0.4 })); }, (s) => s.paints.every((p: Any) => p.opacity === 0.4)],
  ['a grid style', (s) => !!s.layoutGrids?.length, (s) => { s.layoutGrids = s.layoutGrids.map((g: Any) => ({ ...g, count: 7 })); }, (s) => s.layoutGrids.every((g: Any) => g.count === 7)],
  ['a text style', (s) => !!s.fontName && /^body\/md/.test(s.name), (s) => { s.lineHeight = { unit: 'PERCENT', value: 222 }; }, (s) => s.lineHeight.value === 222],
];
const pick = (f: FileShim, e: typeof EDITS[number]): Any => { const s = all(f).find(e[1]); if (!s) throw new Error(`premise: ${e[0]}`); return s; };

console.log('Each kind stays, and everything else is written');
for (const [what, next] of [['the same brand', base], ['another color and shadow', softer]] as const) for (const e of EDITS) {
  const f = await themed(base), s = pick(f, e); e[2](s);
  const r = await theme(f, next), clean = await themed(base); await theme(clean, next);
  const rest = (x: FileShim): string => J(all(x).filter((y) => y.name !== s.name).map((y) => [y.name, y.description, y.effects, y.paints, y.layoutGrids, y.fontName, y.lineHeight]), (k, v) => (k === 'id' ? undefined : v));
  ok(e[3](s) && rest(f) === rest(clean) && r.s.misses.length === 0, `kept/${e[0]}, ${what} (${e[3](s)}, ${rest(f) === rest(clean)}, ${r.s.misses})`);
  ok((r.handsKept as Any[]).some((k) => k.name === s.name), `named/${e[0]}, ${what} (${J(r.handsKept)})`);
  await theme(f, next); const v = await readValues(f as Any), l = await lookAtTheme(f as Any, v, () => null);
  ok(e[3](s) && !!l?.moved.some((m) => m.id === s.id), `still listed/${e[0]}, ${what}`);
}

console.log('\nIts description');
for (const e of EDITS) {
  const f = await themed(base), s = pick(f, e), look = J([s.effects, s.paints, s.layoutGrids, s.fontName]); s.description = 'Ours';
  const ran = await theme(f, base).then(() => theme(f, softer)).then(() => 'ran', (x) => String(x));
  ok(ran === 'ran' && s.description === 'Ours', `description/${e[0]}: somebody's words stay (${ran}; ${s.description}; look moved: ${J([s.effects, s.paints, s.layoutGrids, s.fontName]) !== look})`);
}

{
  // With two brands a shadow is linked to variables, and the writer reads it back for a setting Figma lost. One kept is no loss, or Theme would be due for good.
  const two = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3!, f = await themed(two), s = all(f).find((x) => x.name === 'shadow/md')!;
  if (!s.effects.some((e: Any) => e.boundVariables?.color)) throw new Error('premise: its shadow is linked');
  s.effects = s.effects.map((e: Any) => ({ ...e, offset: { x: 0, y: 77 }, visible: false }));
  const r = await theme(f, two);
  ok(s.effects.every((e: Any) => e.offset.y === 77) && !r.s.misses.length && (r.handsKept as Any[]).length === 1, `linked/a kept shadow is no failed write (${s.effects[0].offset.y}, ${J(r.s.misses)})`);
}

console.log('\nWhat is no edit');
for (const e of EDITS) {
  // Somebody sets it to what the next Theme writes: Prism3's from then on.
  const next = e === EDITS[3] ? { ...softer, typography: { ...(H as Any).typography, lineHeights: { ...(H as Any).typography?.lineHeights, normal: 1.6 } } } as BrandInput : softer;
  const f = await themed(base), g = await themed(next), s = pick(f, e), to = pick(g, e);
  if (e === EDITS[3] && J(s.lineHeight) === J(to.lineHeight)) throw new Error('premise: that brand sets another line height');
  for (const k of ['paints', 'effects', 'layoutGrids', 'lineHeight', 'letterSpacing', 'fontName']) if (to[k] !== undefined) s[k] = structuredClone(to[k]);
  s.description = 'Ours';
  const r = await theme(f, next), v = await readValues(f as Any), l = await lookAtTheme(f as Any, v, () => null);
  ok(!(r.handsKept as Any[]).length && !l?.moved.length, `adopted/${e[0]}: one already as Theme would write it is kept as nobody's (${J(r.handsKept)}, ${l?.moved.length})`);
}
{
  const e = EDITS[0]!, f = await themed(base), s = pick(f, e); e[2](s);
  const r = await theme(f, softer), now = await readValues(f as Any);
  ok(r.held.vars.get(s.id)?.[''] === now?.vars.get(s.id)?.[''], 'noted: what this window knows of a kept style is what the file holds, so its next update finds nothing moved');
}

console.log('\nNot reached, changed meanwhile, and cut short');
{
  const e = EDITS[1]!, f = await themed(base), s = pick(f, e); e[2](s);
  await theme(f, plainBrand as BrandInput); const there = all(f).includes(s); await theme(f, base);
  ok(there && e[3](s), `there and back/a gradient taken off and put back (${there}, ${e[3](s)})`);
}
{
  const e = EDITS[0]!, f = await themed(base), s = pick(f, e); let n = 0;
  const r = await theme(f, softer, async () => { if (++n === 1500) e[2](s); });
  ok(n > 2000 && e[3](s) && (r.handsKept as Any[]).some((k) => k.name === s.name), `during/a style changed before its turn stays, and is named (${e[3](s)}, ${n})`);
}
{
  let lost = 0, points = 0;
  const cut = async (stop: number): Promise<FileShim> => { const f = await themed(base); for (const e of EDITS) e[2](pick(f, e)); let n = 0; await runApplyTheme(softer, f as Any, undefined, { check() {}, async stage() {}, async tick() { if (stop >= 0 && n++ >= stop) throw new Error('cut'); if (stop < 0) points++; } }).catch(() => null); return f; };
  await cut(-1); const total = points;
  for (let k = 0; k < 12; k++) { const f = await cut(Math.floor(((k + 0.5) * total) / 12)); await theme(f, softer); if (!EDITS.every((e) => e[3](pick(f, e)))) lost++; }
  ok(total > 1000 && lost === 0, `stopped/each stays wherever the run before was cut (${lost} of 12 lost one, ${total} points)`);
}
{
  const f = await themed(base);
  for (const b of [softer, plainBrand, base] as BrandInput[]) { const r = await theme(f, b); ok(!(r.handsKept as Any[]).length, `untouched: nothing is taken for an edit (${J(r.handsKept)})`); }
}

console.info(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
