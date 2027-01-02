/**
 * WHAT EACH DOCS OUTPUT IS IN THE FILE, AND WHY IT IS OUT OF DATE (#4882, PR 2): `docs-state.ts`, over facts typed here.
 *
 *   npx tsx apps/plugin/test-docs-state.ts
 *
 * `test-docs-choices.ts` § 10 drives the same answer through the real `main.ts`, on a file drawn by a run.
 *
 * INDEPENDENCE (docs/34): each fact and each expected row is a literal. Nothing is worked out from the module under test.
 *
 * MUTATIONS, each failing by name: a stale item left in `drawn` → `guides: chosen`; `guidesRow` with no `options` → `guides: queued
 * again`; None reading `withDrawn`'s list as kept → `usage: none`; `f.off` not read → `usage: updates off`; a missing ledger entry
 * read as current → `usage: no record`; `moved` dropped → `usage: moved`; `panelBehind` answering `look` for 0 → `usage: its last
 * draw did not land`; `specsRow` listing a deleted one under Chosen → `specs: chosen`; the cover's `setUp` dropped → `cover: added,
 * a file not set up`; a failure shown once its item is up to date → `failures: only while owed`.
 */
import { coverRow, docsFailures, guidesRow, reasonIn, specsRow, usageRow, usageWaits, type SpecState } from './src/docs-state';
import { panelBehind, type LedgerEntry } from './src/as-built-ledger';
import { specKey, specPanelBehind, SPEC_PANEL_PLAN } from './src/spec-panel';
import { componentDefs } from '@prism3/engine/components';
import type { DocsRow, StyleGuideCatalog } from './src/messages';
import { DEFAULT_OPTIONS } from '../studio/src/state/style-guides';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
/** A row equals the typed one, key by key, whatever order its keys come in. */
const is = (got: unknown, want: Record<string, unknown>, label: string): void => {
  const order = (v: any): any => (Array.isArray(v) ? v.map(order) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, order(v[k])])) : v);
  ok(JSON.stringify(order(got)) === JSON.stringify(order(want)), `${label} (${JSON.stringify(got)})`);
};

console.log('docs state: each output, and why it is out of date (#4882)');

/* -- a component whose updates are off, with no sheet (#7203) -- */
// MUTATION: `usageRow` asking `!drawn` before `f.off` again → this line.
is(usageRow({ choice: { choice: 'all', list: [] }, leads: ['badge', 'link'], paneled: [], moved: [], off: { badge: true }, was: {}, now: () => null } as never), { choice: 'all', drawn: [], toDraw: ['link'], stale: [], off: ['badge'] }, 'usage: updates off with no sheet: said as left alone, never as to draw');

/* -- style guides -- */
const table = (key: string, more: object = {}): any => ({ key, title: key, kind: 'color', page: 'Semantic tokens', rows: 3, ...more });
const cat: StyleGuideCatalog = { setUp: true, collections: [], notes: [], tables: [
  table('text', { drawn: 'current' }), table('fill', { drawn: 'changed', why: ['values', 'names'] }), table('space'), table('type'), table('radius', { drawn: 'current' }),
] };
const rec = (o: object): any => ({ tables: null, view: null, opt: { ...DEFAULT_OPTIONS }, added: [], ...o });
is(guidesRow(cat, rec({ choice: 'all', list: [] })), { choice: 'all', drawn: ['text', 'radius'], toDraw: ['space', 'type'], stale: [{ id: 'fill', why: ['values', 'names'] }] }, 'guides: all: a new table is to draw, and one whose values moved says so');
is(guidesRow(cat, rec({ choice: 'chosen', list: ['text', 'type'] })), { choice: 'chosen', drawn: ['text', 'radius'], toDraw: ['type'], stale: [{ id: 'fill', why: ['values', 'names'] }] }, 'guides: chosen: one drawn outside the list stays up to date, one never drawn is not asked for');
is(guidesRow(cat, rec({ choice: 'none', list: ['text'] })), { choice: 'none', drawn: ['text', 'fill', 'radius'], toDraw: [], stale: [] }, 'guides: none: what is drawn is said, and nothing is due');
is(guidesRow(cat, rec({ choice: 'chosen', list: ['text'], added: ['text'] })), { choice: 'chosen', drawn: ['radius'], toDraw: [], stale: [{ id: 'text', why: ['options'] }, { id: 'fill', why: ['values', 'names'] }] }, 'guides: queued again: an up-to-date table asked for again is out of date for its options');
is(guidesRow({ ...cat, tables: [table('text'), table('fill')] }, null), { choice: 'none', drawn: [], toDraw: [], stale: [] }, 'guides: a new file: nothing drawn, nothing due');

