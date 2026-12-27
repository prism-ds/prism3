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
 *   · `withRenamedMains` answering the record → `older build/untouched`, `rename/…`, `class/…`;
 *   · a merged option's other values left out (`gone`) → `older build/untouched`; an option the set gained left in → the same;
 *   · `waitingAround` empty → `waits/…`, `alone/link`; read off the run's own sets alone → `alone/link`;
 *   · not asked again at the merge → `during/waits`; Overwrite not counted → `overwrite/both`; the sets around the one around left out → `inwards/link`;
 *   · where Prism3 would have put a name not asked (`landsOn`) → `switched/…`, `renamed by hand/each`, `default moved/each`, `class/…`; the older name still in the file no bar (`stillThere`) → `class/a person's`;
 *   · a listed variant not compared whole (`changedSince` in `ownSince`) → `switched while saving/each`;
 *   · the sets around read only for an edit a hash holds, or not when overwritten (`around`) → `during/each`; `readUpdatesOff` dropped → `updates off/free`;
 *   · an earlier name taken for a person's edit (`recordLeft`) → `left/kept`; `turned` dropped → `turned/kept`.
 */
import { ok, SMALL, SMALL_CUR, MED, below, page, screens, chain, place, CHAIN, runOf, red, row, setOf, state, wrote, note, during, clean, send, done, shim } from './merged-edits-world';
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
    setOf().setSharedPluginData('prism3', 'updatesOff', 'designer');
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
  ok(was.includes('size=small') && items() === was && shows() === AS_BUILT && links.every((m) => !m.removed) && ['link', 'nav-item'].every((d) => lineOf(r, d).includes('variants that page-nav still uses')),
    `three deep/waits: a page nav edited by hand holds the nav items it nests, and their Link (${lineOf(r, 'link').slice(0, 90)})`);
  const over = await runOf(PAGED, 'overwrite');
  ok(wrote(over.res) && links.every((m) => m.removed) && nav(SMALL) === undefined && pages().children.length === 1, `three deep/overwrite: and Overwrite lets all three go (${over.res?.headline})`);
}
for (const by of ['designer', 'auto']) {
  const { nav, links } = await chain();
  red(nav(SMALL_CUR));
  setOf().setSharedPluginData('prism3', 'updatesOff', by);
  const r = await runOf(CHAIN);
  ok(links.every((m) => m.removed) && rowOf(r.check, 'link').rebuilds === undefined, `updates off/free: a nav item set whose updates are off (${by}) doesn't hold Link (${lineOf(r, 'link')})`);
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
    await spared(`Link's option renamed, ${on}`, m, l, 'nav-item');
  }
  for (const [axis, was, now] of [['size=', 'scale=small', 'scale=medium'], ['selection=', 'mode=selected', 'mode=unselected']]) {
    await chain(true); rename('nav-item', axis, `${was.split('=')[0]}=`);
    const m = pageNav().children.find((c: any) => c.name === 'size=small'), i = below(m).find((n) => n.type === 'INSTANCE' && String((n as any).mainComponent.name).includes(was)) as any; to(i, 'nav-item', was, now);
    await spared(`Nav item's ${axis} renamed`, m, i, 'page-nav');
  }
  {
    const { nav } = await chain(true); rename('page-nav', 'size=', 'scale=');
    const m = pageNav().children.find((c: any) => c.name === 'scale=small'), i = below(m).find((n) => n.type === 'INSTANCE') as any, at = i.mainComponent.name; to(i, 'nav-item', 'size=small', 'size=medium');
    await runOf(PAGED);
    if (m.removed || i.mainComponent.name === at || !nav) lost.push("Page nav's own option renamed");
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
  ok(within === 1292 && across === 284 && tampered === 5320 && !lost.length, `class/a person's: over ${WAYS.length} ways a name changes, each of ${within} switches between two components one file holds, each other pair of the ${across} across an update, and each of ${tampered} in a set a person had renamed or reordered, reads as an edit (${lost.length} lost: ${lost.slice(0, 3).join('; ') || 'none'})`);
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
  ok(turned === 'link', `turned/kept: and one turned by hand on a file from an older build isn't read back as untouched ("${turned}")`);
}
done();
