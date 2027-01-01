/**
 * THE LIBRARY CHANGES LISTED BEFORE A RUN ARE THE ONES THE RUN MAKES (#7086).
 *
 *   npx tsx apps/plugin/test-library-changes-before.ts
 *
 * In a published library an update listed 9 changes, 1 of them breaking, and made 13, 4 of them breaking. The other four were on sets
 * that lacked only what Theme writes: the check held them as blocked, and a blocked set listed nothing, though a run with Theme
 * in goes on to update it.
 *
 * THE FILE holds three published sets: a Switch control drawn with its two glyph layers and its `state icon` property, the
 * old neutral and primary Flush icon buttons, and a Radio control with one layer more than today's. Only Radio control can be
 * updated before Theme. The other two each lack one variable, which is what the Theme step writes: it is added to the shim's live
 * names, as `test-update-kept-run.ts` models it.
 *
 * THE RUN goes by the panel's own rules (`updateDefsOf`, `libraryChangesOf`, `recheckFirst`, `seenOf`, `unshownBreaks`), and the
 * check and the apply are the plugin's.
 *
 * INDEPENDENCE (docs/34): what the run makes is read off the file, as the layers and properties gone from it and the old set marked;
 * the expected names and counts are typed here.
 *
 * Mutations this fails by name:
 *   · `checkedSetOf` listing nothing for a set only Theme blocks (as before #7086) → `#7086 listed/all of them`;
 *   · an old set taken over left out of it (`combine` only where nothing blocks) → `#7086 listed/all of them` too;
 *   · `unshownBreaks` answering none → `#7086 asked again/named`;
 *   · the apply not reading `more` → `#7086 asked again/waits`;
 *   · `checkedSetOf` listing any blocked set (`p.themeBlocked ?` dropped) → `#7086 blocked outright`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { makeShim, type Node, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { checkedSetOf, previewUpdate, type UpdateTarget } from './src/update-plan';
import { applyComponentPlan } from './src/write-components';
import { libraryChangesOf, recheckFirst, seenOf, unshownBreaks, updateDefsOf, UPDATE_COPY } from '../studio/src/state/update-file';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.log('The library changes listed before a run are the ones it makes (#7086)');

type PN = { name: string; swapTarget?: string; nestTarget?: string; nestOverrides?: readonly { type: string; value: string }[]; children?: PN[] };
const copy = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const IDS = ['radio-control', 'switch-control', 'flush-icon-button'] as const;
const now = Object.fromEntries(IDS.map((id) => [id, figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET })])) as Record<typeof IDS[number], AnatomyPlan[]>;
const layer = (name: string): PN => ({ name, type: 'FRAME', layoutMode: 'HORIZONTAL', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED', bound: {}, children: [] }) as unknown as PN;
const thumbOf = (p: AnatomyPlan): PN => (p.root as unknown as PN).children!.find((c) => c.name === 'thumb')!;
/** One tone's set as it was under its own id, before the tones were combined (#5629): the primary one had today's id. */
const oldTone = (id: string, tone: string): AnatomyPlan[] => now['flush-icon-button'].filter((p) => p.coord.tone === tone)
  .map((p) => { const q = copy(p); delete (q.coord as Record<string, string>).tone; q.gridAxisOrder = q.gridAxisOrder.filter((a) => a !== 'tone'); q.component = id; return q; });
