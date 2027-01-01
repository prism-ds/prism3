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
 * Mutations: `withAdopted` giving the edit back as it was → every arm but `as drawn`; not asked in `handEditsOf` → `… the pass after load`; the layers `added` dropped → `adopted/a layer of their own`;
 *            links not asked → `adopted/their own prototype link`; `layered` asking only the first paint → `holds/… a second color`; the order not asked → `holds/… in another order`; `mainLeft` true → `holds/another icon`,
 *            `adopted/another variant …`; `shapeOdd` or `iconOdd` false → `holds/a shape …`, `holds/an icon recolored`; `renamedSnap` keeping `parent` alone → `holds/an icon recolored`; `RECORDED` unused → `adopted/words`;
 *            `displaced` giving none → `adopted/a layer out of the flow, every set`; its tolerance taken off → `… rounded`; `shapeSet` false → `holds/a shape in a drawn icon, its …`; any link taken for Prism3's in `visible` → `holds/a layer hidden by a property of their own`;
 *            `lacks` dropped → `adopted/a layer they left out`.
 *            A RULE TAKEN OUT OF `LEFT` → `adopted/every field written`, and `as drawn, every set`, since a field with none is the person's.
 *            AN EXCEPTION TAKEN OUT (a plain value equal to the variable's; each line of `lacking`; a slot setting; clipping; a variant's place in its set; a pin in the flow; a glyph's own shapes; `padsOf`; `ON_NESTED`;
 *            `OF_NESTED`) → `adopted/a plain color equal …, alone`, `adopted/loses nothing, every set` or `adopted/as drawn, every set`.
 */
import { COMPONENT_RENAMES, renameProperty } from '@prism3/engine';
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY } from './src/member-baseline';
import { MADE_KEY } from './src/made-properties';
import { ASKED } from './src/recorded-edits';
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
const world = async (plans: AnatomyPlan[], onWrite?: (n: Node, k: string) => void): Promise<World> => {
  const page: Page = { children: [] };
  const wrap = onWrite && ((n: Node): Node => new Proxy(n, { set: (t, k, v, r) => { if (typeof k === 'string') onWrite(t, k); return Reflect.set(t, k, v, r); } }));
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), FIRST, THEN])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', 'icon/mine', ...plans.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true, ...(wrap ? { wrapNode: wrap } : {}),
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

