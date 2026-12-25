/**
 * LINKS PRISM3 ADDED AFTER A MEMBER WAS RECORDED ARE NOT HAND EDITS (#5984), against the shim.
 *
 *   npx tsx apps/plugin/test-late-links.ts
 *
 * Seen in real Figma: the check read "3 variants edited by hand", 12 paths, on three selected large tabs nobody touched.
 * The four paths on each are the four layers of a tab that hold a property link, and the three members are next to each
 * other in build order. That is the refusal window of #1664 and #1679: Figma refuses a run of members' links for longer
 * than the build waits, the build records them without, and the next build adds the links and records nothing. The shim could
 * hold that window (`refuseRefsWindow`), but no suite ran the check after it.
 *
 * EXPECTED is typed here: the members, the paths, and which edits were made. ACTUAL is the check (`previewUpdate`), the
 * status read (`handEditsOf`), and the record on each node.
 *
 * Mutations, each failing by name:
 *   · `withLateLinks` returning `stored` → `rebuilt/none`, `older/none`, `every set/none`;
 *   · any path that differs taken as proven → `real edit/…`;
 *   · a link the plan doesn't make taken as Prism3's (`linkedLate`'s name test dropped) → `real edit/another link`;
 *   · the build's own words not tried → `older/new default`;
 *   · the instance's whole hash not tried → `older/overrides moved`;
 *   · an update not storing the links it adds (`update-apply.ts`'s `refsRelinked` line) → `updated/stored`; a build's
 *     (`main.ts`) is `#5984/recorded` in `test-build-completed.ts`;
 *   · the typed-words test in the executor's wire loop dropped → `typed/kept`, `typed/others`, `typed/again`, `typed/keep`, `typed/right to left`; without
 *     the plan's own caption in it → `typed/planned words`; without the property's default → `typed/default words`;
 *   · `applyUpdate`'s `if (p.lateLinks)` line dropped → `late/stored`, `late/dropped link`.
 */
import { figmaAnatomySet, componentDefs, rtlSets, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, planComponentName, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { causeSink, handEditsOf, previewUpdate, recordLateLinks, type UpdateTarget } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';
import { readRecords } from './src/component-records';
import { BASELINE_KEY, baselineOf, readBaseline, snapshotMember, writeBaseline } from './src/member-baseline';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
causeSink.log = () => {};

type P = AnatomyPlan['root'];
type Layer = Node & { name: string; type: string; children?: Layer[]; componentPropertyReferences?: Record<string, string> | null; getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
const planComps = (n: P): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...((n.children ?? []) as P[]).flatMap(planComps)];
const plansOf = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });

/** A set built by the real executor on a clock this suite owns. `late` members refuse every link for ten minutes. */
const world = async (def: string, plans: AnatomyPlan[], late: string[] = []) => {
  const page: Page = { children: [] };
  const clock = { t: 0 };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
    ...(late.length ? { refuseRefsWindow: { members: late, ms: 10 * 60_000, shape: 'throw' as const, now: () => clock.t } } : {}),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the shim stands for `figma`, as in the suites beside this one
  }) as any;
  const yieldTo = (ms = 0): Promise<void> => { clock.t += ms; return Promise.resolve(); };
  const build = (ps = plans) => applyComponentPlan(ps, api, { yieldTo });
  const first = await build();
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as Layer | undefined;
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const target: UpdateTarget = { def, plans };
  const check = async (t = target) => {
    const p = (await previewUpdate(host, [t])).sets[0];
    return { paths: p.handEdits.map((h) => `${h.member} › ${h.path}`).sort(), counts: p.counts, status: (await handEditsOf(host, t))?.edited };
  };
  return { api, host, clock, yieldTo, build, first, set: set!, members: (set?.children ?? []) as Layer[], target, check };
};
const at = (m: Layer, path: string): Layer => path.split('/').reduce((n, seg) => n.children!.find((c) => c.name === seg)!, m);
const linked = (m: Layer): Layer[] => (m.children ?? []).flatMap((c) => [...(Object.keys(c.componentPropertyReferences ?? {}).length ? [c] : []), ...(c.type === 'INSTANCE' ? [] : linked(c))]);
const recordOf = (m: Layer): string => m.getSharedPluginData('prism3', BASELINE_KEY);
/** Does the member's record read, hash for hash, as the member stands now? */
const recorded = async (m: Layer): Promise<boolean> => JSON.stringify(readBaseline(m)?.nodes) === JSON.stringify(baselineOf(await snapshotMember(m)).nodes);

