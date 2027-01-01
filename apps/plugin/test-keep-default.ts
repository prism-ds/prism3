/**
 * PLACED INSTANCES KEEP THEIR LOOK WHEN A DEFAULT MOVES (#5577, owner decision 2026-12-22).
 *
 *   npx tsx apps/plugin/test-keep-default.ts
 *
 * Search field's and Slider's labels are hidden by default. Each world below is a file built BEFORE that, by the real
 * executor in the component shim, with instances placed on it, then updated by the real dry run and apply:
 *   · switch/…   Search field, built with `label` on: an instance nobody touched, one turned off, one turned on, and one
 *                inside a placed instance. The shim holds an instance's value as Figma does: its own, or else the set's
 *                default (`installProps`), which `switch/premise follows` shows by moving a default with no keep.
 *   · variant/…  Slider, built with `header` led by `both`: a placed slider is a member, so the reorder moves nothing on it.
 *   · before/…   Slider from before the `header` axis (#5441): its members gain a `header`, which must be `both`.
 *
 * INDEPENDENCE (docs/34): the values a designer should see are typed here, and read off the shim's instances and nodes.
 *
 * Mutations this fails by name:
 *   · the ledger's search-field `keep` entry removed → `switch/untouched keeps its label`;
 *   · the ledger's slider `keep` entry removed → `before/lands on both`;
 *   · `keepShown` writing nothing → `switch/untouched keeps its label`;
 *   · what couldn't be kept not said for a stopped set → `switch/stopped refused`, and for one whose checks throw → `switch/failed refused`;
 *   · `keepShown` not skipping a removed field, or reading one outside a `try` → `switch/deleted`;
 *   · nested instances written first, or one that already follows written anyway → `switch/follows`;
 *   · an `await` on the run's yield back between the default's edit and the last write (`keepShown` async) → `switch/stopped`;
 *   · `showing` returning every field it listed, whatever it reads now → `switch/switched meanwhile`;
 *   · Slider's `header` led by `both` again → `variant/new default`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { COMPONENT_RENAMES } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { prebuildDependencies } from './src/build-deps';
import { previewUpdate } from './src/update-plan';
import { recordMade } from './src/made-properties';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
type Swappy = { swapTarget?: string; nestTarget?: string; nestVariant?: Record<string, string>; children?: Swappy[] };
const nodesOf = (n: Swappy): Swappy[] => [n, ...(n.children ?? []).flatMap(nodesOf)];

/** A file holding `plans`' set, the nested sets in it as sets, each with the members the plans nest. */
const world = async (plans: AnatomyPlan[], next: AnatomyPlan[]) => {
  const page: Page = { children: [] };
  const all = [...plans, ...next];
  const nodes = all.flatMap((p) => nodesOf(p.root as Swappy));
  const sets = new Map<string, Set<string>>();
  for (const n of nodes) if (n.nestTarget && n.nestVariant) {
    const d = defOf(n.nestTarget);
    if (d) sets.set(n.nestTarget, new Set(project(d).map(planComponentName)));
  }
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && !sets.has(c)),
    fileNodes: [...sets].map(([name, v]) => ({ name, variants: [...v], type: 'COMPONENT_SET' as const })),
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const set = (): Node => page.children.find((n) => n.type === 'COMPONENT_SET') as Node;
  /** Placed on the member named `on`, and reached from it through `getInstancesAsync`, as Figma reaches one. */
  const place = (on: string): Node => {
    const m = (set().children as Node[]).find((c) => c.name === on) as Node & { placed?: Node[]; getInstancesAsync?: () => Promise<Node[]> };
    const inst = (api.root.findAllWithCriteria({ types: ['COMPONENT'] }) as (Node & { createInstance(): Node })[]).find((c) => c.name === on)!.createInstance();
    const list = (m.placed ??= []);
    list.push(inst);
    m.getInstancesAsync = async () => list;
    return inst;
  };
  const update = async (def: string, ledger = COMPONENT_RENAMES, yieldTo?: () => Promise<void>) => {
    const targets = [{ def, plans: next }];
    const pre = await previewUpdate(host, targets, undefined, ledger);
    return { pre: pre.sets[0]!, res: await applyUpdate(host, api, targets, previewHashOf(pre), { ledger, ...(yieldTo ? { yieldTo, chunk: 1 } : {}) }) };
  };
  // The nested sets are bare members here, with no text property to override, so an override on one is not this suite's miss.
  return { set, place, update, host, misses: built.misses.filter((m) => !/\.nestOverrides -> /.test(m)) };
};
const idsOf = (set: Node): Map<string, string> => new Map((set.children as Node[]).map((m) => [String(m.id), String(m.name)]));

