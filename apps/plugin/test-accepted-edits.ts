/**
 * #6969 — A HAND EDIT ITS RECORD HOLDS AS BUILT, AND ONE ON A LAYER THAT DRAWS WRONG. An update that wrote such a variant put Prism3's
 * values back, and its check listed nothing.
 *
 *   npx tsx apps/plugin/test-accepted-edits.ts
 *
 * THE WORLD is a file as Update file met it: Radio control's ring set to 1px by hand on all 60 variants and accepted, so each record holds it as
 * built. `before` takes off what #6969 records, which is how every file is until its next update.
 *
 * INDEPENDENCE (docs/34): counts, names and values are typed here; what is read is the layer and the check's list.
 *
 * Mutations this fails by name:
 *   · what the up-to-date variants hold not asked (`upToDate`) → `issue/listed`, `issue/kept`;
 *   · `Baseline.accepted` not read → `every field/…`; not written → the same; dropped by a Keep → `again/kept`;
 *   · a plain value not asked about where the plan stood (`plain`) → `redrawn/listed`; asked whatever the plan did, or on a variant only marked as unproven → `older plan/untouched`, `older plan/marked`;
 *   · a lost binding that shows nothing counted (`to.some(same)`) → `lost binding/untouched`;
 *   · damage hiding every edit on its layer, as before → `damaged/kept`; the row's count taken from the state alone (`editedIn`) → `damaged/counted`;
 *   · links or a swap a person accepted a reason to write the variant → `links/current`, `swap/current`;
 *   · another variable not asked about where the plan stood (`other`) → `rebound/redrawn`; what the 56 hold not written down → `rebound/later`;
 *   · the pass after load without it → `print/alike`; without the damage on such a variant → `print/damaged`.
 */
import './fast-yield';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { NS } from './src/persist-figma';
import { BASELINE_KEY, UNPROVEN_KEY } from './src/member-baseline';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { captureBaselines, checkedSetOf, handEditsOf, previewLine, previewUpdate, type SetPreview } from './src/update-plan';
import { applyUpdate, previewHashOf, type UpdateChoices } from './src/update-apply';
import { makeShim, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const EXTRA = ['space/0', 'border-width/hairline', 'space/999', 'radius/round', 'color/border/danger', 'color/disabled/fill', 'color/disabled/on-fill', 'border-width/thick'];
type Any = any;
const comps = (n: Any): string[] => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => o.value), ...(n.children ?? []).flatMap(comps)].filter(Boolean);
const file = async (id: string, plans: AnatomyPlan[], rings = false) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), ...EXTRA])], styles: [...new Set([...plans.flatMap((p) => planTextStyles(p.root))])],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => comps(p.root))])].filter((c) => !rings || c !== 'focus-ring'),
    ...(rings ? { fileNodes: [{ name: 'focus-ring', type: 'COMPONENT_SET', variants: ['surface=default', 'surface=inverse'] }] } : {}),
    page, liveRoot: true, identities: true, scaleConstrained: true,
  } as Any) as Any;
  await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as Any;
  const variants = (page.children.find((n) => n.type === 'COMPONENT_SET') as Any).children as Any[];
  const varId = async (name: string): Promise<string> => (await api.variables.getLocalVariablesAsync()).find((v: { name: string }) => v.name.endsWith(`/${name}`)).id;
  const check = async (p: AnatomyPlan[]): Promise<SetPreview> => (await previewUpdate(host, [{ def: id, plans: p }])).sets[0];
  const update = async (p: AnatomyPlan[], handEdits: UpdateChoices['handEdits'] = 'keep') => { const t = [{ def: id, plans: p }]; return applyUpdate(host, api, t, previewHashOf(await previewUpdate(host, t)), { choices: { handEdits } }); };
  return { host, api, variants, varId, check, update };
};
const ring = (m: Any, px: number): void => { for (const k of ['strokeWeight', 'strokeTopWeight', 'strokeRightWeight', 'strokeBottomWeight', 'strokeLeftWeight']) m.setBoundVariable(k, null); m.strokeWeight = px; };
const thin = (m: Any): boolean => m.strokeWeight === 1 && !Object.keys(m.boundVariables ?? {}).some((k) => /^stroke.*Weight$/.test(k));
const recordOf = (m: Any): Any => JSON.parse(m.getSharedPluginData(NS, BASELINE_KEY));
/** The records as they were before #6969, and before a variant was marked as accepted (#5862). */
const before = (ms: Any[], marked = false): void => ms.forEach((m) => { const { accepted: _a, ...b } = recordOf(m); m.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(b)); if (!marked) m.setSharedPluginData(NS, UNPROVEN_KEY, ''); });
const olderStamp = (m: Any): void => { const [v, p] = m.getSharedPluginData(NS, STAMP_KEY).split('|'); m.setSharedPluginData(NS, STAMP_KEY, `${v}|${p}|1`); };
const pathsOf = (p: SetPreview): string => [...new Set(p.handEdits.map((h) => h.path))].sort().join();