const tabs = plansOf(componentDefs.find((d) => d.id === 'tab-item')!);
const LATE = ['rest', 'hover', 'pressed'].map((s) => `selection=selected, size=large, state=${s}`);
const PATHS = ['content/leadingVisual', 'content/labelBox/reserve/labelReserve', 'content/labelBox/label', 'content/count'];
/** Tab.Item as the file had it: three members recorded without their links, then built again once Figma takes them. */
const tabWorld = async () => {
  const w = await world('tab-item', tabs, LATE);
  const late = LATE.map((n) => w.members.find((m) => m.name === n)!);
  const before = new Map(late.map((m) => [m, recordOf(m)] as const));
  w.clock.t += 25 * 60_000;
  const again = await w.build();
  /** The records as a build from before this fix left them. */
  const older = (): void => { for (const [m, r] of before) m.setSharedPluginData('prism3', BASELINE_KEY, r); };
  return { ...w, late, again, older };
};

console.log('Links added after a member was recorded (#5984)');
{
  const w = await tabWorld();
  ok(w.first.refsUnset === 15 && w.again.refsRelinked === 15 && w.again.added === 0, `premise: the first build leaves 15 links unset on the three large selected tabs, and the second adds them (${w.first.refsUnset}, ${w.again.refsRelinked})`);
  ok(JSON.stringify(linked(w.late[0]).map((n) => n.name).sort()) === JSON.stringify(PATHS.map((p) => p.split('/').at(-1)!).sort()), 'premise: the layers of a tab that hold a link are the four the check named');
  const c = await w.check();
  ok(!c.paths.length && c.status === 0 && c.counts.current === 30, `rebuilt/none #5984: no tab reads as edited by hand after the second build (${c.paths.length} path(s), ${c.status} in the status read)`);
  await recordLateLinks('tab-item', w.set, tabs);
  ok((await Promise.all(w.members.map(recorded))).every(Boolean), 'stored/links: the three records hold the links once stored');
  const was = w.members.map(recordOf);
  await recordLateLinks('tab-item', w.set, tabs);
  ok(JSON.stringify(w.members.map(recordOf)) === JSON.stringify(was), 'stored/settled: a second pass writes nothing');
}
{
  // The file as it is today: the three records from before this fix, and a plan that has moved.
  const moved = tabs.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; for (const n of q.root.children!) if (n.name === 'content') (n.bound as Record<string, string>).itemSpacing = 'space/0'; return q; });
  const w = await tabWorld();
  w.older();
  const t: UpdateTarget = { def: 'tab-item', plans: moved };
  const r = await readRecords(w.set, () => moved);
  ok(!r.edits.length && r.stamped === 30 && r.plan?.older === 30, `sheet/none #4365: a component's status reads the same three as Update file does, with no edit (${r.edits.length}, ${r.plan?.older} older)`);
  const c = await w.check(t);
  ok(!c.paths.length && c.status === 0 && c.counts.update === 30, `older/none #5984: a file an older build recorded reads 30 to update and none edited (${c.paths.length} path(s), ${JSON.stringify(c.counts)})`);
  const res = await applyUpdate(w.host, w.api, [t], previewHashOf(await previewUpdate(w.host, [t])), { yieldTo: w.yieldTo });
  const after = await w.check(t);
  ok(res.outcomes[0].updated.length === 30 && !res.outcomes[0].kept.length && after.counts.current === 30, `older/updated: the update writes all 30, keeps none, and the next check is clean (${res.outcomes[0].updated.length}, ${res.outcomes[0].kept.length}, ${JSON.stringify(after.counts)})`);

  // The set's own Label default, changed since: a linked text reads it, and that was never an edit of the layer.
  const d = await tabWorld();
  d.older();
  at(d.late[0], PATHS[2]).characters = 'Overview';
  const e = await d.check();
  ok(at(d.members[0], PATHS[2]).characters === 'Overview' && !e.paths.length, `older/new default: with the Label property's default changed, none reads as edited (${e.paths.join('; ') || 'none'})`);

  // A host that lists an instance's overrides, where a link takes the field over.
  const o = await world('tab-item', tabs);
  const m = o.members[0], icon = at(m, PATHS[0]), links = icon.componentPropertyReferences!;
  const list = (f: string[]): void => { Object.defineProperty(icon, 'overrides', { configurable: true, value: [{ id: icon.id, overriddenFields: f }] }); };
  icon.componentPropertyReferences = {}; list(['visible']);
  await writeBaseline(m);
  icon.componentPropertyReferences = links; list([]);
  const f = await o.check();
  ok(readBaseline(m)?.own?.[PATHS[0]] !== undefined && !f.paths.length, `older/overrides moved: an icon whose link took over a field it listed as overridden is not edited (${f.paths.join('; ') || 'none'})`);
}

