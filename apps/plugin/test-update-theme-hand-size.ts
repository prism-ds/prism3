/**
 * #7012 — A SET ISN'T READ AS CHANGED BECAUSE THEME, EARLIER IN THE SAME RUN, WROTE THE VARIABLE A HAND-SET SIZE IS COMPARED WITH.
 * Seen in a real run: Radio control, with a dot sized by hand on some variants, was left with "It changed in the file since the check",
 * and nobody had touched it.
 *
 *   npx tsx apps/plugin/test-update-theme-hand-size.ts
 *
 * THE WORLD is Radio control as an earlier Prism3 drew it, in the real `main.ts` (`merged-edits-world.ts`), the dot of three variants
 * unbound and sized by hand, and its record holding that as built (a file from before #6969). A run is the panel's: the check, the run's
 * start, Theme's write (`themed`), the check again, the update held to the first check (`seenOf`), and the run's end.
 *
 * Mutations this fails by name:
 *   · what the check found not kept for the run (`judged`) → `same size/…`, `lost variable/…`; not handed to the update (`applyUpdate`) → `same size/updated`;
 *   · a size set by hand left out of the set's hash (`values`) → `during the run/a hand-set dot sized again …`; one that fills read by its size (`sizing`) → `filling/updated`;
 *   · an answer kept without the value it was given for (`asked`) → `during the run/a dot that had only lost its variable, …`;
 *   · what the check found not handed to the look right before a page move (`stillAsRead`) → `another page/moved`; kept past its run or check (`pressed`) → `afresh/…`.
 *
 * INDEPENDENCE (docs/34): sizes, counts and the words are typed here; what is read is the layers and what `main.ts` posted.
 */
import { ok, page, fresh, plansOf, send, shim, themed, wrote, done } from './merged-edits-world';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY, UNPROVEN_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { seenOf } from '../studio/src/state/update-file';

const DEF = 'radio-control', SIZE = 'control/size/md/dot', WAS = 6, HAND = 9;
const RADIO = plansOf(DEF);
/** The variants edited. */
const HIT = /selection=checked.*size=medium, state=(rest|hover|pressed)$/;
const set = (): any => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === DEF);
const hit = (): any[] => set().children.filter((m: any) => HIT.test(m.name));
const dot = (m: any): any => m.children.find((c: any) => c.name === 'dot');
const resize = (m: any, px: number): void => { const d = dot(m); for (const k of ['width', 'height']) d.setBoundVariable(k, null); d.resize(px, px); };
const recordOf = (m: any): any => JSON.parse(m.getSharedPluginData(NS, BASELINE_KEY));
const byHand = (m: any, px = HAND): boolean => dot(m).width === px && dot(m).height === px && !dot(m).boundVariables?.width && !dot(m).boundVariables?.height;
const update = async (check: any, handEdits: string, seen?: unknown): Promise<any> => send({ type: 'update-sets', defs: [DEF], previewHash: check.previewHash, handEdits, ...(seen ? { seen } : {}) }, ['component-update-result']);
const check = (): Promise<any> => send({ type: 'update-check-request', defs: [DEF] }, ['update-check']);

/** The set, built, with a dot of `px` and no variable on each of `HIT`, held by the record as built; then drawn differently by a newer Prism3. */
const world = async (px = HAND): Promise<void> => {
  await fresh();
  page.children.splice(0);
  themed[SIZE] = WAS;
  const r = await applyComponentPlan(RADIO, shim as never);
  if (r.misses.length) throw new Error(`premise: ${r.misses[0]}`);
  set().parent = page;
  hit().forEach((m) => resize(m, px));
  await update(await check(), 'accept');
  for (const m of set().children) {
    const { accepted: _a, ...b } = recordOf(m);
    m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(b)); m.setSharedPluginData(NS, UNPROVEN_KEY, '');
    const [v, p] = m.getSharedPluginData(NS, STAMP_KEY).split('|'); m.setSharedPluginData(NS, STAMP_KEY, `${v}|${p}|1`);
  }
};
let n = 0;
/** One press of Update file with Theme ticked. `theme`: what Theme writes the dot's variable as. `meanwhile` and `late`: what somebody does
 *  while Theme writes, and after the check again. */
