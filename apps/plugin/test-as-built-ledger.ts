/**
 * The as-built ledger (#2909 IA v2 phase 2, owner decision Q2909.8 A), `src/as-built-ledger.ts`, over the engine's real
 * defs and the plugin's real brand materialization.
 *
 *   npx tsx apps/plugin/test-as-built-ledger.ts
 *
 * WHAT IS HELD:
 *   · the record round-trips through a root's plugin data, merges per def, and a missing, malformed or other-format
 *     record reads as empty (every set "not checked yet"), never a throw;
 *   · a lever moves exactly the sets it reaches: Control shape reaches buttons, fields and checkboxes and not a divider
 *     (v2's lever-home table on #2909, typed here), so after the brand moves it Button reads `due` for its definition
 *     and Divider stays `current`; a set with no entry reads `unrecorded`;
 *   · #3082 Q811 A: an `ENGINE_VERSION` move with identical plans leaves a set `current`, and the next write re-records
 *     it (`quietOf`); a moved plan makes it `due` for the engine, naming each part and facet that moved; an
 *     `EXECUTOR_REVISION` move makes it `due` for the executor whatever the plans say (Q811.1); an entry from before
 *     Q811 A, with no print, reads `due` for the engine with nothing named once the engine moves past it (#3090 finding
 *     1); a move in any one facet, or in the plans' own fields, makes a set due, naming it (`q811/facet …`);
 *   · #3101: a revision move makes due only the sets a revision since the entry reaches (`executor-reach.ts`), read off
 *     the real record's history; a set it does not reach reads as if the revision had not moved, by its print when the
 *     engine moved too, and is re-recorded by the next write; below the record's floor every set is due (Q820 A).
 *
 * INDEPENDENCE (docs/34): the expected states are literals read off the owner's table and the planting (which lever
 * moved, which plan field the older plans carried), never computed by `dueOf`; the plans are the engine's real
 * projection, `figmaAnatomySet` with the build's `SWAP_TARGET`. `materializeForBrand` is `materializerFor` over one def, so the two are not compared
 * with each other (one is derived from the other, and such a check cannot fail); the lever arms below hold the
 * materializer instead, by what it changes.
 *
 * Mutations that fail here by name: `materializerFor` dropping a lever (Control shape) → `due: Control shape moved: Button
 * and Checkbox are due …`; `dueOf` calling any engine move due (the pre-Q811 rule) → `q811/same-plan`; `dueOf` calling an
 * engine move current whatever the print → `q811/changed-plan`; `dueOf` reading a revision move by the print, as an
 * engine move → `q811/executor`; a print-less entry under a moved engine read `unrecorded` → `old entry`; the deciding
 * hash dropping `paints` (#3090 review M5) → `q811/facet color`; `dueOf` back to `was.rev !== is.rev` (#3101) →
 * `reach/ledger`, `reach/range`, `reach/engine`; `reaches` ignoring the record's lists → `reach/record`, `reach/ledger`; `reaches` reading a
 * missing entry as reaching nothing (`if (e === undefined) continue;`) → `reach/missing` (#3160);
 * `quietOf` without the revision → `reach/quiet`; `needsPrint` back to `was.rev === is.rev` → `reach/needs-print`.
 */
import { componentDefs, figmaAnatomySet, type AnatomyPlan } from '@prism3/engine/components';
import { type BrandInput, ENGINE_VERSION } from '@prism3/engine';
import { EXAMPLE_BRANDS_JSON as exampleBrands } from '@prism3/engine';
import { LEDGER_KEY, dueOf, entryFor, needsPrint, printOf, quietOf, readLedger, recordSets } from './src/as-built-ledger';
import { materializerFor } from './src/brand-def';
import { EXECUTOR_REACH, reaches, type ReachTable } from './src/executor-reach';
import { SWAP_TARGET } from './src/build-deps';
import { readFileSync } from 'node:fs';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const root = (): { data: Map<string, string>; getPluginData(k: string): string; setPluginData(k: string, v: string): void } => {
  const data = new Map<string, string>();
  return { data, getPluginData: (k) => data.get(k) ?? '', setPluginData: (k, v) => { data.set(k, v); } };
};

