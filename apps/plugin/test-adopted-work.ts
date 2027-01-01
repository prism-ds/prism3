/**
 * A VARIANT A PERSON BUILT AND PRISM3 ADOPTED KEEPS WHAT THEY DREW (#7101). Adopt records it as it stands, so nothing differed from its record, and the
 * next update put Prism3's values over all of it with Keep, unlisted.
 *
 *   npx tsx apps/plugin/test-adopted-work.ts
 *
 * One Tag variant here is a person's: Prism3's marks are taken off it, one thing on it is changed, and it is adopted. `adopted/each field` does that for
 * each field an update writes, on each kind of layer, and asks that what the update would put back was listed first. The fields are typed here.
 * What one an earlier version adopted carries is the same: a record as it stood and a stamp that says so, so these arms hold for it too.
 *
 * Mutations: `withAdopted` giving the edit back as it was → every arm but `as drawn`; `unplanned` giving none → `adopted/each field`; not asked in `handEditsOf` → `… the pass after load`;
 *            the layers `added` dropped → `adopted/a layer of their own`; links not asked → `adopted/their own prototype link`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY } from './src/member-baseline';
import { adoptMembers, adoptVerdictText, checkedSetOf, handEditsOf, previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.warn = () => { /* the run log names each edit */ };

type PlanNode = AnatomyPlan['root'];
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((x) => x.id === id)!, { swapTarget: SWAP_TARGET });
const planComps = (n: PlanNode): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(n.children ?? []).flatMap(planComps)];
const NS = 'prism3', FIRST = 'color/keep/changed', THEN = 'color/keep/later';
const painted = (plans: AnatomyPlan[], v: string): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: v }; return q; });
type World = { host: ApplyHost; api: any; members: () => Node[] };   // eslint-disable-line @typescript-eslint/no-explicit-any
const world = async (plans: AnatomyPlan[]): Promise<World> => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), FIRST, THEN])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;   // eslint-disable-line @typescript-eslint/no-explicit-any
  await applyComponentPlan(plans, api);
  const sets = (): Node[] => page.children.filter((n) => n.type === 'COMPONENT_SET');
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? sets() : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { host, api, members: () => sets()[0].children as Node[] };
};
const kid = (n: Node, path: string): Node => (path === '.' ? n : path.split('/').reduce((a, s) => (a.children as Node[]).find((c) => String(c.name).replace(/^↳ /, '') === s)!, n));
const data = (n: Node, k: string): string => (n.getSharedPluginData as (a: string, b: string) => string)(NS, k);
const write = (n: Node, k: string, v: string): void => (n.setSharedPluginData as (a: string, b: string, c: string) => void)(NS, k, v);
type Choice = 'keep' | 'accept' | 'overwrite';
const check = async (w: World, def: string, plans: AnatomyPlan[]) => (await previewUpdate(w.host, [{ def, plans }], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, true)).sets[0];
const update = async (w: World, def: string, plans: AnatomyPlan[], handEdits: Choice) => {
  const t = [{ def, plans }], pre = await previewUpdate(w.host, t), r = await applyUpdate(w.host, w.api, t, previewHashOf(pre), { choices: { handEdits } });
  return { listed: pre.sets[0].handEdits.map((h) => `${h.member} ${h.path}`), updated: r.outcomes[0].updated.length };
};
const js = (v: unknown): string => JSON.stringify(v);

const clear = (m: Node): void => { for (const k of [STAMP_KEY, BASELINE_KEY, 'memberUnproven']) write(m, k, ''); };
const TAG = plansOf('tag').slice(0, 2), NAME = planComponentName(TAG[0]!), RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
const LABEL = 'content/labelCheck';
/** A file whose first Tag variant is a person's, changed by `edit`, then adopted. */
const adopted = async (edit: (m: Node, w: World) => void | Promise<void>, plans = TAG) => {
  const w = await world(plans), m = w.members()[0];
  clear(m);
  await edit(m, w);
  const r = await adoptMembers(w.host, [{ def: plans[0].component, plans }]);
  if (r.sets[0]?.adopted !== 1) throw new Error(`premise: one variant is adopted (${js(r)})`);
  return { w, r, at: (p: string): Node => kid(w.members().find((x) => x.name === planComponentName(plans[0]!))!, p) };
};

