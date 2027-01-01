/**
 * AN UPDATE SETS ONLY WHAT DIFFERS (#6595), over the component shim, through `previewUpdate` and `applyUpdate` as the plugin runs them.
 *
 *   npx tsx apps/plugin/test-update-writes.ts
 *
 * With every set due and nothing about the drawing different, an update set every property again: 613,546 writes over the shim's
 * 5,463 variants. Three things are held: that it writes little, that what differs is still written, and that a layer it leaves as it
 * is still counts as Prism3's, so nothing that moves it reads as a person's edit.
 *
 * THAT THE DRAWING IS THE SAME, over every set, is `reach-draw.ts`'s to say, which `lint-executor-reach.ts` runs for the revision.
 *
 * INDEPENDENCE (docs/34). Writes are counted by a view around the shim's nodes, and the cap is typed here. What a variant should look
 * like is how it looked before it was damaged, read off the node. The values in `value/…` are typed from Figma's typings.
 *
 * Arms, and the mutation each fails under, in `src/put-what-differs.ts` unless named:
 *   same/writes         nothing differs: at most 7 writes a variant, its marks and its record aside; it was 118 to 175. `putter(false)` (`write-components.ts`) → fails.
 *   same/drawn          and the variants are as they were.
 *   edited/<field>      a field somebody changed is put back. That field taken out of its write, or `alike` true for any two of
 *                       a kind → fails.
 *                       `constraints`, `layoutAlign`, `layoutGrow` and `layoutPositioning` say where a layer sits. `byParent` always
 *                       holding the pinning (`write-components.ts`) → `edited/constraints`.
 *   handled/moved       the padding changed, so a focus ring is resized by its parent, with nothing of its own to set: nobody's edit.
 *                       `during?.wrote(ex)` at the head of `own` only after a write (`write-components.ts`) → fails.
 *   handled/edited      a color given to a label Prism3 has passed over, while it waits on the next layer, is kept and named.
 *   value/<what>        each case that is set though it reads the same, and the ones that are left. The condition dropped → its arm.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { drawn } from './reach-draw';
import { SWAP_TARGET } from './src/build-deps';
import { textStyleOverrides } from './text-override-shape';
import { UPDATING_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { putter } from './src/put-what-differs';
import { applyUpdate, previewHashOf, type ApplyHost, type HandEditChoice } from './src/update-apply';
import { previewUpdate } from './src/update-plan';
import { STAMP_KEY, applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const say = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) say(...a); };
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) say(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim's nodes and the plan's, read by name

/* ── a file, and a count of what is set in it ── */
let tally: Map<string, number> | null = null;
const CALLS = new Set(['setBoundVariable', 'resize', 'setTextStyleIdAsync', 'setEffectStyleIdAsync', 'setProperties', 'swapComponent', 'appendChild', 'insertChild', 'remove', 'lockAspectRatio', 'unlockAspectRatio']);
let inside = 0;
const note = (k: string): void => { if (tally && !inside) tally.set(k, (tally.get(k) ?? 0) + 1); };
/** A node seen through: each field set and each call above counts once. What the shim does inside a call is its own. */
const counted = (n: Node): Node => new Proxy(n, {
  get(t, k, r) {
    const v = Reflect.get(t, k, r);
    if (!tally || typeof k !== 'string' || !CALLS.has(k) || typeof v !== 'function') return v;
    return (...a: unknown[]) => { note(k); inside++; try { return v.apply(r, a); } finally { inside--; } };
  },
  set(t, k, v, r) { if (typeof k === 'string' && !k.startsWith('_')) note(k); inside++; try { return Reflect.set(t, k, v, r); } finally { inside--; } },
});
const comps = (n: Any): string[] => [...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => String(o.value)), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(comps)];
const world = async (def: string, plans: AnatomyPlan[], more: AnatomyPlan[] = []) => {
  const page: Page = { children: [] }, all = [...plans, ...more], asInstance = figmaInstances(page);
  const shim = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: (n) => counted(asInstance(n)),
  }) as Any;
  await applyComponentPlan(plans, shim);
  const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (page.children.find((n) => n.type === 'COMPONENT_SET') as Any).children as Any[];
  const update = async (to: AnatomyPlan[], handEdits: HandEditChoice = 'keep') => {
    // As an older plugin left them: each is due, whatever it looks like.
    for (const m of members) m.setSharedPluginData(NS, STAMP_KEY, m.getSharedPluginData(NS, STAMP_KEY).replace(/\|[^|]*$/, '|0'));
    const t = [{ def, plans: to }], hash = previewHashOf(await previewUpdate(host, t));
    return applyUpdate(host, shim, t, hash, { choices: { handEdits }, chunk: 1, yieldTo: async () => {} });
  };
  return { members, update, shim };
};
const plansOf = (def: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === def)!, { swapTarget: SWAP_TARGET });
const part = (n: Any, name: string): Any => { for (const c of n.children ?? []) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : part(c, name); if (d) return d; } return undefined; };
const look = (m: Any): string => JSON.stringify(drawn(m));