console.log('\n1. The record');
const r = root();
ok(same(readLedger(r), {}), 'an empty root reads as no entries');
recordSets(r, { button: { def: 'a', rev: 1, engine: '1.0.0' } });
recordSets(r, { divider: { def: 'b', rev: 1, engine: '1.0.0' } });
ok(same(readLedger(r), { button: { def: 'a', rev: 1, engine: '1.0.0' }, divider: { def: 'b', rev: 1, engine: '1.0.0' } }), 'entries merge per def, each write over what the root held');
recordSets(r, { button: { def: 'c', rev: 2, engine: '1.0.1' } });
ok(readLedger(r).button.def === 'c' && readLedger(r).divider.def === 'b', 'a later entry for a def replaces its earlier one and leaves the others');
r.data.set(LEDGER_KEY, '{not json');
ok(same(readLedger(r), {}), 'a malformed record reads as empty');
r.data.set(LEDGER_KEY, JSON.stringify({ v: 99, sets: { button: { def: 'a', rev: 1, engine: 'x' } } }));
ok(same(readLedger(r), {}), 'a record in another format reads as empty');
r.data.set(LEDGER_KEY, JSON.stringify({ v: 1, sets: { button: { def: 'a', rev: 'one', engine: 'x' }, tag: { def: 't', rev: 3, engine: 'e' } } }));
ok(same(readLedger(r), { tag: { def: 't', rev: 3, engine: 'e' } }), 'an entry of the wrong shape is left out, the rest kept');
ok(same(readLedger({ getPluginData: () => { throw new Error('refused'); } }), {}), 'a root that refuses the read reads as empty');

console.log('\n2. What is due');
const brand = Object.values(exampleBrands as Record<string, BrandInput>)[0];
const defOf = (id: string) => componentDefs.find((d) => d.id === id)!;
const pill: BrandInput = { ...brand, controlShape: 'pill' };
const boxed: BrandInput = { ...brand, controlShape: 'boxed' };
const nowFor = (b: BrandInput, rev?: number, engine?: string) => { const m = materializerFor(b); return (id: string) => entryFor(m(defOf(id)), undefined, rev, engine); };
const built = { button: nowFor(pill)('button'), divider: nowFor(pill)('divider'), 'checkbox-control': nowFor(pill)('checkbox-control') };
const present = ['button', 'divider', 'checkbox-control', 'tag'];
ok(same(dueOf(built, present, nowFor(pill)), { button: { state: 'current' }, divider: { state: 'current' }, 'checkbox-control': { state: 'current' }, tag: { state: 'unrecorded' } }),
  'due: built with the brand as it is, every recorded set is current, and a set with no entry is unrecorded');
const moved = dueOf(built, present, nowFor(boxed));
ok(same(moved.button, { state: 'due', reason: 'definition' }) && same(moved['checkbox-control'], { state: 'due', reason: 'definition' }) && same(moved.divider, { state: 'current' }),
  `due: Control shape moved: Button and Checkbox are due for their definition, Divider is current (${JSON.stringify(moved)})`);
const versioned = dueOf(built, present, nowFor(pill, undefined, '0.0.0-other'));
ok(same(versioned.divider, { state: 'due', reason: 'engine' }) && same(versioned.button, { state: 'due', reason: 'engine' }),
  `old entry: an entry with no print, once the engine has moved past it, reads due for the engine with nothing named, so the next update records it (#3090 finding 1) (${JSON.stringify(versioned)})`);
