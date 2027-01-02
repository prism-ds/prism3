/**
 * WHAT SOMEBODY CHANGED IN THE THEME IS LISTED (#678, owner decision Q-HE4 A), over the file shim, through `runApplyTheme` as the plugin runs it.
 *
 *   npx tsx apps/plugin/test-theme-edits.ts
 *
 * The test makes each edit itself, and types the words the list must say. Nothing expected is read from the plans or from the record.
 *
 * Mutations, each failing here by name (`src/theme-edits.ts` unless said):
 *   untouched/…         a file nobody touched lists nothing, over every example brand.
 *   edit/…              each kind of edit is listed, beside Prism3's: `movedFrom` answering none → every one; a link compared by its color → `edit/link, same color`.
 *   theirs/…            a person's own variable, style or mode is no edit: `movedFrom` (`file-moved.ts`) naming a mode the stamp lacks → fails.
 *   brand/…             Prism3's side is what the next update writes for the brand on screen: the saved brand's plans used → fails.
 *   duplicate/…         styles go by name in a duplicate (#7173): `idIn` answering its own id → `duplicate/untouched`; the variables' check dropped → `duplicate/new variable ids`.
 *   older/…, paste/…    a file with the value record alone is compared with that: `movedFromRecord` answering null → fails; `pastedSince` not asked → `paste/another version's`.
 *   nothing/…           with neither, the answer is "can't tell", never an edit.
 *   stopped/…           a run cut off at any write leaves none of its own values listed, and every edit still is: `put` in `writeNotes` (`file-moved.ts`) doing nothing → fails.
 *   cost/…              a first Theme, with no stamp to be read beside, puts nothing down: `heldOf` in `writeNotes` answering an empty stamp for none → fails.
 *   cleared/…           `clearPutDown` not called by `stampHeld` → fails; its parts taken away first to last (`put-down.ts`) → `stopped/while the parts are taken away`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { heldAgrees, readValues } from './src/file-moved';
import type { ListedEdit } from './src/messages';
import { brandMark } from './src/persist-figma';
import { editsBeside, stylesBy, themeEditsHere, writtenBy } from './src/theme-edits';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;
const BRANDS = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>;
const plansOf = new Map<string, ReturnType<typeof themePlans>>();
const plans = (b: BrandInput): ReturnType<typeof themePlans> => { const k = JSON.stringify(b); if (!plansOf.has(k)) plansOf.set(k, themePlans(b)); return plansOf.get(k)!; };
const host = (f: FileShim, ...brands: BrandInput[]): FileShim => { f.faces = brands.flatMap((b) => plans(b).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }))); return f; };
const theme = async (f: FileShim, b: BrandInput, tick: () => Promise<void> = async () => undefined): Promise<void> => {
  const r = await runApplyTheme(b, f as Any, undefined, { check() {}, async stage() {}, tick });
  if (!r.guarded.ok) throw new Error('premise: Theme ran');
};
const themed = async (b: BrandInput): Promise<FileShim> => { const f = host(new FileShim(), b); await theme(f, b); return f; };
const list = async (f: FileShim, b: BrandInput): Promise<ListedEdit[] | null> => { const here = await themeEditsHere(f as Any); return here && editsBeside(here, writtenBy(plans(b)), stylesBy(plans(b))); };
/** The list as it is read: name, then what, yours and Prism3's on each line. */
const said = (l: ListedEdit[] | null): string => (l ? l.map((e) => `${e.variant}: ${e.fields.map((x) => [x.what, x.yours, x.prism3].filter((y) => y !== undefined).join(' | ')).join('; ')}`).sort().join('\n') : 'can’t tell');
const v = (f: FileShim, name: string): Any => { const x = f.vars.find((y: Any) => y.name.endsWith(`/${name}`)); if (!x) throw new Error(`premise: ${name}`); return x; };
const col = (f: FileShim, x: Any): Any => f.collections.find((c: Any) => c.id === x.variableCollectionId);
const mode = (f: FileShim, x: Any, name?: string): string => (name ? col(f, x).modes.find((m: Any) => m.name === name) : col(f, x).modes[0]).modeId;
const RED = { r: 1, g: 0, b: 0, a: 1 };

