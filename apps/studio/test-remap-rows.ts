/**
 * Remap's match list (#5563): the rows a scan makes, what Auto match does to them, and what a run would change.
 *
 *   npx tsx apps/studio/test-remap-rows.ts
 *
 * INDEPENDENCE (docs/34). The brand is seven roles and two modes, written by hand with the value of each, and every expected row,
 * count and word is typed here. The matcher's own suite (`apps/plugin/test-remap-match.ts`) holds which role is right on a real
 * brand; this one holds what the page does with its answers.
 *
 * Mutations this fails by name (`state/remap.ts`): a near role picked by Auto match → `auto/…`; rows not split by their answer →
 * `split/…`; the furthest difference not kept → `joined/…`; the state left out of the answer, or the nearest role left in it with nothing close →
 * `split/…`; the layers' own variable not kept → `edits/…`; `changed` added up row by row → `changed/…`; a skip not remembered →
 * `picks/…`; `closeness` naming a number for a style → `words/…`; what the role gave not compared, or compared for one screen only → `holds/…`;
 * the role that has the value not put first in a new place → `holds/a close role gives way …`; another role standing in for one that is gone →
 * `holds/a role that is gone …`; a style's settings not read → `holds/a text style …`.
 */
import { NONE, ticked } from './src/state/remap-left';
import { closeness, editsOf, keepOf, matchRows, roleText, rowNow, tallyOf, valueText, type LayerScan, type MatchRow, type MatchTargets, type Picks, type SavedMatch } from './src/state/remap';

