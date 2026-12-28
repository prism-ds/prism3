/**
 * #6824 — ONE SET THAT CAN'T BE UPDATED WAITS BY ITSELF, THROUGH THE REAL `main.ts` AND STUDIO'S OWN RULES. Seen in a real file: a
 * variant property somebody added to the nav item set stopped the update of three sets that have nothing to do with it, and the run
 * said a set had changed since the check when none had.
 *
 *   npx tsx apps/plugin/test-update-waits.ts
 *
 * THE WORLD: icon, focus ring, Link and nav item as an earlier Prism3 built them (`merged-edits-world.ts`). Each run is the panel's:
 * the check of every due set, the check again of the ones it can update, then the write, held to what the person was shown (`seenOf`).
 *
 * INDEPENDENCE (docs/34): what a person does, and the words that must follow, are typed here; what is read is the document and what
 * `main.ts` posted.
 *
 * Mutations this fails by name:
 *   · why a set waits back in its hash (`by`, `previewUpdate`) → `waits/…`, `held back/each`;
 *   · a set under an earlier name read by which sets are in the run (`renames`) → `earlier name/held back`; counted as there while its own
 *     update can't run (`addedThisRun`) → `earlier name/its set can't update`;
 *   · the write not held to the check (`more` empty) → `changed/each`, `changed after the second check/each`; a change stopping the whole run → the same;
 *   · the set's place not compared (`drawnOf`) → `changed/each`; what a merge changes beside its set out of the hash (`frees`) → `changed/updates turned off`;
 *   · what a changed set would add counted as there (`changed` not given to the check) → `changed/what it adds`;
 *   · a change to the file itself let through (`fileHashOf`) → `changed/the file`;
 *   · the sets the check couldn't read not sent with them (`blockedOut`) → `waits/one the check can't read`;
 *   · a set that waits ending the run (`completed`) → `waits/…`; the blocked sets not sent → `waits/…`.
 */
import { ok, MED, SMALL, below, page, pages, chain, CHAIN, send, setOf, shim, red, done, note } from './merged-edits-world';
import { seenOf, blockedOut, blockedReason } from '../studio/src/state/update-file';

const linkSet = (): any => (shim.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as any[]).find((n) => n.name === 'link');
const linkIn = (m: any): any => below(m).find((n) => n.name === 'link');
const nav = (n = MED): any => setOf().children.find((m: any) => String(m.name).startsWith(n));
const each = (f: (m: any) => void): void => { setOf().children.forEach(f); };
const addProperty = (): void => each((m) => { m.name += ', mine=Default'; });
const switchLink = (): void => { const l = linkIn(nav()); l.swapComponent(linkSet().children.find((x: any) => x.name === String(l.mainComponent.name).replace('selection=unselected', 'selection=selected'))); };
/** What Figma's Duplicate leaves: the variant's marks, copied, on a new one. */
const duplicate = (name: string): void => {
  const from = setOf().children[0], c: any = shim.createComponentFromNode(shim.createFrame());
  c.name = name;
  for (const k of ['memberStamp', 'memberAsBuilt']) c.setSharedPluginData('prism3', k, from.getSharedPluginData('prism3', k));
  setOf().appendChild(c);
};
const unreadable = (): void => { Object.defineProperty(setOf(), 'componentPropertyDefinitions', { configurable: true, get: () => { throw new Error('Component set for node has existing errors'); } }); };

