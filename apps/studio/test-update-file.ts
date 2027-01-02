/**
 * Update file's model (#2909 IA v2 phase 1), `src/state/update-file.ts`, in Node with no DOM.
 *
 *   npx tsx apps/studio/test-update-file.ts
 *
 * INDEPENDENCE (docs/34). The catalog and the file's sets are typed here as literals; every expected tick, step and run
 * state is a literal read off the owner's decisions (Q2909.2 A: the theme is always an item; #3422 Q44 A: it is ticked only
 * when the file's variables differ from the brand, and on a file that is not set up; Q668 A: the first
 * checklist on a file that is not set up is the setup; Q3129.10 A: no set is ticked or queued for the checklist, a fresh
 * file's included), never computed by the module under test.
 *
 * Mutations that fail here by name: the setup step kept on a set-up file → `steps: Set up file is never a step on a
 * set-up file`; a failed step not ending the run → `run: a failed step ends the run …`.
 *
 * THE ADD QUEUE (#3129, Q833 A, Q3129.2–4 A, Q3129.10–11 A): the `sets` step builds the file's queue, shown and built in
 * Components' list order, without the sets the file holds or cannot build; a queued set the file lacks reads To add; the
 * badge counts the queue and names its parts. Mutations that fail here by name: `queuedOf` keeping a set the file holds →
 * `Q3129.2 A queue: a queued set the file holds …`; `queuedOf` in queue order → `Q833 A queue: … in Components' list
 * order …`; `stepsOf` reading the ticks for `sets` → `steps: the first run sets up, then writes the theme, the queued
 * sets …` and `Q2909.8 A steps: the in-place update runs before the queued sets are added`; `badgeParts` dropping the live queue → `Q3129.11 A badge: against the live recount …`; `statusesOf` ignoring the queue →
 * `Q3129.4 A status: a queued set the file lacks reads To add …`; `badgeName` one total → `Q3129.11 A badge name …`.
 *
 * PHASE 2 (Q2909.8 A, the as-built ledger): the due sets are ticked and update in place, before the new sets are added;
 * a set the ledger never recorded is "Not checked yet" and is never ticked unasked; hand-edited is a status of its own,
 * beside Due; Keep is the default for hand edits; the badge counts the due sets. Mutations that fail here by name: due
 * sets unticked by default → `Q2909.8 A ticks: every due set is ticked …`; the `update` step after `sets` → `Q2909.8 A
 * steps: … the in-place update runs before the new sets are added`; a hand-edited set read as Up to date → `Q2909.8 A
 * status: a hand-edited set reads Hand-edited …`.
 *
 * USAGE PANELS (#3137, Q3137.1–5 A): the sets with no usage panel, less Due and the queue, are one group with one tick, on
 * by default; the scoped check reads them while ticked, and the update step takes them beside the ticked Due sets; the
 * badge counts the group as one item and names it. Mutations that fail here by name: `panelSetsOf` keeping a Due set →
 * `Q3137.1 A panels: a Due set is left out …`; the group dropped from `badgeCount` → `Q3137.4 A badge: the group counts
 * as one item …`; `updateDefsOf` ignoring the tick → `Q3137.2 A update: the panel sets join …`.
 *
 * THE BADGE, LIVE (#3081, the owner's decision Q810 A): it counts everything Update file would change. That is the sets
 * due against the brand the panel holds, by the live recount (`file-due`) once one has answered, plus one item for Theme
 * changes the file does not hold. The recount's newest answer wins, so an answer overtaken by a newer request never
 * shows. Mutations that fail here by name: the Theme item dropped from `badgeCount` → `Q810 A badge: unapplied Theme
 * changes count as one item …`; `badgeCount` reading the load's read over the recount → `Q810 A badge: it rises when a
 * setting changes …`; the reduce keeping an older answer (`m.seq < s.liveDue.seq` dropped) → `Q810 A recount: an
 * answer overtaken by a newer request never shows`.
 */
import { readFileSync } from 'node:fs';
import { editsByVariant, unlistOf, retireKey, sizesKey, sizesOfferFor, UPDATE_COPY, themeDetailShown, themeSummaryOf, masterOf, statusWordOf, queueItemsOf, cleanItemsOf, cleanCountsOf, cleanRemovalOf, cleanConsequenceOf, CLEAN_GROUPS, guidesTickedOf, listedTicks, offSetsOf, offReasonOf, goWhyOf, blockedDueOf, blockedLine, blockedReason, keptChoicesOf, libraryChangesOf as libraryChangesOfFull, keptSetsOf, recheckFirst, seenOf, leftOutOf, awaitingRead, badgeCount, badgeParts, checkScopeOf, defaultTicks, themeDueOf, themeMatchesOf, panelSetsOf, NO_PICKS, cleared, pickedOf, picksAfter, ticksUsed, ticksWith, withPick, updateDefsOf, dueCount, engineWhy, dueSetsOf, newSetsOf, queuedOf, setupOfferedOf, startUpdate, statusesOf, stepDone, stepOf, stepsOf, stopUpdate, unrecordedOf, updatableOf } from './src/state/update-file';
import type { Catalog } from './src/state/component-catalog';
import { initialHostSession, reduce } from './src/state/host-session';
import { pruneGroupsOf } from './src/write-adapter';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const entry = (id: string, buildable = true) => ({ id, name: id, category: 'x', summary: '', buildable, reason: null, members: buildable ? 2 : null, unit: 'variants' as const, nests: [], spacing: [] });
const CAT = [entry('button'), entry('tag'), entry('focus-ring', false), entry('badge')] as unknown as Catalog;
const SET_UP = { present: ['button'], setUp: true, error: null, due: { button: { state: 'current' } } } as const;
const FRESH = { present: [], setUp: false, error: null, due: {} };

ok(same(newSetsOf(CAT, SET_UP), ['tag', 'badge']), 'new sets: buildable and not in the file, in catalog order; an unbuildable set is never offered');
// #3422 Q44 A: on a set-up file, Theme is ticked when the live recount says the file differs from the brand.
const t1 = defaultTicks(CAT, SET_UP, null, { present: ['button'], theme: true, error: null, due: SET_UP.due });
ok(t1.theme === true && t1.setup === false && t1.guides === false && !('sets' in t1),
  'ticks: on a set-up file whose variables differ from the brand the theme is ticked, and no set is ticked to add (#3129: the queue is the file\'s)');
const t2 = defaultTicks(CAT, FRESH);
ok(t2.setup && t2.theme && !('sets' in t2),
  'Q3129.10 A ticks: on a file that is not set up, the setup and the theme are ticked, and no set is (Q668 A)');
// #4762 (owner decisions, 2026-12-02): Style guides open ticked exactly while listed, that is while the step would draw a
// table (`guides`, the count `guidesRunOf` gives): queued, as To add runs, or stale, as Due opens ticked. With nothing
// added and nothing drawn the count is 0 and a first run draws none. A tick left on once the row is no longer listed is
// dropped (`listedTicks`). Literals. (mutations: `guidesTickedOf` false → `#4762 ticked when listed`; `defaultTicks`
// ticking them on a fresh file → `#4762 first run ticks` and `#4762 first run steps`; `listedTicks` returning its ticks
// unchanged → `#4762 stale tick dropped`)
ok(t2.guides === false && defaultTicks(CAT, FRESH, ['tag'], null, 0).guides === false && t1.guides === false && defaultTicks(CAT, FRESH, null, null, null).guides === false,
  '#4762 first run ticks: with nothing to draw (0, or the tables not listed yet), Style guides are not ticked, on a file not set up or set up');
ok(same(stepsOf(t2, FRESH, []), ['setup', 'theme', 'cover']),
  `#4762 first run steps: a fresh file's defaults draw no style guides (${stepsOf(t2, FRESH, []).join(', ')})`);
ok(defaultTicks(CAT, FRESH, null, null, 2).guides === true && defaultTicks(CAT, SET_UP, null, null, 1).guides === true && guidesTickedOf(3) === true,
  '#4762 ticked when listed: two queued tables on a file not set up, or one stale table on a set-up file, open Style guides ticked');
ok(same(stepsOf(defaultTicks(CAT, FRESH, null, null, 2), FRESH, []), ['setup', 'theme', 'guides', 'cover']),
  `#4762 ticked when listed: the first run draws the queued tables after the theme (${stepsOf(defaultTicks(CAT, FRESH, null, null, 2), FRESH, []).join(', ')})`);
{
  const on = { ...t1, guides: true };
  ok(listedTicks(on, 0).guides === false && listedTicks(on, null).guides === false && listedTicks(on, 2).guides === true && listedTicks(t1, 2).guides === false,
    '#4762 stale tick dropped: a Style guides tick left on runs no step once nothing is listed, and an unticked row stays unticked');
  ok(same(stepsOf(listedTicks(on, 0), SET_UP, []), ['theme']), `#4762 stale tick dropped: the run then has no Style guides step (${stepsOf(listedTicks(on, 0), SET_UP, []).join(', ')})`);
}

// #5556: the size removal is offered for the sets this run updates, and a list that changes under the tick reads unticked.
// (mutations: `sizesOfferFor` returning every row → `#5556 offer`; `sizesKey` a constant → `#5556 key`;
// `sizesKey` without the sizes → `#5556 key sizes`)
{
  const o = [{ def: 'button', sizes: ['large'], variants: 192 }, { def: 'tag', sizes: ['large'], variants: 15 }];
  ok(same(sizesOfferFor({ offer: o }, ['tag', 'link']), [o[1]]) && sizesOfferFor(null, ['tag']).length === 0, '#5556 offer: only the sets this run updates');
  ok(sizesKey(o) !== sizesKey([o[0]]) && sizesKey(o) !== sizesKey([o[0], { ...o[1], variants: 14 }]) && sizesKey([]) === null, '#5556 key: one key per list of sets and counts, none for an empty list');
  ok(sizesKey([o[1]]) !== sizesKey([{ ...o[1], sizes: ['small'] }]), '#5556 key sizes: a tick for one size is not a tick for another with as many variants');
  ok(UPDATE_COPY.dropSizesLine('Tag', ['small', 'large'], 1) === 'Tag: small, large (1 variant) · removed by the Sizes setting', `#5556 words: the row names the set, its sizes and the count (${UPDATE_COPY.dropSizesLine('Tag', ['small', 'large'], 1)})`);
}
// #4100: icons ticked for removal make the update step, with no set to update; the tick is for one list of icons. Literals.
// (mutations: `|| retire` dropped from `stepsOf` → `#4100 steps`; `retireKey` a constant → `#4100 key`)
ok(same(stepsOf({ ...t1, theme: false }, SET_UP, [], true), ['update']) && same(stepsOf({ ...t1, theme: false }, SET_UP, []), []), '#4100 steps: icons ticked run the update step alone; unticked, nothing runs');
ok(retireKey({ offer: [{ id: '1:2' }, { id: '1:1' }] }) === '1:1 1:2' && retireKey({ offer: [{ id: '1:1' }] }) === '1:1' && retireKey({ offer: [] }) === null && retireKey(null) === null, '#4100 key: one key per list of icons, whatever its order, and none for an empty offer');
ok(same(stepsOf(t1, SET_UP, []), ['theme']), 'steps: a set-up file with the defaults and an empty queue writes the theme only');
// #3467 (Q3 A, Q4 A): a set-up file whose read lists something Set up file owns offers it, unticked; it runs first when
// ticked, and the cover step stays a fresh file's. A list that is empty or absent offers nothing. Literals.
// (mutations: `setupOfferedOf` reading `setUp` alone → `#3467 offered`, `#3467 steps`; `defaultTicks` ticking it →
// `#3467 ticks`)
const INCOMPLETE = { ...SET_UP, setupIncomplete: ['_Label', '_Doc-block'] };
ok(setupOfferedOf(INCOMPLETE) && setupOfferedOf(FRESH) && !setupOfferedOf(SET_UP) && !setupOfferedOf({ ...SET_UP, setupIncomplete: [] }),
  '#3467 offered: Set up file is offered on a fresh file and on a set-up file whose read lists something, never on one whose read lists nothing');
const t3 = defaultTicks(CAT, INCOMPLETE, null, { present: ['button'], theme: true, error: null, due: SET_UP.due });
ok(t3.setup === false, '#3467 ticks: on a set-up file that lacks something setup owns, Set up file opens unticked');
ok(same(stepsOf({ ...t3, setup: true }, INCOMPLETE, []), ['setup', 'theme']) && same(stepsOf(t3, INCOMPLETE, []), ['theme']),
  '#3467 steps: ticked, Set up file runs first and no cover step follows; unticked, it is not a step');
ok(UPDATE_COPY.setupMissing(['_Label', '_Doc-block']) === 'Builds what this file lacks: _Label, _Doc-block.', '#3467 copy: the line names what the file lacks (DRAFT, held for the owner)');

