/**
 * WORDS TYPED ON A STYLE GUIDE ROW ARE KEPT WHEN ITS SECTION IS DRAWN AGAIN (#6896), drawn by the real `runStyleGuide` into
 * `docs-shim.ts`.
 *
 *   npx tsx apps/plugin/test-style-guide-typed.ts
 *
 *   typed/…     on each text of a row, a shape's caption, a row somebody added, a head: the section is kept whole in Earlier docs,
 *               "(edited)", with the words, and a new one is drawn. The run says so. A later run makes no second copy.
 *   waits/…     on an old block that stays on its sheet until a note on it is written elsewhere, before the run and during it.
 *   carried/…   notes, links and a retyped heading are on the new section as before, and on the kept one.
 *   untouched/… a section nobody typed on leaves no copy, whatever moved: values, names, order, modes, a note, a color, a heading.
 *   earlier/…   one an earlier version drew, with no record of its words: no copy while it reads as drawn; else kept, "(kept)".
 *   refused/…   at any write Figma refuses, the typed words are still in the file, and the next run ends with one copy.
 *
 *   heading/…, sheet/…   words typed outside the rows (#7028): kept by every run and by Clean up, and listed in Docs.
 *
 * INDEPENDENCE (docs/34): what is typed and what should be kept are written here, and a row is found by its token's name. An
 * earlier version's file is made by taking off the record this version adds. MUTATIONS, each failing by name, are in the PR.
 */
