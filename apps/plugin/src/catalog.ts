/**
 * EVERY SET THIS BRAND CAN HAVE IN A FILE (#5510 PR 7): the component registry, plus the brand's right-to-left sets.
 *
 * A right-to-left set is no component of its own: in code one component serves both directions, so the registry doesn't
 * hold it (`rtl-plan.ts`). In a file it is a set like any other: it's built, nested, updated and listed under its Figma
 * name. So each is an entry here shaped as a definition, whose id IS that name, and a search by id finds either kind.
 *
 * AN ENTRY'S PLANS COME FROM `project`, NEVER FROM ITS DEFINITION. The definition is its source's, for what the two share
 * (the summary, the sizes); projected again it would give the left-to-right drawing.
 *
 * A brand with no `rtlComponents` gets the registry itself, the same array, so nothing that reads it can differ. One whose
 * list can't be built gets the registry too, as `brand-def.ts` falls back on a brand it can't read: Apply Theme is where a
 * wrong setting is refused by name.
 */
import type { BrandInput } from '@prism3/engine';
import { componentDefs, figmaAnatomySet, rtlSets, type AnatomyPlan, type ComponentDef } from '@prism3/engine/components';
import { materializerFor } from './brand-def';
import { SWAP_TARGET } from './build-deps';

export type Catalog = {
  /** The registry in its own order, then the right-to-left sets in build order. */
  defs: readonly ComponentDef[];
  /** What an entry is built from, with the brand's settings applied. */
  project: (def: ComponentDef) => AnatomyPlan[];
  /** The component an entry comes from, whose page it sits on: its own id for a left-to-right one. */
  sourceOf: (id: string) => string;
  /** Whether an id is one of this brand's right-to-left sets. Read off the catalog, never off the name's prefix. */
  isRtl: (id: string) => boolean;
};

export const catalogFor = (input: BrandInput | null, registry: readonly ComponentDef[] = componentDefs): Catalog => {
  const materialize = materializerFor(input);
  const own = new Map<string, { source: string; def: ComponentDef; plans: AnatomyPlan[] }>();
  if (input?.rtlComponents?.length) {
    try {
      for (const s of rtlSets(input.rtlComponents, registry.map(materialize), { swapTarget: SWAP_TARGET })) {
        const from = registry.find((d) => d.id === s.source)!, plans = s.plans as AnatomyPlan[];
        // The set's name is its plans' `component`, but for the mirrored icon, whose one component is `<component>/<glyph>`.
        const id = plans[0]!.component;
        own.set(id, { source: s.source, def: { ...from, id, name: `${from.name} (right to left)` }, plans: [...(own.get(id)?.plans ?? []), ...plans] });
      }
    } catch { own.clear(); }
  }
  return {
    defs: own.size ? [...registry, ...[...own.values()].map((x) => x.def)] : registry,
    project: (def) => own.get(def.id)?.plans ?? figmaAnatomySet(materialize(def), { swapTarget: SWAP_TARGET }),
    sourceOf: (id) => own.get(id)?.source ?? id,
    isRtl: (id) => own.has(id),
  };
};
