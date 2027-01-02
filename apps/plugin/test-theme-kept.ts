/**
 * A VARIABLE'S VALUE SOMEBODY CHANGED IS KEPT BY THEME (#678, owner decision Q-HE4 A), over the file shim, through `runApplyTheme`.
 *
 *   npx tsx apps/plugin/test-theme-kept.ts
 *
 * The edits and the values they must still have are made and typed here. Nothing expected is read from the plans or the record.
 *
 * Mutations, each failing here by name: nothing counted as somebody's (`theirs` in `hand-values.ts` always false) → `kept/…`; what this run wrote not noted (`wrote`) → `kept/…`; the stamp without its mark
 * (`KEPT` in `stampHeld`) → `kept/…: they stand after two more`; `any` always false → `brand twin`; the loop's guard dropped (`write-differs.ts`) → `loop`; a list's silence taken for a word (`unseenIn` empty) →
 * `no line in the list`; `doubt` always empty (`theme-edits.ts`) → `in doubt`; a place still a person's put down in a run cut short (`still`) → `stopped/a link taken off`; the stamp marking only what a writer met (`marks` answering `places`) → `there and back/…`; a role's links not followed (`kept-contrast.ts`) → `through a link`; every color read in its first mode → `two brands`.
 */
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { FileShim } from './file-shim';
import { runApplyTheme, themePlans } from './src/apply-theme';
import { readValues } from './src/file-moved';
import { handValues, keptValuesNote } from './src/hand-values';
import { onlyWhatDiffers } from './src/write-differs';
import { brokenPairs, brokenPairsLine } from './src/kept-contrast';
import { editsBeside, editsIn, lookAtTheme, stylesBy, themeEditsHere, unseenIn, writtenBy } from './src/theme-edits';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
type Any = any;
const BRANDS = EXAMPLE_BRANDS_JSON as Record<string, BrandInput>, H = BRANDS.harbor!, two = BRANDS.prism3!;
const one = (() => {
  const { customModes: _c, modePalettes: _p, modeLevers: _l, ...rest } = structuredClone(two) as Any;
  const drop = (o: Any): Any => o && Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('brand-b')));
  return { ...rest, overrides: drop(rest.overrides), surfaces: drop(rest.surfaces) } as BrandInput;
})();
const turned = (b: BrandInput, by = 90): BrandInput => ({ ...b, primary: { ...(b as Any).primary, h: ((b as Any).primary.h + by) % 360 } }) as BrandInput;
const memo = new Map<string, ReturnType<typeof themePlans>>();
const plans = (b: BrandInput): ReturnType<typeof themePlans> => { const k = JSON.stringify(b); if (!memo.has(k)) memo.set(k, themePlans(b)); return memo.get(k)!; };
const face = (f: FileShim, ...brands: BrandInput[]): FileShim => { f.faces = brands.flatMap((b) => plans(b).textPlan.map((r) => ({ family: r.fontFamilyPrimary, style: r.fontStyle }))); return f; };
const theme = async (f: FileShim, b: BrandInput, tick: () => Promise<void> = async () => undefined): Promise<Any> => {
  const r = await runApplyTheme(b, face(f, H, two, b) as Any, undefined, { check() {}, async stage() {}, tick });
  if (!r.guarded.ok) throw new Error('premise: Theme ran');
  return r.guarded.result;
};
const themed = async (b: BrandInput): Promise<FileShim> => { const f = new FileShim(); await theme(f, b); return f; };
const list = async (f: FileShim, b: BrandInput): Promise<string> => { const here = await themeEditsHere(f as Any); return here ? editsBeside(here, writtenBy(plans(b)), stylesBy(plans(b))).map((e) => e.variant).sort().join() : 'can’t tell'; };
const v = (f: FileShim, name: string): Any => { const x = f.vars.find((y: Any) => y.name.slice(y.name.indexOf('/') + 1) === name); if (!x) throw new Error(`premise: ${name}`); return x; };
const col = (f: FileShim, x: Any): Any => f.collections.find((c: Any) => c.id === x.variableCollectionId);
const mode = (f: FileShim, x: Any, name?: string): string => (name ? col(f, x).modes.find((m: Any) => m.name === name) : col(f, x).modes[0]).modeId;
const RED = { r: 1, g: 0, b: 0, a: 1 }, isRed = (x: Any): boolean => x?.r === 1 && x.g === 0 && x.b === 0;
/** Everything a file's variables hold, by name and mode, less `but`. */
const held = (f: FileShim, but: readonly string[] = []): string => f.vars.filter((x: Any) => !but.includes(x.name.slice(x.name.indexOf('/') + 1))).flatMap((x: Any) => col(f, x).modes.map((m: Any) => `${x.name} ${m.name} ${JSON.stringify(x.valuesByMode[m.modeId], (k, y) => (k === 'id' ? f.vars.find((z: Any) => z.id === y)?.name : y))}`)).sort().join('\n');

