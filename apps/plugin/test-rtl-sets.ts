/**
 * THE RIGHT-TO-LEFT SETS, DRAWN (#5510 PR 6) — both executors draw a brand's `rtlSets` in the file model, and each member
 * is read back against its plan.
 *
 *   npx tsx apps/plugin/test-rtl-sets.ts
 *
 * ACTUAL is what `applyComponentPlan` (the plugin) and the `planSetChunks` scripts (the paste) each leave in a file of
 * their own. EXPECTED is typed here: the sets, the side text and the grip sit on, the pixels a value measured in Arabic
 * comes to, and the property order. The brand is Prism3 with Arabic and all thirteen components on, and the stand-in gives a
 * text style the size and line height that brand's own `script` files carry in the mode in force. The two trees are then
 * compared with each other, which no typed value reads.
 *
 * NOT HERE: that no left-to-right set changes. `lint-executor-reach.ts` draws every one with the old executor and the new
 * and fails on a difference while the revision's entry is empty; section E holds the paste side.
 *
 * Mutations, each failing by name: `propertyOrder` unread in `planSetProperties` → `C properties`; `LEFT` written always, in
 * either executor → `B … text`; the corner's `x` left as it was → `B … grip`; the mode never set while measuring → `B … lines`
 * and `B … first Arabic line`; never given back → `B … no mode`; the set not left in the mode → `B … shown in Arabic`; `cornerEdge` or
 * `textAlignHorizontal` read back as always right → `D`; the mode, written with no `withFaces` (`faced`), or the variants not taken into the script before they join → `G plugin`; `inMode` throwing → `G plugin: a face that isn't installed`; `__faced` made to
 * call its write once → `G paste`; a splice shipped in every payload → `E`; a hand-set mode cleared → `F update`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { applyComponentPlan } from './src/write-components';
import { withFaces } from './src/stand-in-faces';
import { SWAP_TARGET } from './src/build-deps';
import { materializerFor } from './src/brand-def';
import { componentDefs, diffAnatomy, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, rtlSets, standaloneComponentName, type AnatomyPlan, type FigmaNodePlan, type HostNode, type ReadPorts, type RtlSet } from '@prism3/engine/components';
import { planSetChunks, planToPluginJs } from '@prism3/engine/paste';
import { EXAMPLE_BRANDS_JSON as exampleBrands, brandTheme, type BrandInput } from '@prism3/engine';
import { buildFigmaScript, buildFigmaTextStyles, figmaLayered } from '@prism3/engine/figma';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const few = (xs: readonly string[]): string => (xs.length ? ` — ${xs.length}: ${xs.slice(0, 3).join('; ').slice(0, 600)}` : '');
const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
const ARABIC = { collection: 'script', mode: 'arabic' };

/* ── the brand, and what its own files say a text measures in each script ── */
const THIRTEEN = ['text-field', 'select', 'textarea', 'password-field', 'card-number-field', 'number-input', 'checkbox-row', 'radio-row', 'checkbox-group', 'radio-group', 'choice-tile', 'choice-tile-group', 'switch-row'];
const base = structuredClone((exampleBrands as Record<string, BrandInput>).prism3!);
const brand = { ...base, typography: { ...base.typography, scripts: { arabic: { font: 'Noto Sans Arabic' } } }, rtlComponents: THIRTEEN } as BrandInput;
type Var = { name: string; value: unknown };
const theme = brandTheme(brand);
const tail = (name: string): string => name.slice(name.indexOf('/') + 1);
const metricsIn = (mode: string) => {
  const at = new Map((buildFigmaScript(theme).find((f) => f.$mode === mode)!.variables as Var[]).map((v) => [v.name, Number(v.value)] as const));
  return Object.fromEntries((buildFigmaTextStyles(theme).styles as unknown as { name: string; properties: Record<string, { variable: string }> }[]).map((s) =>
    [s.name, { fontSize: at.get(s.properties.fontSize!.variable)!, lineHeight: { unit: 'PIXELS' as const, value: at.get(s.properties.lineHeight!.variable)! } }]));
};
const scriptModes = { collection: 'script', modes: { latin: metricsIn('latin'), arabic: metricsIn('arabic') } };
const varPx: Record<string, number> = {};
const numbers = (x: unknown): void => {
  if (Array.isArray(x)) x.forEach(numbers);
  else if (x && typeof x === 'object') { const v = x as Var; if (typeof v.name === 'string' && typeof v.value === 'number') varPx[tail(v.name)] ??= v.value; else Object.values(x).forEach(numbers); }
};
numbers(figmaLayered(theme).dims);

