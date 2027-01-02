/**
 * #7098 (owner decision Q-HE5 A) — A VARIANT PRISM3 BUILT AND HAS NO RECORD OF COUNTS AS THE PERSON'S, SO ITS SET WAITS.
 *
 *   npx tsx apps/plugin/test-unrecorded-waits.ts
 *
 * Tag's set, built by the real executor, and its records cleared as an older file has none. Each update moves Tag's gap, so every variant would be
 * written. EXPECTED is typed here. ACTUAL is the document after: each variant as `faceOf` reads it, and the color, shadow or note somebody set.
 *
 * Mutations, each failing by name:
 *   · no choice reading as `update` again (`noRecordFor`) → `waits/…`, `damaged/waits`, `whole file/…`;
 *   · `uncheckedLine` left out of the row (`waitSentence`) → `waits/said before`; the variants left out of the list (`onEdits`) → `waits/list`;
 *   · the damage read before the missing record → `damaged/waits`;
 *   · Accept keeping the variant's own box alone (`work.whole` not filled in) → `accept/kept …`;
 *   · `restructured` only for a hand-edited one → `accept/restructured`;
 *   · no note of what a run adds (`noteAdding`) → `adding/close …`; its new variants not recorded at a stop (`settleAdded`) → `adding/stop, an edit after`;
 *   · the note never cleared (`noteAdding(on, open)`) → `adding/finished`;
 *   · the row without the edits it knows of, or without `stuckIn` → `both/said before`, `accept/restructured, said before`;
 *   · a variant's links not among what Accept keeps → `accept/link`; one kept whole counted as updated → `accept/kept …`, `accept/all, the next version`;
 *   · the print without these variants, in the check or in the pass after load → `choice/…`.
 *   · its layers' notes not counted as chosen over (`marks` in `applyUpdate`) → `dropped/…, Use Prism3's`, `dropped/…, not checked alone`; any mark let go (`mayDrop`) →
 *     `dropped/…, put there during the run`.
 * A set nested in one that waits: `test-merged-edits-nested.ts`, `unrecorded/…`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { BASELINE_KEY, faceOf, readBaseline } from './src/member-baseline';
import { checkedSetOf, handEditsOf, previewUpdate, previewVerdict, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost, type UpdateChoices } from './src/update-apply';

let failed = 0, executed = 0;
const say = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) say(...a); };
const ok = (cond: boolean, label: string): void => { executed++; if (cond) say(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim's nodes and the plan's, read by name
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const part = (n: Any, name: string): Any => { for (const c of n.children ?? []) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : part(c, name); if (d) return d; } return undefined; };
const comps = (n: Any): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => String(o.value)), ...n.children.flatMap(comps)];
const gap = (plans: AnatomyPlan[], v: string): AnatomyPlan[] => plans.map((p) => { const q = clone(p); part(q.root, 'content').bound.itemSpacing = v; return q; });
const TAG = plansOf('tag'), NEXT = gap(TAG, 'space/999'), LATER = gap(TAG, 'space/998');
const A = 'type=select, selection=unselected, size=medium, state=rest', B = 'type=select, selection=selected, size=medium, state=rest';
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
const SHADOW = [{ type: 'DROP_SHADOW', visible: true, radius: 9, spread: 0, offset: { x: 0, y: 4 }, color: { r: 0, g: 0, b: 0, a: 1 }, blendMode: 'NORMAL' }];

const world = async (ids: string[] = ['tag'], first?: AnatomyPlan[]) => {
  const page: Page = { children: [] }, plans = new Map(ids.map((id) => [id, plansOf(id)] as const)), all = [...plans.values()].flat();
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'space/999', 'space/998'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  for (const l of first ? [first] : plans.values()) await applyComponentPlan(l, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (id = 'tag'): Any => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === id), members = (id = 'tag'): Any[] => set(id).children, at = (name: string): Any => members().find((m) => m.name === name);
  const forget = (...l: Any[]): void => { for (const m of l) m.setSharedPluginData('prism3', BASELINE_KEY, ''); };
  const check = (t: UpdateTarget[], lists = false) => previewUpdate(host, t, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, lists);
  const run = async (t: UpdateTarget[], choices?: UpdateChoices) => { const r = await applyUpdate(host, api, t, previewHashOf(await check(t)), choices ? { choices } : {}); return { r, o: r.outcomes[0]!, v: applyVerdict(r) }; };
  /** Every variant as it stands, this one's and the next one's. */
  const faces = (...ids2: string[]): string => JSON.stringify((ids2.length ? ids2 : ['tag']).map((id) => members(id).map((m) => faceOf(m))));
  return { page, api, host, set, members, at, forget, check, run, faces };
};
const tag = (plans: AnatomyPlan[]): UpdateTarget[] => [{ def: 'tag', plans }];
const gapOf = (m: Any): string | undefined => part(m, 'content').boundVariables?.itemSpacing?.id;
const SAY = (rest: string): string => `This set won’t update as it is. Prism3 has no record of how it built 1 variant, so it can't tell whether somebody edited it (${A}). To replace it with Prism3's, choose Use Prism3's for this set. ${rest}.`;
const KEEPS = 'To keep it as it is and update the rest, choose Keep mine. Later updates then leave it alone too', SAYS = SAY(KEEPS);

