/**
 * A BRAND'S OWN WORDS ON THE USAGE SHEETS ARE NEVER LOST (#7135 step 5, Q7135.5 A). Each place is found and filled the way
 * `docs/50-brand-words-on-docs-sheets.md` tells an agent to, and the words are then looked for after an update, a redraw, a moved
 * sheet, a rebuilt set, a change to the definition, an edit elsewhere on the sheet, a draw that fails, and Clean up. Drawn by
 * `usage-draw.ts` into `docs-shim.ts`.
 *
 *   npx tsx apps/plugin/test-brand-words.ts
 *
 * Mutations, each failing the line named:
 *   remove the old sheet without carrying its places (`carry`)        → `redraw/…`, `every component/…`
 *   read a place's words as an edit of the sheet (`apart`)            → `redraw/…`, in Earlier docs
 *   let Clean up read only the sheet, and not its places (`usageRead`) → `clean up/…`
 *   draw the definition's words over the brand's when they change     → `definition/…`
 *   say nothing when they change                                      → `definition/the run says so`
 *   leave an edited sheet's words on it alone                         → `edited sheet/…`
 *   don't put a place back when Figma refuses                         → `refused/…`
 *   take the drawn words for the brand's where somebody typed meanwhile → `while/…`
 *   forget that a place was taken away                                → `taken away/…`
 *   take a place for empty by its words alone (`isBlank`)             → `not empty/…`
 *   clear a place without looking for marks on it (`marked`)          → `marked/…`
 *   load one font for a text in two, in the guide                     → `guide/…`
 *   ask a new place for the definition's words, not what its part shows → `part/…`
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EXAMPLE_BRANDS_JSON, type BrandInput } from '@prism3/engine';
import { componentDefs, type ComponentDef } from '@prism3/engine/components';
import { wholeFile, type DocsHost } from './docs-shim';
import { setInDocs } from './plan-set';
import { oursIn, placeOf, placesOn } from './src/brand-words';
import { leadsPanel, panelItems, readPanelTag, usageModes, type PanelOutcome } from './src/doc-panel';
import { sheetsRead, usageUnedited, writtenPlaces } from './src/usage-read';
import { earlierIn } from './src/earlier-docs';
import { USAGE_EDITS, editedPanels, panelsCleanCount, removeUneditedPanels } from './src/panel-census';
import { isEarlierDocs } from './src/sheet-place';
import { untabSpecs } from './src/spec-panel';
import { clearOrphanPanels, docPanelDue, drawDocPanel } from './src/usage-draw';
import { planUsage } from './src/usage-plan';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #7135 ${label}`); else { failed++; console.error(`  ✗ #7135 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 900)}`); };
const HERE = dirname(fileURLToPath(import.meta.url)), HARBOR = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor;
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!, names = (id: string): string => defOf(id)?.name ?? id;
const ALL = ['about', 'use', 'avoid', 'examples'] as const;
type Place = typeof ALL[number];
interface F { host: DocsHost; page: Any; set: Any; draw(d?: ComponentDef, more?: object): Promise<PanelOutcome>; sheets(): Any; place(id: Place): Any }
const file = async (id = 'button'): Promise<F> => {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/harbor', f), 'utf8')));
  const page = host.page('Component'); host.page('↳ File Components'); host.current = page;
  const set = setInDocs(host, page, id, HARBOR);
  Object.assign(set._own, { x: 100, y: 200, width: 900, height: 400 });
  const f: F = { host, page, set, draw: (d = defOf(id), more = {}) => drawDocPanel(host.api, f.set, d, { names, ...more }), sheets: () => host.pages.flatMap((p: Any) => p.findAll((n: Any) => readPanelTag(n)?.state === 'live'))[0], place: (x) => placesOn(f.sheets()).find((p) => placeOf(p) === x) };
  return f;
};
/** What an agent does: find the place by its mark, load the fonts its words are in, and set the words. */
const write = (f: F, id: Place, words: string, root: Any = f.sheets()): Any => {
  const at = root.findAllWithCriteria({ types: ['FRAME'], sharedPluginData: { namespace: 'prism3', keys: ['brandWords'] } }).find((n: Any) => n.getSharedPluginData('prism3', 'brandWords') === id);
  for (const t of at.findAll((n: Any) => n.type === 'TEXT')) for (const { fontName: face } of t._faces()) f.host.loaded.add(`${face.family}|${face.style}`);
  f.host.loaded.add('Inter|Regular');
  if (id === 'examples') { const t = f.host.node('TEXT'); t.characters = words; at.appendChild(t); at.visible = true; return at; }
  const note = at.children[0], key = Object.keys(note.componentProperties).find((k) => k.startsWith('Description'))!;
  note.setProperties({ [key]: words });
  return at;
};
const texts = (n: Any): string[] => n.findAll((x: Any) => x.type === 'TEXT').map((x: Any) => String(x.characters));
const says = (n: Any, words: string): number => texts(n).filter((t) => t === words).length;
const aside = (f: F): Any[] => f.host.pages.flatMap((p: Any) => earlierIn(p.children.filter(isEarlierDocs)));
const WORDS: Record<Place, string> = { about: 'Buttons start an action, like booking a berth.', use: 'One filled button on each screen.', avoid: 'Moving to another page: use a link.', examples: 'Say what happens: Book a berth.' };
const fill = (f: F, ids: readonly Place[] = ALL): Any[] => ids.map((id) => write(f, id, WORDS[id]));
/** Which of the brand's words are on the live sheets, each once and in its own place. */
const there = (f: F): Place[] => (!f.sheets() ? [] : ALL).filter((id) => says(f.sheets(), WORDS[id]) === 1 && placesOn(f.sheets()).filter((p) => placeOf(p) === id).length === 1 && says(f.place(id), WORDS[id]) === 1);

