/**
 * Prism3 engine — THE SCRIPT LAYER in the Figma emission (#5510, owner decisions 2026-12-21: Q1 A, Q3 A).
 * PURE, node-free, so it can bundle wherever the other Figma builders do.
 *
 * A brand that sets `typography.scripts` gains one `script` collection: a `latin` mode, the default, and one mode per
 * script (`arabic`). Every text style binds its five type fields there, so a frame set to `arabic` draws its text in the
 * Arabic font, size and line height. The chain is text style → `script` → `core` → `brand`, so in Latin a brand switch
 * works as it did.
 *
 * This runs AFTER the font builders, over the files they made, as the brand layer does. Latin is therefore the brand's own
 * emission and never a second working-out of it: each `latin` value aliases the variable the text style used to bind, or
 * is that size × the percentage the style used to carry.
 *
 *   · `<root>/script/font/{family,style,size,line-height,letter-spacing}/…` — in `script`. Styles that share a size share
 *     its three variables; two that disagree on one are refused, loudly.
 *   · `<root>/script-fluid/<script>/<field>/<text type>/<size>` — in `type-sets`, for a value that changes with the
 *     viewport: a collection holds one set of modes, so `script` can't carry desktop and mobile too.
 *
 * LINE HEIGHTS ARE WHOLE PIXELS. Figma binds a line height only as pixels, and rounds a percentage one to a whole pixel
 * when it draws. In a live file, bound fractions moved 21 of 92 Latin styles by 1px and whole pixels moved none
 * (#5510, 2026-12-22). Letter spacing keeps its fraction, which Figma draws.
 *
 * Every variable here is hidden from publishing with no scopes. The mode picker still shows in a file that uses the
 * library (#5510, live test part 2), and no value picker offers them.
 *
 * With no `scripts`, `scriptLayerOf` is `null` and the font builders return what they built, by identity.
 */
import type { FigmaCollectionFile, FigmaVar } from './emit-figma-color';
import type { FigmaTextStylesFile, FigmaTextStyleProp } from './emit-figma-font';
import type { Theme } from './theme';
import { typefaceSlug, type ScriptName, type TypeGroup, type WeightRoleName } from './theme-type';
import { scriptSizesOf, scriptWeightIn, scriptsOf, type ResolvedScript } from './script-type';
import { figmaScriptCutDescription, figmaScriptDescription, figmaScriptFluidDescription } from './figma-description';

export const SCRIPT_COLLECTION = 'script';
/** The default mode: the brand's own type. DRAFT with the mode names, which a designer reads in the picker. */
export const LATIN_MODE = 'latin';
const FLUID_COLLECTION = 'type-sets';

const scriptCutName = (root: string, script: ScriptName, category: string, role: string): string => `${root}/core/font/script-style/${script}/${category}/${role}`;

/**
 * THE SCRIPT CUTS A MODE MOVES. `script` holds one value per script, so it can't follow a brand or a custom mode by
 * itself. Where the limit above gives a script's cut another name in some `core` mode, that cut is a `core` variable, the
 * script's mode aliases it, and the brand layer twins it like any other row that differs. None for a brand with no
 * `scripts`, or whose cuts are the same in every mode. These are one mode's rows.
 */
export const scriptCutVars = (
  theme: Theme, root: string, slots: readonly { category: string; weightRole: string }[], mode: string,
  modes: readonly string[], cutOf: (weight: number) => string,
): FigmaVar[] => (theme.typography.scripts ?? []).flatMap(([script, set]) => {
  const pairs = new Map(slots.filter((s) => s.category !== 'code').map((s) => [`${s.category}/${s.weightRole}`, s] as const));
  return [...pairs.values()].flatMap(({ category, weightRole }) => {
    const cut = (m: string | null): string => cutOf(scriptWeightIn(theme, set, weightRole as WeightRoleName, m));
    if (modes.every((m) => cut(m) === cut(null))) return [];
    return [row(scriptCutName(root, script, category, weightRole), 'STRING', figmaScriptCutDescription(category, weightRole, script), literal(cut(mode === 'Default' ? null : mode)))];
  });
});

