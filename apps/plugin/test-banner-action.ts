/**
 * BANNER'S ACTION TAKES THE BANNER'S TEXT COLOR (#3038), ON A NEW FILE AND ON ONE BUILT BEFORE IT, AND `icon` LEADS THE PANEL (#5577).
 *
 *   npx tsx apps/plugin/test-banner-action.ts
 *
 * Button, Button.Neutral and Banner are built by the real executor in the component shim. "Before" is Banner as drawn up to
 * revision 105: the action made from Button.Neutral where the file has it, no ink on it, and the panel in the default order. The
 * check and the update are the real ones.
 *
 * INDEPENDENCE (docs/34): what a banner should hold is typed here and read off the shim's nodes. A PLACED BANNER IS A MODEL
 * (`place`): the shim gives an instance no layers, so its action is one here, named `I<copy>;<layer>` as Figma names it. It reads
 * its own value or else the set's, live. Two hosts are modelled, since which one Figma is hasn't been measured (#3038, live check):
 * `drops` holds a value by the property's id, so a swap to another set loses it, and `keeps` holds it by name.
 *
 * Mutations this fails by name:
 *   · `nestTextInk` not written → `new/ink`, `older/ink`; by the pasted script → `paste/ink`;
 *   · `prefersWhenBuilt` back on the action → `new/standard Button`;
 *   · `panelFirst` off → `new/panel order`;
 *   · `putBack` not called after the swap → `placed/drops`; a wait between the swap and it → `stopped/every pause`;
 *   · a refused value not named → `placed/refused`;
 *   · the ink left out of the as-built record → `set/recolored later`; a record from before it not asked → `set/recolored before`.
 */
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';
import { planSetToPluginJs } from '@prism3/engine/paste';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { BASELINE_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { applyUpdate, applyVerdict, previewHashOf, updateLog, type ApplyHost } from './src/update-apply';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
type Plan = AnatomyPlan['root'];
type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];

/** The buttons Banner nests, cut to the one it asks for and that button's states: the rest of a 648-variant set changes nothing here. */
const buttons = (id: string): AnatomyPlan[] => project(defOf(id)).filter((p) => p.coord.appearance === 'text' && p.size === 'small' && p.coord.surface === 'default' && p.coord.inset === 'flush' && !p.slots.leading && !p.slots.trailing);
const BUTTON = buttons('button'), NEUTRAL = buttons('button-neutral');
const banner = defOf('banner');
const NOW = project(banner);
const { panelFirst: _first, ...panel } = banner.figmaProperties!;
const { hostInk: _ink, ...action } = banner.anatomy!.parts.action!;
// The title is the nested one on both sides, so the update here is the action's alone; `test-first-line.ts` has the title's (#2456).
const BEFORE = project({ ...banner, figmaProperties: { ...panel, panelFirst: ['title'] }, anatomy: { ...banner.anatomy!, parts: { ...banner.anatomy!.parts, action: { ...action, prefersWhenBuilt: 'button-neutral' } } } } as ComponentDef);
/** A later brand change that rewrites every Banner: more space around it. */
const LATER = project({ ...banner, tokens: { ...banner.tokens, pad: 'space.300' } });

const TEXT = 'color/text/primary';
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : c.type === 'INSTANCE' ? undefined : under(c, name))).find(Boolean);
const keyOf = (n: Kid, prop: string): string => Object.keys(n.componentProperties as Props).find((k) => k.split('#')[0] === prop)!;
const put = (n: Kid, prop: string, v: unknown): void => (n.setProperties as (p: object) => void)({ [keyOf(n, prop)]: v });
const read = (n: Kid, prop: string): unknown => (n.componentProperties as Props)[keyOf(n, prop)]?.value;
const textIn = (n: Kid): Kid => (n.findAll as (f: (x: Node) => boolean) => Kid[])((x) => x.type === 'TEXT')[0]!;
const RED = { type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r: 0.8, g: 0, b: 0.1 } };
const inkOf = (n: Kid): string => {
  const p = (textIn(n)?.fills as { color?: { r: number; g: number }; boundVariables?: { color?: { id: string } } }[] | undefined)?.[0];
  return p?.boundVariables?.color ? p.boundVariables.color.id.replace(/^V:/, '') : p?.color?.r === 0.8 ? 'red' : 'none';
};
const mainName = (n: Kid): string => { const m = n.mainComponent as { name?: string; parent?: { name?: string } } | undefined; return `${m?.parent?.name}/${/state=([\w-]+)/.exec(String(m?.name))?.[1]}`; };

