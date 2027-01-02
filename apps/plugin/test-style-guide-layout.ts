/**
 * A STYLE GUIDE LAID OUT BY THE BUILD BEFORE (#3928, owner decision Q-VB3 B), drawn by the real `runStyleGuide` into
 * `docs-shim.ts` and put back by hand to the side column, the 2200 width and the parts an earlier build left.
 *
 *   npx tsx apps/plugin/test-style-guide-layout.ts
 *
 *   · one update lays every sheet out: two notes under its header, no side column, 1720 wide, the card first on the page;
 *   · what a person wrote, changed or put beside a sheet stays, and a section they changed isn't drawn over;
 *   · stopped, closed at any wait or refused at any write, what is left is due and the next run finishes it;
 *   · each thing a person can change on a side text or on the column keeps it, one at a time.
 *
 * The side column's words and every width are typed here (docs/34). MUTATIONS, each proven red by name and restored: in the PR.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brandTheme, parseDesignMd, resolveAllModes } from '@prism3/engine';
import { type DocsHost, brandFile } from './docs-shim';
import { ensureDocsParts } from './src/docs-parts';
import { behindSections, catalogFor, readCatalog, runStyleGuide, styleGuideSummary, type StyleGuideRun } from './src/style-guide';
import type { StyleGuideOptions } from './src/messages';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), '../../packages/engine');
let ran = 0, failed = 0;
const ok = (c: boolean, what: string): void => { ran++; if (!c) { failed++; console.error(`✗ ${what}`); } };
const eq = (a: unknown, b: unknown, what: string): void => ok(JSON.stringify(a) === JSON.stringify(b), `${what} (got ${JSON.stringify(a)?.slice(0, 600)})`);

const FC = '↳ File Components', PRIM = '↳ Primitive tokens', SEM = '↳ Semantic tokens';
const contracts = new Map<string, Any>();
const contractOf = (b: string): Any => {
  if (!contracts.has(b)) contracts.set(b, resolveAllModes(brandTheme(parseDesignMd(readFileSync(join(ENGINE, 'examples', `${b}.design.md`), 'utf8')).input)));
  return contracts.get(b);
};
interface File { host: DocsHost; fc: Any; sem: Any; brand: string }
const file = (brand = 'harbor', modes?: string[]): File => {
  const host = brandFile((f) => JSON.parse(readFileSync(join(ENGINE, 'out/figma', brand, f), 'utf8')), modes);
  const [fc, , sem] = [FC, PRIM, SEM].map((n) => host.page(n));
  // The header Set up file builds, which Earlier docs' title is an instance of.
  host.loaded.add('Inter|Regular');
  const h = host.api.createComponent(), t = host.api.createText();
  h.name = 'Size=Large'; t.name = 'Title'; h.appendChild(t);
  host.api.combineAsVariants([h], fc).name = '_Section-header';
  return { host, fc, sem, brand };
};
const run = (f: File, options: StyleGuideOptions = {}, more: StyleGuideRun = {}) =>
  runStyleGuide(f.host.api, contractOf(f.brand), options, { yieldTo: async () => undefined, parts: (want) => ensureDocsParts(f.host.api, f.fc, want), brand: 'Harbor', ...more });
const named = (p: Any, name: string): Any => p.findOne((n: Any) => n.name === name);
/** The sheets on a page, without the card before them. */
const CARD = 'How to read these';
const sheetsIn = (p: Any): Any[] => p.children.filter((n: Any) => n.name !== CARD);
const titlesIn = (n: Any): string[] => n.children.map((k: Any) => words(k)[0]);
const words = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT' && x.name !== 'Mark').map((x: Any) => x.characters);
const data = (n: Any, k: string): string => n.getSharedPluginData('prism3', k);
const due = async (f: File): Promise<string[]> => {
  const { catalog } = await readCatalog(f.host.api.variables);
  return catalogFor(catalog, contractOf(f.brand), true, f.host.pages, await behindSections(f.host.pages)).tables.filter((t) => t.drawn === 'changed').map((t) => t.title);
};
const setWord = (i: Any, name: string, v: string): void => i.setProperties({ [Object.keys(i.componentProperties).find((k) => k.startsWith(`${name}#`))!]: v });
/** Everything on a page a person can see, as one string: what "nothing else changed" is read from. */
const print = (n: Any): string => JSON.stringify([n.type, n.name, n.visible, n.characters, n.x, n.y, n.fills, n.strokes, (n.children ?? []).map(print)]);

