/**
 * A SET SWITCHES A PART OF A COMPONENT IT NESTS (#4421): Steps' last step has its line off.
 *
 *   npx tsx apps/plugin/test-nested-switch.ts
 *
 * StepItem and Steps are built by the real executor in the component shim, so each step holds StepItem's own live
 * `connector` property. "Before" is Steps as it was drawn up to revision 103: no line switched, the numbers written as
 * `nestTexts`. The update is the real dry run and apply.
 *
 * INDEPENDENCE (docs/34): what each step should show is typed here and read off the shim's nodes. A PLACED COPY IS A MODEL
 * (`place`): the shim gives an instance no layers, so each of a copy's steps is one here, named `I<copy>;<layer>` as Figma
 * names it, reading its own value or else the set's, live. `placed/premise` shows it follows the set where nothing is
 * kept. That a real file reads and takes the same is a live step, not this suite's.
 *
 * Mutations this fails by name:
 *   · `nestOverridesOf` not emitting booleans → `new/last line off`;
 *   · `!kept` dropped from the overrides' write → `set/turned back on`;
 *   · Steps' numbers back on `nestTexts` → `set/typed number`;
 *   · `keepShown` not called after the switch moves → `placed/untouched`;
 *   · an `await` between the set's write and the copies' → `stopped/every pause`;
 *   · `drawn` not asked → `placed/panel`;
 *   · the misses not passed on → `placed/refused`;
 *   · a copy that can't be read skipped with no word → `placed/unread`;
 *   · its switch read through `valueOf`, which swallows the error → `placed/unread switch`;
 *   · a miss naming the step and not the copy → `placed/refused`, `placed/unread`;
 *   · the copies not put in order → `placed/follows`;
 *   · a stopped set's misses not printed → `stopped/refused`, `stopped/list refused`; its kept lines not printed → `stopped/refused`;
 *   · `if (changed()) break;` dropped after the copies are read → `set/typed while read`;
 *   · an unread copy named though its set never moved → `set/typed while read`;
 *   · a write taken as kept because it didn't throw → `placed/dropped`; the count covering only the last variant → `placed/count`;
 *   · the log given only what the line shows → `placed/all logged`;
 *   · the set's own switch read with no `try` after its write → `placed/set unread`;
 *   · the layer not looked for again at its place → `placed/new layers`; copies with rows of their own not counted → `placed/count all`;
 *   · a throw after the set's pass leaving out what became of the copies → `failed/every read`; that set given as built,
 *     not stopped → `failed/not recorded`.
 */
import { makeShim, type Node, type Page } from './component-shim';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate } from './src/update-plan';
import { applyUpdate, applyVerdict, ledgerAfter, previewHashOf, updateLog, type ApplyHost } from './src/update-apply';
import { DOC_PANEL_KEY } from './src/doc-panel';

let failed = 0;
let executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const defOf = (id: string): ComponentDef => componentDefs.find((d) => d.id === id)!;
const project = (d: ComponentDef): AnatomyPlan[] => figmaAnatomySet(d, { swapTarget: SWAP_TARGET });
type PlanNode = { name: string; swapTarget?: string; nestTarget?: string; nestTexts?: Record<string, string>; nestOverrides?: { type: string; value: unknown }[]; children?: PlanNode[] };
const nodesOf = (n: PlanNode): PlanNode[] => [n, ...(n.children ?? []).flatMap(nodesOf)];

const ITEM = project(defOf('step-item')), NOW = project(defOf('steps'));
/** Steps as revision 103 planned it: each number a `nestTexts`, and no switch. */
const BEFORE = NOW.map((p) => {
  const back = (n: PlanNode): PlanNode => {
    const { nestOverrides, ...rest } = n;
    const number = nestOverrides?.find((o) => o.type === 'TEXT')?.value;
    return { ...rest, ...(number !== undefined ? { nestTexts: { number: String(number) } } : {}), children: (n.children ?? []).map(back) };
  };
  return { ...p, root: back(p.root as unknown as PlanNode) } as unknown as AnatomyPlan;
});
/** A later brand change that rewrites every Steps variant: a wider gap between the steps. */
const LATER = project({ ...defOf('steps'), tokens: { ...defOf('steps').tokens, 'size.medium.gap': 'space.200', 'size.small.gap': 'space.200' } });

