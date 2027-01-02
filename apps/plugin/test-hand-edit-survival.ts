/**
 * THE HAND-EDIT SURVIVAL SUITE (#2956 point 6, owner decision 2026-10-23: keep is a guarantee) — against the shim.
 *
 *   npx tsx apps/plugin/test-hand-edit-survival.ts
 *
 * Each arm builds a set with the real executor, edits ONE kind of path on one member by hand, runs Update file with
 * Keep (the default) exactly as `main.ts` runs it (`previewUpdate`, then `applyUpdate` with the preview's hash), and
 * reads the edit back off the shim's own node. The kinds: paint, binding, geometry (an unbound padding, nested
 * corners), text, visibility, opacity, layout, a property link, structure (a reorder, a layer added by hand, a layer
 * removed by hand), the member root's own paint, and the focus ring's corners nested in a checkbox (#2943).
 *
 * Twice per kind: under a plan that changes only the member root's fill ("root"), so the edit conflicts with nothing,
 * and under one that also rewrites what the edited node holds ("overlap"), so the edit is a conflict. Keep holds both.
 * The exception is #3076's icon swaps: the dry run compares the file's icon with the plan's, not the plan's with the
 * previous plan's, so a swapped icon differs from EVERY plan and reads as a conflict under "root" too, on any update
 * that moves anything on its member. Those arms assert that reading under both plans (`… root conflict`).
 *
 * INDEPENDENCE (docs/34). Every expected value is TYPED HERE, as the designer left it, never read from the plan, the dry
 * run or the apply's report. The edit is read off the shim's node after the run. Each arm also asserts the member was
 * written (or, for a layer added or removed by hand, skipped whole), so an arm cannot pass by the update writing nothing.
 *
 * Mutations, each measured, each failing the arms it names (every arm fails under at least one):
 *   · the node's own `kept` guard dropped (`kept ? undefined : await own()` → `await own()`, `write-components.ts`)
 *     → `survival/paint overlap`, `/binding …`, `/padding …`, `/text …`, `/layout …`, `/root paint …` (11);
 *   · the `kept` guard on `claimDefaults` dropped → `survival/paint root`, `/nested corner …`, `/visibility …`,
 *     `/opacity …` (7);
 *   · #2943's `held` guard dropped from the parent's child passes → `survival/focus ring root`, `/focus ring overlap`;
 *   · #2956 point 1's reorder guard dropped → `survival/reorder root`, `/reorder overlap`;
 *   · #2956 point 1's wiring guard dropped → `survival/link root`, `/link overlap`;
 *   · the apply's skip of a member with a layer added or removed by hand dropped (`update-apply.ts`, `plan`) →
 *     `survival/layer added …`, `/layer removed …` (4);
 *   · #3076's icon swap: the instance's main left out of the as-built signature (`sig.main = null`, `member-baseline.ts`)
 *     → every `survival/icon swap …` assertion (12); the nested instance's `!kept` re-point guard dropped
 *     (`write-components.ts`) → `/icon swap …` and `/icon swap inset …`, root and overlap (4); the slot's `!kept` guard
 *     dropped → `/icon swap slot root`, `/icon swap slot overlap` (2); `slotRepoints` unwired (`update-plan.ts`) →
 *     `/icon swap slot root conflict` and `/icon swap slot overlap conflict`.
 *
 * COUNTED AND PRINTED (#6631): every kind here, made beside an edit already there, moves the count and the print a choice is held
 * by (`survival/<kind> printed`). A kind added to the table is asked too. Mutation: the variant's own path (`.`) left out of the list in
 * `editsPrintOf` → every one of them, the edit already there being printed no longer.
 *
 * "STROKES INCLUDED IN LAYOUT" (#6921). Mutations: the plan not asked in `editsOn` → `survival/strokes in layout …`, `strokes/…`; the revision not
 * asked (`since`) → `strokes/before #4599`; the plan taken as the one it was built from, moved or not → `strokes/pill to underline`, `strokes/underline to pill`;
 * a kept one recorded as it stands (`strokesKept`) → `strokes/next version`, `strokes/uneven sides`; `OWN_BOX` not asked → `strokes/own box`; the setting not written on
 * a variant's own box (`claimDefaults`) → `strokes/own box, overwritten`; one accepted earlier asked about → `strokes/accepted before`; the padding, or a grid, not asked
 * → `strokes/looks`, `strokes/grid`. `test-edits-after-stop.ts` holds a close part-way (`close/strokes in layout`).
 *
 * A MARK ON A LAYER THE UPDATE TAKES AWAY (#7100): a note, an export setting or "Ready for dev". Mutations, in `update-plan.ts` but for the last two: `marksGoing`
 * not asked → every one but `marks/untouched, …` and `marks/on a layer that …`; asked of layers that stay too → `marks/on a layer that stays`; a moved layer not told
 * apart → `marks/… moves into a new frame`; a part of another kind taken as the same one → `marks/… built as another, …`; the mark left out of `editsPrintOf` → `marks/printed`;
 * a mark left out on a variant a stopped update left part-way (`marks.includes(p)`, `editsOn`) → `marks/half-written`; a dev status counted on an instance, or
 * its own list not asked (`marksOn`, `by-hand.ts`) → `marks/whose`; the word for it dropped (`edit-list.ts`) → every `marks/…, dropped, …` and `marks/… built as another, …`.
 * PUT ON WHILE THE UPDATE RUNS, OR ON AN ICON'S OWN VECTOR (#7117). Mutations, in `run-edits.ts`: the mark not asked in `mayDrop` → every `marks/… put on during the run, …`; one the check
 * listed held too (`listed` empty) → `marks/…, dropped, overwrite`; any mark on a listed layer let go → `marks/another note during the run`; `mayRedraw` always true → `marks/… drawn again, …`.
 *
 * A LAYER ADDED, RENAMED OR DELETED IN ONE VARIANT (#6418): the variant is left, the others are written, and the set's updates stay on, through three
 * updates (`survival/stays on, …`), where each used to turn them off. Mutations: the mark written again → every one; `leftBehind` not asked in `applySet` →
 * `… listed`; its changes read off the three variants each names (`changesOn`) → `survival/holds back, …`; Use Prism3's promised for it → `…, until`; a mark an earlier Prism3 wrote read as off → `/off by an earlier Prism3`, or not cleared → the same.
 * UPDATES OFF (#2956): `/off skip` and `/off report` (a set whose updates are off is left whole and reported calmly), `/off back on` (cleared, the next
 * Update writes it again). The mark is read by its namespace and key typed here. Mutation: the apply's skip of such a set dropped → all three.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { drawnWith, strokesByHand } from './src/strokes-in';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY } from './src/member-baseline';
import { checkedSetOf, handEditsOf, previewUpdate, previewVerdict, sentOf, type UpdateTarget } from './src/update-plan';
import { applyUpdate, applyVerdict, ledgerAfter, previewHashOf, type ApplyHost } from './src/update-apply';
import { dueOf } from './src/as-built-ledger';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

type PlanNode = AnatomyPlan['root'];
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((x) => x.id === id)!, { swapTarget: SWAP_TARGET });
const planComps = (n: PlanNode): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value),
  ...(n.children ?? []).flatMap(planComps),
];
type World = { host: ApplyHost; api: Record<string, any>; set: () => Node };
/** A fresh file holding one set, built by the executor with identities on, as `test-update-apply.ts` builds it. */
/** `partly`: a set whose nested parts have words the shared stand-in's components don't, so its build names misses. */
const world = async (id: string, plans: AnatomyPlan[], extraVars: string[], partly = false): Promise<World> => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0', ...extraVars])],
    styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', BRAND_ICON, OTHER_CORE_ICON, ...plans.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(plans, api);
  if (built.misses.length && !partly) throw new Error(`premise: ${id} built with ${built.misses.length} miss(es): ${built.misses[0]}`);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { host, api, set: () => page.children.find((n) => n.type === 'COMPONENT_SET') as Node };
};
const kid = (n: Node, path: string): Node => path.split('/').reduce((a, s) => (a.children as Node[]).find((c) => c.name === s)!, n);
const bound = (n: Node, f: string): string | null => (n.boundVariables as Record<string, { id: string }> | undefined)?.[f]?.id ?? null;
const unbind = (n: Node, f: string): void => (n.setBoundVariable as (f: string, v: null) => void)(f, null);
const varId = async (w: World, name: string): Promise<string> => (await w.api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith(`/${name}`)).id;
const names = (n: Node): string[] => (n.children as Node[]).map((c) => String(c.name));
const RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
const CORNERS = ['topLeftRadius', 'topRightRadius', 'bottomLeftRadius', 'bottomRightRadius'] as const;