/* -- usage -- */
const entry = (o: object = {}): LedgerEntry => ({ def: 'd', rev: 1, engine: '1.0.0', panel: 11, changed: 'c', line: 'l', text: 't', ...o }) as LedgerEntry;
const usage = (o: object): DocsRow => usageRow({ choice: { choice: 'all', list: [] }, leads: ['badge', 'tag', 'link'], paneled: ['badge', 'tag'], moved: [], off: {}, was: { badge: entry(), tag: entry(), link: entry() }, now: () => entry(), ...o } as never);
is(usage({}), { choice: 'all', drawn: ['badge', 'tag'], toDraw: ['link'], stale: [] }, 'usage: all: two up to date, one to draw');
is(usage({ choice: { choice: 'none', list: ['badge'] }, was: {} }), { choice: 'none', drawn: ['badge', 'tag'], toDraw: [], stale: [] }, 'usage: none: what is drawn is said, and nothing is due');
is(usage({ choice: { choice: 'chosen', list: ['badge'] }, was: { badge: entry(), tag: entry({ text: 'older' }) } }), { choice: 'chosen', drawn: ['badge'], toDraw: [], stale: [{ id: 'tag', why: ['words'] }] }, 'usage: chosen: one drawn outside the list is still kept up to date ');
is(usage({ was: { badge: entry({ panel: 10 }), tag: entry({ line: 'older' }) }, moved: ['tag', 'link'] }), { choice: 'all', drawn: [], toDraw: ['link'], stale: [{ id: 'badge', why: ['look'] }, { id: 'tag', why: ['type', 'moved'] }] }, 'usage: moved: a newer drawing, a text size and a moved component are told apart');
is(usage({ was: { badge: entry({ panel: 0 }), tag: entry({ changed: 'older' }) } }), { choice: 'all', drawn: [], toDraw: ['link'], stale: [{ id: 'badge', why: ['retry'] }, { id: 'tag', why: ['words'] }] }, 'usage: its last draw did not land, and a new "Last changed in" is its words');
is(usage({ was: { tag: entry() } }), { choice: 'all', drawn: ['tag'], toDraw: ['link'], stale: [], unknown: ['badge'] }, 'usage: no record of the component: nobody can say yet, so it is not called up to date');
is(usage({ off: { badge: 'designer' }, was: { badge: entry({ panel: 1 }), tag: entry() } }), { choice: 'all', drawn: ['tag'], toDraw: ['link'], stale: [], off: ['badge'] }, 'usage: updates off: no run draws it, so it is not out of date');
// PR 4: a run from Docs draws a sheet only where nothing else on its component is due. (mutations: a component's own reason read as the
// sheet's → `waits`; the kept hand edits not read → `waits`)
{
  const r = { drawn: [], toDraw: ['new', 'newer'], stale: ['words', 'moved', 'engine', 'kept', 'gone'].map((id) => ({ id, why: ['words' as const] })) };
  const got = usageWaits(r, { new: { state: 'current' }, newer: { state: 'due', reason: 'definition' }, words: { state: 'due', reason: 'panel' }, moved: { state: 'due', reason: 'moved' }, engine: { state: 'due', reason: 'engine' }, kept: { state: 'kept', held: { members: 1, changes: [] } } });
  ok(JSON.stringify(got) === '["newer","engine","kept","gone"]', `usage: waits: a sheet whose component is due for its own change, or keeps hand edits over one, waits for it (${JSON.stringify(got)})`);
}
// The same rule makes a set due (`dueOf`), so what Docs says and what Update file lists can't part.
ok(JSON.stringify(panelBehind('badge', { badge: entry({ text: undefined, def: 'older' }) }, () => entry())) === '["words"]' && !panelBehind('badge', { badge: entry() }, () => ({ def: 'd', rev: 1, engine: '1.0.0' })).length, 'usage: an entry from before the words were kept reads as behind when its component changed; a component with no panel never is');

/* -- specs -- */
const states = new Map<string, SpecState>([['badge', 'current'], ['tag', 'component'], ['link', 'missing'], ['divider', 'look'], ['avatar', 'missing']]);
is(specsRow({ choice: 'all', list: [] }, states), { choice: 'all', drawn: ['badge'], toDraw: ['link', 'avatar'], stale: [{ id: 'tag', why: ['component'] }, { id: 'divider', why: ['look'] }], of: 5 }, 'specs: all');
is(specsRow({ choice: 'chosen', list: ['link'] }, states), { choice: 'chosen', drawn: ['badge'], toDraw: ['link'], stale: [{ id: 'tag', why: ['component'] }, { id: 'divider', why: ['look'] }], of: 5 }, 'specs: chosen: one drawn outside the list stays up to date, one deleted outside it stays gone');
is(specsRow({ choice: 'none', list: ['link'] }, states), { choice: 'none', drawn: ['badge', 'tag', 'divider'], toDraw: [], stale: [], of: 5, behind: ['tag', 'divider'] }, 'specs: none: what is out of date is still told (#7131)');
{
  const def = componentDefs.find((d) => d.id === 'badge')!, key = specKey({ name: 'badge', children: [] } as never, def, { materialize: (d) => d });
  const drawnFrom = (hash: string): any => ({ getSharedPluginData: (_n: string, k: string) => (k === SPEC_PANEL_PLAN ? hash : '') });
  const [, body] = key.split(':');
  ok(specPanelBehind(drawnFrom(key), key) === null, 'specs: why: drawn from today\'s plan, it is not behind');
  ok(specPanelBehind(drawnFrom(`3:${body}`), key) === 'look', 'specs: why: drawn in an earlier format, a newer Prism3 draws it another way');
  ok(specPanelBehind(drawnFrom(`6:0000`), key) === 'component', 'specs: why: drawn in this format from another plan, the component or its settings changed');
}