console.log('the places\n');
{
  const f = await file(); await f.draw();
  is(placesOn(f.sheets()).map((p: Any) => [placeOf(p), p.name, p.visible !== false, p.parent.name]), [['about', 'Brand words: About', true, 'Notes'], ['use', 'Brand words: When to use', true, 'Notes'], ['avoid', 'Brand words: When not to use', true, 'Notes'], ['examples', 'Brand words: Examples', false, 'Sections']], 'places/three on Overview and a hidden one on Guidance, each marked and named');
  is([oursIn(f.place('about')), says(f.place('about'), oursIn(f.place('about')))], ['Trigger an action in place, in the brand\'s primary style.', 1], 'places/each keeps the definition’s words it was drawn with');
  is([(await writtenPlaces(f.sheets())).length, await sheetsRead(f.sheets()), await usageUnedited(null, f.sheets())], [0, 'same', true], 'places/nobody has written in a new one');
  is(f.place('examples').parent.children[0].id, f.place('examples').id, 'places/the brand’s examples come first on Guidance');
}

console.log('\nkept by an update\n');
{
  const f = await file(); await f.draw();
  const was = f.sheets(), frames = fill(f).map((p) => p.id), o = await f.draw();
  is([o.replaced, o.kept, was.removed, aside(f).length], [1, [], true, 0], 'redraw/writing in a place is no edit of the sheet, so it is replaced and nothing goes to Earlier docs');
  is([there(f), placesOn(f.sheets()).map((p) => p.id)], [[...ALL], frames], 'redraw/the brand’s words are on the new sheet: the very same layers, in their places');
  is([f.place('examples').visible, texts(f.sheets()).includes(oursIn(f.place('about')))], [true, false], 'redraw/the examples still show, and the definition’s words aren’t there beside them');
  for (let i = 0; i < 4; i++) await f.draw();
  is([there(f), placesOn(f.sheets()).length, aside(f).length], [[...ALL], 4, 0], 'redraw/and after four more, each once');
  const modes = (await usageModes(f.host.api)).modes;
  is(docPanelDue(f.host.api, f.set, planUsage(defOf('button'), { modes, names })), 0, 'redraw/a sheet with a brand’s words on it isn’t due for them');
}
for (const id of ALL) {
  const f = await file(); await f.draw(); fill(f, [id]); await f.draw();
  const others = placesOn(f.sheets()).filter((p) => placeOf(p) !== id);
  is([there(f), others.every((p) => placeOf(p) === 'examples' || says(p, oursIn(p)) === 1), (await writtenPlaces(f.sheets())).map(placeOf)], [[id], true, [id]], `one at a time/${id}: the brand’s, and every other place has the definition’s`);
}
{
  // Everything an agent may put in: a list, bold words, the set's own copies with real labels, a stage.
  const f = await file(); await f.draw();
  const at = write(f, 'examples', WORDS.examples), copy = f.set.children[0].createInstance(), stage = f.host.node('FRAME');
  copy.name = 'specimen'; stage.appendChild(copy); at.appendChild(stage);
  const label = copy.findAll((n: Any) => n.type === 'TEXT')[0]; f.host.loaded.add(`${label.fontName.family}|${label.fontName.style}`); label.characters = 'Book a berth';
  const list = write(f, 'use', 'One filled button.\nText for small steps.').findAll((n: Any) => n.name === 'Description')[0]; list.setRangeListOptions(0, 10, { type: 'UNORDERED' });
  is(await sheetsRead(f.sheets()), 'same', 'examples/a copy of the component with its own label is no edit of the sheet, whatever it’s named');
  const o = await f.draw();
  is([o.kept, says(f.place('examples'), 'Book a berth'), f.place('use').findAll((n: Any) => n.name === 'Description')[0]._own._list], [[], 1, 'UNORDERED'], 'examples/it is carried, and so is a list');
  const arabic = 'الأزرار تبدأ إجراءً.'; write(f, 'about', arabic);
  await f.draw(undefined, { rtl: () => true });
  is([says(f.place('about'), arabic), says(f.place('examples'), 'Book a berth'), texts(f.sheets()).some((t) => t.includes('rtl/button'))], [1, 1, true], 'right to left/Arabic words are kept the same way, for a brand with Arabic on');
}

