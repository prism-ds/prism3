/**
 * EDITS MADE WHILE UPDATE FILE RUNS (#5890), AND A VARIANT SOMEBODY ELSE ADDS FIRST (#5894), against the shim.
 * `test-update-kept-main.ts` holds the issue's own steps through the real `main.ts`; this suite makes an edit at each wait.
 *
 *   npx tsx apps/plugin/test-edits-during-run.ts
 *
 * Tag is built by the real executor from a plan with other padding, then updated to today's through `previewUpdate` and
 * `applyUpdate`, as `main.ts` runs them. THE WAITS are the host's own: every async call Prism3 makes is wrapped, and the edit
 * lands inside the one named, which is when a person's can in Figma. EXPECTED is typed: the edit, still on the node, the
 * variant by name in the result, and what the next check says of it. ACTUAL is the nodes, the verdict and the check.
 *
 * Mutations, each failing by name: see the PR (#5890), and the list at each arm.
 */
import { figmaAnatomySet, componentDefs, planBoundVars, planPaintVars, planTextStyles, planEffectStyles, type AnatomyPlan } from '@prism3/engine/components';
import { SWAP_TARGET } from './src/build-deps';
import { materializerFor } from './src/brand-def';
import { applyComponentPlan } from './src/write-components';
import { previewUpdate, recordKeepsNow, type UpdateTarget } from './src/update-plan';
import { recordMade } from './src/made-properties';
import { applyUpdate, applyVerdict, ledgerAfter, previewHashOf, type ApplyHost, type ApplyResult, type UpdateChoices } from './src/update-apply';
import { LEFT_KEY, UPDATING_KEY, writeBaseline } from './src/member-baseline';
import { figmaInstances, makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) console.log(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};
const log = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) log(...a); };

type P = AnatomyPlan['root'];
const plans = figmaAnatomySet(componentDefs.find((d) => d.id === 'tag')!, { swapTarget: SWAP_TARGET }).slice(0, 10);
const target: UpdateTarget = { def: 'tag', plans };
const plansWas = plans.map((p) => {
  const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan;
  for (const n of [q.root, q.root.children!.find((c) => c.name === 'content')!]) for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) (n.bound as Record<string, string>)[k] = 'space/0';
  return q;
});
/** The same, with another default for its text, so the update changes a property of the set too. */
const plansOlder = plansWas.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: any): void => { if (n.characters) n.characters = 'Older'; n.children.forEach(walk); }; walk(q.root); return q; });
/** Any set's plans with no spacing, as an older build of it. */
const spaced = (l: readonly AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: any): void => { for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) n.bound[k] = 'space/0'; n.children.forEach(walk); }; walk(q.root); return q; });
const PLACED = ['layoutAlign', 'layoutGrow', 'maxWidth', 'minLines', 'instanceSizing', 'nestFill', 'zeroOpacity', 'pin', 'atNextStart', 'absoluteInset', 'absoluteCenter', 'cornerInset', 'footPin', 'glyphInset'];
/** Any set's plans with nothing its parent writes on a child once it is built, as an older build of it. */
const unplaced = (l: readonly AnatomyPlan[]): AnatomyPlan[] => spaced(l).map((p) => { const walk = (n: any): void => { for (const k of PLACED) delete n[k]; n.children.forEach(walk); }; walk(p.root); return p; });
/** Any set's plans with each label in another of today's text styles. */
const STYLES = [...new Set(['button', 'dialog', 'text-field', 'tag'].flatMap((id) => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }).slice(0, 3).flatMap((p) => planTextStyles(p.root))))];
const restyled = (l: readonly AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: any): void => { if (n.textStyle) n.textStyle = STYLES.find((x) => x !== n.textStyle); n.children.forEach(walk); }; walk(q.root); return q; });
/** A variant's layers, and how each is placed: a caret or a focus ring is on a few variants only. */
const shapeOf = (p: AnatomyPlan): string => { const out: string[] = []; const walk = (n: any): void => { out.push(n.name, ...PLACED.filter((k) => n[k])); n.children.forEach(walk); }; walk(p.root); return out.join(); };
const planComps = (n: P): string[] => [...(n.nestOverrides ?? []).filter((o) => o.type === 'INSTANCE_SWAP').map((o) => o.value), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...((n.children ?? []) as P[]).flatMap(planComps)];
type Layer = Node & { name: string; type: string; id: string; children: Layer[]; strokes: unknown; fills: unknown; opacity: number; rotation: number; removed?: boolean; parent: Layer; remove(): void; appendChild(n: Node): void;
  getSharedPluginData(ns: string, k: string): string; setSharedPluginData(ns: string, k: string, v: string): void; boundVariables?: Record<string, unknown> };
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];

/** Every async call the run makes, with the edit fired inside the `nth` one named `call`, once. */
const world = async (built = plansWas, all: readonly AnatomyPlan[] = [...plans, ...plansWas], instances = false, more: Partial<Parameters<typeof makeShim>[0]> = {}) => {
  const page: Page = { children: [] };
  const shim = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, ...(instances ? { wrapNode: figmaInstances(page) } : {}), ...more,
  });
  // The shim's own methods can't be replaced, so a wait on the host is taken through this copy of it.
  const waits: { font?: () => void; pages?: () => void } = {};
  const api = { ...(shim as any), loadFontAsync: async (f: unknown) => { await (shim as any).loadFontAsync(f); waits.font?.(); }, loadAllPagesAsync: async () => { await (shim as any).loadAllPagesAsync(); waits.pages?.(); } } as any;
  const r = await applyComponentPlan(built, api);
  if (!r.set) throw new Error('premise: the set was not built');
  const set = page.children.find((n) => n.type === 'COMPONENT_SET') as unknown as Layer;
  const host = { ...api, root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { api, host, set, page, waits, members: [...set.children] };
};
type World = Awaited<ReturnType<typeof world>>;
const named = (n: Layer, name: string): Layer => { for (const c of n.children ?? []) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : named(c, name); if (d) return d; } return undefined as unknown as Layer; };
const text = (n: Layer): Layer => { for (const c of n.children ?? []) { if (c.type === 'TEXT') return c; const d = c.type === 'INSTANCE' ? undefined : text(c); if (d) return d; } return undefined as unknown as Layer; };
const badge = (w: World, into: Layer): Layer => { const f = w.api.createFrame() as Layer; f.name = 'my badge'; into.appendChild(f); return f; };
/** The variant's own row, which holds the gap. */
const has = (n: Layer, name: string): boolean => !!named(n, name);
const red = (n: Layer): boolean => JSON.stringify(n.strokes).includes('"r":0.8,') || JSON.stringify(n.fills).includes('"r":0.8,');
/** Does this variant hold today's padding, so the update wrote it? `NOW` is what the control run leaves on each. */
const boundTo = (m: Layer): string => JSON.stringify([m.boundVariables, named(m, 'content')?.boundVariables]);
const NOW = new Map<string, string>();
const wrote = (m: Layer): boolean => boundTo(m) === NOW.get(m.name);