// ── #3422 Q44 A: Theme ticked only when the file differs from the brand ─────────────────────────────────────────────
// Mutations that fail here by name: `defaultTicks` ticking Theme always → `Q44 A ticks: a file that matches the brand
// opens with Theme unticked` and `Q44 A badge = ticks: …matches…`; ticking it never → `Q44 A ticks: a file that differs
// from the brand opens with Theme ticked`; dropping `fresh` → `Q44 A ticks: a file that is not set up …`.
{
  const MATCH = { present: ['button'], theme: false, error: null, due: SET_UP.due };
  const DIFF = { ...MATCH, theme: true };
  const tm = defaultTicks(CAT, SET_UP, null, MATCH);
  ok(tm.theme === false, `Q44 A ticks: a file that matches the brand opens with Theme unticked (${tm.theme})`);
  ok(defaultTicks(CAT, SET_UP, null, DIFF).theme === true, 'Q44 A ticks: a file that differs from the brand opens with Theme ticked');
  ok(defaultTicks(CAT, SET_UP, null, null).theme === false && defaultTicks(CAT, SET_UP, null, { ...DIFF, error: 'x' }).theme === false,
    'Q44 A ticks: before the recount answers, or when it could not read the file, Theme opens unticked, as the badge counts no Theme');
  ok(defaultTicks(CAT, FRESH, null, null).theme === true && defaultTicks(CAT, FRESH, null, MATCH).theme === true,
    'Q44 A ticks: a file that is not set up holds no brand, so Theme opens ticked');
  ok(same(stepsOf(tm, SET_UP, []), []), 'Q44 A steps: a matching file with nothing due runs no step by default');
  ok(UPDATE_COPY.themeCurrent === 'Up to date' && UPDATE_COPY.themeCurrent === UPDATE_COPY.status.current,
    `Q44 A label: an unticked Theme reads "Up to date", the sets' own word (${UPDATE_COPY.themeCurrent})`);
  ok(themeDueOf(MATCH) === false && themeDueOf(DIFF) === true && themeDueOf(null) === false, 'Q44 A signal: Theme is due exactly when the recount says the file differs');
  // Q44.2 A: "Up to date" only on a measured match. Before the recount answers, or when it could not read the file,
  // nothing was compared, so the row has no tag. MUTATION: the tag on `!themeDueOf` again → this arm, by name.
  ok(themeMatchesOf(MATCH) === true && themeMatchesOf(DIFF) === false && themeMatchesOf(null) === false && themeMatchesOf({ ...MATCH, error: 'x' }) === false,
    `Q44.2 A tag: the Theme row reads "Up to date" only when the recount measured the file and found it matching (${JSON.stringify([themeMatchesOf(MATCH), themeMatchesOf(DIFF), themeMatchesOf(null), themeMatchesOf({ ...MATCH, error: 'x' })])})`);
  // The badge counts what the ticks will run: Theme, each ticked Due set, the Usage panels group, and the add queue.
  const DF = { present: ['button', 'tag'], setUp: true, error: null, due: { button: { state: 'due', reason: 'definition' }, tag: { state: 'current' } } } as const;
  const liveM = { present: DF.present, theme: false, error: null, due: DF.due };
  const liveD = { ...liveM, theme: true };
  const ticked = (t: ReturnType<typeof defaultTicks>, queue: readonly string[]): number => (t.theme ? 1 : 0) + t.update.size + (t.panels ? 1 : 0) + queuedOf(CAT, DF, queue).length;
  const tM = defaultTicks(CAT, DF, ['badge'], liveM);
  const tD = defaultTicks(CAT, DF, ['badge'], liveD);
  ok(badgeCount(CAT, DF, liveM, ['badge']) === 2 && ticked(tM, ['badge']) === 2,
    `Q44 A badge = ticks: a file that matches the brand counts 2 (1 due, 1 to add) and opens 2 ticked (${badgeCount(CAT, DF, liveM, ['badge'])} / ${ticked(tM, ['badge'])})`);
  ok(badgeCount(CAT, DF, liveD, ['badge']) === 3 && ticked(tD, ['badge']) === 3,
    `Q44 A badge = ticks: a file that differs counts 3 (theme, 1 due, 1 to add) and opens 3 ticked (${badgeCount(CAT, DF, liveD, ['badge'])} / ${ticked(tD, ['badge'])})`);
  // #4762: Style guides count as one item while listed, as they open ticked, so badge = ticks still holds; not before
  // the host has listed the tables, nor with none to draw. (mutation: `badgeParts` dropping `guides` → this arm)
  const tG = defaultTicks(CAT, DF, ['badge'], liveD, 4);
  ok(badgeCount(CAT, DF, liveD, ['badge'], 4) === 4 && ticked(tG, ['badge']) + (tG.guides ? 1 : 0) === 4 && badgeCount(CAT, DF, liveD, ['badge'], 0) === 3 && badgeCount(CAT, DF, liveD, ['badge'], null) === 3,
    `#4762 badge = ticks: four tables to draw count one item, 4 in all, and open ticked; none, or not listed yet, count nothing (${badgeCount(CAT, DF, liveD, ['badge'], 4)} / ${ticked(tG, ['badge']) + (tG.guides ? 1 : 0)})`);
}
ok(same(stepsOf({ ...t1, setup: true }, SET_UP, []), ['theme']), 'steps: Set up file is never a step on a set-up file');
ok(same(stepsOf({ ...t2, guides: true }, FRESH, ['tag']), ['setup', 'theme', 'sets', 'guides', 'cover']), 'steps: the first run sets up, then writes the theme, the queued sets and the style guides, in that order, and ends with the cover (#3308 Q3308.4 A)');
ok(same(stepsOf({ ...t2, guides: true }, FRESH, []), ['setup', 'theme', 'guides', 'cover']), 'Q3129.10 A steps: a fresh file with nothing queued adds no set; the sets step runs while the queue holds a set');
ok(same(stepsOf({ ...t2, theme: false, guides: true }, FRESH, []), ['setup', 'guides']), 'steps: an unticked item is not a step');

let r = startUpdate(['setup', 'theme', 'sets'], ['tag']);
ok(stepOf(r) === 'setup' && !r.done, 'run: starts on its first step');
r = stepDone(r, true, '✓ file set up');
ok(stepOf(r) === 'theme', 'run: a step that lands well moves to the next');
const failedRun = stepDone(r, false, '✗ write failed');
ok(failedRun.done && stepOf(failedRun) === null && same(failedRun.results.map((x) => x.ok), [true, false]),
  'run: a failed step ends the run, and the steps after it never start');
const stopped = stepDone(stopUpdate(r), true, '✓ applied');
ok(stopped.done && stopped.results.length === 2, 'run: Stop ends the run after the step running');
ok(startUpdate([], []).done, 'run: a run with no steps is done at once');
// #3308: the owner's first run. The sets step built all 9 sets, 5 with problems: not ok, but it did all it was asked, so
// the run goes on to the style guides, where until #3308 it stopped ("Stopped at To add"). A step that failed still ends
// it. (mutation: `stepDone` ignoring `warn` → `run/warn goes on`)
{
  let w = startUpdate(['setup', 'theme', 'sets', 'guides'], ['button']);
  w = stepDone(stepDone(w, true, '✓ file set up'), true, '✓ applied');
  w = stepDone(w, false, '⚠ Built 9 sets · 5 with problems', true);
  ok(!w.done && stepOf(w) === 'guides' && w.results[2].warn === true && w.results[2].ok === false,
    `run/warn goes on: a sets step that built every set, some with problems, moves the run to the style guides (${JSON.stringify({ done: w.done, next: stepOf(w), last: w.results[2] })})`);
  // #3711 (Q-UF3 A): the owner's run of 2026-11-12. The update wrote all 47 sets, 2 left to check: not ok, but it did all
  // it was asked, so the run goes on to the style guides, where it read "Stopped at the update". (mutation: `main.ts`
  // passing `false` for the update's `warn` again is held by test:chrome; here `stepDone` ignoring `warn` → `run/update warn goes on`)
  const u = stepDone(startUpdate(['theme', 'update', 'guides'], []), true, '✓ applied');
  const uw = stepDone(u, false, '⚠ Updated 47 sets · 2 to check', true);
  ok(!uw.done && stepOf(uw) === 'guides' && uw.results[1].warn === true && uw.results[1].headline === '⚠ Updated 47 sets · 2 to check',
    `run/update warn goes on: an update that wrote every set, 2 to check, moves the run to the style guides (${JSON.stringify({ done: uw.done, next: stepOf(uw), last: uw.results[1] })})`);
  const ux = stepDone(u, false, '✗ update stopped at tag', false);
  ok(ux.done && stepOf(ux) === null, 'run/update stop ends: an update with a set stopped still ends the run');
  const ok2 = stepDone(startUpdate(['theme', 'guides'], []), true, '✓ applied', true);
  ok(ok2.results[0].warn === undefined && !ok2.done, 'run/warn: a clean step is never marked warn');
}

// ── phase 2: what is due (Q2909.8 A) ──────────────────────────────────────────────────────────────────────────────
const CAT2 = [entry('button'), entry('tag'), entry('badge'), entry('select'), entry('icon')] as unknown as Catalog;
const DUE = {
  present: ['button', 'tag', 'badge', 'select'], setUp: true, error: null,
  due: { button: { state: 'due', reason: 'definition' }, tag: { state: 'current' }, badge: { state: 'unrecorded' }, select: { state: 'due', reason: 'engine', moved: { parts: [], added: [], dropped: [], set: true } } },
} as const;
ok(same(dueSetsOf(CAT2, DUE), ['button', 'select']), 'Q2909.8 A due: the sets the ledger reads as due, in catalog order');
ok(same(unrecordedOf(CAT2, DUE), ['badge']), 'Q2909.8 A unrecorded: the sets the file holds with no ledger entry');
ok(same(unrecordedOf(CAT2, { ...DUE, due: {} }), ['button', 'tag', 'badge', 'select']), 'Q2909.8 A unrecorded: a set the ledger answered nothing for is not checked yet');
// A file whose variables differ from the brand, so Theme opens ticked (#3422 Q44 A).
const td = defaultTicks(CAT2, DUE, null, { present: DUE.present, theme: true, error: null, due: DUE.due });
ok(same([...td.update], ['button', 'select']) && td.handEdits === 'keep',
  'Q2909.8 A ticks: every due set is ticked, hand edits are kept, and a set never recorded is not ticked');
ok(same(stepsOf(td, DUE, []), ['theme', 'update']), 'Q2909.8 A steps: a file with due sets writes the theme, then updates the sets in place');
ok(same(stepsOf(td, DUE, ['icon']), ['theme', 'update', 'sets']), 'Q2909.8 A steps: the in-place update runs before the queued sets are added');
ok(same(stepsOf({ ...td, update: new Set() }, DUE, []), ['theme']), 'Q2909.8 A steps: unticked, the due sets are not a step');
const check = { sets: [
  { def: 'button', hash: 'a', members: 4, update: 2, add: 0, drop: 0, handEdited: 1, noBaseline: 0, blocked: false, upToDate: false },
  { def: 'select', hash: 'b', members: 2, update: 0, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: true, upToDate: false },
] };
ok(same(updatableOf(td, check), ['button']), 'Q2909.8 A update: a set the check blocks, or did not read, is left out of the update');
ok(dueCount(CAT2, DUE) === 2 && dueCount(CAT2, null) === 0 && dueCount(CAT2, { ...DUE, error: 'x' }) === 0, 'Q2909.8 A badge: it counts the due sets, and nothing before the host answers or when it could not read');
const hand = new Map([['tag', { edited: 3 }], ['button', { edited: 1 }]]);
ok(same(statusesOf('icon', DUE, hand, 'done'), ['new']), 'Q2909.8 A status: a set the file lacks reads Not in file');
ok(same(statusesOf('icon', DUE, hand, 'done', ['icon']), ['queued']) && UPDATE_COPY.status.queued === 'To add',
  'Q3129.4 A status: a queued set the file lacks reads To add, not Not in file');
