/**
 * THE SETTINGS AN UPDATE PUTS BACK ON A LAYER (#7099): blend mode, rotation, dashes, scrolling, truncation, and on a text with no style, paragraph
 * spacing and vertical trim. Each one set by hand is listed, Keep and Accept hold it through the next update too, and Overwrite puts Prism3's back.
 *
 *   npx tsx apps/plugin/test-layer-settings.ts
 *
 * ASKED TWICE: of a file this version built, and of one an earlier version did, whose records say nothing of these (`older`).
 * `settings/every write` holds the cause: it records each field an update sets on each kind of layer, changes it by hand, and asks that the check lists
 * it. A field the executor comes to write later and no one compares fails there by name. The values are typed here, never read off `layer-settings.ts`.
 *
 * Mutations: `settingsMoved` dropped from `hashDiffers` → `settings/… listed` and `every write`; `withSettings` returning `stored` → every `older` arm; the kept settings not
 * copied in `finishUpdated` → `… keep`; the two left in `extra` (`stand`) → `settings/paragraphSpacing on a label …, overwrite`; the two not asked in `marksOn` → `… on an icon the update takes away`; the `SCROLLS` test dropped → `settings/older, before it scrolled`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { BASELINE_KEY } from './src/member-baseline';
import { lookAt } from './src/run-edits';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
console.warn = () => { /* the run log names each edit */ };

type PlanNode = AnatomyPlan['root'];
type Write = (n: Node, k: string) => void;
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((x) => x.id === id)!, { swapTarget: SWAP_TARGET });
const planComps = (n: PlanNode): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(n.children ?? []).flatMap(planComps)];
const NS = 'prism3', FIRST = 'color/keep/changed', THEN = 'color/keep/later';
const painted = (plans: AnatomyPlan[], v: string): AnatomyPlan[] => plans.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; q.root.paints = { ...(q.root.paints ?? {}), fills: v }; return q; });
type World = { host: ApplyHost; api: any; members: () => Node[] };   // eslint-disable-line @typescript-eslint/no-explicit-any
const world = async (plans: AnatomyPlan[], onWrite?: Write): Promise<World> => {
  const page: Page = { children: [] };
  const wrap = onWrite && ((n: Node): Node => new Proxy(n, { set: (t, k, v, r) => { if (typeof k === 'string') onWrite(t, k); return Reflect.set(t, k, v, r); } }));
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), FIRST, THEN])], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => planComps(p.root))])],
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
/** The records as an earlier version left them, and, where asked, the revision that built the variant. */
const older = (w: World, rev?: number): void => {
  for (const m of w.members()) {
    const { settings, ...rest } = JSON.parse(data(m, BASELINE_KEY)) as Record<string, unknown>;
    if (settings === undefined) throw new Error('premise: a record this version writes holds the settings');
    write(m, BASELINE_KEY, JSON.stringify(rest));
    if (rev) write(m, STAMP_KEY, data(m, STAMP_KEY).replace(/\|\d+$/, `|${rev}`));
  }
};
type Choice = 'keep' | 'accept' | 'overwrite';
const check = async (w: World, def: string, plans: AnatomyPlan[]) => (await previewUpdate(w.host, [{ def, plans }], undefined, undefined, undefined, undefined, undefined, undefined, undefined, undefined, true)).sets[0];
const update = async (w: World, def: string, plans: AnatomyPlan[], handEdits: Choice) => {
  const t = [{ def, plans }], pre = await previewUpdate(w.host, t), r = await applyUpdate(w.host, w.api, t, previewHashOf(pre), { choices: { handEdits } });
  return { listed: pre.sets[0].handEdits.map((h) => `${h.member} ${h.path}`), updated: r.outcomes[0].updated.length };
};
const copy = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const js = (v: unknown): string => JSON.stringify(v);