const RADIO = plansOf('radio-control');
const DISABLED = /selection=checked.*size=(small|medium), state=disabled/;
/** Radio control as the version before drew it: a lighter dot on the four. */
const olderRadio = (): AnatomyPlan[] => RADIO.map((p) => (DISABLED.test(planComponentName(p)) ? clone(JSON.parse(JSON.stringify(p).replaceAll('color/disabled/on-fill', 'color/disabled/fill'))) : p));

console.log('the reported file: 60 Radio controls with a 1px ring, accepted earlier, and 4 of them to redraw');
{
  const f = await file('radio-control', olderRadio());
  f.variants.forEach((m) => ring(m, 1));
  await f.update(olderRadio(), 'accept');
  before(f.variants);
  const p = await f.check(RADIO);
  ok(f.variants.length === 60 && p.counts.current === 56 && p.counts.handEdited === 4 && p.counts.update === 0 && pathsOf(p) === '.', `issue/listed: 56 are up to date, and the 4 to redraw are named as edited by hand, at the ring (${JSON.stringify(p.counts)}; ${pathsOf(p)})`);
  const pass = await handEditsOf(f.host, { def: 'radio-control', plans: RADIO });
  ok(pass?.edited === 4 && pass.edits === (checkedSetOf(p) as Any).edits, `print/alike: the pass after load counts the same 4, and its print is the check's (${pass?.edited})`);
  await f.update(RADIO);
  const fill = await f.varId('color/disabled/on-fill'), dots = f.variants.filter((m) => DISABLED.test(m.name)).map((m) => m.children.find((c: Any) => c.name === 'dot').fills[0].boundVariables.color.id);
  ok(f.variants.every(thin), `issue/kept: every one of the 60 rings is still 1px (${f.variants.filter((m) => !thin(m)).length} redrawn)`);
  ok(dots.length === 4 && dots.every((d) => d === fill), 'issue/rest: and the 4 dots take the new color');
  const next = RADIO.map((p) => { const q = clone(p); (q.root.bound as Any).topLeftRadius = 'space/999'; return q; });
  const later = await f.check(next);
  ok(later.counts.handEdited === 60, `again/kept: a later version that changes every variant still names all 60, which the update recorded (${later.counts.handEdited})`);
  await f.update(RADIO.map((p) => { const q = clone(p); (q.root.paints as Any).strokes = 'color/border/danger'; return q; }), 'overwrite');
  ok(!f.variants.filter((m) => DISABLED.test(m.name)).some((m) => thin(m) || recordOf(m).accepted), 'overwrite/gone: Overwrite draws the 4 again, and their records name no accepted edit');
}