ok(same(quietOf(built, versioned, (id) => nowFor(pill)(id)), {}), 'old entry: a print-less entry under a moved engine is not re-recorded quietly: nothing has checked it');
ok(same(dueOf(built, ['button'], () => null), { button: { state: 'unrecorded' } }), 'a def the engine cannot plan now reads unrecorded');
// THE DESCRIPTION (#4895): neither the def hash nor the print sees the text Prism3 writes on the set, so the entry keeps
// its own record of it. (`test-update-description-main.ts` reads the text itself, through the real main.ts.)
{
  const e = built.divider;
  const { desc: _none, ...before } = e;
  ok(typeof e.desc === 'string' && e.desc !== entryFor({ ...defOf('divider'), summary: 'Another summary.' }).desc && e.desc !== entryFor({ ...defOf('divider'), ai: { ...defOf('divider').ai, avoidWhen: 'Never.' } }).desc,
    `description/entry: an entry records its description, and a moved summary or Avoid when line moves it (${e.desc})`);
  ok(same(dueOf({ divider: before }, ['divider'], nowFor(pill)), { divider: { state: 'due', reason: 'description' } })
    && same(dueOf({ divider: { ...e, desc: 'ffffffff' } }, ['divider'], nowFor(pill)), { divider: { state: 'due', reason: 'description' } })
    && same(dueOf({ divider: e }, ['divider'], nowFor(pill)), { divider: { state: 'current' } }),
    'description/due: an entry recorded before it, or under another description, reads due for its description; the same one reads current');
  const rd = root();
  recordSets(rd, { divider: e });
  ok(readLedger(rd).divider.desc === e.desc, 'description/read back: the record keeps the entry\'s description');
}

console.log('\n3. Q811 A: due only when the drawing would change');
// The plans as the executor would draw them, against the pill brand: the ones a build hands it.
const m = materializerFor(pill);
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(m(defOf(id)), { swapTarget: SWAP_TARGET });
const printNow = (id: string) => printOf(plansOf(id));
const OLD = '0.0.0-before';
// Recorded under an older engine, drawn from the plans as they are now.
const drawn = { button: entryFor(m(defOf('button')), plansOf('button'), undefined, OLD), divider: entryFor(m(defOf('divider')), plansOf('divider'), undefined, OLD) };
const now = nowFor(pill);
ok(same(needsPrint(drawn, ['button', 'divider', 'tag'], now), ['button', 'divider']), 'q811/needs-print: only the sets the engine moved past are printed');
const same811 = dueOf(drawn, ['button', 'divider'], now, printNow);
ok(same(same811, { button: { state: 'current' }, divider: { state: 'current' } }), `q811/same-plan: an engine version bump with an identical plan leaves the set current (${JSON.stringify(same811)})`);
const quiet = quietOf(drawn, same811, (id) => ({ ...now(id)!, print: printNow(id) }));
ok(Object.keys(quiet).join() === 'button,divider' && quiet.button.engine === ENGINE_VERSION && quiet.button.print?.plan === drawn.button.print?.plan,
  'q811/quiet: each set current by its print is re-recorded under today\'s engine, its print kept');
// Drawn by the older engine from plans whose container bound another stroke weight and whose label had another text
// style: the planting names what moved.
const older = plansOf('button').map((p) => {
  const c: AnatomyPlan = JSON.parse(JSON.stringify(p));
  const walk = (n: AnatomyPlan['root']): void => {
    if (n.name === 'label' && n.textStyle) n.textStyle = `${n.textStyle}-older`;
    if (n.name === 'container') n.bound = { ...n.bound, strokeWeight: 'older/stroke-weight' };
    n.children.forEach(walk);
  };
  walk(c.root);
  return c;
});
const was = { button: entryFor(m(defOf('button')), older, undefined, OLD) };
const changed = dueOf(was, ['button'], now, printNow);
ok(same(changed.button, { state: 'due', reason: 'engine', moved: { parts: [{ part: 'container', facets: ['size'] }, { part: 'label', facets: ['type'] }], added: [], dropped: [], set: false } }),
  `q811/changed-plan: a changed plan makes the set due for the engine, naming what moved (${JSON.stringify(changed.button)})`);