import { guidesKept } from './src/guides-kept';
import { readFileSync } from 'node:fs';
import { wholeFile, type DocsHost } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { editedTables, removeRetiredTables, runStyleGuide, styleGuideSummary, untouchedTables, offTables, type StyleGuideRun } from './src/style-guide';
import { fingerprintOf } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 700)})`);

const read = (f: string): Any => JSON.parse(readFileSync(new URL(`../../packages/engine/out/figma/harbor/${f}`, import.meta.url), 'utf8'));
interface File { host: DocsHost; fc: Any; pages: Any[] }
const file = (keep: RegExp): File => {
  const host = wholeFile(read, ['light', 'dark']);
  host.vars.splice(0, host.vars.length, ...host.vars.filter((v) => keep.test(v.name) || /\/palette\/|color\/background\/primary$/.test(v.name)));
  const fc = host.page('↳ File Components');
  return { host, fc, pages: ['↳ Primitive tokens', '↳ Semantic tokens'].map((n) => host.page(n)) };
};
const run = (f: File, options: StyleGuideOptions, more: StyleGuideRun = {}): Promise<Any> => runStyleGuide(f.host.api, null, options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want, async () => undefined), brand: 'Harbor', ...more });
const all = (f: File, p: (n: Any) => boolean): Any[] => f.pages.flatMap((x) => x.findAll(p));
const named = (n: Any, name: string, nth = 0): Any => n.findAll((x: Any) => x.name === name)[nth];
const section = (f: File, title: string): Any => all(f, (n) => n.name === `Style guide — ${title}`)[0];
/** Every section kept aside, by its layer's name. */
const kept = (f: File): Any[] => all(f, (n) => n.type === 'FRAME' && / \((edited|kept)\)$/.test(n.name));
const row = (s: Any, tail: string): Any => s.findAll((n: Any) => n.type === 'INSTANCE' && n.name.endsWith(tail))[0];
const texts = (n: Any): string[] => n.findAll((t: Any) => t.type === 'TEXT').map((t: Any) => t.characters);
const variable = (f: File, tail: string): Any => f.host.vars.find((v) => v.name.endsWith(tail));
const toEnd = (f: File, tail: string): void => { const at = f.host.vars.findIndex((v) => v.name.endsWith(tail)); f.host.vars.push(...f.host.vars.splice(at, 1)); };
const recolor = (f: File, tail: string): void => { variable(f, tail).valuesByMode = { 'color:0': { r: 1, g: 0, b: 0, a: 1 }, 'color:1': { r: 0, g: 0, b: 1, a: 1 } }; };
/** As an earlier version left it: its rows' words aren't recorded. */
const age = (f: File): number => { let n = 0; for (const b of all(f, () => true)) for (const k of Object.keys(b._data)) if (k.endsWith('-said')) { delete b._data[k]; n++; } return n; };
const TEXT = { tables: ['Text'] }, COLOR = /color\/text\//, MINE = 'Ask legal first';
const LINE = /kept in Earlier docs/;
const lines = (r: Any): string[] => styleGuideSummary(r).lines.filter((l) => LINE.test(l));

// -- typed -----------------------------------------------------------------------------------------------------------------
const CHANGES: [string, (f: File) => void][] = [['nothing changed', () => undefined], ['its value changed', (f) => recolor(f, 'text/secondary')], ['its token went', (f) => { f.host.vars.splice(f.host.vars.indexOf(variable(f, 'text/secondary')), 1); }]];
for (const layer of ['Name', 'Value 1', 'From 1', 'Value 2']) for (const [what, change] of CHANGES) {
  const f = file(COLOR), is = `typed/${layer}, ${what}`;
  await run(f, TEXT);
  const s = section(f, 'Text'), old = row(s, 'text/secondary'), rows = texts(s).length;
  named(old, layer).characters = MINE;
  change(f);
  const r = await run(f, TEXT), now = section(f, 'Text'), [aside, ...more] = kept(f);
  ok(!!aside && !more.length && aside.name === 'Style guide — Text (edited)' && !old.removed && aside.findOne((n: Any) => n === old) === old && named(old, layer).characters === MINE, `#6896 ${is}: the words are in Earlier docs, on their own row, in "Style guide — Text (edited)" (${kept(f).map((k) => k.name).join(', ') || 'nothing kept'})`);
  ok(!!aside && aside.parent.parent.name === 'Earlier docs' && texts(aside).length === rows, `${is}: whole, its heading too`);
  ok(now === s && !texts(now).includes(MINE) && !texts(now).includes('') === !texts(aside ?? now).includes(''), `${is}: and the section in its place says Prism3's words`);
  eq(lines(r), ['1 table you changed by hand is kept in Earlier docs, at the bottom of the page: Style guide — Text (edited)'], `${is}: the run says so`);
  eq(guidesKept(r), 'Kept 1 table you changed: Style guide — Text (edited)', `#7203 ${is}: and names it for the finished row`);
  eq([lines(await run(f, TEXT)), kept(f).length], [[], 1], `${is}: the next run makes no second copy`);
}
{
  // One row's value typed on another, a sample's caption, a head, a row somebody added, and a text of their own.
  const typed: [string, RegExp, string, (s: Any, f: File) => Any][] = [
    ['another row\'s value', COLOR, 'Text', (s) => { const t = named(row(s, 'text/secondary'), 'Value 1'); t.characters = named(row(s, 'text/primary'), 'Value 1').characters; return t; }],
    ['nothing at all', COLOR, 'Text', (s) => { const t = named(row(s, 'text/secondary'), 'Value 1'); t.characters = ''; return t; }],
    ['a caption', /\/radius\//, 'Radius', (s) => { const t = named(s, 'Caption'); t.characters = MINE; return t; }],
    ['a head', COLOR, 'Text', (s) => { const t = named(s.children[0].children[1], 'Value 1'); t.characters = MINE; return t; }],
    ['a copied row', COLOR, 'Text', (s) => { const o = row(s, 'text/secondary'), c = o.mainComponent.createInstance(); c.name = o.name; o.parent.insertChild(4, c); const t = named(c, 'Name'); t.characters = MINE; return t; }],
    ['a copy of the heading', COLOR, 'Text', (s) => { const o = s.children[0].children[0], c = o.clone(); o.parent.insertChild(1, c); const t = named(c, 'Title'); t.characters = MINE; return t; }],
    ['a heading with a copy of it above', COLOR, 'Text', (s) => { const o = s.children[0].children[0]; o.parent.insertChild(0, o.clone()); const t = named(o, 'Title'); t.characters = MINE; return t; }],
    ['a text of their own', COLOR, 'Text', (s, f) => { const t = f.host.api.createText(); t.characters = MINE; s.children[0].appendChild(t); return t; }],
  ];
  {
    const f = file(COLOR);
    await run(f, TEXT);
    for (const n of [1, 2]) { const o = section(f, 'Text').children[0].children[0]; o.parent.insertChild(n, o.clone()); }
    await run(f, TEXT);
    eq([kept(f).length, section(f, 'Text').findAll((n: Any) => n.name === 'Title').length], [0, 1], '#7028 typed/two copies of the heading nobody typed on: nothing is kept aside, and one heading is left');
  }
  for (const [what, keep, title, type] of typed) {
    const f = file(keep), o = { tables: [title] };
    await run(f, o);
    const t = type(section(f, title), f), words = t.characters;
    await run(f, o);
    ok(kept(f).length === 1 && !t.removed && t.characters === words && kept(f)[0].findOne((n: Any) => n === t) === t, `#6896 typed/${what}: kept in Earlier docs (${kept(f).length} kept)`);
  }
}
{
  // A group that goes, its heading retyped: no new block takes the words.
  const f = file(/color\/interactive\//), o = { tables: ['Interactive'] };
  await run(f, o);
  const title = named(section(f, 'Interactive').children.find((b: Any) => /neutral/i.test(b.name)).children[0], 'Title');
  title.characters = MINE;
  f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !/color\/interactive\/neutral\//.test(v.name)));
  await run(f, o);
  ok(kept(f).length === 1 && !title.removed && kept(f)[0].findOne((n: Any) => n === title) === title, '#6896 typed/the heading of a group that goes: kept in Earlier docs');
}
{
  // Two sections, one typed on: the other leaves nothing. Typed again on the new one: a second copy, beside the first.
  const f = file(/color\/(text|icon)\//), o = { tables: ['Text', 'Icon'] };
  await run(f, o);
  named(row(section(f, 'Text'), 'text/secondary'), 'Value 1').characters = MINE;
  await run(f, o);
  named(row(section(f, 'Text'), 'text/secondary'), 'Value 1').characters = 'Another word';
  await run(f, o);
  eq([kept(f).map((k) => k.name), kept(f).map((k) => [MINE, 'Another word'].filter((w) => texts(k).includes(w)))], [['Style guide — Text (edited)', 'Style guide — Text (edited)'], [[MINE], ['Another word']]], 'typed/twice, on one of two sections: a copy for each time, none for the other');
  ok(kept(f)[0].parent === kept(f)[1].parent && all(f, (n) => n.name === 'Earlier docs').length === 1, 'typed/twice: both in the one Earlier docs');
  eq([(await editedTables(f.pages, async () => undefined)).map((e) => [e.name, e.aside ?? false]), (await untouchedTables(f.pages)).map((e) => e.name)], [[['Style guide — Text (edited)', true], ['Style guide — Text (edited)', true]], ['Style guide — Text', 'Style guide — Icon']], 'typed/Docs lists the kept ones as set aside, and the new ones as untouched');
}
{
  // Typed while the new rows are drawn.
  const f = file(COLOR);
  await run(f, TEXT);
  const t = named(row(section(f, 'Text'), 'text/secondary'), 'Value 1');
  let waits = 0;
  await run(f, TEXT, { yieldTo: async () => { if (++waits === 1) t.characters = MINE; } });
  ok(waits > 0 && !t.removed && t.characters === MINE && kept(f).length === 1, '#6896 typed/while the section is being drawn: kept in Earlier docs');
}

{
  // Two rows with notes swap sections, so the first section's old block stays on the sheet until the second is drawn.
  const o = { tables: ['Text', 'Icon'] };
  const start = async (): Promise<{ f: File; t: Any; block: Any }> => {
    const f = file(/color\/(text|icon)\//);
    await run(f, o);
    for (const s of ['Text', 'Icon']) row(section(f, s), 'secondary').annotations = [{ label: `On ${s}` }];
    const [a, b] = ['text/secondary', 'icon/secondary'].map((x) => variable(f, x));
    a.name = a.name.replace('/text/', '/icon/'); b.name = b.name.replace('/icon/', '/text/');
    const t = named(row(section(f, 'Text'), 'text/primary'), 'Value 1');
    return { f, t, block: section(f, 'Text').children[0] };
  };
  const right = (f: File, t: Any, block: Any): unknown[] => [!t.removed && t.characters, kept(f).map((k) => k.name), kept(f).some((k) => k.children.includes(block)), block.removed ? 0 : block.findAll((n: Any) => n.name === 'Title').length, section(f, 'Text').children.length];
  const RIGHT = [MINE, ['Style guide — Text (edited)'], true, 1, 1], SAYS = ['1 table you changed by hand is kept in Earlier docs, at the bottom of the page: Style guide — Text (edited)'];
  {
    const { f, t, block } = await start();
    t.characters = MINE;
    const r = await run(f, o);
    eq([right(f, t, block), lines(r)], [RIGHT, SAYS], '#6896 waits/typed before the run, on a block whose note waits: whole in Earlier docs, and it stays there');
  }
  // How many yields there are while the old block waits beside the new one, then a run typed on at each.
  const waitsIn = async (at: number): Promise<{ n: number; got: unknown[]; said: string[]; next: unknown[] }> => {
    const { f, t, block } = await start();
    let n = 0;
    const r = await run(f, o, { yieldTo: async () => { const on = section(f, 'Text').children.filter((b: Any) => b.visible); if (on.length > 1 && on.includes(block) && ++n === at) t.characters = MINE; } });
    const got = right(f, t, block), said = lines(r);
    const again = lines(await run(f, o));
    return { n, got, said, next: [again, kept(f).length] };
  };
  const { n, got: none } = await waitsIn(-1);
  ok(n > 1 && JSON.stringify(none.slice(0, 2)) === '[false,[]]', `waits/nobody types: the old block goes, with no copy (${n} yields while it waits)`);
  for (let at = 1; at <= n; at++) {
    const x = await waitsIn(at);
    eq([x.got, x.said], [RIGHT, SAYS], `#6896 waits/typed at yield ${at} of ${n} while its note waits: whole in Earlier docs, and the run says so`);
    eq(x.next, [[], 1], `waits/typed at yield ${at}: the next run makes no second copy`);
  }
}

// -- carried ---------------------------------------------------------------------------------------------------------------
{
  const f = file(COLOR);
  await run(f, TEXT);
  const old = row(section(f, 'Text'), 'text/secondary'), gone = row(section(f, 'Text'), 'text/brand');
  named(old, 'Value 1').characters = MINE;
  old.annotations = [{ label: 'A note' }];
  gone.annotations = [{ label: 'On a row that goes' }];
  named(section(f, 'Text').children[0].children[0], 'Title').characters = 'Our text';
  f.host.vars.splice(f.host.vars.indexOf(variable(f, 'text/brand')), 1);
  const r = await run(f, TEXT), now = section(f, 'Text'), note = (n: Any): string[] => (n._own._notes ?? []).map((x: Any) => x.label ?? x.labelMarkdown);
  eq([note(row(now, 'text/secondary')), note(old)], [['A note'], ['A note']], 'carried/a note is on the new row, and still on the kept one');
  eq([named(now.children[0].children[0], 'Title').characters, texts(kept(f)[0]).includes('Our text')], ['Our text', true], 'carried/a retyped heading is on the new section, and on the kept one');
  eq([r.notKept, note(gone)], [undefined, ['On a row that goes']], 'carried/a note whose row is gone is on the kept one, so it isn\'t named as lost');
  await run(f, TEXT);
  eq([named(section(f, 'Text').children[0].children[0], 'Title').characters, kept(f).length], ['Our text', 1], 'carried/and a run later the heading still says so');
}

// -- untouched -------------------------------------------------------------------------------------------------------------
{
  const f = file(/color\/(text|interactive)\/|\/radius\/|\/space\//), o = { types: ['color', 'dimension'] };
  await run(f, o);
  const color = f.host.cols.find((c) => c.name === 'color')!, sections = (): number => all(f, (n) => /^Style guide — /.test(n.name) && n.type === 'FRAME').length;
  const had = sections();
  const steps: [string, () => void][] = [
    ['nothing', () => undefined],
    ['a value', () => recolor(f, 'text/secondary')],
    ['a name', () => { variable(f, 'text/secondary').name = 'hds/color/text/quiet'; }],
    ['the order', () => { toEnd(f, 'text/primary'); toEnd(f, '/radius/md'); }],
    ['a token gone', () => { f.host.vars.splice(f.host.vars.indexOf(variable(f, 'text/brand')), 1); }],
    ['a mode renamed', () => { color.modes[1].name = 'night'; }],
    ['a mode gone', () => { color.modes.pop(); }],
    ['a note', () => { row(section(f, 'Text'), 'text/quiet').annotations = [{ label: 'A note' }]; }],
    ['a color', () => { row(section(f, 'Text'), 'text/quiet').fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }]; }],
    ['a row copied as it is', () => { const x = row(section(f, 'Text'), 'text/quiet'), c = x.mainComponent.createInstance(); c.name = x.name; const say = (n: Any): Any[] => n.findAll((t: Any) => t.type === 'TEXT'); say(x).forEach((t, i) => { say(c)[i].characters = t.characters; }); x.parent.insertChild(3, c); }],
    ['a row deleted', () => { row(section(f, 'Text'), 'text/quiet').remove(); }],
    ['a heading retyped', () => { named(section(f, 'Text').children[0].children[0], 'Title').characters = 'Our text'; }],
  ];
  ok(had > 3, `untouched/there are sections to draw again (${had})`);
  for (const [what, change] of steps) {
    change();
    const r = await run(f, o);
    eq([kept(f).map((k) => k.name), lines(r)], [[], []], `#6896 untouched/${what}: no copy in Earlier docs`);
  }
  ok(!all(f, (n) => n.name === 'Earlier docs').length, 'untouched/and no Earlier docs frame at all, twelve runs on');
}

// -- drawn by an earlier version -------------------------------------------------------------------------------------------
{
  const f = file(COLOR);
  await run(f, TEXT);
  ok(age(f) > 0, 'earlier/the record is there to take off');
  recolor(f, 'text/secondary');
  eq([lines(await run(f, TEXT)), kept(f).length], [[], 0], '#6896 earlier/nobody touched it: drawn in place, no copy');

  // Every kind of section, with values moved: colors, palettes, sizes, styles, motion and the Overview.
  const e = file(/./);
  const first = await run(e, {});
  age(e);
  recolor(e, 'text/secondary');
  for (const v of e.host.vars.filter((x) => /\/(radius|space)\//.test(x.name) && x.resolvedType === 'FLOAT')) v.valuesByMode = Object.fromEntries(Object.entries(v.valuesByMode).map(([k, x]) => [k, typeof x === 'number' ? x + 1 : x]));
  const again = await run(e, {});
  eq([first.tables.length > 20, kept(e).map((k) => k.name), lines(again)], [true, [], []], `#6896 earlier/none of ${first.tables.length} sections of every kind leaves a copy`);

  const g = file(COLOR);
  await run(g, TEXT);
  age(g);
  const t = named(row(section(g, 'Text'), 'text/secondary'), 'Value 1');
  t.characters = MINE;
  const r = await run(g, TEXT);
  eq([kept(g).map((k) => k.name), !t.removed && t.characters], [['Style guide — Text (kept)'], MINE], '#6896 earlier/typed on: kept, by a name that doesn\'t say who changed it');
  eq(lines(r), ['1 table drawn by an earlier version is kept in Earlier docs, at the bottom of the page, because Prism3 can’t tell whether anybody typed on it: Style guide — Text (kept)'], 'earlier/typed on: the run says why');
  eq([lines(await run(g, TEXT)), kept(g).length], [[], 1], 'earlier/and only once: the new section has its record');

  // No print either: nothing can say what it held.
  const h = file(COLOR);
  await run(h, TEXT);
  age(h);
  for (const k of Object.keys(section(h, 'Text')._data)) if (k.endsWith('style-guide-print')) delete section(h, 'Text')._data[k];
  await run(h, TEXT);
  eq(kept(h).map((k) => k.name), ['Style guide — Text (kept)'], 'earlier/with no record of what it held: kept');

  // Typed while it is drawn again: its whole print was read before.
  const i = file(COLOR);
  await run(i, TEXT);
  age(i);
  const late = named(row(section(i, 'Text'), 'text/secondary'), 'Value 1');
  let waits = 0;
  await run(i, TEXT, { yieldTo: async () => { if (++waits === 1) late.characters = MINE; } });
  eq([waits > 0, late.removed ? '' : late.characters, kept(i).map((k) => k.name)], [true, MINE, ['Style guide — Text (edited)']], 'earlier/typed while it is drawn again: kept');
}

// -- refused ---------------------------------------------------------------------------------------------------------------
{
  const start = async (): Promise<{ f: File; t: Any }> => { const f = file(/color\/text\/(primary|secondary)$/); await run(f, TEXT); const t = named(row(section(f, 'Text'), 'text/secondary'), 'Value 1'); t.characters = MINE; return { f, t }; };
  const refuseAt = (f: File, at: number): { n(): number; stop(): void } => {
    let n = 0, w = f.host.writes;
    Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
    return { n: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
  };
  const whole = await start(), counted = refuseAt(whole.f, -1);
  await run(whole.f, TEXT);
  const writes = counted.n();
  counted.stop();
  const lost: number[] = [], wrong: string[] = [];
  let left = 0;
  for (let at = 1; at <= writes; at++) {
    const { f, t } = await start(), r = refuseAt(f, at);
    await run(f, TEXT).catch(() => null);
    r.stop();
    if (t.removed || t.characters !== MINE) lost.push(at);
    if (!kept(f).length) left++;
    await run(f, TEXT);
    if (t.removed || kept(f).filter((k) => texts(k).includes(MINE)).length !== 1 || texts(section(f, 'Text')).includes(MINE) || kept(f).length !== 1) wrong.push(`${at}:${kept(f).length}`);
  }
  ok(writes > 20 && left > writes / 4 && !lost.length, `#6896 refused/at any of ${writes} writes the typed words are still in the file (${left} left them in place; lost at: ${lost.slice(0, 9).join(', ') || 'none'})`);
  ok(!wrong.length, `refused/and the next run ends with one copy (not at: ${wrong.slice(0, 9).join(', ') || 'none'})`);
}

// -- on the sheet (#7028) ---------------------------------------------------------------------------------------------------
// Words outside a section's rows: over its heading or beside its blocks, on the sheet's header or its notes, or the card. (mutations:
// `touchedOf` not asking `holdsTheirs` → `heading/`, and not the layers beside its blocks → `beside/`; `wroteOn` not asked → `sheet/`; the header left out of it → `sheet/the title`)
{
  const lists = async (f: File): Promise<string[]> => (await editedTables(f.pages, async () => undefined)).map((e) => e.name);
  const sheet = (f: File, title: string): Any => all(f, (n) => n.type === 'FRAME' && n.name === `Style guide — ${title}` && n.children.some((k: Any) => k.name === 'Body'))[0];
  const gone = (f: File, tail: RegExp): void => { f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !tail.test(v.name))); };
  const BOTH = /color\/(text|icon)\//;
  // The heading moves to the new rows with its words, and the section still reads as theirs after: no later run or Clean up takes it.
  const own = (f: File, box: Any): Any => { const t = f.host.api.createText(); t.name = 'Description'; box.appendChild(t); return t; };
  const held: [string, (f: File, s: Any) => Any][] = [
    ...['Title', 'Description'].map((layer): [string, (f: File, s: Any) => Any] => [`heading/${layer}`, (_f, s) => named(s.children[0].children[0], layer)]),
    ['beside/a text of their own', (f, s) => own(f, s)],
    ['beside/a text in a frame of theirs', (f, s) => { const box = f.host.api.createFrame(); s.insertChild(0, box); return own(f, box); }],
  ];
  for (const [at, pick] of held) {
    const after: [string, (f: File) => Promise<string[]>][] = [
      ['its tokens go', async (f) => { gone(f, BOTH); return (await run(f, {})).deleted; }],
      ['Clean up under None', async (f) => { const ids = all(f, (n) => !!n._data?.['prism3/prism3-style-guide']).map((n) => String(n.id)); return (await removeRetiredTables(f.host.api, null, ids, ids)).removed; }],
    ];
    for (const [what, act] of after) {
      const f = file(BOTH);
      await run(f, {});
      const t = pick(f, section(f, 'Text'));
      t.characters = MINE;
      await run(f, {});
      eq(await lists(f), ['Style guide — Text'], `#7028 ${at}, after a run: Docs lists its section`);
      const took = await act(f);
      ok(!t.removed && texts(section(f, 'Text')).includes(MINE) && !took.includes('Style guide — Text') && took.includes('Style guide — Icon'), `#7028 ${at}, a run, then ${what}: the section stays, and one nobody typed on goes (${took.join(', ')})`);
    }
  }
  // Clean up under None lists only what nobody touched, so a section typed on since stays, though its tokens are gone. One a
  // person picked by name from a run's own offer goes.
  for (const [picked, goes] of [[false, ['Style guide — Icon']], [true, ['Style guide — Icon', 'Style guide — Text']]] as const) {
    const f = file(BOTH);
    await run(f, {});
    gone(f, BOTH);
    const ids = (await untouchedTables(f.pages)).map((t) => t.id);
    named(section(f, 'Text').children[0].children[0], 'Title').characters = MINE;
    const took = (await removeRetiredTables(f.host.api, null, ids, picked ? [] : ids)).removed.filter((n) => / (Text|Icon)$/.test(n)).sort();
    eq(took, goes, `#7028 listed/${picked ? 'picked by name' : 'as untouched'}, then typed on: ${picked ? 'both sections go' : 'only the other section goes'}`);
  }
  const places: [string, string, (f: File) => Any][] = [
    ['the title', 'Style guide — Color', (f) => named(sheet(f, 'Color').children[0], 'Title')], ['the line under it', 'Style guide — Color', (f) => named(sheet(f, 'Color').children[0], 'Description')],
    ['a tab', 'Style guide — Color', (f) => named(sheet(f, 'Color').children[0], 'Tab 1 name')], ['a note', 'Style guide — Color', (f) => named(named(sheet(f, 'Color'), 'Notes').children[1], 'Description')],
    ['a text of their own in the notes', 'Style guide — Color', (f) => own(f, named(sheet(f, 'Color'), 'Notes'))], ['the card', 'How to read these', (f) => named(all(f, (n) => n.name === 'How to read these' && n.type === 'FRAME')[0], 'Description')],
  ];
  for (const [what, name, at] of places) {
    const f = file(BOTH);
    await run(f, {});
    const t = at(f);
    t.characters = MINE;
    const was = await lists(f);
    await run(f, {}, { brand: 'Another brand' });
    eq([was, await lists(f), t.removed ?? false, t.characters], [[name], [name], false, MINE], `#7028 sheet/${what}: Docs lists it, and a run keeps the words and goes on listing it`);
  }
  // Every sheet of a whole file, untouched, after a first run and after one that refreshes its words.
  const host = wholeFile(read, ['light', 'dark']), fc = host.page('↳ File Components'), f: File = { host, fc, pages: ['↳ Primitive tokens', '↳ Semantic tokens', '↳ Grids & layouts'].map((n) => host.page(n)) };
  await run(f, {});
  const first = await lists(f);
  await run(f, {}, { brand: 'Another brand' });
  eq([all(f, (n) => n.name === 'Notes').length > 8, first, await lists(f)], [true, [], []], '#7028 untouched/a whole file: nothing is listed, before or after its words change');
}

// -- how it looks (#5961, #7045) --------------------------------------------------------------------------------------------
// What a run keeps of a section, its own frame and its heading, changed in looks alone. (mutations: `touchedOf` not asking
// `relooked` → `looks/`; the look taken again after a run → `looks/`; `arranged` off → `arranged/`; an earlier build's section
// taken as it is → `looks before/`)
{
  const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const offered = async (f: File): Promise<boolean> => (await untouchedTables(f.pages)).some((t) => t.name === 'Style guide — Text');
  const heading = (s: Any): Any => s.children[0].children[0];
  const looks: [string, (s: Any) => Any, string, unknown][] = [
    ['the section filled', (s) => s, 'fills', RED], ['the section outlined', (s) => s, 'strokes', RED], ['the section faded', (s) => s, 'opacity', 0.5], ['the section hidden', (s) => s, 'visible', false],
    ['the section clipping', (s) => s, 'clipsContent', true], ['the section aligned', (s) => s, 'counterAxisAlignItems', 'CENTER'],
    ['the heading faded', heading, 'opacity', 0.5], ['the heading hidden', heading, 'visible', false], ['the title recolored', (s) => named(heading(s), 'Title'), 'fills', RED], ['the title resized', (s) => named(heading(s), 'Title'), 'fontSize', 33],
    ['the title in capitals', (s) => named(heading(s), 'Title'), 'textCase', 'UPPER'], ['the title aligned', (s) => named(heading(s), 'Title'), 'textAlignHorizontal', 'RIGHT'],
  ];
  for (const [what, at, field, to] of looks) {
    const f = file(COLOR);
    await run(f, TEXT);
    const n = at(section(f, 'Text')), was = n[field], seen = [await offered(f)];
    n[field] = to;
    seen.push(await offered(f));
    for (let i = 0; i < 2; i++) { await run(f, TEXT); seen.push(await offered(f)); }
    ok(!n.removed && JSON.stringify(n[field]) === JSON.stringify(to), `#5961 looks/${what}: a run keeps it`);
    eq(seen, [true, false, false, false], `#5961 looks/${what}: the section is somebody's, before a run and after one and two`);
    if (at(section(f, 'Text')) === section(f, 'Text')) { n[field] = was; await run(f, TEXT); ok(await offered(f), `#5961 looks/${what}: and is Prism3's again after a run, once it is put back`); }
    n[field] = to;
    f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !COLOR.test(v.name)));
    const r = await run(f, {});
    ok(!n.removed && !r.deleted.includes('Style guide — Text') && r.kept.some((k: Any) => k.name === 'Style guide — Text' && k.reason === 'edited'), `#7045 looks/${what}: with its tokens gone, two runs later, the section stays, and the run says it was edited (${JSON.stringify([r.deleted, r.kept])})`);
  }
  // The rows' own frame, which a run draws again.
  for (const [field, to] of [['clipsContent', true], ['primaryAxisAlignItems', 'CENTER'], ['counterAxisAlignItems', 'CENTER']] as const) {
    const f = file(COLOR);
    await run(f, TEXT);
    section(f, 'Text').children[0][field] = to;
    ok(!await offered(f), `#5961 arranged/${field} on the rows' frame: the section reads as edited`);
  }
  // A section an earlier build drew: no record of its look, and a print without the arrangement.
  const older = async (f: File, edit: (s: Any) => void): Promise<Any> => {
    const s = section(f, 'Text');
    for (const n of all(f, () => true)) delete n._data['prism3/prism3-style-guide-looked'];
    s.setSharedPluginData('prism3', 'prism3-style-guide-print', `3:${await fingerprintOf(s, { bindings: true, overrides: true, measured: true, instances: true })}`);
    edit(s);
    return s;
  };
  for (const [what, edit, theirs] of [
    ['untouched', () => undefined, false], ['a row recolored', (s: Any) => { named(row(s, 'text/secondary'), 'Mark').fills = RED; }, false],
    ['the section filled', (s: Any) => { s.fills = RED; }, true], ['the title recolored', (s: Any) => { named(heading(s), 'Title').fills = RED; }, true],
  ] as [string, (s: Any) => void, boolean][]) {
    const f = file(COLOR);
    await run(f, TEXT);
    await older(f, edit);
    const before = await offered(f);
    await run(f, TEXT);
    eq([before, await offered(f)], [what === 'untouched', !theirs], `#5961 looks before/${what}: read as it was drawn, and after a run it is ${theirs ? 'still somebody\'s' : 'Prism3\'s, since the run drew the rest again'}`);
  }
  // Words Prism3 changes in a heading, and a brand whose values move, are nobody's edit.
  const f = file(COLOR);
  await run(f, TEXT);
  recolor(f, 'text/secondary');
  await run(f, TEXT, { brand: 'Another brand' });
  ok(await offered(f), '#5961 looks/untouched: a new brand and new values leave the section Prism3\'s');
}
{
  // Q-HE7 A: Clean up under None lists each drawn table, and says which may be somebody's. (mutation: `why` dropped → `off/`)
  const f = file(/color\/(text|icon|border)\//);
  await run(f, {});
  const at = (t: string): Any => section(f, t);
  at('Text').children[0].children[3].annotations = [{ label: 'Ask legal' }];
  at('Icon').setSharedPluginData('prism3', 'prism3-style-guide-print', '');
  const list = async (): Promise<unknown> => (await offTables(f.pages)).filter((t) => / (Text|Icon|Border)$/.test(t.name)).map((t) => [t.name.slice(14), t.why ?? null]);
  eq(await list(), [['Text', 'edited'], ['Border', null], ['Icon', 'unchecked']], 'Q-HE7 off/an annotated table is listed as edited, and one with no record as not checked');
  const ids = ['Text', 'Icon', 'Border'].map((t) => String(at(t).id));
  const kept = await removeRetiredTables(f.host.api, null, ids, ids, true);
  eq([kept.removed, kept.left], [['Style guide — Border'], ids.slice(0, 2)], 'Q-HE7 off/one listed as nobody\'s goes only while it is');
  eq((await removeRetiredTables(f.host.api, null, ids.slice(0, 1))).removed, [], 'Q-HE7 off/with style guides kept, one the file still draws stays, ticked or not');
  eq((await removeRetiredTables(f.host.api, null, ids.slice(0, 1), [], true)).removed, ['Style guide — Text'], 'Q-HE7 off/one a person ticked goes, edited or not');
}

if (failed) { console.error(`${failed} of ${ran} FAILED`); process.exit(1); }
console.log(`all passed — ${ran} assertions executed`);