const press = async (o: { theme: number; meanwhile?: () => void; late?: () => void }): Promise<{ first: any; again: any; res: any; said: string }> => {
  const first = await check(), run = ++n;
  await send({ type: 'update-run', n: run, on: true, steps: ['theme', 'update'] }, [], 5);
  themed[SIZE] = o.theme;
  o.meanwhile?.();
  const again = await check();
  o.late?.();
  const res = await update(again, 'keep', seenOf([DEF], first.sets, again.sets));
  await send({ type: 'update-run', n: run, on: false }, [], 5);
  return { first, again, res, said: (res?.lines ?? []).filter((l: string) => l.includes(DEF)).join(' / ') };
};
const CHANGED = 'It changed in the file since the check';
const edited = (c: any): number => c.sets[0].handEdited;

console.log('Theme changes the variable a hand-set size is compared with, earlier in the same run (#7012)');
{
  await world();
  const count = hit().length, r = await press({ theme: HAND });
  ok(count > 0 && edited(r.first) === count, `premise: the check names the ${count} dots sized by hand (${edited(r.first)})`);
  ok(wrote(r.res) && r.said.includes('60 updated in place, 6 hand edits kept (dot size)'), `same size/updated: Theme makes the variable the size the hand gave, and the set updates in that run, naming the edits it kept (${r.res?.headline}; ${r.said.slice(0, 160)})`);
  ok(edited(r.again) === count && r.again.sets[0].hash === r.first.sets[0].hash, `same size/named: the check again reads the set as the first did (${edited(r.again)})`);
  ok(hit().every((m) => byHand(m)), `same size/kept: and each dot is still the size it was given, with no variable (${hit().filter((m) => !byHand(m)).length} lost)`);
  ok(hit().every((m) => recordOf(m).accepted?.includes('dot')), 'same size/later: and each record says the dot is a person’s, so a later update keeps it whatever the variable comes to');
}
{
  // Figma dropped the variable and left the size it came to: nobody's edit, and Theme's new value doesn't make it one.
  await world(WAS);
  const r = await press({ theme: 14 });
  ok(edited(r.first) === 0 && edited(r.again) === 0 && wrote(r.res) && r.said.includes('60 updated in place') && !r.said.includes('kept'), `lost variable/updated: a dot that only lost its variable is no edit before Theme or after (${edited(r.first)}, ${edited(r.again)}; ${r.said.slice(0, 160)})`);
  ok(hit().every((m) => !!dot(m).boundVariables?.width), 'lost variable/bound: and it has its variable again');
}
{
  // A dot set to fill has the size its variant gives it, which Theme can move.
  await world();
  const fill = (px: number): void => hit().forEach((m) => { Object.assign(dot(m), { layoutSizingHorizontal: 'FILL', width: px }); });
  fill(10);
  const r = await press({ theme: 14, meanwhile: () => fill(14) });
  ok(edited(r.first) === hit().length && edited(r.again) === hit().length && wrote(r.res) && r.said.includes('6 hand edits kept'), `filling/updated: a dot set to fill, which Theme's own write resized, isn't read as changed by somebody (${edited(r.first)}, ${edited(r.again)}; ${r.said.slice(0, 120)})`);
}