ok(same(quietOf(was, changed, (id) => ({ ...now(id)!, print: printNow(id) })), {}), 'q811/changed-plan: a due set is not re-recorded quietly');
// M5 (#3090 review): every facet, and the plans' own fields, decide. For each, the older plans differ from today's in
// one field of one part (or one plan field) and nothing else; the expected facet is typed here, from FACET_OF's owner
// table, never read from it. A hash that ignored any one family (the review dropped `paints`) reads that set current.
const PER_FACET: readonly (readonly [facet: string, part: string, field: string])[] = [
  ['size', 'container', 'bound'], ['color', 'container', 'paints'], ['type', 'label', 'textStyle'],
  ['effect', 'label', 'zeroOpacity'], ['layout', 'container', 'layoutMode'], ['content', 'label', 'propertyRef'],
];
for (const [facet, part, field] of PER_FACET) {
  let hit = 0;
  const olderOne = plansOf('button').map((p) => {
    const c: AnatomyPlan = JSON.parse(JSON.stringify(p));
    const walk = (n: AnatomyPlan['root']): void => {
      const f = n as unknown as Record<string, unknown>;
      if (n.name === part && field in f) { f[field] = { older: f[field] }; hit++; }
      n.children.forEach(walk);
    };
    walk(c.root);
    return c;
  });
  const d = dueOf({ button: entryFor(m(defOf('button')), olderOne, undefined, OLD) }, ['button'], now, printNow).button;
  ok(hit > 0 && same(d, { state: 'due', reason: 'engine', moved: { parts: [{ part, facets: [facet] }], added: [], dropped: [], set: false } }),
    `q811/facet ${facet}: a plan that moved only in ${part}'s ${field} makes the set due for the engine, naming ${facet} (${hit} nodes; ${JSON.stringify(d)})`);
}
{
  const olderSet = plansOf('button').map((p, i) => (i === 0 ? { ...p, coord: { ...p.coord, older: 'x' } } : p));
  const d = dueOf({ button: entryFor(m(defOf('button')), olderSet as AnatomyPlan[], undefined, OLD) }, ['button'], now, printNow).button;
  ok(same(d, { state: 'due', reason: 'engine', moved: { parts: [], added: [], dropped: [], set: true } }),
    `q811/facet variants: a plan that moved only in its own fields (a variant's coordinates) makes the set due, naming the variants (${JSON.stringify(d)})`);
}
// A part the older plans lacked, and one they had, read as added and dropped.
const fewer = { button: { ...drawn.button, print: { ...drawn.button.print!, plan: '0'.repeat(16), parts: { ...Object.fromEntries(Object.entries(drawn.button.print!.parts).filter(([k]) => k !== 'label')), gone: '0'.repeat(24) } } } };
const partsMoved = dueOf(fewer, ['button'], now, printNow).button as { moved?: { added: string[]; dropped: string[] } };
ok(same(partsMoved.moved?.added, ['label']) && same(partsMoved.moved?.dropped, ['gone']), `q811/parts: a part the drawing gained or lost is named (${JSON.stringify(partsMoved.moved)})`);
// Q811.1: the executor's revision moved, the plans did not. The set is due for the executor.
const revMoved = dueOf(drawn, ['button', 'divider'], nowFor(pill, 9999), printNow);
ok(same(revMoved, { button: { state: 'due', reason: 'executor' }, divider: { state: 'due', reason: 'executor' } }),
  `q811/executor: an executor revision bump with an identical plan still makes the set due (Q811.1) (${JSON.stringify(revMoved)})`);
// An entry from before Q811 A, under today's engine and def: current, and migrated by the next write.
const legacy = { divider: { ...nowFor(pill)('divider') } };
const legacyDue = dueOf(legacy, ['divider'], now, printNow);
ok(same(legacyDue.divider, { state: 'current' }) && !!quietOf(legacy, legacyDue, (id) => ({ ...now(id)!, print: printNow(id) })).divider?.print,
  'q811/migrate: an entry with no print under today\'s engine reads current, and gains its print on the next write');
recordSets(r, { button: drawn.button });
ok(same(readLedger(r).button, drawn.button), 'q811/record: an entry with its print round-trips');
r.data.set(LEDGER_KEY, JSON.stringify({ v: 1, sets: { button: { ...drawn.button, print: { plan: 1 } } } }));
ok(same(readLedger(r), {}), 'q811/record: an entry with a malformed print is left out');

