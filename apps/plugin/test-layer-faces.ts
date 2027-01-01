/**
 * A TEXT LAYER SET BY HAND THAT FOLLOWS A FONT FAMILY VARIABLE, IN A CUT NO TEXT STYLE USES (#6937), through the plugin's Theme
 * and the paste's scripts over the shared file model (`file-shim.ts`).
 *
 *   npx tsx apps/plugin/test-layer-faces.ts
 *
 * Figma re-resolves such a layer when the family changes and refuses the write until its face is loaded. The preload reads the
 * text styles and the brand, so it never loads that face. The refusal names it: it is loaded and the write is made again.
 *
 * INDEPENDENCE (docs/34): the families, the cuts and the refusal's words are typed here and in the file model; the oracle is the
 * host's own refusal and the value the variable holds afterwards.
 *
 * Mutations that fail here BY NAME: `loadFace` not handed to the font variables in `apply-theme.ts` → `#6937 plugin: …`; to the
 * brand twins → `#6937 brand twins: …`; to `fillKeptModes` → `#6937 kept mode: …`; `loadFontAsync` not handed on by `runFont` in
 * `mcp-steps.ts` → `#6937 paste: …`; by `runBrand` → `#6937 paste, brand twins: …`; the retry dropped from `setSurviving` → all.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { number, themeScripts } from './mcp-paste';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { fillKeptModes } from './src/write-brand';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = JSON.stringify;
type Face = { family: string; style: string };
const examples = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const facesOf = (b: BrandInput): Face[] => themePlans(b).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }));
const CUTS = ['Black Italic', 'Extra Light'];

/** A file themed with `was`, two hand-made layers on its body family, and the fonts of both brands and the layers. */
const world = async (was: BrandInput, next: BrandInput, missing = false) => {
  const f = new FileShim();
  const to = 'Work Sans';
  f.faces = [...facesOf(was), ...facesOf(next), ...['Regular', 'Medium', 'Semi Bold', 'Bold', 'Italic'].map((style) => ({ family: to, style }))];
  await theme(was, f);
  const body = f.vars.find((v: any) => /^[^/]+\/core\/font\/family\/body$/.test(v.name));
  f.layers = CUTS.map((style) => ({ familyVar: body.id, style }));
  // Both brands' body font is Inter, and the layers were drawn in it.
  for (const style of CUTS) f.faces.push({ family: 'Inter', style }, ...(missing ? [] : [{ family: to, style }]));
  f.loaded = new Set();   // the plugin opened again: nothing an earlier run loaded counts
  f.layerRefusals = 0;
  const asked: string[] = [];
  const load = f.loadFontAsync.bind(f);
  f.loadFontAsync = async (x: Face) => { asked.push(`${x.family}|${x.style}`); return load(x); };
  const held = (): unknown => (f as any).resolved({ type: 'VARIABLE_ALIAS', id: body.id });
  return { f, asked, held };
};
const withBody = (b: BrandInput): BrandInput => ({ ...b, typography: { ...b.typography, families: { ...b.typography?.families, body: 'Work Sans' } } }) as BrandInput;
/** Theme's result, or a throw saying what the pre-flight refused. */
const theme = async (b: BrandInput, f: FileShim): Promise<any> => {
  const g = (await runApplyTheme(b, f as any)).guarded as any;
  if (!g.result) throw new Error(`Theme was refused: ${JSON.stringify(g).slice(0, 300)}`);
  return g.result;
};
const refusedOf = (r: any): { name: string; reason: string }[] => [...r.tv.refused, ...r.mv.refused, ...(r.bl?.refused ?? [])];
const aurora = examples.aurora!, moved = withBody(aurora);

console.log('\n1. the plugin');
{
  const { f, asked, held } = await world(aurora, moved);
  const before = held();
  const r = await theme(moved, f);
  ok(before !== 'Work Sans' && !themePlans(moved).textPlan.some((x) => CUTS.includes(x.fontStyle)), `#6937 premise: the body family moves to Work Sans, and no text style uses ${CUTS.join(' or ')} (${before})`);
  ok(refusedOf(r).length === 0 && held() === 'Work Sans', `#6937 plugin: Theme writes the family on the first run, with nothing refused (${J(refusedOf(r)[0] ?? held())})`);
  ok(f.layerRefusals === CUTS.length && CUTS.every((c) => asked.filter((x) => x === `Work Sans|${c}`).length === 1), `#6937 cost: each face is one refused write and one load, however many values follow (${f.layerRefusals} refused)`);

  const calm = await world(aurora, moved);
  calm.f.layers = [];
  await theme(moved, calm.f);
  ok(calm.f.layerRefusals === 0 && !calm.asked.some((x) => CUTS.some((c) => x.endsWith(`|${c}`))), '#6937 no such layer: nothing more is loaded');
}