/** One kind of hand edit: where, how, what to read back, and the value the designer left, typed. `edits` is the path
 *  the dry run must list for it. `skipped`: a layer added or removed by hand, which every choice skips whole. */
type Kind = { kind: string; def: string; member: string; edits: string; edit: (m: Node, w: World) => void | Promise<void>; read: (m: Node) => unknown; want: unknown; skipped?: true;
  /** What the "overlap" plan also changes on the edited node, so the edit is a conflict there. */
  overlap: (q: AnatomyPlan) => void;
  /** The conflict flag the dry run must give the edit under "root", typed, for a kind whose edit differs from every
   *  plan rather than from the previous one (#3076's icon swaps), so a change to that reading fails by name. */
  rootConflict?: boolean };
const TAG_MEMBER = 'type=select, selection=unselected, size=medium, state=rest';
const BUTTON_MEMBER = planComponentName(plansOf('button').find((p) => p.root.strokeInLayout)!);
const tagNode = (q: AnatomyPlan, path: string): PlanNode => path.split('/').reduce((a: PlanNode, s) => a.children!.find((c) => c.name === s)!, q.root);
const rebindGap = (q: AnatomyPlan): void => { (tagNode(q, 'content').bound as Record<string, string>).itemSpacing = 'space/999'; };
const repaintLabelBox = (q: AnatomyPlan): void => { tagNode(q, 'content/labelCheck').paints = { ...(tagNode(q, 'content/labelCheck').paints ?? {}), fills: 'color/keep/changed' }; };
/** The brand's own icon, which the brand built and Prism3 did not (#3076): a plain component in the file, unstamped. */
const BRAND_ICON = 'icon/checkmark';
/** The core icon an "overlap" plan re-points the swapped node at, so the plan changes what the designer changed. */
const OTHER_CORE_ICON = 'icon/status-success';
const TAG_SELECTED = 'type=select, selection=selected, size=medium, state=rest';
const CHECKED = 'selection=checked, status=default, size=medium, state=rest';
const SEARCH_MEMBER = 'status=default, size=medium, state=rest';
const mainName = (n: Node): string | null => (n.mainComponent as { name?: string } | undefined)?.name ?? null;
/** Swap the instance at `path` to the brand's icon, as a designer does in Figma's instance menu. */
const swapTo = (path: string) => (m: Node, w: World): void => {
  const brand = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[]).find((c) => c.name === BRAND_ICON);
  if (!brand) throw new Error(`premise: the file holds no ${BRAND_ICON} to swap to`);
  (kid(m, path).swapComponent as (c: Node) => void)(brand);
};
/** The plan re-points `path` at another core icon: as a glyph (`nestTarget`) or as a slot's default (`swapTarget`). */
const retarget = (path: string) => (q: AnatomyPlan): void => {
  // Every member of the set gets the same rewrite; a member that draws no node at `path` (a dismissible tag) has none.
  const n = path.split('/').reduce((a: PlanNode | undefined, s) => a?.children?.find((c) => c.name === s), q.root);
  if (!n) return;
  if (n.nestTarget) n.nestTarget = OTHER_CORE_ICON; else n.swapTarget = OTHER_CORE_ICON;
};
const KINDS: Kind[] = [
  { kind: 'paint', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck', edit: (m) => { kid(m, 'content/labelCheck').fills = JSON.parse(JSON.stringify(RED)); },
    read: (m) => kid(m, 'content/labelCheck').fills, want: RED, overlap: repaintLabelBox },
  { kind: 'binding', def: 'tag', member: TAG_MEMBER, edits: 'content', edit: async (m, w) => { (kid(m, 'content').setBoundVariable as (f: string, v: { id: string }) => void)('itemSpacing', { id: await varId(w, 'space/0') }); },
    read: (m) => bound(kid(m, 'content'), 'itemSpacing'), want: 'V:space/0', overlap: rebindGap },
  { kind: 'padding', def: 'tag', member: TAG_MEMBER, edits: 'content', edit: (m) => { unbind(kid(m, 'content'), 'paddingLeft'); kid(m, 'content').paddingLeft = 3; },
    read: (m) => [kid(m, 'content').paddingLeft, bound(kid(m, 'content'), 'paddingLeft')], want: [3, null], overlap: rebindGap },
  { kind: 'nested corner', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck', edit: (m) => { for (const c of CORNERS) { unbind(kid(m, 'content/labelCheck'), c); kid(m, 'content/labelCheck')[c] = 7; } },
    read: (m) => CORNERS.map((c) => [kid(m, 'content/labelCheck')[c], bound(kid(m, 'content/labelCheck'), c)]), want: [[7, null], [7, null], [7, null], [7, null]], overlap: repaintLabelBox },
  { kind: 'text', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck/label', edit: (m) => { const t = kid(m, 'content/labelCheck/label'); t.textStyleId = ''; t.fontSize = 31; },
    read: (m) => [kid(m, 'content/labelCheck/label').textStyleId, kid(m, 'content/labelCheck/label').fontSize], want: ['', 31], overlap: repaintLabelBox },
  { kind: 'visibility', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck', edit: (m) => { kid(m, 'content/labelCheck').visible = false; },
    read: (m) => kid(m, 'content/labelCheck').visible, want: false, overlap: repaintLabelBox },
  { kind: 'opacity', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck', edit: (m) => { kid(m, 'content/labelCheck').opacity = 0.5; },
    read: (m) => kid(m, 'content/labelCheck').opacity, want: 0.5, overlap: repaintLabelBox },
  { kind: 'layout', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck', edit: (m) => { kid(m, 'content/labelCheck').layoutMode = 'VERTICAL'; },
    read: (m) => kid(m, 'content/labelCheck').layoutMode, want: 'VERTICAL', overlap: repaintLabelBox },
  // #6921: "Strokes included in layout", on where Prism3 has it off and off where it has it on. The variant itself is one of them.
  { kind: 'strokes in layout on (#6921)', def: 'tag', member: TAG_MEMBER, edits: 'content', edit: (m) => { kid(m, 'content').strokesIncludedInLayout = true; },
    read: (m) => kid(m, 'content').strokesIncludedInLayout, want: true, overlap: rebindGap },
  { kind: 'strokes in layout off (#6921)', def: 'button', member: BUTTON_MEMBER, edits: '.', edit: (m) => { m.strokesIncludedInLayout = false; },
    read: (m) => m.strokesIncludedInLayout, want: false, overlap: () => { /* the root's fill is what both plans change */ } },
  { kind: 'link', def: 'tag', member: TAG_MEMBER, edits: 'content/labelCheck/label', edit: (m) => { kid(m, 'content/labelCheck/label').componentPropertyReferences = {}; },
    read: (m) => kid(m, 'content/labelCheck/label').componentPropertyReferences, want: {}, overlap: repaintLabelBox },
  { kind: 'reorder', def: 'tag', member: TAG_MEMBER, edits: 'content', edit: (m) => { (kid(m, 'content').insertChild as (i: number, c: Node) => void)(0, kid(m, 'content/labelCheck')); },
    read: (m) => names(kid(m, 'content')), want: ['labelCheck', 'leadingVisual'], overlap: rebindGap },
  { kind: 'layer added', def: 'tag', member: TAG_MEMBER, edits: 'content/note', skipped: true,
    edit: (m, w) => { const f = w.api.createFrame() as Node; f.name = 'note'; (kid(m, 'content').appendChild as (c: Node) => void)(f); },
    read: (m) => names(kid(m, 'content')), want: ['leadingVisual', 'labelCheck', 'note'], overlap: rebindGap },
  { kind: 'layer removed', def: 'tag', member: TAG_MEMBER, edits: 'content/leadingVisual', skipped: true,
    edit: (m) => { (kid(m, 'content/leadingVisual').remove as () => void)(); },
    read: (m) => names(kid(m, 'content')), want: ['labelCheck'], overlap: rebindGap },
  { kind: 'root paint', def: 'tag', member: TAG_MEMBER, edits: '.', edit: (m) => { m.fills = JSON.parse(JSON.stringify(RED)); },
    read: (m) => m.fills, want: RED, overlap: () => { /* the root's fill is what both plans change */ } },
  // #2943's case: the focus ring nested in a checked, focus-visible checkbox, its corners unbound and squared by hand.
  { kind: 'focus ring', def: 'checkbox-control', member: 'selection=checked, status=default, size=medium, state=focus-visible', edits: 'focusRing',
    edit: (m) => { for (const c of CORNERS) { unbind(kid(m, 'focusRing'), c); kid(m, 'focusRing')[c] = 0; } },
    read: (m) => CORNERS.map((c) => [kid(m, 'focusRing')[c], bound(kid(m, 'focusRing'), c)]), want: [[0, null], [0, null], [0, null], [0, null]],
    overlap: (q) => { const r = q.root.children!.find((c) => c.name === 'focusRing'); if (r) r.paints = { ...(r.paints ?? {}), strokes: 'color/keep/changed' }; } },
  // A DESIGNER'S ICON SWAP (#3076, owner decision 2026-11-18 A, both): the icon inside a generated component swapped by
  // hand to the brand's own icon, which Prism3 never built. One arm per shape a component holds an icon in: a glyph
  // that is a nested instance (Tag's check), a glyph inset in a frame (Checkbox's check), and a slot whose default a
  // property names (Search field's clear). "overlap" re-points the same node at another core icon, the case of an
  // engine that changes the glyph it draws there, so the swap is a conflict. Under "root" it is a conflict as well: the
  // swapped icon differs from what every plan names, and that plan moves the member (`rootConflict`).
  { kind: 'icon swap (#3076)', def: 'tag', member: TAG_SELECTED, edits: 'content/labelCheck/checkGlyph', edit: swapTo('content/labelCheck/checkGlyph'),
    read: (m) => mainName(kid(m, 'content/labelCheck/checkGlyph')), want: BRAND_ICON, overlap: retarget('content/labelCheck/checkGlyph'), rootConflict: true },
  { kind: 'icon swap inset (#3076)', def: 'checkbox-control', member: CHECKED, edits: 'checkGlyph/glyph', edit: swapTo('checkGlyph/glyph'),
    read: (m) => mainName(kid(m, 'checkGlyph/glyph')), want: BRAND_ICON, overlap: retarget('checkGlyph/glyph'), rootConflict: true },
  { kind: 'icon swap slot (#3076)', def: 'search-field', member: SEARCH_MEMBER, edits: 'control/trailingVisual', edit: swapTo('control/trailingVisual'),
    read: (m) => mainName(kid(m, 'control/trailingVisual')), want: BRAND_ICON, overlap: retarget('control/trailingVisual'), rootConflict: true },
];