console.log('placed instances keep their look when a default moves (#5577)');

/* ── the switch: Search field ───────────────────────────────────────────────────────────────────────────── */
{
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  const run = async (ledger = COMPONENT_RENAMES) => {
    const w = await world(project(was), project(now));
    // #6417: with no keep entry, only the record says the default is Prism3's to move.
    if (ledger !== COMPONENT_RENAMES) recordMade(w.set(), project(was), []);
    const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
    const def = (): unknown => (w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>)[key]?.defaultValue;
    const on = String((w.set().children as Node[])[0].name);
    const [untouched, off, turnedOn, nested] = [w.place(on), w.place(on), w.place(on), w.place(on)];
    (off.setProperties as (p: object) => void)({ [key]: false });
    (turnedOn.setProperties as (p: object) => void)({ [key]: true });
    Object.defineProperty(nested, 'parent', { configurable: true, value: { type: 'INSTANCE', name: 'card', parent: null } });
    const read = (i: Node): unknown => (i.componentProperties as Record<string, { value: unknown }>)[key]?.value;
    const premise = w.misses.length === 0 && def() === true && [untouched, off, turnedOn, nested].map(read).join() === 'true,false,true,true';
    const before = idsOf(w.set());
    const { pre, res } = await w.update('search-field', ledger);
    return { w, premise, pre, res, def, before, on: { untouched: read(untouched), off: read(off), turnedOn: read(turnedOn), nested: read(nested) } };
  };
  const bare = await run(COMPONENT_RENAMES.filter((r) => !(r.kind === 'keep' && r.def === 'search-field')));
  ok(bare.premise && bare.def() === false && bare.on.untouched === false && bare.on.turnedOn === true,
    `switch/premise follows: with no keep entry, moving the default takes the label off the field nobody touched (untouched ${String(bare.on.untouched)}, turned on ${String(bare.on.turnedOn)})`);
  const r = await run();
  ok(r.premise, 'switch/premise: the old file builds with no miss, its label on, three of four placed fields showing it');
  ok(r.pre.properties.edit.map((e) => `${e.name}:${e.from}→${e.to}`).join() === 'label:true→false' && !r.pre.blockers.length,
    `switch/dry run: one property edit, label true → false, and no blocker (${JSON.stringify(r.pre.properties.edit)}; ${r.pre.blockers.join('; ')})`);
  ok(r.def() === false, `switch/new default: a new Search field starts with its label hidden (${String(r.def())})`);
  ok(r.on.untouched === true, `#5577 switch/untouched keeps its label: the placed field nobody touched still shows it (${String(r.on.untouched)})`);
  ok(r.on.off === false && r.on.turnedOn === true, `switch/designer's own: off stays off, on stays on (${String(r.on.off)}, ${String(r.on.turnedOn)})`);
  ok(r.on.nested === true, `switch/nested: a field inside a placed instance still shows its label (${String(r.on.nested)})`);
  const v = applyVerdict(r.res);
  ok(v.ok && v.lines.includes('search-field: 3 placed instances keep "label" on. New ones start with it off.'), `switch/line: the result says how many kept it (${v.headline}; ${v.lines.join(' | ').slice(0, 260)})`);
  ok(JSON.stringify([...r.before]) === JSON.stringify([...idsOf(r.w.set())]), 'switch/ids: every member keeps its id and name');
}

