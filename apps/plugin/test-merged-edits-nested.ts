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
 *   · `withRenamedMains` answering the record → `older build/untouched`, `rename/…`, `class/…`; accepting any former name, hash or not → `older build/edited`, `class/…`;
 *   · a merged option's other values left out (`gone`) → `older build/untouched`; an option the set gained left in → the same;
 *   · `waitingAround` empty → `waits/…`, `alone/link`; read off the run's own sets alone → `alone/link`;
 *   · not asked again at the merge → `during/waits`; Overwrite not counted → `overwrite/both`; the sets around the one around left out → `inwards/link`;
 *   · an option that merges taken for one gained since, or an earlier name accepted while the file holds it (`stillThere`) → `switched/…`, `class/a person's`;
 *   · the sets around read only for an edit a hash holds, or not when overwritten (`around`) → `during/each`; `readUpdatesOff` dropped → `updates off/free`;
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
const calm = (before: File, was: [string, string], after: File, now: [string, string], ledger?: ComponentRename[]): boolean => {
  const stored = JSON.parse(JSON.stringify(baselineOf(holding(before, ...was)))) as Baseline, snap = holding(after, ...now), b = baselineOf(snap);
  return baselineDiff(withRenamedMains(stored, b, snap, ledger), b).changed.length === 0;
};
{
  // THE WHOLE CLASS, over the ledger that ships. Each way Prism3 changes a name, as a file before it and after, and where each
  // earlier name went, typed here. Within one file every pair is a switch. Across the two, only the pairs listed are Prism3's.
  const x = (...axes: [string, string[]][]): string[] => axes.reduce<string[]>((l, [a, vs]) => l.flatMap((n) => vs.map((v) => `${n ? `${n}, ` : ''}${a}=${v}`)), ['']);
  const S: [string, string[]] = ['size', ['medium', 'small']];
  const WAYS: [string, File, File, (set: string, n: string) => [string, string]][] = [
    ['an option merged, and one gained', { link: x(['selection', ['unselected', 'selected']], S, ['state', ['rest', 'hover']]) }, { link: x(['tone', ['interactive', 'neutral']], S, ['state', ['rest', 'hover']]) }, (s, n) => [s, n.replace(/selection=\w+/, 'tone=interactive')]],
    ['a set renamed, an option merged and two gained', { 'page-nav-item': x(['selection', ['unselected', 'selected']], S) }, { 'nav-item': x(['orientation', ['horizontal', 'vertical']], ['selection', ['unselected', 'selected']], ['expansion', ['none', 'expanded']]) }, (_s, n) => ['nav-item', `orientation=horizontal, ${n.replace(/, size=\w+/, '')}, expansion=none`]],
    ['an option of three merged', { dialog: x(['size', ['medium', 'small', 'large']], ['scroll', ['none', 'body']]) }, { dialog: x(['scroll', ['none', 'body']]) }, (s, n) => [s, n.replace(/size=\w+, /, '')]],
    ['two sets made one', { 'flush-icon-button-neutral': x(S), 'flush-icon-button': x(S) }, { 'flush-icon-button': x(['tone', ['neutral', 'primary']], S) }, (s, n) => ['flush-icon-button', `tone=${s === 'flush-icon-button' ? 'primary' : 'neutral'}, ${n}`]],
    ['an option and a value renamed', { banner: x(['width', ['inset', 'full']], S) }, { banner: x(['edge', ['inset', 'full-bleed']], S) }, (s, n) => [s, n.replace('width=full', 'edge=full-bleed').replace('width=', 'edge=')]],
    ['a value moved to a new option', { 'checkbox-control': x(['state', ['rest', 'hover', 'error']], S) }, { 'checkbox-control': x(['state', ['rest', 'hover']], ['status', ['default', 'error']], S) }, (s, n) => [s, n.replace(/state=(\w+)/, (_m, v) => (v === 'error' ? 'state=rest, status=error' : `state=${v}, status=default`))]],
    ['icons renamed', { '': ['icon/eye', 'icon/eye-off', 'icon/check', 'icon/FPO-default-icon'] }, { '': ['icon/show', 'icon/hide', 'icon/check', 'icon/placeholder'] }, (_s, n) => ['', ({ 'icon/eye': 'icon/show', 'icon/eye-off': 'icon/hide', 'icon/FPO-default-icon': 'icon/placeholder' } as Record<string, string>)[n] ?? n]],
  ];
  const lost: string[] = [], held: string[] = [];
  let within = 0, across = 0;
  const all = (f: File): [string, string][] => Object.entries(f).flatMap(([s, l]) => l.map((n): [string, string] => [s, n]));
  for (const [what, before, after, went] of WAYS) {
    for (const f of [before, after, { ...before, ...after }]) for (const a of all(f)) for (const b of all(f)) if (a.join() !== b.join()) { within++; if (calm(f, a, f, b)) lost.push(`${what}: ${a.join('/')} to ${b.join('/')}`); }
    for (const a of all(before)) for (const b of all(after)) {
      across++;
      const own = went(...a).join() === b.join(), got = calm(before, a, after, b);
      if (got && !own) lost.push(`${what}, after it: ${a.join('/')} to ${b.join('/')}`); else if (!got && own) held.push(`${what}: ${a.join('/')}`);
    }
  }
  ok(within === 670 && across === 204 && !lost.length, `class/a person's: over ${WAYS.length} ways a name changes, each of ${within} switches between two components one file holds, and each other pair of the ${across} across an update, reads as an edit (${lost.length} lost: ${lost.slice(0, 3).join('; ') || 'none'})`);
  ok(!held.length, `class/Prism3's: and every name Prism3 changed itself reads as nobody's (${held.length} held: ${held.slice(0, 3).join('; ') || 'none'})`);
  // A run stopped once Link had merged, before the option was taken off: with the older variants gone, it was the merge.
  const [, before] = WAYS[0], left: File = { link: before.link.filter((n) => n.includes('selection=unselected')) }, cur = 'selection=selected, size=small, state=rest', plain = cur.replace('selected', 'unselected');
  ok(calm(before, ['link', cur], left, ['link', plain]) && !calm(before, ['link', cur], { link: [...left.link, 'selection=selected, size=medium, state=hover'] }, ['link', plain]) && !calm(before, ['link', cur], left, ['link', plain.replace('small', 'medium')]),
    'class/stopped: a merge a run stopped after is no edit, and with one older variant still there, or another size, it is');
  // Several updates since, over a ledger of its own, and a file that can't be read.
  const L = [{ def: 'badge', kind: 'value', axis: 'size', from: 'sm', to: 'small', issue: 1 }, { def: 'badge', kind: 'value', axis: 'size', from: 'small', to: 's', issue: 1 }, { def: 'badge', kind: 'axis', from: 'look', to: 'style', issue: 1 }] as ComponentRename[];
  const old: File = { badge: ['look=round, size=sm'] }, now: File = { badge: ['style=round, size=s', 'style=round, size=m'] };
  const blind = holding(now, 'badge', 'style=round, size=s', false);
  const b = baselineOf(blind), stored = JSON.parse(JSON.stringify(baselineOf(holding(old, 'badge', old.badge[0])))) as Baseline;
  ok(calm(old, ['badge', old.badge[0]], now, ['badge', now.badge[0]], L) && !calm(old, ['badge', old.badge[0]], now, ['badge', now.badge[1]], L) && baselineDiff(withRenamedMains(stored, b, blind, L), b).changed.length === 1,
    'class/several: a name changed three times since is read back, another size beside it is an edit, and so is any where the file can’t say');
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