console.log('\nkept when the definition’s words change\n');
{
  const f = await file(); await f.draw(); fill(f, ['about', 'examples']);
  const d = defOf('button'), next = { ...d, ai: { ...d.ai, primaryPurpose: 'Start something.', whenToUse: 'New words on when.' } } as ComponentDef, before = oursIn(f.place('about'));
  const o = await f.draw(next);
  is([there(f), says(f.place('use'), 'New words on when.')], [['about', 'examples'], 1], 'definition/the brand’s words stay, and a place nobody wrote in has the new ones');
  is(panelItems(o), ['The definition’s words for About on button changed. The sheet keeps the brand’s words'], 'definition/the run says so');
  is([before === oursIn(f.place('about')), oursIn(f.place('about'))], [false, 'Start something.'], 'definition/and the place keeps the new words, for whoever wants to read them');
  is([panelItems(await f.draw(next)), there(f)], [[], ['about', 'examples']], 'definition/said once');
}
{
  // Emptied: nothing of anybody's is left in it, and the run says what it has now.
  const f = await file(); await f.draw(); fill(f, ['about', 'use']); await f.draw(); write(f, 'about', ' ');
  const o = await f.draw();
  is([there(f), says(f.place('about'), oursIn(f.place('about'))), panelItems(o)], [['use'], 1, ['About on button had no words left, so it has the definition’s again']], 'emptied/a place somebody cleared has the definition’s words again, and the run says so');
}