console.log('\n4. #3101: a revision move makes due only the sets it reaches');
// `reaches` over a record written here: the literals are the record's, read by hand.
const fixture: ReachTable = { floor: 10, reach: { 11: ['tag'], 12: [], 13: 'all' } };
ok(!reaches('button', 10, 12, fixture) && reaches('tag', 10, 12, fixture) && reaches('tag', 11, 11, fixture) === false,
  'reach/record: from 10 to 12, Tag is reached (11 names it) and Button is not (11 and 12 do not)');
ok(reaches('button', 9, 12, fixture), 'reach/floor: a set drawn at or below the floor is reached: the revision after it has no record');
ok(reaches('button', 12, 13, fixture) && reaches('button', 12, 14, fixture), 'reach/all and missing: "all" reaches every set, and so does a revision with no entry');
// The case above crosses 13's "all" on its way to 14, so it held only "all" (#3160 N3). This one crosses a gap alone.
const gap: ReachTable = { floor: 10, reach: { 11: [] } };
ok(!reaches('button', 10, 11, gap) && reaches('button', 11, 12, gap), 'reach/missing: a revision with no entry reaches every set, with no "all" on the way (11 → 12, no entry 12)');
ok(reaches('tab-item', 24, 25) && !reaches('tab-item', 27, 43),
  'reach/renamed: entry 25 names Tab, measured before it was renamed Tab item (#2759), and still reaches a Tab item set; nothing after 27 does');
ok(reaches('button', 12, 11, fixture), 'reach/back: a revision that moved back (an older plugin on a newer file) reaches every set');
// The ledger, against the real record's history (entries below the revision cannot change: lint-executor-reach.ts).
// Revision 43 redrew the sign-in button alone (#3125); 42 the brand marks and the wallet button (#3142).
const at = (rev: number) => ({ button: nowFor(pill, rev)('button'), 'sign-in-button': nowFor(pill, rev)('sign-in-button'), 'wallet-button': nowFor(pill, rev)('wallet-button') });
const ids = ['button', 'sign-in-button', 'wallet-button'];
const from42 = dueOf(at(42), ids, nowFor(pill, 43));
ok(same(from42, { button: { state: 'current' }, 'sign-in-button': { state: 'due', reason: 'executor' }, 'wallet-button': { state: 'current' } }),
  `reach/ledger: recorded at 42, read at 43: only the sign-in button is due for the executor (${JSON.stringify(from42)})`);
const from41 = dueOf(at(41), ids, nowFor(pill, 43));
ok(same(from41, { button: { state: 'current' }, 'sign-in-button': { state: 'due', reason: 'executor' }, 'wallet-button': { state: 'due', reason: 'executor' } }),
  `reach/range: recorded at 41, read at 43: 42 reaches the wallet button and 43 the sign-in button (${JSON.stringify(from41)})`);
ok(Object.values(dueOf(at(EXECUTOR_REACH.floor - 1), ids, nowFor(pill, 43))).every((d) => same(d, { state: 'due', reason: 'executor' })),
  'reach/before the record: a set recorded below the floor is due for the executor, as before #3101 (Q820 A)');
// With prints and today's engine, so the revision is the one thing that can make an entry quiet.
const printed = Object.fromEntries(ids.map((id) => [id, entryFor(m(defOf(id)), plansOf(id), 42)]));
ok(same(Object.keys(quietOf(printed, dueOf(printed, ids, nowFor(pill, 43)), (id) => nowFor(pill, 43)(id))), ['button', 'wallet-button']),
  'reach/quiet: the sets the revision did not reach are re-recorded under it by the next write; the due one is not');
// The engine moved too: a set the revision did not reach is read by its print, as an engine move alone is (Q811 A).
const both = { button: entryFor(m(defOf('button')), plansOf('button'), 42, OLD), 'sign-in-button': entryFor(m(defOf('sign-in-button')), plansOf('sign-in-button'), 42, OLD) };
ok(same(needsPrint(both, ['button', 'sign-in-button'], nowFor(pill, 43)), ['button']), 'reach/needs-print: an engine move past a set the revision did not reach prints it; the reached one is not printed');
ok(same(dueOf(both, ['button', 'sign-in-button'], nowFor(pill, 43), printNow), { button: { state: 'current' }, 'sign-in-button': { state: 'due', reason: 'executor' } }),
  'reach/engine: engine and revision moved, the plans did not: the unreached set is current by its print, the reached one due for the executor');