console.log('the ring as the file really had it: bound to another variable, on the variant itself');
for (const redrawn of [false, true]) {
  const f = await file('radio-control', olderRadio()), id = await f.varId('border-width/hairline');
  f.variants.forEach((m) => m.setBoundVariable('strokeWeight', { id }));
  const kept = (): number => f.variants.filter((m) => ['Top', 'Right', 'Bottom', 'Left'].every((s) => m.boundVariables[`stroke${s}Weight`]?.id === id)).length;
  const seen = await f.check(RADIO);
  await f.update(olderRadio(), 'accept');
  before(f.variants);
  if (redrawn) f.variants.forEach(olderStamp);
  const p = await f.check(RADIO);
  await f.update(RADIO);
  if (!redrawn) ok(seen.counts.handEdited === 60 && p.counts.current === 56 && p.counts.handEdited === 4 && kept() === 60, `rebound/kept: listed on all 60 over a record from before it, and on the 4 to redraw once accepted, with all 60 kept (${kept()})`);
  else ok(p.counts.handEdited === 60 && kept() === 60, `rebound/redrawn: where a newer Prism3 redraws all 60, each is named and kept (${p.counts.handEdited}, ${kept()})`);
  const next = RADIO.map((x) => { const q = clone(x); (q.root.bound as Any).topLeftRadius = 'space/999'; return q; });
  const later = await f.check(next);
  await f.update(next);
  ok(later.counts.handEdited === 60 && kept() === 60, `rebound/later${redrawn ? ' redrawn' : ''}: and a later version that changes every variant names and keeps all 60 (${later.counts.handEdited}, ${kept()})`);
}

console.log('every kind of value, accepted, then a version that changes every variant');
{
  const next = (plans: AnatomyPlan[]): AnatomyPlan[] => plans.map((p) => { const q = clone(p); (q.root.bound as Any).paddingRight = 'space/999'; return q; });
  const inner = (m: Any): Any => { const f = (n: Any): Any => (n.boundVariables?.itemSpacing ? n : (n.children ?? []).map(f).find(Boolean)); return f(m); };
  const text = (m: Any): Any => { const f = (n: Any): Any => (n.type === 'TEXT' ? n : (n.children ?? []).map(f).find(Boolean)); return f(m); };
  const EDITS: [string, (m: Any, id: (n: string) => Promise<string>) => unknown, (m: Any) => unknown][] = [
    ['a corner', (m) => { m.setBoundVariable('topLeftRadius', null); m.topLeftRadius = 3; }, (m) => [m.topLeftRadius, m.boundVariables?.topLeftRadius]],
    ['another variable for a gap', async (m, id) => inner(m).setBoundVariable('itemSpacing', { id: await id('space/0') }), (m) => inner(m).boundVariables.itemSpacing],
    ['a padding', (m) => { m.setBoundVariable('paddingLeft', null); m.paddingLeft = 31; }, (m) => [m.paddingLeft, m.boundVariables?.paddingLeft]],
    ['a plain fill', (m) => { m.fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 0 } }]; }, (m) => m.fills],
    ['another variable for a fill', async (m, id) => { m.fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 0, b: 0 }, boundVariables: { color: { id: await id('color/border/danger') } } }]; }, (m) => m.fills[0].boundVariables],
    ['a border', (m) => { m.strokes = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0, g: 1, b: 0 } }]; m.strokeWeight = 4; }, (m) => [m.strokes, m.strokeWeight]],
    ['half opacity', (m) => { m.opacity = 0.5; }, (m) => m.opacity], ['an alignment', (m) => { m.counterAxisAlignItems = 'MAX'; }, (m) => m.counterAxisAlignItems],
    ['another text color', (m) => { text(m).fills = [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 1, g: 0, b: 1 } }]; }, (m) => text(m).fills],
  ];
  const lost: string[] = [], unsaid: string[] = [];
  let touched = 0;
  for (const def of ['tag', 'button']) for (const [name, edit, read] of EDITS) {
    const plans = plansOf(def).slice(0, 12), f = await file(def, plans), m = f.variants[1];
    await edit(m, f.varId);
    const was = JSON.stringify(read(m));
    await f.update(plans, 'accept');
    if (JSON.stringify(recordOf(m).accepted ?? []) !== '[]') touched++;
    const p = await f.check(next(plans));
    if (!p.handEdits.some((h) => h.member === m.name) || checkedSetOf(p).handEdited !== 1) unsaid.push(`${def}: ${name}`);
    await f.update(next(plans));
    if (JSON.stringify(read(m)) !== was) lost.push(`${def}: ${name}`);
  }
  ok(touched === 18 && !unsaid.length, `every field/listed: each of ${touched} is named, and no other variant is (${unsaid.join('; ') || 'none missed'})`);
  ok(!lost.length, `every field/kept: and each is still there after the update (${lost.join('; ') || 'none lost'})`);
}