const defs = componentDefs.map(materializerFor(brand));
const project = (id: string): AnatomyPlan[] => figmaAnatomySet(defs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const sets = rtlSets(THIRTEEN, defs, { swapTarget: SWAP_TARGET }) as (RtlSet & { plans: AnatomyPlan[] })[];
const nodesOf = (n: FigmaNodePlan): FigmaNodePlan[] => [n, ...n.children.flatMap(nodesOf)];
const targetsOf = (plans: readonly AnatomyPlan[]): string[] => plans.flatMap((p) => nodesOf(p.root)).flatMap((n) => [n.nestTarget, n.nestPrefer, n.swapTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value)].filter((x): x is string => !!x));

/** The left-to-right components the right-to-left ones reuse, each after what it nests: first the standalone ones that are
 *  named (icons, card marks), then the sets. */
const deps: { plans: AnatomyPlan[]; loose: boolean }[] = [];
{
  const seen = new Set<string>(), loose = new Map<string, Set<string>>();
  const need = (targets: readonly string[]): void => {
    for (const t of new Set(targets)) {
      const id = t.split('/')[0]!, def = defs.find((d) => d.id === id);
      if (!def || seen.has(t)) continue;   // an `rtl/` name is no def's: it's one of `sets`
      seen.add(t);
      if (def.figmaProperties?.emitAsComponents) { loose.set(id, (loose.get(id) ?? new Set()).add(t)); continue; }
      need(targetsOf(project(id)));
      deps.push({ plans: project(id), loose: false });
    }
  };
  need(sets.flatMap((s) => targetsOf(s.plans)));
  deps.unshift(...[...loose].map(([id, names]) => ({ plans: project(id).filter((p) => names.has(standaloneComponentName(id, planComponentName(p).split('=')[1] ?? ''))), loose: true })));
}

/** A standalone component and not a set of variants: the mirrored grip. */
const loose = (s: { name: string }): boolean => s.name.startsWith('_rtl/icon/');

/* ── one file per executor ── */
const everything = [...deps.flatMap((d) => d.plans), ...sets.flatMap((s) => s.plans)];
const uniq = (f: (n: FigmaNodePlan) => string[]): string[] => [...new Set(everything.flatMap((p) => f(p.root)))];
const catalog = { vars: [...uniq(planBoundVars), ...uniq(planPaintVars)], styles: uniq(planTextStyles), effects: uniq(planEffectStyles) };
type File = { page: Page; shim: any; misses: string[] };
const open = async (modes: typeof scriptModes | undefined = scriptModes, lacks: { family: string; style: string }[] = []): Promise<File> => {
  const page: Page = { children: [] };
  const shim = makeShim({ ...catalog, comps: [], page, pages: () => [page], liveRoot: true, identities: true, liveComponents: true, layoutModel: true, varPx, unavailableFonts: lacks, ...(modes ? { scriptModes: modes } : {}) }) as any;
  const misses: string[] = [];
  for (const d of deps) await applyComponentPlan(d.plans, shim, { emitAsComponents: d.loose });
  return { page, shim, misses };
};
const pluginDraws = async (f: File, s: { name: string; plans: AnatomyPlan[] }, scriptMode: typeof ARABIC | undefined = ARABIC) =>
  applyComponentPlan(s.plans, f.shim, { emitAsComponents: loose(s), ...(scriptMode ? { scriptMode } : {}) });