/** One run, `edit` landing at the `at`th member yield, or `saving` while the version is saved, after the run's check. */
const run = async (w: World, o: { at?: number; edit?: () => void; choices?: UpdateChoices; before?: () => void; saving?: () => void; t?: UpdateTarget }): Promise<{ r: ApplyResult; lines: string[]; v: ReturnType<typeof applyVerdict> }> => {
  const t = o.t ?? target;
  const pre = await previewUpdate(w.host, [t]);
  o.before?.();
  let k = 0;
  const yieldTo = async (): Promise<void> => { if (++k === o.at) o.edit?.(); };
  const host = !o.saving ? w.host : { ...w.host, saveVersionHistoryAsync: async () => { o.saving!(); } } as unknown as ApplyHost;
  const r = await applyUpdate(host, w.api, [t], previewHashOf(pre), { chunk: 1, yieldTo, ...(o.choices ? { choices: o.choices } : {}) });
  if (o.at && k < o.at) throw new Error(`premise: the run ended after ${k} yields, before the ${o.at}th`);
  const v = applyVerdict(r);
  return { r, v, lines: v.lines };
};
const check = async (w: World, t = target) => {
  const p = (await previewUpdate(w.host, [t])).sets[0];
  return { edited: p.states.filter((s) => s.state === 'handEdited').map((s) => s.member), update: p.counts.update, add: p.counts.add, p };
};
const line = (l: string[], what: string): string => l.find((x) => x.includes(what)) ?? '';
const LEFT = 'changed while Update file was running', KEPT = 'made while Update file was running kept', TWICE = 'somebody else added';
/** Whether turning a variant's size off keeps it, as the removal asks right before it removes one. */
const kept = async (m: Layer): Promise<boolean> => !!await recordKeepsNow(m, m.name, target);
const settled = (w: World): boolean => w.set.children.every((m) => !m.getSharedPluginData('prism3', UPDATING_KEY));

{
  const w = await world();
  const was = w.members.map(boundTo);
  const { v, r } = await run(w, {});
  for (const m of w.members) NOW.set(m.name, boundTo(m));
  ok(w.members.every((m, i) => was[i] !== NOW.get(m.name)), 'premise: the update moves the padding of every variant');
  ok(v.ok && !r.outcomes[0].meanwhile && r.outcomes[0].updated.length === 10, `control/no edits: with nobody editing, all 10 are updated and nothing is named (${v.headline})`);
  const c = await check(w);
  ok(c.p.counts.current === 10 && settled(w), `control/current: and all 10 read current after (${JSON.stringify(c.p.counts)})`);
}

console.log('An edit at each wait between variants (#5890)');
{
  // #6921: "Strokes included in layout" turned over by hand before the variant's turn. Mutation: left out of `stand`'s `extra` → `before/strokes in layout`.
  const w = await world(), a = w.members[7] as Layer & { strokesIncludedInLayout: boolean }, was = a.strokesIncludedInLayout;
  const { lines } = await run(w, { at: 3, edit: () => { a.strokesIncludedInLayout = !was; } });
  const n = await check(w);
  ok(typeof was === 'boolean' && a.strokesIncludedInLayout === !was && !wrote(a) && line(lines, LEFT).includes(a.name) && n.edited.join('|') === a.name, `before/strokes in layout #6921: the setting stays, the result names the variant, and the next check counts it (${was} → ${a.strokesIncludedInLayout}; ${line(lines, LEFT)}; ${n.edited.join('|')})`);
}
for (const choice of ['keep', 'overwrite', 'accept'] as const) {
  // Mutations: `begin` returning true whatever it finds → `before/kept`; `leftOut` dropped → `before/named`.
  const w = await world(), a = w.members[7], b = w.members[8], c = w.members[9];
  const { lines, v, r } = await run(w, { at: 3, choices: { handEdits: choice }, edit: () => { a.strokes = RED; badge(w, b); text(c).remove(); } });
  ok(red(a) && has(b, 'my badge') && !text(c) && [a, b, c].every((m) => !wrote(m)), `before/kept (${choice}): a stroke, an added layer and a deleted one, made before their variants' turn, all stay, and nothing is written there`);
  const l = line(lines, LEFT);
  ok([a, b, c].every((m) => l.includes(m.name)) && !l.includes(w.members[5].name) && l.includes('3 variants') && r.outcomes[0].updated.length === 7 && !v.ok && v.completed, `before/named (${choice}): the result names those three, and counts 7 updated (${v.headline}; ${l})`);
  ok(Object.keys(ledgerAfter(r.outcomes, () => ({} as never))).length === 0, `before/still due (${choice}): the set isn’t recorded as current`);
  const n = await check(w);
  ok([a, b, c].every((m) => n.edited.includes(m.name)) && n.edited.length === 3, `before/next check (${choice}): the next check counts exactly those three as edited by hand (${n.edited.length})`);
  ok(await kept(a) && await kept(b) && await kept(c) && !await kept(w.members[5]), `before/size turned off (${choice}): were their size turned off next, all three would be kept, and one nobody touched wouldn’t (#5556)`);
  if (choice !== 'keep') continue;
  const again = await run(w, {});
  ok(red(a) && has(b, 'my badge') && !text(c) && wrote(a) && !line(again.lines, LEFT), 'before/next run: the next run updates the first around its stroke, and still leaves the other two');
}
{
  // A variant the run has already written. Mutation: `since` not read at the record → `after/still an edit`.
  const w = await world(), a = w.members[0], b = w.members[1], c = w.members[2];
  const { lines, v } = await run(w, { at: 5, edit: () => { a.strokes = RED; badge(w, b); c.rotation = 12; } });
  const l = line(lines, KEPT);
  ok(red(a) && has(b, 'my badge') && c.rotation === 12 && [a, b, c].every(wrote), 'after/kept: edits on variants already written stay, on top of the update');
  ok([a, b, c].every((m) => l.includes(m.name)) && v.completed, `after/named: the result names them (${l})`);
  const n = await check(w);
  ok([a, b, c].every((m) => n.edited.includes(m.name)) && n.edited.length === 3 && settled(w), `after/still an edit: the next check counts them, a rotation included, which no record holds (${n.edited.join('; ')})`);
  // Mutation: `asEdited` leaving the record as built → this and `after/still an edit`.
  ok(await kept(a) && await kept(b) && await kept(c) && !await kept(w.members[5]), "after/size turned off: were their size turned off next, all three would be kept, and one nobody touched wouldn't (#5556)");
  const p = await run(w, { t: { ...target, plans: plansWas } });
  ok(red(a) && has(b, 'my badge') && c.rotation === 12 && !line(p.lines, 'nothing'), 'after/next update: and the next update keeps all three');
}
{
  // Under Overwrite, the edits its check listed go, and one made since stays.
  const w = await world(), old = w.members[6], late = w.members[7];
  old.strokes = RED;
  await run(w, { at: 2, choices: { handEdits: 'overwrite' }, edit: () => { late.strokes = RED; } });
  ok(!red(old) && red(late), "overwrite/only what was listed: Overwrite takes the edit its check listed, and leaves the one made while it ran");
}
{
  const w = await world(), gone = w.members[8], off = w.members[9];
  const { v, lines, r } = await run(w, { at: 3, edit: () => { gone.remove(); off.name = 'size=mine'; } });
  ok(!w.set.children.includes(gone) && w.set.children.length === 9 && off.name === 'size=mine' && !wrote(off), `variant/deleted, renamed: neither is made again (${w.set.children.length} variants)`);
  ok(!r.outcomes[0].stopped && r.outcomes[0].updated.length === 8 && !r.outcomes[0].identity.length && line(lines, LEFT).includes(gone.name), `variant/run goes on: the other eight are updated, and the result names it (${v.headline})`);
}
{
  const w = await world();
  const { lines, r } = await run(w, { at: 3, edit: () => { w.set.remove(); } });
  ok(!!r.outcomes[0].stopped && line(lines, 'somebody deleted the set').length > 0, `set/deleted: the run stops there and says why (${lines[0]})`);
}
{
  // Before the set's turn. Mutation: `changedSince` finding nothing → `before the set/kept`.
  const w = await world(), a = w.members[2], b = w.members[7], gone = w.members[8];
  const { lines, r } = await run(w, { saving: () => { a.strokes = RED; badge(w, b); gone.remove(); } });
  ok(red(a) && has(b, 'my badge') && !wrote(a) && !wrote(b) && [a, b].every((m) => line(lines, LEFT).includes(m.name)) && r.outcomes[0].updated.length === 7, `before the set/kept: edits made after the check and before the set’s turn stay, and are named (${line(lines, LEFT)})`);
  // Mutation: a variant missing from the set built whatever the check said → `before the set/deleted`.
  ok(w.set.children.length === 9 && line(lines, LEFT).includes(gone.name), `before the set/deleted: a variant deleted then isn’t made again, and is named (${w.set.children.length} variants)`);
  ok((await check(w)).edited.length === 2, 'before the set/next check: and the next check counts both edits');
}
{
  // A copy takes the variant's name, and Figma then can't read the set's properties. Before the set's turn it isn't touched;
  // later, the copy is left alone. Mutations: the read of the properties dropped → `copy/before the set`; `have` in the
  // set's own order → `copy/not written`.
  for (const when of ['before the set', 'as its pass starts'] as const) {
    const w = await world(), a = w.members[8];
    const copy = w.api.createComponentFromNode(w.api.createFrame()) as Layer;
    copy.name = a.name;
    const add = (): void => { w.set.appendChild(copy); };
    if (when === 'as its pass starts') w.waits.pages = add;
    const { r, lines, v } = await run(w, when === 'before the set' ? { saving: add } : {});
    const o = r.outcomes[0];
    if (when === 'before the set') ok(!r.failed && !!o?.refused && w.members.every((m) => !wrote(m)) && line(lines, "can’t read its properties").length > 0, `copy/before the set: the set is left as it is, and the result says why (${v.headline}; ${lines[0]})`);
    else ok(!r.failed && wrote(a) && !(copy.children ?? []).length && o.updated.length === 10, `copy/not written: the copy is left alone, and the variant it was made from is updated (${v.headline}; ${lines[0]})`);
  }
}