/* ── a stop at any pause (#5846 review) ─────────────────────────────────────────────────────────────────── */
{
  // 60 untouched fields, 30 on each of two members, so a pause every 24 writes would fall between them. The run is stopped
  // at its 1st pause, then its 2nd, and so on through the whole update; after each stop, and after the run that finishes
  // the set, all 60 must still show their label.
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  const medium = (d: ComponentDef): AnatomyPlan[] => project(d).filter((p) => (p.size ?? p.coord.size) === 'medium' && p.coord.status === 'default');
  const lost: string[] = [];
  const defaults = new Set<string>();
  let stops = 0;
  for (let at = 1; at <= 60; at++) {
    const w = await world(medium(was), medium(now));
    const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
    const names = (w.set().children as Node[]).map((m) => String(m.name));
    const placed = [names[0], names[1]].flatMap((n) => Array.from({ length: 30 }, () => w.place(n)));
    const showingNow = (): number => placed.filter((i) => (i.componentProperties as Record<string, { value: unknown }>)[key]?.value === true).length;
    let n = 0;
    await w.update('search-field', COMPONENT_RENAMES, async () => { if (++n >= at) throw new Error('stopped'); });
    if (n < at) break;
    stops++;
    defaults.add(String((w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>)[key]?.defaultValue));
    const after = showingNow();
    await w.update('search-field');
    if (after !== 60 || showingNow() !== 60) lost.push(`stop ${at}: ${after} after it, ${showingNow()} after the next run`);
  }
  ok(stops >= 3 && defaults.has('false') && lost.length === 0,
    `#5577 switch/stopped: stopped at each of its ${stops} pauses, then run again, all 60 placed fields keep their label (default read ${[...defaults].join(', ')} at the stops; ${lost[0] ?? 'none lost'})`);
}

/* ── a placed field switched, or the default itself, while the update reads them (#5890, review of #6142) ────── */
{
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  // The whole set, so that reading it pauses. Two placed fields; the first is switched off at the 1st pause, then the 2nd, and so on.
  const bad: string[] = [];
  let before = 0;
  for (let at = 1; at <= 60; at++) {
    const w = await world(project(was), project(now));
    const defs = (): Record<string, { defaultValue?: unknown }> => w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>;
    const key = Object.keys(defs()).find((k) => k.split('#')[0] === 'label')!;
    const names = (w.set().children as Node[]).map((m) => String(m.name));
    const [off, other] = [w.place(names[0]), w.place(names[0])];
    const shows = (i: Node): unknown => (i.componentProperties as Record<string, { value: unknown }>)[key]?.value;
    let n = 0, moved = false;
    await w.update('search-field', COMPONENT_RENAMES, async () => { if (++n !== at) return; moved = defs()[key]?.defaultValue === false; (off.setProperties as (p: object) => void)({ [key]: false }); });
    if (n < at || moved) break;
    before++;
    if (shows(off) !== false || shows(other) !== true) bad.push(`pause ${at}: the one switched off reads ${String(shows(off))}, the other ${String(shows(other))}`);
  }
  // Mutation: the default not compared again after `showing`'s pauses → `switch/deleted property`.
  const w = await world(project(was), project(now));
  const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
  let n = 0;
  const { res } = await w.update('search-field', COMPONENT_RENAMES, async () => { if (++n === before) (w.set().deleteComponentProperty as (k: string) => void)(key); });
  const o = res.outcomes[0];
  ok(!o?.stopped && !res.failed && !!o?.meanwhile?.properties.includes('label'), `#5890 switch/deleted property: the switch itself deleted at the last of those pauses doesn't stop the set, and the result names it (${o?.stopped ?? res.failed ?? JSON.stringify(o?.meanwhile?.properties)})`);
  ok(before >= 3 && !bad.length, `#5890 switch/switched meanwhile: a placed field whose label is switched off at each of the ${before} pauses before the default moves stays off, and the other keeps its label (${bad[0] ?? 'none switched back'})`);
}