type Kid = Node & { children?: Kid[] };
type Props = Record<string, { type: string; value: unknown }>;
const STEPS = ['step1', 'step2', 'step3'] as const;
const under = (n: Kid, name: string): Kid | undefined => (n.children ?? []).map((c) => (c.name === name ? c : under(c, name))).find(Boolean);
const keyOf = (n: Kid, prop: string): string => Object.keys(n.componentProperties as Props).find((k) => k.split('#')[0] === prop)!;
const read = (n: Kid, prop: string): unknown => (n.componentProperties as Props)[keyOf(n, prop)]?.value;
const put = (n: Kid, prop: string, v: unknown): void => (n.setProperties as (p: object) => void)({ [keyOf(n, prop)]: v });

const world = async (plans: AnatomyPlan[]) => {
  const page: Page = { children: [] };
  const all = [...ITEM, ...plans, ...NOW, ...LATER];
  const nodes = all.flatMap((p) => nodesOf(p.root as unknown as PlanNode));
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, ...nodes.flatMap((n) => [n.swapTarget, n.nestTarget])])].filter((c): c is string => !!c && c !== 'step-item'),
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  await applyComponentPlan(ITEM, api);
  const built = await applyComponentPlan(plans, api);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  const members = (): Kid[] => (page.children.find((n) => n.type === 'COMPONENT_SET' && n.name === 'steps') as Kid).children!;
  const lines = (m: Kid): string => STEPS.map((s) => (read(under(m, s)!, 'connector') ? 'on' : 'off')).join();
  const numbers = (m: Kid): string => STEPS.map((s) => String(read(under(m, s)!, 'number'))).join();
  let placed = 0;
  /** A placed copy of `m`. `inside` is the instance it sits in, if any; `within` its parent layer. */
  const place = (m: Kid, o: { parent?: unknown; follows?: Kid; refuse?: true; drop?: true } = {}) => {
    const id = o.follows ? `I9:9;${String(o.follows.id)}` : `8:${++placed}`;
    const inst = { id, name: `Checkout ${placed}`, type: 'INSTANCE', parent: o.parent ?? { type: 'PAGE', name: 'Page' } } as unknown as Kid;
    const slot = { id: `I${id.replace(/^I/, '')};slot`, name: 'items', type: 'SLOT', parent: inst } as unknown as Kid;
    const own = new Map<string, Record<string, unknown>>();
    slot.children = STEPS.map((s) => {
      const main = (): Kid => (o.follows ? under(o.follows, s)! : under(m, s)!);
      const mine: Record<string, unknown> = {};
      own.set(s, mine);
      return {
        id: `I${id.replace(/^I/, '')};${String(under(m, s)!.id)}`, name: s, type: 'INSTANCE', parent: slot,
        get componentProperties() { return Object.fromEntries(Object.entries(main().componentProperties as Props).map(([k, p]) => [k, { type: p.type, value: k in mine ? mine[k] : p.value }])); },
        setProperties: (p: Record<string, unknown>) => { if (o.refuse) throw new Error('in setProperties: refused'); if (!o.drop) Object.assign(mine, p); },
      } as unknown as Kid;
    });
    inst.children = [slot];
    const h = m as unknown as { copies?: Kid[]; getInstancesAsync?: () => Promise<Kid[]> };
    (h.copies ??= []).push(inst);
    h.getInstancesAsync = async () => h.copies!;
    return Object.assign(inst, { own });
  };
  let port = api, file = host;
  const update = async (next: AnatomyPlan[], o: { yieldTo?: () => Promise<void>; handEdits?: 'overwrite' } = {}) => {
    const targets = [{ def: 'steps', plans: next }];
    const pre = await previewUpdate(file, targets);
    const res = await applyUpdate(file, port, targets, previewHashOf(pre), { ...(o.handEdits ? { choices: { handEdits: o.handEdits } } : {}), ...(o.yieldTo ? { yieldTo: o.yieldTo, chunk: 1 } : {}) });
    return { pre: pre.sets[0]!, res, said: applyVerdict(res).lines };
  };
  /** From here on the next call of one of Figma's own async reads throws, if `when` says so. */
  const failRead = (when: () => boolean): { at: string } => {
    const hit = { at: '' };
    const failing = (k: string, real: (...a: unknown[]) => unknown) => async (...a: unknown[]): Promise<unknown> => {
      if (!hit.at && when()) { hit.at = k; throw new Error(`in ${k}: refused`); }
      return real(...a);
    };
    const over = <T extends object>(o: T): T => new Proxy({}, {
      has: (_, k) => k in o,
      get: (_, k) => {
        const real = (o as Record<string | symbol, unknown>)[k];
        if (k === 'variables') return over(real as object);
        return typeof real === 'function' && /Async$/.test(String(k)) ? failing(String(k), (...a) => real.apply(o, a)) : real;
      },
    }) as T;
    [port, file] = [over(api), over(host)];
    const each = (n: Kid): void => {
      const x = n as unknown as Record<string, unknown>;
      for (const k of ['getMainComponentAsync', 'getInstancesAsync', 'setTextStyleIdAsync', 'setEffectStyleIdAsync', 'setReactionsAsync']) {
        const real = x[k];
        if (typeof real === 'function') Object.defineProperty(n, k, { configurable: true, value: failing(k, (...a) => real.apply(n, a)) });
      }
      (n.children ?? []).forEach(each);
    };
    members().forEach(each);
    return hit;
  };
  return { members, lines, numbers, place, update, failRead, misses: built.misses };
};
const every = (xs: string[], want: string): boolean => xs.length === 4 && xs.every((x) => x === want);
const KEPT = (n: number): string => `steps: ${n} placed ${n === 1 ? 'instance keeps' : 'instances keep'} "step3 connector" on. New ones start with it off.`;

