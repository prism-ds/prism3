/**
 * #5896 — A SET THAT WAITS, AND THE SETS IT NESTS, THROUGH THE REAL `main.ts`. Its live check found two faults, both where Link
 * updates while a nav item set that nests it waits: an untouched variant read as edited by hand, and the waiting set lost its look.
 *
 *   npx tsx apps/plugin/test-merged-edits-nested.ts
 *
 * THE WORLD: icon, focus ring, Link and nav item as an earlier Prism3 built them (`merged-edits-world.ts`). A Link variant lists
 * the instances the nav items nest of it, so merging it re-points those, as Figma does.
 *
 * INDEPENDENCE (docs/34): names are typed here; what is read is the document and what `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · `withRenamedMains` answering the record → `older build/untouched`, `rename/…`, `class/Prism3's`; a merged option's other values left out (`gone`) → `older build/untouched`;
 *   · where Prism3 would have put a name not asked (`landsOn`), or the older name still in the file no bar (`stillThere`) → `class/a person's`;
 *   · no set held by another (`holders` empty) → `waits/…`, `left out/each`; any one of its reasons dropped → `left out/each`; not asked again at the merge → `during/…`;
 *   · a variant moved out not named, or not held once the run began (`loose`) → `moved out/…`; a layer added by hand given the wrong advice → `layer/advice`;
 *   · what an update changes left out where it also waits (`mergeNotes`) → `table/each`, `moved out/count and meanwhile`; counted by name, or a set turned off meanwhile let through → the latter;
 *   · nothing kept of a set that failed after its merges (`began`) → `moved out/failed`;
 *   · a deleted component counted as there (`outOfFile`) → `deleted/each`, `deleted/readers`, `walk/5 to 10`; a set outside the run not asked whether Prism3 turned it off → `left out/each`, `walk/5 to 10`;
 *   · why a set waits put in its hash, or a set let go read by its own plan there (`frees`) → `held back/each`; what an update changes left out of the hash → `held back/real`;
 *   · a set let go with nothing said (`freesLine`) → `left out/each`; a designer's own set asked too (`setBuiltByPrism3`) → `left out/a designer's own`;
 *   · #7098: a set that waits for a variant with no record not holding the ones it nests (`r.bare` in `holders`) → `unrecorded/Link waits too`; one Overwrite writes not read as written (`rewritten`) → `unrecorded/overwrite`;
 *   · Overwrite not counted → `overwrite/both`; a listed variant not compared whole (`changedSince` in `ownSince`) → `switched while saving/each`;
 *   · #6897: a pinned side passed over as before (`workedOut` alone) → `pinned size/…`; held as its bare number → `pinned size/each`; its component's own not asked (`isSize`) → `pinned size/its component's`;
 *   · an earlier name taken for a person's edit (`recordLeft`) → `left/kept`; `turned` dropped → `turned/kept`.
 */
import { ok, SMALL, SMALL_CUR, MED, below, page, screens, chain, place, CHAIN, runOf, red, row, setOf, state, wrote, note, during, clean, send, done, shim } from './merged-edits-world';
import { readdirSync, readFileSync } from 'node:fs';
import { instancesOf } from './src/icon-retire';
import { moveInstances } from './src/set-combine';
import { seenOf } from '../studio/src/state/update-file';
import { DEPRECATED_MARK } from './src/update-plan';
import { baselineDiff, baselineOf, faceMark, faceOf, readBaseline, readLeft, recordLeft, setInsides, snapshotMember, withRenamedMains, type Baseline, type SnapNode } from './src/member-baseline';

const MED_CUR = 'selection=selected, size=medium';
const linkIn = (m: any): any => below(m).find((n) => n.name === 'link');
/** Which Link each nav item shows: the selected one is what tells the current page. */
const shows = (): string => setOf().children.map((m: any) => `${m.name}: ${/(selection|tone)=\w+/.exec(linkIn(m)?.mainComponent?.name ?? '')?.[0]}`).join('; ');
const AS_BUILT = [`${MED}: selection=unselected`, `${SMALL}: selection=unselected`, `${MED_CUR}: selection=selected`, `${SMALL_CUR}: selection=selected`].join('; ');
/** The set as `state` has it, without how many things the page holds, since the run adds icons to it. */
const setNow = (placed: any): string => JSON.stringify(JSON.parse(state(placed)).slice(0, 4));
const linkSet = (): any => (shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((n) => n.name === 'link');
const rowOf = (check: any, def: string): any => check?.sets?.find((s: any) => s.def === def);
const lineOf = (r: { lines: string[] }, def: string): string => String(r.lines.find((l) => l.startsWith(`${def}: `)));

console.log('A waiting set and what it nests (#5896)');
for (const [name, on] of [['the small current one', SMALL_CUR], ['the small plain one', SMALL]] as const) {
  const { nav, links } = await chain();
  red(nav(on));
  const placed = place(nav(MED_CUR), screens), was = setNow(placed);
  const r = await runOf(CHAIN), said = rowOf(r.check, 'link')?.rebuilds ?? '';
  ok(shows() === AS_BUILT && setNow(placed) === was, `waits/look: with ${name} red, every nav item still shows the Link it was built with, and nothing in the set changed (${shows()})`);
  ok(links.every((m) => !m.removed) && said.includes("This set won’t update as it is. It merges away variants that nav-item still uses") && lineOf(r, 'link').startsWith('link: not updated. It merges away variants that nav-item still uses'),
    `waits/link: Link waits with it, and its row and the result both say for which set (${lineOf(r, 'link')})`);
  // Again, twice: nothing a run did to icon and focus ring since reads as an edit.
  for (let i = 0; i < 2; i++) await runOf(CHAIN);
  const again = await runOf(CHAIN);
  ok(rowOf(again.check, 'nav-item').handEdited === 1 && shows() === AS_BUILT, `waits/again: after four runs the check still counts the one edited, and the look holds (${rowOf(again.check, 'nav-item').handEdited})`);
  // The person moves it out: both sets update, and no variant is kept back.
  const out = nav(on); page.appendChild(out); out.name = 'my nav item';
  const then = await runOf(CHAIN);
  ok(wrote(then.res) && rowOf(then.check, 'nav-item').handEdited === 0 && clean() && links.every((m) => m.removed) && !then.lines.some((l) => /kept as you edited|Updates off/.test(l)), `moved out/both: once it is moved out, both sets update and nothing reads as edited (${lineOf(then, 'nav-item')})`);
}
{
  const { nav, links } = await chain();
  red(nav(SMALL_CUR));
  const r = await runOf(CHAIN, 'overwrite');
  ok(wrote(r.res) && clean() && links.every((m) => m.removed), `overwrite/both: with Overwrite both update in the one run (${lineOf(r, 'link')} ${lineOf(r, 'nav-item')})`);
  const after = await runOf(CHAIN);
  ok(rowOf(after.check, 'nav-item').handEdited === 0 && lineOf(after, 'nav-item').includes('already up to date'), `overwrite/after: and the next check finds no edit (${lineOf(after, 'nav-item')})`);
}
{
  // Overwrite for Link alone doesn't take the nav item's edit, nor its look.
  const { nav, links } = await chain();
  red(nav(SMALL_CUR));
  const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']);
  const res = await send({ type: 'update-sets', defs: CHAIN, previewHash: check.previewHash, handEdits: 'keep', sets: { link: 'overwrite' } }, ['component-update-result']);
  ok(shows() === AS_BUILT && links.every((m) => !m.removed), `overwrite/link alone: Link still waits (${lineOf(res, 'link')})`);
}
for (const edited of [true, false]) {
  // Link on its own, with the nav item set left out of the run.
  const { nav, links } = await chain();
  if (edited) red(nav(SMALL_CUR));
  await runOf(['icon', 'focus-ring']);
  const r = await runOf(['link']);
  ok(shows() === AS_BUILT && links.every((m) => !m.removed) && row(r, 'link').includes("nav-item isn’t part of this update"), `alone/link: left out of the run, a nav item set ${edited ? 'with an edit' : 'nobody edited'} holds Link back (${lineOf(r, 'link')})`);
  if (!edited) { await runOf(CHAIN); ok(links.every((m) => m.removed) && clean(), 'alone/then both: and the two update together'); }
}
{
  // Edited while the version saves: the check found nothing, and Link is about to merge.
  const { nav, links } = await chain();
  during.onSave = () => red(nav(SMALL_CUR));
  const r = await runOf(CHAIN);
  ok(shows() === AS_BUILT && links.every((m) => !m.removed) && rowOf(r.check, 'link').rebuilds === undefined && lineOf(r, 'link').includes('nav-item'), `during/waits: a nav item edited once the run began holds both back (${lineOf(r, 'link')})`);
}
console.log('a file an older build updated');
{
  // It merged Link while the nav items stayed. Their updates off, this one does the same.
  const old = async (): Promise<(n: string) => any> => {
    const { nav, links } = await chain();
    setOf().setSharedPluginData('prism3', 'updatesOff', 'designer');
    await runOf(['icon', 'focus-ring', 'link']);
    setOf().setSharedPluginData('prism3', 'updatesOff', '');
    if (!links.every((m) => m.removed)) ok(false, `updates off/lets go: Link merges where somebody turned the nav items' updates off (${shows()})`);
    return nav;
  };
  const nav0 = await old(), r0 = await runOf(CHAIN);
  ok(rowOf(r0.check, 'nav-item').handEdited === 0 && nav0(MED) === undefined && clean(), `older build/untouched: four nav items whose Link was renamed or merged under them read as nobody’s edit, and the set updates (${rowOf(r0.check, 'nav-item').handEdited}, ${lineOf(r0, 'nav-item')})`);
  const swapTo = (m: any, was: string, to: string): void => { const l = linkIn(m), c = linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace(was, to)); l.swapComponent(c); };
  const EDITS: [string, (m: any) => void][] = [
    ['another size', (m) => swapTo(m, 'size=medium', 'size=large')], ['another tone', (m) => swapTo(m, 'tone=interactive', 'tone=neutral')],
    ['its icon on', (m) => { const l = linkIn(m); l.setProperties({ [Object.keys(l.componentProperties).find((k) => k.startsWith('trailing icon'))!]: true }); }],
    ['half opacity', (m) => { linkIn(m).opacity = 0.5; }], ['a layer beside it', note],
  ];
  const missed: string[] = [];
  for (const [what, edit] of EDITS) {
    const nav = await old(); edit(nav(MED));
    const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']), n = rowOf(check, 'nav-item').handEdited;
    if (n !== 1) missed.push(`${what}: ${n}`);
  }
  ok(!missed.length, `older build/edited: each of ${EDITS.length} edits a person makes there is the one edit read (${missed.join('; ') || 'all'})`);
}
for (const [what, defs] of [['icon', ['icon']], ['focus ring', ['focus-ring']], ['icon, then focus ring and Link', ['icon', 'focus-ring', 'link']]] as const) {
  // The set around it is Link, for the icon and the ring, and nobody edited anything.
  await chain();
  for (const d of defs) await runOf([d]);
  const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']);
  ok(check.sets.every((s: any) => s.handEdited === 0), `rename/${what}: updated on its own first, it leaves nothing around it reading as edited (${check.sets.map((s: any) => `${s.def} ${s.handEdited}`).join(', ')})`);
}

