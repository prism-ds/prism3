/**
 * #6758 — A LINK ON A USAGE SHEET FAILED THE WHOLE CHECK, THROUGH THE REAL `main.ts`: Figma lists what is set over a text style as
 * plain strings (`'HYPERLINK'`), its typings say `{ type }` objects, and the reader took the objects for granted.
 *
 *   npx tsx apps/plugin/test-text-overrides.ts
 *
 * THE FILE is `size-removal-world.ts`'s, with List item as it was before its text became a nested Title, so List item is due and
 * every usage sheet is read for an edit it would lose (`item-edits.ts`), and one sheet with a link in its text.
 *
 * INDEPENDENCE (docs/34): what is read is what `main.ts` posted. The two shapes, the two prints an older build recorded and
 * each sentence are typed here.
 *
 * Mutations this fails by name:
 *   · `o.type` read off a string again (`overrideTypes`, `member-baseline.ts`) → `strings/link`, `strings/variant`, `strings/older print`;
 *   · an entry in neither shape dropped, or taken for no edit (`UNKNOWN_OVERRIDE` in `emphasisOf`) → `unknown/…`;
 *   · only names starting `SEMANTIC` kept (`emphasisOf`) → `unknown/a kind it adds later`;
 *   · a tag that can't be read taken for none (`tagOn`) → `sheet unread/tag`; only the first unread sheet named → `sheet unread/each named`;
 *   · a sheet's read not caught (`edited` in `item-edits.ts`) → `sheet unread/named`, `sheet unread/others still read`;
 *   · a set's read not caught (`previewUpdate`) → `set unread/named`, `set half read/once`, `set unread/updated`;
 *   · a page's read not caught (`pageViews`) → `set unread/named`;
 *   · a set left in the answer once it threw (the lengths put back in `previewUpdate`) → `set thrown late/one list`;
 *   · an unread sheet failing the update's own pass: `rerecordDocPanels` → `sheet unread/updated`; `rerecordSpecPanels` → `spec sheet
 *     unread/updated`; `recordBarePrints` → `set unread/updated`;
 *   · the page read before the run not caught (`stoodOver`) → `page read again/…, data`; read after it (`settleRtlAfterUpdate`) →
 *     `page read again/…, id`; the row moved with no record of what lay over it → `page read again/row left`;
 *   · a stand-in typing the object shape again → `stand-ins/one shape`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { componentDefs } from '@prism3/engine/components';
import { LINKED, textStyleOverrides } from './text-override-shape';
import { listItemOwnText } from './list-item-own-text';
import { prebuildDependencies } from './src/build-deps';
import { DOC_PANEL_KEY, DOC_PANEL_NS, DOC_PANEL_PRINT, panelPrint } from './src/doc-panel';
import { FURNITURE_NS, RTL_HEADER } from './src/canvas-furniture';
import { HEADER_FOR_KEY } from './src/page-header';
import { SPEC_PANEL_KEY } from './src/spec-tag';
import { SPEC_PANEL_PRINT } from './src/spec-panel';
import { NS } from './src/persist-figma';
import { STAMP_KEY } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { overrideTypes, overStyle } from './src/member-baseline';
import { fingerprintOf } from './src/style-guide';
import { check, drop, finish, flat, j, make, ok, project, row, set, update, w } from './size-removal-world';

const ITEM = 'list-item', BOTH = ['tag', ITEM];
await prebuildDependencies(componentDefs.find((d) => d.id === ITEM)!, { defs: componentDefs, project, host: w.shim as never, build: make as never });
await make(listItemOwnText as never);
w.arm();

type Shape = (...types: Parameters<typeof textStyleOverrides>) => unknown;
const strings: Shape = textStyleOverrides, objects: Shape = (...types) => types.map((type) => ({ type }));
/** A usage sheet as Prism3 drew it, one List item on it, its text a link to a layer. `then` is what happened to it since. */
const sheet = async (name: string, list: unknown, then: (f: any, text: any) => void = () => {}): Promise<any> => {
  const f = w.shim.createFrame(); f.name = name; w.page.appendChild(f);
  const item = set(ITEM).children[0].createInstance(); item.name = 'item1'; f.appendChild(item); item.parent = f;
  let over: unknown = strings(...LINKED);
  const text: any = { id: `I${item.id};label`, type: 'TEXT', name: 'label', characters: 'See Button', visible: true, width: 60, height: 20, textStyleId: 'S:body', parent: item, children: undefined,
    getStyledTextSegments: () => [{ start: 0, end: 10, characters: 'See Button', hyperlink: { type: 'NODE', value: '1:2' }, textDecoration: 'UNDERLINE', textStyleOverrides: over }] };
  item.children = [text]; item.overrides = []; item.getMainComponentAsync = async () => null;
  f.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_KEY, j({ v: 1, def: 'tag', set: set('tag').id, state: 'live', id: f.id }));
  f.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_PRINT, await panelPrint(f));
  over = list; then(f, text);
  return f;
};
/** The check, over Tag and List item: why it failed, or how each set reads and what List item waits for. */
const read = async (...sheets: any[]): Promise<{ error: string; tag: any; item: any; why: string; refused: string; c: any }> => {
  const c = await check(BOTH);
  sheets.forEach(drop);
  return { error: c.error ?? '', tag: row(c, 'tag'), item: row(c, ITEM), why: (row(c, ITEM)?.reasons ?? []).join(' '), refused: j(c.refused), c };
};
const EDITED = 'It waits, because it would lose lines on a sheet edited by hand: "Tag usage"';
const refuseData = (n: any): void => { n._told = n.getSharedPluginData; n.getSharedPluginData = () => { throw new Error('in getSharedPluginData: not now'); }; };
const unreadable = (n: any, k: string): void => { Object.defineProperty(n, k, { configurable: true, get: () => { throw new Error(`in get_${k}: not now`); } }); };