ok(same(statusesOf('button', DUE, hand, 'done', ['button']), ['due', 'hand']), 'Q3129.2 A status: a queued set the file holds reads as the file holds it');
ok(same(statusesOf('button', DUE, hand, 'done'), ['due', 'hand']), 'Q2909.8 A status: a due set with hand edits reads Due and Hand-edited, both');
ok(same(statusesOf('tag', DUE, hand, 'done'), ['hand']), 'Q2909.8 A status: a hand-edited set reads Hand-edited, never Up to date (first class, not a warning)');
ok(same(statusesOf('badge', DUE, new Map(), 'running'), ['unchecked']), 'Q2909.8 A status: a set never recorded reads Not checked yet');
ok(same(statusesOf('select', DUE, new Map(), 'running'), ['due', 'checking']), 'Q2909.8 A status: while the pass has not reached a set, it reads Checking');
ok(same(statusesOf('tag', { ...DUE, due: { ...DUE.due } }, new Map(), 'done'), ['current']), 'Q2909.8 A status: a recorded set with no hand edits, once the pass is done, reads Up to date');
ok(same(statusesOf('tag', null, hand, 'done'), []), 'Q2909.8 A status: nothing before the host has answered');
// #3110: the host's answer at open is read from the ledger alone (`partial`), before any page loaded. A set it does not
// name may still be in the file, so it reads Checking, never Not in file; the checklist waits for the full read.
const PART = { ...DUE, present: ['button', 'tag'], partial: true, atOpen: true } as const;
ok(same(statusesOf('badge', PART, new Map(), 'running'), ['checking']), '#3110 status: at open, a set the ledger does not name reads Checking until the file is read, never Not in file');
ok(same(statusesOf('button', PART, new Map(), 'running'), ['due', 'checking']), '#3110 status: at open, a set the ledger names reads as the ledger says');
ok(same(statusesOf('badge', { ...PART, partial: undefined, atOpen: undefined }, new Map(), 'running'), ['new']), '#3110 status control: once the full read lands, a set it does not hold reads Not in file');
ok(dueCount(CAT2, PART) === 1, '#3110 badge: the answer at open counts the due sets the ledger names');
ok(awaitingRead(PART, undefined) && awaitingRead(PART, null), '#3110 checklist: it never opens on the answer at open; it waits for the file\'s own read');
ok(!awaitingRead(DUE, undefined) && !awaitingRead(DUE, null) && awaitingRead(DUE, DUE), '#3110 checklist control: a full read it has not seen opens it; the reading from before it asked does not');
// The host's full read after open yields between pages, so it can land after the checklist asked. It reads the stored
// brand, not the panel's (Q699 A), so the checklist keeps waiting for the answer to its own request.
const OPEN = { ...DUE, atOpen: true } as const;
ok(awaitingRead(OPEN, PART) && awaitingRead(OPEN, null), '#3110 checklist: the host\'s read after open, landing after the checklist asked, is not its answer');
ok(!awaitingRead(OPEN, undefined), '#3110 checklist control: once the checklist has its answer, a later read after open does not close it');
// ── #3129 Q833 A: the add queue ─────────────────────────────────────────────────────────────────────────────────────
// A catalog whose list order differs from its catalog order: Tag before Badge in the catalog, Badge before Tag in the
// list (rows alphabetical by label, Subcomponents last).
const CATQ = [entry('tag'), entry('badge'), entry('focus-ring', false), entry('button')] as unknown as Catalog;
const FILEQ = { present: ['button'], setUp: true, error: null, due: {} };
ok(same(queuedOf(CATQ, FILEQ, ['tag', 'badge']), ['badge', 'tag']), `Q833 A queue: shown and built in Components' list order, not the order it was queued in (${JSON.stringify(queuedOf(CATQ, FILEQ, ['tag', 'badge']))})`);
ok(same(queuedOf(CATQ, FILEQ, ['button', 'tag']), ['tag']), 'Q3129.2 A queue: a queued set the file holds leaves the queue at the next read');
ok(same(queuedOf(CATQ, FILEQ, ['focus-ring', 'retired', 'tag', 'tag']), ['tag']), 'Q3129.3 A queue: a set the engine cannot build, or no longer defines, is never shown; a set queued twice shows once');
ok(same(queuedOf(CATQ, null, ['tag']), []) && same(queuedOf(CATQ, FILEQ, null), []), 'queue: nothing before the host has read the file or the queue');
ok(same(newSetsOf(CATQ, FILEQ), ['tag', 'badge']), 'queue: Add all and the boxes offer the buildable sets the file lacks');
const DUEQ = { present: ['button'], setUp: true, error: null, due: { button: { state: 'due', reason: 'definition' } } } as const;
ok(same(badgeParts(CATQ, DUEQ, null, ['tag', 'badge', 'button']), { setup: false, add: 2, due: 1, theme: false, panels: false, guides: false, specs: false, cover: false }) && badgeCount(CATQ, DUEQ, null, ['tag', 'badge', 'button']) === 3,
  'Q3129.11 A badge: the queue counts, the sets the file lacks only, beside the due sets (2 to add, 1 due: 3)');
ok(same(badgeParts(CATQ, DUEQ, { present: ['button', 'tag'], theme: true, error: null, due: DUEQ.due }, ['tag', 'badge']), { setup: false, add: 1, due: 1, theme: true, panels: false, guides: false, specs: false, cover: false }),
  'Q3129.11 A badge: against the live recount, the queue counts the sets that recount found missing, and Theme counts as its own part');
ok(UPDATE_COPY.badgeName({ add: 7, due: 3, theme: false }) === 'Updates, 7 to add, 3 due' && UPDATE_COPY.badgeName({ add: 7, due: 3, theme: true }) === 'Updates, 7 to add, 3 due, theme'
  && UPDATE_COPY.badgeName({ add: 0, due: 2, theme: false }) === 'Updates, 2 due' && UPDATE_COPY.badgeName({ add: 0, due: 0, theme: true }) === 'Updates, theme',
  `Q3129.11 A badge name: split, "Updates, 7 to add, 3 due", with ", theme" when Theme counts, and no part at zero (${UPDATE_COPY.badgeName({ add: 7, due: 3, theme: true })})`);
const ru = startUpdate(['update', 'sets'], ['icon'], { defs: ['button'], previewHash: 'h', handEdits: 'keep' });
ok(stepOf(ru) === 'update' && same(ru.update, { defs: ['button'], previewHash: 'h', handEdits: 'keep' }), 'Q2909.8 A run: the update step carries its sets, the check\'s hash and the hand-edit choice');

// ── #3082 Q811 A: a due set's one-line reason, from what moved ─────────────────────────────────────────────────────
// The expected lines are typed here, DRAFT words (Q2909.10 A); the moved lists are planted.
ok(engineWhy({ parts: [{ part: 'focus-ring', facets: ['size'] }], added: [], dropped: [], set: false }) === 'Prism3 update: focus ring size',
  'Q811 A why: an engine update names the part and what moved in it');
ok(engineWhy({ parts: [{ part: 'label', facets: ['type', 'color'] }], added: ['leading-icon'], dropped: ['dot'], set: true }) === 'Prism3 update: label text and color, adds leading icon, drops dot, 1 more',
  'Q811 A why: parts added and dropped are named, three at most, then how many more');
ok(engineWhy({ parts: [], added: [], dropped: [], set: false }) === 'Prism3 update: its drawing changed', 'Q811 A why: a move with nothing to name still reads as an engine update');
ok(UPDATE_COPY.dueWhy({ state: 'due', reason: 'executor' }) === 'Prism3 update: it draws components differently' && UPDATE_COPY.dueWhy({ state: 'due', reason: 'definition' }) === 'Due · its settings changed',
  'Q811 A why: the executor and a setting each have their own line');
ok(UPDATE_COPY.dueWhy({ state: 'due', reason: 'engine' }) === 'Prism3 update: built by an earlier version, so the changes can’t be listed',
  '#3090 finding 1 why: an engine update over a set recorded with no print says so, never "built before Prism3 kept a record"');

// ── #3081 Q810 A: the badge counts everything Update file would change, live ─────────────────────────────────────────
// At load: the ledger's read against the stored brand, nothing due (DUE with every set current), no recount yet.
const CALM = { ...DUE, due: { button: { state: 'current' }, tag: { state: 'current' }, badge: { state: 'unrecorded' }, select: { state: 'current' } } } as const;
const live = (due: Record<string, unknown>, theme: boolean, error: string | null = null) => ({ present: DUE.present, theme, error, due: due as typeof DUE.due });
ok(badgeCount(CAT2, CALM, null) === 0 && badgeCount(CAT2, DUE, null) === 2,
  'Q810 A badge: before the first recount it reads the ledger at load, with no Theme item (0 on a calm file, 2 with two due)');
ok(badgeCount(CAT2, CALM, live(DUE.due, false)) === 2,
  'Q810 A badge: it rises when a setting changes: the recount against the panel\'s brand finds two sets due where the load read none');
ok(badgeCount(CAT2, CALM, live(CALM.due, true)) === 1 && badgeCount(CAT2, CALM, live(DUE.due, true)) === 3,
  'Q810 A badge: unapplied Theme changes count as one item, alone (1) and beside two due sets (3)');
ok(badgeCount(CAT2, DUE, live(CALM.due, false)) === 0,
  'Q810 A badge: it drops after a run: the recount after it finds nothing due and the file holding the panel\'s brand (0, though the load read 2)');
ok(badgeCount(CAT2, DUE, live({}, true, 'x')) === 2, 'Q810 A badge: a recount that could not read the file falls back to the load\'s read, with no Theme item');
ok(badgeCount(CAT2, CALM, { ...live({ ...DUE.due, icon: { state: 'due', reason: 'definition' } }, false), present: [...DUE.present] }) === 2,
  'Q810 A badge: only sets the file holds count (a due reading for a set not present is not counted)');
// The reduce keeps the newest answer: a slow answer to an older request never replaces a newer one.
const fd = (seq: number, theme: boolean) => ({ kind: 'file-due' as const, seq, present: DUE.present, theme, error: null, due: DUE.due });
const s2 = reduce(reduce(initialHostSession(), fd(2, true)), fd(1, false));
ok(s2.liveDue?.seq === 2 && s2.liveDue.theme === true, `Q810 A recount: an answer overtaken by a newer request never shows (held seq ${s2.liveDue?.seq})`);
ok(reduce(s2, fd(3, false)).liveDue?.theme === false, 'Q810 A recount (control): a newer answer replaces the one held');

// ── #3137: the Usage panels group ───────────────────────────────────────────────────────────────────────────────────
{
  const CATP = [entry('button'), entry('tag'), entry('badge'), entry('divider'), entry('icon')] as unknown as Catalog;
  const FP = { present: ['button', 'tag', 'badge', 'divider', 'icon'], setUp: true, error: null,
    due: { button: { state: 'due', reason: 'definition' }, tag: { state: 'current' }, badge: { state: 'current' }, divider: { state: 'current' } },
    unpaneled: ['divider', 'button', 'badge'], panelLeads: 4 } as const;
  ok(same(panelSetsOf(CATP, FP), ['badge', 'divider']),
    `Q3137.1 A panels: a Due set is left out (its update draws the panel), and the rest are listed in catalog order (${JSON.stringify(panelSetsOf(CATP, FP))})`);
  ok(same(panelSetsOf(CATP, FP, ['badge']), ['divider']), 'Q3137.1 A panels: a queued set is left out too: its build draws the panel');
  ok(same(panelSetsOf(CATP, { ...FP, unpaneled: undefined }), []) && same(panelSetsOf(CATP, null), []), 'Q3137.1 A panels: with panels off (no list from the host), or before any read, the group is empty');
  // #6661: a set whose updates are off is one the run leaves as it is, so it is neither listed nor counted; back once on.
  {
    const off = { ...FP, due: { ...FP.due, badge: { state: 'off', by: 'designer' } } };
    ok(same(panelSetsOf(CATP, off), ['divider']), `#6661 panels: a set with its updates off isn't listed (${JSON.stringify(panelSetsOf(CATP, off))})`);
    const only = { ...off, unpaneled: ['badge'] };
    const parts = badgeParts(CATP, only as never, null, []);
    ok(parts.panels === false && defaultTicks(CATP, only).panels === false, `#6661 panels: and with only it lacking a panel, Updates counts no usage panel (${JSON.stringify(parts)})`);
    ok(same(panelSetsOf(CATP, { ...only, due: { ...FP.due, badge: { state: 'current' } } }), ['badge']), '#6661 panels: listed again once its updates are back on');
  }
  const tp = defaultTicks(CATP, FP);
  ok(tp.panels === true && same([...tp.update], ['button']), `Q3137.1 A ticks: the group's one tick is on by default, beside the due sets (${tp.panels})`);
  ok(defaultTicks(CATP, { ...FP, unpaneled: ['button'] }).panels === false, 'Q3137.1 A ticks: with nothing to list (only a Due set lacks its panel), no tick is on');
  ok(same(checkScopeOf(['button'], tp, panelSetsOf(CATP, FP)), ['button', 'badge', 'divider']) && same(checkScopeOf(['button'], { panels: false }, ['badge']), ['button']),
    'Q3137.2 A check: the scoped check reads the panel sets with Due while ticked, and Due alone when not');
  const check = { sets: [{ def: 'button', blocked: false }, { def: 'badge', blocked: false }, { def: 'divider', blocked: true }] as never };
  // #6758: the line for a check that failed: why, then up to three names, or two and how many more. (mutation: `out` ignored → this arm)
  ok(same([['Figma closed the file.', []], ['no', ['Button']], ['no', ['A', 'B', 'C']], ['no', ['A', 'B', 'C', 'D']]].map(([why, out]) => UPDATE_COPY.checkError(why as string, out as string[])), [
    'Couldn’t check the sets: Figma closed the file. Close this and try again.', 'Couldn’t check the sets: no. Left out of this update: Button. Close this and try again.',
    'Couldn’t check the sets: no. Left out of this update: A, B and C. Close this and try again.', 'Couldn’t check the sets: no. Left out of this update: A, B and 2 more. Close this and try again.']),
  '#6758 check failed: the line says why, and what it leaves out');
  ok(UPDATE_COPY.checkError('no.', ['Button'], true) === 'Couldn’t check the sets: no. Left out of this update: Button', '#6758 check failed, run ended: nothing to close, and no last period of its own');
  // What a run that ends on its update leaves undone: its sets, then each step after it. Sets added first are done.
  // (mutation: only `update.defs` named → the first; `r.sets` named whatever ran → the second)
  {
    const up = { defs: ['button', 'badge'], previewHash: '', handEdits: 'keep' as const }, N = (id: string): string => id.toUpperCase();
    const at = (steps: Parameters<typeof startUpdate>[0], done: number) => { let r = startUpdate(steps, ['avatar'], up); for (let i = 0; i < done; i++) r = stepDone(r, true, 'ok'); return leftOutOf(r, N); };
    const got = [at(['theme', 'update', 'sets', 'guides'], 1), at(['theme', 'sets', 'update', 'guides'], 2)];
    ok(same(got, [['BUTTON', 'BADGE', 'AVATAR', UPDATE_COPY.guides], ['BUTTON', 'BADGE', UPDATE_COPY.guides]]), `#6758 left out: the sets to add are named, unless they were added first (${JSON.stringify(got)})`);
  }
  // #6824: what the update is held to, set by set: the person's own check, with its place from the last one. One either check couldn't
  // read has no entry, so the plugin leaves it. (mutation: the last check's hash sent for every set → this arm)
  {
    const was = [{ def: 'button', hash: 'a', drawn: '1' }, { def: 'badge', hash: 'b', drawn: '1' }] as never;
    const got = seenOf(['button', 'badge'], was, [{ def: 'button', hash: 'z', drawn: '2' }] as never);
    ok(same(got, { button: ['a', '2', []] }), `#6824 held to: the hash the person reviewed, never the last check's, and no entry for a set it couldn't read (${JSON.stringify(got)})`);
  }
  ok(same(updateDefsOf(tp, check, ['badge', 'divider']), ['button', 'badge']),
    'Q3137.2 A update: the panel sets join the ticked Due sets in the update step, less one the check blocked');
  const byTheme = { sets: [{ def: 'badge', hash: 'a', blocked: true, themeBlocked: true }] as never };
  ok(same(updateDefsOf({ ...tp, update: new Set(), theme: true }, byTheme, ['badge']), ['badge']) && same(updateDefsOf({ ...tp, update: new Set(), theme: false }, byTheme, ['badge']), []),
    '#6848 update: a panel set only Theme blocks rides a run with Theme, as a Due set does, and not one without');
  ok(same(updateDefsOf({ ...tp, panels: false }, check, ['badge', 'divider']), ['button']), 'Q3137.2 A update: unticked, the panel sets stay out of the update');
  ok(same(stepsOf({ ...tp, update: new Set(updateDefsOf({ ...tp, update: new Set() }, check, ['badge'])) }, FP, []).includes('update'), true),
    'Q3137.2 A steps: with only the panels ticked, the in-place update step runs');
  const bp = badgeParts(CATP, FP, null, null);
  ok(same(bp, { setup: false, add: 0, due: 1, theme: false, panels: true, guides: false, specs: false, cover: false }) && badgeCount(CATP, FP, null, null) === 2,
    `Q3137.4 A badge: the group counts as one item however many sets it lists (${JSON.stringify(bp)}: ${badgeCount(CATP, FP, null, null)})`);
  const live = { present: FP.present, theme: false, error: null, due: FP.due, unpaneled: [] as string[] };
  ok(badgeParts(CATP, FP, live, null).panels === false, 'Q3137.4 A badge: the live recount\'s census replaces the read\'s, so a group it finds empty does not count');
  ok(UPDATE_COPY.badgeName({ add: 2, due: 2, theme: false, panels: true }) === 'Updates, 2 to add, 2 due, usage'
    && UPDATE_COPY.badgeName({ add: 0, due: 0, theme: false, panels: true }) === 'Updates, usage',
    `Q3137.4 A badge name: ", usage" when the group counts (${UPDATE_COPY.badgeName({ add: 2, due: 2, theme: false, panels: true })})`);
  // #4762 (approved on #4782, 2026-12-02): ", style guides" when the Style guides row counts. Literal.
  ok(UPDATE_COPY.badgeName({ add: 1, due: 0, theme: false, panels: false, guides: true }) === 'Updates, 1 to add, style guides',
    `#4762 badge name: ", style guides" when the row counts (${UPDATE_COPY.badgeName({ add: 1, due: 0, theme: false, panels: false, guides: true })})`);
}

