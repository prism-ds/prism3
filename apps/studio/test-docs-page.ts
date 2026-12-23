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
import { bySheet, docsLines, nothingYet, owedOf, owedRows, sheetChoice, sheetItems, sheetsBy, withOption, withSheetPicked } from './src/state/docs-page';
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
is(docsLines('usage', row({ unknown: ['a', 'b'] })), [{ tone: 'none', text: '2 components not checked yet. Update file checks them.' }], 'unknown: said, never as up to date');
is(docsLines('usage', row({ off: ['a'] })), [{ tone: 'none', text: '1 component left as it is: updates are off' }], 'off: said, never as due');
is(docsLines('specs', row({ drawn: ['a'], toDraw: ['b', 'c'], failed: [{ id: 'b', reason: '"Notes" is in the way' }] })),
  [{ tone: 'bad', text: 'Couldn’t draw 1 component: "Notes" is in the way' }, { tone: 'due', text: '1 component to draw' }, { tone: 'ok', text: '1 component up to date' }], 'failed: said once, with its reason, and the rest still due');
is(docsLines('specs', row({ toDraw: ['b'], failed: [{ reason: 'the version could not be saved' }] })),
  [{ tone: 'bad', text: 'The last run ended before it drew any: the version could not be saved' }, { tone: 'due', text: '1 component to draw' }], 'failed: a whole run');
is(docsLines('cover', row({ stale: [{ id: 'cover', why: ['version'] }] })), [{ tone: 'due', text: 'Out of date: it shows an earlier Prism3 version' }], 'cover: no count');
is(docsLines('cover', row({ toDraw: ['cover'] })), [{ tone: 'due', text: 'Cover to draw' }], 'cover: to draw');

const of = sheetsBy([{ key: 't1', group: 'color' }, { key: 't2', group: 'color' }, { key: 't3', group: 'type' }, { key: 't4' }]);
is(bySheet(row({ drawn: ['t1', 't2', 't3', 't4'] }), of).drawn, ['color', 'type', 't4'], 'sheets: four tables are three sheets');
is(docsLines('guides', bySheet(row({ drawn: ['t1', 't3'], stale: [{ id: 't2', why: ['values'] }] }), of)), [{ tone: 'due', text: '1 sheet out of date: token values changed' }, { tone: 'ok', text: '1 sheet up to date' }], 'sheets: one part out of date is the sheet');
is(docsLines('guides', bySheet(row({ drawn: ['t1'], toDraw: ['t2', 't3'] }), of)), [{ tone: 'due', text: '1 sheet out of date: tokens were added or removed' }, { tone: 'due', text: '1 sheet to draw' }], 'sheets: a part missing is out of date, a whole one is to draw');
is(owedOf(bySheet(row({ toDraw: ['t1', 't2'] }), of)), 1, 'sheets: what a run draws is counted in sheets');

const none = row({ choice: 'none' });
is(owedRows({ guides: row({ toDraw: ['x'] }), usage: row({ drawn: ['a'] }), specs: none, cover: row({ stale: [{ id: 'cover', why: ['name'] }] }) }), ['guides', 'cover'], 'due rows, in the page\'s order');
is([nothingYet({ guides: none, usage: none, specs: none, cover: none }), nothingYet({ guides: none, usage: none, specs: row({ choice: 'none', drawn: ['a'] }), cover: none }), nothingYet({ guides: none, usage: row(), specs: none, cover: none })],
  [true, false, false], 'empty: only a file with nothing chosen and nothing drawn');

// ── what Chosen picks (#5410), in sheets ──
const t = (key: string, group: string | undefined, page: string, drawn?: 'current' | 'changed'): any => ({ key, title: `T ${key}`, kind: 'color', page, rows: 1, ...(group ? { group } : {}), ...(drawn ? { drawn } : {}) });
const cat: StyleGuideCatalog = { setUp: true, collections: [], notes: [], tables: [t('a1', 'semantic-colors', 'Semantic tokens', 'current'), t('a2', 'semantic-colors', 'Semantic tokens'), t('b', 'primitive-fonts', 'Primitive tokens', 'changed'), t('c', 'semantic-fonts', 'Semantic tokens'), t('d', undefined, 'Semantic tokens')] };
const rec = (o: object): any => readSaved({ added: [], ...o });
is(sheetItems(cat), [{ id: 'semantic-colors', name: 'Color' }, { id: 'primitive-fonts', name: 'Fonts (Primitive tokens)' }, { id: 'semantic-fonts', name: 'Fonts (Semantic tokens)' }, { id: 'd', name: 'T d' }], 'items: a sheet once, by its title; two of one title by page; a table alone by its own');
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

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