console.log('a set switches a part of a component it nests (#4421)');

/** Make a copy's last step refuse to say what its switches are; the return value undoes it. */
const shutSwitch = (c: Kid): (() => void) => {
  const s = under(c, 'step3')!, was = Object.getOwnPropertyDescriptor(s, 'componentProperties')!;
  Object.defineProperty(s, 'componentProperties', { configurable: true, get: () => { throw new Error('in get_componentProperties: not loaded'); } });
  return () => { Object.defineProperty(s, 'componentProperties', was); };
};

/* ── new, and an older file ─────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(NOW);
  ok(every(w.members().map(w.lines), 'on,on,off') && !w.misses.some((m) => /nestOverrides/.test(m)), `#4421 new/last line off: on all 4 variants the last step's line is off and the two before it are on (${w.members().map(w.lines).join(' | ')}; ${w.misses.filter((m) => /nestOverrides/.test(m))[0] ?? 'no miss'})`);
  ok(every(w.members().map(w.numbers), '1,2,3'), `new/numbers: the steps still read 1, 2, 3 (${w.members().map(w.numbers).join(' | ')})`);

  const old = await world(BEFORE);
  const ids = (): string => JSON.stringify(old.members().map((m) => [m.id, ...STEPS.map((s) => under(m, s)!.id)]));
  const before = ids();
  ok(every(old.members().map(old.lines), 'on,on,on') && every(old.members().map(old.numbers), '1,2,3'), 'older/premise: Steps as built up to revision 103 shows a line on every step');
  const r = await old.update(NOW);
  ok(applyVerdict(r.res).ok && every(old.members().map(old.lines), 'on,on,off') && every(old.members().map(old.numbers), '1,2,3') && ids() === before,
    `#4421 older/updated in place: the last line goes off on all 4 variants, the numbers stay, and every layer keeps its id (${old.members().map(old.lines).join(' | ')}; ${r.said.join(' | ').slice(0, 200)})`);
  const again = await old.update(NOW);
  ok(again.pre.counts.current === 4 && again.pre.handEdits.length === 0, `older/second run: all 4 read current, with no hand edit (${JSON.stringify(again.pre.counts)})`);
}

/* ── changed by hand in the set ─────────────────────────────────────────────────────────────────────────── */
{
  // Variant 1's last step turned off before the update, as the docs asked; variant 2's number typed over.
  const w = await world(BEFORE);
  const [off, typed] = w.members();
  put(under(off, 'step3')!, 'connector', false);
  put(under(typed, 'step3')!, 'number', '5');
  const r = await w.update(NOW);
  ok(w.lines(off) === 'on,on,off', `set/already off: a last line somebody turned off stays off (${w.lines(off)})`);
  ok(w.numbers(typed) === '1,2,5' && r.pre.handEdits.some((h) => h.member === typed.name && /step3$/.test(h.path)),
    `#4421 set/typed number: a number somebody typed on the last step is kept, and the check names it (${w.numbers(typed)}; ${JSON.stringify(r.pre.handEdits).slice(0, 160)})`);

  // On an updated set, a line turned back on, then a brand change that rewrites every variant.
  const v = await world(NOW);
  const m = v.members()[0];
  put(under(m, 'step3')!, 'connector', true);
  put(under(m, 'step1')!, 'connector', false);
  const k = await v.update(LATER);
  ok(k.pre.counts.update === 3 && k.pre.counts.handEdited === 1 && v.lines(m) === 'off,on,on' && v.members().slice(1).every((x) => v.lines(x) === 'on,on,off'),
    `#4421 set/turned back on: a last line turned on and a first line turned off by hand are both kept by the next update (${JSON.stringify(k.pre.counts)}; ${v.members().map(v.lines).join(' | ')})`);
  ok(['step1', 'step3'].every((s) => k.pre.handEdits.some((h) => h.member === m.name && h.path.endsWith(s))) && k.said.some((l) => /hand edit/.test(l)),
    `set/named: the check names both steps and the result says they were kept (${k.said.join(' | ').slice(0, 200)})`);
  // Somebody types on the set's last step while its placed copies are being read: the variant is theirs, and is left whole.
  const t = await world(BEFORE);
  const mid = t.members()[2];
  const [seen, unseen] = [t.place(mid), t.place(mid)];
  const again = shutSwitch(unseen);
  const h = mid as unknown as { getInstancesAsync: () => Promise<Kid[]> }, list = h.getInstancesAsync;
  h.getInstancesAsync = async () => { put(under(mid, 'step3')!, 'number', '7'); return list(); };
  const e = await t.update(NOW);
  again();
  ok(t.numbers(mid) === '1,2,7' && [mid, seen, unseen].every((c) => t.lines(c) === 'on,on,on') && e.said.some((l) => /changed while Update file was running/.test(l) && l.includes(String(mid.name))) && !e.said.some((l) => /could not be kept/.test(l)),
    `#4421 set/typed while read: a number typed on the set while its copies are read is kept, the variant is named, and no copy is said to have lost its line (${t.numbers(mid)}; ${t.lines(mid)}; ${e.said.join(' | ').slice(0, 300)})`);

  await v.update(NOW, { handEdits: 'overwrite' });
  ok(v.lines(m).endsWith('on,off'), `set/overwrite: Overwrite puts the last line back off (${v.lines(m)})`);
}