say('One variant with no record, somebody’s color on it (#7098)');
{
  const w = await world(), m = w.at(A);
  w.forget(m); part(m, 'labelCheck').fills = clone(RED);
  const row = checkedSetOf((await w.check(tag(NEXT), true)).sets[0]!, 'tag');
  ok(row.rebuilds === SAYS && row.noBaseline === 1 && row.handEdited === 0 && !row.blocked && previewVerdict(await w.check(tag(NEXT))).lines.includes(`tag · ${SAYS}`), `waits/said before: the set’s row and the check both say it waits, for which variant, and both ways out (${row.rebuilds})`);
  ok(JSON.stringify(row.list) === JSON.stringify([{ id: m.id, member: A, variant: 'select · unselected · medium · rest', unchecked: true, fields: [] }]), `waits/list: the row’s list holds the variant, to show in Figma (${JSON.stringify(row.list)})`);
  ok(JSON.stringify(row.overwriteEnds) === JSON.stringify({ line: SAYS, needs: ['tag'], accept: true }), `waits/ends: the panel is told that Overwrite or Accept as baseline for this set ends it (${JSON.stringify(row.overwriteEnds)})`);
  for (const [what, choices] of [['no choice', undefined], ['Keep', { handEdits: 'keep' }], ['Keep for the set', { handEdits: 'overwrite', sets: { tag: { handEdits: 'keep' } } }]] as [string, UpdateChoices | undefined][]) {
    const was = w.faces(), { o, v } = await w.run(tag(NEXT), choices);
    ok(w.faces() === was && o.waits === true && !o.updated.length && SAYS.includes(String(o.refused)) && v.lines.some((l) => l.includes(A)), `waits/${what}: nothing in the set is written, and the result names the variant (${w.faces() === was ? 'as it was' : 'written'}; ${v.lines[0]})`);
  }
}
{
  // A dangling link makes a variant "to update" whatever its record says. With no record at all, it is still nobody's to write over.
  const w = await world(), m = w.at(A);
  w.forget(m); await m.setReactionsAsync([{ trigger: { type: 'ON_HOVER' }, actions: [{ type: 'NODE', destinationId: 'gone', navigation: 'CHANGE_TO', transition: null }] }]);
  const was = w.faces(), p = (await w.check(tag(NEXT))).sets[0]!, { o } = await w.run(tag(NEXT), { handEdits: 'keep' });
  ok(p.counts.noBaseline === 1 && o.waits === true && w.faces() === was, `damaged/waits: one with no record and a link that leads nowhere waits too (${JSON.stringify(p.counts)}; ${o.waits})`);
}
{
  const w = await world(), { o } = await w.run(tag(NEXT), { handEdits: 'keep' });
  ok(!o.refused && o.updated.length === TAG.length, `recorded/goes: a set with every record updates with Keep, and nothing in it waits (${o.updated.length} of ${TAG.length})`);
}

