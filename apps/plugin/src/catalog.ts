/**
 * EVERY SET THIS BRAND CAN HAVE IN A FILE (#5510 PR 7): the component registry, plus the brand's right-to-left sets.
 *
 * A right-to-left set is no component of its own: in code one component serves both directions, so the registry doesn't
 * hold it (`rtl-plan.ts`). In a file it is a set like any other: it's built, nested, updated and listed under its Figma
 * name. So each is an entry here shaped as a definition, whose id IS that name, and a search by id finds either kind.
 *
 * AN ENTRY'S PLANS COME FROM `project` OR `members`, NEVER FROM ITS DEFINITION. The definition is its source's, the brand's
 * settings applied, for what the two share (the description, the sizes); projected again it would give the left-to-right
 * drawing.
 *
 * A brand with no `rtlComponents` gets the registry itself, the same array, so nothing that reads it can differ, and its
 * theme is built only when a plan is asked for. One whose list can't be built gets the registry too, as `brand-def.ts` falls
 * back on a brand it can't read: Apply Theme is where a wrong setting is refused by name.
 */
import type { BrandInput } from '@prism3/engine';
import { SCRIPT_COLLECTION } from '@prism3/engine/figma';
import { checkAnatomySet, componentDefs, figmaAnatomyMembers, figmaAnatomySet, rtlSets, type AnatomyPlan, type ComponentDef, type ScriptModeRef } from '@prism3/engine/components';
import { materializerFor } from './brand-def';
import { SWAP_TARGET } from './build-deps';
import { displayName } from './page-header';

export type Catalog = {
  /** The registry in its own order, then the right-to-left sets in build order. */
  defs: readonly ComponentDef[];
  /** The entry an id names, or `undefined` for one this brand doesn't have. */
  find: (id: string) => ComponentDef | undefined;
  /** An entry with the brand's settings applied: what its record is taken from. Every other call here takes the entry as
   *  `find` gives it: one already materialized would have the settings applied twice. */
  materialize: (def: ComponentDef) => ComponentDef;
  /** What an entry is built from, with the brand's settings applied. */
  project: (def: ComponentDef) => AnatomyPlan[];
  /** `project` a member at a time, so a caller can hand its thread back between them. */
  members: (def: ComponentDef) => Iterable<AnatomyPlan>;
  /** The members drained from `members`, refused by name where they don't make a set. */
  whole: (def: ComponentDef, plans: AnatomyPlan[]) => AnatomyPlan[];
  /** The script mode a right-to-left set is measured and shown in, and `undefined` for every other entry. */
  scriptMode: (id: string) => ScriptModeRef | undefined;
  /** The brand has a right-to-left script, whether or not it lists a set. */
  script: boolean;
};

/** What a list calls a right-to-left set (owner decision L7 A): "Text field (right to left)", "Checkbox group (right to left)". */
const listed = (codeName: string): string => { const part = codeName.split('.')[1]; return `${displayName(codeName)}${part ? ` ${part.toLowerCase()}` : ''} (right to left)`; };

/** The right-to-left sets of `ids` as entries, in build order, made from `defs` (`rtlSets`, which refuses by name). */
export const rtlEntries = (ids: readonly string[], defs: readonly ComponentDef[]): Map<string, { def: ComponentDef; plans: AnatomyPlan[] }> => {
  const out = new Map<string, { def: ComponentDef; plans: AnatomyPlan[] }>();
  for (const s of rtlSets(ids, defs, { swapTarget: SWAP_TARGET })) {
    const from = defs.find((d) => d.id === s.source)!, plans = s.plans as AnatomyPlan[];
    // The set's name is its plans' `component`, but for the mirrored icon, whose one component is `<component>/<glyph>`.
    const id = plans[0]!.component;
    out.set(id, { def: { ...from, id, name: listed(from.name) }, plans: [...(out.get(id)?.plans ?? []), ...plans] });
  }
  return out;
};

export const catalogFor = (input: BrandInput | null, registry: readonly ComponentDef[] = componentDefs): Catalog => {
  let applied: ReturnType<typeof materializerFor> | undefined;
  const base = (def: ComponentDef): ComponentDef => (applied ??= materializerFor(input))(def);
  let own: ReturnType<typeof rtlEntries> = new Map();
  if (input?.rtlComponents?.length) {
    try { own = rtlEntries(input.rtlComponents, registry.map(base)); } catch { /* the registry alone */ }
  }
  // Every script the engine takes reads right to left (`rtl-components.ts`), so the brand's first will do.
  const script = Object.keys(input?.typography?.scripts ?? {})[0];
  const defs = own.size ? [...registry, ...[...own.values()].map((x) => x.def)] : registry;
  const materialize = (def: ComponentDef): ComponentDef => own.get(def.id)?.def ?? base(def);
  return {
    defs, materialize, script: !!script,
    find: (id) => defs.find((d) => d.id === id),
    project: (def) => own.get(def.id)?.plans ?? figmaAnatomySet(base(def), { swapTarget: SWAP_TARGET }),
    members: (def) => own.get(def.id)?.plans ?? figmaAnatomyMembers(base(def), { swapTarget: SWAP_TARGET }),
    whole: (def, plans) => (own.has(def.id) ? plans : checkAnatomySet(base(def), plans)),
    scriptMode: (id) => (own.has(id) && script ? { collection: SCRIPT_COLLECTION, mode: script } : undefined),
  };
};