console.log('nothing up to date to compare with');
{
  // A newer Prism3 draws the set differently from the same plan, so all 60 are written.
  const f = await file('radio-control', RADIO);
  f.variants.slice(0, 7).forEach((m) => ring(m, 1));
  await f.update(RADIO, 'accept');
  before(f.variants); f.variants.forEach(olderStamp);
  const p = await f.check(RADIO);
  ok(p.counts.handEdited === 7 && p.counts.update === 53, `redrawn/listed: the 7 with a plain 1px are named, and the 53 with nothing on them aren't (${JSON.stringify(p.counts)})`);
  await f.update(RADIO);
  ok(f.variants.filter(thin).length === 7, `redrawn/kept: and the 7 are still 1px (${f.variants.filter(thin).length})`);
}

console.log('an edit on a layer that draws wrong');
{
  const f = await file('radio-control', RADIO), hit = f.variants.slice(0, 5);
  hit.forEach((m) => { ring(m, 1); m.strokes = m.strokes.map((p: Any) => ({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: 0.4 })); });
  const alone = f.variants[10];
  alone.strokes = alone.strokes.map((p: Any) => ({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: 0.4 }));
  const p = await f.check(RADIO);
  ok(p.counts.update === 6 && checkedSetOf(p).handEdited === 5 && previewLine(p).includes('5 variants edited by hand') && !p.handEdits.some((h) => h.member === alone.name), `damaged/counted: all 6 are to update, the row and the line say 5 were edited by hand, and the one that only draws wrong isn't (${previewLine(p).slice(0, 200)})`);
  await f.update(RADIO);
  ok(hit.every(thin), `damaged/kept: the ring's weight stays (${hit.filter((m) => !thin(m)).length} lost)`);
}

{
  const f = await file('radio-control', RADIO);
  f.variants.slice(0, 5).forEach((m) => ring(m, 1));
  await f.update(RADIO, 'accept');
  f.variants.slice(0, 5).forEach((m) => { m.strokes = m.strokes.map((p: Any) => ({ ...p, color: { r: 0, g: 0, b: 0 }, opacity: 0.4 })); });
  const p = checkedSetOf(await f.check(RADIO)) as Any, pass = await handEditsOf(f.host, { def: 'radio-control', plans: RADIO });
  ok(p.handEdited === 5 && pass?.edited === 5 && pass.edits === p.edits, `print/damaged: accepted edits on variants that draw wrong are counted and printed alike by the check and the pass after load (${p.handEdited}, ${pass?.edited})`);
}

console.log('accepted links and swaps leave the variant up to date');
{
  const f = await file('radio-control', RADIO), m = f.variants[0];
  await m.setReactionsAsync([{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }]);
  await f.update(RADIO, 'accept');
  const p = await f.check(RADIO);
  ok(p.counts.current === 60, `links/current: links a person changed and accepted don't make it due (${JSON.stringify(p.counts)})`);
}

{
  const f = await file('radio-control', RADIO, true), m = f.variants.find((v) => /state=focus-visible/.test(v.name)), nested = m.children.find((c: Any) => c.type === 'INSTANCE');
  const other = f.api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }).flatMap((x: Any) => x.children).find((c: Any) => c.name === 'surface=inverse');
  nested.swapComponent(other);
  await f.update(RADIO, 'accept');
  const p = await f.check(RADIO);
  ok(p.counts.current === 60, `swap/current: nor does a nested component they swapped (${JSON.stringify(p.counts)}; ${JSON.stringify(p.changes).slice(0, 200)})`);
  await f.update(RADIO);
  ok((await nested.getMainComponentAsync()).name === 'surface=inverse', 'swap/kept: and it is still the one they chose');
}