/* ── #6146: words typed on a label that is still missing its link are the person's, until they choose Prism3's. ── */
{
  const LABEL = `${LATE[0]} › ${PATHS[2]}`;
  const typed = async (text: string) => {
    const w = await world('tab-item', tabs, LATE);
    const m = w.members.find((x) => x.name === LATE[0])!, words = at(m, PATHS[2]);
    words.characters = text;
    w.clock.t += 25 * 60_000;
    const again = await w.build();
    // What `main.ts` does after a build that added links.
    if (again.refsRelinked) await recordLateLinks('tab-item', w.set, tabs);
    return { ...w, m, words, again };
  };
  const w = await typed('My tab');
  const c = await w.check(), other = at(w.members.find((x) => x.name === LATE[1])!, PATHS[2]);
  ok(w.words.characters === 'My tab' && c.paths.join() === LABEL && c.status === 1, `typed/kept #6146: a second build keeps words typed on an unlinked label, and the check names them ("${String(w.words.characters)}"; ${c.paths.join('; ') || 'none named'})`);
  ok(!!other.componentPropertyReferences?.characters && w.again.refsRelinked === 14 && !w.again.refsUnset, `typed/others #6146: every other missing link is added, on that tab and on the two nobody typed on (${w.again.refsRelinked} of 15)`);
  await w.build();
  ok(w.words.characters === 'My tab' && (await w.check()).paths.join() === LABEL, `typed/again #6146: a third build keeps them too ("${String(w.words.characters)}")`);
  for (const handEdits of ['keep', 'overwrite'] as const) {
    const u = await typed('My tab');
    const res = await applyUpdate(u.host, u.api, [u.target], previewHashOf(await previewUpdate(u.host, [u.target])), { yieldTo: u.yieldTo, choices: { handEdits } });
    const after = await u.check(), link = at(u.m, PATHS[2]).componentPropertyReferences?.characters;
    if (handEdits === 'keep') ok(u.words.characters === 'My tab' && !link && after.paths.join() === LABEL, `typed/keep #6146: Update file with Keep leaves the words, and still names them ("${String(u.words.characters)}"; ${res.outcomes[0]?.stopped ?? 'finished'})`);
    else ok(at(u.m, PATHS[2]).characters === 'Tab' && !!link && !after.paths.length, `typed/overwrite #6146: choosing Prism3's puts its word and its link back ("${String(at(u.m, PATHS[2]).characters)}"; ${after.paths.join('; ') || 'none named'})`);
  }
  // Prism3's own words aren't somebody's, whichever of the two the label reads: what this build plans, or the property's default.
  const d = await world('tab-item', tabs, LATE), D = d.set as unknown as { componentPropertyDefinitions: Record<string, unknown>; editComponentProperty(k: string, e: { defaultValue: string }): void };
  D.editComponentProperty(Object.keys(D.componentPropertyDefinitions).find((k) => k.startsWith('label#'))!, { defaultValue: 'Overview' });
  const [plan, live] = [0, 1].map((i) => at(d.members.find((x) => x.name === LATE[i])!, PATHS[2]));
  live.characters = 'Overview';
  d.clock.t += 25 * 60_000;
  await d.build();
  ok(plan.characters !== 'My tab' && !!plan.componentPropertyReferences?.characters, 'typed/planned words #6146: a label reading what Prism3 plans gets its link, though the property\'s default has changed');
  ok(!!live.componentPropertyReferences?.characters, 'typed/default words #6146: a label reading the property\'s own default gets its link');
}
{
  // A right-to-left set is planned with the left-to-right set's words, so Arabic on an unlinked label is always somebody's.
  const rtl = (rtlSets(['checkbox-row'], componentDefs, { swapTarget: SWAP_TARGET }) as { name: string; plans: AnatomyPlan[] }[]).find((x) => x.name === 'rtl/checkbox-row')!.plans;
  const names = rtl.map(planComponentName), w = await world('rtl/checkbox-row', rtl, names);
  const label = (n: string): Layer => { const find = (l: Layer): Layer | undefined => (l.name === 'label' && l.type === 'TEXT' ? l : (l.children ?? []).map(find).find(Boolean)); return find(w.members.find((m) => m.name === n)!)!; };
  const unlinked = names.filter((n) => !label(n).componentPropertyReferences?.characters).length;
  label(names[0]).characters = 'تذكرني';
  w.clock.t += 25 * 60_000;
  await w.build();
  const linkedNow = names.filter((n) => label(n).componentPropertyReferences?.characters);
  ok(unlinked === 6 && label(names[0]).characters === 'تذكرني' && linkedNow.join('; ') === names.slice(1).join('; '), `typed/right to left #6146: Arabic typed on an unlinked label of a right-to-left set stays, and the other five are linked (${unlinked} unlinked, then "${String(label(names[0]).characters)}", ${linkedNow.length} linked)`);
}