const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
/** `neutral`: does the file hold Button.Neutral? `paste`: Banner is built by the pasted script, not the plugin. */
const world = async (plans: AnatomyPlan[], neutral = true, paste = false) => {
  const page: Page = { children: [] };
  const all = [...BUTTON, ...NEUTRAL, ...plans, ...NOW, ...LATER], nodes = all.flatMap((p) => nodesOf(p.root));
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'icon/close', ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && !/^button(-neutral)?$/.test(c)),
    componentProps: { title: { 'title text#1:0': { type: 'TEXT', defaultValue: 'Title' } }, link: { 'label#1:0': { type: 'TEXT', defaultValue: 'Label' } }, 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } },
    page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page),
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(BUTTON, api);
  if (neutral) await applyComponentPlan(NEUTRAL, api);
  const built = paste ? { misses: (await new AsyncFunction('figma', planSetToPluginJs(plans))(api)).misses ?? [] } : await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const setNamed = (name: string): Kid => page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === name) as Kid;
  const members = (): Kid[] => setNamed('banner').children!;
  const act = (m: Kid): Kid => under(m, 'action')!;
  // The slot is left out: Figma lists it last wherever it was made, which the shim does not model.
  const order = (): string => Object.entries(setNamed('banner').componentPropertyDefinitions as Record<string, { type: string }>).filter(([, d]) => d.type !== 'VARIANT' && d.type !== 'SLOT').map(([k]) => k.split('#')[0]).join(' · ');
  let n = 0;
  /** A placed banner of `m`. `host`: how Figma holds a value set on a nested instance, by id or by name. */
  const place = (m: Kid, o: { host?: 'drops' | 'keeps'; refuse?: true; parent?: unknown } = {}) => {
    const id = `8:${++n}`, layer = act(m), mine: Record<string, unknown> = {}, inks = new Map<unknown, unknown>();
    let own: Kid | undefined;   // the button a person put there in place of the set's, another state of it
    const main = (): Kid => own ?? (setNamed(mainName(layer).split('/')[0]!).children!.find((c) => c.name === (layer.mainComponent as Node).name) as Kid);
    // Two sets' properties have two ids on Figma; the shim counts them from the same number, so the set is part of it here.
    const at = (k: string): string => (o.host === 'keeps' ? k.split('#')[0]! : `${mainName(layer).split('/')[0]} ${k}`);
    const copy = { id, name: `Checkout ${n}`, type: 'INSTANCE', parent: o.parent ?? { type: 'PAGE', name: 'Page' } } as unknown as Kid;
    const nested = {
      id: `I${id};${String(layer.id)}`, name: 'action', type: 'INSTANCE', parent: copy,
      getMainComponentAsync: async () => main(),
      get componentProperties(): Props {
        const state = /state=([\w-]+)/.exec(String(main().name))![1];
        return { ...Object.fromEntries(Object.entries(layer.componentProperties as Props).map(([k, p]) => [k, { type: p.type, value: at(k) in mine ? mine[at(k)] : p.value }])), state: { type: 'VARIANT', value: state } };
      },
      setProperties: (p: Record<string, unknown>) => {
        if (o.refuse) throw new Error('in setProperties: refused');
        for (const [k, v] of Object.entries(p)) if (k === 'state') own = main().parent ? ((main().parent as Kid).children!.find((c) => c.name === String(main().name).replace(/state=[\w-]+/, `state=${v}`))) : undefined; else mine[at(k)] = v;
      },
      // The words: this copy's own color, else the set's where the copy still shows the set's button, else that button's.
      findAll: (f: (x: Node) => boolean) => [{
        id: `I${id};${String(layer.id)};label`, name: 'label', type: 'TEXT', get fontName() { return textIn(main() as Kid) ?.fontName; },
        get fills() { const k = o.host === 'keeps' ? 'label' : (main().parent as Node)?.name; return inks.has(k) ? inks.get(k) : own ? (under(own, 'label') as Kid).fills : textIn(layer).fills; },
        set fills(v: unknown) { if (o.refuse) throw new Error('in set_fills: refused'); inks.set(o.host === 'keeps' ? 'label' : (main().parent as Node)?.name, v); },
      } as unknown as Node].filter(f),
    } as unknown as Kid;
    copy.children = [nested];
    const h = m as unknown as { copies?: Kid[]; getInstancesAsync?: () => Promise<Kid[]> };
    (h.copies ??= []).push(copy);
    h.getInstancesAsync = async () => h.copies!;
    const shows = (): string => `${read(nested, 'label')}, ${inkOf(nested)}, ${read(nested, 'state')}`;
    return Object.assign(copy, { action: nested, shows });
  };
  const update = async (next: AnatomyPlan[], o: { yieldTo?: () => Promise<void>; handEdits?: 'overwrite' | 'accept' } = {}) => {
    const targets = [{ def: 'banner', plans: next }];
    const pre = await previewUpdate(host, targets);
    const res = await applyUpdate(host, api, targets, previewHashOf(pre), { ...(o.handEdits ? { choices: { handEdits: o.handEdits } } : {}), ...(o.yieldTo ? { yieldTo: o.yieldTo, chunk: 1 } : {}) });
    return { pre: pre.sets[0]!, res, said: applyVerdict(res).lines };
  };
  /** The page as a designer has it: a placed banner of the whole component, by the set's own properties. */
  const instance = (m: Kid): Kid => (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as { name: string; createInstance: () => Node }[]).find((c) => c.name === String(m.name))!.createInstance() as Kid;
  const standard = (): unknown => (api.root.findAllWithCriteria({ types: ['COMPONENT_SET'] }) as { name: string; children: { name: string }[] }[]).find((x) => x.name === 'button')!.children.find((x) => /state=rest/.test(x.name));
  return { members, act, order, place, update, instance, standard, set: () => setNamed('banner'), misses: built.misses };
};
const all = (xs: string[], want: string): boolean => xs.length === 10 && xs.every((x) => x === want);
const uniq = (xs: string[]): string => [...new Set(xs)].join(' | ');

