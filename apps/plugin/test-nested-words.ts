/**
 * A RANGE SLIDER'S TWO INPUTS READ "Minimum" AND "Maximum" (#2781): A SET SETS A TEXT ON WHAT ITS NESTED COMPONENT NESTS.
 *
 *   npx tsx apps/plugin/test-nested-words.ts
 *
 * FieldLabel, TextField and Slider are built by the real executor in the component shim, so each input holds its own label,
 * with FieldLabel's live properties. "Before" is Slider as drawn up to revision 108: nothing set on the labels, so both read
 * "Label". The check and the update are the real ones.
 *
 * INDEPENDENCE (docs/34): what each label should say is typed here and read off the shim's nodes. A PLACED SLIDER IS A MODEL
 * (`place`): the shim gives an instance no layers, so its labels are layers here, named `I<copy>;<input>;<label>` as Figma
 * names them. Each reads its own words or else the set's, live. Two hosts are modelled, since which one Figma is hasn't been
 * measured (#2781, live check): `keeps` holds a copy's words when the set's own label changes, and `drops` loses them. A label
 * refuses to change until its font is loaded, as Figma's does.
 *
 * Mutations this fails by name:
 *   · the path left off Slider's inputs, or `part` not followed → `new/labels`; by the pasted script → `paste/labels`;
 *   · the faces not loaded → `new/font`, `paste/font`;
 *   · the words left out of the as-built record → `set/typed later`; a record from before them not asked → `set/typed before`;
 *   · `!kept` dropped from the write of the labels → `set/typed later`;
 *   · `putBack` not called after the write → `placed/drops`; a wait between the write and it → `stopped/every pause`;
 *   · a refused word not named → `placed/refused`;
 *   · the look a run takes at a variant not reading the words → `typed while read`.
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
const nodesOf = (n: Plan): Plan[] => [n, ...n.children.flatMap(nodesOf)];
/** Each set cut to the variants these sliders reach: one size, at rest and disabled. The rest repeat them. */
const cut = (d: ComponentDef, keep: (c: Record<string, string>) => boolean): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET }).filter((p) => p.size === 'medium' && keep(p.coord as Record<string, string>));
const slider = defOf('slider');
const sliders = (d: ComponentDef): AnatomyPlan[] => cut(d, (c) => c.header === 'value' && ['rest', 'hover', 'disabled'].includes(c.state!));
const LABEL = cut(defOf('field-label'), (c) => c.emphasis === 'primary' && c.weight === 'regular');
const FIELD = cut(defOf('text-field'), (c) => c.status === 'default' && ['filled', 'disabled'].includes(c.state!));
const NOW = sliders(slider);
const parts = slider.anatomy!.parts;
const old = (name: string) => ({ ...parts[name]!, overrides: { texts: { value: parts[name]!.overrides!.texts!.value! } } });
const BEFORE = sliders({ ...slider, anatomy: { ...slider.anatomy!, parts: { ...parts, inputMin: old('inputMin'), inputMax: old('inputMax') } } } as ComponentDef);
/** A later brand change that rewrites every Slider: a wider gap between the inputs. */
const LATER = sliders({ ...slider, tokens: { ...slider.tokens, 'inputs-gap': 'space.300' } });

const INPUTS = ['inputMin', 'inputMax'] as const;
const NEW = 'Minimum/Maximum', OLD = 'Label/Label';
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : under(c, name))).find(Boolean);
const keyOf = (n: Kid, prop: string): string => Object.keys(n.componentProperties as Props).find((k) => k.split('#')[0] === prop)!;
const put = (n: Kid, prop: string, v: unknown): void => (n.setProperties as (p: object) => void)({ [keyOf(n, prop)]: v });
const read = (n: Kid, prop: string): unknown => (n.componentProperties as Props)[keyOf(n, prop)]?.value;
const labelOf = (m: Kid, input: string): Kid => under(under(m, input)!, 'label')!;
const says = (m: Kid): string => INPUTS.map((i) => String(read(labelOf(m, i), 'label'))).join('/');
const uniq = (xs: string[]): string => [...new Set(xs)].join(' | ');
const FACE = { family: 'Inter', style: 'Label' };

