/**
 * Remap's matches that were never applied (#5563, R5 A): what is kept, what is offered, and what fits a fresh scan.
 *
 *   npx tsx apps/studio/test-remap-left.ts
 *
 * INDEPENDENCE (docs/34). The brand is four roles and two modes, typed here with every expected match, count and entry. The storage
 * (`apps/plugin/src/kept-edits.ts`) has its own suite, `apps/plugin/test-kept-edits.ts`.
 *
 * Mutations this fails by name (`state/remap-left.ts`): a list with no answer of its own kept → `kept/…`; a skip not kept → `back/…`; the
 * file's own saved matches filled in on the way back → `back/a value cleared …`; `lost` always 0 → `back/…`; an offer in the same place left
 * listed → `book/one for each frame …`; one of another file taken for this one's → `book/another file …`; `state` before the session is known →
 * `book/early …`; a discard that can't be undone → `book/discard …`; a malformed entry read → `book/what does not read …`; a stopped scan's unread matches
 * counted as lost → `stopped/what it did not reach …`; `unread` left out of `decidedOf` → `stopped/one answer …`, its skips → `stopped/a skip … with an answer too`; unread matches counted only where ticked →
 * `stopped/unticking …`; an answered row's old match kept beside
 * the new one → `stopped/a row that turns up …`.
 */
import { KEEP_DAYS } from '../plugin/src/kept-edits';
import { REMAP_COPY, closeness, matchRows, rowNow, savedPicks, type LayerScan, type MatchRow, type MatchTargets, type Picks, type SavedMatch } from './src/state/remap';
import { createLeftBook, decidedOf, leftBack, leftOf, readAgain, type Left, type Unread } from './src/state/remap-left';

