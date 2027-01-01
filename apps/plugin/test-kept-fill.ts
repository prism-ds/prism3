/**
 * A FILL FIGMA REFUSES ON A MODE KEPT FROM AN EARLIER BRAND (#6949), through a whole Theme over the shared file model.
 *
 *   npx tsx apps/plugin/test-kept-fill.ts
 *
 * A brand is removed and another added under its name: the old mode stays as `promo-2`, and each `brand` variable the run makes is
 * filled there (#5828). Figma refuses one fill, for a layer on the old mode in a font that isn't installed. Theme lists it, fills the
 * rest, and ends as it does for any refused write. The next one fills it, and a value somebody gave it in between stays.
 *
 * INDEPENDENCE (docs/34): the refusal, its words and the value set by hand are typed here; what was filled is read off the file's
 * variables, against the value the file's own brand has there.
 *
 * MUTATIONS, each → its arm: the `catch` in `fillKeptModes` throwing on → `refused`; `left` never noted → `later`; the value left
 * there not compared → `by hand`; `fillKeptModes`' answer not added to the layer's `refused` in `apply-theme.ts` → `refused`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { restoreInput } from './src/persist-figma';
import { brandFamilyFaces } from './src/preload-fonts';
import { emissionOf, themeDue } from './src/theme-emission';
import { readLeftOut } from './src/theme-left-out';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const J = (x: unknown): string => JSON.stringify(x);
const WHY = 'in setValueForMode: unloaded font "Nowhere Bold". Please call figma.loadFontAsync({ family: "Nowhere", style: "Bold" }) and await the returned promise first.';
const prism3 = (EXAMPLE_BRANDS_JSON as Record<string, BrandInput>).prism3!;
const withPromo = (base: number, lever: object): BrandInput => ({ ...structuredClone(prism3), customModes: [...prism3.customModes!, { name: 'promo', base: 'light' }],
  surfaces: { ...prism3.surfaces, promo: { base } }, modeLevers: { ...prism3.modeLevers, promo: lever } }) as BrandInput;
const before = withPromo(100, { radius: 2, shadow: { softness: 0.9 } }), other = withPromo(300, { density: 'compact', weights: { strong: 500 }, radius: 0.5 });
const plans = themePlans(other);
/** What Theme ends with, or why it stopped. */
const theme = async (b: BrandInput, f: FileShim, modesWere?: unknown): Promise<{ refused: unknown[] | null; stopped: string }> => {
  try { const g = (await runApplyTheme(b, f as any, undefined, undefined, undefined, modesWere)).guarded as any; return { refused: g.result?.bl?.refused ?? null, stopped: g.result ? '' : J(g).slice(0, 200) }; }
  catch (e) { return { refused: null, stopped: (e as Error).message }; }
};

for (const way of ['plain', 'by hand', 'renamed']) {
  const hand = way === 'by hand', also = way === 'renamed' ? ' (#7104: the main brand\'s mode renamed)' : '';
  const f = new FileShim();
  f.faces = [...plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(plans.brandPlan, plans.textPlan)];
  await theme(before, f);
  const brand = f.collections.find((c: any) => c.name === 'brand'), main = brand.modes[0].modeId, old = brand.modes.find((m: any) => m.name === 'promo').modeId;
  if (also) brand.renameMode(main, 'Everyday');   // Theme then reads the collection through a stand-in, and the note has to reach the real one
  const had = new Set(f.vars.map((x: any) => x.id));
  let missing = true, hit = '';
  const make = f.createVariable.bind(f);
  f.createVariable = (name: string, c: any, t: any) => {
    const v = make(name, c, t), set = v.setValueForMode.bind(v);
    if (c.name === 'brand' && !hit) hit = name;
    v.setValueForMode = (m: string, x: unknown) => { if (missing && name === hit && m === old) throw new Error(WHY); return set(m, x); };
    return v;
  };
  const first = await theme(other, f, { promo: [] });
  const fresh = f.vars.filter((x: any) => !had.has(x.id) && main in x.valuesByMode), one = fresh.find((x: any) => x.name === hit);
  const unfilled = (): string[] => fresh.filter((x: any) => J(x.valuesByMode[old]) !== J(x.valuesByMode[main])).map((x: any) => x.name);
  const due = (): boolean => themeDue(f.root as any, other, () => emissionOf(plans));
  if (!hand) {
    ok(J(first.refused) === J([{ name: hit, mode: 'promo-2', reason: WHY }]) && fresh.length > 1 && J(unfilled()) === J([hit]),
      `#6949 refused${also}: the one fill Figma refuses is listed, and the other ${fresh.length - 1} are made (${first.stopped || J([first.refused, unfilled()])})`);
    ok(J(restoreInput(f.root as any)) === J(other) && (due() || readLeftOut(f.root as any).length > 0), `#6949 refused${also}: the brand is saved, and the file holds that something was left out`);
  }
  missing = false;
  if (hand) one?.setValueForMode(old, 7);
  const second = await theme(other, f);
  if (hand) ok(!second.stopped && one?.valuesByMode[old] === 7, `#6949 by hand: a value somebody gave it before the next Theme stays (${second.stopped || J(one?.valuesByMode[old])})`);
  else ok((!also || brand.modes[0].name === 'Everyday') && J(second.refused) === '[]' && !unfilled().length && !due(), `#6949 later${also}: the next Theme fills what was left, and is then done (${second.stopped || J(unfilled())})`);
}
console.log(`\nKept fill test: ${failed === 0 ? 'all passed' : failed + ' FAILED'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
