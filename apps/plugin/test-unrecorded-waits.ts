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
 *   · the print without these variants, in the check or in the pass after load → `choice/…`.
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

const world = async (ids: string[] = ['tag']) => {
  const page: Page = { children: [] }, plans = new Map(ids.map((id) => [id, plansOf(id)] as const)), all = [...plans.values()].flat();
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', 'space/999', 'space/998'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  for (const l of plans.values()) await applyComponentPlan(l, api);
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
const SAYS = `This set won't update as it is. Prism3 has no record of how it built 1 variant, so it can't tell whether somebody edited it (${A}). To replace it with Prism3's, choose Overwrite for this set. To keep it as it is and update the rest, choose Accept as baseline.`;

say('One variant with no record, somebody’s color on it (#7098)');
{
  const w = await world(), m = w.at(A);
  w.forget(m); part(m, 'labelCheck').fills = clone(RED);
  const row = checkedSetOf((await w.check(tag(NEXT), true)).sets[0]!, 'tag');
  ok(row.rebuilds === SAYS && row.noBaseline === 1 && row.handEdited === 0 && !row.blocked && previewVerdict(await w.check(tag(NEXT))).lines.includes(`tag · ${SAYS}`), `waits/said before: the set's row and the check both say it waits, for which variant, and both ways out (${row.rebuilds})`);
  ok(JSON.stringify(row.list) === JSON.stringify([{ id: m.id, variant: 'select · unselected · medium · rest', unchecked: true, fields: [] }]), `waits/list: the row's list holds the variant, to show in Figma (${JSON.stringify(row.list)})`);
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
  ok(!one.o.refused && as && one.o.updated.length === TAG.length && moved && quiet.counts.noBaseline === 0 && !quiet.handEdits.length && one.v.lines.some((l) => l.includes('1 of them with no as-built record before, kept as it is and accepted as baseline')),
    `accept/kept ${what}: the variant stays just as it is, the rest update, and it is recorded, so nothing waits after (${as}; ${one.o.updated.length}; ${JSON.stringify(quiet.counts)}; ${one.v.lines[0]})`);
  ok(!two.o.refused && still && gapOf(w.at(B)) === 'V:space/998', `accept/later ${what}: the next version updates the set with Keep, and it is still there (${still})`);
  await w.run(tag(NEXT), { handEdits: 'overwrite' });
  ok(!kept(m) && gapOf(m) === 'V:space/999', `accept/then overwrite ${what}: Overwrite puts Prism3's back, so nobody is stuck with it`);
}
{
  // A version that drops a layer can't keep a variant whole and update it too: it is left, as an edited one is.
  const w = await world(), m = w.at(A), fewer = NEXT.map((p) => { const q = clone(p), c = part(q.root, 'content'); c.children = c.children.filter((x: Any) => x.name !== 'leadingVisual'); return q; });
  w.forget(m);
  const was = faceOf(m), { o } = await w.run(tag(fewer), { handEdits: 'accept' });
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
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