let failed = 0, executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}\n      want: ${JSON.stringify(b)}`); }
};
const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });
const role = (name: string, light: string, scopes = ['FRAME_FILL', 'SHAPE_FILL']): MatchTargets['variables'][number] => ({ id: `V:${name}`, name: `b/color/${name}`, resolvedType: 'COLOR', variableCollectionId: 'c', scopes, valuesByMode: { l: rgb(light) } });
const brand = (page = '#ffffff'): MatchTargets => ({
  root: 'b', collections: [{ id: 'c', defaultModeId: 'l', modes: [{ modeId: 'l', name: 'light' }] }], textStyles: [], effectStyles: [],
  variables: [role('background/primary', page), role('background/secondary', '#eeeeee'), role('text/primary', '#101010', ['TEXT_FILL']), role('text/secondary', '#5a5a5a', ['TEXT_FILL'])],
});
type Row = LayerScan['values'][number];
const val = (use: Row['use'], value: string, layers: number[]): Row => ({ category: 'color', use, value, binding: { kind: 'raw' }, layers: layers.length, refs: layers.map((layer) => ({ layer, fields: ['fills'] })) });
const scanOf = (values: Row[], scope: LayerScan['scope'] = { from: 'selection', ids: ['1:1'] }): LayerScan => ({
  scope, partial: false, unreadable: [], unreadPages: [], values, coverage: { pages: 1, pagesRead: 1, layers: 6, open: 6, marks: { instance: 0, hidden: 0, locked: 0, original: 0, final: 0 } },
  places: [{ page: 'p', modes: { c: 'l' }, marks: [] }], layers: Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, place: 0 })),
});
const include = { hidden: false, locked: false };
/** White, a near white and an ink with two close roles: Auto match takes white and leaves the others to somebody. */
const values = [val('frame', '#ffffff', [0, 1]), val('frame', '#f0f0f0', [2]), val('text', '#101010', [3])];
const list = (vs = values, saved: SavedMatch[] = [], t = brand()) => { const scan = scanOf(vs); return { scan, t, rows: matchRows(scan, new Set(), t, include, saved) }; };
const [white, near, ink] = list().rows as [MatchRow, MatchRow, MatchRow];
const decided = (picks: Picks, auto = false, l = list(), off: ReadonlySet<'color'> = new Set(), unread: Unread = { matches: [], skips: [] }) => leftOf({ asked: { scope: 'selection', name: 'Cart' }, scan: l.scan, include, rows: l.rows, off, picks, auto, unread }, 1000);
const used: Picks = new Map([[near.key, 'V:background/secondary'], [white.key, null]]);

const left = decided(used, true)!;
eq([left.name, left.scope, left.read, left.auto, left.count], ['Cart', 'selection', { from: 'ids', ids: ['1:1'] }, true, 2], '#5563 kept/the frame, the same layers to read again, and how many matches there were');
eq([left.matches.map((m) => [m.value, m.role]), left.skips], [[['#f0f0f0', 'b/color/background/secondary'], ['#101010', 'b/color/text/primary']], [white.key]], '#5563 kept/each match by its role\'s name, Auto match\'s too, and each skip');
eq([decided(new Map()), decided(new Map([[white.key, null]]))], [null, null], '#5563 kept/a list nobody has matched anything on is nothing to keep');
const fromFile = left.matches;
const filled = list(values, fromFile);
eq(decided(savedPicks(filled.rows), false, filled), null, '#5563 kept/nor is one that only shows what the file already holds');
eq(decided(new Map([...savedPicks(filled.rows), [near.key, null]]), false, filled)?.count, 1, '#5563 kept/but one of those cleared is an answer');
eq(decided(used, true, list(), new Set(['color'])), null, '#5563 kept/a category unticked takes its matches out of the count');
eq([readAgain(scanOf([], { from: 'whole-file', ids: [] })), readAgain(scanOf([], { from: 'current-page', ids: ['p'] }))], [{ from: 'whole-file' }, { from: 'ids', ids: ['p'] }], '#5563 again/a page is read again by its id, whichever page is in view');

const come = (l: ReturnType<typeof list>, from = left) => { const b = leftBack(from, l.scan, new Set(), l.t, l.rows); return [l.rows.map((r) => { const now = rowNow(r, b.picks, from.auto); return [r.value, now.picked?.id ?? null, closeness(r, now)]; }), b.lost]; };
eq(come(list()), [[['#ffffff', null, 'Same value'], ['#f0f0f0', 'V:background/secondary', 'Close · ΔE 0.4'], ['#101010', 'V:text/primary', 'Same value']], 0], '#5563 back/the same frame has every match and every skip again, and none is called saved');
eq(come(list([values[0]!, values[2]!])), [[['#ffffff', null, 'Same value'], ['#101010', 'V:text/primary', 'Same value']], 1], '#5563 back/a value that has gone from the frame is counted as one that no longer fits');
const moved = { ...brand(), variables: brand().variables.map((v) => (v.id === 'V:background/secondary' ? role('background/secondary', '#dddddd') : v)) };
eq(come(list(values, [], moved)).slice(1), [1], '#5563 back/nor does a role that is now another color');
const hand = decided(new Map([[ink.key, 'V:text/secondary']]))!;
eq(come(list(values, fromFile), hand)[0], [['#ffffff', null, 'Same value'], ['#f0f0f0', null, 'Close · ΔE 0.4'], ['#101010', 'V:text/secondary', come(list(), hand).flat(2)[8]]], '#5563 back/a value cleared from what the file holds stays cleared, and a role chosen over it stands');

// A STOPPED SCAN read the skipped white and nothing else.
{
  const l = list([values[0]!]), scan = { ...l.scan, partial: true }, got = leftBack(left, scan, new Set(), l.t, l.rows);
  eq([got.lost, got.unread.matches.map((m) => m.value), got.unread.skips], [0, ['#f0f0f0', '#101010'], []], '#5563 stopped/what it did not reach is not called a match that no longer fits');
  const first = list([values[2]!]), skip = leftBack(left, { ...first.scan, partial: true }, new Set(), first.t, first.rows);
  eq([skip.lost, skip.unread.matches.map((m) => m.value), skip.unread.skips], [0, ['#f0f0f0'], [white.key]], '#5563 stopped/nor is a skip it did not reach let go');
  const one = decided(new Map([[white.key, 'V:background/primary']]), false, l, new Set(), got.unread)!;
  eq([one.count, one.matches.map((m) => [m.value, m.role]), one.skips], [3, [['#ffffff', 'b/color/background/primary'], ['#f0f0f0', 'b/color/background/secondary'], ['#101010', 'b/color/text/primary']], []], '#5563 stopped/one answer on the shorter list keeps every match it did not reach');
  eq(decided(new Map(), false, l, new Set(), got.unread)?.count, 2, '#5563 stopped/and so does clearing that list');
  eq(come(list(), { ...one, file: 'Shop' } as Left)[1], 0, '#5563 stopped/a whole scan after it has them all again');
  const unticked = decided(new Map([[white.key, 'V:background/primary']]), false, l, new Set(['color']), got.unread);
  eq([unticked?.count, unticked?.matches.map((m) => m.value)], [2, ['#ffffff', '#f0f0f0', '#101010']], '#5563 stopped/unticking their category keeps what it did not reach, and counts it');
  const ran = decided(new Map(), false, { ...l, rows: [] }, new Set(['color']), got.unread);
  eq([ran?.count, ran?.matches.map((m) => m.value)], [2, ['#f0f0f0', '#101010']], '#5563 stopped/and so does a run with it unticked');
  eq(decided(new Map([[ink.key, 'V:text/primary']]), false, first, new Set(), skip.unread)?.skips, [white.key], '#5563 stopped/a skip it did not reach is kept with an answer too');
  const all = list();
  eq(decidedOf({ rows: all.rows, picks: new Map([[near.key, null], [ink.key, 'V:text/secondary']]), auto: false, include, off: new Set(), unread: got.unread }).matches.map((m) => [m.value, m.role]), [['#101010', 'b/color/text/secondary']], '#5563 stopped/a row that turns up later goes by its own answer');
  eq(decided(new Map(), true, { ...l, rows: [] }, new Set(), got.unread)?.matches.length, 2, '#5563 stopped/a run of the shorter list leaves them kept');
  eq([1, 2].map(REMAP_COPY.unread), ["1 match wasn't reached before the scan stopped, so it's still kept.", "2 matches weren't reached before the scan stopped, so they're still kept."], '#5563 stopped/the page says they are kept');
}

eq(REMAP_COPY.leftHint.includes(` ${KEEP_DAYS} days`), true, '#5563 kept/the page says how many days, as the storage has it');
const offer = (over: object = {}): object => ({ ...left, file: 'Shop', key: 's0.1', sure: true, ...over });
const names = (b: ReturnType<typeof createLeftBook>): unknown => b.list().map((e) => [e.key, e.left.name, e.from, e.gone]);
{
  const b = createLeftBook();
  const k = b.keep(null, left);
  eq([k !== null, b.state()], [true, null], '#5563 book/early: matches made before the session is known wait for its key');
  b.hear({ file: 'Shop', session: 's1', sets: [offer({ name: 'Payment', read: { from: 'ids', ids: ['2:2'] }, at: 500 })] });
  eq([Object.entries(b.state()!.own).map(([key, l]) => [key, (l as Left).file, (l as Left).name]), b.state()!.gone], [[['s1.1', 'Shop', 'Cart']], []], '#5563 book/early: and are then kept under it, in this file');
  eq(names(b), [['.1', 'Cart', null, false], ['s0.1', 'Payment', null, false]], '#5563 book/this session\'s and an earlier one\'s, newest first');
  eq([b.keep(k, { ...left, count: 1 }), b.list().length], [k, 2], '#5563 book/more matches on the same list are the same entry');
  b.discard('s0.1');
  eq([names(b), b.state()!.gone], [[['.1', 'Cart', null, false], ['s0.1', 'Payment', null, true]], ['s0.1']], '#5563 book/discard: it is gone from the computer, and still listed with its undo');
  b.putBack();
  eq([(names(b) as unknown[][])[1]![3], b.state()!.gone], [false, []], '#5563 book/discard: undone, it is kept again');
  b.discard('.1');
  eq(b.state()!.own, {}, '#5563 book/discard: so is one of this session\'s');
  b.settle();
  eq(names(b), [['s0.1', 'Payment', null, false]], '#5563 book/discard: and once the page is left it is off the list');
}
{
  const b = createLeftBook();
  b.hear({ file: 'Shop', session: 's1', sets: [offer(), offer({ key: 's0.2', sure: false, file: 'Blog' }), offer({ key: 's0.3', v: 2 }), offer({ key: 's0.4', matches: [{}] }), offer({ key: 's0.5', read: null }), offer({ key: 's0.6', sure: false }), null] });
  eq(names(b), [['s0.1', 'Cart', null, false], ['s0.2', 'Cart', { file: 'Blog', same: false }, false], ['s0.6', 'Cart', { file: 'Shop', same: true }, false]], '#5563 book/what does not read as an entry is not offered; one that isn\'t surely this file\'s says so');
  b.keep(null, { ...left, name: 'Cart, again' });
  eq([names(b), b.state()!.gone], [[['.1', 'Cart, again', null, false], ['s0.2', 'Cart', { file: 'Blog', same: false }, false], ['s0.6', 'Cart', { file: 'Shop', same: true }, false]], ['s0.1']], '#5563 book/one for each frame: new matches take the place of the ones left there, and any that may be another file\'s stay');
  const k = b.keep('s0.2', left);
  eq([b.list().length, b.state()!.gone, Object.keys(b.state()!.own).length], [2, ['s0.1', 's0.2'], 1], '#5563 book/going on with an offer keeps it as this session\'s');
  eq([b.keep(k, null), b.list().length], [null, 1], '#5563 book/clearing its matches lets it go');
  const c = createLeftBook();
  c.hear({ file: 'Shop', session: 's1', sets: [offer()] });
  c.drop('s0.1');
  eq([c.list().length, c.state()!.gone], [0, ['s0.1']], '#5563 book/an offer whose matches were applied goes');
}
console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