say('The two ways out');
{
  const w = await world(), m = w.at(A);
  w.forget(m); part(m, 'labelCheck').fills = clone(RED);
  const { o } = await w.run(tag(NEXT), { handEdits: 'keep', sets: { tag: { handEdits: 'overwrite' } } }), after = (await w.check(tag(NEXT))).sets[0]!;
  ok(!o.refused && o.updated.length === TAG.length && JSON.stringify(part(m, 'labelCheck').fills) !== JSON.stringify(RED) && !!readBaseline(m) && after.counts.current === TAG.length, `overwrite/written: the variant is Prism3's again, recorded, and the next check finds nothing (${o.updated.length}; ${JSON.stringify(after.counts)})`);
}
// A layer the plan drops, with something on it no record holds (#7162). The choice was made over the whole variant, so one update replaces it.
for (const [what, name, set] of [['a note on a layer', 'labelCheck', (n: Any) => { n.annotations = [{ label: 'Ask first' }]; }], ['a note on its icon', 'leadingVisual', (n: Any) => { n.annotations = [{ label: 'Ask first' }]; }], ['its icon turned', 'leadingVisual', (n: Any) => { n.rotation = 15; }]] as const) {
  const less = TAG.map((p) => { const q = clone(p), c = part(q.root, 'content'); c.children = c.children.filter((x: Any) => x.name !== name); return q; });
  for (const [how, choices] of [["Use Prism3's", { handEdits: 'overwrite' }], ['not checked alone', { noBaseline: 'update' }]] as [string, UpdateChoices][]) {
    const w = await world(), m = w.at(A), layer = part(m, name);
    w.forget(m); set(layer);
    const { o } = await w.run(tag(less), choices), after = (await w.check(tag(less))).sets[0]!;
    ok(!o.refused && !o.meanwhile && o.updated.length === TAG.length && layer.removed === true && after.counts.current === TAG.length, `dropped/${what}, ${how} #7162: the first update replaces the variant, and the next check finds nothing (${o.updated.length} of ${TAG.length}; ${o.meanwhile?.left.join() ?? 'nothing left'}; ${JSON.stringify(after.counts.current)} current)`);
  }
  // Put on while the update runs, it is nobody's choice yet, so it stays.
  const w = await world(), m = w.members().at(-1), layer = part(m, name);
  w.forget(m);
  let k = 0;
  const t = tag(less), r = await applyUpdate(w.host, w.api, t, previewHashOf(await w.check(t)), { choices: { handEdits: 'overwrite' }, chunk: 1, yieldTo: async () => { if (++k === 3) set(layer); } }), o = r.outcomes[0]!;
  ok(!layer.removed && o.meanwhile?.left.join() === m.name && o.updated.length === TAG.length - 1, `dropped/${what}, put there during the run #7162: it stays, and the variant is named (${layer.removed ? 'gone' : 'there'}; ${o.meanwhile?.left.join() ?? 'not named'})`);
}
for (const [what, edit, kept] of [
  ['a color', (m: Any) => { part(m, 'labelCheck').fills = clone(RED); }, (m: Any) => JSON.stringify(part(m, 'labelCheck').fills) === JSON.stringify(RED)],
  ['a shadow no plan speaks of', (m: Any) => { part(m, 'labelCheck').effects = clone(SHADOW); }, (m: Any) => JSON.stringify(part(m, 'labelCheck').effects) === JSON.stringify(SHADOW)],
  ['a fade on the variant', (m: Any) => { m.opacity = 0.5; }, (m: Any) => m.opacity === 0.5],
  ['a text size', (m: Any) => { const t = part(m, 'label'); t.textStyleId = ''; t.fontSize = 31; }, (m: Any) => part(m, 'label').fontSize === 31],
] as [string, (m: Any) => void, (m: Any) => boolean][]) {
  const w = await world(), m = w.at(A);
  w.forget(m); edit(m);
  const was = faceOf(m), one = await w.run(tag(NEXT), { handEdits: 'accept' }), as = faceOf(m) === was, moved = gapOf(w.at(B)) === 'V:space/999', quiet = (await w.check(tag(NEXT))).sets[0]!;
  const two = await w.run(tag(LATER), { handEdits: 'keep' }), still = kept(m);
  ok(!one.o.refused && as && one.o.updated.length === TAG.length && moved && quiet.counts.noBaseline === 0 && !quiet.handEdits.length && one.v.lines.some((l) => l.includes(`${TAG.length - 1} updated in place`) && l.includes('1 with no record of how Prism3 built it before kept as it is and recorded so')),
    `accept/kept ${what}: the variant stays just as it is, the rest update, and it is recorded, so nothing waits after (${as}; ${one.o.updated.length}; ${JSON.stringify(quiet.counts)}; ${one.v.lines[0]})`);
  ok(!two.o.refused && still && gapOf(w.at(B)) === 'V:space/998', `accept/later ${what}: the next version updates the set with Keep, and it is still there (${still})`);
  await w.run(tag(NEXT), { handEdits: 'overwrite' });
  ok(!kept(m) && gapOf(m) === 'V:space/999', `accept/then overwrite ${what}: Overwrite puts Prism3's back, so nobody is stuck with it`);
}
{
  // A version that drops a layer can't keep a variant whole and update it too: it is left, as an edited one is.
  const w = await world(), m = w.at(A), fewer = NEXT.map((p) => { const q = clone(p), c = part(q.root, 'content'); c.children = c.children.filter((x: Any) => x.name !== 'leadingVisual'); return q; });
  w.forget(m);
  const CANT = "Keep mine can't keep it here: this update adds, removes or moves layers in it, so it would leave that one and turn this set's updates off", row = checkedSetOf((await w.check(tag(fewer))).sets[0]!, 'tag');
  const was = faceOf(m), { o } = await w.run(tag(fewer), { handEdits: 'accept' });
  ok(row.rebuilds?.includes(SAY(CANT)) === true && !row.overwriteEnds?.accept && row.overwriteEnds?.stuck === 1, `accept/restructured, said before: the row says Accept as baseline can’t keep it here, and doesn’t offer it as a way out (${JSON.stringify(row.overwriteEnds)}; ${row.rebuilds})`);
  ok(faceOf(m) === was && o.skipped.length === 1 && o.skipped[0]!.member === A && o.updated.length === TAG.length - 1 && !!o.turnedOff, `accept/restructured: where the version drops a layer the variant is left whole and named, and the rest update (${JSON.stringify(o.skipped)}; ${o.updated.length})`);
  w.set().setSharedPluginData('prism3', 'updatesOff', '');
  const over = await w.run(tag(fewer), { handEdits: 'overwrite' });
  ok(over.o.updated.includes(A) && !part(m, 'leadingVisual'), `accept/restructured, then overwrite: with updates back on, Overwrite writes it (${over.o.updated.length})`);
}