// ── each setting, on each kind of layer Prism3 draws ──
const SET: [field: string, by: unknown, back: unknown, word: string, yours: string, prism3: string][] = [
  ['blendMode', 'MULTIPLY', 'PASS_THROUGH', 'Blend mode', 'Multiply', 'Pass through'], ['rotation', 15, 0, 'Rotation', '15°', '0°'], ['dashPattern', [4, 2], [], 'Border dashes', '4, 2', 'None'],
  ['overflowDirection', 'HORIZONTAL', 'NONE', 'Scrolling', 'Horizontal', 'None'], ['textTruncation', 'ENDING', 'DISABLED', 'Text truncation', 'On', 'Off'],
];
const ON: [def: string, path: string, fields: string[]][] = [
  ['tag', '.', ['blendMode', 'rotation', 'dashPattern', 'overflowDirection']], ['tag', 'content', ['blendMode', 'rotation', 'dashPattern', 'overflowDirection']],
  ['tag', 'content/labelCheck/label', ['blendMode', 'rotation', 'dashPattern', 'textTruncation']], ['banner', 'content/textColumn/body content', ['blendMode', 'rotation', 'dashPattern', 'overflowDirection']],
];
for (const from of ['this version', 'older']) for (const [def, path, fields] of ON) {
  const plans = plansOf(def).slice(0, 2), name = planComponentName(plans[0]!);
  for (const [field, by, back, word, yours, prism3] of SET.filter(([f]) => fields.includes(f))) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
    const w = await world(plans);
    if (from === 'older') older(w);
    const calm = (await check(w, def, painted(plans, FIRST))).handEdits.length, layer = (): Node => kid(w.members().find((m) => m.name === name)!, path);
    layer()[field] = by;
    const said = (await check(w, def, painted(plans, FIRST))).editList ?? [];
    const a = await update(w, def, painted(plans, FIRST), choice), once = js(layer()[field]), b = await update(w, def, painted(plans, THEN), choice === 'accept' ? 'keep' : choice);
    const mine = js([`${name} ${path}`]), want = js(choice === 'overwrite' ? back : by);
    // An accepted edit is listed again when an update would write the variant (#6969), as an edit of any other kind is.
    ok(!calm && js(a.listed) === mine && js(b.listed) === (choice === 'overwrite' ? '[]' : mine) && a.updated === 2 && b.updated === 2 && once === want && js(layer()[field]) === want
      && js(said.map((e) => e.fields)) === js([[{ what: word, yours, prism3 }]]),
    `settings/${field} on ${def} ${path}, ${from}, ${choice}: listed, and ${choice === 'overwrite' ? 'put back' : 'still there after the next update'} (${calm}; ${js(a.listed)}, ${js(b.listed)}; ${once}, ${js(layer()[field])}; ${a.updated}, ${b.updated}; ${js(said.map((e) => e.fields))})`);
  }
}

{
  // A glyph's own shape. Listed, as any edit on one is; that Keep holds none of them is #7139.
  const plans = plansOf('spinner').slice(0, 2), name = planComponentName(plans[0]!), seen: string[] = [];
  for (const from of ['this version', 'older']) for (const [field, by] of SET.slice(0, 2)) {
    const w = await world(plans);
    if (from === 'older') older(w);
    kid(w.members()[0], 'ringGlyph/track')[field] = by;
    const pre = await check(w, 'spinner', painted(plans, FIRST));
    if (js(pre.handEdits.map((h) => `${h.member} ${h.path}`)) !== js([`${name} ringGlyph/track`])) seen.push(`${from} ${field}`);
  }
  ok(!seen.length, `settings/a glyph’s own shape: its blend mode and rotation are listed (${seen.join(', ')})`);
}

// ── the two a text style takes over: set on a label, each takes its style off, as Figma does, and Use Prism3's puts both back ──
for (const from of ['this version', 'older']) for (const [field, by, back] of [['paragraphSpacing', 9, 0], ['leadingTrim', 'CAP_HEIGHT', 'NONE']] as const) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
  const plans = plansOf('tag').slice(0, 2), name = planComponentName(plans[0]!), path = 'content/labelCheck/label', w = await world(plans), at = (): Node => kid(w.members().find((m) => m.name === name)!, path), style = at().textStyleId;
  if (from === 'older') older(w);
  at().textStyleId = ''; at()[field] = by;
  const a = await update(w, 'tag', painted(plans, FIRST), choice), now = [at().textStyleId, at()[field]], marks = w.members().map((m) => data(m, 'memberUpdating')).join('');
  ok(js(a.listed) === js([`${name} ${path}`]) && a.updated === 2 && !marks && js(now) === js(choice === 'overwrite' ? [style, back] : ['', by]),
    `settings/${field} on a label, ${from}, ${choice}: listed, ${choice === 'overwrite' ? 'put back with its style' : 'kept'}, and the variant finished (${js(a.listed)}; ${a.updated}; ${js(now)}; ${marks || 'no mark'})`);
}
{
  const w = await world(plansOf('tag').slice(0, 1)), label = kid(w.members()[0], 'content/labelCheck/label'), look = (): string => js([...lookAt(w.members()[0]).values()].map((l) => [l.own, l.type]));
  label.textStyleId = '';
  const was = look();
  label.paragraphSpacing = 9;
  ok(look() !== was, 'settings/paragraphSpacing while an update runs: one set on a label with no style is still seen');
}