console.log("Banner's action takes the banner's text color, and icon leads the panel (#3038, #5577)");

/* ── a new file ─────────────────────────────────────────────────────────────────────────────────────────── */
const PANEL = 'icon · neutral icon · title · body · ↳ body text · ↳ link · actions · close · rich body';
{
  for (const neutral of [true, false]) {
    const w = await world(NOW, neutral), inks = w.members().map((m) => inkOf(w.act(m))), mains = w.members().map((m) => mainName(w.act(m)));
    const file = neutral ? 'with Button.Neutral' : 'without it';
    ok(all(inks, TEXT) && !w.misses.some((m) => /nestTextInk/.test(m)), `#3038 new/ink: in a file ${file}, all 10 actions are in ${TEXT} (${uniq(inks)}; ${w.misses.filter((m) => /nestTextInk/.test(m))[0] ?? 'no miss'})`);
    ok(all(mains, 'button/rest'), `#5047 new/standard Button: in a file ${file}, all 10 actions are the standard Button (${uniq(mains)})`);
    ok(w.order() === PANEL, `#5577 new/panel order: ${w.order()}`);
  }
}

{
  const w = await world(NOW, true, true), inks = w.members().map((m) => inkOf(w.act(m))), mains = w.members().map((m) => mainName(w.act(m)));
  ok(all(inks, TEXT) && all(mains, 'button/rest') && !w.misses.some((m) => /nestTextInk/.test(m)), `#3038 paste/ink: built by the pasted script, all 10 actions are the standard Button in ${TEXT} (${uniq(inks)}; ${uniq(mains)}; ${w.misses.filter((m) => /nestTextInk/.test(m))[0] ?? 'no miss'})`);
}