let failed = 0;
let executed = 0;
const eq = (a: unknown, b: unknown, label: string): void => {
  executed++;
  if (JSON.stringify(a) === JSON.stringify(b)) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}\n      got: ${JSON.stringify(a)}`); }
};
const rgb = (hex: string) => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 });
const color = (name: string, scopes: string[], light: string, dark: string): MatchTargets['variables'][number] =>
  ({ id: name, name: `b/color/${name}`, resolvedType: 'COLOR', variableCollectionId: 'c', scopes, valuesByMode: { l: rgb(light), d: rgb(dark) } });
const FILLS = ['FRAME_FILL', 'SHAPE_FILL'];
const targets: MatchTargets = {
  root: 'b', collections: [{ id: 'c', defaultModeId: 'l', modes: [{ modeId: 'l', name: 'light' }, { modeId: 'd', name: 'dark' }] }, { id: 's', defaultModeId: 'o', modes: [{ modeId: 'o', name: 'one' }] }],
  variables: [
    color('background/primary', FILLS, '#ffffff', '#101010'), color('background/secondary', FILLS, '#eeeeee', '#202020'), color('interactive/primary/fill/rest', FILLS, '#0055cc', '#ffffff'),
    color('text/primary', ['TEXT_FILL'], '#101010', '#ffffff'), color('text/on-brand', ['TEXT_FILL'], '#ffffff', '#101010'), color('text/on-danger', ['TEXT_FILL'], '#ffffff', '#101010'),
    { id: 'space/200', name: 'b/space/200', resolvedType: 'FLOAT', variableCollectionId: 's', scopes: ['GAP'], valuesByMode: { o: 16 } },
  ],
  textStyles: [{ id: 'T', name: 'body/md', family: 'Inter', style: 'Regular', size: 16, lineHeight: '24px', letterSpacing: '0%' }], effectStyles: [],
};
type Row = LayerScan['values'][number];
const raw = { kind: 'raw' } as const;
const val = (category: Row['category'], use: Row['use'], value: Row['value'], layers: number[], binding: Row['binding'] = raw): Row => ({ category, use, value, binding, layers: layers.length, refs: layers.map((layer) => ({ layer, fields: ['x'] })) });
/** Ten layers: 0 to 7 on a light screen, 8 and 9 on a dark one. */
const scanOf = (values: Row[]): LayerScan => ({
  scope: { from: 'selection', ids: ['f'] }, partial: false, unreadable: [], unreadPages: [], values,
  coverage: { pages: 1, pagesRead: 1, layers: 10, open: 10, marks: { instance: 0, hidden: 0, locked: 0, original: 0, final: 0 } },
  places: [{ page: 'p', modes: { c: 'l' }, marks: [] }, { page: 'p', modes: { c: 'd' }, marks: [] }], layers: Array.from({ length: 10 }, (_, i) => ({ id: `n${i}`, place: i < 8 ? 0 : 1 })),
});
const rowsOf = (values: Row[]): MatchRow[] => matchRows(scanOf(values), new Set(), targets, { hidden: false, locked: false });
const none: Picks = new Map();
const said = (r: MatchRow): unknown[] => [r.group, valueText(r), r.layers.length, r.state, r.options[0] ? roleText(r.options[0]) : null, r.note];

const main = rowsOf([
  val('color', 'frame', '#ffffff', [0, 1, 2]), val('color', 'frame', '#f0f0f0', [3]), val('color', 'frame', '#ff00ff', [4]),
  val('color', 'text', '#ffffff', [5, 6]), val('space', 'gap', 16, [0, 1, 7]), val('space', 'gap', 30, [2]),
]);
eq(main.map(said), [
  ['fill', '#ffffff', 3, 'exact', 'background/primary', null], ['fill', '#f0f0f0', 1, 'near', 'background/secondary', null], ['fill', '#ff00ff', 1, 'none', 'interactive/primary/fill/rest', null],
  ['ink', '#ffffff', 2, 'choose', 'text/on-brand', null], ['space', '16px', 3, 'exact', 'space/200', null], ['space', '30px', 1, 'none', 'space/200', null],
], '#5563 rows/one for each value in a group, most used first, with what the brand has for it');
const [white, near, pink, ink] = main as [MatchRow, MatchRow, MatchRow, MatchRow];

const before = tallyOf(main, none, false), after = tallyOf(main, none, true);
eq([before.matched.length, before.needs.length, before.skipped.length], [0, 0, 6], '#5563 auto/every value starts on Skip');
eq([after.matched.map(valueText), after.needs.map(valueText), after.skipped.map(valueText)], [['#ffffff', '16px'], ['#f0f0f0', '#ffffff'], ['#ff00ff', '30px']],
  '#5563 auto/one role with the value is matched; a close one and a shared one need somebody; the rest stay skipped');
eq([rowNow(near, none, true).suggested?.id, rowNow(near, none, true).picked, rowNow(ink, none, true).suggested], ['background/secondary', null, null], '#5563 auto/a close role is suggested, never picked, and a shared value suggests none');
eq([after.different.length, after.alike.length, after.left.length], [0, 2, 4], '#5563 preview/a match with the same value will look the same');
eq([after.changed, tallyOf(main, new Map([[near.key, 'background/secondary']]), true).changed], [4, 5], '#5563 changed/a layer with two matches is counted once');

const used: Picks = new Map([[near.key, 'background/secondary'], [white.key, null]]);
const t = tallyOf(main, used, true);
eq([t.matched.map(valueText), t.different.map(valueText), t.needs.length, t.skipped.map(valueText)], [['#f0f0f0', '16px'], ['#f0f0f0'], 1, ['#ffffff', '#ff00ff', '30px']], '#5563 picks/Use accepts a close one, and a match somebody skips stays skipped under Auto match');
eq(rowNow(pink, new Map([[pink.key, 'background/primary']]), false).picked?.id, 'background/primary', '#5563 picks/a role further off can be picked by hand, with no Auto match');

const words = (r: MatchRow, picks: Picks = none, auto = true): string => closeness(r, rowNow(r, picks, auto));
eq([words(white, none, false), words(white), words(near), words(ink, none, false), words(ink)], ['Same value', 'Same value', 'Close · ΔE 0.4', '2 share it', 'Choose one · 2 share it'], '#5563 words/how close, with its number (S2 C), and what is shared');
eq([/^Closest is ΔE \d+\.\d$/.test(words(pink)), words(main[5]!), /^Different · ΔE \d+\.\d$/.test(words(pink, new Map([[pink.key, 'background/primary']])))], [true, 'Closest is 14px', true], '#5563 words/nothing close says how far the closest is, and a far one picked by hand says it differs');
const type = (style: string, size: number): Row => val('text', 'type', { family: 'Inter', style, size, lineHeight: '24px', letterSpacing: '0%' }, [0]);
eq(rowsOf([type('Bold', 16), type('Regular', 16)]).map((r) => [valueText(r), words(r)]), [['Inter Bold 16 / 24', 'Close'], ['Inter Regular 16 / 24', 'Same value']], '#5563 words/a text style differs in several ways at once, so no number is given');
eq([valueText({ category: 'color', value: '#00000099' }), valueText({ category: 'space', value: 12.5 }), valueText({ category: 'effect', value: [{ type: 'DROP_SHADOW' }, { type: 'DROP_SHADOW' }] as Row['value'] })], ['#000000 60%', '12.5px', '2 shadows'], '#5563 words/a see-through color, a length and shadows are named');

// One value, two answers: a light and a dark screen; a frame and a button.
eq(rowsOf([val('color', 'frame', '#ffffff', [0, 8, 9])]).map(said), [['fill', '#ffffff', 2, 'exact', 'interactive/primary/fill/rest', 'dark'], ['fill', '#ffffff', 1, 'exact', 'background/primary', 'light']],
  '#5563 split/a value that is one role on a light screen and another on a dark one is two rows, each saying which');
eq(rowsOf([val('color', 'frame', '#0050c8', [0]), val('color', 'button', '#0050c8', [1, 2])]).map((r) => [r.layers.length, r.note]), [[3, null]], '#5563 split/frames and buttons with the same answer are one row');
eq(rowsOf([val('color', 'text', '#101010', [0, 1]), val('color', 'text', '#101010', [2], { kind: 'variable', id: 'old', name: 'Ink', collection: 'x', remote: true })]).map((r) => [r.layers.length, r.library]), [[3, true]],
  '#5563 split/the same value typed in and from another library is one row, which another library is part of');
// 14 and 18 are 2px off either way; joined by one role, a row says the furthest of its layers.
const both = rowsOf([val('space', 'gap', 18, [0]), val('space', 'padding', 18, [1])]);
eq(both.map((r) => [r.layers.length, words(r)]), [[2, 'Close · 2px']], '#5563 split/gaps and padding with one answer are one row');
const shades = matchRows(scanOf([val('color', 'frame', '#181818', [0, 8])]), new Set(), { ...targets, variables: [color('background/primary', FILLS, '#1a1a1a', '#101010')] }, { hidden: false, locked: false });
// ΔE 0.6 from the light screen's #1a1a1a, 2.2 from the dark one's #101010.
eq([shades.length, words(shades[0]!)], [1, 'Close · ΔE 2.2'], '#5563 joined/a role near on two screens says how far off it is on the worse one');
// Nothing close on either screen, and the nearest role is a different one on each: no one has been asked to choose, so it is one row.
const far = { ...targets, variables: [color('background/primary', FILLS, '#000000', '#ff8800'), color('background/secondary', FILLS, '#ff8800', '#000000')] };
const near1 = (layer: number): string | undefined => matchRows(scanOf([val('color', 'frame', '#ff00ff', [layer])]), new Set(), far, { hidden: false, locked: false })[0]?.options[0]?.id;
eq([near1(0), near1(8)], ['background/primary', 'background/secondary'], '#5563 split/premise: the nearest role differs by screen');
eq(matchRows(scanOf([val('color', 'frame', '#ff00ff', [0, 8])]), new Set(), far, { hidden: false, locked: false }).map((r) => [r.state, r.layers.length, r.note]), [['none', 2, null]], '#5563 split/a value with nothing close is one row, whatever its nearest role is on each screen');
// One role, the same value on the light screen and close to it on the dark one: only one of the two is matched by Auto match.
const partly = matchRows(scanOf([val('color', 'frame', '#1a1a1a', [0, 8])]), new Set(), { ...targets, variables: [color('background/primary', FILLS, '#1a1a1a', '#1c1c1c')] }, { hidden: false, locked: false });
eq(partly.map((r) => [r.state, r.layers, r.note]), [['exact', [0], 'light'], ['near', [8], 'dark']], '#5563 split/the same role is two rows where it is the value on one screen and only close on the other');
// A button has its own role on the dark screen only; everywhere else both take the page's. Neither the use nor the mode sets the two apart.
const crossed = { ...targets, variables: [color('background/primary', FILLS, '#777777', '#777777'), color('interactive/primary/fill/rest', FILLS, '#000000', '#777777')] };
eq(matchRows(scanOf([val('color', 'frame', '#777777', [0, 8]), val('color', 'button', '#777777', [1, 9])]), new Set(), crossed, { hidden: false, locked: false }).map((r) => [r.options[0]!.id, [...r.layers].sort(), r.note]),
  [['background/primary', [0, 1, 8], 'frames, light; frames, dark; buttons, light'], ['interactive/primary/fill/rest', [9], 'buttons, dark']], '#5563 split/every row of a split value says which layers it is, by use and mode together when neither is enough');

// What Apply is told.
const old = { kind: 'variable', id: 'old', name: 'Ink', collection: 'x', remote: true } as const;
const scan = scanOf([val('color', 'frame', '#ffffff', [0, 1]), val('color', 'frame', '#ffffff', [2], old), val('color', 'frame', '#f0f0f0', [3]), { ...val('color', 'text', '#101010', [5]), refs: [{ layer: 5, fields: ['fills'], at: [0, 4] }] }]);
const listed = matchRows(scan, new Set(), targets, { hidden: false, locked: false });
eq(editsOf(scan, listed, none, false), [], '#5563 edits/nothing matched asks for nothing');
eq(editsOf(scan, listed, none, true), [
  { category: 'color', value: '#ffffff', was: null, to: 'background/primary', refs: [{ id: 'n0', fields: ['x'] }, { id: 'n1', fields: ['x'] }] },
  { category: 'color', value: '#ffffff', was: 'old', to: 'background/primary', refs: [{ id: 'n2', fields: ['x'] }] },
  { category: 'color', value: '#101010', was: null, to: 'text/primary', refs: [{ id: 'n5', fields: ['fills'], at: [0, 4] }] },
], '#5563 edits/each matched value, its layers and fields, apart by what held it, and no value that waits for Use');
// A layer whose gap and padding hold one value but become different roles is asked for once under each, with its own field.
const gaps = [{ ...targets.variables.find((v) => v.id === 'space/200')!, id: 'gap', name: 'b/space/gap', scopes: ['GAP'] }];
const sides = scanOf([{ ...val('space', 'gap', 16, [0]), refs: [{ layer: 0, fields: ['itemSpacing'] }] }, { ...val('space', 'padding', 16, [0]), refs: [{ layer: 0, fields: ['paddingTop'] }] }]);
eq(editsOf(sides, matchRows(sides, new Set(), { ...targets, variables: gaps }, { hidden: false, locked: false }), none, true).flatMap((e) => e.refs.flatMap((r) => r.fields)), ['itemSpacing', 'paddingTop'], '#5563 edits/a layer that holds a value in two fields is written in both');

// The next frame, from what the last one kept.
const again = (values: Row[], kept: SavedMatch[], t: MatchTargets = targets): MatchRow[] => matchRows(scanOf(values), new Set(), t, { hidden: false, locked: false }, kept);
/** What a list starts with: the file's matches. */
const savedPicks = (rows: readonly MatchRow[]): Picks => new Map(rows.map((r) => [r.key, r.saved]).filter((x): x is [string, string] => x[1] !== null));
const nowOf = (r: MatchRow, rows: MatchRow[]) => { const at = rowNow(r, savedPicks(rows), false); return [at.picked ? roleText(at.picked) : null, closeness(r, at)]; };
const keep = keepOf(main, new Map([[near.key, 'background/secondary'], [ink.key, 'text/on-danger'], [pink.key, null]]), true, []);
eq(keep.map((m) => [m.group, m.value, m.role]), [['fill', '#ffffff', 'b/color/background/primary'], ['fill', '#f0f0f0', 'b/color/background/secondary'], ['ink', '#ffffff', 'b/color/text/on-danger'], ['space', 16, 'b/space/200']], '#5563 saved/a run keeps each match by its role\'s name, and no skip');
const next = again([val('color', 'frame', '#f0f0f0', [0]), val('color', 'text', '#ffffff', [1]), val('color', 'frame', '#ff00ff', [2])], keep);
eq(next.map((r) => nowOf(r, next)), [['background/secondary', 'Saved'], [null, closeness(next[1]!, rowNow(next[1]!, new Map(), false))], ['text/on-danger', 'Saved']], '#5563 saved/a close role and a shared one are filled in with no Auto match, and a value never matched is not');
// White is one role on a light screen and another on a dark one: each keeps its own.
const twoWhites = rowsOf([val('color', 'frame', '#ffffff', [0, 8])]);
const both2 = keepOf(twoWhites, none, true, []), dark = again([val('color', 'frame', '#ffffff', [9])], both2);
eq([both2.map((m) => m.role), dark.map((r) => nowOf(r, dark)[0])], [['b/color/background/primary', 'b/color/interactive/primary/fill/rest'], ['interactive/primary/fill/rest']], '#5563 saved/a value with a role for each screen gets the one for the screen it is on');
// In a new place: the one role it has had, or none when it has had two.
const moved = (m: SavedMatch[]): unknown => { const rows = again([val('color', 'frame', '#f0f0f0', [0])], m.map((x) => ({ ...x, answer: `elsewhere ${x.role}` }))); return nowOf(rows[0]!, rows)[0]; };
const grey = keep[1]!;
eq([moved([grey]), moved([grey, { ...grey, role: 'b/color/background/primary' }]), moved([{ ...grey, role: 'b/color/gone' }])], ['background/secondary', null, null], '#5563 saved/in a new place a value takes the one role it has had; with two, or a role that is gone, it waits for somebody');
// A match holds only where its role is what it was: a dark frame after a light one, both on one frame, another brand, a role gone.
const lone = keepOf(rowsOf([val('color', 'frame', '#ffffff', [0])]), none, true, []);
const filled = (rows: MatchRow[], auto = false): unknown => rows.map((r) => { const at = rowNow(r, savedPicks(rows), auto); return [r.note, at.picked ? roleText(at.picked) : null, closeness(r, at)]; });
eq(lone.map((m) => [m.role, m.gave]), [['b/color/background/primary', ['#ffffff']]], '#5563 holds/a run keeps what the role was where it was matched');
const night = again([val('color', 'frame', '#ffffff', [8])], lone);
eq([filled(night), filled(night, true)], [[[null, null, 'Same value']], [[null, 'interactive/primary/fill/rest', 'Same value']]], '#5563 holds/a dark frame after a light one: a role that is another color there waits, and Auto match gives the one that has the value');
const mixed = again([val('color', 'frame', '#ffffff', [0, 1, 8])], lone);
eq([filled(mixed), filled(mixed, true)], [[['light', 'background/primary', 'Saved'], ['dark', null, 'Same value']], [['light', 'background/primary', 'Saved'], ['dark', 'interactive/primary/fill/rest', 'Same value']]], '#5563 holds/one frame with light and dark parts: only the light part is filled in');
// The role is close on both screens, so its answer reads the same on both, but it is #1a1a1a on one and #101010 on the other.
const inks = { ...targets, variables: [color('background/primary', FILLS, '#1a1a1a', '#101010')] };
const soot = (layers: number[], kept: SavedMatch[] = []): MatchRow[] => again([val('color', 'frame', '#181818', layers)], kept, inks);
const keptOn = (layers: number[]): SavedMatch[] => keepOf(soot(layers), new Map(soot(layers).map((r) => [r.key, 'background/primary'])), false, []);
eq([[0], [8], [0, 8]].map((on) => (filled(soot(on, keptOn([0]))) as string[][])[0]![2]), ['Saved', 'Close · ΔE 2.2', 'Close · ΔE 2.2'], '#5563 holds/a close role accepted on a light screen is asked about again wherever a dark one is part of it');
eq([keptOn([0, 8])[0]!.gave, [[0], [8], [0, 8]].map((on) => (filled(soot(on, keptOn([0, 8]))) as string[][])[0]![2])], [['#1a1a1a', '#101010'], ['Saved', 'Saved', 'Saved']], '#5563 holds/accepted on both screens at once, it is filled in on either');
// Another brand under the same names, then one with names of its own.
const second = { ...targets, variables: targets.variables.map((v) => (v.id === 'background/primary' ? color(v.id, FILLS, '#333333', '#101010') : v)) };
eq(filled(again([val('color', 'frame', '#ffffff', [0])], lone, second)).flat().slice(1, 2), [null], '#5563 holds/a second brand whose role of that name is another color: the value waits');
const own2 = { ...targets, root: 'z', variables: [...targets.variables.map((v) => ({ ...v, name: v.name.replace(/^b\//, 'z/') }))] };
eq([filled(again([val('color', 'frame', '#ffffff', [0])], lone, own2)), filled(again([val('color', 'frame', '#ffffff', [0])], lone, own2), true)], [[[null, null, 'Same value']], [[null, 'background/primary', 'Same value']]], '#5563 holds/a second brand with its own names: the value waits, and Auto match gives that brand\'s role');
const without = { ...targets, variables: targets.variables.filter((v) => v.id !== 'background/primary') };
eq(filled(again([val('color', 'frame', '#ffffff', [0])], lone, without)), [[null, null, 'Close · ΔE 3.5']], '#5563 holds/a role that is gone: the value waits, and no other role stands in for it');
const back = { ...targets, variables: [...without.variables, { ...color('background/primary', FILLS, '#333333', '#101010'), id: 'made-again' }] };
eq(filled(again([val('color', 'frame', '#ffffff', [0])], lone, back)).flat()[1], null, '#5563 holds/a role that is gone and made again as another color: the value waits');
// Close is not enough in a new place when another role has the value, though the saved one is still what it was.
const paper = { ...targets, variables: [color('background/primary', FILLS, '#fefefe', '#fefefe'), color('background/secondary', FILLS, '#eeeeee', '#ffffff')] };
const sheet = again([val('color', 'frame', '#ffffff', [0])], [], paper);
const sheet2 = again([val('color', 'frame', '#ffffff', [8])], keepOf(sheet, new Map([[sheet[0]!.key, 'background/primary']]), false, []), paper);
eq([filled(sheet2), filled(sheet2, true)], [[[null, null, 'Same value']], [[null, 'background/secondary', 'Same value']]], '#5563 holds/a close role gives way in a new place to the one that has the value');
// A style has no one value, so all its settings are compared: its weight here, which is as far off as it was.
const bold = val('text', 'type', { family: 'Inter', style: 'Bold', size: 16, lineHeight: '24px', letterSpacing: '0%' }, [0]);
const styled = (style: string): MatchTargets => ({ ...targets, textStyles: [{ ...targets.textStyles![0]!, style }] });
const boldKept = keepOf(again([bold], []), new Map(again([bold], []).map((r) => [r.key, 'T'])), false, []);
eq(['Regular', 'Italic'].map((s) => nowOf(again([bold], boldKept, styled(s))[0]!, again([bold], boldKept, styled(s)))[1]), ['Saved', 'Close'], '#5563 holds/a text style edited since is asked about again');

eq([NONE, { matches: [], skips: [next[0]!.key] }].map((kept) => ticked({ scan: scanOf([]), rows: [], wide: next, kept, auto: false, file: keep, picks: new Map() }, next).matches.length), [2, 1], '#5563 saved/rows new to the list bring what the file holds, but not one already answered');
eq(rowsOf([val('paint', 'shape', 'IMAGE', [0])]).length, 0, '#5563 rows/an image has no role to match');
eq(matchRows(scanOf([val('color', 'frame', '#ffffff', [0])]), new Set(), null, { hidden: false, locked: false }).map((r) => [r.state, words(r)]), [['none', 'Nothing close']], '#5563 rows/with no brand to match to, the value is still listed');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
