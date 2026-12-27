/**
 * WHAT THE CHECK MISREAD ON A FILE AN OLDER PRISM3 BUILT (#5903), over the component stand-in.
 *
 *   npx tsx apps/plugin/test-check-misreads.ts
 *
 *   · #5903: the file's `icon/size/xs` still holds the 16px it had before Prism3 gave the name to 18px. A set that needs no
 *     other new icon size was updated onto it, and its medium icons came out at 16px. It is refused until Theme has run.
 *
 * INDEPENDENCE (docs/34): the old and new sizes are typed here.
 *
 * Mutations this fails by name: the reused name not taken for missing → `#5903 before Theme`; its size not compared →
 * `#5903 after Theme`; any variable of that name taken for missing → `#5903 new file`.
 */
import { componentDefs, figmaAnatomySet, planBoundVars, planComponentName, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import { applyComponentPlan, STAMP_KEY } from './src/write-components';
import { SWAP_TARGET } from './src/build-deps';
import { applyUpdate, applyVerdict, previewHashOf, type ApplyHost } from './src/update-apply';
import { previewUpdate, type UpdateTarget } from './src/update-plan';
import { makeShim, type Node, type Page } from './component-shim';

let failed = 0, executed = 0;
const ok = (cond: boolean, label: string): void => { executed++; if (cond) console.log(`  ✓ ${label}`); else { failed++; console.error(`  ✗ ${label}`); } };
const log = console.log;
console.log = (...a: unknown[]) => { if (typeof a[0] === 'string' && a[0].startsWith('[prism3')) return; log(...a); };

const plansOf = (id: string): AnatomyPlan[] => figmaAnatomySet(componentDefs.find((d) => d.id === id)!, { swapTarget: SWAP_TARGET });
type P = AnatomyPlan['root'];
const comps = (n: P): string[] => [...(n.swapTarget ? [n.swapTarget] : []), ...(n.nestTarget ? [n.nestTarget] : []), ...((n.children ?? []) as P[]).flatMap(comps)];
const world = async (plans: AnatomyPlan[], px: Record<string, number>) => {
  const page: Page = { children: [] };
  const vars = new Set([...plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]), 'space/0']);
  const api = makeShim({
    vars: [...vars], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))], effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))],
    comps: [...new Set([SWAP_TARGET, 'focus-ring', ...plans.flatMap((p) => comps(p.root))])],
    page, liveRoot: true, identities: true, scaleConstrained: true,
  }) as any;
  const built = await applyComponentPlan(plans, api);
  if (built.misses.length) throw new Error(`premise: ${built.misses[0]}`);
  // Each icon size reads the px it is given, as Figma's variable does; `null` for one the file doesn't have.
  const local = async (): Promise<unknown[]> => ((await api.variables.getLocalVariablesAsync()) as { name: string }[]).flatMap((v) => {
    const k = Object.keys(px).find((x) => v.name.endsWith(`/${x}`));
    return [k ? Object.create(v, { valuesByMode: { value: { m: px[k] } } }) : v];
  }).concat(Object.entries(px).filter(([k]) => !vars.has(k)).map(([k, v]) => ({ id: `V:${k}`, name: `prism3/${k}`, valuesByMode: { m: v } })));
  const host = { ...api, variables: { ...api.variables, getLocalVariablesAsync: local },
    root: { ...api.root, findAllWithCriteria: (c: { types: string[] }) => (c.types.length === 1 && c.types[0] === 'COMPONENT_SET' ? page.children.filter((n) => n.type === 'COMPONENT_SET') : api.root.findAllWithCriteria(c)) } } as unknown as ApplyHost;
  return { api, host, set: page.children.find((n) => n.type === 'COMPONENT_SET') as Node };
};

console.log('#5903: a name given to another size');
{
  const XS = 'icon/size/xs', XXS = 'icon/size/2xs';
  const all = plansOf('tag'), plans = all.filter((p) => !planComponentName(p).includes('size=small'));
  const binds = (l: AnatomyPlan[]): string[] => [...new Set(l.flatMap((p) => planBoundVars(p.root)))].filter((v) => v.startsWith('icon/size/')).sort();
  ok(binds(plans).includes(XS) && !binds(plans).includes(XXS) && binds(all).includes(XXS), `premise: without small, the set needs ${XS} and not ${XXS} (${binds(plans).join(', ')})`);
  // The set as it stands is one an update has work on: an older plan's stamp.
  const target: UpdateTarget = { def: 'tag', plans };
  const read = async (px: Record<string, number>) => {
    const w = await world(plans, px);
    for (const m of w.set.children as any[]) m.setSharedPluginData('prism3', STAMP_KEY, m.getSharedPluginData('prism3', STAMP_KEY).replace(/\|[0-9a-f]{16}/, '|0123456789abcdef'));
    const pre = await previewUpdate(w.host, [target]), res = await applyUpdate(w.host, w.api, [target], previewHashOf(pre));
    return { p: pre.sets[0]!, res, wrote: w.api._versions.length as number };
  };
  const old = await read({ [XS]: 16, 'icon/size/sm': 20 });
  ok(old.p.blockers.length === 1 && old.p.blockers[0]!.includes(XS) && old.p.themeBlocked === true, `#5903 before Theme: the set is refused, naming ${XS}, and can go in a run that writes Theme first (${old.p.blockers.join('; ') || 'not refused'}; ${old.p.themeBlocked})`);
  ok(old.wrote === 0 && !!old.res.outcomes[0]?.refused, `#5903 before Theme: and nothing is written (${applyVerdict(old.res).headline})`);
  for (const [when, px] of [['after Theme', { [XXS]: 16, [XS]: 18, 'icon/size/sm': 20 }], ['new file', { [XS]: 18, 'icon/size/sm': 20 }], ['beside a size a person typed', { [XXS]: 16, [XS]: 17, 'icon/size/sm': 20 }]] as const) {
    const now = await read(px);
    ok(!now.p.blockers.length && now.p.counts.update > 0 && now.wrote === 1, `#5903 ${when}: it is updated (${now.p.blockers.join('; ') || 'not refused'}; ${now.p.counts.update} to update)`);
  }
  const both = await read({ [XXS]: 16, [XS]: 16 });
  ok(both.p.blockers.length === 1, `#5903 both at 16: a stopped Theme run's old one is still missing (${both.p.blockers.join('; ') || 'not refused'})`);
}

console.log(failed ? `✗ ${failed} of ${executed} failed` : `✓ all passed — ${executed} assertions executed`);
process.exit(failed ? 1 : 0);