console.log('An edit inside a variant’s own write (#5890)');
/** The edit lands inside the variant's first `call` once the build is writing it. `sooner`: once the set's own writes are done,
 *  while the variant is read for the build, on a set built from these plans. */
const inside = async (call: 'setTextStyleIdAsync' | 'loadFontAsync' | 'getMainComponentAsync', edit: (m: Layer, w: World) => void, choices?: UpdateChoices, at = 4, sooner?: AnatomyPlan[]) => {
  // #6595: a label that has its style already takes no style write, so there the set is built with another.
  const before = sooner ?? (call === 'setTextStyleIdAsync' ? restyled(plansWas) : plansWas), w = await world(before, [...plans, ...plansWas, ...before]), m = w.members[at];
  let live = false, fired = false;
  const fire = (): void => { if (live && !fired && m.getSharedPluginData('prism3', UPDATING_KEY).startsWith('[') && !m.getSharedPluginData('prism3', LEFT_KEY) === !!sooner) { fired = true; edit(m, w); } };
  if (call === 'loadFontAsync') {
    // The face is new to this variant, as one a style names for the first time is.
    w.waits.font = fire;
  } else {
    const walk = (n: Layer): Layer[] => [n, ...(n.children ?? []).flatMap(walk)];
    for (const n of walk(m)) {
      // The shim has only the getter Figma refuses a plugin, so the call it answers in its place is given here.
      const was = (n as any)[call] ?? (call === 'getMainComponentAsync' && n.type === 'INSTANCE' ? async () => (n as any).mainComponent : undefined);
      if (typeof was !== 'function') continue;
      Object.defineProperty(n, call, { configurable: true, writable: true, enumerable: false, value: async (...a: unknown[]) => { const r = await was.apply(n, a); fire(); return r; } });
    }
  }
  const out = await run(w, { ...(choices ? { choices } : {}), before: () => { live = true; } });
  if (!fired) throw new Error(`premise: no ${call} inside the variant’s write`);
  return { ...out, w, m };
};
{
  // Mutations: `mayDrop` always true → `swap wait/added`; `theirs` always false → `style wait/named`; `deleted` always false → `style wait/deleted`.
  const root = await inside('setTextStyleIdAsync', (m) => { m.strokes = RED; });
  ok(red(root.m), 'style wait/written: a stroke set on a variant while its label is being styled stays');
  ok(line(root.lines, LEFT).includes(root.m.name) || line(root.lines, KEPT).includes(root.m.name), `style wait/named: and the result names it (${line(root.lines, 'while Update file')})`);
  ok((await check(root.w)).edited.join() === root.m.name, 'style wait/next check: and the next check counts it, alone');
  const add = await inside('setTextStyleIdAsync', (m, w) => { badge(w, m); badge(w, named(m, 'content')); });
  ok(has(add.m, 'my badge') && has(named(add.m, 'content'), 'my badge') && (await check(add.w)).edited.join() === add.m.name, 'style wait/added: a layer added then isn\'t deleted, on the variant or inside it');
  const swap = await inside('getMainComponentAsync', (m, w) => { badge(w, named(m, 'labelCheck')); });
  ok(has(named(swap.m, 'labelCheck'), 'my badge') && line(swap.lines, LEFT).includes(swap.m.name), `swap wait/added: nor is one added to a row Prism3 comes to next, while it waits to read an instance (${has(named(swap.m, 'labelCheck'), 'my badge')}; ${line(swap.lines, 'while Update file')})`);
  // A set whose own properties move too: read once before those writes and once after. Mutation: the two not compared → `set-wide writes/kept`.
  const wide = await inside('getMainComponentAsync', (m, w) => { badge(w, named(m, 'labelCheck')); }, undefined, 4, plansOlder);
  ok(has(named(wide.m, 'labelCheck'), 'my badge') && line(wide.lines, LEFT).includes(wide.m.name) && (await check(wide.w)).edited.join() === wide.m.name, `set-wide writes/kept: an edit made after the set's properties are written, before the build begins, stays (${line(wide.lines, LEFT)})`);
  const label = await inside('setTextStyleIdAsync', (m) => { text(m).fills = RED; });
  ok(red(text(label.m)), 'style wait/same layer: a color set on the very label being styled stays');
  const later = (m: Layer): Layer => named(m, 'content').children.at(-1)!;
  for (const [what, pick] of [['a layer not reached yet', later], ['the one being written', text], ['the row around it', (m: Layer) => named(m, 'content')]] as const) {
    const last = await inside('setTextStyleIdAsync', (m) => { pick(m).remove(); });
    ok(!pick(last.m) === (what !== 'a layer not reached yet') && (what !== 'a layer not reached yet' || later(last.m).name !== later(last.w.members[0]).name) && !last.r.outcomes[0].stopped && (await check(last.w)).edited.join() === last.m.name, `style wait/deleted: ${what}, deleted then, isn’t made again (${(named(last.m, 'content')?.children ?? []).map((c) => c.name).join(', ')})`);
  }
  const away = await inside('setTextStyleIdAsync', (m) => { m.remove(); });
  ok(!away.r.outcomes[0].stopped && away.w.set.children.length === 9 && away.r.outcomes[0].updated.length === 9 && line(away.lines, LEFT).includes(away.m.name), 'style wait/variant deleted: the rest of the set is still updated, and it is named');
  const over = await inside('setTextStyleIdAsync', (m) => { m.strokes = RED; }, { handEdits: 'overwrite' });
  ok(red(over.m), 'style wait/overwrite: the same under Overwrite');
}