{
  // Beside an edit the record does show, Accept as baseline keeps both.
  const w = await world(), m = w.at(A), n = w.at(B);
  w.forget(m); m.opacity = 0.5; part(n, 'labelCheck').fills = clone(RED);
  const keep = await w.run(tag(NEXT), { handEdits: 'keep' }), { o } = await w.run(tag(NEXT), { handEdits: 'accept' }), after = (await w.check(tag(NEXT))).sets[0]!;
  ok(keep.o.waits === true && !o.refused && m.opacity === 0.5 && JSON.stringify(part(n, 'labelCheck').fills) === JSON.stringify(RED) && after.counts.current === TAG.length, `accept/beside an edit: the one with no record and the one edited by hand both stay, and the next check finds nothing (${JSON.stringify(after.counts)})`);
}

{
  // Overwrite takes the edit Prism3 does have a record of too. So a set with both has a choice for the variant with no record alone, and the row says which does what.
  const both = async () => { const w = await world(), m = w.at(A), n = w.at(B); w.forget(m); m.opacity = 0.5; part(n, 'labelCheck').fills = clone(RED); return { w, m, kept: (): boolean => JSON.stringify(part(n, 'labelCheck').fills) === JSON.stringify(RED) }; };
  const a = await both(), b = await both(), row = checkedSetOf((await a.w.check(tag(NEXT))).sets[0]!, 'tag');
  ok(row.rebuilds?.includes("To replace it with Prism3's and keep the edits on the 1 variant edited by hand, choose Use Prism3's where not checked for this set. Use Prism3's replaces those too. To keep it") === true && row.handEdited === 1, `both/said before: the row says which choice keeps the edit it knows of (${row.rebuilds})`);
  const only = await a.w.run(tag(NEXT), { handEdits: 'keep', sets: { tag: { handEdits: 'keep', noBaseline: 'update' } } }), after = (await a.w.check(tag(NEXT))).sets[0]!;
  ok(!only.o.refused && a.m.opacity !== 0.5 && gapOf(a.m) === 'V:space/999' && !!readBaseline(a.m) && a.kept() && after.counts.noBaseline === 0, `both/not checked alone: the variant with no record is Prism3's again, recorded, and the edit beside it stays (${a.kept()}; ${only.v.lines[0]})`);
  await b.w.run(tag(NEXT), { handEdits: 'overwrite' });
  ok(!b.kept() && b.m.opacity !== 0.5, 'both/overwrite: Overwrite replaces the two, as the row said');
}
{
  // A prototype link somebody put on the variant is kept with the rest of it, by the update that accepts it and by the next.
  const w = await world(), m = w.at(A), to = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'NODE', destinationId: w.at(B).id, navigation: 'CHANGE_TO', transition: null }] }];
  w.forget(m); await m.setReactionsAsync(clone(to));
  const on = (): string => (m.reactions ?? []).map((r: Any) => `${r.trigger?.type}:${r.actions?.[0]?.destinationId}`).join(), want = on();
  await w.run(tag(NEXT), { handEdits: 'accept' }); const one = on();
  await w.run(tag(LATER), { handEdits: 'keep' }); const two = on();
  ok(want.startsWith('ON_CLICK') && one === want && two === want, `accept/link: the link somebody put on it stays, then and in the next version (${want}; ${one}; ${two})`);
}
{
  // Every variant accepted as it stands: the next version reaches none of them, and the result says so.
  const w = await world();
  w.forget(...w.members());
  const row = checkedSetOf((await w.check(tag(NEXT))).sets[0]!, 'tag');
  await w.run(tag(NEXT), { handEdits: 'accept' });
  const was = w.members().map(gapOf).join(), { o, v } = await w.run(tag(LATER), { handEdits: 'keep' }), line = v.lines.find((l) => l.startsWith('tag:')) ?? '';
  ok(row.rebuilds?.includes('To keep them as they are, choose Keep mine. Later updates then leave them alone too.') === true, `accept/all, said before: no rest to update is promised (${row.rebuilds?.slice(-130)})`);
  ok(w.members().map(gapOf).join() === was && !was.includes('space/998') && !/[1-9]\d* updated|updated [1-9]|hand edit/.test(`${v.headline} ${line}`) && line.includes(`${TAG.length} kept as they are by an earlier choice`), `accept/all, the next version: none of them took it, and the result doesn’t say they did (${o.updated.length}; ${v.headline} | ${line})`);
}
{
  // A record in an earlier format is there, and can't be read: the check doesn't say there is none.
  const w = await world(), m = w.at(A);
  m.setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify({ v: 1, nodes: {} }));
  const p = (await w.check(tag(NEXT))).sets[0]!, line = checkedSetOf(p, 'tag').rebuilds ?? '';
  ok(p.counts.earlierRecord === 1 && line.includes('Prism3 has no record it can read of how it built 1 variant'), `earlier record: the row says it can’t be read, not that there is none (${line.slice(0, 120)})`);
}

