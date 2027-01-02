/**
 * THE USAGE SHEETS ON A PAGE (#4488, PR 6): where they go, what becomes of the drawing before them, and that nothing of
 * anybody's is lost or covered. Drawn by `usage-draw.ts` into `docs-shim.ts`, which lays nothing out: the frame that holds the two
 * sheets is given a size here (`laid`), and every place is worked out by hand.
 *
 *   npx tsx apps/plugin/test-usage-place.ts
 *
 * Mutations, each failing the line named:
 *   remove an earlier drawing without asking whether it was edited  → `edited/…`
 *   leave the brand's name out of what a frame shows (`showsKey`)   → `renamed brand/…`
 *   leave an edited one where it was                                → `edited/…`, in Earlier docs
 *   skip every set-aside drawing in the search, or take only this component's → `set aside before/…`
 *   an example not named as one (`specimen`, `usage-sheet.ts`)      → `merged/…`
 *   take one from another page or a group                           → `edited/one on another page`, `edited/and so does one in a group`
 *   skip every sheet of the set's own in the search               → `place/two specs sheets nobody can tell apart`
 *   ask for the usage frame's place alone, not the row's            → `place/with a specs sheet`
 *   leave `settleEarlier` out, or move it for anything on it        → `earlier/…`
 *   don't look for what is in the way                               → `place/…`
 *   leave `settleSheets` out                                        → `grown/…`
 *   read the sheets as in a new set's way                           → `new set/…`
 *   take back nothing after a refused write (`wholeDraw`)           → `#5898 sweep`
 *   don't tell a refused part from a missing one (`drawAnatomy`)    → `#6136 …`
 *   read the sheets as in the right-to-left block's way             → `right to left/…`
 *   leave the right-to-left set out of what a frame shows (`showsKey`) → `Variants/a right-to-left set that arrives`
 *   read the sample Arabic as somebody's words (`due`, `shown-words.ts`) → `Variants/its component's words change`
 *   read a right-to-left example's words as Prism3's whatever they say → `Variants/words typed on a right-to-left example`
 *   draw over an edited sheet once its right-to-left set is built (`followTurned`) → `Variants/one somebody wrote on is left`
 *   leave out `partChanged` (`shown-words.ts`)                         → `Variants/a box somebody set`
 *   compare that part's values as they were written (`partChanged`)      → `Variants/a box whose value an update renamed`
 *   read the sheets with `panelRead` there, which takes a brand's words for an edit → `Variants/a brand's own words stay`
 *   drop `back` from what a draw answers (`usage-draw.ts`)           → `moved back/the sheets a right-to-left set has drawn again`
 *   draw one whose component's updates are off                         → `Variants/a component whose updates are off`
 *   write links on sheets without asking whether they were edited   → `late links/sheets somebody edited`
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPONENT_RENAMES, EXAMPLE_BRANDS_JSON, brandTheme, type BrandInput, type ComponentRename } from '@prism3/engine';
import { componentDefs } from '@prism3/engine/components';
import { arabicFiles, wholeFile, type DocsHost } from './docs-shim';
import { setInDocs, turnedInDocs } from './plan-set';
import { DOC_PANEL_NS, leadsPanel, DOC_PANEL_PLAN, DOC_PANEL_PRINT, panelItems, panelPrint, printV5, readPanelTag, recordBarePrints, rerecordDocPanels, usageModes, writePanelTag } from './src/doc-panel';
import { sheetsRead, usageUnedited, writtenPlaces } from './src/usage-read';
import { docPanelDue, drawDocPanel, followTurned, leftLine, linkLate } from './src/usage-draw';
import { planUsage } from './src/usage-plan';
import { earlierBox, isEarlierDocs, settleEarlier, settleSheets } from './src/sheet-place';
import { earlierIn } from './src/earlier-docs';
import { settleRtl } from './src/rtl-block';
import { isRtlNode, seatNewSet } from './src/canvas-furniture';
import { readSetMark, movedSetsOf } from './src/set-moved';
import { WORDS_KEY, placesOn } from './src/brand-words';
import { STAMP_KEY } from './src/write-components';
import { mainsOf, shownOn } from './src/shown-words';
import { USAGE_EDITS, editedPanels, panelsCleanCount } from './src/panel-census';
import { persistInput } from './src/persist-figma';
import { writeUpdatesOff } from './src/updates-off';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let failed = 0, count = 0;
const ok = (cond: boolean, label: string): void => { count++; if (cond) console.log(`  ✓ #4488 ${label}`); else { failed++; console.error(`  ✗ #4488 ${label}`); } };
const is = (got: unknown, want: unknown, label: string): void => { const g = JSON.stringify(got), w = JSON.stringify(want); ok(g === w, g === w ? label : `${label}\n      want ${w}\n      got  ${String(g).slice(0, 700)}`); };
const HERE = dirname(fileURLToPath(import.meta.url)), W = 4600, H = 3000;
const def = (id: string) => componentDefs.find((d) => d.id === id)!, names = (id: string): string => def(id)?.name ?? id;
/** Figma's layout, for the one frame whose size matters here. */
const laid = (api: Any, h = H): Any => ({ ...api, createFrame: () => { const n = api.createFrame(); for (const [k, v] of [['width', W], ['height', h]] as const) { let own = n._own[k]; Object.defineProperty(n._own, k, { configurable: true, enumerable: true, get: () => (/ usage$/.test(String(n._own.name)) ? v : own), set: (x) => { own = x; } }); } return n; } });
interface F { host: DocsHost; page: Any; parts: Any; api: Any; set: Any; draw(): Promise<Any>; due(): Promise<number>; sheets(): Any }
const file = async (id = 'divider', h = H): Promise<F> => {
  const host = wholeFile((f) => JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/harbor', f), 'utf8')));
  const page = host.page('↳ Divider'), parts = host.page('↳ File Components'), brand = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor;
  host.current = page;
  const set = setInDocs(host, page, id, brand);
  Object.assign(set._own, { x: 100, y: 200, width: 900, height: 400 });
  const api = laid(host.api, h);
  return { host, page, parts, api, set, draw: () => drawDocPanel(api, set, def(id), { names }), sheets: () => page.children.find((n: Any) => readPanelTag(n)?.state === 'live'),
    due: async () => docPanelDue(api, set, planUsage(def(id), { modes: (await usageModes(api)).modes, names })) };
};
const box = (f: F, name: string, x: number, y: number, width: number, height: number, type = 'FRAME'): Any => { const n = f.host.node(type); Object.assign(n._own, { name, x, y, width, height }); f.page._kids.push(n); n._setParent(f.page); return n; };
const at = (n: Any): number[] => [n.x, n.y];
/** The panel the last release drew beside a set: its tag, its plan and its print, on a frame with somebody's words to change. */
const olderPanel = async (f: F, more: Any = {}): Promise<Any> => {
  const p = box(f, 'Divider usage', 1040, 200, 560, 2400), t = f.host.node('TEXT');
  Object.assign(t._own, { name: 'text', characters: 'A thin rule between groups of content.' });
  p._kids.push(t); t._setParent(p);
  writePanelTag(p, { v: 1, def: 'divider', set: String(f.set.id), state: 'live', ...more });
  p.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PLAN, '12:abc');
  p.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PRINT, await panelPrint(p));
  f.host.loaded.add('Inter|Regular');
  return p;
};