{
  // The first variant written is the one that waits for its fonts. Mutation: no check after a font load → `font load/kept`.
  const f = await inside('loadFontAsync', (m) => { m.strokes = RED; text(m).fills = RED; (text(m) as any).fontSize = 99; }, undefined, 0);
  ok(red(f.m) && red(text(f.m)) && (text(f.m) as any).fontSize === 99 && line(f.lines, LEFT).includes(f.m.name), 'font load/kept: edits made while Figma loads a font stay, on the label it is for and on the variant');
}

console.log('A renamed layer, an opacity and a redrawn glyph (#5890, review of #6142)');
/** The label's row, by its part. */
const row = (m: Layer): Layer => named(m, 'content');
for (const [when, at] of [['before its turn', 0], ['inside its write', 4], ['after it is written', 1]] as const) {
  // Mutations: `renamed` always false → `rename/kept`, `rename/named`; `opacity` back in `PLACE` → `opacity/named`.
  const both = async (edit: (m: Layer) => void, call: 'setTextStyleIdAsync' | 'getMainComponentAsync' = 'setTextStyleIdAsync') => {
    if (when === 'inside its write') return inside(call, edit, undefined, at);
    const w = await world(), m = w.members[when === 'before its turn' ? 7 : 1];
    return { ...await run(w, { at: 5, edit: () => edit(m) }), w, m };
  };
  const words = (o: { lines: string[]; m: Layer }): boolean => [LEFT, KEPT].some((x) => line(o.lines, x).includes(o.m.name));
  // Mutations on the last: `deleted` not told of a rename, or `mayDrop` not → `rename/kept`.
  for (const [what, pick] of [['the label', text], ['the row around it', row], ['a row not reached yet', (m: Layer) => named(m, 'labelCheck')]] as const) {
    let layer!: Layer, own = '';
    const o = await both((m) => { layer = pick(m); own = layer.name; layer.name = 'my layer'; }, what === 'a row not reached yet' ? 'getMainComponentAsync' : undefined);
    const there = (): boolean => !layer.removed && layer.name === 'my layer' && !!named(o.m, 'my layer') && !named(o.m, own);
    ok(there(), `rename/kept (${what}, ${when}): the layer keeps its new name, and isn’t made again under the old one`);
    ok(words(o) && (await check(o.w)).edited.join() === o.m.name, `rename/named (${what}, ${when}): the result names the variant, and the next check counts it, alone (${line(o.lines, 'while Update file')})`);
    await run(o.w, { t: { ...target, plans: plansOlder } });
    ok(there(), `rename/next update (${what}, ${when}): and the next update leaves it`);
  }
  const o = await both((m) => { row(m).opacity = 0.4; });
  ok(row(o.m).opacity === 0.4 && words(o) && (await check(o.w)).edited.join() === o.m.name, `opacity/named (${when}): an opacity set on the row stays, the result names it, and the next check counts it (${line(o.lines, 'while Update file')})`);
  await run(o.w, { t: { ...target, plans: plansOlder } });
  ok(row(o.m).opacity === 0.4, `opacity/next update (${when}): and the next update keeps it`);
}
{
  // A nested instance, edited while Prism3 reads which component it is of, which is already the right one. Tab item has both
  // kinds. Mutations: `changed()` not asked in the swap's branch, or in the nested one → `own wait/…` on that part.
  const now = figmaAnatomySet(componentDefs.find((d) => d.id === 'tab-item')!, { swapTarget: SWAP_TARGET }).slice(0, 4), older = spaced(now), t: UpdateTarget = { def: 'tab-item', plans: now };
  for (const part of ['leadingVisual', 'count']) {
    const shape = (n: any): unknown => [n.name, n.visible, n.opacity];
    for (const [what, edit] of [['hidden', (n: any) => { n.visible = !n.visible; }], ['renamed', (n: any) => { n.name = 'my icon'; }], ['faded', (n: any) => { n.opacity = 0.4; }]] as const) {
      const w = await world(older, [...now, ...older]), m = w.members[2], inst = named(m, part) as any;
      let mine = '', live = false;
      Object.defineProperty(inst, 'getMainComponentAsync', { configurable: true, writable: true, enumerable: false, value: async () => {
        if (live && !mine && m.getSharedPluginData('prism3', UPDATING_KEY).startsWith('[') && m.getSharedPluginData('prism3', LEFT_KEY)) { edit(inst); mine = JSON.stringify(shape(inst)); }
        return inst.mainComponent;
      } });
      const { lines } = await run(w, { t, before: () => { live = true; } });
      const stays = (): boolean => !!mine && !inst.removed && inst.parent && JSON.stringify(shape(inst)) === mine;
      ok(stays() && line(lines, 'while Update file').includes(m.name) && (await check(w, t)).edited.join() === m.name, `own wait/${what} (${part}): it stays, the result names the variant, and the next check counts it, alone (${line(lines, 'while Update file')})`);
      await run(w, { t });
      await run(w, { t: { def: 'tab-item', plans: older } });
      ok(stays(), `own wait/${what}, next update (${part}): and the updates after it leave it (${JSON.stringify(shape(inst))})`);
    }
  }
}
{
  // #7025: "expose properties" turned off on Text field's label during its own wait, and during a later layer's, when the label is written and what is
  // left is to expose it. Mutations in the exposure write (`write-components.ts`): neither asked → both; `theirs` alone → `a later wait`.
  const now = figmaAnatomySet(componentDefs.find((d) => d.id === 'text-field')!, { swapTarget: SWAP_TARGET }).slice(0, 4), older = spaced(now), t: UpdateTarget = { def: 'text-field', plans: now };
  for (const [when, at] of [['its own wait', 'label'], ['a later wait', 'leadingVisual']] as const) {
    const w = await world(older, [...now, ...older]), m = w.members[2], label = named(m, 'label') as any, waits = named(m, at) as any;
    let live = false, done = false;
    Object.defineProperty(waits, 'getMainComponentAsync', { configurable: true, writable: true, enumerable: false, value: async () => {
      if (live && !done && m.getSharedPluginData('prism3', UPDATING_KEY).startsWith('[') && m.getSharedPluginData('prism3', LEFT_KEY)) { label.isExposedInstance = false; done = true; }
      return waits.mainComponent;
    } });
    const was = label.isExposedInstance, { lines } = await run(w, { t, before: () => { live = true; } });
    ok(was === true && done && label.isExposedInstance === false && line(lines, 'while Update file').includes(m.name) && (await check(w, t)).edited.join() === m.name, `exposed off/${when} #7025: it stays off, the result names the variant, and the next check counts it, alone (${done}, ${label.isExposedInstance}; ${line(lines, 'while Update file')})`);
    await run(w, { t });
    await run(w, { t: { def: 'text-field', plans: older } });
    ok(label.isExposedInstance === false, `exposed off/${when}, next update #7025: and the updates after it leave it`);
  }
}
// Three sets whose variants hold a glyph drawn in place.
const glyph = (n: Layer): Layer => { for (const c of n.children ?? []) { if (c.name.endsWith('Glyph')) return c; const d = c.type === 'INSTANCE' ? undefined : glyph(c); if (d) return d; } return undefined as unknown as Layer; };
for (const def of ['tooltip', 'image', 'progress'] as const) {
  const now = figmaAnatomySet(componentDefs.find((d) => d.id === def)!, { swapTarget: SWAP_TARGET }).filter((p) => /Glyph"/.test(JSON.stringify(p))).slice(0, 4);
  const older = spaced(now), t: UpdateTarget = { def, plans: now };
  const MINE = [{ windingRule: 'NONZERO', data: 'M 0 0 L 9 0 L 9 9 Z' }];
  const vector = (m: Layer): any => glyph(m)?.children?.find((c) => c.type === 'VECTOR');
  const redrawn = (m: Layer): boolean => JSON.stringify(vector(m)?.vectorPaths) === JSON.stringify(MINE);
  for (const [when, at, i] of [["before the set’s turn", 0, 3], ['before its turn', 2, 3], ['after it is written', 4, 0]] as const) {
    // Mutation: `art` out of the look → `redraw/kept` and `redraw/named`.
    const w = await world(older, [...now, ...older]), m = w.members[i];
    for (const x of w.members) x.setSharedPluginData('prism3', 'memberStamp', x.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
    const edit = (): void => { vector(m).vectorPaths = MINE; };
    const { lines, r } = await run(w, { t, ...(at ? { at, edit } : { saving: edit }) });
    ok(redrawn(m) && !r.outcomes[0].stopped, `redraw/kept (${def}, ${when}): a glyph somebody redraws keeps their drawing`);
    ok(line(lines, when === 'after it is written' ? KEPT : LEFT).includes(m.name) && (await check(w, t)).edited.join() === m.name, `redraw/named (${def}, ${when}): the result names the variant, and the next check counts it, alone (${line(lines, 'while Update file')})`);
    await run(w, { t });
    await run(w, { t: { def, plans: older } });
    ok(redrawn(m), `redraw/next update (${def}, ${when}): and the updates after it keep the drawing`);
  }
  // Figma redraws a glyph to scale when its frame changes size, which the stand-in doesn't. Mutation: `sameArt` comparing the
  // paths alone → this.
  for (const drawn of [false, true]) {
  const w = await world(older, [...now, ...older]), scaled = [w.members[0], w.members[3]];
  for (const x of w.members) x.setSharedPluginData('prism3', 'memberStamp', x.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
  const { r } = await run(w, { t, at: 3, edit: () => { for (const m of scaled) {
    const f = glyph(m) as any, k = 2 / 3;
    // As a bound size moves it: `resize` would take the binding off, which nobody did. One pinned to scale has no size but its
    // parent's (Image), so there the parent is what changed; alone, it is somebody's resize (#6294).
    const by = f.constraints?.horizontal === 'SCALE' ? [f, f.parent] : [f];
    for (const n of by) for (const side of ['width', 'height']) Object.defineProperty(n, side, { configurable: true, writable: true, enumerable: true, value: n[side] * k });
    for (const v of f.children) v.vectorPaths = v.vectorPaths.map((p: { data: string }) => ({ ...p, data: p.data.replace(/-?\d*\.?\d+/g, (x) => String(Math.fround(Number(x) * k))) }));
    if (drawn) vector(m).vectorPaths = vector(m).vectorPaths.map((p: { data: string }) => ({ ...p, data: p.data.replace(/\d+(\.\d+)?/, (x) => String(Number(x) + 1)) }));
  } } });
  // Mutation: any distance between two points passing → this.
  if (drawn) { ok(scaled.every((m) => [...r.outcomes[0].meanwhile?.left ?? [], ...r.outcomes[0].meanwhile?.kept ?? []].includes(m.name)), `redraw/scaled and redrawn (${def}): one whose first point somebody moves as well is (${JSON.stringify(r.outcomes[0].meanwhile ?? null)})`); continue; }
  ok(!r.outcomes[0].meanwhile && r.outcomes[0].updated.length === 4, `redraw/scaled (${def}): one Figma only scales with its frame isn’t read as redrawn (${JSON.stringify(r.outcomes[0].meanwhile ?? null)})`);
  }
}

console.log('Every layer, at every wait inside its variant (#5890, third review of #6142)');
{
  // One edit in one wait while the build is writing the variant, on Figma's instance model. A layer already written is the
  // hard case: its parent goes on placing it. Mutations: `woke` finding nothing, or `still` not reading the written layers again
  // → `each wait/…`; the passes that place pinned children not looking again → `each wait/pinned`, `each wait/lifted`; `since` read off the
  // snapshot → `each wait/unbound`.
  const all = (n: Layer): Layer[] => [n, ...(n.type === 'INSTANCE' ? [] : (n.children ?? []).flatMap(all))];
  type Edit = { does: (n: any, w: World) => boolean; reads: (n: any) => unknown };
  const SIZED: Edit = { does: (n) => { if (n.type !== 'TEXT') return false; n.fontSize = 77; n._textStyleId = n.textStyleId = ''; return true; }, reads: (n) => [n.fontSize, n.textStyleId] };
  const BLURRED: Edit = { does: (n) => { if (n.type === 'INSTANCE') return false; n.effects = [{ type: 'LAYER_BLUR', radius: 4, visible: true }]; n._effectStyleId = n.effectStyleId = ''; return true; }, reads: (n) => [n.effects, n.effectStyleId] };
  const EDITS: Record<string, Edit> = {
    lifted: { does: (n) => { if (n.type === 'COMPONENT') return false; n.layoutPositioning = n.layoutPositioning === 'ABSOLUTE' ? 'AUTO' : 'ABSOLUTE'; return true; }, reads: (n) => n.layoutPositioning },
    pinned: { does: (n) => { if (n.type === 'COMPONENT') return false; n.constraints = { horizontal: 'MAX', vertical: 'STRETCH' }; return true; }, reads: (n) => n.constraints },
    // Out of the flow. Mutation: `samePlace` always true → `each wait/moved`.
    moved: { does: (n) => { if (n.layoutPositioning !== 'ABSOLUTE') return false; n.x += 41; n.y += 43; return true; }, reads: (n) => [Math.round(n.x), Math.round(n.y)] },
    // One press of an arrow key. Mutation: a pixel allowed where the parent hasn't changed size → `each wait/nudged`.
    nudged: { does: (n) => { if (n.layoutPositioning !== 'ABSOLUTE') return false; n.x += 1; return true; }, reads: (n) => Math.round(n.x) },
    unbound: { does: (n) => { const k = Object.keys(n.boundVariables ?? {}).find((x) => !/fills|strokes/.test(x)); if (!k) return false; n.setBoundVariable(k, null); return true; }, reads: (n) => Object.keys(n.boundVariables ?? {}).filter((x) => !/fills|strokes/.test(x)).length },
    // #6260: what a style sets, changed by hand: Figma takes the style off. Mutation: `asStyled` always true → `each wait/sized`,
    // `each wait/blurred`, `own style write/…`; `typed` always true → these and no other.
    sized: SIZED, blurred: BLURRED,
    // A layer's link to the set's property. Mutation: `a.links === b.links` dropped from `woke` → `each wait/unlinked`.
    unlinked: { does: (n) => { if (!Object.keys(n.componentPropertyReferences ?? {}).length) return false; n.componentPropertyReferences = {}; return true; }, reads: (n) => Object.keys(n.componentPropertyReferences ?? {}).length },
    // Figma gives the layers inside a swapped instance ids of their own.
    swapped: { does: (n, w) => {
      const c = n.type === 'INSTANCE' && w.api.root.findAllWithCriteria({ types: ['COMPONENT'] }).find((x: any) => x.createInstance && x.name !== n.mainComponent?.name && !x.name.includes('='));
      if (!c) return false;
      n.swapComponent(c);
      for (const x of [...(n.children ?? [])]) x.remove();
      n.appendChild(Object.assign(w.api.createFrame(), { name: 'inner' }));
      return true;
    }, reads: (n) => n.mainComponent?.name },
  };
  /** Runs that update one variant from `older` to `now`, with `edit` made on the `li`th layer inside the `k`th wait. `k` 0: none is made. */
  const runs = (def: string, now: AnatomyPlan[], older: AnatomyPlan[]) => {
    const t: UpdateTarget = { def, plans: now };
    return async (k: number, li: number, edit: string) => {
      const w = await world(older, [...now, ...older], true), m = w.members[0], node = all(m)[li] as any, E = EDITS[edit];
      let n = 0, live = false, did = false, val = '';
      const waits: string[] = [];
      const tick = (f = ''): void => {
        if (!live || !m.getSharedPluginData('prism3', UPDATING_KEY).startsWith('[') || !m.getSharedPluginData('prism3', LEFT_KEY)) return;
        waits.push(f);
        if (++n !== k) return;
        did = E.does(node, w); val = JSON.stringify(E.reads(node));
      };
      const deep = (x: Layer): Layer[] => [x, ...(x.children ?? []).flatMap(deep)];
      for (const x of deep(w.set) as any[]) for (const f of ['setTextStyleIdAsync', 'setEffectStyleIdAsync', 'getMainComponentAsync']) {
        const was = x[f] ?? (f === 'getMainComponentAsync' && x.type === 'INSTANCE' ? async () => x.mainComponent : undefined);
        if (typeof was === 'function') Object.defineProperty(x, f, { configurable: true, writable: true, enumerable: false, value: async (...a: unknown[]) => { const r = await was.apply(x, a); tick(`${x.name}.${f}`); return r; } });
      }
      w.waits.font = () => tick();
      const { lines } = await run(w, { t, before: () => { live = true; } });
      live = false;
      const stays = (): boolean => !node.removed && all(m).includes(node) && JSON.stringify(E.reads(node)) === val;
      const c = await check(w, t), at = `${node.name} at wait ${k}`;
      const wrong = !did ? '' : !stays() ? `${at}: written over` : !line(lines, 'while Update file').includes(m.name) ? `${at}: not named` : !c.edited.includes(m.name) ? `${at}: not counted` : '';
      return { n, did, wrong, waits, names: all(m).map((x) => x.name), layers: all(m).length, quiet: !line(lines, 'while Update file') && !c.edited.length };
    };
  };
  for (const def of ['tab-item', 'text-field'] as const) {
    const now = figmaAnatomySet(componentDefs.find((d) => d.id === def)!, { swapTarget: SWAP_TARGET }).filter((p) => JSON.stringify(p).includes(def === 'tab-item' ? '"focusRing"' : '"caret"')).slice(0, 1), go = runs(def, now, spaced(now));
    const none = await go(0, 0, 'lifted');
    ok(none.quiet && none.n >= 5 && none.layers >= 5, `each wait/nobody’s edit (${def}): ${none.n} waits inside the variant, ${none.layers} layers, and nothing is named`);
    for (const edit of Object.keys(EDITS)) {
      const wrong: string[] = [];
      let made = 0;
      for (let li = 0; li < none.layers; li++) for (let k = 1; k <= none.n; k++) { const o = await go(k, li, edit); if (!o.did) break; made++; if (o.wrong) wrong.push(o.wrong); }
      ok(made >= none.n && !wrong.length, `each wait/${edit} (${def}): in all ${made} runs the layer stays as it was put, the result names the variant, and the next check counts it (${wrong.length} wrong${wrong.length ? `: ${wrong.slice(0, 4).join('; ')}` : ''})`);
    }
  }
  // #6260: EACH OF PRISM3'S OWN STYLE WRITES, putting a style on and taking one off, with the size or the effects of that same layer
  // changed inside its wait. Mutation: `asStyled` always true → each `own style write/…` but `nobody's edit`.
  const but = (l: readonly AnatomyPlan[], f: (n: any) => void): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: any): void => { f(n); n.children.forEach(walk); }; walk(q.root); return q; });
  const of = (id: string, what: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET }).filter((p) => JSON.stringify(p).includes(what)).slice(0, 1);
  const tag = of('tag', '"textStyle"'), menu = of('menu', '"effectStyle"');
  for (const [what, def, now, older, f] of [
    ['a text style put on', 'tag', tag, restyled(tag), 'setTextStyleIdAsync'], ['a text style taken off', 'tag', but(tag, (n) => { delete n.textStyle; }), tag, 'setTextStyleIdAsync'],
    ['an effect style put on', 'menu', menu, but(menu, (n) => { delete n.effectStyle; }), 'setEffectStyleIdAsync'], ['an effect style taken off', 'menu', but(menu, (n) => { delete n.effectStyle; }), menu, 'setEffectStyleIdAsync'],
  ] as const) {
    const go = runs(def, now as AnatomyPlan[], older as AnatomyPlan[]), none = await go(0, 0, 'sized'), wrong: string[] = [];
    let made = 0;
    for (const [i, w] of none.waits.entries()) if (w.endsWith(f)) for (const edit of ['sized', 'blurred']) {
      const o = await go(i + 1, none.names.indexOf(w.split('.')[0]), edit);
      if (o.did) { made++; if (o.wrong) wrong.push(`${edit}, ${o.wrong}`); }
    }
    ok(none.quiet, `own style write/nobody’s edit (${what}): nothing is named`);
    ok(made > 0 && !wrong.length, `own style write/${what} (${def}): in all ${made} runs a size or a blur given to that layer meanwhile stays, is named and is counted (${wrong.join('; ')})`);
  }
}