const NEUTRAL = oldTone('flush-icon-button-neutral', 'neutral');
const was: Record<typeof IDS[number], AnatomyPlan[]> = {
  'radio-control': copy(now['radio-control']).map((p) => { ((p.root as unknown as PN).children ??= []).push(layer('halo')); return p; }),
  'switch-control': copy(now['switch-control']).map((p) => { thumbOf(p).children!.push(layer(p.coord.selection === 'on' ? 'onGlyph' : 'offGlyph')); return p; }),
  'flush-icon-button': oldTone('flush-icon-button', 'primary'),
};
const targets = (defs: readonly string[]): UpdateTarget[] => defs.map((def) => ({ def, plans: now[def as typeof IDS[number]] }));
const varsIn = (ps: readonly AnatomyPlan[]): string[] => [...new Set(ps.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))];
/** What Theme has still to write: one variable each of two sets binds and the third doesn't. */
const LATER = (['switch-control', 'flush-icon-button'] as const).map((id) => varsIn(now[id]).find((v) => !varsIn(now['radio-control']).includes(v) && !(id === 'switch-control' ? varsIn(now['flush-icon-button']) : varsIn(now['switch-control'])).includes(v))!);
if (LATER.some((v) => !v)) throw new Error('premise: each set binds a variable of its own');

const file = async () => {
  const page: Page = { children: [] }, all = [...Object.values(was), ...Object.values(now), NEUTRAL].flat();
  const names = (n: PN): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(n.children ?? []).flatMap(names)];
  const liveVars = new Set([...varsIn(all), 'space/0']);
  const api = makeShim({
    liveVars, styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => names(p.root as unknown as PN))])],
    page, liveRoot: true, identities: true, liveComponents: true, scaleConstrained: true,
  }) as any;
  for (const plans of [...Object.values(was), NEUTRAL]) {
    const r = await applyComponentPlan(plans, api);
    if (r.misses.length) throw new Error(`premise: ${plans[0]!.component} built with ${r.misses.length} misses: ${r.misses[0]}`);
  }
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (id: string): any => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === id);
  set('switch-control').addComponentProperty('state icon', 'BOOLEAN', true);
  for (const id of [...IDS, 'flush-icon-button-neutral']) api.publish(set(id) as Node, 'CURRENT');
  for (const v of LATER) liveVars.delete(v);
  const below = (n: any): any[] => (n?.children ?? []).flatMap((c: any) => [c, ...below(c)]);
  const count = (id: string, name: string): number => below(set(id)).filter((n) => n.name === name).length;
  return { api, host, set, count, theme: () => LATER.forEach((v) => liveVars.add(v)) };
};
type File = Awaited<ReturnType<typeof file>>;
const check = async (w: File, defs: readonly string[] = IDS) => {
  const r = await previewUpdate(w.host, targets(defs));
  return { hash: previewHashOf(r), sets: defs.map((def) => { const p = r.sets.find((s) => s.set === def)!; return checkedSetOf(p, def, r.sets); }) };
};
const ticks = (theme: boolean) => ({ setup: false, theme, guides: false, panels: false, specs: false, cover: false, update: new Set<string>(IDS), handEdits: 'keep' as const, kept: new Map() });