// #3205: THE PANEL FORMAT. A set otherwise current is due for its panel when its entry's format is not today's; a set
// due for another reason keeps that reason; no format today (panels off, or not a lead) gives no credit. A write with no
// format keeps the one the file holds: it did not touch the panel.
{
  const e = { def: 'a', rev: 1, engine: '1.0.0' };
  const now = (panel?: number) => (): typeof e & { panel?: number } => ({ ...e, ...(panel === undefined ? {} : { panel }) });
  ok(same(dueOf({ dialog: e }, ['dialog'], now(6)), { dialog: { state: 'due', reason: 'panel' } }), 'format due/no format: an entry with none reads due for its panel');
  ok(same(dueOf({ dialog: { ...e, panel: 5 } }, ['dialog'], now(6)), { dialog: { state: 'due', reason: 'panel' } }), 'format due/older: an entry at format 5 reads due for its panel under 6');
  ok(same(dueOf({ dialog: { ...e, panel: 6 } }, ['dialog'], now(6)), { dialog: { state: 'current' } }), 'format due/same: an entry at today\'s format reads current');
  ok(same(dueOf({ dialog: { ...e, panel: 5 } }, ['dialog'], now()), { dialog: { state: 'current' } }), 'format due/off: no format today gives no credit');
  ok(same(dueOf({ dialog: { ...e, def: 'b' } }, ['dialog'], now(6)), { dialog: { state: 'due', reason: 'definition' } }), 'format due/other reason: a set due for its definition keeps that reason');
  const rr = { data: '', getPluginData() { return this.data; }, setPluginData(_k: string, v: string) { this.data = v; } };
  recordSets(rr, { dialog: { ...e, panel: 6 } });
  recordSets(rr, { dialog: { ...e, rev: 2 } });
  ok(readLedger(rr).dialog.panel === 6 && readLedger(rr).dialog.rev === 2, 'format due/kept: a write with no format keeps the file\'s');
}