/* ── a placed field deleted while the update reads them (#5846 review) ──────────────────────────────────── */
{
  // The whole 84-member set, so that reading it pauses: 60 untouched fields, and one of those already read is deleted during the 1st pause, then the 2nd, and so on. A removed
  // node throws on every read but `removed`. The second shape leaves `removed` unset, so the read itself has to be caught.
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  const kill = (i: Node, reported: boolean): void => {
    const gone = (): never => { throw new Error('in get: The node does not exist'); };
    for (const k of ['parent', 'name', 'componentProperties', 'setProperties']) Object.defineProperty(i, k, { configurable: true, get: gone });
    if (reported) Object.defineProperty(i, 'removed', { configurable: true, value: true });
  };
  for (const reported of [true, false]) {
    const bad: string[] = [];
    let pauses = 0;
    for (let at = 1; at <= 60; at++) {
      const w = await world(project(was), project(now));
      const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
      const names = (w.set().children as Node[]).map((m) => String(m.name));
      const placed = [names[0], names[1]].flatMap((n) => Array.from({ length: 30 }, () => w.place(n)));
      let n = 0;
      let threw = '';
      let lines: string[] = [];
      let moved = false;
      try {
        const { res } = await w.update('search-field', COMPONENT_RENAMES, async () => {
          if (++n !== at) return;
          moved = (w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>)[key]?.defaultValue === false;
          kill(placed[0], reported);
        });
        lines = applyVerdict(res).lines;
      } catch (e) { threw = String(e); }
      if (n < at) break;
      pauses++;
      const kept = placed.slice(1).filter((i) => (i.componentProperties as Record<string, { value: unknown }>)[key]?.value === true).length;
      // A miss is expected only where the dead field was already listed and the host did not report it removed.
      const misses = lines.filter((l) => /could not be kept/.test(l)).length;
      if (threw || kept !== 59 || misses > (reported ? 0 : 1)) bad.push(`pause ${at}: ${kept} of 59 keep it, ${misses} misses ${threw}`);
      if (moved) break; // one pause past the write is enough: nothing reads the placed fields after it
    }
    ok(pauses >= 3 && bad.length === 0,
      `#5577 switch/deleted${reported ? '' : ' unreported'}: a placed field deleted at each of the first ${pauses} pauses${reported ? '' : ', `removed` unset'}, and the other 59 keep their label (${bad[0] ?? 'none lost'})`);
  }
}

/* ── a field Figma refuses, in a run that stops (#4421) ─────────────────────────────────────────────────── */
{
  // The next run finds the default already moved, so only the stopped one can name it.
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  const silent: string[] = [];
  let after = 0;
  for (let at = 1; at <= 60; at++) {
    const w = await world(project(was), project(now));
    const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
    const on = String((w.set().children as Node[])[0].name);
    const no = w.place(on);
    w.place(on);
    Object.defineProperty(no, 'name', { configurable: true, value: 'Find a store' });
    Object.defineProperty(no, 'setProperties', { configurable: true, value: () => { throw new Error('in setProperties: refused'); } });
    let n = 0;
    const { res } = await w.update('search-field', COMPONENT_RENAMES, async () => { if (++n >= at) throw new Error('stopped'); });
    if (n < at) break;
    if ((w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>)[key]?.defaultValue !== false) continue;
    after++;
    const { lines } = applyVerdict(res);
    if (!lines.some((l) => l.includes('search-field instance "Find a store": label could not be kept on (Error: in setProperties: refused)')) || !lines.includes('search-field: 1 placed instance keeps "label" on. New ones start with it off.')) silent.push(`stop ${at}: ${lines.join(' | ').slice(0, 300)}`);
    if (after === 4) break;
  }
  ok(after >= 1 && !silent.length, `#4421 switch/stopped refused: stopped at ${after} pauses after the default moved, the run names the field Figma refused and says what it kept (${silent[0] ?? 'none silent'})`);

  // And one that ends in the checks after the set is written.
  const w = await world(project(was), project(now));
  const on = String((w.set().children as Node[])[0].name);
  const no = w.place(on);
  w.place(on);
  Object.defineProperty(no, 'name', { configurable: true, value: 'Find a store' });
  Object.defineProperty(no, 'setProperties', { configurable: true, value: () => { throw new Error('in setProperties: refused'); } });
  const file = w.host as unknown as { getLocalTextStylesAsync: () => Promise<unknown[]> }, read = file.getLocalTextStylesAsync;
  const moved = (): boolean => Object.entries(w.set().componentPropertyDefinitions as Record<string, { defaultValue?: unknown }>).some(([k, d]) => k.split('#')[0] === 'label' && d.defaultValue === false);
  file.getLocalTextStylesAsync = async () => { if (moved()) throw new Error('in getLocalTextStylesAsync: refused'); return read.call(file); };
  const { res } = await w.update('search-field');
  const { lines } = applyVerdict(res);
  ok(/getLocalTextStylesAsync/.test(res.failed ?? '') && lines.some((l) => l.includes('search-field instance "Find a store": label could not be kept on (Error: in setProperties: refused)')) && lines.includes('search-field: 1 placed instance keeps "label" on. New ones start with it off.'),
    `#4421 switch/failed refused: a read that fails after the set is written ends the run, which still names the field and says what it kept (${lines.join(' | ').slice(0, 400)})`);
}

