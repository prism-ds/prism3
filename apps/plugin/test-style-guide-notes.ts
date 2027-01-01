/**
 * A REDRAWN STYLE GUIDE KEEPS THE NOTES AND LINKS PEOPLE PUT ON ITS ROWS (#6524), drawn by the real `runStyleGuide` into
 * `docs-shim.ts`.
 *
 *   npx tsx apps/plugin/test-style-guide-notes.ts
 *
 *   kept/…      on an unchanged row: a note with its formatting, category and pinned properties; a link on the row, on a layer in
 *               it, on all of a text and on part of one; a Dev Mode link; on a palette's step, a shape, a head and a block.
 *   moved/…     each goes with the token it was on, never with the place: a row, a step, a mode, a brand, a section.
 *   gone/…      the run's result names each one it couldn't keep, with its words, its row and why.
 *   refused/…   a run refused at any write, stopped or closed leaves the old rows with everything on them.
 *   twice/…     nothing is doubled, by a second run or by what a run stopped halfway through the swap left.
 *   part/…      a note on a Docs part itself is not a person's note on a row.
 *   added/…     a layer with no words among the rows, or a note on a copied heading, takes the section to Earlier docs (#7050).
 *   clean/…     Clean up leaves a section with a note alone, and offers it again as soon as the note is taken off.
 *
 * INDEPENDENCE (docs/34): what each layer should carry is typed here, and every layer is found by its token's name and its
 * own, never through the record the code keeps. The host refuses what Figma refuses. MUTATIONS, each failing by name, are in
 * the PR.
 */
