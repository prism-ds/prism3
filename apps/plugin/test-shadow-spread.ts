/**
 * A SHADOW LINKED TO VARIABLES KEEPS ITS SPREAD, AND A FILE THAT LOST IT IS REPAIRED WITHOUT A QUESTION (#6923).
 *
 *   npx tsx apps/plugin/test-shadow-spread.ts
 *
 * In Figma's desktop app `setBoundVariableForEffect` gives back a copy with a spread of 0, whichever field is linked; through Figma's
 * connector it keeps it. `file-shim.ts` does either (`keepsSpread`), and so does this suite. EXPECTED is typed by hand from the
 * default brand's shadows, never read off the plan (docs/34). The real writer, check and paste script run.
 *
 * Mutations: the fields not set again after the link (`write-styles.ts`) → `written/desktop app …`; no second write over an empty
 * list → `read back/a host that keeps it over an empty list`; what still won't hold not reported → `read back/a host that never keeps it`;
 * the mark out of the print (`theme-emission.ts`) → `due/…two brands`; the 0 compared again (`older-file.ts`) → `untouched/…`; a 0 let by in a file that kept its
 * spreads → `by hand/pasted …`; any
 * spread let by, not 0 alone → `by hand/a spread changed`; a 0 let by where nothing is linked → `by hand/one brand …`; the paste's
 * fields not set again (`materialise-to-figma.ts`) → `paste/desktop app …`; its read-back taken out → `paste/a host that never keeps it`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { passPayloads } from '@prism3/engine/harness';
import { FileShim } from './file-shim';
import { dryWrite, runApplyTheme, themePlans } from './src/apply-theme';
import { COMING_KEY, HELD_KEY, heldAgrees, readValues, sayComing, stampHeld } from './src/file-moved';
import { unvouched } from './src/older-file';
import { NS } from './src/persist-figma';
import { EMISSION_KEY, fnv, themeDue, emissionOf } from './src/theme-emission';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const EXAMPLES = EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>;
const two = EXAMPLES.prism3!, one = EXAMPLES.aurora!;
const FACES = ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black', 'Light'];
/** Each layer's [spread, y], by size, the same in all three sets. */
const LAYERS: Record<string, [number, number][]> = { xs: [[0, 1], [0, 1]], sm: [[-1, 1], [-1, 2]], md: [[-2, 2], [-3, 4]], lg: [[-3, 3], [-5, 8]], xl: [[-4, 4], [-8, 14]], '2xl': [[-6, 6], [-12, 22]], inset: [[0, 2]] };
const SETS = ['shadow', 'shadow-dark', 'shadow-hc-dark'];

const theme = async (f: any, brand: BrandInput): Promise<any> => {
  const plans = themePlans(brand), families = new Set(plans.textPlan.map((r) => r.fontFamilyPrimary));
  f.faces = [...plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...[...families].flatMap((family) => FACES.map((style) => ({ family, style })))];
  const r = await runApplyTheme(brand, f);
  if (!r.guarded.ok) throw new Error('premise: the file was themed');
  return r.guarded.result;
};
const styleOf = (f: any, name: string): any => f.styles.effect.find((s: any) => s.name === name);
/** What is wrong with the file's shadows: nothing when every layer has its spread, its offset and the rest, and, in a file with two brands, both links. */
const wrong = (f: any, linked: boolean): string[] => SETS.flatMap((set) => Object.entries(LAYERS).flatMap(([size, layers]) => {
  const e = styleOf(f, `${set}/${size}`)?.effects ?? [];
  return layers.length === e.length && layers.every(([spread, y], i) => e[i].spread === spread && e[i].offset.x === 0 && e[i].offset.y === y && e[i].visible === true && e[i].blendMode === 'NORMAL'
    && !!e[i].boundVariables?.color?.id === linked && !!e[i].boundVariables?.radius?.id === linked) ? [] : [`${set}/${size} ${e.map((x: any) => x.spread)}`];
}));
/** As Prism3 left it before: a spread of 0 on every linked shadow. */
const flatten = (f: any): void => { for (const s of f.styles.effect) s.effects = s.effects.map((e: any) => (e.boundVariables?.color ? { ...e, spread: 0 } : e)); };
const unstamp = (f: any): void => { for (const k of [...f.rootData.keys()]) if (k.startsWith(`${NS}/${HELD_KEY}`) || k === `${NS}/${COMING_KEY}`) f.rootData.delete(k); };
const ask = (f: any, brand: BrandInput): Promise<string[]> => { const plans = themePlans(brand); return unvouched(f, () => plans, (stand) => dryWrite({ input: brand }, stand)); };

