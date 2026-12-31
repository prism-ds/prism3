/**
 * THREE EDITS OF THREE KINDS, ALL KEPT BY ONE UPDATE: one made while the set was built (#6139), a layer moved after it (#6294), and a
 * size given to a label while the update was styling that same label (#6260).
 *
 *   npx tsx apps/plugin/test-edits-together.ts
 *
 * Each has a suite of its own. They share the record a build leaves, the watch a run keeps and `asked`, so this holds them in one run:
 * on three variants, and all on a fourth. A real build and real updates, in the component shim.
 *
 * INDEPENDENCE (docs/34): each edit is typed here and read off the shim's own nodes.
 *
 * Mutations, each failing by name:
 *   · a build with no watch (`createRunEdits()` in `write-components.ts`) → `build/named`, `check/listed`, `update/kept`;
 *   · `place` not compared (`baselineDiff`) → `check/listed`, `update/kept`;
 *   · a style write excusing what a style sets (`asStyled` always true) → `update/kept`, `update/named`, `next check/listed`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { figmaInstances, makeShim, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { UPDATING_KEY } from './src/member-baseline';
import { NS } from './src/persist-figma';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { previewUpdate } from './src/update-plan';
import { applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const say = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) say(...a); };
const ok = (cond: boolean, label: string): void => {
  executed++;
  if (cond) say(`  ✓ ${label}`);
  else { failed++; console.error(`  ✗ ${label}`); }
};

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim's nodes and the plan's, read by name
const part = (n: Any, name: string): Any => { for (const c of n.children ?? []) { if (c.name === name) return c; const d = c.type === 'INSTANCE' ? undefined : part(c, name); if (d) return d; } return undefined; };
const comps = (n: Any): string[] => [...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => String(o.value)), ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...n.children.flatMap(comps)];

const now = figmaAnatomySet(componentDefs.find((d) => d.id === 'tab-item')!, { swapTarget: SWAP_TARGET }).filter((p) => part(p.root, 'focusRing') && part(p.root, 'label')?.textStyle).slice(0, 5);
const styles = [...new Set(now.flatMap((p) => planTextStyles(p.root)))], OTHER = 'label/elsewhere';
/** The same variants with no space at their sides and the label in another style, so an update writes each and styles its label. */
const older = now.map((p) => { const q = JSON.parse(JSON.stringify(p)) as AnatomyPlan; const walk = (n: Any): void => { for (const k of Object.keys(n.bound ?? {})) if (/^(padding|itemSpacing)/.test(k)) n.bound[k] = 'space/0'; if (n.textStyle) n.textStyle = OTHER; n.children.forEach(walk); }; walk(q.root); return q; });

const page: Page = { children: [] }, all = [...now, ...older];
const shim = makeShim({
  vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...styles, OTHER], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => comps(p.root))])], page, liveRoot: true, identities: true, scaleConstrained: true, pinsFollow: true, wrapNode: figmaInstances(page),
}) as Any;
const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
const target = (plans: AnatomyPlan[]) => [{ def: 'tab-item', plans }];
const checked = async (plans: AnatomyPlan[]) => { const p = await previewUpdate(host, target(plans)); return { p, listed: p.sets[0]!.states.filter((s) => s.state === 'handEdited').map((s) => s.member).sort() }; };
const update = async (plans: AnatomyPlan[]) => { const { p, listed } = await checked(plans); const r = await applyUpdate(host, shim, target(plans), previewHashOf(p), { choices: { handEdits: 'keep' }, chunk: 1, yieldTo: async () => {} }); return { listed, r, lines: applyVerdict(r).lines }; };
const same = (a: readonly string[], b: readonly string[]): boolean => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

say('A build edit, a moved layer and an edit made while styling, in one update (#6139, #6294, #6260)');
const RED = [{ type: 'SOLID', color: { r: 0.8, g: 0.1, b: 0.1 }, opacity: 1, visible: true }];
/** What each edit leaves, read off the variant. */
const built = (m: Any): boolean => JSON.stringify(m.strokes).includes('"r":0.8'), moved = (m: Any): boolean => { const r = part(m, 'focusRing'); return r.x === 7 && r.y === 9; }, sized = (m: Any): boolean => part(m, 'label').fontSize === 77;

// 1. While the set is built: a red stroke on the first and the fourth, once it is on the page.
const setNow = (): Any => page.children.find((n) => n.type === 'COMPONENT_SET');
let edited = false;
const b = await applyComponentPlan(older, shim, { chunk: 1, yieldTo: async () => { if (edited || !setNow()) return; edited = true; for (const i of [0, 3]) setNow().children[i].strokes = RED; } });
const [A, B, C, D, E] = setNow().children as Any[], at = (...l: Any[]): string[] => l.map((m) => m.name);
ok(!!E && edited && same(b.meanwhile?.kept ?? [], at(A, D)) && built(A) && built(D), `build/named: the build keeps the stroke on two variants, and names them alone (${JSON.stringify(b.meanwhile)})`);

// 2. After it: a focus ring moved, on the second and the fourth.
for (const m of [B, D]) { const r = part(m, 'focusRing'); r.x = 7; r.y = 9; }
const before = (await checked(now)).listed;
ok(same(before, at(A, B, D)), `check/listed: the check lists the stroke and the moved ring, on three variants (${before.length})`);

// 3. While the update styles the label: another size on that same label, on the third and the fourth. Figma takes the style off.
const during: string[] = [];
for (const m of [C, D]) {
  const label = part(m, 'label'), style = label.setTextStyleIdAsync;
  Object.defineProperty(label, 'setTextStyleIdAsync', { configurable: true, writable: true, enumerable: false, value: async (id: string) => {
    await style.call(label, id);
    if (during.includes(m.name) || !m.getSharedPluginData(NS, UPDATING_KEY)) return;
    during.push(m.name); label.fontSize = 77; label._textStyleId = label.textStyleId = '';
  } });
}
const pad = (m: Any): string => JSON.stringify([m, part(m, 'content')].map((n) => n?.boundVariables)), was = [A, B, C, D, E].map(pad);
const one = await update(now), left = one.r.outcomes[0]!.meanwhile;
ok(same(during, at(C, D)) && [A, B, C, D, E].every((m, i) => pad(m) !== was[i]), `update/premise: the update writes all five variants, and both sizes are given inside its own style write (${during.length})`);
ok(built(A) && moved(B) && sized(C), `update/kept: the stroke, the moved ring and the size all stay (${built(A)}, ${moved(B)}, ${sized(C)})`);
ok(built(D) && moved(D) && sized(D), `update/kept, all on one: the variant with all three keeps all three (${built(D)}, ${moved(D)}, ${sized(D)})`);
ok(same([...new Set([...(left?.left ?? []), ...(left?.kept ?? [])])], at(C, D)) && at(C, D).every((n) => one.lines.some((l) => l.includes(n))), `update/named: the result names the two whose label changed as it ran, and no other (${JSON.stringify(left)})`);

const after = (await checked(now)).listed;
ok(same(after, at(A, B, C, D)), `next check/listed: the check after lists all four, and not the one nobody touched (${after.length})`);

// 4. Two more updates, there and back, which write the variants around the edits.
for (const [what, plans] of [['back', older], ['again', now]] as const) {
  await update(plans);
  ok(built(A) && moved(B) && sized(C) && built(D) && moved(D) && sized(D), `later update/${what}: every edit is still there`);
}

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
