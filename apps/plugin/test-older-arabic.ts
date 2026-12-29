/**
 * AN OLDER FILE OF A BRAND WITH ARABIC ISN'T ASKED ABOUT WHEN NOBODY CHANGED IT (#6905).
 *
 *   npx tsx apps/plugin/test-older-arabic.ts
 *
 * Such a brand's text styles link their line height and letter spacing to variables, and Figma then gives pixels, never the
 * percentage Theme wrote first (#1356; `file-shim.ts` does as Figma does). The file is themed by the real writer, its stamp taken
 * off as in a file from before the stamps, and the real check asked. EXPECTED is typed by hand: nothing for a file nobody touched, and
 * the one style or variable each hand edit touched (docs/34). `test-brand-moved.ts` holds the rest of the check.
 *
 * Mutations, each in `older-file.ts`: the percentage compared again → `untouched/…`; the link's name not compared → `by hand/linked to
 * another variable`, `by hand/a letter spacing linked to another variable`; a link known by its variable's name alone →
 * `by hand/its lineHeight linked to one of the same name …`; any percentage let by, linked or not → `by hand/a percentage typed where nothing
 * is linked`; a style of an earlier name tried
 * with its own row's percentage alone → `untouched/a style since renamed`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { dryWrite, runApplyTheme, themePlans } from './src/apply-theme';
import { COMING_KEY, HELD_KEY } from './src/file-moved';
import { unvouched } from './src/older-file';
import { NS } from './src/persist-figma';
import { readRecord, recordIndexOf, recordPartKey, recordParts, stylePrint, RECORD_KEY } from './src/theme-record';
import { EMISSION_KEY } from './src/theme-emission';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const EXAMPLES = EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>;
const arabic = (b: BrandInput): BrandInput => ({ ...structuredClone(b), typography: { ...b.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as BrandInput);
const FACES = ['Regular', 'Medium', 'SemiBold', 'Bold', 'ExtraBold', 'Black', 'Light'];

/** A file `brand` was themed in by a version from before the stamps. */
const older = async (brand: BrandInput): Promise<any> => {
  const f: any = new FileShim(), plans = themePlans(brand);
  const families = new Set(['Noto Sans Arabic', ...plans.textPlan.map((r) => r.fontFamilyPrimary)]);
  f.faces = [...plans.textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle })), ...[...families].flatMap((family) => FACES.map((style) => ({ family, style })))];
  const r = await runApplyTheme(brand, f);
  if (!r.guarded.ok) throw new Error('premise: the file was themed');
  for (const k of [...f.rootData.keys()]) if (k.startsWith(`${NS}/${HELD_KEY}`) || k === `${NS}/${COMING_KEY}`) f.rootData.delete(k);
  return f;
};
const ask = (f: any, brand: BrandInput): Promise<string[]> => { const plans = themePlans(brand); return unvouched(f, () => plans, (stand) => dryWrite({ input: brand }, stand)); };

const one = arabic(EXAMPLES.aurora!), two = arabic(EXAMPLES.prism3!);
for (const [name, brand] of [['one brand', one], ['two brands', two]] as const) {
  const f = await older(brand), linked = f.styles.text.filter((s: any) => s.boundVariables.lineHeight && s.boundVariables.letterSpacing);
  ok(linked.length > 40 && linked.length === f.styles.text.length && linked.every((s: any) => s.lineHeight.unit === 'PIXELS' && s.letterSpacing.unit === 'PIXELS'), `premise/${name}: every one of ${linked.length} text styles gives its line height and letter spacing in pixels`);
  const odd = await ask(f, brand);
  ok(odd.length === 0, `untouched/${name}: nothing is asked (${odd.length} odd: ${odd.slice(0, 3)})`);
}

// A style this version names otherwise: the file and the record hold the old name, and no row of today's is its own.
{
  const f = await older(one), rec = JSON.parse(JSON.stringify(readRecord(f.root))), s = f.styles.text.at(-1), was = s.name;
  s.name = 'was/renamed';
  delete rec.s.text[was];
  rec.s.text[s.name] = stylePrint({ ...themePlans(one).textPlan.find((r) => r.name === was)!, name: s.name });
  const parts = recordParts(rec);
  parts.forEach((p, i) => f.root.setSharedPluginData(NS, recordPartKey(i), p));
  f.root.setSharedPluginData(NS, RECORD_KEY, recordIndexOf(parts.length, f.root.getSharedPluginData(NS, EMISSION_KEY)));
  const odd = await ask(f, one);
  ok(odd.length === 0, `untouched/a style since renamed: nothing is asked (${odd})`);
}