/* ── placed copies ──────────────────────────────────────────────────────────────────────────────────────── */
{
  const w = await world(BEFORE);
  const m = w.members()[0];
  const panel = { type: 'FRAME', name: 'Usage', id: '7:1', getSharedPluginData: (_: string, k: string) => (k === DOC_PANEL_KEY ? JSON.stringify({ v: 1, def: 'steps', set: 'x', state: 'live', id: '7:1' }) : '') };
  const [untouched, off, inPanel] = [w.place(m), w.place(m), w.place(m, { parent: panel })];
  // The same layer seen in a placed instance of a designer's component that holds `untouched`. Listed before it here, so
  // only the order they are written in puts the one it follows ahead.
  const follower = w.place(m, { follows: untouched, parent: { type: 'INSTANCE', name: 'page', parent: null } });
  const listed = (m as unknown as { copies: Kid[] }).copies;
  listed.unshift(listed.splice(listed.indexOf(follower), 1)[0]);
  // A copy whose slot somebody filled again: its steps are its own, with ids that name no layer of the set.
  const refilled = w.place(w.members()[1]);
  for (const s of under(refilled, 'items')!.children!) (s as { id: string }).id = `99:${String(s.name)}`;
  put(under(off, 'step3')!, 'connector', false);
  ok(w.lines(untouched) === 'on,on,on' && w.lines(off) === 'on,on,off', 'placed/before: one copy shows its last line, one has it turned off by hand');
  const r = await w.update(NOW);
  ok(w.lines(m) === 'on,on,off' && w.lines(inPanel) === 'on,on,off', `#4421 placed/panel: a copy in a panel Prism3 draws follows the set (${w.lines(inPanel)})`);
  ok(w.lines(untouched) === 'on,on,on', `#4421 placed/untouched: a placed Steps keeps the last line it showed (${w.lines(untouched)})`);
  ok(w.lines(off) === 'on,on,off' && Object.keys(off.own.get('step3')!).length === 1, `#4421 placed/turned off by hand: stays off (${w.lines(off)})`);
  ok(w.lines(follower) === 'on,on,on' && Object.keys(follower.own.get('step3')!).length === 0, `placed/follows: one inside another placed instance keeps its line through the copy it follows, with nothing written on it (${w.lines(follower)})`);
  ok(Object.keys(refilled.own.get('step3')!).length === 0, 'placed/refilled: a copy whose slot was filled again is left alone');
  ok(r.said.includes(KEPT(2)), `#4421 placed/line: the result says how many kept it (${r.said.join(' | ').slice(0, 300)})`);
  const again = await w.update(LATER);
  ok(w.lines(untouched) === 'on,on,on' && w.lines(off) === 'on,on,off' && !again.said.some((l) => /placed instance/.test(l)), `placed/second run: a later update leaves both as they are and has nothing to say about them (${w.lines(untouched)}; ${w.lines(off)})`);

  // #6900: a copy in somebody's own component, and one placed from that. Writing the first gives the second new layers, so the ones
  // read before are gone. And a copy whose rows are its own, all on.
  for (const how of ['removed', 'unread'] as const) {
    const f = await world(BEFORE), v = f.members()[0];
    const held = f.place(v), from = f.place(v, { follows: held, parent: { type: 'INSTANCE', name: 'page', parent: null } }), rows = f.place(v);
    const slot = under(from, 'items')!, first = under(held, 'step3')! as unknown as { setProperties: (p: object) => void }, write = first.setProperties;
    first.setProperties = (p) => {
      write(p);
      slot.children = slot.children!.map((old, i) => {
        const next = Object.create(Object.getPrototypeOf(old), { ...Object.getOwnPropertyDescriptors(old), id: { value: `99:${i}`, enumerable: true } }) as Kid;
        if (how === 'removed') Object.defineProperty(old, 'removed', { value: true });
        Object.defineProperty(old, 'componentProperties', { configurable: true, get: () => { throw new Error('in get_componentProperties: The node does not exist'); } });
        return next;
      });
    };
    for (const x of under(rows, 'items')!.children!) { (x as { id: string }).id = `98:${String(x.name)}`; put(x, 'connector', true); }
    const u = await f.update(NOW);
    ok(f.lines(from) === 'on,on,on' && !u.said.some((l) => /could not be kept/.test(l)), `#6900 placed/new layers (${how}): a copy whose layers Figma replaced in the run, its line still on, isn't said to have lost it (${f.lines(from)}; ${u.said.join(' | ').slice(0, 260)})`);
    ok(u.said.includes(KEPT(3)) && f.lines(rows) === 'on,on,on', `#6900 placed/count all: the count holds each copy that shows its line, one with rows of its own too (${u.said.join(' | ').slice(0, 160)})`);
  }

  const n = await world(BEFORE);
  const no = n.place(n.members()[0], { refuse: true }), yes = n.place(n.members()[0]);
  const s = await n.update(NOW);
  ok(n.lines(no) === 'on,on,off' && n.lines(yes) === 'on,on,on' && !applyVerdict(s.res).ok && s.said.some((l) => l.includes('steps instance "Checkout 1": step3 connector could not be kept on')),
    `#4421 placed/refused: a copy Figma won't write is named in the result by its own name, and the next copy is still kept (${s.said.join(' | ').slice(0, 300)})`);

  // One deleted before it is read has nothing to keep; one that can't be read for another reason is named.
  const u = await world(BEFORE);
  const [gone, shut, open] = [u.place(u.members()[0]), u.place(u.members()[0]), u.place(u.members()[0])];
  for (const c of [gone, shut]) Object.defineProperty(c, 'children', { get: () => { throw new Error('in get_children: not loaded'); } });
  Object.defineProperty(gone, 'removed', { value: true });
  const t = await u.update(NOW);
  ok(u.lines(open) === 'on,on,on' && !applyVerdict(t.res).ok && t.said.some((l) => /1 field still differs/.test(l) && l.includes('steps instance "Checkout 2": step3 connector could not be kept on (Error: in get_children: not loaded)')),
    `#4421 placed/unread: a copy that can't be read is named, one deleted isn't, and the next is kept (${t.said.join(' | ').slice(0, 300)})`);

  // The copy opens but its step's switch won't read. One in a panel Prism3 draws has nothing to keep, read or not.
  const x = await world(BEFORE);
  const [blind, next, drawn] = [x.place(x.members()[0]), x.place(x.members()[0]), x.place(x.members()[0], { parent: panel })];
  const back = [blind, drawn].map(shutSwitch);
  const y = await x.update(NOW);
  back.forEach((b) => b());
  ok(x.lines(blind) === 'on,on,off' && x.lines(next) === 'on,on,on' && !applyVerdict(y.res).ok && y.said.some((l) => /1 field still differs/.test(l) && l.includes('steps instance "Checkout 1": step3 connector could not be kept on (Error: in get_componentProperties: not loaded)')) && y.said.includes(KEPT(1)),
    `#4421 placed/unread switch: a copy whose switch can't be read is named, and the next is kept (${y.said.join(' | ').slice(0, 300)})`);

  // Figma takes the write and drops it, with no error: not kept, whatever the call said.
  const d = await world(BEFORE);
  const [dropped, took] = [d.place(d.members()[0], { drop: true }), d.place(d.members()[0])];
  const e = await d.update(NOW);
  ok(d.lines(dropped) === 'on,on,off' && d.lines(took) === 'on,on,on' && !applyVerdict(e.res).ok && e.said.includes(KEPT(1)) && e.said.some((l) => l.includes('steps instance "Checkout 1": step3 connector could not be kept on')),
    `#4421 placed/dropped: a write Figma drops without an error is named, not counted as kept (${e.said.join(' | ').slice(0, 300)})`);

  // The count is the whole set's, not one variant's.
  const c = await world(BEFORE);
  const both = c.members().flatMap((v) => [c.place(v), c.place(v)]);
  const f = await c.update(NOW);
  ok(both.length === 8 && both.every((x) => c.lines(x) === 'on,on,on') && f.said.includes(KEPT(8)),
    `#4421 placed/count: two copies on each of 4 variants are counted as 8, on one line (${f.said.join(' | ').slice(0, 300)})`);

  // Six refused: the line shows three, and the log every one.
  const six = await world(BEFORE);
  for (let k = 0; k < 6; k++) six.place(six.members()[0], { refuse: true });
  const h = await six.update(NOW);
  const logged = updateLog(h.res).find((x) => x.set === 'steps')?.notKept ?? [];
  const NOT = (k: number): string => `steps instance "Checkout ${k}": step3 connector could not be kept on (Error: in setProperties: refused)`;
  ok(JSON.stringify(logged) === JSON.stringify([1, 2, 3, 4, 5, 6].map(NOT)) && h.said.some((l) => l.includes('6 fields still differ') && l.includes(NOT(3)) && !l.includes(NOT(4)) && l.endsWith('; ….')),
    `#4421 placed/all logged: of six refused copies the line shows three as before, and the log names all six (${logged.length}; ${h.said.find((l) => /still differ/.test(l))?.slice(0, 120)})`);

  // The set's own switch won't read once it is written: whether it moved isn't known, so its copies are kept.
  const q = await world(BEFORE);
  const own = under(q.members()[0], 'step3')!;
  const mine = q.place(q.members()[0]);
  const real = own.setProperties as (p: object) => void;
  let undo = (): void => undefined;
  own.setProperties = (v: object) => {
    real.call(own, v);
    // The copy goes on following the set, whose own reads throw from here.
    const now = { ...(own.componentProperties as Props) };
    const step = under(mine, 'step3')!, its = mine.own.get('step3')!;
    Object.defineProperty(step, 'componentProperties', { configurable: true, get: () => Object.fromEntries(Object.entries(now).map(([k, x]) => [k, { type: x.type, value: k in its ? its[k] : x.value }])) });
    if (keyOf(own, 'connector') in v) undo = shutSwitch({ children: [own] } as unknown as Kid);
  };
  const w4 = await q.update(NOW);
  undo();
  ok(q.lines(q.members()[0]) === 'on,on,off' && q.lines(mine) === 'on,on,on' && !applyVerdict(w4.res).ok,
    `#4421 placed/set unread: the set's own switch can't be read once it is written, and its copy still keeps its line (${q.lines(mine)}; ${w4.said.join(' | ').slice(0, 300)})`);

  const p = await world(BEFORE);
  const free = p.place(p.members()[0]);
  ok((under(p.members()[0], 'step3')!.setProperties as (x: object) => void)({ [keyOf(under(p.members()[0], 'step3')!, 'connector')]: false }) === undefined && p.lines(free) === 'on,on,off',
    'placed/premise: with nothing kept, a copy follows the set\'s switch');
}

