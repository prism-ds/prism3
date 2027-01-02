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
 *   · a move made for a set that isn't as the check read it, or that the update leaves (`stays`: `differs`, `refusedDefs`) → `pages/left alone, …`;
 *     the look again right before the move dropped, or any part of it (`stillAsRead`) → the same, `as the version saves`;
 *   · one the check didn't list made (`onlyMoving`) → `pages/while the version saves`, `pages/one page's sets`; a move outside the run left out of the
 *     file's half of the hash (`movesBeside`) → `pages/outside the run`; whose move it is read off the name on the file (`moveOwner`) → `pages/earlier name, …`,
 *     `pages/an old set, …`; a move the update won't make listed (`pageMoves`) → `pages/listed`;
 *   · what is due around a set that can't be updated compared (`drawnOf`) → `changed/what it adds, with sheets due`;
 *   · a set with no entry in `seen` let through → `changed/unread by the check again`; `waits` left off the refusal before a merge → `waits/edited while the version saves`.
 */
import { ok, MED, SMALL, below, page, pages, chain, CHAIN, during, host, plansOf, send, setOf, sharedData, shim, red, done, note } from './merged-edits-world';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, previewVerdict } from './src/update-plan';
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
  ok(!!row?.blocked && said.includes(words) && iconDone(r) && look() === was && setOf() === set && linkLeft() && lineOf(r, 'link').includes("nav-item can’t be updated as it is") && r.res.completed === true && !saysChanged(r).length,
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
  ok(!rowOf(r, 'nav-item') && iconDone(r) && linkLeft() && line.includes("nav-item can’t be updated as it is. Its row in Updates says why") && !/together/.test(line), `waits/one the check can’t read: Link says so, and never to update both together (${line.slice(0, 170)})`);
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
  ok(!!rowOf(r, 'page-nav')?.reasons?.[0].startsWith(WAITS) && !r.go.includes('page-nav') && pageNav().children.length === was && iconDone(r) && /nests nav-item, which this file holds as an earlier component\. Update nav-item in the same run/.test(blockedReason(rowOf(r, 'page-nav')?.reasons)), `earlier name/its set can’t update: page nav isn’t updated around it (${rowOf(r, 'page-nav')?.reasons})`);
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
/* ── AND THE VARIANT EDITED IS NAMED (#7203) ─────────────────────────────────────────────────────────── */
// MUTATION: `editedSince` answering none (update-apply.ts) → this line.
{
  await chain();
  const r = await press({ last: () => red(nav()) }), line = lineOf(r, 'nav-item');
  ok(line.includes('It changed in the file since the check (edited: unselected · medium'), `#7203 changed/named: the line says which variant was edited (${line.slice(0, 150)})`);
}
// An edit the person was already shown isn't named as new. MUTATION: `editedSince` ignoring what was listed → this line.
{
  await chain();
  red(nav());
  const r = await press({ last: () => note(nav(SMALL)) }), line = lineOf(r, 'nav-item');
  ok(line.includes('(edited: unselected · small') && !line.includes('unselected · medium'), `#7203 changed/shown already: only the variant edited since is named (${line.slice(0, 150)})`);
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
  ok(look() === off && linkLeft() && iconDone(r) && saysChanged(r).join() === 'link', `changed/updates turned off: the set is left, and Link isn’t merged under it (nav-item: ${lineOf(r, 'nav-item')}; link: ${lineOf(r, 'link').slice(0, 110)})`);
}
{
  // A page Prism3 made, still on its earlier white, added while the person was deciding: that is about the file, not one set.
  await chain();
  const was = look(), here = pages.length;
  const r = await press({ last: () => { const p: any = shim.createPage(); p.name = 'Cover'; p.backgrounds = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 1, visible: true }]; } });
  pages.splice(here);
  ok(r.res?.headline === '✗ update refused' && r.res.completed === false && look() === was && linkLeft() && !iconDone(r), `changed/the file: a change that is no set’s refuses the whole update, as before, and nothing is written (${r.res?.headline})`);
}
/* ── ONE THAT DIDN'T CHANGE IS NEVER TOLD IT DID ── */
{
  const drawn = (r: Run): string => r.again.sets.find((s: any) => s.def === 'link')?.drawn;
  await chain();
  const bare = drawn(await press());
  await chain();
  sharedData.set('prism3:prism3:docSettings', JSON.stringify({ panels: true, panelsAdded: true }));
  const here = pages.length, parts: any = shim.createPage();
  parts.name = '↳ File Components';
  const icon = (page.children as any[]).find((n) => String(n.name).startsWith('icon/')), r = await press({ last: () => red(icon) });
  ok(!!bare && drawn(r) !== bare && saysChanged(r).join() === 'icon' && /not in this file/.test(lineOf(r, 'link')), `changed/what it adds, with sheets due: only icon changed, and Link gives its real reason alone (${lineOf(r, 'link').slice(0, 160)}; sheets due: ${drawn(r) !== bare})`);
  pages.splice(here);
}
/* ── ONE THE CHECK AGAIN COULDN'T READ HAS NOTHING TO BE HELD TO, SO IT WAITS ── */
{
  await chain();
  const set = setOf(), block = (): void => { Object.defineProperty(set, 'description', { configurable: true, get: () => { throw new Error('in get_description: not now'); } }); };
  const was = look(), r = await press({ between: block, last: () => { Object.defineProperty(set, 'description', { configurable: true, writable: true, value: '' }); } });
  ok(!r.again.sets.some((s: any) => s.def === 'nav-item') && lineOf(r, 'nav-item').includes(CHANGED) && look() === was && linkLeft() && iconDone(r) && r.res.completed === true, `changed/unread by the check again: it waits, and the rest go on (${lineOf(r, 'nav-item').slice(0, 120)}; ${r.res?.headline})`);
}
/* ── AN EDIT MADE AS THE VERSION SAVES: THE SET WAITS BEFORE ITS MERGE, AND THE RUN GOES ON ── */
{
  await chain();
  during.onSave = () => red(nav(SMALL));
  const r = await press();
  ok(lineOf(r, 'nav-item').includes('not updated') && setOf().children.length === 4 && linkLeft() && iconDone(r) && r.res.completed === true, `waits/edited while the version saves: the run goes on (${lineOf(r, 'nav-item').slice(0, 100)}; ${r.res?.headline}; completed ${r.res?.completed})`);
}
/* ── A SET THAT IS LEFT AS IT IS ISN'T MOVED TO ANOTHER PAGE EITHER, AND NO MOVE IS MADE THAT THE CHECK DIDN'T LIST ── */
{
  const CELL = 'code-input-cell', MOVING = [...CHAIN, CELL], here = pages.length;
  let was: any, now: any, cell: any;
  /** The chain, and a code cell: on the page it was built on before, or on another of its own. */
  const paged = async (on: 'former' | 'other'): Promise<void> => {
    pages.splice(here); await chain();
    const r = await applyComponentPlan(plansOf(CELL), shim as never);
    if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
    was = shim.createPage(); was.name = '↳ Code Cell'; now = shim.createPage(); now.name = '↳ Code input';
    cell = (page.children as any[]).find((n) => n.name === CELL);
    (on === 'former' ? was : now).appendChild(cell);
  };
  const on = (p: any): boolean => p.children.includes(cell), movedLine = (r: Run): string => r.lines.find((l) => l.startsWith('Moved to its page')) ?? '';
  await paged('former');
  let r = await press({ defs: MOVING });
  ok(on(now) && movedLine(r).includes(CELL) && !lineOf(r, CELL).includes(CHANGED), `pages/untouched: a set the check listed is moved (${movedLine(r)})`);
  await paged('other');
  r = await press({ defs: MOVING, last: () => was.appendChild(cell) });
  ok(on(was) && !movedLine(r) && lineOf(r, CELL).includes(CHANGED) && iconDone(r), `pages/put there since: a set of the run put on that page after the check stays, and only it waits (${lineOf(r, CELL)} ${movedLine(r)} ${r.res?.headline})`);
  await paged('other');
  r = await press({ last: () => was.appendChild(cell) });
  ok(on(was) && r.res?.headline === '✗ update refused' && !iconDone(r), `pages/outside the run: a move nobody was shown refuses the update, as before (${on(was) ? 'stayed' : 'moved'}; ${r.res?.headline})`);
  await paged('other');
  r = await press({ defs: MOVING, last: () => { was.appendChild(cell); cell.setSharedPluginData('prism3', 'updatesOff', 'designer'); } });
  ok(on(was) && !movedLine(r) && iconDone(r), `pages/put there since, its updates off: it stays (${movedLine(r)} ${r.res?.headline})`);
  // Components with no set, the provider logos.
  await paged('other');
  if ((await applyComponentPlan(plansOf('provider-logo'), shim as never, { emitAsComponents: true } as never)).misses.length) throw new Error('premise: the logos');
  const logos = (page.children as any[]).filter((n) => String(n.name).startsWith('provider-logo/')), assets: any = shim.createPage(), marks: any = shim.createPage();
  assets.name = '↳ Icons & assets'; marks.name = '↳ Brand marks';
  for (const l of logos) assets.appendChild(l);
  r = await press({ defs: [...CHAIN, 'provider-logo'], last: () => { for (const l of logos) marks.appendChild(l); } });
  ok(logos.length > 0 && logos.every((l) => marks.children.includes(l)) && !movedLine(r) && lineOf(r, 'provider-logo').includes(CHANGED) && iconDone(r), `pages/no set: logos put on a former page after the check stay, and only they wait (${logos.length}: ${lineOf(r, 'provider-logo')} ${movedLine(r)} ${r.res?.headline})`);
  /* A SET THE FILE HOLDS UNDER AN EARLIER NAME: the move names it as the file does. The neutral flush icon button, before its three were one. */
  {
    const FLUSH = 'flush-icon-button', NEUTRAL = `${FLUSH}-neutral`, defs = [...CHAIN, FLUSH];
    let former: any, today: any, flush: any;
    const older = async (): Promise<void> => {
      await paged('other');
      const plans = plansOf(FLUSH).filter((p) => p.coord.tone === 'neutral').map((p) => { const q = JSON.parse(JSON.stringify(p).replaceAll('icon/placeholder', 'icon/FPO-default-icon')); delete q.coord.tone; q.gridAxisOrder = q.gridAxisOrder.filter((a: string) => a !== 'tone'); q.component = NEUTRAL; return q; });
      const b = await applyComponentPlan(plans, shim as never);
      if (b.misses.length) throw new Error(`premise: ${b.misses[0]}`);
      flush = (page.children as any[]).find((n) => n.type === 'COMPONENT_SET' && String(n.name).startsWith(FLUSH)); flush.name = NEUTRAL;
      former = shim.createPage(); former.name = '↳ Flush Icon Button'; today = shim.createPage(); today.name = '↳ Icon button';
      former.appendChild(flush);
    };
    const stays = (): boolean => former.children.includes(flush) && !movedLine(r);
    await older();
    r = await press({ defs });
    ok(today.children.includes(flush) && movedLine(r).includes(NEUTRAL), `pages/earlier name, untouched: it is moved (${movedLine(r)}; ${lineOf(r, FLUSH).slice(0, 80)})`);
    /* EVERY WAY A SET ENDS UP LEFT ALONE: IT STAYS ON THE PAGE IT IS ON, under its own name and an earlier one. A new reason is a new row. */
    const off = (x: any): void => x.setSharedPluginData('prism3', 'updatesOff', 'designer'), unread = (x: any): void => { Object.defineProperty(x, 'description', { configurable: true, get: () => { throw new Error('in get_description: not now'); } }); };
    const added = (x: any): void => { const c: any = shim.createComponentFromNode(shim.createFrame()); c.name = String(x.children[0].name).replace(/=[^,]+/, '=mine'); x.appendChild(c); };
    const AFTER: [string, (x: any) => void][] = [['a fill', (x) => red(x.children[0])], ['moved on its page', (x) => { x.x = 4321; }], ['a variant added', added], ['its updates turned off', off], ['unreadable', unread]];
    const BEFORE: [string, (x: any) => void][] = [["can’t be updated", (x) => x.children.forEach((m: any) => { m.name += ', mine=Default'; })], ['unreadable', unread]];
    const SETS = [['its own name', () => paged('former'), ['icon', CELL], () => cell, () => was], ['an earlier name', older, ['icon', FLUSH], () => flush, () => former]] as const;
    for (const [name, make, asked, it, home] of SETS) {
      const wrong: string[] = [], rows = [...BEFORE.map((x) => [...x, 'before the check'] as const), ...(['after the check', 'after the check again', 'as the version saves'] as const).flatMap((at) => AFTER.map((x) => [...x, at] as const))];
      for (const [what, change, at] of rows) {
        await make();
        const now = (): void => change(it());
        if (at === 'before the check') now(); else if (at === 'as the version saves') during.onSave = now;
        r = await press({ defs: [...asked], ...(at === 'after the check' ? { exact: true, between: now } : at === 'after the check again' ? { last: now } : {}) });
        if (!home().children.includes(it()) || movedLine(r) || !iconDone(r) || (what === 'a fill' && at.startsWith('after') && !lineOf(r, String(asked.at(-1))).includes(CHANGED))) wrong.push(`${what}, ${at}: ${home().children.includes(it()) ? 'stayed' : 'moved'} [${lineOf(r, String(asked.at(-1))).slice(0, 90)}] ${r.res?.headline}`);
      }
      ok(rows.length === 17 && !wrong.length, `pages/left alone, under ${name}: whatever the reason, the set stays on its page and the rest are updated (${wrong.join('; ') || `all ${rows.length}`})`);
    }
    // The check doesn't list a move the update won't make.
    const listing = async (change?: (x: any) => void): Promise<boolean> => { await paged('former'); change?.(cell); return previewVerdict(await previewUpdate(host as never, [{ def: CELL, plans: plansOf(CELL) }])).lines.some((l) => l.startsWith('To move to its page')); };
    const lists = [await listing(), await listing(BEFORE[0][1]), await listing(unread)];
    ok(lists.join() === 'true,false,false', `pages/listed: the check lists the move of a set it can update, and none of one it can’t or couldn’t read (${lists.join()})`);
    // An old set it takes in is on a page of its own, which nothing in its check says.
    await older();
    page.appendChild(flush);
    r = await press({ defs, last: () => former.appendChild(flush) });
    ok(stays() && lineOf(r, FLUSH).includes(CHANGED) && iconDone(r), `pages/earlier name, put there since: only it waits (${lineOf(r, FLUSH).slice(0, 90)} ${movedLine(r)} ${r.res?.headline})`);
    // Its old sets go where it lets them, and stay with it.
    await older();
    page.appendChild(flush); cell.name = `${FLUSH}-destructive`; former.appendChild(cell);
    r = await press({ defs });
    ok(today.children.includes(cell) && movedLine(r).includes(`${FLUSH}-destructive`), `pages/an old set, untouched: one the check listed is moved (${movedLine(r)} ${r.res?.headline})`);
    await older();
    page.appendChild(flush); flush.children.forEach((m: any) => { m.name += ', mine=Default'; }); cell.name = `${FLUSH}-destructive`; former.appendChild(cell);
    r = await press({ defs });
    ok(!!rowOf(r, FLUSH)?.blocked && former.children.includes(cell) && !movedLine(r) && iconDone(r), `pages/an old set of one that can’t be updated: it stays too (${movedLine(r)} ${r.res?.headline})`);
    await older();
    r = await press({ defs, last: () => { cell.name = `${FLUSH}-destructive`; former.appendChild(cell); } });
    ok(former.children.includes(cell) && stays() && r.res?.headline === '✗ update refused' && !iconDone(r), `pages/an old set put there since: nobody was shown its move, so the update is refused (${movedLine(r)} ${r.res?.headline})`);
  }
  // Another set's move is listed, so the moves run: only that one is made. Last, since the next file can't be built after it.
  await paged('other');
  const other = cell, at = (name: string): any => { const p: any = shim.createPage(); p.name = name; return p; };
  const another = async (name: string): Promise<any> => {
    if ((await applyComponentPlan(plansOf(CELL), shim as never)).misses.length) throw new Error('premise: another set');
    const s = (page.children as any[]).find((n) => n.name === CELL);
    s.name = name; page.children.splice(page.children.indexOf(s), 1);
    return s;
  };
  const old = at('↳ Breadcrumb Item'), to = at('↳ Breadcrumbs'), flush = at('↳ Flush Icon Button'), button = at('↳ Icon button');
  const step = await another('breadcrumb-item'), listed = await another('flush-icon-button-primary'), late = await another('flush-icon-button-neutral');
  old.appendChild(step); flush.appendChild(listed);
  during.onSave = () => { was.appendChild(other); flush.appendChild(late); };
  r = await press();
  ok(to.children.includes(step) && on(was) && !movedLine(r).includes(CELL) && iconDone(r), `pages/while the version saves: the listed set is moved, and one put on a former page then isn’t (${movedLine(r)} ${r.res?.headline})`);
  ok(flush.children.length === 2 && !button.children.length && !r.lines.some((l) => l.includes('Flush Icon Button is now empty')), `pages/one page’s sets: one put there then holds the listed one it goes with, and neither is moved (${flush.children.length} stayed; ${movedLine(r)})`);
  pages.splice(here);
}
done();
