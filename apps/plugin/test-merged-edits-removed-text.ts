/**
 * A HAND-EDITED VARIANT THAT MERGES, IN A SET THAT LOSES A TEXT PROPERTY IN THE SAME RUN (#5896 with #6660).
 *
 *   npx tsx apps/plugin/test-merged-edits-removed-text.ts
 *
 * Removing the property gives each text its own words back, which is no edit (#6660). A person's edit on a variant that merges away
 * takes that variant out of the set (#5896). Together, no edited variant may leave unnamed, and no untouched one may leave at all.
 *
 * A run is stopped, closed, or edited under, at every point it waits: each pause it takes, and each read of the file.
 *
 * THE FILE: Toast, built by the real executor from today's plans as an earlier Prism3 had it: a `width` option that is gone since,
 * and a `message` text property that is too. One narrow variant is edited by hand and the other isn't. Each has a placed copy.
 *
 * INDEPENDENCE (docs/34): names, counts, words and colors are typed here; what is read is the shim's nodes, the result and the check.
 *
 * Mutations this fails by name:
 *   · `ownWork` always null → `whole run/…`, `stopped/…`, `closed/…`, for Keep and Accept;
 *   · `freedIn` returning `was` → `whole run/…`, for every choice;
 *   · the properties removed before the merges → `whole run/its property`;
 *   · a throw after the move answered without `keptOut` → `refused/the property`; a stopped set's kept-out line not printed → that and `stopped/…`;
 *   · the last `ownIfChanged` dropped → `edited meanwhile/…`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { COMPONENT_RENAMES, type ComponentRename } from '@prism3/engine';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { recordMade } from './src/made-properties';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { causeSink, previewUpdate, type UpdateTarget } from './src/update-plan';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
causeSink.log = () => {};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any
const SAYS = 'Status message', STOP = 'the host stopped', MOVED = 'moved out of the set and kept';
const LEDGER: readonly ComponentRename[] = [...COMPONENT_RENAMES, { def: 'toast', kind: 'merge', axis: 'width', into: 'wide', issue: 1 }, { def: 'toast', kind: 'property', property: 'message', issue: 1 }];
const WITH = figmaAnatomySet(componentDefs.find((d) => d.id === 'toast')!, { swapTarget: SWAP_TARGET });
const NOW = WITH.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  const walk = (n: Any): void => { if (n.propertyRef?.field === 'characters') delete n.propertyRef; n.children.forEach(walk); };
  walk(q.root);
  return q;
});
const OLD = ['wide', 'narrow'].flatMap((width) => WITH.map((p) => ({ ...p, coord: { width, ...p.coord }, gridAxisOrder: ['width', ...(p.gridAxisOrder ?? [])] }) as unknown as AnatomyPlan));
const NAMES = NOW.map(planComponentName);
const T: UpdateTarget = { def: 'toast', plans: NOW };
const RED = { type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true };
const below = (n: Any): Any[] => (n.children ?? []).flatMap((c: Any) => [c, ...(c.type === 'INSTANCE' ? [] : below(c))]);
const message = (m: Any): Any => below(m).find((n) => n.name === 'message');
const planComps = (n: Any): string[] => [...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => o.value), n.swapTarget, n.nestTarget, ...n.children.flatMap(planComps)].filter(Boolean);
/** The hand edits tried: on the variant itself, and on the text the property drives. */
const EDITS: Record<string, { on: (m: Any) => Any }> = { variant: { on: (m) => m }, text: { on: message } };
const paint = (n: Any): void => { n.fills = [{ ...RED }]; };
const isRed = (n: Any): boolean => JSON.stringify(n.fills).includes('"r":0.8,');