// #6562 (owner A, 2026-12-31): the button counts what an update would change, Set up file included, and no set left alone for
// its hand edits. Typed. Mutations, each failing by name: `setup` left out of `badgeSum` → `#6562 not set up`; `setupOfferedOf`
// in place of `!f.setUp` → `#6562 lacking`; Theme counted only as the recount says → `#6562 new file`; the ledger's read at
// open counted (`partial` not asked) → `#6562 partial`; kept sets added to `due` → `#6562 kept`.
{
  const base = { present: ['button', 'tag'], setUp: true, error: null, due: { button: { state: 'due', reason: 'definition' }, tag: { state: 'kept', held: { members: 1, changes: ['fill'] } } } } as const;
  const fresh = { present: [], setUp: false, error: null, due: {} } as const;
  const lacking = { ...base, setupIncomplete: ['the header template'] };
  const live = { present: base.present, theme: false, error: null, due: base.due };
  const empty = { present: [], theme: true, error: null, due: {} };
  ok(badgeCount(CATQ, fresh as never, empty) === 2 && badgeCount(CATQ, fresh as never, null) === 2,
    `#6562 not set up: Set up file and Theme count, as both start checked (${badgeCount(CATQ, fresh as never, empty)}, ${badgeCount(CATQ, fresh as never, null)})`);
  ok(badgeCount(CATQ, fresh as never, { ...empty, theme: false }) === 2, `#6562 new file: Theme counts on a file not set up though it already holds the brand, as its row starts checked (${badgeCount(CATQ, fresh as never, { ...empty, theme: false })})`);
  const ticks = defaultTicks(CATQ, fresh as never, null, { ...empty, theme: false });
  ok(ticks.setup && ticks.theme, 'premise: the Queue opens both checked there');
  ok(badgeCount(CATQ, lacking as never, live) === 1 && !defaultTicks(CATQ, lacking as never, null, live).setup,
    `#6562 lacking: a set-up file that lacks something lists Set up file unchecked, and it is not counted (${badgeCount(CATQ, lacking as never, live)})`);
  ok(badgeCount(CATQ, { ...fresh, partial: true } as never, null) === 0, '#6562 partial: the read at open, which looks for nothing setup builds, counts none');
  ok(badgeCount(CATQ, base as never, live) === 1, '#6562 kept: a set left alone for its hand edits is not counted');
  ok(badgeCount(CATQ, { ...base, retired: 4 } as never, live) === 1, '#6562 icons: unused icons, which an update removes only once ticked, are not counted');
  ok(UPDATE_COPY.badgeName(badgeParts(CATQ, fresh as never, empty)) === 'Updates, set up file, theme', `#6562 name: the button's name says it (${UPDATE_COPY.badgeName(badgeParts(CATQ, fresh as never, empty))})`);
}

// #4992 S1: the Queue's count, typed: Theme, 2 added, 3 due, 1 Kept edits set run, the Usage panels group = 8; nothing = 0.
ok(queueItemsOf({ setup: false, theme: true, added: 2, due: 3, kept: 1, panels: true, guides: false }) === 8
  && queueItemsOf({ setup: true, theme: false, added: 0, due: 0, kept: 0, panels: false, guides: true }) === 2
  && queueItemsOf({ setup: false, theme: false, added: 0, due: 0, kept: 0, panels: false, guides: false }) === 0, '#4992 S1 queue count: one per row, a group or row of Docs one each');

// ── #3421 (owner decision Q39 A): Kept edits, and the sets a Theme run unblocks ─────────────────────────────────────────
{
  const CATK = [entry('button'), entry('tag'), entry('badge')] as unknown as Catalog;
  const FK = { present: ['button', 'tag', 'badge'], setUp: true, error: null,
    due: { button: { state: 'due', reason: 'definition' }, tag: { state: 'kept', held: { members: 12, changes: ['border → color/x'] } }, badge: { state: 'current' } } } as const;
  ok(same(keptSetsOf(CATK, FK), ['tag']) && same(dueSetsOf(CATK, FK), ['button']),
    'Q39 A kept: a set whose kept edits held changes back is listed under Kept edits, never under Due');
  ok(same(statusesOf('tag', FK, new Map(), 'done'), ['kept']), 'Q39 A status: a Kept edits set reads Kept edits, never Up to date');
  const tk = defaultTicks(CATK, FK);
  ok(same(checkScopeOf(['button'], tk, [], ['tag']), ['button']), 'Q39 A check: a Kept edits set left on Keep is not checked or run');
  const tko = { ...tk, kept: new Map([['tag', 'overwrite' as const]]) };
  ok(same(checkScopeOf(['button'], tko, [], ['tag']), ['button', 'tag']), 'Q39 A check: a Kept edits set given Overwrite joins the scoped check');
  const ck = { sets: [{ def: 'button', blocked: false }, { def: 'tag', blocked: false }] as never };
  ok(same(updateDefsOf(tko, ck, [], ['tag']), ['button', 'tag']) && same(updateDefsOf(tk, ck, [], ['tag']), ['button']),
    'Q39 A update: the update step takes a Kept edits set given Overwrite, and leaves one on Keep');
  ok(same(keptChoicesOf(tko, ['button', 'tag']), { tag: 'overwrite' }), 'Q39 A run: the set\'s own choice rides the update (`UpdateChoices.sets`)');
  const tb = { sets: [{ def: 'button', hash: 'a', blocked: true, themeBlocked: true }] as never };
  // Theme's tick set here, both ways: since #3422 (Q44 A) the default tick follows the live recount, which this arm is not about.
  ok(same(updateDefsOf({ ...tk, theme: true }, tb, []), ['button']) && same(updateDefsOf({ ...tk, theme: false }, tb, []), []),
    '#3421 order: a set blocked only by Theme\'s variables rides a run with Theme, and not one without');
  ok(recheckFirst(['button'], ['button'], tb), '#3421 order: such a set is checked again after Theme, not applied under the check\'s hash');
  ok(same(seenOf(['button'], [{ def: 'button', hash: 'a', drawn: '1', themeBlocked: true }] as never, [{ def: 'button', hash: 'b', drawn: '2' }] as never), { button: ['b', '2', []] }),
    '#3421 order: after Theme a theme-blocked set may read otherwise, so it is held to the check after it');
  // #7203: and the variants that check listed an edit on, so a set that has changed since can name the others.
  ok(same(seenOf(['button'], [{ def: 'button', hash: 'a', drawn: '1', list: [{ member: 'size=large' }, { member: 'size=large' }, { member: 'size=small' }] }] as never, [{ def: 'button', hash: 'a', drawn: '1' }] as never), { button: ['a', '1', ['size=large', 'size=small']] }),
    '#7203 held to: with each variant the person was shown an edit on, once');
  ok(UPDATE_COPY.keptLine({ members: 12, changes: ['border → color/x'] }) === '12 variants keep your edits in place of 1 of Prism3’s values: border → color/x',
    'Q39 A copy: a Kept edits set\'s line names its members and each change held back');
}