// And while Prism3 waits on Figma to take a style off: what is set on the label then isn't the write's own. Mutation: the two out of `HELD` (`run-edits.ts`) → these.
for (const [field, by] of [['paragraphSpacing', 9], ['leadingTrim', 'CAP_HEIGHT']] as const) {
  const plans = plansOf('tag').slice(0, 2), path = 'content/labelCheck/label', w = await world(plans), label = kid(w.members()[0], path), call = label.setTextStyleIdAsync as (id: string) => Promise<void>;
  const bare = plans.map((p) => { const q = copy(p), walk = (n: typeof q.root): void => { if (n.name === 'label') delete (n as { textStyle?: string }).textStyle; n.children.forEach(walk); }; walk(q.root); return q; });
  let fired = false;
  Object.defineProperty(label, 'setTextStyleIdAsync', { configurable: true, writable: true, enumerable: false, value: async (id: string) => { await call.call(label, id); if (!fired && id === '') { fired = true; label[field] = by; } } });
  await update(w, 'tag', bare, 'keep');
  const pre = await check(w, 'tag', bare);
  ok(fired && label[field] === by && js(pre.handEdits.map((h) => h.path)) === js([path]), `settings/${field} set while Prism3 takes the style off: it stays, and the next check lists it (${fired}; ${js(pre.handEdits)})`);
}

// ── an icon the update takes away, with a blend mode or a rotation on it ──
for (const [field, by, word, yours] of [['blendMode', 'MULTIPLY', 'Blend mode', 'Multiply'], ['rotation', 15, 'Rotation', '15°']] as const) {
  const plans = plansOf('tag').slice(0, 2), name = planComponentName(plans[0]!), path = 'content/leadingVisual', w = await world(plans), icon = kid(w.members()[0], path);
  const less = plans.map((p) => { const q = JSON.parse(js(p)) as AnatomyPlan, c = q.root.children.find((x) => x.name === 'content')!; c.children = c.children.filter((x) => x.name !== 'leadingVisual'); return q; });
  if (icon.type !== 'INSTANCE') throw new Error('premise: the icon is an instance');
  const calm = (await check(w, 'tag', less)).handEdits.length;
  icon[field] = by;
  const stays = (await check(w, 'tag', painted(plans, FIRST))).handEdits.length, pre = await check(w, 'tag', less), r = await update(w, 'tag', less, 'keep');
  ok(!calm && !stays && js(r.listed) === js([`${name} ${path}`]) && !icon.removed && icon[field] === by && js(pre.editList?.map((e) => e.fields)) === js([[{ what: word, yours }]]),
    `settings/${field} on an icon the update takes away: listed there and kept, and nothing is said while the icon stays (${calm}, ${stays}; ${js(r.listed)}; ${js(pre.editList?.map((e) => e.fields))})`);
}