/* ── written, whatever the host does at the link ── */
for (const [host, keeps] of [['desktop app', false], ['connector', true]] as const) {
  const f: any = new FileShim(); f.keepsSpread = keeps;
  const v = f.createVariable('x', f.createVariableCollection('premise'), 'COLOR');
  ok(f.setBoundVariableForEffect({ type: 'DROP_SHADOW', spread: -4 }, 'color', v).spread === (keeps ? -4 : 0), `premise/${host}: the link ${keeps ? 'keeps' : 'drops'} the spread`);
  const file: any = new FileShim(); file.keepsSpread = keeps;
  const r = await theme(file, two), bad = wrong(file, true);
  ok(!bad.length && !r.s.misses.length, `written/${host}, two brands: every shadow has its spread, offset and links (${bad.slice(0, 3)})`);
  const g: any = new FileShim(); g.keepsSpread = keeps;
  await theme(g, one);
  ok(!wrong(g, false).length, `written/${host}, one brand: every shadow has its spread, linked to nothing (${wrong(g, false).slice(0, 3)})`);
}

/* ── read back ── */
/** A host whose styles lose a linked spread as it is assigned: `always`, or only over effects already there. */
const losing = (always: boolean): any => {
  const f: any = new FileShim(), make = f.createEffectStyle.bind(f);
  f.createEffectStyle = () => {
    const s = make();
    let fresh = false, held: any[] = [];
    Object.defineProperty(s, 'effects', { enumerable: true, configurable: true, get: () => held, set: (l: any[]) => { const flat = always || !fresh; held = l.map((e) => (flat && e.boundVariables?.color ? { ...e, spread: 0 } : e)); fresh = l.length === 0; } });
    return s;
  };
  return f;
};
{
  const f = losing(false), r = await theme(f, two);
  ok(!wrong(f, true).length && !r.s.misses.length, `read back/a host that keeps it over an empty list: written again, nothing missed (${wrong(f, true).slice(0, 3)}; ${r.s.misses.length} missed)`);
  const g = losing(true), q = await theme(g, two);
  ok(q.s.misses.length === 15 && q.s.misses.includes('shadow/2xl spread') && g.root.getSharedPluginData(NS, EMISSION_KEY) === '' && themeDue(g.root, two, () => emissionOf(themePlans(two))),
    `read back/a host that never keeps it: the 15 styles are named and Theme stays due (${q.s.misses.length}: ${q.s.misses.slice(0, 2)})`);
}

/* ── an older file ── */
{
  const f: any = new FileShim();
  await theme(f, two);
  unstamp(f); flatten(f);
  ok(styleOf(f, 'shadow/2xl').effects.every((e: any) => e.spread === 0), 'premise: every linked shadow has a spread of 0');
  const odd = await ask(f, two);
  ok(!odd.length, `untouched/two brands, from before the stamps: nothing is asked (${odd.length}: ${odd.slice(0, 3)})`);
  const s = styleOf(f, 'shadow/lg'), was = s.effects;
  const EDITS: [string, (e: any, i: number) => any][] = [
    ['a spread changed', (e, i) => (i ? e : { ...e, spread: -20 })],
    ['a spread changed on the second layer', (e, i) => (i ? { ...e, spread: 2 } : e)],
    ['an offset, beside a spread of 0', (e, i) => (i ? e : { ...e, offset: { x: 0, y: 40 } })],
    ['its links taken off, at a spread of 0', ({ boundVariables: _, ...e }) => e],
  ];
  for (const [name, edit] of EDITS) {
    s.effects = was.map(edit);
    const got = await ask(f, two);
    ok(got.join() === s.id, `by hand/${name}: it asks about that and nothing else (${got})`);
  }
  s.effects = was;
  await theme(f, two);
  ok(!wrong(f, true).length, `repaired/two brands: Update file puts every spread back (${wrong(f, true).slice(0, 3)})`);

  const g: any = new FileShim();
  await theme(g, one);
  unstamp(g);
  const quiet = await ask(g, one), t = styleOf(g, 'shadow/lg');
  t.effects = t.effects.map((e: any) => ({ ...e, spread: 0 }));
  const got = await ask(g, one);
  ok(!quiet.length && got.join() === t.id, `by hand/one brand, a spread set to 0 where nothing is linked: it asks about that and nothing else (${got})`);
}