const AsyncFunction = Object.getPrototypeOf(async () => undefined).constructor as new (...a: string[]) => (figma: unknown) => Promise<{ misses?: string[] }>;
const world = async (plans: AnatomyPlan[], paste = false) => {
  const page: Page = { children: [] };
  const all = [...LABEL, ...FIELD, ...plans, ...NOW, ...LATER], nodes = all.flatMap((p) => nodesOf(p.root));
  const built = ['field-label', 'text-field'];
  const wrap = figmaInstances(page);
  let loaded = false;
  // Every label inside a field has its own text layer, whose face nothing has loaded, and takes no words until it is.
  const guarded = new WeakSet<object>();
  const guard = (n: Kid): void => {
    for (const c of n.children ?? []) {
      if (c.type === 'INSTANCE' && c.name === 'label' && (n.type as string) === 'INSTANCE' && !guarded.has(c)) {
        guarded.add(c);
        const real = c.setProperties as (p: object) => void;
        c.children = [{ id: `${String(c.id)};text`, name: 'label', type: 'TEXT', characters: 'Label', fontName: FACE, children: [] } as unknown as Kid];
        Object.defineProperty(c, 'setProperties', { configurable: true, enumerable: false, writable: true, value: (p: object) => { if (!loaded) throw new Error('in setProperties: unloaded font "Inter Label"'); real.call(c, p); } });
      }
      guard(c);
    }
  };
  const shim = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && !built.includes(c)),
    page, liveRoot: true, identities: true, nestedItems: true, scaleConstrained: true, wrapNode: wrap,
  }) as any; // eslint-disable-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(LABEL, shim);
  await applyComponentPlan(FIELD, shim);
  const search = shim.root.findAllWithCriteria;
  // From here a field is placed with its label's text layer in it, and its search reaches that text.
  const findAllWithCriteria = (c: { types: string[] }) => {
    const found = search(c) as { name: string; type: string; children?: { createInstance?: () => Kid; _g?: true }[] }[];
    for (const s of found) if (s.type === 'COMPONENT_SET' && s.name === 'text-field') for (const m of s.children ?? []) if (m.createInstance && !m._g) {
      const make = m.createInstance;
      const made = (): Kid => { const i = make(), all0 = i.findAll as (f?: (x: Node) => boolean) => Kid[]; guard(i); Object.defineProperty(i, 'findAll', { configurable: true, enumerable: false, value: (f: (x: Node) => boolean) => [...all0.call(i, f), ...(i.children ?? []).flatMap((x) => x.children ?? []).filter(f)] }); return i; };
      Object.defineProperty(m, 'createInstance', { configurable: true, enumerable: false, value: made });
      Object.defineProperty(m, '_g', { configurable: true, enumerable: false, value: true });
    }
    return found;
  };
  const loadFontAsync = async (f: { family: string; style: string }) => { if (f.family === FACE.family && f.style === FACE.style) { loaded = true; return; } await shim.loadFontAsync(f); };
  const api = { ...shim, loadFontAsync, root: { ...shim.root, findAllWithCriteria } };
  const out = paste ? { misses: (await new AsyncFunction('figma', planSetToPluginJs(plans))(api)).misses ?? [] } : await applyComponentPlan(plans, api);
  loaded = false;   // an update is another run, and nothing is loaded in it yet
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  /** The range variants, the only ones with two inputs. */
  const members = (): Kid[] => (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'slider') as Kid).children!.filter((m) => /type=range/.test(String(m.name)));
  /** What a person types on a label, whose font their own click loads. */
  const type = (n: Kid, words: string): void => { const was = loaded; loaded = true; put(n, 'label', words); loaded = was; };
  let n = 0;
  /** A placed slider of `m`, with the `inputs` row it draws. */
  const place = (m: Kid, o: { host?: 'keeps' | 'drops'; parent?: unknown } = {}) => {
    const id = `8:${++n}`, copy = { id, name: `Checkout ${n}`, type: 'INSTANCE', parent: o.parent ?? { type: 'PAGE', name: 'Page' } } as unknown as Kid;
    const row = { id: `I${id};row`, name: 'inputs', type: 'FRAME', parent: copy } as unknown as Kid;
    row.children = INPUTS.map((name) => {
      const input = under(m, name)!, theirs = (): Kid => labelOf(m, name);
      const field = { id: `I${id};${String(input.id)}`, name, type: 'INSTANCE', parent: row } as unknown as Kid;
      const mine: Record<string, { value: unknown; over: unknown }> = {};
      const set = (k: string): unknown => (theirs().componentProperties as Props)[k]!.value;
      const holds = (k: string): boolean => k in mine && (o.host !== 'drops' || mine[k]!.over === set(k));
      field.children = [{
        id: `I${id};${String(input.id)};${String(theirs().id).split(';').pop()}`, name: 'label', type: 'INSTANCE', parent: field, children: [], findAll: () => [],
        getMainComponentAsync: async () => null,
        get componentProperties(): Props { return Object.fromEntries(Object.entries(theirs().componentProperties as Props).map(([k, p]) => [k, { type: p.type, value: holds(k) ? mine[k]!.value : p.value }])); },
        setProperties: (p: Record<string, unknown>) => { for (const [k, v] of Object.entries(p)) mine[k] = { value: v, over: set(k) }; },
      } as unknown as Kid];
      return field;
    });
    copy.children = [row];
    const h = m as unknown as { copies?: Kid[]; getInstancesAsync?: () => Promise<Kid[]> };
    (h.copies ??= []).push(copy);
    h.getInstancesAsync = async () => h.copies!;
    return copy;
  };
  const update = async (next: AnatomyPlan[], o: { yieldTo?: () => Promise<void>; handEdits?: 'overwrite' | 'accept' } = {}) => {
    const targets = [{ def: 'slider', plans: next }];
    const pre = await previewUpdate(host, targets);
    const res = await applyUpdate(host, api, targets, previewHashOf(pre), { ...(o.handEdits ? { choices: { handEdits: o.handEdits } } : {}), ...(o.yieldTo ? { yieldTo: o.yieldTo, chunk: 1 } : {}) });
    loaded = false;
    return { pre: pre.sets[0]!, res, said: applyVerdict(res).lines };
  };
  return { members, place, update, type, misses: out.misses };
};
const every = (xs: string[], want: string): boolean => xs.length === 3 && xs.every((x) => x === want);
const about = (ms: readonly string[]): string[] => ms.filter((m) => /nestOverrides/.test(m));