type Cell = Pick<FigmaVar, 'value' | 'alias'>;
const aliasTo = (name: string, value: FigmaVar['value']): Cell => ({ value, alias: { type: 'VARIABLE_ALIAS', name } });
const literal = (value: FigmaVar['value']): Cell => ({ value, alias: null });
const r5 = (n: number): number => Math.round(n * 1e5) / 1e5;
const row = (name: string, resolvedType: 'STRING' | 'FLOAT', description: string, cell: Cell): FigmaVar =>
  ({ name, resolvedType, scopes: [], description, ...cell, hiddenFromPublishing: true });

export type ScriptLayer = { files: FigmaCollectionFile[]; fluid: FigmaCollectionFile[]; styles: FigmaTextStylesFile };

/** The font builders' own output, and their name for a weight's upright cut. Passed in, so this module imports no builder. */
export type FontEmission = { core: FigmaCollectionFile; fluid: FigmaCollectionFile[]; text: FigmaTextStylesFile };
export const scriptLayerOf = (theme: Theme, emission: () => FontEmission, cutOf: (weight: number) => string): ScriptLayer | null => {
  if (!theme.typography.scripts?.length) return null;
  const scripts = scriptsOf(theme);
  const { core, fluid, text } = emission();
  const { root } = theme, ladder = theme.typography.sizesPx;
  const modes = [LATIN_MODE, ...scripts.map((s) => s.name)];
  const coreValue = new Map(core.variables.map((v) => [v.name, v.value] as const));
  const viewports = fluid.map((f) => f.$mode);
  const fluidValue = new Map((fluid[0]?.variables ?? []).map((v, i) => [v.name, fluid.map((f) => f.variables[i]!.value as number)] as const));

  /** Each `script` variable once, in the order the text styles meet them: one cell per mode. */
  const vars = new Map<string, { type: 'STRING' | 'FLOAT'; description: string; cells: Cell[] }>();
  const fluidRows = new Map<string, { description: string; px: number[] }>();
  const put = (field: string, type: 'STRING' | 'FLOAT', words: string, cells: Cell[]): string => {
    const name = `${root}/script/font/${field}`, had = vars.get(name);
    // By value, not alias: two weights of one fluid size bind two variables that hold the same sizes.
    if (had && JSON.stringify(had.cells.map((c) => c.value)) !== JSON.stringify(cells.map((c) => c.value)))
      throw new Error(`emit-figma-script: two text styles set '${name}' to different values`);
    if (!had) vars.set(name, { type, description: figmaScriptDescription(words), cells });
    return name;
  };
  /** A pixel value per viewport: one literal, or, where the size is fluid, a `type-sets` variable. */
  const pixels = (script: string, field: string, at: string, px: number[]): Cell => {
    if (px.length === 1) return literal(px[0]!);
    const name = `${root}/script-fluid/${script}/${field}/${at}`;
    if (!fluidRows.has(name)) fluidRows.set(name, { description: figmaScriptFluidDescription(`${at.replace('/', ' ')} ${field.replace('-', ' ')}`, script, viewports.map((m, i) => [m, px[i]!])), px });
    return aliasTo(name, px[0]!);
  };

  const styles = text.styles.map((s) => {
    const p = s.properties;
    const target = (f: FigmaTextStyleProp): string => { if (!f.bound) throw new Error(`emit-figma-script: '${s.name}' binds no variable for a type field`); return f.variable; };
    const percent = (f: FigmaTextStyleProp): number => { if (f.bound || typeof f.value !== 'object') throw new Error(`emit-figma-script: '${s.name}' has no percentage to turn into pixels`); return f.value.value; };
    const familyVar = target(p.fontFamily), cutVar = target(p.fontStyle), sizeVar = target(p.fontSize);
    const [group, size] = s.name.split('/') as [TypeGroup, string];
    const at = `${group}/${size}`, words = `${group} ${size}`;
    const cat = familyVar.split('/').pop()!, cut = cutVar.split('/').slice(-2).join('/');
    const ofCore = (name: string): Cell => aliasTo(name, coreValue.get(name)!);
    const latinPx = fluidValue.get(sizeVar) ?? [coreValue.get(sizeVar) as number];
    const cells = (each: (x: ResolvedScript) => Cell, latin: Cell): Cell[] => [latin, ...scripts.map(each)];
    // Code stays the brand's code font: no script's font is a code font. Italic takes the upright cut: Arabic has no italic.
    const code = cat === 'code';
    const role = cut.split('/')[1]!.replace(/-italic$/, '') as WeightRoleName;
    /** A script's sizes, one per viewport, or one alone where Latin's is static. */
    const sizesIn = (x: ResolvedScript): number[] => scriptSizesOf(x, ladder, group, size, [latinPx[0]!, latinPx[latinPx.length - 1]!]).slice(0, latinPx.length);
    const bind = (field: string, type: 'STRING' | 'FLOAT', w: string, held: Cell[]) => ({ bound: true as const, variable: put(field, type, w, held), collection: SCRIPT_COLLECTION, resolvedType: type });
    const lh = percent(p.lineHeight), ls = percent(p.letterSpacing);
    return { ...s, properties: { ...p,
      fontFamily: bind(`family/${cat}`, 'STRING', `${cat} font`, cells((x) => (code ? ofCore(familyVar) : aliasTo(`${root}/core/font/typeface/${typefaceSlug(x.font)}`, x.font)), ofCore(familyVar))),
      fontStyle: bind(`style/${cut}`, 'STRING', `font style for ${cut.replace('/', ' ').replace('-', ' ')} text styles`, cells((x) => {
        if (code) return ofCore(cutVar);
        const moved = scriptCutName(root, x.name, cat, role);
        return coreValue.has(moved) ? ofCore(moved) : literal(cutOf(scriptWeightIn(theme, x.set, role, null)));
      }, ofCore(cutVar))),
      fontSize: bind(`size/${at}`, 'FLOAT', `${words} size`, cells((x) => {
        const px = sizesIn(x);
        if (px.every((v, i) => v === latinPx[i])) return aliasTo(sizeVar, latinPx[0]!);
        return px.length === 1 ? ofCore(`${root}/core/font/size/${px[0]}`) : pixels(x.name, 'size', at, px);
      }, aliasTo(sizeVar, latinPx[0]!))),
      lineHeight: { ...bind(`line-height/${at}`, 'FLOAT', `${words} line height`, cells(
        (x) => pixels(x.name, 'line-height', at, sizesIn(x).map((v) => Math.round(r5(v * x.lineHeights[group])))),
        pixels(LATIN_MODE, 'line-height', at, latinPx.map((v) => Math.round(v * lh / 100))))), fallback: { unit: 'PERCENT' as const, value: lh } },
      letterSpacing: { ...bind(`letter-spacing/${at}`, 'FLOAT', `${words} letter spacing`, cells(
        () => literal(0), pixels(LATIN_MODE, 'letter-spacing', at, latinPx.map((v) => r5(v * ls / 100))))), fallback: { unit: 'PERCENT' as const, value: ls } },
    } };
  });

  return {
    files: modes.map((mode, i) => ({ $collection: SCRIPT_COLLECTION, $mode: mode, variables: [...vars].map(([name, v]) => row(name, v.type, v.description, v.cells[i]!)) })),
    fluid: fluid.map((f, i) => ({ ...f, variables: [...f.variables, ...[...fluidRows].map(([name, v]) => row(name, 'FLOAT', v.description, literal(v.px[i]!)))] })),
    styles: { $collection: 'text-styles', styles },
  };
};