/* ── a file built before it ─────────────────────────────────────────────────────────────────────────────── */
{
  for (const neutral of [true, false]) {
    const w = await world(BEFORE, neutral), file = neutral ? 'built with Button.Neutral' : 'built without it';
    const was = uniq(w.members().map((m) => mainName(w.act(m)))), ids = (): string => JSON.stringify(w.members().map((m) => [m.id, w.act(m).id])), ids0 = ids();
    ok(was === (neutral ? 'button-neutral/rest' : 'button/rest') && !w.members().some((m) => inkOf(w.act(m)) === TEXT), `older/premise, ${file}: the actions are ${was}, in that button's own color (${uniq(w.members().map((m) => inkOf(w.act(m))))})`);
    // The owner's own order, dragged by hand: `icon` to the top. And a banner placed and changed by hand.
    const defs = w.set().componentPropertyDefinitions as Record<string, unknown>;
    const at = w.instance(w.members()[0]!);
    const typed: Record<string, unknown> = { '↳ body text': 'Update your card.', icon: false, actions: true, close: true, title: true, 'rich body': true };
    for (const [k, v] of Object.entries(typed)) put(at, k, v);
    const order0 = w.order(), keys0 = Object.keys(defs).join();
    const r = await w.update(NOW);
    ok(applyVerdict(r.res).ok && r.pre.counts.update === 10 && r.pre.counts.handEdited === 0, `older/verdict, ${file}: ${applyVerdict(r.res).headline} (${JSON.stringify(r.pre.counts)}; ${r.said.join(' | ').slice(0, 260)})`);
    const inks = w.members().map((m) => inkOf(w.act(m))), mains = w.members().map((m) => mainName(w.act(m)));
    ok(all(inks, TEXT) && all(mains, 'button/rest') && ids() === ids0, `#3038 older/ink, ${file}: all 10 actions are the standard Button in ${TEXT}, on the layers they were (${uniq(inks)}; ${uniq(mains)}; ids ${ids() === ids0 ? 'kept' : 'MOVED'})`);
    ok(w.order() === order0 && Object.keys(w.set().componentPropertyDefinitions as object).join() === keys0 && !r.pre.properties.add.length && !r.pre.properties.remove.length && !r.pre.properties.rename.length,
      `#5577 older/panel order, ${file}: the update moves no property, so every one keeps its id and its place (${w.order()})`);
    const lost = Object.entries(typed).filter(([k, v]) => read(at, k) !== v).map(([k]) => k);
    ok(!lost.length, `older/placed banner, ${file}: its typed body, and its hidden icon and shown action, close and rich body, are as they were (${lost.join(', ') || 'none lost'})`);
    const again = await w.update(NOW);
    ok(again.pre.counts.current === 10 && again.pre.handEdits.length === 0, `older/second run, ${file}: all 10 read current, with no hand edit (${JSON.stringify(again.pre.counts)})`);
  }
}

/* ── a panel somebody ordered by hand ───────────────────────────────────────────────────────────────────── */
{
  const w = await world(BEFORE), set = w.set() as unknown as Record<string, unknown>;
  const real = Object.getOwnPropertyDescriptor(set, 'componentPropertyDefinitions')!;
  // Figma's drag: `icon` above everything else, and `close` above `actions`.
  const dragged = (o: Record<string, unknown>): Record<string, unknown> => {
    const k = Object.keys(o), name = (x: string): string => x.split('#')[0]!, take = (n: string): string => k.splice(k.findIndex((x) => name(x) === n), 1)[0]!;
    const icon = take('icon'); k.splice(k.findIndex((x) => name(x) === 'title'), 0, icon);
    const close = take('close'); k.splice(k.findIndex((x) => name(x) === 'actions'), 0, close);
    return Object.fromEntries(k.map((x) => [x, o[x]]));
  };
  Object.defineProperty(set, 'componentPropertyDefinitions', { ...real, get: () => dragged(real.get!.call(set) as Record<string, unknown>) });
  const at = w.instance(w.members()[1]!);
  put(at, '↳ body text', 'Payment failed'); put(at, 'actions', true); put(at, 'icon', false);
  const HAND = 'icon · title · body · ↳ body text · ↳ link · close · actions · neutral icon · rich body', order0 = w.order();
  const r = await w.update(NOW), again = await w.update(NOW);
  ok(order0 === HAND && w.order() === HAND && applyVerdict(r.res).ok && again.pre.counts.current === 10, `#5577 older/ordered by hand: a panel somebody dragged keeps its order through an update and a second run (${w.order()})`);
  ok(read(at, '↳ body text') === 'Payment failed' && read(at, 'actions') === true && read(at, 'icon') === false, 'older/ordered by hand, placed: the banner placed from it keeps its body, its action and its hidden icon');
}