const pasteDraws = async (f: File, s: { name: string; plans: AnatomyPlan[] }): Promise<string[]> => {
  const scripts = loose(s) ? s.plans.map(planToPluginJs) : planSetChunks(s.plans, undefined, ARABIC).map((c) => c.js);
  const out: string[] = [];
  for (const js of scripts) out.push(...(await new AsyncFunction('figma', js)(f.shim)).misses ?? []);
  if (loose(s)) (f.page.children[f.page.children.length - 1] as Node).name = s.name;   // as `runComponentEmit` names it
  return out;
};
const membersOf = (f: File, s: { name: string }): Node[] => {
  const top = f.page.children.find((n) => n.name === s.name);
  return !top ? [] : top.type === 'COMPONENT_SET' ? top.children as Node[] : [top];
};
const walk = (n: Node): Node[] => [n, ...((n.children as Node[] | undefined) ?? []).flatMap(walk)];
const portsOf = async (f: File): Promise<ReadPorts> => {
  const names = async (get: () => Promise<{ id: string; name: string }[]>) => new Map((await get()).map((x) => [x.id, x.name] as const));
  const v = await names(f.shim.variables.getLocalVariablesAsync), s = new Map([...await names(f.shim.getLocalTextStylesAsync), ...await names(f.shim.getLocalEffectStylesAsync)]);
  const keys = new Map(f.page.children.map((n) => [String(n.key), String(n.name)] as const));
  const ids = new Map(f.page.children.map((n) => [String(n.id), String(n.name)] as const));
  return { componentById: (id) => ids.get(id) ?? null, varName: (id) => v.get(id) ?? null, styleName: (id) => s.get(id) ?? null, componentName: (key) => keys.get(key) ?? null };
};
/** What the two executors must agree on, by layer. A number neither wrote reads as 0, as Figma holds it, and a layer in the
 *  flow has no use for its constraints. */
const drawn = (n: Node): string => [n.type, n.name, n.width, n.height, n.textAlignHorizontal, n.primaryAxisAlignItems, n.counterAxisAlignItems, n.layoutPositioning,
  ...(n.layoutPositioning === 'ABSOLUTE' ? [n.x, n.y, JSON.stringify(n.constraints)] : []), ...[n.minHeight, n.paddingTop, n.paddingLeft, n.paddingRight].map((v) => v ?? 0), JSON.stringify(n.boundVariables)].map(String).join('|');

const plugin = await open(), pasted = await open();
const missed: Record<'plugin' | 'paste', string[]> = { plugin: [...plugin.misses], paste: [...pasted.misses] };
for (const s of sets) {
  missed.plugin.push(...(await pluginDraws(plugin, s)).misses.map((m) => `${s.name}: ${m}`));
  missed.paste.push(...(await pasteDraws(pasted, s)).map((m) => `${s.name}: ${m}`));
}

console.log('A. every set is drawn, by both executors');
const SEVENTEEN = '_rtl/field-label 24, _rtl/field-message 4, _rtl/icon/resize-grip 1, _rtl/switch-control 16, rtl/card-number-field 36, rtl/checkbox-group 6, rtl/checkbox-row 6, rtl/choice-tile 48, rtl/choice-tile-group 48, rtl/number-input 36, rtl/password-field 36, rtl/radio-group 6, rtl/radio-row 6, rtl/select 36, rtl/switch-row 4, rtl/text-field 36, rtl/textarea 72';
for (const [who, f] of [['plugin', plugin], ['paste', pasted]] as const) {
  ok(sets.map((s) => `${s.name} ${membersOf(f, s).length}`).sort().join(', ') === SEVENTEEN, `A ${who}: the seventeen sets, 421 variants (${sets.map((s) => `${s.name} ${membersOf(f, s).length}`).sort().join(', ')})`);
  ok(!missed[who].length, `A ${who}: nothing is reported missing${few(missed[who])}`);
}

