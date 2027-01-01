/**
 * ONE EDIT EACH OF FIVE FIXES PROTECTS, IN ONE FILE (#7099, #7096, #7062, #7139, #7117). Each has a suite of its own. They share the record an update
 * leaves, the watch a run keeps and the code that draws an icon, so this holds them through two updates, each over both sets.
 *
 *   npx tsx apps/plugin/test-icon-edits-together.ts
 *
 * Search field's icons are each one combined shape, and Spinner's ring is a drawing of two. A real build and real updates, in the component shim.
 *
 * INDEPENDENCE (docs/34): each edit is typed here and read off the shim's own nodes.
 *
 * Mutations, each failing its own line, in the check before or after each update:
 *   · the settings not compared (`settingsMoved` empty) → `#7099`; the combined shapes not compared, or not put back in the record (`finishUpdated`) → `#7096`;
 *   · an icon's color left out of a look (`iconInk`) → `#7062`; a drawn icon's edited shapes not looked for (`mine` empty) → `#7139`; `mayRedraw` always true → `#7117`.
 */
import './fast-yield';
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { figmaInstances, makeShim, type Page } from './component-shim';
import { SWAP_TARGET } from './src/build-deps';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { previewUpdate } from './src/update-plan';
import { applyComponentPlan } from './src/write-components';