/* ── placed banners whose action somebody changed ───────────────────────────────────────────────────────── */
const changed = (w: Awaited<ReturnType<typeof world>>, host: 'drops' | 'keeps') => {
  const [a, b] = w.members();
  const c = { untouched: w.place(a!, { host }), typed: w.place(a!, { host }), red: w.place(b!, { host }), both: w.place(b!, { host }), inPage: w.place(b!, { host, parent: { type: 'INSTANCE', name: 'page', parent: null } }) };
  put(c.typed.action, 'label', 'Retry'); (textIn(c.red.action) as { fills: unknown }).fills = [RED];
  put(c.both.action, 'label', 'Pay now'); (textIn(c.both.action) as { fills: unknown }).fills = [RED]; put(c.inPage.action, 'label', 'Renew');
  return c;
};
const WANT = { untouched: `Action, ${TEXT}, rest`, typed: `Retry, ${TEXT}, rest`, red: 'Action, red, rest', both: 'Pay now, red, rest', inPage: `Renew, ${TEXT}, rest` };
const shown = (c: ReturnType<typeof changed>): Record<string, string> => Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v.shows()]));
{
  for (const host of ['drops', 'keeps'] as const) {
    const w = await world(BEFORE), c = changed(w, host);
    const r = await w.update(NOW), got = shown(c);
    ok(JSON.stringify(got) === JSON.stringify(WANT) && !r.res.outcomes[0]?.notKept, `#3038 placed/${host}: where Figma ${host} what was set on a nested button that changes, each placed banner keeps its typed words and its color, and one nobody touched follows the set (${JSON.stringify(got)}; ${r.said.join(' | ').slice(0, 200)})`);
    await w.update(NOW); await w.update(LATER);
    ok(JSON.stringify(shown(c)) === JSON.stringify(WANT), `placed/${host}, later runs: a second update and a brand change leave them as they were (${JSON.stringify(shown(c))})`);
  }
  // The model is a host that loses them, not one that keeps everything: a swap with nothing put back.
  const w = await world(BEFORE), c = changed(w, 'drops');
  for (const m of w.members().slice(0, 2)) (w.act(m).swapComponent as (x: unknown) => void)(w.standard());
  ok(c.typed.shows().startsWith('Action,') && !c.red.shows().includes('red'), `placed/premise: on the host that drops, a bare swap loses the typed words and the color (${c.typed.shows()}; ${c.red.shows()})`);
}
{
  // Figma refuses: the banner, the words and the color are each named, everywhere the run says anything.
  const w = await world(BEFORE), no = w.place(w.members()[0]!, { host: 'drops' });
  put(no.action, 'label', 'Retry'); (textIn(no.action) as { fills: unknown }).fills = [RED];
  const refuse = no.action as unknown as { setProperties: unknown };
  refuse.setProperties = () => { throw new Error('in setProperties: refused'); };
  const r = await w.update(NOW), names = updateLog(r.res).flatMap((x) => x.notKept);
  ok(names.length === 1 && names[0]!.includes('banner instance "Checkout 1": action "Retry" could not be kept (Error: in setProperties: refused)') && r.said.some((l) => l.includes('"Retry"')) && !applyVerdict(r.res).ok,
    `#3038 placed/refused: a value Figma won't take back is named with its banner, in the result and the log (${names.join(' | ')}; ${r.said.join(' | ').slice(0, 260)})`);
  ok(inkOf(no.action) === 'red', `placed/refused, the rest: the color it does take is kept (${no.shows()})`);
}