/* ── nothing differs ── */
say('Every variant due, and nothing about it different (#6595)');
for (const [def, n] of [['tag', 45], ['text-field', 24], ['list-item', 13]] as const) {
  const plans = plansOf(def).slice(0, n), w = await world(def, plans);
  await w.update(plans);   // what only a first update sets on a fresh build: each instance's own visibility
  const was = w.members.map(look);
  tally = new Map();
  const r = await w.update(plans);
  const all = [...tally].sort((a, b) => b[1] - a[1]), sum = all.reduce((a, [, x]) => a + x, 0);
  tally = null;
  ok(r.outcomes[0]!.updated.length === plans.length && sum / plans.length <= 7, `same/writes ${def}: ${plans.length} variants updated with ${(sum / plans.length).toFixed(1)} writes each, at most 7 (${JSON.stringify(all.slice(0, 5))})`);
  const now = w.members.map(look), stamp = (x: string): string => x.replace(/\|\d+(?=["\\])/g, '|R');
  ok(now.every((x, i) => stamp(x) === stamp(was[i]!)), `same/drawn ${def}: and each is as it was`);
}

/* ── one field differs ── */
say('A field somebody changed is put back');
{
  const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 } }], bind = (k: string) => (n: Any): void => { n.setBoundVariable(k, null); n[k] = 31; };
  const FRAMES: Record<string, (n: Any) => void> = {
    fills: (n) => { n.fills = RED; }, strokes: (n) => { n.strokes = RED; }, strokeAlign: (n) => { n.strokeAlign = 'OUTSIDE'; }, dashPattern: (n) => { n.dashPattern = [3, 3]; }, opacity: (n) => { n.opacity = 0.5; },
    blendMode: (n) => { n.blendMode = 'MULTIPLY'; }, rotation: (n) => { n.rotation = 12; }, effects: (n) => { n.effects = [{ type: 'LAYER_BLUR', radius: 4, visible: true }]; }, visible: (n) => { n.visible = false; },
    clipsContent: (n) => { n.clipsContent = true; }, overflowDirection: (n) => { n.overflowDirection = 'VERTICAL'; }, primaryAxisAlignItems: (n) => { n.primaryAxisAlignItems = 'MAX'; }, counterAxisAlignItems: (n) => { n.counterAxisAlignItems = 'MAX'; },
    strokesIncludedInLayout: (n) => { if (n.layoutMode && n.layoutMode !== 'NONE') n.strokesIncludedInLayout = !n.strokesIncludedInLayout; },
    itemSpacing: (m) => bind('itemSpacing')(part(m, 'content')), paddingLeft: bind('paddingLeft'), topLeftRadius: bind('topLeftRadius'), strokeWeight: bind('strokeWeight'), maxWidth: (n) => { n.maxWidth = 40; },
  };
  const TEXTS: Record<string, (n: Any) => void> = {
    'text fills': (n) => { n.fills = RED; }, 'text strokes': (n) => { n.strokes = RED; }, textAlignVertical: (n) => { n.textAlignVertical = 'BOTTOM'; }, textAlignHorizontal: (n) => { n.textAlignHorizontal = 'RIGHT'; }, textAutoResize: (n) => { n.textAutoResize = 'NONE'; },
    // Where it sits, which Prism3 leaves at Figma's default here.
    constraints: (n) => { n.constraints = { horizontal: 'MAX', vertical: 'MAX' }; }, layoutAlign: (n) => { n.layoutAlign = 'STRETCH'; }, layoutGrow: (n) => { n.layoutGrow = 1; }, layoutPositioning: (n) => { n.layoutPositioning = 'ABSOLUTE'; },
    textTruncation: (n) => { n.textTruncation = 'ENDING'; }, paragraphSpacing: (n) => { n.paragraphSpacing = 9; }, leadingTrim: (n) => { n.leadingTrim = 'CAP_HEIGHT'; }, 'text style': (n) => { n.fontSize = 77; n._textStyleId = n.textStyleId = ''; },
  };
  const plans = plansOf('tag').slice(0, 36), w = await world('tag', plans);
  await w.update(plans);
  const cases = [...Object.entries(FRAMES).map(([k, f]) => [k, f, false] as const), ...Object.entries(TEXTS).map(([k, f]) => [k, f, true] as const)];
  /** The drawing alone: the plain number a variable stands over, and the shim's own notes, are no part of it. */
  const face = (m: Any): string => { const strip = (x: Any): Any => { for (const k of Object.keys(x)) if (/^_/.test(k) || x[k] === null || x.boundVariables?.[k] || (k === 'strokeWeight' && x.boundVariables?.strokeTopWeight)) delete x[k]; x.children?.forEach(strip); return x; }; return JSON.stringify(strip(drawn(m))); };
  const was = w.members.map(face);
  cases.forEach(([, damage, text], i) => { const m = w.members[i]; damage(text ? part(m, 'label') : m); });
  const hurt = w.members.map(face);
  await w.update(plans, 'overwrite');
  cases.forEach(([k], i) => ok(hurt[i] !== was[i] && face(w.members[i]) === was[i], `edited/${k}: changed, and put back (${hurt[i] !== was[i]})`));
}