type Row = { def: string; hash: string; blocked: boolean; reasons?: string[]; rebuilds?: string };
type Run = { rows: Row[]; go: string[]; again: any; res: any; lines: string[]; ids: string[] };
/** One press of Update file. `between` and `last`: what somebody does after the check, and after the check again. `out`: rows held back. */
const press = async (o: { between?: () => void; last?: () => void; out?: string[]; defs?: string[]; exact?: boolean } = {}): Promise<Run> => {
  const c = await send({ type: 'update-check-request', defs: o.defs ?? CHAIN }, ['update-check']);
  const rows = c.sets as Row[], go = rows.filter((s) => !s.blocked && !o.out?.includes(s.def)).map((s) => s.def);
  o.between?.();
  const again = o.exact ? c : await send({ type: 'update-check-request', defs: go }, ['update-check']);
  o.last?.();
  const res = await send({ type: 'update-sets', defs: go, previewHash: again.previewHash, handEdits: 'keep', seen: seenOf(go, rows as never, again.sets), blocked: blockedOut(go, rows as never, (c.refused ?? []).map((x: any) => x.def)) }, ['component-update-result']);
  return { rows, go, again, res, lines: res?.lines ?? [], ids: setOf()?.children.map((m: any) => m.id) ?? [] };
};
const lineOf = (r: Run, def: string): string => String(r.lines.find((l) => l.startsWith(`${def}: `)) ?? '');
const rowOf = (r: Run, def: string): Row | undefined => r.rows.find((s) => s.def === def);
const iconDone = (r: Run): boolean => /^icon: 1 updated in place, \d+ added/.test(lineOf(r, 'icon'));
const linkLeft = (): boolean => linkSet().children.length === 4;
const CHANGED = 'It changed in the file since the check';
const saysChanged = (r: Run): string[] => ['icon', 'focus-ring', 'link', 'nav-item'].filter((d) => lineOf(r, d).includes(CHANGED));
/** What is on the set that a person could have put there, and what each nested Link shows. */
const look = (): string => JSON.stringify(setOf().children.map((m: any) => [m.id, m.name, m.fills, linkIn(m)?.mainComponent?.id]));