/** The edits: each by the variable's name, what somebody sets, in which mode, and how the file must still read. */
const EDITS: [string, string, string | undefined, (f: FileShim) => unknown, (x: Any, f: FileShim) => boolean][] = [
  ['a color in place of a link', 'color/text/primary', 'light', () => RED, isRed],
  ['a link moved', 'color/text/secondary', 'dark', (f) => ({ type: 'VARIABLE_ALIAS', id: v(f, 'core/palette/white').id }), (x, f) => x?.id === v(f, 'core/palette/white').id],
  ['a shade', 'core/palette/neutral/500', undefined, () => RED, isRed],
  ['a number', 'core/dimension/100', undefined, () => 41, (x) => x === 41],
  ['a linked number made plain', 'space/100', undefined, () => 43, (x) => x === 43],
  ['a duration', 'motion/duration/fast', undefined, () => 0.99, (x) => x === 0.99],
];
const edit = (f: FileShim, [, name, m, set]: typeof EDITS[number]): void => { const x = v(f, name); x.valuesByMode[mode(f, x, m)] = set(f); };
const stands = (f: FileShim, [, name, m, , still]: typeof EDITS[number]): boolean => { const x = v(f, name); return still(x.valuesByMode[mode(f, x, m)], f); };
const names = EDITS.map((e) => e[1]), all = [...names].sort().join();

console.log('Every kind of edit stays, whatever Theme is run for, and everything else is written');
for (const [what, from, next] of [
  ['the same brand', H, H], ['another color', H, turned(H)], ['another density', H, { ...H, density: 'compact' }], ['an added mode', H, { ...H, customModes: [{ name: 'promo', base: 'light' }] }],
  ['an added brand', one, two], ['a brand taken out', two, one],
] as [string, BrandInput, BrandInput][]) {
  const f = await themed(from);
  for (const e of EDITS) edit(f, e);
  const r = await theme(f, next), gone = EDITS.filter((e) => !stands(f, e)).map((e) => e[0]);
  const clean = await themed(from);
  await theme(clean, next);
  ok(!gone.length && r.handsKept.length === EDITS.length, `kept/${what}: all ${EDITS.length} stand, and the result counts them (gone: ${gone.join(', ')}; ${r.handsKept.length})`);
  ok(held(f, names) === held(clean, names), `kept/${what}: every other value is what a file nobody touched gets`);
  await theme(f, turned(next));
  await theme(f, next);
  ok(EDITS.every((e) => stands(f, e)) && await list(f, next) === all, `kept/${what}: they stand after two more, and are still listed (${await list(f, next)})`);
}