console.log('a range Slider\'s inputs read "Minimum" and "Maximum" (#2781)');

/* ── a new file, by the plugin and by the pasted script ─────────────────────────────────────────────────── */
for (const paste of [false, true]) {
  const w = await world(NOW, paste), got = w.members().map(says), by = paste ? 'paste' : 'new';
  ok(every(got, NEW), `#2781 ${by}/labels: on all 3 range variants the inputs read Minimum and Maximum (${uniq(got)})`);
  ok(!about(w.misses).length, `#2781 ${by}/font: the label's font is loaded first, so Figma takes every word (${about(w.misses)[0] ?? 'no miss'})`);
  ok(w.members().every((m) => INPUTS.map((i) => read(under(m, i)!, 'entered text')).join() === '30,70'), `${by}/values: the inputs still hold 30 and 70`);
}

/* ── a file built before it ─────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(BEFORE), ids = (): string => JSON.stringify(w.members().map((m) => [m.id, ...INPUTS.map((i) => under(m, i)!.id)])), was = ids();
  ok(every(w.members().map(says), OLD), `older/premise: up to revision 108 both inputs read "Label" (${uniq(w.members().map(says))})`);
  const r = await w.update(NOW);
  ok(applyVerdict(r.res).ok && r.pre.counts.handEdited === 0 && every(w.members().map(says), NEW) && ids() === was,
    `#2781 older/updated in place: the labels change, and every layer keeps its id (${uniq(w.members().map(says))}; ${r.said.join(' | ').slice(0, 260)})`);
  const again = await w.update(NOW);
  ok(again.pre.counts.update === 0 && again.pre.handEdits.length === 0, `older/second run: every variant reads current, with no hand edit (${JSON.stringify(again.pre.counts)})`);
}

/* ── words typed in the set ─────────────────────────────────────────────────────────────────────────────── */
{
  for (const record of ['with the words field', 'from before it'] as const) {
    const w = await world(BEFORE), [low, same] = w.members();
    w.type(labelOf(low!, 'inputMin'), 'Low');
    for (const i of INPUTS) w.type(labelOf(same!, i), i === 'inputMin' ? 'Minimum' : 'Maximum');   // already what the update writes
    if (record === 'from before it') for (const m of w.members()) {
      const g = m as unknown as { getSharedPluginData(a: string, b: string): string; setSharedPluginData(a: string, b: string, v: string): void };
      const { words: _words, ...rest } = JSON.parse(g.getSharedPluginData(NS, BASELINE_KEY)) as Record<string, unknown>;
      g.setSharedPluginData(NS, BASELINE_KEY, JSON.stringify(rest));
    }
    for (const run of ['first', 'second']) {
      const r = await w.update(NOW);
      ok(says(low!) === 'Low/Maximum' && r.pre.handEdits.some((h) => h.member === low!.name && /inputMin$/.test(h.path)),
        `#2781 set/typed before, a record ${record}, ${run} run: "Low" typed over a label in the set is kept, and the check names it (${says(low!)}; ${JSON.stringify(r.pre.handEdits.map((h) => `${h.member} ${h.path}`))})`);
      ok(says(same!) === NEW && says(w.members()[2]!) === NEW, `set/typed before, a record ${record}, ${run} run, the rest: ${says(same!)}, ${says(w.members()[2]!)}`);
    }
    if (record === 'from before it') ok(!(await w.update(NOW)).pre.handEdits.some((h) => h.member === same!.name), 'set/typed the same: a label that already read "Minimum" is no hand edit');
    await w.update(NOW, { handEdits: 'overwrite' });
    ok(every(w.members().map(says), NEW), `set/overwrite, a record ${record}: Overwrite takes it to Prism3's (${uniq(w.members().map(says))})`);
  }

  // Typed while the update reads the placed copies: on the set's own label, and on a copy's.
  const t = await world(BEFORE), [mid, next] = t.members(), copy = t.place(next!, { host: 'drops' });
  t.place(mid!);
  const hook = (n: Kid, act: () => void): void => { const h = n as unknown as { getInstancesAsync: () => Promise<Kid[]> }, list = h.getInstancesAsync; h.getInstancesAsync = async () => { act(); return list(); }; };
  hook(mid!, () => t.type(labelOf(mid!, 'inputMin'), 'Low'));
  hook(next!, () => put(labelOf(copy, 'inputMax'), 'label', 'High'));
  const e = await t.update(NOW);
  ok(says(mid!).startsWith('Low/') && says(copy) === 'Minimum/High' && says(next!) === NEW && e.said.some((l) => /changed while Update file was running/.test(l) && l.includes(String(mid!.name))),
    `#2781 typed while read: words typed on the set's label, or on a placed copy, while the update reads the copies are kept (${says(mid!)}; ${says(copy)}; ${e.said.join(' | ').slice(0, 260)})`);

  const v = await world(NOW), m = v.members()[1]!;
  v.type(labelOf(m, 'inputMax'), 'High');
  const k = await v.update(LATER);
  ok(says(m) === 'Minimum/High' && k.pre.counts.handEdited === 1 && k.pre.handEdits.some((h) => h.member === m.name && /inputMax$/.test(h.path)),
    `#2781 set/typed later: "High" typed on an updated set is kept by the next update, and named (${says(m)}; ${JSON.stringify(k.pre.counts)})`);
  await v.update(LATER, { handEdits: 'accept' });
  const quiet = await v.update(LATER);
  ok(says(m) === 'Minimum/High' && quiet.pre.handEdits.length === 0, `set/accepted: once accepted it is no longer listed, and still kept (${says(m)}; ${JSON.stringify(quiet.pre.counts)})`);
}