// #3713: A BLOCKED SET NAMES ITS OWN REASON, in plain words, with the step that clears it where one exists. The blocker
// lines here are literals copied from `apps/plugin/src/update-plan.ts` (`fileBlockers`, `setRefusal`, `dryRunSet`), not
// read from it, and the expected lines are literals (docs/34). `apps/plugin/test-update-kept-run.ts` runs a real check's
// blockers through the same copy. MUTATIONS: the blocked branch back to one fixed line → every arm below; the first
// reason dropped for the last (`reasons[reasons.length - 1]`) → `#3713 first reason`.
{
  // The set names come from the caller's name function (the shell passes `displayNameOf`, owner decision Q392): typed
  // here as a literal map, never derived from the id, so a line that names a set by its id instead fails.
  const NAMES: Record<string, string> = { icon: 'Icon', 'provider-logo': 'Provider logo', 'sign-in-button': 'Sign-in button' };
  const nameOf = (id: string): string => NAMES[id] ?? `?${id}`;
  const C = (reasons?: string[], themeBlocked = false) => ({ def: 'icon', hash: 'h', members: 4, update: 0, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: true, upToDate: false, ...(themeBlocked ? { themeBlocked: true as const } : {}), ...(reasons ? { reasons } : {}) });
  const B = (reasons?: string[]) => UPDATE_COPY.checked(C(reasons), false, nameOf);
  const BT = (reasons: string[]) => UPDATE_COPY.checked(C(reasons), true, nameOf);
  const cases: [string, string][] = [
    ['Not in this file: icon/close, icon/check. Build icon first, then run Update file again', 'Can’t update yet — it needs Icon, which this file doesn’t have. Add Icon on Components first.'],
    ['3 variables Prism3 binds are not in this file (a, b, c)', 'Can’t update yet — it needs 3 variables this file doesn’t have. Add Theme to this update to write them.'],
    ['1 variable Prism3 binds is not in this file (a)', 'Can’t update yet — it needs 1 variable this file doesn’t have. Add Theme to this update to write them.'],
    ['text styles not in this file: body/md, label/sm', 'Can’t update yet — it needs text styles this file doesn’t have: body/md, label/sm. Add Theme to this update to write them.'],
    ['text style not in this file: body/md', 'Can’t update yet — it needs a text style this file doesn’t have: body/md. Add Theme to this update to write them.'],
    ['effect styles not in this file: a, b, c, and 2 more', 'Can’t update yet — it needs effect styles this file doesn’t have: a, b, c, and 2 more. Add Theme to this update to write them.'],
    ['components Prism3 swaps to are not in this file: sign-in-button/default, icon/a, icon/b, and 1 more', 'Can’t update yet — it swaps to Sign-in button, Icon, and 1 more, which this file doesn’t have. Add Sign-in button, Icon, and 1 more on Components first.'],
    ['component Prism3 swaps to is not in this file: provider-logo/default', 'Can’t update yet — it swaps to Provider logo, which this file doesn’t have. Add Provider logo on Components first.'],
    ['fonts: Inter Bold will not load, so text could not be written', 'Can’t update yet — these fonts won’t load: Inter Bold. Install or turn them on in Figma, then open this again.'],
    ['an axis Prism3 removed would collapse variants onto one coordinate, and they cannot stay in the set', 'Can’t update yet — a property it drops would merge variants into one.'],
    ['the axes change, and 12 variants not built by Prism3 would be left on the old ones (a; b; c)', 'Can’t update yet — its properties change, and 12 variants not built by Prism3 would be left behind. Remove the extra variants in Figma, or send it with Report a problem.'],
    ['renaming size=small would give it the name of another variant (size=sm)', 'Can’t update yet — renaming size=small would clash with size=sm. Rename or remove one of them in Figma.'],
    ['2 variants share the coordinate size=medium (1:2, 1:3) — the set is refused rather than one picked', 'Can’t update yet — 2 variants share one name, size=medium. Rename or remove the extra one in Figma.'],
    ["the variants disagree on the axis list ([size] vs [size,tone]), so Figma cannot read the set's properties (#1780)", 'Can’t update yet — its variants don’t all have the same properties. Fix the variant names in Figma.'],
    // D3721.1 b: a shape not known here gets one fixed line and Report a problem, never the engine's words.
    ["the set's property definitions could not be read", 'Can’t update yet — Figma can’t read its properties. Fix the variant names in Figma.'],
    ['Prism3 names a variant that is not a coordinate: x (#1234)', 'Can’t update yet — Prism3 couldn’t plan its update. The fault is Prism3’s, not your file’s. Report it with Report a problem.'],
    ['a reason that is not on the plugin’s list', 'Can’t update yet — the check gave a reason Studio doesn’t recognize. Report it with Report a problem.'],
  ];
  for (const [line, want] of cases) ok(B([line]) === want, `#3713 reason: "${line.slice(0, 40)}…" reads "${want}" (got "${B([line])}")`);
  ok(B(['3 variables Prism3 binds are not in this file (a, b, c)', 'text styles not in this file: x', 'fonts: A B will not load, so text could not be written']) === 'Can’t update yet — it needs 3 variables this file doesn’t have. Add Theme to this update to write them. 2 more reasons.',
    `#3713 first reason: the line names the first reason and counts the rest (got "${B(['3 variables Prism3 binds are not in this file (a, b, c)', 'x', 'y'])}")`);
  ok(B() === 'Can’t update yet — the check gave no reason.' && blockedLine([]) === B(), '#3713 no reason: a blocked set with no reason says so, never points elsewhere');
  // #5008: the steps that clear a blocker use the Updates drawer's verb, Add, never the checklist's Tick (words approved by the owner, 2026-12-07).
  // MUTATION: either `next` back to "Tick …" → these arms, by name.
  ok(B(['1 variable Prism3 binds is not in this file (a)']) === 'Can’t update yet — it needs 1 variable this file doesn’t have. Add Theme to this update to write them.',
    `#5008 Theme: a blocker Theme clears says "Add Theme to this update to write them." (got "${B(['1 variable Prism3 binds is not in this file (a)'])}")`);
  ok(B(['component Prism3 swaps to is not in this file: provider-logo/default']) === 'Can’t update yet — it swaps to Provider logo, which this file doesn’t have. Add Provider logo on Components first.',
    `#5008 a set: a blocker a missing set causes says "Add Provider logo on Components first." (got "${B(['component Prism3 swaps to is not in this file: provider-logo/default'])}")`);
  // #5011: the check refuses a def with two sets of its name (`update-plan.ts`: "2 sets are named Popover"); the drawer
  // names it under Can't update yet, in words, never the unknown shape's line. Words approved by the owner, 2026-12-07.
  // MUTATION: the shape dropped from `blockedWhy` → this arm, by name.
  ok(blockedReason(['2 sets are named Popover']) === '2 sets in this file are named Popover. Rename or remove the extra one in Figma.',
    `#5011 refused: "2 sets are named Popover" reads "2 sets in this file are named Popover. Rename or remove the extra one in Figma." (got "${blockedReason(['2 sets are named Popover'])}")`);
  // #6758, #6775: List item, Banner, or a set that can't be read, waits: the row says for what, and what clears it. Typed here.
  // (mutation: the shape dropped from `blockedWhy` → these)
  for (const [line, said] of [
    ["It waits, because Prism3 couldn't read it (Error: in get_id: not now)", 'It waits, because Prism3 couldn’t read it (Error: in get_id: not now).'],
    ['It waits for "Tag usage", because Prism3 couldn\'t read it (TypeError: no)', 'It waits for "Tag usage", because Prism3 couldn’t read it (TypeError: no).'],
    ['It waits, because it would lose text edited by hand on the items in list: type=ordered. Reset that text, then run Update file again', 'It waits, because it would lose text edited by hand on the items in list: type=ordered. Reset that text, then run Update file again.'],
    ['It waits, because it would lose lines on a sheet edited by hand: "Tag usage". Copy the words you need, delete that sheet, then run Update file again', 'It waits, because it would lose lines on a sheet edited by hand: "Tag usage". Copy the words you need, delete that sheet, then run Update file again.'],
  ] as const) ok(blockedReason([line]) === said, `#6758 waits: the row gives the reason (got "${blockedReason([line])}")`);
  // Each "It waits" line the plugin's source writes, whatever it fills in, is one the row reads. (mutation: a reworded one → this arm)
  {
    const src = ['update-reasons.ts'].map((f) => readFileSync(new URL(`../plugin/src/${f}`, import.meta.url), 'utf8')).join('\n');
    const lines = [...src.matchAll(/`(It waits(?:[^`$]|\$\{(?:[^{}`]|`[^`]*`)*\})*)`/g)].map((m) => m[1].replace(/\$\{(?:[^{}`]|`[^`]*`)*\}/g, 'x'));
    const lost = lines.filter((l) => /doesn’t recognize/.test(blockedReason([l])));
    ok(lines.length >= 3 && !lost.length, `#6758 waits: every such line in the plugin's source is read (${lines.length} lines; not read ${JSON.stringify(lost)})`);
  }
  ok(!cases.some(([, w]) => /agent’s update check/.test(w)) && !/agent’s update check/.test(B()), '#3713: no line points at the agent\'s update check');
  // Theme ticked: the reasons Theme's run clears no longer lead or count, so the row never asks for Theme again and
  // names what still blocks (the verdict on #3721, should-fix 2). MUTATION: `blockedLine` ignoring `theme` → this arm.
  ok(BT(['3 variables Prism3 binds are not in this file (a, b, c)', 'text styles not in this file: x', 'component Prism3 swaps to is not in this file: provider-logo/default']) === 'Can’t update yet — it swaps to Provider logo, which this file doesn’t have. Add Provider logo on Components first.',
    `#3713 theme ticked: the row skips what Theme clears and leads with what still blocks (got "${BT(['3 variables Prism3 binds are not in this file (a, b, c)', 'text styles not in this file: x', 'component Prism3 swaps to is not in this file: provider-logo/default'])}")`);
  ok(B(['3 variables Prism3 binds are not in this file (a, b, c)', 'component Prism3 swaps to is not in this file: provider-logo/default']) === 'Can’t update yet — it needs 3 variables this file doesn’t have. Add Theme to this update to write them. 1 more reason.',
    '#3713 theme ticked (control): with Theme not ticked, the variables still lead and the swap target is counted');
  ok(UPDATE_COPY.checked({ def: 'tag', hash: 'h', members: 4, update: 0, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: true, upToDate: false, themeBlocked: true, reasons: ['1 variable Prism3 binds is not in this file (a)'] }, true) === 'Updated after Theme — Theme first writes the variables and styles it uses',
    '#3713 (#3421 kept): a set only Theme blocks, with Theme ticked, still reads Updated after Theme');
}


// #3711 (Q-UF2 A): THE CALLOUT BEFORE THE RUN. The changes the update step passes on to files that use the library, from
// the sets it runs, each named, and the count the button carries. A set the update does not run adds nothing. Literals.
// (mutations: `libraryChangesOf` reading every checked set, not the run's → `uf2/only the run's sets`; the button's count
// dropped → `uf2/button`)
{
  const set = (def: string, changes?: { count: number; lines: string[] }) => ({ def, hash: def, members: 4, update: 1, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: false, upToDate: false, ...(changes ? { changes } : {}) });
  const check = { sets: [set('wallet-button', { count: 2, lines: ['Wallet button · variant=a · retired', 'Wallet button · variant=b · retired'] }), set('tag', { count: 1, lines: ['Tag · property label · removed'] }), set('badge')] };
  // #4481: these arms read the count and the lines; the split by kind has its own arms below.
  const libraryChangesOf = (defs: readonly string[], c: Parameters<typeof libraryChangesOfFull>[1]) => { const x = libraryChangesOfFull(defs, c); return { count: x.count, lines: x.lines }; };
  ok(same(libraryChangesOf(['wallet-button', 'badge'], check), { count: 2, lines: ['Wallet button · variant=a · retired', 'Wallet button · variant=b · retired'] }),
    `uf2/only the run's sets: the callout names the changes of the sets the update runs, and counts them (${JSON.stringify(libraryChangesOf(['wallet-button', 'badge'], check))})`);
  ok(same(libraryChangesOf(['wallet-button', 'tag'], check), { count: 3, lines: ['Wallet button · variant=a · retired', 'Wallet button · variant=b · retired', 'Tag · property label · removed'] }),
    'uf2/two sets: each set the update runs adds its changes, in run order');
  ok(same(libraryChangesOf(['badge'], check), { count: 0, lines: [] }) && same(libraryChangesOf(['wallet-button'], null), { count: 0, lines: [] }),
    'uf2/none: no callout while no set the update runs has changes, or before the check answers');
  ok(UPDATE_COPY.goLibrary(2) === 'Update, including 2 library changes' && UPDATE_COPY.goLibrary(1) === 'Update, including 1 library change',
    `uf2/button: the button carries the count (${UPDATE_COPY.goLibrary(2)} | ${UPDATE_COPY.goLibrary(1)})`);
  // Review of #3751 at 6fa8b4cd, S2: THE PANEL'S COUNT PAST THE CAP. The host caps a set's lines at 8 plus one "n more"
  // line but counts every change (`uf2/checked set past the cap`, plugin side); the panel's count must be the host's
  // count, not the lines it was sent. Literal: 11 changes arrive as 9 lines. (mutation: `libraryChangesOf` summing
  // `c.lines.length` → this arm)
  const nine = [...Array.from({ length: 8 }, (_, i) => `Wallet button · variant=v${i + 1} · retired`), 'wallet-button: 3 more changes not listed.'];
  const cap = libraryChangesOfFull(['wallet-button'], { sets: [set('wallet-button', { count: 11, lines: nine })] });
  ok(cap.count === 11 && cap.lines.length === 9 && UPDATE_COPY.goLibrary(cap.count) === 'Update, including 11 library changes',
    `uf2/past the cap: the button counts all 11 changes while the callout lists 9 lines (${JSON.stringify({ count: cap.count, lines: cap.lines.length })})`);
  // #7086 (owner, 2026-12-31): a set the check read as blocked only by Theme's variables and styles (#3421) is in a run with
  // Theme in, so its changes are in the callout and the count; with Theme held it isn't, and neither are they. What the plugin
  // lists for such a set is `test-library-changes-before.ts`.
  const tb = { ...set('tag', { count: 1, lines: ['Tag · property label · removed'] }), blocked: true, themeBlocked: true as const, reasons: ['1 variable Prism3 binds is not in this file (a)'] };
  const tcheck = { sets: [set('wallet-button', { count: 2, lines: ['Wallet button · variant=a · retired', 'Wallet button · variant=b · retired'] }), tb] };
  const ticksWith = (theme: boolean) => ({ setup: false, theme, guides: false, panels: false, update: new Set(['wallet-button', 'tag']), handEdits: 'keep' as const, kept: new Map() });
  const countWith = (theme: boolean): number => libraryChangesOf(updateDefsOf(ticksWith(theme), tcheck, []), tcheck).count;
  ok(countWith(true) === 3 && countWith(false) === 2,
    `#7086 uf2/theme-blocked: a set only Theme blocks adds its changes to the count with Theme ticked, and none without (${countWith(true)}, ${countWith(false)})`);
}