console.log('\nAn edit an update has no reason to reach is still one when a later update does');
{
  // What the review of the PR found lost: a value no writer reached was put down as Prism3's. Every eighth variable, in every mode, over one change and its way back.
  const SET: Any = { COLOR: RED, FLOAT: 987.5, TIMING: 98.5, STRING: 'by hand', EASING: { type: 'CUSTOM_SPRING', easingFunctionSpring: { bounce: 0.77 } } };
  const night = { ...H, customModes: [{ name: 'night', base: 'dark' }] } as BrandInput, serif = { display: 'Other Face', title: 'Other Face', body: 'Other Face', label: 'Other Face', caption: 'Other Face', eyebrow: 'Other Face' };
  for (const [what, here, away] of [
    ['the same brand', H, H], ['another color', H, turned(H)], ['another density', H, { ...H, density: 'compact' }], ['a brand added', one, two], ['the second brand taken off', two, one],
    ['a custom mode taken off', night, H], ['other fonts', H, { ...H, typography: { ...(H as Any).typography, families: serif } }], ['the second brand’s own fonts taken off', two, { ...two, modeLevers: undefined }],
    ['another prefix', H, one],
  ] as [string, BrandInput, BrandInput][]) {
    const f = face(new FileShim(), H, two, here, away); await theme(f, here);
    const edits = f.vars.filter((_: Any, i: number) => i % 8 === 3).flatMap((x: Any) => col(f, x).modes.map((m: Any) => { const was = JSON.stringify(x.valuesByMode[m.modeId]); x.valuesByMode[m.modeId] = structuredClone(SET[x.resolvedType]); return [x, m.modeId, was] as const; }));
    const lost = (): string[] => edits.filter(([x, m]) => x.removed || !f.vars.includes(x) || JSON.stringify(x.valuesByMode[m]) !== JSON.stringify(SET[x.resolvedType])).map(([x]) => x.name);
    await theme(f, away); const during = lost();
    const back = await theme(f, here), after = lost(), named = new Set(back.handsKept.map((k: Any) => k.name)), silent = edits.filter(([x]) => !named.has(x.name)).length;
    await theme(f, away); await theme(f, here);
    ok(edits.length > 200 && !during.length && !after.length && !silent && !lost().length, `there and back/${what}: of ${edits.length} edits, ${during.length} lost on the way, ${after.length} after coming back, ${silent} not named then, ${lost().length} after a second time${after.length ? ` (${after.slice(0, 3)})` : ''}`);
  }
  // And nothing is taken for an edit in a file nobody touched, through the same.
  const g = await themed(two);
  for (const b of [one, two, { ...two, modeLevers: undefined }, two, H, two] as BrandInput[]) { const r = await theme(g, b); if (r.handsKept.length) ok(false, `there and back/untouched: ${r.handsKept.length} kept`); }
  ok(await list(g, two) === '' && held(g) === held(await (async () => { const c = await themed(two); await theme(c, H); await theme(c, two); return c; })()), `there and back/untouched: nothing is listed (${(await list(g, two)).slice(0, 200)})`);
}

console.log('\nWhat a list of hand edits is not');
{
  const f = await themed(H), x = v(f, 'color/text/primary'), light = mode(f, x, 'light'), next = turned(H);
  // One that is what the next Theme writes anyway is Prism3's from then on.
  const step = plans(next).colorPlan.palette.find((r, i) => JSON.stringify(r.value) !== JSON.stringify(plans(H).colorPlan.palette[i]!.value))!, y = f.vars.find((z: Any) => z.name === step.name)!;
  y.valuesByMode[mode(f, y)] = { ...step.value };
  const r = await theme(f, next);
  ok(r.handsKept.length === 0 && await list(f, next) === '', `adopted: a value set to the one Theme writes is no edit after it (${r.handsKept.length}, ${await list(f, next)})`);
  // The link taken off by hand, its color kept: the same color, and not the link.
  const was = x.valuesByMode[light], to = f.vars.find((z: Any) => z.id === was.id)!, same = { ...to.valuesByMode[mode(f, to)] };
  x.valuesByMode[light] = same;
  const s2 = await theme(f, next);
  ok(JSON.stringify(x.valuesByMode[light]) === JSON.stringify(same) && s2.handsKept.length === 1, `unlinked: a link taken off by hand stays off, its color the same (${JSON.stringify(x.valuesByMode[light])}, ${s2.handsKept.length})`);
  x.valuesByMode[light] = was;
  await theme(f, next);
  ok(await list(f, next) === '' && (await theme(f, H)).handsKept.length === 0, 'given back: one put back by hand to what Theme writes follows the brand again');
}
{
  // A person's own mode and variable, in Prism3's collection, are neither written nor counted.
  const f = await themed(H), x = v(f, 'color/text/primary'), c = col(f, x), print = c.addMode('print'), mine = f.createVariable('mine/red', c, 'COLOR');
  mine.setValueForMode(mode(f, x, 'light'), RED); x.valuesByMode[print] = RED;
  const r = await theme(f, turned(H));
  ok(isRed(x.valuesByMode[print]) && isRed(mine.valuesByMode[mode(f, x, 'light')]) && r.handsKept.length === 0, `theirs: a mode and a variable of their own stay, and are no hand edits (${r.handsKept.length})`);
}