console.log('nothing is read as edited on a file nobody touched');
{
  const wrong: string[] = [];
  let sets = 0, variants = 0;
  for (const d of componentDefs.filter((x) => x.figmaProperties && !x.figmaProperties.emitAsComponents)) {
    const plans = plansOf(d.id).slice(0, 24);
    const f = await file(d.id, plans);
    if (!f.variants) continue;
    sets++; variants += f.variants.length;
    // Half were drawn by an older Prism3 and marked, half are up to date.
    f.variants.forEach((m, i) => { if (i % 2) { olderStamp(m); m.setSharedPluginData(NS, UNPROVEN_KEY, '1'); } });
    const p = await f.check(plans);
    if (p.handEdits.length) wrong.push(`${d.id}: ${p.handEdits.length} (${pathsOf(p)})`);
  }
  ok(sets > 50 && variants > 600 && !wrong.length, `every set/untouched: ${sets} sets, ${variants} variants, none read as edited (${wrong.join('; ') || 'none'})`);
}
{
  // The older plan wrote a plain number where today's binds a variable: Prism3's own, and nobody accepted anything.
  const older = RADIO.map((p) => { const q = clone(p); delete (q.root.bound as Any).strokeWeight; return q; });
  const f = await file('radio-control', older);
  const p = await f.check(RADIO);
  ok(p.counts.update === 60 && !p.handEdits.length, `older plan/untouched: a plain value from an older version is no edit (${JSON.stringify(p.counts)})`);
}
{
  // The same, recorded by Capture baseline or updated with no record: both mark a variant nobody touched, for good. The older plans lack what
  // each layer binds today.
  const wrong: string[] = [], bare = (n: Any): void => { delete n.bound?.strokeWeight; for (const s of ['Top', 'Right', 'Bottom', 'Left']) delete n.bound?.[`stroke${s}Weight`]; delete n.bound?.itemSpacing; (n.children ?? []).forEach(bare); };
  let variants = 0;
  for (const def of ['radio-control', 'tab-item', 'tabs', 'step-item', 'counter']) for (const how of def === 'counter' ? ['updated'] : ['captured', 'updated']) {   // Capture baseline declines Counter in the stand-in
    const today = plansOf(def), older = today.map((p) => { const q = clone(p); bare(q.root); return q; }), f = await file(def, older);
    f.variants.forEach((m) => m.setSharedPluginData(NS, BASELINE_KEY, ''));
    if (how === 'captured') await captureBaselines(f.host, [{ def, plans: older }]); else { f.variants.forEach(olderStamp); await f.update(older, 'overwrite'); }
    const marked = f.variants.filter((m) => m.getSharedPluginData(NS, UNPROVEN_KEY) && m.getSharedPluginData(NS, BASELINE_KEY)).length, p = await f.check(today);
    variants += marked;
    if (marked !== f.variants.length || p.handEdits.length) wrong.push(`${def}, ${how}: ${marked} of ${f.variants.length} marked, ${p.handEdits.length} listed at ${pathsOf(p)}`);
  }
  ok(variants > 200 && !wrong.length, `older plan/marked: ${variants} marked variants nobody touched, none read as edited where a later version binds a field (${wrong.join('; ') || 'none'})`);
}
{
  // Figma dropped the weight's variable as the set was made, and left the value it came to.
  const f = await file('radio-control', RADIO), v = (await f.api.variables.getLocalVariablesAsync()).find((x: Any) => x.name.endsWith('/border-width/thick'));
  f.variants.forEach((m) => ring(m, v.resolveForConsumer(m).value));
  await f.update(RADIO, 'accept');
  before(f.variants, true); f.variants.forEach(olderStamp);
  const p = await f.check(RADIO);
  ok(p.counts.update === 60 && !p.handEdits.length, `lost binding/untouched: a value with its variable gone, the same as the variable's, is no edit (${JSON.stringify(p.counts)}; ${v.resolveForConsumer(null).value})`);
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✅ ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