// ── scrolling, where the plan asks for it ──
{
  const scrolls = componentDefs.filter((d) => d.figmaProperties).flatMap((d) => {
    const found = new Set<string>(), walk = (n: PlanNode): void => { if (n.overflowDirection) found.add(`${d.id} ${n.type} ${n.name} ${n.overflowDirection}`); n.children.forEach(walk); };
    try { plansOf(d.id).forEach((p) => walk(p.root)); } catch { /* not drawn alone */ }
    return [...found];
  });
  ok(js(scrolls.sort()) === js(['dialog CONTENT_SLOT body VERTICAL', 'popover CONTENT_SLOT body VERTICAL']), `settings/who scrolls: a dialog's body and a popover's, and nothing else. One added or dropped has to be told in \`layer-settings.ts\`, or an untouched older variant reads as edited (${scrolls.join('; ')})`);
}
for (const def of ['dialog', 'popover']) for (const from of ['this version', 'older']) {
  const plans = plansOf(def).slice(0, 2), name = planComponentName(plans[0]!), seen: string[] = [];
  for (const by of ['NONE', 'HORIZONTAL']) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
    const w = await world(plans);
    if (from === 'older') older(w);
    const calm = (await check(w, def, painted(plans, FIRST))).handEdits.length, layer = (): Node => kid(w.members().find((m) => m.name === name)!, 'body');
    if (layer().overflowDirection !== 'VERTICAL') throw new Error('premise: the body is built scrolling');
    layer().overflowDirection = by;
    const a = await update(w, def, painted(plans, FIRST), choice), once = layer().overflowDirection, b = await update(w, def, painted(plans, THEN), choice === 'accept' ? 'keep' : choice), mine = js([`${name} body`]), want = choice === 'overwrite' ? 'VERTICAL' : by;
    if (calm || js(a.listed) !== mine || js(b.listed) !== (choice === 'overwrite' ? '[]' : mine) || once !== want || layer().overflowDirection !== want) seen.push(js([by, choice, calm, a.listed, b.listed, once, layer().overflowDirection]));
  }
  ok(!seen.length, `settings/scrolling on ${def} body, ${from}: untouched it is no edit; turned off or sideways it is listed, kept, accepted and put back (${seen.join(' ')})`);
}
{
  const plans = plansOf('dialog').slice(0, 2), w = await world(plans);
  older(w, 48);
  for (const m of w.members()) kid(m, 'body').overflowDirection = 'NONE';
  const r = await update(w, 'dialog', painted(plans, FIRST), 'keep');
  ok(!r.listed.length && r.updated === 2 && w.members().every((m) => kid(m, 'body').overflowDirection === 'VERTICAL'), `settings/older, before it scrolled: a dialog built before its body scrolled reads as unedited, and takes the update (${js(r)})`);
}

// ── nobody's edit ──
for (const def of ['tag', 'dialog', 'popover', 'banner', 'spinner', 'button', 'text-field', 'card-row', 'provider-logo', 'sign-in-button']) {
  const plans = plansOf(def).slice(0, 6), w = await world(plans), fresh = (await check(w, def, painted(plans, FIRST))).handEdits.length;
  older(w);
  const old = (await check(w, def, painted(plans, FIRST))).handEdits.length;
  for (const m of w.members()) for (const n of [m, ...(m.findAll as (f: () => boolean) => Node[])(() => true)]) { if (n.type !== 'INSTANCE') n.blendMode = 'NORMAL'; n.rotation = n.type === 'INSTANCE' ? n.rotation : 0.0004; }
  const host = (await check(w, def, painted(plans, FIRST))).handEdits.length;
  ok(fresh + old + host === 0, `settings/untouched ${def}: no edit, built by this version, by an earlier one, or with a blend mode and an angle as Figma may give them (${fresh}, ${old}, ${host})`);
}
{
  // Stopped part-way, with no record of how: the layers the update was writing can't be told from an edit, and one of these can.
  const plans = plansOf('tag').slice(0, 2), name = planComponentName(plans[0]!), w = await world(plans), m = w.members().find((x) => x.name === name)!;
  kid(m, 'content').rotation = 15;
  write(m, 'memberUpdating', '[]');
  const r = await update(w, 'tag', painted(plans, FIRST), 'keep');
  ok(js(r.listed) === js([`${name} content`]) && kid(m, 'content').rotation === 15, `settings/half-written: on a variant an update stopped part-way through, it is still listed and kept (${js(r.listed)}; ${kid(m, 'content').rotation})`);
}

