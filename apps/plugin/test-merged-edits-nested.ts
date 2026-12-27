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
 *   · `withRenamedMains` answering the record → `older build/untouched`, `rename/…`, `named/…`; accepting any former name, hash or not → `older build/edited`, `named/…`;
 *   · a merged option's other values left out (`gone`) → `older build/untouched`; an option the set gained left in → the same;
 *   · `waitingAround` empty → `waits/…`, `alone/link`; read off the run's own sets alone → `alone/link`;
 *   · not asked again at the merge → `during/waits`; Overwrite not counted → `overwrite/both`; the sets around the one around left out → `inwards/link`;
 *   · an earlier name taken for a person's edit (`recordLeft`) → `left/kept`; `turned` dropped → `turned/kept`.
 */
import { ok, SMALL, SMALL_CUR, MED, below, page, screens, chain, place, CHAIN, runOf, red, row, setOf, state, wrote, note, during, clean, send, done, shim } from './merged-edits-world';
import type { ComponentRename } from '@prism3/engine';
import { baselineDiff, baselineOf, readBaseline, readLeft, recordLeft, snapshotMember, withRenamedMains, type Baseline, type SnapNode } from './src/member-baseline';
import { waitingAround } from './src/update-plan';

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
  ok(links.every((m) => !m.removed) && said.includes("This set won't update as it is. It merges away variants that nav-item still uses") && lineOf(r, 'link').startsWith('link: not updated. It merges away variants that nav-item still uses'),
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
  ok(edited ? shows() === AS_BUILT && row(r, 'link').includes('nav-item') : links.every((m) => m.removed),
    `alone/${edited ? 'link: a nav item set that would wait holds Link back though the run leaves it out' : 'free: with nothing edited in it, Link updates'} (${lineOf(r, 'link')})`);
}
{
  // Edited while the version saves: the check found nothing, and Link is about to merge.
  const { nav, links } = await chain();
  during.onSave = () => red(nav(SMALL_CUR));
  const r = await runOf(CHAIN);
  ok(shows() === AS_BUILT && links.every((m) => !m.removed) && rowOf(r.check, 'link').rebuilds === undefined && lineOf(r, 'link').includes('nav-item'), `during/waits: a nav item edited once the run began holds both back (${lineOf(r, 'link')})`);
}
{
  // Three deep: a page nav that waits holds the nav items, and they hold Link. Read as the update reads it.
  const { nav } = await chain();
  const stamp = nav(MED).getSharedPluginData('prism3', 'memberStamp');
  const member = (size: string): any => { const c = shim.createComponentFromNode(shim.createFrame()); c.name = `size=${size}`; c.setSharedPluginData('prism3', 'memberStamp', stamp); const i = shim.createFrame(); Object.assign(i, { type: 'INSTANCE', name: 'item1', mainComponent: nav(`selection=selected, size=${size}`) }); c.appendChild(i); return c; };
  const outer = { type: 'COMPONENT_SET', name: 'page-nav', children: [member('medium'), member('small')], getSharedPluginData: () => '' };
  const root = { findAllWithCriteria: () => [...page.children.filter((n) => n.type === 'COMPONENT_SET'), outer] } as any;
  const held = await waitingAround(root, new Map([['nav-item', false], ['page-nav', true]])), none = await waitingAround(root, new Map([['nav-item', false], ['page-nav', false]]));
  ok(held.get('nav-item')?.join() === 'page-nav' && held.get('link')?.join() === 'page-nav' && none.size === 0, `inwards/link: a page nav that waits holds the nav items, and Link that they nest (${JSON.stringify([...held])}, ${none.size})`);
}

