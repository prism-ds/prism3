/**
 * #6945 — AN UPDATE LEAVES A SHADOW LINK AS IT IS, AND FINISHES.
 *
 *   npx tsx apps/plugin/test-update-shadow-link.ts
 *
 * Where a brand's shadow styles are linked to variables, a member that uses one reports `effects` in its
 * `boundVariables`. The update removes links the plan no longer lists, and `effects` is not one `setBoundVariable`
 * takes: Figma throws. Update file stopped at Dialog, and nothing after it ran.
 *
 *   premise/…   Dialog is built, `effects`, `layoutGrids` and one field the plan does not list are linked on every
 *               member, and the plans then drop a link, so every member is due.
 *   left/…      the update finishes with no fault, the shadow and layout grid links are the same ones, and the link
 *               the plan dropped is removed (so the skip is for those keys only).
 *               Mutation: the skip (`NOT_UNBINDABLE`, `write-components.ts`) removed → `left/clean`.
 *   refused/…   a link the host refuses to remove for a reason not listed here is one reported line, not a stop.
 *               Mutation: the `catch` around the unbind removed → `refused/finishes`.
 *
 * INDEPENDENCE (docs/34): the shim refuses the field names on its own list, typed there from Figma's typings, and the
 * links are read off the shim's nodes and compared with literals typed here.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { applyComponentPlan } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { makeShim, type Node, type Page } from './component-shim';
import { previewUpdate, type UpdateHost } from './src/update-plan';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';

let failed = 0, executed = 0;
const ok = (c: boolean, m: string): void => { executed++; if (c) console.log(`  ✓ ${m}`); else { failed++; console.log(`  ✗ ${m}`); } };

const def = componentDefs.find((d) => d.id === 'dialog')!;
const BUILT = figmaAnatomySet(def, { swapTarget: SWAP_TARGET });
/** The root link the newer plans drop, typed here: Dialog's root binds it in every member (the premise checks). */
const DROPPED = Object.keys(BUILT[0]!.root.bound)[0]!;
const NEWER: AnatomyPlan[] = BUILT.map((p) => { const bound = { ...p.root.bound }; delete bound[DROPPED]; return { ...p, root: { ...p.root, bound } }; });
const planComps = (n: { swapTarget?: string; nestTarget?: string; children?: unknown[] }): string[] => [
  ...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []),
  ...((n.children ?? []) as (typeof n)[]).flatMap(planComps),
];

const SHADOW = [{ type: 'VARIABLE_ALIAS', id: 'V:shadow' }];
const GRID = [{ type: 'VARIABLE_ALIAS', id: 'V:grid' }];

/** `refuses`: a key the host will not unbind, set on each member after the build. */
const run = async (extra: Record<string, unknown>, refuses?: string) => {
  const page: Page = { children: [] };
  const api = makeShim({
    vars: [...new Set([...BUILT.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0'])],
    styles: [...new Set(BUILT.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(BUILT.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', 'icon/close', ...BUILT.flatMap((p) => planComps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
    componentProps: { 'flush-icon-button': { 'swap icon#9:1': { type: 'INSTANCE_SWAP', defaultValue: 'icon/close' } } },
  } as never) as any;
  const res = await applyComponentPlan(BUILT, api);
  if (res.misses.length) throw new Error(`premise: dialog built with ${res.misses.length} miss(es): ${res.misses[0]}`);
  const host = {
    ...api,
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) },
  } as unknown as ApplyHost;
  const members = (page.children.find((n) => n.type === 'COMPONENT_SET') as Node).children as Node[];
  const had = members.every((m) => DROPPED in (m.boundVariables as object));
  for (const m of members) {
    Object.assign(m.boundVariables as object, extra);
    const real = (m.setBoundVariable as (f: string, v: unknown) => void).bind(m);
    if (refuses) m.setBoundVariable = (f: string, v: unknown) => { if (f === refuses) throw new Error(`in setBoundVariable: refused "${f}"`); real(f, v); };
  }
  const pre = await previewUpdate(host as unknown as UpdateHost, [{ def: 'dialog', plans: NEWER }]);
  let res2: Awaited<ReturnType<typeof applyUpdate>> | null = null, threw = '';
  try { res2 = await applyUpdate(host, api, [{ def: 'dialog', plans: NEWER }], previewHashOf(pre)); }
  catch (e) { threw = (e as Error).message; }
  const faults = res2 ? (res2.outcomes[0]?.content ?? []) : [];
  const misses: string[] = res2 ? (res2.outcomes[0]?.misses ?? []).map((m) => JSON.stringify(m)) : [];
  const said = res2 ? applyVerdict(res2) : null;
  return { members, had, pre, res: res2, threw, faults, misses, said, text: JSON.stringify(res2) };
};

{
  const r = await run({ effects: SHADOW, layoutGrids: GRID });
  ok(r.members.length > 0 && r.had && (r.pre.sets[0]?.counts.current ?? r.members.length) === 0,
    `premise/due: ${r.members.length} Dialog member(s), each linking ${DROPPED}, all due under the newer plans (${r.pre.sets[0]?.counts.current} current)`);
  const stopped = /failed validation/.test(`${r.threw} ${r.text}`);
  ok(!r.threw && !stopped && !!r.said?.ok && r.faults.length === 0,
    `left/clean: the update finishes with no fault (${r.threw || r.said?.headline}; ${r.faults.slice(0, 2).join('; ') || (stopped ? r.text.slice(0, 200) : 'no content faults')})`);
  const lost = r.members.filter((m) => { const b = m.boundVariables as { effects?: unknown; layoutGrids?: unknown }; return JSON.stringify(b.effects) !== JSON.stringify(SHADOW) || JSON.stringify(b.layoutGrids) !== JSON.stringify(GRID); });
  ok(lost.length === 0, `left/kept: every member still holds its shadow and layout grid links (${lost.length} lost)`);
  const still = r.members.filter((m) => DROPPED in (m.boundVariables as object));
  ok(still.length === 0, `left/dropped: ${DROPPED}, which the newer plans no longer list, is removed from every member (${still.length} still linked)`);
}

{
  // A key the executor's skip does not name, refused by the host.
  const r = await run({ unheardOf: SHADOW }, 'unheardOf');
  ok(!r.threw && !!r.res && !/stopped/.test(r.said!.headline), `refused/finishes: a refused unbind does not stop the update (${r.threw || r.said?.headline})`);
  ok(r.misses.some((f) => f.includes('unheardOf -> link not removed')), `refused/said: the report names the link it could not remove (${r.misses[0] ?? 'no misses'})`);
}

console.log(`${failed ? `\n${failed} failed` : '\nall passed'} — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