console.log('The set itself (#5890)');
/** The set's text property, by the key Figma gave it. */
const textKey = (w: World): string => Object.entries((w.set as any).componentPropertyDefinitions as Record<string, { type: string }>).find(([, d]) => d.type === 'TEXT')![0];
{
  const go = async (edit: boolean) => {
    const w = await world(plansOlder), key = textKey(w);
    recordMade(w.set, plansOlder, []);   // #6417: so the default is on record as the one Prism3 wrote
    let fired = false;
    const pre = await previewUpdate(w.host, [target]);
    const save = (w.host as any).saveVersionHistoryAsync;
    (w.host as any).saveVersionHistoryAsync = async (...a: unknown[]) => { if (edit && !fired) { fired = true; (w.set as any).editComponentProperty(key, { defaultValue: 'Mine' }); } return save?.(...a); };
    const r = await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { chunk: 1, yieldTo: async () => {} });
    return { now: (w.set as any).componentPropertyDefinitions[key]?.defaultValue as string, lines: applyVerdict(r).lines, due: !Object.keys(ledgerAfter(r.outcomes, () => ({} as never))).length };
  };
  const plain = await go(false), mine = await go(true);
  ok(plain.now !== 'Older' && !line(plain.lines, 'property left'), `property/control: with nobody editing, the update moves the label’s default (${plain.now})`);
  // Mutation: `asChecked` always true → `property/kept`.
  ok(mine.now === 'Mine' && line(mine.lines, '1 property left').includes(LEFT) && mine.due, `property/kept: a default somebody typed since the check stays, is named, and the set stays due (${mine.now}; ${line(mine.lines, 'property left')})`);
}
{
  // A variant's own prototype links, changed after the build wrote them. Mutation: `theirs` dropped from `writeSetReactions` → `links/kept`.
  const w = await world(), m = w.members[0];
  const mine = [{ trigger: { type: 'ON_CLICK' }, actions: [{ type: 'BACK' }] }];
  for (const x of w.members) await (x as any).setReactionsAsync([]);
  for (const x of w.members) { const b = JSON.parse(x.getSharedPluginData('prism3', 'memberAsBuilt')); delete b.reactions; x.setSharedPluginData('prism3', 'memberAsBuilt', JSON.stringify(b)); }
  const { lines } = await run(w, { at: 6, edit: () => { void (m as any).setReactionsAsync(mine); } });
  ok(JSON.stringify((m as any).reactions).includes('BACK') && line(lines, KEPT).includes(m.name), `links/kept: a prototype link set meanwhile stays, and is named (${JSON.stringify((m as any).reactions)})`);
  ok(JSON.stringify((w.members[1] as any).reactions).includes('NODE'), 'links/others: the other variants still get theirs');
}
{
  // A variant with no as-built record is brought to the plan with Overwrite (#7098), so an edit found on it has to give it one.
  const w = await world(), m = w.members[8];
  m.setSharedPluginData('prism3', 'memberAsBuilt', '');
  await run(w, { at: 3, edit: () => { m.strokes = RED; }, choices: { handEdits: 'overwrite' } });
  const n = await check(w);
  await run(w, {});
  ok(n.edited.join() === m.name && red(m) && wrote(m), `no record/kept: an edit on a variant with no record is counted by the next check, and the next run keeps it (${n.edited.join()})`);
}
{
  // Stopped after the edit: the variant was written and never finished. #5891 left this case to #5890.
  // Mutation: `leaveMember` with no `during` → `stop/counted`.
  const w = await world(), a = w.members[0], b = w.members[9];
  const pre = await previewUpdate(w.host, [target]);
  let k = 0;
  await applyUpdate(w.host, w.api, [target], previewHashOf(pre), { chunk: 1, yieldTo: async () => { if (++k === 3) { a.strokes = RED; b.strokes = RED; } if (k === 5) throw new Error('the host stopped'); } });
  const n = await check(w);
  ok([a, b].every((m) => n.edited.includes(m.name)) && n.edited.length === 2, `stop/counted: after a stop, an edit made while it ran is counted on a variant already written, and on one it hadn’t reached (${n.edited.length})`);
  await run(w, {});
  ok(red(a) && red(b) && [a, b].every(wrote), 'stop/kept: and the next run finishes both around it');
}