{
  // Emptied is certain or it isn't emptied: whatever else is in a place is somebody's, and a draw that took it for nothing would delete it.
  const named = (p: Any, name: string): Any => p.findAll((n: Any) => n.name === name)[0], own = (f: F, type: string, more: object): Any => Object.assign(f.host.node(type), more);
  const picture = [{ type: 'IMAGE', imageHash: 'ours' }];
  const acts: [string, (p: Any, f: F) => Any][] = [
    ['words typed in the heading, and none under it', (p) => { const h = named(p, 'Title'); h.characters = 'Our own words'; return h; }],
    ['a text of their own named Title, in place of ours', (p, f) => { p.children[0].remove(); const t = own(f, 'TEXT', { name: 'Title', characters: 'Our own words' }); p.appendChild(t); return t; }],
    ['a picture in place of our text', (p, f) => { p.children[0].remove(); const r = own(f, 'RECTANGLE', { name: 'Photo', fills: picture }); p.appendChild(r); return r; }],
    ['a frame with a shape in it, in place of our text', (p, f) => { p.children[0].remove(); const g = f.host.node('FRAME'), r = f.host.node('ELLIPSE'); g.appendChild(r); p.appendChild(g); return r; }],
    ['a copy of a component in place of our text', (p, f) => { p.children[0].remove(); const c = f.set.children[0].createInstance(); p.appendChild(c); return c; }],
    ['a picture behind our text', (p) => { p.fills = picture; return p; }],
  ];
  const marks: [string, object][] = [['a note', { annotations: [{ label: 'Ask legal' }] }], ['a ready-for-dev mark', { devStatus: { type: 'READY_FOR_DEV' } }], ['an export setting', { exportSettings: [{ format: 'PNG' }] }]];
  for (const [what, mark] of marks) {
    const lost: string[] = [], [key, want] = Object.entries(mark)[0];
    for (const id of ALL) for (const on of ['the place', 'the text part', 'its heading'] as const) {
      if (id === 'examples' && on !== 'the place') continue;
      const f = await file(); await f.draw(); const p = id === 'examples' ? f.place(id) : write(f, id, ''), n = on === 'the place' ? p : on === 'the text part' ? p.children[0] : named(p, 'Title');
      Object.assign(n, mark);
      for (let i = 0; i < 2; i++) { const o = await f.draw(); if (n.removed || !within(n, f.sheets()) || !JSON.stringify(n[key]).startsWith(JSON.stringify(want).slice(0, -2)) || panelItems(o).length || placesOn(f.sheets()).length !== 4) lost.push(`${id}, on ${on}, draw ${i + 1}`); }
    }
    is(lost, [], `marked/${what} on a place with no words, on its text part or on its heading is kept, each redraw`);
  }
  const lost: string[] = [];
  for (const id of ['about', 'use', 'avoid'] as const) for (const [what, act] of acts) {
    const f = await file(); await f.draw(); const p = write(f, id, ''), thing = act(p, f), o = await f.draw();
    if (thing.removed || !within(thing, f.sheets()) || panelItems(o).length) lost.push(`${id}: ${what}`);
  }
  is(lost, [], `not empty/${acts.length} things somebody may leave in a place with our words gone are on the new sheet, in each of three places`);
  const back: string[] = [];
  for (const [what, act] of [['the words cleared', () => undefined], ['the heading cleared too', (p: Any) => { named(p, 'Title').characters = ''; }], ['all of it deleted', (p: Any) => p.children[0].remove()]] as [string, (p: Any) => void][]) {
    const f = await file(); await f.draw(); act(write(f, 'about', '')); const o = await f.draw();
    if (says(f.place('about'), oursIn(f.place('about'))) !== 1 || panelItems(o).length !== 1) back.push(what);
  }
  is(back, [], 'emptied/the words cleared, the heading too, or all of it deleted: the definition’s words again, and the run says so');
}

console.log('\nthe guide\n');
{
  // `docs/50`'s own code, run as an agent runs it, with no font loaded but the ones it loads.
  const [find, fillIn] = [...readFileSync(join(HERE, '../../docs/50-brand-words-on-docs-sheets.md'), 'utf8').matchAll(/```js\n([\s\S]*?)```/g)].map((m) => m[1]);
  const wrong: string[] = []; let two = 0;
  for (const d of componentDefs.filter((x) => leadsPanel(x.id))) {
    const f = await file(d.id); await f.draw();
    for (const id of ['about', 'use', 'avoid'] as const) {
      f.host.loaded.clear();
      if (f.place(id).findAll((n: Any) => n.type === 'TEXT').some((t: Any) => t.fontName === (f.host.api as Any).mixed)) two++;
      const code = `${find}${fillIn}`.replace("t.def === 'button'", `t.def === '${d.id}'`).replace("place('about')", `place('${id}')`).replace(/'Buttons start an action[^\n]*'/, JSON.stringify(WORDS[id]));
      try { await new Function('page', 'figma', `return (async () => { ${code} })();`)(f.page, f.host.api); } catch (e) { wrong.push(`${d.id} ${id}: ${(e as Error).message}`); }
    }
    if (there(f).length !== 3) wrong.push(`${d.id}: ${there(f)}`);
  }
  is([wrong, two > 0], [[], true], `guide/its code fills About, When to use and When not to use on every component, ${two} of them in two fonts`);
}