{
  const { w, r } = await adopted(() => {});
  const pre = await check(w, 'tag', TAG), v = adoptVerdictText(r);
  ok(!r.sets[0].differs && pre.handEdits.length === 0 && pre.counts.update === 1 && v.lines.length === 2, `adopted/as drawn: one that holds what Prism3 draws has no edit, and nothing more is said (${js(pre.handEdits)}; ${js(v.lines)})`);
  const u = await update(w, 'tag', TAG, 'keep'), after = await check(w, 'tag', TAG);
  ok(u.updated === 1 && after.counts.current === 2, `adopted/as drawn, updated: the update finishes it (${u.updated}; ${js(after.counts)})`);
}
for (const choice of ['keep', 'accept', 'overwrite'] as const) {
  const { w, r, at } = await adopted((m) => { kid(m, LABEL).fills = JSON.parse(js(RED)); }), mine = js([`${NAME} ${LABEL}`]);
  const pre = await check(w, 'tag', TAG), pass = await handEditsOf(w.host, { def: 'tag', plans: TAG }), lines = adoptVerdictText(r).lines;
  const a = await update(w, 'tag', TAG, choice), once = js(at(LABEL).fills), b = await update(w, 'tag', painted(TAG, THEN), choice === 'accept' ? 'keep' : choice), kept = choice !== 'overwrite';
  ok(js(a.listed) === mine && a.updated === 1 && (once === js(RED)) === kept && js(b.listed) === (kept ? mine : '[]') && b.updated === 2 && (js(at(LABEL).fills) === js(RED)) === kept,
    `adopted/red label, ${choice}: listed, and ${kept ? 'still red after the next update' : 'put back'} (${js(a.listed)}, ${js(b.listed)}; ${a.updated}, ${b.updated}; ${once.slice(0, 60)})`);
  ok(js(pre.editList?.map((e) => [e.layer, e.fields[0]?.what, e.fields[0]?.yours])) === js([['labelCheck', 'Color', '#FF0000']]), `adopted/red label, ${choice}: the row says what differs (${js(pre.editList)})`);
  ok(pass?.edited === 1 && pass.edits === checkedSetOf(pre, 'tag').edits, `adopted/red label, ${choice}: the pass after load counts the same edit as the check (${js(pass)}; ${checkedSetOf(pre, 'tag').edits})`);
  ok(lines.some((l) => l === 'tag: select · unselected · medium · rest differs from what Prism3 draws (labelCheck). Those layers count as hand edits: Update file keeps them unless you choose Use Prism3’s.'), `adopted/red label, ${choice}: Adopt says so (${js(lines)})`);
}
{
  const { w, at, r } = await adopted((m, x) => { const f = x.api.createFrame() as Node; f.name = 'note'; (kid(m, 'content').appendChild as (c: Node) => void)(f); });
  const u = await update(w, 'tag', TAG, 'keep');
  ok(js(u.listed) === js([`${NAME} content/note`]) && (at('content').children as Node[]).some((c) => c.name === 'note') && js(r.sets[0].differs) === js([{ member: NAME, layers: ['content/note'] }]), `adopted/a layer of their own: listed as added, and the variant is left whole (${js(u.listed)}; ${js(r.sets[0].differs)})`);
}
{
  const { w, at } = await adopted((m) => { const t = kid(m, `${LABEL}/label`); t.componentPropertyReferences = {}; t.characters = 'Mine'; });
  const u = await update(w, 'tag', TAG, 'keep');
  ok(js(u.listed) === js([`${NAME} ${LABEL}/label`]) && at(`${LABEL}/label`).characters === 'Mine', `adopted/their own words: listed and kept (${js(u.listed)}; ${at(`${LABEL}/label`).characters})`);
}
{
  const { w, at } = await adopted((m) => { kid(m, LABEL).fills = JSON.parse(js(RED)); });
  write(at('.'), 'memberUpdating', '[]');
  const u = await update(w, 'tag', TAG, 'keep');
  ok(js(u.listed) === js([`${NAME} ${LABEL}`]) && js(at(LABEL).fills) === js(RED), `adopted/half-written: an update that stopped on it leaves the edit listed and kept (${js(u.listed)})`);
}