console.log('a switch by hand, before anything merged');
{
  // Every nav item, its Link switched to each of the other three: the older variants are all still there, so each switch is a person's.
  const missed: string[] = [];
  let asked = 0;
  for (const on of [MED, SMALL, MED_CUR, SMALL_CUR]) for (let k = 1; k < 4; k++) {
    const { nav } = await chain();
    const l = linkIn(nav(on)), all = linkSet().children as any[], to = all[(all.findIndex((x) => x.name === l.mainComponent.name) + k) % 4];
    l.swapComponent(to);
    const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']), n = rowOf(check, 'nav-item').handEdited; asked++;
    if (n !== 1 || (/small/.test(on) && !row({ check }).includes(on))) missed.push(`${on} to ${to.name}: ${n}`);
  }
  ok(asked === 12 && !missed.length, `switched/each: each of ${asked} reads as the one edit, and a variant about to merge makes the set wait (${missed.join('; ') || 'all'})`);
  for (const on of [SMALL_CUR, MED_CUR]) {
    const { nav } = await chain(), m = nav(on), l = linkIn(m);
    l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=selected', 'selection=unselected')));
    const r = await runOf(CHAIN);
    ok(!m.removed && linkIn(m) === l && r.lines.some((x) => x.startsWith('nav-item: ') && x.includes(on) || x.includes('kept as you edited it')), `switched/${on}: switched to the plain Link, it is neither merged away nor written over, and the result names it (${r.lines.filter((x) => x.startsWith('nav-item')).join(' ').slice(0, 260)})`);
  }
}
console.log('three deep, and a set whose updates are off');
{
  const { nav, links } = await chain(true);
  const pages = (): any => page.children.find((n) => n.name === 'page-nav'), items = (): string => pages().children.map((m: any) => below(m).filter((n) => n.type === 'INSTANCE' && /^item/.test(String(n.name))).map((n: any) => n.mainComponent.name).join()).join('; ');
  const was = items(), PAGED = [...CHAIN, 'page-nav'];
  red(pages().children.find((m: any) => m.name === 'size=small'));
  const r = await runOf(PAGED);
  ok(was.includes('size=small') && items() === was && shows() === AS_BUILT && links.every((m) => !m.removed) && lineOf(r, 'nav-item').includes('variants that page-nav still uses') && lineOf(r, 'link').includes("variants that nav-item still uses, and nav-item can’t be updated as it is"),
    `three deep/waits: a page nav edited by hand holds the nav items it nests, and their Link (${lineOf(r, 'link').slice(0, 90)})`);
  const over = await runOf(PAGED, 'overwrite');
  ok(wrote(over.res) && links.every((m) => m.removed) && nav(SMALL) === undefined && pages().children.length === 1, `three deep/overwrite: and Overwrite lets all three go (${over.res?.headline})`);
}
{
  const { links } = await chain(true), set = page.children.find((n) => n.name === 'page-nav') as any;
  for (const m of set.children) m.name += ', mine=yes';
  const r = await runOf([...CHAIN, 'page-nav']);
  ok(links.every((m) => !m.removed) && shows() === AS_BUILT && lineOf(r, 'nav-item').includes("page-nav can’t be updated as it is"), `three deep/refused: a page nav the update refuses holds both as well (${lineOf(r, 'nav-item')})`);
}
{
  // EVERY REASON A SET IS LEFT OUT OF A RUN, or a variant of it is. In each, somebody has switched the Link in the plain medium nav item to the
  // current-page one, which Link's merge would undo. Held, it survives with the bars, and the check says so as the update does. Let go, both say it.
  type Reason = [string, (nav: (n: string) => any) => void, { defs?: string[]; how?: string; free?: string; row?: string }];
  const add = (x: string): void => { for (const m of setOf().children) m.name += x; };
  const REASONS: Reason[] = [
    ['refused, over an option somebody added', () => add(', mine=yes'), { row: 'Its row in Updates says why' }],
    ['refused, over an option somebody renamed', () => { for (const m of setOf().children) m.name = m.name.replace('size=', 'scale='); }, { row: 'Its row in Updates says why' }],
    ['refused, a variant there twice', () => { const c = shim.createComponentFromNode(shim.createFrame()); c.name = MED; setOf().appendChild(c); }, { row: 'Its row in Updates says why' }],
    ["unreadable, the set's properties", () => { Object.defineProperty(setOf(), 'componentPropertyDefinitions', { configurable: true, get: () => { throw new Error('Component set has existing errors'); } }); }, {}],
    ...['description', 'id'].map((k): Reason => [`refused, its ${k} can’t be read`, () => { Object.defineProperty(setOf(), k, { configurable: true, get: () => { throw new Error(`in get_${k}: not now`); } }); }, { row: 'Its row in Updates says why' }]),
    ['waiting, over an edit of its own', (nav) => red(nav(SMALL)), { row: 'edited by hand' }],
    ['updated, with that variant kept', () => undefined, { row: 'edited by hand' }],
    ['updated, accepting its edits', () => undefined, { how: 'accept', row: 'edited by hand' }],
    ['not ticked', () => undefined, { defs: ['icon', 'focus-ring', 'link'], row: "isn’t part of this update" }],
    ['renamed by hand', () => { setOf().name = 'my nav'; }, { row: "isn’t one it knows" }],
    ['updates off, by Prism3', () => setOf().setSharedPluginData('prism3', 'updatesOff', 'auto'), { row: 'Turn them back on' }],
    ['updates off, by Prism3, and not asked about, as the panel leaves it', () => setOf().setSharedPluginData('prism3', 'updatesOff', 'auto'), { defs: ['icon', 'focus-ring', 'link'], row: 'Turn them back on' }],
    ['updates off, by somebody', () => setOf().setSharedPluginData('prism3', 'updatesOff', 'designer'), { free: 'shows the one that stays' }],
    ['deprecated, that variant', (nav) => { const m = nav(MED); m.description = `${DEPRECATED_MARK} Prism3 no longer builds this variant.`; m.name = 'selection=mixed, size=medium'; }, { free: 'shows the one that stays' }],
    ['overwritten', () => undefined, { how: 'overwrite', free: '' }],
  ];
  const wrong: string[] = [];
  for (const [why, make, { defs = CHAIN, how = 'keep', free, row: says }] of REASONS) {
    const { nav, links } = await chain();
    const set = setOf(), med = nav(MED), l = linkIn(med);
    l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=unselected', 'selection=selected')));
    make(nav);
    const was = set.children.map((m: any) => linkIn(m)?.mainComponent?.name).join(), r = await runOf(defs, how), at = rowOf(r.check, 'link')?.rebuilds ?? '', line = lineOf(r, 'link');
    const gone = links.every((m) => m.removed), kept = !med.removed && l.mainComponent.name.includes('selection=selected');
    if (free === undefined ? gone || !kept || !at.includes("won’t update as it is") || !line.includes('not updated') || !at.includes(says ?? '') || !line.includes(says ?? '') || (!set.children.some((m: any) => m.name.includes('orientation')) && was !== set.children.map((m: any) => linkIn(m)?.mainComponent?.name).join())
      : !gone || !at.includes(free) || !r.lines.some((x) => x.includes(free)) || line.includes('not updated')) wrong.push(`${why}: ${gone ? 'merged' : 'held'}, ${kept ? 'kept' : 'undone'} [${at}] [${line}]`);
  }
  ok(REASONS.length === 16 && !wrong.length, `left out/each: for each of ${REASONS.length} reasons a set or a variant isn’t rewritten, Link waits and the switch survives, or both the check and the result say what changes (${wrong.join('; ') || 'all'})`);
}
{
  // #6823: Link waits for nav item's edited variant. Each row says which sets Overwrite must be chosen for, and the words it ends.
  const { nav } = await chain();
  red(nav(SMALL));
  const r = await runOf(CHAIN), link = rowOf(r.check, 'link'), item = rowOf(r.check, 'nav-item');
  const ends = (x: any): string => `${x.overwriteEnds?.needs?.join()}:${String(x.rebuilds ?? '').includes(x.overwriteEnds?.line ?? '\u0000')}`;
  ok(ends(link) === 'nav-item:true' && ends(item) === 'nav-item:true', `overwrite/ends: Link’s wait and nav item’s both end with Overwrite on nav item (${ends(link)}; ${ends(item)})`);
}
{
  // #6823 (review of #6867): Link waits for nav item, which waits for page nav too. Overwrite on nav item alone ends neither.
  const { nav } = await chain(true), pageNav = page.children.find((n) => n.name === 'page-nav') as any;
  red(nav(SMALL)); red(pageNav.children.find((m: any) => String(m.name).includes('size=small')));
  const r = await runOf([...CHAIN, 'page-nav']), needs = [...rowOf(r.check, 'link').overwriteEnds?.needs ?? []].sort().join();
  ok(needs === 'nav-item,page-nav', `overwrite/two deep: Link’s wait ends only with Overwrite on nav item and on page nav (${needs}; ${rowOf(r.check, 'link').rebuilds})`);
}
{
  // #7098: a nav item Prism3 has no record of, one that stays and nests a Link that merges away. Nobody can say what was done to it, so nav item waits, and Link with it: the nav items go on showing the Link they were built with.
  const { nav, links } = await chain(), forget = (): void => nav(MED_CUR).setSharedPluginData('prism3', 'memberAsBuilt', '');
  forget();
  const placed = place(nav(MED_CUR), screens), was = setNow(placed), r = await runOf(CHAIN), link = rowOf(r.check, 'link'), item = rowOf(r.check, 'nav-item');
  ok(setNow(placed) === was && shows() === AS_BUILT && links.every((m) => !m.removed) && lineOf(r, 'nav-item').startsWith('nav-item: not updated. Prism3 has no record of how it built 1 variant') && lineOf(r, 'link').includes('nav-item still uses'), `unrecorded/Link waits too #7098: nothing in either set changes, and both say why (${lineOf(r, 'nav-item')}; ${lineOf(r, 'link')})`);
  ok(link.overwriteEnds?.needs?.join() === 'nav-item' && !link.overwriteEnds.accept && item.overwriteEnds?.needs?.join() === 'nav-item' && !item.overwriteEnds.accept && item.overwriteEnds.stuck === 1, `unrecorded/ends #7098: Overwrite on nav item ends both waits, and Accept as baseline neither, as this version changes that nav item’s layers (${JSON.stringify([link.overwriteEnds, item.overwriteEnds].map((x) => [x?.needs, x?.accept, x?.stuck]))})`);
  const over = await runOf(CHAIN, 'overwrite');
  ok(links.every((m) => m.removed) && clean(), `unrecorded/overwrite #7098: with Overwrite both go on in one run (${over.res?.headline})`);
}
{
  // A wait Overwrite can't end keeps its line: a layer added by hand to a variant that stays, which Overwrite keeps too.
  const { nav } = await chain();
  note(nav(MED_CUR));
  const r = await runOf(CHAIN), link = rowOf(r.check, 'link');
  ok(String(link.rebuilds ?? '').includes('a layer added or removed by hand') && !link.overwriteEnds, `overwrite/not ended: where Overwrite can’t end the wait, no choice takes the line (${JSON.stringify(link.overwriteEnds ?? null)}; ${link.rebuilds})`);
}
{
  // Stopped once Link is written: what is left was about to be rewritten, so it is nobody's work, and the next run does it.
  const { nav, links } = await chain();
  const from = links[0].remove; links[0].remove = function (this: any) { from.call(this); (shim.ui as any).onmessage({ type: 'update-stop' }); };
  const r = await runOf(CHAIN), left = !clean() && links.every((m) => m.removed) && nav(SMALL) !== undefined;
  const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']);
  await runOf(CHAIN);
  ok(left && rowOf(check, 'nav-item').handEdited === 0 && clean(), `left out/stopped: stopped right after Link, the nav items hold nobody’s edit, and the next run finishes them (${left}, ${r.res?.headline})`);
}
{
  // A switched variant, moved out as the row says to: the check names it before anyone confirms, and the result after.
  const says: string[] = [], toCurrent = (m: any): any => { const l = linkIn(m); l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=unselected', 'selection=selected'))); return l; };
  for (const [what, on, detached] of [['switched', SMALL, false], ['current, not switched', SMALL_CUR, false], ['switched, its Link detached', SMALL, true]] as const) {
    const { nav, links } = await chain();
    const m = nav(on); if (on === SMALL) toCurrent(m); else red(m);
    const first = await runOf(CHAIN), told = row(first).includes('move it out of the set first, then check again: the check says if something nested in it would still change');
    page.appendChild(m); m.name = 'my nav item';
    if (detached) { const l = linkIn(m); m.children.splice(m.children.indexOf(l), 1); note(m); }
    const r = await runOf(CHAIN), at = rowOf(r.check, 'link').rebuilds ?? '', line = r.lines.filter((x) => x.includes('my nav item')).join();
    const named = at.includes('Its update changes 1 component moved out of a set ("my nav item")') && at.includes('detach that instance first') && line.startsWith('link: Its update changed 1 component moved out of a set ("my nav item")');
    const carried = (r.res?.results ?? []).flatMap((x: any) => x.loose ?? []).join();
    if (!told || !links.every((x) => x.removed) || m.removed || (detached ? !!at || !!line : !named) || carried !== (detached ? '' : 'my nav item') || (!detached && r.res?.look !== true)) says.push(`${what}: ${told} [${at}] [${line}] carried [${carried}]`);
  }
  ok(!says.length, `moved out/named: a variant moved out whose Link still changes is named in the check and in the result, and one whose Link was detached isn’t touched (${says.join('; ') || 'all 3'})`);
  // Moved out while the version saves: nobody was shown it.
  const { nav, links } = await chain(), m = nav(MED_CUR);
  during.onSave = () => { page.appendChild(m); m.name = 'my nav item'; };
  const r = await runOf(CHAIN);
  ok(links.every((x) => !x.removed) && lineOf(r, 'link').includes(`"my nav item" uses, and this update’s check didn’t show that`), `moved out/meanwhile: moved out once the run began, it holds Link until the next check (${lineOf(r, 'link')})`);
}
{
  // THE TABLE. A switched Link, in a variant that merges or one moved out, with every other thing that can be going on. Each row keeps the switch, or
  // the check names the variant before anyone confirms, whatever else its line has to say, and the result names it after.
  const lost: string[] = [], tally = { kept: 0, named: 0 };
  for (const waiting of [false, true]) for (const moved of [false, true]) for (const how of ['keep', 'overwrite']) for (const defs of [CHAIN, ['icon', 'focus-ring', 'link'], ['icon', 'nav-item']]) {
    const { nav } = await chain(), m = nav(SMALL), l = linkIn(m);
    l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=unselected', 'selection=selected')));
    if (waiting) red(nav(SMALL_CUR));
    const name = moved ? 'my nav item' : SMALL;
    if (moved) { page.appendChild(m); m.name = name; }
    const r = await runOf(defs, how), checked = r.check.sets.map((x: any) => x.rebuilds ?? '').join(' '), said = r.lines.join(' ');
    // In its set and overwritten, it is what the person chose to write over, and the check had named it.
    const kept = !m.removed && l.mainComponent.name.includes('selection=selected'), named = checked.includes(name) && (said.includes(name) || (!moved && how === 'overwrite'));
    tally[kept ? 'kept' : 'named']++;
    if (!kept && !named) lost.push(`${waiting ? 'waiting' : 'nothing else'}, ${moved ? 'moved out' : 'in its set'}, ${how}, ${defs.length === 2 ? 'nav item alone' : defs.length === 3 ? 'Link alone' : 'both'}: [${checked}] [${lineOf(r, 'link')}]`);
  }
  ok(tally.kept + tally.named === 24 && tally.named === 7 && !lost.length, `table/each: 24 ways to update around a switched Link, ${tally.kept} keep it and ${tally.named} name it first and after (${lost.join('; ') || 'none lost'})`);
}
{
  // Turned off by somebody, or a second one moved out under the same name, once the run began; and a set somebody turned off beside one that waits.
  const wrong: string[] = [];
  for (const [what, before, during0, held] of [
    ['turned off meanwhile', () => undefined, () => setOf().setSharedPluginData('prism3', 'updatesOff', 'designer'), true],
    ['a second of the same name', (nav) => { const m = nav(SMALL_CUR); page.appendChild(m); m.name = 'my nav item'; }, (nav) => { const m = nav(MED_CUR); page.appendChild(m); m.name = 'my nav item'; }, true],
    ['two of one name', (nav) => { for (const x of [SMALL_CUR, MED_CUR]) { const m = nav(x); page.appendChild(m); m.name = 'my nav item'; } }, () => undefined, false],
  ] as [string, (nav: (n: string) => any) => void, (nav: (n: string) => any) => void, boolean][]) {
    const { nav, links } = await chain(); before(nav);
    during.onSave = () => during0(nav);
    const r = await runOf(CHAIN), line = r.lines.filter((x) => x.startsWith('link: ')).join(' '), at = rowOf(r.check, 'link').rebuilds ?? '';
    if (held ? links.some((x) => x.removed) || !line.includes("this update’s check didn’t show that") : !links.every((x) => x.removed) || !at.includes('changes 2 components') || !line.includes('changed 2 components')) wrong.push(`${what}: [${at}] [${line}]`);
  }
  // Both at once, as the check has them: a page nav that waits, and a nav item set somebody turned off, over one Link.
  const { nav } = await chain(), other = nav(SMALL_CUR); red(nav(SMALL)); page.appendChild(other); other.name = 'my nav item';
  const check = await send({ type: 'update-check-request', defs: CHAIN }, ['update-check']), at = rowOf(check, 'link').rebuilds ?? '';
  if (!at.includes("won’t update as it is") || !at.includes('"my nav item"')) wrong.push(`waits and changes: [${at}]`);
  ok(!wrong.length, `moved out/count and meanwhile: each is counted by itself, a change nobody was shown holds Link, and a wait hides none of it (${wrong.join('; ') || 'all'})`);
}
{
  // Figma fails right after Link's merges: the moved-out one has changed by then, so the result still names it.
  const { nav, links } = await chain(), m = nav(MED_CUR); page.appendChild(m); m.name = 'my nav item';
  const last = links[links.length - 1], from = last.remove; last.remove = function (this: any) { from.call(this); throw new Error('in remove: not now'); };
  const r = await runOf(CHAIN), said = r.lines.join(' ');
  ok(links.every((x) => x.removed) && said.includes('not now') && said.includes('link: Its update changed 1 component moved out of a set ("my nav item")'), `moved out/failed: where the update fails after its merges, the result still names what they changed (${said.slice(0, 400)})`);
}
{
  // WHAT IS NO LONGER IN THE FILE HOLDS NOTHING AND IS NAMED NOWHERE (JOB 181). Figma goes on listing the Link inside it. One moved out, wherever it is, is.
  const NAMED = 'Its update changes 1 component moved out of a set', wrong: string[] = [];
  const out = (nav: (n: string) => any, to: any): any => { const m = nav(SMALL_CUR); to.appendChild(m); m.name = 'my nav item'; return m; };
  const box = (type: string): any => { const f = Object.assign(shim.createFrame(), { type, name: 'my box' }); page.appendChild(f); return f; };
  const spare = { ...page, children: [], parent: page.parent, name: 'Spare' } as any;
  const CASES: [string, (nav: (n: string) => any) => void, boolean][] = [
    ['moved out, onto the page', (nav) => { out(nav, page); }, true],
    ['moved out, into a frame', (nav) => { out(nav, box('FRAME')); }, true],
    ['moved out, into a section', (nav) => { out(nav, box('SECTION')); }, true],
    ['moved out, then deleted', (nav) => { out(nav, page).remove(); }, false],
    ['deleted with the frame it was in', (nav) => { const f = box('FRAME'); out(nav, f); f.remove(); }, false],
    ['deleted with its page', (nav) => { out(nav, spare); spare.parent = null; spare.removed = true; shim._removed.push(spare); }, false],
    ['a set deleted whole', () => { setOf().remove(); }, false],
    ['a set turned off, then deleted', () => { const n = setOf(); n.setSharedPluginData('prism3', 'updatesOff', 'designer'); n.remove(); }, false],
    ['a renamed set, deleted', () => { const n = setOf(); n.name = 'my nav'; n.remove(); }, false],
  ];
  for (const [what, make, named] of CASES) {
    const { nav, links } = await chain(); make(nav);
    const defs = setOf() ? CHAIN : ['icon', 'focus-ring', 'link'], r = await runOf(defs), at = rowOf(r.check, 'link').rebuilds ?? '', line = r.lines.filter((x) => x.startsWith('link: ')).join(' ');
    if (!links.every((x) => x.removed) || (named ? !at.includes(NAMED) || !line.includes('"my nav item"') : !!at || /moved out|shows the one/.test(line))) wrong.push(`${what}: [${at}] [${line}]`);
  }
  ok(CASES.length === 9 && !wrong.length, `deleted/each: a component is named where it was moved out, and never once it is deleted, by itself or with what holds it (${wrong.join('; ') || `all ${CASES.length}`})`);
  // Nor is it one of the instances any other step counts, names or moves.
  const { nav } = await chain(), gone = nav(SMALL_CUR), link = linkIn(gone).mainComponent, stays = linkIn(nav(MED_CUR)); gone.remove();
  link.getInstancesAsync = async () => [linkIn(gone), stays];
  const to = linkSet().children[0], moved = await moveInstances([{ from: link, to }]), read = readdirSync(new URL('./src/', import.meta.url)).filter((f) => f.endsWith('.ts') && /\.getInstancesAsync\??\.?\(/.test(readFileSync(new URL(`./src/${f}`, import.meta.url), 'utf8')));
  ok((await instancesOf(link))?.length === 1 && linkIn(gone).mainComponent.name === link.name && stays.mainComponent.name === to.name && to.name !== link.name && !moved.misses.length && read.join() === 'icon-retire.ts,keep-default.ts,live-instances.ts',
    `deleted/readers: what counts an icon’s or a size’s uses, and what moves placed copies, leaves it out, and no other step asks Figma for the list itself (${read.join(', ')}; ${moved.misses.join('; ')})`);
}
{
  // THE LIVE STEPS, 5 TO 10. After each, checked as the panel asks and over every set, nothing names a variant that wasn't touched, or is gone.
  const wrong: string[] = [], swap = (m: any, a: string, b: string): void => { const l = linkIn(m); l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace(a, b))); };
  const out = (m: any, name: string): void => { page.appendChild(m); m.name = name; };
  type Step = [string, (nav: (n: string) => any, links: any[]) => Promise<void> | void, string, readonly string[]];
  const LINK_RED = 'selection=selected, size=medium, state=rest', STEPS: Step[] = [
    ['5', async (nav) => { red(nav(SMALL)); red(nav(MED_CUR)); await runOf(CHAIN); out(nav(SMALL), 'moved small'); }, 'keep', [MED_CUR]],
    ['6, moved out', (nav) => { red(nav(SMALL)); out(nav(SMALL), 'moved small'); }, 'keep', []],
    ['6, Overwrite', (nav) => red(nav(SMALL)), 'overwrite', [SMALL]],
    ['7', (nav) => { red(nav(SMALL)); swap(nav(SMALL_CUR), 'selection=selected', 'selection=unselected'); }, 'keep', [SMALL, SMALL_CUR]],
    ['8', (nav) => { red(nav(SMALL)); swap(nav(MED), 'selection=unselected', 'selection=selected'); for (const m of setOf().children) m.name += ', mine=yes'; }, 'keep', []],
    ['9', (nav) => { swap(nav(SMALL), 'selection=unselected', 'selection=selected'); out(nav(SMALL), 'my nav item'); }, 'keep', ['my nav item']],
    ['9, detached', (nav) => { const m = nav(SMALL), l = linkIn(m); m.children.splice(m.children.indexOf(l), 1); out(m, 'my nav item'); }, 'keep', []],
    ['9, Overwrite', (nav) => { swap(nav(SMALL), 'selection=unselected', 'selection=selected'); out(nav(SMALL), 'my nav item'); red(nav(SMALL_CUR)); }, 'overwrite', ['my nav item', SMALL_CUR]],
    ['10', (_nav, links) => red(below(links.find((m) => String(m.name).includes('size=medium'))).find((n) => n.type === 'TEXT')), 'keep', [LINK_RED]],
  ];
  const NAMES = [MED, SMALL, MED_CUR, SMALL_CUR, 'my nav item', 'moved small', 'selection=selected, size=small, state=rest', LINK_RED];
  for (const [step, make, how, may] of STEPS) {
    const { nav, links } = await chain(); await make(nav, links);
    const r = await runOf(CHAIN, how), later = [];
    for (const defs of [['icon', 'focus-ring', 'link'], CHAIN]) later.push(await send({ type: 'update-check-request', defs }, ['update-check']));
    const said = [...[r.check, ...later].flatMap((c) => c.sets.map((x: any) => x.rebuilds ?? '')), ...r.lines].join('\n').replaceAll(LINK_RED, may.includes(LINK_RED) ? '' : LINK_RED);
    const odd = NAMES.filter((x) => !may.includes(x) && said.includes(x)), due = may.filter((x) => x !== LINK_RED && !said.includes(x));
    // Once a step's update has gone through, only what still waits says anything; and an off set never reads as one left out by choice.
    const still = /^(5|7|8|10)$/.test(step) ? /won’t update as it is/ : /^$/, ends = later.map((c) => String(rowOf(c, 'link').rebuilds ?? ''));
    if (odd.length || due.length || !still.test(ends[1]) || (step === '5' && !ends.every((x) => x.includes('Turn them back on')))) wrong.push(`${step}: named ${odd.join(' | ') || 'nothing odd'}, not named ${due.join(' | ') || 'none'} [${ends.join('] [')}]`);
  }
  ok(STEPS.length === 9 && !wrong.length, `walk/5 to 10: through each live step, no row or result names an untouched or a deleted variant (${wrong.join('; ') || 'all'})`);
}
{
  // A layer added by hand, which Overwrite keeps: the row says what does work, and it does.
  const { nav, links } = await chain(), m = nav(MED_CUR); note(m);
  const r = await runOf(CHAIN, 'overwrite'), again = await runOf(CHAIN, 'overwrite'), held = [r, again].map((x) => rowOf(x.check, 'link').rebuilds ?? '');
  const stayed = links.every((x) => !x.removed);
  m.children.splice(m.children.findIndex((c: any) => c.name === 'my note'), 1);
  setOf().setSharedPluginData('prism3', 'updatesOff', '');
  await runOf(CHAIN);
  ok(stayed && held.every((x) => x.includes('a layer added or removed by hand, which Use Prism3\'s keeps too. Undo that')) && links.every((x) => x.removed) && clean(), `layer/advice: Link’s row names the layer, not Use Prism3's, and with the layer gone and updates on both update (${held.join(' | ')})`);
}
{
  // A designer's own component follows a merge, as a placed copy does: one moved out of its set, and one never Prism3's.
  const { nav, links } = await chain();
  const out = nav(SMALL_CUR), mine = shim.createComponentFromNode(shim.createFrame()); page.appendChild(out); out.name = 'my nav item'; page.appendChild(mine); mine.name = 'my card';
  const sets = shim.createFrame(), one = shim.createComponentFromNode(shim.createFrame()); Object.assign(sets, { type: 'COMPONENT_SET', name: 'my set' }); one.name = 'kind=a'; sets.appendChild(one); page.appendChild(sets); one.appendChild((links[0] as any).createInstance());
  const r = await runOf(CHAIN);
  ok(links.every((m) => m.removed) && !out.removed && !lineOf(r, 'link').includes('my card') && !r.lines.some((x) => x.includes('my set')), "left out/a designer's own: a component moved out of its set doesn't hold Link, and nor does a set of their own that uses it");
}
{
  // The check found one edit, or none, and another is made while the version saves. No hash holds the second kind.
  const wrong: string[] = [];
  for (const how of ['keep', 'overwrite']) for (const [what, edit] of [['a red fill', red], ['a note', (m: any) => { m.annotations = [{ label: 'Ask first' }]; }]] as [string, (m: any) => void][]) for (const same of [true, false]) {
    const { nav, links } = await chain();
    if (how === 'overwrite') red(nav(SMALL_CUR));
    during.onSave = () => { const m = nav(same ? SMALL_CUR : SMALL); if (same && what === 'a red fill') m.opacity = 0.5; else edit(m); };
    const r = await runOf(CHAIN, how);
    if (shows() !== AS_BUILT || links.some((m) => m.removed) || !lineOf(r, 'nav-item').includes('not updated')) wrong.push(`${how}, ${what}, ${same ? 'the same one' : 'another'}`);
  }
  ok(!wrong.length, `during/each: with Keep and with Overwrite, 8 edits made once the run began each hold Link back with the nav items (${wrong.join('; ') || 'all'})`);
}

