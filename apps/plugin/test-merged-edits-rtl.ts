/**
 * A HAND-EDITED VARIANT THAT MERGES, IN A COMPONENT WHOSE RIGHT-TO-LEFT SET MERGES TOO, WHERE THE UPDATE ALSO KEEPS A SWITCH
 * (#5896 with #6529 and #5577/#4421), and the run stopped part-way.
 *
 *   npx tsx apps/plugin/test-merged-edits-rtl.ts
 *
 * THE FILE: `textarea` and `rtl/textarea`, built by the real executor from today's plans as an earlier Prism3 had them:
 * a `width` option that is gone since, and its resize handle on by default. In each set one narrow variant is red by hand and the
 * other untouched. Three placed copies: on the red one, on the untouched narrow one and on a wide one.
 *
 * THE LEDGER is the engine's with two entries added: `width` merged, and the handle kept on placed copies. No merge or kept
 * switch it ships reaches a component that has a right-to-left version yet.
 *
 * INDEPENDENCE (docs/34): names, counts and colors are typed here; what is read is the shim's nodes and the result's lines.
 *
 * Mutations this fails by name:
 *   · `ownWork` always null → `whole run/kept`, for both sets;
 *   · `sourceIdOf` dropped from the merge list in `dryRunSet` → `whole run/…`, for the right-to-left set alone;
 *   · a throw after the move answered without what `began` holds (`blank()` alone) → `every read/switch`;
 *   · the same throw not caught where a variant had left → `every read/named`;
 *   · a stopped set's kept-out line not printed → `every read/named`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, rtlSets, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { COMPONENT_RENAMES, type ComponentRename } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { isRtlNode } from './src/canvas-furniture';
import { applyComponentPlan } from './src/write-components';
import { recordMade } from './src/made-properties';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { previewUpdate, type UpdateTarget } from './src/update-plan';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

const LTR = 'textarea', RTL = 'rtl/textarea', SETS = [LTR, RTL] as const;
const LEDGER: readonly ComponentRename[] = [...COMPONENT_RENAMES, { def: LTR, kind: 'merge', axis: 'width', into: 'wide', issue: 1 }, { def: LTR, kind: 'keep', property: 'resize handle', value: true, issue: 1 }];
type PlanNode = AnatomyPlan['root'];
type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children as PlanNode[]).flatMap(nodesOf)];
const def = componentDefs.find((d) => d.id === LTR)!, fp = def.figmaProperties!;
const withGrip = (on: boolean): ComponentDef => ({ ...def, figmaProperties: { ...fp, booleans: { ...fp.booleans, resize: { ...(fp.booleans!.resize as object), default: on } } } } as ComponentDef);
const now = withGrip(false), was = withGrip(true);
const project = (d: ComponentDef, set: string): AnatomyPlan[] => ((set === LTR ? figmaAnatomySet(d, { swapTarget: SWAP_TARGET }) : rtlSets([LTR], componentDefs.map((x) => (x.id === LTR ? d : x)), { swapTarget: SWAP_TARGET }).find((s) => s.name === set)!.plans) as AnatomyPlan[]).slice(0, 2);
const TODAY = Object.fromEntries(SETS.map((s) => [s, project(now, s)])), NAMES = Object.fromEntries(SETS.map((s) => [s, TODAY[s]!.map(planComponentName)]));
const OLD = Object.fromEntries(SETS.map((s) => [s, ['wide', 'narrow'].flatMap((width) => project(was, s).map((p) => ({ ...p, coord: { width, ...p.coord }, gridAxisOrder: ['width', ...(p.gridAxisOrder ?? [])] }) as unknown as AnatomyPlan))]));

const RED = { type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true };
const isRed = (m: Any): boolean => JSON.stringify(m.fills).includes('"r":0.8');

const world = async () => {
  const page: Any = { id: 'PAGE:1', name: 'Components', type: 'PAGE', children: [], findAllWithCriteria: () => [], findOne(f: (n: Any) => boolean) { return this.children.find(f) ?? null; },
    appendChild(c: Any) { const from = c.parent?.children as Any[] | undefined, i = from?.indexOf(c) ?? -1; if (i >= 0) from!.splice(i, 1); this.children.push(c); c.parent = this; } };
  const roots = SETS.flatMap((s) => [...TODAY[s]!, ...OLD[s]!]).map((p) => p.root);
  const shim = makeShim({
    vars: [...new Set([...roots.flatMap((r) => [...planBoundVars(r), ...planPaintVars(r)]), 'space/0'])], styles: [...new Set(roots.flatMap(planTextStyles))], effects: [...new Set(roots.flatMap(planEffectStyles))],
    comps: [...new Set([SWAP_TARGET, ...roots.flatMap(nodesOf).flatMap((n) => [n.nestTarget, n.swapTarget, ...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value)])])].filter((c): c is string => !!c),
    page: page as Page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as Any;
  const host: Any = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.join() === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } };
  const setOf = (s: string): Any => page.children.find((n: Node) => n.type === 'COMPONENT_SET' && n.name === s);
  const sides: Record<string, Any> = {};
  for (const s of SETS) {
    const r = await applyComponentPlan(OLD[s]!, shim), miss = r.misses.find((m) => !/\.nestOverrides -> /.test(m));   // the nested sets are bare here
    if (miss) throw new Error(`premise: ${miss}`);
    const set = setOf(s);
    set.parent = page;
    recordMade(set, OLD[s]!, []);
    const key = Object.keys(set.componentPropertyDefinitions).find((k) => k.split('#')[0] === 'resize handle')!;
    // A placed copy: its own value for the handle where it has one, else its set's. Swapped, it keeps its own.
    const place = (main: Any, name: string): Any => {
      let own: Record<string, unknown> = {};
      const i: Any = { id: `I:${s}:${name}`, name, type: 'INSTANCE', parent: { type: 'PAGE', name: 'Screens' }, main, width: 320, height: 40, swapComponent(c: Any) { this.main = c; copies.set(c, [...(copies.get(c) ?? []), i]); },
        get componentProperties() { return { [key]: { type: 'BOOLEAN', value: own[key] ?? set.componentPropertyDefinitions[key].defaultValue } }; }, setProperties(v: object) { own = { ...own, ...v }; } };
      copies.set(main, [...(copies.get(main) ?? []), i]);
      return i;
    };
    const copies = new Map<Any, Any[]>();
    const at = (width: string, i: number): Any => set.children.find((m: Any) => m.name === planComponentName(OLD[s]!.find((p) => (p.coord as Any).width === width && planComponentName(p).endsWith(NAMES[s]![i]!))!));
    const [wide, wide2, red, plain] = [at('wide', 0), at('wide', 1), at('narrow', 0), at('narrow', 1)];
    for (const m of [wide, wide2, red, plain]) m.getInstancesAsync = async () => (copies.get(m) ?? []).filter((x) => x.main === m);
    red.fills = [{ ...RED }];
    sides[s] = { set, key, wide, wide2, red, plain, redName: red.name, copies: [place(red, 'on the red one'), place(plain, 'on the plain one'), place(wide, 'on a wide one')] };
  }
  /** From here on, the `n`th of the host's async reads that `when` says yes to throws. */
  const failRead = (n: number, when: () => boolean): { at: string } => {
    const hit = { at: '' };
    let k = 0;
    const failing = (name: string, real: (...a: unknown[]) => unknown) => async (...a: unknown[]): Promise<unknown> => {
      if (!hit.at && when() && ++k === n) { hit.at = name; throw new Error(`in ${name}: refused`); }
      return real(...a);
    };
    const over = (o: Any): Any => new Proxy({}, { has: (_, p) => p in o, get: (_, p) => {
      if (p === 'variables') return over(o[p]);
      return typeof o[p] === 'function' && /Async$/.test(String(p)) ? failing(String(p), (...a) => o[p].apply(o, a)) : o[p];
    } });
    file.host = over(host); file.api = over(shim);
    const each = (x: Any): void => {
      for (const p of ['getMainComponentAsync', 'getInstancesAsync', 'setTextStyleIdAsync', 'setEffectStyleIdAsync', 'setReactionsAsync']) if (typeof x[p] === 'function') { const real = x[p]; Object.defineProperty(x, p, { configurable: true, value: failing(p, (...a) => real.apply(x, a)) }); }
      (x.children ?? []).forEach(each);
    };
    for (const s of SETS) each(sides[s].set);
    return hit;
  };
  const file = { host, api: shim };
  const targets: UpdateTarget[] = SETS.map((def) => ({ def, plans: TODAY[def]! }));
  const update = async (stop?: () => boolean) => {
    const pre = await previewUpdate(host as ApplyHost, targets, undefined, LEDGER);
    const res = await applyUpdate(file.host as ApplyHost, file.api, targets, previewHashOf(pre), { ledger: LEDGER, handEdits: 'keep', ...(stop ? { stop } : {}) });
    return { pre, res, ...applyVerdict(res) };
  };
  const grip = (i: Any): unknown => i.componentProperties[sides[LTR].copies.includes(i) ? sides[LTR].key : sides[RTL].key].value;
  return { page, sides, update, failRead, grip, out: (s: string): boolean => page.children.includes(sides[s].red) };
};
type World = Awaited<ReturnType<typeof world>>;
const outName = (w: World, s: string): string => `${s} ${w.sides[s].redName} (edited)`;
const MOVED = 'moved out of the set and kept';
/** Everything a set should be once its update is through, or what is wrong with it. */
const wrong = (w: World, s: string): string[] => {
  const { set, red, plain, wide, wide2, copies } = w.sides[s];
  return [
    ...(w.out(s) && !red.removed && isRed(red) && red.name === outName(w, s) ? [] : [`the red one: ${red.name}, ${red.removed ? 'removed' : w.out(s) ? 'out' : 'in the set'}`]),
    ...(plain.removed === true ? [] : ['the plain one did not merge']),
    ...(set.children.length === 2 && set.children.map((m: Any) => m.name).sort().join() === [...NAMES[s]!].sort().join() ? [] : [`the set: ${set.children.map((m: Any) => m.name).join(' | ')}`]),
    ...(copies[0].main === red && copies[1].main === wide2 && copies[2].main === wide ? [] : [`the copies: ${copies.map((c: Any) => c.main.name).join(' | ')}`]),
    ...(set.componentPropertyDefinitions[w.sides[s].key].defaultValue === false && copies.slice(1).every((c: Any) => w.grip(c) === true) ? [] : [`handles: ${copies.map(w.grip).join()}`]),
  ];
};