/* ── both shapes ─────────────────────────────────────────────────────────────────────────────────────────── */
for (const [shape, of] of [['strings', strings], ['objects', objects]] as const) {
  const link = await read(await sheet('Tag usage', of(...LINKED)));
  ok(!link.error && !!link.tag && link.item?.blocked === false, `${shape}/link: a sheet with a link nobody touched is no edit, and the check answers for both sets (${link.error || link.why || 'none waits'})`);
  for (const [what, type] of [['bold', 'SEMANTIC_WEIGHT'], ['italic', 'SEMANTIC_ITALIC']] as const) {
    const r = await read(await sheet('Tag usage', of(...LINKED, type)));
    ok(!r.error && r.item?.blocked === true && r.why.includes(EDITED), `${shape}/${what}: one a person set over the style is an edit, and List item waits for it (${r.error || r.why || 'none waits'})`);
  }
  // On a variant's own text: a link by itself is not one of the three, and each of those is told from the others.
  const on = (...t: Parameters<Shape>): string => overStyle({ getStyledTextSegments: () => [{ textStyleOverrides: of(...t) }] });
  ok(j([on(), on('HYPERLINK'), on('SEMANTIC_WEIGHT'), on('SEMANTIC_ITALIC', 'HYPERLINK'), on('TEXT_DECORATION')]) === j(['', '', 'SEMANTIC_WEIGHT', 'SEMANTIC_ITALIC', 'TEXT_DECORATION']),
    `${shape}/variant: a link alone is no bold, italic or underline, and each of those is named (${j([on('HYPERLINK'), on('SEMANTIC_WEIGHT')])})`);
  // THE PRINTS THE BUILD BEFORE THIS RECORDED, typed from a run of it: the same now, so nothing drawn by it reads as edited.
  const t = { type: 'TEXT', name: 'x', characters: 'See Button', width: 60, height: 20, textStyleId: 'S:body', getStyledTextSegments: () => [{ start: 0, end: 10, textStyleOverrides: of(...LINKED, 'SEMANTIC_WEIGHT') }] };
  const print = await fingerprintOf(t as never, { bindings: true, overrides: true });
  ok(print === '87a9d855d5357f45', `${shape}/older print: a style-guide text prints as the build before this printed it (${print})`);
}
for (const [what, list] of [['a kind it adds later', [...LINKED, 'FONT_SIZE']], ['a number', [7]], ['no type', [{}]], ['nothing', [null]], ['not a list', 'HYPERLINK']] as const) {
  const r = await read(await sheet('Tag usage', list));
  ok(!r.error && r.item?.blocked === true && r.why.includes(EDITED), `unknown/${what}: a shape nobody knows never fails the check, and is taken for an edit (${r.error || r.why || 'none waits'})`);
}
ok(j(overrideTypes([{ get type() { throw new Error('no'); } }])) === '["UNKNOWN"]' && j(overrideTypes(undefined)) === '[]', 'unknown/throws: an entry that throws reads as unknown, and no list as none');