console.log('\nB. each member is what its plan says');
/** A set's member at typed axis values. */
const member = (f: File, set: string, ...at: string[]): Node => {
  const hit = membersOf(f, { name: set }).filter((m) => at.every((a) => String(m.name).split(', ').includes(a)));
  if (hit.length !== 1) throw new Error(`${set}: ${hit.length} members at ${at.join(', ')} of ${membersOf(f, { name: set }).slice(0, 2).map((m) => m.name).join(' / ')}`);
  return hit[0]!;
};
const part = (n: Node, name: string): Node => { const hit = walk(n).filter((x) => x.name === name); if (hit.length !== 1) throw new Error(`${hit.length} layers named ${name}`); return hit[0]!; };
for (const [who, f] of [['plugin', plugin], ['paste', pasted]] as const) {
  const ports = await portsOf(f);
  const off = sets.flatMap((s) => diffAnatomy(s.plans, membersOf(f, s) as unknown as HostNode[], (p) => (loose(s) ? s.name : planComponentName(p)), ports).map((d) => `${s.name} ${d.member} ${d.path}.${d.field}: want ${d.expected}, got ${d.actual}`));
  ok(!off.length, `B ${who}: every member reads back as planned${few(off)}`);
  const layers = sets.flatMap((s) => membersOf(f, s).flatMap(walk));
  const texts = layers.filter((n) => n.type === 'TEXT'), left = texts.filter((n) => n.textAlignHorizontal !== 'RIGHT');
  ok(texts.length >= 250 && !left.length, `B ${who}: every text is right-aligned (${texts.length - left.length} of ${texts.length})`);
  // FIGMA SOMETIMES MOVES A PINNED LAYER TO A WHOLE PIXEL when its box is resized, and sometimes leaves it on a half (both
  // read in #6142's live checks). One that stands on a whole pixel is where the plan put it either way.
  const placed = layers.filter((n) => n.layoutPositioning === 'ABSOLUTE'), between = placed.filter((n) => !Number.isInteger(n.x) || !Number.isInteger(n.y));
  ok(placed.length >= 72 && !between.length, `B ${who}: every layer placed out of the flow stands on a whole pixel (${placed.length})${few([...new Set(between.map((n) => `${n.name} ${n.x},${n.y}`))])}`);
  const own = layers.filter((n) => Object.keys(n.explicitVariableModes as object).length);
  ok(!own.length, `B ${who}: no member, and nothing in one, keeps a mode, so a placed field takes the page's script (${own.length} of ${layers.length} do)`);
  const shown = sets.filter((s) => !loose(s)).filter((s) => JSON.stringify((f.page.children.find((n) => n.name === s.name) as Node | undefined)?.explicitVariableModes) !== '{"VC:script":"MODE:arabic"}').map((s) => s.name);
  ok(!shown.length, `B ${who}: each set is shown in Arabic${few(shown)}`);
  // Three lines of the approved Arabic body: 23, 26 and 29px (owner decision 2026-12-22). In Latin they'd be 63, 72 and 81.
  const lines = ['small', 'medium', 'large'].map((size) => walk(member(f, 'rtl/textarea', `size=${size}`, 'status=default', 'state=rest', 'footer=none')).filter((n) => typeof n.minHeight === 'number' && n.type === 'TEXT').map((n) => n.minHeight).join());
  ok(lines.join(' ') === '69 78 87', `B ${who}: Textarea reserves three Arabic lines (${lines.join(' ')})`);
  const area = member(f, 'rtl/textarea', 'size=medium', 'status=default', 'state=rest', 'footer=none'), grip = walk(area).find((n) => /grip/i.test(String(n.name)) && n.layoutPositioning === 'ABSOLUTE');
  const box = grip?.parent as Node | undefined, plan = nodesOf(sets.find((s) => s.name === 'rtl/textarea')!.plans[0]!.root).find((n) => n.cornerInset);
  const inset = (await f.shim.variables.getLocalVariablesAsync()).find((v: Var) => tail(v.name) === plan!.cornerInset).resolveForConsumer().value as number;
  ok(inset > 0 && grip?.x === inset && grip.y === (box!.height as number) - (grip.height as number) - inset && JSON.stringify(grip.constraints) === '{"horizontal":"MIN","vertical":"MAX"}',
    `B ${who}: Textarea's grip is ${inset}px from the bottom left corner, and stays there when the field is resized (x ${grip?.x}, y ${grip?.y} of ${box?.height}, ${JSON.stringify(grip?.constraints)})`);
  // THE THUMB, AS DRAWN (#6818): the middle of it against the middle of its track, in every member of the hidden control set.
  const thumbs = membersOf(f, { name: '_rtl/switch-control' }).map((m) => { const t = part(m, 'thumb'); return { on: String(m.name).includes('selection=on'), at: (t.x as number) + (t.width as number) / 2 - (m.width as number) / 2 }; });
  const wrong = thumbs.filter((t) => !(t.on ? t.at < 0 : t.at > 0));
  ok(thumbs.length === 16 && !wrong.length, `B ${who}: every switch's thumb is drawn at the left when on and at the right when off (${thumbs.length - wrong.length} of ${thumbs.length})`);
  const swRow = member(f, 'rtl/switch-row', 'size=medium', 'status=default'), cell = part(swRow, 'controlCell'), stack = part(swRow, 'textStack');
  ok((cell.x as number) < (stack.x as number), `B ${who}: the switch is drawn at the left of its row's text (switch ${cell.x}, text ${stack.x})`);
  // The message's 16px icon beside its 19px Arabic line sits 1.5px down. The Latin line is 17, which would be 0.5.
  const note = member(f, '_rtl/field-message', 'status=error');
  const pads = walk(note).filter((n) => typeof n.paddingTop === 'number' && n.paddingTop > 0).map((n) => `${n.name} ${n.paddingTop}`).join();
  ok(pads === 'glyphCell 1.5', `B ${who}: the message's icon is centered on its first Arabic line (${pads})`);
}