/* ── placed sliders ─────────────────────────────────────────────────────────────────────────────────────── */
type World = Awaited<ReturnType<typeof world>>;
const changed = (w: World, host: 'keeps' | 'drops') => {
  const [a, b] = w.members();
  const c = { untouched: w.place(a!, { host }), low: w.place(a!, { host }), both: w.place(b!, { host }), inPage: w.place(b!, { host, parent: { type: 'INSTANCE', name: 'page', parent: null } }) };
  put(labelOf(c.low, 'inputMin'), 'label', 'Low'); put(labelOf(c.both, 'inputMin'), 'label', 'From'); put(labelOf(c.both, 'inputMax'), 'label', 'To'); put(labelOf(c.inPage, 'inputMax'), 'label', 'Dearest');
  return c;
};
const shown = (c: ReturnType<typeof changed>): string => Object.values(c).map(says).join(' · ');
const WANT = 'Minimum/Maximum · Low/Maximum · From/To · Minimum/Dearest';
{
  for (const host of ['drops', 'keeps'] as const) {
    const w = await world(BEFORE), c = changed(w, host);
    const r = await w.update(NOW);
    ok(shown(c) === WANT && !r.res.outcomes[0]?.notKept, `#2781 placed/${host}: where Figma ${host} a copy's words when the set's own change, typed words stay and an untouched label follows the set (${shown(c)}; ${r.said.join(' | ').slice(0, 200)})`);
    await w.update(NOW); await w.update(LATER);
    ok(shown(c) === WANT, `placed/${host}, later runs: a second update and a brand change leave them (${shown(c)})`);
  }
  const w = await world(BEFORE), c = changed(w, 'drops');
  for (const m of w.members()) for (const i of INPUTS) w.type(labelOf(m, i), 'X');
  ok(shown(c).startsWith('X/X · X/X'), `placed/premise: on the host that drops, a bare write loses the typed words (${shown(c)})`);
}
{
  const w = await world(BEFORE), no = w.place(w.members()[0]!, { host: 'drops' });
  put(labelOf(no, 'inputMin'), 'label', 'Low');
  (labelOf(no, 'inputMin') as unknown as { setProperties: unknown }).setProperties = () => { throw new Error('in setProperties: refused'); };
  const r = await w.update(NOW), names = updateLog(r.res).flatMap((x) => x.notKept);
  ok(names.length === 1 && names[0] === 'slider instance "Checkout 1": label "Low" could not be kept (Error: in setProperties: refused)' && r.said.some((l) => l.includes('"Low"')) && !applyVerdict(r.res).ok,
    `#2781 placed/refused: words Figma won't take back are named with their slider, in the result and the log (${names.join(' | ')}; ${r.said.join(' | ').slice(0, 260)})`);
}