console.log('hand-edit survival (#2956 point 6) — every kind of hand edit, Update with Keep, read back byte-identical\n');
for (const k of KINDS) for (const plan of ['root', 'overlap'] as const) {
  const plans = plansOf(k.def);
  const w = await world(k.def, plans, ['color/keep/changed', 'space/999']);
  const member = (): Node => (w.set().children as Node[]).find((m) => m.name === k.member)!;
  await k.edit(member(), w);
  const next = plans.map((p) => {
    const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
    q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' };
    if (plan === 'overlap') k.overlap(q);
    return q;
  });
  const targets: UpdateTarget[] = [{ def: k.def, plans: next }];
  const pre = await previewUpdate(w.host, targets);
  const listed = pre.sets[0].handEdits.filter((h) => h.member === k.member).map((h) => h.path);
  // Under "overlap" the plan also changes the edited node, so the dry run reads the edit as a conflict: Keep is then
  // holding the edit against a write the update wanted to make, not merely leaving a node the plan never touched.
  if (plan === 'overlap' && !k.skipped) {
    const h = pre.sets[0].handEdits.find((x) => x.member === k.member && x.path === k.edits);
    ok(h?.conflict === true, `survival/${k.kind} overlap conflict: the dry run reads the edit as a conflict (${JSON.stringify(h)})`);
  }
  if (plan === 'root' && k.rootConflict !== undefined) {
    const h = pre.sets[0].handEdits.find((x) => x.member === k.member && x.path === k.edits);
    ok(h?.conflict === k.rootConflict,
      `survival/${k.kind} root conflict: the dry run reads the edit as ${k.rootConflict ? 'a conflict, since the icon differs from what every plan names' : 'no conflict'} (${JSON.stringify(h)})`);
  }
  const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: 'keep' } });
  const o = res.outcomes[0];
  const now = JSON.stringify(k.read(member()));
  // The member was acted on: written in place around the edit, or skipped whole for a layer added or removed by hand.
  const acted = k.skipped ? o.skipped.some((x) => x.member === k.member) && !o.updated.includes(k.member) : o.updated.includes(k.member);
  ok(listed.includes(k.edits) && acted && now === JSON.stringify(k.want),
    `survival/${k.kind} ${plan}: the edit on ${k.edits} reads as the designer left it (${now}; listed ${JSON.stringify(listed)}; ${k.skipped ? 'skipped' : 'updated'} ${acted})`);
}

// ── COUNTED, SO PRINTED (#6631) ── a Keep, Overwrite or Accept is held only while the set's print reads the same, so an edit the
// check counts and the print misses is written over. Another variant is edited first: the print has to tell the two apart.
for (const k of KINDS) {
  const plans = plansOf(k.def), w = await world(k.def, plans, []);
  const t: UpdateTarget = { def: k.def, plans };
  const members = w.set().children as Node[];
  members.find((m) => m.name !== k.member)!.opacity = 0.5;
  const read = async () => { const c = checkedSetOf((await previewUpdate(w.host, [t])).sets[0], k.def); return { n: c.handEdited, edits: c.edits, pass: (await handEditsOf(w.host, t))?.edits }; };
  const was = await read();
  await k.edit(members.find((m) => m.name === k.member)!, w);
  const is = await read();
  ok(was.n === 1 && is.n === 2 && was.edits !== '' && is.edits !== was.edits && was.pass === was.edits && is.pass === is.edits,
    `survival/${k.kind} printed: counted as one more hand edit, it reads as other edits, in the check and in the pass after load (${was.n} → ${is.n}; ${was.edits} → ${is.edits}; pass ${was.pass} → ${is.pass})`);
}

// ── "EXPOSE PROPERTIES" TURNED OFF ON A NESTED PART (#7025) ── on one variant of every component that has such a part. Keep and Accept hold it,
// through the next update too, and Overwrite turns it back on. The plan each update writes changes the root's fill alone. The list is typed, as a part no longer asked about would go unseen.
// Mutation: the `keptIds` line dropped from the exposure write (`write-components.ts`) → every `/exposed off … kept` and `… accepted`.
const EXPOSED = componentDefs.flatMap((d) => {
  const all = plansOf(d.id), at = (n: PlanNode, path: string): string[] => (n.children ?? []).flatMap((c) => [...(c.nestExpose?.length ? [`${path}${c.name}`] : []), ...at(c, `${path}${c.name}/`)]);
  const p = all.find((x) => at(x.root, '').length);
  return p ? [{ def: d.id, plans: [p, ...all.filter((x) => x !== p).slice(0, 1)], part: at(p.root, '')[0] }] : [];
});
ok(['checkbox-row', 'radio-row', 'switch-row', 'text-field', 'select', 'checkbox-group'].every((id) => EXPOSED.some((e) => e.def === id)), `survival/exposed off, asked of every component with such a part (${EXPOSED.length}: ${EXPOSED.map((e) => e.def).join(', ')})`);
for (const e of EXPOSED) {
  const paint = (v: string) => e.plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: v }; return q; });
  const name = planComponentName(e.plans[0]), seen: string[] = [];
  for (const choice of ['keep', 'accept', 'overwrite'] as const) {
    const w = await world(e.def, e.plans, ['color/keep/changed', 'color/keep/later'], true);
    const members = w.set().children as Node[], part = kid(members.find((m) => m.name === name)!, e.part);
    if (part.isExposedInstance !== true) throw new Error(`premise: ${e.def} ${e.part} was not built exposed`);
    const calm = (await previewUpdate(w.host, [{ def: e.def, plans: paint('color/keep/changed') }])).sets[0].handEdits.length;
    part.isExposedInstance = false;
    const once = async (v: string) => { const t = [{ def: e.def, plans: paint(v) }], pre = await previewUpdate(w.host, t), r = await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits: choice } }); return { pre: pre.sets[0], o: r.outcomes[0] }; };
    const a = await once('color/keep/changed'), first = part.isExposedInstance, b = await once('color/keep/later');
    const listed = a.pre.handEdits.length === 1 && a.pre.handEdits[0].member === name && a.pre.handEdits[0].path === e.part, wrote = [a, b].every((x) => x.o.updated.includes(name) && !x.o.content.some((c) => c.includes('nestExpose')));
    const stays = first === false && part.isExposedInstance === false;
    if (calm || !listed || !wrote || (choice === 'overwrite' ? first !== true || b.pre.handEdits.length : !stays)) seen.push(`${choice}: ${JSON.stringify({ calm, listed: a.pre.handEdits.map((h) => h.path), first, then: part.isExposedInstance, updated: [a.o.updated.length, b.o.updated.length], content: [...a.o.content, ...b.o.content].slice(0, 2) })}`);
  }
  for (const [choice, word] of [['keep', 'kept'], ['accept', 'accepted'], ['overwrite', 'put back']] as const) { const bad = seen.find((x) => x.startsWith(choice)); ok(!bad, `survival/exposed off ${word} (${e.def}, ${e.part}) #7025${bad ? `: ${bad}` : ''}`); }
}