// -- a file laid out by the build before #3928 -----------------------------------------------------------------------------
/** The side column's texts as that build wrote them, typed here. */
const SIDE = [['How to read it', 'The swatch shows how the color is used.'], ['Names', 'The full path is in each section’s first line. Rows show the end of it.']];
const part = (n: Any, k: string, v: string): void => n.setSharedPluginData('prism3', `prism3-style-guide-${k}`, v);
const inPart = (n: Any, k: string): Any => n.findOne((x: Any) => data(x, 'prism3-style-guide-part') === k);
/** The page as that build left it: 2200 wide with a column in the body, the parts at that width, and no notes or card. */
const former = (f: File): void => {
  named(f.sem, CARD)?.remove();
  const at = (n: string): Any => f.fc.children.find((c: Any) => c.name === n), text = at('_Docs-text');
  for (const [c, w] of [[at('_Docs-header'), 2200], [text, 400]]) { c.resize(w, 100); for (const k of c.children) { k.layoutSizingHorizontal = 'FIXED'; k.resize(w, 50); } }
  for (const c of f.fc.children) c.setSharedPluginData?.('prism3', 'partSettings', '');   // that build kept no record of what it set (#7109)
  const head = named(at('_Docs-header'), 'Head'), title = named(head, 'Title'), tabs = named(head, 'Tabs');
  title.layoutSizingHorizontal = 'FIXED'; title.resize(2040, 80); tabs.layoutSizingHorizontal = 'HUG'; tabs.layoutWrap = 'NO_WRAP';
  for (const [i, s] of sheetsIn(f.sem).sort((a: Any, b: Any) => a.x - b.x).entries()) {
    named(s, 'Notes').remove();
    const body = named(s, 'Body'), column = f.host.api.createFrame();
    column.name = 'Text'; column.fills = []; column.layoutMode = 'VERTICAL'; column.itemSpacing = 48; column.resize(400, 300); part(column, 'part', 'column'); part(column, 'words', SIDE.map(([t]) => t).join('|'));
    for (const [Title, Description] of SIDE) { const t = text.createInstance(); part(t, 'part', 'text'); setWord(t, 'Title', Title); setWord(t, 'Description', Description); part(t, 'words', JSON.stringify({ Title, Description })); column.appendChild(t); }
    body.insertChild(0, column); body.resize(2200, 900); s.resize(2200, 1200); s.children[0].layoutSizingHorizontal = 'FIXED';
    part(s, 'look', 'sheet'); part(s, 'card', '');
    s.x = i * 2400; part(s, 'group-at', `${s.x},${s.y}`);
  }
};
const TWO = { tables: ['Background', 'Text', 'Interactive'] };
const old = async (): Promise<File> => { const f = file(); await run(f, TWO); former(f); return f; };
/** Every sheet laid out once, whole, with the card before them. */
const laidOut = (f: File): boolean => {
  const ss = sheetsIn(f.sem).sort((a: Any, b: Any) => a.x - b.x), card = named(f.sem, CARD);
  return ss.length === 2 && f.sem.children.length === 3 && ss.every((s: Any, i: number) => s.width === 1720 && named(s, 'Body').width === 1720 && s.x === 760 + i * 1920 && JSON.stringify(titlesIn(named(s, 'Notes'))) === '["How to choose","Watch for"]' && !inPart(s, 'column') && s.children[0].layoutSizingHorizontal === 'FILL')
    && card.x === 0 && titlesIn(card).length === 6;
};
{
  const f = await old(), rows = (): string => JSON.stringify(f.sem.findAll((n: Any) => data(n, 'prism3-style-guide') !== '').map((n: Any) => [n.id, n.name, print(n.children)]));
  const was = rows();
  eq(await due(f), ['Background', 'Interactive'], '#3928: a sheet laid out the way before has one section due');
  await run(f, { tables: await due(f) });
  ok(laidOut(f), '#3928: one update takes the column away, puts the two notes on each sheet and the card before them, and closes the row up');
  eq(await due(f), [], '#3928: nothing is due after it');
  ok(rows() === was, '#3928: the sections read as they did, each at its own width');
  const [header, text] = ['_Docs-header', '_Docs-text'].map((n) => f.fc.children.find((c: Any) => c.name === n));
  eq([header.width, header.children.map((k: Any) => k.layoutSizingHorizontal), named(header, 'Title').layoutSizingHorizontal, named(header, 'Tabs').layoutWrap, named(header, 'Description').layoutSizingHorizontal === 'FILL', text.children.map((k: Any) => k.layoutSizingHorizontal)],
    [2200, ['FILL', 'FILL'], 'FILL', 'WRAP', false, ['FILL', 'FILL']], '#3928: the parts the file has are kept, and follow the width they are put at');
  const settled = print(f.sem);
  await run(f, TWO);
  ok(print(f.sem) === settled, '#3928: a second run changes nothing');
  named(f.sem, CARD).remove();
  await run(f, TWO);
  ok(!named(f.sem, CARD), '#3928: a card a designer deleted stays deleted');
}
{
  // What a person wrote or changed beside a sheet, and a section they changed.
  const f = await old(), [color, inter] = sheetsIn(f.sem).sort((a: Any, b: Any) => a.x - b.x), column = named(color, 'Text');
  const mine = f.host.api.createText(); mine.name = 'My note'; column.appendChild(mine);
  setWord(column.children[1], 'Description', 'Ask the brand team.');
  const noted = named(inter, 'Text').children[0]; noted.annotations = [{ label: 'Check with legal' }];
  named(named(f.sem, 'Style guide — Background').children[0].children[2], 'Mark').fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const edited = print(named(f.sem, 'Style guide — Background').children[0]);
  eq(await due(f), ['Text', 'Interactive'], '#3928: a section changed by hand is not the one drawn');
  const r = await run(f, { tables: await due(f) }), kept = inPart(color, 'column') ?? { children: [] };
  eq([kept.children.map((k: Any) => k.name), kept.children[0] && words(kept.children[0]), kept.parent === color, color.children.map((k: Any) => k.name)], [['_Docs-text', 'My note'], ['Names', 'Ask the brand team.'], true, ['_Docs-header', 'Notes', 'Text', 'Body']], '#3928: a text they retyped and a layer they added stay, under the notes, and Prism3\'s own goes');
  eq((inPart(inter, 'column')?.children ?? []).map((k: Any) => k.annotations.map((a: Any) => a.label)), [['Check with legal']], '#3928: so does a text with a note on it');
  ok(print(named(f.sem, 'Style guide — Background').children[0]) === edited, '#3928: and the section they changed is as it was');
  ok(styleGuideSummary(r).lines.includes('What you wrote or changed beside a sheet is kept, now under its notes: Color, Interactive color'), '#3928: and the result says so');
  await run(f, TWO);
  ok(!mine.removed && mine.parent === kept && kept.parent === color, '#3928: and on the run after');
  // Nothing on it but sections changed by hand: it waits.
  const g = await old();
  for (const s of g.sem.findAll((n: Any) => data(n, 'prism3-style-guide') !== '')) s.children[0].children[2].name = 'mine';
  eq(await due(g), [], '#3928: a sheet whose every section was changed by hand is not drawn over');
  // A sheet moved by hand stays; the card stands clear of what is there.
  const m = await old(), lead = sheetsIn(m.sem).sort((a: Any, b: Any) => a.x - b.x)[0], other = m.host.api.createFrame();
  lead.x = 100; other.name = 'Mine'; m.sem.appendChild(other); other.resize(500, 500); other.x = -600; other.y = 0;
  await run(m, TWO);
  const card = named(m.sem, CARD);
  ok(lead.x === 100 && other.x === -600 && card.y >= 500 && m.sem.children.every((n: Any) => n === card || n.x + n.width <= card.x || card.x + card.width <= n.x || n.y + n.height <= card.y || card.y + card.height <= n.y), '#3928: a sheet moved by hand stays, and the card is put where nothing stands');
}
{
  // Each thing a person can change on a side text or on the column, one at a time on the Color sheet. The column stays under the
  // notes with what they changed, and the result names the sheet. Prism3's own words and sizes are the control.
  const ink = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
  const NAMES = ['Names'], BOTH = ['How to read it', 'Names'];
  // A text whose runs differ only by `field`: Figma cuts it into two only for a caller that asks for that field.
  const apartBy = (words: Any, field: string): void => { words._over.add('styledTextSegments'); Object.defineProperty(words, 'getStyledTextSegments', { configurable: true, value: (asked: string[]) => (asked.includes(field) ? [{}, {}] : [{}]) }); };
  const cases: [string, (f: File, column: Any, text: Any) => void, string[] | null][] = [
    ['nothing', () => undefined, null],
    ['the sizes layout gives a text', (_f, _c, t) => { t.layoutSizingHorizontal = 'FILL'; t.children[1].layoutSizingHorizontal = 'FILL'; }, null],
    ['larger words', (_f, _c, t) => { t.children[1].fontSize = 24; }, NAMES],
    ['another font', (f, _c, t) => { f.host.loaded.add('Georgia|Regular'); t.children[0].fontName = { family: 'Georgia', style: 'Regular' }; }, NAMES],
    ['a stroke', (_f, _c, t) => { t.strokes = ink; }, NAMES],
    ['a shadow', (_f, _c, t) => { t.effects = [{ type: 'DROP_SHADOW', visible: true }]; }, NAMES],
    ['a fill', (_f, _c, t) => { t.fills = ink; }, NAMES],
    ['a layer name', (_f, _c, t) => { t.name = 'Read me'; }, NAMES],
    ['centered words', (_f, _c, t) => { t.children[1].textAlignHorizontal = 'CENTER'; }, NAMES],
    ['a mode of its own', (f, _c, t) => { const c = f.host.cols[0]; t.setExplicitVariableModeForCollection(c, c.modes[0].modeId); }, NAMES],
    ['some words set apart', (_f, _c, t) => { t.children[1]._over.add('styledTextSegments'); Object.defineProperty(t.children[1], 'getStyledTextSegments', { configurable: true, value: () => [{}, {}] }); }, NAMES],
    ['part of a text made a list', (_f, _c, t) => apartBy(t.children[1], 'listOptions'), NAMES],
    ['part of a text indented', (_f, _c, t) => apartBy(t.children[1], 'indentation'), NAMES],
    ['a column with its auto layout off', (_f, c) => { c.layoutMode = 'NONE'; }, BOTH],
    ['a column with a fill', (_f, c) => { c.fills = ink; }, BOTH],
    ['a column with a stroke', (_f, c) => { c.strokes = ink; }, BOTH],
    ['a column with round corners', (_f, c) => { c.cornerRadius = 12; }, BOTH],
    ['a column with padding', (_f, c) => { c.paddingLeft = 24; }, BOTH],
    ['a column renamed', (_f, c) => { c.name = 'Our notes'; }, BOTH],
    ['a column hidden', (_f, c) => { c.visible = false; }, BOTH],
    ['a note on the column', (_f, c) => { c.annotations = [{ label: 'Check with legal' }]; }, BOTH],
    ['the texts put in another order', (_f, c, t) => { c.insertChild(0, t); }, ['Names', 'How to read it']],
  ];
  for (const [what, change, stays] of cases) {
    const f = await old(), color = sheetsIn(f.sem).sort((a: Any, b: Any) => a.x - b.x)[0], column = inPart(color, 'column');
    change(f, column, column.children[1]);
    // A run that stops is this case failing, under its name.
    const texts = [...column.children], r = await run(f, { tables: await due(f) }).catch(() => null), kept = inPart(color, 'column');
    const said = !!r && styleGuideSummary(r).lines.includes('What you wrote or changed beside a sheet is kept, now under its notes: Color');
    ok(stays ? kept === column && kept.parent === color && said && JSON.stringify(titlesIn(kept)) === JSON.stringify(stays) && kept.children.every((k: Any) => texts.includes(k)) && (what !== 'a column with padding' || kept.paddingLeft === 24) : !kept && !said,
      `#3928: ${what} on a side text or the column: ${stays ? 'it stays under the notes and the result names the sheet' : 'the column goes, and the result says nothing'} (${kept ? titlesIn(kept) : 'gone'}, ${said ? 'named' : 'not named'})`);
  }
}
for (const what of ['a sheet', 'a sheet\'s body']) {
  // Its auto layout turned off, where Figma refuses to hug or fill: one run still finishes.
  const f = await old(), color = sheetsIn(f.sem).sort((a: Any, b: Any) => a.x - b.x)[0];
  (what === 'a sheet' ? color : named(color, 'Body')).layoutMode = 'NONE';
  const said = await run(f, { tables: await due(f) }).then(() => 'finished', String);
  eq([said, await due(f), !!inPart(color, 'column')], ['finished', [], false], `#3928: ${what} with its auto layout off is laid out in one run`);
}
{
  // Stopped after its first section, closed at any wait, refused at any write.
  const f = await old();
  let n = 0;
  await run(f, TWO, { stop: () => ++n >= 1 });
  ok(laidOut(f) && (await due(f)).length === 0, '#3928: stopped after one section: every sheet of the page is laid out');
  const closeAt = async (g: File, at: number): Promise<number | null> => {
    let k = 0, closed!: (v: null) => void;
    const over = new Promise<null>((r) => { closed = r; });
    const wait = (): Promise<void> => { if (++k !== at) return Promise.resolve(); closed(null); return new Promise(() => undefined); };
    const load = g.host.api.loadFontAsync, main = async (x: Any): Promise<Any> => { await wait(); return x; };
    const api = Object.create(g.host.api, { loadFontAsync: { value: async (x: Any) => { await wait(); return load.call(g.host.api, x); } } });
    return Promise.race([over, runStyleGuide(api, contractOf(g.brand), { tables: ['Background', 'Interactive'] }, { yieldTo: wait, parts: async (want) => main(await ensureDocsParts(g.host.api, g.fc, want)), brand: 'Harbor' }).then(() => k)]);
  };
  const waits = (await closeAt(await old(), -1))!, wrong: number[] = [];
  let pending = 0;
  for (let at = 1; at <= waits; at++) {
    const g = await old();
    await closeAt(g, at);
    const now = await due(g);
    if (now.length) { pending++; await run(g, { tables: now }); }
    if (!laidOut(g) || (await due(g)).length) wrong.push(at);
  }
  ok(pending > 0 && !wrong.length, `#3928: closed at any of ${waits} waits: what is left is due, and the next run finishes it (due after ${pending}; not at: ${wrong.join(', ') || 'none'})`);
}
{
  // Refused at each write of the layout itself, which follows the section's own rows.
  const small = async (): Promise<File> => {
    const f = file();
    f.host.vars.splice(0, f.host.vars.length, ...f.host.vars.filter((v) => !/\/color\//.test(v.name) || /\/color\/(background\/primary|foreground\/primary|text\/(primary|secondary)|border\/primary|interactive\/primary\/fill\/(rest|hover))/.test(v.name)));
    await run(f, TWO); former(f); return f;
  };
  const refuseAt = (f: File, at: number): { count(): number; stop(): void } => {
    let n = 0, w = f.host.writes;
    Object.defineProperty(f.host, 'writes', { configurable: true, get: () => w, set: (v: number) => { w = v; if (++n === at) throw new Error('Figma refused'); } });
    return { count: () => n, stop: () => { Object.defineProperty(f.host, 'writes', { configurable: true, writable: true, value: w }); } };
  };
  const all = await small(), counted = refuseAt(all, -1);
  await run(all, { tables: ['Background', 'Interactive'] });
  const writes = counted.count(), wrong: number[] = [];
  counted.stop();
  ok(laidOut(all), '#3928: control: nothing refused');
  for (let at = 1; at <= writes; at++) {
    const f = await small(), r = refuseAt(f, at);
    await run(f, { tables: ['Background', 'Interactive'] }).catch(() => null);
    r.stop();
    await run(f, { tables: await due(f) });
    if (!laidOut(f) || (await due(f)).length) wrong.push(at);
  }
  eq(wrong, [], `#3928: refused at any of ${writes} writes: what is left is due, and the next run leaves one whole layout`);
}

console.log(failed ? `${failed} of ${ran} FAILED` : `all passed — ${ran} assertions executed`);
if (failed) process.exit(1);