// A component is counted once, by its family's lead, whichever of its sets a sheet is for (#4488 PR 7).
{
  const lead = (id: string): string => (id === 'button-neutral' ? 'button' : id), of = (...s: [string, SpecState][]) => new Map(s);
  is(specsRow({ choice: 'chosen', list: ['button'] }, of(['button', 'current'], ['button-neutral', 'missing']), lead), { choice: 'chosen', drawn: [], toDraw: ['button'], stale: [], of: 1 }, 'specs: family: picked, with one sheet of two drawn, it is to draw');
  is(specsRow({ choice: 'chosen', list: [] }, of(['button', 'missing'], ['button-neutral', 'current']), lead), { choice: 'chosen', drawn: ['button'], toDraw: [], stale: [], of: 1 }, 'specs: family: not picked, the one drawn is up to date and none is added');
  is(specsRow({ choice: 'all', list: [] }, of(['button', 'current'], ['button-neutral', 'component']), lead), { choice: 'all', drawn: [], toDraw: [], stale: [{ id: 'button', why: ['component'] }], of: 1 }, 'specs: family: behind while any sheet of it is');
}

/* -- the cover -- */
is(coverRow(false, { state: 'missing' }, true), { choice: 'none', drawn: [], toDraw: [], stale: [] }, 'cover: none added, none drawn');
is(coverRow(false, { state: 'stale', shows: '0.1.0' }, true), { choice: 'none', drawn: ['cover'], toDraw: [], stale: [] }, 'cover: turned off with one drawn: it is said, and is not due');
is(coverRow(true, { state: 'missing' }, true), { choice: 'all', drawn: [], toDraw: ['cover'], stale: [] }, 'cover: added, to draw');
is(coverRow(true, { state: 'no-cover' }, false), { choice: 'all', drawn: [], toDraw: ['cover'], stale: [] }, 'cover: added, a file not set up: its first run draws it');
is(coverRow(true, { state: 'no-cover' }, true), { choice: 'all', drawn: [], toDraw: [], stale: [] }, 'cover: added, but the file has no Cover page: no run draws one');
is(coverRow(true, { state: 'stale', shows: '0.1.0', name: { from: 'A', to: 'B' }, bind: true }, true), { choice: 'all', drawn: [], toDraw: [], stale: [{ id: 'cover', why: ['version', 'name', 'theme'] }] }, 'cover: each reason it is behind');
is(coverRow(true, { state: 'stale', redraw: true }, true), { choice: 'all', drawn: [], toDraw: [], stale: [{ id: 'cover', why: ['look'] }] }, 'cover: the first design');
is(coverRow(true, { state: 'no-version', edited: true }, true), { choice: 'all', drawn: ['cover'], toDraw: [], stale: [] }, 'cover: its version text was taken off by hand: nothing is written to it');

/* -- failures -- */
{
  const f = docsFailures(), owed: DocsRow = { drawn: ['a'], toDraw: ['b'], stale: [{ id: 'c', why: ['look'] }] };
  ok(!f.of('specs', owed).length, 'failures: none before a run');
  f.note('specs', ['a'], { b: 'Figma refused the write', c: 'a frame is in the way', gone: 'its page is locked' });
  is(f.of('specs', owed), [{ id: 'b', reason: 'Figma refused the write' }, { id: 'c', reason: 'a frame is in the way' }] as never, 'failures: each item owed says why');
  ok(!f.of('usage', owed).length, 'failures: another output is not told of them');
  is(f.of('specs', { drawn: ['a', 'b', 'c'], toDraw: [], stale: [] }), [] as never, 'failures: only while owed: once up to date by any route, none is shown');
  f.note('specs', ['b']);
  is(f.of('specs', owed), [{ id: 'c', reason: 'a frame is in the way' }] as never, 'failures: one drawn since is gone, the other stays');
  f.whole('specs', 'the version could not be saved');
  is(f.of('specs', owed), [{ id: 'c', reason: 'a frame is in the way' }, { reason: 'the version could not be saved' }] as never, 'failures: a run that ended before any item says so for the output');
  f.note('specs', ['c']);
  is(f.of('specs', owed), [] as never, 'failures: the next run that reaches an item takes that off');
}
ok(reasonIn('No spec panel for tag: "Notes" sits where the panel goes: move it') === '"Notes" sits where the panel goes: move it' && reasonIn('Not drawn') === 'Not drawn', 'failures: the reason, without what it is about');

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