console.log('a change somebody makes during the run is still caught');
const LEFT: [what: string, when: 'meanwhile' | 'late', theme: number, edit: () => void, read: () => boolean, px?: number][] = [
  ['a hand-set dot sized again while Theme writes', 'meanwhile', HAND, () => resize(hit()[0], 12), () => byHand(hit()[0], 12)],
  ['one sized again after the check again', 'late', HAND, () => resize(hit()[0], 12), () => byHand(hit()[0], 12)],
  ['one sized to what Theme writes', 'meanwhile', 12, () => resize(hit()[0], 12), () => byHand(hit()[0], 12)],
  ['another dot sized to what Theme writes', 'meanwhile', HAND, () => resize(other(), HAND), () => byHand(other())],
  // No edit when the check read it, and one by the time the set would be written.
  ['a dot that had only lost its variable, sized while Theme writes', 'meanwhile', 14, () => resize(hit()[0], 12), () => byHand(hit()[0], 12), WAS],
  ['a dot that had only lost its variable, sized after the check again', 'late', 14, () => resize(hit()[0], 12), () => byHand(hit()[0], 12), WAS],
];
const other = (): any => set().children.find((m: any) => /selection=checked.*size=large, state=rest$/.test(m.name));
for (const [what, when, theme, edit, read, px] of LEFT) {
  await world(px);
  const r = await press({ theme, [when]: edit });
  ok(r.said.includes(CHANGED) && read() && set().children.every((m: any) => m.getSharedPluginData(NS, STAMP_KEY).endsWith('|1')), `during the run/${what}: the set is left as it is, and says so (${r.said.slice(0, 120)})`);
}

console.log('a check outside a run compares with the file as it is');
{
  await world(WAS);
  const was = edited(await check());
  themed[SIZE] = 14;
  const now = edited(await check());
  ok(was === 0 && now === hit().length, `afresh/a check: a variable changed between two checks is read again (${was}, ${now})`);
  await press({ theme: 14 });
  await world(WAS);
  themed[SIZE] = 14;
  ok(edited(await check()) === hit().length, `afresh/after a run: and once a run has ended (${edited(await check())})`);
}

console.log('a set that goes to another page in that run is moved too');
{
  // The code cell, on the page an earlier Prism3 built it on, one corner set by hand. The run reads it once more right before the move.
  const CELL = 'code-input-cell', CORNER = 'radius/md';
  await fresh();
  page.children.splice(0);
  themed[CORNER] = WAS;
  const built = await applyComponentPlan(plansOf(CELL), shim as never);
  if (built.misses.length) throw new Error(`premise: ${built.misses[0]}`);
  const cell = page.children.find((n) => n.name === CELL) as any, was: any = shim.createPage(), now: any = shim.createPage();
  was.name = '↳ Code Cell'; now.name = '↳ Code input';
  now.appendChild(cell);
  const root = cell.children[0], ask = (): Promise<any> => send({ type: 'update-check-request', defs: [CELL] }, ['update-check']);
  const run = (c: any, handEdits: string, seen?: unknown): Promise<any> => send({ type: 'update-sets', defs: [CELL], previewHash: c.previewHash, handEdits, ...(seen ? { seen } : {}) }, ['component-update-result']);
  root.setBoundVariable('topLeftRadius', null); root.topLeftRadius = HAND;
  await run(await ask(), 'accept');
  for (const m of cell.children) {
    const { accepted: _a, ...b } = recordOf(m);
    m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(b)); m.setSharedPluginData(NS, UNPROVEN_KEY, '');
    const [v, p] = m.getSharedPluginData(NS, STAMP_KEY).split('|'); m.setSharedPluginData(NS, STAMP_KEY, `${v}|${p}|1`);
  }
  was.appendChild(cell);
  const first = await ask();
  await send({ type: 'update-run', n: ++n, on: true, steps: ['theme', 'update'] }, [], 5);
  themed[CORNER] = HAND;
  const again = await ask(), res = await run(again, 'keep', seenOf([CELL], first.sets, again.sets));
  await send({ type: 'update-run', n, on: false }, [], 5);
  const moved = (res?.lines ?? []).find((l: string) => l.startsWith('Moved to its page')) ?? '';
  ok(first.sets[0].handEdited === 1 && now.children.includes(cell) && moved.includes(CELL) && root.topLeftRadius === HAND && !root.boundVariables?.topLeftRadius, `another page/moved: the set goes to its page, its hand-set corner kept (${first.sets[0].handEdited}; ${moved}; ${root.topLeftRadius}; ${(res?.lines ?? [])[0]?.slice(0, 120)})`);
}
done();