console.log('a merged variant edited by hand, in both directions, with a switch kept (#5896, #6529, #5577)');
{
  const w = await world();
  const r = await w.update();
  for (const s of SETS) {
    const p = r.pre.sets.find((x) => x.set === s);
    ok(p?.counts.handEdited === 1 && p.merges?.length === 2 && p.merges.filter((m) => m.own).map((m) => m.member).join() === w.sides[s].redName, `#5896 whole run/check: ${s}: both narrow variants merge, and the red one alone is named as edited (${JSON.stringify([p?.counts.handEdited, p?.merges])})`);
    ok(!wrong(w, s).length, `#5896 whole run/kept: ${s}: the red one leaves the set with its copy, the plain one merges, and the copies keep their handle (${wrong(w, s).join('; ') || 'as it should be'})`);
    ok(r.lines.some((l) => l.startsWith(`${s}: `) && l.includes(MOVED) && l.includes(`"${outName(w, s)}"`)) && r.lines.some((l) => l.startsWith(`${s}: `) && /placed instances? keeps? "resize handle" on/.test(l)), `#5896 whole run/said: ${s}: the result names the one that left and says which copies kept the handle (${r.lines.filter((l) => l.startsWith(`${s}: `)).join(' | ')})`);
  }
  ok(SETS.every((s) => !isRtlNode(w.sides[s].red)) && isRtlNode(w.sides[RTL].set), '#5896 whole run/its own: a kept variant is no right-to-left set, so nothing places it in the block under the header again');
  const again = await w.update();
  ok(again.headline === '✓ already up to date' && again.pre.sets.every((p) => !p.merges?.length && !p.counts.handEdited) && SETS.every((s) => !wrong(w, s).length), `#5896 whole run/again: a second check finds nothing to do, and neither kept variant is touched (${again.headline})`);
}