console.log('\n5. #5879: a file an earlier build made is offered what changed since');
{
  // The record of a real file: `main`'s own output at the commit before #5769 (`record-before-5769.json`). The five ids
  // are #5769's, typed here. The same record is read from shared data and, as before #5766, from this plugin's own.
  const { record } = JSON.parse(readFileSync(new URL('./record-before-5769.json', import.meta.url), 'utf8')) as { record: object };
  const FIVE = ['text-field', 'password-field', 'search-field', 'card-number-field', 'counter'];
  const raw = JSON.stringify(record);
  const at = materializerFor(brand);
  const today = (id: string) => entryFor(at(defOf(id)), undefined, undefined, undefined, 'today');
  const printed = (id: string) => printOf(figmaAnatomySet(at(defOf(id)), { swapTarget: SWAP_TARGET }));
  for (const [where, r5769] of [
    ['shared', { getSharedPluginData: () => raw, getPluginData: () => '' }],
    ['private', { getSharedPluginData: () => '', getPluginData: (k: string) => (k === LEDGER_KEY ? raw : '') }],
  ] as const) {
    const due = dueOf(readLedger(r5769), FIVE, today, printed);
    // Due alone would be met by a later edit to a def's text. The plans themselves must still differ from the recorded ones.
    for (const id of FIVE) ok(readLedger(r5769)[id]?.print !== undefined && readLedger(r5769)[id].print!.plan !== printed(id).plan,
      `#5879 before #5769/${id} (${where} record): its plans differ from the ones recorded`);
    for (const id of FIVE) ok(due[id]?.state === 'due', `#5879 before #5769/${id} (${where} record): Update file offers it (${JSON.stringify(due[id])?.slice(0, 80)})`);
  }

  // A change to the code that makes plans: the def, the version and the revision stay, the plans move (#5672's Badge).
  const by = (build: string | undefined, plans: readonly AnatomyPlan[]) => ({ button: entryFor(m(defOf('button')), plans, undefined, undefined, build) });
  const nowIn = (build?: string) => (id: string) => entryFor(m(defOf(id)), undefined, undefined, undefined, build);
  const due = { state: 'due', reason: 'engine', moved: { parts: [{ part: 'container', facets: ['size'] }, { part: 'label', facets: ['type'] }], added: [], dropped: [], set: false } };
  const read = (l: ReturnType<typeof by>, build?: string) => { const ask = needsPrint(l, ['button'], nowIn(build)); return dueOf(l, ['button'], nowIn(build), (id) => (ask.includes(id) ? printNow(id) : null)).button; };
  ok(same(read(by('one', older), 'two'), due), `#5879 plan moved/another build: due, naming what moved (${JSON.stringify(read(by('one', older), 'two'))})`);
  ok(same(read(by(undefined, older), 'two'), due), '#5879 plan moved/no build recorded: an entry from before the build was recorded is due too');
  ok(same(quietOf(by('one', older), { button: due as never }, (id) => ({ ...nowIn('two')(id), print: printNow(id) })), {}), '#5879 plan moved/quiet: it is not re-recorded, which would hide the change for good');
  const plans = plansOf('button');
  ok(same(read(by('one', plans), 'two'), { state: 'current' }) && same(needsPrint(by('two', plans), ['button'], nowIn('two')), []),
    '#5879 same plan: another build with the same plans leaves the set current, and the same build prints nothing');
  const again = quietOf(by('one', plans), { button: { state: 'current' } }, (id) => ({ ...nowIn('two')(id), print: printNow(id) }));
  ok(!!again.button?.build && again.button.build === nowIn('two')('button').build, '#5879 same plan/quiet: the next write records it under today\'s build, so later opens print nothing');
  const kept = root();
  recordSets(kept, by('one', plans));
  ok(readLedger(kept).button?.build === 'one', '#5879 record: an entry keeps its build when read back');
}

console.log('\n6. #5918: a definition whose words alone changed is not offered');
{
  // Button's def as an older build held it: other words, the same drawing. Then one whose drawing differs as well.
  const reworded = { ...defOf('button'), usage: { ...(defOf('button') as { usage?: object }).usage, guidelines: 'Older words.' } } as typeof m extends (d: infer D) => unknown ? D : never;
  const nowIn = (build: string) => (id: string) => entryFor(m(defOf(id)), undefined, undefined, undefined, build);
  const read = (was: ReturnType<typeof entryFor>, build = 'two') => { const l = { button: was }, ask = needsPrint(l, ['button'], nowIn(build)); return dueOf(l, ['button'], nowIn(build), (id) => (ask.includes(id) ? printNow(id) : null)).button; };
  const words = entryFor(m(reworded), plansOf('button'), undefined, undefined, 'one');
  ok(words.def !== nowIn('two')('button').def, 'fixture: the older words move the definition\'s hash');
  ok(same(read(words), { state: 'current' }), `#5918 words only/another build: current, nothing to update (${JSON.stringify(read(words))})`);
  const redrawn = entryFor(m(reworded), older, undefined, undefined, 'one');
  ok(same(read(redrawn), { state: 'due', reason: 'definition' }), `#5918 drawing changed too: due (${JSON.stringify(read(redrawn))})`);
  const { build: _b, ...unnamed } = redrawn;
  ok(same(read(unnamed), { state: 'due', reason: 'definition' }), '#5918 drawing changed too/no build recorded: a file from before the build was recorded is offered it');
  const { print: _p, ...unprinted } = words;
  ok(same(read(unprinted), { state: 'due', reason: 'definition' }), '#5918 no plans recorded: a set nothing can compare is still offered');
  ok(same(read({ ...words, build: nowIn('two')('button').build }), { state: 'due', reason: 'definition' }) && same(needsPrint({ button: { ...words, build: nowIn('two')('button').build } }, ['button'], nowIn('two')), []),
    '#5918 one build: a definition only a lever can have moved is due at once, with no plans compared');
}