/* ── a run stopped part-way, then run again; and a switch changed while it runs ───────────────────────────── */
{
  const lost: string[] = [], mixed = new Set<string>();
  let stops = 0;
  const bad: string[] = [];
  let paused = 0;
  for (let at = 1; at <= 80; at++) {
    const w = await world(BEFORE);
    const copies = w.members().flatMap((m) => [w.place(m), w.place(m)]);
    const byHand = w.place(w.members()[3]);
    put(under(byHand, 'step3')!, 'connector', false);
    put(under(w.members()[2], 'step3')!, 'number', '7');
    const shows = (): string => [...copies.map(w.lines), w.lines(byHand), w.numbers(w.members()[2])].join('|');
    const want = shows();
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    if (n < at) break;
    stops++;
    mixed.add(String(w.members().filter((m) => w.lines(m) === 'on,on,off').length));
    const after = shows();
    await w.update(NOW);
    if (after !== want || shows() !== want) lost.push(`stop ${at}: ${after} then ${shows()}`);
    if (w.members().filter((_, i) => i !== 2).some((m) => w.lines(m) !== 'on,on,off')) lost.push(`stop ${at}: the set after the next run ${w.members().map(w.lines).join(' | ')}`);
  }
  ok(stops >= 4 && mixed.size >= 3 && lost.length === 0,
    `#4421 stopped/every pause: stopped at each of its ${stops} pauses (${[...mixed].join(', ')} of 4 variants changed by then) and run again, every placed copy and the typed number stay as they were and the set is finished (${lost[0] ?? 'none lost'})`);

  for (let at = 1; at <= 80; at++) {
    const w = await world(BEFORE);
    const last = w.members()[3];
    const [mine, other] = [w.place(last), w.place(last)];
    let n = 0;
    await w.update(NOW, { yieldTo: async () => { if (++n === at) put(under(mine, 'step3')!, 'connector', false); } });
    if (n < at) break;
    paused++;
    if (w.lines(mine) !== 'on,on,off' || w.lines(other) !== 'on,on,on') bad.push(`pause ${at}: ${w.lines(mine)}; ${w.lines(other)}`);
  }
  ok(paused >= 4 && !bad.length, `#4421 stopped/switched meanwhile: a placed copy's last line turned off at each of the ${paused} pauses stays off, and the other copy keeps its line (${bad[0] ?? 'none switched back'})`);
}