console.log('\nStop pressed after the first set');
{
  const w = await world();
  let asked = 0;
  const r = await w.update(() => w.out(LTR) && ++asked > 0);
  ok(!!r.res.halted && !wrong(w, LTR).length && w.sides[RTL].set.children.length === 4 && isRed(w.sides[RTL].red) && w.sides[RTL].copies.every((c: Any) => w.grip(c) === true),
    `#5896 stopped/between: the first set is finished and the right-to-left one is as it was (${r.headline}; ${wrong(w, LTR).join('; ') || 'finished'}; ${w.sides[RTL].set.children.length})`);
  const next = await w.update();
  ok(SETS.every((s) => !wrong(w, s).length), `#5896 stopped/next run: it finishes the right-to-left set the same way and leaves the first one's kept variant alone (${next.headline}; ${SETS.flatMap((s) => wrong(w, s)).join('; ') || 'both as they should be'})`);
}

console.log('\nEvery read after a variant has left its set, failed in turn');
for (const s of SETS) {
  const at = new Set<string>(), unnamed: string[] = [], unsaid: string[] = [], lost: string[] = [], stuck: string[] = [];
  let reads = 0, moved = 0, switched = 0;
  for (let k = 1; k <= 400; k++) {
    const w = await world();
    const hit = w.failRead(k, () => w.out(s));
    const r = await w.update();
    if (!hit.at) break;
    reads++; at.add(hit.at);
    const row = `read ${k}, ${hit.at}`, { set, key, red, copies } = w.sides[s], said = (t: RegExp): boolean => r.lines.some((l) => l.startsWith(`${s}: `) && t.test(l));
    if (!r.lines.some((l) => l.includes(MOVED) && l.includes(`"${outName(w, s)}"`))) unnamed.push(`${row}: ${r.lines.join(' | ').slice(0, 300)}`);
    if (r.res.outcomes.some((o) => o.stopped)) moved++;
    // Once the handle is off by default, a copy that kept it has to be told of now: no later run can.
    if (set.componentPropertyDefinitions[key].defaultValue === false) { switched++; if (!said(/placed instances? keeps? "resize handle" on/)) unsaid.push(`${row}: ${r.lines.join(' | ').slice(0, 300)}`); }
    for (const x of SETS) if (w.sides[x].red.removed || !isRed(w.sides[x].red) || w.sides[x].copies[0].main !== w.sides[x].red || w.sides[x].copies.slice(1).some((c: Any) => w.grip(c) !== true)) lost.push(`${row}: ${x}`);
    if (red.removed || copies[0].main !== red) continue;
    const next = await w.update();
    const bad = SETS.flatMap((x) => wrong(w, x));
    if (bad.length) stuck.push(`${row}: ${next.headline}; ${bad.join('; ')}`);
  }
  ok(reads >= 4 && moved >= 1 && !unnamed.length, `#5896 every read/named: ${s}: with each of ${reads} reads failed in turn (${[...at].join(', ')}; ${moved} stopped the set), the result names the variant that left (${unnamed.length} silent: ${unnamed[0] ?? 'none'})`);
  ok(switched >= 1 && !unsaid.length, `#5896 every read/switch: ${s}: and in each of the ${switched} where the handle had gone off by default, says which copies kept it (${unsaid.length} silent: ${unsaid[0] ?? 'none'})`);
  ok(!lost.length, `#5896 every read/lost: ${s}: no red variant is removed, none loses its copy, and every other copy still shows its handle, in either set (${lost[0] ?? 'none lost'})`);
  ok(!stuck.length, `#5896 every read/next run: ${s}: the next run finishes both sets, and leaves the variant that left alone (${stuck.length}: ${stuck[0] ?? 'none stuck'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