console.log('\nC. what a designer sees, whichever executor drew it');
const propsOf = (f: File, name: string): string => Object.entries((f.page.children.find((n) => n.name === name) as any).componentPropertyDefinitions as Record<string, { type: string }>).filter(([, d]) => d.type !== 'VARIANT').map(([k]) => k.split('#')[0]!).join(' | ');
for (const [who, f] of [['plugin', plugin], ['paste', pasted]] as const) {
  const got = [propsOf(f, 'rtl/text-field'), propsOf(f, 'rtl/card-number-field')];
  ok(got[0] === 'placeholder | entered text | leading icon | \u21b3 swap leading icon | trailing icon | \u21b3 swap trailing icon | message' && got[1] === 'placeholder | entered text | leading icon | \u21b3 swap leading icon | card mark | \u21b3 swap card mark | message',
    `C ${who} properties: the panel lists the leading icon first, as on the left-to-right field (${got.join(' / ')})`);
}
const apart = sets.flatMap((s) => {
  const of = (n: Node | undefined): string[] => (n ? walk(n).map(drawn) : []), b = new Map(membersOf(pasted, s).map((m) => [m.name, m]));
  return membersOf(plugin, s).flatMap((m) => { const x = of(m), y = of(b.get(m.name)), at = x.findIndex((l, k) => l !== y[k]); return at < 0 && x.length === y.length ? [] : [`${s.name} ${m.name}: ${x[at]} / ${y[at]}`]; });
});
ok(!apart.length, `C the plugin and the paste draw the same 421 members${few(apart)}`);

console.log('\nD. the read-back sees each fault');
{
  const area = sets.find((s) => s.name === 'rtl/textarea')!, ports = await portsOf(plugin);
  const one = member(plugin, 'rtl/textarea', 'size=medium', 'status=default', 'state=rest', 'footer=none'), grip = walk(one).find((n) => /grip/i.test(String(n.name)) && n.layoutPositioning === 'ABSOLUTE')!;
  const says = (n: Node, k: string, wrong: unknown): string => {
    const was = n[k]; n[k] = wrong;
    const got = diffAnatomy(area.plans, membersOf(plugin, area) as unknown as HostNode[], planComponentName, ports).map((d) => d.field).join();
    n[k] = was;
    return got;
  };
  const text = walk(one).find((n) => n.type === 'TEXT')!;
  const got = [says(text, 'textAlignHorizontal', 'LEFT'), says(grip, 'constraints', { horizontal: 'MAX', vertical: 'MAX' }), says(grip, 'x', 200)];
  ok(got.join(' / ') === 'textAlignHorizontal / cornerInset / cornerEdge', `D left-aligned text, a grip held to the right edge, and a grip standing at the right are each named (${got.join(' / ')})`);
}