console.log('A file nobody touched lists nothing');
const two = BRANDS.prism3!, one = (() => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(two) as Any;
  const drop = (o: Any): Any => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  return { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
})();
for (const [name, first, next] of [
  ...Object.entries(BRANDS).map(([k, b]) => [`${k}: its theme, then another density`, b, { ...b, density: (b as Any).density === 'compact' ? 'comfortable' : 'compact' }] as const),
  ['one brand, then an added brand', one, two], ['several brands, then one', two, one],
  ['harbor, then an added mode', BRANDS.harbor!, { ...BRANDS.harbor!, customModes: [{ name: 'promo', base: 'light' }] }],
  ['aurora, then another brand altogether', BRANDS.aurora!, BRANDS.harbor!],
] as [string, BrandInput, BrandInput][]) {
  const f = await themed(first), a = said(await list(f, first));
  host(f, first, next);
  const before = said(await list(f, next));
  await theme(f, next);
  const b = said(await list(f, next));
  await theme(f, next);
  ok([a, before, b, said(await list(f, next))].every((x) => x === ''), `untouched/${name}: none listed after each Theme, nor before the next one (${[a, before, b].map((x) => x.slice(0, 90)).join(' / ')})`);
}

const H = BRANDS.harbor!;
console.log('\nEach kind of edit');
{
  const f = await themed(H), text = v(f, 'color/text/primary'), light = mode(f, text, 'light'), dark = mode(f, text, 'dark');
  const was = text.valuesByMode[light], target = f.vars.find((x: Any) => x.id === was.id), other = f.vars.find((x: Any) => x.variableCollectionId === target.variableCollectionId && x.resolvedType === 'COLOR' && x.id !== was.id)!;
  const short = (n: string): string => n.slice(n.indexOf('/') + 1);
  const one = async (label: string, want: RegExp, edit: () => void, undo: () => void): Promise<void> => {
    edit();
    const got = said(await list(f, H));
    undo();
    ok(want.test(got) && !got.includes('\n') && said(await list(f, H)) === '', `edit/${label} (${got.slice(0, 200)})`);
  };
  await one('a color in place of a link', /^color\/text\/primary: light \| #FF0000 \| core\/palette\/\S+$/, () => { text.valuesByMode[light] = RED; }, () => { text.valuesByMode[light] = was; });
  await one('a link moved', new RegExp(`^color/text/primary: light \\| ${short(other.name)} \\| ${short(target.name)}$`), () => { text.valuesByMode[light] = { type: 'VARIABLE_ALIAS', id: other.id }; }, () => { text.valuesByMode[light] = was; });
  const both = text.valuesByMode[dark];
  await one('two modes, one line each', /^color\/text\/primary: light \| #FF0000 \| \S+; dark \| #FF0000 \| \S+$/, () => { text.valuesByMode[light] = RED; text.valuesByMode[dark] = RED; }, () => { text.valuesByMode[light] = was; text.valuesByMode[dark] = both; });
  const twin = f.createVariable('mine/twin', col(f, target), 'COLOR'); twin.setValueForMode(mode(f, twin), target.valuesByMode[mode(f, target)]);
  await one('link, same color', /^color\/text\/primary: light \| twin \| core\/palette\/\S+$/, () => { text.valuesByMode[light] = { type: 'VARIABLE_ALIAS', id: twin.id }; }, () => { text.valuesByMode[light] = was; });
  const c0 = col(f, text), day = c0.modes.find((m: Any) => m.modeId === light);
  await one('in a mode somebody renamed', /^color\/text\/primary: Day \| #FF0000 \| core\/palette\/\S+$/, () => { day.name = 'Day'; text.valuesByMode[light] = RED; }, () => { day.name = 'light'; text.valuesByMode[light] = was; });
  const num = f.vars.find((x: Any) => x.resolvedType === 'FLOAT' && typeof x.valuesByMode[mode(f, x)] === 'number')!, n = num.valuesByMode[mode(f, num)];
  await one('a number', new RegExp(`^${short(num.name)}: [^|]+ \\| 41 \\| ${n}$`), () => { num.valuesByMode[mode(f, num)] = 41; }, () => { num.valuesByMode[mode(f, num)] = n; });
  const fam = f.vars.find((x: Any) => x.resolvedType === 'STRING' && typeof x.valuesByMode[mode(f, x)] === 'string')!, s = fam.valuesByMode[mode(f, fam)];
  await one('a font', new RegExp(`^${short(fam.name)}: [^|]+ \\| Georgia \\| ${s}$`), () => { fam.valuesByMode[mode(f, fam)] = 'Georgia'; }, () => { fam.valuesByMode[mode(f, fam)] = s; });
  const ts = f.styles.text[0]!, size = ts.boundVariables.fontSize;
  await one('a text style', new RegExp(`^${ts.name}: Text style$`), () => { ts.boundVariables = { ...ts.boundVariables }; delete ts.boundVariables.fontSize; ts.fontSize = 41; }, () => { ts.boundVariables.fontSize = size; });
  const fx = f.styles.effect[0]!, e = fx.effects;
  await one('an effect style', new RegExp(`^${fx.name}: Effect style$`), () => { fx.effects = [{ ...e[0], radius: 41 }, ...e.slice(1)]; }, () => { fx.effects = e; });
  const g = f.styles.grid[0]!, lg = g.layoutGrids;
  await one('a grid style', new RegExp(`^${g.name}: Grid style$`), () => { g.layoutGrids = [{ ...lg[0], gutterSize: 41 }]; }, () => { g.layoutGrids = lg; });

  const own = f.createVariable('mine/brand red', col(f, text), 'COLOR'); own.setValueForMode(light, RED);
  const c = col(f, text), print = c.addMode('print'); text.valuesByMode[print] = RED;
  // On `core`, where a color is one value in every mode Prism3 has there.
  target.valuesByMode[col(f, target).addMode('mine')] = RED;
  const style = f.createEffectStyle(); style.name = 'my shadow'; style.effects = e;
  ok(said(await list(f, H)) === '', `theirs/a variable, a mode and a style of their own are no edits (${said(await list(f, H)).slice(0, 200)})`);
  await theme(f, H);
  own.setValueForMode(light, { r: 0, g: 1, b: 0, a: 1 }); text.valuesByMode[print] = { r: 0, g: 1, b: 0, a: 1 };
  ok(said(await list(f, H)) === '', `theirs/changed again after a Theme that saw them (${said(await list(f, H)).slice(0, 200)})`);
}
{
  // The same edit beside another brand: what the next update would write there, and nothing where that is what the file holds.
  const f = await themed(H), ramp = plans(H).colorPlan.palette, moved = { ...H, primary: { ...(H as Any).primary, h: ((H as Any).primary.h + 90) % 360 } } as BrandInput, next = plans(moved).colorPlan.palette;
  const at = ramp.findIndex((r, i) => next[i]?.name === r.name && JSON.stringify(r.value) !== JSON.stringify(next[i]!.value)), step = f.vars.find((x: Any) => x.name === ramp[at]!.name)!;
  step.valuesByMode[mode(f, step)] = RED;
  const a = await list(f, H), b = await list(f, moved);
  ok(a?.length === 1 && b?.length === 1 && a[0]!.fields[0]!.prism3 !== b[0]!.fields[0]!.prism3 && a[0]!.fields[0]!.yours === '#FF0000', `brand/Prism3's side follows the brand on screen (${said(a)} / ${said(b)})`);
  step.valuesByMode[mode(f, step)] = { ...next[at]!.value };
  ok(said(await list(f, moved)) === '' && (await list(f, H))?.length === 1, 'brand/a value the next update would write anyway isn’t listed, and is for the brand it differs from');
}

console.log('\nA duplicate of the file');
{
  const f = await themed(H), text = v(f, 'color/text/primary'), light = mode(f, text, 'light'), { mark } = brandMark(f.root as Any);
  for (const l of Object.values(f.styles)) for (const s of l as Any[]) Object.defineProperty(s, 'id', { value: `${s.id}-copy`, configurable: true, enumerable: true });
  ok(said(await list(f, H)) === '' && await heldAgrees(f.root as Any, mark, await readValues(f as Any)), 'duplicate/untouched: new style ids list nothing, and Theme doesn’t stop to ask (#7174)');
  text.valuesByMode[light] = RED; f.styles.effect[0]!.effects = [];
  ok((await list(f, H))?.length === 2, `duplicate/edited: an edit to a variable and one to a style are listed there too (${said(await list(f, H))})`);
  const g = await themed(H);
  for (const x of g.vars as Any[]) Object.defineProperty(x, 'id', { value: `${x.id}-copy`, configurable: true, enumerable: true });
  for (const x of g.vars as Any[]) for (const y of Object.values(x.valuesByMode) as Any[]) { if (y?.type === 'VARIABLE_ALIAS') y.id += '-copy'; else if (y?.color?.id) { y.color.id += '-copy'; if (y.opacity?.id) y.opacity.id += '-copy'; } }
  const relink = (o: Any): void => { if (!o || typeof o !== 'object') return; if (o.type === 'VARIABLE_ALIAS') { if (!o.id.endsWith('-copy')) o.id += '-copy'; return; } for (const y of Object.values(o)) relink(y); };
  for (const l of Object.values(g.styles)) for (const s of l as Any[]) { relink(s.boundVariables); relink(s.effects); relink(s.paints); }
  const got = said(await list(g, H));
  ok(got === '', `duplicate/new variable ids: should Figma give those too, the value record is asked, and the file isn’t listed whole (${got.slice(0, 200)})`);
}

console.log('\nAn older file, a paste, and a file with nothing to go by');
const drop = (f: FileShim, ...keys: string[]): void => { const d = (f as Any).rootData as Map<string, string>; for (const k of [...d.keys()]) if (keys.some((x) => k === `prism3/${x}` || k.startsWith(`prism3/${x}.`))) d.delete(k); };
{
  const f = await themed(H), text = v(f, 'color/text/primary'), light = mode(f, text, 'light');
  drop(f, 'themeHeld', 'themeComing', 'themeDetails');
  ok(said(await list(f, H)) === '', `older/untouched: the value record alone lists nothing (${said(await list(f, H)).slice(0, 200)})`);
  text.valuesByMode[light] = RED; f.styles.effect[0]!.effects = [{ ...f.styles.effect[0]!.effects[0], radius: 41 }];
  const got = await list(f, H);
  ok(got?.length === 2 && got.some((e) => e.variant === 'color/text/primary' && e.fields[0]!.yours === '#FF0000'), `older/edited: a color and an effect are found by it (${said(got)})`);
  drop(f, 'themeRecord');
  ok(await list(f, H) === null, 'nothing/no stamp and no record: can’t tell');
  const gone = await themed(H), t = v(gone, 'color/text/primary');
  drop(gone, 'brandInput');
  t.valuesByMode[mode(gone, t, 'light')] = RED;
  ok(await list(gone, H) === null, 'nothing/a theme whose saved brand is gone: can’t tell, never none');
  const bare = host(new FileShim(), H);
  ok(said(await list(bare, H)) === '', 'nothing/a file with no theme lists none');
}
{
  // A paste writes the values and the value record, and leaves Theme's stamp standing. By another version, under the same brand, so the stamp still names the saved one.
  const A = { ...H, primary: { ...(H as Any).primary, h: ((H as Any).primary.h + 90) % 360 } } as BrandInput, f = await themed(A), d = (f as Any).rootData as Map<string, string>;
  const parts = [...d].filter(([k]) => /prism3\/themeHeld\.\d/.test(k));
  await theme(f, H);
  for (const [k, x] of parts) d.set(k, x);
  d.set('prism3/themeDetails', JSON.stringify({ ...JSON.parse(d.get('prism3/themeDetails')!), open: 'paste' }));
  // Beside a third brand: an edit that is what the next update writes isn't listed, which would hide these beside H.
  const third = { ...A, primary: { ...(A as Any).primary, h: ((A as Any).primary.h + 90) % 360 } } as BrandInput, got = said(await list(f, third));
  ok(got === '', `paste/another version's: none of what it wrote is an edit (${got.slice(0, 200)})`);
  // A file last themed before the details record was kept (#7152): a paste has nothing to mark there, so the value record is asked.
  drop(f, 'themeDetails');
  ok(said(await list(f, third)) === '', `paste/no details record: none of what it wrote is an edit there either (${said(await list(f, third)).slice(0, 200)})`);
  drop(f, 'themeRecord');
  ok(await list(f, third) === null, 'paste/stopped, no details record: can’t tell');
  const same = await themed(H), e = (same as Any).rootData as Map<string, string>;
  e.set('prism3/themeDetails', JSON.stringify({ ...JSON.parse(e.get('prism3/themeDetails')!), open: 'paste' }));
  const text = v(same, 'color/text/primary');
  text.valuesByMode[mode(same, text, 'light')] = RED;
  ok((await list(same, H))?.length === 1, 'paste/edited since: an edit made after it is listed');
}

console.log('\nA run cut off part-way');
{
  const moved = { ...H, primary: { ...(H as Any).primary, h: ((H as Any).primary.h + 90) % 360 }, density: 'compact' } as BrandInput;
  // The plugin closed at a hand-back: nothing after it runs, so the file is read as it stood then.
  const cut = async (at: number | ((f: FileShim) => boolean), next = moved): Promise<{ f: FileShim; steps: number }> => {
    const f = await themed(H), space = f.vars.find((x: Any) => /\/core\/dimension\//.test(x.name) && typeof x.valuesByMode[mode(f, x)] === 'number')!;
    space.valuesByMode[mode(f, space)] = 41;
    host(f, H, next);
    let n = 0, stop: (x: 'cut') => void = () => undefined;
    const closed = new Promise<'cut'>((r) => { stop = r; });
    await Promise.race([closed, theme(f, next, () => new Promise((go) => { n++; if (typeof at === 'number' ? n === at : at(f)) { queueMicrotask(() => queueMicrotask(() => stop('cut'))); return; } go(); }))]);
    return { f, steps: n };
  };
  {
    // A first Theme has no stamp to be read beside, so nothing is put down for it.
    const f = host(new FileShim(), H), d = (f as Any).rootData as Map<string, string>, set = d.set.bind(d);
    let downs = 0;
    d.set = (k, x) => { if (k.startsWith('prism3/themeHeld.ahead.')) downs++; return set(k, x); };
    await theme(f, H);
    const first = downs;
    await theme(host(f, H, moved), moved);
    ok(first === 0 && downs > 0, `cost/a first Theme puts nothing down as it goes, and a later one does (${first}, then ${downs - first})`);
    await theme(f, H);
    const ramp = plans(H).colorPlan.palette, next = plans(moved).colorPlan.palette, i = ramp.findIndex((x, j) => next[j]?.name === x.name && JSON.stringify(x.value) !== JSON.stringify(next[j]!.value)), step = f.vars.find((x: Any) => x.name === ramp[i]!.name)!;
    step.valuesByMode[mode(f, step)] = { ...next[i]!.value };
    const left = [...d.keys()].filter((k) => k.startsWith('prism3/themeHeld.ahead.')).length;
    ok(left === 0 && (await list(f, H))?.length === 1, `cleared/after whole Themes: none of what they put down is left, and a value set by hand to one an earlier run wrote is an edit (${left}; ${said(await list(f, H)).slice(0, 200)})`);
  }
  const { steps } = await cut(0), bad: string[] = [];
  const points = Array.from({ length: 24 }, (_, i) => 1 + Math.floor((i * (steps - 1)) / 24));
  let kept = 0;
  for (const at of points) {
    const { f } = await cut(at), got = said(await list(f, moved));
    if (/^core\/dimension\/[^:\n]+: [^|]+ \| 41 \| \S+$/.test(got)) kept++; else if (got !== '') bad.push(`${at}: ${got.slice(0, 120)}`);
  }
  // Cut while the parts are being taken away, at the very end, with some gone: what is left starts at the first, so a later run's never run into it.
  const partsIn = (f: FileShim): number[] => [...((f as Any).rootData as Map<string, string>).keys()].filter((k) => k.startsWith('prism3/themeHeld.ahead.')).map((k) => +k.split('.').pop()!).sort((x, y) => x - y);
  let most = 0;
  const { f: end } = await cut((f) => { const n = partsIn(f).length; most = Math.max(most, n); return n > 0 && n < most; }, BRANDS.aurora!), left = partsIn(end);
  ok(most > 2 && left.length === most - 1 && left.every((x, i) => x === i) && said(await list(end, BRANDS.aurora!)) === '', `stopped/while the parts are taken away: no part is left past a gap (${left.join()} of ${most})`);
  ok(steps > 500 && !bad.length && kept > 0, `stopped/at ${points.length} of ${steps} points: none of its own values is listed, and the edit is until its turn comes (${kept} with it; ${bad.slice(0, 2).join(' / ')})`);
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