console.log('a set somebody worked on, then a switch');
{
  const pageNav = (): any => page.children.find((n) => n.name === 'page-nav'), PAGED = [...CHAIN, 'page-nav'];
  const setNamed = (n: string): any => page.children.find((x) => x.type === 'COMPONENT_SET' && x.name === n);
  const within = (m: any, name: string): any => below(m).find((n) => n.type === 'INSTANCE' && n.name === name);
  const to = (i: any, set: string, was: string, now: string): void => { const t = String(i.mainComponent.name).replace(was, now); i.swapComponent((shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((x) => x.name === set).children.find((c: any) => c.name === t)); };
  const rename = (set: string, was: string, now: string): void => { for (const m of setNamed(set).children) m.name = m.name.replace(was, now); };
  /** Each set's variant about to merge, or staying, what it nests, and a switch of it to a sibling. */
  const lost: string[] = [];
  const spared = async (what: string, m: any, inner: any, def: string, how = 'keep'): Promise<void> => {
    const main = inner.mainComponent.name, name = m.name, r = await runOf(PAGED, how);
    if (m.removed || below(m).every((n) => n !== inner) || inner.mainComponent.name !== main || !r.lines.some((l) => l.startsWith(`${def}: `) && (l.includes(name) || (!/small/.test(name) && l.includes('not updated'))))) lost.push(`${what}: ${m.removed ? 'merged away' : `${main} to ${inner.mainComponent?.name}`} (${lineOf(r, def).slice(0, 120)})`);
  };
  // An option renamed by hand.
  for (const on of [SMALL_CUR, MED_CUR]) {
    const { nav } = await chain(true); rename('link', 'selection=', 'mode=');
    const m = nav(on), l = linkIn(m); to(l, 'link', 'mode=selected', 'mode=unselected');
    await spared(`Link’s option renamed, ${on}`, m, l, 'nav-item');
  }
  for (const [axis, was, now] of [['size=', 'scale=small', 'scale=medium'], ['selection=', 'mode=selected', 'mode=unselected']]) {
    await chain(true); rename('nav-item', axis, `${was.split('=')[0]}=`);
    const m = pageNav().children.find((c: any) => c.name === 'size=small'), i = below(m).find((n) => n.type === 'INSTANCE' && String((n as any).mainComponent.name).includes(was)) as any; to(i, 'nav-item', was, now);
    await spared(`Nav item’s ${axis} renamed`, m, i, 'page-nav');
  }
  {
    const { nav } = await chain(true); rename('page-nav', 'size=', 'scale=');
    const m = pageNav().children.find((c: any) => c.name === 'scale=small'), i = below(m).find((n) => n.type === 'INSTANCE') as any, at = i.mainComponent.name; to(i, 'nav-item', 'size=small', 'size=medium');
    await runOf(PAGED);
    if (m.removed || i.mainComponent.name === at || !nav) lost.push("Page nav’s own option renamed");
  }
  ok(!lost.length, `renamed by hand/each: with an option of Link, Nav item or Page nav renamed, a switch is neither merged away nor written over: its variant is named, or its whole set waits (${lost.join('; ') || 'all 5'})`);
  // With Overwrite, on a variant the check had listed, while the version saves.
  lost.length = 0;
  for (const [what, set, variant, switchIt] of [
    ['Link', 'link', (m: any) => m.name.includes('selection=selected') && m.name.includes('size=small'), (m: any) => { const i = within(m, 'trailingVisual'); i.swapComponent((shim.root.findAllWithCriteria({ types: ['COMPONENT'] }) as any[]).find((c) => /^icon\//.test(c.name) && c.name !== i.mainComponent.name)); }],
    ['Nav item', 'nav-item', (m: any) => m.name === SMALL, (m: any) => to(linkIn(m), 'link', 'selection=unselected', 'selection=selected')],
    ['Page nav', 'page-nav', (m: any) => m.name === 'size=small', (m: any) => to(below(m).find((n) => n.type === 'INSTANCE'), 'nav-item', 'size=small', 'size=medium')],
  ] as [string, string, (m: any) => boolean, (m: any) => void][]) {
    await chain(true);
    const m = setNamed(set).children.find(variant); red(m);
    if (set === 'link') { const spare = shim.createComponentFromNode(shim.createFrame()); spare.name = 'icon/mine'; page.appendChild(spare); }
    during.onSave = () => switchIt(m);
    const name = m.name, r = await runOf(PAGED, 'overwrite');
    if (m.removed || !lineOf(r, set).includes(name)) lost.push(`${what}: ${m.removed ? 'merged away' : lineOf(r, set)}`);
  }
  ok(!lost.length, `switched while saving/each: with Overwrite, a listed variant of Link, Nav item or Page nav switched once the run began makes its set wait (${lost.join('; ') || 'all 3'})`);
  // Another variant made the default, once an older build had merged the nested set.
  const counts: string[] = [];
  {
    const { nav } = await chain(true);
    setOf().setSharedPluginData('prism3', 'updatesOff', 'designer');
    await runOf(['icon', 'focus-ring', 'link']);
    setOf().setSharedPluginData('prism3', 'updatesOff', '');
    const l = setNamed('link'), i = l.children.findIndex((c: any) => c.name.includes('tone=neutral')); l.children.unshift(...l.children.splice(i, 1));
    to(linkIn(nav(MED)), 'link', 'tone=interactive', 'tone=neutral');
    counts.push(String(rowOf(await send({ type: 'update-check-request', defs: PAGED }, ['update-check']), 'nav-item').handEdited));
  }
  {
    await chain(true);
    pageNav().setSharedPluginData('prism3', 'updatesOff', 'designer');
    await runOf(CHAIN);
    pageNav().setSharedPluginData('prism3', 'updatesOff', '');
    const s = setOf(), i = s.children.findIndex((c: any) => c.name.includes('orientation=vertical') && c.name.includes('state=rest')); s.children.unshift(...s.children.splice(i, 1));
    const calm0 = rowOf(await send({ type: 'update-check-request', defs: PAGED }, ['update-check']), 'page-nav').handEdited;
    const item = below(pageNav().children[0]).find((n) => n.type === 'INSTANCE') as any; item.swapComponent((shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((x) => x.name === 'nav-item').children.find((c: any) => c.name.includes('orientation=vertical') && c.name.includes('state=rest')));
    counts.push(`${calm0} then ${rowOf(await send({ type: 'update-check-request', defs: PAGED }, ['update-check']), 'page-nav').handEdited}`);
  }
  ok(counts.join('; ') === '1; 0 then 1', `default moved/each: with another variant first in Link, or in Nav item, only the switched one reads as edited (${counts.join('; ')})`);
}

console.log('the names a nested component can have had');
/** A file: each set and its variants, and components with no set under `''`. */
type File = Record<string, string[]>;
const pairs = (n: string): [string, string][] => n.split(', ').map((x) => x.split('=') as [string, string]);
/** A variant holding one instance of `name`, over `file`. A set's defaults are its first variant's, as Figma has them. */
const holding = (file: File, set: string, name: string, seen = true): SnapNode => {
  const root: any = { type: 'DOCUMENT', parent: null }, up: any = { type: 'PAGE', name: 'Page', parent: root };
  const sets = Object.entries(file).filter(([s]) => s).map(([s, l]) => { const o: any = { type: 'COMPONENT_SET', name: s, parent: up }; o.children = l.map((n) => ({ type: 'COMPONENT', name: n, parent: o })); return o; });
  const lone = (file[''] ?? []).map((n) => ({ type: 'COMPONENT', name: n, parent: up }));
  root.findAllWithCriteria = () => [...sets, ...lone];
  const main = set ? sets.find((s) => s.name === set).children.find((c: any) => c.name === name) : lone.find((c) => c.name === name);
  const part = { name: 'part', type: 'INSTANCE', overridden: [], mainComponent: { name, defaults: set ? Object.fromEntries(pairs(file[set][0])) : {}, parent: { name: set || 'Page', type: set ? 'COMPONENT_SET' : 'PAGE' } } };
  if (seen) Object.defineProperty(part, 'main', { value: main });
  return { name: 'host', type: 'COMPONENT', children: [part] } as unknown as SnapNode;
};
/** Does a record of `was` read as untouched, now that the instance is of `now`? */
const calm = (before: File, was: [string, string], after: File, now: [string, string]): boolean => {
  const stored = JSON.parse(JSON.stringify(baselineOf(holding(before, ...was)))) as Baseline, snap = holding(after, ...now), b = baselineOf(snap);
  return baselineDiff(withRenamedMains(stored, b, snap), b).changed.length === 0;
};
{
  // THE WHOLE CLASS, over the ledger that ships. Each way Prism3 changes a name, as a file before it and after, and where each
  // earlier name went, typed here. Within one file every pair is a switch. Across the two, only the pairs listed are Prism3's.
  const x = (...axes: [string, string[]][]): string[] => axes.reduce<string[]>((l, [a, vs]) => l.flatMap((n) => vs.map((v) => `${n ? `${n}, ` : ''}${a}=${v}`)), ['']);
  const S: [string, string[]] = ['size', ['medium', 'small']];
  const ST: [string, string[]] = ['state', ['rest', 'hover']], one = (a: string, v: string): [string, string[]] => [a, [v]];
  const WAYS: [string, File, File, (set: string, n: string) => [string, string]][] = [
    ['an option merged, and one gained', { link: x(one('style', 'inline'), one('weight', 'default'), one('surface', 'default'), ['selection', ['unselected', 'selected']], S, ST) }, { link: x(one('style', 'inline'), one('weight', 'default'), one('surface', 'default'), ['tone', ['interactive', 'neutral']], S, ST) }, (s, n) => [s, n.replace(/selection=\w+/, 'tone=interactive')]],
    ['a set renamed, an option merged and three gained', { 'page-nav-item': x(['selection', ['unselected', 'selected']], S) }, { 'nav-item': x(['orientation', ['horizontal', 'vertical']], ['selection', ['unselected', 'selected']], ['expansion', ['none', 'expanded']], ST) }, (_s, n) => ['nav-item', `orientation=horizontal, ${n.replace(/, size=\w+/, '')}, expansion=none, state=rest`]],
    ['an option of three merged', { dialog: x(['size', ['medium', 'small', 'large']], ['placement', ['center', 'end']], one('footer', 'inline'), one('title', 'both')) }, { dialog: x(['placement', ['center', 'end']], one('footer', 'inline'), one('title', 'both')) }, (s, n) => [s, n.replace(/size=\w+, /, '')]],
    ['two sets made one', { 'flush-icon-button-neutral': x(one('shape', 'flush'), one('surface', 'default'), S, ST), 'flush-icon-button': x(one('shape', 'flush'), one('surface', 'default'), S, ST) }, { 'flush-icon-button': x(one('shape', 'flush'), one('surface', 'default'), ['tone', ['neutral', 'primary']], S, ST) }, (s, n) => ['flush-icon-button', n.replace('size=', `tone=${s === 'flush-icon-button' ? 'primary' : 'neutral'}, size=`)]],
    ['an option and a value renamed', { banner: x(['tone', ['info', 'danger']], ['width', ['contained', 'full']]) }, { banner: x(['tone', ['info', 'danger']], ['edge', ['contained', 'full-bleed']]) }, (s, n) => [s, n.replace('width=full', 'edge=full-bleed').replace('width=', 'edge=')]],
    ['a value moved to a new option', { 'checkbox-control': x(one('selection', 'checked'), S, ['state', ['rest', 'hover', 'error']]) }, { 'checkbox-control': x(one('selection', 'checked'), ['status', ['default', 'error']], S, ['state', ['rest', 'hover']]) }, (s, n) => [s, n.endsWith('error') ? n.replace('size=', 'status=error, size=').replace('state=error', 'state=rest') : n.replace('size=', 'status=default, size=')]],
    ['icons renamed', { '': ['icon/eye', 'icon/eye-off', 'icon/check', 'icon/FPO-default-icon'] }, { '': ['icon/show', 'icon/hide', 'icon/check', 'icon/placeholder'] }, (_s, n) => ['', ({ 'icon/eye': 'icon/show', 'icon/eye-off': 'icon/hide', 'icon/FPO-default-icon': 'icon/placeholder' } as Record<string, string>)[n] ?? n]],
  ];
  const lost: string[] = [], held: string[] = [];
  let within = 0, across = 0, tampered = 0;
  const all = (f: File): [string, string][] => Object.entries(f).flatMap(([s, l]) => l.map((n): [string, string] => [s, n]));
  for (const [what, before, after, went] of WAYS) {
    for (const f of [before, after, { ...before, ...after }]) for (const a of all(f)) for (const b of all(f)) if (a.join() !== b.join()) { within++; if (calm(f, a, f, b)) lost.push(`${what}: ${a.join('/')} to ${b.join('/')}`); }
    for (const a of all(before)) for (const b of all(after)) {
      across++;
      const own = went(...a).join() === b.join(), got = calm(before, a, after, b);
      if (got && !own) lost.push(`${what}, after it: ${a.join('/')} to ${b.join('/')}`); else if (!got && own) held.push(`${what}: ${a.join('/')}`);
    }
    // And a set a person worked on: each option renamed, a value renamed, one of their own added, another variant made the default. A
    // record of an older variant, and an instance switched to any other. Untouched, it may wait; switched, it never reads as untouched,
    // but where it stands under the very name Prism3 gives it.
    const axes = [...new Set([before, after].flatMap((f) => all(f)).flatMap(([s, n]) => (s ? pairs(n).map(([a]) => a) : [])))];
    const HANDS: ((n: string) => string)[] = [(n) => n, (n) => `${n}, mine=yes`, ...axes.flatMap((a) => [(n: string) => n.replace(new RegExp(`(^|, )${a}=`), '$1mine='), (n: string) => n.replace(new RegExp(`(^|, )${a}=\\w`), `$1${a}=my`)])];
    for (const [f, now] of [[before, false], [after, true]] as const) for (const hand of HANDS) {
      const g = Object.fromEntries(Object.entries(f).map(([s, l]) => [s, s ? l.map(hand).reverse() : l]));
      for (const a of all(before)) for (const [s, n] of all(f)) {
        const own = now ? went(...a) : a, b: [string, string] = [s, s ? hand(n) : n];
        if (own.join() === [s, n].join() || a.join() === b.join()) continue;
        tampered++;
        if (calm(before, a, g, b)) lost.push(`${what}, by hand: ${a.join('/')} to ${b.join('/')}`);
      }
    }
  }
  ok(within === 1292 && across === 284 && tampered === 5320 && !lost.length, `class/a person’s: over ${WAYS.length} ways a name changes, each of ${within} switches between two components one file holds, each other pair of the ${across} across an update, and each of ${tampered} in a set a person had renamed or reordered, reads as an edit (${lost.length} lost: ${lost.slice(0, 3).join('; ') || 'none'})`);
  ok(!held.length, `class/Prism3's: and every name Prism3 changed itself reads as nobody's (${held.length} held: ${held.slice(0, 3).join('; ') || 'none'})`);
  // What waits though nobody edited it: a set stopped part-way through its update, or not on today's names, and a file that can't be read.
  const [, before, after] = WAYS[0], old: [string, string] = ['link', before.link[4]], went = WAYS[0][3](...old);
  const left: File = { link: before.link.filter((n) => n.includes('selection=unselected')) };
  const blind = holding(after, ...went, false), b = baselineOf(blind), stored = JSON.parse(JSON.stringify(baselineOf(holding(before, ...old)))) as Baseline;
  ok(calm(before, old, after, went) && !calm(before, old, left, ['link', old[1].replace('selection=selected', 'selection=unselected')]) && baselineDiff(withRenamedMains(stored, b, blind), b).changed.length === 1
    && !calm({ link: before.link.map((n) => `${n}, mine=yes`) }, ['link', `${old[1]}, mine=yes`], { link: after.link.map((n) => `${n}, mine=yes`) }, ['link', `${went[1]}, mine=yes`])
    && !calm({ '': ['spinner/x-small'] }, ['', 'spinner/x-small'], { '': ['spinner/2x-small'] }, ['', 'spinner/2x-small']),
    'class/in doubt: a set a run left half merged reads as an edit until its update finishes, and so do an option of somebody’s own on the set, a name in use again and any the file can’t say');
}
{
  // An edit made during a run that stopped, on a Link renamed since the record: what the run writes down has to go on reading as one.
  const { nav } = await chain();
  setOf().setSharedPluginData('prism3', 'updatesOff', 'designer');
  await runOf(['icon', 'focus-ring', 'link']);
  const m = nav(MED), was = readBaseline(m)!;
  const read = async (stored: Baseline): Promise<string> => { const snap = await snapshotMember(m), now = baselineOf(snap); return baselineDiff(withRenamedMains(stored, now, snap), now).changed.join(); };
  const before = await read(was);
  m.setSharedPluginData('prism3', 'memberUpdating', '[]');
  recordLeft(m, await snapshotMember(m), was, { changed: new Set(['link']), added: new Set(), removed: new Set() });
  const kept = await read(readLeft(m)!);
  ok(before === '' && kept === 'link', `left/kept: an edit no hash holds, made as a run stopped, is recorded as one (before "${before}", after "${kept}")`);
  linkIn(m).rotation = 5;
  const turned = await read(was);
  ok(turned === 'link', `turned/kept: and one turned by hand on a file from an older build isn’t read back as untouched ("${turned}")`);
}
{
  // A grid's own fields (#2934) are a person's to change in a variant that merges, and the nested component's in one it nests.
  const at = (type: string, gridColumnCount: number): any => ({ type: 'COMPONENT', name: 'm', children: [{ type, name: 'cards', layoutMode: 'GRID', gridColumnCount, children: [] }] }), snap = { name: 'm', type: 'COMPONENT' } as SnapNode;
  const same = (of: (n: any) => string, type: string): boolean => of(at(type, 2)) === of(at(type, 3)), mark = (n: any): string => faceMark(n, snap);
  ok(!same(mark, 'FRAME') && same(mark, 'INSTANCE') && !same(faceOf, 'FRAME') && !same(faceOf, 'INSTANCE'), `grid/mark: other columns set by hand show in both reads of a variant, and those of a nested component only in the one that isn't kept through the run`);
}
console.log('a size set inside a nested component, on a layer pinned both ways or scaling (#6897)');
{
  // A bar in the nested Link, in a box 100 wide in the small one and 140 in the medium one. Figma lists its width in both, whoever set it.
  const bar = (m: any, pin: string, of: number, width: number, box: Record<string, unknown> = {}): void => {
    linkIn(m).editInside('bar', { width });
    Object.assign(linkIn(m).findAll((n: any) => n.name === 'bar')[0], { constraints: { horizontal: pin, vertical: 'MIN' }, parent: { id: linkIn(m).id, type: 'INSTANCE', width: of, height: 20, ...box } });
  };
  const AUTO = { layoutMode: 'HORIZONTAL' };
  const CASES: [string, string, number, number, string, Record<string, unknown>?][] = [
    ['pinned, only followed', 'STRETCH', 90, 130, 'merges'], ['scaling, only followed', 'SCALE', 90, 126, 'merges'],
    ['pinned, set on the one that goes', 'STRETCH', 60, 130, 'waits'], ['scaling, set on the one that goes', 'SCALE', 60, 126, 'waits'],
    ['pinned, set on the one that stays', 'STRETCH', 90, 60, 'waits'], ['pinned, set on both to one width', 'STRETCH', 60, 60, 'waits'],
    ['pinned in auto layout, one width', 'STRETCH', 60, 60, 'merges', AUTO], ['pinned in auto layout, two', 'STRETCH', 90, 130, 'waits', AUTO],
  ];
  const wrong: string[] = [];
  for (const [what, pin, mine, theirs, want, box] of CASES) {
    const { nav } = await chain();
    await runOf(['icon', 'focus-ring', 'link']);
    const small = nav(SMALL);
    bar(small, pin, 100, mine, box); bar(nav(MED), pin, 140, theirs, box);
    const r = await runOf(['nav-item']), got = small.removed ? 'merges' : row(r).includes(SMALL) && lineOf(r, 'nav-item').startsWith('nav-item: not updated.') && lineOf(r, 'nav-item').includes(SMALL) ? 'waits' : 'not named';
    if (got !== want) wrong.push(`${what}: ${got}`);
  }
  ok(CASES.length === 8 && !wrong.length, `pinned size/each: a size somebody set makes the set wait, with the variant named, and one that only followed what holds it lets it merge (${wrong.join('; ') || 'all'})`);

  // Beside its own component, 200 wide, whose bar is 180: what is listed is an edit only where it isn't what the component gives it.
  const read = async (pin: string, of: number, size: Record<string, unknown>): Promise<string> => {
    const layer = (id: string, up: any, set: Record<string, unknown>): any => ({ id, type: 'RECTANGLE', name: 'bar', width: 180, height: 4, constraints: { horizontal: pin, vertical: 'MIN' }, parent: up, ...set });
    const main: any = { id: '9:1', type: 'COMPONENT', name: 'size=small', width: 200, height: 20 }, n: any = { id: '2:1', type: 'INSTANCE', name: 'link', width: of, height: 20, getMainComponentAsync: async () => main, overrides: [{ id: 'I2:1;9:2', overriddenFields: ['width'] }] };
    const own = layer('9:2', main, {}), at = layer('I2:1;9:2', n, size);
    main.findAll = (f: any) => [own].filter(f); n.findAll = (f: any) => [at].filter(f);
    return [...setInsides(await snapshotMember({ name: 'm', type: 'COMPONENT', id: '1:1', children: [n] }))].map(([k, v]) => `${k}=${v}`).join();
  };
  const got = await Promise.all([read('STRETCH', 300, { width: 280 }), read('SCALE', 300, { width: 270 }), read('STRETCH', 300, { width: 100, layoutSizingHorizontal: 'FILL' }), read('STRETCH', 300, { width: 180 }), read('SCALE', 300, { width: 180 }), read('STRETCH', 300, { width: undefined })]);
  ok(got.join('|') === '||' + '|link › bar: width=["STRETCH",-120]|link › bar: width=["SCALE",0.6]|link › bar: width=unread', `pinned size/its component’s: one that follows in a wider instance, or fills, is no edit; one that kept the old width is; and one Figma won’t say is never taken for untouched (${got.join('|')})`);
}
console.log('held back, through the check Studio makes before it writes (#6824)');
{
  // Studio checks every set, a person or a refusal holds one back, and Studio checks the rest again before it writes (`seenOf`). A set that reads
  // otherwise there is left, and what counts on it waits, so nothing that only comes from which sets were asked about may move it.
  const same = (defs: string[], first: any, again: any): boolean => { const was = seenOf(defs, first.sets, again.sets); return again.sets.every((x: any) => was[x.def]?.[0] === x.hash); };
  const AGAIN = 'orientation=horizontal, selection=unselected, expansion=none, state=rest', check = (defs: string[]): Promise<any> => send({ type: 'update-check-request', defs }, ['update-check']);
  const HELD: [string, string, (nav: (n: string) => any) => void, string][] = [
    ['one another waits for, over an edit', 'nav-item', (nav) => red(nav(SMALL)), "isn’t part of this update"],
    ['one nobody edited', 'nav-item', () => undefined, "isn’t part of this update"],
    ['Icon', 'icon', () => undefined, 'icon/placeholder'],
    ['Icon, with the nav item waiting', 'icon', (nav) => red(nav(SMALL)), 'icon/placeholder'],
    ['one refused, over a property added', 'nav-item', () => { for (const m of setOf().children) m.name += ', mine=Default'; }, "isn’t part of this update"],
    ['one refused, over a property renamed', 'nav-item', () => { for (const m of setOf().children) m.name = m.name.replace('size=', 'scale='); }, "isn’t part of this update"],
    ['one refused, a variant there twice', 'nav-item', () => { const c = shim.createComponentFromNode(shim.createFrame()); c.name = MED; setOf().appendChild(c); }, "isn’t part of this update"],
    ['one Prism3 turned off', 'nav-item', () => setOf().setSharedPluginData('prism3', 'updatesOff', 'auto'), 'Turn them back on'],
    ['one with a deprecated variant the plan builds again', 'nav-item', (nav) => { const m = nav(MED_CUR); m.name = AGAIN.replace('unselected', 'selected'); m.description = `${DEPRECATED_MARK} Prism3 no longer builds this variant.`; }, "isn’t part of this update"],
  ];
  const wrong: string[] = [];
  for (const [what, back, make, why] of HELD) {
    const { nav, links } = await chain(); make(nav);
    const first = await check(CHAIN), rest = CHAIN.filter((d) => d !== back), again = await check(rest);
    const holds = same(rest, first, again), moved = again.sets.filter((x: any) => x.hash !== rowOf(first, x.def)?.hash).map((x: any) => x.def);
    const res = await send({ type: 'update-sets', defs: rest, previewHash: again.previewHash, handEdits: 'keep', seen: seenOf(rest, first.sets, again.sets) }, ['component-update-result']), line = lineOf(res, 'link');
    const waits = links.every((m) => !m.removed) && line.includes('not updated') && line.includes(why);
    const went = [...(back === 'icon' ? [] : ['icon: 1 updated in place']), 'focus-ring: already up to date'].every((x) => res.lines.some((l: string) => l.startsWith(x)));
    if (!holds || !went || !waits) wrong.push(`${what}: ${holds ? 'goes on' : `stops over ${moved.join()}`} [${line}] ${res.headline}`);
  }
  ok(HELD.length === 9 && !wrong.length, `held back/each: with one set held back for each of ${HELD.length} reasons, the rest read as they did, the run goes on, and Link waits where it must (${wrong.join('; ') || 'all'})`);
  // The other direction: what really changed between the two checks still shows.
  const REAL: [string, string[], (nav: (n: string) => any, links: any[]) => void][] = [
    ['the nav item edited', CHAIN, (nav) => red(nav(SMALL))],
    ['the Link in one switched', CHAIN, (nav) => { const l = linkIn(nav(MED)); l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=unselected', 'selection=selected'))); }],
    ['a Link variant that merges edited', ['icon', 'focus-ring', 'link'], (_nav, links) => red(below(links[0]).find((n) => n.type === 'TEXT'))],
    ['one moved out', ['icon', 'focus-ring', 'link'], (nav) => { const m = nav(SMALL_CUR); page.appendChild(m); m.name = 'my nav item'; }],
    ["the nav item’s updates turned off by somebody", ['icon', 'focus-ring', 'link'], () => setOf().setSharedPluginData('prism3', 'updatesOff', 'designer')],
  ];
  const missed: string[] = [];
  for (const [what, defs, change] of REAL) {
    const { nav, links } = await chain(), first = await check(CHAIN); change(nav, links);
    const again = await check(defs);
    if (same(defs, first, again)) missed.push(what);
  }
  ok(REAL.length === 5 && !missed.length, `held back/real: each of ${REAL.length} real changes between the two checks still reads as one (${missed.join('; ') || 'all'})`);
}
done();