// ── each field an update writes ──
/** Another value for each field an update sets, by hand. */
const OTHER: Record<string, unknown> = {
  blendMode: 'MULTIPLY', rotation: 15, dashPattern: [4, 2], overflowDirection: 'HORIZONTAL', textTruncation: 'ENDING', opacity: 0.3, visible: false, clipsContent: true, strokeAlign: 'OUTSIDE', strokeWeight: 5, effects: [{ type: 'LAYER_BLUR', radius: 4, visible: true }],
  layoutAlign: 'CENTER', layoutGrow: 1, constraints: { horizontal: 'MAX', vertical: 'MAX' }, layoutMode: 'VERTICAL', layoutWrap: 'WRAP', primaryAxisAlignItems: 'MAX', counterAxisAlignItems: 'MAX', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED',
  itemSpacing: 31, paddingLeft: 31, paddingRight: 31, paddingTop: 31, paddingBottom: 31, topLeftRadius: 31, topRightRadius: 31, bottomLeftRadius: 31, bottomRightRadius: 31, fills: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }], strokes: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }],
  textAlignHorizontal: 'RIGHT', textAlignVertical: 'BOTTOM', textAutoResize: 'NONE', strokesIncludedInLayout: true, layoutPositioning: 'ABSOLUTE', minHeight: 301, minWidth: 301, maxWidth: 302,
  strokeTopWeight: 5, strokeRightWeight: 5, strokeBottomWeight: 5, strokeLeftWeight: 5, textStyleId: '', fontName: { family: 'Other', style: 'Bold' }, fontSize: 31, lineHeight: { unit: 'PIXELS', value: 61 },
  paragraphSpacing: 9, leadingTrim: 'CAP_HEIGHT', layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED',
};
/** What a property of the set drives, what shows nothing where it is set, or what Figma gives a frame by itself, so putting it back takes no work. */
const NOTHING = (k: string, path: string, n: Node): boolean => (k === 'visible' && !!(n.componentPropertyReferences as Record<string, unknown> | null)?.visible) || k === 'clipsContent' || k === 'constraints' || (/^stroke/.test(k) && k !== 'strokes' && !(n.strokes as unknown[] | undefined)?.length) || (path === '.' && /^layout(Align|Grow)$/.test(k));
{
  const missed: string[] = [], over: string[] = [];
  let asked = 0;
  for (const [def, paths] of [['tag', ['.', 'content', LABEL, `${LABEL}/label`]], ['dialog', ['header', 'body']]] as const) for (const path of paths) for (const k of Object.keys(OTHER)) {
    const plans = plansOf(def).slice(0, 1);
    let took = false;
    const a = await adopted((m) => {
      const layer = kid(m, path), was = js(layer[k]);
      // As Figma does, a value set by hand takes the variable off, and the text style.
      try { if (/^(font|line)/.test(k)) layer.textStyleId = ''; if ((layer.boundVariables as Record<string, unknown> | undefined)?.[k]) (layer.setBoundVariable as (f: string, v: null) => void)(k, null); layer[k] = OTHER[k]; } catch { return; }
      took = js(layer[k]) === js(OTHER[k]) && was !== js(OTHER[k]);
    }, plans);
    if (!took) continue;
    asked++;
    const held = js(a.at(path)[k]), u = await update(a.w, def, plans, 'keep');
    if (js(a.at(path)[k]) !== held && !NOTHING(k, path, a.at(path))) missed.push(`${def} ${path} ${k} (${u.listed.length ? 'listed' : 'unlisted'})`);
    if (u.listed.some((x) => !x.endsWith(` ${path}`))) over.push(`${k}: ${js(u.listed)}`);
  }
  ok(asked >= 150 && !missed.length, `adopted/each field: of ${asked} changes, none is put back with Keep (${missed.join('; ')})`);
  ok(!over.length, `adopted/each field, that layer alone: no other layer is listed (${over.slice(0, 5).join('; ')})`);
}
{
  // A link of their own, to another variant than Prism3's.
  const plans = plansOf('tag').slice(0, 5), { w, at } = await adopted(async (m, x) => { await (m.setReactionsAsync as (r: unknown[]) => Promise<void>)((m.reactions as Record<string, unknown>[]).map((r) => ({ ...r, actions: [{ ...(r.actions as object[])[0], destinationId: x.members()[4].id }] }))); }, plans);
  const dest = js(at('.').reactions), u = await update(w, 'tag', plans, 'keep');
  ok(u.listed.length === 1 && js(at('.').reactions) === dest, `adopted/their own prototype link: listed and kept (${js(u.listed)})`);
}
for (const def of ['dialog', 'banner', 'button', 'text-field', 'list-item', 'checkbox-row']) {
  const plans = plansOf(def).slice(0, 4), { w } = await adopted(() => {}, plans), pre = await check(w, def, plans);
  ok(pre.handEdits.length === 0, `adopted/as drawn, ${def}: no edit (${js(pre.handEdits.slice(0, 3))})`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} assertions failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);

