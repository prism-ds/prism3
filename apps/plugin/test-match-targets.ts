/**
 * What a value can be matched to (#5563): the open brand's own roles in the file, and nothing else in it.
 *
 *   npx tsx apps/plugin/test-match-targets.ts
 *
 * THE FILE IS A REAL ONE: the plugin's own Apply Theme writes the brand into `FileShim`, beside a designer's old variable and text
 * style, typed here.
 *
 * INDEPENDENCE (docs/34). The style names expected are read from the engine's committed output for the brand; the values and the
 * designer's own names are typed here.
 *
 * Mutations this fails by name (`match-targets.ts`): the styles not kept to the brand's (`styles.has`) → `styles/…`; the root not
 * compared → `variables/a designer's …`; the brand's steps left out → `variables/every alias …`; a bound size read as its number →
 * `styles/a size …`.
 */
import { readFileSync } from 'node:fs';
import { EXAMPLE_BRANDS_JSON, brandTheme, matchValue, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { matchTargets, type TargetsHost } from './src/match-targets';
import { brandFamilyFaces } from './src/preload-fonts';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string, detail?: unknown): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}${detail === undefined ? '' : `\n      got: ${JSON.stringify(detail)}`}`); }
};
const input = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).aurora!;
const theme = brandTheme(input);
const f = new FileShim();
const plans = themePlans(input);
(f as unknown as { faces: unknown }).faces = [...plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...brandFamilyFaces(plans.brandPlan, plans.textPlan)];
await runApplyTheme(input, f as any);
// What Figma has and the shim leaves out, then a designer's own: a variable and a text style, local like the brand's.
for (const c of f.collections as any[]) c.defaultModeId ??= c.modes[0].modeId;
const old = (f.collections as any[])[0];
f.vars.push({ id: 'old', name: 'Legacy/Ink', resolvedType: 'COLOR', variableCollectionId: old.id, scopes: ['ALL_SCOPES'], valuesByMode: { [old.defaultModeId]: { r: 0, g: 0, b: 0 } } } as any);
f.styles.text.push({ id: 'oldText', name: 'Heading / H1', fontName: { family: 'Inter', style: 'Bold' }, fontSize: 32, lineHeight: { unit: 'AUTO' }, letterSpacing: { unit: 'PERCENT', value: 0 } } as any);
const t = await matchTargets(f as unknown as TargetsHost, theme);

const names = (file: string): string[] => (JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/aurora/${file}`, import.meta.url), 'utf8')) as { styles: { name: string }[] }).styles.map((s) => s.name).sort();
ok(JSON.stringify(t.textStyles!.map((s) => s.name).sort()) === JSON.stringify(names('text-styles.json')), '#5563 styles/every text style the brand writes is offered, and a designer\'s own is not', t.textStyles!.map((s) => s.name).filter((n) => !names('text-styles.json').includes(n)));
ok(names('shadow-styles.json').every((n) => t.effectStyles!.some((s) => s.name === n)) && t.effectStyles!.length < 60, '#5563 styles/so is every shadow', t.effectStyles!.map((s) => s.name).slice(0, 5));
ok(t.root === theme.root && !t.variables.some((v) => v.id === 'old'), '#5563 variables/a designer\'s own is not offered', t.root);
const ids = new Set(t.variables.map((v) => v.id));
const points = (v: unknown): string[] => (!v || typeof v !== 'object' ? [] : (v as { type?: string }).type === 'VARIABLE_ALIAS' ? [(v as { id: string }).id] : Object.values(v).flatMap(points));
const lost = t.variables.flatMap((v) => Object.values(v.valuesByMode).flatMap(points)).filter((id) => !ids.has(id));
ok(t.variables.length > 500 && !lost.length, `#5563 variables/every alias has what it points at (${t.variables.length})`, lost.slice(0, 3));
ok(t.variables.every((v) => Object.keys(v).sort().join() === 'id,name,resolvedType,scopes,valuesByMode,variableCollectionId'), '#5563 variables/only plain data is sent to the panel');
const body = t.textStyles!.find((s) => s.name === 'body/md/default')!;
ok(typeof body.size === 'object' && ids.has(body.size.id) && typeof body.lineHeight === 'string', '#5563 styles/a size bound to a variable is sent as that variable, so it follows the layer\'s mode', body);
const hexOf = (id: string): string => matchValue({ category: 'color', use: 'frame', value: '#ffffff' }, {}, t).candidates.find((c) => c.name.endsWith(id))?.value as string;
ok(hexOf('color/background/primary') === '#ffffff', '#5563 match/a white frame finds the brand\'s white page, with its value', hexOf('color/background/primary'));
const text = matchValue({ category: 'text', use: 'type', value: { family: 'Inter', style: 'Bold', size: 32, lineHeight: 'AUTO', letterSpacing: '0%' } }, {}, t);
ok(!text.candidates.some((c) => c.id === 'oldText'), '#5563 match/an old heading is never matched to itself', text.candidates.slice(0, 2));
ok(JSON.stringify(structuredClone(t)) === JSON.stringify(t), '#5563 match/what is sent survives the trip to the panel');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
