/**
 * #5419 — AN UPDATE PUTS A CHILD THE PLAN LEAVES IN THE FLOW BACK IN IT.
 *
 *   npx tsx apps/plugin/test-update-unpin.ts
 *
 * Button's "Locked to edges" (`buttonIcons: 'edges'`, #1667) pins its two icons: the executor sets them ABSOLUTE with an
 * edge constraint. Switching the brand back to icons next to the label and running Update file reused those icon layers in
 * place and never set them back, so they stayed pinned, and the readback (which checks only the fields a plan declares)
 * recorded them as built. This suite builds Button at `edges` into the component shim, updates it to the label-adjacent
 * plans, and back.
 *
 *   unpin/…     every icon the edges build pinned reads AUTO again, constraints MIN/MIN (Figma's default), the same layer
 *               updated in place, the apply clean, and the next dry run reads every member current.
 *               Mutation: the executor's in-flow reset (`write-components.ts`, #5419) removed → `unpin/in flow`.
 *   repin/…     the update back to edges pins them again, each on its own edge.
 *   readback/…  `diffAnatomy` fails a child the plan leaves in the flow that the host holds ABSOLUTE, by
 *               `layoutPositioning`, and passes the same member as built. Mutation: the in-the-flow check (`LIFTS`) in
 *               `anatomy-readback.ts` removed → `readback/stale lift`. With only the executor's reset removed and this
 *               check in place, the update's apply reports the stale icons as faults → `unpin/apply clean` too.
 *               `readback/wording` (#5443): the stale pin's line expects AUTO, the owner's wording, never the plan-field names.
 *
 * ONLY WHERE THE BUTTON DRAWS AN EDGE (#5388, owner decision A): "Locked to edges" pins the icons of a filled or outline
 * button. A text button keeps its icons in the flow under both settings, so the arms below pin, unpin and repin the edged
 * members' icons, and hold the text members' icons in the flow throughout. Which appearances draw an edge is typed here.
 *
 * INDEPENDENCE (docs/34): positions and constraints are read off the shim's own nodes and compared to hand-written
 * literals; the plans only say which members the brand gives icons.
 */
import { componentDefs, diffAnatomy, figmaAnatomySet, planBoundVars, planComponentName, planPaintVars, planTextStyles, type AnatomyPlan, type HostNode } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { materializeForBrand } from './src/brand-def';
import { makeShim, type Node, type Page } from './component-shim';
import { hostPorts, previewUpdate, previewVerdict, type UpdateHost } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (c: boolean, m: string): void => { executed++; if (c) console.log(`  ✓ ${m}`); else { failed++; console.log(`  ✗ ${m}`); } };

const def = componentDefs.find((d) => d.id === 'button')!;
const plansAt = (buttonIcons: 'edges' | 'label'): AnatomyPlan[] =>
  figmaAnatomySet(materializeForBrand(def, (buttonIcons === 'edges' ? { buttonIcons } : null) as never), { swapTarget: SWAP_TARGET });