{
  const f = await file();
  is(await f.due(), 1, 'due/a set with no sheets is due');
  const o = await f.draw();
  is([o.drawn, o.skipped, o.misses], [true, [], []], 'draw/drawn, with nothing missed');
  is(at(f.sheets()), [100, 760], 'place/under the set, at its left edge, 160 below it');
  is(await f.due(), 0, 'due/and then it isn’t');
  is(readSetMark(f.set)?.panel, { id: f.sheets().id, dx: 0, dy: 560, parent: f.page.id }, 'place/recorded on the set');
  const first = f.sheets().id;
  const again = await f.draw();
  is([again.replaced, again.kept, f.page.children.filter((n: Any) => readPanelTag(n)).length, at(f.sheets()), f.sheets().id === first], [1, [], 1, [100, 760], false], 'again/one nobody touched is replaced where it stood');
}
{
  // Somebody moves the set, or the sheets.
  const f = await file(); await f.draw();
  f.set.x = 2000;
  is([await f.due(), await movedSetsOf(new Map([['divider', f.set]]), async (id) => f.page.children.find((n: Any) => n.id === id) ?? null)], [1, ['divider']], 'moved/a set dragged away from its sheets is due');
  const BACK = ['The usage sheet for divider is back under its set. Somebody had moved one of the two'];
  const followed = await f.draw();
  is([at(f.sheets()), await f.due()], [[2000, 760], 0], 'moved/and they follow it');
  f.sheets().y = 5000;
  is(await f.due(), 1, 'moved/so is one whose sheets were dragged');
  // #7106: the run says it put them back. Mutation: `sheetsMovedByHand` giving false (`set-moved.ts`) → these; giving true → `moved back/not said again`.
  const dragged = await f.draw();
  is([panelItems(followed), panelItems(dragged), at(f.sheets())], [BACK, BACK, [2000, 760]], '#7106 moved back/the run says so, whichever of the two was moved');
  is(panelItems(await f.draw()), [], '#7106 moved back/not said again, where nothing was moved');
  // #7218's review: the set and its sheets moved to another page by a run, which leaves the mark of the page before. Mutation: `a.parent === idOf(set.parent)` out of `sheetsMovedByHand` → this.
  const g = await file(); await g.draw();
  const other = g.host.page('↳ Elsewhere'), moved0 = g.sheets();
  for (const n of [g.set, moved0]) other.appendChild(n);
  moved0.y = 5000;
  is(panelItems(await g.draw()), [], '#7106 moved back/on another page, where a run put the two');
  // One another set reaches is out of its place by nobody's hand.
  box(f, 'badge', 2000, 900, 500, 300, 'COMPONENT_SET');
  const reached = await f.draw();
  is([panelItems(reached), at(f.sheets())[1] > 760], [[], true], '#7106 moved back/one a set reaches moves with nothing said of anybody');
}
{
  // The header names the brand, so one that was renamed has every component's sheets due.
  const f = await file(), store = new Map<string, string>(), root = f.api.root;
  Object.assign(root, { getSharedPluginData: (_: string, k: string) => store.get(k) ?? '', setSharedPluginData: (_: string, k: string, v: string) => void store.set(k, v) });
  const brand = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, headed = (n: string): boolean => f.sheets().findAll((x: Any) => x.type === 'TEXT').some((x: Any) => String(x.characters).startsWith(`${n} / `));
  persistInput(root, { ...brand, name: 'Aurora' } as BrandInput); await f.draw();
  const was = [await f.due(), headed('Aurora')];
  persistInput(root, { ...brand, name: 'Borealis' } as BrandInput);
  const due = await f.due(); await f.draw();
  is([was, due, headed('Borealis'), await f.due()], [[0, true], 1, true, 0], 'renamed brand/the sheets are due until they carry its new name');
}
{
  // #7135: A SET BUILT AFTER ITS PARTS. Divider's sheets name Accordion and Dialog, which aren't there yet. Once they are, its
  // sheets get the links they lack, and nothing is drawn again.
  const f = await file(), linked = (n: Any): string[] => n.findAll((t: Any) => t.type === 'TEXT').flatMap((t: Any) => ((t._own._links ?? []) as Any[]).map((l) => `${String(t.characters).slice(l.start, l.end)} ${l.to.value}`)).filter((x: string) => /^(Accordion|Dialog) /.test(x)).sort();
  await f.draw(); const s = f.sheets(), before = linked(s);
  const later = ['accordion', 'dialog'].map((id, i) => { const n = setInDocs(f.host, f.page, id, (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, (_, k) => k < 1); Object.assign(n._own, { x: 9000 + i * 3000, y: 200, width: 900, height: 400 }); return n; });
  const due = await f.due(), was = s.findAll(() => true).length;
  is([before, due, await linkLate(f.api, { names })], [[], 1, 1], 'late links/premise: none when drawn, and one sheet lacks them');
  const want = [`Accordion ${later[0].id}`, `Dialog ${later[1].id}`], got = linked(f.sheets());
  is([want.every((w) => got.includes(w)), f.sheets() === s, s.findAll(() => true).length === was, await sheetsRead(s), await f.due()], [true, true, true, 'same', 0], 'late links/each name links to its set, on the very same layers, which still read as nobody’s and aren’t due');
  is(await linkLate(f.api, { names }), 0, 'late links/and a second time writes nothing');
  // Somebody's own words on the sheets: nothing is written on them.
  const g = await file(); await g.draw(); const theirs = g.sheets(), t = theirs.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Caption')[0]; g.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Our caption';
  setInDocs(g.host, g.page, 'accordion', (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, (_, k) => k < 1);
  is([await linkLate(g.api, { names }), linked(theirs)], [0, []], 'late links/sheets somebody edited are left as they are');
}
{
  // An older file.
  const f = await file(); await olderPanel(f);
  is(await f.due(), 1, 'older panel/one drawn by the last release is due');
  const o = await f.draw();
  is([o.replaced, o.kept, f.page.children.filter((n: Any) => n.name === 'Divider usage').length, at(f.sheets()), f.page.children.some(isEarlierDocs)], [1, [], 1, [100, 760], false], 'older panel/untouched, it is replaced by sheets under the set, and nothing is kept');
}
{
  const f = await file(), p = await olderPanel(f);
  p._kids[0].characters = 'Our own words about this rule.';
  const o = await f.draw(), earlier = f.page.children.find(isEarlierDocs);
  is([o.replaced, o.kept], [0, ['Divider usage (edited)']], 'edited/an older panel somebody changed is kept, and the run names it');
  is([earlier?.name, earlierIn([earlier]).map((n: Any) => [n.id === p.id, n._kids[0].characters])], ['Earlier docs', [[true, 'Our own words about this rule.']]], 'edited/whole, in Earlier docs, with every word in it');
  ok(earlier.y >= 760 + H, 'edited/which is below the new sheets');
  is(readPanelTag(p)?.state, 'kept', 'edited/and it is no longer read as Prism3’s');
  // The new sheets edited in turn, and a note put on them.
  const s = f.sheets(), t = s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Caption')[0];
  t.characters = 'Our caption';
  s.findAll((n: Any) => n.name === 'Guidance')[0]._own._notes = [{ label: 'Check with the brand team' }];
  const again = await f.draw(), one = f.page.children.filter(isEarlierDocs);
  is([again.kept, one.length, earlierIn(one).length], [['Divider usage (edited)'], 1, 2], 'edited/a sheet somebody changed joins it: one Earlier docs, holding both');
  ok(earlierIn(one)[1].findAll((n: Any) => n.characters === 'Our caption').length === 1 && earlierIn(one)[1].findAll((n: Any) => n._own._notes?.length).length === 1, 'edited/its words and its note with it');
  is(await f.due(), 0, 'edited/and nothing is due after');
}
{
  // A copy left beside the set by the releases before Earlier docs.
  const f = await file(), old = await olderPanel(f, { state: 'kept' }); old.name = 'Divider usage (edited)'; old.y = 9000;
  await f.draw();
  is(earlierIn(f.page.children.filter(isEarlierDocs)).map((n: Any) => n.id), [old.id], 'edited/a copy an earlier release set aside goes into Earlier docs too');
}
{
  // One set aside when each component had a panel of its own: a family member's joins Earlier docs, and another component's stays
  // where it is, with the sheets below it.
  const f = await file('button'), mine = await olderPanel(f, { def: 'button-destructive', state: 'kept' }), theirs = await olderPanel(f, { def: 'tag', state: 'kept' });
  Object.assign(mine._own, { name: 'Destructive usage (edited)', y: 900 }); Object.assign(theirs._own, { name: 'Tag usage (edited)', x: 2000, y: 900 });
  await f.draw();
  is([earlierIn(f.page.children.filter(isEarlierDocs)).map((n: Any) => n.name), theirs.parent === f.page, at(theirs), f.sheets().y], [['Destructive usage (edited)'], true, [2000, 900], 900 + 2400 + 160], 'set aside before/a family member’s goes into Earlier docs, and another component’s is never covered');
}
{
  // An edited one they put on another page, or in a group, stays there.
  const f = await file(), p = await olderPanel(f), away = f.host.page('Handbook');
  p._kids[0].characters = 'Our own words about this rule.';
  away.appendChild(p);
  const o = await f.draw();
  is([o.kept, p.parent === away, p._kids[0].characters, f.page.children.some(isEarlierDocs)], [['Divider usage (edited)'], true, 'Our own words about this rule.', false], 'edited/one on another page stays there');
  const g = await file(), q = await olderPanel(g), group = box(g, 'Our group', 1000, 100, 900, 3000, 'GROUP');
  q._kids[0].characters = 'Our own words about this rule.';
  group.appendChild(q);
  await g.draw();
  is([q.parent === group, readPanelTag(q)?.state, g.page.children.some(isEarlierDocs)], [true, 'kept', false], 'edited/and so does one in a group');
}
{
  // Earlier docs makes way for a sheet, and for what it grows onto; a note laid on it doesn't move it.
  const f = await file(), p = await olderPanel(f);
  p._kids[0].characters = 'Our own words about this rule.';
  await f.draw();
  const e = f.page.children.find(isEarlierDocs); Object.assign(e._own, { width: 900, height: 2400 });
  const y = e.y, note = box(f, 'Note', 200, y + 100, 200, 200);
  settleSheets(f.page);
  is([e.y, at(note)], [y, [200, y + 100]], 'earlier/a note somebody laid on it moves neither');
  note.remove(); f.set._own.height = 1400;
  settleSheets(f.page);
  is([at(f.sheets()), e.y >= f.sheets().y + H + 160], [[100, 1760], true], 'earlier/a sheet that reaches it moves it below');
  const under = box(f, 'Our research', 100, e.y + 2400 + 40, 800, 600), stood = earlierBox(f.page);
  e._own.height = 5000;
  settleEarlier(f.page, stood);
  is(e.y, under.y + 600 + 160, 'earlier/and so does somebody’s own work it has grown onto');
}
{
  // An update merges a variant away and adds a property (#5960), so each example is of another variant and lists another property.
  // Nobody touched the sheets, so they are replaced, never set aside.
  const f = await file('text-field'); await f.draw();
  const shown = f.sheets().findAll((n: Any) => n.type === 'INSTANCE' && ['Example', 'Numbered'].includes(n.parent.name)), last = f.set.children.at(-1);
  for (const i of shown) i._asInstance(last, { ...Object.fromEntries(Object.entries(i.componentProperties).filter(([, v]: Any) => v.type !== 'VARIANT')), 'New part#9:9': { type: 'BOOLEAN', value: false } });
  const real = shown.length > 5 && shown.some((i: Any) => i._over.has('height')), o = await f.draw();
  is([real, o.replaced, o.kept, f.page.children.some(isEarlierDocs)], [true, 1, [], false], 'merged/sheets whose examples an update moved aren’t read as edited');
}
{
  // The set renamed by the designer, its sheets there: found by the set's id.
  const f = await file(); await f.draw(); f.set.name = 'Our divider';
  is(await f.due(), 0, 'renamed set/its sheets are still its own');
  const o = await f.draw();
  is([o.replaced, f.page.children.filter((n: Any) => readPanelTag(n)).length], [1, 1], 'renamed set/and are drawn again in place, once');
}
{
  // What is in the way.
  const f = await file(), taller = box(f, 'other', 1160, 200, 500, 1500, 'COMPONENT_SET'), note = box(f, 'Our research', 300, 2000, 800, 600);
  await f.draw();
  is(at(f.sheets()), [100, 2760], 'place/below a taller neighbor and somebody’s own frame, never on them');
  is([at(taller), at(note)], [[1160, 200], [300, 2000]], 'place/and neither is moved');
  // A note laid on the sheets, then a redraw.
  const sticky = box(f, 'Sticky', 400, 3000, 200, 200);
  await f.draw();
  is([at(f.sheets()), at(sticky)], [[100, 2760], [400, 3000]], 'place/a note somebody laid on the sheets doesn’t move them');
}
{
  // A specs sheet goes with the usage sheets, and the row keeps off somebody's own work, however far right it reaches.
  const spec = (f: F, x: number, y: number): Any => { const s = box(f, 'Divider specs', x, y, 1520, 3000); s.setSharedPluginData('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'divider', set: String(f.set.id), state: 'live', id: String(s.id) })); return s; };
  const f = await file(); await olderPanel(f);
  const s = spec(f, 1680, 200), theirs = box(f, 'Our research', 4900, 900, 800, 600);
  await f.draw();
  is([at(f.sheets()), at(s), at(theirs)], [[100, 1660], [100 + W + 80, 1660], [4900, 900]], 'place/with a specs sheet: the whole row goes below somebody’s own frame');
  is(await f.due(), 0, 'place/and nothing is due after');
  // Drawn again: the row stays, a note laid on the specs too, and what is put in the way since isn't.
  box(f, 'Sticky', 5000, 2000, 200, 200);
  await f.draw();
  is([at(f.sheets()), at(s)], [[100, 1660], [100 + W + 80, 1660]], 'place/a note laid on the specs doesn’t move the row');
}
{
  // Two specs sheets from before a sheet named itself (#5897), neither where Prism3 puts one: either may be the designer's copy.
  const f = await file(), two = [[1100, 900], [9000, 900]].map(([x, y]) => { const s = box(f, 'Divider specs', x, y, 1520, 1000); s.setSharedPluginData('prism3', 'specPanel', JSON.stringify({ v: 1, def: 'divider', set: String(f.set.id), state: 'live' })); return s; });
  await f.draw();
  is([two.map(at), at(f.sheets())], [[[1100, 900], [9000, 900]], [100, 2060]], 'place/two specs sheets nobody can tell apart: neither moves, and the sheets go below the one in their way');
}
{
  // A set grows, and a neighbor moves onto the sheets.
  const f = await file(); await f.draw();
  const other = box(f, 'other', 1160, 200, 500, 300, 'COMPONENT_SET');
  is([settleSheets(f.page), at(f.sheets())], [[], [100, 760]], 'grown/nothing moves while every set is clear');
  f.set._own.height = 1000;
  is([settleSheets(f.page), at(f.sheets()), await f.due()], [['divider'], [100, 1360], 0], 'grown/the sheets make way for their set, and aren’t due for it');
  other._own.height = 2000;
  is([settleSheets(f.page), at(f.sheets())], [['divider'], [100, 2360]], 'grown/and for a set beside it');
  // Two sets with sheets: each row is clear of the other.
  const g = await file(); await g.draw();
  const next = setInDocs(g.host, g.page, 'tag', (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor);
  Object.assign(next._own, { x: 1160, y: 200, width: 900, height: 400 });
  await drawDocPanel(g.api, next, def('tag'), { names });
  const rows = g.page.children.filter((n: Any) => readPanelTag(n)?.state === 'live').map(at);
  is(rows, [[100, 760], [1160, 760 + H + 160]], 'place/two rows of sheets are never on each other');
}
{
  // A set built later takes its place in the row of sets, as if no sheets were there: 160 past the first one's right edge, level with
  // it, though it is tall enough to reach the sheets. They then make way for it, and Earlier docs with them.
  const f = await file(); await f.draw();
  const next = setInDocs(f.host, f.page, 'tag', (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor);
  Object.assign(next._own, { x: 5000, y: 200, width: 500, height: 900 });
  const label = box(f, 'Label', 5000, 150, 60, 20); label.setSharedPluginData('prism3', 'furniture', JSON.stringify({ v: 1, def: 'tag', set: String(next.id), kind: 'label' }));
  seatNewSet(next, 'tag');
  is([at(next), at(label)], [[1160, 200], [1160, 150]], 'new set/beside the last one, whatever its sheets reach, with its labels');
  is([settleSheets(f.page), at(f.sheets())], [['divider'], [100, 1260]], 'new set/and the sheets make way for it');
}
{
  // A right-to-left set, there first and coming after. The second carries a build's stamp, or it would read as a designer's own.
  const stamped = (set: Any): Any => { for (const m of set.children) m.setSharedPluginData('prism3', STAMP_KEY, '1.0.0|0123456789abcdef|1'); return set; };
  const f = await file(), rtl = box(f, 'rtl/divider', 100, 760, 900, 400, 'COMPONENT_SET');
  await f.draw();
  is([at(f.sheets()), at(rtl)], [[100, 1320], [100, 760]], 'right to left/the sheets go under a right-to-left set, which stays next to its component');
  const g = await file(); await g.draw();
  const built = setInDocs(g.host, g.page, 'divider', (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, (_n, i) => i < 2);
  Object.assign(stamped(built)._own, { name: 'rtl/divider', x: 100, y: 760, width: 900, height: 400 });
  ok(isRtlNode(built), 'right to left/the set is read as one');
  is([settleRtl(g.page), settleSheets(g.page), at(built), at(g.sheets())], [0, ['divider'], [100, 760], [100, 1320]], 'right to left/one added later keeps its place, and the sheets make way');
}
{
  // Refused partway: what the set had stays.
  const f = await file(), p = await olderPanel(f);
  f.host.failInstance = 20;
  let threw = false; try { await f.draw(); } catch { threw = true; }
  f.host.failInstance = Infinity;
  is([threw, f.page.children.map((n: Any) => n.name), readPanelTag(p)?.state], [true, ['divider', 'Divider usage'], 'live'], 'refused/the set keeps the panel it had, and nothing half-drawn is left');
  is((await f.draw()).replaced, 1, 'refused/and the next run replaces it');
}
{
  // #5898: refused at any one write, the set keeps what it had, and nothing half-drawn is left on any page. Each call that makes a
  // layer is refused in turn, and the draw starts from the same page each time.
  const left: string[] = []; let stopped = 0;
  for (const what of ['createFrame', 'createText', 'instance'] as const) {
    // The shared parts are the file's own once they're built, so they are there first.
    const f = await file(); await f.draw(); f.sheets().remove();
    const p = await olderPanel(f), layers = (): string => JSON.stringify(f.host.pages.map((x: Any) => x.children.map((n: Any) => n.id))), was = layers();
    for (let n = 1; n < 80; n++) {
      let k = 0, threw = false;
      const api = what === 'instance' ? f.api : { ...f.api, [what]: () => { if (++k === n) throw new Error(`in ${what}: refused`); return f.api[what](); } };
      if (what === 'instance') f.host.failInstance = n - 1;
      try { await drawDocPanel(api, f.set, def('divider'), { names }); } catch { threw = true; } finally { f.host.failInstance = Infinity; }
      if (!threw) break;   // past the last one, so it landed
      stopped++;
      if (layers() !== was || readPanelTag(p)?.state !== 'live') left.push(`${what} ${n}`);
    }
  }
  ok(stopped > 20 && !left.length, `#5898 sweep: refused at each of ${stopped} layers in turn, the panel stays and the pages hold what they held (${left.slice(0, 5).join(', ') || 'none left'})`);
}
{
  // #6136: a part Figma won't show is named, and the sheets are drawn.
  const f = await file('tag'), said = async (): Promise<string[]> => (await drawDocPanel(f.api, f.set, def('tag'), { names })).misses.filter((m: string) => /^part /.test(m));
  const shown = await said();
  f.host.refuseShow = true;
  const hidden = await said();
  ok(!shown.length && hidden.length > 0 && hidden.every((m) => m.endsWith('stayed hidden, because Figma refused to show it')), `#6136 a part Figma won't show is named, and none is where it shows each (${JSON.stringify([shown, hidden])})`);
}
{
  // #3205: sheets of an earlier look are due, whatever they say.
  const f = await file(); await f.draw();
  const s = f.sheets(), plan = s.getSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PLAN);
  s.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PLAN, plan.replace(/^\d+:/, '12:'));
  is([/^13:/.test(plan), await f.due()], [true, 1], '#3205 look/sheets drawn in an earlier look are due');
}
{
  // #6847: the sheets drawn before the numbers kept off the words. Typed here: their plan began `13:u1:`.
  const before = async (edit: boolean): Promise<unknown[]> => {
    const f = await file(); await f.draw();
    const s = f.sheets(), plan = s.getSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PLAN);
    s.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PLAN, plan.replace(/^13:u\d+:/, '13:u1:'));
    if (edit) s.findAll((n: Any) => n.type === 'TEXT' && n.name === 'Caption')[0].characters = 'Our caption';
    const due = await f.due(), o = await f.draw(), earlier = earlierIn(f.page.children.filter(isEarlierDocs));
    return [due, o.replaced, o.kept, earlier.map((n: Any) => n.id === s.id && n.findAll((x: Any) => x.characters === 'Our caption').length), await f.due()];
  };
  is(await before(false), [1, 1, [], [], 0], '#6847 due/sheets nobody touched are due once, and replaced');
  is(await before(true), [1, 0, ['Divider usage (edited)'], [1], 0], '#6847 due/sheets somebody edited are due too, and theirs is kept whole in Earlier docs');
}
{
  // A size removed from the set makes the sheets that showed it due.
  const f = await file('tag'); await drawDocPanel(f.api, f.set, def('tag'), { names });
  const dueNow = async (): Promise<number> => docPanelDue(f.api, f.set, planUsage(def('tag'), { modes: (await usageModes(f.api)).modes, names }));
  const was = await dueNow();
  f.set._kids.splice(0, f.set._kids.length, ...f.set._kids.filter((m: Any) => !/size=large/.test(m.name)));
  is([was, await dueNow()], [0, 1], 'shown/a size turned off makes its component’s sheets due');
}
{
  // #6881: words typed on a row, which Figma lists nowhere (`height, width`, before and after), and the ways a copy can be changed by its properties.
  const rowOf = (n: Any): Any => n.findAll((x: Any) => x.type === 'INSTANCE' && x.findOne((t: Any) => t.name === 'Value 1'))[0];
  const typed = (n: Any): void => { const t = rowOf(n).findOne((x: Any) => x.name === 'Value 1'); for (const face of ['Regular', 'Medium', 'Semi Bold', 'Bold']) for (const fam of ['Inter', t.fontName.family]) f0.host.loaded.add(`${fam}|${face}`); f0.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = 'Our own words.'; };
  let f0 = await file(); await f0.draw();
  const lists = (): string[] => [...new Set((rowOf(f0.sheets()).overrides as Any[]).filter((o) => o.id === rowOf(f0.sheets()).id).flatMap((o) => o.overriddenFields))].sort() as string[];
  const before = lists(); typed(f0.sheets());
  is([before, lists()], [['height', 'width'], ['height', 'width']], '#6881 premise: the host lists the same before and after a row is reworded');
  const s = f0.sheets(), clean = async (): Promise<number> => (await panelsCleanCount({ root: f0.api.root } as Any)).removable;
  is(await clean(), 0, '#6881 usage/Clean up doesn’t offer a sheet with a reworded row');
  is((await editedPanels({ root: f0.api.root } as Any, [s], USAGE_EDITS, async () => undefined)).map((x) => [x.id, x.unsure]), [['divider', undefined]], '#6881 usage/Docs is told it was edited');
  const o = await f0.draw();
  is([o.replaced, o.kept, s.removed, s.findAll((x: Any) => x.characters === 'Our own words.').length], [0, ['Divider usage (edited)'], false, 1], '#6881 usage/a reworded row keeps its sheet, words and all');
  // A SHEET THE BUILD BEFORE DREW: its print never read the words.
  // It had no places for a brand's words either (#7135).
  const age = async (n: Any): Promise<void> => { for (const x of placesOn(n)) (x as Any).setSharedPluginData('prism3', WORDS_KEY, ''); n.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PRINT, await printV5(n)); };
  f0 = await file(); await f0.draw(); const same = f0.sheets(); await age(same);
  is([await clean(), (await editedPanels({ root: f0.api.root } as Any, [same], USAGE_EDITS, async () => undefined)).map((x) => x.unsure)], [0, [true]], '#6881 earlier build/on its own it can’t be told: Clean up leaves it, and Docs is told so');
  const again = await f0.draw();
  is([again.replaced, again.kept, same.removed], [1, [], true], '#6881 earlier build/it says what the new sheets say, so it is replaced');
  f0 = await file(); await f0.draw(); const mine = f0.sheets(); await age(mine); typed(mine);
  const kept = await f0.draw(), line = panelItems(kept)[0] ?? '';
  is([kept.replaced, kept.kept, mine.removed], [0, ['Divider usage (kept)'], false], '#6881 earlier build/it says something else, so it is kept, and not called edited');
  ok(line.includes('can’t tell whether anybody changed them, so it is kept as "Divider usage (kept)" in Earlier docs') && !line.includes('edited by hand'), `#6881 earlier build/and the run says why (${line})`);
  // One that can't be told isn't recorded again as drawn, so its words are never taken for Prism3's.
  f0 = await file(); await f0.draw(); const left = f0.sheets(); await age(left); typed(left);
  is([await rerecordDocPanels(f0.set), left.getSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PRINT).slice(0, 2)], [0, '5:'], '#6881 earlier build/an update doesn’t record it as Prism3’s');
  await recordBarePrints({ root: f0.api.root } as Any);
  is(left.getSharedPluginData(DOC_PANEL_NS, 'docPanelBare'), '', '#6881 earlier build/nor does List item’s update');
}
{
  // #6881: what a copy shows, over layers typed by hand in Figma's shape: a variant is listed among the properties, and a nested
  // copy's are read beside the ones it has in the component.
  const text = (id: string, characters: string, more: Any = {}): Any => ({ id, type: 'TEXT', name: 'text', characters, visible: true, children: undefined, ...more });
  const props = (o: Record<string, [string, unknown]>, k = 'value'): Any => Object.fromEntries(Object.entries(o).map(([n, [type, v]]) => [n, { type, [k]: v }]));
  const look = async (name: string, nested: string, variant: string, over: Any = {}): Promise<unknown[]> => {
    const set: Any = { type: 'COMPONENT_SET', name, componentPropertyDefinitions: props({ Type: ['VARIANT', 'plain'], 'Name#1:0': ['TEXT', 'Name'], 'Icon#1:1': ['INSTANCE_SWAP', '9:1'] }, 'defaultValue') };
    const inner = (label: string): Any => ({ id: 'n', type: 'INSTANCE', name: 'badge', componentProperties: props({ 'Label#2:0': ['TEXT', label], State: ['VARIANT', 'on'] }), children: [text('b', label, { componentPropertyReferences: { characters: 'Label#2:0' } })] });
    const main: Any = { type: 'COMPONENT', name: 'Type=x', parent: set, children: [text('a', 'Fixed'), inner('Beta')] };
    const copy: Any = { id: 'c', type: 'INSTANCE', name, overrides: [{ id: 'c', overriddenFields: ['height', 'width'] }], getMainComponentAsync: async () => main,
      componentProperties: props({ Type: ['VARIANT', variant], 'Name#1:0': ['TEXT', 'Name'], 'Icon#1:1': ['INSTANCE_SWAP', '9:2'] }), children: [text('a', over.text ?? 'Fixed', { visible: !over.hidden }), inner(nested)] };
    const sheet: Any = { type: 'FRAME', children: [copy] };
    return shownOn(sheet, await mainsOf(sheet)).map((s) => [s.what, s.value, s.listed]);
  };
  is(await look('_Docs-row', 'Beta', 'plain'), [], '#6881 shows/a copy as its component has it shows nothing of its own');
  is(await look('_Docs-row', 'Mine', 'head', { text: 'Reworded' }), [['Type', '"head"', false], ['text', '"Reworded"', false], ['Label#2:0', '"Mine"', false]], '#6881 shows/a part’s variant, a text tied to no property, and a word in a copy inside it');
  is(await look('_Docs-row', 'Beta', 'plain', { hidden: true }), [['visible', 'false', false]], '#6881 shows/a layer somebody hid');
  is(await look('Button', 'Beta', 'head'), [], '#6881 shows/which variant a documented component’s copy shows is the set’s');
}
/** Every text a person could type on, in a sheet: `examples`, the ones in its examples. */
const typeable = (n: Any, examples: boolean): Any[] => { const inside = new Set(n.findAll((x: Any) => x.name === 'specimen').flatMap((x: Any) => x.findAll((t: Any) => t.type === 'TEXT'))); return n.findAll((x: Any) => x.type === 'TEXT' && inside.has(x) === examples); };
const retype = (f: F, t: Any, words = 'Our own words.'): void => { f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = words; };
const holding = (f: F, words = 'Our own words.'): number => f.host.pages.flatMap((p: Any) => p.findAll((t: Any) => t.type === 'TEXT' && t.characters === words)).length;
/** Words typed in a place for a brand's own are carried to the new sheet, and need no copy of the old one (#7135). */
const carried = async (f: F): Promise<boolean> => (await writtenPlaces(f.sheets())).length > 0;
const copies = (f: F): number => earlierIn(f.page.children.filter(isEarlierDocs)).length;
{
  // #6887: somebody types while the new sheet is drawn, at one wait after another, on the sheet that was there and on the new one.
  for (const which of ['old', 'new'] as const) {
    let points = 0; const lost: string[] = [], piled: string[] = [];
    for (let at = 0; at < 2000; at += 9) {
      const f = await file(); await f.draw();
      const old = f.sheets(); let n = 0, typed = false;
      f.host.wait = () => {
        if (n++ < at || typed) return;
        const sheet = which === 'old' ? old : f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0], all = sheet && !sheet.removed ? typeable(sheet, false) : [];
        if (all.length) { typed = true; retype(f, all[at % all.length]); }
      };
      const o = await f.draw(); f.host.wait = null;
      if (!typed) { if (n <= at) break; continue; }
      points++;
      if (holding(f) !== 1 || (which === 'old' && o.kept[0] !== 'Divider usage (edited)' && !old.removed && old !== f.sheets() && copies(f) !== 1)) lost.push(`wait ${at}`);
      await f.draw(); if (holding(f) !== 1) lost.push(`wait ${at}, one draw later`);
      await f.draw(); await f.draw(); if (copies(f) !== (await carried(f) ? 0 : 1)) piled.push(`wait ${at}: ${copies(f)}`);
    }
    ok(points > 5, `#6887 ${which}/premise: somebody typed at ${points} points of the draw`);
    is(lost, [], `#6887 ${which}/words typed on the ${which} sheet while it’s drawn are kept, by this draw and the next`);
    is(piled, [], `#6887 ${which}/and as one copy, however often it is drawn after`);
  }
  // On an example of the new sheet, which its component's words tell apart.
  {
    let points = 0; const lost: string[] = [];
    for (let at = 0; at < 3000; at += 25) {
      const f = await file('button'); let n = 0, typed = false;
      f.host.wait = () => { if (n++ < at || typed) return; const s = f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x.type === 'FRAME'))[0], t = s && typeable(s, true)[0]; if (t) { typed = true; retype(f, t); } };
      await f.draw(); f.host.wait = null;
      if (!typed) { if (n <= at) break; continue; }
      points++; await f.draw(); await f.draw();
      if (holding(f) !== 1 || copies(f) !== 1) lost.push(`wait ${at}: ${holding(f)} left, ${copies(f)} copies`);
    }
    ok(points > 1 && !lost.length, `#6887 new/words typed on an example of the new sheet while it’s drawn, at ${points} points, are kept, as one copy (${lost.join('; ') || 'none lost'})`);
  }
  // FIGMA REPAINTS BY ITSELF (#2379): a paint bound to a variable takes the color it resolves to, over the one it was written with. The
  // stand-in leaves it, so it is replayed here at every wait and as the sheet lands on its page. Nobody touches anything.
  {
    const f = await file('button'), repaint = (root: Any): void => { for (const n of [root, ...root.findAll(() => true)]) for (const k of ['fills', 'strokes']) if (Array.isArray(n._own[k])) n._own[k] = n._own[k].map((p: Any) => { const id = p.boundVariables?.color?.id, v = id && f.host.valueAt(n, id); if (!v) return p; painted++; return { ...p, color: { r: v.r, g: v.g, b: v.b }, opacity: v.a ?? 1 }; }); };
    let painted = 0; const all = (): void => { for (const p of f.host.pages) for (const c of p.children) if (c.type === 'FRAME') repaint(c); }, put = f.page.appendChild;
    f.host.wait = all; Object.defineProperty(f.page, 'appendChild', { configurable: true, value: (c: Any) => { put(c); all(); } });
    const kept: string[] = []; for (let i = 0; i < 4; i++) { const o = await f.draw(); kept.push(...o.kept); }
    is([painted > 0, kept, copies(f), await sheetsRead(f.sheets())], [true, [], 0, 'same'], '#6887 untouched/drawn four times while Figma repaints it: no copy, and it reads as nobody’s');
  }
  // Somebody else's edit, which reaches this computer only once the draw hands the thread back (a real file, 2026-12-30).
  for (const which of ['old', 'new', 'nobody'] as const) {
    const f = await file('button'); await f.draw(); const old = f.sheets(); let waits = 0;
    const settle = async (): Promise<void> => { waits++; const s = which === 'old' ? old : f.page.children.find((x: Any) => / usage$/.test(x.name) && x !== old); if (which !== 'nobody') retype(f, typeable(s, false)[0]); };
    const again = (): Promise<Any> => drawDocPanel(f.api, f.set, def('button'), { names, settle: async () => { waits++; } });
    await drawDocPanel(f.api, f.set, def('button'), { names, settle }); await again(); await again();
    is([waits > 1, holding(f), copies(f)], [true, which === 'nobody' ? 0 : 1, which === 'nobody' ? 0 : 1], `#6887 late/${which === 'nobody' ? 'nobody’s: the wait leaves no copy' : `an edit of the ${which} sheet that arrives as the draw ends is kept, as one copy`}`);
  }
  {
    // The set itself, changed by somebody else as the draw ends: the sheet follows one that was moved, and one whose variants changed is due.
    const f = await file('button'); await f.draw(); const at0 = at(f.sheets());
    await drawDocPanel(f.api, f.set, def('button'), { names, settle: async () => { f.set.x += 300; } });
    is([at(f.sheets()), await f.due()], [[at0[0] + 300, at0[1]], 0], '#6887 late/a set moved as the draw ends has its sheets under it');
    const shown = f.sheets().findAll((x: Any) => x.name === 'specimen').map((x: Any) => x.mainComponent), was = await f.due();
    await drawDocPanel(f.api, f.set, def('button'), { names, settle: async () => { const gone = f.set.children.find((m: Any, i: number) => i > 0 && shown.includes(m)); f.set._kids.splice(f.set._kids.indexOf(gone), 1); } });
    is([was, await f.due()], [0, 1], '#6887 late/a variant removed as the draw ends leaves the sheets due');
    await f.draw(); is([await f.due(), copies(f)], [0, 0], '#6887 late/and the next draw settles it, with no copy');
  }
  {
    // The first sheets a set gets replace nothing, so nothing is waited for.
    const f = await file(); let waits = 0; await drawDocPanel(f.api, f.set, def('divider'), { names, settle: async () => { waits++; } });
    is(waits, 0, '#6887 late/a first draw doesn’t wait');
  }
  // Not a word of a text only: a layer somebody put on the new sheet, a color, a layer they took out.
  for (const [what, act] of [
    ['a layer added', (f: F, s: Any) => { const t = f.host.node('RECTANGLE'); s.appendChild(t); }],
    ['a row recolored', (_f: F, s: Any) => { typeable(s.children[0], false).at(-1).fills = []; }],
    ['a section renamed', (_f: F, s: Any) => { s.findAll((x: Any) => x.name === 'Properties' && x.type === 'FRAME')[0].name = 'Our properties'; }],
  ] as [string, (f: F, s: Any) => void][]) {
    const f = await file(); await f.draw(); const old = f.sheets(); let done = false;
    f.host.wait = () => { const s = f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0]; if (!done && s?.children.at(-1)?.findAll((x: Any) => x.name === 'Accessibility').length && s.children[0].findAll((x: Any) => x.name === 'Properties').length) { done = true; act(f, s); } };
    await f.draw(); f.host.wait = null;
    const mine = f.sheets(), o = await f.draw();
    is([done, o.kept, mine.removed], [true, ['Divider usage (edited)'], false], `#6887 new/${what} while it is drawn: the next draw keeps it`);
  }
  // A draw that fails after somebody typed on the new sheet leaves it, and says so; one nobody touched leaves nothing.
  for (const typed of [true, false]) {
    const f = await file(); await f.draw(); const old = f.sheets(), was = f.host.pages.flatMap((p: Any) => p.children).length; let said = '';
    f.host.failInstance = 30;
    f.host.wait = () => { const s = f.host.pages.flatMap((p: Any) => p.findAll((x: Any) => / usage$/.test(x.name) && x !== old && x.type === 'FRAME'))[0], t = s && typeable(s, false)[0]; if (typed && t && !holding(f)) retype(f, t); };
    try { await f.draw(); } catch (e) { said = leftLine(e, 'divider').join(); } f.host.wait = null; f.host.failInstance = Infinity;
    is([holding(f), said.includes('so it is kept as "Divider usage (edited)"'), old.removed, f.host.pages.flatMap((p: Any) => p.children).length - was], [typed ? 1 : 0, typed, false, typed ? 1 : 0], `#6887 stopped partway/${typed ? 'a new sheet somebody typed on stays, and the run says so' : 'one nobody touched is taken back whole'}`);
  }
}
{
  // #6886, owner decision 2026-12-29: words typed on an example are an edit of its sheet.
  const f = await file('button'), examples = async (): Promise<Any[]> => { await f.draw(); return typeable(f.sheets(), true); };
  const all = await examples(), s = f.sheets();
  const same = await usageUnedited(null, s), missed: string[] = [];
  for (const t of all) { const was = t.characters; retype(f, t); if (await usageUnedited(null, s)) missed.push(`${t.parent.name}/${t.name}`); retype(f, t, was); }
  is([all.length > 10, same, missed, await usageUnedited(null, s)], [true, true, [], true], `#6886 usage/each of ${all.length} words on its examples counts, and put back it doesn’t`);
  // The sheets a build before drew: whatever their print says, no build wrote a word on an example.
  retype(f, all[0]); s.setSharedPluginData(DOC_PANEL_NS, 'docExamples', '');
  const reads: unknown[] = [await sheetsRead(s)];
  s.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PRINT, await printV5(s)); reads.push(await sheetsRead(s));
  is(reads, ['edited', 'edited'], '#6886 earlier build/a retyped example is known to be somebody’s');
  const o = await f.draw();
  is([o.kept, s.removed, holding(f)], [['Buttons usage (edited)'], false, 1], '#6886 usage/and the next draw keeps the sheet');
}
{
  // Nobody typed: no copy, however often it is drawn, whatever happens to the component meanwhile.
  const f = await file('button'); await f.draw();
  const kept: string[] = [];
  for (const [what, act] of [
    ['drawn again', () => undefined],
    // Figma carries a component's new words to its copies; the stand-in copies once, so it is written here.
    ['its component reworded', () => { for (const n of [...f.set.children, ...f.sheets().findAll((x: Any) => x.name === 'specimen')]) for (const t of n.findAll((x: Any) => x.type === 'TEXT' && !String(x.characters).startsWith('Sample'))) t._own.characters = 'New label'; for (const [k, d] of Object.entries((f.set.componentPropertyDefinitions ?? {}) as Record<string, Any>)) if (d.type === 'TEXT') { const old = d.defaultValue; d.defaultValue = 'New label'; for (const x of f.sheets().findAll((y: Any) => y.name === 'specimen')) if (x.componentProperties[k].value === old) x._retype(k, 'New label'); } }],
    ['its component gone from the file', () => { f.host.unreadable = (m) => !!m && f.set.children.includes(m); }],
  ] as [string, () => void][]) { act(); const o = await f.draw(); f.host.unreadable = null; if (o.kept.length || !o.replaced) kept.push(`${what}: ${o.kept}`); }
  is([kept, copies(f)], [[], 0], '#6886 untouched/a sheet nobody typed on leaves no copy: drawn again, its component reworded, or its component unreadable');
  // Its component can't be read, and nothing says what the examples said: kept, and not called edited.
  const s = f.sheets(); s.setSharedPluginData(DOC_PANEL_NS, 'docExamples', ''); f.host.unreadable = (m) => !!m && f.set.children.includes(m);
  is(await sheetsRead(s), 'unsure', '#6886 can’t be told/an example with no component to read, on a sheet that didn’t record its words');
  f.host.unreadable = null;
}
{
  // Every component's sheets, just drawn, read as nobody's: one that didn't would leave a copy at each update.
  const f = await file(), host = f.host, brand = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, wrong: string[] = []; let n = 0;
  for (const d of componentDefs.filter((x) => leadsPanel(x.id))) {
    const set = setInDocs(host, f.page, d.id, brand, (_: unknown, k: number) => k < 24); await drawDocPanel(f.api, set, d, { names });
    const s = f.page.children.find((x: Any) => readPanelTag(x)?.def === d.id), was = s && await sheetsRead(s);
    n++; if (was !== 'same') wrong.push(`${d.id}: ${was}`);
    s?.remove(); set.remove();
  }
  ok(n > 30 && !wrong.length, `#6887 fresh/none of ${n} components’ new sheets reads as somebody’s (${wrong.join(', ') || 'none'})`);
}
// ── Variants (#7135) ──
{
  // The checkerboard under a Veil is Prism3's work, and what somebody does to it is theirs.
  const f = await file('veil'); await f.draw();
  const boards = (): Any[] => f.sheets().findAll((n: Any) => n.name === 'See-through');
  const first = [boards().length > 0, await sheetsRead(f.sheets())], again = await f.draw();
  is([first, again.replaced, again.kept], [[true, 'same'], 1, []], 'Variants/the checkerboard under a Veil reads as nobody’s, and the next draw replaces it');
  f.host.svgGroup = true; await f.draw();
  is([boards()[0].children[0].type, await sheetsRead(f.sheets()), (await f.draw()).kept], ['GROUP', 'same', []], 'Variants/and so it does where Figma puts its shape in a group');
  f.host.svgGroup = false; f.host.refuseSvg = true;
  const plain = await f.draw().catch(() => null);
  is([plain?.drawn, boards().length, f.sheets().findAll((n: Any) => n.name === 'specimen').length > 9, plain?.misses.includes('the checkerboard under veil'), await sheetsRead(f.sheets())], [true, 0, true, true, 'same'], 'Variants/where Figma refuses it, the examples are on the plain ground, and the run says so');
  f.host.refuseSvg = false; await f.draw();
  boards()[0].children[0].fills = [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }];
  const o = await f.draw();
  is([o.replaced, o.kept.length], [0, 1], 'Variants/one somebody recolored: the sheets are set aside whole');
}
{
  // The sample sentence on an example that shows how much text fits (step 4) is Prism3's as it wrote it, and a person's in any other words.
  for (const id of ['tabs', 'button']) {
  const f = await file(id), fits = (): Any[] => f.sheets().findAll((n: Any) => n.name === 'Measured').map((n: Any) => n.findAll((x: Any) => x.name === 'specimen')[0]), label = (e: Any): Any => e.findAll((t: Any) => t.type === 'TEXT' && String(t.componentPropertyReferences?.characters).startsWith('label')).at(-1);
  const type = (t: Any, to: string): void => { f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = to; };
  await f.draw();
  is([fits().length > 1, String(label(fits()[0]).characters).startsWith('Sample text'), await sheetsRead(f.sheets()), await f.due()], [true, true, 'same', 0], `Variants/${id}: the sample sentence reads as nobody’s, and the sheets aren’t due again`);
  const again = await f.draw();
  is([again.replaced, again.kept.length], [1, 0], `Variants/${id}: and the next draw replaces it`);
  for (const [what, to] of [['their own words', 'Email me the receipt'], ['the component’s own word', id === 'tabs' ? 'Tab' : 'Button'], ['less of the sentence', 'Sample text']] as const) {
    type(label(fits()[0]), to);
    const o = await f.draw();
    is([o.replaced, o.kept.length], [0, 1], `Variants/${id}: ${what} typed over the sample sentence, the last of them: the sheets are set aside whole`);
  }
  if (id === 'tabs') {
    // Every one of them back to the component's own word: nothing then differs from an example the sheets show elsewhere.
    for (const t of fits()[0].findAll((x: Any) => x.type === 'TEXT' && String(x.componentPropertyReferences?.characters).startsWith('label'))) type(t, 'Tab');
    is(await sheetsRead(f.sheets()), 'edited', 'Variants/tabs: the component’s own word typed back in every item is somebody’s');
  }
  // The number is out of date when its type or the room around it moves.
  if (id === 'tabs') continue;
  const text = label(f.set.children[0]), moves: [string, Any, string, unknown][] = [['a bigger type', text, 'fontSize', 30], ['another font', text, 'fontName', { family: 'Georgia', style: 'Regular' }], ['wider tracking', text, 'letterSpacing', { unit: 'PIXELS', value: 3 }], ['more padding', f.set.children[0], 'paddingLeft', 40]];
  for (const [what, n, k, v] of moves) { const had = n._own[k]; n._own[k] = v; const due = await f.due(); n._own[k] = had; is([due, await f.due()], [1, 0], `due/${what} on the component makes the sheets due, and put back they aren’t`); }
  }
}
{
  // A PART SOMEBODY SWITCHES on an example is theirs, in Optional parts and Right to left only (#7246, Q5 A).
  const f = await file('text-field'), of = (title: string): Any[] => f.sheets().findAll((n: Any) => n.name === title && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'specimen'), key = (e: Any, name: string): string => Object.keys(e.componentProperties).find((k) => k.split('#')[0] === name)!;
  const flip = (e: Any, name: string): void => { const k = key(e, name); e._asInstance(e.mainComponent, { ...e.componentProperties, [k]: { ...e.componentProperties[k], value: !e.componentProperties[k].value } }); };
  await f.draw();
  const on = of('Optional parts').find((e) => e.componentProperties[key(e, 'message')].value && !e.componentProperties[key(e, 'leading icon')].value), reads = async (e: Any, name: string): Promise<string> => { flip(e, name); const was = await sheetsRead(f.sheets()); flip(e, name); return was; };
  is([await sheetsRead(f.sheets()), await reads(on, 'message'), await reads(on, 'leading icon'), await sheetsRead(f.sheets()), await reads(of('Sizes')[0], 'message'), await reads(of('States')[3], 'leading icon')], ['same', 'edited', 'edited', 'same', 'same', 'same'], 'Variants/a part somebody switches on or off in Optional parts is theirs, put back it’s nobody’s, and in any other table it is the set’s');
  // An update changes which parts are on by default: the copies follow, and that is nobody's.
  const defs = f.set.componentPropertyDefinitions as Record<string, Any>, k = Object.keys(defs).find((x) => x.startsWith('leading icon'))!, had = defs[k].defaultValue;
  const theirs = f.sheets().findAll((e: Any) => e.name === 'specimen' && e.componentProperties[k].value === had);
  defs[k].defaultValue = !had; for (const e of theirs) e._retype(k, !had);
  is([theirs.length > 5, await sheetsRead(f.sheets())], [true, 'same'], 'Variants/a part’s default changes, and the examples that follow it are nobody’s');
  defs[k].defaultValue = had; for (const e of theirs) e._retype(k, had);
  flip(on, 'message');
  const o = await f.draw();
  is([o.replaced, o.kept.length], [0, 1], 'Variants/a part somebody switched: the sheets are set aside whole');
  // Where the part is a property of the variants, another variant says it: Button's icons.
  const b = await file('button'); await b.draw();
  const parts = (): Any[] => b.sheets().findAll((n: Any) => n.name === 'Optional parts' && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'specimen'), one = parts()[0], main = one.mainComponent, go = (from: string, to: string): Any => b.set.children.find((m: Any) => m.name === main.name.replace(from, to));
  const as = async (m: Any): Promise<string> => { one._asInstance(m, one.componentProperties); const was = await sheetsRead(b.sheets()); one._asInstance(main, one.componentProperties); return was; };
  is([/leading icon=true/.test(main.name), await as(go('leading icon=true', 'leading icon=false')), await as(go('trailing icon=false', 'trailing icon=true')), await as(go('state=rest', 'state=hover')), await sheetsRead(b.sheets())], [true, 'edited', 'edited', 'same', 'same'], 'Variants/and so is one switched by choosing another variant, while another state is the set’s');
}
{
  // The part Prism3 set in an example is Prism3's as it set it, and a person's in any other state (Q3 C).
  const f = await file('checkbox-row'), box = (e: Any): Any => e.findAll((n: Any) => n.componentProperties?.state)[0];
  await f.draw();
  const states = (): Any[] => f.sheets().children.find((n: Any) => n.name === 'Variants').findAll((n: Any) => n.name === 'States' && n.type === 'FRAME')[0].findAll((n: Any) => n.name === 'specimen');
  is([new Set(states().map((e) => box(e).componentProperties.state.value)).size > 1, await sheetsRead(f.sheets())], [true, 'same'], 'Variants/the boxes Prism3 set read as nobody’s');
  const again = await f.draw();
  is([again.replaced, again.kept.length], [1, 0], 'Variants/and the next draw replaces them');
  {
    // An update renames a value, or the property, on the component and on every copy. Before the file has that update, its copies have the old name.
    const list = COMPONENT_RENAMES as ComponentRename[], had = list.length, boxes = (): Any[] => states().map((e) => e.findAll((n: Any) => n.componentProperties?.selection)[0]), reads: string[] = [];
    const rename = (from: string, to: string, value?: [string, string]): void => { for (const b of boxes()) b._asInstance(b.mainComponent, Object.fromEntries(Object.entries(b.componentProperties as Record<string, Any>).map(([k, p]) => (k === from ? [to, value && p.value === value[0] ? { ...p, value: value[1] } : p] : [k, p])))); };
    list.push({ def: 'checkbox-control', kind: 'value', axis: 'selection', from: 'unchecked', to: 'off', issue: 1 }); reads.push(await sheetsRead(f.sheets()));
    rename('selection', 'selection', ['unchecked', 'off']); reads.push(await sheetsRead(f.sheets()));
    list.push({ def: 'checkbox-control', kind: 'axis', from: 'state', to: 'phase', issue: 1 }); reads.push(await sheetsRead(f.sheets()));
    rename('state', 'phase'); reads.push(await sheetsRead(f.sheets()));
    const one = f.sheets().findAll((n: Any) => n.componentProperties?.phase)[0]; one._asInstance(one.mainComponent, { ...one.componentProperties, phase: { type: 'VARIANT', value: 'hover' } }); reads.push(await sheetsRead(f.sheets()));
    list.length = had;
    is(reads, ['same', 'same', 'same', 'same', 'edited'], 'Variants/a box whose value an update renamed, or its property, is still Prism3’s, before that update and after, and a person’s change to it is still theirs');
    f.sheets().remove(); await f.draw();
  }
  for (const [what, at, to] of [['in another state', 0, { state: 'hover' }], ['back as its component has it', 7, { selection: 'unchecked', state: 'rest' }]] as const) {
    box(states()[at]).setProperties(to);
    const o = await f.draw();
    is([o.replaced, o.kept.length], [0, 1], `Variants/a box somebody set ${what}: the sheets are set aside whole`);
  }
}
{
  const plain = (EXAMPLE_BRANDS_JSON as unknown as Record<string, BrandInput>).harbor, brand = { ...plain, id: 'harbor-arabic', typography: { ...plain.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: ['text-field'] } as unknown as BrandInput, files = arabicFiles(brandTheme(brand as never));
  const rtl = (id: string): boolean => id === 'text-field';
  const field = async (): Promise<F & { arrive(): Any; follow(): Promise<Any>; variants(): Any; kept(): Any[] }> => {
    const host = wholeFile((f) => files[f] ?? JSON.parse(readFileSync(join(HERE, '../../packages/engine/out/figma/harbor', f), 'utf8'))), page = host.page('↳ Text field'), parts = host.page('↳ File Components');
    host.current = page;
    const set = setInDocs(host, page, 'text-field', brand); Object.assign(set._own, { x: 100, y: 200, width: 900, height: 400 });
    const api = laid(host.api), opts = { names, rtl }, sheets = (): Any => page.children.find((n: Any) => readPanelTag(n)?.state === 'live');
    return { host, page, parts, api, set, sheets, draw: () => drawDocPanel(api, set, def('text-field'), opts), due: async () => docPanelDue(api, set, planUsage(def('text-field'), { modes: (await usageModes(api)).modes, ...opts })),
      arrive: () => { const t = turnedInDocs(host, page, 'rtl/text-field', brand); Object.assign(t._own, { x: -2000, y: 200, width: 900, height: 400 }); return t; }, follow: () => followTurned(api, 'rtl/text-field', opts),
      variants: () => sheets().children.find((n: Any) => n.name === 'Variants'), kept: () => page.findAll((n: Any) => readPanelTag(n)?.state === 'kept') };
  };
  {
    // Closing the plugin leaves the page as it is at that wait, so at none of them is there a loose text that was made to measure with (step 4).
    const left: string[] = [], waits: number[] = [], start = (t: unknown): boolean => String(t).startsWith('Sample');
    for (const f of [await file('button'), await file('tabs')]) {
      let n = 0;
      f.host.wait = (call) => { n++; for (const t of f.page.children) if (t.type === 'TEXT' && start(t.characters)) left.push(`wait ${n}, ${call}: ${t.characters}`); };
      await f.draw(); f.host.wait = null; waits.push(n);
      if (!f.sheets().findAll((t: Any) => t.type === 'TEXT' && start(t.characters)).length) left.push('no sentence drawn');
    }
    is([waits.every((n) => n > 50), left], [true, []], `fits/closed at any of ${waits.join(' and ')} waits, the plugin leaves no text it measured with on the page`);
  }
  const sec = (f: { variants(): Any }): Any => f.variants().findAll((n: Any) => n.name === 'Right to left' && n.type === 'FRAME')[0], words = (n: Any): Any[] => n.findAll((t: Any) => t.type === 'TEXT'), own = (f: F, t: Any, to: string): void => { f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`); t.characters = to; };
  {
    const f = await field(); await f.draw();
    is([await f.due(), !!sec(f)], [0, false], 'Variants/drawn before its right-to-left set is there: no section, and not due for ever');
    f.arrive();
    is(await f.due(), 1, 'Variants/a right-to-left set that arrives makes the sheets due');
    const o = await f.follow();
    is([o?.drawn?.replaced, o?.drawn?.kept, !!sec(f), await f.due(), await sheetsRead(f.sheets()), await f.follow()], [1, [], true, 0, 'same', null], 'Variants/and they’re drawn again with it, read as nobody’s, and only once');
    is([(await f.draw()).replaced, f.kept().length], [1, 0], 'Variants/the next draw replaces them: the sample Arabic is no edit');
  }
  {
    // An update changes a word of the component: what the sheet says in Arabic is still Prism3's.
    const f = await field(), t = f.arrive(); await f.draw();
    for (const x of t.findAll((n: Any) => n.type === 'TEXT' && n.characters === 'Label')) x._own.characters = 'Selected option';
    for (const s of sec(f).findAll((n: Any) => n.name === 'specimen')) for (const x of words(s)) if (x.characters === 'التسمية') x._own.characters = 'الخيار المحدد';
    is(await sheetsRead(f.sheets()), 'same', 'Variants/its component’s words change: an example that follows them is no edit');
  }
  {
    const f = await field(); f.arrive(); await f.draw();
    const e = sec(f).findAll((n: Any) => n.name === 'specimen')[0], k = Object.keys(e.componentProperties).find((x) => x.split('#')[0] === 'message')!, was = await sheetsRead(f.sheets());
    e._asInstance(e.mainComponent, { ...e.componentProperties, [k]: { ...e.componentProperties[k], value: true } });
    is([was, await sheetsRead(f.sheets())], ['same', 'edited'], 'Variants/a part somebody switches on a right-to-left example is theirs');
  }
  for (const [what, to] of [['their own Arabic', 'البريد'], ['the component’s English', 'Label']] as const) {
    const f = await field(); f.arrive(); await f.draw();
    own(f, words(sec(f).findAll((n: Any) => n.name === 'specimen')[0]).find((t: Any) => t.characters === 'التسمية'), to);
    const o = await f.draw();
    is([o.replaced, o.kept.length, f.kept().length], [0, 1, 1], `Variants/words typed on a right-to-left example, ${what}, are kept with the sheet`);
  }
  const notes: [string, (f: Awaited<ReturnType<typeof field>>) => void][] = [
    ['a word in the table', (f) => own(f, words(f.variants()).find((t: Any) => t.characters === 'focus visible'), 'keyboard focus')],
    ['the count', (f) => own(f, words(f.variants()).find((t: Any) => String(t.characters).startsWith('84 variants')), 'Ask the brand team.')],
    ['a note added beside the table', (f) => { const t = f.host.node('TEXT'); Object.assign(t._own, { name: 'note', characters: 'Ours' }); f.variants()._kids.push(t); t._setParent(f.variants()); }],
    ['an example taken out', (f) => f.variants().findAll((n: Any) => n.name === 'specimen')[5].remove()],
    ['the sheet moved out', (f) => { const v = f.variants(); f.page.appendChild(v); }],
  ];
  for (const [what, edit] of notes) {
    const f = await field(); f.arrive(); await f.draw(); edit(f);
    const o = await f.draw();
    is([o.replaced, o.kept.length], [0, 1], `Variants/${what}: the sheets are set aside whole`);
  }
  {
    const f = await field(); await f.draw(); own(f, words(f.variants()).find((t: Any) => t.characters === 'hover'), 'pointer over');
    const was = f.sheets().id; f.arrive();
    is([await f.follow(), f.sheets().id === was, f.kept().length], [{ due: 'text-field' }, true, 0], 'Variants/one somebody wrote on is left as it is when its right-to-left set is built, and the component is due');
  }
  {
    // A brand's own words are no edit of the sheet: it's drawn again with the right-to-left set, and they stay.
    const f = await field(); await f.draw();
    const own = f.sheets().findAll((n: Any) => n.name === 'Brand words: About')[0].children[0], key = Object.keys(own.componentProperties).find((k) => k.split('#')[0] === 'Description')!;
    for (const t of words(own)) f.host.loaded.add(`${t.fontName.family}|${t.fontName.style}`);
    own.setProperties({ [key]: 'How our brand uses a field.' }); f.arrive();
    const o = await f.follow();
    is([o?.drawn?.replaced, !!sec(f), words(f.sheets()).filter((t: Any) => t.characters === 'How our brand uses a field.').length, f.kept().length], [1, true, 1, 0], 'Variants/a brand’s own words stay when its right-to-left set is built, and the sheets are drawn again with it');
    const both = (): unknown[] => [!!f.variants().findAll((n: Any) => n.name === 'States')[0], !!sec(f), words(f.sheets()).filter((t: Any) => t.characters === 'How our brand uses a field.').length, f.kept().length], read = [await sheetsRead(f.sheets()), await f.due()];
    const again = await f.draw();
    is([read, both(), again.replaced, again.kept, await sheetsRead(f.sheets())], [['same', 0], [true, true, 1, 0], 1, [], 'same'], 'Variants/a brand’s words and Variants on one component: read as nobody’s edit, not due, and drawn again with both there');
  }
  {
    // #7135 with #7106: the sheets somebody dragged are drawn again by a build, not by Update file, and it says they went back.
    const f = await field(); await f.draw(); f.sheets().y = 5000; f.arrive();
    const o = await f.follow();
    is([panelItems(o?.drawn), at(f.sheets()), !!sec(f)], [['The usage sheet for text-field is back under its set. Somebody had moved one of the two'], [100, 760], true], '#7106 moved back/the sheets a right-to-left set has drawn again say so too');
    const g = await field(); await g.draw(); g.arrive();
    is(panelItems((await g.follow())?.drawn), [], '#7106 moved back/and say nothing where nobody moved them');
  }
  {
    const f = await field(); await f.draw(); writeUpdatesOff(f.set, 'designer');
    const was = f.sheets().id; f.arrive();
    is([await f.follow(), f.sheets().id === was], [null, true], 'Variants/a component whose updates are off is left alone when its right-to-left set is built');
  }
}
console.log(failed ? `\n${failed} FAILED of ${count}` : `\n✅ ALL PASS — ${count} assertions executed`);
if (failed) process.exit(1);