// ── A NOTE, AN EXPORT SETTING OR "READY FOR DEV" ON A LAYER THE UPDATE TAKES AWAY (#7100) ── no record holds one, and the layer takes it along. The plans here drop
// Tag's `leadingVisual`, or build it as another kind of layer. What was set is typed here and read off the node.
{
  const plans = plansOf('tag'), ICON = 'leadingVisual', BOX = 'labelCheck', clone = (p: AnatomyPlan): AnatomyPlan => JSON.parse(JSON.stringify(p));
  const without = (l: string) => plans.map((p) => { const q = clone(p), c = tagNode(q, 'content'); c.children = c.children!.filter((x) => x.name !== l); return q; });
  const another = (l: string) => plans.map((p) => { const q = clone(p), n = tagNode(q, `content/${l}`), was = n.type; const gone = n as unknown as Record<string, unknown>; for (const k of Object.keys(gone)) if (!['name', 'children', 'bound'].includes(k)) delete gone[k]; n.type = was === 'FRAME' ? 'TEXT' : 'FRAME'; n.children = []; n.bound = {}; return q; });
  const into = plans.map((p) => { const q = clone(p), c = tagNode(q, 'content'), kids = c.children!; c.children = [{ name: 'group', type: 'FRAME', bound: {}, children: [kids.find((x) => x.name === 'labelCheck')!] } as unknown as PlanNode, ...kids.filter((x) => x.name !== 'labelCheck')]; return q; });
  const painted = plans.map((p) => { const q = clone(p); q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  // The note and the export setting go on the icon, an instance; the dev status on the label's box, since an instance has none of its own.
  const MARKS: [string, string, unknown, string, string][] = [['a note', 'annotations', [{ label: 'Ask first' }], 'Annotation', ICON], ['an export setting', 'exportSettings', [{ format: 'PNG' }], 'Export settings', ICON], ['Ready for dev', 'devStatus', { type: 'READY_FOR_DEV' }, 'Ready for dev', BOX]];
  const fresh = async (): Promise<{ w: World; at: () => Node }> => { const w = await world('tag', plans, ['color/keep/changed']); return { w, at: () => (w.set().children as Node[]).find((m) => m.name === TAG_MEMBER)! }; };
  const go = async (w: World, to: AnatomyPlan[], handEdits: 'keep' | 'overwrite' | 'accept' = 'keep', during?: () => void, def = 'tag') => {
    let k = 0;
    const t = [{ def, plans: to }], pre = await previewUpdate(w.host, t, undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, true);
    const all = await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits }, ...(during ? { chunk: 1, yieldTo: async () => { if (++k === 3) during(); } } : {}) });
    return { pre: pre.sets[0], listed: pre.sets[0].handEdits.map((h) => `${h.member} ${h.path}`), o: all.outcomes[0], all };
  };
  for (const [how, to] of [['dropped', without], ['built as another', another]] as const) {
    for (const [what, field, value, word, name] of MARKS) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
      const { w, at } = await fresh(), layer = kid(at(), `content/${name}`), mine = JSON.stringify([`${TAG_MEMBER} content/${name}`]);
      layer[field] = JSON.parse(JSON.stringify(value));
      const r = await go(w, to(name), choice), there = !layer.removed && (kid(at(), 'content').children as Node[]).includes(layer) && JSON.stringify(layer[field]) === JSON.stringify(value);
      const said = (r.pre.editList ?? []).map((e) => [e.id, e.layer, e.fields.map((f) => f.what)]);
      ok(JSON.stringify(r.listed) === mine && there === (choice !== 'overwrite') && r.o.updated.length === plans.length - (choice === 'overwrite' ? 0 : 1) && JSON.stringify(said) === JSON.stringify([[layer.id, name, [word]]]),
        `marks/${what}, ${how}, ${choice} #7100: the check names that layer alone, and it ${choice === 'overwrite' ? 'goes' : 'stays with it'} (${JSON.stringify(r.listed)}; there ${there}; ${r.o.updated.length} updated; ${JSON.stringify(said)})`);
    }
    const { w } = await fresh(), r = await go(w, to(ICON));
    ok(!r.listed.length && r.o.updated.length === plans.length, `marks/untouched, ${how} #7100: a set nobody marked reads as unedited, and takes the update whole (${r.listed.length}; ${r.o.updated.length})`);
  }
  // PUT ON WHILE THE UPDATE RUNS (#7117), on a variant it hasn't reached. The check couldn't list it, so no choice was made over it: it stays under each.
  for (const [how, to] of [['dropped', without], ['built as another', another]] as const) for (const [what, field, value, , name] of MARKS) for (const choice of ['keep', 'overwrite'] as const) {
    const { w } = await fresh(), last = (w.set().children as Node[]).at(-1)!, layer = kid(last, `content/${name}`);
    const r = await go(w, to(name), choice, () => { layer[field] = JSON.parse(JSON.stringify(value)); }), there = !layer.removed && (kid(last, 'content').children as Node[]).includes(layer);
    const next = (await previewUpdate(w.host, [{ def: 'tag', plans: to(name) }])).sets[0].handEdits.map((h) => `${h.member} ${h.path}`);
    ok(!r.listed.length && there && JSON.stringify(layer[field]) === JSON.stringify(value) && r.o.meanwhile?.left.join() === String(last.name) && r.o.updated.length === plans.length - 1 && next.join() === `${String(last.name)} content/${name}`,
      `marks/${what} put on during the run, ${how}, ${choice} #7117: it stays with its layer, the result names that variant, and the next check lists it (there ${there}; ${r.o.meanwhile?.left.join() || 'not named'}; ${r.o.updated.length} updated; ${next.join() || 'not listed'})`);
  }
  {
    // Overwrite takes the note its check listed. Another put in its place during the run is not the one somebody chose over.
    const { w } = await fresh(), last = (w.set().children as Node[]).at(-1)!, layer = kid(last, `content/${ICON}`);
    layer.annotations = [{ label: 'Ask first' }];
    const r = await go(w, without(ICON), 'overwrite', () => { layer.annotations = [{ label: 'Ask twice' }]; });
    ok(r.listed.length === 1 && !layer.removed && r.o.meanwhile?.left.join() === String(last.name), `marks/another note during the run, overwrite #7117: the new one stays (${r.listed.length} listed; ${layer.removed ? 'gone' : 'there'}; ${r.o.meanwhile?.left.join() || 'not named'})`);
  }
  // ON AN ICON'S OWN VECTOR (#7117), which the update draws again where the drawing changes. The check can't tell which change, so it lists nothing.
  for (const [what, field, value] of MARKS.slice(0, 2)) for (const choice of ['keep', 'overwrite'] as const) for (const changed of [true, false]) {
    const tips = plansOf('tooltip'), w = await world('tooltip', tips, ['color/keep/changed'], true), glyphs = (n: Node): Node[] => [...(n.type === 'FRAME' && /Glyph$/.test(String(n.name)) ? [n] : []), ...(n.type === 'INSTANCE' ? [] : ((n.children ?? []) as Node[]).flatMap(glyphs))];
    const to = tips.map((p) => { const q = clone(p), walk = (n: PlanNode): void => { if (changed && n.type === 'GLYPH') n.glyphSvg = n.glyphSvg!.replace(/ d="[^"]*"/, ' d="M0 0L12 0L12 6L0 6Z"'); n.children.forEach(walk); }; walk(q.root); q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
    const members = w.set().children as Node[], m = members[0], frame = glyphs(m)[0], vector = (frame.children as Node[])[0], count = (frame.children as Node[]).length, before = members.map((x) => (glyphs(x)[0].children as Node[])[0]);
    vector[field] = JSON.parse(JSON.stringify(value));
    const r = await go(w, to, choice, undefined, 'tooltip'), there = (frame.children as Node[]).includes(vector), redrawn = members.filter((x, i) => (glyphs(x)[0].children as Node[])[0] !== before[i]).length;
    const said = applyVerdict(r.all).lines.filter((l) => l.includes(String(m.name)) && /annotation or an export setting/.test(l));
    ok(!r.listed.length && there && (frame.children as Node[]).length === count && JSON.stringify(vector[field]) === JSON.stringify(value) && redrawn === (changed ? members.length - 1 : 0) && r.o.updated.length === members.length - (changed ? 1 : 0) && said.length === (changed ? 1 : 0),
      `marks/${what} on an icon's own vector, ${changed ? 'drawn again' : 'the drawing unchanged'}, ${choice} #7117: ${changed ? 'the drawing stays with it, the result names that variant, and the others take the new one' : 'every variant is updated and nothing is named'} (there ${there}; ${redrawn} redrawn; ${r.o.updated.length} updated; ${said.join() || 'not named'})`);
  }
  {
    // On a layer inside the one that goes.
    const { w, at } = await fresh(), q = plans.map((p) => { const c = clone(p), n = tagNode(c, 'content'); n.children = n.children!.filter((x) => x.name !== 'labelCheck'); return c; }), layer = kid(at(), 'content/labelCheck/label');
    layer.annotations = [{ label: 'Ask first' }];
    const r = await go(w, q);
    ok(JSON.stringify(r.listed) === JSON.stringify([`${TAG_MEMBER} content/labelCheck/label`]) && !layer.removed && names(kid(at(), 'content')).includes('labelCheck'), `marks/inside a layer that goes #7100: listed, and both stay (${JSON.stringify(r.listed)})`);
  }
  for (const [how, to] of [['stays', painted], ['moves into a new frame', into]] as const) {
    // A layer the update keeps, or moves, keeps what is on it, so that is no edit.
    const { w, at } = await fresh(), layer = kid(at(), 'content/labelCheck');
    for (const [, field, value] of MARKS) layer[field] = JSON.parse(JSON.stringify(value));
    const r = await go(w, to);
    ok(!r.listed.length && r.o.updated.length === plans.length && !layer.removed && MARKS.every(([, f, v]) => JSON.stringify(layer[f]) === JSON.stringify(v)), `marks/on a layer that ${how} #7100: isn't listed, and is still there after the update (${JSON.stringify(r.listed)}; ${r.o.updated.length} updated)`);
  }
  {
    // What a component has, each of its instances shows: that is nobody's mark on the variant. What Figma lists as set on the instance is.
    const { w, at } = await fresh(), layer = kid(at(), `content/${ICON}`), set = (l: unknown): void => { Object.defineProperty(layer, 'overrides', { configurable: true, value: l }); };
    layer.annotations = [{ label: 'On the icon' }];
    set([]);
    const t = [{ def: 'tag', plans: without(ICON) }], shown = (await previewUpdate(w.host, t)).sets[0].handEdits.length;
    set([{ id: layer.id, overriddenFields: ['annotations'] }]);
    const own = (await previewUpdate(w.host, t)).sets[0].handEdits.length;
    Object.defineProperty(layer, 'annotations', { configurable: true, get: () => { throw new Error('in get_annotations: no answer'); } });
    const unsaid = (await previewUpdate(w.host, t)).sets[0].handEdits.length;
    layer.devStatus = { type: 'READY_FOR_DEV' };
    const status = (await previewUpdate(w.host, t)).sets[0].handEdits.length;
    ok(layer.type === 'INSTANCE' && shown === 0 && own === 1 && unsaid === 0 && status === 0, `marks/whose #7100: a note the icon's own component has isn't listed, one set on the instance is, and neither is one Figma won't read or a dev status, which is its component's (${shown}, ${own}, ${unsaid}, ${status})`);
  }
  {
    // An update that stopped part-way through the variant left its mark there. What differs from the record is then the update's own, and this isn't.
    const { w, at } = await fresh(), layer = kid(at(), `content/${ICON}`);
    layer.annotations = [{ label: 'Ask first' }];
    (at().setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'memberUpdating', '[]');
    const r = await go(w, without(ICON));
    ok(JSON.stringify(r.listed) === JSON.stringify([`${TAG_MEMBER} content/${ICON}`]) && !layer.removed, `marks/half-written #7100: on a variant a stopped update left part-way, the note is still listed and kept (${JSON.stringify(r.listed)}; ${layer.removed ? 'gone' : 'there'})`);
  }
  {
    // A choice is for the note it was made over. The pass after load prints the same as the check.
    const { w, at } = await fresh(), t: UpdateTarget = { def: 'tag', plans: without(ICON) }, layer = kid(at(), `content/${ICON}`);
    const read = async () => { const p = await previewUpdate(w.host, [t]); return { edits: checkedSetOf(p.sets[0], 'tag').edits, hash: p.sets[0].previewHash, pass: (await handEditsOf(w.host, t))! }; };
    layer.annotations = [{ label: 'Ask first' }];
    const a = await read();
    layer.annotations = [{ label: 'Ask Sam' }];
    const b = await read();
    ok(a.edits !== '' && a.edits !== b.edits && a.hash !== b.hash && a.pass.edits === a.edits && b.pass.edits === b.edits && b.pass.edited === 1, `marks/printed #7100: another note on the same layer reads as another edit, in the check and in the pass after load (${a.edits} → ${b.edits}; pass ${a.pass.edits} → ${b.pass.edits})`);
  }
}

// ── "STROKES INCLUDED IN LAYOUT" (#6921) ── no record holds it, so the plan and the variant's stamp say whose it is: Prism3 has drawn it as its
// plan has it since EXECUTOR_REVISION 76 (#4599), and had it off before. Tag's own box has it on, and its `content` off.
{
  const plans = plansOf('tag'), next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  const ON = planComponentName(plans.find((p) => p.root.strokeInLayout && !tagNode(p, 'content').strokeInLayout)!);
  type Data = { getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void };
  const aged = async (rev?: number) => {
    const w = await world('tag', plans, ['color/keep/changed']);
    for (const m of w.set().children as unknown as (Node & Data)[]) {
      if (rev) m.setSharedPluginData('prism3', STAMP_KEY, m.getSharedPluginData('prism3', STAMP_KEY).replace(/\d+$/, String(rev)));
    }
    return { w, at: (name: string) => (w.set().children as Node[]).find((m) => m.name === name)! };
  };
  const run = async (w: World, handEdits: 'keep' | 'overwrite' | 'accept', to = next) => {
    const t = [{ def: 'tag', plans: to }], pre = await previewUpdate(w.host, t);
    return { listed: pre.sets[0].handEdits.map((h) => `${h.member} ${h.path}`).sort(), o: (await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits } })).outcomes[0] };
  };
  const at = (m: Node): unknown => m.strokesIncludedInLayout;
  {
    const { w, at: of } = await aged();
    of(ON).strokesIncludedInLayout = false;
    kid(of(ON), 'content').strokesIncludedInLayout = true;
    const mine = JSON.stringify([`${ON} .`, `${ON} content`]), kept = (): boolean => at(of(ON)) === false && at(kid(of(ON), 'content')) === true;
    const a = await run(w, 'keep'), first = kept(), b = await run(w, 'keep', plans);
    ok(JSON.stringify(a.listed) === mine && first && a.o.updated.length === plans.length, `strokes/both ways #6921: an update lists and keeps the setting somebody changed, on and off, and no other (${JSON.stringify(a.listed)}; ${a.o.updated.length} updated)`);
    ok(JSON.stringify(b.listed) === mine && kept(), `strokes/again #6921: and the next one does (${JSON.stringify(b.listed)})`);
    await run(w, 'overwrite');
    ok(at(of(ON)) === true && at(kid(of(ON), 'content')) === false && (await run(w, 'keep', plans)).listed.length === 0, `strokes/overwrite #6921: Overwrite puts Prism3's back, and nothing reads as edited after (${String(at(of(ON)))}, ${String(at(kid(of(ON), 'content')))})`);
  }
  {
    // Over two versions: what the first one kept is still an edit to the second, and none once it's put back.
    const w = await world('tag', plans, ['color/keep/changed']), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
    of().strokesIncludedInLayout = false;
    await run(w, 'keep');
    const b = await run(w, 'keep', plans), kept = at(of());
    of().strokesIncludedInLayout = true;
    const c = await run(w, 'keep');
    ok(b.listed.join('|') === `${ON} .` && kept === false && !c.listed.length, `strokes/next version #6921: the next version lists and keeps it too, and not once it's put back by hand (${JSON.stringify(b.listed)}; ${String(kept)}; ${JSON.stringify(c.listed)})`);
  }
  {
    // Accepted, it's as built: the next check counts nothing, a new version still keeps it (#6969), and turned back, it's Prism3's again.
    const w = await world('tag', plans, ['color/keep/changed']), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
    of().strokesIncludedInLayout = false;
    await run(w, 'accept');
    const quiet = (await previewUpdate(w.host, [{ def: 'tag', plans: next }])).sets[0].handEdits.length, b = await run(w, 'keep', plans), kept = at(of());
    const still = (await previewUpdate(w.host, [{ def: 'tag', plans }])).sets[0].handEdits.length;
    ok(quiet === 0 && b.listed.join('|') === `${ON} .` && kept === false && still === 0, `strokes/accepted #6921: accepted, it reads as built, and the next version keeps it (${quiet}, ${JSON.stringify(b.listed)}, ${String(kept)}, ${still})`);
  }
  {
    // A brand's lever moves the setting itself: Tag's pill has it on, and its underline off. Nobody touched the set, so nothing reads as edited,
    // either way. Turned on for `content`, where neither has it, it's still somebody's.
    const line = figmaAnatomySet(materializeForBrand(componentDefs.find((x) => x.id === 'tag')!, { id: 'x', primary: { l: 0.55, c: 0.15, h: 262 }, tagStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
    const off = (l: AnatomyPlan[]): number => l.filter((p) => p.root.strokeInLayout).length;
    for (const [what, a, b] of [['pill to underline', plans, line], ['underline to pill', line, plans]] as const) {
      const w = await world('tag', a, [...new Set(b.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))]), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
      const quiet = (await previewUpdate(w.host, [{ def: 'tag', plans: b }])).sets[0].handEdits.length;
      kid(of(), 'content').strokesIncludedInLayout = true;
      const r = await run(w, 'keep', b);
      ok(off(a) !== off(b) && quiet === 0 && r.listed.join('|') === `${ON} content` && at(kid(of(), 'content')) === true, `strokes/${what} #6921: an untouched set reads as untouched when its brand moves the setting, and a person's is still found (${off(a)} on, then ${off(b)}; ${quiet}; ${JSON.stringify(r.listed)})`);
    }
  }
  {
    // A variant's own box with no stroke (review of #7022): until revision 135 an update never turned the setting off there, so a Badge that lost
    // its border still has it on. Nobody's edit, before an update or after one, and one somebody turns on now is.
    const badges = plansOf('badge'), more = badges.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
    const w = await world('badge', badges, ['color/keep/changed']), all = (): (Node & Data)[] => w.set().children as never, bare = all().filter((m) => !(m.strokes as unknown[]).length);
    for (const m of all()) m.setSharedPluginData('prism3', STAMP_KEY, m.getSharedPluginData('prism3', STAMP_KEY).replace(/\d+$/, '130'));
    for (const m of bare) m.strokesIncludedInLayout = true;
    const count = async (l: AnatomyPlan[]): Promise<number> => (await previewUpdate(w.host, [{ def: 'badge', plans: l }])).sets[0].handEdits.length;
    const update = async (l: AnatomyPlan[], handEdits: 'keep' | 'overwrite') => { const t = [{ def: 'badge', plans: l }], pre = await previewUpdate(w.host, t); return (await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits } })).outcomes[0]; };
    const was = [await count(badges), await count(more)], o = await update(badges, 'keep'), after = await count(badges);
    ok(bare.length > 0 && was.join() === '0,0' && o.updated.length === badges.length && after === 0 && bare.every((m) => at(m) === false), `strokes/own box #6921: ${bare.length} untouched Badges an earlier build left it on read as untouched, before and after an update that turns it off (${was.join()}; ${o.updated.length} updated; ${after}; ${bare.filter((m) => at(m)).length} still on)`);
    bare[0].strokesIncludedInLayout = true;
    const mine = await count(badges);
    await update(more, 'overwrite');
    ok(mine === 1 && at(bare[0]) === false && await count(more) === 0, `strokes/own box, overwritten #6921: turned on by hand after that it is an edit, and Overwrite turns it off (${mine}; ${String(at(bare[0]))}; ${await count(more)})`);
  }
  {
    // Sides of different weights, as Tag's underline has: once the plan moves the layer can't say, but an edit a run kept is on record.
    const line = figmaAnatomySet(materializeForBrand(componentDefs.find((x) => x.id === 'tag')!, { id: 'x', primary: { l: 0.55, c: 0.15, h: 262 }, tagStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
    const fill = (v: string): AnatomyPlan[] => line.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: v }; return q; });
    const w = await world('tag', line, ['color/keep/changed', 'space/999']), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
    of().strokesIncludedInLayout = true;
    const [one, a, b] = [await run(w, 'keep', line), await run(w, 'keep', fill('color/keep/changed')), await run(w, 'keep', fill('space/999'))];
    ok([one, a, b].every((r) => r.listed.join('|') === `${ON} .`) && one.o.updated.length > 0 && at(of()) === true,
      `strokes/uneven sides #6921: one a run has kept is still kept by the next two versions (${one.o.updated.length} updated first; ${JSON.stringify([one.listed, a.listed, b.listed])}; ${String(at(of()))})`);
  }
  {
    // Owner decision A on #7022: where nobody can say, the update writes Prism3's and names the variants, on one line in the check and the result.
    const line = figmaAnatomySet(materializeForBrand(componentDefs.find((x) => x.id === 'tag')!, { id: 'x', primary: { l: 0.55, c: 0.15, h: 262 }, tagStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
    const more = line.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
    const said = async (w: World, to: AnatomyPlan[]) => {
      const t = [{ def: 'tag', plans: to }], pre = await previewUpdate(w.host, t), res = await applyUpdate(w.host, w.api as any, t, previewHashOf(pre), { choices: { handEdits: 'keep' } });
      const of = (l: string[]): string[] => l.filter((x) => x.includes('"Strokes included in layout"'));
      return { edits: pre.sets[0].handEdits.length, unsure: pre.sets[0].strokesUnsure ?? [], check: of(previewVerdict(pre).lines), result: of(applyVerdict(res).lines) };
    };
    const w = await world('tag', line, ['color/keep/changed']), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
    const quiet = await said(w, line);
    of().strokesIncludedInLayout = true;
    const one = await said(w, more), after = await said(w, more);
    ok(!quiet.check.length && one.edits === 0 && at(of()) === false && one.check.length === 1 && one.check[0].includes(`to change on 1 variant, and`) && one.check[0].includes(ON) && one.result.length === 1 && one.result[0].includes(`changed on 1 variant, and`) && one.result[0].includes(ON) && !after.check.length && !after.result.length,
      `strokes/named #6921: one it can't tell about is written, and named in the check and the result, and not again (${JSON.stringify([quiet.check, one, after.check, after.result])})`);
    // A run that stops part-way: the variants it has changed by then are named, and no others, since the run that finishes finds Prism3's value on them.
    for (const after of [1, 3, 8]) {
      const s = await world('tag', line, ['color/keep/changed']), five = (s.set().children as Node[]).slice(0, 5);
      for (const m of five) m.strokesIncludedInLayout = true;
      const t = [{ def: 'tag', plans: more }], pre = await previewUpdate(s.host, t);
      let n = 0;
      const res = await applyUpdate(s.host, s.api as any, t, previewHashOf(pre), { chunk: 1, yieldTo: async () => { if (++n >= after) throw new Error('the host stopped'); }, choices: { handEdits: 'keep' } });
      const v = applyVerdict(res).lines.filter((l) => l.includes('"Strokes included in layout"')), changed = five.filter((m) => at(m) === false).map((m) => m.name), o = res.outcomes[0];
      ok(!!o.stopped && pre.sets[0].strokesUnsure?.length === 5 && changed.length > 0 && JSON.stringify(o.strokesUnsure ?? []) === JSON.stringify(changed) && v.length === 1 && v[0].includes(`changed on ${changed.length} variant`),
        `strokes/named, stopped at ${after} #6921: the result names each variant it had changed (${changed.length} changed, ${o.updated.length} finished; ${JSON.stringify(o.strokesUnsure)}; ${v.length} line)`);
    }
    const x = await world('tag', line, [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))]), many = await said(x, plans);
    ok(many.unsure.length > 3 && many.check.length === 1 && many.result.length === 1 && [...many.check, ...many.result].every((l) => l.endsWith(` and ${many.unsure.length - 3} more.`)), `strokes/named, one line #6921: ${many.unsure.length} variants take one line, three of them by name (${JSON.stringify(many.result)})`);
  }
  {
    // Accepted with a build that recorded nothing of the setting, and the brand's lever moved it: the layer was left as it was, so it isn't an edit now.
    const line = figmaAnatomySet(materializeForBrand(componentDefs.find((x) => x.id === 'tag')!, { id: 'x', primary: { l: 0.55, c: 0.15, h: 262 }, tagStyle: 'underline' } as never), { swapTarget: SWAP_TARGET });
    for (const [what, a, b] of [['pill to underline', plans, line], ['underline to pill', line, plans]] as const) {
      const w = await world('tag', a, [...new Set(b.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))]), of = (): Node & Data => (w.set().children as Node[]).find((m) => m.name === ON)! as never;
      of().opacity = 0.5;
      await run(w, 'accept', b);
      const count = async (): Promise<number> => (await previewUpdate(w.host, [{ def: 'tag', plans: b }])).sets[0].handEdits.length, now = await count();
      const { strokesIn, ...rec } = JSON.parse(of().getSharedPluginData('prism3', BASELINE_KEY)) as Record<string, unknown>;
      of().setSharedPluginData('prism3', BASELINE_KEY, JSON.stringify(rec));
      ok(now === 0 && !!strokesIn && await count() === 0, `strokes/accepted before, ${what} #6921: an edit accepted with this build or an earlier one stays accepted (${now}, ${await count()}; ${JSON.stringify(strokesIn)})`);
    }
  }
  {
    // A layer accepted for something else, then this setting changed on it (second review of #7022): at once, and after a version that kept the layer.
    for (const [what, then] of [['at once', next], ['after a version', plans]] as const) {
      const w = await world('tag', plans, ['color/keep/changed']), of = (): Node => (w.set().children as Node[]).find((m) => m.name === ON)!;
      const listed = async (): Promise<number> => (await previewUpdate(w.host, [{ def: 'tag', plans: then }])).sets[0].handEdits.length;
      of().opacity = 0.5;
      await run(w, 'accept');
      if (then === plans) await run(w, 'keep', plans);
      const quiet = await listed();
      of().strokesIncludedInLayout = !at(of());
      ok(quiet === 0 && await listed() === 1, `strokes/on an accepted layer, ${what} #6921: changed on a layer accepted for something else, it is listed (${quiet}, then ${await listed()})`);
    }
  }
  {
    // The two answers no set above needs. A heavier border is reserved in the padding as a plain number, so it is out of the layout. A grid isn't asked.
    const red = [{ type: 'SOLID' }], alias = { type: 'VARIABLE_ALIAS', id: 'V:a' }, box = { type: 'FRAME', name: 'x', strokes: red, strokeWeight: 2, paddingTop: 9, paddingRight: 8, paddingBottom: 8, paddingLeft: 8 };
    const ids = { paddingRight: alias, paddingBottom: alias, paddingLeft: alias };
    ok(drawnWith({ ...box, boundVariables: ids } as never) === '0' && drawnWith({ ...box, boundVariables: { ...ids, paddingTop: alias } } as never) === '1' && drawnWith({ ...box, strokes: [] } as never) === '0', 'strokes/looks #6921: a weight reserved in the padding is out of the layout, one that isn\'t is in it, and with no border it is off');
    const rec = { v: 4, nodes: { '.': 'x' } } as never, ask = (layoutMode: string): string[] => strokesByHand(rec, { v: 4, nodes: {}, strokesIn: { '.': '0' } } as never, 'v|p|135', 'v|p|135', { ...box, children: [] } as never, () => ({ type: 'FRAME', layoutMode, strokeInLayout: true }) as never);
    ok(ask('HORIZONTAL').join() === '.' && !ask('GRID').length, `strokes/grid #6921: a row's setting is asked about, and a grid's isn't (${ask('HORIZONTAL').join()}; ${ask('GRID').join() || 'none'})`);
  }
  {
    // Drawn before #4599, with every border out of the layout. Nobody touched it but for one setting turned on.
    const { w, at: of } = await aged(70);
    for (const m of w.set().children as Node[]) m.strokesIncludedInLayout = false;
    kid(of(ON), 'content').strokesIncludedInLayout = true;
    const a = await run(w, 'keep');
    ok(a.listed.join('|') === `${ON} content` && at(kid(of(ON), 'content')) === true && a.o.updated.length === plans.length && (w.set().children as Node[]).every((m) => at(m) === !!plans.find((p) => planComponentName(p) === m.name)!.root.strokeInLayout),
      `strokes/before #4599: what an earlier Prism3 drew isn't read as somebody's, and takes today's (${JSON.stringify(a.listed)})`);
  }
}