/* ── a file that kept its spreads and has no stamp, as an agent's paste through the connector leaves one ── */
{
  const f: any = new FileShim(); f.keepsSpread = true;
  await theme(f, two);
  unstamp(f);
  const quiet = await ask(f, two), s = styleOf(f, 'shadow/lg'), was = s.effects;
  ok(!quiet.length, `untouched/pasted, its spreads kept: nothing is asked (${quiet.length})`);
  for (const [name, edit] of [['one layer set to 0', (e: any, i: number) => (i ? e : { ...e, spread: 0 })], ['both layers set to 0', (e: any) => ({ ...e, spread: 0 })]] as const) {
    s.effects = was.map(edit);
    const got = await ask(f, two);
    ok(got.join() === s.id, `by hand/pasted, ${name}: it asks about that and nothing else (${got})`);
  }
}

/* ── a file with stamps, built since they began and flat all the same ── */
{
  const f: any = new FileShim(), MARK = 'the brand', agrees = async (): Promise<boolean> => heldAgrees(f.root, MARK, await readValues(f));
  await theme(f, two);
  flatten(f);
  await stampHeld(f.root, MARK, await readValues(f));
  // The word beside the stamp is for the saved brand.
  sayComing(f.root, MARK);
  ok(await agrees(), 'untouched/two brands, with a stamp taken at a spread of 0: it is the file Prism3 left');
  const s = styleOf(f, 'shadow/lg');
  s.effects = s.effects.map((e: any) => ({ ...e, spread: -20 }));
  ok(!(await agrees()), 'by hand/with a stamp, a spread changed: it is not');
}

/* ── the file says it is due, or nobody would run Theme ── */
{
  /** The print as every version before this fix took it. */
  const before = (b: BrandInput): string => { const p = themePlans(b); return fnv(JSON.stringify([p.colorPlan, p.floatPlan, p.fontPlan, p.motionPlan, p.stylesPlan, p.gridPlan, p.textPlan, ...(p.brandPlan?.length ? [p.brandPlan] : [])])); };
  const due = async (b: BrandInput): Promise<[boolean, boolean]> => {
    const f: any = new FileShim(), now = (): string => emissionOf(themePlans(b));
    await theme(f, b);
    const fresh = themeDue(f.root, b, now);
    f.root.setSharedPluginData(NS, EMISSION_KEY, before(b));
    return [fresh, themeDue(f.root, b, now)];
  };
  ok((await due(two)).join() === 'false,true', 'due/a file with two brands: one written before the fix is due under the same brand, one written now isn’t');
  ok((await due(one)).join() === 'false,false', 'due/a file with one brand: neither is, since nothing in it was lost');
}

/* ── the paste script an agent runs ── */
for (const [host, keeps] of [['desktop app', false], ['connector', true], ['a host that never keeps it', null]] as const) {
  const f: any = keeps === null ? losing(true) : new FileShim(); f.keepsSpread = !!keeps;
  await theme(f, two);
  f.styles.effect = [];
  const variables = { getLocalVariablesAsync: () => f.getLocalVariablesAsync(), setBoundVariableForEffect: (...a: [any, string, any]) => f.setBoundVariableForEffect(...a) };
  const figma = { variables, getLocalEffectStylesAsync: () => f.getLocalEffectStylesAsync(), getLocalPaintStylesAsync: () => f.getLocalPaintStylesAsync(), createEffectStyle: () => f.createEffectStyle(), createPaintStyle: () => f.createPaintStyle() };
  const run = new Function('figma', `return (async () => {${passPayloads('prism3', 'styles').join('')}})()`) as (x: unknown) => Promise<{ effects: { misses: string[] } }>;
  const r = await run(figma), bad = wrong(f, true);
  if (keeps === null) ok(r.effects.misses.length === 15 && r.effects.misses.includes('shadow/2xl spread'), `paste/${host}: the 15 styles are named (${r.effects.misses.length}: ${r.effects.misses.slice(0, 2)})`);
  else ok(!bad.length && !r.effects.misses.length, `paste/${host}: every shadow has its spread, offset and links (${bad.slice(0, 3)}; ${r.effects.misses.slice(0, 2)})`);
}

console.log(`\n${failed ? '✗' : '✓'} ${executed - failed}/${executed} assertions passed`);
process.exit(failed ? 1 : 0);