let failed = 0, executed = 0;
const say = console.log;
console.log = (...a: unknown[]) => { if (!String(a[0]).startsWith('[prism3')) say(...a); };
const ok = (cond: boolean, label: string): void => { executed++; if (cond) say(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any -- the shim's nodes and the plan's, read by name
const nodes = (n: Any): Any[] => [n, ...(n.type === 'INSTANCE' && n.mainComponent ? [] : n.children ?? []).flatMap(nodes)];
const part = (m: Any, name: string): Any => nodes(m).find((n) => n.name === name);
const solid = (r: number): Any[] => [{ type: 'SOLID', visible: true, opacity: 1, blendMode: 'NORMAL', color: { r, g: 0, b: 0 } }], OWN = solid(0), RED = solid(1);
const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
const field = plansOf('search-field').filter((p) => p.size === 'medium').slice(0, 5), ring = plansOf('spinner');
/** The same with the field's gap gone, and the ring drawn otherwise, so each update writes every variant and draws every ring again. */
const other = (l: AnatomyPlan[]): AnatomyPlan[] => l.map((p) => { const q = JSON.parse(JSON.stringify(p)) as Any; for (const n of nodes(q.root)) { if (n.name === 'control' && n.bound?.itemSpacing) n.bound.itemSpacing = 'space/0'; if (n.type === 'GLYPH') n.glyphSvg = n.glyphSvg.replace(/ d="[^"]*"/g, ' d="M0 0L12 0L12 6L0 6Z"'); } return q; });

const page: Page = { children: [] }, all = [...field, ...ring];
const shim = makeShim({
  vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])], styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(all.flatMap((p) => planEffectStyles(p.root)))],
  comps: [...new Set([SWAP_TARGET, ...all.flatMap((p) => nodes(p.root).flatMap((n) => [n.swapTarget, n.nestTarget, ...(n.nestOverrides ?? []).filter((o: Any) => o.type === 'INSTANCE_SWAP').map((o: Any) => o.value)]))])].filter((c): c is string => !!c),
  page, liveRoot: true, identities: true, scaleConstrained: true, wrapNode: figmaInstances(page), combinedShapes: (name: string) => (name.startsWith('icon/') ? OWN : undefined),
} as Any) as Any;
await applyComponentPlan(field, shim);
await applyComponentPlan(ring, shim);
const host = { ...shim, root: { ...shim.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : shim.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
const setOf = (id: string): Any => page.children.find((n: Any) => n.type === 'COMPONENT_SET' && n.name === id);
const targets = (to: 'other' | 'same') => [{ def: 'search-field', plans: to === 'other' ? other(field) : field }, { def: 'spinner', plans: to === 'other' ? other(ring) : ring }];
const listed = async (to: 'other' | 'same'): Promise<string[]> => (await previewUpdate(host, targets(to))).sets.flatMap((s) => s.handEdits.map((h) => h.member)).sort();

const [blended, reset, late] = [0, 1, 4].map((i) => setOf('search-field').children[i]), [shaped, noted, both] = setOf('spinner').children as Any[];
const shape = (m: Any): Any => part(m, 'leadingVisual').findAll((x: Any) => x.type === 'BOOLEAN_OPERATION')[0], drawn = (m: Any): Any[] => part(m, 'ringGlyph').children;
const NOTE = [{ label: 'Ask first' }], track = drawn(shaped)[0], arc = drawn(noted)[1], pair = [...drawn(both)];
part(blended, 'content').blendMode = 'MULTIPLY';
shape(reset).fills = OWN;
track.opacity = 0.4;
arc.annotations = NOTE;
pair[0].opacity = 0.4; pair[1].annotations = NOTE;
const calm = [2, 3].map((i) => setOf('search-field').children[i]);

say('One edit each of five fixes protects, through two updates (#7099, #7096, #7062, #7139, #7117)');
const before = [blended, reset, shaped, both].map((m) => m.name).sort(), after = [...before, late.name].sort();
for (const [n, to] of [['first', 'other'], ['second', 'same']] as const) {
  const names = await listed(to), want = n === 'first' ? before : after;
  ok(JSON.stringify(names) === JSON.stringify(want), `${n}/listed: the check names the ${want.length} variants edited, and no other (${names.length})`);
  let k = 0;
  const t = targets(to), r = await applyUpdate(host, shim, t, previewHashOf(await previewUpdate(host, t)), { choices: { handEdits: 'keep' }, chunk: 1, yieldTo: async () => { if (n === 'first' && ++k === 2) shape(late).fills = RED; } });
  const lines = applyVerdict(r).lines;
  ok(part(blended, 'content').blendMode === 'MULTIPLY', `${n}/a blend mode (#7099): stays (${part(blended, 'content').blendMode})`);
  ok(JSON.stringify(shape(reset).fills) === JSON.stringify(OWN), `${n}/a combined shape in the icon's own color (#7096): stays`);
  ok(JSON.stringify(shape(late).fills) === JSON.stringify(RED) && (n === 'second' || lines.some((l) => l.includes(late.name))), `${n}/an icon colored while the update ran (#7062): stays, and the result names it`);
  ok(drawn(shaped)[0] === track && track.opacity === 0.4, `${n}/a shape of a drawn icon (#7139): keeps its opacity, and its drawing (${track.opacity})`);
  ok(drawn(noted)[1] === arc && JSON.stringify(arc.annotations) === JSON.stringify(NOTE) && (n === 'second' || lines.some((l) => l.includes(noted.name) && l.includes('annotation'))), `${n}/a note on a drawn icon's shape (#7117): stays, and the result says why`);
  ok(drawn(both)[0] === pair[0] && drawn(both)[1] === pair[1] && pair[0].opacity === 0.4 && JSON.stringify(pair[1].annotations) === JSON.stringify(NOTE), `${n}/both on one drawing (#7139, #7117): both stay`);
  const gap = calm.map((m) => JSON.stringify(part(m, 'control').boundVariables.itemSpacing).includes('space/0"')), rest = setOf('spinner').children.slice(3);
  ok(gap.every((g) => g === (to === 'other')) && r.outcomes.every((o) => !o.stopped && !o.refused) && rest.length > 0, `${n}/the rest: the variants nobody touched take the update (${gap.join()})`);
}
const end = await listed('other');
ok(JSON.stringify(end) === JSON.stringify(after), `after/listed: the next check still names those five alone (${end.length})`);

console.log(failed ? `\n✗ ${failed} of ${executed} failed` : `\n✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