console.log('An undo while it runs (#5890)');
{
  // Figma's undo takes Prism3's writes and its marks back together. Mutation: `lost` not reading the mark → `undo/not stamped`.
  const w = await world(), m = w.members[0];
  const was = { bound: JSON.stringify(m.boundVariables), mark: '', content: JSON.stringify(named(m, 'content').boundVariables) };
  const { lines, r } = await run(w, { at: 4, edit: () => {
    for (const [n, b] of [[m, was.bound], [named(m, 'content'), was.content]] as const) { const v = JSON.parse(b) as Record<string, unknown>; for (const k of Object.keys(v)) (n.boundVariables as Record<string, unknown>)[k] = v[k]; }
    m.setSharedPluginData('prism3', UPDATING_KEY, was.mark);
  } });
  const n = await check(w);
  ok(r.outcomes[0].updated.length === 9 && line(lines, LEFT).includes(m.name), `undo/named: the variant an undo took back is named, not counted as updated (${line(lines, LEFT)})`);
  ok(n.p.states.find((s) => s.member === m.name)?.state !== 'current', 'undo/not stamped: and the next check offers it');
}

console.log('A variant somebody else adds first (#5894)');
for (const at of ['before it is built', 'after it is built'] as const) {
  // Mutations: the read before a build dropped → `added before/not built`; the read before the append dropped → `added after/once`.
  const w = await world(plansWas.slice(0, 7));
  const theirs = w.api.createComponentFromNode(w.api.createFrame()) as Layer;
  const planned = (await previewUpdate(w.host, [target])).sets[0].adds;
  theirs.name = planned[1].split(', ').reverse().join(', ');
  const { lines, r, v } = await run(w, { at: at === 'before it is built' ? 2 : 10, edit: () => { w.set.appendChild(theirs); } });
  const key = (x: string): string => x.split(', ').sort().join();
  const same = w.set.children.filter((c) => key(c.name) === key(planned[1]));
  ok(planned.length === 3 && same.length === 1 && same[0] === theirs && w.set.children.length === 10, `added ${at}/once: the variant is in the set once, and it is theirs (${w.set.children.length} variants)`);
  ok(r.outcomes[0].added === 2 && line(lines, TWICE).includes(planned[1]), `added ${at}/named: two are added, and the result names the third (${v.headline}; ${line(lines, TWICE)})`);
  ok(w.page.children.filter((c) => c.type === 'COMPONENT').length === 0, `added ${at}/nothing left over: the one this run built isn’t left on the page`);
}
{
  // #6873: AN UPDATE THAT FAILS WITH ITS NEW VARIANTS BUILT and not yet in the set DELETES NOTHING, since no read of a variant shows
  // everything a person can change on it. Somebody works in each of the three: a layer added while one is still being built, one renamed
  // and described, one with new words. All stay as they left them, in the marked frame, and the result names the frame.
  // Mutations: any of the failed run's nodes removed in `applyComponentPlan`'s catch → `failed/kept`; `leftInFile` not said → `failed/named`.
  const w = await world(plansWas.slice(0, 7));
  let inner: Layer | undefined;
  const news = (): Layer[] => w.page.children.filter((c) => c.type === 'COMPONENT') as unknown as Layer[], make = w.api.createText;
  // The wait for a text's style, inside the second new variant: its frames are on the page, and it is no component yet.
  w.api.createText = () => {
    const t = make(), style = t.setTextStyleIdAsync;
    if (news().length === 1) Object.defineProperty(t, 'setTextStyleIdAsync', { configurable: true, writable: true, enumerable: false, value: async (id: string) => { await style.call(t, id); inner ??= badge(w, w.page.children.find((c) => c.type === 'FRAME' && c !== inner) as unknown as Layer); } });
    return t;
  };
  const { lines, r } = await run(w, { at: 10, edit: () => {
    const [, b, c] = news();
    b.name = 'Kind=mine'; (b as any).description = 'My words'; (text(c) as any).characters = 'My label';
    throw new Error('Figma stopped here');
  } });
  const tops = w.page.children.filter((c) => c.type !== 'COMPONENT_SET') as unknown as Layer[], frame = tops[0], [a, b, c] = frame?.children ?? [];
  const up = (n: Layer | undefined): Layer | undefined => { let p = n; while (p && p.parent && p.parent !== frame) p = p.parent; return p; };
  ok(tops.length === 1 && frame.children.length === 3 && !!inner && !inner.removed && frame.children.includes(up(inner)!) && [a, b, c].some((x) => x.name === 'Kind=mine' && (x as any).description === 'My words') && [a, b, c].some((x) => (text(x) as any)?.characters === 'My label') && w.set.children.length === 7,
    `failed/kept: every new variant stays, with what somebody did in it, in the marked frame (${tops.map((t) => `${t.name}: ${t.children.map((x) => x.name.slice(0, 40)).join(' / ')}`).join('; ')}; the added layer ${inner ? 'in place' : 'never added'})`);
  const parked = line(lines, 'reached the file');
  ok(r.outcomes[0].stopped === 'Error: Figma stopped here' && parked.startsWith('tag: 3 nodes') && parked.includes(frame?.name) && !/undo removes/.test(parked), `failed/named: the result says what is in the file and names the frame (${parked})`);
}
{
  const w = await world();
  const page = w.page, api = w.api;
  w.set.remove(); page.children.splice(0);
  // Two builds of the same set: the second person's lands while this one is still building.
  let k = 0;
  const r = await applyComponentPlan(plans, api, { chunk: 1, yieldTo: async () => { if (++k === 4) await applyComponentPlan(plans.slice(0, 6), api, { yieldTo: async () => {} }); } });
  const sets = page.children.filter((c) => c.type === 'COMPONENT_SET') as unknown as Layer[];
  ok(sets.length === 1 && sets[0].children.length === 10 && new Set(sets[0].children.map((c) => c.name)).size === 10, `two builds/one set: this build joins the set the other made, and each variant is there once (${sets.map((s) => s.children.length).join(' + ')}; ${r.added} added)`);
}