/* ── one sheet, or one set, that can't be read ───────────────────────────────────────────────────────────── */
{
  const bad = await sheet('Broken usage', strings(...LINKED), (f, text) => unreadable(text, 'name'));
  const r = await read(bad, await sheet('Tag usage', strings('SEMANTIC_WEIGHT')));
  ok(!r.error && r.item?.blocked === true && r.why.includes(`It waits for "Broken usage", because Prism3 couldn't read it (Error: in get_name: not now)`), `sheet unread/named: List item waits, with the sheet and the reason (${r.error || r.why})`);
  ok(r.tag?.blocked === false && r.why.includes(EDITED), `sheet unread/others still read: the edited sheet beside it is named too, and Tag is checked (${r.why})`);
}
{
  const say = (name: string): string => `It waits for "${name}", because Prism3 couldn't read it (Error: in get_name: not now)`;
  const bad = [await sheet('Broken one', strings(...LINKED), (_f, text) => unreadable(text, 'name')), await sheet('Broken two', strings(...LINKED), (_f, text) => unreadable(text, 'name'))];
  const r = await read(...bad);
  ok(!r.error && r.why.includes(say('Broken one')) && r.why.includes(say('Broken two')), `sheet unread/each named: two sheets that can't be read are both named (${r.error || r.why})`);
  // Its tag won't be read: Figma found the sheet by it, so it is unread, not untagged. A tag that isn't one is still none.
  const untold = await read(await sheet('Tag usage', strings('SEMANTIC_WEIGHT'), refuseData));
  ok(!untold.error && untold.item?.blocked === true && untold.why.includes('It waits for "Tag usage", because Prism3 couldn\'t read it (Error: in getSharedPluginData: not now)'), `sheet unread/tag: an edited sheet whose tag can't be read holds List item, named (${untold.error || untold.why || 'none waits'})`);
  const torn = await read(await sheet('Tag usage', strings('SEMANTIC_WEIGHT'), (f) => f.setSharedPluginData(DOC_PANEL_NS, DOC_PANEL_KEY, '{')));
  // So the item on it is a person's own copy, and its words hold List item by their page (#6701).
  ok(!torn.error && torn.item?.blocked === true && torn.why.includes('edited by hand on the items in the page ') && !torn.why.includes('Tag usage'), `sheet unread/no tag: a tag that isn't one is no sheet of Prism3's, so what was typed on it is a copy's (${torn.error || torn.why || 'none waits'})`);
}
{
  const m = set('tag').children[3];
  const id = m.id; unreadable(m, 'id');
  const r = await read();
  ok(!r.error && r.refused === j([{ def: 'tag', reason: `It waits, because Prism3 couldn't read it (Error: in get_id: not now)` }]) && !r.tag, `set unread/named: Tag waits, with its reason (${r.error || r.refused})`);
  ok(r.item?.blocked === false && r.item?.update === 12, `set unread/the rest: List item is checked as ever (${j(r.item)})`);
  Object.defineProperty(m, 'id', { configurable: true, enumerable: true, writable: true, value: id });
}
{
  // Read whole, then not: the part of the check after a set's own read is what fails.
  const st = set('tag'), was = Object.getOwnPropertyDescriptor(st, 'description');
  unreadable(st, 'description');
  const r = await read();
  ok(!r.error && !r.tag && r.c.sets.length === 1 && JSON.parse(r.refused).length === 1, `set half read/once: Tag is named once, as waiting, and is in no other list (${r.error || r.refused}, ${r.c.sets.map((x: any) => x.def)})`);
  // Ticked together: List item is updated, and Tag is left whole and named with why.
  // A sheet with no List item on it, which can't be read, holds nothing back, here or as the prints are noted (`recordBarePrints`).
  const plain = await sheet('Plain usage', strings('SEMANTIC_WEIGHT'), (f, text) => { f.children[0].name = 'other'; unreadable(text, 'id'); });
  const u = await update(r.c, null, BOTH), first = set(ITEM).children[0];
  drop(plain);
  ok(flat(first).some((n: any) => n.type === 'INSTANCE' && n.name === 'title') && u.lines.includes(`tag: not updated. It waits, because Prism3 couldn't read it (Error: in get_description: not now).`), `set unread/updated: a run with both ticked updates List item and names Tag (${j(u.lines).slice(0, 400)})`);
  if (was) Object.defineProperty(st, 'description', was); else delete st.description;
}
{
  // A throw once the set is in the answer takes it out again: each set is in one list, or the panel pairs the wrong ones.
  const targets = BOTH.map((id) => { const d = componentDefs.find((x) => x.id === id)!; return { def: id, plans: project(d) }; });
  const r = await previewUpdate(w.shim as never, targets, undefined, undefined, undefined, (p) => { if (p.set?.def === 'tag' && p.set.preview) throw new Error('late'); });
  ok(j([r.sets.map((x) => x.set), r.refused.map((x) => x.def)]) === j([[ITEM], ['tag']]), `set thrown late/one list: Tag is only among those that wait (${j([r.sets.map((x) => x.set), r.refused])})`);
}
/* ── the update's own second reads of the page ───────────────────────────────────────────────────────────── */
const stale = (id: string): void => { const m = set(id).children[0]; m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|')); };
for (const [what, spoil] of [['data', refuseData], ['id', (n: any) => unreadable(n, 'id')]] as const) {
  const pair = ['tag', 'tag-group'];
  {
    stale('tag-group');
    const st = set('tag'), was = Object.getOwnPropertyDescriptor(st, what === 'data' ? 'getSharedPluginData' : 'id')!;
    spoil(st);
    const c = await check(pair), u = await update(c, null, pair);
    Object.defineProperty(st, what === 'data' ? 'getSharedPluginData' : 'id', was);
    ok(!c.error && u.lines.some((l: string) => l.startsWith('tag-group: 1 updated in place')) && u.lines.some((l: string) => l.startsWith("tag: not updated. It waits, because Prism3 couldn't read it (")) && !u.lines.some((l: string) => l.startsWith('The update failed')),
      `page read again/set, ${what}: the other set is updated, and the one that can't be read is named (${u.headline}; ${j(u.lines).slice(0, 260)})`);
  }
  {
    stale('tag-group');
    const f = await sheet('Broken usage', strings(...LINKED), spoil);
    const c = await check(['tag-group']), u = await update(c, null, ['tag-group']);
    drop(f);
    ok(u.ok === true && u.lines.some((l: string) => l.startsWith('tag-group: 1 updated in place')), `page read again/sheet, ${what}: a sheet on the page that can't be read doesn't fail the update (${u.headline}; ${j(u.lines).slice(0, 260)})`);
  }
}
{
  // What lay over the right-to-left row could not be read before the run, so the row isn't moved for it after.
  const at = (name: string, y: number): any => { const f = w.shim.createFrame(); f.name = name; w.page.appendChild(f); f.x = 9000; f.y = y; f.resize(100, 100); return f; };
  const head = at('Right to left', 9000), behind = at('Mine', 9050), saved = (): number => w.shim._versions.length;
  head.setSharedPluginData(FURNITURE_NS, HEADER_FOR_KEY, RTL_HEADER);
  stale('tag-group');
  const c = await check(['tag-group']), told = behind.getSharedPluginData;
  // Unread until the run saves its version, right before it writes.
  const n = saved();
  behind._told = told;
  behind.getSharedPluginData = (...a: [string, string]) => { if (saved() === n) throw new Error('in getSharedPluginData: not now'); return told(...a); };
  const u = await update(c, null, ['tag-group']);
  ok(u.ok === true && saved() === n + 1 && head.y === 9000, `page read again/row left: the right-to-left row stays where it is (${head.y}; ${u.headline})`);
  drop(head); drop(behind);
}
{
  // The update reads each sheet again before it writes (`rerecordDocPanels`, `rerecordSpecPanels`): one it can't read keeps its record.
  for (const [kind, key, at] of [['sheet', DOC_PANEL_KEY, DOC_PANEL_PRINT], ['spec sheet', SPEC_PANEL_KEY, SPEC_PANEL_PRINT]] as const) {
    const print = '4:0000000000000000', f = await sheet('Broken usage', strings('SEMANTIC_WEIGHT'), (x) => {
      const tag = x.getSharedPluginData(DOC_PANEL_NS, DOC_PANEL_KEY);
      for (const k of [DOC_PANEL_KEY, DOC_PANEL_PRINT]) x.setSharedPluginData(DOC_PANEL_NS, k, '');
      x.setSharedPluginData(DOC_PANEL_NS, key, tag); x.setSharedPluginData(DOC_PANEL_NS, at, print);
    });
    const m = set('tag').children[0];
    m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
    const c = await check(['tag']);
    unreadable(f.children[0].children[0], 'id');
    const u = await update(c, null, ['tag']);
    ok(row(c, 'tag')?.update === 1 && u.ok === true && f.getSharedPluginData(DOC_PANEL_NS, at) === print, `${kind} unread/updated: the set is updated, and the sheet is left as it is (${u.headline}; ${j(u.lines).slice(0, 300)})`);
    drop(f);
  }
}

/* ── the stand-ins ───────────────────────────────────────────────────────────────────────────────────────── */
{
  const here = new URL('.', import.meta.url).pathname;
  const typed = readdirSync(here).filter((f) => f.endsWith('.ts') && !['test-text-overrides.ts', 'text-override-shape.ts'].includes(f))
    .flatMap((f) => readFileSync(here + f, 'utf8').split('\n').flatMap((l, i) => (/textStyleOverrides\s*[:=]\s*(?!textStyleOverrides\()[^;]*(\[|\{)\s*(\{|'|\[)/.test(l) || /\{\s*type:\s*'(SEMANTIC_|HYPERLINK|TEXT_DECORATION)/.test(l) ? [`${f}:${i + 1}`] : [])));
  ok(!typed.length, `stand-ins/one shape: every text stand-in takes it from text-override-shape.ts (${typed.join(', ') || 'none types its own'})`);
}
finish();