/* ── #6146's second test: an update stores the late links of an older file while its plan still makes them, so a later plan can drop one. ── */
{
  // The plan as it moves next: the count without its link, which an older record can then no longer be proven by.
  const dropped = tabs.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: P): void => { if (n.name === 'count') { delete (n as { visibleProp?: string }).visibleProp; delete (n as { propertyRef?: unknown }).propertyRef; } (n.children as P[]).forEach(walk); }; walk(q.root); return q; });
  const w = await tabWorld();
  w.older();
  // One other tab to write, so the update has work. The three late ones are current, so it writes nothing on them.
  const one = w.members[0];
  one.setSharedPluginData('prism3', 'memberStamp', one.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, `|${'0'.repeat(16)}|`));
  const res = await applyUpdate(w.host, w.api, [w.target], previewHashOf(await previewUpdate(w.host, [w.target])), { yieldTo: w.yieldTo });
  ok(!w.late.includes(one) && res.outcomes[0].updated.join() === one.name && (await Promise.all(w.late.map(recorded))).every(Boolean), `late/stored #6146: an update of another tab stores the links an older build added on these three (${res.outcomes[0].updated.join('; ')})`);
  const c = await w.check({ def: 'tab-item', plans: dropped });
  ok(!c.paths.length && c.status === 0, `late/dropped link #6146: a later plan that drops one of those links reads no tab as edited by hand (${c.paths.join('; ') || 'none'})`);
}

/* ── A real edit on those same paths is still seen, on a member recorded late and on one recorded whole. ── */
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
const relink = (n: Layer, change: (r: Record<string, string>) => void): void => { const r = { ...n.componentPropertyReferences }; change(r); n.componentPropertyReferences = r; };
const EDITS: { id: string; path: string; whole?: true; make: (n: Layer, all: Layer) => void }[] = [
  { id: 'icon opacity', path: PATHS[0], make: (n) => { n.opacity = 0.5; } },
  { id: 'reserve color', path: PATHS[1], make: (n) => { n.fills = RED; } },
  { id: 'label color', path: PATHS[2], make: (n) => { n.fills = RED; } },
  { id: 'count opacity', path: PATHS[3], make: (n) => { n.opacity = 0.5; } },
  { id: 'another link', path: PATHS[3], make: (n, all) => { const icon = at(all, PATHS[0]).componentPropertyReferences!.visible; relink(n, (r) => { r.visible = icon; }); } },
  // On a record that holds the links only: one that doesn't can't tell a link taken off from one never placed.
  { id: 'link removed', path: PATHS[2], whole: true, make: (n) => { relink(n, (r) => { delete r.characters; }); } },
];
for (const e of EDITS) for (const how of e.whole ? ['whole'] : ['late', 'whole']) {
  const w = await tabWorld();
  if (how === 'late') w.older(); else await recordLateLinks('tab-item', w.set, tabs);
  e.make(at(w.late[1], e.path), w.late[1]);
  const c = await w.check();
  ok(c.paths.length === 1 && c.paths[0] === `${LATE[1]} › ${e.path}` && c.status === 1, `real edit/${e.id}, ${how} record: it is the one hand edit (${c.paths.join('; ') || 'none'}; ${c.status} in the status read)`);
  await recordLateLinks('tab-item', w.set, tabs);
  const kept = await w.check();
  ok(kept.paths.length === 1 && kept.paths[0] === `${LATE[1]} › ${e.path}`, `real edit/${e.id}, ${how} record: storing the links does not record the edit as built (${kept.paths.join('; ') || 'none'})`);
}