console.log('Nobody editing, every set (#5890)');
{
  // JOB 172 OF #6142, on a real file: Button built at Comfortable, updated to Compact, nobody touching it. Six variants were left
  // as changed by somebody: every pending one of one size with no icon. Its spinner is pinned to the middle, its button
  // changed width by an odd amount, and Figma stands a pinned layer on a whole pixel, so it was half a pixel from the
  // arithmetic. The real pixels: the space ladder, the icon sizes, and each label's width in its style. The minimum widths
  // are three brands' settings, since which size changes by an odd amount depends on it.
  // `each write`: Figma settles after every write and starts the next from the whole pixel, so the halves add up. `inside a wait`:
  // the label takes its size as its style lands. Mutations: `theirs` comparing the place across Prism3's own writes → `each write`;
  // no pixel allowed (`d || own ? 1.02 : 0.02`) → `inside a wait`.
  const px = (v: string): number | undefined => { const m = /space\/(\d+)$/.exec(v); return m ? Number(m[1]) * 0.08 : ({ 'icon/size/2xs': 16, 'icon/size/xs': 18, 'icon/size/sm': 20, 'border-width/hairline': 1 } as Record<string, number>)[v]; };
  const LABEL: Record<string, number> = { small: 39, medium: 45, large: 58 };
  for (const [least, how] of [[1, ''], [1.75, ''], [2.25, ''], [2.25, ', each write'], [1.75, ', inside a wait'], [1, ', label widths in fractions'], [1.75, ', label widths in fractions, inside a wait']] as const) {
    const at = (density: string): AnatomyPlan[] => figmaAnatomySet(materializerFor({ id: 'x', primary: { l: 0.55, c: 0.15, h: 262 }, neutral: { hue: 262, chroma: 0.008 }, density, buttonMinWidthMultiplier: least } as never)(componentDefs.find((d) => d.id === 'button')!), { swapTarget: SWAP_TARGET })
      .filter((p) => p.coord.state === 'pending' && p.coord.surface === 'default');
    const was = at('comfortable'), now = at('compact'), all = [...was, ...now], t: UpdateTarget = { def: 'button', plans: now };
    const w = await world(was, all, true, { layoutModel: true, varPx: Object.fromEntries(all.flatMap((p) => planBoundVars(p.root)).flatMap((v) => (px(v) === undefined ? [] : [[v, how === ', each write' && v.endsWith('space/200') ? 17 : px(v)!]]))) });
    let pinned = 0;
    for (const m of w.members as any[]) {
      const label = named(m, 'label') as any, spinner = named(m, 'spinner') as any;
      const part = how.includes('fractions') ? 0.37 : 0;
      let grown = how.endsWith('inside a wait') ? 7 + part * 2 : 0;
      Object.defineProperty(label, 'width', { configurable: true, get: () => LABEL[/size=(\w+)/.exec(m.name)![1]] + part + grown });
      const style = label.setTextStyleIdAsync;
      Object.defineProperty(label, 'setTextStyleIdAsync', { configurable: true, writable: true, enumerable: false, value: async (id: string) => { await style.call(label, id); grown = 0; } });
      if (spinner?.constraints?.horizontal === 'CENTER') { pinned++; spinner.x = label.x + (label.width - spinner.width) / 2; spinner.y = label.y + (label.height - spinner.height) / 2; }
      if (how === ', each write' && spinner?.constraints?.horizontal === 'CENTER') {
        spinner.x = Math.round(spinner.x);
        const bind = m.setBoundVariable;
        Object.defineProperty(m, 'setBoundVariable', { configurable: true, writable: true, enumerable: false, value: (...a: unknown[]) => { if (spinner.layoutPositioning === 'ABSOLUTE') spinner.x = spinner.x; const out = bind.apply(m, a); if (spinner.layoutPositioning === 'ABSOLUTE') spinner.x = spinner.x; return out; } });
      }
      await writeBaseline(m);   // the real pixels above are what Prism3 built, so the record holds them (#6294)
    }
    const { r } = await run(w, { t });
    ok(pinned >= 9 && !r.outcomes[0].meanwhile && r.outcomes[0].updated.length === now.length && (await check(w, t)).edited.length === 0, `job 172/nobody’s edit (minimum width ${least}${how}): Comfortable to Compact updates all ${now.length} pending Buttons, ${pinned} with the spinner in the middle, and none reads as changed by somebody (${JSON.stringify(r.outcomes[0].meanwhile?.left ?? [])})`);
  }
}
{
  // Figma gives a layer, or a variant, a new id as it settles a set (#1473, #1516). Mutation: `settled` answering the old id → `new id/nobody's edit`.
  const w = await world(), a = w.members[0], b = w.members[1], c = w.members[8], d = w.members[9];
  const { r } = await run(w, { at: 4, edit: () => { named(a, 'content').id = 'N:new-1'; b.id = 'N:new-2'; named(c, 'content').id = 'N:new-3'; d.id = 'N:new-4'; } });
  ok(!r.outcomes[0].meanwhile && r.outcomes[0].updated.length === 10 && w.members.every(wrote), `new id/nobody’s edit: a layer and a variant Figma gives a new id, before and after their turn, aren’t read as changed (${JSON.stringify(r.outcomes[0].meanwhile ?? null).slice(0, 200)})`);
}
{
  // THE OTHER HALF: Prism3's own writes, and what Figma moves with them, are nobody's edit. Every set Prism3 builds, updated
  // from other spacing, with up to six variants of each. Mutation: the first-line pair's write not marked as Prism3's own →
  // `every set/field-message, menu-item`.
  // Mutation: `samePlace` not counting where Figma puts a pinned layer → `every set/…` on both of other spacing.
  for (const from of ['other spacing', 'other spacing, each layout', 'another text style', 'children placed otherwise'] as const) {
  const wrong: string[] = [];
  let sets = 0, variants = 0;
  for (const d of componentDefs) {
    if (!d.figmaProperties) continue;
    const all = figmaAnatomySet(d, { swapTarget: SWAP_TARGET }), step = Math.max(1, Math.floor(all.length / 6));
    const now = d.figmaProperties.emitAsComponents ? all.slice(0, 4) : from === 'other spacing' ? all.filter((_, i) => i % step === 0).slice(0, 6) : [...new Map(all.map((x) => [shapeOf(x), x] as const)).values()].slice(0, 12);
    const older = from === 'children placed otherwise' ? unplaced(now) : from === 'another text style' ? restyled(now) : spaced(now);
    if (d.figmaProperties.emitAsComponents) continue;
    const w = await world(older, [...now, ...older]);
    for (const m of w.members) m.setSharedPluginData('prism3', 'memberStamp', m.getSharedPluginData('prism3', 'memberStamp').replace(/\|[0-9a-f]{16}\|/, '|0000000000000000|'));
    const { r } = await run(w, { t: { def: d.id, plans: now } });
    const o = r.outcomes[0];
    sets++; variants += o?.updated.length ?? 0;
    if (!o || o.meanwhile || o.skipped.length || o.stopped || o.updated.length !== now.length) wrong.push(`${d.id} (${o?.updated.length} of ${now.length}, ${o?.refused}): ${JSON.stringify(o?.meanwhile ?? o?.stopped ?? o?.skipped ?? r.refusedAll)}`);
  }
  ok(sets > 60 && variants > (from === 'other spacing' ? 300 : 200) && !wrong.length, `every set/nobody’s edit (${from}): ${variants} variants of ${sets} sets updated, and none read as changed by somebody (${wrong.slice(0, 5).join('; ')})`);
  }
}
console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