// #4481 (owner decision A, 2026-11-23): THE CALLOUT'S ONE LINE COUNTS THE CHANGES BY KIND. Each set's split comes from
// the host (`changeKinds`, plugin side); the summary adds the run's sets together and names each kind's sets. Neutral
// fixtures and literals typed here: 8 changes break one set, 2 retire members of each of two others, and the line says
// 8 + 4 = 12. A set the update does not run adds nothing. A set sent without its split leaves the total alone, never a
// guessed split. MUTATIONS: `libraryChangesOf` summing one set's split only, or reading every checked set → `#4481 counts
// by kind`; `librarySummary` dropping the retired clause → `#4481 summary words`; a split dropped for one set still
// summed → `#4481 no split`.
{
  const set = (def: string, changes?: { count: number; lines: string[]; kinds?: { breaks: number; retired: number; leaves: number } }) => ({ def, hash: def, members: 4, update: 1, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: false, upToDate: false, ...(changes ? { changes } : {}) });
  const lines = (name: string, n: number, what: string) => Array.from({ length: n }, (_, i) => `${name} · variant=v${i + 1} · ${what}`);
  const check = { sets: [
    set('panel', { count: 8, lines: lines('Panel', 8, 'merged and removed'), kinds: { breaks: 8, retired: 0, leaves: 0 } }),
    set('chip', { count: 2, lines: lines('Chip', 2, 'retired'), kinds: { breaks: 0, retired: 2, leaves: 0 } }),
    set('glyph', { count: 2, lines: lines('Glyph', 2, 'retired'), kinds: { breaks: 0, retired: 2, leaves: 0 } }),
    set('meter', { count: 3, lines: lines('Meter', 3, 'removed'), kinds: { breaks: 3, retired: 0, leaves: 0 } }),
  ] };
  const names: Record<string, string> = { panel: 'Panel', chip: 'Chip', glyph: 'Glyph', meter: 'Meter' };
  const nameOf = (id: string): string => names[id] ?? id;
  const lib = libraryChangesOfFull(['panel', 'chip', 'glyph'], check);
  ok(lib.count === 12 && same(lib.kinds, { breaks: 8, retired: 4, leaves: 0 }) && same(lib.setsBy, { breaks: ['panel'], retired: ['chip', 'glyph'], leaves: [] }) && lib.lines.length === 12,
    `#4481 counts by kind: the run's 12 changes split 8 that break, 4 retired, each kind naming its sets, the unrun set left out (${JSON.stringify({ count: lib.count, kinds: lib.kinds, setsBy: lib.setsBy })})`);
  ok(UPDATE_COPY.librarySummary(lib, nameOf) === '12 changes reach files that use this library: 8 break their instances (Panel), 4 are retired (Chip and Glyph).',
    `#4481 summary words: one line, the total, then each kind with its sets (${UPDATE_COPY.librarySummary(lib, nameOf)})`);
  const one = libraryChangesOfFull(['chip'], { sets: [set('chip', { count: 1, lines: ['Chip · variant=a · retired'], kinds: { breaks: 0, retired: 1, leaves: 0 } })] });
  const gone = libraryChangesOfFull(['tag'], { sets: [set('tag', { count: 1, lines: ['Tag · renamed'], kinds: { breaks: 0, retired: 0, leaves: 1 } })] });
  ok(UPDATE_COPY.librarySummary(one, nameOf) === '1 change reaches files that use this library: 1 is retired (Chip).'
    && UPDATE_COPY.librarySummary(gone) === '1 change reaches files that use this library: 1 takes a set out of the library (tag).',
    `#4481 summary words: one change, and a set leaving the library (${UPDATE_COPY.librarySummary(one, nameOf)} | ${UPDATE_COPY.librarySummary(gone)})`);
  const mixed = { sets: [check.sets[0], set('chip', { count: 2, lines: lines('Chip', 2, 'retired') })] };
  const ns = libraryChangesOfFull(['panel', 'chip'], mixed);
  ok(ns.count === 10 && ns.kinds === null && UPDATE_COPY.librarySummary(ns, nameOf) === '10 changes reach files that use this library.',
    `#4481 no split: a set sent without its split leaves the total alone (${JSON.stringify({ count: ns.count, kinds: ns.kinds })} | ${UPDATE_COPY.librarySummary(ns, nameOf)})`);
  ok(UPDATE_COPY.libraryShow === 'Show the changes' && UPDATE_COPY.libraryHide === 'Hide the changes', '#4481 summary words: the control that shows the full list');
}

// #3713 (2 of 4): THE DUE SETS THE ANSWER BLOCKS ARE LISTED APART. Literals (docs/34). MUTATION: `blockedDueOf` returning
// every Due set, or none → `#3713 apart`.
{
  const ck = { sets: [
    { def: 'button', hash: 'a', members: 4, update: 2, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: false, upToDate: false },
    { def: 'icon', hash: 'b', members: 9, update: 0, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: true, upToDate: false, reasons: ['2 variants share the coordinate size=medium (1:2, 1:3) — the set is refused rather than one picked'] },
    { def: 'tag', hash: 'c', members: 4, update: 0, add: 0, drop: 0, handEdited: 0, noBaseline: 0, blocked: true, upToDate: false, themeBlocked: true as const, reasons: ['1 variable Prism3 binds is not in this file (a)'] },
  ] };
  ok(same(blockedDueOf(['button', 'icon', 'tag', 'select'], ck, false), ['icon', 'tag']), '#3713 apart: without Theme, the sets the answer blocks are listed apart, a set it did not read is not');
  ok(same(blockedDueOf(['button', 'icon', 'tag'], ck, true), ['icon']), '#3713 apart: with Theme ticked, a set only Theme blocks stays in Due (#3421)');
  ok(same(blockedDueOf(['button', 'icon'], null, false), []), '#3713 apart: before the answer, no set is listed apart');
  ok(blockedReason(ck.sets[1].reasons) === '2 variants share one name, size=medium. Rename or remove the extra one in Figma.'
    && blockedReason(undefined) === 'The check gave no reason.' && UPDATE_COPY.blocked === 'Can’t update yet',
    `#3713 apart copy: the group is "Can't update yet", and each row's reason is a sentence (got "${blockedReason(ck.sets[1].reasons)}")`);
}

// #3713 (3 of 4): WHY UPDATE FILE IS DISABLED. Literals (docs/34). MUTATION: `goWhyOf` returning null → every arm.
ok(goWhyOf({ off: null, waiting: false, steps: 0, blocked: ['Icon'] }) === 'Nothing to write: Icon can’t be updated yet.', '#3713 why: one blocked set, nothing else to write');
ok(goWhyOf({ off: null, waiting: false, steps: 0, blocked: ['Icon', 'Tag'] }) === 'Nothing to write: Icon and Tag can’t be updated yet.'
  && goWhyOf({ off: null, waiting: false, steps: 0, blocked: ['A', 'B', 'C'] }) === 'Nothing to write: A, B and C can’t be updated yet.'
  && goWhyOf({ off: null, waiting: false, steps: 0, blocked: ['A', 'B', 'C', 'D'] }) === 'Nothing to write: A, B and 2 more can’t be updated yet.', '#3713 why: the blocked sets, named as a list');
ok(goWhyOf({ off: null, waiting: false, steps: 0, blocked: [] }) === 'Nothing to write: the queue is empty.', '#3713 why: nothing ticked (#4992 S1: the queue is empty)');
ok(goWhyOf({ off: 'The brand did not restore.', waiting: false, steps: 2, blocked: [] }) === 'The brand did not restore.', '#3713 why: a file whose brand did not restore says so');
ok(goWhyOf({ off: null, waiting: false, steps: 1, blocked: ['Icon'] }) === null && goWhyOf({ off: null, waiting: true, steps: 0, blocked: [] }) === null, '#3713 why: nothing is said while it can run, or while the check is out');

// ── #2956 (owner decisions 2026-11-17): Updates off ───────────────────────────────────────────────────────────────────
// The approved strings are TYPED HERE, never read from the copy table they test. Mutations: `offSetsOf` reading `due` →
// `#2956 off list`; `offReasonOf` ignoring `by` → `#2956 off reason`; the status not pushed → `#2956 off status`.
{
  const CATO = [entry('button'), entry('tag'), entry('badge')] as unknown as Catalog;
  const FO = { present: ['button', 'tag', 'badge'], setUp: true, error: null,
    due: { button: { state: 'off', by: 'auto' }, tag: { state: 'off', by: 'designer' }, badge: { state: 'due', reason: 'definition' } } } as const;
  ok(same(offSetsOf(CATO, FO), ['button', 'tag']) && same(dueSetsOf(CATO, FO), ['badge']) && badgeCount(CATO, FO, null, null) === 1,
    `#2956 off list: a set whose updates are off is listed under Updates off, never Due, and never counted (${JSON.stringify(offSetsOf(CATO, FO))}; badge ${badgeCount(CATO, FO, null, null)})`);
  ok(offReasonOf(FO.due.button) === 'Turned off when an update couldn’t apply around your edits.' && offReasonOf(FO.due.tag) === null && offReasonOf(FO.due.badge) === null,
    '#2956 off reason: the quiet reason line only when the update turned it off by itself');
  ok(same(statusesOf('tag', FO, new Map(), 'done'), ['off']) && same(statusesOf('button', FO, new Map([['button', { members: 4, edited: 1 }]]), 'done'), ['off', 'hand']),
    '#2956 off status: the set reads Updates off, beside Hand-edited when both');
  ok(UPDATE_COPY.off === 'Updates off' && UPDATE_COPY.status.off === 'Updates off' && UPDATE_COPY.turnOff === 'Turn off updates' && UPDATE_COPY.turnOn === 'Turn updates back on',
    '#2956 off copy: the state and its two actions read as approved');
  // #4227: the Kept edits line agrees with its count, as offSub does.
  ok(UPDATE_COPY.keptSub(1).startsWith('1 set holds hand edits ') && UPDATE_COPY.keptSub(2).startsWith('2 sets hold hand edits '),
    `#4227 keptSub agrees with its count (${UPDATE_COPY.keptSub(1).slice(0, 26)} / ${UPDATE_COPY.keptSub(2).slice(0, 26)})`);
  // #4809 (owner decision b, 2026-12-03): Clean up's panel count names the panels as in the file, singular at one.
  ok(UPDATE_COPY.cleanPanels(4) === '4 usage sheets already in this file.' && UPDATE_COPY.cleanPanels(1) === '1 usage sheet already in this file.',
    `#4809 b Clean up panel count: "N usage sheets already in this file.", singular at one (${UPDATE_COPY.cleanPanels(4)} / ${UPDATE_COPY.cleanPanels(1)})`);
}