/* ── a nested field that follows its main component's copy ──────────────────────────────────────────────── */
{
  // `source` is the field in a main component; `follower` is the same layer seen in a placed instance of it, which reads
  // the source's value until written itself. It is listed first, so only the order of writing puts the source ahead.
  const now = defOf('search-field');
  const fp = now.figmaProperties!;
  const was: ComponentDef = { ...now, figmaProperties: { ...fp, booleans: { ...fp.booleans, showLabel: { ...(fp.booleans!.showLabel as object), default: true } as NonNullable<typeof fp.booleans>[string] } } };
  const w = await world(project(was), project(now));
  const key = Object.keys(w.set().componentPropertyDefinitions as object).find((k) => k.split('#')[0] === 'label')!;
  const on = String((w.set().children as Node[])[0].name);
  const [follower, source] = [w.place(on), w.place(on)];
  const read = (i: Node): unknown => (i.componentProperties as Record<string, { value: unknown }>)[key]?.value;
  let own: boolean | undefined;
  let writes = 0;
  Object.defineProperty(follower, 'parent', { configurable: true, value: { type: 'INSTANCE', name: 'card', parent: null } });
  Object.defineProperty(follower, 'componentProperties', { configurable: true, get: () => ({ [key]: { type: 'BOOLEAN', value: own ?? read(source) } }) });
  Object.defineProperty(follower, 'setProperties', { configurable: true, value: (p: Record<string, boolean>) => { writes++; own = p[key]; } });
  const { res } = await w.update('search-field');
  ok(read(source) === true && read(follower) === true && writes === 0 && applyVerdict(res).lines.includes('search-field: 2 placed instances keep "label" on. New ones start with it off.'),
    `#5577 switch/follows: a nested field that follows its main component's copy keeps the label with no override of its own (source ${String(read(source))}, nested ${String(read(follower))}, ${writes} writes to it)`);
}

/* ── the variant: Slider ────────────────────────────────────────────────────────────────────────────────── */
{
  const now = defOf('slider');
  const was: ComponentDef = { ...now, variants: { ...now.variants, header: ['both', 'label', 'value', 'none'] } };
  const medium = (d: ComponentDef): AnatomyPlan[] => project(d).filter((p) => (p.size ?? p.coord.size) === 'medium' && p.coord.type === 'single');
  const w = await world(medium(was), medium(now));
  const before = idsOf(w.set());
  const place = (m: Node): string => `${String(m.x)},${String(m.y)}`;
  const spots = new Map((w.set().children as Node[]).map((m) => [String(m.id), place(m)]));
  const { pre, res } = await w.update('slider');
  const kids = w.set().children as Node[];
  ok(w.misses.length === 0 && !pre.blockers.length && pre.counts.update === 0 && pre.counts.add === 0 && pre.counts.drop === 0 && pre.counts.rename === 0,
    `variant/dry run: no member is rewritten, added, dropped or renamed (${JSON.stringify(pre.counts)}; ${pre.blockers.join('; ')})`);
  ok(applyVerdict(res).ok && JSON.stringify([...before].sort()) === JSON.stringify([...idsOf(w.set())].sort()), 'variant/placed keep their member: every member keeps its id and its header value, so a placed slider looks as it did');
  const first = [...kids].sort((a, b) => Number(a.y) - Number(b.y) || Number(a.x) - Number(b.x))[0];
  ok(/header=value(,|$)/.test(String(first.name)) && /header=value(,|$)/.test(String(kids[0].name)),
    `variant/new default: a new slider starts with its label hidden: the first member, and the top-left one, is header=value (${String(kids[0].name)}; ${String(first.name)})`);
  console.log(`    (${kids.filter((m) => spots.get(String(m.id)) !== place(m)).length} of ${kids.length} members move in the grid, medium single only)`);

  // From before the axis: the members carry no `header`, and drew the label and the value.
  const strip = (p: AnatomyPlan): AnatomyPlan => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; delete (q.coord as Record<string, string>).header; return q; };
  const old = medium(was).filter((p) => p.coord.header === 'both').map(strip);
  const b = await world(old, medium(now));
  const ids = [...idsOf(b.set()).keys()];
  const up = await b.update('slider');
  const names = ids.map((id) => idsOf(b.set()).get(id) ?? 'gone');
  ok(old.length === 5 && b.misses.length === 0 && !up.pre.blockers.length && names.length === 5 && names.every((n) => /header=both(,|$)/.test(n)),
    `#5577 before/lands on both: the 5 members built before the header axis keep their ids and land on header=both, label and value shown (${names[0]}; ${up.pre.blockers.join('; ')})`);
}