/* ── stopped at each pause, then run again ──────────────────────────────────────────────────────────────── */
{
  const bad: string[] = [], part = new Set<number>();
  let stops = 0;
  for (let at = 1; at <= 120; at++) {
    const w = await world(BEFORE), c = changed(w, 'drops'), hand = w.members()[2]!;
    w.type(labelOf(hand, 'inputMin'), 'Low');
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    if (n < at) break;
    stops++;
    part.add(w.members().filter((m) => says(m) === NEW).length);
    const words = (): string => [read(labelOf(c.low, 'inputMin'), 'label'), says(c.both), read(labelOf(c.inPage, 'inputMax'), 'label'), read(labelOf(hand, 'inputMin'), 'label')].join();
    const mid = words();
    await w.update(NOW);
    if (mid !== 'Low,From/To,Dearest,Low' || words() !== mid || shown(c) !== WANT || says(hand) !== 'Low/Maximum' || w.members().slice(0, 2).some((m) => says(m) !== NEW)) bad.push(`stop ${at}: ${mid} then ${words()}; ${shown(c)}; ${w.members().map(says).join(' | ')}`);
  }
  ok(stops >= 6 && part.size >= 3 && !bad.length, `#2781 stopped/every pause: stopped at each of its ${stops} pauses (${[...part].sort((a, b) => a - b).join(', ')} variants done by then) and run again, every typed word is there each time and the set is finished (${bad[0] ?? 'none lost'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