// #5198 slice 4 (the q5-cleanup and q5-cleanup-drill boards, approved as drawn by the owner, 2026-12-09): Clean up's
// checkbox list. A style per row, a collection per row in Variables (plan-owned or stranded), a mode per row, a set per row
// for its canvas labels and for its usage panels (named by the host), a retired table per row. EXPECTED: the board's strings,
// typed here from the board, never read from `UPDATE_COPY`; the counts typed from the groups below.
// MUTATIONS: the panel rows named by the def, not the host's set name (`name: s.name` → `name: s.set`) → `#5198 s4 rows:
// a usage panel row per set, named as the file names the set`; a held row still counted (`cleanCountsOf` ignoring
// `held`) → `#5198 s4 counts: …`; `cleanRemovalOf` sending no held collection → `#5198 s4 removal: …`.
{
  const groups = {
    styles: [{ kind: 'effect', names: ['shadow/elevated-3'], renamed: [] }, { kind: 'text', names: ['Display/XL'], renamed: ['Display/XL'] }],
    variables: [{ collection: 'color', names: ['pds3/color/legacy/brand-tint', 'pds3/color/legacy/brand-shade'] }, { collection: 'space', names: ['pds3/space/9'] }],
    modes: [{ collection: 'color', names: ['wireframe'] }], collections: ['old-motion'], furniture: ['button', 'button', 'tag'],
    collectionVars: [{ collection: 'old-motion', names: ['pds3/motion/a', 'pds3/motion/b', 'pds3/motion/c'] }], colorCollections: ['color'],
  };
  const panels = { drawn: 6, removable: 4, sets: [{ set: '1:2', name: 'Checkbox', n: 3 }, { set: '1:9', name: 'Slider', n: 1 }] };
  const items = cleanItemsOf({ groups, panels, tables: [{ id: '9:1', name: 'Elevation' }], setName: (id) => id[0].toUpperCase() + id.slice(1) });
  const at = (key: string) => items.find((x) => x.key === key);
  {
    // #4488 (Q4488.6 A): what somebody edited, kept in Earlier docs: a row for each drawing, saying why it starts unticked, taken only
    // when ticked, and by its own layer. (mutations: the row with no `why` → `earlier rows`; the held ones sent → `earlier removal`)
    const kept = cleanItemsOf({ groups: null, panels: null, tables: [], setName: String, earlier: { sets: [{ set: '7:1', name: 'Button usage (edited)', n: 1 }, { set: '7:2', name: 'Tag usage (edited)', n: 1 }] } });
    ok(same(kept.map((x) => [x.key, x.group, x.name, x.n, x.why]), [['earlier=7:1', 'earlier', 'Button usage (edited)', 1, 'edited'], ['earlier=7:2', 'earlier', 'Tag usage (edited)', 1, 'edited']]), `#4488 earlier rows: one for each drawing, each with a reason to start unticked (${JSON.stringify(kept)})`);
    ok(cleanRemovalOf(kept, new Set(kept.map((x) => x.key))).earlier === null && same(cleanRemovalOf(kept, new Set(['earlier=7:2'])).earlier, ['7:1']) && cleanRemovalOf(kept, new Set(['earlier=7:2'])).panels === null,
      '#4488 earlier removal: none while all are unticked; one ticked is the one named, and no usage sheet in use is in it');
  }
  ok(same(items.map((x) => [x.group, x.name, x.n]), [['styles', 'shadow/elevated-3', 1], ['styles', 'Display/XL', 1], ['variables', 'color', 2], ['variables', 'space', 1],
    ['variables', 'old-motion', 3], ['modes', 'wireframe', 1], ['furniture', 'Button', 2], ['furniture', 'Tag', 1], ['panels', 'Checkbox', 3], ['panels', 'Slider', 1], ['tables', 'Elevation', 1]]),
    `#5198 s4 rows: in the board's groups and order, each with what Remove takes for it (${JSON.stringify(items.map((x) => [x.group, x.name, x.n]))})`);
  ok(at('style=effect/shadow/elevated-3')?.line === 'Effect style · Prism3 no longer writes it' && at('style=effect/shadow/elevated-3')?.word === 'Stale'
    && at('style=text/Display/XL')?.line === 'Text style · Prism3 no longer writes it',
    `#5198 s4 rows: a style's second line names its kind, and reads Stale (${at('style=effect/shadow/elevated-3')?.line})`);
  ok(at('col=color')?.line === '2 variables Prism3 no longer writes' && at('col=color')?.word === '2 stale' && same(at('col=color')?.vars, groups.variables[0].names)
    && at('col=old-motion')?.line === '3 variables Prism3 no longer writes' && same(at('col=old-motion')?.vars, ['pds3/motion/a', 'pds3/motion/b', 'pds3/motion/c'])
    && same(at('col=color')?.tile, { collection: 'color' }) && same(at('col=space')?.tile, { collection: 'number' }),
    `#5198 s4 rows: a collection row counts its stale variables, "n stale", and lists them for its slide-over, a stranded one's as the host listed them (${JSON.stringify(at('col=old-motion'))})`);
  // #5381 (owner Q5381.3 B, 2026-12-15): a collection's tile is its kind, from the host's lists: color first, then only
  // strings, only booleans, any other a number. Typed here; an older host's preview, with no string or boolean list,
  // draws those as number collections, as before. MUTATION: `kindOf` ignoring `booleanCollections` → this arm.
  {
    const kinded = cleanItemsOf({ groups: { ...groups, variables: [...groups.variables, { collection: 'fonts', names: ['pds3/font/old'] }, { collection: 'flags', names: ['pds3/flag/old'] }],
      stringCollections: ['fonts'], booleanCollections: ['flags'] }, panels: null, tables: [], setName: (id) => id });
    const older = cleanItemsOf({ groups: { ...groups, variables: [...groups.variables, { collection: 'fonts', names: ['pds3/font/old'] }, { collection: 'flags', names: ['pds3/flag/old'] }] },
      panels: null, tables: [], setName: (id) => id });
    const tiles = (xs: typeof items) => xs.filter((x) => x.group === 'variables').map((x) => [x.name, x.tile]);
    ok(same(tiles(kinded), [['color', { collection: 'color' }], ['space', { collection: 'number' }], ['fonts', { collection: 'string' }], ['flags', { collection: 'boolean' }], ['old-motion', { collection: 'number' }]])
      && same(tiles(older), [['color', { collection: 'color' }], ['space', { collection: 'number' }], ['fonts', { collection: 'number' }], ['flags', { collection: 'number' }], ['old-motion', { collection: 'number' }]]),
      `#5381 Clean up tiles: a collection's tile is its kind, color, number, string or boolean, from the host's lists; an older host's string and boolean collections draw the number tile (${JSON.stringify(tiles(kinded))})`);
  }
  ok(at('mode=color/wireframe')?.line === 'Mode in color · its value goes from every variable' && at('mode=color/wireframe')?.word === 'Stale',
    `#5198 s4 rows: a mode's second line names its collection (${at('mode=color/wireframe')?.line})`);
  ok(at('furn=button')?.line === '2 canvas labels Prism3 no longer draws' && at('furn=button')?.word === 'Stale' && same(at('furn=button')?.tile, { comp: 'button' }),
    `#5198 s4 rows: a set's canvas labels, counted, its own glyph for its tile (${at('furn=button')?.line})`);
  ok(at('panel=1:2')?.name === 'Checkbox' && at('panel=1:9')?.name === 'Slider' && at('panel=1:2')?.line === 'Usage sheet · set to None in Docs' && at('panel=1:2')?.word === 'Set to None',
    `#5198 s4 rows: a usage panel row per set, named as the file names the set (${JSON.stringify(items.filter((x) => x.group === 'panels').map((x) => x.name))})`);
  ok(at('table=9:1')?.line === 'Edited, moved or copied since Prism3 drew it.' && at('table=9:1')?.why === 'edited',
    `#6140 rows: a retired table still listed is one somebody changed, so it starts unticked (${at('table=9:1')?.line})`);
  ok(cleanItemsOf({ groups: null, panels: { removable: 4 }, tables: [], setName: String }).length === 0
    && cleanItemsOf({ groups: null, panels: { removable: 0, sets: [] }, tables: [], setName: String }).length === 0,
    '#5198 s4 rows: no panel rows without the sets the host names, nor with nothing to remove');
  ok(UPDATE_COPY.cleanHeld === 'Kept · stays for a later clean-up' && UPDATE_COPY.cleanMaster === 'Remove' && UPDATE_COPY.countOf(18, 20) === '18 of 20'
    && UPDATE_COPY.cleanFoot(18, 20) === 'Removing 18 of 20 items' && UPDATE_COPY.remove(18) === 'Remove 18 items' && UPDATE_COPY.cleanSlideSum(7) === '7 stale variables'
    && UPDATE_COPY.cleanSlideNote === 'A collection is removed as a whole. Keep it with its checkbox.',
    '#5198 s4 copy: the held line, the master, the foot and the slide-over, as the board draws them');
  // #5392: Pages, last (DRAFT).
  ok(same(CLEAN_GROUPS.map((g) => UPDATE_COPY.cleanKind[g]), ['Styles', 'Variables', 'Modes', 'Canvas labels and backdrops', 'Usage', 'Specs', 'Style guides', 'Earlier docs', 'Cover', 'Pages']),
    '#5198 s4 copy: the group labels in the board\'s order');
  // Holds: what is counted, and what each removal is told.
  const held = new Set(['style=text/Display/XL', 'furn=tag']);
  ok(same(cleanCountsOf(items, new Set()), { k: 17, n: 17 }) && same(cleanCountsOf(items, held), { k: 15, n: 17 }),
    `#5198 s4 counts: every item listed, and a held row's items left out of what Remove takes (${JSON.stringify(cleanCountsOf(items, held))})`);
  ok(masterOf(15, 17) === 'mixed' && masterOf(17, 17) === 'on' && masterOf(0, 17) === 'off', '#5198 s4 master: mixed while some rows are held');
  const all = new Set(['style=text/Display/XL', 'col=old-motion', 'mode=color/wireframe', 'furn=tag', 'panel=1:9', 'table=9:1']);
  const rm = cleanRemovalOf(items, all);
  ok(same(rm.prune, { styles: [{ kind: 'text', name: 'Display/XL' }], collections: ['old-motion'], modes: [{ collection: 'color', mode: 'wireframe' }], furniture: ['tag'], pages: [], also: [] })
    && same(rm.panels, ['1:9']) && rm.tables === null,
    `#5198 s4 removal: one row of each kind held: the prune is told each, the panels the held set, and the only table held runs no removal (${JSON.stringify(rm)})`);
  const none = cleanRemovalOf(items, new Set());
  ok(same(none.prune, { styles: [], collections: [], modes: [], furniture: [], pages: [], also: [] }) && same(none.panels, []) && same(none.tables, ['9:1']),
    `#5198 s4 removal: nothing held: every removal runs, holding nothing (${JSON.stringify(none)})`);
  const pruneHeld = cleanRemovalOf(items, new Set(items.filter((x) => !['panels', 'tables'].includes(x.group)).map((x) => x.key)));
  ok(pruneHeld.prune === null && pruneHeld.panels !== null, '#5198 s4 removal: every prune row held: no prune runs');
  // #5392 (owner decision 2026-12-17): an empty former page is a row of its own under Pages, named without "↳ ", held
  // by its full name, and the prune is told it. Only a page is listed: a page row is one the prune runs. An older host
  // sends no `pages`, and draws none. The copy is typed here, DRAFT.
  // MUTATIONS: the page rows dropped from `cleanItemsOf` → `#5392 rows: …`; `'page'` dropped from `cleanRemovalOf`'s
  // prune rows → `#5392 removal: …`; `pages` dropped from `pruneGroupsOf` → `#5392 boundary: …`.
  {
    const PAGES = ['↳ Flush Icon Button', '↳ Code Cell'];
    const pitems = cleanItemsOf({ groups: { ...groups, pages: PAGES }, panels: null, tables: [], setName: String });
    const prow = pitems.filter((x) => x.group === 'pages');
    ok(same(prow.map((x) => [x.key, x.name, x.line, x.word, x.n]), PAGES.map((p) => [`page=${p}`, p.slice(2), 'Page left empty by a move · Prism3 can’t tell who made it', 'Empty', 1]))
      && pitems.at(-1)?.group === 'pages' && same(prow[0]?.tile, { row: 'setup' }),
      `#5392 rows: each empty former page its own row, last, named as the file's page list shows it (${JSON.stringify(prow.map((x) => [x.name, x.line, x.word]))})`);
    // #6846: the host gives each page a reason, as it gives a style, so its row starts unticked and keeps its own line.
    // MUTATION: the page keys left out of the host's `why` → `#6846 main/pages start unticked` in `test-prune-main`.
    const asked = cleanItemsOf({ groups: { ...groups, pages: PAGES, why: { [`page=${PAGES[0]}`]: { w: 'unchecked' } } }, panels: null, tables: [], setName: String }).filter((x) => x.group === 'pages');
    ok(same(asked.map((x) => [x.why, x.line]), [['unchecked', 'Page left empty by a move · Prism3 can’t tell who made it'], [undefined, 'Page left empty by a move · Prism3 can’t tell who made it']])
      && same(cleanRemovalOf(asked, new Set([`page=${PAGES[1]}`])).prune?.also, [`page=${PAGES[0]}`]), `#6846 rows: a page with a reason starts unticked, and ticking it is what tells the prune to take it (${JSON.stringify(asked.map((x) => [x.why, x.line]))})`);
    ok(cleanItemsOf({ groups, panels: null, tables: [], setName: String }).every((x) => x.group !== 'pages'), '#5392 rows: an older host sends no pages and draws no page row');
    const pr = cleanRemovalOf(prow, new Set([`page=${PAGES[1]}`]));
    ok(same(pr.prune?.pages, [PAGES[1]]), `#5392 removal: a held page is named to the prune by its full name (${JSON.stringify(pr.prune)})`);
    ok(cleanRemovalOf(prow, new Set()).prune !== null && cleanRemovalOf(prow, new Set(prow.map((x) => x.key))).prune === null,
      '#5392 removal: pages alone still run the prune, and none when every page is held');
    ok(same(pruneGroupsOf({ ...groups, kept: ['Kept x.'] })?.kept, ['Kept x.']) && pruneGroupsOf({ ...groups, kept: [1] })?.kept === undefined,
      '#6010 boundary: what Clean up kept comes through as lines, and a malformed list is dropped alone');
    ok(same(pruneGroupsOf({ ...groups, pages: PAGES })?.pages, PAGES) && pruneGroupsOf({ ...groups, pages: [1] })?.pages === undefined,
      '#5392 boundary: the pages kept, and a malformed list dropped alone');
    ok(UPDATE_COPY.cleanPagesNote === 'A page is listed only while nothing else is on it, and removed only if that is still so.',
      '#5392 copy: the note under Pages');
  }
  // #6140 (Q-HE7 A): a row with a reason says it, and ticking it is what tells the prune to take it. Words typed here, DRAFT.
  // MUTATIONS: `also` left out of `cleanRemovalOf` → `#6140 ticked`; `why` dropped from `pruneGroupsOf` → `#6140 boundary`.
  {
    const why = { 'style=text/Display/XL': { w: 'edited' as const, of: 'display/xl' }, 'col=color': { w: 'unchecked' as const }, 'mode=color/wireframe': { w: 'published' as const } };
    const rows = cleanItemsOf({ groups: { ...groups, why }, panels: null, tables: [], setName: String });
    const line = (k: string): unknown[] => { const x = rows.find((y) => y.key === k); return [x?.why, x?.line]; };
    ok(same(line('style=text/Display/XL'), ['edited', 'A copy of display/xl. Kept unless you tick it.']) && same(line('mode=color/wireframe'), ['published', 'Other files may use it. Prism3 can’t see them.'])
      && line('col=color')[0] === 'unchecked' && / the brand doesn’t write · Prism3 can’t tell who made (it|them)$/.test(String(line('col=color')[1])) && line('col=space')[0] === undefined,
      `#6140 rows: each row with a reason says why (${JSON.stringify([line('style=text/Display/XL'), line('col=color'), line('mode=color/wireframe')])})`);
    ok(same(cleanRemovalOf(rows, new Set(['style=text/Display/XL', 'mode=color/wireframe'])).prune?.also, ['col=color']), '#6140 ticked: the prune is told which of them a person ticked, and only those');
    ok(same(pruneGroupsOf({ ...groups, why })?.why, why) && pruneGroupsOf({ ...groups, why: { x: 1 } })?.why?.x.w === 'unchecked', '#6140 boundary: the reasons kept, and one that doesn’t read is still a reason');
  }
  { // MUTATION: `unrecorded` not read → this arm.
    const old = cleanItemsOf({ groups: null, panels: null, tables: [{ id: '1:1', name: 'Old', unrecorded: true }, { id: '1:2', name: 'New' }], setName: String });
    ok(same(old.map((x) => [x.why, x.line]), [['unchecked', 'Too old for Prism3 to tell whether it was edited.'], ['edited', 'Edited, moved or copied since Prism3 drew it.']]), `#6140 rows: a table with no print is not checked, never called edited (${JSON.stringify(old.map((x) => [x.why, x.line]))})`);
  }
  // #4927 (owner decision (b), 2026-12-04): the consequence line only with a Styles or a Variables row.
  // MUTATION: `cleanConsequenceOf` always true → `#4927 consequence: usage panels and style-guide tables only …`.
  ok(!cleanConsequenceOf(cleanItemsOf({ groups: null, panels, tables: [{ id: '9:1', name: 'Elevation' }], setName: String })),
    '#4927 consequence: usage panels and style-guide tables only: no line');
  ok(cleanConsequenceOf(cleanItemsOf({ groups: { ...groups, variables: [], collections: [] }, panels: null, tables: [], setName: String }))
    && cleanConsequenceOf(cleanItemsOf({ groups: { ...groups, styles: [] }, panels: null, tables: [], setName: String })),
    '#4927 consequence: a Styles row brings the line, and so does a Variables row');
  // The boundary: a preview's groups kept whole, or dropped whole when malformed; the panels' sets kept, a bad one dropped.
  ok(same(pruneGroupsOf(groups), groups) && pruneGroupsOf({ ...groups, variables: [{ collection: 'color', names: [1] }] }) === null && pruneGroupsOf(null) === null,
    '#4878 boundary: a preview\'s items by kind kept, a malformed one dropped whole');
  const s1 = reduce(initialHostSession, { kind: 'prune-result', ok: true, applied: false, count: 3, summary: 'x', previewHash: 'h', groups });
  ok(same(s1.prunePreview?.groups, groups), '#4878 host session: a preview keeps its items by kind');
  const s2 = reduce(initialHostSession(), { kind: 'panels-clean-result', applied: false, drawn: 6, removable: 4, removed: 0, kept: 0, error: null, sets: panels.sets });
  ok(same(s2.panelsClean.count?.sets, panels.sets), '#5198 s4 host session: a panels count keeps the sets the host named');
}