console.log('\n7. #5968: a family member\'s Do or Don\'t change makes the lead\'s panel due');
{
  // Button's panel shows Button destructive's Do and Don't items too. Both entries here are from before an entry named its panel's
  // words, so only the defs can say. Destructive's words moved since; its drawing, and all of Button, did not.
  const D = 'button-destructive', ids = ['button', D], build = 'two', panel = { panel: 6, changed: 'c', line: 'l' };
  const reworded = { ...defOf(D), usage: { ...(defOf(D) as { usage?: object }).usage, do: ['An older item.'] } } as never;
  const today = (id: string) => ({ ...entryFor(m(defOf(id)), undefined, undefined, undefined, build), ...(id === 'button' ? { ...panel, text: 'today' } : {}) });
  const held = (id: string, def: never = defOf(id) as never) => ({ ...entryFor(m(def), plansOf(id), undefined, undefined, build), ...(id === 'button' ? panel : {}) });
  const print = (id: string) => printNow(id);
  const read = (l: Record<string, ReturnType<typeof held>>) => dueOf(l as never, ids, today as never, print).button;
  const old = { button: held('button'), [D]: held(D, reworded) };
  ok(old[D].def !== today(D).def && old.button.def === today('button').def, 'fixture: only the destructive button\'s definition moved');
  ok(same(read(old), { state: 'due', reason: 'panel' }), `#5968 member moved: Button is due for its panel (${JSON.stringify(read(old))})`);
  ok(same(read({ button: held('button'), [D]: held(D) }), { state: 'current' }), '#5968 nothing moved: Button reads current');
  ok(same(read({ button: { ...held('button'), text: 'today' } as never, [D]: held(D, reworded) }), { state: 'current' }), '#5968 words named: an entry that names its panel\'s words answers by them alone');
  ok(same(read({ button: held('button'), [D]: { ...held(D, reworded), engine: '0.0.0-other' } }), { state: 'current' }), '#5968 another version: a fold is the "Last changed in" block\'s to say, as before');
  // Recorded again with nothing checking the panel, and the member updated alone: each still leaves Button due.
  const quiet = quietOf({ button: { ...old.button, build: 'one' }, [D]: old[D] } as never, { button: { state: 'current' } }, (id) => { const { panel: _p, changed: _c, line: _l, text: _t, ...e } = today(id) as never as Record<string, unknown>; return e as never; });
  ok((quiet.button as { text?: string } | undefined)?.text === '', `#5968 recorded again: the entry says its words may have moved (${JSON.stringify(quiet.button?.text)})`);
  const rr = root();
  recordSets(rr, old as never);
  recordSets(rr, { [D]: held(D) } as never);
  ok(same(read(readLedger(rr) as never), { state: 'due', reason: 'panel' }), `#5968 member updated alone: Button is still due for its panel (${JSON.stringify(read(readLedger(rr) as never))})`);
}

console.log('\n9. The published conventions name the shell\'s swap target');
{
  // Independent of `emit-figma-conventions.ts`: the value read here is the plugin's own literal, not the emitter's constant.
  const conv = JSON.parse(readFileSync(new URL('../../docs/public/reference/figma-conventions.json', import.meta.url), 'utf8'));
  const targets: string[] = [];
  const walk = (v: unknown): void => {
    if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if (typeof o.swapTarget === 'string' && (o.type === 'INSTANCE_SWAP' || o.swapTarget.startsWith('icon/'))) targets.push(o.swapTarget);
      Object.values(o).forEach(walk);
    }
  };
  walk(conv);
  const stale = targets.filter((t) => /^(icon\/)?placeholder$/.test(t) && t !== SWAP_TARGET);
  ok(targets.length > 0 && stale.length === 0, `conventions/swap target: every placeholder swapTarget equals the plugin's '${SWAP_TARGET}' (${stale.length} stale of ${targets.length})`);
}

console.log(`\n${executed - failed}/${executed} passed`);
if (failed) process.exit(1);