console.log('\nparts that can’t show our words\n');
for (const [what, when] of [['before the first draw', 0], ['after it', 1]] as const) for (const layers of [['Description'], ['Title'], ['Title', 'Description']]) {
  // What a place says can be less than the definition's words, and it's still ours: counted over three redraws, here and in Earlier docs.
  const f = await file(), spoil = (): void => { for (const c of f.host.pages.flatMap((p: Any) => p.findAll((n: Any) => n.type === 'COMPONENT' && n.name === '_Docs-text'))) for (const n of layers) c.findAll((x: Any) => x.name === n)[0]?.remove(); };
  await f.draw(); if (!when) { f.sheets().remove(); spoil(); await f.draw(); } else spoil();
  const seen: [number, number][] = []; for (let i = 0; i < 3; i++) { await f.draw(); seen.push([placesOn(f.sheets()).length, aside(f).length]); }
  is(seen, [[4, 0], [4, 0], [4, 0]], `part/${layers.join(' and ')} deleted ${what}: three redraws, four places each time, and nothing in Earlier docs`);
}

{
  const f = await file(); for (const c of f.host.pages.flatMap((p: Any) => p.findAll((n: Any) => n.type === 'COMPONENT' && n.name === '_Docs-text'))) c.remove();
  await f.draw(); for (const c of f.host.pages.flatMap((p: Any) => p.findAll((n: Any) => n.type === 'COMPONENT' && n.name === '_Docs-text'))) c.findAll((x: Any) => x.name === 'Description')[0].remove();
  await f.draw(); const t = f.place('about').findAll((n: Any) => n.type === 'TEXT')[0]; f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = WORDS.about;
  const seen: unknown[] = []; for (let i = 0; i < 3; i++) { await f.draw(); seen.push([there(f), placesOn(f.sheets()).length, aside(f).length]); }
  is(seen, [[['about'], 4, 0], [['about'], 4, 0], [['about'], 4, 0]], 'part/and a brand’s words typed in one that shows only a heading are kept, each redraw');
}