/* ── An update adds missing links on members it does not otherwise write. ── */
{
  const w = await world('tab-item', tabs, LATE);
  w.clock.t += 25 * 60_000;
  const one = w.members[0];
  one.setSharedPluginData('prism3', 'memberStamp', one.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, `|${'0'.repeat(16)}|`));
  at(one, 'content').itemSpacing = 0;
  await writeBaseline(one);
  const pre = await previewUpdate(w.host, [w.target]);
  const res = await applyUpdate(w.host, w.api, [w.target], previewHashOf(pre), { yieldTo: w.yieldTo });
  const late = LATE.map((n) => w.members.find((m) => m.name === n)!);
  ok(res.outcomes[0].updated.length === 1 && late.every((m) => linked(m).length === 4), `updated/premise: the update writes one member and adds the links on three others (${res.outcomes[0].updated.join(', ')})`);
  ok((await Promise.all(late.map(recorded))).every(Boolean), 'updated/stored: the three it only linked have the links in their records');
  const c = await w.check();
  ok(!c.paths.length && c.counts.current === 30, `updated/none: the next check reads all 30 current (${JSON.stringify(c.counts)})`);
}

/* ── Every other set: each link, alone and with the rest, left out of the record and added after. ── */
{
  const bad: string[] = [];
  let sets = 0, links = 0;
  for (const d of componentDefs) {
    if (d.figmaProperties?.emitAsComponents || !d.anatomy) continue;
    const all = plansOf(d);
    // The first member, the last, and four between them: a set's links differ by its axes, not by its size.
    const plans = [...new Set([0, 1, 2, 3, 4, 5].map((i) => Math.round((i * (all.length - 1)) / 5)))].map((i) => all[i]);
    const w = await world(d.id, plans);
    const layers = w.members.flatMap((m) => linked(m).map((n) => ({ m, n, refs: n.componentPropertyReferences! })));
    const slots = (r: Record<string, string>): string[] => Object.keys(r).filter((f) => ['visible', 'characters', 'mainComponent'].includes(f));
    const use = layers.filter((l) => slots(l.refs).length);
    if (!use.length) continue;
    sets++;
    for (const pass of [0, 1, 2]) {
      // 0: every link left out; 1 and 2: only the first, or only the last, of each layer.
      for (const l of use) { const s = slots(l.refs), gone = pass === 0 ? s : [pass === 1 ? s[0] : s[s.length - 1]]; links += gone.length; l.n.componentPropertyReferences = Object.fromEntries(Object.entries(l.refs).filter(([f]) => !gone.includes(f))); }
      for (const m of w.members) await writeBaseline(m);
      for (const l of use) l.n.componentPropertyReferences = l.refs;
      const c = await w.check();
      if (c.paths.length || c.status) bad.push(`${d.id} (${pass}): ${c.paths[0]}`);
    }
  }
  ok(sets >= 25, `every set/reach: ${sets} sets hold links, ${links} left out and added after`);
  ok(!bad.length, `every set/none #5984: none of them reads as edited by hand (${bad.length} did: ${bad.slice(0, 4).join('; ') || 'none'})`);
}

console.log(`\n${failed ? `❌ ${failed} FAILED` : '✅ ALL PASS'} — ${executed} assertions executed`);
if (failed) process.exit(1);