{
  // A person links one of Prism3's to another, and the next Theme links that one back: Figma refuses a loop, and the run would end there. Asked of the one place every write goes through.
  const f = await themed(H), step = v(f, 'core/dimension/100'), from = v(f, 'space/100'), sm = mode(f, step), fm = mode(f, from);
  from.valuesByMode[fm] = 8;
  step.valuesByMode[sm] = { type: 'VARIABLE_ALIAS', id: from.id };
  const vars = onlyWhatDiffers(f as Any, new Map(), ['core', 'space'], undefined, handValues(await readValues(f as Any), [{ id: step.id, modes: [sm] }])), all = await vars.getLocalVariablesAsync();
  const at = (x: Any): Any => all.find((y) => y.id === x.id)!;
  at(step).setValueForMode(sm, 4);
  at(from).setValueForMode(fm, { type: 'VARIABLE_ALIAS', id: step.id });
  const other = v(f, 'core/dimension/12');
  const plain = from.valuesByMode[fm];
  at(from).setValueForMode(fm, { type: 'VARIABLE_ALIAS', id: other.id });
  ok(step.valuesByMode[sm]?.id === from.id && plain === 8 && from.valuesByMode[fm]?.id === other.id, `loop: a link that would lead back through one of theirs isn't made, and any other is (${JSON.stringify([plain, from.valuesByMode[fm]])})`);
}

{
  // A density of its own for Dark makes a mode on `size`, which stays when it goes. Theme no longer writes there, so an edit in it has no Prism3's to offer, and is offered again when the density is back.
  const dense = { ...H, modeLevers: { dark: { density: 'compact' } } } as BrandInput, f = await themed(dense), x = v(f, 'size/sm/height'), dark = mode(f, x, 'dark');
  x.valuesByMode[dark] = 3;
  const on = await list(f, dense), off = await list(f, H); await theme(f, H); const after = await list(f, H), back = await list(f, dense);
  ok(on === 'size/sm/height' && off === '' && after === '' && back === 'size/sm/height' && x.valuesByMode[dark] === 3, `a mode left behind: listed while Theme writes it, and not while it doesn't (${[on, off, after, back]})`);
}

{
  // An older file keeps a mode its record no longer names. Nothing says whose a value there is, so this update, which doesn't reach it, marks it, and the next one that does keeps it.
  const f = await themed(two), x = v(f, 'brand/light/color/text/primary'), b = col(f, x).modes.at(-1).modeId, d = (f as Any).rootData as Map<string, string>;
  await theme(f, one);
  x.valuesByMode[b] = RED;
  for (const k of [...d.keys()]) if (/^prism3\/theme(Held|Coming)/.test(k)) d.delete(k);
  await theme(f, one); const back = await theme(f, two);
  ok(isRed(x.valuesByMode[b]) && back.handsKept.some((k: Any) => k.name === x.name), `in doubt: an edit where nothing says whose it is stays when its brand is back, and is named (${JSON.stringify(x.valuesByMode[b])}, ${back.handsKept.length})`);
}
{
  const link = (color: string): Any => ({ text: 'core/palette/primary/450', color });
  const l = editsBeside([{ id: '1', name: 'pds/color/a', collection: 'color', modes: [{ name: 'light', was: 'light', yours: link('#111111') }] }], new Map([['color\npds/color/a', { modes: ['light'], values: [link('#222222')], every: false }]]), new Set());
  ok(!l.length, `the same link: one whose color moved under it is no line (${JSON.stringify(l)})`);
}