// What somebody did change.
const linkOf = (f: any, s: any, field: string): any => f.vars.find((v: any) => v.id === s.boundVariables[field].id);
/** The collection the field's variable is in, copied by hand with that variable in it, another value there, and the style linked to it. */
const copyLink = (f: any, s: any, field: string, name?: string): string => {
  const v = linkOf(f, s, field), from = f.collections.find((x: any) => x.id === v.variableCollectionId), to = f.createVariableCollection(name ?? from.name), copy = f.createVariable(v.name, to, v.resolvedType);
  copy.setValueForMode(to.modes[0].modeId, v.resolvedType === 'FLOAT' ? 123 : 'Bold');
  if (!name) f.collections.unshift(f.collections.pop());   // listed before Theme's own, which is then the one compared
  s.setBoundVariable(field, copy);
  return s.id;
};
const EDITS: [string, (f: any, s: any) => string][] = [
  ['a line height taken off its variable, its pixels kept', (_f, s) => { const at = s.lineHeight; s.setBoundVariable('lineHeight', null); s.lineHeight = at; return s.id; }],
  ['a percentage typed over the link', (_f, s) => { s.setBoundVariable('lineHeight', null); s.lineHeight = { unit: 'PERCENT', value: 222 }; return s.id; }],
  ['a letter spacing taken off its variable', (_f, s) => { const at = s.letterSpacing; s.setBoundVariable('letterSpacing', null); s.letterSpacing = at; return s.id; }],
  ['linked to another variable', (f, s) => { s.setBoundVariable('lineHeight', f.vars.find((v: any) => /\/script\/font\/line-height\//.test(v.name) && v.id !== s.boundVariables.lineHeight.id)); return s.id; }],
  ['a letter spacing linked to another variable', (f, s) => { s.setBoundVariable('letterSpacing', f.vars.find((v: any) => /\/script\/font\/letter-spacing\//.test(v.name) && v.id !== s.boundVariables.letterSpacing.id)); return s.id; }],
  ...(['lineHeight', 'letterSpacing', 'fontFamily', 'fontStyle', 'fontSize'] as const).map((k): [string, (f: any, s: any) => string] => [`its ${k} linked to one of the same name in another collection`, (f, s) => copyLink(f, s, k, 'type of my own')]),
  ['its lineHeight linked to one of the same name in a collection of the same name', (f, s) => copyLink(f, s, 'lineHeight')],
  ['the case', (_f, s) => { s.textCase = 'UPPER'; return s.id; }],
  ['the underline', (_f, s) => { s.textDecoration = 'STRIKETHROUGH'; return s.id; }],
  ["the Arabic line height's variable", (f, s) => { const v = linkOf(f, s, 'lineHeight'), c = f.collections.find((x: any) => x.id === v.variableCollectionId), m = c.modes.find((x: any) => x.name === 'arabic').modeId; v.valuesByMode[m] = 77; return `${v.id}|${m}`; }],
];
for (const [name, edit] of EDITS) {
  const f = await older(one), id = edit(f, f.styles.text[0]), odd = await ask(f, one);
  ok(odd.length === 1 && odd[0] === id, `by hand/${name}: it asks about that and nothing else (${odd.length}: ${odd.slice(0, 3)})`);
}

// The same in a brand without Arabic: its styles link a font family too, and Theme would put the link back.
{
  const latin = EXAMPLES.aurora!, f = await older(latin), s = f.styles.text[0], id = copyLink(f, s, 'fontFamily', 'type of my own'), odd = await ask(f, latin);
  ok(odd.join() === id, `by hand/without Arabic, its fontFamily linked to one of the same name in another collection: it asks about that and nothing else (${odd})`);
}

// A shadow's color and the glass blur are linked the same way.
{
  const f = await older(two);
  for (const [name, field] of [['shadow/xs', 'color'], ['glass', 'radius']] as const) {
    const s = f.styles.effect.find((x: any) => x.name === name), was = s.effects, v = f.vars.find((x: any) => x.id === was[0].boundVariables[field].id);
    const to = f.createVariableCollection(`${name} of my own`), copy = f.createVariable(v.name, to, v.resolvedType);
    copy.setValueForMode(to.modes[0].modeId, field === 'color' ? { r: 1, g: 0, b: 0, a: 1 } : 5);
    s.effects = was.map((e: any, i: number) => (i ? e : f.variables.setBoundVariableForEffect(e, field, copy)));
    const odd = await ask(f, two);
    s.effects = was;
    ok(odd.join() === s.id, `by hand/the ${field} of ${name} linked to one of the same name in another collection: it asks about that and nothing else (${odd})`);
  }
}

// Without Arabic nothing is linked, so the percentage is the style's own and is compared.
{
  const latin = EXAMPLES.aurora!, f = await older(latin), quiet = await ask(f, latin), s = f.styles.text[0];
  s.lineHeight = { unit: 'PERCENT', value: 222 };
  const odd = await ask(f, latin);
  ok(!s.boundVariables.lineHeight && quiet.length === 0 && odd.join() === s.id, `by hand/a percentage typed where nothing is linked: it asks about that and nothing else (${quiet.length} before, ${odd})`);
}

console.log(`\n${failed ? '✗' : '✓'} ${executed - failed}/${executed} assertions passed`);
process.exit(failed ? 1 : 0);