const world = async (edit = 'variant') => {
  const page: Any = { id: 'PAGE:1', name: 'Components', type: 'PAGE', children: [], findAllWithCriteria: () => [], findOne(f: (n: Any) => boolean) { return this.children.find(f) ?? null; },
    appendChild(c: Any) {
      const from = c.parent, i = from?.children?.indexOf(c) ?? -1;
      if (i >= 0) from.children.splice(i, 1);
      this.children.push(c); c.parent = this;
      if (from?.type !== 'COMPONENT_SET') return;
      // Figma: out of its set a variant has none of the set's properties, and its layers no link to one.
      const defs: Record<string, Any> = {};
      for (const n of [c, ...below(c)]) if (n.componentPropertyReferences) {
        let refs: Any = null;
        Object.defineProperty(n, 'componentPropertyReferences', { configurable: true, get: () => refs, set: (v) => { if (Object.values(v ?? {}).some((k) => !(String(k) in defs))) throw new Error('Could not find a component property'); refs = v; } });
      }
      Object.defineProperty(c, 'componentPropertyDefinitions', { configurable: true, get: () => defs });
      c.addComponentProperty = (name: string, type: string, defaultValue: unknown) => { const id = `${name}#9:${Object.keys(defs).length}`; defs[id] = { type, defaultValue }; return id; };
    } };
  const roots = [...OLD, ...NOW].map((p) => p.root);
  const api = makeShim({
    vars: [...new Set([...roots.flatMap((r) => [...planBoundVars(r), ...planPaintVars(r)]), 'space/0'])], styles: [...new Set(roots.flatMap(planTextStyles))], effects: [...new Set(roots.flatMap(planEffectStyles))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...roots.flatMap(planComps)])], page: page as Page, liveRoot: true, identities: true, scaleConstrained: true,
    compTexts: { button: { label: 'Button' } }, componentProps: { 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: '73:1' } } },
  }) as Any;
  if (!(await applyComponentPlan(OLD, api)).set) throw new Error('premise: the set was not built');
  const set = page.children.find((n: Node) => n.type === 'COMPONENT_SET') as Any;
  set.parent = page;
  recordMade(set, OLD, []);
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.join() === 'COMPONENT_SET' ? page.children.filter((n: Node) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as ApplyHost;
  const at = (width: string, i: number): Any => set.children.find((m: Any) => m.name === planComponentName(OLD.find((p) => (p.coord as Any).width === width && planComponentName(p).endsWith(NAMES[i]!))!));
  const [wide, wide2, edited, plain] = [at('wide', 0), at('wide', 1), at('narrow', 0), at('narrow', 1)];
  const copies = [edited, plain].map((main, i): Any => ({ id: `I:${i}`, name: 'Toast', type: 'INSTANCE', parent: { type: 'PAGE', name: 'Screens' }, main, width: 320, height: 40, componentProperties: {}, swapComponent(c: Any) { this.main = c; } }));
  for (const m of [wide, wide2, edited, plain]) m.getInstancesAsync = async () => copies.filter((x) => x.main === m);
  if (edit !== 'none') paint(EDITS[edit]!.on(edited));
  const names = { edited: String(edited.name), plain: String(plain.name) };
  return { api, host, page, set, wide, wide2, edited, plain, copies, names, props: (): string[] => Object.entries(set.componentPropertyDefinitions as Record<string, Any>).filter(([, d]) => d.type === 'TEXT').map(([k]) => k.split('#')[0]!), out: (m: Any): boolean => page.children.includes(m) };
};
type World = Awaited<ReturnType<typeof world>>;
type Choice = 'keep' | 'accept' | 'overwrite';
const run = async (w: World, handEdits: Choice, at?: (k: number) => void | Promise<void>, reads = true) => {
  const pre = await previewUpdate(w.host, [T], undefined, LEDGER);
  let k = 0;
  const pause = async (): Promise<void> => { k++; await at?.(k); };
  // Every read the run waits on is a wait too. Only while the update runs: the checks around it read the same nodes.
  const put: (() => void)[] = [];
  const each = (n: Any): void => {
    for (const f of ['getMainComponentAsync', 'getInstancesAsync']) if (typeof n[f] === 'function') {
      const own = Object.getOwnPropertyDescriptor(n, f), real = n[f];
      Object.defineProperty(n, f, { configurable: true, writable: true, enumerable: false, value: async function (this: Any, ...a: unknown[]) { await pause(); return real.apply(this, a); } });
      put.push(() => { if (own) Object.defineProperty(n, f, own); else delete n[f]; });
    }
    (n.children ?? []).forEach(each);
  };
  if (reads) each(w.set);
  const r = await applyUpdate(w.host, w.api, [T], previewHashOf(pre), { chunk: 1, yieldTo: pause, breathe: pause, ledger: LEDGER, choices: { handEdits } }).finally(() => put.forEach((f) => f()));
  return { pre: pre.sets[0]!, o: r.outcomes[0]!, ...applyVerdict(r), pauses: k };
};
const check = async (w: World): Promise<{ edits: string[]; due: boolean }> => { const p = (await previewUpdate(w.host, [T], undefined, LEDGER)).sets[0]!; return { edits: p.handEdits.map((h) => `${h.member} › ${h.path}`), due: p.counts.current !== 2 || !!p.merges?.length }; };
const outName = (n: string): string => `toast ${n} (edited)`;
const saysOut = (lines: readonly string[], n: string): boolean => lines.some((l) => l.includes(MOVED) && l.includes(`"${outName(n)}"`));
/** What is wrong with a file whose update is through. `kept`: the variants that should be out of the set, and nothing else is. */
const wrong = async (w: World, kept: readonly ('edited' | 'plain')[]): Promise<string[]> => {
  const c = await check(w), loose = w.page.children.filter((n: Any) => n.type === 'COMPONENT').map((n: Any) => n.name).sort().join(' | ');
  return [
    ...(loose === kept.map((k) => outName(w.names[k])).sort().join(' | ') ? [] : [`out of the set: ${loose || 'none'}`]),
    ...(['edited', 'plain'] as const).flatMap((k, i) => (kept.includes(k)
      ? (!w[k].removed && w.copies[i].main === w[k] && message(w[k]).characters === SAYS ? [] : [`${k}: lost, or its copy or its words are`])
      : (w[k].removed === true && w.copies[i].main === [w.wide, w.wide2][i] ? [] : [`${k}: did not merge`]))),
    ...(w.set.children.map((m: Any) => m.name).sort().join() === [...NAMES].sort().join() && w.set.children.every((m: Any) => message(m).characters === SAYS) ? [] : [`the set: ${w.set.children.map((m: Any) => m.name).join(' | ')}`]),
    ...(w.props().length ? [`still a property: ${w.props().join()}`] : []),
    ...(c.edits.length ? [`listed as edited: ${c.edits.join('; ')}`] : []), ...(c.due ? ['still something to do'] : []),
  ];
};