say('What a choice was made over');
{
  const w = await world(), m = w.at(A);
  w.forget(m);
  const read = async () => ({ check: checkedSetOf((await w.check(tag(NEXT))).sets[0]!, 'tag').edits, pass: (await handEditsOf(w.host, tag(NEXT)[0]!))! });
  const a = await read(); part(m, 'labelCheck').fills = clone(RED); const b = await read();
  ok(a.check !== '' && a.check !== b.check, `choice/check: a change on the variant after the choice reads as another thing to choose for (${a.check} → ${b.check})`);
  ok(a.pass.edits === a.check && b.pass.edits === b.check && b.pass.edited === 0, `choice/pass: the pass after load prints the same, and counts it as no hand edit (${a.pass.edits} → ${b.pass.edits}; ${b.pass.edited})`);
}

say('A file where no set has a record');
{
  const w = await world(['tag', 'badge', 'avatar']), badge = plansOf('badge'), avatar = plansOf('avatar'), ids = ['tag', 'badge', 'avatar'];
  const moved = (l: AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = clone(p) as Any; q.root.bound = { ...q.root.bound, itemSpacing: 'space/999' }; return q as AnatomyPlan; });
  const t: UpdateTarget[] = [{ def: 'tag', plans: NEXT }, { def: 'badge', plans: moved(badge) }, { def: 'avatar', plans: moved(avatar) }];
  for (const id of ids) w.forget(...w.members(id));
  const was = w.faces(...ids), at = w.page.children.map((n) => [n.id, n.x, n.y].join()).join(';'), none = await w.run(t, { handEdits: 'keep' });
  ok(w.faces(...ids) === was && w.page.children.map((n) => [n.id, n.x, n.y].join()).join(';') === at && none.r.outcomes.length === 3 && none.r.outcomes.every((o) => o.waits && /^Prism3 has no record of how it built \d+ variants/.test(String(o.refused))), `whole file/waits: with Keep every set waits, each with its own line, and nothing is written or moved (${none.r.outcomes.map((o) => `${o.set}: ${String(o.refused).slice(0, 50)}`).join(' | ')})`);
  const before = w.faces('badge', 'avatar'), one = await w.run(t, { handEdits: 'keep', sets: { tag: { handEdits: 'overwrite' } } });
  ok(one.r.outcomes.find((o) => o.set === 'tag')!.updated.length === TAG.length && w.faces('badge', 'avatar') === before, 'whole file/one: a choice for one set writes that one, and the others still wait');
  const rest = await w.run(t, { handEdits: 'keep', sets: { badge: { handEdits: 'overwrite' }, avatar: { handEdits: 'accept' } } }), after = await w.check(t);
  ok(rest.r.outcomes.every((o) => !o.refused) && after.sets.every((s) => s.counts.noBaseline === 0 && s.counts.current === s.counts.members), `whole file/done: one choice each, and no set waits again (${after.sets.map((s) => `${s.set} ${s.counts.current}/${s.counts.members}`).join(', ')})`);
}