/* ── no band, no gap: every control whose label can be hidden, at every size ──────────────────────────────── */
{
  // Built by the real executor with its nested sets, laid out by the shim (`layoutModel`). `body` is the layer under the
  // label: with the label hidden and the message off, the component is exactly as tall as it, and it starts at the top.
  const CASES: [id: string, body: string, sizes: number, hidden: boolean][] = [
    ['select', 'control', 3, false], ['code-input', 'items', 4, false], ['segmented-control', 'track', 3, false],
    ['search-field', 'control', 3, true], ['counter', 'control', 3, true],
  ];
  const atRest = (d: ComponentDef): AnatomyPlan[] => project(d).filter((p) => (p.coord.state ?? 'rest') === 'rest' && (p.coord.status ?? 'default') === 'default' && (p.coord.appearance ?? 'outline') === 'outline' && (p.coord.surface ?? 'default') === 'default');
  for (const [id, body, sizes, hidden] of CASES) {
    const d = defOf(id);
    const sw = d.figmaProperties!.booleans!.showLabel as { default: boolean; figmaName?: string };
    ok(sw.default === !hidden, `gap/${id} default: the label is ${hidden ? 'hidden' : 'shown'} on a new one (switch ${String(sw.default)})`);
    const heights: Record<string, number[]> = {};
    const off: string[] = [];
    for (const label of [true, false]) {
      const def: ComponentDef = { ...d, figmaProperties: { ...d.figmaProperties!, booleans: { ...d.figmaProperties!.booleans, showLabel: { ...sw, default: label } as never } } };
      const defs = componentDefs.map((x) => (x.id === id ? def : x));
      const plansFor = (x: ComponentDef): AnatomyPlan[] => (x.id === id ? atRest(x) : project(x));
      const all = defs.flatMap((x) => { try { return plansFor(x); } catch { return []; } });
      const page: Page = { children: [] };
      const api = makeShim({
        vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
        styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
        comps: [], liveRoot: true, page, layoutModel: true,
      }) as any;
      const build = (x: ComponentDef) => applyComponentPlan(plansFor(x), api, { emitAsComponents: x.figmaProperties?.emitAsComponents });
      await prebuildDependencies(def, { defs, project: plansFor, host: api, build } as never);
      await build(def);
      const set = page.children.find((c) => c.name === id && c.type === 'COMPONENT_SET') as Node;
      heights[String(label)] = (set.children as Node[]).map((m) => Number(m.height));
      for (const m of set.children as Node[]) {
        const b = (m.children as Node[]).find((c) => c.name === body)!;
        if (!label && (Number(m.height) !== Number(b.height) || Number(b.y) !== 0)) off.push(`${String(m.name)}: ${String(m.height)} tall, ${body} ${String(b.height)} at ${String(b.y)}`);
      }
    }
    ok(heights.false.length === sizes && off.length === 0 && heights.true.every((h, i) => h > heights.false[i]),
      `#5577 gap/${id}: with the label hidden, the component is exactly its ${body} at all ${sizes} sizes, with no band or gap above it (${off[0] ?? `label shown ${heights.true.join('/')}, hidden ${heights.false.join('/')}`})`);
  }
}

console.log(`${failed ? `\n${failed} failed` : "\nall passed"} — ${executed} assertions executed`);
if (failed) process.exit(1);