import { readFileSync } from 'node:fs';
import { brandTheme, parseDesignMd } from '@prism3/engine';
import { arabicFiles, wholeFile, type DocsHost } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { planStyleGuide, readCatalog, runStyleGuide, styleGuideSummary, untouchedTables, type StyleGuideRun } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 700)})`);

const read = (f: string): Any => JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/harbor/${f}`, import.meta.url), 'utf8'));
interface File { host: DocsHost; fc: Any; pages: Any[] }
const paged = (host: DocsHost): File => { const fc = host.page('↳ File Components'); return { host, fc, pages: ['↳ Primitive tokens', '↳ Semantic tokens'].map((n) => host.page(n)) }; };
/** Harbor in Light and Dark, with only the variables `keep` matches. */
const file = (keep: RegExp, modes: string[] = ['light', 'dark']): File => { const h = wholeFile(read, modes); h.vars.splice(0, h.vars.length, ...h.vars.filter((v) => keep.test(v.name) || /\/palette\/|color\/background\/primary$/.test(v.name))); return paged(h); };
const run = (f: File, options: StyleGuideOptions, more: StyleGuideRun = {}): Promise<Any> => runStyleGuide(f.host.api, null, options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want, async () => undefined), brand: 'Harbor', ...more });
const all = (f: File, p: (n: Any) => boolean): Any[] => f.pages.flatMap((x) => x.findAll(p));
const section = (f: File, title: string): Any => all(f, (n) => n.name === `Style guide — ${title}`)[0];
/** The row of a token, by its variable's name; `nth` where a section has more than one. */
const row = (s: Any, tail: string, nth = 0): Any => s.findAll((n: Any) => n.type === 'INSTANCE' && n.name.endsWith(tail))[nth];
const named = (n: Any, name: string, nth = 0): Any => n.findAll((x: Any) => x.name === name)[nth];
/** A row duplicated by hand, as Figma's own Duplicate makes one: with its words. */
const twinOf = (n: Any): Any => { const c = n.mainComponent.createInstance(), texts = (x: Any): Any[] => x.findAll((t: Any) => t.type === 'TEXT'); c.name = n.name; texts(n).forEach((t, i) => { texts(c)[i].characters = t.characters; }); return c; };
/** A layer's notes as the file holds them: plain words are the same either way Figma takes them. */
const noteOf = (n: Any): Any[] => (n._own._notes ?? []).map(({ label, labelMarkdown, ...rest }: Any) => ({ ...(/[*_#]/.test(labelMarkdown ?? '') ? { labelMarkdown } : label ?? labelMarkdown ? { label: label ?? labelMarkdown } : {}), ...rest }));
const linksOf = (n: Any): Any[] => (n._own._links ?? []).map((l: Any) => [String(n.characters).slice(l.start, l.end), l.to.value]);
/** Every note in the file, with the layer it is on. */
const notesIn = (f: File): string[] => all(f, (n) => noteOf(n).length > 0).flatMap((n) => noteOf(n).map((x) => x.label ?? x.labelMarkdown));
const lines = (r: Any): string[] => styleGuideSummary(r).lines.filter((l) => /couldn’t be (kept|read)/.test(l));
const TEXT = { tables: ['Text'] }, go = (url: string): Any => ({ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'URL', url }] });
const variable = (f: File, tail: string): Any => f.host.vars.find((v) => v.name.endsWith(tail));
const toEnd = (f: File, tail: string): void => { const at = f.host.vars.findIndex((v) => v.name.endsWith(tail)); f.host.vars.push(...f.host.vars.splice(at, 1)); };
const RICH = { labelMarkdown: '**Check** with legal', categoryId: '7:1', properties: [{ type: 'fills' }, { type: 'opacity' }] };

// -- kept, and moved -------------------------------------------------------------------------------------------------------
for (const moved of [false, true]) {
  const f = file(/color\/text\//), is = moved ? 'moved/a row in another place' : 'kept/an unchanged row';
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary'), first = old.parent.children[2].name;
  old.annotations = [RICH, { label: 'Second note' }];
  await old.setReactionsAsync([go('https://example.com/row')]);
  named(old, 'Mark', 1).annotations = [{ label: 'Only in Dark' }];
  const value = named(old, 'Value 1'), note = named(old, 'From 2'), step = String(note.characters), shown = String(value.characters), part = step.slice(-3);
  value.setRangeHyperlink(0, value.characters.length, { type: 'URL', value: 'https://example.com/value' });
  value.setRangeTextDecoration(0, 1, 'UNDERLINE');
  note.setRangeHyperlink(step.length - 3, step.length, { type: 'NODE', value: '9:9' });
  await old.addDevResourceAsync('https://example.com/code', 'The code');
  await named(old, 'Swatch').addDevResourceAsync('https://example.com/swatch', 'The swatch');
  if (moved) for (const t of ['text/primary', 'text/secondary']) toEnd(f, t);
  const r = await run(f, TEXT), s = section(f, 'Text'), now = row(s, 'text/secondary');
  ok(old.removed && now.id !== old.id && (moved ? s.children[0].children[2].name !== first && now === s.children[0].children.at(-1) : true), `${is}: is drawn again${moved ? ', last in its section' : ''}`);
  eq(noteOf(now), [RICH, { label: 'Second note' }], `${is}: keeps its notes, with their formatting, category and pinned properties`);
  eq(now.reactions, [go('https://example.com/row')], `${is}: keeps a prototype link on the row`);
  eq([noteOf(named(now, 'Mark', 0)), noteOf(named(now, 'Mark', 1))], [[], [{ label: 'Only in Dark' }]], `${is}: keeps a note on one swatch, on that swatch`);
  eq([linksOf(named(now, 'Value 1')), named(now, 'Value 1').textDecoration], [[[shown, 'https://example.com/value']], 'UNDERLINE'], `${is}: keeps a link on a text, and its underline`);
  eq(linksOf(named(now, 'From 2')), [[part, '9:9']], `${is}: keeps a link on part of a text, on those words`);
  eq(f.host.dev.filter((d) => [now.id, named(now, 'Swatch').id].includes(d.nodeId)).map((d) => [d.url, d.name]), [['https://example.com/code', 'The code'], ['https://example.com/swatch', 'The swatch']], `${is}: keeps Dev Mode links, on the row and in it`);
  eq([notesIn(f).length, lines(r), r.notKept], [3, [], undefined], `${is}: nothing lands anywhere else, and nothing is named as lost`);
  // Twice more.
  await run(f, TEXT); await run(f, TEXT);
  const last = row(section(f, 'Text'), 'text/secondary');
  eq([noteOf(last).length, last.reactions.length, linksOf(named(last, 'From 2')).length, notesIn(f).length], [2, 1, 1, 3], `twice/${moved ? 'a moved row' : 'an unchanged row'}: two more runs double nothing`);
}
{
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary');
  old.annotations = [{ label: 'Mine' }];
  old.name = 'a layer I renamed';
  variable(f, 'text/secondary').name = 'hds/color/text/quiet';
  const r = await run(f, TEXT);
  eq([noteOf(row(section(f, 'Text'), 'text/quiet')), lines(r)], [[{ label: 'Mine' }], []], 'moved/a token renamed, on a row whose layer was renamed: the note stays with the token');
}
{
  // A sheet drawn before a block recorded what its rows stand for.
  const f = file(/color\/text\//);
  await run(f, TEXT);
  for (const b of all(f, (n) => Object.keys(n._data).some((k) => k.endsWith('-shows')))) for (const k of Object.keys(b._data)) if (k.endsWith('-shows')) delete b._data[k];
  named(row(section(f, 'Text'), 'text/secondary'), 'Mark', 1).annotations = [{ label: 'Mine' }];
  toEnd(f, 'text/primary');
  const r = await run(f, TEXT);
  eq([noteOf(named(row(section(f, 'Text'), 'text/secondary'), 'Mark', 1)), notesIn(f).length, lines(r)], [[{ label: 'Mine' }], 1, []], 'kept/a row drawn before this is told by its layer\'s name');
}
{
  // A value that changes: a link on the whole text stays on it; one on words that are gone can't.
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary');
  named(old, 'Value 1').setRangeHyperlink(0, 7, { type: 'URL', value: 'https://example.com/all' });
  named(old, 'Value 2').setRangeHyperlink(1, 4, { type: 'URL', value: 'https://example.com/part' });
  const words = named(old, 'Value 2').characters.slice(1, 4);
  variable(f, 'text/secondary').valuesByMode = { 'color:0': { r: 1, g: 0, b: 0, a: 1 }, 'color:1': { r: 0, g: 0, b: 1, a: 1 } };
  const r = await run(f, TEXT);
  eq(linksOf(named(row(section(f, 'Text'), 'text/secondary'), 'Value 1')), [['#FF0000', 'https://example.com/all']], 'kept/a link on a whole value stays when the value changes');
  eq(lines(r), [`The link to https://example.com/part on hds/color/text/secondary couldn’t be kept: “${words}” is no longer in its row`], 'gone/a link on words that are gone is named');
}
{
  // A mode taken out, and Dark coming first.
  const f = file(/color\/text\//), color = f.host.cols.find((c) => c.name === 'color')!;
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary');
  named(old, 'Mark', 0).annotations = [{ label: 'On Light' }];
  named(old, 'Second').annotations = [{ label: 'On Dark' }];
  color.modes.shift();
  color.defaultModeId = 'color:1';
  const r = await run(f, TEXT), now = row(section(f, 'Text'), 'text/secondary');
  eq([noteOf(named(now, 'First')), notesIn(f)], [[{ label: 'On Dark' }], ['On Dark']], 'moved/a note on Dark is on Dark where Dark is now the only mode');
  eq(lines(r), ['The note “On Light” on hds/color/text/secondary couldn’t be kept: what it was on is no longer in its row'], 'gone/a note on a mode that is gone is named');
}
{
  // A palette's step, where a new one comes before it.
  const f = file(/nothing/), step = variable(f, 'palette/primary/300'), o = { collections: ['core'], tables: ['Primary'] };
  const cut = f.host.vars.splice(f.host.vars.findIndex((v) => v.name.endsWith('palette/primary/100')), 1)[0];
  await run(f, o);
  const strip = (): Any => all(f, (n) => n.type === 'INSTANCE' && n.name === 'Primary' && !!named(n, 'Show 1'))[0];
  const cell = (tail: string): Any => strip().children.find((c: Any) => c.visible && c.children[1].characters.endsWith(tail));
  const before = cell('300').name;
  cell('300').children[0].annotations = [{ label: 'Our blue' }];
  strip().annotations = [{ label: 'The whole palette' }];
  f.host.vars.splice(f.host.vars.findIndex((v) => v.name.endsWith('palette/primary/200')), 0, cut);
  await run(f, o);
  ok(cell('300').name !== before, 'moved/a step: is in another place of its strip');
  eq([noteOf(cell('300').children[0]), noteOf(strip()), notesIn(f).length], [[{ label: 'Our blue' }], [{ label: 'The whole palette' }], 2], 'moved/a step: keeps its note, and the strip its own');
  f.host.vars.splice(f.host.vars.indexOf(step as Any), 1);
  eq(lines(await run(f, o)), [`The note “Our blue” on ${step.name} couldn’t be kept: what it was on is no longer in its row`], 'gone/a step: its note is named by the step');
}
{
  // Shapes on a stage, a stage, a head and a block.
  const f = file(/\/radius\/|color\/text\//), o = { tables: ['Radius', 'Text'] };
  await run(f, o);
  const example = (): Any => section(f, 'Radius').findAll((n: Any) => /\/radius\/md$/.test(n.name))[0], stage = (): Any => named(section(f, 'Radius'), 'Stage');
  const words = section(f, 'Text').children[0];
  example().annotations = [{ label: 'a' }]; named(example(), 'Shape').annotations = [{ label: 'b' }]; named(example(), 'Caption').setRangeHyperlink(0, 2, { type: 'URL', value: 'https://example.com' });
  stage().annotations = [{ label: 'c' }]; words.annotations = [{ label: 'd' }]; words.children[1].annotations = [{ label: 'e' }];
  toEnd(f, '/radius/md');
  const r = await run(f, o), block = section(f, 'Text').children[0];
  eq([example(), named(example(), 'Shape'), stage(), block, block.children[1]].map(noteOf).flat().map((n) => n.label), ['a', 'b', 'c', 'd', 'e'], '#6524 kept/a shape and its box, a stage, a block and its head keep their notes');
  eq([linksOf(named(example(), 'Caption')), notesIn(f).length, lines(r)], [[['md', 'https://example.com']], 5, []], 'kept/a link on a shape\'s caption, and nothing twice');
}

// -- layers a block's record doesn't name -----------------------------------------------------------------------------------
{
  // A row somebody duplicated, with a note on the copy. A layer of their own beside the rows keeps its note, in Earlier docs (#7050).
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary'), copy = twinOf(old);
  copy.annotations = [{ label: 'On the copy' }]; old.parent.insertChild(5, copy);
  await run(f, TEXT);
  eq([noteOf(row(section(f, 'Text'), 'text/secondary')), notesIn(f).length], [[{ label: 'On the copy' }], 1], 'kept/a note on a duplicated row goes to the row it is a copy of');
  const box = f.host.api.createFrame();
  box.annotations = [{ label: 'On my box' }]; section(f, 'Text').children[0].appendChild(box);
  const r = await run(f, TEXT);
  eq([!!box.removed, box.removed ? [] : noteOf(box), lines(r)], [false, [{ label: 'On my box' }], []], '#7050 kept/a note on a layer of somebody\'s own stays on it');
}
{
  // A sheet whose layers all have new ids, as on a duplicated page: the record names none of them.
  const renumber = (f: File): void => { for (const b of all(f, (n) => Object.keys(n._data).some((k) => k.endsWith('-shows')))) { const k = Object.keys(b._data).find((x) => x.endsWith('-shows'))!, v = JSON.parse(b._data[k]); v.r.forEach((x: Any) => { x[0] = `9${x[0]}`; }); b._data[k] = JSON.stringify(v); } };
  const f = file(/color\/text\/|\/radius\//), o = { tables: ['Text', 'Radius'] }, color = f.host.cols.find((c) => c.name === 'color')!;
  await run(f, o);
  const text = (): Any => section(f, 'Text').children[0], shape = (): Any => section(f, 'Radius').findAll((n: Any) => /\/radius\/md$/.test(n.name))[0];
  row(text(), 'text/secondary').annotations = [{ label: 'a' }]; named(row(text(), 'text/secondary'), 'Mark', 1).annotations = [{ label: 'b' }];
  text().annotations = [{ label: 'c' }]; text().children[1].annotations = [{ label: 'd' }]; shape().annotations = [{ label: 'e' }]; named(section(f, 'Radius'), 'Stage').annotations = [{ label: 'f' }];
  renumber(f); toEnd(f, 'text/primary'); toEnd(f, '/radius/md');
  color.modes.shift(); color.defaultModeId = 'color:1';
  const r = await run(f, o);
  eq([row(text(), 'text/secondary'), named(row(text(), 'text/secondary'), 'Mark', 0), text(), text().children[1], shape(), named(section(f, 'Radius'), 'Stage')].map((n) => noteOf(n).map((x) => x.label)), [['a'], ['b'], ['c'], ['d'], ['e'], ['f']], 'kept/layers with new ids are told by their names, a swatch still by its mode');
  eq([lines(r), notesIn(f).length], [[], 6], 'kept/…and nothing is lost or doubled');
  const g = file(/nothing/), p = { collections: ['core'], tables: ['Primary'] }, cut = g.host.vars.splice(g.host.vars.findIndex((v) => v.name.endsWith('palette/primary/100')), 1)[0];
  await run(g, p);
  const cell = (): Any => all(g, (n) => n.type === 'INSTANCE' && n.name === 'Primary')[0].children.find((c: Any) => c.visible && c.children[1].characters === '300');
  cell().annotations = [{ label: 'Our blue' }];
  renumber(g);
  g.host.vars.splice(g.host.vars.findIndex((v) => v.name.endsWith('palette/primary/200')), 0, cut);
  await run(g, p);
  eq([noteOf(cell()), notesIn(g).length], [[{ label: 'Our blue' }], 1], 'moved/a step of a strip with a new id is told by the step it says');
}
{
  // Arabic turned off, and on again.
  const input = parseDesignMd(readFileSync(new URL('../../packages/engine/examples/harbor.design.md', import.meta.url), 'utf8')).input;
  const files = arabicFiles(brandTheme({ ...input, typography: { ...input.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } } } as Any));
  const h = wholeFile((x) => files[x] ?? read(x)), mode = h.cols.find((c) => c.name === 'script')!.modes.find((m) => m.name === 'arabic')!, o = { types: ['typography'] };
  h.styles.splice(3);
  const f = paged(h), now = (): Any => all(f, (n) => n.type === 'INSTANCE' && n.name === h.styles[0].name)[0];
  await run(f, o);
  const old = now();
  named(old, 'Mark', 0).annotations = [{ label: 'Latin sample' }]; named(old, 'Mark', 1).annotations = [{ label: 'Arabic sample' }];
  named(old, 'Value 1').annotations = [{ label: 'Latin size' }]; named(old, 'Value 2').annotations = [{ label: 'Arabic size' }];
  mode.name = 'off';
  const r = await run(f, o), why = `on ${h.styles[0].name} couldn’t be kept: what it was on is no longer in its row`;
  eq([noteOf(named(now(), 'Mark')), noteOf(named(now(), 'Value 1')), notesIn(f).length], [[{ label: 'Latin sample' }], [{ label: 'Latin size' }], 2], 'moved/with Arabic off, the Latin sample and size keep their own notes alone');
  eq(lines(r).sort(), [`The note “Arabic sample” ${why}`, `The note “Arabic size” ${why}`], 'gone/…and the Arabic ones are named');
  mode.name = 'arabic';
  eq([lines(await run(f, o)), noteOf(named(now(), 'Mark', 0)), noteOf(named(now(), 'Mark', 1)), noteOf(named(now(), 'Value 1'))], [[], [{ label: 'Latin sample' }], [], [{ label: 'Latin size' }]], 'moved/with Arabic on again, they stay on the Latin ones');
}

// -- moved between the Modes sheet's sections -------------------------------------------------------------------------------
/** Two roles in two modes and two brands. `apart`: the ones the second brand changes. */
const APART = 'Colors that change with the brand', SAME = 'Colors every brand shares', M = { types: ['color'], tables: [APART, SAME] };
const brands = (): File & { set(role: string, apart: boolean): void; take(b: number): void } => {
  const h = wholeFile(read), value = (k: number): Any => ({ r: k / 255, g: 0.2, b: 0.4, a: 1 }), roles = ['background/primary', 'text/brand', 'text/other', 'icon/one'];
  h.cols.splice(0, Infinity, { id: 'C:color', name: 'color', modes: [{ modeId: 'm0', name: 'light' }, { modeId: 'm1', name: 'dark' }], defaultModeId: 'm0' }, { id: 'C:brand', name: 'brand', modes: [{ modeId: 'b0', name: 'brand-1' }, { modeId: 'b1', name: 'brand-2' }, { modeId: 'b2', name: 'brand-3' }], defaultModeId: 'b0' });
  const vars: Any[] = roles.flatMap((role) => ['m0', 'm1'].map((m, i) => ({ id: `V:${role}:${m}`, name: `x/brand/${['light', 'dark'][i]}/color/${role}`, variableCollectionId: 'C:brand', resolvedType: 'COLOR', description: '', hiddenFromPublishing: true, valuesByMode: {} })));
  for (const role of roles) vars.push({ id: `V:${role}`, name: `x/color/${role}`, variableCollectionId: 'C:color', resolvedType: 'COLOR', description: '', valuesByMode: Object.fromEntries(['m0', 'm1'].map((m) => [m, { type: 'VARIABLE_ALIAS', id: `V:${role}:${m}` }])) });
  h.vars.splice(0, Infinity, ...vars);
  Object.assign(h, { effects: [], paints: [], grids: [] });
  const f = { ...paged(h), set: (role: string, apart: boolean): void => ['m0', 'm1'].forEach((m, i) => { vars.find((v) => v.id === `V:${role}:${m}`).valuesByMode = Object.fromEntries(['b0', 'b1', 'b2'].map((b, k) => [b, value(20 + i * 50 + roles.indexOf(role) * 9 + (apart ? k * 3 : 0))])); }),
    take: (b: number): void => { h.cols[1].modes.splice(b, 1); } };
  roles.forEach((x, i) => f.set(x, i % 2 === 1));
  return f;
};
{
  const f = brands();
  await run(f, M);
  const cell = (r: Any, i: number): Any => r.children.filter((c: Any) => /^Column/.test(c.name))[i];
  cell(row(section(f, APART), 'text/brand'), 5).children[0].annotations = [{ label: 'Brand 3 in Dark' }];
  cell(row(section(f, APART), 'text/brand'), 3).annotations = [{ label: 'Brand 2 in Dark' }];
  f.take(1);
  const r = await run(f, M), now = row(section(f, APART), 'text/brand'), pins = cell(now, 3).explicitVariableModes;
  eq([noteOf(cell(now, 3).children[0]), pins['C:color'], pins['C:brand'], notesIn(f).length], [[{ label: 'Brand 3 in Dark' }], 'm1', 'b2', 1], 'moved/a note on one brand in one mode stays on that brand and mode');
  eq(lines(r), ['The note “Brand 2 in Dark” on x/color/text/brand couldn’t be kept: what it was on is no longer in its row'], 'gone/a note on a brand that is gone is named');
}
for (const [what, change] of [['to the section drawn first', (f: Any) => f.set('text/other', true)], ['to the section drawn after it', (f: Any) => f.set('text/brand', false)],
  ['each way at once', (f: Any) => { f.set('text/other', true); f.set('text/brand', false); }]] as [string, (f: Any) => void][]) {
  const f = brands();
  await run(f, M);
  row(section(f, APART), 'text/brand').annotations = [{ label: 'brand' }];
  row(section(f, SAME), 'text/other').annotations = [{ label: 'other' }];
  change(f);
  const done: number[] = [], r = await run(f, M, { onProgress: (p) => { done.push(p.done); } });
  const at = (role: string): Any[] => all(f, (n) => n.type === 'INSTANCE' && n.name === `x/color/${role}`).map((n) => [section(f, APART).findAll(() => true).includes(n), ...noteOf(n).map((x) => x.label)]);
  eq([at('text/brand'), at('text/other')], [[[!/after|each/.test(what), 'brand']], [[/first|each/.test(what), 'other']]], `moved/a row that goes ${what} takes its note along`);
  eq([lines(r), done, notesIn(f).length], [[], [0, 1, 2], 2], `moved/…${what}: nothing is lost or doubled, and each table is drawn once`);
}
{
  // The section it goes to is refused, or the run stops before the old one is drawn again: the note is still on the old row.
  for (const how of ['refused', 'stopped']) {
    const f = brands();
    await run(f, M);
    row(section(f, APART), 'text/brand').annotations = [{ label: 'brand' }];
    f.set('text/brand', false);
    const old = row(section(f, APART), 'text/brand');
    if (how === 'refused') f.host.failInstance = 2;
    const r = await run(f, M, how === 'stopped' ? { stop: () => true } : { onTable: (e) => { if (e.status === 'failed') f.host.failInstance = Infinity; } });
    eq([!!old.removed, notesIn(f), lines(r).length], [false, ['brand'], 0], `refused/a row that goes to a section that is ${how === 'refused' ? 'refused' : 'drawn, and then the run stops'}: the old row stays, with its note`);
    if (how === 'refused') ok(r.tables.some((t: Any) => t.status === 'failed' && /a note or link on x\/color\/text\/brand belongs in Colors every brand shares/.test(t.reason)), 'refused/…and the result says why');
    f.host.failInstance = Infinity;
    await run(f, M);
    eq([noteOf(row(section(f, SAME), 'text/brand')), notesIn(f).length], [[{ label: 'brand' }], 1], `refused/…${how}: the next run finishes it, once`);
  }
}
{
  // Each way at once, and the run ends between the two sections.
  for (const how of ['refused', 'stopped']) {
    const f = brands();
    await run(f, M);
    row(section(f, APART), 'text/brand').annotations = [{ label: 'brand' }];
    row(section(f, SAME), 'text/other').annotations = [{ label: 'other' }];
    f.set('text/other', true); f.set('text/brand', false);
    let starts = 0;
    const r = await run(f, M, how === 'stopped' ? { stop: () => true } : { onTable: (e) => { if (e.status === 'drawing' && ++starts === 4) f.host.failInstance = 2; } });
    f.host.failInstance = Infinity;
    const drawn = r.tables.map((t: Any) => t.status);
    eq([drawn, [...new Set(notesIn(f))].sort(), lines(r)], [how === 'refused' ? ['updated', 'failed'] : ['updated'], ['brand', 'other'], []], `refused/rows that swap sections, ${how} between the two: both notes are still in the file, and neither is named as lost`);
    const again = await run(f, M);
    eq([noteOf(row(section(f, SAME), 'text/brand')), noteOf(row(section(f, APART), 'text/other')), notesIn(f).length, lines(again)], [[{ label: 'brand' }], [{ label: 'other' }], 2, []], `refused/…${how}: the next run puts each on its row, once`);
    ok([APART, SAME].every((t) => { const keys = section(f, t).children.map((b: Any) => b.name); return new Set(keys).size === keys.length; }), `twice/…${how}: and no old block is left`);
  }
  // Drawn to the end, a section whose old block waited reads as untouched once the notes are off.
  const f = brands();
  await run(f, M);
  row(section(f, APART), 'text/brand').annotations = [{ label: 'brand' }];
  row(section(f, SAME), 'text/other').annotations = [{ label: 'other' }];
  f.set('text/other', true); f.set('text/brand', false);
  await run(f, M);
  for (const n of all(f, (x) => noteOf(x).length > 0)) { n.annotations = []; n._over.delete('annotations'); }
  eq((await untouchedTables(f.pages as Any)).length, 2, 'clean/two sections that swapped rows read as untouched once the notes are off');
}
{
  // A run of one table, where the row has gone to one the run leaves alone.
  const f = brands();
  await run(f, M);
  const old = row(section(f, APART), 'text/brand');
  old.annotations = [{ label: 'brand' }];
  f.set('text/brand', false);
  const r = await run(f, { ...M, tables: [APART] });
  eq([!!old.removed, old.removed ? 0 : noteOf(old).length, r.tables[0].status, /a note or link on x\/color\/text\/brand belongs in Colors every brand shares, which this run doesn’t draw/.test(r.tables[0].reason)], [false, 1, 'failed', true], 'refused/a row that went to a table outside the run: its old section stays, with the note, and the result says why');
}

// -- gone ------------------------------------------------------------------------------------------------------------------
{
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary'), name = old.name;
  old.annotations = [RICH, {}];
  named(old, 'Value 1').setRangeHyperlink(0, 3, { type: 'URL', value: 'https://example.com/a' });
  await named(old, 'Swatch').setReactionsAsync([go('https://example.com/b'), { trigger: null, actions: [{ type: 'BACK' }] }]);
  await old.addDevResourceAsync('https://example.com/c');
  f.host.vars.splice(f.host.vars.indexOf(variable(f, 'text/secondary')), 1);
  const r = await run(f, TEXT), why = `on ${name} couldn’t be kept: its row is gone`;
  eq(lines(r).sort(), [`A note with no words ${why}`, `A prototype link ${why}`, `The Dev Mode link to https://example.com/c ${why}`, `The link to https://example.com/a ${why}`, `The note “**Check** with legal” ${why}`, `The prototype link to https://example.com/b ${why}`].sort(), 'gone/a row: the result names each note and link that was on it');
  eq([notesIn(f), lines(await run(f, TEXT))], [[], []], 'gone/a row: and no other row takes them, nor does the next run say it again');
}
{
  const f = file(/color\/text\//);
  await run(f, TEXT);
  row(section(f, 'Text'), 'text/secondary').annotations = [{ label: 'Fine' }];
  row(section(f, 'Text'), 'text/brand').annotations = [{ label: 'Bad' }];
  f.host.badNote = (n) => (n.label ?? n.labelMarkdown) === 'Bad';
  f.host.noDev = true;
  const r = await run(f, TEXT);
  eq([notesIn(f), lines(r)], [['Fine'], ['The note “Bad” on hds/color/text/brand couldn’t be kept: Figma didn’t take it', 'Links added in Dev Mode couldn’t be read, so any on a style guide’s rows aren’t kept']], 'gone/a note Figma won\'t take back is named, and so is that Dev Mode links can\'t be read');
}
{
  // A group that goes, with a note on its heading.
  const f = file(/color\/interactive\//), o = { tables: ['Interactive'] };
  await run(f, o);
  const block = section(f, 'Interactive').children.find((b: Any) => /neutral/i.test(b.name)), title = block.name;
  block.annotations = [{ label: 'On the block' }]; block.children[0].annotations = [{ label: 'On the heading' }];
  f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !/color\/interactive\/neutral\//.test(v.name)));
  const r = await run(f, o);
  eq(lines(r), [`The note “On the block” on ${title} couldn’t be kept: its group is gone`, `The note “On the heading” on ${title} couldn’t be kept: its group is gone`], 'gone/a group: the notes on it and on its heading are both named');
}

// -- refused, stopped, closed ----------------------------------------------------------------------------------------------
{
  const BARS = /\/space\/(?:[a-z]*|\d*)$/, o = { types: ['dimension'], collections: ['space'] } as Any;
  const start = async (): Promise<{ f: File; old: Any }> => {
    const f = file(BARS), mine = f.host.vars.filter((v) => BARS.test(v.name)).slice(2);
    for (const v of mine) f.host.vars.splice(f.host.vars.indexOf(v), 1);
    await run(f, o);
    const old = all(f, (n) => n.type === 'INSTANCE' && BARS.test(n.name))[0];
    old.annotations = [{ label: 'One' }];
    await old.setReactionsAsync([go('https://example.com')]);
    named(old, 'Value 1').setRangeHyperlink(0, 1, { type: 'URL', value: 'https://example.com/v' });
    return { f, old };
  };
  const has = (n: Any): boolean => noteOf(n).length === 1 && n.reactions.length === 1 && linksOf(named(n, 'Value 1')).length === 1;
  const refuseAt = (f: File, at: number): { n(): number; stop(): void } => {
    let n = 0, w = f.host.writes;
    Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
    return { n: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
  };
  const whole = await start(), counted = refuseAt(whole.f, -1);
  await run(whole.f, o);
  const writes = counted.n();
  counted.stop();
  const lost: number[] = [], doubled: number[] = [];
  let kept = 0;
  for (let at = 1; at <= writes; at++) {
    const { f, old } = await start(), r = refuseAt(f, at), name = old.name;
    const out = await run(f, o).catch(() => null);
    r.stop();
    const rows = (): Any[] => all(f, (n) => n.type === 'INSTANCE' && n.name === name);
    if (!old.removed) kept++;
    if (!rows().some(has) || (!old.removed && !has(old)) || (out && lines(out).length)) lost.push(at);
    await run(f, o);
    if (rows().length !== 1 || !has(rows()[0]) || notesIn(f).length !== 1) doubled.push(at);
  }
  ok(kept > writes / 4 && !lost.length, `refused/at any of ${writes} writes, a whole row still has its note and links (${kept} left the old one; not at: ${lost.slice(0, 9).join(', ') || 'none'})`);
  ok(!doubled.length, `twice/after a run refused at any write, the next leaves one row with one of each (not at: ${doubled.slice(0, 9).join(', ') || 'none'})`);

  // Closed at a wait: nothing after it runs.
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary');
  old.annotations = [{ label: 'One' }];
  await Promise.race([new Promise<void>((over) => { void run(f, TEXT, { yieldTo: () => { over(); return new Promise(() => undefined); } }); }), new Promise((r) => setTimeout(r, 2000))]);
  ok(!old.removed && noteOf(old).length === 1 && all(f, (n) => n.name === old.name).length === 2, 'refused/closed partway: the old row is there with its note');
  await run(f, TEXT);
  eq([notesIn(f), noteOf(row(section(f, 'Text'), 'text/secondary')).length], [['One'], 1], 'refused/closed partway: the next run finishes it, once');
}
{
  // Refused halfway through the swap: an old block is left beside the new ones, each with the note.
  const f = file(/color\/text\//);
  await run(f, TEXT);
  row(section(f, 'Text'), 'text/secondary').annotations = [{ label: 'Once' }];
  await row(section(f, 'Text'), 'text/secondary').addDevResourceAsync('https://example.com/once');
  await run(f, TEXT);
  // The block as it was, put back beside the new one with its own copy of the note.
  const now = section(f, 'Text').children[0], twin = f.host.api.createFrame();
  for (const [k, v] of Object.entries(now._data as Record<string, string>)) twin._data[k] = v;
  const again = twinOf(now.children.find((n: Any) => n.name.endsWith('text/secondary')));
  again.annotations = [{ label: 'Once' }];
  await again.addDevResourceAsync('https://example.com/once');
  twin.appendChild(again);
  const shows = Object.keys(twin._data).find((k) => k.endsWith('-shows'))!;
  twin._data[shows] = twin._data[shows].replace(row(section(f, 'Text'), 'text/secondary').id, again.id);
  section(f, 'Text').appendChild(twin);
  const r = await run(f, TEXT), end = row(section(f, 'Text'), 'text/secondary');
  eq([section(f, 'Text').children.length, notesIn(f), f.host.dev.filter((d) => d.nodeId === end.id).length, lines(r)], [1, ['Once'], 1, []], 'twice/two old copies of a row give their note and link once');
}

// -- a part's own ----------------------------------------------------------------------------------------------------------
{
  const f = file(/color\/text\//);
  await run(f, TEXT);
  const part = f.fc.findOne((n: Any) => n.name === '_Docs-row').children.find((n: Any) => n.name === 'Type=text');
  part.annotations = [{ label: 'About this part' }];
  await run(f, TEXT);
  row(section(f, 'Text'), 'text/secondary').annotations = [{ label: 'About this part' }, { label: 'Mine' }];
  await run(f, TEXT);
  eq([noteOf(row(section(f, 'Text'), 'text/secondary')), noteOf(row(section(f, 'Text'), 'text/brand'))].map((x) => x.map((n) => n.label)), [['About this part', 'Mine'], ['About this part']], 'part/a note on the part is on each row once, beside a person\'s own');
  f.host.vars.splice(f.host.vars.indexOf(variable(f, 'text/secondary')), 1);
  eq(lines(await run(f, TEXT)), ['The note “Mine” on hds/color/text/secondary couldn’t be kept: its row is gone'], 'part/and isn\'t named as lost with a row');
}

// -- Clean up --------------------------------------------------------------------------------------------------------------
{
  const f = file(/color\/text\//), offered = async (): Promise<number> => (await untouchedTables(f.host.pages)).length;
  await run(f, TEXT);
  row(section(f, 'Text'), 'text/secondary').annotations = [{ label: 'Mine' }];
  const value = named(row(section(f, 'Text'), 'text/secondary'), 'Value 1');
  value.setRangeHyperlink(0, 3, { type: 'URL', value: 'https://example.com' });
  await run(f, TEXT);
  eq(await offered(), 0, 'clean/a section with a kept note isn\'t offered');
  const now = row(section(f, 'Text'), 'text/secondary');
  now.annotations = [];
  eq(await offered(), 0, 'clean/nor with the kept link alone');
  now._over.delete('annotations');
  named(now, 'Value 1').setRangeHyperlink(0, 3, null);
  eq(await offered(), 1, 'clean/and it is offered again once they are taken off, with no run between');
}

// -- what a row is told by -------------------------------------------------------------------------------------------------
{
  const h = wholeFile(read), { catalog } = await readCatalog(h.api.variables, h.api.getLocalTextStylesAsync), plan = planStyleGuide(catalog, null, {});
  const seen = plan.tables.flatMap((t) => t.rows.map((r) => `${t.key} ${r.variableId || r.name}`)), once = plan.tables.filter((t) => !t.columns && !t.overview).flatMap((t) => t.rows.map((r) => r.variableId || r.name));
  ok(seen.length > 300 && new Set(seen).size === seen.length, `moved/no section draws one token on two rows (${seen.length} rows)`);
  eq(once.filter((x, i) => once.indexOf(x) !== i), [], 'moved/and outside the Modes and Overview sheets no two sections share a token, so a row that changes section is told by it alone');
}

// -- added -----------------------------------------------------------------------------------------------------------------
// A layer with no words, put among a section's rows, on its stage or in a shape, and a note on a copy of its heading. Each is in
// the block a run draws again, so the section goes to Earlier docs whole, as one somebody typed on does.
{
  const aside = (f: File): Any[] => all(f, (n) => n.type === 'FRAME' && / \((edited|kept)\)$/.test(n.name)), frame = (f: File): Any => { const n = f.host.api.createFrame(); n.name = 'Mine'; return n; };
  const into = (f: File, box: Any): Any => { const n = frame(f); box.appendChild(n); return n; };
  const stageOf = (s: Any): Any => s.findAll((n: Any) => n.name === 'Stage')[0];
  const copied = (s: Any): Any => { const h = s.children[0].children[0], c = h.clone(); h.parent.insertChild(1, c); return c; };
  const added: [string, RegExp, string, (f: File, s: Any) => Any][] = [
    ['a shape among the rows', /color\/text\//, 'Text', (f, s) => into(f, s.children[0])], ['a shape between two rows', /color\/text\//, 'Text', (f, s) => { const n = frame(f); s.children[0].insertChild(3, n); return n; }],
    ['a shape on the stage', /\/radius\//, 'Radius', (f, s) => into(f, stageOf(s))], ['a shape in a sample', /\/radius\//, 'Radius', (f, s) => into(f, stageOf(s).children[0])],
    ['a note on a copied heading', /color\/text\//, 'Text', (_f, s) => { const c = copied(s); c.annotations = [{ label: 'Ask legal' }]; return c; }],
    ['a Dev Mode link on a copied heading', /color\/text\//, 'Text', (_f, s) => { const c = copied(s); c.addDevResourceAsync('https://example.com/heading'); return c; }],
  ];
  for (const [what, keep, title, add] of added) {
    const f = file(keep), o = { tables: [title] };
    await run(f, o);
    const s = section(f, title), mine = add(f, s), r = await run(f, o);
    ok(!mine.removed && aside(f).length === 1 && aside(f)[0].findOne((n: Any) => n === mine) === mine, `#7050 added/${what}: it is in Earlier docs with its section, which a run drew again (${aside(f).length} kept)`);
    ok(styleGuideSummary(r).lines.some((l) => /kept in Earlier docs/.test(l)) && section(f, title) === s && !s.findOne((n: Any) => n.name === 'Mine'), `#7050 added/${what}: the run says so, and the section in its place is Prism3's`);
    await run(f, o);
    eq(aside(f).length, 1, `#7050 added/${what}: the next run keeps no second copy`);
  }
  // Nobody's: a section as it was drawn, one whose copied heading nobody touched, and one drawn before shapes were counted.
  for (const title of ['Radius', 'Text']) for (const older of [false, true]) {
    const f = file(title === 'Text' ? /color\/text\// : /\/radius\//), o = { tables: [title] };
    await run(f, o);
    if (title === 'Text') copied(section(f, title));
    if (older) for (const b of section(f, title).children) { const k = 'prism3/prism3-style-guide-said'; b._data[k] = JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(b._data[k])).filter(([id]) => !id.endsWith(' holds')))); }
    await run(f, o);
    eq(aside(f).length, 0, `#7050 added/nothing of anybody's in ${title}${older ? ', drawn by an earlier build' : ''}: nothing is kept aside`);
  }
}

if (failed) { console.error(`${failed} of ${ran} FAILED`); process.exit(1); }
console.log(`all passed — ${ran} assertions executed`);