console.log('a file an older build updated');
{
  // It merged Link while the nav items stayed. Their updates off, this one does the same.
  const old = async (): Promise<(n: string) => any> => {
    const { nav, links } = await chain();
    setOf().setSharedPluginData('prism3', 'updatesOff', JSON.stringify({ by: 'you', at: '2026-12-27' }));
    await runOf(['icon', 'focus-ring', 'link']);
    setOf().setSharedPluginData('prism3', 'updatesOff', '');
    if (!links.every((m) => m.removed) || shows().includes('selection=selected;')) throw new Error(`premise: ${shows()}`);
    return nav;
  };
  const nav0 = await old(), r0 = await runOf(CHAIN);
  ok(rowOf(r0.check, 'nav-item').handEdited === 0 && nav0(MED) === undefined && clean(), `older build/untouched: four nav items whose Link was renamed or merged under them read as nobody's edit, and the set updates (${rowOf(r0.check, 'nav-item').handEdited}, ${lineOf(r0, 'nav-item')})`);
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

console.log('the names a nested component can have had');
{
  const at = (set: string | null, name: string, defaults: Record<string, unknown> = {}): SnapNode => ({ name: 'host', type: 'COMPONENT', children: [{ name: 'part', type: 'INSTANCE', overridden: [], mainComponent: { name, defaults, parent: set === null ? { name: 'Page', type: 'PAGE' } : { name: set, type: 'COMPONENT_SET' } } }] }) as unknown as SnapNode;
  const issue = 1, L = [
    { def: 'badge', kind: 'value', axis: 'size', from: 'sm', to: 'small', issue }, { def: 'badge', kind: 'value', axis: 'size', from: 'small', to: 's', issue }, { def: 'badge', kind: 'axis', from: 'look', to: 'style', issue },
    { def: 'heading', kind: 'def', to: 'title', issue }, { def: 'title', kind: 'merge', axis: 'wrap', into: 'off', gone: ['on'], issue },
    { def: 'control', kind: 'move', axis: 'state', from: 'error', to: { state: 'rest', status: 'error' }, issue },
    { def: 'icon', kind: 'value', axis: 'name', from: 'eye', to: 'show', issue }, { def: 'spinner', kind: 'value', axis: 'size', from: 'x-small', to: '2x-small', reused: { was: 16, now: 18 }, issue },
    { def: 'flush-neutral', kind: 'def', to: 'flush', issue }, { def: 'flush', kind: 'combine', axis: 'tone', own: 'primary', aside: 'flush-primary', left: [], issue },
  ] as ComponentRename[];
  type Case = [string, [string | null, string], [string | null, string, Record<string, unknown>?], boolean];
  const CASES: Case[] = [
    ['two renames since', ['badge', 'look=round, size=sm'], ['badge', 'style=round, size=s'], true],
    ['an option gained, on its default', ['badge', 'style=round'], ['badge', 'style=round, tone=info', { tone: 'info' }], true],
    ['an option gained, on another value', ['badge', 'style=round'], ['badge', 'style=round, tone=info', { tone: 'neutral' }], false],
    ['a set renamed, and a merged option', ['heading', 'level=1, wrap=on'], ['title', 'level=1'], true],
    ['the merged option, and a swap', ['heading', 'level=2, wrap=on'], ['title', 'level=1'], false],
    ['a value moved to another option', ['control', 'state=error, size=m'], ['control', 'state=rest, status=error, size=m'], true],
    ['a component with no set', [null, 'icon/eye'], [null, 'icon/show'], true],
    ['a swap to another icon', [null, 'icon/hide'], [null, 'icon/show'], false],
    ['a name in use again', [null, 'spinner/x-small'], [null, 'spinner/2x-small'], false],
    ['two sets made one: the renamed one', ['flush-neutral', 'size=m'], ['flush', 'tone=neutral, size=m', { tone: 'neutral' }], true],
    ['two sets made one: the one that held the name', ['flush', 'size=m'], ['flush', 'tone=primary, size=m', { tone: 'neutral' }], true],
    ['and a swap from one to the other', ['flush', 'size=m'], ['flush', 'tone=neutral, size=m', { tone: 'neutral' }], false],
  ];
  const wrong = CASES.filter(([, was, now, same]) => {
    const snap = at(...now), b = baselineOf(snap), stored = JSON.parse(JSON.stringify(baselineOf(at(...was)))) as Baseline;
    return !baselineDiff(stored, b).changed.length || (baselineDiff(withRenamedMains(stored, b, snap, L), b).changed.length === 0) !== same;
  }).map(([n]) => n);
  ok(CASES.length === 12 && !wrong.length, `named/each: of ${CASES.length} earlier names, those the ledger explains are no edit, and a swap beside one is (wrong: ${wrong.join('; ') || 'none'})`);
}
{
  // An edit made during a run that stopped, on a Link renamed since the record: what the run writes down has to go on reading as one.
  const { nav } = await chain();
  setOf().setSharedPluginData('prism3', 'updatesOff', JSON.stringify({ by: 'you', at: '2026-12-27' }));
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
  ok(turned === 'link', `turned/kept: and one turned by hand on a file from an older build isn't read back as untouched ("${turned}")`);
}
done();