// ── MORE EDITS THAN A LIST SHOWS (#6462) ── the same edit on every one of Button's 576 variants, then an update that changes
// each. The check's lists were cut at 500, and the update read them to decide what to keep, so 76 gaps and 326 added layers
// went under a ✓. 576 is typed. Mutation: the cut back in the check's own list (`sentOf` in `dryRunSet`) → all three arms.
{
  const plans = plansOf('button');
  const next = plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
  for (const [what, edit, still] of [
    ['gap', (m: Node) => { unbind(m, 'itemSpacing'); m.itemSpacing = 13; }, (m: Node) => m.itemSpacing === 13 && bound(m, 'itemSpacing') === null],
    ['added layer', (m: Node, w: World) => { const f = w.api.createFrame() as Node; f.name = 'my note'; (m.appendChild as (c: Node) => void)(f); }, (m: Node) => names(m).includes('my note')],
  ] as [string, (m: Node, w: World) => void, (m: Node) => boolean][]) {
    const w = await world('button', plans, ['color/keep/changed']);
    for (const m of w.set().children as Node[]) edit(m, w);
    const pre = await previewUpdate(w.host, [{ def: 'button', plans: next }]);
    await applyUpdate(w.host, w.api as any, [{ def: 'button', plans: next }], previewHashOf(pre), { choices: { handEdits: 'keep' } });
    const left = (w.set().children as Node[]).filter(still).length;
    ok(left === 576, `survival/576 edits, ${what} #6462: every one is still there after an update with Keep (${left} of 576)`);
    if (what === 'gap') {
      const sent = sentOf(pre.sets[0]);
      ok(new Set(pre.sets[0].handEdits.map((h) => h.member)).size === 576 && !pre.sets[0].truncated && sent.handEdits.length === 500 && (sent.truncated?.handEdits ?? 0) === pre.sets[0].handEdits.length - 500,
        `survival/576 edits, listed #6462: the check holds every one, and the copy an agent is sent says how many it leaves out (${pre.sets[0].handEdits.length}; sent ${sent.handEdits.length}, ${JSON.stringify(sent.truncated)})`);
    }
  }
}

