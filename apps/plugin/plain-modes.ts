/**
 * A FILE AS THE PLUGIN WROTE IT BEFORE EVERY ADDED MODE WAS A BRAND (#5642, docs/47 §4.6): a custom mode with no `brand`
 * record was a mode of its own on `color`, and on `radius`, `motion` and `core` where it changed those. No input makes
 * that today, so the suites that start from such a file build it here. `plainTheme` is the resolved theme with each
 * unrecorded mode's brand, and what the engine generated for that brand, taken out again; `writeOld` runs the same
 * executors Apply Theme runs over its plans. Test-only: nothing under `src/` imports this.
 */
import { brandTheme, type BrandInput, type Theme } from '@prism3/engine';
import { applyWritePlan, applyFloatPlan, applyVarCollectionPlan } from './src/write-figma';
import { applyStylesPlan } from './src/write-styles';
import { writeBrandTwins, bindBrandTwins } from './src/write-brand';
import { plansOfTheme, runApplyTheme } from './src/apply-theme';
import { persistInput } from './src/persist-figma';

export const plainTheme = (input: BrandInput): Theme => {
  const theme = structuredClone(brandTheme(input));
  const plain = new Set((input.customModes ?? []).filter((c) => c.brand === undefined).map((c) => c.name));
  const brands = new Set(theme.customModes?.filter((c) => plain.has(c.name)).map((c) => c.brand));
  const gone = new Set(theme.customModes?.filter((c) => c.generated && brands.has(c.brand)).map((c) => c.name));
  const drop = (o: unknown): void => {
    if (!o || typeof o !== 'object') return;
    for (const k of Object.keys(o)) if (gone.has(k)) delete (o as Record<string, unknown>)[k]; else drop((o as Record<string, unknown>)[k]);
  };
  drop(theme);
  theme.modes = theme.modes.filter((m) => !gone.has(m));
  theme.customModes = theme.customModes?.filter((c) => !gone.has(c.name)).map(({ brand, ...c }) => (plain.has(c.name) ? c : { ...c, ...(brand ? { brand } : {}) }));
  return theme;
};

/** Write `input` as that plugin did, onto a file Apply Theme wrote without its plain modes, and store it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const writeOld = async (input: BrandInput, f: any): Promise<void> => {
  const plain = new Set((input.customModes ?? []).filter((c) => c.brand === undefined).map((c) => c.name));
  const out = JSON.parse(JSON.stringify(input)) as BrandInput & Record<string, any>;
  out.customModes = out.customModes?.filter((c) => !plain.has(c.name));
  if (!out.customModes?.length) delete out.customModes;
  for (const k of ['overrides', 'modeLevers', 'modeAnchors', 'modePalettes', 'surfaces', 'outlineHoverFill']) for (const m of plain) delete out[k]?.[m];
  const g = (await runApplyTheme(out, f)).guarded;
  if (!g.ok) throw new Error(`premise: the file without its plain modes was refused (${JSON.stringify(g).slice(0, 300)})`);
  const p = plansOfTheme(plainTheme(input));
  const twins = await writeBrandTwins(p.brandPlan, f.variables);
  await applyFloatPlan(p.floatPlan, f.variables);
  await applyWritePlan(p.colorPlan, f.variables);
  await applyStylesPlan(p.stylesPlan, f);
  await applyVarCollectionPlan(p.fontPlan, f.variables);
  await applyVarCollectionPlan(p.motionPlan, f.variables);
  await bindBrandTwins(p.brandPlan, twins, f.variables);
  persistInput(f.root, input);
};
