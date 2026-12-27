/** One of our components built in the stand-in by the plugin's own executor, for a sheet's test and its pictures (#4365 PR 3). */
import { componentDefs, figmaAnatomySet, planBoundVars, planEffectStyles, planPaintVars, planTextStyles, type AnatomyPlan } from '@prism3/engine/components';
import type { BrandInput } from '@prism3/engine';
import { materializerFor } from './src/brand-def';
import { SWAP_TARGET } from './src/build-deps';
import { applyComponentPlan } from './src/write-components';
import { makeShim, type Node, type Page, type ShimOpts } from './component-shim';

export const plansFor = (id: string, brand: BrandInput | null): AnatomyPlan[] => figmaAnatomySet(materializerFor(brand)(componentDefs.find((d) => d.id === id)!), { swapTarget: SWAP_TARGET });
const names = (p: AnatomyPlan['root']): string[] => [...(p.swapTarget ? [p.swapTarget] : []), ...(p.nestTarget ? [p.nestTarget] : []), ...p.children.flatMap(names)];
export const buildSet = async (id: string, brand: BrandInput | null, extra: Partial<ShimOpts> = {}): Promise<{ set: Node; shim: unknown }> => {
  const plans = plansFor(id, brand), page: Page = { children: [] };
  const shim = makeShim({ vars: [...new Set(plans.flatMap((p) => [...planBoundVars(p.root), ...planPaintVars(p.root)]))], styles: [...new Set(plans.flatMap((p) => planTextStyles(p.root)))],
    effects: [...new Set(plans.flatMap((p) => planEffectStyles(p.root)))], comps: [...new Set(plans.flatMap((p) => names(p.root)))], identities: true, page, ...extra });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- structural: the shim satisfies ComponentsApi
  await applyComponentPlan(plans, shim as any, {});
  return { set: page.children.find((c) => c.type === 'COMPONENT_SET')!, shim };
};