console.log('\nkept wherever the sheet is\n');
{
  const f = await file(); await f.draw(); fill(f); Object.assign(f.sheets()._own, { x: 7000, y: 9000 }); await f.draw();
  is([there(f), aside(f).length], [[...ALL], 0], 'moved/a sheet dragged on its page');
  f.set.x = 4000; await f.draw();
  is([there(f), f.sheets().x], [[...ALL], 4000], 'moved/a set dragged away from it');
  const away = f.host.page('Handbook'); away.appendChild(f.sheets()); await f.draw();
  is([there(f), f.sheets().parent === f.page, away.children.length], [[...ALL], true, 0], 'moved/a sheet put on another page');
  const other = f.host.page('Other'); other.appendChild(f.set); await f.draw();
  is([there(f), f.sheets().parent === other], [[...ALL], true], 'moved/a set put on another page');
}
{
  // The set is deleted and built again.
  const f = await file(); await f.draw(); fill(f);
  f.set.remove();
  is([await clearOrphanPanels(f.host.api, f.page, 'button'), there(f)], [0, [...ALL]], 'rebuilt/a sheet with a brand’s words isn’t cleared with its set');
  f.set = setInDocs(f.host, f.page, 'button', HARBOR); await f.draw();
  is([there(f), f.host.pages.flatMap((p: Any) => p.children).filter((n: Any) => readPanelTag(n)).length], [[...ALL], 1], 'rebuilt/and its words go to the new set’s sheet');
}
{
  // The specs tab, taken off the sheets by Clean up, is no edit, and the words stay.
  const f = await file(); await f.draw();
  const s = f.host.node('FRAME'); Object.assign(s._own, { name: 'specs', x: 100, y: 9000, width: 1520, height: 300 }); f.page.appendChild(s);
  s.setSharedPluginData('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'button', set: String(f.set.id), state: 'live', id: String(s.id) }));
  await f.draw(); fill(f); s.remove();
  await untabSpecs(f.host.api, [f.set]);
  is([await sheetsRead(f.sheets()), texts(f.sheets().children[0].children[0]).includes('Specs') && f.sheets().children[0].children[0].findAll((n: Any) => n.name === 'Tab 4')[0].visible, (await f.draw()).kept, there(f)], ['same', false, [], [...ALL]], 'specs tab/taken off, and nothing else moves');
}

console.log('\nkept on a sheet somebody also edited\n');
{
  const f = await file(); await f.draw(); fill(f);
  const was = f.sheets(), caption = was.findAll((n: Any) => n.name === 'Caption')[0]; f.host.loaded.add(`${caption.fontName.family}|${caption.fontName.style}`); caption.characters = 'Our caption';
  const o = await f.draw();
  is([o.kept, aside(f).map((n: Any) => n.id === was.id), ALL.map((id) => says(was, WORDS[id])), says(was, 'Our caption')], [['Buttons usage (edited)'], [true], [1, 1, 1, 1], 1], 'edited sheet/it goes to Earlier docs whole, with the words still on it');
  is(there(f), [...ALL], 'edited sheet/and the new sheet has the words too');
  await f.draw(); await f.draw();
  is([there(f), aside(f).length], [[...ALL], 1], 'edited sheet/drawn again, they are there once');
}
for (const [what, act] of [['taken away', (p: Any): void => p.remove()], ['copied', (p: Any): void => { const c = p.clone(); p.parent.appendChild(c); }]] as [string, (p: Any) => void][]) {
  const f = await file(); await f.draw(); fill(f); const was = f.sheets(); act(f.place('use')); const o = await f.draw();
  is([o.kept.length, was.removed, there(f).filter((x) => x !== 'use')], [1, false, ['about', 'avoid', 'examples']], `${what}/a place somebody ${what === 'copied' ? 'copied' : 'took away'} is an edit of the sheet, which is kept whole`);
}
{
  // Words typed on the note before there were places.
  const f = await file(); await f.draw(); const was = f.sheets();
  for (const p of placesOn(was)) { (p as Any).setSharedPluginData('prism3', 'brandWords', ''); }
  const t = was.findAll((n: Any) => n.name === 'Description')[2]; f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = WORDS.about;
  await f.draw();
  is(aside(f).map((n: Any) => says(n, WORDS.about)), [1], 'older sheet/words typed on one with no places are kept with it, as before');
}

console.log('\nkept while the sheet is drawn\n');
for (const which of ['old', 'new'] as const) for (const id of ['about', 'examples'] as const) {
  let points = 0; const lost: string[] = [];
  for (let at = 0; at < 2000; at += 23) {
    const f = await file('divider'); await f.draw(); const old = f.sheets(); let n = 0, typed = false;
    f.host.wait = () => {
      if (n++ < at || typed) return;
      const s = which === 'old' ? old : f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0], p = s && !s.removed && placesOn(s).find((x) => placeOf(x) === id) as Any;
      if (p && (id === 'examples' || p.children[0]?.componentProperties)) { typed = true; write(f, id, WORDS[id], s); }
    };
    await f.draw(); f.host.wait = null;
    if (!typed) { if (n <= at) break; continue; }
    points++;
    for (const again of [0, 1, 2]) { if (!there(f).includes(id)) lost.push(`wait ${at}, ${again} later`); await f.draw(); }
  }
  ok(points > 2 && !lost.length, `while/${id}, written on the ${which} sheet at ${points} points of a draw, is on the sheet then and after (${lost.slice(0, 4).join('; ') || 'none lost'})`);
}
{
  // In the moment before a new place's own record is made: what is in it then isn't taken for the definition's.
  const f = await file(); await f.draw(); const old = f.sheets(); let done = false;
  f.host.wait = () => {
    const s = f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0], p = s && placesOn(s).find((x) => placeOf(x) === 'avoid') as Any;
    if (!done && p && oursIn(p) && says(p, oursIn(p)) && !p.getSharedPluginData('prism3', 'brandWordsPrint')) { done = true; write(f, 'avoid', WORDS.avoid, s); }
  };
  await f.draw(); f.host.wait = null; const then = there(f); await f.draw();
  is([done, then, there(f)], [true, ['avoid'], ['avoid']], 'while/words typed before the place is finished are somebody’s');
}
{
  // Written on both: neither is dropped.
  const f = await file('divider'); await f.draw(); const old = f.sheets(); write(f, 'about', 'From the old sheet.'); let done = false;
  f.host.wait = () => { const s = f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0]; if (!done && s && placesOn(s).length === 4) { done = true; write(f, 'about', 'On the new one.', s); } };
  await f.draw(); f.host.wait = null;
  is([done, says(f.sheets(), 'From the old sheet.'), says(f.sheets(), 'On the new one.')], [true, 1, 1], 'while/words on the old sheet and on the new one both stay');
}