/* ── changed by hand in the set ─────────────────────────────────────────────────────────────────────────── */
const recolor = (m: Kid): void => { (textIn(m) as { fills: unknown }).fills = [RED]; };
{
  // Before the update: one action's words typed over, another's recolored. A record from before the ink was one of its fields.
  const w = await world(BEFORE), [typed, red] = w.members();
  put(w.act(typed!), 'label', 'Retry'); recolor(w.act(red!));
  for (const m of w.members()) {
    const g = m as unknown as { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, v: string): void };
    const { ink: _old, ...rest } = JSON.parse(g.getSharedPluginData(NS, BASELINE_KEY)) as Record<string, unknown>;
    g.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(rest));
  }
  for (const run of ['first', 'second']) {
    const r = await w.update(NOW);
    ok(read(w.act(typed!), 'label') === 'Retry' && inkOf(w.act(red!)) === 'red' && r.pre.counts.handEdited === 2 && [typed, red].every((m) => r.pre.handEdits.some((h) => h.member === m!.name && /action$/.test(h.path))),
      `#3038 set/recolored before, ${run} run: words typed and a color set on two of the set's own actions are kept, and the check names both (${read(w.act(typed!), 'label')}, ${inkOf(w.act(red!))}; ${JSON.stringify(r.pre.handEdits.map((h) => `${h.member} ${h.path}`))})`);
    ok(w.members().slice(2).every((m) => inkOf(w.act(m)) === TEXT && mainName(w.act(m)) === 'button/rest'), `set/recolored before, ${run} run, the rest: the other 8 are updated`);
  }
  await w.update(NOW, { handEdits: 'overwrite' });
  ok(all(w.members().map((m) => inkOf(w.act(m))), TEXT) && read(w.act(typed!), 'label') === 'Action', `set/overwrite: Overwrite takes both to Prism3's (${uniq(w.members().map((m) => inkOf(w.act(m))))})`);

  // After it: a color set on an updated set, then a brand change. And taken off again.
  const v = await world(NOW), m = v.members()[3]!;
  recolor(v.act(m));
  const k = await v.update(LATER);
  ok(inkOf(v.act(m)) === 'red' && k.pre.counts.handEdited === 1 && k.pre.handEdits.some((h) => h.member === m.name && /action$/.test(h.path)), `#3038 set/recolored later: a color set on an updated set's action is kept by the next update, and named (${inkOf(v.act(m))}; ${JSON.stringify(k.pre.counts)})`);
  await v.update(LATER, { handEdits: 'accept' });
  const quiet = await v.update(LATER);
  ok(inkOf(v.act(m)) === 'red' && quiet.pre.handEdits.length === 0, `set/accepted: once accepted, it is no longer listed, and still kept (${inkOf(v.act(m))}; ${JSON.stringify(quiet.pre.counts)})`);
}

/* ── stopped at each pause, then run again ──────────────────────────────────────────────────────────────── */
{
  const bad: string[] = [], part = new Set<number>();
  let stops = 0;
  for (let at = 1; at <= 120; at++) {
    const w = await world(BEFORE), c = changed(w, 'drops'), hand = w.members()[4]!, whole = w.instance(w.members()[0]!);
    recolor(w.act(hand)); put(whole, '↳ body text', 'Payment failed'); put(whole, 'icon', false);
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    if (n < at) break;
    stops++;
    const done = w.members().filter((m) => inkOf(w.act(m)) === TEXT).length;
    part.add(done);
    const keeps = (): string => ['typed', 'both', 'inPage'].map((k) => (c as Record<string, { shows(): string }>)[k]!.shows().split(',')[0]).join() + `,${c.red.shows().split(', ')[1]},${c.both.shows().split(', ')[1]},${inkOf(w.act(hand))},${read(whole, '↳ body text')},${read(whole, 'icon')}`;
    const WHOLE = 'Retry,Pay now,Renew,red,red,red,Payment failed,false', mid = keeps();
    await w.update(NOW);
    const left = w.members().filter((m) => m !== hand && !(inkOf(w.act(m)) === TEXT && mainName(w.act(m)) === 'button/rest')).length;
    if (mid !== WHOLE || keeps() !== WHOLE || left) bad.push(`stop ${at}: ${mid} then ${keeps()}, ${left} not finished`);
  }
  ok(stops >= 10 && part.size >= 3 && !bad.length, `#3038 stopped/every pause: stopped at each of its ${stops} pauses (${[...part].sort((a, b) => a - b).join(', ')} of 10 done by then) and run again, every word, color and switch set by hand is there each time, and the set is finished (${bad[0] ?? 'none lost'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