console.log('\nNever removed');
{
  const f = await themed(two), twin = f.vars.find((x: Any) => /\/brand\/light\/color\//.test(x.name) && col(f, x).modes.length > 1)!, last = col(f, twin).modes.at(-1).modeId, name = twin.name;
  twin.valuesByMode[last] = RED;
  const r = await theme(f, one);
  const still = f.vars.find((x: Any) => x.name === name);
  ok(!!still && isRed(still.valuesByMode[last]), `brand twin: one changed by hand isn't removed or written as its brand goes (${!!still}, ${name}; ${r.handsKept.length})`);
  const g = await themed(two), w = v(g, 'brand/core/font/style/title/max');
  w.valuesByMode[col(g, w).modes.at(-1).modeId] = 'Theirs';
  // The second brand with its own fonts and weights taken out: a twin no row reads any more, which Theme removes where it is as Prism3 left it.
  const less = { ...two, modeLevers: undefined } as BrandInput, step = g.vars.find((x: Any) => x.name.endsWith('/core/palette/primary/500'))!;
  // The list has a line for a step of a palette, and none for the twin, which is no value Theme writes now: so Prism3's, chosen over that list, is no word about it.
  const before = step.valuesByMode[mode(g, step)]; step.valuesByMode[mode(g, step)] = RED;
  const look = (await lookAtTheme(g as Any, await readValues(g as Any), () => null))!, out = await unseenIn(g as Any, look, themePlans(less)), on = editsBeside(await editsIn(g as Any, look), writtenBy(themePlans(less)), new Set());
  ok(look.sure && look.moved.length === 2 && on.length === 1 && out.length === 1 && out[0]!.id === w.id, `no line in the list: the one Theme would take out is told apart from the one it shows (${look.moved.length}, ${on.length}, ${out.length})`);
  step.valuesByMode[mode(g, step)] = before;
  const h = await themed(two), same = v(h, 'brand/core/font/style/title/max'), r2 = await theme(g, less), there = g.vars.includes(w);
  await theme(h, less);
  ok(!h.vars.includes(same) && there && w.valuesByMode[col(g, w).modes.at(-1).modeId] === 'Theirs' && r2.handsKept.some((x: Any) => x.name === w.name), `brand twin: one Theme takes out stays where it was changed by hand, and is named (${!h.vars.includes(same)}, ${there}, ${r2.handsKept.map((x: Any) => x.name)})`);
}

console.log('\nThe contrast pairs a kept color fails');
{
  const WHITE = { r: 1, g: 1, b: 1, a: 1 }, BLACK = { r: 0, g: 0, b: 0, a: 1 };
  const pairs = async (b: BrandInput, edit: (f: FileShim) => void, next = b): Promise<ReturnType<typeof brokenPairs>> => { const f = await themed(b); edit(f); return brokenPairs(plans(next), (await themeEditsHere(f as Any))!); };
  const none = await pairs(H, () => undefined), text = await pairs(H, (f) => { const x = v(f, 'color/text/primary'); x.valuesByMode[mode(f, x, 'light')] = WHITE; });
  const on = text.find((x) => x.against === 'background/primary');
  ok(!none.length && !!on && on.role === 'text/primary' && text.every((x) => x.mode === 'light') && on.ratio < 1.3 && on.min === 7, `a role: white text in Light fails there and in no other mode (${none.length}, ${text.length}: ${on?.ratio} of ${on?.min})`);
  // A floor is under the darkest it can be: black text meets every pair the brand's own did.
  ok(!(await pairs(H, (f) => { const x = v(f, 'color/text/primary'); x.valuesByMode[mode(f, x, 'light')] = BLACK; })).length, 'still met: black text in Light fails nothing');
  ok(!(await pairs(H, (f) => { const x = v(f, 'core/dimension/12'); x.valuesByMode[mode(f, x)] = 999; })).length, 'no color: a length changes no pair');
  // Through its links: the step text/primary reads, and nothing else touched.
  const f = await themed(H), role = v(f, 'color/text/primary'), step = f.vars.find((x: Any) => x.id === role.valuesByMode[mode(f, role, 'light')].id)! as Any;
  step.valuesByMode[mode(f, step)] = WHITE;
  const through = brokenPairs(plans(H), (await themeEditsHere(f as Any))!);
  ok(through.some((x) => x.role === 'text/primary' && x.against === 'background/primary' && x.mode === 'light'), `through a link: the palette step it reads, set white, fails it too (${through.length}; ${step.name})`);
  // Linked to another of Prism3's: what that one comes to.
  const linked = await pairs(H, (g) => { const x = v(g, 'color/text/primary'), to = v(g, 'color/background/primary'); x.valuesByMode[mode(g, x, 'light')] = { type: 'VARIABLE_ALIAS', id: to.id }; });
  ok(linked.find((x) => x.role === 'text/primary' && x.against === 'background/primary')?.ratio === 1, `linked elsewhere: text linked to its own background is 1:1 (${linked.find((x) => x.against === 'background/primary')?.ratio})`);
  // A brand of its own, beside the first: the color of one is no other's.
  const beside = await pairs(two, (g) => { const x = v(g, 'brand/light/color/text/primary'), last = col(g, x).modes.at(-1).modeId; x.valuesByMode[last] = WHITE; });
  ok(beside.length > 0 && beside.every((x) => x.mode.startsWith('brand-b')), `two brands: white text in the second fails in the second alone (${[...new Set(beside.map((x) => x.mode))].join()})`);
  const said = brokenPairsLine(through);
  ok(brokenPairsLine([]) === '' && /^With your colors kept, \d+ contrast pairs Prism3 checks fail: /.test(said) && said.includes('text/primary on '), `the line: ${said}`);
}

console.log('\nChanged while Theme runs');
{
  // Somebody changes a value after the file was read and before its turn: nobody was shown it, so it stays and is named.
  const f = await themed(H), x = v(f, 'motion/duration/fast');
  let n = 0;
  const r = await theme(f, turned(H), async () => { if (++n === 200 * 8) x.valuesByMode[mode(f, x)] = 0.99; });
  ok(x.valuesByMode[mode(f, x)] === 0.99 && r.handsKept.length === 1, `during: a value changed as Theme runs, before its turn, stays and is named (${x.valuesByMode[mode(f, x)]}, ${r.handsKept.length}, ${n})`);
}

console.log('\nAn older file');
{
  const drop = (f: FileShim, ...keys: string[]): void => { const d = (f as Any).rootData as Map<string, string>; for (const k of [...d.keys()]) if (keys.some((y) => k === `prism3/${y}` || k.startsWith(`prism3/${y}.`))) d.delete(k); };
  const f = await themed(H);
  drop(f, 'themeHeld', 'themeComing', 'themeDetails');
  for (const e of EDITS) edit(f, e);
  const r = await theme(f, turned(H));
  ok(EDITS.every((e) => stands(f, e)) && r.handsKept.length === EDITS.length && await list(f, turned(H)) === all, `older/the value record: each edit stays, and the stamp this Theme leaves knows them (${r.handsKept.length})`);
}

console.log('\nA run cut off part-way, and run again');
{
  const next = { ...turned(H), density: 'compact' } as BrandInput;
  const cut = async (at: number): Promise<{ f: FileShim; steps: number }> => {
    const f = await themed(H);
    for (const e of EDITS) edit(f, e);
    face(f, H, next);
    let n = 0, stop: () => void = () => undefined;
    const closed = new Promise<void>((r) => { stop = r; });
    await Promise.race([closed, theme(f, next, () => new Promise((go) => { if (++n === at) { queueMicrotask(() => queueMicrotask(stop)); return; } go(); }))]);
    return { f, steps: n };
  };
  const { steps } = await cut(0), bad: string[] = [], clean = await themed(H);
  await theme(clean, next);
  const want = held(clean, names);
  for (let i = 0; i < 16; i++) {
    const at = 1 + Math.floor((i * (steps - 1)) / 16), { f } = await cut(at);
    if (!EDITS.every((e) => stands(f, e))) bad.push(`${at}: lost as it was cut`);
    await theme(f, next);
    if (!EDITS.every((e) => stands(f, e))) bad.push(`${at}: lost by the next`);
    if (held(f, names) !== want) bad.push(`${at}: another value isn't Prism3's`);
  }
  ok(steps > 500 && !bad.length, `stopped/at 16 of ${steps} points: every edit stands as it is cut and after the next whole run, which writes the rest (${bad.slice(0, 3).join(' / ')})`);
}

{
  // A link taken off by hand, its color kept. The run meets the plain value a pass before the link, so one cut in between must not put it down as Prism3's.
  let came = 0, points = 0;
  const unlink = async (stop: number, next: BrandInput): Promise<[FileShim, Any, string, string]> => {
    const f = await themed(H), x = v(f, 'color/text/primary'), m = mode(f, x, 'light'), to = f.vars.find((y: Any) => y.id === x.valuesByMode[m].id)! as Any;
    x.valuesByMode[m] = { ...to.valuesByMode[mode(f, to)] }; const was = JSON.stringify(x.valuesByMode[m]); let n = 0;
    await runApplyTheme(next, face(f, H) as Any, undefined, { check() {}, async stage() {}, async tick() { if (n++ >= stop && stop >= 0) throw new Error('cut'); } }).catch(() => null);
    points = Math.max(points, n);
    return [f, x, m, was];
  };
  for (const [what, next] of [['the same brand', H], ['another color', turned(H)]] as const) {
    came = points = 0; await unlink(-1, next);
    const all = points, at: number[] = [];
    for (let k = 0; k < 24; k++) { const stop = Math.floor((k + 0.5) * all / 24), [f, x, m, was] = await unlink(stop, next), r = await theme(f, next); if (JSON.stringify(x.valuesByMode[m]) !== was || !r.handsKept.length) { came++; at.push(stop); } }
    ok(came === 0 && all > 1000, `stopped/a link taken off by hand stays off, and is named, wherever the run before was cut, ${what} (${came} of 24 came back, ${all} points; ${at})`);
  }
}

console.log('\nThe result');
ok(keptValuesNote([]) === '' && keptValuesNote([{ name: 'p/a/b', modes: ['light'] }]) === 'Kept your change to 1 variable: a/b'
  && keptValuesNote(['a', 'b', 'c', 'd', 'e'].map((n) => ({ name: `p/${n}`, modes: [] }))) === 'Kept your changes to 5 variables: a, b, c and 2 more', 'result/words: it names three, and how many more');

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