/* ── the list before the run, and what the run makes ── */
{
  const w = await file(), before = await check(w);
  const state = before.sets.map((s) => `${s.def} ${s.blocked ? (s.themeBlocked ? 'waits for Theme' : 'blocked') : 'ready'}`).join(', ');
  ok(state === 'radio-control ready, switch-control waits for Theme, flush-icon-button waits for Theme', `premise: before Theme one set can be updated, and two lack only what it writes (${state})`);
  const defs = updateDefsOf(ticks(true), before, []), listed = libraryChangesOf(defs, before);
  const has = (s: string): boolean => listed.lines.some((l) => l.includes(s));
  ok(defs.length === 3 && listed.count === 5 && listed.kinds?.breaks === 4 && listed.kinds.retired === 1 && ['halo', 'state icon', 'thumb/offGlyph', 'thumb/onGlyph', 'flush-icon-button-primary'].every(has),
    `#7086 listed/all of them: the list before the run names what it makes on the sets that wait for Theme too (${listed.count}, ${JSON.stringify(listed.kinds)}: ${listed.lines.join(' | ')})`);
  ok(UPDATE_COPY.goLibrary(listed.count) === 'Update, including 5 library changes', '#7086 listed/the button counts them');
  const alone = libraryChangesOf(updateDefsOf(ticks(false), before, []), before);
  ok(alone.count === 1 && alone.lines[0]!.includes('halo'), `#7086 listed/without Theme: with Theme held, the two sets aren't in the run, nor in the list (${alone.count})`);

  w.theme();
  const after = await check(w, defs);
  const again = libraryChangesOf(defs, after);
  ok(recheckFirst(defs, IDS, before) && JSON.stringify(again) === JSON.stringify(listed), `#7086 listed/the same after Theme: the check again reads the list the person was shown (${again.count})`);
  const more = unshownBreaks(defs, before.sets, after.sets);
  ok(!more.length, `#7086 listed/nothing to ask: no set waits (${more.join()})`);
  const res = await applyUpdate(w.host, w.api, targets(defs), after.hash, { choices: { seen: seenOf(defs, before.sets, after.sets), more } });
  const gone = [w.count('radio-control', 'halo'), w.count('switch-control', 'onGlyph'), w.count('switch-control', 'offGlyph'), Object.keys(w.set('switch-control').componentPropertyDefinitions).filter((k: string) => k.startsWith('state icon')).length];
  const made = res.outcomes.flatMap((o) => o.breaking ?? []).length;
  ok(gone.every((x) => x === 0) && !!w.set('flush-icon-button-primary') && made === listed.count,
    `#7086 listed/made: the run makes those five and no more (left in the file ${gone.join()}, old set kept ${!!w.set('flush-icon-button-primary')}, ${made} made)`);
}

/* ── a break that only shows once Theme has run ── */
{
  const w = await file(), before = await check(w), defs = updateDefsOf(ticks(true), before, []);
  w.theme();
  // Nothing known adds a break after Theme today, so the list the person saw is cut by one here, as it would have been.
  const shown = { ...before, sets: before.sets.map((s) => (s.def === 'switch-control' ? { ...s, changes: { ...s.changes!, count: s.changes!.count - 1, breaking: s.changes!.breaking.slice(1) } } : s)) };
  const after = await check(w, defs), more = unshownBreaks(defs, shown.sets, after.sets);
  ok(JSON.stringify(more) === '["switch-control"]', `#7086 asked again/named: the set with a breaking change nobody was shown, and only that one (${JSON.stringify(more)})`);
  const res = await applyUpdate(w.host, w.api, targets(defs), after.hash, { choices: { seen: seenOf(defs, shown.sets, after.sets), more } });
  const waits = res.outcomes.find((o) => o.def === 'switch-control');
  ok(w.count('switch-control', 'onGlyph') === 20 && w.count('switch-control', 'offGlyph') === 20 && !!waits?.waits && /would break more/.test(String(waits.refused)),
    `#7086 asked again/waits: that set is left as it is, and its line says why (${w.count('switch-control', 'onGlyph')}, ${w.count('switch-control', 'offGlyph')}, "${waits?.refused}")`);
  ok(w.count('radio-control', 'halo') === 0 && !!w.set('flush-icon-button-primary'), '#7086 asked again/the rest go on: the other two are updated');
  ok(applyVerdict(res).lines.some((l) => l.includes('would break more')), '#7086 asked again/said: the result names it');
  const next = await check(w), list = libraryChangesOf(['switch-control'], next);
  ok(!next.sets[1]!.blocked && list.count === 3, `#7086 asked again/listed next time: the Queue then lists all of its changes (${list.count})`);
  // The same check answered once more: everything in it was shown, so nothing waits.
  ok(!unshownBreaks(['switch-control'], next.sets, next.sets).length, '#7086 asked again/once: agreed to, it runs');
}

/* ── a set no Theme run unblocks ── */
{
  const w = await file();
  const r = await previewUpdate(w.host, targets(['switch-control']));
  const p = { ...r.sets[0]!, themeBlocked: undefined };
  ok(!checkedSetOf(p, 'switch-control').changes, '#7086 blocked outright: a set this run leaves lists nothing');
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n${executed}/${executed} library-change assertions passed.`);
process.exit(failed ? 1 : 0);
