/**
 * WHAT EACH ROW OF DOCS SAYS (#4882, PR 3): `state/docs-page.ts`, over states typed here.
 *
 *   npx tsx apps/studio/test-docs-page.ts
 *
 * INDEPENDENCE (docs/34): every state and every line is a literal.
 *
 * MUTATIONS, each failing by name: tables counted for sheets → `sheets: …`; a part missing not read as out of date → `sheets: a
 * part missing`; None saying "up to date" → `none: …`; a failed item said again as due → `failed: said once`; `off` or `unknown`
 * left out → `off`, `unknown`; the empty state read from the choices alone → `empty: …`.
 */
import { bySheet, docsEdits, docsFoot, docsLines, offersRecommended, sheetChoice, sheetItems, sheetsBy, usageSheetsOf, withOption, withSheetPicked } from './src/state/docs-page';
import { guidesRunOf, readSaved } from './src/state/style-guides';
import type { StyleGuideCatalog } from '../plugin/src/messages';

let failed = 0, executed = 0;
const is = (got: unknown, want: unknown, label: string): void => {
  executed++;
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}\n      got  ${JSON.stringify(got)}\n      want ${JSON.stringify(want)}`); }
};
const row = (o: object = {}): any => ({ choice: 'all', drawn: [], toDraw: [], stale: [], ...o });

console.log("Docs' rows (#4882)");
is(docsLines('usage', row({ choice: 'none' })), [{ tone: 'none', text: 'Not drawn' }], 'nothing: not drawn');
is(docsLines('usage', row({ drawn: ['a', 'b'] })), [{ tone: 'ok', text: '2 components up to date' }], 'up to date');
is(docsLines('specs', row({ toDraw: ['a'] })), [{ tone: 'due', text: '1 component to draw' }], 'to draw: one is singular');
is(docsLines('usage', row({ drawn: ['a'], toDraw: ['b'], stale: [{ id: 'c', why: ['words'] }] })),
  [{ tone: 'due', text: '1 component out of date: their text changed' }, { tone: 'due', text: '1 component to draw' }, { tone: 'ok', text: '1 component up to date' }], 'order: due before what stands');
is(docsLines('usage', row({ stale: [{ id: 'a', why: ['moved'] }, { id: 'b', why: ['look', 'words'] }, { id: 'c', why: ['look'] }] })),
  [{ tone: 'due', text: '3 components out of date: Prism3 draws them differently now, and a component was moved' }], 'reasons: the commonest first, two at most');
is(docsLines('specs', row({ choice: 'none', drawn: ['a'] })), [{ tone: 'none', text: '1 component drawn' }, { tone: 'none', text: 'None keeps what is drawn until you remove it in Updates › Clean up.' }], 'none: what is drawn stays, and is not called up to date');
is(docsLines('usage', row({ unknown: ['a', 'b'] })), [{ tone: 'none', text: '2 components not checked yet. Check them in Updates.' }], 'unknown: said, never as up to date');
is(docsLines('usage', row({ off: ['a'] })), [{ tone: 'none', text: '1 component left as it is: updates are off' }], 'off: said, never as due');
is(docsLines('specs', row({ drawn: ['a'], toDraw: ['b', 'c'], failed: [{ id: 'b', reason: '"Notes" is in the way' }] })),
  [{ tone: 'bad', retry: true, text: 'Couldn’t draw 1 of 2 components: "Notes" is in the way. The one drawn stays.' }, { tone: 'due', text: '1 component to draw' }, { tone: 'ok', text: '1 component up to date' }], 'failed: said once, with its reason, and the rest still due');
is(docsLines('specs', row({ toDraw: ['b'], failed: [{ reason: 'the version could not be saved' }] })),
  [{ tone: 'bad', retry: true, text: 'The last run ended before it drew any: the version could not be saved.' }], 'failed: a whole run');
is(docsLines('cover', row({ stale: [{ id: 'cover', why: ['version'] }] })), [{ tone: 'due', text: 'Out of date: it shows an earlier Prism3 version' }], 'cover: no count');
is(docsLines('cover', row({ toDraw: ['cover'] })), [{ tone: 'due', text: 'Cover to draw' }], 'cover: to draw');

const of = sheetsBy([{ key: 't1', group: 'color' }, { key: 't2', group: 'color' }, { key: 't3', group: 'type' }, { key: 't4' }]);
is(bySheet(row({ drawn: ['t1', 't2', 't3', 't4'] }), of).drawn, ['color', 'type', 't4'], 'sheets: four tables are three sheets');
is(docsLines('guides', bySheet(row({ drawn: ['t1', 't3'], stale: [{ id: 't2', why: ['values'] }] }), of)), [{ tone: 'due', text: '1 sheet out of date: token values changed' }, { tone: 'ok', text: '1 sheet up to date' }], 'sheets: one part out of date is the sheet');
is(docsLines('guides', bySheet(row({ drawn: ['t1'], toDraw: ['t2', 't3'] }), of)), [{ tone: 'due', text: '1 sheet out of date: tokens were added or removed' }, { tone: 'due', text: '1 sheet to draw' }], 'sheets: a part missing is out of date, a whole one is to draw');
is(docsLines('specs', row({ toDraw: ['a'], stale: [{ id: 'b', why: ['component'] }], failed: [{ id: 'a', reason: 'R' }, { id: 'b', reason: 'R' }] })), [{ tone: 'bad', retry: true, text: 'Couldn’t draw 2 components: R.' }], 'failed: said once, not again as due or to draw');
is(docsLines('cover', row({ choice: 'none', drawn: ['cover'] })), [{ tone: 'none', text: 'Cover drawn' }, { tone: 'none', text: 'None keeps what is drawn until you remove it in Updates › Clean up.' }], 'cover: under None, as the other rows say');
is(docsLines('cover', row({ choice: 'none', drawn: ['cover'], stays: true })), [{ tone: 'none', text: 'Cover drawn' }, { tone: 'none', text: 'Edited by hand, so Clean up leaves it.' }], 'cover: an edited one is said to stay');
// #4882 (Q-DX7 A): how the last run went, on a row that still owes something, and on none that doesn't.
const last = { by: 'failure', at: 'guides', drawn: 1, failed: 1, notRun: 1, why: { guides: 'the page is locked' }, skipped: ['specs'], missed: ['guides'] } as const;
is(docsLines('guides', row({ drawn: ['a'], toDraw: ['b', 'c'] }), last), [{ tone: 'bad', retry: true, text: 'Couldn’t draw 2 of 3 sheets: the page is locked. The one drawn stays.' }, { tone: 'ok', text: '1 sheet up to date' }], 'last: the run’s own reason, where the host kept none');
is(docsLines('specs', row({ toDraw: ['a'] }), last), [{ tone: 'none', retry: true, text: 'Not run: the last run stopped at Style guides.' }, { tone: 'due', text: '1 component to draw' }], 'last: a row never run says so');
is(docsLines('specs', row({ drawn: ['a'] }), last), [{ tone: 'ok', text: '1 component up to date' }], 'last: a row that owes nothing says nothing of it');

// ── people's own work (PR 9) ── (mutations: notes counted as an edit → `edits: each kind`; `elsewhere` not read → `edits: moved`; `unsure`
// not read → `edits: each kind`; the cover's stays said twice → `edits: a cover that stays`)
const ed = (layer: string, more: object = {}): object => ({ layer, name: `N ${layer}`, id: 'x', ...more });
is(docsEdits('specs', row()), [], 'edits: nothing is said before they are read');
is(docsEdits('specs', row({ edited: [] })), [], 'edits: nor when there are none');
is(docsEdits('specs', row({ edited: [ed('1'), ed('2', { written: true }), ed('3', { aside: true }), ed('4', { unsure: true }), ed('5'), ed('6', { aside: true, unsure: true })] })), [
  { key: 'edited', text: '2 edited by hand', items: [{ layer: '1', name: 'N 1' }, { layer: '5', name: 'N 5' }] },
  { key: 'written', text: '1 with notes written in: N 2. A redraw never touches them.', items: [{ layer: '2', name: 'N 2' }] },
  { key: 'earlier', text: '1 edited by hand, kept in Earlier docs: N 3', items: [{ layer: '3', name: 'N 3' }] },
  { key: 'unsure', text: '2 drawn by an earlier version, so Prism3 can’t tell whether anybody edited them', items: [{ layer: '4', name: 'N 4' }, { layer: '6', name: 'N 6' }] },
], 'edits: each kind is counted apart, with every drawing in it');
is(docsEdits('usage', row({ edited: [ed('1', { aside: true, elsewhere: true })] })).map((g) => g.text), ['1 edited by hand: N 1'], 'edits: moved out of Earlier docs, one is not said to be there');
is(docsEdits('cover', row({ edited: [ed('1')] })).map((g) => g.text), ['Edited by hand'], 'edits: the cover has no count');
const stays = row({ choice: 'none', drawn: ['cover'], stays: true, edited: [ed('1')] });
is([docsLines('cover', stays).map((l) => l.text), docsEdits('cover', stays).map((g) => g.text)], [['Cover drawn'], ['Edited by hand, so Clean up leaves it.']], 'edits: a cover that stays says so once');

// ── what Chosen picks (#5410), in sheets ──
const t = (key: string, group: string | undefined, page: string, drawn?: 'current' | 'changed'): any => ({ key, title: `T ${key}`, kind: 'color', page, rows: 1, ...(group ? { group } : {}), ...(drawn ? { drawn } : {}) });
const cat: StyleGuideCatalog = { setUp: true, collections: [], notes: [], tables: [t('a1', 'semantic-colors', 'Semantic tokens', 'current'), t('a2', 'semantic-colors', 'Semantic tokens'), t('b', 'primitive-fonts', 'Primitive tokens', 'changed'), t('c', 'semantic-fonts', 'Semantic tokens'), t('d', undefined, 'Semantic tokens')] };
const rec = (o: object): any => readSaved({ added: [], ...o });
is(sheetItems(cat), [{ id: 'semantic-colors', name: 'Color' }, { id: 'primitive-fonts', name: 'Fonts' }, { id: 'semantic-fonts', name: 'Type' }, { id: 'd', name: 'T d' }], 'items: a sheet once, by its title; a table alone by its own');
is(sheetItems({ ...cat, tables: [{ ...t('e', undefined, 'Primitive tokens'), title: 'Color' }, { ...t('f', undefined, 'Semantic tokens'), title: 'Color' }] }).map((x) => x.name), ['Color (Primitive tokens)', 'Color (Semantic tokens)'], 'items: two of one title are told apart by page');
is(sheetChoice(cat, rec({ choice: 'chosen', list: ['a2', 'c', 'gone'] })), { choice: 'chosen', list: ['semantic-colors', 'semantic-fonts'] }, 'choice: a sheet is chosen while any of its tables is; a table the file no longer has names none');
is(sheetChoice(cat, null), { choice: 'chosen', list: ['semantic-colors', 'primitive-fonts'] }, 'choice: a file from before the choice keeps what it holds');
const more = withSheetPicked(cat, rec({ choice: 'chosen', list: ['c'], added: ['c'] }), 'semantic-colors', true);
is([more.choice, more.list, more.added], ['chosen', ['c', 'a1', 'a2'], ['c']], 'pick: both tables of the sheet join, and the queue stays');
const less = withSheetPicked(cat, rec({ choice: 'chosen', list: ['c', 'a1', 'a2'], added: ['a1', 'c'] }), 'semantic-colors', false);
is([less.choice, less.list, less.added], ['chosen', ['c'], ['c']], 'unpick: both leave, and leave the queue');
// (mutation: the queue kept on an unpick → the run below draws `a1`)
is([...guidesRunOf(cat, less)], [2, 3], 'unpick: a run draws none of it: only the chosen one the file lacks, and one already drawn that is behind');
const under = withSheetPicked(cat, rec({ choice: 'all' }), 'semantic-colors', false);
is([under.choice, under.list], ['chosen', ['b', 'c', 'd']], 'unpick under All: every other sheet stays chosen');
const opt = withOption(cat, rec({ choice: 'chosen', list: ['a1'] }), { ...rec({}).opt, rem: true });
is([opt.opt.rem, opt.added], [true, ['a1', 'b']], 'option: every sheet already drawn is asked for again');
is(withOption(cat, rec({ choice: 'none' }), rec({}).opt).added, [], 'option: under None nothing is');

// ── the foot (Q-DX2 A) ── (mutations: `waits` still counted → `foot: a sheet that waits`; an unknown read as current → `foot: unknown`)
const none = row({ choice: 'none' });
const st = (o: object): any => ({ guides: none, usage: none, specs: none, cover: none, ...o });
is(docsFoot(null), { runs: [], text: 'Reading this file…', waits: null }, 'foot: still reading');
is(docsFoot(st({}), false), { runs: [], text: 'Opens Updates, which sets this file up first.', waits: null, opens: true }, 'foot: a file not set up');
is(docsFoot(st({})), { runs: [], text: 'Nothing is chosen yet.', waits: null }, 'foot: nothing chosen');
is(docsFoot(st({ usage: row({ drawn: ['a'] }) })), { runs: [], text: 'Docs are up to date.', waits: null }, 'foot: all current');
is(docsFoot(st({ usage: row({ drawn: ['a'], unknown: ['b'] }) })).text, 'Nothing to draw.', 'foot: unknown is not called up to date');
is(docsFoot(st({ specs: row({ toDraw: ['a'] }), guides: row({ toDraw: ['t'] }) })), { runs: ['guides', 'specs'], text: '2 to draw: Style guides, Specs. Saves a version first.', waits: null }, "foot: to draw, in the page's order");
is(docsFoot(st({ cover: row({ stale: [{ id: 'cover', why: ['name'] }] }) })).text, '1 to update: Cover. Saves a version first.', 'foot: to update');
const held = row({ toDraw: ['c'], stale: [{ id: 'a', why: ['words'] }, { id: 'b', why: ['look'] }], waits: ['a', 'c'] });
is(usageSheetsOf(held), ['b'], 'foot: a run updates the sheet that waits for nothing');
is(docsFoot(st({ usage: held })), { runs: ['usage'], text: '1 to update: Usage. Saves a version first.', waits: 'Usage for 2 components waits: the components are out of date too. Update them in Updates.' }, 'foot: a sheet that waits for its component is said, and not counted');
is(docsFoot(st({ usage: row({ stale: [{ id: 'a', why: ['words'] }], waits: ['a'] }) })), { runs: [], text: 'Nothing to draw.', waits: 'Usage for 1 component waits: the component is out of date too. Update it in Updates.' }, 'foot: only waiting ones, so nothing runs');

// ── the offer (Q-DX3 A) ── (mutations: an array left out of the check → the line naming it; the cover's null read as added → `offer: a cover not read`)
const bare = { cover: false, usage: { choice: 'none', list: [] }, specs: { choice: 'none', list: [] } } as const;
is(offersRecommended(st({}), bare, 'none'), true, 'offer: every row at None, nothing drawn');
is(offersRecommended(st({}), { cover: null, usage: bare.usage }, 'none'), true, 'offer: a cover not read, and no spec choice yet: the state says nothing is there');
is([offersRecommended(null, bare, 'none'), offersRecommended(st({}), bare, null)], [false, false], 'offer: not before the state and the tables are read');
is([offersRecommended(st({}), bare, 'all'), offersRecommended(st({}), { ...bare, cover: true }, 'none'), offersRecommended(st({}), { ...bare, usage: { choice: 'chosen', list: [] } }, 'none'), offersRecommended(st({}), { ...bare, specs: { choice: 'all', list: [] } }, 'none')],
  [false, false, false, false], 'offer: not with any one row chosen');
is(offersRecommended(st({ specs: row({ choice: 'none', drawn: ['a'] }) }), bare, 'none'), false, 'offer: not with something drawn');
is([offersRecommended(st({ usage: row({ toDraw: ['a'] }) }), bare, 'none'), offersRecommended(st({ guides: row({ stale: [{ id: 't', why: ['values'] }] }) }), bare, 'none')], [false, false], 'offer: not while the state still lists anything due');

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