/* ── a copy Figma refuses, in a run that stops ─────────────────────────────────────────────────────────── */
{
  // Only the run that moved the set can say it: the next one finds the set already switched.
  const NAMED = 'steps instance "Checkout 1": step3 connector could not be kept on (Error: in setProperties: refused)';
  const silent: string[] = [];
  let stops = 0;
  for (let at = 1; at <= 80; at++) {
    const w = await world(BEFORE);
    const m = w.members()[0];
    const no = w.place(m, { refuse: true });
    w.place(m);
    let n = 0;
    const r = await w.update(NOW, { yieldTo: async () => { if (++n >= at) throw new Error('stopped'); } });
    if (n < at) break;
    stops++;
    const moved = w.lines(no) === 'on,on,off';
    const v = applyVerdict(r.res);
    if (!r.said.some((l) => /stopped \(/.test(l)) || moved !== r.said.some((l) => l.includes(NAMED)) || moved !== v.causes.some((c) => c.reasons.some((x) => x.includes(NAMED))) || moved !== r.said.includes(KEPT(1))) silent.push(`stop ${at}: ${w.lines(no)}; ${r.said.join(' | ').slice(0, 300)}`);
    if (!moved) silent.push(`stop ${at}: the variant was not reached`);
  }
  ok(stops >= 4 && !silent.length, `#4421 stopped/refused: at each of ${stops} pauses the stopped run names the copy Figma refused and says what it kept (${silent[0] ?? 'none silent'})`);

  const w = await world(BEFORE);
  const [first, second] = w.members();
  w.place(first, { refuse: true });
  (second as unknown as { getInstancesAsync: () => Promise<Kid[]> }).getInstancesAsync = async () => { throw new Error('in getInstancesAsync: refused'); };
  const r = await w.update(NOW);
  ok(w.lines(second) === 'on,on,on' && r.said.some((l) => /stopped \(.*getInstancesAsync/.test(l)) && r.said.some((l) => l.includes(NAMED)),
    `#4421 stopped/list refused: Figma refusing the next variant's copies stops the run, which still names the one it refused before (${r.said.join(' | ').slice(0, 400)})`);
}

/* ── a read that fails once the set is written ─────────────────────────────────────────────────────────── */
{
  // Every one of Figma's async reads after the first copy is lost, failed in turn: the run may stop there, or go on, and
  // either way names the copy. A throw outside the set's own pass is `failed`, with what was done listed below it.
  const silent: string[] = [], at = new Set<string>();
  let reads = 0, threw = 0, built = 0;
  for (let k = 1; k <= 400; k++) {
    const w = await world(BEFORE);
    const no = w.place(w.members()[0], { refuse: true });
    w.place(w.members()[0]);
    let n = 0;
    const hit = w.failRead(() => w.lines(no) === 'on,on,off' && ++n === k);
    const r = await w.update(NOW);
    if (!hit.at) break;
    reads++;
    at.add(hit.at);
    if (r.res.failed) threw++;
    if (r.res.failed && Object.keys(ledgerAfter(r.res.outcomes, () => ({}) as never)).length) built++;
    if (!r.said.some((l) => l.includes('steps instance "Checkout 1": step3 connector could not be kept on')) || !r.said.includes(KEPT(1)) || updateLog(r.res)[0]?.notKept.length !== 1) silent.push(`read ${k}, ${hit.at}: ${r.said.join(' | ').slice(0, 300)}`);
  }
  ok(reads >= 4 && threw >= 1 && !silent.length, `#4421 failed/every read: with each of the ${reads} reads after the copy was lost failed in turn (${[...at].join(', ')}; ${threw} ended the run), the result names the copy and says what it kept (${silent.length} silent: ${silent[0] ?? 'none'})`);
  ok(threw >= 1 && built === 0, `#4421 failed/not recorded: a set whose checks didn't finish isn't recorded as built (${built} of ${threw})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
if (failed) process.exit(1);