console.log('\n2. a face that isn\'t installed');
{
  const { f, held } = await world(aurora, moved, true);
  const before = held(), r = await theme(moved, f), no = refusedOf(r);
  ok(no.length > 0 && no.every((x) => x.reason.includes(`unloaded font "Work Sans ${CUTS[0]}"`)) && held() === before, `#6937 not installed: the refusal is kept, naming the font, and the family stays as it was (${J(no[0])})`);
  ok(r.ts.total > 0 && r.mv.collections.length > 0, '#6937 not installed: the rest of the theme is still written');
}

console.log('\n3. a file with two brands, whose family lives in a brand twin');
const two = examples.prism3!, twoMoved = withBody(two);
{
  const { f, held } = await world(two, twoMoved);
  const r = await theme(twoMoved, f);
  ok(!!r.bl && refusedOf(r).length === 0 && held() === 'Work Sans', `#6937 brand twins: the first run writes the family, with nothing refused (${J(refusedOf(r)[0] ?? held())})`);
}
{
  // A mode `brand` keeps that the plan doesn't write is filled at the end, outside the writer that records refusals.
  const loaded: string[] = [], wrote: string[] = [];
  const v = { id: 'new', name: 'x/brand/core/font/family/body', valuesByMode: { house: 'Work Sans' }, setValueForMode: (m: string, x: unknown) => {
    if (!loaded.includes('Work Sans|Black Italic')) throw new Error('in setValueForMode: unloaded font "Work Sans Black Italic". Please call figma.loadFontAsync({ family: "Work Sans", style: "Black Italic" }) and await the returned promise first.');
    wrote.push(`${m}=${x}`);
  } };
  let threw = '';
  try {
    await fillKeptModes({ had: new Set(), modeIds: ['gone'], house: 'house' }, [{ rows: [{ name: v.name }] }] as any, { getLocalVariablesAsync: async () => [v], getLocalVariableCollectionsAsync: async () => [] } as any, undefined, async (x) => { loaded.push(`${x.family}|${x.style}`); });
  } catch (e) { threw = (e as Error).message; }
  ok(!threw && J(wrote) === '["gone=Work Sans"]', `#6937 kept mode: a mode kept from an earlier brand takes the value too (${threw || J(wrote)})`);
}

console.log('\n4. the paste');
{
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (f: unknown) => Promise<any>;
  const paste = async (input: BrandInput, f: FileShim): Promise<any[]> => {
    const out: any[] = [];
    for (const s of number(themeScripts(input)).filter((x) => x.phase === 'preflight' || x.phase === 'theme')) { f.loaded = new Set(); out.push(await new AsyncFunction('figma', s.js)(f)); }
    return out;
  };
  const bad = (rs: any[]): string => J(rs.filter((r) => !r.ok).map((r) => [r.label, r.threw ?? r.refused?.[0] ?? r.misses?.[0] ?? r.conflicts?.[0]]).slice(0, 2));
  for (const [id, was, next] of [['paste', aurora, moved], ['paste, brand twins', two, twoMoved]] as const) {
    const { f, held } = await world(was, next);
    const rs = await paste(next, f);
    ok(rs.length > 5 && bad(rs) === '[]' && held() === 'Work Sans', `#6937 ${id}: every script writes, with nothing refused (${bad(rs)}, ${held()})`);
  }
  const { f } = await world(aurora, moved, true);
  const rs = await paste(moved, f), font = rs.find((r) => r.label === 'font variables');
  ok(font?.ok === false && font.refused.some((x: any) => x.reason.includes(`unloaded font "Work Sans ${CUTS[0]}"`)), `#6937 paste, not installed: the font script says which font Figma refused (${J(font?.refused?.[0] ?? null)})`);
}

console.log(`\nLayer faces test: ${failed === 0 ? 'all passed' : failed + ' FAILED'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