/* ── a layer left as it is is still Prism3's ── */
say('A layer with nothing to set is still told as Prism3’s');
{
  const now = plansOf('tab-item').filter((p) => part(p.root, 'focusRing') && part(p.root, 'label')?.textStyle).slice(0, 4);
  const older = now.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: Any): void => { for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) n.bound[k] = 'space/0'; n.children.forEach(walk); }; walk(q.root); return q; });
  const w = await world('tab-item', older, now), ring = (m: Any): string => { const r = part(m, 'focusRing'); return [r.x, r.y, r.width, r.height].join(); };
  const was = w.members.map(ring), r = await w.update(now), o = r.outcomes[0]!;
  ok(w.members.every((m, i) => ring(m) !== was[i]) && o.updated.length === now.length && !o.meanwhile, `handled/moved: the padding changed, every ring took its new size, and nobody is said to have changed anything (${o.updated.length} of ${now.length}, ${JSON.stringify(o.meanwhile ?? null)})`);
}
{
  const plans = plansOf('tag').filter((p) => part(p.root, 'closeGlyph') && part(p.root, 'label')).slice(0, 3), w = await world('tag', plans), m = w.members[1], label = part(m, 'label'), glyph = part(m, 'closeGlyph');
  await w.update(plans);
  const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }], main = glyph.getMainComponentAsync;
  let did = false;
  Object.defineProperty(glyph, 'getMainComponentAsync', { configurable: true, writable: true, enumerable: false, value: async () => { const x = await main.call(glyph); if (!did && m.getSharedPluginData(NS, UPDATING_KEY)) { did = true; label.fills = RED; } return x; } });
  const o = (await w.update(plans)).outcomes[0]!;
  ok(did && JSON.stringify(label.fills).includes('"r":0.8') && [...(o.meanwhile?.left ?? []), ...(o.meanwhile?.kept ?? [])].join() === m.name, `handled/edited: a color given to a label already passed over stays, and its variant alone is named (${did}, ${JSON.stringify(o.meanwhile ?? null)})`);
}