const EDGES = plansAt('edges');
const LABEL = plansAt('label');
const ICONS = ['leadingVisual', 'trailingVisual'];
const planComps = (n: { swapTarget?: string; nestTarget?: string; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];

const world = async (built: AnatomyPlan[]) => {
  const all = [...EDGES, ...LABEL];
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...all.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(all.flatMap((p) => planTextStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...all.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const res = await applyComponentPlan(built, api);
  if (res.misses.length) throw new Error(`premise: button built with ${res.misses.length} miss(es): ${res.misses[0]}`);
  const host = {
    ...api,
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) },
  } as unknown as ApplyHost;
  return { api, host, set: () => page.children.find((n) => n.type === 'COMPONENT_SET') as Node };
};
/** Every icon layer under every member, read off the host: member, name, positioning, constraints, id. */
const icons = (set: Node) => (set.children as Node[]).flatMap((m) => ((m.children as Node[]) ?? [])
  .filter((k) => ICONS.includes(String(k.name)))
  .map((k) => ({ at: `${m.name}/${k.name}`, pos: String(k.layoutPositioning), c: k.constraints as { horizontal?: string; vertical?: string } | null, id: String(k.id) })));
const update = async (w: Awaited<ReturnType<typeof world>>, plans: AnatomyPlan[]) => {
  const pre = await previewUpdate(w.host, [{ def: 'button', plans }]);
  const res = await applyUpdate(w.host, w.api as any, [{ def: 'button', plans }], previewHashOf(pre));
  const again = await previewUpdate(w.host, [{ def: 'button', plans }]);
  return { pre, res, again };
};

const EDGED = /^appearance=(filled|outline)\b/;
{
  const w = await world(EDGES);
  const before = icons(w.set());
  const members = (w.set().children as Node[]).length;
  const edged = before.filter((i) => EDGED.test(i.at));
  const plain = before.filter((i) => !EDGED.test(i.at));
  ok(edged.length > 0 && plain.length > 0 && edged.every((i) => i.pos === 'ABSOLUTE' && (i.c?.horizontal === 'MIN' || i.c?.horizontal === 'MAX')) && plain.every((i) => i.pos === 'AUTO'),
    `premise: the edges build pins every filled and outline icon, and leaves every text icon in the flow (${edged.filter((i) => i.pos === 'ABSOLUTE').length} of ${edged.length} edged pinned; ${plain.filter((i) => i.pos === 'AUTO').length} of ${plain.length} text in the flow)`);
  const pinned = new Set(edged.map((i) => i.at));

  const down = await update(w, LABEL);
  ok((down.pre.sets[0]?.counts.current ?? members) < members, `premise: Button is due after the switch to label-adjacent (${down.pre.sets[0]?.counts.current} of ${members} current)`);
  const after = icons(w.set());
  const stale = after.filter((i) => i.pos !== 'AUTO' || (pinned.has(i.at) && (i.c?.horizontal !== 'MIN' || i.c?.vertical !== 'MIN')));
  ok(after.length === before.length && stale.length === 0,
    `unpin/in flow: every icon the edges build pinned reads AUTO, constraints MIN/MIN, after the update to label-adjacent (${after.length} icon layer(s); stale: ${stale.slice(0, 3).map((i) => `${i.at} ${i.pos} ${JSON.stringify(i.c)}`).join('; ') || 'none'})`);
  const ids = new Map(before.map((i) => [i.at, i.id]));
  ok(after.every((i) => ids.get(i.at) === i.id), `unpin/in place: each icon is the layer the edges build made, updated rather than replaced`);
  const v = applyVerdict(down.res);
  ok(v.ok && (down.res.outcomes[0]?.content ?? []).length === 0,
    `unpin/apply clean: the update reports no fault (${v.headline}; ${(down.res.outcomes[0]?.content ?? []).slice(0, 2).join('; ') || 'no content faults'})`);
  ok(down.again.sets[0]?.counts.current === members && previewVerdict(down.again).headline === '✓ All sets up to date',
    `unpin/current: the next dry run reads every member current (${down.again.sets[0]?.counts.current} of ${members}; ${previewVerdict(down.again).headline})`);

  const up = await update(w, EDGES);
  const back = icons(w.set());
  const wrong = back.filter((i) => (EDGED.test(i.at)
    ? i.pos !== 'ABSOLUTE' || i.c?.horizontal !== (i.at.endsWith('/leadingVisual') ? 'MIN' : 'MAX') || i.c?.vertical !== 'CENTER'
    : i.pos !== 'AUTO'));
  ok(back.length === before.length && wrong.length === 0 && applyVerdict(up.res).ok,
    `repin/pinned: the update back to edges pins every filled and outline icon again, leading MIN and trailing MAX, centered, and leaves every text icon in the flow (${back.length} icon layer(s); wrong: ${wrong.slice(0, 3).map((i) => `${i.at} ${i.pos} ${JSON.stringify(i.c)}`).join('; ') || 'none'}; ${applyVerdict(up.res).headline})`);
  ok(up.again.sets[0]?.counts.current === members, `repin/current: the next dry run reads every member current (${up.again.sets[0]?.counts.current} of ${members})`);
}

{
  const w = await world(LABEL);
  const ports = await hostPorts(w.host as unknown as UpdateHost);
  const m = (w.set().children as Node[]).find((x) => ((x.children as Node[]) ?? []).some((k) => k.name === 'leadingVisual'))!;
  const plan = LABEL.find((p) => planComponentName(p) === m.name)!;
  const clean = diffAnatomy([plan], [m as unknown as HostNode], planComponentName, ports);
  ok(clean.length === 0, `readback/as built: the label-adjacent member reads back clean (${clean.slice(0, 2).map((d) => `${d.path}.${d.field}`).join('; ') || 'no divergence'})`);
  const icon = (m.children as Node[]).find((k) => k.name === 'leadingVisual')!;
  icon.layoutPositioning = 'ABSOLUTE';
  const div = diffAnatomy([plan], [m as unknown as HostNode], planComponentName, ports);
  ok(div.some((d) => d.path.endsWith('/leadingVisual') && d.field === 'layoutPositioning' && d.actual === 'ABSOLUTE'),
    `readback/stale lift: an icon the plan leaves in the flow, held ABSOLUTE, fails by layoutPositioning (${div.map((d) => `${d.path}.${d.field}: ${d.actual}`).join('; ') || 'no divergence'})`);
  // #5443 (owner, 2026-12-15): the report's line is `…leadingVisual.layoutPositioning: ABSOLUTE (Prism3 expects AUTO)`,
  // the shape of every other line (update-apply's `field: actual (Prism3 expects expected)`), so `expected` is AUTO and
  // names none of the plan fields that lift a child.
  const stale = div.find((d) => d.path.endsWith('/leadingVisual') && d.field === 'layoutPositioning');
  ok(stale?.expected === 'AUTO',
    `readback/wording: a stale pin expects AUTO, with no plan-field names (${stale ? `${stale.field}: ${stale.actual} (Prism3 expects ${stale.expected})` : 'no divergence'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