// ── UPDATES OFF (#2956, owner decisions 2026-11-17) ─────────────────────────────────────────────────────────────────
// The mark is read off the shim's own set node, by its namespace and key TYPED HERE ('prism3' / 'updatesOff'), never
// through `updates-off.ts`. Each arm runs Update with Keep as `main.ts` runs it.
console.log('\nUpdates off (#2956) — only a person turns them off (#6418); a set with them off is left as it is\n');
const MARK = (n: Node): string => (n.getSharedPluginData as (a: string, b: string) => string)('prism3', 'updatesOff');
const SETMARK = (n: Node, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)('prism3', 'updatesOff', v);
const rootChanged = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed' }; return q; });
const OTHER = 'type=select, selection=selected, size=medium, state=rest';
const fillVar = (n: Node): string | null => ((n.fills as { boundVariables?: { color?: { id: string } } }[] | undefined)?.[0]?.boundVariables?.color?.id) ?? null;
const run = async (w: World, def: string, plans: AnatomyPlan[]) => {
  const targets: UpdateTarget[] = [{ def, plans }];
  const pre = await previewUpdate(w.host, targets);
  const res = await applyUpdate(w.host, w.api as any, targets, previewHashOf(pre), { choices: { handEdits: 'keep' } });
  return { pre, res, v: applyVerdict(res) };
};
// ONE VARIANT NO UPDATE CAN WRITE YET, for a layer somebody added, renamed or deleted, or one they edited that the update removes. It is left as they made it
// and named, and the other variants take every update. What the set is recorded with is what that variant holds back, so it is listed for it, and not as due.
const e = { engine: 'e1', def: 'today', rev: 1 } as never;
const withoutIcon = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan, c = tagNode(q, 'content'); c.children = c.children!.filter((x) => x.name !== 'leadingVisual'); return q; });
const LEFT: [string, (m: Node, w: World) => void, ((p: AnatomyPlan[]) => AnatomyPlan[])?][] = [
  ['a layer added', (m, w) => { const f = w.api.createFrame() as Node; f.name = 'note'; (kid(m, 'content').appendChild as (c: Node) => void)(f); }],
  ['a layer renamed', (m) => { kid(m, 'content').name = 'my content'; }],
  ['a layer deleted', (m) => { (kid(m, 'content/leadingVisual').remove as () => void)(); }],
  ['an edited layer the update removes', (m) => { kid(m, 'content/leadingVisual').opacity = 0.5; }, withoutIcon],
];
for (const [what, edit, shape = (p: AnatomyPlan[]) => p] of LEFT) {
  const plans = plansOf('tag'), w = await world('tag', plans, ['color/keep/changed', 'color/keep/later', 'space/999']);
  const at = (name: string): Node => (w.set().children as Node[]).find((m) => m.name === name)!;
  edit(at(TAG_MEMBER), w);
  const was = JSON.stringify([fillVar(at(TAG_MEMBER)), names(at(TAG_MEMBER)), ((at(TAG_MEMBER).children as Node[])[0].children as Node[]).map((c) => [c.name, c.opacity])]), wrong: string[] = [], listed: string[] = [];
  for (const [turn, fill] of ['color/keep/changed', 'color/keep/later', 'color/keep/changed'].entries()) {
    const next = shape(plans).map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: fill }; return q; });
    const { pre, res, v } = await run(w, 'tag', next), o = res.outcomes[0];
    const now = JSON.stringify([fillVar(at(TAG_MEMBER)), names(at(TAG_MEMBER)), ((at(TAG_MEMBER).children as Node[])[0].children as Node[]).map((c) => [c.name, c.opacity])]);
    if (pre.sets[0].updatesOff || MARK(w.set()) !== '' || !v.ok || now !== was || o.updated.length !== plans.length - 1 || fillVar(at(OTHER)) !== `V:${fill}` || !v.lines.some((l) => l.includes(`${TAG_MEMBER} kept as you edited it`)))
      wrong.push(`update ${turn + 1}: ${JSON.stringify({ off: pre.sets[0].updatesOff, mark: MARK(w.set()), ok: v.ok, updated: o.updated.length, left: now === was, other: fillVar(at(OTHER)), said: v.lines[0] })}`);
    const due = dueOf(ledgerAfter(res.outcomes, () => e) as never, ['tag'], () => e).tag;
    if (due.state !== 'kept' || due.held.members !== 1 || !due.held.changes.some((c) => c.includes(fill.replace('color/', '')))) listed.push(`update ${turn + 1}: ${JSON.stringify(due)}`);
  }
  ok(!wrong.length, `survival/stays on, ${what} #6418: that variant is left as it is, named, and the others take all three updates (${wrong.join('; ') || 'all'})`);
  ok(!listed.length, `survival/stays on, ${what}, listed #6418: after each, the set is listed with what the variant holds back, and isn't due (${listed.join('; ') || 'each time'})`);
}
// WHAT IT HOLDS BACK IS ITS OWN. The check names three variants of each change, and this one is the last of 45. Every variant takes a new fill, and the medium ones a border
// as well, which this one doesn't miss. Then what ends it: Use Prism3's leaves a variant with a layer added as it is, and takes the other's place.
for (const [what, edit, shape = (p: AnatomyPlan[]) => p] of LEFT) {
  const plans = plansOf('tag'), w = await world('tag', plans, ['color/keep/changed', 'color/keep/border', 'space/999']), last = planComponentName(plans[plans.length - 1]), layers = !what.startsWith('an edited');
  const at = (): Node => (w.set().children as Node[]).find((m) => m.name === last)!;
  edit(at(), w);
  const next = shape(plans).map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: 'color/keep/changed', ...(planComponentName(p).includes('size=medium') ? { strokes: 'color/keep/border' } : {}) }; return q; });
  const { pre, res, v } = await run(w, 'tag', next), o = res.outcomes[0], got = o.held?.changes ?? [];
  const named = pre.sets[0].changes.some((c) => c.field !== 'stamp' && c.sample.includes(last) && c.part === '.');
  ok(!named && !!o.held?.members.includes(last) && got.some((c) => c.includes('keep/changed')) && !got.some((c) => c.includes('keep/border')) && got.filter((c) => c.startsWith('border ')).length <= 1,
    `survival/holds back, ${what} #6418: of a variant past the three each change names, what it misses itself and nothing of the others' (${JSON.stringify(got)})`);
  const line = v.lines.find((l) => l.includes('Listed under Kept edits')) ?? 'not said', choice = "until Use Prism3's is chosen for it, or its edits stop being listed.", undone = 'until the change to its layers is undone in Figma.';
  const t: UpdateTarget[] = [{ def: 'tag', plans: next }], again = await applyUpdate(w.host, w.api as any, t, previewHashOf(await previewUpdate(w.host, t)), { choices: { handEdits: 'overwrite' } });
  const written = again.outcomes[0].updated.includes(last);
  ok(line.endsWith(layers ? undone : choice) && written === !layers, `survival/holds back, ${what}, until #6418: the result says what ends it, and Use Prism3's ${layers ? 'does not' : 'does'} (${line}; written: ${written})`);
}
{
  // The mark an earlier Prism3 wrote by itself. The set is checked and updated like any other, and the mark goes.
  const plans = plansOf('tag'), w = await world('tag', plans, ['color/keep/changed']);
  SETMARK(w.set(), 'auto');
  const { pre, res } = await run(w, 'tag', rootChanged(plans));
  ok(!pre.sets[0].updatesOff && res.outcomes[0].updated.length === plans.length && MARK(w.set()) === '', `survival/off by an earlier Prism3 #6418: a set an update once turned off is updated again, and the mark is gone (${pre.sets[0].updatesOff}; ${res.outcomes[0].updated.length}; ${JSON.stringify(MARK(w.set()))})`);
}
{
  // SKIP AND REPORT, then BACK ON. The designer turned the set's updates off; the plan changes every member's root fill.
  const plans = plansOf('tag');
  const w = await world('tag', plans, ['color/keep/changed', 'space/999']);
  const set = w.set();
  const member = (): Node => (set.children as Node[]).find((m) => m.name === TAG_MEMBER)!;
  const other = (): Node => (set.children as Node[]).find((m) => m.name === OTHER)!;
  kid(member(), 'content/labelCheck').fills = JSON.parse(JSON.stringify(RED));
  const otherFill = fillVar(other());
  SETMARK(set, 'designer');
  const { res, v } = await run(w, 'tag', rootChanged(plans));
  const o = res.outcomes[0];
  ok(o.off === 'designer' && o.updated.length === 0 && fillVar(other()) === otherFill && JSON.stringify(kid(member(), 'content/labelCheck').fills) === JSON.stringify(RED) && MARK(set) === 'designer',
    `survival/off skip: a set whose updates are off is left whole, its hand edit as the designer left it (off ${o.off}; ${o.updated.length} updated; other fill ${fillVar(other())} was ${otherFill})`);
  ok(v.ok && !v.headline.startsWith('⚠') && !v.headline.startsWith('✗') && v.lines.includes(`${o.set}: left as it is. Updates off.`) && !v.causes.length,
    `survival/off report: the run reports it calmly, never ⚠ (${v.headline}; ${JSON.stringify(v.lines)})`);
  // BACK ON: the mark removed, the next Update re-plans the set normally, and Keep still holds the edit.
  SETMARK(set, '');
  const back = await run(w, 'tag', rootChanged(plans));
  const ob = back.res.outcomes[0];
  ok(!ob.off && ob.updated.includes(OTHER) && fillVar(other()) !== otherFill && JSON.stringify(kid(member(), 'content/labelCheck').fills) === JSON.stringify(RED),
    `survival/off back on: turned back on, the next Update writes the set again and keeps the edit (${ob.updated.length} updated; other fill ${fillVar(other())})`);
}

console.log(failed ? `\n❌ ${failed} FAILED — ${executed} assertions executed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