say('An update that stops, or closes, while it adds variants');
{
  // Nine of Tag's variants, four of them new to the set. Each ending is a world of its own: cut at pause `at`, as a stop or as Figma closing.
  const NINE = TAG.slice(0, 9), FIVE = NINE.slice(0, 5), t = tag(NINE), red = (m: Any): boolean => JSON.stringify(part(m, 'labelCheck').fills) === JSON.stringify(RED);
  const links = (m: Any): string => JSON.stringify((m.reactions ?? []).map((r: Any) => r.trigger?.type)) + JSON.stringify((m.findAll?.(() => true) ?? []).map((n: Any) => [n.name, Object.keys(n.componentPropertyReferences ?? {}).sort()]));
  const whole = await world(['tag'], FIVE), names = NINE.map((p) => planComponentName(p)), fresh = names.slice(5);
  await whole.run(t, { handEdits: 'keep' });
  const WANT = new Map(whole.members().map((m) => [m.name, links(m)]));
  {
    // Once they are all recorded the note has nothing on it. So one of them that loses its record later is somebody's like any other: its set waits, and the color on it stays.
    const m = whole.at(fresh[0]!), noted = whole.set().getSharedPluginData('prism3', 'adding');
    whole.forget(m); part(m, 'labelCheck').fills = clone(RED);
    const { o } = await whole.run(tag(gap(NINE, 'space/999')), { handEdits: 'keep' });
    ok(noted === '' && o.waits === true && red(m), `adding/finished: the note of what a run adds is cleared, so a new one that loses its record later waits, and keeps its color (${JSON.stringify(noted)}; ${o.waits}; ${red(m)})`);
  }
  const cut = async (at: number, how: 'stop' | 'close') => {
    const w = await world(['tag'], FIVE);
    part(w.members()[0], 'labelCheck').fills = clone(RED);
    let n = 0;
    const run = applyUpdate(w.host, w.api, t, previewHashOf(await w.check(t)), { chunk: 1, choices: { handEdits: 'keep' }, yieldTo: async () => { if (++n < at) return; if (how === 'stop') throw new Error('the host stopped'); await new Promise<void>(() => {}); } });
    if (how === 'stop') await run; else { let over = false; void run.then(() => { over = true; }); for (let i = 0; i < 400 && n < at && !over; i++) await new Promise((r) => setTimeout(r, 1)); }
    return { w, reached: n >= at, bare: w.members().filter((m) => fresh.includes(m.name) && !readBaseline(m)).length };
  };
  for (const how of ['stop', 'close'] as const) {
    const bad: Record<string, string[]> = { waits: [], edit: [], keep: [], accept: [], red: [], added: [], twice: [] };
    let cuts = 0, half = 0;
    for (let at = 1; ; at++) {
      const a = await cut(at, how);
      if (!a.reached) break;
      cuts++;
      const was = (await a.w.check(t)).sets[0]!, had = a.w.members().filter((m) => fresh.includes(m.name)).length;
      if (had && (how === 'stop' || a.bare)) half++;
      if (was.counts.noBaseline) bad.waits!.push(`${at}: ${was.counts.noBaseline}`);
      if (was.counts.handEdited > 1) bad.edit!.push(`${at}: ${was.counts.handEdited}`);
      const b = (await cut(at, how)).w, c = (await cut(at, how)).w, done = async (w: typeof b): Promise<boolean> => { const n = (await w.check(t)).sets[0]!.counts; return n.members === 9 && n.update + n.noBaseline + n.add === 0 && w.members().every((m) => links(m) === WANT.get(m.name) && !!readBaseline(m)); };
      await a.w.run(t, { handEdits: 'keep' }); await b.run(t, { handEdits: 'accept' });
      if (!await done(a.w)) bad.keep!.push(String(at));
      if (!await done(b)) bad.accept!.push(String(at));
      if (!red(a.w.members()[0]) || !red(b.members()[0])) bad.red!.push(String(at));
      // And where the next one stops too, before it is done.
      if (had && how === 'close') {
        const d = (await cut(at, how)).w; let n = 0;
        await applyUpdate(d.host, d.api, t, previewHashOf(await d.check(t)), { chunk: 1, choices: { handEdits: 'keep' }, yieldTo: async () => { if (++n === 4) throw new Error('the host stopped'); } });
        const q = (await d.check(t)).sets[0]!.counts;
        if (q.noBaseline || q.handEdited > 1) bad.twice!.push(`${at}: ${q.noBaseline} not checked, ${q.handEdited} edited`);
        await d.run(t, { handEdits: 'keep' });
        if (!await done(d) || !red(d.members()[0])) bad.twice!.push(`${at}: left short`);
      }
      // Somebody colors one of the new ones before the update is run again.
      const one = c.members().find((m) => m.name === fresh[0]);
      if (one && how === 'stop' && one.getSharedPluginData('prism3', 'memberStamp')) { part(one, 'labelCheck').fills = clone(RED); await c.run(t, { handEdits: 'keep' }); if (!red(c.at(fresh[0]!))) bad.added!.push(String(at)); }
    }
    const l = (k: string): string => bad[k]!.join(', ') || 'none';
    ok(cuts > 5 && half > 3, `premise: ${cuts} places to ${how}, ${half} of them with new variants in the set`);
    ok(!bad.waits!.length && !bad.edit!.length, `adding/${how} waits for nobody: the check holds none of Prism3's own new variants as not checked, or as edited (not checked at ${l('waits')}; edited at ${l('edit')})`);
    ok(!bad.keep!.length, `adding/${how}, then Keep: the next update finishes every one (left short at ${l('keep')})`);
    ok(!bad.accept!.length, `adding/${how}, then Accept: and no half-made one is accepted as done (left short at ${l('accept')})`);
    ok(!bad.red!.length, `adding/${how}, the edit: the color somebody set beside them is kept (lost at ${l('red')})`);
    if (how === 'close') ok(!bad.twice!.length, `adding/close, then a stop: the one after both still finishes them, and waits for nobody (${l('twice')})`);
    if (how === 'stop') ok(!bad.added!.length, `adding/stop, an edit after: a color set on a new one after the stop is kept (lost at ${l('added')})`);
  }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