/* ── what counts as the same ── */
say('What is left, and what is set though it reads the same');
{
  const put = putter(true), mixed = Symbol('mixed');
  /** A node that says which field was set. */
  const host = (type: string, fields: Record<string, unknown>) => {
    const sets: string[] = [];
    const n = new Proxy({ type, ...fields, setBoundVariable: (f: string) => { sets.push(`bind ${f}`); }, resize: () => { sets.push('resize'); }, unlockAspectRatio: () => { sets.push('unlock'); } } as Any, { set: (_t, k) => { sets.push(String(k)); return true; } });
    return { n, sets };
  };
  const left = (what: string, type: string, fields: Record<string, unknown>, act: (n: Any) => void): void => { const h = host(type, fields); act(h.n); ok(h.sets.length === 0, `value/${what}: left as it is (${h.sets.join()})`); };
  const set = (what: string, type: string, fields: Record<string, unknown>, act: (n: Any) => void): void => { const h = host(type, fields); act(h.n); ok(h.sets.length > 0, `value/${what}: set (${h.sets.join()})`); };
  const solid = (id?: string, more = {}) => ({ type: 'SOLID', color: { r: 0.1, g: 0.2, b: 0.3 }, ...(id ? { boundVariables: { color: { type: 'VARIABLE_ALIAS', id } } } : {}), ...more });
  const AS_READ = { visible: true, opacity: 1, blendMode: 'NORMAL', boundVariables: {} }, f32 = (p: Any) => ({ ...p, color: { r: Math.fround(0.1), g: Math.fround(0.2), b: Math.fround(0.3) } });
  left('a number at float32', 'FRAME', { opacity: Math.fround(0.1) }, (n) => put.set(n, 'opacity', 0.1));
  set('a number beside it', 'FRAME', { opacity: 0.1000001 }, (n) => put.set(n, 'opacity', 0.1));
  left('a paint as Figma fills it in', 'FRAME', { fills: [{ ...AS_READ, ...f32(solid()) }], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid()]));
  left('a bound paint', 'FRAME', { fills: [{ ...AS_READ, ...f32(solid('V:1')) }], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid('V:1')]));
  set('a paint on another variable', 'FRAME', { fills: [{ ...AS_READ, ...f32(solid('V:2')) }], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid('V:1')]));
  set('a paint whose opacity went back to 1', 'FRAME', { fills: [{ ...AS_READ, ...f32(solid('V:1')) }], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid('V:1', { opacity: 0.1 })]));
  set('a paint somebody hid', 'FRAME', { fills: [{ ...AS_READ, ...f32(solid('V:1')), visible: false }], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid('V:1')]));
  set('a second paint', 'FRAME', { fills: [solid('V:1'), solid('V:1')], fillStyleId: '' }, (n) => put.set(n, 'fills', [solid('V:1')]));
  set('a paint a style gives', 'FRAME', { fills: [solid()], fillStyleId: 'S:1' }, (n) => put.set(n, 'fills', [solid()]));
  set('no effects under a style', 'FRAME', { effects: [], effectStyleId: 'S:1' }, (n) => put.set(n, 'effects', []));
  set('a mixed value', 'TEXT', { fills: mixed }, (n) => put.set(n, 'fills', []));
  set('a plain number under a variable', 'FRAME', { itemSpacing: 0, boundVariables: { itemSpacing: { id: 'V:1' } } }, (n) => put.set(n, 'itemSpacing', 0));
  set('a stroke weight a side holds', 'FRAME', { strokeWeight: 1, boundVariables: { strokeTopWeight: { id: 'V:1' } } }, (n) => put.set(n, 'strokeWeight', 1));
  /** A text of one run, with what is set over its style. */
  const over = (...k: Parameters<typeof textStyleOverrides>) => ({ getStyledTextSegments: () => [{ textStyleOverrides: textStyleOverrides(...k) }] });
  left('words', 'TEXT', { characters: 'Go', ...over() }, (n) => put.set(n, 'characters', 'Go'));
  set('words with a word made bold', 'TEXT', { characters: 'Go', ...over('SEMANTIC_WEIGHT') }, (n) => put.set(n, 'characters', 'Go'));
  set('words in two sizes', 'TEXT', { characters: 'Go', fontSize: mixed, ...over() }, (n) => put.set(n, 'characters', 'Go'));
  ok(put.has({ type: 'TEXT', textStyleId: 'S:1', ...over() }, 'textStyleId', 'S:1') && !put.has({ type: 'TEXT', textStyleId: 'S:1', ...over('SEMANTIC_WEIGHT') }, 'textStyleId', 'S:1'), 'value/a text style: left, and set again over a word made bold');
  const v = { id: 'V:1' }, sides = (id: string, last = id) => ({ strokeTopWeight: { id }, strokeRightWeight: { id }, strokeBottomWeight: { id }, strokeLeftWeight: { id: last } });
  left('a binding', 'FRAME', { boundVariables: { itemSpacing: v } }, (n) => put.bind(n, 'itemSpacing', v));
  set('a binding to another variable', 'FRAME', { boundVariables: { itemSpacing: { id: 'V:2' } } }, (n) => put.bind(n, 'itemSpacing', v));
  left('a stroke weight, held on its sides', 'FRAME', { boundVariables: sides('V:1') }, (n) => put.bind(n, 'strokeWeight', v));
  set('a stroke weight one side holds otherwise', 'FRAME', { boundVariables: sides('V:1', 'V:2') }, (n) => put.bind(n, 'strokeWeight', v));
  set('a bound height on a layer that hugs', 'FRAME', { layoutSizingVertical: 'HUG', boundVariables: { height: v } }, (n) => put.bind(n, 'height', v));
  left('a size', 'FRAME', { width: 20, height: 20 }, (n) => put.size(n, 20, 20));
  set('a size a variable gives', 'FRAME', { width: 20, height: 20, boundVariables: { width: v } }, (n) => put.size(n, 20, 20));
  set('a size that hugs', 'FRAME', { width: 20, height: 20, layoutSizingHorizontal: 'HUG' }, (n) => put.size(n, 20, 20));
  {
    const h = host('FRAME', { layoutAlign: 'STRETCH', counterAxisSizingMode: 'FIXED' });
    put.set(h.n, 'counterAxisSizingMode', 'AUTO'); put.set(h.n, 'layoutAlign', 'STRETCH');
    ok(h.sets.join() === 'counterAxisSizingMode,layoutAlign,layoutAlign', `value/a fill after its sizing: off and on again, last (${h.sets.join()})`);
  }
  left('a fill, its sizing left', 'FRAME', { layoutAlign: 'STRETCH', counterAxisSizingMode: 'FIXED' }, (n) => { put.set(n, 'counterAxisSizingMode', 'FIXED'); put.set(n, 'layoutAlign', 'STRETCH'); });
  const hugs = { width: 320, height: 90, layoutMode: 'VERTICAL', primaryAxisSizingMode: 'AUTO', counterAxisSizingMode: 'AUTO' };
  set('a width a layer only hugs to', 'FRAME', hugs, (n) => put.size(n, 320, 90, ['width']));
  left('a width of its own, its height hugging', 'FRAME', { ...hugs, counterAxisSizingMode: 'FIXED' }, (n) => put.size(n, 320, 90, ['width']));
  left('no lock', 'FRAME', { targetAspectRatio: null }, (n) => put.unlock(n));
  set('a lock', 'FRAME', { targetAspectRatio: { x: 1, y: 1 } }, (n) => put.unlock(n));
  const unreadable = host('FRAME', {});
  Object.defineProperty(unreadable.n, 'rotation', { configurable: true, get: () => { throw new Error('no'); } });
  put.set(unreadable.n, 'rotation', 0);
  ok(unreadable.sets.length === 1, 'value/one that can’t be read: set');
  // An instance reads its component's value until it has one of its own.
  const from = (main: Record<string, unknown> | undefined) => (act: (n: Any) => void) => (n: Any): void => { put.of(n, main); act(n); };
  set('an instance’s value its component has too', 'INSTANCE', { topLeftRadius: 4 }, from({ topLeftRadius: 4 })((n) => put.set(n, 'topLeftRadius', 4)));
  left('an instance’s own value', 'INSTANCE', { topLeftRadius: 4 }, from({ topLeftRadius: 8 })((n) => put.set(n, 'topLeftRadius', 4)));
  set('an instance whose component isn’t known', 'INSTANCE', { topLeftRadius: 4 }, from(undefined)((n) => put.set(n, 'topLeftRadius', 4)));
  left('where an instance sits', 'INSTANCE', { x: 4 }, from({ x: 4 })((n) => put.set(n, 'x', 4)));
  set('an ink its component has too', 'VECTOR', { fills: [solid('V:1')] }, (n) => put.setInside(n, 'fills', [solid('V:1')], { fills: [solid('V:1')] }));
  left('an ink put on a layer inside', 'VECTOR', { fills: [solid('V:1')] }, (n) => put.setInside(n, 'fills', [solid('V:1')], { fills: [solid('V:2')] }));
  const built = host('FRAME', { opacity: 1 });
  putter(false).set(built.n, 'opacity', 1);
  ok(built.sets.length === 1, 'value/a build: sets everything (#865)');
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
