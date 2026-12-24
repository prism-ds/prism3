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
 * `split/…`; the furthest difference not kept → `joined/…`; `changed` added up row by row → `changed/…`; a skip not remembered →
 * `picks/…`; `closeness` naming a number for a style → `words/…`.
 */
import { closeness, matchRows, roleText, rowNow, tallyOf, valueText, type LayerScan, type MatchRow, type MatchTargets, type Picks } from './src/state/remap';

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
eq(rowsOf([val('paint', 'shape', 'IMAGE', [0])]).length, 0, '#5563 rows/an image has no role to match');
eq(matchRows(scanOf([val('color', 'frame', '#ffffff', [0])]), new Set(), null, { hidden: false, locked: false }).map((r) => [r.state, words(r)]), [['none', 'Nothing close']], '#5563 rows/with no brand to match to, the value is still listed');

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