console.log('A set that can’t be updated waits by itself (#6824)');
/* ── WHAT PEOPLE DO TO A SET. `row`: the words on nav item's row; none, and the set is updated as it is. ── */
const EDITS: [what: string, () => void, row: string | null][] = [
  ['a variant property added', addProperty, 'It has a variant property named "mine" that Prism3 didn’t make, and an update would remove it.'],
  ['the property added, and a nested Link switched', () => { switchLink(); addProperty(); }, 'It has a variant property named "mine" that Prism3 didn’t make'],
  ['a property that goes away renamed', () => each((m) => { m.name = m.name.replace('size=', 'scale='); }), 'It has a variant property named "scale" that Prism3 didn’t make'],
  ['a property that stays renamed', () => each((m) => { m.name = m.name.replace('selection=', 'chosen='); }), 'It has a variant property named "chosen", and Prism3’s own "selection" is missing.'],
  ['a value added', () => duplicate('selection=unselected, size=mine'), 'Its properties change, and 1 variant not built by Prism3 would be left behind.'],
  ['a variant duplicated', () => duplicate(MED), `2 variants share one name, ${MED}.`],
  ['a variant with a broken name', () => { setOf().children[1].name = 'Variant 2'; unreadable(); }, 'Figma can’t read its properties.'],
  ['a variant missing a property', () => { setOf().children[1].name = 'selection=unselected'; unreadable(); }, 'Its variants don’t all have the same properties.'],
  ['the properties reordered', () => each((m) => { m.name = m.name.split(', ').reverse().join(', '); }), null],
  ['the set in a locked frame', () => { const f = shim.createFrame(); f.name = 'mine'; f.locked = true; page.appendChild(f); const s = setOf(); f.appendChild(s); s.locked = true; }, null],
];
const setAnywhere = (): any => below(page as any).find((n) => n.type === 'COMPONENT_SET' && n.name === 'nav-item');
for (const [what, edit, words] of EDITS) {
  await chain();
  const set = setOf();
  edit();
  const was = words && look(), r = await press(), row = rowOf(r, 'nav-item');
  if (!words) { ok(r.res?.completed === true && !row?.blocked && iconDone(r) && setAnywhere()?.children.length === 48 && !saysChanged(r).length, `fine/${what}: nothing waits, and the set is updated (${r.res?.headline}; ${setAnywhere()?.children.length} variants)`); continue; }
  const said = blockedReason(row?.reasons);
  ok(!!row?.blocked && said.includes(words) && iconDone(r) && look() === was && setOf() === set && linkLeft() && lineOf(r, 'link').includes("nav-item can't be updated as it is") && r.res.completed === true && !saysChanged(r).length,
    `waits/${what}: nav item waits as it is, its row says "${said}", Link waits for it, and icon is updated (${r.res?.headline}; link: ${lineOf(r, 'link').slice(0, 120)}; completed ${r.res?.completed})`);
}
{
  await chain();
  const l = linkIn(nav());
  switchLink();
  const was = l.mainComponent.id, r = await press();
  ok(!rowOf(r, 'nav-item')?.blocked && iconDone(r) && linkLeft() && l.mainComponent.id === was && r.res.completed === true && !saysChanged(r).length, `fine/a nested Link switched: alone it stops nothing, and the switch is kept (${r.res?.headline})`);
}
/* ── ONE THE CHECK COULDN'T READ IS UNDER CAN'T UPDATE TOO, AND NOBODY CAN UPDATE BOTH TOGETHER ── */
{
  await chain();
  Object.defineProperty(setOf(), 'description', { configurable: true, get: () => { throw new Error('in get_description: not now'); } });
  const r = await press(), line = lineOf(r, 'link');
  ok(!rowOf(r, 'nav-item') && iconDone(r) && linkLeft() && line.includes("nav-item can't be updated as it is. Its row in Updates says why") && !/together/.test(line), `waits/one the check can't read: Link says so, and never to update both together (${line.slice(0, 170)})`);
}
/* ── NOTHING CHANGED, SO NOTHING SAYS SO ── */
{
  const wrong: string[] = [];
  for (const out of CHAIN) {
    await chain();
    const r = await press({ out: [out] }), moved = r.go.filter((d) => rowOf(r, d)?.hash !== r.again.sets.find((s: Row) => s.def === d)?.hash);
    if (moved.length || saysChanged(r).length || r.res?.completed !== true || !r.lines.some((l) => /updated in place|already up to date/.test(l))) wrong.push(`${out}: ${moved.join() || r.res?.headline}`);
  }
  ok(!wrong.length, `held back/each: with any one set held back, no other reads as changed, and the rest go on (${wrong.join('; ') || 'all four'})`);
}
/* ── A SET THE FILE HOLDS UNDER ITS EARLIER NAME, AND PAGE NAV, WHICH NESTS IT ── */
{
  const old = async (): Promise<any> => { await chain(true); const s = setOf(); s.name = 'page-nav-item'; return s; };
  const PAGED = [...CHAIN, 'page-nav'], pageNav = (): any => (page.children as any[]).find((n) => n.name === 'page-nav');
  const WAITS = 'It nests nav-item, which this file holds as an earlier component';
  await old();
  let was = pageNav().children.length, r = await press({ defs: PAGED, out: ['nav-item'] });
  ok(!saysChanged(r).length && !lineOf(r, 'page-nav').includes(CHANGED) && lineOf(r, 'page-nav').includes(WAITS) && pageNav().children.length === was && iconDone(r), `earlier name/held back: page nav waits for it and says so, and nothing reads as changed (${lineOf(r, 'page-nav')})`);
  const s = await old();
  s.children.forEach((m: any) => { m.name += ', mine=Default'; });
  was = pageNav().children.length; r = await press({ defs: PAGED });
  ok(!!rowOf(r, 'page-nav')?.reasons?.[0].startsWith(WAITS) && !r.go.includes('page-nav') && pageNav().children.length === was && iconDone(r) && /nests nav-item, which this file holds as an earlier component\. Update nav-item in the same run/.test(blockedReason(rowOf(r, 'page-nav')?.reasons)), `earlier name/its set can't update: page nav isn't updated around it (${rowOf(r, 'page-nav')?.reasons})`);
}
/* ── A REAL CHANGE BETWEEN THE CHECK AND THE WRITE IS STILL CAUGHT, AND STOPS ONLY WHAT IT TOUCHES ── */
const CHANGES: [what: string, () => void, sets: string][] = [
  ['a fill', () => red(nav()), 'nav-item'], ['a layer', () => note(nav()), 'nav-item'], ['a variant property', addProperty, 'nav-item'], ['a nested Link switched', switchLink, 'nav-item'],
  ['a variant duplicated', () => duplicate(MED), 'nav-item'],
  ['a variant moved out', () => { const m = nav(SMALL); page.appendChild(m); m.name = 'my nav item'; }, 'nav-item'],
  // nav item shows the Link that changed, so it changed too.
  ['a fill on Link', () => red((page.children as any[]).find((n) => n.name === 'link').children[0]), 'link,nav-item'],
];
const MOVE: (typeof CHANGES)[number] = ['the set moved on its page', () => { setOf().x = 4321; }, 'nav-item'];
for (const [title, at, list] of [['changed/each', 'exact', [...CHANGES, MOVE]], ['changed before the second check/each', 'between', CHANGES], ['changed after the second check/each', 'last', [...CHANGES, MOVE]]] as const) {
  const wrong: string[] = [];
  for (const [what, change, sets] of list) {
    await chain();
    let was = '';
    const then = (): void => { change(); was = look(); };
    // `exact`: every set of the check is in the run, so it isn't checked again.
    const r = await press(at === 'exact' ? { exact: true, between: then } : at === 'between' ? { between: then } : { last: then });
    if (saysChanged(r).join() !== sets || !iconDone(r) || !linkLeft() || (sets.includes('nav-item') && look() !== was) || r.res.completed !== true || !lineOf(r, 'link').includes('not updated')) wrong.push(`${what}: ${saysChanged(r)} [${r.res?.headline}] link: ${lineOf(r, 'link').slice(0, 90)}, ${linkSet().children.length} variants`);
  }
  ok(!wrong.length, `${title}: only the set that changed, and what waits for it, is left, as the person left it, and icon is updated (${wrong.join('; ') || `all ${list.length}`})`);
}
{
  await chain();
  const icon = (page.children as any[]).find((n) => String(n.name).startsWith('icon/'));
  const links = linkSet().children.map((m: any) => m.id).join(), r = await press({ last: () => red(icon) });
  ok(lineOf(r, 'icon').includes(CHANGED) && /which this file|not in this file/i.test(lineOf(r, 'link')) && linkSet().children.map((m: any) => m.id).join() === links && !iconDone(r), `changed/what it adds: icon changed, so Link waits for the icon it would have added (${lineOf(r, 'link').slice(0, 160)})`);
}
{
  await chain();
  let off = '';
  const r = await press({ last: () => { setOf().setSharedPluginData('prism3', 'updatesOff', 'designer'); off = look(); } });
  ok(look() === off && linkLeft() && iconDone(r) && saysChanged(r).join() === 'link', `changed/updates turned off: the set is left, and Link isn't merged under it (nav-item: ${lineOf(r, 'nav-item')}; link: ${lineOf(r, 'link').slice(0, 110)})`);
}
{
  // A page Prism3 made, still on its earlier white, added while the person was deciding: that is about the file, not one set.
  await chain();
  const was = look(), here = pages.length;
  const r = await press({ last: () => { const p: any = shim.createPage(); p.name = 'Cover'; p.backgrounds = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1, visible: true }]; } });
  pages.splice(here);
  ok(r.res?.headline === '✗ update refused' && r.res.completed === false && look() === was && linkLeft() && !iconDone(r), `changed/the file: a change that is no set's refuses the whole update, as before, and nothing is written (${r.res?.headline})`);
}
done();