console.log('A merging variant edited by hand, in a set that loses a text property (#5896, #6660)');
{
  const w = await world('none');
  if (w.props().join() !== 'message' || w.set.children.length !== 4) throw new Error('premise: four variants, whose message a property drives');
  const r = await run(w, 'keep'), bad = await wrong(w, []);
  ok(r.pre.counts.handEdited === 0 && r.o.updated.length === 2 && !r.o.keptOut && !r.o.meanwhile && !bad.length, `#5896+#6660 nobody's edit: both narrow variants merge, none leaves, and one run finishes the set (${bad.join('; ') || 'as it should be'}; ${r.lines[0]})`);
}
for (const edit of Object.keys(EDITS)) for (const choice of ['keep', 'accept', 'overwrite'] as const) {
  const row = `edited on its ${edit}, ${choice}`, kept = choice === 'overwrite' ? [] : ['edited'] as const;
  const w = await world(edit), r = await run(w, choice), bad = await wrong(w, kept);
  ok(r.pre.counts.handEdited === 1 && r.pre.merges?.filter((m) => m.own).map((m) => m.member).join() === w.names.edited, `#5896+#6660 ${row}: whole run/check names that variant alone (${r.pre.counts.handEdited})`);
  ok(!bad.length && r.o.updated.length === 2 && !r.o.meanwhile && saysOut(r.lines, w.names.edited) === !!kept.length && (!kept.length || isRed(EDITS[edit]!.on(w.edited))), `#5896+#6660 ${row}: whole run/${kept.length ? 'it leaves, named, and the other merges' : 'both merge'}, and one run finishes the set (${bad.join('; ') || 'as it should be'}; ${JSON.stringify(r.o.meanwhile ?? null)})`);
  if (kept.length) {
    const defs = Object.keys(w.edited.componentPropertyDefinitions ?? {}), mine = defs.find((k) => k.startsWith('message#'));
    ok(!!mine && message(w.edited)?.componentPropertyReferences?.characters === mine, `#5896+#6660 ${row}: whole run/its property: out of the set it keeps the message property the set lost (${defs.join()})`);
  }
  // Accept keeps what Keep does.
  if (choice !== 'accept') for (const how of ['stopped', 'closed'] as const) {
    const unnamed: string[] = [], loose: string[] = [], stuck: string[] = [];
    let after = 0;
    for (let at = 1; at <= r.pauses; at++) {
      const x = await world(edit);
      let shut!: () => void, threw = '';
      const closed = new Promise<null>((done) => { shut = () => done(null); });
      const going = run(x, choice, (k) => { if (k !== at) return; if (how === 'stopped') throw new Error(STOP); shut(); return new Promise<void>(() => {}); });
      const first = await Promise.race([going.catch((e: Error) => { threw = e.message; return null; }), closed]);
      const left = x.out(x.edited);
      if (left) after++;
      // A closed run can't say anything, so there the variant's own name has to.
      if (left && (x.edited.name !== outName(x.names.edited) || (how === 'stopped' && !(first && saysOut(first.lines, x.names.edited))))) unnamed.push(`wait ${at}: ${x.edited.name}; ${threw || first?.lines.join(' | ')}`);
      if (x.out(x.plain) || (left && !kept.length)) loose.push(`wait ${at}`);
      const second = await run(x, choice, undefined, false), l = await wrong(x, kept);
      if (!left && kept.length && !saysOut(second.lines, x.names.edited)) unnamed.push(`wait ${at}, next run: ${second.lines.join(' | ')}`);
      if (l.length || second.o?.turnedOff) stuck.push(`wait ${at}: ${l.join('; ')}`);
    }
    ok(r.pauses >= 20 && (!kept.length || (after >= 2 && after < r.pauses)) && !unnamed.length && !loose.length && !stuck.length,
      `#5896+#6660 ${row}: ${how}/at each of its ${r.pauses} waits (${after} once it had left), nothing leaves unnamed or untouched, and the next run finishes (${[...unnamed, ...loose, ...stuck][0] ?? 'none wrong'}${unnamed.length + loose.length + stuck.length > 1 ? `; ${unnamed.length} unnamed, ${loose.length} loose, ${stuck.length} stuck` : ''})`);
  }
}
{
  // Figma refuses to delete the property, once the edited variant has left.
  const w = await world(), real = w.set.deleteComponentProperty;
  w.set.deleteComponentProperty = () => { throw new Error('in deleteComponentProperty: refused'); };
  const r = await run(w, 'keep').catch((e: Error) => ({ lines: [`threw: ${e.message}`] }));
  const left = w.out(w.edited) && !w.out(w.plain) && w.props().join() === 'message';
  w.set.deleteComponentProperty = real;
  await run(w, 'keep');
  const bad = await wrong(w, ['edited']);
  ok(left && saysOut(r.lines, w.names.edited) && !bad.length, `#5896+#6660 refused/the property: where Figma won't delete it, the result still names the variant that left, and the next run finishes (${r.lines.join(' | ').slice(0, 200)}; ${bad.join('; ') || 'as it should be'})`);
}
{
  // The edit is on the variant that stays, in the text the property drives, so nothing leaves.
  const w = await world('none');
  paint(message(w.wide));
  const r = await run(w, 'keep'), c = await check(w), loose = w.page.children.filter((n: Any) => n.type === 'COMPONENT').length;
  ok(r.o.updated.length === 2 && !r.o.meanwhile && !loose && w.edited.removed === true && w.plain.removed === true && isRed(message(w.wide)) && c.edits.length === 1 && c.edits[0]!.startsWith(`${w.wide.name} › `) && c.edits[0]!.endsWith('/message'),
    `#5896+#6660 edited on the one that stays: both narrow variants merge, and its recolored message is kept and the one edit listed (${loose} loose; ${c.edits.join('; ')})`);
}
for (const choice of ['keep', 'overwrite'] as const) {
  // The untouched one edited while the run waits. Once it has merged there is nothing left to edit.
  const n = (await run(await world('none'), choice)).pauses, lost: string[] = [];
  let edited = 0, refused = 0;
  for (let at = 1; at <= n; at++) {
    const w = await world('none');
    let did = false;
    const r = await run(w, choice, (k) => { if (k === at && !w.plain.removed) { did = true; paint(message(w.plain)); } });
    if (!did) continue;
    edited++;
    // Edited while the run repeats its check, the update can be refused instead: nothing is written, and the edit is still there.
    if (!isRed(message(w.plain)) || w.plain.removed) { lost.push(`wait ${at}: the edit is gone`); continue; }
    if (!w.out(w.plain) && w.set.children.length === 4) { refused++; continue; }
    const bad = await wrong(w, ['plain']);
    if (bad.length || !saysOut(r.lines, w.names.plain)) lost.push(`wait ${at}: ${bad.join('; ')}; ${r.lines.join(' | ')}`);
  }
  ok(edited - refused >= 5 && edited < n && !lost.length, `#5896+#6660 edited meanwhile/${choice}: its message recolored at any of the ${edited} waits before it merges, it leaves, named, and the rest is finished (${refused} refused; ${lost.length}: ${lost[0] ?? 'none lost'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