const planPaths = (p: AnatomyPlan): string[] => { const out: string[] = [], walk = (n: PlanNode, at: string): void => { out.push(at); for (const c of n.children) walk(c, at === '.' ? c.name : `${at}/${c.name}`); }; walk(p.root, '.'); return out; };
const clear = (m: Node): void => { for (const k of [STAMP_KEY, BASELINE_KEY, 'memberUnproven']) write(m, k, ''); };
const TAG = plansOf('tag').slice(0, 2), NAME = planComponentName(TAG[0]!), RED = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }];
const LABEL = 'content/labelCheck', WORDS = `${LABEL}/label`;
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
const NOTHING = (k: string, path: string, n: Node): boolean => (k === 'visible' && !!(n.componentPropertyReferences as Record<string, unknown> | null)?.visible) || k === 'clipsContent' || (k === 'constraints' && !!(n.parent as Node | null)?.layoutMode && (n.parent as Node).layoutMode !== 'NONE') || (k === 'constraints' && path === '.') || (/^stroke/.test(k) && k !== 'strokes' && !(n.strokes as unknown[] | undefined)?.length) || (path === '.' && /^layout(Align|Grow)$/.test(k));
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
// ── what one value a field can't say (review of #7147): each is put back by an update, and was listed nowhere ──
const SOLID = (r: number, g: number, b: number, more = {}): Record<string, unknown> => ({ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r, g, b }, ...more });
const GRADIENT = { type: 'GRADIENT_LINEAR', visible: true, opacity: 1, blendMode: 'NORMAL', gradientTransform: [[1, 0, 0], [0, 1, 0]], gradientStops: [{ position: 0, color: { r: 1, g: 0, b: 0, a: 1 } }, { position: 1, color: { r: 0, g: 0, b: 1, a: 1 } }] };
const copy = <T,>(v: T): T => JSON.parse(js(v)) as T;
type Look = (n: Node) => unknown;
/** One change on one layer: listed on that layer, and there after Keep, twice; then gone with Use Prism3's. */
const holds = async (what: string, def: string, path: string, edit: (layer: Node, m: Node, w: World) => void | Promise<void>, look: Look, o: { at?: string; whole?: boolean } = {}): Promise<void> => {
  const plans = plansOf(def).slice(0, 1), name = planComponentName(plans[0]!), make = (): ReturnType<typeof adopted> => adopted((m, w) => edit(kid(m, path), m, w), plans);
  const a = await make(), mine = js(look(a.at(path))), first = await update(a.w, def, plans, 'keep'), one = js(look(a.at(path)));
  await update(a.w, def, painted(plans, THEN), 'keep');
  const two = js(look(a.at(path))), want = `${name} ${o.at ?? path}`;
  ok(first.listed.length === 1 && first.listed[0] === want && one === mine && two === mine && !!a.r.sets[0].differs, `holds/${what}: listed on its layer, and kept through two updates (${js(first.listed)}; ${mine.slice(0, 90)} → ${one.slice(0, 90)} → ${two.slice(0, 90)})`);
  if (o.whole) return;
  const b = await make(), drawn = (await world(plans)).members()[0]!;
  await update(b.w, def, plans, 'overwrite');
  ok(js(look(b.at(path))) === js(look(kid(drawn, path))) && js(look(b.at(path))) !== mine, `holds/${what}: Use Prism3’s puts Prism3’s there (${js(look(b.at(path))).slice(0, 90)})`);
};
const paints = (k: 'fills' | 'strokes'): Look => (n) => (n[k] as Record<string, unknown>[]).map((p) => [p.type, p.visible !== false, p.blendMode ?? 'NORMAL', p.color && !p.boundVariables ? p.color : null, !!(p.boundVariables as object | undefined) && Object.keys(p.boundVariables as object).length > 0]);
for (const [def, path, k] of [['tag', WORDS, 'fills'], ['tag', '.', 'strokes'], ['button', '.', 'fills']] as const) {
  const on = (f: (p: Record<string, unknown>[]) => unknown[]) => (n: Node): void => { n[k] = f(copy(n[k]) as Record<string, unknown>[]); };
  await holds(`${def} ${path} ${k}, a second color over the variable's`, def, path, on((p) => [...p, SOLID(1, 0, 0, { opacity: 0.5 })]), paints(k));
  await holds(`${def} ${path} ${k}, a gradient over it`, def, path, on((p) => [...p, GRADIENT]), paints(k));
  await holds(`${def} ${path} ${k}, hidden`, def, path, on((p) => p.map((x) => ({ ...x, visible: false }))), paints(k));
  await holds(`${def} ${path} ${k}, in Multiply`, def, path, on((p) => p.map((x) => ({ ...x, blendMode: 'MULTIPLY' }))), paints(k));
}
/** The color the layer's variable comes to, with the variable taken off. */
const plainOf = (n: Node): Record<string, unknown> => { const { boundVariables: _, ...p } = copy((n.fills as Record<string, unknown>[])[0]!); return p; };
{
  const faint: Look = (n) => (n.fills as { opacity?: number; visible?: boolean; color?: unknown; boundVariables?: object }[]).map((p) => [Object.keys(p.boundVariables ?? {}).length > 0, p.opacity ?? 1, p.visible !== false]);
  await holds('a plain color equal to the variable’s, at 30%', 'tag', WORDS, (n) => { n.fills = [{ ...plainOf(n), opacity: 0.3 }]; }, faint);
  await holds('a plain color equal to the variable’s, hidden', 'tag', WORDS, (n) => { n.fills = [{ ...plainOf(n), visible: false }]; }, faint);
  await holds('a plain color equal to the variable’s, with another over it', 'tag', WORDS, (n) => { n.fills = [plainOf(n), SOLID(1, 0, 0, { opacity: 0.5 })]; }, faint);
  const { w } = await adopted((m) => { const n = kid(m, WORDS); n.fills = [plainOf(n)]; }), pre = await check(w, 'tag', TAG);
  ok(pre.handEdits.length === 0, `adopted/a plain color equal to the variable's, alone: no edit (${js(pre.handEdits)})`);
}
{
  const order: Look = (n) => (n.children as Node[]).map((c) => String(c.name).replace(/^↳ /, ''));
  const swap = (x: string) => (n: Node): void => { const c = kid(n, x); (n.insertChild as (i: number, c: Node) => void)(0, c); };
  await holds('Tag’s layers in another order', 'tag', 'content', swap((plansOf('tag')[0]!.root.children.find((c) => c.name === 'content')!.children.at(-1)!).name), order);
  await holds('Dialog’s header in another order', 'dialog', 'header', swap((plansOf('dialog')[0]!.root.children.find((c) => c.name === 'header')!.children.at(-1)!).name), order);
}
{
  // Another icon, off Prism3's property; and words on a property of their own.
  const icon = plansOf('tag').slice(0, 1).flatMap((p) => { const out: string[] = []; const walk = (n: PlanNode, at: string): void => { if (n.swapTarget) out.push(at); for (const c of n.children) walk(c, at === '.' ? c.name : `${at}/${c.name}`); }; walk(p.root, '.'); return out; })[0]!;
  const mainName: Look = (n) => (n.mainComponent as { name?: string } | null)?.name;
  await holds('another icon', 'tag', icon, (n, _m, w) => { const other = (w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[]).find((x) => x.name === 'icon/mine')!; n.componentPropertyReferences = {}; (n.swapComponent as (c: Node) => void)(other); }, mainName);
  await holds('an icon recolored', 'tag', icon, (n) => { for (const v of (n.findAll as (f: (x: Node) => boolean) => Node[])((x) => x.type === 'VECTOR')) v.fills = copy(RED); }, (n) => (n.findAll as (f: (x: Node) => boolean) => Node[])((x) => x.type === 'VECTOR').map(paints('fills')));
  await holds('words on a property of their own', 'tag', `${LABEL}/label`, (n, m) => { const id = ((m.parent as Node).addComponentProperty as (a: string, b: string, c: string) => string)('My words', 'TEXT', 'My words'); n.componentPropertyReferences = { characters: id }; n.characters = 'My words'; }, (n) => [n.characters, String((n.componentPropertyReferences as Record<string, string>)?.characters).split('#')[0]]);
}
{
  // What the row says, for the settings a plan names by another word than a record does.
  const words = async (def: string, path: string, edit: (n: Node, w: World) => void): Promise<string> => { const plans = plansOf(def).slice(0, 1), { w } = await adopted((m, x) => edit(kid(m, path), x), plans); return js((await check(w, def, plans)).editList?.flatMap((e) => e.fields.map((f) => [e.layer ?? '', f.what, f.yours ?? '']))); };
  const icon = 'content/leadingVisual', mine = (n: Node, w: World): void => { n.componentPropertyReferences = {}; (n.swapComponent as (c: unknown) => void)((w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as Node[]).find((x) => x.name === 'icon/mine')); };
  const said = [await words('tag', icon, mine), await words('tag', 'content', (n) => (n.insertChild as (i: number, c: unknown) => void)(0, (n.children as Node[]).at(-1))), await words('tag', icon, (n) => { for (const v of (n.findAll as (f: (x: Node) => boolean) => Node[])((x) => x.type === 'VECTOR')) v.fills = copy(RED); }), await words('tag', WORDS, (n, w) => { n.componentPropertyReferences = { characters: ((w.members()[0]!.parent as Node).addComponentProperty as (a: string, b: string, c: string) => string)('My words', 'TEXT', 'My words') }; })];
  ok(js(said) === js([js([['leadingVisual', 'Component', 'icon/mine']]), js([['content', 'Layer order', '']]), js([['leadingVisual', 'Something set inside it', '']]), js([['label', 'Text', '“My words”'], ['label', 'Component properties', '']])]), `adopted/words: a swapped icon, an order, a color inside and a link are each named (${said.join(' ')})`);
}
{
  // Menu item pads its icon's cell to line it up with the words (`firstLine`), which no plan gives a number for. Another padding there is a person's.
  const plans = plansOf('menu-item').slice(0, 1), cell = [...planPaths(plans[0]!)].find((p) => p.endsWith('leadCell'))!, { w, at } = await adopted((m) => { kid(m, cell).paddingTop = 31; }, plans), u = await update(w, 'menu-item', plans, 'keep');
  ok(u.listed.length === 1 && u.listed[0]!.endsWith(cell) && at(cell).paddingTop === 31, `adopted/a first-line padding of their own: listed and kept (${js(u.listed)}; ${at(cell).paddingTop})`);
}
{
  // A layer they left out (Q7101.3 A): no edit, since most hand-made variants lack one. Adopt says so, and the update adds it.
  const { w, r, at } = await adopted((m) => { (kid(m, WORDS).remove as () => void)(); }), lines = adoptVerdictText(r).lines, u = await update(w, 'tag', TAG, 'keep');
  ok(u.listed.length === 0 && js(r.sets[0].differs) === js([{ member: NAME, layers: [], lacks: [WORDS] }]) && lines.includes('tag: select · unselected · medium · rest has no label. Update file adds it.') && !!at(WORDS), `adopted/a layer they left out: Adopt names it, and the update adds it (${js(u.listed)}; ${js(lines)})`);
}
{
  // Inside a drawn icon: a shape recolored, a layer added, and the shapes themselves, which are Figma's.
  const plans = plansOf('image').slice(0, 1), { w } = await adopted(() => {}, plans), shape = `markerGlyph/${String((kid(w.members()[0]!, 'markerGlyph').children as Node[])[0]!.name)}`;
  await holds('a shape in a drawn icon recolored', 'image', shape, (n) => { n.fills = copy(RED); }, paints('fills'), { at: 'markerGlyph' });
  await holds('a layer added in a drawn icon', 'image', 'markerGlyph', (n, _m, x) => { const f = x.api.createFrame() as Node; f.name = 'note'; (n.appendChild as (c: Node) => void)(f); }, (n) => (n.children as Node[]).map((c) => c.name), { at: 'markerGlyph/note', whole: true });
}
{
  // Each field on a nested component: none an update writes there goes unlisted.
  const missed: string[] = []; let asked = 0;
  for (const def of ['tag', 'dialog', 'menu-item']) {
    const plans = plansOf(def).slice(0, 1), nests: string[] = [], walk = (n: PlanNode, at: string): void => { if (/INSTANCE/.test(n.type)) nests.push(at); for (const c of n.children) walk(c, at === '.' ? c.name : `${at}/${c.name}`); };
    walk(plans[0]!.root, '.');
    for (const path of nests) for (const k of Object.keys(OTHER)) {
      let took = false;
      const a = await adopted((m) => { const n = kid(m, path), was = js(n[k]); try { n[k] = OTHER[k]; } catch { return; } took = js(n[k]) === js(OTHER[k]) && was !== js(OTHER[k]); }, plans);
      if (!took) continue;
      asked++;
      const held = js(a.at(path)[k]), u = await update(a.w, def, plans, 'keep');
      if (js(a.at(path)[k]) !== held && !NOTHING(k, path, a.at(path))) missed.push(`${def} ${path} ${k} (${u.listed.length ? 'listed' : 'unlisted'}: ${held} → ${js(a.at(path)[k])})`);
    }
  }
  ok(asked >= 60 && !missed.length, `adopted/each field on a nested component: of ${asked} changes, none is put back with Keep (${missed.slice(0, 12).join('; ')})`);
}
{
  // A FILE FROM BEFORE PRISM3 RENAMED A PROPERTY (review of #7147): every property rename in the ledger, on a layer linked to that property. The link is Prism3's, as the update will leave it. Mutation: `linkNames`
  // giving the key as it is (`update-plan.ts`) → this; the record of Prism3's own not asked → `… of their own`.
  const said: string[] = [], none: string[] = [], lone: string[] = []; let asked = 0;
  const stem = (k: string): string => k.slice(0, k.lastIndexOf('#'));
  /** The set's property named `now`, under the name `was` that it had, its links and Prism3's record of it with it. */
  const before = (m: Node, now: string, was: string): string | null => {
    const set = m.parent as Node, key = Object.keys(set.componentPropertyDefinitions as object).find((k) => stem(k) === now);
    if (!key) return null;
    const old = (set.editComponentProperty as (k: string, v: unknown) => string)(key, { name: was });
    write(set, MADE_KEY, data(set, MADE_KEY).split(key).join(old));
    const walk = (n: Node): void => { const refs = n.componentPropertyReferences as Record<string, string> | null; if (refs && Object.values(refs).includes(key)) n.componentPropertyReferences = Object.fromEntries(Object.entries(refs).map(([f, k]) => [f, k === key ? old : k])); if (n.type !== 'INSTANCE') for (const c of (n.children ?? []) as Node[]) walk(c); };
    for (const v of set.children as Node[]) walk(v);
    return old;
  };
  for (const r of COMPONENT_RENAMES) if (r.kind === 'property-rename') {
    const to = renameProperty(r.def, r.from)!, id = componentDefs.find((d) => d.id === r.def)?.id;
    const all = id ? plansOf(id) : [], linked = (n: PlanNode): boolean => n.propertyRef?.prop === to || (n as unknown as { visibleProp?: string; slotProp?: string }).visibleProp === to || (n as unknown as { slotProp?: string }).slotProp === to || n.children.some(linked);
    const plan = all.find((p) => linked(p.root));
    // A component with one variant is no set, so there is nothing in it to adopt.
    if (all.length === 1) { lone.push(`${r.def}/${r.from}`); continue; }
    if (!plan) { none.push(`${r.def}/${r.from}`); continue; }
    const two = [plan, all.find((p) => p !== plan)!]; let old: string | null = null;
    const { w, r: got } = await adopted((m) => { old = before(m, to, r.from); }, two);
    if (!old) { none.push(`${r.def}/${r.from}`); continue; }
    asked++;
    // The adopted one alone: the other's record was taken under today's name, which no older file holds.
    const mine = planComponentName(plan), edits = (await check(w, r.def, two)).handEdits.filter((h) => h.member === mine), u = await update(w, r.def, two, 'keep'), still = (await check(w, r.def, two)).handEdits.filter((h) => h.member === mine);
    if (edits.length || still.length || got.sets[0].differs || !u.updated) said.push(`${r.def} ${r.from} → ${to}: ${js([...edits, ...still].map((h) => h.path))}, ${u.updated} updated`);
  }
  ok(asked > 0 && !none.length && !said.length, `adopted/a property since renamed: of ${asked} in the ledger, no layer linked to one reads as edited (${said.length}: ${said.slice(0, 5).join('; ')}; not set up: ${none.join(', ') || 'none'}; on a component with one variant, so never adopted: ${lone.join(', ')})`);
  {
    // One of a person's own by that old name, which the set's record says Prism3 didn't make: a link to it is theirs.
    const all = plansOf('text-field'), part = (p: AnatomyPlan, at: string): PlanNode => (at === '.' ? p.root : at.split('/').reduce((a, x) => a.children.find((c) => c.name === x)!, p.root)), typed = (p: AnatomyPlan): string | undefined => planPaths(p).find((x) => part(p, x).propertyRef?.prop === 'entered text');
    const one = all.find(typed)!, two = [one, all.find((p) => p !== one)!], path = typed(one)!, { w, at } = await adopted((m) => {
      const set = m.parent as Node, key = (set.addComponentProperty as (a: string, b: string, c: string) => string)('value', 'TEXT', 'Theirs'), made = Object.keys(set.componentPropertyDefinitions as object).filter((k) => k !== key && k.includes('#'));
      write(set, MADE_KEY, js(made));
      const n = kid(m, path);
      n.componentPropertyReferences = { ...(n.componentPropertyReferences as object | null ?? {}), characters: key }; n.characters = 'Theirs';
    }, two), u = await update(w, 'text-field', two, 'keep');
    ok(renameProperty('text-field', 'value') === 'entered text' && u.listed.length === 1 && u.listed[0]!.endsWith(` ${path}`) && at(path).characters === 'Theirs', `adopted/a property of their own by a name Prism3 once used: a link to it is listed and kept (${js(u.listed)}; ${at(path).characters})`);
    // And with Prism3's own gone from the set, where only the record can say. Mutation: the record not asked (`set.made`, `linkNames`) → this.
    const gone = await adopted((m) => {
      const set = m.parent as Node, now = Object.keys(set.componentPropertyDefinitions as object).find((k) => stem(k) === 'entered text')!;
      (set.deleteComponentProperty as (k: string) => void)(now);
      const key = (set.addComponentProperty as (a: string, b: string, c: string) => string)('value', 'TEXT', 'Theirs');
      write(set, MADE_KEY, js(Object.keys(set.componentPropertyDefinitions as object).filter((k) => k !== key && k.includes('#'))));
      const n = kid(m, path);
      n.componentPropertyReferences = { ...(n.componentPropertyReferences as object | null ?? {}), characters: key }; n.characters = 'Theirs';
    }, two), listed = (await check(gone.w, 'text-field', two)).handEdits.filter((h) => h.member === planComponentName(one)).map((h) => h.path);
    ok(listed.includes(path), `adopted/a property of their own by that name, with Prism3's deleted: a link to it is listed (${js(listed)})`);
  }
}
{
  // EACH FIELD, ON EACH KIND OF LAYER IN THE CATALOG: what an update puts back was listed, or it is here with why that loses nothing. `EXCUSED` is the whole list.
  const MORE: Record<string, unknown> = { ...OTHER, isExposedInstance: true, counterAxisSpacing: 31, gridColumnCount: 7, gridColumnGap: 31, gridRowGap: 31, gridAutoTracks: 'FIXED', gridItemsPositioning: 'MANUAL', letterSpacing: { unit: 'PIXELS', value: 9 }, maxHeight: 302, cornerRadius: 31 };
  type Case = { k: string; n: Node; root: boolean; switched: string | undefined };
  const inFlow = (n: Node): boolean => { const up = n.parent as Node | null; return !!up?.layoutMode && up.layoutMode !== 'NONE' && n.layoutPositioning !== 'ABSOLUTE'; };
  const EXCUSED: readonly (readonly [why: string, (c: Case) => boolean])[] = [
    ['Figma clips every new frame by itself, so a person’s choice of it can’t be told from none', ({ k }) => k === 'clipsContent'],
    ['where a variant sits in its set is the set’s', ({ k, root }) => root && /^(constraints|layoutAlign|layoutGrow)$/.test(k)],
    ['a pin does nothing in a box with auto layout', ({ k, n }) => k === 'constraints' && inFlow(n)],
    ['a border setting shows nothing with no border', ({ k, n }) => /^stroke/.test(k) && k !== 'strokes' && !(n.strokes as unknown[] | undefined)?.length],
    ['a layer on Prism3’s own switch shows what the set says', ({ k, n, switched }) => k === 'visible' && switched !== undefined && String((n.componentPropertyReferences as Record<string, string> | null)?.visible).split('#')[0] === switched],
    ['Figma turns the sizing of a stretched side over by itself', ({ k, n }) => /AxisSizingMode$/.test(k) && n.layoutAlign === 'STRETCH'],
  ];
  const kinds = new Map<string, { def: string; path: string; plans: AnatomyPlan[]; part: PlanNode }>();
  for (const d of componentDefs) {
    let all: AnatomyPlan[];
    try { all = plansOf(d.id); } catch { continue; }
    if (all.length < 2) continue;
    for (const plan of all) {
      const walk = (x: PlanNode, at: string, up?: PlanNode): void => {
        const has = x as unknown as Record<string, unknown>, asks = ['pin', 'absoluteInset', 'absoluteCenter', 'absoluteScale', 'cornerInset', 'footPin', 'atNextStart', 'glyphInset', 'glyphPx', 'layoutMode', 'literalFont', 'literalPaints', 'gradientFill', 'effectStyle', 'firstLine', 'visibleProp', 'aspectRatio', 'paddingPx', 'minLines', 'strokeInLayout', 'overflowDirection', 'nestVariant'].filter((k) => has[k] !== undefined);
        const key = [x.type, at === '.', !!up?.layoutMode, !!(up as unknown as Record<string, unknown> | undefined)?.firstLine, x.type === 'FRAME' && has.layoutAlign === 'STRETCH' && has.counterAxisSizingMode === 'AUTO' && !!up?.layoutMode && has.layoutMode === (up as unknown as Record<string, unknown>).layoutMode, ...asks, ...Object.keys(x.paints ?? {})].join(' ');
        if (!kinds.has(key)) kinds.set(key, { def: d.id, path: at, plans: [plan, all.find((p) => p !== plan)!], part: x });
        for (const c of x.children) walk(c, at === '.' ? c.name : `${at}/${c.name}`, x);
      };
      walk(plan.root, '.');
    }
  }
  const lost: string[] = [], used = new Set<string>(), NOT_HERE = new Error('the layer holds that already, or takes no such field'); let asked = 0;
  // Four sides and four corners are written alike, so each kind takes one of each, in turn.
  const ALIKE = [/^padding/, /^(top|bottom)(Left|Right)Radius$/, /^stroke(Top|Right|Bottom|Left)Weight$/], turn = (k: string, i: number): boolean => ALIKE.every((a) => !a.test(k) || Object.keys(MORE).filter((x) => a.test(x))[i % 4] === k);
  for (const [i, { def, path, plans, part }] of [...kinds.values()].entries()) for (const k of [...Object.keys(MORE), 'size'].filter((x) => turn(x, i))) {
    const look = (n: Node): string => js((k === 'size' ? [n.width, n.height] : [n[k]]).map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v)));
    let a: Awaited<ReturnType<typeof adopted>>;
    try { a = await adopted((m) => {
      const n = kid(m, path), was = look(n), off = (f: string): void => { if ((n.boundVariables as Record<string, unknown> | undefined)?.[f]) (n.setBoundVariable as (f: string, v: null) => void)(f, null); };
      try { if (k === 'size') { off('width'); off('height'); (n.resize as (w: number, h: number) => void)(Number(n.width) + 20, Number(n.height) + 20); } else { if (/^(font|line|letter)/.test(k)) n.textStyleId = ''; off(k); n[k] = MORE[k]; } } catch { throw NOT_HERE; }
      if (look(n) === was || (k !== 'size' && js(n[k]) !== js(MORE[k]))) throw NOT_HERE;
    }, plans); } catch (e) { if (e === NOT_HERE) continue; throw e; }
    asked++;
    const held = look(a.at(path)), u = await update(a.w, def, plans, 'keep'), n = a.at(path);
    if (look(n) === held) continue;
    const why = EXCUSED.find(([, is]) => is({ k, n, root: path === '.', switched: (part as unknown as { visibleProp?: string }).visibleProp }));
    if (why) used.add(why[0]); else lost.push(`${def} ${path} ${k} (${u.listed.length ? 'listed' : 'unlisted'}: ${held.slice(0, 40)} → ${look(n).slice(0, 40)})`);
  }
  const idle = EXCUSED.map(([why]) => why).filter((w) => !used.has(w));
  ok(kinds.size >= 40 && !lost.length, `adopted/each field, each kind of layer: of ${asked} changes on ${kinds.size} kinds, each one put back is excused by name (${lost.slice(0, 8).join('; ')})`);
  ok(!idle.length, `adopted/each excuse is used: ${idle.join('; ') || 'all'}`);
}
{
  // A LAYER THE PLAN TAKES OUT OF THE FLOW, moved, resized, or with other corners: on each set, in the first variant that has it.
  const KINDS = ['pin', 'absoluteInset', 'absoluteCenter', 'cornerInset', 'footPin', 'atNextStart'], lost: string[] = [], reach = new Map<string, number>();
  for (const d of componentDefs) {
    let all: AnatomyPlan[];
    try { all = plansOf(d.id); } catch { continue; }
    const first = new Map<string, { plan: AnatomyPlan; kind: string }>();
    for (const plan of all) { const walk = (n: PlanNode, at: string): void => { const kind = KINDS.find((k) => (n as unknown as Record<string, unknown>)[k] !== undefined); if (kind && !first.has(at)) first.set(at, { plan, kind }); for (const c of n.children) walk(c, at === '.' ? c.name : `${at}/${c.name}`); }; walk(plan.root, '.'); }
    for (const [path, { plan, kind }] of first) for (const how of ['moved', 'moved down', 'resized', ...(kind === 'absoluteInset' ? ['corner'] : [])]) {
      let took = false;
      const look = (n: Node): string => js([n.x, n.y, n.width, n.height, ...(how === 'corner' ? [n.topLeftRadius] : [])].map((v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : null)));
      const a = await adopted((m) => {
        const n = kid(m, path), was = look(n);
        if (how === 'moved') n.x = Number(n.x) + 20; else if (how === 'moved down') n.y = Number(n.y) + 20; else if (how === 'corner') n.topLeftRadius = 77;
        else { for (const k of ['width', 'height']) if ((n.boundVariables as Record<string, unknown>)?.[k]) (n.setBoundVariable as (f: string, v: null) => void)(k, null); (n.resize as (w: number, h: number) => void)(Number(n.width) + 20, Number(n.height) + 20); }
        took = look(n) !== was && !look(n).includes('null');
      }, [plan]);
      if (!took) continue;
      reach.set(`${kind} ${how}`, (reach.get(`${kind} ${how}`) ?? 0) + 1);
      const held = look(a.at(path)), u = await update(a.w, d.id, [plan], 'keep');
      if (look(a.at(path)) !== held || !u.listed.some((x) => x.endsWith(` ${path}`))) lost.push(`${d.id} ${path} ${how} (${js(u.listed.map((x) => x.split(' ').pop()))}: ${held} → ${look(a.at(path))})`);
    }
  }
  ok(!lost.length && ['absoluteInset moved', 'absoluteInset resized', 'absoluteInset corner', 'absoluteCenter moved', 'cornerInset moved', 'footPin moved', 'footPin resized', 'atNextStart moved'].every((k) => reach.has(k)), `adopted/a layer out of the flow, every set: each one moved or resized is listed and kept (${js([...reach])}; ${lost.slice(0, 8).join('; ')})`);
}
{
  const first = (is: (n: PlanNode) => boolean): { def: string; path: string; plans: AnatomyPlan[] } => {
    for (const d of componentDefs) { let all: AnatomyPlan[]; try { all = plansOf(d.id); } catch { continue; } if (all.length > 1) for (const plan of all) { const path = planPaths(plan).find((p) => is(p === '.' ? plan.root : p.split('/').reduce((a, x) => a.children.find((c) => c.name === x)!, plan.root))); if (path) return { def: d.id, path, plans: [plan, all.find((p) => p !== plan)!] }; } }
    throw new Error('premise: the catalog has one');
  };
  const on = async (c: { def: string; path: string; plans: AnatomyPlan[] }, edit: (n: Node, m: Node) => void): Promise<{ listed: string[]; n: Node }> => { const { w, at } = await adopted((m) => edit(kid(m, c.path), m), c.plans), u = await update(w, c.def, c.plans, 'keep'); return { listed: u.listed.map((x) => x.slice(x.lastIndexOf(' ') + 1)), n: at(c.path) }; };
  // A small drawn mark stretched one way.
  const mark = first((n) => n.glyphPx !== undefined && !(n as unknown as { absoluteScale?: boolean }).absoluteScale), tall = await on(mark, (n) => { (n.resize as (w: number, h: number) => void)(Number(n.width), Number(n.height) + 10); });
  ok(tall.listed.join() === mark.path && Number(tall.n.height) > Number(tall.n.width), `adopted/a drawn mark made taller: listed and kept (${mark.def} ${js(tall.listed)}; ${tall.n.width}x${tall.n.height})`);
  // Words the plan links to nothing, on a property of their own.
  const fixed = first((n) => n.type === 'TEXT' && !n.propertyRef && !!n.characters), own = await on(fixed, (n, m) => { const id = ((m.parent as Node).addComponentProperty as (a: string, b: string, c: string) => string)('My words', 'TEXT', 'My words'); n.componentPropertyReferences = { ...(n.componentPropertyReferences as object | null ?? {}), characters: id }; n.characters = 'My words'; });
  ok(own.listed.join() === fixed.path && own.n.characters === 'My words', `adopted/words the plan links to nothing, on a property of their own: listed and kept (${fixed.def} ${js(own.listed)}; ${own.n.characters})`);
  // An icon whose component Figma can't give, off Prism3's property.
  const icon = first((n) => !!n.swapTarget), lostMain = await adopted((m) => { const n = kid(m, icon.path); n.componentPropertyReferences = {}; Object.defineProperty(n, 'mainComponent', { configurable: true, value: null }); n.getMainComponentAsync = async () => null; }, icon.plans), pre = await check(lostMain.w, icon.def, icon.plans);
  ok(pre.handEdits.map((h) => h.path).join() === icon.path, `adopted/an icon whose component can't be read: listed (${icon.def} ${js(pre.handEdits.map((h) => h.path))})`);
  // A gradient somebody faded (review of #7147).
  const veil = first((n) => !!(n as unknown as { gradientFill?: unknown }).gradientFill), faded = await on(veil, (n) => { n.fills = (copy(n.fills) as Record<string, unknown>[]).map((p) => ({ ...p, opacity: 0.3 })); });
  ok(faded.listed.join() === veil.path && (faded.n.fills as { opacity?: number }[])[0]!.opacity === 0.3, `adopted/a faded gradient: listed and kept (${veil.def} ${js(faded.listed)}; ${(faded.n.fills as { opacity?: number }[])[0]?.opacity})`);
  // A layer Prism3 builds hidden, shown by Prism3's own switch: the set's, and no edit.
  const off = first((n) => n.visible === false && !!(n as unknown as { visibleProp?: string }).visibleProp), shown = await on(off, (n) => { n.visible = true; });
  ok(!shown.listed.length, `adopted/a layer on Prism3’s switch, turned on for the set: no edit (${off.def} ${js(shown.listed)})`);
}
{
  // Figma rounds a layer it centers or pins far, and each change of its box can leave half a pixel: that is no edit, as it isn't on a variant Prism3 built.
  const plan = plansOf('button').find((p) => p.root.children.some((c) => (c as unknown as { absoluteCenter?: boolean }).absoluteCenter))!, at = plan.root.children.find((c) => (c as unknown as { absoluteCenter?: boolean }).absoluteCenter)!.name;
  const { w } = await adopted((m) => { const n = kid(m, at); n.x = Number(n.x) + 0.5; n.y = Number(n.y) - 1; }, [plan]), pre = await check(w, 'button', [plan]);
  ok(!pre.handEdits.length, `adopted/a layer out of the flow, rounded: half a pixel and a pixel off the middle is no edit (${js(pre.handEdits)})`);
}
{
  // A shape in a drawn icon, set in anything but its color.
  const shape = 'markerGlyph/picture';
  for (const [k, v] of [['opacity', 0.3], ['visible', false], ['effects', OTHER.effects], ['rotation', 15], ['blendMode', 'MULTIPLY']] as const)
    await holds(`a shape in a drawn icon, its ${k}`, 'image', shape, (n) => { n[k] = copy(v); }, (n) => n[k] ?? null, { at: 'markerGlyph' });
  await holds('a shape in a drawn icon, its color taken off', 'image', shape, (n) => { n.fills = []; }, paints('fills'), { at: 'markerGlyph' });
  // The track of Spinner's ring is drawn at 20%, so full is somebody's.
  const plans = plansOf('spinner').slice(0, 2), { w, at } = await adopted((m) => { kid(m, 'ringGlyph/track').opacity = 1; }, plans), u = await update(w, 'spinner', plans, 'keep');
  ok(u.listed.length === 1 && u.listed[0]!.endsWith(' ringGlyph') && at('ringGlyph/track').opacity === 1, `adopted/a shape Prism3 draws faint, at full: listed and kept (${js(u.listed)}; ${at('ringGlyph/track').opacity})`);
  await holds('a layer hidden by a property of their own', 'tag', LABEL, (n, m) => { const id = ((m.parent as Node).addComponentProperty as (a: string, b: string, c: boolean) => string)('Show mine', 'BOOLEAN', false); n.componentPropertyReferences = { visible: id }; n.visible = false; }, (n) => n.visible !== false);
}
{
  // EVERY FIELD AN UPDATE WRITES HAS A RULE. Watched from the build on, on every set: one the writer gains later fails here until it has one.
  const written = new Set<string>();
  for (const d of componentDefs) { let plans: AnatomyPlan[]; try { plans = plansOf(d.id).slice(0, 1); } catch { continue; } if (plans.length) await world(plans, (n, k) => { if (/^(FRAME|COMPONENT|TEXT|SLOT)$/.test(String(n.type)) && !k.startsWith('_')) written.add(k); }); }
  /** Asked under another name, or no layer's own look: why. */
  const NAMED: Record<string, string> = {
    textStyleId: 'textStyle', effectStyleId: 'effectStyle', componentPropertyReferences: 'refs, and the comparison with the plan', name: 'a renamed layer is one added and one lacked', 
    paragraphSpacing: 'a text style’s: a text without the plan’s style is listed', leadingTrim: 'as paragraphSpacing', createSlot: 'how the stand-in makes a slot', parent: 'as above', type: 'as above', removed: 'as above',
    gridColumnCount: 'grid', gridAutoTracks: 'grid', gridItemsPositioning: 'grid', gridRowSizes: 'grid', gridColumnGap: 'grid', gridRowGap: 'grid',
  };
  const open = [...written].filter((k) => !ASKED.has(k) && !(k in NAMED));
  ok(written.size >= 40 && !open.length, `adopted/every field written: each of ${written.size} fields Prism3 writes on a layer has a rule (${open.join(', ')})`);
}
{
  // WHAT LOSES NOTHING, ALL AT ONCE, ON EVERY SET: no link, no exposure, a slot set up otherwise, a place its set gives it, and each frame clipped as Figma gives it. None is an edit.
  const said: string[] = [], did = { links: 0, exposed: 0, slots: 0, clipped: 0 };
  for (const d of componentDefs) {
    let plans: AnatomyPlan[];
    try { plans = plansOf(d.id).slice(0, 2); } catch { continue; }
    if (plans.length < 2) continue;
    const { w, r } = await adopted((m) => {
      const walk = (n: Node, part: PlanNode | undefined): void => {
        const refs = { ...(n.componentPropertyReferences as Record<string, string> | null ?? {}) };
        for (const k of ['characters', 'mainComponent', 'visible']) if (refs[k]) { delete refs[k]; did.links++; }
        if (part && Object.keys(n.componentPropertyReferences as object ?? {}).length) n.componentPropertyReferences = refs;
        if (n.type === 'INSTANCE' && n.isExposedInstance === true) { n.isExposedInstance = false; did.exposed++; }
        if (n.type === 'FRAME' && part?.type === 'FRAME' && part.clipsContent === undefined) { n.clipsContent = true; did.clipped++; }
        if (n.type !== 'INSTANCE') for (const c of (n.children ?? []) as Node[]) { const cp = part?.children.find((x) => x.name === String(c.name).replace(/^↳ /, '')); if (cp) walk(c, cp); }
      };
      walk(m, plans[0]!.root);
      Object.assign(m, { layoutGrow: 1, layoutAlign: 'STRETCH', constraints: { horizontal: 'MAX', vertical: 'MAX' } });   // where its set puts it
      const set = m.parent as Node, defs = (set.componentPropertyDefinitions ?? {}) as Record<string, { type: string }>;
      for (const [k, def] of Object.entries(defs)) if (def.type === 'SLOT') { (set.editComponentProperty as (k: string, v: unknown) => void)(k, { slotSettings: { minChildren: 3 }, preferredValues: [] }); did.slots++; }
    }, plans), pre = await check(w, d.id, plans);
    if (pre.handEdits.length || r.sets[0].differs) said.push(`${d.id}: ${js(pre.editList?.map((e) => [e.layer, e.fields.map((f) => f.what)]))}`);
  }
  ok(!said.length && Object.values(did).every((k) => k > 0), `adopted/loses nothing, every set: ${js(did)} taken off or left as Figma has them, and none is an edit (${said.slice(0, 6).join('; ')})`);
}
{
  // The very variant of a nested component, which the comparison with the plan doesn't say.
  const plans = plansOf('dialog').slice(0, 1), at = planPaths(plans[0]!), parts = new Map(at.map((p) => [p, p === '.' ? plans[0]!.root : p.split('/').reduce((a, s) => a.children.find((c) => c.name === s)!, plans[0]!.root)]));
  const nest = at.find((p) => parts.get(p)!.nestVariant)!, [axis, value] = Object.entries(parts.get(nest)!.nestVariant!)[0]!;
  const named = async (name: string): Promise<number> => { const { w } = await adopted((m) => { const n = kid(m, nest), set = parts.get(nest)!.nestTarget; Object.defineProperty(n, 'mainComponent', { configurable: true, value: { name, type: 'COMPONENT', parent: { name: set, type: 'COMPONENT_SET' } } }); n.getMainComponentAsync = undefined; }, plans); return (await check(w, 'dialog', plans)).handEdits.length; };
  ok(await named(`${axis}=${value}`) === 0 && await named(`${axis}=mine`) === 1, `adopted/another variant of a nested component: listed, and Prism3’s own isn't (${nest}, ${axis})`);
}
{
  // EVERY SET AS DRAWN, UP TO 14 VARIANTS SPREAD OVER IT, one at a time: no edit, and Adopt names none.
  const said: string[] = []; let sets = 0, drawn = 0;
  for (const d of componentDefs) {
    let all: AnatomyPlan[];
    try { all = plansOf(d.id); } catch { continue; }
    if (all.length < 2) continue;   // not a set, so Adopt isn't for it
    sets++;
    const step = Math.max(1, Math.ceil(all.length / 14));
    for (const plan of all.filter((_, i) => i % step === 0)) {
      const two = [plan, all.find((x) => x !== plan)!], { w, r } = await adopted(() => {}, two), pre = await check(w, d.id, two);
      drawn++;
      if (pre.handEdits.length || r.sets[0].differs) said.push(`${d.id} ${planComponentName(plan)}: ${js(pre.editList?.map((e) => [e.layer, e.fields.map((f) => f.what)]))}`);
    }
  }
  ok(drawn > sets && !said.length, `adopted/as drawn, every set: ${drawn} variants of ${sets} sets, and none has an edit (${said.length}: ${said.slice(0, 6).join('; ')})`);
}
for (const def of ['dialog', 'banner', 'button', 'text-field', 'list-item', 'checkbox-row']) {
  const plans = plansOf(def).slice(0, 4), { w } = await adopted(() => {}, plans), pre = await check(w, def, plans);
  ok(pre.handEdits.length === 0, `adopted/as drawn, ${def}: no edit (${js(pre.handEdits.slice(0, 3))})`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} assertions failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);