// ── THE CAUSE: every field an update writes is one the check sees ──
/** Another value for each field an update sets, by hand. */
const OTHER: Record<string, unknown> = {
  blendMode: 'MULTIPLY', rotation: 15, dashPattern: [4, 2], overflowDirection: 'HORIZONTAL', textTruncation: 'ENDING', opacity: 0.3, visible: false, clipsContent: true, strokeAlign: 'OUTSIDE', strokeWeight: 5, effects: [{ type: 'LAYER_BLUR', radius: 4, visible: true }],
  layoutAlign: 'CENTER', layoutGrow: 1, constraints: { horizontal: 'MAX', vertical: 'MAX' }, layoutMode: 'VERTICAL', layoutWrap: 'WRAP', primaryAxisAlignItems: 'MAX', counterAxisAlignItems: 'MAX', primaryAxisSizingMode: 'FIXED', counterAxisSizingMode: 'FIXED',
  itemSpacing: 31, paddingLeft: 31, paddingRight: 31, paddingTop: 31, paddingBottom: 31, topLeftRadius: 31, topRightRadius: 31, bottomLeftRadius: 31, bottomRightRadius: 31, fills: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }], strokes: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 } }],
  textAlignHorizontal: 'RIGHT', textAlignVertical: 'BOTTOM', textAutoResize: 'NONE', strokesIncludedInLayout: true, layoutPositioning: 'ABSOLUTE', minHeight: 301, minWidth: 301, maxWidth: 302,
  strokeTopWeight: 5, strokeRightWeight: 5, strokeBottomWeight: 5, strokeLeftWeight: 5, textStyleId: '', effectStyleId: 'S:mine', fontName: { family: 'Other', style: 'Bold' }, fontSize: 31, lineHeight: { unit: 'PIXELS', value: 61 },
  paragraphSpacing: 9, leadingTrim: 'CAP_HEIGHT', layoutSizingHorizontal: 'FIXED', layoutSizingVertical: 'FIXED',
};
/** Written, and no edit of a layer's own: why. */
const ELSEWHERE: Record<string, string> = {
  createSlot: 'how the stand-in makes a slot', parent: 'as above', type: 'as above', removed: 'as above',
  name: 'a renamed layer reads as one removed and one added', characters: 'a text its property drives is the set’s', componentPropertyReferences: 'survival/link', x: 'where a layer sits: `Baseline.place`', y: 'where a layer sits: `Baseline.place`',
};
{
  const written = new Map<string, Set<string>>(), unknown = new Set<string>(), missed: string[] = [];
  let on = false, asked = 0;
  for (const def of ['tag', 'dialog', 'banner']) {
    const plans = plansOf(def).slice(0, 1), at = new Map<string, string>();
    on = true;   // from the build on: an update may leave alone what the file holds already, and a build sets every field
    const first = await world(plans, (n, k) => { if (on && /^(FRAME|COMPONENT|TEXT|SLOT)$/.test(String(n.type)) && !k.startsWith('_')) { const s = written.get(`${def} ${n.type}`) ?? new Set(); s.add(k); written.set(`${def} ${n.type}`, s); } });
    const walk = (n: Node, p: string): void => { if (!at.has(String(n.type)) || p === 'body') at.set(String(n.type), p); if (n.type !== 'INSTANCE') for (const c of (n.children ?? []) as Node[]) walk(c, p === '.' ? String(c.name).replace(/^↳ /, '') : `${p}/${String(c.name).replace(/^↳ /, '')}`); };
    walk(first.members()[0], '.');
    await update(first, def, painted(plans, FIRST), 'overwrite');
    on = false;
    for (const [type, path] of at) for (const k of written.get(`${def} ${type}`) ?? []) {
      if (k in ELSEWHERE) continue;
      if (!(k in OTHER)) { unknown.add(k); continue; }
      const w = await world(plans), layer = kid(w.members()[0], path), was = js(layer[k]);
      // As Figma does, a value set by hand takes the variable off, and the text style.
      try { if (/^(font|line)/.test(k)) layer.textStyleId = ''; if ((layer.boundVariables as Record<string, unknown> | undefined)?.[k]) (layer.setBoundVariable as (f: string, v: null) => void)(k, null); layer[k] = OTHER[k]; } catch { continue; }
      if (js(layer[k]) === was || js(layer[k]) !== js(OTHER[k])) continue;   // it holds that already, or the host won't take it there
      asked++;
      const r = await update(w, def, painted(plans, FIRST), 'keep');
      if (!r.listed.length) missed.push(`${def} ${type} ${k}${js(layer[k]) === js(OTHER[k]) ? ', still there' : ', put back'}`);
    }
  }
  ok(!unknown.size, `settings/every write, known: each field an update sets is changed by hand below, or named with why not (${[...unknown].join(', ')})`);
  ok(asked >= 200 && !missed.length, `settings/every write, listed: each of ${asked} fields an update sets on a frame, a slot, a text and the variant, changed by hand, is an edit the check lists (${missed.join('; ')})`);
}

if (failed) { console.error(`\n✗ ${failed} of ${executed} assertions failed`); process.exit(1); }
console.log(`\n✓ all passed — ${executed} assertions executed`);