console.log('\nE. a left-to-right set ships what it shipped');
{
  const js = ['textarea', 'field-message', 'text-field'].map((id) => planSetChunks(project(id)).map((c) => c.js).join('\n'));
  const added = js.flatMap((x) => x.match(/__sm|__on\(|__scriptSet|VariableModeForCollection|cornerEdge|m\.textAlignHorizontal/g) ?? []);
  ok(!added.length && js.every((x) => x.includes("set('textAlignHorizontal','LEFT');")) && js[0]!.includes('kid.x=node.width-kid.width-at;kid.y='), `E a left-to-right payload carries none of the right-to-left code (${[...new Set(added)].join(', ') || 'none'})`);
}

console.log('\nF. the mode');
{
  const area = sets.find((s) => s.name === 'rtl/textarea')!, small = { name: area.name, plans: area.plans.filter((p) => planComponentName(p).includes('footer=none')) };
  const lines = (f: File): string => ['small', 'medium', 'large'].map((size) => walk(member(f, 'rtl/textarea', `size=${size}`, 'status=default', 'state=rest')).filter((n) => n.type === 'TEXT' && typeof n.minHeight === 'number').map((n) => n.minHeight).join()).join(' ');
  const WANT = 'script.arabic -> NOT IN THIS FILE (measured and shown in the file\'s own type; apply the theme with this script on, then rebuild)';
  for (const [who, draw] of [['plugin', async (f: File) => (await pluginDraws(f, small)).misses], ['paste', (f: File) => pasteDraws(f, small)]] as const) {
    const f = await open({ collection: 'script', modes: { latin: scriptModes.modes.latin } } as typeof scriptModes);
    const said = [...new Set(await draw(f))].filter((m) => m.startsWith('script.'));
    ok(said.length === 1 && said[0] === WANT && lines(f) === '63 72 81', `F ${who}: a file without Arabic says so, and measures the lines it has (${said.join(' / ')}; ${lines(f)})`);
  }
  // AN UPDATE IN PLACE measures in Arabic too, and a mode somebody set on the box by hand is there afterwards.
  const f = await open();
  await pluginDraws(f, small);
  const one = member(f, 'rtl/textarea', 'size=medium', 'status=default', 'state=rest'), box = walk(one).find((n) => typeof n.minHeight === 'number' && n.type === 'TEXT')!.parent as any;
  box.setExplicitVariableModeForCollection({ id: 'VC:script' }, 'MODE:latin');
  await applyComponentPlan(small.plans, f.shim, { scriptMode: ARABIC, update: { members: new Map(small.plans.map((p) => [planComponentName(p), { keep: new Set<string>() }])) } });
  ok(lines(f) === '69 78 87' && JSON.stringify(box.explicitVariableModes) === '{"VC:script":"MODE:latin"}', `F update in place: still three Arabic lines, and a mode set on the box by hand is kept (${lines(f)}; ${JSON.stringify(box.explicitVariableModes)})`);
}

console.log('\nG. the faces Figma stands in for the Arabic font (#6873)');
{
  // As Figma refused `_rtl/field-label` on 2026-12-28: its Latin word needs one face and its asterisk another, and neither is
  // the set's own. Typed here, never read from the code that loads them.
  const LATIN = { family: 'Noto Sans', style: 'SemiBold' }, SYMBOL = { family: 'Noto Sans Symbols2', style: 'Regular' };
  const standIns = (mode: string, words: string) => (mode === 'arabic' ? [...(words.includes('*') ? [SYMBOL] : []), ...(/[a-z]/i.test(words) ? [LATIN] : [])] : []);
  const strict = { ...scriptModes, standIns } as typeof scriptModes;
  const set = (name: string) => sets.find((s) => s.name === name)!, held = (f: File): string => [LATIN, SYMBOL].map((x) => f.shim._loaded.has(`${x.family}|${x.style}`)).join();
  const said = async (go: () => Promise<readonly string[]>): Promise<string> => { try { return (await go()).join('; ') || 'built'; } catch (e) { return (e as Error).message; } };
  const label = set('_rtl/field-label');
  for (const [who, draw] of [['plugin', async (f: File, s: typeof label) => (await pluginDraws(f, s)).misses], ['paste', pasteDraws]] as const) {
    const f = await open(strict);
    ok(held(f) === 'false,false', `G ${who} reachable: neither face is loaded when the first right-to-left set starts (${held(f)})`);
    const got = await said(() => draw(f, label));
    ok(got === 'built' && membersOf(f, label).length === 24 && held(f) === 'true,true', `G ${who}: the first right-to-left set of a run builds, with the two faces Figma names (${got}; ${membersOf(f, label).length} variants; ${held(f)})`);
    // A box measured in Arabic goes there before its set does: a message's first line, and Textarea's reserved ones.
    const f2 = await open(strict), measured: string[] = [];
    for (const name of ['_rtl/field-message', '_rtl/icon/resize-grip', '_rtl/field-label', 'rtl/textarea']) { f2.shim._forgetFonts(); measured.push(`${await said(() => draw(f2, set(name)))} ${membersOf(f2, set(name)).length}`); }
    ok(measured.join() === 'built 4,built 1,built 24,built 72', `G ${who}: a set whose lines are measured in Arabic builds first in a run (${measured.join()})`);
  }
  // A FACE THIS COMPUTER LACKS costs the mode and not the set: both executors say so once, in the same words.
  const WANT = 'script.arabic -> REFUSED (Error: in setExplicitVariableModeForCollection: unloaded font "Noto Sans Symbols2 Regular")';
  for (const [who, draw] of [['plugin', async (x: File) => (await pluginDraws(x, label)).misses], ['paste', (x: File) => pasteDraws(x, label)]] as const) {
    const x = await open(strict, [SYMBOL]), got = await said(() => draw(x));
    ok([...new Set(got.split('; '))].join('; ') === WANT && membersOf(x, label).length === 24, `G ${who}: a face that isn't installed is reported, and the set is still built (${got.slice(0, 300)}; ${membersOf(x, label).length} variants)`);
  }
  // THE REST OF A SET, IN A NEW SESSION: the set is already in Arabic, so each member that joins it moves there.
  const f = await open(strict);
  await pluginDraws(f, { name: label.name, plans: label.plans.slice(0, 12) });
  f.shim._forgetFonts();
  const rest = await said(async () => (await pluginDraws(f, label)).misses.filter((m) => !/ALREADY PRESENT/.test(m)));
  ok(rest === 'built' && membersOf(f, label).length === 24, `G plugin: variants added later to a set already in Arabic (${rest}; ${membersOf(f, label).length})`);
  // Figma's own advice names the family and style apart, and a face that isn't installed is still Figma's refusal.
  const asked: string[] = [];
  let left = 1;
  const once = await withFaces(async (x) => { asked.push(`${x.family}|${x.style}`); }, () => { if (left-- > 0) throw new Error('in x: unloaded font "Noto Sans Semi Bold". Please call figma.loadFontAsync({ family: "Noto Sans", style: "Semi Bold" }) and await the returned promise first.'); return 'done'; });
  ok(once === 'done' && asked.join() === 'Noto Sans|Semi Bold', `G the face in Figma's advice is the one asked for (${asked.join()})`);
  // A quoted name alone, with a style of two words: every place the family can end is tried, and one is real.
  const splits: string[] = [];
  let had = false;
  const quoted = await withFaces(async (x) => { splits.push(`${x.family}|${x.style}`); if (`${x.family}|${x.style}` !== 'Noto Sans|Semi Bold') throw new Error('no such font'); had = true; }, () => { if (!had) throw new Error('in x: unloaded font "Noto Sans Semi Bold"'); return 'done'; }).catch((e: Error) => e.message);
  ok(quoted === 'done', `G a font named with no advice, whose style is two words, is found (${quoted}; ${splits.join()})`);
  // THE PASTE'S LATER CHUNKS each run by themselves, so the variants one adds join an Arabic set with no font loaded.
  {
    const f3 = await open(strict), field = set('rtl/text-field');
    for (const name of ['_rtl/field-label', '_rtl/field-message']) await pluginDraws(f3, set(name));
    const chunks = planSetChunks(field.plans, undefined, ARABIC).map((c) => c.js);
    const got = await said(async () => { const out: string[] = []; for (const js of chunks) { f3.shim._forgetFonts(); out.push(...(await new AsyncFunction('figma', js)(f3.shim)).misses ?? []); } return out; });
    ok(chunks.length > 1 && got === 'built' && membersOf(f3, field).length === 36, `G paste: each later chunk joins the Arabic set (${chunks.length} chunks; ${got.slice(0, 200)}; ${membersOf(f3, field).length})`);
  }
  const none = await said(() => withFaces(async () => { throw new Error('not installed'); }, () => { throw new Error('in x: unloaded font "Gone Regular"'); }));
  const other = await said(() => withFaces(async () => undefined, () => { throw new Error('in x: "Some layer" is locked'); }));
  ok(none === 'in x: unloaded font "Gone Regular"' && other === 'in x: "Some layer" is locked', `G a face that won't load, and any other refusal, end as Figma said them (${none} / ${other})`);
}

console.log(failed ? `\nright-to-left sets: ${failed} FAILED — ${executed} assertions executed` : `\nright-to-left sets: ALL PASS — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