// #5198 slice 1 (owner, 2026-12-09): each Queue row's status word, and the master checkbox's state. Literals from the
// decision: Brand settings, Prism3 update, Description, Hand-edited. Mutations that fail here by name: hand edits not
// named first → `#5198 status word: hand edits name the row first …`; `masterOf` never mixed → `#5198 master: …`.
{
  ok(statusWordOf({ state: 'due', reason: 'definition' }, 0) === 'settings' && statusWordOf({ state: 'due', reason: 'engine' }, 0) === 'engine'
    && statusWordOf({ state: 'due', reason: 'executor' }, 0) === 'engine' && statusWordOf({ state: 'due', reason: 'panel' }, 0) === 'engine'
    && statusWordOf({ state: 'due', reason: 'description' }, 0) === 'description' && statusWordOf({ state: 'current' }, 0) === null,
  '#5198 status word: a setting reads Brand settings, an engine, executor or panel change Prism3 update, a description its own word; a current set none');
  ok(statusWordOf({ state: 'due', reason: 'description' }, 2) === 'hand' && statusWordOf({ state: 'current' }, 1) === 'hand',
    '#5198 status word: hand edits name the row first, Hand-edited, whatever made it due');
  ok(masterOf(3, 3) === 'on' && masterOf(2, 3) === 'mixed' && masterOf(0, 3) === 'off' && masterOf(0, 0) === 'off',
    '#5198 master: on with every row in, mixed between, off with none (and with no row)');
  ok(UPDATE_COPY.inUpdate === 'In this update' && UPDATE_COPY.countOf(12, 15) === '12 of 15' && UPDATE_COPY.updatingOf(12, 15) === 'Updating 12 of 15 changes'
    && UPDATE_COPY.updatingOf(5, 7, 1) === 'Updating 5 of 7 changes · 1 can’t update' && UPDATE_COPY.saves === 'Saves a version first.'
    && UPDATE_COPY.held === 'Held · stays for a later update' && UPDATE_COPY.removeFromQueue === 'Remove from queue',
    '#5198, #5867 words: the master, the foot, the held line and the menu item read as approved');
}

// #5198 slice 2 (owner decisions 2026-12-10): the Theme slide-over's state. The summary is the board's form, typed by hand;
// the chevron's detail is shown only while Theme is due (Q5198.7 A) with a record that lists something (Q5198.5 A).
// Mutations: `themeDetailShown` not reading `live.theme` → `#5198 slice 2 chevron: …`; the summary's style kinds dropped →
// `#5198 slice 2 summary: …`.
{
  const D = { collections: [{ name: 'color', total: 288, rows: [
    { name: 'a', status: 'changed' as const, kind: 'c' as const, mode: 'light', others: [], from: '#000000', to: '#111111' },
    { name: 'b', status: 'added' as const, kind: 'c' as const, mode: 'light', others: [], from: null, to: '#111111' }] },
    { name: 'control', total: 36, rows: [{ name: 'c', status: 'changed' as const, kind: 'n' as const, mode: 'Default', others: [], from: '16', to: '18' }] }],
    styles: [{ kind: 'text' as const, total: 68, rows: [{ name: 'x', status: 'changed' as const }, { name: 'y', status: 'added' as const }, { name: 'z', status: 'changed' as const }] }] };
  const live = (theme: boolean, themeDetail: typeof D | null | undefined, error: string | null = null) => ({ present: [], theme, error, due: {}, themeDetail });
  ok(themeSummaryOf(D) === '2 collections · 3 values · 3 text styles', `#5198 slice 2 summary: "2 collections · 3 values · 3 text styles" (${themeSummaryOf(D)})`);
  ok(themeDetailShown(live(true, D)) === D && themeDetailShown(live(false, D)) === null && themeDetailShown(live(true, null)) === null && themeDetailShown(live(true, undefined)) === null
    && themeDetailShown(live(true, { collections: [], styles: [] })) === null && themeDetailShown(live(true, D, 'unread')) === null && themeDetailShown(null) === null,
    '#5198 slice 2 chevron: a detail only while Theme is due with a record that lists something; none up to date, with no record, or on a failed read');
  ok(UPDATE_COPY.values(1) === '1 value' && UPDATE_COPY.values(14) === '14 values' && UPDATE_COPY.styles(3) === '3 styles' && UPDATE_COPY.changedValues(14, 288) === '14 changed values · 288 variables'
    && UPDATE_COPY.valuePair('16', '18') === '16 → 18' && UPDATE_COPY.changed === 'Changed' && UPDATE_COPY.added === 'Added' && UPDATE_COPY.themeStyleKind.text === 'Text styles'
    && UPDATE_COPY.themeNote === 'Theme is in or out as a whole. Hold it on the list with its checkbox.',
    '#5198 slice 2 words: the counts, the pair, the words and the note read as drawn on the q4-theme-slide board');
}

// #6631: a reading of the file draws its defaults under the person's own ticks and unticks. Literals throughout. Mutations, each
// failing by name: `pickedOf` without `!p.cleared` → `#6631 cleared: …`; `ticksWith` with every set in → `#6631 kept: …`; without
// its items → `#6631 rows: …`; `picksAfter` keeping what ran, or dropping an untick → `#6631 after a run: …`.
{
  const D = { ...defaultTicks(CAT, SET_UP), panels: true, guides: true, cover: true };
  const on = (p: typeof NO_PICKS, sets: string[]): string[] => [...ticksWith(D, p, sets).update];
  const some = withPick(NO_PICKS, ['tag'], false);
  ok(same(on(NO_PICKS, ['button', 'tag']), ['button', 'tag']) && same(on(some, ['button', 'tag', 'badge']), ['button', 'badge']),
    `#6631 kept: an untick stays, and a new row arrives ticked (${on(some, ['button', 'tag', 'badge']).join(', ')})`);
  const clear = withPick({ ...NO_PICKS, cleared: true }, ['button', 'item=theme'], true);
  ok(same(on(clear, ['button', 'tag', 'badge']), ['button']) && !pickedOf(clear, 'title'), `#6631 cleared: only what was ticked since is in, a new row out (${on(clear, ['button', 'tag', 'badge']).join(', ')})`);
  const t = ticksWith(D, clear, []);
  ok(same([t.setup, t.theme, t.panels, t.guides, t.specs, t.cover], [false, true, false, false, false, false]), '#6631 rows: cleared, then Theme ticked: Theme alone of the rows that are not sets');
  const ran = picksAfter(withPick({ ...clear, kept: new Map([['icon', 'overwrite'], ['tag', 'accept']]) }, ['tag'], false), ['item=theme', 'tag', 'icon']);
  ok(ran.cleared && same([...ran.own], [['button', true], ['item=theme', null], ['tag', false]]) && same([...ran.kept], []), `#6631 after a run: what ran is used up, the untick and the tick it never reached stay (${JSON.stringify([...ran.own])})`);
  // #6788: a used tick holds nothing: the row follows its default under the clear. Mutations, each failing by name: `picksAfter`
  // deleting the tick → `#6788 used:`; `ticksUsed` using an untick too → `#6788 untick:`; `cleared` keeping a used tick → `#6788 again:`.
  ok(pickedOf(ran, 'item=theme') && !pickedOf(ran, 'item=theme', false) && on(ran, ['button', 'tag', 'badge']).join() === 'button',
    `#6788 used: Theme ticked and run follows its default, and nothing else comes in (${on(ran, ['button', 'tag', 'badge']).join()})`);
  ok(!pickedOf({ ...ran, own: ticksUsed(ran.own, ['tag']) }, 'tag'), '#6788 untick: an unticked row is not one whose tick was used');
  const again = cleared(ran);
  ok(!pickedOf(again, 'item=theme') && pickedOf(again, 'button') && !pickedOf(again, 'tag'), `#6788 again: a new clear holds a used row again (${JSON.stringify([...again.own])})`);
  // MUTATION: `ticksWith` keeping every choice (`kept: p.kept`) → this arm, by name.
  const hand = { ...some, kept: new Map([['tag', 'overwrite'], ['badge', 'accept']] as const) };
  ok(same([...ticksWith(D, hand, []).kept], [['badge', 'accept']]) && same([...ticksWith(D, hand, ['tag']).kept], [['tag', 'overwrite'], ['badge', 'accept']]) && same([...ticksWith(D, { ...hand, cleared: true }, []).kept], []),
    `#6631 hand edits: a set taken out has no choice left where the choice alone would put it in (${JSON.stringify([...ticksWith(D, hand, []).kept])})`);
  ok(same([...withPick(some, ['tag'], null).own], []), '#6631 a set taken out of the queue is forgotten');
  // #5484 (Q-HE2 A). MUTATION: `ticksWith` or `unlistOf` not reading the object → the first; `editsByVariant` grouped by words → the second.
  const stop = { ...some, kept: new Map([['badge', { unlist: ['size=small'] }]]) };
  ok(same(unlistOf(ticksWith(D, stop, []).kept.get('badge')), ['size=small']) && same(unlistOf('keep'), []) && same(unlistOf(undefined), []), '#5484 stop listing: a set keeps the variants chosen, by name');
  const E = (member: string, layer: string) => ({ id: layer, member, variant: 'small · rest', layer, fields: [] });
  ok(same(editsByVariant([E('a=1', 'x'), E('a=2', 'y'), E('a=1', 'z')]).map((v) => [v.member, v.edits.map((e) => e.layer)]), [['a=1', ['x', 'z']], ['a=2', ['y']]]), '#5484 two variants whose words are the same are two entries, so Stop listing on one leaves the other');
}

// #4882 PR 1: Docs' outputs in one set of words, typed here by hand.
ok(UPDATE_COPY.groupDocs === 'Docs' && UPDATE_COPY.groupDocsOnly === 'Docs', `#4882 words: a run's group and the list's group both read Docs (${UPDATE_COPY.groupDocs}, ${UPDATE_COPY.groupDocsOnly})`);
ok(UPDATE_COPY.panels === 'Usage' && UPDATE_COPY.panelsCount(1) === '1 component' && UPDATE_COPY.panelsCount(12) === '12 components', `#4882 words: the Usage row counts components (${UPDATE_COPY.panels}, ${UPDATE_COPY.panelsCount(12)})`);

// #6883, DRAFT words typed here: the pages whose canvas color a run set, on its result in the Queue, History and Docs.
ok(UPDATE_COPY.receiptSub(1, 1, '0:12', 0, 38) === '1 of 1 done · took 0:12 · canvas color set on 38 pages' && UPDATE_COPY.docsSub(1, 0, 0, '0:12', 1) === '1 drawn, 0 failed, 0 not run · took 0:12 · canvas color set on 1 page' && UPDATE_COPY.receiptSub(1, 1, null) === '1 of 1 done',
  `#6883 words: a result says how many pages were recolored, and nothing where none was (${UPDATE_COPY.receiptSub(1, 1, '0:12', 0, 38)})`);

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