console.log('\nkept when Figma refuses\n');
{
  const left: string[] = []; let stopped = 0;
  for (const at of [0, 5, 20, 60]) {
    const f = await file(); await f.draw(); fill(f); f.host.failInstance = at; let threw = false;
    try { await f.draw(); } catch { threw = true; } f.host.failInstance = Infinity;
    if (threw) stopped++;
    if (there(f).length !== 4) left.push(`instance ${at}`);
    await f.draw(); if (there(f).length !== 4) left.push(`instance ${at}, drawn again`);
  }
  // Each place in turn is refused as it is moved, and then the removal of the old sheet.
  for (let at = 0; at < 5; at++) {
    const f = await file(); await f.draw(); const places = fill(f), old = f.sheets(); let moved = 0, threw = false;
    f.host.refuseMove = (n, into) => (at === 4 ? !into && n === old : !!into && places.includes(n) && !within(into, old) && moved++ === at);
    try { await f.draw(); } catch { threw = true; } f.host.refuseMove = null;
    if (threw) stopped++;
    const everywhere = ALL.filter((id) => f.host.pages.some((p: Any) => says(p, WORDS[id]) >= 1));
    if (everywhere.length !== 4 || old.removed || !ALL.every((id) => says(old, WORDS[id]) === 1)) left.push(`move ${at}: ${everywhere}`);
    await f.draw(); if (there(f).length !== 4) left.push(`move ${at}, drawn again: ${there(f)}`);
  }
  ok(stopped > 5 && !left.length, `refused/a draw stopped at ${stopped} places loses none of the words (${left.join('; ') || 'none lost'})`);
}

console.log('\nkept by Clean up, and said in Docs\n');
{
  const f = await file(); await f.draw(); const api = { root: f.host.api.root } as Any;
  is((await panelsCleanCount(api)).removable, 1, 'clean up/premise: a sheet nobody touched can be removed');
  fill(f, ['examples']);
  const s = f.sheets();
  is([(await panelsCleanCount(api)).removable, (await removeUneditedPanels(api)).removed, there(f)], [0, 0, ['examples']], 'clean up/one with a brand’s words isn’t offered, and isn’t removed');
  is((await editedPanels(api, [s], USAGE_EDITS, async () => undefined)).map((x) => [x.id, x.written]), [['button', true]], 'docs/it is listed as written in, and not as edited');
  is(await usageUnedited(null, s), false, 'sizes/its examples count as somebody’s copies, so a size they use isn’t taken away');
}

console.log('\nevery component\n');
{
  const lost: string[] = [], odd: string[] = [], leads = componentDefs.filter((d) => leadsPanel(d.id));
  for (const d of leads) {
    const f = await file(d.id); await f.draw();
    if (placesOn(f.sheets()).map(placeOf).join() !== ALL.join()) { odd.push(d.id); continue; }
    fill(f); const o = await f.draw();
    if (there(f).length !== 4 || o.kept.length || aside(f).length) lost.push(d.id);
  }
  is([odd, lost], [[], []], `every component/all ${leads.length} have the four places, and an update keeps what is in them`);
}
function within(x: Any, root: Any): boolean { for (let n = x; n; n = n.parent) if (n === root) return true; return false; }
console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
